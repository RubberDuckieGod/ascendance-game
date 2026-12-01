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
const salvage = require('../public/masterworks-salvage-1061.js');
const hall = require('../public/masterworks-remembrance-1061.js');
const stash = require('../public/party-stash-rules-1061.js');
const merchant = require('../public/merchant-terrain-rules-33627.js');
const downtimeResources = require('../public/downtime-resource-rules-33622.js');

const room = 'MASTERWORKS-SALVAGE-HALL';
const epoch = 4;
const item = (kind, id, qty = 1) => ({key: `${kind}:${id}`, kind, id, qty});
const outcome = {quest: 'Q003', day: 4, outcome: 'Completed'};

function fixture() {
 const game = {
  partyHeroes: ['Aldric', 'Seraphine', 'Lyra'], activeHero: 'Aldric', round: 4, phase: 'Hero Phase',
  hp: 14, actions: 0, hero: {x: 0, y: 0}, seraphine: {hp: 11, actions: 0, x: 0, y: 0}, lyra: {hp: 0, actions: 0, x: 1, y: 0},
  heroDeck: [], heroHand: [], heroDiscard: [], seraphineDeck: [], seraphineHand: [], seraphineDiscard: [],
  lyraDeck: [], lyraHand: [], lyraDiscard: [], inventory: {
   Aldric: [item('equipment', 'EQ004'), item('loot', 'LT039')], Seraphine: [], Lyra: [item('equipment', 'EQ004')],
  },
  equipped: {Aldric: {Weapon: 'EQ004', Accessory: []}, Seraphine: {Accessory: []}, Lyra: {Armor: 'EQ086', Accessory: []}},
  partyQuestItems: [], lootDeck: ['LT039', 'LT031', 'LT039'], lootDiscard: [], equipmentDecks: {Common: ['EQ001'], Uncommon: ['EQ015']},
  searchDeck: [], encDeck: [], pool: [], gold: 60, reputation: 0, xp: {Aldric: 230, Seraphine: 210, Lyra: 250},
  levels: {Aldric: 2, Seraphine: 2, Lyra: 3}, partyLore1058: 3, questTransitionAuthority33626: {epoch},
  tiles: {'0,0': {id: 'L000', name: 'Stonebrook', enemies: [], edges: {E: true}}, '1,0': {id: 'L017', name: 'Fallen Watchtower', enemies: [], edges: {W: true}}},
  campaign: {
   questStatus: {Q003: 'Completed'}, history: [outcome], lastQuestOutcome: outcome, instanceId32537: 'masterworks-hall',
   activeEvent: 'WE001', currentQuest: 'Q003', day: 5, downtime: true, masterworksDowntime1061: true,
   heroFates: {Lyra: {status: 'Lost', quest: 'Q003', day: 4, cause: 'Enemy Attack', locationKey: '1,0', completedQuests: ['Q001']}},
  },
 };
 const result = stash.recover(game, 'Lyra', {
  deathReceiptId: 'lyra-lost-q003', defeatResolved: true, definition: (kind, id) => merchant.definition(id, kind),
 });
 assert.equal(result.error, undefined);
 assert.deepEqual(result.receipt.recovered.map(row => row.item.id), ['EQ004', 'EQ086']);
 return {game, receipt: result.receipt};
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
 const exited = once(child, 'exit');
 child.kill('SIGTERM');
 await exited;
}

