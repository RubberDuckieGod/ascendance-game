'use strict';

const {isDeepStrictEqual}=require('node:util');
const Bloodletter=require('./server/bloodletter-axe-1061.js');
const Channel=require('./server/arcane-channeling-1061.js');
const Starter=require('./server/starter-counter-1061.js');
const World=require('./public/enemy-world-v1074.js');
const Status=require('./public/status-rules-33627.js');
const Healing=require('./public/healing-summons-rules-33627.js');
const Lighting=require('./public/lighting-loot-rules-1061.js');
const HeroAttack=require('./public/enemy-hero-attack-v1074.js');
const Fletching=require('./public/owlbear-fletching-1061.js');
const Maul=require('./public/maul-of-the-mountain-1061.js');
const {hitFromActivation}=require('./server/dragonfire-counter-1061.js');
const {enemyEntryRoute}=require('./server/dragonfire-overwatch-1061.js');
const Q004=require('./public/q004-scout-journal-1061.js');
const Sword=require('./public/knights-longsword-1061.js');
const {commandedAttack}=require('./server/steel-longsword-riposte-1061.js');

const hero='Aldric';
const cardId='H001-010';
const unchanged=()=>({used:false,heal:0,encounter:null});
const identifier=value=>typeof value==='string'&&value.length>0&&value.length<=200;
const record=value=>!!value&&typeof value==='object'&&!Array.isArray(value);
const points=value=>Number.isSafeInteger(value)&&value>=0;
const revealed=tile=>!!tile&&tile.revealed!==false&&!tile.unrevealed&&!tile.faceDown;
const locationKey=value=>typeof value==='string'&&/^-?\d+,-?\d+$/.test(value)&&value.length<=32;

function indexedEnemy(g,enemyId){
 if(!identifier(enemyId))return null;
 let found=null;
 for(const [key,tile] of Object.entries(g?.tiles||{}))for(const enemy of tile?.enemies||[]){
  if(enemy?.roomEnemyId3301!==enemyId)continue;
  if(found)return null;
  found={enemy,key};
 }
 if(!found||!points(found.enemy.hp)||found.enemy.hp===0)return null;
 const id=World.enemyId(found.enemy);
 return Object.hasOwn(World.C.byId,id)?{...found,printed:World.C.byId[id]}:null;
}

function legacySpiderlingAttack(g,enemyId,witness,defender=hero){
 const target=World.find(g,enemyId,false),{hitId,heroKey,enemyKey,route}=witness||{};
 if(!target||target.en.roomEnemyId3301!==enemyId||!Sword.legacyEnemy(target.en)||
    hitId!==Sword.legacyHitId(g,target.en)||heroKey!==World.key(Status.position(g,defender))||
    enemyKey!==heroKey||!revealed(g.tiles?.[heroKey])||!Status.canEnemyTarget(g,defender)||
    (route===undefined?target.key!==enemyKey:Sword.legacyRoute(g,target,route)?.at(-1)!==enemyKey))return null;
 return {hitId,heroKey,enemyKey};
}
function legacySpiderlingDeclaredTarget(g,enemyId){
 const source=World.find(g,enemyId,false);
 if(!Sword.legacyEnemy(source?.en))return null;
 const context=World.context(g,source.en),threat=target=>['Aldric','Lyra','Seraphine'].includes(target.id)?0:target.threat;
 const compare=(a,b)=>World.B.distance(context,source.key,a.key)-World.B.distance(context,source.key,b.key)||
  a.hp-b.hp||threat(b)-threat(a);
 return World.B.legalHeroes(context).sort((a,b)=>source.en.behavior==='Skirmisher'&&a.hp!==b.hp?a.hp-b.hp:compare(a,b))[0]?.id??null;
}

function bracePaymentError(g,cardUid){
 const unit=Status.body(g,hero);
 if(!Healing.alive(g,hero)||Status.actionError(unit,{duringTurn:false}))return 'Aldric cannot play Brace right now.';
 const actions=Number(unit.actions||0),attackOnly=Number(unit.attackOnlyActions||0);
 if(!points(actions)||!points(attackOnly)||actions-attackOnly<2)return 'Brace requires two saved general Actions.';
 const held=(Array.isArray(g.heroHand)?g.heroHand:[]).filter(card=>card?.uid===cardUid);
 const card=held[0];
 // Older saves preserve the physical card ID and UID without its printed metadata.
 if(!identifier(cardUid)||held.length!==1||card.id!==cardId||(card.cost??2)!==2||(card.speed??'Reaction')!=='Reaction')
  return 'Aldric must hold the exact Brace card for this reaction.';
 return null;
}

function play(g,enemyId,cardUid,legacy){
 const target=legacy===undefined?indexedEnemy(g,enemyId):legacySpiderlingAttack(g,enemyId,legacy);
 if(!target)return {error:'Brace requires the original living Enemy in this room.'};
 const error=bracePaymentError(g,cardUid);
 if(error)return {error};
 return {enemyId,cardUid,enemyName:target.printed?.name??'Spiderling',...(legacy!==undefined?{legacyBrace1061:target}:{})};
}

function ballistaTarget(g,enemyId,witness,redirect){
 const shot=World.q010BallistaShot(g,witness?.index);
 if(!shot||enemyId!==shot.sourceId||witness.hitId!==shot.hitId||
    redirect&&(redirect.victim!==shot.victim||redirect.sourceId!==shot.sourceId)||
    !points(witness.die)||witness.die<1||witness.die>6||!points(witness.armor)||
    World.heroEffects(g,hero,'suppressDefense').length)return null;
 return {...shot,victim:redirect?.hero||shot.victim,enemyName:`Fortress Gate Ballista ${shot.index+1}`};
}

function playBallista(g,enemyId,cardUid,witness,redirect,interposed=false){
 const shot=ballistaTarget(g,enemyId,witness,redirect);
 if(!shot||shot.victim!==hero&&!interposed)return {error:'Brace requires the current Fortress Ballista Attack on Aldric.'};
 const error=bracePaymentError(g,cardUid);
 if(error)return {error};
 return {enemyId,cardUid,enemyName:shot.enemyName,q010BallistaBrace1061:{hitId:shot.hitId}};
}

