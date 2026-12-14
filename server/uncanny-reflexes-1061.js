'use strict';

const {isDeepStrictEqual}=require('node:util');
const Bloodletter=require('./bloodletter-axe-1061.js');
const Channel=require('./arcane-channeling-1061.js');
const Starter=require('./starter-counter-1061.js');
const World=require('../public/enemy-world-v1074.js');
const Status=require('../public/status-rules-33627.js');
const HeroAttack=require('../public/enemy-hero-attack-v1074.js');
const FightingSpear=require('../public/fighting-spear-1061.js');
const Lighting=require('../public/lighting-loot-rules-1061.js');
const Bow=require('../public/world-tree-bow-1061.js');
const Maul=require('../public/maul-of-the-mountain-1061.js');
const {hitFromActivation}=require('./dragonfire-counter-1061.js');
const {enemyEntryRoute}=require('./dragonfire-overwatch-1061.js');
const {equipment,crossbowUnloaded}=require('../public/enemy-hero-attack-v1074.js');

const hero='Lyra';
const cardId='H002-010',lanceId='EQ033';
const points=value=>Number.isSafeInteger(value)&&value>=0;
const identifier=value=>typeof value==='string'&&value.length>0&&value.length<=200;
const visible=tile=>tile&&tile.revealed!==false&&!tile.unrevealed&&!tile.faceDown;
const invalid=error=>({error});

function placeEnemy(game,entry,to){
 if(entry.key===to)return;
 entry.t.enemies=entry.t.enemies.filter(enemy=>enemy!==entry.en);
 (game.tiles[to].enemies??=[]).push(entry.en);
}

function targetInRange(game,enemy,from,to){
 const origin=game.tiles[from],destination=game.tiles[to];
 if(!visible(origin)||!visible(destination)||Status.isConcealed(enemy)||crossbowUnloaded(game,hero))return false;
 if(World.equipmentMeleeReachWeapon(game,hero))return World.equipmentMeleeReachTarget(game,hero,to);
 const id=game.equipped?.[hero]?.Weapon;
 const range=Status.wearWeapon(game,hero,id)?String(equipment[id]?.range||''):'';
 const weaponRange=(/long range/i.test(range)?2:Number(/ranged/i.test(range)))+Bow.wisdom(game,hero);
 const max=weaponRange+Number(weaponRange>0&&origin.id==='L017');
 return World.B.distance(World.context(game,enemy),from,to)<=Lighting.attackRange(game,hero,max,origin,destination);
}

function activeVampiricTurn(game,enemy,turn,immediate){
 const printed=World.C.byId[World.enemyId(enemy)];
 return game.equipped?.[hero]?.Weapon==='EQ007'&&printed&&identifier(turn)&&hitFromActivation(game,{enemy,printed},turn+'/1',immediate);
}

function dragonLanceDeclaration(game,enemyId,witness,{immediateEnemyId=null}={}){
 const {hitId,heroKey,enemyKey,route}=witness||{};
 if(!identifier(hitId)||!Status.wearWeapon(game,hero,lanceId)||!Status.canEnemyTarget(game,hero)||
    Status.actionError(Status.body(game,hero),{duringTurn:false})||immediateEnemyId&&enemyId!==immediateEnemyId||
    heroKey!==World.key(Status.position(game,hero))||!visible(game.tiles?.[heroKey])||!visible(game.tiles?.[enemyKey]))return null;
 const trial=structuredClone(game),source=World.find(trial,enemyId,false);
 const printed=source&&World.C.byId[World.enemyId(source.en)];
 if(!printed||source.en.roomEnemyId3301!==enemyId||!hitFromActivation(trial,{enemy:source.en,printed},hitId,!!immediateEnemyId)||
    (route===undefined?source.key!==enemyKey:enemyEntryRoute(trial,enemyId,route)?.at(-1)!==enemyKey))return null;
 const context=World.context(trial,source.en),distance=World.B.distance(context,enemyKey,heroKey);
 if(distance>World.B.attackRange(context,context.enemy,enemyKey,heroKey,distance))return null;
 return {hitId,activationToken:hitId.slice(0,hitId.lastIndexOf('/')),heroKey,enemyKey,
  ...(route?{route:structuredClone(route)}:{})};
}

