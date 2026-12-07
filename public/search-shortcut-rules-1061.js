(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.ascSearchShortcut1061=api;
})(globalThis,()=>{
'use strict';
const cardId='SD033';
const printedTerrain={elig:['Road','Forest','Hills']};
const footpathTerrain={elig:['Forest','Hills','Meadow']};
const field='searchShortcut1061';
const pathfinderField='pathfinderMoves1061';
const dep=(path,global)=>typeof module==='object'&&module.exports?require(path):globalThis[global];
const mechanics=()=>dep('./mechanics-rules-33621.js','ascMechanicsRules33621');
const enemyWorld=()=>dep('./enemy-world-v1074.js','ascEnemyWorld1074');
const statuses=()=>dep('./status-rules-33627.js','ascStatusRules33627');
function eligible(tile){return !!tile&&dep('./party-resource-extras-v1058.js','ascPartyResourceExtras1058').eligible(printedTerrain,tile)}
function footpathEligible(tile){return !!tile&&dep('./party-resource-extras-v1058.js','ascPartyResourceExtras1058').eligible(footpathTerrain,tile)}
function scope(g,h){
 const c=g.campaign||{};
 return JSON.stringify([c.instanceId32537,c.currentQuest,c.day,c.questAttempt,g.questTransitionAuthority33626?.epoch,mechanics()?.turn(g,h)]);
}
function grant(g,h){if(!g?.partyHeroes?.includes(h))return false;(g[field]??={})[h]=scope(g,h);return true}
function available(g,h){return !!g?.[field]?.[h]&&g[field][h]===scope(g,h)}
function consume(g,h){if(!available(g,h))return false;delete g[field][h];return true}
function canUse(g,h){return available(g,h)&&mechanics()?.freeMoveAllowed(g,h)!==false}
function freeMovePlan(g,h,to){
 const W=enemyWorld(),S=statuses();
 const H=dep('./healing-summons-rules-33627.js','ascHealingSummonsRules33627');
 const M=dep('./merchant-terrain-rules-33627.js','ascMerchantTerrainRules33627');
 const E=dep('./encounter-effects-v1070.js','ascEncounterEffects1070');
 const from=W.key(S.position(g,h)),tile=g.tiles?.[from],destination=g.tiles?.[to],body=S.body(g,h);
 if(g.phase!=='Hero Phase'||!body||body.hp<=0||g.passedHeroes32521?.[h]||
    !tile||!destination||destination.revealed===false||destination.unrevealed||destination.faceDown||body.partyMoveBlocked1058?.round===g.round||
    H.moveError(g,h)||E?.tax(g,from,to).cost||!W.edges(g,from).some(edge=>edge.key===to&&!edge.blocked&&!edge.fractured))return null;
 const movement=W.moveCost(g,h,to,{free:true,moveAction:true,caveInMove:true});
 if(!movement.allowed)return null;
 const difficult=(tile.id==='L038'||(tile.traits||[]).includes('Difficult Terrain'))&&!body.difficultPrepared;
 const sureFooting=difficult&&M.terrainFree(g,h,tile,false);
 const terrainCost=Number(difficult&&!sureFooting);
 if(S.heavyMoveError(g,h,1+terrainCost+Number(movement.caveInDeparture?.cost||0)))return null;
 return {base:0,surcharge:movement.cost,terrainCost,sureFooting,total:movement.cost+terrainCost,from};
}
function footpathPlan(g,h,to){
 const W=enemyWorld(),S=statuses(),tile=g.tiles?.[W.key(S.position(g,h))];
 if(!footpathEligible(tile)||(tile.enemies||[]).some(enemy=>Number(enemy.hp)>0)||mechanics()?.freeMoveAllowed(g,h)===false)return null;
 const quote=freeMovePlan(g,h,to),unit=S.body(g,h);
 return quote&&quote.total<=Number(unit.actions||0)-Number(unit.attackOnlyActions||0)?quote:null;
}
function plan(g,h,to){return canUse(g,h)?freeMovePlan(g,h,to):null}
function hasFreeDestination(g,h,quote){
 const W=enemyWorld(),S=statuses();
 const body=S.body(g,h),actions=Math.max(0,(Number(body?.actions)||0)-(Number(body?.attackOnlyActions)||0));
 return W.edges(g,W.key(S.position(g,h))).some(edge=>{
  const move=quote(g,h,edge.key);
  return move&&move.total<=actions;
 });
}
function canMove(g,h){return canUse(g,h)&&hasFreeDestination(g,h,plan)}
const movementRound=g=>JSON.stringify([enemyWorld().scope(g),Number(g.round||1)]);
function recordVoluntaryMove(g,h){(g[pathfinderField]??={})[h]=movementRound(g)}
function movedVoluntarilyThisRound(g,h){return g[pathfinderField]?.[h]===movementRound(g)}
function pathfinderAvailable(g,h){
 if(!g?.partyHeroes?.includes(h)||g.campaign?.downtime||g.campaign?.campaignEnded||mechanics()?.freeMoveAllowed(g,h)===false||
    !(g.inventory?.[h]||[]).some(row=>row.kind==='loot'&&row.id==='LT140'&&Number(row.qty)>0)||
    movedVoluntarilyThisRound(g,h)||g.relicQuest3304?.ringUsed?.[h]===Number(g.round||1))return false;
 const W=enemyWorld(),tile=g.tiles?.[W.key(statuses().position(g,h))];
 return !!tile&&!(tile.enemies||[]).some(enemy=>Number(enemy.hp)>0);
}
function pathfinderPlan(g,h,to){return pathfinderAvailable(g,h)?freeMovePlan(g,h,to):null}
function pathfinderCanMove(g,h){return pathfinderAvailable(g,h)&&hasFreeDestination(g,h,pathfinderPlan)}
return {cardId,eligible,footpathEligible,footpathPlan,field,grant,available,consume,canMove,plan,pathfinderField,recordVoluntaryMove,movedVoluntarilyThisRound,pathfinderPlan,pathfinderCanMove};
});
