'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const crafting=require('../public/downtime-rules-33622.js');
const locations=require('../public/location-quest-rules-33627.js');
const reference=require('../audit/workbook-reference-v10.52.json');

const ore='LT032';
const recipes=reference.sheets['Crafting Recipes'].filter(row=>row['Required Materials'].includes(ore));
const stockedGear=new Map(reference.sheets.Equipment.map(row=>[row['Card ID'],row.Rarity]));
const loot=(id,qty)=>({key:'loot:'+id,kind:'loot',id,qty});
const site=(id,name,extra={})=>({id,name,revealed:true,enemies:[],...extra});
const stonebrook=()=>site('L000','Stonebrook');
const highForge=()=>site('L089','High Forge');
const ironhaven=()=>site('L088','Ironhaven');
const pass=()=>site('L094','Stonegate Pass');
function fixture(id,location){
 const recipe=crafting.recipe(id);
 const campaign={instanceId32537:'copper-craft',masterworksDowntime1061:true,masterworksDowntimeAuthority1061:'copper-craft',
  currentQuest:'Q025',day:4,downtime:true,lastQuestOutcome:{quest:'Q025',day:3,outcome:'Completed'},
  professionMastery3280:{Blacksmithing:4,Artificing:4}};
 const g={campaign,round:4,phase:'End Phase',partyHeroes:['Aldric','Lyra'],hp:8,actions:3,hero:{x:0,y:0},
  lyra:{hp:8,actions:2,x:0,y:0},gold:120,lootDeck:['LT039'],lootDiscard:['LT015'],partyQuestItems:[],
  tiles:{'0,0':location},equipped:{Aldric:{Weapon:'EQ001'}},
  inventory:{Aldric:recipe.materials.map(input=>loot(input.id,input.qty)),Lyra:[loot('LT049',1)]}};
 if(id==='CR138'||id==='CR143')g.lootDeck.push(recipe.resultId);
 const rarity=stockedGear.get(recipe.resultId);
 if(rarity)g.equipmentDecks={[rarity]:[recipe.resultId]};
 assert.equal(crafting.act(g,'Aldric','Craft').error,undefined);
 return g;
}
function refusal(g,id,message){
 const before=structuredClone(g);
 assert.match(crafting.craftState(g,'Aldric',id).error,message);
 assert.match(crafting.craft(g,'Aldric',id).error,message);
 assert.deepEqual(g,before);
}

test('LT032 exact published recipe ingredients, tools, tiers and results match the crafting catalog',()=>{
 assert.deepEqual(recipes.map(row=>row['Recipe ID']),['CR031','CR051','CR138','CR143','CR166','CR173']);
 for(const row of recipes){
  const recipe=crafting.recipe(row['Recipe ID']);
  const ingredients=recipe.materials.map(material=>`${material.id} ${material.name} x${material.qty}`).join('; ');
  assert.deepEqual({ingredients,tool:recipe.tool,tier:recipe.tier,profession:recipe.profession,
   gold:recipe.gold,actions:recipe.actions,result:recipe.result,resultId:recipe.resultId,unlock:recipe.unlock},
   {ingredients:row['Required Materials'],tool:row['Required Tool'],tier:row.Tier,profession:row.Profession,
    gold:row['Gold Cost'],actions:Number.parseInt(row['Craft Time']),result:row.Result,resultId:row['Result ID'],unlock:row['Unlock Requirement']});
 }
});

test('LT032 Master Forge and Workbench depend on the Hero’s actual accessible Location',()=>{
 const crossbow=fixture('CR031',highForge());
 assert.equal(crafting.craftState(crossbow,'Aldric','CR031').goldSpent,85);
 crossbow.tiles['1,0']=stonebrook();
 crossbow.hero.x=1;
 refusal(crossbow,'CR031',/Requires Master Forge/);
 crossbow.hero.x=0;
 crossbow.campaign.facilityChanges={L089:{disabled:['Master Forge']}};
 refusal(crossbow,'CR031',/Requires Master Forge/);
 crossbow.campaign.facilityChanges.L089.disabled=[];
 crossbow.campaign.professionMastery3280.Blacksmithing=3;
 refusal(crossbow,'CR031',/Blacksmithing Tier III/);

 const compass=fixture('CR051',pass());
 refusal(compass,'CR051',/Requires Workbench/);
 compass.campaign.facilityChanges={L094:{added:['Workbench']}};
 assert.equal(crafting.craftState(compass,'Aldric','CR051').goldSpent,35);
 compass.tiles['0,0'].functional=false;
 refusal(compass,'CR051',/Requires Workbench/);
 assert.equal(crafting.craftState(fixture('CR051',ironhaven()),'Aldric','CR051').goldSpent,35);
});

