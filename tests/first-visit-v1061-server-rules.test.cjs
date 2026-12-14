'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),net=require('node:net'),{spawn}=require('node:child_process'),{once}=require('node:events'),WebSocket=require('ws');
function game(victory){return {partyHeroes:['Rowan','Aldric'],activeHero:'Rowan',phase:'Hero Phase',round:1,hp:14,actions:3,hero:{x:1,y:0},heroDeck:[],heroHand:[],heroDiscard:[],heroRuntimeStates:{Rowan:{hp:9,maxHp:9,actions:3,x:1,y:0,conditions:[],deck:[],hand:[],discard:[]}},heroKills3259:{Rowan:0,Aldric:0},inventory:{Rowan:[],Aldric:[]},equipped:{Rowan:{Weapon:'EQ045',Armor:'EQ082',Accessory:[]},Aldric:{Weapon:'EQ003',Armor:'EQ086',Shield:'EQ078',Accessory:[]}},partyQuestItems:[],lootDeck:[],lootDiscard:[],equipmentDecks:{Common:['EQ001']},gold:0,reputation:0,xp:{},levels:{},tiles:{'0,0':{id:'L000',name:'Stonebrook',edges:{E:true},enemies:[]},'1,0':{id:'L017',name:'Fallen Watchtower',edges:{W:true,E:true},visited:true,revealResolved:true,enemies:[{id:'E001',type:'Raider',name:'Goblin Raider',hp:1,maxHp:4,armor:0,conditions:[]}]}},pool:[{id:'L006',name:'Goblin Lookout',edges:{W:true},enemies:[],visited:false,searchCount:0,searchLimit:1,reveal:'Abandoned Supplies — Gain 10 Gold.'}],searchDeck:[],encDeck:[],encDiscard:[],campaign:{currentQuest:'Q003',activeEvent:'WE001',instanceId32537:'ISOLATED-LOCATION-33627',day:1,questStatus:{Q003:victory?'Completed':'Available'},q003:{watchtowerRevealed:true,spawned:true,beaconLit:!!victory,resolved:!!victory},afterQuestExplore32920:victory?{active:true,quest:'Q003'}:null,history:[],downtime:false}}}
async function port(){return new Promise((resolve,reject)=>{const s=net.createServer();s.on('error',reject);s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>resolve(p))})})}
async function start(dir,p,preload){const proc=spawn(process.execPath,[...(preload?['--require',preload]:[]),'server.js'],{cwd:path.resolve(__dirname,'..'),env:{...process.env,PORT:String(p),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});let out='';for(const s of [proc.stdout,proc.stderr])s.on('data',d=>{out=(out+d).slice(-6000)});for(let n=0;n<150;n++){if(proc.exitCode!==null)throw Error(out);try{if((await fetch(`http://127.0.0.1:${p}/health`)).ok)return proc}catch(_){}await new Promise(r=>setTimeout(r,40))}proc.kill();throw Error(out||'Isolated server did not start')}
async function stop(proc){if(proc&&proc.exitCode===null){const done=once(proc,'exit');proc.kill('SIGTERM');await done}}
async function client(p,room,hero){const ws=new WebSocket(`ws://127.0.0.1:${p}/ws`),messages=[];ws.on('message',raw=>messages.push(JSON.parse(String(raw))));await once(ws,'open');return {ws,messages,send(type,data){const at=messages.length;ws.send(JSON.stringify({type,room,from:hero,data}));return at},async wait(at,predicate){for(let n=0;n<250;n++){const found=messages.slice(at).find(predicate);if(found)return found;await new Promise(r=>setTimeout(r,10))}throw Error('Missing reply; got '+messages.slice(at).map(m=>m.type).join(','))},async rpc(type,op,extra={}){const id=extra.id||`${type}-${op}-${Date.now()}-${Math.random()}`,at=this.send(type,{id,op,hero,round:1,...extra});return this.wait(at,m=>m.data?.id===id&&/_(ACK|REJECTED)$/.test(m.type))},async canonical(){const at=this.send('REQUEST_STATE',{});return this.wait(at,m=>m.type==='ROOM_STATE')},close(){ws.close()}}}

const cacheCombat={id:'EN001',name:'Goblin Roadblock',type:'Combat',a:'1 E001',b:'2 E001',c:'2 E001 + 1 E003',d:'1 E006 + 2 E001',fixedSeverity:1};
const cacheDraw={source:'First Visit',origin:{x:1,y:0,firstVisitTileKey:'1,0'}};
const cacheSpawn=(id,hp=2)=>({tileKey:'1,0',clientSpawnId:id,enemy:{workbookId:'E001',type:'E001',name:'Goblin Raider',hp,max:6,conditions:[]}});
const loot=(id,qty)=>({key:`loot:${id}`,kind:'loot',id,qty});

async function cacheRoom(t,id,encounters,stock,carried=[],equipmentDecks,configure,{battlefieldRoll,encounterRoll}={}){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-first-visit-cache-room-')),p=await port(),room='FIRST-VISIT-CACHE',file=path.join(dir,room+'.json'),clients=[];
 let proc;
 t.after(async()=>{for(const socket of clients)socket.close();await stop(proc);fs.rmSync(dir,{recursive:true,force:true})});
 const g=game(false);
 g.hero={x:0,y:0};Object.assign(g.heroRuntimeStates.Rowan,{x:0,y:0});
 const tiles={L005:{name:'Ancient Ruins',terrain:'Ruins',encounterLevel:1},
  L009:{name:'Rocky Pass',terrain:'Hills',type:'Pass',traits:['Outdoor','Rocky'],encounterLevel:2,searchCount:1,searchLimit:1},
  L010:{name:'Goblin Encampment',terrain:'Forest',type:'Camp',traits:['Outdoor','Goblin Camp'],encounterLevel:3},
  L011:{name:'Forgotten Shrine',terrain:'Ruins',type:'Sacred Ruins',traits:['Outdoor','Sacred Site'],encounterLevel:1},
  L014:{name:'Overgrown Cemetery',terrain:'Graveyard',type:'Cemetery',traits:['Outdoor','Cemetery'],encounterLevel:2,searchCount:1,searchLimit:1},
  L018:{name:'Abandoned Mine',terrain:'Mine',encounterLevel:3},
  L024:{name:'Ritual Circle',terrain:'Ruins',type:'Ritual Site',traits:['Outdoor','Arcane','Corrupted'],encounterLevel:4},
  L033:{name:'Lava Vent',terrain:'Cave',type:'Volcanic Cavern',traits:['Underground','Volcanic'],encounterLevel:4},
  L035:{name:'Forgotten Forge',terrain:'Forge',type:'Ancient Forge',traits:['Underground','Ancient Forge'],encounterLevel:3},
  L039:{name:'Old Battlefield',terrain:'Plains',type:'Battlefield',traits:['Outdoor','Battlefield'],encounterLevel:2,searchCount:0,searchLimit:1},
  L045:{name:'Ancient Oak',terrain:'Forest',type:'Natural Landmark',traits:['Outdoor','Ancient Tree'],encounterLevel:1},
  L046:{name:'Fey Crossing',terrain:'Enchanted Forest',type:'Magical Landmark',traits:['Outdoor','Fey'],encounterLevel:2}};
 g.tiles['1,0']={id,...tiles[id],edges:{W:true},enc:true,visited:false,revealResolved:true,enemies:[]};
 if(equipmentDecks)g.equipmentDecks=equipmentDecks;
 g.encDeck=encounters;g.lootDeck=stock;g.inventory.Rowan=carried;
 configure?.(g);
 fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
 const preload=(battlefieldRoll||encounterRoll)&&path.join(dir,'first-visit-roll.cjs');
 if(preload)fs.writeFileSync(preload,`
const crypto=require('node:crypto'), original=crypto.randomInt;
crypto.randomInt=(...args)=>{
 const stack=new Error().stack;
 if(${!!battlefieldRoll}&&args[0]===0&&args[1]===6&&stack.includes('at battlefieldReward ('))return ${battlefieldRoll-1};
 if(${!!encounterRoll}&&args[0]===1&&args[1]===7&&stack.includes('at drawEncounter3305 ('))return ${encounterRoll??0};
 return original(...args);
};
 `);
 const launch=async()=>{proc=await start(dir,p,preload)};
 const join=async(hero,token)=>{const socket=await client(p,room,hero);clients.push(socket);await socket.wait(socket.send('JOIN',token?{rejoinToken3321:token}:{}),m=>m.type==='ROOM_STATE');await socket.wait(0,m=>m.type==='REJOIN_CREDENTIAL');return socket};
 await launch();
 const rowan=await join('Rowan'),aldric=await join('Aldric');
 assert.equal((await rowan.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const enter=async()=>{
  assert.equal((await rowan.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1})).type,'TURN_COMMAND_ACK');
  assert.equal((await rowan.rpc('HERO_COMMAND',null,{changes:[{hero:'Rowan',to:{x:1,y:0}}]})).type,'HERO_COMMAND_ACK');
  const reply=await rowan.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',cacheDraw);
  assert.equal(reply.type,'EXPLORATION_COMMAND_ACK',reply.data.reason);
  return reply.data.result.pending;
 };
 return {rowan,aldric,file,enter,join,read:()=>JSON.parse(fs.readFileSync(file,'utf8')).state,
  async restart(adaptSaved){
   for(const socket of clients)socket.close();await stop(proc);
   if(adaptSaved){const saved=JSON.parse(fs.readFileSync(file,'utf8'));adaptSaved(saved.state);fs.writeFileSync(file,JSON.stringify(saved))}
   await launch();
  }};
}

test('EQ026 Protector’s Oath ends when the wielder takes the actual hosted Cut Dead Weight Exhausted status',{timeout:20000},async t=>{
 const W=require('../public/enemy-world-v1074.js'),F=require('../public/first-visit-rules-v1061.js');
 const r=await cacheRoom(t,'L228',[],[],[],{Epic:[]},game=>{
  Object.assign(game.campaign,{currentQuest:'Q071',activeEvent:'WE024',questStatus:{Q071:'Available'}});
  Object.assign(game.tiles['1,0'],{id:'L228',name:'Fallen Sun Road',terrain:'Ruins',enc:false,revealed:true});
  game.hero.x=1;game.equipped.Rowan.Weapon='EQ026';
  Object.assign(game.heroRuntimeStates.Rowan,{conditions:['Slowed'],hand:[
   {id:'H005-001',name:'Quick Shot',category:'Attack',cost:1,speed:'Action',uid:'cut-dead-weight-copy'},
  ]});
 });
 const initial=(await r.aldric.canonical()).data.game;
 const baseArmor=W.normalHero(initial,'Aldric').armor;
 assert.equal(W.protectorsOathArmor1061(initial,'Aldric'),0);
 assert.equal((await r.rowan.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1})).type,'TURN_COMMAND_ACK');
 const move=await r.rowan.rpc('HERO_COMMAND',null,{changes:[{hero:'Rowan',to:{x:1,y:0}}]});
 assert.equal(move.type,'HERO_COMMAND_ACK',move.data.reason);
 const visit=await r.rowan.rpc('EXPLORATION_COMMAND','FIRST_VISIT',{tileKey:'1,0'});
 assert.equal(visit.type,'EXPLORATION_COMMAND_ACK',visit.data.reason);
 const arrival=(await r.aldric.canonical()).data.game;
 assert.equal(W.normalHero(arrival,'Aldric').armor,baseArmor+1);
 const offer=F.offers(arrival,'Rowan',{turnHero:'Rowan'}).find(row=>row.id==='L228');
 assert.equal(offer?.title,'Cut Dead Weight');
 const args={feature:'L228',action:'choose',option:0,target:'Rowan'};
 const first=await r.rowan.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',args);
 assert.equal(first.type,'MECHANICS_COMMAND_ACK',first.data.reason);
 assert.equal(first.data.result.pending.kind,'x');
 const pick={id:'EQ026-CUT-DEAD-WEIGHT',feature:'L228',action:'pick',indices:[0]};
 const paid=await r.rowan.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',pick);
 assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
 assert.equal(paid.data.result.resolved,true);
 const after=(await r.aldric.canonical()).data.game,rowan=after.heroRuntimeStates.Rowan;
 assert.equal(W.S.has(rowan,'Exhausted'),true);
 assert.equal(W.S.has(rowan,'Slowed'),false);
 assert.equal(rowan.hand.length,0);
 assert.equal(rowan.discard[0].uid,'cut-dead-weight-copy');
 assert.equal(W.normalHero(after,'Aldric').armor,baseArmor);
 await r.restart();
 const saved=(await (await r.join('Aldric')).canonical()).data.game;
 assert.equal(W.S.has(saved.heroRuntimeStates.Rowan,'Exhausted'),true);
 assert.equal(W.normalHero(saved,'Aldric').armor,baseArmor);
});

test('LT095 Q011 verified High Shaman attack rolls back a failed save and awards the shared Core once',{timeout:20000},async t=>{
 const W=require('../public/enemy-world-v1074.js'),itemId='LT095',deck=[itemId,'LT100'];
 const r=await cacheRoom(t,'L021',[],deck,[],null,g=>{
  Object.assign(g.campaign,{currentQuest:'Q011',activeEvent:'WE004',questStatus:{Q011:'Available'}});
  Object.assign(g.tiles['1,0'],{id:'L021',name:'Goblin Throne Room',enc:false,revealed:true,
   enemies:[{workbookId:'E019',name:'Goblin High Shaman',hp:1,max:12,armor:1,conditions:[]},
    {workbookId:'E001',name:'Goblin Raider',hp:6,max:6,armor:1,conditions:[]}]});
  Object.assign(g.heroRuntimeStates.Rowan,{x:1,y:0});
 });
 const {rowan,aldric}=r,initial=(await rowan.canonical()).data.game;
 const target=initial.tiles['1,0'].enemies.find(en=>en.workbookId==='E019'),enemyId=target.roomEnemyId3301;
 const id='Q011-SHAMAN-CORE';
 const changes=[{enemyId,hpDelta:-1,remove:true}];
 const command=owner=>owner.rpc('COMBAT_COMMAND',null,{id,changes});
 assert.equal((await rowan.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true})).type,'TURN_COMMAND_ACK');
 assert.match((await command(rowan)).data.reason,/current rules receipt/);
 const attack={eventId:id,attackerId:'Rowan',attackerKind:'hero',isAttack:true,ranged:false,melee:true,damageType:'Physical'};
 const event={enemyId,incoming:1,attack,beforeState:structuredClone(target.enemyState1074||{}),afterDamage:1};
 const defeat=owner=>owner.rpc('COMBAT_COMMAND',null,{id,changes,enemyEvents1074:[event],sourceHash1074:W.C.source.sha256});
 assert.equal((await defeat(aldric)).type,'COMBAT_COMMAND_REJECTED');
 const blocker=r.file+'.tmp';fs.mkdirSync(blocker);
 try{
  assert.match((await defeat(rowan)).data.reason,/High Shaman Attack could not be saved/);
  const live=(await aldric.canonical()).data.game;
  assert.deepEqual(live.lootDeck,deck);
  assert.deepEqual(live.inventory.Rowan,[]);
  assert.equal(live.tiles['1,0'].enemies.find(en=>en.roomEnemyId3301===enemyId).hp,1);
  assert.equal(live.heroRuntimeStates.Rowan.actions,2);
 }finally{fs.rmdirSync(blocker)}
 const committed=await defeat(rowan);
 assert.equal(committed.type,'COMBAT_COMMAND_ACK',committed.data.reason);
 const checkpoint={itemId,hero:'Rowan',enemyId},read=game=>{
  assert.deepEqual(game.q011ShamanCore1061,checkpoint);
  assert.deepEqual(game.lootDeck,['LT100']);
  assert.deepEqual(game.inventory.Rowan,[loot(itemId,1)]);
  assert.deepEqual(game.inventory.Aldric,[]);
  assert.equal(game.heroRuntimeStates.Rowan.actions,2);
  assert.equal(game.tiles['1,0'].enemies.some(en=>en.roomEnemyId3301===enemyId),false);
  assert.equal(game.campaign.questStatus.Q011,'Available');
 };
 await aldric.wait(0,m=>m.type==='RESOURCE_STATE'&&m.data.reason==='q011-shaman-core');
 read((await aldric.canonical()).data.game);
 assert.equal((await defeat(rowan)).data.duplicate,true);
 const token=await rowan.wait(0,m=>m.type==='REJOIN_CREDENTIAL');
 await r.restart();
 const rejoined=await r.join('Rowan',token.data.token);
 read((await rejoined.canonical()).data.game);
 assert.equal((await defeat(rejoined)).data.duplicate,true);
 read(r.read().game);
});

