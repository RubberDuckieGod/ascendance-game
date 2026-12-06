/* SD077 and SD012 — source-matched physical Loot held until the searching Hero chooses one. */
(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const api=factory(()=>node?require('./encounter-effects-v1070.js'):root.ascEncounterEffects1070,
  ()=>node?require('./masterworks-downtime-rules-1061.js'):root.ascMasterworksDowntime1061,
  ()=>node?require('./party-resource-extras-v1058.js'):root.ascPartyResourceExtras1058,
  ()=>node?require('./status-rules-33627.js'):root.ascStatusRules33627);
 if(node)module.exports=api;else{root.ascTravelingTinker1061=api;root.ascHiddenCompartment1061=api.hiddenCompartment;}
})(globalThis,(encounters,stockRules,extras,status)=>{
 'use strict';
 const id='SD077',price=15,tokenKey='travelingTinkerToken1061',offerKey='travelingTinkerOffer1061';
 const compartmentId='SD012',compartmentToken='hiddenCompartmentToken1061',compartmentOffer='hiddenCompartmentOffer1061';
 const eligible=tile=>extras().eligible({elig:['Road','Settlement','Forest']},tile);
 const eligibleCompartment=tile=>extras().eligible({elig:['Ruins','Fortress','Settlement']},tile);
 const holds=pending=>pending?.card?.id===id&&!!pending[offerKey];
 const rowId=row=>typeof row==='string'?row:row?.id;
 function candidates(game,hero,tile){
  const E=encounters(),M=stockRules(),matches=E.locationLootFilter(tile);
  return M.lootStock(game).flatMap((row,index)=>{
   const itemId=rowId(row);
   if(!itemId)return [];
   const count=M.lootCopyCount(row,itemId);
   if(!count||!status().canGainArmorRelic(game,hero,itemId)||
      !(itemId==='LT151'?E.availableFirstKingCrown(game,hero,tile):matches(E.LOOT[itemId],itemId)))return [];
   return [{row,index,itemId,count,held:0}];
  });
 }
 const count=rows=>rows.reduce((sum,row)=>sum+row.count-row.held,0);
 const enough=total=>Number.isSafeInteger(total)&&total>=2&&total<2**48;
 const canTrade=(game,hero,tile)=>eligible(tile)&&Number(game.gold)>=price&&enough(count(candidates(game,hero,tile)));
 function withCount(row,quantity){return typeof row==='string'?row:{...row,qty:quantity}}
 function reserve(game,hero,tile,token,random){
  if(!eligible(tile)||!(Number(game.gold)>=price)||!token)return {error:'Traveling Tinker needs an eligible Search and 15 Gold.'};
  const rows=candidates(game,hero,tile);
  if(!enough(count(rows)))return {error:'Traveling Tinker needs two eligible physical Loot cards.'};
  const offer=reserveStock(game,rows,2,token,random);
  if(!offer.error)game.gold=Number(game.gold)-price;
  return offer;
 }
 function reserveCompartment(game,hero,tile,token,random){
  if(!eligibleCompartment(tile)||!token)return {error:'Hidden Compartment requires the current eligible Search.'};
  const rows=candidates(game,hero,tile),total=count(rows);
  if(!Number.isSafeInteger(total)||total>=2**48)return {error:'Could not draw Loot from Hidden Compartment.'};
  return reserveStock(game,rows,Math.min(2,total),token,random);
 }
 function reserveStock(game,rows,amount,token,random){
  const cards=[];
  for(let slot=0;slot<amount;slot++){
   const total=count(rows),index=random(total);
   if(!Number.isInteger(index)||index<0||index>=total)return {error:'Could not draw from the physical Loot stock.'};
   let remaining=index;
   const picked=rows.find(row=>(remaining-=row.count-row.held)<0);
   picked.held++;
   cards.push({slot,id:picked.itemId,index:picked.index});
  }
  const groups=rows.filter(row=>row.held),replacements=new Map(groups.map(row=>[row.index,row]));
  game.lootDeck=(game.lootDeck||[]).flatMap((row,index)=>{
   const selected=replacements.get(index);
   return !selected?[row]:selected.count>selected.held?[withCount(row,selected.count-selected.held)]:[];
  });
  return {token,cards,groups};
 }
 function returnedStock(deck,offer,selected){
  const restored=[...deck];
  let removed=0;
  for(const {row,index,count,held} of offer.groups){
   const left=count-held,returned=held-Number(selected?.index===index),at=index-removed;
   if(returned){
    if(left&&JSON.stringify(restored[at])===JSON.stringify(withCount(row,left)))
     restored[at]=returned+left===count?row:withCount(row,returned+left);
    else restored.splice(at,0,returned===count?row:withCount(row,returned));
   }else if(!left)removed++;
  }
  return restored;
 }
 function restore(game,offer){
  game.lootDeck=returnedStock(game.lootDeck,offer,null);
  game.gold=Number(game.gold||0)+price;
 }
 function settle(game,hero,tile,offer,choice){
  const selected=offer&&choice&&offer.token===choice.token&&offer.cards.find(card=>card.slot===choice.slot);
  if(!selected||!status().canGainArmorRelic(game,hero,selected.id))return {error:'Choose one of the two Loot cards from your current Traveling Tinker trade.'};
  const result=settleStock(game,hero,tile,offer,selected,false);
  if(result.error)return result;
  return {...result,paid:price,returned:offer.cards.find(card=>card!==selected).id};
 }
 function settleCompartment(game,hero,tile,offer,choice){
  if(!offer||offer.token!==choice?.token)return {error:'Choose Loot from your current Hidden Compartment Search.'};
  if(!offer.cards.length&&choice.mode==='open')return {itemId:null,drawn:[],discarded:null};
  const selected=choice.mode==='open'&&offer.cards.length===1?offer.cards[0]:
   choice.mode==='keep'&&offer.cards.length===2&&offer.cards.find(card=>card.slot===choice.slot);
  if(!selected||!status().canGainArmorRelic(game,hero,selected.id))return {error:'Choose one Loot card from the current Hidden Compartment.'};
  return settleStock(game,hero,tile,offer,selected,true);
 }
 function settleStock(game,hero,tile,offer,selected,discard){
  const E=encounters(),itemId=selected.id,definition=E.LOOT[itemId];
  const other=offer.cards.find(card=>card!==selected);
  let special;
  if(itemId==='LT151'){
   // The Crown's existing source settlement needs its reserved copy in stock.
   const deck=returnedStock(game.lootDeck,offer,discard?other:null);
   if(!E.availableFirstKingCrown({...game,lootDeck:deck},hero,tile))return {error:'The Crown is no longer available at this Search source.'};
   game.lootDeck=deck;
   special={firstKingCrown1061:E.takeFirstKingCrown(game,hero,tile)};
  }else{
   if(!discard)game.lootDeck=returnedStock(game.lootDeck,offer,selected);
   const inventory=(game.inventory??={})[hero]??=[];
   const stack=inventory.find(row=>row.key===`loot:${itemId}`&&!row.instanceId&&Number(row.qty)<Number(definition.stack||1));
   if(stack)stack.qty=Number(stack.qty)+1;
   else inventory.push({key:`loot:${itemId}`,id:itemId,kind:'loot',qty:1});
   if(itemId==='LT153')special={dragonlordsHoard1061:E.settleDragonHoard(game,hero)};
  }
  if(discard&&other){
   const {row}=offer.groups.find(group=>group.index===other.index);
   (game.lootDiscard??=[]).push(withCount(row,1));
  }
  return {itemId,drawn:offer.cards.map(card=>card.id),...(discard?{discarded:other?.id??null}:{}),...special};
 }
 const hiddenCompartment={id:compartmentId,tokenKey:compartmentToken,offerKey:compartmentOffer,eligible:eligibleCompartment,
  holds:pending=>pending?.card?.id===compartmentId&&!!pending[compartmentOffer],reserve:reserveCompartment,settle:settleCompartment,
  restore:(game,offer)=>{game.lootDeck=returnedStock(game.lootDeck,offer,null)}};
 return {id,price,tokenKey,offerKey,eligible,holds,canTrade,reserve,restore,settle,hiddenCompartment};
});
