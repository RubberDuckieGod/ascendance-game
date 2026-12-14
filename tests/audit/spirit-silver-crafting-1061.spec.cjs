'use strict';

const {test,expect}=require('@playwright/test');
const fs=require('node:fs'),net=require('node:net'),os=require('node:os'),path=require('node:path');
const {spawn}=require('node:child_process'),{once}=require('node:events');

const isolated=test.extend({serverURL:async({},use)=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-native-ashen-wardblade-'));
 const listener=net.createServer().listen(0,'127.0.0.1');await once(listener,'listening');
 const port=listener.address().port,url=`http://127.0.0.1:${port}/`;
 await new Promise(resolve=>listener.close(resolve));
 const child=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'../..'),env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let logs='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',data=>{logs=(logs+data).slice(-10000)});
 try{
  await expect.poll(async()=>{if(child.exitCode!==null)throw Error(logs);try{return(await fetch(url+'health')).ok}catch{return false}},{timeout:15000}).toBe(true);
  await use(url);
 }finally{
  if(child.exitCode===null&&child.signalCode===null){const ended=once(child,'exit');child.kill('SIGTERM');await ended}
  fs.rmSync(dir,{recursive:true,force:true});
 }
}});

function inspect(game=g){
 const count=(rows,id)=>(rows||[]).reduce((sum,row)=>sum+(typeof row==='string'?Number(row===id):row?.id===id?Number(row.qty??1):0),0);
 const inputs=['LT068','LT070','LT095','LT100','LT155','LT159','EQ119','EQ060'];
 const c=game.campaign,at=game.hero,tile=game.tiles[`${at.x},${at.y}`];
 return {quest:c.currentQuest,location:tile?.id,position:at,actions:game.actions,searches:tile?.searchCount||0,gold:game.gold,
  inventory:Object.fromEntries(inputs.map(id=>[id,count(game.inventory.Aldric,id)])),
  spiritStock:count(game.lootDeck,'LT068'),silverStock:count(game.lootDeck,'LT070'),wardbladeStock:count(game.equipmentDecks.Legendary,'EQ119'),
  discard:game.lootDiscard,mountain:c.questStatus.Q036,ended:c.campaignEnded,
  awards:Object.values(c.questRewardReceipts33622||{}).filter(row=>row.quest==='Q036')};
}

function prepare({prior,quest,material,judgment=false}){
 closeInventory();init(quest,['Aldric']);
 if(prior){
  for(const field of ['gold','reputation','inventory','lootDeck','lootDiscard','equipmentDecks','partyQuestItems'])g[field]=structuredClone(prior[field]);
 }else{
  g.gold=300;g.lootDiscard=[];
  if(g.lootDeck.filter(id=>id==='LT068').length!==2||g.lootDeck.filter(id=>id==='LT070').length!==3){
   throw Error('A new campaign must stock two Spirit Essence and three Blessed Silver.');
  }
 }
 const c=g.campaign,previous=prior?.campaign,instance='spirit-silver-native';
 const day=quest==='Q028'?1:quest==='Q029'?2:3,event=quest==='Q036'?'WE012':quest==='Q032'?'WE011':'WE010';
 Object.assign(c,{instanceId32537:instance,masterworksDowntime1061:true,masterworksDowntimeAuthority1061:instance,
  currentQuest:quest,activeEvent:event,day,downtime:false,campaignEnded:false,
  questStatus:{...previous?.questStatus,[quest]:'Available',...(quest==='Q036'?{Q035:'Completed'}:{})},
  history:quest==='Q036'?[{quest:'Q035',event,day:2,outcome:'Completed'}]:[],
  afterQuestExplore32920:{active:false,quest:'Q035'},afterQuestExploreDismissed32920:{Q035:true},professionMastery3280:{Enchanting:10},
  factionReputation3342:{}});
 g.round=6;g.phase='Hero Phase';g.hp=12;g.activeHero='Aldric';g.actions=3;g.hero={x:0,y:0};
 if(quest!=='Q036'){
  const shrine=quest==='Q032'?g.tiles['0,0']:g.pool.find(tile=>tile.id==='L107');
  const card=g.searchDeck.find(card=>card.id==='SD001');
  if(shrine?.id!=='L107'||!shrine.traits.includes('Shrine')||!card||!valid(card,shrine)){
   throw Error(`Expected ${quest} to allow Hidden Cache at the actual Shrine.`);
  }
  g.tiles={'0,0':{...shrine,revealed:true,revealResolved:true,visited:true,enemies:[],searchCount:0}};
  g.pool=g.pool.filter(tile=>tile.id!=='L107');
  g.searchDeck=[card];
  g.lootDeck=[...g.lootDeck.filter(id=>id===material),...g.lootDeck.filter(id=>id!==material)];
 }else{
  for(const id of judgment?['LT068','LT068']:['LT095','LT100']){
   const index=g.lootDeck.indexOf(id);if(index<0)throw Error(`Missing physical supporting material ${id}.`);
   g.lootDeck.splice(index,1);addInventoryItem('Aldric',id,'loot',1);
  }
  if(!judgment){
   const result='EQ119';
   if(g.equipmentDecks.Legendary.filter(id=>id===result).length!==1)throw Error(`Expected the one Legendary ${result}.`);
   g.equipmentDecks.Legendary.sort((first,second)=>Number(first===result)-Number(second===result));
  }
  c.c3SavedFacilities={L089:true};
  c.c34Quest={id:quest,resolved:false,counters:{},flags:{transformed:true,heartforgedSurge:true,optional:{},revealed:{L124:true}},
   objectives:{'L124#0':{loc:'L124',hp:0,max:2},'L124#1':{loc:'L124',hp:0,max:2}}};
  const king=encounterEnemy320('E068');Object.assign(king,{enemyId:'E068',hp:1,armor:0});g.tiles['0,0'].enemies=[king];
 }
 lobbyClose();render();
}

