// H012-L9: the first defeat at half Health grants one optional same-Location Basic Attack.
(function(root,factory){
 const dep=(file,key)=>()=>typeof module==='object'&&module.exports?require(file):root[key];
 const api=factory(dep('./enemy-world-v1074.js','ascEnemyWorld1074'),dep('./status-rules-33627.js','ascStatusRules33627'),
  dep('./garruk-titan-unbound-1061.js','ascGarrukTitan1061'),dep('./enemy-hero-attack-v1074.js','ascEnemyHeroAttack1074'),
  dep('./healing-summons-rules-33627.js','ascHealingSummonsRules33627'),dep('./maul-of-the-mountain-1061.js','ascMaulOfTheMountain1061'));
 if(typeof module==='object'&&module.exports)module.exports=api;else root.ascGarrukRelentlessFury1061=api;
})(globalThis,(world,status,basic,attacks,healing,maul)=>{
 'use strict';
 const hero='Garruk',field='garrukRelentlessFury1061';
 const scope=g=>JSON.stringify([g?.campaign?.instanceId32537??null,g?.campaign?.currentQuest||g?.scenario||null,
  g?.questTransitionAuthority33626?.epoch??g?.campaign?.questAttempt??g?.campaign?.attempt??0,g?.round??0]);
 const receipt=g=>g?.[field]?.scope===scope(g)?g[field]:null;
 const body=g=>status().body(g,hero);
 const tile=g=>world().key(world().pos(g,hero));
 function activeTurn(g,h,turnHero=g?.roomAuthority3300?.turnHero??g?.activeHero){
  return h===hero&&g?.partyHeroes?.includes(hero)&&turnHero===hero&&g.phase==='Hero Phase'&&
   !g.campaign?.downtime&&!g.campaign?.campaignEnded&&!g.passedHeroes32521?.[hero];
 }
 function qualifies(g,h,turnHero){
  if(!activeTurn(g,h,turnHero)||Number(g.xp?.[hero]||0)<4400||receipt(g)||
     g.heroAbilityRuntime3362?.round?.['Garruk::Relentless Fury']===g.round)return false;
  const S=status(),unit=body(g),health=Number(unit?.hp),max=S.maxHp(g,hero);
  return health>0&&health*2<=max;
 }
 function pending(g,h=hero){
  return activeTurn(g,h)&&Number(body(g)?.hp)>0&&!status().actionError(body(g))?receipt(g)?.offer??null:null;
 }
 function noteDefeat(g,h,{eventId,enemyId,hpBefore,hpAfter}={},context={}){
  if(!qualifies(g,h,context.turnHero)||typeof eventId!=='string'||!eventId||typeof enemyId!=='string'||!enemyId||
     !Number.isFinite(hpBefore)||hpBefore<=0||hpAfter!==0)return null;
  const S=status(),unit=body(g),gear=basic().weapon(g),tileKey=tile(g);
  const present=!S.actionError(unit)&&!world().wargHunterAttackBlocked(g,hero)&&!attacks().crossbowUnloaded(g,hero)&&
   gear&&basic().basicTargets(g,enemyId,tileKey).length;
  const offer=present?{id:eventId,enemyId,tileKey,weapon:gear}:null;
  g[field]={scope:scope(g),defeat:{eventId,enemyId},offer};
  return g[field];
 }
 function targets(g){
  const offer=pending(g);
  if(!offer||offer.tileKey!==tile(g)||world().wargHunterAttackBlocked(g,hero)||attacks().crossbowUnloaded(g,hero))return [];
  return basic().basicTargets(g,offer.enemyId,offer.tileKey).map(row=>({id:row.en.roomEnemyId3301||row.uid,name:row.en.name,hp:row.en.hp}));
 }
 function resolve(g,h,request={},context={}){
  const state=receipt(g),offer=pending(g,h);
  if(!activeTurn(g,h,context.turnHero)||context.passed||!offer||request.offerId!==offer.id)
   return {error:'Relentless Fury requires the current offer from Garruk’s actual defeat.'};
  if(maul().pending(g,hero).length)return {error:'Resolve the Earthbreaker choice before using Relentless Fury.'};
  if(request.targetId===null){
   state.offer=null;state.declined=true;return {relentlessPending:false,declined:true};
  }
  if(context.pending||healing().hasPending(g,hero))return {error:'Resolve the current effect before Relentless Fury.'};
  if(world().wargHunterAttackBlocked(g,h))return {error:world().wargHunterSlowReload};
  if(!targets(g).some(row=>row.id===request.targetId))
   return {error:'Choose another visible Enemy in Garruk’s Location for Relentless Fury.'};
  const result=basic().resolveExtraBasic(g,h,offer,request.targetId,context,'Relentless Fury');
  if(result.error)return result;
  state.offer=null;state.attack=result.attack;
  basic().offer(g,h,{eventId:offer.id+':relentless-fury',enemyId:result.attack.enemyId},context);
  return {relentlessPending:false,...result};
 }
 function preserve(before,after,{freshAttempt=false}={}){
  const state=receipt(before);
  if(!freshAttempt&&state?.scope===scope(after))after[field]=structuredClone(state);
  else delete after[field];
 }
 return Object.freeze({field,activeTurn,qualifies,noteDefeat,receipt,pending,targets,resolve,preserve});
});
