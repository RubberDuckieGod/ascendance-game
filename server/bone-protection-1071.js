'use strict';

const Battlefield=require('../public/battlefield-support-v1071.js');
const World=require('../public/enemy-world-v1074.js');
const {hitFromActivation}=require('./dragonfire-counter-1061.js');
const {enemyEntryRoute}=require('./dragonfire-overwatch-1061.js');
const {commandedAttack}=require('./steel-longsword-riposte-1061.js');

function offer(game,witness,plays,immediateEnemy){
 const {victim,enemyId,enemyKey,hitId,route,command,damage}=witness;
 if(!Number.isSafeInteger(damage)||damage<=0||typeof hitId!=='string'||hitId.length>300||typeof enemyId!=='string'||
    !World.S.canEnemyTarget(game,victim)||!game.tiles?.[enemyKey])return null;
 const entry=World.find(game,enemyId,false),printed=entry&&World.C.get(World.enemyId(entry.en));
 if(!printed||entry.en.roomEnemyId3301!==enemyId)return null;
 const trial=structuredClone(game),source={enemy:entry.en,key:entry.key,printed};
 const defender=World.key(World.S.position(game,victim));
 let ordered;
 if(command!==undefined){
  if(route!==undefined||!command||typeof command!=='object')return null;
  ordered=commandedAttack(game,trial,source,victim,{...witness,heroKey:defender},immediateEnemy);
  if(!ordered)return null;
 }else if(immediateEnemy&&enemyId!==immediateEnemy||!hitFromActivation(game,source,hitId,!!immediateEnemy)||
    (route===undefined?entry.key!==enemyKey:enemyEntryRoute(game,enemyId,route)?.at(-1)!==enemyKey))return null;
 const context=World.context(game,entry.en),distance=World.B.distance(context,enemyKey,defender);
 if(distance>World.B.attackRange(context,context.enemy,enemyKey,defender,distance,
    Math.max(Number(context.enemy.range)||0,Number(ordered?.range)||0)))return null;
 const used=[];
 let previous;
 for(const play of plays){
  const proof=play.result;
  const replay=Battlefield.useBoneProtection(trial,{victim:proof.victim,damage:proof.prevented+proof.damage,
   cardUid:proof.cardUid,pieceId:proof.pieceId});
  if(replay.error)return null;
  if(play.hitId===hitId){
   if(play.enemyId!==enemyId||proof.victim!==victim)return null;
   used.push(proof.cardId);
   previous=proof;
  }
 }
 if(previous&&previous.damage!==damage)return null;
 const choices=Battlefield.boneProtectionChoices(trial,victim,damage,used);
 const offers=choices.map(({id,label,cardUid,pieceId})=>{
  const result=Battlefield.useBoneProtection(structuredClone(trial),{victim,damage,cardUid,pieceId,used});
  return {id,label,result};
 });
 return offers.length?{enemyId,hitId,victim,offers}:null;
}

module.exports={offer};
