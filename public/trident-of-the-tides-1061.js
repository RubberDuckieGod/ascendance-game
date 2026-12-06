/* EQ034 Tidal Pull is optional after the wielder deals damage. */
(function(root){
 'use strict';
 const node=typeof module==='object'&&module.exports;
 const world=()=>node?require('./enemy-world-v1074.js'):root.ascEnemyWorld1074;
 const id='EQ034',field='tidalPull1061',op='TIDAL_PULL_1061',decline='decline',phaseProofField='tidalPullPhaseProof1061';
 const scope=g=>JSON.stringify([world().scope(g),g?.round,g?.phase]);
 const stored=g=>g?.[field]?.scope===scope(g)?g[field]:null;
 function weapon(g,hero){
  if(!world().S.wearWeapon(g,hero,id))return null;
  const copy=g.equippedInstances1061?.[hero]?.Weapon;
  return copy?.id===id&&typeof copy.instanceId==='string'?copy.instanceId:id;
 }
 function turn(g,enemyTurn,pausedHero){
  const W=world();
  if(!g||g.campaign?.downtime||g.campaign?.campaignEnded)return null;
  if(['Enemy Phase','World Phase'].includes(g.phase))
   return typeof enemyTurn==='string'&&enemyTurn.startsWith(W.phaseToken(g)+':')?enemyTurn:null;
  const active=g.roomAuthority3300?(g.roomAuthority3300.turnHero||pausedHero):g.activeHero;
  if(g.phase!=='Hero Phase'||!W.party(g).includes(active)||g.passedHeroes32521?.[active])return null;
  return W.S.activationToken(g,active);
 }
 function destinations(g,hero,target){
  const W=world(),enemy=W.find(g,target,false);
  if(!enemy||W.S.has(enemy.en,'Immovable'))return [];
  const context=W.context(g,enemy.en,{forcedMove:{byHero:true,attackerId:hero},preview:true});
  if(!W.A.forcedMoveAllowed(context).allowed)return [];
  const from=W.key(W.pos(g,hero)),distance=W.B.distance(context,from,enemy.key);
  if(!Number.isFinite(distance))return [];
  return W.edges(g,enemy.key).flatMap(({key})=>{
   if(!W.openRevealedConnection(g,enemy.key,key))return [];
   const after=W.B.distance(context,from,key);
   if(!Number.isFinite(after)||after===distance)return [];
   return [{tileKey:key,name:g.tiles[key].name||key,direction:after>distance?'Push':'Pull'}];
  });
 }
 function record(g,hero,enemy,{eventId,hpBefore,enemyTurn}={}){
  const W=world(),activeTurn=turn(g,enemyTurn),copy=weapon(g,hero),target=W.find(g,enemy,false);
  if(!activeTurn||!copy||!W.party(g).includes(hero)||!(W.body(g,hero)?.hp>0)||!(hpBefore>target?.en.hp)||
     typeof eventId!=='string'||!eventId||stored(g)?.used?.[hero]===activeTurn)return null;
  const moves=destinations(g,hero,target.en);
  if(!moves.length)return null;
  if(!stored(g))g[field]={scope:scope(g),used:{},offers:[]};
  if(g[field].offers.some(row=>row.id===eventId))return null;
  const offer={id:eventId,hero,weapon:copy,turn:activeTurn,target:target.uid,from:target.key,moves,
   ...(enemyTurn?{enemyTurn}:{turnHero:g.roomAuthority3300?g.roomAuthority3300.turnHero:g.activeHero})};
  g[field].offers.push(offer);
  return offer;
 }
 function pending(g,hero,enemyTurn){
  const state=stored(g);
  return state?.offers.filter(offer=>(hero===undefined||hero===offer.hero)&&offer.turn===turn(g,enemyTurn,offer.turnHero)&&
   state.used[offer.hero]!==offer.turn)||[];
 }
 function decide(g,hero,{offerId,destination}={},options={}){
  const W=world(),offer=pending(g,hero,options.enemyTurn).find(row=>row.id===offerId);
  if(!offer)return {error:'That Tidal Pull choice has expired.'};
  const state=stored(g);
  if(destination===decline){state.offers=state.offers.filter(row=>row!==offer);return {declined:true};}
  const enemy=W.find(g,offer.target,false),route=offer.moves.find(move=>move.tileKey===destination);
  if(!(W.body(g,hero)?.hp>0)||offer.weapon!==weapon(g,hero)||enemy?.key!==offer.from||!route||
     !destinations(g,hero,enemy.en).some(move=>move.tileKey===destination&&move.direction===route.direction))
   return {error:'Choose a legal Tidal Pull destination.'};
  const moved=W.moveUnit(g,{type:'moveEnemy',targetUid:enemy.uid,fromKey:enemy.key,toKey:destination,forced:true,ability:'Tidal Pull'},
   {...options,forcedMove:{byHero:true,attackerId:hero}});
  if(!moved)return {error:'Tidal Pull could not move this Enemy.'};
  state.used[hero]=offer.turn;
  state.offers=state.offers.filter(row=>row.hero!==hero||row.turn!==offer.turn);
  return {moved:true,from:offer.from,tileKey:destination,target:offer.target,direction:route.direction};
 }
 function preserve(before,next){
  const current=stored(before);
  if(current&&current.scope===scope(next))next[field]=JSON.parse(JSON.stringify(current));
  else if(next)delete next[field];
 }
 const api={id,field,op,decline,phaseProofField,weapon,turn,destinations,record,pending,decide,preserve};
 if(node)module.exports=api;else root.ascTridentOfTheTides1061=api;
})(globalThis);
