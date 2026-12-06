'use strict';

const {isDeepStrictEqual}=require('node:util');
const Stasis=require('../public/temporal-stasis-1061.js');
const W=require('../public/enemy-world-v1074.js');
const {hitFromActivation}=require('./dragonfire-counter-1061.js');
const {enemyEntryRoute}=require('./dragonfire-overwatch-1061.js');
const {commandedAttack}=require('./steel-longsword-riposte-1061.js');
const {applyPriorArcaneReactions}=require('./arcane-barrier-1061.js');

function exactAbility(trial,enemy,effect){
 const base=W.context(trial,enemy);
 const choices={[effect.ability]:effect.targetId};
 if(effect.ability==='E031.NaturesWrath')choices[effect.ability]=W.key(W.S.position(trial,effect.targetId));
 const ctx={...base,choices,activationToken:effect.activationToken};
 const expected=[W.A.activationStart(ctx),W.A.actionPlan(ctx,W.B.chooseTarget(ctx)),W.A.activationEnd(ctx)];
 return expected.some(result=>result?.effects?.some(row=>isDeepStrictEqual(row,effect)));
}

function offer(game,request,{immediateEnemy,prior=[],priorPosition}={}){
 const {enemyId,enemyKey,hitId,command,route,target,heroKey,cardUid,effect,before,damage,witness}=request;
 if(typeof enemyId!=='string'||request.sourceId!==enemyId||!game.tiles?.[enemyKey]||
    typeof cardUid!=='string'||!game.partyHeroes?.includes(target)||!witness||
    !Number.isSafeInteger(before)||before<1||!Number.isSafeInteger(damage)||damage<before||
    !Number.isSafeInteger(witness.amount)||witness.amount<1||witness.amount>100||
    typeof witness.type!=='string'||!(/^(physical|arcane|fire|cold|lightning|poison|radiant|shadow|nature)?$/i.test(witness.type))||
    !Array.isArray(witness.conditions)||witness.conditions.length>32||witness.conditions.some(row=>!W.S.definitions.byName[W.S.name(row)]))return null;
 const entry=W.find(game,enemyId),printed=entry&&W.C.get(W.enemyId(entry.en));
 if(!printed||entry.en.roomEnemyId3301!==enemyId)return null;
 const trial=structuredClone(game),unit=W.S.body(trial,target),source={enemy:entry.en,key:entry.key,printed};
 if(!unit||before>Number(unit.maxHp||unit.max||unit.hp)||!applyPriorArcaneReactions(trial,prior,priorPosition)||
    W.S.offBoard(unit)||heroKey!==W.key(W.S.position(trial,target)))return null;
 let ordered;
 if(command!==undefined){
  if(effect||route!==undefined||!command||typeof command!=='object')return null;
  ordered=commandedAttack(game,trial,source,target,request,immediateEnemy);
  if(!ordered)return null;
 }else if(immediateEnemy&&immediateEnemy!==enemyId||
    (!effect&&(typeof hitId!=='string'||hitId.length>300||!hitFromActivation(game,source,hitId,!!immediateEnemy)))||
    (route===undefined?entry.key!==enemyKey:enemyEntryRoute(game,enemyId,route)?.at(-1)!==enemyKey))return null;
 const moved=W.find(trial,enemyId);
 if(moved.key!==enemyKey){
  moved.t.enemies=moved.t.enemies.filter(enemy=>enemy!==moved.en);
  (trial.tiles[enemyKey].enemies??=[]).push(moved.en);
 }
 if(effect){
  const token=`${W.phaseToken(trial)}:${moved.uid}:${Number(moved.en.enemyState1074?.activationSerial||0)+1}`;
  if(effect.type!=='damage'||effect.targetId!==target||effect.sourceUid!==moved.uid||effect.unavoidable||
     effect.round!==trial.round||effect.activationToken!==token||witness.amount>effect.amount||!exactAbility(trial,moved.en,effect))return null;
 }else{
  const ctx=W.context(trial,moved.en),distance=W.B.distance(ctx,enemyKey,heroKey);
  if(distance>W.B.attackRange(ctx,ctx.enemy,enemyKey,heroKey,distance,
     Math.max(Number(ctx.enemy.range)||0,Number(ordered?.range)||0)))return null;
 }
 unit.hp=before;unit.conditions=structuredClone(witness.conditions);
 let lethal;
 W.S.damage(unit,witness.amount,{damageType:witness.type,beforeDefeat:loss=>{lethal=loss.damage;return true;}});
 if(lethal!==damage)return null;
 const plan=Stasis.option(trial,target,cardUid);
 return plan&&{...plan,stasis:Stasis.record(trial,plan),before,damage,enemyId,hitId:effect?`${effect.activationToken}:${effect.ability}:${target}`:hitId};
}

function rotCloudOffer(game,effect,triggerEncounter,cardUid,minimumHealth){
 if(effect?.type!=='damage'||effect.sourceId!=='E069'||effect.ability!==Stasis.rotCloud||effect.amount!==1||
    effect.round!==game.round||effect.unavoidable||effect.hazard||W.S.has(W.S.body(game,effect.targetId),'Guarded'))return null;
 const candidate=Stasis.option(game,effect.targetId,cardUid,triggerEncounter);
 if(!candidate)return null;
 let lethal=false;
 W.S.heroDamage(structuredClone(game),effect.targetId,effect.amount,{damageType:effect.damageType,minimumHealth,
  beforeDefeat:()=>{lethal=true;return true;}});
 return lethal?candidate:null;
}

const isRotCloudChoice=effect=>effect?.type==='choice'&&effect.sourceId===Stasis.cardId&&
 effect.ability===Stasis.ability&&effect.rotCloudStasis1061?.effect?.ability===Stasis.rotCloud;

function queueRotCloud(game,effect,{eventId,triggerEncounter,minimumHealth}={}){
 if(!eventId)return false;
 const candidate=rotCloudOffer(game,effect,triggerEncounter,undefined,minimumHealth);
 if(!candidate)return false;
 const {sourceUid,round,phaseToken,activationToken}=effect;
 const id=JSON.stringify([Stasis.ability,sourceUid,eventId,effect.targetId]);
 const pending=W.state(game).pending;
 if(pending.some(choice=>choice.id===id))return true;
 pending.push({id,type:'choice',sourceId:Stasis.cardId,ability:Stasis.ability,targetId:Stasis.hero,
  sourceUid,round,phaseToken,activationToken,rotCloudStasis1061:{effect,cardUid:candidate.cardUid,triggerEncounter,minimumHealth},
  prompt:`Rot Cloud would defeat ${effect.targetId}. Play Temporal Stasis?`,
  options:[{id:'stasis',label:`Play Temporal Stasis (${candidate.cost} Action${candidate.cost===1?'':'s'})`,effects:[]},
   {id:'decline',label:'Decline Reaction',effects:[]}]});
 return true;
}

module.exports={offer,rotCloudOffer,isRotCloudChoice,queueRotCloud};
