/* Wounded Hunter (SD076). Keep the paid inspection with the held Search. */
(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const api=factory(()=>node?require('./status-rules-33627.js'):root.ascStatusRules33627);
 if(node)module.exports=api;else root.ascSearchWoundedHunter1061=api;
})(globalThis,statusRules=>{
'use strict';

const cardId='SD076';
const field='woundedHunter1061';
const terrain=['Forest','Hills','Road'];
const holds=p=>p?.card?.id===cardId&&!!p[field]?.token;
const amount=20;

function canHelp(g,hero,actions){
 const rules=statusRules(),unit=rules.body(g,hero);
 return Number(unit?.hp)>0&&Number(actions??unit.actions)-Number(unit.attackOnlyActions||0)>=1&&
  !rules.actionError(unit)&&!rules.has(unit,'Stunned')&&!rules.has(unit,'Knocked Down');
}
function resolve(g,p,choice,options={}){
 const held=holds(p)?p[field]:null;
 if(!choice)return held?{stage:'inspect',...held}:{stage:'offer',canHelp:options.canHelp===true};
 if(held){
  if(!['keep','bottom'].includes(choice.kind)||choice.token!==held.token)
   return {error:'Choose what to do with the reserved top Encounter card.'};
  if(JSON.stringify(g.encDeck?.[0])!==JSON.stringify(held.card))
   return {error:'The top Encounter card changed. Keep the Wounded Hunter choice open.'};
  if(choice.kind==='bottom')g.encDeck.push(g.encDeck.shift());
  delete p[field];
  return {stage:'done',bottomed:choice.kind==='bottom'};
 }
 if(choice.kind==='leave')return {stage:'done',left:true};
 if(choice.kind!=='help')return {error:'Choose whether to help the Wounded Hunter.'};
 if(!options.canHelp)return {error:'Helping the Wounded Hunter requires one additional general Action.'};
 const top=g.encDeck?.[0];
 if(top&&!options.token)return {error:'The Wounded Hunter inspection could not be reserved.'};
 g.gold=Number(g.gold||0)+amount;
 if(!top)return {stage:'done',paid:true,gold:amount};
 p[field]={token:options.token,card:structuredClone(top)};
 return {stage:'inspect',paid:true,gold:amount,...p[field]};
}
function discard(g,p,skipped,shuffle){
 if(skipped.length)g.searchDeck=shuffle([...(g.searchDeck||[]),...skipped]);
 (g.partySearchDiscard1058??=[]).push(p.card);
}

return {cardId,field,terrain,holds,canHelp,resolve,discard};
});
