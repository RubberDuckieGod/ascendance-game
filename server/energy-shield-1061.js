'use strict';

const {isDeepStrictEqual}=require('node:util');
const rule=require('../public/energy-shield-1061.js');
const W=require('../public/enemy-world-v1074.js');
const {attackWitness}=require('./dodge-roll-1061.js');
const {verifyTollDamage}=require('./phase-shift-1061.js');

function offer(game,request,{immediateEnemy,redirect,spent=0}={}){
 const {target,damage,roll,cardUid,enemyId,hitId}=request;
 if(typeof cardUid!=='string'||!Number.isSafeInteger(roll)||roll<1||roll>6)return null;
 const witness=attackWitness(game,request,target,immediateEnemy,redirect);
 if(!witness)return null;
 const {trial,enemy,context,distance,attacks}=witness,S=W.S;
 const reaction=rule.offer(trial,target,damage,cardUid,{spent});
 if(!reaction||reaction.location!==request.location)return null;
 const ranged=W.B.attackKind(context.enemy,distance)==='ranged';
 const statusAttack=Number(S.has(enemy,'Inspired'))-Number(S.has(enemy,'Staggered'))-Number(S.has(enemy,'Weakened'));
 const maximum=Math.max(1,...attacks.map(attack=>roll+Math.max(0,Number(context.enemy.attack)+statusAttack+S.attackModifier(enemy)+
  Number(enemy.encounterFirstAttack1070||0)+Number(W.attackMods(trial,enemy,target,{...attack,preview:true,isAttack:true,
   ranged,melee:!ranged}).attackBonus||0)+Number(attack.attackBonus||0))));
 if(damage>maximum||!S.heroDamage(trial,target,damage,{isAttack:true,rangedAttack:ranged,meleeAttack:!ranged,
   damageType:W.enemyAttackDamageType1061(enemy,attacks[0]),armorSuppressed:W.heroEffects(trial,target,'suppressDefense').length>0}))return null;
 return {...reaction,enemyId,hitId};
}

function offerToll(game,request,{spent=0,redirect,redirectCost=0,aegis=false,withRules=(_,apply)=>apply()}={}){
 const {directEffect,target,cardUid,damage,location}=request,S=W.S;
 if(game.campaign?.currentQuest!=='Q051'||directEffect?.ability!=='E097.DrowningToll'||
    directEffect.type!=='damage'||directEffect.unavoidable||!W.party(game).includes(target))return null;
 const heroHp=S.body(game,target)?.hp;
 const toll=verifyTollDamage(game,{...request,heroHp},{hero:target,redirect,redirectCost,aegis,useAuthoredTarget:true});
 if(!toll||toll.damage!==damage)return null;
 const reaction=rule.offer(toll.trial,target,damage,cardUid,{spent});
 if(!reaction||reaction.location!==location||
    !withRules(toll.trial,()=>S.heroDamage(toll.trial,target,damage,toll.damageOptions)))return null;
 return {...reaction,...toll.receipt};
}

function validate(job,before,next,{immediate=false}={}){
 const plays=job?.energyShieldPlays1061||new Map();
 if(!isDeepStrictEqual(next[rule.proofField]||{},Object.fromEntries(plays)))
  return 'The Enemy job must include the exact approved Energy Shield reactions.';
 if(!plays.size)return null;
 const prior=W.S.body(before,rule.hero),unit=W.S.body(next,rule.hero);
 const mayReshuffle=!immediate&&next.round>before.round&&(prior.deck?.length||0)<=5;
 const remaining=[...(unit?.hand||[]),...(unit?.deck||[])];
 const cards=mayReshuffle?[...remaining,...(unit?.discard||[])]:unit?.discard||[];
 for(const {cardUid} of plays.values()){
  const original=prior.hand.find(card=>card.uid===cardUid&&card.id===rule.cardId);
  const copies=cards.filter(card=>card.uid===cardUid);
  if(!original||copies.length!==1||!isDeepStrictEqual(copies[0],original)||
     !mayReshuffle&&remaining.some(card=>card.uid===cardUid))return 'Mira must discard the approved physical Energy Shield.';
 }
 if((immediate||next.round===before.round)&&Number(unit?.actions)>Number(prior.actions)-plays.size*rule.cost)
  return 'Mira must pay the approved Energy Shield Actions.';
 delete next[rule.proofField];
 return null;
}
module.exports={offer,offerToll,validate};
