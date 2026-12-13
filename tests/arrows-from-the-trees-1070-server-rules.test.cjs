'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),net=require('node:net');
const {spawn}=require('node:child_process'),{once}=require('node:events'),WebSocket=require('ws');
function fixture(){return {partyHeroes:['Aldric','Lyra'],activeHero:'Aldric',hp:14,maxHp:14,actions:0,hero:{x:0,y:0},heroDeck:[],heroHand:[],heroDiscard:[],conditions:[],lyra:{hp:8,maxHp:8,actions:0,x:0,y:0,conditions:[]},lyraDeck:[],lyraHand:[],lyraDiscard:[],round:1,phase:'Hero Phase',gold:37,reputation:0,inventory:{Aldric:[],Lyra:[]},equipped:{Aldric:{Weapon:'EQ003',Armor:'EQ086',Accessory:[]},Lyra:{Weapon:'EQ037',Armor:'EQ082',Accessory:[]}},lootDeck:['LT001'],lootDiscard:[],equipmentDecks:{Common:[]},partyQuestItems:[],xp:{Aldric:0,Lyra:0},levels:{Aldric:1,Lyra:1},tiles:{'0,0':{id:'L000',name:'Stonebrook',visited:true,enemies:[{id:'E001',type:'Raider',name:'Last Encounter Raider',hp:1,maxHp:4,armor:0,conditions:[],encounterToken:'COMPLETION-FINAL-ACTION'}]}},activeEncounter320:{token:'COMPLETION-FINAL-ACTION',id:'EN008',name:'Roadside Ambush',severity:7,reward:'15 Gold; Reputation as listed',origin:{x:0,y:0}},campaign:{instanceId32537:'ISOLATED-COMPLETION-33627',currentQuest:'Q002',activeEvent:'WE001',day:1,downtime:false,questStatus:{Q002:'Available'},heroFates:{},q002:{resolved:false,wagons:[]}}}}
async function freePort(){return new Promise((resolve,reject)=>{const s=net.createServer();s.on('error',reject);s.listen(0,'127.0.0.1',()=>{const port=s.address().port;s.close(()=>resolve(port))})})}
async function start(dir,port,{confirmListeningChild=false}={}){
 const source=process.env.ASCENDANCE_ENCOUNTER_COMPLETION_TEST_SERVER||path.resolve(__dirname,'../server.js'),child=spawn(process.execPath,[source],{cwd:path.resolve(__dirname,'..'),env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});let log='';for(const stream of[child.stdout,child.stderr])stream.on('data',s=>log=(log+s).slice(-10000));
 if(confirmListeningChild){
  // An unrelated fixture can answer /health before our child binds the port.
  const readyLine=`running on port ${port}; persistent saves ENABLED at ${dir}`;
  for(let attempt=0;attempt<200;attempt++){
   if(child.exitCode!==null)throw Error(log);
   if(log.includes(readyLine))return child;
   await new Promise(resolve=>setTimeout(resolve,25));
  }
  child.kill();throw Error(log||'The spawned fixture server did not own the listening port.');
 }
 for(let n=0;n<200;n++){if(child.exitCode!==null)throw Error(log);try{if((await fetch(`http://127.0.0.1:${port}/health`)).ok)return child}catch(_){}await new Promise(r=>setTimeout(r,25))}child.kill();throw Error(log||'Local server startup deadline');
}
async function stop(child){if(child?.exitCode===null){const ended=once(child,'exit');child.kill('SIGTERM');await ended}}
async function connect(port,room,hero){
 const ws=new WebSocket(`ws://127.0.0.1:${port}/ws`),messages=[];ws.on('message',raw=>messages.push(JSON.parse(String(raw))));await once(ws,'open');
 return {ws,messages,send(type,data){const at=messages.length;ws.send(JSON.stringify({type,room,from:hero,data}));return at},async wait(at,predicate){for(let n=0;n<300;n++){const m=messages.slice(at).find(predicate);if(m)return m;await new Promise(r=>setTimeout(r,10))}throw Error('Missing local reply: '+messages.slice(at).map(m=>m.type+':'+(m.data?.reason||'')).join(','))},async rpc(type,op,extra={}){const id=extra.id||`COMPLETION-${Date.now()}-${Math.random()}`,at=this.send(type,{id,op,hero,round:1,...extra});return this.wait(at,m=>m.data?.id===id&&/_(ACK|REJECTED)$/.test(m.type))},async canonical(){const at=this.send('REQUEST_STATE',{});return this.wait(at,m=>m.type==='ROOM_STATE')},close(){ws.close()}};
}

