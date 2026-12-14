'use strict';

const {test,expect:playwrightExpect}=require('@playwright/test');
const expect=playwrightExpect.configure({timeout:15000});
const fs=require('node:fs'),net=require('node:net'),os=require('node:os'),path=require('node:path');
const {spawn}=require('node:child_process'),{once}=require('node:events');

let server;
test.beforeAll(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-native-ancient-oak-'));
 const listener=net.createServer().listen(0,'127.0.0.1');await once(listener,'listening');
 const port=listener.address().port,url=`http://127.0.0.1:${port}/`;
 await new Promise(resolve=>listener.close(resolve));
 const child=spawn(process.execPath,['server.js'],{cwd:path.join(__dirname,'../..'),env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let log='';for(const stream of [child.stdout,child.stderr])stream.on('data',data=>{log=(log+data).slice(-10000)});
 server={dir,url,child};
 await expect.poll(async()=>{if(child.exitCode!==null)throw Error(log);try{return(await fetch(url+'health')).ok}catch{return false}},{timeout:15000}).toBe(true);
});
test.afterAll(async()=>{
 if(!server)return;
 const {child,dir}=server;
 if(child.exitCode===null&&child.signalCode===null){const ended=once(child,'exit');child.kill('SIGTERM');await ended}
 fs.rmSync(dir,{recursive:true,force:true});
});

function prepare({online=false,branch,ironwoodRecipe,fullStock=false}){
 closeInventory();init('Q004',online?['Aldric','Lyra']:['Aldric']);
 g.campaign.instanceId32537=`ancient-oak-${online?'room':'solo'}-${branch}`;
 const base=['L001','L002','L003','L006','L007','L010','L019','L022','L043'];
 const pool=g.pool.map(tile=>tile.id),woods=g.pool.find(tile=>tile.id==='L001'),oak=g.pool.find(tile=>tile.id==='L045');
 const quest=genericQuestState(),heldCamp=quest.flags.q004HeldWarCamp1061?.id;
 const locations=heldCamp?[...pool,heldCamp]:pool;
 if(locations.length!==10||![...base,'L045'].every(id=>locations.filter(candidate=>candidate===id).length===1)){
  throw Error(`Fresh Q004 should contain nine base cards and one optional Ancient Oak: ${locations.join(', ')}`);
 }
 // Prepare a checkpoint after all three Forest trail patrols.
 g.tiles={'0,0':{...woods,revealed:true,revealResolved:true,visited:true,enemies:[]}};
 g.hero={x:0,y:0};
 const oakRoute=legal(oak,g.hero)[0];
 if(!oakRoute)throw Error('Expected the Ancient Oak to have a legal Forest connection.');
 for(const id of ['L003','L007']){
  const forest=g.pool.find(tile=>tile.id===id);
  const route=legal(forest,g.hero).find(row=>row.x!==oakRoute.x||row.y!==oakRoute.y);
  if(!route)throw Error(`Expected a cleared Forest connection for ${id}.`);
  g.tiles[key(route.x,route.y)]={...forest,edges:route.edges,revealed:true,revealResolved:true,visited:true,enemies:[]};
 }
 if(online)Object.assign(g.lyra,{x:0,y:0});
 const cleared=Object.values(g.tiles).map(tile=>tile.id);
 g.pool=[oak,...g.pool.filter(tile=>!cleared.includes(tile.id)&&tile.id!=='L045')];
 quest.counters.trails=cleared.length;quest.flags.startingScouts3304=true;
 for(const id of cleared)quest.revealed[id]=true;
 const encounter=g.encDeck.find(card=>card.id==='EN017');
 if(!encounter)throw Error('Expected the normal Q004 Saboteur’s Cache card.');
 // Freeze this fixture's Encounter result, never the authored Encounter Level.
 g.encDeck=[branch==='wisdom'?encounter:{...encounter,fixedSeverity:3}];g.encDiscard=[];
 if(branch==='wisdom')delete g.forceNextEncounterSeverity320;else g.forceNextEncounterSeverity320=3;
 if(ironwoodRecipe){
  if(g.lootDeck.filter(id=>id==='LT046').length!==1)throw Error('Expected the one printed Ironwood Log.');
  for(const [id,quantity] of [['LT039',ironwoodRecipe.steel],['LT043',1]]){
   for(let i=0;i<quantity;i++){
    const index=g.lootDeck.indexOf(id);
    if(index<0)throw Error('Missing physical supporting material '+id);
    g.lootDeck.splice(index,1);
   }
   addInventoryItem('Aldric',id,'loot',quantity);
  }
 }
 const reward=ironwoodRecipe?'LT046':branch==='loot'?'LT044':'LT045';
 if(!fullStock){
  g.lootDeck=g.lootDeck.filter(id=>id==='LT039'||id===reward);
  g.equipmentDecks={Common:[],Uncommon:[],Rare:['EQ047'],Epic:[],Legendary:[]};
 }
 g.lootDiscard=[];
 if(ironwoodRecipe)g.equipmentDecks.Uncommon.push(ironwoodRecipe.result);
 g.hp=6;g.gold=100;g.actions=3;g.activeHero='Aldric';lobbyClose();render();
 if(online)g.conditions=['Vulnerable'];
 const state=serializableGameState();state.adventureStarted32723=state.game.adventureStarted32723=true;
 return state;
}

function inspect(game=g){
 const hero='Aldric',count=(rows,id)=>rows.reduce((sum,row)=>sum+(typeof row==='string'?Number(row===id):row.id===id?Number(row.qty??1):0),0);
 return {inventory:Object.fromEntries(['LT044','LT045','EQ047'].map(id=>[id,count(game.inventory[hero],id)])),
  stock:game.lootDeck,equipment:game.equipmentDecks.Rare,hp:game.hp,actions:game.actions,gold:game.gold,
  receipt:game.firstVisitCacheSolo1061?.entries?.L045??game.firstVisitCaches1061?.entries?.L045};
}

async function open(page){
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascFirstVisit1061?.afterEncounterReward?.('L045')&&window.ascQuestTransition33626?.ready?.());
}

async function join(page,code,hero){
 await page.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpFreshNewGame32529=false;mpConnect()},{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}

async function activate(button){await expect(button).toBeEnabled();await button.evaluate(element=>element.click())}

