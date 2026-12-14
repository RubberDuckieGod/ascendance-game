'use strict';

const {isDeepStrictEqual}=require('node:util');
const Bloodletter=require('./bloodletter-axe-1061.js');
const Channel=require('./arcane-channeling-1061.js');
const Starter=require('./starter-counter-1061.js');
const World=require('../public/enemy-world-v1074.js');
const Status=require('../public/status-rules-33627.js');
const Healing=require('../public/healing-summons-rules-33627.js');
const HeroAttack=require('../public/enemy-hero-attack-v1074.js');
const Overwatch=require('./dragonfire-overwatch-1061.js');
const Maul=require('../public/maul-of-the-mountain-1061.js');
const Apprentice=require('../public/apprentice-staff-1061.js');
const Longsword=require('../public/knights-longsword-1061.js');

const counters={
 Kael:{id:'H009-018',name:'Counter Strike',cost:0,requiresDamage:false},
 Garruk:{id:'H012-018',name:'Blood for Blood',cost:1,requiresDamage:true},
 Lucien:{id:'H015-005',name:'Riposte',cost:1,requiresDamage:false},
 Malachar:{id:'H011-018',name:'Static Reprisal',cost:1,requiresDamage:true,direct:true,range:3},
};
const rule=hero=>Object.hasOwn(counters,hero)?counters[hero]:null;
const sunhammer=(game,hero)=>World.sunhammerWielder(game,{attackerId:hero});
const carriesSteelAxe=(game,hero)=>[game.equipped?.[hero]?.Weapon,game.equipped?.[hero]?.Offhand].includes('EQ015');
const identifier=value=>typeof value==='string'&&value.length>0&&value.length<=300;
const coordinate=value=>typeof value==='string'&&value.length<=32&&/^-?\d+,-?\d+$/.test(value);
const points=value=>Number.isSafeInteger(value)&&value>=0;
const record=value=>!!value&&typeof value==='object'&&!Array.isArray(value);
const revealed=tile=>!!tile&&tile.revealed!==false&&!tile.unrevealed&&!tile.faceDown;
const lanceId='EQ033',glaiveId='EQ035',glaiveRiposteField='glaiveRiposte1061';
const lanceProofField=hero=>hero==='Lucien'?'dragonLanceRiposte1061':hero==='Garruk'?'dragonLanceBloodForBlood1061':null;
const conditionNames=rows=>rows.map(Status.name).sort();
const protectionState=unit=>(unit.conditions||[]).map(condition=>{
 const name=Status.name(condition);
 return name==='Barrier'?`${name}:${Number(condition?.remaining??2)}`:name;
}).sort();

function indexedEnemy(game,id){
 if(!identifier(id))return null;
 let found=null;
 for(const [key,tile] of Object.entries(game?.tiles||{}))for(const enemy of tile?.enemies||[]){
  if(enemy?.roomEnemyId3301!==id)continue;
  if(found)return null;
  const printed=World.C.byId[World.enemyId(enemy)];
  if(!printed||!points(enemy.hp)||enemy.hp===0)return null;
  found={enemy,key,printed};
 }
 return found;
}

function hitFromActivation(game,target,hitId,immediate){
 const sourceUid=target.enemy.enemyUid1074||target.enemy.roomEnemyId3301;
 const prefix=World.phaseToken(game)+':'+sourceUid+':';
 const suffix=hitId.startsWith(prefix)?hitId.slice(prefix.length):'';
 if(!/^[1-9]\d*\/[1-9]\d*$/.test(suffix))return false;
 const [serial,ordinal]=suffix.split('/').map(Number);
 const prior=Number(target.enemy.enemyState1074?.activationSerial||0);
 const allowed=!immediate&&target.printed.id==='E032'?2:1;
 return points(serial)&&points(ordinal)&&points(prior)&&serial>prior&&serial<=prior+allowed&&ordinal<=4;
}

function reprisalCommand(game,source,hero,hit,{commandedAttack,immediateEnemyId}){
 if(!record(hit.command)||hit.enemyRoute!==undefined||!commandedAttack||
    Status.actionError(source.enemy,{duringTurn:true}))return false;
 const trial=structuredClone(game);
 if(!immediateEnemyId)trial.phase='World Phase';
 const ordered=commandedAttack(game,trial,source,hero,hit,immediateEnemyId);
 if(!ordered)return false;
 const actor=World.find(trial,hit.enemyId,false),context=World.context(trial,actor.en);
 const distance=World.B.distance(context,hit.enemyKey,hit.heroKey);
 const range=Math.max(Number(context.enemy.range)||0,Number(ordered.range)||0);
 return Number.isFinite(distance)&&distance<=World.B.attackRange(context,context.enemy,hit.enemyKey,hit.heroKey,distance,range);
}

function reprisalDrowningToll(game,source,hero,hit,hitId,redirect){
 const {directEffect:effect,enemyKey,heroKey,heroHpBefore,heroHpAfter}=hit;
 if(effect?.ability!=='E097.DrowningToll'||!Longsword.directRule(effect)||hitId!==Longsword.directHitId(effect)||
    World.find(game,effect.sourceUid,false)?.en!==source.enemy||enemyKey!==heroKey||heroHpBefore-heroHpAfter!==effect.amount||
    Status.has(Status.body(game,hero),'Inspired'))return false;
 if(redirect&&(redirect.sourceId!==effect.sourceUid||redirect.victim!==effect.targetId||
    redirect.directAbility!==effect.ability||redirect.tile!==heroKey))return false;
 if((redirect?.hero??effect.targetId)!==hero)return false;
 const trial=structuredClone(game),row=World.find(trial,effect.sourceUid,false);
 if(row.key!==enemyKey){
  row.t.enemies=row.t.enemies.filter(enemy=>enemy!==row.en);
  (trial.tiles[enemyKey].enemies??=[]).push(row.en);
 }
 const {effects}=World.activationStart(trial,row.en,{choices:{[effect.ability]:effect.targetId},activationPlan:plan=>plan});
 if(!isDeepStrictEqual(effects.find(candidate=>candidate.ability===effect.ability&&candidate.type==='damage'),effect))return false;
 const recipient=Status.body(trial,hero);
 recipient.hp=heroHpBefore;
 Status.heroDamage(trial,hero,effect.amount,{damageType:effect.damageType,enemyEffect1061:{...effect,targetId:hero}});
 return recipient.hp===heroHpAfter;
}