function immediatePlay(g,played,source){
 const target=indexedEnemy(g,played?.enemyId),{hitId,heroKey,enemyKey,route}=source||{};
 if(!target||!identifier(hitId)||!hitFromActivation(g,target,hitId,true)||
    heroKey!==World.key(Status.position(g,hero))||!revealed(g.tiles?.[heroKey])||!revealed(g.tiles?.[enemyKey])||
    (route===undefined?target.key!==enemyKey:enemyEntryRoute(g,played.enemyId,route)?.at(-1)!==enemyKey))
  return {error:'Brace requires the original Enemy’s immediate Attack on Aldric.'};
 const context=World.context(g,target.enemy),distance=World.B.distance(context,enemyKey,heroKey);
 if(distance>World.B.attackRange(context,context.enemy,enemyKey,heroKey,distance))
  return {error:'Brace requires Aldric in range of the immediate Enemy Attack.'};
 return {...played,immediate:{hitId,heroKey,enemyKey}};
}

function defenseAttack(g,enemyId,source,{immediateEnemyId=null,legacy}={}){
 if(legacy!==undefined){
  const shot=legacySpiderlingAttack(g,enemyId,legacy);
  return shot&&{enemyId,enemyName:'Spiderling',hitId:shot.hitId};
 }
 const target=indexedEnemy(g,enemyId);
 const {hitId,heroKey,enemyKey,route,command}=source||{},immediate=immediateEnemyId!==null;
 if(!target||!identifier(hitId)||heroKey!==World.key(Status.position(g,hero))||!revealed(g.tiles?.[heroKey])||!revealed(g.tiles?.[enemyKey]))return null;
 let ordered=null;
 if(command!==undefined){
  if(!record(command)||route!==undefined)return null;
  ordered=commandedAttack(g,structuredClone(g),target,hero,{...source,enemyId},immediateEnemyId);
  if(!ordered)return null;
 }else if(immediate&&enemyId!==immediateEnemyId||!hitFromActivation(g,target,hitId,immediate)||
          (route===undefined?target.key!==enemyKey:enemyEntryRoute(g,enemyId,route)?.at(-1)!==enemyKey))return null;
 const ctx=World.context(g,target.enemy),distance=World.B.distance(ctx,enemyKey,heroKey);
 const range=Math.max(Number(ordered?.range)||0,Number(ctx.enemy.range)||0);
 if(distance>World.B.attackRange(ctx,ctx.enemy,enemyKey,heroKey,distance,range))return null;
 return {enemyId,enemyName:target.printed.name,hitId};
}

function oneActionDefenseCard(g,cardUid,id){
 const unit=Status.body(g,hero),held=(g.heroHand||[]).filter(card=>card?.uid===cardUid);
 return identifier(cardUid)&&held.length===1&&held[0].id===id&&held[0].cost===1&&held[0].speed==='Reaction'&&
  Healing.alive(g,hero)&&!g.campaign?.downtime&&!g.campaign?.campaignEnded&&!Status.actionError(unit,{duringTurn:false})&&
  !World.heroEffects(g,hero,'suppressDefense').length&&points(unit.actions)&&points(unit.attackOnlyActions??0)&&unit.actions-(unit.attackOnlyActions??0)>=1;
}

function raiseShield(g,enemyId,cardUid,source,options){
 const attack=oneActionDefenseCard(g,cardUid,'H001-007')&&defenseAttack(g,enemyId,source,options);
 return attack?{...attack,shieldUid:cardUid}:null;
}

function raiseShieldBallista(g,enemyId,cardUid,witness,redirect,interposed){
 const shot=oneActionDefenseCard(g,cardUid,'H001-007')&&ballistaTarget(g,enemyId,witness,redirect);
 return shot&&(shot.victim===hero||interposed)?{enemyId,enemyName:shot.enemyName,hitId:shot.hitId,shieldUid:cardUid}:null;
}

function canInterpose(g,cardUid,victim){
 const from=World.key(Status.position(g,hero));
 return victim!==hero&&World.party(g).includes(victim)&&Status.canEnemyTarget(g,victim)&&Status.canEnemyTarget(g,hero)&&
  World.key(Status.position(g,victim))===from&&oneActionDefenseCard(g,cardUid,'H001-009');
}

function interpose(g,enemyId,cardUid,victim,source,options){
 const attack=canInterpose(g,cardUid,victim)&&defenseAttack(g,enemyId,source,options);
 return attack?{...attack,cardUid,victim}:null;
}

function interposeBallista(g,enemyId,cardUid,victim,witness,redirect){
 const shot=canInterpose(g,cardUid,victim)&&ballistaTarget(g,enemyId,witness,redirect);
 return shot&&shot.victim===victim?{enemyId,enemyName:shot.enemyName,hitId:shot.hitId,cardUid,victim}:null;
}

function shieldDiscardError(game,cardUids){
 for(const uid of cardUids||[]){
  if((game.heroDiscard||[]).filter(card=>card.uid===uid&&card.id==='H001-007').length!==1||
     [...(game.heroHand||[]),...(game.heroDeck||[])].some(card=>card.uid===uid))return 'Aldric must discard the approved Raise Shield after its Attack.';
 }
 return null;
}

const lanceId='EQ033';
const conditionNames=rows=>Array.isArray(rows)?rows.map(Status.name).sort():[];
function dragonLanceCounter(g,played,hit,target){
 const {hitId,attackResolved,route,heroConditions,heroKey,enemyKey,heroHpBefore}=hit;
 const approvedHit=played.immediate?.hitId||played.defenseHitId;
 if(!Status.wearWeapon(g,hero,lanceId)||!Array.isArray(heroConditions)||Status.has({conditions:heroConditions},'Disarmed')||
    !identifier(approvedHit)||hitId!==approvedHit||attackResolved!==true||!hitFromActivation(g,target,hitId,!!played.immediate)||
    heroKey!==World.key(Status.position(g,hero))||heroHpBefore!==Number(g.hp)||
    (route===undefined?target.key!==enemyKey:enemyEntryRoute(g,played.enemyId,route)?.at(-1)!==enemyKey))return null;
 if(!isDeepStrictEqual(conditionNames(heroConditions),conditionNames(g.conditions)))return null;
 return {activationToken:hitId.slice(0,hitId.lastIndexOf('/')),hitId,heroConditions,
  ...(route?{route:structuredClone(route)}:{})};
}

