'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const net = require('node:net');
const {spawn} = require('node:child_process');
const {once} = require('node:events');
const {setTimeout: delay} = require('node:timers/promises');
const WebSocket = require('ws');
const prep = require('../public/masterworks-downtime-rules-1061.js');
const legacy = require('../public/downtime-rules-33622.js');

const room = 'MASTERWORKS-PREPARATION';
const epoch = 4;
const item = (id, qty) => ({key: `loot:${id}`, kind: 'loot', id, qty});
const outcome = {quest: 'Q025', day: 12, outcome: 'Completed'};
const completed = {questStatus: {Q025: 'Completed'}, history: [outcome], lastQuestOutcome: outcome};

function fixture() {
 return {
  partyHeroes: ['Aldric', 'Lyra'], activeHero: 'Aldric', round: 4, phase: 'Hero Phase',
  hp: 14, actions: 0, hero: {x: 0, y: 0}, lyra: {hp: 8, maxHp: 8, actions: 0, x: 1, y: 0},
  heroDeck: [], heroHand: [], heroDiscard: [], lyraDeck: [], lyraHand: [], lyraDiscard: [],
  inventory: {Aldric: [], Lyra: [item('LT031', 1)]}, equipped: {Aldric: {Accessory: []}, Lyra: {Accessory: []}},
  partyQuestItems: [], lootDeck: ['LT031', 'LT034', 'LT031'], lootDiscard: [], equipmentDecks: {},
  searchDeck: [], encDeck: [], pool: [], gold: 60, reputation: 0, xp: {Aldric: 230, Lyra: 210},
  partyLore1058: 3, questTransitionAuthority33626: {epoch},
  tiles: {
   '0,0': {id: 'L088', name: 'Ironhaven', enemies: [], edges: {E: true}},
   '1,0': {id: 'L094', name: 'Stonegate Pass', enemies: [], edges: {W: true}},
  },
  campaign: {
   ...structuredClone(completed), instanceId32537: 'prep-ironspine', activeEvent: 'WE009',
   currentQuest: 'Q025', day: 13, downtime: true, masterworksDowntime1061: true,
   serviceAccess: {L088: true, L094: true}, professionMastery3280: {Blacksmithing: 4},
  },
 };
}

async function reservePort() {
 const listener = net.createServer();
 listener.listen(0, '127.0.0.1');
 await once(listener, 'listening');
 const {port} = listener.address();
 await new Promise((resolve, reject) => listener.close(error => error ? reject(error) : resolve()));
 return port;
}

async function stopHost(child) {
 if (!child || child.exitCode !== null || child.signalCode) return;
 const ended = once(child, 'exit');
 child.kill('SIGTERM');
 await ended;
}

async function startHost(dir, port) {
 const child = spawn(process.execPath, ['server.js'], {
  cwd: path.resolve(__dirname, '..'),
  env: {...process.env, PORT: String(port), ASCENDANCE_DATA_DIR: dir},
  stdio: ['ignore', 'pipe', 'pipe'],
 });
 let output = '';
 for (const stream of [child.stdout, child.stderr]) stream.on('data', data => {output = (output + data).slice(-5000);});
 for (let attempt = 0; attempt < 120; attempt++) {
  if (child.exitCode !== null) break;
  try {
   if ((await fetch(`http://127.0.0.1:${port}/health`)).ok) return child;
  } catch (_) {}
  await delay(35);
 }
 await stopHost(child);
 throw Error(`Isolated room did not start. ${output}`);
}

async function connect(port, hero, rejoinToken3321) {
 const socket = new WebSocket(`ws://127.0.0.1:${port}/ws`);
 const packets = [];
 socket.on('message', raw => packets.push(JSON.parse(String(raw))));
 await once(socket, 'open');
 const send = (type, data) => {
  const at = packets.length;
  socket.send(JSON.stringify({room, type, from: hero, data}));
  return at;
 };
 const wait = async (at, match) => {
  for (let attempt = 0; attempt < 200; attempt++) {
   const packet = packets.slice(at).find(match);
   if (packet) return packet;
   await delay(15);
  }
  throw Error(`Missing reply after ${packets.slice(at).map(packet => packet.type).join(', ')}`);
 };
 const state = () => wait(send('REQUEST_STATE', {}), packet => packet.type === 'ROOM_STATE');
 const command = data => wait(send('DOWNTIME_COMMAND', {op: 'PREPARATION', hero, questEpoch33626: epoch, ...data}), packet =>
  ['DOWNTIME_COMMAND_ACK', 'DOWNTIME_COMMAND_REJECTED'].includes(packet.type) && packet.data.id === data.id);
 try {
  const at = send('JOIN', {rejoinToken3321});
  await wait(at, packet => packet.type === 'ROOM_STATE');
  const credential = await wait(at, packet => packet.type === 'REJOIN_CREDENTIAL');
  return {socket, send, wait, state, command, token: credential.data.token};
 } catch (error) {
  socket.terminate();
  throw error;
 }
}