function bloodForBloodDrowningToll(game,source,hit,hitId,immediate){
 const hero='Garruk',effect=hit.directEffect,body=Status.body(game,hero);
 if(game.campaign?.currentQuest!=='Q051'||source.printed.id!=='E097'||
    !Status.wearWeapon(game,hero,lanceId)||effect?.ability!=='E097.DrowningToll'||!Longsword.directRule(effect)||
    effect.targetId!==hero||hitId!==Longsword.directHitId(effect)||World.find(game,effect.sourceUid,false)?.en!==source.enemy||
    hit.enemyRoute!==undefined||source.key!==hit.enemyKey||source.key!==hit.heroKey||
    hit.heroHpBefore!==Number(body.hp)||hit.heroHpBefore-hit.heroHpAfter!==1||
    Number(game.levels?.[hero]||1)>4||game.equippedInstances1061?.[hero]||
    World.party(game).some(id=>['Elara','Seraphine','Mira','Mordren','Thorne','Vaelis'].includes(id)&&Healing.alive(game,id)))return null;
 const trial=structuredClone(game),enemy=indexedEnemy(trial,source.enemy.roomEnemyId3301).enemy;
 if(!immediate)trial.phase='World Phase';
 const plan=World.activationStart(trial,enemy,{choices:{[effect.ability]:hero},activationPlan:result=>result});
 if(!isDeepStrictEqual(plan.effects.find(candidate=>candidate.ability===effect.ability&&candidate.type==='damage'),effect))return null;
 World.applyPlan(trial,enemy,plan);
 const unit=Status.body(trial,hero);
 if(unit.hp!==hit.heroHpAfter||Status.actionError(unit,{duringTurn:false}))return null;
 return {trial,proof:{activationToken:enemy.enemyState1074.activationToken,ability:effect.ability,
  after:[structuredClone(unit.conditions||[])]}};
}

// A regular Enemy Attack can be certified without trusting a worker's die when its
// canonical mitigation prevents every possible rolled amount in this source window.
function regularCounterSource(game,target,hero,hitId,hit,armorQuote){
 if(target.printed.id!=='E001'||!hitId.endsWith('/1')||typeof armorQuote!=='function'||
    hit.command!==undefined||hit.directEffect!==undefined)return null;
 const unit=Status.body(game,hero);
 const blood=hero==='Garruk',loss=hit.heroHpBefore-hit.heroHpAfter;
 if(hit.heroHpBefore!==Number(unit.hp)||(blood?loss<=0:loss!==0))return null;
 // Stay within the plain positive-damage window. Other damage prevention may
 // depend on separate Reaction choices or a phase worker's actual rolled face.
 if(blood&&(Number(game.levels?.[hero]||1)>4||game.equippedInstances1061?.[hero]||
    World.party(game).some(id=>['Elara','Seraphine','Mira','Mordren','Thorne','Vaelis'].includes(id)&&Healing.alive(game,id))))return null;
 const trial=structuredClone(game),source=indexedEnemy(trial,target.enemy.roomEnemyId3301),enemy=source.enemy;
 if(source.key!==hit.enemyKey){
  trial.tiles[source.key].enemies=trial.tiles[source.key].enemies.filter(figure=>figure!==enemy);
  (trial.tiles[hit.enemyKey].enemies??=[]).push(enemy);
 }
 if(Status.actionError(enemy,{duringTurn:true}))return null;
 const context=World.context(trial,enemy),plan=World.A.actionPlan(context,World.B.chooseTarget(context));
 const attack=plan.attacks[0];
 if(attack?.ability!=='E001.BasicAttack'||attack.targetId!==hero||World.B.attackKind(context.enemy,0)!=='melee')return null;
 if(blood&&World.A.redirectTarget(context,{attackerId:hero,isAttack:true,weaponAttack:true,melee:true}).redirectUid)return null;
 const armor=armorQuote(trial,hero);
 if(!points(armor))return null;
 const modifiers=World.attackMods(trial,enemy,hero,{...attack,isAttack:true,melee:true,ranged:false,preview:true});
 const attackValue=Math.max(0,Number(context.enemy.attack)+Number(modifiers.attackBonus||0)+Number(attack.attackBonus||0)
  -Number(Status.has(enemy,'Staggered'))-Number(Status.has(enemy,'Weakened'))+Number(Status.has(enemy,'Inspired')));
 const effectiveArmor=Math.max(0,armor-Number(modifiers.ignoreArmor||0)-Number(attack.ignoreArmor||0));
 const after=[];
 for(let face=1;face<=6;face++){
  const amount=Math.max(1,face+attackValue-effectiveArmor);
  const options={damageType:'Physical',isAttack:true,meleeAttack:true,enemyRules1074:true};
  const state=blood?structuredClone(trial):null,body=state?Status.body(state,hero):structuredClone(unit);
  const lost=state?Status.heroDamage(state,hero,amount,options):Status.damage(body,amount,options);
  if(lost!==loss)return null;
  Status.breakConcealment(body);
  after.push(body.conditions||[]);
 }
 return {activationToken:hitId.slice(0,hitId.lastIndexOf('/')),ability:attack.ability,after};
}