test('Loot the Camp grants two matched physical Loot cards and 50 Gold once after its actual room combat clears',{timeout:20000},async t=>{
 const sealed={id:'LT073',qty:1,sealed:true};
 const stock=['LT073','LT044','LT119','LT100',sealed];
 const room=await cacheRoom(t,'L010',[cacheCombat],stock,[],null,game=>{
  Object.assign(game.campaign,{currentQuest:'Q004',activeEvent:'WE002',questStatus:{Q004:'Available'}});
 });
 const pending=await room.enter();
 const encounterSerial33621=pending.encounterSerial33621;
 const started=await room.rowan.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621,spawnedEnemies:[cacheSpawn('camp-raider')]});
 assert.equal(started.type,'EXPLORATION_COMMAND_ACK',started.data.reason);
 const receipt=started.data.result.firstVisitCache1061;
 assert.equal(receipt.stage,'waiting');
 assert.equal(room.read().game.gold,0);
 assert.deepEqual(room.read().game.lootDeck,stock);
 const action=await room.rowan.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true});
 assert.equal(action.type,'TURN_COMMAND_ACK',action.data.reason);
 const defeat={id:'END-CAMP-COMBAT',changes:[{enemyId:receipt.enemyIds[0],hpDelta:-2,remove:true}]};
 const peerStart=room.aldric.messages.length;
 const lethal=await room.rowan.rpc('COMBAT_COMMAND',null,defeat);
 assert.equal(lethal.type,'COMBAT_COMMAND_ACK',lethal.data.reason);
 const after=room.read().game;
 const resolved=after.firstVisitCaches1061.entries.L010;
 assert.equal(resolved.stage,'resolved');
 assert.equal(resolved.reward.name,'Loot the Camp');
 assert.equal(resolved.reward.gold,50);
 assert.deepEqual([...resolved.reward.itemIds].sort(),['LT044','LT073']);
 assert.deepEqual(after.inventory.Rowan.map(item=>item.id).sort(),['LT044','LT073']);
 assert.deepEqual(after.inventory.Aldric,[]);
 assert.deepEqual(after.lootDeck,['LT119','LT100',sealed]);
 assert.equal(after.gold,65);
 const payouts=after.goldLedger1067.entries.filter(entry=>entry.source==='First Visit reward');
 assert.equal(payouts.length,1);
 assert.equal(payouts[0].cardId,'L010');
 await room.aldric.wait(peerStart,packet=>packet.type==='RESOURCE_STATE'&&packet.data.resources.inventory.Rowan.some(item=>item.id==='LT073'));

 await room.rowan.rpc('COMBAT_COMMAND',null,defeat);
 await room.restart();
 const peer=await room.join('Aldric'),reloaded=(await peer.canonical()).data.game;
 for(const field of ['inventory','lootDeck','gold','goldLedger1067','firstVisitCaches1061'])assert.deepEqual(reloaded[field],after[field],field);
});

for(const eligible of [true,false])test(`L009 Rocky Pass First Visit ${eligible?'reserves one physical free Search after combat':'pays 10 Gold when the physical Search deck has no eligible card'}`,{timeout:25000},async t=>{
 const Rules=require('../public/first-visit-rules-v1061.js');
 const road=require('../public/encounter-deck-rules-33624.js').catalog({}).find(card=>card.id==='EN030');
 const alcove={id:'SD018',uid:'L009-CAVE-ONLY',name:'Hidden Alcove',elig:['Cave','Ruins','Crypt'],text:'Draw 1 Loot card.'};
 const coin={id:'SD002',uid:'L009-EXACT-COIN-PURSE',name:'Forgotten Coin Purse',elig:['Any'],text:'Gain 15 Gold.'};
 const r=await cacheRoom(t,'L009',[eligible?cacheCombat:{...road,fixedSeverity:1}],[],[],null,g=>{
  g.searchDeck=eligible?[alcove,coin]:[alcove];
 });
 const afterEntry=await r.enter(),serial=afterEntry.encounterSerial33621;
 const args={id:'L009-FREE-SEARCH',feature:'L009',action:'loose-stones-search',option:'search',encounterSerial33621:serial};
 const earn=(client,extra={})=>client.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',{...args,...extra});
 const explore=(client,op,extra={})=>client.rpc('EXPLORATION_COMMAND',op,extra);
 const rewardState=()=>r.read().game.firstVisitCaches1061.entries.L009;
 assert.equal((await earn(r.rowan)).type,'MECHANICS_COMMAND_REJECTED');
 const encounter=await explore(r.rowan,'ENCOUNTER_RESOLVE',{encounterSerial33621:serial,
  ...(eligible?{spawnedEnemies:[cacheSpawn('rocky-pass-linked-raider')]}:{})});
 assert.equal(encounter.type,'EXPLORATION_COMMAND_ACK',encounter.data.reason);
 if(eligible){
  assert.equal(rewardState().stage,'waiting');
  assert.equal((await earn(r.rowan)).type,'MECHANICS_COMMAND_REJECTED');
  const target=rewardState().enemyIds[0];
  assert.equal((await r.rowan.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1})).type,'TURN_COMMAND_ACK');
  assert.equal((await r.rowan.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true})).type,'TURN_COMMAND_ACK');
  const defeated=await r.rowan.rpc('COMBAT_COMMAND',null,{id:'L009-LINKED-COMBAT',changes:[{enemyId:target,hpDelta:-2,remove:true}]});
  assert.equal(defeated.type,'COMBAT_COMMAND_ACK',defeated.data.reason);
 }
 assert.equal(rewardState().stage,'ready');
 if(eligible){
  assert.equal(r.read().game.heroRuntimeStates.Rowan.actions,0);
  assert.equal(r.read().game.roomAuthority3300.turnHero,'Rowan');
 }
 const encounterGold=eligible?15:0;
 assert.equal(r.read().game.gold,encounterGold);
 assert.equal((await earn(r.aldric,{hero:'Rowan'})).type,'MECHANICS_COMMAND_REJECTED');
 const direct=await explore(r.rowan,'SEARCH_DRAW',{source:Rules.rockyPassSearchSource,free:true,consumeSearch:false,tileKey:'1,0',eligibleCardIds:['SD002']});
 assert.equal(direct.type,'EXPLORATION_COMMAND_REJECTED');
 fs.mkdirSync(r.file+'.tmp');
 try{assert.match((await earn(r.rowan)).data.reason,/could not be saved/);}
 finally{fs.rmdirSync(r.file+'.tmp');}
 assert.equal(rewardState().stage,'ready');
 await r.restart();
 const owner=await r.join('Rowan'),peer=await r.join('Aldric'),before=(await peer.canonical()).data.game;
 const result=await earn(owner);
 assert.equal(result.type,'MECHANICS_COMMAND_ACK',result.data.reason);
 const settled=(await peer.canonical()).data.game;
 assert.equal(rewardState().stage,'resolved');
 assert.equal(settled.heroRuntimeStates.Rowan.actions,before.heroRuntimeStates.Rowan.actions);
 assert.equal(settled.tiles['1,0'].searchCount,1);
 if(eligible){
  assert.deepEqual(result.data.result.pending.card,coin);
  assert.deepEqual(result.data.result.pending.skipped,[alcove]);
  assert.equal(result.data.result.pending.free,true);
  assert.equal(result.data.result.pending.consumeSearch,false);
  assert.equal(settled.gold,encounterGold);
  assert.equal((await explore(owner,'SEARCH_CANCEL')).type,'EXPLORATION_COMMAND_REJECTED');
 }else{
  assert.equal(result.data.result.pending,undefined);
  assert.deepEqual(settled.searchDeck,[alcove]);
  assert.equal(settled.gold,10);
  assert.equal(settled.goldLedger1067.entries.filter(entry=>entry.cardId==='L009'&&entry.source==='First Visit reward').length,1);
 }
 await r.restart();
 const returned=await r.join('Rowan');
 const resumed=(await returned.canonical()).data;
 assert.equal((await earn(returned)).data.duplicate,true);
 assert.equal((await earn(returned,{id:'L009-SECOND-REWARD'})).type,'MECHANICS_COMMAND_REJECTED');
 if(eligible){
  assert.equal(resumed.explorationAuthority3305.pendingByHero.Rowan.card.uid,coin.uid);
  const search=await explore(returned,'SEARCH_RESOLVE',{});
  assert.equal(search.type,'EXPLORATION_COMMAND_ACK',search.data.reason);
  const game=r.read().game;
  assert.equal(game.heroRuntimeStates.Rowan.actions,before.heroRuntimeStates.Rowan.actions);
  assert.equal(game.gold,encounterGold+15);
  assert.equal(game.tiles['1,0'].searchCount,1);
  assert.deepEqual(game.searchDeck,[alcove]);
  assert.equal(game.partySearchDiscard1058.filter(card=>card.uid===coin.uid).length,1);
 }else assert.equal(resumed.game.gold,10);
});

