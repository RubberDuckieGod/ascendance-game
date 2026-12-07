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
  await use({url,dir});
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
  if(teeth){
   // Keep finite matching stock and a deterministic draw order. Earn every ingredient through play.
   g.lootDeck=['LT072','LT073','LT049','LT100'].flatMap(id=>g.lootDeck.filter(card=>card===id));
   const cache=g.searchDeck.find(card=>card.id==='SD001');
   if(!cache||g.lootDeck.filter(id=>id==='LT049').length!==3)throw Error('Expected Hidden Cache and the printed Leather Hide stock.');
   g.searchDeck=[cache];
   Object.assign(g.tiles['0,0'],{searchCount:0,searchLimit:1});
  }else{
   const stock=['LT073','LT106','LT069','LT100'].map(id=>g.lootDeck.filter(card=>card===id));
   if(stock[1].length!==3||stock[2].length!==2)throw Error('Expected printed Fine Silk and Runic Ink stock.');
   g.lootDeck=stock.flat();
  }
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

function bannerRecipeState(){
 const count=id=>g.lootDeck.filter(card=>card===id).length;
 const held=id=>(g.inventory.Aldric||[]).filter(row=>row.id===id).reduce((sum,row)=>sum+row.qty,0);
 const ids=['LT073','LT106','LT069'];
 return {instance:g.campaign.instanceId32537,quest:g.campaign.currentQuest,site:g.tiles['0,0'].id,
  q001:g.campaign.questStatus.Q001,stock:Object.fromEntries(ids.map(id=>[id,count(id)])),
  held:Object.fromEntries(ids.map(id=>[id,held(id)])),gold:g.gold,actions:g.actions,reputation:g.reputation,
  discard:g.lootDiscard,banner:(g.craftedSpecials||[]).filter(row=>row.recipeId==='CR175')};
}

function questBoardSave(online){
 init('Q004',online?['Aldric','Lyra']:['Aldric']);
 if(g.tiles['0,0']?.id!=='L000')throw Error('The printed Q004 hub must be Stonebrook.');
 const completed={quest:'Q004',event:'WE002',day:4,outcome:'Completed'};
 Object.assign(g.campaign,{instanceId32537:'native-quest-board-banner',currentQuest:'Q004',day:5,downtime:true,
  lastQuestOutcome:completed,history:[completed],afterQuestExplore32920:{active:false},
  afterQuestExploreDismissed32920:{Q004:true}});
 g.campaign.questStatus.Q004='Completed';genericQuestState().resolved=true;
 Object.assign(g.tiles['0,0'],{revealed:true,revealResolved:true,visited:true,enemies:[]});
 g.reputation=5;g.actions=2;
 for(let n=0;n<2;n++){
  const stock=g.lootDeck.indexOf('LT073');
  if(stock<0)throw Error('Expected two already-stocked physical Banner Scraps.');
  g.lootDeck.splice(stock,1);addInventoryItem('Aldric','LT073','loot',1);
 }
 if(!online){lobbySetMultiplayerControls('local','LOCAL-BANNER-BOARD','Aldric');lobbyClose();render()}
 const save=serializableGameState();save.adventureStarted32723=save.game.adventureStarted32723=true;
 return save;
}

async function openBannerBoard(page){
 const board=page.locator('#questBoardBtn32543');
 if(await board.isVisible())await board.click();
 else await page.evaluate(()=>ascendanceQuestBoard32543.open());
 return page.locator('#questBoardOverlay32543');
}

