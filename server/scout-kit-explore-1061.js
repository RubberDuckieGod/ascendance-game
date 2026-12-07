'use strict';
const {randomUUID}=require('node:crypto');
const locations=require('../public/location-quest-rules-33627.js');
const status=require('../public/status-rules-33627.js');
const rules=require('../public/scout-kit-rules-1061.js');
const partySources=require('../public/party-resource-sources-v1058.js');

const kind='scoutKit1061',privateKey='scoutKitChoice1061',claimKey='scoutKitOwnerClaim1061',receiptsKey='scoutKitReceipts1061';
const directions=['N','E','S','W'],offsets=[[0,-1],[1,0],[0,1],[-1,0]];
const scope=(g,t,h)=>JSON.stringify([g.campaign?.instanceId32537,g.campaign?.currentQuest,g.campaign?.day,g.campaign?.questAttempt,g.questTransitionAuthority33626?.epoch,t.round,t.startSeqByHero?.[h]]);
const terms=t=>[t?.terrain,t?.type,...(t?.traits||[])].filter(Boolean);
const open=edge=>edge===true||edge===1||edge?.open===true&&!edge.blocked&&!edge.fractured;
const revealed=t=>!!t&&t.revealed!==false&&!t.unrevealed&&!t.faceDown;
const owned=p=>p?.kind===kind||p?.kind==='explore'&&p.scoutKit1061===true;

