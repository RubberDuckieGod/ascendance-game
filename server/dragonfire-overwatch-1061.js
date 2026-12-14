'use strict';

const {isDeepStrictEqual}=require('node:util');
const World=require('../public/enemy-world-v1074.js');
const Status=require('../public/status-rules-33627.js');
const Healing=require('../public/healing-summons-rules-33627.js');
const Fletching=require('../public/owlbear-fletching-1061.js');
const HeroAttack=require('../public/enemy-hero-attack-v1074.js');
const Channel=require('./arcane-channeling-1061.js');
const Starter=require('./starter-counter-1061.js');

const hero='Rowan';
const cardId='H005-017';
const identifier=value=>typeof value==='string'&&value.length>0&&value.length<=200;
const locationKey=value=>typeof value==='string'&&value.length<=32&&/^-?\d+,-?\d+$/.test(value);
const revealed=tile=>!!tile&&tile.revealed!==false&&!tile.unrevealed&&!tile.faceDown;
const points=value=>Number.isSafeInteger(value)&&value>=0;
const record=value=>!!value&&typeof value==='object'&&!Array.isArray(value);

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

function routeKeys(game,enemy,route,{planned=false}={}){
 const keys=Array.isArray(route)?route:[route?.fromKey,route?.toKey];
 if(keys.length<2||keys.length>16||keys[0]!==enemy.key||
    !keys.every(key=>locationKey(key)&&revealed(game.tiles[key]))||Status.movementError(enemy.enemy))return null;

 const trial=structuredClone(game),source=indexedEnemy(trial,enemy.enemy.roomEnemyId3301);
 const context=World.context(trial,source.enemy);
 const movement=World.A.movement(context);
 const budget=Math.max(0,context.enemy.move+movement.movementBonus+
  World.buffs(trial,context.enemy.uid,'movement')-
  Number(source.enemy.locationMovePenaltyRound===game.round?source.enemy.locationMovePenalty||0:0)-
  Number(Status.has(source.enemy,'Slowed')));
 const movementContext={...context,movement:{...movement,budget}};
 const target=World.q052SectionTarget(trial,source.enemy)||World.B.chooseTarget(movementContext);
 const plan=World.B.movePlan(movementContext,target);
 if(keys.every((key,index)=>plan.path[index]===key))return [...keys];
 if(planned)return null;

 let cost=0;
 let difficultWaived=false;
 for(let index=1;index<keys.length;index++){
  const from=keys[index-1],to=keys[index],edge=World.edges(trial,from).find(edge=>edge.key===to);
  if(!edge||edge.blocked||edge.fractured||World.B.engagedAt(context,from)&&!movement.ignoreEngagement)return null;
  const difficult=context.tiles[from].difficult;
  const waive=difficult&&movement.ignoreFirstDifficult&&!difficultWaived;
  if(waive)difficultWaived=true;
  cost+=1+Number(difficult&&!movement.ignoreTerrain&&!waive)+World.B.glaiveZoneOfControlCost(context,from);
 }
 return cost<=budget?[...keys]:null;
}