function counter(g,played,hit){
 if(played?.q010BallistaBrace1061)return {error:'A Fortress Ballista is outside Brace’s ordinary Basic Attack targets.'};
 const legacy=played?.legacyBrace1061;
 const target=legacy?World.find(g,played.enemyId,false):indexedEnemy(g,played?.enemyId);
 if(!target||!identifier(played.cardUid))return {error:'This counterattack needs its current Brace and original Enemy.'};
 const {heroHpBefore,heroHpAfter,heroKey,enemyKey}=hit||{};
 const max=Math.max(Status.maxHp(g,hero),Number(Status.body(g,hero)?.hp||0));
 if(!points(heroHpBefore)||!points(heroHpAfter)||heroHpAfter===0||heroHpBefore>max||heroHpBefore-heroHpAfter<=2){
  return {error:'Aldric must survive more than two damage from the attack that triggered Brace.'};
 }
 if(!locationKey(heroKey)||!locationKey(enemyKey)||!Object.hasOwn(g.tiles,heroKey)||!Object.hasOwn(g.tiles,enemyKey)||
    !revealed(g.tiles[heroKey])||!revealed(g.tiles[enemyKey]))return {error:'Brace requires the current revealed locations of Aldric and his attacker.'};
 if(played.defenseHitId&&(hit.hitId!==played.defenseHitId||hit.attackResolved!==true))
  return {error:'Brace must counter the same resolved Attack.'};
 if(played.immediate&&(hit.hitId!==played.immediate.hitId||hit.attackResolved!==true||
    heroKey!==played.immediate.heroKey||enemyKey!==played.immediate.enemyKey))
  return {error:'Brace must counter the same resolved immediate Attack.'};
 if(legacy){
  if(!Sword.legacyEnemy(target.en)||!Status.canEnemyTarget(g,hero)||Status.actionError({...g,conditions:hit.heroConditions??g.conditions},{duringTurn:false})||
     hit.hitId!==legacy.hitId||hit.attackResolved!==true||heroKey!==legacy.heroKey||enemyKey!==legacy.enemyKey||Status.isConcealed(target.en))
   return {error:'Brace must counter the same resolved Spiderling Attack at Aldric’s Location.'};
  const defender={...g,conditions:hit.heroConditions??g.conditions};
  if(HeroAttack.crossbowUnloaded(defender,hero))return {error:HeroAttack.reloadError(defender,hero)};
  if(HeroAttack.arcaneBallistaExhausted(defender,hero))return {error:HeroAttack.arcaneBallistaError};
  return {...played,heroHpBefore,heroHpAfter,heroKey,enemyKey,hitId:legacy.hitId,attackResolved:true,heroConditions:defender.conditions};
 }
 const weapon=g.equipped?.[hero]?.Weapon;
 const axeEquipped=weapon==='EQ015'||g.equipped?.[hero]?.Offhand==='EQ015';
 const weaponConditions=(axeEquipped||['EQ054','EQ058'].includes(weapon))&&Array.isArray(hit.heroConditions)?hit.heroConditions:null;
 const defender=weaponConditions?{...g,conditions:weaponConditions}:g;
 const steelBrace=World.steelBattleAxe(defender,hero);
 if(steelBrace&&weapon==='EQ015'&&heroKey!==enemyKey)
  return {error:'Brace with the Steel Battle Axe requires the original attacker in Aldric’s Location.'};
 if(HeroAttack.reloadableCrossbow(defender,hero,'EQ054')&&HeroAttack.crossbowUnloaded(defender,hero))
  return {error:HeroAttack.reloadError(defender,hero)};
 const arcaneBallistaCopy=HeroAttack.arcaneBallistaCopy(defender,hero);
 if(arcaneBallistaCopy){
  if(HeroAttack.arcaneBallistaExhausted(defender,hero))return {error:HeroAttack.arcaneBallistaError};
  const {hitId,attackResolved,route}=hit;
  if(!identifier(hitId)||attackResolved!==true||!hitFromActivation(g,target,hitId,!!played.immediate)||
     heroKey!==World.key(Status.position(g,hero))||
     (route===undefined?target.key!==enemyKey:enemyEntryRoute(g,played.enemyId,route)?.at(-1)!==enemyKey))
   return {error:'Brace requires its original resolved Attack and the attacker’s legal entry.'};
  if(!HeroAttack.arcaneBallistaPlan(defender,hero,{tileKey:enemyKey,basic:true}))
   return {error:'Brace requires the original attacker in Aldric’s Arcane Ballista range.'};
 }
 const lance=dragonLanceCounter(g,played,hit,target);
 const qualifies=heroKey===enemyKey&&g.equipped?.[hero]?.Weapon==='EQ024'&&Healing.morningstarTarget(target.printed);
 const maulWeapon=Maul.weapon({...g,conditions:[]},hero);
 const vampiricWeapon=World.vampiricSwordCopy({...g,conditions:[]},hero);
 const starter=['EQ133','EQ134'].includes(g.equipped?.[hero]?.Weapon);
 const playedBrace={...played};
 delete playedBrace.dragonLanceBrace1061;
 if(starter&&heroKey!==enemyKey)return {error:'Brace with this Weapon requires the original attacker in Aldric’s Location.'};
 if((maulWeapon||vampiricWeapon)&&heroKey!==enemyKey)return {error:'Brace with this Weapon requires the original attacker in Aldric’s Location.'};
 return {...playedBrace,heroHpBefore,heroHpAfter,heroKey,enemyKey,qualifies,...(maulWeapon?{maulWeapon}:{}),
  ...(vampiricWeapon?{vampiricWeapon}:{}),
  ...(g.equipped?.[hero]?.Weapon==='EQ116'?{channelBrace1061:true}:{}),
  ...(starter?{starterCounterWeapon1061:true}:{}),
  ...(steelBrace?{steelBrace1061:true}:{}),
  ...(weaponConditions?{heroConditions:weaponConditions}:{}),
  ...(lance?{dragonLanceBrace1061:lance,hitId:lance.hitId,attackResolved:true,heroConditions:lance.heroConditions,route:lance.route}:{}),
  ...(arcaneBallistaCopy?{arcaneBallistaCopy,hitId:hit.hitId,attackResolved:true,...(hit.route?{route:hit.route}:{})}:{}),
  ...(played.immediate||played.defenseHitId?{hitId:hit.hitId,attackResolved:true}:{})};
}

