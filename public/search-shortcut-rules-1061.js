(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.ascSearchShortcut1061=api;
})(globalThis,()=>{
'use strict';
const field='searchShortcut1061';
const dep=(path,global)=>typeof module==='object'&&module.exports?require(path):globalThis[global];
const mechanics=()=>dep('./mechanics-rules-33621.js','ascMechanicsRules33621');
function scope(g,h){
 const c=g.campaign||{};
 return JSON.stringify([c.instanceId32537,c.currentQuest,c.day,c.questAttempt,g.questTransitionAuthority33626?.epoch,mechanics()?.turn(g,h)]);
}
function grant(g,h){if(!g?.partyHeroes?.includes(h))return false;(g[field]??={})[h]=scope(g,h);return true}
function available(g,h){return !!g?.[field]?.[h]&&g[field][h]===scope(g,h)}
function consume(g,h){if(!available(g,h))return false;delete g[field][h];return true}
function canUse(g,h){return available(g,h)&&mechanics()?.freeMoveAllowed(g,h)!==false}
function plan(g,h,to){
 const W=dep('./enemy-world-v1074.js','ascEnemyWorld1074');
 const S=dep('./status-rules-33627.js','ascStatusRules33627');
 const H=dep('./healing-summons-rules-33627.js','ascHealingSummonsRules33627');
 const M=dep('./merchant-terrain-rules-33627.js','ascMerchantTerrainRules33627');
 const E=dep('./encounter-effects-v1070.js','ascEncounterEffects1070');
 const from=W.key(S.position(g,h)),tile=g.tiles?.[from],destination=g.tiles?.[to],body=S.body(g,h);
 if(!canUse(g,h)||g.phase!=='Hero Phase'||!body||body.hp<=0||g.passedHeroes32521?.[h]||
    !tile||!destination||destination.revealed===false||destination.unrevealed||destination.faceDown||body.partyMoveBlocked1058?.round===g.round||
    H.moveError(g,h)||E?.tax(g,from,to).cost||!W.edges(g,from).some(edge=>edge.key===to&&!edge.blocked&&!edge.fractured))return null;
 const movement=W.moveCost(g,h,to,{free:true});
 if(!movement.allowed)return null;
 const difficult=(tile.id==='L038'||(tile.traits||[]).includes('Difficult Terrain'))&&!body.difficultPrepared;
 const sureFooting=difficult&&M.terrainFree(g,h,tile,false);
 const terrainCost=Number(difficult&&!sureFooting);
 return {base:0,surcharge:movement.cost,terrainCost,sureFooting,total:movement.cost+terrainCost,from};
}
function canMove(g,h){
 if(!canUse(g,h))return false;
 const W=dep('./enemy-world-v1074.js','ascEnemyWorld1074');
 const S=dep('./status-rules-33627.js','ascStatusRules33627');
 const body=S.body(g,h),actions=Math.max(0,(Number(body?.actions)||0)-(Number(body?.attackOnlyActions)||0));
 return W.edges(g,W.key(S.position(g,h))).some(edge=>{
  const move=plan(g,h,edge.key);
  return move&&move.total<=actions;
 });
}
return {field,grant,available,consume,canMove,plan};
});