for(const option of ['coin','search'])test(`Weathered Headstone ${option} waits for Disturbed Graves and the actual returned First Visit`,{timeout:20000},async t=>{
 const world=require('../public/enemy-world-v1074.js');
 const guard=option==='coin',coat={name:'Hidden',sourceId:'EQ084'},otherHidden={name:'Hidden',sourceId:'independent-source'};
 const road=require('../public/encounter-deck-rules-33624.js').catalog({}).find(card=>card.id==='EN030');
 const search={id:'SD002',name:'Forgotten Coin Purse',elig:['Any'],text:'Gain 15 Gold.'};
 const r=await cacheRoom(t,'L014',[{...road,fixedSeverity:1}],['LT099','LT114'],[],null,g=>{
  g.searchDeck=[search];
  g.equipped.Rowan.Armor=guard?'EQ138':'EQ084';
  if(!guard)g.heroRuntimeStates.Rowan.conditions=[coat,otherHidden];
 });
 const tile=()=>r.read().game.tiles['1,0'];
 const enter=async(client,dest)=>{
  assert.equal((await client.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1})).type,'TURN_COMMAND_ACK');
  const move=await client.rpc('HERO_COMMAND',null,{changes:[{hero:client===r.rowan?'Rowan':'Aldric',to:{x:dest,y:0}}]});
  assert.equal(move.type,'HERO_COMMAND_ACK',move.data.reason);
 };
 assert.equal((await r.rowan.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1})).type,'TURN_COMMAND_ACK');
 const beforeMove=(await r.aldric.canonical()).data.game,entry={id:'ordinary-paid-cemetery-entry',
  changes:[{hero:'Rowan',to:{x:1,y:0}}]};
 const guardField=world.closeGuardField;
 const assertBeforeArrival=game=>{
  assert.equal(game.heroRuntimeStates.Rowan.x,0);
  assert.equal(game.heroRuntimeStates.Rowan.actions,beforeMove.heroRuntimeStates.Rowan.actions);
  assert.deepEqual(game.heroRuntimeStates.Rowan.conditions,beforeMove.heroRuntimeStates.Rowan.conditions);
  assert.deepEqual(game.tiles['1,0'].enemies,[]);
  assert.equal(game.firstVisit1061?.headstoneGraves,undefined);
  assert.equal(game[guardField],undefined);
 };
 fs.mkdirSync(r.file+'.tmp');
 try{
  const rejected=await r.rowan.rpc('HERO_COMMAND',null,entry);
  assert.equal(rejected.type,'HERO_COMMAND_REJECTED');
  assert.match(rejected.data.reason,/Disturbed Graves entry could not be saved/);
  assertBeforeArrival((await r.aldric.canonical()).data.game);
  assertBeforeArrival(r.read().game);
 }finally{fs.rmdirSync(r.file+'.tmp');}
 const atPeer=r.aldric.messages.length;
 const entered=await r.rowan.rpc('HERO_COMMAND',null,entry);
 assert.equal(entered.type,'HERO_COMMAND_ACK',entered.data.reason);
 const committed=r.read().game;
 assert.equal(tile().visited,false);
 assert.equal(tile().enemies.length,1);
 const bat=tile().enemies[0];
 assert.equal(world.enemyId(bat),'E026');assert.equal(bat.hp,5);
 assert.equal(world.closeGuardArmor(committed,'Rowan',bat),Number(guard));
 assert.deepEqual(committed.heroRuntimeStates.Rowan.conditions,guard?[]:[otherHidden]);
 assert.deepEqual(committed.firstVisit1061.headstoneGraves,{tileKey:'1,0',hero:'Rowan',reentryRequired:true});
 assert.equal(committed.heroRuntimeStates.Rowan.actions,beforeMove.heroRuntimeStates.Rowan.actions);
 const published=await r.aldric.wait(atPeer,packet=>packet.type==='STATE'&&packet.data.game.firstVisit1061?.headstoneGraves?.reentryRequired);
 assert.deepEqual(published.data.game[guardField],committed[guardField]);
 assert.deepEqual(published.data.game.heroRuntimeStates.Rowan.conditions,committed.heroRuntimeStates.Rowan.conditions);
 assert.equal((await r.rowan.rpc('HERO_COMMAND',null,entry)).data.duplicate,true);
 const blocked=await r.rowan.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',cacheDraw);
 assert.equal(blocked.type,'EXPLORATION_COMMAND_REJECTED');
 assert.equal(r.read().game.encDeck.length,1);
 assert.equal((await r.rowan.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true})).type,'TURN_COMMAND_ACK');
 const lethal=await r.rowan.rpc('COMBAT_COMMAND',null,{changes:[{enemyId:bat.roomEnemyId3301,hpDelta:-Number(bat.hp),remove:true}]});
 assert.equal(lethal.type,'COMBAT_COMMAND_ACK',lethal.data.reason);
 const noEntry=await r.rowan.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',cacheDraw);
 assert.equal(noEntry.type,'EXPLORATION_COMMAND_REJECTED');
 assert.match(noEntry.data.reason,/enter the cleared Cemetery again/);
 await r.rowan.rpc('TURN_COMMAND','PASS');
 assert.equal((await r.aldric.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 await enter(r.aldric,1);
 const draw=await r.aldric.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',cacheDraw);
 assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
 const p=draw.data.result.pending;
 assert.equal(p.card.id,'EN030');
 assert.equal(tile().enemies.length,0);
 const args={feature:'L014',action:'headstone',option,encounterSerial33621:p.encounterSerial33621};
 assert.equal((await r.aldric.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',args)).type,'MECHANICS_COMMAND_REJECTED');
 const completed=await r.aldric.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621:p.encounterSerial33621});
 assert.equal(completed.type,'EXPLORATION_COMMAND_ACK',completed.data.reason);
 assert.equal(r.read().game.firstVisitCaches1061.entries.L014.stage,'ready');
 assert.equal((await r.rowan.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',args)).type,'MECHANICS_COMMAND_REJECTED');
 const before=r.read().game,chosen=await r.aldric.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',args);
 assert.equal(chosen.type,'MECHANICS_COMMAND_ACK',chosen.data.reason);
 assert.equal(r.read().game.actions,before.actions);
 assert.equal(tile().searchCount,1);
 if(option==='coin'){
  assert.deepEqual(r.read().game.lootDeck,['LT114']);
  assert.deepEqual(r.read().game.inventory.Aldric,[loot('LT099',1)]);
  assert.equal(r.read().game.gold,before.gold);
 }else{
  const prompt=chosen.data.result.pending;
  assert.equal(prompt.card.id,'SD002');
  assert.equal(prompt.free,true);
  assert.equal(prompt.consumeSearch,false);
  assert.deepEqual(r.read().explorationAuthority3305.pendingByHero.Aldric,prompt);
  await r.restart();
  const rejoined=await r.join('Aldric');
  assert.equal((await rejoined.rpc('EXPLORATION_COMMAND','SEARCH_CANCEL')).type,'EXPLORATION_COMMAND_REJECTED');
  const done=await rejoined.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE');
  assert.equal(done.type,'EXPLORATION_COMMAND_ACK',done.data.reason);
  assert.equal(r.read().game.gold,before.gold+15);
  assert.deepEqual(r.read().game.lootDeck,['LT099','LT114']);
 }
 assert.equal(tile().searchCount,1);
 assert.equal(r.read().game.firstVisitCaches1061.entries.L014.stage,'resolved');
 await r.restart();
 const after=await r.join('Aldric');
 assert.equal((await after.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',args)).type,'MECHANICS_COMMAND_REJECTED');
 assert.equal(r.read().game.firstVisitCaches1061.entries.L014.stage,'resolved');
});

test('Forgotten Smith’s Workshop rewards its initiating Hero only after the connected fight and settles once across reconnect', {timeout:20000},async t=>{
 const stock=['LT044',{id:'LT100',qty:2}],r=await cacheRoom(t,'L035',[cacheCombat],stock);
 const pending=await r.enter(),serial=pending.encounterSerial33621;
 const choose={id:'FORGOTTEN-SMITH-STEEL',feature:'L035',action:'workshop',option:'steel',encounterSerial33621:serial};
 const current=()=>r.read().game.firstVisitCaches1061.entries.L035;
 const started=await r.rowan.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621:serial,spawnedEnemies:[cacheSpawn('forge-raider')]});
 assert.equal(started.type,'EXPLORATION_COMMAND_ACK',started.data.reason);
 assert.equal(started.data.result.firstVisitCache1061.stage,'waiting');
 assert.equal((await r.rowan.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',choose)).type,'MECHANICS_COMMAND_REJECTED');
 assert.deepEqual(r.read().game.lootDeck,stock);
 assert.equal((await r.rowan.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true})).type,'TURN_COMMAND_ACK');
 const enemyId=current().enemyIds[0];
 const lethal=await r.rowan.rpc('COMBAT_COMMAND',null,{changes:[{enemyId,hpDelta:-2,remove:true}]});
 assert.equal(lethal.type,'COMBAT_COMMAND_ACK',lethal.data.reason);
 assert.equal(lethal.data.firstVisitCaches1061[0].stage,'ready');
 assert.deepEqual(r.read().game.encDiscard.map(card=>card.id),['EN001']);
 assert.deepEqual(r.read().game.lootDeck,stock);
 assert.equal((await r.rowan.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1})).type,'TURN_COMMAND_ACK');
 const passed=await r.rowan.rpc('TURN_COMMAND','PASS');
 assert.equal(passed.type,'TURN_COMMAND_ACK',passed.data.reason);
 assert.equal(passed.data.turn.turnHero,null);
 await r.restart();
 const rowan=await r.join('Rowan'),aldric=await r.join('Aldric');
 assert.equal(current().stage,'ready');
 assert.equal((await aldric.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',choose)).type,'MECHANICS_COMMAND_REJECTED');
 assert.equal((await rowan.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',{...choose,encounterSerial33621:0})).type,'MECHANICS_COMMAND_REJECTED');
 fs.mkdirSync(r.file+'.tmp');
 const failed=await rowan.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',choose);
 assert.match(failed.data.reason,/Workshop reward could not be saved/);
 assert.equal(current().stage,'ready');
 assert.deepEqual(r.read().game.lootDeck,stock);
 fs.rmdirSync(r.file+'.tmp');
 const at=aldric.messages.length;
 assert.equal(r.read().game.heroRuntimeStates.Rowan.actions,0);
 const accepted=await rowan.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',choose);
 assert.equal(accepted.type,'MECHANICS_COMMAND_ACK',accepted.data.reason);
 assert.deepEqual(accepted.data.result.reward,{name:'Forgotten Smith’s Workshop',choice:'steel',itemIds:['LT100']});
 await aldric.wait(at,m=>m.type==='RESOURCE_STATE'&&m.data.resources.inventory.Rowan.some(item=>item.id==='LT100'));
 assert.equal(r.read().game.heroRuntimeStates.Rowan.actions,0);
 assert.deepEqual(r.read().game.inventory.Rowan,[loot('LT100',1)]);
 assert.deepEqual(r.read().game.lootDeck,['LT044',{id:'LT100',qty:1}]);
 assert.equal(current().stage,'resolved');
 const state=await aldric.canonical(),stale=structuredClone(state.data);
 delete stale.game.firstVisitCaches1061;
 stale.game.lootDeck=stock;
 stale.game.inventory.Rowan=[];
 await aldric.wait(aldric.send('GAME_PATCH_3322',{baseRevision:state.revision,state:stale}),m=>m.type==='STATE');
 assert.equal(current().stage,'resolved');
 assert.deepEqual(r.read().game.inventory.Rowan,[loot('LT100',1)]);
 assert.deepEqual(r.read().game.lootDeck,['LT044',{id:'LT100',qty:1}]);
 await r.restart();
 const rejoined=await r.join('Rowan');
 assert.equal((await rejoined.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',choose)).data.duplicate,true);
 const other=await rejoined.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',{...choose,id:'SECOND-FORGE-CHOICE',option:'equipment'});
 assert.equal(other.type,'MECHANICS_COMMAND_REJECTED');
 assert.deepEqual(r.read().game.inventory.Rowan,[loot('LT100',1)]);
});

test('Forgotten Smith’s Workshop leaves an unavailable two-Loot draw unclaimed and can draw ordinary Rare Equipment', {timeout:15000},async t=>{
 const encounter={id:'EN020',name:'Travelers’ Rest',type:'Story',a:'Heal 1 Health',fixedSeverity:1};
 const stock=['LT006','LT044',{id:'LT100',qty:1,sealed:true}];
 const decks={Common:[],Rare:['EQ024'],'Legendary Artifact':['EQ001']};
 const r=await cacheRoom(t,'L035',[encounter],stock,[],decks);
 const pending=await r.enter(),encounterSerial33621=pending.encounterSerial33621;
 const settled=await r.rowan.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621});
 assert.equal(settled.type,'EXPLORATION_COMMAND_ACK',settled.data.reason);
 assert.equal(settled.data.result.firstVisitCache1061.stage,'ready');
 const choice={feature:'L035',action:'workshop',encounterSerial33621};
 for(const option of ['loot','steel']){
  const refused=await r.rowan.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',{...choice,option});
  assert.equal(refused.type,'MECHANICS_COMMAND_REJECTED');
 }
 assert.deepEqual(r.read().game.inventory.Rowan,[]);
 assert.deepEqual(r.read().game.lootDeck,stock);
 assert.equal(r.read().game.firstVisitCaches1061.entries.L035.stage,'ready');
 const accepted=await r.rowan.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',{...choice,option:'equipment'});
 assert.equal(accepted.type,'MECHANICS_COMMAND_ACK',accepted.data.reason);
 assert.deepEqual(accepted.data.result.reward.itemIds,['EQ024']);
 assert.deepEqual(r.read().game.equipmentDecks,{...decks,Rare:[]});
 assert.deepEqual(r.read().game.inventory.Rowan,[{key:'equipment:EQ024',kind:'equipment',id:'EQ024',qty:1}]);
});

test('Forgotten Smith’s Workshop draws two exact matching physical Loot cards and keeps Quest and unrelated supply',async()=>{
 const rules=require('../public/first-visit-rules-v1061.js'),g=game(false),hero='Rowan';
 const tile=g.tiles['1,0']={id:'L035',name:'Forgotten Forge',terrain:'Forge',type:'Ancient Forge',traits:['Ancient Forge'],enemies:[]};
 const stock=[{id:'LT006',qty:2},'LT044','LT135',{id:'LT100',qty:1,sealed:true}];
 g.inventory[hero]=[loot('LT006',1)];g.lootDeck=structuredClone(stock);
 g.heroRuntimeStates[hero].x=0;
 assert.deepEqual(rules.workshopOptions(g,tile,hero),[]);
 g.heroRuntimeStates[hero].x=1;
 tile.enemies.push({hp:1});
 assert.match(rules.workshopReward(g,tile,hero,'loot').error,/cleared Forgotten Forge/);
 tile.enemies=[];
 g.campaign.downtime=true;
 assert.deepEqual(rules.workshopOptions(g,tile,hero),[]);
 g.campaign.downtime=false;
 assert.equal(rules.workshopOptions(g,tile,hero).find(option=>option.id==='loot').available,true);
 const rolls=[0,NaN];
 assert.match(rules.workshopReward(g,tile,hero,'loot',{random:()=>rolls.shift()}).error,/could not be completed/);
 assert.deepEqual(g.lootDeck,stock);
 assert.deepEqual(g.inventory[hero],[loot('LT006',1)]);
 assert.deepEqual(rules.workshopReward(g,tile,hero,'loot',{random:()=>0}).itemIds,['LT006','LT006']);
 assert.deepEqual(g.lootDeck,stock.slice(1));
 assert.deepEqual(g.inventory[hero],[loot('LT006',3)]);
});

test('Lava Vent pays exactly 75 party Gold with a durable First Visit ledger entry while preserving Arrival Fireproof',{timeout:20000},async t=>{
 const encounter={id:'EN020',name:'Travelers’ Rest',type:'Story',a:'Heal 1 Health',fixedSeverity:1};
 const stock=[{id:'LT040',qty:2}],r=await cacheRoom(t,'L033',[encounter],stock);
 const pending=await r.enter(),encounterSerial33621=pending.encounterSerial33621;
 assert.equal(pending.severity,1);
 const choice={id:'DEPOSIT-GOLD',feature:'L033',action:'deposit',option:'gold',encounterSerial33621};
 assert.equal((await r.rowan.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',choice)).type,'MECHANICS_COMMAND_REJECTED');
 const finished=await r.rowan.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621});
 assert.equal(finished.type,'EXPLORATION_COMMAND_ACK',finished.data.reason);
 assert.equal(finished.data.result.firstVisitCache1061.stage,'ready');
 assert.equal(r.read().game.firstVisit1061.entries.L033.stage,'ready');
 const arrival=await r.rowan.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',{feature:'L033',action:'choose',option:0,target:'Rowan'});
 assert.equal(arrival.type,'MECHANICS_COMMAND_ACK',arrival.data.reason);
 assert.equal(r.read().game.firstVisit1061.entries.L033.stage,'used');
 const hero=r.read().game.heroRuntimeStates.Rowan;
 assert.ok(hero.conditions.includes('Fireproof'));
 assert.equal((await r.aldric.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',choice)).type,'MECHANICS_COMMAND_REJECTED');
 fs.mkdirSync(r.file+'.tmp');
 const failed=await r.rowan.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',choice);
 assert.match(failed.data.reason,/Obsidian Deposit reward could not be saved/);
 assert.equal(r.read().game.gold,0);
 assert.equal(r.read().game.firstVisitCaches1061.entries.L033.stage,'ready');
 fs.rmdirSync(r.file+'.tmp');
 const at=r.aldric.messages.length,accepted=await r.rowan.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',choice);
 assert.equal(accepted.type,'MECHANICS_COMMAND_ACK',accepted.data.reason);
 assert.deepEqual(accepted.data.result.reward,{name:'Obsidian Deposit',choice:'gold',itemIds:[],gold:75});
 await r.aldric.wait(at,m=>m.type==='RESOURCE_STATE'&&m.data.resources.gold===75);
 const saved=r.read().game;
 assert.equal(saved.gold,75);
 assert.deepEqual(saved.lootDeck,stock);
 assert.deepEqual(saved.inventory.Rowan,[]);
 assert.equal(saved.heroRuntimeStates.Rowan.actions,hero.actions);
 assert.ok(saved.heroRuntimeStates.Rowan.conditions.includes('Fireproof'));
 const goldEntry=saved.goldLedger1067.entries.at(-1);
 assert.equal(goldEntry.delta,75);
 assert.equal(goldEntry.source,'First Visit reward');
 assert.equal(goldEntry.cardId,'L033');
 assert.equal(goldEntry.hero,'Rowan');
 assert.equal(goldEntry.detail,'Obsidian Deposit');
 await r.restart();
 const rejoined=await r.join('Rowan');
 assert.equal((await rejoined.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',choice)).data.duplicate,true);
 assert.equal((await rejoined.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',{...choice,id:'DEPOSIT-OBSIDIAN-AFTER-GOLD',option:'obsidian'})).type,'MECHANICS_COMMAND_REJECTED');
 assert.equal(r.read().game.gold,75);
 assert.deepEqual(r.read().game.goldLedger1067.entries,saved.goldLedger1067.entries);
});

test('Lava Vent deposits one available physical Obsidian Chunk only after the bound combat and leaves sealed stock alone',{timeout:15000},async t=>{
 const sealed={id:'LT040',qty:1,sealed:true},stock=[sealed,'LT034',{id:'LT040',qty:2}];
 const r=await cacheRoom(t,'L033',[cacheCombat],stock);
 const pending=await r.enter(),encounterSerial33621=pending.encounterSerial33621;
 const choice={feature:'L033',action:'deposit',option:'obsidian',encounterSerial33621};
 const wrong=await r.rowan.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621:0,spawnedEnemies:[cacheSpawn('vent-raider')]});
 assert.equal(wrong.type,'EXPLORATION_COMMAND_REJECTED');
 const started=await r.rowan.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621,spawnedEnemies:[cacheSpawn('vent-raider')]});
 assert.equal(started.type,'EXPLORATION_COMMAND_ACK',started.data.reason);
 const record=started.data.result.firstVisitCache1061;
 assert.equal(record.stage,'waiting');
 assert.equal((await r.rowan.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',choice)).type,'MECHANICS_COMMAND_REJECTED');
 assert.equal((await r.rowan.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true})).type,'TURN_COMMAND_ACK');
 const lethal=await r.rowan.rpc('COMBAT_COMMAND',null,{changes:[{enemyId:record.enemyIds[0],hpDelta:-2,remove:true}]});
 assert.equal(lethal.type,'COMBAT_COMMAND_ACK',lethal.data.reason);
 assert.equal(lethal.data.firstVisitCaches1061[0].stage,'ready');
 const combatGold=r.read().game.gold;
 const reward=await r.rowan.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',choice);
 assert.equal(reward.type,'MECHANICS_COMMAND_ACK',reward.data.reason);
 assert.deepEqual(reward.data.result.reward,{name:'Obsidian Deposit',choice:'obsidian',itemIds:['LT040']});
 const saved=r.read().game;
 assert.deepEqual(saved.lootDeck,[sealed,'LT034',{id:'LT040',qty:1}]);
 assert.deepEqual(saved.inventory.Rowan,[loot('LT040',1)]);
 assert.equal(saved.gold,combatGold);
 assert.equal(saved.firstVisitCaches1061.entries.L033.stage,'resolved');
});

test('Lava Vent can still draw an ordinary Rare Equipment Card when no Obsidian is available',()=>{
 const rules=require('../public/first-visit-rules-v1061.js'),g=game(false),hero='Rowan';
 const tile=g.tiles['1,0']={id:'L033',name:'Lava Vent',terrain:'Cave',type:'Volcanic Cavern',enemies:[]};
 g.lootDeck=[{id:'LT040',qty:1,sealed:true}];
 g.equipmentDecks={Rare:['EQ024'],'Legendary Artifact':['EQ001']};
 const options=rules.depositOptions(g,tile,hero);
 assert.deepEqual(options.map(({id,available})=>[id,available]),[['equipment',true],['gold',true],['obsidian',false]]);
 assert.match(rules.depositReward(g,tile,hero,'obsidian').error,/No Obsidian Chunk/);
 assert.deepEqual(rules.depositReward(g,tile,hero,'equipment',{random:()=>0}).itemIds,['EQ024']);
 assert.deepEqual(g.equipmentDecks,{Rare:[],'Legendary Artifact':['EQ001']});
 assert.deepEqual(g.inventory[hero],[{key:'equipment:EQ024',kind:'equipment',id:'EQ024',qty:1}]);
 assert.deepEqual(g.lootDeck,[{id:'LT040',qty:1,sealed:true}]);
 assert.equal(g.gold,0);
});

for(const branch of ['loot','hero-card','blessed'])test(`Ancient Offering ${branch} is reserved through actual Forgotten Shrine combat and saves once`,{timeout:20000},async t=>{
 const stock=['LT129','LT105'],supportCard={id:'H001-001',uid:'ancient-offering-draw',name:'Aldric card'};
 const r=await cacheRoom(t,'L011',[cacheCombat],stock,[],null,g=>{
  g.hero={x:1,y:0};g.heroDeck=[supportCard];g.heroRuntimeStates.Rowan.conditions=['Frightened'];
 });
 const draw=await r.enter(),serial=draw.encounterSerial33621;
 assert.equal(draw.severity,1);
 const choose={id:'ANCIENT-OFFERING-'+branch,feature:'L011',action:'ancient-offering',option:branch,encounterSerial33621:serial,
  ...(branch==='loot'?{}:{target:'Aldric'})};
 const earned=()=>r.read().game.firstVisitCaches1061?.entries?.L011;
 const claim=(player,args=choose)=>player.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',args);
 assert.equal((await claim(r.rowan)).type,'MECHANICS_COMMAND_REJECTED');
 const started=await r.rowan.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621:serial,spawnedEnemies:[cacheSpawn('shrine-raider')]});
 assert.equal(started.type,'EXPLORATION_COMMAND_ACK',started.data.reason);
 assert.equal(earned().stage,'waiting');
 assert.equal((await claim(r.rowan)).type,'MECHANICS_COMMAND_REJECTED');
 const quietVow=await claim(r.rowan,{feature:'L011',action:'choose',option:0,target:'Rowan'});
 assert.equal(quietVow.type,'MECHANICS_COMMAND_ACK',quietVow.data.reason);
 assert.equal(r.read().game.heroRuntimeStates.Rowan.conditions.includes('Frightened'),false);
 assert.equal((await r.rowan.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true})).type,'TURN_COMMAND_ACK');
 const lethal=await r.rowan.rpc('COMBAT_COMMAND',null,{changes:[{enemyId:earned().enemyIds[0],hpDelta:-2,remove:true}]});
 assert.equal(lethal.type,'COMBAT_COMMAND_ACK',lethal.data.reason);
 assert.equal(earned().stage,'ready');
 assert.equal((await claim(r.aldric)).type,'MECHANICS_COMMAND_REJECTED');
 if(branch!=='loot')assert.match((await claim(r.rowan,{...choose,target:'Lyra'})).data.reason,/living Hero at Forgotten Shrine/);
 const before=r.read().game;
 fs.mkdirSync(r.file+'.tmp');
 try{assert.match((await claim(r.rowan)).data.reason,/Ancient Offering reward could not be saved/)}finally{fs.rmdirSync(r.file+'.tmp')}
 assert.equal(earned().stage,'ready');assert.deepEqual(r.read().game,before);
 const accepted=await claim(r.rowan);
 assert.equal(accepted.type,'MECHANICS_COMMAND_ACK',accepted.data.reason);
 const expected={name:'Ancient Offering',choice:branch,itemIds:branch==='loot'?['LT105']:[],
  ...(branch==='hero-card'?{heroCard:{hero:'Aldric',count:1}}:branch==='blessed'?{blessed:{hero:'Aldric'}}:{})};
 assert.deepEqual(accepted.data.result.reward,expected);
 const saved=r.read().game;
 assert.deepEqual(saved.lootDeck,branch==='loot'?['LT129']:stock);
 assert.deepEqual(saved.inventory.Rowan,branch==='loot'?[loot('LT105',1)]:[]);
 assert.deepEqual(saved.heroHand,branch==='hero-card'?[supportCard]:before.heroHand);
 assert.equal(saved.conditions.includes('Blessed'),branch==='blessed');
 if(branch==='blessed')assert.match(saved.statusDurations33628.Blessed.sources.at(-1).duration,/end of your next turn/);
 assert.equal(saved.heroRuntimeStates.Rowan.actions,before.heroRuntimeStates.Rowan.actions);
 assert.equal(earned().stage,'resolved');
 await r.restart();
 const rejoined=await r.join('Rowan');
 assert.equal((await claim(rejoined)).data.duplicate,true);
 assert.equal((await claim(rejoined,{...choose,id:'other-offering'})).type,'MECHANICS_COMMAND_REJECTED');
 assert.deepEqual(r.read().game.firstVisitCaches1061.entries.L011.reward,expected);
});

test('Roots of Ages remains pending through combat and transfers source Loot and safe recovery to different Heroes',{timeout:20000},async t=>{
 const sealed={id:'LT045',qty:1,sealed:true},stock=['LT039','LT044',sealed];
 const r=await cacheRoom(t,'L045',[cacheCombat],stock,[],null,game=>{game.hp=7});
 const {encounterSerial33621}=await r.enter();
 const choose={id:'ROOTS-LOOT-AND-RECOVERY',feature:'L045',action:'roots',option:'loot',target:'Aldric',encounterSerial33621};
 const current=()=>r.read().game.firstVisitCaches1061.entries.L045;
 const started=await r.rowan.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621,spawnedEnemies:[cacheSpawn('ancient-oak-raider')]});
 assert.equal(started.type,'EXPLORATION_COMMAND_ACK',started.data.reason);
 assert.equal(current().stage,'waiting');
 assert.equal((await r.rowan.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',choose)).type,'MECHANICS_COMMAND_REJECTED');
 assert.equal((await r.rowan.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true})).type,'TURN_COMMAND_ACK');
 const lethal=await r.rowan.rpc('COMBAT_COMMAND',null,{changes:[{enemyId:current().enemyIds[0],hpDelta:-2,remove:true}]});
 assert.equal(lethal.type,'COMBAT_COMMAND_ACK',lethal.data.reason);
 assert.equal(current().stage,'ready');
 const unavailable=await r.rowan.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',choose);
 assert.match(unavailable.data.reason,/living Hero at the Ancient Oak/);
 assert.deepEqual(r.read().game.lootDeck,stock);
 assert.equal(r.read().game.hp,7);
 assert.equal((await r.rowan.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1})).type,'TURN_COMMAND_ACK');
 assert.equal((await r.rowan.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await r.aldric.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 assert.equal((await r.aldric.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1})).type,'TURN_COMMAND_ACK');
 assert.equal((await r.aldric.rpc('HERO_COMMAND',null,{changes:[{hero:'Aldric',to:{x:1,y:0}}]})).type,'HERO_COMMAND_ACK');
 assert.equal((await r.aldric.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',choose)).type,'MECHANICS_COMMAND_REJECTED');

 fs.mkdirSync(r.file+'.tmp');
 const before=r.read().game;
 const retry=await r.rowan.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',choose);
 assert.match(retry.data.reason,/Roots of Ages reward could not be saved/);
 assert.equal(current().stage,'ready');
 assert.deepEqual(r.read().game.inventory,before.inventory);
 assert.equal(r.read().game.hp,7);
 fs.rmdirSync(r.file+'.tmp');
 const at=r.aldric.messages.length;
 const won=await r.rowan.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',choose);
 assert.equal(won.type,'MECHANICS_COMMAND_ACK',won.data.reason);
 assert.deepEqual(won.data.result.reward,{name:'Roots of Ages',choice:'loot',itemIds:['LT044'],recovery:{hero:'Aldric',healed:2}});
 await r.aldric.wait(at,m=>m.type==='STATE'&&m.data.game.hp===9&&m.data.game.inventory.Rowan.some(item=>item.id==='LT044'));
 const after=r.read().game;
 assert.equal(after.hp,9);
 assert.equal(after.actions,before.actions);
 assert.equal(after.heroRuntimeStates.Rowan.actions,before.heroRuntimeStates.Rowan.actions);
 assert.deepEqual(after.inventory.Rowan,[loot('LT044',1)]);
 assert.deepEqual(after.lootDeck,['LT039',sealed]);
 assert.equal(current().stage,'resolved');
 await r.restart();
 const rejoined=await r.join('Rowan');
 assert.equal((await rejoined.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',choose)).data.duplicate,true);
 assert.equal((await rejoined.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',{...choose,id:'SECOND-ROOTS-REWARD',option:'bark'})).type,'MECHANICS_COMMAND_REJECTED');
 assert.equal(r.read().game.hp,9);
 assert.deepEqual(r.read().game.inventory.Rowan,[loot('LT044',1)]);
});

for(const option of ['loot','equipment','cleanse'])test(`Fair Folk’s Gift settles the printed ${option} choice once after Fey Crossing First Visit`,{timeout:20000},async t=>{
 const deck=require('../public/encounter-deck-rules-33624.js');
 const encounter=deck.catalog({campaign:{currentQuest:'Q004'}}).find(card=>card.id==='EN003');
 const sealed={id:'LT067',qty:1,sealed:true},ordinary=['LT065','LT065'];
 const stock=['LT083',...(option==='equipment'?ordinary.slice(0,1):ordinary),sealed];
 const r=await cacheRoom(t,'L046',[encounter],stock,[],{Rare:['EQ024']},g=>{
  Object.assign(g.campaign,{currentQuest:'Q004',activeEvent:'WE002',questStatus:{Q004:'Available'}});
  g.conditions=['Poisoned','Weakened','Inspired'];
 },{encounterRoll:2});
 const pending=await r.enter(),{encounterSerial33621}=pending;
 assert.deepEqual([pending.card.id,pending.severityMode,pending.baseRoll,pending.severity],['EN003','rolled',2,2]);
 const choose={id:'FEY-GIFT-'+option,feature:'L046',action:'fair-folks-gift',option,encounterSerial33621,
  ...(option==='cleanse'&&{target:'Aldric'})};
 const claim=(socket=r.rowan,args=choose)=>socket.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',args);
 const visit=()=>r.read().game.firstVisitCaches1061?.entries.L046;
 const started=await r.rowan.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621});
 assert.equal(started.type,'EXPLORATION_COMMAND_ACK',started.data.reason);
 assert.equal(visit()?.stage,'waiting');
 assert.equal((await claim()).type,'MECHANICS_COMMAND_REJECTED');
 assert.deepEqual(r.read().game.lootDeck,stock);
 const beforeHit=r.read().game;
 const scout=beforeHit.tiles['1,0'].enemies.find(enemy=>enemy.roomEnemyId3301===visit().enemyIds[0]);
 assert.equal(scout.workbookId,'E004');
 assert.equal((await r.rowan.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true,reason:'attack'})).type,'TURN_COMMAND_ACK');
 const W=require('../public/enemy-world-v1074.js'),enemyId=scout.roomEnemyId3301;
 const defeated=await r.rowan.rpc('COMBAT_COMMAND',null,{id:'FEY-SCOUT-DEFEAT',sourceHash1074:W.C.source.sha256,
  changes:[{enemyId,hpDelta:-scout.hp,remove:true}],enemyEvents1074:[{enemyId,incoming:scout.hp,afterDamage:scout.hp,
   beforeState:scout.enemyState1074||{},attack:{attackerId:'Rowan',attackerKind:'hero',isAttack:true,weaponAttack:true,
    ranged:true,damageType:'Physical',eventId:'FEY-SCOUT-HIT'}}]});
 assert.equal(defeated.type,'COMBAT_COMMAND_ACK',defeated.data.reason);
 assert.equal(visit().stage,'ready');
 assert.deepEqual(r.read().game.lootDeck,stock);
 assert.equal((await claim(r.aldric)).type,'MECHANICS_COMMAND_REJECTED');
 assert.equal((await claim(r.rowan,{...choose,encounterSerial33621:0})).type,'MECHANICS_COMMAND_REJECTED');
 if(option==='equipment')assert.match((await claim(r.rowan,{...choose,option:'loot'})).data.reason,/Two source-matched Loot cards/);
 if(option==='cleanse')assert.match((await claim(r.rowan,{...choose,target:'Mira'})).data.reason,/non-Defeated Hero/);
 const before=r.read().game;
 fs.mkdirSync(r.file+'.tmp');
 try{assert.match((await claim()).data.reason,/Fair Folk’s Gift reward could not be saved/)}finally{fs.rmdirSync(r.file+'.tmp')}
 assert.deepEqual(r.read().game,before);
 const accepted=await claim();
 assert.equal(accepted.type,'MECHANICS_COMMAND_ACK',accepted.data.reason);
 const expected={name:'Fair Folk’s Gift',choice:option,itemIds:option==='loot'?ordinary:option==='equipment'?['EQ024']:[],
  ...(option==='cleanse'&&{cleanse:{hero:'Aldric',conditions:['Poisoned','Weakened']},enemyChanged:false})};
 assert.deepEqual(accepted.data.result.reward,expected);
 const after=r.read().game;
 assert.equal(after.heroRuntimeStates.Rowan.actions,before.heroRuntimeStates.Rowan.actions);
 assert.deepEqual(after.hero,{x:0,y:0});
 assert.deepEqual(after.lootDeck,option==='loot'?['LT083',sealed]:stock);
 assert.deepEqual(after.inventory.Rowan,option==='loot'?[loot('LT065',2)]:option==='equipment'?
  [{key:'equipment:EQ024',kind:'equipment',id:'EQ024',qty:1}]:[]);
 assert.deepEqual(after.equipmentDecks.Rare,option==='equipment'?[]:['EQ024']);
 assert.deepEqual(after.conditions,option==='cleanse'?['Inspired']:before.conditions);
 const peer=(await r.aldric.canonical()).data.game;
 assert.deepEqual([peer.lootDeck,peer.inventory,peer.conditions],[after.lootDeck,after.inventory,after.conditions]);
 assert.equal(visit().stage,'resolved');
 const token=r.rowan.messages.find(message=>message.type==='REJOIN_CREDENTIAL').data.token;
 await r.restart();
 const rejoined=await r.join('Rowan',token);
 assert.equal((await claim(rejoined)).data.duplicate,true);
 assert.equal((await claim(rejoined,{...choose,id:'FEY-DIFFERENT-GIFT',option:'cleanse',target:'Rowan'})).type,'MECHANICS_COMMAND_REJECTED');
 assert.deepEqual(visit().reward,expected);
 assert.deepEqual(r.read().game.lootDeck,after.lootDeck);
 assert.deepEqual(r.read().game.conditions,after.conditions);
});

