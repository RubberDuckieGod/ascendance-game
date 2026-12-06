'use strict';

const {test,expect}=require('@playwright/test');
const fs=require('node:fs'),net=require('node:net'),os=require('node:os'),path=require('node:path');
const {spawn}=require('node:child_process'),{once}=require('node:events');

let server;
test.beforeAll(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-native-dragon-scale-'));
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

function preparePerch(){
 closeInventory();init('Q034',['Aldric']);
 g.campaign.instanceId32537='native-dragon-perch';
 const ids=g.pool.map(tile=>tile.id).sort();
 if(ids.join(',')!=='L050,L089,L090,L092,L093,L094')throw Error(`Unexpected fresh Q034 pool: ${ids.join(',')}`);
 if(g.lootDeck.filter(id=>id==='LT191').length!==2)throw Error('Expected two ordinary physical Dragon Scale cards.');
 const perch=g.pool.find(tile=>tile.id==='L050'),pass=g.pool.find(tile=>tile.id==='L094');
 // Prepare a cleared approach and move the actual optional card to the front of the pool.
 g.tiles['1,0']={...pass,revealed:true,revealResolved:true,visited:true,enemies:[]};
 g.hero={x:1,y:0};
 if(!legal(perch,g.hero).length)throw Error('Stonegate Pass must have a reciprocal Mountain exit.');
 g.pool=[perch,...g.pool.filter(tile=>tile.id!=='L094'&&tile.id!=='L050')];
 g.campaign.c34Quest.flags.revealed.L094=true;
 // The native test fixes this real Encounter outcome without fixing the Location's printed Level.
 const encounter=g.encDeck.find(card=>card.id==='EN049')||ascEncounterDeckRules33624.catalog(g).find(card=>card.id==='EN049');
 if(!encounter)throw Error('Expected Rich Ore Seam in the Ironspine Encounter catalogue.');
 g.encDeck=[{...encounter,fixedSeverity:3}];g.encDiscard=[];g.forceNextEncounterSeverity320=3;
 g.gold=350;g.actions=3;g.activeHero='Aldric';lobbyClose();render();
}

function inspect(game=g){
 const hero=game.inventory.Aldric;
 return {scales:Number(hero?.find(item=>item.id==='LT191')?.qty??0),stock:game.lootDeck.filter(id=>id==='LT191').length,
  lance:Number(hero?.find(item=>item.id==='EQ033')?.qty??0),lanceStock:game.equipmentDecks.Epic.filter(id=>id==='EQ033').length,
  actions:game.actions,gold:game.gold,receipt:game.firstVisitCacheSolo1061?.entries?.L050?.reward,
  discard:game.lootDiscard.filter(id=>['LT191','LT044','LT039'].includes(id))};
}

function prepareHighForge(legendary=false){
 const save=buildSaveFile('Earned Dragon Scales'),game=save.state.game,c=game.campaign;
 const tile=structuredClone(LOCS.find(tile=>tile.id==='L089'));
 game.tiles={'0,0':{...tile,revealed:true,revealResolved:true,visited:true,enemies:[]}};
 for(const body of [game.hero,game.heroRuntimeStates?.Aldric])if(body)Object.assign(body,{x:0,y:0});
 const earlier={quest:'Q025',event:'WE009',day:1,outcome:'Completed'},end={quest:'Q034',event:'WE012',day:3,outcome:'Completed'};
 Object.assign(c,{day:4,downtime:true,lastQuestOutcome:end,history:[earlier,end],
  afterQuestExplore32920:{active:false},afterQuestExploreDismissed32920:{Q034:true},serviceAccess:{L089:true},c3SavedFacilities:{L089:true},
  professionMastery3280:{Blacksmithing:7},factionReputation3342:{}});
 Object.assign(c.questStatus,{Q025:'Completed',Q034:'Completed'});
 c.questRewardReceipts33622={[`${c.instanceId32537}:WE009:Q025:1`]:{quest:'Q025',event:'WE009',day:1,outcome:'Completed'}};
 if(legendary){
  const finale={quest:'Q036',event:'WE012',day:4,outcome:'Completed'};
  Object.assign(c,{day:5,currentQuest:'Q036',activeEvent:'WE012',campaignEnded:true,c3CampaignVictory:true,
   c3MountainHeartChoice:'Seal',lastQuestOutcome:finale});
  c.history.push(finale);
  c.questStatus.Q036='Completed';
  c.professionMastery3280.Blacksmithing=10;
  c.questRewardReceipts33622.legendary={...finale,instance:c.instanceId32537,source:'mountain-heart-choice',mountainHeartChoice:'Seal'};
 }
 const materials=legendary?[['LT037',1],['LT070',1],['LT155',1]]:[['LT039',3],['LT044',1]];
 for(const [id,qty] of materials){
  for(let copy=0;copy<qty;copy++){
   const index=game.lootDeck.indexOf(id);if(index<0)throw Error(`Missing printed supporting material ${id}`);
   game.lootDeck.splice(index,1);
  }
  game.inventory.Aldric.push({key:`loot:${id}`,kind:'loot',id,qty});
 }
 closeInventory();lobbyClose();applyLoadedSave(save);
}

async function act(button){await expect(button).toBeEnabled();await button.evaluate(element=>element.click())}

async function claimScaleHoard(page){
 page.on('dialog',dialog=>dialog.dismiss());
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascFirstVisit1061?.afterEncounterReward?.('L050')&&window.ascQuestTransition33626?.ready?.());
 await page.evaluate(preparePerch);
 await act(page.locator('#explore'));
 await page.waitForFunction(()=>pLoc?.id==='L050');
 await act(page.locator('#placements button').first());
 await page.waitForFunction(()=>!pLoc&&Object.values(g.tiles).some(tile=>tile.id==='L050'&&tile.revealResolved));
 const key=await page.evaluate(()=>Object.keys(g.tiles).find(key=>g.tiles[key].id==='L050'));
 await page.locator(`.tile[data-key="${key}"] .tname`).click();
 await page.waitForFunction(()=>pEnc?.card?.id==='EN049');
 const panel=page.locator('#ancientDragonHoard1061');
 await expect(panel).toContainText('Finish the First Visit Encounter');
 await act(page.locator('#resolveEnc'));
 const arrival=page.locator('#firstVisitDialog1061');
 if(await arrival.isVisible())await act(arrival.getByRole('button',{name:/Decline/i}));
 await expect(panel).toContainText('Choose one reward.');
 for(const option of ['equipment','loot','gold','dragon-scale'])await expect(panel.locator(`[data-ancient-dragon-hoard-reward="${option}"]`)).toHaveCount(1);
 const before=await page.evaluate(inspect);
 expect(before).toMatchObject({scales:0,stock:2,lance:0,lanceStock:1,actions:1});
 await act(panel.locator('[data-ancient-dragon-hoard-reward="dragon-scale"]'));
 const receipt={name:'Ancient Dragon Hoard',choice:'dragon-scale',itemIds:['LT191','LT191']};
 await expect.poll(()=>page.evaluate(inspect)).toMatchObject({...before,scales:2,stock:0,receipt});
 await expect(panel.getByText('Reward claimed.')).toBeVisible();
 return {before,receipt};
}

