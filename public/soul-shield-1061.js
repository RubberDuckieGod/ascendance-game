// H013-015, Hero Deck Cards row 259.
(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const rules=factory(()=>node?require('./enemy-world-v1074.js'):root.ascEnemyWorld1074,
  node?require('./apprentice-wand-1061.js'):root.ascApprenticeWand1061);
 if(node)module.exports=rules;else root.ascSoulShield1061=rules;
})(globalThis,(world,wand)=>{
 'use strict';
 const hero='Veyra',cardId='H013-015',ability=cardId+'.SoulShield',cost=1,proofField='soulShieldProof1061';
 function offer(game,source,damage,cardUid,{spent=0}={}){
  const W=world(),S=W.S,unit=S.body(game,hero);
  if(!game.partyHeroes?.includes(hero)||game.campaign?.downtime||game.campaign?.campaignEnded||
     !(unit?.hp>0)||S.actionError(unit,{duringTurn:false})||W.heroEffects(game,hero,'suppressDefense').length||
     !Number.isSafeInteger(damage)||damage<=0||Number(unit.actions)-Number(unit.attackOnlyActions||0)-spent<cost)return null;
  const cards=(unit.hand||[]).filter(card=>card.id===cardId&&card.speed==='Reaction'&&card.cost===cost&&
   typeof card.uid==='string'&&card.uid&&(cardUid===undefined||card.uid===cardUid));
  const card=(cardUid===undefined||cards.length===1)&&cards[0];
  if(!card)return null;
  const reduction=(source?.conditions||[]).some(S.isHarmful)?3:2;
  return {cardUid:card.uid,cost,damage,reduction,remaining:Math.max(0,damage-reduction)};
 }
 function play(game,source,receipt){
  const W=world(),S=W.S,unit=S.body(game,hero),expected=offer(game,source,receipt.damage,receipt.cardUid);
  if(!expected||Object.keys(expected).some(field=>expected[field]!==receipt[field]))return null;
  const index=unit.hand.findIndex(card=>card.uid===receipt.cardUid),card=unit.hand[index];
  unit.actions-=cost;
  (unit.discard??=[]).push(unit.hand.splice(index,1)[0]);
  wand.record(game,hero,wand.firstCast(game,hero,card));
  return expected;
 }
 return {hero,cardId,ability,cost,proofField,offer,play};
});