function offer(game,{hero,enemyId,cardUid,hitId,hit,immediate=false,spentEncounter}={},
 {commandedAttack,immediateEnemyId=null,drowningRedirect,dragonLanceRiposteArmor}={}){
 const counter=rule(hero);
 if(!counter||!identifier(hitId)||!Healing.alive(game,hero)||game.campaign?.downtime||game.campaign?.campaignEnded){
  return {error:'A living Hero and the current resolved Enemy Attack are required for this Reaction.'};
 }
 const heavyCrossbow=counter.direct?null:HeroAttack.reloadableCrossbow(game,hero,'EQ054');
 if(heavyCrossbow&&HeroAttack.crossbowUnloaded(game,hero))return {error:HeroAttack.reloadError(game,hero)};
 const arcaneBallistaCopy=hero==='Lucien'?HeroAttack.arcaneBallistaCopy(game,hero):null;
 if(arcaneBallistaCopy&&HeroAttack.arcaneBallistaExhausted(game,hero))return {error:HeroAttack.arcaneBallistaError};
 const unit=Status.body(game,hero),actions=Number(unit.actions||0),attackOnly=Number(unit.attackOnlyActions||0);
 const held=(Array.isArray(unit.hand)?unit.hand:[]).filter(card=>card?.uid===cardUid);
 if(!identifier(cardUid)||held.length!==1||held[0].id!==counter.id||held[0].speed!=='Reaction'||held[0].cost!==counter.cost){
  return {error:`${hero} must hold the exact ${counter.name} Reaction.`};
 }
 const apprentice=counter.direct&&Apprentice.apprenticeWeapon(game,hero)?
  Apprentice.reactionPayment(game,hero,held[0],spentEncounter):null;
 const cost=apprentice?.cost??counter.cost;
 if(Status.actionError(unit,{duringTurn:false})||!points(actions)||!points(attackOnly)||actions-attackOnly<cost){
  const requirement=cost?'one saved general Action and a Hero':'a Hero';
  return {error:`${counter.name} requires ${requirement} able to React.`};
 }
 const target=indexedEnemy(game,enemyId);
 const command=hit?.command,effect=hit?.directEffect;
 if(!target||command===undefined&&effect===undefined&&!hitFromActivation(game,target,hitId,immediate)){
  return {error:`${counter.name} requires the original living Enemy and its current Attack.`};
 }
 const {heroHpBefore,heroHpAfter,heroKey,enemyKey,attackResolved,enemyRoute}=hit||{};
 const max=Math.max(Status.maxHp(game,hero),Number(unit.hp));
 const resolved=effect===undefined?attackResolved===true:hit.effectResolved===true;
 if(!resolved||!points(heroHpBefore)||!points(heroHpAfter)||heroHpAfter===0||heroHpBefore>max||heroHpAfter>heroHpBefore||
    (heroHpBefore>heroHpAfter)!==counter.requiresDamage){
  return {error:counter.requiresDamage?`${counter.name} requires actual damage that ${hero} survived.`:
   `${counter.name} requires a resolved Enemy Attack that dealt zero damage to ${hero}.`};
 }
 if(!coordinate(heroKey)||!coordinate(enemyKey)||heroKey!==World.key(Status.position(game,hero))||
    !counter.direct&&heroKey!==enemyKey||!revealed(game.tiles[heroKey])||!revealed(game.tiles[enemyKey])||!revealed(game.tiles[target.key])){
  return {error:`${counter.name} needs its Enemy attacker in the Hero’s current revealed Location.`};
 }
 if(counter.direct&&World.B.distance(World.context(game,target.enemy),heroKey,enemyKey)>counter.range)
  return {error:'Static Reprisal requires the original attacker within 3 connections.'};
 const route=enemyRoute===undefined?null:Overwatch.enemyEntryRoute(game,enemyId,enemyRoute);
 if(command!==undefined){
  if(!counter.direct||immediate&&!immediateEnemyId||!reprisalCommand(game,target,hero,{...hit,hitId,enemyId},
     {commandedAttack,immediateEnemyId}))return {error:'Static Reprisal needs the current Enemy command and its legal original attacker.'};
 }else if((enemyRoute!==undefined||target.key!==enemyKey)&&route?.at(-1)!==enemyKey){
  return {error:`${counter.name} needs the Enemy’s legal entry into that Location.`};
 }
 const toll=effect!==undefined&&hero==='Garruk'&&!drowningRedirect&&bloodForBloodDrowningToll(game,target,hit,hitId,immediate);
 if(effect!==undefined&&(command!==undefined||attackResolved===true||
    !(toll||counter.direct&&reprisalDrowningToll(game,target,hero,hit,hitId,drowningRedirect)))){
  return {error:`${counter.name} needs the living Hero who actually lost Health to Drowning Toll.`};
 }
 const lance=toll?.proof||lanceProofField(hero)&&Status.wearWeapon(game,hero,lanceId)&&
  regularCounterSource(game,target,hero,hitId,hit,dragonLanceRiposteArmor);
 const copyId=!immediate&&target.key===heroKey&&World.glaiveRiposteCopy1061(game,hero,heroKey);
 const glaiveAttack={attackerId:hero,isAttack:true,weaponAttack:true,weaponId:glaiveId,melee:true,ranged:false};
 const protectedOriginal=copyId&&World.A.redirectTarget(World.context(game,target.enemy,{attack:glaiveAttack,preview:true}),glaiveAttack).redirectUid;
 const glaive=copyId&&!protectedOriginal&&regularCounterSource(game,target,hero,hitId,hit,dragonLanceRiposteArmor);
 return {hero,cardId:counter.id,cardUid,hitId,enemyId,enemyName:target.printed.name,scope:World.phaseToken(game),
  ...(lance?{[lanceProofField(hero)]:lance}:{}),
  ...(glaive?{[glaiveRiposteField]:{...glaive,copyId}}:{}),
  ...(apprentice?{apprentice,spentEncounter}:{}),
  ...(counter.direct&&sunhammer(game,hero)?{sunhammerReprisal1061:true}:{}),
  ...(!counter.direct&&carriesSteelAxe(game,hero)?{steelBasicCounter1061:true}:{}),
  ...(heavyCrossbow?{heavyCrossbowCopy:heavyCrossbow.copy}:{}),
  ...(arcaneBallistaCopy?{arcaneBallistaCopy}:{}),
  ...(!counter.direct&&game.equipped?.[hero]?.Weapon==='EQ007'?{vampiricCounterRequired:true}:{}),
  ...(immediate?{immediate:true}:{}),hit:{heroHpBefore,heroHpAfter,heroKey,enemyKey,...(route?{enemyRoute:route}:{}),
   ...(effect===undefined?{attackResolved:true}:{directEffect:structuredClone(effect),effectResolved:true}),
   ...(command!==undefined?{command:structuredClone(command)}:{})}};
}