async function open(page,url){
 await page.goto(url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready()&&window.ascEnemyRuntime1074?.ready());
}

async function activate(button){
 await expect(button).toBeEnabled();await button.evaluate(element=>element.click());
}

async function paidCache(page){
 await page.evaluate(()=>{window.shrineCacheRandom=Math.random;Math.random=()=>0});
 try{
  await activate(page.locator('#search'));
  await page.waitForFunction(()=>pSearch?.card?.id==='SD001');
  await activate(page.locator('#resolveSearch'));
  await page.waitForFunction(()=>!pSearch);
 }finally{
  await page.evaluate(()=>{Math.random=window.shrineCacheRandom;delete window.shrineCacheRandom});
 }
}

isolated('Four stocked Shrine Search awards pay for the Ashen Wardblade after the actual Q036 loot',async({page,serverURL})=>{
 test.setTimeout(95000);
 await open(page,serverURL);
 const visits=[['Q028','LT068',1,0],['Q029','LT070',1,1],['Q030','LT068',2,1],['Q032','LT070',2,2]];
 for(const [index,[quest,material,spirits,silver]] of visits.entries()){
  if(index===0)await page.evaluate(prepare,{quest,material});
  else await page.evaluate(({source,quest,material})=>(0,eval)('('+source+')')({quest,material,prior:structuredClone(g)}),
   {source:prepare.toString(),quest,material});
  await paidCache(page);
  await expect.poll(()=>page.evaluate(inspect)).toMatchObject({quest,location:'L107',actions:2,searches:1,
   inventory:{LT068:spirits,LT070:silver},spiritStock:2-spirits,silverStock:3-silver});
 }
 await page.evaluate(source=>(0,eval)('('+source+')')({quest:'Q036',prior:structuredClone(g)}),prepare.toString());
 const choice=page.getByRole('group',{name:'Mountain Heart choice'}).getByRole('button',{name:'Harmonize the Mountain Heart',exact:true});
 await expect(choice).toHaveCount(0);
 await activate(page.locator('#attack'));await activate(choice);
 await expect.poll(()=>page.evaluate(inspect)).toMatchObject({mountain:'Completed',ended:true,location:'L124',spiritStock:0,silverStock:1,wardbladeStock:1,
  inventory:{LT068:2,LT070:2,LT095:1,LT100:1,LT155:1,LT159:1,EQ119:0},awards:[{quest:'Q036',event:'WE012',
   mountainHeartEmber1061:{itemId:'LT155',status:'awarded',hero:'Aldric'},mountainHeartCrystal1061:{itemId:'LT159',status:'awarded',hero:'Aldric'}}]});
 const before=await page.evaluate(inspect);
 await activate(page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}));
 await activate(page.locator('#invTabDowntime'));
 const activity=page.locator('[data-downtime-hero33622="Aldric"]');
 await activate(activity.getByRole('button',{name:'Craft',exact:true}));await expect(activity).toContainText('Chosen: Craft');
 await activate(page.locator('#invTabCrafting'));
 await activate(page.getByRole('button',{name:'Visit Legendary Forge',exact:true}));
 await expect(page.locator('#craftLocation')).toHaveText('Aldric · High Forge · Legendary Forge');
 await page.locator('#craftSearch').fill('CR098');
 const row=page.locator('#craftingList .craftRecipe').filter({hasText:'CR098 — Ashen Wardblade'});
 for(const requirement of ['Blessed Silver x2','Corrupted Totem Core x1','Spirit Essence x2','Dwarven Steel Bar x1']){
  await expect(row).toContainText(requirement);
 }
 const quote=await page.evaluate(()=>recipeState(ascDowntimeRules33622.recipe('CR098'),'Aldric').downtimeCraft33622);
 expect(quote).toMatchObject({goldSpent:250,materialSubstitution:null,consumeCrystal:false});
 const craft=row.getByRole('button',{name:'Craft',exact:true});
 await activate(craft);
 const expected={...before,gold:before.gold-250,wardbladeStock:0,inventory:{...before.inventory,LT068:0,LT070:0,LT095:0,LT100:0,LT155:1,LT159:1,EQ119:1},
  discard:[...before.discard,'LT070','LT070','LT095','LT068','LT068','LT100']};
 await expect.poll(()=>page.evaluate(inspect)).toEqual(expected);await expect(craft).toBeDisabled();
 const saved=await page.evaluate(()=>buildSaveFile('Earned Ashen Wardblade'));
 await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.ascQuestTransition33626?.ready());
 await page.evaluate(payload=>{lobbyClose();applyLoadedSave(payload)},saved);
 expect(await page.evaluate(inspect)).toEqual(expected);
});

