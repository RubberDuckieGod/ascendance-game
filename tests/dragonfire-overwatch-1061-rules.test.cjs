'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const Overwatch=require('../server/dragonfire-overwatch-1061.js');
const World=require('../public/enemy-world-v1074.js');

const card={id:'H005-017',uid:'H005-017-0',name:'Overwatch',category:'Attack',speed:'Reaction',cost:1};
const enemy={id:'E001',workbookId:'E001',name:'Goblin Raider',roomEnemyId3301:'raider',hp:6,max:6,move:1,conditions:[]};
const tile=(edges,enemies=[])=>({id:'L001',name:'Forest Path',terrain:'Forest',revealed:true,edges,enemies});

function state(){
 return {phase:'Hero Phase',round:2,campaign:{instanceId32537:'overwatch-example',currentQuest:'Q004',questAttempt:1},
  partyHeroes:['Rowan'],heroRuntimeStates:{Rowan:{x:0,y:0,hp:8,actions:1,conditions:[],hand:[{...card}],discard:[]}},
  equipped:{Rowan:{Weapon:'EQ045'}},inventory:{Rowan:[{id:'LT147',kind:'loot',qty:1}]},
  tiles:{'0,0':tile({E:1}),'1,0':tile({W:1,E:1}),'2,0':tile({W:1},[structuredClone(enemy)])}};
}

const request={enemyId:'raider',cardUid:card.uid,route:['2,0','1,0']};
const hit={enemyId:'raider',enemyHpBefore:6,enemyHpAfter:3,incoming:3,afterDamage:3,beforeState:{},heroConditions:[],
 attack:{attackerId:'Rowan',isAttack:true,weaponAttack:false,ranged:true,damageType:'Physical',eventId:'attack-1'}};

test('Overwatch verifies the held physical Reaction, saved Action, and legal visible entry without mutating the room',()=>{
 const game=state(),before=structuredClone(game);
 const approved=Overwatch.offer(game,request);
 assert.deepEqual(approved,{hero:'Rowan',enemyId:'raider',cardUid:card.uid,tileKey:'1,0',rowanKey:'0,0',weaponId:'EQ045',
  route:['2,0','1,0'],enemyName:'Goblin Raider',scope:World.phaseToken(game)});
 assert.deepEqual(game,before);

 for(const modify of [
  g=>{g.tiles['1,0'].edges.E=0},
  g=>{g.tiles['1,0'].revealed=false},
  g=>{g.tiles['2,0'].enemies[0].conditions=['Rooted']},
  g=>{g.tiles['2,0'].enemies[0].conditions=['Hidden']},
  g=>{g.heroRuntimeStates.Rowan.attackOnlyActions=1},
  g=>{g.heroRuntimeStates.Rowan.conditions=['Disarmed']},
  g=>{g.equipped.Rowan.Weapon='EQ003'},
  g=>{g.inventory.Rowan=[]},
  g=>{g.heroRuntimeStates.Rowan.hand=[{...card,uid:'another'}]},
  g=>{g.heroRuntimeStates.Rowan.hand.push({...card})},
 ]){
  const invalid=state();modify(invalid);
  assert.ok(Overwatch.offer(invalid,request).error,JSON.stringify(invalid));
 }
 assert.match(Overwatch.offer(game,{...request,route:['2,0','1,0','0,0']}).error,/entry route/);
});

test('Confirmed Overwatch damage creates the canonical Ember receipt once and rejects substitutes',()=>{
 const game=state(),approved=Overwatch.offer(game,request),before=structuredClone(game);
 const result=Overwatch.settle(game,approved,hit);
 assert.deepEqual(result,{hero:'Rowan',targetId:'raider',baseHp:3,afterHp:2,damage:1,
  receipt:{scope:'["overwatch-example","Q004",1,0]',round:2,enemyUid:'raider',eventId:'attack-1'}});
 assert.deepEqual(game,before);

 for(const alter of [
  proof=>{proof.enemyId='different'},
  proof=>{proof.enemyHpBefore=7},
  proof=>{proof.incoming=2},
  proof=>{proof.afterDamage=2},
  proof=>{proof.attack.isAttack=false},
  proof=>{proof.attack.attackerId='Aldric'},
  proof=>{proof.attack.ranged=false},
  proof=>{proof.attack.eventId=''},
 ]){
  const forged=structuredClone(hit);alter(forged);
  assert.ok(Overwatch.settle(game,approved,forged).error);
 }
 const next=structuredClone(game);next.round++;
 assert.match(Overwatch.settle(next,approved,hit).error,/expired/);
 game[World.dragonfireField]={Rowan:result.receipt};
 assert.match(Overwatch.settle(game,approved,hit).error,/available Dragonfire Ember/);
});

test('Zero damage and a lethal base Overwatch leave Dragonfire unused',()=>{
 const game=state(),approved=Overwatch.offer(game,request);
 assert.equal(Overwatch.settle(game,approved,{...hit,enemyHpAfter:6,incoming:0,afterDamage:0}),null);
 assert.equal(Overwatch.settle(game,approved,{...hit,enemyHpAfter:0,incoming:6,afterDamage:6}),null);
 assert.equal(World.dragonfireAvailable(game,'Rowan'),true);
});

test('A ranged Weapon can resolve Overwatch when the Enemy enters Rowan’s own Location',()=>{
 const game=state();game.heroRuntimeStates.Rowan.x=1;
 const approved=Overwatch.offer(game,request);
 assert.equal(Overwatch.settle(game,approved,{...hit,attack:{...hit.attack,ranged:false}}).damage,1);
 assert.ok(Overwatch.settle(game,approved,hit).error);
});

test('Overwatch uses Hunter’s Eye against the entering Wolf before the separate Ember damage',()=>{
 const game=state(),attacker=game.tiles['2,0'].enemies[0];
 Object.assign(attacker,{id:'E020',workbookId:'E020',name:'Wolf'});
 const approved=Overwatch.offer(game,request);
 assert.equal(approved.enemyName,'Wolf');
 assert.match(Overwatch.settle(game,approved,hit).error,/damage no longer matches/);
 const result=Overwatch.settle(game,approved,{...hit,enemyHpAfter:2,afterDamage:4});
 assert.equal(result.baseHp,2);
 assert.equal(result.afterHp,1);
 assert.equal(result.damage,1);
});
