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

function prepare({online=false,branch,ironwoodRecipe}){
 closeInventory();init('Q004',online?['Aldric','Lyra']:['Aldric']);
 g.campaign.instanceId32537=`ancient-oak-${online?'room':'solo'}-${branch}`;
 const base=['L001','L002','L003','L006','L007','L010','L019','L022','L043'];
 const pool=g.pool.map(tile=>tile.id),woods=g.pool.find(tile=>tile.id==='L001'),oak=g.pool.find(tile=>tile.id==='L045');
 if(pool.length!==10||![...base,'L045'].every(id=>pool.filter(candidate=>candidate===id).length===1)){
  throw Error(`Fresh Q004 should contain nine base cards and one optional Ancient Oak: ${pool.join(', ')}`);
 }
 // Prepare a cleared Forest approach after the opening patrols, and move the
 // actual optional card to the top for an ordinary deterministic Explore.
 g.tiles={'0,0':{...woods,revealed:true,revealResolved:true,visited:true,enemies:[]}};
 g.hero={x:0,y:0};
 const route=legal(oak,g.hero)[0];
 if(!route)throw Error('Expected the Ancient Oak to have a legal Forest connection.');
 if(online)Object.assign(g.lyra,{x:0,y:0});
 g.pool=[oak,...g.pool.filter(tile=>tile.id!=='L001'&&tile.id!=='L045')];
 const quest=genericQuestState();quest.counters.trails=3;quest.flags.startingScouts3304=true;quest.revealed.L001=true;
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
 g.lootDeck=g.lootDeck.filter(id=>id==='LT039'||id===reward);
 g.lootDiscard=[];g.equipmentDecks={Common:[],Uncommon:[],Rare:['EQ047'],Epic:[],Legendary:[]};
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

test('Two-client Ancient Oak grants one ordinary stocked Bark to the entering Hero and persists the choice',async({browser})=>{
 test.setTimeout(120000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try{
  const [actor,peer]=await Promise.all(contexts.map(context=>context.newPage()));
  await Promise.all([open(actor),open(peer)]);
  const state=await actor.evaluate(prepare,{online:true,branch:'bark'});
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
  expect(saved.lootDeck).not.toContain('LT045');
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
