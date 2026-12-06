'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const crafting=require('../public/downtime-rules-33622.js');
const firstVisit=require('../public/first-visit-rules-v1061.js');
const preparation=require('../public/masterworks-downtime-rules-1061.js');
const workbook=require('../audit/workbook-reference-v10.52.json');

const ore='LT031';
const recipes=workbook.sheets['Crafting Recipes'].filter(row=>row['Required Materials'].includes(ore));
const stockedGear=new Map(workbook.sheets.Equipment.map(row=>[row['Card ID'],row.Rarity]));
const loot=(id,qty)=>({key:'loot:'+id,kind:'loot',id,qty});
const quantity=(g,hero,id)=>g.inventory[hero].filter(row=>row.id===id).reduce((sum,row)=>sum+row.qty,0);
function materials(row){
 return row['Required Materials'].split('; ').map(input=>{
  const match=/^(LT\d+) (.+) x(\d+)$/.exec(input);
  assert.ok(match,input);
  return {id:match[1],name:match[2],qty:Number(match[3])};
 });
}
function fixture(row=recipes[0]){
 const equipmentDecks={Common:['EQ111']},result=row['Result ID'],rarity=stockedGear.get(result);
 if(rarity){
  const deck=equipmentDecks[rarity]??=[];
  if(!deck.includes(result))deck.push(result);
 }
 const campaign={instanceId32537:'ore-forge',masterworksDowntime1061:true,masterworksDowntimeAuthority1061:'ore-forge',
  currentQuest:'Q003',day:4,downtime:true,lastQuestOutcome:{quest:'Q003',day:3,outcome:'Completed'}};
 const g={campaign,round:4,phase:'End Phase',partyHeroes:['Aldric','Lyra'],hp:8,actions:3,hero:{x:0,y:0},
  lyra:{hp:8,actions:2,x:0,y:0},gold:100,lootDeck:['LT039'],lootDiscard:['LT015'],
  equipmentDecks,
  tiles:{'0,0':{id:'L000',name:'Stonebrook',revealed:true,enemies:[]}},equipped:{Aldric:{Weapon:'EQ001'}},
  inventory:{Aldric:[loot('LT159',1),...materials(row).flatMap(input=>input.id===ore?
   [loot(ore,input.qty),loot(ore,1)]:[loot(input.id,input.qty+1)])],Lyra:[loot(ore,2)]}};
 if(row['Recipe ID']==='CR138')g.lootDeck.push(row['Result ID']);
 assert.equal(crafting.act(g,'Aldric','Craft').error,undefined);
 return g;
}

test('LT031 all nine Forge recipes spend the printed inputs and Gold without spending combat Actions',()=>{
 assert.deepEqual(recipes.map(row=>row['Recipe ID']),['CR001','CR002','CR003','CR004','CR005','CR006','CR008','CR009','CR138']);
 for(const row of recipes){
  const id=row['Recipe ID'],resultId=row['Result ID'],inputs=materials(row),g=fixture(row),metadata=crafting.recipe(id);
  assert.equal(metadata.tool,row['Required Tool'],id);
  assert.equal(metadata.tier,row.Tier,id);
  assert.equal(metadata.profession,row.Profession,id);
  assert.equal(metadata.actions,Number.parseInt(row['Craft Time']),id);
  assert.deepEqual(metadata.materials,inputs,id);
  const before=structuredClone(g),quote=crafting.craftState(g,'Aldric',id);
  assert.equal(quote.error,undefined,id);
  assert.equal(quote.goldSpent,row['Gold Cost'],id);
  assert.deepEqual(g,before,id);
  assert.equal(crafting.craft(g,'Aldric',id).resultName,row.Result,id);
  for(const input of inputs)assert.equal(quantity(g,'Aldric',input.id),1,id);
  assert.equal(quantity(g,'Aldric',resultId),1,id);
  assert.equal(g.inventory.Aldric.find(v=>v.id===resultId).kind,resultId.startsWith('EQ')?'equipment':'loot',id);
  assert.deepEqual(g.lootDiscard,['LT015',...inputs.flatMap(input=>Array(input.qty).fill(input.id))],id);
  assert.deepEqual(g.lootDeck,id==='CR138'?['LT039']:before.lootDeck,id);
  const expectedDecks=before.equipmentDecks,rarity=stockedGear.get(resultId);
  if(rarity)expectedDecks[rarity]=expectedDecks[rarity].filter(card=>card!==resultId);
  assert.deepEqual(g.equipmentDecks,expectedDecks,id);
  assert.deepEqual(g.equipped,before.equipped,id);
  assert.deepEqual(g.inventory.Lyra,before.inventory.Lyra,id);
  assert.equal(quantity(g,'Aldric','LT159'),1,id);
  assert.equal(g.gold,100-row['Gold Cost'],id);
  assert.equal(g.actions,before.actions,id);
  assert.equal(g.lyra.actions,before.lyra.actions,id);
  assert.deepEqual(g.campaign.professionCraftedThisDowntime3280,{Blacksmithing:true},id);
  assert.equal(g.campaign.professionMastery3280,undefined,id);
 }
});

