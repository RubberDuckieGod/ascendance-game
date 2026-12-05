'use strict';

const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
const net=require('node:net');
const os=require('node:os');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {once}=require('node:events');

const isolated=test.extend({server:async({},use)=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-native-refined-iron-'));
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

function arrange(hero){
 const party=hero==='Aldric'?['Aldric']:['Aldric','Lyra'];
 const quest='Q001',siteId='L000';
 init(quest,party);
 g.campaign.instanceId32537=`refined-iron-${hero}`;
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
 for(const [id,qty] of [['LT032',1],['LT051',1]]){
  for(let index=0;index<qty;index++){
   const copy=g.lootDeck.indexOf(id);
   if(copy<0)throw Error(`The starting stock did not contain ${id}.`);
   g.lootDeck.splice(copy,1);
  }
  addInventoryItem(hero,id,'loot',qty);
 }
 // Keep the actual pending stock of the Refined Iron cards and unrelated remaining supplies.
 g.lootDeck=g.lootDeck.filter(id=>['LT038','LT049','LT026'].includes(id));
 if(g.lootDeck.filter(id=>id==='LT038').length!==4){
  throw Error('Expected all four printed Refined Iron cards in stock.');
 }
 const crossbowIndex=g.equipmentDecks.Common.indexOf('EQ053');
 if(crossbowIndex>=0)g.equipmentDecks.Common.splice(crossbowIndex,1);
 else if(!party.some(h=>g.inventory[h].some(item=>item.id==='EQ053'&&item.qty===1))){
  throw Error('Expected one ordinary Light Crossbow in party supply.');
 }
 for(const h of party)g.inventory[h]=g.inventory[h].filter(item=>item.id!=='EQ053');
 addInventoryItem(hero,'EQ053','equipment',1);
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
 await card.getByRole('searchbox',{name:'Find salvage item'}).fill('Light Crossbow');
 const label='Light Crossbow · Inventory → 1 × Refined Iron';
 await expect(picker.locator('option').filter({hasText:label})).toHaveCount(1);
 await picker.selectOption({label});
 await card.getByRole('button',{name:'Salvage item',exact:true}).click();
 await expect(card).toContainText('Preparation completed: Salvaging.');
 await expect(card.getByRole('button',{name:'Salvage item',exact:true})).toHaveCount(0);
}

const lockpick={id:'CR143',name:'Lockpick Set',materials:['Copper Ore x1','Refined Iron x1','Fine Leather x1']};

async function recipe(page,hero,printed=lockpick){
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
 const rows=game.inventory[hero]||[],ids=['EQ053','LT038','LT032','LT051','LT026'];
 return {gold:game.gold,actions:hero==='Aldric'?game.actions:game.lyra.actions,
  inventory:Object.fromEntries(ids.map(id=>[id,rows.filter(row=>row.id===id).reduce((qty,row)=>qty+Number(row.qty),0)])),
  otherInventory:Object.fromEntries(game.partyHeroes.filter(h=>h!==hero).map(h=>[h,game.inventory[h]])),
  deck:game.lootDeck,discard:game.lootDiscard,common:game.equipmentDecks.Common,
  preparation:game.campaign.masterworksPreparation1061?.receipts??[],
  stockVersion:game.campaign.refinedIronStock1061};
}

function expectedSalvage(start,hero){
 const deck=[...start.deck];
 deck.splice(deck.indexOf('LT038'),1);
 return {...start,inventory:{...start.inventory,EQ053:0,LT038:1},deck,common:[...start.common,'EQ053'],
  preparation:[{hero,activity:'DT09',details:{source:'inventory',itemId:'EQ053',materialId:'LT038',quantity:1}}]};
}

function expectedCraft(salvaged){
 const deck=[...salvaged.deck];
 expect(deck).toContain('LT026');
 deck.splice(deck.indexOf('LT026'),1);
 return {...salvaged,deck,gold:108,inventory:{EQ053:0,LT038:0,LT032:0,LT051:0,LT026:1},discard:['LT032','LT038','LT051']};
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

const startingInventory={EQ053:1,LT038:0,LT032:1,LT051:1,LT026:0};

async function exportSave(page,name){
 page.once('dialog',dialog=>dialog.accept(name));
 const download=page.waitForEvent('download');
 await page.evaluate(()=>saveGameFile());
 return JSON.parse(fs.readFileSync(await (await download).path(),'utf8'));
}

async function pickSaveFile(page,save){
 const file=page.waitForEvent('filechooser');
 await page.getByRole('button',{name:'Load Game',exact:true}).click();
 await (await file).setFiles({name:'refined-iron.ascendance.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(save))});
}

function stock(game=g){
 const count=rows=>(rows||[]).reduce((qty,row)=>qty+(typeof row==='string'?Number(row==='LT038'):row?.id==='LT038'?Number(row.qty??1):0),0);
 return {available:count(game.lootDeck),carried:count(game.inventory.Aldric),discarded:count(game.lootDiscard),version:game.campaign.refinedIronStock1061};
}

isolated('Solo Refined Iron transfers from Light Crossbow salvage into a Stonebrook Lockpick Set',async({page,server})=>{
 test.setTimeout(65000);
 const hero='Aldric';
 await open(page,server);await page.evaluate(arrange,hero);
 const before=await page.evaluate(inspect,hero);
 expect(before.inventory).toEqual(startingInventory);
 expect(await page.evaluate(()=>g.campaign.refinedIronStock1061)).toBe(4);
 await openActivities(page);await salvage(page,hero);
 const salvaged=expectedSalvage(before,hero);
 expect(salvaged.deck.filter(id=>id==='LT038')).toHaveLength(3);
 await expect.poll(()=>page.evaluate(inspect,hero)).toEqual(salvaged);
 const craft=await recipe(page,hero);
 await expect(craft).toBeEnabled();await craft.click();
 const crafted=expectedCraft(salvaged);
 await expect.poll(()=>page.evaluate(inspect,hero)).toEqual(crafted);
 await expect(craft).toBeDisabled();
 const exported=await exportSave(page,'Refined Iron at Stonebrook');
 expect(inspect(hero,exported.state.game)).toEqual(crafted);
 await open(page,server);await page.evaluate(saved=>{applyLoadedSave(saved);lobbyClose()},exported);
 expect(await page.evaluate(inspect,hero)).toEqual(crafted);
});

isolated('Two-client Refined Iron salvage and Lockpick Set crafting each settle once across rejoin',async({browser,server})=>{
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
  const seeded=await peer.evaluate(arrange,hero),code=`REFINEDIRON${Date.now()}`,file=path.join(server.dir,code+'.json');
  fs.writeFileSync(file,JSON.stringify({room:code,state:seeded}));
  await join(peer,code,'Aldric');await join(actor,code,hero);
  const before=await actor.evaluate(inspect,hero);
  expect(before.inventory).toEqual(startingInventory);
  expect(before.stockVersion).toBe(4);
  expect(before.deck.filter(id=>id==='LT038')).toHaveLength(4);
  await openActivities(actor);await salvage(actor,hero);
  const salvaged=expectedSalvage(before,hero);
  expect(salvaged.deck.filter(id=>id==='LT038')).toHaveLength(3);
  for(const page of [actor,peer])await expect.poll(()=>page.evaluate(inspect,hero)).toEqual(salvaged);
  const craft=await recipe(actor,hero);
  await expect(craft).toBeEnabled();await craft.click();
  const crafted=expectedCraft(salvaged);
  for(const page of [actor,peer])await expect.poll(()=>page.evaluate(inspect,hero)).toEqual(crafted);
  await expect(craft).toBeDisabled();
  const [salvageCommand,craftCommand]=commands;
  expect(commands).toHaveLength(2);
  expect(salvageCommand).toMatchObject({hero,op:'PREPARATION',type:'DT09'});
  expect(craftCommand).toMatchObject({hero,op:'CRAFT_RECIPE',recipeId:'CR143'});
  const persisted=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  expect(inspect(hero,persisted())).toEqual(crafted);
  expect(persisted().downtimeAuthority33622.commands[craftCommand.id].result).toMatchObject({recipeId:'CR143',goldSpent:12,
   materials:[{id:'LT032',qty:1},{id:'LT038',qty:1},{id:'LT051',qty:1}]});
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

isolated('Solo older save gains two Refined Iron stock copies once while keeping its carried and discarded copies',async({page,server})=>{
 await open(page,server);
 const state=await page.evaluate(arrange,'Aldric');
 const legacy=state.game;
 delete legacy.campaign.refinedIronStock1061;
 legacy.lootDeck=legacy.lootDeck.filter(id=>id!=='LT038');
 legacy.inventory.Aldric.push({id:'LT038',kind:'loot',key:'loot:LT038',qty:1});
 legacy.lootDiscard.push('LT038');
 expect(stock(legacy)).toEqual({available:0,carried:1,discarded:1,version:undefined});
 await pickSaveFile(page,{format:'ascendance-save',saveFileVersion:1,name:'Legacy Refined Iron Stock',state});
 const migrated={available:2,carried:1,discarded:1,version:4};
 await expect.poll(()=>page.evaluate(stock)).toEqual(migrated);
 const current=await exportSave(page,'Migrated Refined Iron Stock');
 expect(stock(current.state.game)).toEqual(migrated);
 await open(page,server);await page.evaluate(()=>lobbyClose());
 await pickSaveFile(page,current);
 await expect.poll(()=>page.evaluate(stock)).toEqual(migrated);
});

isolated('Solo native Forge crafts Chain Shirt with three Refined Iron and Scale Mail with four',async({page,server})=>{
 const armor=[{id:'CR044',name:'Chain Shirt',iron:3,hide:1,gold:20,result:'EQ086'},
  {id:'CR047',name:'Scale Mail',iron:4,hide:2,gold:40,result:'EQ087'}];
 const hero='Aldric';
 for(const item of armor)await test.step(item.name,async()=>{
  await open(page,server);await page.evaluate(arrange,hero);
  await page.evaluate(({iron,hide})=>{
   for(const [id,quantity] of [['LT038',iron],['LT049',hide]]){
    for(let copy=0;copy<quantity;copy++){
     const index=g.lootDeck.indexOf(id);
     if(index<0)throw Error(`The Forge fixture is missing a printed ${id} copy.`);
     g.lootDeck.splice(index,1);
    }
    addInventoryItem('Aldric',id,'loot',quantity);
   }
  },item);
  const read=()=>page.evaluate(result=>{
   const held=id=>g.inventory.Aldric.filter(row=>row.id===id).reduce((qty,row)=>qty+Number(row.qty),0);
   return {iron:held('LT038'),hide:held('LT049'),result:held(result),stock:g.lootDeck.filter(id=>id==='LT038').length,
    discard:g.lootDiscard,gold:g.gold,actions:g.actions};
  },item.result);
  const before=await read();
  expect(before).toMatchObject({iron:item.iron,hide:item.hide,stock:4-item.iron,discard:[]});
  await openActivities(page);
  const craft=await recipe(page,hero,{...item,materials:[`Refined Iron x${item.iron}`,`Leather Hide x${item.hide}`]});
  await expect(craft).toBeEnabled();await craft.click();
  await expect.poll(read).toEqual({...before,iron:0,hide:0,result:before.result+1,gold:before.gold-item.gold,
   discard:[...Array(item.iron).fill('LT038'),...Array(item.hide).fill('LT049')]});
 });
});
