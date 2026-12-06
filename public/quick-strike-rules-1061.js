/* Iron Shortsword — credited defeat and optional, normal movement with its base cost waived. */
(function(root){
 'use strict';
 const node=typeof module==='object'&&module.exports;
 const load=(path,global)=>node?require(path):root[global];
 const statuses=()=>load('./status-rules-33627.js','ascStatusRules33627');
 const towerShield=()=>load('./tower-shield-1061.js','ascTowerShield1061');
 const world=()=>load('./enemy-world-v1074.js','ascEnemyWorld1074');
 const healing=()=>load('./healing-summons-rules-33627.js','ascHealingSummonsRules33627');
 const encounter=()=>load('./encounter-effects-v1070.js','ascEncounterEffects1070');
 const terrain=()=>load('./merchant-terrain-rules-33627.js','ascMerchantTerrainRules33627');
 const firstVisit=()=>load('./first-visit-rules-v1061.js','ascFirstVisit1061');
 const extras=()=>load('./party-resource-extras-v1058.js','ascPartyResourceExtras1058');
 const directions=[['N','S',0,-1],['S','N',0,1],['W','E',-1,0],['E','W',1,0]];
 const field='quickStrike1061';
 function activation(game,hero){
  const S=statuses(),unit=S.body(game,hero),turn=unit?.statusActivation33627;
  const owner=game.roomAuthority3300?game.roomAuthority3300.turnHero:game.activeHero;
  if(game.phase!=='Hero Phase'||owner!==hero||!game.partyHeroes?.includes(hero)||!unit||unit.hp<=0||
     game.passedHeroes32521?.[hero]||game.campaign?.downtime||game.campaign?.campaignEnded||!turn?.start||turn.start===turn.end)return null;
  return turn;
 }
 function origin(game,hero){return world().key(statuses().position(game,hero))}
 function engaged(tile){return (tile?.enemies||[]).some(enemy=>Number(enemy.hp)>0)}
 function offer(game,hero){
  const turn=activation(game,hero),current=turn?.[field];
  return current?.enemyId&&!current.used&&current.activation===turn.start&&current.scope===world().scope(game)&&
   current.fromKey===origin(game,hero)&&Number(statuses().body(game,hero).actions||0)>=current.actionsAtDefeat&&
   statuses().wearWeapon(game,hero,'EQ002')?current:null;
 }
 function forfeit(game,hero){
  const turn=activation(game,hero),prior=turn?.[field];
  if(!prior?.enemyId||prior.used)return false;
  delete turn[field];
  return true;
 }
 function bounds(game,hero,arrival,departure,allowEngagementExceptions){
  if(!arrival||!departure||arrival.revealed===false||arrival.unrevealed||arrival.faceDown||arrival.sealed||arrival.gateLocked)return false;
  const H=healing(),b=statuses().body(game,hero);
  return (allowEngagementExceptions?!statuses().movementError(b):!engaged(departure))&&!H.moveError(game,hero)&&!H.hasPending(game,hero)&&!statuses().has(b,'Suppressed')&&
   !extras().pending(game)&&!extras().moveBlocked(game,hero)&&!firstVisit().blocking(game,hero)&&
   !(departure.id==='L029'&&firstVisit().gateNeeded(departure));
 }
 function moves(game,hero){
  const current=offer(game,hero);
  return current?connectedMoves(game,hero,current.fromKey):[];
 }
 function connectedMoves(game,hero,from,{allowEngagementExceptions=false}={}){
  const W=world(),b=statuses().body(game,hero),here=game.tiles?.[from];
  const available=Number(b.actions||0)-Number(b.attackOnlyActions||0),{x,y}=statuses().position(game,hero),M=terrain();
  const difficult=(here?.traits||[]).includes('Difficult Terrain')||here?.id==='L038';
  return directions.flatMap(([direction,opposite,dx,dy])=>{
   const to=W.key({x:Number(x)+dx,y:Number(y)+dy}),there=game.tiles?.[to];
   if(!bounds(game,hero,there,here,allowEngagementExceptions))return [];
   const edge=here.edges?.[direction],back=there.edges?.[opposite];
   if(!edge||!back||[edge,back].some(side=>side.open===false||side.blocked||side.fractured))return [];
   if([`${from}>${to}`,`${to}>${from}`,`${from}|${to}`,`${to}|${from}`].some(pair=>game.blockedConnections?.[pair]||game.campaign?.blockedConnections?.[pair]))return [];
   const step=W.moveCost(game,hero,to,{free:true,moveAction:true});
   if(!step.allowed)return [];
   const unprepared=difficult&&!b.difficultPrepared;
   const terrainFree=unprepared&&M.terrainFree(game,hero,here,false);
   const moveActions=1+Number(unprepared&&!terrainFree);
   if(statuses().heavyMoveError(game,hero,moveActions))return [];
   const hazard=encounter().tax(game,from,to);
   const legacyFlood=Number(!!here.c56Flood&&!here.enemyFlood1074)+Number(!!there.c56Flood&&!there.enemyFlood1074);
   const legacyGale=Number(!!here.c56Gale&&!here.enemyGale1074);
   const legacyCrushed=Number(!!here.c56Crushed&&!here.enemyCrushed1074)+Number(!!there.c56Crushed&&!there.enemyCrushed1074);
   const mirageKey=`${game.round}:${hero}:${to}`;
   const legacyMirage=game.campaign?.currentQuest!=='Q071'&&!!there.c56Mirage&&!there.enemyMirage1074&&!game.campaign?.parity3360?.miragePaid?.[mirageKey];
   const cost=step.cost+Number(unprepared&&!terrainFree)+hazard.cost+legacyFlood+legacyGale+legacyCrushed+Number(legacyMirage);
   return cost<=available?[{tileKey:to,name:there.name||to,cost,terrainFree,legacyMirage,hazard,moveActions,...(step.arrows?{arrows:step.arrows}:{})}]:[];
  });
 }
 function arm(game,hero,enemyId){
  const turn=activation(game,hero),fromKey=origin(game,hero),prior=turn?.[field],scope=world().scope(game);
  if(!turn||!enemyId||!fromKey||engaged(game.tiles?.[fromKey])||!statuses().wearWeapon(game,hero,'EQ002')||
     prior?.scope===scope&&prior.activation===turn.start&&prior.used)return false;
  turn[field]={enemyId:String(enemyId),activation:turn.start,fromKey,scope,actionsAtDefeat:Number(statuses().body(game,hero).actions||0)};
  return true;
 }
 function entryOptions(game,hero,tileKey){
  const tile=game.tiles?.[tileKey],H=healing();
  const fog=tile?.id==='L043'&&tile.hiddenMovementByHero33627?.[hero]!==game.round&&tile.lastHiddenMovementStamp!==`${game.round}:${hero}`;
  const wildGrowth=H.alive(game,'Thorne')&&(hero==='Thorne'||origin(game,'Thorne')===tileKey)&&
   game.heroAbilityRuntime3362?.round?.['Thorne::Wild Growth']!==game.round;
  return {fog,wildGrowth};
 }
 function decide(game,hero,{enemyId,tileKey,decline=false,choices={}}={},context={}){
  const current=offer(game,hero);
  if(!current||current.enemyId!==enemyId)return {error:'This Quick Strike opportunity has expired.'};
  if(decline){forfeit(game,hero);return {declined:true,cost:0};}
  const move=moves(game,hero).find(candidate=>candidate.tileKey===tileKey);
  if(!move)return {error:'Choose an eligible Quick Strike destination and pay its additional movement costs.'};
  const result=moveWithoutReactions(game,hero,move,choices,{...context,quickStrike1061:true});
  if(result.error)return result;
  current.used=true;
  (game.adventureLog??=[]).unshift(`Iron Shortsword — Quick Strike: ${hero} enters ${move.name}${move.cost?` for ${move.cost} additional Action${move.cost===1?'':'s'}`:''}.`);
  return result;
 }
 function moveWithoutReactions(game,hero,move,choices,context){
  return performFreeMove(game,hero,move,choices,{...context,noMovementReactions:true});
 }
 function performFreeMove(game,hero,move,choices={},context={}){
  const {tileKey}=move,print=entryOptions(game,hero,tileKey);
  if(print.fog&&!['Hidden','Armor'].includes(choices?.fog))return {error:'Choose a Foggy Meadow entry benefit.'};
  const entryChoices={[hero]:{fog:print.fog?choices.fog:undefined,wildGrowth:print.wildGrowth&&choices?.wildGrowth===true}};
  const S=statuses(),W=world(),H=healing(),b=S.body(game,hero),fromKey=origin(game,hero);
  const [x,y]=tileKey.split(',').map(Number);
  if(move.terrainFree)terrain().terrainFree(game,hero,game.tiles[fromKey],true);
  b.actions-=move.cost;b.difficultPrepared=false;
  towerShield().record(game,hero);
  S.recordMoveActions(game,hero,move.moveActions);
  if(move.legacyMirage){game.campaign.parity3360??={};(game.campaign.parity3360.miragePaid??={})[`${game.round}:${hero}:${tileKey}`]=true;}
  encounter().settleMoveTax(game,move.hazard.tokens);
  Object.assign(S.position(game,hero),{x,y});
  W.heroMoved(game,hero,fromKey,{...context,arrowsMove:move.arrows});
  H.entryPassives(game,[hero],tileKey,{entryChoices},{...context,actor:hero},hero);
  const entryReceipt=H.makeEntryReceipt(game,hero,tileKey,context);
  return {cost:move.cost,entryReceipt,enemyEntries1074:[{hero,fromKey,toKey:tileKey}]};
 }
 const api={field,activation,offer,moves,arm,forfeit,entryOptions,connectedMoves,moveWithoutReactions,performFreeMove,decide};
 if(node)module.exports=api;else root.ascQuickStrike1061=api;
})(globalThis);