function fightingSpearDeclaration(game,enemyId,witness){
 const {hitId,heroKey,enemyKey,route}=witness||{},source=World.find(game,enemyId,false);
 if(!identifier(hitId)||!FightingSpear.weapon(game,hero)||!source||source.en.roomEnemyId3301!==enemyId||
    !Status.canEnemyTarget(game,hero)||Status.actionError(Status.body(game,hero),{duringTurn:false})||
    heroKey!==enemyKey||!FightingSpear.regularRaiderEntry(game,source.en,hero,route)||
    enemyEntryRoute(game,enemyId,route,{planned:true})?.at(-1)!==heroKey||
    !hitFromActivation(game,{enemy:source.en,printed:World.C.byId.E001},hitId,false))return null;
 const activationToken=hitId.slice(0,hitId.lastIndexOf('/'));
 if(hitId!==activationToken+'/1')return null;
 return {hitId,activationToken,heroKey,enemyKey,route:[...route]};
}

const conditionNames=rows=>Array.isArray(rows)?rows.map(Status.name).sort():[];
function settleNamedReach(game,play,strike,{withRules,immediate,allowDragonfire,divineResolve,onDragonLanceUncanny1061,onKeepBack1061,keepBackUsed1061}){
 const spear=play.fightingSpearEntry1061,weapon=spear?'EQ132':lanceId,name=spear?'Fighting Spear':'Dragon Lance';
 const declaration=spear||play.dragonLanceUncanny1061;
 const verified=spear?!immediate&&fightingSpearDeclaration(game,play.enemyId,declaration):
  dragonLanceDeclaration(game,play.enemyId,declaration,{immediateEnemyId:immediate?play.enemyId:null});
 const {payment,attack,heroHp,heroKey,heroConditions,sourceKey,sourceConditions,enemyId,enemyKey,enemyHpBefore,enemyHpAfter,
  enemyConditions,incoming,afterDamage,beforeState}=strike;
 if(!verified||!isDeepStrictEqual(verified,declaration)||beforeState?.activationToken!==verified.activationToken||
    enemyId!==play.enemyId||heroKey!==verified.heroKey||sourceKey!==verified.enemyKey||enemyKey!==verified.enemyKey||
    attack?.attackerId!==hero||attack.attackerKind!=='hero'||attack.isAttack!==true||attack.weaponAttack!==true||
    attack.weaponId!==weapon||attack.equipmentCard1061!=='BASIC'||attack.ranged!==false||attack.damageType!=='Physical'||
    !identifier(attack.eventId)||attack.equipmentRider1061||attack.grant)
  return invalid(`${name} Uncanny Reflexes requires the approved original Enemy activation and its paid Basic Weapon Attack.`);
 const trial=structuredClone(game),worker=Status.body(trial,hero),entry=World.find(trial,enemyId,false),enemy=entry.en;
 if(!immediate)trial.phase='World Phase';
 if(heroHp>Number(worker.hp)||payment.before>Number(worker.actions)||spear&&payment.before!==play.actionsBefore||
    payment.attackOnly!==Number(worker.attackOnlyActions||0)||
    enemyHpBefore!==Number(enemy.hp)||!points(enemyHpAfter)||!points(afterDamage)||enemyHpBefore-enemyHpAfter!==afterDamage||
    !Array.isArray(enemyConditions))return invalid(`${name} Uncanny Reflexes must use the verified Health and Reaction payment.`);
 Status.breakConcealment(worker);
 Status.breakConcealment(enemy);
 if(!isDeepStrictEqual(conditionNames(heroConditions),conditionNames(worker.conditions))||
    !isDeepStrictEqual(conditionNames(sourceConditions),conditionNames(enemy.conditions))||
    !isDeepStrictEqual(conditionNames(enemyConditions),conditionNames(enemy.conditions)))
  return invalid(`${name} Uncanny Reflexes must use the original Hero and Enemy Conditions.`);
 placeEnemy(trial,entry,enemyKey);
 (enemy.enemyState1074??={}).activationToken=verified.activationToken;
 worker.hp=heroHp;
 worker.actions=payment.after;
 const paid=trial.lyraHand.splice(trial.lyraHand.findIndex(card=>card.uid===play.receipt.cardUid),1)[0];
 (trial.lyraDiscard??=[]).push(paid);
 const eventId=attack.eventId,frame={attackerId:hero,attackerKind:'hero',isAttack:true,weaponAttack:true,weaponId:weapon,
  equipmentCard1061:'BASIC',ranged:false,melee:true,damageType:'Physical',eventId};
 const inReach=spear?World.equipmentMeleeReachTarget(trial,hero,enemyKey):World.dragonLanceBasicAttack(trial,enemy,frame);
 if(!inReach||Status.isConcealed(enemy)||World.wargHunterAttackBlocked(trial,hero,eventId)||
    World.A.redirectTarget(World.context(trial,enemy,{attack:frame,preview:true}),frame).redirectUid)
  return invalid(`The original attacker must remain a legal ${name} Reach target.`);
 const result=withRules(trial,()=>{
  const value=HeroAttack.resolve(trial,hero,{key:enemyKey},{primaryWeaponOnly:true,enemy,starterEventId:eventId}).attackValue;
  const exposed=Number(Status.has(enemy,'Exposed'))*(1+Number(!!trial.shadowSignal));
  const expected=Math.max(1,value+exposed-World.enemyAttackPenalty(trial,enemy,frame)-World.effectiveEnemyArmor(trial,enemy,frame));
  if(incoming!==expected)return invalid(`${name} Uncanny Reflexes must use its canonical Attack value and the original Enemy’s Armor.`);
  const etched=HeroAttack.etchedWeaponAttack(trial,hero,{tileKey:enemyKey,basic:true});
  return World.damageEnemy(trial,enemy,expected,etched?{...frame,etchedWeapon1061:etched}:frame,{dragonfireAttack:false});
 });
 if(result.error)return result;
 if(result.damage!==afterDamage||Number(enemy.hp)!==enemyHpAfter)
  return invalid(`The ${name} counterattack must match the original Enemy’s defenses.`);
 const cardUid=play.receipt.cardUid,primaryDamage=Number(result.actual),defeated=result.defeated===true&&primaryDamage>=enemyHpBefore;
 const proof={hero,enemyId,activationToken:verified.activationToken,cardUid,attack:frame,hpBefore:enemyHpBefore,hpAfter:enemyHpAfter,
  primaryDamage,defeated,fromKey:heroKey};
 const ember=allowDragonfire&&withRules(trial,()=>World.resolveDragonfire(trial,enemy,hero,result.damage,eventId));
 const resolve=enemy.hp===0?divineResolve?.(trial,hero,enemy):null;
 if(defeated)trial.tiles[enemyKey].enemies=trial.tiles[enemyKey].enemies.filter(unit=>unit!==enemy);
 if(spear){
  FightingSpear.enter(trial,{enemyId:entry.uid,tileKey:heroKey});
  const offer=!keepBackUsed1061&&FightingSpear.record(trial,hero,enemy,{offerId:eventId,damage:primaryDamage},true);
  if(offer)onKeepBack1061?.(trial,offer);
 }else onDragonLanceUncanny1061?.(trial,proof);
 return {strike:{hero,cardUid,eventId,sourceEnemyId:enemyId,targetId:enemyId,beforeHp:enemyHpBefore,afterHp:enemyHpAfter,damage:afterDamage},
  [spear?'fightingSpearUncanny1061':'dragonLanceUncanny1061']:proof,...(resolve?{divineResolve:resolve}:{}),
  ...(ember?{dragonfire:{hero,receipt:trial[World.dragonfireField][hero],targetId:enemyId,
   baseHp:enemyHpAfter,afterHp:Number(enemy.hp),damage:ember.damage}}:{})};
}

