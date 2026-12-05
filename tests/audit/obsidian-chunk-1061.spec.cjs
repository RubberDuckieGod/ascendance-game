'use strict';

const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
const net=require('node:net');
const os=require('node:os');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {once}=require('node:events');

const printedObsidianCopies=2;
const obsidianChoice='[data-lava-vent-reward="obsidian"]';

const isolated=test.extend({server:async({},use)=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-native-obsidian-chunk-'));
 const listener=net.createServer().listen(0,'127.0.0.1');
 await once(listener,'listening');
 const port=listener.address().port;
 await new Promise(resolve=>listener.close(resolve));
 const url=`http://127.0.0.1:${port}/`;
 const child=spawn(process.execPath,['server.js'],{cwd:path.join(__dirname,'../..'),env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let log='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',data=>{log=(log+data).slice(-10000)});
 try{
  await expect.poll(async()=>{if(child.exitCode!==null)throw Error(log);try{return(await fetch(url+'health')).ok}catch{return false}},{timeout:15000}).toBe(true);
  await use({url,dir});
 }finally{
  if(child.exitCode===null&&child.signalCode===null){const ended=once(child,'exit');child.kill('SIGTERM');await ended}
  fs.rmSync(dir,{recursive:true,force:true});
 }
}});

function seed({hero,earned=null}){
 const party=earned?.game.partyHeroes??(hero==='Aldric'?['Aldric']:['Aldric','Lyra']);
 init('Q001',party);
 g.campaign.instanceId32537=earned?.game.campaign.instanceId32537??`obsidian-chunk-${hero}`;
 if(!ascMasterworksDowntimeCapability1061.activateFresh(g))throw Error('The prepared campaign did not enable Masterworks.');
 const site=g.tiles['0,0'];
 if(site?.id!=='L000')throw Error('Expected the Stonebrook Forge.');
 Object.assign(site,{revealed:true,visited:true,revealResolved:true,enemies:[]});
 g.hero={x:0,y:0};
 if(g.lyra)Object.assign(g.lyra,{x:0,y:0});
 const outcome={quest:'Q001',day:1,outcome:'Completed'};
 Object.assign(g.campaign,{day:2,downtime:true,lastQuestOutcome:outcome,history:[outcome],
  afterQuestExplore32920:{active:false},afterQuestExploreDismissed32920:{Q001:true},serviceAccess:{L000:true},professionMastery3280:{Blacksmithing:2},factionReputation3342:{}});
 g.campaign.questStatus.Q001='Completed';g.campaign.q001.resolved=true;
 if(earned){
  // Prepare the later Downtime board with the resources actually earned at the Lava Vent.
  for(const field of ['gold','inventory','equipped','lootDeck','lootDiscard','equipmentDecks'])g[field]=structuredClone(earned.game[field]);
 }else{
  g.gold=100;g.lootDiscard=[];
  // Prepare an ordinary copy from its Epic supply; the test earns the salvage output.
  const dagger=g.equipmentDecks.Epic.indexOf('EQ118');
  if(dagger<0)throw Error('The starting Epic Equipment Deck must contain Nightglass Daggers.');
  g.equipmentDecks.Epic.splice(dagger,1);
  addInventoryItem(hero,'EQ118','equipment',1);
 }
 g.activeHero='Aldric';lobbyClose();render();
 const state=serializableGameState();state.adventureStarted32723=state.game.adventureStarted32723=true;
 return state;
}

function stageLavaVent(online){
 init('Q009',online?['Aldric','Lyra']:['Aldric']);
 g.campaign.instanceId32537=`obsidian-deposit-${online?'room':'solo'}`;
 if(!ascMasterworksDowntimeCapability1061.activateFresh(g))throw Error('The prepared campaign did not enable Masterworks.');
 const cavern=structuredClone(LOCS.find(tile=>tile.id==='L026'));
 const vent=structuredClone(LOCS.find(tile=>tile.id==='L033'));
 g.tiles={'0,0':{...cavern,revealed:true,revealResolved:true,visited:true,enemies:[]}};
 g.hero={x:0,y:0};
 if(online)Object.assign(g.lyra,{x:0,y:0});
 const route=legal(vent,{x:0,y:0})[0];
 if(!route)throw Error('Expected Crystal Cavern to connect to Lava Vent through open Cave edges.');
 const destination=`${route.x},${route.y}`;
 g.tiles[destination]={...vent,edges:route.edges,revealed:true,revealResolved:true,visited:false,enemies:[]};
 g.pool=g.pool.filter(tile=>!['L026','L033'].includes(tile.id));
 const encounter=g.encDeck.find(card=>card.id==='EN017');
 if(!encounter)throw Error('Expected the authored Saboteur’s Cache Encounter.');
 // Fix only the fixture EN017 result to the 20 Gold outcome. L033 does not fix Severity.
 g.encDeck=[{...encounter,fixedSeverity:3}];g.encDiscard=[];g.forceNextEncounterSeverity320=3;
 g.gold=100;g.actions=3;g.activeHero='Aldric';lobbyClose();render();
 const state=serializableGameState();state.adventureStarted32723=state.game.adventureStarted32723=true;
 return {destination,state};
}

