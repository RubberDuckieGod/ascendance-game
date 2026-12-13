'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const rules=require('../public/search-forgotten-armory-1061.js');

for(const [rarity,ids] of [['Common',['EQ001','EQ002']],['Uncommon',['EQ004','EQ015']]])test(
 `SD009 Leave returns the first physical ${rarity} copy to the bottom and awards no Gold`,()=>{
 const game={equipmentDecks:{[rarity]:ids.slice(),'Legendary Artifact':['EQ012']},inventory:{Aldric:[]},gold:17};
 const offered=rules.reserve(game,()=>0,'exact-token',1);
 assert.deepEqual(offered.cards,[{rarity,id:ids[0],index:0}]);
 assert.deepEqual(game.equipmentDecks[rarity],[ids[1]]);
 assert.match(rules.settleLostWeapon(game,'Aldric',offered,{id:ids[0],token:'stale',action:'leave'}).error,/current Lost Weapon Bundle/);
 assert.deepEqual(game.equipmentDecks[rarity],[ids[1]]);
 assert.deepEqual(rules.settleLostWeapon(game,'Aldric',offered,{id:ids[0],token:offered.token,action:'leave'}),
  {kept:null,gold:0,drawn:[ids[0]],returned:[ids[0]],left:true});
 assert.deepEqual(game.equipmentDecks,{[rarity]:[ids[1],ids[0]],'Legendary Artifact':['EQ012']});
 assert.deepEqual(game.inventory.Aldric,[]);
 assert.equal(game.gold,17);
});
