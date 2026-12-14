/* EQ132 Keep Back binds earned damage to a canonical same-Round Enemy entry. */
(function(root){
 'use strict';
 const node=typeof module==='object'&&module.exports;
 const world=()=>node?require('./enemy-world-v1074.js'):root.ascEnemyWorld1074;
 const field='fightingSpear1061',op='FIGHTING_SPEAR_PUSH_1061';
 const scope=g=>JSON.stringify([world().scope(g),g?.round]);
 const stored=g=>g?.[field]?.scope===scope(g)?g[field]:null;
 const active=(g,phaseReaction)=>!g?.campaign?.downtime&&!g?.campaign?.campaignEnded&&
  (phaseReaction?['Enemy Phase','World Phase'].includes(g?.phase):g?.phase==='Hero Phase');
 const phaseAbility='EQ132.KeepBack',phaseReceipt='fightingSpearPhaseReceipt1061';
 function weapon(g,hero){
  if(!world().S.wearWeapon(g,hero,'EQ132'))return null;
  const copy=g.equippedInstances1061?.[hero]?.Weapon;
  return copy?.id==='EQ132'&&typeof copy.instanceId==='string'?copy.instanceId:'EQ132';
 }
 function store(g){return stored(g)||(g[field]={scope:scope(g),entries:{},offers:{},used:{}});}
 function matronEntry(before,next,job){
  const W=world(),source=W.find(before,job.enemyId,false),target=W.find(next,job.enemyId,false);
  if(!active(before,false)||!source||!target||source.key===target.key||
     !W.paidQ039MatronActivation(next,target.en,job.effect)||!W.openRevealedConnection(before,source.key,target.key))return null;
  const context=W.context(before,source.en),selected=W.B.chooseTarget(context);
  if(!selected||!W.B.movePlan(context,selected).path.includes(target.key))return null;
  return {enemyId:target.uid,tileKey:target.key};
 }
 function regularRaiderEntry(g,enemy,hero,route){
  const W=world(),tileKey=W.key(W.pos(g,hero));
  return g?.campaign?.currentQuest==='Q003'&&W.enemyId(enemy)==='E001'&&Array.isArray(route)&&route.length===2&&
   route[1]===tileKey&&W.openRevealedConnection(g,route[0],tileKey);
 }
 function enter(g,{enemyId,tileKey}){(store(g).entries[enemyId]??={})[tileKey]=true;}
 function destinations(g,hero,enemy){
  const W=world(),target=W.find(g,enemy,false);
  if(!target||!W.A.forcedMoveAllowed(W.context(g,target.en,{forcedMove:{byHero:true,attackerId:hero},preview:true})).allowed)return [];
  return W.edges(g,target.key).flatMap(({key})=>W.openRevealedConnection(g,target.key,key)?[{tileKey:key,name:g.tiles[key].name||key}]:[]);
 }
 function pending(g,hero,phaseReaction=false){
  if(!active(g,phaseReaction))return [];
  return Object.values(stored(g)?.offers||{}).filter(offer=>!!offer.phaseReaction===phaseReaction&&(hero===undefined||offer.hero===hero));
 }
 function record(g,hero,enemy,{offerId,damage},phaseReaction=false){
  const W=world(),target=W.find(g,enemy,false),status=stored(g),copy=weapon(g,hero),location=W.key(W.pos(g,hero));
  if(!active(g,phaseReaction)||!phaseReaction&&g.roomAuthority3300?.turnHero!==hero||!copy||!target||!(target.en.hp>0)||!(damage>0)||typeof offerId!=='string'||
     !status?.entries[target.uid]?.[location]||status.used[hero]||status.offers[hero]||!(W.body(g,hero)?.hp>0))return null;
  const moves=destinations(g,hero,target.en);
  if(!moves.length)return null;
  return (status.offers[hero]={id:offerId,hero,weapon:copy,target:target.uid,from:target.key,moves,...(phaseReaction?{phaseReaction:true}:{})});
 }
 function decide(g,hero,{offerId,destination}={},options={},phaseReaction=false){
  const W=world(),offer=pending(g,hero,phaseReaction)[0],state=stored(g);
  if(!offer||offer.id!==offerId)return {error:'That Keep Back choice has expired.'};
  if(destination==='decline'){delete state.offers[hero];return {declined:true};}
  const enemy=W.find(g,offer.target,false);
  if(!(W.body(g,hero)?.hp>0)||offer.weapon!==weapon(g,hero)||enemy?.key!==offer.from||
     !offer.moves.some(move=>move.tileKey===destination)||!destinations(g,hero,enemy.en).some(move=>move.tileKey===destination))
   return {error:'Choose a legal revealed Location for Keep Back.'};
  let departure;
  const moved=W.moveUnit(g,{type:'moveEnemy',targetUid:enemy.uid,fromKey:enemy.key,toKey:destination,forced:true,ability:'Keep Back'},
   {...options,onHoldLineDeparture:pending=>{departure=pending;},forcedMove:{byHero:true,attackerId:hero}});
  if(!moved&&!departure)return {error:'Keep Back could not move this Enemy.'};
  state.used[hero]={id:offer.id,enemyId:offer.target,tileKey:destination};
  delete state.offers[hero];
  return {moved,holdLinePending:!!departure,from:offer.from,tileKey:destination,target:offer.target};
 }
 function preserve(before,next){
  const state=stored(before);
  if(state&&state.scope===scope(next))next[field]=JSON.parse(JSON.stringify(state));
  else if(next)delete next[field];
 }
 const api={field,op,phaseAbility,phaseReceipt,weapon,matronEntry,regularRaiderEntry,enter,record,pending,decide,preserve};
 if(node)module.exports=api;else root.ascFightingSpear1061=api;
})(globalThis);