test('Roots of Ages Equipment and Bark are mutually exclusive stock rewards and legacy Gathering cannot mint timber',()=>{
 const rules=require('../public/first-visit-rules-v1061.js'),g=game(false),hero='Rowan';
 const tile=g.tiles['1,0']={id:'L045',name:'Ancient Oak',terrain:'Forest',type:'Natural Landmark',enemies:[]};
 const sealed={id:'LT045',qty:1,sealed:true};
 g.lootDeck=[sealed,'LT045','LT039'];g.equipmentDecks={Rare:['EQ047']};
 const roots=rules.afterEncounterReward('L045');
 assert.deepEqual(roots.options(g,tile,hero).map(({id,available})=>[id,available]),[['equipment',true],['loot',true],['bark',true]]);
 const alternate=structuredClone(g);
 assert.deepEqual(roots.award(alternate,alternate.tiles['1,0'],hero,'equipment',{random:()=>0}),{name:'Roots of Ages',choice:'equipment',itemIds:['EQ047']});
 assert.deepEqual(alternate.equipmentDecks.Rare,[]);
 assert.deepEqual(alternate.lootDeck,g.lootDeck);
 assert.deepEqual(roots.award(g,tile,hero,'bark'),{name:'Roots of Ages',choice:'bark',itemIds:['LT045']});
 assert.deepEqual(g.inventory.Rowan,[loot('LT045',1)]);
 assert.deepEqual(g.lootDeck,[sealed,'LT039']);
 assert.deepEqual(g.equipmentDecks.Rare,['EQ047']);
 assert.match(roots.award(g,tile,hero,'bark').error,/No Ancient Bark/);
 const downtime=require('../public/downtime-rules-33622.js');
 for(const profession of downtime.professions){
  const pool=downtime.gatherPool({campaign:{professionMastery3280:{[profession]:10}}},profession);
  assert.ok(!pool.some(id=>['LT044','LT045','LT047'].includes(id)));
 }
});

test('Ancient Oak Blessing belongs to the revealing Hero, and Guardian belongs to the first actual entrant each Round',()=>{
 const rules=require('../public/first-visit-rules-v1061.js'),g=game(false),S=require('../public/status-rules-33627.js');
 g.tiles['1,0']={id:'L045',name:'Ancient Oak',terrain:'Forest',edges:{W:true},enemies:[]};
 g.hp=7;g.hero={x:0,y:0};g.heroRuntimeStates.Rowan.x=0;
 const tileKey='1,0',choose=(hero,kind,action,extra={})=>rules.chooseOak(g,hero,{kind,action,tileKey,round:g.round,...extra});
 assert.equal(rules.oakReveal(g,tileKey,'Aldric'),true);
 assert.ok(choose('Rowan','blessing','recover',{target:'Rowan'}).error);
 assert.equal(choose('Aldric','blessing','recover',{target:'Aldric'}).ancientOak.healed,2);
 assert.equal(g.hp,9);
 assert.ok(choose('Aldric','blessing','recover',{target:'Aldric'}).error);

 g.heroRuntimeStates.Rowan.conditions=['Poisoned','Blessed'];
 const W=require('../public/enemy-world-v1074.js');
 assert.equal(W.moveUnit(g,{type:'moveHero',targetId:'Rowan',toKey:'1,0',forced:true}),true);
 assert.equal(g.heroRuntimeStates.Rowan.x,1);
 assert.equal(g.ancientOak1061.guardian.forced,true);
 g.hero.x=1;
 S.body(g,'Aldric').conditions=['Bleeding'];
 assert.equal(rules.oakEntry(g,'Aldric','0,0'),false);
 assert.ok(choose('Aldric','guardian','cleanse',{target:'Aldric',condition:'Bleeding'}).error);
 assert.ok(choose('Rowan','guardian','cleanse',{target:'Rowan',condition:'Blessed'}).error);
 assert.equal(choose('Rowan','guardian','cleanse',{target:'Aldric',condition:'Bleeding'}).ancientOak.condition,'Bleeding');
 assert.equal(S.has(S.body(g,'Aldric'),'Bleeding'),false);
 assert.equal(S.has(S.body(g,'Rowan'),'Poisoned'),true);
 g.round++;
 assert.equal(rules.oakEntry(g,'Aldric','0,0'),true);
 assert.equal(choose('Aldric','guardian','cleanse',{target:'Rowan',condition:'Poisoned'}).ancientOak.condition,'Poisoned');
 const stale=structuredClone(g);stale.ancientOak1061.guardian.forced=true;
 rules.preserveOak(g,stale);
 assert.equal(stale.ancientOak1061.guardian.forced,false);
});

test('The room books the paid Move after Guardian opens, and the condition removal adds no Actions',{timeout:12000},async t=>{
 const r=await cacheRoom(t,'L045',[cacheCombat],[],[],null,game=>{game.heroRuntimeStates.Rowan.conditions=['Vulnerable']});
 const move=await r.rowan.rpc('HERO_COMMAND',null,{changes:[{hero:'Rowan',to:{x:1,y:0}}]});
 assert.equal(move.type,'HERO_COMMAND_ACK',move.data.reason);
 assert.equal(r.read().game.ancientOak1061.guardian.hero,'Rowan');
 const pay=await r.rowan.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1});
 assert.equal(pay.type,'TURN_COMMAND_ACK',pay.data.reason);
 const data={feature:'L045',action:'oak-choice',choice:{kind:'guardian',action:'cleanse',target:'Rowan',condition:'Vulnerable',tileKey:'1,0',round:1}};
 assert.equal((await r.aldric.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',data)).type,'MECHANICS_COMMAND_REJECTED');
 const applied=await r.rowan.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',data);
 assert.equal(applied.type,'MECHANICS_COMMAND_ACK',applied.data.reason);
 const saved=r.read().game;
 assert.ok(!saved.heroRuntimeStates.Rowan.conditions.includes('Vulnerable'));
 assert.equal(saved.heroRuntimeStates.Rowan.actions,2);
 assert.equal(saved.ancientOak1061.guardian.choice.action,'cleanse');
});

test('Ancient Wisdom replaces one actual local Severity die for the party and rejects fixed, remote, second, and old Quest use',()=>{
 const rules=require('../public/first-visit-rules-v1061.js'),g=game(false);
 g.tiles['1,0']={id:'L045',name:'Ancient Oak',terrain:'Forest',enemies:[]};
 const p={kind:'encounter',hero:'Rowan',origin:{x:1,y:0},baseRoll:2,severityMode:'rolled',worldModifier:1,ambush1061:{modifier:1},card:{a:'low',b:'middle',c:'high',d:'extreme'}};
 assert.ok(rules.rerollOakWisdom(g,'Rowan',{...p,severityMode:'fixed'}).error);
 assert.ok(rules.rerollOakWisdom(g,'Rowan',{...p,origin:{x:0,y:0}}).error);
 assert.ok(rules.rerollOakWisdom(g,'Rowan',{...p,kind:'attack',severityMode:undefined}).error);
 const result=rules.rerollOakWisdom(g,'Rowan',p,{random:()=>0.8});
 assert.deepEqual(result.ancientWisdom,{hero:'Rowan',original:2,rolled:5,round:1,tileKey:'1,0'});
 assert.equal(p.baseRoll,5);assert.equal(p.severity,7);assert.equal(p.text,'extreme');
 assert.ok(rules.rerollOakWisdom(g,'Aldric',{...p,hero:'Aldric',ancientWisdom1061:undefined}).error);
 g.round++;
 assert.equal(rules.wisdomAvailable(g,'Rowan',{...p,ancientWisdom1061:undefined}),false);
 g.questTransitionAuthority33626={epoch:2};
 assert.equal(rules.wisdomAvailable(g,'Rowan',{...p,ancientWisdom1061:undefined}),true);
});

