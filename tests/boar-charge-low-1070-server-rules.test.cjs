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
const E=require('../public/encounter-effects-v1070.js');
const terrain=require('../public/merchant-terrain-rules-33627.js');
const world=require('../public/enemy-world-v1074.js');
const gear=require('../public/enemy-hero-attack-v1074.js');
const encounterUid='physical-boar-charge';
const index=fs.readFileSync(path.resolve(__dirname,'../public/index.html'),'utf8');
const equipment=JSON.parse(index.match(/^const EQUIPMENT_CARDS=(.*?);?$/m)[1]);
const aldricAttack=Number(index.match(/Aldric:\{baseAttack:(\d+),baseArmor:/)[1]);
const makeEnemy=id=>({...world.C.get(id),enemyId:id,conditions:[]});
const forest={id:'L001',name:'Forest Path',terrain:'Forest',traits:['Outdoor','Forest'],
 enc:true,encounterLevel:1,visited:false,revealed:true,enemies:[],edges:{}};
const plains={...forest,id:'L040',name:'Stone Circle',terrain:'Plains',traits:['Ancient Monument','Outdoor']};
const road={...forest,id:'L052',name:"King's Road",terrain:'Road',traits:['Outdoor','Road']};
const rewardRow=game=>Object.values(game[E.beastRewardKey]||{}).find(row=>row.cardId==='EN013');
const card=game=>({...cards.catalog(game).find(c=>c.id==='EN013'),uid:encounterUid});
function boarSave(tile=forest){
 const g=fixture();
 Object.assign(g.campaign,{instanceId32537:'boar-charge-low-proof',currentQuest:'Q005',activeEvent:'WE002',questStatus:{Q005:'Available'}});
 g.tiles={'0,0':structuredClone(tile)};
 g.actions=3;g.lyra.actions=3;g.activeEncounter320=null;g.encDeck=[];g.encDiscard=[];
 g.lootDeck=['LT049','LT073'];
 return g;
}

test('EN013 lower band adds only normal Giant Boars, retains the copy, and requires its linked defeats',()=>{
 for(const severity of [1,2])for(const count of [1,2,3,4]){
  const g=boarSave(),physical=card(g);
  assert.equal(terrain.eligibleEncounterIndex([physical],forest),0);
  assert.equal(terrain.eligibleEncounterIndex([physical],plains),0);
  assert.equal(terrain.eligibleEncounterIndex([physical],road),-1);
  g.partyHeroes=['Aldric','Lyra','Elara','Vaelis'].slice(0,count);
  g.heroRuntimeStates=Object.fromEntries(g.partyHeroes.slice(2).map(hero=>[hero,
   {x:0,y:0,hp:9,maxHp:9,actions:3,conditions:[],deck:[],hand:[],discard:[]}]));
  const pending={card:physical,severity,hero:'Aldric',origin:{x:0,y:0,hero:'Aldric'},source:'First Visit',
   firstVisitTileKey:'0,0',encounterSerial33621:18};
  const outcome=E.resolve(g,pending,{}, {makeEnemy,room:false});
  assert.ok(outcome.game,outcome.error);
  const resolved=outcome.game,row=rewardRow(resolved),roster=resolved.tiles['0,0'].enemies;
  const expected=count<=2?1:count-1;
  assert.deepEqual(roster.map(world.enemyId),Array(expected).fill('E024'));
  for(const hero of g.partyHeroes)assert.equal(world.S.body(resolved,hero).hp,world.S.body(g,hero).hp);
  assert.equal(row.card.uid,encounterUid);
  assert.equal(row.stage,'combat');
  assert.equal(row.tileKey,'0,0');
  assert.equal(resolved.tiles['0,0'].visited,true);
  assert.deepEqual(resolved.encDiscard,[]);
  assert.deepEqual(E.beastRewardOffers(resolved,'Aldric'),[]);
  assert.match(E.resolve(resolved,pending,{},{makeEnemy}).error,/already resolved/);

  const escaped=structuredClone(resolved);
  escaped.tiles['0,0'].enemies=[];
  E.recordEncounterDefeats(escaped,[{enemyId:'unrelated',hpBefore:5,hpAfter:0}]);
  E.settleBeastRewards(escaped);
  assert.deepEqual(E.beastRewardOffers(escaped,'Aldric'),[]);
  assert.deepEqual(escaped.encDiscard.map(c=>c.uid),[encounterUid]);
  assert.equal(escaped.gold,37);
  assert.deepEqual(escaped.lootDeck,['LT049','LT073']);

  for(const enemy of roster){
   E.recordEncounterDefeats(resolved,[{enemyId:enemy.roomEnemyId3301,hpBefore:enemy.hp,hpAfter:0}]);
   enemy.hp=0;
  }
  E.settleBeastRewards(resolved);
  assert.deepEqual(E.beastRewardOffers(resolved,'Aldric'),[{id:row.id,name:'Boar Charge',gold:20,loot:true}]);
  assert.deepEqual(E.beastRewardOffers(resolved,'Lyra'),[]);
  assert.equal(row.card.uid,encounterUid);
  assert.equal(resolved.gold,37);
  const exhausted=structuredClone(resolved);
  exhausted.lootDeck=['LT073'];
  assert.deepEqual(E.beastRewardOffers(exhausted,'Aldric'),[{id:row.id,name:'Boar Charge',gold:20,loot:false}]);
  assert.match(E.claimBeastReward(exhausted,'Aldric',{receipt:row.id,choice:'loot'}).error,/No eligible Loot/);
  assert.equal(rewardRow(exhausted).card.uid,encounterUid);
  assert.deepEqual(exhausted.encDiscard,[]);
  const award=E.claimBeastReward(resolved,'Aldric',{receipt:row.id,choice:'loot'},{random:()=>0});
  assert.deepEqual(award.beastReward.lootIds,['LT049']);
  assert.deepEqual(resolved.lootDeck,['LT073']);
  assert.deepEqual(resolved.encDiscard.map(c=>c.uid),[encounterUid]);
  assert.equal(resolved.gold,37);
  assert.match(E.claimBeastReward(resolved,'Aldric',{receipt:row.id,choice:'gold'}).error,/No Encounter reward/);
 }
 const g=boarSave();
 for(const severity of [3,7])assert.equal(E.supports({card:card(g),severity},g),false);
});

test('EN013 Severity 5–6 uses the first actual solo turn and scales its single ordinary species',()=>{
 for(const severity of [5,6])for(const count of [1,2,3,4]){
  const g=boarSave(),physical=card(g);
  g.partyHeroes=['Aldric','Lyra','Elara','Vaelis'].slice(0,count);
  g.heroRuntimeStates=Object.fromEntries(g.partyHeroes.slice(2).map(hero=>[hero,
   {x:0,y:0,hp:9,maxHp:9,actions:3,conditions:[],deck:[],hand:[],discard:[]}]));
  const first=count===1?'Aldric':'Lyra';
  g.statusHeroes33627={scope:`${g.campaign.instanceId32537}:Q005:1:1`,started:{[first]:true,Aldric:true}};
  const pending={card:physical,severity,hero:'Aldric',origin:{x:0,y:0,hero:'Aldric'},source:'First Visit',
   firstVisitTileKey:'0,0',encounterSerial33621:18};
  const outcome=E.resolve(g,pending,{}, {makeEnemy});
  assert.ok(outcome.game,outcome.error);
  assert.deepEqual(outcome.game.tiles['0,0'].enemies.map(world.enemyId),Array(count).fill('E024'));
  assert.equal(outcome.result.messages[0],first+' suffers 1 damage.');
  assert.match(outcome.result.messages[1],/Giant Boar enters/);
  for(const hero of g.partyHeroes)assert.equal(world.S.body(outcome.game,hero).hp,world.S.body(g,hero).hp-Number(hero===first));
  assert.equal(rewardRow(outcome.game).card.uid,encounterUid);
  assert.deepEqual(outcome.game.encDiscard,[]);
  assert.equal(outcome.game.gold,37);
  assert.deepEqual(E.beastRewardOffers(outcome.game,'Aldric'),[]);
  assert.match(E.resolve(outcome.game,pending,{},{makeEnemy}).error,/already resolved/);
  if(count===2){
   const stale=structuredClone(g);
   stale.statusHeroes33627.scope=stale.statusHeroes33627.scope.replace(/:1$/,':0');
   assert.equal(E.supports(pending,stale),false);
   const historicalRoom=structuredClone(g);
   historicalRoom.roomAuthority3300={round:1,started:{Lyra:true,Aldric:true}};
   assert.equal(E.supports(pending,historicalRoom),false);
  }
 }
});

for(const [choice,severity,first='Aldric'] of [['loot',1],['gold',2],['loot',5],['gold',6],[null,5,'Lyra']]){
 const high=severity>=5;
 const label=high?`Severity ${severity} draw through both Giant Boar defeats`:'low-band draw through the Giant Boar defeat';
 const name=choice?`EN013 room holds its physical ${label} and awards ${choice} once`:
  'EN013 room reload preserves the actual first turn when a different Hero resolves Severity 5';
 test(name,{timeout:25000},async t=>{
 const port=await freePort(),dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-low-boar-')),room='BOAR-CHARGE-LOW',peers=[];
 const g=boarSave(high||choice==='loot'?forest:plains);
 g.encDeck=[{...card(g),fixedSeverity:severity}];
 if(high){
  g.partyHeroes=['Lyra','Aldric'];
  g.equipped.Lyra.Weapon='EQ011';
 }
 g.equipped.Aldric.Weapon='EQ008';
 const file=path.join(dir,room+'.json');
 fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
 let child;
 const join=async hero=>{
  const client=await connect(port,room,hero);peers.push(client);
  await client.wait(client.send('JOIN',{}),packet=>packet.type==='ROOM_STATE');
  return client;
 };
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 const rewardOp='CLAIM_BEAST_ENCOUNTER_1061';
 try{
  child=await start(dir,port,{confirmListeningChild:true});
  let owner=await join('Aldric'),peer=await join('Lyra');
  if(first==='Lyra'){
   assert.equal((await peer.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
   assert.equal((await peer.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
   for(const client of peers)client.close();
   await stop(child);child=await start(dir,port,{confirmListeningChild:true});
   owner=await join('Aldric');peer=await join('Lyra');
  }
  assert.equal((await owner.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const draw=await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{
   source:'First Visit',origin:{x:0,y:0,hero:'Aldric',firstVisitTileKey:'0,0'},
  });
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  const pending=draw.data.result.pending;
  assert.equal(pending.card.uid,encounterUid);
  assert.equal(pending.severity,severity);
  const resolve={encounterSerial33621:pending.encounterSerial33621};
  const preempted=await peer.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',resolve);
  assert.equal(preempted.type,'EXPLORATION_COMMAND_REJECTED');
  const replacement=await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{...resolve,spawnedEnemies:[{tileKey:'0,0',enemy:{id:'E001'}}]});
  assert.equal(replacement.type,'EXPLORATION_COMMAND_REJECTED');
  assert.match(replacement.data.reason,/printed Boar Charge Enemies/);
  const opened=await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',resolve);
  assert.equal(opened.type,'EXPLORATION_COMMAND_ACK',opened.data.reason);
  const active=(await peer.canonical()).data.game;
  const held=rewardRow(active),enemies=active.tiles['0,0'].enemies;
  assert.deepEqual(enemies.map(world.enemyId),Array(high?2:1).fill('E024'));
  const ids=enemies.map(enemy=>enemy.roomEnemyId3301);
  assert.deepEqual(held.enemyIds,ids);
  if(high){
   assert.equal(active.roomAuthority3300.firstActivationHero,first);
   const health=snapshot=>['Aldric','Lyra'].map(hero=>world.S.body(snapshot,hero).hp);
   const expectedHealth=[g.hp-Number(first==='Aldric'),g.lyra.hp-Number(first==='Lyra')];
   assert.deepEqual(health(active),expectedHealth);
   assert.deepEqual(health(read().game),expectedHealth);
   const repeatedSetup=await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{...resolve,id:'different-boar-setup-replay'});
   assert.equal(repeatedSetup.type,'EXPLORATION_COMMAND_REJECTED');
   assert.deepEqual(health((await peer.canonical()).data.game),expectedHealth);
  }
  assert.equal(active.tiles['0,0'].visited,true);
  assert.equal(held.card.uid,encounterUid);
  assert.deepEqual(active.encDiscard,[]);
  assert.equal(active.gold,37);
  assert.deepEqual(active.lootDeck,['LT049','LT073']);

  const cmd={id:'boar-reward-exact',receipt:held.id,choice};
  const early=await owner.rpc('MECHANICS_COMMAND',rewardOp,{...cmd,choice:'gold'});
  assert.equal(early.type,'MECHANICS_COMMAND_REJECTED');
  assert.match(early.data.reason,/No Encounter reward is ready/);
  if(!choice){
   t.diagnostic(JSON.stringify({severity,first,resolver:'Aldric',damage:1,resumed:true,enemies:enemies.map(world.enemyId)}));
   return;
  }
  const strike=async (id,targetId=ids[0],actor=owner,hero='Aldric')=>{
   const payment=await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true,reason:'attack'});
   assert.equal(payment.type,'TURN_COMMAND_ACK',payment.data.reason);
   const game=structuredClone((await peer.canonical()).data.game);
   const target=world.find(game,targetId).en,weapon=equipment.find(row=>row.id===game.equipped[hero].Weapon);
   assert.equal(weapon.id,hero==='Aldric'?'EQ008':'EQ011');
   const attack={attackerId:hero,attackerKind:'hero',isAttack:true,weaponAttack:true,melee:true,damageType:'Physical',eventId:id+'-hit'};
   const attackValue=high?gear.preview(game,hero,{key:'0,0'},{enemy:target}).attackValue:aldricAttack+weapon.attack;
   const incoming=attackValue-Math.max(0,target.armor-2*Number(world.dragonsteelLongsword(game,hero)));
   const beforeState=structuredClone(target.enemyState1074||{});
   const outcome=world.damageEnemy(game,target,incoming,attack);
   const accepted=await actor.rpc('COMBAT_COMMAND',null,{id,sourceHash1074:world.C.source.sha256,
    changes:[{enemyId:target.roomEnemyId3301,hpDelta:-outcome.damage,remove:outcome.defeated}],
    enemyEvents1074:[{enemyId:target.roomEnemyId3301,incoming,afterDamage:outcome.damage,beforeState,attack}],
   });
   assert.equal(accepted.type,'COMBAT_COMMAND_ACK',accepted.data.reason);
   return outcome;
  };
  assert.equal((await strike('bi-boar-first')).defeated,false);
  const stillActive=(await peer.canonical()).data.game;
  assert.equal(rewardRow(stillActive).stage,'combat');
  assert.equal(stillActive.gold,37);
  assert.equal(rewardRow(stillActive).card.uid,encounterUid);
  assert.equal((await strike('bi-boar-final')).defeated,true);
  if(high){
   const oneLeft=(await peer.canonical()).data.game;
   assert.equal(rewardRow(oneLeft).stage,'combat');
   assert.deepEqual(rewardRow(oneLeft).defeatedIds,[ids[0]]);
   assert.equal((await owner.rpc('MECHANICS_COMMAND',rewardOp,{...cmd,id:'one-boar-still-living'})).type,'MECHANICS_COMMAND_REJECTED');
   assert.equal((await owner.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
   assert.equal((await peer.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
   assert.equal((await strike('lyra-boar-first',ids[1],peer,'Lyra')).defeated,false);
   assert.equal((await strike('lyra-boar-final',ids[1],peer,'Lyra')).defeated,true);
  }
  const ready=(await peer.canonical()).data.game;
  assert.equal(rewardRow(ready).stage,'ready');
  assert.equal(rewardRow(ready).card.uid,encounterUid);
  assert.deepEqual(rewardRow(ready).defeatedIds,ids);
  assert.deepEqual(ready.encDiscard,[]);
  if(choice==='loot'){
   for(const p of peers)p.close();
   await stop(child);child=await start(dir,port,{confirmListeningChild:true});
   owner=await join('Aldric');peer=await join('Lyra');
   assert.deepEqual(rewardRow((await peer.canonical()).data.game),rewardRow(ready));
  }
  const wrong=await peer.rpc('MECHANICS_COMMAND',rewardOp,cmd);
  assert.equal(wrong.type,'MECHANICS_COMMAND_REJECTED');
  const baseline=read();
  fs.mkdirSync(file+'.tmp');
  try{
   const failed=await owner.rpc('MECHANICS_COMMAND',rewardOp,cmd);
   assert.equal(failed.type,'MECHANICS_COMMAND_REJECTED');
   assert.match(failed.data.reason,/could not be saved/);
   assert.deepEqual(read(),baseline);
  }finally{fs.rmdirSync(file+'.tmp')}
  const award=await owner.rpc('MECHANICS_COMMAND',rewardOp,cmd);
  assert.equal(award.type,'MECHANICS_COMMAND_ACK',award.data.reason);
  const done=(await peer.canonical()).data.game;
  assert.deepEqual(done.encDiscard.map(c=>c.uid),[encounterUid]);
  assert.equal(done.gold,choice==='gold'?57:37);
  assert.deepEqual(done.lootDeck,choice==='loot'?['LT073']:['LT049','LT073']);
  assert.equal(done.inventory.Aldric.filter(item=>item.id==='LT049').reduce((sum,item)=>sum+item.qty,0),choice==='loot'?1:0);
  assert.equal(rewardRow(done).stage,'resolved');
  assert.equal((await owner.rpc('MECHANICS_COMMAND',rewardOp,{...cmd,id:'boar-altered-replay',choice:choice==='gold'?'loot':'gold'})).type,
   'MECHANICS_COMMAND_REJECTED');
  assert.deepEqual(read().game.encDiscard.map(c=>c.uid),[encounterUid]);
  t.diagnostic(JSON.stringify({terrain:g.tiles['0,0'].terrain,severity:pending.severity,enemies:enemies.map(world.enemyId),
   choice,gold:done.gold-37,loot:rewardRow(done).reward.lootIds,physical:encounterUid,restored:choice==='loot',rollback:true}));
 }finally{for(const client of peers)client.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});
}
