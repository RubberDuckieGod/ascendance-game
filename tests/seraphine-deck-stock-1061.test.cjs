'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const net=require('node:net');
const os=require('node:os');
const path=require('node:path');
const vm=require('node:vm');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const {setTimeout:wait}=require('node:timers/promises');
const WebSocket=require('ws');
const {restoreSeraphineDeckStock1061:restore}=require('../public/workbook-parity-runtime-33628.js');

const root=path.resolve(__dirname,'..');
const index=fs.readFileSync(path.join(root,'public/index.html'),'utf8');
const workbook=fs.readFileSync(path.join(root,'public/workbook-parity-runtime-33628.js'),'utf8');
const readBetween=(source,start,end)=>source.slice(source.indexOf(start),source.indexOf(end,source.indexOf(start)));
const zones=['seraphineDeck','seraphineHand','seraphineDiscard'];
const missing=['H006-005-1','H006-013-1'];

function authoredDeck(applyWorkbook=false){
 const browser={shuffle:cards=>cards,ALDRIC_CARDS:[],LYRA_CARDS:[],HERO_RUNTIME_CARDS:{},
  ENEMY_WORKBOOK_320:{},LOCS:[],WORKBOOK_DATABASE:{},ascHeroStats33628:{table:{}},
  ascStatusDefinitions33628:{rows:[]},setTimeout:()=>{}};
 const context=vm.createContext(browser);
 vm.runInContext(readBetween(index,'const SERAPHINE_CARDS=','function drawSeraphineCards'),context);
 if(applyWorkbook)vm.runInContext(workbook,context);
 return JSON.parse(JSON.stringify(vm.runInContext('buildSeraphineDeck()',context)));
}

function savedGame(stock='legacy'){
 // Current bootstrap also has Divine Smite's second copy. Earlier saves lacked both.
 const deck=authoredDeck(stock==='current').filter(card=>stock!=='legacy'||card.uid!==missing[0]);
 const pull=id=>deck.splice(deck.findIndex(card=>card.uid===id),1)[0];
 const seraphineHand=[{...pull('H006-013-0'),auditOriginal:'hand'}];
 const seraphineDiscard=[{...pull('H006-005-0'),auditOriginal:'discard'},pull('H006-019-0')];
 return {seraphineDeck:deck,seraphineHand,seraphineDiscard,
  seraphine:{hp:8,maxHp:11,actions:2,x:0,y:0,conditions:[]}};
}

function checkRestored(game,before){
 assert.deepEqual(game.seraphineDeck.slice(0,-2),before.seraphineDeck);
 assert.deepEqual(game.seraphineHand,before.seraphineHand);
 assert.deepEqual(game.seraphineDiscard,before.seraphineDiscard);
 assert.deepEqual(game.seraphine,before.seraphine);
 const expected=authoredDeck(true).filter(card=>missing.includes(card.uid));
 assert.deepEqual(game.seraphineDeck.slice(-2),expected);
 assert.equal(new Set(zones.flatMap(zone=>game[zone].map(card=>card.uid))).size,30);
}

test('exact old Seraphine stock appends two canonical cards and keeps every existing zone in order',()=>{
 const game=savedGame(),before=structuredClone(game);
 const hands=game.seraphineHand,discard=game.seraphineDiscard;
 assert.equal(zones.flatMap(zone=>game[zone]).length,28);
 assert.equal(authoredDeck(true).length,30);
 assert.equal(restore(game),true);
 checkRestored(game,before);
 assert.equal(game.seraphineHand,hands);
 assert.equal(game.seraphineDiscard,discard);
 const after=structuredClone(game);
 assert.equal(restore(game),false);
 assert.deepEqual(game,after);
});

