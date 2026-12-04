'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const crafting=require('../public/downtime-rules-33622.js');
const salvage=require('../public/masterworks-salvage-1061.js');
const preparation=require('../public/masterworks-downtime-rules-1061.js');

const recipe=crafting.recipe('CR151');
const result='LT070';
const item=(id,qty=1)=>({key:`loot:${id}`,kind:'loot',id,qty});

function crafter(){
 const game={
  partyHeroes:['Aldric','Lyra'],hero:{x:0,y:0},hp:12,actions:3,phase:'Hero Phase',gold:55,
  campaign:{currentQuest:'Q029',activeEvent:'WE010',day:3,downtime:true,questStatus:{Q029:'Available'},
   instanceId32537:'blessed-silver-stock',lastQuestOutcome:{quest:'Q029',day:2,outcome:'Failed'},professionMastery3280:{Enchanting:4}},
  firstVisitCampaign1063:{instance:'blessed-silver-stock',used:{},deferred:{},returns:{},sacredForge:true},
  tiles:{'0,0':{id:'L104',name:'Abandoned Clan Hall',revealed:true,visited:true,enemies:[]}},
  inventory:{Aldric:[item('LT097'),item('LT059'),item('LT068'),item('LT031',2)],Lyra:[item('LT059')]},
  partyQuestItems:[],lootDeck:['LT039',result,'LT004'],lootDiscard:['LT032'],
 };
 assert.equal(crafting.act(game,'Aldric','Craft').error,undefined);
 return game;
}

function craft(game){return crafting.craft(game,'Aldric',recipe.id,{craftSite:'L107'})}
function preview(game){return crafting.craftState(game,'Aldric',recipe.id,null,'L107')}

test('CR151 transfers the only Blessed Silver for the exact printed ingredients and base price',()=>{
 assert.deepEqual(recipe.materials.map(({id,qty})=>({id,qty})),[{id:'LT097',qty:1},{id:'LT059',qty:1},{id:'LT068',qty:1}]);
 assert.equal(recipe.profession,'Sacred Crafting');assert.equal(recipe.tier,'III');
 assert.equal(recipe.tool,'Sacred Forge');assert.equal(recipe.gold,30);assert.equal(recipe.actions,3);assert.equal(recipe.resultId,result);
 for(const stock of [result,{id:result,qty:'1'}]){
  const game=crafter();game.lootDeck[1]=stock;
  const before=structuredClone(game),quote=preview(game);
  assert.equal(quote.error,undefined,quote.error);
  assert.deepEqual(game,before);
  const transaction=craft(game);
  assert.equal(transaction.resultName,'Blessed Silver');assert.equal(transaction.goldSpent,30);
  assert.equal(game.gold,25);assert.equal(game.actions,3);
  assert.deepEqual(game.inventory.Aldric,[item('LT031',2),item(result)]);
  assert.deepEqual(game.inventory.Lyra,before.inventory.Lyra);
  assert.deepEqual(game.lootDeck,['LT039','LT004']);
  assert.deepEqual(game.lootDiscard,['LT032','LT097','LT059','LT068']);
  const reloaded=JSON.parse(JSON.stringify(game));
  reloaded.inventory.Aldric.push(item('LT097'),item('LT059'),item('LT068'));reloaded.gold=55;
  const after=structuredClone(reloaded);
  assert.match(craft(reloaded).error,/only printed Blessed Silver/);
  assert.deepEqual(reloaded,after);
 }
});

test('CR151 leaves resources and existing copies intact when Blessed Silver supply is unavailable or conflicting',()=>{
 const unavailable=/available Blessed Silver in the Loot Deck/;
 const held=/only printed Blessed Silver/;
 const cases=[
  [g=>g.lootDeck.splice(1,1),unavailable],
  [g=>g.lootDeck.push(result),unavailable],
  [g=>g.lootDeck[1]={id:result,qty:2},unavailable],
  [g=>g.lootDeck[1]={id:result,qty:1,sealed:true},unavailable],
  [g=>g.lootDeck[1]={id:result,qty:1,scripted:true},unavailable],
  [g=>g.lootDeck[1]={id:result,qty:1,fixed:true},unavailable],
  [g=>g.sealedLootDeck=true,unavailable],
  [g=>g.fixedLootDeck=true,unavailable],
  [g=>g.scriptedLootDeck=true,unavailable],
  [g=>g.lootDiscard.push(result),/Blessed Silver is in the Loot discard/],
  [g=>g.inventory.Aldric.push(item(result,2)),held],
  [g=>g.inventory.Lyra.push(item(result)),held],
  [g=>g.campaign.partyStash1061={items:[{item:item(result)}]},held],
  [g=>g.partyQuestItems.push(result),held],
 ];
 for(const [mutate,error] of cases){
  const game=crafter();mutate(game);
  game.campaign.researchPrep3252={Aldric:{Enchanting:1}};
  const original=structuredClone(game);
  assert.match(preview(game).error,error);
  assert.match(craft(game).error,error);
  assert.deepEqual(game,original);
 }
});

test('crafting and Consecrated Rosary salvage can each draw the same single Blessed Silver supply',()=>{
 const game=crafter();
 game.inventory.Aldric.push({key:'equipment:EQ105',kind:'equipment',id:'EQ105',qty:1});
 game.equipmentDecks={Rare:[]};
 const refined=structuredClone(game);
 const choice=salvage.options(game,'Aldric').find(option=>option.itemId==='EQ105');
 assert.equal(choice?.materialId,result);
 const recovery=salvage.salvage(game,'Aldric',{token:preparation.token(game),itemRef:choice.itemRef});
 assert.equal(recovery.materialId,result);
 const recovered=structuredClone(game);
 assert.match(craft(game).error,/only printed Blessed Silver/);
 assert.deepEqual(game,recovered);

 assert.equal(craft(refined).resultName,'Blessed Silver');
 assert.equal(salvage.options(refined,'Aldric').some(option=>option.itemId==='EQ105'),false);
 assert.deepEqual(refined.inventory.Aldric.filter(row=>row.id===result),[item(result)]);
});