function legalPlacements(g,h,tile,chosenDirection,origin=status.position(g,h)){
 if(!origin||!locations.cardId(tile)||locations.locationInPlay(g,tile)||!partySources.questLedgerLocationAvailable(g,tile)||
    !locations.q056BeaconVaultAvailable(g,tile)||!locations.q059LocationAvailable(g,tile)||!locations.q068LocationAvailable(g,tile)||!locations.q071LocationAvailable(g,tile)||!locations.q063LocationAvailable(g,tile)||!locations.q035LocationAvailable(g,tile)||!locations.q038LocationAvailable(g,tile)||!locations.q047LocationAvailable(g,tile))return [];
 const from=g.tiles?.[`${origin.x},${origin.y}`],allows=terms(tile);
 if(!revealed(from)||!((from.can||[]).some(term=>allows.includes(term))||locations.q006PrisonPensRoute(g,from,tile)||locations.q009RouteLink(g,from,tile)||locations.q038RouteLink(g,from,tile)||locations.q047RouteLink(g,from,tile)||locations.q051ShrineRouteLink(g,from,tile)||locations.q055RouteLink(g,from,tile)||locations.q060RouteLink(g,from,tile)||locations.q068RouteLink(g,from,tile)))return [];
 const result=[];
 for(const [i,dir] of directions.entries()){
  if(chosenDirection&&dir!==chosenDirection||!open(from.edges?.[dir]))continue;
  const [dx,dy]=offsets[i],x=Number(origin.x)+dx,y=Number(origin.y)+dy;
  if(locations.placementIssue(g,tile,`${x},${y}`))continue;
  for(let rotation=0;rotation<4;rotation++){
   const edges=Object.fromEntries(directions.map((direction,j)=>[direction,tile.edges?.[directions[(j+4-rotation)%4]]??0]));
   if(!open(edges[directions[(i+2)%4]]))continue;
   const required=locations.q003PortalRequiredConnection(g,tile,x,y,edges,origin)??locations.caveEntranceRequiredConnection(g,tile,x,y,edges)??locations.q006PrisonPensConnection(g,tile,x,y,edges,origin)??locations.q027RelayVaultRequiredConnection(g,tile,x,y,edges,origin)??locations.q051ShrineRequiredConnection(g,tile,x,y,edges)??locations.q055RequiredConnection(g,tile,x,y,edges)??locations.q059RequiredConnection(g,tile,x,y,edges)??locations.q068RequiredConnection(g,tile,x,y,edges)??locations.q071RequiredConnection(g,tile,x,y,edges)??locations.q060RequiredConnection(g,tile,x,y,edges)??locations.q035RequiredConnection(g,tile,x,y,edges)??locations.q039RequiredConnection(g,tile,x,y,edges)??locations.q045RequiredConnection(g,tile,x,y,edges)??locations.q047RequiredConnection(g,tile,x,y,edges)??locations.crownshardVaultRequiredConnection(g,tile,x,y,edges);
   if(required===false)continue;
   if(required==null&&tile.required&&!directions.some((direction,j)=>{
    const [nx,ny]=offsets[j],adjacent=g.tiles?.[`${x+nx},${y+ny}`];
    return open(edges[direction])&&revealed(adjacent)&&(adjacent.name===tile.required||terms(adjacent).includes(tile.required));
   }))continue;
   if(partySources.questLedgerPlacementIssue(g,tile,x,y,edges)||locations.caveEntranceReservedIssue(g,tile,x,y,edges)||locations.q060RoutePlacementIssue(g,h,tile,x,y,edges,origin)||locations.q071RoutePlacementIssue(g,h,tile,x,y,edges,origin)||locations.q063RoutePlacementIssue(g,tile,x,y,edges)||locations.q034PerchPlacementIssue(g,tile,x,y,edges))continue;
   result.push({x,y,edges});
  }
 }
 return result;
}
function findPlacement(g,h,tile,command,direction){
 const x=Number(command.x),y=Number(command.y),edges=command.edges;
 if(!Number.isInteger(x)||!Number.isInteger(y)||!edges||directions.some(d=>![0,1,true,false].includes(edges[d])))return null;
 return legalPlacements(g,h,tile,direction).find(p=>x===p.x&&y===p.y&&directions.every(d=>open(p.edges[d])===open(edges[d])))||null;
}
function candidates(g,h,direction){
 const options=[],skipped=[];
 for(const tile of g.pool||[]){
  if(legalPlacements(g,h,tile,direction).length)options.push(tile);
  else skipped.push(tile);
  if(options.length===2)break;
 }
 if(options.length!==2)return {error:'Scout’s Kit requires two Locations with legal placements.'};
 if(options.some(tile=>rules.protectedLocation(g,tile)))return {error:'Explore normally to preserve the required Quest Location.'};
 return {options,skipped};
}
function eligibility(g,h,t,itemKey,legacy){
 const unit=status.body(g,h),origin=status.position(g,h),tile=origin&&g.tiles?.[`${origin.x},${origin.y}`];
 if(g.campaign?.downtime||g.campaign?.campaignEnded||!unit||Number(unit.hp)<=0||!revealed(tile))return {error:'Scout’s Kit requires a living Hero who can Explore.'};
 const actionError=status.actionError(unit);if(actionError)return {error:actionError};
 if(t.turnHero!==h||t.passed?.[h]||Number(t.actions?.[h]||0)-Number(unit.attackOnlyActions||0)<1)return {error:'Scout’s Kit requires 1 general Explore Action on your turn.'};
 if((tile.enemies||[]).some(enemy=>Number(enemy.hp)>0))return {error:'Cannot Explore while Engaged.'};
 if(legacy&&(g.scoutKitPrepared?.hero!==h||g.scoutKitPrepared.round!==t.round))return {error:'That older Scout’s Kit preparation is no longer available.'};
 const inventory=g.inventory?.[h]||[],item=inventory.findIndex(row=>row.key===itemKey&&row.kind==='loot'&&row.id==='LT027'&&Number.isSafeInteger(Number(row.qty))&&Number(row.qty)>0);
 if(!legacy&&item<0)return {error:'That Scout’s Kit is no longer in your Inventory.'};
 return {unit,origin:{x:origin.x,y:origin.y},inventory,item};
}
function start(g,h,t,command,claim){
 const legacy=command.scoutKitLegacy1061===true,itemKey=command.scoutKitKey1061,direction=command.scoutDirection1061;
 if(!claim||legacy&&itemKey!==undefined||!legacy&&typeof itemKey!=='string')return {error:'Choose one held Scout’s Kit.'};
 const valid=eligibility(g,h,t,itemKey,legacy);if(valid.error)return valid;
 const i=directions.indexOf(direction),from=g.tiles[`${valid.origin.x},${valid.origin.y}`];
 if(i<0||!open(from.edges?.[direction]))return {error:'Choose an unused open edge before using Scout’s Kit.'};
 const [dx,dy]=offsets[i];
 if(g.tiles[`${Number(valid.origin.x)+dx},${Number(valid.origin.y)+dy}`])return {error:'Choose an unused open edge before using Scout’s Kit.'};
 const offer=candidates(g,h,direction);if(offer.error)return offer;
 const options=offer.options.map(({id,name})=>({id,name}));
 return {pending:{kind,hero:h,round:t.round,origin:valid.origin,direction,[privateKey]:{token:randomUUID(),scope:scope(g,t,h),hero:h,claim,itemKey,legacy,options}}};
}
function matches(g,h,t,pending,token,claim){
 const choice=pending?.[privateKey];
 return pending?.kind===kind&&pending.hero===h&&choice?.claim===claim&&choice?.token===token&&choice.scope===scope(g,t,h);
}
function choose(g,h,t,pending,command,claim){
 if(!matches(g,h,t,pending,command.scoutToken1061,claim))return {error:'That Scout’s Kit offer does not belong to the current activation.'};
 const {itemKey,legacy,options}=pending[privateKey];
 const valid=eligibility(g,h,t,itemKey,legacy);if(valid.error)return valid;
 if(valid.origin.x!==pending.origin.x||valid.origin.y!==pending.origin.y)return {error:'The scouting Hero has moved since the offer.'};
 const offer=candidates(g,h,pending.direction);if(offer.error)return offer;
 if(offer.options.some((tile,i)=>tile.id!==options[i]?.id))return {error:'The offered Locations have changed. Cancel and Explore again.'};
 const selected=offer.options.findIndex(tile=>tile.id===command.tileId);
 if(selected<0)return {error:'Choose one of the two offered Locations.'};
 const removed=new Set([...offer.options,...offer.skipped]);
 g.pool=g.pool.filter(tile=>!removed.has(tile));
 (g.explorationDiscard3304??=[]).push(offer.options[1-selected]);
 if(legacy)delete g.scoutKitPrepared;
 else if(--valid.inventory[valid.item].qty===0)valid.inventory.splice(valid.item,1);
 (g.lootDiscard??=[]).push('LT027');
 valid.unit.difficultPrepared=false;
 return {pending:{kind:'explore',hero:h,round:t.round,origin:pending.origin,direction:pending.direction,tile:offer.options[selected],skipped:offer.skipped,label:'EXPLORE',scoutKit1061:true,[claimKey]:claim}};
}
function replacement(g,h,pending,command){
 const position=status.position(g,h),original=pending.origin;
 if(!position||!original||position.x!==original.x||position.y!==original.y||
    pending.hero!==h||Number(pending.round)!==Number(g.round)||pending.replaced)return {error:'Resolve the current Explore draw from its original Location.'};
 const legal=tile=>legalPlacements(g,h,tile,pending.direction,position).length>0;
 const discard=command.discardOld===true;
 if(discard&&(!rules.compassAvailable(g,h,pending.tile)||!legal(pending.tile)))return {error:'Only an available Explorer’s Compass can replace a valid Exploration draw.'};
 if(!discard&&(pending.scoutKit1061||legal(pending.tile)))return {error:'Place the current valid Exploration draw, or use an available Explorer’s Compass.'};
 const skipped=[];
 for(const tile of g.pool||[]){
  if(!legal(tile)){skipped.push(tile);continue}
  if(tile.id!==command.tileId)break;
  return {tile,skipped,discard};
 }
 return {error:'Draw the next legally placeable Location in the room pool.'};
}
module.exports={kind,privateKey,claimKey,receiptsKey,owned,legalPlacements,findPlacement,start,choose,matches,replacement};