function settleVerifiedWeaponCounter(game,approved,current,strike,{withRules,allowDragonfire,divineResolve,
 onDragonLanceRiposte1061,onGlaiveRiposte1061},weaponId){
 const {hero,enemyId,hit,cardUid}=current,glaive=weaponId===glaiveId;
 const field=glaive?glaiveRiposteField:lanceProofField(hero),source=current[field];
 const label=`${glaive?'Glaive of the Eclipse':'Dragon Lance'} ${rule(hero).name}`;
 const {attack,payment,beforeState,heroConditions,enemyConditions,enemyHpBefore,enemyHpAfter,afterDamage,incoming}=strike||{};
 if(!source||!isDeepStrictEqual(source,approved[field])||
    attack?.attackerId!==hero||attack.attackerKind!=='hero'||attack.isAttack!==true||attack.weaponAttack!==true||
    attack.weaponId!==weaponId||attack.equipmentCard1061!=='BASIC'||attack.ranged!==false||attack.damageType!=='Physical'||
    !identifier(attack.eventId)||attack.equipmentRider1061||attack.grant||strike.enemyId!==enemyId||strike.sourceEnemyId!==enemyId||
    beforeState?.activationToken!==source.activationToken)
  return {error:`${label} needs the approved original Enemy activation and its Basic Weapon Attack.`};
 // Reapply the Enemy’s activation, including any Thrall summon and expiry,
 // before projecting the Basic Attack or checking Skewer’s destinations.
 const toll=hit.directEffect&&bloodForBloodDrowningToll(game,indexedEnemy(game,enemyId),hit,current.hitId,current.immediate);
 if(hit.directEffect&&!toll)return {error:`${label} needs the resolved Drowning Toll activation.`};
 const trial=toll?.trial||structuredClone(game),unit=Status.body(trial,hero),target=indexedEnemy(trial,enemyId),enemy=target.enemy;
 if(!current.immediate)trial.phase='World Phase';
 if(!points(payment?.before)||!points(payment?.after)||!points(payment?.attackOnly)||payment.before>Number(unit.actions)||
    payment.before-payment.after!==1||payment.after<payment.attackOnly||payment.attackOnly!==Number(unit.attackOnlyActions||0)||
    payment.cardUid!==cardUid||payment.discarded!==true)
  return {error:`${label} requires its exact physical discard and one saved general Action.`};
 const conditions=Array.isArray(heroConditions)&&source.after.find(rows=>isDeepStrictEqual(protectionState({conditions:rows}),protectionState({conditions:heroConditions})));
 if(!conditions||!Array.isArray(enemyConditions)||enemyHpBefore!==Number(enemy.hp)||!points(enemyHpAfter)||
    !points(afterDamage)||enemyHpBefore-enemyHpAfter!==afterDamage)
  return {error:`${label} must use the original Health and verified attack damage.`};
 Status.breakConcealment(enemy);
 if(!isDeepStrictEqual(conditionNames(enemyConditions),conditionNames(enemy.conditions||[])))
  return {error:`${label} must use the original Enemy’s verified Conditions.`};
 if(target.key!==hit.enemyKey){
  trial.tiles[target.key].enemies=trial.tiles[target.key].enemies.filter(figure=>figure!==enemy);
  (trial.tiles[hit.enemyKey].enemies??=[]).push(enemy);
 }
 (enemy.enemyState1074??={}).activationToken=source.activationToken;
 Object.assign(unit,{hp:hit.heroHpAfter,actions:payment.after,conditions:structuredClone(conditions)});
 const paid=unit.hand.splice(unit.hand.findIndex(card=>card.uid===cardUid),1)[0];
 (unit.discard??=[]).push(paid);
 const eventId=attack.eventId,frame={attackerId:hero,attackerKind:'hero',isAttack:true,weaponAttack:true,weaponId,
  equipmentCard1061:'BASIC',ranged:false,melee:true,damageType:'Physical',eventId};
 const validWeapon=glaive?World.glaiveRiposteCopy1061(trial,hero,hit.enemyKey)===source.copyId:
  World.dragonLanceBasicAttack(trial,enemy,frame);
 if(!validWeapon||Status.isConcealed(enemy)||World.wargHunterAttackBlocked(trial,hero,eventId)||
    World.A.redirectTarget(World.context(trial,enemy,{attack:frame,preview:true}),frame).redirectUid)
  return {error:`${label} needs the original legal attacker in ${hero}’s Location.`};
 if(hero==='Garruk'){
  const runtime=trial.heroAbilityRuntime3362??={},rounds=runtime.round??={},buffs=runtime.buffs??={};
  const stat='Garruk::Bloodrage';
  if(rounds[stat]!==trial.round){
   rounds[stat]=trial.round;
   buffs[stat]=Number(trial.levels?.[hero]||1)>=4?3:2;
  }
 }
 const base=withRules(trial,()=>{
  const value=HeroAttack.resolve(trial,hero,{key:hit.enemyKey},{primaryWeaponOnly:true,enemy,starterEventId:eventId}).attackValue;
  const exposed=Number(Status.has(enemy,'Exposed'))*(1+Number(!!trial.shadowSignal));
  const expected=Math.max(1,value+exposed-World.enemyAttackPenalty(trial,enemy,frame)-World.effectiveEnemyArmor(trial,enemy,frame));
  if(incoming!==expected)return {error:`${label} must use its canonical Attack value and the original Enemy’s Armor.`};
  const etched=HeroAttack.etchedWeaponAttack(trial,hero,{tileKey:hit.enemyKey,basic:true});
  return World.damageEnemy(trial,enemy,expected,etched?{...frame,etchedWeapon1061:etched}:frame,{dragonfireAttack:false});
 });
 if(base.error)return base;
 if(base.damage!==afterDamage||Number(enemy.hp)!==enemyHpAfter)return {error:`${label} damage does not match the Enemy’s defenses.`};
 const primaryDamage=Number(base.actual),defeated=base.defeated===true&&primaryDamage>=enemyHpBefore;
 const proof={hero,enemyId,activationToken:source.activationToken,cardUid,attack:frame,hpBefore:enemyHpBefore,hpAfter:enemyHpAfter,
  primaryDamage,defeated,fromKey:hit.heroKey,...(glaive?{copyId:source.copyId}:{})};
 const ember=allowDragonfire&&withRules(trial,()=>World.resolveDragonfire(trial,enemy,hero,base.damage,eventId));
 const resolve=enemy.hp===0?divineResolve?.(trial,hero,enemy):null;
 if(defeated)trial.tiles[hit.enemyKey].enemies=trial.tiles[hit.enemyKey].enemies.filter(figure=>figure!==enemy);
 if(glaive)onGlaiveRiposte1061?.(trial,proof);
 else onDragonLanceRiposte1061?.(trial,proof);
 return {hero,enemyId,baseHp:enemyHpAfter,afterHp:Number(enemy.hp),damage:base.damage,[field]:proof,
  ...(resolve?{divineResolve:resolve}:{}),...(ember?{dragonfire:{hero,targetId:enemyId,receipt:trial[World.dragonfireField][hero],
   baseHp:enemyHpAfter,afterHp:Number(enemy.hp),damage:ember.damage}}:{})};
}

