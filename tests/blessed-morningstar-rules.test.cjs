'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const crafting=require('../public/downtime-rules-33622.js');

const recipe=crafting.recipe('CR025');
const copy={key:'equipment:EQ024',kind:'equipment',id:'EQ024',qty:1};
const loot=(id,qty=1)=>({key:`loot:${id}`,kind:'loot',id,qty});
const craftSite='L107';

function crafter(){
 const game={
  partyHeroes:['Aldric','Lyra'],hero:{x:0,y:0},hp:12,actions:3,phase:'Hero Phase',gold:120,
  campaign:{currentQuest:'Q029',activeEvent:'WE010',day:3,downtime:true,questStatus:{Q029:'Available'},
   instanceId32537:'blessed-morningstar',lastQuestOutcome:{quest:'Q029',day:2,outcome:'Failed'},professionMastery3280:{Blacksmithing:4}},
  firstVisitCampaign1063:{instance:'blessed-morningstar',used:{},deferred:{},returns:{},sacredForge:true},
  tiles:{'0,0':{id:'L104',name:'Abandoned Clan Hall',revealed:true,visited:true,enemies:[]}},
  inventory:{Aldric:[loot('LT039',2),loot('LT070'),loot('LT068'),loot('LT031')],Lyra:[loot('LT041')]},
  equipmentDecks:{Rare:['EQ005','EQ024','EQ017'],Legendary:['EQ109']},
  lootDeck:['LT059','LT036'],lootDiscard:['LT032'],
 };
 assert.equal(crafting.act(game,'Aldric','Craft').error,undefined);
 return game;
}

function preview(game){return crafting.craftState(game,'Aldric',recipe.id,null,craftSite)}
function craft(game){return crafting.craft(game,'Aldric',recipe.id,{craftSite})}

test('CR025 uses one Blessed Silver and transfers one exact Rare EQ024 without a Crystal',()=>{
 assert.deepEqual(recipe.materials.map(({id,qty})=>({id,qty})),[{id:'LT039',qty:2},{id:'LT070',qty:1},{id:'LT068',qty:1}]);
 assert.equal(recipe.profession,'Blacksmithing');assert.equal(recipe.tier,'III');
 assert.equal(recipe.tool,'Sacred Forge');assert.equal(recipe.gold,95);assert.equal(recipe.actions,5);assert.equal(recipe.resultId,'EQ024');
 assert.equal(crafting.recipe('CR034').materials.find(({id})=>id==='LT070').qty,2);
 const game=crafter(),before=structuredClone(game);
 const quote=preview(game);
 assert.equal(quote.error,undefined);
 assert.equal(quote.goldSpent,95);assert.equal(quote.materialSubstitution,null);
 assert.deepEqual(game,before);
 const result=craft(game);
 assert.equal(result.resultName,'Blessed Morningstar');assert.equal(result.goldSpent,95);
 assert.equal(game.gold,25);assert.equal(game.actions,3);
 assert.deepEqual(game.inventory.Aldric,[loot('LT031'),copy]);
 assert.deepEqual(game.inventory.Lyra,before.inventory.Lyra);
 assert.deepEqual(game.equipmentDecks,{Rare:['EQ005','EQ017'],Legendary:['EQ109']});
 assert.deepEqual(game.lootDeck,before.lootDeck);
 assert.deepEqual(game.lootDiscard,['LT032','LT039','LT039','LT070','LT068']);
 assert.deepEqual(game.hero,before.hero);assert.deepEqual(game.tiles,before.tiles);

 const reloaded=JSON.parse(JSON.stringify(game));
 reloaded.inventory.Aldric.push(loot('LT039',2),loot('LT070'),loot('LT068'));reloaded.gold=120;
 const saved=structuredClone(reloaded);
 assert.match(craft(reloaded).error,/only printed Blessed Morningstar/);
 assert.deepEqual(reloaded,saved);
});

test('CR025 retains its cost and stock when ingredients or a valid Rare copy are unavailable',()=>{
 const unavailable=/available card in the Rare Equipment Deck/;
 const held=/only printed Blessed Morningstar/;
 const inconsistent=/Blessed Morningstar stock is inconsistent/;
 for(const [alter,error] of [
  [g=>g.equipmentDecks.Rare.splice(1,1),unavailable],
  [g=>delete g.equipmentDecks.Rare,unavailable],
  [g=>g.equipmentDecks.Rare.push('EQ024'),inconsistent],
  [g=>{g.equipmentDecks.Rare.splice(1,1);g.equipmentDecks.Epic=['EQ024']},inconsistent],
  [g=>g.equipmentDecks.Rare[1]={...copy,sealed:true},inconsistent],
  [g=>g.inventory.Aldric.push(copy),held],
  [g=>g.inventory.Lyra.push(copy),held],
  [g=>g.equipped={Lyra:{Weapon:'EQ024'}},held],
  [g=>g.campaign.partyStash1061={items:[{item:copy}]},held],
  [g=>g.inventory.Aldric=g.inventory.Aldric.filter(({id})=>id!=='LT070'),/Missing Blessed Silver: 0\/1/],
 ]){
  const game=crafter();alter(game);
  game.campaign.researchPrep3252={Aldric:{Blacksmithing:1}};
  const before=structuredClone(game);
  assert.match(preview(game).error,error);
  assert.match(craft(game).error,error);
  assert.deepEqual(game,before);
 }
});