test('Solo Q034 explores Dragon’s Perch, claims both stocked fragments, and crafts one real Dragon Lance',async({page})=>{
 test.setTimeout(65000);
 const {before,receipt}=await claimScaleHoard(page);
 // Continue from a prepared, cleared High Forge with the earlier Quest's service access and real materials.
 await page.evaluate(prepareHighForge);
 await act(page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}));
 await act(page.locator('#invTabDowntime'));
 await act(page.locator('[data-downtime-hero33622="Aldric"]').getByRole('button',{name:'Craft',exact:true}));
 await expect.poll(()=>page.evaluate(()=>ascDowntimeRules33622.state(g).activities.Aldric?.type)).toBe('Craft');
 await act(page.locator('#invTabCrafting'));
 await page.locator('#craftSearch').fill('CR110');
 const recipe=page.locator('#craftingList .craftRecipe').filter({hasText:'CR110 — Dragon Lance'});
 await expect(recipe).toContainText('Tool: Arcane Forge');
 await act(recipe.locator('.craftingResult1061 [data-crafting-tree-item="EQ033"]'));
 const tree=page.locator('#craftingTreeDialog1061');
 const ingredient=tree.locator('[data-crafting-tree-branch="CR110"] [data-crafting-tree-ingredient="LT191"]');
 await expect(ingredient).toHaveAttribute('data-quantity','1');
 await act(ingredient.locator('[data-crafting-tree-item="LT191"]'));
 await expect(tree.getByRole('heading',{name:'Dragon Scale Fragment',exact:true})).toBeVisible();
 await expect(tree).toContainText(/Dragon.s Perch/);
 for(const [id,quantity] of [['CR103','2'],['CR106','2'],['CR110','1'],['CR125','2']]){
  await expect(tree.locator(`[data-crafting-tree-use="${id}"]`)).toHaveAttribute('data-quantity',quantity);
 }
 await expect(tree.locator('[data-crafting-tree-use]')).toHaveCount(4);
 await page.keyboard.press('Escape');
 await expect(tree).toBeHidden();
 expect(await page.evaluate(()=>ascDowntimeRules33622.craftState(g,'Aldric','CR110').goldSpent)).toBe(200);
 const craft=recipe.getByRole('button',{name:'Craft',exact:true});
 await act(craft);
 const after={scales:1,stock:0,lance:1,lanceStock:0,actions:1,gold:before.gold-200,receipt,discard:['LT039','LT039','LT039','LT191','LT044']};
 await expect.poll(()=>page.evaluate(inspect)).toEqual(after);
 await expect(craft).toBeDisabled();
 const saved=await page.evaluate(()=>buildSaveFile('Forged Dragon Lance'));
 await page.evaluate(save=>{closeInventory();lobbyClose();applyLoadedSave(save)},saved);
 await expect.poll(()=>page.evaluate(inspect)).toEqual(after);
});

