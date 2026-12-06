'use strict';

const {test,expect}=require('@playwright/test');
const fs=require('node:fs'),net=require('node:net'),os=require('node:os'),path=require('node:path');
const {spawn}=require('node:child_process'),{once}=require('node:events');

const isolated=test.extend({serverURL:async({},use)=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-native-mana-crystal-'));
 const listener=net.createServer().listen(0,'127.0.0.1');await once(listener,'listening');
 const port=listener.address().port,url=`http://127.0.0.1:${port}/`;
 await new Promise(resolve=>listener.close(resolve));
 const child=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'../..'),env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let logs='';for(const stream of [child.stdout,child.stderr])stream.on('data',data=>{logs=(logs+data).slice(-10000)});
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
 const ids=['LT062','LT067','LT069','LT103','LT105','LT155','LT159','EQ074','EQ120'];
 const c=game.campaign,at=game.hero,tile=game.tiles[`${at.x},${at.y}`];
 return {gold:game.gold,actions:game.actions,location:tile?.id,position:at,searches:tile?.searchCount||0,discard:game.lootDiscard,
  materials:Object.fromEntries(ids.map(id=>[id,count(game.inventory.Aldric,id)])),
  supply:{mana:count(game.lootDeck,'LT062'),bloom:count(game.lootDeck,'LT067'),wand:count(game.equipmentDecks.Epic,'EQ074'),
   staff:count(game.equipmentDecks.Legendary,'EQ120'),crystal:count(game.lootDeck,'LT159')},
  quest:c.currentQuest,firstCollapse:c.questStatus.Q025,mountainHeart:c.questStatus.Q036,ended:c.campaignEnded,
  rewards:Object.values(c.questRewardReceipts33622||{}).filter(row=>['Q025','Q036'].includes(row.quest))};
}

function prepare({quest,prior}){
 closeInventory();
 // Keep the opening standalone Equipment draws reproducible and preserve both recipes' output cards.
 const random=Math.random;
 if(!prior)Math.random=()=>0.999;
 try{init(quest,['Aldric'])}finally{Math.random=random}
 if(!prior){
  g.gold=325;g.lootDiscard=[];
  if(g.lootDeck.filter(id=>id==='LT062').length!==2||g.lootDeck.filter(id=>id==='LT067').length!==2){
   throw Error('The actual fresh Loot Deck must hold two Mana Crystals and two Aether Blooms.');
  }
  // Keep both craft results available after any ordinary interim equipment rewards.
  for(const [rarity,id] of [['Epic','EQ074'],['Legendary','EQ120']]){
   const deck=g.equipmentDecks[rarity];
   if(deck.filter(card=>card===id).length!==1)throw Error(`Missing the fresh ${rarity} card ${id}.`);
   deck.sort((first,second)=>Number(first===id)-Number(second===id));
  }
 }else{
  for(const field of ['gold','reputation','inventory','lootDeck','lootDiscard','equipmentDecks','partyQuestItems'])g[field]=structuredClone(prior[field]);
 }
 const c=g.campaign,previous=prior?.campaign;
 const day=['Q025','Q026','Q028','Q030','Q036'].indexOf(quest)+1;
 const bloom=['Q025','Q026'].includes(quest),event=bloom?'WE009':quest==='Q036'?'WE012':'WE010';
 const history=structuredClone(previous?.history||[]);
 if(quest==='Q036')history.push({quest:'Q035',event,day:day-1,outcome:'Completed'});
 Object.assign(c,{instanceId32537:'native-ironspine-two-mana',masterworksDowntime1061:true,masterworksDowntimeAuthority1061:'native-ironspine-two-mana',
  currentQuest:quest,activeEvent:event,day,downtime:false,
  campaignEnded:false,questStatus:{...previous?.questStatus,[quest]:'Available',...(quest==='Q036'?{Q035:'Completed'}:{})},
  history,afterQuestExplore32920:{active:false,quest:quest==='Q036'?'Q035':'Q025'},afterQuestExploreDismissed32920:{Q025:true,Q035:true},
  questRewardReceipts33622:structuredClone(previous?.questRewardReceipts33622||{}),professionMastery3280:{Enchanting:10},factionReputation3342:{}});
 g.round=6;g.phase='Hero Phase';g.hp=12;g.activeHero='Aldric';g.actions=3;g.hero={x:0,y:0};
 if(quest!=='Q036'){
  const location=bloom?'L095':'L106',searchId=bloom?'SD072':'SD001',wanted=bloom?'LT067':'LT062';
  const physicalTile=g.pool.find(tile=>tile.id===location);
  const card=g.searchDeck.find(card=>card.id===searchId);
  if(!physicalTile||!card||!valid(card,physicalTile))throw Error(`Expected a legal ${searchId} at ordinary ${quest}/${location}.`);
  g.tiles={'0,0':{...physicalTile,revealed:true,revealResolved:true,visited:true,enemies:[],searchCount:0}};
  g.pool=g.pool.filter(tile=>tile.id!==location);g.searchDeck=[card];
  g.lootDeck=[...g.lootDeck.filter(id=>id===wanted),...g.lootDeck.filter(id=>id!==wanted)];
  if(bloom){
   const ore=g.encDeck.find(card=>card.id==='EN049');
   if(!ore)throw Error('Expected Rich Ore Seam in the active Ironspine Encounter deck.');
   g.encDeck=[ore];g.encDiscard=[];c.c3Instability=2;
  }
  if(quest==='Q025'){
   c.c34Quest={id:quest,resolved:false,counters:{collapse:1},flags:{optional:{},revealed:{L095:true,L096:true}},
    objectives:{'L095#0':{loc:'L095',hp:1,max:1},'L096#1':{loc:'L096',hp:0,max:1},'L097#2':{loc:'L097',hp:1,max:1}}};
  }
 }else{
  for(const [id,quantity] of [['LT069',2],['LT103',1],['LT105',1]]){
   for(let copy=0;copy<quantity;copy++){
    const index=g.lootDeck.indexOf(id);if(index<0)throw Error(`Missing prepared physical ${id}.`);
    g.lootDeck.splice(index,1);
   }
   addInventoryItem('Aldric',id,'loot',quantity);
  }
  const wand=g.equipmentDecks.Epic.filter(id=>id==='EQ074').length;
  const staff=g.equipmentDecks.Legendary.filter(id=>id==='EQ120').length;
  if(wand!==1||staff!==1){
   throw Error(`The carried decks must include both craft results. Epic Wand: ${wand}. Legendary Staff: ${staff}.`);
  }
  // Order existing Legendary cards so the ordinary victory draw leaves the Staff unclaimed.
  g.equipmentDecks.Legendary.sort((first,second)=>Number(first==='EQ120')-Number(second==='EQ120'));
  c.c3SavedFacilities={L089:true};
  c.c34Quest={id:'Q036',resolved:false,counters:{},flags:{transformed:true,heartforgedSurge:true,optional:{},revealed:{L124:true}},
   objectives:{'L124#0':{loc:'L124',hp:0,max:2},'L124#1':{loc:'L124',hp:0,max:2}}};
  const king=encounterEnemy320('E068');Object.assign(king,{enemyId:'E068',hp:1,armor:0});g.tiles['0,0'].enemies=[king];
 }
 lobbyClose();render();
}