test('complete, partial, duplicate and customized Seraphine stock remains identical',()=>{
 const replacements=[
  game=>game.seraphineDeck.pop(),
  game=>game.seraphineDeck.push(authoredDeck(true).find(card=>card.uid===missing[0])),
  game=>game.seraphineDeck[0].uid='custom-hero-card',
  game=>game.seraphineDeck[0].id='H006-005',
  game=>game.seraphineDeck[0]={...game.seraphineDeck[1]},
  game=>game.seraphineHand=null,
  game=>delete game.seraphine,
 ];
 const current=savedGame('current'),intermediate=savedGame('bootstrap');
 assert.equal(zones.flatMap(zone=>current[zone]).length,30);
 assert.equal(zones.flatMap(zone=>intermediate[zone]).length,29);
 assert.ok(intermediate.seraphineDeck.some(card=>card.uid==='H006-005-1'));
 assert.ok(!intermediate.seraphineDeck.some(card=>card.uid==='H006-013-1'));
 for(const zone of zones)Object.freeze(current[zone]);
 Object.freeze(current);
 const cases=[current,intermediate,...replacements.map(change=>{
  const game=savedGame();
  change(game);
  return game;
 })];
 for(const game of cases){
  const original=structuredClone(game);
  assert.equal(restore(game),false);
  assert.deepEqual(game,original);
 }
});

function soloIngress(game,pending){
 const raw=JSON.stringify({format:'ascendance-save',saveFileVersion:1,name:'Saved Campaign',state:{game,pending}});
 const continueButton={dataset:{act:'continue'}};
 const row={dataset:{save:'0'},querySelectorAll:()=>[continueButton]};
 const saveBody={querySelector:()=>({}),querySelectorAll:()=>[row]};
 const savedCampaign={game,searchChoice1061:pending,roster:['Seraphine']};
 const fields=new Map();
 const element=id=>{
  if(!fields.has(id))fields.set(id,{classList:{add(){},remove(){}}});
  return fields.get(id);
 };
 const browser={
  g:{},pLoc:null,pEnc:null,pSearch:null,skipLoc:[],skipSearch:[],localCaseAreaChoice1061:null,
  legacyAttackFollowUp1061:null,mpMode:'local',mpRoom:'',
  document:{createElement:()=>({files:[raw],click(){this.onchange()}})},
  FileReader:class{readAsText(file){this.result=file;this.onload()}},
  overlay42:()=>({querySelector:()=>saveBody,remove(){}}),read42:()=>[savedCampaign],
  current42:()=>null,clone42:structuredClone,e42:s=>s,alert:text=>{throw Error(text)},
  mpScheduleState(){},mpConnected:()=>false,render(){},log(){},stateChecksum:()=>0,$:element,
  hideScoutKitOffer1061(){},scoutKitLocalOffer1061:()=>null,restoreLocalBattlefieldAssessment1061(){},
  paintScatteredDebris1061(){},paintPackSearchChoice1061(){},
  lobbyClose(){},lobbySetMultiplayerControls(){},mpDisconnect(){},
  lobbyEl:id=>({value:({lobbyScenario:'Q001',lobbyNewHero:'Seraphine',lobbyNewMode:'solo'})[id]||''}),
  ascMasterworksDowntimeCapability1061:{activateFresh:()=>true},
  shuffle:cards=>cards,ALDRIC_CARDS:[],LYRA_CARDS:[],HERO_RUNTIME_CARDS:{},
  ENEMY_WORKBOOK_320:{},LOCS:[],WORKBOOK_DATABASE:{},ascHeroStats33628:{table:{}},
  ascStatusDefinitions33628:{rows:[]},setTimeout:()=>{},
 };
 const context=vm.createContext(browser);
 browser.window=browser;
 const functions=[
  readBetween(index,'const SERAPHINE_CARDS=','function drawSeraphineCards'),
  readBetween(index,'const ASC_STATE_VERSION=','function sanitizeSaveName'),
  readBetween(index,'function normalizeLoadedSave','function exportGameState'),
  readBetween(index,'function lobbyLoadGame','async function lobbyManageGames'),
  readBetween(index,'function lobbyBeginNew','async function lobbyLoadServerGames'),
  readBetween(index,' function render42(){',' function add42(){'),
  index.match(/^function scoutKitRoomMode1061[^\n]+$/m)[0],
  'function init(scenario,party){g={scenario,party,seraphineDeck:buildSeraphineDeck(),seraphineHand:[],seraphineDiscard:[]}}',
 ];
 vm.runInContext(functions.join('\n'),context);
 vm.runInContext(workbook,context);
 return {
  browser,continueButton,element,
  serialized:()=>JSON.parse(JSON.stringify(browser.serializableGameState())),
 };
}

