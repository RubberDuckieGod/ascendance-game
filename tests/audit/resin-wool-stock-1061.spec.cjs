'use strict';
const {test,expect}=require('@playwright/test');

const cases=[
 {id:'LT048',name:'Resin Clump',location:'L003',locationName:'Woodland Clearing',support:'LT059',supportName:'Sun Blossom',
  recipe:'CR066',result:'LT006',resultName:'Burn Salve',tool:'Alchemy Kit',gold:5},
 {id:'LT053',name:'Wool Cloth',location:'L000',locationName:'Stonebrook',support:'LT107',supportName:'Exotic Spices',
  recipe:'CR072',result:'LT012',resultName:"Traveler's Rations",tool:'Camp Kit',gold:3},
];

function prepareSearch({id,location}){
 init('Q003',['Aldric']);
 g.campaign.instanceId32537='stocked-resin-wool-'+id;
 if(!ascMasterworksDowntimeCapability1061.activateFresh(g))throw Error('Could not activate the fresh Masterworks campaign.');
 lobbySetMultiplayerControls('local','RESIN-WOOL-STOCK','Aldric');lobbyClose();
 window.resinWoolStonebrook=structuredClone(g.tiles['0,0']);
 const source=location==='L000'?g.tiles['0,0']:g.pool.find(tile=>tile.id===location);
 const cache=g.searchDeck.find(card=>card.id==='SD001');
 const fresh=Object.fromEntries(['LT048','LT053'].map(id=>[id,g.lootDeck.filter(entry=>entry===id).length]));
 if(fresh.LT048!==2||fresh.LT053!==2||!source||!cache||!valid(cache,source)||source.searchLimit!==1)
  throw Error('Expected the printed two-copy Loot supply and a valid one-Search Location.');
 g.tiles={'0,0':{...source,revealed:true,revealResolved:true,visited:true,enemies:[],searchCount:0}};
 g.pool=g.pool.filter(tile=>tile!==source);
 g.hero={x:0,y:0};g.actions=3;g.gold=100;
 g.searchDeck=[cache];
 // Order untouched physical stock so a low draw witnesses the selected source deterministically.
 g.lootDeck=[...g.lootDeck.filter(entry=>entry===id),...g.lootDeck.filter(entry=>entry!==id)];
 render();
 return fresh;
}

function prepareDowntime({support}){
 const save=buildSaveFile('Earned stocked material'),game=save.state.game,c=game.campaign;
 if(!ascMasterworksDowntimeCapability1061.enabled(game))throw Error('The fresh fixture must support the ordinary Craft activity.');
 const finished={quest:'Q003',day:1,outcome:'Completed'};
 Object.assign(c,{downtime:true,day:2,lastQuestOutcome:finished,history:[finished],
  serviceAccess:{L000:true},afterQuestExplore32920:{active:false},afterQuestExploreDismissed32920:{Q003:true}});
 c.questStatus.Q003='Completed';
 c.q003.resolved=true;
 const town=structuredClone(window.resinWoolStonebrook);
 Object.assign(town,{revealed:true,revealResolved:true,visited:true,enemies:[]});
 game.tiles={'0,0':town};game.hero={x:0,y:0};
 const index=game.lootDeck.indexOf(support);
 if(index<0)throw Error(`Missing a physically stocked supporting material ${support}.`);
 game.lootDeck.splice(index,1);
 game.inventory.Aldric.push({key:`loot:${support}`,kind:'loot',id:support,qty:1});
 return save;
}

function view(row){
 const quantity=(rows,id)=>rows.reduce((sum,entry)=>sum+(entry===id?1:entry.id===id?Number(entry.qty??1):0),0);
 const items=[row.id,row.support,row.result];
 return {actions:g.actions,used:g.tiles['0,0'].searchCount||0,location:g.tiles['0,0'].id,gold:g.gold,
  stock:Object.fromEntries(items.map(id=>[id,quantity(g.lootDeck,id)])),
  held:Object.fromEntries(items.map(id=>[id,quantity(g.inventory.Aldric,id)])),
  discard:g.lootDiscard.filter(id=>items.includes(id)),
 };
}

