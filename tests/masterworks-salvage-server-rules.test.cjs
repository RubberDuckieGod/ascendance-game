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

test('LT127–LT133 held story copies and the World Fragment reject ordinary disposal',async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-stonebrook-reserved-loot-'));
 const players=[];
 let host;
 try{
  const port=await reservePort(),{game}=fixture(),ids=['LT127','LT128','LT129','LT130','LT131','LT132','LT133'];
  const legacyItems=ids.map(id=>item('loot',id)),ordinary=item('loot','LT049');
  const file=path.join(dir,room+'.json');
  game.inventory.Aldric=[...legacyItems,ordinary];
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  const owner=await connect(port,'Aldric'),peer=await connect(port,'Seraphine');
  players.push(owner,peer);
  const view=({inventory,gold,lootDeck,partyQuestItems})=>({inventory,gold,lootDeck,partyQuestItems});
  const read=async(player=peer)=>view((await player.state()).data.game);
  const before=await read();
  const offer=async(id,gold)=>{
   const {resource}= (await owner.available()).data;
   const {lore,evidence,partyResources1058,goldLedger1067,...resources}=structuredClone(resource.resources);
   resources.inventory.Aldric=resources.inventory.Aldric.filter(row=>row.id!==id);
   resources.gold+=gold;
   return {id:'protected-story-sale-'+id,round:game.round,baseSeq:resource.seq,resources,reason:'inventory-sale'};
  };
  for(const id of ids){
   assert.equal(merchant.definition(id,'loot').quest,true);
   assert.equal(downtimeResources.salePrice(game,merchant.definition(id,'loot')),null);
   const rejected=await owner.command(await offer(id,0),'RESOURCE_COMMAND');
   assert.equal(rejected.type,'RESOURCE_COMMAND_REJECTED',id);
   assert.deepEqual(await read(),before,id);
  }
  const sale=await offer(ordinary.id,downtimeResources.salePrice(game,merchant.definition(ordinary.id,'loot')));
  const success=await owner.command(sale,'RESOURCE_COMMAND');
  assert.equal(success.type,'RESOURCE_COMMAND_ACK',success.data.reason);
  const expected={...before,gold:sale.resources.gold,inventory:{...before.inventory,Aldric:legacyItems}};
  assert.deepEqual(await read(),expected);
  assert.deepEqual(view(JSON.parse(await fs.readFile(file,'utf8')).state.game),expected);
  t.diagnostic(JSON.stringify({preserved:ids,rejectedZeroGoldRemoval:ids,approvedPayment:expected.gold-before.gold,saved:true}));
 }finally{
  for(const player of players)player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir,{recursive:true,force:true});
 }
});

test('LT083 Stonebrook merchant buys one owned Gland for 10 Gold and persists the sale', async () => {
 const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'asc-spider-silk-gland-sale-'));
 const players = [];
 let host;
 try {
  const port = await reservePort(), {game} = fixture(), id = 'LT083';
  const gland = item('loot', id), fang = item('loot', 'LT091');
  const file = path.join(dir, room + '.json');
  game.inventory.Aldric = [gland, fang];
  game.lootDeck = ['LT054', 'LT054', 'LT039'];
  await fs.writeFile(file, JSON.stringify({state: {game, adventureStarted32723: true}}));
  host = await startHost(dir, port);
  const seller = await connect(port, 'Aldric'), peer = await connect(port, 'Seraphine');
  players.push(seller, peer);
  const view = ({inventory, gold, lootDeck, lootDiscard}) => ({inventory, gold, lootDeck, lootDiscard});
  const read = async player => view((await player.state()).data.game);
  const before = await read(peer);
  assert.deepEqual(before.inventory.Aldric, [gland, fang]);
  assert.equal(downtimeResources.salePrice(game, merchant.definition(id, 'loot')), 10);
  const prepare = async (commandId, price) => {
   const {resource} = (await seller.available()).data;
   const {lore, evidence, partyResources1058, goldLedger1067, ...resources} = structuredClone(resource.resources);
   resources.inventory.Aldric = resources.inventory.Aldric.filter(row => row.id !== id);
   resources.gold += price;
   return {id: commandId, round: game.round, baseSeq: resource.seq, resources, reason: 'inventory-sale'};
  };
  const offPrice = await seller.command(await prepare('bad-price', 12), 'RESOURCE_COMMAND');
  assert.equal(offPrice.type, 'RESOURCE_COMMAND_REJECTED');
  const foreign = await peer.command(await prepare('foreign-sale', 10), 'RESOURCE_COMMAND');
  assert.equal(foreign.type, 'RESOURCE_COMMAND_REJECTED');
  assert.deepEqual(await read(seller), before);

  await fs.mkdir(file + '.tmp');
  try {
   const rejected = await seller.command(await prepare('gland-sale', 10), 'RESOURCE_COMMAND');
   assert.equal(rejected.type, 'RESOURCE_COMMAND_REJECTED');
   assert.match(rejected.data.reason, /could not be saved/);
   assert.deepEqual(await read(peer), before);
  } finally { await fs.rmdir(file + '.tmp'); }

  const command = await prepare('gland-sale', 10);
  const sold = await seller.command(command, 'RESOURCE_COMMAND');
  assert.equal(sold.type, 'RESOURCE_COMMAND_ACK', sold.data.reason);
  const after = {...before, inventory: {...before.inventory, Aldric: [fang]}, gold: before.gold + 10};
  assert.deepEqual(await read(seller), after);
  assert.deepEqual(await read(peer), after);
  assert.deepEqual(view(JSON.parse(await fs.readFile(file, 'utf8')).state.game), after);
  assert.equal((await seller.command(command, 'RESOURCE_COMMAND')).data.duplicate, true);
  assert.deepEqual(await read(peer), after);

  seller.socket.terminate();
  peer.socket.terminate();
  await stopHost(host);
  host = await startHost(dir, port);
  const rejoined = await connect(port, 'Aldric', seller.token);
  players.push(rejoined);
  assert.deepEqual(await read(rejoined), after);
 } finally {
  for (const player of players) player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir, {recursive: true, force: true});
 }
});

