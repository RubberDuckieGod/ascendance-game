'use strict';

const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
const net=require('node:net');
const os=require('node:os');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {once}=require('node:events');

const isolated=test.extend({server:async({},use)=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-native-steel-ingot-'));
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
  if(child?.exitCode===null&&child.signalCode===null){const ended=once(child,'exit');child.kill('SIGTERM');await ended}
  fs.rmSync(dir,{recursive:true,force:true});
 }
}});

isolated.use({acceptDownloads:true});

const expectedCopies=6;

function arrange({hero,expectedCopies,materials=[['LT049',1],['LT047',1]]}){
 const party=hero==='Aldric'?['Aldric']:['Aldric','Lyra'];
 const quest='Q001',siteId='L000';
 init(quest,party);
 g.campaign.instanceId32537=`steel-ingot-${hero}`;
 if(!ascMasterworksDowntimeCapability1061.activateFresh(g))throw Error('The prepared campaign did not enable Masterworks.');
 const forge=g.tiles['0,0'];
 if(forge?.id!==siteId)throw Error('Expected Stonebrook’s authored Forge.');
 g.tiles={'0,0':{...structuredClone(forge),revealed:true,visited:true,revealResolved:true,enemies:[]}};
 g.hero={x:0,y:0};
 if(party.includes('Lyra'))Object.assign(g.lyra,{x:0,y:0});
 const outcome={quest,day:1,outcome:'Completed'};
 Object.assign(g.campaign,{day:2,downtime:true,lastQuestOutcome:outcome,history:[outcome],afterQuestExplore32920:{active:false},
  afterQuestExploreDismissed32920:{[quest]:true},serviceAccess:{[siteId]:true},professionMastery3280:{Blacksmithing:2},factionReputation3342:{}});
 g.campaign.questStatus[quest]='Completed';g.campaign.q001.resolved=true;
 g.gold=120;
 g.lootDiscard=[];
 const stock=g.lootDeck.filter(id=>id==='LT039').length;
 if(stock!==expectedCopies)throw Error(`Expected ${expectedCopies} Steel Ingots in fresh supply, found ${stock}.`);
 for(const [id,qty] of materials){
  for(let index=0;index<qty;index++){
   const copy=g.lootDeck.indexOf(id);
   if(copy<0)throw Error(`The starting stock did not contain ${id}.`);
   g.lootDeck.splice(copy,1);
  }
  addInventoryItem(hero,id,'loot',qty);
 }
 const swordIndex=g.equipmentDecks.Uncommon.indexOf('EQ004');
 if(swordIndex>=0)g.equipmentDecks.Uncommon.splice(swordIndex,1);
 else if(!party.some(h=>g.inventory[h].some(item=>item.id==='EQ004'&&item.qty===1))){
  throw Error('Expected one ordinary Steel Longsword in party supply.');
 }
 for(const h of party)g.inventory[h]=g.inventory[h].filter(item=>item.id!=='EQ004');
 addInventoryItem(hero,'EQ004','equipment',1);
 g.activeHero='Aldric';lobbyClose();render();
 const state=serializableGameState();state.adventureStarted32723=state.game.adventureStarted32723=true;
 return state;
}

async function open(page,server){
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascDowntime33622&&window.ascMasterworksDowntimeCapability1061&&window.ascMasterworksSalvage1061);
}

async function join(page,code,hero){
 await page.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpFreshNewGame32529=false;mpConnect()},{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1'&&g.campaign.downtime&&ascMasterworksDowntimeCapability1061.enabled(g));
}

async function openActivities(page){
 await page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}).click();
 await page.locator('#invTabDowntime').click();
}

const activityCard=(page,hero)=>page.locator(`[data-downtime-hero33622="${hero}"]`);

async function salvage(page,hero){
 const card=activityCard(page,hero),picker=card.getByLabel('Item to salvage');
 await card.getByRole('searchbox',{name:'Find salvage item'}).fill('Steel Longsword');
 const label='Steel Longsword · Inventory → 1 × Steel Ingot';
 await expect(picker.locator('option').filter({hasText:label})).toHaveCount(1);
 await picker.selectOption({label});
 await card.getByRole('button',{name:'Salvage item',exact:true}).click();
 await expect(card).toContainText('Preparation completed: Salvaging.');
 await expect(card.getByRole('button',{name:'Salvage item',exact:true})).toHaveCount(0);
}

const huntingTrap={id:'CR139',name:'Hunting Trap',materials:['Steel Ingot x1','Leather Hide x1','Flexible Reed x1']};
const towerShield={id:'CR016',name:'Tower Shield',materials:['Steel Ingot x3','Hardwood Plank x2']};

async function recipe(page,hero,printed=huntingTrap){
 const activity=activityCard(page,hero);
 await activity.getByRole('button',{name:'Craft',exact:true}).click();
 await expect(activity).toContainText('Chosen: Craft');
 await page.locator('#invTabCrafting').click();
 await page.locator('#craftSearch').fill(printed.id);
 const card=page.locator('#craftingList .craftRecipe').filter({hasText:`${printed.id} — ${printed.name}`});
 await expect(card).toContainText('Tool: Forge');
 for(const material of printed.materials)await expect(card).toContainText(material);
 return card.getByRole('button',{name:'Craft',exact:true});
}

