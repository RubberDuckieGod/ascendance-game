'use strict';
const {test,expect}=require('@playwright/test');
const fs=require('node:fs'),net=require('node:net'),os=require('node:os'),path=require('node:path');
const {spawn}=require('node:child_process'),{once}=require('node:events');
let server;
test.beforeAll(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-native-owlbear-'));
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

async function open(page){
 page.on('dialog',dialog=>dialog.type()==='prompt'?dialog.accept('1'):dialog.dismiss());
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQ004OwlbearHunt1061&&window.ascRoomTurn33618&&window.ascFirstVisitRuntime1061&&window.ascQuestTransition33626?.ready?.());
}
function fixture({online}){
 closeInventory();init('Q004',online?['Aldric','Lyra']:['Aldric']);
 g.campaign.instanceId32537='native-q004-owlbear';
 const tile=g.pool.find(tile=>tile.id==='L022');
 if(!tile||g.lootDeck.filter(id=>id==='LT089').length!==3)throw Error('Expected fresh Q004 Hidden Grove and three printed physical feathers.');
 if(g.lootDeck.filter(id=>id==='LT090').length!==1)throw Error('Expected one printed physical Owlbear Talon.');
 // Resume at the cleared Grove after its ordinary First Visit, using a prepared strong weapon.
 g.tiles['1,0']={...tile,revealed:true,revealResolved:true,visited:true,enemies:[]};
 for(const [key,id] of [['0,-1','L003'],['0,1','L006']]){
  const previous=g.pool.find(candidate=>candidate.id===id);
  if(!previous)throw Error('Expected the previously revealed Forest Location '+id);
  g.tiles[key]={...previous,revealed:true,revealResolved:true,visited:true,enemies:[]};
 }
 g.pool=g.pool.filter(tile=>!['L022','L003','L006'].includes(tile.id));
 Object.assign(g.hero,{x:1,y:0});g.actions=3;g.round=5;g.gold=150;
 g.equipped.Aldric={Weapon:'EQ008',Armor:null,Shield:null,Offhand:null,Accessory:[]};
 g.equipmentDecks.Legendary=g.equipmentDecks.Legendary.filter(id=>id!=='EQ008');
 if(g.equipmentDecks.Rare.filter(id=>id==='EQ048').length!==1)throw Error('Expected one printed Rare Recurve Bow.');
 if(online)Object.assign(g.lyra,{x:0,y:0,actions:0});
 g.activeHero=g.turnHero='Aldric';g.phase='Hero Phase';
 const quest=genericQuestState();quest.counters.trails=3;quest.flags.startingScouts3304=true;quest.revealed.L022=true;
 if(!online){lobbySetMultiplayerControls('local','LOCAL-OWLBEAR-HUNT','Aldric');lobbyClose();render()}
 const state=serializableGameState();state.adventureStarted32723=state.game.adventureStarted32723=true;
 if(online)state.game.roomAuthority3300={version:'3.36.21',round:5,phase:'Hero Phase',turnHero:'Aldric',
  started:{Aldric:true,Lyra:false},actions:{Aldric:3,Lyra:0},startSeqByHero:{Aldric:1,Lyra:0},passed:{Aldric:false,Lyra:false},activationSeq:1,seq:4};
 return state;
}
function inspect(game=g){
 const entry=game.owlbearHunt1061,enemy=Object.values(game.tiles).flatMap(tile=>tile.enemies||[])
  .find(enemy=>entry&&enemy.enemyUid1074===entry.uid&&enemy.hp>0);
 const qty=id=>game.inventory.Aldric.filter(item=>item.id===id).reduce((sum,row)=>sum+Number(row.qty),0);
 return {feathers:qty('LT089'),stock:game.lootDeck.filter(id=>id==='LT089').length,
  talon:qty('LT090'),talonStock:game.lootDeck.filter(id=>id==='LT090').length,stage:entry?.stage??null,
  hp:enemy?.hp??0,armor:enemy?.armor??0,actions:game.roomAuthority3300?.actions?.Aldric??game.actions,
  q004:game.campaign.questStatus?.Q004??'Available',trail:game.campaign.genericQuest?.counters?.trails,
  receipt:game.campaign.owlbearHuntVictory1061??null,discard:game.lootDiscard.filter(id=>id==='LT089'),gold:game.gold,
  bow:qty('EQ048'),bowStock:game.equipmentDecks.Rare.filter(id=>id==='EQ048').length};
}
async function act(button){await expect(button).toBeEnabled({timeout:12000});await button.evaluate(element=>element.click())}
const huntButton=page=>page.locator('#owlbearHunt1061').getByRole('button',{name:'Begin Owlbear Hunt'});
async function join(page,code,hero){
 await page.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpFreshNewGame32529=false;mpConnect()},{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}
