'use strict';

const Bloodletter=require('./bloodletter-axe-1061.js');
const World=require('../public/enemy-world-v1074.js');
const Status=require('../public/status-rules-33627.js');
const Healing=require('../public/healing-summons-rules-33627.js');
const HeroAttack=require('../public/enemy-hero-attack-v1074.js');
const Overwatch=require('./dragonfire-overwatch-1061.js');
const Maul=require('../public/maul-of-the-mountain-1061.js');

const counters={
 Kael:{id:'H009-018',name:'Counter Strike',cost:0,requiresDamage:false},
 Garruk:{id:'H012-018',name:'Blood for Blood',cost:1,requiresDamage:true},
 Lucien:{id:'H015-005',name:'Riposte',cost:1,requiresDamage:false},
};
const rule=hero=>Object.hasOwn(counters,hero)?counters[hero]:null;
const identifier=value=>typeof value==='string'&&value.length>0&&value.length<=300;
const coordinate=value=>typeof value==='string'&&value.length<=32&&/^-?\d+,-?\d+$/.test(value);
const points=value=>Number.isSafeInteger(value)&&value>=0;
const record=value=>!!value&&typeof value==='object'&&!Array.isArray(value);
const revealed=tile=>!!tile&&tile.revealed!==false&&!tile.unrevealed&&!tile.faceDown;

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

function offer(game,{hero,enemyId,cardUid,hitId,hit,immediate=false}={}){
 const counter=rule(hero);
 if(!counter||!identifier(hitId)||!Healing.alive(game,hero)||game.campaign?.downtime||game.campaign?.campaignEnded){
  return {error:'A living Hero and the current resolved Enemy Attack are required for this Reaction.'};
 }
 const unit=Status.body(game,hero),actions=Number(unit.actions||0),attackOnly=Number(unit.attackOnlyActions||0);
 if(Status.actionError(unit,{duringTurn:false})||!points(actions)||!points(attackOnly)||actions-attackOnly<counter.cost){
  const requirement=counter.cost?'one saved general Action and a Hero':'a Hero';
  return {error:`${counter.name} requires ${requirement} able to React.`};
 }
 const held=(Array.isArray(unit.hand)?unit.hand:[]).filter(card=>card?.uid===cardUid);
 if(!identifier(cardUid)||held.length!==1||held[0].id!==counter.id||held[0].speed!=='Reaction'||held[0].cost!==counter.cost){
  return {error:`${hero} must hold the exact ${counter.name} Reaction.`};
 }
 const target=indexedEnemy(game,enemyId);
 if(!target||!hitFromActivation(game,target,hitId,immediate)){
  return {error:`${counter.name} requires the original living Enemy and its current Attack.`};
 }
 const {heroHpBefore,heroHpAfter,heroKey,enemyKey,attackResolved,enemyRoute}=hit||{};
 const max=Math.max(Status.maxHp(game,hero),Number(unit.hp));
 if(attackResolved!==true||!points(heroHpBefore)||!points(heroHpAfter)||heroHpAfter===0||heroHpBefore>max||heroHpAfter>heroHpBefore||
    (heroHpBefore>heroHpAfter)!==counter.requiresDamage){
  return {error:counter.requiresDamage?'Blood for Blood requires actual damage that Garruk survived.':
   `${counter.name} requires a resolved Enemy Attack that dealt zero damage to ${hero}.`};
 }
 if(!coordinate(heroKey)||heroKey!==World.key(Status.position(game,hero))||heroKey!==enemyKey||
    !revealed(game.tiles[heroKey])||!revealed(game.tiles[target.key])){
  return {error:`${counter.name} needs its Enemy attacker in the Hero’s current revealed Location.`};
 }
 const route=enemyRoute===undefined?null:Overwatch.enemyEntryRoute(game,enemyId,enemyRoute);
 if((enemyRoute!==undefined||target.key!==enemyKey)&&route?.at(-1)!==enemyKey){
  return {error:`${counter.name} needs the Enemy’s legal entry into that Location.`};
 }
 return {hero,cardId:counter.id,cardUid,hitId,enemyId,enemyName:target.printed.name,scope:World.phaseToken(game),
  ...(game.equipped?.[hero]?.Weapon==='EQ007'?{vampiricCounterRequired:true}:{}),
  ...(immediate?{immediate:true}:{}),hit:{heroHpBefore,heroHpAfter,heroKey,enemyKey,attackResolved:true,...(route?{enemyRoute:route}:{})}};
}

