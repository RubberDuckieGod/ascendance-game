// H009-L16: a once-per-Quest chain of connected entries and destination Basic Attacks.
(function(root,factory){
 const dep=(file,key)=>()=>typeof module==='object'&&module.exports?require(file):root[key];
 const api=factory(dep('./enemy-world-v1074.js','ascEnemyWorld1074'),dep('./status-rules-33627.js','ascStatusRules33627'),
  dep('./healing-summons-rules-33627.js','ascHealingSummonsRules33627'),dep('./enemy-hero-attack-v1074.js','ascEnemyHeroAttack1074'),
  dep('./equipment-instances-1061.js','ascEquipmentInstances1061'),dep('./maul-of-the-mountain-1061.js','ascMaulOfTheMountain1061'));
 if(typeof module==='object'&&module.exports)module.exports=api;else root.ascKaelBeyondMotion1061=api;
})(globalThis,(world,status,healing,attacks,instances,maul)=>{
 'use strict';
 const hero='Kael',field='kaelBeyondMotion1061',ability='Beyond Motion';
 const scope=g=>JSON.stringify([g?.campaign?.instanceId32537??null,g?.campaign?.currentQuest||g?.scenario||null,
  g?.questTransitionAuthority33626?.epoch??g?.campaign?.questAttempt??g?.campaign?.attempt??0]);
 const receipt=g=>g?.[field]?.scope===scope(g)?g[field]:null;
 const body=g=>status().body(g,hero);
 const position=g=>world().key(status().position(g,hero));
 const idOf=row=>String(row.en.roomEnemyId3301||row.uid);
 function pending(g,h=hero){
  const state=h===hero&&receipt(g);
  return state&&g.phase==='Hero Phase'&&!g.campaign?.downtime&&!g.passedHeroes32521?.[h]&&
   state.round===g.round&&!state.finished&&Number(body(g)?.hp)>0&&!status().actionError(body(g))?state:null;
 }
 function used(g){
  const legacy=g?.campaign?.levelRuntime3360;
  return !!receipt(g)||legacy?.quest===g?.campaign?.currentQuest&&legacy?.hero?.[hero]?.used?.[16]===true;
 }
 function weapon(g){
  const equipped=g.equipped?.[hero]?.Weapon;
  const id=!status().has(body(g),'Disarmed')&&attacks().equipment[equipped]?.weapon?equipped:null;
  const item=id&&instances().equippedAt(g,hero,'Weapon');
  return {id,instanceId:item?.id===id?item.instanceId:null};
 }
 function availableTargets(g,state){
  if(!state?.entry||position(g)!==state.entry||world().wargHunterAttackBlocked(g,hero)||attacks().crossbowUnloaded(g,hero))return [];
  return world().all(g).filter(row=>row.key===state.entry&&!status().isConcealed(row.en)&&
   !state.attacks.some(hit=>hit.enemyId===idOf(row)||hit.targetId===idOf(row)));
 }
 function options(g,h,{turnHero,passed,pendingEffect}={}){
  const state=pending(g,h),b=body(g);
  if(h!==hero||!g?.partyHeroes?.includes(hero)||Number(g.xp?.[hero]||0)<13500)
   return {error:'Beyond Motion requires Level 16 Kael.'};
  if(g.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded||Number(b?.hp)<=0||passed||
    (turnHero??g.activeHero)!==hero||g.passedHeroes32521?.[hero]||status().actionError(b))
   return {error:'Beyond Motion requires Kael’s current Hero turn.'};
  if(maul().pending(g,hero).length)return {error:'Resolve the Earthbreaker choice before continuing Beyond Motion.'};
  if(pendingEffect||healing().hasPending(g,hero))return {error:'Resolve the current effect before continuing Beyond Motion.'};
  if(used(g)&&!state)return {error:'Beyond Motion has already been used this Quest.'};
  const moves=!state?.entry&&(state?.moves.length??0)<5?healing().abilityMoves(g,h).filter(row=>
   row.t.revealed!==false&&!row.t.unrevealed&&!row.t.faceDown):[];
  return {continuing:!!state,entry:state?.entry??null,steps:state?.moves.length??0,weapon:weapon(g),
   moves:moves.map(row=>({key:row.key,name:row.t.name,cost:row.cost,terrain:row.t.id})),
   targets:availableTargets(g,state).map(row=>({id:idOf(row),name:row.en.name,hp:row.en.hp}))};
 }
 function move(g,state,request,plan,context){
  if(state?.entry||!plan.moves.some(row=>row.key===request.tileKey))
   return {error:'Choose a revealed connected Location and resolve the current Basic Attack first.'};
  const result=healing().advanceAbilityMove(g,hero,request.tileKey,request,context,ability);
  if(result.error)return result;
  const progress=state||{scope:scope(g),round:g.round,finished:false,entry:null,moves:[],attacks:[]};
  progress.moves.push(request.tileKey);
  progress.entry=world().wargHunterAttackBlocked(g,hero)?null:request.tileKey;
  if(!progress.entry&&progress.moves.length===5)progress.finished=true;
  g[field]=progress;
  const campaign=g.campaign??={};
  const quest=campaign.currentQuest||'NONE';
  if(campaign.levelRuntime3360?.quest!==quest)campaign.levelRuntime3360={quest,hero:{}};
  const heroes=campaign.levelRuntime3360.hero??={};
  const level=heroes[hero]??={used:{},round:{},buff:{},turnStart:null};
  const buff=level.buff??={};
  buff.flowingStorm=Math.min(3,Number(buff.flowingStorm||0)+1);
  if(result.entryReceipt){result.entryReceipt.firstVisit1063=true;g.healingEntries33627[hero].firstVisit1063=true}
  return {...result,beyondPending:!progress.finished};
 }
 function settleEnemy(g,target,hpBefore,out,context){
  const W=world(),enemyId=idOf(target),hpAfter=Number(target.en.hp);
  if(out.defeated){
   if(context.credit)context.credit(target.en);
   else if(!target.en._killOwner32521&&!target.en.noXp1074&&!target.en.noLoot1074){
    target.en._killOwner32521=target.en._heroKillCredited32519=hero;
    const kills=g.heroKills3259??={};kills[hero]=Number(kills[hero]||0)+1;
   }
   const remaining=W.find(g,target.en);
   if(remaining)remaining.t.enemies=remaining.t.enemies.filter(en=>en!==target.en);
  }
  return {enemyId,hpBefore,hpAfter,tileBefore:target.key,tileAfter:W.find(g,target.en)?.key||target.key,removed:out.defeated};
 }
 function strike(g,state,request,plan,context){
  if(!state?.entry||!plan.targets.some(row=>row.id===request.targetId))
   return {error:'Choose a visible Enemy in the entered Location that Beyond Motion has not already attacked.'};
  if(request.weapon?.id!==plan.weapon.id||request.weapon?.instanceId!==plan.weapon.instanceId)
   return {error:'Kael’s Weapon changed. Choose the Basic Attack again.'};
  const W=world(),S=status(),A=attacks(),b=body(g),currentWeapon=plan.weapon;
  const targets=availableTargets(g,state),chosen=targets.find(row=>idOf(row)===request.targetId);
  const ranged=!!currentWeapon.id&&/ranged|long range/i.test(A.equipment[currentWeapon.id]?.range||'');
  const hit={attackerId:hero,attackerKind:'hero',isAttack:true,weaponAttack:!!currentWeapon.id,
   ranged,melee:!ranged,equipmentCard1061:'BASIC',eventId:String(context.commandId||'Beyond-Motion-'+state.round+'-'+state.moves.length)};
  const redirect=W.A.redirectTarget(W.context(g,chosen.en,{attack:hit,preview:true}),hit).redirectUid;
  const target=redirect?targets.find(row=>row.uid===redirect||idOf(row)===redirect):chosen;
  if(!target)return {error:'The Basic Attack must resolve against a new visible Enemy in Kael’s Location.'};
  const etching=currentWeapon.id&&A.etchedWeaponAttack(g,hero,{tileKey:target.key,basic:true});
  if(etching)hit.etchedWeapon1061=etching;
  const bolt=A.explosiveBoltPlan(g,hero,{tileKey:target.key,enemy:target.en});
  if(currentWeapon.id==='EQ057'&&!bolt)return {error:'The Explosive Crossbow requires a legal shot.'};
  const exposed=S.has(target.en,'Exposed'),marked=S.has(target.en,'Marked')&&Number(target.en.markedUntilRound||0)>=g.round;
  const value=A.resolve(g,hero,{key:target.key},{primaryWeaponOnly:true,enemy:target.en}).attackValue;
  const ignore=Number(!(b.conditions||[]).some(S.isHarmful));
  const armor=W.encounterPiercingArmor(g,target.en,hit,Math.max(0,Number(target.en.armor||0)+Number(S.has(target.en,'Guarded'))+W.enemyArmor(g,target.en,hit)-ignore),ignore);
  const hpBefore=Number(target.en.hp);
  const withoutBonus=value-armor-W.enemyAttackPenalty(g,target.en,hit)+Number(exposed)+Number(exposed&&!!g.shadowSignal)+Number(marked);
  S.breakConcealment(b);
  const out=W.damageEnemyFromAttack(g,target.en,withoutBonus,1,hit,{...context,maulAttack:currentWeapon.id===maul().id});
  if(exposed){S.remove(target.en,'Exposed');delete target.en.exposedExpiresRound}
  const primary=settleEnemy(g,target,hpBefore,out,context),enemyDamage=[primary];
  if(bolt){
   const splash=A.resolveExplosiveBolt(g,hero,bolt,target.en,(enemy,amount,source)=>{
    const row=W.find(g,enemy),before=Number(enemy.hp);
    const dealt=W.damageEnemy(g,enemy,amount,source,context);
    context.log?.(`Explosive Bolt: ${enemy.name} suffers ${dealt.damage} Fire damage.`);
    return settleEnemy(g,row,before,dealt,context);
   });
   enemyDamage.push(...splash);
  }
  state.attacks.push({targetId:request.targetId,enemyId:primary.enemyId,tileKey:target.key,weaponId:currentWeapon.id,
   weaponInstanceId:currentWeapon.instanceId,hpBefore,hpAfter:primary.hpAfter,damage:out.damage,...(etching?{etched:true}:{})});
  state.entry=null;
  if(state.moves.length===5)state.finished=true;
  context.log?.(ability+': Kael’s Basic Attack deals '+out.damage+' damage to '+target.en.name+'.');
  return {beyondPending:!state.finished,enemyChanged1074:true,enemyDamage};
 }
 function resolve(g,h,request={},context={}){
  const plan=options(g,h,context);
  if(plan.error)return plan;
  const state=pending(g,h);
  if(request.choice==='move')return move(g,state,request,plan,context);
  if(request.choice==='strike'){
   if(world().wargHunterAttackBlocked(g,h))return {error:world().wargHunterSlowReload};
   return strike(g,state,request,plan,context);
  }
  if(!state||request.choice!=='finish'&&!(request.choice==='skip'&&state.entry))
   return {error:'There is no current Beyond Motion decision.'};
  state.entry=null;
  if(request.choice==='finish'||state.moves.length===5)state.finished=true;
  return {beyondPending:!state.finished};
 }
 function preserve(before,after,{freshAttempt=false}={}){
  const state=receipt(before);
  if(!freshAttempt&&state?.scope===scope(after))after[field]=structuredClone(state);
  else delete after[field];
 }
 return Object.freeze({field,receipt,pending,used,options,resolve,preserve});
});
