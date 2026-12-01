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

async function preparationFixture(page,party=['Aldric','Lyra']){
 return page.evaluate(party=>{
  init('Q027',party);
  const tile=id=>({...structuredClone(LOCS.find(t=>t.id===id)),revealed:true,enemies:[],revealResolved:true});
  g.tiles={'0,0':tile('L088'),'1,0':tile('L094')};
  g.hero={x:0,y:0};g.lyra.x=0;g.lyra.y=0;
  g.campaign.instanceId32537="production-preparation-fixture";
  if(!ascMasterworksDowntimeCapability1061.activateFresh(g))throw Error("Could not opt in the fresh fixture.");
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
 },party);
}

async function join(page,code,hero,enabled=true){
 await page.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpFreshNewGame32529=false;mpConnect()},{code,hero});
 await page.waitForFunction(enabled=>mpJoinReady&&mpSocket?.readyState===WebSocket.OPEN&&document.body.dataset.ascAdventureActive==='1'&&ascMasterworksDowntimeCapability1061.enabled(g)===enabled,enabled);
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

for(const enabled of [false,true])test(`New Game keeps the selected Masterworks setting through the real multiplayer start (${enabled?'opt in':'default'})`,async({browser})=>{
 const server=await isolatedServer(),context=await browser.newContext();
 try{
  const page=await context.newPage();await load(page,server);
  await page.locator('#playerName32714').fill('Masterworks Test');
  await page.getByRole('button',{name:'Enter Ascendance'}).click();
  await page.getByRole('button',{name:/New Game Begin a new campaign/i}).click();
  const option=page.getByRole('checkbox',{name:'Masterworks & Downtime playtest'});
  await expect(option).not.toBeChecked();
  if(enabled)await option.check();
  const code=`MWOPTIN${Date.now()}`;
  await page.locator('#lobbyNewMode').selectOption('remote');
  await page.locator('#lobbyNewRoom').fill(code);
  await page.locator('.heroSetupBar3299 .heroStart3299').click();
  await page.waitForFunction(()=>mpJoinReady&&mpConnected());
  await page.evaluate(()=>mpSend('LOBBY_READY',{ready:true}));
  await page.waitForFunction(()=>ascendancePartyLobby32759().players.some(player=>player.hero===mpRole&&player.ready));
  await page.evaluate(()=>partyStart32716());
  await page.waitForFunction(()=>document.body.dataset.ascAdventureActive==='1'&&mpJoinReady);
  const saved=JSON.parse(fs.readFileSync(path.join(server.dir,code+'.json'),'utf8')).state.game.campaign;
  expect(saved.instanceId32537).toBeTruthy();
  expect(saved.masterworksDowntime1061).toBe(enabled?true:undefined);
  expect(saved.masterworksDowntimeAuthority1061).toBe(enabled?saved.instanceId32537:undefined);
  await expect.poll(()=>page.evaluate(()=>ascMasterworksDowntimeCapability1061.enabled(g))).toBe(enabled);
 }finally{await context.close();await server.close()}
});

test('Existing unmarked rooms retain ordinary Downtime when opened with the new controls',async({browser})=>{
 const server=await isolatedServer(),context=await browser.newContext();
 try{
  const page=await context.newPage();await load(page,server);
  const saved=await preparationFixture(page),code=`MWLEGACY${Date.now()}`;
  delete saved.game.campaign.masterworksDowntime1061;
  delete saved.game.campaign.masterworksDowntimeAuthority1061;
  const file=path.join(server.dir,code+'.json'),priorGold=saved.game.gold;
  fs.writeFileSync(file,JSON.stringify({room:code,state:saved}));
  await join(page,code,'Aldric',false);
  await openActivities(page);
  await expect(activityCard(page,'Aldric')).toContainText('gain 2 random materials');
  await expect(page.locator('[data-masterworks-preparation]')).toHaveCount(0);
  await expect(page.locator('#invPartyStash1061')).toBeHidden();
  await activityCard(page,'Aldric').getByRole('button',{name:'Work · +25 Gold',exact:true}).click();
  await expect(activityCard(page,'Aldric')).toContainText('Chosen: Work');
  const restored=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  expect(restored.gold).toBe(priorGold+25);
  expect(restored.campaign.masterworksDowntime1061).toBeUndefined();
 }finally{await context.close();await server.close()}
});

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

async function salvageFixture(page,fromStash){
 await preparationFixture(page,fromStash?['Aldric','Lyra','Seraphine']:['Aldric','Lyra']);
 return page.evaluate(fromStash=>{
  const equipment=id=>({key:`equipment:${id}`,kind:'equipment',id,qty:1});
  g.tiles['0,0'].visited=true;
  g.campaign.day=2;
  g.campaign.history=[structuredClone(g.campaign.lastQuestOutcome)];
  g.lootDeck=['LT034','LT039'];
  g.gold=40;
  g.inventory.Aldric=[equipment('EQ001')];
  g.inventory.Lyra=[equipment('EQ015')];
  g.equipmentDecks.Common=g.equipmentDecks.Common.filter(id=>id!=='EQ001');
  g.equipmentDecks.Uncommon=g.equipmentDecks.Uncommon.filter(id=>!['EQ004','EQ015'].includes(id));
  if(fromStash){
   g.seraphine.hp=0;g.equipped.Seraphine={Accessory:[]};g.inventory.Seraphine=[equipment('EQ004')];
   g.campaign.heroFates.Seraphine={status:'Lost',quest:'Q027',day:1,locationKey:'0,0'};
   const result=ascPartyStash1061.recover(g,'Seraphine',{deathReceiptId:'q027-seraphine',defeatResolved:true,
    definition:(kind,id)=>ascMerchantTerrainRules33627.definition(id,kind)});
   if(result.error)throw Error(result.error);
  }else g.inventory.Aldric.push(equipment('EQ004'));
  render();
  const save=serializableGameState();save.adventureStarted32723=true;save.game.adventureStarted32723=true;return save;
 },fromStash);
}

