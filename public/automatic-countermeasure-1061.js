// H010-018 — Automatic Countermeasure, Ascendance Hero Deck Cards row 202.
(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const api=factory(()=>node?require('./enemy-world-v1074.js'):root.ascEnemyWorld1074);
 if(node)module.exports=api;else root.ascAutomaticCountermeasure1061=api;
})(globalThis,world=>{
 'use strict';
 const hero='Mira',cardId='H010-018',proofField='automaticCountermeasureProof1061';
 const forcedChoice='AUTOMATIC_COUNTERMEASURE_ENTRY_1061',forcedField='automaticCountermeasureEntry1061';
 function offer(game,enemy,route,turn,cardUid,entryId){
  const W=world(),S=W.S,actor=S.body(game,hero),entry=W.find(game,enemy,false);
  const to=route?.at(-1),from=route?.at(-2);
  if(!game?.partyHeroes?.includes(hero)||game.campaign?.downtime||game.campaign?.campaignEnded||!(actor?.hp>0)||
     S.actionError(actor,{duringTurn:false})||!entry||typeof turn!=='string'||!from||from===to||entry.key!==to||
     to!==W.key(S.position(game,hero))||!W.openRevealedConnection(game,from,to))return null;
  const enemyId=entry.en.roomEnemyId3301||entry.uid,key=JSON.stringify(entryId?[turn,enemyId,route,entryId]:[turn,enemyId,route]);
  if(W.state(game).receipts.miraCounterEntries1061?.[enemyId]===key)return null;
  const cards=(actor.hand||[]).filter(card=>card?.id===cardId&&card.cost===0&&card.speed==='Reaction'&&
   typeof card.uid==='string'&&card.uid&&(cardUid===undefined||card.uid===cardUid));
  const card=cardUid===undefined?cards[0]:cards.length===1?cards[0]:null;
  return card?{cardUid:card.uid,enemyId,from,to,turn,key}:null;
 }
 function play(game,enemy,route,turn,cardUid,context={}){
  const receipt=offer(game,enemy,route,turn,cardUid,context.entryId);
  if(!receipt)return null;
  const W=world(),actor=W.S.body(game,hero),entry=W.find(game,enemy,false),index=actor.hand.findIndex(card=>card.uid===cardUid);
  (actor.discard??=[]).push(actor.hand.splice(index,1)[0]);
  (W.state(game).receipts.miraCounterEntries1061??={})[receipt.enemyId]=receipt.key;
  const hpBefore=Number(enemy.hp),heroHpBefore=Number(actor.hp);
  const frame={attackerId:hero,attackerKind:'hero',isAttack:false,weaponAttack:false,sourceId:cardId};
  const concussiveRolls={},woundRolls={};
  const ward=W.S.has(enemy,'Ward');
  const result=W.damageEnemy(game,enemy,2,frame,{...context,vampiricLongsword:false,
   recordConcussiveRoll1061:(kind,face)=>{concussiveRolls[kind]=face;context.recordConcussiveRoll1061?.(kind,face)},
   recordDeepWoundsRoll1061:(kind,face)=>{woundRolls[kind]=face;context.recordDeepWoundsRoll1061?.(kind,face)}});
  const deepWounds=typeof result.deepWounds==='boolean'?{enemyId:receipt.enemyId,applied:result.deepWounds,
   wardSpent:ward&&!W.S.has(enemy,'Ward'),rolls:woundRolls,
   ...(woundRolls.zeal?{zeal:enemy.enemyState1074?.receipts?.Zeal}:{})}:null;
  const {concussiveStrike,sunderingBlow}=result;
  const weapon=W.vampiricSwordCopy(game,hero);
  const effects=weapon&&W.vampiricLongswordFollowThrough(game,enemy,hero,result.damage,frame,
   context.entryId?context:{...context,vampiricTurn:turn});
  const hpAfter=Number(enemy.hp),credited=hpAfter===0&&!enemy._killOwner32521&&!enemy.noXp1074&&!enemy.noLoot1074;
  if(credited){
   enemy._killOwner32521=enemy._heroKillCredited32519=hero;
   const kills=game.heroKills3259??={};kills[hero]=Number(kills[hero]||0)+1;
  }
  if(hpAfter===0)entry.t.enemies=entry.t.enemies.filter(unit=>unit!==enemy);
  context.log?.(`Automatic Countermeasure: ${enemy.name} suffers ${result.damage} damage before continuing.`);
  return {...receipt,hpBefore,hpAfter,damage:result.damage,credited,heroHpBefore,heroHpAfter:Number(actor.hp),
   ...(effects?{vampiric:{weapon,effects}}:{}),
   ...(concussiveStrike?{concussiveStrike,concussiveRolls}:{}),...(sunderingBlow?{sunderingBlow}:{}),...(deepWounds?{deepWounds}:{})};
 }
 function pendingForced(game){
  const pending=game?.[forcedField];
  return pending&&game.phase==='Hero Phase'&&!game.campaign?.downtime&&!game.campaign?.campaignEnded&&
   pending.scope===world().scope(game)&&pending.round===Number(game.round)?pending:null;
 }
 function preserveForced(before,next){
  const pending=pendingForced(before);
  if(pending&&next?.phase==='Hero Phase'&&pending.scope===world().scope(next)&&pending.round===Number(next.round))
   next[forcedField]={...pending};
  else if(next)delete next[forcedField];
 }
 function recordForced(game,enemy,{entryId,sourceHero,from,to}){
  const W=world(),active=game?.roomAuthority3300?game.roomAuthority3300.turnHero:game?.activeHero;
  if(game?.phase!=='Hero Phase'||!game.partyHeroes?.includes(active)||!game.partyHeroes.includes(sourceHero)||!entryId||pendingForced(game))return null;
  const turn=W.S.activationToken(game,active),receipt=offer(game,enemy,[from,to],turn,undefined,entryId);
  if(!receipt)return null;
  return game[forcedField]={...receipt,entryId,sourceHero,scope:W.scope(game),round:Number(game.round)};
 }
 function resolveForced(game,actor,{entryId,accept},options={}){
  const pending=pendingForced(game);
  if(actor!==hero||!pending||entryId!==pending.entryId||typeof accept!=='boolean')
   return {error:'Only Mira may answer the current Automatic Countermeasure entry.'};
  const target=world().find(game,pending.enemyId,false)?.en;
  const countermeasure=accept&&target&&play(game,target,[pending.from,pending.to],pending.turn,pending.cardUid,{...options,entryId});
  if(accept&&!countermeasure)return {error:'The entering Enemy or exact held Automatic Countermeasure is unavailable.'};
  delete game[forcedField];
  return {sourceHero:pending.sourceHero,declined:!accept,...(countermeasure?{countermeasure}:{})};
 }
 return {hero,cardId,proofField,forcedChoice,offer,play,pendingForced,preserveForced,recordForced,resolveForced};
});
