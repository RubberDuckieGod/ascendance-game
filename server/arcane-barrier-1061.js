'use strict';

const {randomInt}=require('node:crypto');
const Barrier=require('../public/arcane-barrier-1061.js');
const World=require('../public/enemy-world-v1074.js');
const {hitFromActivation}=require('./dragonfire-counter-1061.js');
const {enemyEntryRoute}=require('./dragonfire-overwatch-1061.js');
const {commandedAttack}=require('./steel-longsword-riposte-1061.js');
const points=value=>Number.isSafeInteger(value)&&value>=0;
const visible=tile=>!!tile&&tile.revealed!==false&&!tile.unrevealed&&!tile.faceDown;

function offer(game,witness,{immediateEnemy,plays=[],otherReactions=[],priorPosition}={}){
 const {defender,enemyId,enemyKey,hitId,route,command,cardUid}=witness;
 if(typeof enemyId!=='string'||typeof hitId!=='string'||hitId.length>300||typeof cardUid!=='string'||
    !World.S.canEnemyTarget(game,defender)||!visible(game.tiles?.[enemyKey]))return null;
 const entry=World.find(game,enemyId,false),printed=entry&&World.C.get(World.enemyId(entry.en));
 if(!printed||entry.en.roomEnemyId3301!==enemyId)return null;
 const source={enemy:entry.en,key:entry.key,printed},trial=structuredClone(game);
 let ordered;
 if(command!==undefined){
  if(route!==undefined||!command||typeof command!=='object')return null;
  ordered=commandedAttack(game,trial,source,defender,{...witness,heroKey:World.key(World.S.position(game,defender))},immediateEnemy);
  if(!ordered)return null;
 }else if(immediateEnemy&&immediateEnemy!==enemyId||!hitFromActivation(game,source,hitId,!!immediateEnemy)||
    (route===undefined?entry.key!==enemyKey:enemyEntryRoute(game,enemyId,route)?.at(-1)!==enemyKey))return null;
 if(!applyPriorArcaneReactions(trial,[...plays,...otherReactions],priorPosition))return null;
 const result=Barrier.offer(trial,defender,cardUid);
 if(!result)return null;
 const context=World.context(game,entry.en),distance=World.B.distance(context,enemyKey,result.origin);
 if(distance>World.B.attackRange(context,context.enemy,enemyKey,result.origin,distance,
   Math.max(Number(context.enemy.range)||0,Number(ordered?.range)||0)))return null;
 return {...result,enemyId,enemyKey,hitId};
}

function applyPriorArcaneReactions(game,reactions,priorPosition){
 const caster=World.S.body(game,Barrier.hero);
 if(!caster)return false;
 for(const {cardUid,cost=1,moveCost=0,staffEncounter,wandEncounter,tileKey,drawUid,target,stasis} of reactions){
  const index=caster.hand.findIndex(card=>card.uid===cardUid);
  if(index<0)return false;
  caster.actions-=cost+moveCost;
  (caster.discard??=[]).push(caster.hand.splice(index,1)[0]);
  if(staffEncounter)caster.apprenticeStaffUsedEncounter32611=staffEncounter;
  if(wandEncounter)caster[Barrier.wandUseField]=wandEncounter;
  if(drawUid){
   const draw=caster.deck?.findIndex(card=>card.uid===drawUid)??-1;
   if(draw>=0)caster.hand.push(caster.deck.splice(draw,1)[0]);
  }
  if(tileKey){
   const [x,y]=tileKey.split(',').map(Number);
   Object.assign(World.S.position(game,Barrier.hero),{x,y});
  }
  if(stasis){
   const unit=World.S.body(game,target);
   unit.temporalStasis33611=stasis;unit.hp=1;unit.actions=0;
   Object.assign(World.S.position(game,target),{x:9999,y:9999});
  }
 }
 if(priorPosition){
  const [x,y]=priorPosition.split(',').map(Number);
  Object.assign(World.S.position(game,Barrier.hero),{x,y});
 }
 return true;
}

function settle(game,play,witness,{immediate=false,prior=[],ignitions=[],priorSundering=[],withRules=(_,apply)=>apply(),random=()=>randomInt(6)/6,onRetaliation}={}){
 const {resolved,enemyHp,heroHp}=witness,source=World.find(game,play.enemyId,false);
 if(!source||witness.hitId!==play.hitId||typeof resolved!=='boolean'||!points(heroHp)||
    heroHp>Math.max(World.S.maxHp(game,Barrier.hero),Number(World.S.body(game,Barrier.hero)?.hp)||0)||
    ((!resolved||!play.arcane)?enemyHp!==null:enemyHp!==null&&(!points(enemyHp)||enemyHp<=0||enemyHp>source.en.hp)))return null;
 let retaliation=null;
 if(enemyHp!==null){
  const trial=structuredClone(game),entry=World.find(trial,play.enemyId,false),actor=World.S.body(trial,Barrier.hero);
  if(!immediate)trial.phase='World Phase';
  actor.hp=heroHp;
  entry.en.hp=enemyHp;
  if(entry.key!==play.enemyKey){
   entry.t.enemies=entry.t.enemies.filter(enemy=>enemy!==entry.en);
   (trial.tiles[play.enemyKey].enemies??=[]).push(entry.en);
  }
  const vampiricTurn=play.hitId.slice(0,play.hitId.lastIndexOf('/'));
  for(const use of priorSundering)World.rememberSteelDamage(trial,{sunderingBlow:use});
  for(const use of prior)if(use.vampiric)World.rememberVampiricBrace(trial,{hero:Barrier.hero,effects:use.vampiric.effects});
  const protections=ignitions.concat(prior.filter(use=>use.deepWounds).map(use=>({enemyId:use.enemyId,...use.deepWounds})));
  for(const {enemyId,applied,wardSpent,zeal} of protections){
   if(enemyId!==play.enemyId)continue;
   if(wardSpent)World.S.remove(entry.en,'Ward');
   if(zeal)((entry.en.enemyState1074??={}).receipts??={}).Zeal=zeal;
   if(applied&&!World.S.has(entry.en,'Bleeding'))(entry.en.conditions??=[]).push('Bleeding');
  }
  retaliation=withRules(trial,()=>Barrier.retaliate(trial,entry.en,play,{vampiricTurn,deepWounds:true,random}));
  if(retaliation?.damage>0&&retaliation.hpAfter>0)onRetaliation?.(trial,entry.en,retaliation,vampiricTurn);
 }
 const receipt={cardUid:play.cardUid,defender:play.defender,enemyId:play.enemyId,hitId:play.hitId,resolved,retaliation,
  ...Barrier.discountReceipt(play)};
 return {receipt,requiresAbsent:resolved&&play.arcane&&enemyHp===null};
}

module.exports={offer,settle,applyPriorArcaneReactions};
