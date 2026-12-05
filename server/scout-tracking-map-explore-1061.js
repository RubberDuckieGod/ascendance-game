'use strict';

const {randomUUID}=require('node:crypto');
const map=require('../public/scout-tracking-map-rules-1061.js');
const status=require('../public/status-rules-33627.js');
const scoutKit=require('./scout-kit-explore-1061.js');

const kind='scoutTrackingMap1061',privateKey='scoutTrackingMapChoice1061',directionKey='scoutTrackingMapDirection1061';
const owned=pending=>pending?.kind===kind||pending?.kind==='explore'&&!!pending[directionKey];
const scope=(g,t,hero)=>JSON.stringify([g.campaign?.instanceId32537,g.campaign?.currentQuest,g.campaign?.day,
 g.campaign?.questAttempt,g.questTransitionAuthority33626?.epoch,t.round,t.startSeqByHero?.[hero]]);
const legalIds=(g,hero,direction)=>(g.pool||[]).filter(tile=>scoutKit.legalPlacements(g,hero,tile,direction).length).map(tile=>tile.id);

function start(g,hero,t,command,claim){
 const direction=command.direction,origin=status.position(g,hero),options=map.topTwo(g);
 const unit=status.body(g,hero),tile=origin&&g.tiles?.[`${origin.x},${origin.y}`];
 if(!claim||Number(command.round)!==Number(t?.round)||t?.turnHero!==hero||t.passed?.[hero]||
    g.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded||!unit||Number(unit.hp)<=0||!tile||
    Number(t.actions?.[hero]||0)-Number(unit.attackOnlyActions||0)<1)
  return {error:'Scout Tracking Map requires one general Explore Action on your turn.'};
 const actionError=status.actionError(unit);
 if(actionError)return {error:actionError};
 if((tile.enemies||[]).some(enemy=>Number(enemy.hp)>0))return {error:'Cannot Explore while Engaged.'};
 if(!options)return {error:'Scout Tracking Map requires two cards in the Exploration Deck.'};
 if(!['N','E','S','W'].includes(direction)||!legalIds(g,hero,direction).length)return {error:'Choose an unused open edge with a legal Explore draw.'};
 if(!map.discard(g,hero,command.itemKey))return {error:'That Scout Tracking Map is no longer in your Inventory.'};
 unit.difficultPrepared=false;
 return {pending:{kind,hero,round:t.round,origin:{x:origin.x,y:origin.y},direction,
  [privateKey]:{token:randomUUID(),scope:scope(g,t,hero),hero,claim,options}}};
}

function order(g,hero,t,pending,command,claim){
 const choice=pending?.[privateKey],position=status.position(g,hero),origin=pending?.origin;
 if(!t||pending?.kind!==kind||pending.hero!==hero||!claim||choice?.claim!==claim||typeof command.token!=='string'||
    choice.token!==command.token||choice.scope!==scope(g,t,hero)||Number(command.round)!==Number(t.round)||
    !position||!origin||position.x!==origin.x||position.y!==origin.y)
  return {error:'That Scout Tracking Map choice does not belong to the current Explore.'};
 const validTileIds=legalIds(g,hero,pending.direction);
 if(!validTileIds.length)return {error:'No legal Explore draw remains on that edge.'};
 if(!map.order(g,choice.options,command.reverse))return {error:'The two offered Exploration cards or their requested order have changed.'};
 return {validTileIds,direction:pending.direction};
}

module.exports={kind,privateKey,directionKey,owned,start,order};