isolated('Three Forge-Shrine Searches supply Heaven’s Judgment without substituting Blessed Silver',async({page,serverURL})=>{
 test.setTimeout(90000);
 await open(page,serverURL);
 for(const [index,quest] of ['Q028','Q029','Q032'].entries()){
  if(index===0)await page.evaluate(prepare,{quest,material:'LT070'});
  else await page.evaluate(({source,quest})=>(0,eval)('('+source+')')({quest,material:'LT070',prior:structuredClone(g)}),
   {source:prepare.toString(),quest});
  await paidCache(page);
  await expect.poll(()=>page.evaluate(inspect)).toMatchObject({quest,location:'L107',actions:2,searches:1,
   inventory:{LT070:index+1},silverStock:2-index});
 }
 await page.evaluate(source=>(0,eval)('('+source+')')({quest:'Q036',judgment:true,prior:structuredClone(g)}),prepare.toString());
 const choice=page.getByRole('group',{name:'Mountain Heart choice'}).getByRole('button',{name:'Harmonize the Mountain Heart',exact:true});
 await activate(page.locator('#attack'));
 await activate(choice);
 await expect.poll(()=>page.evaluate(inspect)).toMatchObject({mountain:'Completed',ended:true,silverStock:0,spiritStock:0,
  inventory:{LT068:2,LT070:3,LT155:1,LT159:1,EQ060:0}});
 const before=await page.evaluate(inspect);
 await activate(page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}));
 await activate(page.locator('#invTabDowntime'));
 const activity=page.locator('[data-downtime-hero33622="Aldric"]');
 await activate(activity.getByRole('button',{name:'Craft',exact:true}));
 await activate(page.locator('#invTabCrafting'));
 await activate(page.getByRole('button',{name:'Visit Legendary Forge',exact:true}));
 await page.locator('#craftSearch').fill('CR126');
 const row=page.locator('#craftingList .craftRecipe').filter({hasText:'CR126 —'});
 await expect(row).toContainText('Blessed Silver x3');
 const quote=await page.evaluate(()=>recipeState(ascDowntimeRules33622.recipe('CR126'),'Aldric').downtimeCraft33622);
 expect(quote).toMatchObject({goldSpent:280,materialSubstitution:null,consumeCrystal:false});
 await activate(row.getByRole('button',{name:'Craft',exact:true}));
 const paid={...before,gold:before.gold-280,inventory:{...before.inventory,LT070:0,LT068:0,LT155:0,EQ060:1},
  discard:[...before.discard,'LT070','LT070','LT070','LT068','LT068','LT155']};
 await expect.poll(()=>page.evaluate(inspect)).toEqual(paid);
 const saved=await page.evaluate(()=>buildSaveFile('Heaven’s Judgment paid with three physical Silver'));
 await page.evaluate(payload=>{lobbyClose();applyLoadedSave(payload)},saved);
 expect(await page.evaluate(inspect)).toEqual(paid);
});

