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
const effects=require('../public/encounter-effects-v1070.js');
const terrain=require('../public/merchant-terrain-rules-33627.js');
const printedSearch=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../public/index.html'),'utf8').match(/^const SEARCH=(.+);$/m)[1]);
const uid='physical-fleeing-refugees',searchUid='physical-arrows-in-the-bark';
const sourceText='Draw 1 source-matched Loot card.';
const lootChoice='refugee-loot:LT052';
const stock=['LT013','LT052','LT118','LT052'];
const caravan={id:'L047',name:'Merchant Caravan',terrain:'Road',type:'Caravan',traits:['Outdoor','Caravan'],
 revealed:true,visited:true,enc:true,encounterLevel:1,searchLimit:1,searchCount:0,enemies:[]};
const settlement={id:'L000',name:'Stonebrook',terrain:'Village',traits:['Settlement','Safe Haven','Civilized']};
const forest={id:'L001',name:'Forest Path',terrain:'Forest',traits:['Outdoor','Forest']};
function refugeeSave(){
 const g=fixture();
 Object.assign(g.campaign,{instanceId32537:'fleeing-refugees-proof',currentQuest:'Q007',activeEvent:'WE003',questStatus:{Q007:'Available'}});
 g.tiles={'0,0':structuredClone(caravan)};
 g.actions=3;g.lyra.actions=3;g.activeEncounter320=null;
 g.encDeck=[];g.encDiscard=[];g.lootDeck=[...stock];
 return g;
}
const refugee=g=>({...cards.catalog(g).find(card=>card.id==='EN008'),uid});
const amount=(g,h,id)=>g.inventory[h].filter(item=>item.id===id).reduce((sum,item)=>sum+item.qty,0);
const pending=(g,severity)=>({card:refugee(g),hero:'Aldric',severity,source:'Search Card',encounterSerial33621:41,
 origin:{x:0,y:0,hero:'Aldric'}});

test('EN008 printed low text migrates older physical cards and selects Road or Settlement draws',()=>{
 const g=refugeeSave(),card=refugee(g);
 assert.equal(card.a,sourceText);
 assert.equal(cards.catalog(g).filter(row=>row.id===card.id).length,1);
 for(const tile of [caravan,settlement])assert.equal(terrain.eligibleEncounterIndex([card],tile),0);
 for(const tile of [forest,undefined])assert.equal(terrain.eligibleEncounterIndex([card],tile),-1);
 const literal={...card,a:'Gain 1 Item'};
 g.encDeck=[{...literal}];
 const saved={...pending(g,1),card:{...literal},text:literal.a};
 assert.equal(cards.repair(g,{localPending:saved}).changed,true);
 assert.equal(cards.repair(g,{localPending:saved}).changed,false);
 assert.deepEqual(g.encDeck,[card]);
 assert.deepEqual(saved.card,card);
 assert.equal(saved.text,sourceText);
 for(const band of [5,6,7,8])assert.equal(effects.supports(pending(g,band),g),true);
});

