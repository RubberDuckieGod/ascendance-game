'use strict';

const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
const net=require('node:net');
const os=require('node:os');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {once}=require('node:events');

const isolated=test.extend({server:async({},use)=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-native-oak-timber-'));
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

function stageDenseWoods(hero){
 const party=hero==='Aldric'?['Aldric']:['Aldric','Lyra'];
 init('Q003',party);
 g.campaign.instanceId32537=`oak-timber-${hero}`;
 if(!ascMasterworksDowntimeCapability1061.activateFresh(g))throw Error('The prepared campaign did not enable Masterworks.');
 const stonebrook=structuredClone(g.tiles['0,0']);
 if(stonebrook?.id!=='L000')throw Error('Expected Q003 to start at Stonebrook.');
 const woods=structuredClone(LOCS.find(tile=>tile.id==='L002'));
 const cleared={revealed:true,revealResolved:true,visited:true,enemies:[]};
 g.tiles={'0,0':{...stonebrook,...cleared}};
 g.hero={x:0,y:0};
 const approach=legal(woods,g.hero)[0];
 if(!approach)throw Error('Expected an ordinary Forest connection from Stonebrook to Dense Woods.');
 g.tiles[`${approach.x},${approach.y}`]={...woods,...cleared,edges:approach.edges};
 Object.assign(hero==='Aldric'?g.hero:g.lyra,{x:approach.x,y:approach.y});
 g.pool=g.pool.filter(tile=>tile.id!=='L002'&&tile.id!=='L000');
 const outcome={quest:'Q003',event:'WE001',day:1,outcome:'Completed'};
 Object.assign(g.campaign,{day:2,downtime:true,lastQuestOutcome:outcome,history:[outcome],
  afterQuestExplore32920:{active:false},afterQuestExploreDismissed32920:{Q003:true},serviceAccess:{L000:true},factionReputation3342:{}});
 g.campaign.questStatus.Q003='Completed';q003State().resolved=true;
 g.gold=100;g.lootDiscard=[];
 const hide=g.lootDeck.indexOf('LT049');
 if(hide<0||g.lootDeck.filter(id=>id==='LT041').length!==2||g.equipmentDecks.Common.filter(id=>id==='EQ077').length!==1){
  throw Error('Expected two Oak Timber copies, Leather Hide, and one Wooden Buckler in fresh supply.');
 }
 g.lootDeck.splice(hide,1);
 addInventoryItem(hero,'LT049','loot',1);
 for(const h of party){
  g.inventory[h]=g.inventory[h].filter(row=>row.id!=='EQ077');
  if(g.equipped[h].Shield==='EQ077')g.equipped[h].Shield=null;
 }
 g.activeHero='Aldric';lobbyClose();render();
 const state=serializableGameState();state.adventureStarted32723=state.game.adventureStarted32723=true;
 return state;
}

function inspect(hero,game=g){
 const count=(rows,id)=>rows.reduce((sum,row)=>sum+(typeof row==='string'?Number(row===id):row?.id===id?Number(row.qty??1):0),0);
 const body=hero==='Aldric'?game.hero:game.lyra;
 return {gold:game.gold,actions:hero==='Aldric'?game.actions:game.lyra.actions,
  source:game.tiles[`${body.x},${body.y}`]?.id,oak:count(game.inventory[hero],'LT041'),hide:count(game.inventory[hero],'LT049'),
  buckler:count(game.inventory[hero],'EQ077'),oakStock:count(game.lootDeck,'LT041'),bucklerStock:count(game.equipmentDecks.Common,'EQ077'),
  discard:game.lootDiscard,preparation:game.campaign.masterworksPreparation1061?.receipts??[]};
}

async function open(page,server){
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascDowntime33622&&window.ascMasterworksDowntime1061);
}

async function join(page,code,hero){
 await page.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpFreshNewGame32529=false;mpConnect()},{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&g.campaign.downtime&&ascMasterworksDowntimeCapability1061.enabled(g));
}

function makeRoom(server,state,prefix){
 const code=`${prefix}${Date.now()}`,file=path.join(server.dir,code+'.json');
 fs.writeFileSync(file,JSON.stringify({room:code,state}));
 return {code,read:()=>JSON.parse(fs.readFileSync(file,'utf8')).state};
}

function prepareReturnToStonebrook(earned,hero){
 // The prepared return keeps this campaign's exact earned stock, inventory and receipts.
 Object.assign(hero==='Aldric'?earned.game.hero:earned.game.lyra,{x:0,y:0});
 return earned;
}

async function activities(page,hero){
 await page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}).click();
 await page.locator('#invTabDowntime').click();
 return page.locator(`[data-downtime-hero33622="${hero}"]`);
}

