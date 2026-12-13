/* Physical ordinary Equipment draws for Forgotten Armory and Lost Weapon Bundle. */
(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const api=factory(()=>node?require('./first-visit-rules-v1061.js'):root.ascFirstVisit1061,
  ()=>node?require('./party-resource-extras-v1058.js'):root.ascPartyResourceExtras1058);
 if(node)module.exports=api;
 else{
  root.ascForgottenArmory1061=api;
  if(typeof SEARCH!=='undefined')for(const card of SEARCH)if(card.id===api.lostWeaponId)card.text=api.lostWeaponText;
  if(typeof WORKBOOK_DATABASE!=='undefined')for(const card of WORKBOOK_DATABASE['Search Deck']||[]){
   if(card['Card ID']===api.lostWeaponId)card.Effect=api.lostWeaponText;
  }
 }
})(globalThis,(firstVisit,extras)=>{
 'use strict';
 const id='SD019',lostWeaponId='SD009',offerKey='forgottenArmoryOffer1061';
 const lostWeaponText='Draw 1 Equipment card. If it is Common or Uncommon, keep it or return it to the bottom for no Gold. If it is higher rarity, return it to the bottom and gain 25 Gold.';
 const eligible=tile=>extras().eligible({elig:['Fortress','Ruins','Mine']},tile);
 const lostWeaponEligible=tile=>extras().eligible({elig:['Road','Battlefield','Fortress']},tile);
 const holds=pending=>[id,lostWeaponId].includes(pending?.card?.id)&&!!pending[offerKey];
 const keepable=cards=>cards.filter(card=>card.rarity==='Common'||card.rarity==='Uncommon');

 function reserve(game,random,token,count=2){
  const remaining=firstVisit().ordinaryRewardEquipment(game),cards=[];
  while(remaining.length&&cards.length<count){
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

 function settleLostWeapon(game,hero,offer,choice){
  const [card]=offer.cards;
  if(!card)return choice===undefined?{kept:null,gold:0,drawn:[],returned:[]}:{error:'No Equipment was drawn.'};
  if(keepable([card]).length){
   if(choice?.token!==offer.token||choice?.id!==card.id||!['keep','leave'].includes(choice?.action))
    return {error:'Choose Keep or Leave for the card in the current Lost Weapon Bundle draw.'};
   if(choice.action==='leave'){
    game.equipmentDecks[card.rarity].push(card.id);
    return {kept:null,gold:0,drawn:[card.id],returned:[card.id],left:true};
   }
   game.inventory??={};
   (game.inventory[hero]??=[]).push({key:`equipment:${card.id}`,kind:'equipment',id:card.id,qty:1});
   return {kept:card.id,gold:0,drawn:[card.id],returned:[]};
  }
  if(choice!==undefined)return {error:'The drawn Equipment cannot be kept.'};
  game.equipmentDecks[card.rarity].push(card.id);
  game.gold=Number(game.gold||0)+25;
  return {kept:null,gold:25,drawn:[card.id],returned:[card.id]};
 }

 function restore(game,offer){
  for(const card of [...offer.cards].sort((a,b)=>a.index-b.index))game.equipmentDecks[card.rarity].splice(card.index,0,card.id);
 }

 return {id,lostWeaponId,lostWeaponText,offerKey,eligible,lostWeaponEligible,holds,keepable,reserve,settle,settleLostWeapon,restore};
});
