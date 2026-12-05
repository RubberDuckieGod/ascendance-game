'use strict';
const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises');
const net=require('node:net');
const os=require('node:os');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {once}=require('node:events');

let server;
test.beforeAll(async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-morningstar-snare-'));
 const listener=net.createServer().listen(0,'127.0.0.1');
 await once(listener,'listening');
 const {port}=listener.address();
 await new Promise(resolve=>listener.close(resolve));
 const url=`http://127.0.0.1:${port}/`;
 const child=spawn(process.execPath,['--preserve-symlinks','server.js'],{cwd:path.resolve(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let log='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',chunk=>{log=(log+chunk).slice(-10000)});
 server={url,dir,child};
 await expect.poll(async()=>{
  if(child.exitCode!==null)throw Error(log);
  try{return (await fetch(url+'health')).ok}catch{return false}
 },{timeout:15000}).toBe(true);
});
test.afterAll(async()=>{
 if(!server)return;
 const {child,dir}=server;
 if(child.exitCode===null&&child.signalCode===null){
  const ended=once(child,'exit');child.kill('SIGTERM');await ended;
 }
 await fs.rm(dir,{recursive:true,force:true});
});

async function open(page,wire){
 page.on('dialog',dialog=>dialog.dismiss());
 page.on('websocket',socket=>{
  for(const event of ['framesent','framereceived'])socket.on(event,frame=>{
   let packet;try{packet=JSON.parse(frame.payload)}catch{return}
   if(packet.data?.snareDivineResolve1061||packet.data?.divineResolve||packet.data?.op==='PLACE_SNARE'||
      ['ROUND_RESOLVE_REJECTED','ENEMY_CHOICE_REJECTED1074'].includes(packet.type))wire.push(packet);
  });
 });
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascPhaseSync33625?.ready()&&window.ascSnare33622);
}
function seed(room){
 init('Q013',room?['Rowan','Aldric']:['Rowan']);lobbyClose();
 lobbySetMultiplayerControls('local','SNARE-MORNINGSTAR-SOLO','Rowan');
 g.campaign.instanceId32537='native-morningstar-snare';
 Object.assign(g,{activeHero:'Rowan',turnHero:'Rowan',phase:'Hero Phase',round:1,actions:0,
  hero:{x:0,y:0},heroHand:[],heroDeck:[],heroDiscard:[],conditions:[],adventureLog:[]});
 const tiles=['L052','L053','L054'].map(id=>g.pool.find(tile=>tile.id===id));
 if(tiles.some(tile=>!tile))throw Error('Missing printed Valewatch Locations.');
 g.tiles=Object.fromEntries(tiles.map((tile,index)=>[`${index},0`,{...tile,
  edges:index===0?{E:true}:index===1?{W:true,E:true}:{W:true},enc:false,revealed:true,visited:true,revealResolved:true,enemies:[]}]));
 const stock=g.equipmentDecks.Rare,index=stock.indexOf('EQ024');
 if(index===-1)throw Error('Missing the printed Rare Morningstar.');
 stock.splice(index,1);addInventoryItem('Rowan','EQ024','equipment',1);equipInventoryItem('Rowan','equipment:EQ024');
 if(g.equipped.Rowan.Weapon!=='EQ024')throw Error('The physical Morningstar failed to equip.');
 const actor=ascStatusRules33627.body(g,'Rowan'),card=HERO_RUNTIME_CARDS.Rowan.find(card=>card.id==='H005-009');
 Object.assign(actor,{x:0,y:0,hp:4,actions:3,conditions:[],hand:[{...card,uid:'native-snare-card'}],
  deck:actor.deck.filter(card=>card.id!=='H005-009'),discard:[]});
 const token='native-morningstar-snare-crypt';
 g.activeEncounter320={id:'EN039',name:'Gravebound Patrol',token,origin:{x:2,y:0}};
 g.tiles['2,0'].enemies=[{...encounterEnemy320('E040'),enemyUid1074:'snared-crypt-enemy',hp:2,encounterToken:token}];
 if(room){
  g.adventureStarted32723=true;
  g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:'Rowan',
   started:{Rowan:true,Aldric:false},actions:{Rowan:3,Aldric:0},startSeqByHero:{Rowan:1,Aldric:0},
   passed:{Rowan:false,Aldric:false},activationSeq:1,seq:4};
 }
 render();
 const state=serializableGameState();if(room)state.adventureStarted32723=true;
 return state;
}
function view(){
 const h=ascStatusRules33627.body(g,'Rowan');
 return {round:g.round,phase:g.phase,hp:h.hp,actions:h.actions,weapon:g.equipped.Rowan?.Weapon,trap:g.tiles['1,0']?.snare32526||null,
  enemies:Object.values(g.tiles).flatMap(tile=>(tile.enemies||[]).map(enemy=>({uid:enemy.enemyUid1074,id:enemy.roomEnemyId3301,hp:enemy.hp}))),
  uses:g.divineResolve1061||[],discard:h.discard?.filter(card=>card.uid==='native-snare-card').length||0,
  log:g.adventureLog.slice(0,12)};
}
async function join(page,room,hero){
 await page.evaluate(({room,hero})=>{lobbySetMultiplayerControls('remote',room,hero);mpFreshNewGame32529=false;mpConnect()},{room,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}
async function pass(page){
 const button=page.locator('#pass32521');await expect(button).toBeEnabled();await button.click();
}
for(const online of [false,true])test(`Morningstar recovers when a moving Undead dies on a paid Set Snare in ${online?'two-client play':'solo play'}`,async({browser},info)=>{
 const contexts=await Promise.all(Array.from({length:online?2:1},()=>browser.newContext()));
 const [rowan,peer]=await Promise.all(contexts.map(context=>context.newPage())),wire=[];
 try{
  await Promise.all([rowan,peer].filter(Boolean).map(page=>open(page,wire)));
  const state=await rowan.evaluate(seed,online),room=`MORNINGSTARSNARE${Date.now()}`;
  if(peer){
   await fs.writeFile(path.join(server.dir,room+'.json'),JSON.stringify({room,state}));
   await join(rowan,room,'Rowan');await join(peer,room,'Aldric');
  }
  const before=await rowan.evaluate(view);
  expect(before).toMatchObject({round:1,hp:4,actions:3,weapon:'EQ024',trap:null,uses:[]});
  expect(before.enemies).toHaveLength(1);
  await rowan.locator('#runtimeHeroHand').getByRole('button',{name:/Set Snare/}).click();
  const observer=peer||rowan;
  await expect.poll(()=>observer.evaluate(view)).toMatchObject({hp:4,actions:2,trap:{owner:'Rowan'},discard:1,uses:[]});
  const armed=await observer.evaluate(view);
  await pass(rowan);
  if(peer){
   await peer.evaluate(()=>ascRoomTurn33618.claim());
   await peer.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
   await pass(peer);
  }
  await expect.poll(()=>observer.evaluate(view),{timeout:20000}).toMatchObject({round:2,hp:6,trap:null,discard:1,enemies:[]});
  const complete=await observer.evaluate(view);
  expect(complete.uses).toHaveLength(1);
  expect(complete.log.some(line=>line.includes('suffers 2 damage and gains Rooted'))).toBe(true);
  if(peer){
   const entry=wire.find(packet=>packet.data?.snareDivineResolve1061)?.data.snareDivineResolve1061;
   expect(entry).toEqual({snareId:armed.trap.id,enemyId:before.enemies[0].id,beforeHp:2,tileKey:'1,0',route:['2,0','1,0']});
   const receipt=wire.find(packet=>packet.type==='ENEMY_CHOICE_RESULT1074'&&packet.data?.divineResolve)?.data.divineResolve;
   expect(receipt).toEqual({hero:'Rowan',enemyId:before.enemies[0].id,used:true,heal:2,encounter:complete.uses[0]});
   await rowan.reload({waitUntil:'domcontentloaded'});await join(rowan,room,'Rowan');
   await expect.poll(()=>rowan.evaluate(view)).toMatchObject({round:2,hp:6,trap:null,enemies:[],uses:complete.uses});
  }
 }catch(error){
  const views=await Promise.all([rowan,peer].filter(Boolean).map(page=>page.evaluate(view).catch(()=>null)));
  await info.attach('Set Snare and Divine Resolve',{body:JSON.stringify({wire,views}),contentType:'application/json'});
  throw error;
 }finally{await Promise.all(contexts.map(context=>context.close()))}
});