function canReckless(g,approved){
 const source=indexedEnemy(g,approved?.enemyId);
 return !!source&&!approved?.immediate&&approved?.heroKey===approved?.enemyKey&&approved?.heroHpAfter>1&&
  identifier(approved.recklessHitId)&&hitFromActivation(g,source,approved.recklessHitId,false)&&
  World.recklessAssaultReady({...g,hp:approved.heroHpAfter,conditions:[]},hero);
}

function settleDragonLance(g,current,strike,options){
 const scope=current.dragonLanceBrace1061,frame=strike?.attack,target=indexedEnemy(g,current.enemyId);
 if(!scope||!target||bracePaymentError(g,current.cardUid)||strike.enemyId!==current.enemyId||
    frame?.weaponId!==lanceId||frame.attackerId!==hero||frame.attackerKind!=='hero'||frame.isAttack!==true||
    frame.weaponAttack!==true||frame.equipmentCard1061!=='BASIC'||frame.ranged!==false||frame.damageType!=='Physical'||
    !identifier(frame.eventId)||frame.equipmentRider1061||frame.grant||
    strike.beforeState?.activationToken!==scope.activationToken||!Array.isArray(strike.heroConditions)||
    !isDeepStrictEqual(conditionNames(strike.heroConditions),conditionNames(scope.heroConditions)))
  return {error:'Dragon Lance Brace requires the approved original Enemy activation and its paid Basic Weapon Attack.'};
 const {enemyHpBefore,enemyHpAfter,incoming,afterDamage,enemyConditions}=strike;
 if(enemyHpBefore!==Number(target.enemy.hp)||!points(enemyHpAfter)||!points(afterDamage)||
    enemyHpBefore-enemyHpAfter!==afterDamage||!Array.isArray(enemyConditions)||
    !isDeepStrictEqual(conditionNames(enemyConditions),conditionNames(target.enemy.conditions)))
  return {error:'Dragon Lance Brace must use the original Enemy’s verified Health and Conditions.'};
 const trial=structuredClone(g),original=indexedEnemy(trial,current.enemyId),enemy=original.enemy;
 if(!current.immediate)trial.phase='World Phase';
 if(original.key!==current.enemyKey){
  trial.tiles[original.key].enemies=trial.tiles[original.key].enemies.filter(unit=>unit!==enemy);
  (trial.tiles[current.enemyKey].enemies??=[]).push(enemy);
 }
 // Only the validated activation identity is taken from the witness. The room supplies other battle state.
 (enemy.enemyState1074??={}).activationToken=scope.activationToken;
 trial.hp=current.heroHpAfter;
 const attack={attackerId:hero,attackerKind:'hero',isAttack:true,weaponAttack:true,weaponId:lanceId,
  equipmentCard1061:'BASIC',ranged:false,melee:true,damageType:'Physical',eventId:frame.eventId};
 if(!World.dragonLanceBasicAttack(trial,enemy,attack)||Status.isConcealed(enemy)||
    World.wargHunterAttackBlocked(trial,hero,frame.eventId))
  return {error:'The original attacker must remain a legal Dragon Lance Reach target.'};
 Status.breakConcealment(trial);
 const withRules=options.withRules||((_,apply)=>apply());
 const damage=withRules(trial,()=>{
  const value=HeroAttack.resolve(trial,hero,{key:current.enemyKey},{primaryWeaponOnly:true,enemy,starterEventId:frame.eventId}).attackValue;
  const exposed=Number(Status.has(enemy,'Exposed'))*(1+Number(!!trial.shadowSignal));
  const expected=Math.max(1,value+exposed-World.enemyAttackPenalty(trial,enemy,attack)-World.effectiveEnemyArmor(trial,enemy,attack));
  if(incoming!==expected)return {error:'Dragon Lance Brace must use its canonical Attack value and the original Enemy’s Armor.'};
  const etched=HeroAttack.etchedWeaponAttack(trial,hero,{tileKey:current.enemyKey,basic:true});
  return World.damageEnemy(trial,enemy,expected,etched?{...attack,etchedWeapon1061:etched}:attack,{dragonfireAttack:false});
 });
 if(damage.error)return {error:damage.error};
 if(damage.damage!==afterDamage||Number(enemy.hp)!==enemyHpAfter)
  return {error:'Dragon Lance Brace damage must match the original Enemy’s defenses.'};
 const primaryDamage=Number(damage.actual),defeated=damage.defeated===true&&primaryDamage>=enemyHpBefore;
 const proof={hero,enemyId:current.enemyId,activationToken:scope.activationToken,cardUid:current.cardUid,
  attack,hpBefore:enemyHpBefore,hpAfter:enemyHpAfter,primaryDamage,defeated,fromKey:current.heroKey};
 const actions=Math.max(0,Number(g.actions||0)-2);
 trial.actions=points(options.dragonLanceActions)?Math.min(actions,options.dragonLanceActions):actions;
 if(defeated)trial.tiles[current.enemyKey].enemies=trial.tiles[current.enemyKey].enemies.filter(unit=>unit!==enemy);
 options.onDragonLanceBrace1061?.(trial,proof);
 return {...unchanged(),dragonLanceBrace1061:proof};
}

