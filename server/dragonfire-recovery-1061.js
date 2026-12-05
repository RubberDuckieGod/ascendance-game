'use strict';

const World=require('../public/enemy-world-v1074.js');
const ability='E005.TribalBlessing';
const points=value=>Number.isSafeInteger(value)&&value>=0;
const invalid=()=>({error:'The reported recovery does not match the current Tribal Blessing on the Ember target.'});

function settle(game,approved,witness,prior=[]){
 if(!approved||!witness||approved.receipt?.eventId!==witness.eventId||approved.targetId!==witness.targetId||
    approved.targetId===witness.sourceId||witness.ability!==ability||!points(approved.afterHp)||approved.afterHp===0)return invalid();
 const trial=structuredClone(game);
 const source=World.find(trial,witness.sourceId,false),target=World.find(trial,witness.targetId,false);
 if(!source||source.en.roomEnemyId3301!==witness.sourceId||World.enemyId(source.en)!=='E005'||
    !target||target.en.roomEnemyId3301!==witness.targetId||source.key!==target.key||target.key!==witness.tileKey||
    source.t.enemies.indexOf(source.en)<=target.t.enemies.indexOf(target.en))return invalid();
 // In this bounded case the recipient and a later healer began the phase in the same Location.
 const serial=Number(source.en.enemyState1074?.activationSerial||0);
 const activationToken=World.phaseToken(trial)+':'+source.uid+':'+(serial+1);
 if(!points(serial)||witness.activationToken!==activationToken||prior.some(recovery=>recovery.activationToken===activationToken))return invalid();
 const limit=prior.at(-1)?.afterHp??approved.afterHp;
 if(!points(witness.beforeHp)||witness.beforeHp===0||witness.beforeHp>limit||
    !points(witness.afterHp)||witness.afterHp<=witness.beforeHp)return invalid();
 target.en.hp=witness.beforeHp;
 (source.en.enemyState1074??={}).activationToken=activationToken;
 trial.phase='World Phase';
 const plan=World.A.activationStart(World.context(trial,source.en));
 const heal=plan.effects.find(effect=>effect.type==='heal'&&effect.ability===ability&&effect.sourceUid===source.uid&&
  effect.targetUid===target.uid&&effect.activationToken===activationToken);
 if(!heal||!World.apply(trial,heal)||Number(target.en.hp)!==witness.afterHp)return invalid();
 return {eventId:witness.eventId,sourceId:witness.sourceId,targetId:witness.targetId,activationToken,
  beforeHp:witness.beforeHp,afterHp:witness.afterHp};
}

function healthLimit(next,proof,recoveries=[]){
 let limit=proof.afterHp;
 for(const recovery of recoveries){
  if(recovery.eventId!==proof.receipt.eventId||recovery.targetId!==proof.targetId)continue;
  const source=World.find(next,recovery.sourceId);
  if(source?.en.roomEnemyId3301!==recovery.sourceId||World.enemyId(source.en)!=='E005'||
     source.en.enemyState1074?.receipts?.activationStart!==recovery.activationToken)continue;
  if(recovery.beforeHp<=limit)limit=recovery.afterHp;
 }
 return limit;
}

module.exports={settle,healthLimit};
