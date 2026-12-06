// H015-L15: up to three distinct Basic Attacks, with legal Moves as needed.
(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const dep=(file,name)=>()=>node?require(file):root[name];
 const api=factory(dep('./enemy-world-v1074.js','ascEnemyWorld1074'),dep('./status-rules-33627.js','ascStatusRules33627'),
  dep('./enemy-hero-attack-v1074.js','ascEnemyHeroAttack1074'),dep('./healing-summons-rules-33627.js','ascHealingSummonsRules33627'),
  dep('./equipment-instances-1061.js','ascEquipmentInstances1061'),dep('./maul-of-the-mountain-1061.js','ascMaulOfTheMountain1061'));
 if(node)module.exports=api;else root.ascLucienStorm1061=api;
})(globalThis,(world,status,attacks,healing,instances,maul)=>{
 'use strict';
 const hero='Lucien',field='lucienStorm1061';
 const scope=g=>JSON.stringify([g?.campaign?.instanceId32537??null,g?.campaign?.currentQuest||g?.scenario||null,
  g?.questTransitionAuthority33626?.epoch??g?.campaign?.questAttempt??g?.campaign?.attempt??0]);
 const receipt=g=>g?.[field]?.scope===scope(g)?g[field]:null;
 function pending(g,h=hero){
  const state=h===hero&&receipt(g);
  return state&&state.round===g?.round&&state.finished===false?state:null;
 }
 function used(g){
  const legacy=g?.campaign?.levelRuntime3360;
  return !!receipt(g)||legacy?.quest===g?.campaign?.currentQuest&&legacy?.hero?.[hero]?.used?.[15]===true;
 }
 const idOf=(row)=>String(row.en.roomEnemyId3301||row.uid);
 function currentWeapon(g){
  const id=g.equipped?.[hero]?.Weapon??null,item=instances()?.equippedAt(g,hero,'Weapon');
  if(id&&!attacks().equipment[id]?.weapon||item&&item.id!==id)return null;
  return {id,instanceId:item?.instanceId??null};
 }
 function targets(g,inProgress=receipt(g)){
  if(world().wargHunterAttackBlocked(g,hero)||attacks().crossbowUnloaded(g,hero))return [];
  const W=world(),S=status();
  const from=W.key(S.position(g,hero)),moves=new Map(healing().stormBladesMoves(g,hero).map(move=>[move.key,move]));
  const already=new Set((inProgress?.attacks||[]).flatMap(hit=>[hit.targetId,hit.enemyId]));
  return W.all(g).filter(row=>!already.has(idOf(row))&&!S.isConcealed(row.en)&&
   (row.key===from||moves.has(row.key))&&(!inProgress?.selected||inProgress.selected===idOf(row)));
 }
 function finishIfNoTarget(g,h){
  const stage=pending(g,h);
  if(stage&&!maul().pending(g,h).length&&(world().wargHunterAttackBlocked(g,h)||!stage.selected&&!targets(g,stage).length)){
   stage.finished=true;delete stage.selected;
  }
 }
 function options(g,h,{turnHero,passed,prompts}={}){
  const S=status(),A=attacks(),body=S.body(g,hero),stage=pending(g,h);
  if(h!==hero||!g?.partyHeroes?.includes(hero)||Number(g.xp?.[hero]||0)<11900)
   return {error:'Storm of Blades requires Level 15 Lucien.'};
  if(g.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded||Number(body?.hp)<=0||passed||
    (turnHero===undefined?g.activeHero:turnHero)!==hero||g.passedHeroes32521?.[hero]||S.actionError(body))
   return {error:'Storm of Blades requires Lucien’s current Hero turn.'};
  if(maul().pending(g,hero).length)return {error:'Resolve the Earthbreaker choice before continuing Storm of Blades.'};
  if(prompts||healing().hasPending(g,hero))return {error:'Resolve the current effect before continuing Storm of Blades.'};
  if(used(g)&&!stage)return {error:'Storm of Blades has already been used this Quest.'};
  if(!stage&&world().wargHunterAttackBlocked(g,h))return {error:world().wargHunterSlowReload};
  const exhausted=A.arcaneBallistaExhausted(g,h);
  if(!stage&&exhausted)return {error:A.arcaneBallistaError};
  const weapon=currentWeapon(g);
  if(!weapon)return {error:'Lucien’s Weapon could not be verified.'};
  // An existing sequence can finish or continue after Lucien legally equips another Weapon.
  const available=exhausted?[]:targets(g,stage);
  return {weapon,continuing:!!stage,targets:available.map(row=>({id:idOf(row),tileKey:row.key,location:row.t.name,name:row.en.name,hp:row.en.hp}))};
 }
 function resolve(g,h,request={},context={}){
  const plan=options(g,h,context);
  if(plan.error)return plan;
  const W=world(),S=status(),A=attacks(),H=healing(),log=context.log||(()=>{});
  const existing=pending(g,h);
  if(request.choice==='finish'){
   if(!existing)return {error:'There is no current Storm of Blades to finish.'};
   existing.finished=true;delete existing.selected;
   return {stormPending:false,finished:true};
  }
  if(W.wargHunterAttackBlocked(g,h))return {error:W.wargHunterSlowReload};
  if(A.arcaneBallistaExhausted(g,h))return {error:A.arcaneBallistaError};
  if(request.choice!=='strike'||!plan.targets.some(row=>row.id===request.targetId))
   return {error:'Choose a different legal Enemy in Lucien’s or a connected Location.'};
  if(request.weapon?.id!==plan.weapon.id||request.weapon?.instanceId!==plan.weapon.instanceId)
   return {error:'Lucien’s Weapon changed. Choose the Attack again.'};
  const target=W.find(g,request.targetId,false);
  const from=W.key(S.position(g,hero)),movement={};
  const state=existing||{scope:scope(g),round:g.round,finished:false,attacks:[]};
  if(target.key!==from){
   const moved=H.stormBladesAdvance(g,h,target.key,context);
   if(moved.error)return moved;
   Object.assign(movement,moved);
  }
  g[field]=state;
  if(Number(S.body(g,hero).hp)<=0){state.finished=true;return {stormPending:false,finished:true,...movement}}
  if(H.hasPending(g,hero)){
   state.selected=request.targetId;
   return {stormPending:true,...movement};
  }
  delete state.selected;
  const physical=!!plan.weapon.id&&!S.has(S.body(g,hero),'Disarmed');
  const ballista=physical&&A.arcaneBallistaCopy(g,hero);
  const ranged=!ballista&&physical&&/ranged|long range/i.test(A.equipment[plan.weapon.id]?.range||'');
  const attack={attackerId:h,isAttack:true,weaponAttack:physical,ranged,melee:!ranged,equipmentCard1061:'BASIC',
   weaponId:physical?plan.weapon.id:null,weaponInstanceId:physical?plan.weapon.instanceId:null,
   ...(ballista?{damageType:'Force',arcaneBallista1061:{copy:ballista}}:{}),
   eventId:String(context.commandId||'storm-of-blades-'+state.round+'-'+(state.attacks.length+1))};
  const redirect=W.A.redirectTarget(W.context(g,target.en,{attack,preview:true}),attack);
  const guard=redirect.redirectUid&&W.find(g,redirect.redirectUid,false);
  const actual=guard&&guard.key===target.key&&!S.isConcealed(guard.en)?guard:target;
  if(state.attacks.some(hit=>hit.enemyId===idOf(actual)))return {error:'Storm of Blades already attacked that Enemy.'};
  const exposed=S.has(actual.en,'Exposed'),shadow=exposed&&g.shadowSignal;
  const value=A.resolve(g,h,{key:actual.key},{primaryWeaponOnly:true,enemy:actual.en}).attackValue;
  const penalty=W.enemyAttackPenalty(g,actual.en,attack);
  const armor=ballista?W.effectiveEnemyArmor(g,actual.en,attack):
   W.encounterPiercingArmor(g,actual.en,attack,Math.max(0,Number(actual.en.armor||0)+Number(S.has(actual.en,'Guarded'))+W.enemyArmor(g,actual.en,attack)));
  const marked=Number(S.has(actual.en,'Marked')&&Number(actual.en.markedUntilRound||0)>=g.round);
  const etching=physical&&A.etchedWeaponAttack?.(g,h,{tileKey:actual.key,basic:true});
  if(etching)attack.etchedWeapon1061=etching;
  const hpBefore=Number(actual.en.hp);
  const result=W.damageEnemy(g,actual.en,Math.max(1,value-penalty-armor+Number(exposed)+Number(!!shadow)+marked),attack,
   {log,maulAttack:physical&&plan.weapon.id===maul().id});
  if(exposed){S.remove(actual.en,'Exposed');delete actual.en.exposedExpiresRound}
  const hpAfter=Number(actual.en.hp);
  const recorded={enemyId:idOf(actual),targetId:idOf(target),tileKey:actual.key,weaponId:attack.weaponId,
   weaponInstanceId:attack.weaponInstanceId,hpBefore,hpAfter,damage:result.damage,...(etching?{etched:true}:{}),
   ...(ballista?{damageType:attack.damageType,arcaneBallistaCopy:ballista}:{})};
  state.attacks.push(recorded);
  if(result.defeated){
   if(context.credit)context.credit(actual.en);
   else if(!actual.en._killOwner32521&&!actual.en.noXp1074&&!actual.en.noLoot1074){
    actual.en._killOwner32521=actual.en._heroKillCredited32519=hero;
    const counts=g.heroKills3259??={};counts[hero]=Number(counts[hero]||0)+1;
   }
   const still=W.find(g,actual.en);
   if(still)still.t.enemies=still.t.enemies.filter(en=>en!==actual.en);
   if(shadow&&!g.shadowSignalDefeatDrawUsed){g.shadowSignalDefeatDrawUsed=true;H.draw(g,h,1,context)}
  }
  if(state.attacks.length===3)state.finished=true;
  else finishIfNoTarget(g,h);
  log(`Storm of Blades: Lucien’s Basic Attack deals ${result.damage} damage to ${actual.en.name}.`);
  return {...movement,stormPending:!state.finished,attack:{...recorded},enemyChanged1074:true,enemyDamage:[
   {enemyId:recorded.enemyId,hpBefore,hpAfter,tileBefore:actual.key,tileAfter:W.find(g,actual.en)?.key||actual.key,removed:result.defeated}]};
 }
 function preserve(before,after,{freshAttempt=false}={}){
  const state=receipt(before);
  if(!freshAttempt&&state?.scope===scope(after))after[field]=JSON.parse(JSON.stringify(state));
  else delete after[field];
 }
 return Object.freeze({receipt,pending,used,options,resolve,finishIfNoTarget,preserve});
});