async function startHost(dir, port) {
 const child = spawn(process.execPath, ['server.js'], {
  cwd: path.resolve(__dirname, '..'), env: {...process.env, PORT: String(port), ASCENDANCE_DATA_DIR: dir},
  stdio: ['ignore', 'pipe', 'pipe'],
 });
 let output = '';
 for (const stream of [child.stdout, child.stderr]) stream.on('data', data => {output = (output + data).slice(-5000);});
 for (let attempt = 0; attempt < 120 && child.exitCode === null; attempt++) {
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
 function send(type, data) {
  const at = packets.length;
  socket.send(JSON.stringify({room, type, from: hero, data}));
  return at;
 }
 async function wait(at, matches) {
  for (let attempt = 0; attempt < 200; attempt++) {
   const packet = packets.slice(at).find(matches);
   if (packet) return packet;
   await delay(15);
  }
  throw Error(`Missing reply after ${packets.slice(at).map(packet => packet.type).join(', ')}`);
 }
 const state = () => wait(send('REQUEST_STATE', {}), packet => packet.type === 'ROOM_STATE');
 const available = () => wait(send('REQUEST_DOWNTIME_STATE', {}), packet => packet.type === 'DOWNTIME_STATE');
 const command = (data, type = 'DOWNTIME_COMMAND') => wait(send(type, {hero, questEpoch33626: epoch,
  ...(type === 'DOWNTIME_COMMAND' ? {op: 'PREPARATION'} : {}), ...data}), packet =>
  [type + '_ACK', type + '_REJECTED'].includes(packet.type) && packet.data.id === data.id);
 try {
  const at = send('JOIN', {rejoinToken3321});
  await wait(at, packet => packet.type === 'ROOM_STATE');
  const credential = await wait(at, packet => packet.type === 'REJOIN_CREDENTIAL');
  return {socket, hero, send, wait, state, available, command, token: credential.data.token};
 } catch (error) {
  socket.terminate();
  throw error;
 }
}

function salvageCopy(game, hero, sequence, source) {
 const match = salvage.options(game, hero, {resourceSequence: sequence}).find(option => option.source === source && option.itemId === 'EQ004');
 assert.ok(match, 'the requested real, eligible copy must be offered');
 return match.itemRef;
}

test('room Hall and Stash Salvaging synchronize, reject stale claims, and restore exact ownership and receipts', {timeout: 20000}, async () => {
 const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'ascendance-masterworks-hall-'));
 const players = [];
 let host;
 try {
  const port = await reservePort();
  const {game, receipt} = fixture();
  const saveFile = path.join(dir, `${room}.json`);
  await fs.writeFile(saveFile, JSON.stringify({state: {game, adventureStarted32723: true}}));
  host = await startHost(dir, port);
  const aldric = await connect(port, 'Aldric');
  players.push(aldric);
  const seraphine = await connect(port, 'Seraphine');
  players.push(seraphine);

  const starting = await aldric.state();
  const initial = starting.data.game;
  const options = (await aldric.available()).data;
  const token = options.downtime.preparation.token;
  assert.equal(token, prep.token(initial));
  const firstItemRef = salvageCopy(initial, aldric.hero, options.resource.seq, 'stash');
  const memorial = {id: 'edit-lyra', op: 'EPITAPH', type: 'DT12', token, receiptKey: receipt.key, text: 'We remember Lyra.\nHer courage stays with us.'};
  assert.match((await aldric.command({...memorial, id: 'foreign-editor', hero: 'Seraphine'})).data.reason, /own connected Hero/);
  assert.match((await seraphine.command({...memorial, id: 'stale-attempt', token: 'older'})).data.reason, /Downtime has changed/);
  assert.match((await seraphine.command({...memorial, id: 'stale-quest', questEpoch33626: epoch - 1})).data.reason, /Quest changed/);
  assert.match((await seraphine.command({...memorial, id: 'invented-receipt', receiptKey: 'forged'})).data.reason, /confirmed permanent-death receipt/);
  assert.equal(hall.snapshot((await aldric.state()).data.game)[0].epitaph, undefined);

  const savedEpitaph = await seraphine.command(memorial);
  assert.equal(savedEpitaph.type, 'DOWNTIME_COMMAND_ACK', savedEpitaph.data.reason);
  const expectedEpitaph = {text: memorial.text, hero: 'Seraphine', heroInstance: 1};
  assert.deepEqual(savedEpitaph.data.result, {receiptKey: receipt.key, epitaph: expectedEpitaph, changed: true});
  assert.deepEqual(savedEpitaph.data.downtime.preparation.receipts, [], 'memorial editing is free');
  const hallNotice = await aldric.wait(0, packet => packet.type === 'STATE' && packet.revision === savedEpitaph.revision);
  assert.deepEqual(hall.snapshot(hallNotice.data.game)[0].epitaph, expectedEpitaph);
  assert.equal((await seraphine.command(memorial)).data.duplicate, true);
  assert.match((await seraphine.command({...memorial, text: 'Do not overwrite.'})).data.reason, /already used/);

  const claim = {id: 'first-salvage', token, type: 'DT09', itemRef: firstItemRef};
  assert.match((await aldric.command(claim)).data.reason, /unavailable.*Refresh/);
  const unchanged = (await aldric.state()).data.game;
  assert.deepEqual(stash.snapshot(unchanged).items, receipt.recovered);
  assert.deepEqual(unchanged.lootDeck, initial.lootDeck);
  assert.deepEqual(prep.state(unchanged).receipts, []);

  const seq = (await aldric.available()).data.resource.seq;
  const claimFor = player => ({id: `salvage-${player.hero}`, token, type: 'DT09', itemRef: salvageCopy(unchanged, player.hero, seq, 'stash')});
  const claims = [aldric, seraphine].map(claimFor);
  const responses = await Promise.all([aldric.command(claims[0]), seraphine.command(claims[1])]);
  const winnerIndex = responses.findIndex(response => response.type === 'DOWNTIME_COMMAND_ACK');
  assert.notEqual(winnerIndex, -1);
  const loserIndex = 1 - winnerIndex;
  assert.match(responses[loserIndex].data.reason, /party already completed/);
  const winner = players[winnerIndex], winningResponse = responses[winnerIndex], winningClaim = claims[winnerIndex];
  const exactReceipt = {hero: winner.hero, activity: 'DT09', details: {
   source: 'stash', itemId: 'EQ004', materialId: 'LT039', quantity: 1, stashEntryId: receipt.recovered[0].id,
  }};
  assert.deepEqual(winningResponse.data.result.receipt, exactReceipt);
  const peerNotice = await players[loserIndex].wait(0, packet => packet.type === 'STATE' && packet.revision === winningResponse.revision);

  function assertCanonical(current) {
   assert.deepEqual(stash.snapshot(current).items, [receipt.recovered[1]]);
   assert.deepEqual(stash.snapshot(current).receipts, {[receipt.key]: receipt});
   assert.deepEqual(prep.state(current), {token, receipts: [exactReceipt]});
   assert.deepEqual(current.lootDeck, ['LT031', 'LT039']);
   assert.deepEqual(current.equipmentDecks, {Common: ['EQ001'], Uncommon: ['EQ015', 'EQ004']});
   assert.deepEqual(current.inventory, {
    Aldric: [item('equipment', 'EQ004'), item('loot', 'LT039', winner.hero === 'Aldric' ? 2 : 1)],
    Seraphine: winner.hero === 'Seraphine' ? [item('loot', 'LT039')] : [], Lyra: [],
   });
   assert.deepEqual(current.equipped, initial.equipped);
   for (const field of ['gold', 'xp', 'levels', 'partyLore1058', 'actions']) assert.deepEqual(current[field], initial[field]);
   assert.equal(current.campaign.day, initial.campaign.day);
   assert.deepEqual(hall.snapshot(current), [{...hall.snapshot(initial)[0], epitaph: expectedEpitaph}]);
  }

  assertCanonical(peerNotice.data.game);
  assert.equal((await winner.command(winningClaim)).data.duplicate, true);
  assert.match((await winner.command({...winningClaim, itemRef: 'different copy'})).data.reason, /already used/);
  const stalePatch = aldric.send('GAME_PATCH_3322', {baseRevision: starting.revision, questEpoch33626: epoch, state: starting.data});
  await aldric.wait(stalePatch, packet => packet.type === 'STATE_REJECTED');
  const current = await aldric.state();
  const forged = structuredClone(current.data);
  delete forged.game.campaign.masterworksRemembrance1061;
  forged.game.campaign.partyStash1061.items.push(receipt.recovered[0]);
  const freshPatch = aldric.send('GAME_PATCH_3322', {baseRevision: current.revision, questEpoch33626: epoch, state: forged});
  await aldric.wait(freshPatch, packet => ['STATE', 'GAME_PATCH_REJECTED_3322'].includes(packet.type));
  for (const player of players) assertCanonical((await player.state()).data.game);
  assertCanonical(JSON.parse(await fs.readFile(saveFile, 'utf8')).state.game);

  for (const player of players) player.socket.terminate();
  await stopHost(host);
  host = await startHost(dir, port);
  const rejoinedWinner = await connect(port, winner.hero, winner.token);
  const rejoinedEditor = winner.hero === seraphine.hero ? rejoinedWinner : await connect(port, seraphine.hero, seraphine.token);
  players.push(rejoinedWinner, rejoinedEditor);
  assertCanonical((await rejoinedWinner.state()).data.game);
  assert.equal((await rejoinedWinner.command(winningClaim)).data.duplicate, true);
  assert.equal((await rejoinedEditor.command(memorial)).data.duplicate, true);
  assertCanonical(JSON.parse(await fs.readFile(saveFile, 'utf8')).state.game);
 } finally {
  for (const player of players) player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir, {recursive: true, force: true});
 }
});