function prepareRitualCircle(shaman=false){
 init('Q006',['Aldric']);
 const path=g.pool.find(tile=>tile.id==='L006'),altar=g.pool.find(tile=>tile.id==='L024');
 const east=legal(path,heroPos('Aldric')).find(row=>row.dir==='E');
 if(!east||!altar)throw Error('Expected the Q006 Goblin Lookout and Ritual Circle route.');
 g.tiles['1,0']={...path,edges:east.edges,revealed:true,revealResolved:true,visited:true,enemies:[]};
 g.hero={x:1,y:0};
 const atAltar=legal(altar,g.hero)[0];
 if(!atAltar)throw Error('Expected a printed connection from the Goblin Lookout to the Ritual Circle.');
 const altarKey=`${atAltar.x},${atAltar.y}`;
 g.tiles[altarKey]={...altar,edges:atAltar.edges,revealed:true,revealResolved:true,visited:false,enc:true,enemies:[]};
 g.pool=g.pool.filter(tile=>!['L006','L024'].includes(tile.id));
 g.campaign.instanceId32537='desecrated-altar-cr188';
 g.gold=200;g.phase='Hero Phase';g.round=3;g.actions=3;g.lootDiscard=[];
 const core=g.lootDeck.indexOf('LT095');
 if(core<0||g.lootDeck.filter(id=>id==='LT095').length!==1)throw Error('Expected the one physical Core in the Loot Deck.');
 g.lootDeck.unshift(...g.lootDeck.splice(core,1));
 const encounter=shaman?'EN018':'EN030';
 g.encDeck=[{...structuredClone(ENCS.find(card=>card.id===encounter)),fixedSeverity:4}];g.encDiscard=[];
 if(shaman){
  g.campaign.activeEvent='WE002';
  const swords=g.equipmentDecks.Legendary,at=swords.indexOf('EQ008');
  if(at<0)throw Error('Expected a physical Dragonsteel Longsword for the Q006 combat checkpoint.');
  swords.splice(at,1);
  g.equipped.Aldric.Weapon='EQ008';
 }
 lobbySetMultiplayerControls('local','DESECRATED-ALTAR','Aldric');lobbyClose();render();
 return {altarKey,position:{x:atAltar.x,y:atAltar.y}};
}

function prepareVesselForge(){
 const old=g,instance=old.campaign.instanceId32537;
 if(old.inventory.Aldric.find(item=>item.id==='LT095')?.qty!==1||old.lootDeck.includes('LT095'))throw Error('Expected the earned Core.');
 const carry=Object.fromEntries(['gold','inventory','equipped','lootDeck','lootDiscard','equipmentDecks','partyQuestItems']
  .map(field=>[field,structuredClone(old[field])]));
 init('Q032',['Aldric']);
 Object.assign(g,carry);
 const ending={quest:'Q032',event:'WE011',outcome:'Completed',day:1};
 Object.assign(g.campaign,{instanceId32537:instance,masterworksDowntime1061:true,masterworksDowntimeAuthority1061:instance,
  currentQuest:'Q032',activeEvent:'WE011',day:2,history:[ending],lastQuestOutcome:ending,downtime:true,
  questStatus:{Q032:'Completed'},afterQuestExplore32920:{active:false,quest:'Q032'},afterQuestExploreDismissed32920:{Q032:true},
  professionMastery3280:{Enchanting:7},factionReputation3342:{}});
 if(g.tiles['0,0'].id!=='L107')throw Error('Q032 must discover the actual Forge-Shrine.');
 Object.assign(g.tiles['0,0'],{revealed:true,revealResolved:true,visited:true,enemies:[]});
 ascFirstVisit1061.rememberSacredForge(g,'0,0');
 const forge=g.tiles['0,0'];
 const beforeForge=structuredClone(LOCS.find(tile=>tile.id==='L110'));
 g.tiles={'0,0':{...beforeForge,revealed:true,revealResolved:true,visited:true,enemies:[]},'1,0':forge};
 for(const id of ['LT068','LT070','LT070']){
  const stock=g.lootDeck.indexOf(id);
  if(stock<0)throw Error(`Expected physical supporting stock for ${id}.`);
  g.lootDeck.splice(stock,1);addInventoryItem('Aldric',id,'loot',1);
 }
 lobbyClose();render();
}

function inspectVessel(game=g){
 const held=Object.fromEntries(['LT095','LT068','LT070'].map(id=>[id,(game.inventory.Aldric||[])
  .filter(item=>item.id===id).reduce((count,item)=>count+Number(item.qty),0)]));
 return {held,deck:game.lootDeck,discard:game.lootDiscard,gold:game.gold,actions:game.actions,items:game.partyQuestItems,
  coreStock:game.lootDeck.filter(id=>id==='LT095').length,position:game.hero,locations:Object.values(game.tiles).map(tile=>tile.id),
  sacredForge:game.firstVisitCampaign1063?.sacredForge===true};
}

