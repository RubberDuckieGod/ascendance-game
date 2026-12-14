'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),net=require('node:net'),{spawn}=require('node:child_process'),{once}=require('node:events'),WebSocket=require('ws');
function game(victory){return {partyHeroes:['Rowan','Aldric'],activeHero:'Rowan',phase:'Hero Phase',round:1,hp:14,actions:3,hero:{x:1,y:0},heroDeck:[],heroHand:[],heroDiscard:[],heroRuntimeStates:{Rowan:{hp:9,maxHp:9,actions:3,x:1,y:0,conditions:[],deck:[],hand:[],discard:[]}},heroKills3259:{Rowan:0,Aldric:0},inventory:{Rowan:[],Aldric:[]},equipped:{Rowan:{Weapon:'EQ045',Armor:'EQ082',Accessory:[]},Aldric:{Weapon:'EQ003',Armor:'EQ086',Shield:'EQ078',Accessory:[]}},partyQuestItems:[],lootDeck:[],lootDiscard:[],equipmentDecks:{Common:['EQ001']},gold:0,reputation:0,xp:{},levels:{},tiles:{'0,0':{id:'L000',name:'Stonebrook',edges:{E:true},enemies:[]},'1,0':{id:'L017',name:'Fallen Watchtower',edges:{W:true,E:true},visited:true,revealResolved:true,enemies:[{id:'E001',type:'Raider',name:'Goblin Raider',hp:1,maxHp:4,armor:0,conditions:[]}]}},pool:[{id:'L006',name:'Goblin Lookout',edges:{W:true},enemies:[],visited:false,searchCount:0,searchLimit:1,reveal:'Abandoned Supplies — Gain 10 Gold.'}],searchDeck:[],encDeck:[],encDiscard:[],campaign:{currentQuest:'Q003',activeEvent:'WE001',instanceId32537:'ISOLATED-LOCATION-33627',day:1,questStatus:{Q003:victory?'Completed':'Available'},q003:{watchtowerRevealed:true,spawned:true,beaconLit:!!victory,resolved:!!victory},afterQuestExplore32920:victory?{active:true,quest:'Q003'}:null,history:[],downtime:false}}}
async function port(){return new Promise((resolve,reject)=>{const s=net.createServer();s.on('error',reject);s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>resolve(p))})})}
async function start(dir,p){const proc=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'..'),env:{...process.env,PORT:String(p),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});let out='';for(const s of [proc.stdout,proc.stderr])s.on('data',d=>{out=(out+d).slice(-6000)});for(let n=0;n<150;n++){if(proc.exitCode!==null)throw Error(out);try{if((await fetch(`http://127.0.0.1:${p}/health`)).ok)return proc}catch(_){}await new Promise(r=>setTimeout(r,40))}proc.kill();throw Error(out||'Isolated server did not start')}
async function stop(proc){if(proc&&proc.exitCode===null){const done=once(proc,'exit');proc.kill('SIGTERM');await done}}
async function client(p,room,hero){const ws=new WebSocket(`ws://127.0.0.1:${p}/ws`),messages=[];ws.on('message',raw=>messages.push(JSON.parse(String(raw))));await once(ws,'open');return {ws,messages,send(type,data){const at=messages.length;ws.send(JSON.stringify({type,room,from:hero,data}));return at},async wait(at,predicate){for(let n=0;n<250;n++){const found=messages.slice(at).find(predicate);if(found)return found;await new Promise(r=>setTimeout(r,10))}throw Error('Missing reply; got '+messages.slice(at).map(m=>m.type).join(','))},async rpc(type,op,extra={}){const id=extra.id||`${type}-${op}-${Date.now()}-${Math.random()}`,at=this.send(type,{id,op,hero,round:1,...extra});return this.wait(at,m=>m.data?.id===id&&/_(ACK|REJECTED)$/.test(m.type))},async canonical(){const at=this.send('REQUEST_STATE',{});return this.wait(at,m=>m.type==='ROOM_STATE')},close(){ws.close()}}}

