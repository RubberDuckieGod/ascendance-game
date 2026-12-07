'use strict';

const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
const net=require('node:net');
const os=require('node:os');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {once}=require('node:events');

const isolated=test.extend({server:async({},use)=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-native-dwarven-steel-'));
 const socket=net.createServer().listen(0,'127.0.0.1');
 await once(socket,'listening');
 const port=socket.address().port;
 await new Promise(resolve=>socket.close(resolve));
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

const fortress={id:'CR093',name:'Fortress Plate',materials:['Steel Ingot x6','Dwarven Steel Bar x2','Thick Hide x2']};
const refining={id:'CR150',name:'Dwarven Steel',materials:['Steel Ingot x2','Mythril Ore x1','Enchanted Dust x1']};
const workshop='[data-forgotten-forge-reward="steel"]';

function inspect(game=g){
 const slots=['LT039','LT050','LT100','LT037','LT064','EQ093'];
 const count=(rows,id)=>(rows||[]).reduce((qty,row)=>qty+(typeof row==='string'?Number(row===id):row?.id===id?Number(row.qty??1):0),0);
 return {inventory:Object.fromEntries(slots.map(id=>[id,count(game.inventory.Aldric,id)])),gold:game.gold,actions:game.actions,
  available:count(game.lootDeck,'LT100'),steel:count(game.lootDeck,'LT039'),plateStock:count(game.equipmentDecks.Epic,'EQ093'),discard:game.lootDiscard};
}

function stageApproach(online){
 init('Q009',online?['Aldric','Lyra']:['Aldric']);
 g.campaign.instanceId32537='dwarven-steel-'+(online?'room':'solo');
 if(!ascMasterworksDowntimeCapability1061.activateFresh(g))throw Error('The fixture did not enable Masterworks.');
 const cavern=structuredClone(LOCS.find(tile=>tile.id==='L026'));
 const forge=structuredClone(LOCS.find(tile=>tile.id==='L035'));
 g.tiles={'0,0':{...cavern,revealed:true,revealResolved:true,visited:true,enemies:[]}};
 g.hero={x:0,y:0};
 const route=legal(forge,{x:0,y:0})[0];
 if(!route)throw Error('Expected a legal connection from Crystal Cavern to Forgotten Forge.');
 const destination=`${route.x},${route.y}`;
 g.tiles[destination]={...forge,edges:route.edges,revealed:true,revealResolved:true,visited:false,enemies:[],enc:true,searchCount:0};
 if(online)Object.assign(g.lyra,{x:0,y:0});
 g.pool=g.pool.filter(tile=>!['L026','L035'].includes(tile.id));
 g.gold=200;
 g.actions=3;
 g.lootDiscard=[];
 for(const [id,quantity] of [['LT039',6],['LT050',2]]){
  for(let copy=0;copy<quantity;copy++){
   const index=g.lootDeck.indexOf(id);
   if(index<0)throw Error(`The actual Loot Deck was missing a printed ${id}.`);
   g.lootDeck.splice(index,1);
  }
  addInventoryItem('Aldric',id,'loot',quantity);
 }
 // Retain only the physical bar copies and an unrelated forest material.
 // A source-matched Search cannot select the forest material here.
 g.lootDeck=g.lootDeck.filter(id=>['LT100','LT041'].includes(id));
 if(g.lootDeck.filter(id=>id==='LT100').length!==3)throw Error('Expected three physical Dwarven Steel Bars.');
 const encounter=g.encDeck.find(card=>card.id==='EN017');
 const search=g.searchDeck.find(card=>card.id==='SD001');
 if(!encounter||!search)throw Error('Expected the authored Saboteur’s Cache and Hidden Cache cards.');
 // Keep the fixture on the no-combat, no-Loot EN017 branch; L035 itself rolls Severity.
 g.encDeck=[{...encounter,fixedSeverity:3}];g.encDiscard=[];g.searchDeck=[search];
 g.forceNextEncounterSeverity320=3;
 g.activeHero='Aldric';lobbyClose();render();
 const state=serializableGameState();state.adventureStarted32723=state.game.adventureStarted32723=true;
 return {destination,state};
}

function stageHighForge({earned=null,held=0}={}){
 init('Q027',earned?.game.partyHeroes??['Aldric']);
 g.campaign.instanceId32537=earned?.game.campaign.instanceId32537??'dwarven-steel-refining';
 if(!ascMasterworksDowntimeCapability1061.activateFresh(g))throw Error('The Forge fixture did not enable Masterworks.');
 const forge=structuredClone(LOCS.find(tile=>tile.id==='L089'));
 g.tiles={'0,0':{...forge,revealed:true,revealResolved:true,visited:true,enemies:[]}};
 g.hero={x:0,y:0};
 if(g.partyHeroes.includes('Lyra'))Object.assign(g.lyra,{x:0,y:0});
 const outcome={quest:'Q027',day:1,outcome:'Completed'};
 Object.assign(g.campaign,{day:2,downtime:true,lastQuestOutcome:outcome,history:[outcome],
  afterQuestExplore32920:{active:false},afterQuestExploreDismissed32920:{Q027:true},serviceAccess:{L089:true},professionMastery3280:{Blacksmithing:7},factionReputation3342:{}});
 g.campaign.questStatus.Q027='Completed';
 g.lootDiscard=[];
 g.gold=200;
 if(earned){
  // Prepare the later Forge board, retaining the actual inventory and finite stock earned earlier.
  for(const field of ['inventory','equipped','lootDeck','lootDiscard','equipmentDecks','gold'])g[field]=structuredClone(earned.game[field]);
 }else{
  for(const [id,quantity] of [['LT039',2],['LT037',1],['LT064',1],['LT100',held]]){
   for(let copy=0;copy<quantity;copy++){
    const index=g.lootDeck.indexOf(id);
    if(index<0)throw Error(`The Forge fixture is missing a printed ${id} copy.`);
    g.lootDeck.splice(index,1);
   }
   if(quantity)addInventoryItem('Aldric',id,'loot',quantity);
  }
 }
 g.activeHero='Aldric';lobbyClose();render();
 const state=serializableGameState();state.adventureStarted32723=state.game.adventureStarted32723=true;
 return state;
}

async function open(page,server){
 page.on('dialog',dialog=>dialog.dismiss());
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascDowntime33622&&window.ascFirstVisit1061&&window.ascMasterworksDowntimeCapability1061);
}

async function join(page,code,hero){
 await page.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpFreshNewGame32529=false;mpConnect()},{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}

async function saveToRoom(server,state,prefix){
 const code=`${prefix}${Date.now()}`,file=path.join(server.dir,code+'.json');
 fs.writeFileSync(file,JSON.stringify({room:code,state}));
 return {code,read:()=>JSON.parse(fs.readFileSync(file,'utf8')).state};
}

async function earnBars(page,destination){
 const offer=page.locator(workshop);
 await page.locator(`.tile[data-key="${destination}"] .tname`).click();
 await page.waitForFunction(()=>pEnc?.card?.id==='EN017');
 expect(await page.evaluate(()=>Number(pEnc.severity??pEnc.roll))).toBe(3);
 expect(await offer.isVisible()&&await offer.isEnabled()).toBe(false);
 await page.locator('#resolveEnc').click();
 await expect(offer).toBeEnabled({timeout:15000});
 await offer.click();
 await expect.poll(()=>page.evaluate(()=>({held:g.inventory.Aldric.find(row=>row.id==='LT100')?.qty??0,deck:g.lootDeck.filter(id=>id==='LT100').length}))).toEqual({held:1,deck:2});
 expect(await offer.isVisible()&&await offer.isEnabled()).toBe(false);
 const award=await page.evaluate(()=>g.firstVisitCaches1061?.entries?.L035??g.firstVisitCacheSolo1061?.entries?.L035);
 expect(award).toMatchObject({hero:'Aldric',stage:'resolved',reward:{itemIds:['LT100']}});
 const search=page.locator('#search');
 await expect(search).toBeEnabled();await search.click();
 await page.waitForFunction(()=>pSearch?.card?.id==='SD001');
 await page.locator('#resolveSearch').click();
 await expect.poll(()=>page.evaluate(()=>({held:g.inventory.Aldric.find(row=>row.id==='LT100')?.qty??0,deck:g.lootDeck.filter(id=>id==='LT100').length}))).toEqual({held:2,deck:1});
 expect(await page.evaluate(destination=>g.tiles[destination].searchCount,destination)).toBe(1);
}

async function craftButton(page,recipe){
 await page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}).click();
 await page.locator('#invTabDowntime').click();
 const activity=page.locator('[data-downtime-hero33622="Aldric"]');
 await activity.getByRole('button',{name:'Craft',exact:true}).click();
 await expect(activity).toContainText('Chosen: Craft');
 await page.locator('#invTabCrafting').click();await page.locator('#craftSearch').fill(recipe.id);
 const card=page.locator('#craftingList .craftRecipe').filter({hasText:`${recipe.id} — ${recipe.name}`});
 await expect(card).toContainText('Tool: Master Forge');
 for(const material of recipe.materials)await expect(card).toContainText(material);
 return card.getByRole('button',{name:'Craft',exact:true});
}

