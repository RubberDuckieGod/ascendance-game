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
const rules=require('../public/encounter-effects-v1070.js');
const terrain=require('../public/merchant-terrain-rules-33627.js');
const uid='physical-saboteurs-cache';
const lootText='Draw 1 source-matched Loot card.';
const leatherChoice='saboteurs-cache-loot:LT049';
const stock=['LT006','LT049','LT118','LT049']; // Burn Salve, two Leather Hides, and a Quest-only Key.
const forest={id:'L001',name:'Forest Path',terrain:'Forest',traits:['Outdoor','Forest'],
 enc:true,encounterLevel:1,visited:false,revealed:true,enemies:[],edges:{}};
const road={...forest,id:'L052',name:"King's Road",terrain:'Road',traits:['Outdoor','Road']};
const ruins={...forest,id:'L017',name:'Fallen Watchtower',terrain:'Ruins',traits:['Outdoor']};
const plains={...forest,id:'L040',name:'Stone Circle',terrain:'Plains',traits:['Outdoor']};
function cacheGame(tile=forest){
 const g=fixture();
 Object.assign(g.campaign,{instanceId32537:'saboteurs-cache-low-proof',currentQuest:'Q005',activeEvent:'WE002',questStatus:{Q005:'Available'}});
 g.tiles={'0,0':structuredClone(tile)};
 g.actions=3;
 g.lyra.actions=3;
 g.activeEncounter320=null;
 g.encDeck=[];
 g.encDiscard=[];
 g.lootDeck=[...stock];
 return g;
}
const card=g=>({...cards.catalog(g).find(row=>row.id==='EN017'),uid});
const qty=(g,hero,id)=>g.inventory[hero].filter(row=>row.id===id).reduce((sum,row)=>sum+row.qty,0);
const pending=(g,severity)=>({card:card(g),hero:'Aldric',origin:{x:0,y:0,hero:'Aldric'},
 source:'First Visit',firstVisitTileKey:'0,0',severity,encounterSerial33621:41});

test('EN017 preserves one printed eligible physical card and fixes old saved lower-band text in place',()=>{
 const g=cacheGame(),canonical=card(g),old={...canonical,a:'Gain 1 Item'};
 assert.equal(canonical.a,lootText);
 assert.equal(cards.catalog(g).filter(row=>row.id==='EN017').length,1);
 for(const tile of [forest,road,ruins])assert.equal(terrain.eligibleEncounterIndex([canonical],tile),0);
 for(const tile of [plains,undefined])assert.equal(terrain.eligibleEncounterIndex([canonical],tile),-1);
 assert.deepEqual([canonical.b,canonical.c,canonical.d],['Gain 20 Gold','Gain 1 Equipment; then 1 E011 appears','Gain 1 Equipment; 1 E011 + 1 E012 appear']);
 const saved={...pending(g,2),card:{...old},text:old.a};
 g.encDiscard=[{...old}];
 assert.equal(cards.repair(g,{localPending:saved}).changed,true);
 assert.equal(cards.repair(g,{localPending:saved}).changed,false);
 assert.deepEqual(g.encDiscard,[canonical]);
 assert.deepEqual(saved.card,canonical);
 assert.equal(saved.text,lootText);
 for(const band of [5,6,7,8])assert.equal(rules.supports(pending(g,band),g),true);
});

test('EN017 shared reducer draws a matching stocked material at low Severity and exactly 20 Gold at mid Severity',()=>{
 for(const severity of [1,2,3,4]){
  const g=cacheGame(),p=pending(g,severity),low=severity<=2;
  if(low){
   const prompt=rules.resolve(g,p);
   assert.deepEqual(prompt.choice,{key:leatherChoice,label:'Choose which Hero takes Leather Hide.',
    options:[{value:'Aldric',label:'Aldric'},{value:'Lyra',label:'Lyra'}]});
   assert.equal(prompt.game,undefined);
  }
  const out=rules.resolve(g,p,low?{[leatherChoice]:'Lyra'}:{});
  assert.ok(out.game,out.error);
  assert.deepEqual(g.lootDeck,stock);
  assert.deepEqual(g.encDiscard,[]);
  assert.equal(out.game.gold,low?37:57);
  assert.equal(qty(out.game,'Aldric','LT049'),0);
  assert.equal(qty(out.game,'Lyra','LT049'),Number(low));
  assert.equal(qty(out.game,'Aldric','LT006'),0);
  assert.deepEqual(out.game.lootDeck,low?['LT006','LT118','LT049']:stock);
  assert.deepEqual(out.game.encDiscard.map(row=>row.uid),[uid]);
  assert.deepEqual(out.game.tiles['0,0'].enemies,[]);
  assert.equal(out.game.tiles['0,0'].visited,true);
  assert.match(rules.resolve(out.game,p).error,/already resolved/);
 }
 const hidden=cacheGame({...forest,faceDown:true});
 assert.match(rules.resolve(hidden,pending(hidden,1)).error,/revealed Encounter Location/);
 for(const saturated of [false,true]){
  const g=cacheGame();
  if(saturated){
   const capped={kind:'loot',id:'LT049',qty:10};
   g.inventory={Aldric:[capped],Lyra:[{...capped}]};
  }
  else g.lootDeck=['LT006','LT118'];
  const out=rules.resolve(g,pending(g,1));
  assert.ok(out.game,out.error);
  assert.deepEqual(out.game.lootDeck,g.lootDeck);
  assert.deepEqual(out.game.inventory,g.inventory);
  assert.equal(out.game.gold,37);
  assert.deepEqual(out.game.encDiscard.map(row=>row.uid),[uid]);
  assert.ok(out.game.adventureLog.some(line=>line.includes('No source-matched Loot remains.')));
 }
});