test('LT032 proven Downtime recipes discard exact ingredients and grant one result without combat Actions',()=>{
 const cases=[['CR031',highForge(),85],['CR051',ironhaven(),35],['CR138',stonebrook(),5],['CR143',stonebrook(),12]];
 for(const [id,location,price] of cases){
  const g=fixture(id,location),recipe=crafting.recipe(id),before=structuredClone(g);
  const result=crafting.craft(g,'Aldric',id);
  assert.equal(result.error,undefined,id);
  assert.equal(result.goldSpent,price,id);
  assert.equal(g.gold,120-price,id);
  assert.equal(g.actions,3,id);
  assert.deepEqual(g.lootDiscard,['LT015',...recipe.materials.flatMap(input=>Array(input.qty).fill(input.id))],id);
  const kind=recipe.resultId.startsWith('EQ')?'equipment':'loot';
  assert.deepEqual(g.lootDeck,['LT039'],id);
  if(stockedGear.has(recipe.resultId))assert.deepEqual(g.equipmentDecks[stockedGear.get(recipe.resultId)],[],id);
  assert.deepEqual(g.inventory.Aldric,[{key:kind+':'+recipe.resultId,kind,id:recipe.resultId,qty:1}],id);
  assert.deepEqual(g.inventory.Lyra,before.inventory.Lyra,id);
  assert.deepEqual(g.equipped,before.equipped,id);
  refusal(g,id,/Missing/);
 }
});

test('LT032 Goblin Signal Replica requires the campaign discovery and crafts one Quest Item',()=>{
 const replica=fixture('CR166',ironhaven()),recipe=crafting.recipe('CR166');
 refusal(replica,'CR166',/Discover Goblin signal methods/);
 replica.campaign.goblinSignalMethods1061='true';
 refusal(replica,'CR166',/Discover Goblin signal methods/);
 replica.campaign.goblinSignalMethods1061=true;
 replica.tiles['1,0']=stonebrook();
 replica.hero.x=1;
 refusal(replica,'CR166',/Requires Workbench/);
 replica.hero.x=0;
 const restored=JSON.parse(JSON.stringify(replica));
 const result=crafting.craft(restored,'Aldric','CR166');
 assert.equal(result.error,undefined);
 assert.equal(result.goldSpent,25);
 assert.equal(restored.gold,95);
 assert.equal(restored.actions,3);
 assert.deepEqual(restored.inventory.Aldric,[]);
 assert.deepEqual(restored.lootDiscard,['LT015',...recipe.materials.map(material=>material.id)]);
 assert.deepEqual(restored.partyQuestItems,['CRAFT:CR166:Goblin Signal Replica']);
 assert.equal(restored.campaign.goblinSignalMethods1061,true);
 refusal(restored,'CR166',/Missing Copper Ore/);
});

test('LT032 Merchant Strongbox Repair spends the earned party key and grants one matching Loot',()=>{
 const repair=fixture('CR173',ironhaven());
 repair.inventory.Aldric=repair.inventory.Aldric.filter(item=>item.id!=='LT119');
 repair.campaign.q002={strongboxKeyClaimed:true,strongboxOpened:false};
 refusal(repair,'CR173',/Complete Q002/);
 repair.campaign.questStatus={Q002:'Completed'};
 refusal(repair,'CR173',/Merchant Strongbox Key/);
 assert.equal(locations.restoreQ002StrongboxKey(repair),true);
 assert.equal(locations.restoreQ002StrongboxKey(repair),false);
 refusal(repair,'CR173',/No eligible Merchant or Caravan Loot/);
 const protectedCopy={id:'LT052',qty:1,sealed:true};
 repair.lootDeck=['LT002',protectedCopy,{id:'LT052',qty:2}];
 repair.sealedLootDeck=true;
 refusal(repair,'CR173',/No eligible Merchant or Caravan Loot/);
 delete repair.sealedLootDeck;
 const result=crafting.craft(repair,'Aldric','CR173',{random:()=>0});
 assert.equal(result.error,undefined);
 assert.equal(result.goldSpent,15);
 assert.equal(result.strongboxLootId,'LT052');
 assert.equal(repair.gold,105);
 assert.equal(repair.actions,3);
 assert.deepEqual(repair.lootDiscard,['LT015','LT032','LT038']);
 assert.deepEqual(repair.lootDeck,['LT002',protectedCopy,{id:'LT052',qty:1},'LT119']);
 assert.deepEqual(repair.inventory.Aldric,[loot('LT052',1)]);
 assert.deepEqual(repair.partyQuestItems,[]);
 assert.equal(repair.campaign.q002.strongboxRepaired1061,true);
 assert.equal(locations.restoreQ002StrongboxKey(repair),false);
 refusal(repair,'CR173',/already open/);
});