function assertPrepared(game, token) {
 assert.deepEqual(prep.state(game), {token, receipts: [
  {hero: 'Aldric', activity: 'DT04', details: {blueprintId: 'BP-XR001', recipeId: 'XR001', loreSpent: 1}},
  {hero: 'Lyra', activity: 'DT05', details: {sourceId: 'GS06', materialId: 'LT031', quantity: 2}},
 ]});
 assert.deepEqual(game.campaign.knownBlueprints, ['BP-XR001']);
 assert.equal(game.partyLore1058, 2);
 assert.deepEqual(game.lootDeck, ['LT034']);
 assert.deepEqual(game.inventory, {Aldric: [], Lyra: [item('LT031', 3)]});
 assert.equal(game.campaign.day, 13);
 assert.equal(game.gold, 60);
 assert.deepEqual(game.xp, {Aldric: 230, Lyra: 210});
 assert.equal(game.campaign.professionMastery3280.Blacksmithing, 4);
}

test('room Research and Gathering commit once across connected Heroes, save, and survive restart', {timeout: 20000}, async () => {
 const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'ascendance-masterworks-prep-'));
 const players = [];
 let host;
 try {
  const port = await reservePort();
  const game = fixture();
  const saveFile = path.join(dir, `${room}.json`);
  await fs.writeFile(saveFile, JSON.stringify({state: {game, adventureStarted32723: true}}));
  host = await startHost(dir, port);
  const aldric = await connect(port, 'Aldric');
  players.push(aldric);
  const lyra = await connect(port, 'Lyra');
  players.push(lyra);

  const initial = await aldric.state();
  const request = aldric.send('REQUEST_DOWNTIME_STATE', {});
  const available = await aldric.wait(request, packet => packet.type === 'DOWNTIME_STATE');
  const token = available.data.downtime.preparation.token;
  assert.equal(token, prep.token(initial.data.game));
  const research = {id: 'research', token, type: 'DT04', blueprintId: 'BP-XR001'};
  const gather = {id: 'gather', token, type: 'DT05', sourceId: 'GS06', materialId: 'LT031', quantity: 2};

  assert.match((await lyra.command({...research, id: 'cross-actor', hero: 'Aldric'})).data.reason, /own connected Hero/);
  assert.match((await lyra.command({...research, id: 'wrong-hub'})).data.reason, /unavailable at the current hub/);
  assert.match((await aldric.command({...research, id: 'stale-downtime', token: 'older'})).data.reason, /Downtime has changed/);
  assert.match((await aldric.command({...research, id: 'stale-quest', questEpoch33626: epoch - 1})).data.reason, /Quest changed/);
  for (const type of ['Gather', 'Research']) {
   const old = await lyra.command({id: `legacy-${type}`, op: 'ACTIVITY', type, profession: 'Blacksmithing', token: legacy.token(game)});
   assert.match(old.data.reason, /mapped source or a hub blueprint/);
  }
  const untouched = await lyra.state();
  assert.deepEqual(untouched.data.game.inventory, initial.data.game.inventory);
  assert.equal(untouched.data.game.partyLore1058, 3);
  assert.deepEqual(prep.state(untouched.data.game).receipts, []);

  const learned = await aldric.command(research);
  assert.equal(learned.type, 'DOWNTIME_COMMAND_ACK', learned.data.reason);
  assert.deepEqual(learned.data.result, {blueprintId: 'BP-XR001', recipeId: 'XR001', loreSpent: 1});
  const researchNotice = await lyra.wait(0, packet => packet.type === 'DOWNTIME_STATE' && packet.revision === learned.revision);
  assert.deepEqual(researchNotice.data.downtime.knownBlueprints, ['BP-XR001']);
  assert.match((await lyra.command({...research, id: 'second-research'})).data.reason, /party already completed/);
  assert.match((await aldric.command({...gather, id: 'second-preparation'})).data.reason, /Hero already completed/);
  const gathered = await lyra.command(gather);
  assert.equal(gathered.type, 'DOWNTIME_COMMAND_ACK', gathered.data.reason);
  assert.equal(gathered.data.result.quantity, 2);
  const gatheringNotice = await aldric.wait(0, packet => packet.type === 'STATE' && packet.revision === gathered.revision);
  assertPrepared(gatheringNotice.data.game, token);
  assert.equal((await lyra.command(gather)).data.duplicate, true);
  assert.match((await lyra.command({...gather, quantity: 1})).data.reason, /already used/);

  const patch = aldric.send('GAME_PATCH_3322', {baseRevision: initial.revision, questEpoch33626: epoch, state: initial.data});
  await aldric.wait(patch, packet => packet.type === 'STATE_REJECTED');
  for (const player of players) assertPrepared((await player.state()).data.game, token);
  assertPrepared(JSON.parse(await fs.readFile(saveFile, 'utf8')).state.game, token);

  for (const player of players) player.socket.terminate();
  await stopHost(host);
  host = await startHost(dir, port);
  const rejoined = await connect(port, 'Lyra', lyra.token);
  players.push(rejoined);
  assertPrepared((await rejoined.state()).data.game, token);
  assert.equal((await rejoined.command(gather)).data.duplicate, true);
  const rejoinedAldric = await connect(port, 'Aldric', aldric.token);
  players.push(rejoinedAldric);
  assert.equal((await rejoinedAldric.command(research)).data.duplicate, true);
  assertPrepared(JSON.parse(await fs.readFile(saveFile, 'utf8')).state.game, token);
 } finally {
  for (const player of players) player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir, {recursive: true, force: true});
 }
});