test('EQ138 buys the physical Brigandine Vest, requires unequipping, and salvages it for one Refined Iron',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-brigandine-custody-')),players=[];
 let host;
 try{
  const port=await reservePort(),{game}=fixture(),id='EQ138',vest=item('equipment',id),file=path.join(dir,room+'.json');
  game.gold=150;game.equipmentDecks.Common=['EQ001',id];game.lootDeck=['LT039','LT038'];
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  const owner=await connect(port,'Aldric'),peer=await connect(port,'Seraphine');players.push(owner,peer);
  const resourceCommand=async(commandId,mutate)=>{
   const {resource}=(await owner.available()).data;
   const {lore,evidence,partyResources1058,goldLedger1067,...resources}=structuredClone(resource.resources);
   mutate(resources);
   const ack=await owner.command({id:commandId,round:game.round,baseSeq:resource.seq,resources,reason:'inventory-change'},'RESOURCE_COMMAND');
   assert.equal(ack.type,'RESOURCE_COMMAND_ACK',ack.data.reason);
  };
  const baseline=(await peer.state()).data.game;
  await resourceCommand('buy-brigandine',resources=>{
   resources.inventory.Aldric.push(vest);resources.gold-=70;
  });
  const bought=(await peer.state()).data.game;
  assert.equal(bought.gold,baseline.gold-70);
  assert.deepEqual(bought.equipmentDecks.Common,['EQ001']);
  assert.deepEqual(bought.inventory.Aldric,[...baseline.inventory.Aldric,vest]);
  await resourceCommand('equip-brigandine',resources=>{
   resources.inventory.Aldric=resources.inventory.Aldric.filter(row=>row.id!==id);
   resources.equipped.Aldric.Armor=id;
  });
  const equipped=(await peer.state()).data.game;
  assert.equal(equipped.equipped.Aldric.Armor,id);
  assert.deepEqual(equipped.inventory.Aldric,baseline.inventory.Aldric);
  const {downtime,resource}=(await owner.available()).data,token=downtime.preparation.token;
  const unavailable=salvage.availability(equipped,'Aldric',{resourceSequence:resource.seq}).unavailable.find(option=>option.itemId===id);
  assert.match(unavailable.reason,/Unequip/);
  const rejected=await owner.command({id:'disallowed-worn-brigandine',token,type:'DT09',itemRef:unavailable.itemRef});
  assert.equal(rejected.type,'DOWNTIME_COMMAND_REJECTED');
  assert.deepEqual((await peer.state()).data.game,equipped);
  await resourceCommand('unequip-brigandine',resources=>{
   resources.inventory.Aldric.push(vest);resources.equipped.Aldric.Armor=null;
  });
  const before=(await peer.state()).data.game;
  const sequence=(await owner.available()).data.resource.seq;
  const option=salvage.options(before,'Aldric',{resourceSequence:sequence}).find(option=>option.itemId===id);
  assert.deepEqual([option.source,option.materialId,option.quantity],['inventory','LT038',1]);
  const command={id:'salvage-brigandine',token,type:'DT09',itemRef:option.itemRef};
  await fs.mkdir(file+'.tmp');
  try{
   assert.match((await owner.command(command)).data.reason,/could not be saved/);
   assert.deepEqual((await peer.state()).data.game,before);
  }finally{await fs.rmdir(file+'.tmp');}
  const result=await owner.command(command);
  assert.equal(result.type,'DOWNTIME_COMMAND_ACK',result.data.reason);
  const check=settled=>{
   assert.equal(settled.equipped.Aldric.Armor,null);
   assert.deepEqual(settled.equipmentDecks.Common,['EQ001',id]);
   assert.deepEqual(settled.lootDeck,['LT039']);
   assert.deepEqual(settled.inventory.Aldric,[...baseline.inventory.Aldric,item('loot','LT038')]);
   assert.deepEqual(settled.inventory.Seraphine,baseline.inventory.Seraphine);
   assert.equal(settled.gold,baseline.gold-70);
  };
  check((await peer.state()).data.game);
  check(JSON.parse(await fs.readFile(file,'utf8')).state.game);
  for(const player of players)player.socket.terminate();
  await stopHost(host);host=await startHost(dir,port);
  const restored=await connect(port,'Aldric',owner.token);players.push(restored);
  assert.equal((await restored.command(command)).data.duplicate,true);
  check((await restored.state()).data.game);
 }finally{
  for(const player of players)player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir,{recursive:true,force:true});
 }
});

