'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const crafting=require('../public/downtime-rules-33622.js');
const W=require('../public/enemy-world-v1074.js');
const enemies=require('../public/enemy-catalog-v1074.js');

// Ascendance v11.26 Crafting Recipes rows 18, 24, 28, 42, 55, 95, 97, and 186.
const equipment=[
 {id:'CR017',result:'EQ112',rarity:'Uncommon',tier:'II',tool:'Forge',site:'L000',gold:45,time:4,
  input:[['LT039',2],['LT073',1],['LT078',1]],defeat:'E006'},
 {id:'CR023',result:'EQ017',rarity:'Rare',tier:'III',tool:'Master Forge',site:'L089',gold:90,time:5,
  input:[['LT039',4],['LT078',1],['LT070',1]]},
 {id:'CR027',result:'EQ032',rarity:'Rare',tier:'III',tool:'Master Forge',site:'L089',gold:85,time:5,
  input:[['LT039',3],['LT043',2],['LT078',1]]},
 {id:'CR041',result:'EQ011',rarity:'Epic',tier:'IV',tool:'Master Forge',site:'L089',gold:170,time:7,
  input:[['LT039',5],['LT100',1],['LT078',1]]},
 {id:'CR054',result:'EQ088',rarity:'Rare',tier:'III',tool:'Master Forge',site:'L089',gold:80,time:5,
  input:[['LT039',3],['LT078',1],['LT073',2]],defeat:'E006'},
 {id:'CR094',result:'EQ107',rarity:'Epic',tier:'IV',tool:'Master Workbench',site:'L088',gold:120,time:5,
  input:[['LT051',2],['LT100',1],['LT078',1]]},
 {id:'CR096',result:'EQ117',rarity:'Epic',tier:'IV',tool:'Master Forge',site:'L089',gold:160,time:6,
  input:[['LT039',4],['LT078',1],['LT093',1]],defeat:'E010'}
];
const trophy={id:'CR185',result:'Campaign',tier:'II',tool:'Workbench',site:'L088',gold:10,time:2,
 input:[['LT078',1],['LT043',1]]};
const mastery={II:2,III:4,IV:7};
const siteNames={L000:'Stonebrook',L088:'Ironhaven',L089:'High Forge'};
const fixedTime='2026-12-05T10:00:00.000Z';
const item=(id,qty=1,kind='loot')=>({key:`${kind}:${id}`,kind,id,qty});

function fixture(spec,{craft=true}={}){
 const cleared={quest:'Q025',event:'WE009',day:1,outcome:'Completed'};
 const rank=mastery[spec.tier];
 const g={campaign:{instanceId32537:'crest-craft-fixture',currentQuest:'Q025',activeEvent:'WE009',day:2,downtime:true,
  lastQuestOutcome:cleared,history:[cleared],questStatus:{Q025:'Completed'},
  professionMastery3280:{Artificing:rank,Blacksmithing:rank,Alchemy:rank,Enchanting:rank}},
  round:1,phase:'Hero Phase',partyHeroes:['Aldric','Lyra'],activeHero:'Aldric',
  hero:{x:0,y:0},hp:12,actions:2,lyra:{hp:8,actions:2,x:0,y:0},gold:250,
  tiles:{'0,0':{id:spec.site,name:siteNames[spec.site],revealed:true,visited:true,enemies:[],edges:{}}},
  inventory:{Aldric:spec.input.map(([id,qty])=>item(id,qty)),Lyra:[item('LT029')]},
  equipped:{Aldric:{Weapon:'EQ003',Accessory:[]},Lyra:{Weapon:'EQ037',Accessory:[]}},
  lootDeck:['LT015'],lootDiscard:['LT012'],
  equipmentDecks:{Uncommon:['EQ038'],Rare:['EQ104'],Epic:['EQ085']}};
 if(spec.rarity)g.equipmentDecks[spec.rarity].push(spec.result);
 if(craft)assert.equal(crafting.act(g,'Aldric','Craft').error,undefined);
 return g;
}