async function confirmSalvage(page,source){
 const card=activityCard(page,'Aldric'),picker=card.getByLabel('Equipment to salvage');
 await expect(picker.locator('option')).toHaveText([`Steel Longsword · ${source} → 1 × Steel Ingot`]);
 await card.getByRole('button',{name:'Salvage equipment',exact:true}).click();
 await expect(card).toContainText('Preparation completed: Salvaging.');
 await expect(card.getByRole('button',{name:'Salvage equipment',exact:true})).toHaveCount(0);
}

function inspectSalvage(game){
 return {stock:game.lootDeck,returned:game.equipmentDecks.Uncommon,
  owned:game.inventory.Aldric,other:game.inventory.Lyra,equipped:game.equipped,gold:game.gold,lore:game.partyLore1058,
  stash:game.campaign.partyStash1061,preparation:game.campaign.masterworksPreparation1061};
}

function expectedSalvage(start,source){
 const proof=inspectSalvage(start),stashEntry=proof.stash?.items[0];
 return {...proof,stock:['LT034'],returned:[...proof.returned,'EQ004'],
  owned:[...proof.owned.filter(item=>item.id!=='EQ004'),{key:'loot:LT039',kind:'loot',id:'LT039',qty:1}],
  ...(stashEntry?{stash:{...proof.stash,items:[]}}:{}),
  preparation:{token:JSON.stringify([start.campaign.instanceId32537,'Q027',1,'Completed',1]),receipts:[
   {hero:'Aldric',activity:'DT09',details:{source,itemId:'EQ004',materialId:'LT039',quantity:1,
    ...(stashEntry?{stashEntryId:stashEntry.id}:{})}},
  ]},
 };
}

test('Masterworks solo Salvaging returns an ordinary Inventory copy and uses one finite material',async({browser})=>{
 const server=await isolatedServer(),context=await browser.newContext();
 try{
  const page=await context.newPage();await load(page,server);
  const before=(await salvageFixture(page,false)).game;
  await openActivities(page);
  await expect(activityCard(page,'Lyra').getByLabel('Equipment to salvage')).toContainText('Steel Battle Axe');
  await confirmSalvage(page,'Inventory');
  await expect(activityCard(page,'Lyra')).toContainText('The party already completed this activity this Downtime.');
  expect(inspectSalvage(await page.evaluate(()=>g))).toEqual(expectedSalvage(before,'inventory'));
 }finally{await context.close();await server.close()}
});

test('Masterworks room Salvaging transfers an exact Stash copy, synchronizes and survives rejoin',async({browser})=>{
 test.slow();
 const server=await isolatedServer(),contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const code=`MWSALVAGE${Date.now()}`;
 try{
  const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
  await Promise.all([load(owner,server),load(peer,server)]);
  const save=await salvageFixture(owner,true),file=path.join(server.dir,code+'.json');
  fs.writeFileSync(file,JSON.stringify({room:code,state:save}));
  await join(owner,code,'Aldric');await join(peer,code,'Lyra');
  await Promise.all([openActivities(owner),openActivities(peer)]);
  await expect(activityCard(peer,'Aldric')).toContainText('This Hero’s player chooses their preparation.');
  await expect(activityCard(peer,'Lyra').getByLabel('Equipment to salvage')).toContainText('Steel Battle Axe');
  const persisted=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game,before=persisted();
  await confirmSalvage(owner,'Party Stash');
  await expect(activityCard(peer,'Lyra')).toContainText('The party already completed this activity this Downtime.');
  await expect(activityCard(peer,'Lyra').getByRole('button',{name:'Salvage equipment',exact:true})).toHaveCount(0);
  const expected=expectedSalvage(before,'stash');
  expect(inspectSalvage(persisted())).toEqual(expected);
  await expect.poll(async()=>inspectSalvage(await peer.evaluate(()=>g))).toEqual(expected);
  await owner.close();
  const rejoined=await contexts[0].newPage();await load(rejoined,server);await join(rejoined,code,'Aldric');
  await openActivities(rejoined);
  await expect(activityCard(rejoined,'Aldric')).toContainText('Preparation completed: Salvaging.');
  expect(inspectSalvage(await rejoined.evaluate(()=>g))).toEqual(expected);
  expect(persisted().roomAuthority3300.actions).toEqual(before.roomAuthority3300.actions);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()));await server.close()}
});
