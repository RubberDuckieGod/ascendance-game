'use strict';

const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
const net=require('node:net');
const os=require('node:os');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {once}=require('node:events');

const isolated=test.extend({server:async({},use)=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-banner-native-'));
 const listener=net.createServer().listen(0,'127.0.0.1');
 await once(listener,'listening');
 const port=listener.address().port;
 await new Promise(resolve=>listener.close(resolve));
 const url=`http://127.0.0.1:${port}/`;
 const child=spawn(process.execPath,['server.js'],{cwd:path.join(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let log='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',data=>{log=(log+data).slice(-3000)});
 try{
  await expect.poll(async()=>{if(child.exitCode!==null)throw Error(log);try{return(await fetch(url+'health')).ok}catch{return false}}).toBe(true);
  await use(url);
 }finally{
  if(child.exitCode===null&&child.signalCode===null){const ended=once(child,'exit');child.kill('SIGTERM');await ended;}
  fs.rmSync(dir,{recursive:true,force:true});
 }
}});

function prepareCamp({quest,carried,teeth=false}){
 init(quest,['Aldric']);
 const stonebrook=structuredClone(g.tiles['0,0']);
 g.campaign.instanceId32537='stonebrook-campaign-banner';
 const woods=g.pool.find(tile=>tile.id==='L001'),camp=g.pool.find(tile=>tile.id==='L010');
 if(!woods||!camp)throw Error('Both printed Q002/Q004 Location cards must be available.');
 g.tiles={'0,0':{...woods,revealed:true,revealResolved:true,visited:true,enemies:[]}};
 g.hero={x:0,y:0};
 const route=legal(camp,g.hero)[0];
 if(!route)throw Error('Expected a valid Forest connection.');
 const destination=`${route.x},${route.y}`;
 g.tiles[destination]={...camp,edges:route.edges,revealed:true,revealResolved:true,visited:false,enemies:[]};
 g.pool=g.pool.filter(tile=>!['L001','L010'].includes(tile.id));
 const encounter=g.encDeck.find(card=>card.id===(teeth?'EN001':'EN017'));
 if(!encounter)throw Error('The printed Campaign I Encounter is unavailable.');
 const severity=teeth&&quest==='Q002'?1:3;
 g.encDeck=[{...encounter,fixedSeverity:severity}];
 g.encDiscard=[];
 g.forceNextEncounterSeverity320=severity;
 if(carried){
  for(const field of ['inventory','lootDeck','lootDiscard','gold'])g[field]=structuredClone(carried[field]);
  if(teeth){
   g.equipmentDecks=structuredClone(carried.equipmentDecks);
   g.campaign.goblinDefeatCount=carried.campaign.goblinDefeatCount;
   g.campaign.defeatedEnemyNames=structuredClone(carried.campaign.defeatedEnemyNames);
  }
 }else{
  g.gold=100;
  g.lootDiscard=[];
  if(g.lootDeck.filter(id=>id==='LT073').length!==3||g.campaign.goblinBannerScrapStock1061!==3){
   throw Error('Expected the three-copy physical LT073 stock and fresh-save marker.');
  }
  if(teeth&&(g.lootDeck.filter(id=>id==='LT072').length!==3||g.campaign.goblinToothStock1061!==3||
   g.equipmentDecks.Uncommon.filter(id=>id==='EQ101').length!==1))throw Error('Expected finite fresh Goblin Tooth and Talisman stock.');
  for(const id of teeth?['LT049','LT073']:['LT106','LT069']){
   const index=g.lootDeck.indexOf(id);
   if(index<0)throw Error('Expected the supporting stock '+id);
   g.lootDeck.splice(index,1);
   addInventoryItem('Aldric',id,'loot',1);
  }
  g.lootDeck=g.lootDeck.filter(id=>[teeth?'LT072':'LT073','LT100'].includes(id));
 }
 g.campaign.questStatus.Q001='Completed';
 g.actions=teeth?4:3;
 if(teeth)g.equipped.Aldric.Weapon='EQ001';
 g.activeHero='Aldric';
 lobbyClose();render();
 return {destination,stonebrook};
}

function inspect(game=g){
 const count=id=>(game.inventory.Aldric||[]).reduce((sum,item)=>sum+(item.id===id?item.qty:0),0);
 return {inventory:['LT073','LT106','LT069'].map(count),stock:game.lootDeck.filter(id=>id==='LT073').length,
  gold:game.gold,actions:game.actions,reputation:game.reputation,discard:game.lootDiscard,
  banner:(game.craftedSpecials||[]).find(r=>r.recipeId==='CR175')||null};
}

isolated('Q002 and Q004 Camp loot funds the Stonebrook Victory Banner displayed in Campaign Trophies',async({page,server})=>{
 await page.goto(server,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascFirstVisit1061?.cacheName?.({id:'L010'})==='Loot the Camp');
 let carried=null,stonebrook=null;
 for(const [quest,amount] of [['Q002',2],['Q004',1]]){
  const setup=await page.evaluate(prepareCamp,{quest,carried});
  if(quest==='Q002')stonebrook=setup.stonebrook;
  const before=await page.evaluate(inspect);
  await page.locator(`.tile[data-key="${setup.destination}"] .tname`).click();
  await page.waitForFunction(()=>pEnc?.card?.id==='EN017');
  expect(await page.evaluate(inspect)).toMatchObject({stock:before.stock,inventory:before.inventory});
  await page.locator('#resolveEnc').click();
  const expected={name:'Loot the Camp',itemIds:Array(amount).fill('LT073'),gold:50};
  await expect.poll(()=>page.evaluate(()=>g.firstVisitCacheSolo1061?.entries.L010?.reward)).toEqual(expected);
  const firstVisit=page.locator('#firstVisitDialog1061');
  if(await firstVisit.isVisible())await firstVisit.getByRole('button',{name:/^(Decline this feature|No eligible option — continue)$/}).click();
  expect(await page.evaluate(inspect)).toMatchObject({inventory:[before.inventory[0]+amount,1,1],stock:before.stock-amount});
  carried=await page.evaluate(()=>serializableGameState().game);
 }

 await page.evaluate(tile=>{
  if(tile?.id!=='L000'||!tile.edges)throw Error('Expected the real Stonebrook starting Location.');
  g.tiles['0,0']={...tile,revealed:true,revealResolved:true,visited:true,enemies:[]};
  g.hero={x:0,y:0};
  const outcome={quest:'Q004',event:'WE002',day:4,outcome:'Completed'};
  Object.assign(g.campaign,{day:5,downtime:true,lastQuestOutcome:outcome,history:[outcome],afterQuestExplore32920:{active:false},
   afterQuestExploreDismissed32920:{Q004:true},professionMastery3280:{Blacksmithing:4}});
  g.campaign.questStatus.Q004='Completed';genericQuestState().resolved=true;render();
 },stonebrook);
 const before=await page.evaluate(inspect);
 const button=page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true});
 await button.click();
 await page.locator('#invTabDowntime').click();
 const activity=page.locator('[data-downtime-hero33622="Aldric"]');
 await activity.getByRole('button',{name:'Craft',exact:true}).click();
 await expect(activity).toContainText('Chosen: Craft');
 await page.locator('#invTabCrafting').click();
 await page.locator('#craftSearch').fill('CR175');
 const craft=page.locator('.craftRecipe').filter({hasText:'CR175 — Stonebrook Victory Banner'});
 await expect(craft).toContainText('35 Gold');
 await expect(craft).toContainText('Goblin Banner Scrap x3');
 await craft.getByRole('button',{name:'Craft',exact:true}).click();
 const result={recipeId:'CR175',name:'Stonebrook Victory Banner',owner:'Aldric',resultId:'Campaign'};
 await expect.poll(()=>page.evaluate(inspect)).toMatchObject({...before,inventory:[0,0,0],gold:before.gold-35,
  discard:[...before.discard,'LT073','LT073','LT073','LT106','LT069'],banner:result});
 await page.locator('#invTabInventory').click();
 const trophies=page.getByRole('region',{name:'Campaign Trophies'});
 await expect(trophies.getByRole('button',{name:'Stonebrook Victory Banner'})).toBeVisible();
 const save=await page.evaluate(()=>buildSaveFile('Stonebrook Victory Banner'));
 expect(inspect(save.state.game).banner).toMatchObject(result);
});