test('LT031 uses all three physically gathered cards for the unchanged Longsword and Shield recipes',()=>{
 for(const id of ['CR002','CR008']){
  const row=recipes.find(recipe=>recipe['Recipe ID']===id),g=fixture(row);
  const supporting=materials(row).find(input=>input.id!==ore);
  g.inventory.Aldric=[loot(supporting.id,1)];
  g.inventory.Lyra=[];
  g.lootDeck=[ore,ore,ore,'LT015'];
  g.tiles['1,0']={id:'L018',name:'Abandoned Mine',revealed:true,visited:true,enemies:[]};
  g.hero.x=1;
  const gather=(game,sourceId,quantity)=>preparation.gather(game,'Aldric',{token:preparation.token(game),sourceId,materialId:ore,quantity});
  assert.equal(gather(g,'GS03',2).quantity,2);
  assert.deepEqual(g.lootDeck,[ore,'LT015']);
  g.hero.x=0;
  const atCeiling=structuredClone(g);
  assert.equal(crafting.craft(g,'Aldric',id).error,'Missing Iron Ore: 2/3.');
  assert.deepEqual(g,atCeiling);

  const resumed=JSON.parse(JSON.stringify(g));
  resumed.campaign.day++;
  resumed.campaign.lastQuestOutcome={quest:'Q003',day:4,outcome:'Completed'};
  resumed.hero.x=1;
  assert.equal(gather(resumed,'GS03',1).quantity,1);
  assert.deepEqual(resumed.lootDeck,['LT015']);
  resumed.hero.x=0;
  assert.equal(crafting.act(resumed,'Aldric','Craft').error,undefined);
  const result=crafting.craft(resumed,'Aldric',id);
  assert.equal(result.resultName,row.Result);
  assert.deepEqual(resumed.inventory.Aldric,[{key:`equipment:${row['Result ID']}`,kind:'equipment',id:row['Result ID'],qty:1}]);
  assert.deepEqual(resumed.lootDiscard,['LT015',ore,ore,ore,supporting.id]);
  assert.equal(resumed.gold,85);
  assert.equal(resumed.actions,3);
 }
});

