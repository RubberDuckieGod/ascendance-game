'use strict';

const World=require('../public/enemy-world-v1074.js');
const Status=require('../public/status-rules-33627.js');
const Healing=require('../public/healing-summons-rules-33627.js');
const Bloodletter=require('./bloodletter-axe-1061.js');
const {hitFromActivation}=require('./dragonfire-counter-1061.js');
const {enemyEntryRoute}=require('./dragonfire-overwatch-1061.js');

const points=value=>Number.isSafeInteger(value)&&value>=0;
const locationKey=value=>typeof value==='string'&&/^-?\d+,-?\d+$/.test(value)&&value.length<=32;
const revealed=tile=>!!tile&&tile.revealed!==false&&!tile.unrevealed&&!tile.faceDown;

function indexedEnemy(g,id){
 if(typeof id!=='string'||!id||id.length>200)return null;
 let found;
 for(const [key,tile] of Object.entries(g.tiles||{}))for(const enemy of tile?.enemies||[]){
  if(enemy?.roomEnemyId3301!==id)continue;
  if(found)return null;
  found={enemy,key};
 }
 if(!found||!points(found.enemy.hp)||found.enemy.hp===0)return null;
 const printedId=World.enemyId(found.enemy);
 return Object.hasOwn(World.C.byId,printedId)?{...found,printed:World.C.byId[printedId]}:null;
}

function replay(g,hero,data,attacker,kind,damageType,options){
 const {enemyId,heroHpAfter,heroKey,enemyKey,enemyHpBefore,enemyHpAfter,beforeState,heroConditions,enemyConditions}=data;
 if(!locationKey(heroKey)||!locationKey(enemyKey)||!Object.hasOwn(g.tiles,heroKey)||!Object.hasOwn(g.tiles,enemyKey)||
    !revealed(g.tiles[heroKey])||!revealed(g.tiles[enemyKey]))return {error:`${kind} requires the current revealed locations of its defender and attacker.`};

 const target=attacker.enemy;
 const enemyMax=Math.max(target.hp,Number(target.max||0),Number(target.maxHp||0),Number(attacker.printed.maxHp??attacker.printed.hp??0));
 if(!points(enemyHpBefore)||enemyHpBefore===0||enemyHpBefore>enemyMax||!points(enemyHpAfter)||enemyHpAfter>enemyHpBefore||
    !beforeState||typeof beforeState!=='object'||Array.isArray(beforeState)||!Array.isArray(heroConditions)||!Array.isArray(enemyConditions)){
  return {error:`${kind} needs the current Enemy Health and defense checkpoint.`};
 }

 const trial=structuredClone(g);
 if(!options.immediate&&!options.direct)trial.phase='World Phase';
 for(const use of options.priorSteelDamage||[])World.rememberSteelDamage(trial,use);
 const {enemy,key}=indexedEnemy(trial,enemyId);
 enemy.hp=enemyHpBefore;
 enemy.enemyState1074=structuredClone(beforeState);
 enemy.conditions=structuredClone(enemyConditions);
 if(key!==enemyKey){
  trial.tiles[key].enemies=trial.tiles[key].enemies.filter(unit=>unit!==enemy);
  (trial.tiles[enemyKey].enemies??=[]).push(enemy);
 }
 const body=Status.body(trial,hero),position=Status.position(trial,hero),[x,y]=heroKey.split(',').map(Number);
 if(!position)return {error:`${kind} requires the defender’s current position.`};
 body.hp=heroHpAfter;
 body.conditions=structuredClone(heroConditions);
 Object.assign(position,{x,y});
 if(kind==='Shield Bash'&&Status.actionError(body,{duringTurn:false}))return {error:'This Hero cannot use Shield Bash while Stunned.'};

 const withRules=options.withRules||((_,apply)=>apply());
 const sundering=options.sunderingBlow&&World.steelBattleAxe(trial,hero);
 const hit={isAttack:false,weaponAttack:false,attackerId:hero,attackerKind:'hero',damageType,
  ...(sundering?{eventId:options.steelEventId}:{})};
 const replayed=withRules(trial,()=>Bloodletter.damage(trial,enemy,hero,data.deepWoundsRolls1061,
  bloodletterOptions=>World.damageEnemy(trial,enemy,1,hit,{...bloodletterOptions,
   ...(sundering?{sunderingBlow:true}:{})})));
 if(replayed.error)return replayed;
 const {result:damage,proof:deepWounds}=replayed;
 if(enemy.hp!==enemyHpAfter||damage.damage!==enemyHpBefore-enemyHpAfter)return {error:`${kind} must resolve exactly one ${damageType} damage through the attacker’s defenses.`};

 const credited=damage.defeated&&!target.noXp1074&&!target.noLoot1074;
 const verdict={hero,enemyId,defeated:damage.defeated,credited,reward:{used:false,heal:0,encounter:null},
  ...(deepWounds?{deepWounds}:{}),...(damage.sunderingBlow?{sunderingBlow:damage.sunderingBlow}:{})};
 if(!credited)return {trial,enemy,verdict};
 const encounter=options.encounter?options.encounter(g,target):Healing.divineResolveEncounter(g,target);
 const uses=new Set([...(Array.isArray(g.divineResolve1061)?g.divineResolve1061:[]),...(Array.isArray(options.priorUses)?options.priorUses:[])]);
 if(!encounter||uses.has(encounter))return {trial,enemy,verdict};
 trial.divineResolve1061=[...uses];
 const heal=withRules(trial,()=>Healing.divineResolve(trial,hero,enemy,{encounter,actor:hero}));
 if(trial.divineResolve1061.includes(encounter))verdict.reward={used:true,heal,encounter};
 return {trial,enemy,verdict};
}