function inspect(hero,game=g){
 const carried=id=>game.inventory[hero].filter(row=>row.id===id).reduce((total,row)=>total+Number(row.qty),0);
 return {gold:game.gold,actions:hero==='Aldric'?game.actions:game.lyra.actions,
  dagger:carried('EQ118'),obsidian:carried('LT040'),whetstone:carried('LT028'),stock:game.lootDeck.filter(id=>id==='LT040').length,
  discard:game.lootDiscard,epic:game.equipmentDecks.Epic,preparation:game.campaign.masterworksPreparation1061?.receipts??[]};
}

async function open(page,server){
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascDowntime33622&&window.ascMasterworksSalvage1061&&window.ascFirstVisit1061);
}

async function join(page,code,hero,{downtime=true}={}){
 await page.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpFreshNewGame32529=false;mpConnect()},{code,hero});
 await page.waitForFunction(downtime=>mpJoinReady&&mpConnected()&&!!g.campaign.downtime===downtime&&ascMasterworksDowntimeCapability1061.enabled(g),downtime);
}

function makeRoom(server,state,prefix){
 const code=`${prefix}${Date.now()}`,file=path.join(server.dir,code+'.json');
 fs.writeFileSync(file,JSON.stringify({room:code,state}));
 return {code,read:()=>JSON.parse(fs.readFileSync(file,'utf8')).state};
}

async function openActivities(page,hero){
 await page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}).click();
 await page.locator('#invTabDowntime').click();
 return page.locator(`[data-downtime-hero33622="${hero}"]`);
}

async function salvageAndCraft(page,hero,before){
 expect(before).toMatchObject({gold:100,dagger:1,obsidian:0,whetstone:0,stock:printedObsidianCopies,discard:[],preparation:[]});
 expect(before.epic).not.toContain('EQ118');
 const activity=await openActivities(page,hero);
 await activity.getByRole('searchbox',{name:'Find salvage item'}).fill('Nightglass Daggers');
 await activity.getByLabel('Item to salvage').selectOption({label:'Nightglass Daggers · Inventory → 1 × Obsidian Chunk'});
 await activity.getByRole('button',{name:'Salvage item',exact:true}).click();
 await expect(activity).toContainText('Preparation completed: Salvaging.');
 const salvaged={...before,dagger:0,obsidian:1,stock:before.stock-1,epic:[...before.epic,'EQ118'],
  preparation:[{hero,activity:'DT09',details:{source:'inventory',itemId:'EQ118',materialId:'LT040',quantity:1}}]};
 await expect.poll(()=>page.evaluate(inspect,hero)).toEqual(salvaged);
 return craftWhetstone(page,hero,activity,salvaged);
}

async function craftWhetstone(page,hero,activity,before){
 await activity.getByRole('button',{name:'Craft',exact:true}).click();
 await expect(activity).toContainText('Chosen: Craft');
 await page.locator('#invTabCrafting').click();await page.locator('#craftSearch').fill('CR145');
 const recipe=page.locator('#craftingList .craftRecipe').filter({hasText:'CR145 — Whetstone'});
 await expect(recipe).toContainText('Tool: Forge');
 await expect(recipe).toContainText('Obsidian Chunk x1');
 const button=recipe.getByRole('button',{name:'Craft',exact:true});
 await expect(button).toBeEnabled();await button.click();
 const crafted={...before,gold:before.gold-3,obsidian:0,whetstone:1,discard:[...before.discard,'LT040']};
 await expect.poll(()=>page.evaluate(inspect,hero)).toEqual(crafted);
 await expect(button).toBeDisabled();
 return crafted;
}

