'use strict';

const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
const net=require('node:net');
const os=require('node:os');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {once}=require('node:events');

const printedObsidianCopies=3;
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

function stageLavaVent(mode){
 const online=typeof mode==='object'?mode.online:mode,silk=mode?.silk===true;
 init('Q009',online?['Aldric','Lyra']:['Aldric']);
 g.campaign.instanceId32537=`obsidian-deposit-${online?'room':'solo'}`;
 if(!ascMasterworksDowntimeCapability1061.activateFresh(g))throw Error('The prepared campaign did not enable Masterworks.');
 const l033=g.pool.filter(tile=>tile.id==='L033'),l026=g.pool.filter(tile=>tile.id==='L026');
 if(l033.length!==1||l026.length!==1||Object.values(g.tiles).some(tile=>tile.id==='L033')){
  throw Error('Fresh Q009 must include exactly one Lava Vent and Crystal Cavern in the Location deck.');
 }
 const [vent]=l033,[cavern]=l026;
 // Prepare the party at the reachable, cleared Cave. Reorder the one real Lava Vent
 // for deterministic normal Explore; the game still draws, reveals and places it.
 g.tiles={'0,0':{...cavern,revealed:true,revealResolved:true,visited:true,enemies:[]}};
 g.hero={x:0,y:0};
 if(online)Object.assign(g.lyra,{x:0,y:0});
 const route=legal(vent,{x:0,y:0})[0];
 if(!route)throw Error('Expected Crystal Cavern to connect to Lava Vent through open Cave edges.');
 g.pool=[vent,...g.pool.filter(tile=>!['L026','L033'].includes(tile.id))];
 const encounter=g.encDeck.find(card=>card.id==='EN017');
 if(!encounter)throw Error('Expected the authored Saboteur’s Cache Encounter.');
 // Fix only the fixture EN017 result to the 20 Gold outcome. L033 does not fix Severity.
 g.encDeck=[{...encounter,fixedSeverity:3}];g.encDiscard=[];g.forceNextEncounterSeverity320=3;
 if(silk){
  const cache=g.searchDeck.find(card=>card.id==='SD001');
  if(!cache)throw Error('Expected the existing Hidden Cache Search card.');
  g.searchDeck=[cache];
  if(g.lootDeck.filter(id=>id==='LT054').length!==2)throw Error('Expected the two printed Spider Silk cards.');
  if(g.equipmentDecks.Uncommon.filter(id=>id==='EQ054').length!==1)throw Error('Expected the actual Uncommon Heavy Crossbow.');
  for(const id of ['LT039','LT039','LT043','LT043']){
   const index=g.lootDeck.indexOf(id);
   if(index<0)throw Error('Missing the printed supporting materials.');
   g.lootDeck.splice(index,1);
   addInventoryItem('Aldric',id,'loot',1);
  }
  g.lootDeck=g.lootDeck.filter(id=>['LT054','LT100'].includes(id));g.lootDiscard=[];
 }
 g.gold=100;g.actions=silk?4:3;g.activeHero='Aldric';lobbyClose();render();
 const state=serializableGameState();state.adventureStarted32723=state.game.adventureStarted32723=true;
 return state;
}

function inspect(hero,game=g){
 const carried=id=>game.inventory[hero].filter(row=>row.id===id).reduce((total,row)=>total+Number(row.qty),0);
 return {gold:game.gold,actions:hero==='Aldric'?game.actions:game.lyra.actions,
  dagger:carried('EQ118'),obsidian:carried('LT040'),whetstone:carried('LT028'),stock:game.lootDeck.filter(id=>id==='LT040').length,
  discard:game.lootDiscard,epic:game.equipmentDecks.Epic,preparation:game.campaign.masterworksPreparation1061?.receipts??[],
  stockVersion:game.campaign.obsidianStock1061};
}