for(const online of [false,true])isolated(`LT073 actual Stonebrook Quest Board exchanges one physical Scrap in ${online?'two clients':'solo'}`,async({browser,page,server},info)=>{
 const peerContext=online?await browser.newContext():null,peer=peerContext?await peerContext.newPage():null;
 const room='NATIVE-BANNER-QUEST-BOARD',file=path.join(server.dir,room+'.json'),errors=[];
 const open=async page=>{
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(server.url,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.ascendanceQuestBoard32543&&window.ascDowntime33622?.turnInBannerScrap);
 };
 const join=async(page,hero)=>{
  await page.evaluate(({room,hero})=>{lobbySetMultiplayerControls('remote',room,hero);mpFreshNewGame32529=false;mpConnect()},{room,hero});
  await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
 };
 try{
  await open(page);
  const initial=await page.evaluate(questBoardSave,online);
  if(peer){
   fs.writeFileSync(file,JSON.stringify({room,state:initial}));
   await open(peer);await join(page,'Aldric');await join(peer,'Lyra');
  }
  const before=await page.evaluate(inspect);
  expect(before).toMatchObject({inventory:[2,0,0],stock:1,reputation:5});
  const availability=await page.evaluate(()=>{
   const hero=controlledHero(),position=ascStatusRules33627.position(g,hero),key=position&&`${position.x},${position.y}`;
   return {hero,key,party:g.partyHeroes,hp:ascStatusRules33627.body(g,hero)?.hp,site:g.tiles[key]?.id,
    open:ascFirstVisit1061.serviceAvailable(g,{id:'L000',key,hero}),downtime:g.campaign.downtime,
    offer:ascMasterworksDowntime1061.questBoardBannerOffer(g,hero)};
  });
  expect(availability).toMatchObject({hero:'Aldric',site:'L000',open:true,downtime:true,offer:{held:2,reputation:5}});
  const board=await openBannerBoard(page);
  await expect(board.getByRole('heading',{name:'Stonebrook Quest Board'})).toBeVisible();
  const button=board.getByRole('button',{name:'Turn in Goblin Banner Scrap · +1 Reputation',exact:true});
  await expect(button).toBeEnabled();await button.click();
  await expect(board.getByRole('status')).toContainText('General Reputation is now 6');
  await expect(button).toBeDisabled();
  const expected={...before,inventory:[1,0,0],reputation:6,discard:[...before.discard,'LT073']};
  await expect.poll(()=>page.evaluate(inspect)).toEqual(expected);
  if(peer){
   await expect.poll(()=>peer.evaluate(inspect)).toEqual(expected);
   expect(await peer.evaluate(inspect,JSON.parse(fs.readFileSync(file,'utf8')).state.game)).toEqual(expected);
   await page.reload({waitUntil:'domcontentloaded'});await join(page,'Aldric');
  }else{
   const saved=await page.evaluate(()=>buildSaveFile('Stonebrook Quest Board'));
   expect(await page.evaluate(inspect,saved.state.game)).toEqual(expected);
   await page.reload({waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.ascDowntime33622?.turnInBannerScrap);
   await page.evaluate(saved=>{
    lobbySetMultiplayerControls('local','LOCAL-BANNER-BOARD','Aldric');lobbyClose();applyLoadedSave(saved);
   },saved);
  }
  await expect.poll(()=>page.evaluate(inspect)).toEqual(expected);
  const restored=await openBannerBoard(page);
  await expect(restored.getByRole('status')).toContainText('General Reputation is at its limit');
  await expect(restored.getByRole('button',{name:'Turn in Goblin Banner Scrap · +1 Reputation',exact:true})).toBeDisabled();
  expect(errors).toEqual([]);
  await info.attach('stonebrook-quest-board-banner',{contentType:'application/json',body:JSON.stringify({online,before,restored:expected})});
 }finally{if(peerContext)await peerContext.close()}
});

isolated('CR175 earns every physical ingredient and records the Stonebrook Victory Banner in Campaign Trophies',async({page,server},info)=>{
 info.setTimeout(65000);
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascFirstVisit1061?.cacheName?.({id:'L010'})==='Loot the Camp');
 const camps=[],searches=[];
 let carried=null,stonebrook=null;
 for(const [quest,amount] of [['Q002',2],['Q004',1]]){
  const setup=await page.evaluate(prepareCamp,{quest,carried});
  if(quest==='Q002')stonebrook=setup.stonebrook;
  const before=await page.evaluate(bannerRecipeState);
  await page.locator(`.tile[data-key="${setup.destination}"] .tname`).click();
  await page.waitForFunction(()=>pEnc?.card?.id==='EN017');
  expect(await page.evaluate(bannerRecipeState)).toMatchObject({stock:before.stock,held:before.held});
  await page.locator('#resolveEnc').click();
  const expected={name:'Loot the Camp',itemIds:Array(amount).fill('LT073'),gold:50};
  await expect.poll(()=>page.evaluate(()=>g.firstVisitCacheSolo1061?.entries.L010?.reward)).toEqual(expected);
  const firstVisit=page.locator('#firstVisitDialog1061');
  if(await firstVisit.isVisible())await firstVisit.getByRole('button',{name:/^(Decline this feature|No eligible option — continue)$/}).click();
  const after=await page.evaluate(bannerRecipeState);
  expect(after).toMatchObject({held:{...before.held,LT073:before.held.LT073+amount},stock:{...before.stock,LT073:before.stock.LT073-amount}});
  camps.push({before,after,reward:expected});
  carried=await page.evaluate(()=>serializableGameState().game);
 }

 for(const checkpoint of [
  {quest:'Q007',event:'WE003',day:6,site:'L047',item:'LT106'},
  {quest:'Q014',event:'WE005',day:12,site:'L068',item:'LT069'},
 ]){
  // Resume after traveling to each cleared, revealed site while carrying the earned stock.
  await page.evaluate(({quest,event,day,site})=>{
   const tile=structuredClone(LOCS.find(row=>row.id===site));
   const cache=structuredClone(SEARCH.find(row=>row.id==='SD001'));
   Object.assign(tile,{enemies:[],revealed:true,visited:true,revealResolved:true,searchCount:0,searchLimit:1});
   Object.assign(g,{tiles:{'0,0':tile},hero:{x:0,y:0},pool:[],activeHero:'Aldric',phase:'Hero Phase',actions:3,searchDeck:[cache]});
   Object.assign(g.campaign,{currentQuest:quest,activeEvent:event,day,downtime:false,afterQuestExplore32920:{active:false}});
   g.campaign.questStatus[quest]='Available';
   Math.random=()=>0;
   render();
  },checkpoint);
  const before=await page.evaluate(bannerRecipeState);
  expect(before).toMatchObject({quest:checkpoint.quest,site:checkpoint.site,q001:'Completed'});
  await page.locator('#search').click();
  await expect(page.locator('#searchName')).toHaveText('Hidden Cache');
  await page.locator('#resolveSearch').click();
  await expect.poll(()=>page.evaluate(bannerRecipeState)).toEqual({...before,actions:before.actions-1,
   held:{...before.held,[checkpoint.item]:1},stock:{...before.stock,[checkpoint.item]:before.stock[checkpoint.item]-1}});
  searches.push({before,after:await page.evaluate(bannerRecipeState)});
 }

 await page.evaluate(tile=>{
  if(tile?.id!=='L000'||!tile.edges)throw Error('Expected the real Stonebrook starting Location.');
  g.tiles={'0,0':{...tile,revealed:true,revealResolved:true,visited:true,enemies:[]}};
  g.hero={x:0,y:0};
  const outcome={quest:'Q014',event:'WE005',day:12,outcome:'Completed'};
  Object.assign(g.campaign,{day:13,downtime:true,lastQuestOutcome:outcome,history:[outcome],afterQuestExplore32920:{active:false},
   afterQuestExploreDismissed32920:{Q014:true},professionMastery3280:{Blacksmithing:4}});
  g.campaign.questStatus.Q014='Completed';render();
 },stonebrook);
 const before=await page.evaluate(bannerRecipeState);
 expect(before).toMatchObject({instance:camps[0].before.instance,site:'L000',q001:'Completed',
  held:{LT073:3,LT106:1,LT069:1},stock:{LT073:0,LT106:2,LT069:1},banner:[]});
 const button=page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true});
 await button.click();
 await page.locator('#invTabDowntime').click();
 const activity=page.locator('[data-downtime-hero33622="Aldric"]');
 await activity.getByRole('button',{name:'Craft',exact:true}).click();
 await expect(activity).toContainText('Chosen: Craft');
 await page.locator('#invTabCrafting').click();
 await page.locator('#craftSearch').fill('CR175');
 const craft=page.locator('.craftRecipe').filter({hasText:'CR175 — Stonebrook Victory Banner'});
 await expect(craft.locator('.craftMeta')).toContainText('Tier III · Downtime · 35 Gold · Tool: Stonebrook');
 await expect(craft).toContainText('Goblin Banner Scrap x3');
 await craft.getByRole('button',{name:'Craft',exact:true}).click();
 const result={recipeId:'CR175',name:'Stonebrook Victory Banner',owner:'Aldric',resultId:'Campaign'};
 await expect.poll(()=>page.evaluate(bannerRecipeState)).toMatchObject({...before,held:{LT073:0,LT106:0,LT069:0},gold:before.gold-35,
  discard:[...before.discard,'LT073','LT073','LT073','LT106','LT069'],banner:[result]});
 const after=await page.evaluate(bannerRecipeState);
 await expect(craft.getByRole('button',{name:'Craft',exact:true})).toBeDisabled();
 await page.locator('#invTabInventory').click();
 const trophies=page.getByRole('region',{name:'Campaign Trophies'});
 await expect(trophies.getByRole('button',{name:'Stonebrook Victory Banner'})).toBeVisible();
 const save=await page.evaluate(()=>buildSaveFile('Stonebrook Victory Banner'));
 expect(inspect(save.state.game).banner).toMatchObject(result);
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascDowntime33622&&window.ascFirstVisit1061);
 await page.evaluate(save=>{lobbyClose();applyLoadedSave(save)},save);
 await expect.poll(()=>page.evaluate(bannerRecipeState)).toEqual(after);
 await info.attach('cr175-earned-stonebrook-victory-banner',{contentType:'application/json',
  body:JSON.stringify({camps,searches,before,after,reopened:await page.evaluate(bannerRecipeState)})});
});

