'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const rules=require('../public/search-gold-rewards-1061.js');
const searchLoot=require('../public/search-pack-cache-1061.js');

test('SD029 matches printed site tags and pays the extra 10 Gold only during an active Stonebrook attack',()=>{
 const camp={id:'L010',terrain:'Forest',type:'Goblin Camp',traits:['Outdoor','Goblin Camp']};
 for(const tile of [camp,{type:'Fortress'},{terrain:'Mine'}])assert.equal(rules.eligible('SD029',tile),true);
 assert.equal(rules.eligible('SD029',{id:'L006',type:'Goblin Structure',can:['Goblin Camp']}),false);
 const siege={id:'Q008',resolved:false,counters:{engines:1,wall:5}};
 const cases=[
  [{currentQuest:'Q006'},25],
  [{currentQuest:'Q008',genericQuest:{id:'Q008',counters:{}}},25],
  [{currentQuest:'Q008',genericQuest:siege},35],
  [{currentQuest:'Q008',genericQuest:{...siege,resolved:true}},25],
  [{currentQuest:'Q008',genericQuest:{...siege,counters:{engines:1,wall:0}}},25],
  [{currentQuest:'Q008',genericQuest:siege,questStatus:{Q008:'Failed'}},25],
  [{currentQuest:'Q008',genericQuest:siege,downtime:true},25],
  [{currentQuest:'Q009',activeEvent:'WE003',genericQuest:siege},25],
  [{currentQuest:'Q001',q001:{resolved:false}},35],
 ];
 for(const [campaign,gold] of cases){
  const game={campaign,gold:0};
  assert.deepEqual(rules.plan(game,'SD029',camp),{cardId:'SD029',name:'Stolen Village Goods',gold,loot:1});
  assert.equal(game.gold,0);
 }
});

test('SD029 solo takes one counted eligible physical copy or only printed Gold when exhausted',()=>{
 const camp={type:'Goblin Camp',terrain:'Forest',traits:['Outdoor','Goblin Camp']};
 const held={key:'loot:LT002',id:'LT002',kind:'loot',qty:3};
 const sealed={id:'LT002',qty:1,sealed:true},excluded=[sealed,'LT033','LT123'];
 for(const funded of [true,false]){
  const game={campaign:{currentQuest:'Q006'},gold:17,lootDeck:funded?[{id:'LT002',qty:2},...excluded]:excluded,
   inventory:{Garruk:[{...held}]}};
  const reward=rules.award(game,'SD029',camp,()=>searchLoot.drawLoot(game,'Garruk',camp,count=>{
   assert.equal(count,2);
   return 1;
  },{physical:true}));
  assert.deepEqual(reward,{cardId:'SD029',name:'Stolen Village Goods',gold:25,loot:[funded?'LT002':null]});
  assert.equal(game.gold,42);
  assert.deepEqual(game.lootDeck,funded?[{id:'LT002',qty:1},...excluded]:excluded);
  assert.deepEqual(game.inventory.Garruk,funded?[held,{...held,qty:1}]:[held]);
 }
});

test('SD086 requires the printed Outdoor Trait on the Search Location',()=>{
 assert.equal(rules.eligible('SD086',{terrain:'Forest',traits:['Outdoor','Forest']}),true);
 assert.equal(rules.eligible('SD086',{terrain:'Cave',traits:'Rocky; Outdoor'}),true);
 for(const tile of [{terrain:'Outdoor'},{type:'Outdoor'},{keywords:['Outdoor']},{resources:'Outdoor'}]){
  assert.equal(rules.eligible('SD086',tile),false);
 }
});

test('SD017 draws across the physical ordinary Equipment pool and keeps only Common',()=>{
 const start={gold:20,inventory:{Aldric:[]},equipmentDecks:{
  Common:['EQ002'],Rare:['EQ005','EQ010'],Legendary:['EQ008'],'Mythic Artifact':['EQ076'],
 }};
 const game=structuredClone(start);
 assert.deepEqual(rules.awardSpoils(game,'Aldric','equipment',()=>0.3),{drawn:'EQ005',kept:false});
 assert.deepEqual(game,start);
 assert.deepEqual(rules.awardSpoils(game,'Aldric','equipment',()=>0.99),{drawn:'EQ008',kept:false});
 assert.deepEqual(game,start);
 assert.deepEqual(rules.awardSpoils(game,'Aldric','equipment',()=>0),{drawn:'EQ002',kept:true});
 assert.deepEqual(game.equipmentDecks.Common,[]);
 assert.deepEqual(game.inventory.Aldric,[{key:'equipment:EQ002',kind:'equipment',id:'EQ002',qty:1}]);
 assert.equal(game.gold,20);
});

test('SD017 recognizes each eligible Location and neither substitutes Gold for missing stock nor accepts an invalid choice',()=>{
 for(const tile of [{traits:['Battlefield']},{terrain:'Plains'},{type:'Ruins'}])assert.equal(rules.spoilsEligible(tile),true);
 assert.equal(rules.spoilsEligible({terrain:'Forest'}),false);
 const start={gold:20,equipmentDecks:{'Mythic Artifact':['EQ076']}};
 const game=structuredClone(start);
 assert.equal(rules.awardSpoils(game,'Aldric','EQ076'),null);
 assert.deepEqual(rules.awardSpoils(game,'Aldric','equipment'),{drawn:null,kept:false});
 assert.deepEqual(game,start);
 assert.deepEqual(rules.awardSpoils(game,'Aldric','gold'),{gold:30});
 assert.equal(game.gold,50);
});
