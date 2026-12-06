'use strict';
const {test,expect}=require('@playwright/test');
const cases=[
 {ingredient:'LT049',spent:3,name:'Leather Hide',donor:'EQ101',result:'EQ082',rarity:'Common',recipe:'CR043',cost:15,support:'LT052',supportQuantity:1},
 {ingredient:'LT051',spent:3,name:'Fine Leather',donor:'EQ084',result:'EQ083',rarity:'Uncommon',recipe:'CR046',cost:32,support:'LT038',supportQuantity:1},
 {ingredient:'LT052',spent:1,name:'Linen Cloth',donor:'EQ081',result:'EQ082',rarity:'Common',recipe:'CR043',cost:15,support:'LT049',supportQuantity:3},
 {ingredient:'LT052',spent:3,name:'Linen Cloth',donor:'EQ081',result:'EQ095',rarity:'Common',recipe:'CR045',cost:18,support:'LT057',supportQuantity:1,site:'L000',quest:'Q001'}
];
function prepare({ingredient,donor,support,supportQuantity,site='L088',quest='Q025'}){
 init(quest,['Aldric']);
 g.campaign.instanceId32537='native-textile-'+ingredient;
 if(!ascMasterworksDowntimeCapability1061.activateFresh(g))throw Error('Campaign needs fresh Downtime opt-in');
 const place=site==='L000'?g.tiles['0,0']:LOCS.find(row=>row.id===site);
 if(!place)throw Error('Missing authored site '+site);
 g.tiles={'0,0':{...place,revealed:true,revealResolved:true,visited:true,enemies:[]}};
 Object.assign(g.hero,{x:0,y:0});g.actions=2;g.gold=130;
 const completed={quest,event:g.campaign.activeEvent,day:1,outcome:'Completed'};
 Object.assign(g.campaign,{downtime:true,day:2,lastQuestOutcome:completed,history:[completed],
  afterQuestExplore32920:{active:false},afterQuestExploreDismissed32920:{[quest]:true},
  serviceAccess:{[site]:true},professionMastery3280:{Blacksmithing:5}});
 g.campaign.questStatus[quest]='Completed';
 for(const [id,count] of [[ingredient,2],[support,supportQuantity]]){
  for(let i=0;i<count;i++){
   const index=g.lootDeck.indexOf(id);if(index<0)throw Error('Missing physical card '+id);
   g.lootDeck.splice(index,1);
  }
  g.inventory.Aldric.push({key:'loot:'+id,kind:'loot',id,qty:count});
 }
 const donorDeck=Object.values(g.equipmentDecks).find(deck=>deck.includes(donor));
 if(!donorDeck)throw Error('Missing donor '+donor);
 donorDeck.splice(donorDeck.indexOf(donor),1);
 g.inventory.Aldric.push({key:'equipment:'+donor,kind:'equipment',id:donor,qty:1});
 lobbySetMultiplayerControls('local','TEXTILE-SALVAGE','Aldric');lobbyClose();render();
}
function inspect({ingredient,donor,result,rarity,support}){
 const quantity=id=>g.inventory.Aldric.filter(row=>row.id===id).reduce((total,row)=>total+Number(row.qty),0);
 return {ingredient:quantity(ingredient),support:quantity(support),donor:quantity(donor),result:quantity(result),
  supportDiscard:g.lootDiscard.filter(id=>id===support),
  ingredientStock:g.lootDeck.filter(id=>id===ingredient).length,
  resultStock:g.equipmentDecks[rarity].filter(id=>id===result).length,
  discard:g.lootDiscard.filter(id=>id===ingredient),gold:g.gold,actions:g.actions,
  prep:ascMasterworksDowntime1061.state(g).receipts.find(row=>row.hero==='Aldric')};
}
async function click(button){await expect(button).toBeEnabled();await button.evaluate(element=>element.click());}
for(const fixture of cases)test(fixture.name+' salvage and native '+fixture.recipe,async({page},testInfo)=>{
 page.on('dialog',dialog=>dialog.dismiss());
 await page.goto('/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascMasterworksSalvage1061&&window.ascDowntimeRules33622&&window.ascQuestTransition33626?.ready());
 await page.evaluate(prepare,fixture);
 const starting=await page.evaluate(inspect,fixture);
 expect(starting).toMatchObject({ingredient:2,support:fixture.supportQuantity,ingredientStock:1,donor:1,result:0,resultStock:1});
 await click(page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}));
 await click(page.locator('#invTabDowntime'));
 const hero=page.locator('[data-downtime-hero33622="Aldric"]'),options=hero.locator('[data-salvage-control=item]');
 // Multiple Equipment copies can yield the same material. Select the exact
 // authored inventory donor, not a substring of its displayed material yield.
 const candidates=await page.evaluate(id=>ascMasterworksSalvage1061.options(g,'Aldric').filter(row=>row.itemId===id&&row.source==='inventory'),fixture.donor);
 expect(candidates).toHaveLength(1);
 expect(candidates[0]).toMatchObject({itemId:fixture.donor,materialId:fixture.ingredient,source:'inventory',quantity:1});
 await expect(options.locator('option').filter({hasText:candidates[0].itemName}).first()).toBeAttached();
 await options.selectOption({value:candidates[0].itemRef});
 await expect(options).toHaveValue(candidates[0].itemRef);
 await click(hero.getByRole('button',{name:'Salvage item',exact:true}));
 await expect.poll(()=>page.evaluate(inspect,fixture)).toMatchObject({ingredient:3,ingredientStock:0,donor:0,result:0,gold:130,actions:2});
 const salvaged=await page.evaluate(inspect,fixture);
 await click(hero.getByRole('button',{name:'Craft',exact:true}));
 await click(page.locator('#invTabCrafting'));
 await page.locator('#craftSearch').fill(fixture.recipe);
 const recipe=page.locator('#craftingList .craftRecipe').filter({hasText:fixture.recipe+' — '});
 await expect(recipe).toContainText(fixture.cost+' Gold');
 const quote=await page.evaluate(id=>ascDowntimeRules33622.craftState(g,'Aldric',id),fixture.recipe);
 expect(quote.error,await recipe.innerText()).toBeUndefined();
 await click(recipe.getByRole('button',{name:'Craft',exact:true}));
 await expect.poll(()=>page.evaluate(inspect,fixture)).toMatchObject({
  ingredient:3-fixture.spent,support:0,supportDiscard:Array(fixture.supportQuantity).fill(fixture.support),
  ingredientStock:0,donor:0,result:1,resultStock:0,
  gold:130-fixture.cost,actions:2,discard:Array(fixture.spent).fill(fixture.ingredient)
 });
 const crafted=await page.evaluate(inspect,fixture);
 await testInfo.attach('material-before-and-after',{body:JSON.stringify({starting,salvaged,crafted},null,2),contentType:'application/json'});
 const save=await page.evaluate(()=>buildSaveFile('Native material salvage and craft'));
 await page.evaluate(save=>{closeInventory();lobbyClose();applyLoadedSave(save)},save);
 await expect.poll(()=>page.evaluate(inspect,fixture)).toEqual(crafted);
});
