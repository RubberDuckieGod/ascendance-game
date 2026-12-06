'use strict';

const {test,expect}=require('@playwright/test');

function balances(){
 return {gold:g.gold,actions:g.actions,inventory:g.inventory.Aldric,
  stock:g.equipmentDecks.Common.filter(id=>id==='EQ003').length};
}

test('An ordinary Iron Longsword craft needs Downtime even at the Stonebrook Forge',async({page})=>{
 await page.goto('/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascDowntime33622&&window.ascDowntimeRules33622);
 await page.evaluate(()=>{
  init('Q001',['Aldric']);
  const town=g.tiles['0,0'];
  if(town?.id!=='L000')throw Error('Expected Q001 to start in Stonebrook.');
  town.enemies=[];
  g.gold=100;
  for(const [id,qty] of [['LT031',3],['LT034',1]]){
   for(let copy=0;copy<qty;copy++){
    const index=g.lootDeck.indexOf(id);
    if(index<0)throw Error('Expected the printed material stock.');
    g.lootDeck.splice(index,1);
   }
   addInventoryItem('Aldric',id,'loot',qty);
  }
  lobbyClose();
  render();
 });
 const prior=await page.evaluate(balances);
 expect(prior.stock).toBeGreaterThan(0);
 await page.locator('#inventoryBtn').click();
 await page.locator('#invTabCrafting').click();
 await page.locator('#craftSearch').fill('CR002');
 const recipe=page.locator('#craftingList .craftRecipe').filter({hasText:'CR002 — Iron Longsword'});
 await expect(recipe).toContainText('Craft during Campaign Downtime.');
 await expect(recipe.getByRole('button',{name:'Craft',exact:true})).toBeDisabled();
 expect(await page.evaluate(balances)).toEqual(prior);
});