function toothState(game=g){
 const count=id=>(game.inventory.Aldric||[]).reduce((total,row)=>total+(row.id===id?row.qty:0),0);
 return {inventory:Object.fromEntries(['LT072','LT049','LT073','EQ101'].map(id=>[id,count(id)])),
  stock:game.lootDeck.filter(id=>id==='LT072').length,result:game.equipmentDecks.Uncommon.filter(id=>id==='EQ101').length,
  gold:game.gold,actions:game.actions,defeats:game.campaign.goblinDefeatCount??0,discard:game.lootDiscard};
}

isolated('Actual Camp Loot and three Goblin defeats unlock the stocked Goblin Fang Talisman at Ironhaven Workbench',async({page,server})=>{
 test.setTimeout(100000);
 page.on('dialog',dialog=>dialog.type()==='prompt'&&dialog.message().startsWith('Choose target:')?dialog.accept('1'):dialog.dismiss());
 await page.goto(server,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>ascFirstVisit1061?.cacheName?.({id:'L010'})==='Loot the Camp'&&ascDowntime33622);
 const ironhaven=await page.evaluate(()=>{
  init('Q025',['Aldric']);
  return structuredClone(g.tiles['0,0']);
 });
 expect(ironhaven.id).toBe('L088');
 let carried=null,defeats=0;
 for(const [quest,enemies,amount] of [['Q002',1,2],['Q004',2,1]]){
  const {destination}=await page.evaluate(prepareCamp,{quest,carried,teeth:true});
  const before=await page.evaluate(toothState);
  await page.locator(`.tile[data-key="${destination}"] .tname`).click();
  await page.waitForFunction(()=>pEnc?.card?.id==='EN001');
  await page.locator('#resolveEnc').click();
  await expect.poll(()=>page.evaluate(key=>g.tiles[key].enemies.filter(enemy=>enemy.hp>0).length,destination),{timeout:15000}).toBe(enemies);
  // Keep the printed Enemy roster and actual attacks. The combat fixture starts each
  // spawned opponent at 1 Health to exercise exact defeat counts without extra rounds.
  await page.evaluate(key=>{for(const enemy of g.tiles[key].enemies){enemy.hp=1;enemy.armor=0}render()},destination);
  for(let i=0;i<enemies;i++){
   const attack=page.locator('#attack');
   await expect(attack).toBeEnabled();
   await attack.evaluate(button=>button.click());
   await expect.poll(()=>page.evaluate(()=>g.campaign.goblinDefeatCount),{timeout:15000}).toBe(++defeats);
  }
  const reward={name:'Loot the Camp',itemIds:Array(amount).fill('LT072'),gold:50};
  await expect.poll(()=>page.evaluate(()=>g.firstVisitCacheSolo1061?.entries.L010?.reward),{timeout:15000}).toEqual(reward);
  const arrival=page.locator('#firstVisitDialog1061');
  if(await arrival.isVisible())await arrival.getByRole('button',{name:/^(Decline this feature|No eligible option — continue)$/}).click();
  await expect.poll(()=>page.evaluate(toothState)).toMatchObject({defeats,stock:before.stock-amount,inventory:{LT072:before.inventory.LT072+amount}});
  carried=await page.evaluate(()=>serializableGameState().game);
 }

 // Continue from the earned Campaign record at a prepared Ironhaven Downtime.
 await page.evaluate(tile=>{
  const outcome={quest:'Q025',event:'WE009',day:12,outcome:'Completed'};
  g.tiles={'0,0':{...tile,revealed:true,revealResolved:true,visited:true,enemies:[]}};
  g.hero={x:0,y:0};
  Object.assign(g.campaign,{currentQuest:'Q025',activeEvent:'WE009',day:13,downtime:true,lastQuestOutcome:outcome,history:[outcome],
   afterQuestExplore32920:{active:false},afterQuestExploreDismissed32920:{Q025:true},serviceAccess:{L088:true},
   professionMastery3280:{Blacksmithing:2}});
  g.campaign.questStatus.Q025='Completed';genericQuestState().resolved=true;render();
 },ironhaven);
 const before=await page.evaluate(toothState);
 expect(before).toMatchObject({defeats:3,stock:0,result:1,inventory:{LT072:3,LT049:1,LT073:1,EQ101:0}});
 await page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}).click();
 await page.locator('#invTabDowntime').click();
 const activity=page.locator('[data-downtime-hero33622="Aldric"]');
 await activity.getByRole('button',{name:'Craft',exact:true}).click();
 await expect(activity).toContainText('Chosen: Craft');
 const service=page.locator('#firstVisitDialog1061');
 await expect(service).toBeVisible({timeout:15000});
 await service.getByRole('button',{name:'Decline this feature',exact:true}).click();
 await expect(service).toHaveCount(0);
 await page.locator('#invTabCrafting').click();
 await page.locator('#craftSearch').fill('CR052');
 const card=page.locator('.craftRecipe').filter({hasText:'CR052 — Goblin Fang Talisman'});
 await expect(card).toContainText('Tier II · Downtime · 55 Gold · Tool: Workbench');
 await expect(card).toContainText('Goblin Tooth x3');
 await card.getByRole('button',{name:'Craft',exact:true}).click();
 const after={...before,result:0,gold:before.gold-55,inventory:{LT072:0,LT049:0,LT073:0,EQ101:1},
  discard:['LT072','LT072','LT072','LT049','LT073']};
 await expect.poll(()=>page.evaluate(toothState)).toEqual(after);
 const saved=await page.evaluate(()=>buildSaveFile('Goblin Fang Talisman'));
 await page.evaluate(save=>{closeInventory();lobbyClose();applyLoadedSave(save)},saved);
 await expect.poll(()=>page.evaluate(toothState)).toEqual(after);
});