test('LT167 paid hosted Survey route records both crews, Survivor, physical Map, and the damaged Relay Anchor',{timeout:20000},async t=>{
 const {gameRuntime,occupy}=require('./ironspine-survey-fixture.cjs');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-lt167-survivor-')),p=await port(),sockets=[];
 const runtime=gameRuntime(),g=runtime.g;
 Object.assign(g,{partyHeroes:['Aldric','Lyra'],activeHero:'Aldric',lyra:{x:0,y:0,hp:8,maxHp:8,actions:3,conditions:[]},
  inventory:{Aldric:[],Lyra:[]},equipped:{Aldric:{Accessory:[]},Lyra:{Accessory:[]}},levels:{Aldric:7,Lyra:7},
  lootDeck:['LT001'],lootDiscard:[],equipmentDecks:{Common:[]},
 });
 runtime.init('Q025',['Aldric','Lyra']);
 occupy(runtime,'L096',0,-2,'Lyra');
 occupy(runtime,'L095',0,-1);
 let proc;
 try{
  proc=await start(dir,p);
  const room=async(name,snapshot)=>{
   fs.writeFileSync(path.join(dir,name+'.json'),JSON.stringify({state:{game:snapshot,adventureStarted32723:true}}));
   const [host,peer]=await Promise.all([client(p,name,'Aldric'),client(p,name,'Lyra')]);
   sockets.push(host,peer);
   for(const socket of [host,peer])await socket.wait(socket.send('JOIN',{}),packet=>packet.type==='ROOM_STATE');
   const claim=await host.rpc('TURN_COMMAND','CLAIM_TURN');
   assert.equal(claim.type,'TURN_COMMAND_ACK',claim.data.reason);
   return {host,peer};
  };
  const pay=async socket=>{
   const ack=await socket.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'quest-interaction'});
   assert.equal(ack.type,'TURN_COMMAND_ACK',ack.data.reason);
   return ack;
  };
  const action=async(socket,hero)=>{
   const before=await socket.canonical();
   runtime.g=structuredClone(before.data.game);
   runtime.controlledHero=()=>hero;
   const available=runtime.heroActionCount(hero);
   runtime.genericQuestAction('primary');
   assert.equal(runtime.heroActionCount(hero),available-1);
   await pay(socket);
   const afterPay=await socket.canonical();
   const posted=socket.send('GAME_PATCH_3322',{baseRevision:afterPay.revision,state:{...afterPay.data,game:runtime.g}});
   const committed=await socket.wait(posted,message=>['STATE','STATE_REJECTED','GAME_PATCH_REJECTED_3322'].includes(message.type));
   assert.equal(committed.type,'STATE',committed.data.reason);
   return committed.data.game;
  };
  const crewRoom=await room('LT167-Q025-CREWS',g);
  const crew1=await action(crewRoom.host,'Aldric');
  assert.deepEqual(crew1.campaign.c3RescuedCrewSites,['L095']);
  assert.equal(crew1.actions,2);
  assert.equal((await crewRoom.host.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
  assert.equal((await crewRoom.peer.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const crew2=await action(crewRoom.peer,'Lyra');
  assert.deepEqual(crew2.campaign.c3RescuedCrewSites,['L095','L096']);
  assert.equal(crew2.campaign.questStatus.Q025,'Completed');
  assert.deepEqual((await crewRoom.host.canonical()).data.game.campaign.c3RescuedCrewSites,['L095','L096']);
  runtime.g=JSON.parse(fs.readFileSync(path.join(dir,'LT167-Q025-CREWS.json'),'utf8')).state.game;
  assert.deepEqual(runtime.g.campaign.c3RescuedCrewSites,['L095','L096']);

  runtime.controlledHero=()=> 'Aldric';
  runtime.startCampaignQuest('Q026');
  for(const key of ['roomAuthority3300','heroAuthority3303','resourceAuthority3310','phaseAuthority3311',
   'explorationAuthority3305','legacyPatchAuthority3322'])delete runtime.g[key];
  Object.assign(runtime.g,{activeHero:'Aldric',turnHero:'Aldric',passedHeroes32521:{},actions:3});
  runtime.g.lyra.actions=3;
  occupy(runtime,'L098',0,-2,'Lyra');
  occupy(runtime,'L099',0,-1);
  const survey=await room('LT167-Q026-SURVEY',runtime.g);
  const survivor=await action(survey.host,'Aldric');
  assert.equal(survivor.campaign.c34Quest.flags.optional.survivor,true);
  assert.equal(survivor.campaign.c3SurveyNetworkRestored,undefined);
  assert.deepEqual(survivor.partyQuestItems,[]);
  assert.equal((await survey.host.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
  assert.equal((await survey.peer.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const first=await action(survey.peer,'Lyra');
  assert.deepEqual(Object.values(first.campaign.c34Quest.objectives).map(row=>row.hp),[0,1]);
  assert.deepEqual(first.partyQuestItems,[]);
  const final=await action(survey.peer,'Lyra');
  assert.equal(final.campaign.questStatus.Q026,'Completed');
  assert.equal(final.campaign.c3SurveyNetworkRestored,true);
  assert.deepEqual(final.partyQuestItems,['LT167']);
  assert.deepEqual(final.lootDeck,['LT001']);
  const awards=Object.values(final.campaign.questRewardReceipts33622||{}).filter(row=>row.quest==='Q026');
  assert.deepEqual(awards.map(row=>row.questItems),[['LT167']]);
  runtime.g=structuredClone(final);
  runtime.genericQuestAction('primary');
  assert.equal(runtime.g.lyra.actions,final.lyra.actions);
  assert.deepEqual(runtime.g.partyQuestItems,['LT167']);
  const accepted=await survey.host.canonical();
  runtime.g=structuredClone(accepted.data.game);
  runtime.controlledHero=()=> 'Aldric';
  runtime.startCampaignQuest('Q027');
  const command={id:'LT167-Q027',baseRevision:accepted.revision,fromQuest:'Q026',quest:'Q027',state:{...accepted.data,game:runtime.g}};
  const beginRelay=()=>survey.host.wait(survey.host.send('QUEST_TRANSITION_33626',command),
   message=>/^QUEST_TRANSITION_(?:ACK|REJECTED)_33626$/.test(message.type));
  const transition=await beginRelay();
  assert.equal(transition.type,'QUEST_TRANSITION_ACK_33626',transition.data.reason);
  assert.equal((await beginRelay()).data.duplicate,true);
  const relay=(await survey.peer.canonical()).data.game;
  assert.deepEqual(relay.partyQuestItems,['LT167']);
  assert.deepEqual(Object.values(relay.campaign.c34Quest.objectives).map(({hp,max})=>[hp,max]),[[1,2],[2,2],[2,2]]);
  const saved=JSON.parse(fs.readFileSync(path.join(dir,'LT167-Q026-SURVEY.json'),'utf8')).state.game;
  assert.deepEqual(saved.campaign.c34Quest,relay.campaign.c34Quest);
  assert.deepEqual(saved.partyQuestItems,['LT167']);
  t.diagnostic(JSON.stringify({crews:relay.campaign.c3RescuedCrewSites,network:relay.campaign.c3SurveyNetworkRestored,
   map:relay.partyQuestItems,awards,anchors:relay.campaign.c34Quest.objectives}));
 }finally{for(const socket of sockets)socket.close();await stop(proc);fs.rmSync(dir,{recursive:true,force:true});}
});

test('actual room: Q001 Lookout spawns its own Captain and awards only one Captain’s Orders on a real defeat',{timeout:20000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-q001-lookout-room-')),p=await port(),room='Q001-LOOKOUT-ORDERS',players=[];
 const file=path.join(dir,room+'.json'),g=game(false);
 g.campaign.currentQuest='Q001';g.campaign.questStatus={Q001:'Available'};
 g.campaign.q001={villagers:4,rescued:0,lost:0,fires:1,setupDone:true,captainSpawned:false,resolved:false};
 g.hero={x:0,y:0};g.heroRuntimeStates.Rowan.x=0;
 g.tiles={'0,0':{id:'L000',name:'Stonebrook',terrain:'Village',can:['Forest','Road'],edges:{N:true,E:true,S:true,W:true},enemies:[],revealed:true}};
 g.pool=[{id:'L006',name:'Goblin Lookout',terrain:'Forest',can:['Forest','Road','Goblin Camp','Ruins'],
  edges:{N:true,E:true,S:true,W:false},traits:['Goblin Structure'],enemies:[]}];
 const reservedStock=['LT041','LT031','LT116','LT117'];
 g.lootDeck=reservedStock.slice();
 let child;
 try{
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  child=await start(dir,p);
  const actor=await client(p,room,'Rowan'),peer=await client(p,room,'Aldric');players.push(actor,peer);
  for(const player of players)await player.wait(player.send('JOIN',{}),m=>m.type==='ADVENTURE_RESUME');
  const credential=(await actor.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const draw=await actor.rpc('EXPLORATION_COMMAND','EXPLORE_DRAW',{origin:{x:0,y:0},validTileIds:['L006']});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  assert.equal(draw.data.turn.actions.Rowan,2);
  const placement={id:'place-actual-lookout',tileId:'L006',x:0,y:1,edges:{N:true,E:true,S:true,W:false}};
  fs.mkdirSync(file+'.tmp');
  const failedPlacement=await actor.rpc('EXPLORATION_COMMAND','EXPLORE_PLACE',placement);
  assert.match(failedPlacement.data.reason,/Goblin Lookout could not be saved/);
  assert.equal((await peer.canonical()).data.game.tiles['0,1'],undefined);
  fs.rmdirSync(file+'.tmp');
  const placed=await actor.rpc('EXPLORATION_COMMAND','EXPLORE_PLACE',placement);
  assert.equal(placed.type,'EXPLORATION_COMMAND_ACK',placed.data.reason);
  assert.equal(placed.data.result.lookoutCaptainSpawn1061,true);
  assert.deepEqual(placed.data.state.game.tiles['0,1'].enemies.map(en=>en.workbookId),['E006','E004']);
  assert.equal((await actor.rpc('EXPLORATION_COMMAND','EXPLORE_PLACE',placement)).data.duplicate,true);
  const state=await peer.canonical(),seen=state.data.game;
  const [captain,scout]=seen.tiles['0,1'].enemies;
  const enemyId=captain.roomEnemyId3301;
  assert.equal(captain.workbookId,'E006');assert.equal(scout.workbookId,'E004');
  assert.equal(seen.captainsOrdersSource1061.uid,enemyId);
  assert.equal(seen.captainsOrdersSource1061.stock,'reserved');
  assert.deepEqual(seen.partyQuestItems,[]);assert.deepEqual(seen.lootDeck,reservedStock);

  const stale=structuredClone(state.data);
  stale.game.captainsOrdersSource1061.stage='defeated';
  stale.game.captainsOrdersSource1061.defeat={round:1,hpBefore:10,hpAfter:0,actor:'Rowan'};
  stale.game.partyQuestItems.push('LT122');
  const sent=actor.send('GAME_PATCH_3322',{baseRevision:state.revision,state:stale});
  await actor.wait(sent,m=>['STATE','GAME_PATCH_REJECTED_3322'].includes(m.type));
  const afterFake=(await peer.canonical()).data.game;
  assert.deepEqual(afterFake.partyQuestItems,[]);assert.equal(afterFake.captainsOrdersSource1061.stage,'alive');

  const pay=()=>actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true});
  const world=require('../public/enemy-world-v1074.js');
  const attack=(id,damage,enemy)=>({id,sourceHash1074:world.C.source.sha256,
   changes:[{enemyId,hpDelta:-damage,...(enemy.hp===damage?{remove:true}:{})}],
   enemyEvents1074:[{enemyId,beforeState:enemy.enemyState1074||{},incoming:damage,afterDamage:damage,
    attack:{eventId:id+'-damage',attackerId:'Rowan',isAttack:true,ranged:true,damageType:'Piercing'}}]});
  assert.equal((await pay()).type,'TURN_COMMAND_ACK');
  const first=attack('captain-first-hit',5,afterFake.tiles['0,1'].enemies[0]);
  const woundedAck=await actor.rpc('COMBAT_COMMAND',null,first);
  assert.equal(woundedAck.type,'COMBAT_COMMAND_ACK',woundedAck.data.reason);
  const wounded=(await peer.canonical()).data.game;
  assert.equal(wounded.tiles['0,1'].enemies[0].hp,5);assert.deepEqual(wounded.partyQuestItems,[]);

  assert.equal((await pay()).type,'TURN_COMMAND_ACK');
  const final=attack('captain-final-hit',5,wounded.tiles['0,1'].enemies[0]);
  fs.mkdirSync(file+'.tmp');
  const failed=await actor.rpc('COMBAT_COMMAND',null,final);
  assert.match(failed.data.reason,/Lookout Captain defeat could not be saved/);
  assert.equal((await peer.canonical()).data.game.tiles['0,1'].enemies[0].hp,5);
  fs.rmdirSync(file+'.tmp');
  const defeated=await actor.rpc('COMBAT_COMMAND',null,final);
  assert.equal(defeated.type,'COMBAT_COMMAND_ACK',defeated.data.reason);
  const completed=(await peer.canonical()).data.game;
  assert.deepEqual(completed.partyQuestItems,['LT122']);
  assert.deepEqual(completed.lootDeck,reservedStock);
  assert.deepEqual(completed.tiles['0,1'].enemies.map(e=>e.workbookId),['E004']);
  assert.equal(completed.campaign.q001.rescued,0);assert.equal(completed.campaign.q001.fires,1);
  assert.equal(completed.campaign.questStatus.Q001,'Available');
  assert.equal(completed.campaign.captainsOrders1061.uid,enemyId);
  assert.equal(completed.campaign.captainsOrders1061.eventId,final.id+'-damage');
  for(const player of players)player.close();
  await stop(child);child=await start(dir,p);
  const rejoined=await client(p,room,'Rowan');players.push(rejoined);
  await rejoined.wait(rejoined.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ADVENTURE_RESUME');
  const replay=await rejoined.rpc('COMBAT_COMMAND',null,final);
  assert.ok(replay.data.duplicate||replay.type==='COMBAT_COMMAND_REJECTED');
  assert.deepEqual((await rejoined.canonical()).data.game.campaign.captainsOrders1061,completed.campaign.captainsOrders1061);
  const restored=(await rejoined.canonical()).data.game;
  assert.deepEqual(restored.partyQuestItems,['LT122']);
  assert.deepEqual(restored.lootDeck,reservedStock);
 }finally{for(const player of players)player.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

test('actual restored Q004 room recovers the missing authored War Camp and preserves its exact paid pending draw',{timeout:16000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-q004-war-camp-recovery-')),p=await port(),room='WARCAMP-RECOVERY',sockets=[];
 const g=game(false),file=path.join(dir,room+'.json');
 Object.assign(g.campaign,{currentQuest:'Q004',activeEvent:'WE002',questStatus:{Q004:'Available'},
  genericQuest:{id:'Q004',resolved:false,revealed:{L010:true,L003:true,L007:true},counters:{trails:3},flags:{startingScouts3304:true}}});
 g.hero={x:0,y:0};g.heroRuntimeStates.Rowan.x=0;
 g.tiles={'0,0':{id:'L000',name:'Stonebrook',terrain:'Village',can:['Camp','Forest'],edges:{N:true,E:true,S:true,W:true},enemies:[],revealed:true}};
 for(const [index,id] of ['L010','L003','L007'].entries())g.tiles[`${index+1},0`]={id,terrain:'Forest',
  edges:{W:true,E:true},revealed:true,visited:true,enemies:[]};
 g.pool=[];
 let child;
 try{
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  child=await start(dir,p);
  const actor=await client(p,room,'Rowan');sockets.push(actor);
  await actor.wait(actor.send('JOIN',{}),m=>m.type==='ADVENTURE_RESUME');
  const credential=(await actor.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
  const restored=(await actor.canonical()).data.game;
  assert.deepEqual(restored.pool,[require('../server/masterworks-recon-locations-1061.json').locations.L019]);
  assert.equal(restored.campaign.genericQuest.flags.q004RecoveredWarCamp1061,true);
  await actor.rpc('TURN_COMMAND','CLAIM_TURN');
  const draw=await actor.rpc('EXPLORATION_COMMAND','EXPLORE_DRAW',{origin:{x:0,y:0},validTileIds:['L019']});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  assert.equal(draw.data.result.pending.tile.id,'L019');
  assert.equal(draw.data.turn.actions.Rowan,2);
  await stop(child);child=await start(dir,p);
  const rejoined=await client(p,room,'Rowan');sockets.push(rejoined);
  await rejoined.wait(rejoined.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ADVENTURE_RESUME');
  const resumed=(await rejoined.canonical()).data;
  assert.equal(resumed.explorationAuthority3305.pendingByHero.Rowan.tile.id,'L019');
  assert.equal(resumed.game.campaign.genericQuest.flags.q004RecoveredWarCamp1061,true);
  assert.deepEqual(resumed.game.pool,[]);
 }finally{for(const socket of sockets)socket.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

test('actual room: Scout Tracking Map rejects unpaid or foreign ordering and rolls back an unsaved payment', {timeout:18000}, async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-tracking-map-room-')),p=await port(),room='MAP-AUTHORITY',players=[];
 const file=path.join(dir,room+'.json'),edges={N:1,E:1,S:1,W:1};
 const g=game(false);
 g.activeHero='Aldric';g.hero={x:0,y:0};g.heroRuntimeStates.Rowan.x=0;
 g.tiles={'0,0':{id:'L000',name:'Stonebrook',terrain:'Settlement',can:['Forest'],edges,enemies:[],revealed:true}};
 g.pool=[['L001','Forest Path'],['L003','Woodland Clearing'],['L007','Abandoned Campsite']].map(([id,name])=>({id,name,terrain:'Forest',can:['Settlement','Forest'],edges,enemies:[]}));
 g.inventory.Aldric=[{key:'loot:LT076',kind:'loot',id:'LT076',qty:1}];
 let child;
 try{
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  child=await start(dir,p);
  const actor=await client(p,room,'Aldric'),peer=await client(p,room,'Rowan');players.push(actor,peer);
  for(const player of players)await player.wait(player.send('JOIN',{}),m=>m.type==='ADVENTURE_RESUME');
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const before=(await actor.canonical()).data.game;
  const pay={id:'paid-map',itemKey:'loot:LT076',direction:'E'};
  const command='EXPLORATION_COMMAND',startOp='EXPLORE_MAP_START_1061',orderOp='EXPLORE_MAP_ORDER_1061';
  assert.equal((await actor.rpc(command,orderOp,{token:'unpaid',reverse:true})).type,'EXPLORATION_COMMAND_REJECTED');
  fs.mkdirSync(file+'.tmp');
  const failed=await actor.rpc(command,startOp,pay);
  assert.equal(failed.type,'EXPLORATION_COMMAND_REJECTED');assert.match(failed.data.reason,/could not be saved/);
  fs.rmdirSync(file+'.tmp');
  const rolledBack=(await actor.canonical()).data.game;
  for(const field of ['actions','inventory','lootDiscard','pool'])assert.deepEqual(rolledBack[field],before[field],field);

  const paid=await actor.rpc(command,startOp,pay);
  assert.equal(paid.type,'EXPLORATION_COMMAND_ACK',paid.data.reason);
  const offer=paid.data.exploration.pendingByHero.Aldric.scoutTrackingMapChoice1061;
  assert.deepEqual(offer.options.map(location=>location.id),['L001','L003']);
  const afterPay=(await peer.canonical()).data;
  assert.equal(afterPay.explorationAuthority3305.pendingByHero.Aldric.scoutTrackingMapChoice1061,undefined);
  assert.equal(afterPay.game.actions,before.actions-1);
  assert.deepEqual(afterPay.game.inventory.Aldric,[]);
  assert.deepEqual(afterPay.game.lootDiscard,['LT076']);
  assert.equal((await actor.rpc(command,startOp,pay)).data.duplicate,true);
  assert.equal((await peer.rpc(command,orderOp,{hero:'Aldric',token:offer.token,reverse:true})).type,'EXPLORATION_COMMAND_REJECTED');

  const ordering={id:'order-map',token:offer.token,reverse:true};
  const draw=await actor.rpc(command,orderOp,ordering);
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  assert.equal(draw.data.result.pending.tile.id,'L003');
  assert.deepEqual(draw.data.exploration.pool.map(location=>location.id),['L001','L007']);
  assert.equal((await actor.rpc(command,orderOp,ordering)).data.duplicate,true);
  assert.equal((await actor.rpc(command,'EXPLORE_PLACE',{tileId:'L003',x:0,y:1,edges})).type,'EXPLORATION_COMMAND_REJECTED');
  const place=await actor.rpc(command,'EXPLORE_PLACE',{tileId:'L003',x:1,y:0,edges});
  assert.equal(place.type,'EXPLORATION_COMMAND_ACK',place.data.reason);
  const after=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  assert.equal(after.tiles['1,0'].id,'L003');
  assert.equal(after.actions,before.actions-1);
  assert.deepEqual(after.lootDiscard,['LT076']);
  assert.deepEqual(after.explorationDiscard3304||[],[]);
  assert.ok(after.pool.some(location=>location.id==='L001'));
 }finally{for(const player of players)player.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

test('actual room: Hidden Cache at Q003 Ancient Ruins transfers either printed Exploration relic from physical stock',{timeout:16000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-relic-source-room-')),p=await port(),sockets=[];
 let child;
 try{
  for(const item of ['LT138','LT145']){
   const g=game(false);
   g.hero={x:1,y:0};g.activeHero='Aldric';g.lootDeck=[item];
   g.tiles['1,0']={id:'L005',name:'Ancient Ruins',type:'Ruins',terrain:'Ruins',edges:{W:1},enemies:[],visited:true,revealResolved:true,searchCount:0,searchLimit:1};
   g.searchDeck=[{id:'SD001',name:'Hidden Cache',elig:['Any'],text:'Draw 1 Loot card.',followUp:'Loot'}];
   fs.writeFileSync(path.join(dir,item+'.json'),JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  }
  child=await start(dir,p);
  for(const item of ['LT138','LT145']){
   const actor=await client(p,item,'Aldric');sockets.push(actor);
   await actor.wait(actor.send('JOIN',{}),m=>m.type==='ROOM_STATE');
   assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
   const draw=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'1,0',eligibleCardIds:['SD001']});
   assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
   assert.equal(draw.data.result.pending.card.id,'SD001');
   const reward=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{canonicalHiddenCache1061:true});
   assert.equal(reward.type,'EXPLORATION_COMMAND_ACK',reward.data.reason);
   assert.equal(reward.data.result.hiddenCacheReward.itemId,item);
   const settled=(await actor.canonical()).data.game;
   assert.deepEqual(settled.lootDeck,[]);
   assert.deepEqual(settled.inventory.Aldric,[{key:'loot:'+item,id:item,kind:'loot',qty:1}]);
   assert.equal(settled.tiles['1,0'].searchCount,1);
  }
 }finally{for(const socket of sockets)socket.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

test('actual room: printed Sacred Grove Hidden Cache draws one Ancient Bark from finite stock',{timeout:16000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-ancient-bark-source-')),p=await port(),sockets=[];
 const options=[
  {room:'BARK-HIDDEN-GROVE',id:'L022',name:'Hidden Grove',type:'Sacred Grove',traits:['Outdoor','Sacred Grove'],found:'LT045'},
  {room:'BARK-FOREST-PATH',id:'L001',name:'Forest Path',type:'Trail',traits:['Outdoor','Forest'],found:null},
 ];
 let child;
 try{
  for(const {room,id,name,type,traits} of options){
   const g=game(false);
   g.campaign.currentQuest='Q004';g.campaign.activeEvent='WE002';
   g.hero={x:1,y:0};g.activeHero='Aldric';g.lootDeck=['LT045','LT045'];
   g.campaign.ancientBarkStock1061=2;
   g.tiles['1,0']={id,name,type,terrain:'Forest',traits,edges:{W:1},enemies:[],visited:true,revealResolved:true,searchCount:0,searchLimit:1};
   g.searchDeck=[{id:'SD001',name:'Hidden Cache',elig:['Any'],text:'Draw 1 Loot card.',followUp:'Loot'}];
   fs.writeFileSync(path.join(dir,room+'.json'),JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  }
  child=await start(dir,p);
  for(const {room,found} of options){
   const actor=await client(p,room,'Aldric');sockets.push(actor);
   await actor.wait(actor.send('JOIN',{}),packet=>packet.type==='ROOM_STATE');
   assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
   const draw=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'1,0',eligibleCardIds:['SD001']});
   assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
   assert.equal(draw.data.result.pending.card.id,'SD001');
   const reward=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{canonicalHiddenCache1061:true});
   assert.equal(reward.type,'EXPLORATION_COMMAND_ACK',reward.data.reason);
   assert.equal(reward.data.result.hiddenCacheReward.itemId,found);
   const settled=(await actor.canonical()).data.game;
   assert.equal(settled.lootDeck.filter(id=>id==='LT045').length,found?1:2);
   assert.deepEqual(settled.inventory.Aldric,found?[{key:'loot:LT045',id:'LT045',kind:'loot',qty:1}]:[]);
   assert.equal(settled.tiles['1,0'].searchCount,1);
  }
 }finally{for(const socket of sockets)socket.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

for(const source of [
 {item:'LT064',id:'L001',name:'Forest Path',type:'Trail',terrain:'Forest',traits:['Outdoor','Forest'],quest:'Q003',event:'WE001'},
 {item:'LT064',id:'L068',name:"Scholar's Row",type:'District',terrain:'Urban',traits:['Urban','Academic','Arcane'],quest:'Q014',event:'WE005'},
 {item:'LT065',id:'L045',name:'Ancient Oak',type:'Natural Landmark',terrain:'Forest',traits:['Outdoor','Ancient Tree'],quest:'Q004',event:'WE002'},
 {item:'LT065',id:'L046',name:'Fey Crossing',type:'Magical Landmark',terrain:'Enchanted Forest',traits:['Outdoor','Fey'],quest:'Q004',event:'WE002'},
 {item:'LT065',id:'L068',name:"Scholar's Row",type:'District',terrain:'Urban',traits:['Urban','Academic','Arcane'],quest:'Q014',event:'WE005'},
 {item:'LT069',id:'L047',name:'Merchant Caravan',type:'Caravan',terrain:'Road',traits:['Outdoor','Caravan'],quest:'Q001',event:'WE001'},
 {item:'LT069',id:'L068',name:"Scholar's Row",type:'District',terrain:'Urban',traits:['Urban','Academic','Arcane'],quest:'Q014',event:'WE005'},
])test(`actual room: ${source.id} ${source.name} Hidden Cache transfers one finite ${source.item}`,{timeout:16000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-runic-hidden-cache-')),p=await port(),sockets=[];
 const room=`RUNE-MATERIAL-${source.id}-${source.item}`,file=path.join(dir,room+'.json'),g=game(false);
 const {item,id,name,type,terrain,traits,quest,event}=source;
 Object.assign(g.campaign,{currentQuest:quest,activeEvent:event,questStatus:{[quest]:'Available'}});
 // The fixture starts on a cleared, revealed location. L046 specifically tests eligibility if placed.
 g.hero={x:1,y:0};g.activeHero='Aldric';g.lootDeck=[item,item];
 if(item==='LT065')g.campaign.arcaneResinStock1061=2;
 g.tiles['1,0']={id,name,type,terrain,traits,edges:{W:1},enemies:[],visited:true,revealResolved:true,searchCount:0,searchLimit:1};
 g.searchDeck=[{id:'SD001',name:'Hidden Cache',elig:['Any'],text:'Draw 1 Loot card.',followUp:'Loot'}];
 let child;
 try{
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  child=await start(dir,p);
  for(const hero of ['Aldric','Rowan'])sockets.push(await client(p,room,hero));
  const [actor,peer]=sockets;
  for(const socket of sockets)await socket.wait(socket.send('JOIN',{}),packet=>packet.type==='ROOM_STATE');
  const turn=await actor.rpc('TURN_COMMAND','CLAIM_TURN');
  assert.equal(turn.type,'TURN_COMMAND_ACK',turn.data.reason);
  const starting=turn.data.turn.actions.Aldric;
  const draw=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'1,0',eligibleCardIds:['SD001']});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  assert.equal(draw.data.result.pending.card.id,'SD001');
  assert.equal(draw.data.turn.actions.Aldric,starting-1);
  const resolve={id:'resolve-stocked-cache',canonicalHiddenCache1061:true};
  const reward=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',resolve);
  assert.equal(reward.type,'EXPLORATION_COMMAND_ACK',reward.data.reason);
  assert.equal(reward.data.result.hiddenCacheReward.itemId,item);
  assert.equal((await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',resolve)).data.duplicate,true);
  const disk=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  for(const settled of [(await peer.canonical()).data.game,disk]){
   assert.deepEqual(settled.lootDeck,[item]);
   assert.deepEqual(settled.inventory.Aldric,[{key:'loot:'+item,id:item,kind:'loot',qty:1}]);
   assert.equal(settled.tiles['1,0'].searchCount,1);
   assert.equal(settled.roomAuthority3300.actions.Aldric,starting-1);
  }
 }finally{for(const socket of sockets)socket.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

for(const scenario of [{card:'SD044',name:'Lucky Break',actions:1,hp:14},{card:'SD049',name:'Rotten Floorboards',actions:0,hp:13}])test(
 `actual room: ${scenario.card} resolves Health and Actions on the final paid Search`,{timeout:16000},async()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-last-search-room-')),p=await port(),sockets=[];
  const room=scenario.card+'-FINAL-SEARCH',file=path.join(dir,room+'.json'),g=game(false);
  g.activeHero='Aldric';g.actions=1;
  g.tiles['1,0']={id:'L005',name:'Ancient Ruins',terrain:'Ruins',enemies:[],revealed:true,visited:true,revealResolved:true,searchCount:0,searchLimit:1};
  g.searchDeck=[{id:scenario.card,name:scenario.name,elig:['Any']}];
  g.roomAuthority3300={round:1,phase:'Hero Phase',turnHero:'Aldric',started:{Aldric:true,Rowan:false},
   actions:{Aldric:1,Rowan:0},passed:{Aldric:false,Rowan:false},startSeqByHero:{Aldric:1,Rowan:0},activationSeq:1,seq:4};
  let child;
  try{
   fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
   child=await start(dir,p);
   for(const hero of ['Aldric','Rowan'])sockets.push(await client(p,room,hero));
   for(const socket of sockets)await socket.wait(socket.send('JOIN',{}),packet=>packet.type==='ROOM_STATE');
   const [actor,peer]=sockets;
   const draw=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'1,0',eligibleCardIds:[scenario.card]});
   assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
   assert.equal(draw.data.turn.actions.Aldric,0);
   const args={id:'resolve-'+scenario.card,canonicalSearchStats1061:true};
   fs.mkdirSync(file+'.tmp');
   const failure=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',args);
   assert.match(failure.data.reason,/Search reward could not be saved/);
   const unchanged=(await peer.canonical()).data.game;
   assert.equal(unchanged.hp,14);assert.equal(unchanged.tiles['1,0'].searchCount,0);
   fs.rmdirSync(file+'.tmp');
   const resolved=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',args);
   assert.equal(resolved.type,'EXPLORATION_COMMAND_ACK',resolved.data.reason);
   assert.equal(resolved.data.turn.actions.Aldric,scenario.actions);
   assert.deepEqual(resolved.data.result.searchStats1061,{name:scenario.name,actions:scenario.actions,
    damage:scenario.hp===14?[]:[{hero:'Aldric',amount:1}]});
   assert.equal((await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',args)).data.duplicate,true);
   const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
   for(const current of [saved,(await peer.canonical()).data.game]){
    assert.equal(current.actions,scenario.actions);assert.equal(current.hp,scenario.hp);
    assert.equal(current.tiles['1,0'].searchCount,1);
   }
  }finally{for(const socket of sockets)socket.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
 });

for(const {kind,itemId,price,event} of [
 {kind:'loot',itemId:'LT096',price:8,event:'WE001'},
 {kind:'loot',itemId:'LT075',price:0,event:'WE001'},
 {kind:'equipment',itemId:'EQ097',price:72,event:'WE002'},
])test(`actual room: SD080 holds the final Search for one stocked purchase and rolls back a failed write (${itemId}, ${event})`,{timeout:20000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-lost-merchant-room-')),p=await port(),sockets=[];
 const room='SD080-LOST-MERCHANT',file=path.join(dir,room+'.json'),g=game(false);
 g.activeHero='Aldric';g.gold=100;g.actions=1;
 if(event==='WE002')Object.assign(g.campaign,{activeEvent:event,currentQuest:'Q004',questStatus:{Q004:'Available'}});
 g.tiles['1,0']={id:'L001',name:'Forest Path',terrain:'Forest',enemies:[],revealed:true,visited:true,revealResolved:true,searchCount:0,searchLimit:1};
 g.searchDeck=[{id:'SD080',name:'Lost Merchant',elig:['Forest']}];
 g.lootDeck=[kind==='loot'?itemId:'LT096'];g.equipmentDecks={Common:['EQ097']};
 g.roomAuthority3300={round:1,phase:'Hero Phase',turnHero:'Aldric',started:{Aldric:true,Rowan:false},
  actions:{Aldric:1,Rowan:0},passed:{Aldric:false,Rowan:false},startSeqByHero:{Aldric:1,Rowan:0},activationSeq:1,seq:4};
 let child;
 try{
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  child=await start(dir,p);
  for(const hero of ['Aldric','Rowan'])sockets.push(await client(p,room,hero));
  for(const socket of sockets)await socket.wait(socket.send('JOIN',{}),packet=>packet.type==='ROOM_STATE');
  const [actor,peer]=sockets;
  const credential=(await actor.wait(0,packet=>packet.type==='REJOIN_CREDENTIAL')).data.token;
  const peerCredential=(await peer.wait(0,packet=>packet.type==='REJOIN_CREDENTIAL')).data.token;
  const draw=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'1,0',eligibleCardIds:['SD080']});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  assert.equal(draw.data.turn.actions.Aldric,0);
  const resolved=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE');
  assert.equal(resolved.type,'EXPLORATION_COMMAND_ACK',resolved.data.reason);
  assert.equal(resolved.data.result.lostMerchant1061.opened,true);
  const before=(await peer.canonical()).data.game;
  assert.equal(before.roomAuthority3300.turnHero,'Aldric');
  const buy={id:'buy-stocked-item',itemId,kind,baseResourceSeq:before.resourceAuthority3310.seq,quotedPrice:price};
  assert.equal((await peer.rpc('MECHANICS_COMMAND','MERCHANT_BUY',buy)).type,'MECHANICS_COMMAND_REJECTED');
  const absent=await actor.rpc('MECHANICS_COMMAND','MERCHANT_BUY',{...buy,id:'absent-potion',kind:'loot',itemId:'LT001',quotedPrice:10});
  assert.equal(absent.type,'MECHANICS_COMMAND_REJECTED');
  if(event==='WE002'){
   const stale=await actor.rpc('MECHANICS_COMMAND','MERCHANT_BUY',{...buy,id:'outdated-world-event-price',quotedPrice:55});
   assert.equal(stale.type,'MECHANICS_COMMAND_REJECTED');
   assert.match(stale.data.reason,/merchant price changed/);
  }
  fs.mkdirSync(file+'.tmp');
  const failed=await actor.rpc('MECHANICS_COMMAND','MERCHANT_BUY',buy);
  assert.match(failed.data.reason,/Lost Merchant transaction could not be saved/);
  assert.deepEqual((await peer.canonical()).data.game,before);
  fs.rmdirSync(file+'.tmp');
  const accepted=await actor.rpc('MECHANICS_COMMAND','MERCHANT_BUY',buy);
  assert.equal(accepted.type,'MECHANICS_COMMAND_ACK',accepted.data.reason);
  assert.equal(accepted.data.result.price,price);
  assert.equal((await actor.rpc('MECHANICS_COMMAND','MERCHANT_BUY',buy)).data.duplicate,true);
  for(const socket of sockets)socket.close();
  await stop(child);child=await start(dir,p);
  const resumed=await client(p,room,'Aldric');sockets.push(resumed);
  const joined=await resumed.wait(resumed.send('JOIN',{rejoinToken3321:credential}),packet=>packet.type==='ROOM_STATE');
  for(const settled of [joined.data.game,JSON.parse(fs.readFileSync(file,'utf8')).state.game]){
   assert.equal(settled.gold,100-price);assert.equal(settled.actions,0);assert.equal(settled.activeMerchant.closed,true);
   assert.deepEqual(settled.lootDeck,kind==='loot'?[]:['LT096']);
   assert.deepEqual(settled.equipmentDecks.Common,kind==='equipment'?[]:['EQ097']);
   assert.deepEqual(settled.inventory.Aldric,[{key:`${kind}:${itemId}`,kind,id:itemId,qty:1}]);
   assert.equal(settled.tiles['1,0'].searchCount,1);
  }
  if(itemId==='LT075'){
   // Open only the between-Quest services on the saved inventory from the paid Search.
   resumed.close();await stop(child);
   const checkpoint=JSON.parse(fs.readFileSync(file,'utf8')),campaign=checkpoint.state.game.campaign;
   const completion={quest:'Q003',event:'WE001',day:1,outcome:'Completed'};
   Object.assign(campaign,{downtime:true,day:2,lastQuestOutcome:completion,history:[completion],
    afterQuestExplore32920:{active:false},afterQuestExploreDismissed32920:{Q003:true}});
   campaign.questStatus.Q003='Completed';
   fs.writeFileSync(file,JSON.stringify(checkpoint));child=await start(dir,p);
   const rejoin=async(hero,token)=>{
    const socket=await client(p,room,hero);sockets.push(socket);
    await socket.wait(socket.send('JOIN',{rejoinToken3321:token}),packet=>packet.type==='ROOM_STATE');
    return socket;
   };
   const donor=await rejoin('Aldric',credential),recipient=await rejoin('Rowan',peerCredential);
   const resourceChange=async(socket,change,reason,id)=>{
    const packet=await socket.wait(socket.send('REQUEST_RESOURCE_STATE',{}),m=>m.type==='RESOURCE_STATE');
    const {lore,evidence,partyResources1058,goldLedger1067,...resources}=structuredClone(packet.data.resources);
    change(resources);
    return {id,baseSeq:packet.data.seq,resources,reason};
   };
   const paint={key:'loot:LT075',kind:'loot',id:'LT075',qty:1};
   const trade=await resourceChange(donor,resources=>{
    assert.deepEqual(resources.inventory.Aldric.splice(0,1),[paint]);
    resources.inventory.Rowan.push(paint);
   },'inventory-trade','trade-earned-paint');
   assert.equal((await recipient.rpc('RESOURCE_COMMAND',null,trade)).type,'RESOURCE_COMMAND_REJECTED');
   const transferred=await donor.rpc('RESOURCE_COMMAND',null,trade);
   assert.equal(transferred.type,'RESOURCE_COMMAND_ACK',transferred.data.reason);
   assert.equal((await donor.rpc('RESOURCE_COMMAND',null,trade)).data.duplicate,true);
   const carried=(await donor.canonical()).data.game;
   assert.deepEqual(carried.inventory,{Aldric:[],Rowan:[paint]});
   const sale=await resourceChange(recipient,resources=>{
    assert.deepEqual(resources.inventory.Rowan.splice(0,1),[paint]);
   },'inventory-sale','sell-earned-paint');
   const inflated={...sale,id:'overpriced-paint',resources:{...sale.resources,gold:101}};
   assert.equal((await recipient.rpc('RESOURCE_COMMAND',null,inflated)).type,'RESOURCE_COMMAND_REJECTED');
   const sold=await recipient.rpc('RESOURCE_COMMAND',null,sale);
   assert.equal(sold.type,'RESOURCE_COMMAND_ACK',sold.data.reason);
   assert.equal((await recipient.rpc('RESOURCE_COMMAND',null,sale)).data.duplicate,true);
   const final=(await donor.canonical()).data.game,saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
   for(const state of [final,saved]){
    assert.equal(state.gold,100);assert.deepEqual(state.lootDeck,[]);
    assert.deepEqual(state.inventory,{Aldric:[],Rowan:[]});
   }
   t.diagnostic('Paid Forest Search bought the only Paint for 0 Gold; a prepared Stonebrook Downtime used that same copy for a living ally transfer and its printed 0-Gold sale.');
  }
 }finally{for(const socket of sockets)socket.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

test('actual room: each stocked gem and LT113 Royal Seal come from one paid source-matched Hidden Cache', { timeout: 28000 }, async () => {
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-gem-source-room-')),p=await port(),sockets=[];
 const gems=['LT101','LT102','LT103','LT104'];
 const sources=gems.map(item=>({item,tile:{id:'L005',name:'Ancient Ruins',type:'Ruins',terrain:'Ruins'}}));
 sources.push({item:'LT113',quest:'Q011',tile:{id:'L025',name:'Treasure Vault',type:'Vault',terrain:'Fortress'}});
 let child;
 try {
  for(const {item,quest,tile} of sources){
   const g=game(false);
   if(quest==='Q011'){
    Object.assign(g.campaign,{currentQuest:quest,activeEvent:'WE004',questStatus:{[quest]:'Available'}});
    g.tiles['0,0']={id:'L020',name:'Goblin Fortress Gate',terrain:'Fortress',edges:{E:true},enemies:[],revealed:true};
   }
   g.activeHero='Aldric';
   g.lootDeck=[item];
   g.tiles['1,0']={...tile,edges:{W:1},enemies:[],revealed:true,visited:true,revealResolved:true,searchCount:0,searchLimit:2};
   g.searchDeck=[{id:'SD001',name:'Hidden Cache',elig:['Any'],text:'Draw 1 Loot card.',followUp:'Loot'}];
   fs.writeFileSync(path.join(dir,item+'.json'),JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  }
  child=await start(dir,p);
  for(const {item} of sources){
   const actor=await client(p,item,'Aldric');sockets.push(actor);
   const peer=await client(p,item,'Rowan');sockets.push(peer);
   for(const socket of [actor,peer])await socket.wait(socket.send('JOIN',{}),m=>m.type==='ROOM_STATE');
   assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
   const draw=()=>actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'1,0',eligibleCardIds:['SD001']});
   assert.equal((await draw()).data.result.pending.card.id,'SD001');
   const args={canonicalHiddenCache1061:true,id:'source-matched-cache-'+item};
   const reward=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',args);
   assert.equal(reward.type,'EXPLORATION_COMMAND_ACK',reward.data.reason);
   assert.equal(reward.data.result.hiddenCacheReward.itemId,item);
   const paid=(await peer.canonical()).data.game;
   assert.equal(paid.actions,2);
   assert.deepEqual(paid.lootDeck,[]);
   assert.deepEqual(paid.inventory.Aldric,[{key:'loot:'+item,id:item,kind:'loot',qty:1}]);
   assert.deepEqual(paid.inventory.Rowan,[]);
   assert.equal((await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',args)).data.duplicate,true);
   assert.equal((await draw()).type,'EXPLORATION_COMMAND_ACK');
   const empty=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{canonicalHiddenCache1061:true});
   assert.deepEqual(empty.data.result.hiddenCacheReward,{kind:'loot',itemId:null});
   const unchanged=(await peer.canonical()).data.game;
   assert.equal(unchanged.actions,1);
   assert.deepEqual(unchanged.inventory.Aldric,paid.inventory.Aldric);
   assert.deepEqual(unchanged.lootDeck,[]);
   assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir,item+'.json'),'utf8')).state.game.inventory.Aldric,paid.inventory.Aldric);
   for(const socket of [actor,peer])socket.close();
  }
 } finally {
  for(const socket of sockets)socket.close();
  await stop(child);
  fs.rmSync(dir,{recursive:true,force:true});
 }
});

test('LT127, LT128, LT132 and LT133 remain reserved after paid Hidden Caches at their printed source terrain', {timeout:20000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-story-quest-items-')),p=await port(),sockets=[];
 const cases=[
  {quest:'Q004',event:'WE002',tile:{id:'L022',name:'Hidden Grove',terrain:'Forest',type:'Sacred Grove',traits:['Outdoor','Sacred Grove']},
   reserved:['LT127']},
  {quest:'Q006',event:'WE002',tile:{id:'L024',name:'Ritual Circle',terrain:'Ruins',type:'Ritual Site',traits:['Outdoor','Ritual Site']},
   reserved:['LT128']},
  {quest:'Q003',event:'WE001',tile:{id:'L005',name:'Ancient Ruins',terrain:'Ruins',type:'Ruins',traits:['Outdoor','Ruins']},
   reserved:['LT132','LT133']},
 ];
 const ordinary='LT001';
 let child;
 try{
  for(const {quest,event,tile,reserved} of cases){
   const g=game(false);
   g.activeHero='Aldric';g.hero={x:1,y:0};
   Object.assign(g.campaign,{currentQuest:quest,activeEvent:event,questStatus:{[quest]:'Available'}});
   g.tiles['1,0']={...tile,edges:{W:1},revealed:true,visited:true,revealResolved:true,enemies:[],ritualTokens:0,
    searchCount:0,searchLimit:1};
   g.lootDeck=[...reserved,ordinary];
   g.searchDeck=[{id:'SD001',name:'Hidden Cache',elig:['Any'],text:'Draw 1 Loot card.',followUp:'Loot'}];
   fs.writeFileSync(path.join(dir,quest+'.json'),JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  }
  child=await start(dir,p);
  for(const {quest,tile:{id:tileId},reserved} of cases){
   const actor=await client(p,quest,'Aldric'),peer=await client(p,quest,'Rowan');
   sockets.push(actor,peer);
   for(const socket of [actor,peer])await socket.wait(socket.send('JOIN',{}),m=>m.type==='ROOM_STATE');
   assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
   const draw=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'1,0',eligibleCardIds:['SD001']});
   assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
   assert.equal(draw.data.result.pending.card.id,'SD001');
   const args={id:'story-reserved-'+quest,canonicalHiddenCache1061:true};
   const reward=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',args);
   assert.equal(reward.type,'EXPLORATION_COMMAND_ACK',reward.data.reason);
   assert.equal(reward.data.result.hiddenCacheReward.itemId,ordinary);
   const replay=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',args);
   assert.equal(replay.data.duplicate,true);
   const shown=(await peer.canonical()).data.game,saved=JSON.parse(fs.readFileSync(path.join(dir,quest+'.json'),'utf8')).state.game;
   for(const current of [shown,saved]){
    assert.equal(current.tiles['1,0'].id,tileId);
    assert.equal(current.tiles['1,0'].searchCount,1);
    assert.equal(current.actions,2);
    assert.deepEqual(current.lootDeck,reserved);
    assert.deepEqual(current.partyQuestItems,[]);
    assert.deepEqual(current.inventory,{Aldric:[{id:ordinary,key:'loot:'+ordinary,kind:'loot',qty:1}],Rowan:[]});
   }
   t.diagnostic(JSON.stringify({quest,tileId,reserved,draw:ordinary,actions:[3,2],saved:true,replayed:true}));
  }
 }finally{for(const socket of sockets)socket.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true});}
});

function authoredCampaignLocations(file, registry){
 const data=fs.readFileSync(path.join(__dirname,'../public',file),'utf8');
 const line=data.split('\n').find(row=>row.trimStart().startsWith(`const ${registry}=`));
 return Object.fromEntries(JSON.parse(line.slice(line.indexOf('=')+1,-1)).map(tile=>[tile.id,tile]));
}

for(const [location,quest,event,expected] of [
 ['L018','Q009','WE003','LT100'],['L031','Q009','WE003','LT100'],
 ['L098','Q025','WE009','LT100'],['L095','Q025','WE009',null],
])test(`LT100 paid ${location} Hidden Cache applies the printed Rare Mine source`,{timeout:16000},async()=>{
 const old=authoredCampaignLocations('core-locations-3363.js','CORE_LOCATIONS_3363');
 const ironspine=authoredCampaignLocations('campaign34-3340.js','C34_LOCATIONS');
 const tile=old[location]||ironspine[location],g=game(false);
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-rare-mine-dwarven-steel-')),p=await port(),sockets=[];
 const room=`RARE-MINE-${location}`,file=path.join(dir,room+'.json');
 const stock=['LT100','LT100','LT100'];
 Object.assign(g.campaign,{currentQuest:quest,activeEvent:event,questStatus:{[quest]:'Available'},dwarvenSteelStock1061:3});
 delete g.campaign.q003;
 Object.assign(g,{activeHero:'Aldric',lootDeck:stock,searchDeck:[{id:'SD001',name:'Hidden Cache',elig:['Any'],
  text:'Draw 1 Loot card.',followUp:'Loot'}]});
 g.tiles['1,0']={...tile,edges:{W:1},enemies:[],revealed:true,visited:true,revealResolved:true,searchCount:0};
 let child;
 try{
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  child=await start(dir,p);
  const [actor,peer]=await Promise.all(['Aldric','Rowan'].map(hero=>client(p,room,hero)));
  sockets.push(actor,peer);
  for(const socket of sockets)await socket.wait(socket.send('JOIN',{}),row=>row.type==='ROOM_STATE');
  const claim=await actor.rpc('TURN_COMMAND','CLAIM_TURN');
  assert.equal(claim.type,'TURN_COMMAND_ACK',claim.data.reason);
  const draw=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'1,0',eligibleCardIds:['SD001']});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  assert.equal(draw.data.result.pending.card.id,'SD001');
  const actions=claim.data.turn.actions.Aldric-1;
  assert.equal(draw.data.turn.actions.Aldric,actions);
  const resolve={id:`resolve-${location}-rare-mine-cache`,canonicalHiddenCache1061:true};
  const award=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',resolve);
  assert.equal(award.type,'EXPLORATION_COMMAND_ACK',award.data.reason);
  assert.deepEqual(award.data.result.hiddenCacheReward,{kind:'loot',itemId:expected});
  assert.equal((await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',resolve)).data.duplicate,true);
  for(const state of [(await peer.canonical()).data.game,JSON.parse(fs.readFileSync(file,'utf8')).state.game]){
   assert.deepEqual(state.inventory.Aldric,expected?[{key:'loot:LT100',id:'LT100',kind:'loot',qty:1}]:[]);
   assert.deepEqual(state.lootDeck,expected?stock.slice(1):stock);
   assert.equal(state.tiles['1,0'].searchCount,1);
   assert.equal(state.roomAuthority3300.actions.Aldric,actions);
  }
 }finally{for(const socket of sockets)socket.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

for(const [severity,use] of [[1,true],[1,false],[3,true],[7,false]])test(`LT157 room Magma Vent severity ${severity} saves the holder’s ${use?'use':'decline'} decision before committing lethal damage`,{timeout:20000},async()=>{
 const locations=authoredCampaignLocations('campaign34-3340.js','C34_LOCATIONS');
 const location=(id,visited)=>({...locations[id],enemies:[],revealed:true,revealResolved:true,visited});
 const g=game(false),heart={id:'LT157',key:'loot:LT157',kind:'loot',qty:1};
 Object.assign(g,{activeHero:'Aldric',hp:1,conditions:['Weakened'],hero:{x:1,y:0},tiles:{
  '0,0':location('L106',false),'1,0':location('L107',true),
 },pool:[],inventory:{Aldric:[],Rowan:[heart]}});
 Object.assign(g.campaign,{currentQuest:'Q029',activeEvent:'WE010',questStatus:{Q029:'Available'}});
 if(severity>1)g.heroRuntimeStates.Rowan.x=0;
 const vent=require('../public/encounter-deck-rules-33624.js').catalog(g).find(row=>row.id==='EN056');
 g.encDeck=[{...vent,fixedSeverity:severity}];
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-phoenix-magma-vent-room-')),p=await port(),room='MAGMA-VENT-HEART',clients=[];
 const file=path.join(dir,room+'.json'),read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 let host;
 const join=async(hero,token)=>{
  const socket=await client(p,room,hero);clients.push(socket);
  const at=socket.send('JOIN',token?{rejoinToken3321:token}:{});
  await socket.wait(at,m=>m.type==='ROOM_STATE');
  return {socket,token:(await socket.wait(at,m=>m.type==='REJOIN_CREDENTIAL')).data.token};
 };
 const explore=(actor,op,args)=>actor.rpc('EXPLORATION_COMMAND',op,args);
 const beforeDamage=state=>{
  assert.equal(state.game.hp,1);assert.deepEqual(state.game.inventory.Rowan,[heart]);
  assert.equal(state.game.campaign.phoenixHeartSpent33612,undefined);assert.equal(state.game.campaign.heroFates?.Aldric,undefined);
 };
 try{
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  host=await start(dir,p);
  const target=await join('Aldric'),holder=await join('Rowan');
  assert.equal((await target.socket.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  assert.equal((await target.socket.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1})).type,'TURN_COMMAND_ACK');
  const move=await target.socket.rpc('HERO_COMMAND',null,{changes:[{hero:'Aldric',to:{x:0,y:0}}]});
  assert.equal(move.type,'HERO_COMMAND_ACK',move.data.reason);
  const draw=await explore(target.socket,'ENCOUNTER_DRAW',{source:'First Visit',origin:{x:0,y:0,firstVisitTileKey:'0,0'}});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  const pending=draw.data.result.pending,serial=pending.encounterSerial33621;
  assert.equal(pending.card.id,'EN056');assert.equal(pending.severity,severity);
  const saveAldric=severity===1?'use-phoenix-heart':'use-phoenix-heart:Aldric';
  const decision=use?saveAldric:'decline-phoenix-heart';
  const resolve={id:'settle-lethal-magma-vent',encounterSerial33621:serial};
  const choose={id:'owner-heart-choice',encounterActor:'Aldric',encounterSerial33621:serial,choice:decision};
  const ownerChoice=(socket,args=choose)=>explore(socket,'HAZARD_OWNER_CHOICE_1070',args);
  assert.match((await explore(target.socket,'ENCOUNTER_RESOLVE',resolve)).data.reason,/Wait for Rowan’s Phoenix Heart choice/);
  assert.match((await explore(target.socket,'ENCOUNTER_RESOLVE',{...resolve,encounterChoices1070:{'phoenix-heart':saveAldric}})).data.reason,/Wait for Rowan’s Phoenix Heart choice/);
  assert.equal((await ownerChoice(target.socket,{...choose,id:'target-cannot-spend'})).type,'EXPLORATION_COMMAND_REJECTED');
  assert.equal((await ownerChoice(holder.socket,{...choose,id:'old-encounter',encounterSerial33621:serial-1})).type,'EXPLORATION_COMMAND_REJECTED');
  fs.mkdirSync(file+'.tmp');
  try{
   assert.match((await ownerChoice(holder.socket)).data.reason,/choice could not be saved/);
   const current=(await target.socket.canonical()).data;beforeDamage(current);
   assert.equal(current.explorationAuthority3305.pendingByHero.Aldric.hazardChoices1070,undefined);
  }finally{fs.rmdirSync(file+'.tmp');}
  assert.equal((await ownerChoice(holder.socket)).type,'EXPLORATION_COMMAND_ACK');
  assert.equal((await ownerChoice(holder.socket)).data.duplicate,true);
  assert.equal((await ownerChoice(holder.socket,{...choose,id:'change-saved-decision',choice:use?'decline-phoenix-heart':saveAldric})).type,'EXPLORATION_COMMAND_REJECTED');
  const decided=read();beforeDamage(decided);
  assert.equal(decided.explorationAuthority3305.pendingByHero.Aldric.hazardChoices1070.Rowan,decision);

  await stop(host);host=await start(dir,p);
  const actor=(await join('Aldric',target.token)).socket,peer=(await join('Rowan',holder.token)).socket;
  const pendingState=(await peer.canonical()).data;beforeDamage(pendingState);
  assert.equal(pendingState.explorationAuthority3305.pendingByHero.Aldric.hazardChoices1070.Rowan,decision);
  assert.match((await explore(actor,'ENCOUNTER_RESOLVE',{...resolve,id:'stale-resolution',encounterSerial33621:serial+1})).data.reason,/current Magma Vent/);
  fs.mkdirSync(file+'.tmp');
  try{
   assert.match((await explore(actor,'ENCOUNTER_RESOLVE',resolve)).data.reason,/Magma Vent could not be saved/);
   beforeDamage((await peer.canonical()).data);
   assert.equal(read().explorationAuthority3305.pendingByHero.Aldric.hazardChoices1070.Rowan,decision);
  }finally{fs.rmdirSync(file+'.tmp');}
  const resolved=await explore(actor,'ENCOUNTER_RESOLVE',resolve);
  assert.equal(resolved.type,'EXPLORATION_COMMAND_ACK',resolved.data.reason);
  assert.equal((await explore(actor,'ENCOUNTER_RESOLVE',resolve)).data.duplicate,true);
  const fullHealth=require('../public/status-rules-33627.js').maxHp(g,'Aldric');
  const check=state=>{
   const result=state.game;
   assert.equal(result.hp,use?fullHealth:0);
   assert.equal(result.campaign.heroFates?.Aldric?.status,use?undefined:severity===1?'Lost':'Downed');
   assert.equal(result.heroRuntimeStates.Rowan.hp,severity===1?9:severity===3?8:7);
   assert.equal(result.tiles['0,0'].enemies.filter(row=>row.workbookId==='E061').length,Number(severity===7));
   assert.equal(result.campaign.phoenixHeartSpent33612,use?true:undefined);
   assert.deepEqual(result.campaign.magmaVentPhoenixHeart1061,use?{owner:'Rowan',target:'Aldric',cardId:'LT157',encounterSerial:serial,
    quest:'Q029',health:fullHealth}:undefined);
   assert.deepEqual(result.inventory.Rowan,[heart]);assert.deepEqual(result.conditions,['Weakened']);
   assert.equal(result.actions,use?2:0);
   assert.equal(result.encDiscard.filter(row=>row.id==='EN056').length,1);
   assert.equal(state.explorationAuthority3305.pendingByHero.Aldric,undefined);
  };
  check((await peer.canonical()).data);check(read());
  if(use){
   const canonical=await peer.canonical();
   const at=peer.send('GAME_PATCH_3322',{baseRevision:canonical.revision,state:pendingState});
   await peer.wait(at,m=>['STATE','GAME_PATCH_REJECTED_3322'].includes(m.type));
   check((await peer.canonical()).data);
  }
  await stop(host);host=await start(dir,p);
  const rejoined=(await join('Aldric',target.token)).socket;
  check((await rejoined.canonical()).data);
  assert.equal((await explore(rejoined,'ENCOUNTER_RESOLVE',resolve)).type,'EXPLORATION_COMMAND_REJECTED');
  check((await rejoined.canonical()).data);
 }finally{for(const socket of clients)socket.close();await stop(host);fs.rmSync(dir,{recursive:true,force:true});}
});

const activeHeroPhoenixHazards=[
 {id:'EN076',name:'Black Squall',location:'L173',locationName:'Wreckers’ Beach',neighbor:'L172',quest:'Q050',event:'WE017',
  meter:'c5Doomtide',severity:4,receipt:'blackSquallPhoenixHeart1061',marker:'c56Gale',text:'Suffer 1 damage'},
 {id:'EN104',name:'Falling Starfire',location:'L208',locationName:'Scorched Road',neighbor:'L207',quest:'Q062',event:'WE021',
  meter:'c6Sunfall',severity:1,receipt:'fallingStarfirePhoenixHeart1061',marker:'c56Heat',text:'Active Hero suffers1'},
];
for(const hazard of activeHeroPhoenixHazards)for(const use of [true,false])test(`LT157 room ${hazard.name} at ${hazard.locationName} saves the holder’s ${use?'use':'decline'}`,{timeout:20000},async()=>{
 const locations=authoredCampaignLocations('campaign56-3350.js','C56_LOCATIONS');
 const tile=(id,edges)=>({...locations[id],edges,enemies:[],revealed:true,revealResolved:true,visited:true});
 const g=game(false),heart={id:'LT157',key:'loot:LT157',kind:'loot',qty:1};
 Object.assign(g,{activeHero:'Aldric',hp:1,conditions:['Weakened'],hero:{x:0,y:0},tiles:{
  '0,0':tile(hazard.location,{S:true}),'0,1':tile(hazard.neighbor,{N:true}),
 },pool:[],inventory:{Aldric:[],Rowan:[heart]}});
 Object.assign(g.heroRuntimeStates.Rowan,{x:0,y:1});
 Object.assign(g.campaign,{currentQuest:hazard.quest,activeEvent:hazard.event,questStatus:{[hazard.quest]:'Available'},[hazard.meter]:2});
 const card=require('../public/encounter-deck-rules-33624.js').catalog(g).find(row=>row.id===hazard.id);
 assert.equal(hazard.severity===1?card.a:card.b,hazard.text);g.encDeck=[{...card,fixedSeverity:hazard.severity}];
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-phoenix-hazard-room-')),p=await port(),room=hazard.id+'-HEART',clients=[];
 const file=path.join(dir,room+'.json'),read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 const join=async(hero,token)=>{
  const socket=await client(p,room,hero);clients.push(socket);
  const at=socket.send('JOIN',token?{rejoinToken3321:token}:{});
  await socket.wait(at,m=>m.type==='ROOM_STATE');
  return {socket,token:(await socket.wait(at,m=>m.type==='REJOIN_CREDENTIAL')).data.token};
 };
 const exploration=(actor,op,args)=>actor.rpc('EXPLORATION_COMMAND',op,args);
 let host;
 try{
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  host=await start(dir,p);
  const actor=await join('Aldric'),holder=await join('Rowan');
  assert.equal((await actor.socket.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const draw=await exploration(actor.socket,'ENCOUNTER_DRAW',{source:'Travel',origin:{}});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  const pending=draw.data.result.pending,serial=pending.encounterSerial33621;
  assert.equal(pending.card.id,hazard.id);assert.equal(pending.severity,hazard.severity);
  assert.deepEqual(pending.origin,{x:0,y:0,hero:'Aldric'});
  const resolve={id:'settle-black-squall',encounterSerial33621:serial};
  const choice=use?'use-phoenix-heart':'decline-phoenix-heart';
  const decision={id:'black-squall-holder-choice',encounterActor:'Aldric',encounterSerial33621:serial,choice};
  const decide=(socket,args=decision)=>exploration(socket,'HAZARD_OWNER_CHOICE_1070',args);
  assert.match((await exploration(actor.socket,'ENCOUNTER_RESOLVE',{...resolve,encounterChoices1070:{'phoenix-heart':'use-phoenix-heart'}})).data.reason,/Wait for Rowan’s Phoenix Heart choice/);
  assert.equal((await decide(actor.socket,{...decision,id:'not-owner'})).type,'EXPLORATION_COMMAND_REJECTED');
  assert.equal((await decide(holder.socket,{...decision,id:'stale-choice',encounterSerial33621:serial-1})).type,'EXPLORATION_COMMAND_REJECTED');
  const savedBeforeChoice=read();fs.mkdirSync(file+'.tmp');
  try{
   assert.match((await decide(holder.socket)).data.reason,/choice could not be saved/);
   assert.deepEqual(read(),savedBeforeChoice);
  }finally{fs.rmdirSync(file+'.tmp');}
  assert.equal((await decide(holder.socket)).type,'EXPLORATION_COMMAND_ACK');
  assert.equal((await decide(holder.socket)).data.duplicate,true);
  const revisedChoice=use?'decline-phoenix-heart':'use-phoenix-heart';
  assert.equal((await decide(holder.socket,{...decision,id:'change-choice',choice:revisedChoice})).type,'EXPLORATION_COMMAND_REJECTED');
  await stop(host);host=await start(dir,p);
  const owner=(await join('Aldric',actor.token)).socket,peer=(await join('Rowan',holder.token)).socket;
  const rejoined=read();assert.equal(rejoined.explorationAuthority3305.pendingByHero.Aldric.hazardChoices1070.Rowan,choice);
  assert.equal(rejoined.game.hp,1);assert.equal(rejoined.game.campaign.phoenixHeartSpent33612,undefined);
  fs.mkdirSync(file+'.tmp');
  try{
   assert.match((await exploration(owner,'ENCOUNTER_RESOLVE',resolve)).data.reason,/could not be saved/);
   assert.deepEqual(read(),rejoined);
  }finally{fs.rmdirSync(file+'.tmp');}
  const settled=await exploration(owner,'ENCOUNTER_RESOLVE',resolve);
  assert.equal(settled.type,'EXPLORATION_COMMAND_ACK',settled.data.reason);
  assert.equal((await exploration(owner,'ENCOUNTER_RESOLVE',resolve)).data.duplicate,true);
  const fullHealth=require('../public/status-rules-33627.js').maxHp(g,'Aldric');
  const check=state=>{
   const result=state.game;
   assert.equal(result.hp,use?fullHealth:0);
   assert.equal(result.campaign.heroFates?.Aldric?.status,use?undefined:'Lost');
   assert.equal(result.campaign.phoenixHeartSpent33612,use?true:undefined);
   assert.deepEqual(result.campaign[hazard.receipt],use?{owner:'Rowan',target:'Aldric',cardId:'LT157',encounterSerial:serial,
    quest:hazard.quest,health:fullHealth}:undefined);
   for(const field of ['magmaVentPhoenixHeart1061','blackSquallPhoenixHeart1061','fallingStarfirePhoenixHeart1061'])
    if(field!==hazard.receipt)assert.equal(result.campaign[field],undefined);
   assert.deepEqual(result.inventory.Rowan,[heart]);assert.equal(result.heroRuntimeStates.Rowan.hp,9);
   assert.deepEqual(result.conditions,['Weakened']);assert.equal(result.tiles['0,0'][hazard.marker],undefined);
   assert.deepEqual(result.encDiscard.map(card=>card.id),[hazard.id]);
   assert.equal(state.explorationAuthority3305.pendingByHero.Aldric,undefined);
  };
  check(read());check((await peer.canonical()).data);
  await stop(host);host=await start(dir,p);
  check((await (await join('Rowan',holder.token)).socket.canonical()).data);
 }finally{for(const socket of clients)socket.close();await stop(host);fs.rmSync(dir,{recursive:true,force:true});}
});

test('LT111: Q013 Roadside Shrine awards the only Dragon Incense and Valewatch buys it for 35 Gold in Downtime', {timeout:20000}, async t=>{
 const locations=authoredCampaignLocations('campaign2-3330.js','C2_LOCATIONS');
 const tile=(id,visited)=>({...locations[id],visited,revealed:true,revealResolved:visited,enemies:[],searchCount:0});
 const gameState=game(false);
 Object.assign(gameState,{activeHero:'Aldric',actions:4,hero:{x:1,y:0},tiles:{'0,0':tile('L051',true),'1,0':tile('L053',true)},
  pool:[locations.L059],lootDeck:['LT111'],searchDeck:Array.from({length:2},()=>({id:'SD001',name:'Hidden Cache',elig:['Any'],text:'Draw 1 Loot card.',followUp:'Loot'}))});
 Object.assign(gameState.campaign,{currentQuest:'Q013',activeEvent:'WE005',questStatus:{Q013:'Available'}});
 gameState.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:'Aldric',started:{Aldric:true},actions:{Aldric:4},startSeqByHero:{Aldric:1}};
 const card=require('../public/encounter-deck-rules-33624.js').catalog(gameState).find(row=>row.id==='EN033');
 gameState.encDeck=[{...card,fixedSeverity:1}];
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-dragon-incense-room-')),p=await port(),room='DRAGON-INCENSE',sockets=[];
 const file=path.join(dir,room+'.json'),read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 const join=async(hero,token)=>{
  const socket=await client(p,room,hero);sockets.push(socket);
  const at=socket.send('JOIN',token?{rejoinToken3321:token}:{});
  await socket.wait(at,m=>m.type==='ROOM_STATE');return socket;
 };
 let child;
 try{
  fs.writeFileSync(file,JSON.stringify({state:{game:gameState,adventureStarted32723:true}}));
  child=await start(dir,p);
  const actor=await join('Aldric'),peer=await join('Rowan');
  const token=(await actor.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
  const explore=(op,args)=>actor.rpc('EXPLORATION_COMMAND',op,args);
  const search=tileKey=>explore('SEARCH_DRAW',{tileKey,eligibleCardIds:['SD001']});
  const claim=id=>({id,canonicalHiddenCache1061:true});
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  assert.equal((await search('1,0')).data.result.pending.card.id,'SD001');
  const offsite=await explore('SEARCH_RESOLVE',claim('waystone-cache'));
  assert.equal(offsite.type,'EXPLORATION_COMMAND_ACK',offsite.data.reason);
  assert.deepEqual(offsite.data.result.hiddenCacheReward,{kind:'loot',itemId:null});
  assert.deepEqual(read().lootDeck,['LT111']);
  const draw=await explore('EXPLORE_DRAW',{origin:{x:1,y:0},validTileIds:['L059']});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  assert.equal(draw.data.result.pending.tile.id,'L059');
  const placed=await explore('EXPLORE_PLACE',{tileId:'L059',x:2,y:0,edges:locations.L059.edges});
  assert.equal(placed.type,'EXPLORATION_COMMAND_ACK',placed.data.reason);
  assert.equal(placed.data.result.placed.tileKey,'2,0');
  assert.equal((await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1})).type,'TURN_COMMAND_ACK');
  const moved=await actor.rpc('HERO_COMMAND',null,{changes:[{hero:'Aldric',to:{x:2,y:0}}]});
  assert.equal(moved.type,'HERO_COMMAND_ACK',moved.data.reason);
  const encounter=await explore('ENCOUNTER_DRAW',{source:'First Visit',origin:{x:2,y:0,firstVisitTileKey:'2,0'}});
  assert.equal(encounter.type,'EXPLORATION_COMMAND_ACK',encounter.data.reason);
  const pending=encounter.data.result.pending;
  assert.equal(pending.card.id,'EN033');
  const resolved=await explore('ENCOUNTER_RESOLVE',{encounterSerial33621:pending.encounterSerial33621});
  assert.equal(resolved.type,'EXPLORATION_COMMAND_ACK',resolved.data.reason);
  const decline=await actor.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',{feature:'L059',action:'decline'});
  assert.equal(decline.type,'MECHANICS_COMMAND_ACK',decline.data.reason);
  assert.equal((await search('2,0')).data.result.pending.card.id,'SD001');
  const incense=claim('roadside-shrine-cache');
  const acquired=await explore('SEARCH_RESOLVE',incense);
  assert.equal(acquired.type,'EXPLORATION_COMMAND_ACK',acquired.data.reason);
  assert.deepEqual(acquired.data.result.hiddenCacheReward,{kind:'loot',itemId:'LT111'});
  assert.equal((await explore('SEARCH_RESOLVE',incense)).data.duplicate,true);
  const held={key:'loot:LT111',kind:'loot',id:'LT111',qty:1};
  const check=g=>{
   assert.equal(g.tiles['2,0'].id,'L059');assert.equal(g.tiles['2,0'].visited,true);assert.equal(g.tiles['2,0'].searchCount,1);
   assert.equal(g.actions,0);assert.deepEqual(g.lootDeck,[]);
   assert.deepEqual(g.inventory.Aldric,[held]);assert.deepEqual(g.inventory.Rowan,[]);
  };
  check((await peer.canonical()).data.game);check(read());
  await stop(child);child=await start(dir,p);
  const rejoined=await join('Aldric',token);
  check((await rejoined.canonical()).data.game);
  const replay=await rejoined.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',incense);
  assert.ok(replay.data.duplicate||replay.type==='EXPLORATION_COMMAND_REJECTED');
  check((await rejoined.canonical()).data.game);
  t.diagnostic('Q013 L053 Hidden Cache yielded none; L059 EN033 first visit and SD001 awarded LT111 to Aldric; 4→0 Actions; 1→0 stock; credentialed restart preserved the same copy.');

  // Use the actual earned copy to stage the printed between-Quest services at Valewatch.
  await stop(child);
  const roomSave=JSON.parse(fs.readFileSync(file,'utf8'));
  const market=roomSave.state.game,completion={quest:'Q013',event:'WE005',day:1,outcome:'Completed'};
  market.hero={x:0,y:0};
  Object.assign(market.campaign,{downtime:true,day:2,lastQuestOutcome:completion,history:[completion],serviceAccess:{L051:true},
   afterQuestExplore32920:{active:false},afterQuestExploreDismissed32920:{Q013:true}});
  market.campaign.questStatus.Q013='Completed';
  fs.writeFileSync(file,JSON.stringify(roomSave));
  child=await start(dir,p);
  const seller=await join('Aldric',token),observer=await join('Rowan');
  const packet=await seller.wait(seller.send('REQUEST_RESOURCE_STATE',{}),m=>m.type==='RESOURCE_STATE');
  const {lore,evidence,partyResources1058,goldLedger1067,...resources}=structuredClone(packet.data.resources);
  const originalGold=resources.gold;
  assert.deepEqual(resources.inventory.Aldric.splice(0,1),[held]);
  assert.equal(require('../public/merchant-terrain-rules-33627.js').salePrice({id:'LT111',value:75,rarity:'Rare'}),35);
  const request={id:'dragon-incense-sale',baseSeq:packet.data.seq,resources,reason:'inventory-sale'};
  const sell=(socket,change=request)=>socket.rpc('RESOURCE_COMMAND',null,change);
  assert.equal((await sell(seller,{...request,id:'incense-wrong-price',resources:{...resources,gold:originalGold+75}})).type,'RESOURCE_COMMAND_REJECTED');
  assert.deepEqual((await observer.canonical()).data.game.inventory.Aldric,[held]);
  resources.gold+=35;
  assert.equal((await sell(observer,{...request,id:'incense-peer-sale'})).type,'RESOURCE_COMMAND_REJECTED');
  const sold=await sell(seller);
  assert.equal(sold.type,'RESOURCE_COMMAND_ACK',sold.data.reason);
  assert.equal((await sell(seller)).data.duplicate,true);
  const saleChecks=g=>{
   assert.deepEqual(g.inventory.Aldric,[]);assert.deepEqual(g.inventory.Rowan,[]);assert.deepEqual(g.lootDeck,[]);
   assert.equal(g.gold,originalGold+35);
   const ledger=g.goldLedger1067.entries.at(-1);
   assert.deepEqual([ledger.hero,ledger.source,ledger.detail,ledger.delta],['Aldric','Downtime resource transaction','inventory-sale',35]);
  };
  saleChecks((await observer.canonical()).data.game);saleChecks(read());
  await stop(child);child=await start(dir,p);
  const afterSale=await join('Aldric',token);
  saleChecks((await afterSale.canonical()).data.game);
  const saleReplay=await sell(afterSale);
  assert.ok(saleReplay.data.duplicate||saleReplay.type==='RESOURCE_COMMAND_REJECTED');
  saleChecks((await afterSale.canonical()).data.game);
  t.diagnostic('Staged Valewatch Downtime from that exact save. Wrong price and another Hero’s sale were rejected; paid sale removed the copy and credited +35 Gold once across duplicate RPC and restart.');
 }finally{for(const socket of sockets)socket.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true});}
});

test('LT111: the first paid Q032 Forge-Shrine Search retries the finite Dragon Incense after a failed save',{timeout:20000},async t=>{
 const shrine=authoredCampaignLocations('campaign34-3340.js','C34_LOCATIONS').L107;
 const hidden={id:'SD001',name:'Hidden Cache',elig:['Any'],text:'Draw 1 Loot card.',followUp:'Loot'};
 const stock=['LT107','LT111','LT153'],g=game(false),sockets=[];
 Object.assign(g,{activeHero:'Aldric',hero:{x:0,y:0},actions:2,lootDeck:[...stock],searchDeck:[hidden],
  tiles:{'0,0':{...shrine,visited:true,revealResolved:true,revealed:true,enemies:[],searchCount:0}},pool:[]});
 Object.assign(g.heroRuntimeStates.Rowan,{x:0,y:0});
 g.campaign={currentQuest:'Q032',activeEvent:'WE011',instanceId32537:'forge-shrine-incense',day:1,
  questStatus:{Q032:'Available'},c34Quest:{id:'Q032',flags:{}},history:[]};
 g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:'Aldric',started:{Aldric:true},
  actions:{Aldric:2},startSeqByHero:{Aldric:1}};
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-forge-shrine-incense-')),p=await port(),room='FORGE-SHRINE-INCENSE';
 const file=path.join(dir,room+'.json'),read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 const join=async(hero,token)=>{
  const socket=await client(p,room,hero);sockets.push(socket);
  await socket.wait(socket.send('JOIN',token?{rejoinToken3321:token}:{}),m=>m.type==='ROOM_STATE');
  return socket;
 };
 let child;
 try{
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  child=await start(dir,p);
  const owner=await join('Aldric'),peer=await join('Rowan');
  const token=(await owner.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
  assert.equal((await owner.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const draw=await owner.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD001']});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  assert.equal(draw.data.result.pending.card.id,'SD001');
  const claim={id:'forge-shrine-incense-cache',canonicalHiddenCache1061:true};
  const resolve=socket=>socket.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',claim);
  const pending=read();
  assert.equal((await resolve(peer)).type,'EXPLORATION_COMMAND_REJECTED');
  fs.mkdirSync(file+'.tmp');
  try{
   const rejected=await resolve(owner);
   assert.equal(rejected.type,'EXPLORATION_COMMAND_REJECTED');
   assert.match(rejected.data.reason,/could not be saved/);
  }finally{fs.rmdirSync(file+'.tmp');}
  const preserved=read();
  assert.deepEqual(preserved,pending);
  assert.deepEqual(preserved.lootDeck,stock);
  assert.deepEqual(preserved.inventory,{Aldric:[],Rowan:[]});
  const earned=await resolve(owner);
  assert.equal(earned.type,'EXPLORATION_COMMAND_ACK',earned.data.reason);
  assert.deepEqual(earned.data.result.hiddenCacheReward,{kind:'loot',itemId:'LT111'});
  assert.equal((await resolve(owner)).data.duplicate,true);
  const check=saved=>{
   assert.equal(saved.tiles['0,0'].searchCount,1);
   assert.equal(saved.actions,1);
   assert.deepEqual(saved.lootDeck,['LT107','LT153']);
   assert.deepEqual(saved.inventory,{Aldric:[{key:'loot:LT111',kind:'loot',id:'LT111',qty:1}],Rowan:[]});
  };
  check(read());
  check((await peer.canonical()).data.game);
  await stop(child);child=await start(dir,p);
  check((await (await join('Aldric',token)).canonical()).data.game);
  t.diagnostic('Q032 consumes one Search Action and the finite Incense; both unrelated cards survive retry and restart.');
 }finally{for(const socket of sockets)socket.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true});}
});

test('actual room: Forest and Settlement Hidden Caches transfer only one physical Resin Clump or Wool Cloth', { timeout: 18000 }, async () => {
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-resin-wool-room-')),p=await port(),sockets=[];
 const sources=[
  {item:'LT048',id:'L003',name:'Woodland Clearing',terrain:'Forest',type:'Wilderness',traits:['Outdoor','Forest']},
  {item:'LT053',id:'L000',name:'Stonebrook',terrain:'Village',type:'Settlement',traits:['Settlement','Safe Haven','Civilized']},
 ];
 let child;
 try {
  for(const {item,...tile} of sources){
   const g=game(false);
   g.activeHero='Aldric';
   g.lootDeck=[item,item];
   g.hero={x:0,y:0};
   g.heroRuntimeStates.Rowan.x=0;
   g.tiles={'0,0':{...tile,edges:{E:1},visited:true,revealResolved:true,enemies:[],searchCount:0,searchLimit:1}};
   g.searchDeck=[{id:'SD001',name:'Hidden Cache',elig:['Any'],text:'Draw 1 Loot card.',followUp:'Loot'}];
   fs.writeFileSync(path.join(dir,item+'.json'),JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  }
  child=await start(dir,p);
  for(const {item,id} of sources){
   const actor=await client(p,item,'Aldric'),peer=await client(p,item,'Rowan');sockets.push(actor,peer);
   for(const socket of [actor,peer])await socket.wait(socket.send('JOIN',{}),m=>m.type==='ROOM_STATE');
   assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
   const draw=()=>actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD001']});
   assert.equal((await draw()).data.result.pending.card.id,'SD001');
   const args={canonicalHiddenCache1061:true,id:'material-cache-'+item};
   const reward=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',args);
   assert.equal(reward.type,'EXPLORATION_COMMAND_ACK',reward.data.reason);
   assert.equal(reward.data.result.hiddenCacheReward.itemId,item);
   assert.equal((await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',args)).data.duplicate,true);
   assert.equal((await draw()).type,'EXPLORATION_COMMAND_REJECTED');
   const state=(await peer.canonical()).data.game;
   assert.equal(state.actions,2);
   assert.equal(state.tiles['0,0'].id,id);
   assert.equal(state.tiles['0,0'].searchCount,1);
   assert.deepEqual(state.lootDeck,[item]);
   assert.deepEqual(state.inventory.Aldric,[{key:'loot:'+item,id:item,kind:'loot',qty:1}]);
   assert.deepEqual(state.inventory.Rowan,[]);
  }
 } finally {
  for(const socket of sockets)socket.close();
  await stop(child);
  fs.rmSync(dir,{recursive:true,force:true});
 }
});

test('actual room: committed Explore pays Journal once and gives Tome’s holder the same last-Action choice after restart',{timeout:22000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-relic-effect-room-')),p=await port(),room='EXPLORATION-RELICS',sockets=[];
 const g=game(false);
 g.hero={x:0,y:0};g.activeHero='Aldric';g.heroRuntimeStates.Rowan.x=0;
 g.tiles={'0,0':{id:'L000',name:'Stonebrook',terrain:'Village',can:['Forest','Road','River','Meadow'],edges:{N:1,E:1,S:1,W:1},enemies:[],visited:true}};
 g.pool=[['L001','Forest Path'],['L002','Dense Woods'],['L003','Woodland Clearing'],['L043','Foggy Meadow']]
  .map(([id,name])=>({id,name,terrain:'Forest',edges:{N:1,E:1,S:1,W:1},enemies:[]}));
 g.inventory={Rowan:[{id:'LT138',kind:'loot',key:'loot:LT138',qty:1}],Aldric:[{id:'LT145',kind:'loot',key:'loot:LT145',qty:1}]};
 fs.writeFileSync(path.join(dir,room+'.json'),JSON.stringify({state:{game:g,adventureStarted32723:true}}));
 const join=async(hero,token)=>{
  const socket=await client(p,room,hero);sockets.push(socket);
  const at=socket.send('JOIN',token?{rejoinToken3321:token}:{});
  await socket.wait(at,m=>m.type==='ROOM_STATE');
  const credential=await socket.wait(at,m=>m.type==='REJOIN_CREDENTIAL');
  return {socket,token:credential.data.token};
 };
 let child;
 try{
  child=await start(dir,p);
  const {socket:actor,token}=await join('Aldric');
  const {socket:peer}=await join('Rowan');
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  assert.equal((await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-2})).type,'TURN_COMMAND_ACK');
  const draw=await actor.rpc('EXPLORATION_COMMAND','EXPLORE_DRAW',{origin:{x:0,y:0},validTileIds:['L001']});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  const explore=(socket,op,args)=>socket.rpc('EXPLORATION_COMMAND',op,args);
  const place={tileId:'L001',x:1,y:0,edges:{N:1,E:1,S:1,W:1}};
  assert.equal((await explore(actor,'EXPLORE_PLACE',{...place,x:0})).type,'EXPLORATION_COMMAND_REJECTED');
  assert.equal((await peer.canonical()).data.game.gold,0);
  const placed=await explore(actor,'EXPLORE_PLACE',place);
  assert.equal(placed.type,'EXPLORATION_COMMAND_ACK',placed.data.reason);
  assert.deepEqual(placed.data.result.explorationRelics1061,{gold:10,tome:true});
  const before=(await peer.canonical()).data.game;
  assert.equal(before.gold,10);assert.equal(before.actions,0);
  const offer=before.explorationRelics1061.tome;
  assert.equal(offer.hero,'Aldric');
  assert.deepEqual(offer.order,before.pool.map(tile=>tile.id));
  assert.equal((await explore(peer,'TOME_CHOOSE_1061',{offerId:offer.id,choice:'bottom'})).type,'EXPLORATION_COMMAND_REJECTED');
  for(const socket of sockets)socket.close();
  await stop(child);child=await start(dir,p);
  const {socket:restored}=await join('Aldric',token);
  assert.deepEqual((await restored.canonical()).data.game.explorationRelics1061.tome,offer);
  const answer=await explore(restored,'TOME_CHOOSE_1061',{offerId:offer.id,choice:'bottom'});
  assert.equal(answer.type,'EXPLORATION_COMMAND_ACK',answer.data.reason);
  const after=(await restored.canonical()).data.game;
  assert.deepEqual(after.pool.map(tile=>tile.id),[...offer.order.slice(1),offer.order[0]]);
  assert.equal(after.explorationRelics1061.tome,undefined);assert.equal(after.gold,10);assert.equal(after.actions,0);
  assert.equal((await explore(restored,'TOME_CHOOSE_1061',{offerId:offer.id,choice:'bottom'})).type,'EXPLORATION_COMMAND_REJECTED');
 }finally{for(const socket of sockets)socket.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

test('actual Q009 room: Cave Entrance requires a revealed reciprocal route and resumes its pending draw after restart',{timeout:20000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-q009-cave-room-')),p=await port(),clients=[];
 const entrance={id:'L012',name:'Cave Entrance',terrain:'Cave',edges:{N:1,E:0,S:0,W:1},
  required:'One open connection must lead to a Cave, Mine, or Underground Location.',enemies:[]};
 const caveSave=revealed=>{
  const g=game(false);
  g.activeHero='Aldric';
  g.tiles['1,0']={id:'L026',name:'Crystal Cavern',terrain:'Cave',type:'Cavern',traits:['Underground'],
   can:['Cave','Mine','Underground'],edges:{N:1,E:1,S:1,W:1},enemies:[],revealed,visited:true,revealResolved:true};
  g.pool=[structuredClone(entrance)];
  g.campaign={currentQuest:'Q009',activeEvent:'WE003',instanceId32537:'ISOLATED-Q009-CAVE',
   questStatus:{Q009:'Available'},day:1,history:[],downtime:false};
  return {game:g,adventureStarted32723:true};
 };
 const join=async(room,hero='Aldric',token)=>{
  const socket=await client(p,room,hero);clients.push(socket);
  const at=socket.send('JOIN',token?{rejoinToken3321:token}:{});
  await socket.wait(at,m=>m.type==='ROOM_STATE');
  const credential=await socket.wait(at,m=>m.type==='REJOIN_CREDENTIAL');
  return {socket,token:credential.data.token};
 };
 let proc;
 try{
  const blockedRoom='Q009-CAVE-BLOCKED',room='Q009-CAVE-ROOM',roomSave=path.join(dir,room+'.json');
  fs.writeFileSync(path.join(dir,blockedRoom+'.json'),JSON.stringify({state:caveSave(false)}));
  fs.writeFileSync(roomSave,JSON.stringify({state:caveSave(true)}));
  proc=await start(dir,p);
  const {socket:blocked}=await join(blockedRoom);
  assert.equal((await blocked.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const draw={origin:{x:1,y:0},validTileIds:['L012']};
  const place={tileId:'L012',x:2,y:0,edges:entrance.edges};
  const explore=(socket,op,data)=>socket.rpc('EXPLORATION_COMMAND',op,data);
  assert.equal((await explore(blocked,'EXPLORE_DRAW',draw)).type,'EXPLORATION_COMMAND_REJECTED');
  assert.equal((await explore(blocked,'EXPLORE_DIRECT_PLACE',place)).type,'EXPLORATION_COMMAND_REJECTED');
  const unchanged=(await blocked.canonical()).data.game;
  assert.equal(unchanged.actions,3);
  assert.deepEqual(unchanged.pool.map(tile=>tile.id),['L012']);
  assert.equal(unchanged.tiles['2,0'],undefined);
  const {socket:host,token}=await join(room);
  assert.equal((await host.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const drew=await explore(host,'EXPLORE_DRAW',draw);
  assert.equal(drew.type,'EXPLORATION_COMMAND_ACK',drew.data.reason);
  assert.equal(drew.data.result.pending.tile.required,entrance.required);
  assert.equal(drew.data.turn.actions.Aldric,2);
  assert.equal((await explore(host,'EXPLORE_PLACE',{...place,edges:{N:0,E:1,S:0,W:1}})).type,'EXPLORATION_COMMAND_REJECTED');
  const pending=JSON.parse(fs.readFileSync(roomSave,'utf8')).state;
  assert.equal(pending.explorationAuthority3305.pendingByHero.Aldric.tile.required,entrance.required);
  assert.deepEqual(pending.game.pool,[]);
  assert.equal(pending.game.tiles['2,0'],undefined);
  for(const socket of clients)socket.close();
  await stop(proc);
  proc=await start(dir,p);
  const {socket:restored}=await join(room,'Aldric',token);
  const {socket:peer}=await join(room,'Rowan');
  const settled=await explore(restored,'EXPLORE_PLACE',place);
  assert.equal(settled.type,'EXPLORATION_COMMAND_ACK',settled.data.reason);
  assert.equal((await explore(restored,'EXPLORE_PLACE',place)).type,'EXPLORATION_COMMAND_REJECTED');
  for(const socket of [restored,peer]){
   const {game:g,explorationAuthority3305:authority}=(await socket.canonical()).data;
   assert.equal(authority.pendingByHero.Aldric,undefined);
   assert.equal(g.tiles['2,0'].id,'L012');
   assert.deepEqual(g.tiles['2,0'].edges,entrance.edges);
   assert.deepEqual(g.hero,{x:1,y:0});
   assert.equal(g.actions,2);
   assert.deepEqual(g.pool,[]);
  }
 }finally{for(const socket of clients)socket.close();await stop(proc);fs.rmSync(dir,{recursive:true,force:true})}
});

test('actual Q009 room: Stonebrook can draw the single Rocky Pass and rejects a closed rotation',{timeout:12000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-q009-rocky-room-')),p=await port(),room='Q009-ROCKY-ROOM',clients=[];
 const g=game(false);
 g.activeHero='Aldric';g.hero={x:0,y:0};
 g.tiles={'0,0':{id:'L000',name:'Stonebrook',terrain:'Village',can:['Forest','Road','River','Meadow'],
  edges:{N:1,E:1,S:1,W:1},enemies:[],visited:true,revealResolved:true}};
 g.pool=[
  {id:'L012',name:'Cave Entrance',terrain:'Cave',edges:{N:1,E:0,S:0,W:1},enemies:[]},
  {id:'L009',name:'Rocky Pass',terrain:'Hills',type:'Pass',traits:['Outdoor','Rocky'],can:['Hills','Mountain','Forest','Road','Cave'],
   edges:{N:1,E:0,S:1,W:0},enemies:[]},
  {id:'L026',name:'Crystal Cavern',terrain:'Cave',edges:{N:1,E:1,S:1,W:1},enemies:[]},
 ];
 g.campaign={currentQuest:'Q009',activeEvent:'WE003',instanceId32537:'ISOLATED-Q009-ROCKY',
  questStatus:{Q009:'Available'},day:1,history:[],downtime:false};
 const join=async hero=>{
  const socket=await client(p,room,hero);clients.push(socket);
  await socket.wait(socket.send('JOIN',{}),m=>m.type==='ROOM_STATE');
  return socket;
 };
 let proc;
 try{
  fs.writeFileSync(path.join(dir,room+'.json'),JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  proc=await start(dir,p);
  const host=await join('Aldric'),peer=await join('Rowan');
  assert.equal((await host.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const draw=ids=>host.rpc('EXPLORATION_COMMAND','EXPLORE_DRAW',{origin:{x:0,y:0},validTileIds:ids});
  assert.equal((await draw(['L012'])).type,'EXPLORATION_COMMAND_REJECTED');
  const pending=await draw(['L012','L009']);
  assert.equal(pending.type,'EXPLORATION_COMMAND_ACK',pending.data.reason);
  assert.equal(pending.data.result.pending.tile.id,'L009');
  assert.equal(pending.data.turn.actions.Aldric,2);
  const place=edges=>host.rpc('EXPLORATION_COMMAND','EXPLORE_PLACE',{tileId:'L009',x:1,y:0,edges});
  assert.equal((await place({N:1,E:0,S:1,W:0})).type,'EXPLORATION_COMMAND_REJECTED');
  const edges={N:0,E:1,S:0,W:1},placed=await place(edges);
  assert.equal(placed.type,'EXPLORATION_COMMAND_ACK',placed.data.reason);
  const board=(await peer.canonical()).data.game;
  assert.equal(board.tiles['1,0'].id,'L009');
  assert.deepEqual(board.tiles['1,0'].edges,edges);
  assert.deepEqual(board.tiles['0,0'].can,['Forest','Road','River','Meadow']);
  assert.deepEqual(board.pool.map(tile=>tile.id).sort(),['L012','L026']);
  assert.equal(board.actions,2);
 }finally{for(const socket of clients)socket.close();await stop(proc);fs.rmSync(dir,{recursive:true,force:true})}
});

test('Q006 room Explore pays once to place the Prison Pens from the War Camp and saves the printed edge',{timeout:15000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-q006-prison-pens-room-')),p=await port(),clients=[];
 const room='Q006-DIRECT-PENS',blockedRoom='Q006-PENS-WRONG-ORIGIN';
 const file=name=>path.join(dir,name+'.json');
 const pens={id:'L023',name:'Prison Pens',terrain:'Fortress',type:'Prison',traits:['Indoor','Prison'],
  edges:{N:1,E:1,S:0,W:1},enemies:[]};
 const gate={id:'L020',name:'Goblin Fortress Gate',terrain:'Fortress',type:'Fortress',traits:['Outdoor','Fortress'],edges:{N:1,E:0,S:1,W:0},enemies:[]};
 for(const [name,id] of [[room,'L019'],[blockedRoom,'L010']]){
  const g=game(false);
  g.activeHero='Aldric';
  g.tiles['1,0']={id,name:id==='L019'?'Goblin War Camp':'Goblin Encampment',terrain:id==='L019'?'Camp':'Forest',
   can:['Forest','Road','Goblin Camp','Goblin Stronghold'],edges:{N:1,E:1,S:1,W:1},enemies:[],revealed:true,visited:true};
  g.pool=[structuredClone(gate),structuredClone(pens)];
  g.campaign={currentQuest:'Q006',activeEvent:'WE002',instanceId32537:name,questStatus:{Q006:'Available'},day:2,history:[],downtime:false};
  fs.writeFileSync(file(name),JSON.stringify({state:{game:g,adventureStarted32723:true}}));
 }
 const join=async(name,hero='Aldric')=>{
  const socket=await client(p,name,hero);clients.push(socket);
  await socket.wait(socket.send('JOIN',{}),m=>m.type==='ROOM_STATE');
  return socket;
 };
 const draw=socket=>socket.rpc('EXPLORATION_COMMAND','EXPLORE_DRAW',{origin:{x:1,y:0},validTileIds:['L023']});
 const place=(socket,edges=pens.edges)=>socket.rpc('EXPLORATION_COMMAND','EXPLORE_PLACE',{tileId:'L023',x:2,y:0,edges});
 const board=socket=>socket.canonical().then(snapshot=>snapshot.data.game);
 let proc;
 try{
  proc=await start(dir,p);
  const wrong=await join(blockedRoom);
  assert.equal((await wrong.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  assert.equal((await draw(wrong)).type,'EXPLORATION_COMMAND_REJECTED');
  assert.equal((await board(wrong)).actions,3);

  const host=await join(room),peer=await join(room,'Rowan');
  assert.equal((await host.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  fs.mkdirSync(file(room)+'.tmp');
  const failedDraw=await draw(host);
  fs.rmdirSync(file(room)+'.tmp');
  assert.equal(failedDraw.type,'EXPLORATION_COMMAND_REJECTED');
  assert.match(failedDraw.data.reason,/could not be saved/);
  assert.deepEqual((await board(host)).pool.map(tile=>tile.id),['L020','L023']);
  assert.equal((await board(host)).actions,3);

  const drawn=await draw(host);
  assert.equal(drawn.type,'EXPLORATION_COMMAND_ACK',drawn.data.reason);
  assert.equal(drawn.data.result.pending.tile.id,'L023');
  assert.equal(drawn.data.turn.actions.Aldric,2);
  assert.equal((await place(host,{N:1,E:1,S:1,W:0})).type,'EXPLORATION_COMMAND_REJECTED');
  fs.mkdirSync(file(room)+'.tmp');
  const failedPlace=await place(host);
  fs.rmdirSync(file(room)+'.tmp');
  assert.equal(failedPlace.type,'EXPLORATION_COMMAND_REJECTED');
  assert.match(failedPlace.data.reason,/could not be saved/);
  assert.equal((await board(host)).tiles['2,0'],undefined);
  assert.equal((await board(host)).actions,2);

  const placed=await place(host);
  assert.equal(placed.type,'EXPLORATION_COMMAND_ACK',placed.data.reason);
  assert.equal((await place(host)).type,'EXPLORATION_COMMAND_REJECTED');
  const current=await board(peer),saved=JSON.parse(fs.readFileSync(file(room),'utf8')).state.game;
  for(const snapshot of [current,saved]){
   assert.equal(snapshot.tiles['2,0'].id,'L023');
   assert.deepEqual(snapshot.tiles['2,0'].edges,pens.edges);
   assert.deepEqual(snapshot.pool.map(tile=>tile.id),['L020']);
   assert.deepEqual(snapshot.hero,{x:1,y:0});
   assert.equal(snapshot.actions,2);
  }
 }finally{for(const socket of clients)socket.close();await stop(proc);fs.rmSync(dir,{recursive:true,force:true})}
});

test('actual Q009 room: Prison Pens joins Goblin Mines only through reciprocal open edges',{timeout:12000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-q009-prison-room-')),p=await port(),clients=[];
 const prison={id:'L023',name:'Prison Pens',terrain:'Fortress',type:'Prison',traits:['Indoor','Prison'],
  edges:{N:1,E:1,S:0,W:1},enemies:[]};
 const setup=(id,quest='Q009')=>{
  const g=game(false);
  g.activeHero='Aldric';
  g.tiles['1,0']={id,name:id==='L031'?'Goblin Mines':'Abandoned Mine',terrain:'Mine',
   can:id==='L031'?['Mine','Cave','Underground','Goblin Stronghold']:['Cave','Mine','Hills','Goblin Mine'],
   edges:{N:0,E:1,S:1,W:1},enemies:[],revealed:true,visited:true,revealResolved:true};
  g.pool=[structuredClone(prison)];
  g.campaign={currentQuest:quest,activeEvent:'WE003',instanceId32537:'ISOLATED-Q009-PRISON',
   questStatus:{[quest]:'Available'},day:1,history:[],downtime:false};
  return {game:g,adventureStarted32723:true};
 };
 const join=async(room,hero='Aldric')=>{
  const socket=await client(p,room,hero);clients.push(socket);
  await socket.wait(socket.send('JOIN',{}),m=>m.type==='ROOM_STATE');
  return socket;
 };
 let proc;
 try{
  const room='Q009-PRISON',blockedRoom='Q009-PRISON-BLOCKED';
  fs.writeFileSync(path.join(dir,room+'.json'),JSON.stringify({state:setup('L031')}));
  fs.writeFileSync(path.join(dir,blockedRoom+'.json'),JSON.stringify({state:setup('L018')}));
  proc=await start(dir,p);
  const draw=socket=>socket.rpc('EXPLORATION_COMMAND','EXPLORE_DRAW',{origin:{x:1,y:0},validTileIds:['L023']});
  const place=(socket,op,edges)=>socket.rpc('EXPLORATION_COMMAND',op,{tileId:'L023',x:2,y:0,edges});
  const blocked=await join(blockedRoom);
  assert.equal((await blocked.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  assert.equal((await draw(blocked)).type,'EXPLORATION_COMMAND_REJECTED');
  assert.equal((await place(blocked,'EXPLORE_DIRECT_PLACE',prison.edges)).type,'EXPLORATION_COMMAND_REJECTED');
  const untouched=(await blocked.canonical()).data.game;
  assert.equal(untouched.actions,3);
  assert.deepEqual(untouched.pool.map(tile=>tile.id),['L023']);
  const host=await join(room),peer=await join(room,'Rowan');
  assert.equal((await host.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const drew=await draw(host);
  assert.equal(drew.type,'EXPLORATION_COMMAND_ACK',drew.data.reason);
  assert.equal(drew.data.result.pending.tile.id,'L023');
  assert.equal(drew.data.turn.actions.Aldric,2);
  assert.equal((await place(host,'EXPLORE_PLACE',{N:1,E:1,S:1,W:0})).type,'EXPLORATION_COMMAND_REJECTED');
  const placed=await place(host,'EXPLORE_PLACE',prison.edges);
  assert.equal(placed.type,'EXPLORATION_COMMAND_ACK',placed.data.reason);
  const board=(await peer.canonical()).data.game;
  assert.deepEqual(board.tiles['2,0'].edges,prison.edges);
  assert.deepEqual(board.tiles['2,0'].traits,['Indoor','Prison']);
  assert.equal(board.tiles['2,0'].terrain,'Fortress');
  assert.equal(board.actions,2);
  assert.deepEqual(board.pool,[]);
 }finally{for(const c of clients)c.close();await stop(proc);fs.rmSync(dir,{recursive:true,force:true})}
});

test('actual Q009 room: a legacy Cave Entrance reserves its open exit against Prison Pens and accepts Crystal Cavern',{timeout:12000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-q009-cave-exit-')),p=await port(),room='Q009-CAVE-EXIT';
 const g=game(false);
 g.activeHero='Aldric';g.hero={x:2,y:-1};
 g.tiles={
  '0,0':{id:'L009',terrain:'Hills',edges:{N:0,E:1,S:0,W:1},enemies:[]},
  '1,0':{id:'L012',name:'Cave Entrance',terrain:'Cave',edges:{N:1,E:0,S:0,W:1},enemies:[],
   required:'One open connection must lead to a Cave, Mine, or Underground Location.'},
  '2,-1':{id:'L031',name:'Goblin Mines',terrain:'Mine',can:['Mine','Cave','Underground','Goblin Stronghold'],
   edges:{N:0,E:1,S:1,W:1},enemies:[]},
  '2,0':{id:'L028',terrain:'Cave',edges:{N:1,E:1,S:0,W:1},enemies:[]},
  '3,-1':{id:'L034',terrain:'Cave',edges:{N:1,E:1,S:1,W:1},enemies:[]},
 };
 g.pool=[{id:'L023',name:'Prison Pens',terrain:'Fortress',type:'Prison',traits:['Indoor','Prison'],
  edges:{N:1,E:1,S:0,W:1},enemies:[]},
 {id:'L029',name:'Collapsed Tunnel',terrain:'Cave',edges:{N:1,E:0,S:1,W:0},enemies:[]},
 {id:'L026',name:'Crystal Cavern',terrain:'Cave',edges:{N:1,E:1,S:1,W:1},enemies:[]}];
 g.campaign={currentQuest:'Q009',activeEvent:'WE003',instanceId32537:'ISOLATED-Q009-CAVE-EXIT',
  questStatus:{Q009:'Available'},day:1,history:[],downtime:false};
 let proc,host;
 try{
  fs.writeFileSync(path.join(dir,room+'.json'),JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  proc=await start(dir,p);
  host=await client(p,room,'Aldric');
  await host.wait(host.send('JOIN',{}),m=>m.type==='ROOM_STATE');
  assert.equal((await host.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const draw=ids=>host.rpc('EXPLORATION_COMMAND','EXPLORE_DRAW',{origin:{x:2,y:-1},validTileIds:ids});
  assert.equal((await draw(['L023'])).type,'EXPLORATION_COMMAND_REJECTED');
  const denied=await host.rpc('EXPLORATION_COMMAND','EXPLORE_DIRECT_PLACE',{
   tileId:'L023',x:1,y:-1,edges:{N:0,E:1,S:1,W:1},
  });
  assert.equal(denied.type,'EXPLORATION_COMMAND_REJECTED');
  const wrongRotation=await host.rpc('EXPLORATION_COMMAND','EXPLORE_DIRECT_PLACE',{
   tileId:'L029',x:1,y:-1,edges:{N:0,E:1,S:1,W:1},
  });
  assert.equal(wrongRotation.type,'EXPLORATION_COMMAND_REJECTED');
  assert.equal((await host.canonical()).data.game.actions,3);
  const drew=await draw(['L023','L026']);
  assert.equal(drew.type,'EXPLORATION_COMMAND_ACK',drew.data.reason);
  assert.equal(drew.data.result.pending.tile.id,'L026');
  const placed=await host.rpc('EXPLORATION_COMMAND','EXPLORE_PLACE',{
   tileId:'L026',x:1,y:-1,edges:{N:1,E:1,S:1,W:1},
  });
  assert.equal(placed.type,'EXPLORATION_COMMAND_ACK',placed.data.reason);
  const board=(await host.canonical()).data.game;
  assert.equal(board.tiles['1,-1'].id,'L026');
  assert.deepEqual(board.pool.map(tile=>tile.id).sort(),['L023','L029']);
  assert.equal(board.actions,2);
 }finally{host?.close();await stop(proc);fs.rmSync(dir,{recursive:true,force:true})}
});

function q063Save(){
 const initial=game(false);
 const location=(id,name,terrain,edges,fields={})=>({id,name,terrain,edges,enemies:[],...fields});
 initial.activeHero='Aldric';
 initial.hero={x:0,y:0};
 Object.assign(initial.heroRuntimeStates.Rowan,{x:0,y:0});
 initial.tiles={'0,0':location('L214','Whispering Dunes','Desert',{N:1,E:1,S:1,W:0},{can:['Desert','Ruins','Mirage'],visited:true,revealResolved:true})};
 initial.pool=[
  location('L210','Fallen Obelisk','Ruins',{N:1,E:1,S:1,W:0}),
  location('L211','Ember Wells','Desert',{N:1,E:0,S:1,W:1},{required:'Scorched Road'}),
  location('L215','Tomb of Kings','Ruins',{N:1,E:0,S:1,W:1},{required:'Whispering Dunes',enc:false}),
  location('L216','Crownshard Vault','Ruins',{N:1,E:1,S:1,W:0},{required:'Tomb of Kings or Glass Desert'})
 ];
 initial.campaign={currentQuest:'Q063',activeEvent:'WE021',day:3,instanceId32537:'ISOLATED-Q063-ROAD',
  questStatus:{Q063:'Available'},downtime:false,history:[],c6Sunfall:2,
  c56Quest:{id:'Q063',resolved:false,counters:{},flags:{revealed:{L214:true}},
   objectives:Object.fromEntries([0,1,2].map(n=>[`L215#${n}`,{loc:'L215',hp:2,max:2,kind:'Solar Seal'}]))}};
 return {game:initial,adventureStarted32723:true};
}

test('actual Q063 room: an old save restores Scorched Road and pays to Explore Ember Wells through it',{timeout:20000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-q063-road-room-')),p=await port(),room='Q063-ROAD-ROOM',clients=[];
 const roomSave=path.join(dir,room+'.json');
 const save=()=>JSON.parse(fs.readFileSync(roomSave,'utf8')).state;
 let proc;
 try{
  fs.writeFileSync(roomSave,JSON.stringify({state:q063Save()}));
  proc=await start(dir,p);
  const join=async(hero,token)=>{
   const socket=await client(p,room,hero);clients.push(socket);
   const startAt=socket.send('JOIN',token?{rejoinToken3321:token}:{});
   const joined=await socket.wait(startAt,m=>m.type==='ROOM_STATE');
   const credential=await socket.wait(startAt,m=>m.type==='REJOIN_CREDENTIAL');
   return {socket,joined,token:credential.data.token};
  };
  const {socket:host,joined,token}=await join('Aldric');
  const {socket:guest}=await join('Rowan');
  const ids=state=>state.game.pool.map(tile=>tile.id);
  const originalOrder=['L210','L211','L215','L216','L208'];
  assert.deepEqual(ids(joined.data),originalOrder);
  assert.deepEqual(ids(save()),originalOrder);
  for(const socket of [host,guest])assert.deepEqual(ids((await socket.canonical()).data),originalOrder);
  assert.equal(joined.data.game.pool.at(-1).name,'Scorched Road');
  assert.equal(joined.data.game.pool.at(-1).searchLimit,1);
  assert.equal(joined.data.game.pool.at(-1).encounterLevel,3);

  assert.equal((await host.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const old=(await host.canonical()).data;
  const explore=(op,data)=>host.rpc('EXPLORATION_COMMAND',op,data);
  const draw=(id,x)=>explore('EXPLORE_DRAW',{origin:{x,y:0},validTileIds:[id]});
  const wellsEdges={N:1,E:0,S:1,W:1};
  assert.equal((await draw('L211',0)).type,'EXPLORATION_COMMAND_REJECTED');
  const direct=await explore('EXPLORE_DIRECT_PLACE',{tileId:'L211',x:0,y:1,edges:wellsEdges});
  assert.equal(direct.type,'EXPLORATION_COMMAND_REJECTED');
  assert.match(direct.data.reason,/open connection to Scorched Road/);
  assert.equal((await host.canonical()).data.game.actions,3);
  assert.deepEqual(ids(save()),originalOrder);

  const drewRoad=await draw('L208',0);
  assert.equal(drewRoad.type,'EXPLORATION_COMMAND_ACK',drewRoad.data.reason);
  assert.equal(drewRoad.data.result.pending.tile.id,'L208');
  assert.equal(drewRoad.data.turn.actions.Aldric,2);
  const roadPending=save();
  assert.ok(!ids(roadPending).includes('L208'));
  assert.equal(roadPending.explorationAuthority3305.pendingByHero.Aldric.tile.id,'L208');
  assert.equal((await explore('EXPLORE_REPLACE',{tileId:'L211',discardOld:true})).type,'EXPLORATION_COMMAND_REJECTED');
  const road=await explore('EXPLORE_PLACE',{tileId:'L208',x:1,y:0,edges:{N:0,E:1,S:1,W:1}});
  assert.equal(road.type,'EXPLORATION_COMMAND_ACK',road.data.reason);
  assert.equal((await guest.canonical()).data.game.tiles['1,0'].id,'L208');
  assert.equal((await explore('REVEAL_RESOLVE',{tileKey:'1,0'})).type,'EXPLORATION_COMMAND_ACK');

  const stale=structuredClone(old);
  stale.game.tiles['1,0']={id:'L208',revealed:false,faceDown:true,enemies:[]};
  stale.game.partyHeroes=['Aldric'];
  let at=host.send('SET_AWAY',{hero:'Rowan',state:stale});
  await host.wait(at,m=>m.type==='SET_AWAY_NOTICE'&&m.data.hero==='Rowan');
  const afterAway=(await host.canonical()).data;
  assert.deepEqual(afterAway.game.partyHeroes,['Aldric']);
  assert.equal(afterAway.game.tiles['1,0'].id,'L208');
  assert.equal(afterAway.game.tiles['1,0'].revealResolved,true);
  assert.notEqual(afterAway.game.tiles['1,0'].revealed,false);
  assert.notEqual(afterAway.game.tiles['1,0'].faceDown,true);
  assert.ok(!ids(afterAway).includes('L208'));
  assert.equal((await explore('EXPLORE_DIRECT_PLACE',{tileId:'L211',x:0,y:1,edges:wellsEdges})).type,'EXPLORATION_COMMAND_REJECTED');
  assert.ok(ids(save()).includes('L215'));

  assert.equal((await host.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1})).type,'TURN_COMMAND_ACK');
  const move=await host.rpc('HERO_COMMAND',null,{changes:[{hero:'Aldric',to:{x:1,y:0}}]});
  assert.equal(move.type,'HERO_COMMAND_ACK',move.data.reason);
  const drewWells=await draw('L211',1);
  assert.equal(drewWells.type,'EXPLORATION_COMMAND_ACK',drewWells.data.reason);
  assert.equal(drewWells.data.result.pending.tile.id,'L211');
  assert.equal(drewWells.data.turn.actions.Aldric,0);
  const wells=await explore('EXPLORE_PLACE',{tileId:'L211',x:2,y:0,edges:wellsEdges});
  assert.equal(wells.type,'EXPLORATION_COMMAND_ACK',wells.data.reason);
  const placed=save();
  assert.equal(placed.game.tiles['2,0'].id,'L211');
  assert.ok(!ids(placed).some(id=>id==='L208'||id==='L211'));

  host.close();await stop(proc);proc=await start(dir,p);
  const restored=await join('Aldric',token);
  assert.deepEqual(ids(restored.joined.data),ids(placed));
  for(const key of ['1,0','2,0'])assert.deepEqual(restored.joined.data.game.tiles[key],placed.game.tiles[key]);
 }finally{for(const socket of clients)socket.close();await stop(proc);fs.rmSync(dir,{recursive:true,force:true})}
});

test('actual Q063 room: a reserved or discarded Scorched Road is never restored into the deck',{timeout:15000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-q063-road-zones-')),p=await port(),clients=[];
 const road={id:'L208',name:'Scorched Road',terrain:'Desert',edges:{N:1,E:1,S:1,W:0},enemies:[]};
 const pending={kind:'explore',hero:'Aldric',round:1,origin:{x:0,y:0},tile:road,skipped:[]};
 const zones={
  DISCARD:s=>{s.game.explorationDiscard3304=[road]},
  DRAWN:s=>{s.explorationAuthority3305={seq:2,pendingByHero:{Aldric:pending}}},
  SKIPPED:s=>{s.explorationAuthority3305={seq:2,pendingByHero:{Aldric:{...pending,tile:s.game.pool.shift(),skipped:[road]}}}},
  LEGACYDRAW:s=>{s.pending={pLoc:road}},
  LEGACYSKIP:s=>{s.pending={skipLoc:[road]}}
 };
 let proc;
 try{
  for(const [name,reserve] of Object.entries(zones)){
   const state=q063Save();reserve(state);
   fs.writeFileSync(path.join(dir,`${name}.json`),JSON.stringify({state}));
  }
  proc=await start(dir,p);
  for(const name of Object.keys(zones)){
   const socket=await client(p,name,'Aldric');clients.push(socket);
   const joined=await socket.wait(socket.send('JOIN',{}),m=>m.type==='ROOM_STATE');
   const current=(await socket.canonical()).data;
   const saved=JSON.parse(fs.readFileSync(path.join(dir,`${name}.json`),'utf8')).state;
   for(const state of [joined.data,current,saved])assert.ok(!state.game.pool.some(tile=>tile.id==='L208'),name);
  }
 }finally{for(const socket of clients)socket.close();await stop(proc);fs.rmSync(dir,{recursive:true,force:true})}
});

test('Q005 room crate alarms apply EQ138 and EQ084 once while preserving the exact Sabotage Charge choice',{timeout:18000},async()=>{
 const W=require('../public/enemy-world-v1074.js'),supply=require('../public/q005-supply-rules-1061.js');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-q005-paid-armor-entry-')),p=await port(),room='Q005-PAID-ENTRY';
 const file=path.join(dir,room+'.json'),g=game(false),clients=[];
 const coat={name:'Hidden',sourceId:'EQ084'},independent={name:'Hidden',sourceId:'independent-source'};
 Object.assign(g.campaign,{currentQuest:'Q005',activeEvent:'WE002',questStatus:{Q005:'Available'},
  genericQuest:{id:'Q005',resolved:false,flags:{camp:true},revealed:{L019:true},counters:{crates:3}}});
 g.tiles['1,0']={id:'L019',name:'Goblin War Camp',edges:{W:true},visited:true,revealResolved:true,revealed:true,enemies:[]};
 g.equipped.Rowan.Armor='EQ138';g.equipped.Aldric.Armor='EQ084';g.conditions=[coat,independent];
 g.partyQuestItems=[supply.charge];g.lootDeck=['LT093','LT089','LT090'];
 fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
 let host;
 async function join(hero,token){
  const joined=await client(p,room,hero);clients.push(joined);
  await joined.wait(joined.send('JOIN',token?{rejoinToken3321:token}:{}),packet=>packet.type==='ROOM_STATE');
  return joined;
 }
 try{
  host=await start(dir,p);
  const actor=await join('Rowan'),wearer=await join('Aldric');
  const credential=(await actor.wait(0,packet=>packet.type==='REJOIN_CREDENTIAL')).data.token;
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const before=(await wearer.canonical()).data.game;
  const op='Q005_SUPPLY_CRATE_1061',fields={id:'destroy-ordered-pair',tileKey:'1,0',useCharge:true};
  const use=(socket,args=fields)=>socket.rpc('MECHANICS_COMMAND',op,args);
  assert.equal((await use(wearer)).type,'MECHANICS_COMMAND_REJECTED');
  assert.deepEqual(before.conditions,[coat,independent]);
  const checkRolledBack=state=>{
   assert.deepEqual(state.tiles['1,0'].enemies,[]);assert.deepEqual(state.conditions,before.conditions);
   assert.equal(state[W.closeGuardField],undefined);
   assert.equal(state.campaign.genericQuest.counters.crates,3);
   assert.equal(state.heroRuntimeStates.Rowan.actions,before.heroRuntimeStates.Rowan.actions);
   assert.deepEqual(state.partyQuestItems,[supply.charge]);assert.deepEqual(state.lootDeck,before.lootDeck);
  };
  fs.mkdirSync(file+'.tmp');
  try{
   const rejected=await use(actor);
   assert.equal(rejected.type,'MECHANICS_COMMAND_REJECTED');
   assert.match(rejected.data.reason,/could not be saved/);
   checkRolledBack((await wearer.canonical()).data.game);
   checkRolledBack(JSON.parse(fs.readFileSync(file,'utf8')).state.game);
  }finally{fs.rmdirSync(file+'.tmp');}
  const accepted=await use(actor);
  assert.equal(accepted.type,'MECHANICS_COMMAND_ACK',accepted.data.reason);
  assert.equal(accepted.data.result.cost,1);assert.equal(accepted.data.result.destroyed,2);
  const after=(await wearer.canonical()).data.game,enemies=after.tiles['1,0'].enemies;
  assert.deepEqual(enemies.map(W.enemyId),['E002','E013','E010','E016','E001']);
  assert.equal(enemies[2].q005WarChief1061,true);
  assert.deepEqual(enemies.map(enemy=>W.closeGuardArmor(after,'Rowan',enemy)),[1,0,0,0,0]);
  assert.deepEqual(after.conditions,[independent]);
  assert.equal(after.campaign.genericQuest.counters.crates,1);
  assert.equal(after.heroRuntimeStates.Rowan.actions,before.heroRuntimeStates.Rowan.actions-1);
  assert.deepEqual(after.partyQuestItems,[]);assert.deepEqual(after.lootDeck,before.lootDeck);
  assert.deepEqual(after.inventory,before.inventory);
  assert.match((await use(actor,{...fields,useCharge:false})).data.reason,/different sabotage action/);
  const last=await use(actor,{id:'destroy-last-crate-manually',tileKey:'1,0',useCharge:false});
  assert.equal(last.type,'MECHANICS_COMMAND_ACK',last.data.reason);
  const final=(await wearer.canonical()).data.game;
  assert.deepEqual(last.data.result.spawned,['E013','E002']);
  assert.equal(final.campaign.genericQuest.counters.crates,0);
  assert.equal(final.campaign.questStatus.Q005,'Available');
  assert.deepEqual(final[W.closeGuardField],after[W.closeGuardField]);
  assert.deepEqual(final.tiles['1,0'].enemies.map(W.enemyId),[...enemies.map(W.enemyId),'E013','E002']);
  for(const player of clients)player.ws.terminate();
  await stop(host);host=await start(dir,p);
  const resumed=await join('Rowan',credential);
  assert.equal((await use(resumed)).data.duplicate,true);
  const restored=(await resumed.canonical()).data.game;
  assert.deepEqual(restored.tiles['1,0'].enemies,final.tiles['1,0'].enemies);
  assert.deepEqual(restored[W.closeGuardField],final[W.closeGuardField]);
  assert.deepEqual(restored.conditions,final.conditions);
  assert.deepEqual(restored.partyQuestItems,[]);
  assert.deepEqual(restored.lootDeck,before.lootDeck);
 }finally{for(const player of clients)player.ws.terminate();await stop(host);fs.rmSync(dir,{force:true,recursive:true})}
});

for(const op of ['SET_AWAY','LEAVE_PARTY'])test(`actual room: stale ${op} cannot remove the Q005 War Chief`,{timeout:20000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-q005-away-')),p=await port(),room='Q005-CANONICAL-AWAY';
 let server,host,guest;
 try{
  const initial=game(false);
  Object.assign(initial.campaign,{currentQuest:'Q005',activeEvent:'WE002',questStatus:{Q005:'Available'},
   genericQuest:{id:'Q005',resolved:false,flags:{camp:true},revealed:{L019:true},counters:{crates:2}}});
  initial.tiles['1,0']={id:'L019',name:'Goblin War Camp',edges:{W:true},visited:true,revealResolved:true,enemies:[]};
  initial.partyQuestItems=['CRAFT:CR168:Sabotage Charges'];
  fs.writeFileSync(path.join(dir,room+'.json'),JSON.stringify({state:{game:initial,adventureStarted32723:true}}));
  server=await start(dir,p);
  host=await client(p,room,'Rowan');await host.wait(host.send('JOIN',{}),packet=>packet.type==='ROOM_STATE');
  guest=await client(p,room,'Aldric');await guest.wait(guest.send('JOIN',{}),packet=>packet.type==='ROOM_STATE');
  assert.equal((await host.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const stale=structuredClone((await host.canonical()).data);
  stale.game.partyHeroes=['Rowan'];
  const charge=await host.rpc('MECHANICS_COMMAND','Q005_SUPPLY_CRATE_1061',{tileKey:'1,0',useCharge:true});
  assert.equal(charge.type,'MECHANICS_COMMAND_ACK',charge.data.reason);
  const placed=(await host.canonical()).data.game;
  const chief=placed.tiles['1,0'].enemies.find(enemy=>enemy.workbookId==='E010');
  assert.ok(chief?.roomEnemyId3301);
  assert.equal(placed.campaign.genericQuest.counters.crates,0);
  assert.equal(placed.campaign.questStatus.Q005,'Available');
  const notice=host.messages.length;
  if(op==='SET_AWAY'){
   Object.assign(stale.game.tiles['1,0'],{revealed:false,faceDown:true});
   host.send(op,{hero:'Aldric',state:stale});
  }
  else{delete stale.game.tiles['1,0'];guest.send(op,{state:stale});}
  await host.wait(notice,packet=>packet.type==='SET_AWAY_NOTICE');
  const after=(await host.canonical()).data.game;
  assert.equal(after.campaign.questStatus.Q005,'Available');
  assert.equal(after.campaign.genericQuest.counters.crates,0);
  assert.deepEqual(after.partyHeroes,['Rowan']);
  assert.deepEqual(after.partyQuestItems,[]);
  assert.equal(after.gold,placed.gold);
  assert.notEqual(after.tiles['1,0']?.revealed,false);
  assert.notEqual(after.tiles['1,0']?.faceDown,true);
  assert.deepEqual(after.tiles['1,0']?.enemies?.find(enemy=>enemy.workbookId==='E010'),chief);
 }finally{host?.close();guest?.close();await stop(server);fs.rmSync(dir,{recursive:true,force:true})}
});
for(const rewardId of ['LT052','LT114'])test(rewardId==='LT114'?
 'LT114 authenticated Q002 Captain and paid Caravan Strongbox transfer one physical Merchant Ledger':
 'actual room: a Q002 Captain defeat earns one Strongbox key and only the paid Caravan action spends it',
 {timeout:25000},async t=>{
 const untouchedStock=rewardId==='LT114'?['LT123']:[];
 const afterOpenStock=[...untouchedStock,'LT119'];
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-caravan-strongbox-'));
 const room='Q002-CAPTAIN-STRONGBOX',p=await port(),clients=[];
 let proc;
 try{
  const initial=game(false);
  initial.campaign.currentQuest='Q002';
  initial.campaign.questStatus={Q002:'Available'};
  initial.campaign.q002={caravanRevealed:true,caravanSetup1067:true,reinforcementCount:3,captainSpawned:true,captainDefeated:false,
   strongboxKeyClaimed:false,strongboxOpened:false,resolved:false,wagons:[1,2].map(id=>({id,x:1,y:0,supply:3,rescued:false,destroyed:false}))};
  initial.campaign.facilityChanges={L000:{added:['Camp Kit']}};
  initial.hero.x=0;
  initial.tiles['0,0'].facilities=['Forge'];
  initial.tiles['1,0']={id:'L047',name:'Merchant Caravan',terrain:'Road',type:'Caravan',traits:['Outdoor','Caravan'],
   edges:{W:true},visited:true,revealResolved:true,enemies:[
    {type:'Captain',name:'Goblin Captain',workbookId:'E006',hp:1,max:8,conditions:[]},
    {type:'Captain',name:'Goblin Captain',workbookId:'E006',hp:1,max:8,conditions:[],encounterToken:'other-captain'}
   ]};
  initial.lootDeck=['LT119',rewardId,...untouchedStock];
  proc=await start(dir,p);
  const host=await client(p,room,'Aldric');clients.push(host);
  let at=host.send('NEW_GAME_JOIN',{game:initial});await host.wait(at,m=>m.type==='PARTY_LOBBY');
  const guest=await client(p,room,'Rowan');clients.push(guest);
  at=guest.send('JOIN',{});await guest.wait(at,m=>m.type==='PARTY_LOBBY');
  host.send('LOBBY_READY',{ready:true});guest.send('LOBBY_READY',{ready:true});
  await host.wait(0,m=>m.type==='PARTY_LOBBY'&&m.data.players.length===2&&m.data.players.every(player=>player.ready));
  at=host.send('START_ADVENTURE',{});await host.wait(at,m=>m.type==='ADVENTURE_START');
  assert.equal((await guest.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');

  const resources=async()=>{
   const request=guest.send('REQUEST_RESOURCE_STATE',{});
   return (await guest.wait(request,m=>m.type==='RESOURCE_STATE')).data;
  };
  const fresh=await host.canonical(),forgery=structuredClone(fresh.data);
  forgery.game.partyQuestItems.push('LT119');
  Object.assign(forgery.game.campaign.q002,{strongboxKeyClaimed:true,captainDefeated:true});
  forgery.game.campaign.facilityChanges={L047:{added:['Workbench']}};
  forgery.game.tiles['0,0'].facilities=['Workbench'];
  forgery.game.tiles['1,0'].facilities=['Workbench'];
  at=host.send('GAME_PATCH_3322',{baseRevision:fresh.revision,state:forgery});
  await host.wait(at,m=>m.type==='STATE'||m.type==='GAME_PATCH_REJECTED_3322');
  let resource=await resources();
  const invented=await guest.rpc('RESOURCE_COMMAND',null,{baseSeq:resource.seq,resources:{...resource.resources,partyQuestItems:['LT119']}});
  assert.equal(invented.type,'RESOURCE_COMMAND_ACK',invented.data.reason);
  let current=(await host.canonical()).data.game;
  assert.equal(current.campaign.q002.strongboxKeyClaimed,false);
  assert.deepEqual(current.partyQuestItems,[]);
  assert.deepEqual(current.campaign.facilityChanges,{L000:{added:['Camp Kit']}});
  assert.deepEqual(current.tiles['0,0'].facilities,['Forge']);
  assert.equal(Object.hasOwn(current.tiles['1,0'],'facilities'),false);

  const open=()=>guest.rpc('MECHANICS_COMMAND','OPEN_Q002_STRONGBOX',{id:'Q002-OPEN-STRONGBOX'});
  assert.equal((await open()).type,'MECHANICS_COMMAND_REJECTED');
  const [captain,encounterCaptain]=current.tiles['1,0'].enemies;
  const kill=async(enemy,id)=>{
   assert.equal((await guest.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1})).type,'TURN_COMMAND_ACK');
   const result=await guest.rpc('COMBAT_COMMAND',null,{id,changes:[{enemyId:enemy.roomEnemyId3301,hpDelta:-1,remove:true}]});
   assert.equal(result.type,'COMBAT_COMMAND_ACK',result.data.reason);
  };
  await kill(encounterCaptain,'Q002-ENCOUNTER-CAPTAIN');
  assert.deepEqual((await host.canonical()).data.game.partyQuestItems,[]);
  await kill(captain,'Q002-QUEST-CAPTAIN');
  current=(await host.canonical()).data.game;
  assert.deepEqual(current.partyQuestItems,['LT119']);
  assert.deepEqual(current.lootDeck,[rewardId,...untouchedStock]);
  assert.equal(current.campaign.q002.strongboxKeyReceipt1061.enemyId,captain.roomEnemyId3301);
  assert.equal((await guest.rpc('COMBAT_COMMAND',null,{id:'Q002-QUEST-CAPTAIN'})).data.duplicate,true);
  let revision=await host.canonical(),stale=structuredClone(revision.data);
  stale.game.partyQuestItems=[];
  stale.game.campaign.q002.strongboxKeyClaimed=false;
  delete stale.game.campaign.q002.strongboxKeyReceipt1061;
  at=host.send('GAME_PATCH_3322',{baseRevision:revision.revision,state:stale});
  await host.wait(at,m=>m.type==='STATE'||m.type==='GAME_PATCH_REJECTED_3322');
  assert.deepEqual((await host.canonical()).data.game.partyQuestItems,['LT119']);
  resource=await resources();
  const fakeOpen=await guest.rpc('RESOURCE_COMMAND',null,{baseSeq:resource.seq,resources:{...resource.resources,partyQuestItems:[],lootDeck:['LT119']}});
  assert.equal(fakeOpen.type,'RESOURCE_COMMAND_REJECTED');
  assert.match(fakeOpen.data.reason,/Strongbox action/);

  const file=path.join(dir,room+'.json');
  if(rewardId==='LT114'){
   const eligible=(await host.canonical()).data.game;
   assert.equal(eligible.heroRuntimeStates.Rowan.actions,1);
   assert.deepEqual(eligible.inventory.Rowan,[]);
   assert.equal((await host.rpc('MECHANICS_COMMAND','OPEN_Q002_STRONGBOX')).type,'MECHANICS_COMMAND_REJECTED');
   const before=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
   fs.mkdirSync(file+'.tmp');
   try{
    const uncommitted=await open();
    assert.equal(uncommitted.type,'MECHANICS_COMMAND_REJECTED',uncommitted.data.reason);
    assert.match(uncommitted.data.reason,/could not be saved/i);
    const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
    assert.deepEqual(saved,before);
    const recovered=(await host.canonical()).data.game;
    for(const field of ['inventory','lootDeck','lootDiscard','partyQuestItems','q002'])
     assert.deepEqual(field==='q002'?recovered.campaign[field]:recovered[field],field==='q002'?before.campaign[field]:before[field]);
   }finally{fs.rmdirSync(file+'.tmp')}
  }
  const opened=await open();
  assert.equal(opened.type,'MECHANICS_COMMAND_ACK',opened.data.reason);
  assert.deepEqual(opened.data.result,{itemId:rewardId,cost:1,strongboxOpened:true});
  assert.equal((await guest.rpc('MECHANICS_COMMAND','OPEN_Q002_STRONGBOX',{id:'Q002-SECOND-OPEN'})).type,'MECHANICS_COMMAND_REJECTED');
  current=(await host.canonical()).data.game;
  assert.equal(current.heroRuntimeStates.Rowan.actions,0);
  assert.equal(current.campaign.q002.strongboxOpened,true);
  assert.deepEqual(current.partyQuestItems,[]);
  assert.deepEqual(current.lootDeck,afterOpenStock);
  assert.deepEqual(current.inventory.Rowan,[{key:'loot:'+rewardId,kind:'loot',id:rewardId,qty:1}]);
  revision=await host.canonical();stale=structuredClone(revision.data);
  stale.game.partyQuestItems=['LT119'];
  stale.game.campaign.q002.strongboxOpened=false;
  at=host.send('GAME_PATCH_3322',{baseRevision:revision.revision,state:stale});
  await host.wait(at,m=>m.type==='STATE'||m.type==='GAME_PATCH_REJECTED_3322');
  const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  assert.equal(saved.campaign.q002.strongboxOpened,true);
  assert.deepEqual(saved.partyQuestItems,[]);
  assert.deepEqual(saved.lootDeck.toSorted(),afterOpenStock.toSorted());
  assert.deepEqual(saved.inventory.Rowan,current.inventory.Rowan);
  if(rewardId==='LT114'){
   const rejoinToken3321=guest.messages.find(packet=>packet.type==='REJOIN_CREDENTIAL').data.token;
   for(const socket of clients)socket.close();
   await stop(proc);proc=await start(dir,p);
   const restored=await client(p,room,'Rowan');clients.push(restored);
   await restored.wait(restored.send('JOIN',{rejoinToken3321}),packet=>packet.type==='ROOM_STATE');
   const latest=(await restored.canonical()).data.game;
   assert.equal(latest.campaign.q002.strongboxOpened,true);
   assert.equal(latest.campaign.q002.strongboxKeyReceipt1061.enemyId,captain.roomEnemyId3301);
   assert.deepEqual(latest.inventory.Rowan,saved.inventory.Rowan);
   assert.deepEqual(latest.lootDeck.toSorted(),afterOpenStock.toSorted());
   assert.deepEqual(latest.lootDiscard,saved.lootDiscard);
   assert.deepEqual(latest.partyQuestItems,[]);
   assert.equal(latest.campaign.questStatus.Q002,'Available');
   t.diagnostic(JSON.stringify({quest:'Q002',location:'L047',questCaptain:captain.roomEnemyId3301,
    otherCaptain:encounterCaptain.roomEnemyId3301,key:'LT119',reward:opened.data.result.itemId,cost:opened.data.result.cost,
    carried:latest.inventory.Rowan,stock:latest.lootDeck,failedSaveRolledBack:true,restartAndRejoin:true}));
  }
 }finally{
  for(const c of clients)c.close();
  await stop(proc);fs.rmSync(dir,{recursive:true,force:true});
 }
});
for(const victory of [false,true])test(`actual room: Q003 ${victory?'Victory Exploration':'active Quest'} keeps key acquisition and armory transaction canonical across peer patches and restart`,{timeout:20000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-location-server-33627-')),p=await port(),room='ARMORY-LOCAL',clients=[];let proc;
 try{
  proc=await start(dir,p);const a=await client(p,room,'Rowan');clients.push(a);let at=a.send('NEW_GAME_JOIN',{game:game(victory)});await a.wait(at,m=>m.type==='PARTY_LOBBY');const b=await client(p,room,'Aldric');clients.push(b);at=b.send('JOIN',{});await b.wait(at,m=>m.type==='PARTY_LOBBY');a.send('LOBBY_READY',{ready:true});b.send('LOBBY_READY',{ready:true});await a.wait(0,m=>m.type==='PARTY_LOBBY'&&m.data.players.length===2&&m.data.players.every(x=>x.ready));at=a.send('START_ADVENTURE',{});await a.wait(at,m=>m.type==='ADVENTURE_START');assert.equal((await a.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const missing=await a.rpc('MECHANICS_COMMAND','OPEN_Q003_ARMORY');assert.equal(missing.type,'MECHANICS_COMMAND_REJECTED');assert.match(missing.data.reason,/Raider|LT118/);
  const before=(await a.canonical()).data.game;assert.equal(before.heroRuntimeStates.Rowan.actions,3);assert.deepEqual(before.partyQuestItems,[]);
  assert.equal((await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1})).type,'TURN_COMMAND_ACK');const id=before.tiles['1,0'].enemies[0].roomEnemyId3301;
  const killId='RAIDER-DEFEATED-ONCE',kill=await a.rpc('COMBAT_COMMAND',null,{id:killId,changes:[{enemyId:id,hpDelta:-1,remove:true}]});assert.equal(kill.type,'COMBAT_COMMAND_ACK');
  let current=await a.canonical(),g=current.data.game;assert.deepEqual(g.partyQuestItems,['LT118']);assert.equal(g.campaign.q003.vaultKeyClaimed3304,true);assert.equal(g.campaign.q003.vaultKeyReceipt33627.enemy,id);
  const duplicate=await a.rpc('COMBAT_COMMAND',null,{id:killId,changes:[{enemyId:id,hpDelta:-1,remove:true}]});assert.equal(duplicate.data.duplicate,true);assert.deepEqual((await a.canonical()).data.game.partyQuestItems,['LT118']);
  const foreign=await b.rpc('MECHANICS_COMMAND','OPEN_Q003_ARMORY');assert.equal(foreign.type,'MECHANICS_COMMAND_REJECTED');
  const openId='OPEN-ARMORY-ONCE',opened=await a.rpc('MECHANICS_COMMAND','OPEN_Q003_ARMORY',{id:openId});assert.equal(opened.type,'MECHANICS_COMMAND_ACK');assert.equal(opened.data.result.cost,1);assert.equal(opened.data.result.item,'EQ001');
  current=await a.canonical();g=current.data.game;assert.equal(g.heroRuntimeStates.Rowan.actions,1);assert.equal(g.campaign.q003.armoryOpened3304,true);assert.equal(g.campaign.q003.armoryReward33627.item,'EQ001');assert.deepEqual(g.partyQuestItems,[]);assert.deepEqual(g.lootDeck,['LT118']);assert.deepEqual(g.equipmentDecks.Common,[]);assert.equal(g.inventory.Rowan.filter(x=>x.kind==='equipment'&&x.id==='EQ001').length,1);
  const repeat=await a.rpc('MECHANICS_COMMAND','OPEN_Q003_ARMORY',{id:openId});assert.equal(repeat.data.duplicate,true);assert.equal((await a.rpc('MECHANICS_COMMAND','OPEN_Q003_ARMORY')).type,'MECHANICS_COMMAND_REJECTED');
  const stale=structuredClone(current.data);stale.game.campaign.q003={};at=a.send('GAME_PATCH_3322',{baseRevision:current.revision,state:stale});await a.wait(at,m=>m.type==='STATE');assert.equal((await a.canonical()).data.game.campaign.q003.armoryReward33627.item,'EQ001');
  // Exercise the real receipt boundary, rather than assuming a client flag was saved.
  const draw=await a.rpc('EXPLORATION_COMMAND','EXPLORE_DRAW',{origin:{x:1,y:0},validTileIds:['L006']});assert.equal(draw.type,'EXPLORATION_COMMAND_ACK');const place=await a.rpc('EXPLORATION_COMMAND','EXPLORE_PLACE',{tileId:'L006',x:2,y:0,edges:{W:true}});assert.equal(place.type,'EXPLORATION_COMMAND_ACK');assert.equal((await a.canonical()).data.game.tiles['2,0'].revealResolved,false);
  const foreignReveal=await b.rpc('EXPLORATION_COMMAND','REVEAL_RESOLVE',{tileKey:'2,0'});assert.equal(foreignReveal.type,'EXPLORATION_COMMAND_REJECTED');
  const reveal=await a.rpc('EXPLORATION_COMMAND','REVEAL_RESOLVE',{tileKey:'2,0'});assert.equal(reveal.type,'EXPLORATION_COMMAND_ACK');assert.equal((await a.canonical()).data.game.tiles['2,0'].revealResolved,true);const again=await a.rpc('EXPLORATION_COMMAND','REVEAL_RESOLVE',{tileKey:'2,0'});assert.equal(again.data.result.changed,false);
  current=await a.canonical();const staleReveal=structuredClone(current.data);staleReveal.game.tiles['2,0'].revealResolved=false;delete staleReveal.game.tiles['2,0'].firstReveal33627;at=a.send('GAME_PATCH_3322',{baseRevision:current.revision,state:staleReveal});await a.wait(at,m=>m.type==='STATE');assert.equal((await a.canonical()).data.game.tiles['2,0'].firstReveal33627.hero,'Rowan');
  const saved=JSON.parse(fs.readFileSync(path.join(dir,room+'.json'),'utf8')).state.game;assert.equal(saved.campaign.q003.armoryReward33627.item,'EQ001');assert.equal(saved.tiles['2,0'].firstReveal33627.hero,'Rowan');
  for(const c of clients)c.close();await new Promise(r=>setTimeout(r,30));await stop(proc);proc=await start(dir,p);const restored=await client(p,room,'Rowan');clients.push(restored);at=restored.send('JOIN',{});await restored.wait(at,m=>m.type==='ROOM_STATE');const final=(await restored.canonical()).data.game;assert.equal(final.campaign.q003.armoryOpened3304,true);assert.equal(final.campaign.q003.armoryReward33627.item,'EQ001');assert.equal(final.inventory.Rowan.filter(x=>x.kind==='equipment'&&x.id==='EQ001').length,1);assert.deepEqual(final.lootDeck,['LT118']);assert.equal(final.tiles['2,0'].revealResolved,true);
 }finally{for(const c of clients)c.close();await stop(proc);fs.rmSync(dir,{recursive:true,force:true})}
});

test('actual room: Q003 Beacon award pays once, rolls back on write failure, and survives victory and a restart', {timeout:20000}, async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-q003-beacon-room-')),p=await port(),clients=[];
 const room='PAID-Q003-BEACON',file=path.join(dir,room+'.json'),id='WATCHTOWER-PAID-LIGHT';
 const g=game(false);g.lootDeck=['LT031','LT126','LT034'];
 g.roomAuthority3300={round:1,phase:'Hero Phase',turnHero:'Rowan',started:{Aldric:false,Rowan:true},
  actions:{Aldric:0,Rowan:3},passed:{Aldric:false,Rowan:false},startSeqByHero:{Aldric:0,Rowan:1},activationSeq:1,seq:4};
 let proc;
 try{
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  proc=await start(dir,p);
  for(const h of ['Rowan','Aldric'])clients.push(await client(p,room,h));
  for(const socket of clients)await socket.wait(socket.send('JOIN',{}),m=>m.type==='ROOM_STATE');
  const [owner,peer]=clients;
  const before=await owner.canonical(),fake=structuredClone(before.data);
  fake.game.campaign.q003.beaconLit=true;fake.game.tiles['1,0'].beaconLit=true;
  fake.game.q003BeaconDiscountRound=1;fake.game.partyQuestItems=['LT126'];fake.game.lootDeck=['LT031','LT034'];fake.game.campaign.q003WatchtowerRestoration1061=true;
  const spoofed=owner.send('GAME_PATCH_3322',{baseRevision:before.revision,state:fake});
  await owner.wait(spoofed,m=>['STATE','GAME_PATCH_REJECTED_3322'].includes(m.type));
  const applied=(await peer.canonical()).data.game;assert.equal(applied.campaign.q003.beaconLit,false);assert.equal(applied.campaign.q003WatchtowerRestoration1061,undefined);
  const offTurn=await peer.rpc('MECHANICS_COMMAND','LIGHT_Q003_BEACON');assert.equal(offTurn.type,'MECHANICS_COMMAND_REJECTED');
  fs.mkdirSync(file+'.tmp');
  const request={id,cost:0,item:'LT031'};
  const failed=await owner.rpc('MECHANICS_COMMAND','LIGHT_Q003_BEACON',request);
  assert.match(failed.data.reason,/Beacon Action could not be saved/);
  const unchanged=(await peer.canonical()).data.game;
  assert.equal(unchanged.roomAuthority3300.actions.Rowan,3);assert.deepEqual(unchanged.partyQuestItems,[]);
  assert.equal(unchanged.campaign.q003.beaconLit,false);assert.equal(unchanged.q003BeaconDiscountRound,undefined);assert.equal(unchanged.campaign.q003WatchtowerRestoration1061,undefined);
  fs.rmdirSync(file+'.tmp');
  const paid=await owner.rpc('MECHANICS_COMMAND','LIGHT_Q003_BEACON',request);
  assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
  assert.equal(paid.data.result.cost,2);assert.equal(paid.data.result.item,'LT126');
  let saved=(await peer.canonical()).data.game;
  assert.equal(saved.roomAuthority3300.actions.Rowan,1);assert.equal(saved.campaign.questStatus.Q003,'Available');
  assert.equal(saved.tiles['1,0'].beaconLit,true);
  assert.deepEqual(saved.partyQuestItems,['LT126']);assert.deepEqual(saved.lootDeck,['LT031','LT034']);
  assert.equal(saved.campaign.q003BeaconCrystal1061.commandId,id);assert.equal(saved.campaign.q003WatchtowerRestoration1061,true);
  assert.equal((await owner.rpc('MECHANICS_COMMAND','LIGHT_Q003_BEACON',request)).data.duplicate,true);
  assert.equal((await peer.rpc('MECHANICS_COMMAND','LIGHT_Q003_BEACON',request)).type,'MECHANICS_COMMAND_REJECTED');

  assert.equal((await owner.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true})).type,'TURN_COMMAND_ACK');
  const enemyId=saved.tiles['1,0'].enemies[0].roomEnemyId3301;
  const defeated=await owner.rpc('COMBAT_COMMAND',null,{changes:[{enemyId,hpDelta:-1,remove:true}]});
  assert.equal(defeated.type,'COMBAT_COMMAND_ACK',defeated.data.reason);
  await peer.wait(0,m=>m.type==='STATE'&&m.data.game.campaign.questStatus.Q003==='Completed');
  saved=(await peer.canonical()).data.game;
  assert.equal(saved.gold,50);assert.equal(saved.reputation,1);assert.equal(saved.xp.Rowan,75);
  assert.equal(saved.campaign.day,2);assert.equal(saved.campaign.afterQuestExplore32920.active,true);
  assert.equal(saved.campaign.q003.resolved,true);assert.equal(saved.campaign.q003RewardClaimed,true);
  assert.ok(saved.campaign.effects.some(line=>line.includes('first Travel Encounter')));
  assert.deepEqual(saved.partyQuestItems.slice().sort(),['LT118','LT126']);
  for(const socket of clients)socket.close();
  await stop(proc);proc=await start(dir,p);
  const restored=await client(p,room,'Rowan');clients.push(restored);
  await restored.wait(restored.send('JOIN',{}),m=>m.type==='ROOM_STATE');
  assert.equal((await restored.rpc('MECHANICS_COMMAND','LIGHT_Q003_BEACON',request)).data.duplicate,true);
  const final=(await restored.canonical()).data.game;
  assert.deepEqual(final.partyQuestItems.slice().sort(),['LT118','LT126']);assert.equal(final.gold,50);
 }finally{
  for(const socket of clients)socket.close();
  await stop(proc);fs.rmSync(dir,{recursive:true,force:true});
 }
});

test('actual room: a paid SD098 Search supplies the one-Action Beacon discount and victory on a clear Watchtower', {timeout:20000}, async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-q003-beacon-search-')),p=await port(),room='Q003-BEACON-SEARCH';
 const g=game(false);g.activeHero='Aldric';g.actions=2;
 Object.assign(g.tiles['1,0'],{enemies:[],revealed:true,terrain:'Ruins',searchLimit:1,searchCount:0});
 g.searchDeck=[{id:'SD098',name:'Beacon Instructions',elig:['Any']}];
 g.roomAuthority3300={round:1,phase:'Hero Phase',turnHero:'Aldric',started:{Aldric:true,Rowan:false},
  actions:{Aldric:2,Rowan:0},passed:{Aldric:false,Rowan:false},startSeqByHero:{Aldric:1,Rowan:0},activationSeq:1,seq:4};
 let proc,actor;
 try{
  fs.writeFileSync(path.join(dir,room+'.json'),JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  proc=await start(dir,p);actor=await client(p,room,'Aldric');
  await actor.wait(actor.send('JOIN',{}),m=>m.type==='ROOM_STATE');
  const draw=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'1,0',eligibleCardIds:['SD098']});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  assert.equal(draw.data.turn.actions.Aldric,1);
  const pending=await actor.rpc('MECHANICS_COMMAND','LIGHT_Q003_BEACON');
  assert.match(pending.data.reason,/current prompt/);
  const instructions=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE');
  assert.equal(instructions.type,'EXPLORATION_COMMAND_ACK',instructions.data.reason);
  assert.equal(instructions.data.result.beaconInstructions1061,true);
  assert.equal((await actor.canonical()).data.game.q003BeaconDiscountRound,1);
  const paid=await actor.rpc('MECHANICS_COMMAND','LIGHT_Q003_BEACON');
  assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
  assert.equal(paid.data.result.cost,1);assert.equal(paid.data.result.item,'LT126');
  const completed=(await actor.canonical()).data.game;
  assert.equal(completed.roomAuthority3300.actions.Aldric,0);
  assert.deepEqual(completed.partyQuestItems,['LT126']);assert.equal(completed.campaign.questStatus.Q003,'Completed');
 }finally{
  actor?.close();await stop(proc);fs.rmSync(dir,{recursive:true,force:true});
 }
});

test('actual two-client room: guest rescues twice, server persists both, replay and stale patch cannot regress', {timeout:20000}, async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-q001-1065-')),p=await port(),room='Q001-OBJECTIVES',clients=[];let proc;
 try{
  proc=await start(dir,p);const initial=game(false);initial.campaign.currentQuest='Q001';initial.campaign.questStatus={Q001:'Available'};initial.campaign.q001={villagers:4,rescued:0,lost:0,fires:2,setupDone:true,captainSpawned:false,resolved:false};initial.hero={x:0,y:0};initial.heroRuntimeStates.Rowan.x=0;initial.tiles={'0,0':{id:'L000',name:'Stonebrook',edges:{},enemies:[]}};
  const host=await client(p,room,'Aldric');clients.push(host);let at=host.send('NEW_GAME_JOIN',{game:initial});await host.wait(at,m=>m.type==='PARTY_LOBBY');
  const guest=await client(p,room,'Rowan');clients.push(guest);at=guest.send('JOIN',{});await guest.wait(at,m=>m.type==='PARTY_LOBBY');host.send('LOBBY_READY',{ready:true});guest.send('LOBBY_READY',{ready:true});await host.wait(0,m=>m.type==='PARTY_LOBBY'&&m.data.players.length===2&&m.data.players.every(x=>x.ready));at=host.send('START_ADVENTURE',{});await host.wait(at,m=>m.type==='ADVENTURE_START');assert.equal((await guest.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  assert.equal((await host.rpc('MECHANICS_COMMAND','Q001_OBJECTIVE_1065',{kind:'villager'})).type,'MECHANICS_COMMAND_REJECTED');
  const first=await guest.rpc('MECHANICS_COMMAND','Q001_OBJECTIVE_1065',{kind:'villager',id:'VILLAGER-1'});assert.equal(first.type,'MECHANICS_COMMAND_ACK');assert.equal(first.data.result.rescued,1);
  const stale=structuredClone((await guest.canonical()).data);
  const second=await guest.rpc('MECHANICS_COMMAND','Q001_OBJECTIVE_1065',{kind:'villager',id:'VILLAGER-2'});assert.equal(second.type,'MECHANICS_COMMAND_ACK');assert.equal(second.data.result.rescued,2);
  assert.equal((await guest.rpc('MECHANICS_COMMAND','Q001_OBJECTIVE_1065',{kind:'villager',id:'VILLAGER-2'})).data.duplicate,true);
  let canonical=await host.canonical();assert.equal(canonical.data.game.campaign.q001.rescued,2);assert.equal(canonical.data.game.heroRuntimeStates.Rowan.actions,1);
  at=guest.send('GAME_PATCH_3322',{baseRevision:canonical.revision,state:stale});await guest.wait(at,m=>m.type==='STATE'||m.type==='STATE_REJECTED'||m.type==='GAME_PATCH_REJECTED_3322');canonical=await host.canonical();assert.equal(canonical.data.game.campaign.q001.rescued,2);assert.equal(canonical.data.game.campaign.q001.villagers,2);assert.equal(canonical.data.game.heroRuntimeStates.Rowan.actions,1);
  const fire=await guest.rpc('MECHANICS_COMMAND','Q001_OBJECTIVE_1065',{kind:'fire'});assert.equal(fire.type,'MECHANICS_COMMAND_ACK');assert.equal(fire.data.result.fires,1);
  const saved=JSON.parse(fs.readFileSync(path.join(dir,room+'.json'),'utf8')).state.game;assert.equal(saved.campaign.q001.rescued,2);assert.equal(saved.campaign.q001.fires,1);assert.equal(saved.heroRuntimeStates.Rowan.actions,0);
 }finally{for(const c of clients)c.close();await stop(proc);fs.rmSync(dir,{recursive:true,force:true})}
});

test('actual two-client room: guest encounter victory credits party 15 Gold once and persists it', {timeout:25000}, async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-encounter-gold-1065-')),p=await port(),room='GUEST-ENCOUNTER-GOLD',clients=[];let proc;
 try{
  proc=await start(dir,p);const initial=game(false);initial.campaign.currentQuest='Q001';initial.campaign.questStatus={Q001:'Available'};initial.campaign.q001={villagers:4,rescued:0,lost:0,fires:0,setupDone:true,captainSpawned:false,resolved:false};initial.hero={x:0,y:0};initial.heroRuntimeStates.Rowan.x=0;initial.gold=20;initial.tiles={'0,0':{id:'L000',name:'Stonebrook',edges:{},enemies:[]}};
  initial.encDeck=[{id:'EN001',name:'Goblin Roadblock',type:'Combat',terrain:'Road; Forest; Plains',a:'1 E001',b:'2 E001',c:'2 E001 + 1 E003',d:'1 E006 + 2 E001',reward:'15 Gold; +5 Gold per Elite defeated',failure:'None',fixedSeverity:1}];
  const host=await client(p,room,'Aldric');clients.push(host);let at=host.send('NEW_GAME_JOIN',{game:initial});await host.wait(at,m=>m.type==='PARTY_LOBBY');const guest=await client(p,room,'Rowan');clients.push(guest);at=guest.send('JOIN',{});await guest.wait(at,m=>m.type==='PARTY_LOBBY');host.send('LOBBY_READY',{ready:true});guest.send('LOBBY_READY',{ready:true});await host.wait(0,m=>m.type==='PARTY_LOBBY'&&m.data.players.length===2&&m.data.players.every(x=>x.ready));at=host.send('START_ADVENTURE',{});await host.wait(at,m=>m.type==='ADVENTURE_START');assert.equal((await guest.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const draw=await guest.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Travel',origin:{x:0,y:0},fixedSeverity:1});assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  const e={workbookId:'E001',type:'E001',name:'Goblin Raider',hp:1,max:6,conditions:[],encounterToken:'guest-gold',roomSpawnNonce3306:'guest-gold-enemy'};
  const resolved=await guest.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{spawnedEnemies:[{tileKey:'0,0',enemy:e,clientSpawnId:'guest-gold-enemy'}]});assert.equal(resolved.type,'EXPLORATION_COMMAND_ACK',resolved.data.reason);
  const current=(await host.canonical()).data.game;assert.equal(current.gold,20);const id=current.tiles['0,0'].enemies[0].roomEnemyId3301;assert.ok(id);
  assert.equal((await guest.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1})).type,'TURN_COMMAND_ACK');
  const kill=await guest.rpc('COMBAT_COMMAND',null,{id:'GUEST-GOLD-KILL',changes:[{enemyId:id,hpDelta:-1,remove:true}]});assert.equal(kill.type,'COMBAT_COMMAND_ACK',kill.data.reason);
  assert.equal((await guest.canonical()).data.game.gold,35);assert.equal((await host.canonical()).data.game.gold,35);
  assert.equal((await guest.rpc('COMBAT_COMMAND',null,{id:'GUEST-GOLD-KILL',changes:[{enemyId:id,hpDelta:-1,remove:true}]})).data.duplicate,true);
  assert.equal((await host.canonical()).data.game.gold,35);const saved=JSON.parse(fs.readFileSync(path.join(dir,room+'.json'),'utf8')).state.game;assert.equal(saved.gold,35);
 }finally{for(const c of clients)c.close();await stop(proc);fs.rmSync(dir,{recursive:true,force:true})}
});

for(const xp of [0,1400])test(`actual room: ${xp?'Level 5 guest Mira selects Masterwork and keeps a saved slot through rejoin':'Level 1 guest Mira cannot select Masterwork'}`, {timeout:20000}, async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-masterwork-1066-')),p=await port(),room='MIRA-MASTERWORK',clients=[];let proc;
 try{
  proc=await start(dir,p);const initial=game(false);initial.partyHeroes=['Aldric','Mira'];initial.activeHero='Aldric';initial.heroRuntimeStates.Mira=initial.heroRuntimeStates.Rowan;delete initial.heroRuntimeStates.Rowan;initial.equipped.Mira={Weapon:'EQ054',Armor:'EQ081',Accessory:[]};initial.inventory.Mira=[];initial.heroRuntimeStates.Mira.x=0;initial.heroRuntimeStates.Mira.y=0;
  initial.xp.Mira=xp;initial.levels.Mira=xp?5:1;
  const host=await client(p,room,'Aldric');clients.push(host);let at=host.send('NEW_GAME_JOIN',{game:initial});await host.wait(at,m=>m.type==='PARTY_LOBBY');const guest=await client(p,room,'Mira');clients.push(guest);at=guest.send('JOIN',{});await guest.wait(at,m=>m.type==='PARTY_LOBBY');host.send('LOBBY_READY',{ready:true});guest.send('LOBBY_READY',{ready:true});await host.wait(0,m=>m.type==='PARTY_LOBBY'&&m.data.players.length===2&&m.data.players.every(x=>x.ready));at=host.send('START_ADVENTURE',{});await host.wait(at,m=>m.type==='ADVENTURE_START');
  const first=await host.canonical(),R=require('../public/masterwork-rules-1066.js'),scope=R.scope(first.data.game);
  assert.equal(first.data.game.xp.Mira,xp);
  at=host.send('MASTERWORK_SELECT_1066',{id:'host',scope,slot:'Weapon'});assert.match((await host.wait(at,m=>m.type==='MASTERWORK_REJECTED_1066')).data.reason,/Only Mira/);
  at=guest.send('MASTERWORK_SELECT_1066',{id:'mira',scope,slot:'Armor'});
  const result=await guest.wait(at,m=>['MASTERWORK_ACK_1066','MASTERWORK_REJECTED_1066'].includes(m.type));
  const disk=()=>JSON.parse(fs.readFileSync(path.join(dir,room+'.json'),'utf8')).state.game;
  if(!xp){
   assert.equal(result.type,'MASTERWORK_REJECTED_1066');assert.match(result.data.reason,/Level 5/);
   const current=await guest.canonical();assert.equal(current.revision,first.revision);
   for(const saved of [current.data.game,disk()]){
    assert.equal(R.receipt(saved),null);assert.equal(saved.heroAbilityRuntime3362?.flags?.[R.flag],undefined);
   }
   return;
  }
  assert.equal(result.type,'MASTERWORK_ACK_1066',result.data.reason);assert.equal(result.data.receipt.slot,'Armor');
  const current=await host.canonical();assert.equal(current.data.game.heroAbilityRuntime3362.flags[R.flag],'Armor');
  const stale=structuredClone(current.data);stale.game.heroAbilityRuntime3362.flags[R.flag]='Weapon';delete stale.game.masterworkAuthority1066;at=host.send('GAME_PATCH_3322',{baseRevision:current.revision,state:stale});await host.wait(at,m=>m.type==='STATE'||m.type==='GAME_PATCH_REJECTED_3322');const after=(await guest.canonical()).data.game;assert.equal(after.heroAbilityRuntime3362.flags[R.flag],'Armor');
  at=guest.send('MASTERWORK_SELECT_1066',{id:'mira-replay',scope,slot:'Armor'});assert.equal((await guest.wait(at,m=>m.type==='MASTERWORK_ACK_1066')).data.duplicate,true);
  const credential=(await guest.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
  const closed=once(guest.ws,'close');guest.ws.terminate();await closed;
  const resumed=await client(p,room,'Mira');clients.push(resumed);
  await resumed.wait(resumed.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ADVENTURE_RESUME');
  for(const saved of [disk(),(await resumed.canonical()).data.game]){
   assert.deepEqual(R.receipt(saved),result.data.receipt);assert.equal(saved.heroAbilityRuntime3362.flags[R.flag],'Armor');
  }
 }finally{for(const c of clients)c.close();await stop(proc);fs.rmSync(dir,{recursive:true,force:true})}
});

test('actual room: Goblin Signal Flags teach CR166 and give one Loot after the spawned enemies are defeated', {timeout:25000}, async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-goblin-flags-')),p=await port(),room='GOBLIN-SIGNAL-FLAGS',clients=[];let proc;
 try{
  const initial=game(false);
  initial.campaign.currentQuest='Q005';initial.campaign.questStatus={};delete initial.campaign.q003;
  initial.hero={x:0,y:0};Object.assign(initial.heroRuntimeStates.Rowan,{x:0,y:0});
  initial.tiles={'0,0':{id:'L006',name:'Goblin Lookout',terrain:'Forest',type:'Goblin Structure',traits:['Outdoor','Goblin Structure'],edges:{},enemies:[],visited:true,revealResolved:true,searchCount:0,searchLimit:1}};
  initial.searchDeck=[{id:'SD069',name:'Goblin Signal Flags',elig:['Goblin Structure','Fortress'],text:'Draw 1 Travel Encounter at +1 Severity. After resolving it, draw 1 Loot card.'}];
  initial.encDeck=[{id:'EN001',name:'Goblin Roadblock',type:'Combat',a:'1 E001',b:'2 E001',c:'2 E001 + 1 E003',d:'1 E006 + 2 E001',reward:'15 Gold; +5 Gold per Elite defeated',fixedSeverity:1}];
  initial.lootDeck=['LT002'];
  proc=await start(dir,p);
  const host=await client(p,room,'Aldric');clients.push(host);
  let at=host.send('NEW_GAME_JOIN',{game:initial});await host.wait(at,m=>m.type==='PARTY_LOBBY');
  const guest=await client(p,room,'Rowan');clients.push(guest);
  at=guest.send('JOIN',{});await guest.wait(at,m=>m.type==='PARTY_LOBBY');
  host.send('LOBBY_READY',{ready:true});guest.send('LOBBY_READY',{ready:true});
  await host.wait(0,m=>m.type==='PARTY_LOBBY'&&m.data.players.length===2&&m.data.players.every(x=>x.ready));
  at=host.send('START_ADVENTURE',{});await host.wait(at,m=>m.type==='ADVENTURE_START');
  assert.equal((await guest.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');

  const patch=async change=>{
   const current=await host.canonical(),state=structuredClone(current.data);change(state.game.campaign);
   const sent=host.send('GAME_PATCH_3322',{baseRevision:current.revision,state});
   await host.wait(sent,m=>m.type==='STATE'||m.type==='GAME_PATCH_REJECTED_3322');
   return (await host.canonical()).data.game;
  };
  assert.notEqual((await patch(c=>{c.goblinSignalMethods1061=true;})).campaign.goblinSignalMethods1061,true);
  const search=()=>guest.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD069']});
  const first=await search();assert.equal(first.type,'EXPLORATION_COMMAND_ACK',first.data.reason);
  const firstToken=first.data.exploration.pendingByHero.Rowan.goblinSignalSearchToken1061;assert.ok(firstToken);
  const cancelled=await guest.rpc('EXPLORATION_COMMAND','SEARCH_CANCEL');assert.equal(cancelled.type,'EXPLORATION_COMMAND_ACK',cancelled.data.reason);
  assert.equal(cancelled.data.exploration.pendingByHero.Rowan,undefined);
  assert.notEqual((await host.canonical()).data.game.campaign.goblinSignalMethods1061,true);

  const second=await search();assert.equal(second.type,'EXPLORATION_COMMAND_ACK',second.data.reason);
  const secondToken=second.data.exploration.pendingByHero.Rowan.goblinSignalSearchToken1061;assert.ok(secondToken);assert.notEqual(secondToken,firstToken);
  const staleSearch=await guest.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{goblinSignalSearchToken1061:firstToken});
  assert.equal(staleSearch.type,'EXPLORATION_COMMAND_REJECTED');
  assert.equal(staleSearch.data.exploration.pendingByHero.Rowan.card.id,'SD069');
  const resolveSearch={id:'goblin-signal-search',goblinSignalSearchToken1061:secondToken};
  const blockedSave=path.join(dir,room+'.json.tmp');
  fs.mkdirSync(blockedSave);
  const failed=await guest.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',resolveSearch);
  assert.match(failed.data.reason,/could not be saved/);
  assert.equal(failed.data.exploration.pendingByHero.Rowan.goblinSignalSearchToken1061,secondToken);
  assert.equal(failed.data.exploration.tiles['0,0'].searchCount,0);
  assert.equal(failed.data.exploration.encDeck[0].id,'EN001');
  fs.rmdirSync(blockedSave);
  const found=await guest.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',resolveSearch);
  assert.equal(found.type,'EXPLORATION_COMMAND_ACK',found.data.reason);
  const pending=found.data.exploration.pendingByHero.Rowan;assert.equal(pending.kind,'encounter');assert.equal(pending.card.id,'EN001');
  assert.equal(found.data.exploration.tiles['0,0'].searchCount,1);
  const encounterSerial33621=pending.encounterSerial33621;
  const enemy={workbookId:'E001',type:'E001',name:'Goblin Raider',hp:1,max:6,conditions:[],encounterToken:'signal-foes',roomSpawnNonce3306:'signal-foe'};
  const spawnedEnemies=[{tileKey:'0,0',enemy,clientSpawnId:'signal-foe'}];
  const staleEncounter=await guest.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621:encounterSerial33621+1,spawnedEnemies});
  assert.equal(staleEncounter.type,'EXPLORATION_COMMAND_REJECTED');
  const resolved=await guest.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621,spawnedEnemies});
  assert.equal(resolved.type,'EXPLORATION_COMMAND_ACK',resolved.data.reason);
  const fighting=(await host.canonical()).data.game;
  assert.notEqual(fighting.campaign.goblinSignalMethods1061,true);
  assert.deepEqual(fighting.inventory.Rowan,[]);assert.deepEqual(fighting.lootDeck,['LT002']);

  assert.equal((await guest.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1})).type,'TURN_COMMAND_ACK');
  const enemyId=fighting.tiles['0,0'].enemies[0].roomEnemyId3301;assert.ok(enemyId);
  const kill={id:'goblin-signal-victory',changes:[{enemyId,hpDelta:-1,remove:true}]};
  assert.equal((await guest.rpc('COMBAT_COMMAND',null,kill)).type,'COMBAT_COMMAND_ACK');
  assert.equal((await guest.rpc('COMBAT_COMMAND',null,kill)).data.duplicate,true);
  const completed=(await host.canonical()).data.game;
  assert.equal(completed.campaign.goblinSignalMethods1061,true);
  assert.deepEqual(completed.inventory.Rowan,[{key:'loot:LT002',kind:'loot',id:'LT002',qty:1}]);
  assert.deepEqual(completed.inventory.Aldric,[]);assert.deepEqual(completed.lootDeck,[]);
  assert.equal((await patch(c=>{delete c.goblinSignalMethods1061;})).campaign.goblinSignalMethods1061,true);

  for(const c of clients)c.close();await new Promise(r=>setTimeout(r,30));await stop(proc);proc=await start(dir,p);
  const restored=await client(p,room,'Aldric');clients.push(restored);
  at=restored.send('JOIN',{});await restored.wait(at,m=>m.type==='ROOM_STATE');
  const reloaded=(await restored.canonical()).data.game;
  assert.equal(reloaded.campaign.goblinSignalMethods1061,true);assert.deepEqual(reloaded.inventory.Rowan,completed.inventory.Rowan);
 }finally{for(const c of clients)c.close();await stop(proc);fs.rmSync(dir,{recursive:true,force:true})}
});

test('LT123 actual room Hidden Cache awards only the Manifest and both paid deliveries return its sole copy',{timeout:20000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-caravan-manifest-')),p=await port(),room='LT123-MANIFEST',clients=[];
 let proc;
 const file=path.join(dir,room+'.json');
 try{
  const initial=game(false);
  initial.campaign.currentQuest='Q002';initial.campaign.questStatus={Q002:'Available'};
  initial.campaign.q002={caravanRevealed:true,manifestClaimed:false,captainSpawned:true,captainDefeated:false,resolved:false,
   wagons:[1,2].map(id=>({id,x:1,y:0,supply:2,rescued:false,destroyed:false}))};
  initial.tiles['0,0']={id:'L000',name:'Stonebrook',terrain:'Village',edges:{E:1},visited:true,enemies:[]};
  initial.tiles['1,0']={id:'L047',name:'Merchant Caravan',terrain:'Road',type:'Caravan',edges:{W:1},visited:true,enemies:[],searchLimit:2,searchCount:0};
  initial.searchDeck=[{id:'SD001',name:'Hidden Cache',category:'Discovery',elig:['Any'],text:'Draw 1 Loot card.'}];
  initial.lootDeck=['LT002'];
  fs.writeFileSync(file,JSON.stringify({state:{game:initial,adventureStarted32723:true}}));
  proc=await start(dir,p);
  const actor=await client(p,room,'Aldric'),peer=await client(p,room,'Rowan');clients.push(actor,peer);
  for(const player of clients){const at=player.send('JOIN',{});await player.wait(at,m=>m.type==='ROOM_STATE')}
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const current=async()=>(await peer.canonical()).data.game;
  const draw=async()=>actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'1,0',eligibleCardIds:['SD001'],free:false,source:'Search'});
  assert.equal((await draw()).data.result.pending.card.id,'SD001');
  assert.equal((await actor.rpc('EXPLORATION_COMMAND','SEARCH_CANCEL')).type,'EXPLORATION_COMMAND_ACK');
  assert.deepEqual((await current()).partyQuestItems,[]);assert.equal((await current()).actions,3);
  assert.equal((await draw()).data.result.pending.card.id,'SD001');
  const resolve={id:'ltf-manifest-search',canonicalHiddenCache1061:true};
  fs.mkdirSync(file+'.tmp');
  const rollback=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',resolve);
  assert.equal(rollback.type,'EXPLORATION_COMMAND_REJECTED');
  assert.match(rollback.data.reason,/could not be saved/);
  assert.deepEqual((await current()).partyQuestItems,[]);assert.deepEqual((await current()).lootDeck,['LT002']);
  fs.rmdirSync(file+'.tmp');
  const award=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',resolve);
  assert.equal(award.type,'EXPLORATION_COMMAND_ACK',award.data.reason);
  assert.equal(award.data.result.q002ManifestAward1061,true);
  assert.equal(award.data.result.hiddenCacheReward,undefined);
  assert.equal((await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',resolve)).data.duplicate,true);
  const acquired=await current();
  assert.deepEqual(acquired.partyQuestItems,['LT123']);assert.deepEqual(acquired.lootDeck,['LT002']);
  assert.deepEqual(acquired.inventory.Aldric,[]);assert.equal(acquired.tiles['1,0'].searchCount,1);assert.equal(acquired.actions,2);

  const escort=id=>actor.rpc('MECHANICS_COMMAND','Q002_MOVE_WAGON_1080',{id:'escort-'+id,wagonId:String(id),from:'1,0',to:'0,0'});
  assert.equal((await escort(1)).type,'MECHANICS_COMMAND_ACK');
  assert.deepEqual((await current()).partyQuestItems,['LT123']);
  const victory=await escort(2);
  assert.equal(victory.type,'MECHANICS_COMMAND_ACK',victory.data.reason);
  const replay=await escort(2);
  assert.ok(replay.data.duplicate===true||replay.type==='MECHANICS_COMMAND_REJECTED',replay.data.reason);
  for(const state of [await current(),JSON.parse(fs.readFileSync(file,'utf8')).state.game]){
   assert.equal(state.campaign.questStatus.Q002,'Completed');
   assert.equal(state.campaign.q002.wagons.every(wagon=>wagon.rescued),true);
   assert.deepEqual(state.partyQuestItems,[]);assert.deepEqual(state.lootDeck,['LT002','LT123']);
   assert.equal(state.actions,0);
  }
 }finally{for(const c of clients)c.close();await stop(proc);fs.rmSync(dir,{recursive:true,force:true})}
});

test('LT139 actual Q021 room Search transfers one Crown and the completion receipt adds one Reputation across rejoin',{timeout:20000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-forgotten-king-crown-')),p=await port(),room='LT139-CROWN',clients=[];
 let proc;
 const file=path.join(dir,room+'.json'),crown={id:'LT139',kind:'loot',key:'loot:LT139',qty:1};
 try{
  const initial=game(false);
  initial.activeHero='Aldric';initial.hero={x:0,y:0};
  initial.campaign={currentQuest:'Q021',activeEvent:'WE007',day:1,instanceId32537:'crown-quest',questStatus:{Q021:'Available'},history:[],downtime:false};
  initial.tiles['0,0']={id:'L082',name:'Buried Plaza',terrain:'Ruins',type:'Plaza',traits:['Underground','Buried City'],
   edges:{E:1},visited:true,revealed:true,searchLimit:1,searchCount:0,enemies:[]};
  initial.tiles['1,0']={id:'L086',name:'Black Cathedral',terrain:'Ancient',edges:{W:1},visited:true,revealed:true,enemies:[]};
  initial.campaign.c2Quest={id:'Q021',resolved:false,flags:{revealed:{L086:true}},counters:{focus:0},objectives:{}};
  initial.lootDeck=['LT033','LT139'];
  initial.searchDeck=[{id:'SD001',name:'Hidden Cache',category:'Discovery',elig:['Any'],text:'Draw 1 Loot card.'}];
  initial.equipmentDecks={Epic:['EQ019']};
  fs.writeFileSync(file,JSON.stringify({state:{game:initial,adventureStarted32723:true}}));
  proc=await start(dir,p);
  const join=async(hero,token)=>{
   const socket=await client(p,room,hero);clients.push(socket);
   const at=socket.send('JOIN',token?{rejoinToken3321:token}:{});
   await socket.wait(at,m=>m.type==='ROOM_STATE');
   const credential=await socket.wait(at,m=>m.type==='REJOIN_CREDENTIAL');
   return {socket,token:credential.data.token};
  };
  const {socket:actor,token}=await join('Aldric'),{socket:peer}=await join('Rowan');
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const draw=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD001'],free:false,source:'Search'});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  const claim={id:'crown-hidden-cache',canonicalHiddenCache1061:true};
  const award=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',claim);
  assert.equal(award.type,'EXPLORATION_COMMAND_ACK',award.data.reason);
  assert.deepEqual(award.data.result.hiddenCacheReward,{kind:'loot',itemId:'LT139'});
  assert.equal((await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',claim)).data.duplicate,true);
  const acquired=(await peer.canonical()).data.game;
  assert.deepEqual(acquired.inventory.Aldric,[crown]);assert.deepEqual(acquired.lootDeck,['LT033']);
  assert.equal(acquired.reputation,0);assert.equal(acquired.actions,2);

  // Exercise the shared completion receipt from a prepared valid Q021 outcome.
  // The Q021 combat and Focus actions are separate from this reward-boundary oracle.
  const base=await actor.canonical(),outcome=structuredClone(base.data),campaign=outcome.game.campaign;
  campaign.c2Quest.resolved=true;campaign.questStatus.Q021='Completed';
  campaign.lastQuestOutcome={quest:'Q021',outcome:'Completed',day:1};
  campaign.history.push({event:'WE007',...campaign.lastQuestOutcome});campaign.day=2;
  const commit=state=>actor.send('GAME_PATCH_3322',{baseRevision:state.revision,state:outcome});
  const notice=await actor.wait(commit(base),m=>['STATE','STATE_REJECTED','GAME_PATCH_REJECTED_3322'].includes(m.type));
  assert.equal(notice.type,'STATE',notice.data?.reason);
  const recorded=await peer.canonical(),g=recorded.data.game;
  assert.equal(g.reputation,2);assert.deepEqual(g.lootDeck,['LT033']);
  assert.equal(g.inventory.Aldric.filter(row=>row.id==='LT139').length,1);
  const receipt=Object.values(g.campaign.questRewardReceipts33622).find(row=>row.quest==='Q021');
  assert.equal(receipt.reputation,2);
  await actor.wait(commit(recorded),m=>['STATE','STATE_REJECTED','GAME_PATCH_REJECTED_3322'].includes(m.type));

  const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  assert.equal(saved.reputation,2);
  assert.equal(Object.values(saved.campaign.questRewardReceipts33622).filter(row=>row.quest==='Q021').length,1);
  const closed=once(actor.ws,'close');actor.ws.terminate();await closed;
  const {socket:resumed}=await join('Aldric',token);
  const rejoined=(await resumed.canonical()).data.game;
  assert.equal(rejoined.reputation,2);assert.equal(rejoined.inventory.Aldric.filter(row=>row.id==='LT139').length,1);
  assert.deepEqual(Object.values(rejoined.campaign.questRewardReceipts33622).find(row=>row.quest==='Q021'),receipt);
 }finally{for(const client of clients)client.close();await stop(proc);fs.rmSync(dir,{recursive:true,force:true})}
});

test('LT151 paid Royal Catacombs Search transfers one Crown and adds two Reputation across rollback, replay and rejoin',{timeout:20000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-first-king-crown-')),p=await port();
 const room='LT151-CROWN',file=path.join(dir,room+'.json'),clients=[];
 let proc;
 try{
  const initial=game(false);
  initial.activeHero='Aldric';initial.hero={x:0,y:0};initial.reputation=1;
  initial.campaign={currentQuest:'Q021',activeEvent:'WE007',day:1,instanceId32537:'first-king-crown',questStatus:{Q021:'Available'},history:[],downtime:false};
  initial.tiles['0,0']={id:'L083',name:'Royal Catacombs',terrain:'Crypt',edges:{E:1},visited:true,revealed:true,searchLimit:2,searchCount:0,enemies:[]};
  initial.lootDeck=[{id:'LT151',qty:1},'LT031'];
  initial.searchDeck=[1,2].map(()=>({id:'SD001',name:'Hidden Cache',category:'Discovery',elig:['Any'],text:'Draw 1 Loot card.'}));
  fs.writeFileSync(file,JSON.stringify({state:{game:initial,adventureStarted32723:true}}));
  proc=await start(dir,p);
  const join=async(hero,token)=>{
   const socket=await client(p,room,hero);clients.push(socket);
   const at=socket.send('JOIN',token?{rejoinToken3321:token}:{});
   await socket.wait(at,m=>m.type==='ROOM_STATE');
   const credential=await socket.wait(at,m=>m.type==='REJOIN_CREDENTIAL');
   return {socket,token:credential.data.token};
  };
  const {socket:actor,token}=await join('Aldric'),{socket:peer}=await join('Rowan');
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const current=async()=>(await peer.canonical()).data.game;
  const draw=()=>actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD001'],free:false,source:'Search'});
  const unchanged=async(actions,count)=>{
   const g=await current();
   assert.equal(g.reputation,1);assert.equal(g.actions,actions);assert.equal(g.tiles['0,0'].searchCount,count);
   assert.deepEqual(g.lootDeck,initial.lootDeck);assert.deepEqual(g.inventory.Aldric,[]);
   assert.equal(g.firstKingCrown1061,undefined);
  };
  assert.equal((await draw()).data.result.pending.card.id,'SD001');
  assert.equal((await actor.rpc('EXPLORATION_COMMAND','SEARCH_CANCEL')).type,'EXPLORATION_COMMAND_ACK');
  await unchanged(3,0);
  assert.equal((await draw()).data.result.pending.card.id,'SD001');
  const waiting=await current();
  const claim={id:'first-king-hidden-cache',canonicalHiddenCache1061:true};
  fs.mkdirSync(file+'.tmp');
  const rollback=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',claim);
  assert.equal(rollback.type,'EXPLORATION_COMMAND_REJECTED');
  assert.match(rollback.data.reason,/could not be saved/);
  await unchanged(2,waiting.tiles['0,0'].searchCount);
  fs.rmdirSync(file+'.tmp');
  const award=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',claim);
  assert.equal(award.type,'EXPLORATION_COMMAND_ACK',award.data.reason);
  const receipt={hero:'Aldric',locationId:'L083',quest:'Q021',reputation:2};
  assert.deepEqual(award.data.result.hiddenCacheReward,{kind:'loot',itemId:'LT151',firstKingCrown1061:receipt});
  assert.equal(award.data.resource.resources.reputation,3);
  assert.deepEqual(award.data.resource.resources.firstKingCrown1061,receipt);
  assert.equal((await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',claim)).data.duplicate,true);
  const closed=once(actor.ws,'close');actor.ws.terminate();await closed;
  const {socket:resumed}=await join('Aldric',token);
  for(const g of [await current(),(await resumed.canonical()).data.game,JSON.parse(fs.readFileSync(file,'utf8')).state.game]){
   assert.equal(g.actions,2);assert.equal(g.tiles['0,0'].searchCount,1);assert.equal(g.reputation,3);
   assert.deepEqual(g.inventory.Aldric,[{id:'LT151',kind:'loot',key:'loot:LT151',qty:1}]);
   assert.deepEqual(g.lootDeck,['LT031']);assert.deepEqual(g.firstKingCrown1061,receipt);
   assert.equal(g.lootAcquired321.LT151,true);
  }
 }finally{for(const socket of clients)socket.close();await stop(proc);fs.rmSync(dir,{recursive:true,force:true})}
});

test('Q003 room places the restored Ancient Portal and pays one Action for the physical Orb after its Encounter',{timeout:15000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-q003-portal-room-')),p=await port(),room='Q003-PORTAL',sockets=[];
 const file=path.join(dir,room+'.json'),g=game(false);
 g.hero={x:0,y:0};g.hp=4;g.actions=4;g.startingEquipmentInitialized=true;
 Object.assign(g.heroRuntimeStates.Rowan,{x:0,y:0,hp:4,actions:4});
 g.roomAuthority3300={version:'3.36.21',round:1,started:{Rowan:true},actions:{Rowan:4},startSeqByHero:{Rowan:1}};
 g.tiles['1,0']={id:'L005',name:'Ancient Ruins',terrain:'Ruins',can:['Ruins','Forest','Plains'],edges:{N:1,E:1,S:0,W:1},
  revealed:true,visited:true,revealResolved:true,enemies:[]};
 g.campaign.q003={};
 const card=require('../public/encounter-deck-rules-33624.js').catalog({}).find(row=>row.id==='EN020');
 assert.ok(card);
 g.encDeck=[{...card,fixedSeverity:1}];
 // This old board is already on current material print counts. Only one matching card remains.
 const printStock={campaign:{},lootDeck:[]};
 require('../public/downtime-rules-33622.js').migrateExpandedMaterialStock(printStock);
 Object.assign(g.campaign,printStock.campaign);
 g.lootDeck=['LT156','LT044'];
 fs.writeFileSync(file,JSON.stringify({state:{version:'3.14.3',game:g,adventureStarted32723:true}}));
 const join=async(hero,token)=>{
  const socket=await client(p,room,hero);sockets.push(socket);
  const at=socket.send('JOIN',token?{rejoinToken3321:token}:{});
  await socket.wait(at,m=>m.type==='ROOM_STATE');
  return {socket,token:(await socket.wait(at,m=>m.type==='REJOIN_CREDENTIAL')).data.token};
 };
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 let proc;
 try{
  proc=await start(dir,p);
  const {socket:owner,token}=await join('Rowan'),{socket:peer}=await join('Aldric');
  const initial=(await owner.canonical()).data.game;
  assert.deepEqual(initial.pool.map(tile=>tile.id),['L006','L049']);
  assert.equal((await owner.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const explore=(op,params)=>owner.rpc('EXPLORATION_COMMAND',op,params);
  assert.equal((await explore('EXPLORE_DRAW',{origin:{x:1,y:0},validTileIds:['L049']})).type,'EXPLORATION_COMMAND_REJECTED');
  assert.equal((await owner.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1})).type,'TURN_COMMAND_ACK');
  const approach=await owner.rpc('HERO_COMMAND',null,{changes:[{hero:'Rowan',to:{x:1,y:0}}]});
  assert.equal(approach.type,'HERO_COMMAND_ACK',approach.data.reason);
  const draw=await explore('EXPLORE_DRAW',{origin:{x:1,y:0},validTileIds:['L049']});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  assert.equal(draw.data.result.pending.tile.id,'L049');
  const edges={N:1,E:1,S:1,W:1},place={tileId:'L049',x:2,y:0,edges};
  assert.equal((await explore('EXPLORE_PLACE',{...place,edges:{...edges,W:0}})).type,'EXPLORATION_COMMAND_REJECTED');
  const placed=await explore('EXPLORE_PLACE',place);
  assert.equal(placed.type,'EXPLORATION_COMMAND_ACK',placed.data.reason);
  const board=(await peer.canonical()).data.game;
  assert.equal(board.tiles['2,0'].id,'L049');
  assert.deepEqual(board.pool.map(tile=>tile.id),['L006']);
  assert.equal((await owner.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1})).type,'TURN_COMMAND_ACK');
  const move=await owner.rpc('HERO_COMMAND',null,{changes:[{hero:'Rowan',to:{x:2,y:0}}]});
  assert.equal(move.type,'HERO_COMMAND_ACK',move.data.reason);
  const firstVisit=await explore('ENCOUNTER_DRAW',{source:'First Visit',origin:{x:2,y:0,firstVisitTileKey:'2,0'}});
  assert.equal(firstVisit.type,'EXPLORATION_COMMAND_ACK',firstVisit.data.reason);
  const encounterSerial33621=firstVisit.data.result.pending.encounterSerial33621;
  const choice={id:'PORTAL-ORB',feature:'L049',action:'forgotten-runes',option:'loot',target:'Rowan',encounterSerial33621};
  const claim=(socket,params=choice)=>socket.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',params);
  assert.equal((await claim(owner)).type,'MECHANICS_COMMAND_REJECTED');
  const resolved=await explore('ENCOUNTER_RESOLVE',{encounterSerial33621});
  assert.equal(resolved.type,'EXPLORATION_COMMAND_ACK',resolved.data.reason);
  assert.equal(resolved.data.result.firstVisitCache1061.stage,'ready');
  const before=read();
  assert.equal(before.heroRuntimeStates.Rowan.actions,1);
  assert.equal((await claim(peer)).type,'MECHANICS_COMMAND_REJECTED');
  assert.equal((await claim(owner,{...choice,target:'Aldric'})).type,'MECHANICS_COMMAND_REJECTED');
  assert.deepEqual(read().lootDeck,before.lootDeck);
  fs.mkdirSync(file+'.tmp');
  assert.match((await claim(owner)).data.reason,/Forgotten Runes reward could not be saved/);
  fs.rmdirSync(file+'.tmp');
  assert.equal(read().heroRuntimeStates.Rowan.actions,1);
  assert.deepEqual(read().lootDeck,before.lootDeck);
  assert.equal(read().firstVisitCaches1061.entries.L049.stage,'ready');
  const earned=await claim(owner);
  assert.equal(earned.type,'MECHANICS_COMMAND_ACK',earned.data.reason);
  assert.deepEqual(earned.data.result.reward,{name:'Forgotten Runes',choice:'loot',itemIds:['LT156'],cost:1,recovery:{hero:'Rowan',healed:2}});
  const canonical=(await peer.canonical()).data.game;
  assert.deepEqual(canonical.lootDeck,before.lootDeck.filter(id=>id!=='LT156'));
  assert.equal(canonical.inventory.Rowan.find(item=>item.id==='LT156').qty,1);
  assert.equal(canonical.heroRuntimeStates.Rowan.actions,0);
  assert.equal(canonical.heroRuntimeStates.Rowan.hp,before.heroRuntimeStates.Rowan.hp+2);
  assert.equal(canonical.tiles['2,0'].gatewayActivated1063,true);
  assert.equal(canonical.campaign.questStatus.Q003,'Available');
  assert.ok(!canonical.campaign.q003.beaconLit);
  for(const socket of sockets)socket.close();
  await stop(proc);
  proc=await start(dir,p);
  const {socket:restored}=await join('Rowan',token);
  assert.equal((await claim(restored)).data.duplicate,true);
  assert.equal((await claim(restored,{...choice,id:'PORTAL-ORB-REPEAT',option:'gold'})).type,'MECHANICS_COMMAND_REJECTED');
  assert.deepEqual(read().lootDeck,canonical.lootDeck);
  assert.equal(read().inventory.Rowan.find(item=>item.id==='LT156').qty,1);
  assert.equal(read().firstVisitCaches1061.entries.L049.stage,'resolved');
 }finally{for(const socket of sockets)socket.close();await stop(proc);fs.rmSync(dir,{recursive:true,force:true})}
});

test('room Gold Search cards pay their printed clauses and physical stock before the final Action closes',{timeout:35000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-search-gold-room-')),p=await port(),sockets=[];
 const stock=['LT133','LT033','LT002','LT002'];
 const rows=[
  ['SD002','L001','Forest',[],15,0],
  ['SD007','L005','Ruins',['Ruins'],30,1],
  ['SD011','L038','Marsh',[],10,1],
  ['SD013','L011','Ruins',['Sacred Site'],35,0],
  ['SD013','L024','Ruins',['Ritual Site'],25,0],
  ['SD023','L005','Ruins',['Ruins'],15,1],
  ['SD023','L020','Fortress',['Fortress'],15,0],
  ['SD028','L017','Ruins',['Ruins'],25,2],
  ['SD028','L017','Ruins',['Ruins'],25,1,{limited:true}],
  ['SD097','L047','Road',['Caravan'],25,0,{quest:'Q002'}],
  ['SD097','L047','Road',['Caravan'],15,0],
  ['SD097','L047','Road',['Caravan'],0,0,{quest:'Q002',manifest:true}],
 ];
 const fixtures=rows.map(([id,location,terrain,traits,gold,draws,{quest='Q003',manifest=false,limited=false}={}],index)=>{
  const room='GOLD-SEARCH-'+index,filename=path.join(dir,room+'.json'),g=game(false);
  g.activeHero='Aldric';g.gold=25;g.hero={x:1,y:0};g.searchDeck=[{id}];
  g.lootDeck=limited?['LT133',{id:'LT002',qty:1},{id:'LT002',qty:2,sealed:true}]:stock;
  g.tiles['1,0']={id:location,name:location,terrain,type:terrain,traits,edges:{W:true},visited:true,revealed:true,
   enemies:[],searchLimit:1,searchCount:0};
  if(quest==='Q002')g.campaign={currentQuest:quest,activeEvent:'WE001',day:1,instanceId32537:room,
   questStatus:{Q002:'Available'},history:[],downtime:false,q002:{caravanRevealed:true,manifestClaimed:!manifest}};
  fs.writeFileSync(filename,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  return {room,filename,id,gold,draws,manifest,limited};
 });
 async function join(room,hero,token){
  const socket=await client(p,room,hero);sockets.push(socket);
  const at=socket.send('JOIN',token?{rejoinToken3321:token}:{});
  await socket.wait(at,m=>m.type==='ROOM_STATE');
  const credential=await socket.wait(at,m=>m.type==='REJOIN_CREDENTIAL');
  return {socket,token:credential.data.token};
 }
 let child,rejoin;
 try{
  child=await start(dir,p);
  for(const row of fixtures){
   const {room,filename,id,gold,draws,manifest,limited}=row;
   const {socket:actor,token}=await join(room,'Aldric'),{socket:peer}=await join(room,'Rowan');
   assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK',room);
   assert.equal((await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-2})).type,'TURN_COMMAND_ACK',room);
   const search=()=>actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'1,0',eligibleCardIds:[id]});
   const resolve={id:`earned-${room}`};
   const pending=await search();
   assert.equal(pending.type,'EXPLORATION_COMMAND_ACK',pending.data.reason);
   assert.equal(pending.data.result.pending.card.id,id);
   assert.equal(pending.data.turn.actions.Aldric,0);
   if(room==='GOLD-SEARCH-7'){
    assert.equal((await actor.rpc('EXPLORATION_COMMAND','SEARCH_CANCEL')).data.turn.actions.Aldric,1);
    const unchanged=(await peer.canonical()).data.game;
    assert.equal(unchanged.gold,25);assert.deepEqual(unchanged.lootDeck,stock);
    assert.equal((await search()).data.turn.actions.Aldric,0);
    fs.mkdirSync(filename+'.tmp');
    const failed=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',resolve);
    assert.match(failed.data.reason,/could not be saved/);
    assert.equal((await peer.canonical()).data.game.gold,25);
    fs.rmdirSync(filename+'.tmp');
   }
   const settled=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',resolve);
   assert.equal(settled.type,'EXPLORATION_COMMAND_ACK',settled.data.reason);
   assert.equal(settled.data.turn.actions.Aldric,0);
   assert.equal(settled.data.exploration.pendingByHero.Aldric,undefined);
   assert.equal(settled.data.resource.resources.gold,25+gold);
   if(manifest)assert.equal(settled.data.result.q002ManifestAward1061,true);
   else assert.deepEqual(settled.data.result.searchGoldReward.loot,[
    ...Array(draws).fill('LT002'),...(limited?[null]:[]),
   ],room);
   assert.equal((await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',resolve)).data.duplicate,true);
   const canonical=(await peer.canonical()).data.game;
   const persisted=JSON.parse(fs.readFileSync(filename,'utf8')).state.game;
   for(const state of [canonical,persisted]){
    assert.equal(state.gold,25+gold);
    assert.equal(state.tiles['1,0'].searchCount,1);
    assert.deepEqual(state.partyQuestItems,manifest?['LT123']:[]);
    assert.deepEqual(state.lootDeck,limited?['LT133',{id:'LT002',qty:2,sealed:true}]:
     ['LT133','LT033',...Array(2-draws).fill('LT002')]);
    assert.deepEqual(state.inventory.Aldric,draws?[{id:'LT002',kind:'loot',key:'loot:LT002',qty:draws}]:[]);
    if(gold){
     const ledger=state.goldLedger1067.entries.at(-1);
     assert.deepEqual([ledger.cardId,ledger.hero,ledger.source,ledger.delta],[id,'Aldric','Search reward',gold]);
    }
   }
   if(room==='GOLD-SEARCH-7')rejoin={room,token,resolve};
   actor.close();peer.close();
  }
  await stop(child);child=await start(dir,p);
  const {socket:rejoined}=await join(rejoin.room,'Aldric',rejoin.token);
  const actual=(await rejoined.canonical()).data.game;
  assert.equal(actual.gold,50);assert.deepEqual(actual.lootDeck,['LT133','LT033']);
  const replay=await rejoined.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',rejoin.resolve);
  assert.ok(replay.data.duplicate||replay.type==='EXPLORATION_COMMAND_REJECTED');
  assert.equal((await rejoined.canonical()).data.game.gold,50);
 }finally{for(const socket of sockets)socket.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

test('Broken Barricade retries the same paid Search after a failed room save',{timeout:15000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-barricade-room-')),p=await port(),room='BARRICADE';
 const filename=path.join(dir,room+'.json'),g=game(false),sockets=[];
 g.activeHero='Aldric';g.hero={x:1,y:0};
 g.tiles['1,0']={id:'L006',name:'Goblin Lookout',terrain:'Forest',traits:['Outdoor','Goblin Structure'],edges:{W:true},
  visited:true,revealed:true,enemies:[],searchLimit:1,searchCount:0};
 g.searchDeck=[{id:'SD066'}];g.encDeck=[{id:'EN030',fixedSeverity:5}];
 fs.writeFileSync(filename,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
 let child;
 try{
  child=await start(dir,p);
  for(const hero of ['Aldric','Rowan']){
   const socket=await client(p,room,hero);sockets.push(socket);
   await socket.wait(socket.send('JOIN',{}),message=>message.type==='ROOM_STATE');
  }
  const [actor,peer]=sockets;
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  assert.equal((await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-2})).type,'TURN_COMMAND_ACK');
  const draw=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'1,0',eligibleCardIds:['SD066']});
  assert.equal(draw.data.turn.actions.Aldric,0);
  const command={id:'barricade-retry'};
  fs.mkdirSync(filename+'.tmp');
  const failed=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command);
  assert.equal(failed.type,'EXPLORATION_COMMAND_REJECTED');
  assert.match(failed.data.reason,/could not be saved/);
  const rejected=(await peer.canonical()).data;
  assert.equal(rejected.explorationAuthority3305.pendingByHero.Aldric.card.id,'SD066');
  assert.equal(rejected.game.tiles['1,0'].searchCount,0);
  assert.equal(rejected.game.encDeck[0].id,'EN030');
  fs.rmdirSync(filename+'.tmp');
  const accepted=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command);
  assert.equal(accepted.type,'EXPLORATION_COMMAND_ACK',accepted.data.reason);
  assert.equal(accepted.data.result.pending.severity,4);
  assert.equal(accepted.data.turn.actions.Aldric,0);
  assert.equal((await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command)).data.duplicate,true);
  const saved=JSON.parse(fs.readFileSync(filename,'utf8')).state;
  assert.equal(saved.game.tiles['1,0'].searchCount,1);
  assert.equal(saved.game.encDeck.length,0);
  assert.equal(saved.explorationAuthority3305.pendingByHero.Aldric.card.id,'EN030');
 }finally{for(const socket of sockets)socket.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

test('Q051 room uses the printed Tidecave Mouth and Bell Cavern route to reach Sunken Bell Tower',{timeout:20000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-bell-tower-route-')),p=await port(),room='Q051-BELL-TOWER';
 const source=fs.readFileSync(require.resolve('../public/campaign56-3350.js'),'utf8');
 const locations=JSON.parse(source.match(/^const C56_LOCATIONS=(.*);$/m)[1]);
 const tile=id=>({...structuredClone(locations.find(row=>row.id===id)),enemies:[],visited:false,revealed:true});
 const scout=require('../public/scout-kit-rules-1061.js'),catalog=require('../public/enemy-catalog-v1074.js');
 const g=game(false),edges={N:1,E:1,S:1,W:0};
 g.hero={x:0,y:0};g.heroRuntimeStates.Rowan.x=0;g.heroRuntimeStates.Rowan.y=0;
 g.tiles={'0,0':{...tile('L174'),visited:true}};g.pool=['L175','L176'].map(tile);
 g.inventory.Rowan=[{kind:'loot',id:'LT136',qty:1}];
 g.campaign={currentQuest:'Q051',activeEvent:'WE017',instanceId32537:'bell-tower-route',day:2,
  questStatus:{Q051:'Available'},c56Quest:{id:'Q051',flags:{revealed:{L174:true}},objectives:{}},history:[]};
 for(const card of g.pool){
  assert.equal(scout.protectedLocation(g,card),true);
  assert.equal(scout.compassAvailable(g,'Rowan',card),false);
 }
 let child,actor;
 try{
  fs.writeFileSync(path.join(dir,room+'.json'),JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  child=await start(dir,p);actor=await client(p,room,'Rowan');
  await actor.wait(actor.send('JOIN',{}),m=>m.type==='ADVENTURE_RESUME');
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const draw=(x,y,id)=>actor.rpc('EXPLORATION_COMMAND','EXPLORE_DRAW',{origin:{x,y},validTileIds:[id]});
  const place=(id,y,rotation=edges,op='EXPLORE_PLACE')=>actor.rpc('EXPLORATION_COMMAND',op,{tileId:id,x:0,y,edges:rotation});
  assert.equal((await draw(0,0,'L176')).type,'EXPLORATION_COMMAND_REJECTED');
  assert.equal((await place('L176',-1,edges,'EXPLORE_DIRECT_PLACE')).type,'EXPLORATION_COMMAND_REJECTED');
  assert.equal((await actor.canonical()).data.game.roomAuthority3300.actions.Rowan,3);
  assert.equal((await draw(0,0,'L175')).data.result.pending.tile.id,'L175');
  assert.equal((await place('L175',-1)).type,'EXPLORATION_COMMAND_ACK');
  const move=await actor.rpc('HERO_COMMAND',undefined,{changes:[{hero:'Rowan',to:{x:0,y:-1}}],sourceHash1074:catalog.source.sha256,
   enemyMoves1074:[{hero:'Rowan',fromKey:'0,0',toKey:'0,-1',forced:false,surcharge:0,entryHpDelta:0,ordinaryPaid1061:true}]});
  assert.equal(move.type,'HERO_COMMAND_ACK',move.data.reason);
  assert.equal((await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'ordinary-paid-move'})).type,'TURN_COMMAND_ACK');
  const tower=await draw(0,-1,'L176');
  assert.equal(tower.data.result.pending.tile.id,'L176');
  assert.equal(tower.data.turn.actions.Rowan,0);
  assert.equal((await place('L176',-2,{N:1,E:1,S:0,W:1})).type,'EXPLORATION_COMMAND_REJECTED');
  const valid=await place('L176',-2);
  assert.equal(valid.type,'EXPLORATION_COMMAND_ACK',valid.data.reason);
  const result=(await actor.canonical()).data.game;
  assert.equal(result.tiles['0,-2'].id,'L176');
  assert.equal(result.pool.length,0);
 }finally{
  actor?.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true});
 }
});

test('SD033 paid Useful Shortcut expires on the first Move covered by the held LT140 Ring',{timeout:20000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-sd033-pathfinder-')),p=await port(),room='SD033-PATHFINDER';
 const file=path.join(dir,room+'.json'),players=[],g=game(false);
 const shortcut=require('../public/search-shortcut-rules-1061.js');
 const {source}=require('../public/enemy-catalog-v1074.js');
 const ring={key:'loot:LT140',kind:'loot',id:'LT140',qty:1};
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 const tile=(id,name,edges)=>({id,name,terrain:'Forest',edges,revealed:true,visited:true,enemies:[],searchCount:0,searchLimit:1});
 const join=async(hero,token)=>{
  const player=await client(p,room,hero);players.push(player);
  const at=player.send('JOIN',token?{rejoinToken3321:token}:{});
  await player.wait(at,m=>m.type==='ADVENTURE_RESUME');
  return {player,token:(await player.wait(at,m=>m.type==='REJOIN_CREDENTIAL')).data.token};
 };
 let proc;
 try{
  g.activeHero='Aldric';g.hero={x:0,y:0};g.heroRuntimeStates.Rowan.x=0;
  g.tiles={'0,0':tile('L001','Forest Path',{N:1,E:1,S:1}),'1,0':tile('L003','Woodland Clearing',{N:1,E:1,S:1,W:1}),
   '2,0':tile('L007','Abandoned Campsite',{N:1,E:1,W:1})};
  g.searchDeck=[{id:'SD033',name:'Useful Shortcut',elig:['Road','Forest','Hills'],text:'The next Move Action taken by the exploring Hero this turn costs 0 Actions.'}];
  g.inventory.Aldric=[ring];
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  proc=await start(dir,p);
  const owner=await join('Aldric'),peer=await join('Rowan');
  const {player:actor}=owner;
  const turn=(player,op,extra)=>player.rpc('TURN_COMMAND',op,extra);
  const search=(op,extra)=>actor.rpc('EXPLORATION_COMMAND',op,extra);
  const move=(player,id,from,to,grant)=>player.rpc('HERO_COMMAND',null,{id,sourceHash1074:source.sha256,
   changes:[{hero:'Aldric',to:{x:to,y:0}}],enemyMoves1074:[{hero:'Aldric',fromKey:`${from},0`,toKey:`${to},0`,
    forced:false,surcharge:0,entryHpDelta:0,...(grant?{heavySwingFree1061:true,moveGrant1061:grant}:{ordinaryPaid1061:true})}]});
  assert.equal((await turn(actor,'CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const draw=await search('SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD033']});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  assert.equal(draw.data.result.pending.card.id,'SD033');
  assert.equal(draw.data.turn.actions.Aldric,2);
  const resolved=await search('SEARCH_RESOLVE');
  assert.equal(resolved.type,'EXPLORATION_COMMAND_ACK',resolved.data.reason);
  assert.equal(read().tiles['0,0'].searchCount,1);
  assert.equal(shortcut.available(read(),'Aldric'),true);
  assert.equal(shortcut.available(read(),'Rowan'),false);
  assert.match((await move(actor,'invalid-ring-route',0,2,'LT140')).data.reason,/not eligible/);
  assert.equal(shortcut.available(read(),'Aldric'),true);

  fs.mkdirSync(file+'.tmp');
  const blocked=await move(actor,'first-ring-move',0,1,'LT140');
  assert.equal(blocked.type,'HERO_COMMAND_REJECTED');
  assert.match(blocked.data.reason,/Useful Shortcut Move could not be saved/);
  assert.deepEqual(blocked.data.heroState.searchShortcut1061,read().searchShortcut1061);
  fs.rmdirSync(file+'.tmp');
  for(const before of [(await peer.player.canonical()).data.game,read()]){
   assert.equal(before.hero.x,0);
   assert.equal(before.actions,2);
   assert.equal(shortcut.available(before,'Aldric'),true);
   assert.equal(shortcut.movedVoluntarilyThisRound(before,'Aldric'),false);
  }
  const first=await move(actor,'first-ring-move',0,1,'LT140');
  assert.equal(first.type,'HERO_COMMAND_ACK',first.data.reason);
  assert.equal((await move(actor,'first-ring-move',0,1,'LT140')).data.duplicate,true);
  for(const after of [(await peer.player.canonical()).data.game,read()]){
   assert.equal(after.hero.x,1);
   assert.equal(after.actions,2);
   assert.equal(shortcut.movedVoluntarilyThisRound(after,'Aldric'),true);
   assert.equal(shortcut.available(after,'Aldric'),false);
   assert.deepEqual(after.inventory.Aldric,[ring]);
  }

  for(const player of players)player.close();
  await stop(proc);proc=await start(dir,p);
  const {player:resumed}=await join('Aldric',owner.token);
  const rejoined=(await resumed.canonical()).data.game;
  assert.equal(shortcut.available(rejoined,'Aldric'),false);
  assert.equal(shortcut.movedVoluntarilyThisRound(rejoined,'Aldric'),true);
  assert.match((await move(resumed,'second-shortcut-move',1,2,'SD033')).data.reason,/not eligible/);
  assert.match((await move(resumed,'second-ring-move',1,2,'LT140')).data.reason,/not eligible/);
  const second=await move(resumed,'second-paid-move',1,2);
  assert.equal(second.type,'HERO_COMMAND_ACK',second.data.reason);
  const payment=await turn(resumed,'ADJUST_ACTIONS',{delta:-1,reason:'ordinary-paid-move'});
  assert.equal(payment.type,'TURN_COMMAND_ACK',payment.data.reason);
  assert.equal(read().hero.x,2);
  assert.equal(read().actions,1);
  t.diagnostic('The paid SD033 Search used Forest Path’s single Search. The first Move cost zero, and the next Move cost one after rejoin.');
 }finally{for(const player of players)player.close();await stop(proc);fs.rmSync(dir,{recursive:true,force:true})}
});

test('SD033 room keeps the physical card and unpaid Search at Ancient Ruins before the owner resolves it at Forest Path',{timeout:20000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-sd033-terrain-')),p=await port(),room='SD033-TERRAIN';
 const file=path.join(dir,room+'.json'),players=[],g=game(false);
 const shortcut=require('../public/search-shortcut-rules-1061.js');
 const {source}=require('../public/enemy-catalog-v1074.js');
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 const card={id:'SD033',name:'Useful Shortcut',elig:['Road','Forest','Hills'],text:'The next Move Action taken by the exploring Hero this turn costs 0 Actions.'};
 const tile=(id,name,terrain,edges)=>({id,name,terrain,edges,revealed:true,visited:true,enemies:[],searchCount:0,searchLimit:1});
 const join=async(hero,token)=>{
  const player=await client(p,room,hero);players.push(player);
  const at=player.send('JOIN',token?{rejoinToken3321:token}:{});
  await player.wait(at,m=>m.type==='ADVENTURE_RESUME');
  return {player,token:(await player.wait(at,m=>m.type==='REJOIN_CREDENTIAL')).data.token};
 };
 let proc;
 try{
  g.activeHero='Aldric';g.hero={x:0,y:0};g.heroRuntimeStates.Rowan.x=0;
  g.tiles={'0,0':tile('L005','Ancient Ruins','Ruins',{N:1,E:1,W:1}),
   '0,-1':tile('L001','Forest Path','Forest',{N:1,E:1,S:1})};
  g.searchDeck=[card];
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  proc=await start(dir,p);
  const owner=await join('Aldric'),peer=await join('Rowan'),{player:actor}=owner;
  const search=(player,op,extra)=>player.rpc('EXPLORATION_COMMAND',op,extra);
  const draw=tileKey=>search(actor,'SEARCH_DRAW',{tileKey,eligibleCardIds:['SD033'],free:false});
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');

  const denied=await draw('0,0');
  assert.equal(denied.type,'EXPLORATION_COMMAND_ACK',denied.data.reason);
  assert.equal(denied.data.result.noEligible,true);
  assert.equal(denied.data.exploration.pendingByHero.Aldric,undefined);
  for(const state of [(await peer.player.canonical()).data,read()]){
   assert.equal(state.game.actions,3);
   assert.equal(state.game.tiles['0,0'].searchCount,0);
   assert.equal(shortcut.available(state.game,'Aldric'),false);
   assert.deepEqual(state.game.searchDeck,[card]);
   assert.deepEqual(state.game.partySearchDiscard1058||[],[]);
  }

  const move=await actor.rpc('HERO_COMMAND',null,{sourceHash1074:source.sha256,changes:[{hero:'Aldric',to:{x:0,y:-1}}],
   enemyMoves1074:[{hero:'Aldric',fromKey:'0,0',toKey:'0,-1',forced:false,surcharge:0,entryHpDelta:0,ordinaryPaid1061:true}]});
  assert.equal(move.type,'HERO_COMMAND_ACK',move.data.reason);
  assert.equal((await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'ordinary-paid-move'})).type,'TURN_COMMAND_ACK');
  const accepted=await draw('0,-1');
  assert.equal(accepted.type,'EXPLORATION_COMMAND_ACK',accepted.data.reason);
  assert.deepEqual(accepted.data.result.pending.card,card);
  assert.equal(accepted.data.turn.actions.Aldric,1);
  assert.equal(read().game.tiles['0,-1'].searchCount,0);
  assert.match((await search(peer.player,'SEARCH_RESOLVE',{hero:'Aldric'})).data.reason,/own Hero/);

  for(const player of players)player.close();
  await stop(proc);proc=await start(dir,p);
  const {player:resumed}=await join('Aldric',owner.token);
  const pending=(await resumed.canonical()).data.explorationAuthority3305.pendingByHero.Aldric;
  assert.equal(pending.tileKey,'0,-1');
  assert.deepEqual(pending.card,card);
  const finish={id:'saved-forest-shortcut'};
  fs.mkdirSync(file+'.tmp');
  assert.match((await search(resumed,'SEARCH_RESOLVE',finish)).data.reason,/could not be saved/);
  fs.rmdirSync(file+'.tmp');
  const restored=(await resumed.canonical()).data;
  assert.deepEqual(restored.explorationAuthority3305.pendingByHero.Aldric,pending);
  assert.equal(restored.game.tiles['0,-1'].searchCount,0);
  assert.equal(restored.game.actions,1);
  assert.equal(shortcut.available(restored.game,'Aldric'),false);
  const resolved=await search(resumed,'SEARCH_RESOLVE',finish);
  assert.equal(resolved.type,'EXPLORATION_COMMAND_ACK',resolved.data.reason);
  assert.equal((await search(resumed,'SEARCH_RESOLVE',finish)).data.duplicate,true);
  assert.equal(read().game.tiles['0,-1'].searchCount,1);
  assert.equal(read().game.tiles['0,0'].searchCount,0);
  assert.equal(read().game.actions,1);
  assert.equal(shortcut.available(read().game,'Aldric'),true);
  assert.equal(shortcut.available(read().game,'Rowan'),false);
  t.diagnostic('Ancient Ruins preserved 3 Actions, its Search and the sole card. Forest Path paid once and restored the owner’s pending card on restart.');
 }finally{for(const player of players)player.close();await stop(proc);fs.rmSync(dir,{recursive:true,force:true})}
});

test('LT111: Q051 connects Drowned Shrine to Bell Cavern before a paid Search can award Dragon Incense',{timeout:20000},async t=>{
 const locations=authoredCampaignLocations('campaign56-3350.js','C56_LOCATIONS');
 const tile=id=>({...locations[id],enemies:[],visited:false,revealed:true,searchCount:0});
 const g=game(false);
 Object.assign(g,{activeHero:'Aldric',hero:{x:0,y:0},actions:6,tiles:{'0,0':{...tile('L174'),visited:true}},
  pool:['L175','L177'].map(tile),lootDeck:['LT111'],searchDeck:[{id:'SD001',name:'Hidden Cache',elig:['Any'],text:'Draw 1 Loot card.',followUp:'Loot'}]});
 g.campaign={currentQuest:'Q051',activeEvent:'WE017',instanceId32537:'drowned-shrine-route',day:1,
  questStatus:{Q051:'Available'},c56Quest:{id:'Q051',flags:{revealed:{L174:true}},objectives:{}},history:[]};
 g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:'Aldric',started:{Aldric:true},actions:{Aldric:6},startSeqByHero:{Aldric:1}};
 const cards=require('../public/encounter-deck-rules-33624.js').catalog(g);
 g.encDeck=['EN084','EN080'].map(id=>({...cards.find(card=>card.id===id),fixedSeverity:1}));
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-drowned-shrine-room-')),p=await port(),room='DROWNED-SHRINE',sockets=[];
 const file=path.join(dir,room+'.json'),read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 let child;
 try{
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  child=await start(dir,p);
  const actor=await client(p,room,'Aldric'),peer=await client(p,room,'Rowan');sockets.push(actor,peer);
  for(const socket of sockets)await socket.wait(socket.send('JOIN',{}),m=>m.type==='ADVENTURE_RESUME');
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const explore=(op,params)=>actor.rpc('EXPLORATION_COMMAND',op,params);
  const draw=(y,id)=>explore('EXPLORE_DRAW',{origin:{x:0,y},validTileIds:[id]});
  const place=(id,y,edges=locations[id].edges,op='EXPLORE_PLACE')=>explore(op,{tileId:id,x:0,y,edges});
  const arrive=async(y,feature,encounterId)=>{
   assert.equal((await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1})).type,'TURN_COMMAND_ACK');
   const move=await actor.rpc('HERO_COMMAND',null,{changes:[{hero:'Aldric',to:{x:0,y}}]});
   assert.equal(move.type,'HERO_COMMAND_ACK',move.data.reason);
   const encounter=await explore('ENCOUNTER_DRAW',{source:'First Visit',origin:{x:0,y,firstVisitTileKey:`0,${y}`}});
   assert.equal(encounter.type,'EXPLORATION_COMMAND_ACK',encounter.data.reason);
   assert.equal(encounter.data.result.pending.card.id,encounterId);
   const resolved=await explore('ENCOUNTER_RESOLVE',{encounterSerial33621:encounter.data.result.pending.encounterSerial33621});
   assert.equal(resolved.type,'EXPLORATION_COMMAND_ACK',resolved.data.reason);
   if(feature){
    const decline=await actor.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',{feature,action:'decline'});
    assert.equal(decline.type,'MECHANICS_COMMAND_ACK',decline.data.reason);
   }
  };
  assert.equal((await draw(0,'L177')).type,'EXPLORATION_COMMAND_REJECTED');
  assert.equal((await place('L177',-1,locations.L177.edges,'EXPLORE_DIRECT_PLACE')).type,'EXPLORATION_COMMAND_REJECTED');
  assert.equal((await peer.canonical()).data.game.actions,6);
  assert.equal((await draw(0,'L175')).data.result.pending.tile.id,'L175');
  assert.equal((await place('L175',-1)).type,'EXPLORATION_COMMAND_ACK');
  await arrive(-1,null,'EN084');
  assert.equal(read().hero.y,0,'Cave Undertow sweeps the Hero back to Tidecave Mouth');
  assert.equal((await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1})).type,'TURN_COMMAND_ACK');
  assert.equal((await actor.rpc('HERO_COMMAND',null,{changes:[{hero:'Aldric',to:{x:0,y:-1}}]})).type,'HERO_COMMAND_ACK');
  assert.equal(read().firstVisit1061.entries.L175.stage,'expired','Forced departure expires Muffle the Toll before reentry');
  const shrine=await draw(-1,'L177');
  assert.equal(shrine.type,'EXPLORATION_COMMAND_ACK',shrine.data.reason);
  assert.equal(shrine.data.result.pending.tile.id,'L177');
  assert.equal((await place('L177',-2,{...locations.L177.edges,S:0})).type,'EXPLORATION_COMMAND_REJECTED');
  const placed=await place('L177',-2);
  assert.equal(placed.type,'EXPLORATION_COMMAND_ACK',placed.data.reason);
  await arrive(-2,'L177','EN080');
  const cache=await explore('SEARCH_DRAW',{tileKey:'0,-2',eligibleCardIds:['SD001']});
  assert.equal(cache.type,'EXPLORATION_COMMAND_ACK',cache.data.reason);
  assert.equal(cache.data.result.pending.card.id,'SD001');
  const cacheRequest={id:'drowned-shrine-incense',canonicalHiddenCache1061:true};
  const earned=await explore('SEARCH_RESOLVE',cacheRequest);
  assert.deepEqual(earned.data.result.hiddenCacheReward,{kind:'loot',itemId:'LT111'});
  assert.equal((await explore('SEARCH_RESOLVE',cacheRequest)).data.duplicate,true);
  for(const saved of [(await peer.canonical()).data.game,read()]){
   assert.equal(saved.tiles['0,-2'].id,'L177');assert.equal(saved.tiles['0,-2'].visited,true);assert.equal(saved.tiles['0,-2'].searchCount,1);
   assert.equal(saved.actions,0);assert.deepEqual(saved.lootDeck,[]);
   assert.deepEqual(saved.inventory.Aldric,[{key:'loot:LT111',kind:'loot',id:'LT111',qty:1}]);assert.deepEqual(saved.inventory.Rowan,[]);
  }
  t.diagnostic('Q051 paid route L174→L175→L177; early and closed-edge placements rejected; first visits resolved; SD001 transferred the sole copy to the searcher.');
 }finally{for(const socket of sockets)socket.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true});}
});

for(const source of [
 {quest:'Q013',id:'L057',title:'Washed Ashore',start:'L051',choice:'recover',edges:{N:1,E:0,S:1,W:1}},
 {quest:'Q015',id:'L073',title:'Resupply',start:'L069',choice:'supply',edges:{N:1,E:0,S:1,W:1}},
 {quest:'Q028',event:'WE010',id:'L104',title:'Prepared Refuge',start:'L101',choice:'recover',edges:{N:1,E:0,S:1,W:1}},
 {quest:'Q043',event:'WE015',id:'L150',title:'Living Shelter',start:'L147',choice:'skip',edges:{N:1,E:0,S:1,W:1}},
])test(`actual room: ${source.title} holds the last Explore Action for the owner's printed ${source.choice} choice`,{timeout:20000},async()=>{
 const optional=!!source.event;
 const locations=optional?authoredCampaignLocations('campaign34-3340.js','C34_LOCATIONS'):
  authoredCampaignLocations('campaign2-3330.js','C2_LOCATIONS');
 const rules=require('../public/location-quest-rules-33627.js');
 const resources=require('../public/party-resources-v1058.js');
 const visible=id=>({...locations[id],enemies:[],revealed:true,revealResolved:true,visited:true});
 const initial=game(false),tileKey='1,0',room=source.id+'-SUPPLY-RECOVERY',sockets=[];
 Object.assign(initial,{hero:{x:0,y:0},tiles:{'0,0':visible(source.start)},pool:[locations[source.id]]});
 Object.assign(initial.heroRuntimeStates.Rowan,{x:0,y:0,hp:5});
 Object.assign(initial.campaign,{currentQuest:source.quest,activeEvent:source.event||'WE005',questStatus:{[source.quest]:'Available'},
  genericQuest:{id:source.quest,flags:{},counters:{}}});
 if(source.quest==='Q015'){
  for(const [key,id] of [['-1,0','L065'],['-1,-1','L067'],['0,-1','L070']])initial.tiles[key]=visible(id);
  initial.campaign.genericQuest.flags={urbanEntered:3,firstHunters1058:true,witnessCarrier:'Aldric'};
 }
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-supply-recovery-room-')),p=await port();
 const file=path.join(dir,room+'.json'),disk=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 const join=async(hero,token)=>{
  const socket=await client(p,room,hero);sockets.push(socket);
  const at=socket.send('JOIN',token?{rejoinToken3321:token}:{});
  await socket.wait(at,message=>message.type==='ROOM_STATE');
  return socket;
 };
 const explore=(socket,op,args)=>socket.rpc('EXPLORATION_COMMAND',op,args);
 let child;
 try{
  fs.writeFileSync(file,JSON.stringify({state:{game:initial,adventureStarted32723:true}}));
  child=await start(dir,p);
  const actor=await join('Rowan'),peer=await join('Aldric');
  const token=(await actor.wait(0,message=>message.type==='REJOIN_CREDENTIAL')).data.token;
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  assert.equal((await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-2})).type,'TURN_COMMAND_ACK');
  const draw=await explore(actor,'EXPLORE_DRAW',{origin:{x:0,y:0},validTileIds:[source.id]});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  assert.equal(draw.data.result.pending.tile.id,source.id);
  const placed=await explore(actor,'EXPLORE_PLACE',{tileId:source.id,x:1,y:0,edges:source.edges});
  assert.equal(placed.type,'EXPLORATION_COMMAND_ACK',placed.data.reason);
  const before=(await peer.canonical()).data.game;
  assert.equal(before.heroRuntimeStates.Rowan.actions,0);
  assert.equal(before.roomAuthority3300.turnHero,'Rowan');
  assert.equal(rules.revealChoiceSite(before,'Rowan')?.[0],tileKey);
  assert.equal(rules.revealChoiceSite(before,'Aldric'),undefined);
  assert.equal(disk().tiles[tileKey].revealingHero33627,'Rowan');
  assert.equal(disk().tiles[tileKey].revealResolved,false);
  assert.match((await actor.rpc('TURN_COMMAND','PASS')).data.reason,new RegExp(source.title));
  assert.match((await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1})).data.reason,/Reveal reward/);
  assert.match((await actor.rpc('HERO_COMMAND',null,{changes:[{hero:'Rowan',to:{x:1,y:0}}]})).data.reason,/Reveal reward/);
  const validate=optional?rules.optionalRecoveryChoice:rules.supplyRecoveryChoice;
  const choiceField=optional?'optionalRecoveryRevealChoice1061':'supplyRecoveryRevealChoice1061';
  const choice={tileKey,[choiceField]:source.choice};
  assert.equal((await explore(peer,'REVEAL_RESOLVE',choice)).type,'EXPLORATION_COMMAND_REJECTED');
  assert.match((await explore(actor,'REVEAL_RESOLVE',{tileKey,resourceChoice1058:'supply'})).data.reason,
   optional?/Choose whether to recover/:/Choose 1 Supply or recover/);
  assert.match((await explore(actor,'REVEAL_RESOLVE',{...choice,round:2})).data.reason,/current turn/);
  assert.deepEqual(validate(before,tileKey,'Rowan',source.choice),{choice:source.choice,label:source.title});
  assert.match(validate({...before,round:2},tileKey,'Rowan',source.choice).error,/current Round/);
  assert.equal(disk().heroRuntimeStates.Rowan.hp,5);
  const tokenProof={...choice,id:'ONE-PRINTED-REWARD'};
  fs.mkdirSync(file+'.tmp');
  try{assert.match((await explore(actor,'REVEAL_RESOLVE',tokenProof)).data.reason,/could not be saved/);}
  finally{fs.rmdirSync(file+'.tmp');}
  const rolledBack=(await peer.canonical()).data.game;
  assert.equal(rolledBack.tiles[tileKey].revealResolved,false);
  assert.equal(rolledBack.heroRuntimeStates.Rowan.hp,5);
  assert.equal(resources.balances(rolledBack).supply,resources.balances(before).supply);
  for(const socket of sockets)socket.close();
  await stop(child);child=await start(dir,p);
  const restored=await join('Rowan',token);
  assert.equal((await restored.canonical()).data.game.roomAuthority3300.turnHero,'Rowan');
  const answer=await explore(restored,'REVEAL_RESOLVE',tokenProof);
  assert.equal(answer.type,'EXPLORATION_COMMAND_ACK',answer.data.reason);
  const receiptField=optional?'optionalRecoveryReveal1061':'supplyRecoveryReveal1061';
  assert.deepEqual(answer.data.result[receiptField],{choice:source.choice,label:source.title,
   ...(source.choice==='recover'?{recovered:1}:{})});
  assert.equal((await explore(restored,'REVEAL_RESOLVE',tokenProof)).data.duplicate,true);
  const after=(await restored.canonical()).data.game;
  assert.deepEqual(after.tiles[tileKey].firstReveal33627,{location:source.id,hero:'Rowan',round:1});
  assert.deepEqual(disk().tiles[tileKey],after.tiles[tileKey]);
  assert.equal(after.heroRuntimeStates.Rowan.hp,5+Number(source.choice==='recover'));
  assert.equal(after.heroRuntimeStates.Rowan.x,0);
  assert.equal(after.hp,before.hp);
  assert.equal(resources.balances(after).supply,resources.balances(before).supply+Number(source.choice==='supply'));
  assert.equal(disk().heroRuntimeStates.Rowan.hp,after.heroRuntimeStates.Rowan.hp);
  assert.equal(resources.balances(disk()).supply,resources.balances(after).supply);
 }finally{for(const socket of sockets)socket.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

test('each authored Prepared Refuge and Living Shelter option is owned by the revealing Hero',()=>{
 const rules=require('../public/location-quest-rules-33627.js');
 const authored={
  'Prepared Refuge':['L104','L128','L143','L164','L200','L224'],
  'Living Shelter':['L126','L138','L150'],
 };
 for(const [label,ids] of Object.entries(authored))for(const id of ids){
  const tile={id,revealed:true,revealResolved:false,revealingHero33627:'Rowan',revealedRound33627:3};
  const state={round:3,phase:'Hero Phase',tiles:{'1,0':tile}};
  assert.equal(rules.revealChoiceTitle(id),label);
  assert.deepEqual(rules.revealChoiceSite(state,'Rowan'),['1,0',tile]);
  for(const choice of ['recover','skip'])assert.deepEqual(rules.optionalRecoveryChoice(state,'1,0','Rowan',choice),{choice,label});
  assert.match(rules.optionalRecoveryChoice(state,'1,0','Rowan','supply').error,/Choose whether/);
  assert.match(rules.optionalRecoveryChoice(state,'1,0','Aldric','recover').error,/revealing Hero/);
 }
 assert.equal(rules.optionalRecoveryRevealTitle('L003'),null);
});

test('EQ108 EN056 room settles Phoenix Heart, then the off-turn actual wearer Vanish, through save rollback and rejoin',{timeout:20000},async()=>{
 const locations=authoredCampaignLocations('campaign34-3340.js','C34_LOCATIONS');
 const location=(id,visited)=>({...locations[id],enemies:[],revealed:true,revealResolved:true,visited});
 const g=game(false),heart={id:'LT157',key:'loot:LT157',kind:'loot',qty:1};
 Object.assign(g,{activeHero:'Aldric',hp:1,hero:{x:2,y:0},tiles:{'2,0':location('L106',true),'3,0':location('L107',false)},
  pool:[],inventory:{Aldric:[],Rowan:[heart]},lootDeck:['LT031','LT034']});
 Object.assign(g.heroRuntimeStates.Rowan,{x:2,y:0});
 Object.assign(g.campaign,{currentQuest:'Q029',activeEvent:'WE010',questStatus:{Q029:'Available'}});
 g.equipped.Rowan.Accessory=['EQ108'];
 g.equippedInstances1061={Rowan:{'Accessory:0':{
  id:'EQ108',kind:'equipment',key:'equipment:EQ108',qty:1,instanceId:'room-magma-cloak',
 }}};
 const vent=require('../public/encounter-deck-rules-33624.js').catalog(g).find(row=>row.id==='EN056');
 g.encDeck=[{...vent,uid:'room-magma-vent',fixedSeverity:7}];
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-magma-cloak-room-')),listen=await port(),room='MAGMA-VENT-VANISH',sockets=[];
 const file=path.join(dir,room+'.json'),read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 const join=async(hero,token)=>{
  const socket=await client(listen,room,hero);sockets.push(socket);
  const at=socket.send('JOIN',token?{rejoinToken3321:token}:{});
  await socket.wait(at,m=>m.type==='ROOM_STATE');
  return {socket,token:(await socket.wait(at,m=>m.type==='REJOIN_CREDENTIAL')).data.token};
 };
 let server;
 try{
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  server=await start(dir,listen);
  const target=await join('Aldric'),wearer=await join('Rowan'),actor=target.socket,peer=wearer.socket;
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const draw=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Travel',origin:{x:2,y:0}});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  const pending=draw.data.result.pending,serial=pending.encounterSerial33621;
  assert.equal(pending.card.uid,'room-magma-vent');
  const resolve=(socket,id,choices={})=>socket.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',
   {id,encounterSerial33621:serial,encounterChoices1070:choices});
  const choose=(socket,id,choice)=>socket.rpc('EXPLORATION_COMMAND','HAZARD_OWNER_CHOICE_1070',
   {id,encounterActor:'Aldric',encounterSerial33621:serial,choice});
  const opening=read();
  assert.equal((await choose(peer,'move-before-prevention','3,0')).type,'EXPLORATION_COMMAND_REJECTED');
  assert.match((await resolve(actor,'before-magma-prevention')).data.reason,/Wait for Rowan’s Phoenix Heart choice/);
  assert.deepEqual(read(),opening);
  assert.equal((await choose(peer,'rowan-saves-aldric','use-phoenix-heart:Aldric')).type,'EXPLORATION_COMMAND_ACK');
  const protectedChoice=read();
  assert.equal(protectedChoice.game.hp,1);
  assert.equal(protectedChoice.game.heroRuntimeStates.Rowan.hp,9);
  assert.deepEqual(protectedChoice.game.lootDeck,['LT031','LT034']);
  assert.equal((await choose(actor,'wrong-wearer','3,0')).type,'EXPLORATION_COMMAND_REJECTED');
  assert.equal((await choose(peer,'invalid-destination','0,0')).type,'EXPLORATION_COMMAND_REJECTED');
  assert.match((await resolve(actor,'forged-actor-settlement',{'magma-vanish-Rowan':'3,0'})).data.reason,/Only the Hero wearing/);
  assert.match((await resolve(actor,'pending-vanish')).data.reason,/Wait for Rowan’s Cloak of Vanishing choice/);
  assert.deepEqual(read(),protectedChoice);
  fs.mkdirSync(file+'.tmp');
  try{
   assert.match((await choose(peer,'rowan-vanish','3,0')).data.reason,/choice could not be saved/);
   assert.deepEqual(read(),protectedChoice);
  }finally{fs.rmdirSync(file+'.tmp');}
  assert.equal((await choose(peer,'rowan-vanish','3,0')).type,'EXPLORATION_COMMAND_ACK');
  assert.equal((await choose(peer,'rowan-vanish','3,0')).data.duplicate,true);
  const pendingWearer=read();
  assert.equal(pendingWearer.explorationAuthority3305.pendingByHero.Aldric.magmaVanishChoices1061.Rowan.copy,'room-magma-cloak');
  assert.deepEqual(pendingWearer.game.heroRuntimeStates.Rowan,protectedChoice.game.heroRuntimeStates.Rowan);
  assert.equal(pendingWearer.game.cloakVanish1061,undefined);
  assert.equal(pendingWearer.game.campaign.phoenixHeartSpent33612,undefined);
  for(const socket of sockets)socket.close();
  await stop(server);server=await start(dir,listen);
  const resumed=(await join('Aldric',target.token)).socket,observer=(await join('Rowan',wearer.token)).socket;
  const resumedState=(await observer.canonical()).data;
  assert.equal(resumedState.explorationAuthority3305.pendingByHero.Aldric.magmaVanishChoices1061.Rowan.choice,'3,0');
  assert.equal((await choose(observer,'change-rejoined-choice','stay')).type,'EXPLORATION_COMMAND_REJECTED');
  const beforeSettlement=read();
  fs.mkdirSync(file+'.tmp');
  try{
   assert.match((await resolve(resumed,'settle-magma-vanish')).data.reason,/Magma Vent could not be saved/);
   assert.deepEqual(read(),beforeSettlement);
   assert.equal((await observer.canonical()).data.game.cloakVanish1061,undefined);
  }finally{fs.rmdirSync(file+'.tmp');}
  const settled=await resolve(resumed,'settle-magma-vanish');
  assert.equal(settled.type,'EXPLORATION_COMMAND_ACK',settled.data.reason);
  assert.deepEqual(settled.data.result.magmaVanishMoves1061,[{hero:'Rowan',fromKey:'2,0',toKey:'3,0'}]);
  assert.equal((await resolve(resumed,'settle-magma-vanish')).data.duplicate,true);
  const saved=read().game;
  const statuses=require('../public/status-rules-33627.js');
  assert.equal(saved.hp,statuses.maxHp(saved,'Aldric'));
  assert.equal(saved.campaign.magmaVentPhoenixHeart1061.target,'Aldric');
  assert.equal(saved.campaign.phoenixHeartSpent33612,true);
  assert.equal(saved.heroRuntimeStates.Rowan.hp,7);
  assert.equal(saved.heroRuntimeStates.Rowan.x,3);
  assert.ok(statuses.has(saved.heroRuntimeStates.Rowan,'Hidden'));
  assert.equal(saved.cloakVanish1061.uses.Rowan.length,1);
  assert.equal(saved.healingEntries33627.Rowan.firstVisit1063,true);
  assert.equal(saved.tiles['2,0'].enemies.filter(enemy=>enemy.workbookId==='E061').length,1);
  assert.equal(saved.tiles['3,0'].enemies.length,0);
  assert.deepEqual(saved.lootDeck,['LT031']);
  assert.equal(saved.inventory.Aldric.find(row=>row.id==='LT034').qty,1);
  assert.deepEqual(saved.encDiscard.map(row=>row.uid),['room-magma-vent']);
  assert.deepEqual((await observer.canonical()).data.game.cloakVanish1061,saved.cloakVanish1061);
  const entry=await observer.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'First Visit',origin:{x:3,y:0,firstVisitTileKey:'3,0'}});
  assert.equal(entry.type,'EXPLORATION_COMMAND_ACK',entry.data.reason);
  assert.equal(entry.data.result.pending.firstVisitTileKey,'3,0');
  assert.equal(read().game.healingEntries33627?.Rowan,undefined);
 }finally{for(const socket of sockets)socket.close();await stop(server);fs.rmSync(dir,{recursive:true,force:true});}
});

test('EN056 room draws only at actual revealed Forge, Magma, and Cavern tiles, including its unavoidable tier',{timeout:20000},async t=>{
 const locations=authoredCampaignLocations('campaign34-3340.js','C34_LOCATIONS');
 const specs=[['L107',1],['L114',5],['L106',7],['L104',3]];
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-magma-sites-')),listen=await port(),sockets=[];
 let server;
 try{
  for(const [site,severity] of specs){
   const g=game(false);
   Object.assign(g,{activeHero:'Aldric',hp:9,hero:{x:0,y:0},tiles:{
    '0,0':{...locations[site],enemies:[],revealed:true,revealResolved:true,visited:true},
   },pool:[],lootDeck:['LT031','LT034']});
   Object.assign(g.heroRuntimeStates.Rowan,{x:0,y:0,conditions:['Protected']});
   Object.assign(g.campaign,{currentQuest:'Q029',activeEvent:'WE010',questStatus:{Q029:'Available'}});
   const vent=require('../public/encounter-deck-rules-33624.js').catalog(g).find(row=>row.id==='EN056');
   g.encDeck=[{...vent,uid:'physical-'+site,fixedSeverity:severity}];
   fs.writeFileSync(path.join(dir,site+'.json'),JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  }
  server=await start(dir,listen);
  for(const [site,severity] of specs)await t.test(locations[site].name,async()=>{
   const actor=await client(listen,site,'Aldric');sockets.push(actor);
   await actor.wait(actor.send('JOIN',{}),packet=>packet.type==='ROOM_STATE');
   assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
   const before=(await actor.canonical()).data.game;
   const draw=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Travel',origin:{x:0,y:0}});
   if(site==='L104'){
    assert.equal(draw.type,'EXPLORATION_COMMAND_REJECTED');
    assert.match(draw.data.reason,/No eligible Travel Encounter/);
    assert.deepEqual((await actor.canonical()).data.game.encDeck,before.encDeck);
    return;
   }
   assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
   assert.equal(draw.data.result.pending.card.uid,'physical-'+site);
   const settled=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{
    encounterSerial33621:draw.data.result.pending.encounterSerial33621,
   });
   assert.equal(settled.type,'EXPLORATION_COMMAND_ACK',settled.data.reason);
   const result=(await actor.canonical()).data.game;
   assert.equal(result.hp,before.hp-(site==='L107'?0:severity===7?2:1));
   assert.equal(result.heroRuntimeStates.Rowan.hp,before.heroRuntimeStates.Rowan.hp-Number(severity>=5));
   assert.equal(result.tiles['0,0'].enemies.filter(enemy=>enemy.workbookId==='E061').length,Number(severity>=5));
   assert.deepEqual(result.lootDeck,['LT031']);
   assert.equal(result.inventory.Aldric.find(row=>row.id==='LT034').qty,1);
   assert.deepEqual(result.encDiscard.map(row=>row.uid),['physical-'+site]);
  });
 }finally{for(const socket of sockets)socket.close();await stop(server);fs.rmSync(dir,{recursive:true,force:true});}
});

for(const regulator of [false,true])test(`WE011 room commits ${regulator?'Heartstone Regulator at the':'one'} paid Forge entry and preserves one Magma Vent First Visit`,{timeout:20000},async()=>{
 const locations=authoredCampaignLocations('campaign34-3340.js','C34_LOCATIONS');
 const location=(id,visited)=>({...locations[id],enemies:[],revealed:true,revealResolved:true,visited});
 const initial=game(false),heatDamage=regulator?0:1,pressure=regulator?6:5,quest=regulator?'Q033':'Q031';
 Object.assign(initial,{activeHero:'Aldric',hp:8,hero:{x:0,y:0},
  tiles:{'0,0':location(regulator?'L110':'L109',true),'0,-1':location(regulator?'L111':'L110',false)},
  pool:[],lootDeck:['LT031','LT034']});
 Object.assign(initial.heroRuntimeStates.Rowan,{x:0,y:0});
 Object.assign(initial.campaign,{currentQuest:quest,activeEvent:'WE011',c3Instability:pressure,questStatus:{[quest]:'Active'}});
 if(regulator){
  initial.campaign.questStatus.Q032='Completed';
  initial.partyQuestItems=[{id:'LT170',qty:1}];
 }
 const vent=require('../public/encounter-deck-rules-33624.js').catalog(initial).find(row=>row.id==='EN056');
 initial.encDeck=[{...vent,uid:'forge-heat-magma-visit',fixedSeverity:3}];
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-forge-heat-room-')),listen=await port(),room='FURNACE-ENTRY',sockets=[];
 const file=path.join(dir,room+'.json'),read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 const join=async(hero,token)=>{
  const socket=await client(listen,room,hero);sockets.push(socket);
  const at=socket.send('JOIN',token?{rejoinToken3321:token}:{});
  await socket.wait(at,m=>m.type==='ROOM_STATE');
  return {socket,token:(await socket.wait(at,m=>m.type==='REJOIN_CREDENTIAL')).data.token};
 };
 const sourceHash1074=require('../public/enemy-catalog-v1074.js').source.sha256;
 const move=(socket,hero,damage,id)=>socket.rpc('HERO_COMMAND','',{id,sourceHash1074,
  changes:[{hero,to:{x:0,y:-1},hpDelta:-damage}],
  enemyMoves1074:[{hero,fromKey:'0,0',toKey:'0,-1',forced:false,ordinaryPaid1061:true,surcharge:0,entryHpDelta:-damage}],
 });
 let server;
 try{
  fs.writeFileSync(file,JSON.stringify({state:{game:initial,adventureStarted32723:true}}));
  server=await start(dir,listen);
  const first=await join('Aldric'),second=await join('Rowan'),actor=first.socket,peer=second.socket;
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  assert.equal((await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1})).type,'TURN_COMMAND_ACK');
  const opening=read();
  assert.equal(opening.game.enemyRules1074?.receipts.forgeHeat1061,undefined);
  const wronglyUndamaged=await move(actor,'Aldric',1-heatDamage,'forged-heat-receipt');
  assert.equal(wronglyUndamaged.type,'HERO_COMMAND_REJECTED');
  assert.match(wronglyUndamaged.data.reason,/Enemy entry damage changed/);
  assert.deepEqual(read(),opening);
  fs.mkdirSync(file+'.tmp');
  try{
   const refused=await move(actor,'Aldric',heatDamage,'paid-forge-entry');
   assert.equal(refused.type,'HERO_COMMAND_REJECTED');
   assert.match(refused.data.reason,/could not be saved/);
   assert.deepEqual(read(),opening);
   assert.equal((await peer.canonical()).data.game.hp,8);
  }finally{fs.rmdirSync(file+'.tmp');}
  const entered=await move(actor,'Aldric',heatDamage,'paid-forge-entry');
  assert.equal(entered.type,'HERO_COMMAND_ACK',entered.data.reason);
  assert.equal((await move(actor,'Aldric',heatDamage,'paid-forge-entry')).data.duplicate,true);
  const afterEntry=read().game,receipt=afterEntry.enemyRules1074.receipts.forgeHeat1061;
  assert.deepEqual(receipt,{round:1,hero:'Aldric',fromKey:'0,0',to:'0,-1',pressure,unavoidable:regulator,damage:heatDamage});
  assert.equal(afterEntry.hp,8-heatDamage);
  const prevention=regulator?{round:1,hero:'Aldric',to:'0,-1',item:'LT170',prevented:1}:undefined;
  assert.deepEqual(afterEntry.enemyRules1074.receipts.forgeHeatRegulator1061,prevention);
  assert.deepEqual(afterEntry.partyQuestItems,initial.partyQuestItems);
  assert.equal(afterEntry.actions,2);
  for(const socket of sockets)socket.close();
  await stop(server);server=await start(dir,listen);
  const resumed=(await join('Aldric',first.token)).socket,observer=(await join('Rowan',second.token)).socket;
  const restored=(await observer.canonical()).data.game;
  assert.deepEqual(restored.enemyRules1074.receipts.forgeHeat1061,receipt);
  assert.deepEqual(restored.enemyRules1074.receipts.forgeHeatRegulator1061,prevention);
  const draw=await resumed.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'First Visit',origin:{x:0,y:-1,firstVisitTileKey:'0,-1'}});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  assert.equal(draw.data.result.pending.card.uid,'forge-heat-magma-visit');
  const settle={id:'settle-magma-after-heat',encounterSerial33621:draw.data.result.pending.encounterSerial33621};
  const ended=await resumed.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',settle);
  assert.equal(ended.type,'EXPLORATION_COMMAND_ACK',ended.data.reason);
  assert.equal((await resumed.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',settle)).data.duplicate,true);
  const afterVent=read().game;
  assert.equal(afterVent.hp,7-heatDamage);
  assert.equal(afterVent.heroRuntimeStates.Rowan.hp,9);
  assert.equal(afterVent.actions,2);
  assert.deepEqual(afterVent.enemyRules1074.receipts.forgeHeat1061,receipt);
  assert.equal(afterVent.inventory.Aldric.find(row=>row.id==='LT034').qty,1);
  assert.deepEqual(afterVent.encDiscard.map(row=>row.uid),['forge-heat-magma-visit']);
  assert.equal((await resumed.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
  assert.equal((await observer.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  assert.equal((await observer.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1})).type,'TURN_COMMAND_ACK');
  const later=await move(observer,'Rowan',0,'emplaced-second-hero');
  assert.equal(later.type,'HERO_COMMAND_ACK',later.data.reason);
  const sameRound=read().game;
  assert.equal(sameRound.heroRuntimeStates.Rowan.hp,9);
  assert.deepEqual(sameRound.enemyRules1074.receipts.forgeHeat1061,receipt);
  assert.deepEqual(sameRound.enemyRules1074.receipts.forgeHeatRegulator1061,prevention);
  assert.deepEqual(sameRound.partyQuestItems,initial.partyQuestItems);
 }finally{for(const socket of sockets)socket.close();await stop(server);fs.rmSync(dir,{recursive:true,force:true});}
});

test('L107 room pays exact entry, saves each Forge-Rite use, and offers Phoenix Heart and Vanish only on the later actual hit',{timeout:22000},async()=>{
 const locations=authoredCampaignLocations('campaign34-3340.js','C34_LOCATIONS');
 const location=(id,visited)=>({...locations[id],enemies:[],revealed:true,revealResolved:true,visited});
 const initial=game(false),heart={id:'LT157',key:'loot:LT157',kind:'loot',qty:1};
 Object.assign(initial,{activeHero:'Aldric',hp:1,hero:{x:0,y:0},
  tiles:{'0,0':location('L106',true),'1,0':location('L107',false)},pool:[],inventory:{Aldric:[],Rowan:[heart]},lootDeck:['LT031','LT034']});
 Object.assign(initial.heroRuntimeStates.Rowan,{x:1,y:0});
 Object.assign(initial.campaign,{currentQuest:'Q029',activeEvent:'WE010',questStatus:{Q029:'Active'}});
 initial.equipped.Rowan.Accessory=['EQ108'];
 initial.equippedInstances1061={Rowan:{'Accessory:0':{
  id:'EQ108',kind:'equipment',key:'equipment:EQ108',qty:1,instanceId:'l107-worn-cloak',
 }}};
 const vent=require('../public/encounter-deck-rules-33624.js').catalog(initial).find(row=>row.id==='EN056');
 initial.encDeck=[{...vent,uid:'l107-physical-magma',fixedSeverity:3}];
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-forge-rite-room-')),listen=await port(),room='FORGE-RITE-L107',sockets=[];
 const file=path.join(dir,room+'.json'),read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 const join=async(hero,token)=>{
  const socket=await client(listen,room,hero);sockets.push(socket);
  const at=socket.send('JOIN',token?{rejoinToken3321:token}:{});
  await socket.wait(at,m=>m.type==='ROOM_STATE');
  return {socket,token:(await socket.wait(at,m=>m.type==='REJOIN_CREDENTIAL')).data.token};
 };
 const choose=(socket,id,serial,choice)=>socket.rpc('EXPLORATION_COMMAND','HAZARD_OWNER_CHOICE_1070',{
  id,encounterActor:'Aldric',encounterSerial33621:serial,choice,
 });
 const resolve=(socket,id,serial)=>socket.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{id,encounterSerial33621:serial});
 let server;
 try{
  fs.writeFileSync(file,JSON.stringify({state:{game:initial,adventureStarted32723:true}}));
  server=await start(dir,listen);
  const first=await join('Aldric'),second=await join('Rowan'),actor=first.socket,peer=second.socket;
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  assert.equal((await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1})).type,'TURN_COMMAND_ACK');
  const move=await actor.rpc('HERO_COMMAND',null,{changes:[{hero:'Aldric',to:{x:1,y:0}}]});
  assert.equal(move.type,'HERO_COMMAND_ACK',move.data.reason);
  assert.equal(read().game.actions,2);
  const draw=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'First Visit',origin:{x:1,y:0,firstVisitTileKey:'1,0'}});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  const opening=draw.data.result.pending,serial=opening.encounterSerial33621,reserved=read();
  assert.equal(opening.card.uid,'l107-physical-magma');
  assert.equal((await choose(peer,'unneeded-heart',serial,'use-phoenix-heart:Aldric')).type,'EXPLORATION_COMMAND_REJECTED');
  assert.equal((await choose(peer,'unneeded-vanish',serial,'stay')).type,'EXPLORATION_COMMAND_REJECTED');
  assert.deepEqual(read(),reserved);
  fs.mkdirSync(file+'.tmp');
  try{
   assert.match((await resolve(actor,'settle-first-rite',serial)).data.reason,/Magma Vent could not be saved/);
   assert.deepEqual(read(),reserved);
   assert.equal((await peer.canonical()).data.game.enemyRules1074?.receipts.ancestralForgeRite1061,undefined);
  }finally{fs.rmdirSync(file+'.tmp');}
  const completed=await resolve(actor,'settle-first-rite',serial);
  assert.equal(completed.type,'EXPLORATION_COMMAND_ACK',completed.data.reason);
  assert.equal((await resolve(actor,'settle-first-rite',serial)).data.duplicate,true);
  const firstSaved=read().game,receipt=firstSaved.enemyRules1074.receipts.ancestralForgeRite1061;
  assert.deepEqual(receipt,{round:1,byHero:{
   Aldric:{tileKey:'1,0',type:'heat',prevented:1},Rowan:{tileKey:'1,0',type:'heat',prevented:1},
  }});
  assert.equal(firstSaved.hp,1);
  assert.equal(firstSaved.heroRuntimeStates.Rowan.hp,9);
  assert.deepEqual(firstSaved.inventory.Rowan,[heart]);
  assert.equal(firstSaved.campaign.phoenixHeartSpent33612,undefined);
  assert.equal(firstSaved.cloakVanish1061,undefined);
  assert.equal(firstSaved.inventory.Aldric.find(row=>row.id==='LT034').qty,1);
  assert.deepEqual(firstSaved.encDiscard.map(row=>row.uid),['l107-physical-magma']);
  const decline=await actor.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',{feature:'L107',action:'decline'});
  assert.equal(decline.type,'MECHANICS_COMMAND_ACK',decline.data.reason);
  for(const socket of sockets)socket.close();
  await stop(server);server=await start(dir,listen);
  const resumed=(await join('Aldric',first.token)).socket,watcher=(await join('Rowan',second.token)).socket;
  const loaded=(await watcher.canonical()).data.game;
  assert.deepEqual(loaded.enemyRules1074.receipts.ancestralForgeRite1061,receipt);
  const next=await resumed.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Travel',origin:{x:1,y:0}});
  assert.equal(next.type,'EXPLORATION_COMMAND_ACK',next.data.reason);
  assert.equal(next.data.result.pending.card.uid,'l107-physical-magma');
  const later=next.data.result.pending.encounterSerial33621;
  assert.match((await resolve(resumed,'second-rite-needs-heart',later)).data.reason,/Wait for Rowan’s Phoenix Heart choice/);
  assert.equal((await choose(watcher,'real-heart',later,'use-phoenix-heart:Aldric')).type,'EXPLORATION_COMMAND_ACK');
  assert.match((await resolve(resumed,'second-rite-needs-vanish',later)).data.reason,/Wait for Rowan’s Cloak of Vanishing choice/);
  assert.equal((await choose(resumed,'wrong-rite-wearer',later,'stay')).type,'EXPLORATION_COMMAND_REJECTED');
  assert.equal((await choose(watcher,'real-rite-vanish',later,'stay')).type,'EXPLORATION_COMMAND_ACK');
  const ended=await resolve(resumed,'settle-later-magma',later);
  assert.equal(ended.type,'EXPLORATION_COMMAND_ACK',ended.data.reason);
  const after=read().game,statuses=require('../public/status-rules-33627.js');
  assert.equal(after.hp,statuses.maxHp(after,'Aldric'));
  assert.equal(after.heroRuntimeStates.Rowan.hp,8);
  assert.ok(statuses.has(after.heroRuntimeStates.Rowan,'Hidden'));
  assert.equal(after.cloakVanish1061.uses.Rowan.length,1);
  assert.equal(after.campaign.phoenixHeartSpent33612,true);
  assert.deepEqual(after.enemyRules1074.receipts.ancestralForgeRite1061,receipt);
  assert.equal(after.inventory.Aldric.find(row=>row.id==='LT034').qty,1);
  assert.deepEqual(after.encDiscard.map(row=>row.uid),['l107-physical-magma']);
 }finally{for(const socket of sockets)socket.close();await stop(server);fs.rmSync(dir,{recursive:true,force:true});}
});

test('EQ108 blocked Poisoned hosted Claim records real loss and recovery in an actual Encounter with rollback and rejoin',{timeout:18000},async()=>{
 const initial=game(false),victim='Rowan',actorName='Aldric';
 const openingCards=[{id:'H005-001',name:"Hunter's Shot",uid:'poison-opening-hunter'},{id:'H005-002',name:'Quick Shot',uid:'poison-opening-shot'}];
 Object.assign(initial,{activeHero:actorName,hero:{x:0,y:0},
  tiles:{'0,0':{id:'L001',name:'Forest Path',terrain:'Forest',traits:['Outdoor','Forest'],visited:true,revealed:true,enemies:[],edges:{E:1}},
   '1,0':{id:'L003',name:'Woodland Clearing',terrain:'Forest',revealed:true,visited:true,enemies:[],edges:{W:1}}}});
 Object.assign(initial.heroRuntimeStates[victim],{x:0,y:0,hp:7,conditions:['Poisoned','Regenerating','Rooted'],deck:openingCards});
 initial.equipped[victim].Accessory=['EQ108'];
 initial.equippedInstances1061={[victim]:{'Accessory:0':{
  id:'EQ108',kind:'equipment',key:'equipment:EQ108',qty:1,instanceId:'poison-activation-cloak',
 }}};
 delete initial.activeEncounter320;
 const hunt=require('../public/encounter-deck-rules-33624.js').catalog(initial).find(card=>card.id==='EN005');
 initial.encDeck=[{...hunt,uid:'poison-live-hunt',fixedSeverity:3}];
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-poison-vanish-room-')),listen=await port(),room='POISONED-VANISH',sockets=[];
 const file=path.join(dir,room+'.json'),read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 const join=async(hero,token)=>{
  const socket=await client(listen,room,hero);sockets.push(socket);
  const at=socket.send('JOIN',token?{rejoinToken3321:token}:{});
  await socket.wait(at,m=>m.type==='ROOM_STATE');
  return {socket,token:(await socket.wait(at,m=>m.type==='REJOIN_CREDENTIAL')).data.token};
 };
 let server;
 try{
  fs.writeFileSync(file,JSON.stringify({state:{game:initial,adventureStarted32723:true}}));
  server=await start(dir,listen);
  const first=await join(actorName),second=await join(victim),leader=first.socket,wearer=second.socket;
  assert.equal((await leader.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const draw=await leader.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Travel',origin:{x:0,y:0}});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  assert.equal(draw.data.result.pending.card.uid,'poison-live-hunt');
  const started=await leader.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621:draw.data.result.pending.encounterSerial33621});
  assert.equal(started.type,'EXPLORATION_COMMAND_ACK',started.data.reason);
  assert.equal((await leader.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
  const opening=read(),encounter=opening.game.activeEncounter320;
  assert.equal(encounter.id,'EN005');
  assert.ok(opening.game.tiles['0,0'].enemies.some(enemy=>enemy.hp>0&&enemy.encounterToken===encounter.token));
  assert.equal(opening.game.heroRuntimeStates[victim].hp,7);
  assert.equal(opening.game.cloakVanish1061,undefined);
  const claim=()=>wearer.rpc('TURN_COMMAND','CLAIM_TURN',{id:'poison-vanish-turn'});
  fs.mkdirSync(file+'.tmp');
  try{
   const failed=await claim();
   assert.equal(failed.type,'TURN_COMMAND_REJECTED');
   assert.match(failed.data.reason,/Poisoned Vanish could not be saved/);
   assert.deepEqual(read(),opening);
   assert.equal((await wearer.canonical()).data.game.cloakVanish1061,undefined);
  }finally{fs.rmdirSync(file+'.tmp');}
  const granted=await claim();
  assert.equal(granted.type,'TURN_COMMAND_ACK',granted.data.reason);
  assert.equal((await claim()).data.duplicate,true);
  const after=read().game,unit=after.heroRuntimeStates[victim],cloak=require('../public/cloak-vanish-1061.js');
  assert.equal(unit.hp,7);
  assert.equal(unit.actions,3);
  assert.ok(unit.conditions.includes('Hidden'));
  assert.ok(unit.conditions.includes('Poisoned'));
  assert.ok(unit.conditions.includes('Rooted'));
  assert.deepEqual([unit.x,unit.y],[0,0]);
  assert.deepEqual(unit.hand.map(card=>card.uid),openingCards.map(card=>card.uid));
  const attacker=after.tiles['0,0'].enemies.find(enemy=>enemy.hp>0&&enemy.encounterToken===encounter.token);
  assert.deepEqual(after.cloakVanish1061.uses[victim],[cloak.encounter(after,attacker)]);
  for(const socket of sockets)socket.close();
  await stop(server);server=await start(dir,listen);
  const restored=(await join(victim,second.token)).socket;
  const loaded=(await restored.canonical()).data.game;
  assert.deepEqual(loaded.cloakVanish1061,after.cloakVanish1061);
  assert.equal(loaded.heroRuntimeStates[victim].hp,7);
  assert.deepEqual(loaded.heroRuntimeStates[victim].hand,unit.hand);
  const continued=await restored.rpc('TURN_COMMAND','CLAIM_TURN',{id:'claim-after-poison-rejoin'});
  assert.equal(continued.type,'TURN_COMMAND_ACK',continued.data.reason);
  assert.deepEqual(read().game.cloakVanish1061,after.cloakVanish1061);
  assert.deepEqual(read().game.heroRuntimeStates[victim].hand,unit.hand);
 }finally{for(const socket of sockets)socket.close();await stop(server);fs.rmSync(dir,{recursive:true,force:true});}
});

for(const craftReplica of [false,true])test(craftReplica?
 'CR166 room earns all three physical ingredients and saves the paid party Replica at Ironhaven':
 'LT073 Q004 Signal Flags room binds the printed Captain and settles one physical Loot with rollback and replay', {timeout:35000}, async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-signal-captain-')),p=await port(),room='LT073-SIGNAL-CAPTAIN',clients=[];
 const file=path.join(dir,room+'.json');
 const world=require('../public/enemy-world-v1074.js');
 const item=id=>({key:`loot:${id}`,kind:'loot',id,qty:1});
 let proc;
 try{
  const initial=game(false);
  Object.assign(initial.campaign,{currentQuest:'Q004',questStatus:{Q004:'Available'}});
  delete initial.campaign.q003;
  initial.hero={x:0,y:0};Object.assign(initial.heroRuntimeStates.Rowan,{x:0,y:0,actions:4});
  initial.tiles={'0,0':{id:'L006',name:'Goblin Lookout',terrain:'Forest',traits:['Outdoor','Goblin Structure'],
   edges:{},enemies:[],visited:true,revealResolved:true,searchCount:0,searchLimit:1}};
  initial.pool=[];
  initial.searchDeck=[{id:'SD069',name:'Goblin Signal Flags',elig:['Goblin Structure','Fortress'],
   text:'Draw 1 Travel Encounter at +1 Severity. After resolving it, draw 1 Loot card.'}];
  initial.encDeck=[{id:'EN001',name:'Goblin Roadblock',type:'Combat',a:'1 E001',b:'2 E001',c:'2 E001 + 1 E003',
   d:'1 E006 + 2 E001',reward:'15 Gold; +5 Gold per Elite defeated',fixedSeverity:7}];
  const stock=[{id:'LT073',qty:2},{id:'LT073',qty:1,sealed:true},'LT078',
   ...(craftReplica?['LT032','LT032','LT069','LT069']:[])];
  initial.lootDeck=stock;
  if(craftReplica)initial.gold=30;
  fs.writeFileSync(file,JSON.stringify({state:{game:initial,adventureStarted32723:true}}));
  proc=await start(dir,p);
  let [actor,peer]=await Promise.all([client(p,room,'Rowan'),client(p,room,'Aldric')]);
  clients.push(actor,peer);
  for(const player of clients)await player.wait(player.send('JOIN',{}),m=>m.type==='ROOM_STATE');
  const token=(await actor.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
  const peerToken=craftReplica?(await peer.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token:null;
  const read=async()=>(await peer.canonical()).data.game;
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const draw=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD069']});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  const searchToken=draw.data.exploration.pendingByHero.Rowan.goblinSignalSearchToken1061;
  const paid=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{goblinSignalSearchToken1061:searchToken});
  assert.equal(paid.type,'EXPLORATION_COMMAND_ACK',paid.data.reason);
  const pending=paid.data.exploration.pendingByHero.Rowan;
  assert.equal(pending.severity,7);
  assert.equal(pending.card.id,'EN001');
  const {encounterSerial33621}=pending;
  const spawnedEnemies=['E006','E001','E001'].map((id,n)=>({tileKey:'0,0',clientSpawnId:'roadblock-'+n,
   enemy:{workbookId:id,type:id,hp:1,name:world.C.get(id).name,encounterToken:'signal-roadblock'}}));
  const partial=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621,spawnedEnemies:spawnedEnemies.slice(0,1)});
  assert.match(partial.data.reason,/exact Goblin Roadblock roster/);
  const opened=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621,spawnedEnemies});
  assert.equal(opened.type,'EXPLORATION_COMMAND_ACK',opened.data.reason);
  const fighting=await read(),enemies=fighting.tiles['0,0'].enemies;
  assert.deepEqual(enemies.map(enemy=>[enemy.enemyId,enemy.hp]),[['E006',10],['E001',6],['E001',6]]);
  const battle=fighting.goblinSignalBattles1061[encounterSerial33621];
  assert.equal(battle.captainId,enemies[0].roomEnemyId3301);
  assert.deepEqual(fighting.lootDeck,stock);
  const bareRemove=await actor.rpc('COMBAT_COMMAND',null,{id:'forged-captain-remove',
   changes:[{enemyId:battle.captainId,remove:true}]});
  assert.match(bareRemove.data.reason,/current rules receipt/);

  let finalAttack;
  for(const [index,enemy] of enemies.entries()){
   const attacker=index===2?peer:actor,hero=index===2?'Aldric':'Rowan';
   if(index===2){
    const claim=await peer.rpc('TURN_COMMAND','CLAIM_TURN');
    assert.equal(claim.type,'TURN_COMMAND_ACK',claim.data.reason);
   }
   const pay=await attacker.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'basic-attack-payment',combatPending33621:true});
   assert.equal(pay.type,'TURN_COMMAND_ACK',pay.data.reason);
   const id='signal-attack-'+index,target=(await read()).tiles['0,0'].enemies.find(e=>e.roomEnemyId3301===enemy.roomEnemyId3301);
   const enemyId=target.roomEnemyId3301,damage=target.hp;
   const attack={id,sourceHash1074:world.C.source.sha256,changes:[{enemyId,hpDelta:-damage,remove:true}],
    enemyEvents1074:[{enemyId,incoming:damage,afterDamage:damage,beforeState:target.enemyState1074||{},
     attack:{attackerId:hero,attackerKind:'hero',isAttack:true,melee:true,ranged:false,eventId:id}}]};
   if(index===2){
    const beforeFailure=await read();
    fs.mkdirSync(file+'.tmp');
    try{assert.match((await attacker.rpc('COMBAT_COMMAND',null,attack)).data.reason,/Encounter combat could not be saved/);}
    finally{fs.rmdirSync(file+'.tmp');}
    const retry=await read();
    assert.deepEqual(retry.lootDeck,stock);
    assert.deepEqual(retry.inventory,beforeFailure.inventory);
    assert.deepEqual(retry.goblinSignalBattles1061,beforeFailure.goblinSignalBattles1061);
    assert.deepEqual(retry.tiles['0,0'].enemies,beforeFailure.tiles['0,0'].enemies);
    finalAttack=attack;
   }
   const hit=await attacker.rpc('COMBAT_COMMAND',null,attack);
   assert.equal(hit.type,'COMBAT_COMMAND_ACK',hit.data.reason);
   const state=await read();
   if(index<2){
    assert.equal(state.goblinSignalBattles1061[encounterSerial33621].captainDefeated,true);
    assert.deepEqual(state.lootDeck,stock);
    assert.deepEqual(state.inventory.Rowan,[]);
   }
  }
  assert.equal((await peer.rpc('COMBAT_COMMAND',null,finalAttack)).data.duplicate,true);
  const complete=await read();
  assert.deepEqual(complete.lootDeck,[{id:'LT073',qty:1},...stock.slice(1)]);
  assert.deepEqual(complete.inventory.Rowan,[{key:'loot:LT073',kind:'loot',id:'LT073',qty:1}]);
  assert.deepEqual(complete.inventory.Aldric,[]);
  assert.equal(complete.goblinSignalBattles1061,undefined);
  assert.equal(complete.campaign.goblinSignalMethods1061,true);
  assert.equal(complete.gold,initial.gold+20);
  assert.deepEqual(complete.encDiscard.map(card=>card.id),['EN001']);
  const closed=once(actor.ws,'close');actor.close();await closed;
  const restored=await client(p,room,'Rowan');clients.push(restored);
  await restored.wait(restored.send('JOIN',{rejoinToken3321:token}),m=>m.type==='ROOM_STATE');
  const rejoined=(await restored.canonical()).data.game;
  assert.deepEqual(rejoined.inventory,complete.inventory);
  assert.deepEqual(rejoined.lootDeck,complete.lootDeck);
  assert.deepEqual(JSON.parse(fs.readFileSync(file,'utf8')).state.game.inventory,complete.inventory);
  if(!craftReplica)return;

  actor=restored;
  const recipe=require('../public/downtime-rules-33622.js');
  const printed=recipe.recipe('CR166');
  const inputs=[['LT032',1],['LT073',1],['LT069',1]];
  const replica='CRAFT:CR166:Goblin Signal Replica';
  assert.deepEqual([printed.profession,printed.tier,printed.tool,printed.actions,printed.gold,printed.resultId,printed.unlock],
   ['Tinkering','III','Workbench',3,25,'Quest Item','Discover Goblin signal methods']);
  assert.deepEqual(printed.materials.map(({id,qty})=>[id,qty]),inputs);

  async function resumeCheckpoint({quest,event,tile,day,downtime=false}){
   const previous=await read();
   actor.close();peer.close();await stop(proc);
   const disk=JSON.parse(fs.readFileSync(file,'utf8')),state=disk.state,next=state.game,c=next.campaign;
   Object.assign(next,{activeHero:'Rowan',turnHero:'Rowan',round:1,phase:'Hero Phase',hero:{x:0,y:0},actions:3,
    passedHeroes32521:{},tiles:{'0,0':{...tile,enemies:[],revealed:true,visited:true,revealResolved:true,searchCount:0,searchLimit:1}}});
   Object.assign(next.heroRuntimeStates.Rowan,{x:0,y:0,actions:3});
   delete next.roomAuthority3300;
   delete state.roomAuthority3300;
   delete state.explorationAuthority3305;
   Object.assign(c,{currentQuest:quest,activeEvent:event,day,downtime,afterQuestExplore32920:{active:false}});
   c.questStatus[quest]=downtime?'Completed':'Available';
   if(downtime){
    const outcome={quest,event,day:day-1,outcome:'Completed'};
    Object.assign(c,{lastQuestOutcome:outcome,history:[...c.history,outcome],afterQuestExploreDismissed32920:{[quest]:true},
     serviceAccess:{L088:true},professionMastery3280:{Artificing:4}});
   }else next.searchDeck=[{id:'SD001',name:'Hidden Cache',elig:['Any'],text:'Draw 1 Loot card.',followUp:'Loot'}];
   fs.writeFileSync(file,JSON.stringify(disk));
   proc=await start(dir,p);
   [actor,peer]=await Promise.all([client(p,room,'Rowan'),client(p,room,'Aldric')]);
   clients.push(actor,peer);
   for(const [player,credential] of [[actor,token],[peer,peerToken]])
    await player.wait(player.send('JOIN',{rejoinToken3321:credential}),packet=>packet.type==='ROOM_STATE');
   const loaded=await read();
   for(const field of ['inventory','lootDeck','lootDiscard','gold','partyQuestItems'])assert.deepEqual(loaded[field],previous[field]);
   assert.equal(loaded.campaign.instanceId32537,complete.campaign.instanceId32537);
   assert.equal(loaded.campaign.goblinSignalMethods1061,true);
   return loaded;
  }

  for(const checkpoint of [
   {quest:'Q009',event:'WE003',day:5,itemId:'LT032',tile:{id:'L031',name:'Goblin Mines',type:'Mine',terrain:'Mine',traits:['Underground','Goblin Mine']}},
   {quest:'Q014',event:'WE005',day:10,itemId:'LT069',tile:{id:'L068',name:"Scholar's Row",type:'District',terrain:'Urban',traits:['Urban','Academic','Arcane']}},
  ]){
   const before=await resumeCheckpoint(checkpoint);
   const claim=await actor.rpc('TURN_COMMAND','CLAIM_TURN');
   assert.equal(claim.type,'TURN_COMMAND_ACK',claim.data.reason);
   const search=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD001']});
   assert.equal(search.type,'EXPLORATION_COMMAND_ACK',search.data.reason);
   assert.equal(search.data.turn.actions.Rowan,claim.data.turn.actions.Rowan-1);
   const hidden=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{canonicalHiddenCache1061:true});
   assert.equal(hidden.type,'EXPLORATION_COMMAND_ACK',hidden.data.reason);
   assert.equal(hidden.data.result.hiddenCacheReward.itemId,checkpoint.itemId);
   const after=await read();
   assert.deepEqual(after.inventory.Rowan,[...before.inventory.Rowan,item(checkpoint.itemId)]);
   assert.equal(after.lootDeck.filter(id=>id===checkpoint.itemId).length,1);
   assert.equal(after.gold,before.gold);
  }

  const workbench=await resumeCheckpoint({quest:'Q025',event:'WE009',day:16,downtime:true,
   tile:{id:'L088',name:'Ironhaven',type:'City',terrain:'Urban',traits:['City','Hub']}});
  t.diagnostic('The same campaign resumes at revealed, cleared Goblin Mines, Scholar’s Row and the Ironhaven Downtime; travel, intervening quests and mastery gains are staged. The three paid acquisitions and the craft settle on the host.');
  assert.equal(recipe.availableTool(workbench,'Rowan','Workbench')?.id,'L088');
  assert.deepEqual(workbench.inventory.Rowan,['LT073','LT032','LT069'].map(item));
  assert.deepEqual(workbench.partyQuestItems,[]);
  const downtimeToken=recipe.token(workbench);
  const startCraft=await actor.rpc('DOWNTIME_COMMAND','ACTIVITY',{id:'cr166-choose-craft',type:'Craft',token:downtimeToken});
  assert.equal(startCraft.type,'DOWNTIME_COMMAND_ACK',startCraft.data.reason);
  const before=await read();
  const command={id:'cr166-one-replica',type:'CraftRecipe',recipeId:'CR166',token:downtimeToken};
  assert.match((await peer.rpc('DOWNTIME_COMMAND','CRAFT_RECIPE',{...command,hero:'Rowan'})).data.reason,/own connected Hero/);
  assert.match((await actor.rpc('DOWNTIME_COMMAND','CRAFT_RECIPE',{...command,token:'stale'})).data.reason,/Downtime has changed/);
  fs.mkdirSync(file+'.tmp');
  try {
   const refused=await actor.rpc('DOWNTIME_COMMAND','CRAFT_RECIPE',command);
   assert.match(refused.data.reason,/could not be saved/);
   assert.deepEqual(await read(),before);
  } finally {fs.rmdirSync(file+'.tmp');}
  const granted=await actor.rpc('DOWNTIME_COMMAND','CRAFT_RECIPE',command);
  assert.equal(granted.type,'DOWNTIME_COMMAND_ACK',granted.data.reason);
  assert.equal(granted.data.result.goldSpent,25);
  assert.deepEqual(granted.data.result.materials.map(({id,qty})=>[id,qty]),inputs);
  assert.match((await actor.rpc('DOWNTIME_COMMAND','CRAFT_RECIPE',{...command,id:'cr166-already-spent'})).data.reason,/Missing Copper Ore/);
  const crafted=await read();
  for(const state of [crafted,JSON.parse(fs.readFileSync(file,'utf8')).state.game]){
   assert.deepEqual(state.lootDeck,before.lootDeck);
   assert.deepEqual(state.lootDiscard,[...before.lootDiscard,...inputs.map(([id])=>id)]);
   assert.deepEqual(state.inventory,{Rowan:[],Aldric:[]});
   assert.deepEqual(state.partyQuestItems,[replica]);
   assert.equal(state.gold,before.gold-25);
   assert.deepEqual(state.roomAuthority3300.actions,before.roomAuthority3300.actions);
  }
  actor.close();peer.close();await stop(proc);proc=await start(dir,p);
  actor=await client(p,room,'Rowan');clients.push(actor);
  await actor.wait(actor.send('JOIN',{rejoinToken3321:token}),packet=>packet.type==='ROOM_STATE');
  const replay=await actor.rpc('DOWNTIME_COMMAND','CRAFT_RECIPE',command);
  assert.equal(replay.data.duplicate,true);
  assert.deepEqual(replay.data.result,granted.data.result);
  const final=(await actor.canonical()).data.game;
  for(const field of ['inventory','lootDeck','lootDiscard','partyQuestItems','gold'])assert.deepEqual(final[field],crafted[field]);
 }finally{for(const player of clients)player.close();await stop(proc);fs.rmSync(dir,{recursive:true,force:true});}
});

test('actual room: CR018 paid Beacon survives Q003 retreat and crafts before victory',{timeout:30000},async t=>{
 const R=require('../public/location-quest-rules-33627.js'),D=require('../public/downtime-rules-33622.js');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-cr018-beacon-room-')),p=await port(),clients=[];
 const room='CR018-PAID-BEACON',file=path.join(dir,room+'.json'),g=game(false);
 const item=(id,qty)=>({id,qty,key:`loot:${id}`,kind:'loot'});
 const marker='q003WatchtowerRestoration1061';
 g.hero.x=0;g.gold=80;
 Object.assign(g.tiles['0,0'],{revealed:true,traits:['Settlement']});
 g.equipmentDecks.Uncommon=['EQ113'];g.partyQuestItems=['LT126'];
 g.inventory.Aldric=[item('LT044',2),item('LT054',1),item('LT069',1)];
 Object.assign(g.campaign,{masterworksDowntime1061:true,masterworksDowntimeAuthority1061:g.campaign.instanceId32537,
  professionMastery3280:{Blacksmithing:2}});
 g.roomAuthority3300={round:1,phase:'Hero Phase',turnHero:'Rowan',started:{Aldric:false,Rowan:true},
  actions:{Aldric:0,Rowan:3},passed:{Aldric:false,Rowan:false},startSeqByHero:{Aldric:0,Rowan:1},activationSeq:1,seq:4};
 let proc;
 try{
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  proc=await start(dir,p);
  for(const hero of ['Rowan','Aldric'])clients.push(await client(p,room,hero));
  for(const socket of clients)await socket.wait(socket.send('JOIN',{}),m=>m.type==='ROOM_STATE');
  const [owner,crafter]=clients;
  const before=await owner.canonical();
  assert.equal(R.watchtowerLongbowUnlocked(before.data.game),false);
  const paid=await owner.rpc('MECHANICS_COMMAND','LIGHT_Q003_BEACON',{id:'beacon-with-crystal-already-owned'});
  assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
  assert.deepEqual([paid.data.result.cost,paid.data.result.item,paid.data.result.beacon.crystal],[2,null,'already accounted for']);
  const immediate=(await crafter.canonical()).data.game;
  assert.deepEqual([immediate.campaign[marker],immediate.campaign.questStatus.Q003,immediate.campaign.downtime,
   immediate.tiles['1,0'].enemies[0].hp,immediate.roomAuthority3300.actions.Rowan],[true,'Available',false,1,1]);
  assert.equal(immediate.campaign.q003BeaconCrystal1061,undefined);
  assert.equal(R.watchtowerLongbowUnlocked(immediate),true);
  assert.equal(JSON.parse(fs.readFileSync(file,'utf8')).state.game.campaign[marker],true);
  const current=await owner.canonical(),c=current.data.game.campaign;
  const retreat=owner.send('QUEST_RETREAT_1061',{id:'retreat-after-paid-beacon',baseRevision:current.revision,
   campaignId:c.instanceId32537,event:c.activeEvent,quest:c.currentQuest,day:c.day,
   questEpoch33626:current.data.game.questTransitionAuthority33626?.epoch??0});
  const res=await owner.wait(retreat,m=>/^QUEST_RETREAT_1061_(ACK|REJECTED)$/.test(m.type));
  assert.equal(res.type,'QUEST_RETREAT_1061_ACK',res.data.reason);
  const resting=(await crafter.canonical()).data.game;
  assert.deepEqual([resting.campaign.q003.beaconLit,resting.campaign[marker],resting.campaign.questStatus.Q003,
   resting.campaign.lastQuestOutcome.outcome],[false,true,'Available','Retreated']);
  assert.equal(R.watchtowerLongbowUnlocked(resting),true);
  const common={token:D.token(resting),questEpoch33626:resting.questTransitionAuthority33626?.epoch??0};
  assert.equal((await crafter.rpc('DOWNTIME_COMMAND','ACTIVITY',{...common,type:'Craft'})).type,'DOWNTIME_COMMAND_ACK');
  const craft=await crafter.rpc('DOWNTIME_COMMAND','CRAFT_RECIPE',{...common,type:'CraftRecipe',recipeId:'CR018',id:'exact-beacon-longbow'});
  assert.equal(craft.type,'DOWNTIME_COMMAND_ACK',craft.data.reason);
  assert.equal(craft.data.result.goldSpent,38);
  const after=(await owner.canonical()).data.game;
  assert.equal(after.campaign.questStatus.Q003,'Available');
  assert.equal(after.campaign[marker],true);assert.equal(after.gold,42);
  assert.equal(after.actions,resting.actions);
  assert.deepEqual(after.inventory.Aldric,[{id:'EQ113',qty:1,key:'equipment:EQ113',kind:'equipment'}]);
  assert.deepEqual(after.lootDiscard,['LT044','LT044','LT054','LT069']);
  assert.deepEqual(after.equipmentDecks.Uncommon,[]);
  assert.deepEqual(after.partyQuestItems,['LT126']);
  assert.equal((await crafter.rpc('DOWNTIME_COMMAND','CRAFT_RECIPE',{...common,type:'CraftRecipe',recipeId:'CR018',id:'exact-beacon-longbow'})).data.duplicate,true);
  for(const socket of clients)socket.close();
  await stop(proc);proc=await start(dir,p);
  const restored=await client(p,room,'Aldric');clients.push(restored);
  await restored.wait(restored.send('JOIN',{}),m=>m.type==='ROOM_STATE');
  const final=(await restored.canonical()).data.game;
  assert.deepEqual([final.campaign[marker],final.campaign.questStatus.Q003,final.gold],[true,'Available',42]);
  assert.deepEqual(final.inventory.Aldric,after.inventory.Aldric);
  t.diagnostic(JSON.stringify({immediate:{actions:immediate.roomAuthority3300.actions.Rowan,defenders:1,
   quest:immediate.campaign.questStatus.Q003,restored:immediate.campaign[marker]},
   settled:{outcome:resting.campaign.lastQuestOutcome.outcome,recipeId:'CR018',gold:final.gold,copies:final.inventory.Aldric,
    deck:final.equipmentDecks.Uncommon,spent:final.lootDiscard},restart:true}));
 }finally{
  for(const socket of clients)socket.close();
  await stop(proc);fs.rmSync(dir,{recursive:true,force:true});
 }
});

test('LT069 actual room: paid Q014 Scholar’s Row Search supplies CR144 through Retreat, rollback and rejoin',{timeout:25000},async t=>{
 const D=require('../public/downtime-rules-33622.js');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-earned-ink-craft-')),p=await port(),sockets=[];
 const room='LT069-Q014-SCOUT-KIT',file=path.join(dir,room+'.json'),g=game(false);
 const loot=id=>({id,qty:1,key:`loot:${id}`,kind:'loot'});
 const startStock=['LT069','LT069','LT027','LT027'];
 const support=[loot('LT052'),loot('LT047')];
 Object.assign(g,{activeHero:'Aldric',hero:{x:0,y:-1},gold:40,lootDeck:startStock,
  inventory:{Aldric:structuredClone(support),Rowan:structuredClone(support)},
  tiles:{'0,0':{id:'L051',name:'Valewatch',terrain:'Settlement',type:'Settlement',
   traits:['Urban','Settlement','Hub'],edges:{N:1,E:1,S:1,W:1},revealed:true,visited:true,enemies:[]},
   '0,-1':{id:'L068',name:"Scholar's Row",terrain:'Urban',type:'District',traits:['Urban','Academic','Arcane'],
    edges:{N:1,E:1,S:1,W:0},revealed:true,visited:true,revealResolved:true,searchCount:0,searchLimit:1,enemies:[]}},
  searchDeck:[{id:'SD001',name:'Hidden Cache',elig:['Any'],text:'Draw 1 Loot card.',followUp:'Loot'}],pool:[]});
 Object.assign(g.heroRuntimeStates.Rowan,{x:0,y:0});
 Object.assign(g.campaign,{currentQuest:'Q014',activeEvent:'WE005',day:2,questStatus:{Q014:'Available'},
  masterworksDowntime1061:true,masterworksDowntimeAuthority1061:g.campaign.instanceId32537,
  professionMastery3280:{Artificing:2}});
 const readDisk=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 const join=async(hero,credential)=>{
  const socket=await client(p,room,hero);sockets.push(socket);
  const at=socket.send('JOIN',credential?{rejoinToken3321:credential}:{});
  await socket.wait(at,m=>m.type==='ROOM_STATE');
  const credentialPacket=await socket.wait(at,m=>m.type==='REJOIN_CREDENTIAL');
  return {socket,token:credentialPacket.data.token};
 };
 let proc;
 try{
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  proc=await start(dir,p);
  const {socket:actor,token}=await join('Aldric'),{socket:peer}=await join('Rowan');
  assert.ok(token);
  const claim=await actor.rpc('TURN_COMMAND','CLAIM_TURN');
  assert.equal(claim.type,'TURN_COMMAND_ACK',claim.data.reason);
  const actions=claim.data.turn.actions.Aldric;
  const draw=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,-1',eligibleCardIds:['SD001']});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  assert.equal(draw.data.result.pending.card.id,'SD001');
  assert.equal(draw.data.turn.actions.Aldric,actions-1);
  const resolve={id:'resolve-scholar-ink',canonicalHiddenCache1061:true};
  const reward=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',resolve);
  assert.equal(reward.type,'EXPLORATION_COMMAND_ACK',reward.data.reason);
  assert.equal(reward.data.result.hiddenCacheReward.itemId,'LT069');
  assert.equal((await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',resolve)).data.duplicate,true);
  const earned=(await peer.canonical()).data.game;
  for(const state of [earned,readDisk()]){
   assert.deepEqual(state.lootDeck,['LT069','LT027','LT027']);
   assert.deepEqual(state.inventory,{Aldric:[...support,loot('LT069')],Rowan:support});
   assert.deepEqual(state.lootDiscard,[]);
   assert.equal(state.tiles['0,-1'].searchCount,1);
   assert.equal(state.roomAuthority3300.actions.Aldric,actions-1);
  }
  const current=await actor.canonical(),c=current.data.game.campaign;
  const retreatAt=actor.send('QUEST_RETREAT_1061',{id:'q014-after-scholar-search',baseRevision:current.revision,
   campaignId:c.instanceId32537,quest:c.currentQuest,event:c.activeEvent,day:c.day,
   questEpoch33626:current.data.game.questTransitionAuthority33626?.epoch??0});
  const retreat=await actor.wait(retreatAt,m=>/^QUEST_RETREAT_1061_(ACK|REJECTED)$/.test(m.type));
  assert.equal(retreat.type,'QUEST_RETREAT_1061_ACK',retreat.data.reason);
  const resting=(await peer.canonical()).data.game;
  assert.equal(resting.campaign.lastQuestOutcome.outcome,'Retreated');
  assert.equal(resting.campaign.questStatus.Q014,'Available');
  assert.deepEqual(resting.inventory,earned.inventory);
  const common={token:D.token(resting),questEpoch33626:resting.questTransitionAuthority33626?.epoch??0};
  const craft={...common,id:'craft-scout-kit-from-scholar-ink',type:'CraftRecipe',recipeId:'CR144'};
  for(const player of [actor,peer]){
   const activity=await player.rpc('DOWNTIME_COMMAND','ACTIVITY',{...common,type:'Craft'});
   assert.equal(activity.type,'DOWNTIME_COMMAND_ACK',activity.data.reason);
  }
  const unavailable=await peer.rpc('DOWNTIME_COMMAND','CRAFT_RECIPE',{...craft,id:'peer-has-no-ink'});
  assert.equal(unavailable.type,'DOWNTIME_COMMAND_REJECTED');
  assert.match(unavailable.data.reason,/Missing Runic Ink/);
  const before=(await peer.canonical()).data.game;
  fs.mkdirSync(file+'.tmp');
  try{
   const rejected=await actor.rpc('DOWNTIME_COMMAND','CRAFT_RECIPE',craft);
   assert.equal(rejected.type,'DOWNTIME_COMMAND_REJECTED');
   assert.match(rejected.data.reason,/could not be saved/);
   assert.deepEqual((await peer.canonical()).data.game,before);
  }finally{fs.rmdirSync(file+'.tmp');}
  const accepted=await actor.rpc('DOWNTIME_COMMAND','CRAFT_RECIPE',craft);
  assert.equal(accepted.type,'DOWNTIME_COMMAND_ACK',accepted.data.reason);
  assert.equal(accepted.data.result.goldSpent,15);
  assert.deepEqual(accepted.data.result.materials.map(({id,qty})=>[id,qty]),[['LT052',1],['LT069',1],['LT047',1]]);
  const seen=(await peer.canonical()).data.game;
  for(const socket of sockets)socket.close();
  await stop(proc);proc=await start(dir,p);
  const {socket:restored}=await join('Aldric',token);
  const replay=await restored.rpc('DOWNTIME_COMMAND','CRAFT_RECIPE',craft);
  assert.equal(replay.data.duplicate,true);
  assert.deepEqual(replay.data.result,accepted.data.result);
  for(const state of [seen,(await restored.canonical()).data.game,readDisk()]){
   assert.equal(state.gold,25);
   assert.deepEqual(state.roomAuthority3300.actions,before.roomAuthority3300.actions);
   assert.deepEqual(state.lootDeck,['LT069','LT027']);
   assert.deepEqual(state.inventory,{Aldric:[loot('LT027')],Rowan:support});
   assert.deepEqual(state.lootDiscard,['LT052','LT069','LT047']);
  }
  t.diagnostic(JSON.stringify({quest:'Q014',site:earned.tiles['0,-1'].id,search:reward.data.result.hiddenCacheReward,
   searchActions:[actions,actions-1],recipe:'CR144',result:seen.inventory.Aldric,stockBefore:startStock,stockAfter:seen.lootDeck,
   discarded:seen.lootDiscard,gold:[before.gold,seen.gold],rolledBack:true,authenticatedRejoin:true,replay:replay.data.duplicate}));
 }finally{for(const socket of sockets)socket.close();await stop(proc);fs.rmSync(dir,{recursive:true,force:true});}
});

test('Q037 authenticated paid L134 placement saves its exact Sickened Grove group',{timeout:25000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-q037-sickened-grove-')),p=await port(),sockets=[];
 let proc;
 t.after(async()=>{for(const socket of sockets)socket.ws.close();await stop(proc);fs.rmSync(dir,{recursive:true,force:true});});
 const source=fs.readFileSync(path.resolve(__dirname,'../public/campaign34-3340.js'),'utf8');
 const locations=JSON.parse(source.match(/^const C34_LOCATIONS=(.*);$/m)[1]);
 const location=(id,visited)=>({...structuredClone(locations.find(row=>row.id===id)),enemies:[],revealed:true,revealResolved:visited,visited});
 const room='Q037-SICKENED-GROVE-PLACEMENT',file=path.join(dir,room+'.json'),g=game(false);
 Object.assign(g,{partyHeroes:['Aldric','Rowan'],activeHero:'Aldric',hero:{x:1,y:0},actions:3,
  pool:[location('L134',false)],tiles:{'1,0':location('L133',true)}});
 g.campaign={instanceId32537:room,currentQuest:'Q037',activeEvent:'WE013',c4Blight:6,day:1,history:[],downtime:false,
  questStatus:{Q037:'Available'},c34Quest:{id:'Q037',resolved:false,flags:{},counters:{},objectives:{}}};
 fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
 proc=await start(dir,p);
 const join=async(hero,rejoinToken3321)=>{
  const conn=await client(p,room,hero);sockets.push(conn);
  await conn.wait(conn.send('JOIN',rejoinToken3321?{rejoinToken3321}:{}),m=>m.type==='ROOM_STATE');return conn;
 };
 const actor=await join('Aldric');let peer=await join('Rowan');
 assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const drew=await actor.rpc('EXPLORATION_COMMAND','EXPLORE_DRAW',{origin:{x:1,y:0},validTileIds:['L134']});
 assert.equal(drew.type,'EXPLORATION_COMMAND_ACK',drew.data.reason);
 assert.equal(drew.data.result.pending.tile.id,'L134');
 const place={id:'q037-grove-placement',tileId:'L134',x:1,y:-1,edges:g.pool[0].edges};
 const preReveal=fs.readFileSync(file,'utf8'),blocker=file+'.tmp';
 fs.mkdirSync(blocker);
 try{
  const failed=await actor.rpc('EXPLORATION_COMMAND','EXPLORE_PLACE',place);
  assert.equal(failed.type,'EXPLORATION_COMMAND_REJECTED');
  assert.match(failed.data.reason,/Sickened Grove reveal could not be saved/);
  assert.equal(fs.readFileSync(file,'utf8'),preReveal);
  assert.equal((await peer.canonical()).data.game.tiles['1,-1'],undefined);
 }finally{fs.rmdirSync(blocker);}
 const settled=await actor.rpc('EXPLORATION_COMMAND','EXPLORE_PLACE',place);
 assert.equal(settled.type,'EXPLORATION_COMMAND_ACK',settled.data.reason);
 function verify(board){
  assert.equal(board.actions,2);
  const tile=board.tiles['1,-1'];assert.equal(tile.id,'L134');
  assert.deepEqual(tile.enemies.map(unit=>[unit.enemyId,unit.hp,unit.max]),[['E069',10,10],['E069',10,10],['E070',11,11]]);
  assert.equal(new Set(tile.enemies.map(unit=>unit.roomEnemyId3301)).size,3);
  assert.equal(board.campaign.c34Quest.flags.revealed.L134,true);
  assert.equal(board.campaign.c34Quest.flags.highGroupApplied,true);
  assert.deepEqual(board.pool,[]);
 }
 verify((await actor.canonical()).data.game);verify((await peer.canonical()).data.game);
 verify(JSON.parse(fs.readFileSync(file,'utf8')).state.game);
 const beforeDuplicate=(await actor.canonical()).data.game.tiles['1,-1'].enemies.map(unit=>unit.roomEnemyId3301);
 await actor.rpc('EXPLORATION_COMMAND','EXPLORE_PLACE',place);
 assert.deepEqual((await actor.canonical()).data.game.tiles['1,-1'].enemies.map(unit=>unit.roomEnemyId3301),beforeDuplicate);
 const token=(await peer.wait(0,packet=>packet.type==='REJOIN_CREDENTIAL')).data.token;
 peer.ws.close();peer=await join('Rowan',token);
 verify((await peer.canonical()).data.game);
});

test('Q037 legacy local reveal uses the same exact group and cannot replay the bonus',()=>{
 const {gameRuntime,occupy}=require('./ironspine-survey-fixture.cjs');
 const runtime=gameRuntime();
 runtime.ascEnemyWorld1074=require('../public/enemy-world-v1074.js');
 Object.assign(runtime.g,{partyHeroes:['Aldric','Lyra'],lyra:{x:0,y:0,hp:9,maxHp:9,actions:3,conditions:[]}});
 runtime.init('Q037',['Aldric','Lyra']);
 runtime.g.campaign.c4Blight=6;
 occupy(runtime,'L134',0,-1);
 const tile=runtime.g.tiles['0,-1'];
 runtime.genericQuestReveal(tile,0,-1);
 assert.deepEqual(JSON.parse(JSON.stringify(tile.enemies.map(unit=>[unit.enemyId,unit.hp,unit.max]))),
  [['E069',10,10],['E069',10,10],['E070',11,11]]);
 tile.enemies[0].hp=8;
 runtime.genericQuestReveal(tile,0,-1);
 assert.deepEqual(JSON.parse(JSON.stringify(tile.enemies.map(unit=>unit.hp))),[8,10,11]);
 assert.equal(runtime.g.campaign.c34Quest.flags.highGroupApplied,true);
});

test('LT111 Exalted Valewatch Night Market purchase follows a room-confirmed Q013 victory and survives retry and rejoin',{timeout:20000},async t=>{
 const Rules=require('../public/downtime-resource-rules-33622.js');
 const W=require('../public/enemy-world-v1074.js'),resources=require('../public/party-resources-v1058.js');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-night-market-1061-')),p=await port(),room='VALEWATCH-NIGHT-MARKET',sockets=[];
 const file=path.join(dir,room+'.json'),before=game(false),id=Rules.nightMarket.itemId,hero='Rowan';
 const site=(id,name,edges,traits=[])=>({id,name,edges,traits,enemies:[],revealed:true,visited:true,revealResolved:true});
 const sealed={id,qty:1,sealed:true},unrelated=['LT104',sealed,'LT031'];
 before.tiles={'0,0':site('L051','Valewatch',{E:1},['Settlement']),
  '1,0':site('L054','Old Tollhouse',{W:1,E:1}),'2,0':site('L055','Abandoned Coach House',{W:1})};
 before.hero={x:2,y:0};before.heroRuntimeStates[hero].x=1;before.activeHero='Aldric';before.gold=200;
 before.lootDeck=[...unrelated,id];before.pool=[];
 Object.assign(before.campaign,{currentQuest:'Q013',activeEvent:'WE005',day:6,questStatus:{Q013:'Available'},
  genericQuest:{id:'Q013',resolved:false,counters:{survivorsFreed:0,survivorsLost:0},flags:{coachSetup:true}},
  lastQuestOutcome:null,factionReputation3342:{nightglass:5}});
 resources.award(before,'evidence',2,'search','q013-printed-witness-evidence');
 const saved=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 const snap=async socket=>(await socket.canonical()).data.game;
 let server;
 const join=async(who,token)=>{
  const socket=await client(p,room,who);sockets.push(socket);
  const mark=socket.send('JOIN',token?{rejoinToken3321:token}:{});
  await socket.wait(mark,message=>message.type==='ROOM_STATE');
  return {socket,token:(await socket.wait(mark,message=>message.type==='REJOIN_CREDENTIAL')).data.token};
 };
 try{
  fs.writeFileSync(file,JSON.stringify({state:{game:before,adventureStarted32723:true}}));
  server=await start(dir,p);
  const {socket:owner}=await join('Aldric'),{socket:buyer,token}=await join(hero);
  assert.match(Rules.nightMarketQuote(await snap(buyer),hero).error,/Downtime/);
  assert.equal((await owner.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  for(const count of [1,2]){
   const rescue=await owner.rpc('MECHANICS_COMMAND','Q013_RESCUE_CARAVAN_1061',{tileKey:'2,0'});
   assert.equal(rescue.type,'MECHANICS_COMMAND_ACK',rescue.data.reason);
   assert.equal(rescue.data.result.rescued,count);
  }
  assert.equal((await owner.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
  assert.equal((await buyer.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  for(let i=0;i<3;i++){
   const state=await snap(buyer);
   const enemy=Object.values(state.tiles).flatMap(tile=>tile.enemies).find(row=>row.caravanAmbush1061);
   if(!enemy)break;
   assert.equal(W.enemyId(enemy),'E036');assert.ok(enemy.caravanAmbush1061);
   const paid=await buyer.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'attack',combatPending33621:true});
   assert.equal(paid.type,'TURN_COMMAND_ACK',paid.data.reason);
   const incoming=4,damage=Math.min(enemy.hp,incoming),remove=damage===enemy.hp;
   const combat=await buyer.rpc('COMBAT_COMMAND',undefined,{id:`q013-ambush-${i}`,sourceHash1074:W.C.source.sha256,
    changes:[{enemyId:enemy.roomEnemyId3301,hpDelta:-damage,remove}],enemyEvents1074:[{enemyId:enemy.roomEnemyId3301,
     incoming,afterDamage:damage,beforeState:enemy.enemyState1074||{},attack:{attackerId:hero,attackerKind:'hero',
      isAttack:true,weaponAttack:true,ranged:true,damageType:'Physical',eventId:`q013-ambush-hit-${i}`}}]});
   assert.equal(combat.type,'COMBAT_COMMAND_ACK',combat.data.reason);
  }
  const downtime=await snap(buyer);
  assert.equal(downtime.campaign.downtime,true,JSON.stringify({phase:downtime.phase,turn:downtime.roomAuthority3300,
   c:downtime.campaign,tiles:downtime.tiles,log:downtime.adventureLog?.slice(0,10)}));
  assert.equal(downtime.campaign.lastQuestOutcome.outcome,'Completed');
  assert.ok(downtime.partyQuestItems.includes('LT161'));
  assert.deepEqual(downtime.lootDeck,[...unrelated,id]);
  const quote=Rules.nightMarketQuote(downtime,hero),type=Rules.nightMarket.type,op=Rules.nightMarket.op;
  assert.equal(quote.price,75);
  const req={id:'buy-the-only-dragon-incense',type,itemId:id,token:quote.token,
   baseResourceSeq:downtime.resourceAuthority3310.seq,quotedPrice:quote.price};
  const buy=(socket,overrides={})=>socket.rpc('DOWNTIME_COMMAND',op,{...req,...overrides});
  const reject=async(socket,change,reason)=>{
   const result=await buy(socket,change);
   assert.equal(result.type,'DOWNTIME_COMMAND_REJECTED');assert.match(result.data.reason,reason);
  };
  await reject(owner,{id:'wrong-owner',hero},/own connected Hero/);
  await reject(buyer,{id:'old-resource',baseResourceSeq:req.baseResourceSeq-1},/resources changed/);
  await reject(buyer,{id:'old-downtime',token:'previous source'},/Downtime has changed/);
  await reject(buyer,{id:'wrong-price',quotedPrice:35},/offer changed/);
  await reject(buyer,{id:'unauthored-offer',itemId:'LT104'},/authorized Downtime operation/);
  const view=g=>({stock:g.lootDeck,gold:g.gold,owner:g.inventory.Aldric,buyer:g.inventory[hero],
   actions:g.heroRuntimeStates[hero].actions,perk:g.campaign.repPerks3360??null});
  const opening=view(downtime);
  fs.mkdirSync(file+'.tmp');
  try{
   await reject(buyer,{},/could not be saved/);
   assert.deepEqual(view(saved()),opening);assert.deepEqual(view(await snap(owner)),opening);
  }finally{fs.rmdirSync(file+'.tmp');}
  const accepted=await buy(buyer);
  assert.equal(accepted.type,'DOWNTIME_COMMAND_ACK',accepted.data.reason);
  assert.deepEqual(accepted.data.result,{itemId:id,name:'Dragon Incense',kind:'loot',price:75,quantity:1,purchased:true});
  assert.equal((await buy(buyer)).data.duplicate,true);
  const settled=await snap(owner),expected={...opening,stock:unrelated,gold:opening.gold-75,
   buyer:[...opening.buyer,{id,key:`loot:${id}`,kind:'loot',qty:1}],perk:settled.campaign.repPerks3360};
  assert.deepEqual(view(settled),expected);assert.deepEqual(view(saved()),expected);
  assert.match(Rules.nightMarketQuote(settled,'Aldric').error,/already used/);
  const replay=await buy(owner,{id:'another-night-market-buy',baseResourceSeq:settled.resourceAuthority3310.seq});
  assert.equal(replay.type,'DOWNTIME_COMMAND_REJECTED');assert.match(replay.data.reason,/already used/);
  const stale=await owner.canonical();delete stale.data.game.campaign.repPerks3360;
  const patched=await owner.wait(owner.send('GAME_PATCH_3322',{baseRevision:stale.revision,state:stale.data}),
   message=>['STATE','STATE_REJECTED','GAME_PATCH_REJECTED_3322'].includes(message.type));
  assert.equal(patched.type,'STATE',patched.data.reason);
  assert.deepEqual(view(await snap(buyer)),expected);
  const ledger=saved().goldLedger1067.entries.at(-1);
  assert.deepEqual([ledger.delta,ledger.source,ledger.hero,ledger.cardId],[-75,'Merchant purchase',hero,id]);
  await stop(server);server=await start(dir,p);
  const {socket:rejoined}=await join(hero,token);
  assert.deepEqual(view(await snap(rejoined)),expected);
  assert.equal((await buy(rejoined)).data.duplicate,true);
  t.diagnostic(JSON.stringify({scope:'Existing Exalted Nightglass save',predecessor:downtime.campaign.lastQuestOutcome,
   quote,opening,expected,ledger,rollback:true,oneUse:true,rejoin:true}));
 }finally{for(const socket of sockets)socket.close();await stop(server);fs.rmSync(dir,{recursive:true,force:true})}
});