isolated('CR188 Sacred Forge uses the naturally earned Ritual Circle Core for the party’s Sealed Corruption Vessel',async({page,serverURL},info)=>{
 test.setTimeout(80000);
 page.on('dialog',dialog=>dialog.type()==='prompt'
  ?dialog.accept(dialog.message().split('\n').find(line=>line.endsWith('. Continue without Rest'))?.split('.')[0]||'1'):dialog.dismiss());
 await open(page,serverURL);
 const {altarKey,position}=await page.evaluate(prepareRitualCircle);
 await page.locator(`#board .tile[data-key="${altarKey}"] .tname`).click();
 await page.waitForFunction(({x,y})=>g.hero.x===x&&g.hero.y===y&&pEnc?.source==='First Visit'&&pEnc.card?.id==='EN030',position);
 await expect(page.locator('#severity')).toContainText('4 (Fixed');
 const altar=page.locator('#desecratedAltar1061');
 await expect(altar.getByRole('button',{name:'Draw 1 source-matched Loot card',exact:true})).toHaveCount(0);
 await activate(page.locator('#resolveEnc'));
 await page.waitForFunction(()=>!pEnc);
 const chalk=page.locator('#firstVisitDialog1061');
 if(await chalk.isVisible())await chalk.getByRole('button',{name:'Decline this feature'}).click();
 await expect(altar.getByRole('button',{name:'Draw 1 Equipment Card',exact:true})).toBeEnabled();
 await page.evaluate(()=>{window.altarRandom=Math.random;Math.random=()=>0});
 try{await activate(altar.getByRole('button',{name:'Draw 1 source-matched Loot card',exact:true}))}
 finally{await page.evaluate(()=>{Math.random=window.altarRandom;delete window.altarRandom})}
 const earned=await page.evaluate(inspectVessel);
 expect(earned).toMatchObject({held:{LT095:1},coreStock:0,actions:2,position});
 await expect(altar).toContainText('Reward claimed.');
 await page.evaluate(prepareVesselForge);
 const before=await page.evaluate(inspectVessel);
 expect(before).toMatchObject({held:{LT095:1,LT068:1,LT070:2},coreStock:0,sacredForge:true});
 await activate(page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}));
 await activate(page.locator('#invTabDowntime'));
 await activate(page.locator('[data-downtime-hero33622="Aldric"]').getByRole('button',{name:'Craft',exact:true}));
 await activate(page.locator('#invTabCrafting'));
 await page.locator('#craftSearch').fill('CR188');
 const recipe=page.locator('#craftingList .craftRecipe').filter({hasText:'CR188 — Corruption-Sealed Vessel'});
 const craft=recipe.getByRole('button',{name:'Craft',exact:true});
 for(const label of ['Corrupted Totem Core x1','Spirit Essence x1','Blessed Silver x2','80 Gold','Tool: Sacred Forge'])await expect(recipe).toContainText(label);
 await expect(craft).toBeDisabled();
 await activate(page.getByRole('button',{name:'Visit Sacred Forge',exact:true}));
 await expect(page.locator('#craftLocation')).toHaveText('Aldric · Forge-Shrine · Sacred Forge');
 await activate(craft);
 const paid={...before,gold:before.gold-80,held:{LT095:0,LT068:0,LT070:0},
  discard:[...before.discard,'LT095','LT068','LT070','LT070'],items:[...before.items,'CRAFT:CR188:Sealed Corruption Vessel']};
 await expect.poll(()=>page.evaluate(inspectVessel)).toEqual(paid);
 await expect(craft).toBeDisabled();
 const save=await page.evaluate(()=>buildSaveFile('Sealed Corruption Vessel from the earned Ritual Circle Core'));
 await page.evaluate(save=>{closeInventory();applyLoadedSave(save);lobbyClose()},save);
 expect(await page.evaluate(inspectVessel)).toEqual(paid);
 await info.attach('cr188-earned-core',{body:JSON.stringify({earned,before,paid}),contentType:'application/json'});
});