for(const {donor,material,rarity,wearer='Aldric',slot} of [
 {donor:'EQ030',material:'LT039',rarity:'Uncommon',slot:'Weapon'},
 {donor:'EQ040',material:'LT064',rarity:'Epic'},
 {donor:'EQ041',material:'LT039',rarity:'Epic'},
 {donor:'EQ055',material:'LT039',rarity:'Rare',slot:'Weapon'},
 {donor:'EQ102',material:'LT064',rarity:'Rare'},
 {donor:'EQ106',material:'LT061',rarity:'Rare'},
 {donor:'EQ096',material:'LT069',rarity:'Rare'},
 {donor:'EQ108',material:'LT054',rarity:'Epic'},
 {donor:'EQ074',material:'LT067',rarity:'Epic'},
 {donor:'EQ125',material:'LT041',rarity:'Common'},
 {donor:'EQ142',material:'LT041',rarity:'Common'},
 {donor:'EQ133',material:'LT031',rarity:'Common',wearer:'Lucien',slot:'Weapon'},
 {donor:'EQ136',material:'LT052',rarity:'Common',wearer:'Malachar',slot:'Armor'},
 {donor:'EQ139',material:'LT041',rarity:'Common',wearer:'Malachar',slot:'Accessory'},
 {donor:'EQ143',material:'LT041',rarity:'Common',wearer:'Lucien',slot:'Accessory'},
]) for(const available of [1,0]){
 test(`DT09 ${donor} ${available?'transfers the final stocked':'keeps the donor after exhausting'} ${material} in an authenticated room`,{timeout:16000},async()=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-runic-salvage-')),players=[];
  let host;
  try{
   const port=await reservePort(),{game}=fixture(),file=path.join(dir,`${room}.json`);
   if(donor==='EQ055'){
    const finished={quest:'Q027',day:4,outcome:'Completed',event:'WE009'};
    Object.assign(game.campaign,{questStatus:{Q027:'Completed'},history:[finished],lastQuestOutcome:finished,activeEvent:'WE009',currentQuest:'Q027'});
    Object.assign(game.tiles['0,0'],{id:'L089',name:'High Forge',terrain:'Urban',traits:['Urban','Forge','Mountain'],revealed:true,visited:true});
   }
   if(wearer!=='Aldric'){
    const opening=require('../public/quest-transition-rules-33626.js').starting(wearer);
    assert.ok(Object.values(opening.equipment).flat().includes(donor));
    game.partyHeroes[0]=game.activeHero=wearer;
    game.heroRuntimeStates={[wearer]:{hp:opening.maxHp,maxHp:opening.maxHp,x:0,y:0,actions:0,hand:[],deck:[],discard:[]}};
   }
   game.inventory[wearer]=slot?[]:[item('equipment',donor)];
   game.equipped[wearer]=slot?{Accessory:[],[slot]:slot==='Accessory'?[donor]:donor}:{Accessory:[]};
   game.equipmentDecks[rarity]=[];
   const unrelated=material==='LT031'?'LT052':'LT031';
   game.lootDeck=[unrelated,...Array(available).fill(material)];
   game.lootDiscard=Array(2-available).fill(material);
   await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
   host=await startHost(dir,port);
   const owner=await connect(port,wearer),peer=await connect(port,'Seraphine');players.push(owner,peer);
   if(slot){
    const worn=(await owner.state()).data.game,{downtime,resource}=(await owner.available()).data;
    const blocked=salvage.availability(worn,wearer,{resourceSequence:resource.seq}).unavailable.find(entry=>entry.itemId===donor);
    assert.match(blocked.reason,/Unequip/);
    const rejected=await owner.command({id:'worn-salvage-copy',token:downtime.preparation.token,type:'DT09',itemRef:blocked.itemRef});
    assert.equal(rejected.type,'DOWNTIME_COMMAND_REJECTED');
    assert.deepEqual((await peer.state()).data.game,worn);
    const {lore,evidence,partyResources1058,goldLedger1067,...resources}=structuredClone(resource.resources);
    resources.equipped[wearer][slot]=slot==='Accessory'?[]:null;
    resources.inventory[wearer].push(item('equipment',donor));
    const unequipped=await owner.command({id:'put-salvage-copy-in-inventory',round:game.round,baseSeq:resource.seq,
     resources,reason:'inventory-change'},'RESOURCE_COMMAND');
    assert.equal(unequipped.type,'RESOURCE_COMMAND_ACK',unequipped.data.reason);
   }
   const before=(await owner.state()).data.game,authority=(await owner.available()).data;
   const token=authority.downtime.preparation.token,seq=authority.resource.seq;
   const preparation=salvage.availability(before,wearer,{resourceSequence:seq});
   const optionFor=options=>options.find(entry=>entry.itemId===donor&&entry.source==='inventory');
   if(!available){
    assert.equal(optionFor(preparation.options),undefined);
    assert.match(optionFor(preparation.unavailable).reason,/available Loot supply/);
    const stocked=structuredClone(before);
    stocked.lootDeck.push(stocked.lootDiscard.pop());
    const reference=optionFor(salvage.options(stocked,wearer,{resourceSequence:seq})).itemRef;
    const rejected=await owner.command({id:'dry-salvage',token,type:'DT09',itemRef:reference});
    assert.equal(rejected.type,'DOWNTIME_COMMAND_REJECTED');
    assert.match(rejected.data.reason,/unavailable|Loot supply/);
    assert.deepEqual((await peer.state()).data.game,before);
    return;
   }
   const option=optionFor(preparation.options);
   assert.equal(option.materialId,material);
   assert.equal(option.quantity,1);
   const request={id:'salvage-rune-material',token,type:'DT09',itemRef:option.itemRef};
   await fs.mkdir(file+'.tmp');
   try{
    assert.match((await owner.command(request)).data.reason,/could not be saved/);
    assert.deepEqual((await peer.state()).data.game,before);
   }finally{await fs.rmdir(file+'.tmp');}
   const accepted=await owner.command(request);
   assert.equal(accepted.type,'DOWNTIME_COMMAND_ACK',accepted.data.reason);
   const receipt={hero:wearer,activity:'DT09',details:{source:'inventory',itemId:donor,materialId:material,quantity:1}};
   assert.deepEqual(accepted.data.result.receipt,receipt);
   const visible=await peer.wait(0,packet=>packet.type==='STATE'&&packet.revision===accepted.revision);
   for(const player of players)player.socket.terminate();
   await stopHost(host);
   host=await startHost(dir,port);
   const restored=await connect(port,wearer,owner.token);players.push(restored);
   assert.equal((await restored.command(request)).data.duplicate,true);
   const saved=JSON.parse(await fs.readFile(file,'utf8')).state.game;
   for(const settled of [visible.data.game,(await restored.state()).data.game,saved]){
    assert.deepEqual(settled.inventory[wearer],[item('loot',material)]);
    assert.deepEqual(settled.lootDeck,before.lootDeck.filter(id=>id!==material));
    assert.deepEqual(settled.lootDiscard,before.lootDiscard);
    assert.deepEqual(settled.equipmentDecks[rarity],[donor]);
    assert.deepEqual(prep.state(settled).receipts,[receipt]);
    for(const field of ['actions','gold','equipped'])assert.deepEqual(settled[field],before[field]);
   }
  }finally{
   for(const player of players)player.socket.terminate();
   await stopHost(host);
   await fs.rm(dir,{recursive:true,force:true});
  }
 });
}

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

