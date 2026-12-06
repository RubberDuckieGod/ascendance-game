'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const rule=require('../public/command-the-fallen-1061.js');
const battlefield=require('../public/battlefield-support-v1071.js');
const W=require('../public/enemy-world-v1074.js');
const card={id:rule.cardId,name:rule.name,uid:'command-fallen-physical',category:'Attack',speed:'Reaction',cost:1};
const route=['3,0','2,0'],turn='current-enemy-activation';

function fixture({hp=7,statuses=['Hidden'],level=4}={}){
 const unit={x:0,y:0,hp:8,maxHp:8,actions:2,conditions:[],hand:[{...card}],discard:[]};
 const enemy={...W.C.get('E001'),enemyId:'E001',enemyUid1074:'entering-raider',hp,max:7,armor:20,conditions:statuses};
 const other={...enemy,enemyUid1074:'other-raider',conditions:[]};
 const tile=(edges,enemies=[])=>({edges,enemies,revealed:true});
 const game={round:3,phase:'World Phase',partyHeroes:['Mordren'],heroRuntimeStates:{Mordren:unit},
  levels:{Mordren:level},campaign:{currentQuest:'Q003'},tiles:{'0,0':tile({E:true}),
   '1,0':tile({W:true,E:true}),'2,0':tile({W:true,E:true},[enemy,other]),'3,0':tile({W:true})}};
 assert.ok(battlefield.place(game,'0,0'));assert.ok(battlefield.place(game,'2,0'));assert.ok(battlefield.place(game,'2,0'));
 const [far,wounded,healthy]=battlefield.pieces(game);battlefield.damage(game,wounded.id,1);
 return {game,unit,enemy,other,far,wounded,healthy};
}

test('Command the Fallen spends one saved Action and only the physical card at the legal two-link entry',()=>{
 const {game,unit,enemy,other,far,wounded,healthy}=fixture();
 const before=structuredClone(game);
 assert.deepEqual(rule.offer(game,enemy,route,turn).options.map(option=>option.id),[wounded.id,healthy.id]);
 assert.deepEqual(game,before);
 assert.equal(rule.play(game,enemy,route,turn,card.uid,far.id),null);
 assert.deepEqual(game,before);
 const outcome=rule.play(game,enemy,route,turn,card.uid,healthy.id);
 assert.deepEqual({pieceId:outcome.pieceId,cost:outcome.cost,damage:outcome.damage,hpAfter:outcome.hpAfter},
  {pieceId:healthy.id,cost:1,damage:2,hpAfter:5});
 assert.equal(other.hp,7);assert.deepEqual(enemy.conditions,['Hidden']);
 assert.equal(unit.actions,1);assert.deepEqual(unit.hand,[]);assert.deepEqual(unit.discard,[card]);
 assert.deepEqual(battlefield.pieces(game),before.heroCreatedPieces3294);
 unit.hand.push(unit.discard.pop());
 assert.equal(rule.offer(game,enemy,route,turn),null);
});

test('Command the Fallen checks legal entry, general Actions and Mordren’s two-connection route separately',()=>{
 for(const alter of [
  game=>{game.tiles['1,0'].edges.E={blocked:true}},
  game=>{game.tiles['1,0'].faceDown=true},
  game=>{game.tiles['3,0'].edges.W={blocked:true}},
  game=>{game.heroRuntimeStates.Mordren.attackOnlyActions=2},
  game=>{game.heroRuntimeStates.Mordren.conditions=['Stunned']},
 ]){
  const {game,enemy,healthy}=fixture();alter(game);const prior=structuredClone(game);
  assert.equal(rule.play(game,enemy,route,turn,card.uid,healthy.id),null);
  assert.deepEqual(game,prior);
 }
});

test('Command the Fallen deals the Bone Servant amount before protection without treating it as a Hero Attack',()=>{
 const {game,enemy,healthy}=fixture({statuses:['Protected'],level:6});
 game.heroAbilityRuntime3362={buffs:{'Mordren::Army of the Grave':3}};
 const paid=rule.play(game,enemy,route,turn,card.uid,healthy.id);
 assert.equal(paid.damage,2);assert.equal(paid.hpAfter,5);assert.deepEqual(enemy.conditions,[]);
 const lethal=fixture({hp:2,statuses:[]});
 const defeat=rule.play(lethal.game,lethal.enemy,route,turn,card.uid,lethal.healthy.id);
 assert.equal(defeat.credited,true);assert.equal(defeat.hpAfter,0);
 assert.deepEqual(lethal.game.tiles['2,0'].enemies,[lethal.other]);
 assert.equal(lethal.game.heroKills3259.Mordren,1);
});
