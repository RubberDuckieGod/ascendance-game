'use strict';

const {isDeepStrictEqual}=require('node:util');
const Sword=require('../public/knights-longsword-1061.js');
const Battlefield=require('../public/battlefield-support-v1071.js');
const World=require('../public/enemy-world-v1074.js');
const {hitFromActivation}=require('./dragonfire-counter-1061.js');
const {enemyEntryRoute}=require('./dragonfire-overwatch-1061.js');
const {commandedAttack}=require('./steel-longsword-riposte-1061.js');

function tollHit(game,source,witness,{choice,redirect,shift},immediateEnemy){
 const {directEffect:effect,victim,enemyId,enemyKey,hitId,route,damage}=witness;
 const rule=Sword.directRule(effect);
 if(!rule||!['E096','E097'].includes(rule.sourceId)||witness.command!==undefined||
    hitId!==Sword.directHitId(effect)||effect.sourceUid!==World.uid(game,source.enemy)||
    World.enemyId(source.enemy)!==rule.sourceId||immediateEnemy&&immediateEnemy!==enemyId)return false;
 if(rule.sourceId==='E096'&&(choice?.ability!==effect.ability||choice.sourceUid!==effect.sourceUid||
    choice.hero!==effect.targetId||choice.result?.optionId!=='damage'||choice.result.answeredBy!==choice.hero))return false;
 if(victim!==(redirect?.hero??effect.targetId)||redirect&&
    (redirect.victim!==effect.targetId||redirect.directAbility!==effect.ability||redirect.sourceId!==effect.sourceUid||
     redirect.tile!==enemyKey))return false;
 if(route===undefined?source.key!==enemyKey:enemyEntryRoute(game,enemyId,route)?.at(-1)!==enemyKey)return false;
 if(rule.sourceId==='E097'&&World.S.has(World.S.body(game,victim),'Inspired'))return false;
 if(World.key(World.S.position(game,victim))!==enemyKey||damage!==(shift?.reduced??effect.amount))return false;
 const trial=structuredClone(game),entry=World.find(trial,enemyId,false);
 if(!entry||World.S.actionError(entry.en,{duringTurn:true}))return false;
 if(!immediateEnemy)trial.phase='World Phase';
 if(entry.key!==enemyKey){
  entry.t.enemies=entry.t.enemies.filter(enemy=>enemy!==entry.en);
  (trial.tiles[enemyKey].enemies??=[]).push(entry.en);
 }
 const plan=World.activationStart(trial,entry.en,{choices:{[effect.ability]:effect.targetId},activationPlan:value=>value});
 const declared=plan?.effects?.find(row=>row.ability===effect.ability);
 const expected=rule.sourceId==='E096'?declared?.options?.find(option=>option.id==='damage')?.effects[0]:declared;
 return isDeepStrictEqual(expected,effect);
}

function offer(game,witness,plays,immediateEnemy,toll={}){
 const {victim,enemyId,enemyKey,hitId,route,command,damage}=witness;
 if(!Number.isSafeInteger(damage)||damage<=0||typeof hitId!=='string'||hitId.length>300||typeof enemyId!=='string'||
    !World.S.canEnemyTarget(game,victim)||!game.tiles?.[enemyKey])return null;
 const entry=World.find(game,enemyId,false),printed=entry&&World.C.get(World.enemyId(entry.en));
 if(!printed||entry.en.roomEnemyId3301!==enemyId)return null;
 const trial=structuredClone(game),source={enemy:entry.en,key:entry.key,printed};
 if(witness.directEffect){
  if(!tollHit(game,source,witness,toll,immediateEnemy))return null;
 }else{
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
 }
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