test('solo file, lobby, and Continue invoke the stock repair and restore the actual pending Search',async()=>{
 const game=savedGame(),before=structuredClone(game);
 const pending={pSearch:{card:{id:'SD043',name:'Prepared Position'},hero:'Seraphine',tileKey:'0,0'}};
 for(const ingress of ['loadGameFile','lobbyLoadGame','continue']){
  const {browser,continueButton,element,serialized}=soloIngress(game,pending);
  if(ingress==='continue'){
   browser.render42();
   await continueButton.onclick();
  }else browser[ingress]();
  const restored=serialized();
  checkRestored(restored.game,before);
  assert.deepEqual(restored.pending.pSearch,pending.pSearch);
  assert.equal(element('#searchName').textContent,'Prepared Position');
  assert.deepEqual(game,before);
 }
 const withoutPending=soloIngress(game,undefined);
 withoutPending.browser.render42();
 await withoutPending.continueButton.onclick();
 checkRestored(withoutPending.serialized().game,before);

 const remote=soloIngress(game,pending);
 remote.browser.mpMode='remote';
 remote.browser.mpRoom='old-room';
 remote.browser.loadGameFile();
 assert.equal(zones.flatMap(zone=>remote.serialized().game[zone]).length,28);
});

test('the normal Begin Adventure path still builds full printed Seraphine stock',()=>{
 const {browser,serialized}=soloIngress(savedGame(),undefined);
 browser.lobbyBeginNew();
 const game=serialized().game;
 assert.equal(game.scenario,'Q001');
 assert.deepEqual(game.party,['Seraphine']);
 assert.deepEqual(game.seraphineDeck,authoredDeck(true));
 assert.equal(game.seraphineDeck.length,30);
});

async function freePort(){
 const listener=net.createServer();
 listener.listen(0,'127.0.0.1');
 await once(listener,'listening');
 const {port}=listener.address();
 listener.close();
 await once(listener,'close');
 return port;
}