function settle(game,play,strike,{withRules=(_,apply)=>apply(),immediate=false,allowDragonfire=false,flamingLongswordUses=[],vampiricUses=[],
 priorSteelDamage=[],divineResolve,onDragonLanceUncanny1061,onKeepBack1061,keepBackUsed1061}={}){
 if(!identifier(play?.id)||play?.receipt?.optionId!=='counter'||!identifier(play.receipt.cardUid)||
    !identifier(strike?.sourceEnemyId)||strike.sourceEnemyId!==play.enemyId){
  return invalid('Uncanny Reflexes requires Lyra’s accepted counterattack against the declaring Enemy.');
 }
 const cardUid=play.receipt.cardUid,held=(game.lyraHand||[]).filter(card=>card.uid===cardUid);
 const {payment,attack,heroKey,heroHp,heroConditions,sourceKey,sourceConditions,enemyId,enemyKey,enemyHpBefore,enemyHpAfter,incoming,afterDamage,beforeState}=strike;
 if(held.length!==1||held[0].id!==cardId||held[0].cost!==1||held[0].speed!=='Reaction'||
    payment?.cardUid!==cardUid||payment.discarded!==true||!points(payment.before)||!points(payment.after)||!points(payment.attackOnly)||
    payment.before-payment.after!==1||payment.before-payment.attackOnly<1||!points(play.actionsBefore)||payment.before>play.actionsBefore){
  return invalid('Uncanny Reflexes requires its exact Reaction card and one saved general Action.');
 }
 const lyra=Status.body(game,hero),source=World.find(game,play.enemyId,false),target=World.find(game,enemyId,false);
 if(!World.party(game).includes(hero)||!source||source.en.roomEnemyId3301!==play.enemyId||!target||target.en.roomEnemyId3301!==enemyId||
    !visible(game.tiles?.[heroKey])||!visible(game.tiles?.[sourceKey])||enemyKey!==sourceKey||
    !points(heroHp)||heroHp===0||heroHp>Math.max(Number(lyra.hp),Status.maxHp(game,hero))||
    !Array.isArray(heroConditions)||!Array.isArray(sourceConditions)){
  return invalid('Uncanny Reflexes requires Lyra and the original attacking Enemy in revealed Locations.');
 }
 if(play.fightingSpearEntry1061||attack?.weaponId==='EQ132'||attack?.weaponId===lanceId||
    play.dragonLanceUncanny1061&&attack?.weaponAttack===true)
  return settleNamedReach(game,play,strike,{withRules,immediate,allowDragonfire,divineResolve,onDragonLanceUncanny1061,onKeepBack1061,keepBackUsed1061});
 const enemy=target.en,printed=World.C.byId[World.enemyId(enemy)];
 const max=Math.max(Number(enemy.hp),Number(enemy.max||0),Number(enemy.maxHp||0),printed?.maxHp||0);
 if(attack?.attackerId!==hero||attack.isAttack!==true||!identifier(attack.eventId)||
    attack.ranged!==(heroKey!==enemyKey)||typeof attack.weaponAttack!=='boolean'||
    !points(incoming)||incoming<1||incoming>9999||!points(enemyHpBefore)||enemyHpBefore===0||enemyHpBefore>max||
    !points(enemyHpAfter)||!points(afterDamage)||enemyHpBefore-enemyHpAfter!==afterDamage||
    !beforeState||typeof beforeState!=='object'||Array.isArray(beforeState)||!Array.isArray(strike.enemyConditions)){
  return invalid('The Uncanny Reflexes strike does not match the reported Attack and Health change.');
 }
 // The active phase worker already owns movement and rolls. Reconstruct its strike on a detached copy to verify the shared defenses.
 const trial=structuredClone(game),worker=Status.body(trial,hero);
 if(!immediate)trial.phase='World Phase';
 const sourceEntry=World.find(trial,play.enemyId,false),targetEntry=World.find(trial,enemyId,false);
 const [x,y]=heroKey.split(',').map(Number);
 Status.breakConcealment(worker);
 Object.assign(worker,{x,y,hp:heroHp,conditions:structuredClone(heroConditions)});
 placeEnemy(trial,sourceEntry,sourceKey);
 Status.breakConcealment(sourceEntry.en);
 sourceEntry.en.conditions=structuredClone(sourceConditions);
 placeEnemy(trial,targetEntry,enemyKey);
 const actual=targetEntry.en;
 Object.assign(actual,{hp:enemyHpBefore,conditions:structuredClone(strike.enemyConditions),enemyState1074:structuredClone(beforeState)});
 if(Number.isSafeInteger(strike.enemyStatusSerial))actual.statusEnemySerial33627=strike.enemyStatusSerial;
 const heavyCrossbow=HeroAttack.reloadableCrossbow(trial,hero,'EQ054');
 if(heavyCrossbow?attack.weaponId!==heavyCrossbow.id:attack.weaponId==='EQ054')
  return invalid('Uncanny Reflexes requires the actual equipped Heavy Crossbow for this Basic Attack.');
 if(heavyCrossbow&&crossbowUnloaded(trial,hero))return invalid(HeroAttack.reloadError(trial,hero));
 const ballistaCopy=HeroAttack.arcaneBallistaCopy(trial,hero);
 if(ballistaCopy&&HeroAttack.arcaneBallistaExhausted(trial,hero))return invalid(HeroAttack.arcaneBallistaError);
 if(ballistaCopy?attack.weaponId!==HeroAttack.arcaneBallistaId||
    !isDeepStrictEqual(attack.arcaneBallista1061,{copy:ballistaCopy,cardUid}):
    attack.weaponId===HeroAttack.arcaneBallistaId||attack.arcaneBallista1061!==undefined){
  return invalid('Uncanny Reflexes requires the exact equipped Arcane Ballista and paid Reaction card.');
 }
 if(attack.damageType!==(ballistaCopy?'Force':'Physical'))
  return invalid('The Uncanny Reflexes strike does not match the reported Attack and Health change.');
 if(Status.actionError(worker,{duringTurn:false})||!targetInRange(trial,sourceEntry.en,heroKey,sourceKey)||
    ballistaCopy&&!HeroAttack.arcaneBallistaPlan(trial,hero,{basic:true,tileKey:sourceKey})){
  return invalid('The original attacking Enemy must still be a legal Basic Attack target.');
 }
 const flamingSword=World.flamingLongswordCopy(trial,hero);
 const maulWeapon=Maul.weapon(trial,hero);
 const vampiricCopy=World.vampiricSwordCopy(trial,hero);
 const vampiricTurn=play.vampiricTurn;
 const vampiricWeapon=vampiricTurn&&vampiricCopy;
 const weaponAttack=(Status.wearWeapon(trial,hero,'EQ024')||World.steelDaggerEquipped(trial,hero)||!!flamingSword||!!maulWeapon||
  !!vampiricCopy||!!World.starterCounterWeapon(trial,hero)||!!ballistaCopy);
 if(attack.weaponAttack!==weaponAttack)return invalid('The Basic Attack must use Lyra’s current weapon.');
 if(maulWeapon?strike.maulWeapon1061!==maulWeapon:strike.maulWeapon1061!==undefined)
  return invalid('Uncanny Reflexes requires the actual equipped Maul for this Basic Attack.');
 if(vampiricWeapon?strike.vampiricWeapon1061!==vampiricWeapon:strike.vampiricWeapon1061!==undefined)
  return invalid('Uncanny Reflexes requires the actual equipped Vampiric Longsword for this Basic Attack.');
 if(vampiricWeapon&&(!activeVampiricTurn(game,source.en,vampiricTurn,immediate)||strike.vampiricTurn1061!==vampiricTurn||
    source.en===enemy&&beforeState.activationToken!==vampiricTurn||vampiricUses.some(use=>use.eventId===attack.eventId)))
  return invalid('The Vampiric Longsword needs its original declaring Enemy activation and a distinct counterattack.');
 const etchedWeapon1061=HeroAttack.etchedWeaponAttack?.(trial,hero,{tileKey:enemyKey,basic:true});
 const frame={...attack,weaponId:ballistaCopy?HeroAttack.arcaneBallistaId:heavyCrossbow?.id,attackerKind:'hero',melee:!attack.ranged,etchedWeapon1061};
 const redirected=World.A.redirectTarget(World.context(trial,sourceEntry.en),frame).redirectUid;
 if((redirected||sourceEntry.uid)!==targetEntry.uid){
  return invalid('Uncanny Reflexes must strike the original attacker or its legal defender.');
 }
 const steelUncannyCounter1061=World.steelBattleAxe(trial,hero);
 if(steelUncannyCounter1061)for(const use of priorSteelDamage)World.rememberSteelDamage(trial,use);
 if(flamingSword)for(const use of flamingLongswordUses)World.rememberFlamingLongsword(trial,use);
 const channel=Channel.settle(trial,hero,held[0],frame,attack.channelAttack1061,incoming);
 if(channel.error)return channel;
 const starter=Starter.settle(trial,hero,actual,frame,cardUid,1,incoming,attack.starterRiposte1061,'Uncanny Reflexes');
 if(starter.error)return starter;
 let missingRoll=false;
 const flamingLongswordRolls=flamingSword?strike.flamingLongswordRolls1061:null;
 const wound=Bloodletter.damage(trial,actual,hero,strike.deepWoundsRolls1061,rules=>withRules(trial,()=>World.damageEnemy(trial,actual,channel.incoming+starter.damage,frame,{...rules,
  dragonfireAttack:false,maulAttack:!!maulWeapon,vampiricLongsword:!vampiricWeapon,sunderingBlow:steelUncannyCounter1061,
  flamingLongswordRolls,recordFlamingLongswordRolls:(kind,roll)=>{if(flamingLongswordRolls?.[kind]!==roll)missingRoll=true},
 })));
 if(wound.error)return wound;
 const result=wound.result;
 if(result.error)return invalid(result.error);
 if(missingRoll||result.damage!==afterDamage||Number(actual.hp)!==enemyHpAfter){
  return invalid('The Uncanny Reflexes strike does not match the Enemy’s defenses.');
 }
 if(heavyCrossbow&&trial[HeroAttack.explosiveCrossbowField]?.[heavyCrossbow.copy]!==true)
  return invalid('Uncanny Reflexes must unload the physical Heavy Crossbow after firing.');
 if(ballistaCopy&&!HeroAttack.arcaneBallistaExhausted(trial,hero))
  return invalid('Uncanny Reflexes must exhaust the physical Arcane Ballista after firing.');
 const wandCurseProof1061=World.wandCurseCounterProof(game,trial,actual,hero,{eventId:attack.eventId,
  damage:afterDamage,enemyStatusSerial:strike.enemyStatusSerial});
 if(wandCurseProof1061?.error)return wandCurseProof1061;
 const verified={hero,cardUid,eventId:attack.eventId,sourceEnemyId:play.enemyId,targetId:enemyId,
  beforeHp:enemyHpBefore,afterHp:enemyHpAfter,damage:afterDamage};
 const ember=allowDragonfire&&withRules(trial,()=>World.resolveDragonfire(trial,actual,hero,result.primaryDamage??verified.damage,verified.eventId,{vampiricLongsword:!vampiricWeapon}));
 let vampiricUncanny;
 if(vampiricWeapon){
  for(const proof of vampiricUses)World.rememberVampiricBrace(trial,proof);
  const effects=withRules(trial,()=>World.vampiricLongswordFollowThrough(trial,actual,hero,enemyHpBefore-actual.hp,frame,{vampiricTurn}));
  vampiricUncanny={hero,enemyId,sourceEnemyId:play.enemyId,weapon:vampiricWeapon,eventId:frame.eventId,turn:vampiricTurn,
   enemyHpBefore,enemyHpAfter:Number(actual.hp),heroHpBefore:heroHp,heroHpAfter:Number(worker.hp),effects};
 }
 const maulOffer=maulWeapon&&actual.hp>0?Maul.pending(trial,hero)[0]:null;
 const resolve=actual.hp===0?divineResolve?.(trial,hero,actual):null;
 return {strike:verified,...(wound.proof?{deepWounds:wound.proof}:{}),...(resolve?{divineResolve:resolve}:{}),...(wandCurseProof1061?{wandCurseProof1061}:{}),
  ...(steelUncannyCounter1061?{steelUncannyCounter1061:true}:{}),
  ...(result.sunderingBlow?{sunderingBlow:result.sunderingBlow}:{}),
  ...(channel.proof?{channelAttack1061:channel.proof}:{}),
  ...(starter.proof?{starterRiposte1061:starter.proof}:{}),
  ...(heavyCrossbow?{heavyCrossbowCopy:heavyCrossbow.copy}:{}),
  ...(ballistaCopy?{arcaneBallistaCopy:ballistaCopy}:{}),
  ...(vampiricUncanny?{vampiricUncanny}:{}),
  ...(maulOffer?{maulOffer,maulBefore:{enemyId,activation:Number(actual.enemyState1074?.activationSerial||0),
   moves:Number(actual.enemyState1074?.movedThisActivation||0),hpAfter:Number(actual.hp)}}:{}),
  ...(flamingSword&&result.flamingLongsword?{flamingLongsword:result.flamingLongsword}:{}),
  ...(ember?{dragonfire:{hero,receipt:trial[World.dragonfireField][hero],targetId:enemyId,
  baseHp:enemyHpAfter,afterHp:Number(actual.hp),damage:ember.damage}}:{})};
}

module.exports={activeVampiricTurn,dragonLanceDeclaration,fightingSpearDeclaration,settle};
