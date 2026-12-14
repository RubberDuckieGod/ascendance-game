'use strict';

const World=require('../public/enemy-world-v1074.js');
const Status=require('../public/status-rules-33627.js');
const {hitFromActivation}=require('./dragonfire-counter-1061.js');
const {enemyEntryRoute}=require('./dragonfire-overwatch-1061.js');

const record=value=>!!value&&typeof value==='object'&&!Array.isArray(value);
const points=value=>Number.isSafeInteger(value)&&value>=0;
const identifier=value=>typeof value==='string'&&value.length>0&&value.length<=300;
const activationToken=hitId=>hitId.slice(0,hitId.lastIndexOf('/'));
const revealed=tile=>tile&&tile.revealed!==false&&!tile.unrevealed&&!tile.faceDown;

function actor(game,roomId){
 const found=identifier(roomId)&&World.find(game,roomId,false);
 if(!found||found.en.roomEnemyId3301!==roomId)return null;
 const {en:enemy,key,t,uid}=found;
 return {enemy,key,t,uid,printed:World.C.byId[World.enemyId(enemy)]};
}

function legalPosition(game,enemy,key,route){
 return revealed(game.tiles[key])&&(route===undefined?enemy.key===key:
  enemyEntryRoute(game,enemy.enemy.roomEnemyId3301,route)?.at(-1)===key);
}

function position(game,target,key){
 if(target.key===key)return;
 target.t.enemies=target.t.enemies.filter(row=>row!==target.enemy);
 (game.tiles[key].enemies??=[]).push(target.enemy);
}

function commandedAttack(game,trial,attacker,hero,hit,immediateEnemyId){
 const {sourceId,sourceKey,sourceRoute,attackerFrom,attackerRoute,ability}=hit.command;
 const commander=actor(game,sourceId),immediate=immediateEnemyId!==null;
 if(!commander?.printed||sourceId===hit.enemyId||!identifier(ability)||
    immediate&&sourceId!==immediateEnemyId||!hitFromActivation(game,commander,hit.hitId,immediate)||
    Status.actionError(commander.enemy,{duringTurn:true})||
    !legalPosition(game,commander,sourceKey,sourceRoute)||!legalPosition(game,attacker,attackerFrom,attackerRoute))return false;

 const trialCommander=actor(trial,sourceId),trialAttacker=actor(trial,hit.enemyId);
 position(trial,trialCommander,sourceKey);
 position(trial,trialAttacker,attackerFrom);
 const context=World.context(trial,trialCommander.enemy,{activationToken:activationToken(hit.hitId)});
 const isOrder=effect=>effect.type==='immediateAttack'&&effect.ability===ability&&effect.sourceUid===trialCommander.uid&&
  effect.attackerUid===trialAttacker.uid&&effect.targetId===hero;
 const plan=[World.A.activationStart(context),World.A.actionPlan(context,World.B.chooseTarget(context))]
  .find(candidate=>candidate.effects.some(isOrder));
 if(!plan)return false;
 for(const effect of plan.effects.slice(0,plan.effects.findIndex(isOrder))){
  if(effect.type==='moveEnemy'&&effect.targetUid===trialAttacker.uid&&effect.ability===ability&&!World.apply(trial,effect))return false;
 }
 return World.find(trial,trialAttacker.enemy,false)?.key===hit.enemyKey&&plan.effects.find(isOrder);
}

function commandedAttackerCheckpoint(game,target,state,immediate){
 const prior=target.enemy.enemyState1074||{},oldSerial=prior.activationSerial??0,serial=state.activationSerial??0;
 if(serial===oldSerial)return (state.activationToken??null)===(prior.activationToken??null);
 return !immediate&&identifier(state.activationToken)&&state.activationToken.endsWith(':'+serial)&&
  hitFromActivation(game,target,state.activationToken+'/1',false);
}

