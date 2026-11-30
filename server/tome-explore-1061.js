'use strict';
const {randomUUID}=require('node:crypto');
const scout=require('./scout-kit-explore-1061.js');
const status=require('../public/status-rules-33627.js');
const key='tomeExploration1061';
const privateKey='tomeOffer1061';
const prefix='EXPLORE_TOME_1061';
const owns=(g,hero)=>(g.inventory?.[hero]||[]).some(copy=>copy.kind==='loot'&&copy.id==='LT145'&&Number.isInteger(copy.qty)&&copy.qty>0);
const scope=(g,hero,turn)=>JSON.stringify([g.campaign?.instanceId32537,g.campaign?.currentQuest,g.questTransitionAuthority33626?.epoch||0,turn.round,turn.startSeqByHero?.[hero]||0]);

function note(g,hero,turn,tileKey,claim){
 // Placement supplies the paid Explore receipt. A Reveal can introduce another prompt before the Tome is offered.
 if(!scout.enabled(g)||g.campaign.downtime||!claim||!turn||!owns(g,hero)||!g.pool?.length)return false;
 const tile=g.tiles[tileKey],rows=(g[key]??={});
 rows[hero]={token:randomUUID(),hero,tileKey,locationId:tile.id,scope:scope(g,hero,turn),claim,actions:turn.actions[hero]};
 return true;
}
function windowFor(g,hero,turn){
 const row=g?.[key]?.[hero],tile=g?.tiles?.[row?.tileKey];
 if(!row||!turn||g.campaign.downtime||turn.resolving||g.phase!=='Hero Phase'||!owns(g,hero)||Number(status.body(g,hero)?.hp)<=0||
    row.scope!==scope(g,hero,turn)||row.actions!==turn.actions[hero]||turn.passed?.[hero]||
    (turn.turnHero!==hero&&(turn.turnHero||!turn.started?.[hero]))||
    tile?.id!==row.locationId||tile.revealingHero33627!==hero)return null;
 return row;
}
function current(g,hero,turn){const row=windowFor(g,hero,turn);return row&&g.tiles[row.tileKey].revealResolved?row:null}
function holdsLastAction(g,hero,turn,claim){
 const row=windowFor(g,hero,turn);
 return !!row&&!row.order&&row.claim===claim&&g.pool?.length>0&&(!row.card||row.card.id===g.pool[0].id);
}
function offers(g,turn,pending){
 return Object.keys(g?.[key]||{}).flatMap(hero=>{
  const row=current(g,hero,turn);
  if(!row||row.order||pending?.[hero]||turn.pendingByHero?.[hero]||!g.pool?.length||row.card&&row.card.id!==g.pool[0].id)return [];
  return [{hero,[privateKey]:{token:row.token,claim:row.claim,card:row.card||null}}];
 });
}
function replay(g,hero,cmd,claim){
 const row=g?.[key]?.[hero];
 if(!row?.order||row.token!==cmd.tomeToken1061||row.claim!==claim)return null;
 return row.order===cmd.choice?{duplicate:true}:{error:'The Tome choice was already resolved.'};
}
function apply(g,hero,turn,pending,cmd,claim){
 const prior=replay(g,hero,cmd,claim);if(prior)return prior;
 const {tomeToken1061:token,choice}=cmd,row=current(g,hero,turn);
 if(!row||row.token!==token||row.claim!==claim||pending?.[hero]||turn.pendingByHero?.[hero])return {error:'The Tome requires your completed Explore and its current choice.'};
 if(!['inspect','keep','bottom','decline'].includes(choice))return {error:'Choose how to use the Tome of Forgotten Lore.'};
 const top=g.pool?.[0];
 if(!top)return {error:'The Exploration Deck is empty.'};
 if(row.card&&row.card.id!==top.id)return {error:'The top Location changed before the Tome choice could be completed.'};
 if(choice==='inspect'){
  if(row.card)return {duplicate:true};
  row.card={id:top.id,name:top.name};
 }else{
  if(choice!=='decline'&&!row.card)return {error:'Inspect the top Location before choosing its order.'};
  if(choice==='bottom')g.pool.push(g.pool.shift());
  row.order=choice;delete row.card;
 }
 return {changed:true};
}
function expire(g,hero){if(!Object.hasOwn(g?.[key]||{},hero))return false;delete g[key][hero];return true}

module.exports={key,privateKey,prefix,note,offers,apply,expire,holdsLastAction,replay};
