'use strict';
const {randomUUID}=require('node:crypto');
const locations=require('../public/location-quest-rules-33627.js');
const status=require('../public/status-rules-33627.js');
const kind='scoutKit1061';
const privateKey='scoutKitChoice1061';
const directions=['N','E','S','W'];
const offsets=[[0,-1],[1,0],[0,1],[-1,0]];
const requiredLocations={Q002:['L010','L047'],Q003:['L017']};
const terms=tile=>[tile?.terrain,tile?.type,...(tile?.traits||[])].filter(Boolean);
const cardId=locations.cardId;
const scope=(game,hero,turn)=>JSON.stringify([game.campaign?.instanceId32537,game.campaign?.currentQuest,game.questTransitionAuthority33626?.epoch||0,turn.round,hero,turn.startSeqByHero?.[hero]||0]);
const enabled=game=>game?.campaign?.masterworksDowntime1061===true&&Object.hasOwn(requiredLocations,game.campaign.currentQuest);
const requiredForQuest=(game,tile)=>requiredLocations[game?.campaign?.currentQuest]?.includes(cardId(tile))===true;

function legalPlacements(game,tile,origin){
 const source=game.tiles?.[`${origin.x},${origin.y}`];
 if(!source||locations.locationInPlay(game,tile)||!(source.can||[]).some(term=>terms(tile).includes(term)))return [];
 const placements=[];
 for(const [i,direction] of directions.entries()){
  if(!source.edges?.[direction])continue;
  const [dx,dy]=offsets[i],x=origin.x+dx,y=origin.y+dy;
  if(game.tiles[`${x},${y}`])continue;
  for(let rotation=0;rotation<4;rotation++){
   const edges=Object.fromEntries(directions.map((dir,index)=>[dir,tile.edges?.[directions[(index+4-rotation)%4]]]));
   if(!edges[directions[(i+2)%4]])continue;
   if(tile.required&&!directions.some((dir,index)=>{
    const [ox,oy]=offsets[index];
    return edges[dir]&&terms(game.tiles[`${x+ox},${y+oy}`]).includes(tile.required);
   }))continue;
   placements.push({x,y,edges});
  }
 }
 return placements;
}
function candidates(game,origin){
 const options=[],skipped=[];
 for(const tile of game.pool||[]){
  if(legalPlacements(game,tile,origin).length)options.push(tile);
  else skipped.push(tile);
  if(options.length===2)break;
 }
 return {options,skipped};
}
function eligibility(game,hero,turn,origin){
 const unit=status.body(game,hero),error=status.actionError(unit);
 if(error)return error;
 if(Number(turn.actions[hero]||0)-Number(unit.attackOnlyActions||0)<1)return 'Exploring requires 1 general Action.';
 const source=game.tiles?.[`${origin.x},${origin.y}`];
 return !source||(source.enemies||[]).some(enemy=>Number(enemy.hp)>0)?'An unengaged Hero at a revealed Location is required.':null;
}
function start(game,hero,turn,origin,itemKey,claim){
 if(!enabled(game)||game.campaign.downtime||!claim)return {error:'Scout’s Kit requires an active supported Masterworks Quest.'};
 const error=eligibility(game,hero,turn,origin);if(error)return {error};
 const inventory=game.inventory?.[hero]||[],copy=inventory.find(row=>row.key===itemKey&&row.kind==='loot'&&row.id==='LT027'&&Number.isInteger(row.qty)&&row.qty>0);
 if(!copy)return {error:'That Scout’s Kit is no longer in your Inventory.'};
 const {options}=candidates(game,origin);
 if(options.length!==2)return {error:'Scout’s Kit requires two Location cards with legal placements.'};
 if(options.some(tile=>requiredForQuest(game,tile)))return {error:'A required Quest Location cannot be discarded. Explore normally.'};
 if(--copy.qty===0)inventory.splice(inventory.indexOf(copy),1);
 (game.lootDiscard??=[]).push('LT027');
 status.body(game,hero).difficultPrepared=false;
 const pending={kind,hero,round:turn.round,origin,[privateKey]:{token:randomUUID(),scope:scope(game,hero,turn),claim,options:options.map(({id,name})=>({id,name}))}};
 return {pending};
}
function choose(game,hero,turn,pending,command,claim){
 const choice=pending?.[privateKey];
 if(pending?.kind!==kind||pending.hero!==hero||!choice||choice.claim!==claim||choice.scope!==scope(game,hero,turn)||choice.token!==command.scoutToken1061)return {error:'That Scout’s Kit choice does not belong to the current activation.'};
 const {options,skipped}=candidates(game,pending.origin);
 if(options.length!==2||options.some((tile,index)=>cardId(tile)!==choice.options[index].id))return {error:'The pending Scout’s Kit Locations changed.'};
 const selected=options.findIndex(tile=>cardId(tile)===command.tileId);
 if(selected<0)return {error:'Choose one of the two inspected Location cards.'};
 const removed=new Set([...options,...skipped]);
 game.pool=game.pool.filter(tile=>!removed.has(tile));
 (game.explorationDiscard3304??=[]).push(options[1-selected]);
 return {pending:{kind:'explore',hero,round:turn.round,origin:pending.origin,tile:options[selected],skipped,label:'EXPLORE',scoutKit1061:true,verifiedExplore1061:true}};
}

module.exports={kind,privateKey,enabled,legalPlacements,requiredForQuest,eligibility,start,choose};
