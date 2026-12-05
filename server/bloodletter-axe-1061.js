'use strict';

const {isDeepStrictEqual}=require('node:util');
const World=require('../public/enemy-world-v1074.js');

function damage(game,enemy,hero,rolls,apply){
 const usingAxe=World.bloodletterAxe(game,hero);
 const ward=World.S.has(enemy,'Ward'),used={};
 const result=apply({deepWounds:usingAxe,deepWoundsRolls1061:rolls,
  recordDeepWoundsRoll1061:(kind,face)=>{used[kind]=face}});
 if(!isDeepStrictEqual(rolls??{},used))return {error:'Deep Wounds requires its actual harmful-Condition rolls.'};
 if(typeof result.deepWounds!=='boolean')return {result};
 return {result,proof:{enemyId:enemy.roomEnemyId3301,applied:result.deepWounds,wardSpent:ward&&!World.S.has(enemy,'Ward'),
  ...(used.zeal?{zeal:enemy.enemyState1074?.receipts?.Zeal}:{})}};
}

function phaseError(before,next,proofs){
 if(World.scope(before)!==World.scope(next))return null;
 const targets=new Map();
 for(const proof of proofs){
  const previous=targets.get(proof.enemyId);
  targets.set(proof.enemyId,{applied:proof.applied||previous?.applied,wardSpent:proof.wardSpent||previous?.wardSpent,
   zeal:proof.zeal||previous?.zeal});
 }
 for(const [enemyId,{applied,wardSpent,zeal}] of targets){
  const enemy=World.find(next,enemyId,false)?.en;
  if(!enemy)continue;
  const bleeding=World.S.conditions(enemy).filter(condition=>World.S.name(condition)==='Bleeding');
  const duration=enemy.statusDurations33628?.Bleeding;
  const persistent=duration?.duration===World.S.definitions.byName.Bleeding.Duration&&duration.sources===undefined;
  if(bleeding.length!==Number(applied)||applied&&!persistent||wardSpent&&World.S.has(enemy,'Ward')||
     zeal&&enemy.enemyState1074?.receipts?.Zeal!==zeal)
   return 'The Enemy job must retain the approved Bloodletter Axe effects.';
 }
 return null;
}

module.exports={damage,phaseError};