const cards=require('../public/encounter-deck-rules-33624.js');
const world=require('../public/enemy-world-v1074.js');
const encounters=require('../public/encounter-effects-v1070.js');
const terrain=require('../public/merchant-terrain-rules-33627.js');


const forest={id:'L001',name:'Forest Path',terrain:'Forest',traits:['Forest','Outdoor'],revealed:true,visited:false,
 enc:true,encounterLevel:1,enemies:[],edges:{}};
const road={...forest,id:'L052',name:"King's Road",terrain:'Road',traits:['Road','Outdoor']};
const plains={...forest,id:'L040',name:'Stone Circle',terrain:'Plains',traits:['Outdoor']};
const roster=[
 [2,['E002']],
 [4,['E002','E002']],
 [5,['E002','E002','E004']],
 [7,['E006','E002','E002']],
];
const copyOf=(g,uid='physical-tree-ambush')=>({...cards.catalog(g).find(card=>card.id==='EN002'),uid});
const makeEnemy=id=>({...world.C.get(id),enemyId:id,conditions:[]});
const forestGame=()=>{
 const g=fixture();
 g.campaign.currentQuest='Q003';g.campaign.questStatus={Q003:'Available'};g.campaign.activeEvent='WE001';
 g.campaign.instanceId32537='arrows-from-the-trees-tests';
 g.activeEncounter320=null;g.mechanics33621={heroes:{}};g.actions=3;
 g.encDeck=[];g.encDiscard=[];
 g.tiles={'0,0':structuredClone(forest),'1,0':{...structuredClone(road),enc:false,visited:true}};
 Object.assign(g.lyra,{x:1,y:0,actions:3});
 return g;
};

test('EN002 exact written terrain, pre-setup party damage, and unambiguous body scaling use normal reducers',()=>{
 const initial=forestGame();
 const physical=copyOf(initial,'physical-tree-ambush');
 assert.equal(terrain.eligibleEncounterIndex([physical],forest),0);
 assert.equal(terrain.eligibleEncounterIndex([physical],road),0);
 assert.equal(terrain.eligibleEncounterIndex([physical],plains),-1);
 for(const [severity,group] of roster){
  for(const count of severity===5?[2]:[1,2,3,4]){
   const game=structuredClone(initial);
   game.partyHeroes=['Aldric','Lyra','Elara','Vaelis'].slice(0,count);
   game.heroRuntimeStates=Object.fromEntries(game.partyHeroes.slice(2).map(hero=>[hero,
    {x:1,y:0,hp:9,maxHp:9,actions:3,conditions:[],deck:[],hand:[],discard:[]}]));
   const pending={card:physical,severity,hero:'Aldric',origin:{x:0,y:0,hero:'Aldric'},source:'First Visit',
    encounterSerial33621:7,firstVisitTileKey:'0,0'};
   const result=encounters.resolve(game,pending,{},{makeEnemy,room:false});
   assert.ok(result.game,result.error);
   const expected=group.slice();
   if(count===1&&expected.length>1)expected.splice(expected.lastIndexOf('E002'),1);
   if(count>2)expected.push(...Array(count-2).fill('E002'));
   assert.deepEqual(result.game.tiles['0,0'].enemies.map(enemy=>enemy.id),expected);
   const wound=Number(severity>=5);
   for(const hero of game.partyHeroes)
    assert.equal(world.S.body(result.game,hero).hp,world.S.body(game,hero).hp-wound);
   assert.deepEqual(result.result.messages.slice(0,wound?count:0),wound?game.partyHeroes.map(hero=>hero+' suffers 1 damage.'):[]);
   assert.equal(result.game.gold,37);
   assert.deepEqual(result.game.encDiscard,[]);
   const held=Object.values(result.game.printedHazardCombat1070)[0];
   assert.equal(held.card.uid,physical.uid);
   assert.equal(held.enemyIds.length,expected.length);
   assert.equal(held.firstVisitTileKey,'0,0');
   for(const enemy of result.game.tiles['0,0'].enemies.slice(0,-1))enemy.hp=0;
   assert.deepEqual(encounters.settleHazardCombat(result.game),[]);
   result.game.tiles['0,0'].enemies.at(-1).hp=0;
   assert.deepEqual(encounters.settleHazardCombat(result.game).map(row=>row.gold),[20]);
   assert.equal(result.game.gold,57);
   assert.deepEqual(result.game.encDiscard.map(card=>card.uid),[physical.uid]);
   assert.deepEqual(encounters.settleHazardCombat(result.game),[]);
  }
 }
 const pending={card:physical,severity:5};
 assert.equal(encounters.supports(pending,{...initial,partyHeroes:['Aldric']}),false);
 assert.equal(encounters.supports(pending,{...initial,campaign:{activeEvent:'WE002'}}),false);
});

