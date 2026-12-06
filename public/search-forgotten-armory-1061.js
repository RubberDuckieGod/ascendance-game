/* SD019: draw from physical ordinary Equipment, then keep one qualifying copy. */
(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const api=factory(()=>node?require('./first-visit-rules-v1061.js'):root.ascFirstVisit1061,
  ()=>node?require('./party-resource-extras-v1058.js'):root.ascPartyResourceExtras1058);
 if(node)module.exports=api;else root.ascForgottenArmory1061=api;
})(globalThis,(firstVisit,extras)=>{
 'use strict';
 const id='SD019',offerKey='forgottenArmoryOffer1061';
 const eligible=tile=>extras().eligible({elig:['Fortress','Ruins','Mine']},tile);
 const holds=pending=>pending?.card?.id===id&&!!pending[offerKey];
 const keepable=cards=>cards.filter(card=>card.rarity==='Common'||card.rarity==='Uncommon');

 function reserve(game,random,token){
  const remaining=firstVisit().ordinaryRewardEquipment(game),cards=[];
  while(remaining.length&&cards.length<2){
   const index=random(remaining.length);
   if(!Number.isInteger(index)||index<0||index>=remaining.length)return {error:'Could not draw Equipment.'};
   cards.push(...remaining.splice(index,1));
  }
  for(const card of cards)game.equipmentDecks[card.rarity].splice(game.equipmentDecks[card.rarity].indexOf(card.id),1);
  return {token,cards};
 }

 function settle(game,hero,offer,choice){
  const options=keepable(offer.cards);
  const selected=options.length<2?options[0]:options.find(card=>card.id===choice?.id&&choice.token===offer.token);
  if(options.length===2&&!selected||options.length<2&&choice)return {error:'Choose an eligible card from the current Forgotten Armory draw.'};
  const returned=offer.cards.filter(card=>card!==selected);
  for(const card of returned)game.equipmentDecks[card.rarity].push(card.id);
  if(selected){
   game.inventory??={};
   (game.inventory[hero]??=[]).push({key:`equipment:${selected.id}`,kind:'equipment',id:selected.id,qty:1});
  }else game.gold=Number(game.gold||0)+30;
  return {kept:selected?.id??null,gold:selected?0:30,drawn:offer.cards.map(card=>card.id),returned:returned.map(card=>card.id)};
 }

 function restore(game,offer){
  for(const card of [...offer.cards].sort((a,b)=>a.index-b.index))game.equipmentDecks[card.rarity].splice(card.index,0,card.id);
 }

 return {id,offerKey,eligible,holds,keepable,reserve,settle,restore};
});
