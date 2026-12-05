'use strict';
const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises');
const net=require('node:net');
const os=require('node:os');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {once}=require('node:events');

const direction='E',destination='1,0';
const original=['L009','L003','L004','L049'];
const top=original.slice(0,2);
const drawn='L003';
let server;

test.beforeAll(async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-scout-tracking-map-'));
 const listener=net.createServer().listen(0,'127.0.0.1');
 await once(listener,'listening');
 const {port}=listener.address();
 await new Promise(resolve=>listener.close(resolve));
 const child=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let log='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',chunk=>{log=(log+chunk).slice(-10000)});
 server={dir,child,url:`http://127.0.0.1:${port}/`};
 await expect.poll(async()=>{
  if(child.exitCode!==null)throw Error(log);
  try{return (await fetch(server.url+'health')).ok}catch{return false}
 },{timeout:15000}).toBe(true);
});

test.afterAll(async()=>{
 if(!server)return;
 if(server.child.exitCode===null&&server.child.signalCode===null){
  const ended=once(server.child,'exit');
  server.child.kill('SIGTERM');
  await ended;
 }
 await fs.rm(server.dir,{recursive:true,force:true});
});

async function ready(page){
 await page.waitForFunction(()=>window.ascScoutTrackingMapRuntime1061&&window.ascEnemyRuntime1074?.ready());
}

async function open(page){
 page.on('dialog',dialog=>dialog.message().startsWith('Name this save game:')?
  dialog.accept('Paid Scout Tracking Map'):dialog.dismiss());
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await ready(page);
}

function observe(page){
 const packets=[];
 page.on('websocket',socket=>{
  socket.on('framereceived',({payload})=>{
   const packet=JSON.parse(String(payload));
   if(['EXPLORATION_COMMAND_ACK','EXPLORATION_COMMAND_REJECTED','EXPLORATION_STATE','ROOM_STATE','ADVENTURE_RESUME','STATE'].includes(packet.type))
    packets.push(packet);
  });
 });
 return packets;
}

async function fixture(page,{room=false,actions=2}={}){
 return page.evaluate(({ids,room,actions})=>{
  init('Q003',room?['Aldric','Lyra']:['Aldric']);
  lobbySetMultiplayerControls('local','TRACKINGMAPFIXTURE','Aldric');
  lobbyClose();
  const origin=g.tiles['0,0'];
  Object.assign(origin,{enemies:[],visited:true,revealResolved:true,enc:false,edges:{N:1,E:1,S:1,W:1},can:['Forest','Ruins','Road']});
  g.pool=ids.map(id=>({...structuredClone(LOCS.find(tile=>tile.id===id)),enemies:[]}));
  g.phase='Hero Phase';g.round=3;g.activeHero='Aldric';g.actions=actions;g.attackOnlyActions=0;
  ensureLootState();
  const copyCount=g.lootDeck.filter(id=>id==='LT076').length;
  if(copyCount!==1)throw Error('Expected one physical Scout Tracking Map in the fresh Loot Deck.');
  // This fixture transfers the printed copy. It establishes preowned use, without claiming acquisition proof.
  g.lootDeck.splice(g.lootDeck.indexOf('LT076'),1);
  addInventoryItem('Aldric','LT076','loot',1);
  g.lootDiscard=[];g.explorationDiscard3304=[];
  render();
  const save=serializableGameState();
  save.adventureStarted32723=true;save.game.adventureStarted32723=true;
  if(room){
   save.game.roomAuthority3300={version:'3.36.21',round:3,phase:'Hero Phase',turnHero:'Aldric',
    started:{Aldric:true,Lyra:false},actions:{Aldric:actions,Lyra:0},startSeqByHero:{Aldric:1,Lyra:0},
    passed:{Aldric:false,Lyra:false},activationSeq:1,seq:4};
   save.explorationAuthority3305={version:'3.30.7',seq:1,pendingByHero:{}};
  }
  return save;
 },{ids:original,actions,room});
}