function obsidianStock(game=g){
 const count=rows=>rows.reduce((sum,row)=>sum+(typeof row==='string'?Number(row==='LT040'):row?.id==='LT040'?Number(row.qty??1):0),0);
 return {available:count(game.lootDeck),carried:count(game.inventory.Aldric),discarded:count(game.lootDiscard),version:game.campaign.obsidianStock1061};
}

async function chooseSave(page,save){
 const file=page.waitForEvent('filechooser');
 await page.getByRole('button',{name:'Load Game',exact:true}).click();
 await (await file).setFiles({name:'obsidian.ascendance.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(save))});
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

async function earnObsidianAtVent(page){
 const hero='Aldric',option=page.locator(obsidianChoice),before=await page.evaluate(inspect,hero);
 const hp=await page.evaluate(()=>({actor:heroCurrentHp('Aldric'),peer:heroCurrentHp('Lyra')}));
 expect(before).toMatchObject({gold:100,actions:3,obsidian:0,stock:printedObsidianCopies,stockVersion:printedObsidianCopies});
 await page.locator('#explore').click();
 await page.waitForFunction(()=>pLoc?.id==='L033');
 await expect(page.locator('#locName')).toHaveText('L033 — Lava Vent');
 await page.locator('#placements button').first().click();
 await page.waitForFunction(()=>!pLoc&&Object.values(g.tiles).some(tile=>tile.id==='L033'&&tile.revealResolved));
 await expect.poll(()=>page.evaluate(()=>({
  hp:heroCurrentHp('Aldric'),
  damage:Object.values(g.tiles).find(tile=>tile.id==='L033')?.firstReveal33627?.damage,
  conditions:heroStatuses('Aldric'),
 })),{timeout:10000}).toMatchObject({hp:hp.actor-1,damage:1});
 const revealed=await page.evaluate(()=>({
  destination:Object.keys(g.tiles).find(k=>g.tiles[k].id==='L033'),
  inPool:g.pool.filter(tile=>tile.id==='L033').length,actions:g.actions,
  actorHp:heroCurrentHp('Aldric'),peerHp:heroCurrentHp('Lyra'),
  reveal:Object.values(g.tiles).find(t=>t.id==='L033').firstReveal33627,
 }));
 expect(revealed).toMatchObject({inPool:0,actions:before.actions-1,actorHp:hp.actor-1,peerHp:hp.peer,
  reveal:{location:'L033',hero:'Aldric'}});
 const {destination}=revealed;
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
 const earned={...before,gold:before.gold+20,actions:before.actions-2,obsidian:1,stock:before.stock-1};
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
 await page.evaluate(stageLavaVent,false);
 const award=await earnObsidianAtVent(page);
 const earned=await page.evaluate(()=>serializableGameState());
 await page.evaluate(seed,{hero,earned});
 const before=await page.evaluate(inspect,hero);
 expect(before).toMatchObject({obsidian:1,gold:award.gold,stock:award.stock,discard:award.discard});
 await craftWhetstone(page,hero,await openActivities(page,hero),before);
});

isolated('Two-client Lava Vent Deposit pays one stocked Obsidian and carries it into Whetstone crafting',async({browser,server})=>{
 isolated.setTimeout(60000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try{
  const [actor,peer]=await Promise.all(contexts.map(context=>context.newPage())),hero='Aldric';
  await Promise.all([open(actor,server),open(peer,server)]);
  const state=await actor.evaluate(stageLavaVent,true),vent=makeRoom(server,state,'LAVAVENT');
  await join(actor,vent.code,hero,{downtime:false});await join(peer,vent.code,'Lyra',{downtime:false});
  await actor.evaluate(()=>ascRoomTurn33618.claim());
  await actor.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  const initialHp=await actor.evaluate(()=>heroCurrentHp('Aldric'));
  const award=await earnObsidianAtVent(actor);
  await expect.poll(()=>peer.evaluate(()=>heroCurrentHp('Aldric'))).toBe(initialHp-1);
  await expect.poll(()=>peer.evaluate(inspect,hero)).toEqual(award);
  const earned=vent.read();
  expect(inspect(hero,earned.game)).toEqual(award);
  expect(earned.game.firstVisitCaches1061.entries.L033).toMatchObject({hero,stage:'resolved',reward:{choice:'obsidian',itemIds:['LT040']}});
  expect(Object.values(earned.game.tiles).find(tile=>tile.id==='L033').firstReveal33627).toMatchObject({hero,damage:1});
  await open(peer,server);await join(peer,vent.code,'Lyra',{downtime:false});
  expect(await peer.evaluate(()=>heroCurrentHp('Aldric'))).toBe(initialHp-1);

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

isolated('Solo old Obsidian save adds one stocked chunk and preserves carried and discarded copies across export',async({page,server})=>{
 await open(page,server);
 const state=await page.evaluate(seed,{hero:'Aldric'}),game=state.game;
 expect(obsidianStock(game)).toEqual({available:3,carried:0,discarded:0,version:3});
 delete game.campaign.obsidianStock1061;
 game.lootDeck=game.lootDeck.filter(id=>id!=='LT040');
 game.inventory.Aldric.push({key:'loot:LT040',kind:'loot',id:'LT040',qty:1});
 game.lootDiscard.push('LT040');
 await chooseSave(page,{format:'ascendance-save',saveFileVersion:1,name:'Before the Obsidian stock update',state});
 const migrated={available:1,carried:1,discarded:1,version:3};
 await expect.poll(()=>page.evaluate(obsidianStock)).toEqual(migrated);
 page.once('dialog',dialog=>dialog.accept('Migrated Obsidian Stock'));
 const download=page.waitForEvent('download');
 await page.evaluate(()=>saveGameFile());
 const saved=JSON.parse(fs.readFileSync(await (await download).path(),'utf8'));
 expect(obsidianStock(saved.state.game)).toEqual(migrated);
 await open(page,server);await page.evaluate(()=>lobbyClose());
 await chooseSave(page,saved);
 await expect.poll(()=>page.evaluate(obsidianStock)).toEqual(migrated);
});

function silkState(game=g){
 const quantity=id=>game.inventory.Aldric.filter(row=>row.id===id).reduce((sum,row)=>sum+Number(row.qty),0);
 return {gold:game.gold,actions:game.actions,stock:game.lootDeck.filter(id=>id==='LT054').length,discard:game.lootDiscard,
  crossbowStock:game.equipmentDecks.Uncommon.filter(id=>id==='EQ054').length,
  inventory:Object.fromEntries(['LT039','LT043','LT054','EQ054'].map(id=>[id,quantity(id)]))};
}

async function earnCaveSilk(page){
 await page.locator('#explore').click();
 await page.waitForFunction(()=>pLoc?.id==='L033');
 await page.locator('#placements button').first().click();
 await page.waitForFunction(()=>!pLoc&&Object.values(g.tiles).some(tile=>tile.id==='L033'&&tile.revealResolved));
 const destination=await page.evaluate(()=>Object.keys(g.tiles).find(k=>g.tiles[k].id==='L033'));
 await page.locator(`.tile[data-key="${destination}"] .tname`).click();
 await page.waitForFunction(()=>pEnc?.card?.id==='EN017');
 await page.locator('#resolveEnc').click();
 const arrival=page.locator('#firstVisitDialog1061');
 await expect(arrival.getByRole('heading',{name:'A Screen of Cool Stone'})).toBeVisible({timeout:15000});
 await arrival.getByRole('button',{name:/^Aldric.*Fireproof/}).click();
 await expect(arrival).toHaveCount(0);
 const before=await page.evaluate(silkState);
 expect(before).toMatchObject({stock:2,crossbowStock:1,inventory:{LT054:0,LT043:2,LT039:2,EQ054:0}});
 await page.locator('#search').click();
 await page.waitForFunction(()=>pSearch?.card?.id==='SD001');
 await page.locator('#resolveSearch').click();
 const after={...before,stock:1,actions:before.actions-1,inventory:{...before.inventory,LT054:1}};
 await expect.poll(()=>page.evaluate(silkState),{timeout:15000}).toEqual(after);
 return after;
}

async function silkCrossbow(page){
 const before=await page.evaluate(silkState),activity=await openActivities(page,'Aldric');
 await activity.getByRole('button',{name:'Craft',exact:true}).click();
 await expect(activity).toContainText('Chosen: Craft');
 await page.locator('#invTabCrafting').click();
 await page.locator('#craftSearch').fill('CR015');
 const card=page.locator('#craftingList .craftRecipe').filter({hasText:'CR015 — Heavy Crossbow'});
 await expect(card).toContainText('Tier II · Downtime · 40 Gold · Tool: Forge');
 await expect(card).toContainText('Spider Silk x1');
 await card.getByRole('button',{name:'Craft',exact:true}).click();
 const after={...before,gold:before.gold-40,crossbowStock:0,
  inventory:{LT039:0,LT043:0,LT054:0,EQ054:1},discard:['LT039','LT039','LT043','LT043','LT054']};
 await expect.poll(()=>page.evaluate(silkState),{timeout:15000}).toEqual(after);
 return after;
}

isolated('Q009 Lava Vent Hidden Cache supplies Spider Silk for the real Heavy Crossbow Forge craft',async({page,server})=>{
 test.setTimeout(95000);
 await open(page,server);
 await page.evaluate(stageLavaVent,{online:false,silk:true});
 const acquired=await earnCaveSilk(page);
 const earned=await page.evaluate(()=>serializableGameState());
 expect(silkState(earned.game)).toEqual(acquired);
 await page.evaluate(seed,{hero:'Aldric',earned});
 const completed=await silkCrossbow(page);
 const save=await page.evaluate(()=>buildSaveFile('Cave Silk Heavy Crossbow'));
 await page.evaluate(save=>{closeInventory();lobbyClose();applyLoadedSave(save)},save);
 await expect.poll(()=>page.evaluate(silkState)).toEqual(completed);
});

isolated('Two-client Q009 Cave Search transfers one Spider Silk into a saved Heavy Crossbow craft',async({browser,server})=>{
 test.setTimeout(120000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try{
  const [actor,peer]=await Promise.all(contexts.map(context=>context.newPage()));
  await Promise.all([open(actor,server),open(peer,server)]);
  const cave=makeRoom(server,await actor.evaluate(stageLavaVent,{online:true,silk:true}),'SPIDERSILKCAVE');
  await join(actor,cave.code,'Aldric',{downtime:false});await join(peer,cave.code,'Lyra',{downtime:false});
  await actor.evaluate(()=>ascRoomTurn33618.claim());
  await actor.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  const acquired=await earnCaveSilk(actor);
  await expect.poll(()=>peer.evaluate(silkState),{timeout:15000}).toEqual(acquired);
  const earned=cave.read();
  expect(silkState(earned.game)).toEqual(acquired);
  await Promise.all([open(actor,server),open(peer,server)]);
  const forge=makeRoom(server,await actor.evaluate(seed,{hero:'Aldric',earned}),'SPIDERSILKFORGE');
  await join(actor,forge.code,'Aldric');await join(peer,forge.code,'Lyra');
  const completed=await silkCrossbow(actor);
  await expect.poll(()=>peer.evaluate(silkState),{timeout:15000}).toEqual(completed);
  expect(silkState(forge.read().game)).toEqual(completed);
  await open(peer,server);await join(peer,forge.code,'Lyra');
  await expect.poll(()=>peer.evaluate(silkState),{timeout:15000}).toEqual(completed);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});
