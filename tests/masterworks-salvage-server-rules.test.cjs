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
const allocation = require('../public/party-stash-allocation-1061.js');
const stash = require('../public/party-stash-rules-1061.js');
const merchant = require('../public/merchant-terrain-rules-33627.js');
const downtimeResources = require('../public/downtime-resource-rules-33622.js');
const forge = require('../public/masterworks-forge-1061.js');
const instances = require('../public/equipment-instances-1061.js');

const room = 'MASTERWORKS-SALVAGE-HALL';
const epoch = 4;
const item = (kind, id, qty = 1) => ({key: `${kind}:${id}`, kind, id, qty});
const outcome = {quest: 'Q003', day: 4, outcome: 'Completed'};

function fixture({extraRecovered = []} = {}) {
 const game = {
  partyHeroes: ['Aldric', 'Seraphine', 'Lyra'], activeHero: 'Aldric', round: 4, phase: 'Hero Phase',
  hp: 14, actions: 0, hero: {x: 0, y: 0}, seraphine: {hp: 11, actions: 0, x: 0, y: 0}, lyra: {hp: 0, actions: 0, x: 1, y: 0},
  heroDeck: [], heroHand: [], heroDiscard: [], seraphineDeck: [], seraphineHand: [], seraphineDiscard: [],
  lyraDeck: [], lyraHand: [], lyraDiscard: [], inventory: {
   Aldric: [item('equipment', 'EQ004'), item('loot', 'LT039')], Seraphine: [], Lyra: [item('equipment', 'EQ004'), ...extraRecovered],
  },
  equipped: {Aldric: {Weapon: 'EQ004', Accessory: []}, Seraphine: {Accessory: []}, Lyra: {Armor: 'EQ086', Accessory: []}},
  partyQuestItems: [], lootDeck: ['LT039', 'LT031', 'LT039'], lootDiscard: [], equipmentDecks: {Common: ['EQ001'], Uncommon: ['EQ015']},
  searchDeck: [], encDeck: [], pool: [], gold: 60, reputation: 0, xp: {Aldric: 230, Seraphine: 210, Lyra: 250},
  levels: {Aldric: 2, Seraphine: 2, Lyra: 3}, partyLore1058: 3, questTransitionAuthority33626: {epoch},
  tiles: {'0,0': {id: 'L000', name: 'Stonebrook', enemies: [], edges: {E: true}}, '1,0': {id: 'L017', name: 'Fallen Watchtower', enemies: [], edges: {W: true}}},
  campaign: {
   questStatus: {Q003: 'Completed'}, history: [outcome], lastQuestOutcome: outcome, instanceId32537: 'masterworks-hall',
   activeEvent: 'WE001', currentQuest: 'Q003', day: 5, downtime: true, masterworksDowntime1061: true, masterworksDowntimeAuthority1061: 'masterworks-hall',
   heroFates: {Lyra: {status: 'Lost', quest: 'Q003', day: 4, cause: 'Enemy Attack', locationKey: '1,0', completedQuests: ['Q001']}},
  },
 };
 const result = stash.recover(game, 'Lyra', {
  deathReceiptId: 'lyra-lost-q003', defeatResolved: true, definition: (kind, id) => merchant.definition(id, kind),
 });
 assert.equal(result.error, undefined);
 assert.deepEqual(result.receipt.recovered.map(row => row.item.id), ['EQ004', ...extraRecovered.map(row => row.id), 'EQ086']);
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

test('room mounted Salvaging consumes an exact enhancement, keeps its base, and resumes from the saved receipt', {timeout: 20000}, async () => {
 const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'ascendance-masterworks-mounted-salvage-'));
 const players = [];
 let host;
 try {
  const port = await reservePort(), file = path.join(dir, `${room}.json`);
  const {game} = fixture();
  game.tiles['0,0'] = {id: 'L089', name: 'Worldforge', enemies: [], revealed: true, visited: true};
  game.campaign.knownBlueprints = ['BP-XR017'];
  game.campaign.professionMastery3280 = {Blacksmithing: 7};
  game.equipped.Aldric.Armor = 'EQ086';
  game.inventory.Aldric = [item('loot', 'LT100'), item('loot', 'LT037'), item('loot', 'LT039', 2)];
  game.gold = 200;
  const recipeId = 'XR017', quote = forge.playerQuote(game, 'Aldric', {recipeId});
  const target = quote.targets.find(row => row.slot === 'Armor');
  const mounted = forge.playerCraftAndInstall(game, 'Aldric', {recipeId, commandId: 'mount-before-save', reference: quote.reference,
   targetReference: target.reference});
  assert.equal(mounted.error, undefined);
  assert.equal(instances.eternalSteelArmor(game, 'Aldric'), 2);
  await fs.writeFile(file, JSON.stringify({state: {game, adventureStarted32723: true}}));
  host = await startHost(dir, port);
  const aldric = await connect(port, 'Aldric'), seraphine = await connect(port, 'Seraphine');
  players.push(aldric, seraphine);
  const initial = await aldric.state();
  const {downtime, resource} = (await aldric.available()).data;
  const token = downtime.preparation.token;
  const selection = salvage.options(initial.data.game, 'Aldric', {resourceSequence: resource.seq}).find(row => row.source === 'mounted');
  const cmd = {id: 'salvage-mounted-armor', type: 'DT09', token, itemRef: selection.itemRef};
  assert.match((await seraphine.command({...cmd, hero: 'Aldric'})).data.reason, /own connected Hero/);
  assert.match((await seraphine.command(cmd)).data.reason, /salvage copy.*unavailable/);

  await fs.mkdir(file + '.tmp');
  assert.match((await aldric.command(cmd)).data.reason, /could not be saved/);
  const blocked = await seraphine.state();
  assert.equal(blocked.revision, initial.revision);
  assert.equal(instances.eternalSteelArmor(blocked.data.game, 'Aldric'), 2);
  assert.deepEqual(blocked.data.game.lootDeck, game.lootDeck);
  assert.deepEqual(prep.state(blocked.data.game).receipts, []);
  await fs.rmdir(file + '.tmp');

  const accepted = await aldric.command(cmd);
  assert.equal(accepted.type, 'DOWNTIME_COMMAND_ACK', accepted.data.reason);
  const details = {source: 'mounted', itemId: recipeId, materialId: 'LT039', quantity: 1,
   copyId: mounted.receipt.enhancementId, targetId: mounted.receipt.targetId, baseItemId: 'EQ086'};
  assert.deepEqual(accepted.data.result.receipt.details, details);
  assert.equal((await aldric.command(cmd)).data.duplicate, true);
  assert.match((await aldric.command({...cmd, id: 'repeat-mounted-salvage'})).data.reason, /already completed/);
  const synced = await seraphine.wait(0, packet => packet.type === 'STATE' && packet.revision === accepted.revision);

  function assertCommitted(current) {
   assert.equal(instances.eternalSteelArmor(current, 'Aldric'), 0);
   assert.equal(current.equipped.Aldric.Armor, 'EQ086');
   assert.deepEqual(current.inventory.Aldric, [item('loot', 'LT039')]);
   assert.deepEqual(current.lootDeck, ['LT031', 'LT039']);
   assert.deepEqual(current.equipmentDecks, game.equipmentDecks);
   assert.equal(current.gold, game.gold);
   assert.deepEqual(prep.state(current).receipts, [{hero: 'Aldric', activity: 'DT09', details}]);
   assert.equal(current.campaign[forge.field].receipts.at(-1).operation, 'salvage');
  }
  assertCommitted(synced.data.game);
  for (const player of players) player.socket.terminate();
  await stopHost(host);
  host = await startHost(dir, port);
  const rejoined = await connect(port, 'Aldric', aldric.token);
  players.push(rejoined);
  assertCommitted((await rejoined.state()).data.game);
  assert.equal((await rejoined.command(cmd)).data.duplicate, true);
 } finally {
  for (const player of players) player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir, {recursive: true, force: true});
 }
});