test('EN008 Severity 1–2 assigns one source-matched physical card to the eligible Hero selected by the party',()=>{
 for(const severity of [1,2]){
  const g=refugeeSave(),card=pending(g,severity),old=structuredClone(g);
  const preview=effects.resolve(g,card);
  assert.deepEqual(preview.choice,{key:lootChoice,label:'Choose which Hero takes Linen Cloth.',
   options:[{value:'Aldric',label:'Aldric'},{value:'Lyra',label:'Lyra'}]});
  assert.equal(preview.game,undefined);
  assert.deepEqual(g,old);
  const decision={[lootChoice]:'Lyra'};
  const out=effects.resolve(g,card,decision);
  assert.ok(out.game,out.error);
  assert.deepEqual(out.game.lootDeck,['LT013','LT118','LT052']);
  assert.equal(amount(out.game,'Aldric','LT052'),0);
  assert.equal(amount(out.game,'Lyra','LT052'),1);
  assert.equal(amount(out.game,'Lyra','LT013'),0);
  assert.equal(out.game.gold,g.gold);
  assert.equal(out.game.reputation,g.reputation);
  assert.deepEqual(out.game.encDiscard.map(card=>card.uid),[uid]);
  assert.deepEqual(out.game.tiles['0,0'].enemies,[]);
  assert.match(effects.resolve(out.game,card,decision).error,/already resolved/);
 }
 const g=refugeeSave(),card=pending(g,1);
 g.inventory.Aldric=[{key:'loot:LT052',kind:'loot',id:'LT052',qty:10}];
 assert.match(effects.resolve(g,card,{[lootChoice]:'Aldric'}).error,/recipient or available Loot changed/);
 const only=effects.resolve(g,card);
 assert.equal(amount(only.game,'Lyra','LT052'),1);
 g.inventory.Lyra=structuredClone(g.inventory.Aldric);
 const none=effects.resolve(g,card);
 assert.deepEqual(none.game.lootDeck,stock);
 assert.equal(none.game.gold,g.gold);
 assert.equal(none.game.reputation,g.reputation);
 assert.deepEqual(none.game.encDiscard.map(card=>card.uid),[uid]);
});

test('EN008 Severity 3–4 takes the optional donation within the shared Reputation bounds',()=>{
 for(const severity of [3,4])for(const [standing,afterDonation] of [[-5,-4],[0,1],[5,6],[6,6],[7,6]]){
  const g=refugeeSave();g.reputation=standing;
  const card=pending(g,severity),before=structuredClone(g);
  const choice=effects.resolve(g,card).choice;
  assert.deepEqual(choice.options.map(option=>option.value),['pay','continue']);
  assert.equal(choice.options[0].label,standing>=6?'Give 10 Gold (Reputation is already at +6)':'Give 10 Gold for +1 Reputation');
  for(const pick of ['pay','continue']){
   const out=effects.resolve(g,card,{'refugee-donation':pick});
   assert.ok(out.game,out.error);
   assert.equal(out.game.gold,37-(pick==='pay'?10:0));
   assert.equal(out.game.reputation,pick==='pay'?afterDonation:standing);
   assert.deepEqual(out.game.lootDeck,stock);
   assert.deepEqual(out.game.encDiscard.map(card=>card.uid),[uid]);
   assert.match(effects.resolve(out.game,card,{'refugee-donation':pick}).error,/already resolved/);
  }
  assert.deepEqual(g,before);
 }
 const poor=refugeeSave();poor.gold=9;poor.reputation=6;
 const card=pending(poor,4);
 const continued=effects.resolve(poor,card);
 assert.equal(continued.choice,undefined);
 assert.equal(continued.game.gold,9);
 assert.equal(continued.game.reputation,6);
 assert.match(effects.resolve(poor,card,{'refugee-donation':'pay'}).error,/available option/);
});

