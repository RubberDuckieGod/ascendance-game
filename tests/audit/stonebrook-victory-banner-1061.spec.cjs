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

function prepareCamp({quest,carried}){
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
 const encounter=g.encDeck.find(card=>card.id==='EN017');
 if(!encounter)throw Error('The printed Campaign I Encounter is unavailable.');
 g.encDeck=[{...encounter,fixedSeverity:3}];
 g.encDiscard=[];
 g.forceNextEncounterSeverity320=3;
 if(carried){
  for(const field of ['inventory','lootDeck','lootDiscard','gold'])g[field]=structuredClone(carried[field]);
 }else{
  g.gold=100;
  g.lootDiscard=[];
  if(g.lootDeck.filter(id=>id==='LT073').length!==3||g.campaign.goblinBannerScrapStock1061!==3){
   throw Error('Expected the three-copy physical LT073 stock and fresh-save marker.');
  }
  for(const id of ['LT106','LT069']){
   const index=g.lootDeck.indexOf(id);
   if(index<0)throw Error('Expected the supporting stock '+id);
   g.lootDeck.splice(index,1);
   addInventoryItem('Aldric',id,'loot',1);
  }
  g.lootDeck=g.lootDeck.filter(id=>['LT073','LT100'].includes(id));
 }
 g.campaign.questStatus.Q001='Completed';
 g.actions=3;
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