for(const [id,price] of [['EQ143',50],['EQ142',50],['EQ139',55],['EQ136',50]])test(`Stonebrook Downtime buys the one physical ${id} through protected resources and stays sold out after rejoin`,async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-stonebrook-stock-')),players=[];
 let host;
 try{
  const port=await reservePort(),{game}=fixture();
  game.gold=150;
  game.equipmentDecks.Common=[id];
  if(id==='EQ143')game.equipped.Lucien={Weapon:'EQ133',Armor:'EQ138',Shield:null,Offhand:null,Accessory:[id]};
  const saveFile=path.join(dir,room+'.json');
  await fs.writeFile(saveFile,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  const owner=await connect(port,'Aldric'),peer=await connect(port,'Seraphine');
  players.push(owner,peer);
  const view=g=>({gold:g.gold,stock:g.equipmentDecks.Common,
   held:g.inventory.Aldric.filter(row=>row.id===id).length,downtime:g.campaign.downtime});
  const buy=async(player,commandId,changeStock=false)=>{
   const {resource}=(await player.available()).data;
   const {lore,evidence,partyResources1058,goldLedger1067,...resources}=structuredClone(resource.resources);
   resources.inventory.Aldric.push(item('equipment',id));resources.gold-=price;
   if(changeStock)resources.equipmentDecks.Common=[];
   return player.command({id:commandId,round:game.round,baseSeq:resource.seq,resources,reason:'inventory-change'},'RESOURCE_COMMAND');
  };
  assert.equal((await buy(owner,'inadmissible-client-debit',true)).type,'RESOURCE_COMMAND_REJECTED');
  assert.deepEqual(view((await peer.state()).data.game),{gold:150,stock:[id],held:0,downtime:true});
  await fs.mkdir(saveFile+'.tmp');
  try{
   const failed=await buy(owner,`ordinary-downtime-${id}`);
   assert.equal(failed.type,'RESOURCE_COMMAND_REJECTED',failed.data.reason);
   assert.match(failed.data.reason,/Settlement Shop purchase could not be saved/);
   assert.deepEqual(view((await peer.state()).data.game),{gold:150,stock:[id],held:0,downtime:true});
   assert.deepEqual(view(JSON.parse(await fs.readFile(saveFile,'utf8')).state.game),{gold:150,stock:[id],held:0,downtime:true});
  }finally{await fs.rmdir(saveFile+'.tmp')}
  const first=await buy(owner,`ordinary-downtime-${id}`);
  assert.equal(first.type,'RESOURCE_COMMAND_ACK',first.data.reason);
  assert.equal((await buy(owner,`ordinary-downtime-${id}`)).data.duplicate,true);
  const settled=view((await peer.state()).data.game);
  for(const player of players)player.socket.terminate();
  await stopHost(host);host=await startHost(dir,port);
  const rejoined=await connect(port,'Aldric',owner.token);
  players.push(rejoined);
  const afterJoin=view((await rejoined.state()).data.game);
  const repeat=await buy(rejoined,`new-downtime-${id}`);
  const persisted=view(JSON.parse(await fs.readFile(saveFile,'utf8')).state.game);
  const observed={settled,afterJoin,repeat:repeat.type,persisted};
  t.diagnostic(JSON.stringify(observed));
  const expected={gold:150-price,stock:[],held:1,downtime:true};
  assert.deepEqual(observed,{settled:expected,afterJoin:expected,repeat:'RESOURCE_COMMAND_REJECTED',persisted:expected});
 }finally{
  for(const player of players)player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir,{recursive:true,force:true});
 }
});

