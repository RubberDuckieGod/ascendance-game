'use strict';
const assert=require('node:assert/strict'),{test}=require('node:test');
const W=require('../public/enemy-world-v1074.js'),Rule=require('../public/automatic-countermeasure-1061.js');

function fixture(hp=2){
 const card={id:Rule.cardId,uid:'mira-counter-card',cost:0,speed:'Reaction',name:'Automatic Countermeasure'};
 const enemy={...structuredClone(W.C.get('E001')),enemyId:'E001',enemyUid1074:'entry-raider',hp,conditions:[],enemyState1074:{}};
 const actor={hp:4,maxHp:9,x:1,y:0,actions:0,hand:[card],discard:[],conditions:[]};
 const g={phase:'World Phase',round:1,activeHero:'Mira',partyHeroes:['Mira'],campaign:{currentQuest:'Q003'},
  heroRuntimeStates:{Mira:actor},equipped:{Mira:{Weapon:'EQ007'}},
  equippedInstances1061:{Mira:{Weapon:{id:'EQ007',instanceId:'mira-owned-sword'}}},
  tiles:{'0,0':{id:'L006',revealed:true,edges:{E:true},enemies:[enemy]},'1,0':{id:'L007',revealed:true,edges:{W:true},enemies:[]}}};
 W.activationStart(g,enemy);
 return {g,card,actor,enemy,turn:enemy.enemyState1074.activationToken,route:['0,0','1,0']};
}
const enter=({g,enemy})=>W.moveUnit(g,{type:'moveEnemy',targetUid:enemy.enemyUid1074,toKey:'1,0'});
test('Automatic Countermeasure needs an actual connected Enemy entry and the exact zero-Action card',()=>{
 const {g,card,actor,enemy,turn,route}=fixture();
 assert.equal(Rule.offer(g,enemy,route,turn),null);
 assert.equal(enter({g,enemy}),true);
 assert.equal(Rule.offer(g,enemy,['1,0','1,0'],turn),null);
 assert.equal(Rule.offer(g,enemy,route,turn,'other-card'),null);
 actor.x=0;assert.equal(Rule.offer(g,enemy,route,turn),null);actor.x=1;
 const result=Rule.play(g,enemy,route,turn,card.uid);
 assert.equal(actor.actions,0);assert.deepEqual(actor.discard,[card]);assert.deepEqual(actor.hand,[]);
 assert.equal(result.damage,2);assert.equal(result.credited,true);assert.equal(enemy._killOwner32521,'Mira');
 assert.equal(g.heroKills3259.Mira,1);assert.equal(actor.hp,5);
 assert.deepEqual(result.vampiric.effects.lifeDrain,{turn,healed:1});
 assert.equal(result.vampiric.weapon,'mira-owned-sword');assert.equal(W.buffs(g,'Mira','attack'),1);
 assert.equal(W.find(g,enemy),null);assert.equal(Rule.play(g,enemy,route,turn,card.uid),null);
});
test('A surviving Enemy cannot retrigger the same entry, and prevented damage gives no Vampiric effects',()=>{
 const setup=fixture(4),{g,enemy,actor,card,turn,route}=setup;
 actor.hand.push({...card,uid:'mira-second-card'});
 enter(setup);enemy.conditions=['Barrier'];
 const result=Rule.play(g,enemy,route,turn,card.uid);
 assert.equal(result.damage,0);assert.equal(result.credited,false);assert.equal(actor.hp,4);
 assert.equal(result.vampiric,undefined);assert.equal(W.state(g).receipts.lifeDrain1061,undefined);
 assert.equal(Rule.play(g,enemy,route,turn,'mira-second-card'),null);
 assert.equal(actor.hand[0].uid,'mira-second-card');assert.equal(enemy.hp,4);
});