function settle(game,approved,strike,{withRules=(_,apply)=>apply(),allowDragonfire=true,flamingLongswordUses=[],vampiricUses=[],divineResolve,
 onLightning,priorSteelDamage=[],commandedAttack,immediateEnemyId,drowningRedirect,reprisalTileKey,dragonLanceRiposteArmor,
 onDragonLanceRiposte1061,onGlaiveRiposte1061}={}){
 if(!approved||approved.scope!==World.phaseToken(game))return {error:'This Reaction offer has expired.'};
 const current=offer(game,approved,{commandedAttack,immediateEnemyId,drowningRedirect,dragonLanceRiposteArmor});
 if(current.error)return current;
 if(approved.cardId!==current.cardId)return {error:'The approved Reaction does not match the held card.'};
 const {hero,enemyId,hit}=current,{enemyHpBefore,enemyHpAfter,incoming,afterDamage,beforeState,heroConditions,attack}=strike||{};
 if(rule(hero).direct)return directDamage(game,current,strike,{withRules,onLightning,priorSteelDamage,reprisalTileKey});
 const lance=lanceProofField(hero);
 if(hero==='Lucien'&&(approved[glaiveRiposteField]||attack?.weaponId===glaiveId))
  return settleVerifiedWeaponCounter(game,approved,current,strike,{withRules,allowDragonfire,divineResolve,onGlaiveRiposte1061},glaiveId);
 if(lance&&(attack?.weaponId===lanceId||approved[lance]&&attack?.weaponAttack===true))
  return settleVerifiedWeaponCounter(game,approved,current,strike,{withRules,allowDragonfire,divineResolve,onDragonLanceRiposte1061},lanceId);
 const ballistaCopy=current.arcaneBallistaCopy,steelBasic=current.steelBasicCounter1061;
 const damageType=ballistaCopy?'Force':HeroAttack.basicDamageType(game,hero);
 if(!strike||!ballistaCopy&&!steelBasic&&strike.enemyId!==enemyId||attack?.attackerId!==hero||attack.isAttack!==true||attack.ranged!==false||
    !identifier(attack.eventId)||attack.damageType!=null&&String(attack.damageType).toLowerCase()!==damageType.toLowerCase()){
  return {error:'The receipt must identify the approved Basic Attack against the original Enemy.'};
 }

 if(!Array.isArray(heroConditions))return {error:'The Basic Attack receipt does not match the Enemy’s Health and damage.'};
 const trial=structuredClone(game),source=indexedEnemy(trial,enemyId);
 let enemy=source.enemy,ballista;
 if(!current.immediate)trial.phase='World Phase';
 const unit=Status.body(trial,hero),[x,y]=hit.heroKey.split(',').map(Number);
 Object.assign(unit,{x,y,hp:hit.heroHpAfter,conditions:structuredClone(heroConditions)});
 if(Status.actionError(unit,{duringTurn:false}))return {error:'The Hero could not make this Basic Attack while Stunned.'};
 if(source.key!==hit.enemyKey){
  const origin=trial.tiles[source.key],destination=trial.tiles[hit.enemyKey];
  origin.enemies=origin.enemies.filter(candidate=>candidate!==enemy);
  (destination.enemies??=[]).push(enemy);
 }
 if(ballistaCopy){
  const {payment}=strike;
  if(!points(payment?.before)||!points(payment?.after)||!points(payment?.attackOnly)||
     payment.before>Number(unit.actions)||payment.after!==payment.before-rule(hero).cost||payment.after<payment.attackOnly||
     payment.cardUid!==current.cardUid||payment.discarded!==true)
   return {error:'Riposte must spend one saved general Action and discard the approved card.'};
  const ready=HeroAttack.arcaneBallistaPlan(trial,hero,{tileKey:hit.enemyKey,basic:true});
  ballista=ready&&{...ready,cardUid:current.cardUid};
  if(ballistaCopy!==approved.arcaneBallistaCopy||!ballista||HeroAttack.arcaneBallistaExhausted(trial,hero)||
     attack.weaponId!=='EQ058'||attack.weaponAttack!==true||attack.damageType!=='Force'||
     !isDeepStrictEqual(attack.arcaneBallista1061,ballista)||strike.sourceEnemyId!==enemyId||!Array.isArray(strike.enemyConditions))
   return {error:'Riposte needs the exact ready Arcane Ballista and its approved local Force Attack.'};
  const redirect=World.A.redirectTarget(World.context(trial,enemy,{attack,preview:true}),attack);
  const guard=redirect.redirectUid&&World.find(trial,redirect.redirectUid,false);
  if(guard?.key===hit.enemyKey)enemy=guard.en;
  if(enemy.roomEnemyId3301!==strike.enemyId)return {error:'Riposte must attack the original Enemy or its legal Bodyguard.'};
  enemy.conditions=structuredClone(strike.enemyConditions);
  if(Status.isConcealed(enemy))return {error:'The original attacker must remain a legal counterattack target.'};
 }else if(approved.arcaneBallistaCopy||attack.arcaneBallista1061!==undefined||hero==='Lucien'&&attack.weaponId==='EQ058'){
  return {error:'Riposte cannot fire an unavailable Arcane Ballista.'};
 }
 if(steelBasic){
  if(!approved.steelBasicCounter1061||strike.sourceEnemyId!==enemyId||!Array.isArray(strike.enemyConditions))
   return {error:'The Steel Battle Axe counter needs the original attacker and current defenses.'};
  if(!ballistaCopy){
   const context=World.context(trial,enemy,{attack,preview:true});
   const redirect=World.A.redirectTarget(context,attack);
   const guard=redirect.redirectUid&&World.find(trial,redirect.redirectUid,false);
   if(guard?.key===hit.enemyKey)enemy=guard.en;
   if(enemy.roomEnemyId3301!==strike.enemyId)return {error:'The Steel Battle Axe counter must strike the original Enemy or its legal Bodyguard.'};
   enemy.conditions=structuredClone(strike.enemyConditions);
   if(Status.isConcealed(enemy))return {error:'The Steel Battle Axe counter needs a visible target.'};
  }
 }
 const printed=World.C.byId[World.enemyId(enemy)];
 const max=Math.max(enemy.hp,Number(enemy.max||0),Number(enemy.maxHp||0),Number(printed.maxHp??printed.hp));
 if(!points(enemyHpBefore)||enemyHpBefore===0||enemyHpBefore>max||!points(enemyHpAfter)||enemyHpAfter>enemyHpBefore||
    !points(incoming)||incoming>9999||!points(afterDamage)||afterDamage!==enemyHpBefore-enemyHpAfter||
    !record(beforeState)){
  return {error:'The Basic Attack receipt does not match the Enemy’s Health and damage.'};
 }

 const weapon=trial.equipped?.[hero]?.Weapon;
 const stormcleaverCounter1061=approved.stormcleaverCounter1061===World.scope(trial)&&Status.wearWeapon(trial,hero,'EQ018');
 if(stormcleaverCounter1061&&attack.weaponAttack!==true)
  return {error:'Blood for Blood requires the equipped Stormcleaver Basic Weapon Attack.'};
 const weaponUsable=HeroAttack.equipment[weapon]?.weapon&&Status.wearWeapon(trial,hero,weapon)||World.steelDaggerEquipped(trial,hero);
 if(attack.weaponAttack===true&&!weaponUsable)return {error:'The Reaction cannot apply an unequipped or disabled Weapon.'};
 const heavyCrossbow=HeroAttack.reloadableCrossbow(trial,hero,'EQ054');
 if(heavyCrossbow?(attack.weaponId!=='EQ054'||heavyCrossbow.copy!==approved.heavyCrossbowCopy):attack.weaponId==='EQ054')
  return {error:'The counterattack must use the actual loaded Heavy Crossbow.'};
 const vampiricWeapon=World.vampiricSwordCopy(trial,hero);
 const vampiricTurn=current.hitId.slice(0,current.hitId.lastIndexOf('/'));
 if(vampiricWeapon?(strike.vampiricWeapon1061!==vampiricWeapon||attack.weaponAttack!==true):strike.vampiricWeapon1061!==undefined)
  return {error:`${rule(hero).name} needs the actual equipped Vampiric Longsword and its Basic Weapon Attack.`};
 if(vampiricWeapon&&(!Array.isArray(strike.enemyConditions)||beforeState.activationToken!==vampiricTurn||
    vampiricUses.some(proof=>proof.eventId===attack.eventId)))
  return {error:'The Vampiric Longsword needs the original Enemy activation and a distinct counterattack.'};
 enemy.hp=enemyHpBefore;
 enemy.enemyState1074=structuredClone(beforeState);
 Status.breakConcealment(enemy);

 const flamingSword=World.flamingLongswordCopy(trial,hero);
 const maulWeapon=Maul.weapon(trial,hero);
 if(maulWeapon?(attack.weaponAttack!==true||strike.maulWeapon1061!==maulWeapon):strike.maulWeapon1061!==undefined)
  return {error:`${rule(hero).name} needs the actual equipped Maul and its Basic Weapon Attack.`};
 if(maulWeapon||vampiricWeapon||World.bloodletterAxe(trial,hero)){
  if(!Array.isArray(strike.enemyConditions))return {error:'The counterattack needs the original Enemy’s current Conditions.'};
  enemy.conditions=structuredClone(strike.enemyConditions);
  if(Status.isConcealed(enemy))return {error:maulWeapon?'The original attacker must remain a legal Maul target.':'The original attacker must remain a legal counterattack target.'};
 }
 if(flamingSword){
  if(!Array.isArray(strike.enemyConditions)||attack.weaponAttack!==true)return {error:'The Flaming Longsword counterattack needs its exact Weapon and current Conditions.'};
  enemy.conditions=structuredClone(strike.enemyConditions);
  for(const use of flamingLongswordUses)World.rememberFlamingLongsword(trial,use);
 }
 const etchedWeapon1061=HeroAttack.etchedWeaponAttack?.(trial,hero,{tileKey:hit.enemyKey,basic:true});
 const frame={attackerId:hero,attackerKind:'hero',isAttack:true,weaponAttack:attack.weaponAttack===true,
  ...(heavyCrossbow?{weaponId:heavyCrossbow.id}:{}),
  ...(ballista?{weaponId:'EQ058',arcaneBallista1061:ballista}:{}),
  ranged:false,melee:true,damageType,eventId:attack.eventId,etchedWeapon1061};
 if(ballista&&incoming!==HeroAttack.arcaneBallistaCounterValue(trial,hero,hit.enemyKey,enemy,frame))
  return {error:'Riposte must use Lucien’s actual Arcane Ballista Attack value.'};
 const card=unit.hand.find(item=>item.id===current.cardId&&item.uid===current.cardUid);
 const channel=Channel.settle(trial,hero,card,frame,attack.channelAttack1061,incoming);
 if(channel.error)return channel;
 const starter=Starter.settle(trial,hero,enemy,frame,current.cardUid,0,incoming,attack.starterRiposte1061,rule(hero).name);
 if(starter.error)return starter;
 let missingRoll=false;
 const rolls=flamingSword?strike.flamingLongswordRolls1061:null;
 const stormRolls={};
 if(steelBasic)for(const use of priorSteelDamage)World.rememberSteelDamage(trial,use);
 const wound=Bloodletter.damage(trial,enemy,hero,strike.deepWoundsRolls1061,rules=>withRules(trial,()=>World.damageEnemy(trial,enemy,channel.incoming+starter.damage,frame,{...rules,dragonfireAttack:false,maulAttack:!!maulWeapon,
  ...(steelBasic?{sunderingBlow:true}:{}),
  flamingLongswordTurn:current.immediate?World.flamingLongswordTurn(game):null,
  vampiricLongsword:false,
  ...(stormcleaverCounter1061?{stormcleaverCounter1061,stormcleaverRolls1061:strike.stormcleaverRolls1061,
   recordStormcleaverRoll1061:(enemyId,kind,face)=>{(stormRolls[enemyId]??={})[kind]=face}}:{}),
  flamingLongswordRolls:rolls,recordFlamingLongswordRolls:(kind,roll)=>{if(rolls?.[kind]!==roll)missingRoll=true},
 })));
 if(wound.error)return wound;
 const base=wound.result;
 if(stormcleaverCounter1061&&!isDeepStrictEqual(strike.stormcleaverRolls1061??{},stormRolls))
  return {error:'Thunder Crash requires the actual harmful Condition rolls for its local Enemies.'};
 if(missingRoll||base.damage!==afterDamage||enemy.hp!==enemyHpAfter){
  return {error:'The Basic Attack damage no longer matches the Enemy’s defenses.'};
 }
 const ember=allowDragonfire&&withRules(trial,()=>World.resolveDragonfire(trial,enemy,hero,base.primaryDamage??base.damage,attack.eventId,{vampiricLongsword:false}));
 const targetId=enemy.roomEnemyId3301;
 const dragonfire=ember?{hero,targetId,receipt:trial[World.dragonfireField][hero],
  baseHp:enemyHpAfter,afterHp:Number(enemy.hp),damage:ember.damage}:null;
 let vampiricCounter;
 if(vampiricWeapon){
  for(const proof of vampiricUses)World.rememberVampiricBrace(trial,proof);
  const effects=withRules(trial,()=>World.vampiricLongswordFollowThrough(trial,enemy,hero,enemyHpBefore-enemy.hp,frame,{vampiricTurn}));
  vampiricCounter={hero,enemyId,weapon:vampiricWeapon,eventId:frame.eventId,turn:vampiricTurn,
   enemyHpBefore,enemyHpAfter:Number(enemy.hp),heroHpBefore:hit.heroHpAfter,heroHpAfter:Number(unit.hp),effects};
 }
 const maulOffer=maulWeapon&&enemy.hp>0?Maul.pending(trial,hero)[0]:null;
 const resolve=enemy.hp===0?divineResolve?.(trial,hero,enemy):null;
 return {hero,enemyId:targetId,baseHp:enemyHpAfter,afterHp:Number(enemy.hp),damage:base.damage,
  ...(steelBasic&&base.sunderingBlow?{sunderingBlow:base.sunderingBlow}:{}),
  ...(ballista?{arcaneBallistaCopy:ballista.copy,strike:{hero,targetId,eventId:frame.eventId,afterHp:enemyHpAfter}}:{}),
  ...(channel.proof?{channelAttack1061:channel.proof}:{}),
  ...(starter.proof?{starterRiposte1061:starter.proof}:{}),
  ...(heavyCrossbow?{heavyCrossbowCopy:heavyCrossbow.copy}:{}),
  ...(approved.heavyCrossbowCopy&&!heavyCrossbow&&Status.has(unit,'Disarmed')?{heavyCrossbowDisarmed:true}:{}),
  ...(wound.proof?{deepWounds:wound.proof}:{}),...(dragonfire?{dragonfire}:{}),...(resolve?{divineResolve:resolve}:{}),
  ...(stormcleaverCounter1061&&base.thunderCrash?{thunderCrash:base.thunderCrash}:{}),
  ...(vampiricCounter?{vampiricCounter}:{}),
  ...(maulOffer?{maulOffer,maulBefore:{activation:Number(enemy.enemyState1074?.activationSerial||0),
   moves:Number(enemy.enemyState1074?.movedThisActivation||0),hpAfter:Number(enemy.hp)}}:{}),
  ...(flamingSword&&base.flamingLongsword?{flamingLongsword:base.flamingLongsword}:{})};
}