function defeat(g,id,extra={}){
 const enemy={...structuredClone(enemies.get(id)),enemyId:id,conditions:[],roomEnemyId3301:`${id}-captain-crest`,...extra};
 const tile=g.tiles['0,0'];
 tile.enemies.push(enemy);
 const result=W.damageEnemy(g,enemy,enemy.hp+10,{attackerId:'Aldric',isAttack:true,weaponAttack:true,melee:true});
 assert.equal(result.defeated,true);
 tile.enemies=tile.enemies.filter(other=>other!==enemy);
}

function exactFailure(g,spec,expected){
 const before=structuredClone(g);
 assert.match(crafting.craftState(g,'Aldric',spec.id).error,expected);
 assert.match(crafting.craft(g,'Aldric',spec.id).error,expected);
 assert.deepEqual(g,before,spec.id);
}

test('LT078 retains all eight printed recipes, exact inputs, tool, tier, time and costs',()=>{
 const found=crafting.listRecipes().filter(row=>row.materials.some(material=>material.id==='LT078')).map(row=>row.id);
 assert.deepEqual(found,[...equipment,trophy].map(row=>row.id));
 for(const spec of [...equipment,trophy]){
  const {materials,id,resultId,tool,tier,actions,gold}=crafting.recipe(spec.id);
  assert.deepEqual([id,resultId,tool,tier,actions,gold],[spec.id,spec.result,spec.tool,spec.tier,spec.time,spec.gold]);
  assert.deepEqual(materials.map(({id,qty})=>[id,qty]),spec.input,spec.id);
 }
});

for(const spec of equipment)test(`LT078 ${spec.id} spends the exact inputs and transfers one stocked ${spec.result}`,()=>{
 const g=fixture(spec),deck=g.equipmentDecks[spec.rarity];
 if(spec.defeat){
  exactFailure(g,spec,/Unlock: Defeat a Goblin/);
  defeat(g,spec.defeat);
 }
 const blocked=structuredClone(g);
 blocked.campaign.facilityChanges={[spec.site]:{disabled:[spec.tool]}};
 exactFailure(blocked,spec,/Requires|functioning/);
 const wrongTier=structuredClone(g);
 wrongTier.campaign.professionMastery3280.Blacksmithing=mastery[spec.tier]-1;
 exactFailure(wrongTier,spec,/Tier/);

 const empty=structuredClone(g);
 empty.equipmentDecks[spec.rarity]=deck.filter(id=>id!==spec.result);
 exactFailure(empty,spec,/one available card/);
 const duplicate=structuredClone(g);
 duplicate.equipmentDecks[spec.rarity].push(spec.result);
 exactFailure(duplicate,spec,/stock is inconsistent/);
 const owned=structuredClone(g);
 owned.inventory.Lyra.push(item(spec.result,1,'equipment'));
 exactFailure(owned,spec,/already has the only printed/);
 const onlyPeerHasCrest=structuredClone(g);
 onlyPeerHasCrest.inventory.Aldric=onlyPeerHasCrest.inventory.Aldric.filter(row=>row.id!=='LT078');
 onlyPeerHasCrest.inventory.Lyra.push(item('LT078'));
 exactFailure(onlyPeerHasCrest,spec,/Missing Captain Crest: 0\/1/);

 const before=structuredClone(g),expectedGold=spec.gold-Number(spec.site==='L089')*5;
 assert.equal(crafting.availableTool(g,'Aldric',spec.tool)?.id,spec.site);
 assert.equal(crafting.craftState(g,'Aldric',spec.id).goldSpent,expectedGold);
 assert.deepEqual(g,before);
 const result=crafting.craft(g,'Aldric',spec.id);
 assert.equal(result.error,undefined);
 assert.equal(result.goldSpent,expectedGold);
 assert.deepEqual(g.inventory.Aldric,[item(spec.result,1,'equipment')]);
 assert.deepEqual(g.equipmentDecks[spec.rarity],deck.filter(id=>id!==spec.result));
 assert.deepEqual(g.lootDiscard,['LT012',...spec.input.flatMap(([id,qty])=>Array(qty).fill(id))]);
 assert.deepEqual(g.lootDeck,before.lootDeck);
 assert.deepEqual(g.inventory.Lyra,before.inventory.Lyra);
 assert.deepEqual(g.equipped,before.equipped);
 assert.equal(g.actions,before.actions);
 assert.equal(g.gold,before.gold-expectedGold);
});