function toothState(game=g){
 const count=id=>(game.inventory.Aldric||[]).reduce((total,row)=>total+(row.id===id?row.qty:0),0);
 return {inventory:Object.fromEntries(['LT072','LT049','LT073','EQ101'].map(id=>[id,count(id)])),
  stock:game.lootDeck.filter(id=>id==='LT072').length,result:game.equipmentDecks.Uncommon.filter(id=>id==='EQ101').length,
  supportStock:Object.fromEntries(['LT049','LT073'].map(id=>[id,game.lootDeck.filter(card=>card===id).length])),
  instance:game.campaign.instanceId32537,quest:game.campaign.currentQuest,site:game.tiles['0,0'].id,
  gold:game.gold,actions:game.actions,defeats:game.campaign.goblinDefeatCount??0,discard:game.lootDiscard};
}

isolated('CR052 Actual Camp Loot and three Goblin defeats unlock the stocked Goblin Fang Talisman at Ironhaven Workbench',async({page,server},info)=>{
 test.setTimeout(100000);
 page.on('dialog',dialog=>dialog.dismiss());
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>ascFirstVisit1061?.cacheName?.({id:'L010'})==='Loot the Camp'&&ascDowntime33622);
 const ironhaven=await page.evaluate(()=>{
  init('Q025',['Aldric']);
  return structuredClone(g.tiles['0,0']);
 });
 expect(ironhaven.id).toBe('L088');
 let carried=null,defeats=0,hide;
 const camps=[];
 for(const [quest,enemies,items] of [['Q002',1,['LT072','LT072']],['Q004',2,['LT072','LT073']]]){
  const {destination}=await page.evaluate(prepareCamp,{quest,carried,teeth:true});
  await page.evaluate(()=>{Math.random=()=>0});
  if(quest==='Q002'){
   const before=await page.evaluate(toothState);
   await expect(page.locator('#search')).toBeEnabled();
   await page.locator('#search').click();
   await expect(page.locator('#searchName')).toHaveText('Hidden Cache');
   await page.locator('#resolveSearch').click();
   await expect.poll(()=>page.evaluate(toothState)).toEqual({...before,actions:before.actions-1,
    inventory:{...before.inventory,LT049:1},supportStock:{LT049:2,LT073:3}});
   hide={before,after:await page.evaluate(toothState)};
  }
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
   const targets=await page.evaluate(()=>basicAttackTargetOptions('Aldric').map(row=>row.en.name));
   expect(targets).toContain('Goblin Raider');
   await attack.evaluate(button=>button.click());
   if(targets.length>1)await page.getByRole('dialog',{name:'Choose attack target',exact:true})
    .getByRole('button',{name:'Goblin Raider',exact:true}).first().click();
   await expect.poll(()=>page.evaluate(()=>g.campaign.goblinDefeatCount),{timeout:15000}).toBe(++defeats);
  }
  const reward={name:'Loot the Camp',itemIds:items,gold:50};
  await expect.poll(()=>page.evaluate(()=>g.firstVisitCacheSolo1061?.entries.L010?.reward),{timeout:15000}).toEqual(reward);
  const arrival=page.locator('#firstVisitDialog1061');
  if(await arrival.isVisible())await arrival.getByRole('button',{name:/^(Decline this feature|No eligible option — continue)$/}).click();
  const teeth=items.filter(id=>id==='LT072').length,scraps=items.filter(id=>id==='LT073').length;
  await expect.poll(()=>page.evaluate(toothState)).toMatchObject({defeats,stock:before.stock-teeth,
   inventory:{LT072:before.inventory.LT072+teeth,LT049:1,LT073:before.inventory.LT073+scraps},
   supportStock:{LT049:2,LT073:before.supportStock.LT073-scraps}});
  camps.push({before,after:await page.evaluate(toothState),reward});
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
 expect(before).toMatchObject({quest:'Q025',site:'L088',defeats:3,stock:0,result:1,
  inventory:{LT072:3,LT049:1,LT073:1,EQ101:0},supportStock:{LT049:2,LT073:2}});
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
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascDowntime33622&&window.ascFirstVisit1061);
 await page.evaluate(save=>{closeInventory();lobbyClose();applyLoadedSave(save)},saved);
 await expect.poll(()=>page.evaluate(toothState)).toEqual(after);
 await info.attach('cr052-earned-goblin-fang-talisman',{contentType:'application/json',
  body:JSON.stringify({hide,camps,before,after,reopened:await page.evaluate(toothState)})});
});