function inspect(hero,game=g){
 const rows=game.inventory[hero]||[],ids=['EQ004','LT039','LT049','LT047','LT022','LT043','EQ079'];
 return {gold:game.gold,actions:hero==='Aldric'?game.actions:game.lyra.actions,
  inventory:Object.fromEntries(ids.map(id=>[id,rows.filter(row=>row.id===id).reduce((qty,row)=>qty+Number(row.qty),0)])),
  otherInventory:Object.fromEntries(game.partyHeroes.filter(h=>h!==hero).map(h=>[h,game.inventory[h]])),
  stock:game.lootDeck.filter(id=>id==='LT039').length,discard:game.lootDiscard,uncommon:game.equipmentDecks.Uncommon,
  equipped:game.equipped[hero],preparation:game.campaign.masterworksPreparation1061?.receipts??[],stockVersion:game.campaign.steelIngotStock1061};
}

function expectedSalvage(start,hero){
 return {...start,inventory:{...start.inventory,EQ004:0,LT039:1},stock:start.stock-1,uncommon:[...start.uncommon,'EQ004'],
  preparation:[{hero,activity:'DT09',details:{source:'inventory',itemId:'EQ004',materialId:'LT039',quantity:1}}]};
}

function expectedCraft(salvaged){
 return {...salvaged,gold:108,inventory:{...salvaged.inventory,EQ004:0,LT039:0,LT049:0,LT047:0,LT022:1},discard:['LT039','LT049','LT047']};
}

async function request(page,data){
 return page.evaluate(data=>new Promise(resolve=>{
  const receive=mpHandleMessage;
  mpHandleMessage=function(message){
   if(message.data?.id===data.id&&/^DOWNTIME_COMMAND_(ACK|REJECTED)$/.test(message.type)){mpHandleMessage=receive;resolve(message)}
   return receive.apply(this,arguments);
  };
  mpSend('DOWNTIME_COMMAND',data);
 }),data);
}

const startingInventory={EQ004:1,LT039:0,LT049:1,LT047:1,LT022:0,LT043:0,EQ079:0};

async function exportSave(page,name){
 page.once('dialog',dialog=>dialog.accept(name));
 const download=page.waitForEvent('download');
 await page.evaluate(()=>saveGameFile());
 return JSON.parse(fs.readFileSync(await (await download).path(),'utf8'));
}

