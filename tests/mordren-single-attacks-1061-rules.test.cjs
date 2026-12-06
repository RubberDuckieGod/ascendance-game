'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const M=require('../public/mechanics-rules-33621.js'),W=require('../public/enemy-world-v1074.js');
const hero='Mordren',touch='H014-003',drain='H014-008';
function fixture(){
 const figure=(id,conditions=[])=>({...W.C.get('E002'),enemyId:'E002',roomEnemyId3301:id,hp:20,armor:1,conditions});
 const local=figure('local'),adjacent=figure('adjacent'),limit=figure('limit'),hidden=figure('hidden',['Hidden']);
 const far=figure('far'),blocked=figure('blocked');
 const body={x:0,y:0,hp:5,maxHp:8,conditions:[]};
 const game={round:1,phase:'Hero Phase',activeHero:hero,partyHeroes:[hero],heroRuntimeStates:{[hero]:body},
  levels:{[hero]:1},equipped:{[hero]:{Accessory:[]}},campaign:{currentQuest:'Q003'},tiles:{
   '0,0':{edges:{E:true,S:true},enemies:[local]},'1,0':{edges:{W:true,E:true},enemies:[adjacent]},
   '2,0':{edges:{W:true,E:true},enemies:[limit,hidden]},'3,0':{edges:{W:true},enemies:[far]},
   '0,1':{edges:{N:true},enemies:[blocked]},
  },blockedConnections:{'0,0>0,1':true}};
 return {game,body,local,limit};
}
const attack={attackerId:hero,attackerKind:'hero',isAttack:true,equipmentCard1061:drain,eventId:'drain'};
const targets=(game,card)=>M.mordrenSpellTargets1061(game,card).map(({enemy,distance})=>[enemy.roomEnemyId3301,distance]);

test('Deathly Touch and Life Drain use their printed cost, bonus and exact visible range',()=>{
 const {game}=fixture(),before=structuredClone(game);
 assert.deepEqual(M.mordrenSpell1061(touch),{name:'Deathly Touch',cost:1,range:0,attackBonus:3});
 assert.deepEqual(M.mordrenSpell1061(drain),{name:'Life Drain',cost:2,range:2,attackBonus:2});
 assert.deepEqual(targets(game,touch),[['local',0]]);
 assert.deepEqual(targets(game,drain),[['local',0],['adjacent',1],['limit',2]]);
 assert.deepEqual(game,before);
 game.tiles['1,0'].edges.E={fractured:true};
 assert.deepEqual(targets(game,drain),[['local',0],['adjacent',1]]);
 game.tiles['1,0'].revealed=false;
 assert.deepEqual(targets(game,drain),[['local',0]]);
 game.tiles['0,0'].faceDown=true;
 assert.deepEqual(targets(game,touch),[]);
});

test('Life Drain uses actual primary Attack damage and ordinary recovery',()=>{
 for(const {source=attack,hp=5,conditions=[],blocked=false,permit=true,taken=1,recovered=1} of [
  {},{conditions:['Protected'],taken:0,recovered:0},{conditions:['Barrier'],taken:0,recovered:0},
  {hp:8,recovered:0},{blocked:true,recovered:0},{source:{...attack,isAttack:false},recovered:0},
  {source:{...attack,equipmentCard1061:touch},recovered:0},{source:{...attack,equipmentRider1061:true},recovered:0},
  {permit:false,recovered:0},
 ]){
  const {game,body,limit}=fixture();
  body.hp=hp;if(blocked)body.noHealUntilTurnEnd=true;limit.conditions=conditions;
  const outcome=W.damageEnemy(game,limit,1,source,{mordrenLifeDrain1061:permit});
  assert.equal(outcome.actual,taken,JSON.stringify({conditions,source}));
  assert.equal(body.hp,hp+recovered,JSON.stringify({conditions,source,blocked,permit,hp}));
 }
});
