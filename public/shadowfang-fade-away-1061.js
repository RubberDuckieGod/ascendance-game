/* EQ042 Shadowfang — an optional, bounded move after the wearing Hero deals damage. */
(function(root){
 'use strict';
 const node=typeof module==='object'&&module.exports;
 const load=(path,global)=>node?require(path):root[global];
 const W=()=>load('./enemy-world-v1074.js','ascEnemyWorld1074');
 const S=()=>load('./status-rules-33627.js','ascStatusRules33627');
 const Q=()=>load('./quick-strike-rules-1061.js','ascQuickStrike1061');
 const I=()=>load('./equipment-instances-1061.js','ascEquipmentInstances1061');
 const field='shadowfangFadeAway1061',op='SHADOWFANG_FADE_AWAY_1061';
 const from=(game,hero)=>W().key(S().position(game,hero));
 function copyId(game,hero){
  if(!S().wearWeapon(game,hero,'EQ042'))return null;
  return I().equippedAt(game,hero,'Weapon')?.instanceId??'EQ042';
 }
 function strikeFromDarkness(game,enemy,attack){
  if(attack?.isAttack!==true||attack.attackerKind!=='hero'||attack.equipmentRider1061||!enemy)return 0;
  const hero=attack.attackerId,round=Number(game.round);
  if(!game.partyHeroes?.includes(hero)||!(Number(S().body(game,hero)?.hp)>0)||!copyId(game,hero))return 0;
  const activation=enemy.enemyState1074?.activationToken;
  const activated=Number(enemy.activatedRound)===round||Number(enemy.activatedRound33612)===round||
   typeof activation==='string'&&activation.startsWith(W().phaseToken(game)+':');
  return Number.isSafeInteger(round)&&round>=1&&!activated?2:0;
 }
 function offer(game,hero){
  const store=game?.enemyRules1074,receipt=store?.[field]?.[hero];
  if(!receipt||store.scope!==W().scope(game)||receipt.round!==game.round||
     receipt.activation!==Q().activation(game,hero)?.start||receipt.fromKey!==from(game,hero)||
     Number(S().body(game,hero)?.actions)<receipt.actions||receipt.weapon!==copyId(game,hero))return null;
  return receipt;
 }
 function pending(game,hero){
  const entry=game?.healingEntries33627?.[hero];
  return !!offer(game,hero)||entry?.shadowfang1061===true&&entry.round===game.round&&entry.tileKey===from(game,hero);
 }
 function moves(game,hero){
  const receipt=offer(game,hero);
  return receipt?Q().connectedMoves(game,hero,receipt.fromKey,{allowEngagementExceptions:true}):[];
 }
 function arm(game,hero,{eventId,damage}){
  const activation=Q().activation(game,hero)?.start,weapon=copyId(game,hero),fromKey=from(game,hero);
  if(!activation||!weapon||!fromKey||typeof eventId!=='string'||!eventId||!(damage>0))return false;
  if(!Q().connectedMoves(game,hero,fromKey,{allowEngagementExceptions:true}).length)return false;
  const store=W().state(game);
  (store[field]??={})[hero]={eventId,activation,weapon,fromKey,round:game.round,steps:0,actions:Number(S().body(game,hero).actions)};
  return true;
 }
 function forfeit(game,hero){
  const offers=game?.enemyRules1074?.[field];
  if(offers)delete offers[hero];
 }
 function decide(game,hero,{eventId,step,tileKey,choices={}}={},context={}){
  const receipt=offer(game,hero);
  if(!receipt||receipt.eventId!==eventId||receipt.steps!==step)return {error:'This Fade Away choice has expired.'};
  if(tileKey===null){forfeit(game,hero);return {cost:0,finished:true};}
  const move=moves(game,hero).find(candidate=>candidate.tileKey===tileKey);
  if(!move)return {error:'Choose a legal connected Location for Fade Away.'};
  const result=Q().moveWithoutReactions(game,hero,move,choices,{...context,shadowfangFadeAway1061:true});
  if(result.error)return result;
  if(result.entryReceipt){
   result.entryReceipt.shadowfang1061=true;
   game.healingEntries33627[hero].shadowfang1061=true;
  }
  receipt.steps++;
  receipt.fromKey=tileKey;
  receipt.actions=Number(S().body(game,hero).actions);
  if(receipt.steps>=2||!S().body(game,hero)?.hp)forfeit(game,hero);
  const message=`Shadowfang — Fade Away: ${hero} enters ${move.name} without Movement Reactions.`;
  if(context.log)context.log(message);else (game.adventureLog??=[]).unshift(message);
  return {...result,steps:receipt.steps};
 }
 const api={field,op,copyId,strikeFromDarkness,arm,offer,pending,moves,forfeit,decide};
 if(node)module.exports=api;else root.ascShadowfangFadeAway1061=api;
})(globalThis);