function expectedPlate(before){
 return {...before,gold:before.gold-175,plateStock:0,inventory:{...before.inventory,LT039:0,LT050:0,LT100:0,EQ093:1},
  discard:[...before.discard,...Array(6).fill('LT039'),'LT100','LT100','LT050','LT050']};
}

isolated('A paid solo Hidden Cache finds Dwarven Steel only at the printed Rare Mines',async({page,server},info)=>{
 await open(page,server);
 const results=[];
 const observe=()=>page.evaluate(()=>({
  held:g.inventory.Aldric.find(row=>row.id==='LT100')?.qty??0,
  stock:g.lootDeck.length,actions:g.actions,searched:g.tiles['0,0'].searchCount,
 }));
 for(const [location,quest,awarded] of [['L018','Q009',1],['L031','Q009',1],['L098','Q025',1],['L095','Q025',0]]){
  await page.evaluate(({location,quest})=>{
   init(quest,['Aldric']);
   const tile=structuredClone(LOCS.find(row=>row.id===location));
   const search=g.searchDeck.find(row=>row.id==='SD001');
   const bars=g.lootDeck.filter(id=>id==='LT100');
   if(tile?.terrain!=='Mine'||!search||bars.length!==3)throw Error('Expected the printed Mine and three stocked bars.');
   if(!g.pool.some(row=>row.id===location))throw Error('Expected the Mine in its authored Quest pool.');
   g.tiles={'0,0':{...tile,revealed:true,revealResolved:true,visited:true,enemies:[],searchCount:0}};
   g.pool=g.pool.filter(row=>row.id!==location);
   g.hero={x:0,y:0};g.activeHero='Aldric';g.actions=3;
   g.searchDeck=[search];g.lootDeck=bars;g.lootDiscard=[];
   lobbySetMultiplayerControls('local','LOCAL-RARE-MINE','Aldric');
   lobbyClose();render();
  },{location,quest});
  const search=page.locator('#search');
  await expect(search).toBeEnabled();
  await search.click();
  await page.waitForFunction(()=>pSearch?.card?.id==='SD001');
  await page.locator('#resolveSearch').click();
  await expect.poll(observe).toEqual({held:awarded,stock:3-awarded,actions:2,searched:1});
  results.push({location,quest,...await observe()});
 }
 await info.attach('lt100-native-rare-mine-custody',{contentType:'application/json',body:JSON.stringify(results)});
});