async function stage(page,quest){
 await page.evaluate(({source,quest})=>(0,eval)('('+source+')')({quest,prior:structuredClone(g)}),{source:prepare.toString(),quest});
}

async function activate(button){
 await expect(button).toBeEnabled();await button.evaluate(element=>element.click());
}

async function paySearch(page,id,random,encounterId=null){
 await page.evaluate(value=>{window.nativeManaRandom=Math.random;Math.random=()=>value},random);
 try{
  await activate(page.locator('#search'));
  await page.waitForFunction(id=>pSearch?.card?.id===id,id);
  await activate(page.locator('#resolveSearch'));
  if(encounterId)await page.waitForFunction(id=>pEnc?.card?.id===id,encounterId);
  else await page.waitForFunction(()=>!pSearch);
 }finally{
  await page.evaluate(()=>{Math.random=window.nativeManaRandom;delete window.nativeManaRandom});
 }
}

async function craft(page,recipe,before){
 const {id,name,forge,materials,result,price,spent,substitution}=recipe;
 await activate(page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}));
 await activate(page.locator('#invTabDowntime'));
 const activity=page.locator('[data-downtime-hero33622="Aldric"]');
 await activate(activity.getByRole('button',{name:'Craft',exact:true}));await expect(activity).toContainText('Chosen: Craft');
 await activate(page.locator('#invTabCrafting'));
 await activate(page.getByRole('button',{name:`Visit ${forge}`,exact:true}));
 await expect(page.locator('#craftLocation')).toHaveText(`Aldric · High Forge · ${forge}`);
 await page.locator('#craftSearch').fill(id);
 const row=page.locator('#craftingList .craftRecipe').filter({hasText:`${id} — ${name}`});
 for(const material of materials)await expect(row).toContainText(material);
 if(substitution)await expect(row).toContainText('Crystal of Creation covers one Aether Bloom.');
 const quote=await page.evaluate(id=>recipeState(ascDowntimeRules33622.recipe(id),'Aldric').downtimeCraft33622,id);
 expect(quote).toMatchObject({goldSpent:price,materialSubstitution:substitution,consumeCrystal:false});
 const button=row.getByRole('button',{name:'Craft',exact:true});
 await activate(button);
 const paid={...before.materials,[result]:1};
 for(const ingredient of spent)paid[ingredient]--;
 const expected={...before,gold:before.gold-price,materials:paid,discard:[...before.discard,...spent],
  supply:{...before.supply,[result==='EQ074'?'wand':'staff']:0}};
 await expect.poll(()=>page.evaluate(inspect)).toEqual(expected);
 await expect(button).toBeDisabled();
 return expected;
}