test('CR103 solo turns both earned scales into one stocked Dragonhide Cuirass at Legendary Forge',async({page},info)=>{
 test.setTimeout(65000);
 const {before,receipt}=await claimScaleHoard(page);
 await page.evaluate(prepareHighForge,true);
 await page.getByRole('button',{name:'Proceed to Downtime →',exact:true}).click();
 await act(page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}));
 await act(page.locator('#invTabDowntime'));
 await act(page.locator('[data-downtime-hero33622="Aldric"]').getByRole('button',{name:'Craft',exact:true}));
 await expect.poll(()=>page.evaluate(()=>ascDowntimeRules33622.state(g).activities.Aldric?.type)).toBe('Craft');
 await act(page.locator('#invTabCrafting'));
 await page.locator('#craftSearch').fill('CR103');
 const recipe=page.locator('#craftingList .craftRecipe').filter({hasText:'CR103 — Dragonhide Cuirass'});
 await expect(recipe).toContainText('Tool: Legendary Forge');
 const craft=recipe.getByRole('button',{name:'Craft',exact:true});
 const observe=()=>page.evaluate(()=>{
  const qty=id=>Number(g.inventory.Aldric.find(item=>item.id===id)?.qty||0);
  return {scales:qty('LT191'),ember:qty('LT155'),armor:qty('EQ094'),stock:g.equipmentDecks.Legendary.filter(id=>id==='EQ094').length,
   actions:g.actions,gold:g.gold,receipt:g.firstVisitCacheSolo1061?.entries?.L050?.reward,
   discard:g.lootDiscard.filter(id=>['LT191','LT037','LT070','LT155'].includes(id))};
 });
 const unspent={scales:2,ember:1,armor:0,stock:1,actions:before.actions,gold:before.gold,receipt,discard:[]};
 expect(await observe()).toEqual(unspent);
 await act(craft);
 const settled={...unspent,scales:0,armor:1,stock:0,gold:before.gold-250,discard:['LT191','LT191','LT037','LT070']};
 await expect.poll(observe).toEqual(settled);
 await expect(craft).toBeDisabled();
 const saved=await page.evaluate(()=>buildSaveFile('Forged Dragonhide Cuirass'));
 await page.evaluate(save=>{closeInventory();lobbyClose();applyLoadedSave(save)},saved);
 await expect.poll(observe).toEqual(settled);
 await info.attach('CR103 physical Legendary Forge payment',{body:JSON.stringify({before:unspent,after:settled}),contentType:'application/json'});
});