for(const [severity,expected] of roster)test(`EN002 room owns the Severity ${severity} First Visit and linked reward`,{timeout:25000},async t=>{
 const port=await freePort(),dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-en002-')),room='ARROWS-FROM-THE-TREES',clients=[];
 const game=forestGame(),uid='tree-ambush-'+severity;
 game.encDeck=[{...copyOf(game,uid),fixedSeverity:severity}];
 game.encDiscard=[];
 const file=path.join(dir,room+'.json');
 fs.writeFileSync(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
 let child;
 const join=async role=>{
  const c=await connect(port,room,role);clients.push(c);
  await c.wait(c.send('JOIN',{}),packet=>packet.type==='ROOM_STATE');
  return c;
 };
 try{
  child=await start(dir,port,{confirmListeningChild:true});
  let owner=await join('Aldric'),peer=await join('Lyra');
  const turn=await owner.rpc('TURN_COMMAND','CLAIM_TURN');
  assert.equal(turn.type,'TURN_COMMAND_ACK',turn.data.reason);
  const origin={x:0,y:0,hero:'Aldric',firstVisitTileKey:'0,0'};
  const opened=await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'First Visit',origin});
  assert.equal(opened.type,'EXPLORATION_COMMAND_ACK',opened.data.reason);
  const pending=opened.data.result.pending,serial=pending.encounterSerial33621;
  assert.equal(pending.severity,severity);assert.equal(pending.baseRoll,null);assert.equal(pending.card.uid,uid);
  const request={id:'settle-arrows-'+severity,encounterSerial33621:serial};
  const wrong=(await peer.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',request));
  assert.equal(wrong.type,'EXPLORATION_COMMAND_REJECTED');
  const stale=(await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{...request,encounterSerial33621:serial+1}));
  assert.equal(stale.type,'EXPLORATION_COMMAND_REJECTED');
  assert.match(stale.data.reason,/current Arrows from the Trees/);
  const forged=await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{...request,spawnedEnemies:[{
   tileKey:'0,0',enemy:makeEnemy('E006'),clientSpawnId:'wrong-physical-enemy',
  }]});
  assert.equal(forged.type,'EXPLORATION_COMMAND_REJECTED');
  assert.match(forged.data.reason,/printed Arrows from the Trees Enemies/);
  const prior=(await peer.canonical()).data.game;
  assert.deepEqual(prior.tiles['0,0'].enemies,[]);
  const onDisk=JSON.parse(fs.readFileSync(file,'utf8')).state;
  fs.mkdirSync(file+'.tmp');
  try{
   const failed=await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',request);
   assert.equal(failed.type,'EXPLORATION_COMMAND_REJECTED');
   assert.match(failed.data.reason,/could not be saved/);
   assert.deepEqual(JSON.parse(fs.readFileSync(file,'utf8')).state,onDisk);
  }finally{fs.rmdirSync(file+'.tmp')}
  const done=await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',request);
  assert.equal(done.type,'EXPLORATION_COMMAND_ACK',done.data.reason);
  const live=(await peer.canonical()).data.game, group=live.tiles['0,0'].enemies;
  const wound=Number(severity>=5);
  assert.equal(live.hp,prior.hp-wound);
  assert.equal(live.lyra.hp,prior.lyra.hp-wound);
  assert.deepEqual(group.map(world.enemyId),expected);
  assert.deepEqual(live.encDiscard,[]);
  assert.equal(live.tiles['0,0'].visited,true);
  assert.equal(live.gold,37);
  assert.equal(Object.values(live.printedHazardCombat1070)[0].card.uid,uid);
  if(severity===5){
   for(const c of clients)c.close();
   await stop(child);child=await start(dir,port,{confirmListeningChild:true});
   owner=await join('Aldric');peer=await join('Lyra');
   const restored=(await peer.canonical()).data.game;
   assert.equal(restored.lyra.hp,live.lyra.hp);
   assert.equal(Object.values(restored.printedHazardCombat1070)[0].card.uid,uid);
  }
  for(let index=0;index<group.length;index++){
   const enemy=group[index];
   const defeated=await owner.rpc('COMBAT_COMMAND',null,{changes:[{enemyId:enemy.roomEnemyId3301,hpDelta:-enemy.hp,remove:true}]});
   assert.equal(defeated.type,'COMBAT_COMMAND_ACK',defeated.data.reason);
   const current=(await peer.canonical()).data.game;
   const last=index===group.length-1;
   assert.equal(current.gold,last?57:37);
   assert.deepEqual(current.encDiscard.map(card=>card.uid),last?[uid]:[]);
  }
  const finalized=(await peer.canonical()).data.game;
  assert.equal(finalized.activeEncounter320,null);
  assert.equal(finalized.gold,57);
  assert.deepEqual(finalized.encDiscard.map(card=>card.uid),[uid]);
  t.diagnostic(JSON.stringify({severity,roster:expected,bothHeroDamage:wound,physical:uid,
   reconnect:severity===5,saveRollback:true,reward:20}));
 }finally{for(const client of clients)client.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

test('EN002 normal room Travel applies WE001 only to an ordinary die and leaves physical stock on Plains', {timeout:25000},async()=>{
 const port=await freePort(),dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-en002-normal-')),clients=[];
 let child;
 try{
  const game=forestGame(),physical=copyOf(game,'en002-rolled');
  const cases=[
   ['STOCK-FOREST',forest,'WE001',null,1],['STOCK-PLAINS',plains,'WE001',null,0],
   ['SIEGE-BASE',road,'WE003',true,0],['SIEGE-PENALTY',road,'WE003',false,1],
  ];
  for(const [room,tile,event,completed] of cases){
   const save=structuredClone(game);
   save.encDeck=[physical];save.tiles['0,0']=structuredClone(tile);
   if(event==='WE003'){
    save.campaign={...save.campaign,activeEvent:event,currentQuest:'Q007',questStatus:{Q007:'Available'}};
    save.worldEventAuthority33627={settlements:{
     [save.campaign.instanceId32537+'|WE002']:{event:'WE002',required:completed},
    }};
   }
   fs.writeFileSync(path.join(dir,room+'.json'),JSON.stringify({state:{game:save,adventureStarted32723:true}}));
  }
  child=await start(dir,port,{confirmListeningChild:true});
  for(const [room,,,,modifier] of cases){
   const owner=await connect(port,room,'Aldric');clients.push(owner);
   await owner.wait(owner.send('JOIN',{}),packet=>packet.type==='ROOM_STATE');
   const turn=await owner.rpc('TURN_COMMAND','CLAIM_TURN');
   assert.equal(turn.type,'TURN_COMMAND_ACK',turn.data.reason);
   const opened=await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{
    source:'Travel',origin:{x:0,y:0,hero:'Aldric'},fixedSeverity:6,worldModifier:-4,
   });
   if(room==='STOCK-PLAINS'){
    assert.equal(opened.type,'EXPLORATION_COMMAND_REJECTED');
    assert.match(opened.data.reason,/No eligible Travel Encounter/);
    const unchanged=(await owner.canonical()).data.game;
    assert.deepEqual(unchanged.encDeck.map(card=>card.uid),[physical.uid]);
    assert.deepEqual(unchanged.encDiscard,[]);
   }else{
    assert.equal(opened.type,'EXPLORATION_COMMAND_ACK',opened.data.reason);
    const pending=opened.data.result.pending;
    assert.equal(pending.card.uid,physical.uid);
    assert.ok(pending.baseRoll>=1&&pending.baseRoll<=6);
    assert.equal(pending.worldModifier,modifier);
    assert.equal(pending.severity,pending.baseRoll+modifier);
   }
  }
 }finally{for(const client of clients)client.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});