test('an actual room Apothecary Introduction authorizes shared GS08 Gathering without a purchase', {timeout: 20000}, async () => {
 const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'ascendance-apothecary-gather-'));
 const players = [];
 let host;
 try {
  const port = await reservePort(), game = fixture(), saveFile = path.join(dir, `${room}.json`);
  const outcome = {quest: 'Q038', day: 3, outcome: 'Completed'};
  Object.assign(game.campaign, {instanceId32537: 'prep-apothecary', currentQuest: 'Q038', activeEvent: 'WE013', day: 4,
   questStatus: {Q038: 'Completed'}, history: [outcome], lastQuestOutcome: outcome});
  delete game.campaign.serviceAccess;
  game.tiles['0,0'] = {id: 'L127', name: 'Lantern Apothecary', enemies: [], revealed: true, edges: {E: true}};
  game.tiles['1,0'] = {id: 'L132', name: 'Briar Gate', enemies: [], revealed: true, edges: {W: true}};
  game.lootDeck = ['LT005', 'LT055', 'LT056', 'LT055'];
  await fs.writeFile(saveFile, JSON.stringify({state: {game, adventureStarted32723: true}}));
  host = await startHost(dir, port);
  const aldric = await connect(port, 'Aldric');
  players.push(aldric);
  const lyra = await connect(port, 'Lyra');
  players.push(lyra);
  const gather = {id: 'gather-herbs', token: prep.token(game), type: 'DT05', sourceId: 'GS08', materialId: 'LT055', quantity: 2};
  assert.match((await lyra.command({...gather, id: 'before-introduction'})).data.reason, /source is unavailable/);

  const at = aldric.send('MECHANICS_COMMAND', {id: 'introduce-apothecary', hero: 'Aldric', questEpoch33626: epoch, round: game.round,
   op: 'FIRST_VISIT_FEATURE_1061', feature: 'L127', action: 'decline'});
  const introduction = await aldric.wait(at, packet => ['MECHANICS_COMMAND_ACK', 'MECHANICS_COMMAND_REJECTED'].includes(packet.type) &&
   packet.data.id === 'introduce-apothecary');
  assert.equal(introduction.type, 'MECHANICS_COMMAND_ACK', introduction.data.reason);
  assert.deepEqual(introduction.data.result, {resolved: true, declined: true, patchChanged: true});
  const result = await lyra.command(gather);
  assert.equal(result.type, 'DOWNTIME_COMMAND_ACK', result.data.reason);
  const state = await aldric.wait(at, packet => packet.type === 'STATE' && packet.revision === result.revision);
  assert.deepEqual(state.data.game.lootDeck, ['LT005', 'LT056']);
  assert.deepEqual(state.data.game.inventory.Lyra, [...game.inventory.Lyra, item('LT055', 2)]);
  assert.equal(state.data.game.gold, game.gold);
  assert.deepEqual(prep.state(state.data.game).receipts, [{hero: 'Lyra', activity: 'DT05', details: {
   sourceId: 'GS08', materialId: 'LT055', quantity: 2,
  }}]);
  const saved = JSON.parse(await fs.readFile(saveFile, 'utf8')).state.game;
  assert.equal(saved.firstVisitCampaign1063.used.L127.declined, true);
  assert.deepEqual(saved.inventory, state.data.game.inventory);
  assert.equal((await lyra.command(gather)).data.duplicate, true);
 } finally {
  for (const player of players) player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir, {recursive: true, force: true});
 }
});