function prepareShrine(online=false){
 init('Q003',online?['Aldric','Lyra']:['Aldric']);
 g.campaign.instanceId32537=`shrine-offering-${online?'hosted':'solo'}`;
 const start=LOCS.find(tile=>tile.id==='L005'),shrine=LOCS.find(tile=>tile.id==='L011');
 g.tiles={'0,0':{...start,revealed:true,revealResolved:true,visited:true,enemies:[]}};
 g.hero={x:0,y:0};g.activeHero='Aldric';g.actions=3;g.conditions=['Frightened'];
 const route=legal(shrine,g.hero)[0];
 if(!route)throw Error('The prepared Forgotten Shrine needs a valid Ancient Ruins connection.');
 g.tiles[key(route.x,route.y)]={...shrine,edges:route.edges,revealed:true,revealResolved:true,visited:false,enemies:[]};
 if(online)Object.assign(g.lyra,{x:route.x,y:route.y});
 const encounter=ENCS.find(card=>card.id==='EN020');
 g.encDeck=[{...encounter,fixedSeverity:1}];g.encDiscard=[];
 g.lootDeck=['LT129','LT105'];g.lootDiscard=[];g.partyQuestItems=[];
 const sourceCard={...g.heroDeck[0],uid:'native-shrine-hero-card'};
 g.heroDeck=[sourceCard];g.heroDiscard=[];
 lobbyClose();render();
 const state=serializableGameState();state.adventureStarted32723=state.game.adventureStarted32723=true;
 return state;
}
function shrineView(){
 const key=Object.keys(g.tiles).find(id=>g.tiles[id].id==='L011');
 const receipt=g.firstVisitCacheSolo1061?.entries?.L011??g.firstVisitCaches1061?.entries?.L011;
 return {key,receipt,stock:g.lootDeck,actions:g.actions,items:g.partyQuestItems,
  moonstones:g.inventory.Aldric.filter(row=>row.id==='LT105').reduce((sum,row)=>sum+row.qty,0),
  heroCard:g.heroHand.some(card=>card.uid==='native-shrine-hero-card'),
  frightened:ascStatusRules33627.has(g,'Frightened'),blessed:!!g.lyra&&ascStatusRules33627.has(g.lyra,'Blessed')};
}
async function enterShrine(page){
 const before=await page.evaluate(shrineView);
 await page.locator(`.tile[data-key="${before.key}"] .tname`).click();
 await page.waitForFunction(()=>pEnc?.card?.id==='EN020'&&
  (!(mpMode==='remote'&&mpConnected())||pEnc.roomAuthority3305&&pEnc.roomHero3300===mpRole));
 const panel=page.locator('#forgottenShrineOffering1061');
 await expect(panel).toContainText('Finish the First Visit Encounter');
 await expect(panel.locator('button')).toHaveCount(0);
 await activate(page.locator('#resolveEnc'));
 const quietVow=page.locator('#firstVisitDialog1061');
 await expect(quietVow.getByRole('heading',{name:'A Quiet Vow'})).toBeVisible();
 await activate(quietVow.getByRole('button',{name:/Remove Frightened/}));
 await expect.poll(()=>page.evaluate(shrineView)).toMatchObject({actions:before.actions-1,frightened:false,receipt:{stage:'ready'}});
 await expect(panel).toContainText('Choose one reward.');
 return panel;
}
test('Solo Forgotten Shrine Ancient Offering pays one stocked Moonstone or draws one Hero card after the Encounter',async({page})=>{
 test.setTimeout(60000);await open(page);
 for(const branch of ['loot','hero-card'])await test.step(branch,async()=>{
  await page.evaluate(prepareShrine,false);
  const panel=await enterShrine(page),before=await page.evaluate(shrineView);
  await expect(panel.locator('[data-forgotten-shrine-reward]')).toHaveCount(3);
  await activate(panel.locator(`[data-forgotten-shrine-reward="${branch}"]`));
  const expected={actions:before.actions,items:[],stock:branch==='loot'?['LT129']:['LT129','LT105'],
   moonstones:Number(branch==='loot'),heroCard:branch==='hero-card',receipt:{stage:'resolved',reward:{choice:branch}}};
  await expect.poll(()=>page.evaluate(shrineView)).toMatchObject(expected);
  await expect(panel).toContainText('Reward claimed.');
  const save=await page.evaluate(()=>buildSaveFile('Forgotten Shrine Offering'));
  await page.evaluate(file=>applyLoadedSave(file),save);
  await expect.poll(()=>page.evaluate(shrineView)).toMatchObject(expected);
 });
});