function verify(g,hero,data={},options={}){
 if(!g?.tiles||!data||typeof data!=='object')return {error:'Shield Bash requires the current room and Attack checkpoint.'};
 const {enemyId,turnId,activeEnemyId,heroHpBefore,heroHpAfter,heroKey,enemyKey}=data;
 if(!Healing.alive(g,hero)||g.equipped?.[hero]?.Shield!=='EQ080')return {error:'Shield Bash requires a living Hero wearing Spiked Shield.'};
 const attacker=indexedEnemy(g,enemyId);
 const active=activeEnemyId===enemyId?attacker:indexedEnemy(g,activeEnemyId);
 if(!attacker||!active||options.activeEnemyId&&activeEnemyId!==options.activeEnemyId)return {error:'Shield Bash requires the indexed attacker and current Enemy turn.'};

 const phaseToken=options.phaseToken||World.phaseToken(g);
 const prefix=phaseToken+':'+World.uid(g,active.enemy)+':';
 const suffix=typeof turnId==='string'&&turnId.startsWith(prefix)?turnId.slice(prefix.length):'';
 const serial=Number(suffix),prior=Number(active.enemy.enemyState1074?.activationSerial||0);
 // A Last Stand can start during the current phase and grant the Goblin King a second activation.
 const activations=!options.immediate&&active.printed.id==='E032'?2:1;
 if(!/^[1-9]\d*$/.test(suffix)||!points(serial)||!points(prior)||serial<=prior||serial>prior+activations){
  return {error:'Shield Bash requires a turn from the current Enemy activation.'};
 }
 const heroMax=Math.max(Status.maxHp(g,hero),Number(Status.body(g,hero).hp));
 if(!points(heroHpBefore)||heroHpBefore===0||heroHpBefore>heroMax||heroHpBefore!==heroHpAfter){
  return {error:'Shield Bash only follows a blocked Attack that leaves the Hero’s Health unchanged.'};
 }

 const result=replay(g,hero,data,attacker,'Shield Bash','Physical',{
  ...options,steelEventId:`shield-bash:${turnId}:${hero}`,
 });
 if(result.error)return result;
 const {trial,enemy,verdict}=result,choices=[];
 if(!verdict.defeated&&heroKey===enemyKey&&Status.body(trial,hero).hp>0&&!Status.has(enemy,'Immovable')&&
    World.A.forcedMoveAllowed(World.context(trial,enemy,{forcedMove:{byHero:true}})).allowed){
  for(const edge of World.edges(trial,enemyKey))if(!edge.blocked&&!edge.fractured&&revealed(trial.tiles[edge.key])){
   choices.push({id:edge.key,label:trial.tiles[edge.key].name||edge.key});
  }
 }
 return {turnId,...verdict,options:choices};
}

function verifyReprisal(g,hero,data={},options={}){
 if(!g?.tiles||!data||typeof data!=='object')return {error:'Static Reprisal requires the current room and damage checkpoint.'};
 const {enemyId,round,heroHpBefore,heroHpAfter}=data,body=Status.body(g,hero);
 if(!body||!World.party(g).includes(hero)||g.equipped?.[hero]?.Armor!=='EQ090')return {error:'Static Reprisal requires a Hero wearing Stormwoven Mail.'};
 const attacker=indexedEnemy(g,enemyId);
 if(!attacker||!points(round)||round<1||round!==Number(g.round))return {error:'Static Reprisal requires the original Enemy in the current room Round.'};
 const heroMax=Math.max(Status.maxHp(g,hero),Number(body.hp));
 if(!points(heroHpBefore)||!points(heroHpAfter)||heroHpBefore>heroMax||heroHpAfter>=heroHpBefore){
  return {error:'Static Reprisal requires an Enemy to actually damage the Hero.'};
 }
 const result=replay(g,hero,data,attacker,'Static Reprisal','Lightning',{
  ...options,steelEventId:`stormwoven:${World.phaseToken(g)}:${hero}:${enemyId}`,
 });
 if(result.error)return result;
 const {enemyKey,heroKey,hitId,route,enemyHpBefore,enemyHpAfter}=data;
 if(options.onLightning&&enemyHpBefore>enemyHpAfter)
  options.onLightning(result.trial,result.enemy,{damage:enemyHpBefore-enemyHpAfter});
 if(options.onRetaliation&&enemyHpAfter>0&&enemyHpBefore>enemyHpAfter&&heroKey===enemyKey&&
    heroKey===World.key(Status.position(g,hero))&&typeof hitId==='string'&&hitId.length<=300&&
    hitFromActivation(g,attacker,hitId,false)){
  const origin=route===undefined?(attacker.key===enemyKey?[enemyKey]:null):enemyEntryRoute(g,enemyId,route);
  const turn=hitId.slice(0,hitId.lastIndexOf('/'));
  if(origin?.at(-1)===enemyKey&&data.beforeState.activationToken===turn)
   options.onRetaliation(result.trial,result.enemy,{hpBefore:enemyHpBefore,turn,movedBefore:origin.length-1});
 }
 return {round,...result.verdict};
}

module.exports={verify,verifyReprisal};
