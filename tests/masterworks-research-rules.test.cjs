'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const catalog=require('../public/masterworks-catalog-1061.js');
const prep=require('../public/masterworks-downtime-rules-1061.js');
const research=require('../public/masterworks-research-1061.js');

function campaign(){
 return {
  campaign:{instanceId32537:'IRONSPINE',currentQuest:'Q025',day:12,downtime:true,
   lastQuestOutcome:{quest:'Q025',day:12,outcome:'Completed'},professionMastery3280:{Enchanting:3}},
  partyHeroes:['Aldric','Lyra'],hp:8,lyra:{hp:8},partyLore1058:3,gold:12,
  questTransitionAuthority33626:{epoch:4},inventory:{Aldric:[],Lyra:[]},
 };
}

const ironhaven={canResearchAt:(game,hero,offer)=>offer.hub==='L088'};

test('the source catalog has distinct reserved recipes and exact blueprint and salvage records',()=>{
 assert.equal(catalog.recipes.length,19);
 assert.equal(new Set(catalog.recipes.map(row=>row.id)).size,19);
 assert.equal(catalog.salvage.length,123);
 const worldbreaker=catalog.recipes.find(row=>row.id==='XR001');
 assert.deepEqual(worldbreaker.materials,[{id:'LT037',quantity:1},{id:'LT100',quantity:1},{id:'LT040',quantity:2},{id:'LT093',quantity:1}]);
 assert.deepEqual(worldbreaker.retained,['LT155']);
 assert.equal(worldbreaker.gold,300);
 assert.equal(worldbreaker.blueprint.id,'BP-XR001');
 assert.equal(catalog.recipes.filter(row=>row.blueprint).length,18);
 assert.equal(catalog.recipes.find(row=>row.id==='XR013').blueprint,null);
});

test('Research gives known future-tier recipe knowledge once and consumes exactly one Lore',()=>{
 const game=campaign();
 assert.equal(research.available(game,'Aldric',ironhaven).find(offer=>offer.id==='BP-XR001').tier,'V');
 const result=research.research(game,'Aldric',{token:prep.token(game),blueprintId:'BP-XR001'},ironhaven);
 assert.deepEqual(result,{blueprintId:'BP-XR001',recipeId:'XR001',loreSpent:1});
 assert.equal(game.partyLore1058,2);
 assert.deepEqual(game.campaign.knownBlueprints,['BP-XR001']);
 assert.equal(game.campaign.day,12);
 assert.deepEqual(game.inventory.Aldric,[]);
 assert.equal(game.campaign.professionMastery3280.Enchanting,3);
 const restored=JSON.parse(JSON.stringify(game));
 assert.equal(research.knowsRecipe(restored,'XR001'),true);
 assert.ok(research.research(restored,'Lyra',{token:prep.token(restored),blueprintId:'BP-XR002'},ironhaven).error);
 assert.equal(restored.partyLore1058,2);
});

test('unknown or unavailable blueprints and stale preparation consume nothing',()=>{
 for(const [blueprintId,access,tokenOverride] of [['BP-XR000',ironhaven],['BP-XR004',ironhaven],['BP-XR001',{}],['BP-XR001',ironhaven,'stale']]){
  const game=campaign();
  const before=structuredClone(game);
  const result=research.research(game,'Aldric',{token:tokenOverride??prep.token(game),blueprintId},access);
  assert.ok(result.error,blueprintId);
  assert.deepEqual(game,before);
 }
 const game=campaign();
 game.partyLore1058=0;
 const before=structuredClone(game);
 assert.ok(research.research(game,'Aldric',{token:prep.token(game),blueprintId:'BP-XR001'},ironhaven).error);
 assert.deepEqual(game,before);
});

test('Vampiric Rune is known at Enchanting Tier III without a research offer',()=>{
 const game=campaign();
 assert.equal(research.knowsRecipe(game,'XR013'),false);
 game.campaign.professionMastery3280.Enchanting=4;
 assert.equal(research.knowsRecipe(game,'XR013'),true);
 assert.equal(research.available(game,'Aldric',ironhaven).some(offer=>offer.recipeId==='XR013'),false);
 assert.equal(game.partyLore1058,3);
});

test('Blueprint Research names the missing requirement at each physical hub',()=>{
 for(const [id,hub,blueprintId] of [['L088','Ironhaven','BP-XR001'],['L125','Eldergrove','BP-XR004']]){
  const game=campaign();game.hero={x:0,y:0};
  game.tiles={'0,0':{id,revealed:true,enemies:[]}};
  const view=research.availability(game,'Aldric');
  assert.equal(view.error,null);
  assert.ok(view.offers.some(offer=>offer.id===blueprintId&&offer.hub===id));
  game.partyLore1058=0;
  assert.match(research.availability(game,'Aldric').error,/requires 1 Lore/);
  game.campaign.serviceAccess={[id]:false};
  assert.match(research.availability(game,'Aldric').error,new RegExp(hub+'.*closed'));
  game.tiles['0,0'].unrevealed=true;
  assert.match(research.availability(game,'Aldric').error,/Visit.*Ironhaven or Eldergrove/);
  assert.deepEqual(prep.state(game).receipts,[]);
 }
});