async function win(owner,observer=owner){
 await act(huntButton(owner));
 await expect.poll(()=>observer.evaluate(inspect)).toMatchObject({hp:18,armor:2,actions:3,stock:3,talon:0,talonStock:1,stage:'hunting',q004:'Available',trail:3});
 await expect(huntButton(owner)).toHaveCount(0);
 for(let attempt=0;attempt<3;attempt++){
  const before=await observer.evaluate(inspect);if(before.hp===0)break;
  await act(owner.locator('#attack'));
  if(attempt===0){
   const declaration=owner.getByRole('dialog',{name:'Dragonsteel Longsword — Dragon Strike',exact:true});
   await act(declaration.getByRole('button',{name:'Use Dragon Strike',exact:true}));
  }
  await expect.poll(async()=>(await observer.evaluate(inspect)).hp).toBeLessThan(before.hp);
 }
 await expect.poll(()=>observer.evaluate(inspect)).toMatchObject({feathers:3,stock:0,talon:1,talonStock:0,hp:0,stage:'won',q004:'Available',trail:3,
  receipt:{hero:'Aldric',tileKey:'1,0',itemId:'LT089',quantity:3,talon:{hero:'Aldric',itemId:'LT090',quantity:1}}});
 const result=await observer.evaluate(inspect);
 await expect(owner.locator('#owlbearHunt1061')).toContainText('3 Owlbear Feathers recovered');
 await expect(owner.locator('#owlbearHunt1061')).toContainText('1 Owlbear Talon recovered');
 return result;
}
function prepareStonebrook(){
 const save=buildSaveFile('Owlbear Feathers from Hidden Grove'),game=save.state.game,c=game.campaign;
 game.tiles={'0,0':game.tiles['0,0']};
 for(const body of [game.hero,game.heroRuntimeStates?.Aldric])if(body)Object.assign(body,{x:0,y:0});
 const end={quest:'Q004',event:'WE002',day:1,outcome:'Completed'};
 Object.assign(c,{day:2,downtime:true,lastQuestOutcome:end,history:[end],afterQuestExplore32920:{active:false},
  afterQuestExploreDismissed32920:{Q004:true},serviceAccess:{L000:true},professionMastery3280:{Blacksmithing:5}});
 c.questStatus.Q004='Completed';
 for(const [id,qty] of [['LT043',2],['LT054',1]]){
  for(let i=0;i<qty;i++){
   const index=game.lootDeck.indexOf(id);if(index<0)throw Error('Missing supporting material '+id);
   game.lootDeck.splice(index,1);
  }
  game.inventory.Aldric.push({key:`loot:${id}`,kind:'loot',id,qty});
 }
 closeInventory();lobbyClose();applyLoadedSave(save);
}

test('Solo Hidden Grove hunt gives three stocked feathers and native Recurve Bow crafting uses two',async({page})=>{
 test.setTimeout(55000);await open(page);await page.evaluate(fixture,{online:false});
 const won=await win(page);
 await page.evaluate(prepareStonebrook);
 const beforeCraft=await page.evaluate(inspect);
 await act(page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}));
 await act(page.locator('#invTabDowntime'));
 await act(page.locator('[data-downtime-hero33622="Aldric"]').getByRole('button',{name:'Craft',exact:true}));
 await expect.poll(()=>page.evaluate(()=>ascDowntimeRules33622.state(g).activities.Aldric?.type)).toBe('Craft');
 await act(page.locator('#invTabCrafting'));
 await page.locator('#craftSearch').fill('CR030');
 const recipe=page.locator('#craftingList .craftRecipe').filter({hasText:'CR030 — Recurve Bow'});
 await expect(recipe).toContainText('65 Gold');await expect(recipe).toContainText('Bowyer Bench');
 await act(recipe.getByRole('button',{name:'Craft',exact:true}));
 await expect.poll(()=>page.evaluate(inspect)).toMatchObject({feathers:1,stock:0,actions:beforeCraft.actions,gold:beforeCraft.gold-65,
  receipt:won.receipt,bow:1,bowStock:0,discard:['LT089','LT089']});
 const saved=await page.evaluate(()=>buildSaveFile('Recurve Bow'));
 await page.evaluate(save=>{closeInventory();lobbyClose();applyLoadedSave(save)},saved);
 await expect.poll(()=>page.evaluate(inspect)).toMatchObject({feathers:1,stock:0,talon:1,talonStock:0,receipt:won.receipt,bow:1,bowStock:0});
});

