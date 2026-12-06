'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const rules=require('../public/search-gold-rewards-1061.js');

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