function settle(game,approved,strike,{withRules=(_,apply)=>apply(),allowDragonfire=true,flamingLongswordUses=[],vampiricUses=[],divineResolve}={}){
 if(!approved||approved.scope!==World.phaseToken(game))return {error:'This Reaction offer has expired.'};
 const current=offer(game,approved);
 if(current.error)return current;
 if(approved.cardId!==current.cardId)return {error:'The approved Reaction does not match the held card.'};
 const {hero,enemyId,hit}=current,{enemyHpBefore,enemyHpAfter,incoming,afterDamage,beforeState,heroConditions,attack}=strike||{};
 if(strike?.enemyId!==enemyId||attack?.attackerId!==hero||attack.isAttack!==true||attack.ranged!==false||
    !identifier(attack.eventId)||attack.damageType!=null&&String(attack.damageType).toLowerCase()!=='physical'){
  return {error:'The receipt must identify the approved Basic Attack against the original Enemy.'};
 }

 const trial=structuredClone(game),target=indexedEnemy(trial,enemyId),enemy=target.enemy;
 const max=Math.max(enemy.hp,Number(enemy.max||0),Number(enemy.maxHp||0),Number(target.printed.maxHp??target.printed.hp));
 if(!points(enemyHpBefore)||enemyHpBefore===0||enemyHpBefore>max||!points(enemyHpAfter)||enemyHpAfter>enemyHpBefore||
    !points(incoming)||incoming>9999||!points(afterDamage)||afterDamage!==enemyHpBefore-enemyHpAfter||
    !record(beforeState)||!Array.isArray(heroConditions)){
  return {error:'The Basic Attack receipt does not match the Enemy’s Health and damage.'};
 }

 if(!current.immediate)trial.phase='World Phase';
 const unit=Status.body(trial,hero),[x,y]=hit.heroKey.split(',').map(Number);
 Object.assign(unit,{x,y,hp:hit.heroHpAfter,conditions:structuredClone(heroConditions)});
 if(Status.actionError(unit,{duringTurn:false}))return {error:'The Hero could not make this Basic Attack while Stunned.'};
 const weapon=trial.equipped?.[hero]?.Weapon;
 const weaponUsable=HeroAttack.equipment[weapon]?.weapon&&Status.wearWeapon(trial,hero,weapon)||World.steelDaggerEquipped(trial,hero);
 if(attack.weaponAttack===true&&!weaponUsable)return {error:'The Reaction cannot apply an unequipped or disabled Weapon.'};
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
 if(target.key!==hit.enemyKey){
  const origin=trial.tiles[target.key],destination=trial.tiles[hit.enemyKey];
  origin.enemies=origin.enemies.filter(candidate=>candidate!==enemy);
  (destination.enemies??=[]).push(enemy);
 }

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
  ranged:false,melee:true,damageType:'Physical',eventId:attack.eventId,etchedWeapon1061};
 let missingRoll=false;
 const rolls=flamingSword?strike.flamingLongswordRolls1061:null;
 const wound=Bloodletter.damage(trial,enemy,hero,strike.deepWoundsRolls1061,rules=>withRules(trial,()=>World.damageEnemy(trial,enemy,incoming,frame,{...rules,dragonfireAttack:false,maulAttack:!!maulWeapon,
  flamingLongswordTurn:current.immediate?World.flamingLongswordTurn(game):null,
  vampiricLongsword:false,
  flamingLongswordRolls:rolls,recordFlamingLongswordRolls:(kind,roll)=>{if(rolls?.[kind]!==roll)missingRoll=true},
 })));
 if(wound.error)return wound;
 const base=wound.result;
 if(missingRoll||base.damage!==afterDamage||enemy.hp!==enemyHpAfter){
  return {error:'The Basic Attack damage no longer matches the Enemy’s defenses.'};
 }
 const ember=allowDragonfire&&withRules(trial,()=>World.resolveDragonfire(trial,enemy,hero,base.primaryDamage??base.damage,attack.eventId,{vampiricLongsword:false}));
 const dragonfire=ember?{hero,targetId:enemyId,receipt:trial[World.dragonfireField][hero],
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
 return {hero,enemyId,baseHp:enemyHpAfter,afterHp:Number(enemy.hp),damage:base.damage,
  ...(wound.proof?{deepWounds:wound.proof}:{}),...(dragonfire?{dragonfire}:{}),...(resolve?{divineResolve:resolve}:{}),
  ...(vampiricCounter?{vampiricCounter}:{}),
  ...(maulOffer?{maulOffer,maulBefore:{activation:Number(enemy.enemyState1074?.activationSerial||0),
   moves:Number(enemy.enemyState1074?.movedThisActivation||0)}}:{}),
  ...(flamingSword&&base.flamingLongsword?{flamingLongsword:base.flamingLongsword}:{})};
}

module.exports={rule,offer,settle,hitFromActivation};
