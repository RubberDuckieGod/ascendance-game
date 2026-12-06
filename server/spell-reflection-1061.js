'use strict';

const {randomInt}=require('node:crypto');
const {isDeepStrictEqual}=require('node:util');
const Rule=require('../public/spell-reflection-1061.js');
const W=require('../public/enemy-world-v1074.js');
const {enemyEntryRoute}=require('./dragonfire-overwatch-1061.js');
const {applyPriorArcaneReactions}=require('./arcane-barrier-1061.js');
const points=value=>Number.isSafeInteger(value)&&value>0;

function rendingClaws(game,entry,context,witness){
 const {hit}=witness,defender=context.heroes.find(hero=>hero.id===hit?.defender);
 if(W.enemyId(entry.en)!=='E028'||witness.ability!==Rule.rendingClaws||
    hit?.id!==witness.activationToken+'/1'||!defender?.targetable||
    defender.key!==witness.enemyKey||hit.heroKey!==defender.key||hit.sourceHp!==entry.en.hp||
    !points(hit.before)||!points(hit.after)||hit.after>=hit.before||
    hit.before>Math.max(defender.hp,defender.maxHp))return null;
 const damage=hit.before-hit.after;
 const mods=W.attackMods(game,entry.en,defender,{preview:true,isAttack:true,melee:true,ranged:false});
 const maximum=6+Math.max(0,Number(context.enemy.attack)+Number(mods.attackBonus||0));
 if(damage>maximum)return null;
 W.S.body(game,defender.id).hp=defender.hp=hit.after;
 return W.A.afterDamage({...context,attack:{isAttack:true,melee:true,ranged:false,damage}},defender,damage);
}

function offer(game,enemyId,witness,{immediateEnemy,prior=[],otherReactions=[],priorPosition,priorSundering=[],withRules=(_,run)=>run(),random=()=>randomInt(6)/6}={}){
 if(typeof witness.cardUid!=='string'||typeof witness.activationToken!=='string'||
    typeof witness.ability!=='string'||!Array.isArray(witness.targets)||immediateEnemy&&immediateEnemy!==enemyId)return null;
 const trial=structuredClone(game),entry=W.find(trial,enemyId,false);
 if(!entry||entry.en.roomEnemyId3301!==enemyId||!W.C.get(W.enemyId(entry.en))||
    witness.activationToken!==`${W.phaseToken(trial)}:${entry.uid}:${Number(entry.en.enemyState1074?.activationSerial||0)+1}`)return null;
 const {en}=entry;
 if(!immediateEnemy)trial.phase='World Phase';
 const statusToken=[trial.campaign?.instanceId32537||'',trial.campaign?.currentQuest||'',trial.campaign?.day||0,
  trial.round||1,'enemy',Number(en.statusEnemySerial33627||0)+1].join(':');
 const status=withRules(trial,()=>W.S.start(en,{token:statusToken,maxHp:en.max||en.maxHp,random}));
 if(!status.alive||status.stunned||W.S.has(en,'Knocked Down'))return null;
 withRules(trial,()=>W.activationStart(trial,en));
 if(entry.key!==witness.enemyKey){
  const route=enemyEntryRoute(trial,enemyId,witness.route);
  if(!route||route.at(-1)!==witness.enemyKey)return null;
  entry.t.enemies=entry.t.enemies.filter(unit=>unit!==en);
  (trial.tiles[witness.enemyKey].enemies??=[]).push(en);
 }
 if(!applyPriorArcaneReactions(trial,[...prior,...otherReactions],priorPosition))return null;
 for(const use of priorSundering)W.rememberSteelDamage(trial,{sunderingBlow:use});
 for(const play of prior)if(play.retaliation?.vampiric)
  W.rememberVampiricBrace(trial,{hero:Rule.hero,effects:play.retaliation.vampiric.effects});
 const context=W.context(trial,en);
 const plan=Object.hasOwn(witness,'hit')?rendingClaws(trial,entry,context,witness):
  W.A.actionPlan(context,W.B.chooseTarget(context));
 if(!plan)return null;
 const group=Rule.groups(trial,plan,witness.hit).find(group=>group.ability===witness.ability);
 if(!group||!isDeepStrictEqual(group.targets,witness.targets))return null;
 const proof=Rule.offer(trial,group.targets,witness.cardUid);
 if(!proof||!Rule.play(trial,proof))return null;
 W.applyPlan(trial,en,plan,{filterEffects:(_,effects)=>effects.filter(effect=>effect.ability!==group.ability)});
 const retaliation=proof.arcane?withRules(trial,()=>Rule.retaliate(trial,en,{random})):null;
 return {...proof,enemyId,sourceUid:entry.uid,ability:group.ability,activationToken:witness.activationToken,...(witness.hit?{hitId:witness.hit.id}:{}),retaliation};
}

module.exports={offer};