function settle(g,approved,strike,uses=[],options={}){
 const current=counter(g,approved,approved);
 if(current.error)return current;
 if(current.legacyBrace1061){
  const target=World.find(g,current.enemyId,false),maximum=Math.max(target.en.hp,Number(target.en.max||0),Number(target.en.maxHp||0));
  const {enemyId,hitId,enemyHpBefore,enemyHpAfter}=strike||{};
  if(enemyId!==current.enemyId||hitId!==current.hitId||!points(enemyHpBefore)||enemyHpBefore===0||enemyHpBefore>maximum||
     !points(enemyHpAfter)||enemyHpAfter>enemyHpBefore)return {error:'Brace must resolve a Basic against the approved Spiderling.'};
  const result={...unchanged(),legacyBrace1061:{targetId:enemyId,afterHp:enemyHpAfter}};
  if(!World.steelBattleAxe(g,hero)||enemyHpAfter>=Number(target.en.hp))return result;
  const trial=structuredClone(g),replayed=World.find(trial,enemyId,false);
  for(const prior of options.priorSteelDamage||[])World.rememberSteelDamage(trial,prior);
  replayed.en.hp=enemyHpAfter;
  const sundering=World.legacyBraceSundering1061(trial,replayed,target.en.hp,`${hitId}:brace-counter`);
  return sundering?{...result,sunderingBlow:sundering}:result;
 }
 if(current.arcaneBallistaCopy||approved.arcaneBallistaCopy||strike?.attack?.arcaneBallista1061)
  return settleArcaneBallista(g,approved,current,strike,options);
 if(strike?.attack?.weaponId===lanceId||current.dragonLanceBrace1061&&strike?.attack?.weaponAttack===true)
  return settleDragonLance(g,current,strike,options);
 const allowsEmber=current.heroKey===current.enemyKey&&options.allowDragonfire!==false&&World.dragonfireAvailable(g,hero);
 const wand=Status.wearWeapon(g,hero,'EQ073');
 const staff=g.equipped?.[hero]?.Weapon==='EQ116';
 const starterWeapon=current.starterCounterWeapon1061;
 const steelBrace=current.steelBrace1061;
 const flamingSword=current.heroKey===current.enemyKey&&!!World.flamingLongswordCopy(g,hero);
 const bloodletter=current.heroKey===current.enemyKey&&World.bloodletterAxe(g,hero);
 const reckless=approved.recklessAssault1061===true,health=strike?.recklessAssault1061;
 if(reckless?(!canReckless(g,{...current,recklessHitId:approved.recklessHitId})||!record(health)||health.heroHpBefore!==current.heroHpAfter||
    !points(health.heroHpAfter)):health!==undefined)
  return {error:'Reckless Assault requires the owner’s approved Brace Attack and exact Health payment.'};
 if(current.maulWeapon&&!Array.isArray(strike?.heroConditions))return {error:'The Maul counterattack needs Aldric’s current Conditions.'};
 const maulWeapon=current.maulWeapon&&Maul.weapon({...g,conditions:strike.heroConditions},hero);
 if(maulWeapon?strike?.maulWeapon1061!==maulWeapon:strike?.maulWeapon1061!==undefined)
  return {error:'Brace requires the actual equipped Maul for this Basic Attack.'};
 if(current.maulWeapon&&!maulWeapon&&strike?.attack?.weaponAttack===true)
  return {error:'Disarmed Aldric must make the counterattack without his Maul.'};
 if(current.vampiricWeapon&&!Array.isArray(strike?.heroConditions))return {error:'The Vampiric Longsword needs Aldric’s current Conditions.'};
 const vampiricWeapon=current.vampiricWeapon&&World.vampiricSwordCopy({...g,conditions:strike.heroConditions},hero);
 if(vampiricWeapon?strike?.vampiricWeapon1061!==vampiricWeapon:strike?.vampiricWeapon1061!==undefined)
  return {error:'Brace requires the actual equipped Vampiric Longsword for this Basic Attack.'};
 if(current.vampiricWeapon&&!vampiricWeapon&&strike?.attack?.weaponAttack===true)
  return {error:'Disarmed Aldric must make the counterattack without his Vampiric Longsword.'};
 const {enemyHpBefore,enemyHpAfter,incoming,afterDamage,beforeState,heroConditions}=strike||{};
 const frame=strike?.attack||strike;
 const hasHeavyCrossbow=g.equipped?.[hero]?.Weapon==='EQ054';
 if(hasHeavyCrossbow&&!Array.isArray(heroConditions))return {error:'The Heavy Crossbow counterattack needs Aldric’s current Conditions.'};
 const equipped=hasHeavyCrossbow?{...g,conditions:heroConditions}:g;
 const heavyCrossbow=hasHeavyCrossbow&&HeroAttack.reloadableCrossbow(equipped,hero,'EQ054');
 if(heavyCrossbow?frame?.weaponId!==heavyCrossbow.id:frame?.weaponId==='EQ054')
  return {error:'Brace requires the actual equipped Heavy Crossbow for this Basic Attack.'};
 if(heavyCrossbow&&HeroAttack.crossbowUnloaded(equipped,hero))return {error:HeroAttack.reloadError(equipped,hero)};
 const target=indexedEnemy(g,steelBrace?strike?.enemyId:current.enemyId);
 if(!target)return {error:'Brace needs its current surviving Attack target.'};
 const warChief=Q004.boundChief(g,target.enemy);
 const sovereign=World.q024SovereignTarget(g,target?.enemy);
 const fallenSun=World.q072Boss(g,target?.enemy)?.stage==='E125';
 if(!current.qualifies&&!wand&&!staff&&!allowsEmber&&!flamingSword&&!bloodletter&&!maulWeapon&&!vampiricWeapon&&!heavyCrossbow&&!warChief&&!sovereign&&!fallenSun&&!reckless&&!starterWeapon&&!steelBrace&&frame?.starterRiposte1061===undefined)return unchanged();
 const ranged=current.heroKey!==current.enemyKey;
 const invalidWeapon=wand?frame?.weaponAttack===true:!staff&&!heavyCrossbow&&!bloodletter&&!reckless&&!starterWeapon&&frame?.weaponAttack!==true&&(!allowsEmber||current.qualifies||flamingSword||maulWeapon||vampiricWeapon);
 if((steelBrace?strike?.sourceEnemyId!==current.enemyId:strike?.enemyId!==current.enemyId)||frame?.attackerId!==hero||frame.isAttack!==true||
    invalidWeapon||(frame.ranged===true)!==ranged||ranged&&!wand&&!staff&&!heavyCrossbow||
    typeof frame.damageType!=='undefined'&&String(frame.damageType).toLowerCase()!=='physical'){
  return {error:'The receipt must identify Aldric’s Basic counterattack on the original attacker.'};
 }
 const max=Math.max(target.enemy.hp,Number(target.enemy.max||0),Number(target.enemy.maxHp||0),target.printed.maxHp);
 if(!points(enemyHpBefore)||enemyHpBefore===0||enemyHpBefore>max||!points(enemyHpAfter)||enemyHpAfter>enemyHpBefore||
    !points(incoming)||incoming>9999||!points(afterDamage)||afterDamage!==enemyHpBefore-enemyHpAfter||
    !record(beforeState)||!Array.isArray(heroConditions))return {error:'The counterattack receipt does not match the Enemy’s current Health and damage.'};

 if(reckless&&beforeState.activationToken!==approved.recklessHitId.slice(0,approved.recklessHitId.lastIndexOf('/')))
  return {error:'Reckless Assault requires the attacker’s current Enemy activation.'};
 if(current.immediate&&beforeState.activationToken!==current.hitId.slice(0,current.hitId.lastIndexOf('/')))
  return {error:'Brace must use the immediate attacker’s current activation.'};
 const vampiricTurn=beforeState.activationToken;
 if(vampiricWeapon&&(!Array.isArray(strike.enemyConditions)||!identifier(frame.eventId)||typeof vampiricTurn!=='string'||
    !hitFromActivation(g,target,vampiricTurn+'/1',!!current.immediate)))
  return {error:'The Vampiric Longsword needs the original Basic Attack and Enemy activation.'};
 const trial=structuredClone(g),original=indexedEnemy(trial,target.enemy.roomEnemyId3301);
 // The standard phase worker runs Enemy attacks inside its World Phase.
 if(!current.immediate)trial.phase='World Phase';
 const enemy=original.enemy;
 enemy.hp=enemyHpBefore;
 enemy.enemyState1074=structuredClone(beforeState);
 if(Number.isSafeInteger(strike.enemyStatusSerial))enemy.statusEnemySerial33627=strike.enemyStatusSerial;
 if(original.key!==current.enemyKey){
  const origin=trial.tiles[original.key];
  origin.enemies=origin.enemies.filter(unit=>unit!==enemy);
  (trial.tiles[current.enemyKey].enemies??=[]).push(enemy);
 }
 const [x,y]=current.heroKey.split(',').map(Number);
 trial.hero={...trial.hero,x,y};
 trial.hp=current.heroHpAfter;
 trial.conditions=structuredClone(heroConditions);
 const actionError=Status.actionError(trial,{duringTurn:false});
 if(starterWeapon&&actionError)return {error:'Aldric must still be able to make the Brace Basic Attack.'};
 if(!starterWeapon&&(Status.has(trial,'Disarmed')||actionError)){
  if(frame.channelAttack1061!==undefined)return {error:'Aldric must still be able to use the Arcane Channeling Staff.'};
  if(reckless)return {error:'Aldric must still be able to attack with the Berserker’s Greataxe.'};
  if(heavyCrossbow)return {error:'Aldric must still be able to make this Heavy Crossbow Attack.'};
  return maulWeapon?{error:'Aldric must still be able to make this Maul Attack.'}:unchanged();
 }
 if(starterWeapon&&frame.weaponAttack!==!!World.starterCounterWeapon(trial,hero))
  return {error:'Brace must use Aldric’s actual equipped starter weapon.'};
 if(maulWeapon||vampiricWeapon||reckless||heavyCrossbow||staff||starterWeapon||steelBrace){
  if(!Array.isArray(strike.enemyConditions)||!identifier(frame.eventId))return {error:'The Brace counterattack needs its original Attack and Enemy Conditions.'};
  enemy.conditions=structuredClone(strike.enemyConditions);
  if(Status.isConcealed(enemy))return {error:'The original attacker must remain a legal target.'};
 }
 if(steelBrace){
  const source=indexedEnemy(trial,current.enemyId);
  if(!World.steelBattleAxe(trial,hero)||!source||Status.isConcealed(source.enemy)||
     (source.enemy!==enemy&&(source.key!==current.enemyKey||target.key!==current.enemyKey)))
   return {error:'Brace requires the Steel Battle Axe and the original legal attacker.'};
  const redirect=World.A.redirectTarget(World.context(trial,source.enemy,{attack:frame,preview:true}),frame);
  const actual=redirect.redirectUid?World.find(trial,redirect.redirectUid,false)?.en:source.enemy;
  if(actual!==enemy)return {error:'Brace must hit its original attacker or the legal Bodyguard.'};
  for(const use of options.priorSteelDamage||[])World.rememberSteelDamage(trial,use);
 }
 if(heavyCrossbow&&!Fletching.rangedAttack(trial,hero,{tileKey:current.enemyKey,basic:true}))
  return {error:'Brace still requires the original attacker in Aldric’s Heavy Crossbow range.'};
 if(wand||staff){
  const origin=trial.tiles[current.heroKey],destination=trial.tiles[current.enemyKey];
  const distance=World.B.distance(World.context(trial,enemy),current.heroKey,current.enemyKey);
  const range=Lighting.attackRange(trial,hero,1+Number(origin.id==='L017'),origin,destination);
  if(Status.isConcealed(enemy)||distance>range)return {error:'Brace still requires the original attacker in Aldric’s Weapon range.'};
 }

 if(bloodletter){
  if(!Array.isArray(strike.enemyConditions))return {error:'Deep Wounds requires the original attacker’s current Conditions.'};
  enemy.conditions=structuredClone(strike.enemyConditions);
 }
 if(flamingSword){
  if(!Array.isArray(strike.enemyConditions))return {error:'The Flaming Longsword counterattack needs the Enemy’s current Conditions.'};
  enemy.conditions=structuredClone(strike.enemyConditions);
  for(const use of options.flamingLongswordUses||[])World.rememberFlamingLongsword(trial,use);
 }

 const withRules=options.withRules||((_,apply)=>apply());
 const etchedWeapon1061=HeroAttack.etchedWeaponAttack(trial,hero,{tileKey:current.enemyKey,basic:true});
 const attack={attackerId:hero,attackerKind:'hero',isAttack:true,weaponAttack:frame.weaponAttack===true,ranged,melee:!ranged,
  damageType:'Physical',etchedWeapon1061,...(maulWeapon||vampiricWeapon||reckless||heavyCrossbow||staff||starterWeapon||steelBrace?{eventId:frame.eventId}:{}),
  ...(heavyCrossbow?{weaponId:heavyCrossbow.id}:{}),
  ...(reckless?{recklessAssault1061:true}:{})};
 const channelCard=trial.heroHand?.find(card=>card.id===cardId&&card.uid===current.cardUid);
 const channel=Channel.settle(trial,hero,channelCard,attack,frame.channelAttack1061,incoming);
 if(channel.error)return channel;
 const starter=Starter.settle(trial,hero,enemy,attack,current.cardUid,1,incoming,frame.starterRiposte1061,'Brace');
 if(starter.error)return starter;
 let missingRoll=false;
 const hadWard=Status.has(enemy,'Ward');
 const flamingLongswordRolls=flamingSword?strike.flamingLongswordRolls1061:null;
 const wound=Bloodletter.damage(trial,enemy,hero,strike.deepWoundsRolls1061,rules=>withRules(trial,()=>World.damageEnemy(trial,enemy,channel.incoming+starter.damage,attack,{...rules,
  dragonfireAttack:false,maulAttack:!!maulWeapon,flamingLongswordRolls,recordFlamingLongswordRolls:(kind,roll)=>{if(flamingLongswordRolls?.[kind]!==roll)missingRoll=true},
  flamingLongswordTurn:current.immediate?World.flamingLongswordTurn(g):null,vampiricLongsword:false,
  ...(steelBrace?{sunderingBlow:true}:{}),
 })));
 if(wound.error)return wound;
 const damage=wound.result;
 if(damage.error)return {error:damage.error};
 if(missingRoll||damage.damage!==afterDamage||enemy.hp!==enemyHpAfter)return {error:'The counterattack damage no longer matches the Enemy’s defenses.'};
 if(heavyCrossbow&&trial[HeroAttack.explosiveCrossbowField]?.[heavyCrossbow.copy]!==true)
  return {error:'Brace must unload the physical Heavy Crossbow after firing.'};
 if(reckless&&trial.hp!==health.heroHpAfter)return {error:'Reckless Assault requires the exact Health payment.'};
 const recklessBrace1061=reckless?{eventId:frame.eventId,enemyId:current.enemyId,heroHpBefore:health.heroHpBefore,
  heroHpAfter:health.heroHpAfter,enemyHpAfter}:null;
 const wandCurseProof1061=wand?World.wandCurseCounterProof(g,trial,enemy,hero,{eventId:frame.eventId,
  damage:damage.damage,enemyStatusSerial:strike.enemyStatusSerial}):null;
 if(wandCurseProof1061?.error)return wandCurseProof1061;
 const ember=allowsEmber&&identifier(frame.eventId)&&withRules(trial,()=>World.resolveDragonfire(trial,enemy,hero,damage.primaryDamage??damage.damage,frame.eventId,{vampiricLongsword:false}));
 let vampiricBrace;
 if(vampiricWeapon){
  for(const proof of options.vampiricUses||[])World.rememberVampiricBrace(trial,proof);
  const effects=withRules(trial,()=>World.vampiricLongswordFollowThrough(trial,enemy,hero,enemyHpBefore-enemy.hp,attack,{vampiricTurn}));
  vampiricBrace={hero,enemyId:current.enemyId,weapon:vampiricWeapon,eventId:frame.eventId,turn:vampiricTurn,
   enemyHpBefore,enemyHpAfter:Number(enemy.hp),heroHpBefore:current.heroHpAfter,heroHpAfter:Number(trial.hp),effects};
 }
 const maulOffer=maulWeapon&&enemy.hp>0?Maul.pending(trial,hero)[0]:null;
 const result={...unchanged(),...(warChief&&enemy.hp===0?{q004ChiefDefeat:{enemyId:current.enemyId,hpBefore:enemyHpBefore}}:{}),
  ...(staff?{channelBraceAfterHp:Number(enemy.hp)}:{}),...(channel.proof?{channelAttack1061:channel.proof}:{}),
  ...(starterWeapon?{afterHp:Number(enemy.hp)}:{}),
  ...(starter.proof?{starterRiposte1061:starter.proof}:{}),
  ...(sovereign&&World.q024SovereignVictory(trial)?{q024SovereignDefeat:{enemyId:current.enemyId,hpBefore:enemyHpBefore}}:{}),
  ...(fallenSun&&World.q072VictoryEvidence(trial)?{q072FallenSunDefeat:{enemyId:current.enemyId,hpBefore:enemyHpBefore}}:{}),
  ...(vampiricBrace?{vampiricBrace}:{}),
  ...(heavyCrossbow?{heavyCrossbowCopy:heavyCrossbow.copy}:{}),
  ...(recklessBrace1061?{recklessBrace1061}:{}),
  ...(wound.proof?{deepWounds:wound.proof}:{}),
  ...(damage.sunderingBlow?{sunderingBlow:damage.sunderingBlow}:{}),
  ...(wandCurseProof1061?{wandCurseProof1061}:{}),...(damage.flamingLongsword?{flamingLongsword:damage.flamingLongsword}:{}),
  ...(maulWeapon&&current.immediate?{maulAfterHp:Number(enemy.hp)}:{}),
  ...(maulOffer?{maulOffer,maulBefore:{enemyId:current.enemyId,activation:Number(enemy.enemyState1074?.activationSerial||0),
   moves:Number(enemy.enemyState1074?.movedThisActivation||0),hpAfter:Number(enemy.hp)}}:{}),
  ...(ember?{dragonfire:{hero,receipt:trial[World.dragonfireField][hero],targetId:current.enemyId,
  baseHp:enemyHpAfter,afterHp:Number(enemy.hp),damage:ember.damage}}:{})};
 if(Object.hasOwn(damage.flamingLongsword||{},'ignite'))options.onIgniteProtection?.({enemyId:current.enemyId,
  wardSpent:hadWard&&!Status.has(enemy,'Ward'),zeal:enemy.enemyState1074?.receipts?.Zeal});
 if(!current.qualifies||enemy.hp!==0)return result;

 const encounter=options.encounter?options.encounter(g,target.enemy):Healing.divineResolveEncounter(g,target.enemy);
 if(!encounter)return result;
 const previous=new Set([...(Array.isArray(g.divineResolve1061)?g.divineResolve1061:[]),...(Array.isArray(uses)?uses:[])]);
 if(previous.has(encounter))return result;
 trial.divineResolve1061=[...previous];
 const heal=withRules(trial,()=>Healing.divineResolve(trial,hero,enemy,{encounter,actor:hero}));
 return trial.divineResolve1061.includes(encounter)?{...result,used:true,heal,encounter}:result;
}