test('EN017 bypasses a capped recipient and rejects a stale Hero or a different physical Loot selection',()=>{
 const g=cacheGame(),p=pending(g,1);
 g.inventory.Aldric=[{kind:'loot',id:'LT049',qty:10}];
 const result=rules.resolve(g,p);
 assert.ok(result.game,result.error);
 assert.equal(qty(result.game,'Aldric','LT049'),10);
 assert.equal(qty(result.game,'Lyra','LT049'),1);
 for(const choices of [{[leatherChoice]:'Aldric'},{'saboteurs-cache-loot:LT006':'Lyra'}]){
  const rejected=rules.resolve(g,p,choices);
  assert.match(rejected.error,/recipient or available Loot changed/);
  assert.equal(rejected.game,undefined);
 }
 assert.deepEqual(g.lootDeck,stock);
});

test('EN017 settles a previously saved physical copy on a Location excluded from new draws',()=>{
 const g=cacheGame(plains),p=pending(g,1);
 Object.assign(p,{card:{...p.card,a:'Gain 1 Item'},text:'Gain 1 Item'});
 g.lootDeck=['LT006','LT001'];
 assert.equal(terrain.eligibleEncounterIndex([p.card],plains),-1);
 assert.equal(cards.repair(g,{localPending:p}).changed,true);
 const outcome=rules.resolve(g,p,{'saboteurs-cache-loot:LT001':'Aldric'});
 assert.ok(outcome.game,outcome.error);
 assert.deepEqual(outcome.game.encDiscard.map(row=>row.uid),[uid]);
 assert.deepEqual(outcome.game.lootDeck,['LT006']);
 assert.equal(qty(outcome.game,'Aldric','LT001'),1);
 assert.equal(outcome.game.tiles['0,0'].visited,true);
});