test('Room Hidden Grove hunt only starts on the owner’s turn and the actual Owlbear reward survives rejoin',async({browser})=>{
 test.setTimeout(70000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try{
  const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));await Promise.all([open(owner),open(peer)]);
  const state=await owner.evaluate(fixture,{online:true}),code=`Q004OWLBEAR${Date.now()}`,file=path.join(server.dir,`${code}.json`);
  fs.writeFileSync(file,JSON.stringify({room:code,state}));await join(owner,code,'Aldric');await join(peer,code,'Lyra');
  await expect(huntButton(peer)).toHaveCount(0);
  fs.mkdirSync(file+'.tmp');
  await act(huntButton(owner));
  await expect.poll(()=>owner.evaluate(()=>g.adventureLog.some(line=>String(line).includes('The Owlbear Hunt could not be saved')))).toBe(true);
  await expect.poll(()=>peer.evaluate(inspect)).toMatchObject({stage:null,feathers:0,stock:3,talon:0,talonStock:1,actions:3});
  fs.rmdirSync(file+'.tmp');
  const won=await win(owner,peer);
  const persisted=await owner.evaluate(inspect);
  expect(persisted.receipt).toEqual(won.receipt);
  expect(JSON.parse(fs.readFileSync(file,'utf8')).state.game.campaign.owlbearHuntVictory1061).toEqual(won.receipt);
  await open(peer);await join(peer,code,'Lyra');
  await expect.poll(()=>peer.evaluate(inspect)).toMatchObject({feathers:3,stock:0,talon:1,talonStock:0,hp:0,stage:'won',receipt:won.receipt});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

function prepareIronhavenWorkbench(){
 const previous=structuredClone(serializableGameState().game),earned=previous.campaign.owlbearHuntVictory1061;
 const feathers=previous.inventory.Aldric.find(row=>row.id==='LT089');
 const talon=previous.inventory.Aldric.find(row=>row.id==='LT090');
 if(earned?.quantity!==3||feathers?.qty!==3)throw Error('The party must actually win three Owlbear Feathers.');
 if(earned.talon?.quantity!==1||talon?.qty!==1)throw Error('The party must actually win the Owlbear Talon.');
 init('Q025',['Aldric','Lyra']);
 g.campaign.instanceId32537=previous.campaign.instanceId32537;
 if(!ascMasterworksDowntimeCapability1061.activateFresh(g))throw Error('Enable the normal Campaign Downtime activities.');
 g.campaign.owlbearHuntVictory1061=earned;
 g.campaign.professionMastery3280={Blacksmithing:4};
 g.campaign.factionReputation3342={};
 g.campaign.day=1;g.campaign.history=[];g.gold=150;
 if(g.tiles['0,0'].id!=='L088')throw Error('The First Collapse must start at Ironhaven.');
 // This checkpoint continues the earlier party. Standalone Ironspine draws can consume
 // its available Quiver before the recipe test, so restore the actual campaign supplies.
 g.equipmentDecks=previous.equipmentDecks;
 g.equipped=previous.equipped;
 if(previous.equippedInstances1061)g.equippedInstances1061=previous.equippedInstances1061;
 else delete g.equippedInstances1061;
 g.inventory=previous.inventory;
 g.inventory.Lyra??=[];
 g.lootDeck=previous.lootDeck;
 g.lootDiscard=previous.lootDiscard;
 const index=g.pool.findIndex(location=>location.id==='L096');
 const [shaft]=g.pool.splice(index,1);
 g.tiles['1,0']={...shaft,enemies:[],revealed:true,revealResolved:true,visited:true};
 g.campaign.c34Quest.objectives['L095#0'].hp=0;
 g.campaign.c34Quest.flags.revealed={L088:true,L095:true,L096:true};
 for(const [id,qty] of [['LT051',2],['LT054',1]]){
  for(let copy=0;copy<qty;copy++){
   const stock=g.lootDeck.indexOf(id);
   if(stock<0)throw Error('Missing printed material '+id);
   g.lootDeck.splice(stock,1);
  }
  g.inventory.Aldric.push({id,qty,kind:'loot',key:`loot:${id}`});
 }
 if(g.equipmentDecks.Rare.filter(id=>id==='EQ104').length!==1)throw Error('Expected the one Rare Hunter’s Quiver.');
 ascFirstVisit1061.campaignState(g).used.L088={hero:'Aldric',quest:'Q025',day:1,declined:true};
 g.hero={x:0,y:0};Object.assign(g.lyra,{x:1,y:0,actions:3});
 g.actions=3;g.activeHero=g.turnHero='Lyra';g.phase='Hero Phase';g.round=4;
 closeInventory();lobbyClose();render();
}

function inspectIronhaven(game=g){
 const items=game.inventory.Aldric,quantity=id=>items.filter(row=>row.id===id).reduce((sum,row)=>sum+Number(row.qty),0);
 const campaign=game.campaign;
 return {quiver:quantity('EQ104'),stock:game.equipmentDecks.Rare.filter(id=>id==='EQ104').length,feathers:quantity('LT089'),
  featherStock:game.lootDeck.filter(id=>id==='LT089').length,featherDiscard:game.lootDiscard.filter(id=>id==='LT089').length,
  silk:quantity('LT054'),leather:quantity('LT051'),gold:game.gold,actions:game.roomAuthority3300?.actions?.Aldric??game.actions,
  q025:campaign.questStatus.Q025,downtime:campaign.downtime,owlbear:campaign.owlbearHuntVictory1061};
}

async function selectQuiver(page){
 await act(page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}));
 await act(page.locator('#invTabDowntime'));
 const activity=page.locator('[data-downtime-hero33622="Aldric"]');
 await act(activity.getByRole('button',{name:'Craft',exact:true}));
 await expect(activity).toContainText('Chosen: Craft');
 await act(page.locator('#invTabCrafting'));
 await page.locator('#craftSearch').fill('CR060');
 const recipe=page.locator('#craftingList .craftRecipe').filter({hasText:'CR060 — Hunter\'s Quiver'});
 await expect(recipe).toContainText('70 Gold');
 await expect(recipe).toContainText('Master Workbench');
 return recipe.getByRole('button',{name:'Craft',exact:true});
}

