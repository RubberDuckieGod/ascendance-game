'use strict';

const {test,expect}=require('@playwright/test');

function prepare(){
 init('Q030',['Aldric']);
 lobbySetMultiplayerControls('local','MORNINGSTAR-FORGE','Aldric');
 lobbyClose();
 const role='Aldric',sword='EQ024';
 const outcome={event:'WE010',quest:'Q030',day:1,outcome:'Completed'};
 Object.assign(g.campaign,{instanceId32537:'native-morningstar-forge',currentQuest:'Q030',activeEvent:'WE010',day:2,
  downtime:true,lastQuestOutcome:outcome,history:[outcome],professionMastery3280:{Blacksmithing:4},
  afterQuestExplore32920:{active:false},afterQuestExploreDismissed32920:{Q030:true}});
 g.campaign.questStatus.Q030='Completed';
 const land=id=>({...structuredClone(LOCS.find(tile=>tile.id===id)),revealed:true,visited:true,revealResolved:true,enemies:[]});
 g.tiles={'0,0':land('L105'),'1,0':land('L107')};
 g.hero={x:0,y:0};g.actions=3;g.gold=180;g.lootDiscard=[];
 for(const [id,n] of [['LT039',2],['LT070',1],['LT068',1]]){
  for(let i=0;i<n;i++){
   const stock=g.lootDeck.indexOf(id);
   if(stock<0)throw Error('The Sacred Forge input is not stocked: '+id);
   g.lootDeck.splice(stock,1);
  }
  addInventoryItem(role,id,'loot',n);
 }
 if(!g.equipmentDecks.Rare.includes(sword)){
  if(!removeInventoryEntry(role,'equipment:'+sword))throw Error('Expected the single carried or stocked Morningstar.');
  g.equipmentDecks.Rare.push(sword);
 }
 g.adventureStarted32723=true;
 render();
}

function view(){
 return {gold:g.gold,actions:g.actions,discard:g.lootDiscard,copy:g.inventory.Aldric.filter(item=>item.id==='EQ024').reduce((count,item)=>count+item.qty,0),
  stock:g.equipmentDecks.Rare.filter(id=>id==='EQ024').length};
}

test('CR025 pays the Sacred Forge and restores the stocked Blessed Morningstar after reopen',async({page})=>{
 test.setTimeout(30000);
 await page.goto('/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascDowntimeRules33622);
 await page.evaluate(prepare);
 expect(await page.evaluate(()=>campaignDowntimeActive())).toBe(true);
 await page.evaluate(()=>openDowntimeInventory());
 await page.locator('#invTabDowntime').click();
 await page.locator('[data-downtime-hero33622="Aldric"]').getByRole('button',{name:'Craft',exact:true}).click();
 await page.locator('#invTabCrafting').click();
 await page.locator('#craftSearch').fill('CR025');
 const recipe=page.locator('#craftingList .craftRecipe').filter({hasText:'CR025 — Blessed Morningstar'});
 await expect(recipe).toContainText('Sacred Forge');
 await expect(recipe).toContainText('Blessed Silver x1');
 const before={gold:180,actions:3,discard:[],copy:0,stock:1};
 expect(await page.evaluate(view)).toEqual(before);
 await recipe.getByRole('button',{name:'Craft',exact:true}).click();
 const paid={gold:85,actions:3,discard:['LT039','LT039','LT070','LT068'],copy:1,stock:0};
 await expect.poll(()=>page.evaluate(view)).toEqual(paid);
 const save=await page.evaluate(()=>buildSaveFile('Blessed Morningstar from Sacred Forge'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascDowntimeRules33622);
 await page.evaluate(file=>{applyLoadedSave(file);lobbyClose();},save);
 await expect.poll(()=>page.evaluate(view)).toEqual(paid);
});