test('LT031 migrates an older two-copy save only once, and cleared Chainworks Gathering transfers the third stock',()=>{
 const g=fixture();
 g.campaign.arcaneResinStock1061=2;
 g.inventory.Aldric=[loot(ore,1)];
 g.inventory.Lyra=[];
 g.lootDeck=['LT015'];
 g.lootDiscard=[ore];
 Object.assign(g.campaign,{refinedIronStock1061:4,steelIngotStock1061:6,obsidianStock1061:3,hardwoodStock1061:3,
  leatherHideStock1061:3,fineLeatherStock1061:3,linenClothStock1061:3,dwarvenSteelStock1061:3,fineSilkStock1061:3,goblinBannerScrapStock1061:3,goblinToothStock1061:3,
  ancientBarkStock1061:2,aetherBloomStock1061:2,wargHideStock1061:2,manaCrystalStock1061:2,spiritEssenceStock1061:2,blessedSilverStock1061:3,thickBeastHideStock1061:2,venomSacStock1061:2,wargFangStock1061:2,owlbearFeatherStock1061:3,moonstoneStock1061:2,dragonScaleFragmentStock1061:2,mythrilOreStock1061:2,currentQuest:'Q055',
  lastQuestOutcome:{quest:'Q055',day:3,outcome:'Completed'},questStatus:{Q055:'Completed'}});
 g.tiles['1,0']={id:'L189',name:'Leviathan Chainworks',revealed:true,visited:true,enemies:[]};
 g.hero.x=1;
 crafting.migrateExpandedMaterialStock(g);
 assert.equal(g.campaign.ironOreStock1061,3);
 assert.deepEqual(g.lootDeck,['LT015',ore]);
 assert.deepEqual(g.inventory.Aldric,[loot(ore,1)]);
 assert.deepEqual(g.lootDiscard,[ore]);
 const choice={token:preparation.token(g),sourceId:'GS10',materialId:ore,quantity:1};
 assert.equal(preparation.gather(g,'Aldric',choice).quantity,1);
 assert.deepEqual(g.inventory.Aldric,[loot(ore,2)]);
 assert.deepEqual(g.lootDeck,['LT015']);
 const resumed=JSON.parse(JSON.stringify(g)),before=structuredClone(resumed);
 crafting.migrateExpandedMaterialStock(resumed);
 assert.deepEqual(resumed,before);
 const fixed=structuredClone(before);delete fixed.campaign.ironOreStock1061;fixed.fixedLootDeck=true;
 crafting.migrateExpandedMaterialStock(fixed);
 assert.equal(fixed.campaign.ironOreStock1061,undefined);
 assert.deepEqual(fixed.lootDeck,['LT015']);
});

test('LT031 refuses unavailable Forge, materials or Gold without spending',()=>{
 const blocked=[
  g=>{g.tiles['0,0']={id:'L094',name:'Stonegate Pass',revealed:true,enemies:[]}},
  g=>{g.campaign.facilityChanges={L000:{disabled:['Forge']}}},
  g=>{g.inventory.Aldric=g.inventory.Aldric.filter(row=>row.id!==ore)},
  g=>{g.gold=9},
 ];
 for(const restrict of blocked){
  const g=fixture();restrict(g);
  const before=structuredClone(g);
  assert.ok(crafting.craftState(g,'Aldric','CR001').error);
  assert.ok(crafting.craft(g,'Aldric','CR001').error);
  assert.deepEqual(g,before);
 }
 const restored=fixture();
 restored.tiles['0,0']={id:'L094',name:'Stonegate Pass',revealed:true,enemies:[]};
 restored.campaign.facilityChanges={L094:{added:['Forge']}};
 assert.equal(crafting.craft(restored,'Aldric','CR001').error,undefined);
});

test('LT031 High Forge honors its recipe discount and separate First Smelt exchange',()=>{
 const g=fixture(recipes.at(-1));
 g.tiles['0,0']={id:'L089',name:'High Forge',revealed:true,enemies:[],merchantStock:{loot:['LT038']}};
 g.campaign.currentQuest='Q025';
 assert.equal(crafting.craftState(g,'Aldric','CR138').goldSpent,0);
 g.tiles['0,0'].damaged=true;
 assert.ok(crafting.craftState(g,'Aldric','CR138').error);
 delete g.tiles['0,0'].damaged;
 g.inventory.Aldric=[loot(ore,1),loot('LT034',1)];
 g.campaign.facilityChanges={L089:{disabled:['Forge','Master Forge']}};
 assert.deepEqual(firstVisit.serviceChoices(g,{id:'L089',key:'0,0',hero:'Aldric'},'Aldric'),[]);
 delete g.campaign.facilityChanges;
 const choose=(action,extra)=>firstVisit.execute(g,'Aldric',{feature:'L089',action,...extra},{turnHero:'Aldric',requireActive:true});
 assert.equal(firstVisit.entry(g,'0,0','Aldric'),true);
 const pending=choose('choose',{option:0,target:'Aldric'}).pending;
 assert.deepEqual(pending.options,['Exchange Iron Ore and Coal for Refined Iron']);
 assert.equal(choose('pick',{indices:[0]}).resolved,true);
 assert.deepEqual(g.inventory.Aldric,[loot('LT038',1)]);
 assert.deepEqual(g.tiles['0,0'].merchantStock.loot,[ore,'LT034']);
 assert.deepEqual(g.lootDiscard,['LT015']);
 assert.equal(g.gold,100);
 assert.equal(firstVisit.campaignUsed(g,'L089'),true);
 assert.ok(choose('choose',{option:0,target:'Aldric'}).error);
});