test('cold room rejoin repairs exact Seraphine stock once on primary and backup restores',{timeout:30000},async()=>{
 const port=await freePort(),dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-seraphine-deck-'));
 let child,diagnostics='';
 const sockets=new Set();
 const start=async()=>{
  child=spawn(process.execPath,['server.js'],{cwd:root,env:{...process.env,PORT:String(port),
   ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
  for(const stream of [child.stdout,child.stderr])stream.on('data',data=>{diagnostics=(diagnostics+data).slice(-9000)});
  for(let attempt=0;attempt<125;attempt++){
   if(child.exitCode!==null)break;
   try{if((await fetch('http://127.0.0.1:'+port+'/health')).ok)return}catch(_){}
   await wait(25);
  }
  throw Error('Room did not start. '+diagnostics);
 };
 const stop=async()=>{
  for(const socket of sockets)socket.terminate();
  sockets.clear();
  if(child?.exitCode===null){
   const ended=once(child,'exit');
   child.kill('SIGTERM');
   await ended;
  }
 };
 const session=async(room,hero)=>{
  const socket=new WebSocket('ws://127.0.0.1:'+port+'/ws'),messages=[];
  sockets.add(socket);
  socket.on('message',raw=>{messages.push(JSON.parse(String(raw)))});
  await once(socket,'open');
  return {
   send(type,data){socket.send(JSON.stringify({room,from:hero,type,data}))},
   async get(type){
    for(let attempt=0;attempt<350;attempt++){
     const index=messages.findIndex(packet=>packet.type===type);
     if(index>=0)return messages.splice(index,1)[0].data;
     await wait(8);
    }
    throw Error(type+' missing: '+JSON.stringify(messages.map(packet=>[packet.type,packet.data?.reason]))+' '+diagnostics);
   },
   close(){socket.terminate();sockets.delete(socket)},
  };
 };
 const pending={pSearch:{card:{id:'SD043'},hero:'Seraphine',tileKey:'0,0'}};
 const rooms=['LEGACYSTOCKPRIMARY','LEGACYSTOCKBACKUP'];
 const file=name=>path.join(dir,name+'.json');
 const credentials={},savedBefore={};
 const before=savedGame();
 try{
  await start();
  for(const name of rooms){
   const owner=await session(name,'Seraphine');
   const game={...structuredClone(before),partyHeroes:['Seraphine','Aldric'],round:1,phase:'Hero Phase',
    activeHero:'Seraphine',hero:{x:0,y:0},hp:12,maxHp:12,conditions:[],heroDeck:[],heroHand:[],heroDiscard:[],
    inventory:{},equipped:{},lootDeck:[],lootDiscard:[],gold:67,pool:[],searchDeck:[],encDeck:[],
    tiles:{'0,0':{id:'L000',name:'Stonebrook',terrain:'City',enemies:[],visited:true}},
    campaign:{currentQuest:'Q001',instanceId32537:name,day:1,questStatus:{Q001:'Available'},history:[]}};
   owner.send('NEW_GAME_JOIN',{game,pending});
   credentials[name]=(await owner.get('REJOIN_CREDENTIAL')).token;
   assert.deepEqual((JSON.parse(fs.readFileSync(file(name),'utf8'))).state.game.seraphineDeck,before.seraphineDeck);
   owner.close();
  }
  await stop();
  for(const name of rooms){
   const current=JSON.parse(fs.readFileSync(file(name),'utf8'));
   assert.deepEqual(current.state.pending,pending);
   savedBefore[name]=structuredClone(current.state.game);
   current.state.resourceAuthority3310={version:'3.31.0',seq:12};
   current.state.game.resourceAuthority3310={...current.state.resourceAuthority3310};
   const backup=name.endsWith('BACKUP');
   fs.writeFileSync(file(name)+(backup?'.bak':''),JSON.stringify(current));
   if(backup)fs.writeFileSync(file(name),'broken primary');
  }
  await start();
  const rejoin=async(name)=>{
   const owner=await session(name,'Seraphine');
   owner.send('JOIN',{rejoinToken3321:credentials[name]});
   const restored=await owner.get('ROOM_STATE');
   assert.equal((await owner.get('REJOIN_CREDENTIAL')).token,credentials[name]);
   checkRestored(restored.game,savedBefore[name]);
   assert.equal(restored.game.gold,67);
   assert.deepEqual(restored.pending,pending);
   assert.equal(restored.resourceAuthority3310.seq,13);
   assert.equal(restored.game.resourceAuthority3310.seq,13);
   owner.send('REQUEST_RESOURCE_STATE',{});
   const resources=await owner.get('RESOURCE_STATE');
   assert.equal(resources.seq,13);
   assert.deepEqual(resources.resources.cards.Seraphine.deck,restored.game.seraphineDeck);
   checkRestored(JSON.parse(fs.readFileSync(file(name),'utf8')).state.game,savedBefore[name]);
   owner.close();
  };
  for(const name of rooms)await rejoin(name);
  await stop();
  await start();
  for(const name of rooms)await rejoin(name);
 }finally{
  await stop();
  fs.rmSync(dir,{recursive:true,force:true});
 }
});
