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
  return ready&&!ready.finished&&!ready.cardReceiptId&&ready.from===location(game,hero)&&ready.weapon===copyId(game,hero)&&
   ready.actions===Number(S().body(game,hero)?.actions)?ready:null;
 }
 function pending(game,hero){
  const entry=game?.healingEntries33627?.[hero];
  return !!offer(game,hero)||entry?.twinfangFlurry1061===true&&entry.round===game.round&&entry.tileKey===location(game,hero);
 }
 function moves(game,hero){
  const active=offer(game,hero);
  return active?Q().connectedMoves(game,hero,active.from,{allowEngagementExceptions:true}):[];
 }
 function arm(game,hero,{firstEventId,secondEventId,enemyId,cardReceiptId}){
  const activation=Q().activation(game,hero)?.start,weapon=copyId(game,hero),from=location(game,hero);
  if(!activation||!weapon||!from||used(game,hero)||!firstEventId||!secondEventId||
     firstEventId===secondEventId||!enemyId)return false;
  // Even if this paid pair leaves no legal Move, Twin Strike still used this activation.
  const finished=!cardReceiptId&&!Q().connectedMoves(game,hero,from,{allowEngagementExceptions:true}).length;
  const store=W().state(game);
  (store[field]??={})[hero]={firstEventId,secondEventId,enemyId,activation,weapon,from,round:game.round,
   actions:Number(S().body(game,hero).actions),finished,...(cardReceiptId?{cardReceiptId}:{})};
  return !finished;
 }
 function finishPaidCard(game,hero,cardReceiptId){
  const ready=record(game,hero);
  if(!ready?.cardReceiptId||ready.cardReceiptId!==cardReceiptId)return;
  delete ready.cardReceiptId;
  if(!moves(game,hero).length)ready.finished=true;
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
 const api={field,op,copyId,used,offer,pending,moves,arm,finishPaidCard,forfeit,decide};
 if(node)module.exports=api;else root.ascTwinfangFlurry1061=api;
})(globalThis);