function settleArcaneBallista(g,approved,current,strike,options){
 const frame=strike?.attack,copy=current.arcaneBallistaCopy;
 const proof={copy,cardUid:current.cardUid},ranged=current.heroKey!==current.enemyKey;
 if(!copy||copy!==approved.arcaneBallistaCopy||strike?.sourceEnemyId!==current.enemyId||frame?.attackerId!==hero||
    frame.isAttack!==true||frame.weaponAttack!==true||frame.weaponId!=='EQ058'||frame.damageType!=='Force'||frame.ranged!==ranged||
    !identifier(frame.eventId)||!isDeepStrictEqual(proof,frame.arcaneBallista1061)||!Array.isArray(strike.heroConditions)||
    !Array.isArray(strike.enemyConditions)||!record(strike.beforeState)||
    (strike.sourceActivationToken??strike.beforeState.activationToken)!==current.hitId.slice(0,current.hitId.lastIndexOf('/')))
  return {error:'Brace needs the exact ready Arcane Ballista and its approved Force Attack.'};
 const trial=structuredClone(g),source=indexedEnemy(trial,current.enemyId);
 if(!current.immediate)trial.phase='World Phase';
 trial.hp=current.heroHpAfter;trial.conditions=structuredClone(strike.heroConditions);
 if(Status.actionError(trial,{duringTurn:false})||HeroAttack.arcaneBallistaCopy(trial,hero)!==copy||
    !HeroAttack.arcaneBallistaPlan(trial,hero,{tileKey:current.enemyKey,basic:true}))
  return {error:'Aldric must still be able to fire the approved Arcane Ballista.'};
 if(source.key!==current.enemyKey){
  trial.tiles[source.key].enemies=trial.tiles[source.key].enemies.filter(enemy=>enemy!==source.enemy);
  (trial.tiles[current.enemyKey].enemies??=[]).push(source.enemy);
 }
 const redirect=World.A.redirectTarget(World.context(trial,source.enemy,{attack:frame,preview:true}),frame);
 const guard=redirect.redirectUid&&World.find(trial,redirect.redirectUid,false);
 const enemy=guard?.key===current.enemyKey?guard.en:source.enemy,targetId=enemy.roomEnemyId3301;
 if(strike.enemyId!==targetId)return {error:'Brace must attack the original Enemy or its legal Bodyguard.'};
 const original=indexedEnemy(g,targetId)?.enemy;
 const warChief=Q004.boundChief(g,original),sovereign=original&&World.q024SovereignTarget(g,original);
 const fallenSun=World.q072Boss(g,original)?.stage==='E125';
 const max=Math.max(enemy.hp,Number(enemy.max||0),Number(enemy.maxHp||0),Number(World.C.byId[World.enemyId(enemy)]?.maxHp||0));
 if(!points(strike.enemyHpBefore)||strike.enemyHpBefore===0||strike.enemyHpBefore>max||!points(strike.enemyHpAfter)||
    strike.afterDamage!==strike.enemyHpBefore-strike.enemyHpAfter||!points(strike.incoming))
  return {error:'The counterattack receipt does not match the Enemy’s current Health and damage.'};
 enemy.hp=strike.enemyHpBefore;
 enemy.conditions=structuredClone(strike.enemyConditions);
 if(Status.isConcealed(enemy))return {error:'The original attacker must remain a legal target.'};
 enemy.enemyState1074=structuredClone(strike.beforeState);
 const attack={attackerId:hero,attackerKind:'hero',isAttack:true,weaponAttack:true,weaponId:'EQ058',arcaneBallista1061:proof,
  ranged,melee:!ranged,damageType:'Force',eventId:frame.eventId,etchedWeapon1061:HeroAttack.etchedWeaponAttack(trial,hero,{tileKey:current.enemyKey,basic:true})};
 const value=HeroAttack.arcaneBallistaCounterValue(trial,hero,current.enemyKey,enemy,attack,1);
 if(strike.incoming!==value)return {error:'Brace must use Aldric’s actual Arcane Ballista Attack value.'};
 const apply=options.withRules||((_,run)=>run());
 const damage=apply(trial,()=>World.damageEnemy(trial,enemy,value,attack,{dragonfireAttack:false}));
 if(damage.error||damage.damage!==strike.afterDamage||enemy.hp!==strike.enemyHpAfter)
  return {error:'The counterattack damage no longer matches the Enemy’s defenses.'};
 if(!HeroAttack.arcaneBallistaExhausted(trial,hero))return {error:'Brace must exhaust the physical Arcane Ballista after firing.'};
 const ember=!ranged&&options.allowDragonfire!==false&&apply(trial,()=>World.resolveDragonfire(trial,enemy,hero,damage.damage,frame.eventId));
 return {...unchanged(),arcaneBallistaCopy:copy,targetId,afterHp:Number(enemy.hp),
  strike:{hero,targetId,eventId:frame.eventId,afterHp:strike.enemyHpAfter},
  ...(ember?{dragonfire:{hero,targetId,receipt:trial[World.dragonfireField][hero],baseHp:strike.enemyHpAfter,
   afterHp:Number(enemy.hp),damage:ember.damage}}:{}),
  ...(enemy.hp===0&&warChief?{q004ChiefDefeat:{enemyId:targetId,hpBefore:strike.enemyHpBefore}}:{}),
  ...(sovereign&&World.q024SovereignVictory(trial)?{q024SovereignDefeat:{enemyId:targetId,hpBefore:strike.enemyHpBefore}}:{}),
  ...(fallenSun&&World.q072VictoryEvidence(trial)?{q072FallenSunDefeat:{enemyId:targetId,hpBefore:strike.enemyHpBefore}}:{})};
}

module.exports={play,playBallista,immediatePlay,defenseAttack,raiseShield,raiseShieldBallista,interpose,interposeBallista,shieldDiscardError,counter,canReckless,settle,legacySpiderlingAttack,legacySpiderlingDeclaredTarget};