test('Hunter’s Quiver: native Q025 opens actual Ironhaven, three earned feathers craft one Quiver, and a saved room retains it',async({browser})=>{
 test.setTimeout(85000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try{
  const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
  await open(owner);await owner.evaluate(fixture,{online:false});const won=await win(owner);
  await owner.evaluate(prepareIronhavenWorkbench);
  expect(await owner.evaluate(()=>ascDowntimeRules33622.availableTool(g,'Aldric','Master Workbench'))).toBeNull();
  await act(owner.locator('#questObjectivePanel').getByRole('button',{name:/Quest Interaction/}));
  await expect.poll(()=>owner.evaluate(inspectIronhaven)).toMatchObject({q025:'Completed',feathers:3,stock:1,owlbear:won.receipt});
  const q025=await owner.evaluate(()=>g.campaign.history.find(row=>row.quest==='Q025'&&row.event==='WE009'));
  expect(q025).toMatchObject({quest:'Q025',event:'WE009',day:1,outcome:'Completed'});
  const proceed=owner.locator('#questTransition').getByRole('button',{name:/Proceed to Downtime/i});
  if(await proceed.isVisible())await act(proceed);
  await owner.waitForFunction(()=>g.campaign.downtime&&ascDowntimeRules33622.availableTool(g,'Aldric','Master Workbench')?.id==='L088');
  const stage=await owner.evaluate(()=>{
   g.activeHero=g.turnHero='Aldric';render();
   const state=serializableGameState();state.adventureStarted32723=state.game.adventureStarted32723=true;
   return state;
  });
  const crafted=(before)=>({...before,quiver:1,stock:0,feathers:0,featherDiscard:3,silk:0,leather:0,gold:before.gold-70});
  const soloBefore=await owner.evaluate(inspectIronhaven);
  await act(await selectQuiver(owner));
  await expect.poll(()=>owner.evaluate(inspectIronhaven)).toEqual(crafted(soloBefore));
  const code=`IRONHAVENQU${Date.now()}`,file=path.join(server.dir,`${code}.json`);
  fs.writeFileSync(file,JSON.stringify({room:code,state:stage}));
  await Promise.all([open(owner),open(peer)]);
  await join(owner,code,'Aldric');await join(peer,code,'Lyra');
  const before=await owner.evaluate(inspectIronhaven);
  expect(before).toMatchObject({q025:'Completed',downtime:true,feathers:3,stock:1,featherStock:0,featherDiscard:0,silk:1,leather:2,owlbear:won.receipt});
  const workbench=await owner.evaluate(()=>({home:ascDowntimeRules33622.availableTool(g,'Aldric','Master Workbench')?.id,away:ascDowntimeRules33622.availableTool(g,'Lyra','Master Workbench')}));
  expect(workbench).toEqual({home:'L088',away:null});
  await act(await selectQuiver(owner));
  const after=crafted(before);
  await expect.poll(()=>peer.evaluate(inspectIronhaven)).toEqual(after);
  expect(JSON.parse(fs.readFileSync(file,'utf8')).state.game.inventory.Aldric.filter(row=>row.id==='EQ104')).toHaveLength(1);
  await open(peer);await join(peer,code,'Lyra');
  await expect.poll(()=>peer.evaluate(inspectIronhaven)).toEqual(after);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});
function fletchingStock(game=g){
 const qty=id=>game.inventory.Aldric.filter(row=>row.id===id).reduce((sum,row)=>sum+row.qty,0);
 return {bundle:qty('LT192'),feathers:qty('LT089'),yew:qty('LT044'),silk:qty('LT054'),
  actions:game.roomAuthority3300?.actions?.Aldric??game.actions,gold:game.gold,
  discard:game.lootDiscard.filter(id=>['LT089','LT044','LT054','LT192'].includes(id)),
  supply:game.lootDeck.filter(id=>id==='LT192').length,armed:!!game.owlbearFletching1061?.Aldric,
  target:game.tiles['1,0']?.enemies?.[0]?.hp??0};
}

function fletchingWorkshop(game=g){
 const c=game.campaign,end={quest:'Q004',event:'WE002',day:1,outcome:'Completed'};
 game.tiles={'0,0':game.tiles['0,0']};
 game.tiles['0,0'].enemies=[];
 for(const body of [game.hero,game.heroRuntimeStates?.Aldric])if(body)Object.assign(body,{x:0,y:0});
 Object.assign(c,{day:2,downtime:true,lastQuestOutcome:end,history:[end],afterQuestExplore32920:{active:false},
  afterQuestExploreDismissed32920:{Q004:true},serviceAccess:{L000:true},professionMastery3280:{Blacksmithing:5}});
 c.questStatus.Q004='Completed';
 for(const id of ['LT044','LT054']){
  const index=game.lootDeck.indexOf(id);if(index<0)throw Error('Missing supporting material '+id);
  game.lootDeck.splice(index,1);game.inventory.Aldric.push({key:`loot:${id}`,kind:'loot',id,qty:1});
 }
}
async function makeBundle(page){
 const before=await page.evaluate(fletchingStock);
 await act(page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}));
 await act(page.locator('#invTabDowntime'));
 await act(page.locator('[data-downtime-hero33622="Aldric"]').getByRole('button',{name:'Craft',exact:true}));
 await act(page.locator('#invTabCrafting'));
 await page.locator('#craftSearch').fill('CR179');
 const recipe=page.locator('#craftingList .craftRecipe').filter({hasText:'CR179 — Owlbear Fletching'});
 await expect(recipe.locator('.craftMeta')).toContainText('Tier III · Downtime · 30 Gold · Tool: Bowyer Bench');
 await expect(recipe).toContainText('30 Gold');await expect(recipe).toContainText('Bowyer Bench');
 await act(recipe.getByRole('button',{name:'Craft',exact:true}));
 await expect.poll(()=>page.evaluate(fletchingStock)).toMatchObject({feathers:0,yew:0,silk:0,bundle:1,supply:0,
  gold:before.gold-30,actions:before.actions,discard:['LT089','LT089','LT089','LT044','LT054']});
 await expect(recipe.getByRole('button',{name:'Craft',exact:true})).toBeDisabled();
 return {before,after:await page.evaluate(fletchingStock)};
}
function fletchingArena(game=g){
 game.campaign.downtime=false;
 game.campaign.currentQuest='Q003';
 game.campaign.questStatus.Q003='Available';
 game.activeHero=game.turnHero='Aldric';
 game.actions=3;
 if(game.passedHeroes32521)delete game.passedHeroes32521.Aldric;
 game.equipped.Aldric={Weapon:'EQ045',Armor:null,Shield:null,Offhand:null,Accessory:[]};
 game.equipmentDecks.Common=game.equipmentDecks.Common.filter(id=>id!=='EQ045');
 const origin=game.tiles['0,0'];
 origin.edges.E=true;
 game.tiles['1,0']={...structuredClone(origin),id:'L001',name:'Fletching test location',edges:{W:true},enemies:[
  {...encounterEnemy320('E001'),name:'Primary target',hp:30,maxHp:30,armor:0},
  {...encounterEnemy320('E002'),name:'Second target',hp:30,maxHp:30,armor:0},
 ]};
 if(game.roomAuthority3300){
  const authority=game.roomAuthority3300;
  (authority.actions??={}).Aldric=3;authority.turnHero='Aldric';
  (authority.passed??={}).Aldric=false;(authority.started??={}).Aldric=true;
  authority.pendingByHero={};authority.phase='Hero Phase';
 }
}
async function prepareBundle(page){
 await page.evaluate(()=>{closeInventory();openInventory()});
 const row=page.locator('#inventoryList .invCard').filter({hasText:'Owlbear Fletching Bundle'});
 await expect(row).toBeVisible();
 const use=row.getByRole('button',{name:'Use',exact:true});
 await act(use);
 await expect.poll(()=>page.evaluate(fletchingStock)).toMatchObject({bundle:1,armed:true,actions:3});
 await page.evaluate(()=>closeInventory());
}
async function chooseFletchingAttack(page,choice){
 await act(page.locator('#attack'));
 const dialog=page.getByRole('dialog',{name:'Choose attack target',exact:true});
 await dialog.getByRole('button',{name:choice,exact:true}).click();
 await expect(dialog).toBeHidden();
}
test('CR179 solo uses earned feathers and preserves the crafted bundle through a cancelled Attack',async({page},info)=>{
 test.setTimeout(65000);
 await open(page);await page.evaluate(fixture,{online:false});const earned=await win(page);
 await page.evaluate(({workshop})=>{const save=buildSaveFile('Earned feather bundle');(0,eval)('('+workshop+')')(save.state.game);applyLoadedSave(save)},{workshop:fletchingWorkshop.toString()});
 const crafted=await makeBundle(page);
 await page.evaluate(({arena})=>{const save=buildSaveFile('Prepared for ranged combat');(0,eval)('('+arena+')')(save.state.game);closeInventory();applyLoadedSave(save);lobbyClose();render()},{arena:fletchingArena.toString()});
 await prepareBundle(page);
 const before=await page.evaluate(fletchingStock);
 await chooseFletchingAttack(page,'Cancel Attack');
 await expect.poll(()=>page.evaluate(fletchingStock)).toEqual(before);
 await chooseFletchingAttack(page,'Primary target');
 await expect.poll(()=>page.evaluate(fletchingStock)).toMatchObject({bundle:0,armed:false,actions:2,
  discard:['LT089','LT089','LT089','LT044','LT054','LT192']});
 const first=await page.evaluate(fletchingStock);
 await chooseFletchingAttack(page,'Primary target');
 await expect.poll(()=>page.evaluate(fletchingStock)).toMatchObject({bundle:0,actions:1});
 const second=await page.evaluate(fletchingStock);
 expect(before.target-first.target).toBe(first.target-second.target+1);
 await info.attach('cr179-earned-owlbear-fletching',{body:JSON.stringify({earned,crafted,before,first,second}),contentType:'application/json'});
});

