/* EQ067 — typed Spell Echo choices. */
(function(root){
 'use strict';
 const node=typeof module==='object'&&module.exports;
 const W=()=>node?require('./enemy-world-v1074.js'):root.ascEnemyWorld1074;
 const S=()=>node?require('./status-rules-33627.js'):root.ascStatusRules33627;
 const M=()=>node?require('./mechanics-rules-33621.js'):root.ascMechanicsRules33621;
 const field='archmageSpellEcho1061',declineOp='ARCHMAGE_SPELL_ECHO_DECLINE_1061';
 const mordrenSources=new Set(['H014-004','H014-007','H014-008']);
 const intellect='H004-012',missile='H004-002';
 const arcane=c=>c?.speed==='Action'&&typeof c.uid==='string'&&c.uid&&/\bArcane\b/i.test(c.traits||'');
 const eligible=(hero,card)=>arcane(card)&&card.id===(hero==='Vaelis'?missile:'H014-003')&&Number(card.cost)===1&&
  (hero!=='Vaelis'||!card._free3360&&!/^RUNICECHO-/.test(card.uid));
 const from=(g,hero)=>W().key(S().position(g,hero));
 function scope(g){
  const token=g?.activeEncounter320?.token;
  return typeof token==='string'&&token?JSON.stringify([W().scope(g),token]):null;
 }
 function current(g){
  const key=scope(g),state=g?.[field];
  return key&&state?.scope===key?state:null;
 }
 function available(g,hero){
  const owner=g?.roomAuthority3300?.turnHero??g?.activeHero,body=S().body(g,hero);
  return (hero==='Mordren'||hero==='Vaelis')&&owner===hero&&body?.hp>0&&!S().actionError(body)&&
   g.phase==='Hero Phase'&&!g.campaign?.downtime&&!g.campaign?.campaignEnded&&
   body.archmageStaffEchoEncounter32612!==g.activeEncounter320?.token&&
   S().wearWeapon(g,hero,'EQ067');
 }
 function offer(g,hero){
  const state=current(g),pending=state?.offer;
  return !state?.used&&pending&&pending.round===g.round&&pending.from===from(g,hero)&&
   (pending.hero??'Mordren')===hero&&available(g,hero)&&
   (hero!=='Vaelis'||pending.activation===g.roomAuthority3300?.startSeqByHero?.[hero]&&
    W().all(g).some(({en})=>en.encounterToken===g.activeEncounter320?.token))?pending:null;
 }
 function cards(g,hero){
  const targets=hero==='Vaelis'?W().all(g).some(({en})=>W().arcaneMissileTarget(g,from(g,hero),en)):
   M().mordrenSpellTargets1061(g,'H014-003').length;
  return targets?(S().body(g,hero)?.hand||[]).filter(card=>eligible(hero,card)):[];
 }
 function vaelisIntellect(g,card){
  const hero='Vaelis',token=g?.activeEncounter320?.token;
  if(!token||!available(g,hero)||card?.id!==intellect||!arcane(card)||card._free3360||
     current(g)?.offer||!W().all(g).some(({en})=>en.encounterToken===token))return false;
  // Keep the existing route when this play could offer an unresolved physical card type.
  const hand=S().body(g,hero).hand||[];
  return !hand.some(held=>held.uid!==card.uid&&arcane(held)&&Number(held.cost)<=1&&!eligible(hero,held))&&
   cards(g,hero).length>0;
 }
 function arm(g,hero,source,id){
  const key=scope(g);
  if(!key||current(g)?.used||!available(g,hero)||!arcane(source)||
     !(hero==='Vaelis'?vaelisIntellect(g,source):mordrenSources.has(source.id))||
     typeof id!=='string'||!id||!cards(g,hero).length)return false;
  g[field]={scope:key,offer:{id,sourceUid:source.uid,round:g.round,from:from(g,hero),
   ...(hero==='Vaelis'?{hero,sourceId:source.id,activation:g.roomAuthority3300?.startSeqByHero?.[hero]}:{})}};
  return true;
 }
 function choice(g,hero,id,card){
  const pending=offer(g,hero);
  return typeof id==='string'&&pending?.id===id&&eligible(hero,card)&&card.uid!==pending.sourceUid&&
   (hero!=='Vaelis'||pending.sourceId!==card.id)&&
   cards(g,hero).some(held=>held.uid===card.uid)?pending:null;
 }
 function spend(g,pending,card,{settledLocal=false}={}){
  const state=current(g)||(settledLocal&&pending?.hero==='Vaelis'&&!scope(g)?g?.[field]:null);
  if(!pending||state?.offer?.id!==pending.id||state.used||!eligible(pending.hero??'Mordren',card)||card.uid===pending.sourceUid)return false;
  g[field]={scope:state.scope,used:{sourceUid:pending.sourceUid,cardUid:card.uid}};
  return true;
 }
 function decline(g,hero,id){
  const pending=offer(g,hero);
  if(!pending||pending.id!==id)return {error:'That Spell Echo offer is unavailable.'};
  delete g[field];
  return {declined:true};
 }
 function preserve(before,after,freshAttempt){
  const previous=current(before);
  if(freshAttempt||!previous||previous.scope!==scope(after))delete after[field];
  else if(previous.used||previous.offer?.round===after.round&&after.phase==='Hero Phase')after[field]=structuredClone(previous);
  else delete after[field];
 }
 const api={field,declineOp,offer,cards,arm,choice,spend,decline,preserve,vaelisIntellect};
 if(node)module.exports=api;else root.ascArchmageSpellEcho1061=api;
})(globalThis);
