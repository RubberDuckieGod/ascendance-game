// H002-L15: answer an authenticated defeat with up to two moves and one Basic Attack.
(function(root,factory){
 const dep=(file,key)=>()=>typeof module==='object'&&module.exports?require(file):root[key];
 const api=factory(dep('./enemy-world-v1074.js','ascEnemyWorld1074'),
  dep('./healing-summons-rules-33627.js','ascHealingSummonsRules33627'),
  dep('./aldric-legendary-bastion-1061.js','ascAldricLegendaryBastion1061'),
  dep('./enemy-hero-attack-v1074.js','ascEnemyHeroAttack1074'));
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.ascLyraNoWitnesses1061=api;
})(globalThis,(world,healing,basic,attacks)=>{
 'use strict';
 const hero='Lyra',name='No Witnesses',field='lyraNoWitnesses1061',op='LYRA_NO_WITNESSES_1061';
 const receipt=g=>g?.[field]?.scope===world().scope(g)?g[field]:null;
 const used=g=>receipt(g)?.used===true||(g?.campaign?.levelRuntime3360?.quest===g?.campaign?.currentQuest&&
  g?.campaign?.levelRuntime3360?.hero?.[hero]?.used?.noWitnesses===true);
 function eligible(g,h,{turnHero=g?.roomAuthority3300?.turnHero??g?.activeHero}={}){
  const S=world().S,unit=S.body(g,h);
  return h===hero&&turnHero===hero&&g.partyHeroes?.includes(hero)&&Number(g.xp?.[hero])>=11900&&
   g.phase==='Hero Phase'&&!g.campaign?.downtime&&!g.campaign?.campaignEnded&&
   !g.passedHeroes32521?.[hero]&&Number(unit?.hp)>0&&!S.actionError(unit);
 }
 function pending(g,h=hero){
  const state=h===hero&&receipt(g);
  return state?.open&&state.round===g.round&&eligible(g,h)?state:null;
 }
 function offer(g,h,defeat,context={}){
  if(!eligible(g,h,context)||used(g)||pending(g,h)||!defeat?.enemyId||!defeat?.eventId)return null;
  return g[field]={scope:world().scope(g),round:g.round,open:true,used:false,moves:[],
   enemyId:defeat.enemyId,eventId:defeat.eventId};
 }
 function options(g,h,context={}){
  const state=pending(g,h);
  if(!state||!eligible(g,h,context))return {error:'Use the current No Witnesses choice during Lyra’s turn.'};
  if(context.pendingEffect||healing().hasPending(g,h))return {error:'Resolve the current effect before continuing No Witnesses.'};
  const W=world(),A=attacks();
  const moves=state.moves.length<2?healing().abilityMoves(g,h).filter(row=>
   row.t.revealed!==false&&!row.t.unrevealed&&!row.t.faceDown):[];
  const canAttack=!A.arcaneBallistaExhausted(g,h)&&!A.crossbowUnloaded(g,h);
  const targets=canAttack?W.all(g).filter(row=>row.en.roomEnemyId3301&&basic().basicAttackPlan(g,h,row.en.roomEnemyId3301)):[];
  return {moving:state.moves.length,canDecline:!state.used,
   moves:moves.map(row=>({key:row.key,name:row.t.name,cost:row.cost,terrain:row.t.id})),
   targets:targets.map(row=>({id:row.en.roomEnemyId3301,name:row.en.name,location:row.t.name,hp:row.en.hp}))};
 }
 function resolve(g,h,request={},context={}){
  const plan=options(g,h,context);
  if(plan.error)return plan;
  const state=pending(g,h);
  if(request.eventId!==state.eventId)return {error:'Use the current No Witnesses defeat.'};
  if(request.choice==='decline'&&plan.canDecline){
   state.open=false;
   return {cost:0,noWitnessesPending:false};
  }
  if(request.choice==='move'){
   if(!plan.moves.some(row=>row.key===request.tileKey))return {error:'Choose a legal connected Move of up to two connections.'};
   const result=healing().advanceAbilityMove(g,h,request.tileKey,request,context,name);
   if(result.error)return result;
   state.moves.push(request.tileKey);state.used=true;
   if(result.entryReceipt){
    result.entryReceipt.firstVisit1063=true;
    g.healingEntries33627[h].firstVisit1063=true;
   }
   return {...result,noWitnessesPending:true};
  }
  if(request.choice==='finish'&&state.used&&!plan.targets.length){
   state.open=false;
   return {cost:0,noWitnessesPending:false};
  }
  if(request.choice!=='attack'||!plan.targets.some(row=>row.id===request.targetId))
   return {error:'Choose a current legal Basic Attack target.'};
  const W=world(),ready=basic().basicAttackPlan(g,h,request.targetId);
  if(!ready)return {error:'Choose a current legal Basic Attack target.'};
  state.used=true;state.open=false;
  const attack=basic().settleBasicAttack(g,h,ready,context.commandId,name,context);
  const tile=ready.target.key;
  state.attack={targetId:request.targetId,commandId:context.commandId,...attack};
  return {cost:0,noWitnessesPending:false,enemyChanged1074:true,
   enemyDamage:[{enemyId:attack.enemyId,hpBefore:attack.before,hpAfter:attack.after,
    tileBefore:tile,tileAfter:W.find(g,attack.enemyId)?.key||tile,removed:!!attack.defeated}]};
 }
 function preserve(before,after,{freshAttempt=false}={}){
  const state=!freshAttempt&&receipt(before),scope=world().scope(after);
  if(state?.scope===scope)after[field]=structuredClone(state);
  else delete after[field];
  const prior=before?.campaign?.levelRuntime3360,level=after?.campaign?.levelRuntime3360;
  const previous=!freshAttempt&&world().scope(before)===scope&&prior?.quest===after.campaign?.currentQuest?
   prior?.hero?.[hero]?.used?.noWitnesses:null;
  const outgoing=level?.hero?.[hero];
  if(outgoing?.used){
   if(previous===true)outgoing.used.noWitnesses=true;
   else delete outgoing.used.noWitnesses;
  }
 }
 return Object.freeze({hero,name,field,op,receipt,used,eligible,pending,offer,options,resolve,preserve});
});