async function claimFletchingTurn(page){
 await page.evaluate(()=>{if(ascRoomTurn33618.turnHero()!=='Aldric')ascRoomTurn33618.claim()});
 await page.waitForFunction(()=>ascRoomTurn33618.turnHero()==='Aldric',null,{timeout:9000});
}
async function openFletchingRoom(page){
 page.removeAllListeners('dialog');
 return open(page);
}
test('CR179 room stores the crafted bundle and spends it once across an authenticated rejoin',async({browser},info)=>{
 test.setTimeout(90000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try{
  const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
  await Promise.all([openFletchingRoom(owner),openFletchingRoom(peer)]);
  let claim;
  const received=[];
  owner.on('websocket',socket=>{
   socket.on('framesent',({payload})=>{
    const packet=JSON.parse(String(payload));
    if(packet.type==='COMBAT_COMMAND'&&packet.data?.weaponAttack33621?.owlbearFletching1061)claim=packet.data;
   });
   socket.on('framereceived',({payload})=>{
    const packet=JSON.parse(String(payload));
    if(packet.type==='COMBAT_COMMAND_REJECTED')received.push(packet.data);
   });
  });
  let code=`FLETCHHUNT${Date.now()}`,file=path.join(server.dir,`${code}.json`);
  const state=await owner.evaluate(fixture,{online:true});
  fs.writeFileSync(file,JSON.stringify({room:code,state}));
  await join(owner,code,'Aldric');await join(peer,code,'Lyra');
  const hunt=await win(owner,peer);
  const earned=JSON.parse(fs.readFileSync(file,'utf8')).state;
  earned.game=await owner.evaluate(({game,workshop})=>{(0,eval)('('+workshop+')')(game);return game},{game:earned.game,workshop:fletchingWorkshop.toString()});
  code=`FLETCHCRAFT${Date.now()}`;file=path.join(server.dir,`${code}.json`);
  fs.writeFileSync(file,JSON.stringify({room:code,state:earned}));
  await Promise.all([openFletchingRoom(owner),openFletchingRoom(peer)]);
  await join(owner,code,'Aldric');await join(peer,code,'Lyra');
  const crafting=await makeBundle(owner);
  const crafted=JSON.parse(fs.readFileSync(file,'utf8')).state;
  await expect.poll(()=>peer.evaluate(fletchingStock)).toMatchObject({bundle:1,feathers:0,supply:0});
  crafted.game=await owner.evaluate(({game,arena})=>{(0,eval)('('+arena+')')(game);return game},{game:crafted.game,arena:fletchingArena.toString()});
  code=`FLETCHATTACK${Date.now()}`;file=path.join(server.dir,`${code}.json`);
  fs.writeFileSync(file,JSON.stringify({room:code,state:crafted}));
  await Promise.all([openFletchingRoom(owner),openFletchingRoom(peer)]);
  await join(owner,code,'Aldric');await join(peer,code,'Lyra');
  await claimFletchingTurn(owner);
  await prepareBundle(owner);
  await expect.poll(()=>peer.evaluate(fletchingStock)).toMatchObject({bundle:1,armed:true});
  await openFletchingRoom(owner);await join(owner,code,'Aldric');await claimFletchingTurn(owner);
  const before=await owner.evaluate(fletchingStock);
  expect(before).toMatchObject({bundle:1,armed:true,actions:3});
  await chooseFletchingAttack(owner,'Cancel Attack');
  await expect.poll(()=>peer.evaluate(fletchingStock)).toEqual(before);
  await chooseFletchingAttack(owner,'Primary target');
  await expect.poll(()=>peer.evaluate(fletchingStock)).toMatchObject({bundle:0,armed:false,actions:2,
   discard:['LT089','LT089','LT089','LT044','LT054','LT192']});
  const first=await peer.evaluate(fletchingStock);
  await openFletchingRoom(owner);await join(owner,code,'Aldric');await claimFletchingTurn(owner);
  await expect.poll(()=>owner.evaluate(fletchingStock)).toEqual(first);
  expect(claim?.weaponAttack33621?.owlbearFletching1061?.hero).toBe('Aldric');
  const replay={...claim,id:claim.id+'-replayed'};
  await owner.evaluate(command=>mpSend('COMBAT_COMMAND',command),replay);
  await expect.poll(()=>received.some(packet=>packet.id===replay.id)).toBe(true);
  await expect.poll(()=>peer.evaluate(fletchingStock)).toEqual(first);
  await chooseFletchingAttack(owner,'Primary target');
  await expect.poll(()=>peer.evaluate(fletchingStock)).toMatchObject({bundle:0,actions:1});
  const second=await peer.evaluate(fletchingStock);
  expect(before.target-first.target).toBe(first.target-second.target+1);
  const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  expect(saved.lootDiscard.filter(id=>id==='LT192')).toEqual(['LT192']);
  expect(saved.inventory.Aldric.filter(row=>row.id==='LT192')).toEqual([]);
  await info.attach('cr179-earned-owlbear-fletching',{body:JSON.stringify({earned:hunt,crafted:crafting,before,first,second,replay:received.find(packet=>packet.id===replay.id)}),contentType:'application/json'});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

test('Q004 native Explorer and Attack award one Journal while the War Camp still needs three real Forest reveals',async({page})=>{
 test.setTimeout(75000);
 await open(page);
 await page.evaluate(()=>{
  closeInventory();lobbySetMultiplayerControls('local','JOURNAL-SOLO','Aldric');lobbyClose();init('Q004',['Aldric']);
  g.campaign.instanceId32537='native-q004-journal';
  const byId=new Map(g.pool.map(tile=>[tile.id,tile]));
  g.pool=['L010','L003','L007'].map(id=>byId.get(id));
  if(g.pool.some(tile=>!tile)||!g.campaign.genericQuest.flags.q004HeldWarCamp1061)throw Error('Expected actual authored Q004 Locations.');
  g.encDeck=[];
  g.equipped.Aldric={Weapon:'EQ056',Armor:null,Shield:null,Offhand:null,Accessory:[]};
  g.equipmentDecks.Rare=g.equipmentDecks.Rare.filter(id=>id!=='EQ056');
  render();
 });
 const status=()=>page.evaluate(()=>({
  trail:g.campaign.genericQuest.counters.trails,
  camp:g.pool.some(tile=>tile.id==='L019'),
  placed:Object.values(g.tiles).some(tile=>tile.id==='L019'),
  journal:g.partyQuestItems.filter(id=>id==='LT121').length,
  scouts:Object.values(g.tiles).flatMap(tile=>tile.enemies||[]).filter(enemy=>ascQ004ScoutJournal1061.isOpeningScout(g,enemy)&&enemy.hp>0).length,
  proof:g.campaign.q004ScoutJournal1061?.sourceTileKey??null,
  round:g.round,phase:g.phase,pos:[g.hero.x,g.hero.y],actions:g.actions
 }));
 async function explore(name,direction){
  await act(page.locator('#explore'));
  await expect(page.locator('#locName')).toContainText(name);
  await act(page.locator('#placements').getByRole('button',{name:new RegExp('^Place '+direction+' ·')}).first());
 }
 expect(await status()).toMatchObject({trail:0,camp:false,journal:0});
 await explore('Goblin Encampment','E');
 expect(await status()).toMatchObject({trail:1,camp:false,journal:0,scouts:2});
 await act(page.locator('#attack'));
 await expect.poll(status).toMatchObject({trail:1,camp:false,journal:1,proof:'1,0',scouts:1});
 await act(page.locator('#attack'));
 await expect.poll(status).toMatchObject({trail:1,camp:false,journal:1,scouts:0});
 await expect.poll(async()=>{const current=await status();return current.round>1&&current.phase==='Hero Phase'&&current.actions>0}).toBe(true);
 await page.locator('#board .tile[data-key="1,0"] .tname').click();
 await expect.poll(status).toMatchObject({pos:[1,0]});
 const travel=page.locator('#resolveEnc');
 if(await travel.isVisible())await act(travel);
 await explore('Woodland Clearing','N');
 expect(await status()).toMatchObject({trail:2,camp:false,journal:1});
 await explore('Abandoned Campsite','E');
 await expect.poll(status).toMatchObject({trail:3,camp:true,journal:1,placed:false});
 const save=await page.evaluate(()=>buildSaveFile('Journal Ready'));
 await page.evaluate(value=>{closeInventory();lobbyClose();applyLoadedSave(value)},save);
 await expect.poll(status).toMatchObject({trail:3,camp:true,journal:1,proof:'1,0'});
});

test('Q004 native room placement keeps the actual War Camp Chief alive and the held Journal through acknowledgement and rejoin',async({browser})=>{
 test.setTimeout(75000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try{
  const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));await Promise.all([open(owner),open(peer)]);
  const state=await owner.evaluate(()=>{
   closeInventory();init('Q004',['Aldric','Lyra']);
   g.campaign.instanceId32537='native-q004-camp';
   for(const [key,id] of [['1,0','L010'],['0,-1','L003'],['0,1','L006']]){
    const tile=g.pool.find(candidate=>candidate.id===id);if(!tile)throw Error('Missing authored '+id);
    g.tiles[key]={...tile,revealed:true,revealResolved:true,visited:true,enemies:[]};
   }
   const q=g.campaign.genericQuest;
   ascQ004ScoutJournal1061.reveal(g,'1,0',{makeEnemy:encounterEnemy320});
   const scout=g.tiles['1,0'].enemies.find(enemy=>ascQ004ScoutJournal1061.isOpeningScout(g,enemy));
   if(!scout)throw Error('Expected actual opening Scout source.');
   ascEnemyWorld1074.damageEnemy(g,scout,99,{isAttack:true,attackerId:'Aldric',attackerKind:'hero'});
   for(const tile of Object.values(g.tiles))tile.enemies=[];
   Object.assign(q.revealed,{L003:true,L006:true});
   g.pool=g.pool.filter(tile=>tile.id==='L019');
   Object.assign(g.hero,{x:1,y:0});g.activeHero=g.turnHero='Aldric';g.phase='Hero Phase';g.actions=3;g.round=5;
   const state=serializableGameState();state.adventureStarted32723=state.game.adventureStarted32723=true;
   state.game.roomAuthority3300={version:'3.36.21',round:5,phase:'Hero Phase',turnHero:'Aldric',
    started:{Aldric:true,Lyra:false},actions:{Aldric:3,Lyra:0},startSeqByHero:{Aldric:1,Lyra:0},passed:{Aldric:false,Lyra:false},activationSeq:1,seq:4};
   return state;
  });
  const code=`Q004JOURNAL${Date.now()}`,file=path.join(server.dir,`${code}.json`);
  fs.writeFileSync(file,JSON.stringify({room:code,state}));await join(owner,code,'Aldric');await join(peer,code,'Lyra');
  await act(owner.locator('#explore'));
  await expect(owner.locator('#locName')).toContainText('Goblin War Camp');
  await act(owner.locator('#placements').getByRole('button',{name:/^Place E ·/}).first());
  const observed=(game=g)=>{
   const camp=game.tiles['2,0'];
   return {camp:camp?.id,chief:Number(camp?.enemies?.find(enemy=>enemy.enemyId==='E010'||enemy.workbookId==='E010')?.hp||0)>0,
    status:game.campaign.questStatus.Q004??'Available',finished:game.campaign.lastQuestOutcome?.quest==='Q004',
    journal:game.partyQuestItems.filter(id=>id==='LT121').length};
  };
  const expected={camp:'L019',chief:true,status:'Available',finished:false,journal:1};
  for(const page of [owner,peer])await expect.poll(()=>page.evaluate(observed)).toEqual(expected);
  expect(observed(JSON.parse(fs.readFileSync(file,'utf8')).state.game)).toEqual(expected);
  await open(peer);await join(peer,code,'Lyra');
  await expect.poll(()=>peer.evaluate(observed)).toEqual(expected);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});