test('Ancient Wisdom consumes a room-owned rolled Encounter die once and survives restart',{timeout:20000},async t=>{
 const encounter={id:'EN017',name:'Saboteur’s Cache',type:'Story',a:'Gain 10 Gold',b:'Gain 20 Gold',c:'Gain 30 Gold',d:'Gain 40 Gold'};
 const r=await cacheRoom(t,'L045',[encounter],['LT045']);
 const pending=await r.enter();
 assert.equal(pending.severityMode,'rolled');
 const choice={id:'ANCIENT-WISDOM-ONE',encounterSerial33621:pending.encounterSerial33621};
 assert.equal((await r.aldric.rpc('EXPLORATION_COMMAND','ANCIENT_WISDOM_1061',choice)).type,'EXPLORATION_COMMAND_REJECTED');
 assert.equal((await r.rowan.rpc('EXPLORATION_COMMAND','ANCIENT_WISDOM_1061',{...choice,encounterSerial33621:0})).type,'EXPLORATION_COMMAND_REJECTED');
 const rolled=await r.rowan.rpc('EXPLORATION_COMMAND','ANCIENT_WISDOM_1061',choice);
 assert.equal(rolled.type,'EXPLORATION_COMMAND_ACK',rolled.data.reason);
 const {ancientWisdom:stamp,pending:after}=rolled.data.result;
 assert.equal(stamp.hero,'Rowan');
 assert.equal(stamp.original,pending.baseRoll);
 assert.equal(stamp.rolled,after.baseRoll);
 assert.equal(after.severity,Math.max(1,stamp.rolled+pending.worldModifier));
 assert.equal(r.read().game.heroRuntimeStates.Rowan.actions,2);
 assert.deepEqual(r.read().game.ancientOak1061.wisdom,stamp);
 await r.restart();
 const rowan=await r.join('Rowan');
 assert.deepEqual(r.read().game.ancientOak1061.wisdom,stamp);
 assert.equal((await rowan.rpc('EXPLORATION_COMMAND','ANCIENT_WISDOM_1061',{...choice,id:'ANCIENT-WISDOM-TWO'})).type,'EXPLORATION_COMMAND_REJECTED');
});

test('Ancient Ruins room cache waits for its actual combat and grants only one matching physical Loot copy',{timeout:20000},async t=>{
 const stock=['LT044','LT120',{id:'LT036',qty:'1'}];
 const r=await cacheRoom(t,'L005',[cacheCombat],stock);
 const early=await r.rowan.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',cacheDraw);
 assert.match(early.data.reason,/Enter this revealed Location/);
 const pending=await r.enter();
 const commit={id:'FORGOTTEN-CACHE-COMBAT',encounterSerial33621:pending.encounterSerial33621,spawnedEnemies:[cacheSpawn('cache-raider-1')]};
 assert.equal((await r.aldric.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{...commit,hero:'Rowan'})).type,'EXPLORATION_COMMAND_REJECTED');
 const stale=await r.rowan.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{...commit,encounterSerial33621:0});
 assert.match(stale.data.reason,/current First Visit Encounter/);
 fs.mkdirSync(r.file+'.tmp');
 const failed=await r.rowan.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',commit);
 assert.match(failed.data.reason,/could not be saved/);
 assert.equal(r.read().game.firstVisitCaches1061,undefined);
 assert.deepEqual(r.read().game.lootDeck,stock);
 fs.rmdirSync(r.file+'.tmp');
 const started=await r.rowan.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',commit);
 assert.equal(started.type,'EXPLORATION_COMMAND_ACK',started.data.reason);
 const receipt=started.data.result.firstVisitCache1061,enemyId=receipt.enemyIds[0];
 assert.ok(enemyId);
 assert.equal(receipt.stage,'waiting');
 assert.deepEqual(r.read().game.encDiscard,[]);
 assert.deepEqual(r.read().game.lootDeck,stock);
 assert.equal(r.read().game.gold,0);
 assert.equal((await r.rowan.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',commit)).data.duplicate,true);

 const state=await r.aldric.canonical(),staleBattle=structuredClone(state.data);
 delete staleBattle.game.firstVisitCaches1061;
 staleBattle.game.tiles['1,0'].visited=false;staleBattle.game.tiles['1,0'].enemies=[];
 let at=r.aldric.send('GAME_PATCH_3322',{baseRevision:state.revision,state:staleBattle});
 await r.aldric.wait(at,m=>m.type==='STATE');
 assert.equal(r.read().game.firstVisitCaches1061.entries.L005.stage,'waiting');
 assert.ok(r.read().game.tiles['1,0'].enemies.some(enemy=>enemy.roomEnemyId3301===enemyId));

 await r.restart();
 const rowan=await r.join('Rowan'),aldric=await r.join('Aldric');
 assert.equal(r.read().game.firstVisitCaches1061.entries.L005.stage,'waiting');
 assert.equal((await rowan.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1})).type,'TURN_COMMAND_ACK');
 const damage={id:'CACHE-RAIDER-DEFEATED',changes:[{enemyId,hpDelta:-2,remove:true}]};
 at=aldric.messages.length;
 const lethal=await rowan.rpc('COMBAT_COMMAND',null,damage);
 assert.equal(lethal.type,'COMBAT_COMMAND_ACK',lethal.data.reason);
 assert.deepEqual(lethal.data.firstVisitCaches1061[0].reward,{name:'Forgotten Cache',roll:null,lootId:'LT036',gold:0});
 await aldric.wait(at,m=>m.type==='RESOURCE_STATE'&&m.data.resources.inventory.Rowan.some(item=>item.id==='LT036'));
 assert.equal((await rowan.rpc('COMBAT_COMMAND',null,damage)).data.duplicate,true);
 const settled=r.read().game;
 assert.deepEqual(settled.lootDeck,['LT044','LT120']);
 assert.deepEqual(settled.inventory.Rowan,[loot('LT036',1)]);
 assert.deepEqual(settled.inventory.Aldric,[]);
 assert.deepEqual(settled.encDiscard.map(card=>card.id),['EN001']);
 assert.equal(settled.firstVisitCaches1061.entries.L005.stage,'resolved');
});

test('Ancient Ruins room cache grants 25 Gold when matching stock cannot be gained',{timeout:15000},async t=>{
 const encounter={id:'EN020',name:'Travelers’ Rest',type:'Story',a:'Heal 1 Health',fixedSeverity:1};
 const stock=['LT001','LT120',{id:'LT036',qty:1,sealed:true},'LT044'];
 const r=await cacheRoom(t,'L005',[encounter],stock,[loot('LT001',3)]);
 const pending=await r.enter();
 const settled=await r.rowan.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621:pending.encounterSerial33621});
 assert.equal(settled.type,'EXPLORATION_COMMAND_ACK',settled.data.reason);
 assert.deepEqual(settled.data.result.firstVisitCache1061.reward,{name:'Forgotten Cache',roll:null,lootId:null,gold:25});
 assert.equal(r.read().game.gold,25);
 assert.deepEqual(r.read().game.lootDeck,stock);
 assert.deepEqual(r.read().game.inventory.Rowan,[loot('LT001',3)]);
});

test('Abandoned Mine restores a legacy held EN027 and its cache waits through the entire follow-up',{timeout:15000},async t=>{
 const supply={id:'EN027',name:'Supply Wagon Wreck',type:'Discovery',terrain:'Road; Plains',d:'1 Equipment. Draw another Encounter at fixed Severity 3–4.',fixedSeverity:7};
 const r=await cacheRoom(t,'L018',[supply,cacheCombat],['LT032']);
 const pending=await r.enter();
 assert.equal(pending.card.id,'EN001');
 assert.deepEqual(r.read().game.encDeck.map(card=>card.id),['EN027']);
 const token=(await r.rowan.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 // Older rooms could already be holding the Wreck here before its Terrain was enforced.
 await r.restart(state=>{
  const saved=state.explorationAuthority3305.pendingByHero.Rowan;
  Object.assign(saved,{card:supply,text:supply.d,severity:7,fixedSeverity:7});
  state.game.encDeck=[cacheCombat];
 });
 const rowan=await r.join('Rowan',token);
 const chained=await rowan.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621:pending.encounterSerial33621,encounterChoices1070:{'wreck-equipment-hero':'Aldric'}});
 assert.equal(chained.type,'EXPLORATION_COMMAND_ACK',chained.data.reason);
 assert.equal(chained.data.result.firstVisitCache1061.stage,'waiting');
 const next=chained.data.result.pending;
 assert.equal(next.source,'First Visit Follow-up');
 assert.equal(next.card.id,'EN001');
 assert.equal(next.severityMode,'fixed');
 assert.equal(next.severity,3);
 assert.equal(r.read().game.gold,0);
 assert.equal(r.read().game.inventory.Aldric.filter(item=>item.id==='EQ001').length,1);
 assert.deepEqual(r.read().game.encDiscard,[]);
 const second=await rowan.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621:next.encounterSerial33621,spawnedEnemies:[cacheSpawn('mine-raider-1'),cacheSpawn('mine-raider-2')]});
 assert.equal(second.type,'EXPLORATION_COMMAND_ACK',second.data.reason);
 const wait=second.data.result.firstVisitCache1061;
 assert.equal(wait.stage,'waiting');
 assert.equal(wait.enemyIds.length,2);
 assert.deepEqual(r.read().game.encDiscard,[]);
 for(const enemyId of wait.enemyIds){
  assert.equal((await rowan.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true})).type,'TURN_COMMAND_ACK');
  const defeated=await rowan.rpc('COMBAT_COMMAND',null,{changes:[{enemyId,hpDelta:-2,remove:true}]});
  assert.equal(defeated.type,'COMBAT_COMMAND_ACK',defeated.data.reason);
 }
 const final=r.read().game,receipt=final.firstVisitCaches1061.entries.L018;
 assert.equal(receipt.stage,'resolved');
 assert.deepEqual(final.encDiscard.map(card=>card.id),['EN027','EN001']);
 const {name,roll,lootId,gold}=receipt.reward;
 assert.equal(name,'Miner’s Cache');
 assert.ok(Number.isInteger(roll)&&roll>=1&&roll<=6);
 assert.equal(gold,roll>=3?25:0);
 assert.equal(lootId,roll>=5?'LT032':null);
 assert.equal(final.gold,15+gold); // EN001 also pays its normal Band 3–4 reward.
 assert.deepEqual(final.lootDeck,roll>=5?[]:['LT032']);
 assert.deepEqual(final.inventory.Rowan,roll>=5?[loot('LT032',1)]:[]);
});

test('actual multiplayer: named Arrival waits, resolves once, persists and reconnects',{timeout:20000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-firstvisit-1061-')),p=await port(),room='FIRSTVISIT-LOCAL',clients=[];let proc;
 try{
  proc=await start(dir,p);const a=await client(p,room,'Rowan');clients.push(a);
  const initial=game(false);initial.tiles['1,0']={id:'L001',name:'Forest Path',enc:false,visited:false,enemies:[],edges:{W:true}};initial.heroRuntimeStates.Rowan.hand=[{id:'H005-001',uid:'original',name:'Initial'}];initial.heroRuntimeStates.Rowan.deck=[{id:'H005-002',uid:'one',name:'One'},{id:'H005-003',uid:'two',name:'Two'},{id:'H005-004',uid:'three',name:'Three'}];
  let at=a.send('NEW_GAME_JOIN',{game:initial});await a.wait(at,m=>m.type==='PARTY_LOBBY');const b=await client(p,room,'Aldric');clients.push(b);at=b.send('JOIN',{});await b.wait(at,m=>m.type==='PARTY_LOBBY');a.send('LOBBY_READY',{ready:true});b.send('LOBBY_READY',{ready:true});await a.wait(0,m=>m.type==='PARTY_LOBBY'&&m.data.players.length===2&&m.data.players.every(x=>x.ready));at=a.send('START_ADVENTURE',{});await a.wait(at,m=>m.type==='ADVENTURE_START');assert.equal((await a.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const entered=await a.rpc('EXPLORATION_COMMAND','FIRST_VISIT',{tileKey:'1,0'});assert.equal(entered.type,'EXPLORATION_COMMAND_ACK');assert.equal(entered.data.exploration.firstVisit1061.entries.L001.stage,'ready');
  const before=(await a.canonical()).data.game,hand=before.heroRuntimeStates.Rowan.hand.length;
  const wrong=await b.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',{feature:'L001',action:'choose',option:0,target:'Rowan'});assert.equal(wrong.type,'MECHANICS_COMMAND_REJECTED');
  const choose=await a.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',{id:'FV-CHOOSE',feature:'L001',action:'choose',option:0,target:'Rowan'});assert.equal(choose.type,'MECHANICS_COMMAND_ACK',JSON.stringify(choose.data));assert.equal(choose.data.result.pending.kind,'x');
  const picked=await a.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',{id:'FV-PICK',feature:'L001',action:'pick',indices:[0]});assert.equal(picked.type,'MECHANICS_COMMAND_ACK',JSON.stringify(picked.data));
  const g=(await b.canonical()).data.game;assert.equal(g.firstVisit1061.entries.L001.stage,'used');assert.equal(g.heroRuntimeStates.Rowan.hand.length,hand);
  const again=await a.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',{id:'FV-PICK',feature:'L001',action:'pick',indices:[0]});assert.equal(again.data.duplicate,true);
  const later=await a.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',{feature:'L001',action:'choose',option:0,target:'Rowan'});assert.equal(later.type,'MECHANICS_COMMAND_REJECTED');
  const saved=JSON.parse(fs.readFileSync(path.join(dir,room+'.json'),'utf8')).state.game;assert.equal(saved.firstVisit1061.entries.L001.stage,'used');
  for(const c of clients)c.close();await new Promise(r=>setTimeout(r,30));await stop(proc);proc=await start(dir,p);const restored=await client(p,room,'Rowan');clients.push(restored);at=restored.send('JOIN',{});await restored.wait(at,m=>m.type==='ROOM_STATE');assert.equal((await restored.canonical()).data.game.firstVisit1061.entries.L001.stage,'used');
 }finally{for(const c of clients)c.close();await stop(proc);fs.rmSync(dir,{recursive:true,force:true})}
});

test('Goblin Encampment actual room clearance awards two scoped teeth and does not repeat it',{timeout:20000},async t=>{
 const unrelated=['LT071','LT100','LT094',{id:'LT072',qty:1,sealed:true}];
 const r=await cacheRoom(t,'L010',[cacheCombat],['LT072','LT072',...unrelated],[],null,game=>{
  Object.assign(game.campaign,{currentQuest:'Q004',activeEvent:'WE002',questStatus:{Q004:'Available'}});
 });
 const pending=await r.enter();
 const fight=await r.rowan.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{
  encounterSerial33621:pending.encounterSerial33621,spawnedEnemies:[cacheSpawn('camp-tooth-raider')],
 });
 assert.equal(fight.type,'EXPLORATION_COMMAND_ACK',fight.data.reason);
 assert.equal(fight.data.result.firstVisitCache1061.stage,'waiting');
 assert.deepEqual(r.read().game.inventory.Rowan,[]);
 assert.equal((await r.rowan.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true})).type,'TURN_COMMAND_ACK');
 const enemyId=fight.data.result.firstVisitCache1061.enemyIds[0],at=r.aldric.messages.length;
 const world=require('../public/enemy-world-v1074.js');
 const trial=structuredClone(r.read().game),enemy=trial.tiles['1,0'].enemies.find(row=>row.roomEnemyId3301===enemyId);
 const attack={eventId:'camp-tooth-attack',attackerId:'Rowan',isAttack:true,melee:true,weaponAttack:true,damageType:'Physical'};
 const beforeState=structuredClone(enemy.enemyState1074||{}),incoming=enemy.hp;
 const {damage:afterDamage}=world.damageEnemy(trial,enemy,incoming,attack);
 const damage={id:'camp-tooth-defeat',sourceHash1074:world.C.source.sha256,
  enemyEvents1074:[{enemyId,attack,beforeState,incoming,afterDamage}],changes:[{enemyId,hpDelta:-incoming,remove:true}]};
 const lethal=await r.rowan.rpc('COMBAT_COMMAND',null,damage);
 assert.equal(lethal.type,'COMBAT_COMMAND_ACK',lethal.data.reason);
 assert.deepEqual(lethal.data.firstVisitCaches1061[0].reward,{name:'Loot the Camp',itemIds:['LT072','LT072'],gold:50});
 await r.aldric.wait(at,m=>m.type==='RESOURCE_STATE'&&m.data.resources.inventory.Rowan.some(row=>row.id==='LT072'&&row.qty===2));
 await r.rowan.rpc('COMBAT_COMMAND',null,damage);
 await r.restart();
 const aldric=await r.join('Aldric'),game=(await aldric.canonical()).data.game;
 assert.equal(game.campaign.goblinDefeatCount,1);
 assert.deepEqual(game.inventory.Rowan,[loot('LT072',2)]);
 assert.deepEqual(game.lootDeck,unrelated);
 assert.equal(game.firstVisitCaches1061.entries.L010.stage,'resolved');
});

