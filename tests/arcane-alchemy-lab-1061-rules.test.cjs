'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const downtime=require('../public/downtime-rules-33622.js');
const masterworks=require('../public/masterworks-crafting-1061.js');
const catalog=require('../public/masterworks-catalog-1061.js');

const lab='Arcane Alchemy Lab';
const loot=(id,qty)=>({id,qty,kind:'loot',key:'loot:'+id});
const allowCraft=g=>assert.equal(downtime.act(g,'Aldric','Craft').error,undefined);
const phoenixMaterials=[loot('LT059',2),loot('LT068',2),loot('LT067',1),loot('LT103',1)];

function atEldergrove(materials=phoenixMaterials){
 return {
  partyHeroes:['Aldric','Lyra'],hero:{x:1,y:0},hp:12,actions:2,lyra:{x:0,y:0,hp:8},gold:350,round:2,
  campaign:{currentQuest:'Q037',day:2,downtime:true,professionMastery3280:{Alchemy:7},
   knownBlueprints:['BP-XR004','BP-XR005','BP-XR006']},
  tiles:{'0,0':{id:'L126',name:'Great Bough',revealed:true,enemies:[]},
   '1,0':{id:'L125',name:'Eldergrove',revealed:true,enemies:[]}},
  inventory:{Aldric:structuredClone(materials),Lyra:[]},lootDeck:['LT105','LT030','LT030'],lootDiscard:[],
 };
}

test('Phoenix Ash uses the open Eldergrove lab and transfers a single ordinary Loot copy',()=>{
 const game=atEldergrove();
 allowCraft(game);
 const before=structuredClone(game);
 const quote=downtime.craftState(game,'Aldric','CR080');
 assert.equal(quote.error,undefined);
 assert.equal(quote.goldSpent,80);
 assert.deepEqual(quote.materials.map(({id,qty})=>loot(id,qty)),phoenixMaterials);
 assert.deepEqual(game,before);

 assert.equal(downtime.craft(game,'Aldric','CR080').goldSpent,80);
 assert.deepEqual(game.inventory.Aldric,[loot('LT030',1)]);
 assert.deepEqual(game.inventory.Lyra,[]);
 assert.deepEqual(game.lootDeck,['LT105','LT030']);
 assert.deepEqual(game.lootDiscard,['LT059','LT059','LT068','LT068','LT067','LT103']);
 assert.equal(game.gold,270);
 assert.equal(game.actions,2);
 assert.equal(downtime.recipe('CR080').actions,5);
});

test('Phoenix Ash preserves costs if Eldergrove is off-site, hidden, occupied, closed, low-tier, or out of stock',()=>{
 for(const [change,error] of [
  [g=>{g.hero.x=0;g.tiles['0,0'].facilities=[lab]},/Eldergrove/],
  [g=>{g.tiles['1,0'].revealed=false},/Eldergrove/],
  [g=>{g.tiles['1,0'].enemies=[{hp:1}]},/Eldergrove/],
  [g=>{g.campaign.serviceAccess={L125:false}},/Eldergrove/],
  [g=>{g.campaign.facilityChanges={L125:{disabled:[lab]}}},/Eldergrove/],
  [g=>{g.campaign.craftingPermitted=false},/Eldergrove/],
  [g=>{g.campaign.professionMastery3280.Alchemy=6},/Tier IV/],
  [g=>{g.lootDeck=['LT105',{id:'LT030',scripted:true}]},/available card in the Loot Deck/],
 ]){
  const game=atEldergrove();
  allowCraft(game);change(game);
  const before=structuredClone(game);
  assert.match(downtime.craft(game,'Aldric','CR080').error,error);
  assert.deepEqual(game,before);
 }
});

test('The three Masterworks Alchemy quotes share Eldergrove services and still require their blueprints',()=>{
 for(const id of ['XR004','XR005','XR006']){
  const recipe=catalog.recipes.find(row=>row.id===id);
  const game=atEldergrove(recipe.materials.map(({id,quantity})=>loot(id,quantity)));
  game.campaign.professionMastery3280.Alchemy=10;
  const before=structuredClone(game);
  const quote=()=>masterworks.quote(game,'Aldric',id);
  assert.equal(quote().error,undefined);
  assert.equal(quote().tool,lab);
  assert.equal(quote().goldCost,recipe.gold);
  assert.equal(quote().craftTime,recipe.craftActions);
  assert.deepEqual(game,before);
  game.campaign.serviceAccess={L125:false};
  assert.match(quote().error,/Arcane Alchemy Lab/);
  game.campaign.serviceAccess={L125:true};
  game.hero.x=0;
  game.tiles['0,0'].facilities=[lab];
  assert.match(quote().error,/Arcane Alchemy Lab/);
  game.hero.x=1;
  game.campaign.knownBlueprints=[];
  assert.match(quote().error,/has not learned this blueprint/);
 }
});
