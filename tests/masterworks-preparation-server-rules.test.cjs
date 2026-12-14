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
const legacy = require('../public/downtime-rules-33622.js');
const encounterDeck = require('../public/encounter-deck-rules-33624.js');
const {LOOT} = require('../public/encounter-effects-v1070.js');
const questRewards = require('../public/quest-rewards-rules-33622.js');
const firstVisit = require('../public/first-visit-rules-v1061.js');
const earlyMasterForge = require('./master-forge-equipment-proof-data.cjs');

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
   currentQuest: 'Q025', day: 13, downtime: true, masterworksDowntime1061: true, masterworksDowntimeAuthority1061: 'prep-ironspine',
   serviceAccess: {L088: true, L094: true}, professionMastery3280: {Blacksmithing: 4},
  },
 };
}

function silverIngotFixture() {
 const game = fixture();
 const completed = {quest: 'Q003', day: 1, outcome: 'Completed'};
 Object.assign(game.campaign, {currentQuest: 'Q003', activeEvent: 'WE001', day: 2, questStatus: {Q003: 'Completed'},
  history: [completed], lastQuestOutcome: completed, serviceAccess: {L000: true}, professionMastery3280: {Blacksmithing: 2}});
 game.tiles = {'0,0': {id: 'L000', name: 'Stonebrook', revealed: true, enemies: []}};
 game.lyra.x = 0;
 game.inventory = {Aldric: [item('LT035', 2), item('LT034', 1)], Lyra: [item('LT035', 2), item('LT034', 1)]};
 game.lootDeck = ['LT039', 'LT097', 'LT015'];
 game.lootDiscard = ['LT032'];
 for (const hero of game.partyHeroes) assert.equal(legacy.act(game, hero, 'Craft').error, undefined);
 return game;
}

for (const [recipeId, questItemId, site, legacyCustody] of [
 ['CR157', 'LT126', 'L017', false],
 ['CR172', 'LT120', 'L032', true],
]) test(`${recipeId} room restores existing Quest stock after high-tier profession Gather`, {timeout: 20000}, async () => {
 const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'asc-gather-restoration-'));
 const players = [];
 let host;
 try {
  const game = fixture(), recipe = legacy.recipe(recipeId), port = await reservePort();
  const file = path.join(dir, room + '.json');
  const finish = {quest: 'Q003', event: 'WE001', day: 1, outcome: 'Completed'};
  Object.assign(game.campaign, {currentQuest: 'Q003', activeEvent: 'WE001', day: 2, history: [finish],
   lastQuestOutcome: finish, questStatus: {Q003: 'Completed'}, serviceAccess: {[site]: true},
   professionMastery3280: {Enchanting: 10}});
  game.tiles = {'0,0': {id: site, name: recipe.tool, revealed: true, enemies: []}};
  game.lyra.x = 0;
  game.gold = 100;
  game.inventory.Aldric = recipe.materials.filter(row => legacyCustody || row.id !== questItemId)
   .map(({id, qty}) => item(id, qty));
  game.inventory.Lyra = [item('LT130', 1)];
  const restoredItems = ['LT118', questItemId];
  game.partyQuestItems = legacyCustody ? ['LT118'] : restoredItems;
  await fs.writeFile(file, JSON.stringify({state: {game, adventureStarted32723: true}}));
  host = await startHost(dir, port);
  const actor = await connect(port, 'Aldric'), peer = await connect(port, 'Lyra');
  players.push(actor, peer);
  const before = (await actor.state()).data.game, token = legacy.token(before);
  const gather = {id: `gather-before-${recipeId}`, token, op: 'ACTIVITY', type: 'Gather', profession: 'Enchanting'};
  const gathered = await peer.command(gather);
  assert.equal(gathered.type, 'DOWNTIME_COMMAND_ACK', gathered.data.reason);
  assert.equal(gathered.data.result.materialIds.length, 2);
  assert.ok(gathered.data.result.materialIds.every(id => !LOOT[id]?.quest));
  const afterGather = (await actor.state()).data.game;
  assert.deepEqual(afterGather.partyQuestItems, before.partyQuestItems);
  assert.deepEqual(afterGather.inventory.Aldric, before.inventory.Aldric);
  assert.deepEqual(afterGather.inventory.Lyra.filter(row => LOOT[row.id]?.quest), before.inventory.Lyra);

  const chosen = await actor.command({id: `craft-activity-${recipeId}`, token, op: 'ACTIVITY', type: 'Craft'});
  assert.equal(chosen.type, 'DOWNTIME_COMMAND_ACK', chosen.data.reason);
  const craft = {id: `restore-${recipeId}`, token, op: 'CRAFT_RECIPE', type: 'CraftRecipe', recipeId};
  const accepted = await actor.command(craft);
  assert.equal(accepted.type, 'DOWNTIME_COMMAND_ACK', accepted.data.reason);
  assert.equal(accepted.data.result.goldSpent, recipe.gold);
  const verify = state => {
   const spent = recipe.materials.filter(row => row.id !== questItemId).flatMap(row => Array(row.qty).fill(row.id));
   assert.equal(state.gold, before.gold - recipe.gold);
   assert.deepEqual(state.inventory.Aldric, []);
   assert.deepEqual(state.inventory.Lyra, afterGather.inventory.Lyra);
   assert.deepEqual(state.partyQuestItems, restoredItems);
   assert.deepEqual(state.lootDeck, before.lootDeck);
   assert.deepEqual(state.lootDiscard, [...before.lootDiscard, ...spent]);
  };
  verify((await peer.state()).data.game);
  for (const player of players) player.socket.terminate();
  await stopHost(host); host = await startHost(dir, port);
  const rejoined = await connect(port, 'Aldric', actor.token);
  players.push(rejoined);
  assert.equal((await rejoined.command(craft)).data.duplicate, true);
  verify((await rejoined.state()).data.game);
  verify(JSON.parse(await fs.readFile(file, 'utf8')).state.game);
 } finally {
  for (const player of players) player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir, {recursive: true, force: true});
 }
});

function goldIngotFixture() {
 const game = fixture();
 delete game.campaign.masterworksDowntime1061;
 delete game.campaign.masterworksDowntimeAuthority1061;
 game.tiles['0,0'] = {id: 'L089', name: 'High Forge', revealed: true, enemies: []};
 game.lyra.x = 0;
 game.inventory = {Aldric: [item('LT036', 2), item('LT034', 1)], Lyra: [item('LT036', 2), item('LT034', 1)]};
 game.lootDeck = ['LT039', 'LT098', 'LT015'];
 game.lootDiscard = ['LT032'];
 for (const hero of game.partyHeroes) assert.equal(legacy.act(game, hero, 'Craft').error, undefined);
 return game;
}

const additionalMasterForge=[
 {id:'CR056',result:'EQ092',baseGold:105,gold:100,time:6,mastery:4,rarity:'Rare',
  materials:[['LT039','Steel Ingot',5],['LT100','Dwarven Steel Bar',1],['LT051','Fine Leather',2]]},
 {id:'CR041',result:'EQ011',baseGold:170,gold:165,time:7,mastery:7,rarity:'Epic',tier:'IV',
  materials:[['LT039','Steel Ingot',5],['LT100','Dwarven Steel Bar',1],['LT078','Captain Crest',1]]},
];
for(const spec of [...earlyMasterForge,...additionalMasterForge])test(`${spec.id} room settles the printed Tier ${spec.tier??'III'} Master Forge craft and persists on restart`,{timeout:20000},async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-early-master-forge-')),players=[];
 let host;
 try{
  const game=fixture(),port=await reservePort(),file=path.join(dir,room+'.json');
  const completion={quest:'Q027',event:'WE009',day:3,outcome:'Completed'};
  Object.assign(game.campaign,{currentQuest:'Q027',day:4,lastQuestOutcome:completion,history:[completion],
   questStatus:{Q027:'Completed'},serviceAccess:{L089:true},professionMastery3280:{Blacksmithing:spec.mastery}});
  game.tiles={'0,0':{id:'L089',name:'High Forge',revealed:true,visited:true,enemies:[]}};
  game.lyra.x=0;
  game.gold=spec.baseGold+13;
  const materials=spec.materials.map(([id,,qty])=>[id,qty]);
  game.inventory.Aldric=materials.map(([id,qty])=>item(id,qty));
  const {rarity}=spec,tier=spec.tier??'III';
  game.equipmentDecks[rarity]=[...(rarity==='Rare'?['EQ009','EQ023']:['EQ019','EQ026']),spec.result];
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  const aldric=await connect(port,'Aldric'),lyra=await connect(port,'Lyra');players.push(aldric,lyra);
  const initial=(await aldric.state()).data.game,recipe=legacy.recipe(spec.id);
  assert.deepEqual([recipe.tool,recipe.actions,recipe.gold,recipe.tier,recipe.resultId],
   ['Master Forge',spec.time,spec.baseGold,tier,spec.result]);
  assert.deepEqual(recipe.materials.map(({id,name,qty})=>[id,name,qty]),spec.materials);
  const token=legacy.token(initial),craft={id:`forge-${spec.id}`,token,op:'CRAFT_RECIPE',type:'CraftRecipe',recipeId:spec.id};
  assert.match((await aldric.command({...craft,id:'before-activity'})).data.reason,/Choose Craft/);
  assert.equal((await aldric.command({id:'choose-craft',token,op:'ACTIVITY',type:'Craft'})).type,'DOWNTIME_COMMAND_ACK');
  const before=(await aldric.state()).data.game;
  for(const [mutate,error] of [
   [trial=>{trial.campaign.facilityChanges={L089:{disabled:['Master Forge']}}},/Requires Master Forge/],
   [trial=>{trial.campaign.professionMastery3280.Blacksmithing--},new RegExp(`Blacksmithing Tier ${tier}`)],
   [trial=>{trial.gold=spec.gold-1},/Gold/],
   [trial=>{
    const deck=trial.equipmentDecks[rarity],id=deck.splice(deck.indexOf(spec.result),1)[0];
    trial.inventory.Lyra.push({key:`equipment:${id}`,kind:'equipment',id,qty:1});
   },new RegExp(`party already has the only printed|available card in the ${rarity} Equipment Deck`)],
  ]){
   const trial=structuredClone(before);
   mutate(trial);
   const prior=structuredClone(trial);
   assert.match(legacy.craft(trial,'Aldric',spec.id).error,error);
   assert.deepEqual(trial,prior);
  }
  await fs.mkdir(file+'.tmp');
  try{
   assert.match((await aldric.command(craft)).data.reason,/could not be saved/);
   assert.deepEqual((await lyra.state()).data.game,before);
  }finally{await fs.rmdir(file+'.tmp');}
  const accepted=await aldric.command(craft);
  assert.equal(accepted.type,'DOWNTIME_COMMAND_ACK',accepted.data.reason);
  assert.equal(accepted.data.result.goldSpent,spec.gold);
  assert.equal(accepted.data.result.forgeDiscount,5);
  assert.deepEqual(accepted.data.result.materials.map(({id,qty})=>[id,qty]),materials);
  const visible=await lyra.wait(0,packet=>packet.type==='STATE'&&packet.revision===accepted.revision);
  for(const player of players)player.socket.terminate();
  await stopHost(host);
  host=await startHost(dir,port);
  const rejoined=await connect(port,'Aldric',aldric.token);players.push(rejoined);
  const duplicate=await rejoined.command(craft);
  assert.equal(duplicate.data.duplicate,true);
  assert.deepEqual(duplicate.data.result,accepted.data.result);
  const saved=JSON.parse(await fs.readFile(file,'utf8')).state.game;
  for(const settled of [visible.data.game,(await rejoined.state()).data.game,saved]){
   assert.equal(settled.gold,18);
   assert.equal(settled.actions,before.actions);
   assert.equal(settled.lyra.actions,before.lyra.actions);
   assert.deepEqual(settled.tiles,before.tiles);
   assert.deepEqual(settled.equipped,before.equipped);
   assert.deepEqual(settled.inventory.Aldric,[{key:`equipment:${spec.result}`,kind:'equipment',id:spec.result,qty:1}]);
   assert.deepEqual(settled.inventory.Lyra,before.inventory.Lyra);
   assert.deepEqual(settled.equipmentDecks[rarity],before.equipmentDecks[rarity].filter(id=>id!==spec.result));
   assert.deepEqual(settled.lootDeck,before.lootDeck);
   assert.deepEqual(settled.lootDiscard,materials.flatMap(([id,qty])=>Array(qty).fill(id)));
  }
 }finally{
  for(const player of players)player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir,{recursive:true,force:true});
 }
});

for (const spec of [
 {id:'CR050',result:'EQ097',rarity:'Common',gold:35,materials:[['LT101',1],['LT097',1],['LT055',1]]},
 {id:'CR058',result:'EQ099',rarity:'Uncommon',gold:40,materials:[['LT097',1],['LT055',2],['LT101',1]]},
 {id:'CR081',result:'EQ106',rarity:'Rare',gold:75,time:4,tool:'Enchanting Table',mastery:4,
  materials:[['LT102',1],['LT061',2],['LT069',1]]},
 {id:'CR083',result:'EQ116',rarity:'Rare',gold:90,time:5,tool:'Enchanting Table',mastery:4,
  materials:[['LT043',2],['LT062',1],['LT069',2]]},
 {id:'CR086',result:'EQ064',rarity:'Rare',gold:95,time:5,tool:'Enchanting Table',mastery:4,
  materials:[['LT043',2],['LT062',1],['LT103',1],['LT069',1]]},
]) test(spec.tool?`${spec.id} Enchanting Table spends the printed Runic Ink and transfers the stocked result on restart`:
 `${spec.id} Jeweler's Bench spends the exact Silver Ingot and transfers one stocked accessory`, {timeout:20000}, async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-jewelry-recipe-room-'));
 const players=[];
 let host;
 try{
  const game=silverIngotFixture(),port=await reservePort(),file=path.join(dir,room+'.json');
  game.campaign.professionMastery3280={Enchanting:spec.mastery??2};
  if(spec.tool)game.gold=spec.gold+13;
  game.inventory.Aldric=spec.materials.map(([id,qty])=>item(id,qty));
  game.lootDeck=['LT039','LT015',...(spec.id==='CR083'?['LT043']:[])];
  game.equipmentDecks={[spec.rarity]:[spec.result]};
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  const aldric=await connect(port,'Aldric'),lyra=await connect(port,'Lyra');
  players.push(aldric,lyra);
  const before=(await aldric.state()).data.game;
  const blocked=structuredClone(before);
  blocked.campaign.professionMastery3280={Enchanting:spec.mastery?spec.mastery-1:0};
  assert.match(legacy.craftState(blocked,'Aldric',spec.id).error,spec.mastery?/Tier III/:/Tier II/);
  const craft={id:`craft-${spec.id}`,op:'CRAFT_RECIPE',type:'CraftRecipe',recipeId:spec.id,token:legacy.token(before)};
  if(spec.tool){
   const recipe=legacy.recipe(spec.id);
   assert.deepEqual([recipe.tool,recipe.tier,recipe.actions,recipe.gold,recipe.resultId],
    [spec.tool,'III',spec.time,spec.gold,spec.result]);
   assert.deepEqual(recipe.materials.map(({id,qty})=>[id,qty]),spec.materials);
   for(const [setup,error] of [
    [trial=>{trial.campaign.facilityChanges={L000:{disabled:[spec.tool]}}},/Requires Enchanting Table/],
    [trial=>{
     const id=trial.equipmentDecks.Rare.pop();
     trial.inventory.Lyra.push({key:`equipment:${id}`,kind:'equipment',id,qty:1});
    },/party already has the only printed|available card in the Rare Equipment Deck/],
   ]){
    const trial=structuredClone(before);setup(trial);
    const unchanged=structuredClone(trial);
    assert.match(legacy.craft(trial,'Aldric',spec.id).error,error);
    assert.deepEqual(trial,unchanged);
   }
   await fs.mkdir(file+'.tmp');
   try{
    assert.match((await aldric.command(craft)).data.reason,/could not be saved/);
    assert.deepEqual((await lyra.state()).data.game,before);
   }finally{await fs.rmdir(file+'.tmp');}
  }
  const accepted=await aldric.command(craft);
  assert.equal(accepted.type,'DOWNTIME_COMMAND_ACK',accepted.data.reason);
  assert.equal(accepted.data.result.goldSpent,spec.gold);
  assert.deepEqual(accepted.data.result.materials.map(({id,qty})=>[id,qty]),spec.materials);
  const peer=await lyra.wait(0,packet=>packet.type==='STATE'&&packet.revision===accepted.revision);
  for(const player of players)player.socket.terminate();
  await stopHost(host);
  host=await startHost(dir,port);
  const rejoined=await connect(port,'Aldric',aldric.token);
  players.push(rejoined);
  assert.equal((await rejoined.command(craft)).data.duplicate,true);
  const repeated=await rejoined.command({...craft,id:`repeat-${spec.id}`});
  assert.equal(repeated.type,'DOWNTIME_COMMAND_REJECTED',repeated.data.reason);
  for(const settled of [peer.data.game,(await rejoined.state()).data.game,JSON.parse(await fs.readFile(file,'utf8')).state.game]){
   assert.equal(settled.gold,before.gold-spec.gold);
   assert.equal(settled.actions,before.actions);
   assert.deepEqual(settled.inventory.Aldric.map(({id,qty})=>({id,qty})),[{id:spec.result,qty:1}]);
   assert.deepEqual(settled.inventory.Lyra,before.inventory.Lyra);
   assert.deepEqual(settled.equipmentDecks[spec.rarity],[]);
   assert.deepEqual(settled.lootDiscard,[...before.lootDiscard,...spec.materials.flatMap(([id,qty])=>Array(qty).fill(id))]);
  }
  if(spec.id==='CR083'){
   const peer=await connect(port,'Lyra',lyra.token);
   players.push(peer);
   const crafted=(await rejoined.state()).data.game,token=prep.token(crafted);
   const equipped=structuredClone(crafted);
   equipped.inventory.Aldric=[];
   equipped.equipped.Aldric.Weapon=spec.result;
   const blocked=salvage.availability(equipped,'Aldric');
   assert.equal(blocked.options.length,0);
   assert.ok(blocked.unavailable.some(row=>row.itemId===spec.result&&row.reason==='Unequip this item before Salvaging.'));
   const [copy]=salvage.options(crafted,'Aldric');
   assert.deepEqual([copy.itemId,copy.materialId,copy.quantity],[spec.result,'LT043',1]);
   const command={id:'salvage-crafted-eq116',type:'DT09',token,itemRef:copy.itemRef};
   assert.equal((await peer.command(command)).type,'DOWNTIME_COMMAND_REJECTED');
   const result=await rejoined.command(command);
   assert.equal(result.type,'DOWNTIME_COMMAND_ACK',result.data.reason);
   assert.deepEqual(result.data.result.receipt,{hero:'Aldric',activity:'DT09',
    details:{source:'inventory',itemId:'EQ116',materialId:'LT043',quantity:1}});
   assert.equal((await rejoined.command(command)).data.duplicate,true);
   assert.equal((await rejoined.command({...command,id:'repeat-salvage-eq116'})).type,'DOWNTIME_COMMAND_REJECTED');
   for(const settled of [(await rejoined.state()).data.game,JSON.parse(await fs.readFile(file,'utf8')).state.game]){
    assert.deepEqual(settled.inventory.Aldric,[item('LT043',1)]);
    assert.deepEqual(settled.equipmentDecks.Rare,['EQ116']);
    assert.deepEqual(settled.lootDeck,['LT039','LT015']);
    assert.equal(settled.gold,crafted.gold);
   }
  }
 }finally{
  for(const player of players)player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir,{recursive:true,force:true});
 }
});

test('CR002 room allocates the last Common Iron Longsword once without charging the other Hero', {timeout: 20000}, async () => {
 const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'asc-ordinary-equipment-stock-room-'));
 const players = [];
 let host;
 try {
  const game = silverIngotFixture(), port = await reservePort(), file = path.join(dir, `${room}.json`);
  const ingredients = [item('LT031', 3), item('LT034', 1)];
  game.inventory = {Aldric: structuredClone(ingredients), Lyra: structuredClone(ingredients)};
  game.equipped.Aldric.Weapon = 'EQ003';
  game.equipmentDecks = {Common: ['EQ002', 'EQ003'], Rare: ['EQ005']};
  await fs.writeFile(file, JSON.stringify({state: {game, adventureStarted32723: true}}));
  host = await startHost(dir, port);
  for (const hero of game.partyHeroes) players.push(await connect(port, hero));
  const initial = await players[0].state();
  const commands = game.partyHeroes.map(hero => ({id: `cr002-stock-${hero}`, op: 'CRAFT_RECIPE',
   type: 'CraftRecipe', recipeId: 'CR002', token: legacy.token(initial.data.game)}));

  await fs.mkdir(file + '.tmp');
  const failed = await players[0].command(commands[0]);
  assert.match(failed.data.reason, /could not be saved/);
  assert.deepEqual((await players[1].state()).data.game, initial.data.game);
  await fs.rmdir(file + '.tmp');

  const replies = await Promise.all(players.map((player, index) => player.command(commands[index])));
  assert.equal(replies.filter(reply => reply.type === 'DOWNTIME_COMMAND_ACK').length, 1, JSON.stringify(replies.map(reply => reply.data.reason)));
  const winnerIndex = replies.findIndex(reply => reply.type === 'DOWNTIME_COMMAND_ACK');
  const loserIndex = 1 - winnerIndex;
  const completed = replies[winnerIndex];
  const winner = game.partyHeroes[winnerIndex], loser = game.partyHeroes[loserIndex];
  assert.equal(completed.data.result.goldSpent, 15);
  assert.match(replies[loserIndex].data.reason, /requires an available card in the Common Equipment Deck/);
  const peer = await players[loserIndex].wait(0, packet => packet.type === 'STATE' && packet.revision === completed.revision);
  for (const player of players) player.socket.terminate();
  await stopHost(host);
  host = await startHost(dir, port);
  const rejoined = await connect(port, winner, players[winnerIndex].token);
  players.push(rejoined);
  const replay = await rejoined.command(commands[winnerIndex]);
  assert.equal(replay.data.duplicate, true);
  assert.deepEqual(replay.data.result, completed.data.result);

  const restored = await rejoined.state();
  for (const {game: after} of [peer.data, restored.data]) {
   assert.equal(after.gold, initial.data.game.gold - 15);
   assert.equal(after.actions, initial.data.game.actions);
   assert.equal(after.lyra.actions, initial.data.game.lyra.actions);
   assert.equal(after.equipped.Aldric.Weapon, 'EQ003');
   assert.deepEqual(after.inventory[winner], [{key: 'equipment:EQ003', kind: 'equipment', id: 'EQ003', qty: 1}]);
   assert.deepEqual(after.inventory[loser], ingredients);
   assert.deepEqual(after.equipmentDecks, {Common: ['EQ002'], Rare: ['EQ005']});
   assert.deepEqual(after.lootDiscard, [...initial.data.game.lootDiscard, 'LT031', 'LT031', 'LT031', 'LT034']);
  }
 } finally {
  for (const player of players) player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir, {recursive: true, force: true});
 }
});

test('CR061 room Reflection Offering transfers the stocked Rosary once and rolls back a failed save', {timeout: 20000}, async () => {
 const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'asc-sacred-bench-room-'));
 const players = [];
 let host;
 try {
  const game = silverIngotFixture(), port = await reservePort(), file = path.join(dir, `${room}.json`);
  const outcome = {quest: 'Q040', outcome: 'Completed', day: 3, event: 'WE014'};
  Object.assign(game.campaign, {currentQuest: 'Q040', activeEvent: 'WE014', day: 4, history: [outcome],
   lastQuestOutcome: outcome, questStatus: {Q040: 'Completed'}, professionMastery3280: {Enchanting: 4},
   factionReputation3342: {spiritCourt: 1}});
  // Select the activity in the current Downtime scope and keep the other Hero at the neighboring tile.
  assert.equal(legacy.act(game, 'Aldric', 'Craft').error, undefined);
  game.tiles = {'0,0': {id: 'L127', name: 'Lantern Apothecary', revealed: true, enemies: []},
   '1,0': {id: 'L129', name: 'Spirit Court', revealed: true, enemies: []}};
  game.hero.x = 1;
  game.gold = 100;
  game.inventory.Aldric = [item('LT070', 1), item('LT068', 1), item('LT059', 1)];
  game.equipmentDecks = {Rare: ['EQ005', 'EQ105']};
  assert.equal(firstVisit.entry(game, '1,0', 'Aldric'), true);
  await fs.writeFile(file, JSON.stringify({state: {game, adventureStarted32723: true}}));
  host = await startHost(dir, port);
  const aldric = await connect(port, 'Aldric'), lyra = await connect(port, 'Lyra');
  players.push(aldric, lyra);
  const initial = await aldric.state();
  const rejected = await aldric.command({id: 'cr061-ordinary', op: 'CRAFT_RECIPE', type: 'CraftRecipe',
   recipeId: 'CR061', token: legacy.token(initial.data.game)});
  assert.match(rejected.data.reason, /Reflection Offering/);
  const service = (player, hero, data) => player.wait(player.send('MECHANICS_COMMAND', {
   hero, op: 'FIRST_VISIT_FEATURE_1061', feature: 'L129', round: game.round, questEpoch33626: epoch, ...data
  }), packet => /^MECHANICS_COMMAND_(ACK|REJECTED)$/.test(packet.type) && packet.data.id === data.id);
  const choose = {id: 'cr061-choose', action: 'choose', option: 0, target: 'Aldric'};
  assert.equal((await service(lyra, 'Lyra', {...choose, id: 'cr061-offsite'})).type, 'MECHANICS_COMMAND_REJECTED');
  const offered = await service(aldric, 'Aldric', choose);
  assert.equal(offered.type, 'MECHANICS_COMMAND_ACK', offered.data.reason);
  const index = offered.data.result.pending.choices.indexOf('craft:CR061');
  assert.ok(index >= 0);
  assert.match(offered.data.result.pending.options[index], /70 Gold/);
  const pick = {id: 'cr061-pick', action: 'pick', indices: [index]};
  const pending = await lyra.state();
  await fs.mkdir(file + '.tmp');
  const failed = await service(aldric, 'Aldric', pick);
  assert.match(failed.data.reason, /Consecrated Rosary craft could not be saved/);
  assert.deepEqual((await lyra.state()).data.game, pending.data.game);
  await fs.rmdir(file + '.tmp');
  const completed = await service(aldric, 'Aldric', pick);
  assert.equal(completed.type, 'MECHANICS_COMMAND_ACK', completed.data.reason);
  assert.equal(completed.data.result.resolved, true);
  const peer = await lyra.state();
  for (const player of players) player.socket.terminate();
  await stopHost(host);
  host = await startHost(dir, port);
  const rejoined = await connect(port, 'Aldric', aldric.token);
  players.push(rejoined);
  assert.equal((await service(rejoined, 'Aldric', pick)).data.duplicate, true);
  const restored = await rejoined.state();
  for (const {game: after} of [peer.data, restored.data]) {
   assert.equal(firstVisit.campaignUsed(after, 'L129'), true);
   assert.equal(after.gold, 30);
   assert.equal(after.actions, initial.data.game.actions);
   assert.deepEqual(after.inventory.Aldric, [{key: 'equipment:EQ105', kind: 'equipment', id: 'EQ105', qty: 1}]);
   assert.deepEqual(after.equipmentDecks, {Rare: ['EQ005']});
   assert.deepEqual(after.lootDiscard, [...initial.data.game.lootDiscard, 'LT070', 'LT068', 'LT059']);
  }
 } finally {
  for (const player of players) player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir, {recursive: true, force: true});
 }
});

const materialStockVersions = {
 ironOreStock1061:3, mythrilOreStock1061:2, refinedIronStock1061:4, steelIngotStock1061:6, obsidianStock1061:3, hardwoodStock1061:3,
 leatherHideStock1061:3, fineLeatherStock1061:3, linenClothStock1061:3, dwarvenSteelStock1061:3,fineSilkStock1061:3,goblinToothStock1061:3,goblinBannerScrapStock1061:3,
 ancientBarkStock1061:2,aetherBloomStock1061:2,wargHideStock1061:2,manaCrystalStock1061:2,spiritEssenceStock1061:2,blessedSilverStock1061:3,thickBeastHideStock1061:2,venomSacStock1061:2,wargFangStock1061:2,owlbearFeatherStock1061:3,moonstoneStock1061:2,dragonScaleFragmentStock1061:2,
 arcaneResinStock1061:2,
};
for (const [material, itemId, stockField, extraCopies, otherId, otherField, priorVersion] of [
 ['Mythril Ore', 'LT037', 'mythrilOreStock1061', 1, 'LT038', 'refinedIronStock1061'],
 ['Iron Ore', 'LT031', 'ironOreStock1061', 1, 'LT038', 'refinedIronStock1061'],
 ['Refined Iron', 'LT038', 'refinedIronStock1061', 2, 'LT039', 'steelIngotStock1061'],
 ['Steel Ingot', 'LT039', 'steelIngotStock1061', 4, 'LT038', 'refinedIronStock1061'],
 ['Obsidian Chunk', 'LT040', 'obsidianStock1061', 1, 'LT039', 'steelIngotStock1061'],
 ['Hardwood Plank', 'LT043', 'hardwoodStock1061', 1, 'LT039', 'steelIngotStock1061'],
 ['Dwarven Steel Bar from a one-copy save', 'LT100', 'dwarvenSteelStock1061', 2, 'LT038', 'refinedIronStock1061'],
 ['Dwarven Steel Bar from a two-copy save', 'LT100', 'dwarvenSteelStock1061', 1, 'LT038', 'refinedIronStock1061', 2],
 ['Fine Silk', 'LT106', 'fineSilkStock1061', 2, 'LT038', 'refinedIronStock1061'],
 ['Mana Crystal', 'LT062', 'manaCrystalStock1061', 1, 'LT068', 'spiritEssenceStock1061'],
 ['Arcane Resin', 'LT065', 'arcaneResinStock1061', 1, 'LT062', 'manaCrystalStock1061'],
 ['Moonstone', 'LT105', 'moonstoneStock1061', 1, 'LT068', 'spiritEssenceStock1061'],
 ['Spirit Essence', 'LT068', 'spiritEssenceStock1061', 1, 'LT070', 'blessedSilverStock1061'],
 ['Blessed Silver from a one-copy save', 'LT070', 'blessedSilverStock1061', 2, 'LT068', 'spiritEssenceStock1061'],
 ['Blessed Silver from a two-copy save', 'LT070', 'blessedSilverStock1061', 1, 'LT068', 'spiritEssenceStock1061', 2],
 ['Ancient Bark', 'LT045', 'ancientBarkStock1061', 1, 'LT068', 'spiritEssenceStock1061'],
 ['Aether Bloom', 'LT067', 'aetherBloomStock1061', 1, 'LT068', 'spiritEssenceStock1061'],
 ['Warg Hide', 'LT086', 'wargHideStock1061', 1, 'LT068', 'spiritEssenceStock1061'],
 ['Goblin Tooth', 'LT072', 'goblinToothStock1061', 2, 'LT038', 'refinedIronStock1061'],
 ['Goblin Banner Scrap', 'LT073', 'goblinBannerScrapStock1061', 2, 'LT038', 'refinedIronStock1061'],
]) test(`${material} stock migrates a serialized legacy room once and survives compatibility sync and restart`, {timeout: 20000}, async () => {
 const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'asc-refining-stock-room-'));
 const players = [];
 let host;
 try {
  const port = await reservePort(), game = fixture(), file = path.join(dir, `${room}.json`);
  // If the old singleton Bar was spent, restoring from this save adds the new
  // card but does not replace the spent Bar. The other cases keep a held copy.
  game.inventory.Aldric = [item(otherId, 1)];
  if (itemId === 'LT100') game.lootDiscard = [itemId];
  else game.inventory.Aldric.push(item(itemId, 1));
  if (itemId === 'LT070' && priorVersion === 2) game.lootDiscard = [itemId];
  if (itemId === 'LT031') {
   game.lootDeck = game.lootDeck.filter(id => id !== itemId);
   game.inventory.Lyra = [];
   game.lootDiscard.push(itemId);
  }
  Object.assign(game.campaign, materialStockVersions);
  if (priorVersion === undefined) delete game.campaign[stockField];
  else game.campaign[stockField] = priorVersion;
  const oldDeck = [...game.lootDeck], migratedDeck = [...oldDeck, ...Array(extraCopies).fill(itemId)];
  const assertStock = snapshot => {
   for (const [field, version] of Object.entries(materialStockVersions)) assert.equal(snapshot.campaign[field], version);
   assert.deepEqual(snapshot.lootDeck, migratedDeck);
   assert.deepEqual(snapshot.inventory, game.inventory);
   assert.deepEqual(snapshot.lootDiscard, game.lootDiscard);
  };
  await fs.writeFile(file, JSON.stringify({state: {version: '3.14.3', game, adventureStarted32723: true}}));
  host = await startHost(dir, port);
  const aldric = await connect(port, 'Aldric'), lyra = await connect(port, 'Lyra');
  players.push(aldric, lyra);
  const initial = await aldric.state();
  assertStock(initial.data.game);

  const stale = structuredClone(initial.data);
  stale.game.lootDeck = oldDeck;
  delete stale.game.campaign[stockField];
  stale.game.campaign[otherField] = 1;
  const sync = await aldric.wait(aldric.send('GAME_PATCH_3322', {baseRevision: initial.revision, questEpoch33626: epoch, state: stale}),
   packet => ['STATE', 'GAME_PATCH_REJECTED_3322'].includes(packet.type));
  assert.equal(sync.type, 'STATE', sync.data.reason);
  assertStock((await lyra.state()).data.game);

  for (const player of players) player.socket.terminate();
  await stopHost(host);
  host = await startHost(dir, port);
  const restored = await connect(port, 'Aldric', aldric.token);
  players.push(restored);
  const persisted = JSON.parse(await fs.readFile(file, 'utf8')).state.game;
  for (const snapshot of [persisted, (await restored.state()).data.game]) assertStock(snapshot);
 } finally {
  for (const player of players) player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir, {recursive: true, force: true});
 }
});

const sacredForgeTrials=[
 {recipeId:'CR151',title:'CR151 room discovers Forge-Shrine through paid Explore, then refines stocked Blessed Silver in Downtime',
  mastery:4,gold:60,cost:30,materials:[item('LT097',1),item('LT059',1),item('LT068',1)],
  lootDeck:['LT039','LT070','LT015','LT068','LT070','LT070'],afterDeck:['LT039','LT015','LT068','LT070','LT070'],
  inventory:[item('LT070',1)],questItems:[]},
 {recipeId:'CR188',title:'LT095 CR188 room discovers the real Forge-Shrine before sealing the carried Core',
  mastery:7,gold:100,cost:80,materials:[item('LT095',1),item('LT068',1),item('LT070',2)],
  lootDeck:['LT039','LT015','LT068','LT070'],afterDeck:['LT039','LT015','LT068','LT070'],
  inventory:[],questItems:['CRAFT:CR188:Sealed Corruption Vessel']},
];

for(const proof of sacredForgeTrials)test(proof.title, {timeout: 20000}, async () => {
 const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'asc-cr151-sacred-forge-room-'));
 const players = [];
 let host;
 try {
  const port = await reservePort(), game = fixture(), file = path.join(dir, `${room}.json`);
  const shrine = {id:'L107',name:'Forge-Shrine',terrain:'Ancient',can:['Ancient','Forge','Cavern'],traits:['Ironspine','Shrine','Forge'],
   edges:{N:1,E:0,S:1,W:1},enc:true,visited:false,enemies:[]};
  Object.assign(game.campaign,{currentQuest:'Q030',activeEvent:'WE010',day:2,downtime:false,history:[],
   questStatus:{Q030:'Available'},professionMastery3280:{Enchanting:proof.mastery},sacredForgeLegacyChecked1061:true});
  delete game.campaign.lastQuestOutcome;
  game.tiles={'0,0':{id:'L105',name:'Chasm Bridge',terrain:'Ancient',can:['Ancient','Cavern','Deep Road'],
   edges:{N:1,E:1,S:0,W:1},revealed:true,visited:true,enemies:[]}};
  game.pool=[shrine];game.round=1;game.lyra.x=0;
  game.gold=proof.gold;game.inventory.Aldric=structuredClone(proof.materials);
  game.lootDeck=[...proof.lootDeck];game.lootDiscard=[];
  Object.assign(game.campaign,{spiritEssenceStock1061:2,blessedSilverStock1061:3,
   ancientBarkStock1061:2,aetherBloomStock1061:2,wargHideStock1061:2});
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host = await startHost(dir,port);
  const aldric=await connect(port,'Aldric'),lyra=await connect(port,'Lyra');
  players.push(aldric,lyra);
  const owner={hero:'Aldric',round:1,questEpoch33626:epoch};
  const original=await aldric.state(),forged=structuredClone(original.data);
  forged.game.firstVisitCampaign1063={instance:game.campaign.instanceId32537,sacredForge:true,used:{},deferred:{},returns:{}};
  forged.game.tiles['9,0']=shrine;
  const patch=await aldric.wait(aldric.send('GAME_PATCH_3322',{baseRevision:original.revision,questEpoch33626:epoch,state:forged}),
   packet=>['STATE','GAME_PATCH_REJECTED_3322'].includes(packet.type));
  assert.equal(patch.type,'STATE',patch.data.reason);
  assert.equal(firstVisit.sacredForgeDiscovered(patch.data.game),false);
  assert.equal(patch.data.game.tiles['9,0'],undefined);
  assert.equal((await aldric.wait(aldric.send('TURN_COMMAND',{...owner,id:'forge-claim',op:'CLAIM_TURN'}),p=>p.type==='TURN_COMMAND_ACK')).data.turn.actions.Aldric,3);
  const explore=(id,op,args={})=>aldric.wait(aldric.send('EXPLORATION_COMMAND',{...owner,id,op,...args}),
   p=>p.data?.id===id&&['EXPLORATION_COMMAND_ACK','EXPLORATION_COMMAND_REJECTED'].includes(p.type));
  const draw=await explore('shrine-draw','EXPLORE_DRAW',{validTileIds:['L107']});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  assert.equal(draw.data.result.pending.tile.id,'L107');
  assert.equal(draw.data.turn.actions.Aldric,2);
  const placement={tileId:'L107',x:1,y:0,edges:shrine.edges};
  const tooFar=await explore('shrine-far','EXPLORE_PLACE',{...placement,x:9});
  assert.match(tooFar.data.reason,/connected edge/);
  await fs.mkdir(file+'.tmp');
  const lostPlacement=await explore('shrine-place','EXPLORE_PLACE',placement);
  assert.match(lostPlacement.data.reason,/discovery could not be saved/);
  assert.equal(firstVisit.sacredForgeDiscovered((await aldric.state()).data.game),false);
  await fs.rmdir(file+'.tmp');
  const placed=await explore('shrine-place','EXPLORE_PLACE',placement);
  assert.equal(placed.type,'EXPLORATION_COMMAND_ACK',placed.data.reason);
  assert.equal(firstVisit.sacredForgeDiscovered(placed.data.state.game),true);
  const revealed=await lyra.wait(0,p=>p.type==='STATE'&&p.revision===placed.revision);
  assert.equal(firstVisit.sacredForgeDiscovered(revealed.data.game),true);
  assert.equal(revealed.data.game.tiles['1,0'].visited,false);
  assert.deepEqual(revealed.data.game.hero,{x:0,y:0});

  const active=await aldric.state(),c=active.data.game.campaign;
  const retreat={id:'forge-retreat',baseRevision:active.revision,questEpoch33626:epoch,
   campaignId:c.instanceId32537,event:c.activeEvent,quest:c.currentQuest,day:c.day};
  const downtimed=await aldric.wait(aldric.send('QUEST_RETREAT_1061',retreat),p=>p.type.startsWith('QUEST_RETREAT_1061_'));
  assert.equal(downtimed.type,'QUEST_RETREAT_1061_ACK',downtimed.data.reason);
  const token=legacy.token((await aldric.state()).data.game);
  const activity=await aldric.command({id:'select-sacred-craft',token,op:'ACTIVITY',type:'Craft'});
  assert.equal(activity.type,'DOWNTIME_COMMAND_ACK',activity.data.reason);
  const craft={id:'craft-at-discovered-sacred-forge',token,op:'CRAFT_RECIPE',type:'CraftRecipe',recipeId:proof.recipeId,craftSite:'L107'};
  assert.match((await lyra.command({...craft,hero:'Aldric'})).data.reason,/own connected Hero/);
  assert.match((await aldric.command({...craft,craftSite:'L089'})).data.reason,/crafting site/);
  const beforeCraft=await aldric.state();
  await fs.mkdir(file+'.tmp');
  const failed=await aldric.command(craft);
  assert.match(failed.data.reason,/could not be saved/);
  assert.deepEqual((await aldric.state()).data.game,beforeCraft.data.game);
  await fs.rmdir(file+'.tmp');
  const crafted=await aldric.command(craft);
  assert.equal(crafted.type,'DOWNTIME_COMMAND_ACK',crafted.data.reason);
  assert.equal(crafted.data.result.goldSpent,proof.cost);
  const peer=await lyra.wait(0,p=>p.type==='STATE'&&p.revision===crafted.revision);
  assert.deepEqual(peer.data.game.inventory.Aldric,proof.inventory);
  assert.deepEqual(peer.data.game.partyQuestItems,proof.questItems);
  for(const player of players)player.socket.terminate();
  await stopHost(host);
  host=await startHost(dir,port);
  const rejoined=await connect(port,'Aldric',aldric.token);players.push(rejoined);
  const replay=await rejoined.command(craft);
  assert.equal(replay.data.duplicate,true);
  const after=(await rejoined.state()).data.game;
  assert.equal(after.gold,beforeCraft.data.game.gold-proof.cost);
  assert.equal(after.actions,beforeCraft.data.game.actions);
  assert.deepEqual(after.lootDeck,proof.afterDeck);
  assert.equal(after.campaign.spiritEssenceStock1061,2);
  assert.equal(after.campaign.blessedSilverStock1061,3);
  assert.deepEqual(after.lootDiscard,proof.materials.flatMap(({id,qty})=>Array(qty).fill(id)));
  assert.deepEqual(after.inventory.Aldric,proof.inventory);
  assert.deepEqual(after.partyQuestItems,proof.questItems);
  assert.equal(firstVisit.sacredForgeDiscovered(after),true);
 } finally {
  for(const player of players)player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir,{recursive:true,force:true});
 }
});

test('LT095 CR156 and LT075 CR165 retain the held materials when the printed campaign requirements lack a tracked objective',()=>{
 for(const [recipeId,site,quest,mastery,tool,blocked] of [
  ['CR156','L107','Q032',{Enchanting:7},'Sacred Altar',/^Unlock: Clear the last Ritual Token at the Ritual Circle/],
  ['CR165','L088','Q016',{Blacksmithing:4},'Workbench',/^Unlock: Complete Q004/],
 ]){
  const game=fixture(),row=legacy.recipe(recipeId),completed={quest,day:12,outcome:'Completed'};
  Object.assign(game.campaign,{currentQuest:quest,questStatus:{[quest]:'Completed'},history:[completed],
   lastQuestOutcome:completed,serviceAccess:{[site]:true},professionMastery3280:mastery});
  game.tiles={'0,0':{id:site,name:tool,revealed:true,visited:true,facilities:[tool],enemies:[]}};
  game.inventory.Aldric=row.materials.map(({id,qty})=>item(id,qty));
  game.gold=100;
  assert.equal(legacy.act(game,'Aldric','Craft').error,undefined);
  const before=structuredClone(game);
  assert.match(legacy.craft(game,'Aldric',recipeId).error,blocked);
  assert.deepEqual(game,before);
 }
});

function blessedSilverCatalogueFixture() {
 const game=fixture(),completed={quest:'Q031',event:'WE011',day:1,outcome:'Completed'};
 Object.assign(game.campaign,{currentQuest:'Q031',activeEvent:'WE011',day:2,downtime:true,
  history:[completed],lastQuestOutcome:completed,questStatus:{Q031:'Completed',Q032:'Available'},
  professionMastery3280:{Enchanting:4},sacredForgeLegacyChecked1061:true,
  spiritEssenceStock1061:2,blessedSilverStock1061:3});
 game.tiles={'0,0':{id:'L110',name:'Molten Works',revealed:true,visited:true,enemies:[]}};
 game.lyra.x=0;
 game.gold=45;
 game.inventory.Aldric=[item('LT097',1),item('LT059',1),item('LT068',1)];
 game.lootDeck=['LT039','LT070','LT015','LT068','LT070','LT070'];
 game.lootDiscard=[];
 return game;
}

test('CR151 room discovers the starting Forge-Shrine in Q032 and refines after returning to Downtime',{timeout:20000},async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-cr151-q032-start-')),players=[];
 let host;
 try{
  const port=await reservePort(),file=path.join(dir,room+'.json'),game=blessedSilverCatalogueFixture();
  const transition=require('../public/quest-transition-rules-33626.js');
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  const owner=await connect(port,'Aldric'),peer=await connect(port,'Lyra');players.push(owner,peer);
  const before=await owner.state(),state=structuredClone(before.data),next=state.game;
  assert.equal(firstVisit.sacredForgeDiscovered(next),false);
  const recipe=legacy.recipe('CR151');
  assert.deepEqual([recipe.profession,recipe.tier,recipe.tool,recipe.actions,recipe.gold,recipe.resultId],
   ['Sacred Crafting','III','Sacred Forge',3,30,'LT070']);
  assert.deepEqual(recipe.materials.map(({id,qty})=>[id,qty]),[['LT097',1],['LT059',1],['LT068',1]]);
  Object.assign(next,transition.canonicalResources(next,'Q032').values);
  Object.assign(next,{round:1,phase:'Hero Phase',hero:{x:0,y:0}});
  Object.assign(next.lyra,{x:0,y:0});
  Object.assign(next.campaign,{currentQuest:'Q032',downtime:false});
  next.tiles={'0,0':{id:'L107',name:'Forge-Shrine',revealed:true,visited:true,enemies:[],edges:{N:1,E:0,S:1,W:1}}};
  next.pool=['L108','L110','L113','L114'].map(id=>({id}));
  const opened=await owner.wait(owner.send('QUEST_TRANSITION_33626',{id:'start-q032-shrine',
   baseRevision:before.revision,fromQuest:'Q031',quest:'Q032',questEpoch33626:epoch,state}),
   p=>p.data?.id==='start-q032-shrine'&&p.type.startsWith('QUEST_TRANSITION_'));
  assert.equal(opened.type,'QUEST_TRANSITION_ACK_33626',opened.data.reason);
  const starting=await owner.state(),campaign=starting.data.game.campaign;
  assert.equal(firstVisit.sacredForgeDiscovered(starting.data.game),true);
  assert.equal(firstVisit.sacredForgeDiscovered((await peer.state()).data.game),true);
  const attempt=starting.data.game.questTransitionAuthority33626.epoch;
  const retreated=await owner.wait(owner.send('QUEST_RETREAT_1061',{id:'q032-retreat',baseRevision:starting.revision,
   questEpoch33626:attempt,campaignId:campaign.instanceId32537,event:campaign.activeEvent,quest:campaign.currentQuest,day:campaign.day}),
   p=>p.data?.id==='q032-retreat'&&p.type.startsWith('QUEST_RETREAT_1061_'));
  assert.equal(retreated.type,'QUEST_RETREAT_1061_ACK',retreated.data.reason);
  const token=legacy.token((await owner.state()).data.game);
  const craftActivity=await owner.command({id:'choose-sacred-craft',token,questEpoch33626:attempt,op:'ACTIVITY',type:'Craft'});
  assert.equal(craftActivity.type,'DOWNTIME_COMMAND_ACK',craftActivity.data.reason);
  const ready=(await owner.state()).data.game;
  const command={id:'q032-stocked-blessed-silver',token,questEpoch33626:attempt,op:'CRAFT_RECIPE',type:'CraftRecipe',recipeId:'CR151',craftSite:'L107'};
  const paid=await owner.command(command);
  assert.equal(paid.type,'DOWNTIME_COMMAND_ACK',paid.data.reason);
  assert.equal(paid.data.result.goldSpent,30);
  assert.deepEqual(paid.data.result.materials.map(({id,qty})=>[id,qty]),[['LT097',1],['LT059',1],['LT068',1]]);
  for(const after of [(await peer.state()).data.game,JSON.parse(await fs.readFile(file,'utf8')).state.game]){
   assert.equal(firstVisit.sacredForgeDiscovered(after),true);
   assert.equal(after.gold,ready.gold-30);
   assert.equal(after.actions,ready.actions);
   assert.deepEqual(after.inventory.Aldric,[item('LT070',1)]);
   assert.deepEqual(after.lootDeck,['LT039','LT015','LT068','LT070','LT070']);
   assert.deepEqual(after.lootDiscard,['LT097','LT059','LT068']);
  }
 }finally{
  for(const player of players)player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir,{recursive:true,force:true});
 }
});

for(const [label,configure,error] of [
 ['a disabled Sacred Forge',game=>{game.campaign.facilityChanges={L107:{disabled:['Sacred Forge']}}},/functioning Sacred Forge/],
 ['Enchanting Tier II at an operating Sacred Forge',game=>{game.campaign.professionMastery3280.Enchanting=3},/Enchanting Tier III/],
])test(`CR151 room refuses ${label} without spending`,{timeout:12000},async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-cr151-operating-gate-'));
 let host,owner;
 try{
  const port=await reservePort(),file=path.join(dir,room+'.json'),game=blessedSilverCatalogueFixture();
  game.tiles['1,0']={id:'L107',name:'Forge-Shrine',revealed:true,enemies:[]};
  assert.equal(firstVisit.rememberSacredForge(game,'1,0'),true);
  configure(game);
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  owner=await connect(port,'Aldric');
  const original=(await owner.state()).data.game,token=legacy.token(original);
  const choice=await owner.command({id:'choose-sacred-craft',token,op:'ACTIVITY',type:'Craft'});
  assert.equal(choice.type,'DOWNTIME_COMMAND_ACK',choice.data.reason);
  const ready=(await owner.state()).data.game;
  const denied=await owner.command({id:'denied-blessed-silver',token,op:'CRAFT_RECIPE',type:'CraftRecipe',recipeId:'CR151',craftSite:'L107'});
  assert.equal(denied.type,'DOWNTIME_COMMAND_REJECTED');
  assert.match(denied.data.reason,error);
  assert.deepEqual((await owner.state()).data.game,ready);
  assert.deepEqual(JSON.parse(await fs.readFile(file,'utf8')).state.game,ready);
 }finally{
  owner?.socket.terminate();
  await stopHost(host);
  await fs.rm(dir,{recursive:true,force:true});
 }
});

for (const [label,shrine,expected] of [
 ['revealed Forge-Shrine',{id:'L107',revealed:true,enemies:[]},true],
 ['face-down Forge-Shrine',{id:'L107',faceDown:true,enemies:[]},false],
 ['Q030 completion alone',null,false],
]) test(`Sacred Forge trusted old room restore checks ${label}`, {timeout: 12000}, async () => {
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-sacred-forge-restore-'));
 let host,player;
 try {
  const game=fixture(),port=await reservePort();
  const outcome={quest:'Q030',outcome:'Completed',day:1};
  Object.assign(game.campaign,{currentQuest:'Q030',activeEvent:'WE010',day:2,downtime:true,
   history:[{...outcome,event:'WE010'}],lastQuestOutcome:outcome,questStatus:{Q030:'Completed'}});
  if(shrine)game.tiles['1,0']=shrine;
  const file=path.join(dir,`${room}.json`);
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  player=await connect(port,'Aldric');
  const restored=(await player.state()).data.game;
  assert.equal(restored.campaign.sacredForgeLegacyChecked1061,true);
  assert.equal(firstVisit.sacredForgeDiscovered(restored),expected);
 } finally {
  player?.socket.terminate();
  await stopHost(host);
  await fs.rm(dir,{recursive:true,force:true});
 }
});

function blessedMorningstarFixture() {
 const game=fixture(),outcome={quest:'Q030',outcome:'Completed',day:1};
 Object.assign(game.campaign,{currentQuest:'Q030',activeEvent:'WE010',day:2,downtime:true,questStatus:{Q030:'Completed'},
  history:[{...outcome,event:'WE010'}],lastQuestOutcome:outcome,professionMastery3280:{Blacksmithing:4}});
 game.tiles={'0,0':{id:'L105',name:'Chasm Bridge',revealed:true,enemies:[]},
  '1,0':{id:'L107',name:'Forge-Shrine',revealed:true,enemies:[]}};
 game.lyra.x=0;game.gold=180;
 game.inventory.Aldric=[item('LT039',3),item('LT070',1),item('LT068',1),item('LT059',2)];
 game.equipmentDecks={Common:['EQ002'],Rare:['EQ005','EQ024','EQ026']};
 game.lootDeck=['LT015'];game.lootDiscard=['LT031'];
 assert.equal(legacy.act(game,'Aldric','Craft').error,undefined);
 return game;
}

test('CR188 Sacred Forge commits one Sealed Corruption Vessel as a persistent Party Quest Item', {timeout:20000}, async () => {
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-cr188-room-')),players=[];
 let host;
 try {
  const game=blessedMorningstarFixture(),port=await reservePort(),file=path.join(dir,`${room}.json`);
  game.campaign.professionMastery3280={Enchanting:7};
  game.inventory.Aldric=[item('LT095',1),item('LT068',1),item('LT070',2)];
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  const owner=await connect(port,'Aldric'),peer=await connect(port,'Lyra');players.push(owner,peer);
  const before=await owner.state();
  const command={id:'cr188-sealed-corruption-vessel',op:'CRAFT_RECIPE',type:'CraftRecipe',recipeId:'CR188',
   craftSite:'L107',token:legacy.token(before.data.game)};
  assert.equal(firstVisit.sacredForgeDiscovered(before.data.game),true);
  assert.match((await owner.command({...command,craftSite:'L089'})).data.reason,/crafting site/);
  assert.match((await peer.command({...command,hero:'Aldric'})).data.reason,/own connected Hero/);
  const blocker=file+'.tmp';await fs.mkdir(blocker);
  try{
   assert.match((await owner.command(command)).data.reason,/could not be saved/);
   assert.deepEqual((await owner.state()).data.game,before.data.game);
  }finally{await fs.rmdir(blocker)}
  const result=await owner.command(command);
  assert.equal(result.type,'DOWNTIME_COMMAND_ACK',result.data.reason);
  assert.equal(result.data.result.goldSpent,80);
  assert.deepEqual(result.data.result.materials.map(({id,qty})=>[id,qty]),[['LT095',1],['LT068',1],['LT070',2]]);
  const verify=state=>{
   const original=before.data.game;
   assert.equal(state.gold,original.gold-80);assert.equal(state.actions,original.actions);
   assert.deepEqual(state.partyQuestItems,[...(original.partyQuestItems||[]),'CRAFT:CR188:Sealed Corruption Vessel']);
   assert.deepEqual(state.inventory.Aldric,[]);assert.deepEqual(state.tiles,original.tiles);
   assert.deepEqual(state.lootDiscard,[...original.lootDiscard,'LT095','LT068','LT070','LT070']);
  };
  verify((await peer.state()).data.game);
  assert.equal((await owner.command(command)).data.duplicate,true);
  assert.match((await owner.command({...command,id:'cr188-second-craft'})).data.reason,/Possess LT095/);
  for(const {socket} of players)socket.terminate();
  await stopHost(host);host=await startHost(dir,port);
  const restored=await connect(port,'Aldric',owner.token);players.push(restored);
  assert.equal((await restored.command(command)).data.duplicate,true);
  verify((await restored.state()).data.game);
 }finally{
  for(const {socket} of players)socket.terminate();
  await stopHost(host);await fs.rm(dir,{recursive:true,force:true});
 }
});

test('CR025 room spends one Blessed Silver and transfers one stocked Blessed Morningstar across rollback and restart', {timeout:20000}, async () => {
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-cr025-room-')),players=[];
 let host;
 try {
  const game=blessedMorningstarFixture(),port=await reservePort(),file=path.join(dir,`${room}.json`);
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  const aldric=await connect(port,'Aldric'),lyra=await connect(port,'Lyra');
  players.push(aldric,lyra);
  const before=await aldric.state();
  assert.equal(firstVisit.sacredForgeDiscovered(before.data.game),true);
  const command={id:'cr025-blessed-morningstar',op:'CRAFT_RECIPE',type:'CraftRecipe',recipeId:'CR025',
   craftSite:'L107',token:legacy.token(before.data.game)};
  const sunhammer=await aldric.command({...command,id:'cr034-still-needs-two',recipeId:'CR034'});
  assert.equal(sunhammer.type,'DOWNTIME_COMMAND_REJECTED');
  assert.match(sunhammer.data.reason,/Blessed Silver: 1\/2/);
  assert.match((await lyra.command({...command,hero:'Aldric'})).data.reason,/own connected Hero/);
  assert.match((await aldric.command({...command,craftSite:'L089'})).data.reason,/crafting site/);
  assert.deepEqual((await aldric.state()).data.game,before.data.game);

  await fs.mkdir(file+'.tmp');
  const refused=await aldric.command(command);
  assert.match(refused.data.reason,/could not be saved/);
  assert.deepEqual((await aldric.state()).data.game,before.data.game);
  await fs.rmdir(file+'.tmp');
  // The room derives its inputs from the current recipe even if an older client supplies the previous count.
  const legacyMaterials=[{id:'LT039',qty:2},{id:'LT070',qty:2},{id:'LT068',qty:1}];
  const completed=await aldric.command({...command,materials:legacyMaterials});
  assert.equal(completed.type,'DOWNTIME_COMMAND_ACK',completed.data.reason);
  assert.equal(completed.data.result.goldSpent,95);
  assert.deepEqual(completed.data.result.materials.map(({id,qty})=>[id,qty]),[['LT039',2],['LT070',1],['LT068',1]]);
  const peer=await lyra.wait(0,p=>p.type==='STATE'&&p.revision===completed.revision);
  for(const p of players)p.socket.terminate();
  await stopHost(host);
  host=await startHost(dir,port);
  const rejoined=await connect(port,'Aldric',aldric.token);players.push(rejoined);
  const replay=await rejoined.command(command);
  assert.equal(replay.data.duplicate,true);
  assert.deepEqual(replay.data.result,completed.data.result);
  const restored=await rejoined.state(),saved=JSON.parse(await fs.readFile(file,'utf8')).state;
  for (const {game:after} of [peer.data,restored.data,saved]) {
   assert.equal(after.gold,85);
   assert.equal(after.actions,before.data.game.actions);
   assert.deepEqual(after.inventory.Aldric,[item('LT039',1),item('LT059',2),{key:'equipment:EQ024',kind:'equipment',id:'EQ024',qty:1}]);
   assert.deepEqual(after.inventory.Lyra,before.data.game.inventory.Lyra);
   assert.deepEqual(after.equipmentDecks,{Common:['EQ002'],Rare:['EQ005','EQ026']});
   assert.deepEqual(after.lootDeck,before.data.game.lootDeck);
   assert.deepEqual(after.lootDiscard,['LT031','LT039','LT039','LT070','LT068']);
  }
 } finally {
  for(const p of players)p.socket.terminate();
  await stopHost(host);
  await fs.rm(dir,{recursive:true,force:true});
 }
});

for(const [recipeId,name,equipmentId,gold,materials,rarity='Rare',tier='III',time=5] of [
 ['CR034','Sunhammer','EQ115',100,[['LT039',3],['LT070',2],['LT059',2]]],
 ['CR055','Blessed Chain','EQ089',90,[['LT039',3],['LT070',2],['LT068',1]]],
 ['CR040','Hammer of Justice','EQ026',165,[['LT039',3],['LT070',2],['LT068',1],['LT102',1]],'Epic','IV',6],
])test(`${recipeId} ${name} spends the printed inputs for one stocked ${rarity} copy at the hosted Sacred Forge`, {timeout:20000}, async () => {
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-sacred-forge-armor-')),players=[];
 let host;
 try {
  const game=blessedMorningstarFixture(),port=await reservePort(),file=path.join(dir,`${room}.json`);
  const recipe=legacy.recipe(recipeId);
  assert.deepEqual([recipe.profession,recipe.tier,recipe.tool,recipe.actions,recipe.gold,recipe.resultId],
   ['Blacksmithing',tier,'Sacred Forge',time,gold,equipmentId]);
  assert.deepEqual(recipe.materials.map(({id,qty})=>[id,qty]),materials);
  game.inventory.Aldric=materials.map(([id,qty])=>item(id,qty));
  if(rarity==='Epic')game.equipmentDecks.Rare=['EQ005','EQ024'];
  const sentinels=rarity==='Rare'?['EQ005','EQ026']:['EQ019','EQ025'];
  game.equipmentDecks[rarity]=[sentinels[0],equipmentId,sentinels[1]];
  game.campaign.professionMastery3280.Blacksmithing=tier==='IV'?7:4;
  game.lootDeck=['LT039','LT070','LT015'];
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  const owner=await connect(port,'Aldric'),peer=await connect(port,'Lyra');players.push(owner,peer);
  const before=(await owner.state()).data.game;
  assert.equal(firstVisit.sacredForgeDiscovered(before),true);
  const command={id:recipeId+'-sacred-forge',op:'CRAFT_RECIPE',type:'CraftRecipe',recipeId,craftSite:'L107',token:legacy.token(before)};
  for(const [alter,error] of [
   [trial=>{trial.campaign.professionMastery3280.Blacksmithing--;},new RegExp(`Tier ${tier}`)],
   [trial=>{trial.equipmentDecks[rarity].splice(1,1);},new RegExp(`available card in the ${rarity} Equipment Deck`)],
  ]) {
   const trial=structuredClone(before);alter(trial);
   const unchanged=structuredClone(trial);
   assert.match(legacy.craft(trial,'Aldric',recipeId,{craftSite:'L107'}).error,error);
   assert.deepEqual(trial,unchanged);
  }
  assert.match((await peer.command({...command,hero:'Aldric'})).data.reason,/own connected Hero/);
  assert.match((await owner.command({...command,craftSite:'L089'})).data.reason,/crafting site/);
  await fs.mkdir(file+'.tmp');
  try {
   assert.match((await owner.command(command)).data.reason,/could not be saved/);
   assert.deepEqual((await peer.state()).data.game,before);
  } finally {await fs.rmdir(file+'.tmp');}

  const result=await owner.command(command);
  assert.equal(result.type,'DOWNTIME_COMMAND_ACK',result.data.reason);
  assert.deepEqual(result.data.result.materials.map(({id,qty})=>[id,qty]),materials);
  assert.equal(result.data.result.goldSpent,gold);
  const received=await peer.wait(0,packet=>packet.type==='STATE'&&packet.revision===result.revision);
  for(const {socket} of players)socket.terminate();
  await stopHost(host);host=await startHost(dir,port);
  const rejoined=await connect(port,'Aldric',owner.token);players.push(rejoined);
  const replay=await rejoined.command(command);
  assert.equal(replay.data.duplicate,true);
  assert.deepEqual(replay.data.result,result.data.result);
  const saved=JSON.parse(await fs.readFile(file,'utf8')).state.game;
  for(const state of [received.data.game,(await rejoined.state()).data.game,saved]) {
   assert.equal(state.gold,before.gold-gold);
   assert.equal(state.actions,before.actions);
   assert.deepEqual(state.inventory.Aldric,[{key:'equipment:'+equipmentId,kind:'equipment',id:equipmentId,qty:1}]);
   assert.deepEqual(state.inventory.Lyra,before.inventory.Lyra);
   assert.deepEqual(state.equipmentDecks[rarity],sentinels);
   assert.deepEqual(state.lootDeck,before.lootDeck);
   assert.deepEqual(state.lootDiscard,[...before.lootDiscard,...materials.flatMap(([id,qty])=>Array(qty).fill(id))]);
  }
  if(equipmentId==='EQ089'){
   const actual=(await rejoined.state()).data.game,token=prep.token(actual);
   const wearing=structuredClone(actual);wearing.inventory.Aldric=[];
   wearing.equipped.Aldric.Armor=equipmentId;
   const protectedCopy=salvage.availability(wearing,'Aldric').unavailable.find(option=>option.itemId===equipmentId);
   assert.match(protectedCopy.reason,/Unequip/);
   const choice=salvage.options(actual,'Aldric').find(option=>option.itemId===equipmentId);
   assert.match(choice.itemRef,/equipment:EQ089/);
   const command={id:'EQ089-SALVAGE',type:'DT09',itemRef:choice.itemRef,token};
   const salvageResult=await rejoined.command(command);
   assert.equal(salvageResult.type,'DOWNTIME_COMMAND_ACK',salvageResult.data.reason);
   assert.deepEqual(salvageResult.data.result.receipt.details,{itemId:equipmentId,source:'inventory',materialId:'LT039',quantity:1});
   assert.equal((await rejoined.command(command)).data.duplicate,true);
   const finished=(await rejoined.state()).data.game;
   assert.deepEqual(finished.inventory.Aldric,[item('LT039',1)]);
   assert.deepEqual(finished.equipmentDecks.Rare,[...actual.equipmentDecks.Rare,equipmentId]);
   assert.deepEqual(finished.lootDeck,['LT070','LT015']);
  }
 } finally {
  for(const {socket} of players)socket.terminate();
  await stopHost(host);await fs.rm(dir,{recursive:true,force:true});
 }
});

test('CR179 commits its physical Feather payment and one bundle across a failed room save, retry, and restart', {timeout:20000}, async () => {
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-cr179-crafted-bundle-')),players=[];
 let host;
 try {
  const game=fixture(),port=await reservePort(),file=path.join(dir,room+'.json');
  const completion={quest:'Q004',event:'WE002',day:3,outcome:'Completed'};
  Object.assign(game.campaign,{currentQuest:'Q004',activeEvent:'WE002',questStatus:{Q004:'Completed'},day:4,
   history:[completion],lastQuestOutcome:completion,serviceAccess:{L000:true},professionMastery3280:{Blacksmithing:4},
   owlbearHuntVictory1061:{instance:game.campaign.instanceId32537,uid:'q004-owlbear',hero:'Aldric',itemId:'LT089',quantity:3}});
  game.tiles={'0,0':{id:'L000',name:'Stonebrook',revealed:true,visited:true,enemies:[]}};
  game.lyra.x=0;
  game.inventory.Aldric=[item('LT089',3),item('LT044',1),item('LT054',1)];
  assert.equal(legacy.act(game,'Aldric','Craft').error,undefined);
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  const owner=await connect(port,'Aldric'),peer=await connect(port,'Lyra');players.push(owner,peer);
  const before=(await owner.state()).data.game;
  const command={id:'cr179-one-bundle',op:'CRAFT_RECIPE',type:'CraftRecipe',recipeId:'CR179',token:legacy.token(before)};
  assert.match((await peer.command({...command,hero:'Aldric'})).data.reason,/own connected Hero/);
  assert.match((await owner.command({...command,token:'stale'})).data.reason,/Downtime has changed/);
  assert.match((await owner.command({...command,craftSite:'L088'})).data.reason,/authorized crafting site/);
  await fs.mkdir(file+'.tmp');
  try {
   assert.match((await owner.command(command)).data.reason,/could not be saved/);
   assert.deepEqual((await peer.state()).data.game,before);
   assert.equal(JSON.parse(await fs.readFile(file,'utf8')).state.game.inventory.Aldric.some(row=>row.id==='LT192'),false);
  } finally {await fs.rmdir(file+'.tmp');}
  const result=await owner.command(command);
  assert.equal(result.type,'DOWNTIME_COMMAND_ACK',result.data.reason);
  assert.equal(result.data.result.goldSpent,30);
  assert.deepEqual(result.data.result.materials.map(({id,qty})=>[id,qty]),[['LT089',3],['LT044',1],['LT054',1]]);
  const expected=(await peer.state()).data.game;
  assert.deepEqual(expected.inventory.Aldric,[item('LT192',1)]);
  assert.deepEqual(expected.inventory.Lyra,before.inventory.Lyra);
  assert.deepEqual(expected.lootDeck,before.lootDeck);
  assert.deepEqual(expected.lootDiscard,[...before.lootDiscard,'LT089','LT089','LT089','LT044','LT054']);
  assert.deepEqual(expected.campaign.owlbearHuntVictory1061,before.campaign.owlbearHuntVictory1061);
  assert.equal(expected.actions,before.actions);
  assert.equal(expected.gold,before.gold-30);
  assert.match((await owner.command({...command,id:'cr179-spent-feathers'})).data.reason,/Missing Owlbear Feather/);
  for(const player of players)player.socket.terminate();
  await stopHost(host);host=await startHost(dir,port);
  const rejoined=await connect(port,'Aldric',owner.token);players.push(rejoined);
  const replay=await rejoined.command(command);
  assert.equal(replay.data.duplicate,true);
  assert.deepEqual(replay.data.result,result.data.result);
  for(const saved of [(await rejoined.state()).data.game,JSON.parse(await fs.readFile(file,'utf8')).state.game]){
   for(const field of ['inventory','lootDeck','lootDiscard','gold','actions'])assert.deepEqual(saved[field],expected[field]);
  }
 } finally {
  for(const player of players)player.socket.terminate();
  await stopHost(host);await fs.rm(dir,{recursive:true,force:true});
 }
});

test('CR025 room declines a duplicated printed copy without spending materials or Gold', {timeout:12000}, async () => {
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-cr025-stock-room-'));
 let host,player;
 try {
  const game=blessedMorningstarFixture(),port=await reservePort();
  game.equipmentDecks.Rare.push('EQ024');
  await fs.writeFile(path.join(dir,`${room}.json`),JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);player=await connect(port,'Aldric');
  const before=await player.state();
  const denied=await player.command({id:'cr025-duplicate-stock',op:'CRAFT_RECIPE',type:'CraftRecipe',recipeId:'CR025',
   craftSite:'L107',token:legacy.token(before.data.game)});
  assert.equal(denied.type,'DOWNTIME_COMMAND_REJECTED');
  assert.match(denied.data.reason,/Blessed Morningstar stock is inconsistent/);
  assert.deepEqual((await player.state()).data.game,before.data.game);
 } finally {
  player?.socket.terminate();
  await stopHost(host);
  await fs.rm(dir,{recursive:true,force:true});
 }
});

for (const [recipeId, site, result, ingot, ore, price, makeGame] of [
 ['CR148', 'Forge', 'Silver Ingot', 'LT097', 'LT035', 12, silverIngotFixture],
 ['CR149', 'High Forge', 'Gold Ingot', 'LT098', 'LT036', 13, goldIngotFixture],
]) test(`${recipeId} room ${site} transfers exactly one ${result} and rolls back a failed save`, {timeout: 20000}, async () => {
 const dir = await fs.mkdtemp(path.join(os.tmpdir(), `asc-${recipeId.toLowerCase()}-ingot-room-`));
 const players = [];
 let host;
 try {
  const port = await reservePort(), game = makeGame(), file = path.join(dir, `${room}.json`);
  await fs.writeFile(file, JSON.stringify({state: {game, adventureStarted32723: true}}));
  host = await startHost(dir, port);
  const aldric = await connect(port, 'Aldric'), lyra = await connect(port, 'Lyra');
  players.push(aldric, lyra);
  const initial = await lyra.state();
  const command = {id: `craft-${recipeId}-ingot`, op: 'CRAFT_RECIPE', type: 'CraftRecipe', token: legacy.token(initial.data.game), recipeId};
  assert.match((await lyra.command({...command, hero: 'Aldric'})).data.reason, /own connected Hero/);

  await fs.mkdir(file + '.tmp');
  const failed = await aldric.command(command);
  assert.equal(failed.type, 'DOWNTIME_COMMAND_REJECTED');
  assert.match(failed.data.reason, /could not be saved/);
  const rolledBack = await lyra.state();
  assert.equal(rolledBack.revision, initial.revision);
  for (const field of ['inventory', 'gold', 'lootDeck', 'lootDiscard', 'downtimeAuthority33622']) {
   assert.deepEqual(rolledBack.data.game[field], initial.data.game[field], field);
  }
  await fs.rmdir(file + '.tmp');

  const accepted = await aldric.command(command);
  assert.equal(accepted.type, 'DOWNTIME_COMMAND_ACK', accepted.data.reason);
  assert.equal(accepted.data.result.recipeId, recipeId);
  assert.equal(accepted.data.result.resultName, result);
  assert.equal(accepted.data.result.goldSpent, price);
  assert.equal(accepted.data.result.forgeDiscount, recipeId === 'CR149' ? 5 : undefined);
  assert.deepEqual(accepted.data.result.materials.map(({id, qty}) => ({id, qty})), [{id: ore, qty: 2}, {id: 'LT034', qty: 1}]);
  assert.equal((await aldric.command(command)).data.duplicate, true);
  const secondHero = await lyra.command({...command, id: `craft-${recipeId}-ingot-again`});
  assert.equal(secondHero.type, 'DOWNTIME_COMMAND_REJECTED');
  assert.match(secondHero.data.reason, new RegExp(result));
  const synced = await lyra.state();
  assert.equal(synced.revision, accepted.revision);

  for (const player of players) player.socket.terminate();
  await stopHost(host);
  host = await startHost(dir, port);
  const rejoined = await connect(port, 'Aldric', aldric.token);
  players.push(rejoined);
  const replay = await rejoined.command(command);
  assert.equal(replay.data.duplicate, true);
  assert.deepEqual(replay.data.result, accepted.data.result);
  const restored = await rejoined.state(), saved = JSON.parse(await fs.readFile(file, 'utf8')).state;
  for (const state of [synced.data, restored.data, saved]) {
   assert.equal(state.game.gold, initial.data.game.gold - price);
   assert.equal(state.game.actions, initial.data.game.actions);
   assert.equal(state.game.lyra.actions, initial.data.game.lyra.actions);
   assert.deepEqual(state.game.lootDeck, ['LT039', 'LT015']);
   assert.deepEqual(state.game.lootDiscard, ['LT032', ore, ore, 'LT034']);
   assert.deepEqual(state.game.inventory.Aldric, [item(ingot, 1)]);
   assert.deepEqual(state.game.inventory.Lyra, initial.data.game.inventory.Lyra);
   assert.equal(state.game.downtimeAuthority33622.commands[command.id].result.recipeId, recipeId);
  }
 } finally {
  for (const player of players) player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir, {recursive: true, force: true});
 }
});

for (const [recipeId, site, result, ingot, makeGame] of [
 ['CR148', 'Forge', 'Silver Ingot', 'LT097', silverIngotFixture],
 ['CR149', 'High Forge', 'Gold Ingot', 'LT098', goldIngotFixture],
]) for (const [location, modify] of [
 ['another Hero', (game, id) => game.inventory.Lyra.push(item(id, 1))],
 ['Party Stash', (game, id) => {
  game.campaign.partyStash1061 = {campaignId: game.campaign.instanceId32537, receipts: {}, heroInstances: {}, replacements: {},
   items: [{id: 'recovered-ingot', item: item(id, 1), origin: {area: 'inventory', index: 0}}]};
 }],
 ['duplicate stock', (game, id) => game.lootDeck.push(id)],
 ['Loot discard', (game, id) => game.lootDiscard.push(id)],
]) test(`${recipeId} room ${site} rejects a conflicting ${result} in ${location}`, {timeout: 20000}, async () => {
 const dir = await fs.mkdtemp(path.join(os.tmpdir(), `asc-${recipeId.toLowerCase()}-conflict-room-`));
 let host, player;
 try {
  const port = await reservePort(), game = makeGame(), file = path.join(dir, `${room}.json`);
  modify(game, ingot);
  await fs.writeFile(file, JSON.stringify({state: {game, adventureStarted32723: true}}));
  host = await startHost(dir, port);
  player = await connect(port, 'Aldric');
  const before = await player.state();
  const rejected = await player.command({id: `conflicting-${recipeId}-ingot`, op: 'CRAFT_RECIPE', type: 'CraftRecipe',
   token: legacy.token(before.data.game), recipeId});
  assert.equal(rejected.type, 'DOWNTIME_COMMAND_REJECTED');
  assert.match(rejected.data.reason, new RegExp(result));
  const after = await player.state();
  assert.equal(after.revision, before.revision);
  for (const field of ['inventory', 'gold', 'lootDeck', 'lootDiscard', 'downtimeAuthority33622']) {
   assert.deepEqual(after.data.game[field], before.data.game[field], field);
  }
  assert.deepEqual(after.data.game.campaign.partyStash1061, before.data.game.campaign.partyStash1061);
 } finally {
  player?.socket.terminate();
  await stopHost(host);
  await fs.rm(dir, {recursive: true, force: true});
 }
});

test('LT031 room Forge craft rolls back a failed save and accepts one retried receipt', {timeout: 20000}, async () => {
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-iron-ore-room-'));
 let host;
 const players=[];
 try{
  const port=await reservePort(),game=fixture(),file=path.join(dir,`${room}.json`);
  Object.assign(game.tiles['0,0'],{id:'L000',name:'Stonebrook',revealed:true});
  const sword={key:'equipment:EQ002',kind:'equipment',id:'EQ002',qty:1};
  game.inventory={Aldric:[item('LT031',2),item('LT034',1),sword],Lyra:[item('LT049',1)]};
  game.lootDeck=['LT039'];game.lootDiscard=['LT015'];
  game.equipmentDecks={Common:['EQ002','EQ001','EQ002'],Uncommon:['EQ089']};
  assert.equal(legacy.act(game,'Aldric','Craft').error,undefined);
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  const aldric=await connect(port,'Aldric'),lyra=await connect(port,'Lyra');
  players.push(aldric,lyra);
  const initial=await lyra.state();
  const command={id:'craft-iron-once',op:'CRAFT_RECIPE',type:'CraftRecipe',token:legacy.token(initial.data.game),recipeId:'CR001'};
  assert.match((await lyra.command({...command,hero:'Aldric'})).data.reason,/own connected Hero/);
  await fs.mkdir(file+'.tmp');
  assert.match((await aldric.command(command)).data.reason,/could not be saved/);
  const afterFailure=await lyra.state();
  assert.equal(afterFailure.revision,initial.revision);
  for(const field of ['inventory','gold','lootDeck','lootDiscard','equipmentDecks','downtimeAuthority33622'])
   assert.deepEqual(afterFailure.data.game[field],initial.data.game[field],field);
  await fs.rmdir(file+'.tmp');
  const accepted=await aldric.command(command);
  assert.equal(accepted.type,'DOWNTIME_COMMAND_ACK',accepted.data.reason);
  assert.equal(accepted.data.result.resultName,'Iron Shortsword');
  assert.equal(accepted.data.result.goldSpent,10);
  assert.equal((await aldric.command(command)).data.duplicate,true);
  const snapshot=await lyra.state(),saved=JSON.parse(await fs.readFile(file,'utf8')).state;
  assert.equal(snapshot.revision,accepted.revision);
  for(const state of [snapshot.data,saved]){
   assert.equal(state.game.gold,initial.data.game.gold-10);
   assert.equal(state.game.actions,initial.data.game.actions);
   assert.deepEqual(state.game.lootDiscard,['LT015','LT031','LT031','LT034']);
   assert.deepEqual(state.game.inventory.Aldric,[sword,sword]);
   assert.deepEqual(state.game.inventory.Lyra,[item('LT049',1)]);
   assert.deepEqual(state.game.equipmentDecks,{Common:['EQ001','EQ002'],Uncommon:['EQ089']});
   assert.equal(state.game.downtimeAuthority33622.commands[command.id].result.recipeId,'CR001');
  }
 }finally{
  for(const player of players)player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir,{recursive:true,force:true});
 }
});

test('CR114 room earns the Steel Dagger and all remaining inputs for one paid Venomfang',{timeout:30000},async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-earned-venomfang-')),players=[];
 const file=path.join(dir,room+'.json'),roll=path.join(dir,'eligible-loot-roll.cjs'),port=await reservePort();
 const game=fixture(),world=require('../public/enemy-world-v1074.js');
 const site=(id,name,terrain,traits=[],edges={})=>({id,name,terrain,traits,edges,
  revealed:true,revealResolved:true,visited:true,enemies:[],searchCount:0,searchLimit:1});
 const cache=()=>[{id:'SD001'}],stock=(id,count)=>Array(count).fill(id);
 const fine=stock('LT051',3),steel=stock('LT039',6),venom=stock('LT084',2),dust=stock('LT064',2);
 const dagger={id:'EQ038',key:'equipment:EQ038',kind:'equipment',qty:1};
 const venomfang={id:'EQ040',key:'equipment:EQ040',kind:'equipment',qty:1};
 const daggerInputs=[['LT039',1],['LT051',1]],venomfangInputs=[['EQ038',1],['LT084',2],['LT064',1]];
 Object.assign(game,{round:1,actions:3,gold:240,tiles:{'0,0':site('L047','Merchant Caravan','Road',['Outdoor','Caravan'])},
  inventory:{Aldric:[],Lyra:[]},equipmentDecks:{Uncommon:['EQ038'],Epic:['EQ040']},searchDeck:cache(),
  lootDeck:[...fine,...venom,...steel,...dust],lootDiscard:[]});
 Object.assign(game.lyra,{x:0,y:0,actions:3});
 game.equipped={Aldric:{Weapon:'EQ003',Accessory:[]},Lyra:{Weapon:'EQ037',Accessory:[]}};
 Object.assign(game.campaign,{currentQuest:'Q007',activeEvent:'WE003',day:1,downtime:false,history:[],lastQuestOutcome:null,
  questStatus:{Q007:'Available'},professionMastery3280:{Blacksmithing:2,Enchanting:7},steelIngotStock1061:6});
 let host,owner,peer;
 const read=async()=>(await peer.state()).data.game;
 const rpc=(socket,type,id,fields)=>socket.wait(socket.send(type,{id,round:1,questEpoch33626:epoch,...fields}),
  row=>row.data?.id===id&&[type+'_ACK',type+'_REJECTED'].includes(row.type));
 const ack=(packet,type)=>{
  assert.equal(packet.type,type+'_ACK',packet.data.reason);
  return packet.data;
 };
 const claimTurn=async id=>ack(await rpc(owner,'TURN_COMMAND',id,{hero:'Aldric',op:'CLAIM_TURN'}),'TURN_COMMAND');
 const move=async(id,x,y)=>{
  ack(await rpc(owner,'TURN_COMMAND',id+'-pay',{hero:'Aldric',op:'ADJUST_ACTIONS',delta:-1}),'TURN_COMMAND');
  ack(await rpc(owner,'HERO_COMMAND',id,{changes:[{hero:'Aldric',to:{x,y}}]}),'HERO_COMMAND');
 };
 const search=async(id,material)=>{
  await claimTurn(id+'-claim');
  const started=ack(await rpc(owner,'EXPLORATION_COMMAND',id+'-draw',{
   hero:'Aldric',op:'SEARCH_DRAW',tileKey:'0,0',eligibleCardIds:['SD001']}),'EXPLORATION_COMMAND');
  assert.equal(started.result.pending.card.id,'SD001');
  assert.equal(started.turn.actions.Aldric,2);
  const receipt=ack(await rpc(owner,'EXPLORATION_COMMAND',id+'-resolve',{
   hero:'Aldric',op:'SEARCH_RESOLVE',canonicalHiddenCache1061:true}),'EXPLORATION_COMMAND').result.hiddenCacheReward;
  assert.equal(receipt.itemId,material);
  const resolved=await read();
  assert.equal(resolved.tiles['0,0'].searchCount,1);
  return {site:resolved.tiles['0,0'].id,item:receipt.itemId,actions:started.turn.actions.Aldric};
 };
 const chooseCraft=async(id,token)=>ack(await owner.command({id,type:'Craft',op:'ACTIVITY',token}),'DOWNTIME_COMMAND');
 try{
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  // Select the first already eligible copy without bypassing the stock or source restrictions.
  await fs.writeFile(roll,`const crypto=require('node:crypto'),original=crypto.randomInt;
crypto.randomInt=function(value,...rest){const stack=new Error().stack;
 if(!rest.length&&stack.includes('drawSearchLoot3305')||value===0&&rest.length===1&&stack.includes('awardBeast'))return 0;
 return original.call(this,value,...rest);};`);
  host=await startHost(dir,port,roll);
  owner=await connect(port,'Aldric');peer=await connect(port,'Lyra');players.push(owner,peer);
  const resume=async configure=>{
   const disk=JSON.parse(await fs.readFile(file,'utf8')),next=disk.state.game,before=structuredClone(next);
   owner.socket.terminate();peer.socket.terminate();await stopHost(host);
   if(configure){
    for(const key of ['roomAuthority3300','explorationAuthority3305','heroAuthority3303','phaseAuthority3311']){
     delete disk.state[key];delete next[key];
    }
    Object.assign(next,{activeHero:'Aldric',turnHero:'Aldric',passedHeroes32521:{},actions:3,hero:{x:0,y:0}});
    Object.assign(next.lyra,{x:0,y:0,actions:3});
    configure(next);
    await fs.writeFile(file,JSON.stringify(disk));
   }
   host=await startHost(dir,port,roll);
   owner=await connect(port,'Aldric',owner.token);peer=await connect(port,'Lyra',peer.token);players.push(owner,peer);
   const loaded=await read();
   assert.equal(loaded.campaign.instanceId32537,game.campaign.instanceId32537);
   for(const key of ['gold','lootDeck','lootDiscard','inventory','equipmentDecks','beastEncounterRewards1061']){
    assert.deepEqual(loaded[key],before[key],key);
   }
  };
  const leatherSearch=await search('venomfang-caravan','LT051');
  assert.deepEqual((await read()).inventory.Aldric,[item('LT051',1)]);
  assert.deepEqual((await read()).lootDeck,[...fine.slice(1),...venom,...steel,...dust]);

  const websCard=encounterDeck.catalog({}).find(card=>card.id==='EN012');
  await resume(g=>{
   Object.assign(g.campaign,{currentQuest:'Q009',activeEvent:'WE003',day:2,questStatus:{Q007:'Completed',Q009:'Available'}});
   g.tiles={'0,0':{...site('L026','Crystal Cavern','Cave',['Underground','Crystal Cavern']),type:'Cavern'}};
   g.encDeck=[{...websCard,fixedSeverity:5}];g.encDiscard=[];
  });
  await claimTurn('venomfang-claim-spiders');
  const travelling=ack(await rpc(owner,'EXPLORATION_COMMAND','venomfang-spider-draw',{
   hero:'Aldric',op:'ENCOUNTER_DRAW',source:'Travel',origin:{x:0,y:0,hero:'Aldric'}}),'EXPLORATION_COMMAND').result.pending;
  assert.equal(travelling.card.id,'EN012');
  assert.equal(travelling.severity,5);
  ack(await rpc(owner,'EXPLORATION_COMMAND','venomfang-spider-resolve',{
   hero:'Aldric',op:'ENCOUNTER_RESOLVE',encounterSerial33621:travelling.encounterSerial33621}),'EXPLORATION_COMMAND');
  const opening=await read(),spiders=opening.tiles['0,0'].enemies;
  const webs=Object.values(opening.beastEncounterRewards1061).find(row=>row.cardId==='EN012');
  assert.deepEqual(spiders.map(enemy=>enemy.workbookId),['E022','E022']);
  assert.equal(webs.stage,'combat');
  const cleared=ack(await rpc(owner,'MECHANICS_COMMAND','venomfang-clear-webs',{
   hero:'Aldric',op:'CLEAR_BEAST_WEBS_1061',receipt:webs.id}),'MECHANICS_COMMAND').result;
  assert.equal(cleared.cost,1);
  for(const [index,spawned] of spiders.entries()){
   const id=`venomfang-spider-${index+1}`,enemyId=spawned.roomEnemyId3301;
   const enemy=(await read()).tiles['0,0'].enemies.find(row=>row.roomEnemyId3301===enemyId);
   ack(await rpc(owner,'TURN_COMMAND',id+'-pay',{hero:'Aldric',op:'ADJUST_ACTIONS',delta:-1,
    combatPending33621:true,reason:'attack'}),'TURN_COMMAND');
   ack(await rpc(owner,'COMBAT_COMMAND',id,{sourceHash1074:world.C.source.sha256,
    changes:[{enemyId,hpDelta:-enemy.hp,remove:true}],enemyEvents1074:[{enemyId,incoming:enemy.hp,afterDamage:enemy.hp,
     beforeState:enemy.enemyState1074||{},attack:{attackerId:'Aldric',attackerKind:'hero',isAttack:true,weaponAttack:true,
      melee:true,damageType:'Physical',eventId:id+'-hit'}}]}),'COMBAT_COMMAND');
   const after=await read();
   assert.equal(after.actions,1-index);
   assert.equal(after.lootDeck.filter(itemId=>itemId==='LT084').length,index===0?2:0);
  }
  const spidersWon=await read(),webReward=spidersWon.beastEncounterRewards1061[webs.id].reward;
  assert.deepEqual(webReward.lootIds,venom);
  assert.deepEqual(spidersWon.inventory.Aldric,[item('LT051',1),item('LT084',2)]);

  await resume(g=>{
   Object.assign(g.campaign,{currentQuest:'Q011',activeEvent:'WE004',day:3,questStatus:{Q007:'Completed',Q009:'Completed',Q011:'Available'}});
   g.tiles={'0,0':site('L020','Goblin Fortress Gate','Fortress',['Outdoor','Fortress'])};g.searchDeck=cache();
  });
  const steelSearch=await search('venomfang-fortress','LT039');
  assert.deepEqual((await read()).inventory.Aldric,[item('LT051',1),item('LT084',2),item('LT039',1)]);
  await resume(g=>{
   const victory={quest:'Q011',event:'WE004',day:3,outcome:'Completed'};
   Object.assign(g.campaign,{day:4,downtime:true,history:[victory],lastQuestOutcome:victory,
    afterQuestExplore32920:{active:false},afterQuestExploreDismissed32920:{Q011:true},serviceAccess:{L000:true}});
   g.campaign.questStatus.Q011='Completed';
   g.tiles={'0,0':site('L000','Stonebrook','Village',['Settlement','Safe Haven','Civilized'])};
  });
  const daggerStart=await read(),daggerToken=legacy.token(daggerStart),daggerRecipe=legacy.recipe('CR014');
  assert.deepEqual([daggerRecipe.profession,daggerRecipe.tier,daggerRecipe.tool,daggerRecipe.actions,daggerRecipe.gold,daggerRecipe.resultId],
   ['Blacksmithing','II','Forge',2,35,'EQ038']);
  assert.deepEqual(daggerRecipe.materials.map(({id,qty})=>[id,qty]),daggerInputs);
  assert.equal(legacy.availableTool(daggerStart,'Aldric','Forge')?.id,'L000');
  await chooseCraft('venomfang-choose-dagger',daggerToken);
  const daggerCommand={id:'venomfang-craft-steel-dagger',op:'CRAFT_RECIPE',type:'CraftRecipe',recipeId:'CR014',token:daggerToken};
  const daggerReceipt=ack(await owner.command(daggerCommand),'DOWNTIME_COMMAND').result,daggerMade=await read();
  assert.equal(daggerReceipt.goldSpent,35);
  assert.deepEqual(daggerReceipt.materials.map(({id,qty})=>[id,qty]),daggerInputs);
  assert.deepEqual(daggerMade.inventory.Aldric,[item('LT084',2),dagger]);
  assert.deepEqual(daggerMade.equipmentDecks,{Uncommon:[],Epic:['EQ040']});
  assert.deepEqual(daggerMade.lootDiscard,daggerInputs.map(([id])=>id));
  assert.deepEqual([daggerMade.gold,daggerMade.actions,daggerMade.lyra.actions],[205,daggerStart.actions,daggerStart.lyra.actions]);

  const q025={quest:'Q025',event:'WE009',day:5,outcome:'Completed',instance:game.campaign.instanceId32537};
  await resume(g=>{
   Object.assign(g.campaign,{currentQuest:'Q034',activeEvent:'WE012',day:6,downtime:false,history:[q025],lastQuestOutcome:q025,
    questStatus:{...g.campaign.questStatus,Q025:'Completed',Q034:'Available'},questRewardReceipts33622:{q025},
    serviceAccess:{L088:true,L089:true,L092:true},c3SavedFacilities:{L089:true},factionReputation3342:{stoneSinger:1}});
   g.tiles={'0,0':site('L088','Ironhaven','Urban',['Ironspine','Settlement'],{E:1}),
    '1,0':{...site('L092','Rune Chapel','Urban',['Ironspine','Sacred','Ancient'],{W:1}),visited:false}};
  });
  assert.equal((await read()).campaign[prep.runeChapelAccessKey],undefined);
  await claimTurn('venomfang-claim-rune-chapel');
  await move('venomfang-enter-rune-chapel',1,0);
  assert.deepEqual((await read()).campaign[prep.runeChapelAccessKey],
   {campaign:game.campaign.instanceId32537,quest:'Q034',hero:'Aldric',day:6});
  await move('venomfang-return-to-ironhaven',0,0);
  const arrived=await owner.state();
  ack(await rpc(owner,'QUEST_RETREAT_1061','venomfang-open-downtime',{baseRevision:arrived.revision,
   campaignId:game.campaign.instanceId32537,event:'WE012',quest:'Q034',day:6,round:undefined}),'QUEST_RETREAT_1061');
  const downtime=await read();
  assert.equal(downtime.campaign.lastQuestOutcome.outcome,'Retreated');
  const gathered=ack(await owner.command({id:'venomfang-gather-enchanted-dust',type:'DT05',token:prep.token(downtime),
   sourceId:'GS07',materialId:'LT064',quantity:1}),'DOWNTIME_COMMAND').result;
  assert.equal(gathered.materialId,'LT064');
  const token=legacy.token(await read()),finalRecipe=legacy.recipe('CR114');
  assert.deepEqual([finalRecipe.profession,finalRecipe.tier,finalRecipe.tool,finalRecipe.actions,finalRecipe.gold,finalRecipe.resultId],
   ['Enchanting','IV','Arcane Forge',5,205,'EQ040']);
  assert.deepEqual(finalRecipe.materials.map(({id,qty})=>[id,qty]),venomfangInputs);
  await chooseCraft('venomfang-choose-upgrade',token);
  const craftSite='L089',ready=await read();
  assert.equal(legacy.availableTool(ready,'Aldric','Arcane Forge',craftSite)?.id,craftSite);
  assert.deepEqual(ready.inventory.Aldric,[item('LT084',2),dagger,item('LT064',1)]);
  const craft={id:'venomfang-craft-stocked-epic',op:'CRAFT_RECIPE',type:'CraftRecipe',recipeId:'CR114',token,craftSite};
  for(const [mutate,error] of [
   [trial=>{trial.campaign.professionMastery3280.Enchanting=4},/Enchanting Tier IV/],
   [trial=>{delete trial.campaign.questRewardReceipts33622},/Requires Arcane Forge/],
   [trial=>{trial.campaign.facilityChanges={L089:{disabled:['Arcane Forge']}}},/Requires Arcane Forge/],
   [trial=>{trial.inventory.Aldric=trial.inventory.Aldric.filter(row=>row.id!=='EQ038')},/Missing Steel Dagger/],
   [trial=>{trial.equipmentDecks.Epic=[]},/one available card/],
   [trial=>{trial.gold=204},/Gold 204\/205/],
  ]){
   const trial=structuredClone(ready);mutate(trial);
   const unchanged=structuredClone(trial);
   assert.match(legacy.craft(trial,'Aldric','CR114',{craftSite}).error,error);
   assert.deepEqual(trial,unchanged);
  }
  assert.match((await peer.command({...craft,hero:'Aldric'})).data.reason,/own connected Hero/);
  await fs.mkdir(file+'.tmp');
  try{
   assert.match((await owner.command(craft)).data.reason,/could not be saved/);
   assert.deepEqual(await read(),ready);
  }finally{await fs.rmdir(file+'.tmp');}
  const receipt=ack(await owner.command(craft),'DOWNTIME_COMMAND').result;
  assert.equal(receipt.goldSpent,205);
  assert.deepEqual(receipt.materials.map(({id,qty})=>[id,qty]),venomfangInputs);
  const economy=g=>({inventory:g.inventory,deck:g.lootDeck,discard:g.lootDiscard,stock:g.equipmentDecks,
   gold:g.gold,actions:[g.actions,g.lyra.actions]});
  const settled={inventory:{Aldric:[venomfang],Lyra:[]},deck:[...fine.slice(1),...steel.slice(1),...dust.slice(1)],
   discard:['LT039','LT051','LT084','LT084','LT064'],stock:{Uncommon:[],Epic:[]},gold:0,actions:[ready.actions,ready.lyra.actions]};
  assert.deepEqual(economy(await read()),settled);
  assert.deepEqual(economy(JSON.parse(await fs.readFile(file,'utf8')).state.game),settled);
  await resume();
  const replay=ack(await owner.command(craft),'DOWNTIME_COMMAND');
  assert.equal(replay.duplicate,true);
  assert.deepEqual(replay.result,receipt);
  assert.deepEqual(economy(await read()),settled);
  t.diagnostic('The same saved party pays for Fine Leather and Steel Searches, both Q009 Spider defeats, and Q034 Rune Chapel travel and Gathering. The paid CR014 makes one physical Steel Dagger that CR114 consumes with the other earned materials. Travel between quests, intervening victories including Q025, the source decks and mastery are declared checkpoints.');
  t.diagnostic(JSON.stringify({leatherSearch,steelSearch,webReward,daggerReceipt,gathered,receipt,settled,
   checkpoints:['Q007','Q009','Q011','Q011 Downtime','Q034','Q034 Downtime'],restarted:true}));
 }finally{
  for(const player of players)player.socket.terminate();
  await stopHost(host);await fs.rm(dir,{recursive:true,force:true});
 }
});

test('CR084 room carries four earned ingredients into one stocked Staff of Embers', {timeout: 20000}, async t => {
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-earned-staff-of-embers-')),players=[];
 const file=path.join(dir,`${room}.json`),roll=path.join(dir,'cache-roll.cjs'),port=await reservePort(),game=fixture();
 const source=(id,name,terrain,edges,searchLimit=1)=>({id,name,terrain,edges,searchLimit,searchCount:0,
  revealed:true,revealResolved:true,visited:true,enemies:[]});
 const cache={id:'SD001',name:'Hidden Cache',elig:['Any'],text:'Draw 1 Loot card.',followUp:'Loot'};
 const hunterCache={id:'SD008',name:'Hunter’s Cache',elig:['Forest','Hills','Cave'],text:'Recover 1 Health and draw 1 Loot card.'};
 const inputs=[['LT043',2],['LT103',1],['LT064',1]];
 const staff={key:'equipment:EQ062',id:'EQ062',kind:'equipment',qty:1};
 Object.assign(game,{round:1,actions:3,hero:{x:0,y:-1},gold:120,inventory:{Aldric:[],Lyra:[]},lootDiscard:[],
  lootDeck:['LT103','LT043','LT043','LT043','LT064','LT064'],searchDeck:[cache,cache,hunterCache],
  equipmentDecks:{Uncommon:['EQ062']},tiles:{
   '0,0':source('L000','Stonebrook','Village',{N:1,E:1},0),
   '0,-1':source('L005','Ancient Ruins','Ruins',{S:1}),
   '1,0':source('L001','Forest Path','Forest',{S:1}),
   '1,1':source('L003','Woodland Clearing','Forest',{N:1}),
  }});
 Object.assign(game.lyra,{x:1,y:0,actions:3});
 Object.assign(game.campaign,{currentQuest:'Q003',activeEvent:'WE001',day:1,downtime:false,history:[],lastQuestOutcome:null,
  questStatus:{Q003:'Available'},serviceAccess:{L000:true},professionMastery3280:{Enchanting:2}});
 let host;
 const rpc=(socket,type,id,fields={})=>socket.wait(socket.send(type,{id,questEpoch33626:epoch,round:1,...fields}),
  packet=>[type+'_ACK',type+'_REJECTED'].includes(packet.type)&&packet.data.id===id);
 const accepted=(packet,type)=>{
  assert.equal(packet.type,`${type}_ACK`,packet.data.reason);
  return packet.data;
 };
 const move=async(socket,hero,id,x,y)=>{
  accepted(await rpc(socket,'TURN_COMMAND',`${id}-pay`,{hero,op:'ADJUST_ACTIONS',delta:-1}),'TURN_COMMAND');
  accepted(await rpc(socket,'HERO_COMMAND',id,{changes:[{hero,to:{x,y}}]}),'HERO_COMMAND');
 };
 const search=async(socket,hero,tileKey,card,id,actions)=>{
  const drawn=accepted(await rpc(socket,'EXPLORATION_COMMAND',`${card}-${id}-search`,
   {hero,op:'SEARCH_DRAW',tileKey,eligibleCardIds:[card]}),'EXPLORATION_COMMAND');
  assert.equal(drawn.result.pending.card.id,card);
  assert.equal(drawn.turn.actions[hero],actions);
  const settled=accepted(await rpc(socket,'EXPLORATION_COMMAND',`${card}-${id}-loot`,
   {hero,op:'SEARCH_RESOLVE',...(card==='SD001'?{canonicalHiddenCache1061:true}:{})}),'EXPLORATION_COMMAND');
  assert.equal(settled.result.hiddenCacheReward?.itemId??settled.result.packCacheReward1061.loot.itemId,id);
 };
 try{
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  // Select the top eligible physical copy in the three controlled Search draws.
  await fs.writeFile(roll,`const crypto=require('node:crypto'),original=crypto.randomInt;
crypto.randomInt=function(a,...rest){return !rest.length&&new Error().stack.includes('finishSearch3305')?0:original.call(this,a,...rest);};`);
  host=await startHost(dir,port,roll);
  let owner=await connect(port,'Aldric'),peer=await connect(port,'Lyra');players.push(owner,peer);
  const read=async()=>(await peer.state()).data.game;
  accepted(await rpc(owner,'TURN_COMMAND','claim-ruins',{hero:'Aldric',op:'CLAIM_TURN'}),'TURN_COMMAND');
  await search(owner,'Aldric','0,-1','SD001','LT103',2);
  accepted(await rpc(owner,'TURN_COMMAND','pass-to-lyra',{hero:'Aldric',op:'PASS'}),'TURN_COMMAND');
  accepted(await rpc(peer,'TURN_COMMAND','claim-forest',{hero:'Lyra',op:'CLAIM_TURN'}),'TURN_COMMAND');
  await search(peer,'Lyra','1,0','SD001','LT043',2);
  await move(peer,'Lyra','forest-to-clearing',1,1);
  await search(peer,'Lyra','1,1','SD008','LT043',0);
  const earned=await read();
  assert.deepEqual(earned.inventory,{Aldric:[item('LT103',1)],Lyra:[item('LT043',2)]});
  assert.deepEqual(earned.lootDeck,['LT043','LT064','LT064']);
  assert.deepEqual(earned.lootDiscard,[]);

  // Resume the same saved party at Q034. Intervening travel and quest progress are staged.
  owner.socket.terminate();peer.socket.terminate();await stopHost(host);
  const disk=JSON.parse(await fs.readFile(file,'utf8')),next=disk.state.game;
  for(const key of ['roomAuthority3300','explorationAuthority3305','heroAuthority3303','phaseAuthority3311']){
   delete disk.state[key];delete next[key];
  }
  Object.assign(next,{activeHero:'Aldric',turnHero:'Aldric',passedHeroes32521:{},actions:3,hero:{x:0,y:0},tiles:{
   '0,0':source('L088','Ironhaven','Urban',{E:1},0),
   '1,0':{...source('L092','Rune Chapel','Urban',{W:1}),visited:false},
  }});
  Object.assign(next.lyra,{x:0,y:0,actions:3});
  Object.assign(next.campaign,{currentQuest:'Q034',activeEvent:'WE012',day:3,downtime:false,
   questStatus:{Q003:'Completed',Q025:'Completed',Q034:'Available'},serviceAccess:{L088:true,L092:true},
   factionReputation3342:{stoneSinger:1}});
  await fs.writeFile(file,JSON.stringify(disk));
  host=await startHost(dir,port);
  owner=await connect(port,'Aldric',owner.token);peer=await connect(port,'Lyra',peer.token);players.push(owner,peer);
  const resumed=await read();
  for(const key of ['inventory','lootDeck','lootDiscard','gold'])assert.deepEqual(resumed[key],earned[key]);
  assert.equal(resumed.campaign.instanceId32537,game.campaign.instanceId32537);
  assert.equal(resumed.campaign[prep.runeChapelAccessKey],undefined);
  accepted(await rpc(owner,'TURN_COMMAND','claim-rune-chapel',{hero:'Aldric',op:'CLAIM_TURN'}),'TURN_COMMAND');
  await move(owner,'Aldric','enter-rune-chapel',1,0);
  assert.deepEqual((await read()).campaign[prep.runeChapelAccessKey],
   {campaign:game.campaign.instanceId32537,quest:'Q034',hero:'Aldric',day:3});
  await move(owner,'Aldric','return-to-ironhaven',0,0);
  const arrived=await owner.state();
  accepted(await rpc(owner,'QUEST_RETREAT_1061','staff-rune-chapel-downtime',{baseRevision:arrived.revision,
   campaignId:game.campaign.instanceId32537,event:'WE012',quest:'Q034',day:3,round:undefined}),'QUEST_RETREAT_1061');
  const downtime=await read();
  assert.equal(downtime.campaign.lastQuestOutcome.outcome,'Retreated');
  const gathered=accepted(await owner.command({id:'staff-gather-enchanted-dust',type:'DT05',token:prep.token(downtime),
   sourceId:'GS07',materialId:'LT064',quantity:1}),'DOWNTIME_COMMAND');
  assert.equal(gathered.result.materialId,'LT064');
  const token=legacy.token(await read()),craft={id:'craft-earned-staff',op:'CRAFT_RECIPE',type:'CraftRecipe',recipeId:'CR084',token};
  const recipe=legacy.recipe('CR084');
  assert.deepEqual([recipe.profession,recipe.tier,recipe.unlock,recipe.tool,recipe.actions,recipe.gold,recipe.resultId],
   ['Enchanting','II','Crafting Tier II','Enchanting Table',4,65,'EQ062']);
  assert.deepEqual(recipe.materials.map(({id,qty})=>[id,qty]),inputs);
  assert.match((await owner.command({...craft,id:'craft-staff-before-activity'})).data.reason,/Choose Craft/);
  accepted(await owner.command({id:'choose-staff-craft',op:'ACTIVITY',type:'Craft',token}),'DOWNTIME_COMMAND');
  assert.match((await owner.command({...craft,id:'staff-before-trade'})).data.reason,/Missing Hardwood Plank/);
  for(const transferred of [0,1]){
   const packet=await peer.wait(peer.send('REQUEST_RESOURCE_STATE',{}),row=>row.type==='RESOURCE_STATE');
   const {lore,evidence,partyResources1058,goldLedger1067,...resources}=structuredClone(packet.data.resources);
   assert.deepEqual(resources.inventory.Lyra,[item('LT043',2-transferred)]);
   resources.inventory.Lyra=transferred?[]:[item('LT043',1)];
   if(transferred)resources.inventory.Aldric.find(row=>row.id==='LT043').qty++;
   else resources.inventory.Aldric.push(item('LT043',1));
   accepted(await rpc(peer,'RESOURCE_COMMAND',`give-staff-plank-${transferred}`,{hero:'Lyra',baseSeq:packet.data.seq,
    reason:'inventory-trade',resources}),'RESOURCE_COMMAND');
  }
  const ready=await read();
  assert.deepEqual(ready.inventory,{Aldric:[item('LT103',1),item('LT064',1),item('LT043',2)],Lyra:[]});
  assert.deepEqual(ready.lootDeck,['LT043','LT064']);
  for(const [mutate,error] of [
   [trial=>{trial.campaign.professionMastery3280.Enchanting=1},/Enchanting Tier II/],
   [trial=>{trial.campaign.facilityChanges={L088:{disabled:['Enchanting Table']}}},/Requires Enchanting Table/],
   [trial=>{trial.equipmentDecks.Uncommon=[]},/requires its one available card/i],
   [trial=>{trial.gold=64},/Gold 64\/65/],
  ]){
   const trial=structuredClone(ready);mutate(trial);
   const before=structuredClone(trial);
   assert.match(legacy.craft(trial,'Aldric','CR084').error,error);
   assert.deepEqual(trial,before);
  }
  assert.match((await peer.command({...craft,hero:'Aldric'})).data.reason,/own connected Hero/);
  assert.match((await owner.command({...craft,id:'stale-staff-craft',token:'stale'})).data.reason,/Downtime has changed/);
  await fs.mkdir(file+'.tmp');
  try{
   assert.match((await owner.command(craft)).data.reason,/could not be saved/);
   assert.deepEqual(await read(),ready);
  }finally{await fs.rmdir(file+'.tmp');}
  const receipt=accepted(await owner.command(craft),'DOWNTIME_COMMAND').result;
  assert.equal(receipt.goldSpent,65);
  assert.deepEqual(receipt.materials.map(({id,qty})=>[id,qty]),inputs);
  const snapshot=state=>({inventory:state.inventory,stock:state.lootDeck,discard:state.lootDiscard,
   equipment:state.equipmentDecks.Uncommon,gold:state.gold,partyQuestItems:state.partyQuestItems,
   actions:[state.actions,state.lyra.actions]});
  const expected={...snapshot(ready),inventory:{Aldric:[staff],Lyra:[]},equipment:[],gold:ready.gold-65,
   discard:['LT043','LT043','LT103','LT064']};
  assert.deepEqual(snapshot(await read()),expected);
  assert.deepEqual(snapshot(JSON.parse(await fs.readFile(file,'utf8')).state.game),expected);
  owner.socket.terminate();peer.socket.terminate();await stopHost(host);host=await startHost(dir,port);
  owner=await connect(port,'Aldric',owner.token);players.push(owner);
  const replay=accepted(await owner.command(craft),'DOWNTIME_COMMAND');
  assert.equal(replay.duplicate,true);
  assert.deepEqual(replay.result,receipt);
  assert.deepEqual(snapshot((await owner.state()).data.game),expected);
  t.diagnostic('Two paid Q003 Hidden Caches and one paid Hunter’s Cache supplied the physically stocked Ruby and Planks. The same save resumed at Q034, opened Rune Chapel by a paid Move, retreated to Ironhaven, gathered the Dust and traded the Planks before one paid CR084.');
  t.diagnostic(JSON.stringify({receipt,lastQuest:downtime.campaign.lastQuestOutcome,stock:expected.stock,actions:expected.actions,
   gold:[ready.gold,expected.gold],discard:expected.discard,staff:expected.inventory.Aldric[0],restarted:true}));
 }finally{
  for(const player of players)player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir,{recursive:true,force:true});
 }
});

for(const spec of [
 {id:'CR059',name:'Ring of Guarding',result:'EQ102',profession:'Jewelry',tool:"Jeweler's Bench",gold:75,
  cacheId:'LT102',cacheCount:1,rune:'LT064',inputs:[['LT097',1],['LT102',1],['LT064',1]]},
 {id:'CR082',name:'Lantern of True Paths',result:'EQ103',profession:'Enchanting',tool:'Enchanting Table',gold:80,
  cacheId:'LT057',cacheCount:2,rune:'LT063',inputs:[['LT057',2],['LT063',1],['LT097',1]]},
])test(`${spec.id} room crafts ${spec.name} with earned Ruins, Rune Chapel and refined Silver`,{timeout:20000},async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),`asc-earned-${spec.id.toLowerCase()}-`)),players=[];
 const file=path.join(dir,`${room}.json`),roll=path.join(dir,'cache-roll.cjs'),port=await reservePort(),game=fixture();
 const location=(id,name,terrain,edges,searchLimit=1)=>({id,name,terrain,edges,searchLimit,searchCount:0,
  revealed:true,revealResolved:true,visited:true,enemies:[]});
 const cache={id:'SD001',name:'Hidden Cache',elig:['Any'],text:'Draw 1 Loot card.',followUp:'Loot'};
 const output={id:spec.result,key:`equipment:${spec.result}`,kind:'equipment',qty:1};
 Object.assign(game,{round:1,actions:3,hero:{x:0,y:-1},gold:140,inventory:{Aldric:[item('LT035',2),item('LT034',1)],Lyra:[]},
  lootDeck:[...Array(spec.cacheCount).fill(spec.cacheId),'LT097',spec.rune,spec.rune],lootDiscard:[],
  equipmentDecks:{Rare:[spec.result]},searchDeck:[cache,cache],tiles:{
   '0,0':location('L000','Stonebrook','Village',{N:1},0),
   '0,-1':location('L005','Ancient Ruins','Ruins',{S:1,E:1}),
   '1,-1':location('L017','Fallen Watchtower','Ruins',{W:1}),
  }});
 Object.assign(game.lyra,{x:0,y:0,actions:0});
 Object.assign(game.campaign,{currentQuest:'Q003',activeEvent:'WE001',day:1,downtime:false,history:[],lastQuestOutcome:null,
  questStatus:{Q003:'Available'},serviceAccess:{L000:true},q003:{watchtowerRevealed:true,spawned:true,beaconLit:false},
  professionMastery3280:{Blacksmithing:2,Enchanting:4}});
 let host;
 const ack=(packet,type)=>{
  assert.equal(packet.type,`${type}_ACK`,packet.data.reason);
  return packet.data;
 };
 const rpc=async(socket,type,id,fields={})=>ack(await socket.wait(socket.send(type,{id,questEpoch33626:epoch,round:1,...fields}),
  packet=>[type+'_ACK',type+'_REJECTED'].includes(packet.type)&&packet.data.id===id),type);
 const move=async(socket,id,to)=>{
  await rpc(socket,'TURN_COMMAND',`${id}-pay`,{hero:'Aldric',op:'ADJUST_ACTIONS',delta:-1});
  await rpc(socket,'HERO_COMMAND',id,{changes:[{hero:'Aldric',to}]});
 };
 const search=async(socket,tileKey,actions)=>{
  const drawn=await rpc(socket,'EXPLORATION_COMMAND',`cache-${tileKey}`,{hero:'Aldric',op:'SEARCH_DRAW',tileKey,eligibleCardIds:['SD001']});
  assert.equal(drawn.result.pending.card.id,'SD001');
  assert.equal(drawn.turn.actions.Aldric,actions);
  const found=await rpc(socket,'EXPLORATION_COMMAND',`loot-${tileKey}`,{hero:'Aldric',op:'SEARCH_RESOLVE',canonicalHiddenCache1061:true});
  assert.equal(found.result.hiddenCacheReward.itemId,spec.cacheId);
 };
 try{
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  // Choose the top match of each controlled Hidden Cache without replacing source or stock checks.
  await fs.writeFile(roll,`const crypto=require('node:crypto'),original=crypto.randomInt;
crypto.randomInt=function(a,...rest){return !rest.length&&new Error().stack.includes('drawSearchLoot3305')?0:original.call(this,a,...rest);};`);
  host=await startHost(dir,port,roll);
  let owner=await connect(port,'Aldric'),peer=await connect(port,'Lyra');players.push(owner,peer);
  const read=async()=>(await peer.state()).data.game;
  await rpc(owner,'TURN_COMMAND','claim-ruins',{hero:'Aldric',op:'CLAIM_TURN'});
  await search(owner,'0,-1',2);
  if(spec.cacheCount===2){
   await move(owner,'ruins-to-watchtower',{x:1,y:-1});
   await search(owner,'1,-1',0);
  }
  const earned=await read();
  const found=item(spec.cacheId,spec.cacheCount);
  assert.deepEqual(earned.inventory.Aldric,[...game.inventory.Aldric,found]);
  assert.deepEqual(earned.lootDeck,['LT097',spec.rune,spec.rune]);

  // Preserve the paid Search results in the same room, at a later staged quest checkpoint.
  owner.socket.terminate();peer.socket.terminate();await stopHost(host);
  const disk=JSON.parse(await fs.readFile(file,'utf8')),next=disk.state.game;
  for(const key of ['roomAuthority3300','explorationAuthority3305','heroAuthority3303','phaseAuthority3311']){
   delete disk.state[key];delete next[key];
  }
  Object.assign(next,{activeHero:'Aldric',turnHero:'Aldric',passedHeroes32521:{},actions:3,hero:{x:0,y:0},tiles:{
   '0,0':location('L088','Ironhaven','Urban',{E:1},0),
   '1,0':{...location('L092','Rune Chapel','Urban',{W:1}),visited:false},
  }});
  Object.assign(next.campaign,{currentQuest:'Q034',activeEvent:'WE012',day:3,
   questStatus:{Q003:'Completed',Q025:'Completed',Q034:'Available'},serviceAccess:{L088:true,L092:true},
   factionReputation3342:{stoneSinger:1}});
  await fs.writeFile(file,JSON.stringify(disk));
  host=await startHost(dir,port);
  owner=await connect(port,'Aldric',owner.token);peer=await connect(port,'Lyra',peer.token);players.push(owner,peer);
  const resumed=await read();
  for(const key of ['inventory','lootDeck','lootDiscard','gold'])assert.deepEqual(resumed[key],earned[key]);
  assert.equal(resumed.campaign.instanceId32537,game.campaign.instanceId32537);
  assert.equal(resumed.campaign[prep.runeChapelAccessKey],undefined);
  await rpc(owner,'TURN_COMMAND','claim-rune-chapel',{hero:'Aldric',op:'CLAIM_TURN'});
  await move(owner,'enter-rune-chapel',{x:1,y:0});
  assert.deepEqual((await read()).campaign[prep.runeChapelAccessKey],
   {campaign:game.campaign.instanceId32537,quest:'Q034',hero:'Aldric',day:3});
  await move(owner,'return-to-ironhaven',{x:0,y:0});
  const arrived=await owner.state();
  await rpc(owner,'QUEST_RETREAT_1061','runic-downtime',{baseRevision:arrived.revision,
   campaignId:game.campaign.instanceId32537,event:'WE012',quest:'Q034',day:3,round:undefined});
  const downtime=await read();
  assert.equal(downtime.campaign.lastQuestOutcome.outcome,'Retreated');
  const gathered=ack(await owner.command({id:'gather-runic-material',type:'DT05',token:prep.token(downtime),
   sourceId:'GS07',materialId:spec.rune,quantity:1}),'DOWNTIME_COMMAND');
  assert.equal(gathered.result.materialId,spec.rune);
  const token=legacy.token(await read()),command={id:`craft-${spec.id}`,op:'CRAFT_RECIPE',type:'CraftRecipe',recipeId:spec.id,token};
  ack(await owner.command({id:'choose-runic-craft',op:'ACTIVITY',type:'Craft',token}),'DOWNTIME_COMMAND');
  assert.match((await owner.command({...command,id:'runic-no-ingot'})).data.reason,/Missing Silver Ingot/);
  const refined=ack(await owner.command({...command,id:'refine-silver-for-runic',recipeId:'CR148'}),'DOWNTIME_COMMAND').result;
  assert.equal(refined.resultName,'Silver Ingot');
  assert.equal(refined.goldSpent,12);
  assert.deepEqual(refined.materials.map(({id,qty})=>[id,qty]),[['LT035',2],['LT034',1]]);
  const ready=await read();
  assert.deepEqual(ready.inventory.Aldric,[found,item(spec.rune,1),item('LT097',1)]);
  assert.deepEqual(ready.lootDeck,[spec.rune]);
  assert.equal(ready.gold,128);
  const printed=legacy.recipe(spec.id);
  assert.deepEqual([printed.profession,printed.tier,printed.tool,printed.actions,printed.gold,printed.resultId,printed.unlock],
   [spec.profession,'III',spec.tool,4,spec.gold,spec.result,'Crafting Tier III']);
  assert.deepEqual(printed.materials.map(({id,qty})=>[id,qty]),spec.inputs);
  for(const [mutate,error] of [
   [trial=>{trial.campaign.professionMastery3280.Enchanting=2},/Enchanting Tier III/],
   [trial=>{trial.campaign.facilityChanges={L088:{disabled:[spec.tool]}}},new RegExp(`^Requires ${spec.tool}$`)],
   [trial=>{trial.equipmentDecks.Rare=[]},/one available card/],
   [trial=>{trial.gold=spec.gold-1},/Gold/],
  ]){
   const trial=structuredClone(ready);mutate(trial);
   const before=structuredClone(trial);
   assert.match(legacy.craft(trial,'Aldric',spec.id).error,error);
   assert.deepEqual(trial,before);
  }
  assert.match((await peer.command({...command,hero:'Aldric'})).data.reason,/own connected Hero/);
  await fs.mkdir(file+'.tmp');
  try{
   assert.match((await owner.command(command)).data.reason,/could not be saved/);
   assert.deepEqual(await read(),ready);
  }finally{await fs.rmdir(file+'.tmp');}
  const receipt=ack(await owner.command(command),'DOWNTIME_COMMAND').result;
  assert.equal(receipt.goldSpent,spec.gold);
  assert.deepEqual(receipt.materials.map(({id,qty})=>[id,qty]),spec.inputs);
  const economy=state=>({gold:state.gold,actions:[state.actions,state.lyra.actions],stock:state.lootDeck,
   equipment:state.equipmentDecks.Rare,inventory:state.inventory,discard:state.lootDiscard});
  const expected={...economy(ready),gold:128-spec.gold,equipment:[],inventory:{Aldric:[output],Lyra:[]},
   discard:[...ready.lootDiscard,...spec.inputs.flatMap(([id,qty])=>Array(qty).fill(id))]};
  assert.deepEqual(economy(await read()),expected);
  assert.deepEqual(economy(JSON.parse(await fs.readFile(file,'utf8')).state.game),expected);
  owner.socket.terminate();peer.socket.terminate();await stopHost(host);host=await startHost(dir,port);
  owner=await connect(port,'Aldric',owner.token);players.push(owner);
  const replay=ack(await owner.command(command),'DOWNTIME_COMMAND');
  assert.equal(replay.duplicate,true);
  assert.deepEqual(replay.result,receipt);
  assert.deepEqual(economy((await owner.state()).data.game),expected);
  t.diagnostic('Q003 starts with Ore and Coal held and uses controlled eligible Hidden Cache draws. The staged Q034 checkpoint preserves physical cards and supplies travel, mastery and Friendly standing. The live room pays for Rune Chapel entry and retreat, Gathering, CR148 refinement and the final craft.');
  t.diagnostic(JSON.stringify({recipe:spec.id,caches:spec.cacheCount===1?['L005']:['L005','L017'],tool:spec.tool,craftTime:printed.actions,
   silver:refined.materials,gathered:gathered.result,receipt,settled:expected,restarted:replay.duplicate}));
 }finally{
  for(const player of players)player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir,{recursive:true,force:true});
 }
});

test('CR049 earns Rune Chapel and Salvage materials for one saved Traveler’s Charm at Ironhaven', {timeout: 20000}, async t => {
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-travelers-charm-room-')),players=[];
 const port=await reservePort(),game=fixture(),file=path.join(dir,`${room}.json`);
 const equipment=id=>({key:`equipment:${id}`,kind:'equipment',id,qty:1});
 const ingredients=[['LT051',1],['LT063',1],['LT047',1]];
 Object.assign(game,{round:1,gold:85,lootDeck:['LT063','LT047','LT063','LT064'],lootDiscard:['LT015'],
  equipmentDecks:{Common:['EQ098','EQ001'],Uncommon:['EQ089']}});
 Object.assign(game.campaign,{currentQuest:'Q034',activeEvent:'WE012',day:3,downtime:false,
  questStatus:{Q025:'Completed',Q034:'Available'},serviceAccess:{L088:true,L092:true},
  professionMastery3280:{Blacksmithing:2},factionReputation3342:{stoneSinger:1}});
 game.tiles={'0,0':{id:'L088',name:'Ironhaven',terrain:'Urban',revealed:true,visited:true,enemies:[],edges:{E:true}},
  '1,0':{id:'L092',name:'Rune Chapel',terrain:'Urban',revealed:true,revealResolved:true,visited:false,enemies:[],edges:{W:true}}};
 game.lyra.x=0;
 game.inventory={Aldric:[item('LT051',1)],Lyra:[equipment('EQ069')]};
 game.equipped.Lyra.Accessory=['EQ098'];
 let host;
 const rpc=(socket,type,id,fields)=>socket.wait(socket.send(type,{id,questEpoch33626:epoch,round:1,...fields}),
  packet=>[type+'_ACK',type+'_REJECTED'].includes(packet.type)&&packet.data.id===id);
 try{
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  const owner=await connect(port,'Aldric'),peer=await connect(port,'Lyra');players.push(owner,peer);
  const read=async()=>(await peer.state()).data.game;
  const recipe=legacy.recipe('CR049');
  assert.deepEqual([recipe.profession,recipe.tier,recipe.unlock,recipe.tool,recipe.actions,recipe.gold,recipe.resultId],
   ['Leatherworking','II','Crafting Tier II','Workbench',3,30,'EQ098']);
  assert.deepEqual(recipe.materials.map(({id,qty})=>[id,qty]),ingredients);
  assert.equal((await read()).campaign[prep.runeChapelAccessKey],undefined);
  const claim=await rpc(owner,'TURN_COMMAND','claim-rune-chapel-visit',{hero:'Aldric',op:'CLAIM_TURN'});
  assert.equal(claim.type,'TURN_COMMAND_ACK',claim.data.reason);
  const move=async(x,id)=>{
   const paid=await rpc(owner,'TURN_COMMAND',`${id}-payment`,{hero:'Aldric',op:'ADJUST_ACTIONS',delta:-1});
   assert.equal(paid.type,'TURN_COMMAND_ACK',paid.data.reason);
   const moved=await rpc(owner,'HERO_COMMAND',id,{changes:[{hero:'Aldric',to:{x,y:0}}]});
   assert.equal(moved.type,'HERO_COMMAND_ACK',moved.data.reason);
   assert.deepEqual((await read()).hero,{x,y:0});
  };
  await move(1,'paid-rune-chapel-entry');
  const visited=await read();
  assert.deepEqual(visited.campaign[prep.runeChapelAccessKey],{campaign:game.campaign.instanceId32537,quest:'Q034',hero:'Aldric',day:3});
  assert.deepEqual(visited.inventory.Aldric,game.inventory.Aldric);
  await move(0,'paid-return-to-ironhaven');
  const arrived=await owner.state();
  const retreat=await rpc(owner,'QUEST_RETREAT_1061','start-cr049-downtime',{baseRevision:arrived.revision,
   campaignId:game.campaign.instanceId32537,event:'WE012',quest:'Q034',day:3,round:undefined});
  assert.equal(retreat.type,'QUEST_RETREAT_1061_ACK',retreat.data.reason);
  const downtime=await read();
  assert.equal(downtime.campaign.lastQuestOutcome.outcome,'Retreated');
  const token=prep.token(downtime);
  const gathered=await owner.command({id:'gather-stocked-runestone',type:'DT05',token,sourceId:'GS07',materialId:'LT063',quantity:1});
  assert.equal(gathered.type,'DOWNTIME_COMMAND_ACK',gathered.data.reason);
  const gathering=await read();
  assert.deepEqual(gathering.inventory.Aldric,[item('LT051',1),item('LT063',1)]);
  assert.deepEqual(gathering.lootDeck,['LT047','LT063','LT064']);
  const wand=salvage.options(gathering,'Lyra').find(option=>option.itemId==='EQ069');
  assert.deepEqual([wand?.materialId,wand?.quantity],['LT047',1]);
  const salvaged=await peer.command({id:'salvage-flexible-reed',type:'DT09',token,itemRef:wand.itemRef});
  assert.equal(salvaged.type,'DOWNTIME_COMMAND_ACK',salvaged.data.reason);
  const resourcesPacket=await peer.wait(peer.send('REQUEST_RESOURCE_STATE',{}),packet=>packet.type==='RESOURCE_STATE');
  const {lore,evidence,partyResources1058,goldLedger1067,...resources}=structuredClone(resourcesPacket.data.resources);
  assert.deepEqual(resources.inventory.Lyra.splice(0,1),[item('LT047',1)]);
  resources.inventory.Aldric.push(item('LT047',1));
  const transfer=await rpc(peer,'RESOURCE_COMMAND','give-flexible-reed',{hero:'Lyra',baseSeq:resourcesPacket.data.seq,
   reason:'inventory-trade',resources});
  assert.equal(transfer.type,'RESOURCE_COMMAND_ACK',transfer.data.reason);
  const craftToken=legacy.token(await read()),craft={id:'craft-earned-charm',op:'CRAFT_RECIPE',type:'CraftRecipe',recipeId:'CR049',token:craftToken};
  assert.match((await owner.command({...craft,id:'before-cr049-activity'})).data.reason,/Choose Craft/);
  const activity=await owner.command({id:'choose-cr049-craft',op:'ACTIVITY',type:'Craft',token:craftToken});
  assert.equal(activity.type,'DOWNTIME_COMMAND_ACK',activity.data.reason);
  const ready=await read();
  assert.equal(legacy.availableTool(ready,'Aldric','Workbench')?.id,'L088');
  assert.equal(legacy.tier(ready,'Blacksmithing'),'II');
  assert.equal(legacy.craftState(ready,'Aldric','CR049').error,undefined);
  for(const [mutate,error] of [
   [trial=>{trial.hero.x=1},/Requires Workbench/],
   [trial=>{trial.campaign.professionMastery3280.Blacksmithing=1},/Blacksmithing Tier II/],
   [trial=>{trial.campaign.facilityChanges={L088:{disabled:['Workbench']}}},/Requires Workbench/],
   [trial=>{trial.equipmentDecks.Common=['EQ001','EQ069']},/requires an available card/i],
  ]){
   const copy=structuredClone(ready);mutate(copy);
   const before=structuredClone(copy);
   assert.match(legacy.craft(copy,'Aldric','CR049').error,error);
   assert.deepEqual(copy,before);
  }
  assert.match((await peer.command({...craft,hero:'Aldric'})).data.reason,/own connected Hero/);
  assert.match((await owner.command({...craft,id:'forge-visit-substitution',craftSite:'L089'})).data.reason,/valid crafting site/);
  await fs.mkdir(file+'.tmp');
  try{
   assert.match((await owner.command(craft)).data.reason,/could not be saved/);
   assert.deepEqual(await read(),ready);
  }finally{await fs.rmdir(file+'.tmp');}
  const accepted=await owner.command(craft);
  assert.equal(accepted.type,'DOWNTIME_COMMAND_ACK',accepted.data.reason);
  assert.equal(accepted.data.result.goldSpent,30);
  assert.deepEqual(accepted.data.result.materials.map(({id,qty})=>[id,qty]),ingredients);
  const verify=state=>{
   assert.deepEqual(state.inventory,{Aldric:[equipment('EQ098')],Lyra:[]});
   assert.deepEqual(state.equipmentDecks,{Common:['EQ001','EQ069'],Uncommon:['EQ089']});
   assert.deepEqual(state.lootDeck,['LT063','LT064']);
   assert.deepEqual(state.lootDiscard,['LT015','LT051','LT063','LT047']);
   assert.equal(state.gold,55);
   for(const field of ['actions','equipped','hero'])assert.deepEqual(state[field],ready[field],field);
  };
  verify(await read());
  for(const player of players)player.socket.terminate();
  await stopHost(host);host=await startHost(dir,port);
  const restored=await connect(port,'Aldric',owner.token);players.push(restored);
  const replay=await restored.command(craft);
  assert.equal(replay.data.duplicate,true);
  assert.deepEqual(replay.data.result,accepted.data.result);
  verify((await restored.state()).data.game);
  verify(JSON.parse(await fs.readFile(file,'utf8')).state.game);
  t.diagnostic('The Q034 checkpoint supplies the prepared route, Friendly standing, Tier II, Fine Leather and a carried spare Wand. Paid room Moves and Retreat precede the physical Rune Chapel Gather, Lyra’s Wand salvage and Reed transfer, and the CR049 Workbench payment in that same save.');
 }finally{
  for(const player of players)player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir,{recursive:true,force:true});
 }
});

test('CR051 earns all three stocked ingredients before one paid Scout’s Compass at Ironhaven', {timeout: 20000}, async t => {
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-scouts-compass-room-')),players=[];
 const port=await reservePort(),game=fixture(),file=path.join(dir,`${room}.json`);
 const equipment=id=>({key:`equipment:${id}`,kind:'equipment',id,qty:1});
 const checkpoints=[
  {quest:'Q009',event:'WE003',day:5,materialId:'LT032',tile:{id:'L031',name:'Goblin Mines',terrain:'Mine',type:'Mine',traits:['Underground','Goblin Mine']}},
  {quest:'Q014',event:'WE005',day:10,materialId:'LT069',tile:{id:'L068',name:"Scholar's Row",terrain:'Urban',type:'District',traits:['Urban','Academic','Arcane']}},
  {quest:'Q025',event:'WE009',day:16,tile:{id:'L088',name:'Ironhaven',terrain:'Urban',type:'City',traits:['City','Hub']}},
 ];
 const loot=['LT032','LT032','LT069','LT069','LT051','LT063'];
 Object.assign(game,{gold:90,lootDeck:loot,lootDiscard:['LT015'],equipmentDecks:{Common:['EQ001'],Uncommon:['EQ100','EQ089']}});
 game.inventory={Aldric:[equipment('EQ083')],Lyra:[]};
 let host,owner,peer;
 const rpc=(type,id,fields)=>owner.wait(owner.send(type,{id,hero:'Aldric',questEpoch33626:epoch,round:1,...fields}),
  packet=>[type+'_ACK',type+'_REJECTED'].includes(packet.type)&&packet.data.id===id);
 const read=async()=>(await peer.state()).data.game;
 try{
  let state={game,adventureStarted32723:true};
  for(const {quest,event,day,materialId,tile} of checkpoints){
   const previous=owner?await read():structuredClone(game);
   owner?.socket.terminate();peer?.socket.terminate();await stopHost(host);
   if(owner)state=JSON.parse(await fs.readFile(file,'utf8')).state;
   const next=state.game,c=next.campaign;
   Object.assign(next,{round:1,phase:'Hero Phase',activeHero:'Aldric',hero:{x:0,y:0},actions:3,passedHeroes32521:{},
    tiles:{'0,0':{...tile,edges:{},revealed:true,revealResolved:true,visited:true,enemies:[],searchCount:0,searchLimit:1}}});
   Object.assign(next.lyra,{x:0,y:0,actions:0});
   delete next.roomAuthority3300;delete state.roomAuthority3300;delete state.explorationAuthority3305;
   Object.assign(c,{currentQuest:quest,activeEvent:event,day,downtime:!materialId,afterQuestExplore32920:{active:false}});
   c.questStatus[quest]=materialId?'Available':'Completed';
   if(materialId){
    next.searchDeck=[{id:'SD001',name:'Hidden Cache',elig:['Any'],text:'Draw 1 Loot card.',followUp:'Loot'}];
   }else{
    const completion={quest,event,day:day-1,outcome:'Completed'};
    Object.assign(c,{lastQuestOutcome:completion,history:[completion],serviceAccess:{L088:true},
     professionMastery3280:{Blacksmithing:2},afterQuestExploreDismissed32920:{[quest]:true}});
   }
   await fs.writeFile(file,JSON.stringify({state}));
   host=await startHost(dir,port);
   owner=await connect(port,'Aldric',owner?.token);peer=await connect(port,'Lyra',peer?.token);players.push(owner,peer);
   const loaded=await read();
   assert.equal(loaded.campaign.instanceId32537,game.campaign.instanceId32537);
   for(const field of ['inventory','lootDeck','lootDiscard','equipmentDecks','gold','equipped'])assert.deepEqual(loaded[field],previous[field],field);
   if(!materialId)continue;
   const claim=await rpc('TURN_COMMAND',`claim-${quest}`,{op:'CLAIM_TURN'});
   assert.equal(claim.type,'TURN_COMMAND_ACK',claim.data.reason);
   const draw=await rpc('EXPLORATION_COMMAND',`search-${quest}`,{op:'SEARCH_DRAW',tileKey:'0,0',eligibleCardIds:['SD001']});
   assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
   assert.equal(draw.data.turn.actions.Aldric,claim.data.turn.actions.Aldric-1);
   const found=await rpc('EXPLORATION_COMMAND',`settle-${quest}`,{op:'SEARCH_RESOLVE',canonicalHiddenCache1061:true});
   assert.equal(found.type,'EXPLORATION_COMMAND_ACK',found.data.reason);
   assert.equal(found.data.result.hiddenCacheReward.itemId,materialId);
   const after=await read();
   assert.deepEqual(after.inventory.Aldric,[...loaded.inventory.Aldric,item(materialId,1)]);
   assert.equal(after.lootDeck.filter(id=>id===materialId).length,1);
  }

  const workbench=await read();
  assert.equal(legacy.availableTool(workbench,'Aldric','Workbench')?.id,'L088');
  const donor=salvage.options(workbench,'Aldric').find(option=>option.itemId==='EQ083');
  assert.deepEqual([donor?.materialId,donor?.quantity],['LT051',1]);
  const salvaged=await owner.command({id:'salvage-fine-leather',type:'DT09',token:prep.token(workbench),itemRef:donor.itemRef});
  assert.equal(salvaged.type,'DOWNTIME_COMMAND_ACK',salvaged.data.reason);
  const token=legacy.token(await read());
  const activity=await owner.command({id:'choose-compass-craft',op:'ACTIVITY',type:'Craft',token});
  assert.equal(activity.type,'DOWNTIME_COMMAND_ACK',activity.data.reason);
  const ready=await read(),craft={id:'craft-earned-compass',op:'CRAFT_RECIPE',type:'CraftRecipe',recipeId:'CR051',token};
  assert.deepEqual(ready.inventory.Aldric,['LT032','LT069','LT051'].map(id=>item(id,1)));
  assert.deepEqual(ready.lootDeck,['LT032','LT069','LT063']);
  const accepted=await owner.command(craft);
  assert.equal(accepted.type,'DOWNTIME_COMMAND_ACK',accepted.data.reason);
  assert.equal(accepted.data.result.goldSpent,35);
  assert.deepEqual(accepted.data.result.materials.map(({id,qty})=>[id,qty]),[['LT032',1],['LT051',1],['LT069',1]]);
  const verify=state=>{
   assert.deepEqual(state.inventory,{Aldric:[equipment('EQ100')],Lyra:[]});
   assert.deepEqual(state.equipmentDecks,{Common:['EQ001'],Uncommon:['EQ089','EQ083']});
   assert.deepEqual(state.lootDeck,ready.lootDeck);
   assert.deepEqual(state.lootDiscard,['LT015','LT032','LT051','LT069']);
   assert.equal(state.gold,55);
   assert.equal(state.actions,ready.actions);
  };
  verify(await read());
  for(const player of players)player.socket.terminate();
  await stopHost(host);host=await startHost(dir,port);
  const rejoined=await connect(port,'Aldric',owner.token);players.push(rejoined);
  assert.equal((await rejoined.command(craft)).data.duplicate,true);
  verify((await rejoined.state()).data.game);
  verify(JSON.parse(await fs.readFile(file,'utf8')).state.game);
  t.diagnostic('Prepared revealed Goblin Mines, Scholar’s Row and Ironhaven Downtime checkpoints skip travel, intervening quests and Tier advancement. The same saved party earns both paid Search materials and breaks down a previously carried spare Studded Leather for the final ingredient before the Workbench craft.');
 }finally{
  for(const player of players)player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir,{recursive:true,force:true});
 }
});

test('CR127 room Workbench transfers one available staff while preserving a carried starter and second stock copy', {timeout: 20000}, async () => {
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-workbench-stock-room-'));
 let host;
 const players=[];
 try{
  const port=await reservePort(),game=fixture(),file=path.join(dir,`${room}.json`);
  const staff={key:'equipment:EQ061',kind:'equipment',id:'EQ061',qty:1};
  game.inventory.Aldric=[item('LT041',2),item('LT057',1),staff];
  game.equipmentDecks={Common:['EQ061','EQ001','EQ061'],Uncommon:['EQ089']};
  assert.equal(legacy.act(game,'Aldric','Craft').error,undefined);
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  const aldric=await connect(port,'Aldric'),lyra=await connect(port,'Lyra');
  players.push(aldric,lyra);
  const initial=await lyra.state();
  const command={id:'native-workbench-stock',op:'CRAFT_RECIPE',type:'CraftRecipe',
   token:legacy.token(initial.data.game),recipeId:'CR127'};
  assert.match((await lyra.command({...command,hero:'Aldric'})).data.reason,/own connected Hero/);
  await fs.mkdir(file+'.tmp');
  assert.match((await aldric.command(command)).data.reason,/could not be saved/);
  const unchanged=(await lyra.state()).data.game;
  assert.deepEqual(unchanged.equipmentDecks,initial.data.game.equipmentDecks);
  assert.deepEqual(unchanged.inventory,initial.data.game.inventory);
  assert.equal(unchanged.gold,initial.data.game.gold);
  await fs.rmdir(file+'.tmp');
  const accepted=await aldric.command(command);
  assert.equal(accepted.type,'DOWNTIME_COMMAND_ACK',accepted.data.reason);
  assert.equal(accepted.data.result.goldSpent,10);
  assert.equal((await aldric.command(command)).data.duplicate,true);
  const payload=(await lyra.state()).data.game,saved=JSON.parse(await fs.readFile(file,'utf8')).state.game;
  for(const g of [payload,saved]){
   assert.deepEqual(g.equipmentDecks,{Common:['EQ001','EQ061'],Uncommon:['EQ089']});
   assert.deepEqual(g.inventory.Aldric,[staff,staff]);
   assert.deepEqual(g.lootDiscard,['LT041','LT041','LT057']);
   assert.equal(g.gold,initial.data.game.gold-10);
   assert.equal(g.actions,initial.data.game.actions);
  }
 }finally{
  for(const player of players)player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir,{recursive:true,force:true});
 }
});

const catalogueCrafting=[
 {id:'CR003',site:['L000','Stonebrook'],tool:'Forge',profession:'Blacksmithing',tier:'I',
  unlock:'None',materials:[['LT031',2],['LT041',1]],result:'EQ014',gold:12,discount:0},
 {id:'CR127',site:['L088','Ironhaven'],tool:'Workbench',profession:'Woodworking',tier:'I',
  unlock:'None',materials:[['LT041',2],['LT057',1]],result:'EQ061',gold:10,discount:0},
 {id:'CR049',site:['L088','Ironhaven'],tool:'Workbench',profession:'Leatherworking',tier:'II',time:3,
  unlock:'Crafting Tier II',materials:[['LT051',1],['LT063',1],['LT047',1]],result:'EQ098',rarity:'Common',
  gold:30,discount:0,mastery:2,masteryProfession:'Blacksmithing'},
 {id:'CR051',site:['L088','Ironhaven'],tool:'Workbench',profession:'Leatherworking',tier:'II',time:3,
  unlock:'Crafting Tier II',materials:[['LT032',1],['LT051',1],['LT069',1]],result:'EQ100',rarity:'Uncommon',
  gold:35,discount:0,mastery:2,masteryProfession:'Blacksmithing'},
 {id:'CR048',site:['L088','Ironhaven'],tool:'Forge',profession:'Blacksmithing',tier:'II',time:5,
  unlock:'Crafting Tier II',materials:[['LT039',4],['LT050',2]],result:'EQ091',rarity:'Uncommon',
  gold:55,discount:0,mastery:2,soleMaterials:true},
 {id:'CR137',site:['L000','Stonebrook'],tool:'Bowyer Bench',profession:'Woodworking',tier:'I',time:3,
  unlock:'None',materials:[['LT044',1],['LT054',1]],result:'EQ046',rarity:'Common',gold:15,discount:0},
 {id:'CR149',site:['L089','High Forge'],tool:'Master Forge',profession:'Blacksmithing',tier:'III',
  unlock:'Crafting Tier III',materials:[['LT036',2],['LT034',1]],result:'LT098',gold:18,discount:5},
 {id:'CR150',site:['L089','High Forge'],tool:'Master Forge',profession:'Blacksmithing',tier:'IV',time:5,
  unlock:'Crafting Tier IV',materials:[['LT039',2],['LT037',1],['LT064',1]],result:'LT100',gold:90,discount:5,mastery:7},
 {id:'CR011',site:['L000','Stonebrook'],tool:'Forge',profession:'Blacksmithing',tier:'II',time:3,
  unlock:'Crafting Tier II',materials:[['LT039',2],['LT043',1]],result:'EQ015',rarity:'Uncommon',gold:32,discount:0,mastery:2},
 {id:'CR018',site:['L000','Stonebrook'],tool:'Bowyer Bench',profession:'Blacksmithing',tier:'II',time:4,
  unlock:'Complete Q003 or light the Beacon at Fallen Watchtower (L017) during Q003. Lighting the Beacon immediately fulfills the restore Fallen Watchtower condition, even while Enemies remain.',materials:[['LT044',2],['LT054',1],['LT069',1]],
  result:'EQ113',rarity:'Uncommon',gold:38,discount:0,mastery:2},
 {id:'CR026',site:['L089','High Forge'],tool:'Master Forge',profession:'Blacksmithing',tier:'III',time:5,
  unlock:'Crafting Tier III',materials:[['LT039',2],['LT043',2],['LT069',1]],
  result:'EQ031',rarity:'Rare',gold:70,discount:5,mastery:4,peerShortfall:'LT043'},
 {id:'CR036',site:['L089','High Forge'],tool:'Arcane Forge',profession:'Blacksmithing',tier:'IV',time:6,
  unlock:'Crafting Tier IV',materials:[['LT039',3],['LT060',2],['LT068',1],['LT085',1]],
  result:'EQ007',rarity:'Epic',gold:150,discount:5,mastery:7},
 {id:'CR029',site:['L000','Stonebrook'],tool:'Bowyer Bench',profession:'Woodworking',tier:'III',time:5,
  unlock:'Crafting Tier III',materials:[['LT044',2],['LT054',2],['LT101',1]],
  result:'EQ047',rarity:'Rare',gold:80,discount:0,mastery:4,masteryProfession:'Blacksmithing'},
 {id:'CR085',site:['L000','Stonebrook'],tool:'Enchanting Table',profession:'Enchanting',tier:'III',time:5,
  unlock:'Crafting Tier III',materials:[['LT043',2],['LT102',1],['LT061',2]],
  result:'EQ063',rarity:'Rare',gold:90,discount:0,mastery:4},
 {id:'CR087',site:['L129','Spirit Court'],tool:'Enchanting Table',profession:'Enchanting',tier:'II',time:3,
  unlock:'Crafting Tier II',materials:[['LT047',1],['LT061',1],['LT069',1]],
  result:'EQ070',rarity:'Uncommon',gold:50,discount:0,mastery:2},
 {id:'CR088',site:['L000','Stonebrook'],tool:'Enchanting Table',profession:'Enchanting',tier:'III',time:4,
  unlock:'Crafting Tier III',materials:[['LT104',1],['LT061',1],['LT067',1]],
  result:'EQ071',rarity:'Rare',gold:85,discount:0,mastery:4},
 {id:'CR097',site:['L089','High Forge'],tool:'Arcane Forge',profession:'Enchanting',tier:'IV',time:6,
  unlock:'Crafting Tier IV',
  materials:[['LT040',2],['LT104',1],['LT066',1]],result:'EQ118',rarity:'Epic',gold:170,discount:0,mastery:7},
 {id:'CR120',site:['L089','High Forge'],tool:'Arcane Forge',profession:'Enchanting',tier:'IV',time:6,
  unlock:'Crafting Tier IV',materials:[['LT044',2],['LT103',1],['LT059',2],['LT068',1]],
  result:'EQ050',rarity:'Epic',gold:170,discount:0,mastery:7},
 {id:'CR128',site:['L089','High Forge'],tool:'Arcane Forge',profession:'Enchanting',tier:'IV',time:6,
  unlock:'Crafting Tier IV',materials:[['LT043',2],['LT101',1],['LT068',1],['LT055',2]],
  result:'EQ065',rarity:'Epic',gold:180,discount:0,mastery:7},
 {id:'CR054',site:['L089','High Forge'],tool:'Master Forge',profession:'Blacksmithing',tier:'III',time:5,
  unlock:'Defeat a Goblin Captain',defeat:'Goblin Captain',materials:[['LT039',3],['LT078',1],['LT073',2]],
  result:'EQ088',rarity:'Rare',gold:80,discount:5,mastery:4},
 {id:'CR094',site:['L088','Ironhaven'],tool:'Master Workbench',profession:'Leatherworking',tier:'IV',time:5,
  unlock:'Crafting Tier IV',materials:[['LT051',2],['LT100',1],['LT078',1]],
  result:'EQ107',rarity:'Epic',gold:120,discount:0,mastery:7,masteryProfession:'Blacksmithing'},
 {id:'CR096',site:['L089','High Forge'],tool:'Master Forge',profession:'Blacksmithing',tier:'IV',time:6,
  unlock:'Defeat a Goblin War Chief',defeat:'Goblin War Chief',materials:[['LT039',4],['LT078',1],['LT093',1]],
  result:'EQ117',rarity:'Epic',gold:160,discount:5,mastery:7},
 {id:'CR101',site:['L089','High Forge'],tool:'Master Forge',profession:'Blacksmithing',tier:'III',time:4,
  unlock:'Crafting Tier III',materials:[['EQ078',1],['LT039',1],['LT087',2]],equipmentSlot:'Shield',
  result:'EQ080',rarity:'Rare',gold:100,discount:5,mastery:4},
 {id:'CR111',site:['L089','High Forge'],tool:'Arcane Forge',profession:'Enchanting',tier:'IV',time:6,
  unlock:'Crafting Tier IV',materials:[['LT039',2],['LT102',1],['LT057',2]],
  result:'EQ034',rarity:'Epic',gold:165,discount:0,mastery:7},
 {id:'CR115',site:['L089','High Forge'],tool:'Master Forge',profession:'Blacksmithing',tier:'IV',time:6,
  unlock:'Crafting Tier IV',materials:[['LT039',2],['LT087',2],['LT051',2]],
  result:'EQ041',rarity:'Epic',gold:170,discount:5,mastery:7},
 {id:'CR116',site:['L089','High Forge'],tool:'Arcane Forge',profession:'Enchanting',tier:'IV',time:6,
  unlock:'Crafting Tier IV',materials:[['EQ040',1],['LT104',1],['LT066',1]],equipmentSlot:'Weapon',
  result:'EQ042',rarity:'Epic',gold:175,discount:0,mastery:7},
 {id:'CR119',site:['L089','High Forge'],tool:'Arcane Forge',profession:'Enchanting',tier:'IV',time:6,
  unlock:'Crafting Tier IV',materials:[['EQ047',1],['LT062',1],['LT102',1]],equipmentSlot:'Weapon',
  result:'EQ049',rarity:'Epic',gold:205,discount:0,mastery:7},
 {id:'CR080',site:['L125','Eldergrove'],tool:'Arcane Alchemy Lab',profession:'Alchemy',tier:'IV',time:5,
  unlock:'Crafting Tier IV',materials:[['LT059',2],['LT068',2],['LT067',1],['LT103',1]],
  result:'LT030',gold:80,discount:0,mastery:7},
];

function catalogueCraftingFixture(spec,{modern=true,offsite=false,noStock=false,emptyStock=false,mastery=spec.mastery,disabled=false,unearned=false}={}){
 const game=fixture(),[siteId,siteName]=spec.site;
 if(siteId==='L000'){
  const completed={quest:'Q003',day:1,outcome:'Completed'};
  Object.assign(game.campaign,{currentQuest:'Q003',activeEvent:'WE001',day:2,questStatus:{Q003:'Completed'},
   history:[completed],lastQuestOutcome:completed});
 }
 if(siteId==='L125'){
  const completed={quest:'Q037',event:'WE013',day:1,outcome:'Completed'};
  Object.assign(game.campaign,{currentQuest:completed.quest,activeEvent:completed.event,day:2,questStatus:{Q037:'Completed'},
   history:[completed],lastQuestOutcome:completed});
 }
 if(siteId==='L129'){
  const completed={quest:'Q046',event:'WE016',day:9,outcome:'Completed'};
  Object.assign(game.campaign,{currentQuest:completed.quest,activeEvent:completed.event,day:10,questStatus:{Q046:'Completed'},
   history:[completed],lastQuestOutcome:completed,c4SavedSites:['L129'],factionReputation3342:{spiritCourt:1}});
 }
 if(['Arcane Forge','Master Workbench'].includes(spec.tool)){
  const completed={quest:'Q025',event:'WE009',day:12,outcome:'Completed'};
  game.campaign.history=unearned?[]:[completed];
  game.campaign.lastQuestOutcome=completed;
  game.campaign.questStatus.Q025=unearned?'Available':'Completed';
 }
 if(!modern){
  delete game.campaign.masterworksDowntime1061;
  delete game.campaign.masterworksDowntimeAuthority1061;
 }
 game.campaign.serviceAccess={[siteId]:true,L094:true};
 const masteryProfession=spec.masteryProfession??spec.profession;
 game.campaign.professionMastery3280=mastery!=null?{[masteryProfession]:mastery}:spec.tier==='III'?{[masteryProfession]:4}:{};
 if(spec.defeat)game.campaign.defeatedEnemyNames=[spec.defeat];
 if(disabled)game.campaign.facilityChanges={[siteId]:{disabled:[spec.tool]}};
 game.gold=Math.max(game.gold,2*(spec.gold-spec.discount)+5);
 game.tiles={'0,0':{id:offsite?'L094':siteId,name:offsite?'Stonegate Pass':siteName,revealed:true,enemies:[]}};
 game.actions=1;
 Object.assign(game.lyra,{x:0,actions:1});
 const materials=spec.materials.map(([id,qty])=>id.startsWith('EQ')?{key:`equipment:${id}`,kind:'equipment',id,qty}:item(id,qty));
 game.inventory={Aldric:structuredClone(materials),Lyra:spec.soleMaterials?[]:structuredClone(materials.filter(row=>row.kind==='loot'))};
 if(spec.peerShortfall)game.inventory.Lyra.find(row=>row.id===spec.peerShortfall).qty--;
 game.lootDiscard=['LT015'];
 const refinement=spec.result.startsWith('LT');
 game.lootDeck=refinement?['LT039',spec.result,'LT015']:['LT039'];
 if(spec.id==='CR150'){
  game.campaign.dwarvenSteelStock1061=3;
  game.lootDiscard.push('LT100');
  game.inventory.Lyra.push(item('LT100',1));
 }
 game.equipmentDecks={Common:['EQ001'],Uncommon:['EQ089']};
 const rarity=spec.rarity||'Common';
 if(noStock){
  delete game.equipmentDecks[rarity];
 }else if(emptyStock){
  game.equipmentDecks[rarity]=[];
 }else if(!refinement){
  (game.equipmentDecks[rarity]??=[]).push(spec.result);
 }
 if(refinement)delete game.equipmentDecks.Uncommon;
 return game;
}

for(const spec of catalogueCrafting)for(const modern of ['CR003','CR127','CR048','CR049','CR051','CR080'].includes(spec.id)?[true,false]:[true])
test(`${spec.id} catalogue ordinary room craft pays its printed costs and finite stock once${modern?'':' with a tracked legacy pile'}`,
 {timeout:20000},async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-printed-recipe-room-')),players=[];
 let host;
 try{
  const game=catalogueCraftingFixture(spec,{modern}),port=await reservePort(),file=path.join(dir,room+'.json');
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  const aldric=await connect(port,'Aldric'),lyra=await connect(port,'Lyra');
  players.push(aldric,lyra);
  const recipe=legacy.recipe(spec.id),opening=(await lyra.state()).data.game;
  if(!modern){
   assert.equal(opening.campaign.masterworksDowntime1061,undefined);
   assert.equal(opening.campaign.masterworksDowntimeAuthority1061,undefined);
  }
  assert.deepEqual([recipe.profession,recipe.tier,recipe.tool,recipe.actions,recipe.gold,recipe.resultId,recipe.unlock],
   [spec.profession,spec.tier,spec.tool,spec.time??2,spec.gold,spec.result,spec.unlock]);
  assert.deepEqual(recipe.materials.map(({id,qty})=>[id,qty]),spec.materials);
  const token=legacy.token(opening);
  const command={id:`ordinary-craft-${spec.id}`,token,op:'CRAFT_RECIPE',type:'CraftRecipe',recipeId:spec.id,
   ...(spec.tool==='Arcane Forge'?{craftSite:'L089'}:{})};
  const withoutActivity=await aldric.command(command);
  assert.equal(withoutActivity.type,'DOWNTIME_COMMAND_REJECTED');
  assert.match(withoutActivity.data.reason,/Choose Craft/);
  for(const actor of [aldric,lyra]){
   const choice=await actor.command({id:actor===aldric?'choose-craft-aldric':'choose-craft-lyra',token,op:'ACTIVITY',type:'Craft'});
   assert.equal(choice.type,'DOWNTIME_COMMAND_ACK',choice.data.reason);
  }
  assert.match((await lyra.command({...command,hero:'Aldric'})).data.reason,/own connected Hero/);
  const before=(await lyra.state()).data.game;
  const price=spec.gold-spec.discount;
  const failedQuotes=[
   [trial=>{trial.campaign.downtime=false;},/Campaign Downtime/],
   [trial=>{trial.campaign.facilityChanges={[spec.site[0]]:{disabled:[spec.tool]}};},new RegExp(`Requires (?:a functioning )?${spec.tool}`)],
   [trial=>{trial.inventory.Aldric[0].qty--;},/Missing/],
   [trial=>{trial.gold=price-1;},/Gold/],
  ];
  if(spec.id==='CR149')failedQuotes.push([trial=>{trial.campaign.professionMastery3280.Blacksmithing=3;},/Blacksmithing Tier III/]);
  if(spec.peerShortfall)failedQuotes.push([trial=>{trial.equipmentDecks[spec.rarity]=[];},/available/]);
  if(spec.id==='CR026')failedQuotes.push([
   trial=>{trial.tiles['0,0']={id:'L094',name:'Stonegate Pass',revealed:true,enemies:[]};},/Requires Master Forge/]);
  const masteryProfession=spec.masteryProfession??spec.profession;
  if(spec.mastery)failedQuotes.push([trial=>{trial.campaign.professionMastery3280[masteryProfession]--;},
   new RegExp(`${masteryProfession} Tier ${spec.tier}`)]);
  if(['Arcane Forge','Master Workbench'].includes(spec.tool))failedQuotes.push([
   trial=>{trial.campaign.questStatus.Q025='Available';},new RegExp(`Requires (?:a functioning )?${spec.tool}`)]);
  if(spec.defeat)failedQuotes.push([trial=>{trial.campaign.defeatedEnemyNames=['Goblin Raider'];},new RegExp(spec.unlock)]);
  if(spec.equipmentSlot){
   const equipment=spec.materials.find(([id])=>id.startsWith('EQ'))[0];
   failedQuotes.push([trial=>{
    trial.inventory.Aldric=trial.inventory.Aldric.filter(row=>row.id!==equipment);
    trial.equipped.Aldric[spec.equipmentSlot]=equipment;
   },/Missing/]);
   failedQuotes.push([trial=>{trial.inventory.Aldric.find(row=>row.id===equipment).bound=true;},/Missing/]);
   failedQuotes.push([trial=>{
    const copy=trial.inventory.Aldric.find(row=>row.id===equipment);
    Object.assign(copy,{instanceId:`forge-input-${spec.id}`,attachment:{id:spec.equipmentSlot==='Shield'?'XR017':'CR183'}});
    assert.ok(require('../public/equipment-instances-1061.js').validCopy(copy));
   },/Missing/]);
   failedQuotes.push([trial=>{trial.equipmentDecks[spec.rarity]=[];},/available/]);
  }
  for(const [mutate,error] of failedQuotes){
   const trial=structuredClone(before);
   mutate(trial);
   const unchanged=structuredClone(trial);
   assert.match(legacy.craft(trial,'Aldric',spec.id).error,error);
   assert.deepEqual(trial,unchanged);
  }
  await fs.mkdir(file+'.tmp');
  try{
   assert.match((await aldric.command(command)).data.reason,/could not be saved/);
   assert.deepEqual((await lyra.state()).data.game,before);
  }finally{await fs.rmdir(file+'.tmp');}
  const accepted=await aldric.command(command);
  assert.equal(accepted.type,'DOWNTIME_COMMAND_ACK',accepted.data.reason);
  assert.equal(accepted.data.result.goldSpent,price);
  assert.equal(accepted.data.result.forgeDiscount??0,spec.discount);
  assert.deepEqual(accepted.data.result.materials.map(({id,qty})=>[id,qty]),spec.materials);
  const peer=await lyra.wait(0,packet=>packet.type==='STATE'&&packet.revision===accepted.revision);
  const empty=await lyra.command({...command,id:'second-hero-no-stock'});
  assert.equal(empty.type,'DOWNTIME_COMMAND_REJECTED');
  assert.match(empty.data.reason,spec.equipmentSlot||spec.peerShortfall||spec.soleMaterials?/Missing/:/already has the only printed|available/);
  assert.deepEqual((await lyra.state()).data.game,peer.data.game);
  for(const player of players)player.socket.terminate();
  await stopHost(host);
  host=await startHost(dir,port);
  const rejoined=await connect(port,'Aldric',aldric.token);
  players.push(rejoined);
  const retry=await rejoined.command(command);
  assert.equal(retry.data.duplicate,true);
  assert.deepEqual(retry.data.result,accepted.data.result);
  const availableKind=spec.result.startsWith('LT')?'loot':'equipment';
  const output={key:availableKind+':'+spec.result,kind:availableKind,id:spec.result,qty:1};
  for(const after of [peer.data.game,(await rejoined.state()).data.game,JSON.parse(await fs.readFile(file,'utf8')).state.game]){
   assert.equal(after.gold,before.gold-price);
   assert.equal(after.actions,before.actions);
   assert.equal(after.lyra.actions,before.lyra.actions);
   assert.deepEqual(after.equipped,before.equipped);
   assert.deepEqual(after.inventory.Aldric,[output]);
   assert.deepEqual(after.inventory.Lyra,before.inventory.Lyra);
   assert.deepEqual(after.lootDiscard,[...before.lootDiscard,...spec.materials.filter(([id])=>id.startsWith('LT')).flatMap(([id,qty])=>Array(qty).fill(id))]);
   assert.deepEqual(after.lootDeck,before.lootDeck.filter(id=>id!==spec.result));
   assert.deepEqual(after.equipmentDecks,Object.fromEntries(Object.entries(before.equipmentDecks)
    .map(([rarity,deck])=>[rarity,deck.filter(id=>id!==spec.result)])));
  }
 }finally{
  for(const player of players)player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir,{recursive:true,force:true});
 }
});

const deniedCatalogueCrafts=catalogueCrafting.slice(0,2).flatMap(spec=>[
 [spec,'legacy off-site',{modern:false,offsite:true},/Requires (Forge|Workbench)/],
 [spec,'legacy omitted Common pile',{modern:false,noStock:true},/Common Equipment Deck is unavailable/],
 [spec,'legacy empty Common pile',{modern:false,emptyStock:true},/requires an available card in the Common Equipment Deck/],
 [spec,'modern missing rarity stock',{noStock:true},/available/],
]);
const phoenixAsh=catalogueCrafting.find(spec=>spec.id==='CR080');
const dwarvenSteel=catalogueCrafting.find(spec=>spec.id==='CR150');
const steelBattleAxe=catalogueCrafting.find(spec=>spec.id==='CR011');
const ironPlate=catalogueCrafting.find(spec=>spec.id==='CR048');
const watchtowerLongbow=catalogueCrafting.find(spec=>spec.id==='CR018');
const longbow=catalogueCrafting.find(spec=>spec.id==='CR137');
const vampiricLongsword=catalogueCrafting.find(spec=>spec.id==='CR036');
for(const spec of catalogueCrafting.filter(spec=>['CR049','CR051'].includes(spec.id))){
 deniedCatalogueCrafts.push(
  [spec,'Tier I at an operating Workbench',{mastery:1},/Blacksmithing Tier II/],
  [spec,'Tier II at a disabled Workbench',{disabled:true},/Requires Workbench/],
  [spec,'Tier II away from a legacy Workbench',{modern:false,offsite:true},/Requires Workbench/],
  [spec,'an empty documented Workbench Equipment pile',{modern:false,emptyStock:true},/requires an available card/i],
 );
}
deniedCatalogueCrafts.push(
 [phoenixAsh,'away from the Arcane Alchemy Lab',{offsite:true},/Requires Arcane Alchemy Lab/],
 [phoenixAsh,'at a closed Eldergrove lab',{disabled:true},/Requires Arcane Alchemy Lab/],
 [ironPlate,'Tier I at an operating Forge',{mastery:1},/Blacksmithing Tier II/],
 [ironPlate,'Tier II at a disabled Forge',{disabled:true},/Requires Forge/],
 [ironPlate,'Tier II away from a legacy Forge',{modern:false,offsite:true},/Requires Forge/],
 [ironPlate,'an empty documented Equipment pile',{modern:false,emptyStock:true},/requires an available card/i],
 [longbow,'away from a current Bowyer Bench',{offsite:true},/Requires Bowyer Bench/],
 [longbow,'away from a legacy Bowyer Bench',{modern:false,offsite:true},/Requires Bowyer Bench/],
 [longbow,'an empty Common Equipment pile at an operating Bowyer Bench',{emptyStock:true},/available card in the Common Equipment Deck/],
 [steelBattleAxe,'Tier I at an operating Forge',{mastery:1},/Blacksmithing Tier II/],
 [steelBattleAxe,'Tier II away from a Forge',{offsite:true},/Requires Forge/],
 [steelBattleAxe,'Tier II at a disabled Forge',{disabled:true},/Requires Forge/],
 [steelBattleAxe,'legacy omitted Uncommon stock',{modern:false,noStock:true},/one available card/],
 [watchtowerLongbow,'legacy omitted Uncommon stock with completed Q003',{modern:false,noStock:true},/Uncommon Equipment Deck is unavailable/],
 [watchtowerLongbow,'completed Q003 away from a current Bowyer Bench',{offsite:true},/Requires Bowyer Bench/],
 [watchtowerLongbow,'completed Q003 away from a legacy Bowyer Bench',{modern:false,offsite:true},/Requires Bowyer Bench/],
 [vampiricLongsword,'Tier III at the earned Arcane Forge',{mastery:6},/Blacksmithing Tier IV/],
 [vampiricLongsword,'a disabled Arcane Forge after Q025',{disabled:true},/Requires Arcane Forge/],
 [vampiricLongsword,'High Forge without earning Q025',{unearned:true},/Requires Arcane Forge/],
 [vampiricLongsword,'legacy omitted Epic stock after Q025',{modern:false,noStock:true},/one available card/],
 [dwarvenSteel,'Blacksmithing Tier III at an operating Master Forge',{mastery:6},/Blacksmithing Tier IV/],
 [dwarvenSteel,'Blacksmithing Tier IV at a disabled Master Forge',{disabled:true},/Requires Master Forge/],
 [dwarvenSteel,'Blacksmithing Tier IV away from a Master Forge',{offsite:true},/Requires Master Forge/],
);
for(const [spec,label,conditions,error] of deniedCatalogueCrafts)test(`${spec.id} catalogue room refuses ${label} without spending`,{timeout:20000},async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-catalogue-craft-denied-'));
 let host,actor;
 try{
  const game=catalogueCraftingFixture(spec,conditions),file=path.join(dir,room+'.json'),port=await reservePort();
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  actor=await connect(port,'Aldric');
  const before=(await actor.state()).data.game,token=legacy.token(before);
  if(conditions.modern===false){
   assert.equal(before.campaign.masterworksDowntime1061,undefined);
   assert.equal(before.campaign.masterworksDowntimeAuthority1061,undefined);
  }
  const rarity=spec.rarity??'Common';
  if(conditions.noStock)assert.equal(Object.hasOwn(before.equipmentDecks,rarity),false);
  if(conditions.emptyStock)assert.deepEqual(before.equipmentDecks[rarity],[]);
  const choice=await actor.command({id:'choose-craft',token,op:'ACTIVITY',type:'Craft'});
  assert.equal(choice.type,'DOWNTIME_COMMAND_ACK',choice.data.reason);
  const chosen=await actor.state();
  const response=await actor.command({id:'ineligible-craft',token,op:'CRAFT_RECIPE',type:'CraftRecipe',recipeId:spec.id});
  assert.equal(response.type,'DOWNTIME_COMMAND_REJECTED',JSON.stringify(response.data.result));
  assert.match(response.data.reason,error);
  assert.deepEqual((await actor.state()).data.game,chosen.data.game);
  assert.deepEqual(JSON.parse(await fs.readFile(file,'utf8')).state.game,chosen.data.game);
 }finally{
  actor?.socket.terminate();
  await stopHost(host);
  await fs.rm(dir,{recursive:true,force:true});
 }
});

async function earnUnopenedStrongbox(port,file,players){
 const game=fixture(),world=require('../public/enemy-world-v1074.js');
 Object.assign(game.campaign,{currentQuest:'Q002',activeEvent:'WE001',day:5,downtime:false,history:[],
  lastQuestOutcome:null,questStatus:{Q002:'Available'},q002:{caravanRevealed:true,manifestClaimed:true,
   captainSpawned:true,captainDefeated:false,strongboxKeyClaimed:false,strongboxOpened:false,resolved:false,
   wagons:[{id:1,x:0,y:0,supply:2,rescued:true,destroyed:false},{id:2,x:1,y:0,supply:2,rescued:false,destroyed:false}]}});
 const captain={...world.C.get('E006'),enemyId:'E006',hp:1,conditions:[]};
 game.tiles={'0,0':{id:'L000',name:'Stonebrook',revealed:true,edges:{E:1},enemies:[]},
  '1,0':{id:'L047',name:'Merchant Caravan',revealed:true,edges:{W:1},enemies:[captain]}};
 game.hero.x=1;game.lyra.x=0;game.actions=3;
 game.roomAuthority3300={version:'3.36.21',round:game.round,phase:'Hero Phase',turnHero:'Aldric',
  started:{Aldric:true,Lyra:false},actions:{Aldric:3,Lyra:0},startSeqByHero:{Aldric:1,Lyra:0},
  passed:{Aldric:false,Lyra:false},activationSeq:1,seq:4};
 game.inventory={Aldric:[item('LT016',1),item('LT032',2),item('LT038',2)],Lyra:[item('LT032',2),item('LT038',2)]};
 game.partyQuestItems=['LT123'];
 game.lootDeck=['LT002',{id:'LT052',qty:2},'LT119'];
 await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
 const host=await startHost(path.dirname(file),port);
 try{
  const aldric=await connect(port,'Aldric'),lyra=await connect(port,'Lyra');players.push(aldric,lyra);
  const before=(await aldric.state()).data.game,enemyId=before.tiles['1,0'].enemies[0].roomEnemyId3301;
  assert.ok(enemyId);
  assert.deepEqual(before.partyQuestItems,['LT123']);
  const send=(id,op,fields)=>aldric.wait(aldric.send('MECHANICS_COMMAND',{id,op,hero:'Aldric',round:game.round,
   questEpoch33626:before.questTransitionAuthority33626.epoch,...fields}),packet=>packet.data?.id===id&&/^MECHANICS_COMMAND_(ACK|REJECTED)$/.test(packet.type));
  const hit=await send('earn-strongbox-key','DAMAGE_CONSUMABLE_1089',{itemKey:'loot:LT016',enemyId});
  assert.equal(hit.type,'MECHANICS_COMMAND_ACK',hit.data.reason);
  const earned=(await lyra.state()).data.game,receipt={enemyId,hero:'Aldric',round:game.round};
  assert.deepEqual(earned.campaign.q002.strongboxKeyReceipt1061,receipt);
  assert.deepEqual(earned.partyQuestItems,['LT123','LT119']);
  assert.deepEqual(earned.lootDeck,['LT002',{id:'LT052',qty:2}]);
  const escort=await send('final-strongbox-wagon','Q002_MOVE_WAGON_1080',{wagonId:'2',from:'1,0',to:'0,0'});
  assert.equal(escort.type,'MECHANICS_COMMAND_ACK',escort.data.reason);
  assert.equal(escort.data.result.cost,1);
  const victory=(await lyra.state()).data.game;
  assert.equal(victory.campaign.questStatus.Q002,'Completed');
  assert.equal(victory.campaign.downtime,true);
  assert.equal(victory.campaign.q002.strongboxOpened,false);
  assert.deepEqual(victory.campaign.q002.strongboxKeyReceipt1061,receipt);
  assert.deepEqual(victory.partyQuestItems,['LT119']);
  assert.deepEqual(victory.lootDeck,['LT002',{id:'LT052',qty:2},'LT123']);
  return victory;
 }finally{
  for(const player of players)player.socket.terminate();
  await stopHost(host);
 }
}

for(const [label,earnKey,hasEligibleLoot] of [
 ['settles the exact Strongbox key earned in authenticated Q002',true,true],
 ['settles the exact Strongbox key restored from an older Q002 save',false,true],
 ['retains the restored Strongbox key when no eligible Loot remains',false,false],
])test(`CR173 at Ironhaven ${label}`,{timeout:30000},async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-cr173-strongbox-room-')),players=[];
 let host;
 try{
  const port=await reservePort(),file=path.join(dir,room+'.json');
  const victory=earnKey?await earnUnopenedStrongbox(port,file,players):null;
  const game=fixture();
  const legacyVictory={quest:'Q002',event:'WE001',day:5,outcome:'Completed'};
  game.campaign.questStatus.Q002='Completed';
  game.campaign.history=[...(victory?.campaign.history??[legacyVictory]),...game.campaign.history];
  game.campaign.q002=structuredClone(victory?.campaign.q002??{strongboxKeyClaimed:true,strongboxOpened:false,resolved:true});
  if(victory)game.campaign.questRewardReceipts33622=structuredClone(victory.campaign.questRewardReceipts33622);
  else{
   delete game.campaign.masterworksDowntime1061;
   delete game.campaign.masterworksDowntimeAuthority1061;
  }
  game.campaign.professionMastery3280={Artificing:2};
  game.tiles={'0,0':{id:'L088',name:'Ironhaven',revealed:true,enemies:[]}};
  game.lyra.x=0;game.actions=1;game.lyra.actions=1;
  game.partyQuestItems=[...(victory?.partyQuestItems??[]),'LT118'];
  game.inventory=structuredClone(victory?.inventory??{Aldric:[item('LT032',2),item('LT038',2)],Lyra:[item('LT032',2),item('LT038',2)]});
  game.lootDiscard=[...(victory?.lootDiscard??[]),'LT015'];
  const linen={id:'LT052',qty:hasEligibleLoot?2:1,...(!hasEligibleLoot?{sealed:true}:{})};
  game.lootDeck=structuredClone(victory?.lootDeck??['LT002',linen,'LT123','LT119']);
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  const actor=await connect(port,'Aldric'),peer=await connect(port,'Lyra');players.push(actor,peer);
  const opening=(await peer.state()).data.game,token=legacy.token(opening);
  assert.equal(opening.partyQuestItems.filter(id=>id==='LT119').length,1);
  assert.deepEqual(opening.lootDeck,['LT002',linen,'LT123']);
  assert.deepEqual(opening.campaign.q002.strongboxKeyReceipt1061,victory?.campaign.q002.strongboxKeyReceipt1061);
  if(!victory)assert.equal(opening.campaign.masterworksDowntime1061,undefined);
  const recipe=legacy.recipe('CR173');
  assert.deepEqual([recipe.profession,recipe.tier,recipe.tool,recipe.actions,recipe.gold,recipe.resultId],
   ['Tinkering','II','Workbench',2,15,'Q002']);
  assert.deepEqual(recipe.materials.map(({id,qty})=>[id,qty]),[['LT119',1],['LT032',1],['LT038',1]]);
  for(const [hero,player] of [['Aldric',actor],['Lyra',peer]]){
   const picked=await player.command({id:'strongbox-craft-activity-'+hero,op:'ACTIVITY',token,type:'Craft'});
   assert.equal(picked.type,'DOWNTIME_COMMAND_ACK',picked.data.reason);
  }
  const before=(await peer.state()).data.game;
  const command={id:'repair-strongbox',op:'CRAFT_RECIPE',type:'CraftRecipe',recipeId:'CR173',token};
  assert.match((await peer.command({...command,hero:'Aldric'})).data.reason,/own connected Hero/);
  for(const [mutate,reason] of [
   [trial=>{trial.campaign.questStatus.Q002='Available'},/Complete Q002/],
   [trial=>{trial.campaign.q002.strongboxKeyClaimed=false},/Key is required/],
   [trial=>{trial.campaign.facilityChanges={L088:{disabled:['Workbench']}}},/Requires Workbench/],
   [trial=>{trial.campaign.professionMastery3280.Artificing=1},/Tier II/],
  ]){
   const trial=structuredClone(before);mutate(trial);
   const untouched=structuredClone(trial);
   assert.match(legacy.craft(trial,'Aldric','CR173').error,reason);
   assert.deepEqual(trial,untouched);
  }
  if(!hasEligibleLoot){
   const denied=await actor.command(command);
   assert.equal(denied.type,'DOWNTIME_COMMAND_REJECTED');
   assert.match(denied.data.reason,/No eligible Merchant or Caravan Loot/);
   assert.deepEqual((await peer.state()).data.game,before);
   assert.deepEqual(JSON.parse(await fs.readFile(file,'utf8')).state.game,before);
   return;
  }
  await fs.mkdir(file+'.tmp');
  try{
   assert.match((await actor.command(command)).data.reason,/could not be saved/);
   assert.deepEqual((await peer.state()).data.game,before);
  }finally{await fs.rmdir(file+'.tmp');}
  const repaired=await actor.command(command);
  assert.equal(repaired.type,'DOWNTIME_COMMAND_ACK',repaired.data.reason);
  assert.equal(repaired.data.result.goldSpent,15);
  assert.equal(repaired.data.result.strongboxLootId,'LT052');
  assert.match((await peer.command({...command,id:'second-strongbox-claim'})).data.reason,/already open/);
  const check=after=>{
   assert.equal(after.gold,before.gold-15);
   assert.equal(after.actions,before.actions);
   assert.equal(after.lyra.actions,before.lyra.actions);
   assert.deepEqual(after.partyQuestItems,['LT118']);
   assert.deepEqual(after.lootDeck,['LT002',{id:'LT052',qty:1},'LT123','LT119']);
   assert.deepEqual(after.lootDiscard,[...before.lootDiscard,'LT032','LT038']);
   const untouched=before.inventory.Aldric.filter(row=>!['LT032','LT038'].includes(row.id));
   assert.deepEqual(after.inventory.Aldric,[item('LT032',1),item('LT038',1),...untouched,item('LT052',1)]);
   assert.deepEqual(after.inventory.Lyra,before.inventory.Lyra);
   assert.deepEqual(after.campaign.q002,{...before.campaign.q002,strongboxOpened:true,strongboxRepaired1061:true});
  };
  check((await peer.state()).data.game);
  check(JSON.parse(await fs.readFile(file,'utf8')).state.game);
  for(const player of players)player.socket.terminate();
  await stopHost(host);host=await startHost(dir,port);
  const rejoined=await connect(port,'Aldric',actor.token);players.push(rejoined);
  const duplicate=await rejoined.command(command);
  assert.equal(duplicate.data.duplicate,true);
  assert.deepEqual(duplicate.data.result,repaired.data.result);
  check((await rejoined.state()).data.game);
 }finally{
  for(const player of players)player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir,{recursive:true,force:true});
 }
});

for(const {id,metal,alternate,name} of [
 {id:'CR138',metal:'LT031',alternate:'CR201',name:'Iron'},
 {id:'CR201',metal:'LT033',alternate:'CR138',name:'Tin'},
]) test(`${id} room Forge craft spends Copper and ${name} once and rolls back a failed save`, {timeout: 20000}, async () => {
 const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'asc-caltrops-forge-room-'));
 const players = [];
 let host;
 try {
  const port = await reservePort(), game = fixture(), file = path.join(dir, `${room}.json`);
  delete game.campaign.masterworksDowntime1061;
  delete game.campaign.masterworksDowntimeAuthority1061;
  game.inventory = {
   Aldric: [item('LT032', 2), item('LT033', 2), item('LT031', 1), item('LT021', 1)],
   Lyra: [item('LT032', 1), item('LT033', 1), item('LT031', 1)],
  };
  game.lootDeck = ['LT021', 'LT042'];
  game.lootDiscard = ['LT015'];
  assert.equal(legacy.act(game, 'Aldric', 'Craft').error, undefined);
  assert.equal(legacy.act(game, 'Lyra', 'Craft').error, undefined);
  await fs.writeFile(file, JSON.stringify({state: {game, adventureStarted32723: true}}));
  host = await startHost(dir, port);
  const aldric = await connect(port, 'Aldric'), lyra = await connect(port, 'Lyra');
  players.push(aldric, lyra);
  const initial = await lyra.state();
  const recipe=legacy.recipe(id);
  assert.deepEqual([recipe.tool,recipe.tier,recipe.actions,recipe.gold,recipe.resultId],['Forge','I',1,5,'LT021']);
  assert.deepEqual(recipe.materials.map(({id,qty})=>[id,qty]),[['LT032',1],[metal,1]]);
  const command = {id: 'craft-stocked-caltrops', op: 'CRAFT_RECIPE', type: 'CraftRecipe', token: legacy.token(initial.data.game), recipeId: id};

  const offSite = await lyra.command({...command, id: 'forge-offsite'});
  assert.equal(offSite.type, 'DOWNTIME_COMMAND_REJECTED');
  assert.match(offSite.data.reason, /Requires Forge/);
  assert.match((await lyra.command({...command, hero: 'Aldric'})).data.reason, /own connected Hero/);

  await fs.mkdir(file + '.tmp');
  const refused = await aldric.command(command);
  assert.equal(refused.type, 'DOWNTIME_COMMAND_REJECTED');
  assert.match(refused.data.reason, /could not be saved/);
  const rolledBack = await lyra.state();
  assert.equal(rolledBack.revision, initial.revision);
  for (const field of ['inventory', 'gold', 'lootDeck', 'lootDiscard', 'downtimeAuthority33622']) {
   assert.deepEqual(rolledBack.data.game[field], initial.data.game[field], field);
  }
  await fs.rmdir(file + '.tmp');

  const accepted = await aldric.command(command);
  assert.equal(accepted.type, 'DOWNTIME_COMMAND_ACK', accepted.data.reason);
  assert.equal(accepted.data.result.recipeId, id);
  assert.equal(accepted.data.result.goldSpent, 5);
  assert.deepEqual(accepted.data.result.materials.map(({id, qty}) => ({id, qty})), [{id: 'LT032', qty: 1}, {id: metal, qty: 1}]);
  assert.equal((await aldric.command(command)).data.duplicate, true);
  const after=(await lyra.state()).data.game;
  const other=await aldric.command({...command,id:'alternate-with-empty-output-stock',recipeId:alternate});
  assert.equal(other.type,'DOWNTIME_COMMAND_REJECTED');
  assert.match(other.data.reason,/available card in the Loot Deck/);
  assert.deepEqual((await lyra.state()).data.game,after);

  for (const player of players) player.socket.terminate();
  await stopHost(host);
  host = await startHost(dir, port);
  const rejoined = await connect(port, 'Aldric', aldric.token);
  players.push(rejoined);
  assert.equal((await rejoined.command(command)).data.duplicate, true);
  const restored = await rejoined.state(), saved = JSON.parse(await fs.readFile(file, 'utf8')).state;
  for (const state of [restored.data, saved]) {
   assert.equal(state.game.gold, initial.data.game.gold - 5);
   assert.equal(state.game.actions, initial.data.game.actions);
   assert.deepEqual(state.game.lootDeck, ['LT042']);
   assert.deepEqual(state.game.lootDiscard, ['LT015', 'LT032', metal]);
   const leftover=metal==='LT031'?[item('LT033',2)]:[item('LT033',1),item('LT031',1)];
   assert.deepEqual(state.game.inventory.Aldric, [item('LT032', 1), ...leftover, item('LT021', 2)]);
   assert.deepEqual(state.game.inventory.Lyra, initial.data.game.inventory.Lyra);
   assert.equal(state.game.downtimeAuthority33622.commands[command.id].result.recipeId, id);
  }
 } finally {
  for (const player of players) player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir, {recursive: true, force: true});
 }
});

for(const spec of [
 {id:'CR057',name:'Runed Battlerobes',result:'EQ096',rarity:'Rare',tier:'III',mastery:4,time:5,price:85,sentinel:'EQ103',
  materials:[['LT106',3],['LT069',2],['LT061',1]]},
 {id:'CR095',name:'Cloak of Vanishing',result:'EQ108',rarity:'Epic',tier:'IV',mastery:7,time:6,price:160,sentinel:'EQ025',salvageMaterial:'LT054',
  materials:[['LT106',3],['LT054',2],['LT104',1],['LT067',1]]},
])test(`${spec.id} a physically present Hero crafts at the saved, friendly Spirit Court and preserves the exact result`, {timeout:20000},async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-spirit-court-loom-room-'));
 const players=[];
 let host;
 try{
  const port=await reservePort(),game=fixture(),file=path.join(dir,`${room}.json`);
  const victory={quest:'Q046',event:'WE016',day:12,outcome:'Completed'};
  Object.assign(game.campaign,{...materialStockVersions,currentQuest:'Q046',activeEvent:'WE016',questStatus:{Q044:'Completed',Q046:'Completed'},
   history:[victory],lastQuestOutcome:victory,factionReputation3342:{spiritCourt:1},
   c4SavedSites:['L127','L128','L129'],professionMastery3280:{Blacksmithing:spec.mastery}});
  game.tiles={'0,0':{id:'L125',name:'Eldergrove',revealed:true,enemies:[]},
   '1,0':{id:'L129',name:'Spirit Court',revealed:true,visited:true,enemies:[]}};
  game.hero.x=1;
  game.lyra.x=0;
  game.gold=300;
  game.inventory={Aldric:spec.materials.map(([id,qty])=>item(id,qty)),Lyra:[]};
  game.equipmentDecks={[spec.rarity]:[spec.result,spec.sentinel]};
  game.lootDiscard=[];
  const recipe=legacy.recipe(spec.id);
  assert.deepEqual([recipe.profession,recipe.tier,recipe.tool,recipe.actions,recipe.gold,recipe.resultId],
   ['Tailoring',spec.tier,"Enchanter's Loom",spec.time,spec.price,spec.result]);
  assert.deepEqual(recipe.materials.map(({id,qty})=>[id,qty]),spec.materials);
  assert.equal(legacy.act(game,'Aldric','Craft').error,undefined);
  assert.equal(legacy.act(game,'Lyra','Craft').error,undefined);
  for(const [mutate,reason] of [
   [trial=>{trial.campaign.professionMastery3280.Blacksmithing=spec.mastery-1;},new RegExp(`Blacksmithing Tier ${spec.tier}`)],
   [trial=>{trial.campaign.factionReputation3342.spiritCourt=0;},/friendly Spirit Court/],
   [trial=>{trial.campaign.facilityChanges={L129:{disabled:["Enchanter's Loom"]}};},/friendly Spirit Court/],
   [trial=>{trial.equipmentDecks[spec.rarity]=[spec.sentinel];},/available/],
  ]){
   const trial=structuredClone(game);mutate(trial);const before=structuredClone(trial);
   assert.match(legacy.craft(trial,'Aldric',spec.id).error,reason);
   assert.deepEqual(trial,before);
  }
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  const aldric=await connect(port,'Aldric'),lyra=await connect(port,'Lyra');
  players.push(aldric,lyra);
  const initial=await aldric.state();
  const command={id:'spirit-court-craft',op:'CRAFT_RECIPE',type:'CraftRecipe',token:legacy.token(initial.data.game),recipeId:spec.id};
  const wrongSite=await lyra.command({...command,id:'spirit-court-away'});
  assert.equal(wrongSite.type,'DOWNTIME_COMMAND_REJECTED');
  assert.match(wrongSite.data.reason,/friendly Spirit Court/);
  await fs.mkdir(file+'.tmp');
  try{
   const refused=await aldric.command(command);
   assert.equal(refused.type,'DOWNTIME_COMMAND_REJECTED');
   assert.match(refused.data.reason,/could not be saved/);
   const rolledBack=(await aldric.state()).data.game;
   for(const field of ['gold','inventory','equipmentDecks','lootDiscard','actions'])assert.deepEqual(rolledBack[field],initial.data.game[field],field);
  }finally{await fs.rmdir(file+'.tmp');}
  const accepted=await aldric.command(command);
  assert.equal(accepted.type,'DOWNTIME_COMMAND_ACK',accepted.data.reason);
  assert.equal(accepted.data.result.goldSpent,spec.price);
  assert.equal(accepted.data.result.resultName,spec.name);
  assert.deepEqual(accepted.data.result.materials.map(({id,qty})=>[id,qty]),spec.materials);
  const assertPayment=game=>{
   assert.equal(game.gold,300-spec.price);
   assert.equal(game.actions,initial.data.game.actions);
   assert.deepEqual(game.inventory.Aldric,[{key:`equipment:${spec.result}`,kind:'equipment',id:spec.result,qty:1}]);
   assert.deepEqual(game.inventory.Lyra,initial.data.game.inventory.Lyra);
   assert.deepEqual(game.equipmentDecks[spec.rarity],[spec.sentinel]);
   assert.deepEqual(game.lootDiscard,spec.materials.flatMap(([id,qty])=>Array(qty).fill(id)));
  };
  assertPayment((await lyra.state()).data.game);
  for(const client of players)client.socket.terminate();
  await stopHost(host);
  host=await startHost(dir,port);
  const restored=await connect(port,'Aldric',aldric.token);
  players.push(restored);
  assert.equal((await restored.command(command)).data.duplicate,true);
  assertPayment((await restored.state()).data.game);
  assertPayment(JSON.parse(await fs.readFile(file,'utf8')).state.game);
  if(spec.salvageMaterial){
   const crafted=(await restored.state()).data.game,resourceSequence=crafted.resourceAuthority3310.seq;
   assert.equal(crafted.lootDeck.filter(id=>id===spec.salvageMaterial).length,0);
   assert.equal(crafted.lootDiscard.filter(id=>id===spec.salvageMaterial).length,2);
   const current=salvage.availability(crafted,'Aldric',{resourceSequence});
   assert.match(current.unavailable.find(row=>row.itemId===spec.result).reason,/available Loot supply/);
   const withAvailableStock=structuredClone(crafted);
   withAvailableStock.lootDiscard.splice(withAvailableStock.lootDiscard.indexOf(spec.salvageMaterial),1);
   withAvailableStock.lootDeck.push(spec.salvageMaterial);
   const option=salvage.options(withAvailableStock,'Aldric',{resourceSequence}).find(row=>row.itemId===spec.result);
   assert.deepEqual([option.materialId,option.quantity],[spec.salvageMaterial,1]);
   const refused=await restored.command({id:'salvage-after-cr095-spent-all-silk',token:prep.token(crafted),type:'DT09',itemRef:option.itemRef});
   assert.equal(refused.type,'DOWNTIME_COMMAND_REJECTED');
   assert.match(refused.data.reason,/unavailable|Loot supply/);
   assertPayment((await restored.state()).data.game);
  }
  t.diagnostic(JSON.stringify({recipe:spec.id,service:'L129',time:spec.time,price:spec.price,stock:spec.result,
   materials:spec.materials,offsiteRejected:true,rollback:true,restarted:true}));
 }finally{
  for(const player of players)player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir,{recursive:true,force:true});
 }
});

for(const downtime of [true,false])test(`LT073 authorized Stonebrook Quest Board takes one physical Scrap at a time ${downtime?'during Downtime':'on the active Hero turn'}`,{timeout:20000},async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-quest-board-banner-')),players=[];
 let host;
 try{
  const port=await reservePort(),game=fixture(),file=path.join(dir,room+'.json');
  const outcome={quest:'Q004',event:'WE002',day:4,outcome:'Completed'};
  Object.assign(game.campaign,{currentQuest:'Q004',activeEvent:'WE002',day:5,downtime,questStatus:{Q004:downtime?'Completed':'Available'},
   serviceAccess:{L000:true},lastQuestOutcome:downtime?outcome:null,history:downtime?[outcome]:[],factionReputation3342:{stonebrook:2}});
  delete game.campaign.masterworksDowntime1061;
  delete game.campaign.masterworksDowntimeAuthority1061;
  game.tiles['0,0']={id:'L000',name:'Stonebrook',revealed:true,visited:true,enemies:[]};
  game.lyra.x=0;game.reputation=4;game.actions=2;game.lyra.actions=2;
  game.inventory={Aldric:[item('LT073',2),item('LT031',1)],Lyra:[item('LT073',1)]};
  game.lootDeck=['LT041'];game.lootDiscard=['LT015'];
  if(!downtime)game.roomAuthority3300={version:'3.36.21',round:4,phase:'Hero Phase',turnHero:'Aldric',
   started:{Aldric:true,Lyra:false},actions:{Aldric:2,Lyra:2},startSeqByHero:{Aldric:1,Lyra:0},
   passed:{Aldric:false,Lyra:false},activationSeq:1,seq:4};
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  const aldric=await connect(port,'Aldric'),lyra=await connect(port,'Lyra');players.push(aldric,lyra);
  const read=async()=>(await lyra.state()).data.game;
  const initial=await read(),quote=g=>prep.questBoardBannerOffer(g,'Aldric',{turnHero:'Aldric'});
  const first={id:'quest-board-first',op:prep.bannerTurnInOp,type:prep.bannerTurnInType,token:quote(initial).token};
  const snapshot=g=>({reputation:g.reputation,inventory:g.inventory,stock:g.lootDeck,discard:g.lootDiscard,gold:g.gold,
   actions:[g.actions,g.lyra.actions],factions:g.campaign.factionReputation3342,prep:g.campaign[prep.preparationKey],activities:g.campaign.downtimeActivities3252});
  assert.match((await lyra.command({...first,hero:'Aldric'})).data.reason,/own connected Hero/);
  assert.match((await lyra.command({...first,id:'quest-board-wrong-owner'})).data.reason,downtime?/offer changed/:/open Stonebrook Quest Board/);
  await fs.mkdir(file+'.tmp');
  try{
   assert.match((await aldric.command(first)).data.reason,/could not be saved/);
   assert.deepEqual(snapshot(await read()),snapshot(initial));
  }finally{await fs.rmdir(file+'.tmp');}
  const accepted=await aldric.command(first);
  assert.equal(accepted.type,'DOWNTIME_COMMAND_ACK',accepted.data.reason);
  assert.deepEqual(accepted.data.result,{itemId:'LT073',quantity:1,reputationGain:1,reputation:5});
  assert.equal((await aldric.command(first)).data.duplicate,true);
  const once=await read();
  assert.deepEqual(snapshot(once),{...snapshot(initial),reputation:5,inventory:{Aldric:[item('LT073',1),item('LT031',1)],Lyra:[item('LT073',1)]},
   discard:['LT015','LT073']});
  assert.match((await aldric.command({...first,id:'quest-board-stale'})).data.reason,/offer changed/);
  const fresh={...first,id:'quest-board-second',token:quote(once).token};
  const repeated=await aldric.command(fresh);
  assert.equal(repeated.type,'DOWNTIME_COMMAND_ACK',repeated.data.reason);
  const capped=await read();
  const blocked=downtime?await lyra.command({...fresh,id:'quest-board-capped'}):await aldric.command({...fresh,id:'quest-board-capped'});
  assert.match(blocked.data.reason,/limit/);
  const persisted={...snapshot(once),reputation:6,inventory:{Aldric:[item('LT031',1)],Lyra:[item('LT073',1)]},discard:['LT015','LT073','LT073']};
  assert.deepEqual(snapshot(capped),persisted);
  assert.deepEqual(snapshot(JSON.parse(await fs.readFile(file,'utf8')).state.game),persisted);
  for(const player of players)player.socket.terminate();
  await stopHost(host);host=await startHost(dir,port);
  const resumed=await connect(port,'Aldric',aldric.token);players.push(resumed);
  assert.equal((await resumed.command(first)).data.duplicate,true);
  assert.deepEqual(snapshot((await resumed.state()).data.game),persisted);
 }finally{
  for(const player of players)player.socket.terminate();
  await stopHost(host);await fs.rm(dir,{recursive:true,force:true});
 }
});

test('LT114 authentic paid Q002 escort unlocks one physical Stonebrook hand-in with rollback and restart',{timeout:20000},async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-merchant-ledger-')),players=[];
 let host;
 try{
  const port=await reservePort(),game=fixture(),file=path.join(dir,room+'.json');
  Object.assign(game.campaign,{instanceId32537:'ledger-q002',currentQuest:'Q002',activeEvent:'WE001',day:2,downtime:false,
   questStatus:{Q002:'Available'},history:[],lastQuestOutcome:null,serviceAccess:{L000:true},factionReputation3342:{stonebrook:2},
   q002:{caravanRevealed:true,caravanSetup1067:true,reinforcementCount:0,resolved:false,
    wagons:[1,2].map(id=>({id,x:1,y:0,supply:3,rescued:false,destroyed:false}))}});
  delete game.campaign.masterworksDowntime1061;
  delete game.campaign.masterworksDowntimeAuthority1061;
  game.tiles={'0,0':{id:'L000',name:'Stonebrook',revealed:true,visited:true,edges:{E:true},enemies:[]},
   '1,0':{id:'L047',name:'Merchant Caravan',revealed:true,visited:true,edges:{W:true},enemies:[]}};
  game.hero.x=1;game.lyra.x=0;game.reputation=4;game.actions=2;game.lyra.actions=2;
  game.inventory={Aldric:[],Lyra:[item('LT114',1),item('LT073',1)]};
  game.lootDeck=['LT041'];game.lootDiscard=['LT015'];
  game.roomAuthority3300={version:'3.36.21',round:4,phase:'Hero Phase',turnHero:'Aldric',
   started:{Aldric:true,Lyra:false},actions:{Aldric:2,Lyra:2},startSeqByHero:{Aldric:1,Lyra:0},
   passed:{Aldric:false,Lyra:false},activationSeq:1,seq:4};
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  const aldric=await connect(port,'Aldric'),lyra=await connect(port,'Lyra');players.push(aldric,lyra);
  const read=async()=>(await lyra.state()).data.game;
  const first={id:'quest-board-ledger',op:prep.bannerTurnInOp,type:prep.ledgerTurnInType};
  assert.equal(prep.questBoardOffer(await read(),'Lyra',prep.ledgerTurnInType,{hosted:true,turnHero:'Lyra'}).error,
   'Escort the Merchant Caravan successfully in Q002 first.');
  for(const wagonId of [1,2]){
   const id=`escort-${wagonId}`;
   const at=aldric.send('MECHANICS_COMMAND',{id,hero:'Aldric',round:4,op:'Q002_MOVE_WAGON_1080',wagonId,from:'1,0',to:'0,0',questEpoch33626:epoch});
   const reply=await aldric.wait(at,packet=>/^MECHANICS_COMMAND_(ACK|REJECTED)$/.test(packet.type)&&packet.data.id===id);
   assert.equal(reply.type,'MECHANICS_COMMAND_ACK',reply.data.reason);
   assert.equal(reply.data.result.cost,1);
   assert.equal(reply.data.result.victory,wagonId===2);
  }
  const claim=lyra.send('TURN_COMMAND',{id:'lyra-claim-ledger',hero:'Lyra',round:4,op:'CLAIM_TURN',questEpoch33626:epoch});
  const claimed=await lyra.wait(claim,packet=>/^TURN_COMMAND_(ACK|REJECTED)$/.test(packet.type)&&packet.data.id==='lyra-claim-ledger');
  assert.equal(claimed.type,'TURN_COMMAND_ACK',claimed.data.reason);
  const rescued=await read(),quote=type=>prep.questBoardOffer(rescued,'Lyra',type,{hosted:true,turnHero:'Lyra'});
  assert.equal(rescued.campaign.questStatus.Q002,'Completed');
  assert.equal(Object.values(rescued.campaign.questRewardReceipts33622).find(row=>row.quest==='Q002').instance,'ledger-q002');
  assert.deepEqual(rescued.campaign.q002.wagons.map(row=>[row.rescued,row.supply]),[[true,3],[true,3]]);
  const command={...first,token:quote(prep.ledgerTurnInType).token};
  assert.ok(command.token);
  assert.match((await aldric.command({...command,hero:'Lyra'})).data.reason,/own connected Hero/);
  assert.match((await lyra.command({...command,token:quote(prep.bannerTurnInType).token})).data.reason,/offer changed/);
  const snapshot=g=>({reputation:g.reputation,inventory:g.inventory,stock:g.lootDeck,discard:g.lootDiscard,
   gold:g.gold,actions:[g.actions,g.lyra.actions],factions:g.campaign.factionReputation3342});
  await fs.mkdir(file+'.tmp');
  try{
   const failed=await lyra.command(command);
   assert.equal(failed.type,'DOWNTIME_COMMAND_REJECTED');
   assert.match(failed.data.reason,/could not be saved/);
   assert.deepEqual(snapshot(await read()),snapshot(rescued));
  }finally{await fs.rmdir(file+'.tmp')}
  const accepted=await lyra.command(command);
  assert.equal(accepted.type,'DOWNTIME_COMMAND_ACK',accepted.data.reason);
  assert.deepEqual(accepted.data.result,{itemId:'LT114',quantity:1,reputationGain:1,reputation:5});
  assert.equal((await lyra.command(command)).data.duplicate,true);
  assert.match((await lyra.command({...command,id:'ledger-second-copy'})).data.reason,/no Merchant Ledger/);
  const expected={...snapshot(rescued),reputation:5,inventory:{Aldric:[],Lyra:[item('LT073',1)]},discard:['LT015','LT114']};
  assert.deepEqual(snapshot(await read()),expected);
  assert.deepEqual(snapshot(JSON.parse(await fs.readFile(file,'utf8')).state.game),expected);
  for(const player of players)player.socket.terminate();
  await stopHost(host);host=await startHost(dir,port);
  const resumed=await connect(port,'Lyra',lyra.token);players.push(resumed);
  assert.equal((await resumed.command(command)).data.duplicate,true);
  assert.deepEqual(snapshot((await resumed.state()).data.game),expected);
  t.diagnostic(JSON.stringify({quest:'Q002',paidWagons:2,board:'L000',held:'LT114',reputation:[4,5],
   wrongOwnerRejected:true,wrongItemQuoteRejected:true,rollback:true,rejoin:true}));
 }finally{
  for(const player of players)player.socket.terminate();
  await stopHost(host);await fs.rm(dir,{recursive:true,force:true});
 }
});

test('CR175 preserves the authorized Stonebrook record through compatibility sync and restart', {timeout: 20000}, async () => {
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-stonebrook-victory-banner-room-'));
 const players=[];
 let host;
 try{
  const port=await reservePort(),game=fixture(),file=path.join(dir,`${room}.json`);
  const victory={quest:'Q004',event:'WE002',day:12,outcome:'Completed'};
  Object.assign(game.campaign,{currentQuest:'Q004',activeEvent:'WE002',questStatus:{Q001:'Completed',Q004:'Completed'},
   history:[victory],lastQuestOutcome:victory,professionMastery3280:{Blacksmithing:4}});
  game.tiles={'0,0':{id:'L000',name:'Stonebrook',revealed:true,enemies:[]},
   '1,0':{id:'L010',name:'Goblin Encampment',revealed:true,visited:true,enemies:[]}};
  game.gold=100;
  game.inventory={Aldric:[item('LT073',3),item('LT106',1),item('LT069',1)],Lyra:[]};
  game.lootDiscard=[];
  assert.equal(legacy.act(game,'Aldric','Craft').error,undefined);
  assert.equal(legacy.act(game,'Lyra','Craft').error,undefined);
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  const aldric=await connect(port,'Aldric'),lyra=await connect(port,'Lyra');
  players.push(aldric,lyra);
  const initial=await aldric.state();
  const printed=legacy.recipe('CR175'),inputs=[['LT073',3],['LT106',1],['LT069',1]];
  assert.deepEqual([printed.profession,printed.tier,printed.tool,printed.actions,printed.gold,printed.resultId,printed.unlock],
   ['Tailoring','III','Stonebrook',4,35,'Campaign','Complete Q001']);
  assert.deepEqual(printed.materials.map(({id,qty})=>[id,qty]),inputs);
  for(const [alter,error] of [
   [trial=>{trial.campaign.questStatus.Q001='Available';},/Complete Q001/],
   [trial=>{trial.campaign.professionMastery3280.Blacksmithing=3;},/Blacksmithing Tier III/],
   [trial=>{trial.inventory.Aldric.find(row=>row.id==='LT073').qty=2;},/Missing Goblin Banner Scrap/],
  ]){
   const trial=structuredClone(initial.data.game);alter(trial);const unchanged=structuredClone(trial);
   assert.match(legacy.craft(trial,'Aldric','CR175').error,error);
   assert.deepEqual(trial,unchanged);
  }
  const command={id:'craft-stonebrook-victory-banner',op:'CRAFT_RECIPE',type:'CraftRecipe',token:legacy.token(initial.data.game),recipeId:'CR175'};
  const refused=await lyra.command({...command,id:'not-at-stonebrook'});
  assert.equal(refused.type,'DOWNTIME_COMMAND_REJECTED');
  assert.match(refused.data.reason,/Travel to Stonebrook/);
  await fs.mkdir(file+'.tmp');
  try {
   assert.match((await aldric.command(command)).data.reason,/could not be saved/);
   assert.deepEqual((await lyra.state()).data.game,initial.data.game);
  } finally {await fs.rmdir(file+'.tmp');}
  const accepted=await aldric.command(command);
  assert.equal(accepted.type,'DOWNTIME_COMMAND_ACK',accepted.data.reason);
  assert.equal(accepted.data.result.goldSpent,35);
  assert.deepEqual(accepted.data.result.materials.map(({id,qty})=>[id,qty]),inputs);
  assert.match((await aldric.command({...command,id:'cr175-spent-scraps'})).data.reason,/Missing Goblin Banner Scrap/);
  const canon=await lyra.state(),before=canon.data.game;
  assert.equal(before.gold,65);
  assert.equal(before.actions,initial.data.game.actions);
  assert.equal(before.reputation,initial.data.game.reputation);
  assert.deepEqual(before.inventory.Aldric,[]);
  assert.deepEqual(before.lootDiscard,['LT073','LT073','LT073','LT106','LT069']);
  assert.equal(before.craftedSpecials[0].name,'Stonebrook Victory Banner');
  assert.equal(before.craftedSpecials[0].owner,'Aldric');

  const stale=structuredClone(canon.data);
  stale.game.craftedSpecials=[];
  const sync=await lyra.wait(lyra.send('GAME_PATCH_3322',{baseRevision:canon.revision,questEpoch33626:epoch,state:stale}),
   packet=>['STATE','GAME_PATCH_REJECTED_3322'].includes(packet.type));
  assert.equal(sync.type,'STATE',sync.data.reason);
  assert.deepEqual((await lyra.state()).data.game.craftedSpecials,before.craftedSpecials);
  for(const player of players)player.socket.terminate();
  await stopHost(host);
  host=await startHost(dir,port);
  const restored=await connect(port,'Aldric',aldric.token);
  players.push(restored);
  const replay=await restored.command(command);
  assert.equal(replay.data.duplicate,true);
  assert.deepEqual(replay.data.result,accepted.data.result);
  for(const saved of [(await restored.state()).data.game,JSON.parse(await fs.readFile(file,'utf8')).state.game])
   for(const field of ['gold','actions','reputation','inventory','lootDeck','lootDiscard','craftedSpecials'])assert.deepEqual(saved[field],before[field]);
 }finally{
  for(const player of players)player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir,{recursive:true,force:true});
 }
});

test('CR196 room pays the three physical materials and saves one Cataloged Dragonlord Hoard', {timeout: 20000}, async () => {
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-hoard-catalog-room-')),players=[];
 let host;
 try{
  const port=await reservePort(),game=silverIngotFixture(),file=path.join(dir,room+'.json');
  const ingredients=['LT153','LT114','LT069'];
  game.campaign.professionMastery3280={Artificing:7};
  game.inventory.Aldric=ingredients.map(id=>item(id,1));
  game.actions=2;
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  const owner=await connect(port,'Aldric'),peer=await connect(port,'Lyra');players.push(owner,peer);
  const before=(await owner.state()).data.game;
  const command={id:'catalog-hoard',op:'CRAFT_RECIPE',type:'CraftRecipe',token:legacy.token(before),recipeId:'CR196'};
  await fs.mkdir(file+'.tmp');
  try{
   const rejected=await owner.command(command);
   assert.match(rejected.data.reason,/could not be saved/);
   assert.deepEqual((await peer.state()).data.game,before);
  }finally{await fs.rmdir(file+'.tmp');}
  const accepted=await owner.command(command);
  assert.equal(accepted.type,'DOWNTIME_COMMAND_ACK',accepted.data.reason);
  assert.equal(accepted.data.result.goldSpent,0);
  assert.deepEqual(accepted.data.result.materials.map(({id,qty})=>[id,qty]),ingredients.map(id=>[id,1]));
  const verify=state=>{
   assert.equal(state.gold,before.gold);
   assert.equal(state.actions,before.actions);
   assert.deepEqual(state.inventory,{...before.inventory,Aldric:[]});
   assert.deepEqual(state.lootDiscard,[...before.lootDiscard,...ingredients]);
   assert.deepEqual(state.lootDeck,before.lootDeck);
   assert.deepEqual(state.craftedSpecials.map(({recipeId,resultId,name,owner})=>({recipeId,resultId,name,owner})),
    [{recipeId:'CR196',resultId:'Campaign',name:'Cataloged Dragonlord Hoard',owner:'Aldric'}]);
  };
  verify((await peer.state()).data.game);
  for(const player of players)player.socket.terminate();
  await stopHost(host);host=await startHost(dir,port);
  const restored=await connect(port,'Aldric',owner.token);players.push(restored);
  const replay=await restored.command(command);
  assert.equal(replay.data.duplicate,true);
  assert.deepEqual(replay.data.result,accepted.data.result);
  verify((await restored.state()).data.game);
  verify(JSON.parse(await fs.readFile(file,'utf8')).state.game);
 }finally{
  for(const player of players)player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir,{recursive:true,force:true});
 }
});

test('CR199 room saves the Monument, Banner use, and resource spend together', {timeout: 20000}, async () => {
 const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'asc-stonebrook-monument-room-'));
 const players = [];
 let host;
 try {
  const port = await reservePort(), game = fixture(), file = path.join(dir, `${room}.json`);
  const victory = {quest:'Q012', event:'WE004', day:12, outcome:'Completed'};
  Object.assign(game.campaign, {currentQuest:'Q012', activeEvent:'WE004', questStatus:{Q012:'Completed'},
   history:[victory], lastQuestOutcome:victory, professionMastery3280:{Artificing:10}});
  const rewardKey = [game.campaign.instanceId32537,'WE004','Q012',12,'Completed'].join('|');
  game.campaign.questRewardReceipts33622 = {[rewardKey]:{...victory,key:rewardKey,instance:game.campaign.instanceId32537,source:'compatibility-transition'}};
  game.tiles['0,0'] = {id:'L000', name:'Stonebrook', revealed:true, enemies:[]};
  game.gold = 250;
  game.actions = 3;
  game.inventory.Aldric = [item('LT098',1), item('LT100',2)];
  game.partyQuestItems = ['LT134','LT119'];
  game.lootDiscard = ['LT032'];
  assert.equal(legacy.act(game,'Aldric','Craft').error,undefined);
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host = await startHost(dir,port);
  const aldric = await connect(port,'Aldric');
  players.push(aldric);
  const initial = await aldric.state();
  const bannerReceipt = initial.data.game.campaign.ancientBanner1061;
  assert.equal(bannerReceipt?.quest,'Q012');
  const command = {id:'craft-monument',op:'CRAFT_RECIPE',type:'CraftRecipe',token:legacy.token(initial.data.game),recipeId:'CR199'};

  await fs.mkdir(file+'.tmp');
  const refused = await aldric.command(command);
  assert.equal(refused.type,'DOWNTIME_COMMAND_REJECTED');
  assert.match(refused.data.reason,/could not be saved/);
  const rolledBack = await aldric.state();
  assert.equal(rolledBack.revision,initial.revision);
  assert.deepEqual(rolledBack.data.game.campaign.ancientBanner1061,bannerReceipt);
  for (const field of ['partyQuestItems','craftedSpecials','inventory','gold','lootDiscard']) {
   assert.deepEqual(rolledBack.data.game[field],initial.data.game[field],field);
  }
  await fs.rmdir(file+'.tmp');

  const accepted = await aldric.command(command);
  assert.equal(accepted.type,'DOWNTIME_COMMAND_ACK',accepted.data.reason);
  assert.equal(accepted.data.result.resultName,'Stonebrook Hero Monument');
  assert.equal(accepted.data.result.goldSpent,200);
  aldric.socket.terminate();
  await stopHost(host);
  host = await startHost(dir,port);
  const rejoined = await connect(port,'Aldric',aldric.token);
  players.push(rejoined);
  const replay = await rejoined.command(command);
  assert.equal(replay.data.duplicate,true);
  assert.deepEqual(replay.data.result,accepted.data.result);
  const restored = await rejoined.state(), saved = JSON.parse(await fs.readFile(file,'utf8')).state;
  for (const state of [restored.data.game,saved.game]) {
   assert.equal(state.gold,50);
   assert.equal(state.actions,initial.data.game.actions);
   assert.deepEqual(state.partyQuestItems,['LT119']);
   assert.deepEqual(state.campaign.ancientBanner1061,bannerReceipt);
   assert.deepEqual(state.inventory.Aldric,[]);
   assert.deepEqual(state.inventory.Lyra,initial.data.game.inventory.Lyra);
   assert.deepEqual(state.lootDiscard,['LT032','LT098','LT100','LT100']);
   assert.equal(state.craftedSpecials.length,1);
   assert.equal(state.craftedSpecials[0].recipeId,'CR199');
  }
 } finally {
  for (const player of players) player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir,{recursive:true,force:true});
 }
});

function mountainHeartRoomFixture(instance){
 const game=fixture(),descent={quest:'Q035',event:'WE012',day:2,outcome:'Completed'};
 game.campaign={currentQuest:'Q036',activeEvent:'WE012',instanceId32537:instance,day:3,downtime:false,
  lastQuestOutcome:descent,history:[descent],questStatus:{Q035:'Completed',Q036:'Available'},
  c3SavedFacilities:{L089:true},professionMastery3280:{Enchanting:10},
  c34Quest:{id:'Q036',resolved:false,flags:{transformed:true},objectives:Object.fromEntries([0,1,2].map(index=>
   [`L124#${index}`,{loc:'L124',hp:0,max:2}]))}};
 game.tiles={'0,0':{id:'L124',name:'Mountain Heart Chamber',revealed:true,enemies:[{enemyId:'E068',type:'E068',name:'Heartforged King',hp:0}]}};
 game.lyra.x=0;
 return game;
}

for(const {id,card,title,cost,materials,retained} of [
 {id:'CR098',card:'EQ119',title:'CR098 at the earned Legendary Forge settles the finite Wardblade once and retains Q036 loot',
  cost:250,materials:[['LT070',2],['LT095',1],['LT068',2],['LT100',1]],retained:['LT155','LT159']},
 {id:'CR099',card:'EQ120',title:'CR099 at the earned Legendary Forge settles the finite Starfall Staff and keeps its earned Ember',
  cost:275,materials:[['LT062',2],['LT103',1],['LT105',1],['LT159',1]],retained:['LT155']},
])test(title, {timeout: 20000}, async () => {
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-ashen-wardblade-room-'));
 const players=[];
 let host;
 try{
  const instance='ashen-wardblade-room',port=await reservePort(),game=mountainHeartRoomFixture(instance),file=path.join(dir,room+'.json');
  game.gold=300;
  game.inventory.Aldric=materials.filter(([material])=>material!=='LT159').map(([material,qty])=>item(material,qty));
  game.lootDeck=['LT159','LT155'];game.equipmentDecks={Legendary:['EQ008','EQ027',card]};
  Object.assign(game.campaign,{spiritEssenceStock1061:2,blessedSilverStock1061:3,
   ancientBarkStock1061:2,aetherBloomStock1061:2,wargHideStock1061:2});
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  const aldric=await connect(port,'Aldric'),lyra=await connect(port,'Lyra');players.push(aldric,lyra);
  const initial=await aldric.state(),choice={id:'ashen-wardblade-victory',choice:'Harmonize',baseRevision:initial.revision,campaignId:instance,questEpoch33626:epoch};
  const earned=await aldric.wait(aldric.send('Q036_MOUNTAIN_HEART_CHOICE',choice),packet=>packet.data?.id===choice.id);
  assert.equal(earned.type,'Q036_MOUNTAIN_HEART_CHOICE_ACK',earned.data.reason);
  assert.deepEqual(earned.data.receipt.mountainHeartEmber1061,{itemId:'LT155',status:'awarded',hero:'Aldric'});
  assert.deepEqual(earned.data.receipt.mountainHeartCrystal1061,{itemId:'LT159',status:'awarded',hero:'Aldric'});
  const token=legacy.token((await aldric.state()).data.game);
  assert.equal((await aldric.command({id:'ashen-wardblade-activity',op:'ACTIVITY',type:'Craft',token})).type,'DOWNTIME_COMMAND_ACK');
  const before=(await aldric.state()).data.game;
  const craft={id:'legendary-forge-craft',op:'CRAFT_RECIPE',type:'CraftRecipe',recipeId:id,craftSite:'L089',token};
  await fs.mkdir(file+'.tmp');
  const failed=await aldric.command(craft);
  assert.match(failed.data.reason,/could not be saved/);
  assert.deepEqual((await aldric.state()).data.game,before);
  await fs.rmdir(file+'.tmp');
  const success=await aldric.command(craft);
  assert.equal(success.type,'DOWNTIME_COMMAND_ACK',success.data.reason);
  assert.equal(success.data.result.goldSpent,cost);
  assert.equal(success.data.result.materialSubstitution,null);
  const peer=(await lyra.state()).data.game;
  for(const player of players)player.socket.terminate();
  await stopHost(host);host=await startHost(dir,port);
  const rejoined=await connect(port,'Aldric',aldric.token);players.push(rejoined);
  const replay=await rejoined.command(craft);assert.equal(replay.data.duplicate,true);
  assert.deepEqual(replay.data.result,success.data.result);
  for(const saved of [peer,(await rejoined.state()).data.game]){
   assert.equal(saved.gold,before.gold-cost);
   assert.equal(saved.actions,before.actions);assert.deepEqual(saved.tiles,before.tiles);
   assert.deepEqual(saved.lootDiscard,materials.flatMap(([material,qty])=>Array(qty).fill(material)));
   assert.deepEqual(saved.equipmentDecks.Legendary,[]);
   assert.deepEqual(saved.inventory.Aldric.filter(row=>['LT155','LT159',card].includes(row.id)),
    [...retained.map(material=>item(material,1)),{key:`equipment:${card}`,kind:'equipment',id:card,qty:1}]);
   assert.deepEqual(questRewards.mountainHeartChoiceReceipt(saved),earned.data.receipt);
  }
 }finally{
  for(const player of players)player.socket.terminate();
  await stopHost(host);await fs.rm(dir,{recursive:true,force:true});
 }
});

for(const {recipeId,product,materials,missingItem} of [
 {recipeId:'CR191',product:'Phoenix Heart Reliquary',materials:[['LT157',1],['LT070',2],['LT103',1]],missingItem:/Phoenix Heart/},
 {recipeId:'CR192',product:'Protected Codex of Eternity',materials:[['LT158',1],['LT106',2],['LT070',1]],missingItem:/Codex of Eternity/},
])test(`${recipeId} room crafts the carried Legendary Treasure and commits the paid record once`, {timeout: 20000}, async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-artifact-restoration-room-')),players=[];
 let host;
 try{
  const instance=`${recipeId}-restoration-room`,port=await reservePort(),game=mountainHeartRoomFixture(instance);
  const file=path.join(dir,`${room}.json`),blocker=file+'.tmp';
  game.inventory.Aldric=materials.map(([id,qty])=>item(id,qty));
  game.lootDeck=['LT155','LT159','LT015'];
  if(recipeId==='CR192')game.advancedEnchantingUnlocked=true;
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  const owner=await connect(port,'Aldric'),peer=await connect(port,'Lyra');players.push(owner,peer);
  const initial=await owner.state(),choice={id:'restoration-victory',choice:'Harmonize',baseRevision:initial.revision,campaignId:instance,questEpoch33626:epoch};
  const earned=await owner.wait(owner.send('Q036_MOUNTAIN_HEART_CHOICE',choice),packet=>packet.data?.id===choice.id);
  assert.equal(earned.type,'Q036_MOUNTAIN_HEART_CHOICE_ACK',earned.data.reason);
  assert.deepEqual(earned.data.receipt.mountainHeartEmber1061,{itemId:'LT155',status:'awarded',hero:'Aldric'});
  const token=legacy.token((await owner.state()).data.game);
  for(const hero of [owner,peer])
   assert.equal((await hero.command({id:`restoration-craft-activity-${hero===owner?'owner':'peer'}`,op:'ACTIVITY',type:'Craft',token})).type,'DOWNTIME_COMMAND_ACK');
  const before=(await owner.state()).data.game;
  assert.deepEqual(before.inventory.Aldric.filter(row=>row.id==='LT155'),[item('LT155',1)]);
  const command={id:'restore-legendary-treasure',op:'CRAFT_RECIPE',type:'CraftRecipe',recipeId,craftSite:'L089',token};
  for(const [client,attempt,reason] of [
   [owner,{...command,id:'restoration-without-visit',craftSite:undefined},/functioning High Forge/],
   [peer,{...command,id:'restoration-other-holder'},missingItem],
  ]){
   const rejected=await client.command(attempt);
   assert.equal(rejected.type,'DOWNTIME_COMMAND_REJECTED');
   assert.match(rejected.data.reason,reason);
   assert.deepEqual((await owner.state()).data.game,before);
  }
  await fs.mkdir(blocker);
  try{
   const rejected=await owner.command(command);
   assert.equal(rejected.type,'DOWNTIME_COMMAND_REJECTED');
   assert.match(rejected.data.reason,/could not be saved/);
   assert.deepEqual((await peer.state()).data.game,before);
  }finally{await fs.rmdir(blocker)}
  const committed=await owner.command(command);
  assert.equal(committed.type,'DOWNTIME_COMMAND_ACK',committed.data.reason);
  assert.equal(committed.data.result.goldSpent,0);
  assert.deepEqual(committed.data.result.materials.map(({id,qty})=>[id,qty]),materials);
  const verify=saved=>{
   assert.equal(saved.gold,before.gold);
   assert.equal(saved.actions,before.actions);
   assert.deepEqual(saved.tiles,before.tiles);
   assert.deepEqual(saved.lootDeck,before.lootDeck);
   assert.deepEqual(saved.inventory.Aldric,before.inventory.Aldric.filter(row=>!materials.some(([id])=>id===row.id)));
   assert.deepEqual(saved.lootDiscard,[...before.lootDiscard,...materials.flatMap(([id,qty])=>Array(qty).fill(id))]);
   assert.deepEqual(saved.craftedSpecials.map(({recipeId,resultId,name,owner})=>({recipeId,resultId,name,owner})),
    [{recipeId,resultId:'Legendary Treasure',name:product,owner:'Aldric'}]);
   assert.equal(saved.advancedEnchantingUnlocked,before.advancedEnchantingUnlocked);
  };
  verify((await peer.state()).data.game);
  for(const player of players)player.socket.terminate();
  await stopHost(host);host=await startHost(dir,port);
  const rejoined=await connect(port,'Aldric',owner.token);players.push(rejoined);
  const replay=await rejoined.command(command);
  assert.equal(replay.data.duplicate,true);
  assert.deepEqual(replay.data.result,committed.data.result);
  verify((await rejoined.state()).data.game);
  verify(JSON.parse(await fs.readFile(file,'utf8')).state.game);
 }finally{
  for(const player of players)player.socket.terminate();
  await stopHost(host);await fs.rm(dir,{recursive:true,force:true});
 }
});

test('Q036 room victory transfers one Eternal Forge Ember and unlocks a durable visit to the Legendary Forge', {timeout: 20000}, async () => {
 const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'asc-legendary-forge-room-'));
 const players = [];
 let host;
 try {
  const instance = 'legendary-forge-room';
  const port = await reservePort(), game = mountainHeartRoomFixture(instance), file = path.join(dir, `${room}.json`);
  game.gold = 300;
  game.inventory.Aldric = [item('LT098',1),item('LT105',1),item('LT068',2)];
  game.lootDeck.splice(1,0,'LT155','LT159');
  game.lootDiscard = ['LT032'];
  game.equipmentDecks = {Legendary:['EQ008','EQ027','EQ109','EQ119']};
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host = await startHost(dir,port);
  const aldric = await connect(port,'Aldric'),lyra=await connect(port,'Lyra');
  players.push(aldric,lyra);
  const initial = await aldric.state();
  assert.equal(legacy.legendaryForgeUnlocked(initial.data.game),false);
  const visit = {id:'craft-crown-at-legendary-forge',op:'CRAFT_RECIPE',type:'CraftRecipe',recipeId:'CR104',craftSite:'L089'};
  const locked = await aldric.command({...visit,token:legacy.token(initial.data.game)});
  assert.equal(locked.type,'DOWNTIME_COMMAND_REJECTED');
  assert.match(locked.data.reason,/Campaign Downtime/);

  const choice = {id:'finish-mountain-heart',choice:'Harmonize',baseRevision:initial.revision,campaignId:instance,questEpoch33626:epoch};
  const choose=(player,command=choice)=>player.wait(player.send('Q036_MOUNTAIN_HEART_CHOICE',command),packet=>
   ['Q036_MOUNTAIN_HEART_CHOICE_ACK','Q036_MOUNTAIN_HEART_CHOICE_REJECTED'].includes(packet.type)&&packet.data.id===command.id);
  await fs.mkdir(file+'.tmp');
  const failedChoice=await choose(aldric);
  assert.match(failedChoice.data.reason,/decision could not be saved/);
  const preVictory=await aldric.state();
  assert.equal(preVictory.data.game.campaign.questStatus.Q036,'Available');
  assert.deepEqual(preVictory.data.game.lootDeck,game.lootDeck);
  assert.deepEqual(preVictory.data.game.inventory.Aldric,game.inventory.Aldric);
  await fs.rmdir(file+'.tmp');
  // The peer should see the same resource update without issuing a reward command.
  const answer=await choose(aldric);
  assert.equal(answer.type,'Q036_MOUNTAIN_HEART_CHOICE_ACK',answer.data.reason);
  assert.deepEqual(answer.data.receipt.mountainHeartEmber1061,{itemId:'LT155',status:'awarded',hero:'Aldric'});
  assert.deepEqual(answer.data.receipt.mountainHeartCrystal1061,{itemId:'LT159',status:'awarded',hero:'Aldric'});
  const peerReceipt=await lyra.wait(0,packet=>packet.type==='RESOURCE_STATE'&&packet.data.reason==='mountain-heart-choice');
  for(const resource of [answer.data.resource,peerReceipt.data]){
   const paid=['LT155','LT159'];
   assert.deepEqual(resource.resources.lootDeck,game.lootDeck.filter(id=>!paid.includes(id)));
   assert.deepEqual(resource.resources.inventory.Aldric.filter(row=>paid.includes(row.id)),paid.map(id=>item(id,1)));
   assert.deepEqual(resource.resources.inventory.Lyra.filter(row=>paid.includes(row.id)),[]);
  }
  const victory = await aldric.state(), campaign = victory.data.game.campaign;
  assert.equal(campaign.questStatus.Q036,'Completed');
  assert.equal(campaign.c3MountainHeartChoice,'Harmonize');
  assert.equal(legacy.legendaryForgeUnlocked(victory.data.game),true);
  assert.equal(campaign.legacyLegendaryForge1061,false);
  assert.deepEqual(Object.values(victory.data.game.tiles).map(tile=>tile.id),['L124']);
  assert.deepEqual(questRewards.mountainHeartChoiceReceipt(victory.data.game),answer.data.receipt);

  const token = legacy.token(victory.data.game);
  const selected = await aldric.command({id:'choose-craft-after-q036',op:'ACTIVITY',type:'Craft',token});
  assert.equal(selected.type,'DOWNTIME_COMMAND_ACK',selected.data.reason);
  const before = await aldric.state(), command = {...visit,token};
  assert.equal(before.data.game.equipmentDecks.Legendary.filter(id=>id==='EQ109').length,1);
  const wrongSite = await aldric.command({...command,id:'unauthorized-forge',craftSite:'L088'});
  assert.equal(wrongSite.type,'DOWNTIME_COMMAND_REJECTED');
  assert.match(wrongSite.data.reason,/authorized crafting site/);
  const noVisit = await aldric.command({...command,id:'attempt-without-visiting',craftSite:undefined});
  assert.equal(noVisit.type,'DOWNTIME_COMMAND_REJECTED');
  assert.match(noVisit.data.reason,/Requires Legendary Forge/);
  await fs.mkdir(file+'.tmp');
  const refused = await aldric.command(command);
  assert.equal(refused.type,'DOWNTIME_COMMAND_REJECTED');
  assert.match(refused.data.reason,/could not be saved/);
  const rolledBack = await aldric.state();
  assert.equal(rolledBack.revision,before.revision);
  assert.deepEqual(rolledBack.data.game,before.data.game);
  await fs.rmdir(file+'.tmp');

  const accepted = await aldric.command(command);
  assert.equal(accepted.type,'DOWNTIME_COMMAND_ACK',accepted.data.reason);
  assert.equal(accepted.data.result.resultName,'Crown of Resolve');
  assert.equal(accepted.data.result.goldSpent,220);
  assert.deepEqual(accepted.data.result.materials.map(({id,qty})=>({id,qty})),[{id:'LT098',qty:1},{id:'LT105',qty:1},{id:'LT068',qty:2}]);
  for(const player of players)player.socket.terminate();
  await stopHost(host);
  host = await startHost(dir,port);
  const rejoined = await connect(port,'Aldric',aldric.token);
  players.push(rejoined);
  const replay = await rejoined.command(command);
  assert.equal(replay.data.duplicate,true);
  assert.deepEqual(replay.data.result,accepted.data.result);
  const replayChoice=await choose(rejoined);
  assert.equal(replayChoice.data.duplicate,true);
  assert.deepEqual(replayChoice.data.receipt,answer.data.receipt);
  assert.equal((await choose(rejoined,{...choice,id:'new-mountain-heart-command'})).type,'Q036_MOUNTAIN_HEART_CHOICE_REJECTED');
  const restored = await rejoined.state(), saved = JSON.parse(await fs.readFile(file,'utf8')).state;
  for(const state of [restored.data.game,saved.game]){
   assert.equal(state.gold,before.data.game.gold-220);
   assert.equal(state.actions,before.data.game.actions);
   assert.deepEqual(state.hero,before.data.game.hero);
   assert.deepEqual(state.tiles,before.data.game.tiles);
   assert.deepEqual(state.inventory.Aldric,[...before.data.game.inventory.Aldric.filter(item=>item.kind==='equipment'||['LT155','LT159'].includes(item.id)),
    {key:'equipment:EQ109',kind:'equipment',id:'EQ109',qty:1}]);
   assert.deepEqual(state.inventory.Lyra,before.data.game.inventory.Lyra);
   assert.deepEqual(state.equipmentDecks.Legendary,before.data.game.equipmentDecks.Legendary.filter(id=>id!=='EQ109'));
   assert.deepEqual(state.lootDiscard,['LT032','LT098','LT105','LT068','LT068']);
   assert.deepEqual(state.partyQuestItems,before.data.game.partyQuestItems);
   assert.equal(legacy.legendaryForgeUnlocked(state),true);
  }
 } finally {
  for(const player of players)player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir,{recursive:true,force:true});
 }
});

for(const status of ['awarded','held','spent','unverified'])test(`legacy Q036 room restores the Eternal Forge Ember as ${status}`, {timeout:20000},async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-q036-ember-legacy-'));
 const players=[];
 let host;
 try{
  const port=await reservePort(),file=path.join(dir,`${room}.json`);
  const prior=questRewards.finishMountainHeart(mountainHeartRoomFixture(`legacy-q036-ember-${status}`),'Seal',{id:'earlier-choice',actor:'Lyra'});
  assert.equal(prior.error,undefined);
  const game=prior.game,key=prior.receipt.key;
  // The old release stored the canonical decision but did not settle the Ember.
  delete game.campaign.questRewardReceipts33622[key].mountainHeartEmber1061;
  if(status==='unverified')delete game.campaign.questRewardReceipts33622[key];
  if(status==='awarded'||status==='unverified')game.lootDeck.splice(1,0,'LT155');
  if(status==='held')game.inventory.Aldric.push(item('LT155',1));
  if(status==='spent')game.lootDiscard.push('LT155');
  const expectedDeck=status==='awarded'?game.lootDeck.filter(id=>id!=='LT155'):game.lootDeck;
  const expectedInventory=structuredClone(game.inventory);
  if(status==='awarded')expectedInventory.Lyra.push(item('LT155',1));
  require('../public/party-resource-sources-v1058.js').migrate(game);
  require('../public/party-resources-v1058.js').reconcile(game);
  const resource={version:'3.31.0',seq:19};
  game.resourceAuthority3310={...resource};
  await fs.writeFile(file,JSON.stringify({state:{game,resourceAuthority3310:resource,adventureStarted32723:true}}));
  const verify=state=>{
   const restored=state.game,ember=questRewards.mountainHeartChoiceReceipt(restored)?.mountainHeartEmber1061;
   assert.equal(restored.campaign.questStatus.Q036,'Completed');
   assert.deepEqual(restored.lootDeck,expectedDeck);
   assert.deepEqual(restored.inventory,expectedInventory);
   assert.deepEqual(restored.lootDiscard,game.lootDiscard);
   assert.equal(state.resourceAuthority3310.seq,status==='awarded'?20:19);
   assert.deepEqual(restored.resourceAuthority3310,state.resourceAuthority3310);
   if(status==='unverified')assert.equal(ember,undefined);
   else{
    assert.equal(ember?.status,status);
    assert.equal(ember?.itemId,'LT155');
    if(status==='awarded')assert.equal(ember.hero,'Lyra');
   }
  };

  host=await startHost(dir,port);
  const aldric=await connect(port,'Aldric');players.push(aldric);
  const migrated=await aldric.state();
  verify(migrated.data);
  verify(JSON.parse(await fs.readFile(file,'utf8')).state);
  if(status==='awarded'){
   const stale=structuredClone(migrated.data);
   stale.game.lootDeck=game.lootDeck;
   stale.game.inventory=game.inventory;
   delete stale.game.campaign.questRewardReceipts33622[key].mountainHeartEmber1061;
   const reply=await aldric.wait(aldric.send('GAME_PATCH_3322',{baseRevision:migrated.revision,questEpoch33626:epoch,state:stale}),
    packet=>['STATE','GAME_PATCH_REJECTED_3322'].includes(packet.type));
   assert.equal(reply.type,'STATE',reply.data.reason);
   verify((await aldric.state()).data);
  }
  aldric.socket.terminate();
  await stopHost(host);
  host=await startHost(dir,port);
  const rejoined=await connect(port,'Aldric',aldric.token);players.push(rejoined);
  verify((await rejoined.state()).data);
  verify(JSON.parse(await fs.readFile(file,'utf8')).state);
 }finally{
  for(const player of players)player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir,{recursive:true,force:true});
 }
});

for(const [recipeId,trophy,otherTrophy,cost,resultName] of [
 ['CR187','LT094','LT160',120,'Restored Chieftain Crown'],
 ['CR190','LT160','LT094',0,'Mounted Ascendant Keystone'],
]) test(`${recipeId} room preserves the other Q012 trophy and saves one result across replay`, {timeout: 20000}, async () => {
 const dir = await fs.mkdtemp(path.join(os.tmpdir(), `asc-q012-trophy-${recipeId}-room-`));
 const players = [];
 let host;
 try {
  const port = await reservePort(), game = fixture(), file = path.join(dir, `${room}.json`);
  const instance = `q012-trophy-${recipeId}`;
  game.campaign = {currentQuest:'Q036',activeEvent:'WE012',instanceId32537:instance,day:12,downtime:false,
   history:[],questStatus:{Q012:'Completed',Q036:'Available'},c3SavedFacilities:{L089:true},
   professionMastery3280:{Enchanting:10},c34Quest:{id:'Q036',resolved:false,flags:{transformed:true,heartforgedDefeated:true},
    objectives:Object.fromEntries([0,1,2].map(index=>[`L124#${index}`,{loc:'L124',hp:0,max:2}]))},
   q012Trophies1061:{quest:'Q012',event:'WE004',instance,day:2,source:'Q012-victory',
    items:{LT094:{status:'awarded',hero:'Aldric'},LT160:{status:'awarded',hero:'Aldric'}}}};
  game.tiles = {'0,0':{id:'L124',name:'Mountain Heart Chamber',revealed:true,enemies:[]}};
  game.lyra.x = 0;
  game.gold = 200;
  const recipe = legacy.recipe(recipeId);
  game.inventory.Aldric = [...recipe.materials.map(({id,qty})=>item(id,qty)),item(otherTrophy,1)];
  const victory = questRewards.finishMountainHeart(game,'Seal',{id:'forge-trophy-test',actor:'Aldric'});
  assert.equal(victory.error,undefined);
  assert.equal(legacy.act(victory.game,'Aldric','Craft').error,undefined);
  await fs.writeFile(file,JSON.stringify({state:{game:victory.game,adventureStarted32723:true}}));
  host = await startHost(dir,port);
  const aldric = await connect(port,'Aldric');
  players.push(aldric);
  const before = await aldric.state();
  const command = {id:`trophy-craft-${recipeId}`,op:'CRAFT_RECIPE',type:'CraftRecipe',token:legacy.token(before.data.game),recipeId,craftSite:'L089'};
  await fs.mkdir(file+'.tmp');
  const refused = await aldric.command(command);
  assert.equal(refused.type,'DOWNTIME_COMMAND_REJECTED');
  assert.match(refused.data.reason,/could not be saved/);
  const rolledBack = await aldric.state();
  assert.equal(rolledBack.revision,before.revision);
  assert.deepEqual(rolledBack.data.game,before.data.game);
  await fs.rmdir(file+'.tmp');

  const accepted = await aldric.command(command);
  assert.equal(accepted.type,'DOWNTIME_COMMAND_ACK',accepted.data.reason);
  assert.equal(accepted.data.result.resultName,resultName);
  assert.equal(accepted.data.result.goldSpent,cost);
  assert.deepEqual(accepted.data.result.materials,recipe.materials);
  aldric.socket.terminate();
  await stopHost(host);
  host = await startHost(dir,port);
  const rejoined = await connect(port,'Aldric',aldric.token);
  players.push(rejoined);
  const replay = await rejoined.command(command);
  assert.equal(replay.data.duplicate,true);
  assert.deepEqual(replay.data.result,accepted.data.result);
  const restored = await rejoined.state(), saved = JSON.parse(await fs.readFile(file,'utf8')).state;
  for (const state of [restored.data.game,saved.game]) {
   assert.equal(state.gold,before.data.game.gold-cost);
   assert.equal(state.actions,before.data.game.actions);
   assert.deepEqual(state.inventory.Aldric,[item(otherTrophy,1)]);
   assert.deepEqual(state.lootDeck,before.data.game.lootDeck);
   assert.deepEqual(state.lootDiscard,recipe.materials.map(({id})=>id));
   assert.equal(state.lootDiscard.filter(id=>id===trophy).length,1);
   assert.deepEqual(state.campaign.q012Trophies1061,before.data.game.campaign.q012Trophies1061);
   assert.equal(state.craftedSpecials.length,1);
   assert.equal(state.craftedSpecials[0].name,resultName);
  }
 } finally {
  for(const player of players)player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir,{recursive:true,force:true});
 }
});

for(const [recipeId,resultId,materials,expectedName,goldCost] of [
 ['CR109','EQ028',[['LT155',1],['LT100',2],['LT068',2]],'Relic of the First Forge',0],
 ['CR113','EQ036',[['LT151',1],['LT100',2],['LT070',2]],'Spear of the First King',0],
 ['CR194','Legendary Treasure',[['LT152',1],['LT045',2],['LT070',1]],'World Tree Reliquary',0],
 ['CR195','Legendary Treasure',[['LT151',1],['LT098',1],['LT105',1]],'Restored Crown of the First King',0],
 ['CR197','Legendary Treasure',[['LT159',1],['LT062',2],['LT069',2]],'Focused Crystal of Creation',0],
 ['CR198','Campaign',[['LT155',1],['LT100',2],['LT040',2]],'Eternal Forge Crucible',0],
 ['CR118','EQ044',[['LT066',1],['LT104',1],['LT155',1]],"Night's Whisper",270],
]) test(`${recipeId} room settles ${expectedName} once at the High Forge across save failure, replay and restart`,{timeout:20000},async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),`asc-first-king-${recipeId}-`)),players=[];
 let host;
 try{
  const port=await reservePort(),game=fixture(),instance=`first-king-${recipeId}`,file=path.join(dir,`${room}.json`);
  const completed={quest:'Q036',event:'WE012',day:4,outcome:'Completed'};
  Object.assign(game.campaign,{instanceId32537:instance,masterworksDowntimeAuthority1061:instance,
   currentQuest:'Q036',activeEvent:'WE012',day:5,questStatus:{Q036:'Completed'},history:[completed],lastQuestOutcome:completed,
   c3MountainHeartChoice:'Harmonize',c3CampaignVictory:true,campaignEnded:true,professionMastery3280:['CR109','CR198'].includes(recipeId)?{Blacksmithing:10}:{Enchanting:10},
   questRewardReceipts33622:{forge:{...completed,instance,source:'mountain-heart-choice',mountainHeartChoice:'Harmonize'}}});
  game.tiles={'0,0':{id:'L124',name:'Mountain Heart Chamber',revealed:true,visited:true,enemies:[]}};
  game.lyra.x=0;game.reputation=2;
  if(recipeId==='CR118'){
   game.gold=400;game.campaign.factionReputation3342={};
  }else if(recipeId==='CR113'||recipeId==='CR195'){
   game.lootAcquired321={LT151:true};
   game.firstKingCrown1061={hero:'Aldric',locationId:'L083',quest:'Q020',reputation:2};
  }
  const retained=recipeId==='CR197'?[item('LT155',1)]:[];
  game.inventory.Aldric=[...materials.map(([id,qty])=>item(id,qty)),...retained];
  if(recipeId==='CR113')game.inventory.Lyra.push(item('LT155',1));
  game.equipmentDecks={Legendary:['EQ043']};
  assert.equal(legacy.act(game,'Aldric','Craft').error,undefined);
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  const actor=await connect(port,'Aldric'),peer=await connect(port,'Lyra');players.push(actor,peer);
  const before=(await actor.state()).data.game;
  if(recipeId==='CR197'){
   const withoutEmber=structuredClone(before);
   withoutEmber.inventory.Aldric=withoutEmber.inventory.Aldric.filter(({id})=>id!=='LT155');
   assert.match(legacy.craftState(withoutEmber,'Aldric',recipeId,null,'L089').error,/Eternal Forge Ember|Own LT159 and LT155/);
  }
  const command={id:`first-king-${recipeId}`,op:'CRAFT_RECIPE',type:'CraftRecipe',token:legacy.token(before),recipeId,craftSite:'L089'};
  const noVisit=await actor.command({...command,id:command.id+'-no-visit',craftSite:undefined});
  assert.equal(noVisit.type,'DOWNTIME_COMMAND_REJECTED');
  assert.match(noVisit.data.reason,/functioning High Forge|Requires Legendary Forge/);
  await fs.mkdir(file+'.tmp');
  const failed=await actor.command(command);
  assert.equal(failed.type,'DOWNTIME_COMMAND_REJECTED');
  assert.match(failed.data.reason,/could not be saved/);
  assert.deepEqual((await peer.state()).data.game,before);
  await fs.rmdir(file+'.tmp');
  const accepted=await actor.command(command);
  assert.equal(accepted.type,'DOWNTIME_COMMAND_ACK',accepted.data.reason);
  assert.deepEqual(accepted.data.result.materials.map(({id,qty})=>[id,qty]),materials);
  assert.equal(accepted.data.result.goldSpent,goldCost);
  const verify=state=>{
   assert.deepEqual([state.gold,state.actions,state.reputation],[before.gold-goldCost,before.actions,before.reputation]);
   assert.deepEqual(state.inventory.Aldric,resultId.startsWith('EQ')?[{key:'equipment:'+resultId,kind:'equipment',id:resultId,qty:1}]:retained);
   assert.deepEqual(state.inventory.Lyra,before.inventory.Lyra);
   assert.deepEqual(state.lootDeck,before.lootDeck);
   assert.deepEqual(state.lootDiscard,materials.flatMap(([id,qty])=>Array(qty).fill(id)));
   assert.deepEqual(state.equipmentDecks,{Legendary:['EQ043']});
   assert.deepEqual(state.partyQuestItems,[]);
   assert.deepEqual(state.firstKingCrown1061,before.firstKingCrown1061);
   assert.deepEqual(state.craftedSpecials.map(({recipeId,resultId,name,owner})=>({recipeId,resultId,name,owner})),
    [{recipeId,resultId,name:expectedName,owner:'Aldric'}]);
  };
  verify((await peer.state()).data.game);
  for(const {socket} of players)socket.terminate();
  await stopHost(host);host=await startHost(dir,port);
  const resumed=await connect(port,'Aldric',actor.token);players.push(resumed);
  const replay=await resumed.command(command);
  assert.equal(replay.data.duplicate,true);
  verify((await resumed.state()).data.game);
  verify(JSON.parse(await fs.readFile(file,'utf8')).state.game);
 }finally{
  for(const {socket} of players)socket.terminate();
  await stopHost(host);
  await fs.rm(dir,{recursive:true,force:true});
 }
});

test('CR186 commits one physical Signet Trophy at the hosted Master Workbench without Crystal substitution', {timeout:20000}, async () => {
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-cr186-war-chief-trophy-')),players=[];
 let host;
 try {
  const game=fixture(),port=await reservePort(),file=path.join(dir,room+'.json');
  const q005={quest:'Q005',event:'WE002',day:6,outcome:'Completed'};
  game.campaign.history=[q005,{...outcome,event:'WE009'}];
  game.campaign.lastQuestOutcome=game.campaign.history[1];
  game.campaign.questStatus.Q005='Completed';
  game.campaign.defeatedEnemyNames=['Goblin War Chief'];
  game.campaign.professionMastery3280={Artificing:7};
  game.tiles={'0,0':{id:'L094',name:'Stonegate Pass',revealed:true,visited:true,enemies:[]}};
  game.lyra.x=0;
  game.gold=100;
  game.inventory.Aldric=[item('LT100',2),item('LT073',4),item('LT159',1)];
  game.lootDeck=['LT031','LT093','LT034'];
  const signet=questRewards.settleWarChiefSignet(game,q005.day,{actor:'Aldric'});
  assert.equal(signet.status,'awarded');
  assert.deepEqual(game.lootDeck,['LT031','LT034']);
  assert.equal(legacy.act(game,'Aldric','Craft').error,undefined);
  const recipe=legacy.recipe('CR186');
  assert.deepEqual([recipe.profession,recipe.tier,recipe.tool,recipe.actions,recipe.gold,recipe.resultId],
   ['Trophy Crafting','IV','Master Workbench',4,40,'Campaign']);
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  const owner=await connect(port,'Aldric'),peer=await connect(port,'Lyra');players.push(owner,peer);
  const before=(await owner.state()).data.game;
  const command={id:'cr186-one-trophy',op:'CRAFT_RECIPE',type:'CraftRecipe',recipeId:'CR186',craftSite:'L088',token:legacy.token(before)};
  for(const [alter,error] of [
   [trial=>{trial.campaign.professionMastery3280.Artificing=6;},/Artificing Tier IV/],
   [trial=>{trial.campaign.questStatus.Q025='Available';},/Master Workbench/],
   [trial=>{trial.campaign.defeatedEnemyNames=[];},/Defeat the Goblin War Chief/],
   [trial=>{trial.inventory.Aldric=trial.inventory.Aldric.filter(row=>row.id!=='LT093');},/Missing War Chief's Signet/],
  ]) {
   const trial=structuredClone(before);alter(trial);
   const unchanged=structuredClone(trial);
   assert.match(legacy.craft(trial,'Aldric','CR186',{craftSite:'L088'}).error,error);
   assert.deepEqual(trial,unchanged);
  }
  assert.match((await peer.command({...command,hero:'Aldric'})).data.reason,/own connected Hero/);
  const {craftSite,...noVisit}=command;
  assert.match((await owner.command(noVisit)).data.reason,/Master Workbench/);
  assert.match((await owner.command({...command,craftSite:'L089'})).data.reason,/valid crafting site/);
  await fs.mkdir(file+'.tmp');
  try {
   assert.match((await owner.command(command)).data.reason,/could not be saved/);
   assert.deepEqual((await peer.state()).data.game,before);
  } finally {await fs.rmdir(file+'.tmp');}
  const result=await owner.command(command);
  assert.equal(result.type,'DOWNTIME_COMMAND_ACK',result.data.reason);
  assert.equal(result.data.result.goldSpent,40);
  assert.deepEqual(result.data.result.materials.map(({id,qty})=>[id,qty]),[['LT093',1],['LT100',1],['LT073',2]]);
  assert.match((await owner.command({...command,id:'cr186-crystal-without-signet'})).data.reason,/Missing War Chief's Signet/);
  const peerState=(await peer.state()).data.game;
  for(const player of players)player.socket.terminate();
  await stopHost(host);host=await startHost(dir,port);
  const rejoined=await connect(port,'Aldric',owner.token);players.push(rejoined);
  const replay=await rejoined.command(command);
  assert.equal(replay.data.duplicate,true);
  assert.deepEqual(replay.data.result,result.data.result);
  for(const saved of [peerState,(await rejoined.state()).data.game,JSON.parse(await fs.readFile(file,'utf8')).state.game]){
   assert.equal(saved.gold,before.gold-40);
   assert.equal(saved.actions,before.actions);
   assert.deepEqual(saved.lootDeck,before.lootDeck);
   assert.deepEqual(saved.lootDiscard,[...before.lootDiscard,'LT093','LT100','LT073','LT073']);
   assert.deepEqual(saved.inventory.Aldric,[item('LT100',1),item('LT073',2),item('LT159',1)]);
   assert.deepEqual(saved.inventory.Lyra,before.inventory.Lyra);
   assert.deepEqual(saved.campaign.q005WarChiefSignet1061,signet);
   assert.deepEqual(saved.craftedSpecials.map(({recipeId,resultId,name,owner})=>({recipeId,resultId,name,owner})),
    [{recipeId:'CR186',resultId:'Campaign',name:'Goblin War Chief Trophy',owner:'Aldric'}]);
  }
 } finally {
  for(const player of players)player.socket.terminate();
  await stopHost(host);await fs.rm(dir,{recursive:true,force:true});
 }
});

test('CR200 room crafts one saved Campaign record from a prepared Goblin Uprising victory save', {timeout: 20000}, async () => {
 const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'asc-cr200-prepared-room-'));
 const players = [];
 let host;
 try {
  const port = await reservePort(), game = fixture(), file = path.join(dir, `${room}.json`);
  const instance = 'prepared-cr200-room', recipeId = 'CR200';
  const mainQuests = {Q001:'WE001',Q002:'WE001',Q004:'WE002',Q005:'WE002',Q007:'WE003',Q008:'WE003',Q010:'WE004',Q011:'WE004',Q012:'WE004'};
  const history = Object.entries(mainQuests).map(([quest,event],index)=>({quest,event,outcome:'Completed',day:index%2+1}));
  game.campaign = {currentQuest:'Q036',activeEvent:'WE012',instanceId32537:instance,day:12,downtime:false,
   history,questStatus:{...Object.fromEntries(history.map(({quest})=>[quest,'Completed'])),Q036:'Available'},
   c3SavedFacilities:{L089:true},professionMastery3280:{Enchanting:10},
   c34Quest:{id:'Q036',resolved:false,flags:{transformed:true,heartforgedDefeated:true},
    objectives:Object.fromEntries([0,1,2].map(index=>[`L124#${index}`,{loc:'L124',hp:0,max:2}]))},
   q012Trophies1061:{quest:'Q012',event:'WE004',instance,day:history.at(-1).day,source:'Q012-victory',
    items:{LT094:{status:'awarded',hero:'Aldric'},LT160:{status:'awarded',hero:'Aldric'}}}};
  game.tiles = {'0,0':{id:'L124',name:'Mountain Heart Chamber',revealed:true,enemies:[]}};
  game.lyra.x = 0;
  game.gold = 35;
  game.partyQuestItems = ['LT135'];
  game.inventory.Aldric = [item('LT093',1),item('LT094',1),item('LT070',2),item('LT160',1)];
  const victory = questRewards.finishMountainHeart(game,'Seal',{id:'forge-relic-test',actor:'Aldric'});
  assert.equal(victory.error,undefined);
  assert.equal(legacy.act(victory.game,'Aldric','Craft').error,undefined);
  await fs.writeFile(file,JSON.stringify({state:{game:victory.game,adventureStarted32723:true}}));
  host = await startHost(dir,port);
  const aldric = await connect(port,'Aldric'), lyra = await connect(port,'Lyra');
  players.push(aldric,lyra);
  const before = await aldric.state(), readOnly = structuredClone(before.data.game);
  delete readOnly.campaign.questStatus.Q011;
  assert.match(legacy.craftState(readOnly,'Aldric',recipeId,null,'L089').error,/Complete all Main Quests/);
  const command = {id:'craft-cr200-relic',op:'CRAFT_RECIPE',type:'CraftRecipe',token:legacy.token(before.data.game),recipeId,craftSite:'L089'};
  assert.match((await lyra.command({...command,hero:'Aldric'})).data.reason,/own connected Hero/);
  await fs.mkdir(file+'.tmp');
  const refused = await aldric.command(command);
  assert.equal(refused.type,'DOWNTIME_COMMAND_REJECTED');
  assert.match(refused.data.reason,/could not be saved/);
  assert.deepEqual((await aldric.state()).data.game,before.data.game);
  await fs.rmdir(file+'.tmp');

  const accepted = await aldric.command(command), recipe = legacy.recipe(recipeId);
  assert.equal(accepted.type,'DOWNTIME_COMMAND_ACK',accepted.data.reason);
  assert.equal(accepted.data.result.resultName,recipe.result);
  assert.equal(accepted.data.result.goldSpent,0);
  assert.deepEqual(accepted.data.result.materials,recipe.materials);
  const receipt = accepted.data.downtime.craftedSpecials[0];
  assert.deepEqual(receipt,{recipeId,resultId:'Campaign',name:recipe.result,owner:'Aldric',at:receipt.at});
  assert.ok(Number.isFinite(Date.parse(receipt.at)));
  const peer = await lyra.wait(0,packet=>packet.type==='STATE'&&packet.revision===accepted.revision);
  for(const player of players)player.socket.terminate();
  await stopHost(host);
  host = await startHost(dir,port);
  const rejoined = await connect(port,'Aldric',aldric.token);
  players.push(rejoined);
  const replay = await rejoined.command(command);
  assert.equal(replay.data.duplicate,true);
  assert.deepEqual(replay.data.result,accepted.data.result);
  const repeated = await rejoined.command({...command,id:'craft-cr200-relic-again'});
  assert.equal(repeated.type,'DOWNTIME_COMMAND_REJECTED',repeated.data.reason);
  const restored = await rejoined.state(), saved = JSON.parse(await fs.readFile(file,'utf8')).state;
  for (const state of [peer.data.game,restored.data.game,saved.game]) {
   assert.equal(state.gold,before.data.game.gold);
   assert.equal(state.actions,before.data.game.actions);
   assert.deepEqual(state.partyQuestItems,before.data.game.partyQuestItems.filter(id=>id!=='LT135'));
   assert.deepEqual(state.inventory.Aldric,[item('LT070',1),item('LT160',1)]);
   assert.deepEqual(state.lootDeck,before.data.game.lootDeck);
   assert.deepEqual(state.lootDiscard,[...before.data.game.lootDiscard,'LT093','LT094','LT070']);
   assert.deepEqual(state.campaign.q012Trophies1061,before.data.game.campaign.q012Trophies1061);
   assert.deepEqual(state.craftedSpecials,[receipt]);
  }
 } finally {
  for(const player of players)player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir,{recursive:true,force:true});
 }
});

test('Q005 room pays the Signet once after the real War Chief and final crate are resolved', {timeout: 20000}, async () => {
 const supply=require('../public/q005-supply-rules-1061.js');
 const world=require('../public/enemy-world-v1074.js');
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-q005-signet-room-'));
 const players=[];
 let host;
 try{
  const port=await reservePort(), game=fixture(), file=path.join(dir,`${room}.json`);
  game.campaign={currentQuest:'Q005',activeEvent:'WE002',instanceId32537:'q005-signet-room',day:3,
   downtime:false,history:[],questStatus:{Q005:'Available'}};
  game.tiles={'0,0':{id:'L019',name:'Goblin War Camp',revealed:true,enemies:[]}};
  game.lyra.x=0;game.actions=3;
  game.inventory.Aldric=[item('LT016',1)];game.lootDeck=['LT070','LT093','LT098'];
  const makeEnemy=id=>({enemyId:id,name:world.C.get(id).name,hp:world.C.get(id).hp});
  assert.equal(supply.revealQ005Camp(game,'0,0',{makeEnemy}).changed,true);
  for(let i=0;i<3;i++)assert.equal(supply.resolveQ005Crates(game,'Aldric',{tileKey:'0,0'},{makeEnemy}).error,undefined);
  const chief=game.tiles['0,0'].enemies.find(enemy=>enemy.enemyId==='E010');
  assert.equal(chief.q005WarChief1061,true);chief.hp=1;
  game.actions=3;game.round=2;
  game.roomAuthority3300={version:'3.36.21',round:2,phase:'Hero Phase',turnHero:'Aldric',
   started:{Aldric:true,Lyra:false},actions:{Aldric:3,Lyra:0},startSeqByHero:{Aldric:1,Lyra:0},
   passed:{Aldric:false,Lyra:false},activationSeq:1,seq:4};
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  const aldric=await connect(port,'Aldric'), lyra=await connect(port,'Lyra');players.push(aldric,lyra);
  const rpc=(player,command)=>player.wait(player.send('MECHANICS_COMMAND',command),packet=>
   packet.data?.id===command.id&&['MECHANICS_COMMAND_ACK','MECHANICS_COMMAND_REJECTED'].includes(packet.type));
  const before=await aldric.state();
  const questEpoch33626=before.data.game.questTransitionAuthority33626.epoch;
  const target=before.data.game.tiles['0,0'].enemies.find(enemy=>enemy.enemyId==='E010');
  const attack={id:'finish-chief-with-a-fire-flask',op:'DAMAGE_CONSUMABLE_1089',round:2,hero:'Aldric',questEpoch33626,
   itemKey:'loot:LT016',enemyId:target.roomEnemyId3301};
  const hit=await rpc(aldric,attack);
  assert.equal(hit.type,'MECHANICS_COMMAND_ACK',hit.data.reason);
  const afterHit=(await lyra.state()).data.game;
  assert.equal(afterHit.q005WarChiefDefeat1061.uid,target.roomEnemyId3301);
  assert.equal(afterHit.campaign.genericQuest.counters.crates,1);
  assert.equal(afterHit.campaign.q005WarChiefSignet1061,undefined);
  assert.deepEqual(afterHit.lootDeck,before.data.game.lootDeck);
  const crate={id:'destroy-final-signet-crate',op:'Q005_SUPPLY_CRATE_1061',round:2,hero:'Aldric',questEpoch33626,tileKey:'0,0',useCharge:false};
  const paid=await rpc(aldric,crate);
  assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
  const victory=(await lyra.state()).data.game;
  assert.equal(victory.campaign.questStatus.Q005,'Completed');
  const signet={quest:'Q005',event:'WE002',instance:'q005-signet-room',day:3,status:'awarded',hero:'Aldric'};
  const check=state=>{
   assert.deepEqual(state.campaign.q005WarChiefSignet1061,signet);
   assert.deepEqual(Object.values(state.campaign.questRewardReceipts33622).find(row=>row.quest==='Q005').q005WarChiefSignet1061,signet);
   assert.deepEqual(state.inventory.Aldric.filter(row=>row.id==='LT093'),[item('LT093',1)]);
   assert.deepEqual(state.inventory.Lyra,before.data.game.inventory.Lyra);
   assert.deepEqual(state.lootDeck,['LT070','LT098']);
  };
  check(victory);
  for(const player of players)player.socket.terminate();
  await stopHost(host);host=await startHost(dir,port);
  const rejoined=await connect(port,'Aldric',aldric.token);players.push(rejoined);
  const duplicate=await rpc(rejoined,crate);
  assert.equal(duplicate.data.duplicate,true);
  check((await rejoined.state()).data.game);
  check(JSON.parse(await fs.readFile(file,'utf8')).state.game);
 }finally{
  for(const player of players)player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir,{recursive:true,force:true});
 }
});

const disguiseRules = require('../public/q005-supply-rules-1061.js');
const disguiseMaterials = [['LT073', 2], ['LT075', 1], ['LT052', 2]];

function disguiseCraftFixture() {
 const game=fixture();
 const forest={quest:'Q004',event:'WE002',day:1,outcome:'Completed'};
 const prison={quest:'Q006',event:'WE002',day:2,outcome:'Completed'};
 Object.assign(game.campaign,{currentQuest:'Q006',activeEvent:'WE002',day:3,lastQuestOutcome:prison,
  questStatus:{Q004:'Completed',Q006:'Completed'},history:[forest,prison],serviceAccess:{L000:true}});
 game.tiles={
  '0,0':{id:'L000',name:'Stonebrook',revealed:true,visited:true,enemies:[]},
  '1,0':{id:'L023',name:'Prison Pens',revealed:true,visited:true,enemies:[]},
 };
 game.hero.x=1;
 game.lyra.x=0;
 game.inventory.Aldric=disguiseMaterials.map(([id,qty])=>item(id,qty));
 assert.equal(legacy.act(game,'Aldric','Craft').error,undefined);
 return game;
}

function disguiseMoveFixture(game=fixture()) {
 game.campaign={currentQuest:'Q005',activeEvent:'WE002',instanceId32537:'q005-disguise-room',day:3,
  downtime:false,history:[],questStatus:{Q004:'Completed',Q005:'Available'},
  genericQuest:{id:'Q005',resolved:false,counters:{crates:4},flags:{camp:true}}};
 const {C}=require('../public/enemy-world-v1074.js'), raider=C.get('E001');
 game.tiles={
  '0,0':{id:'L003',name:'Forest Path',revealed:true,visited:true,traits:['Difficult Terrain'],edges:{E:true},
   enemies:[{enemyId:'E001',name:raider.name,hp:raider.hp}]},
  '1,0':{id:'L019',name:'Goblin War Camp',revealed:true,visited:true,edges:{W:true},
   enemies:[{enemyId:'E001',name:raider.name,hp:raider.hp}]},
 };
 game.partyQuestItems=['LT121',disguiseRules.disguise];
 game.hero={x:0,y:0};
 game.lyra.x=0;game.actions=3;game.round=2;
 game.roomAuthority3300={version:'3.36.21',round:2,phase:'Hero Phase',turnHero:'Aldric',
  started:{Aldric:true,Lyra:false},actions:{Aldric:3,Lyra:0},startSeqByHero:{Aldric:1,Lyra:0},
  passed:{Aldric:false,Lyra:false},activationSeq:1,seq:4};
 return game;
}

const disguiseQuote={fromKey:'0,0',toKey:'1,0',quotedCost:2};

test('CR165 carries the five earned Q002 ingredients through Q004, four Q006 escorts and one paid Q005 Move', {timeout:45000},async t=>{
 const W=require('../public/enemy-world-v1074.js');
 const q004=require('../public/q004-scout-journal-1061.js');
 const q006=require('../public/q006-prisoners-1061.js');
 const scoutKit=require('../server/scout-kit-explore-1061.js');
 const vm=require('node:vm');
 const transition=require('../public/quest-transition-rules-33626.js');
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-cr165-earned-')),port=await reservePort();
 const file=path.join(dir,room+'.json'),initial=fixture(),players=[];
 const woods='1,0',encampment='2,0',caravan='3,0';
 const openedTile=(id,name,terrain,traits,edges)=>({id,name,terrain,traits,edges,
  revealed:true,visited:true,revealResolved:true,searchLimit:1,searchCount:0,enemies:[]});
 Object.assign(initial.campaign,{currentQuest:'Q002',activeEvent:'WE001',day:2,downtime:false,
  history:[{quest:'Q001',event:'WE001',day:1,outcome:'Completed'}],lastQuestOutcome:null,
  questStatus:{Q001:'Completed',Q002:'Available',Q003:'Available'},q002:{resolved:false,wagons:[]}});
 initial.tiles={
  '0,0':openedTile('L000','Stonebrook','Village',['Settlement','Safe Haven','Civilized'],{N:1,E:1,S:1,W:1}),
  [woods]:{...openedTile('L003','Woodland Clearing','Forest',['Outdoor','Forest'],{N:1,E:1,S:1,W:1}),
   visited:false,enc:true,encounterLevel:1},
  [encampment]:openedTile('L010','Goblin Encampment','Forest',['Outdoor','Goblin Camp'],{N:1,E:1,S:1,W:1}),
  [caravan]:openedTile('L047','Merchant Caravan','Road',['Outdoor','Caravan'],{N:1,E:1,S:1,W:1}),
 };
 initial.searchDeck=[{id:'SD065',uid:'campfire-sd065',name:'Goblin Campfire Smoke',elig:['Forest','Hills','Road']},
  {id:'SD080',uid:'merchant-sd080',name:'Lost Merchant',elig:['Road','Forest','Settlement']}];
 const cards=encounterDeck.catalog(initial);
 initial.encDeck=[{...cards.find(card=>card.id==='EN025'),uid:'hunt-en025',fixedSeverity:1},
  {...cards.find(card=>card.id==='EN009'),uid:'camp-en009',fixedSeverity:5}];
 initial.inventory={Aldric:[item('LT041',2),item('LT049',1)],Lyra:[]};
 initial.equipmentDecks={Common:['EQ077'],Rare:['EQ005']};
 initial.equipped.Aldric.Weapon='EQ003';
 initial.lootDeck=['LT052','LT052','LT052','LT073','LT073','LT073','LT075','LT119'];
 initial.lyra.x=3;
 let host,owner,peer;
 const read=async()=>JSON.parse(await fs.readFile(file,'utf8')).state.game;
 const state=async()=>(await peer.state()).data.game;
 const held=g=>Object.fromEntries(disguiseMaterials.map(([id])=>[id,g.inventory.Aldric.filter(row=>row.id===id)
  .reduce((total,row)=>total+row.qty,0)]));
 const stock=g=>Object.fromEntries(disguiseMaterials.map(([id])=>[id,g.lootDeck.reduce((total,row)=>
  total+(row===id?1:row.id===id?row.qty:0),0)]));
 const resources=g=>({held:held(g),stock:stock(g),gold:g.gold,discard:g.lootDiscard,partyQuestItems:g.partyQuestItems});
 const checkpointState=g=>({resources:resources(g),inventory:g.inventory,equipped:g.equipped,lootDeck:g.lootDeck,
  equipmentDecks:g.equipmentDecks,prisoners:q006.snapshot(g),chief:g[q004.chiefField],
  earnedQuests:(g.campaign.history||[]).filter(row=>['Q004','Q006'].includes(row.quest))});
 const rpc=async(type,op,id,extra={},actor=owner)=>{
  const current=(await actor.state()).data.game;
  const at=actor.send(type,{id,op,hero:actor===owner?'Aldric':'Lyra',round:current.round,
   questEpoch33626:current.questTransitionAuthority33626.epoch,...extra});
  const reply=await actor.wait(at,packet=>packet.data?.id===id&&[`${type}_ACK`,`${type}_REJECTED`].includes(packet.type));
  assert.equal(reply.type,`${type}_ACK`,`${id}: ${reply.data.reason}`);
  return reply.data;
 };
 const openingTurn=(g,round,at,hero='Aldric')=>{
  const branch=hero==='Aldric'?g.hero:g.lyra;
  Object.assign(g,{round,phase:'Hero Phase',activeHero:hero,turnHero:hero,passedHeroes32521:{}});
  Object.assign(branch,{x:at,y:0});
  g.actions=hero==='Aldric'?3:0;g.lyra.actions=hero==='Lyra'?3:0;
  g.roomAuthority3300={version:'3.36.21',round,phase:'Hero Phase',turnHero:hero,
   started:{Aldric:hero==='Aldric',Lyra:hero==='Lyra'},actions:{Aldric:g.actions,Lyra:g.lyra.actions},
   startSeqByHero:{Aldric:hero==='Aldric'?round:0,Lyra:hero==='Lyra'?round:0},passed:{Aldric:false,Lyra:false},
   activationSeq:round,seq:round};
 };
 const open=async()=>{
  host=await startHost(dir,port);
  owner=await connect(port,'Aldric',owner?.token);players.push(owner);
  peer=await connect(port,'Lyra',peer?.token);players.push(peer);
 };
 const checkpoint=async(recover,reason)=>{
  const before=checkpointState(await state());
  owner.socket.terminate();peer.socket.terminate();await stopHost(host);
  const save=JSON.parse(await fs.readFile(file,'utf8'));
  assert.deepEqual(checkpointState(save.state.game),before);
  recover(save.state.game);
  assert.deepEqual(checkpointState(save.state.game),before);
  assert.equal(save.state.game.campaign.instanceId32537,initial.campaign.instanceId32537);
  await fs.writeFile(file,JSON.stringify(save));
  await open();
  assert.deepEqual(checkpointState(await state()),before);
  t.diagnostic(reason);
 };
 const defeat=async(key,enemyId,id)=>{
  const g=await state(),enemy=g.tiles[key].enemies.find(enemy=>(enemy.enemyId??enemy.workbookId)===enemyId);
  assert.equal(enemy.hp,1);
  const attack={eventId:`${id}-hit`,attackerId:'Aldric',isAttack:true,weaponAttack:true,melee:true,damageType:'Physical'};
  const beforeState=structuredClone(enemy.enemyState1074||{}),incoming=4;
  const hit=W.damageEnemy(g,enemy,incoming,attack);
  assert.equal(hit.defeated,true);
  await rpc('TURN_COMMAND','ADJUST_ACTIONS',`${id}-pay`,{delta:-1,combatPending33621:true});
  await rpc('COMBAT_COMMAND',null,id,{sourceHash1074:W.C.source.sha256,
   changes:[{enemyId:enemy.roomEnemyId3301,hpDelta:-hit.damage,remove:true}],enemyEvents1074:[{
    enemyId:enemy.roomEnemyId3301,incoming,afterDamage:hit.damage,attack,beforeState}]});
 };
 const search=async(tileKey,id)=>{
  const drawn=await rpc('EXPLORATION_COMMAND','SEARCH_DRAW',`draw-${id}`,{tileKey,eligibleCardIds:[id]});
  assert.equal(drawn.result.pending.card.id,id);
  return rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',`resolve-${id}`);
 };
 const begin=async(quest,pool)=>{
  const current=await owner.state(),proposed=structuredClone(current.data),next=proposed.game;
  assert.equal(transition.available(current.data.game,quest),true);
  Object.assign(next,transition.canonicalResources(current.data.game,quest).values);
  Object.assign(next,{round:1,phase:'Hero Phase',hero:{x:0,y:0}});
  Object.assign(next.lyra,{x:0,y:0});
  next.tiles={'0,0':{...openedTile('L000','Stonebrook','Village',['Settlement','Safe Haven','Civilized'],{N:1,E:1,S:1,W:1}),
   can:['Forest','Road','River','Meadow']}};
  next.pool=pool.map(id=>structuredClone(byLocation.get(id)));
  const fromQuest=next.campaign.currentQuest;
  Object.assign(next.campaign,{currentQuest:quest,downtime:false,genericQuest:{id:quest,resolved:false,counters:{},flags:{}}});
  const id=`begin-${quest}`,at=owner.send('QUEST_TRANSITION_33626',{
   id,quest,fromQuest,baseRevision:current.revision,questEpoch33626:next.questTransitionAuthority33626.epoch,state:proposed});
  const reply=await owner.wait(at,p=>p.data?.id===id&&p.type.startsWith('QUEST_TRANSITION_'));
  assert.equal(reply.type,'QUEST_TRANSITION_ACK_33626',reply.data.reason);
  assert.equal((await state()).campaign.currentQuest,quest);
 };
 const html=await fs.readFile(path.resolve(__dirname,'../public/index.html'),'utf8');
 const locationStart=html.indexOf('const LOCS=['),locationEnd=html.indexOf('];',locationStart);
 const context=vm.createContext({window:{},document:{addEventListener(){}}});
 vm.runInContext(html.slice(locationStart,locationEnd+2),context);
 vm.runInContext(await fs.readFile(path.resolve(__dirname,'../public/core-locations-3363.js'),'utf8'),context);
 const byLocation=new Map(vm.runInContext('LOCS',context).map(row=>[row.id,row]));
 const explore=async(location,x,y,direction)=>{
  const before=await state(),tile=before.pool.find(row=>row.id===location);
  assert.ok(tile);
  const option=scoutKit.legalPlacements(before,'Aldric',tile,direction).find(row=>row.x===x&&row.y===y);
  assert.ok(option,`No legal ${direction} placement for ${location}`);
  const drawn=await rpc('EXPLORATION_COMMAND','EXPLORE_DRAW',`draw-${before.campaign.currentQuest}-${location}`,{validTileIds:[location]});
  assert.equal(drawn.result.pending.tile.id,location);
  const placed=await rpc('EXPLORATION_COMMAND','EXPLORE_PLACE',`place-${before.campaign.currentQuest}-${location}`,{
   tileId:location,...option});
  assert.equal(placed.result.placed.tile.id,location);
 };
 const closeAftermath=async quest=>{
  const before=await owner.state(),next=structuredClone(before.data),campaign=next.game.campaign;
  assert.equal(campaign.afterQuestExplore32920.active,true);
  assert.equal(campaign.currentQuest,quest);
  campaign.afterQuestExplore32920.active=false;
  (campaign.afterQuestExploreDismissed32920??={})[quest]=true;
  campaign.downtime=true;
  const packet=await owner.wait(owner.send('GAME_PATCH_3322',{baseRevision:before.revision,state:next,
   questEpoch33626:next.game.questTransitionAuthority33626.epoch}),p=>p.type==='STATE'||p.type==='GAME_PATCH_REJECTED_3322');
  assert.equal(packet.type,'STATE',packet.data.reason);
  assert.equal((await state()).campaign.downtime,true);
 };
 const move=async(actor,from,to,id)=>{
  const hero=actor===owner?'Aldric':'Lyra';
  await rpc('TURN_COMMAND','ADJUST_ACTIONS',`${id}-cost`,{delta:-1,reason:'move'},actor);
  await rpc('HERO_COMMAND',null,id,{sourceHash1074:W.C.source.sha256,changes:[{hero,to:{x:to,y:0}}],
   enemyMoves1074:[{hero,fromKey:`${from},0`,toKey:`${to},0`,forced:false,ordinaryPaid1061:true,surcharge:0,entryHpDelta:0}]},actor);
 };
 try{
  openingTurn(initial,1,1);
  await fs.writeFile(file,JSON.stringify({state:{game:initial,adventureStarted32723:true}}));
  await open();
  assert.deepEqual(held(await state()),{LT073:0,LT075:0,LT052:0});
  assert.deepEqual(stock(await state()),{LT073:3,LT075:1,LT052:3});
  t.diagnostic('Opening save skips Q001 and starts Q002 after the Woodland Clearing Reveal and entry. Printed card order and attainable Encounter severities are controlled for the fixture.');
  const hunt=await rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW','draw-hunt',{
   source:'First Visit',origin:{x:1,y:0,firstVisitTileKey:woods}});
  const pendingHunt=hunt.result.pending;
  assert.equal(pendingHunt.card.uid,'hunt-en025');assert.equal(pendingHunt.severity,1);
  await rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE','resolve-hunt',{encounterSerial33621:pendingHunt.encounterSerial33621});
  assert.deepEqual((await state()).tiles[woods].enemies.map(enemy=>enemy.workbookId).sort(),['E001','E020']);
  await checkpoint(g=>{
   openingTurn(g,2,1);
   for(const enemy of g.tiles[woods].enemies)enemy.hp=1;
  },'Q002 Hunt checkpoint skips the nonlethal combat before the final paid Wolf and Raider Attacks.');
  await defeat(woods,'E020','hunt-wolf');
  assert.deepEqual(held(await state()),{LT073:0,LT075:0,LT052:0});
  await defeat(woods,'E001','hunt-raider');
  assert.deepEqual(held(await state()),{LT073:0,LT075:1,LT052:0});
  const huntAward=Object.values((await read()).beastEncounterRewards1061)[0];
  assert.deepEqual(huntAward.reward,{choice:'loot',gold:35,lootIds:['LT075']});

  await checkpoint(g=>openingTurn(g,3,2),'Q002 checkpoint resumes after travel, Reveal and First Visit at Goblin Encampment.');
  const camp=(await search(encampment,'SD065')).result.pending;
  assert.equal(camp.card.uid,'camp-en009');assert.equal(camp.severity,5);
  await rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE','resolve-camp',{encounterSerial33621:camp.encounterSerial33621});
  assert.deepEqual(held(await state()),{LT073:2,LT075:1,LT052:0});
  assert.deepEqual(stock(await read()),{LT073:1,LT075:0,LT052:3});

  await checkpoint(g=>{
   openingTurn(g,4,3);
   Object.assign(g.campaign.q002,{caravanRevealed:true,caravanSetup1067:true,reinforcementCount:3,captainSpawned:true,
    captainDefeated:false,strongboxKeyClaimed:false,strongboxOpened:false,wagons:[1,2].map(id=>({id,x:3,y:0,supply:3,rescued:false,destroyed:false}))});
   g.tiles[caravan].enemies=[{...W.C.get('E006'),enemyId:'E006',hp:1,conditions:[]}];
  },'Q002 Caravan checkpoint skips travel, the earlier scripted reinforcements and nonlethal Captain combat. The wagons and final Captain defeat remain unsettled.');
  await defeat(caravan,'E006','caravan-captain');
  assert.deepEqual((await state()).partyQuestItems,['LT119']);
  const strongbox=await rpc('MECHANICS_COMMAND','OPEN_Q002_STRONGBOX','paid-strongbox');
  assert.deepEqual(strongbox.result,{itemId:'LT052',cost:1,strongboxOpened:true});
  assert.deepEqual(held(await state()),{LT073:2,LT075:1,LT052:1});
  await checkpoint(g=>openingTurn(g,5,1),'Q002 checkpoint resumes after returning to Woodland Clearing. The unique Caravan Manifest Search has not been triggered.');
  const offer=await search(woods,'SD080');
  assert.equal(offer.result.lostMerchant1061.opened,true);
  const market=await state(),bought=await rpc('MECHANICS_COMMAND','MERCHANT_BUY','paid-linen',{
   itemId:'LT052',kind:'loot',baseResourceSeq:market.resourceAuthority3310.seq,quotedPrice:0});
  assert.equal(bought.result.price,0);
  for(const actual of [await state(),await read()]){
   assert.deepEqual(held(actual),Object.fromEntries(disguiseMaterials));
   assert.deepEqual(stock(actual),{LT073:1,LT075:0,LT052:1});
   assert.equal(actual.campaign.q002.strongboxOpened,true);
   assert.equal(actual.activeMerchant.closed,true);
  }

  await checkpoint(g=>{
   const skipped=[{quest:'Q002',event:'WE001',day:2},{quest:'Q003',event:'WE001',day:3}]
    .map(row=>({...row,outcome:'Completed'}));
   const campaign=g.campaign;
   campaign.history.push(...skipped);
   Object.assign(campaign,{currentQuest:'Q003',lastQuestOutcome:skipped.at(-1),day:4,downtime:true,
    questStatus:{Q001:'Completed',Q002:'Completed',Q003:'Completed',Q004:'Available',Q005:'Available',Q006:'Available'},
    professionMastery3280:{Blacksmithing:3},professionCraftedThisDowntime3280:{},serviceAccess:{L000:true}});
  },'Checkpoint skips the Q002 wagon escorts, the optional Q003 Beacon quest and three earlier Blacksmithing craft Downtimes. The separate Oak Timber and Hide for the fourth craft were held in the opening save.');
  const early=await owner.state(),earlyGame=early.data.game;
  const advanced=await owner.wait(owner.send('WORLD_EVENT_ADVANCE_33627',{id:'advance-to-war-bands',
   fromEvent:'WE001',fromQuest:'Q003',baseRevision:early.revision,questEpoch33626:earlyGame.questTransitionAuthority33626.epoch}),
   p=>p.data?.id==='advance-to-war-bands'&&p.type.startsWith('WORLD_EVENT_ADVANCE_'));
  assert.equal(advanced.type,'WORLD_EVENT_ADVANCE_ACK_33627',advanced.data.reason);
  assert.equal((await state()).campaign.activeEvent,'WE002');
  const q004Pool=['L001','L002','L003','L006','L007','L010','L019','L022','L043','L045'];
  await begin('Q004',q004Pool);
  await rpc('TURN_COMMAND','CLAIM_TURN','q004-first-turn');
  assert.equal((await state()).pool.some(tile=>tile.id==='L019'),false);
  await explore('L003',0,-1,'N');
  await explore('L002',0,1,'S');
  await explore('L010',1,0,'E');
  const trail=await state();
  assert.equal(trail.campaign.genericQuest.counters.trails,3);
  assert.equal(trail.pool.filter(tile=>tile.id==='L019').length,1);

  await checkpoint(g=>{
   openingTurn(g,2,0);
   g.tiles['1,0'].enemies=[];
   g.tiles['1,0'].revealResolved=true;g.tiles['1,0'].visited=true;
  },'Q004 checkpoint clears the Goblin Encampment defenders and First Visit before the paid approach to War Camp.');
  await move(owner,0,1,'q004-approach-camp');
  await explore('L019',2,0,'E');
  const chiefRecord=(await state())[q004.chiefField];
  assert.ok(chiefRecord?.uid);
  await checkpoint(g=>{
   openingTurn(g,3,2);
   const camp=g.tiles['2,0'];
   camp.enemies=camp.enemies.filter(enemy=>(enemy.enemyId??enemy.workbookId)==='E010');
   camp.enemies[0].hp=1;
   camp.revealResolved=true;camp.visited=true;
  },'Q004 checkpoint skips entering War Camp and prior nonlethal combat. The bound War Chief is still alive.');
  await defeat('2,0','E010','defeat-authored-q004-chief');
  await peer.wait(peer.send('REQUEST_STATE',{}),p=>['STATE','ROOM_STATE'].includes(p.type)&&p.data.game.campaign.questStatus.Q004==='Completed');
  const q004Victory=await state();
  assert.equal(q004Victory[q004.chiefField].uid,chiefRecord.uid);
  assert.ok(q004Victory[q004.chiefField].defeat);
  assert.ok(Object.values(questRewards.receipts(q004Victory)).some(row=>row.quest==='Q004'));

  await checkpoint(g=>openingTurn(g,4,0),'Q004 Aftermath checkpoint returns the crafter to Stonebrook, with the authentic victory intact.');
  await closeAftermath('Q004');
  const practice=await state(),practiceToken=legacy.token(practice),practiceEpoch=practice.questTransitionAuthority33626.epoch;
  const practiceActivity=await owner.command({id:'fourth-craft-activity',token:practiceToken,questEpoch33626:practiceEpoch,
   op:'ACTIVITY',type:'Craft'});
  assert.equal(practiceActivity.type,'DOWNTIME_COMMAND_ACK',practiceActivity.data.reason);
  const buckle=await owner.command({id:'fourth-blacksmithing-craft',token:practiceToken,questEpoch33626:practiceEpoch,
   op:'CRAFT_RECIPE',type:'CraftRecipe',recipeId:'CR007'});
  assert.equal(buckle.type,'DOWNTIME_COMMAND_ACK',buckle.data.reason);
  const craftedPractice=await state();
  assert.deepEqual(buckle.data.result.materials.map(({id,qty})=>[id,qty]),[['LT041',2],['LT049',1]]);
  assert.equal(buckle.data.result.goldSpent,8);
  assert.equal(craftedPractice.campaign.professionMastery3280.Blacksmithing,3);
  assert.equal(craftedPractice.campaign.professionCraftedThisDowntime3280.Blacksmithing,true);
  assert.deepEqual(held(craftedPractice),Object.fromEntries(disguiseMaterials));
  const earned=resources(craftedPractice);
  const q006Pool=['L001','L003','L006','L010','L017','L019','L020','L023','L024','L043'];
  await begin('Q006',q006Pool);
  assert.deepEqual(resources(await state()),earned);
  assert.equal((await state()).campaign.professionMastery3280.Blacksmithing,4);
  await rpc('TURN_COMMAND','CLAIM_TURN','q006-first-turn');
  await explore('L010',1,0,'E');
  await checkpoint(g=>{
   openingTurn(g,2,0);
   g.tiles['1,0'].revealResolved=true;g.tiles['1,0'].visited=true;
  },'Q006 checkpoint resumes after the Encampment Reveal and First Visit before the required connected Explore.');
  await move(owner,0,1,'q006-enter-encampment');
  await explore('L019',2,0,'E');
  await checkpoint(g=>{
   openingTurn(g,3,1);
   g.tiles['2,0'].revealResolved=true;g.tiles['2,0'].visited=true;
  },'Q006 checkpoint resumes after the War Camp Reveal and First Visit, with the Pens still in the authored pool.');
  await move(owner,1,2,'q006-enter-camp');
  await explore('L023',3,0,'E');
  const penned=await state();
  assert.deepEqual(q006.snapshot(penned),{captive:6,rescued:0,executed:0,escorts:{},escorting:0,freed:0});
  const captain=penned.tiles['3,0'].enemies.find(enemy=>enemy.q006PrisonCaptain1061);
  assert.ok(captain?.roomEnemyId3301);

  await checkpoint(g=>{
   openingTurn(g,4,3);
   Object.assign(g.lyra,{x:3,y:0});
   const pens=g.tiles['3,0'];
   pens.enemies=pens.enemies.filter(enemy=>enemy.roomEnemyId3301===captain.roomEnemyId3301);
   pens.enemies[0].hp=1;
   pens.revealResolved=true;pens.visited=true;
  },'Q006 checkpoint resumes after the Pens arrival, other defenders and earlier combat. No Prisoner is freed; the bound Captain remains alive.');
  await defeat('3,0','E006','defeat-authored-q006-captain');
  const free=(actor,number)=>rpc('MECHANICS_COMMAND',q006.op,`paid-prisoner-${number}`,{tileKey:'3,0'},actor);
  const first=await free(owner,1),second=await free(owner,2);
  assert.deepEqual([first.result.cost,first.result.spawned,second.result.cost,second.result.spawned],[1,['E011'],1,[]]);
  assert.deepEqual(q006.snapshot(await state()),{captive:4,rescued:0,executed:0,escorts:{Aldric:2},escorting:2,freed:2});
  await checkpoint(g=>{
   openingTurn(g,5,3,'Lyra');
   g.tiles['3,0'].enemies=[];
  },'Q006 checkpoint skips combat with the authentic first-release Saboteur and resumes Lyra’s own turn at the Pens.');
  const third=await free(peer,3),fourth=await free(peer,4);
  assert.deepEqual([third.result.cost,third.result.spawned,fourth.result.cost,fourth.result.spawned],[1,['E002','E001'],1,[]]);
  assert.deepEqual(q006.snapshot(await state()),{captive:2,rescued:0,executed:0,escorts:{Aldric:2,Lyra:2},escorting:4,freed:4});
  await checkpoint(g=>{
   openingTurn(g,6,3);
   g.tiles['3,0'].enemies=[];
  },'Q006 checkpoint skips combat with the authentic third-release wave. Both escort Hero bindings remain in the same save.');
  for(const [index,hero] of [[0,'Aldric'],[1,'Lyra']]){
   if(index===1)await checkpoint(g=>openingTurn(g,8,3,'Lyra'),'Q006 resumes Lyra’s next activation from the same Prison Pens after Aldric delivers his two Prisoners.');
   const currentActor=hero==='Aldric'?owner:peer;
   await move(currentActor,3,2,`escort-${hero}-camp`);
   await move(currentActor,2,1,`escort-${hero}-encampment`);
   assert.equal(q006.snapshot(await state()).rescued,index*2);
   await checkpoint(g=>openingTurn(g,7+index*2,1,hero),`Q006 resumes ${hero}’s next turn at the Encampment. Their escort is still awaiting delivery.`);
   await move(hero==='Aldric'?owner:peer,1,0,`escort-${hero}-stonebrook`);
   if(index===0)assert.deepEqual(q006.snapshot(await state()),{captive:2,rescued:2,executed:0,escorts:{Lyra:2},escorting:2,freed:4});
  }
  await peer.wait(peer.send('REQUEST_STATE',{}),p=>['STATE','ROOM_STATE'].includes(p.type)&&p.data.game.campaign.questStatus.Q006==='Completed');
  const settledQ006=await state();
  assert.equal(settledQ006.campaign.genericQuest.counters.rescued,4);
  assert.equal(settledQ006.campaign.day,3);
  assert.equal(settledQ006.gold,earned.gold+75);
  assert.ok(Object.values(questRewards.receipts(settledQ006)).some(receipt=>receipt.quest==='Q006'));
  await closeAftermath('Q006');
  const postQ006=await state();
  assert.equal(postQ006.campaign.downtime,true);
  assert.deepEqual(held(postQ006),Object.fromEntries(disguiseMaterials));

  const token=legacy.token(postQ006),questEpoch33626=postQ006.questTransitionAuthority33626.epoch;
  const choose=await owner.command({id:'earned-kit-activity',token,questEpoch33626,op:'ACTIVITY',type:'Craft'});
  assert.equal(choose.type,'DOWNTIME_COMMAND_ACK',choose.data.reason);
  const craft={id:'craft-earned-kit',token,questEpoch33626,op:'CRAFT_RECIPE',type:'CraftRecipe',recipeId:'CR165'};
  const crafted=await owner.command(craft);
  assert.equal(crafted.type,'DOWNTIME_COMMAND_ACK',crafted.data.reason);
  assert.deepEqual(crafted.data.result.materials.map(({id,qty})=>[id,qty]),disguiseMaterials);
  assert.equal((await owner.command(craft)).data.duplicate,true);
  for(const current of [await state(),await read()]){
   assert.deepEqual(current.hero,{x:0,y:0});assert.equal(current.actions,postQ006.actions);
   assert.deepEqual(held(current),{LT073:0,LT075:0,LT052:0});
   assert.deepEqual(current.partyQuestItems,[disguiseRules.disguise]);
   assert.equal(current.gold,postQ006.gold-25);
   assert.deepEqual(stock(current),{LT073:1,LT075:0,LT052:1});
   assert.deepEqual(current.lootDiscard,[...postQ006.lootDiscard,...disguiseMaterials.flatMap(([id,qty])=>Array(qty).fill(id))]);
  }
  const q005Pool=['L001','L003','L006','L007','L010','L017','L019','L036','L043'];
  await begin('Q005',q005Pool);
  assert.deepEqual((await state()).partyQuestItems,[disguiseRules.disguise]);
  await checkpoint(g=>{
   openingTurn(g,2,1);
   g.tiles['1,0']=openedTile('L010','Goblin Encampment','Forest',['Outdoor','Goblin Camp'],{N:1,E:1,S:1,W:1});
   g.tiles['1,0'].enemies=[{...W.C.get('E001'),enemyId:'E001',conditions:[]}];
   g.tiles['2,0']=openedTile('L019','Goblin War Camp','Camp',['Outdoor','Goblin Stronghold'],{N:1,E:1,S:1,W:1});
   g.pool=g.pool.filter(row=>!['L010','L019'].includes(row.id));
   assert.equal(disguiseRules.revealQ005Camp(g,'2,0',{makeEnemy:id=>({...W.C.get(id),enemyId:id,conditions:[]})}).changed,true);
  },'Q005 checkpoint skips travel and the camp Reveal interaction, using the production Reveal setup. No Supply Crate or defender has been removed.');
  const ready=await state(),kitMove={fromKey:'1,0',toKey:'2,0',quotedCost:1,activationSeq:ready.roomAuthority3300.activationSeq};
  const use=()=>rpc('MECHANICS_COMMAND',disguiseRules.disguiseMoveOp,'use-earned-kit',kitMove);
  const moved=await use();
  assert.deepEqual([moved.result.cost,moved.result.from,moved.result.to],[1,'1,0','2,0']);
  assert.equal((await use()).duplicate,true);
  const enemiesAt=(g,key)=>g.tiles[key].enemies.map(enemy=>({id:enemy.roomEnemyId3301,hp:enemy.hp,conditions:enemy.conditions}));
  const checkMove=current=>{
   assert.deepEqual(current.hero,{x:2,y:0});assert.equal(current.actions,2);
   assert.deepEqual(current.partyQuestItems,[]);
   assert.deepEqual(stock(current),{LT073:1,LT075:0,LT052:1});
   assert.equal(current.campaign.genericQuest.counters.crates,4);
   for(const key of ['1,0','2,0'])assert.deepEqual(enemiesAt(current,key),enemiesAt(ready,key));
  };
  checkMove(await state());checkMove(await read());
  owner.socket.terminate();peer.socket.terminate();await stopHost(host);await open();
  checkMove(await state());
  assert.equal((await use()).duplicate,true);
 }finally{
  for(const player of players)player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir,{recursive:true,force:true});
 }
});

test('CR165 uses the printed Workbench, recipe and Q004 victory unlock',()=>{
 const game=disguiseCraftFixture(),recipe=legacy.recipe('CR165');
 assert.deepEqual([recipe.profession,recipe.tool,recipe.actions,recipe.gold,recipe.tier,recipe.result,recipe.unlock],
  ['Tailoring','Workbench',3,25,'III','Goblin Disguise Kit','Complete Q004']);
 assert.deepEqual(recipe.materials.map(({id,qty})=>[id,qty]),disguiseMaterials);
 const unfinished=structuredClone(game);unfinished.campaign.questStatus.Q004='Available';
 assert.match(legacy.craftState(unfinished,'Aldric','CR165').error,/Unlock: Complete Q004/);
 assert.equal(legacy.craftState(game,'Aldric','CR165').error,undefined);
});

test('Stonebrook Workbench requires Q004 and provides other eligible recipes in existing post-Q006 saves',()=>{
 const game=disguiseCraftFixture(),quest=require('../public/quest-transition-rules-33626.js');
 delete game.campaign.masterworksDowntime1061;
 delete game.campaign.masterworksDowntimeAuthority1061;
 assert.equal(quest.available(game,'Q005'),true);
 assert.equal(quest.available(game,'Q006'),false);
 assert.equal(quest.available({...game,campaign:{...game.campaign,currentQuest:'Q004',day:2,
  questStatus:{Q004:'Completed'}}},'Q006'),true);
 game.inventory.Aldric=[item('LT049',3),item('LT052',1)];
 game.equipmentDecks.Common=['EQ082'];
 const unlocked=trial=>legacy.availableTool(trial,'Aldric','Workbench');
 assert.equal(unlocked(game)?.id,'L000');
 for(const change of [
  trial=>{trial.campaign.questStatus.Q004='Available'},
  trial=>{trial.campaign.downtime=false},
  trial=>{trial.campaign.serviceAccess.L000=false},
  trial=>{trial.campaign.facilityChanges={L000:{disabled:['Workbench']}}},
  trial=>{trial.tiles['0,0'].enemies=[{enemyId:'E001',hp:3}]},
  trial=>{trial.tiles['0,0'].revealed=false},
  trial=>{trial.tiles['0,0'].id='L001'},
 ]){
  const trial=structuredClone(game);change(trial);
  assert.equal(unlocked(trial),null);
 }
 const before=structuredClone(game.hero), paid=legacy.craft(game,'Aldric','CR043');
 assert.equal(paid.error,undefined);
 assert.equal(game.gold,45);
 assert.deepEqual(game.hero,before);
 assert.deepEqual(game.equipmentDecks.Common,[]);
 assert.deepEqual(game.inventory.Aldric,[{key:'equipment:EQ082',kind:'equipment',id:'EQ082',qty:1}]);
});

for(const spec of [
 {id:'CR043',result:'EQ082',tier:'I',time:3,price:15,rarity:'Common',sentinel:'EQ001',donor:'EQ101',material:'LT049',support:'LT052'},
 {id:'CR046',result:'EQ083',tier:'II',time:4,price:32,rarity:'Uncommon',sentinel:'EQ089',donor:'EQ084',material:'LT051',support:'LT038'},
])test(`${spec.id} spends its last salvaged input on one stocked Ironhaven Workbench result`,{timeout:20000},async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-stocked-leather-workbench-'));
 const port=await reservePort(),file=path.join(dir,`${room}.json`),game=fixture(),players=[];
 const equipment=id=>({key:`equipment:${id}`,kind:'equipment',id,qty:1});
 const ingredients=[[spec.material,3],[spec.support,1]];
 const recipe=legacy.recipe(spec.id);
 assert.deepEqual([recipe.profession,recipe.tool,recipe.tier,recipe.actions,recipe.gold,recipe.resultId],
  ['Leatherworking','Workbench',spec.tier,spec.time,spec.price,spec.result]);
 assert.deepEqual(recipe.materials.map(({id,qty})=>[id,qty]),ingredients);

 game.actions=2;
 game.campaign.professionMastery3280.Blacksmithing=spec.tier==='I'?0:2;
 game.inventory.Aldric=[item(spec.material,2),item(spec.support,1),equipment(spec.donor)];
 game.lootDeck=[spec.material,'LT031'];
 game.equipmentDecks={Uncommon:[],Rare:['EQ103'],[spec.rarity]:[spec.sentinel,spec.result]};
 await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
 let host;
 try{
  host=await startHost(dir,port);
  const owner=await connect(port,'Aldric'),peer=await connect(port,'Lyra');
  players.push(owner,peer);
  const read=async()=> (await peer.state()).data.game;
  const initial=await read();
  const [donor]=salvage.options(initial,'Aldric');
  assert.ok(donor,'The held donor and finite output must be offered for Salvage.');
  assert.deepEqual([donor.itemId,donor.materialId,donor.quantity],[spec.donor,spec.material,1]);
  const salvaged=await owner.command({id:'salvage-third-hide',type:'DT09',token:prep.token(initial),itemRef:donor.itemRef});
  assert.equal(salvaged.type,'DOWNTIME_COMMAND_ACK',salvaged.data.reason);
  const earned=await read();
  assert.deepEqual(earned.inventory.Aldric,[item(spec.material,3),item(spec.support,1)]);
  assert.ok(!earned.lootDeck.includes(spec.material));
  assert.deepEqual(Object.values(earned.equipmentDecks).flat().filter(id=>id===spec.donor),[spec.donor]);
  assert.equal(earned.gold,initial.gold);
  assert.equal(earned.actions,initial.actions);

  const token=legacy.token(earned);
  const craft={id:'craft-stashed-hide',op:'CRAFT_RECIPE',type:'CraftRecipe',token,recipeId:spec.id};
  assert.match((await owner.command({...craft,id:'before-craft-activity'})).data.reason,/Choose Craft/);
  const activity=await owner.command({id:'choose-leatherworking',op:'ACTIVITY',type:'Craft',token});
  assert.equal(activity.type,'DOWNTIME_COMMAND_ACK',activity.data.reason);
  const ready=await read();
  assert.equal(legacy.availableTool(ready,'Aldric','Workbench')?.id,'L088');
  assert.equal(legacy.availableTool(ready,'Lyra','Workbench'),null);
  for(const [mutate,reason] of [
   [trial=>{trial.campaign.facilityChanges={L088:{disabled:['Workbench']}}},/Requires Workbench/],
   [trial=>{trial.gold=spec.price-1},/Gold/],
   [trial=>{trial.inventory.Aldric[0].qty=2},/Missing/],
   [trial=>{trial.equipmentDecks[spec.rarity]=[spec.sentinel]},/requires an available card/i],
   ...(spec.tier==='II'?[[trial=>{trial.campaign.professionMastery3280.Blacksmithing=0},/Blacksmithing Tier II/]]:[]),
  ]){
   const trial=structuredClone(ready);mutate(trial);
   const unchanged=structuredClone(trial);
   assert.match(legacy.craft(trial,'Aldric',spec.id).error,reason);
   assert.deepEqual(trial,unchanged);
  }
  assert.match((await peer.command({...craft,hero:'Aldric'})).data.reason,/own connected Hero/);
  await fs.mkdir(file+'.tmp');
  try{
   assert.match((await owner.command(craft)).data.reason,/could not be saved/);
   assert.deepEqual(await read(),ready);
  }finally{await fs.rmdir(file+'.tmp');}
  const accepted=await owner.command(craft);
  assert.equal(accepted.type,'DOWNTIME_COMMAND_ACK',accepted.data.reason);
  assert.equal(accepted.data.result.goldSpent,spec.price);
  assert.deepEqual(accepted.data.result.materials.map(({id,qty})=>[id,qty]),ingredients);
  const verify=settled=>{
   assert.deepEqual(settled.inventory.Aldric,[equipment(spec.result)]);
   assert.deepEqual(settled.equipmentDecks[spec.rarity],[spec.sentinel]);
   assert.deepEqual(settled.lootDiscard,[...ready.lootDiscard,spec.material,spec.material,spec.material,spec.support]);
   assert.equal(settled.gold,ready.gold-spec.price);
   for(const field of ['actions','equipped','lootDeck'])assert.deepEqual(settled[field],ready[field],field);
  };
  verify(await read());
  for(const player of players)player.socket.terminate();
  await stopHost(host);host=await startHost(dir,port);
  const rejoined=await connect(port,'Aldric',owner.token);players.push(rejoined);
  assert.equal((await rejoined.command(craft)).data.duplicate,true);
  verify((await rejoined.state()).data.game);
  verify(JSON.parse(await fs.readFile(file,'utf8')).state.game);
 }finally{
  for(const player of players)player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir,{recursive:true,force:true});
 }
});

test('Q006 credits the fourth Prisoner only after the authenticated freeing Hero escorts them to Stonebrook',{timeout:30000},async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-q006-prisoner-room-')),players=[];
 const rules=require('../public/q006-prisoners-1061.js'),W=require('../public/enemy-world-v1074.js');
 const port=await reservePort(),file=path.join(dir,`${room}.json`),game=fixture();
 const tile=(id,name,edges)=>({id,name,edges,revealed:true,visited:true,enemies:[]});
 game.tiles={'0,0':tile('L000','Stonebrook',{E:1}),'1,0':tile('L010','Goblin Encampment',{E:1,W:1}),
  '2,0':tile('L019','Goblin War Camp',{E:1,W:1}),'3,0':tile('L023','Prison Pens',{W:1})};
 Object.assign(game,{round:1,hero:{x:3,y:0},actions:3});
 Object.assign(game.lyra,{x:3,y:0});
 Object.assign(game.campaign,{currentQuest:'Q006',activeEvent:'WE002',day:2,downtime:false,history:[],lastQuestOutcome:null,
  questStatus:{Q006:'Available'},genericQuest:{id:'Q006',resolved:false,flags:{pens:true},
   counters:{captive:3,freed:3,rescued:3,executed:0}}});
 game.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:'Aldric',
  started:{Aldric:true,Lyra:false},actions:{Aldric:3,Lyra:0},startSeqByHero:{Aldric:1,Lyra:0},
  passed:{Aldric:false,Lyra:false},activationSeq:1,seq:4};
 let host,actor,peer;
 const canonical=async()=>(await peer.state()).data.game;
 const saved=async()=>JSON.parse(await fs.readFile(file,'utf8')).state.game;
 const rpc=async(player,type,op,id,fields={})=>{
  const current=(await player.state()).data.game;
  const request={id,op,hero:player===actor?'Aldric':'Lyra',round:current.round,
   questEpoch33626:current.questTransitionAuthority33626.epoch,...fields};
  return player.wait(player.send(type,request),packet=>packet.data?.id===id&&[`${type}_ACK`,`${type}_REJECTED`].includes(packet.type));
 };
 const command=(player,id,fields={})=>rpc(player,'MECHANICS_COMMAND',rules.op,id,{tileKey:'3,0',...fields});
 const checkFollowing=g=>{
  assert.deepEqual(rules.snapshot(g),{captive:2,rescued:3,executed:0,escorts:{Aldric:1},escorting:1,freed:4});
  assert.equal(g.campaign.questStatus.Q006,'Available');
 };
 const move=async(from,to,id)=>{
  const paid=await rpc(actor,'TURN_COMMAND','ADJUST_ACTIONS',`${id}-cost`,{delta:-1,reason:'move'});
  assert.equal(paid.type,'TURN_COMMAND_ACK',paid.data.reason);
  const stepped=await rpc(actor,'HERO_COMMAND',null,id,{sourceHash1074:W.C.source.sha256,
   changes:[{hero:'Aldric',to:{x:to,y:0}}],enemyMoves1074:[{hero:'Aldric',fromKey:`${from},0`,toKey:`${to},0`,
    forced:false,ordinaryPaid1061:true,surcharge:0,entryHpDelta:0}]});
  assert.equal(stepped.type,'HERO_COMMAND_ACK',stepped.data.reason);
 };
 try{
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  actor=await connect(port,'Aldric');peer=await connect(port,'Lyra');players.push(actor,peer);
  assert.equal((await command(peer,'foreign-release',{hero:'Aldric'})).type,'MECHANICS_COMMAND_REJECTED');
  assert.equal((await command(peer,'off-turn-release')).type,'MECHANICS_COMMAND_REJECTED');
  assert.match((await command(actor,'wrong-pens',{tileKey:'2,0'})).data.reason,/current captive/);
  await fs.mkdir(file+'.tmp');
  try{
   const failed=await command(actor,'fourth-release');
   assert.equal(failed.type,'MECHANICS_COMMAND_REJECTED');assert.match(failed.data.reason,/could not be saved/);
   assert.equal(rules.snapshot(await canonical()).captive,3);
   assert.equal((await canonical()).actions,3);
  }finally{await fs.rmdir(file+'.tmp');}
  const released=await command(actor,'fourth-release');
  assert.equal(released.type,'MECHANICS_COMMAND_ACK',released.data.reason);
  assert.equal(released.data.turn.actions.Aldric,2);
  checkFollowing(await canonical());checkFollowing(await saved());
  assert.equal((await command(actor,'fourth-release')).data.duplicate,true);
  const forged=await actor.state(),forgedGame=structuredClone(forged.data),c=forgedGame.game.campaign;
  Object.assign(c,{lastQuestOutcome:{quest:'Q006',outcome:'Completed',day:2},downtime:true,day:3});
  c.questStatus.Q006='Completed';c.genericQuest.resolved=true;c.genericQuest.counters.rescued=4;
  c.history.push({...c.lastQuestOutcome,event:'WE002'});
  const denied=await actor.wait(actor.send('GAME_PATCH_3322',{state:forgedGame,baseRevision:forged.revision,questEpoch33626:epoch}),
   p=>p.type==='GAME_PATCH_REJECTED_3322');
  assert.match(denied.data.reason,/Escort four Prisoners/);
  actor.socket.terminate();peer.socket.terminate();await stopHost(host);host=await startHost(dir,port);
  actor=await connect(port,'Aldric',actor.token);peer=await connect(port,'Lyra',peer.token);players.push(actor,peer);
  checkFollowing(await canonical());
  await move(3,2,'escort-leaves-pens');
  checkFollowing(await canonical());
  const turn=(await actor.state()).data.game.roomAuthority3300;
  if(turn.turnHero==='Aldric')assert.equal((await rpc(actor,'TURN_COMMAND','PASS','escort-end-aldric')).type,'TURN_COMMAND_ACK');
  assert.equal((await rpc(peer,'TURN_COMMAND','CLAIM_TURN','escort-lyra-turn')).type,'TURN_COMMAND_ACK');
  const start=actor.send('REQUEST_STATE',{}),peerStart=peer.send('REQUEST_STATE',{});
  assert.equal((await rpc(peer,'TURN_COMMAND','PASS','escort-end-lyra')).type,'TURN_COMMAND_ACK');
  const resolver=await Promise.race([actor.wait(start,p=>p.type==='ROUND_RESOLVE').then(p=>[actor,p]),
   peer.wait(peerStart,p=>p.type==='ROUND_RESOLVE').then(p=>[peer,p])]);
  const [worker,packet]=resolver,job=packet.data,phase=(await worker.state()).data;
  Object.assign(phase.game,{round:2,phase:'Hero Phase',activeHero:'Aldric',turnHero:'Aldric',passedHeroes32521:{}});
  const next=await worker.wait(worker.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,
   beforeDigest:job.beforeDigest,fromRound:1,state:phase}),p=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(p.type));
  assert.equal(next.type,'ROUND_RESOLVE_ACK',next.data.reason);
  const claimed=await rpc(actor,'TURN_COMMAND','CLAIM_TURN','escort-new-round');
  assert.equal(claimed.type,'TURN_COMMAND_ACK',claimed.data.reason);
  await move(2,1,'escort-through-encampment');
  checkFollowing(await canonical());
  await move(1,0,'escort-enters-stonebrook');
  const complete=await peer.wait(peer.send('REQUEST_STATE',{}),p=>['STATE','ROOM_STATE'].includes(p.type)&&
   p.data.game.campaign.questStatus.Q006==='Completed');
  for(const settled of [complete.data.game,await saved()]){
   assert.equal(settled.campaign.genericQuest.counters.rescued,4);
   assert.deepEqual(settled.campaign.genericQuest[rules.field].escorts,{});
   assert.equal(settled.campaign.lastQuestOutcome.quest,'Q006');
   assert.equal(settled.gold,game.gold+75);
  }
 }finally{
  for(const {socket} of players)socket.terminate();
  await stopHost(host);await fs.rm(dir,{recursive:true,force:true});
 }
});

test('Q006 validates the server-owned fourth execution before settling one saved failure',{timeout:30000},async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-q006-execution-room-')),players=[];
 const rules=require('../public/q006-prisoners-1061.js');
 const port=await reservePort(),file=path.join(dir,`${room}.json`),preload=path.join(dir,'execution-roll.cjs'),game=fixture();
 game.tiles={'0,0':{id:'L000',name:'Stonebrook',revealed:true,edges:{E:1},enemies:[]},
  '1,0':{id:'L023',name:'Prison Pens',revealed:true,edges:{W:1},enemies:[]}};
 Object.assign(game,{round:2,actions:3});Object.assign(game.lyra,{x:0,y:0,actions:0});
 Object.assign(game.campaign,{currentQuest:'Q006',activeEvent:'WE002',day:2,downtime:false,history:[],lastQuestOutcome:null,
  questStatus:{Q006:'Available'},genericQuest:{id:'Q006',resolved:false,flags:{pens:true},
   counters:{captive:3,freed:0,rescued:0,executed:3}}});
 game.roomAuthority3300={version:'3.36.21',round:2,phase:'Hero Phase',turnHero:'Aldric',
  started:{Aldric:true,Lyra:false},actions:{Aldric:3,Lyra:0},startSeqByHero:{Aldric:2,Lyra:0},
  passed:{Aldric:false,Lyra:false},activationSeq:2,seq:4};
 let child,actor,peer;
 const read=async()=>JSON.parse(await fs.readFile(file,'utf8')).state.game;
 const turn=(player,id,hero,op)=>player.wait(player.send('TURN_COMMAND',{id,hero,op,round:2,questEpoch33626:epoch}),
  p=>p.data?.id===id&&p.type.startsWith('TURN_COMMAND_'));
 const settle=(worker,job,state)=>worker.wait(worker.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,
  beforeDigest:job.beforeDigest,fromRound:job.round,state}),p=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(p.type));
 const ended=(snapshot,day)=>{
  const c=snapshot.game.campaign,previous={event:'WE002',quest:'Q006',outcome:'Failed',day};
  Object.assign(c,{day:day+1,downtime:true,lastQuestOutcome:previous});
  c.history.push(previous);
  c.genericQuest={id:'Q006',resolved:false,counters:{},flags:{}};
  Object.assign(snapshot.game,{round:1,phase:'Hero Phase',activeHero:'Aldric',hero:{x:0,y:0},passedHeroes32521:{}});
 };
 try{
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  await fs.writeFile(preload,`const crypto=require('node:crypto'),original=crypto.randomInt;
crypto.randomInt=function(a,b,...rest){return a===1&&b===7&&new Error().stack.includes('beginPhaseJob3320')?6:original.call(this,a,b,...rest);};`);
  child=await startHost(dir,port,preload);
  actor=await connect(port,'Aldric');peer=await connect(port,'Lyra');players.push(actor,peer);
  assert.equal((await turn(actor,'execution-pass-aldric','Aldric','PASS')).type,'TURN_COMMAND_ACK');
  assert.equal((await turn(peer,'execution-claim-lyra','Lyra','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const beforeJob=actor.send('REQUEST_STATE',{});
  assert.equal((await turn(peer,'execution-pass-lyra','Lyra','PASS')).type,'TURN_COMMAND_ACK');
  const round=(await actor.wait(beforeJob,p=>p.type==='ROUND_RESOLVE')).data;
  const projected=(await actor.state()).data,forged=structuredClone(projected);
  ended(forged,2);
  assert.match((await settle(actor,round,forged)).data.reason,/room must settle Q006/);
  Object.assign(projected.game,{round:3,phase:'Hero Phase',activeHero:'Aldric',turnHero:'Aldric',passedHeroes32521:{}});
  await fs.mkdir(file+'.tmp');
  try{
   const failed=await settle(actor,round,projected);
   assert.equal(failed.type,'ROUND_RESOLVE_REJECTED');assert.match(failed.data.reason,/Q006 Prisoner phase.*could not be saved/);
   assert.equal(rules.snapshot(await read()).executed,3);
  }finally{await fs.rmdir(file+'.tmp');}
  const followUp=actor.send('REQUEST_STATE',{});
  const committed=await settle(actor,round,projected);
  assert.equal(committed.type,'ROUND_RESOLVE_ACK',committed.data.reason);
  const terminal=(await actor.wait(followUp,p=>p.type==='ROUND_RESOLVE'&&p.data.reason==='q006-prisoners-executed')).data;
  assert.equal(rules.snapshot(await read()).executed,4);
  assert.equal(rules.snapshot(await read()).captive,2);
  const failure=(await actor.state()).data;
  ended(failure,2);
  const accepted=await settle(actor,terminal,failure);
  assert.equal(accepted.type,'ROUND_RESOLVE_ACK',accepted.data.reason);
  for(const final of [(await peer.state()).data.game,await read()]){
   assert.equal(final.campaign.downtime,true);assert.equal(final.campaign.day,3);
   assert.equal(final.campaign.questStatus.Q006,'Available');
   assert.deepEqual(final.campaign.history,[{event:'WE002',quest:'Q006',outcome:'Failed',day:2}]);
  }
 }finally{
  for(const {socket} of players)socket.terminate();
  await stopHost(child);await fs.rm(dir,{recursive:true,force:true});
 }
});

test('CR165 solo pays the ordinary difficult Move once and bypasses only departure Engagement',()=>{
 const {useDisguiseMove}=disguiseRules;
 for(const [change,reason]of [
  [game=>{game.campaign.currentQuest='Q006'},/during Q005/],
  [game=>{game.campaign.genericQuest.resolved=true},/during Q005/],
  [game=>{game.hp=0},/living Hero/],
  [game=>{game.conditions=['Rooted']},/Rooted/],
  [game=>{game.tiles['0,0'].enemies=[]},/Engaged at departure/],
  [game=>{game.tiles['1,0'].revealed=false},/revealed Goblin War Camp/],
  [game=>{game.tiles['0,0'].edges.E={blocked:true}},/open connected edge/],
  [game=>{game.tiles['1,0'].edges.W={fractured:true}},/open connected edge/],
  [game=>{game.actions=1},/2 general Actions/],
  [game=>{game.attackOnlyActions=2},/2 general Actions/],
 ]){
  const game=disguiseMoveFixture();change(game);
  const before=[game.actions,structuredClone(game.partyQuestItems),structuredClone(game.hero)];
  assert.match(useDisguiseMove(game,'Aldric',disguiseQuote).error,reason);
  assert.deepEqual([game.actions,game.partyQuestItems,game.hero],before);
 }
 const game=disguiseMoveFixture();
 assert.match(useDisguiseMove(game,'Aldric',{...disguiseQuote,quotedCost:1}).error,/Move changed/);
 assert.match(useDisguiseMove(game,'Aldric',disguiseQuote,{pending:true}).error,/current effect/);
 assert.equal(game.actions,3);
 assert.deepEqual(game.partyQuestItems,['LT121',disguiseRules.disguise]);
 const result=useDisguiseMove(game,'Aldric',disguiseQuote);
 assert.deepEqual([result.from,result.to,result.cost],['0,0','1,0',2]);
 assert.deepEqual([game.actions,game.hero,game.partyQuestItems],[1,{x:1,y:0},['LT121']]);
 assert.equal(game.tiles['0,0'].enemies[0].enemyId,'E001');
 assert.equal(game.tiles['1,0'].enemies[0].enemyId,'E001');

 const firstVisit=disguiseMoveFixture();
 Object.assign(firstVisit.tiles['1,0'],{visited:false,enemies:[]});
 const arrival=useDisguiseMove(firstVisit,'Aldric',disguiseQuote);
 assert.equal(firstVisit.movedTurn,true);
 assert.deepEqual(arrival.entryReceipt,{id:'ENTRY-1',actor:'Aldric',tileKey:'1,0',round:2});
 assert.deepEqual(firstVisit.healingEntries33627.Aldric,arrival.entryReceipt);
});

test('CR165 hosted crafts at a functioning Workbench and publishes one atomic paid Q005 Move after a failed save', {timeout: 20000}, async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-goblin-disguise-room-')),players=[];
 let host;
 try{
  // Resume an ordinary post-Q006 Downtime at Tier III; the crafting Hero's adventure position stays in Prison Pens.
  const game=disguiseCraftFixture(),port=await reservePort(),file=path.join(dir,`${room}.json`);
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  let actor=await connect(port,'Aldric'),peer=await connect(port,'Lyra');players.push(actor,peer);
  const before=(await peer.state()).data.game;
  const craft={id:'print-cr165',token:legacy.token(before),op:'CRAFT_RECIPE',type:'CraftRecipe',recipeId:'CR165'};
  const paid=await actor.command(craft);
  assert.equal(paid.type,'DOWNTIME_COMMAND_ACK',paid.data.reason);
  assert.deepEqual(paid.data.result.materials.map(({id,qty})=>[id,qty]),disguiseMaterials);
  const crafted=(await peer.state()).data.game;
  assert.equal(crafted.gold,before.gold-25);
  assert.equal(crafted.actions,before.actions);
  assert.deepEqual(crafted.hero,{x:1,y:0});
  assert.deepEqual(crafted.inventory.Aldric,[]);
  assert.deepEqual(crafted.partyQuestItems,[disguiseRules.disguise]);
  assert.deepEqual(crafted.lootDiscard,disguiseMaterials.flatMap(([id,qty])=>Array(qty).fill(id)));
  for(const {socket}of players)socket.terminate();
  await stopHost(host);

  // Exercise the subsequent quest from a prepared legal room location and carry the paid Kit forward.
  const saved=JSON.parse(await fs.readFile(file,'utf8'));
  const items=saved.state.game.partyQuestItems;
  disguiseMoveFixture(saved.state.game);
  saved.state.game.partyQuestItems=['LT121',...items];
  await fs.writeFile(file,JSON.stringify(saved));
  host=await startHost(dir,port);
  actor=await connect(port,'Aldric',actor.token);peer=await connect(port,'Lyra',peer.token);players.push(actor,peer);
  const current=(await peer.state()).data.game;
  const command={id:'use-printed-cr165',op:disguiseRules.disguiseMoveOp,hero:'Aldric',round:2,
   activationSeq:current.roomAuthority3300.activationSeq,questEpoch33626:current.questTransitionAuthority33626.epoch,...disguiseQuote};
  const rpc=(client,args=command)=>client.wait(client.send('MECHANICS_COMMAND',args),packet=>
   packet.data?.id===args.id&&['MECHANICS_COMMAND_ACK','MECHANICS_COMMAND_REJECTED'].includes(packet.type));
  const check=(state,actions,x,items)=>assert.deepEqual(
   [state.roomAuthority3300.actions.Aldric,state.hero,state.partyQuestItems],[actions,{x,y:0},items]);
  assert.match((await rpc(actor,{...command,quotedCost:1})).data.reason,/Move changed/);
  assert.match((await rpc(actor,{...command,activationSeq:command.activationSeq-1})).data.reason,/different turn/);
  assert.equal((await rpc(peer,{...command,hero:'Lyra'})).type,'MECHANICS_COMMAND_REJECTED');
  await fs.mkdir(file+'.tmp');
  try{
   assert.match((await rpc(actor)).data.reason,/could not be saved/);
   check((await peer.state()).data.game,3,0,['LT121',disguiseRules.disguise]);
   check(JSON.parse(await fs.readFile(file,'utf8')).state.game,3,0,['LT121',disguiseRules.disguise]);
  }finally{await fs.rmdir(file+'.tmp')}
  const moved=await rpc(actor);
  assert.equal(moved.type,'MECHANICS_COMMAND_ACK',moved.data.reason);
  assert.deepEqual([moved.data.result.from,moved.data.result.to,moved.data.result.cost],['0,0','1,0',2]);
  assert.equal((await rpc(actor)).data.duplicate,true);
  assert.equal((await rpc(actor,{...command,quotedCost:1})).type,'MECHANICS_COMMAND_REJECTED');
  check((await peer.state()).data.game,1,1,['LT121']);
  for(const {socket}of players)socket.terminate();
  await stopHost(host);host=await startHost(dir,port);
  const resumed=await connect(port,'Aldric',actor.token);players.push(resumed);
  assert.equal((await rpc(resumed)).data.duplicate,true);
  check((await resumed.state()).data.game,1,1,['LT121']);
  check(JSON.parse(await fs.readFile(file,'utf8')).state.game,1,1,['LT121']);
 }finally{
  for(const {socket}of players)socket.terminate();
  await stopHost(host);
  await fs.rm(dir,{recursive:true,force:true});
 }
});

test('Q010 Mine Collapse Charge spends one Action and one crafted copy in its authorized room', {timeout: 20000}, async () => {
 const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'asc-q010-mine-charge-room-'));
 const players = [];
 let host;
 try {
  const port = await reservePort(), game = fixture(), file = path.join(dir, `${room}.json`);
  const charge = 'CRAFT:CR169:Mine Collapse Charge';
  game.campaign = {
   instanceId32537: 'mine-charge-test', activeEvent: 'WE004', currentQuest: 'Q010',
   day: 1, downtime: false, questStatus: {Q010: 'Available'},
   genericQuest: {id: 'Q010', counters: {gateHp: 12, ballistas: [0, 0]}, flags: {q010Setup: true}},
  };
  game.tiles = {
   '0,0': {id: 'L031', name: 'Goblin Mines', enemies: [], revealed: true, visited: true},
   '1,0': {id: 'L000', name: 'Stonebrook', enemies: [], revealed: true, visited: true},
   '2,0': {id: 'L020', name: 'Goblin Fortress Gate', enemies: [], revealed: true, visited: true},
  };
  game.partyQuestItems = ['LT118', charge, charge];
  await fs.writeFile(file, JSON.stringify({state: {game, adventureStarted32723: true}}));
  host = await startHost(dir, port);
  const aldric = await connect(port, 'Aldric');
  players.push(aldric);
  const lyra = await connect(port, 'Lyra');
  players.push(lyra);
  const send = (player, type, payload) => player.wait(player.send(type, {
   questEpoch33626: epoch, round: game.round, ...payload,
  }), packet => [type + '_ACK', type + '_REJECTED'].includes(packet.type) && packet.data.id === payload.id);
  const use = (player, payload = {}) => send(player, 'MECHANICS_COMMAND', {
   id: 'arm-mine-charge', hero: 'Aldric', op: 'Q010_MINE_CHARGE_1061', tileKey: '0,0', ...payload,
  });

  const lyraTurn = await send(lyra, 'TURN_COMMAND', {id: 'claim-off-site', hero: 'Lyra', op: 'CLAIM_TURN'});
  assert.equal(lyraTurn.type, 'TURN_COMMAND_ACK', lyraTurn.data.reason);
  const offSite = await use(lyra, {id: 'arm-off-site', hero: 'Lyra', tileKey: '1,0'});
  assert.equal(offSite.type, 'MECHANICS_COMMAND_REJECTED');
  assert.match(offSite.data.reason, /revealed Goblin Mines/);
  assert.match((await use(lyra, {id: 'arm-other-hero'})).data.reason, /your own Hero/);
  assert.match((await use(aldric, {id: 'arm-off-turn'})).data.reason, /current Hero/);
  const offSiteState = (await lyra.state()).data.game;
  assert.equal(offSiteState.roomAuthority3300.actions.Lyra, lyraTurn.data.turn.actions.Lyra);
  assert.deepEqual(offSiteState.partyQuestItems, game.partyQuestItems);
  assert.equal(offSiteState.campaign.q010MineCharge1061, undefined);

  const passed = await send(lyra, 'TURN_COMMAND', {id: 'pass-off-site', hero: 'Lyra', op: 'PASS'});
  assert.equal(passed.type, 'TURN_COMMAND_ACK', passed.data.reason);
  const aldricTurn = await send(aldric, 'TURN_COMMAND', {id: 'claim-charge', hero: 'Aldric', op: 'CLAIM_TURN'});
  assert.equal(aldricTurn.type, 'TURN_COMMAND_ACK', aldricTurn.data.reason);
  assert.equal(aldricTurn.data.turn.actions.Aldric, 3);
  const before = await aldric.state();
  const accepted = await use(aldric);
  assert.equal(accepted.type, 'MECHANICS_COMMAND_ACK', accepted.data.reason);
  assert.deepEqual(accepted.data.result, {changed: true, armed: true, cost: 1, armedRound: game.round, tileKey: '0,0'});
  assert.equal(accepted.data.turn.actions.Aldric, 2);
  assert.equal((await use(aldric)).data.duplicate, true);
  assert.match((await use(aldric, {tileKey: '2,0'})).data.reason, /different sabotage action/);
  assert.match((await use(lyra, {hero: 'Lyra'})).data.reason, /different sabotage action/);
  const second = await use(aldric, {id: 'arm-second-charge'});
  assert.equal(second.type, 'MECHANICS_COMMAND_REJECTED');
  assert.match(second.data.reason, /already blocked/);

  const committed = await lyra.state();
  const stale = structuredClone(before.data);
  const patch = aldric.send('GAME_PATCH_3322', {baseRevision: committed.revision, questEpoch33626: epoch, state: stale});
  await aldric.wait(patch, packet => ['STATE', 'GAME_PATCH_REJECTED_3322'].includes(packet.type));
  const peers = await lyra.state();

  for (const player of players) player.socket.terminate();
  await stopHost(host);
  host = await startHost(dir, port);
  const rejoined = await connect(port, 'Aldric', aldric.token);
  players.push(rejoined);
  const replay = await use(rejoined);
  assert.equal(replay.type, 'MECHANICS_COMMAND_ACK', replay.data.reason);
  assert.equal(replay.data.duplicate, true);
  assert.deepEqual(replay.data.result, accepted.data.result);
  const restored = await rejoined.state(), saved = JSON.parse(await fs.readFile(file, 'utf8')).state;
  for (const {game: state} of [committed.data, peers.data, restored.data, saved]) {
   assert.deepEqual(state.partyQuestItems, ['LT118', charge]);
   assert.deepEqual(state.campaign.q010MineCharge1061, {hero: 'Aldric', armedRound: game.round});
   assert.deepEqual(state.sabotageActionReceipts1061, [{
    id: 'arm-mine-charge', hero: 'Aldric', op: 'Q010_MINE_CHARGE_1061', tileKey: '0,0',
    round: game.round, epoch, result: accepted.data.result,
   }]);
   assert.equal(state.roomAuthority3300.actions.Aldric, 2);
   assert.equal(state.campaign.genericQuest.counters.gateHp, 12);
  }
 } finally {
  for (const player of players) player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir, {recursive: true, force: true});
 }
});

test('CR123 room Arcane Forge upgrades one unequipped Heavy Crossbow after Q025', {timeout: 20000}, async () => {
 const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'asc-explosive-crossbow-room-'));
 const players = [];
 let host;
 try {
  const port = await reservePort(), game = fixture(), file = path.join(dir, `${room}.json`);
  delete game.campaign.masterworksDowntime1061;
  delete game.campaign.masterworksDowntimeAuthority1061;
  game.campaign.questRewardReceipts33622 = {
   'prep-ironspine|WE009|Q025|12|Completed': {key: 'prep-ironspine|WE009|Q025|12|Completed', quest: 'Q025', event: 'WE009', instance: 'prep-ironspine', day: 12},
  };
  game.campaign.lastQuestOutcome.event = 'WE009';
  game.campaign.history[0].event = 'WE009';
  game.campaign.professionMastery3280.Blacksmithing = 7;
  game.campaign.serviceAccess.L089 = true;
  game.tiles['1,0'] = {id: 'L089', name: 'High Forge', enemies: [], edges: {W: true}, revealed: true};
  game.hero.x = 1;
  game.lyra.x = 0;
  const crossbow = {key: 'equipment:EQ054', kind: 'equipment', id: 'EQ054', qty: 1};
  const attached = {...crossbow, instanceId: 'mounted-crossbow', attachment: {id: 'XR013'}};
  const materials = [item('LT039', 2), item('LT065', 2), item('LT034', 3)];
  game.inventory = {Aldric: [attached, ...materials], Lyra: [crossbow]};
  game.equipped.Aldric.Weapon = 'EQ054';
  game.gold = 260;
  game.lootDeck = ['LT034', 'LT039'];
  game.lootDiscard = ['LT015'];
  game.equipmentDecks = {Uncommon: ['EQ030'], Epic: ['EQ057', 'EQ058']};
  assert.equal(legacy.act(game, 'Aldric', 'Craft').error, undefined);
  assert.equal(legacy.act(game, 'Lyra', 'Craft').error, undefined);
  await fs.writeFile(file, JSON.stringify({state: {game, adventureStarted32723: true}}));
  host = await startHost(dir, port);
  const aldric = await connect(port, 'Aldric'), lyra = await connect(port, 'Lyra');
  players.push(aldric, lyra);
  const initial = await lyra.state();
  const command = {id: 'upgrade-heavy-crossbow', op: 'CRAFT_RECIPE', type: 'CraftRecipe', token: legacy.token(initial.data.game), recipeId: 'CR123'};

  const offSite = await lyra.command({...command, id: 'no-arcane-forge'});
  assert.equal(offSite.type, 'DOWNTIME_COMMAND_REJECTED');
  assert.match(offSite.data.reason, /Requires Arcane Forge/);
  assert.match((await lyra.command({...command, hero: 'Aldric'})).data.reason, /own connected Hero/);
  const blocked = await aldric.command(command);
  assert.equal(blocked.type, 'DOWNTIME_COMMAND_REJECTED');
  assert.match(blocked.data.reason, /Heavy Crossbow/);
  const beforeUnequip = await lyra.state();
  assert.equal(beforeUnequip.revision, initial.revision);
  for (const field of ['inventory', 'equipped', 'gold', 'lootDiscard']) {
   assert.deepEqual(beforeUnequip.data.game[field], initial.data.game[field], field);
  }

  let at = aldric.send('REQUEST_RESOURCE_STATE', {});
  const resources = (await aldric.wait(at, packet => packet.type === 'RESOURCE_STATE')).data;
  const unequipped = structuredClone(resources.resources);
  for (const field of ['goldLedger1067', 'lore', 'evidence', 'partyResources1058', 'mechanics33621', 'extraTurns33621', 'activeMerchant']) {
   delete unequipped[field];
  }
  unequipped.equipped.Aldric.Weapon = null;
  unequipped.inventory.Aldric.push(crossbow);
  at = aldric.send('RESOURCE_COMMAND', {id: 'unequip-heavy-crossbow', hero: 'Aldric', round: game.round, questEpoch33626: epoch,
   baseSeq: resources.seq, resources: unequipped});
  const moved = await aldric.wait(at, packet => packet.data?.id === 'unequip-heavy-crossbow');
  assert.equal(moved.type, 'RESOURCE_COMMAND_ACK', moved.data.reason);
  const ready = await lyra.state();
  assert.equal(ready.data.game.equipped.Aldric.Weapon, null);
  assert.deepEqual(ready.data.game.inventory.Aldric, [attached, ...materials, crossbow]);

  await fs.mkdir(file + '.tmp');
  const refused = await aldric.command(command);
  assert.equal(refused.type, 'DOWNTIME_COMMAND_REJECTED');
  assert.match(refused.data.reason, /could not be saved/);
  const rolledBack = await lyra.state();
  assert.equal(rolledBack.revision, ready.revision);
  for (const field of ['inventory', 'equipped', 'gold', 'lootDeck', 'lootDiscard', 'equipmentDecks', 'downtimeAuthority33622']) {
   assert.deepEqual(rolledBack.data.game[field], ready.data.game[field], field);
  }
  await fs.rmdir(file + '.tmp');

  const accepted = await aldric.command(command);
  assert.equal(accepted.type, 'DOWNTIME_COMMAND_ACK', accepted.data.reason);
  assert.equal(accepted.data.result.recipeId, 'CR123');
  assert.equal(accepted.data.result.goldSpent, 205);
  assert.equal((await aldric.command(command)).data.duplicate, true);
  const synced = await lyra.state(), saved = JSON.parse(await fs.readFile(file, 'utf8')).state;
  for (const state of [synced.data, saved]) {
   assert.equal(state.game.gold, initial.data.game.gold - 205);
   assert.equal(state.game.actions, initial.data.game.actions);
   assert.deepEqual(state.game.lootDeck, initial.data.game.lootDeck);
   assert.deepEqual(state.game.equipmentDecks, {Uncommon: ['EQ030'], Epic: ['EQ058']});
   assert.deepEqual(state.game.lootDiscard, ['LT015', 'LT039', 'LT065', 'LT065', 'LT034', 'LT034']);
   assert.deepEqual(state.game.inventory.Aldric, [attached, item('LT039', 1), item('LT034', 1),
    {key: 'equipment:EQ057', kind: 'equipment', id: 'EQ057', qty: 1}]);
   assert.deepEqual(state.game.inventory.Lyra, initial.data.game.inventory.Lyra);
   assert.equal(state.game.downtimeAuthority33622.commands[command.id].result.recipeId, 'CR123');
  }
 } finally {
  for (const player of players) player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir, {recursive: true, force: true});
 }
});

for(const {recipe, name, card, cost, materials, profession='Blacksmithing',mastery=profession,
 site='L089',siteName='High Forge',rarity='Epic',reserve='EQ058'} of [
 {recipe:'CR035',name:'Flaming Longsword',card:'EQ006',cost:135,materials:[['LT039',3],['LT103',1],['LT065',1],['LT034',2]]},
 {recipe:'CR037',name:'Stormcleaver',card:'EQ018',cost:155,materials:[['LT039',4],['LT062',1],['LT103',1],['LT090',1]]},
 {recipe:'CR091',name:'Wand of Time',card:'EQ074',cost:165,profession:'Enchanting',materials:[['LT067',2],['LT062',2],['LT069',2]]},
 {recipe:'CR124',name:'Arcane Ballista',card:'EQ058',cost:180,profession:'Enchanting',materials:[['EQ054',1],['LT062',2],['LT069',2]]},
 {recipe:'CR053',name:'Shadowleather Coat',card:'EQ084',cost:75,profession:'Leatherworking',mastery:'Blacksmithing',
  materials:[['LT051',3],['LT060',1],['LT104',1]],site:'L088',siteName:'Ironhaven',rarity:'Rare',reserve:'EQ089'},
])test(`${recipe} room transfers one stocked ${name} at an authorized ${siteName}`, {timeout: 20000}, async () => {
 const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'asc-stocked-arcane-forge-room-'));
 const players = [];
 let host;
 try {
  const port = await reservePort(), game = fixture(), file = path.join(dir, `${room}.json`);
  const victory = {...outcome, event: 'WE009'};
  Object.assign(game.campaign, {history: [victory], lastQuestOutcome: victory,
   professionMastery3280: {[mastery]: 7}});
  game.campaign.serviceAccess[site] = true;
  game.tiles['1,0'] = {id: site, name: siteName, enemies: [], edges: {W: true}, revealed: true};
  game.hero.x = 1;
  game.lyra.x = 0;
  game.gold = 300;
  game.inventory.Aldric = materials.map(([id, count]) => id.startsWith('EQ') ?
   {key: `equipment:${id}`, kind: 'equipment', id, qty: count} : item(id, count));
  const otherEquipment = card === 'EQ058' ? 'EQ057' : reserve;
  game.equipmentDecks = {[rarity]: [card, otherEquipment]};
  assert.equal(legacy.act(game, 'Aldric', 'Craft').error, undefined);
  await fs.writeFile(file, JSON.stringify({state: {game, adventureStarted32723: true}}));
  host = await startHost(dir, port);
  const aldric = await connect(port, 'Aldric'), lyra = await connect(port, 'Lyra');
  players.push(aldric, lyra);
  const before = await aldric.state();
  const command = {id: `craft-${recipe}`, op: 'CRAFT_RECIPE', type: 'CraftRecipe',
   token: legacy.token(before.data.game), recipeId: recipe};
  await fs.mkdir(file + '.tmp');
  const refused = await aldric.command(command);
  assert.equal(refused.type, 'DOWNTIME_COMMAND_REJECTED');
  assert.match(refused.data.reason, /could not be saved/);
  assert.equal((await lyra.state()).revision, before.revision);
  await fs.rmdir(file + '.tmp');

  const accepted = await aldric.command(command);
  assert.equal(accepted.type, 'DOWNTIME_COMMAND_ACK', accepted.data.reason);
  assert.equal(accepted.data.result.goldSpent, cost);
  assert.equal(accepted.data.result.forgeDiscount, profession === 'Blacksmithing' ? 5 : undefined);
  assert.deepEqual(accepted.data.result.materials.map(({id,qty})=>[id,qty]),materials);
  assert.equal((await aldric.command(command)).data.duplicate, true);
  const peer = await lyra.state(), saved = JSON.parse(await fs.readFile(file, 'utf8')).state;
  for (const player of players) player.socket.terminate();
  await stopHost(host);
  host = await startHost(dir, port);
  const restored = await connect(port, 'Aldric', aldric.token);
  players.push(restored);
  for (const {game: state} of [peer.data, saved, (await restored.state()).data]) {
   assert.equal(state.gold, 300 - cost);
   assert.equal(state.actions, before.data.game.actions);
   assert.deepEqual(state.equipmentDecks, {[rarity]: [otherEquipment]});
   assert.deepEqual(state.inventory.Aldric, [{key: `equipment:${card}`, kind: 'equipment', id: card, qty: 1}]);
   assert.deepEqual(state.lootDiscard, materials.filter(([id])=>id.startsWith('LT')).flatMap(([id, count]) => Array(count).fill(id)));
  }
 } finally {
  for (const player of players) player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir, {recursive: true, force: true});
 }
});

for (const trustedHistory of [false, true]) {
 const title = trustedHistory
  ? 'High Forge restores Arcane Forge access from a trusted legacy Q025 completion'
  : 'Forged Q025 status and receipts do not unlock High Forge before or after a room restart';
 test(title, {timeout: 20000}, async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'asc-arcane-forge-evidence-'));
  const players = [];
  let host;
  try {
   const port = await reservePort(), game = fixture(), file = path.join(dir, `${room}.json`);
   delete game.campaign.masterworksDowntime1061;
   delete game.campaign.masterworksDowntimeAuthority1061;
   const rescue = {quest: 'Q025', event: 'WE009', day: 1, outcome: 'Completed'};
   const nextQuest = {quest: 'Q026', event: 'WE009', day: 2, outcome: 'Completed'};
   Object.assign(game.campaign, {currentQuest: 'Q026', day: 3, lastQuestOutcome: nextQuest,
    questStatus: {Q025: trustedHistory ? 'Completed' : 'Available', Q026: 'Completed'},
    history: trustedHistory ? [rescue, nextQuest] : [nextQuest], professionMastery3280: {Blacksmithing: 7}});
   game.tiles['1,0'] = {id: 'L089', name: 'High Forge', enemies: [], edges: {W: true}, revealed: true};
   game.hero.x = 1;
   game.gold = 260;
   game.inventory.Aldric = [{key: 'equipment:EQ054', kind: 'equipment', id: 'EQ054', qty: 1},
    item('LT039', 1), item('LT065', 2), item('LT034', 2)];
   game.equipmentDecks = {Epic: ['EQ057']};
   assert.equal(legacy.act(game, 'Aldric', 'Craft').error, undefined);
   await fs.writeFile(file, JSON.stringify({state: {game, adventureStarted32723: true}}));
   host = await startHost(dir, port);
   const owner = await connect(port, 'Aldric');
   players.push(owner);
   const initial = await owner.state();
   const command = {id: 'craft-with-q025-evidence', op: 'CRAFT_RECIPE', type: 'CraftRecipe',
    token: legacy.token(initial.data.game), recipeId: 'CR123'};
   assert.equal(initial.data.game.campaign.legacyArcaneForge1061, trustedHistory);
   if (trustedHistory) {
    const crafted = await owner.command(command);
    assert.equal(crafted.type, 'DOWNTIME_COMMAND_ACK', crafted.data.reason);
    assert.equal(crafted.data.result.goldSpent, 205);
    return;
   }

   const forged = structuredClone(initial.data);
   const campaign = forged.game.campaign;
   campaign.questStatus.Q025 = 'Completed';
   campaign.history.unshift(rescue);
   campaign.legacyArcaneForge1061 = true;
   const key = 'prep-ironspine|WE009|Q025|1|Completed';
   campaign.questRewardReceipts33622 = {[key]: {key, quest: 'Q025', event: 'WE009', instance: campaign.instanceId32537, day: 1}};
   const at = owner.send('GAME_PATCH_3322', {baseRevision: initial.revision, questEpoch33626: epoch, state: forged});
   await owner.wait(at, packet => ['STATE', 'GAME_PATCH_REJECTED_3322'].includes(packet.type));
   const current = await owner.state();
   assert.equal(current.data.game.campaign.legacyArcaneForge1061, false);
   assert.equal(current.data.game.campaign.questRewardReceipts33622?.[key], undefined);
   assert.match((await owner.command(command)).data.reason, /Requires Arcane Forge/);

   owner.socket.terminate();
   await stopHost(host);
   host = await startHost(dir, port);
   const rejoined = await connect(port, 'Aldric', owner.token);
   players.push(rejoined);
   const restored = await rejoined.state();
   assert.equal(restored.data.game.campaign.legacyArcaneForge1061, false);
   assert.equal(restored.data.game.campaign.questRewardReceipts33622?.[key], undefined);
   const denied = await rejoined.command(command);
   assert.equal(denied.type, 'DOWNTIME_COMMAND_REJECTED');
   assert.match(denied.data.reason, /Requires Arcane Forge/);
   assert.deepEqual(restored.data.game.inventory, initial.data.game.inventory);
   assert.equal(restored.data.game.gold, initial.data.game.gold);
  } finally {
   for (const player of players) player.socket.terminate();
   await stopHost(host);
   await fs.rm(dir, {recursive: true, force: true});
  }
 });
}

test('Ironhaven Master Workbench keeps the trusted Q025 gate and paid Quiver durable through restart', {timeout: 20000}, async () => {
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-ironhaven-workbench-'));
 const players=[];
 let host;
 try{
  const port=await reservePort(),game=fixture(),file=path.join(dir,`${room}.json`);
  const rescue={quest:'Q025',event:'WE009',day:1,outcome:'Completed'};
  const survey={quest:'Q026',event:'WE009',day:2,outcome:'Completed'};
  Object.assign(game.campaign,{questStatus:{Q025:'Available',Q026:'Completed'},history:[survey],day:3,currentQuest:'Q026',lastQuestOutcome:survey});
  game.inventory.Aldric=[item('LT051',2),item('LT089',3),item('LT054',1)];
  game.equipmentDecks.Rare=['EQ104'];game.gold=70;
  assert.equal(legacy.act(game,'Aldric','Craft').error,undefined);
  const snapshot={state:{game,adventureStarted32723:true}};
  await fs.writeFile(file,JSON.stringify(snapshot));
  host=await startHost(dir,port);
  const owner=await connect(port,'Aldric');players.push(owner);
  const initial=await owner.state();
  const command={id:'ironhaven-paid-quiver',op:'CRAFT_RECIPE',type:'CraftRecipe',recipeId:'CR060',token:legacy.token(initial.data.game)};
  const update=structuredClone(initial.data);
  const campaign=update.game.campaign;
  campaign.questStatus.Q025='Completed';campaign.history.unshift(rescue);campaign.legacyArcaneForge1061=true;
  const proof='prep-ironspine|WE009|Q025|1|Completed';
  campaign.questRewardReceipts33622={[proof]:{key:proof,quest:'Q025',event:'WE009',instance:'prep-ironspine',day:1}};
  const at=owner.send('GAME_PATCH_3322',{baseRevision:initial.revision,questEpoch33626:epoch,state:update});
  await owner.wait(at,packet=>['STATE','GAME_PATCH_REJECTED_3322'].includes(packet.type));
  assert.match((await owner.command(command)).data.reason,/Master Workbench/);
  assert.deepEqual((await owner.state()).data.game.inventory,initial.data.game.inventory);
  assert.equal((await owner.state()).data.game.campaign.questRewardReceipts33622?.[proof],undefined);

  owner.socket.terminate();await stopHost(host);host=null;
  // Supply the trusted prior Q025 record through room persistence.
  Object.assign(game.campaign,{questStatus:{Q025:'Completed',Q026:'Completed'},history:[rescue,survey]});
  await fs.writeFile(file,JSON.stringify(snapshot));
  host=await startHost(dir,port);
  const restored=await connect(port,'Aldric');players.push(restored);
  assert.equal((await restored.state()).data.game.campaign.legacyArcaneForge1061,true);
  assert.equal((await restored.command({...command,craftSite:'L089'})).type,'DOWNTIME_COMMAND_REJECTED');
  await fs.mkdir(file+'.tmp');
  const rejected=await restored.command(command);
  assert.match(rejected.data.reason,/could not be saved/);
  await fs.rmdir(file+'.tmp');
  assert.equal((await restored.state()).data.game.gold,70);
  const paid=await restored.command(command);
  assert.equal(paid.type,'DOWNTIME_COMMAND_ACK',paid.data.reason);
  assert.equal(paid.data.result.goldSpent,70);
  assert.equal((await restored.command(command)).data.duplicate,true);
  const crafted=(await restored.state()).data.game;
  assert.equal(crafted.gold,0);
  assert.deepEqual(crafted.inventory.Aldric.map(row=>row.id),['EQ104']);
  assert.deepEqual(crafted.equipmentDecks.Rare,[]);
  restored.socket.terminate();await stopHost(host);host=null;
  host=await startHost(dir,port);
  const rejoined=await connect(port,'Aldric',restored.token);players.push(rejoined);
  const saved=(await rejoined.state()).data.game;
  assert.deepEqual(saved.inventory,crafted.inventory);
  assert.deepEqual(saved.lootDiscard,crafted.lootDiscard);
  assert.equal((await rejoined.command(command)).data.duplicate,true);
 }finally{
  for(const owner of players)owner.socket.terminate();
  await stopHost(host);await fs.rm(dir,{recursive:true,force:true});
 }
});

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

async function startHost(dir, port, preload) {
 const child = spawn(process.execPath, [...(preload?['--require',preload]:[]),'server.js'], {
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

test('LT073 ordinary Stonebrook sale removes one physical Scrap for the rounded 0 Gold and survives restart', {timeout:20000}, async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-banner-scrap-sale-')),players=[];
 let host;
 try{
  const port=await reservePort(),game=fixture(),file=path.join(dir,`${room}.json`);
  const completion={quest:'Q004',event:'WE002',day:2,outcome:'Completed'};
  Object.assign(game.campaign,{currentQuest:'Q004',activeEvent:'WE002',day:3,lastQuestOutcome:completion,
   questStatus:{Q004:'Completed'},history:[completion],goblinBannerScrapStock1061:3});
  game.tiles['0,0']={id:'L000',name:'Stonebrook',revealed:true,traits:['Settlement'],enemies:[]};
  game.inventory.Aldric=[item('LT073',2),item('LT049',1)];
  game.lootDeck=['LT031','LT073','LT034'];
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  const owner=await connect(port,'Aldric'),peer=await connect(port,'Lyra');players.push(owner,peer);
  const before=(await peer.state()).data.game;
  const merchant=require('../public/merchant-terrain-rules-33627.js'),definition=merchant.definition('LT073','loot');
  assert.equal(definition.value,8);
  assert.equal(merchant.salePrice(definition),0);
  const snapshot=(await owner.wait(owner.send('REQUEST_RESOURCE_STATE',{}),packet=>packet.type==='RESOURCE_STATE')).data;
  const resources=structuredClone(snapshot.resources);
  for(const field of ['goldLedger1067','lore','evidence','partyResources1058','mechanics33621','extraTurns33621','activeMerchant'])delete resources[field];
  resources.inventory.Aldric.find(row=>row.id==='LT073').qty=1;
  const command={id:'sell-one-banner-scrap',hero:'Aldric',round:game.round,questEpoch33626:epoch,baseSeq:snapshot.seq,resources};
  const send=data=>owner.wait(owner.send('RESOURCE_COMMAND',data),
   packet=>/^RESOURCE_COMMAND_(ACK|REJECTED)$/.test(packet.type)&&packet.data.id===data.id);
  const invalid=await send({...command,id:'banner-not-full-listed-value',resources:{...resources,gold:before.gold+8}});
  assert.equal(invalid.type,'RESOURCE_COMMAND_REJECTED');
  assert.match(invalid.data.reason,/legal shop purchase, sale/);
  assert.deepEqual((await peer.state()).data.game,before);
  const sale=await send(command);
  assert.equal(sale.type,'RESOURCE_COMMAND_ACK',sale.data.reason);
  assert.equal((await send(command)).type,'RESOURCE_COMMAND_ACK');
  const sold=(await peer.state()).data.game;
  for(const player of players)player.socket.terminate();
  await stopHost(host);host=await startHost(dir,port);
  const resumed=await connect(port,'Aldric',owner.token);players.push(resumed);
  for(const saved of [sold,(await resumed.state()).data.game,JSON.parse(await fs.readFile(file,'utf8')).state.game]){
   assert.deepEqual(saved.inventory.Aldric,[item('LT073',1),item('LT049',1)]);
   assert.deepEqual(saved.inventory.Lyra,before.inventory.Lyra);
   for(const field of ['gold','actions','reputation','lootDeck','lootDiscard'])assert.deepEqual(saved[field],before[field]);
  }
 }finally{
  for(const player of players)player.socket.terminate();
  await stopHost(host);await fs.rm(dir,{recursive:true,force:true});
 }
});


test('LT069 ordinary Stonebrook sale pays 10 Gold per physical Ink with rollback, replay and restart',{timeout:30000},async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-runic-ink-sale-')),players=[];
 let host;
 try{
  const port=await reservePort(),game=fixture(),file=path.join(dir,`${room}.json`);
  const completion={quest:'Q003',event:'WE001',day:1,outcome:'Completed'};
  Object.assign(game.campaign,{currentQuest:'Q003',activeEvent:'WE001',day:2,lastQuestOutcome:completion,
   questStatus:{Q003:'Completed'},history:[completion],serviceAccess:{L000:true}});
  game.tiles={'0,0':{id:'L000',name:'Stonebrook',revealed:true,traits:['Settlement'],enemies:[]}};
  game.lyra.x=0;
  game.inventory.Aldric=[item('LT069',2),item('LT049',1)];
  game.lootDeck=['LT031','LT034'];game.lootDiscard=['LT032'];
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  const owner=await connect(port,'Aldric'),peer=await connect(port,'Lyra');players.push(owner,peer);
  const state=async player=>(await player.state()).data.game;
  const inspect=g=>({gold:g.gold,actions:g.actions,reputation:g.reputation,inventory:g.inventory,
   lootDeck:g.lootDeck,lootDiscard:g.lootDiscard});
  const before=inspect(await state(peer));
  const propose=async(id,remaining,proceeds)=>{
   const snapshot=(await owner.wait(owner.send('REQUEST_RESOURCE_STATE',{}),packet=>packet.type==='RESOURCE_STATE')).data;
   const resources=structuredClone(snapshot.resources);
   for(const field of ['goldLedger1067','lore','evidence','partyResources1058','mechanics33621','extraTurns33621','activeMerchant'])delete resources[field];
   resources.inventory.Aldric=remaining?[item('LT069',remaining),item('LT049',1)]:[item('LT049',1)];
   resources.gold+=proceeds;
   return {id,hero:'Aldric',round:game.round,questEpoch33626:epoch,baseSeq:snapshot.seq,resources};
  };
  const sell=(player,command)=>player.wait(player.send('RESOURCE_COMMAND',command),
   packet=>/^RESOURCE_COMMAND_(ACK|REJECTED)$/.test(packet.type)&&packet.data.id===command.id);
  const sale=await propose('sell-first-ink',1,10);
  const wrongHero=await sell(peer,{...sale,id:'foreign-ink'});
  assert.match(wrongHero.data.reason,/own connected Hero/);
  assert.equal((await sell(owner,await propose('full-listed-ink',1,26))).type,'RESOURCE_COMMAND_REJECTED');
  assert.equal((await sell(owner,await propose('two-ink-one-command',0,20))).type,'RESOURCE_COMMAND_REJECTED');
  assert.deepEqual(inspect(await state(peer)),before);
  const savedBefore=JSON.parse(await fs.readFile(file,'utf8'));
  await fs.mkdir(file+'.tmp');
  try{
   const failed=await sell(owner,sale);
   assert.equal(failed.type,'RESOURCE_COMMAND_REJECTED');
   assert.match(failed.data.reason,/merchant sale could not be saved/);
   assert.deepEqual(JSON.parse(await fs.readFile(file,'utf8')),savedBefore);
   assert.deepEqual(inspect(await state(peer)),before);
  }finally{await fs.rmdir(file+'.tmp')}
  const accepted=await sell(owner,sale);
  assert.equal(accepted.type,'RESOURCE_COMMAND_ACK',accepted.data.reason);
  assert.equal((await sell(owner,sale)).data.duplicate,true);
  const first={...before,gold:before.gold+10,inventory:{...before.inventory,Aldric:[item('LT069',1),item('LT049',1)]}};
  assert.deepEqual(inspect(await state(peer)),first);
  const second=await sell(owner,await propose('sell-second-ink',0,10));
  assert.equal(second.type,'RESOURCE_COMMAND_ACK',second.data.reason);
  const settled={...first,gold:first.gold+10,inventory:{...first.inventory,Aldric:[item('LT049',1)]}};
  assert.deepEqual(inspect(await state(peer)),settled);
  assert.deepEqual(inspect(JSON.parse(await fs.readFile(file,'utf8')).state.game),settled);
  for(const player of players)player.socket.terminate();
  await stopHost(host);host=await startHost(dir,port);
  const resumed=await connect(port,'Aldric',owner.token);players.push(resumed);
  assert.deepEqual(inspect(await state(resumed)),settled);
  t.diagnostic(JSON.stringify({copies:[2,1,0],gold:[before.gold,first.gold,settled.gold],actions:before.actions,
   lootDeck:settled.lootDeck,lootDiscard:settled.lootDiscard,rollback:true,replay:true,restart:true}));
 }finally{
  for(const player of players)player.socket.terminate();
  await stopHost(host);await fs.rm(dir,{recursive:true,force:true});
 }
});

test('LT113 Royal Seal is protected from the ordinary room sale command', {timeout:20000}, async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-royal-seal-room-'));
 let host,aldric;
 try{
  const port=await reservePort(),game=fixture(),file=path.join(dir,`${room}.json`);
  game.tiles['0,0']={id:'L000',name:'Stonebrook',traits:['Settlement'],enemies:[]};
  game.inventory.Aldric=[item('LT113',1),item('LT099',1)];
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  aldric=await connect(port,'Aldric');
  const snapshot=(await aldric.wait(aldric.send('REQUEST_RESOURCE_STATE',{}),packet=>packet.type==='RESOURCE_STATE')).data;
  const sale=async(itemId,gold)=>{
   const resources=structuredClone(snapshot.resources);
   for(const field of ['goldLedger1067','lore','evidence','partyResources1058','mechanics33621','extraTurns33621','activeMerchant'])delete resources[field];
   resources.inventory.Aldric=resources.inventory.Aldric.filter(row=>row.id!==itemId);
   resources.gold+=gold;
   const id=`sale-${itemId}`;
   return aldric.wait(aldric.send('RESOURCE_COMMAND',{id,hero:'Aldric',round:game.round,questEpoch33626:epoch,baseSeq:snapshot.seq,resources}),
    packet=>/^RESOURCE_COMMAND_(ACK|REJECTED)$/.test(packet.type)&&packet.data.id===id);
  };
  const rejected=await sale('LT113',50);
  assert.equal(rejected.type,'RESOURCE_COMMAND_REJECTED');
  assert.match(rejected.data.reason,/Royal Seal cannot be sold without an explicit rule/);
  assert.deepEqual(rejected.data.resource.resources.inventory.Aldric,game.inventory.Aldric);
  assert.equal(rejected.data.resource.resources.gold,game.gold);
  const accepted=await sale('LT099',30);
  assert.equal(accepted.type,'RESOURCE_COMMAND_ACK',accepted.data.reason);
  const saved=JSON.parse(await fs.readFile(file,'utf8')).state.game;
  assert.deepEqual(saved.inventory.Aldric,[item('LT113',1)]);
  assert.equal(saved.gold,game.gold+30);
 }finally{
  aldric?.socket.terminate();
  await stopHost(host);
  await fs.rm(dir,{recursive:true,force:true});
 }
});

test('native Stonebrook Village Services affect only the connected on-site Hero and persist independently of preparation', {timeout:20000}, async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'ascendance-village-services-'));
 const heroes=[];
 let host;
 try{
  const port=await reservePort(),game=fixture(),saveFile=path.join(dir,room+'.json');
  const outcome={quest:'Q003',event:'WE001',day:1,outcome:'Completed'};
  Object.assign(game.campaign,{currentQuest:'Q003',activeEvent:'WE001',day:2,questStatus:{Q003:'Completed'},history:[outcome],lastQuestOutcome:outcome});
  game.tiles={'0,0':{id:'L000',name:'Stonebrook',enemies:[],revealed:true},'1,0':{id:'L017',name:'Watchtower',enemies:[],revealed:true}};
  game.hp=3;game.maxHp=12;game.conditions=['Withered','Poisoned'];game.actions=2;game.noHealUntilTurnEnd=true;game.noHealUntilRound=game.round;
  await fs.writeFile(saveFile,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  const aldric=await connect(port,'Aldric'),lyra=await connect(port,'Lyra');heroes.push(aldric,lyra);
  const initial=(await aldric.state()).data.game;
  const command={id:'village-recover',op:'VILLAGE_SERVICES',type:'StonebrookRecovery',token:prep.token(game),service:'recover'};
  assert.match((await lyra.command({...command,id:'off-site'})).data.reason,/Stonebrook hub/);
  assert.match((await lyra.command({...command,id:'other-hero',hero:'Aldric'})).data.reason,/own connected Hero/);
  assert.match((await aldric.command({...command,id:'stale-village',token:'stale'})).data.reason,/changed/);
  assert.deepEqual((await aldric.command(command)).data.result,{service:'recover',healed:1,removedConditions:[]});
  const cleanse={...command,id:'village-cleanse',service:'cleanse'};
  assert.deepEqual((await aldric.command(cleanse)).data.result,{service:'cleanse',removedConditions:['Withered','Poisoned']});
  const final=await aldric.command({...command,id:'village-full'});
  assert.deepEqual(final.data.result,{service:'recover',healed:8,removedConditions:[]});
  assert.equal((await aldric.command(cleanse)).data.duplicate,true);
  const peer=await lyra.wait(0,packet=>packet.type==='STATE'&&packet.revision===final.revision);
  const saved=JSON.parse(await fs.readFile(saveFile,'utf8')).state.game;
  for(const state of [saved,peer.data.game]){
   assert.equal(state.hp,12);assert.equal(state.lyra.hp,game.lyra.hp);
   assert.deepEqual(state.conditions,[]);assert.equal(state.actions,initial.actions);
   assert.equal(state.gold,game.gold);assert.equal(state.campaign.day,game.campaign.day);
   assert.deepEqual(prep.state(state).receipts,[]);
  }
  assert.ok(await lyra.wait(0,packet=>packet.type==='HERO_STATE'&&packet.data.reason==='village-services'&&packet.data.heroes.Aldric.hp===12));
 }finally{
  for(const hero of heroes)hero.socket.terminate();
  await stopHost(host);await fs.rm(dir, {recursive: true, force: true});
 }
});

test('a cleared Leviathan Chainworks yields one real Uncommon copy in an authenticated room', {timeout: 20000}, async () => {
 const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'ascendance-chainworks-gather-'));
 const players = [];
 let host;
 try {
  const port = await reservePort(), game = fixture(), saveFile = path.join(dir, `${room}.json`);
  const completed = {event:'WE019',quest:'Q057',day:12,outcome:'Completed'};
  Object.assign(game.campaign,{activeEvent:'WE019',currentQuest:'Q057',questStatus:{Q057:'Completed'},
   history:[completed],lastQuestOutcome:completed,c56Quest:{id:'Q057',resolved:true,
    objectives:{'L189#0':{hp:0},'L189#1':{hp:0},'L190#0':{hp:0},'L190#1':{hp:0}}}});
  delete game.campaign.serviceAccess;
  game.tiles={'0,0':{id:'L189',name:'Leviathan Chainworks',revealed:true,visited:true,enemies:[],edges:{E:true}},
   '1,0':{id:'L190',name:'Kraken Trench',revealed:true,visited:true,enemies:[],edges:{W:true}}};
  game.lootDeck=['LT039','LT031','LT039'];
  await fs.writeFile(saveFile,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host = await startHost(dir,port);
  const aldric=await connect(port,'Aldric');players.push(aldric);
  const lyra=await connect(port,'Lyra');players.push(lyra);
  const choice={id:'gather-chainworks',token:prep.token(game),type:'DT05',sourceId:'GS10',materialId:'LT039',quantity:1};
  assert.match((await lyra.command({...choice,id:'offsite-chainworks'})).data.reason,/source is unavailable/);
  assert.match((await aldric.command({...choice,id:'two-chainworks',quantity:2})).data.reason,/available stock/);
  const result=await aldric.command(choice);
  assert.equal(result.type,'DOWNTIME_COMMAND_ACK',result.data.reason);
  const state=await lyra.wait(0,packet=>packet.type==='STATE'&&packet.revision===result.revision);
  assert.deepEqual(state.data.game.lootDeck,['LT031','LT039']);
  assert.deepEqual(state.data.game.inventory.Aldric,[item('LT039',1)]);
  assert.equal(state.data.game.gold,game.gold);
  assert.equal(state.data.game.campaign.day,game.campaign.day);
  assert.equal((await aldric.command(choice)).data.duplicate,true);
  const saved=JSON.parse(await fs.readFile(saveFile,'utf8')).state.game;
  assert.deepEqual(prep.state(saved).receipts,[{hero:'Aldric',activity:'DT05',details:{sourceId:'GS10',materialId:'LT039',quantity:1}}]);
 } finally {
  for(const player of players)player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir,{recursive:true,force:true});
 }
});

test('typed Gathering is durable, respects the connected Hero, and retries an unwritable save without changing stock', {timeout: 20000}, async () => {
 const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'ascendance-masterworks-prep-'));
 const players = [];
 let host;
 try {
  const port = await reservePort(), game = fixture(), saveFile = path.join(dir, `${room}.json`);
  game.inventory.Aldric = [{key:'equipment:EQ004',kind:'equipment',id:'EQ004',qty:1}];
  game.equipmentDecks.Uncommon = ['EQ015'];
  game.lootDeck.push('LT039');
  await fs.writeFile(saveFile, JSON.stringify({state: {game, adventureStarted32723: true}}));
  host = await startHost(dir, port);
  const aldric = await connect(port, 'Aldric'), lyra = await connect(port, 'Lyra');
  players.push(aldric, lyra);
  const baseline = await lyra.state();
  const token = prep.token(baseline.data.game);
  const gather = {id: 'gather-durable', type: 'DT05', token, sourceId: 'GS06', materialId: 'LT031', quantity: 2};
  const professionGather = {id: 'gather-profession', op: 'ACTIVITY', type: 'Gather', profession: 'Blacksmithing', token: legacy.token(game)};
  assert.match((await aldric.command({...gather, hero: 'Lyra'})).data.reason, /own connected Hero/);
  assert.match((await lyra.command({...gather, token:'stale'})).data.reason, /Downtime has changed/);
  assert.match((await aldric.command({...professionGather, hero: 'Lyra'})).data.reason, /own connected Hero/);
  assert.match((await lyra.command({...professionGather, token})).data.reason, /Downtime has changed/);

  const blockedWrite = saveFile + '.tmp';
  await fs.mkdir(blockedWrite);
  assert.match((await lyra.command(gather)).data.reason, /could not be saved/);
  assert.match((await lyra.command(professionGather)).data.reason, /could not be saved/);
  const rejected = await lyra.state();
  assert.equal(rejected.revision, baseline.revision);
  assert.deepEqual(rejected.data.game.lootDeck, baseline.data.game.lootDeck);
  assert.deepEqual(rejected.data.game.inventory, baseline.data.game.inventory);
  assert.deepEqual(prep.state(rejected.data.game).receipts, []);
  assert.deepEqual(legacy.state(rejected.data.game).activities, {});
  assert.equal(rejected.data.game.downtimeAuthority33622?.commands?.[gather.id], undefined);
  assert.equal(rejected.data.game.downtimeAuthority33622?.commands?.[professionGather.id], undefined);
  await fs.rmdir(blockedWrite);

  const result = await lyra.command(gather);
  assert.equal(result.type, 'DOWNTIME_COMMAND_ACK', result.data.reason);
  assert.deepEqual(result.data.downtime.preparation, {token, receipts: [result.data.result.receipt]});
  const peer = await aldric.wait(0, packet => packet.type === 'STATE' && packet.revision === result.revision);
  assert.deepEqual(peer.data.game.lootDeck, ['LT034', 'LT039']);
  assert.deepEqual(peer.data.game.inventory.Lyra, [item('LT031', 3)]);
  assert.equal(peer.data.game.partyLore1058, game.partyLore1058);
  assert.equal(peer.data.game.gold, game.gold);
  assert.equal((await lyra.command(gather)).data.duplicate, true);
  assert.match((await lyra.command({...gather, quantity: 1})).data.reason, /already used/);
  assert.match((await aldric.command({...gather, id: 'gather-twice'})).data.reason, /party already completed/);
  const fresh = await aldric.state(), fake = structuredClone(fresh.data);
  fake.game.campaign.history.push({...game.campaign.lastQuestOutcome, day: 13});
  const rejectedPatch = await aldric.wait(aldric.send('GAME_PATCH_3322', {baseRevision: fresh.revision, questEpoch33626: epoch, state: fake}),
   packet => packet.type === 'GAME_PATCH_REJECTED_3322');
  assert.match(rejectedPatch.data.reason, /previous Quest attempt/);

  const forgedSite = structuredClone(fresh.data);
  forgedSite.game.campaign.serviceAccess.L002 = true;
  delete forgedSite.game.campaign[prep.preparationKey];
  const patch = await aldric.wait(aldric.send('GAME_PATCH_3322', {baseRevision: fresh.revision, questEpoch33626: epoch, state: forgedSite}),
   packet => packet.type === 'STATE' || packet.type === 'GAME_PATCH_REJECTED_3322');
  assert.equal(patch.type, 'STATE', patch.data?.reason);
  assert.deepEqual(prep.state(patch.data.game), result.data.downtime.preparation);
  assert.deepEqual(patch.data.game.campaign.serviceAccess, game.campaign.serviceAccess);

  const rawSalvage = {id:'salvage-after-visit',type:'DT09',token};
  assert.match((await lyra.command({...rawSalvage,itemRef:'unneeded'})).data.reason, /Hero already completed/);
  const [choice] = salvage.options(patch.data.game, 'Aldric');
  const incomingSalvage = {...rawSalvage,itemRef:choice.itemRef};
  const salvaged = await aldric.command(incomingSalvage);
  assert.equal(salvaged.type, 'DOWNTIME_COMMAND_ACK', salvaged.data.reason);
  const prepared = {token,receipts:[result.data.result.receipt,salvaged.data.result.receipt]};
  assert.deepEqual(salvaged.data.downtime.preparation, prepared);

  const profession = await lyra.command(professionGather);
  assert.equal(profession.type, 'DOWNTIME_COMMAND_ACK', profession.data.reason);
  const materials = profession.data.result.materialIds;
  assert.equal(materials.length, 2);
  assert.ok(materials.every(id => legacy.gatherPool(game, 'Blacksmithing').includes(id)));
  const expectedMaterials = new Map([['LT031', 3]]);
  for (const id of materials) expectedMaterials.set(id, (expectedMaterials.get(id) || 0) + 1);
  const inventory = [...expectedMaterials].map(([id,qty]) => item(id,qty));
  const both = await aldric.wait(0, packet => packet.type === 'STATE' && packet.revision === profession.revision);
  assert.deepEqual(both.data.game.inventory.Lyra, inventory);
  assert.deepEqual(both.data.game.lootDeck, ['LT034']);
  assert.deepEqual(prep.state(both.data.game), prepared);
  assert.equal(legacy.state(both.data.game).activities.Lyra.type, 'Gather');
  assert.equal((await lyra.command(professionGather)).data.duplicate, true);
  assert.match((await lyra.command({...professionGather, id: 'work-after-gather', type: 'Work', profession: ''})).data.reason, /already chose/);

  for (const player of players) player.socket.terminate();
  await stopHost(host);
  host = await startHost(dir, port);
  const rejoined = await connect(port, 'Lyra', lyra.token); players.push(rejoined);
  const loaded = (await rejoined.state()).data.game;
  assert.deepEqual(prep.state(loaded), prepared);
  assert.deepEqual(loaded.lootDeck, ['LT034']);
  assert.deepEqual(loaded.inventory.Aldric, [item('LT039', 1)]);
  assert.deepEqual(loaded.inventory.Lyra, inventory);
  assert.equal(legacy.state(loaded).activities.Lyra.type, 'Gather');
  assert.deepEqual(loaded.equipmentDecks.Uncommon, ['EQ015','EQ004']);
  assert.equal((await rejoined.command(gather)).data.duplicate, true);
  assert.equal((await rejoined.command(professionGather)).data.duplicate, true);
 } finally {
  for (const player of players) player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir, {recursive: true, force: true});
 }
});

test('typed Research spends one Lore on the authored blueprint and saves its preparation exactly once', {timeout: 20000}, async () => {
 const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'ascendance-masterworks-research-'));
 const players = [];
 let host;
 try {
  const port = await reservePort(), game = fixture(), file = path.join(dir, `${room}.json`);
  game.campaign.knownBlueprints = [];
  await fs.writeFile(file, JSON.stringify({state: {game, adventureStarted32723: true}}));
  host = await startHost(dir, port);
  const aldric = await connect(port, 'Aldric'), lyra = await connect(port, 'Lyra');
  players.push(aldric, lyra);
  const initial = await aldric.state(), token = prep.token(initial.data.game);
  const research = {id: 'research-chrono', type: 'DT04', token, blueprintId: 'BP-XR018'};
  const professionResearch = {id: 'research-profession', op: 'ACTIVITY', type: 'Research', profession: 'Blacksmithing', token: legacy.token(game)};
  assert.match((await lyra.command({...research, hero: 'Aldric'})).data.reason, /own connected Hero/);
  assert.match((await lyra.command(research)).data.reason, /unavailable at the current hub/);
  assert.match((await aldric.command({...research, token: 'stale'})).data.reason, /Downtime has changed/);
  assert.match((await aldric.command({...research, blueprintId: 'BP-UNKNOWN'})).data.reason, /authored Masterworks blueprint/);
  assert.match((await aldric.command({...professionResearch, profession: ''})).data.reason, /valid profession/);

  const blockedWrite = file + '.tmp';
  await fs.mkdir(blockedWrite);
  assert.match((await aldric.command(research)).data.reason, /could not be saved/);
  assert.match((await aldric.command(professionResearch)).data.reason, /could not be saved/);
  const rolledBack = await aldric.state();
  assert.equal(rolledBack.revision, initial.revision);
  assert.deepEqual(rolledBack.data.game.campaign.knownBlueprints, []);
  assert.equal(rolledBack.data.game.partyLore1058, 3);
  assert.deepEqual(prep.state(rolledBack.data.game).receipts, []);
  assert.deepEqual(legacy.state(rolledBack.data.game).research, {});
  await fs.rmdir(blockedWrite);

  const credit = await aldric.command(professionResearch);
  assert.equal(credit.type, 'DOWNTIME_COMMAND_ACK', credit.data.reason);
  assert.equal(credit.data.result.discount, 25);
  assert.deepEqual(credit.data.downtime.research, {Aldric:{Blacksmithing:1}});
  const practiced = await lyra.wait(0, packet => packet.type === 'STATE' && packet.revision === credit.revision);
  assert.deepEqual(prep.state(practiced.data.game).receipts, []);
  assert.deepEqual(practiced.data.game.campaign.knownBlueprints, []);
  assert.equal(practiced.data.game.partyLore1058, 3);
  assert.equal((await aldric.command(professionResearch)).data.duplicate, true);
  assert.match((await aldric.command({...professionResearch, id: 'craft-after-research', type: 'Craft', profession: ''})).data.reason, /already chose/);

  const accepted = await aldric.command(research);
  assert.equal(accepted.type, 'DOWNTIME_COMMAND_ACK', accepted.data.reason);
  const outcome = {blueprintId: 'BP-XR018', recipeId: 'XR018', loreSpent: 1};
  assert.deepEqual(accepted.data.result, outcome);
  const receipt = {hero: 'Aldric', activity: 'DT04', details: outcome};
  assert.deepEqual(accepted.data.downtime.preparation, {token, receipts: [receipt]});
  const synced = await lyra.wait(0, packet => packet.type === 'STATE' && packet.revision === accepted.revision);
  assert.deepEqual(synced.data.game.campaign.knownBlueprints, ['BP-XR018']);
  assert.equal(synced.data.game.partyLore1058, 2);
  assert.deepEqual(synced.data.game.inventory, game.inventory);
  assert.equal(synced.data.game.gold, game.gold);
  assert.equal((await aldric.command(research)).data.duplicate, true);
  assert.match((await aldric.command({...research, blueprintId: 'BP-XR017'})).data.reason, /already used/);
  assert.match((await lyra.command({...research, id: 'second-research'})).data.reason, /party already completed/);

  const fresh = await aldric.state(), tampered = structuredClone(fresh.data);
  tampered.game.campaign.knownBlueprints = ['BP-XR001'];
  tampered.game.partyLore1058 = 99;
  const patch = await aldric.wait(aldric.send('GAME_PATCH_3322', {baseRevision: fresh.revision, questEpoch33626: epoch, state: tampered}),
   packet => packet.type === 'STATE' || packet.type === 'GAME_PATCH_REJECTED_3322');
  assert.equal(patch.type, 'STATE', patch.data?.reason);
  assert.deepEqual(patch.data.game.campaign.knownBlueprints, ['BP-XR018']);
  assert.equal(patch.data.game.partyLore1058, 2);

  for (const player of players) player.socket.terminate();
  await stopHost(host);
  host = await startHost(dir, port);
  const rejoined = await connect(port, 'Aldric', aldric.token); players.push(rejoined);
  const persisted = (await rejoined.state()).data.game;
  assert.deepEqual(persisted.campaign.knownBlueprints, ['BP-XR018']);
  assert.deepEqual(legacy.state(persisted).research, {Aldric:{Blacksmithing:1}});
  assert.equal(persisted.partyLore1058, 2);
  assert.deepEqual(prep.state(persisted), {token, receipts: [receipt]});
  assert.equal((await rejoined.command(research)).data.duplicate, true);
  assert.equal((await rejoined.command(professionResearch)).data.duplicate, true);
 } finally {
  for (const player of players) player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir, {recursive: true, force: true});
 }
});

const apothecaryGatherCases = [['LT055', 2], ['LT056', 2], ['LT059', 1], ['LT060', 1]];
for (const [materialId, quantity] of apothecaryGatherCases) test(
 `an actual room Apothecary Introduction authorizes shared GS08 Gathering of ${materialId} without a purchase`, {timeout: 20000}, async () => {
 const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'ascendance-apothecary-gather-'));
 const players = [];
 let host;
 try {
  const port = await reservePort(), game = fixture(), saveFile = path.join(dir, `${room}.json`);
  const outcome = {quest: 'Q038', day: 3, outcome: 'Completed'};
  Object.assign(game.campaign, {instanceId32537: 'prep-apothecary', masterworksDowntimeAuthority1061: 'prep-apothecary', currentQuest: 'Q038', activeEvent: 'WE013', day: 4,
   questStatus: {Q038: 'Completed'}, history: [outcome], lastQuestOutcome: outcome});
  delete game.campaign.serviceAccess;
  game.tiles['0,0'] = {id: 'L127', name: 'Lantern Apothecary', enemies: [], revealed: true, edges: {E: true}};
  game.tiles['1,0'] = {id: 'L132', name: 'Briar Gate', enemies: [], revealed: true, edges: {W: true}};
  game.lootDeck = ['LT005', 'LT055', 'LT056', 'LT059', 'LT060', 'LT055', 'LT056', 'LT059', 'LT060'];
  await fs.writeFile(saveFile, JSON.stringify({state: {game, adventureStarted32723: true}}));
  host = await startHost(dir, port);
  const aldric = await connect(port, 'Aldric');
  players.push(aldric);
  const lyra = await connect(port, 'Lyra');
  players.push(lyra);
  const gather = {id: 'gather-herbs', token: prep.token(game), type: 'DT05', sourceId: 'GS08', materialId, quantity};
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
  const priorDeck = [...game.lootDeck];
  for (let copy = 0; copy < quantity; copy++) priorDeck.splice(priorDeck.indexOf(materialId), 1);
  assert.deepEqual(state.data.game.lootDeck, priorDeck);
  assert.deepEqual(state.data.game.inventory.Lyra, [...game.inventory.Lyra, item(materialId, quantity)]);
  assert.equal(state.data.game.gold, game.gold);
  assert.deepEqual(prep.state(state.data.game).receipts, [{hero: 'Lyra', activity: 'DT05', details: {
   sourceId: 'GS08', materialId, quantity,
  }}]);
  const saved = JSON.parse(await fs.readFile(saveFile, 'utf8')).state.game;
  assert.equal(saved.firstVisitCampaign1063.used.L127.declined, true);
  assert.deepEqual(saved.lootDeck, priorDeck);
  assert.deepEqual(saved.inventory, state.data.game.inventory);
  assert.equal((await lyra.command(gather)).data.duplicate, true);
 } finally {
  for (const player of players) player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir, {recursive: true, force: true});
 }
});

test('Stonegate Pass entry earns Lore and Retreat allows Gathering there and Research at Ironhaven', {timeout: 20000}, async () => {
 const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'ascendance-stonegate-gather-'));
 const players = [];
 let host;
 try {
  const port = await reservePort(), game = fixture(), saveFile = path.join(dir, `${room}.json`);
  Object.assign(game.campaign, {instanceId32537: 'prep-stonegate', masterworksDowntimeAuthority1061: 'prep-stonegate', day: 1, downtime: false, history: [], questStatus: {Q025: 'Available'}});
  delete game.campaign.lastQuestOutcome;
  delete game.campaign.serviceAccess;
  game.partyLore1058 = 0;
  Object.assign(game.tiles['1,0'], {revealed: true, visited: false});
  game.encDeck = [encounterDeck.catalog(game).find(card => card.id === 'EN050')];
  game.forceNextEncounterSeverity320 = 1;
  await fs.writeFile(saveFile, JSON.stringify({state: {game, adventureStarted32723: true}}));
  host = await startHost(dir, port);
  const aldric = await connect(port, 'Aldric'); players.push(aldric);
  const lyra = await connect(port, 'Lyra'); players.push(lyra);
  const turn = {hero: 'Lyra', questEpoch33626: epoch, round: game.round};
  const send = (type, id, data) => lyra.wait(lyra.send(type, {id, ...turn, ...data}), packet =>
   [type + '_ACK', type + '_REJECTED'].includes(packet.type) && packet.data.id === id);
  const claimed = await send('TURN_COMMAND', 'claim-stonegate', {op: 'CLAIM_TURN'});
  assert.equal(claimed.type, 'TURN_COMMAND_ACK', claimed.data.reason);
  const drawn = await send('EXPLORATION_COMMAND', 'draw-stonegate', {op: 'ENCOUNTER_DRAW', source: 'First Visit',
   origin: {x: 1, y: 0, hero: 'Lyra', firstVisitTileKey: '1,0'}});
  assert.equal(drawn.type, 'EXPLORATION_COMMAND_ACK', drawn.data.reason);
  const resolved = await send('EXPLORATION_COMMAND', 'resolve-stonegate', {op: 'ENCOUNTER_RESOLVE'});
  assert.equal(resolved.type, 'EXPLORATION_COMMAND_ACK', resolved.data.reason);
  const visited = await lyra.state();
  assert.equal(visited.data.game.tiles['1,0'].visited, true);
  assert.equal(visited.data.game.campaign.serviceAccess, undefined);
  assert.equal(visited.data.game.partyLore1058, 1);
  assert.deepEqual(prep.gatherOptions(visited.data.game, 'Lyra'), []);

  const at = lyra.send('QUEST_RETREAT_1061', {id: 'retreat-stonegate', campaignId: game.campaign.instanceId32537,
   baseRevision: visited.revision, event: 'WE009', quest: 'Q025', day: 1, questEpoch33626: epoch});
  const retreat = await lyra.wait(at, packet => ['QUEST_RETREAT_1061_ACK', 'QUEST_RETREAT_1061_REJECTED'].includes(packet.type));
  assert.equal(retreat.type, 'QUEST_RETREAT_1061_ACK', retreat.data.reason);
  const closed = await aldric.wait(0, packet => packet.type === 'STATE' && packet.revision === retreat.revision);
  const token = prep.token(closed.data.game);
  const choice = {id: 'gather-stonegate', token, type: 'DT05', sourceId: 'GS06', materialId: 'LT031', quantity: 2};
  assert.match((await aldric.command({...choice, id: 'gather-from-ironhaven'})).data.reason, /source is unavailable/);
  const gathered = await lyra.command(choice);
  assert.equal(gathered.type, 'DOWNTIME_COMMAND_ACK', gathered.data.reason);
  const committed = await aldric.wait(0, packet => packet.type === 'STATE' && packet.revision === gathered.revision);
  assert.deepEqual(committed.data.game.lootDeck, ['LT034']);
  assert.deepEqual(committed.data.game.inventory.Lyra, [item('LT031', 3)]);
  assert.equal(committed.data.game.gold, closed.data.game.gold);
  assert.deepEqual(prep.state(committed.data.game).receipts, [{hero: 'Lyra', activity: 'DT05', details: {
   sourceId: 'GS06', materialId: 'LT031', quantity: 2,
  }}]);
  assert.equal((await lyra.command(choice)).data.duplicate, true);
  const researched=await aldric.command({id:'research-at-ironhaven',token,type:'DT04',blueprintId:'BP-XR001'});
  assert.equal(researched.type,'DOWNTIME_COMMAND_ACK',researched.data.reason);
  const knowledge=await lyra.wait(0,packet=>packet.type==='STATE'&&packet.revision===researched.revision);
  assert.deepEqual(knowledge.data.game.campaign.knownBlueprints,['BP-XR001']);
  assert.equal(knowledge.data.game.partyLore1058,0);
  assert.equal(knowledge.data.game.gold,committed.data.game.gold);
 } finally {
  for (const player of players) player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir, {recursive: true, force: true});
 }
});

test('The room commits one Ironwood alternative with exact materials and preserves its signature across failed save and restart', {timeout: 20000}, async () => {
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-ironwood-forge-room-'));
 const players=[];
 let host;
 try{
  const port=await reservePort(),game=silverIngotFixture(),file=path.join(dir,`${room}.json`);
  game.inventory={Aldric:[item('LT039',3),item('LT043',1),item('LT046',1)],Lyra:[item('LT039',3),item('LT043',2)]};
  game.lootDeck=['LT015'];
  game.gold=100;
  game.lootDiscard=[];
  game.equipmentDecks={Uncommon:['EQ079','EQ030']};
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  const aldric=await connect(port,'Aldric'),lyra=await connect(port,'Lyra');
  players.push(aldric,lyra);
  const initial=await lyra.state();
  const craft={id:'ironwood-tower-shield',op:'CRAFT_RECIPE',type:'CraftRecipe',token:legacy.token(initial.data.game),recipeId:'CR016',useIronwood:true};

  assert.match((await lyra.command({...craft,hero:'Aldric'})).data.reason,/own connected Hero/);
  assert.match((await lyra.command({...craft,id:'ironwood-not-held'})).data.reason,/Missing Ironwood Log/);
  assert.match((await aldric.command({...craft,id:'ironwood-used-as-both',useIronwood:'true'})).data.reason,/valid crafting material/);

  await fs.mkdir(file+'.tmp');
  assert.match((await aldric.command(craft)).data.reason,/could not be saved/);
  await fs.rmdir(file+'.tmp');
  const rolledBack=await lyra.state();
  assert.equal(rolledBack.revision,initial.revision);
  for(const field of ['inventory','gold','lootDiscard','equipmentDecks','downtimeAuthority33622'])assert.deepEqual(rolledBack.data.game[field],initial.data.game[field]);

  const accepted=await aldric.command(craft);
  assert.equal(accepted.type,'DOWNTIME_COMMAND_ACK',accepted.data.reason);
  assert.deepEqual(accepted.data.result.ironwood,{id:'LT046',name:'Ironwood Log',qty:1,replaces:'LT043'});
  assert.equal(accepted.data.result.goldSpent,45);
  assert.equal((await aldric.command(craft)).data.duplicate,true);
  assert.match((await aldric.command({...craft,useIronwood:false})).data.reason,/already used for another Downtime choice/);
  assert.match((await lyra.command({...craft,id:'shield-already-transferred',useIronwood:false})).data.reason,/already has the only printed Tower Shield/);
  const committed=await lyra.state();
  assert.deepEqual(committed.data.game.inventory,{
   Aldric:[{key:'equipment:EQ079',kind:'equipment',id:'EQ079',qty:1}],
   Lyra:initial.data.game.inventory.Lyra,
  });
  assert.deepEqual(committed.data.game.equipmentDecks.Uncommon,['EQ030']);
  assert.deepEqual(committed.data.game.lootDiscard,['LT039','LT039','LT039','LT043','LT046']);
  assert.equal(committed.data.game.gold,initial.data.game.gold-45);
  assert.equal(committed.data.game.actions,initial.data.game.actions);

  for(const player of players)player.socket.terminate();
  await stopHost(host);
  host=await startHost(dir,port);
  const restored=await connect(port,'Aldric',aldric.token);
  players.push(restored);
  const replay=await restored.command(craft);
  assert.equal(replay.data.duplicate,true);
  assert.deepEqual(replay.data.result,accepted.data.result);
  const saved=(await restored.state()).data.game;
  for(const field of ['inventory','gold','lootDiscard','equipmentDecks','downtimeAuthority33622'])assert.deepEqual(saved[field],committed.data.game[field]);
 }finally{
  for(const player of players)player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir,{recursive:true,force:true});
 }
});

test('CR052 room Workbench saves the exact talisman, materials and defeat evidence together and retries once', {timeout:20000},async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-goblin-tooth-craft-room-'));
 const players=[];
 let host;
 try{
  const port=await reservePort(),game=fixture(),file=path.join(dir,`${room}.json`);
  const W=require('../public/enemy-world-v1074.js');
  const base=W.C.get('E001');
  const enemies=Array.from({length:3},(_,index)=>({...structuredClone(base),enemyId:'E001',hp:1,conditions:[],roomEnemyId3301:`goblin-${index}`}));
  game.tiles['0,0'].enemies=enemies;
  // Resume this prepared Downtime with three separate authored defeat receipts.
  game.campaign.downtime=false;
  for(const enemy of enemies)assert.equal(W.damageEnemy(game,enemy,1,{attackerId:'Aldric',isAttack:true}).defeated,true);
  assert.equal(game.campaign.goblinDefeatCount,3);
  assert.deepEqual(game.campaign.defeatedEnemyNames,['Goblin Raider']);
  game.tiles['0,0'].enemies=[];
  game.campaign.downtime=true;
  game.inventory.Aldric=[item('LT072',3),item('LT049',1),item('LT073',1)];
  game.equipmentDecks.Uncommon=['EQ101','EQ079'];
  game.gold=75;
  for(const hero of game.partyHeroes)assert.equal(legacy.act(game,hero,'Craft').error,undefined);
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  const aldric=await connect(port,'Aldric'),lyra=await connect(port,'Lyra');
  players.push(aldric,lyra);
  const initial=await lyra.state();
  const printed=legacy.recipe('CR052');
  const inputs=[['LT072',3],['LT049',1],['LT073',1]];
  assert.deepEqual([printed.profession,printed.tier,printed.tool,printed.actions,printed.gold,printed.resultId],
   ['Leatherworking','II','Workbench',3,55,'EQ101']);
  assert.deepEqual(printed.materials.map(({id,qty})=>[id,qty]),inputs);
  for(const [alter,error] of [
   [trial=>{trial.campaign.goblinDefeatCount=2;},/Defeat at least 3 Goblins/],
   [trial=>{trial.campaign.professionMastery3280.Blacksmithing=1;},/Blacksmithing Tier II/],
   [trial=>{trial.tiles['0,0'].functional=false;},/Requires Workbench/],
   [trial=>{trial.equipmentDecks.Uncommon=['EQ079'];},/available card in the Uncommon Equipment Deck/],
  ]){
   const trial=structuredClone(initial.data.game);alter(trial);const unchanged=structuredClone(trial);
   assert.match(legacy.craft(trial,'Aldric','CR052').error,error);
   assert.deepEqual(trial,unchanged);
  }
  const command={id:'goblin-fang-talisman',op:'CRAFT_RECIPE',type:'CraftRecipe',token:legacy.token(initial.data.game),recipeId:'CR052'};
  assert.match((await lyra.command({...command,hero:'Aldric'})).data.reason,/own connected Hero/);
  assert.match((await lyra.command(command)).data.reason,/Requires Workbench/);
  await fs.mkdir(file+'.tmp');
  assert.match((await aldric.command(command)).data.reason,/could not be saved/);
  await fs.rmdir(file+'.tmp');
  const rejected=await lyra.state();
  for(const field of ['gold','inventory','lootDiscard','equipmentDecks','downtimeAuthority33622'])assert.deepEqual(rejected.data.game[field],initial.data.game[field]);

  const accepted=await aldric.command(command);
  assert.equal(accepted.type,'DOWNTIME_COMMAND_ACK',accepted.data.reason);
  assert.equal(accepted.data.result.goldSpent,55);
  assert.deepEqual(accepted.data.result.materials.map(({id,qty})=>[id,qty]),inputs);
  assert.match((await aldric.command({...command,id:'goblin-fang-spent-stocks'})).data.reason,/Missing Goblin Tooth/);
  const committed=(await lyra.state()).data.game;
  assert.equal(committed.gold,20);
  assert.equal(committed.actions,initial.data.game.actions);
  assert.deepEqual(committed.inventory.Aldric,[{key:'equipment:EQ101',kind:'equipment',id:'EQ101',qty:1}]);
  assert.deepEqual(committed.lootDiscard,['LT072','LT072','LT072','LT049','LT073']);
  assert.deepEqual(committed.equipmentDecks.Uncommon,['EQ079']);
  assert.equal(committed.campaign.goblinDefeatCount,3);
  assert.equal((await aldric.command(command)).data.duplicate,true);
  for(const player of players)player.socket.terminate();
  await stopHost(host);
  host=await startHost(dir,port);
  const restored=await connect(port,'Aldric',aldric.token);
  players.push(restored);
  const replay=await restored.command(command);
  assert.deepEqual(replay.data.result,accepted.data.result);
  assert.equal(replay.data.duplicate,true);
  const recovered=(await restored.state()).data.game;
  for(const field of ['gold','inventory','lootDiscard','equipmentDecks'])assert.deepEqual(recovered[field],committed[field]);
  assert.equal(recovered.campaign.goblinDefeatCount,3);
 }finally{
  for(const player of players)player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir,{recursive:true,force:true});
 }
});

for(const configuredOrb of [false,true])test(`CR193 room ${configuredOrb?'settles once with a prepared physical Orb':'rejects a missing Orb even with both Moonstones'}`,{timeout:22000},async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-room-orb-frame-'));
 const players=[];
 let host;
 try{
  const port=await reservePort(),instance='prepared-orb-frame',game=fixture(),file=path.join(dir,`${room}.json`);
  const first={quest:'Q025',event:'WE009',day:1,outcome:'Completed'},finale={quest:'Q036',event:'WE012',day:4,outcome:'Completed'};
  Object.assign(game.campaign,{...materialStockVersions,instanceId32537:instance,currentQuest:'Q036',activeEvent:'WE012',day:5,
   questStatus:{Q025:'Completed',Q036:'Completed'},history:[first,finale],lastQuestOutcome:finale,
   serviceAccess:{L089:true},c3SavedFacilities:{L089:true},professionMastery3280:{Enchanting:10},
   questRewardReceipts33622:{arcane:{...first,instance},legendary:{...finale,instance,source:'mountain-heart-choice',mountainHeartChoice:'Seal'}}});
  game.campaign.masterworksDowntimeAuthority1061=instance;
  game.tiles={'0,0':{id:'L089',name:'High Forge',revealed:true,visited:true,enemies:[]}};
  game.lyra.x=0;game.lootDeck=configuredOrb?[]:['LT156'];
  game.inventory.Aldric=[item('LT105',2),item('LT037',1),item('LT155',1),item('LT159',1)];
  if(configuredOrb)game.inventory.Aldric.push(item('LT156',1));
  assert.equal(legacy.act(game,'Aldric','Craft').error,undefined);
  await fs.writeFile(file,JSON.stringify({state:{version:'3.14.3',game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  const al=await connect(port,'Aldric'),lyra=await connect(port,'Lyra');players.push(al,lyra);
  const initial=(await al.state()).data.game;
  assert.equal(legacy.legendaryForgeUnlocked(initial),true);
  const command={id:'physical-orb-frame',op:'CRAFT_RECIPE',type:'CraftRecipe',recipeId:'CR193',craftSite:'L089',token:legacy.token(initial)};
  const result=await al.command(command);
  if(!configuredOrb){
   assert.equal(result.type,'DOWNTIME_COMMAND_REJECTED');assert.match(result.data.reason,/Own LT156 and LT155/);
   assert.deepEqual((await al.state()).data.game,initial);
   return;
  }
  assert.equal(result.type,'DOWNTIME_COMMAND_ACK',result.data.reason);
  assert.deepEqual(result.data.result.materials.map(({id,qty})=>({id,qty})),[{id:'LT156',qty:1},{id:'LT037',qty:1},{id:'LT105',qty:2}]);
  assert.equal(result.data.result.goldSpent,0);
  const check=state=>{
   assert.deepEqual(state.inventory.Aldric,[item('LT155',1),item('LT159',1)]);
   assert.deepEqual(state.lootDiscard,['LT156','LT037','LT105','LT105']);
   assert.equal(state.gold,initial.gold);assert.equal(state.actions,initial.actions);
   assert.deepEqual(state.craftedSpecials.map(({recipeId,resultId,name,owner})=>({recipeId,resultId,name,owner})),
    [{recipeId:'CR193',resultId:'Legendary Treasure',name:'Framed Orb of the Celestial Gate',owner:'Aldric'}]);
   assert.deepEqual(state.partyQuestItems,[]);
  };
  check((await lyra.state()).data.game);
  for(const {socket} of players)socket.terminate();
  await stopHost(host);host=await startHost(dir,port);
  const resumed=await connect(port,'Aldric',al.token);players.push(resumed);
  const replay=await resumed.command(command);
  assert.equal(replay.data.duplicate,true);assert.deepEqual(replay.data.result,result.data.result);
  check((await resumed.state()).data.game);
 }finally{
  for(const {socket} of players)socket.terminate();
  await stopHost(host);
  await fs.rm(dir,{recursive:true,force:true});
 }
});


test('CR184 room owns the exact Armor across rollback, replay, strip and restart', {timeout:25000},async()=>{
 const equipment=require('../public/equipment-instances-1061.js');
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-protective-rune-room-')),players=[];
 let host;
 try{
  const game=fixture(),port=await reservePort(),file=path.join(dir,`${room}.json`);
  for(const field of ['masterworksDowntime1061','masterworksDowntimeAuthority1061'])delete game.campaign[field];
  game.campaign.professionMastery3280={Enchanting:4};
  game.gold=50;
  game.tiles['0,0'].facilities=['Enchanting Table'];
  game.equipped.Aldric={Weapon:'EQ003',Armor:'EQ082',Accessory:[]};
  game.inventory.Aldric=[item('LT069',2),item('LT061',1)];
  assert.equal(legacy.act(game,'Aldric','Craft').error,undefined);
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  const owner=await connect(port,'Aldric'),peer=await connect(port,'Lyra');
  players.push(owner,peer);
  const before=(await owner.state()).data.game,token=legacy.token(before);
  const targets=legacy.craftState(before,'Aldric','CR184').targets;
  assert.equal(targets.length,1);
  assert.equal(targets[0].slot,'Armor');
  const command={id:'paid-armor-rune',type:'CraftRecipe',op:'CRAFT_RECIPE',recipeId:'CR184',token,targetReference:targets[0].reference};
  assert.match((await peer.command({...command,hero:'Aldric'})).data.reason,/own connected Hero/);
  assert.match((await owner.command({...command,targetReference:'stale'})).data.reason,/selected Equipment changed/);
  await fs.mkdir(file+'.tmp');
  assert.match((await owner.command(command)).data.reason,/could not be saved/);
  assert.deepEqual((await owner.state()).data.game,before);
  await fs.rmdir(file+'.tmp');
  const receipt=await owner.command(command);
  assert.equal(receipt.type,'DOWNTIME_COMMAND_ACK',receipt.data.reason);
  const mounted=receipt.data.result.attachment.targetId;
  assert.equal(receipt.data.result.goldSpent,50);
  const sync=await peer.wait(0,p=>p.type==='STATE'&&p.revision===receipt.revision);
  assert.equal(equipment.protectiveRuneArmor(sync.data.game,'Aldric'),1);
  assert.equal(sync.data.game.gold,0);
  assert.equal(sync.data.game.actions,before.actions);
  assert.deepEqual(sync.data.game.lootDiscard,['LT069','LT069','LT061']);
  for(const player of players)player.socket.terminate();
  await stopHost(host);
  host=await startHost(dir,port);
  const restored=await connect(port,'Aldric',owner.token);players.push(restored);
  assert.equal(equipment.protectiveRuneArmor((await restored.state()).data.game,'Aldric'),1);
  assert.equal((await restored.command(command)).data.duplicate,true);
  const strip={id:'strip-armor-rune',op:'STRIP_CRAFTED_UPGRADE',type:'MasterworksStrip',token,targetId:mounted};
  assert.equal((await restored.command(strip)).type,'DOWNTIME_COMMAND_ACK');
  assert.equal((await restored.command(strip)).data.duplicate,true);
  const after=(await restored.state()).data.game;
  assert.equal(equipment.protectiveRuneArmor(after,'Aldric'),0);
  assert.equal(after.equipped.Aldric.Armor,'EQ082');
  assert.deepEqual(after.lootDiscard,['LT069','LT069','LT061']);
  assert.equal(after.gold,0);
 }finally{
  for(const player of players)player.socket.terminate();
  await stopHost(host);await fs.rm(dir,{recursive:true,force:true});
 }
});

test('CR184 room earns all the Ink and Crystal before mounting one saved Protective Armor Rune',{timeout:25000},async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-earned-armor-rune-')),players=[];
 const port=await reservePort(),file=path.join(dir,room+'.json'),drawControl=path.join(dir,'eligible-loot-roll.cjs');
 const game=fixture(),equipment=require('../public/equipment-instances-1061.js');
 const tile=(id,name,terrain,traits=[])=>({id,name,terrain,traits,revealed:true,visited:true,revealResolved:true,
  enemies:[],edges:{},searchCount:0,searchLimit:1});
 const coffer='SD028',cache='SD001';
 const input=[['LT069',2],['LT061',1]],startStock=['LT069','LT069','LT061','LT061'];
 Object.assign(game,{round:1,actions:3,gold:100,tiles:{'0,0':tile('L005','Ancient Ruins','Ruins',['Outdoor','Ruins'])},
  searchDeck:[{id:coffer}],lootDeck:startStock,lootDiscard:[],inventory:{Aldric:[],Lyra:[]}});
 game.lyra.x=0;
 game.equipped={Aldric:{Weapon:'EQ003',Armor:'EQ082',Accessory:[]},Lyra:{Weapon:'EQ037',Armor:'EQ087',Accessory:[]}};
 Object.assign(game.campaign,{currentQuest:'Q003',activeEvent:'WE001',day:1,downtime:false,lastQuestOutcome:null,history:[],
  questStatus:{Q003:'Available'},professionMastery3280:{Enchanting:4}});
 let host,owner,peer;
 const rpc=(socket,type,id,fields)=>socket.wait(socket.send(type,{id,questEpoch33626:epoch,round:1,...fields}),
  row=>row.data?.id===id&&[type+'_ACK',type+'_REJECTED'].includes(row.type));
 const ack=(packet,type)=>{
  assert.equal(packet.type,type+'_ACK',packet.data.reason);
  return packet.data;
 };
 const read=async()=>(await peer.state()).data.game;
 const search=async(id,expected)=>{
  const turn=ack(await rpc(owner,'TURN_COMMAND','claim-'+id,{hero:'Aldric',op:'CLAIM_TURN'}),'TURN_COMMAND');
  const draw=ack(await rpc(owner,'EXPLORATION_COMMAND','draw-'+id,
   {hero:'Aldric',op:'SEARCH_DRAW',tileKey:'0,0',eligibleCardIds:[id]}),'EXPLORATION_COMMAND');
  assert.equal(draw.result.pending.card.id,id);
  assert.equal(draw.turn.actions.Aldric,turn.turn.actions.Aldric-1);
  const resolve=ack(await rpc(owner,'EXPLORATION_COMMAND','resolve-'+id,
   {hero:'Aldric',op:'SEARCH_RESOLVE',canonicalHiddenCache1061:id===cache}),'EXPLORATION_COMMAND');
  const loot=id===cache?[resolve.result.hiddenCacheReward.itemId]:resolve.result.searchGoldReward.loot;
  assert.deepEqual(loot,expected);
  const settled=await read();
  assert.equal(settled.tiles['0,0'].searchCount,1);
  const second=await rpc(owner,'EXPLORATION_COMMAND','second-'+id,
   {hero:'Aldric',op:'SEARCH_DRAW',tileKey:'0,0',eligibleCardIds:[id]});
  assert.equal(second.type,'EXPLORATION_COMMAND_REJECTED');
  assert.match(second.data.reason,/reached its Search limit/);
  assert.deepEqual(await read(),settled);
  return {id,location:settled.tiles['0,0'].id,loot,actions:[turn.turn.actions.Aldric,draw.turn.actions.Aldric]};
 };
 try{
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  // The prepared Search draws take the first matching physical card from the selected finite supply.
  await fs.writeFile(drawControl,`const crypto=require('node:crypto'),original=crypto.randomInt;
crypto.randomInt=function(n,...more){return !more.length&&new Error().stack.includes('drawSearchLoot3305')?0:original.call(this,n,...more);};`);
  host=await startHost(dir,port,drawControl);
  owner=await connect(port,'Aldric');peer=await connect(port,'Lyra');players.push(owner,peer);
  const resume=async configure=>{
   const disk=JSON.parse(await fs.readFile(file,'utf8')),next=disk.state.game,before=structuredClone(next);
   owner.socket.terminate();peer.socket.terminate();await stopHost(host);
   if(configure){
    for(const key of ['roomAuthority3300','explorationAuthority3305','heroAuthority3303','phaseAuthority3311']){
     delete disk.state[key];delete next[key];
    }
    Object.assign(next,{activeHero:'Aldric',turnHero:'Aldric',passedHeroes32521:{},actions:3,hero:{x:0,y:0}});
    configure(next);
    await fs.writeFile(file,JSON.stringify(disk));
   }
   host=await startHost(dir,port);
   owner=await connect(port,'Aldric',owner.token);peer=await connect(port,'Lyra',peer.token);players.push(owner,peer);
   const loaded=await read();
   assert.equal(loaded.campaign.instanceId32537,game.campaign.instanceId32537);
   for(const key of ['gold','lootDeck','lootDiscard','inventory','equipped'])assert.deepEqual(loaded[key],before[key],key);
  };
  const cofferReceipt=await search(coffer,['LT069','LT069']);
  const ink=await read();
  assert.deepEqual(ink.inventory.Aldric,[item('LT069',2)]);
  assert.deepEqual(ink.lootDeck,['LT061','LT061']);
  assert.equal(ink.gold,125);
  await resume(g=>{
   Object.assign(g.campaign,{currentQuest:'Q009',activeEvent:'WE003',day:3,questStatus:{Q003:'Completed',Q009:'Available'}});
   g.tiles={'0,0':tile('L026','Crystal Cavern','Cave',['Underground','Crystal Cavern'])};g.searchDeck=[{id:cache}];
  });
  const cacheReceipt=await search(cache,['LT061']);
  const gathered=await read();
  assert.deepEqual(gathered.inventory.Aldric,[item('LT069',2),item('LT061',1)]);
  assert.deepEqual(gathered.lootDeck,['LT061']);
  await resume(g=>{
   const finished={quest:'Q046',event:'WE016',day:7,outcome:'Completed'};
   Object.assign(g.campaign,{currentQuest:'Q046',activeEvent:'WE016',day:8,downtime:true,history:[finished],lastQuestOutcome:finished,
    questStatus:{Q003:'Completed',Q009:'Completed',Q046:'Completed'},afterQuestExplore32920:{active:false},
    afterQuestExploreDismissed32920:{Q046:true},factionReputation3342:{spiritCourt:1},
    c4SavedSites:['L127','L128','L129'],serviceAccess:{L129:true}});
   g.tiles={'0,0':tile('L129','Spirit Court','Urban',['Eldergrove','Spirit'])};
  });
  const before=await read(),token=legacy.token(before);
  assert.equal(legacy.availableTool(before,'Aldric','Enchanting Table')?.id,'L129');
  const printed=legacy.recipe('CR184');
  assert.deepEqual([printed.profession,printed.tier,printed.tool,printed.actions,printed.gold,printed.resultId],
   ['Enchanting','III','Enchanting Table',4,50,'Upgrade']);
  assert.deepEqual(printed.materials.map(({id,qty})=>[id,qty]),input);
  ack(await owner.command({id:'choose-earned-rune-craft',type:'Craft',op:'ACTIVITY',token}),'DOWNTIME_COMMAND');
  const ready=await read(),quote=legacy.craftState(ready,'Aldric','CR184');
  assert.equal(quote.error,undefined);
  assert.equal(quote.targets.length,1);
  const target=quote.targets[0];
  assert.equal(target.slot,'Armor');
  const craft={id:'mount-earned-protective-rune',type:'CraftRecipe',op:'CRAFT_RECIPE',recipeId:'CR184',token,targetReference:target.reference};
  for(const [mutate,error] of [
   [trial=>{trial.campaign.professionMastery3280.Enchanting=2},/Enchanting Tier III/],
   [trial=>{trial.campaign.factionReputation3342.spiritCourt=-1},/Requires Enchanting Table/],
   [trial=>{trial.campaign.facilityChanges={L129:{disabled:['Enchanting Table']}}},/Requires Enchanting Table/],
   [trial=>{trial.gold=49},/Gold 49\/50/],
   [trial=>{trial.inventory.Aldric[0].qty=1},/Missing Runic Ink: 1\/2/],
   [trial=>{trial.inventory.Aldric.pop()},/Missing Crystal Shard: 0\/1/],
  ]){
   const trial=structuredClone(ready);mutate(trial);
   const unchanged=structuredClone(trial);
   assert.match(legacy.craft(trial,'Aldric','CR184',{targetReference:target.reference}).error,error);
   assert.deepEqual(trial,unchanged);
  }
  assert.match((await peer.command({...craft,hero:'Aldric'})).data.reason,/own connected Hero/);
  assert.match((await owner.command({...craft,id:'earned-rune-stale-target',targetReference:'stale'})).data.reason,/selected Equipment changed/);
  await fs.mkdir(file+'.tmp');
  try{
   assert.match((await owner.command(craft)).data.reason,/could not be saved/);
   assert.deepEqual(await read(),ready);
  }finally{await fs.rmdir(file+'.tmp');}
  const receipt=ack(await owner.command(craft),'DOWNTIME_COMMAND').result;
  assert.equal(receipt.goldSpent,50);
  assert.deepEqual(receipt.materials.map(({id,qty})=>[id,qty]),input);
  const verify=g=>{
   const armor=equipment.equippedAt(g,'Aldric','Armor');
   assert.equal(armor.id,'EQ082');
   assert.equal(armor.instanceId,receipt.attachment.targetId);
   assert.equal(armor.attachment.id,'CR184');
   assert.equal(equipment.protectiveRuneArmor(g,'Aldric'),1);
   assert.equal(equipment.protectiveRuneArmor(g,'Lyra'),0);
   assert.equal(g.gold,75);
   assert.deepEqual(g.lootDeck,['LT061']);
   assert.deepEqual(g.lootDiscard,['LT069','LT069','LT061']);
   assert.deepEqual(g.inventory,{Aldric:[],Lyra:[]});
   assert.deepEqual([g.actions,g.lyra.actions],[ready.actions,ready.lyra.actions]);
  };
  verify(await read());
  verify(JSON.parse(await fs.readFile(file,'utf8')).state.game);
  await resume();
  const replay=ack(await owner.command(craft),'DOWNTIME_COMMAND');
  assert.equal(replay.duplicate,true);
  assert.deepEqual(replay.result,receipt);
  verify(await read());
  t.diagnostic('The same room earns both Runic Ink copies in a Q003 L005 Sealed Coffer and the Crystal Shard from a paid Q009 L026 Hidden Cache. Travel, outcomes, Armor custody, mastery and the Friendly Spirit Court checkpoint are declared.');
  t.diagnostic(JSON.stringify({receipt,sources:[cofferReceipt,cacheReceipt],checkpoints:['Q003','Q009','Q046 Downtime'],
   gold:[ready.gold,75],deck:['LT061'],discard:['LT069','LT069','LT061'],restarted:true}));
 }finally{
  for(const player of players)player.socket.terminate();
  await stopHost(host);await fs.rm(dir,{recursive:true,force:true});
 }
});

test('Runic Apprentice’s Staff consumes the exact Encounter discount only once in the authenticated room', {timeout:20000}, async()=>{
 const W=require('../public/enemy-world-v1074.js');
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-runic-apprentice-room-')),players=[];
 let host;
 try{
  const game=fixture(),port=await reservePort(),file=path.join(dir,`${room}.json`),hero='Vaelis';
  for(const field of ['masterworksDowntime1061','masterworksDowntimeAuthority1061'])delete game.campaign[field];
  game.campaign.professionMastery3280={Enchanting:4};
  game.gold=50;game.partyHeroes=['Vaelis','Aldric'];game.activeHero=hero;
  const spell=(id,name,rules)=>({id,uid:'arcane-'+id,name,rules,category:'Attack',speed:'Action',cost:2,range:'Your Location',traits:'Arcane; Spell'});
  const first=spell('H004-004','Arcane Surge','Make a basic Attack.'),second=spell('H004-003','Frost Nova','Each chosen enemy suffers a basic Attack.');
  game.heroRuntimeStates={Vaelis:{hp:12,maxHp:12,x:0,y:0,actions:3,conditions:[],hand:[first,second],deck:[],discard:[]}};
  game.inventory={Vaelis:[item('LT069',2),item('LT064',1)],Aldric:[]};
  game.equipped={Vaelis:{Weapon:'EQ061',Accessory:[]},Aldric:{Accessory:[]}};
  game.tiles['0,0'].facilities=['Enchanting Table'];game.tiles['0,0'].revealed=true;
  assert.equal(legacy.act(game,hero,'Craft').error,undefined);
  const target=legacy.craftState(game,hero,'CR183').targets.find(row=>row.slot==='Weapon');
  const craft=legacy.craft(game,hero,'CR183',{targetReference:target.reference,commandId:'socket-apprentice-craft'});
  assert.equal(craft.error,undefined);
  game.campaign.downtime=false;delete game.campaign.lastQuestOutcome;game.campaign.questStatus={Q025:'Available'};
  const encounter='ENC1070-apprentice-proof';
  game.activeEncounter320={id:'EN001',token:encounter,name:'Goblin Ambush'};
  game.tiles['0,0'].enemies=[{id:'E029',hp:30,max:30,armor:0,conditions:[],encounterToken:encounter}];
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  const owner=await connect(port,hero),peer=await connect(port,'Aldric');players.push(owner,peer);
  const exchange=(type,data)=>owner.wait(owner.send(type,{hero,round:game.round,questEpoch33626:epoch,...data}),packet=>
   [type+'_ACK',type+'_REJECTED'].includes(packet.type)&&packet.data.id===data.id);
  assert.equal((await exchange('TURN_COMMAND',{id:'start-apprentice-turn',op:'CLAIM_TURN'})).type,'TURN_COMMAND_ACK');
  const current=async()=> (await owner.state()).data.game;
  const strike=async(id,card,proof)=>{
   const g=await current(),enemy=g.tiles['0,0'].enemies[0];
   const attack={attackerId:hero,isAttack:true,melee:true,eventId:id+'-hit',equipmentCard1061:card.id,
    etchedWeapon1061:{weaponId:'EQ061',instanceId:craft.attachment.targetId,slot:'Weapon',cardId:card.id,cardUid:card.uid,...proof}};
   const change={enemyId:enemy.roomEnemyId3301,hpDelta:-4};
   return exchange('COMBAT_COMMAND',{id,changes:[change],sourceHash1074:W.C.source.sha256,enemyEvents1074:[
    {enemyId:change.enemyId,incoming:3,afterDamage:4,beforeState:enemy.enemyState1074||{},attack,sourceHash1074:W.C.source.sha256}
   ]});
  };
  const staffCast={cardId:first.id,cardUid:first.uid,encounter};
  const spellweaverCast={cardId:first.id,cardUid:first.uid,round:game.round};
  const zero=await strike('first-apprentice-spell',first,{staffCast,spellweaverCast});
  assert.equal(zero.type,'COMBAT_COMMAND_ACK',zero.data.reason);
  const state=await current();
  assert.equal(state.heroRuntimeStates.Vaelis.actions,3);
  assert.equal(state.tiles['0,0'].enemies[0].hp,26);
  assert.deepEqual(state.enemyRules1074.runicApprenticeCasts1061.Vaelis,{...staffCast,attack:true});
  const replay=await strike('fresh-id-old-apprentice-proof',first,{staffCast,spellweaverCast});
  assert.equal(replay.type,'COMBAT_COMMAND_REJECTED');
  assert.match(replay.data.reason,/actual Attack with this etched Weapon/);
  assert.equal((await current()).tiles['0,0'].enemies[0].hp,26);
  const paid=await exchange('TURN_COMMAND',{id:'full-second-arcane-cost',op:'ADJUST_ACTIONS',delta:-2,reason:'runic-weapon-attack-payment',combatPending33621:true});
  assert.equal(paid.type,'TURN_COMMAND_ACK',paid.data.reason);
  const ordinary=await strike('second-apprentice-spell',second,{});
  assert.equal(ordinary.type,'COMBAT_COMMAND_ACK',ordinary.data.reason);
  assert.equal((await peer.state()).data.game.tiles['0,0'].enemies[0].hp,22);
  assert.equal((await current()).heroRuntimeStates.Vaelis.actions,1);
 }finally{
  for(const player of players)player.socket.terminate();
  await stopHost(host);await fs.rm(dir,{recursive:true,force:true});
 }
});

test('Time Stop rejects unearned uses and holds a zero-Action room turn until its durable choice', {timeout:20000}, async()=>{
 const W=require('../public/enemy-world-v1074.js');
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-time-stop-room-')),players=[];
 let host;
 try{
  const game=fixture(),port=await reservePort(),file=path.join(dir,`${room}.json`),hero='Vaelis';
  delete game.campaign.lastQuestOutcome;
  game.campaign.downtime=false;game.campaign.questStatus={Q025:'Available'};game.partyHeroes=[hero,'Aldric'];game.activeHero=hero;
  const timeStop={id:'H004-020',uid:'owned-time-stop',name:'Time Stop',category:'Signature',speed:'Action',cost:3,traits:'Arcane; Spell'};
  const spell={id:'H004-001',uid:'owned-bolt',name:'Arcane Bolt',category:'Attack',speed:'Action',cost:1,range:'Your Location',traits:'Arcane; Spell',rules:'Make a basic Attack.'};
  game.heroRuntimeStates={Vaelis:{hp:12,maxHp:12,x:0,y:0,actions:3,conditions:[],hand:[timeStop,spell],deck:[],discard:[],playedSpellRound:game.round}};
  game.inventory={Vaelis:[],Aldric:[]};game.equipped={Vaelis:{Weapon:'EQ063',Accessory:[]},Aldric:{Accessory:[]}};
  game.tiles['0,0'].revealed=true;
  game.tiles['0,0'].enemies=[{id:'E029',hp:30,max:30,armor:0,conditions:[]}];
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  let owner=await connect(port,hero),peer=await connect(port,'Aldric');players.push(owner,peer);
  const exchange=(type,data,player=owner)=>player.wait(player.send(type,{hero,round:game.round,questEpoch33626:epoch,...data}),packet=>
   [type+'_ACK',type+'_REJECTED'].includes(packet.type)&&packet.data.id===data.id);
  const current=async()=> (await owner.state()).data.game;
  const strike=async(id,claim,player=owner)=>{
   const g=await current(),enemy=g.tiles['0,0'].enemies[0],enemyId=enemy.roomEnemyId3301;
   const attack={attackerId:hero,isAttack:true,melee:true,eventId:id+'-hit',equipmentCard1061:spell.id,timeStopCardUid1061:spell.uid};
   return exchange('COMBAT_COMMAND',{id,weaponAttack33621:{runicTimeStop1061:claim},changes:[{enemyId,hpDelta:-3}],
    sourceHash1074:W.C.source.sha256,enemyEvents1074:[{enemyId,incoming:3,afterDamage:3,beforeState:enemy.enemyState1074||{},attack,sourceHash1074:W.C.source.sha256}]},player);
  };
  const command={id:'use-time-stop',op:'RUNIC_TIME_STOP_START_1061',cardUid:timeStop.uid};
  assert.equal((await exchange('TURN_COMMAND',{id:'start-vaelis-turn',op:'CLAIM_TURN'})).type,'TURN_COMMAND_ACK');
  assert.equal((await strike('no-printed-offer',{offerId:'fake',cardId:spell.id,cardUid:spell.uid})).type,'COMBAT_COMMAND_REJECTED');
  assert.equal((await exchange('MECHANICS_COMMAND',command,peer)).type,'MECHANICS_COMMAND_REJECTED');
  await fs.mkdir(file+'.tmp');
  assert.match((await exchange('MECHANICS_COMMAND',command)).data.reason,/could not be saved/);
  assert.equal((await current()).heroRuntimeStates.Vaelis.actions,3);
  assert.equal((await current()).campaign.runicTimeStopUse1061,undefined);
  await fs.rmdir(file+'.tmp');
  const accepted=await exchange('MECHANICS_COMMAND',command);
  assert.equal(accepted.type,'MECHANICS_COMMAND_ACK',accepted.data.reason);
  assert.equal(accepted.data.result.cost,3);
  assert.equal(accepted.data.turn.actions.Vaelis,0);
  assert.equal(accepted.data.turn.pendingByHero.Vaelis,true);
  const offer=(await current()).runicTimeStopOffer1061;
  assert.ok(offer.id);
  assert.match((await exchange('TURN_COMMAND',{id:'pass-unresolved-time-stop',op:'PASS'})).data.reason,/additional Time Stop card/);
  const noPending=await exchange('TURN_COMMAND',{id:'false-pending-time-stop',op:'STATUS',pending:false});
  assert.equal(noPending.data.turn.pendingByHero.Vaelis,true);
  await stopHost(host);
  host=await startHost(dir,port);
  owner=await connect(port,hero);players.push(owner);
  const joined=await current();
  assert.equal(joined.runicTimeStopOffer1061.id,offer.id);
  assert.equal(joined.roomAuthority3300.turnHero,'Vaelis');
  assert.equal((await exchange('MECHANICS_COMMAND',command)).data.duplicate,true);
  const claim={offerId:offer.id,cardId:spell.id,cardUid:spell.uid};
  await fs.mkdir(file+'.tmp');
  assert.equal((await strike('retry-time-stop-bolt',claim)).type,'COMBAT_COMMAND_REJECTED');
  assert.equal((await current()).runicTimeStopOffer1061.id,offer.id);
  assert.equal((await current()).tiles['0,0'].enemies[0].hp,30);
  await fs.rmdir(file+'.tmp');
  const hit=await strike('retry-time-stop-bolt',claim);
  assert.equal(hit.type,'COMBAT_COMMAND_ACK',hit.data.reason);
  const done=await current();
  assert.equal(done.runicTimeStopOffer1061,undefined);
  assert.deepEqual(done.heroRuntimeStates.Vaelis.discard.map(card=>card.id),[timeStop.id,spell.id]);
  assert.equal(done.heroRuntimeStates.Vaelis.actions,0);
  assert.equal(done.tiles['0,0'].enemies[0].hp,27);
  assert.equal((await strike('repeat-time-stop-bolt',claim)).type,'COMBAT_COMMAND_REJECTED');
 }finally{
  for(const player of players)player.socket.terminate();
  await stopHost(host);await fs.rm(dir,{recursive:true,force:true});
 }
});

for(const mode of ['progression','parallel','echo'])test(mode==='echo'?'Runic Vaelis Master of Reality echoes exactly three actual Spells':
 mode==='parallel'?'Runic Vaelis Parallel Casting authorizes one zero-Action different Spell':
 'Runic Vaelis progression accepts the two earned same-round Spell discounts, once each', {timeout:20000}, async()=>{
 const parallel=mode!=='progression',echo=mode==='echo';
 const W=require('../public/enemy-world-v1074.js');
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-runic-progression-room-')),players=[];
 let host;
 try{
  const game=fixture(),port=await reservePort(),file=path.join(dir,`${room}.json`),hero='Vaelis';
  for(const field of ['masterworksDowntime1061','masterworksDowntimeAuthority1061'])delete game.campaign[field];
  game.campaign.professionMastery3280={Enchanting:4};
  game.gold=50;game.partyHeroes=[hero,'Aldric'];game.activeHero=hero;
  game.levels={Vaelis:echo?16:parallel?14:9,Aldric:1};game.xp={Vaelis:echo?13500:parallel?10400:4400,Aldric:0};
  const targetTile=cardId=>cardId==='H004-006'?'1,0':'0,0';
  const targetHealth=g=>Object.fromEntries(['0,0','1,0'].map(key=>[key,g.tiles[key].enemies[0].hp]));
  const spell=(id,name,cost=2)=>({id,uid:'progression-'+id,name,rules:'Make a basic Attack.',category:'Attack',speed:'Action',cost,
   range:id==='H004-006'?'Connected Location':'Your Location',traits:'Arcane; Spell'});
  const cards=[spell('H004-004','Arcane Surge'),parallel?spell('H004-001','Arcane Bolt',1):spell('H004-003','Frost Nova'),spell('H004-006','Meteor Shard')];
  game.heroRuntimeStates={Vaelis:{hp:12,maxHp:12,x:0,y:0,actions:3,conditions:[],hand:cards,deck:[],discard:[]}};
  game.inventory={Vaelis:[item('LT069',2),item('LT064',1)],Aldric:[]};game.equipped={Vaelis:{Weapon:'EQ063',Accessory:[]},Aldric:{Accessory:[]}};
  game.tiles['0,0'].facilities=['Enchanting Table'];game.tiles['0,0'].revealed=true;
  assert.equal(legacy.act(game,hero,'Craft').error,undefined);
  const target=legacy.craftState(game,hero,'CR183').targets.find(row=>row.slot==='Weapon');
  const craft=legacy.craft(game,hero,'CR183',{targetReference:target.reference,commandId:'room-progression-etching'});
  assert.equal(craft.error,undefined);
  game.campaign.downtime=false;delete game.campaign.lastQuestOutcome;game.campaign.questStatus={Q025:'Available'};
  game.tiles['1,0'].revealed=true;
  for(const key of ['0,0','1,0'])game.tiles[key].enemies=[{id:'E029',hp:30,max:30,armor:0,conditions:[]}];
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  const owner=await connect(port,hero),peer=await connect(port,'Aldric');players.push(owner,peer);
  const exchange=(type,data)=>owner.wait(owner.send(type,{hero,round:game.round,questEpoch33626:epoch,...data}),packet=>
   [type+'_ACK',type+'_REJECTED'].includes(packet.type)&&packet.data.id===data.id);
  assert.equal((await exchange('TURN_COMMAND',{id:'start-progression-turn',op:'CLAIM_TURN'})).type,'TURN_COMMAND_ACK');
  const current=async()=> (await owner.state()).data.game;
  const strike=async(id,card,proof,echoClaim)=>{
   const g=await current(),tileKey=targetTile(card.id),enemy=g.tiles[tileKey].enemies[0],enemyId=enemy.roomEnemyId3301;
   const attack={attackerId:hero,isAttack:true,melee:tileKey==='0,0',eventId:id+'-hit',equipmentCard1061:card.id,
    ...(card.id==='H004-006'?{equipmentCardUid1061:card.uid}:{}),
    etchedWeapon1061:{weaponId:'EQ063',instanceId:craft.attachment.targetId,slot:'Weapon',cardId:card.id,cardUid:card.uid,...proof},
    ...(echoClaim?{runicEchoUid1061:card.uid}:{})};
   return exchange('COMBAT_COMMAND',{id,...(echoClaim?{weaponAttack33621:{runicRealityEcho1061:echoClaim}}:{}),changes:[{enemyId,hpDelta:-4}],sourceHash1074:W.C.source.sha256,enemyEvents1074:[
    {enemyId,incoming:3,afterDamage:4,beforeState:enemy.enemyState1074||{},attack,sourceHash1074:W.C.source.sha256}
   ]});
  };
  const claim=(card,previous)=>({cardId:card.id,cardUid:card.uid,round:game.round,...(previous?{previous}:{})});
  const parallelClaim={...claim(cards[1]),firstCardId:cards[0].id,firstCardUid:cards[0].uid};
  assert.equal((await strike('unearned-progression',cards[1],{progressionCast:claim(cards[1],1)})).type,'COMBAT_COMMAND_REJECTED');
  if(parallel)assert.equal((await strike('unearned-parallel',cards[1],{parallelCast:parallelClaim})).type,'COMBAT_COMMAND_REJECTED');
  let remaining=3;
  const health={'0,0':30,'1,0':30};
  if(echo){
   assert.equal((await strike('unearned-echo',cards[0],{},{cardId:cards[0].id,cardUid:cards[0].uid,sourceUid:cards[0].uid})).type,'COMBAT_COMMAND_REJECTED');
   const command={id:'use-master-reality',op:'RUNIC_MASTER_REALITY_1061'};
   await fs.mkdir(file+'.tmp');
   assert.match((await exchange('MECHANICS_COMMAND',command)).data.reason,/could not be saved/);
   assert.equal((await current()).heroRuntimeStates.Vaelis.actions,3);
   await fs.rmdir(file+'.tmp');
   const started=await exchange('MECHANICS_COMMAND',command);
   assert.equal(started.type,'MECHANICS_COMMAND_ACK',started.data.reason);
   assert.equal(started.data.result.cost,1);
   assert.equal((await exchange('MECHANICS_COMMAND',{...command,id:'repeat-master-reality'})).type,'MECHANICS_COMMAND_REJECTED');
   remaining--;
  }
  for(let index=0;index<cards.length;index++){
   const card=cards[index],cast=claim(card,index);
   if(!parallel||index!==1){
    const paid=await exchange('TURN_COMMAND',{id:'pay-progression-'+index,op:'ADJUST_ACTIONS',delta:-1,reason:'runic-weapon-attack-payment',combatPending33621:true});
    assert.equal(paid.type,'TURN_COMMAND_ACK',paid.data.reason);
    remaining--;
   }
   if(index===1)assert.equal((await strike('wrong-progression-step',card,{progressionCast:claim(card,2)})).type,'COMBAT_COMMAND_REJECTED');
   const proof=index?{progressionCast:cast}:{spellweaverCast:cast};
   if(parallel&&index===1)proof.parallelCast=parallelClaim;
   const hit=await strike('progression-cast-'+index,card,proof);
   assert.equal(hit.type,'COMBAT_COMMAND_ACK',hit.data.reason);
   health[targetTile(card.id)]-=4;
   const g=await current();
   assert.equal(g.heroRuntimeStates.Vaelis.actions,remaining);
   assert.deepEqual(targetHealth(g),health);
   if(echo){
    const grant=Object.values(g.runicMasterReality1061.echoes).find(row=>row.sourceUid===card.uid);
    const copy=g.heroRuntimeStates.Vaelis.hand.find(row=>row.uid===grant.uid);
    const echoClaim={cardId:copy.id,cardUid:copy.uid,sourceUid:card.uid};
    assert.equal(copy.cost,0);
    if(index===2)assert.equal(g.roomAuthority3300.turnHero,'Vaelis');
    assert.equal((await strike('forged-echo-'+index,copy,{},{...echoClaim,sourceUid:'fake-copy'})).type,'COMBAT_COMMAND_REJECTED');
    const spent=await strike('echo-'+index,copy,{},echoClaim);
    assert.equal(spent.type,'COMBAT_COMMAND_ACK',spent.data.reason);
    health[targetTile(card.id)]-=4;
    const next=await current();
    assert.equal(next.heroRuntimeStates.Vaelis.actions,remaining);
    assert.deepEqual(targetHealth(next),health);
    assert.equal(next.runicMasterReality1061.echoes[copy.uid].used,true);
    assert.equal(Object.values(next.runicMasterReality1061.echoes).length,index+1);
    for(const zone of ['hand','deck','discard'])assert.equal(next.heroRuntimeStates.Vaelis[zone].some(row=>row.uid===copy.uid),false);
    assert.equal((await strike('repeat-echo-'+index,copy,{},echoClaim)).type,'COMBAT_COMMAND_REJECTED');
   }
   assert.deepEqual(g.enemyRules1074.runicVaelisSpells1061.resolved.map(row=>row.cardUid),cards.slice(0,index+1).map(row=>row.uid));
  }
  if(parallel){
   assert.deepEqual((await current()).enemyRules1074.runicVaelisSpells1061.parallel,parallelClaim);
   assert.equal((await strike('no-repeat-parallel',cards[1],{parallelCast:parallelClaim})).type,'COMBAT_COMMAND_REJECTED');
  }
  assert.equal((await strike('duplicate-progression',cards[2],{progressionCast:claim(cards[2],2)})).type,'COMBAT_COMMAND_REJECTED');
  assert.deepEqual(targetHealth((await peer.state()).data.game),health);
 }finally{
  for(const player of players)player.socket.terminate();
  await stopHost(host);await fs.rm(dir,{recursive:true,force:true});
 }
});

for(const useCard of [false,true])test(`Relentless Fury authenticates the last-Action ${useCard?'Savage Chop':'Basic Attack'} defeat, exact Rune, and saved free choice`,{timeout:25000},async()=>{
 const directory=await fs.mkdtemp(path.join(os.tmpdir(),'asc-relentless-fury-room-'));
 const players=[];
 let host;
 try{
  const game=fixture(),port=await reservePort(),file=path.join(directory,`${room}.json`);
  const W=require('../public/enemy-world-v1074.js');
  const A=require('../public/enemy-hero-attack-v1074.js');
  const Fury=require('../public/garruk-relentless-fury-1061.js');
  const hero='Garruk';
  const card={id:'H012-001',uid:'held-savage-chop',name:'Savage Chop',rules:'Make an Attack with +2 Attack against one Enemy in your Location.',traits:'Martial; Axe',
   category:'Attack',speed:'Action',cost:1,range:'Your Location'};
  game.partyHeroes=[hero,'Aldric'];game.activeHero=hero;game.actions=2;game.hero={x:1,y:0};game.xp.Garruk=4400;
  game.levels={Garruk:9,Aldric:1};game.gold=50;
  game.heroRuntimeStates={Garruk:{hp:6,maxHp:12,x:0,y:0,actions:1,conditions:[],hand:useCard?[card]:[],deck:[],discard:[]}};
  game.inventory={Garruk:[item('LT069',2),item('LT064',1)],Aldric:[]};
  game.equipped={Garruk:{Weapon:'EQ004',Accessory:[]},Aldric:{Accessory:[]}};
  game.campaign.professionMastery3280={Enchanting:4};
  game.tiles['0,0'].facilities=['Enchanting Table'];game.tiles['0,0'].revealed=true;
  assert.equal(legacy.act(game,hero,'Craft').error,undefined);
  const selected=legacy.craftState(game,hero,'CR183').targets.find(target=>target.slot==='Weapon');
  const craft=legacy.craft(game,hero,'CR183',{targetReference:selected.reference,commandId:'room-garruk-fury-rune'});
  assert.equal(craft.error,undefined);
  game.campaign.downtime=false;delete game.campaign.lastQuestOutcome;
  game.campaign.questStatus={Q025:'Available'};
  game.roomAuthority3300={version:'3.36.21',round:game.round,phase:'Hero Phase',turnHero:hero,seq:4,activationSeq:1,
   actions:{Garruk:1,Aldric:2},started:{Garruk:true,Aldric:false},passed:{Garruk:false,Aldric:false},startSeqByHero:{Garruk:1,Aldric:0}};
  const enemy=(name,hp)=>({id:'E029',name,hp,max:hp,armor:0,conditions:[]});
  game.tiles['0,0'].enemies=[enemy('Trigger target',2),enemy('Fury target',30)];
  game.tiles['1,0'].enemies=[enemy('Distant enemy',30)];
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(directory,port);
  let owner=await connect(port,hero);
  const peer=await connect(port,'Aldric');
  players.push(owner,peer);
  const send=(type,data,actor=owner)=>actor.wait(actor.send(type,{hero,round:game.round,questEpoch33626:epoch,...data}),packet=>
   (packet.type===type+'_ACK'||packet.type===type+'_REJECTED')&&packet.data.id===data.id);
  const current=async()=>(await owner.state()).data.game;
  const baseline=await current();
  const [first,other]=baseline.tiles['0,0'].enemies;
  const remote=baseline.tiles['1,0'].enemies[0];
  assert.equal(Fury.qualifies(baseline,hero),true);
  const exact=A.etchedWeaponAttack(baseline,hero,{tileKey:'0,0',basic:!useCard,...(useCard?{card}:{})});
  assert.ok(exact);
  const follow={id:'resolve-fury',op:'GARRUK_RELENTLESS_FURY_1061',offerId:'garruk-hit',targetId:other.roomEnemyId3301};
  assert.equal((await send('MECHANICS_COMMAND',follow)).type,'MECHANICS_COMMAND_REJECTED');
  const paid=await send('TURN_COMMAND',{id:'fury-primary-payment',op:'ADJUST_ACTIONS',delta:-1,
   reason:'relentless-fury-attack-payment',combatPending33621:true});
  assert.equal(paid.type,'TURN_COMMAND_ACK',paid.data.reason);
  const waiting=await current();
  assert.equal(waiting.roomAuthority3300.turnHero,hero);
  assert.equal(waiting.roomAuthority3300.actions.Garruk,0);
  const original={id:'fury-primary',changes:[{enemyId:first.roomEnemyId3301,hpDelta:-2}],
   weaponAttack33621:{enemyId:first.roomEnemyId3301},sourceHash1074:W.C.source.sha256,enemyEvents1074:[
    {enemyId:first.roomEnemyId3301,incoming:1,afterDamage:2,beforeState:first.enemyState1074||{},sourceHash1074:W.C.source.sha256,
     attack:{attackerId:hero,isAttack:true,melee:true,weaponAttack:true,eventId:'garruk-hit',etchedWeapon1061:exact,relentlessFuryAttack1061:true,
      ...(useCard?{equipmentCard1061:card.id,relentlessFuryCard1061:card.uid}:{})}}
   ]};
  const defeated=await send('COMBAT_COMMAND',original);
  assert.equal(defeated.type,'COMBAT_COMMAND_ACK',defeated.data.reason);
  const pending=await current(),proof=Fury.pending(pending);
  assert.equal(proof.id,'garruk-hit');
  assert.equal(proof.enemyId,first.roomEnemyId3301);
  assert.equal(proof.weapon.instanceId,craft.attachment.targetId);
  assert.equal(pending.roomAuthority3300.actions.Garruk,0);
  assert.equal(pending.roomAuthority3300.turnHero,hero);
  assert.equal((await send('TURN_COMMAND',{id:'skip-fury-turn',op:'PASS'})).type,'TURN_COMMAND_REJECTED');
  assert.equal((await send('MECHANICS_COMMAND',{...follow,id:'remote-fury',targetId:remote.roomEnemyId3301})).type,'MECHANICS_COMMAND_REJECTED');
  assert.equal((await send('MECHANICS_COMMAND',{...follow,id:'other-hero-fury'},peer)).type,'MECHANICS_COMMAND_REJECTED');

  owner.socket.terminate();
  owner=await connect(port,hero,owner.token);players.push(owner);
  assert.deepEqual(Fury.pending(await current()),proof);
  await fs.mkdir(file+'.tmp');
  const failed=await send('MECHANICS_COMMAND',follow);
  assert.match(failed.data.reason,/could not be saved/);
  assert.deepEqual(Fury.pending(await current()),proof);
  assert.equal((await current()).tiles['0,0'].enemies[0].hp,30);
  await fs.rmdir(file+'.tmp');

  // Compare to the exact same physical Basic before the extra one point.
  const baseDamage=A.preview(pending,hero,{key:'0,0'}).attackValue;
  const freed=await send('MECHANICS_COMMAND',follow);
  assert.equal(freed.type,'MECHANICS_COMMAND_ACK',freed.data.reason);
  const done=(await peer.state()).data.game;
  assert.equal(done.roomAuthority3300.actions.Garruk,0);
  assert.equal(Fury.pending(done),null);
  assert.equal(Fury.receipt(done).attack.damage,baseDamage+1);
  assert.equal(Fury.receipt(done).attack.etched,true);
  assert.equal(done.tiles['0,0'].enemies[0].hp,30-baseDamage-1);
  assert.equal(done.tiles['1,0'].enemies[0].hp,30);
  const duplicate=await send('MECHANICS_COMMAND',follow);
  assert.ok(duplicate.data.duplicate===true||duplicate.type==='MECHANICS_COMMAND_REJECTED');
  assert.deepEqual(Fury.receipt((await peer.state()).data.game),Fury.receipt(done));
  const saved=JSON.parse(await fs.readFile(file,'utf8')).state.game;
  assert.deepEqual(Fury.receipt(saved),Fury.receipt(done));
 }finally{
  for(const client of players)client.socket.terminate();
  await stopHost(host);
  await fs.rm(directory,{recursive:true,force:true});
 }
});

test('CR174 room earns the Caravan Ledger, pays the three documents, and retains one Dossier on restart', {timeout:25000}, async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-goblin-dossier-room-'));
 const players=[];
 let host;
 try{
  const game=fixture(),port=await reservePort(),file=path.join(dir,`${room}.json`);
  const prior=[{quest:'Q001',event:'WE001',day:1,outcome:'Completed'},
   {quest:'Q004',event:'WE002',day:2,outcome:'Completed'}];
  Object.assign(game.campaign,{instanceId32537:'goblin-dossier',masterworksDowntimeAuthority1061:'goblin-dossier',
   currentQuest:'Q007',activeEvent:'WE003',day:3,history:prior,lastQuestOutcome:prior[1],downtime:false,
   questStatus:{Q001:'Completed',Q004:'Completed',Q007:'Available'},professionMastery3280:{Artificing:4},serviceAccess:{L000:true}});
  game.tiles={'0,0':{id:'L047',name:'Merchant Caravan',type:'Caravan',terrain:'Road',traits:['Outdoor','Caravan'],
   revealed:true,revealResolved:true,visited:true,searchCount:0,searchLimit:1,enemies:[]}};
  game.lyra.x=0;game.actions=3;
  game.partyQuestItems=['LT121','LT122','LT118'];
  game.lootDeck=['LT031','LT114','LT034'];
  game.searchDeck=[{id:'SD001',name:'Hidden Cache',elig:['Any'],text:'Draw 1 Loot card.',followUp:'Loot'}];
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  let al=await connect(port,'Aldric'),lyra=await connect(port,'Lyra');
  players.push(al,lyra);
  const aldricToken=al.token,lyraToken=lyra.token;
  const rpc=async(type,op,args={})=>{
   const id=`cr174-${op}`;
   const answer=await al.wait(al.send(type,{id,op,hero:'Aldric',round:game.round,questEpoch33626:epoch,...args}),
    packet=>packet.data?.id===id&&[`${type}_ACK`,`${type}_REJECTED`].includes(packet.type));
   assert.equal(answer.type,`${type}_ACK`,answer.data.reason);
   return answer.data;
  };
  const claim=await rpc('TURN_COMMAND','CLAIM_TURN');
  assert.equal(claim.turn.actions.Aldric,3);
  const search=await rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD001']});
  assert.equal(search.turn.actions.Aldric,2);
  assert.equal(search.result.pending.card.id,'SD001');
  const award=await rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{canonicalHiddenCache1061:true});
  assert.equal(award.result.hiddenCacheReward.itemId,'LT114');
  const found=(await lyra.state()).data.game;
  assert.deepEqual(found.inventory.Aldric,[item('LT114',1)]);
  assert.deepEqual(found.partyQuestItems,['LT121','LT122','LT118']);
  assert.deepEqual(found.lootDeck,['LT031','LT034']);

  al.socket.terminate();lyra.socket.terminate();await stopHost(host);
  const disk=JSON.parse(await fs.readFile(file,'utf8')),next=disk.state.game;
  const outcome={quest:'Q007',event:'WE003',day:3,outcome:'Completed'};
  Object.assign(next.campaign,{day:4,downtime:true,lastQuestOutcome:outcome,afterQuestExplore32920:{active:false},
   afterQuestExploreDismissed32920:{Q007:true},history:[...prior,outcome]});
  next.campaign.questStatus.Q007='Completed';
  next.tiles={'0,0':{id:'L000',name:'Stonebrook',revealed:true,visited:true,enemies:[]}};
  await fs.writeFile(file,JSON.stringify(disk));
  t.diagnostic('Hosted from a cleared Q007 Merchant Caravan with Q001 Orders and Q004 Journal already retained. Quest completion and the Stonebrook return are staged; the paid Ledger Search and Dossier craft settle in the same saved campaign.');
  host=await startHost(dir,port);
  al=await connect(port,'Aldric',aldricToken);lyra=await connect(port,'Lyra',lyraToken);players.push(al,lyra);
  const ready=(await al.state()).data.game;
  for(const field of ['inventory','partyQuestItems','lootDeck','lootDiscard','gold'])assert.deepEqual(ready[field],found[field]);
  assert.equal(ready.campaign.instanceId32537,found.campaign.instanceId32537);
  for(const player of [al,lyra]){
   const activity=await player.command({id:player===al?'aldric-craft':'lyra-craft',op:'ACTIVITY',type:'Craft',token:legacy.token(ready)});
   assert.equal(activity.type,'DOWNTIME_COMMAND_ACK',activity.data.reason);
  }
  const before=(await al.state()).data.game;
  const printed=legacy.recipe('CR174'),inputs=[['LT121',1],['LT122',1],['LT114',1]];
  assert.deepEqual([printed.profession,printed.tier,printed.tool,printed.actions,printed.gold,printed.resultId],
   ['Campcraft','III','Stonebrook',3,20,'Campaign']);
  assert.deepEqual(printed.materials.map(({id,qty})=>[id,qty]),inputs);
  for(const [change,error] of [
   [trial=>{trial.campaign.downtime=false;},/during Campaign Downtime/],
   [trial=>{trial.campaign.professionMastery3280.Artificing=3;},/Artificing Tier III/],
   [trial=>{trial.tiles['0,0'].functional=false;},/Travel to Stonebrook/],
   [trial=>{trial.partyQuestItems=trial.partyQuestItems.filter(id=>id!=='LT121');},/Missing Scout's Journal/],
   [trial=>{trial.partyQuestItems=trial.partyQuestItems.filter(id=>id!=='LT122');},/Missing Captain's Orders/],
   [trial=>{trial.inventory.Aldric=[item('LT159',1)];},/Missing Merchant Ledger/],
   [trial=>{trial.gold=19;},/Gold 19\/20/],
  ]){
   const trial=structuredClone(before);change(trial);const unchanged=structuredClone(trial);
   assert.match(legacy.craft(trial,'Aldric','CR174').error,error);
   assert.deepEqual(trial,unchanged);
  }
  const command={id:'pay-dossier',op:'CRAFT_RECIPE',type:'CraftRecipe',recipeId:'CR174',token:legacy.token(before)};
  const foreign=await lyra.command({...command,id:'missing-lyra-ledger'});
  assert.match(foreign.data.reason,/Missing Merchant Ledger/);
  assert.match((await lyra.command({...command,hero:'Aldric'})).data.reason,/own connected Hero/);
  assert.match((await al.command({...command,token:'stale'})).data.reason,/Downtime has changed/);
  assert.deepEqual((await al.state()).data.game,before);
  await fs.mkdir(file+'.tmp');
  try {
   assert.match((await al.command(command)).data.reason,/could not be saved/);
   assert.deepEqual((await lyra.state()).data.game,before);
   assert.deepEqual(JSON.parse(await fs.readFile(file,'utf8')).state.game.partyQuestItems,before.partyQuestItems);
  } finally {await fs.rmdir(file+'.tmp');}
  const result=await al.command(command);
  assert.equal(result.type,'DOWNTIME_COMMAND_ACK',result.data.reason);
  assert.equal(result.data.result.goldSpent,20);
  assert.deepEqual(result.data.result.materials.map(({id,qty})=>[id,qty]),inputs);
  assert.equal(result.data.result.materialSubstitution,null);
  assert.match((await al.command({...command,id:'spent-dossier-inputs'})).data.reason,/Missing Scout's Journal/);
  const check=state=>{
   assert.equal(state.gold,before.gold-20);
   assert.equal(state.actions,before.actions);
   assert.deepEqual(state.partyQuestItems,['LT118']);
   assert.deepEqual(state.inventory.Aldric,[]);
   assert.deepEqual(state.inventory.Lyra,before.inventory.Lyra);
   assert.deepEqual(state.lootDeck,before.lootDeck);
   assert.deepEqual(state.lootDiscard,[...before.lootDiscard,'LT114']);
   assert.deepEqual(state.craftedSpecials.map(({recipeId,owner,name})=>({recipeId,owner,name})),
    [{recipeId:'CR174',owner:'Aldric',name:'Goblin Intelligence Dossier'}]);
  };
  check((await lyra.state()).data.game);
  check(JSON.parse(await fs.readFile(file,'utf8')).state.game);
  for(const player of players)player.socket.terminate();
  await stopHost(host);
  host=await startHost(dir,port);
  const resumed=await connect(port,'Aldric',al.token);
  players.push(resumed);
  const replay=await resumed.command(command);
  assert.equal(replay.data.duplicate,true);
  assert.deepEqual(replay.data.result,result.data.result);
  check((await resumed.state()).data.game);
 }finally{
  for(const player of players)player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir,{recursive:true,force:true});
 }
});

for(const spec of [
 {id:'CR108',result:'EQ027',name:'Titan’s Maul',profession:'Blacksmithing',gold:300,time:9,discount:5,
  materials:[['LT100',3],['LT088',1],['LT155',1]],retained:[['LT159',1]]},
 {id:'CR103',result:'EQ094',name:'Dragonhide Cuirass',profession:'Leatherworking',masteryProfession:'Blacksmithing',gold:250,time:8,discount:0,
  materials:[['LT191',2],['LT037',1],['LT070',1]],retained:[['LT155',1]]},
 {id:'CR112',result:'EQ035',name:'Glaive of the Eclipse',profession:'Enchanting',gold:260,time:8,discount:0,
  materials:[['LT066',1],['LT100',1],['LT105',1],['LT155',1]]},
 {id:'CR121',result:'EQ051',name:'Starfall Longbow',profession:'Enchanting',gold:260,time:8,discount:0,
  materials:[['LT037',1],['LT044',2],['LT105',1],['LT159',1]],retained:[['LT155',1]]},
 {id:'CR125',result:'EQ059',name:'Dragonkiller Crossbow',profession:'Blacksmithing',gold:300,time:9,discount:5,
  materials:[['LT100',2],['LT191',2],['LT155',1]]},
 {id:'CR133',result:'EQ075',name:'Wand of the Phoenix',profession:'Enchanting',gold:250,time:8,discount:0,
  materials:[['LT103',1],['LT059',2],['LT068',2],['LT155',1]]},
 {id:'CR106',result:'EQ008',name:'Dragonsteel Longsword',profession:'Blacksmithing',gold:300,time:9,discount:5,finishFinale:true,
  materials:[['LT037',2],['LT191',2],['LT155',1]],retained:[['LT159',1]]},
 {id:'CR107',result:'EQ020',name:'Worldsplitter',profession:'Blacksmithing',gold:300,time:9,discount:5,finishFinale:true,recipeArtifact:true,
  materials:[['LT100',2],['LT040',3],['LT155',1]],retained:[['LT159',1]]},
 {id:'CR117',result:'EQ043',name:"King's Mercy",profession:'Legendary Crafting',masteryProfession:'Enchanting',gold:0,time:8,discount:0,finishFinale:true,
  materials:[['LT151',1],['LT097',1],['LT105',1]],retained:[['LT155',1],['LT159',1]]},
 {id:'CR126',result:'EQ060',name:"Heaven's Judgment",profession:'Legendary Crafting',masteryProfession:'Enchanting',gold:280,time:9,discount:0,finishFinale:true,recipeArtifact:true,
  materials:[['LT070',3],['LT068',2],['LT155',1]],retained:[['LT159',1]]},
 {id:'CR130',result:'EQ067',name:"Archmage's Staff",profession:'Enchanting',gold:260,time:8,discount:0,finishFinale:true,
  materials:[['LT062',2],['LT066',1],['LT105',1],['LT155',1]],retained:[['LT159',1]]},
])test(`${spec.id} room visits the unlocked Legendary Forge and transfers the physical ${spec.name} once`, {timeout:22000},async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-room-legendary-forge-')),players=[];
 let host;
 try{
  const port=await reservePort(),instance=`${spec.id}-legendary-ledger`,file=path.join(dir,`${room}.json`);
  const game=spec.finishFinale?mountainHeartRoomFixture(instance):fixture();
  const finale={quest:'Q036',event:'WE012',day:4,outcome:'Completed'};
  const masteryProfession=spec.masteryProfession??spec.profession;
  Object.assign(game.campaign,{...materialStockVersions,instanceId32537:instance,masterworksDowntimeAuthority1061:instance,
   professionMastery3280:{[masteryProfession]:10}});
  if(!spec.finishFinale){
   Object.assign(game.campaign,{currentQuest:'Q036',activeEvent:'WE012',day:5,questStatus:{Q036:'Completed'},history:[finale],lastQuestOutcome:finale,
    campaignEnded:true,c3CampaignVictory:true,serviceAccess:{L089:true},c3SavedFacilities:{L089:true},
    questRewardReceipts33622:{legendary:{...finale,instance,source:'mountain-heart-choice',mountainHeartChoice:'Seal'}}});
   game.tiles={'0,0':{id:'L124',name:'Mountain Heart Chamber',revealed:true,visited:true,enemies:[]}};
  }
  game.lyra.x=0;game.gold=400;game.lootDeck=spec.finishFinale?['LT155','LT159']:[];game.lootDiscard=[];
  const sentinel=spec.result==='EQ035'?'EQ027':'EQ035',retained=(spec.retained||[]).map(([id,qty])=>item(id,qty));
  const victoryEquipment=spec.finishFinale?['EQ027','EQ119']:[];
  const craftStock=spec.recipeArtifact?[]:[spec.result];
  game.equipmentDecks={Legendary:[...victoryEquipment,...craftStock,sentinel]};
  const inputs=[...spec.materials.map(([id,qty])=>item(id,qty)),...retained];
  game.inventory.Aldric=spec.finishFinale?inputs.filter(row=>!game.lootDeck.includes(row.id)):inputs;
  if(!spec.finishFinale)assert.equal(legacy.act(game,'Aldric','Craft').error,undefined);
  await fs.writeFile(file,JSON.stringify({state:{version:'3.14.3',game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  const owner=await connect(port,'Aldric'),peer=await connect(port,'Lyra');players.push(owner,peer);
  if(spec.finishFinale){
   const before=await owner.state();
   const command={id:`forge-locked-${spec.id}`,op:'CRAFT_RECIPE',type:'CraftRecipe',recipeId:spec.id,
    craftSite:'L089',token:legacy.token(before.data.game)};
   assert.equal(legacy.legendaryForgeUnlocked(before.data.game),false);
   assert.match((await owner.command(command)).data.reason,/Campaign Downtime/);
   const choice={id:`finish-mountain-heart-${spec.id}`,choice:'Harmonize',baseRevision:before.revision,campaignId:instance,questEpoch33626:epoch};
   const earned=await owner.wait(owner.send('Q036_MOUNTAIN_HEART_CHOICE',choice),packet=>packet.data?.id===choice.id);
   assert.equal(earned.type,'Q036_MOUNTAIN_HEART_CHOICE_ACK',earned.data.reason);
   assert.deepEqual(earned.data.receipt.mountainHeartEmber1061,{itemId:'LT155',status:'awarded',hero:'Aldric'});
   assert.deepEqual(earned.data.receipt.mountainHeartCrystal1061,{itemId:'LT159',status:'awarded',hero:'Aldric'});
   const victory=(await owner.state()).data.game;
   assert.equal(legacy.legendaryForgeUnlocked(victory),true);
   for(const [hero,id] of [['Aldric','EQ027'],['Lyra','EQ119']]){
    assert.ok(victory.inventory[hero].some(row=>row.kind==='equipment'&&row.id===id&&row.qty===1));
   }
   assert.deepEqual(victory.equipmentDecks.Legendary,[...craftStock,sentinel]);
   const activity=await owner.command({id:`choose-craft-${spec.id}`,op:'ACTIVITY',type:'Craft',token:legacy.token(victory)});
   assert.equal(activity.type,'DOWNTIME_COMMAND_ACK',activity.data.reason);
  }
  const initial=await owner.state();
  const recipe=legacy.recipe(spec.id);
  assert.deepEqual([recipe.profession,recipe.tier,recipe.tool,recipe.actions,recipe.gold,recipe.resultId],
   [spec.profession,'V','Legendary Forge',spec.time,spec.gold,spec.result]);
  assert.deepEqual(recipe.materials.map(({id,qty})=>[id,qty]),spec.materials);
  const command={id:`forge-${spec.id}`,op:'CRAFT_RECIPE',type:'CraftRecipe',token:legacy.token(initial.data.game),recipeId:spec.id};
  assert.match((await owner.command(command)).data.reason,/Requires Legendary Forge/);
  const visit={...command,craftSite:'L089'};
  const controls=[
   [trial=>{trial.campaign.professionMastery3280[masteryProfession]=9;},new RegExp(`${masteryProfession} Tier V`)],
   [trial=>{trial.campaign.questStatus.Q036='Available';},/Requires Legendary Forge/],
   [trial=>{trial.campaign.facilityChanges={L089:{disabled:['Legendary Forge']}};},/Requires Legendary Forge/],
   [trial=>{trial.inventory.Aldric=trial.inventory.Aldric.filter(row=>row.id!=='LT155');},/Own .*LT155/],
  ];
  if(!spec.recipeArtifact)controls.push([trial=>{trial.equipmentDecks.Legendary=[sentinel];},/available/]);
  for(const [mutate,message] of controls){
   const trial=structuredClone(initial.data.game);
   mutate(trial);
   const unchanged=structuredClone(trial);
   assert.match(legacy.craft(trial,'Aldric',spec.id,{craftSite:'L089'}).error,message);
   assert.deepEqual(trial,unchanged);
  }
  const blocker=file+'.tmp';
  await fs.mkdir(blocker);
  try{
   assert.match((await owner.command(visit)).data.reason,/could not be saved/);
   assert.equal((await peer.state()).revision,initial.revision);
  }finally{await fs.rmdir(blocker)}
  const result=await owner.command(visit);
  assert.equal(result.type,'DOWNTIME_COMMAND_ACK',result.data.reason);
  const price=spec.gold-spec.discount;
  assert.equal(result.data.result.goldSpent,price);
  assert.equal(result.data.result.forgeDiscount??0,spec.discount);
  assert.deepEqual(result.data.result.materials.map(({id,qty})=>[id,qty]),spec.materials);
  assert.equal(result.data.result.consumeCrystal,false);
  assert.equal((await owner.command(visit)).data.duplicate,true);
  const assertPayment=state=>{
   assert.equal(state.gold,400-price);assert.equal(state.actions,initial.data.game.actions);
   assert.deepEqual(state.tiles,initial.data.game.tiles);
   const unspent=initial.data.game.inventory.Aldric.filter(row=>!spec.materials.some(([id])=>row.id===id));
   assert.deepEqual(state.inventory.Aldric,[...unspent,{key:`equipment:${spec.result}`,kind:'equipment',id:spec.result,qty:1}]);
   assert.deepEqual(state.inventory.Lyra,initial.data.game.inventory.Lyra);
   assert.deepEqual(state.equipmentDecks.Legendary,[sentinel]);
   assert.deepEqual(state.lootDiscard,spec.materials.flatMap(([id,qty])=>Array(qty).fill(id)));
  };
  assertPayment((await peer.state()).data.game);
  for(const {socket} of players)socket.terminate();
  await stopHost(host);host=await startHost(dir,port);
  const restored=await connect(port,'Aldric',owner.token);players.push(restored);
  assertPayment((await restored.state()).data.game);
  assert.equal((await restored.command(visit)).data.duplicate,true);
  if(spec.finishFinale)t.diagnostic(JSON.stringify({recipe:spec.id,service:'L089',victory:'Q036 Harmonize',
   preparedLateCheckpoint:true,time:spec.time,price,materials:spec.materials,
   ...(spec.recipeArtifact?{namedArtifact:spec.result}:{stock:spec.result}),retained:spec.retained,
   rollback:true,restarted:true}));
 }finally{
  for(const {socket} of players)socket.terminate();
  await stopHost(host);await fs.rm(dir,{recursive:true,force:true});
 }
});

const additionalStonebrookStock=require('./stonebrook-consumable-proof-data.cjs').map(spec=>({...spec,result:spec.output,
 time:spec.craftTime,materials:spec.materials.map(([id,,quantity])=>[id,quantity]),singleSupplied:true}));
test('CR147 reworks the same physical Fine Silk at the Loom across hosted rollback and rejoin',{timeout:20000},async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-fine-silk-room-')),players=[];
 let host;
 try{
  const game=silverIngotFixture(),port=await reservePort(),file=path.join(dir,`${room}.json`);
  const materials=[['LT106',1],['LT054',1]];
  const original=item('LT106',1);
  game.inventory.Aldric=[original,item('LT054',1)];game.lootDeck=['LT015'];
  game.campaign.professionMastery3280={Blacksmithing:2};
  assert.deepEqual(legacy.recipe('CR147').materials.map(({id,qty})=>[id,qty]),materials);
  const {profession,tier,tool,actions,gold,resultId}=legacy.recipe('CR147');
  assert.deepEqual([profession,tier,tool,actions,gold,resultId],['Tailoring','II','Loom',2,10,'LT106']);
  for(const [alter,reason] of [
   [trial=>{trial.campaign.facilityChanges={L000:{disabled:['Loom']}};},/Requires Loom/],
   [trial=>{trial.campaign.professionMastery3280.Blacksmithing=1;},/Blacksmithing Tier II/],
   [trial=>{trial.inventory.Aldric.shift();},/Missing Fine Silk/],
  ]){
   const trial=structuredClone(game);alter(trial);const before=structuredClone(trial);
   assert.match(legacy.craft(trial,'Aldric','CR147').error,reason);
   assert.deepEqual(trial,before);
  }
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  const owner=await connect(port,'Aldric'),peer=await connect(port,'Lyra');players.push(owner,peer);
  const before=(await peer.state()).data.game;
  const craft={id:'rework-fine-silk',op:'CRAFT_RECIPE',type:'CraftRecipe',recipeId:'CR147',token:legacy.token(before)};
  await fs.mkdir(file+'.tmp');
  try{
   assert.match((await owner.command(craft)).data.reason,/could not be saved/);
   assert.deepEqual((await peer.state()).data.game,before);
  }finally{await fs.rmdir(file+'.tmp');}
  const accepted=await owner.command(craft);
  assert.equal(accepted.type,'DOWNTIME_COMMAND_ACK',accepted.data.reason);
  assert.equal(accepted.data.result.goldSpent,10);
  assert.deepEqual(accepted.data.result.materials.map(({id,qty})=>[id,qty]),materials);
  const savedByPeer=(await peer.state()).data.game;
  for(const {socket} of players)socket.terminate();
  await stopHost(host);host=await startHost(dir,port);
  const resumed=await connect(port,'Aldric',owner.token);players.push(resumed);
  assert.equal((await resumed.command(craft)).data.duplicate,true);
  for(const settled of [savedByPeer,(await resumed.state()).data.game,JSON.parse(await fs.readFile(file,'utf8')).state.game]){
   assert.equal(settled.gold,before.gold-10);
   assert.equal(settled.actions,before.actions);
   assert.deepEqual(settled.inventory.Aldric,[original]);
   assert.deepEqual(settled.inventory.Lyra,before.inventory.Lyra);
   assert.deepEqual(settled.lootDeck,before.lootDeck);
   assert.deepEqual(settled.lootDiscard,[...before.lootDiscard,'LT054']);
  }
 }finally{
  for(const {socket} of players)socket.terminate();
  await stopHost(host);await fs.rm(dir,{recursive:true,force:true});
 }
});
for(const spec of [
 ...additionalStonebrookStock,
 {id:'CR074',result:'LT014',copies:2,tool:'Alchemy Kit',profession:'Alchemy',mastery:2,tier:'II',time:2,gold:10,
  materials:[['LT056',1],['LT059',1]]},
 {id:'CR075',result:'LT015',copies:2,tool:'Alchemy Kit',profession:'Alchemy',mastery:2,tier:'II',time:2,gold:12,
  materials:[['LT034',1],['LT048',1],['LT052',1]]},
 {id:'CR077',result:'LT017',copies:2,tool:'Alchemy Kit',profession:'Alchemy',mastery:2,tier:'II',time:2,gold:15,
  materials:[['LT057',1],['LT061',1],['LT067',1]]},
 {id:'CR076',result:'LT016',copies:2,tool:'Alchemy Kit',profession:'Alchemy',mastery:2,tier:'II',time:2,gold:15,
  materials:[['LT034',1],['LT048',1],['LT065',1]]},
 {id:'CR078',result:'LT018',copies:1,tool:'Alchemy Kit',profession:'Alchemy',mastery:4,tier:'III',time:3,gold:30,
  materials:[['LT061',1],['LT062',1],['LT069',1]]},
 {id:'CR144',result:'LT027',copies:2,tool:'Camp Kit',profession:'Artificing',mastery:2,tier:'II',time:2,gold:15,
  materials:[['LT052',1],['LT069',1],['LT047',1]]},
 {id:'CR139',result:'LT022',copies:2,tool:'Forge',profession:'Blacksmithing',mastery:2,tier:'II',time:2,gold:12,
  materials:[['LT039',1],['LT049',1],['LT047',1]]},
 {id:'CR140',result:'LT023',copies:3,tool:'Camp Kit',profession:'Artificing',mastery:0,tier:'I',time:1,gold:2,
  materials:[['LT042',1],['LT048',1],['LT052',1]]},
 {id:'CR145',result:'LT028',copies:2,tool:'Forge',profession:'Blacksmithing',mastery:0,tier:'I',time:1,gold:3,
  materials:[['LT040',1]]},
 {id:'CR152',result:'LT069',copies:2,tool:'Enchanting Table',profession:'Enchanting',mastery:2,tier:'II',time:2,gold:15,spiritCourt:true,
  materials:[['LT057',1],['LT064',1],['LT052',1]],stockError:/requires one available Runic Ink in the Loot Deck/},
 {id:'CR153',result:'LT064',copies:2,tool:'Enchanting Table',profession:'Enchanting',mastery:2,tier:'II',time:2,gold:12,spiritCourt:true,
  materials:[['LT061',1],['LT069',1]],stockError:/requires one available Enchanted Dust in the Loot Deck/},
]) test(`${spec.id} at ${spec.spiritCourt?'Spirit Court':'Stonebrook'} pays the exact cost and preserves final Loot stock across rollback and rejoin`,{timeout:20000},async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-consumable-craft-room-')),players=[];
 let host;
 try{
  const game=fixture(),port=await reservePort(),file=path.join(dir,`${room}.json`);
  const site=spec.spiritCourt?'L129':'L000',quest=spec.spiritCourt?'Q046':'Q003',event=spec.spiritCourt?'WE016':'WE001';
  const completed={quest,day:3,event,outcome:'Completed'};
  Object.assign(game.campaign,{currentQuest:quest,activeEvent:event,day:4,history:[completed],
   lastQuestOutcome:completed,questStatus:{[quest]:'Completed'},
   professionMastery3280:{[spec.profession]:spec.mastery},serviceAccess:{[site]:true}});
  game.tiles={'0,0':{id:'L000',name:'Stonebrook',revealed:true,traits:['Settlement'],enemies:[]}};
  if(spec.spiritCourt){
   game.tiles={'0,0':{id:'L125',name:'Eldergrove',revealed:true,enemies:[]},
    '1,0':{id:site,name:'Spirit Court',revealed:true,visited:true,enemies:[]}};
   game.hero.x=1;
   game.campaign.factionReputation3342={spiritCourt:1};
   game.campaign.c4SavedSites=['L129'];
  }
  game.lyra.x=game.hero.x;
  game.gold=2*spec.gold+13;
  const ingredients=spec.materials.map(([id,qty])=>item(id,qty));
  const peerIngredients=spec.singleSupplied?[]:structuredClone(ingredients);
  game.inventory={Aldric:structuredClone(ingredients),Lyra:peerIngredients};
  game.lootDeck=['LT039',spec.result,'LT031'];
  game.lootDiscard.push(...Array(spec.copies-1).fill(spec.result));
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  const aldric=await connect(port,'Aldric'),lyra=await connect(port,'Lyra');
  players.push(aldric,lyra);
  const initial=(await aldric.state()).data.game,token=legacy.token(initial);
  const craft={id:`stocked-${spec.id}`,token,type:'CraftRecipe',op:'CRAFT_RECIPE',recipeId:spec.id};
  assert.match((await aldric.command({...craft,id:'stocked-before-craft'})).data.reason,/Choose Craft/);
  for(const [player,hero] of [[aldric,'Aldric'],[lyra,'Lyra']]){
   const selected=await player.command({id:`choose-craft-${hero}`,token,op:'ACTIVITY',type:'Craft'});
   assert.equal(selected.type,'DOWNTIME_COMMAND_ACK',selected.data.reason);
  }
  const before=(await aldric.state()).data.game,recipe=legacy.recipe(spec.id);
  assert.equal(recipe.tool,spec.tool);
  assert.equal(recipe.actions,spec.time);
  assert.equal(legacy.tier(before,spec.profession),spec.tier);
  assert.equal(legacy.craftState(before,'Aldric',spec.id).error,undefined);
  const unavailable=[[trial=>{trial.campaign.facilityChanges={[site]:{disabled:[spec.tool]}}},new RegExp(`Requires ${spec.tool}`)]];
  if(spec.spiritCourt)unavailable.push([trial=>{trial.hero.x=0;},/Requires Enchanting Table/]);
  if(spec.mastery>0)unavailable.push([
   trial=>{trial.campaign.professionMastery3280[spec.profession]--},new RegExp(`${spec.profession} Tier ${spec.tier}`)]);
  if(spec.singleSupplied)unavailable.push([
   trial=>{trial.lootDiscard.push(trial.lootDeck.splice(trial.lootDeck.indexOf(spec.result),1)[0])},
   /requires one available card in the Loot Deck/]);
  for(const [mutate,error] of unavailable){
   const trial=structuredClone(before);
   mutate(trial);
   const unchanged=structuredClone(trial);
   assert.match(legacy.craft(trial,'Aldric',spec.id).error,error);
   assert.deepEqual(trial,unchanged);
  }

  await fs.mkdir(file+'.tmp');
  try{
   assert.match((await aldric.command(craft)).data.reason,/could not be saved/);
   assert.deepEqual((await lyra.state()).data.game,before);
  }finally{await fs.rmdir(file+'.tmp');}
  const accepted=await aldric.command(craft);
  assert.equal(accepted.type,'DOWNTIME_COMMAND_ACK',accepted.data.reason);
  assert.equal(accepted.data.result.goldSpent,spec.gold);
  assert.deepEqual(accepted.data.result.materials.map(({id,qty})=>[id,qty]),spec.materials);
  const visible=await lyra.wait(0,packet=>packet.type==='STATE'&&packet.revision===accepted.revision);
  if(!spec.singleSupplied){
   const exhausted=await lyra.command({...craft,id:'another-hero-with-all-materials'});
   assert.equal(exhausted.type,'DOWNTIME_COMMAND_REJECTED');
   assert.match(exhausted.data.reason,spec.stockError??/requires one available card in the Loot Deck/);
  }
  assert.deepEqual((await lyra.state()).data.game,visible.data.game);

  for(const player of players)player.socket.terminate();
  await stopHost(host);
  host=await startHost(dir,port);
  const rejoined=await connect(port,'Aldric',aldric.token);
  players.push(rejoined);
  const replay=await rejoined.command(craft);
  assert.equal(replay.data.duplicate,true);
  assert.deepEqual(replay.data.result,accepted.data.result);
  const saved=JSON.parse(await fs.readFile(file,'utf8')).state.game;
  for(const settled of [visible.data.game,(await rejoined.state()).data.game,saved]){
   assert.equal(settled.gold,spec.gold+13);
   assert.equal(settled.actions,before.actions);
   assert.equal(settled.lyra.actions,before.lyra.actions);
   assert.deepEqual(settled.inventory.Aldric,[item(spec.result,1)]);
   assert.deepEqual(settled.inventory.Lyra,peerIngredients);
   assert.deepEqual(settled.lootDeck,before.lootDeck.filter(id=>id!==spec.result));
   assert.deepEqual(settled.lootDiscard,[...before.lootDiscard,...spec.materials.flatMap(([id,qty])=>Array(qty).fill(id))]);
  }
 }finally{
  for(const player of players)player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir,{recursive:true,force:true});
 }
});

test('CR176 room spends one physical Raider War Paint for usable Goblinbane Oil and persists the payment',{timeout:20000},async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-cr176-room-')),players=[];
 let host;
 try{
  const port=await reservePort(),game=fixture(),file=path.join(dir,`${room}.json`);
  const completion={quest:'Q003',event:'WE001',day:2,outcome:'Completed'};
  Object.assign(game.campaign,{currentQuest:'Q003',activeEvent:'WE001',day:3,lastQuestOutcome:completion,
   questStatus:{Q003:'Completed'},history:[completion],serviceAccess:{L000:true},professionMastery3280:{Alchemy:4}});
  game.tiles={'0,0':{id:'L000',name:'Stonebrook',revealed:true,visited:true,enemies:[]}};
  game.lyra.x=0;
  const recipeId='CR176',materials=[['LT075',1],['LT056',1],['LT065',1]];
  game.inventory.Aldric=materials.map(([id,qty])=>item(id,qty));
  game.lootDeck=['LT074','LT001'];
  assert.equal(legacy.act(game,'Aldric','Craft').error,undefined);
  assert.match(legacy.craftState(game,'Aldric',recipeId).error,/Defeat a Goblin Captain/);
  game.campaign.defeatedEnemyNames=['Goblin Captain'];
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  const actor=await connect(port,'Aldric'),peer=await connect(port,'Lyra');players.push(actor,peer);
  const before=(await peer.state()).data.game;
  const craft={id:'cr176-printed-craft',token:legacy.token(before),op:'CRAFT_RECIPE',type:'CraftRecipe',recipeId};
  assert.match((await peer.command({...craft,id:'wrong-hero',hero:'Aldric'})).data.reason,/own connected Hero/);
  await fs.mkdir(file+'.tmp');
  try{
   assert.match((await actor.command(craft)).data.reason,/could not be saved/);
   assert.deepEqual((await peer.state()).data.game,before);
  }finally{await fs.rmdir(file+'.tmp');}
  const accepted=await actor.command(craft);
  assert.equal(accepted.type,'DOWNTIME_COMMAND_ACK',accepted.data.reason);
  assert.equal(accepted.data.result.goldSpent,30);
  assert.deepEqual(accepted.data.result.materials.map(({id,qty})=>[id,qty]),materials);
  const check=after=>{
   assert.equal(after.gold,before.gold-30);
   assert.equal(after.actions,before.actions);
   assert.deepEqual(after.inventory.Aldric,[item('LT193',1)]);
   assert.deepEqual(after.inventory.Lyra,before.inventory.Lyra);
   assert.deepEqual(after.lootDeck,before.lootDeck);
   assert.deepEqual(after.lootDiscard,[...before.lootDiscard,...materials.map(([id])=>id)]);
  };
  assert.match((await actor.command({...craft,id:'no-paint-left'})).data.reason,/Missing Raider War Paint/);
  check((await peer.state()).data.game);
  for(const {socket} of players)socket.terminate();
  await stopHost(host);host=await startHost(dir,port);
  const resumed=await connect(port,'Aldric',actor.token);players.push(resumed);
  assert.equal((await resumed.command(craft)).data.duplicate,true);
  check((await resumed.state()).data.game);
  check(JSON.parse(await fs.readFile(file,'utf8')).state.game);
 }finally{
  for(const {socket} of players)socket.terminate();
  await stopHost(host);
  await fs.rm(dir,{recursive:true,force:true});
 }
});

test('LT075 CR176 spends Raider War Paint after a real Q001 Captain defeat in the same hosted campaign',{timeout:20000},async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-raider-paint-earned-captain-')),players=[];
 let host;
 try{
  const game=fixture(),port=await reservePort(),file=path.join(dir,room+'.json');
  const W=require('../public/enemy-world-v1074.js');
  const captain={...structuredClone(W.C.get('E006')),enemyId:'E006',hp:1,conditions:[]};
  Object.assign(game.campaign,{currentQuest:'Q001',activeEvent:'WE001',day:5,downtime:false,history:[],questStatus:{Q001:'Available'},
   professionMastery3280:{Alchemy:4},serviceAccess:{L000:true},q001:{villagers:2,rescued:2,lost:0,fires:0,
    lookoutRevealed:true,captainSpawned:true,captainDefeated:false,resolved:false}});
  delete game.campaign.lastQuestOutcome;
  game.round=1;game.hero.x=1;game.lyra.x=0;
  game.tiles={'0,0':{id:'L000',name:'Stonebrook',revealed:true,visited:true,edges:{E:true},enemies:[]},
   '1,0':{id:'L006',name:'Goblin Lookout',revealed:true,visited:true,edges:{W:true},enemies:[captain]}};
  const materials=[['LT075',1],['LT056',1],['LT065',1]];
  game.inventory.Aldric=materials.map(([id,qty])=>item(id,qty));
  game.lootDeck=['LT074','LT001'];
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  const owner=await connect(port,'Aldric'),peer=await connect(port,'Lyra');players.push(owner,peer);
  const active=(await owner.state()).data.game;
  assert.equal(active.campaign.defeatedEnemyNames?.includes('Goblin Captain'),undefined);
  assert.equal(active.campaign.downtime,false);
  const rpc=(type,id,data)=>owner.wait(owner.send(type,{id,hero:'Aldric',round:1,questEpoch33626:epoch,...data}),
   packet=>packet.data?.id===id&&[type+'_ACK',type+'_REJECTED'].includes(packet.type));
  const claim=await rpc('TURN_COMMAND','paint-captain-claim',{op:'CLAIM_TURN'});
  assert.equal(claim.type,'TURN_COMMAND_ACK',claim.data.reason);
  const paid=await rpc('TURN_COMMAND','paint-captain-attack',{op:'ADJUST_ACTIONS',delta:-1,combatPending33621:true});
  assert.equal(paid.type,'TURN_COMMAND_ACK',paid.data.reason);
  const trial=(await owner.state()).data.game,enemy=trial.tiles['1,0'].enemies[0];
  const attack={eventId:'paint-captain-defeat',attackerId:'Aldric',isAttack:true,ranged:false,melee:true,damageType:'Physical'};
  const beforeState=structuredClone(enemy.enemyState1074||{}),hit=W.damageEnemy(trial,enemy,1,attack);
  assert.equal(hit.defeated,true);
  const defeated=await rpc('COMBAT_COMMAND','paint-captain-defeat',{sourceHash1074:W.C.source.sha256,
   changes:[{enemyId:enemy.roomEnemyId3301,hpDelta:-hit.damage,remove:true}],
   enemyEvents1074:[{enemyId:enemy.roomEnemyId3301,incoming:1,afterDamage:hit.damage,attack,beforeState}]});
  assert.equal(defeated.type,'COMBAT_COMMAND_ACK',defeated.data.reason);
  const eligible=(await peer.state()).data.game;
  assert.deepEqual(eligible.campaign.defeatedEnemyNames,['Goblin Captain']);
  assert.equal(eligible.campaign.questStatus.Q001,'Completed');assert.equal(eligible.campaign.downtime,true);
  assert.deepEqual(eligible.inventory.Aldric.filter(row=>materials.some(([id])=>row.id===id)),game.inventory.Aldric);
  const token=legacy.token(eligible),activity=await owner.command({id:'paint-choose-craft',token,op:'ACTIVITY',type:'Craft'});
  assert.equal(activity.type,'DOWNTIME_COMMAND_ACK',activity.data.reason);
  const craft={id:'paint-craft-after-captain',token,op:'CRAFT_RECIPE',type:'CraftRecipe',recipeId:'CR176'};
  const accepted=await owner.command(craft);
  assert.equal(accepted.type,'DOWNTIME_COMMAND_ACK',accepted.data.reason);
  assert.equal(accepted.data.result.goldSpent,30);
  assert.deepEqual(accepted.data.result.materials.map(({id,qty})=>[id,qty]),materials);
  const after=(await peer.state()).data.game,saved=JSON.parse(await fs.readFile(file,'utf8')).state.game;
  for(const snapshot of [after,saved]){
   assert.equal(snapshot.gold,eligible.gold-30);
   assert.deepEqual(snapshot.lootDiscard,[...(eligible.lootDiscard||[]),...materials.map(([id])=>id)]);
   assert.deepEqual(snapshot.inventory.Aldric.filter(row=>['LT075','LT056','LT065','LT193'].includes(row.id)),[item('LT193',1)]);
   assert.deepEqual(snapshot.inventory.Lyra,eligible.inventory.Lyra);
  }
  assert.equal((await owner.command(craft)).data.duplicate,true);
 }finally{
  for(const {socket} of players)socket.terminate();
  await stopHost(host);await fs.rm(dir,{recursive:true,force:true});
 }
});

for(const spec of [
 {id:'CR168',name:'Sabotage Charges',quest:'Q004',event:'WE002',tile:'L019',location:'Goblin War Camp',
  profession:'Alchemy',tool:'Alchemy Kit',gold:45,materials:[['LT016',2],['LT034',2],['LT065',1]]},
 {id:'CR169',name:'Mine Collapse Charge',quest:'Q009',event:'WE004',tile:'L031',location:'Goblin Mines',
  profession:'Alchemy',tool:'Alchemy Kit',gold:50,materials:[['LT016',2],['LT040',1],['LT034',2]]},
 {id:'CR170',name:'Ritual Purification Kit',quest:'Q006',event:'WE003',tile:'L024',location:'Ritual Circle',
  profession:'Sacred Crafting',masteryProfession:'Enchanting',tool:'Sacred Altar',gold:45,materials:[['LT059',2],['LT070',1],['LT068',1]]},
])test(`${spec.id} room pays for one ${spec.name} item after revealing ${spec.location}`,{timeout:20000},async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-revealed-project-room-')),players=[];
 let host;
 try{
  const port=await reservePort(),game=fixture(),file=path.join(dir,`${room}.json`);
  const completion={quest:spec.quest,event:spec.event,day:2,outcome:'Completed'};
  const masteryProfession=spec.masteryProfession??spec.profession;
  Object.assign(game.campaign,{currentQuest:spec.quest,activeEvent:spec.event,day:3,lastQuestOutcome:completion,
   questStatus:{[spec.quest]:'Completed'},history:[completion],serviceAccess:{L000:true},professionMastery3280:{[masteryProfession]:4}});
  game.tiles={'0,0':{id:'L000',name:'Stonebrook',revealed:true,visited:true,enemies:[]},
   '1,0':{id:spec.tile,name:spec.location,revealed:true,visited:true,enemies:[]}};
  game.lyra.x=0;
  const {materials,id:recipeId}=spec;
  const output=`CRAFT:${recipeId}:${spec.name}`;
  game.inventory.Aldric=materials.map(([id,qty])=>item(id,qty));
  assert.equal(legacy.act(game,'Aldric','Craft').error,undefined);
  const fogged=structuredClone(game);
  Object.assign(fogged.tiles['1,0'],{revealed:false,visited:false,faceDown:true});
  assert.match(legacy.craftState(fogged,'Aldric',recipeId).error,new RegExp(`${spec.location} revealed`));
  const untrained=structuredClone(game);
  untrained.campaign.professionMastery3280[masteryProfession]=3;
  assert.match(legacy.craftState(untrained,'Aldric',recipeId).error,new RegExp(`${masteryProfession} Tier III`));
  const recipe=legacy.recipe(recipeId);
  assert.deepEqual([recipe.profession,recipe.tool,recipe.actions,recipe.gold,recipe.tier,recipe.result],
   [spec.profession,spec.tool,4,spec.gold,'III',spec.name]);
  assert.deepEqual(recipe.materials.map(({id,qty})=>[id,qty]),materials);
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  const actor=await connect(port,'Aldric'),peer=await connect(port,'Lyra');players.push(actor,peer);
  const before=(await peer.state()).data.game;
  const craft={id:`${recipeId}-printed-craft`,token:legacy.token(before),op:'CRAFT_RECIPE',type:'CraftRecipe',recipeId};
  await fs.mkdir(file+'.tmp');
  const blocked=await actor.command(craft);
  assert.match(blocked.data.reason,/could not be saved/);
  assert.deepEqual((await peer.state()).data.game,before);
  await fs.rmdir(file+'.tmp');
  const paid=await actor.command(craft);
  assert.equal(paid.type,'DOWNTIME_COMMAND_ACK',paid.data.reason);
  assert.deepEqual(paid.data.result.materials.map(({id,qty})=>[id,qty]),materials);
  const check=after=>{
   assert.equal(after.gold,before.gold-spec.gold);
   assert.equal(after.actions,before.actions);
   assert.deepEqual(after.inventory.Aldric,[]);
   assert.deepEqual(after.partyQuestItems,[output]);
   assert.deepEqual(after.lootDeck,before.lootDeck);
   assert.deepEqual(after.lootDiscard,materials.flatMap(([id,qty])=>Array(qty).fill(id)));
  };
  check((await peer.state()).data.game);
  for(const {socket} of players)socket.terminate();
  await stopHost(host);host=await startHost(dir,port);
  const resumed=await connect(port,'Aldric',actor.token);players.push(resumed);
  assert.equal((await resumed.command(craft)).data.duplicate,true);
  check((await resumed.state()).data.game);
  check(JSON.parse(await fs.readFile(file,'utf8')).state.game);
 }finally{
  for(const {socket} of players)socket.terminate();
  await stopHost(host);
  await fs.rm(dir,{recursive:true,force:true});
 }
});

test('EQ134 DT09 returns the physical Balanced Daggers and transfers one stocked Iron Ore',{timeout:20000},async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-eq134-dt09-')),players=[];
 let host;
 try{
  const game=fixture(),port=await reservePort(),file=path.join(dir,room+'.json');
  game.equipmentDecks.Common=[];
  game.inventory.Aldric=[{key:'equipment:EQ134',kind:'equipment',id:'EQ134',qty:1}];
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  const owner=await connect(port,'Aldric'),peer=await connect(port,'Lyra');
  players.push(owner,peer);
  const before=(await owner.state()).data.game,token=prep.token(before),source=salvage.options(before,'Aldric')[0];
  assert.deepEqual([source.itemId,source.materialId,source.quantity],['EQ134','LT031',1]);
  const equipped=structuredClone(before);
  equipped.inventory.Aldric=[];equipped.equipped.Aldric.Weapon='EQ134';
  const blocked=salvage.availability(equipped,'Aldric');
  assert.ok(blocked.unavailable.some(row=>row.itemId==='EQ134'&&row.reason==='Unequip this item before Salvaging.'));
  const command={id:'eq134-physical-salvage',type:'DT09',token,itemRef:source.itemRef};
  assert.equal((await peer.command(command)).type,'DOWNTIME_COMMAND_REJECTED');
  await fs.mkdir(file+'.tmp');
  try{
   assert.match((await owner.command(command)).data.reason,/could not be saved/);
   assert.deepEqual((await peer.state()).data.game,before);
  }finally{await fs.rmdir(file+'.tmp')}
  const accepted=await owner.command(command);
  assert.equal(accepted.type,'DOWNTIME_COMMAND_ACK',accepted.data.reason);
  assert.equal((await owner.command(command)).data.duplicate,true);
  assert.equal((await owner.command({...command,id:'eq134-repeated-salvage'})).type,'DOWNTIME_COMMAND_REJECTED');
  for(const settled of [(await peer.state()).data.game,JSON.parse(await fs.readFile(file,'utf8')).state.game]){
   assert.deepEqual(settled.equipmentDecks.Common,['EQ134']);
   assert.deepEqual(settled.lootDeck,['LT034','LT031']);
   assert.deepEqual(settled.inventory.Aldric,[item('LT031',1)]);
   assert.deepEqual(prep.state(settled).receipts,[{hero:'Aldric',activity:'DT09',
    details:{source:'inventory',itemId:'EQ134',materialId:'LT031',quantity:1}}]);
   assert.equal(settled.gold,before.gold);
  }
 }finally{
  for(const player of players)player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir,{recursive:true,force:true});
 }
});

for(const [card,name] of [['EQ094','Dragonhide Cuirass'],['EQ120','Starfall Staff']])test(
 `${card} DT09 preserves the ${name} as an unmapped Artifact-valued copy`,{timeout:20000},async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-eq094-dt09-')),players=[];
 let host;
 try{
  const game=fixture(),port=await reservePort(),file=path.join(dir,room+'.json');
  game.equipmentDecks.Legendary=[];
  const provedCopy={key:`equipment:${card}`,kind:'equipment',id:card,qty:1};
  game.inventory.Aldric=[provedCopy];
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  const owner=await connect(port,'Aldric'),peer=await connect(port,'Lyra');players.push(owner,peer);
  const before=(await owner.state()).data.game,token=prep.token(before);
  const available=salvage.availability(before,'Aldric');
  assert.equal(available.error,undefined);
  assert.deepEqual(available.options,[]);
  assert.deepEqual(available.unavailable,[]);
  const itemRef=JSON.stringify(['inventory',0,provedCopy.key,null,1,1,before.resourceAuthority3310?.seq??null]);
  const refused=await owner.command({id:card+'-keeps-stock',type:'DT09',token,itemRef});
  assert.equal(refused.type,'DOWNTIME_COMMAND_REJECTED');
  assert.match(refused.data.reason,/salvage copy or its material is unavailable/);
  for(const state of [(await peer.state()).data.game,JSON.parse(await fs.readFile(file,'utf8')).state.game]){
   assert.deepEqual(state.inventory.Aldric,before.inventory.Aldric);
   assert.deepEqual(state.equipmentDecks.Legendary,[]);
   assert.deepEqual(state.lootDeck,before.lootDeck);
   assert.deepEqual(prep.state(state),prep.state(before));
  }
 }finally{
  for(const {socket} of players)socket.terminate();
  await stopHost(host);
  await fs.rm(dir,{recursive:true,force:true});
 }
});

for(const {mastery,enemyId,reason,legacySalve=false} of [
 {mastery:3,enemyId:'E029',reason:/Alchemy Tier III required/},
 {mastery:4,enemyId:'E020',reason:/Defeat a Warg/,legacySalve:true},
 {mastery:4,enemyId:'E029'},
])test(`CR177 authenticated Alchemy Mastery ${mastery} ${reason?(legacySalve?'requires a Warg with a record-only save':'rejects the lower Tier'):'pays for one physical Warg-Hunter Salve'}`,{timeout:20000},async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-cr177-paid-room-')),players=[];
 const port=await reservePort(),game=fixture(),file=path.join(dir,`${room}.json`);
 const W=require('../public/enemy-world-v1074.js');
 const completion={quest:'Q006',event:'WE002',day:5,outcome:'Completed'};
 Object.assign(game.campaign,{currentQuest:'Q006',activeEvent:'WE002',day:6,lastQuestOutcome:completion,
  questStatus:{Q006:'Completed'},history:[completion],serviceAccess:{L000:true},professionMastery3280:{Alchemy:mastery}});
 game.tiles={'0,0':{id:'L000',name:'Stonebrook',revealed:true,visited:true,enemies:[]}};
 game.lyra.x=0;
 const ingredients=[['LT087',1],['LT055',1],['LT085',1]],recipeId='CR177',resultId='LT194';
 game.inventory.Aldric=ingredients.map(([id,qty])=>item(id,qty));
 game.lootDeck=['LT001','LT031'];game.lootDiscard=['LT041'];
 const oldRecord={recipeId,resultId,name:'Warg-Hunter Salve',owner:'Lyra',at:'2026-01-01T00:00:00.000Z'};
 if(legacySalve)game.craftedSpecials=[oldRecord];
 // Start from a saved prior defeat through the same printed Enemy recorder as combat.
 const printed=W.C.get(enemyId),defeated={workbookId:enemyId,hp:0};
 assert.ok(W.recordCraftingDefeat(game,defeated));
 assert.deepEqual(game.campaign.defeatedEnemyNames,[printed.name]);
 let host;
 try{
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  const actor=await connect(port,'Aldric'),peer=await connect(port,'Lyra');players.push(actor,peer);
  const initial=(await actor.state()).data.game,recipe=legacy.recipe(recipeId);
  assert.deepEqual([recipe.profession,recipe.tier,recipe.tool,recipe.actions,recipe.gold,recipe.unlock,recipe.resultId],
   ['Alchemy','III','Alchemy Kit',3,30,'Defeat a Warg',resultId]);
  assert.deepEqual(recipe.materials.map(({id,qty})=>[id,qty]),ingredients);
  assert.equal(initial.campaign.professionMastery3280.Alchemy,mastery);
  assert.ok(initial.campaign.defeatedEnemyNames.includes(printed.name));
  if(legacySalve){assert.deepEqual(initial.craftedSpecials,[oldRecord]);assert.deepEqual(initial.inventory.Lyra,game.inventory.Lyra);}
  assert.equal(initial.lootDeck.includes(resultId),false);
  const token=legacy.token(initial);
  const craft={id:`cr177-paid-${mastery}-${enemyId}`,token,op:'CRAFT_RECIPE',type:'CraftRecipe',recipeId};
  assert.match((await actor.command({...craft,id:'no-craft-activity'})).data.reason,/Choose Craft/);
  assert.equal((await actor.command({id:'cr177-choose-craft',token,op:'ACTIVITY',type:'Craft'})).type,'DOWNTIME_COMMAND_ACK');
  const before=(await peer.state()).data.game;
  if(reason){
   const rejected=await actor.command(craft);
   assert.equal(rejected.type,'DOWNTIME_COMMAND_REJECTED');assert.match(rejected.data.reason,reason);
   assert.deepEqual((await peer.state()).data.game,before);
   assert.deepEqual(JSON.parse(await fs.readFile(file,'utf8')).state.game,before);
   t.diagnostic(JSON.stringify({mastery,enemyId,defeatedNames:before.campaign.defeatedEnemyNames,rejected:rejected.data.reason,
    recordOnly:legacySalve,materials:before.inventory.Aldric,gold:before.gold,physicalSalve:0}));
   return;
  }
  const closedKit=structuredClone(before);closedKit.campaign.facilityChanges={L000:{disabled:['Alchemy Kit']}};
  assert.match(legacy.craftState(closedKit,'Aldric',recipeId).error,/Requires Alchemy Kit/);
  assert.match((await peer.command({...craft,id:'wrong-cr177-owner',hero:'Aldric'})).data.reason,/own connected Hero/);
  await fs.mkdir(file+'.tmp');
  try{
   assert.match((await actor.command(craft)).data.reason,/could not be saved/);
   assert.deepEqual((await peer.state()).data.game,before);
   assert.deepEqual(JSON.parse(await fs.readFile(file,'utf8')).state.game,before);
  }finally{await fs.rmdir(file+'.tmp');}
  const accepted=await actor.command(craft);
  assert.equal(accepted.type,'DOWNTIME_COMMAND_ACK',accepted.data.reason);
  assert.equal(accepted.data.result.goldSpent,30);
  assert.deepEqual(accepted.data.result.materials.map(({id,qty})=>[id,qty]),ingredients);
  assert.equal((await actor.command(craft)).data.duplicate,true);
  assert.match((await actor.command({...craft,id:'new-cr177-after-spending'})).data.reason,/Missing Warg Fang/);
  const check=after=>{
   assert.equal(after.gold,before.gold-30);
   assert.equal(after.actions,before.actions);
   assert.deepEqual(after.inventory.Aldric,[item(resultId,1)]);
   assert.deepEqual(after.inventory.Lyra,before.inventory.Lyra);
   assert.deepEqual(after.lootDeck,before.lootDeck);
   assert.deepEqual(after.lootDiscard,[...before.lootDiscard,...ingredients.map(([id])=>id)]);
   assert.deepEqual(after.craftedSpecials.map(({recipeId,resultId,owner})=>({recipeId,resultId,owner})),
    [{recipeId,resultId,owner:'Aldric'}]);
  };
  const settled=(await peer.state()).data.game;check(settled);
  for(const {socket} of players)socket.terminate();
  await stopHost(host);host=await startHost(dir,port);
  const resumed=await connect(port,'Aldric',actor.token);players.push(resumed);
  assert.equal((await resumed.command(craft)).data.duplicate,true);
  check((await resumed.state()).data.game);
  check(JSON.parse(await fs.readFile(file,'utf8')).state.game);
  t.diagnostic(JSON.stringify({mastery,enemyId,defeatedNames:settled.campaign.defeatedEnemyNames,ingredients,
   price:accepted.data.result.goldSpent,gold:[before.gold,settled.gold],craftTime:recipe.actions,
   actions:[before.actions,settled.actions],physical:settled.inventory.Aldric,rollback:true,replay:true,rejoined:true}));
 }finally{
  for(const {socket} of players)socket.terminate();
  await stopHost(host);
  await fs.rm(dir,{recursive:true,force:true});
 }
});