test('room Hall editing and Stash Salvaging preserve exact ownership, free memorials and receipts', {timeout: 20000}, async () => {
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
  const initialRef = salvageCopy(initial, aldric.hero, options.resource.seq, 'stash');
  const edit = {id: 'edit-lyra', op: 'EPITAPH', type: 'DT12', token, receiptKey: receipt.key,
   text: 'We remember Lyra.\nHer courage stays with us.'};
  assert.match((await aldric.command({...edit, hero: 'Seraphine'})).data.reason, /own connected Hero/);
  assert.match((await seraphine.command({...edit, token: 'stale'})).data.reason, /Downtime has changed/);
  assert.match((await seraphine.command({...edit, questEpoch33626: epoch - 1})).data.reason, /Quest changed/);
  assert.match((await seraphine.command({...edit, receiptKey:'forged'})).data.reason, /confirmed permanent-death receipt/);

  const blockedWrite = saveFile + '.tmp';
  await fs.mkdir(blockedWrite);
  assert.match((await seraphine.command(edit)).data.reason, /could not be saved/);
  const rejected = await seraphine.state();
  assert.equal(rejected.revision, starting.revision);
  assert.deepEqual(hall.snapshot(rejected.data.game), hall.snapshot(initial));
  assert.equal(rejected.data.game.downtimeAuthority33622?.commands?.[edit.id], undefined);
  await fs.rmdir(blockedWrite);

  const savedEdit = await seraphine.command(edit);
  const epitaph = {text:edit.text,hero:'Seraphine',heroInstance:1};
  assert.equal(savedEdit.type,'DOWNTIME_COMMAND_ACK',savedEdit.data.reason);
  assert.deepEqual(savedEdit.data.result,{receiptKey:receipt.key,epitaph,changed:true});
  assert.deepEqual(savedEdit.data.downtime.preparation.receipts, []);
  const hallNotice = await aldric.wait(0, packet => packet.type === 'STATE' && packet.revision === savedEdit.revision);
  assert.deepEqual(hall.snapshot(hallNotice.data.game), [{...hall.snapshot(initial)[0], epitaph}]);
  assert.equal((await seraphine.command(edit)).data.duplicate, true);
  assert.match((await seraphine.command({...edit,text:'Other text'})).data.reason, /already used/);
  assert.match((await aldric.command({id:'first-salvage',token,type:'DT09',itemRef:initialRef})).data.reason, /unavailable.*Refresh/);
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
   assert.deepEqual(hall.snapshot(current), [{...hall.snapshot(initial)[0], epitaph}]);
  }

  assertCanonical(peerNotice.data.game);
  assert.equal((await winner.command(winningClaim)).data.duplicate, true);
  assert.match((await winner.command({...winningClaim, itemRef: 'different copy'})).data.reason, /already used/);
  const stalePatch = aldric.send('GAME_PATCH_3322', {baseRevision: starting.revision, questEpoch33626: epoch, state: starting.data});
  await aldric.wait(stalePatch, packet => packet.type === 'STATE_REJECTED');
  const current = await aldric.state();
  const forged = structuredClone(current.data);
  delete forged.game.campaign.masterworksRemembrance1061;
  delete forged.game.campaign[prep.preparationKey];
  forged.game.campaign.partyStash1061.items.push(receipt.recovered[0]);
  const freshPatch = aldric.send('GAME_PATCH_3322', {baseRevision: current.revision, questEpoch33626: epoch, state: forged});
  await aldric.wait(freshPatch, packet => ['STATE', 'GAME_PATCH_REJECTED_3322'].includes(packet.type));
  for (const player of players) assertCanonical((await player.state()).data.game);
  assertCanonical(JSON.parse(await fs.readFile(saveFile, 'utf8')).state.game);

  for (const player of players) player.socket.terminate();
  await stopHost(host);
  host = await startHost(dir, port);
  const rejoinedWinner = await connect(port, winner.hero, winner.token);
  players.push(rejoinedWinner);
  const rejoinedEditor = winner.hero === seraphine.hero ? rejoinedWinner : await connect(port, seraphine.hero, seraphine.token);
  if(rejoinedEditor !== rejoinedWinner)players.push(rejoinedEditor);
  assertCanonical((await rejoinedWinner.state()).data.game);
  assert.equal((await rejoinedWinner.command(winningClaim)).data.duplicate, true);
  assert.equal((await rejoinedEditor.command(edit)).data.duplicate, true);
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

test('room Party Stash claims an exact balance, retries a failed save, and replays only the owning Hero’s receipt', {timeout: 20000}, async () => {
 const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'ascendance-masterworks-allocation-'));
 const players = [];
 let host;
 try {
  const port = await reservePort();
  const {game, receipt} = fixture({extraRecovered:[item('loot','LT031',9)]});
  const saveFile = path.join(dir, room + '.json');
  await fs.writeFile(saveFile, JSON.stringify({state:{game,adventureStarted32723:true}}));
  host = await startHost(dir, port);
  const aldric = await connect(port, 'Aldric'), seraphine = await connect(port, 'Seraphine');
  players.push(aldric,seraphine);

  const initial = (await aldric.state()).data.game;
  const {downtime,resource} = (await aldric.available()).data;
  const token = downtime.preparation.token;
  const discharged = await aldric.command({id:'salvage-before-allocation',type:'DT09',token,
   itemRef:salvageCopy(initial,aldric.hero,resource.seq,'inventory')});
  assert.equal(discharged.type, 'DOWNTIME_COMMAND_ACK', discharged.data.reason);

  const baseline = await aldric.state();
  const selected = allocation.options(baseline.data.game,'Aldric').find(row => row.itemId === 'LT031');
  assert.equal(selected.entryId,receipt.recovered[1].id);
  assert.equal(selected.maxQuantity,9);
  const claim = {id:'claim-ore',op:'STASH_ALLOCATE',type:'STASH',token,stashId:selected.stashId,quantity:3};
  assert.match((await seraphine.command({...claim,hero:'Aldric'})).data.reason, /own connected Hero/);
  assert.match((await aldric.command({...claim,token:'stale'})).data.reason, /Downtime has changed/);
  assert.match((await aldric.command({...claim,quantity:10})).data.reason, /copy or quantity changed/);

  const blockedWrite = saveFile + '.tmp';
  await fs.mkdir(blockedWrite);
  assert.match((await aldric.command(claim)).data.reason, /could not be saved/);
  const rejected = await seraphine.state();
  assert.equal(rejected.revision, baseline.revision);
  assert.deepEqual(rejected.data.game.campaign.partyStash1061, baseline.data.game.campaign.partyStash1061);
  assert.deepEqual(rejected.data.game.inventory, baseline.data.game.inventory);
  assert.equal(rejected.data.game.downtimeAuthority33622?.commands?.[claim.id], undefined);
  await fs.rmdir(blockedWrite);

  const accepted = await aldric.command(claim);
  assert.equal(accepted.type,'DOWNTIME_COMMAND_ACK',accepted.data.reason);
  assert.deepEqual(accepted.data.result,{stashId:selected.stashId,entryId:selected.entryId,kind:'loot',itemId:'LT031',quantity:3,remaining:6});
  assert.deepEqual(accepted.data.downtime.preparation.receipts,[discharged.data.result.receipt]);
  assert.equal((await aldric.command(claim)).data.duplicate,true);
  assert.match((await seraphine.command(claim)).data.reason,/already used/);
  assert.match((await seraphine.command({...claim,id:'stale-balance'})).data.reason,/copy or quantity changed/);

  function assertClaimed(current){
   assert.deepEqual(current.inventory.Aldric, [...baseline.data.game.inventory.Aldric,item('loot','LT031',3)]);
   assert.deepEqual(current.inventory.Seraphine, baseline.data.game.inventory.Seraphine);
   assert.deepEqual(current.campaign.partyStash1061.receipts, {[receipt.key]:receipt});
   assert.deepEqual(current.campaign.partyStash1061.items.find(row=>row.id===selected.entryId).item,item('loot','LT031',6));
   assert.deepEqual(hall.snapshot(current),hall.snapshot(baseline.data.game));
   for(const field of ['lootDeck','equipmentDecks','gold','xp','equipped'])assert.deepEqual(current[field],baseline.data.game[field]);
   assert.deepEqual(prep.state(current).receipts,[discharged.data.result.receipt]);
  }

  const notice = await seraphine.wait(0,packet=>packet.type==='STATE'&&packet.revision===accepted.revision);
  assertClaimed(notice.data.game);
  assertClaimed(JSON.parse(await fs.readFile(saveFile,'utf8')).state.game);

  for(const player of players)player.socket.terminate();
  await stopHost(host);
  host = await startHost(dir,port);
  const rejoined = await connect(port,'Aldric',aldric.token);
  players.push(rejoined);
  const loaded = (await rejoined.state()).data.game;
  assertClaimed(loaded);
  assert.equal((await rejoined.command(claim)).data.duplicate,true);
 } finally {
  for(const player of players)player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir,{recursive:true,force:true});
 }
});
