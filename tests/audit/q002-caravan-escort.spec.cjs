const {test,expect}=require('@playwright/test');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const fs=require('node:fs');
const net=require('node:net');
const os=require('node:os');
const path=require('node:path');

async function startServer(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-q002-caravan-'));
 const port=await new Promise((resolve,reject)=>{
  const socket=net.createServer();
  socket.on('error',reject);
  socket.listen(0,'127.0.0.1',()=>{const port=socket.address().port;socket.close(()=>resolve(port))});
 });
 const child=spawn(process.execPath,['server.js'],{
  cwd:path.resolve(__dirname,'../..'),env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe'],
 });
 const url=`http://127.0.0.1:${port}/`;
 let log='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',chunk=>{log=(log+chunk).slice(-40000)});
 async function close(){
  if(child.exitCode===null){const ended=once(child,'exit');child.kill();await ended}
  fs.rmSync(dir,{recursive:true,force:true});
 }
 try{
  await expect.poll(async()=>{
   if(child.exitCode!==null)throw Error(log);
   try{return (await fetch(url+'health')).ok}catch(_){return false}
  },{timeout:15000}).toBe(true);
  return {dir,url,close};
 }catch(error){await close();throw error}
}

async function load(page,url){
 await page.goto(url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascMasterworksDowntimeCapability1061);
}

async function join(page,code,hero){
 await page.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpFreshNewGame32529=false;mpConnect()},{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}

test('Q002 Caravan: real room reveal, travel and paid Wagon escort with Goblins present survives reconnect',async({browser})=>{
 const server=await startServer();
 const ownerContext=await browser.newContext({viewport:{width:1440,height:1000}});
 const peerContext=await browser.newContext({viewport:{width:1440,height:1000}});
 const code='Q002ESCORT';
 const errors=[];
 try{
  const owner=await ownerContext.newPage(),peer=await peerContext.newPage();
  for(const page of [owner,peer])page.on('pageerror',error=>errors.push(error.message));
  await Promise.all([owner,peer].map(page=>load(page,server.url)));
  const checkpoint=await owner.evaluate(code=>{
   init('Q002',['Aldric','Lyra']);lobbyClose();
   g.campaign.instanceId32537=code;
   if(!ascMasterworksDowntimeCapability1061.activateFresh(g))throw Error('Q002 must start as a fresh campaign');
   const caravan=g.pool.find(tile=>tile.id==='L047');
   if(!caravan||!legal(caravan,g.hero).length)throw Error('Expected the authored Caravan to fit adjacent to Stonebrook');
   g.pool=[caravan,...g.pool.filter(tile=>tile!==caravan)];
   const save=serializableGameState();
   save.adventureStarted32723=true;save.game.adventureStarted32723=true;
   return save;
  },code);
  const file=path.join(server.dir,code+'.json');
  fs.writeFileSync(file,JSON.stringify({room:code,state:checkpoint}));
  await join(owner,code,'Aldric');await join(peer,code,'Lyra');
  expect(await owner.evaluate(()=>g.campaign.q002.wagons)).toEqual([]);
  await owner.evaluate(()=>ascRoomTurn33618.claim());
  await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');

  await owner.locator('#explore').click();
  await owner.waitForFunction(()=>pLoc?.id==='L047');
  await owner.locator('#placements button').first().click();
  for(const page of [owner,peer])await page.waitForFunction(()=>g.campaign.q002.wagons.length===2);
  const caravanKey=await owner.evaluate(()=>Object.keys(g.tiles).find(key=>g.tiles[key].id==='L047'));
  const escort=owner.locator('#q002MoveWagon');
  await expect(escort).toBeDisabled();
  expect(await owner.evaluate(()=>heroActionCount('Aldric'))).toBe(2);

  await owner.locator(`.tile[data-key="${caravanKey}"] .tname`).click();
  await owner.waitForFunction(key=>{const p=heroPos('Aldric');return p.x+','+p.y===key},caravanKey);
  expect(await owner.evaluate(key=>livingEnemies(g.tiles[key]).map(enemy=>enemy.name),caravanKey)).toEqual(['Goblin Raider','Goblin Raider','Goblin Scout']);
  expect(await owner.evaluate(()=>heroActionCount('Aldric'))).toBe(1);
  await expect(escort).toBeEnabled();

  await escort.click();
  const wagonChoice=owner.getByRole('dialog',{name:'Choose a Wagon to escort',exact:true});
  await expect(wagonChoice.getByRole('button',{name:'Wagon 2',exact:true})).toBeEnabled();
  await wagonChoice.getByRole('button',{name:'Wagon 1',exact:true}).click();
  const publicState=page=>page.evaluate(()=>({wagons:g.campaign.q002.wagons,actions:ascRoomTurn33618.state()?.actions?.Aldric}));
  const [x,y]=caravanKey.split(',').map(Number);
  const expected={actions:0,wagons:[{id:1,x:0,y:0,supply:3,rescued:true,destroyed:false},{id:2,x,y,supply:3,rescued:false,destroyed:false}]};
  for(const page of [owner,peer])await expect.poll(()=>publicState(page)).toEqual(expected);
  await expect.poll(()=>JSON.parse(fs.readFileSync(file)).state.game.campaign.q002.wagons).toEqual(expected.wagons);

  await owner.close();
  const restored=await ownerContext.newPage();restored.on('pageerror',error=>errors.push(error.message));
  await load(restored,server.url);await join(restored,code,'Aldric');
  await expect.poll(()=>publicState(restored)).toEqual(expected);
  expect(errors).toEqual([]);
 }finally{await Promise.all([ownerContext.close(),peerContext.close()]);await server.close()}
});