isolated('Solo Workshop and paid Search supply both Dwarven Steel Bars for a Fortress Plate',async({page,server})=>{
 test.setTimeout(85000);
 await open(page,server);
 const {destination}=await page.evaluate(stageApproach,false);
 const start=await page.evaluate(inspect);
 expect(start).toMatchObject({available:3,inventory:{LT039:6,LT050:2,LT100:0,EQ093:0}});
 await earnBars(page,destination);
 const after=await page.evaluate(inspect);
 expect(after).toEqual({...start,gold:start.gold+20,actions:start.actions-2,available:1,inventory:{...start.inventory,LT100:2}});
 const earned=await page.evaluate(()=>serializableGameState());
 await page.evaluate(stageHighForge,{earned});
 const before=await page.evaluate(inspect);
 expect(before).toMatchObject({gold:after.gold,available:1,plateStock:1,inventory:after.inventory});
 const craft=await craftButton(page,fortress);
 await expect(craft).toBeEnabled();await craft.click();
 await expect.poll(()=>page.evaluate(inspect)).toEqual(expectedPlate(before));
 await expect(craft).toBeDisabled();
});

isolated('Two-client Workshop and Search awards survive into a prepared High Forge room and craft one Fortress Plate',async({browser,server})=>{
 test.setTimeout(100000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try{
  const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
  await Promise.all([open(owner,server),open(peer,server)]);
  const {destination,state}=await owner.evaluate(stageApproach,true),exploring=await saveToRoom(server,state,'STEELAPPROACH');
  await join(owner,exploring.code,'Aldric');await join(peer,exploring.code,'Lyra');
  await owner.evaluate(()=>ascRoomTurn33618.claim());
  await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  const start=inspect(exploring.read().game);
  expect(start).toMatchObject({available:3,inventory:{LT039:6,LT050:2,LT100:0,EQ093:0}});
  await earnBars(owner,destination);
  const after={...start,gold:start.gold+20,actions:start.actions-2,available:1,inventory:{...start.inventory,LT100:2}};
  await expect.poll(()=>peer.evaluate(inspect)).toEqual(after);
  expect(inspect(exploring.read().game)).toEqual(after);

  const earned=exploring.read();
  await Promise.all([open(owner,server),open(peer,server)]);
  const next=await owner.evaluate(stageHighForge,{earned}),crafting=await saveToRoom(server,next,'STEELHIGHFORGE');
  await join(owner,crafting.code,'Aldric');await join(peer,crafting.code,'Lyra');
  const before=inspect(crafting.read().game);
  expect(before).toMatchObject({gold:after.gold,available:1,plateStock:1,inventory:after.inventory});
  const button=await craftButton(owner,fortress);
  await expect(button).toBeEnabled();await button.click();
  const result=expectedPlate(before);
  await expect.poll(()=>peer.evaluate(inspect)).toEqual(result);
  await expect(button).toBeDisabled();
  expect(inspect(crafting.read().game)).toEqual(result);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

isolated('Solo Dwarven Steel transfers one stocked bar into inventory when up to two are already held',async({page,server})=>{
 test.setTimeout(65000);
 for(const held of [0,1,2])await test.step(`Starts with ${held} bars in inventory`,async()=>{
  await open(page,server);await page.evaluate(stageHighForge,{held});
  const before=await page.evaluate(inspect);
  expect(before).toMatchObject({available:3-held,inventory:{LT039:2,LT037:1,LT064:1,LT100:held}});
  const craft=await craftButton(page,refining);
  await expect(craft).toBeEnabled();await craft.click();
  await expect.poll(()=>page.evaluate(inspect)).toEqual({...before,available:before.available-1,gold:before.gold-85,
   inventory:{...before.inventory,LT039:0,LT037:0,LT064:0,LT100:held+1},discard:['LT039','LT039','LT037','LT064']});
  await expect(craft).toBeDisabled();
 });
});