test('EN008 paid Q007 Road Search assigns finite Loot and retries only its room-owned award',{timeout:25000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-low-en008-')),port=await freePort(),room='FLEEING-REFUGEES-LOW',peers=[];
 const g=refugeeSave();
 g.searchDeck=[{...printedSearch.find(card=>card.id==='SD062'),uid:searchUid}];
 g.partySearchDiscard1058=[];
 g.encDeck=[{...refugee(g),fixedSeverity:2,a:'Gain 1 Item'}];
 const file=path.join(dir,room+'.json'),tokens={};
 fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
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
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 try{
  child=await start(dir,port,{confirmListeningChild:true});
  const owner=await join('Aldric'),peer=await join('Lyra');
  assert.equal((await owner.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const searched=await owner.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD062']});
  assert.equal(searched.type,'EXPLORATION_COMMAND_ACK',searched.data.reason);
  assert.equal(searched.data.result.pending.card.uid,searchUid);
  assert.equal((await peer.canonical()).data.game.actions,2);
  const resolved=await owner.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{});
  assert.equal(resolved.type,'EXPLORATION_COMMAND_ACK',resolved.data.reason);
  const held=resolved.data.result.pending||resolved.data.exploration.pendingByHero.Aldric;
  assert.equal(held.severity,2);
  assert.equal(held.source,'Search Card');
  assert.equal(held.card.uid,uid);
  assert.equal(held.text,sourceText);
  assert.deepEqual(read().game.lootDeck,stock);
  assert.deepEqual(read().game.encDiscard,[]);
  const exact={encounterSerial33621:held.encounterSerial33621};
  const assign={...exact,encounterChoices1070:{[lootChoice]:'Lyra'}};
  assert.equal((await peer.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',assign)).type,'EXPLORATION_COMMAND_REJECTED');
  const missing=await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',exact);
  assert.equal(missing.type,'EXPLORATION_COMMAND_REJECTED');
  assert.match(missing.data.reason,/which Hero takes Linen Cloth/);
  const stale=await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{...assign,encounterSerial33621:exact.encounterSerial33621+1});
  assert.equal(stale.type,'EXPLORATION_COMMAND_REJECTED');
  assert.match(stale.data.reason,/Resolve the current Fleeing Refugees/);
  const injected=await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',
   {...assign,spawnedEnemies:[{tileKey:'0,0',enemy:{id:'E001'}}]});
  assert.equal(injected.type,'EXPLORATION_COMMAND_REJECTED');
  assert.match(injected.data.reason,/does not place an Enemy/);
  const before=read();
  fs.mkdirSync(file+'.tmp');
  try{
   const blocked=await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',assign);
   assert.equal(blocked.type,'EXPLORATION_COMMAND_REJECTED');
   assert.match(blocked.data.reason,/could not be saved/);
   assert.deepEqual(read(),before);
  }finally{fs.rmdirSync(file+'.tmp')}
  const committed=await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',assign);
  assert.equal(committed.type,'EXPLORATION_COMMAND_ACK',committed.data.reason);
  assert.equal((await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',assign)).type,'EXPLORATION_COMMAND_REJECTED');
  const settled=(await peer.canonical()).data.game;
  assert.equal(settled.actions,2);
  assert.equal(settled.tiles['0,0'].searchCount,1);
  assert.equal(settled.gold,37);
  assert.equal(settled.reputation,0);
  assert.deepEqual(settled.encDiscard.map(card=>card.uid),[uid]);
  assert.deepEqual(settled.lootDeck,['LT013','LT118','LT052']);
  assert.equal(amount(settled,'Lyra','LT052'),1);
  assert.equal(amount(settled,'Aldric','LT052'),0);
  assert.deepEqual(settled.searchDeck.map(card=>card.uid),[searchUid]);
  for(const player of peers)player.close();
  await stop(child);
  child=await start(dir,port,{confirmListeningChild:true});
  const rejoined=await join('Lyra'),saved=(await rejoined.canonical()).data.game;
  assert.deepEqual(saved.inventory.Lyra,settled.inventory.Lyra);
  assert.deepEqual(saved.lootDeck,settled.lootDeck);
  assert.deepEqual(saved.encDiscard,settled.encDiscard);
  t.diagnostic(JSON.stringify({quest:'Q007',tile:'L047',source:'paid SD062',severity:2,recipient:'Lyra',
   loot:'LT052',physical:uid,actionsSpent:1,rollBack:true,authenticatedRejoin:true}));
 }finally{for(const player of peers)player.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

test('EN008 regular WE001 First Visit rolls and applies the real +1 World Event modifier',{timeout:18000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-en008-roll-')),port=await freePort(),room='FLEEING-REFUGEES-ROLL';
 const g=refugeeSave(),file=path.join(dir,room+'.json');
 Object.assign(g.campaign,{currentQuest:'Q002',activeEvent:'WE001',questStatus:{Q002:'Available'}});
 g.tiles['0,0'].visited=false;
 g.encDeck=[refugee(g)];
 fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
 let child,owner;
 try{
  child=await start(dir,port,{confirmListeningChild:true});
  owner=await connect(port,room,'Aldric');
  await owner.wait(owner.send('JOIN',{}),packet=>packet.type==='REJOIN_CREDENTIAL');
  assert.equal((await owner.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const draw=await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{
   source:'First Visit',origin:{x:0,y:0,hero:'Aldric',firstVisitTileKey:'0,0'},worldModifier:99,
  });
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  const held=draw.data.result.pending;
  assert.equal(held.card.uid,uid);
  assert.equal(held.severityMode,'rolled');
  assert.ok(held.baseRoll>=1&&held.baseRoll<=6);
  assert.equal(held.worldModifier,1);
  assert.equal(held.severity,held.baseRoll+1);
 }finally{owner?.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

test('EN008 paid Q007 Road Search donation at +6 saves the capped score once through rollback and rejoin',{timeout:25000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-capped-en008-')),port=await freePort(),room='FLEEING-REFUGEES-CAPPED',players=[];
 const g=refugeeSave(),file=path.join(dir,room+'.json');
 g.reputation=6;
 g.searchDeck=[{...printedSearch.find(card=>card.id==='SD062'),uid:searchUid}];
 g.partySearchDiscard1058=[];
 g.encDeck=[{...refugee(g),fixedSeverity:4}];
 fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 const join=async(hero,token)=>{
  const player=await connect(port,room,hero);players.push(player);
  const at=player.send('JOIN',token?{rejoinToken3321:token}:{});
  await player.wait(at,packet=>packet.type==='ROOM_STATE');
  return {player,token:(await player.wait(at,packet=>packet.type==='REJOIN_CREDENTIAL')).data.token};
 };
 let child;
 try{
  child=await start(dir,port,{confirmListeningChild:true});
  const {player:owner,token}=await join('Aldric'),{player:peer}=await join('Lyra');
  assert.equal((await owner.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const search=await owner.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD062']});
  assert.equal(search.type,'EXPLORATION_COMMAND_ACK',search.data.reason);
  assert.equal(search.data.result.pending.card.uid,searchUid);
  const resolved=await owner.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{});
  assert.equal(resolved.type,'EXPLORATION_COMMAND_ACK',resolved.data.reason);
  const held=resolved.data.result.pending||resolved.data.exploration.pendingByHero.Aldric;
  assert.deepEqual([held.source,held.card.uid,held.severity],['Search Card',uid,4]);
  const cmd={encounterSerial33621:held.encounterSerial33621,encounterChoices1070:{'refugee-donation':'pay'}};
  const before=read();
  assert.equal(before.gold,37);
  assert.equal(before.reputation,6);
  assert.deepEqual(before.encDiscard,[]);
  assert.equal((await peer.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',cmd)).type,'EXPLORATION_COMMAND_REJECTED');
  fs.mkdirSync(file+'.tmp');
  try{
   const failed=await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',cmd);
   assert.equal(failed.type,'EXPLORATION_COMMAND_REJECTED');
   assert.match(failed.data.reason,/could not be saved/);
   assert.deepEqual(read(),before);
  }finally{fs.rmdirSync(file+'.tmp')}
  const paid=await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',cmd);
  assert.equal(paid.type,'EXPLORATION_COMMAND_ACK',paid.data.reason);
  assert.equal((await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',cmd)).type,'EXPLORATION_COMMAND_REJECTED');
  const projected=(await peer.canonical()).data.game;
  for(const player of players)player.close();
  await stop(child);child=await start(dir,port,{confirmListeningChild:true});
  const {player:rejoined}=await join('Aldric',token);
  for(const saved of [projected,read(),(await rejoined.canonical()).data.game]){
   assert.equal(saved.gold,27);
   assert.equal(saved.reputation,6);
   assert.equal(saved.actions,2);
   assert.deepEqual(saved.lootDeck,stock);
   assert.deepEqual(saved.encDiscard.map(card=>card.uid),[uid]);
   assert.deepEqual(saved.tiles['0,0'].enemies,[]);
   assert.equal(saved.tiles['0,0'].searchCount,1);
  }
  t.diagnostic(JSON.stringify({quest:'Q007',location:'L047',source:'paid SD062',severity:held.severity,
   paidGold:before.gold-projected.gold,reputation:[before.reputation,projected.reputation],physical:uid,rollback:true,rejoin:true}));
 }finally{for(const player of players)player.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

const refugeeWorld=require('../public/enemy-world-v1074.js');
const refugeeEscortChoice=value=>({'refugee-escort':value});
const refugeeBattle=g=>Object.values(g.beastEncounterRewards1061||{}).find(row=>row.cardId==='EN008');
const refugeeEnemy=id=>{
 const row=refugeeWorld.C.get(id);
 return {name:row.name,type:id,workbookId:id,hp:row.hp,max:row.hp,armor:row.armor,traits:row.traits,conditions:[]};
};

test('EN008 accepted roster holds the original card until every actual defeat, with no reward for a missing Enemy',()=>{
 for(const [severity,expected,increase] of [[5,['E001','E004'],1],[6,['E001','E004'],1],[7,['E006','E001','E001'],2],[8,['E006','E001','E001'],2]]){
  const g=refugeeSave();g.reputation=4;
  const current=pending(g,severity),env={makeEnemy:refugeeEnemy};
  const preview=effects.resolve(g,current,{},env);
  assert.deepEqual(preview.choice.options,[{value:'accept',label:'Accept the escort'},{value:'continue',label:'Continue without escorting'}]);
  assert.match(preview.choice.label,/Retreating after accepting costs 1 Reputation/);
  const refused=effects.resolve(g,current,refugeeEscortChoice('continue'),env).game;
  assert.deepEqual(refused.encDiscard.map(c=>c.uid),[uid]);
  assert.deepEqual(refused.tiles['0,0'].enemies,[]);
  effects.retreatRefugeeEscort(refused);
  assert.equal(refused.reputation,4);
  assert.equal(refused.gold,37);
  const out=effects.resolve(g,current,refugeeEscortChoice('accept'),env);
  assert.ok(out.game,out.error);
  const opened=out.game,roster=opened.tiles['0,0'].enemies;
  assert.deepEqual(roster.map(refugeeWorld.enemyId),expected);
  assert.deepEqual(opened.encDiscard,[]);
  assert.equal(refugeeBattle(opened).card.uid,uid);
  assert.equal(refugeeBattle(opened).scope,require('../public/party-resources-v1058.js').scope(opened));
  for(const enemy of roster.slice(0,-1))assert.equal(refugeeWorld.damageEnemy(opened,enemy,enemy.hp).defeated,true);
  assert.deepEqual(effects.settleBeastRewards(opened),[]);
  const missing=structuredClone(opened);missing.tiles['0,0'].enemies.pop();
  assert.deepEqual(effects.settleBeastRewards(missing),[]);
  assert.equal(refugeeBattle(missing).stage,'combat');
  assert.equal(missing.gold,37);
  const retreated=structuredClone(opened);retreated.reputation=-5;
  effects.retreatRefugeeEscort(retreated);effects.retreatRefugeeEscort(retreated);
  assert.equal(retreated.reputation,-5);
  assert.deepEqual(retreated.encDiscard.map(c=>c.uid),[uid]);
  assert.deepEqual(refugeeBattle(retreated).reward,{choice:'retreated',gold:0,reputation:0});
  assert.equal(refugeeWorld.damageEnemy(opened,roster.at(-1),roster.at(-1).hp).defeated,true);
  const [award]=effects.settleBeastRewards(opened);
  assert.deepEqual([award.gold,award.reputation],[15,increase]);
  assert.equal(opened.reputation,4+increase);
  assert.equal(opened.gold,52);
  assert.deepEqual(opened.encDiscard.map(c=>c.uid),[uid]);
  effects.retreatRefugeeEscort(opened);
  assert.deepEqual(effects.settleBeastRewards(opened),[]);
  assert.equal(opened.reputation,4+increase);
  assert.equal(opened.gold,52);
 }
 const legacy=fixture();legacy.reputation=3;
 effects.retreatRefugeeEscort(legacy);
 assert.equal(legacy.reputation,3);
 assert.deepEqual(legacy.encDiscard??[],[]);
 assert.equal(legacy.activeEncounter320.token,'COMPLETION-FINAL-ACTION');
});

for(const [severity,outcome] of [[5,'retreat'],[7,'victory'],[6,'decline']])test(
 `EN008 upper paid Q007 Road Search records ${outcome} with one physical card`,{timeout:25000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-escort-en008-')),port=await freePort(),room='REFUGEE-ESCORT',players=[];
 const g=refugeeSave(),file=path.join(dir,room+'.json');
 Object.assign(g.campaign,{masterworksDowntime1061:true,masterworksDowntimeAuthority1061:g.campaign.instanceId32537});
 g.reputation=5;
 g.searchDeck=[{...printedSearch.find(card=>card.id==='SD062'),uid:searchUid}];
 g.partySearchDiscard1058=[];
 g.encDeck=[{...refugee(g),fixedSeverity:severity}];
 g.equipped.Aldric={Weapon:'EQ008',Accessory:[]};
 g.equipped.Lyra={Weapon:'EQ009',Accessory:[]};
 fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
 const disk=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 const read=async player=>(await player.canonical()).data.game;
 const ok=(packet,op)=>assert.equal(packet.type,op+'_ACK',packet.data.reason);
 const join=async(hero,token)=>{
  const client=await connect(port,room,hero);players.push(client);
  const at=client.send('JOIN',token?{rejoinToken3321:token}:{});
  await client.wait(at,row=>row.type==='ROOM_STATE');
  return {client,token:(await client.wait(at,row=>row.type==='REJOIN_CREDENTIAL')).data.token};
 };
 const attemptRetreat=async (player,id)=>{
  const current=await player.canonical(),game=current.data.game,c=game.campaign;
  const at=player.send('QUEST_RETREAT_1061',{id,baseRevision:current.revision,campaignId:c.instanceId32537,
   event:c.activeEvent,quest:c.currentQuest,day:c.day,questEpoch33626:game.questTransitionAuthority33626?.epoch??0});
  return player.wait(at,result=>/^QUEST_RETREAT_1061_(ACK|REJECTED)$/.test(result.type));
 };
 const paidAttack=async (player,hero,enemyId,index)=>{
  ok(await player.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true,reason:'basic-attack-payment'}),'TURN_COMMAND');
  const game=await read(player),enemy=refugeeWorld.find(game,enemyId).en;
  const eventId=`refugee-paid-${index}`;
  const attack={attackerId:hero,attackerKind:'hero',isAttack:true,weaponAttack:true,melee:true,damageType:'Physical',eventId};
  const armor=Math.max(0,enemy.armor-(hero==='Aldric'?2:0));
  const incoming=(hero==='Aldric'?1+6:4+4+1)-armor;
  const beforeState=structuredClone(enemy.enemyState1074||{}),damage=refugeeWorld.damageEnemy(game,enemy,incoming,attack);
  return {id:eventId,sourceHash1074:refugeeWorld.C.source.sha256,
   changes:[{enemyId,hpDelta:-damage.damage,remove:damage.defeated===true}],
   enemyEvents1074:[{enemyId,incoming,afterDamage:damage.damage,beforeState,attack}]};
 };
 let child;
 try{
  child=await start(dir,port,{confirmListeningChild:true});
  const {client:actor,token}=await join('Aldric'),{client:peer}=await join('Lyra');
  ok(await actor.rpc('TURN_COMMAND','CLAIM_TURN'),'TURN_COMMAND');
  ok(await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD062']}),'EXPLORATION_COMMAND');
  const handoff=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{});
  ok(handoff,'EXPLORATION_COMMAND');
  const held=handoff.data.result.pending||handoff.data.exploration.pendingByHero.Aldric;
  assert.deepEqual([held.card.uid,held.source,held.severity],[uid,'Search Card',severity]);
  const command={id:'choose-escort',encounterSerial33621:held.encounterSerial33621,
   encounterChoices1070:refugeeEscortChoice(outcome==='decline'?'continue':'accept')};
  assert.equal((await peer.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command)).type,'EXPLORATION_COMMAND_REJECTED');
  ok(await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command),'EXPLORATION_COMMAND');
  const opened=await read(peer),battle=refugeeBattle(opened);
  assert.equal(opened.actions,2);
  assert.equal(opened.gold,37);
  assert.equal(opened.reputation,5);
  if(outcome==='decline'){
   assert.equal(battle,undefined);
   assert.deepEqual(opened.tiles['0,0'].enemies,[]);
   ok(await attemptRetreat(actor,'leave-after-decline'),'QUEST_RETREAT_1061');
  }else{
   assert.deepEqual(opened.encDiscard,[]);
   const roster=opened.tiles['0,0'].enemies;
   assert.deepEqual(roster.map(refugeeWorld.enemyId),severity===5?['E001','E004']:['E006','E001','E001']);
   assert.equal(battle.card.uid,uid);
   assert.deepEqual(battle.enemyIds,roster.map(e=>e.roomEnemyId3301));
   if(outcome==='retreat'){
    const before=disk();fs.mkdirSync(file+'.tmp');
    try{
     const failed=await attemptRetreat(actor,'retreat-save-failed');
     assert.match(failed.data.reason,/could not be saved/);
     assert.deepEqual(disk(),before);
     assert.equal((await read(peer)).reputation,5);
    }finally{fs.rmdirSync(file+'.tmp')}
    ok(await attemptRetreat(actor,'retreat-after-accept'),'QUEST_RETREAT_1061');
    assert.equal((await attemptRetreat(actor,'retreat-replay')).type,'QUEST_RETREAT_1061_REJECTED');
   }else{
    for(const [index,enemy] of [roster[0],roster[0],roster[1]].entries()){
     const hero=index<2?'Aldric':'Lyra',attacker=index<2?actor:peer;
     if(index===2)ok(await peer.rpc('TURN_COMMAND','CLAIM_TURN'),'TURN_COMMAND');
     ok(await attacker.rpc('COMBAT_COMMAND',null,await paidAttack(attacker,hero,enemy.roomEnemyId3301,index)), 'COMBAT_COMMAND');
     const waiting=await read(peer);
     assert.equal(waiting.gold,37);
     assert.equal(waiting.reputation,5);
     assert.deepEqual(waiting.encDiscard,[]);
    }
    const last=await paidAttack(peer,'Lyra',roster[2].roomEnemyId3301,3);
    const before=disk();fs.mkdirSync(file+'.tmp');
    try{
     const failed=await peer.rpc('COMBAT_COMMAND',null,last);
     assert.match(failed.data.reason,/Encounter combat could not be saved/);
     assert.deepEqual(disk(),before);
     assert.equal((await read(actor)).reputation,5);
    }finally{fs.rmdirSync(file+'.tmp')}
    ok(await peer.rpc('COMBAT_COMMAND',null,last),'COMBAT_COMMAND');
    assert.equal((await peer.rpc('COMBAT_COMMAND',null,last)).data.duplicate,true);
    ok(await attemptRetreat(peer,'leave-after-victory'),'QUEST_RETREAT_1061');
   }
  }
  const visible=await read(peer);
  for(const player of players)player.close();
  await stop(child);child=await start(dir,port,{confirmListeningChild:true});
  const {client:rejoined}=await join('Aldric',token);
  for(const saved of [visible,disk(),await read(rejoined)]){
   assert.equal(saved.reputation,outcome==='victory'?6:outcome==='retreat'?4:5);
   assert.equal(saved.gold,outcome==='victory'?52:37);
   assert.deepEqual(saved.encDiscard.map(c=>c.uid),[uid]);
   assert.deepEqual(saved.lootDeck,stock);
   assert.equal(saved.campaign.lastQuestOutcome.outcome,'Retreated');
  }
  t.diagnostic(JSON.stringify({mode:outcome,quest:'Q007',site:'L047',source:'paid SD062',severity,
   reputation:visible.reputation,gold:visible.gold,reward:refugeeBattle(visible)?.reward,authenticatedRejoin:true}));
 }finally{for(const player of players)player.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});
