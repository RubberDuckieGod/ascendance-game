// H001-005 is a paid card Move, then a local Attack, then an optional Enemy Move.
(function(root,factory){
 const depend=(file,key)=>()=>typeof module==='object'&&module.exports?require(file):root[key];
 const api=factory(depend('./enemy-world-v1074.js','ascEnemyWorld1074'),
  depend('./healing-summons-rules-33627.js','ascHealingSummonsRules33627'),
  depend('./enemy-hero-attack-v1074.js','ascEnemyHeroAttack1074'),
  depend('./merchant-terrain-rules-33627.js','ascMerchantTerrainRules33627'));
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.ascAldricDrivingAssault1061=api;
})(globalThis,(world,healing,attackRules,terrain)=>{
 'use strict';
 const hero='Aldric',cardId='H001-005',field='drivingAssault1061',cost=2;
 const scope=g=>JSON.stringify([g?.campaign?.instanceId32537,g?.campaign?.currentQuest,
  g?.questTransitionAuthority33626?.epoch??g?.campaign?.questAttempt,g?.round]);
 const receipt=g=>g?.[field]?.scope===scope(g)?g[field]:null;
 const current=(g,h=hero)=>h===hero&&g?.phase==='Hero Phase'&&Number(g.hp)>0&&!g.campaign?.downtime&&
  ['attack','enemyMove'].includes(receipt(g)?.stage)?receipt(g):null;
 const position=g=>world().key(world().pos(g,hero));
 const identity=row=>String(row.en.roomEnemyId3301||row.uid);
 const alive=g=>Number(g?.hp)>0;
 const visible=(g,tileKey)=>world().all(g).filter(row=>row.key===tileKey&&
  !!world().C.byId[world().enemyId(row.en)]&&!world().S.isConcealed(row.en));
 function eligible(g,h,{turnHero,pending,passed}={}){
  if(h!==hero||!(g?.partyHeroes||[]).includes(hero)||g.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded||
     !alive(g)||(turnHero??g.activeHero)!==hero||passed||g.passedHeroes32521?.[h]||world().S.actionError(g))
   return 'Driving Assault requires Aldric’s current Hero turn.';
  if(pending||healing().hasPending(g,h))return 'Resolve the current effect before continuing Driving Assault.';
  return null;
 }
 const held=(g,uid)=>typeof uid==='string'&&uid&&g.heroHand?.find(card=>card.id===cardId&&card.uid===uid&&card.speed==='Action'&&Number(card.cost)===cost);
 function moves(g,h,uid,context={}){
  if(eligible(g,h,context)||current(g,h)||!held(g,uid)||world().wargHunterAttackBlocked(g,h)||attackRules().crossbowUnloaded(g,h))return [];
  return healing().perfectFinaleMoves(g,h,cost).filter(row=>world().openRevealedConnection(g,position(g),row.key)&&visible(g,row.key).length);
 }
 function move(g,h,request={},context={}){
  const error=eligible(g,h,context);if(error)return {error};
  if(world().wargHunterAttackBlocked(g,h))return {error:world().wargHunterSlowReload};
  const card=held(g,request.cardUid),selected=moves(g,h,request.cardUid,context).find(row=>row.key===request.tileKey);
  if(!card)return {error:'You must hold the submitted Driving Assault card.'};
  if(!selected||!context.commandId)return {error:'Driving Assault needs 2 Actions, any movement surcharges, and a connected Location with a visible Enemy.'};
  const W=world(),fromKey=position(g),tileKey=selected.key,destination=g.tiles[tileKey];
  if(destination.id==='L043'&&destination.hiddenMovementByHero33627?.[hero]!==g.round&&
     !['Hidden','Armor'].includes(request.entryChoices?.[hero]?.fog))return {error:'Choose the Foggy Meadow entry effect before moving.'};
  if(selected.sureFooting)terrain().terrainFree(g,h,g.tiles[fromKey]);
  for(const piece of selected.hazards.filter(piece=>piece.kind==='flood-exit')){
   const hazard=g.encounterHazards1070[piece.receipt];
   hazard.tokens=hazard.tokens.filter(token=>token.id!==piece.id);
   if(!hazard.tokens.length)hazard.cleared=true;
  }
  const payment=cost+selected.cost;
  g.actions-=payment;
  g.heroHand.splice(g.heroHand.indexOf(card),1);
  (g.heroDiscard??=[]).push(card);
  const [x,y]=tileKey.split(',').map(Number);
  Object.assign(W.pos(g,h),{x,y});
  g[field]={id:context.commandId,scope:scope(g),stage:'attack',cardUid:card.uid,fromKey,tileKey};
  W.heroMoved(g,h,fromKey,{...context,arrowsMove:selected.arrows});
  healing().entryPassives(g,[h],tileKey,request,context,h);
  context.log?.(`Driving Assault: Aldric moves to ${destination.name} and discards Driving Assault.`);
  const entryReceipt=healing().makeEntryReceipt(g,h,tileKey,context);
  if(entryReceipt){entryReceipt.firstVisit1063=true;g.healingEntries33627[h].firstVisit1063=true}
  return {moved:[h],tileKey,cost:payment,entryReceipt,enemyEntries1074:[{hero:h,fromKey,toKey:tileKey}],drivingAssault:receipt(g)};
 }
 function targets(g,h){
  const stage=current(g,h);
  return stage?.stage==='attack'&&stage.tileKey===position(g)&&alive(g)&&!world().wargHunterAttackBlocked(g,h)?visible(g,stage.tileKey):[];
 }
 function attack(g,h,{id,enemyId},context={}){
  const stage=current(g,h);
  return !eligible(g,h,context)&&stage?.stage==='attack'&&stage.id===id&&
   targets(g,h).some(row=>identity(row)===String(enemyId))?stage:null;
 }
 function destinations(g,h){
  const stage=current(g,h);
  if(stage?.stage!=='enemyMove')return [];
  const W=world(),target=W.find(g,stage.enemyId,false);
  if(!target||target.key!==stage.tileKey||Number(target.en.hp)<=0)return [];
  return W.edges(g,stage.tileKey).filter(edge=>W.openRevealedConnection(g,stage.tileKey,edge.key));
 }
 function finishAttack(g,h,{id,enemyId,eventId,damage}){
  const stage=current(g,h);
  if(stage?.stage!=='attack'||stage.id!==id||stage.tileKey!==position(g)||!eventId)return null;
  stage.eventId=eventId;stage.enemyId=String(enemyId);
  stage.stage=damage>0?'enemyMove':'finished';
  if(!destinations(g,h).length)stage.stage='finished';
  return stage;
 }
 function choose(g,h,request={},context={}){
  const error=eligible(g,h,context);if(error)return {error};
  const stage=current(g,h);
  if(!stage||request.moveId!==stage.id)return {error:'There is no current Driving Assault choice.'};
  if(stage.stage==='attack'){
   if(request.tileKey!==null||targets(g,h).length)return {error:'Choose an Enemy to finish Driving Assault’s Attack.'};
   stage.stage='finished';return {drivingAssault:stage};
  }
  if(request.tileKey===null){stage.stage='finished';return {drivingAssault:stage};}
  const options=destinations(g,h);
  if(!options.some(edge=>edge.key===request.tileKey))return {error:'Choose a connected revealed Location for the Enemy.'};
  const W=world(),target=W.find(g,stage.enemyId,false),beforeHp=Number(target.en.hp),from=target.key;
  stage.stage='finished';
  if(target.t.id==='L005'&&target.t.unstableMasonryUsedRound!==g.round){
   target.t.unstableMasonryUsedRound=g.round;
   context.log?.('Ancient Ruins — Unstable Masonry prevents the Enemy Move.');
   return {drivingAssault:stage};
  }
  const moved=W.moveUnit(g,{type:'moveEnemy',targetUid:stage.enemyId,toKey:request.tileKey,forced:true,
   ability:cardId}, {...context,forcedMove:{byHero:true,attackerId:h}});
  if(moved)context.log?.(`Driving Assault: ${target.en.name} moves to ${g.tiles[request.tileKey].name}.`);
  const hpAfter=Number(target.en.hp);
  return {drivingAssault:stage,enemyChanged1074:true,enemyDamage:moved?[{enemyId:stage.enemyId,hpBefore:beforeHp,
   hpAfter,tileBefore:from,tileAfter:request.tileKey,removed:hpAfter===0}]:[],
   ...(moved?{forcedEnemyEntry:{enemyId:stage.enemyId,from,to:request.tileKey}}:{})};
 }
 function preserve(before,after,{freshAttempt=false}={}){
  const stage=receipt(before);
  if(!freshAttempt&&stage?.scope===scope(after))after[field]=JSON.parse(JSON.stringify(stage));
  else delete after[field];
 }
 return {hero,cardId,field,receipt,current,moves,move,targets,identity,attack,finishAttack,destinations,choose,preserve};
});
