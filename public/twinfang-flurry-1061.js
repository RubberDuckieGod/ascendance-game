/* EQ041 Flurry — one ordinary free Move after the paid Basic and its Twin Strike hit. */
(function(root){
 'use strict';
 const node=typeof module==='object'&&module.exports;
 const load=(path,global)=>node?require(path):root[global];
 const W=()=>load('./enemy-world-v1074.js','ascEnemyWorld1074');
 const S=()=>load('./status-rules-33627.js','ascStatusRules33627');
 const Q=()=>load('./quick-strike-rules-1061.js','ascQuickStrike1061');
 const I=()=>load('./equipment-instances-1061.js','ascEquipmentInstances1061');
 const field='twinfangFlurry1061',op='TWINFANG_FLURRY_1061';
 const precisionField='twinfangPrecisionBolt1061',declinePrecisionOp='DECLINE_TWINFANG_PRECISION_1061';
 const cardRoutes=Object.freeze({
  Mira:{cardId:'H010-001',accept:'acceptTwinfangPrecision1061',decline:declinePrecisionOp,eventPrefix:'TWINFANG-PRECISION:'},
  Lyra:{cardId:'H002-001',claim:'twinfangQuickStrike1061',accept:'acceptTwinfangQuickStrike1061',decline:'DECLINE_TWINFANG_QUICK_STRIKE_1061',eventPrefix:'TWINFANG-QUICK-STRIKE:'},
 });
 const exposeWeaknessRoute={cardId:'H002-003',claim:'twinfangExposeWeakness1061',accept:'acceptTwinfangExposeWeakness1061',
  decline:'DECLINE_TWINFANG_EXPOSE_WEAKNESS_1061',eventPrefix:'TWINFANG-EXPOSE-WEAKNESS:'};
 const backstabRoute={cardId:'H002-002',claim:'twinfangBackstab1061',accept:'acceptTwinfangBackstab1061',
  decline:'DECLINE_TWINFANG_BACKSTAB_1061',eventPrefix:'TWINFANG-BACKSTAB:'};
 const shadowAmbushRoute={cardId:'H002-005',cost:2,requiresStealth:true,claim:'twinfangShadowAmbush1061',accept:'acceptTwinfangShadowAmbush1061',
  decline:'DECLINE_TWINFANG_SHADOW_AMBUSH_1061',eventPrefix:'TWINFANG-SHADOW-AMBUSH:'};
 const deathFromShadowsRoute={cardId:'H002-020',cost:2,requiresStealth:true,claim:'twinfangDeathFromShadows1061',
  accept:'acceptTwinfangDeathFromShadows1061',decline:'DECLINE_TWINFANG_DEATH_FROM_SHADOWS_1061',eventPrefix:'TWINFANG-DEATH-FROM-SHADOWS:'};
 function cardRoute(hero,cardId){
  if(hero==='Lyra'&&cardId===exposeWeaknessRoute.cardId)return exposeWeaknessRoute;
  if(hero==='Lyra'&&cardId===backstabRoute.cardId)return backstabRoute;
  if(hero==='Lyra'&&cardId===shadowAmbushRoute.cardId)return shadowAmbushRoute;
  if(hero==='Lyra'&&cardId===deathFromShadowsRoute.cardId)return deathFromShadowsRoute;
  const route=Object.hasOwn(cardRoutes,hero)?cardRoutes[hero]:null;
  return route&&(cardId===undefined||route.cardId===cardId)?route:null;
 }
 function cardDeclineOp(hero,op){
  return typeof op==='string'&&(op===cardRoute(hero)?.decline||hero==='Lyra'&&
   [exposeWeaknessRoute.decline,backstabRoute.decline,shadowAmbushRoute.decline,deathFromShadowsRoute.decline].includes(op));
 }
 const location=(game,hero)=>W().key(S().position(game,hero));
 function copyId(game,hero){
  if(!S().wearWeapon(game,hero,'EQ041'))return null;
  return I().equippedAt(game,hero,'Weapon')?.instanceId??'EQ041';
 }
 function record(game,hero){
  const store=game?.enemyRules1074,record=store?.[field]?.[hero];
  return record&&store.scope===W().scope(game)&&record.round===game.round&&
   record.activation===Q().activation(game,hero)?.start?record:null;
 }
 function used(game,hero){return !!record(game,hero)}
 function offer(game,hero){
  const ready=record(game,hero);
  return ready&&!ready.finished&&ready.from===location(game,hero)&&ready.weapon===copyId(game,hero)&&
   ready.actions===Number(S().body(game,hero)?.actions)?ready:null;
 }
 function paidCard(game,hero,cardUid,cardId){
  const route=cardRoute(hero,cardId),discard=hero==='Lyra'?game?.lyraDiscard:S().body(game,hero)?.discard;
  return !!route&&typeof cardUid==='string'&&!!cardUid&&discard?.some(card=>card.id===route.cardId&&card.uid===cardUid);
 }
 function lyraCardReady(game,hero,card){
  const route=card?.id&&cardRoute(hero,card.id),unit=S().body(game,hero);
  return hero==='Lyra'&&!!route&&card.speed==='Action'&&Number(card.cost)===(route.cost??1)&&!!card.uid&&
   (!route.requiresStealth||!!unit?.stealth||S().has(unit,'Stealth'))&&
   !!copyId(game,hero)&&!used(game,hero)&&!I().weaponEtchingDamage(game,hero,'EQ041')&&
   !cardOffer(game,hero)&&game.lyraHand?.some(held=>held.uid===card.uid&&held.id===card.id);
 }
 function precisionPrimaryEvent(game,hero,card,enemy){
  const events=game?.pendingEnemyEvents1074;
  const event=events?.length===1&&events[0],attack=event?.attack;
  if(hero!=='Mira'||!paidCard(game,hero,card?.uid)||card.id!=='H010-001'||!attack||
     attack.attackerId!==hero||attack.attackerKind!=='hero'||attack.isAttack!==true||attack.equipmentCard1061!==card.id||
     typeof attack.eventId!=='string'||!attack.eventId||
     attack.grant||attack.equipmentRider1061||attack.twinfangStrike1061!==undefined||
     attack.equipmentCardUid1061!==undefined&&attack.equipmentCardUid1061!==card.uid)return null;
  const target=W().find(game,event.enemyId,false);
  return target?.key===location(game,hero)&&(!enemy||target.en===enemy)?event:null;
 }
 function cardOffer(game,hero){
  const store=game?.enemyRules1074,entry=store?.[precisionField]?.[hero],body=entry&&S().body(game,hero);
  if(!entry||entry.declineCommand||entry.strikeEventId||store.scope!==W().scope(game)||entry.round!==game.round||game.phase!=='Hero Phase'||
     (game.roomAuthority3300?.turnHero??game.activeHero)!==hero||game.campaign?.downtime||game.campaign?.campaignEnded||
     entry.activation!==Q().activation(game,hero)?.start||entry.actions!==Number(body?.actions)||
     entry.weapon!==copyId(game,hero)||I().weaponEtchingDamage(game,hero,'EQ041')||used(game,hero)||
     entry.from!==location(game,hero)||!paidCard(game,hero,entry.cardUid,entry.cardId)||!(Number(body?.hp)>0)||S().offBoard(body))return null;
  return entry;
 }
 function cardTarget(game,hero){
  const entry=cardOffer(game,hero);
  if(!entry)return null;
  const target=W().find(game,entry.enemyId,false);
  return target?.key===entry.from&&target.t.revealed!==false&&!target.t.unrevealed&&!target.t.faceDown&&
   !S().isConcealed(target.en)?target:null;
 }
 function exposedForTwinStrike(offer,enemy){
  return offer?.cardId===exposeWeaknessRoute.cardId&&S().has(enemy,'Exposed');
 }
 function consumeTwinStrikeExposed(offer,enemy){
  if(!exposedForTwinStrike(offer,enemy))return false;
  S().remove(enemy,'Exposed');delete enemy.exposedExpiresRound;
  return true;
 }
 function backstabPrimary(game,hero,{key,en},attack){
  const value=load('./enemy-hero-attack-v1074.js','ascEnemyHeroAttack1074');
  const status=S(),body=status.body(game,hero),world=W(),exposed=status.has(en,'Exposed');
  const stealth=!!body?.stealth||status.has(body,'Stealth');
  const base=value.resolve(game,hero,{key},{enemy:en,starterEventId:attack.eventId}).attackValue;
  const frame={...attack,attackerKind:'hero'};
  const armor=world.effectiveEnemyArmor(game,en,frame);
  const exposedBonus=Number(exposed)+Number(exposed&&!!game.shadowSignal);
  const attackValue=Math.max(0,base+2*Number(stealth)+exposedBonus-world.enemyAttackPenalty(game,en,frame));
  return {attackValue,armor,damage:Math.max(1,attackValue-armor)};
 }
 function cardAttackAmount(game,hero,{key,en},attack,offer){
  const value=load('./enemy-hero-attack-v1074.js','ascEnemyHeroAttack1074');
  const base=value.resolve(game,hero,{key},{enemy:en,starterEventId:attack.eventId}).attackValue;
  const world=W(),armor=world.effectiveEnemyArmor(game,en,attack),exposed=exposedForTwinStrike(offer,en);
  return Math.max(1,base+Number(exposed)+Number(exposed&&!!game.shadowSignal)-world.enemyAttackPenalty(game,en,attack)-armor)-1;
 }
 function cardDeclineReceipt(game,hero,commandId){
  const store=game?.enemyRules1074,entry=store?.[precisionField]?.[hero];
  return entry&&store.scope===W().scope(game)&&entry.declineCommand===commandId?entry:null;
 }
 function declineCard(game,hero,{id,receiptId,eventId,op}={}){
  const pending=cardOffer(game,hero);
  if(!pending||!id||pending.receiptId!==receiptId||pending.eventId!==eventId||op&&cardRoute(hero,pending.cardId)?.decline!==op)
   return {error:'This Twin Strike choice has expired.'};
  pending.declineCommand=id;
  return {cost:0,declined:true,receiptId,eventId};
 }
 function completeCard(game,hero,pending,strikeEventId){
  const entry=game.enemyRules1074?.[precisionField]?.[hero];
  if(!entry||entry.eventId!==pending.eventId||entry.declineCommand||entry.strikeEventId)return false;
  entry.strikeEventId=strikeEventId;
  arm(game,hero,{firstEventId:entry.eventId,secondEventId:strikeEventId,enemyId:entry.enemyId});
  return true;
 }
 function armCard(game,hero,{receiptId,cardUid,cardId,eventId,enemyId},hit){
  const activation=Q().activation(game,hero)?.start,weapon=copyId(game,hero),from=location(game,hero);
  if(!activation||!weapon||!receiptId||!eventId||!enemyId||used(game,hero)||!paidCard(game,hero,cardUid,cardId)||
     hit?.eventId!==eventId||hit.enemyId!==enemyId||hit.hpAfter<=0||hit.tileAfter!==from)return null;
  const store=W().state(game),entries=store[precisionField]??={};
  if(entries[hero]?.activation===activation&&!entries[hero].declineCommand)return null;
  entries[hero]={receiptId,cardUid,eventId,enemyId,activation,weapon,from,round:game.round,actions:Number(S().body(game,hero).actions)};
  if([exposeWeaknessRoute.cardId,backstabRoute.cardId,shadowAmbushRoute.cardId,deathFromShadowsRoute.cardId].includes(cardId))
   entries[hero].cardId=cardId;
  if(cardTarget(game,hero))return entries[hero];
  delete entries[hero];
  return null;
 }
 function pending(game,hero){
  const entry=game?.healingEntries33627?.[hero];
  return !!cardOffer(game,hero)||!!offer(game,hero)||entry?.twinfangFlurry1061===true&&entry.round===game.round&&entry.tileKey===location(game,hero);
 }
 function moves(game,hero){
  const active=offer(game,hero);
  return active?Q().connectedMoves(game,hero,active.from,{allowEngagementExceptions:true}):[];
 }
 function arm(game,hero,{firstEventId,secondEventId,enemyId}){
  const activation=Q().activation(game,hero)?.start,weapon=copyId(game,hero),from=location(game,hero);
  if(!activation||!weapon||!from||used(game,hero)||!firstEventId||!secondEventId||
     firstEventId===secondEventId||!enemyId)return false;
  // Even if this paid pair leaves no legal Move, Twin Strike still used this activation.
  const finished=!Q().connectedMoves(game,hero,from,{allowEngagementExceptions:true}).length;
  const store=W().state(game);
  (store[field]??={})[hero]={firstEventId,secondEventId,enemyId,activation,weapon,from,round:game.round,
   actions:Number(S().body(game,hero).actions),finished};
  return !finished;
 }
 function forfeit(game,hero){
  const ready=record(game,hero);
  if(ready)ready.finished=true;
 }
 function decide(game,hero,{eventId,tileKey,choices={}}={},context={}){
  const ready=offer(game,hero);
  if(!ready||ready.secondEventId!==eventId)return {error:'This Flurry choice has expired.'};
  if(tileKey===null){forfeit(game,hero);return {cost:0,finished:true};}
  const move=moves(game,hero).find(candidate=>candidate.tileKey===tileKey);
  if(!move)return {error:'Choose a legal connected Location for Flurry.'};
  const result=Q().performFreeMove(game,hero,move,choices,context);
  if(result.error)return result;
  ready.finished=true;
  if(result.entryReceipt){
   result.entryReceipt.twinfangFlurry1061=true;
   game.healingEntries33627[hero].twinfangFlurry1061=true;
  }
  const message=`Twinfang Blades — Flurry: ${hero} enters ${move.name}${move.cost?` for ${move.cost} additional Action${move.cost===1?'':'s'}`:''}.`;
  if(context.log)context.log(message);else (game.adventureLog??=[]).unshift(message);
  return result;
 }
 const api={field,op,precisionField,declinePrecisionOp,copyId,used,offer,cardRoute,lyraCardReady,cardOffer,cardTarget,
  armCard,completeCard,declineCard,cardDeclineReceipt,cardDeclineOp,cardAttackAmount,consumeTwinStrikeExposed,backstabPrimary,precisionPrimaryEvent,
  precisionOffer:cardOffer,precisionTarget:cardTarget,pending,moves,arm,forfeit,decide};
 if(node)module.exports=api;else root.ascTwinfangFlurry1061=api;
})(globalThis);