test('Two-client Forgotten Shrine Ancient Offering gives Blessed to the selected Hero and survives rejoin',async({browser})=>{
 test.setTimeout(75000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try{
  const [actor,peer]=await Promise.all(contexts.map(context=>context.newPage()));
  await Promise.all([open(actor),open(peer)]);
  const state=await actor.evaluate(prepareShrine,true),code=`SHRINE${Date.now()}`,file=path.join(server.dir,code+'.json');
  fs.writeFileSync(file,JSON.stringify({room:code,state}));
  await join(actor,code,'Aldric');await join(peer,code,'Lyra');
  await actor.evaluate(()=>ascRoomTurn33618.claim());
  await actor.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  const panel=await enterShrine(actor),before=await actor.evaluate(shrineView);
  await expect(peer.locator('[data-forgotten-shrine-reward]')).toHaveCount(0);
  await panel.getByLabel('Hero for the Offering').selectOption('Lyra');
  await activate(panel.getByRole('button',{name:'Gain Blessed until the end of their next turn',exact:true}));
  const expected={actions:before.actions,stock:['LT129','LT105'],items:[],moonstones:0,blessed:true,
   receipt:{stage:'resolved',reward:{choice:'blessed',blessed:{hero:'Lyra'}}}};
  for(const page of [actor,peer])await expect.poll(()=>page.evaluate(shrineView)).toMatchObject(expected);
  await peer.reload({waitUntil:'domcontentloaded'});await join(peer,code,'Lyra');
  await expect.poll(()=>peer.evaluate(shrineView)).toMatchObject(expected);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

async function arriveAtOak(page,{blessingAction='Decline',guardian=false}={}){
 await activate(page.locator('#explore'));
 await page.waitForFunction(()=>pLoc?.id==='L045');
 await activate(page.locator('#placements button').first());
 await page.waitForFunction(()=>!pLoc&&Object.values(g.tiles).some(tile=>tile.id==='L045'&&tile.revealResolved));
 // Placement can render optimistically before the revealing Hero receives the room offer.
 await page.waitForFunction(()=>ascFirstVisit1061.oakOffers(g,controlledHero()).some(offer=>offer.kind==='blessing'),null,{timeout:15000});
 const blessing=page.locator('#ancientOakEffect1061').filter({hasText:'Ancient Blessing'});
 await expect(blessing.getByRole('button',{name:'Recover 2 Health'})).toBeEnabled();
 await activate(blessing.getByRole('button',{name:blessingAction,exact:true}));
 await expect(blessing).toHaveCount(0);
 const placement=await page.evaluate(()=>({key:Object.keys(g.tiles).find(k=>g.tiles[k].id==='L045'),inPool:g.pool.some(tile=>tile.id==='L045'),actions:g.actions}));
 expect(placement).toMatchObject({inPool:false,actions:2});
 await page.locator(`.tile[data-key="${placement.key}"] .tname`).click();
 await page.waitForFunction(()=>pEnc?.card?.id==='EN017').catch(async error=>{
  const state=await page.evaluate(()=>({at:g.hero,actions:g.actions,loc:pLoc?.id,enc:pEnc?.card?.id,
   oak:Object.values(g.tiles).find(tile=>tile.id==='L045'),log:g.adventureLog.slice(0,5)}));
  throw new Error(`${error.message}\nAncient Oak movement: ${JSON.stringify(state)}`);
 });
 if(guardian){
  const offer=page.locator('#ancientOakEffect1061').filter({hasText:'Guardian of the Forest'});
  await activate(offer.getByRole('button',{name:/Remove Vulnerable/}));
  await expect.poll(()=>page.evaluate(()=>ascStatusRules33627.has(g,'Vulnerable'))).toBe(false);
 }
}

async function encounter(page,options){
 await arriveAtOak(page,options);
 const panel=page.locator('#ancientOakRootsOfAges1061');
 await expect(panel.getByText('Finish the First Visit Encounter to unlock the reward.')).toBeVisible();
 await page.waitForFunction(()=>pEnc?.card?.id==='EN017'&&
  (!(mpMode==='remote'&&mpConnected())||pEnc.roomAuthority3305&&pEnc.roomHero3300===mpRole));
 await activate(page.locator('#resolveEnc'));
 const ordinary=page.locator('#firstVisitDialog1061');
 await expect(ordinary.getByRole('heading',{name:'Rest Beneath the Old Branches'})).toBeVisible();
 await activate(ordinary.getByRole('button',{name:/^Aldric.*Regrouped/}));
 await expect.poll(()=>page.evaluate(()=>ascStatusRules33627.has(g,'Regrouped'))).toBe(true);
 await expect(panel.getByText('Choose one reward.',{exact:true})).toBeVisible();
 await expect(page.locator('[data-ancient-oak-reward="equipment"]')).toBeEnabled();
 return panel;
}

test('Solo Ancient Oak waits for its first Encounter and offers Equipment, stocked Bark, or source Loot and recovery',async({page})=>{
 test.setTimeout(65000);await open(page);
 for(const branch of ['equipment','bark','loot'])await test.step(branch,async()=>{
  await page.evaluate(prepare,{branch});
  const blessing=branch==='equipment'?'Recover 2 Health':'Decline';
  await encounter(page,{blessingAction:blessing});
  const before=await page.evaluate(inspect),picked=branch==='equipment'?'EQ047':branch==='bark'?'LT045':'LT044';
  expect(before).toMatchObject({hp:branch==='equipment'?8:6,actions:1,gold:120,inventory:{LT044:0,LT045:0,EQ047:0},receipt:{stage:'ready',hero:'Aldric'}});
  if(branch==='loot')await expect(page.locator('#ancientOakRootsOfAges1061').getByLabel('Hero to recover')).toHaveValue('Aldric');
  await activate(page.locator(`[data-ancient-oak-reward="${branch}"]`));
  await expect.poll(()=>page.evaluate(inspect)).toMatchObject({hp:branch==='loot'?8:before.hp,actions:1,gold:120,
   inventory:{[picked]:1},receipt:{stage:'resolved',reward:{name:'Roots of Ages',choice:branch,itemIds:[picked]}}});
  const after=await page.evaluate(inspect);
  expect(after.equipment).toEqual(before.equipment.filter(id=>id!==picked));
  expect(after.stock).toEqual(branch==='equipment'?before.stock:before.stock.filter((id,index)=>id!==picked||index!==before.stock.indexOf(picked)));
  await expect(page.locator('#ancientOakRootsOfAges1061').getByText('Reward claimed.')).toBeVisible();
 });
 await test.step('Ancient Wisdom replaces a freshly rolled local Severity die',async()=>{
  await page.evaluate(prepare,{branch:'wisdom'});
  await arriveAtOak(page);
  const original=await page.evaluate(()=>pEnc.baseRoll);
  const wisdom=page.locator('#ancientOakEffect1061').getByRole('button',{name:'Reroll this Severity die',exact:true});
  await activate(wisdom);
  await expect(wisdom).toHaveCount(0);
  const after=await page.evaluate(()=>({die:pEnc.baseRoll,severity:pEnc.severity,mod:pEnc.worldModifier,mark:g.ancientOak1061.wisdom}));
  expect(after.mark).toMatchObject({hero:'Aldric',original,rolled:after.die});
  expect(after.die).toBeGreaterThanOrEqual(1);
  expect(after.die).toBeLessThanOrEqual(6);
  expect(after.severity).toBe(Math.max(1,after.die+after.mod));
 });
});

test('Ancient Oak Roots and its ordinary Search can transfer both stocked Ancient Bark',async({page})=>{
 test.setTimeout(65000);
 await open(page);
 await page.evaluate(prepare,{branch:'bark',fullStock:true});
 const read=()=>page.evaluate(()=>{
  const view=g.tiles[key(g.hero.x,g.hero.y)];
  const rows=g.inventory.Aldric.filter(item=>item.id==='LT045');
  return {bark:rows.reduce((total,item)=>total+item.qty,0),stock:g.lootDeck.filter(id=>id==='LT045').length,
   marks:g.campaign.ancientBarkStock1061,actions:g.actions,location:view?.id,searches:view?.searchCount||0};
 });
 expect(await read()).toMatchObject({bark:0,stock:2,marks:2,actions:3});
 await encounter(page);
 await activate(page.locator('[data-ancient-oak-reward="bark"]'));
 await expect.poll(read).toMatchObject({bark:1,stock:1,actions:1,location:'L045',searches:0});
 await page.evaluate(()=>{
  const hidden=g.searchDeck.find(card=>card.id==='SD001');
  if(!hidden)throw Error('The normal Search Deck must contain Hidden Cache.');
  g.searchDeck=[hidden];
  g.lootDeck=[...g.lootDeck.filter(id=>id==='LT045'),...g.lootDeck.filter(id=>id!=='LT045')];
  window.ancientBarkSearchRandom=Math.random;
  Math.random=()=>0;
 });
 await activate(page.locator('#search'));
 await page.waitForFunction(()=>pSearch?.card?.id==='SD001');
 await activate(page.locator('#resolveSearch'));
 const both={bark:2,stock:0,marks:2,actions:0,location:'L045',searches:1};
 await expect.poll(read).toEqual(both);
 await page.evaluate(()=>{Math.random=window.ancientBarkSearchRandom;delete window.ancientBarkSearchRandom});
 // The Search spent the last Action; save once the next activation begins.
 const nextActivation={...both,actions:3};
 await expect.poll(read).toEqual(nextActivation);
 const saved=await page.evaluate(()=>buildSaveFile('Both natural pieces of Ancient Bark'));
 await page.evaluate(payload=>{lobbyClose();applyLoadedSave(payload)},saved);
 expect(await read()).toEqual(nextActivation);
});

test('Two-client Ancient Oak grants one ordinary stocked Bark to the entering Hero and persists the choice',async({browser})=>{
 test.setTimeout(120000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try{
  const [actor,peer]=await Promise.all(contexts.map(context=>context.newPage()));
  await Promise.all([open(actor),open(peer)]);
  const state=await actor.evaluate(prepare,{online:true,branch:'bark'});
  expect(state.game.lootDeck.filter(id=>id==='LT045')).toHaveLength(2);
  const code=`ANCIENTOAK${Date.now()}`,file=path.join(server.dir,code+'.json');
  fs.writeFileSync(file,JSON.stringify({room:code,state}));
  await join(actor,code,'Aldric');await join(peer,code,'Lyra');
  await actor.evaluate(()=>ascRoomTurn33618.claim());
  await actor.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  await encounter(actor,{guardian:true});
  await expect(peer.locator('[data-ancient-oak-reward="bark"]')).toHaveCount(0);
  await activate(actor.locator('[data-ancient-oak-reward="bark"]'));
  const expected={hp:6,gold:120,actions:1,inventory:{LT044:0,LT045:1,EQ047:0},receipt:{stage:'resolved',reward:{name:'Roots of Ages',choice:'bark',itemIds:['LT045']}}};
  for(const page of [actor,peer])await expect.poll(()=>page.evaluate(inspect)).toMatchObject(expected);
  const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  expect(inspect(saved)).toMatchObject(expected);
  expect(saved.lootDeck.filter(id=>id==='LT045')).toHaveLength(1);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

const ironwoodSpear={id:'CR013',name:'Steel Spear',result:'EQ030',steel:1,gold:28};
const ironwoodShield={id:'CR016',name:'Tower Shield',result:'EQ079',steel:3,gold:45};

function ironwoodState(recipe,game=g){
 const count=(rows,id)=>(rows||[]).reduce((sum,row)=>sum+(typeof row==='string'?Number(row===id):row.id===id?Number(row.qty??1):0),0);
 return {
  gold:game.gold,actions:game.actions,
  carried:Object.fromEntries(['LT039','LT043','LT046',recipe.result].map(id=>[id,count(game.inventory.Aldric,id)])),
  stockedIronwood:count(game.lootDeck,'LT046'),equipment:count(game.equipmentDecks.Uncommon,recipe.result),discard:game.lootDiscard,
  reward:(game.firstVisitCacheSolo1061?.entries?.L045??game.firstVisitCaches1061?.entries?.L045)?.reward,
 };
}

function stageIronwoodForge(snapshot,stonebrook){
 // Resume in prepared Stonebrook Downtime after the actual Ancient Oak draw.
 // The earned Loot, its receipt, Actions and treasury come from the previous board.
 const game=snapshot.game,campaign=game.campaign;
 const outcome={quest:'Q004',event:'WE002',day:1,outcome:'Completed'};
 game.tiles={'0,0':{...stonebrook,revealed:true,revealResolved:true,visited:true,enemies:[]}};
 for(const body of [game.hero,game.lyra,game.heroRuntimeStates?.Aldric,game.heroRuntimeStates?.Lyra]){
  if(body)Object.assign(body,{x:0,y:0});
 }
 Object.assign(campaign,{day:2,downtime:true,lastQuestOutcome:outcome,history:[outcome],professionMastery3280:{Blacksmithing:2},
  serviceAccess:{L000:true},afterQuestExplore32920:{active:false},afterQuestExploreDismissed32920:{Q004:true}});
 campaign.questStatus.Q004='Completed';
 return snapshot;
}

async function earnIronwood(page,recipe,{guardian=false}={}){
 const before=await page.evaluate(ironwoodState,recipe);
 expect(before).toMatchObject({stockedIronwood:1,carried:{LT046:0,LT039:recipe.steel,LT043:1},equipment:1});
 await encounter(page,{guardian});
 await activate(page.locator('[data-ancient-oak-reward="loot"]'));
 const earned={stockedIronwood:0,carried:{LT046:1,LT039:recipe.steel,LT043:1,[recipe.result]:0},
  reward:{name:'Roots of Ages',choice:'loot',itemIds:['LT046']},equipment:1};
 await expect.poll(()=>page.evaluate(ironwoodState,recipe)).toMatchObject(earned);
 return earned;
}

async function forgeWithIronwood(page,recipe){
 const before=await page.evaluate(ironwoodState,recipe);
 await activate(page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}));
 await activate(page.locator('#invTabDowntime'));
 const activity=page.locator('[data-downtime-hero33622="Aldric"]');
 await activate(activity.getByRole('button',{name:'Craft',exact:true}));
 await expect.poll(()=>page.evaluate(()=>ascDowntimeRules33622.state(g).activities.Aldric?.type)).toBe('Craft');
 await activate(page.locator('#invTabCrafting'));
 await page.locator('#craftSearch').fill(recipe.id);
 const panel=page.locator('#craftingList .craftRecipe').filter({hasText:`${recipe.id} — ${recipe.name}`});
 await expect(panel).toContainText(`Tier II · Downtime · ${recipe.gold} Gold · Tool: Forge`);
 await expect(panel).toContainText('Ironwood option: replace one Hardwood Plank with one Ironwood Log.');
 await expect(panel.getByRole('button',{name:'Craft',exact:true})).toBeDisabled();
 const alternate=panel.getByRole('button',{name:'Craft with Ironwood',exact:true});
 await expect(alternate).toBeEnabled();
 await activate(panel.getByRole('button',{name:'Ironwood Log',exact:true}));
 const tree=page.locator('#craftingTreeDialog1061');
 await expect(tree).toContainText('Deep Forest');
 for(const id of ['CR013','CR016'])await expect(tree.locator(`[data-crafting-tree-use="${id}"]`)).toContainText('replace 1 × Hardwood Plank with 1 × Ironwood Log');
 await activate(tree.getByRole('button',{name:'Close',exact:true}));
 await activate(alternate);
 const after={...before,gold:before.gold-recipe.gold,equipment:0,stockedIronwood:0,
  carried:{LT039:0,LT043:0,LT046:0,[recipe.result]:1},discard:[...Array(recipe.steel).fill('LT039'),'LT043','LT046']};
 await expect.poll(()=>page.evaluate(ironwoodState,recipe)).toEqual(after);
 await expect(alternate).toBeDisabled();
 return after;
}

async function stonebrookTile(page){
 return page.evaluate(()=>{
  init('Q003',['Aldric']);
  return structuredClone(g.tiles['0,0']);
 });
}

test('Solo Ancient Oak Ironwood Loot pays for Steel Spear and reopens without duplicating stock',async({page})=>{
 test.setTimeout(65000);
 await open(page);
 const stonebrook=await stonebrookTile(page);
 await page.evaluate(prepare,{branch:'ironwood',ironwoodRecipe:ironwoodSpear});
 const earned=await earnIronwood(page,ironwoodSpear);
 const save=await page.evaluate(()=>buildSaveFile('Earned Ironwood Log'));
 expect(ironwoodState(ironwoodSpear,save.state.game)).toMatchObject(earned);
 stageIronwoodForge(save.state,stonebrook);
 await page.evaluate(save=>{closeInventory();lobbyClose();applyLoadedSave(save)},save);
 const after=await forgeWithIronwood(page,ironwoodSpear);
 const crafted=await page.evaluate(()=>buildSaveFile('Ironwood Steel Spear'));
 await page.evaluate(save=>{closeInventory();lobbyClose();applyLoadedSave(save)},crafted);
 await expect.poll(()=>page.evaluate(ironwoodState,ironwoodSpear)).toEqual(after);
});

test('Two-client Ancient Oak Ironwood Loot pays for Tower Shield once at Stonebrook Forge',async({browser})=>{
 test.setTimeout(120000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try{
  const pages=await Promise.all(contexts.map(context=>context.newPage())),[actor,peer]=pages;
  await Promise.all(pages.map(open));
  const stonebrook=await stonebrookTile(actor);
  const state=await actor.evaluate(prepare,{online:true,branch:'ironwood',ironwoodRecipe:ironwoodShield});
  const atOak='IRONWOODOAK'+Date.now(),oakFile=path.join(server.dir,atOak+'.json');
  fs.writeFileSync(oakFile,JSON.stringify({room:atOak,state}));
  await join(actor,atOak,'Aldric');await join(peer,atOak,'Lyra');
  await actor.evaluate(()=>ascRoomTurn33618.claim());
  await actor.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  const earned=await earnIronwood(actor,ironwoodShield,{guardian:true});
  await expect.poll(()=>peer.evaluate(ironwoodState,ironwoodShield)).toMatchObject(earned);
  const saved=JSON.parse(fs.readFileSync(oakFile,'utf8')).state;
  expect(ironwoodState(ironwoodShield,saved.game)).toMatchObject(earned);
  const atForge='IRONWOODFORGE'+Date.now(),forgeFile=path.join(server.dir,atForge+'.json');
  fs.writeFileSync(forgeFile,JSON.stringify({room:atForge,state:stageIronwoodForge(saved,stonebrook)}));
  await Promise.all(pages.map(open));
  await join(actor,atForge,'Aldric');await join(peer,atForge,'Lyra');
  const after=await forgeWithIronwood(actor,ironwoodShield);
  await expect.poll(()=>peer.evaluate(ironwoodState,ironwoodShield)).toEqual(after);
  expect(ironwoodState(ironwoodShield,JSON.parse(fs.readFileSync(forgeFile,'utf8')).state.game)).toEqual(after);
  await open(peer);await join(peer,atForge,'Lyra');
  await expect.poll(()=>peer.evaluate(ironwoodState,ironwoodShield)).toEqual(after);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});


function prepareStaffRoute({prior,quest}){
 const c=prior.campaign,priorQuest=quest==='Q025'?'Q004':'Q035';
 init(quest,prior.partyHeroes);
 for(const field of ['gold','reputation','inventory','lootDeck','lootDiscard','equipmentDecks'])g[field]=structuredClone(prior[field]);
 const day=quest==='Q025'?1:3,event=quest==='Q025'?'WE009':'WE012';
 const history=structuredClone(c.history||[]);
 if(quest==='Q036')history.push({quest:'Q035',event,day:day-1,outcome:'Completed'});
 Object.assign(g.campaign,{currentQuest:quest,activeEvent:event,day,downtime:false,campaignEnded:false,
  instanceId32537:c.instanceId32537,masterworksDowntime1061:true,masterworksDowntimeAuthority1061:c.instanceId32537,
  history,questStatus:{...c.questStatus,[quest]:'Available',...(quest==='Q036'?{Q035:'Completed'}:{})},
  afterQuestExplore32920:{active:false,quest:priorQuest},afterQuestExploreDismissed32920:{[priorQuest]:true},
  professionMastery3280:{Enchanting:7},factionReputation3342:{},
  questRewardReceipts33622:structuredClone(c.questRewardReceipts33622||{})});
 // Keep the chosen First Visit proof when preparing a later published scenario.
 for(const field of ['firstVisitCacheSolo1061','firstVisitCaches1061'])if(prior[field])g[field]=structuredClone(prior[field]);
 g.round=10;g.activeHero='Aldric';g.phase='Hero Phase';g.hp=10;g.actions=3;
 if(quest==='Q025'){
  const shaft=g.pool.find(tile=>tile.id==='L096');
  if(!shaft)throw Error('The Q025 location pool must include Split Shaft.');
  g.tiles={'0,0':{...shaft,revealed:true,revealResolved:true,visited:true,enemies:[]}};
  g.hero={x:0,y:0};
  g.campaign.c34Quest={id:quest,resolved:false,counters:{collapse:1},flags:{optional:{},revealed:{L096:true}},
   objectives:{'L095#0':{loc:'L095',hp:0,max:1},'L096#1':{loc:'L096',hp:1,max:1},'L097#2':{loc:'L097',hp:1,max:1}}};
 }else{
  for(const id of ['LT101','LT067']){
   const index=g.lootDeck.indexOf(id);
   if(index<0)throw Error(`The Loot Deck must still hold one ${id}.`);
   g.lootDeck.splice(index,1);addInventoryItem('Aldric',id,'loot',1);
  }
  if(g.lootDeck.filter(id=>id==='LT159').length!==1||g.equipmentDecks.Epic.filter(id=>id==='EQ066').length!==1){
   throw Error('The real prepared deck must still contain one Crystal and one Epic Staff.');
  }
  const wards=prior.partyHeroes.length===1?2:3;
  g.campaign.c3SavedFacilities={L089:true};
  g.campaign.c34Quest={id:quest,resolved:false,counters:{},flags:{transformed:true,heartforgedSurge:true,optional:{},revealed:{L124:true}},
   objectives:Object.fromEntries(Array.from({length:wards},(_,index)=>[`L124#${index}`,{loc:'L124',hp:0,max:2}]))};
  const king=encounterEnemy320('E068');Object.assign(king,{enemyId:'E068',hp:1,armor:0});
  g.tiles['0,0'].enemies=[king];
 }
 lobbyClose();render();
 const snapshot=serializableGameState();
 snapshot.adventureStarted32723=snapshot.game.adventureStarted32723=true;
 return snapshot;
}

function inspectStaffRoute(game=g){
 const c=game.campaign;
 const count=(rows,id)=>(rows||[]).reduce((sum,row)=>sum+(typeof row==='string'?Number(row===id):row.id===id?Number(row.qty??1):0),0);
 const ids=['LT045','LT067','LT101','LT159','EQ066'];
 return {gold:game.gold,actions:game.actions,position:game.hero,location:game.tiles['0,0'].id,
  stock:{bark:count(game.lootDeck,'LT045'),crystal:count(game.lootDeck,'LT159'),staff:count(game.equipmentDecks.Epic,'EQ066')},
  inventory:Object.fromEntries(game.partyHeroes.map(hero=>[hero,Object.fromEntries(ids.map(id=>[id,count(game.inventory[hero],id)]))])),
  discard:game.lootDiscard,ended:c.campaignEnded,firstCollapse:c.questStatus.Q025,mountain:c.questStatus.Q036,
  rewards:Object.values(c.questRewardReceipts33622||{}).filter(row=>['Q025','Q036'].includes(row.quest)),
  tree:game.firstVisitCacheSolo1061?.entries?.L045?.reward??game.firstVisitCaches1061?.entries?.L045?.reward};
}

async function earnBark(page,{guardian=false}={}){
 await encounter(page,{blessingAction:'Decline',guardian});
 await activate(page.locator('[data-ancient-oak-reward="bark"]'));
 await expect.poll(()=>page.evaluate(inspectStaffRoute)).toMatchObject({stock:{bark:0,crystal:1,staff:1},
  inventory:{Aldric:{LT045:1,LT159:0}},tree:{name:'Roots of Ages',choice:'bark',itemIds:['LT045']}});
}

async function finishFirstCollapse(page){
 await expect.poll(()=>page.evaluate(()=>ascDowntimeRules33622.arcaneForgeUnlocked(g))).toBe(false);
 await activate(page.locator('#questObjectiveStatus').getByRole('button',{name:'Quest Interaction · 1 Action',exact:true}));
 await expect.poll(()=>page.evaluate(inspectStaffRoute)).toMatchObject({firstCollapse:'Completed',
  rewards:[{quest:'Q025',event:'WE009'}],inventory:{Aldric:{LT045:1,LT159:0}}});
 await expect.poll(()=>page.evaluate(()=>ascDowntimeRules33622.arcaneForgeUnlocked(g))).toBe(true);
}

async function finishMountainHeart(page,room){
 const choice=page.getByRole('group',{name:'Mountain Heart choice'}).getByRole('button',{name:'Harmonize the Mountain Heart',exact:true});
 await expect(choice).toHaveCount(0);
 await activate(page.locator('#attack'));
 let afterAttack;
 if(room){
  await expect.poll(()=>room.persisted().campaign.c34Quest.flags.heartforgedDefeated,{timeout:10000}).toBe(true);
  afterAttack=await page.evaluate(()=>{const at=staffRoutePackets.length;mpSend('REQUEST_STATE',{});return at});
  await page.waitForFunction(at=>staffRoutePackets.slice(at).some(packet=>packet.type==='ROOM_STATE'),afterAttack,{timeout:8000});
 }
 await activate(choice);
 if(room){
  const response=await page.waitForFunction(at=>staffRoutePackets.slice(at).find(packet=>
   ['Q036_MOUNTAIN_HEART_CHOICE_ACK','Q036_MOUNTAIN_HEART_CHOICE_REJECTED'].includes(packet.type)),afterAttack,{timeout:8000});
  const packet=await response.jsonValue();
  expect(packet.type,packet.data?.reason||packet.data?.error).toBe('Q036_MOUNTAIN_HEART_CHOICE_ACK');
 }
 const proof={stock:{bark:0,crystal:0,staff:1},inventory:{Aldric:{LT045:1,LT067:1,LT101:1,LT159:1,EQ066:0}},
  location:'L124',ended:true,firstCollapse:'Completed',mountain:'Completed',
  rewards:[{quest:'Q025',event:'WE009'},{quest:'Q036',event:'WE012',mountainHeartChoice:'Harmonize',
   mountainHeartCrystal1061:{itemId:'LT159',status:'awarded',hero:'Aldric'}}]};
 await expect.poll(()=>page.evaluate(inspectStaffRoute)).toMatchObject(proof);
}

async function craftAncientGroveStaff(page){
 await activate(page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}));
 await activate(page.locator('#invTabDowntime'));
 const downtimer=page.locator('[data-downtime-hero33622="Aldric"]');
 await activate(downtimer.getByRole('button',{name:'Craft',exact:true}));
 await expect(downtimer).toContainText('Chosen: Craft');
 await activate(page.locator('#invTabCrafting'));
 await page.locator('#craftSearch').fill('CR129');
 const recipe=page.locator('#craftingList .craftRecipe').filter({hasText:'CR129 — Staff of the Ancient Grove'});
 const button=recipe.getByRole('button',{name:'Craft',exact:true});
 await expect(button).toBeDisabled();
 await expect(recipe).toContainText('Requires Arcane Forge');
 await activate(page.getByRole('button',{name:'Visit Legendary Forge',exact:true}));
 await expect(page.locator('#craftLocation')).toHaveText('Aldric · High Forge · Legendary Forge');
 await expect(recipe).toHaveCount(0);
 await activate(page.getByRole('button',{name:'Visit Arcane Forge',exact:true}));
 await expect(page.locator('#craftLocation')).toHaveText('Aldric · High Forge · Arcane Forge');
 for(const requirement of ['Ancient Bark x2','Rough Emerald x1','Aether Bloom x1','Crystal of Creation covers one Ancient Bark.']){
  await expect(recipe).toContainText(requirement);
 }
 const quote=await page.evaluate(()=>recipeState(ascDowntimeRules33622.recipe('CR129'),'Aldric').downtimeCraft33622);
 expect(quote).toMatchObject({goldSpent:155,materialSubstitution:{id:'LT045',qty:1},consumeCrystal:false});
 expect(quote.materials.map(({id,qty})=>[id,qty])).toEqual([['LT045',1],['LT101',1],['LT067',1]]);
 const before=await page.evaluate(inspectStaffRoute);
 const crafted={...before,gold:before.gold-155,stock:{...before.stock,staff:0},discard:[...before.discard,'LT045','LT101','LT067'],
  inventory:{...before.inventory,Aldric:{LT045:0,LT067:0,LT101:0,LT159:1,EQ066:1}}};
 await activate(button);
 await expect.poll(()=>page.evaluate(inspectStaffRoute)).toEqual(crafted);
 await expect(button).toBeDisabled();
 return crafted;
}

test('The stocked Ancient Oak Bark and earned Mountain Heart Crystal fund the Arcane Forge staff in solo',async({page})=>{
 test.setTimeout(85000);
 await open(page);
 await page.evaluate(prepare,{branch:'bark',fullStock:true});
 await earnBark(page);
 await page.evaluate(({source,quest})=>(0,eval)('('+source+')')({prior:structuredClone(g),quest}),{source:prepareStaffRoute.toString(),quest:'Q025'});
 await finishFirstCollapse(page);
 await page.evaluate(({source,quest})=>(0,eval)('('+source+')')({prior:structuredClone(g),quest}),{source:prepareStaffRoute.toString(),quest:'Q036'});
 await finishMountainHeart(page);
 const crafted=await craftAncientGroveStaff(page),saved=await page.evaluate(()=>buildSaveFile('Staff of the Ancient Grove'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready());
 await page.evaluate(save=>{lobbyClose();applyLoadedSave(save)},saved);
 expect(await page.evaluate(inspectStaffRoute)).toEqual(crafted);
});

async function staffRouteRoom(browser,quest,prior){
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const close=()=>Promise.allSettled(contexts.map(context=>context.close()));
 try{
  const [actor,peer]=await Promise.all(contexts.map(context=>context.newPage()));
  await Promise.all([open(actor),open(peer)]);
  const state=quest==='Q004'?await actor.evaluate(prepare,{online:true,branch:'bark',fullStock:true}):
   await actor.evaluate(prepareStaffRoute,{prior,quest});
  const code=`BARK${quest}${Date.now()}`,file=path.join(server.dir,code+'.json');
  fs.writeFileSync(file,JSON.stringify({room:code,state}));
  await join(actor,code,'Aldric');await join(peer,code,'Lyra');
  await actor.evaluate(()=>ascRoomTurn33618.claim());
  await actor.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  return {actor,peer,code,close,persisted:()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game};
 }catch(error){await close();throw error}
}

test('The stocked Ancient Oak Bark and earned Mountain Heart Crystal fund the Arcane Forge staff in a room',async({browser})=>{
 test.setTimeout(190000);
 let bark,collapse;
 const oak=await staffRouteRoom(browser,'Q004');
 try{
  await earnBark(oak.actor,{guardian:true});
  await expect.poll(()=>oak.peer.evaluate(inspectStaffRoute)).toMatchObject({inventory:{Aldric:{LT045:1},Lyra:{LT045:0}}});
  bark=oak.persisted();
  expect(inspectStaffRoute(bark)).toMatchObject({stock:{bark:0},inventory:{Aldric:{LT045:1}}});
 }finally{await oak.close()}
 const ironhaven=await staffRouteRoom(browser,'Q025',bark);
 try{
  await finishFirstCollapse(ironhaven.actor);
  await expect.poll(()=>ironhaven.peer.evaluate(inspectStaffRoute)).toMatchObject({firstCollapse:'Completed',rewards:[{quest:'Q025',event:'WE009'}]});
  collapse=ironhaven.persisted();
 }finally{await ironhaven.close()}
 const mountain=await staffRouteRoom(browser,'Q036',collapse);
 const {actor,peer,code}=mountain;
 try{
  await actor.evaluate(()=>{
   window.staffRoutePackets=[];const receive=mpHandleMessage,send=mpSend;
   mpHandleMessage=function(packet){staffRoutePackets.push(packet);return receive.apply(this,arguments)};
   mpSend=function(type,data){
    if(type==='STATE'||type==='GAME_PATCH_3322')return false;
    if(type==='DOWNTIME_COMMAND'&&data.recipeId==='CR129')window.staffRouteCommand=structuredClone(data);
    return send.apply(this,arguments);
   };
  });
  await peer.evaluate(()=>{
   const send=mpSend;
   mpSend=function(type){return type==='STATE'||type==='GAME_PATCH_3322'?false:send.apply(this,arguments)};
  });
  await finishMountainHeart(actor,mountain);
  await expect.poll(()=>peer.evaluate(inspectStaffRoute)).toMatchObject({inventory:{Aldric:{LT045:1,LT159:1},Lyra:{LT159:0}}});
  const crafted=await craftAncientGroveStaff(actor);
  const command=await actor.evaluate(()=>staffRouteCommand);
  expect(command).toMatchObject({hero:'Aldric',op:'CRAFT_RECIPE',recipeId:'CR129',craftSite:'L089'});
  const accepted=await actor.evaluate(id=>staffRoutePackets.find(packet=>packet.type==='DOWNTIME_COMMAND_ACK'&&packet.data.id===id)?.data.result,command.id);
  expect(accepted).toMatchObject({goldSpent:155,materialSubstitution:{id:'LT045',qty:1},consumeCrystal:false});
  await actor.evaluate(()=>mpSend('DOWNTIME_COMMAND',staffRouteCommand));
  await actor.waitForFunction(id=>staffRoutePackets.some(packet=>packet.type==='DOWNTIME_COMMAND_ACK'&&packet.data.id===id&&packet.data.duplicate),command.id);
  await expect.poll(()=>peer.evaluate(inspectStaffRoute)).toEqual(crafted);
  expect(inspectStaffRoute(mountain.persisted())).toEqual(crafted);
  await peer.reload({waitUntil:'domcontentloaded'});
  await peer.waitForFunction(()=>window.ascQuestTransition33626?.ready());
  await join(peer,code,'Lyra');
  await expect.poll(()=>peer.evaluate(inspectStaffRoute)).toEqual(crafted);
 }finally{await mountain.close()}
});
test('LT065 solo Fey Crossing settles the Encounter and Arrival before awarding both stocked Arcane Resin',async({page},info)=>{
 await open(page);
 const location=await page.evaluate(()=>{
  closeInventory();init('Q003',['Aldric']);
  g.campaign.activeEvent='WE001';
  const grove=LOCS.find(tile=>tile.id==='L022'),fey=LOCS.find(tile=>tile.id==='L046');
  g.tiles={'0,0':{...grove,revealed:true,revealResolved:true,visited:true,enemies:[]}};
  g.hero={x:0,y:0};g.activeHero='Aldric';g.actions=3;
  const route=legal(fey,g.hero)[0];
  if(!route||fey.encounterLevel!==2)throw Error('Expected the authored Fey Crossing and a legal route from Hidden Grove.');
  const site=key(route.x,route.y);
  // Prepare the printed Locations and an open route; L046 has no assigned Quest pool.
  g.tiles[site]={...fey,edges:route.edges,revealed:true,revealResolved:true,visited:false,enemies:[]};
  const scoutPatrol=g.encDeck.find(card=>card.id==='EN003');
  if(!scoutPatrol||g.lootDeck.filter(id=>id==='LT065').length!==2)throw Error('Expected Scout Patrol and both issued Arcane Resin cards.');
  g.encDeck=[scoutPatrol];g.encDiscard=[];
  const weapons=g.equipmentDecks.Uncommon,index=weapons.indexOf('EQ004');
  if(index<0)throw Error('Expected the stocked Steel Longsword.');
  weapons.splice(index,1);g.equipped.Aldric.Weapon='EQ004';
  g.lootDeck=['LT083',...g.lootDeck.filter(id=>id==='LT065'),{id:'LT067',qty:1,sealed:true}];
  g.lootDiscard=[];g.inventory.Aldric=[];
  lobbyClose();render();
  Math.random=()=>0.01;
  return site;
 });
 const read=()=>page.evaluate(location=>{
  const tile=g.tiles[location],count=g.inventory.Aldric.filter(row=>row.id==='LT065').reduce((n,row)=>n+row.qty,0);
  const arrival=Object.values(g.firstVisit1061?.entries??{}).find(record=>record.id==='L046');
  return {location:{id:tile.id,key:location,level:tile.encounterLevel},actions:g.actions,position:g.hero,stock:g.lootDeck,held:count,
   encounter:pEnc&&{id:pEnc.card.id,baseRoll:pEnc.baseRoll,severity:pEnc.severity,mode:pEnc.severityMode},
   scouts:tile.enemies.filter(enemy=>enemy.hp>0&&ascEnemyWorld1074.enemyId(enemy)==='E004').length,
   arrival:arrival?{stage:arrival.stage,declined:!!arrival.declined}:null,gift:g.firstVisitCacheSolo1061?.entries?.L046??null,
   discard:g.encDiscard.map(card=>card.id)};
 },location);
 const before=await read(),panel=page.locator('#feyCrossingFairFolksGift1061');
 expect(before).toMatchObject({location:{id:'L046',key:location,level:2},actions:3,held:0,encounter:null,gift:null});
 await page.locator(`.tile[data-key="${location}"] .tname`).click();
 await expect.poll(read).toMatchObject({actions:2,held:0,stock:before.stock,
  encounter:{id:'EN003',baseRoll:1,severity:2,mode:'rolled'}});
 await expect(panel).toContainText('Finish the First Visit Encounter');
 await expect(panel.getByRole('button')).toHaveCount(0);
 const encounter=await read();
 await activate(page.locator('#resolveEnc'));
 const arrival=page.locator('#firstVisitDialog1061');
 await expect(arrival.getByRole('heading',{name:'The Silver-Leaf Bargain'})).toBeVisible();
 const loot=panel.getByRole('button',{name:'Draw 2 source-matched Loot cards',exact:true});
 await expect(loot).toHaveCount(0);
 const duringArrival=await read();
 expect(duringArrival).toMatchObject({encounter:null,scouts:1,held:0,stock:before.stock,discard:[],arrival:{stage:'ready',declined:false},gift:{stage:expect.stringMatching(/^(draw|combat)$/)}});
 await activate(arrival.getByRole('button',{name:'Decline this feature',exact:true}));
 await expect(arrival).toHaveCount(0);
 await expect(loot).toHaveCount(0);
 await expect.poll(read).toMatchObject({scouts:1,arrival:{stage:'used',declined:true},gift:{stage:expect.stringMatching(/^(draw|combat)$/)}});
 await activate(page.locator('#attack'));
 await expect.poll(read).toMatchObject({actions:1,scouts:0,held:0,stock:before.stock,discard:['EN003'],gift:{stage:'ready'}});
 await expect(loot).toBeEnabled();
 await loot.click();
 const expected={held:2,actions:1,stock:['LT083',{id:'LT067',qty:1,sealed:true}],discard:['EN003'],
  gift:{stage:'resolved',reward:{name:'Fair Folk’s Gift',choice:'loot',itemIds:['LT065','LT065']}}};
 await expect.poll(read).toMatchObject(expected);
 await expect(panel).toContainText('Reward claimed.');
 await expect(panel.getByRole('button')).toHaveCount(0);
 const after=await read(),save=await page.evaluate(()=>buildSaveFile('Fey Crossing Gift'));
 await page.evaluate(file=>applyLoadedSave(file),save);
 await expect.poll(read).toMatchObject(expected);
 await expect(panel).toContainText('Reward claimed.');
 await info.attach('fey-crossing-arcane-resin-custody',{body:JSON.stringify({before,encounter,duringArrival,after,reloaded:await read()}),
  contentType:'application/json'});
});
