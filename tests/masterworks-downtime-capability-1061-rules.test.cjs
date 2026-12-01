'use strict';

const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { setTimeout: delay } = require('node:timers/promises');
const WebSocket = require('ws');
const capability = require('../public/masterworks-downtime-capability-1061.js');

function campaign(id) {
 return {
  hp: 14, actions: 0, hero: {x: 0, y: 0}, tiles: {'0,0': {id: 'L000', enemies: []}},
  partyHeroes: ['Aldric'], activeHero: 'Aldric', round: 1, phase: 'Hero Phase',
  campaign: {instanceId32537: id, activeEvent: 'WE001', currentQuest: 'Q001', day: 1, downtime: false, history: [], questStatus: {Q001: 'Available'}},
 };
}

async function nextMessage(socket, predicate) {
 for (let tries = 0; tries < 200; tries++) {
  const message = socket.inbox.find(predicate);
  if (message) return message;
  await delay(15);
 }
 assert.fail('Missing room message. Received ' + socket.inbox.map(entry => entry.type).join(', '));
}

async function connect(port, room, type, data) {
 const socket = new WebSocket(`ws://127.0.0.1:${port}/ws`);
 socket.inbox = [];
 socket.on('message', raw => socket.inbox.push(JSON.parse(String(raw))));
 await once(socket, 'open');
 socket.command = (command, body) => socket.send(JSON.stringify({room, from: 'Aldric', type: command, data: body}));
 socket.command(type, data);
 return socket;
}

async function portNumber() {
 const server = net.createServer();
 server.listen(0, '127.0.0.1');
 await once(server, 'listening');
 const {port} = server.address();
 await new Promise(resolve => server.close(resolve));
 return port;
}

async function stop(child) {
 if (!child || child.exitCode !== null) return;
 const end = once(child, 'exit');
 child.kill('SIGTERM');
 await end;
}

async function start(dir, port) {
 const child = spawn(process.execPath, ['server.js'], {
  cwd: path.resolve(__dirname, '..'),
  env: {...process.env, PORT: String(port), ASCENDANCE_DATA_DIR: dir},
  stdio: 'ignore',
 });
 for (let tries = 0; tries < 200 && child.exitCode === null; tries++) {
  try {if ((await fetch(`http://127.0.0.1:${port}/health`)).ok) return child} catch (_) {}
  await delay(20);
 }
 await stop(child);
 assert.fail('Isolated room server did not start.');
}

test('only the explicit fresh request sets a persistent Masterworks Downtime capability', {timeout: 20000}, async () => {
 const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'asc-downtime-capability-'));
 const port = await portNumber(), clients = [];
 let host;
 try {
  host = await start(dir, port);
  const legacy = campaign('legacy');
  legacy.campaign.masterworksDowntime1061 = true;
  legacy.campaign.masterworksDowntimeAuthority1061 = 'legacy';
  const ordinary = await connect(port, 'LEGACY', 'NEW_GAME_JOIN', {game: legacy});
  clients.push(ordinary);
  const ordinaryState = await nextMessage(ordinary, entry => entry.type === 'ROOM_STATE');
  assert.equal(capability.enabled(ordinaryState.data.game), false);
  assert.equal(Object.hasOwn(ordinaryState.data.game.campaign, capability.field), false);
  const denied = await connect(port, 'LEGACY', 'NEW_GAME_JOIN', {game: campaign('different'), masterworksDowntime1061: true});
  clients.push(denied);
  assert.match((await nextMessage(denied, entry => entry.type === 'JOIN_DENIED')).data.reason, /new room code/);
  assert.equal(JSON.parse(fs.readFileSync(path.join(dir, 'LEGACY.json'), 'utf8')).state.game.campaign.instanceId32537, 'legacy');

  const progressed = campaign('progressed');
  progressed.campaign.day = 2;
  const invalid = await connect(port, 'PROGRESSED', 'NEW_GAME_JOIN', {game: progressed, masterworksDowntime1061: true});
  clients.push(invalid);
  assert.match((await nextMessage(invalid, entry => entry.type === 'JOIN_DENIED')).data.reason, /fresh campaign/);
  assert.equal(fs.existsSync(path.join(dir, 'PROGRESSED.json')), false);

  const enabled = await connect(port, 'OPT-IN', 'NEW_GAME_JOIN', {game: campaign('fresh-opt-in'), masterworksDowntime1061: true});
  clients.push(enabled);
  const lobbyState = await nextMessage(enabled, entry => entry.type === 'ROOM_STATE');
  assert.equal(capability.enabled(lobbyState.data.game), true);
  enabled.command('LOBBY_READY', {ready: true});
  await nextMessage(enabled, entry => entry.type === 'PARTY_LOBBY' && entry.data.players.some(player => player.ready));
  const progressedBoard = campaign('old-import');
  progressedBoard.campaign.day = 5;
  enabled.command('START_ADVENTURE', {authoritativeGame: {game: progressedBoard}});
  assert.match((await nextMessage(enabled, entry => entry.type === 'START_DENIED')).data.reason, /fresh starting board/);
  const freshBoard = campaign('submitted-replacement');
  freshBoard.campaign.partyStash1061 = {items: [{id: 'fake'}]};
  enabled.command('START_ADVENTURE', {authoritativeGame: {game: freshBoard}});
  const started = await nextMessage(enabled, entry => entry.type === 'ADVENTURE_START');
  const canonical = started.data.game.game;
  assert.equal(canonical.campaign.instanceId32537, 'fresh-opt-in');
  assert.equal(capability.enabled(canonical), true);
  assert.equal(canonical.campaign.partyStash1061, undefined);
  const credential = await nextMessage(enabled, entry => entry.type === 'REJOIN_CREDENTIAL');
  for (const peer of clients) peer.terminate();
  await stop(host);
  host = await start(dir, port);
  const erase = await connect(port, 'OPT-IN', 'NEW_GAME_JOIN', {game: campaign('try-reset')});
  clients.push(erase);
  assert.match((await nextMessage(erase, entry => entry.type === 'JOIN_DENIED')).data.reason, /new room code/);
  const rejoined = await connect(port, 'OPT-IN', 'JOIN', {rejoinToken3321: credential.data.token});
  clients.push(rejoined);
  const restored = await nextMessage(rejoined, entry => entry.type === 'ROOM_STATE');
  assert.equal(capability.enabled(restored.data.game), true);
  assert.equal(restored.data.game.campaign.instanceId32537, 'fresh-opt-in');
  assert.equal(restored.data.adventureStarted32723, true);
 } finally {
  for (const socket of clients) socket.terminate();
  await stop(host);
  fs.rmSync(dir, {recursive: true, force: true});
 }
});