function progress(){
 return {round:g.round,actions:g.actions,map:countInventoryItem('Aldric','LT076'),
  stock:g.lootDeck.filter(id=>id==='LT076').length,lootDiscard:[...g.lootDiscard],
  locationDiscard:(g.explorationDiscard3304||[]).map(tile=>tile.id),pool:g.pool.map(tile=>tile.id),placed:g.tiles['1,0']?.id??null};
}
const read=page=>page.evaluate(progress);
const orderButtons=page=>page.locator('#locDraw [data-scout-tracking-map-order]');
const placements=page=>page.locator('#placements').getByRole('button',{name:/^Place /});

async function selectEdge(page){
 await expect(page.locator('#locDraw [data-scout-tracking-map-direction]')).toHaveCount(4);
 await expect(orderButtons(page)).toHaveCount(0);
 await page.locator(`#locDraw [data-scout-tracking-map-direction="${direction}"]`).click();
}

async function expectOrder(page){
 await expect(orderButtons(page)).toHaveCount(2);
 const names=page.locator('#locDraw [data-scout-tracking-map-cards] li');
 await expect(names).toHaveText([/^L009.*Rocky Pass$/, /^L003.*Woodland Clearing$/]);
 await expect(page.locator('#locDraw [data-scout-tracking-map-cancel]')).toHaveCount(0);
}

async function chooseOrder(page,label){
 await page.locator('#locDraw').getByRole('button',{name:label,exact:true}).click();
 await page.waitForFunction(({id,edge})=>pLoc?.id===id&&pLoc.scoutTrackingMapDirection1061===edge,{id:drawn,edge:direction});
 await expect(placements(page).first()).toBeVisible();
 expect((await placements(page).allTextContents()).every(text=>text.startsWith(`Place ${direction} ·`))).toBe(true);
}

async function place(page){
 await placements(page).first().click();
 await page.waitForFunction(({destination,id})=>!pLoc&&g.tiles[destination]?.id===id,{destination,id:drawn});
}