isolated('Q006 Ritual Circle advances its printed Dark Ritual and unlocks CR156 on the final paid token before purifying the same Core',async({page,serverURL},info)=>{
 test.setTimeout(100000);
 page.on('dialog',dialog=>dialog.dismiss());
 await open(page,serverURL);
 const {altarKey,position}=await page.evaluate(prepareRitualCircle,true);
 await page.evaluate(()=>{
  const c=g.campaign;
  Object.assign(c,{masterworksDowntime1061:true,masterworksDowntimeAuthority1061:c.instanceId32537,
   professionMastery3280:{Enchanting:7}});
  for(const id of ['LT070','LT059','LT059']){
   const index=g.lootDeck.indexOf(id);
   if(index<0)throw Error(`Expected the printed ${id} stock.`);
   g.lootDeck.splice(index,1);addInventoryItem('Aldric',id,'loot',1);
  }
 });
 const location=page.locator('#ritualCircle1061'),disrupt=location.getByRole('button',{name:'Disrupt Ritual · 1 Action'});
 const reward=page.locator('#desecratedAltar1061').getByRole('button',{name:'Draw 1 source-matched Loot card',exact:true});
 const inspect=()=>page.evaluate(key=>{
  const tile=g.tiles[key];
  return {event:g.campaign.activeEvent,round:g.round,position:g.hero,actions:g.actions,tokens:tile.ritualTokens||0,processed:tile.ritualRound1061,
   enemies:tile.enemies.map(enemy=>({id:enemy.workbookId,hp:enemy.hp})),stock:g.lootDeck.filter(id=>id==='LT095').length,
   questStatus:g.campaign.questStatus.Q006??'Available',purification:ascFirstVisit1061.q006RitualPurification(g)};
 },altarKey);
 const finishRound=async round=>{
  await activate(page.locator('#pass32521'));
  await expect.poll(async()=>{
   const decline=page.locator('#reactionOverlay #declineReaction');
   if(await decline.isVisible())await decline.click();
   return page.evaluate(()=>g.round);
  },{timeout:10000}).toBe(round);
 };
 await page.locator(`#board .tile[data-key="${altarKey}"] .tname`).click();
 await page.waitForFunction(({x,y})=>g.hero.x===x&&g.hero.y===y&&pEnc?.source==='First Visit'&&pEnc.card?.id==='EN018',position);
 await expect(page.locator('#severity')).toContainText('4 (Fixed');
 await activate(page.locator('#resolveEnc'));
 await page.waitForFunction(()=>!pEnc);
 const chalk=page.locator('#firstVisitDialog1061');
 if(await chalk.isVisible())await chalk.getByRole('button',{name:'Decline this feature'}).click();
 const entered=await inspect();
 expect(entered).toMatchObject({event:'WE002',round:3,position,tokens:0,purification:null,enemies:[{id:'E005',hp:5}]});
 await finishRound(4);
 await expect(location).toContainText('Ritual Tokens: 1/3');
 const first=await inspect();
 expect(first).toMatchObject({round:4,tokens:1,processed:3});
 await finishRound(5);
 await expect(location).toContainText('Ritual Tokens: 2/3');
 const second=await inspect();
 expect(second).toMatchObject({round:5,tokens:2,processed:4});
 await expect(page.locator('#search')).toBeDisabled();
 await page.setViewportSize({width:390,height:844});
 await expect(page.locator('#ascPhone1074')).toBeVisible();
 await expect(page.locator('[data-phone-command="search"]')).toBeDisabled();
 await page.locator('#phoneLocationInfo1074').click();
 const phoneRitual=page.locator('#phoneRitualCircle1061');
 await expect(phoneRitual).toContainText('Ritual Tokens: 2/3');
 await phoneRitual.getByRole('button',{name:'Disrupt Ritual · 1 Action',exact:true}).click();
 await expect(phoneRitual).toContainText('Ritual Tokens: 1/3');
 const partial=await inspect();
 expect(partial).toMatchObject({round:5,tokens:1,actions:second.actions-1,purification:null});
 await page.locator('#phoneMoreClose1074').click();
 await page.setViewportSize({width:1280,height:900});

 await page.evaluate(()=>{window.altarRandom=Math.random;Math.random=()=>0.999});
 try{
  await activate(page.locator('#attack'));
  const dragonStrike=page.getByRole('dialog').getByRole('button',{name:'Use Dragon Strike',exact:true});
  if(await dragonStrike.isVisible())await activate(dragonStrike);
  await expect.poll(async()=>(await inspect()).enemies.some(enemy=>enemy.id==='E005'&&enemy.hp>0)).toBe(false);
 }finally{await page.evaluate(()=>{Math.random=window.altarRandom;delete window.altarRandom})}
 await expect(reward).toBeDisabled();
 await expect(page.locator('#search')).toBeDisabled();
 const clearedEncounter=await inspect();
 await activate(disrupt);
 const clearedTokens=await inspect();
 const proof={locationId:'L024',tileKey:altarKey,hero:'Aldric',round:5,action:'disrupt-ritual'};
 expect(clearedTokens).toMatchObject({round:5,tokens:0,actions:clearedEncounter.actions-1,
  questStatus:'Available',purification:proof});
 await expect(reward).toBeEnabled();
 // Spending the last general Action already starts the next solo round.
 await expect.poll(()=>page.evaluate(()=>g.round)).toBe(6);
 const unblocked=await inspect();
 expect(unblocked).toMatchObject({round:6,tokens:0,processed:4});
 await expect(page.locator('#search')).toBeEnabled();
 await page.evaluate(()=>{window.altarRandom=Math.random;Math.random=()=>0});
 try{await activate(reward)}
 finally{await page.evaluate(()=>{Math.random=window.altarRandom;delete window.altarRandom})}
 await expect(page.locator('#desecratedAltar1061')).toContainText('Reward claimed.');
 const earned=await inspect();
 expect(earned).toMatchObject({round:6,tokens:0,actions:unblocked.actions,stock:0});
 if(await page.evaluate(key=>ascFirstVisit1061.arrivalPending(g,'Aldric',key),altarKey)){
  await expect(chalk.getByRole('heading',{name:'Protective Chalk'})).toBeVisible();
  await chalk.getByRole('button',{name:'Decline this feature'}).click();
  await expect(chalk).toBeHidden();
 }
 for(const x of [1,0]){
  await page.waitForFunction(()=>g.phase==='Hero Phase'&&g.actions>0&&!g.autoRoundResolving3259);
  await page.locator(`#board .tile[data-key="${x},0"] .tname`).click();
  await page.waitForFunction(x=>g.hero.x===x&&g.hero.y===0,x);
 }
 await page.locator('#campaignRetreatTop').click();
 await page.getByRole('dialog',{name:'Retreat from Q006?',exact:true}).getByRole('button',{name:'Retreat Quest',exact:true}).click();
 await page.waitForFunction(()=>g.campaign.downtime&&g.campaign.lastQuestOutcome?.outcome==='Retreated');
 const view=()=>page.evaluate(()=>{
  const physical=g.inventory.Aldric.filter(item=>['LT095','LT070','LT059'].includes(item.id));
  return {physical,gold:g.gold,actions:g.actions,lootDeck:g.lootDeck,discard:g.lootDiscard,
   proof:ascFirstVisit1061.q006RitualPurification(g)};
 });
 const beforeCraft=await view();
 const originalCore=beforeCraft.physical.find(item=>item.id==='LT095');
 expect(originalCore).toMatchObject({id:'LT095',kind:'loot',qty:1});
 expect(beforeCraft.proof).toEqual(proof);
 await activate(page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}));
 await activate(page.locator('#invTabDowntime'));
 await activate(page.locator('[data-downtime-hero33622="Aldric"]').getByRole('button',{name:'Craft',exact:true}));
 await activate(page.locator('#invTabCrafting'));
 await page.locator('#craftSearch').fill('CR156');
 const recipe=page.locator('#craftingList .craftRecipe').filter({hasText:'CR156 — Purified Totem Core'});
 for(const label of ['Tool: Sacred Altar','Corrupted Totem Core x1','Blessed Silver x1','Sun Blossom x2','60 Gold'])
  await expect(recipe).toContainText(label);
 const button=recipe.getByRole('button',{name:'Craft',exact:true});
 await activate(button);
 const settled={...beforeCraft,physical:[originalCore],gold:beforeCraft.gold-60,
  discard:[...beforeCraft.discard,'LT070','LT059','LT059'],proof:{...proof,corePurified:true}};
 await expect.poll(view).toEqual(settled);
 await expect(button).toBeDisabled();
 await activate(page.locator('#invTabInventory'));
 const material=page.locator('#materialsList .invCard').filter({hasText:'Corrupted Totem Core'});
 await expect(material).toContainText('Purified State');
 const save=await page.evaluate(()=>buildSaveFile('Purified Totem Core from the last Q006 Ritual Token'));
 await page.evaluate(save=>{closeInventory();applyLoadedSave(save);lobbyClose()},save);
 expect(await view()).toEqual(settled);
 await info.attach('ritual-circle-native',{body:JSON.stringify({entered,first,second,partial,clearedEncounter,clearedTokens,unblocked,earned,beforeCraft,settled}),contentType:'application/json'});
});