function offer(game,{enemyId,cardUid,route}={}){
 const target=indexedEnemy(game,enemyId),unit=Status.body(game,hero);
 const heavyCrossbow=HeroAttack.reloadableCrossbow(game,hero,'EQ054');
 if(heavyCrossbow&&HeroAttack.crossbowUnloaded(game,hero))return {error:HeroAttack.reloadError(game,hero)};
 const arcaneBallistaCopy=HeroAttack.arcaneBallistaCopy(game,hero);
 if(arcaneBallistaCopy&&HeroAttack.arcaneBallistaExhausted(game,hero))return {error:HeroAttack.arcaneBallistaError};
 if(!target||!Healing.alive(game,hero)||Status.isConcealed(target.enemy)||
    game.campaign?.downtime||game.campaign?.campaignEnded||
    Status.actionError(unit,{duringTurn:false})){
  return {error:'Overwatch requires a visible living Enemy and a living Rowan who can react.'};
 }
 const channel=Status.wearWeapon(game,hero,'EQ116');
 const robes=game.equipped?.[hero]?.Armor==='EQ136';
 const starter=World.starterCounterWeapon(game,hero);
 if(!heavyCrossbow&&!arcaneBallistaCopy&&!channel&&!robes&&!starter&&!World.dragonfireAvailable(game,hero))
  return {error:'This Overwatch requires qualifying Equipment or an available Dragonfire Ember.'};
 const actions=Number(unit.actions||0),attackOnly=Number(unit.attackOnlyActions||0);
 if(!points(actions)||!points(attackOnly)||actions-attackOnly<1)return {error:'Overwatch requires one saved general Action.'};
 const held=(unit.hand||[]).filter(card=>card?.uid===cardUid);
 if(!identifier(cardUid)||held.length!==1||held[0].id!==cardId||held[0].speed!=='Reaction'||held[0].cost!==1){
  return {error:'Rowan must hold the exact Overwatch Reaction.'};
 }
 const keys=routeKeys(game,target,route);
 if(!keys)return {error:'Overwatch requires the Enemy’s connected, revealed entry route.'};
 const tileKey=keys.at(-1),rowanKey=World.key(Status.position(game,hero));
 const ballista=arcaneBallistaCopy&&HeroAttack.arcaneBallistaOverwatch(game,hero,{tileKey,card:held[0]});
 if(starter&&tileKey!==rowanKey)return {error:'This melee Weapon can only target an Enemy in Rowan’s Location.'};
 const weaponId=starter||(arcaneBallistaCopy?(ballista?HeroAttack.arcaneBallistaId:null):
  Fletching.rangedAttack(game,hero,{tileKey,card:held[0],allowOverwatch:true})?.weaponId);
 if(!revealed(game.tiles[rowanKey])||!weaponId)return {error:'The Enemy must enter a Location Rowan can target with his ranged Weapon.'};
 return {hero,enemyId,cardUid,tileKey,rowanKey,weaponId,route:keys,enemyName:target.printed.name,
  scope:World.phaseToken(game),...(heavyCrossbow?{heavyCrossbowCopy:heavyCrossbow.copy}:{}),
  ...(ballista?{arcaneBallistaCopy:ballista.copy}:{}),...(channel?{channelOverwatch1061:true}:{}),
  ...(robes?{robeOverwatch1061:true}:{}),...(starter?{starterOverwatch1061:true}:{})};
}