for(const [siteId,siteName,quest,event,authorized] of [
 ['L047','Merchant Caravan','Q002','WE001',true],['L051','Valewatch','Q014','WE005',true],
 ['L167','Saltmarket','Q049','WE017',true],['L201','Dawn Bazaar','Q070','WE024',true],
 ['L047','Merchant Caravan','Q002','WE001',false],['L001','Traveling Merchant','Q002','WE001',true],
])test(`room Party Stash ${authorized?'allocates through':'protects stock at a closed'} ${siteName} during the Adventure`,{timeout:16000},async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-adventure-stash-')),players=[];
 let host;
 try{
  const port=await reservePort(),{game}=fixture({extraRecovered:[item('loot','LT031',3)]});
  const file=path.join(dir,room+'.json');
  Object.assign(game.campaign,{downtime:false,currentQuest:quest,activeEvent:event,serviceAccess:siteId==='L051'?{[siteId]:true}:{}});
  game.hero.x=1;
  const traveling=siteName==='Traveling Merchant';
  Object.assign(game.tiles['1,0'],{id:siteId,name:traveling?'Forest Path':siteName,terrain:'Road',revealed:true,enemies:[]});
  if(traveling){
   const {catalog}=require('../public/encounter-deck-rules-33624.js');
   game.encDeck=[{...catalog(game).find(card=>card.id==='EN029'),uid:'stash-traveling-merchant',fixedSeverity:4}];
  }
  if(!authorized)game.tiles['1,0'].enemies=[{enemyId:'E001',name:'Goblin Raider',hp:6,max:6,conditions:[]}];
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  const owner=await connect(port,'Aldric'),peer=await connect(port,'Seraphine');players.push(owner,peer);
  if(traveling){
   const claim=await owner.command({id:'merchant-turn',op:'CLAIM_TURN',round:game.round},'TURN_COMMAND');
   assert.equal(claim.type,'TURN_COMMAND_ACK',claim.data.reason);
   const draw=await owner.command({id:'merchant-draw',op:'ENCOUNTER_DRAW',source:'Travel',round:game.round,
    origin:{x:1,y:0,hero:'Aldric'}},'EXPLORATION_COMMAND');
   assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
   const next=draw.data.result.pending;
   assert.deepEqual([next.card.id,next.card.uid,next.severity],['EN029','stash-traveling-merchant',4]);
   const resolved=await owner.command({id:'merchant-resolve',op:'ENCOUNTER_RESOLVE',round:game.round,
    encounterSerial33621:next.encounterSerial33621},'EXPLORATION_COMMAND');
   assert.equal(resolved.type,'EXPLORATION_COMMAND_ACK',resolved.data.reason);
  }

  const before=(await peer.state()).data.game,onSite=structuredClone(before);
  onSite.tiles['1,0'].enemies=[];
  const token=allocation.token(onSite,'Aldric'),row=allocation.options(onSite,'Aldric').find(item=>item.itemId==='LT031');
  assert.equal(typeof token,'string');assert.equal(row.maxQuantity,3);
  const command={id:'adventure-claim',op:'STASH_ALLOCATE',type:'STASH',token,stashId:row.stashId,quantity:1};
  assert.match((await peer.command({...command,hero:'Aldric'})).data.reason,/own connected Hero/);
  assert.match((await peer.command(command)).data.reason,/open merchant or city service/);
  if(!authorized){
   assert.match((await owner.command(command)).data.reason,/open merchant or city service/);
   assert.deepEqual((await peer.state()).data.game.campaign.partyStash1061,before.campaign.partyStash1061);
   return;
  }
  assert.match((await owner.command({...command,token:prep.token(before)})).data.reason,/service has changed/);
  await fs.mkdir(file+'.tmp');
  try{
   assert.match((await owner.command(command)).data.reason,/could not be saved/);
   assert.deepEqual((await peer.state()).data.game.campaign.partyStash1061,before.campaign.partyStash1061);
  }finally{await fs.rmdir(file+'.tmp');}
  const accepted=await owner.command(command);
  assert.equal(accepted.type,'DOWNTIME_COMMAND_ACK',accepted.data.reason);
  assert.equal(accepted.data.result.remaining,2);
  const check=after=>{
   assert.equal(after.campaign.downtime,false);
   assert.deepEqual(after.inventory.Aldric,[...before.inventory.Aldric,item('loot','LT031')]);
   assert.deepEqual(after.inventory.Seraphine,before.inventory.Seraphine);
   for(const field of ['gold','actions','equipped','lootDeck'])assert.deepEqual(after[field],before[field],field);
   assert.deepEqual(after.campaign.partyStash1061.receipts,before.campaign.partyStash1061.receipts);
   assert.deepEqual(after.activeMerchant,before.activeMerchant);
  };
  check((await peer.state()).data.game);
  check(JSON.parse(await fs.readFile(file,'utf8')).state.game);
  for(const player of players)player.socket.terminate();
  await stopHost(host);host=await startHost(dir,port);
  const resumed=await connect(port,'Aldric',owner.token);players.push(resumed);
  assert.equal((await resumed.command(command)).data.duplicate,true);
  check((await resumed.state()).data.game);
 }finally{
  for(const player of players)player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir,{recursive:true,force:true});
 }
});