isolated('Earned Ironspine Mana and Bloom fund both exact High Forge recipes in separate native saves',async({page,serverURL})=>{
 test.setTimeout(175000);
 let rareChoices=0;
 page.on('dialog',async dialog=>{
  if(/Rich Ore Seam[\s\S]*Rare material/.test(dialog.message())){rareChoices++;await dialog.accept('1')}
  else await dialog.dismiss();
 });
 await page.goto(serverURL,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready()&&window.ascEnemyRuntime1074?.ready());
 await page.evaluate(prepare,{quest:'Q025'});
 const findBloom=async quantity=>{
  await paySearch(page,'SD072',0.95,'EN049');
  const rolled=await page.evaluate(()=>({base:pEnc.baseRoll,printedModifier:pEnc.origin.searchSeverityMod,severity:pEnc.severity,source:pEnc.source}));
  expect(rolled).toMatchObject({base:6,printedModifier:2,source:'Search Card'});
  expect(rolled.severity).toBe(rolled.base+rolled.printedModifier);
  await activate(page.locator('#resolveEnc'));
  await expect.poll(()=>page.evaluate(inspect)).toMatchObject({location:'L095',actions:2,searches:1,
   materials:{LT067:quantity,LT062:0},supply:{bloom:2-quantity,mana:2}});
  expect(rareChoices).toBe(quantity);
 };
 await findBloom(1);
 await activate(page.locator('#questObjectiveStatus').getByRole('button',{name:'Quest Interaction · 1 Action',exact:true}));
 await expect.poll(()=>page.evaluate(inspect)).toMatchObject({firstCollapse:'Completed',rewards:[{quest:'Q025',event:'WE009'}]});
 await stage(page,'Q026');
 await findBloom(2);
 for(const [index,quest] of ['Q028','Q030'].entries()){
  await stage(page,quest);await paySearch(page,'SD001',0);
  await expect.poll(()=>page.evaluate(inspect)).toMatchObject({quest,location:'L106',actions:2,searches:1,
   materials:{LT062:index+1,LT067:2},supply:{mana:1-index,bloom:0}});
 }
 await stage(page,'Q036');
 const decision=page.getByRole('group',{name:'Mountain Heart choice'}).getByRole('button',{name:'Harmonize the Mountain Heart',exact:true});
 await expect(decision).toHaveCount(0);await activate(page.locator('#attack'));await activate(decision);
 await expect.poll(()=>page.evaluate(inspect)).toMatchObject({mountainHeart:'Completed',ended:true,location:'L124',
  materials:{LT062:2,LT067:2,LT069:2,LT103:1,LT105:1,LT155:1,LT159:1,EQ074:0,EQ120:0},
  supply:{mana:0,bloom:0,crystal:0,wand:1,staff:1},rewards:[{quest:'Q025',event:'WE009'},{quest:'Q036',event:'WE012',
   mountainHeartCrystal1061:{itemId:'LT159',status:'awarded',hero:'Aldric'}}]});
 const before=await page.evaluate(inspect),baseline=await page.evaluate(()=>buildSaveFile('Earned mountainside materials'));
 const wand={id:'CR091',name:'Wand of Time',forge:'Arcane Forge',result:'EQ074',price:165,
  materials:['Aether Bloom x2','Mana Crystal x2','Runic Ink x2'],spent:['LT067','LT067','LT062','LT062','LT069','LT069'],substitution:null};
 const staff={id:'CR099',name:'Starfall Staff',forge:'Legendary Forge',result:'EQ120',price:275,
  materials:['Mana Crystal x2','Ruby Gemstone x1','Moonstone x1','Crystal of Creation x1'],spent:['LT062','LT062','LT103','LT105','LT159'],substitution:null};
 for(const recipe of [wand,staff]){
  await page.evaluate(payload=>{lobbyClose();applyLoadedSave(payload)},baseline);
  expect(await page.evaluate(inspect)).toEqual(before);
  const result=await craft(page,recipe,before),saved=await page.evaluate(()=>buildSaveFile('Saved High Forge craft'));
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.ascQuestTransition33626?.ready());
  await page.evaluate(payload=>{lobbyClose();applyLoadedSave(payload)},saved);
  expect(await page.evaluate(inspect)).toEqual(result);
 }
});
