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

test('H010-017 legacy prompt guard is scoped to the current scripted damage call and its Hero',()=>{
 const game=setup(),other=setup();
 assert.equal(rule.namedDamageHandled(game,'Rowan'),false);
 const result=rule.withNamedDamage(game,'Rowan',()=>{
  assert.equal(rule.namedDamageHandled(game,'Rowan'),true);
  assert.equal(rule.namedDamageHandled(game,'Mira'),false);
  assert.equal(rule.namedDamageHandled(other,'Rowan'),false);
  assert.throws(()=>rule.withNamedDamage(game,'Mira',()=>{
   assert.equal(rule.namedDamageHandled(game,'Mira'),true);
   assert.equal(rule.namedDamageHandled(game,'Rowan'),false);
   throw new Error('failed hit');
  }),/failed hit/);
  assert.equal(rule.namedDamageHandled(game,'Rowan'),true);
  return 6;
 });
 assert.equal(result,6);
 assert.equal(rule.namedDamageHandled(game,'Rowan'),false);
});

test('H010-017 direct room witness accepts only the actual positive Drowning Toll effect',()=>{
 const W=require('../public/enemy-world-v1074.js'),room=require('../server/energy-shield-1061.js');
 const sword=require('../public/knights-longsword-1061.js');
 const game=setup(),enemy={...structuredClone(W.C.get('E097')),enemyId:'E097',enemyUid1074:'toll-original-e097',
  roomEnemyId3301:'room-toll-e097',conditions:[],enemyState1074:{}};
 game.partyHeroes=['Aldric','Mira'];game.hero={x:0,y:0};game.hp=5;game.maxHp=14;game.conditions=[];
 game.tiles['0,0']={id:'L176',terrain:'Ruins',edges:{E:1},enemies:[enemy],revealed:true};
 game.tiles['1,0']={id:'L174',terrain:'Ruins',edges:{W:1},enemies:[],revealed:true};
 game.round=3;game.campaign={currentQuest:'Q051',activeEvent:'WE017',instanceId32537:'shield-direct-toll',
  questStatus:{Q051:'Available'},c56Quest:{id:'Q051',flags:{},objectives:{'L176#0':{loc:'L176',hp:2,max:2}}}};
 const phase=structuredClone(game),boss=phase.tiles['0,0'].enemies[0];
 const plan=W.activationStart(phase,boss,{activationPlan:value=>value});
 const effect=plan.effects.find(row=>row.ability==='E097.DrowningToll');
 assert.deepEqual([effect.targetId,effect.type,effect.amount],['Aldric','damage',1]);
 const request={target:'Aldric',location:'0,0',from:'0,0',damage:effect.amount,cardUid:card.uid,
  enemyId:enemy.roomEnemyId3301,enemyKey:'0,0',hitId:sword.directHitId(effect),directEffect:effect};
 const valid=room.offerToll(game,request);
 assert.deepEqual([valid.directAbility,valid.remaining],['E097.DrowningToll',0]);
 assert.equal(room.offerToll(game,{...request,hitId:request.hitId+'-another'}),null);
 assert.equal(room.offerToll(game,{...request,directEffect:{...effect,amount:2}}),null);
 assert.equal(room.offerToll(game,request,{spent:1}),null);
 game.conditions=[{name:'Barrier',remaining:2}];
 assert.equal(room.offerToll(game,request),null);
 game.conditions=['Inspired'];
 assert.equal(room.offerToll(game,request),null);
 game.conditions=[];game.heroRuntimeStates.Mira.x=1;
 assert.equal(room.offerToll(game,request),null);
 assert.equal(game.hp,5);
 assert.deepEqual(game.heroRuntimeStates.Mira.hand,[card]);
});