for(const scenario of [
 {choice:'dragon-scale',label:'two Dragon Scale Fragments',stock:['LT191','LT191','LT153'],
  itemIds:['LT191','LT191'],held:[loot('LT191',2)],remaining:['LT153']},
 {choice:'loot',label:'the stocked Dragonfire Ember and a source-matched Torch',
  stock:[{id:'LT147',qty:1},'LT023','LT153','LT191','LT191'],itemIds:['LT023','LT147'],
  held:[loot('LT023',1),loot('LT147',1)],remaining:['LT153','LT191','LT191']},
])test(`Q034 room places the Perch through Stonegate Pass and grants ${scenario.label} only after its actual Encounter`, {timeout:20000},async t=>{
 const encounterDeck=require('../public/encounter-deck-rules-33624.js');
 const richOre=encounterDeck.catalog({campaign:{currentQuest:'Q034'}}).find(row=>row.id==='EN049');
 const encounter={...richOre,fixedSeverity:3};
 const perch={id:'L050',name:"Dragon's Perch",terrain:'Mountain',type:'Mountain Peak',can:['Mountain','Hills','Cliffside'],
  traits:['Outdoor','Mountain Peak'],edges:{N:1,E:0,S:1,W:1},enc:true,searchLimit:1,enemies:[]};
 const r=await cacheRoom(t,'L035',[encounter],scenario.stock,[],null,game=>{
  Object.assign(game.campaign,{currentQuest:'Q034',activeEvent:'WE012',questStatus:{Q034:'Available'}});
  game.tiles={
   '0,0':{id:'L088',name:'Ironhaven',terrain:'Town',edges:{E:1},enemies:[],revealed:true},
   '1,0':{id:'L094',name:'Stonegate Pass',terrain:'Mountain',can:['Mountain','Road','Mine'],edges:{E:1,W:1},enemies:[],revealed:true,visited:true},
  };
  Object.assign(game.heroRuntimeStates.Rowan,{x:1,y:0,actions:3});
  game.pool=[perch];
 });
 const draw=await r.rowan.rpc('EXPLORATION_COMMAND','EXPLORE_DRAW',{validTileIds:['L050']});
 assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
 const invalid=await r.rowan.rpc('EXPLORATION_COMMAND','EXPLORE_PLACE',{tileId:'L050',x:2,y:1,edges:perch.edges});
 assert.match(invalid.data.reason,/requires an open connection to Stonegate Pass/);
 const placed=await r.rowan.rpc('EXPLORATION_COMMAND','EXPLORE_PLACE',{tileId:'L050',x:2,y:0,edges:perch.edges});
 assert.equal(placed.type,'EXPLORATION_COMMAND_ACK',placed.data.reason);
 assert.equal(placed.data.result.placed.tileKey,'2,0');
 assert.equal((await r.rowan.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1})).type,'TURN_COMMAND_ACK');
 assert.equal((await r.rowan.rpc('HERO_COMMAND',null,{changes:[{hero:'Rowan',to:{x:2,y:0}}]})).type,'HERO_COMMAND_ACK');
 const visit=await r.rowan.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'First Visit',origin:{x:2,y:0,firstVisitTileKey:'2,0'}});
 assert.equal(visit.type,'EXPLORATION_COMMAND_ACK',visit.data.reason);
 const encounterSerial33621=visit.data.result.pending.encounterSerial33621;
 const request={id:`dragon-hoard-${scenario.choice}`,feature:'L050',action:'dragon-hoard',option:scenario.choice,encounterSerial33621};
 const unclaimed=()=>{
  const game=r.read().game;
  assert.deepEqual(game.lootDeck,scenario.stock);
  assert.deepEqual(game.inventory.Rowan,[]);
 };
 assert.equal((await r.rowan.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',request)).type,'MECHANICS_COMMAND_REJECTED');
 unclaimed();
 const resolved=await r.rowan.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621});
 assert.equal(resolved.type,'EXPLORATION_COMMAND_ACK',resolved.data.reason);
 assert.equal(resolved.data.result.firstVisitCache1061.stage,'ready');
 const goldAfterEncounter=r.read().game.gold;
 assert.equal((await r.aldric.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',request)).type,'MECHANICS_COMMAND_REJECTED');
 assert.equal((await r.rowan.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',{...request,encounterSerial33621:0})).type,'MECHANICS_COMMAND_REJECTED');
 fs.mkdirSync(r.file+'.tmp');
 try{assert.match((await r.rowan.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',request)).data.reason,/could not be saved/);}
 finally{fs.rmdirSync(r.file+'.tmp');}
 unclaimed();
 const result=await r.rowan.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',request);
 assert.equal(result.type,'MECHANICS_COMMAND_ACK',result.data.reason);
 const reward=result.data.result.reward;
 assert.deepEqual({...reward,itemIds:reward.itemIds.slice().sort()},
  {name:'Ancient Dragon Hoard',choice:scenario.choice,itemIds:scenario.itemIds});
 assert.equal((await r.rowan.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',request)).data.duplicate,true);
 const snapshot=(await r.aldric.canonical()).data.game;
 assert.deepEqual(snapshot.inventory.Rowan.slice().sort((a,b)=>a.id.localeCompare(b.id)),scenario.held);
 assert.deepEqual(snapshot.inventory.Aldric,[]);
 assert.deepEqual(snapshot.lootDeck,scenario.remaining);
 assert.equal(snapshot.heroRuntimeStates.Rowan.actions,1);
 assert.equal(snapshot.gold,goldAfterEncounter);
 const token=r.rowan.messages.find(message=>message.type==='REJOIN_CREDENTIAL').data.token;

 await r.restart();
 const rowan=await r.join('Rowan',token);
 const restored=(await rowan.canonical()).data.game;
 assert.deepEqual(restored.firstVisitCaches1061,snapshot.firstVisitCaches1061);
 assert.deepEqual(restored.inventory,snapshot.inventory);
 assert.deepEqual(restored.lootDeck,snapshot.lootDeck);
 assert.equal((await rowan.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',{...request,id:'repeat-new-id'})).type,'MECHANICS_COMMAND_REJECTED');
 t.diagnostic(JSON.stringify({quest:'Q034',approach:'L094',site:'L050',encounter:encounter.id,
  choice:scenario.choice,awarded:scenario.itemIds,physicalStockAfter:restored.lootDeck,hero:'Rowan',restarted:true}));
});

for(const [feature,option,mover] of [['L052',0,'Rowan'],['L207',0,'Rowan'],['L219',1,'Aldric']]){
 test(`Room ${feature} settles the exact Bulky Move Action once with its proper payer`,{timeout:15000},async t=>{
  const F=require('../public/first-visit-rules-v1061.js'),S=require('../public/status-rules-33627.js');
  const Tower=require('../public/tower-shield-1061.js'),movedByAlly=mover==='Aldric';
  const r=await cacheRoom(t,feature,[],[],[],null,g=>{
   const lane={terrain:'Road',type:'Road',can:['Road'],revealed:true,revealResolved:true,enemies:[]};
   g.tiles={'0,0':{id:feature,name:'Named First Visit',...lane,edges:{E:1},traits:feature==='L207'?['Difficult Terrain']:[],
    ...(feature==='L052'?{royalHighwayRound1063:1}:{})},
    '1,0':{id:'L003',name:'Adjacent Road',...lane,edges:{W:1},visited:true}};
   Object.assign(g.heroRuntimeStates.Rowan,{x:0,y:0,actions:3});g.actions=3;g.hero={x:1,y:0};
   (g.equipped[mover]??={}).Shield='EQ079';
   if(feature==='L207')g.equipped[mover].Armor='EQ091';
   g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:'Rowan',
    actions:{Rowan:3,Aldric:3},started:{Rowan:true,Aldric:true},startSeqByHero:{Rowan:1,Aldric:1},passed:{Rowan:false,Aldric:true},seq:4};
   S.heroStart(g,'Rowan');assert.equal(F.entry(g,'0,0','Rowan'),true);
  });
  const choose={id:`choose-${feature}`,feature,action:'choose',option,target:'Rowan'};
  assert.equal((await r.aldric.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',choose)).type,'MECHANICS_COMMAND_REJECTED');
  const offered=await r.rowan.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',choose);
  assert.equal(offered.type,'MECHANICS_COMMAND_ACK',offered.data.reason);
  assert.match(offered.data.result.pending.options[0],feature==='L207'?/2 additional Actions/:/1 (?:extra|additional) Action/);
  const finish={id:`finish-${feature}`,feature,action:'pick',indices:[0]};
  fs.mkdirSync(r.file+'.tmp');
  assert.match((await r.rowan.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',finish)).data.reason,/First Visit Move could not be saved/);
  const unchanged=r.read().game;
  assert.equal(unchanged.heroRuntimeStates.Rowan.actions,3);assert.equal(unchanged.actions,3);
  assert.equal(unchanged.heroRuntimeStates.Rowan.x,0);assert.equal(unchanged.hero.x,1);
  fs.rmdirSync(r.file+'.tmp');
  const paid=await r.rowan.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',finish);
  assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
  assert.deepEqual(paid.data.result.fvMove,{hero:mover,from:movedByAlly?'1,0':'0,0',to:movedByAlly?'0,0':'1,0'});
  const saved=(await r.aldric.canonical()).data.game;
  assert.equal(saved.heroRuntimeStates.Rowan.actions,feature==='L207'?1:2);
  assert.equal(saved.actions,movedByAlly?2:3);
  assert.equal(S.moveActionsUsed(saved,mover,'Rowan'),feature==='L207'?2:1);
  assert.equal(Tower.cost(saved,mover,'Rowan'),0);
  assert.equal((await r.rowan.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',finish)).data.duplicate,true);
  if(movedByAlly){
   await r.restart();const peer=await r.join('Aldric'),restored=(await peer.canonical()).data.game;
   assert.deepEqual(restored.towerShieldMoves1061,saved.towerShieldMoves1061);
   assert.equal(restored.actions,2);assert.equal(restored.hero.x,0);
  }
 });
}


test('Saint’s Icon room use is owner-bound, rolls back failed saves, and replays the same receipt after restart',{timeout:20000},async t=>{
 const room=await cacheRoom(t,'L059',[],['LT153'],[loot('LT144',1)],null,g=>{
  Object.assign(g.campaign,{currentQuest:'Q013',activeEvent:'WE005',questStatus:{Q013:'Available'}});
  g.tiles['1,0']={id:'L059',name:'Roadside Shrine',terrain:'Meadow',traits:['Sacred'],revealed:true,visited:true,edges:{W:true},enemies:[]};
  g.hero={x:1,y:0};
  g.conditions=['Poisoned','Weakened','Blessed'];
  g.heroRuntimeStates.Rowan.conditions=['Inspired'];
 });
 const choose={id:'USE-SAINT-ICON',itemKey:'loot:LT144',targetHero:'Aldric'};
 const peerDenied=await room.aldric.rpc('MECHANICS_COMMAND','USE_SAINT_ICON_1061',choose);
 assert.equal(peerDenied.type,'MECHANICS_COMMAND_REJECTED');
 const offsite=await room.rowan.rpc('MECHANICS_COMMAND','USE_SAINT_ICON_1061',choose);
 assert.equal(offsite.type,'MECHANICS_COMMAND_REJECTED');
 assert.equal(room.read().game.saintIconUse1061,undefined);
 assert.equal((await room.rowan.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1})).type,'TURN_COMMAND_ACK');
 const relocated=await room.rowan.rpc('HERO_COMMAND',null,{changes:[{hero:'Rowan',to:{x:1,y:0}}]});
 assert.equal(relocated.type,'HERO_COMMAND_ACK',relocated.data.reason);
 await room.rowan.canonical();
 const before=room.read().game;
 assert.deepEqual(before.conditions,['Poisoned','Weakened','Blessed']);
 const tempSave=room.file+'.tmp';fs.mkdirSync(tempSave);
 try{
  const unsaved=await room.rowan.rpc('MECHANICS_COMMAND','USE_SAINT_ICON_1061',choose);
  assert.equal(unsaved.type,'MECHANICS_COMMAND_REJECTED');
  assert.match(unsaved.data.reason,/could not be saved/);
  const canonical=(await room.aldric.canonical()).data.game;
  assert.deepEqual(canonical.conditions,before.conditions);
  assert.equal(canonical.saintIconUse1061,undefined);
 }finally{fs.rmdirSync(tempSave)}
 const used=await room.rowan.rpc('MECHANICS_COMMAND','USE_SAINT_ICON_1061',choose);
 assert.equal(used.type,'MECHANICS_COMMAND_ACK',used.data.reason);
 assert.deepEqual(used.data.result.removed,['Poisoned','Weakened']);
 assert.equal(used.data.result.cost,0);
 const after=room.read().game;
 assert.deepEqual(after.conditions,['Blessed']);
 assert.deepEqual(after.inventory.Rowan,before.inventory.Rowan);
 assert.deepEqual(after.lootDeck,before.lootDeck);
 assert.equal(after.heroRuntimeStates.Rowan.actions,before.heroRuntimeStates.Rowan.actions);
 const exact=await room.aldric.canonical(),stale=structuredClone(exact.data);
 delete stale.game.saintIconUse1061;
 stale.game.conditions=before.conditions;
 await room.aldric.wait(room.aldric.send('GAME_PATCH_3322',{baseRevision:exact.revision,state:stale}),m=>m.type==='STATE');
 assert.deepEqual(room.read().game.saintIconUse1061,after.saintIconUse1061);
 assert.deepEqual(room.read().game.conditions,['Blessed']);
 await room.restart();
 const owner=await room.join('Rowan');
 const replay=await owner.rpc('MECHANICS_COMMAND','USE_SAINT_ICON_1061',choose);
 assert.equal(replay.type,'MECHANICS_COMMAND_ACK',replay.data.reason);
 assert.equal(replay.data.duplicate,true);
 assert.deepEqual(replay.data.result,used.data.result);
 const different=await owner.rpc('MECHANICS_COMMAND','USE_SAINT_ICON_1061',{...choose,targetHero:'Rowan'});
 assert.equal(different.type,'MECHANICS_COMMAND_REJECTED');
 assert.deepEqual(room.read().game.saintIconUse1061,after.saintIconUse1061);
});


test('Old Battlefield rolls Forgotten Relics only after its entered combat and transfers the stocked Banner once', {timeout:20000},async t=>{
 const sealed={id:'LT142',qty:1,sealed:true},stock=['LT142','LT041',sealed];
 const room=await cacheRoom(t,'L039',[cacheCombat],stock,[],null,null,{battlefieldRoll:3});
 const entered=await room.enter();
 assert.equal(entered.card.id,'EN001');
 assert.equal(entered.severity,1,'The Location Level does not change the Encounter Severity');
 const resolved=await room.rowan.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{
  encounterSerial33621:entered.encounterSerial33621,spawnedEnemies:[cacheSpawn('battlefield-raider')]
 });
 assert.equal(resolved.type,'EXPLORATION_COMMAND_ACK',resolved.data.reason);
 const bound=resolved.data.result.firstVisitCache1061;
 assert.equal(bound.stage,'waiting');
 assert.deepEqual(room.read().game.lootDeck,stock);
 assert.deepEqual(room.read().game.inventory.Rowan,[]);
 const payment=await room.rowan.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true});
 assert.equal(payment.type,'TURN_COMMAND_ACK',payment.data.reason);
 const death={id:'DEFEAT-BATTLEFIELD-RAIDER',changes:[{enemyId:bound.enemyIds[0],hpDelta:-2,remove:true}]};
 const receivedAt=room.aldric.messages.length;
 const combat=await room.rowan.rpc('COMBAT_COMMAND',null,death);
 assert.equal(combat.type,'COMBAT_COMMAND_ACK',combat.data.reason);
 const awarded=room.read().game;
 const receipt=awarded.firstVisitCaches1061.entries.L039;
 assert.equal(receipt.stage,'resolved');
 assert.deepEqual(receipt.reward,{name:'Forgotten Relics',roll:3,kind:'loot',itemIds:['LT142'],recipient:'Rowan'});
 assert.deepEqual(awarded.lootDeck,['LT041',sealed]);
 assert.deepEqual(awarded.inventory.Rowan,[loot('LT142',1)]);
 assert.deepEqual(awarded.inventory.Aldric,[]);
 assert.equal(awarded.tiles['1,0'].searchCount,0);
 assert.equal(awarded.firstVisit1061.entries.L039.stage,'ready');
 await room.aldric.wait(receivedAt,packet=>packet.type==='RESOURCE_STATE'&&packet.data.resources.inventory.Rowan.some(row=>row.id==='LT142'));
 const revisit=await room.rowan.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',cacheDraw);
 assert.equal(revisit.type,'EXPLORATION_COMMAND_REJECTED');
 await room.rowan.rpc('COMBAT_COMMAND',null,death);
 await room.restart();
 const rejoined=await room.join('Rowan'),saved=(await rejoined.canonical()).data.game;
 for(const field of ['lootDeck','inventory','firstVisitCaches1061','firstVisit1061'])assert.deepEqual(saved[field],awarded[field],field);
});

test('Q004 room Hunt opens the local armor defenses and transfers stocked Talon and Feathers after the paid Owlbear defeat',{timeout:20000},async t=>{
 const world=require('../public/enemy-world-v1074.js'),stats=require('../public/enemy-hero-attack-v1074.js');
 const sealed={id:'LT090',qty:1,sealed:true},stock=['LT089','LT089','LT090','LT089','LT031',sealed];
 const coat={name:'Hidden',sourceId:'EQ084'};
 const r=await cacheRoom(t,'L022',[],stock,[],null,g=>{
  Object.assign(g.campaign,{currentQuest:'Q004',activeEvent:'WE002',questStatus:{Q004:'Available'}});
  Object.assign(g.tiles['1,0'],{name:'Hidden Grove',terrain:'Forest',type:'Grove',visited:true,enc:false,revealed:true});
  g.heroRuntimeStates.Rowan.x=1;g.hero.x=1;g.conditions=[coat];
  Object.assign(g.equipped.Rowan,{Weapon:'EQ008',Armor:'EQ138'});
  g.equipped.Aldric.Armor='EQ084';
 });
 const {rowan,aldric}=r,begin={id:'begin-owlbear-hunt',tileKey:'1,0'};
 assert.equal((await aldric.rpc('MECHANICS_COMMAND','Q004_OWLBEAR_HUNT_1061',begin)).type,'MECHANICS_COMMAND_REJECTED');
 const guardField=world.closeGuardField,before=(await aldric.canonical()).data.game;
 assert.deepEqual(before.conditions,[coat]);
 fs.mkdirSync(r.file+'.tmp');
 try{
  const refused=await rowan.rpc('MECHANICS_COMMAND','Q004_OWLBEAR_HUNT_1061',begin);
  assert.equal(refused.type,'MECHANICS_COMMAND_REJECTED');
  assert.match(refused.data.reason,/could not be saved/);
  const rolledBack=(await aldric.canonical()).data.game;
  assert.deepEqual(rolledBack.conditions,[coat]);
  assert.deepEqual(rolledBack.tiles['1,0'].enemies,[]);
  assert.equal(rolledBack[guardField],undefined);
  assert.equal(rolledBack.owlbearHunt1061,undefined);
  assert.deepEqual(rolledBack.lootDeck,stock);
 }finally{fs.rmdirSync(r.file+'.tmp');}
 const started=await rowan.rpc('MECHANICS_COMMAND','Q004_OWLBEAR_HUNT_1061',begin);
 assert.equal(started.type,'MECHANICS_COMMAND_ACK',started.data.reason);
 assert.equal(started.data.result.cost,0);
 const initial=r.read().game;
 assert.deepEqual(initial.lootDeck,stock);
 const [owlbear]=initial.tiles['1,0'].enemies;
 assert.equal(world.enemyId(owlbear),'E028');assert.equal(owlbear.hp,18);
 assert.equal(world.closeGuardArmor(initial,'Rowan',owlbear),1);
 assert.equal(world.closeGuardArmor(initial,'Aldric',owlbear),0);
 assert.deepEqual(initial.conditions,[]);
 assert.equal(initial.heroRuntimeStates.Rowan.actions,before.heroRuntimeStates.Rowan.actions);
 assert.equal(initial.campaign.owlbearHuntVictory1061,undefined);
 const hunt=initial.owlbearHunt1061,peerAt=aldric.messages.length;
 assert.equal(owlbear.enemyUid1074,hunt.uid);
 assert.deepEqual((await aldric.canonical()).data.game[guardField],initial[guardField]);
 let lethal;
 for(let strike=0;strike<3;strike++){
  const paid=await rowan.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true});
  assert.equal(paid.type,'TURN_COMMAND_ACK',paid.data.reason);
  const trial=structuredClone((await rowan.canonical()).data.game);
  const enemy=trial.tiles['1,0'].enemies.find(row=>row.enemyUid1074===hunt.uid);
  const beforeHp=enemy.hp,beforeState=structuredClone(enemy.enemyState1074||{});
  const attack={eventId:`owlbear-basic-${strike}`,attackerId:'Rowan',isAttack:true,melee:true,weaponAttack:true,damageType:'Physical'};
  const value=stats.resolve(trial,'Rowan',{key:'1,0'},{primaryWeaponOnly:true,enemy}).attackValue;
  const incoming=Math.max(0,value-world.effectiveEnemyArmor(trial,enemy,attack));
  const hit=world.damageEnemy(trial,enemy,incoming,attack);
  const enemyId=enemy.roomEnemyId3301;
  const command={id:attack.eventId,sourceHash1074:world.C.source.sha256,
   changes:[{enemyId,hpDelta:-hit.damage,...(hit.defeated?{remove:true}:{})}],
   enemyEvents1074:[{enemyId,attack,beforeState,incoming,afterDamage:hit.damage}]};
  if(hit.defeated){
   fs.mkdirSync(r.file+'.tmp');
   try{
    const refused=await rowan.rpc('COMBAT_COMMAND',null,command);
    assert.equal(refused.type,'COMBAT_COMMAND_REJECTED');
    assert.match(refused.data.reason,/could not be saved/);
    const prior=(await aldric.canonical()).data.game;
    assert.equal(prior.tiles['1,0'].enemies.find(row=>row.roomEnemyId3301===enemyId).hp,beforeHp);
    assert.deepEqual(prior.lootDeck,stock);
    assert.equal(prior.campaign.owlbearHuntVictory1061,undefined);
   }finally{fs.rmdirSync(r.file+'.tmp');}
  }
  const result=await rowan.rpc('COMBAT_COMMAND',null,command);
  assert.equal(result.type,'COMBAT_COMMAND_ACK',result.data.reason);
  if(hit.defeated){lethal=command;break;}
 }
 assert.ok(lethal,'The paid Attacks defeated the Hunt’s bound Owlbear.');
 const after=(await aldric.canonical()).data.game;
 const receipt=after.campaign.owlbearHuntVictory1061;
 assert.deepEqual(receipt,{instance:after.campaign.instanceId32537,uid:hunt.uid,tileKey:'1,0',hero:'Rowan',round:1,
  itemId:'LT089',quantity:3,talon:{hero:'Rowan',itemId:'LT090',quantity:1}});
 assert.deepEqual(after.inventory.Rowan,[loot('LT089',3),loot('LT090',1)]);
 assert.deepEqual(after.inventory.Aldric,[]);
 assert.deepEqual(after.lootDeck,['LT031',sealed]);
 await aldric.wait(peerAt,packet=>packet.type==='RESOURCE_STATE'&&packet.data.resources.inventory.Rowan.some(row=>row.id==='LT090'));
 assert.equal((await rowan.rpc('COMBAT_COMMAND',null,lethal)).data.duplicate,true);
 await r.restart();
 const peer=await r.join('Aldric'),saved=(await peer.canonical()).data.game;
 assert.deepEqual(saved.campaign.owlbearHuntVictory1061,receipt);
 assert.deepEqual(saved.inventory,after.inventory);
 assert.deepEqual(saved.lootDeck,after.lootDeck);
 assert.deepEqual(saved[guardField],initial[guardField]);
});

test('L024 paid First Visit gives its owner one source-matched Corrupted Totem Core across restart',{timeout:20000},async t=>{
 const printed=require('../public/encounter-deck-rules-33624.js').catalog({}).find(card=>card.id==='EN030');
 const stock=['LT095','LT100'];
 const r=await cacheRoom(t,'L024',[{...printed,fixedSeverity:4}],stock,[],null,g=>{
  Object.assign(g.campaign,{currentQuest:'Q006',activeEvent:'WE002',questStatus:{Q006:'Available'}});
 });
 const pending=await r.enter(),encounterSerial33621=pending.encounterSerial33621;
 assert.equal(pending.severity,4);
 const request={id:'TAKE-THE-RITUAL-CORE',feature:'L024',action:'altar',option:'loot',encounterSerial33621};
 const claim=(owner,command=request)=>owner.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',command);
 assert.equal((await claim(r.rowan)).type,'MECHANICS_COMMAND_REJECTED');
 const finished=await r.rowan.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621,encounterChoices1070:{rest:'decline'}});
 assert.equal(finished.type,'EXPLORATION_COMMAND_ACK',finished.data.reason);
 assert.equal(finished.data.result.firstVisitCache1061.stage,'ready');
 assert.equal((await claim(r.aldric)).type,'MECHANICS_COMMAND_REJECTED');
 assert.equal((await claim(r.rowan,{...request,encounterSerial33621:0})).type,'MECHANICS_COMMAND_REJECTED');
 const before=r.read().game,blocker=r.file+'.tmp';fs.mkdirSync(blocker);
 try{
  assert.match((await claim(r.rowan)).data.reason,/Desecrated Altar reward could not be saved/);
  assert.deepEqual(r.read().game.lootDeck,stock);
  assert.equal(r.read().game.firstVisitCaches1061.entries.L024.stage,'ready');
 }finally{fs.rmdirSync(blocker)}
 const accepted=await claim(r.rowan);
 assert.equal(accepted.type,'MECHANICS_COMMAND_ACK',accepted.data.reason);
 assert.deepEqual(accepted.data.result.reward,{name:'Desecrated Altar',choice:'loot',itemIds:['LT095']});
 const after=(await r.aldric.canonical()).data.game;
 assert.deepEqual(after.lootDeck,['LT100']);
 assert.deepEqual(after.inventory.Rowan,[loot('LT095',1)]);assert.deepEqual(after.inventory.Aldric,[]);
 assert.equal(after.heroRuntimeStates.Rowan.actions,before.heroRuntimeStates.Rowan.actions);
 assert.equal(after.firstVisitCaches1061.entries.L024.stage,'resolved');
 assert.equal((await claim(r.rowan)).data.duplicate,true);
 assert.equal((await claim(r.rowan,{...request,id:'second-ritual-core'})).type,'MECHANICS_COMMAND_REJECTED');
 await r.restart();
 const peer=await r.join('Aldric'),restored=(await peer.canonical()).data.game;
 for(const field of ['firstVisitCaches1061','lootDeck','inventory'])assert.deepEqual(restored[field],after[field]);
});

test('Ritual Circle commits Q006 Dark Ritual once per room round and charges the Hero who disrupts it',{timeout:30000},async t=>{
 const printed=require('../public/encounter-deck-rules-33624.js').catalog({}).find(card=>card.id==='EN018');
 const stock=['LT095','LT100'];
 const search={id:'SD002',name:'Forgotten Coin Purse',elig:['Any'],text:'Gain 15 Gold.'};
 const r=await cacheRoom(t,'L024',[{...printed,fixedSeverity:4}],stock,[],null,g=>{
  Object.assign(g.campaign,{currentQuest:'Q006',activeEvent:'WE002',questStatus:{Q006:'Available'}});
  Object.assign(g.tiles['1,0'],{searchCount:0,searchLimit:1});
  g.searchDeck=[search];
 });
 const {rowan,aldric}=r;
 const pending=await r.enter();
 assert.equal(pending.card.id,'EN018');
 const encounterSerial33621=pending.encounterSerial33621;
 const shaman={tileKey:'1,0',clientSpawnId:'altar-shaman',enemy:{
  workbookId:'E005',type:'E005',name:'Goblin Shaman',hp:5,max:5,armor:1,conditions:[]
 }};
 const resolved=await rowan.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621,spawnedEnemies:[shaman]});
 assert.equal(resolved.type,'EXPLORATION_COMMAND_ACK',resolved.data.reason);
 const finishRound=async round=>{
  const pass=await rowan.rpc('TURN_COMMAND','PASS',{round});
  assert.equal(pass.type,'TURN_COMMAND_ACK',pass.data.reason);
  const peer=await aldric.rpc('TURN_COMMAND','CLAIM_TURN',{round});
  assert.equal(peer.type,'TURN_COMMAND_ACK',peer.data.reason);
  const at=rowan.messages.length;
  assert.equal((await aldric.rpc('TURN_COMMAND','PASS',{round})).type,'TURN_COMMAND_ACK');
  const job=(await rowan.wait(at,m=>m.type==='ROUND_RESOLVE')).data;
  const state=structuredClone((await rowan.canonical()).data);
  Object.assign(state.game,{round:round+1,phase:'Hero Phase',passedHeroes32521:{}});
  Object.assign(state.game.tiles['1,0'],{ritualTokens:0,ritualRound1061:round});
  const packet={token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,fromRound:job.round,state};
  const resolve=()=>rowan.wait(rowan.send('ROUND_RESOLVE_RESULT',packet),m=>/^ROUND_RESOLVE_(?:ACK|REJECTED)$/.test(m.type));
  const done=await resolve();
  assert.equal(done.type,'ROUND_RESOLVE_ACK',done.data.reason);
  assert.equal((await resolve()).type,'ROUND_RESOLVE_REJECTED');
  const claim=await rowan.rpc('TURN_COMMAND','CLAIM_TURN',{round:round+1});
  assert.equal(claim.type,'TURN_COMMAND_ACK',claim.data.reason);
  return r.read().game.tiles['1,0'];
 };
 const first=await finishRound(1);
 assert.equal(first.ritualTokens,1);
 assert.equal(first.ritualRound1061,1);
 assert.equal(first.enemies.filter(enemy=>enemy.workbookId==='E001').length,0);
 const second=await finishRound(2);
 assert.equal(second.ritualTokens,2);
 const third=await finishRound(3);
 assert.equal(third.ritualTokens,0);
 assert.equal(third.enemies.filter(enemy=>enemy.workbookId==='E001'&&enemy.hp>0).length,1);
 assert.equal(third.enemies.filter(enemy=>enemy.workbookId==='E005'&&enemy.hp>0).length,1);
 const fourth=await finishRound(4);
 assert.equal(fourth.ritualTokens,1);
 const blocked=await rowan.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{round:5,tileKey:'1,0',eligibleCardIds:['SD002']});
 assert.match(blocked.data.reason,/Remove all Ritual Tokens before Searching/);
 assert.deepEqual(r.read().game.searchDeck,[search]);
 const altar=await rowan.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',{round:5,feature:'L024',action:'altar',option:'loot',encounterSerial33621});
 assert.equal(altar.type,'MECHANICS_COMMAND_REJECTED');
 assert.deepEqual(r.read().game.lootDeck,stock);
 const action={round:5,id:'PAID-DISRUPT-RITUAL',feature:'L024',action:'disrupt-ritual'};
 const disrupt=owner=>owner.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',action);
 const before=r.read().game.heroRuntimeStates.Rowan.actions;
 assert.equal((await disrupt(aldric)).type,'MECHANICS_COMMAND_REJECTED');
 const blocker=r.file+'.tmp';fs.mkdirSync(blocker);
 try{
  assert.match((await disrupt(rowan)).data.reason,/The Ritual Circle choice could not be saved/);
  assert.equal(r.read().game.tiles['1,0'].ritualTokens,1);
  assert.equal(r.read().game.heroRuntimeStates.Rowan.actions,before);
 }finally{fs.rmdirSync(blocker)}
 const paid=await disrupt(rowan);
 assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
 assert.deepEqual(paid.data.result,{resolved:true,cost:1,ritualTokens:0,patchChanged:true});
 assert.equal(r.read().game.heroRuntimeStates.Rowan.actions,before-1);
 assert.equal((await disrupt(rowan)).data.duplicate,true);
 assert.equal(r.read().game.heroRuntimeStates.Rowan.actions,before-1);
 await r.restart();
 const peer=await r.join('Aldric'),saved=(await peer.canonical()).data.game;
 assert.equal(saved.tiles['1,0'].ritualTokens,0);
 assert.equal(saved.tiles['1,0'].ritualRound1061,4);
 assert.equal(saved.heroRuntimeStates.Rowan.actions,before-1);
});

for(const use of ['craft','sale'])test(`LT092 earns its physical Fetish from the Q006 Altar for ${use==='craft'?'CR167':'ordinary sale'}`,{timeout:20000},async t=>{
 const crafted=require('../public/downtime-rules-33622.js');
 const printed=require('../public/encounter-deck-rules-33624.js').catalog({}).find(card=>card.id==='EN018');
 const materials=['LT092','LT070','LT069'];
 const otherMaterials=materials.slice(1).map(id=>loot(id,1)),stock=['LT092','LT100'];
 const r=await cacheRoom(t,'L024',[{...printed,fixedSeverity:4}],stock,otherMaterials,null,g=>{
  Object.assign(g.campaign,{currentQuest:'Q006',activeEvent:'WE002',questStatus:{Q006:'Available'},professionMastery3280:{Enchanting:4},
   masterworksDowntime1061:true,masterworksDowntimeAuthority1061:g.campaign.instanceId32537});
  g.gold=100;
 });
 const {rowan,aldric}=r;
 const entered=await r.enter();
 const encounterSerial33621=entered.encounterSerial33621;
 const opened=await rowan.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621,spawnedEnemies:[{
  tileKey:'1,0',clientSpawnId:'cr167-goblin-shaman',enemy:{workbookId:'E005',type:'E005',name:'Goblin Shaman',hp:5,max:5,armor:1,conditions:[]}
 }]});
 assert.equal(opened.type,'EXPLORATION_COMMAND_ACK',opened.data.reason);
 const altarRequest={id:'EARN-PHYSICAL-FETISH',feature:'L024',action:'altar',option:'loot',encounterSerial33621};
 const claim=owner=>owner.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',altarRequest);
 assert.equal((await claim(rowan)).type,'MECHANICS_COMMAND_REJECTED');
 const prepared=r.read().game,noDefeat=structuredClone(prepared);
 const recipe=crafted.recipe('CR167');
 assert.deepEqual([recipe.profession,recipe.tier,recipe.tool,recipe.actions,recipe.gold,recipe.result],
  ['Enchanting','III','Enchanting Table',4,45,'Shaman Ward Token']);
 noDefeat.campaign.downtime=true;
 noDefeat.hero={x:0,y:0};
 Object.assign(noDefeat.heroRuntimeStates.Rowan,{x:0,y:0});
 assert.equal(crafted.act(noDefeat,'Rowan','Craft').error,undefined);
 assert.match(crafted.craftState(noDefeat,'Rowan','CR167').error,/Unlock: Defeat a Goblin Shaman/);
 noDefeat.campaign.defeatedEnemyNames=['Goblin High Shaman'];
 assert.match(crafted.craftState(noDefeat,'Rowan','CR167').error,/Unlock: Defeat a Goblin Shaman/);
 const shaman=prepared.tiles['1,0'].enemies.find(enemy=>enemy.workbookId==='E005');
 const action=await rowan.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true});
 assert.equal(action.type,'TURN_COMMAND_ACK',action.data.reason);
 const world=require('../public/enemy-world-v1074.js');
 const trial=structuredClone((await rowan.canonical()).data.game),target=world.find(trial,shaman.roomEnemyId3301).en;
 const beforeState=structuredClone(target.enemyState1074||{});
 const attack={eventId:'CR167-SHAMAN-DEFEAT',attackerId:'Rowan',isAttack:true,ranged:false,melee:true,damageType:'Physical'};
 const hit=world.damageEnemy(trial,target,5,attack);
 assert.equal(hit.defeated,true);
 const event={enemyId:shaman.roomEnemyId3301,incoming:5,attack,beforeState,afterDamage:hit.damage};
 const lethal=await rowan.rpc('COMBAT_COMMAND',null,{changes:[{enemyId:event.enemyId,hpDelta:-5,remove:true}],enemyEvents1074:[event],sourceHash1074:world.C.source.sha256});
 assert.equal(lethal.type,'COMBAT_COMMAND_ACK',lethal.data.reason);
 const clear=r.read().game;
 assert.deepEqual(clear.campaign.defeatedEnemyNames,['Goblin Shaman']);
 assert.deepEqual(clear.lootDeck,stock);
 assert.deepEqual(clear.inventory.Rowan,otherMaterials);
 assert.equal(clear.gold,125,'The Encounter itself awards only its printed Gold.');
 assert.equal(clear.firstVisitCaches1061.entries.L024.stage,'ready');
 assert.equal((await claim(aldric)).type,'MECHANICS_COMMAND_REJECTED');
 const blocker=r.file+'.tmp';fs.mkdirSync(blocker);
 try{
  assert.match((await claim(rowan)).data.reason,/Desecrated Altar reward could not be saved/);
  assert.deepEqual(r.read().game.lootDeck,stock);
  assert.deepEqual(r.read().game.inventory.Rowan,otherMaterials);
 }finally{fs.rmdirSync(blocker)}
 const claimed=await claim(rowan);
 assert.equal(claimed.type,'MECHANICS_COMMAND_ACK',claimed.data.reason);
 assert.deepEqual(claimed.data.result.reward,{name:'Desecrated Altar',choice:'loot',itemIds:['LT092']});
 const earned=(await aldric.canonical()).data.game;
 assert.deepEqual(earned.lootDeck,['LT100']);
 assert.deepEqual(earned.inventory.Rowan,[...otherMaterials,loot('LT092',1)]);
 assert.deepEqual(earned.inventory.Aldric,[]);
 assert.equal(earned.heroRuntimeStates.Rowan.actions,clear.heroRuntimeStates.Rowan.actions);
 assert.equal((await claim(rowan)).data.duplicate,true);
 assert.equal((await rowan.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await aldric.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const waitForPhase=rowan.messages.length;
 assert.equal((await aldric.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await rowan.wait(waitForPhase,packet=>packet.type==='ROUND_RESOLVE')).data;
 const phase=structuredClone((await rowan.canonical()).data);
 Object.assign(phase.game,{round:2,phase:'Hero Phase',passedHeroes32521:{}});
 const finish=rowan.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,fromRound:1,state:phase});
 const advanced=await rowan.wait(finish,packet=>/^ROUND_RESOLVE_(?:ACK|REJECTED)$/.test(packet.type));
 assert.equal(advanced.type,'ROUND_RESOLVE_ACK',advanced.data.reason);
 assert.equal((await rowan.rpc('TURN_COMMAND','CLAIM_TURN',{round:2})).type,'TURN_COMMAND_ACK');
 const movePayment=await rowan.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,round:2});
 assert.equal(movePayment.type,'TURN_COMMAND_ACK',movePayment.data.reason);
 const moved=await rowan.rpc('HERO_COMMAND',null,{round:2,changes:[{hero:'Rowan',to:{x:0,y:0}}]});
 assert.equal(moved.type,'HERO_COMMAND_ACK',moved.data.reason);
 const active=await rowan.canonical(),c=active.data.game.campaign;
 const retreat={id:'cr167-retreat',baseRevision:active.revision,questEpoch33626:active.data.game.questTransitionAuthority33626?.epoch||0,
  campaignId:c.instanceId32537,event:c.activeEvent,quest:c.currentQuest,day:c.day};
 const restart=await rowan.wait(rowan.send('QUEST_RETREAT_1061',retreat),packet=>/^QUEST_RETREAT_1061_(?:ACK|REJECTED)$/.test(packet.type));
 assert.equal(restart.type,'QUEST_RETREAT_1061_ACK',restart.data.reason);
 const downtime=(await rowan.canonical()).data.game,token=crafted.token(downtime);
 if(use==='sale'){
  const resource=(await rowan.wait(rowan.send('REQUEST_RESOURCE_STATE',{}),m=>m.type==='RESOURCE_STATE')).data;
  const {goldLedger1067,lore,evidence,partyResources1058,...resources}=structuredClone(resource.resources);
  resources.inventory.Rowan=resources.inventory.Rowan.filter(item=>item.id!=='LT092');
  const sell=(id,price)=>rowan.rpc('RESOURCE_COMMAND',null,{id,round:resource.round,
   questEpoch33626:downtime.questTransitionAuthority33626?.epoch||0,baseSeq:resource.seq,
   resources:{...resources,gold:resource.resources.gold+price}});
  assert.equal((await sell('WRONG-FETISH-PRICE',26)).type,'RESOURCE_COMMAND_REJECTED');
  const accepted=await sell('SELL-EARNED-FETISH',25);
  assert.equal(accepted.type,'RESOURCE_COMMAND_ACK',accepted.data.reason);
  assert.equal((await sell('SELL-EARNED-FETISH',25)).data.duplicate,true);
  const settled=(await aldric.canonical()).data.game;
  assert.equal(settled.gold,downtime.gold+25);
  assert.equal(settled.heroRuntimeStates.Rowan.actions,downtime.heroRuntimeStates.Rowan.actions);
  assert.deepEqual(settled.inventory.Rowan,otherMaterials);
  await r.restart();
  const peer=await r.join('Aldric'),saved=(await peer.canonical()).data.game;
  for(const field of ['lootDeck','inventory','gold'])assert.deepEqual(saved[field],settled[field],field);
  return;
 }
 const started=await rowan.rpc('DOWNTIME_COMMAND','ACTIVITY',{token,type:'Craft'});
 assert.equal(started.type,'DOWNTIME_COMMAND_ACK',started.data.reason);
 const before=r.read().game,underTier=structuredClone(before);
 underTier.campaign.professionMastery3280.Enchanting=2;
 assert.match(crafted.craftState(underTier,'Rowan','CR167').error,/Enchanting Tier III required/);
 const brokenTable=structuredClone(before);
 brokenTable.campaign.facilityChanges={L000:{disabled:['Enchanting Table']}};
 assert.match(crafted.craftState(brokenTable,'Rowan','CR167').error,/Requires Enchanting Table/);
 const request={id:'PAY-CR167-WARD-TOKEN',token,type:'CraftRecipe',recipeId:'CR167'};
 const submit=()=>rowan.rpc('DOWNTIME_COMMAND','CRAFT_RECIPE',request);
 fs.mkdirSync(blocker);
 try{
  const failed=await submit();
  assert.equal(failed.type,'DOWNTIME_COMMAND_REJECTED');
  assert.match(failed.data.reason,/Downtime choice could not be saved/);
  const preserved=r.read().game;
  for(const field of ['lootDeck','lootDiscard','inventory','partyQuestItems','gold'])assert.deepEqual(preserved[field],before[field],field);
 }finally{fs.rmdirSync(blocker)}
 const accepted=await submit();
 assert.equal(accepted.type,'DOWNTIME_COMMAND_ACK',accepted.data.reason);
 assert.equal(accepted.data.result.goldSpent,45);
 assert.deepEqual(accepted.data.result.materials.map(({id,qty})=>[id,qty]),materials.map(id=>[id,1]));
 const settled=(await aldric.canonical()).data.game;
 assert.equal(settled.gold,before.gold-45);
 assert.equal(settled.heroRuntimeStates.Rowan.actions,before.heroRuntimeStates.Rowan.actions);
 assert.deepEqual(settled.lootDiscard,[...before.lootDiscard,...materials]);
 assert.deepEqual(settled.inventory.Rowan,[]);
 assert.deepEqual(settled.partyQuestItems,[...before.partyQuestItems,'CRAFT:CR167:Shaman Ward Token']);
 assert.equal((await submit()).data.duplicate,true);
 await r.restart();
 const peer=await r.join('Aldric'),saved=(await peer.canonical()).data.game;
 for(const field of ['lootDiscard','inventory','partyQuestItems','gold'])assert.deepEqual(saved[field],settled[field],field);
});