function verify(game,hero,hit,{withRules=(_,apply)=>apply(),immediateEnemyId=null,duelist=false,allowDragonfire=true,finalBellEffect=null,matronVeinEffect=null}={}){
 const immediate=immediateEnemyId!==null;
 const {enemyId,enemyKey,enemyHpBefore,hitId,heroHpBefore,heroHpAfter,route,beforeState,heroConditions,enemyConditions,command,heroActionsBefore,attackOnlyActions}=hit||{};
 const source=actor(game,enemyId);
 if(!source?.printed||!identifier(hitId)||World.B.attackKind(source.printed,0)==='ranged'){
  return {error:'Riposte needs the original attacker’s current melee turn.'};
 }
 if(command===undefined){
  if(immediate&&immediateEnemyId!==enemyId||!hitFromActivation(game,source,hitId,immediate))
   return {error:'Riposte needs the original attacker’s current melee turn.'};
 }else if(!record(command)||route!==undefined){
  return {error:'Riposte needs the original Enemy command and its exact attacker.'};
 }

 const unit=Status.body(game,hero),max=unit&&Math.max(Number(unit.hp),Status.maxHp(game,hero));
 const correctDamage=duelist?hit.attackResolved===true&&points(heroHpAfter)&&heroHpAfter>0&&heroHpAfter<=heroHpBefore:
  heroHpBefore===heroHpAfter;
 if(!World.party(game).includes(hero)||!points(heroHpBefore)||heroHpBefore===0||heroHpBefore>max||
    !correctDamage||hit.melee!==true||enemyKey!==World.key(Status.position(game,hero))){
  return {error:duelist?'Riposte Master requires a resolved melee Attack in the living Hero’s Location.':
   'Riposte requires a resolved melee Attack that dealt no damage in the Hero’s Location.'};
 }
 if(duelist&&(!points(heroActionsBefore)||!points(attackOnlyActions)||heroActionsBefore-attackOnlyActions<1||
    heroActionsBefore>Number(unit.actions)||attackOnlyActions!==Number(unit.attackOnlyActions||0))){
  return {error:'Riposte Master needs one saved general Action.'};
 }
 if(command===undefined&&!legalPosition(game,source,enemyKey,route)){
  return {error:'Riposte requires the original Enemy’s valid entry into the Hero’s Location.'};
 }
 const maxEnemy=Math.max(Number(source.enemy.hp),Number(source.enemy.max||0),Number(source.enemy.maxHp||0),Number(source.printed.hp||0));
 const token=activationToken(hitId),serial=Number(token.split(':').at(-1));
 // The paid final Bell Lock grants exactly one Attack without advancing the Enemy’s activation serial.
 const finalBellLock=World.paidQ051FinalBellAttack(game,source.enemy,finalBellEffect);
 const beforeSerial=finalBellLock?source.enemy.enemyState1074?.activationSerial:serial;
 const current=record(beforeState)&&(command?commandedAttackerCheckpoint(game,source,beforeState,immediate):
  beforeState.activationSerial===beforeSerial&&beforeState.activationToken===token&&(!finalBellLock||hitId===token+'/1'));
 if(!points(enemyHpBefore)||enemyHpBefore===0||enemyHpBefore>maxEnemy||!current||
    !Array.isArray(heroConditions)||!Array.isArray(enemyConditions)){
  return {error:'Riposte needs the existing Enemy Health and activation checkpoint.'};
 }

 const trial=structuredClone(game),target=actor(trial,enemyId),enemy=target.enemy,defender=Status.body(trial,hero);
 if(!immediate)trial.phase='World Phase';
 if(command){
  if(!commandedAttack(game,trial,source,hero,hit,immediateEnemyId))
   return {error:'Riposte requires a current Enemy command that actually grants this melee Attack.'};
 }else position(trial,target,enemyKey);
 Object.assign(defender,{hp:heroHpAfter,conditions:structuredClone(heroConditions)});
 if(duelist)defender.actions=heroActionsBefore;
 Object.assign(enemy,{hp:enemyHpBefore,conditions:structuredClone(enemyConditions),enemyState1074:structuredClone(beforeState)});
 const resolve=duelist?World.duelistRapierRiposte:World.steelLongswordRiposte;
 const result=withRules(trial,()=>resolve(trial,hero,enemy,hit,{immediate,finalBellEffect,matronVeinEffect,dragonfireAttack:allowDragonfire}));
 if(!result)return {error:duelist?'Riposte Master requires the equipped Duelist’s Rapier and an unused Reaction this Round.':
  'Riposte requires an eligible Hero wearing Steel Longsword with an unused Riposte this round.'};
 return {...result,credited:result.defeated&&!source.enemy.noXp1074&&!source.enemy.noLoot1074&&!source.enemy._killOwner32521};
}

module.exports={verify,commandedAttack};
