'use strict';
const {test,expect}=require('@playwright/test');
const questAction=page=>page.locator('#questObjectiveStatus').getByRole('button',{name:'Quest Interaction · 1 Action'});
const boardTile=(page,key)=>page.locator(`#board .tile[data-key="${key}"] .tname`);
function read(){
 const c=g.campaign,progress=c.genericQuest;
 return {phase:g.phase,actions:g.actions,position:[g.hero.x,g.hero.y],quest:c.currentQuest,event:c.activeEvent,
  instance:c.instanceId32537,status:c.questStatus.Q017,day:c.day,downtime:c.downtime,items:g.partyQuestItems,
  marker:c.quietCrownSupplyNetworkDestroyed1061,focus:progress?.counters?.focus,caches:progress?.counters?.caches,
  area:Object.values(g.tiles).find(tile=>tile.id==='L086')?.enemies.map(enemy=>enemy.workbookId||enemy.enemyId||enemy.type),
  cellar:progress?.flags?.cellarEntrance1061,cacheLocations:progress?.flags?.cacheLocs,
  acolyteSkipped:progress?.flags?.quietCrownAcolyteSkipped1061,focusSkipped:progress?.flags?.q017ReinforcementSkipped};
}
async function open(page){
 await page.goto('/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascPartyResourceSources1058?.quietCathedralReveal&&
  window.ascQuestTransition33626?.ready()&&window.ascWorldEventChain33627?.ready());
}
function prepare(part){
 init('Q017',['Aldric']);
 lobbySetMultiplayerControls('local','QUIET-LEDGER-NATIVE','Aldric');
 lobbyClose();
 Object.assign(g.campaign,{instanceId32537:'ledger-native-continuity',day:4,
  questStatus:{Q016:'Completed',Q017:'Available',Q018:'Completed'},history:[
   {quest:'Q016',event:'WE006',outcome:'Completed',day:2},
   {quest:'Q018',event:'WE006',outcome:'Completed',day:3},
  ]});
 Object.assign(g,{actions:3,partyQuestItems:[]});
 if(part==='search'){
  // Use an actual noncombat Search card rather than bypassing Search.
  const card=g.searchDeck.find(c=>c.id==='SD002');
  if(!card)throw Error('Expected actual SD002 in the Search Deck.');
  g.searchDeck=[card,...g.searchDeck.filter(c=>c!==card)];
  g.tiles['0,0'].searchCount=0;
  const entrances=['L076','L078'].map(id=>g.pool.find(tile=>tile.id===id));
  if(entrances.some(tile=>!tile))throw Error('Expected both printed cellar entrances in the Q017 pool.');
  g.pool=[...entrances,...g.pool.filter(tile=>!entrances.includes(tile))];
 }else{
  // Begin after one real-shaped Cache was destroyed in this prepared save.
  // The final token and all later inputs remain live.
  const card=id=>({...structuredClone(LOCS.find(tile=>tile.id===id)),revealed:true,visited:true,revealResolved:true,enemies:[]});
  const first=card('L078'),last=card('L076');
  first.c2SupplyCache=false;last.c2SupplyCache=true;
  Object.assign(g.tiles,{'-1,0':first,'1,0':last});
  g.hero.x=1;g.hero.y=0;
  g.pool=g.pool.filter(tile=>![first.id,last.id].includes(tile.id));
  Object.assign(g.campaign.genericQuest.flags,{cellarSearched:true,cellarUnlocked:true,cellarEntrance1061:'L078',cacheLocs:['L078','L076']});
  g.campaign.genericQuest.counters.caches=1;
 }
 render();
}
test('Solo Guildhall actual Search opens only the chosen Underground entrance and reveals the first Cache',async({page})=>{
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 page.on('dialog',async dialog=>dialog.type()==='prompt'&&/Underground entrance/.test(dialog.message())?dialog.accept('2'):dialog.dismiss());
 await open(page);
 await page.evaluate(prepare,'search');
 await page.locator('#search').click();
 await page.locator('#resolveSearch').click();
 await expect.poll(()=>page.evaluate(()=>g.campaign.genericQuest.flags.cellarSearched)).toBe(true);
 expect(await page.evaluate(read)).toMatchObject({actions:2,caches:0,items:[]});
 await questAction(page).click();
 await expect.poll(()=>page.evaluate(read)).toMatchObject({actions:1,cellar:'L078',caches:0});
 await page.locator('#explore').click();
 await expect(page.locator('#locName')).toContainText('Smuggler Tunnel');
 await page.locator('#placements').getByRole('button',{name:/^Place E ·/}).first().click();
 await expect.poll(()=>page.evaluate(read)).toMatchObject({cacheLocations:['L078'],items:[]});
 expect(await page.evaluate(()=>g.tiles['1,0'].c2SupplyCache)).toBe(true);
 expect(errors).toEqual([]);
});
test('Solo pays the final Cache, carries the Ledger through reload, escapes and reveals the reduced Black Cathedral',async({page})=>{
 test.setTimeout(55000);
 const errors=[];page.on('pageerror',error=>errors.push(error.message));page.on('dialog',dialog=>dialog.dismiss());
 await open(page);
 await page.evaluate(prepare,'late');
 await questAction(page).click();
 await expect.poll(()=>page.evaluate(read)).toMatchObject({quest:'Q017',status:'Available',actions:2,caches:2,items:['LT163']});
 expect((await page.evaluate(read)).marker).toBeUndefined();
 const file=await page.evaluate(()=>buildSaveFile('Quiet Crown Ledger before Guildhall escape'));
 await open(page);
 await page.evaluate(save=>{applyLoadedSave(save);lobbyClose()},file);
 await expect.poll(()=>page.evaluate(read)).toMatchObject({position:[1,0],items:['LT163'],actions:2});
 await boardTile(page,'0,0').click();
 await expect.poll(()=>page.evaluate(read)).toMatchObject({status:'Completed',actions:1,position:[0,0],items:['LT163'],
  marker:{quest:'Q017',instance:'ledger-native-continuity'}});
 await page.getByRole('button',{name:/Proceed to Downtime/}).click();
 await page.locator('#questTransition').getByRole('button',{name:'Advance to WE007',exact:true}).click();
 await page.locator('#questTransition').getByRole('button',{name:/^Begin Q021/}).click();
 const briefing=page.locator('#questNarrativeBegin3341');
 if(await briefing.isVisible())await briefing.click();
 await expect.poll(()=>page.evaluate(read)).toMatchObject({quest:'Q021',event:'WE007',instance:'ledger-native-continuity',items:['LT163'],focus:3});
 const visit=page.locator('#firstVisitDialog1061[open]');
 await expect(visit).toBeVisible();
 await visit.getByRole('button',{name:'Decline this feature',exact:true}).click();
 await page.evaluate(()=>{
  const slot=g.pool.findIndex(t=>t.id==='L086');if(slot<0)throw Error('Expected authentic Q021 Cathedral in the Exploration pool.');
  g.pool.unshift(...g.pool.splice(slot,1));render();
 });
 await page.locator('#explore').click();
 await expect(page.locator('#locName')).toContainText('Black Cathedral');
 await page.locator('#placements').getByRole('button',{name:/^Place E ·/}).first().click();
 await expect.poll(()=>page.evaluate(read)).toMatchObject({area:['E048','E044'],focus:3,acolyteSkipped:true,focusSkipped:false,items:['LT163']});
 expect(errors).toEqual([]);
});
