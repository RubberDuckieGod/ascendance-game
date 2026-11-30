'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {recipes}=require('../public/masterworks-catalog-1061.js');
const {quote}=require('../public/masterworks-crafting-1061.js');

const loot=(id,qty=1,flags={})=>({id,kind:'loot',key:`loot:${id}`,qty,...flags});

function fixture(id='XR001'){
 const recipe=recipes.find(row=>row.id===id);
 const site=recipe.blueprint?.hub??'L125';
 const g={
  partyHeroes:['Aldric','Lyra'],hero:{x:0,y:0},hp:12,actions:0,lyra:{x:0,y:0,hp:8,actions:0},
  gold:recipe.gold,tiles:{'0,0':{id:site,facilities:[recipe.tool],enemies:[]}},
  campaign:{instanceId32537:'masterworks-quote',currentQuest:'Q001',downtime:true,
   knownBlueprints:recipe.blueprint?[recipe.blueprint.id]:[],professionMastery3280:{[recipe.profession]:10}},
  partyQuestItems:[],inventory:{Aldric:recipe.materials.map(m=>loot(m.id,m.quantity)),Lyra:recipe.retained.map(id=>loot(id))},
 };
 return {g,recipe};
}

function stash(g,...items){
 g.campaign.partyStash1061={campaignId:g.campaign.instanceId32537,
  items:items.map((item,index)=>({id:`recovered-${index}`,item})),receipts:{},heroInstances:{},replacements:{}};
}

test('all 19 authored Masterworks quotes preserve exact prices, inputs, and party Mastery without spending',()=>{
 assert.equal(recipes.length,19);
 for(const recipe of recipes){
  const {g}=fixture(recipe.id),before=structuredClone(g);
  const result=quote(g,'Aldric',recipe.id);
  assert.equal(result.error,undefined,`${recipe.id}: ${result.error}`);
  assert.equal(result.resultId,recipe.id);
  assert.equal(result.resultQuantity,1);
  assert.equal(result.goldCost,recipe.gold);
  assert.equal(result.craftTime,recipe.craftActions);
  assert.equal(result.actionCost,0);
  assert.equal(result.tier,recipe.tier);
  assert.equal(result.tool,recipe.tool);
  assert.deepEqual(result.materials.map(({id,quantity})=>({id,quantity})),recipe.materials);
  assert.deepEqual(result.retained,recipe.retained);
  assert.deepEqual(g,before,recipe.id);
 }
});

test('craft quotes require a living party Hero, Downtime, authorized exact tools, the blueprint, and printed tier',()=>{
 assert.match(quote(null,'Lyra','XR001').error,/Downtime/);
 const {g}=fixture();
 assert.match(quote(g,'Cassian','XR001').error,/surviving Hero/);
 g.campaign.heroFates={Aldric:{status:'Downed'}};
 assert.match(quote(g,'Aldric','XR001').error,/surviving Hero/);
 delete g.campaign.heroFates;
 g.campaign.downtime=false;
 assert.match(quote(g,'Aldric','XR001').error,/Downtime/);
 g.campaign.downtime=true;
 assert.match(quote(g,'Aldric','CR001').error,/authored/);
 g.campaign.professionMastery3280.Blacksmithing=9;
 assert.match(quote(g,'Aldric','XR001').error,/Tier V/);
 g.campaign.professionMastery3280.Blacksmithing=10;
 g.campaign.knownBlueprints=[];
 assert.match(quote(g,'Aldric','XR001').error,/blueprint/);
 g.campaign.knownBlueprints=['BP-XR001'];
 g.tiles['0,0'].facilities=['Forge','Master Forge'];
 assert.match(quote(g,'Aldric','XR001').error,/Legendary Forge/);
 g.campaign.facilityChanges={L088:{added:['Legendary Forge']}};
 assert.equal(quote(g,'Aldric','XR001').goldCost,300);
 g.campaign.facilityChanges.L088.disabled=['Legendary Forge'];
 assert.match(quote(g,'Aldric','XR001').error,/Legendary Forge/);
 g.campaign.facilityChanges.L088.disabled=[];
 g.tiles['0,0'].damaged=true;
 assert.match(quote(g,'Aldric','XR001').error,/Legendary Forge/);
 const provider=(game,hero,tool)=>game===g&&hero==='Aldric'&&tool.tool==='Legendary Forge';
 assert.equal(quote(g,'Aldric','XR001',{canCraftAt:provider}).goldCost,300);
 g.campaign.craftingPermitted=false;
 assert.match(quote(g,'Aldric','XR001',{canCraftAt:provider}).error,/Legendary Forge/);
});