for (const saleFirst of [true, false]) test(`room Salvaging and a merchant sale cannot both consume the same copy with ${saleFirst ? 'sale' : 'salvage'} first`, {timeout: 15000}, async () => {
 const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'ascendance-masterworks-sale-'));
 let host, aldric;
 try {
  const port = await reservePort();
  const {game, receipt} = fixture();
  await fs.writeFile(path.join(dir, `${room}.json`), JSON.stringify({state: {game, adventureStarted32723: true}}));
  host = await startHost(dir, port);
  aldric = await connect(port, 'Aldric');
  const initial = (await aldric.state()).data.game;
  const {downtime, resource} = (await aldric.available()).data;
  const {lore, evidence, partyResources1058, goldLedger1067, ...resources} = structuredClone(resource.resources);
  assert.deepEqual(resources.inventory.Aldric.shift(), item('equipment', 'EQ004'));
  const price = downtimeResources.salePrice(initial, merchant.definition('EQ004', 'equipment'));
  resources.gold += price;
  const sale = {id: 'sell-owned-copy', round: initial.round, baseSeq: resource.seq, resources, reason: 'inventory-sale'};
  const dismantle = {id: 'salvage-owned-copy', token: downtime.preparation.token, type: 'DT09', itemRef: salvageCopy(initial, aldric.hero, resource.seq, 'inventory')};
  const sell = () => aldric.command(sale, 'RESOURCE_COMMAND');
  const breakDown = () => aldric.command(dismantle);
  const [accepted, rejected] = await Promise.all(saleFirst ? [sell(), breakDown()] : [breakDown(), sell()]);
  assert.match(accepted.type, /_ACK$/, accepted.data.reason);
  assert.match(rejected.type, /_REJECTED$/);
  assert.match(rejected.data.reason, saleFirst ? /unavailable.*Refresh/ : /Resource state changed/);

  const current = (await aldric.state()).data.game;
  assert.deepEqual(current.inventory.Aldric, [item('loot', 'LT039', saleFirst ? 1 : 2)]);
  assert.equal(current.equipped.Aldric.Weapon, 'EQ004', 'the separately equipped copy remains');
  assert.deepEqual(stash.snapshot(current).items, receipt.recovered, 'the Stash copy remains');
  assert.equal(current.gold, initial.gold + (saleFirst ? price : 0));
  assert.deepEqual(current.lootDeck, saleFirst ? initial.lootDeck : ['LT031', 'LT039']);
  assert.deepEqual(current.equipmentDecks.Uncommon, saleFirst ? initial.equipmentDecks.Uncommon : ['EQ015', 'EQ004']);
  assert.equal(prep.state(current).receipts.length, saleFirst ? 0 : 1);
 } finally {
  aldric?.socket.terminate();
  await stopHost(host);
  await fs.rm(dir, {recursive: true, force: true});
 }
});
