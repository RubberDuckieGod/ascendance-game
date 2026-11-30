'use strict';
const {randomUUID}=require('node:crypto');
const explore=require('./scout-kit-explore-1061.js');
const key='compassUsage1061';
const privateKey='compassOffer1061';
const operation='EXPLORE_COMPASS_1061';
const owns=(g,hero)=>(g.inventory?.[hero]||[]).some(copy=>copy.kind==='loot'&&copy.id==='LT136'&&Number.isInteger(copy.qty)&&copy.qty>0);
const roundScope=(g,turn)=>JSON.stringify([g.campaign?.instanceId32537,g.campaign?.currentQuest,g.questTransitionAuthority33626?.epoch||0,turn.round]);
const activation=(g,hero,turn)=>JSON.stringify([roundScope(g,turn),hero,turn.startSeqByHero?.[hero]||0]);

function nextIndex(g,origin){return (g.pool||[]).findIndex(tile=>explore.legalPlacements(g,tile,origin).length>0)}
function allowed(g,pending,hero,turn){
 return explore.enabled(g)&&!g.campaign.downtime&&pending?.kind==='explore'&&pending.verifiedExplore1061&&pending.hero===hero&&pending.round===turn.round&&
  owns(g,hero)&&!pending.replaced&&g[key]!==roundScope(g,turn)&&!Object.values(g.relicQuest3304?.compassUsed||{}).some(round=>Number(round)===turn.round)&&
  !explore.requiredForQuest(g,pending.tile)&&explore.legalPlacements(g,pending.tile,pending.origin).length>0;
}
function offer(g,pending,hero,turn,claim){
 if(!claim||!allowed(g,pending,hero,turn)||nextIndex(g,pending.origin)<0)return false;
 pending[privateKey]={token:randomUUID(),claim,scope:activation(g,hero,turn),tileId:pending.tile.id};
 return true;
}
function replace(g,pending,hero,turn,origin,command,claim){
 const receipt=pending?.[privateKey];
 if(!receipt||receipt.token!==command.compassToken1061||receipt.claim!==claim||receipt.scope!==activation(g,hero,turn))return {error:'The Explorer’s Compass requires your current room Explore draw.'};
 if(receipt.replaced)return {duplicate:true};
 if(!allowed(g,pending,hero,turn)||receipt.tileId!==pending.tile.id||origin.x!==pending.origin.x||origin.y!==pending.origin.y)return {error:'This Explorer’s Compass opportunity is no longer available.'};
 const index=nextIndex(g,origin);
 if(index<0)return {error:'No other Location has a legal placement.'};
 const [replacement]=g.pool.splice(index,1);
 const skipped=g.pool.splice(0,index);
 (g.explorationDiscard3304??=[]).push(pending.tile);
 g[key]=roundScope(g,turn);
 pending.tile=replacement;
 pending.skipped.push(...skipped);
 pending.replaced=true;receipt.replaced=true;
 return {changed:true};
}

module.exports={key,privateKey,operation,offer,replace};