async function earnObsidianAtVent(page,destination){
 const hero='Aldric',option=page.locator(obsidianChoice),before=await page.evaluate(inspect,hero);
 expect(before).toMatchObject({gold:100,actions:3,obsidian:0,stock:printedObsidianCopies});
 await page.locator(`.tile[data-key="${destination}"] .tname`).click();
 await page.waitForFunction(()=>pEnc?.card?.id==='EN017');
 expect(await option.isVisible()&&await option.isEnabled()).toBe(false);
 await page.locator('#resolveEnc').click();
 const arrival=page.locator('#firstVisitDialog1061');
 await expect(arrival.getByRole('heading',{name:'A Screen of Cool Stone'})).toBeVisible();
 await arrival.getByRole('button',{name:/^Aldric.*Fireproof/}).click();
 await expect.poll(()=>page.evaluate(()=>ascStatusRules33627.has(ascStatusRules33627.body(g,'Aldric'),'Fireproof'))).toBe(true);
 expect(await page.evaluate(inspect,hero)).toMatchObject({obsidian:0,stock:before.stock});
 await expect(option).toBeEnabled({timeout:15000});
 await expect(page.locator('[data-lava-vent-reward="equipment"]')).toBeEnabled();
 await expect(page.locator('[data-lava-vent-reward="gold"]')).toHaveText('Gain 75 Gold');
 await option.click();
 const earned={...before,gold:before.gold+20,actions:before.actions-1,obsidian:1,stock:before.stock-1};
 await expect.poll(()=>page.evaluate(inspect,hero)).toEqual(earned);
 expect(await option.isVisible()&&await option.isEnabled()).toBe(false);
 const award=await page.evaluate(()=>g.firstVisitCaches1061?.entries?.L033??g.firstVisitCacheSolo1061?.entries?.L033);
 expect(award).toMatchObject({hero,stage:'resolved',reward:{name:'Obsidian Deposit',choice:'obsidian',itemIds:['LT040']}});
 return earned;
}

isolated('Solo Nightglass Daggers salvage supplies one finite Obsidian Chunk for a Stonebrook Whetstone',async({page,server})=>{
 await open(page,server);await page.evaluate(seed,{hero:'Aldric'});
 await salvageAndCraft(page,'Aldric',await page.evaluate(inspect,'Aldric'));
});

isolated('Two-client Nightglass Daggers salvage and Whetstone crafting persist across rejoin',async({browser,server})=>{
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try{
  const [host,actor]=await Promise.all(contexts.map(context=>context.newPage()));
  await Promise.all([open(host,server),open(actor,server)]);
  const hero='Lyra',state=await host.evaluate(seed,{hero}),room=makeRoom(server,state,'OBSIDIAN');
  await join(host,room.code,'Aldric');await join(actor,room.code,hero);
  const crafted=await salvageAndCraft(actor,hero,await actor.evaluate(inspect,hero));
  await expect.poll(()=>host.evaluate(inspect,hero)).toEqual(crafted);
  expect(inspect(hero,room.read().game)).toEqual(crafted);
  await actor.evaluate(()=>mpSocket.close());await actor.waitForFunction(()=>!mpConnected());
  await open(actor,server);await join(actor,room.code,hero);
  expect(await actor.evaluate(inspect,hero)).toEqual(crafted);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

isolated('Solo Lava Vent Encounter unlocks the Obsidian Deposit and funds a Stonebrook Whetstone',async({page,server})=>{
 const hero='Aldric';
 await open(page,server);
 const {destination}=await page.evaluate(stageLavaVent,false);
 const award=await earnObsidianAtVent(page,destination);
 const earned=await page.evaluate(()=>serializableGameState());
 await page.evaluate(seed,{hero,earned});
 const before=await page.evaluate(inspect,hero);
 expect(before).toMatchObject({obsidian:1,gold:award.gold,stock:award.stock,discard:award.discard});
 await craftWhetstone(page,hero,await openActivities(page,hero),before);
});

isolated('Two-client Lava Vent Deposit pays one stocked Obsidian and carries it into Whetstone crafting',async({browser,server})=>{
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try{
  const [actor,peer]=await Promise.all(contexts.map(context=>context.newPage())),hero='Aldric';
  await Promise.all([open(actor,server),open(peer,server)]);
  const {destination,state}=await actor.evaluate(stageLavaVent,true),vent=makeRoom(server,state,'LAVAVENT');
  await join(actor,vent.code,hero,{downtime:false});await join(peer,vent.code,'Lyra',{downtime:false});
  await actor.evaluate(()=>ascRoomTurn33618.claim());
  await actor.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  const award=await earnObsidianAtVent(actor,destination);
  await expect.poll(()=>peer.evaluate(inspect,hero)).toEqual(award);
  const earned=vent.read();
  expect(inspect(hero,earned.game)).toEqual(award);
  expect(earned.game.firstVisitCaches1061.entries.L033).toMatchObject({hero,stage:'resolved',reward:{choice:'obsidian',itemIds:['LT040']}});

  await Promise.all([open(actor,server),open(peer,server)]);
  const prepared=await actor.evaluate(seed,{hero,earned}),forge=makeRoom(server,prepared,'OBSIDIANFORGE');
  await join(actor,forge.code,hero);await join(peer,forge.code,'Lyra');
  const before=await actor.evaluate(inspect,hero);
  expect(before).toMatchObject({obsidian:1,gold:award.gold,stock:award.stock,discard:award.discard});
  const crafted=await craftWhetstone(actor,hero,await openActivities(actor,hero),before);
  await expect.poll(()=>peer.evaluate(inspect,hero)).toEqual(crafted);
  expect(inspect(hero,forge.read().game)).toEqual(crafted);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});
