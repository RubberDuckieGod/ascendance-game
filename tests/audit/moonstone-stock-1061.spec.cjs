'use strict';
const {test,expect}=require('@playwright/test');

async function click(button){await expect(button).toBeEnabled();await button.evaluate(element=>element.click());}
async function open(page){
 page.on('dialog',dialog=>dialog.dismiss());
 await page.goto('/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascFirstVisitRuntime1061?.ready()&&window.ascEncounterEffectsRuntime1070?.ready()&&window.ascQuestTransition33626?.ready?.());
}
function prepareAncientRuins(){
 init('Q003',['Aldric']);
 const ruins=g.pool.find(tile=>tile.id==='L005');
 if(!ruins||ruins.terrain!=='Ruins')throw Error('Ancient Ruins must be the actual Q003 card.');
 if(g.lootDeck.filter(id=>id==='LT105').length!==2||g.campaign.moonstoneStock1061!==2)throw Error('Fresh campaign needs exactly two physical Moonstones.');
 const encounter=g.encDeck.find(card=>card.id==='EN020');
 if(!encounter||!g.searchDeck.some(card=>card.id==='SD001'&&valid(card,ruins)))throw Error('Missing authored Encounter or Search cards.');
 g.encDeck=[{...encounter,fixedSeverity:1}];g.encDiscard=[];
 g.searchDeck=[g.searchDeck.find(card=>card.id==='SD001')];
 // Order the actual finite stock. The ordinary cache and Search still choose by source.
 g.lootDeck=[...g.lootDeck.filter(id=>id==='LT105'),...g.lootDeck.filter(id=>id!=='LT105')];
 const forest=g.pool.find(tile=>tile.id==='L003'),approach=forest&&legal(forest,g.hero)[0];
 if(!approach)throw Error('The actual Woodland Clearing must have a legal link from the Q003 start.');
 g.tiles[`${approach.x},${approach.y}`]={...forest,edges:approach.edges,revealed:true,revealResolved:true,visited:true,enemies:[]};
 g.hero={x:approach.x,y:approach.y};
 g.pool=[ruins,...g.pool.filter(tile=>tile!==ruins&&tile!==forest)];
 if(!legal(ruins,g.hero).length)throw Error('The actual Ancient Ruins card must connect to the placed Woodland Clearing.');
 g.actions=4;g.gold=350;g.campaign.instanceId32537='native-ancient-ruins-moonstones';
 lobbyClose();render();
}
function inspect(game=g){
 const count=(rows,id)=>(rows||[]).reduce((total,row)=>total+(typeof row==='string'?Number(row===id):row.id===id?Number(row.qty??1):0),0);
 return {cached:game.firstVisitCacheSolo1061?.entries?.L005?.reward,actions:game.actions,gold:game.gold,
  moonstone:count(game.inventory.Aldric,'LT105'),stock:count(game.lootDeck,'LT105'),orbStock:count(game.lootDeck,'LT156'),
  discard:game.lootDiscard.filter(id=>['LT105','LT156','LT037'].includes(id)),orb:count(game.inventory.Aldric,'LT156'),
  ember:count(game.inventory.Aldric,'LT155'),crystal:count(game.inventory.Aldric,'LT159'),ore:count(game.inventory.Aldric,'LT037'),
  works:(game.craftedSpecials||[]).filter(row=>row.recipeId==='CR193').map(({recipeId,resultId,name,owner})=>({recipeId,resultId,name,owner}))};
}
function prepareLegendaryForge(){
 const save=buildSaveFile('Earned Ancient Ruins Moonstones'),game=save.state.game,c=game.campaign;
 const highForge=structuredClone(LOCS.find(tile=>tile.id==='L089'));
 game.tiles={'0,0':{...highForge,revealed:true,revealResolved:true,visited:true,enemies:[]}};
 game.hero={x:0,y:0};
 const prior={quest:'Q025',event:'WE009',day:1,outcome:'Completed'},finale={quest:'Q036',event:'WE012',day:4,outcome:'Completed'};
 Object.assign(c,{day:5,currentQuest:'Q036',activeEvent:'WE012',downtime:true,lastQuestOutcome:finale,history:[prior,finale],
  afterQuestExplore32920:{active:false},afterQuestExploreDismissed32920:{Q036:true},serviceAccess:{L089:true},c3SavedFacilities:{L089:true},
  c3CampaignVictory:true,campaignEnded:false,professionMastery3280:{Enchanting:10},factionReputation3342:{}});
 Object.assign(c.questStatus,{Q025:'Completed',Q036:'Completed'});
 c.questRewardReceipts33622={arcane:{...prior,instance:c.instanceId32537},legendary:{...finale,instance:c.instanceId32537,source:'mountain-heart-choice',mountainHeartChoice:'Seal'}};
 // These supporting items are prepared from actual physical copies. This fixture does not award the Orb in adventure.
 for(const id of ['LT037','LT155','LT159']){
  const index=game.lootDeck.indexOf(id);if(index<0)throw Error(`Missing prepared physical supporting card ${id}.`);
  game.lootDeck.splice(index,1);game.inventory.Aldric.push({key:`loot:${id}`,kind:'loot',id,qty:1});
 }
 closeInventory();lobbyClose();applyLoadedSave(save);
}
function preparePrintedOrb(){
 const save=buildSaveFile('Prepared physical Orb'),game=save.state.game,index=game.lootDeck.indexOf('LT156');
 if(index<0)throw Error('The already-stocked physical LT156 must exist in the fixture supply.');
 game.lootDeck.splice(index,1);game.inventory.Aldric.push({key:'loot:LT156',kind:'loot',id:'LT156',qty:1});
 closeInventory();lobbyClose();applyLoadedSave(save);
}

test('Two ordinary Ancient Ruins Moonstone draws fund CR193 only after a physical Orb is prepared',async({page})=>{
 test.setTimeout(85000);
 await open(page);await page.evaluate(prepareAncientRuins);
 await click(page.locator('#explore'));
 await page.waitForFunction(()=>pLoc?.id==='L005');
 await click(page.locator('#placements button').first());
 await click(page.getByRole('dialog',{name:'Forgotten Remains',exact:true}).getByRole('button',{name:'Skip Search',exact:true}));
 await page.waitForFunction(()=>!pLoc&&Object.values(g.tiles).some(tile=>tile.id==='L005'&&tile.revealResolved));
 const key=await page.evaluate(()=>Object.keys(g.tiles).find(key=>g.tiles[key].id==='L005'));
 await page.evaluate(()=>{window.savedMoonstoneRandom=Math.random;Math.random=()=>0});
 try{
  await page.locator(`.tile[data-key="${key}"] .tname`).click();
  await page.waitForFunction(()=>pEnc?.card?.id==='EN020');
  await click(page.locator('#resolveEnc'));
  await expect.poll(()=>page.evaluate(inspect)).toMatchObject({cached:{name:'Forgotten Cache',lootId:'LT105'},moonstone:1,stock:1,orbStock:1});
  await click(page.locator('#search'));
  await page.waitForFunction(()=>pSearch?.card?.id==='SD001');
  await click(page.locator('#resolveSearch'));
  await expect.poll(()=>page.evaluate(inspect)).toMatchObject({moonstone:2,stock:0,orbStock:1,discard:[],orb:0});
 }finally{await page.evaluate(()=>{Math.random=window.savedMoonstoneRandom;delete window.savedMoonstoneRandom});}
 await page.evaluate(prepareLegendaryForge);
 const openCraft=async()=>{
  await click(page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}));
  await click(page.locator('#invTabCrafting'));
  await page.locator('#craftSearch').fill('CR193');
  return page.locator('#craftingList .craftRecipe').filter({hasText:'CR193 — Celestial Orb Frame'});
 };
 await click(page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}));
 await click(page.locator('#invTabDowntime'));
 await click(page.locator('[data-downtime-hero33622="Aldric"]').getByRole('button',{name:'Craft',exact:true}));
 await click(page.locator('#invTabCrafting'));
 await page.locator('#craftSearch').fill('CR193');
 const unprepared=page.locator('#craftingList .craftRecipe').filter({hasText:'CR193 — Celestial Orb Frame'});
 await expect(unprepared.getByRole('button',{name:'Craft',exact:true})).toBeDisabled();
 expect(await page.evaluate(()=>ascDowntimeRules33622.craftState(g,'Aldric','CR193').error)).toMatch(/LT156/);
 await page.evaluate(preparePrintedOrb);
 const recipe=await openCraft();
 await expect(recipe).toContainText('Tool: Legendary Forge');
 for(const ingredient of ['Orb of the Celestial Gate x1','Mythril Ore x1','Moonstone x2'])await expect(recipe).toContainText(ingredient);
 const before=await page.evaluate(inspect);
 expect(before).toMatchObject({stock:0,moonstone:2,orbStock:0,orb:1,ore:1,ember:1,crystal:1,works:[]});
 const quote=await page.evaluate(()=>ascDowntimeRules33622.craftState(g,'Aldric','CR193',null,'L089'));
 expect(quote).toMatchObject({goldSpent:0,materialSubstitution:null,consumeCrystal:false});
 await click(recipe.getByRole('button',{name:'Craft',exact:true}));
 const finished={...before,moonstone:0,orb:0,ore:0,discard:['LT156','LT037','LT105','LT105'],
  works:[{recipeId:'CR193',resultId:'Legendary Treasure',name:'Framed Orb of the Celestial Gate',owner:'Aldric'}]};
 await expect.poll(()=>page.evaluate(inspect)).toEqual(finished);
 await expect(recipe.getByRole('button',{name:'Craft',exact:true})).toBeDisabled();
 const save=await page.evaluate(()=>buildSaveFile('Framed Orb from configured supporting materials'));
 await page.evaluate(save=>{closeInventory();lobbyClose();applyLoadedSave(save)},save);
 await expect.poll(()=>page.evaluate(inspect)).toEqual(finished);
});
