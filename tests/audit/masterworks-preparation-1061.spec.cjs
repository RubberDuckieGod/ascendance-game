const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
const {tmpdir}=require('node:os');
const path=require('node:path');
const net=require('node:net');
const {spawn}=require('node:child_process');
const {once}=require('node:events');

async function isolatedServer(){
 const dir=fs.mkdtempSync(path.join(tmpdir(),'asc-masterworks-prep-'));
 const port=await new Promise((resolve,reject)=>{
  const listener=net.createServer();listener.on('error',reject);
  listener.listen(0,'127.0.0.1',()=>{const selected=listener.address().port;listener.close(()=>resolve(selected))});
 });
 const url=`http://127.0.0.1:${port}/`;
 const child=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'../..'),env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let output='';for(const stream of [child.stdout,child.stderr])stream.on('data',data=>{output=(output+data).slice(-15000)});
 async function close(){
  if(child.exitCode===null){const ended=once(child,'exit');child.kill('SIGTERM');await ended}
  fs.rmSync(dir,{recursive:true,force:true});
 }
 try{
  await expect.poll(async()=>{
   if(child.exitCode!==null)throw Error(output);
   try{return (await fetch(url+'health')).ok}catch(_){return false}
  },{timeout:15000}).toBe(true);
  return {dir,url,close};
 }catch(error){await close();throw error}
}

async function load(page,server){
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascDowntime33622&&window.ascMasterworksResearch1061);
}

async function preparationFixture(page){
 return page.evaluate(()=>{
  init('Q027',['Aldric','Lyra']);
  const tile=id=>({...structuredClone(LOCS.find(t=>t.id===id)),revealed:true,enemies:[],revealResolved:true});
  g.tiles={'0,0':tile('L088'),'1,0':tile('L094')};
  g.hero={x:0,y:0};g.lyra.x=0;g.lyra.y=0;
  g.campaign.masterworksDowntime1061=true;
  g.campaign.serviceAccess={L094:true};
  g.campaign.downtime=true;
  g.campaign.lastQuestOutcome={quest:'Q027',day:1,outcome:'Completed'};
  g.campaign.questStatus.Q027='Completed';
  g.campaign.afterQuestExplore32920={active:false};
  g.campaign.afterQuestExploreDismissed32920={Q027:true};
  g.lootDeck=['LT031','LT031','LT032'];
  g.partyLore1058=1;
  lobbyClose();render();
  const save=serializableGameState();
  save.adventureStarted32723=true;save.game.adventureStarted32723=true;
  return save;
 });
}

async function join(page,code,hero){
 await page.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpFreshNewGame32529=false;mpConnect()},{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpSocket?.readyState===WebSocket.OPEN&&document.body.dataset.ascAdventureActive==='1'&&g.campaign.masterworksDowntime1061===true);
}

async function openActivities(page){
 await page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}).click();
 await page.locator('#invTabDowntime').click();
}

const activityCard=(page,hero)=>page.locator(`[data-downtime-hero33622="${hero}"]`);
const spentState=page=>page.evaluate(()=>({
 copies:g.lootDeck.filter(id=>id==='LT031').length,
 owned:g.inventory.Aldric.filter(row=>row.kind==='loot'&&row.id==='LT031').reduce((total,row)=>total+row.qty,0),
 lore:ascPartyResources1058.balances(g).lore,
 blueprints:g.campaign.knownBlueprints||[],
 activities:ascMasterworksDowntime1061.state(g).receipts.map(({hero,activity})=>({hero,activity})),
}));
const finished={copies:0,owned:2,lore:0,blueprints:['BP-XR001'],activities:[{hero:'Aldric',activity:'DT05'},{hero:'Lyra',activity:'DT04'}]};

async function gather(page){
 const card=activityCard(page,'Aldric');
 await expect(card.getByRole('button',{name:'Work · +25 Gold',exact:true})).toBeVisible();
 await expect(card.getByLabel('Material and source')).toContainText('Iron Ore · Common · 2 available');
 await card.getByLabel('Material and source').selectOption('GS06:LT031');
 await card.getByLabel('Quantity').selectOption('2');
 await card.getByRole('button',{name:'Gather 2 × Iron Ore',exact:true}).click();
 await expect(card).toContainText('Preparation completed: Gathering.');
}

async function research(page){
 const card=activityCard(page,'Lyra');
 await card.getByLabel('Blueprint').selectOption('BP-XR001');
 await card.getByRole('button',{name:'Research · 1 Lore',exact:true}).click();
 await expect(card).toContainText('Preparation completed: Research.');
}

test('Masterworks solo Gathering and Research share the preparation budget',async({browser})=>{
 const server=await isolatedServer(),context=await browser.newContext();
 try{
  const page=await context.newPage();await load(page,server);
  await preparationFixture(page);
  await openActivities(page);
  await gather(page);
  await expect(activityCard(page,'Lyra')).toContainText('The party already completed this activity this Downtime.');
  await research(page);
  await expect.poll(()=>spentState(page)).toEqual(finished);
 }finally{await context.close();await server.close()}
});

test('Masterworks room synchronizes exact stock, Lore and receipts across two clients and reconnect',async({browser})=>{
 const server=await isolatedServer(),contextA=await browser.newContext(),contextB=await browser.newContext();
 const code=`MWDT${Date.now()}`;
 try{
  const a=await contextA.newPage(),b=await contextB.newPage();await load(a,server);await load(b,server);
  const save=await preparationFixture(a);
  fs.writeFileSync(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state:save}));
  await join(a,code,'Aldric');await join(b,code,'Lyra');
  await openActivities(a);await openActivities(b);
  await expect(activityCard(b,'Aldric')).toContainText('This Hero’s player chooses their preparation.');
  await gather(a);
  await expect(activityCard(b,'Lyra')).toContainText('The party already completed this activity this Downtime.');
  await research(b);
  for(const page of [a,b])await expect.poll(()=>spentState(page)).toEqual(finished);
  await b.close();const fresh=await contextB.newPage();await load(fresh,server);await join(fresh,code,'Lyra');
  await expect.poll(()=>spentState(fresh)).toEqual(finished);
 }finally{await contextA.close();await contextB.close();await server.close()}
});
