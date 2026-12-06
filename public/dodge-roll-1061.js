/* H005-018, Hero Deck Cards row 102. */
(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const api=factory(()=>node?require('./enemy-world-v1074.js'):root.ascEnemyWorld1074);
 if(node)module.exports=api;else root.ascDodgeRoll1061=api;
})(globalThis,world=>{
 'use strict';
 const hero='Rowan',cardId='H005-018',proofField='dodgeRollProof1061',prefix=cardId+':';
 function offer(game,cardUid){
  const W=world(),S=W.S,unit=S.body(game,hero);
  if(!game.partyHeroes?.includes(hero)||game.campaign?.downtime||game.campaign?.campaignEnded||
     !S.canEnemyTarget(game,hero)||S.actionError(unit,{duringTurn:false})||W.heroEffects(game,hero,'suppressDefense').length)return null;
  const cards=(unit.hand||[]).filter(card=>card.id===cardId&&card.speed==='Reaction'&&card.cost===0&&
   typeof card.uid==='string'&&card.uid&&(cardUid===undefined||card.uid===cardUid));
  return (cardUid===undefined||cards.length===1)?cards[0]||null:null;
 }
 function play(game,{cardUid,hitId}){
  const W=world(),S=W.S,unit=S.body(game,hero),card=offer(game,cardUid);
  if(!card||typeof hitId!=='string'||!hitId)return null;
  const source=prefix+hitId,wasPresent=S.has(unit,'Guarded'),prior=unit.statusDurations33628?.Guarded;
  unit.hand.splice(unit.hand.indexOf(card),1);
  (unit.discard??=[]).push(card);
  if(!wasPresent)(unit.conditions??=[]).push('Guarded');
  S.recordTemporaryApplication(unit,'Guarded',{source,wasPresent,round:game.round,duration:'Until that Attack is resolved.'});
  return {source,wasPresent,prior,applied:unit.statusDurations33628.Guarded};
 }
 function finish(game,play){
  const S=world().S,unit=S.body(game,hero),ledger=unit.statusDurations33628;
  const original=ledger?.Guarded===play.applied;
  S.expire(unit,'source',{source:play.source});
  if(original&&play.wasPresent&&S.has(unit,'Guarded')){
   if(play.prior)ledger.Guarded=play.prior;else delete ledger.Guarded;
  }
 }
 function active(unit){
  const guard=unit?.statusDurations33628?.Guarded;
  return (Array.isArray(guard?.sources)?guard.sources:[guard]).some(entry=>typeof entry?.source==='string'&&entry.source.startsWith(prefix));
 }
 return {hero,cardId,proofField,offer,play,finish,active};
});