for(const scenario of ['downtime','temple','last fallen owner','insufficient Gold']){
 test(`Cleric resurrection authentic room: ${scenario}`,{timeout:20000},async()=>{
  const cleric=require('../public/cleric-resurrection-1061.js');
  const S=require('../public/status-rules-33627.js');
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-cleric-resurrection-')),players=[];
  let host;
  try{
   const port=await reservePort(),{game,receipt:death}=fixture(),file=path.join(dir,room+'.json');
   const returning='Lyra',allFallen=scenario==='last fallen owner',city=scenario==='temple',insufficient=scenario==='insufficient Gold';
   const serviceId=city?cleric.services.temple:cleric.services.downtime;
   const payer=allFallen?returning:'Aldric',witness=city?returning:'Seraphine';
   game.gold=insufficient?149:220;
   const completed={...game.campaign.lastQuestOutcome,event:game.campaign.activeEvent};
   game.campaign.history=insufficient?[]:[completed];
   game.campaign.lastQuestOutcome=insufficient?null:completed;
   game.lyra.maxHp=10;
   game.lyraHand=[{id:'H002-001',uid:'revive-held-strike',name:'Quick Strike',cost:1,speed:'Action'}];
   game.lyraDeck=[{id:'H002-002',uid:'revive-deck-backstab',name:'Backstab',cost:1,speed:'Action'}];
   game.lyraDiscard=[{id:'H002-003',uid:'revive-discard-expose',name:'Expose Weakness',cost:1,speed:'Action'}];
   delete game.campaign.masterworksDowntime1061;
   delete game.campaign.masterworksDowntimeAuthority1061;
   if(city){
    Object.assign(game.campaign,{currentQuest:'Q014',activeEvent:'WE005',downtime:false,
     questStatus:{...game.campaign.questStatus,Q014:'Available'}});
    game.tiles['0,0']={id:'L067',name:'Temple of Light',revealed:true,visited:true,revealResolved:true,enemies:[],edges:{E:1}};
    game.actions=2;
    game.roomAuthority3300={version:'3.36.21',round:game.round,phase:'Hero Phase',seq:9,activationSeq:2,
     turnHero:'Aldric',started:{Aldric:true,Lyra:false,Seraphine:false},actions:{Aldric:2,Lyra:0,Seraphine:0},
     startSeqByHero:{Aldric:1,Lyra:0,Seraphine:0}};
   }
   if(allFallen){
    game.hp=game.seraphine.hp=0;
    game.campaign.heroFates.Aldric={status:'Downed',quest:'Q003',day:4};
    game.campaign.heroFates.Seraphine={status:'Downed',quest:'Q003',day:4};
    delete game.campaign.partyStash1061;
    delete game.campaign.heroFates.Lyra.deathReceiptId;
    game.inventory.Lyra=[item('equipment','EQ004')];
    game.equipped.Lyra={Armor:'EQ086',Accessory:[]};
   }
   await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
   host=await startHost(dir,port);
   const primary=await connect(port,payer),peer=await connect(port,witness);players.push(primary,peer);
   const patchFrom=async(player,prepare)=>{
    const current=await player.state(),state=structuredClone(current.data);
    prepare(state.game);
    const at=player.send('GAME_PATCH_3322',{baseRevision:current.revision,questEpoch33626:epoch,state});
    return player.wait(at,packet=>['STATE','GAME_PATCH_REJECTED_3322'].includes(packet.type));
   };
   if(scenario==='downtime'){
    const injected=await patchFrom(primary,g=>{
     g.campaign[cleric.field]={campaignId:g.campaign.instanceId32537,receipts:{unpaid:{}}};
     g.campaign.partyStash1061.items.push(g.campaign.partyStash1061.items[0]);
    });
    assert.equal(injected.type,'STATE','a compatibility update may proceed with canonical service state');
   }
   const before=(await primary.state()).data.game;
   if(scenario==='downtime'){
    assert.equal(before.campaign[cleric.field],undefined);
    assert.deepEqual(before.campaign.partyStash1061.items,death.recovered);
   }
   const view=g=>({gold:g.gold,goldLedger:g.goldLedger1067,body:{hp:g.lyra.hp,actions:g.lyra.actions,x:g.lyra.x,y:g.lyra.y},
    payerActions:g.actions,authority:g.roomAuthority3300,party:g.partyHeroes,level:g.levels.Lyra,xp:g.xp.Lyra,
    hand:g.lyraHand,deck:g.lyraDeck,discard:g.lyraDiscard,fate:g.campaign.heroFates.Lyra,
    death:Object.values(g.campaign.partyStash1061?.receipts||{}).find(row=>row.hero===returning),
    items:g.campaign.partyStash1061?.items??[],instances:g.campaign.partyStash1061?.heroInstances??{},
    replacements:g.campaign.partyStash1061?.replacements??{},
    inventory:g.inventory,equipped:g.equipped,cleric:g.campaign[cleric.field]});
   const baseline=view(before);
   assert.equal(baseline.level,3);
   assert.equal(allocation.enabled(before),false,'an unpurchased Cleric offer cannot unlock legacy Stash');
   if(scenario==='downtime'){
    const denied=await primary.command({id:'stash-not-enabled-before-cleric',op:'STASH_ALLOCATE',type:'STASH',
     token:allocation.token(before,payer),stashId:allocation.options(before,payer).find(row=>row.maxQuantity>0)?.stashId,quantity:1});
    assert.equal(denied.type,'DOWNTIME_COMMAND_REJECTED');
   }
   const quote=cleric.offers(before,payer,{serviceId}).find(row=>row.hero===returning);
   assert.ok(quote,'the authentic room exposes the current eligible death');
   assert.deepEqual({hero:quote.hero,price:quote.price,affordable:quote.affordable},{hero:returning,price:150,affordable:!insufficient});
   const command={id:'cleric-payment',op:cleric.op,type:cleric.type,serviceId,offerId:quote.id};
   const send=(player,args={})=>player.command({...command,...args});
   const forged=await send(peer,{id:'forged-payer',hero:payer});
   assert.equal(forged.type,'DOWNTIME_COMMAND_REJECTED');
   assert.match(forged.data.reason,/only choose their own connected Hero/);
   assert.equal((await send(primary,{id:'stale-epoch',questEpoch33626:epoch-1})).type,'DOWNTIME_COMMAND_REJECTED');
   if(city){
    const wrongTurn=await send(peer,{id:'off-turn-city'});
    assert.equal(wrongTurn.type,'DOWNTIME_COMMAND_REJECTED');
    assert.match(wrongTurn.data.reason,/own active Hero turn/);
    assert.equal((await send(primary,{id:'wrong-cleric-site',serviceId:cleric.services.downtime})).type,
     'DOWNTIME_COMMAND_REJECTED');
   }
   if(insufficient){
    assert.equal((await send(primary)).type,'DOWNTIME_COMMAND_REJECTED');
    assert.deepEqual(view((await peer.state()).data.game),baseline);
    return;
   }
   const otherLevel=structuredClone(before);
   otherLevel.levels.Lyra=2;
   if(!allFallen)otherLevel.campaign.partyStash1061.receipts[death.key].level=2;
   const stale=cleric.offers(otherLevel,payer,{serviceId}).find(row=>row.hero===returning);
   assert.ok(stale);
   assert.equal(stale.price,100);
   assert.notEqual(stale.id,quote.id);
   assert.equal((await send(primary,{id:'stale-level-price',offerId:stale.id})).type,'DOWNTIME_COMMAND_REJECTED');
   await fs.mkdir(file+'.tmp');
   try{
    const failed=await send(primary);
    assert.equal(failed.type,'DOWNTIME_COMMAND_REJECTED');
    assert.match(failed.data.reason,/could not be saved/);
    assert.deepEqual(view((await peer.state()).data.game),baseline);
    assert.deepEqual(view(JSON.parse(await fs.readFile(file,'utf8')).state.game),baseline);
   }finally{await fs.rmdir(file+'.tmp')}
   let paid,winner=primary,replay=command;
   if(scenario==='downtime'){
    const rivalQuote=cleric.offers(before,witness,{serviceId}).find(row=>row.hero===returning);
    assert.ok(rivalQuote);
    const rival={...command,id:'second-payer',offerId:rivalQuote.id};
    const requests=[{player:primary,request:command},{player:peer,request:rival}];
    const settled=await Promise.all(requests.map(({player,request})=>player.command(request)));
    assert.equal(settled.filter(reply=>reply.type==='DOWNTIME_COMMAND_ACK').length,1);
    const won=settled.findIndex(reply=>reply.type==='DOWNTIME_COMMAND_ACK');
    paid=settled[won];winner=requests[won].player;replay=requests[won].request;
   }else paid=await send(primary);
   assert.equal(paid.type,'DOWNTIME_COMMAND_ACK',paid.data.reason);
   const settled=(await peer.state()).data.game;
   const after=view(settled);
   const expectedDeathKey=allFallen?JSON.stringify([before.campaign.instanceId32537,returning,1,JSON.stringify(['WE001','Q003',4,1])]):death.key;
   assert.deepEqual(paid.data.result,{hero:returning,serviceId,locationKey:city?'0,0':null,goldSpent:150,
    health:S.maxHp(before,returning),level:3,xp:250,deathReceiptKey:expectedDeathKey});
   assert.equal(allocation.enabled(settled),true);
   assert.equal(settled.campaign.masterworksDowntime1061,undefined);
   assert.equal(after.gold,baseline.gold-150);
   const clericPayments=after.goldLedger.entries.filter(row=>row.source==='Cleric service');
   assert.equal(clericPayments.length,1);
   assert.match(clericPayments[0].detail,/Lyra/);
   assert.deepEqual([clericPayments[0].delta,clericPayments[0].hero,clericPayments[0].balance],[-150,winner.hero,after.gold]);
   assert.equal(after.level,baseline.level);
   assert.equal(after.xp,baseline.xp);
   assert.equal(after.fate.status,'Active');
   assert.equal(after.body.hp,S.maxHp(before,returning));
   assert.equal(after.body.actions,0);
   assert.deepEqual([after.body.x,after.body.y],city?[0,0]:[baseline.body.x,baseline.body.y]);
   for(const field of ['party','hand','deck','discard','replacements'])assert.deepEqual(after[field],baseline[field],field);
   if(allFallen){
    assert.deepEqual(after.inventory.Lyra,[]);
    assert.deepEqual(after.equipped.Lyra,{Weapon:null,Offhand:null,Armor:null,Shield:null,Accessory:[]});
    assert.deepEqual(after.items.map(row=>row.item.id),['EQ004','EQ086']);
    assert.deepEqual(after.instances,{Lyra:1});
   }else{
    for(const field of ['inventory','equipped','items','instances'])assert.deepEqual(after[field],baseline[field],field);
   }
   assert.equal(after.death.hero,returning);
   assert.equal(after.death.heroInstance,death.heroInstance);
   assert.equal(after.death.key,expectedDeathKey);
   assert.equal((await winner.command(replay)).data.duplicate,true);
   assert.equal((await winner.command({...replay,id:'different-payment-id'})).type,'DOWNTIME_COMMAND_REJECTED');
   assert.equal((await winner.command({...replay,offerId:'different-same-payment-id'})).type,'DOWNTIME_COMMAND_REJECTED');
   assert.deepEqual(view((await peer.state()).data.game),after);
   assert.deepEqual(view(JSON.parse(await fs.readFile(file,'utf8')).state.game),after);
   if(city){
    const update=await peer.wait(0,packet=>packet.type==='TURN_STATE'&&packet.data?.reason==='cleric-resurrection');
    assert.equal(update.data.turnHero,'Aldric');
    assert.deepEqual(update.data.actions,{...baseline.authority.actions,Lyra:0});
    assert.equal(update.data.passed.Lyra,true);
    assert.equal(update.data.activationSeq,baseline.authority.activationSeq);
    assert.equal(after.payerActions,baseline.payerActions);
    assert.equal(settled.passedHeroes32521.Lyra,true);
    const early=await peer.command({id:'revived-city-cannot-claim',round:game.round,op:'CLAIM_TURN'},'TURN_COMMAND');
    assert.equal(early.type,'TURN_COMMAND_REJECTED');
   }
   for(const player of players)player.socket.terminate();
   await stopHost(host);
   if(scenario==='downtime'){
    // The generic Downtime replay queue is bounded, while Cleric receipts persist.
    const saved=JSON.parse(await fs.readFile(file,'utf8'));
    delete saved.state.game.downtimeAuthority33622.commands[replay.id];
    await fs.writeFile(file,JSON.stringify(saved));
   }
   host=await startHost(dir,port);
   const restored=await connect(port,winner.hero,winner.token);players.push(restored);
   const repeated=await restored.command(replay);
   assert.equal(repeated.data.duplicate,true);
   assert.deepEqual(repeated.data.result,paid.data.result);
   assert.deepEqual(view((await restored.state()).data.game),after);
   if(allFallen){
    const token=allocation.token(settled,returning);
    const gear=allocation.options(settled,returning).find(row=>row.itemId==='EQ004');
    assert.equal(gear?.maxQuantity,1);
    const picked=await restored.command({id:'revived-hero-stash-pick',op:'STASH_ALLOCATE',type:'STASH',token,
     stashId:gear.stashId,quantity:1});
    assert.equal(picked.type,'DOWNTIME_COMMAND_ACK',picked.data.reason);
    const reequipping=(await restored.state()).data.game;
    assert.deepEqual(reequipping.inventory.Lyra,[item('equipment','EQ004')]);
    assert.equal(reequipping.gold,after.gold);
    assert.equal(reequipping.levels.Lyra,3);
    assert.deepEqual(reequipping.campaign.partyStash1061.items.map(row=>row.item.id),['EQ086']);
    assert.equal(reequipping.campaign.masterworksDowntime1061,undefined);
    const stale=await patchFrom(restored,g=>{
     delete g.campaign[cleric.field];
     g.campaign.partyStash1061.items=settled.campaign.partyStash1061.items;
    });
    assert.equal(stale.type,'STATE');
    const canonical=(await restored.state()).data.game;
    assert.deepEqual(canonical.campaign[cleric.field],reequipping.campaign[cleric.field]);
    assert.deepEqual(canonical.campaign.partyStash1061,reequipping.campaign.partyStash1061);
    const preparation=await restored.command({id:'legacy-stash-did-not-enable-prep',op:'PREPARATION',type:'DT09',token,
     itemRef:'any'});
    assert.equal(preparation.type,'DOWNTIME_COMMAND_REJECTED');
   }
  }finally{
   for(const player of players)player.socket.terminate();
   await stopHost(host);
   await fs.rm(dir,{recursive:true,force:true});
  }
 });
}