function settle(game,approved,strike,{withRules=(_,apply)=>apply(),allowDragonfire=true}={}){
 if(!approved||approved.hero!==hero||approved.scope!==World.phaseToken(game))return {error:'This Overwatch offer has expired.'};
 const current=offer(game,approved);
 if(current.error)return current;
 if(current.tileKey!==approved.tileKey||current.rowanKey!==approved.rowanKey||current.weaponId!==approved.weaponId||
    current.heavyCrossbowCopy!==approved.heavyCrossbowCopy||current.arcaneBallistaCopy!==approved.arcaneBallistaCopy||
    current.robeOverwatch1061!==approved.robeOverwatch1061||current.starterOverwatch1061!==approved.starterOverwatch1061){
  return {error:approved.starterOverwatch1061?
   'This Overwatch must use the original Enemy entry and Rowan’s approved melee Weapon.':
   'This Overwatch must use the original Enemy entry and Rowan’s ranged Weapon.'};
 }
 const {enemyId,enemyHpBefore,enemyHpAfter,incoming,afterDamage,beforeState,heroConditions,attack}=strike||{};
 const arcaneBallistaCopy=current.arcaneBallistaCopy,ranged=current.rowanKey!==current.tileKey;
 const damageType=arcaneBallistaCopy?'Force':HeroAttack.basicDamageType(game,hero);
 const trial=structuredClone(game),entrant=indexedEnemy(trial,current.enemyId);
 if(entrant.key!==current.tileKey){
  const origin=trial.tiles[entrant.key],destination=trial.tiles[current.tileKey];
  origin.enemies=origin.enemies.filter(candidate=>candidate!==entrant.enemy);
  (destination.enemies??=[]).push(entrant.enemy);
 }
 const redirect=arcaneBallistaCopy&&World.A.redirectTarget(World.context(trial,entrant.enemy),{isAttack:true}).redirectUid;
 const enemy=redirect?World.find(trial,redirect,false)?.en:entrant.enemy;
 if(!enemy||enemyId!==enemy.roomEnemyId3301||attack?.attackerId!==hero||attack.isAttack!==true||attack.ranged!==ranged||
    !identifier(attack.eventId)||attack.damageType!=null&&String(attack.damageType).toLowerCase()!==damageType.toLowerCase()){
  return {error:'The receipt must identify Rowan’s Overwatch Attack against the original Enemy.'};
 }
 if(arcaneBallistaCopy&&(attack.weaponId!==current.weaponId||attack.weaponAttack!==true||attack.damageType!=='Force'||
    !isDeepStrictEqual(attack.arcaneBallista1061,{copy:arcaneBallistaCopy,cardUid:current.cardUid}))){
  return {error:'Arcane Ballista Overwatch needs the approved physical card and Force shot.'};
 }
 const printed=World.C.byId[World.enemyId(enemy)];
 const max=Math.max(enemy.hp,Number(enemy.max||0),Number(enemy.maxHp||0),Number(printed?.hp||0));
 if(!points(enemyHpBefore)||enemyHpBefore===0||enemyHpBefore>max||!points(enemyHpAfter)||enemyHpAfter>enemyHpBefore||
    !points(incoming)||incoming>9999||!points(afterDamage)||afterDamage!==enemyHpBefore-enemyHpAfter||
    !record(beforeState)||!Array.isArray(heroConditions)){
  return {error:'The Overwatch receipt does not match the Enemy’s Health and damage.'};
 }
 trial.phase='World Phase';
 const unit=Status.body(trial,hero);
 unit.conditions=structuredClone(heroConditions);
 if(!Status.wearWeapon(trial,hero,current.weaponId)||Status.actionError(unit,{duringTurn:false})){
  if(current.heavyCrossbowCopy)return {error:'The approved Heavy Crossbow must still be usable when Overwatch resolves.'};
  if(arcaneBallistaCopy)return {error:'The approved Arcane Ballista must still be usable when Overwatch resolves.'};
  return null;
 }
 enemy.hp=enemyHpBefore;
 enemy.enemyState1074=structuredClone(beforeState);
 const held=unit.hand.find(card=>card.id===cardId&&card.uid===current.cardUid);
 unit.hand=unit.hand.filter(card=>card!==held);
 (unit.discard??=[]).push(held);
 const etchedWeapon1061=HeroAttack.etchedWeaponAttack?.(trial,hero,{tileKey:current.tileKey,overwatchUid:current.cardUid});
 const frame={attackerId:hero,attackerKind:'hero',isAttack:true,weaponAttack:attack.weaponAttack===true,
  ranged,melee:!ranged,damageType,eventId:attack.eventId,etchedWeapon1061,
  ...(current.heavyCrossbowCopy||arcaneBallistaCopy?{weaponId:current.weaponId}:{})};
 const channel=Channel.settle(trial,hero,held,frame,attack.channelAttack1061,incoming);
 if(channel.error)return channel;
 const starter=current.starterOverwatch1061?
  Starter.settle(trial,hero,enemy,frame,held.uid,0,channel.incoming,attack.starterRiposte1061,'Overwatch'):{damage:0};
 if(starter.error)return starter;
 const incomingWithStarter=channel.incoming+starter.damage;
 const robe=World.openChannelOverwatch(trial,hero,held),quote=attack.openChannelOverwatch1061;
 let extra=0,openChannelOverwatch1061;
 if(robe||quote!==undefined){
  const damage=robe&&quote&&World.roundAttackBonusDamage(incomingWithStarter,quote);
  if(typeof damage!=='number'||!isDeepStrictEqual(quote,{round:Number(trial.round),cardUid:held.uid,
   minimum:0,withoutBonus:quote.withoutBonus}))return {error:'Open Channel needs the exact Overwatch card and the unused Robes bonus.'};
  extra=damage;
  openChannelOverwatch1061={hero,scope:World.scope(trial),weapon:'EQ136',receipt:{round:Number(trial.round),eventId:frame.eventId}};
 }
 const result=withRules(trial,()=>World.damageEnemy(trial,enemy,incomingWithStarter+extra,frame,{dragonfireAttack:false}));
 if(result.error||result.damage!==afterDamage||enemy.hp!==enemyHpAfter){
  return {error:'The Overwatch damage no longer matches the Enemy’s defenses.'};
 }
 const heavyCrossbowCopy=current.heavyCrossbowCopy;
 if(heavyCrossbowCopy&&!HeroAttack.crossbowUnloaded(trial,hero))return {error:'Overwatch must unload the approved Heavy Crossbow.'};
 const ember=allowDragonfire&&withRules(trial,()=>World.resolveDragonfire(trial,enemy,hero,result.damage,attack.eventId));
 if(arcaneBallistaCopy&&!HeroAttack.arcaneBallistaExhausted(trial,hero))return {error:'Overwatch must exhaust the approved Arcane Ballista.'};
 if(!ember&&!heavyCrossbowCopy&&!arcaneBallistaCopy&&!current.channelOverwatch1061&&!current.robeOverwatch1061&&!current.starterOverwatch1061)return null;
 return {targetId:enemyId,baseHp:enemyHpAfter,afterHp:Number(enemy.hp),
  ...(ember?{hero,receipt:trial[World.dragonfireField][hero],damage:ember.damage}:{}),
  ...(channel.proof?{channelAttack1061:channel.proof}:{}),
  ...(openChannelOverwatch1061?{openChannelOverwatch1061}:{}),...(starter.proof?{starterRiposte1061:starter.proof}:{}),
  ...(heavyCrossbowCopy?{heavyCrossbowCopy}:{}),...(arcaneBallistaCopy?{arcaneBallistaCopy}:{})};
}

