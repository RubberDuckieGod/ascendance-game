/* EQ072 — one movement opportunity attached to a resolved, printed Spell. */
(function(root){
 'use strict';
 const node=typeof module==='object'&&module.exports;
 const W=()=>node?require('./enemy-world-v1074.js'):root.ascEnemyWorld1074;
 const S=()=>node?require('./status-rules-33627.js'):root.ascStatusRules33627;
 const H=()=>node?require('./healing-summons-rules-33627.js'):root.ascHealingSummonsRules33627;
 const Q=()=>node?require('./quick-strike-rules-1061.js'):root.ascQuickStrike1061;
 const E=()=>node?require('./party-resource-extras-v1058.js'):root.ascPartyResourceExtras1058;
 const firstVisit=()=>node?require('./first-visit-rules-v1061.js'):root.ascFirstVisit1061;
 const instances=()=>node?require('./equipment-instances-1061.js'):root.ascEquipmentInstances1061;
 const spellCosts=Object.freeze({
  'H003-004':1,'H003-005':2,'H003-006':2,
  'H004-001':1,'H004-002':1,'H004-003':2,'H004-004':2,'H004-005':2,'H004-006':2,'H004-012':1,'H004-013':1,'H004-014':2,'H004-015':1,'H004-016':2,'H004-017':2,'H004-018':1,'H004-020':3,'H004-021':3,
  'H011-001':1,'H011-002':2,'H011-003':2,'H011-004':2,'H011-005':3,'H011-006':3,'H011-007':2,'H011-008':2,'H011-009':2,'H011-010':2,'H011-011':1,'H011-012':1,'H011-013':1,'H011-015':1,'H011-016':1,'H011-017':3,'H011-019':1,'H011-020':3,
  'H013-001':1,'H013-002':1,'H013-003':2,'H013-004':2,'H013-005':2,'H013-006':2,'H013-007':2,'H013-008':2,'H013-009':1,'H013-010':1,'H013-011':1,'H013-012':1,'H013-013':1,'H013-016':1,'H013-018':1,
  'H014-001':1,'H014-002':1,'H014-003':1,'H014-004':2,'H014-007':2,'H014-008':2,'H014-017':1,
 });
 const cardActors={H003:'Elara',H004:'Vaelis',H011:'Malachar',H013:'Veyra',H014:'Mordren'};
 const reactionSpells=Object.freeze({
  'H004-007':1,'H004-008':1,'H004-009':1,'H004-010':1,'H004-011':2,
  'H011-014':1,'H011-018':1,'H013-014':1,'H013-015':1,'H013-017':1,
 });
 const ownsReactionSpell=(h,c)=>cardActors[c?.id?.slice(0,4)]===h&&Number.isInteger(reactionSpells[c?.id])&&
  c.speed==='Reaction'&&Number(c.cost)===reactionSpells[c.id];
 const ownsCard=(h,c)=>cardActors[c?.id?.slice(0,4)]===h&&Number.isInteger(spellCosts[c?.id])&&c.speed==='Action';
 const cardKey=/^[a-zA-Z0-9:_-]{1,140}$/;
 const source=(g,h)=>instances()?.equippedAt(g,h,'Weapon')?.instanceId??'EQ072';
 const owner=(g,h)=>g?.roomAuthority3300?g.roomAuthority3300.turnHero===h:g?.activeHero===h;
 function available(g,h){
  const unit=S().body(g,h);
  return g?.phase==='Hero Phase'&&!g.campaign?.downtime&&!g.campaign?.campaignEnded&&
   owner(g,h)&&g.partyHeroes?.includes(h)&&Number(unit?.hp)>0&&
   !g.passedHeroes32521?.[h]&&S().wearWeapon(g,h,'EQ072');
 }
 function ledger(g){
  const state=W().state(g);
  return state.wandShadows1061??={offers:{},castIds:[]};
 }
 function offer(g,h){
  const state=g?.enemyRules1074,found=state?.scope===W().scope(g)&&state.wandShadows1061?.offers?.[h];
  return found&&found.round===g.round&&found.from===W().key(S().position(g,h))&&available(g,h)&&
   found.weapon===source(g,h)?found:null;
 }
 function destinations(g,h,from){
  const here=g.tiles?.[from],unit=S().body(g,h);
  if(!here||(here.enemies||[]).some(e=>Number(e.hp)>0)||S().movementError(unit)||
     H().moveError(g,h)||E()?.moveBlocked(g,h)||firstVisit()?.blocking(g,h))return [];
  const [x,y]=from.split(',').map(Number);
  return Object.entries({N:[0,-1,'S'],E:[1,0,'W'],S:[0,1,'N'],W:[-1,0,'E']}).flatMap(([direction,[dx,dy,opposite]])=>{
   const tileKey=W().key({x:x+dx,y:y+dy}),tile=g.tiles?.[tileKey],edge=here.edges?.[direction],back=tile?.edges?.[opposite];
   if(!tile||tile.revealed===false||tile.unrevealed||tile.faceDown||tile.sealed||tile.gateLocked||
      !edge||!back||[edge,back].some(side=>side.open===false||side.blocked||side.fractured)||
      [`${from}>${tileKey}`,`${tileKey}>${from}`,`${from}|${tileKey}`,`${tileKey}|${from}`]
       .some(pair=>g.blockedConnections?.[pair]||g.campaign?.blockedConnections?.[pair]))return [];
   const move=W().moveCost(g,h,tileKey,{free:true,arrowsMove:false});
   return move.allowed&&move.cost===0?[{tileKey,name:tile.name||tileKey}]:[];
  });
 }
 function moves(g,h){
  const active=offer(g,h);
  return active&&!H().hasPending(g,h)&&!E()?.pending(g)?destinations(g,h,active.from):[];
 }
 function validTransition(g,h,claim,oldZones,nextZones,paid){
  if(!available(g,h)||!claim||!cardKey.test(String(claim.cardUid||''))||!Array.isArray(oldZones?.hand)||
     !Array.isArray(nextZones?.hand)||!Array.isArray(nextZones?.discard))return false;
  const card=oldZones.hand.find(c=>c.uid===claim.cardUid&&c.id===claim.cardId);
  if(!ownsCard(h,card)||nextZones.hand.some(c=>c.uid===card.uid)||oldZones.discard?.some(c=>c.uid===card.uid)||
     !nextZones.discard.some(c=>c.uid===card.uid&&c.id===card.id))return false;
  return Number.isSafeInteger(claim.cost)&&claim.cost>=1&&claim.cost<=spellCosts[card.id]&&paid===claim.cost;
 }
 function arm(g,h,claim,castId){
  if(!available(g,h)||!ownsCard(h,{id:claim.cardId,speed:'Action'})||!cardKey.test(String(claim.cardUid||''))||
     typeof castId!=='string'||!castId)return null;
  const data=ledger(g),from=W().key(S().position(g,h));
  if(data.castIds.includes(castId))return null;
  data.castIds=[...data.castIds.slice(-99),castId];
  if(!from||!destinations(g,h,from).length)return null;
  return data.offers[h]={id:castId,hero:h,from,round:g.round,weapon:source(g,h),cardUid:claim.cardUid,cardId:claim.cardId};
 }
 function forfeit(g,h){
  const offers=g?.enemyRules1074?.wandShadows1061?.offers;
  if(offers)delete offers[h];
 }
 function decide(g,h,{offerId,tileKey,choices={}}={},context={}){
  const active=offer(g,h);
  if(!active||active.id!==offerId)return {error:'This Shadow Step is unavailable.'};
  if(tileKey===null){forfeit(g,h);return {declined:true,cost:0};}
  const move=moves(g,h).find(candidate=>candidate.tileKey===tileKey);
  if(!move)return {error:'Choose an eligible connected Location for Shadow Step.'};
  return perform(g,h,active.from,move,choices,context);
 }
 function reactionOptions(g,h,from=W().key(S().position(g,h))){
  if(!g.partyHeroes?.includes(h)||Number(S().body(g,h)?.hp)<=0||!S().wearWeapon(g,h,'EQ072'))return [];
  return destinations(g,h,from).flatMap(move=>{
   const printed=Q().entryOptions(g,h,move.tileKey);
   const fog=printed.fog?['Hidden','Armor']:[null],growth=printed.wildGrowth?[false,true]:[false];
   return fog.flatMap(fogChoice=>growth.map(wildGrowth=>{
    const choices={fog:fogChoice,wildGrowth};
    const id=[move.tileKey,fogChoice||'',Number(wildGrowth)].join('|');
    const label=move.name+(fogChoice?' · '+fogChoice:'')+(wildGrowth?' · Wild Growth':'');
    return {id,label,tileKey:move.tileKey,choices};
   }));
  });
 }
 function reactionStep(g,h,selection,context={}){
  const legal=reactionOptions(g,h).find(option=>option.id===selection);
  if(!legal)return {error:'That Shadow Step connection is no longer available.'};
  const from=W().key(S().position(g,h)),move=destinations(g,h,from).find(candidate=>candidate.tileKey===legal.tileKey);
  return perform(g,h,from,move,legal.choices,context);
 }
 function perform(g,h,fromKey,move,choices,context){
  const tileKey=move.tileKey,printed=Q().entryOptions(g,h,tileKey);
  if(printed.fog&&!['Hidden','Armor'].includes(choices.fog))return {error:'Choose a Foggy Meadow entry benefit.'};
  const entryChoices={[h]:{fog:printed.fog?choices.fog:undefined,wildGrowth:printed.wildGrowth&&choices.wildGrowth===true}};
  const [x,y]=tileKey.split(',').map(Number);
  forfeit(g,h);
  Object.assign(S().position(g,h),{x,y});
  W().heroMoved(g,h,fromKey,{...context,noMovementReactions:true});
  H().entryPassives(g,[h],tileKey,{entryChoices},{...context,actor:h},h);
  const entryReceipt=H().makeEntryReceipt(g,h,tileKey,context);
  context.log?.(`Wand of Shadows — Shadow Step: ${h} enters ${move.name} without reactions.`);
  return {cost:0,entryReceipt,enemyChanged1074:true,enemyEntries1074:[{hero:h,fromKey,toKey:tileKey}]};
 }
 const api={available,ownsCard,ownsReactionSpell,cardKey,validTransition,arm,offer,moves,forfeit,decide,reactionOptions,reactionStep};
 if(node)module.exports=api;else root.ascWandShadows1061=api;
})(globalThis);