test('EQ048 DT09 returns one ordinary Recurve Bow to Rare stock and takes one stocked Hardwood Plank',()=>{
 const {game}=fixture(),hero='Seraphine',id='EQ048';
 game.equipmentDecks.Rare=[];game.lootDeck=['LT043','LT031'];
 const sequence=1,token=prep.token(game);
 game.equipped[hero].Weapon=id;
 const equipped=salvage.availability(game,hero,{resourceSequence:sequence});
 assert.match(equipped.unavailable.find(option=>option.itemId===id).reason,/Unequip/);
 assert.equal(equipped.options.some(option=>option.itemId===id),false);
 game.equipped[hero].Weapon=null;
 game.inventory[hero].push(item('equipment',id));
 const offered=salvage.options(game,hero,{resourceSequence:sequence}).find(option=>option.itemId===id);
 assert.deepEqual([offered.source,offered.materialId,offered.quantity],['inventory','LT043',1]);
 const choice={token,itemRef:offered.itemRef};
 const result=salvage.salvage(game,hero,choice,{resourceSequence:sequence});
 assert.equal(result.error,undefined);
 assert.deepEqual(game.inventory[hero],[item('loot','LT043')]);
 assert.deepEqual(game.lootDeck,['LT031']);
 assert.deepEqual(game.equipmentDecks.Rare,[id]);
 const restored=structuredClone(game);
 assert.ok(salvage.salvage(restored,hero,choice,{resourceSequence:sequence}).error);
 assert.deepEqual(restored,game);
});