test('foundational Vampiric Rune requires Tier III but starts known at that threshold',()=>{
 const {g}=fixture('XR013');
 assert.deepEqual(g.campaign.knownBlueprints,[]);
 g.campaign.professionMastery3280.Enchanting=3;
 assert.match(quote(g,'Aldric','XR013').error,/Tier III/);
 g.campaign.professionMastery3280.Enchanting=4;
 assert.equal(quote(g,'Aldric','XR013').goldCost,90);
});

test('use exact actor and Stash copies, retain the Forge Ember, and never count protected or stocked material',()=>{
 const {g}=fixture();
 g.inventory.Aldric[2].qty=1;
 g.inventory.Aldric.push(loot('LT040',1,{bound:true}));
 g.inventory.Lyra.push(loot('LT040'));
 g.lootDeck=['LT040'];
 assert.match(quote(g,'Aldric','XR001').error,/Obsidian Chunk: 1\/2/);
 stash(g,loot('LT040',1,{questControlled:true}));
 assert.match(quote(g,'Aldric','XR001').error,/Obsidian Chunk: 1\/2/);
 stash(g,loot('LT040'));
 const before=structuredClone(g);
 const result=quote(g,'Aldric','XR001');
 assert.deepEqual(result.retained,['LT155']);
 assert.equal(result.materials.some(row=>row.id==='LT155'),false);
 assert.deepEqual(result.materials.find(row=>row.id==='LT040').copies,[
  {source:'inventory',index:2,quantity:1},{source:'stash',entryId:'recovered-0',quantity:1},
 ]);
 assert.deepEqual(g,before);
 g.inventory.Lyra=[];
 assert.match(quote(g,'Aldric','XR001').error,/must possess LT155/);
 g.partyQuestItems=['LT155','LT093'];
 assert.match(quote(g,'Aldric','XR001').error,/LT093.*protected/);
 g.partyQuestItems=['LT155'];
 g.gold=299;
 g.campaign.researchPrep3252={Aldric:{Blacksmithing:99}};
 assert.match(quote(g,'Aldric','XR001').error,/300 Gold/);
});

test('party copy limits cover equipped, stored, and stashed results without imposing a party limit on enhancements',()=>{
 const {g}=fixture();
 g.equipped={Lyra:{Weapon:'XR001'}};
 assert.match(quote(g,'Aldric','XR001').error,/already has the allowed copy/);
 delete g.equipped;
 stash(g,{id:'XR001',kind:'equipment',key:'equipment:XR001',qty:1});
 assert.match(quote(g,'Aldric','XR001').error,/already has the allowed copy/);

 const consumable=fixture('XR004').g;
 consumable.inventory.Lyra.push(loot('XR004'));
 assert.match(quote(consumable,'Aldric','XR004').error,/already has the allowed copy/);

 const enhancement=fixture('XR013').g;
 enhancement.inventory.Lyra.push(loot('XR013'));
 assert.equal(quote(enhancement,'Aldric','XR013').copyLimit,null);
});

test('the existing retained Crystal can replace one eligible missing material and cannot replace trade goods or protected inputs',()=>{
 const {g}=fixture();
 g.inventory.Aldric=g.inventory.Aldric.filter(item=>item.id!=='LT037');
 g.inventory.Aldric.push(loot('LT159'));
 assert.match(quote(g,'Aldric','XR001').error,/Mythril Ore: 0\/1/);
 const before=structuredClone(g);
 const allowed=quote(g,'Aldric','XR001',{useCrystal:true});
 assert.deepEqual(allowed.substitution,{id:'LT037',quantity:1,crystalId:'LT159'});
 assert.equal(allowed.materials.find(material=>material.id==='LT037').quantity,0);
 assert.deepEqual(g,before);
 g.inventory.Aldric=g.inventory.Aldric.filter(item=>item.id!=='LT093');
 assert.match(quote(g,'Aldric','XR001',{useCrystal:true}).error,/Signet: 0\/1/);
 g.partyQuestItems.push('LT037');
 assert.match(quote(g,'Aldric','XR001',{useCrystal:true}).error,/LT037.*protected/);

 const other=fixture('XR008').g;
 other.inventory.Aldric=other.inventory.Aldric.filter(item=>item.id!=='LT098');
 other.inventory.Aldric.push(loot('LT159'));
 assert.match(quote(other,'Aldric','XR008',{useCrystal:true}).error,/Gold Ingot: 0\/1/);
});