function enemyEntryRoute(game,enemyId,route,options){
 const enemy=indexedEnemy(game,enemyId);
 return enemy?routeKeys(game,enemy,route,options):null;
}
function veilStepEntryRoute(game,enemyId,route,step,state){
 const source=indexedEnemy(game,enemyId);
 if(source?.printed.id!=='E045'||!Array.isArray(route)||route.length<2||route.length>16||
    route[0]!==source.key||!record(step)||!record(state)||step.preAttack!==undefined&&step.preAttack!==true||
    state.attackCount!==(step.preAttack?0:1)||state.specialStepUsed!==true||
    state.activationToken!==step.activation||Status.movementError(source.enemy))return null;

 const from=route.at(-2),to=route.at(-1),prefix=route.slice(0,-1);
 if(step.from!==from||step.to!==to||!locationKey(from)||!locationKey(to)||
    !World.openRevealedConnection(game,from,to)||!World.openRevealedConnection(game,to,from)||
    prefix.length>1&&!routeKeys(game,source,prefix))return null;

 const trial=structuredClone(game),enemy=indexedEnemy(trial,enemyId).enemy;
 trial.tiles[source.key].enemies=trial.tiles[source.key].enemies.filter(row=>row!==enemy);
 (trial.tiles[from].enemies??=[]).push(enemy);
 const activation=World.phaseToken(trial)+':'+World.uid(trial,enemy)+':'+(Number(enemy.enemyState1074?.activationSerial||0)+1);
 if(step.activation!==activation)return null;
 enemy.enemyState1074={...enemy.enemyState1074,activationToken:activation,attackCount:0,specialStepUsed:false};
 const context=World.context(trial,enemy),selected=World.B.chooseTarget(context);
 let plan;
 if(step.preAttack)plan=World.A.veilStepBeforeAttack(context,selected);
 else{
  const [attack]=World.A.actionPlan(context,selected).attacks;
  const target=context.heroes.find(hero=>hero.id===attack?.targetId);
  if(!target)return null;
  plan=World.A.afterAttack(context,target);
 }
 const stepEffect=plan.effects.find(effect=>effect.ability==='E045.VeilStep');
 return stepEffect?.toKey===to&&World.holdLineAllowsEnemyMove(trial,enemy,context,stepEffect)?[...route]:null;
}
module.exports={offer,settle,enemyEntryRoute,veilStepEntryRoute};
