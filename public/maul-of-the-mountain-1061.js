/* Maul of the Mountain — Earthbreaker and Heavy Impact. */
(function(root){
 'use strict';
 const node=typeof module==='object'&&module.exports;
 const statuses=()=>node?require('./status-rules-33627.js'):root.ascStatusRules33627;
 const world=()=>node?require('./enemy-world-v1074.js'):root.ascEnemyWorld1074;
 const id='EQ023',field='maulOfTheMountain1061';
 const decline='decline';
 const phaseReceipts='maulCounterReceipts1061';
 function weapon(g,hero){
  if(!statuses().wearWeapon(g,hero,id))return null;
  const copy=g.equippedInstances1061?.[hero]?.Weapon;
  return copy?.id===id&&typeof copy.instanceId==='string'?copy.instanceId:id;
 }
 function weaponCard(card){
  const traits=String(card?.Traits||card?.traits||'').split(';').map(trait=>trait.trim());
  if(traits.some(trait=>['Spell','Shield','Bow','Monk'].includes(trait)))return false;
  return traits.includes('Martial')||/\bmake (?:a |one |1 )?(?:basic|weapon) attacks?\b/i.test(card?.['Rules Text']||card?.rules||'');
 }
 function scope(g){return JSON.stringify([world().scope(g),Number(g.round),g.phase])}
 function destinations(g,hero,target){
  const W=world(),q=W.find(g,target,false);
  if(!q||statuses().has(q.en,'Immovable'))return [];
  const context=W.context(g,q.en,{forcedMove:{byHero:true},attackerId:hero,preview:true});
  if(!W.A.forcedMoveAllowed(context).allowed)return [];
  return W.edges(g,q.key).filter(edge=>W.openRevealedConnection(g,q.key,edge.key))
   .map(edge=>({tileKey:edge.key,name:g.tiles[edge.key].name||edge.key}));
 }
 function assess(g,hero,target,{weaponId,damage,attackId,rider=false}={}){
  const W=world(),unit=statuses().body(g,hero),targetRef=W.find(g,target,false),copy=weapon(g,hero);
  if(weaponId!==id||rider||!copy||!(damage>0)||typeof attackId!=='string'||!attackId||
     !g.partyHeroes?.includes(hero)||!(unit?.hp>0)||!targetRef||g.campaign?.downtime||g.campaign?.campaignEnded)return null;
  const moves=destinations(g,hero,targetRef.en);
  if(!moves.length)return {bonus:1};
  return {id:JSON.stringify([attackId,targetRef.uid]),hero,scope:scope(g),weapon:copy,
   target:targetRef.uid,from:targetRef.key,moves};
 }
 function record(g,offer){
  if(!offer?.id||scope(g)!==offer.scope)return false;
  if(g[field]?.scope!==offer.scope)g[field]={scope:offer.scope,records:{}};
  const records=g[field].records;
  if(Object.hasOwn(records,offer.id))return false;
  records[offer.id]=offer;
  return true;
 }
 function pending(g,hero){
  const saved=g?.[field];
  if(!saved||saved.scope!==scope(g))return [];
  return Object.values(saved.records||{}).filter(row=>(hero===undefined||row.hero===hero)&&!row.resolved);
 }
 function preserve(before,next){
  const saved=before?.[field];
  if(saved?.scope===scope(next))next[field]=JSON.parse(JSON.stringify(saved));else delete next[field];
 }
 function decide(g,hero,offerId,destination,options={}){
  const offer=pending(g,hero).find(row=>row.id===offerId);
  if(!offer)return {error:'That Earthbreaker choice has expired.'};
  if(destination===decline){offer.resolved=true;return {declined:true};}
  const W=world(),target=W.find(g,offer.target,false);
  if(!(statuses().body(g,hero)?.hp>0)||!target||target.key!==offer.from||offer.weapon!==weapon(g,hero)||!offer.moves.some(row=>row.tileKey===destination)||
     !destinations(g,hero,target.en).some(row=>row.tileKey===destination))return {error:'Choose a legal Earthbreaker destination.'};
  const moved=W.moveUnit(g,{type:'moveEnemy',targetUid:target.uid,fromKey:target.key,toKey:destination,forced:true},
   {...options,forcedMove:{byHero:true}});
  if(!moved)return {error:'This Enemy cannot be pushed there.'};
  offer.resolved=true;
  return {moved:true,target:target.uid,tileKey:destination};
 }
 const api={id,field,decline,phaseReceipts,weapon,weaponCard,destinations,assess,record,pending,preserve,decide};
 if(node)module.exports=api;else root.ascMaulOfTheMountain1061=api;
})(globalThis);
