'use strict';

const Encounter=require('../public/encounter-effects-v1070.js');
const World=require('../public/enemy-world-v1074.js');
const {hitFromActivation}=require('./dragonfire-counter-1061.js');
const {enemyEntryRoute}=require('./dragonfire-overwatch-1061.js');

function prepare(before,after,{immediateEnemy=null,freshAttempt=false}={}){
 const claimed=after[Encounter.wolfPackWitnessField];
 if(freshAttempt||claimed===undefined)return {losses:[]};
 const error={error:'A Wolf Pack discard requires the current bound Wolf Attack and an actual defeated Hero.'};
 if(!Array.isArray(claimed)||claimed.length>before.partyHeroes.length)return error;
 const losses=[],owners=new Set();
 for(const hit of claimed){
  if(!hit||!before.partyHeroes.includes(hit.hero)||owners.has(hit.hero)||
     typeof hit.enemyId!=='string'||typeof hit.hitId!=='string'||hit.hitId.length>400||
     !Number.isSafeInteger(hit.hpBefore)||hit.hpBefore<1||hit.hpBefore>World.S.maxHp(before,hit.hero)||
     Number(World.S.body(before,hit.hero)?.hp)<=0||Number(World.S.body(after,hit.hero)?.hp)!==0||
     World.S.offBoard(World.S.body(after,hit.hero)))return error;
  const origin=World.find(before,hit.enemyId,false),enemy=origin?.en;
  const pack=Encounter.wolfPackEncounter(before,enemy),printed=enemy&&World.C.get(World.enemyId(enemy));
  if(!pack||!printed||enemy.roomEnemyId3301!==hit.enemyId||(immediateEnemy&&hit.enemyId!==immediateEnemy)||
     World.S.actionError(enemy,{duringTurn:true})||!hitFromActivation(before,{enemy,printed},hit.hitId,!!immediateEnemy))return error;
  const site=hit.route===undefined?origin.key:enemyEntryRoute(before,hit.enemyId,hit.route)?.at(-1);
  if(!site||site!==hit.enemyKey||site!==World.key(World.S.position(after,hit.hero)))return error;
  owners.add(hit.hero);
  losses.push({hero:hit.hero,pack,hpBefore:hit.hpBefore,hitId:hit.hitId});
 }
 return {losses};
}

function commit(game,losses){
 for(const loss of losses)Encounter.recordWolfPackLoss(game,loss.hero,loss.pack,loss);
}

module.exports={prepare,commit};
