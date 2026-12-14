'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const rule=require('../public/energy-shield-1061.js');
const card={id:'H010-017',uid:'mira-shield-copy',speed:'Reaction',cost:1};
function setup(){
 const unit={hp:10,x:0,y:0,actions:1,conditions:[],hand:[{...card}],discard:[]};
 return {partyHeroes:['Mira','Rowan'],phase:'World Phase',tiles:{'0,0':{},'1,0':{}},
  heroRuntimeStates:{Mira:unit,Rowan:{hp:8,x:0,y:0,conditions:[]}}};
}

for(const [damage,remaining] of [[1,0],[2,0],[5,3]])test(`H010-017 reduces ${damage} to ${remaining} and spends from Mira’s hand`,()=>{
 const game=setup(),{Mira,Rowan}=game.heroRuntimeStates;
 const receipt=rule.offer(game,'Rowan',damage);
 assert.deepEqual(receipt,{target:'Rowan',location:'0,0',cardUid:card.uid,cost:1,damage,remaining});
 assert.deepEqual(rule.play(game,receipt),receipt);
 assert.equal(Mira.actions,0);assert.deepEqual(Mira.discard,[card]);assert.deepEqual(Mira.hand,[]);
 assert.equal(Rowan.hp,8);
 assert.equal(rule.play(game,receipt),null);
});
test('H010-017 includes Mira and excludes zero, another Location and unspendable Actions',()=>{
 const game=setup(),{Mira,Rowan}=game.heroRuntimeStates;
 assert.equal(rule.offer(game,'Mira',1).target,'Mira');
 assert.equal(rule.offer(game,'Rowan',0),null);
 assert.equal(rule.offer(game,'Rowan',1,'wrong-copy'),null);
 assert.equal(rule.offer(game,'Rowan',1,card.uid,{spent:1}),null);
 Rowan.x=1;
 assert.equal(rule.offer(game,'Rowan',1),null);
 Rowan.x=0;Mira.attackOnlyActions=1;
 assert.equal(rule.offer(game,'Rowan',1),null);
 Mira.attackOnlyActions=0;Mira.conditions=['Stunned'];
 assert.equal(rule.offer(game,'Rowan',1),null);
 assert.equal(Mira.actions,1);assert.deepEqual(Mira.hand,[card]);
});