async function pickSaveFile(page,save){
 const file=page.waitForEvent('filechooser');
 await page.getByRole('button',{name:'Load Game',exact:true}).click();
 await (await file).setFiles({name:'steel-ingot.ascendance.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(save))});
}

function steelStock(game=g){
 const count=rows=>(rows||[]).reduce((qty,row)=>qty+(typeof row==='string'?Number(row==='LT039'):row?.id==='LT039'?Number(row.qty??1):0),0);
 return {available:count(game.lootDeck),carried:count(game.inventory.Aldric),discarded:count(game.lootDiscard),version:game.campaign.steelIngotStock1061};
}

isolated('Solo Steel Longsword salvage supplies the Steel Ingot for a Stonebrook Hunting Trap',async({page,server})=>{
 test.setTimeout(65000);
 const hero='Aldric';
 await open(page,server);await page.evaluate(arrange,{hero,expectedCopies});
 const before=await page.evaluate(inspect,hero);
 expect(before.inventory).toEqual(startingInventory);
 expect(before.stock).toBe(expectedCopies);
 expect(before.stockVersion).toBe(expectedCopies);
 expect(Object.values(before.equipped).flat()).not.toContain('EQ004');
 await openActivities(page);await salvage(page,hero);
 const salvaged=expectedSalvage(before,hero);
 expect(salvaged.stock).toBe(expectedCopies-1);
 await expect.poll(()=>page.evaluate(inspect,hero)).toEqual(salvaged);
 const craft=await recipe(page,hero);
 await expect(craft).toBeEnabled();await craft.click();
 const crafted=expectedCraft(salvaged);
 await expect.poll(()=>page.evaluate(inspect,hero)).toEqual(crafted);
 await expect(craft).toBeDisabled();
 const exported=await exportSave(page,'Steel Ingot at Stonebrook');
 expect(inspect(hero,exported.state.game)).toEqual(crafted);
 await open(page,server);await page.evaluate(saved=>{applyLoadedSave(saved);lobbyClose()},exported);
 expect(await page.evaluate(inspect,hero)).toEqual(crafted);
});

isolated('Two-client Steel Ingot salvage and Hunting Trap crafting each settle once across rejoin',async({browser,server})=>{
 test.setTimeout(70000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try{
  const [peer,actor]=await Promise.all(contexts.map(context=>context.newPage()));
  const hero='Lyra',commands=[];
  actor.on('websocket',socket=>socket.on('framesent',({payload})=>{
   const message=JSON.parse(String(payload));
   if(message.type==='DOWNTIME_COMMAND'&&['PREPARATION','CRAFT_RECIPE'].includes(message.data.op))commands.push(message.data);
  }));
  await Promise.all([open(peer,server),open(actor,server)]);
  const seeded=await peer.evaluate(arrange,{hero,expectedCopies}),code=`STEELINGOT${Date.now()}`,file=path.join(server.dir,code+'.json');
  fs.writeFileSync(file,JSON.stringify({room:code,state:seeded}));
  await join(peer,code,'Aldric');await join(actor,code,hero);
  const before=await actor.evaluate(inspect,hero);
  expect(before.inventory).toEqual(startingInventory);
  expect(before.stock).toBe(expectedCopies);
  expect(before.stockVersion).toBe(expectedCopies);
  expect(Object.values(before.equipped).flat()).not.toContain('EQ004');
  await openActivities(actor);await salvage(actor,hero);
  const salvaged=expectedSalvage(before,hero);
  expect(salvaged.stock).toBe(expectedCopies-1);
  for(const page of [actor,peer])await expect.poll(()=>page.evaluate(inspect,hero)).toEqual(salvaged);
  const craft=await recipe(actor,hero);
  await expect(craft).toBeEnabled();await craft.click();
  const crafted=expectedCraft(salvaged);
  for(const page of [actor,peer])await expect.poll(()=>page.evaluate(inspect,hero)).toEqual(crafted);
  await expect(craft).toBeDisabled();
  const [salvageCommand,craftCommand]=commands;
  expect(commands).toHaveLength(2);
  expect(salvageCommand).toMatchObject({hero,op:'PREPARATION',type:'DT09'});
  expect(craftCommand).toMatchObject({hero,op:'CRAFT_RECIPE',recipeId:'CR139'});
  const persisted=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  expect(inspect(hero,persisted())).toEqual(crafted);
  expect(persisted().downtimeAuthority33622.commands[craftCommand.id].result).toMatchObject({recipeId:'CR139',goldSpent:12,
   materials:[{id:'LT039',qty:1},{id:'LT049',qty:1},{id:'LT047',qty:1}]});
  expect((await request(peer,{...craftCommand,id:`${craftCommand.id}-wrong-owner`})).type).toBe('DOWNTIME_COMMAND_REJECTED');
  expect((await request(actor,salvageCommand)).data.duplicate).toBe(true);
  expect((await request(actor,craftCommand)).data.duplicate).toBe(true);
  await actor.evaluate(()=>mpSocket.close());await actor.waitForFunction(()=>!mpConnected());
  await open(actor,server);await join(actor,code,hero);
  expect(await actor.evaluate(inspect,hero)).toEqual(crafted);
  expect((await request(actor,craftCommand)).data.duplicate).toBe(true);
  expect(inspect(hero,persisted())).toEqual(crafted);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

isolated('Solo Tower Shield uses three of the six printed Steel Ingots at the Stonebrook Forge',async({page,server})=>{
 const hero='Aldric',materials=[['LT039',3],['LT043',2]];
 await open(page,server);await page.evaluate(arrange,{hero,expectedCopies,materials});
 const before=await page.evaluate(inspect,hero);
 expect(before.inventory).toMatchObject({LT039:3,LT043:2,EQ079:0});
 expect(before.uncommon.filter(id=>id==='EQ079')).toEqual(['EQ079']);
 expect(before).toMatchObject({stock:3,stockVersion:6,gold:120,discard:[]});
 await openActivities(page);
 const craft=await recipe(page,hero,towerShield);
 await expect(craft).toBeEnabled();await craft.click();
 await expect.poll(()=>page.evaluate(inspect,hero)).toEqual({...before,gold:75,
  uncommon:before.uncommon.filter(id=>id!=='EQ079'),
  inventory:{...before.inventory,LT039:0,LT043:0,EQ079:1},discard:['LT039','LT039','LT039','LT043','LT043']});
 await expect(craft).toBeDisabled();
});

isolated('Solo older save adds exactly four Steel Ingots to stock once',async({page,server})=>{
 await open(page,server);
 const state=await page.evaluate(arrange,{hero:'Aldric',expectedCopies});
 const legacy=state.game;
 delete legacy.campaign.steelIngotStock1061;
 legacy.lootDeck=legacy.lootDeck.filter(id=>id!=='LT039');
 legacy.inventory.Aldric.push({id:'LT039',kind:'loot',key:'loot:LT039',qty:1});
 legacy.lootDiscard.push('LT039');
 expect(steelStock(legacy)).toEqual({available:0,carried:1,discarded:1,version:undefined});
 await pickSaveFile(page,{format:'ascendance-save',saveFileVersion:1,name:'Legacy Steel Ingot Stock',state});
 const migrated={available:4,carried:1,discarded:1,version:6};
 await expect.poll(()=>page.evaluate(steelStock)).toEqual(migrated);
 const current=await exportSave(page,'Migrated Steel Ingot Stock');
 expect(steelStock(current.state.game)).toEqual(migrated);
 await open(page,server);await page.evaluate(()=>lobbyClose());
 await pickSaveFile(page,current);
 await expect.poll(()=>page.evaluate(steelStock)).toEqual(migrated);
});