for(const action of ['disrupt-ritual','unstable-magic'])test(`CR156 authenticates the final Q006 Ritual Token via ${action} and purifies the same Core once`,{timeout:25000},async t=>{
 const firstVisit=require('../public/first-visit-rules-v1061.js'),crafting=require('../public/downtime-rules-33622.js');
 const core=loot('LT095',1),materials=[core,loot('LT070',1),loot('LT059',2)];
 const paid=action==='disrupt-ritual',initialTokens=paid?2:1;
 const r=await cacheRoom(t,'L024',[],['LT100'],materials,null,g=>{
  const instance=g.campaign.instanceId32537;
  Object.assign(g.campaign,{currentQuest:'Q006',activeEvent:'WE002',questStatus:{Q006:'Available'},professionMastery3280:{Enchanting:7},
   masterworksDowntime1061:true,masterworksDowntimeAuthority1061:instance});
  g.gold=100;
  g.heroRuntimeStates.Rowan.x=1;
  const tile=g.tiles['1,0'];
  Object.assign(tile,{ritualTokens:initialTokens,revealed:true,visited:true,enc:false});
  if(!paid)tile.ritualReveal1061={hero:'Rowan',round:1};
 });
 const {rowan,aldric}=r,field=firstVisit.q006PurificationField;
 const patch=async change=>{
  const state=await rowan.canonical(),incoming=structuredClone(state.data);
  change(incoming.game);
  const reply=await rowan.wait(rowan.send('GAME_PATCH_3322',{baseRevision:state.revision,state:incoming}),
   message=>['STATE','GAME_PATCH_REJECTED_3322'].includes(message.type));
  assert.equal(reply.type,'STATE',reply.data.reason);
  return (await aldric.canonical()).data.game;
 };
 const start=await patch(g=>{
  g.campaign[field]={locationId:'L024',tileKey:'1,0',hero:'Rowan',round:1,action,corePurified:true};
  g.tiles['1,0'].ritualTokens=0;
 });
 assert.equal(firstVisit.q006RitualPurification(start),null);
 assert.equal(start.tiles['1,0'].ritualTokens,initialTokens);
 const args={feature:'L024',action,...(!paid?{tileKey:'1,0',remove:true}:{})};
 const remove=(id,client=rowan)=>client.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',{id,...args});
 assert.equal((await remove('wrong-ritual-owner',aldric)).type,'MECHANICS_COMMAND_REJECTED');
 if(paid){
  assert.equal((await remove('first-ritual-token')).data.result.ritualTokens,1);
  assert.equal(firstVisit.q006RitualPurification(r.read().game),null);
 }
 const beforeLast=r.read().game;
 const blocker=r.file+'.tmp';
 fs.mkdirSync(blocker);
 try{
  const refused=await remove('last-ritual-token');
  assert.match(refused.data.reason,/Ritual Circle choice could not be saved/);
  assert.deepEqual(r.read().game,beforeLast);
 }finally{fs.rmdirSync(blocker)}
 const last=await remove('last-ritual-token');
 assert.equal(last.type,'MECHANICS_COMMAND_ACK',last.data.reason);
 assert.equal(last.data.result.ritualTokens,0);
 const receipt={locationId:'L024',tileKey:'1,0',hero:'Rowan',round:1,action};
 const live=(await aldric.canonical()).data.game;
 assert.deepEqual(firstVisit.q006RitualPurification(live),receipt);
 assert.equal(live.campaign.questStatus.Q006,'Available');
 assert.equal(live.heroRuntimeStates.Rowan.actions,start.heroRuntimeStates.Rowan.actions-(paid?2:0));
 assert.deepEqual(live.inventory.Rowan,materials);
 assert.deepEqual(live.lootDeck,['LT100']);
 assert.deepEqual(live.lootDiscard,[]);
 assert.equal((await remove('last-ritual-token')).data.duplicate,true);
 const stale=await patch(g=>{
  delete g.campaign[field];g.tiles['1,0'].ritualTokens=initialTokens;
 });
 assert.deepEqual(firstVisit.q006RitualPurification(stale),receipt);
 assert.equal(stale.tiles['1,0'].ritualTokens,0);
 const current=await rowan.canonical(),c=current.data.game.campaign;
 const retreat={id:'ritual-craft-retreat',baseRevision:current.revision,questEpoch33626:current.data.game.questTransitionAuthority33626?.epoch||0,
  campaignId:c.instanceId32537,event:c.activeEvent,quest:c.currentQuest,day:c.day};
 const downtime=await rowan.wait(rowan.send('QUEST_RETREAT_1061',retreat),packet=>/^QUEST_RETREAT_1061_(?:ACK|REJECTED)$/.test(packet.type));
 assert.equal(downtime.type,'QUEST_RETREAT_1061_ACK',downtime.data.reason);
 const token=crafting.token((await aldric.canonical()).data.game);
 assert.equal((await rowan.rpc('DOWNTIME_COMMAND','ACTIVITY',{token,type:'Craft'})).type,'DOWNTIME_COMMAND_ACK');
 const beforeCraft=r.read().game;
 const closed=structuredClone(beforeCraft);
 closed.campaign.facilityChanges={L000:{disabled:['Sacred Altar']}};
 assert.match(crafting.craftState(closed,'Rowan','CR156').error,/Requires Sacred Altar/);
 const missing=structuredClone(beforeCraft);
 missing.inventory.Rowan=[loot('LT159',1),loot('LT070',1),loot('LT059',2)];
 assert.match(crafting.craftState(missing,'Rowan','CR156').error,/Missing Corrupted Totem Core/);
 const request={id:'purify-existing-core',token,type:'CraftRecipe',recipeId:'CR156'};
 const submit=() => rowan.rpc('DOWNTIME_COMMAND','CRAFT_RECIPE',request);
 fs.mkdirSync(blocker);
 try{
  const refused=await submit();
  assert.match(refused.data.reason,/Downtime choice could not be saved/);
  assert.deepEqual(r.read().game,beforeCraft);
 }finally{fs.rmdirSync(blocker)}
 const crafted=await submit();
 assert.equal(crafted.type,'DOWNTIME_COMMAND_ACK',crafted.data.reason);
 assert.equal(crafted.data.result.goldSpent,60);
 assert.equal(crafted.data.result.resultName,'Corrupted Totem Core — Purified State');
 function verify(state){
  assert.equal(state.gold,beforeCraft.gold-60);
  assert.equal(state.heroRuntimeStates.Rowan.actions,beforeCraft.heroRuntimeStates.Rowan.actions);
  assert.deepEqual(state.inventory.Rowan,[core]);
  assert.deepEqual(state.lootDeck,beforeCraft.lootDeck);
  assert.deepEqual(state.lootDiscard,['LT070','LT059','LT059']);
  assert.deepEqual(firstVisit.q006RitualPurification(state),{...receipt,corePurified:true});
 }
 verify((await aldric.canonical()).data.game);
 verify(r.read().game);
 assert.equal((await submit()).data.duplicate,true);
 assert.match((await rowan.rpc('DOWNTIME_COMMAND','CRAFT_RECIPE',{...request,id:'cannot-purify-twice'})).data.reason,/already purified/);
 await r.restart();
 verify((await (await r.join('Aldric')).canonical()).data.game);
});