function directDamage(game,approved,strike,{withRules,onLightning,priorSteelDamage,reprisalTileKey}){
 const {hero,enemyId,hit,immediate}=approved;
 const {enemyHpBefore,enemyHpAfter,incoming,afterDamage,beforeState,heroConditions,enemyConditions,attack}=strike||{};
 const trial=structuredClone(game),target=indexedEnemy(trial,enemyId),enemy=target.enemy;
 if(strike?.enemyId!==enemyId||attack?.attackerId!==hero||attack.isAttack!==false||attack.weaponAttack!==false||
    attack.damageType!=='Lightning'||incoming!==2||!identifier(attack.eventId)||
    !points(enemyHpBefore)||enemyHpBefore===0||enemyHpBefore>enemy.hp||
    !points(enemyHpAfter)||enemyHpAfter>enemyHpBefore||afterDamage!==enemyHpBefore-enemyHpAfter||
    !record(beforeState)||!Array.isArray(heroConditions)||!Array.isArray(enemyConditions))
  return {error:'Static Reprisal must deal exactly 2 Lightning damage to the original attacker.'};
 if(!immediate)trial.phase='World Phase';
 const wearer=Status.body(trial,hero);
 wearer.hp=hit.heroHpAfter;
 wearer.conditions=structuredClone(heroConditions);
 if(Status.actionError(wearer,{duringTurn:false}))
  return {error:'Malachar must still be able to use the approved Static Reprisal.'};
 enemy.hp=enemyHpBefore;
 enemy.enemyState1074=structuredClone(beforeState);
 enemy.conditions=structuredClone(enemyConditions);
 const deliveryTile=reprisalTileKey??hit.enemyKey;
 if(target.key!==deliveryTile){
  const origin=trial.tiles[target.key],destination=trial.tiles[deliveryTile];
  origin.enemies=origin.enemies.filter(candidate=>candidate!==enemy);
  (destination.enemies??=[]).push(enemy);
 }
 const frame={attackerId:hero,attackerKind:'hero',isAttack:false,weaponAttack:false,damageType:'Lightning',eventId:attack.eventId};
 const priorImpact=trial.enemyRules1074?.receipts?.radiantImpact1061?.[hero];
 for(const use of priorSteelDamage)World.rememberSteelDamage(trial,use);
 const wound=Bloodletter.damage(trial,enemy,hero,strike.deepWoundsRolls1061,rules=>
  withRules(trial,()=>World.damageEnemy(trial,enemy,incoming,frame,{...rules,sunderingBlow:true})));
 if(wound.error)return wound;
 if(wound.result.damage!==afterDamage||enemy.hp!==enemyHpAfter)return {error:'Static Reprisal must include the attacker’s actual defenses.'};
 if(onLightning&&afterDamage>0)onLightning(trial,enemy,afterDamage);
 const impact=trial.enemyRules1074?.receipts?.radiantImpact1061?.[hero];
 return {hero,enemyId,baseHp:enemyHpAfter,afterHp:enemyHpAfter,damage:afterDamage,
  ...(approved.sunhammerReprisal1061&&impact&&impact!==priorImpact?{radiantImpact1061:{scope:World.scope(trial),...impact}}:{}),
  ...(wound.result.sunderingBlow?{sunderingBlow:wound.result.sunderingBlow}:{}),
  ...(wound.proof?{deepWounds:wound.proof}:{})};
}

module.exports={rule,offer,settle,hitFromActivation};
