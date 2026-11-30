'use strict';
const {randomUUID}=require('node:crypto');
const key='commandingView1061';
const privateKey='commandingViewOffer1061';
const operation='EXPLORE_COMMANDING_VIEW_1061';
const enabled=g=>g?.campaign?.masterworksDowntime1061===true&&g.campaign.currentQuest==='Q003'&&!g.campaign.downtime;
const deckSignature=g=>JSON.stringify((g.pool||[]).map(tile=>tile.id));
const scope=(g,hero,turn)=>JSON.stringify([g.campaign?.instanceId32537,g.questTransitionAuthority33626?.epoch||0,turn.round,turn.startSeqByHero?.[hero]||0]);

function note(g,hero,turn,tileKey,claim){
 const tile=g.tiles?.[tileKey];
 if(!enabled(g)||!turn||!claim||tile?.id!=='L017'||tile.revealingHero33627!==hero||
  tile.revealedRound33627!==turn.round||tile.revealResolved!==true||!g.pool?.length)return false;
 const views=(g[key]??={});
 views[hero]={token:randomUUID(),claim,tileKey,scope:scope(g,hero,turn),actions:turn.actions?.[hero],deck:deckSignature(g),count:g.pool.length};
 return true;
}
function active(g,hero,turn){
 const row=g?.[key]?.[hero],tile=g?.tiles?.[row?.tileKey];
 return enabled(g)&&turn&&!turn.resolving&&!turn.passed?.[hero]&&row&&!row.closed&&
  row.scope===scope(g,hero,turn)&&row.actions===turn.actions?.[hero]&&tile?.id==='L017'&&tile.revealingHero33627===hero?row:null;
}
function offers(g,turn,pending){
 return Object.keys(g?.[key]||{}).flatMap(hero=>{
  const row=active(g,hero,turn);
  if(!row||pending?.[hero]||turn.pendingByHero?.[hero])return [];
  return [{hero,[privateKey]:{token:row.token,claim:row.claim,count:row.count,card:row.card||null,stale:!row.card&&row.deck!==deckSignature(g)}}];
 });
}
function apply(g,hero,turn,pending,cmd,claim){
 const prior=g?.[key]?.[hero];
 if(!prior||prior.token!==cmd.viewToken1061||prior.claim!==claim)return {error:'This Commanding View offer belongs to the revealing Hero.'};
 if(prior.closed)return cmd.choice==='close'||cmd.choice==='skip'?{duplicate:true}:{error:'This Commanding View was already resolved.'};
 const row=active(g,hero,turn);
 if(!row||pending?.[hero]||turn.pendingByHero?.[hero])return {error:'Resolve the current Reveal effects first.'};
 if(cmd.choice==='skip'||cmd.choice==='close'){
  row.closed=true;delete row.deck;delete row.card;return {changed:true};
 }
 if(cmd.choice!=='inspect'||!Number.isInteger(cmd.slot)||cmd.slot<1||cmd.slot>row.count)return {error:'Choose one face-down Location.'};
 if(row.card)return row.slot===cmd.slot?{duplicate:true}:{error:'Only one Location can be inspected.'};
 if(row.deck!==deckSignature(g))return {error:'The Exploration Deck changed. Close this Commanding View.'};
 const {id,name,terrain,traits,special,reveal}=g.pool[cmd.slot-1];
 row.slot=cmd.slot;row.card={id,name,terrain,traits,special,reveal};
 return {changed:true};
}

module.exports={key,privateKey,operation,note,active,offers,apply};
