// H004-010 — Phase Shift, Hero Deck Cards row 73.
(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const api=factory(()=>node?require('./enemy-world-v1074.js'):root.ascEnemyWorld1074,
  ()=>node?require('./healing-summons-rules-33627.js'):root.ascHealingSummonsRules33627,
  ()=>node?require('./merchant-terrain-rules-33627.js'):root.ascMerchantTerrainRules33627,
  node?require('./apprentice-staff-1061.js'):root.ascApprenticeStaff1061,
  node?require('./apprentice-wand-1061.js'):root.ascApprenticeWand1061);
 if(node)module.exports=api;else root.ascPhaseShift1061=api;
})(globalThis,(world,healing,terrain,staff,wand)=>{
 'use strict';
 const hero='Vaelis',cardId='H004-010',ability='H004-010.PhaseShift',cost=1,reduction=2,proofField='phaseShiftProof1061';
 const generalActions=unit=>Number(unit.actions||0)-Number(unit.attackOnlyActions||0);
 const reveal=tile=>tile&&tile.revealed!==false&&!tile.unrevealed&&!tile.faceDown;

 function moveOption(game,from,tileKey,remaining,{arrowsMove=false}={}){
  const W=world(),S=W.S,unit=S.body(game,hero),origin=game.tiles[from];
  if(!W.openRevealedConnection(game,from,tileKey)||S.movementError(unit)||unit.locationMovementEndedRound===game.round||
     S.heavyMoveError(game,hero,1))return null;
  if(origin.enemies?.some(enemy=>enemy.hp>0)&&!S.isConcealed(unit)&&!S.smokeAllowsMove(game,origin))return null;
  const difficult=!unit.difficultPrepared&&(origin.id==='L038'||origin.traits?.includes('Difficult Terrain'));
  const useSureFooting=!!difficult&&terrain().terrainFree(game,hero,origin,false);
  const terrainCost=Number(difficult&&!useSureFooting);
  const route=W.moveCost(game,hero,tileKey,{free:true,moveAction:true,arrowsMove});
  const moveCost=route.cost+terrainCost;
  if(!route.allowed||remaining<moveCost||S.heavyMoveError(game,hero,1+terrainCost))return null;
  return {tileKey,moveCost,terrainCost,useSureFooting};
 }

 function offer(game,damage,cardUid,{preview,arrowsMove=false}={}){
  const W=world(),S=W.S,unit=S.body(game,hero),from=W.key(S.position(game,hero));
  if(!game?.partyHeroes?.includes(hero)||game.campaign?.downtime||game.campaign?.campaignEnded||!reveal(game.tiles?.[from])||
     !(unit?.hp>0)||S.actionError(unit,{duringTurn:false})||W.heroEffects(game,hero,'suppressDefense').length||
     !Number.isSafeInteger(damage)||damage<=0||preview&&!preview())return null;
  const cards=(unit.hand||[]).filter(card=>card?.id===cardId&&card.speed==='Reaction'&&card.cost===cost&&
   typeof card.uid==='string'&&card.uid&&(cardUid===undefined||card.uid===cardUid));
  const card=cardUid===undefined?cards[0]:cards.length===1?cards[0]:null;
  if(!card)return null;
  const staffEncounter=staff.discount(game,hero),price=staffEncounter?0:cost;
  const remaining=generalActions(unit)-price;
  if(remaining<0)return null;
  const moves=W.edges(game,from).map(edge=>moveOption(game,from,edge.key,remaining,{arrowsMove})).filter(Boolean);
  return {cardUid:card.uid,from,cost:price,damage,moves,...(staffEncounter?{staffEncounter}:{})};
 }

 function play(game,offer,tileKey,{move,withRules=(_,apply)=>apply(),log}={}){
  const W=world(),S=W.S,unit=S.body(game,hero);
  const destination=tileKey===null?null:offer.moves.find(option=>option.tileKey===tileKey);
  const index=unit.hand.findIndex(card=>card.uid===offer.cardUid);
  if(tileKey!==null&&!destination||index<0||W.key(S.position(game,hero))!==offer.from)return null;
  const card=unit.hand[index];
  unit.actions-=offer.cost;
  if(offer.staffEncounter)unit[staff.field]=offer.staffEncounter;
  (unit.discard??=[]).push(unit.hand.splice(index,1)[0]);
  wand.record(game,hero,wand.firstCast(game,hero,card));
  const reduced=Math.max(0,offer.damage-reduction);
  log?.(`Phase Shift: Vaelis ${offer.staffEncounter?'uses Arcane Focus to spend 0 Actions':'spends 1 saved Action'} and prevents ${offer.damage-reduced} damage.`);
  if(destination){
   if(move)move(destination);
   else{
    unit.actions-=destination.moveCost;
    W.moveUnit(game,{type:'moveHero',targetId:hero,toKey:tileKey},{log});
   }
   if(W.key(S.position(game,hero))!==tileKey)throw Error('Phase Shift could not settle the chosen connected Move.');
   if(destination.useSureFooting)terrain().terrainFree(game,hero,game.tiles[offer.from]);
   unit.difficultPrepared=false;
  }
  const arcane=!!destination&&W.arcaneMissileOrigin(game,hero)===tileKey;
  const recovered=arcane?withRules(game,()=>healing().heal(game,hero,1,{log},hero)):0;
  if(recovered)log?.(`Phase Shift: Vaelis recovers ${recovered} Health after entering an Arcane Location.`);
  return {cardUid:offer.cardUid,from:offer.from,tileKey,cost:offer.cost,moveCost:destination?.moveCost||0,
   damage:offer.damage,reduced,arcane,recovered,...(offer.staffEncounter?{staffEncounter:offer.staffEncounter}:{})};
 }

 return {hero,cardId,ability,cost,reduction,proofField,offer,play};
});
