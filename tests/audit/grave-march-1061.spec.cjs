'use strict';

const {test,expect}=require('@playwright/test');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const {randomUUID}=require('node:crypto');
const fs=require('node:fs/promises'),net=require('node:net'),os=require('node:os'),path=require('node:path');

let server;
test.beforeAll(async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-native-grave-march-'));
 const listener=net.createServer().listen(0,'127.0.0.1');
 await once(listener,'listening');
 const port=listener.address().port;
 await new Promise(resolve=>listener.close(resolve));
 const child=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let output='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',data=>{output=(output+data).slice(-10000)});
 server={dir,child,url:'http://127.0.0.1:'+port+'/'};
 await expect.poll(async()=>{
  if(child.exitCode!==null)throw Error(output);
  try{return(await fetch(server.url+'health')).ok}catch{return false}
 },{timeout:15000}).toBe(true);
});
test.afterAll(async()=>{
 if(!server)return;
 if(server.child.exitCode===null){const done=once(server.child,'exit');server.child.kill();await done}
 await fs.rm(server.dir,{recursive:true,force:true});
});

async function open(page,reload=false){
 if(reload)await page.reload({waitUntil:'domcontentloaded'});
 else await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascHealingSummons33627&&window.ascStatus33627?.ready()&&
  window.ascBattlefieldSupportRuntime1071?.ready()&&window.ascRoomTurn33618);
}
async function join(page,code,hero){
 await page.evaluate(({code,hero})=>{
  lobbySetMultiplayerControls('remote',code,hero);
  mpFreshNewGame32529=false;
  if(!mpConnected())mpConnect();
 },{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}
function seed(online){
 const hero='Mordren';
 init('Q003',[hero,'Aldric']);
 const source=g.tiles['0,0'];
 const tile=(id,name,edges,details={})=>({...structuredClone(source),id,name,edges,enemies:[],enc:false,traits:[],
  terrain:'Road',revealed:true,visited:true,revealResolved:true,special:'None.',ongoing:'None.',reveal:'None.',...details});
 // Stonebrook has a normal first entry without a Travel Encounter.
 g.tiles={
  '0,0':tile('L001','March origin',{E:true,S:true,N:true}),
  '1,0':tile('L000','Stonebrook',{W:true,E:true},{visited:false}),
  '2,0':tile('L003','Two-hop clearing',{W:true}),
  '0,1':tile('L004','Blocked crossing',{N:true}),
  '0,-1':tile('L002','Unrevealed woods',{S:true},{revealed:false,faceDown:true,visited:false}),
  '-1,0':tile('L013','Unconnected ally site',{E:true}),
 };
 g.blockedConnections={'0,0>0,1':true};
 g.xp[hero]=200;refreshHeroLevels();
 if(g.levels[hero]!==2||ascBattlefieldSupport1071.maxBones(g)!==2)throw Error('Mordren must earn his two-Servant level.');
 const mordren=runtimeHeroState(hero),cards=[...mordren.hand,...mordren.deck,...mordren.discard];
 const copies=cards.filter(card=>card.id==='H014-010');
 if(copies.length!==2||copies[0].uid===copies[1].uid)throw Error('Expected two distinct physical Grave March cards.');
 Object.assign(mordren,{x:0,y:0,actions:3,conditions:[],hand:copies,
  deck:cards.filter(card=>card.id!=='H014-010'),discard:[]});
 Object.assign(g,{round:3,phase:'Hero Phase',activeHero:hero,turnHero:hero,adventureStarted32723:true,
  actions:2,hero:{x:-1,y:0},heroCreatedPieces3294:[],heroCreatedPiecesMigrated3294:true,
  asc329:{bone:{},totem:{},used:{},turn:{},round:{}}});
 g.campaign.downtime=false;
 g.campaign.instanceId32537=crypto.randomUUID();
 for(let index=0;index<2;index++)
  if(!ascBattlefieldSupport1071.place(g,'0,0'))throw Error('Expected a living Servant at Mordren’s origin.');
 ascBattlefieldSupport1071.damage(g,ascBattlefieldSupport1071.pieces(g)[0].id,1);
 if(online)g.roomAuthority3300={version:'3.36.21',round:3,phase:'Hero Phase',turnHero:hero,seq:4,activationSeq:1,
  started:{Mordren:true,Aldric:false},actions:{Mordren:3,Aldric:2},startSeqByHero:{Mordren:1,Aldric:0},
  passed:{Mordren:false,Aldric:false}};
 else lobbySetMultiplayerControls('local','','Mordren');
 lobbyClose();render();
 const state=serializableGameState();
 state.adventureStarted32723=true;state.game.adventureStarted32723=true;
 state.explorationAuthority3305={version:'3.30.7',seq:1,pendingByHero:{}};
 return state;
}
function snapshot(game=g){
 const hero=game.heroRuntimeStates.Mordren;
 return {round:game.round,level:game.levels.Mordren,
  position:[hero.x,hero.y],actions:hero.actions,hand:hero.hand.map(row=>row.uid),discard:hero.discard.map(row=>row.uid),
  ally:{position:[game.hero.x,game.hero.y],hp:game.hp,actions:game.actions},
  servants:game.heroCreatedPieces3294.filter(piece=>piece.type==='bone'&&piece.owner==='Mordren')
   .map(({id,locationKey,hp})=>({id,locationKey,hp})),
  counts:game.asc329.bone,visited:!!game.tiles['1,0'].visited,entry:game.healingEntries33627?.Mordren?.tileKey??null};
}
function watch(page){
 let destination=null,follower=null;
 const prompts=[],requests=[],responses=[];
 page.on('dialog',dialog=>{
  if(dialog.type()!=='prompt')return dialog.dismiss();
  const message=dialog.message();
  if(!message.startsWith('Grave March:'))return dialog.dismiss();
  prompts.push(message);
  const sought=message.includes('choose a Bone Servant')?follower:destination;
  const row=sought&&message.split('\n').find(line=>line.includes(sought));
  const answer=row?.match(/^\s*(\d+)\./)?.[1];
  return answer?dialog.accept(answer):dialog.dismiss();
 });
 page.on('websocket',socket=>{
  for(const [direction,record] of [['framesent',requests],['framereceived',responses]])
   socket.on(direction,({payload})=>{
    let packet;
    try{packet=JSON.parse(String(payload))}catch{return}
    if(direction==='framesent'&&packet.type==='MECHANICS_COMMAND'&&
       (packet.data?.cardId==='H014-010'||packet.data?.op==='CARD_ENTRY_COMPLETE'))record.push(packet.data);
    if(direction==='framereceived'&&/^MECHANICS_COMMAND_(ACK|REJECTED)$/.test(packet.type))
     record.push({type:packet.type,data:packet.data});
   });
 });
 return {prompts,requests,responses,select:(next,toFollow=null)=>{destination=next;follower=toFollow}};
}
async function receipt(wire,cardUid){
 const request=()=>wire.requests.find(packet=>packet.cardUid===cardUid);
 await expect.poll(request).toBeTruthy();
 const command=request(),response=()=>wire.responses.find(packet=>packet.data?.id===command.id);
 await expect.poll(response).toBeTruthy();
 expect(response().type,response().data.reason).toBe('MECHANICS_COMMAND_ACK');
 return {command,result:response().data.result};
}

for(const online of [false,true])test(`${online?'Room':'Solo'}: Grave March moves the exact chosen Servant and allows moving alone`,async({browser},info)=>{
 const contexts=await Promise.all(Array.from({length:online?2:1},()=>browser.newContext()));
 const pages=await Promise.all(contexts.map(context=>context.newPage())),[owner,peer]=pages,wire=watch(owner);
 try{
  await Promise.all(pages.map(page=>open(page)));
  const state=await owner.evaluate(seed,online),code='GRAVEMARCH'+randomUUID().slice(0,8).toUpperCase();
  const saveFile=path.join(server.dir,code+'.json');
  if(peer){
   await fs.writeFile(saveFile,JSON.stringify({room:code,state}));
   await join(owner,code,'Mordren');await join(peer,code,'Aldric');
   await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Mordren');
  }
  const read=page=>page.evaluate(snapshot);
  const before=await read(owner),[first,second]=before.hand,[wounded,chosen]=before.servants;
  expect(before).toMatchObject({round:3,level:2,position:[0,0],actions:3,ally:{position:[-1,0]},discard:[],
   servants:[{locationKey:'0,0',hp:1},{locationKey:'0,0',hp:2}],counts:{'0,0':2},visited:false,entry:null});
  const cards=owner.locator('#runtimeHeroHand').getByRole('button',{name:'Grave March · 1',exact:true});
  await expect(cards).toHaveCount(2);
  await cards.nth(1).click();
  await expect.poll(()=>wire.prompts.length).toBe(1);
  expect(wire.prompts[0]).toContain('Stonebrook');
  for(const excluded of ['Two-hop clearing','Blocked crossing','Unrevealed woods','Unconnected ally site'])
   expect(wire.prompts[0]).not.toContain(excluded);
  for(const page of pages)expect(await read(page)).toEqual(before);

  wire.select('Stonebrook');
  await cards.nth(1).click();
  await expect.poll(()=>wire.prompts.length).toBe(3);
  for(const option of ['Leave every Bone Servant here','1 / 2 Health','2 / 2 Health'])
   expect(wire.prompts[2]).toContain(option);
  for(const page of pages)expect(await read(page)).toEqual(before);
  expect(wire.requests).toEqual([]);

  wire.select('Stonebrook','2 / 2 Health');
  await cards.nth(1).click();
  const attended={...before,position:[1,0],actions:2,hand:[first],discard:[second],
   servants:[wounded,{...chosen,locationKey:'1,0'}],counts:{'0,0':1,'1,0':1},visited:true};
  for(const page of pages)await expect.poll(()=>read(page)).toEqual(attended);
  const receipts=[];
  if(peer){
   const moved=await receipt(wire,second);
   expect(moved.command).toMatchObject({op:'PLAY_HEAL_SUMMON',hero:'Mordren',cardId:'H014-010',cardUid:second,
    tileKey:'1,0',pieceId:chosen.id});
   expect(moved.result).toMatchObject({cardId:'H014-010',cardUid:second,cost:1,moved:['Mordren'],
    entryReceipt:{id:expect.any(String),actor:'Mordren',tileKey:'1,0'},
    servant:{id:chosen.id,from:'0,0',to:'1,0',hp:2}});
   expect(wire.requests).toContainEqual(expect.objectContaining({op:'CARD_ENTRY_COMPLETE',entryId:moved.result.entryReceipt.id,
    tileKey:'1,0'}));
   receipts.push(moved);
  }

  wire.select('March origin','Leave every Bone Servant here');
  await cards.click();
  const alone={...attended,position:[0,0],actions:1,hand:[],discard:[second,first]};
  for(const page of pages)await expect.poll(()=>read(page)).toEqual(alone);
  if(peer){
   const declined=await receipt(wire,first);
   expect(declined.command).toMatchObject({op:'PLAY_HEAL_SUMMON',hero:'Mordren',cardUid:first,tileKey:'0,0',pieceId:null});
   expect(declined.result).toMatchObject({cardId:'H014-010',cardUid:first,cost:1,moved:['Mordren'],entryReceipt:null});
   expect(declined.result.servant).toBeUndefined();
   receipts.push(declined);
   const disk=JSON.parse(await fs.readFile(saveFile,'utf8')).state.game;
   expect(snapshot(disk)).toEqual(alone);
   await open(owner,true);await join(owner,code,'Mordren');
  }else{
   const save=await owner.evaluate(()=>buildSaveFile('Grave March'));
   expect(snapshot(save.state.game)).toEqual(alone);
   await open(owner,true);
   await owner.evaluate(payload=>{applyLoadedSave(payload);lobbyClose()},save);
  }
  await expect.poll(()=>read(owner)).toEqual(alone);
  await info.attach('grave-march-move-and-exact-companion',{body:JSON.stringify({before,attended,alone,prompts:wire.prompts,receipts},null,2),
   contentType:'application/json'});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});
