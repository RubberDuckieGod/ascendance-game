'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),net=require('node:net'),os=require('node:os'),path=require('node:path');
const {spawn}=require('node:child_process'),{once}=require('node:events'),WebSocket=require('ws');
const Quest=require('../public/quest-transition-rules-33626.js');
const EnemyWorld=require('../public/enemy-world-v1074.js');
const Status=require('../public/status-rules-33627.js');

const campaignText=fs.readFileSync(path.join(__dirname,'../public/campaign2-3330.js'),'utf8');
const locations=JSON.parse(campaignText.match(/const C2_LOCATIONS=(.*?);\n/)[1]);
const tile=id=>({...structuredClone(locations.find(location=>location.id===id)),revealed:true,visited:true,enemies:[]});

async function openPort(){
 const socket=net.createServer().listen(0,'127.0.0.1');
 await once(socket,'listening');
 const port=socket.address().port;
 await new Promise(resolve=>socket.close(resolve));
 return port;
}
async function launch(port,dir){
 const processHandle=spawn(process.execPath,['server.js'],{
  cwd:path.resolve(__dirname,'..'),env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let output='';
 for(const stream of [processHandle.stdout,processHandle.stderr])stream.on('data',text=>{output=(output+text).slice(-6000)});
 for(let n=0;n<150;n++){
  if(processHandle.exitCode!==null)throw Error(output);
  try{if((await fetch(`http://127.0.0.1:${port}/health`)).ok)return processHandle}catch{}
  await new Promise(resolve=>setTimeout(resolve,35));
 }
 processHandle.kill();
 throw Error(output||'Room server did not start.');
}
async function stop(host){
 if(!host||host.exitCode!==null||host.signalCode!==null)return;
 const closed=once(host,'exit');host.kill('SIGTERM');await closed;
}
async function connect(port,room,hero,token){
 const ws=new WebSocket(`ws://127.0.0.1:${port}/ws`),inbox=[];
 ws.on('message',message=>inbox.push(JSON.parse(String(message))));
 await once(ws,'open');
 function send(type,data){const from=inbox.length;ws.send(JSON.stringify({type,room,from:hero,data}));return from}
 async function wait(from,match){
  for(let n=0;n<500;n++){
   const packet=inbox.slice(from).find(match);if(packet)return packet;
   await new Promise(resolve=>setTimeout(resolve,10));
  }
  throw Error('No expected packet: '+JSON.stringify(inbox.slice(from).map(x=>[x.type,x.data?.reason])));
 }
 let sequence=0;
 const index=send('JOIN',token?{rejoinToken:token}:{});
 await wait(index,packet=>packet.type==='ROOM_STATE');
 const credentials=await wait(index,packet=>packet.type==='REJOIN_CREDENTIAL');
 const state=()=>wait(send('REQUEST_STATE',{}),packet=>packet.type==='ROOM_STATE');
 return {ws,token:credentials.data.token,send,wait,state,
  async rpc(type,op,params={}){
   const id=params.id??`${hero}-ledger-${++sequence}`,from=send(type,{hero,round:1,op,...params,id});
   return wait(from,packet=>packet.data?.id===id&&/_(ACK|REJECTED)$/.test(packet.type));
  },
  async game(){return (await state()).data.game}};
}
function accepted(reply,name){assert.equal(reply.type,name+'_ACK',reply.data?.reason);return name==='PARTY_LORE'?reply.data:reply.data.result}
function refused(reply,name){assert.equal(reply.type,name+'_REJECTED'+(name==='GAME_PATCH'?'_3322':''));return reply.data.reason}
const epoch=g=>g.questTransitionAuthority33626?.epoch||0;
const countLedger=g=>(g.partyQuestItems||[]).filter(item=>(typeof item==='string'?item:item.id)==='LT163').length;
const action=(socket,g,type,op,args={})=>socket.rpc(type,op,{round:g.round,questEpoch33626:epoch(g),...args});
const progress=g=>g.campaign.genericQuest;
const ledgerMarker='quietCrownSupplyNetworkDestroyed1061';
function lateRaid(){
 const history=[{quest:'Q016',event:'WE006',outcome:'Completed',day:2}];
 const game={
  partyHeroes:['Aldric','Lyra'],activeHero:'Aldric',round:1,phase:'Hero Phase',hero:{x:1,y:0},hp:14,maxHp:14,actions:3,
  lyra:{x:0,y:0,hp:8,maxHp:8,actions:3},heroDeck:[],heroHand:[],heroDiscard:[],lyraDeck:[],lyraHand:[],lyraDiscard:[],
  xp:{Aldric:120,Lyra:120},levels:{Aldric:1,Lyra:1},equipped:{Aldric:{Weapon:'EQ008',Accessory:[]},Lyra:{Accessory:[]}},
  gold:20,inventory:{Aldric:[],Lyra:[]},partyQuestItems:[],lootDeck:['LT031'],lootDiscard:[],equipmentDecks:{},
  // A genuine late raid fixture: the first two Cache tokens are destroyed and the last
  // token is still on the connected printed Underground entrance. No award is prepared.
  tiles:{'0,0':tile('L075'),'1,0':{...tile('L076'),c2SupplyCache:true},'-1,0':{...tile('L078'),c2SupplyCache:false},
   '-2,0':{...tile('L077'),edges:{N:1,E:1,S:1,W:0},c2SupplyCache:false}},
  pool:['L071','L072','L084'].map(tile),encDeck:[],searchDeck:[],
  campaign:{instanceId32537:'quiet-ledger-authenticated',currentQuest:'Q017',activeEvent:'WE006',day:6,history,
   lastQuestOutcome:history.at(-1),questStatus:{Q016:'Completed',Q017:'Available',Q018:'Available'},downtime:false,
   genericQuest:{id:'Q017',resolved:false,counters:{caches:2,cacheTarget:3,roundsSinceCache:0},
    flags:{cellarSearched:true,cellarUnlocked:true,cellarEntrance1061:'L078',cacheLocs:['L078','L077','L076']}}},
 };
 return {game,adventureStarted32723:true};
}
function openedCathedral(state){
 const prepared=structuredClone(state),g=prepared.game,c=g.campaign;
 Object.assign(g,Quest.canonicalResources(g,'Q021').values);
 Object.assign(g,{round:1,phase:'Hero Phase',hero:{x:0,y:0},actions:3,tiles:{'0,0':tile('L082')},
  pool:['L080','L081','L083','L084','L085','L086'].map(id=>({...tile(id),revealed:false,visited:false})),
  passedHeroes32521:{},encDeck:[],searchDeck:[]});
 g.lyra={...g.lyra,x:0,y:0,actions:3};
 c.currentQuest='Q021';c.downtime=false;
 c.genericQuest={id:'Q021',resolved:false,counters:{focus:3},flags:{cathedralSetup:false}};
 return prepared;
}
async function eventually(read,check){
 for(let n=0;n<60;n++){const state=await read();if(check(state))return state;await new Promise(resolve=>setTimeout(resolve,30));}
 throw Error('Expected canonical state: '+JSON.stringify(await read()));
}
for(const caravan of [true,false])test(
 `EQ138 and EQ084 react to the authenticated ${caravan?'Q013 second Survivor ambush':'Q017 paid Supply Cache wave'}`,
 {timeout:18000},async t=>{
  const port=await openPort(),dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-paid-reinforcement-'));
  const room=caravan?'CARAVAN-REINFORCEMENT':'CACHE-REINFORCEMENT',file=path.join(dir,room+'.json'),clients=[];
  const state=lateRaid(),g=state.game,origin=caravan?'0,0':'1,0',arrival=caravan?'1,0':'0,0';
  const coat={name:'Hidden',sourceId:'EQ084'},otherHidden={name:'Hidden',sourceId:'independent-source'};
  g.partyHeroes.push('Seraphine');
  Object.assign(g.lyra,{x:caravan?1:0,conditions:[]});
  g.seraphine={x:g.lyra.x,y:0,hp:11,maxHp:11,actions:3,conditions:caravan?[coat]:[coat,otherHidden]};
  g.seraphineHand=[];g.seraphineDeck=[];g.seraphineDiscard=[];
  g.inventory.Seraphine=[];g.equipped.Seraphine={Armor:'EQ084',Accessory:[]};g.equipped.Lyra.Armor='EQ138';
  if(caravan){
   g.hero={x:0,y:0};g.partyEvidence1058=2;
   g.tiles={'0,0':tile('L055'),'1,0':tile('L054')};
   Object.assign(g.campaign,{currentQuest:'Q013',activeEvent:'WE005',history:[],lastQuestOutcome:null,questStatus:{Q013:'Available'},
    genericQuest:{id:'Q013',resolved:false,counters:{survivorsFreed:0,survivorsLost:0},flags:{coachSetup:true}}});
  }else{
   delete g.tiles['-2,0'];progress(g).counters.caches=1;
   progress(g).flags.cacheLocs=['L078','L076'];
  }
  fs.writeFileSync(file,JSON.stringify({state}));
  let host;
  t.after(async()=>{clients.forEach(client=>client.ws.terminate());await stop(host);fs.rmSync(dir,{recursive:true,force:true})});
  host=await launch(port,dir);
  const actor=await connect(port,room,'Aldric'),peer=await connect(port,room,'Lyra'),wearer=await connect(port,room,'Seraphine');
  clients.push(actor,peer,wearer);
  const before=await actor.game();
  accepted(await action(actor,before,'TURN_COMMAND','CLAIM_TURN'),'TURN_COMMAND');
  const op=caravan?'Q013_RESCUE_CARAVAN_1061':'Q017_SUPPLY_NETWORK_1061';
  const fields=caravan?{tileKey:origin}:{tileKey:origin,action:'cache'};
  const command={...fields,id:room+'-paid-arrival'};
  if(caravan)assert.equal(accepted(await action(actor,before,'MECHANICS_COMMAND',op,fields),'MECHANICS_COMMAND').rescued,1);
  const pending=await peer.game(),guardField=EnemyWorld.closeGuardField;
  assert.equal(pending.actions,caravan?2:3);assert.equal(pending[guardField],undefined);
  assert.deepEqual(pending.tiles[arrival].enemies,[]);
  assert.deepEqual(pending.seraphine.conditions,caravan?[coat]:[coat,otherHidden]);
  const saved=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  const persisted=pending.campaign.genericQuest.counters;
  fs.mkdirSync(file+'.tmp');
  try{
   const refusedSave=await action(actor,pending,'MECHANICS_COMMAND',op,command);
   assert.match(refused(refusedSave,'MECHANICS_COMMAND'),/could not be saved/i);
   const rejected=await peer.game();
   assert.equal(rejected.actions,pending.actions);assert.equal(rejected[guardField],undefined);
   assert.deepEqual(rejected.seraphine.conditions,pending.seraphine.conditions);
   assert.deepEqual(rejected.tiles[arrival].enemies,[]);
   assert.deepEqual(saved().campaign.genericQuest.counters,persisted);
  }finally{fs.rmdirSync(file+'.tmp');}
  const result=accepted(await action(actor,pending,'MECHANICS_COMMAND',op,command),'MECHANICS_COMMAND');
  assert.equal(result.cost,1);
  const settled=await wearer.game(),enemies=settled.tiles[arrival].enemies;
  assert.deepEqual(enemies.map(EnemyWorld.enemyId),caravan?['E036']:['E039','E035']);
  const [first,second]=enemies;
  assert.ok(first.roomEnemyId3301);
  assert.equal(EnemyWorld.closeGuardArmor(settled,'Lyra',first),1);
  assert.equal(EnemyWorld.closeGuardArmor(settled,'Aldric',first),0);
  if(second)assert.equal(EnemyWorld.closeGuardArmor(settled,'Lyra',second),0);
  assert.deepEqual(settled.seraphine.conditions,caravan?[]:[otherHidden]);
  assert.equal(Status.has(settled.seraphine,'Hidden'),!caravan);
  assert.equal(settled.actions,pending.actions-1);
  assert.equal((await action(actor,settled,'MECHANICS_COMMAND',op,command)).data.duplicate,true);
  assert.deepEqual(saved()[guardField],settled[guardField]);
  assert.deepEqual(saved().seraphine.conditions,settled.seraphine.conditions);
  for(const client of clients)client.ws.terminate();
  await stop(host);host=await launch(port,dir);
  const resumed=await connect(port,room,'Lyra',peer.token);clients.push(resumed);
  const restored=await resumed.game();
  assert.deepEqual(restored[guardField],settled[guardField]);
  assert.deepEqual(restored.seraphine.conditions,settled.seraphine.conditions);
  assert.equal(EnemyWorld.closeGuardArmor(restored,'Lyra',restored.tiles[arrival].enemies[0]),1);
 });
test('Authenticated final Supply Cache pays one Ledger, true Guildhall escape records the network and Q021 reveal omits one E035',
 {timeout:28000},async t=>{
  const port=await openPort(),dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-ledger-room-')),room='QUIET-CROWN-LEDGER';
  const clients=[];let host;
  t.after(async()=>{clients.forEach(client=>client.ws.terminate());await stop(host);fs.rmSync(dir,{recursive:true,force:true})});
  fs.writeFileSync(path.join(dir,room+'.json'),JSON.stringify({state:lateRaid()}));
  host=await launch(port,dir);
  const aldric=await connect(port,room,'Aldric'),lyra=await connect(port,room,'Lyra');clients.push(aldric,lyra);
  const before=await aldric.game();
  assert.equal(countLedger(before),0);
  const claim=g=>action(aldric,g,'TURN_COMMAND','CLAIM_TURN');
  accepted(await claim(before),'TURN_COMMAND');
  const cache={id:'destroy-authored-final-cache',tileKey:'1,0',action:'cache'};
  const other=await action(lyra,before,'MECHANICS_COMMAND','Q017_SUPPLY_NETWORK_1061',cache);
  assert.match(refused(other,'MECHANICS_COMMAND'),/eligible current Hero/i);
  const broken=await action(aldric,before,'MECHANICS_COMMAND','Q017_SUPPLY_NETWORK_1061',cache);
  assert.equal(accepted(broken,'MECHANICS_COMMAND').ledger,'LT163');
  const cached=await lyra.game();
  assert.equal(cached.actions,2);assert.equal(countLedger(cached),1);
  assert.equal(progress(cached).counters.caches,3);assert.equal(cached.tiles['1,0'].c2SupplyCache,false);
  assert.equal(cached.campaign.questStatus.Q017,'Available');assert.equal(cached.campaign[ledgerMarker],undefined);
  assert.equal((await action(aldric,cached,'MECHANICS_COMMAND','Q017_SUPPLY_NETWORK_1061',cache)).data.duplicate,true);
  assert.equal((await aldric.game()).actions,2);

  accepted(await action(aldric,cached,'TURN_COMMAND','ADJUST_ACTIONS',{delta:-1}),'TURN_COMMAND');
  accepted(await action(aldric,cached,'HERO_COMMAND',null,{changes:[{hero:'Aldric',to:{x:0,y:0}}]}),'HERO_COMMAND');
  const won=await eventually(lyra.state,state=>state.data.game.campaign.questStatus.Q017==='Completed');
  const completed=won.data.game;
  assert.equal(completed.actions,1);assert.equal(countLedger(completed),1);
  assert.equal(completed.gold,120);assert.deepEqual(completed.xp,{Aldric:220,Lyra:220});
  assert.equal(completed.campaign.factionReputation3342.nightglass,1);
  assert.deepEqual(completed.campaign[ledgerMarker],{quest:'Q017',instance:'quiet-ledger-authenticated'});
  assert.equal(completed.campaign.day,6);
  assert.equal(completed.campaign.downtime,true);

  const advance=await aldric.wait(aldric.send('WORLD_EVENT_ADVANCE_33627',{id:'advance-we007-with-authored-ledger',
   baseRevision:won.revision,fromEvent:'WE006',fromQuest:'Q017',questEpoch33626:epoch(completed)}),
   m=>['WORLD_EVENT_ADVANCE_ACK_33627','WORLD_EVENT_ADVANCE_REJECTED_33627'].includes(m.type));
  assert.equal(advance.type,'WORLD_EVENT_ADVANCE_ACK_33627',advance.data.reason);
  assert.equal(advance.data.state.game.campaign.c2WE006All,undefined);
  const phase=advance.data.state.game.campaign.currentQuest;
  const begin=await aldric.wait(aldric.send('QUEST_TRANSITION_33626',{id:'open-cathedral-with-earned-ledger',
   baseRevision:advance.revision,fromQuest:phase,quest:'Q021',questEpoch33626:epoch(advance.data.state.game),state:openedCathedral(advance.data.state)}),
   m=>['QUEST_TRANSITION_ACK_33626','QUEST_TRANSITION_REJECTED_33626'].includes(m.type));
  assert.equal(begin.type,'QUEST_TRANSITION_ACK_33626',begin.data.reason);
  const q021=begin.data.state.game;
  assert.equal(countLedger(q021),1);assert.deepEqual(q021.campaign[ledgerMarker],completed.campaign[ledgerMarker]);
  accepted(await claim(q021),'TURN_COMMAND');
  accepted(await action(aldric,q021,'EXPLORATION_COMMAND','EXPLORE_DRAW',{validTileIds:['L086']}),'EXPLORATION_COMMAND');
  accepted(await action(aldric,q021,'EXPLORATION_COMMAND','EXPLORE_PLACE',{tileId:'L086',x:1,y:0,edges:tile('L086').edges}),'EXPLORATION_COMMAND');
  const reveal=await lyra.game(),ids=g=>g.tiles['1,0'].enemies.map(enemy=>enemy.workbookId||enemy.enemyId||enemy.type);
  assert.deepEqual(ids(reveal),['E048','E035','E044']);
  assert.equal(progress(reveal).flags.quietCrownAcolyteSkipped1061,true);
  assert.equal(progress(reveal).flags.q017ReinforcementSkipped,false);
  assert.equal(progress(reveal).counters.focus,3);
  assert.equal(countLedger(reveal),1);

  const closed=clients.map(client=>once(client.ws,'close'));
  for(const client of clients)client.ws.terminate();
  await Promise.all(closed);await stop(host);host=await launch(port,dir);
  const rejoined=await connect(port,room,'Aldric',aldric.token);clients.push(rejoined);
  const saved=await rejoined.game();
  assert.deepEqual(ids(saved),ids(reveal));assert.equal(countLedger(saved),1);
  assert.deepEqual(saved.campaign[ledgerMarker],completed.campaign[ledgerMarker]);
});
test('Authenticated Guildhall Search cancel and wrong entrance cannot advance the Hidden Cellar', {timeout:15000},async t=>{
 const port=await openPort(),dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-cellar-room-')),room='QUIET-GUILDHALL-SEARCH';
 const seed=lateRaid(), game=seed.game;
 game.hero={x:0,y:0};
 game.pool=['L076','L077','L078','L084'].map(id=>({...tile(id),revealed:false,visited:false}));
 for(const key of Object.keys(game.tiles))if(key!=='0,0')delete game.tiles[key];
 game.searchDeck=[{id:'SD002',name:'Forgotten Coin Purse',effect:'workbook',text:'Gain 15 Gold.',elig:['Any']}];
 game.campaign.genericQuest={id:'Q017',resolved:false,counters:{caches:0,cacheTarget:3,roundsSinceCache:0},
  flags:{cellarSearched:false,cellarUnlocked:false,cacheLocs:[]}};
 fs.writeFileSync(path.join(dir,room+'.json'),JSON.stringify({state:seed}));
 const host=await launch(port,dir),aldric=await connect(port,room,'Aldric');
 t.after(async()=>{aldric.ws.terminate();await stop(host);fs.rmSync(dir,{recursive:true,force:true})});
 const before=await aldric.game();
 const turn=(op,args)=>action(aldric,before,'TURN_COMMAND',op,args);
 const explore=(op,args)=>action(aldric,before,'EXPLORATION_COMMAND',op,args);
 const openCellar=entranceId=>action(aldric,before,'MECHANICS_COMMAND','Q017_SUPPLY_NETWORK_1061',{action:'cellar',tileKey:'0,0',entranceId});
 accepted(await turn('CLAIM_TURN'),'TURN_COMMAND');
 assert.match(refused(await openCellar('L078'),'MECHANICS_COMMAND'),/Search/);
 assert.match(refused(await explore('EXPLORE_DRAW',{validTileIds:['L078']}),'EXPLORATION_COMMAND'),/No legal/);
 const search={tileKey:'0,0',eligibleCardIds:['SD002']};
 accepted(await explore('SEARCH_DRAW',search),'EXPLORATION_COMMAND');
 accepted(await explore('SEARCH_CANCEL',{}),'EXPLORATION_COMMAND');
 const cancelled=await aldric.game();
 assert.equal(progress(cancelled).flags.cellarSearched,false);assert.equal(cancelled.actions,3);
 accepted(await explore('SEARCH_DRAW',search),'EXPLORATION_COMMAND');
 accepted(await explore('SEARCH_RESOLVE',{}),'EXPLORATION_COMMAND');
 const searched=await aldric.game();
 assert.equal(searched.gold,35);assert.equal(searched.actions,2);
 assert.equal(progress(searched).flags.cellarSearched,true);
 assert.equal(accepted(await openCellar('L078'),'MECHANICS_COMMAND').entranceId,'L078');
 assert.equal((await aldric.game()).actions,1);
 assert.match(refused(await explore('EXPLORE_DRAW',{validTileIds:['L076']}),'EXPLORATION_COMMAND'),/No legal/);
 const chosen=accepted(await explore('EXPLORE_DRAW',{validTileIds:['L078']}),'EXPLORATION_COMMAND');
 assert.equal(chosen.pending.tile.id,'L078');
 assert.match(refused(await explore('EXPLORE_PLACE',{tileId:'L078',x:2,y:0,edges:tile('L078').edges}),'EXPLORATION_COMMAND'),/open connection/);
 accepted(await explore('EXPLORE_PLACE',{tileId:'L078',x:1,y:0,edges:tile('L078').edges}),'EXPLORATION_COMMAND');
 const placed=await aldric.game();
 assert.deepEqual(progress(placed).flags.cacheLocs,['L078']);assert.equal(placed.actions,0);
 assert.equal(placed.tiles['1,0'].c2SupplyCache,true);
 assert.equal(countLedger(placed),0);
});
test('SD027 owner discards the saved physical Key for the Guildhall Gate only after a successful paid Search', {timeout:15000},async t=>{
 const port=await openPort(),dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-forgotten-key-gate-')),room='FORGOTTEN-KEY-CELLAR';
 const seed=lateRaid(),game=seed.game;
 game.hero={x:0,y:0};
 game.pool=['L076','L077','L078','L084'].map(id=>({...tile(id),revealed:false,visited:false}));
 game.tiles={'0,0':tile('L075')};
 game.searchDeck=[{id:'SD002',name:'Forgotten Coin Purse',effect:'workbook',text:'Gain 15 Gold.',elig:['Any']}];
 const keyCard={id:'SD027',uid:'physical-forgotten-key',name:'Forgotten Key',elig:['Ruins','Fortress','Crypt']};
 game.campaign.keptForgottenKey1061={hero:'Aldric',card:keyCard};
 game.campaign.genericQuest={id:'Q017',resolved:false,counters:{caches:0,cacheTarget:3,roundsSinceCache:0},
  flags:{cellarSearched:false,cellarUnlocked:false,cacheLocs:[]}};
 const file=path.join(dir,room+'.json');
 fs.writeFileSync(file,JSON.stringify({state:seed}));
 const host=await launch(port,dir),aldric=await connect(port,room,'Aldric'),lyra=await connect(port,room,'Lyra');
 t.after(async()=>{aldric.ws.terminate();lyra.ws.terminate();await stop(host);fs.rmSync(dir,{recursive:true,force:true})});
 const before=await aldric.game();
 const explore=(op,args)=>action(aldric,before,'EXPLORATION_COMMAND',op,args);
 const open=(actor,entranceId,options={})=>action(actor,before,'MECHANICS_COMMAND','Q017_SUPPLY_NETWORK_1061',
  {action:'cellar',tileKey:'0,0',entranceId,useForgottenKey:true,...options});
 accepted(await action(aldric,before,'TURN_COMMAND','CLAIM_TURN'),'TURN_COMMAND');
 assert.match(refused(await open(aldric,'L078'),'MECHANICS_COMMAND'),/Complete a Search/);
 assert.ok(refused(await open(lyra,'L078'),'MECHANICS_COMMAND'));
 accepted(await explore('SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD002']}),'EXPLORATION_COMMAND');
 accepted(await explore('SEARCH_RESOLVE',{}),'EXPLORATION_COMMAND');
 assert.match(refused(await open(aldric,'L077'),'MECHANICS_COMMAND'),/Choose Sewer Junction or Smuggler Tunnel/);
 const searched=await aldric.game();
 assert.equal(searched.actions,2);
 assert.equal(progress(searched).flags.cellarSearched,true);
 assert.deepEqual(searched.campaign.keptForgottenKey1061,{hero:'Aldric',card:keyCard});
 const choice={id:'spend-physical-forgotten-key'};
 fs.mkdirSync(file+'.tmp');
 try{
  assert.match(refused(await open(aldric,'L078',choice),'MECHANICS_COMMAND'),/Guildhall objective could not be saved/);
  const rolledBack=await lyra.game();
  assert.equal(rolledBack.actions,2);
  assert.equal(progress(rolledBack).flags.cellarUnlocked,false);
  assert.deepEqual(rolledBack.campaign.keptForgottenKey1061,{hero:'Aldric',card:keyCard});
 }finally{fs.rmdirSync(file+'.tmp');}
 const result=accepted(await open(aldric,'L078',choice),'MECHANICS_COMMAND');
 assert.equal(result.cost,0);
 assert.equal(result.forgottenKeyDiscarded1061,'SD027');
 function verify(opened){
  assert.equal(opened.actions,2);
  assert.equal(progress(opened).flags.cellarUnlocked,true);
  assert.equal(progress(opened).flags.cellarEntrance1061,'L078');
  assert.deepEqual(progress(opened).flags.cacheLocs,[]);
  assert.equal(opened.campaign.keptForgottenKey1061,undefined);
  assert.deepEqual(opened.partySearchDiscard1058.filter(card=>card.id==='SD027'),[keyCard]);
 }
 verify(await lyra.game());
 verify(JSON.parse(fs.readFileSync(file,'utf8')).state.game);
 assert.equal((await open(aldric,'L078',choice)).data.duplicate,true);
 assert.match(refused(await open(aldric,'L076'),'MECHANICS_COMMAND'),/Only its owner/);
 assert.match(refused(await explore('EXPLORE_DRAW',{validTileIds:['L076']}),'EXPLORATION_COMMAND'),/No legal/);
 const drawn=accepted(await explore('EXPLORE_DRAW',{validTileIds:['L078']}),'EXPLORATION_COMMAND');
 assert.equal(drawn.pending.tile.id,'L078');
});
