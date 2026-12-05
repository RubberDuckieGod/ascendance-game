'use strict';

const Shift=require('../public/phase-shift-1061.js');
const W=require('../public/enemy-world-v1074.js');
const H=require('../public/healing-summons-rules-33627.js');
const {hitFromActivation}=require('./dragonfire-counter-1061.js');
const {enemyEntryRoute}=require('./dragonfire-overwatch-1061.js');
const {commandedAttack}=require('./steel-longsword-riposte-1061.js');
const {applyPriorArcaneReactions}=require('./arcane-barrier-1061.js');

function offer(game,witness,{immediateEnemy,prior=[],position,blink,redirect,withRules}={}){
 const {cardUid,enemyId,enemyKey,hitId,damage,roll,route,command,heroHp}=witness;
 if(typeof cardUid!=='string'||typeof enemyId!=='string'||typeof hitId!=='string'||hitId.length>300||
    !Number.isSafeInteger(roll)||roll<1||roll>6||!Number.isSafeInteger(heroHp)||heroHp<1)return null;
 const trial=structuredClone(game),entry=W.find(trial,enemyId,false),printed=entry&&W.C.get(W.enemyId(entry.en));
 if(!printed||entry.en.roomEnemyId3301!==enemyId||!trial.tiles[enemyKey]||W.S.actionError(entry.en,{duringTurn:true}))return null;
 if(!immediateEnemy)trial.phase='World Phase';
 if(!applyPriorArcaneReactions(trial,prior,position))return null;
 const unit=W.S.body(trial,Shift.hero);
 const heroKey=W.key(W.S.position(trial,Shift.hero)),source={enemy:entry.en,key:entry.key,printed};
 if(witness.from!==heroKey||heroHp>Math.max(W.S.maxHp(trial,Shift.hero),Number(unit.hp))||!W.S.canEnemyTarget(trial,Shift.hero))return null;
 unit.hp=heroHp;
 let ordered;
 if(command!==undefined){
  if(route!==undefined||!command||typeof command!=='object')return null;
  ordered=commandedAttack(game,trial,source,Shift.hero,{...witness,heroKey},immediateEnemy);
  if(!ordered)return null;
 }else{
  if(immediateEnemy&&immediateEnemy!==enemyId||!hitFromActivation(game,source,hitId,!!immediateEnemy)||
     (route===undefined?entry.key!==enemyKey:enemyEntryRoute(game,enemyId,route)?.at(-1)!==enemyKey))return null;
  if(entry.key!==enemyKey){
   entry.t.enemies=entry.t.enemies.filter(enemy=>enemy!==entry.en);
   (trial.tiles[enemyKey].enemies??=[]).push(entry.en);
  }
 }
 const context=W.context(trial,entry.en),range=Math.max(Number(context.enemy.range)||0,Number(ordered?.range)||0);
 // Blink can change target selection after the Attack has already been declared.
 const declared=blink?{...context,heroes:context.heroes.map(hero=>hero.id===Shift.hero?{...hero,key:blink.from}:hero)}:context;
 if(!ordered&&!W.A.actionPlan(declared,W.B.chooseTarget(declared)).attacks.some(attack=>
  attack.targetId===Shift.hero||redirect?.hero===Shift.hero&&attack.targetId===redirect.victim))return null;
 const distance=W.B.distance(context,enemyKey,heroKey),inRange=(tileKey,current=context)=>{
  const steps=W.B.distance(current,enemyKey,tileKey);
  return steps<=range&&steps<=W.B.attackRange(current,current.enemy,enemyKey,tileKey,steps,range);
 };
 if(!inRange(heroKey))return null;
 const ranged=W.B.attackKind(context.enemy,distance)==='ranged',melee=!ranged;
 const mods=W.attackMods(trial,entry.en,Shift.hero,{preview:true,isAttack:true,ranged,melee});
 const statusAttack=Number(W.S.has(entry.en,'Inspired'))-Number(W.S.has(entry.en,'Staggered'))-Number(W.S.has(entry.en,'Weakened'));
 const attack=Math.max(0,Number(context.enemy.attack)+statusAttack+W.S.attackModifier(entry.en)+
  Number(entry.en.encounterFirstAttack1070||0)+Number(mods.attackBonus||0)+Number(ordered?.attackBonus||0));
 // Other legal defenses can reduce the declared roll before this would-suffer-damage window.
 if(damage>roll+attack)return null;
 const damageOptions={isAttack:true,rangedAttack:ranged,meleeAttack:melee,damageType:W.enemyAttackDamageType1061(entry.en,ordered),
  minimumHealth:H.aegisFloor(trial,Shift.hero),armorSuppressed:W.heroEffects(trial,Shift.hero,'suppressDefense').length>0};
 const run=withRules||((_,apply)=>apply());
 const preview=()=>{
  const incoming=structuredClone(trial);
  return run(incoming,()=>W.S.heroDamage(incoming,Shift.hero,damage,damageOptions));
 };
 const phase=Shift.offer(trial,damage,cardUid,{preview});
 if(!phase)return null;
 const settle=tileKey=>{
  const result=run(trial,()=>Shift.play(trial,phase,tileKey,{withRules:run}));
  return result&&{...result,enemyId,hitId,
   endsAttack:!!tileKey&&(!W.S.canEnemyTarget(trial,Shift.hero)||!inRange(tileKey,W.context(trial,entry.en)))};
 };
 return {phase,settle};
}

module.exports={offer};
