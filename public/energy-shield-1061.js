// H010-017, Hero Deck Cards row 201.
(function(root){
 'use strict';
 const node=typeof module==='object'&&module.exports;
 const world=()=>node?require('./enemy-world-v1074.js'):root.ascEnemyWorld1074;
 const hero='Mira',cardId='H010-017',ability=cardId+'.EnergyShield',cost=1,proofField='energyShieldProof1061';
 function offer(game,target,damage,cardUid,{spent=0}={}){
  const W=world(),S=W.S,unit=S.body(game,hero),victim=S.body(game,target);
  if(game.campaign?.downtime||game.campaign?.campaignEnded||!game.partyHeroes?.includes(hero)||
     !game.partyHeroes.includes(target)||!(unit?.hp>0)||!(victim?.hp>0)||S.offBoard(victim)||
     S.actionError(unit,{duringTurn:false})||W.heroEffects(game,hero,'suppressDefense').length||
     !Number.isSafeInteger(damage)||damage<=0||!(Number(unit.actions)-Number(unit.attackOnlyActions||0)-spent>=cost))return null;
  const location=W.key(S.position(game,hero));
  if(!game.tiles?.[location]||location!==W.key(S.position(game,target)))return null;
  const cards=(unit.hand||[]).filter(card=>card.id===cardId&&card.speed==='Reaction'&&card.cost===cost&&
   typeof card.uid==='string'&&card.uid&&(cardUid===undefined||card.uid===cardUid));
  const card=cards.length===1?cards[0]:null;
  if(card&&unit.hand.filter(held=>held.uid===card.uid).length!==1)return null;
  return card?{target,location,cardUid:card.uid,cost,damage,remaining:Math.max(0,damage-2)}:null;
 }
 function play(game,receipt){
  const expected=offer(game,receipt.target,receipt.damage,receipt.cardUid);
  if(!expected||Object.keys(expected).some(key=>expected[key]!==receipt[key]))return null;
  const unit=world().S.body(game,hero);
  const index=unit.hand.findIndex(card=>card.uid===receipt.cardUid);
  unit.actions-=cost;
  (unit.discard??=[]).push(unit.hand.splice(index,1)[0]);
  return expected;
 }
 // Legacy damage wrappers do not consistently carry their options argument.
 // Suppress only Mira's old prompt during this synchronous, already handled hit.
 const namedDamage=new WeakMap();
 function withNamedDamage(game,target,apply){
  const previous=namedDamage.get(game);
  namedDamage.set(game,target);
  try{return apply()}
  finally{if(previous===undefined)namedDamage.delete(game);else namedDamage.set(game,previous)}
 }
 const namedDamageHandled=(game,target)=>namedDamage.get(game)===target;
 const api={hero,cardId,ability,cost,proofField,offer,play,withNamedDamage,namedDamageHandled};
 if(node)module.exports=api;else root.ascEnergyShield1061=api;
})(globalThis);