async function restore(page,save){
 await page.evaluate(save=>{closeInventory();applyLoadedSave(save);lobbyClose()},save);
}
async function recipeCard(page,row){
 await page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}).click();
 await page.locator('#invTabDowntime').click();
 const activity=page.locator('[data-downtime-hero33622="Aldric"]');
 await activity.getByRole('button',{name:'Craft',exact:true}).click();
 await expect(activity).toContainText('Chosen: Craft');
 await page.locator('#invTabCrafting').click();
 await page.locator('#craftSearch').fill(row.recipe);
 return page.locator('#craftingList .craftRecipe').filter({hasText:row.recipe});
}

for(const row of cases)test(`${row.id} paid ${row.locationName} Hidden Cache funds ${row.recipe} from ordinary Loot stock`,async({page},info)=>{
 test.setTimeout(65000);
 page.on('dialog',dialog=>dialog.dismiss());
 await page.goto('/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascDowntime33622);
 const fresh=await page.evaluate(prepareSearch,row);
 const beforeSearch=await page.evaluate(view,row);
 expect(beforeSearch).toMatchObject({actions:3,location:row.location,used:0,stock:{[row.id]:2},held:{[row.id]:0}});
 await page.evaluate(()=>{window.originalResinWoolRandom=Math.random;Math.random=()=>0});
 try{
  await page.locator('#search').click();
  await page.waitForFunction(()=>pSearch?.card?.id==='SD001');
  await page.locator('#resolveSearch').click();
  await page.waitForFunction(()=>!pSearch);
 }finally{await page.evaluate(()=>{Math.random=window.originalResinWoolRandom;delete window.originalResinWoolRandom})}
 const earned=await page.evaluate(view,row);
 expect(earned).toEqual({...beforeSearch,actions:2,used:1,stock:{...beforeSearch.stock,[row.id]:1},
  held:{...beforeSearch.held,[row.id]:1}});
 const funded=await page.evaluate(prepareDowntime,row);
 const empty=structuredClone(funded),game=empty.state.game;
 game.lootDiscard.push(...game.lootDeck.filter(id=>id===row.result));
 game.lootDeck=game.lootDeck.filter(id=>id!==row.result);
 await restore(page,empty);
 const emptyRecipe=await recipeCard(page,row);
 await expect(emptyRecipe.getByRole('button',{name:'Craft',exact:true})).toBeDisabled();
 expect(await page.evaluate(view,row)).toMatchObject({gold:100,held:{[row.id]:1,[row.support]:1,[row.result]:0},stock:{[row.result]:0}});
 await restore(page,funded);
 const card=await recipeCard(page,row);
 await expect(card).toContainText(`${row.gold} Gold · Tool: ${row.tool}`);
 await expect(card).toContainText(`${row.name} x1`);
 await expect(card).toContainText(`${row.supportName} x1`);
 const beforeCraft=await page.evaluate(view,row);
 expect(beforeCraft.stock[row.result]).toBeGreaterThan(0);
 await card.getByRole('button',{name:'Craft',exact:true}).click();
 const after={...beforeCraft,gold:beforeCraft.gold-row.gold,stock:{...beforeCraft.stock,[row.result]:beforeCraft.stock[row.result]-1},
  held:{[row.id]:0,[row.support]:0,[row.result]:1},discard:[...beforeCraft.discard,row.support,row.id]};
 await expect.poll(()=>page.evaluate(view,row)).toEqual(after);
 const save=await page.evaluate(()=>buildSaveFile('Crafted stocked consumable'));
 await restore(page,save);
 await expect.poll(()=>page.evaluate(view,row)).toEqual(after);
 await info.attach('source-and-craft-proof',{body:JSON.stringify({row,fresh,beforeSearch,earned,beforeCraft,after}),contentType:'application/json'});
});
