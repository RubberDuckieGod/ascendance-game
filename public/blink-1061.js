(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const api=factory(()=>node?require('./enemy-world-v1074.js'):root.ascEnemyWorld1074,
  node?require('./apprentice-staff-1061.js'):root.ascApprenticeStaff1061,
  node?require('./apprentice-wand-1061.js'):root.ascApprenticeWand1061);
 if(node)module.exports=api;else root.ascBlink1061=api;
})(globalThis,(world,staff,wand)=>{
 'use strict';
 const hero='Vaelis',cardId='H004-008',cost=1,ability='H004-008.Blink',proofField='blinkProof1061';
 function offer(game,cardUid){
  const W=world(),S=W.S,unit=S.body(game,hero),from=W.key(S.position(game,hero));
  if(!game.partyHeroes?.includes(hero)||!game.tiles?.[from]||game.campaign?.downtime||game.campaign?.campaignEnded||
     !S.canEnemyTarget(game,hero)||S.actionError(unit,{duringTurn:false})||S.movementError(unit)||
     W.heroEffects(game,hero,'suppressDefense').length)return null;
  const held=(unit.hand||[]).filter(card=>card.id===cardId&&card.speed==='Reaction'&&card.cost===cost&&
   typeof card.uid==='string'&&card.uid&&(cardUid===undefined||cardUid===card.uid));
  const card=cardUid===undefined?held[0]:held.length===1?held[0]:null;
  if(!card)return null;
  const staffEncounter=staff.discount(game,hero),price=staffEncounter?0:cost;
  const available=Number(unit.actions)-Number(unit.attackOnlyActions||0);
  const options=W.edges(game,from).flatMap(({key:tileKey})=>{
   if(!W.openRevealedConnection(game,from,tileKey))return [];
   const move=W.moveCost(game,hero,tileKey,{free:true,arrowsMove:false});
   if(!move.allowed||!(available>=price+move.cost))return [];
   return [{tileKey,moveCost:move.cost,arcane:W.arcaneMissileOrigin(game,hero,tileKey)===tileKey}];
  });
  return options.length?{cardUid:card.uid,from,cost:price,options,...(staffEncounter?{staffEncounter}:{})}:null;
 }
 function play(game,{cardUid,tileKey},{move,draw}={}){
  const W=world(),unit=W.S.body(game,hero),plan=offer(game,cardUid);
  const destination=plan?.options.find(option=>option.tileKey===tileKey);
  if(!destination||!move)return null;
  const index=unit.hand.findIndex(held=>held.uid===cardUid),[card]=unit.hand.splice(index,1);
  if(!move(destination,plan.from)||W.key(W.S.position(game,hero))!==tileKey){
   unit.hand.splice(index,0,card);return null;
  }
  unit.actions-=plan.cost;
  if(plan.staffEncounter)unit[staff.field]=plan.staffEncounter;
  wand.record(game,hero,wand.firstCast(game,hero,card));
  if(destination.arcane)draw?.();
  (unit.discard??=[]).push(card);
  return {cardUid,from:plan.from,cost:plan.cost,...destination,...(plan.staffEncounter?{staffEncounter:plan.staffEncounter}:{})};
 }
 return {hero,cardId,cost,ability,proofField,offer,play};
});