for(const severity of [2,4])test(`EN017 hosted Severity ${severity} authenticates the entrant and commits the exact award once`,{timeout:25000},async t=>{
 const port=await freePort(),dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-saboteurs-cache-')),room='SABOTEURS-CACHE-LOW';
 const g=cacheGame(severity===2?forest:ruins),file=path.join(dir,room+'.json');
 g.encDeck=[{...card(g),fixedSeverity:severity,a:'Gain 1 Item'}];
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
 const peers=[],tokens={};
 let child;
 async function join(hero){
  const player=await connect(port,room,hero);
  peers.push(player);
  const at=player.send('JOIN',tokens[hero]?{rejoinToken3321:tokens[hero]}:{});
  await player.wait(at,packet=>packet.type==='ROOM_STATE');
  const credential=await player.wait(at,packet=>packet.type==='REJOIN_CREDENTIAL');
  assert.ok(credential.data.token);
  tokens[hero]=credential.data.token;
  return player;
 }
 async function rejectWithoutSaving(command){
  const before=read();
  fs.mkdirSync(file+'.tmp');
  try{
   const reply=await command();
   assert.equal(reply.type,'EXPLORATION_COMMAND_REJECTED',JSON.stringify(reply.data));
   assert.match(reply.data.reason,/could not be saved/);
   assert.deepEqual(read(),before);
  }finally{fs.rmdirSync(file+'.tmp')}
 }
 try{
  child=await start(dir,port,{confirmListeningChild:true});
  let owner=await join('Aldric'),peer=await join('Lyra');
  assert.equal((await owner.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const location={source:'First Visit',origin:{x:0,y:0,hero:'Aldric',firstVisitTileKey:'0,0'}};
  if(severity===2)await rejectWithoutSaving(()=>owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',location));
  const draw=await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',location);
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  const held=draw.data.result.pending;
  assert.equal(held.card.uid,uid);
  assert.equal(held.severity,severity);
  assert.equal(held.text,severity===2?lootText:'Gain 20 Gold');
  assert.deepEqual(held.origin,location.origin);
  assert.deepEqual(read().game.encDeck,[]);
  assert.deepEqual(read().game.encDiscard,[]);
  const exact={encounterSerial33621:held.encounterSerial33621};
  assert.equal((await peer.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',exact)).type,'EXPLORATION_COMMAND_REJECTED');
  const stale=await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621:exact.encounterSerial33621+1});
  assert.equal(stale.type,'EXPLORATION_COMMAND_REJECTED');
  assert.match(stale.data.reason,/Resolve the current/);
  const injected=await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',
   {...exact,spawnedEnemies:[{tileKey:'0,0',enemy:{id:'E001'}}]});
  assert.equal(injected.type,'EXPLORATION_COMMAND_REJECTED');
  assert.match(injected.data.reason,/does not place an Enemy/);
  const decision=severity===2?{...exact,encounterChoices1070:{[leatherChoice]:'Lyra'}}:exact;
  if(severity===2){
   const heldOnDisk=read();
   const unassigned=await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',exact);
   assert.equal(unassigned.type,'EXPLORATION_COMMAND_REJECTED');
   assert.match(unassigned.data.reason,/which Hero takes Leather Hide/);
   const invalid=await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',
    {...exact,encounterChoices1070:{[leatherChoice]:'Mira'}});
   assert.equal(invalid.type,'EXPLORATION_COMMAND_REJECTED');
   assert.match(invalid.data.reason,/recipient or available Loot changed/);
   assert.equal((await peer.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',decision)).type,'EXPLORATION_COMMAND_REJECTED');
   assert.deepEqual(read(),heldOnDisk);
   await rejectWithoutSaving(()=>owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',decision));
  }
  const settled=await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',decision);
  assert.equal(settled.type,'EXPLORATION_COMMAND_ACK',settled.data.reason);
  assert.equal((await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',exact)).type,'EXPLORATION_COMMAND_REJECTED');
  function assertSettlement(game){
   assert.equal(game.gold,severity===2?37:57);
   assert.equal(qty(game,'Aldric','LT049'),0);
   assert.equal(qty(game,'Aldric','LT006'),0);
   assert.equal(qty(game,'Lyra','LT049'),Number(severity===2));
   assert.deepEqual(game.lootDeck,severity===2?['LT006','LT118','LT049']:stock);
   assert.deepEqual(game.encDiscard.map(row=>row.uid),[uid]);
   assert.deepEqual(game.tiles['0,0'].enemies,[]);
   assert.equal(game.tiles['0,0'].visited,true);
  }
  assertSettlement((await peer.canonical()).data.game);
  assertSettlement(read().game);
  for(const player of peers)player.close();
  await stop(child);
  child=await start(dir,port,{confirmListeningChild:true});
  owner=await join('Aldric');
  assertSettlement((await owner.canonical()).data.game);
  t.diagnostic(JSON.stringify({terrain:g.tiles['0,0'].terrain,severity,physical:uid,
   gold:read().game.gold-37,leather:qty(read().game,'Lyra','LT049'),recipient:severity===2?'Lyra':null,remaining:read().game.lootDeck,
   authenticatedRejoin:true,rollback:severity===2}));
 }finally{for(const player of peers)player.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

test('EN017 normal room Travel uses WE001 +1 and preserves the physical card after a terrain rejection', {timeout:20000},async()=>{
 const port=await freePort(),dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-saboteurs-roll-')),room='SABOTEURS-CACHE-TRAVEL';
 const g=cacheGame(road);
 g.tiles['1,0']=structuredClone(plains);
 g.tiles['2,0']=structuredClone(ruins);
 g.campaign.activeEvent='WE001';
 g.encDeck=[card(g)];
 const file=path.join(dir,room+'.json');
 fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
 let child,owner;
 try{
  child=await start(dir,port,{confirmListeningChild:true});
  owner=await connect(port,room,'Aldric');
  await owner.wait(owner.send('JOIN',{}),packet=>packet.type==='ROOM_STATE');
  assert.equal((await owner.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const drawAt=x=>owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{
   source:'Travel',origin:{x,y:0,hero:'Aldric'},fixedSeverity:1,worldModifier:99,
  });
  for(const x of [1,2])assert.equal((await drawAt(x)).type,'EXPLORATION_COMMAND_REJECTED');
  assert.deepEqual(JSON.parse(fs.readFileSync(file,'utf8')).state.game.encDeck.map(row=>row.uid),[uid]);
  const draw=await drawAt(0);
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  const held=draw.data.result.pending;
  assert.equal(held.card.uid,uid);
  assert.equal(held.source,'Travel');
  assert.equal(held.severityMode,'rolled');
  assert.ok(held.baseRoll>=1&&held.baseRoll<=6);
  assert.equal(held.worldModifier,1);
  assert.equal(held.severity,held.baseRoll+1);
 }finally{owner?.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

const world=require('../public/enemy-world-v1074.js');
const ordinaryEquipmentId='EQ001',ordinaryEquipmentChoice='saboteurs-cache-equipment:'+ordinaryEquipmentId;
const artifactPool='Legendary Artifact',artifactId='EQ012';
const cacheCombatRow=g=>Object.values(g.printedHazardCombat1070||{}).find(row=>row.cardId==='EN017');
const makeEnemy=id=>({...world.C.get(id),workbookId:id,conditions:[]});
const upperStock={Common:[ordinaryEquipmentId],[artifactPool]:[artifactId]};
const inlineRules=fs.readFileSync(path.resolve(__dirname,'../public/index.html'),'utf8');
const aldricAttack=Number(inlineRules.match(/Aldric:\{baseAttack:(\d+),baseArmor:/)[1]);
const dragonsteel=JSON.parse(inlineRules.match(/^const EQUIPMENT_CARDS=(.*?);?$/m)[1]).find(item=>item.id==='EQ008');
const expectedEnemies=severity=>severity>=7?['E011','E012']:['E011'];
function upperCacheGame(){
 const g=cacheGame();
 g.equipmentDecks=structuredClone(upperStock);
 g.equipped.Aldric.Weapon='EQ008';
 return g;
}

async function cacheStrike(owner,observer,enemyId,ordinal){
 const debit=await owner.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true,reason:'attack'});
 assert.equal(debit.type,'TURN_COMMAND_ACK',debit.data.reason);
 const game=structuredClone((await observer.canonical()).data.game);
 const enemy=world.find(game,enemyId).en;
 assert.equal(game.equipped.Aldric.Weapon,dragonsteel.id);
 assert.equal(world.dragonsteelLongsword(game,'Aldric'),true);
 const amount=aldricAttack+dragonsteel.attack-Math.max(0,enemy.armor-2);
 const beforeState=structuredClone(enemy.enemyState1074||{});
 const eventId=`cache-elite-strike-${ordinal}`;
 const attack={attackerId:'Aldric',attackerKind:'hero',isAttack:true,weaponAttack:true,melee:true,damageType:'Physical',eventId};
 const outcome=world.damageEnemy(game,enemy,amount,attack);
 const reply=await owner.rpc('COMBAT_COMMAND',null,{id:eventId,sourceHash1074:world.C.source.sha256,
  changes:[{enemyId,hpDelta:-outcome.damage,remove:outcome.defeated}],
  enemyEvents1074:[{enemyId,incoming:amount,afterDamage:outcome.damage,beforeState,attack}],
 });
 assert.equal(reply.type,'COMBAT_COMMAND_ACK',reply.data.reason);
 return outcome;
}

test('EN017 upper bands choose ordinary Equipment before exact Elite setup and hold the card through actual defeats',()=>{
 for(const severity of [5,6,7,8])for(const solo of [false,true]){
  const g=upperCacheGame();
  if(solo)g.partyHeroes=['Aldric'];
  const p=pending(g,severity),choices=solo?{}:{[ordinaryEquipmentChoice]:'Lyra'};
  if(!solo){
   const probe=rules.resolve(g,p,{}, {makeEnemy});
   assert.deepEqual(probe.choice,{key:ordinaryEquipmentChoice,label:'Choose which Hero takes Rusted Shortsword.',
    options:[{value:'Aldric',label:'Aldric'},{value:'Lyra',label:'Lyra'}]});
   assert.equal(probe.game,undefined);
  }
  const result=rules.resolve(g,p,choices,{makeEnemy});
  assert.ok(result.game,result.error);
  const next=result.game,row=cacheCombatRow(next),recipient=solo?'Aldric':'Lyra';
  assert.equal(next.gold,37);
  assert.deepEqual(next.lootDeck,stock);
  assert.deepEqual(g.equipmentDecks,upperStock,'preview does not draw');
  assert.deepEqual(next.equipmentDecks,{Common:[],[artifactPool]:[artifactId]});
  assert.equal(qty(next,recipient,ordinaryEquipmentId),1);
  assert.equal(qty(next,solo?'Lyra':'Aldric',ordinaryEquipmentId),0);
  assert.equal(row.stage,'combat');
  assert.equal(row.card.uid,uid);
  assert.equal(row.equipmentReward.recipient,recipient);
  assert.deepEqual(row.enemyIds,result.result.spawned.map(enemy=>enemy.roomEnemyId));
  assert.deepEqual(next.tiles['0,0'].enemies.map(world.enemyId),expectedEnemies(severity));
  assert.deepEqual(next.encDiscard,[]);
  assert.deepEqual(rules.settleHazardCombat(next),[]);
  for(const [index,enemy] of next.tiles['0,0'].enemies.entries()){
   const outcome=world.damageEnemy(next,enemy,Number(enemy.hp),{attackerId:'Aldric',attackerKind:'hero',isAttack:true});
   assert.equal(outcome.defeated,true);
   assert.deepEqual(row.defeatedIds,row.enemyIds.slice(0,index+1));
   const settled=rules.settleHazardCombat(next);
   assert.equal(settled.length,Number(index===row.enemyIds.length-1));
  }
  assert.equal(row.stage,'resolved');
  assert.deepEqual(next.encDiscard.map(row=>row.uid),[uid]);
  assert.equal(qty(next,recipient,ordinaryEquipmentId),1);
  assert.deepEqual(rules.settleHazardCombat(next),[]);
  assert.match(rules.resolve(next,p,choices,{makeEnemy}).error,/already resolved/);
 }
});

test('EN017 upper bands without ordinary stock still place the printed Elite Goblins',()=>{
 const g=upperCacheGame(),p=pending(g,7);
 g.equipmentDecks.Common=[];
 const out=rules.resolve(g,p,{}, {makeEnemy});
 assert.ok(out.game,out.error);
 assert.deepEqual(out.game.equipmentDecks,g.equipmentDecks);
 assert.deepEqual(out.game.inventory,g.inventory);
 assert.deepEqual(out.game.tiles['0,0'].enemies.map(world.enemyId),['E011','E012']);
 assert.equal(cacheCombatRow(out.game).equipmentReward,null);
 assert.equal(cacheCombatRow(out.game).card.uid,uid);
 assert.ok(out.game.adventureLog.some(line=>line.includes('No eligible Equipment Card remains.')));
});

for(const severity of [6,7])test(`EN017 hosted Severity ${severity} commits one Equipment copy before exact Elite combat and closes after actual defeats`, {timeout:25000},async t=>{
 const g=upperCacheGame(),port=await freePort(),dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-saboteurs-upper-'));
 const room='SABOTEURS-CACHE-UPPER',file=path.join(dir,room+'.json'),peers=[];
 g.encDeck=[{...card(g),fixedSeverity:severity}];
 fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 const tokens={};
 let child;
 const join=async hero=>{
  const player=await connect(port,room,hero);
  peers.push(player);
  const at=player.send('JOIN',tokens[hero]?{rejoinToken3321:tokens[hero]}:{});
  await player.wait(at,packet=>packet.type==='ROOM_STATE');
  const credential=await player.wait(at,packet=>packet.type==='REJOIN_CREDENTIAL');
  assert.ok(credential.data.token);
  tokens[hero]=credential.data.token;
  return player;
 };
 try{
  child=await start(dir,port,{confirmListeningChild:true});
  const owner=await join('Aldric');
  let peer=await join('Lyra');
  assert.equal((await owner.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const draw=await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{
   source:'First Visit',origin:{x:0,y:0,hero:'Aldric',firstVisitTileKey:'0,0'},
  });
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  const pending=draw.data.result.pending,exact={encounterSerial33621:pending.encounterSerial33621};
  assert.equal(pending.card.uid,uid);
  assert.equal(pending.severity,severity);
  assert.deepEqual(read().game.equipmentDecks,upperStock);
  const command={...exact,encounterChoices1070:{[ordinaryEquipmentChoice]:'Lyra'}};
  const missing=await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',exact);
  assert.equal(missing.type,'EXPLORATION_COMMAND_REJECTED');
  assert.match(missing.data.reason,/which Hero takes Rusted Shortsword/);
  assert.equal((await peer.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command)).type,'EXPLORATION_COMMAND_REJECTED');
  const injected=await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',
   {...command,spawnedEnemies:[{tileKey:'0,0',enemy:{id:'E001'}}]});
  assert.equal(injected.type,'EXPLORATION_COMMAND_REJECTED');
  assert.match(injected.data.reason,/printed Saboteur's Cache Enemies/);
  if(severity===7){
   const before=read();
   fs.mkdirSync(file+'.tmp');
   try{
    const failed=await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command);
    assert.equal(failed.type,'EXPLORATION_COMMAND_REJECTED');
    assert.match(failed.data.reason,/could not be saved/);
    assert.deepEqual(read(),before);
   }finally{fs.rmdirSync(file+'.tmp')}
  }
  const opened=await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command);
  assert.equal(opened.type,'EXPLORATION_COMMAND_ACK',opened.data.reason);
  const active=(await peer.canonical()).data.game,record=cacheCombatRow(active);
  assert.deepEqual(active.tiles['0,0'].enemies.map(world.enemyId),expectedEnemies(severity));
  assert.deepEqual(active.tiles['0,0'].enemies.map(enemy=>enemy.roomEnemyId3301),record.enemyIds);
  assert.equal(record.card.uid,uid);
  assert.equal(record.stage,'combat');
  assert.equal(record.equipmentReward.recipient,'Lyra');
  assert.equal(qty(active,'Lyra',ordinaryEquipmentId),1);
  assert.deepEqual(active.equipmentDecks,{Common:[],[artifactPool]:[artifactId]});
  assert.deepEqual(active.encDiscard,[]);
  if(severity===7){
   const disconnected=once(peer.ws,'close');
   peer.close();
   await disconnected;
   peer=await join('Lyra');
   const rejoined=(await peer.canonical()).data.game;
   assert.deepEqual(cacheCombatRow(rejoined),record);
   assert.equal(qty(rejoined,'Lyra',ordinaryEquipmentId),1);
  }
  for(const [index,enemyId] of record.enemyIds.entries()){
   const outcome=await cacheStrike(owner,peer,enemyId,index+1);
   assert.equal(outcome.defeated,true);
   const game=(await peer.canonical()).data.game,held=cacheCombatRow(game),finished=index===record.enemyIds.length-1;
   assert.deepEqual(held.defeatedIds,record.enemyIds.slice(0,index+1));
   assert.deepEqual(game.encDiscard.map(row=>row.uid),finished?[uid]:[]);
   assert.equal(held.stage,finished?'resolved':'combat');
   assert.equal(qty(game,'Lyra',ordinaryEquipmentId),1);
  }
  assert.equal((await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command)).type,'EXPLORATION_COMMAND_REJECTED');
  for(const player of peers)player.close();
  await stop(child);
  child=await start(dir,port,{confirmListeningChild:true});
  const restored=await join('Lyra'),final=(await restored.canonical()).data.game;
  assert.deepEqual(final.encDiscard.map(row=>row.uid),[uid]);
  assert.equal(qty(final,'Lyra',ordinaryEquipmentId),1);
  assert.deepEqual(final.equipmentDecks,{Common:[],[artifactPool]:[artifactId]});
  assert.equal(final.gold,37);
  t.diagnostic(JSON.stringify({severity,elites:expectedEnemies(severity),item:ordinaryEquipmentId,recipient:'Lyra',
   attacks:record.enemyIds.length,discard:uid,authenticatedRejoin:true,heldRejoin:severity===7,setupRollback:severity===7}));
 }finally{for(const player of peers)player.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

const transition=require('../public/quest-transition-rules-33626.js');
for(const custody of ['unhurt','one-defeat','transfer-and-equip','sold-and-replaced'])test(
 `EN017 actual Q005 Retreat and retry follows exact Equipment custody for ${custody}`,
 {timeout:20000},async t=>{
  const oneDefeat=custody==='one-defeat',transfer=custody==='transfer-and-equip',sale=custody==='sold-and-replaced';
  const g=upperCacheGame(),port=await freePort(),dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-saboteurs-teardown-'));
  const room='SABOTEURS-CACHE-TEARDOWN',file=path.join(dir,room+'.json');
  g.encDeck=[{...card(g),fixedSeverity:7}];
  g.inventory.Lyra=[{kind:'equipment',key:'equipment:EQ004',id:'EQ004',qty:1}];
  Object.assign(g.campaign,{masterworksDowntime1061:true,masterworksDowntimeAuthority1061:g.campaign.instanceId32537,
   history:[],questStatus:{Q004:'Completed',Q005:'Available'}});
  const originX=sale?1:0,originKey=`${originX},0`;
  if(sale){
   g.tiles['1,0']=g.tiles['0,0'];
   g.tiles['0,0']={id:'L000',name:'Stonebrook',terrain:'Village',traits:['Settlement'],revealed:true,visited:true,enemies:[]};
   g.hero.x=1;
   g.activeMerchant={name:'Traveling Merchant',sourceCard:'EN029',locationKey:'0,0',rarities:['Common']};
  }
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  let child,owner,peer;
  try{
   child=await start(dir,port,{confirmListeningChild:true});
   owner=await connect(port,room,'Aldric');
   const at=owner.send('JOIN',{});
   await owner.wait(at,packet=>packet.type==='REJOIN_CREDENTIAL');
   if(transfer||sale){
    peer=await connect(port,room,'Lyra');
    await peer.wait(peer.send('JOIN',{}),packet=>packet.type==='REJOIN_CREDENTIAL');
   }
   assert.equal((await owner.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
   const draw=await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{
    source:'First Visit',origin:{x:originX,y:0,hero:'Aldric',firstVisitTileKey:originKey},
   });
   assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
   const opened=await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{
    encounterSerial33621:draw.data.result.pending.encounterSerial33621,
    encounterChoices1070:{[ordinaryEquipmentChoice]:'Lyra'},
   });
   assert.equal(opened.type,'EXPLORATION_COMMAND_ACK',opened.data.reason);
   const started=(await owner.canonical()).data.game,owned=cacheCombatRow(started);
   assert.deepEqual(owned.defeatedIds,[]);
   assert.deepEqual(started.tiles[originKey].enemies.map(world.enemyId),['E011','E012']);
   if(oneDefeat)assert.equal((await cacheStrike(owner,owner,owned.enemyIds[0],1)).defeated,true);
   const livePacket=await owner.canonical(),live=livePacket.data.game,c=live.campaign;
   const retreat=await owner.wait(owner.send('QUEST_RETREAT_1061',{
    id:'cache-actual-retreat',baseRevision:livePacket.revision,campaignId:c.instanceId32537,event:c.activeEvent,
    quest:c.currentQuest,day:c.day,questEpoch33626:live.questTransitionAuthority33626?.epoch||0,
   }),packet=>packet.type.startsWith('QUEST_RETREAT_1061_'));
   assert.equal(retreat.type,'QUEST_RETREAT_1061_ACK',retreat.data.reason);
   const retired=(await owner.canonical()).data.game,attempt=retired.campaign.lastQuestOutcome;
   assert.equal(attempt.outcome,'Retreated');
   assert.equal(retired.campaign.downtime,true);
   assert.equal(qty(retired,'Lyra',ordinaryEquipmentId),1);
   const changeResources=async(client,mutate)=>{
    const status=await client.wait(client.send('REQUEST_RESOURCE_STATE',{}),packet=>packet.type==='RESOURCE_STATE');
    const {goldLedger1067,lore,evidence,partyResources1058,...resources}=structuredClone(status.data.resources);
    mutate(resources);
    return client.rpc('RESOURCE_COMMAND',null,{round:status.data.round,baseSeq:status.data.seq,
     questEpoch33626:retired.questTransitionAuthority33626?.epoch||0,resources});
   };
   if(transfer){
    const given=await changeResources(peer,resources=>{
     const index=resources.inventory.Lyra.findIndex(item=>item.id===ordinaryEquipmentId);
     assert.ok(index>=0);
     resources.inventory.Aldric.push(...resources.inventory.Lyra.splice(index,1));
    });
    assert.equal(given.type,'RESOURCE_COMMAND_ACK',given.data.reason);
    const equipped=await changeResources(owner,resources=>{
     const index=resources.inventory.Aldric.findIndex(item=>item.id===ordinaryEquipmentId);
     assert.ok(index>=0);
     resources.inventory.Aldric.splice(index,1);
     const old=resources.equipped.Aldric.Weapon;
     resources.inventory.Aldric.push({key:'equipment:'+old,kind:'equipment',id:old,qty:1});
     resources.equipped.Aldric.Weapon=ordinaryEquipmentId;
    });
    assert.equal(equipped.type,'RESOURCE_COMMAND_ACK',equipped.data.reason);
    assert.equal((await owner.canonical()).data.game.equipped.Aldric.Weapon,ordinaryEquipmentId);
   }else if(sale){
    const buy=resources=>{
     resources.inventory.Lyra.push({key:'equipment:'+ordinaryEquipmentId,kind:'equipment',id:ordinaryEquipmentId,qty:1});
     resources.gold-=15;
    };
    const denied=await changeResources(peer,buy);
    assert.equal(denied.type,'RESOURCE_COMMAND_REJECTED');
    const sold=await changeResources(peer,resources=>{
     const index=resources.inventory.Lyra.findIndex(item=>item.id===ordinaryEquipmentId);
     assert.ok(index>=0);
     resources.inventory.Lyra.splice(index,1);
     resources.gold+=5;
    });
    assert.equal(sold.type,'RESOURCE_COMMAND_ACK',sold.data.reason);
    assert.equal(cacheCombatRow((await peer.canonical()).data.game).equipmentReward.disposed,true);
    const replacement=await changeResources(peer,buy);
    assert.equal(replacement.type,'RESOURCE_COMMAND_ACK',replacement.data.reason);
    assert.equal(qty((await owner.canonical()).data.game,'Lyra',ordinaryEquipmentId),1);
   }
   const downtimed=await owner.canonical(),previous=downtimed.data.game;
   assert.deepEqual(world.all(previous).map(({en})=>en.roomEnemyId3301),oneDefeat?owned.enemyIds.slice(1):owned.enemyIds);
   assert.deepEqual(cacheCombatRow(previous).defeatedIds,oneDefeat?owned.enemyIds.slice(0,1):[]);
   const state=structuredClone(downtimed.data),next=state.game;
   Object.assign(next,transition.canonicalResources(next,'Q005').values);
   Object.assign(next,{round:1,phase:'Hero Phase',activeEncounter320:null,passedHeroes32521:{},
    tiles:{'0,0':{id:'L000',name:'Stonebrook',terrain:'Village',enemies:[],visited:true,revealed:true,edges:{}}},
    pool:[{id:'L001'},{id:'L003'}],
   });
   next.campaign.downtime=false;
   for(const hero of next.partyHeroes){
    const body=world.S.body(next,hero);
    body.actions=3;
    if(hero==='Aldric')next.hero={x:0,y:0};
    else Object.assign(body,{x:0,y:0});
   }
   const command={id:'cache-actual-retry',baseRevision:downtimed.revision,fromQuest:'Q005',quest:'Q005',state};
   const retry=()=>owner.wait(owner.send('QUEST_TRANSITION_33626',command),
    packet=>packet.type==='QUEST_TRANSITION_ACK_33626'||packet.type==='QUEST_TRANSITION_REJECTED_33626');
   if(custody==='unhurt'){
    const original=read();
    fs.mkdirSync(file+'.tmp');
    try{
     const failed=await retry();
     assert.equal(failed.type,'QUEST_TRANSITION_REJECTED_33626');
     assert.match(failed.data.reason,/could not be saved/);
     assert.deepEqual(read(),original);
    }finally{fs.rmdirSync(file+'.tmp')}
   }
   const reply=await retry();
   assert.equal(reply.type,'QUEST_TRANSITION_ACK_33626',reply.data.reason);
   const game=reply.data.state.game;
   assert.deepEqual(world.all(game).map(row=>world.enemyId(row.en)),[]);
   const keep=Number(oneDefeat||sale);
   assert.equal(qty(game,'Lyra',ordinaryEquipmentId),keep);
   assert.notEqual(game.equipped.Aldric.Weapon,ordinaryEquipmentId);
   if(transfer)assert.equal(qty(game,'Aldric','EQ008'),1);
   assert.equal(qty(game,'Lyra','EQ004'),1);
   assert.deepEqual(game.equipmentDecks.Common,[]);
   assert.equal(cacheCombatRow(game),undefined);
   assert.equal(game.adventureLog.some(line=>line.includes('both Elite Goblins left play without defeat')),!oneDefeat&&!sale);
   assert.deepEqual(read().inventory.Lyra,game.inventory.Lyra);
   const replay=await retry();
   assert.equal(replay.type,'QUEST_TRANSITION_ACK_33626',replay.data.reason);
   assert.equal(replay.data.duplicate,true);
   assert.equal(qty((await owner.canonical()).data.game,'Lyra',ordinaryEquipmentId),keep);
   t.diagnostic(JSON.stringify({outcome:attempt.outcome,oldElites:owned.enemyIds,defeated:cacheCombatRow(previous).defeatedIds,
    survivingAtRetreat:world.all(previous).length,newElites:world.all(game).length,
    custody,equipmentStillPresent:qty(game,'Lyra',ordinaryEquipmentId),rollback:custody==='unhurt',duplicateNoop:true}));
  }finally{peer?.close();owner?.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
 });
