'use strict';

const {randomUUID}=require('node:crypto');
const scout=require('./scout-kit-explore-1061.js');
const status=require('../public/status-rules-33627.js');

const key='rowanTrailblazer1061',privateKey='rowanTrailblazerOffer1061',operation='EXPLORE_ROWAN_TRAILBLAZER_1061';
const scope=(g,turn)=>JSON.stringify([g.campaign?.instanceId32537,g.campaign?.currentQuest,g.questTransitionAuthority33626?.epoch||0,turn.round,turn.startSeqByHero?.Rowan||0]);
const label=level=>level>=5?'Master Trailblazer':level>=3?'Improved Trailblazer':'Trailblazer';

function note(g,hero,turn,tileKey,claim){
 if(hero!=='Rowan'||!scout.enabled(g)||g.campaign.downtime||!claim||!turn?.started?.Rowan||!g.pool?.length)return false;
 const activation=scope(g,turn),previous=g[key],tile=g.tiles?.[tileKey];
 if((previous?.scope===activation&&previous.used)||!tile||tile.revealingHero33627!=='Rowan')return false;
 g[key]={hero,token:randomUUID(),scope:activation,claim,tileKey,locationId:tile.id,actions:turn.actions.Rowan};
 return true;
}

function active(g,turn){
 const row=g?.[key],tile=g?.tiles?.[row?.tileKey];
 if(!row||row.result||!turn||!scout.enabled(g)||g.campaign.downtime||turn.resolving||g.phase!=='Hero Phase'||
  Number(status.body(g,'Rowan')?.hp)<=0||row.scope!==scope(g,turn)||row.actions!==turn.actions?.Rowan||turn.passed?.Rowan||
  (turn.turnHero!=='Rowan'&&(turn.turnHero||!turn.started?.Rowan))||tile?.id!==row.locationId||tile.revealingHero33627!=='Rowan')return null;
 return row;
}

function offer(g,turn,pending){
 const row=active(g,turn);
 if(!row||!g.tiles[row.tileKey].revealResolved||pending?.Rowan||turn.pendingByHero?.Rowan||!g.pool?.length)return null;
 return {hero:'Rowan',[privateKey]:{token:row.token,claim:row.claim,label:label(Number(g.levels?.Rowan||1)),cards:row.cards||null}};
}

function holdsLastAction(g,hero,turn,claim){
 return hero==='Rowan'&&active(g,turn)?.claim===claim&&!!g.pool?.length;
}

function replay(g,hero,cmd,claim){
 const row=g?.[key];
 if(hero!=='Rowan'||!row?.result||row.token!==cmd.trailblazerToken1061||row.claim!==claim)return null;
 return row.result.choice===cmd.choice&&row.result.slot===cmd.slot?{duplicate:true}:{error:'This Trailblazer choice was already resolved.'};
}

function apply(g,hero,turn,pending,cmd,claim){
 const row=g?.[key],{trailblazerToken1061:token,choice,slot}=cmd;
 if(hero!=='Rowan'||!row||row.token!==token||row.claim!==claim)return {error:'This Trailblazer offer belongs to the revealing Rowan.'};
 if(row.result)return replay(g,hero,cmd,claim);
 if(!offer(g,turn,pending))return {error:'Complete the current Reveal effects before using Trailblazer.'};
 if(choice==='skip'&&!row.cards){row.result={choice,slot};return {changed:true};}
 if(choice==='inspect'){
  if(row.cards)return {duplicate:true};
  const count=Number(g.levels?.Rowan||1)>=3?2:1;
  row.cards=g.pool.slice(0,count).map(({id,name})=>({id,name}));
  row.used=true;
  return {changed:true};
 }
 const cards=row.cards;
 if(!cards||cards.some((card,index)=>g.pool[index]?.id!==card.id))return {error:'The inspected Locations are no longer on top of the Exploration Deck.'};
 if(cards.length===2){
  if(choice!=='top'||![1,2].includes(slot))return {error:'Choose one inspected Location to keep on top.'};
  const inspected=g.pool.splice(0,2);
  g.pool.unshift(inspected[slot-1]);
  g.pool.push(inspected[2-slot]);
 }else{
  if(choice!=='top'&&choice!=='bottom')return {error:'Choose whether to keep the inspected Location on top or put it on the bottom.'};
  if(choice==='bottom')g.pool.push(g.pool.shift());
 }
 row.result={choice,slot};delete row.cards;
 return {changed:true};
}

module.exports={key,privateKey,operation,note,active,offer,holdsLastAction,replay,apply};