test('EQ031 room DT09 converts one unequipped Pike into one stocked Steel Ingot', {timeout:20000}, async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-pike-dt09-')),players=[];
 let host;
 try{
  const port=await reservePort(),{game}=fixture(),hero='Seraphine',id='EQ031',material='LT039';
  game.inventory[hero]=[item('equipment',id)];game.equipmentDecks.Rare=['EQ048'];
  game.lootDeck=['LT031',material];
  const worn=structuredClone(game);worn.equipped[hero].Weapon=id;
  assert.match(salvage.availability(worn,hero).unavailable.find(option=>option.itemId===id).reason,/Unequip/);
  const saveFile=path.join(dir,`${room}.json`);
  await fs.writeFile(saveFile,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await startHost(dir,port);
  const owner=await connect(port,hero);players.push(owner);
  const peer=await connect(port,'Aldric');players.push(peer);
  const starting=await owner.state(),initial=starting.data.game,options=(await owner.available()).data;
  const sequence=options.resource.seq,token=options.downtime.preparation.token;
  const offer=salvage.options(initial,hero,{resourceSequence:sequence}).find(option=>option.itemId===id);
  assert.deepEqual([offer.source,offer.itemId,offer.materialId,offer.quantity],['inventory',id,material,1]);
  const claim={id:'salvage-unequipped-pike',type:'DT09',token,itemRef:offer.itemRef};
  assert.equal((await peer.command({...claim,hero})).type,'DOWNTIME_COMMAND_REJECTED');
  const result=await owner.command(claim);
  assert.equal(result.type,'DOWNTIME_COMMAND_ACK',result.data.reason);
  assert.deepEqual(result.data.result.receipt,{hero,activity:'DT09',details:{source:'inventory',itemId:id,materialId:material,quantity:1}});
  function assertSettled(saved){
   assert.deepEqual(saved.inventory[hero],[item('loot',material)]);
   assert.deepEqual(saved.equipmentDecks.Rare,['EQ048',id]);
   assert.deepEqual(saved.lootDeck,['LT031']);
   assert.deepEqual(saved.equipped,initial.equipped);
   assert.deepEqual(prep.state(saved),{token,receipts:[result.data.result.receipt]});
  }
  assertSettled((await peer.state()).data.game);
  assertSettled(JSON.parse(await fs.readFile(saveFile,'utf8')).state.game);
  assert.equal((await owner.command(claim)).data.duplicate,true);
  assert.equal((await owner.command({...claim,id:'salvage-same-pike-twice'})).type,'DOWNTIME_COMMAND_REJECTED');
  for(const player of players)player.socket.terminate();
  await stopHost(host);
  host=await startHost(dir,port);
  const restored=await connect(port,hero,owner.token);players.push(restored);
  assertSettled((await restored.state()).data.game);
 }finally{
  for(const player of players)player.socket.terminate();
  await stopHost(host);
  await fs.rm(dir,{recursive:true,force:true});
 }
});
