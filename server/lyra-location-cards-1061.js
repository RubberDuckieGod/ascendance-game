'use strict';
const {randomUUID}=require('node:crypto');
const explore=require('./scout-kit-explore-1061.js');
const status=require('../public/status-rules-33627.js');
const operation='EXPLORE_LYRA_CARD_1061';
const chooseOperation='EXPLORE_LYRA_CHOICE_1061';
const continueOperation='EXPLORE_LYRA_CASE_CONTINUE_1061';
const choiceKey='lyraCardPrompt1061';
const caseKey='lyraCaseProgress1061';
const caseOfferKey='lyraCasePrompt1061';
const hero='Lyra', scoutId='H002-012', caseId='H002-019';
const labels={[scoutId]:'Scout Ahead',[caseId]:'Case the Area'};
const scope=(g,t)=>JSON.stringify([g.campaign?.instanceId32537,g.campaign?.currentQuest,g.questTransitionAuthority33626?.epoch||0,t.round,t.startSeqByHero?.[hero]||0]);
const nextLocation=(g,origin)=>(g.pool||[]).findIndex(tile=>explore.legalPlacements(g,tile,origin).length>0);

function takeLocation(g,turn,origin,index,source,claim){
 const skipped=g.pool.splice(0,index),tile=g.pool.shift();
 return {kind:'explore',hero,round:turn.round,tile,skipped,origin,label:labels[source.cardId],verifiedExplore1061:true,cardReveal1061:source,cardRevealClaim1061:claim};
}
function start(g,actor,turn,origin,{cardUid,id,mode},claim,shuffle){
 if(actor!==hero||!explore.enabled(g)||g.campaign.downtime||!claim)return {error:'This Location Reveal requires Lyra in a supported Masterworks Quest.'};
 const unit=status.body(g,hero),error=status.actionError(unit);
 if(error)return {error};
 if(Number(turn.actions?.[hero]||0)-Number(unit.attackOnlyActions||0)<1)return {error:'This Hero card requires 1 general Action.'};
 if(!['reveal','both'].includes(mode)||mode==='both'&&!unit.stealth&&!status.has(unit,'Stealth'))return {error:'Lyra needs Stealth to choose both effects.'};
 const index=(g.lyraHand||[]).findIndex(card=>card.uid===cardUid&&Object.hasOwn(labels,card.id));
 if(typeof cardUid!=='string'||!cardUid||index<0)return {error:'Choose Scout Ahead or Case the Area from Lyra’s current hand.'};
 const locationIndex=nextLocation(g,origin);
 if(locationIndex<0)return {error:'No unrevealed Location can connect to Lyra’s Location.'};
 const originalHand=mode==='both'&&g.lyraHand[index].id===scoutId?
  structuredClone({lyraHand:g.lyraHand,lyraDeck:g.lyraDeck||[],lyraDiscard:g.lyraDiscard||[]}):null;
 const [card]=g.lyraHand.splice(index,1);
 const pending=takeLocation(g,turn,origin,locationIndex,{cardId:card.id,cardUid,commandId:id,mode,revealNumber:1},claim);
 if(mode==='both'&&card.id===scoutId){
  for(let n=0;n<2;n++){
   if(!g.lyraDeck?.length)g.lyraDeck=shuffle((g.lyraDiscard??=[]).splice(0));
   const drawn=g.lyraDeck.shift();if(drawn)g.lyraHand.push(drawn);
  }
  if(g.lyraHand.length)pending[choiceKey]={kind:'discard',token:randomUUID(),scope:scope(g,turn),claim,
   options:g.lyraHand.map(({uid,name})=>({uid,name})),originalHand};
 }
 if(mode==='both'&&card.id===caseId&&g.encDeck?.length){
  const cards=g.encDeck.slice(0,3);
  pending[choiceKey]={kind:'encounter',token:randomUUID(),scope:scope(g,turn),claim,signature:JSON.stringify(cards),
   options:cards.map(({id,name},index)=>({index,id,name}))};
 }
 (g.lyraDiscard??=[]).push(card);
 return {pending};
}
function choose(g,actor,turn,pending,cmd,claim){
 const prompt=pending?.[choiceKey];
 if(actor!==hero||pending?.hero!==hero||!prompt||prompt.token!==cmd.lyraToken1061||prompt.claim!==claim||prompt.scope!==scope(g,turn))return {error:'That card choice does not match Lyra’s current Reveal.'};
 const selection=JSON.stringify(prompt.kind==='discard'?cmd.discardUid:cmd.order);
 if(prompt.resolved)return prompt.selection===selection?{duplicate:true}:{error:'That Hero card choice was already resolved.'};
 let resourceChanged=false;
 if(prompt.kind==='discard'){
  const index=(g.lyraHand||[]).findIndex(card=>card.uid===cmd.discardUid);
  if(index<0||!prompt.options.some(option=>option.uid===cmd.discardUid))return {error:'Discard one of the offered cards from Lyra’s hand.'};
  (g.lyraDiscard??=[]).push(g.lyraHand.splice(index,1)[0]);resourceChanged=true;
 }else{
  const top=(g.encDeck||[]).slice(0,prompt.options.length),order=cmd.order;
  if(JSON.stringify(top)!==prompt.signature||!Array.isArray(order)||order.length!==top.length||new Set(order).size!==top.length||order.some(i=>!Number.isInteger(i)||i<0||i>=top.length))return {error:'Return every inspected Encounter exactly once.'};
  g.encDeck=order.map(index=>top[index]).concat(g.encDeck.slice(top.length));
 }
 prompt.resolved=true;prompt.selection=selection;delete prompt.options;delete prompt.signature;delete prompt.originalHand;
 return {changed:true,resourceChanged};
}
function noteCase(g,turn,pending,tileKey){
 if(pending?.cardReveal1061?.cardId!==caseId||pending.cardReveal1061.revealNumber!==1)return;
 g[caseKey]={hero,token:randomUUID(),claim:pending.cardRevealClaim1061,scope:scope(g,turn),tileKey,
  source:pending.cardReveal1061,origin:pending.origin,actions:turn.actions[hero]};
}
function caseWindow(g,turn){
 const row=g?.[caseKey],tile=g?.tiles?.[row?.tileKey];
 return explore.enabled(g)&&!g.campaign.downtime&&row&&!row.closed&&turn&&!turn.resolving&&!turn.passed?.[hero]&&row.scope===scope(g,turn)&&row.actions===turn.actions?.[hero]&&
  tile?.revealingHero33627===hero&&nextLocation(g,row.origin)>=0?row:null;
}
function caseOffer(g,turn,pending){
 const row=caseWindow(g,turn);
 return row&&g.tiles[row.tileKey].revealResolved&&!pending?.[hero]&&!turn.pendingByHero?.[hero]?
  {hero,[caseOfferKey]:{token:row.token,claim:row.claim}}:null;
}
function continueCase(g,actor,turn,origin,pending,cmd,claim){
 const row=caseWindow(g,turn);
 if(actor!==hero||!row||row.token!==cmd.lyraToken1061||row.claim!==claim||!caseOffer(g,turn,pending)||
  origin.x!==row.origin.x||origin.y!==row.origin.y)return {error:'The second Case the Area Reveal is no longer available.'};
 if(!['reveal','stop'].includes(cmd.choice))return {error:'Choose whether to reveal another Location.'};
 row.closed=true;
 row.choice=cmd.choice;
 if(cmd.choice==='stop')return {changed:true};
 return {changed:true,pending:takeLocation(g,turn,origin,nextLocation(g,origin),{...row.source,revealNumber:2},claim)};
}
function caseReplay(g,actor,cmd,claim){
 const row=g?.[caseKey];
 if(actor!==hero||!row?.closed||row.token!==cmd.lyraToken1061||row.claim!==claim)return null;
 return row.choice===cmd.choice?{duplicate:true}:{error:'Case the Area’s second Reveal was already answered.'};
}
function abandon(g,pending){
 const original=pending?.[choiceKey]?.originalHand;
 if(!original)return false;
 Object.assign(g,structuredClone(original));return true;
}
module.exports={operation,chooseOperation,continueOperation,choiceKey,caseKey,caseOfferKey,start,choose,noteCase,caseWindow,caseOffer,continueCase,caseReplay,abandon};
