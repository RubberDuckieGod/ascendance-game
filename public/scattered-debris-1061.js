/* Workbook Locations L039. System 020 governs the two-card Search and its discard. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.ascScatteredDebris1061=api;
})(globalThis,()=>{
'use strict';
const applies=(tile,consumeSearch)=>tile?.id==='L039'&&consumeSearch!==false;
const words=(...fields)=>fields.flat().filter(Boolean).flatMap(field=>String(field).split(';'))
 .map(word=>word.trim()).filter(Boolean);
function site(tile){
 if(tile?.id!=='L039')return tile;
 // Older saves omitted the printed Location Keywords.
 return {...tile,terrain:'Plains',type:'Battlefield',
  traits:[...new Set(words(tile.traits,'Outdoor','Battlefield'))],
  keywords:[...new Set(words(tile.keywords,'Ruins','Historic'))]};
}
function eligible(card,tile){
 if(!card||card.fixed||card.sealed||card.scripted)return false;
 const terms=words(tile.terrain,tile.type,tile.traits,tile.keywords,tile.poi,tile.resources,tile.pointsOfInterest,tile.resourceNodes);
 return Array.isArray(card.elig)&&card.elig.some(term=>term==='Any'||term==='Any Outdoor'&&terms.includes('Outdoor')||terms.includes(term));
}
function reserve(game,tile,shuffle,canDraw){
 const cards=[],skipped=[];
 let recycled=false;
 while(cards.length<2){
  if(!game.searchDeck?.length){
   if(recycled||!game.partySearchDiscard1058?.length)break;
   game.searchDeck=shuffle(game.partySearchDiscard1058);
   game.partySearchDiscard1058=[];
   recycled=true;
  }
  const card=game.searchDeck.shift();
  (eligible(card,tile)&&canDraw(card)?cards:skipped).push(card);
 }
 if(!cards.length)game.searchDeck=skipped.length>1?shuffle(skipped):skipped;
 return {cards,skipped};
}
function open(state,cards,token){
 if(cards.length===1){
  state.card=cards[0];
  state.scatteredDebris1061={unchosen:[]};
 }else state.scatteredDebris1061={token,cards};
}
function choose(state,{token,index}={}){
 const offer=state?.scatteredDebris1061;
 if(!offer?.cards||!offer.token||token!==offer.token||!Number.isInteger(index)||!offer.cards[index])return false;
 state.card=offer.cards[index];
 state.scatteredDebris1061={unchosen:offer.cards.filter((_,i)=>i!==index)};
 return true;
}
function settle(game,state,{cancel=false,shuffle,skipped=[]}){
 const selection=state.scatteredDebris1061;
 if(!selection)return false;
 const unchosen=selection.unchosen||[],returned=[...skipped];
 if(cancel){
  if(selection.cards)returned.push(...selection.cards);
  else if(state.card)returned.push(state.card,...unchosen);
 }else{
  if(!state.card)return false;
  const discard=(game.partySearchDiscard1058??=[]);
  discard.push(...unchosen);
  if(!['SD027','SD045','SD089'].includes(state.card.id))discard.push(state.card);
 }
 const rest=[...(game.searchDeck||[]),...returned];
 game.searchDeck=rest.length>1?shuffle(rest):rest;
 if(!cancel&&state.card.id==='SD045')game.searchDeck.push(state.card);
 return true;
}
return {applies,site,eligible,reserve,open,choose,settle};
});