async function gatherOak(page,hero){
 const before=await page.evaluate(inspect,hero);
 expect(before).toMatchObject({gold:100,source:'L002',oak:0,hide:1,buckler:0,oakStock:2,bucklerStock:1,discard:[],preparation:[]});
 const activity=await activities(page,hero),material=activity.getByLabel('Material and source');
 await expect(material.locator('optgroup[label="Dense Woods"] option[value="GS02:LT041"]')).toHaveText('Oak Timber · Common · 2 available');
 await material.selectOption('GS02:LT041');
 await activity.getByLabel('Quantity',{exact:true}).selectOption('2');
 await activity.getByRole('button',{name:'Gather 2 × Oak Timber',exact:true}).click();
 await expect(activity).toContainText('Preparation completed: Gathering.');
 await expect(activity.getByRole('button',{name:'Gather 2 × Oak Timber',exact:true})).toHaveCount(0);
 const earned={...before,oak:2,oakStock:0,preparation:[{hero,activity:'DT05',details:{sourceId:'GS02',materialId:'LT041',quantity:2}}]};
 await expect.poll(()=>page.evaluate(inspect,hero)).toEqual(earned);
 return earned;
}

async function craftBuckler(page,hero,earned){
 const before=await page.evaluate(inspect,hero);
 expect(before).toEqual({...earned,source:'L000'});
 const activity=await activities(page,hero);
 await activity.getByRole('button',{name:'Craft',exact:true}).click();
 await expect(activity).toContainText('Chosen: Craft');
 await page.locator('#invTabCrafting').click();await page.locator('#craftSearch').fill('CR007');
 const recipe=page.locator('#craftingList .craftRecipe').filter({hasText:'CR007 — Wooden Buckler'});
 await expect(recipe).toContainText('Tool: Forge');
 await expect(recipe).toContainText('Oak Timber x2');
 await expect(recipe).toContainText('Leather Hide x1');
 const button=recipe.getByRole('button',{name:'Craft',exact:true});
 await expect(button).toBeEnabled();await button.click();
 const crafted={...before,gold:92,oak:0,hide:0,buckler:1,bucklerStock:0,discard:['LT041','LT041','LT049']};
 await expect.poll(()=>page.evaluate(inspect,hero)).toEqual(crafted);
 await expect(button).toBeDisabled();
 return crafted;
}

async function exportSave(page,name){
 page.once('dialog',dialog=>dialog.accept(name));
 const download=page.waitForEvent('download');
 await page.evaluate(()=>saveGameFile());
 return JSON.parse(fs.readFileSync(await (await download).path(),'utf8'));
}

async function importSave(page,server,save){
 await open(page,server);
 await page.evaluate(()=>lobbyClose());
 const file=page.waitForEvent('filechooser');
 await page.getByRole('button',{name:'Load Game',exact:true}).click();
 await (await file).setFiles({name:'oak-timber.ascendance.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(save))});
 await expect(page.locator('#gameLobby')).toHaveClass(/\bhidden\b/);
}

isolated('Solo Dense Woods Gathering stocks a Stonebrook Wooden Buckler and preserves it through save',async({page,server})=>{
 const hero='Aldric';
 await open(page,server);await page.evaluate(stageDenseWoods,hero);
 const earned=await gatherOak(page,hero),save=await exportSave(page,'Gathered Oak Timber');
 expect(inspect(hero,save.state.game)).toEqual(earned);
 const returned={...save,state:prepareReturnToStonebrook(save.state,hero)};
 await importSave(page,server,returned);
 const crafted=await craftBuckler(page,hero,earned);
 const completed=await exportSave(page,'Wooden Buckler at Stonebrook');
 await importSave(page,server,completed);
 expect(await page.evaluate(inspect,hero)).toEqual(crafted);
});

isolated('Two-client Dense Woods Gathering and Stonebrook Wooden Buckler crafting persist across rejoin',async({browser,server})=>{
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try{
  const [host,actor]=await Promise.all(contexts.map(context=>context.newPage())),hero='Lyra';
  await Promise.all([open(host,server),open(actor,server)]);
  const initial=await host.evaluate(stageDenseWoods,hero),gathering=makeRoom(server,initial,'OAKWOODS');
  await join(host,gathering.code,'Aldric');await join(actor,gathering.code,hero);
  const earned=await gatherOak(actor,hero);
  await expect.poll(()=>host.evaluate(inspect,hero)).toEqual(earned);
  expect(inspect(hero,gathering.read().game)).toEqual(earned);
  await actor.evaluate(()=>mpSocket.close());await actor.waitForFunction(()=>!mpConnected());
  await open(actor,server);await join(actor,gathering.code,hero);
  expect(await actor.evaluate(inspect,hero)).toEqual(earned);

  const forge=makeRoom(server,prepareReturnToStonebrook(gathering.read(),hero),'OAKFORGE');
  await Promise.all([open(host,server),open(actor,server)]);
  await join(host,forge.code,'Aldric');await join(actor,forge.code,hero);
  const crafted=await craftBuckler(actor,hero,earned);
  await expect.poll(()=>host.evaluate(inspect,hero)).toEqual(crafted);
  expect(inspect(hero,forge.read().game)).toEqual(crafted);
  await actor.evaluate(()=>mpSocket.close());await actor.waitForFunction(()=>!mpConnected());
  await open(actor,server);await join(actor,forge.code,hero);
  expect(await actor.evaluate(inspect,hero)).toEqual(crafted);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});
