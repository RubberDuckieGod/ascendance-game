const {test,expect,devices}=require('@playwright/test');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const fs=require('node:fs');
const net=require('node:net');
const os=require('node:os');
const path=require('node:path');

async function startServer(){
 const port=await new Promise((resolve,reject)=>{
  const listener=net.createServer();
  listener.on('error',reject);
  listener.listen(0,'127.0.0.1',()=>{const port=listener.address().port;listener.close(()=>resolve(port))});
 });
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-q001-coop-'));
 const child=spawn(process.execPath,['server.js'],{
  cwd:path.resolve(__dirname,'../..'),env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe'],
 });
 const url=`http://127.0.0.1:${port}/`;
 let log='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',chunk=>{log=(log+chunk).slice(-16000)});
 async function close(){
  if(child.exitCode===null){const done=once(child,'exit');child.kill();await done}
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
 await page.waitForFunction(()=>window.ascLocationQuest33627&&window.ascPhone1074?.ready());
}
async function join(page,code,hero){
 await page.evaluate(({code,hero})=>{
  lobbySetMultiplayerControls('remote',code,hero);
  mpFreshNewGame32529=false;
  mpConnect();
 },{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}
const openActions=page=>page.locator('[data-phone-command="more"]').click();
const openQuest=page=>page.locator('#phoneQuest1074').click();
const actions=page=>page.locator('#phoneMore1074');
const quest=page=>page.locator('#ascMobileQuestOverlay33610');
const start=panel=>panel.getByRole('button',{name:'Start My Turn',exact:true});
const escort=panel=>panel.getByRole('button',{name:/Escort Villager/});
const extinguish=panel=>panel.getByRole('button',{name:/Extinguish Fire/});
const counters=page=>page.evaluate(()=>({
 rescued:g.campaign.q001.rescued,fires:g.campaign.q001.fires,
 actions:ascRoomTurn33618.state()?.actions?.[controlledHero()],
}));

test('Q001: three authenticated Heroes escort and extinguish from iPhone Quest and Actions, including a live turn handoff',async({browser})=>{
 const code='STONEBROOK3';
 const heroes=['Aldric','Lyra','Garruk'];
 const contexts=await Promise.all(heroes.map(()=>browser.newContext({...devices['iPhone 13']})));
 const pages=await Promise.all(contexts.map(context=>context.newPage()));
 const [host,lyra,garruk]=pages;
 const errors=[];
 let server;
 for(const page of pages)page.on('pageerror',error=>errors.push(error.stack||error.message));
 try{
  server=await startServer();
  await Promise.all(pages.map(page=>load(page,server.url)));
  // Start from a mid-quest room save. All three Heroes are in Stonebrook and
  // three earlier World Phases have left Fire Tokens for the party to remove.
  const checkpoint=await host.evaluate(({code,heroes})=>{
   init('Q001',heroes);lobbyClose();
   g.campaign.instanceId32537=code;
   if(!ascMasterworksDowntimeCapability1061.activateFresh(g))throw Error('Q001 must start as a fresh campaign');
   if(g.campaign.q001.fires!==0||g.campaign.q001.villagers!==4)throw Error('Unexpected fresh Q001 token counts');
   g.round=4;g.campaign.q001.fires=3;g.campaign.q001.lastWorldRound1064=3;
   const save=serializableGameState();
   save.adventureStarted32723=true;save.game.adventureStarted32723=true;
   return save;
  },{code,heroes});
  const file=path.join(server.dir,code+'.json');
  fs.writeFileSync(file,JSON.stringify({room:code,state:checkpoint}));
  for(const [index,page] of pages.entries())await join(page,code,heroes[index]);

  await openActions(host);
  await start(actions(host)).click();
  await host.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');

  // Both guests leave their screens open while Aldric is still acting.
  await openActions(lyra);
  await openQuest(garruk);
  await expect(start(actions(lyra))).toBeDisabled();
  await expect(escort(actions(lyra))).toBeDisabled();
  await expect(escort(quest(garruk))).toBeDisabled();
  await expect(escort(actions(lyra))).toHaveAccessibleDescription('Wait for Sir Aldric to finish their turn.');
  await expect(escort(quest(garruk))).toHaveAccessibleDescription('Wait for Sir Aldric to finish their turn.');

  await openQuest(host);
  await escort(quest(host)).click();
  await expect.poll(()=>counters(host)).toEqual({rescued:1,fires:3,actions:2});
  await extinguish(quest(host)).click();
  await expect.poll(()=>counters(host)).toEqual({rescued:1,fires:2,actions:1});
  await host.locator('#ascMobileQuestClose33610').click();
  await openActions(host);
  await actions(host).getByRole('button',{name:'End Turn / Hold Actions',exact:true}).click();

  // The open Actions sheet must enable Start My Turn when Aldric passes.
  await expect(start(actions(lyra))).toBeEnabled();
  await expect(escort(actions(lyra))).toBeDisabled();
  await start(actions(lyra)).click();
  await openActions(lyra);
  await escort(actions(lyra)).click();
  await expect.poll(()=>counters(lyra)).toEqual({rescued:2,fires:2,actions:2});
  await openActions(lyra);
  await extinguish(actions(lyra)).click();
  await expect.poll(()=>counters(lyra)).toEqual({rescued:2,fires:1,actions:1});
  await openActions(lyra);
  await actions(lyra).getByRole('button',{name:'End Turn / Hold Actions',exact:true}).click();

  // Garruk can claim and perform both objectives without leaving Quest.
  await start(quest(garruk)).click();
  await escort(quest(garruk)).click();
  await expect.poll(()=>counters(garruk)).toEqual({rescued:3,fires:1,actions:2});
  await extinguish(quest(garruk)).click();
  await expect.poll(()=>counters(garruk)).toEqual({rescued:3,fires:0,actions:1});
  await expect(extinguish(quest(garruk))).toBeDisabled();
  await expect(quest(garruk).getByText('No Fire Tokens remain.',{exact:true})).toBeVisible();
  await expect.poll(()=>JSON.parse(fs.readFileSync(file)).state.game.campaign.q001).toMatchObject({rescued:3,villagers:1,fires:0});

  await garruk.close();
  const restored=await contexts[2].newPage();
  restored.on('pageerror',error=>errors.push(error.stack||error.message));
  await load(restored,server.url);await join(restored,code,'Garruk');
  await expect.poll(()=>counters(restored)).toEqual({rescued:3,fires:0,actions:1});
  await openQuest(restored);
  await start(quest(restored)).click();
  await expect(escort(quest(restored))).toBeEnabled();
  await expect(extinguish(quest(restored))).toBeDisabled();
  await escort(quest(restored)).click();
  await expect.poll(()=>counters(restored)).toEqual({rescued:4,fires:0,actions:0});
  await expect(escort(quest(restored))).toBeDisabled();
  await expect.poll(()=>JSON.parse(fs.readFileSync(file)).state.game.campaign.q001).toMatchObject({rescued:4,villagers:0,fires:0});
  expect(errors).toEqual([]);
 }finally{
  await Promise.allSettled(contexts.map(context=>context.close()));
  await server?.close();
 }
});