async function join(page,code,hero){
 await page.evaluate(({code,hero})=>{
  lobbySetMultiplayerControls('remote',code,hero);
  mpFreshNewGame32529=false;
  mpConnect();
 },{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}

test('LT076 solo pays once, saves the two-card order and reverses a normal Explore from the selected edge',async({page})=>{
 await open(page);
 await fixture(page);
 const before=await read(page);
 expect(before).toMatchObject({round:3,actions:2,map:1,stock:0,lootDiscard:[],locationDiscard:[],pool:original,placed:null});
 expect(await page.evaluate(direction=>g.pool.slice(0,3).map(tile=>legal(tile,activePos()).some(row=>row.dir===direction)),direction))
  .toEqual([false,true,true]);

 await page.locator('#inventoryBtn').click();
 await page.locator('#materialsList .invCard').filter({hasText:'Scout Tracking Map'})
  .getByRole('button',{name:'Explore with Scout Tracking Map',exact:true}).click();
 await expect(page.locator('#locDraw [data-scout-tracking-map-cancel]')).toBeVisible();
 await page.locator('#locDraw [data-scout-tracking-map-cancel]').click();
 expect(await read(page)).toEqual(before);

 await page.locator('#exploreTrackingMap1061').click();
 await selectEdge(page);
 await expectOrder(page);
 const paid={...before,actions:1,map:0,lootDiscard:['LT076']};
 expect(await read(page)).toEqual(paid);

 const downloadPromise=page.waitForEvent('download');
 await page.locator('button[onclick="saveGameFile()"]').click();
 const downloaded=await downloadPromise;
 const file=await downloaded.path();
 const saved=JSON.parse(await fs.readFile(file,'utf8'));
 expect(saved.state.pending.scoutTrackingMap1061).toMatchObject({hero:'Aldric',direction,options:top.map(id=>({id}))});
 expect(saved.state.game.lootDiscard).toEqual(['LT076']);
 await page.reload({waitUntil:'domcontentloaded'});
 await ready(page);
 await page.evaluate(()=>{lobbySetMultiplayerControls('local','TRACKINGMAPFIXTURE','Aldric');lobbyClose()});
 const filePromise=page.waitForEvent('filechooser');
 await page.locator('button[onclick="loadGameFile()"]').click();
 await (await filePromise).setFiles(file);
 await expectOrder(page);
 expect(await read(page)).toEqual(paid);

 await chooseOrder(page,'Reverse order');
 expect(await read(page)).toEqual({...paid,pool:['L009','L004','L049']});
 expect(await page.evaluate(()=>skipLoc.map(tile=>tile.id))).toEqual([]);
 await place(page);
 expect(await read(page)).toEqual({...paid,pool:['L009','L004','L049'],placed:drawn});
});

test('LT076 room privately resumes a paid order and keeps the skipped card after its connected placement',async({browser})=>{
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try{
  const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
  const ownerPackets=observe(owner),peerPackets=observe(peer);
  await Promise.all([open(owner),open(peer)]);
  const code='TRACKINGMAP'+Date.now(),file=path.join(server.dir,code+'.json');
  const save=await fixture(owner,{room:true,actions:1});
  await fs.writeFile(file,JSON.stringify({room:code,state:save}));
  await join(owner,code,'Aldric');await join(peer,code,'Lyra');
  await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  const before=await read(owner);
  expect(before).toMatchObject({actions:1,map:1,stock:0,pool:original,lootDiscard:[],locationDiscard:[]});

  await owner.locator('#exploreTrackingMap1061').click();
  await selectEdge(owner);
  await expectOrder(owner);
  const findOpen=()=>ownerPackets.find(packet=>packet.type==='EXPLORATION_COMMAND_ACK'&&packet.data?.op==='EXPLORE_MAP_START_1061');
  await expect.poll(()=>findOpen()?.data?.exploration?.pendingByHero?.Aldric?.scoutTrackingMapChoice1061).toMatchObject({
   token:expect.any(String),options:top.map(id=>({id}))
  });
  const choice=findOpen().data.exploration.pendingByHero.Aldric.scoutTrackingMapChoice1061;
  const offset=peerPackets.length;
  await peer.evaluate(()=>mpSend('REQUEST_EXPLORATION_STATE',{}));
  await expect.poll(()=>peerPackets.slice(offset).find(packet=>packet.type==='EXPLORATION_STATE')?.data?.pendingByHero?.Aldric)
   .toMatchObject({kind:'scoutTrackingMap1061',hero:'Aldric'});
  expect(JSON.stringify(peerPackets)).not.toContain(choice.token);
  await expect(orderButtons(peer)).toHaveCount(0);

  const paid={...before,actions:0,map:0,lootDiscard:['LT076']};
  await expect.poll(()=>read(owner)).toEqual(paid);
  await expect.poll(()=>read(peer)).toEqual(paid);
  await owner.reload({waitUntil:'domcontentloaded'});
  await ready(owner);
  await join(owner,code,'Aldric');
  await expectOrder(owner);
  expect(await read(owner)).toEqual(paid);
  expect(await owner.evaluate(()=>ascRoomTurn33618.state()?.turnHero)).toBe('Aldric');

  await chooseOrder(owner,'Keep order');
  expect(await owner.evaluate(()=>skipLoc.map(tile=>tile.id))).toEqual(['L009']);
  await place(owner);
  await expect.poll(async()=>{
   const state=await read(peer);
   return {...state,pool:state.pool.sort()};
  }).toEqual({...paid,pool:['L004','L009','L049'],placed:drawn});
  const stored=JSON.parse(await fs.readFile(file,'utf8')).state.game;
  expect(stored.lootDiscard).toEqual(['LT076']);
  expect(stored.tiles[destination].id).toBe(drawn);
  expect(stored.pool.map(tile=>tile.id).sort()).toEqual(['L004','L009','L049']);
  await expect(orderButtons(peer)).toHaveCount(0);
 }finally{
  await Promise.all(contexts.map(context=>context.close()));
 }
});