function inspectFetish(game=g){
 const owned=game.inventory.Aldric.filter(row=>['LT092','LT070','LT069'].includes(row.id)).map(row=>[row.id,row.qty]);
 return {owned,stock:game.lootDeck,discard:game.lootDiscard,items:game.partyQuestItems,gold:game.gold,actions:game.actions};
}

for(const use of ['craft','sale'])isolated(`LT092 solo takes an earned Goblin Shaman Fetish to Stonebrook for ${use==='craft'?'CR167':'ordinary sale'}`,async({page,serverURL},info)=>{
 test.setTimeout(50000);
 await open(page,serverURL);
 const {altarKey,position}=await page.evaluate(prepareRitualCircle,true);
 await page.evaluate(()=>{
  if(g.lootDeck.filter(id=>id==='LT092').length!==1)throw Error('Expected the one printed Goblin Shaman Fetish.');
  g.lootDeck.unshift(...g.lootDeck.splice(g.lootDeck.indexOf('LT092'),1));
  for(const id of ['LT070','LT069']){
   const i=g.lootDeck.indexOf(id);
   if(i<0)throw Error(`Expected physical supporting stock for ${id}.`);
   g.lootDeck.splice(i,1);addInventoryItem('Aldric',id,'loot',1);
  }
  const c=g.campaign;
  Object.assign(c,{masterworksDowntime1061:true,masterworksDowntimeAuthority1061:c.instanceId32537,
   professionMastery3280:{Enchanting:4}});
 });
 const stock=(await page.evaluate(inspectFetish)).stock;
 await page.locator(`#board .tile[data-key="${altarKey}"] .tname`).click();
 await page.waitForFunction(({x,y})=>g.hero.x===x&&g.hero.y===y&&pEnc?.source==='First Visit'&&pEnc.card?.id==='EN018',position);
 await expect(page.locator('#severity')).toContainText('4 (Fixed');
 await activate(page.locator('#resolveEnc'));
 await page.waitForFunction(()=>!pEnc);
 const chalk=page.locator('#firstVisitDialog1061');
 if(await chalk.isVisible())await chalk.getByRole('button',{name:'Decline this feature'}).click();
 expect(await page.evaluate(key=>g.tiles[key].enemies.map(enemy=>[enemy.workbookId,enemy.hp]),altarKey)).toEqual([['E005',5]]);
 const altar=page.locator('#desecratedAltar1061').getByRole('button',{name:'Draw 1 source-matched Loot card',exact:true});
 await expect(altar).toHaveCount(0);
 await page.evaluate(()=>{window.altarRandom=Math.random;Math.random=()=>0.999});
 try{
  await activate(page.locator('#attack'));
  await activate(page.getByRole('dialog').getByRole('button',{name:'Use Dragon Strike',exact:true}));
  await expect.poll(()=>page.evaluate(key=>g.tiles[key].enemies.some(enemy=>enemy.hp>0),altarKey)).toBe(false);
 }finally{await page.evaluate(()=>{Math.random=window.altarRandom;delete window.altarRandom})}
 const cleared=await page.evaluate(inspectFetish);
 expect(cleared).toMatchObject({gold:225,stock,owned:[['LT070',1],['LT069',1]]});
 await page.evaluate(()=>{window.altarRandom=Math.random;Math.random=()=>0});
 try{await activate(altar)}
 finally{await page.evaluate(()=>{Math.random=window.altarRandom;delete window.altarRandom})}
 const earned=await page.evaluate(inspectFetish);
 expect(earned).toEqual({...cleared,stock:stock.filter(id=>id!=='LT092'),owned:[...cleared.owned,['LT092',1]]});
 await expect(page.locator('#desecratedAltar1061')).toContainText('Reward claimed.');
 if(await page.evaluate(key=>ascFirstVisit1061.arrivalPending(g,'Aldric',key),altarKey)){
  await expect(chalk.getByRole('heading',{name:'Protective Chalk'})).toBeVisible({timeout:5000});
  await chalk.getByRole('button',{name:'Decline this feature'}).click();
  await expect(chalk).toBeHidden();
 }
 for(const x of [1,0]){
  await page.waitForFunction(()=>g.phase==='Hero Phase'&&g.actions>0&&!g.autoRoundResolving3259,null,{timeout:5000});
  await page.locator(`#board .tile[data-key="${x},0"] .tname`).click({timeout:5000});
  await page.waitForFunction(x=>g.hero.x===x&&g.hero.y===0,x,{timeout:5000});
 }
 await page.locator('#campaignRetreatTop').click({timeout:5000});
 await page.getByRole('dialog',{name:'Retreat from Q006?',exact:true}).getByRole('button',{name:'Retreat Quest',exact:true}).click();
 await page.waitForFunction(()=>g.campaign.downtime===true&&g.campaign.lastQuestOutcome?.outcome==='Retreated',null,{timeout:5000});
 await activate(page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}));
 const before=await page.evaluate(inspectFetish);
 let settled;
 if(use==='craft'){
  await activate(page.locator('#invTabDowntime'));
  await activate(page.locator('[data-downtime-hero33622="Aldric"]').getByRole('button',{name:'Craft',exact:true}));
  await activate(page.locator('#invTabCrafting'));
  await page.locator('#craftSearch').fill('CR167');
  const recipe=page.locator('#craftingList .craftRecipe').filter({hasText:'CR167 — Shaman Ward Token'});
  await expect(recipe).toContainText('Tool: Enchanting Table');
  await activate(recipe.getByRole('button',{name:'Craft',exact:true}));
  settled={...before,owned:[],gold:before.gold-45,discard:[...before.discard,'LT092','LT070','LT069'],
   items:[...before.items,'CRAFT:CR167:Shaman Ward Token']};
 }else{
  await activate(page.locator('#invTabInventory'));
  const material=page.locator('#materialsList .invCard').filter({hasText:'Goblin Shaman Fetish'});
  await material.getByRole('button',{name:'Sell 25',exact:true}).click();
  settled={...before,owned:before.owned.filter(([id])=>id!=='LT092'),gold:before.gold+25};
 }
 await expect.poll(()=>page.evaluate(inspectFetish)).toEqual(settled);
 const save=await page.evaluate(()=>buildSaveFile('Earned Goblin Shaman Fetish transaction'));
 await page.evaluate(save=>{closeInventory();applyLoadedSave(save);lobbyClose()},save);
 expect(await page.evaluate(inspectFetish)).toEqual(settled);
 await info.attach('earned-goblin-shaman-fetish',{body:JSON.stringify({earned,before,settled,use}),contentType:'application/json'});
});