test('CR185 needs an actual Goblin Captain defeat, spends one Crest and Hardwood Plank, and records a campaign Trophy',()=>{
 const g=fixture(trophy);
 exactFailure(g,trophy,/Unlock: Defeat a Goblin Captain/);
 defeat(g,'E007');
 defeat(g,'E006',{summoned1074:true});
 exactFailure(g,trophy,/Unlock: Defeat a Goblin Captain/);
 defeat(g,'E006');
 assert.ok(g.campaign.defeatedEnemyNames.includes('Goblin Captain'));
 assert.equal(crafting.availableTool(g,'Aldric','Workbench')?.id,'L088');
 const noWorkbench=structuredClone(g);
 noWorkbench.tiles['0,0']={...noWorkbench.tiles['0,0'],id:'L000',name:'Stonebrook'};
 exactFailure(noWorkbench,trophy,/Requires Workbench/);
 const closedWorkbench=structuredClone(g);
 closedWorkbench.campaign.facilityChanges={L088:{disabled:['Workbench']}};
 exactFailure(closedWorkbench,trophy,/Requires Workbench/);
 const restored=JSON.parse(JSON.stringify(g)),before=structuredClone(restored);
 const result=crafting.craft(restored,'Aldric','CR185',{now:fixedTime});
 assert.equal(result.error,undefined);
 assert.equal(result.goldSpent,10);
 assert.deepEqual(restored.craftedSpecials,[
  {recipeId:'CR185',resultId:'Campaign',name:'Goblin Captain Trophy',owner:'Aldric',at:fixedTime}
 ]);
 assert.deepEqual(restored.inventory.Aldric,[]);
 assert.deepEqual(restored.lootDiscard,['LT012','LT078','LT043']);
 assert.deepEqual(restored.lootDeck,before.lootDeck);
 assert.deepEqual(restored.equipmentDecks,before.equipmentDecks);
 assert.deepEqual(restored.partyQuestItems,[]);
 assert.equal(restored.gold,240);
 assert.equal(restored.actions,2);
 exactFailure(restored,trophy,/Missing Captain Crest: 0\/1/);
});

test('Legacy Downtime Gather does not mint or consume the finite Captain Crest',()=>{
 for(const profession of ['Blacksmithing','Alchemy','Enchanting','Artificing']){
  const g=fixture(trophy,{craft:false});
  g.campaign.professionMastery3280[profession]=10;
  g.inventory.Aldric=[];
  g.lootDeck=['LT078','LT015'];
  const pool=crafting.gatherPool(g,profession);
  assert.ok(!pool.includes('LT078'),profession);
  if(!pool.length)continue;
  for(const [i,id] of pool.entries()){
   const trial=structuredClone(g),r=crafting.act(trial,'Aldric','Gather',profession,{random:()=>(i+0.5)/pool.length});
   assert.equal(r.error,undefined,profession);
   assert.deepEqual(r.materialIds,[id,id],profession);
   assert.ok(!trial.inventory.Aldric.some(row=>row.id==='LT078'),profession);
   assert.deepEqual(trial.lootDeck,g.lootDeck,profession);
   assert.deepEqual(trial.lootDiscard,g.lootDiscard,profession);
   assert.deepEqual(trial.equipmentDecks,g.equipmentDecks,profession);
  }
 }
});
