// H012-L16: one paid transformation and optional extra targets for Basic Attacks.
(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const dep=(file,name)=>()=>node?require(file):root[name];
 const api=factory(dep('./enemy-world-v1074.js','ascEnemyWorld1074'),dep('./status-rules-33627.js','ascStatusRules33627'),
  dep('./enemy-hero-attack-v1074.js','ascEnemyHeroAttack1074'),dep('./healing-summons-rules-33627.js','ascHealingSummonsRules33627'),
  dep('./equipment-instances-1061.js','ascEquipmentInstances1061'),dep('./maul-of-the-mountain-1061.js','ascMaulOfTheMountain1061'));
 if(node)module.exports=api;else root.ascGarrukTitan1061=api;
})(globalThis,(world,status,attacks,healing,instances,maul)=>{
 'use strict';
 const hero='Garruk',field='garrukTitan1061';
 const scope=g=>JSON.stringify([g?.campaign?.instanceId32537??null,g?.campaign?.currentQuest||g?.scenario||null,
  g?.questTransitionAuthority33626?.epoch??g?.campaign?.questAttempt??g?.campaign?.attempt??0]);
 const receipt=g=>g?.[field]?.scope===scope(g)?g[field]:null;
 const turnToken=g=>status().body(g,hero)?.statusActivation33627?.start||status().activationToken(g,hero);
 const active=g=>receipt(g)?.active===true;
 const pending=(g,h=hero)=>h===hero&&active(g)&&receipt(g).offer?.round===g.round?receipt(g).offer:null;
 function used(g){
  const legacy=g?.campaign?.levelRuntime3360;
  return !!receipt(g)||legacy?.quest===g?.campaign?.currentQuest&&legacy?.hero?.[hero]?.used?.[16]===true;
 }
 function eligible(g,h,{turnHero,passed,pending:unresolved}={}){
  const S=status(),body=S.body(g,hero);
  if(h!==hero||!g?.partyHeroes?.includes(hero)||Number(g.xp?.[hero]||0)<13500)
   return 'Titan Unbound requires Level 16 Garruk.';
  if(g.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded||Number(body?.hp)<=0||passed||
    (turnHero===undefined?g.activeHero:turnHero)!==hero||g.passedHeroes32521?.[hero]||S.actionError(body))
   return 'Titan Unbound requires Garruk’s current Hero turn.';
  if(unresolved||healing().hasPending(g,hero))return 'Resolve the current effect before using Titan Unbound.';
  return null;
 }
 function start(g,h,context={}){
  const error=eligible(g,h,context),S=status();
  if(error)return {error};
  if(maul().pending(g,hero).length)return {error:'Resolve the Earthbreaker choice before using Titan Unbound.'};
  if(used(g))return {error:'Titan Unbound has already been used this Quest.'};
  const actor=S.body(g,hero);
  if(Number(actor.actions||0)-Number(actor.attackOnlyActions||0)<1)return {error:'Titan Unbound costs one general Action.'};
  actor.actions--;
  g[field]={scope:scope(g),active:true,activated:turnToken(g),round:g.round,next:null,offer:null,attacks:[]};
  context.log?.('Titan Unbound: Garruk gains +5 Attack, +2 Armor, and immunity to forced movement through the end of his next turn.');
  return {active:true,cost:1};
 }
 function heroStart(g,h,token){
  if(h!==hero||!active(g)||receipt(g).activated===token||receipt(g).next)return false;
  receipt(g).next=token;
  return true;
 }
 function heroEnd(g,h,token){
  if(h!==hero||!active(g))return false;
  const state=receipt(g);
  state.offer=null;
  if(state.next!==token)return false;
  state.active=false;
  return true;
 }
 function weapon(g){
  const id=g.equipped?.[hero]?.Weapon??null,item=instances()?.equippedAt(g,hero,'Weapon');
  if(id&&!attacks().equipment[id]?.weapon||item&&item.id!==id)return null;
  return {id,instanceId:item?.instanceId??null};
 }
 function basicTargets(g,primaryId,tileKey){
  const W=world(),S=status();
  return W.all(g).filter(row=>row.key===tileKey&&(row.en.roomEnemyId3301||row.uid)!==primaryId&&!S.isConcealed(row.en));
 }
 function offer(g,h,{eventId,enemyId}= {},context={}){
  if(eligible(g,h,context)||!active(g)||pending(g,h)||typeof eventId!=='string'||!eventId||typeof enemyId!=='string'||!enemyId)return null;
  if(world().wargHunterAttackBlocked(g,h)||attacks().reloadableCrossbow(g,h,'EQ054')&&attacks().crossbowUnloaded(g,h))return null;
  const state=receipt(g),W=world(),tileKey=W.key(W.pos(g,hero));
  if(state.attacks.some(hit=>hit.primaryId===eventId)||!basicTargets(g,enemyId,tileKey).length)return null;
  const gear=weapon(g);
  if(!gear)return null;
  state.offer={id:eventId,enemyId,tileKey,round:g.round,weapon:gear};
  return state.offer;
 }
 function targets(g){
  const current=pending(g),W=world();
  if(!current||W.key(W.pos(g,hero))!==current.tileKey||W.wargHunterAttackBlocked(g,hero))return [];
  return basicTargets(g,current.enemyId,current.tileKey).map(row=>({id:row.en.roomEnemyId3301||row.uid,name:row.en.name,hp:row.en.hp}));
 }
 function resolve(g,h,request={},context={}){
  const error=eligible(g,h,context);
  if(error)return {error};
  if(maul().pending(g,hero).length)return {error:'Resolve the Earthbreaker choice before using Titan Unbound.'};
  const current=pending(g,h),state=receipt(g);
  if(!current||current.id!==request.offerId)return {error:'There is no current Titan Unbound follow-up for this Attack.'};
  if(request.targetId===null){
   state.offer=null;state.attacks.push({primaryId:current.id,declined:true});
   return {declined:true,titanPending:false};
  }
  const result=resolveExtraBasic(g,h,current,request.targetId,context,'Titan Unbound');
  if(result.error)return result;
  state.offer=null;state.attacks.push(result.attack);
  return {titanPending:false,...result};
 }
 function resolveExtraBasic(g,h,current,targetId,context,ability){
  const W=world(),S=status(),A=attacks(),H=healing(),gear=weapon(g),log=context.log||(()=>{});
  if(W.wargHunterAttackBlocked(g,h))return {error:W.wargHunterSlowReload};
  if(!gear||gear.id!==current.weapon.id||gear.instanceId!==current.weapon.instanceId)
   return {error:'Garruk’s Weapon changed. Decline this follow-up before continuing.'};
  if(W.key(W.pos(g,hero))!==current.tileKey||!basicTargets(g,current.enemyId,current.tileKey).some(row=>(row.en.roomEnemyId3301||row.uid)===targetId))
   return {error:'Choose a different visible Enemy in Garruk’s Location.'};
  const selected=W.find(g,targetId,false);
  if(A.crossbowUnloaded(g,hero))return {error:A.reloadError(g,hero)};
  const body=S.body(g,hero),physical=!!gear.id&&!S.has(body,'Disarmed');
  const ranged=physical&&/ranged|long range/i.test(A.equipment[gear.id]?.range||'');
  const attack={attackerId:hero,attackerKind:'hero',isAttack:true,weaponAttack:physical,ranged,melee:!ranged,
   equipmentCard1061:'BASIC',eventId:ability+':'+current.id};
  const redirect=W.A.redirectTarget(W.context(g,selected.en,{attack,preview:true}),attack);
  const guard=redirect.redirectUid&&W.find(g,redirect.redirectUid,false);
  const target=guard&&guard.key===selected.key&&!S.isConcealed(guard.en)?guard:selected;
  const enemyId=target.en.roomEnemyId3301||target.uid;
  if(enemyId===current.enemyId)return {error:'That Enemy already received the original Basic Attack.'};
  const bolt=A.explosiveBoltPlan(g,hero,{tileKey:target.key,enemy:target.en});
  if(physical&&gear.id==='EQ057'&&!bolt)return {error:'The Explosive Crossbow requires a legal shot.'};
  const exposed=S.has(target.en,'Exposed'),shadow=exposed&&g.shadowSignal;
  const value=A.resolve(g,h,{key:target.key},{primaryWeaponOnly:true,enemy:target.en}).attackValue;
  const armor=W.encounterPiercingArmor(g,target.en,attack,Math.max(0,Number(target.en.armor||0)+Number(S.has(target.en,'Guarded'))+W.enemyArmor(g,target.en,attack)));
  const marked=Number(S.has(target.en,'Marked')&&Number(target.en.markedUntilRound||0)>=g.round);
  const etching=physical&&A.etchedWeaponAttack?.(g,h,{tileKey:target.key,basic:true});
  if(etching)attack.etchedWeapon1061=etching;
  const hpBefore=Number(target.en.hp);
  const withoutBonus=value+Number(exposed)+Number(!!shadow)+marked-armor-W.enemyAttackPenalty(g,target.en,attack);
  S.breakConcealment(body);
  const result=W.damageEnemyFromAttack(g,target.en,withoutBonus,1,attack,{...context,log,maulAttack:physical&&gear.id===maul().id});
  if(exposed){S.remove(target.en,'Exposed');delete target.en.exposedExpiresRound}
  const hpAfter=Number(target.en.hp);
  const hit={primaryId:current.id,enemyId,hpBefore,hpAfter,damage:result.damage,weapon:current.weapon,...(etching?{etched:true}:{})};
  const primary=creditHit(g,h,target,hpBefore,result,context);
  const enemyDamage=[primary];
  if(result.defeated&&shadow&&!g.shadowSignalDefeatDrawUsed){g.shadowSignalDefeatDrawUsed=true;H.draw(g,h,1,context)}
  if(bolt){
   const splash=A.resolveExplosiveBolt(g,hero,bolt,target.en,(enemy,extra,source)=>{
    const row=W.find(g,enemy),before=Number(enemy.hp),blast=W.damageEnemy(g,enemy,extra,source,{...context,log});
    log(`Explosive Bolt: ${enemy.name} suffers ${blast.damage} Fire damage.`);
    return creditHit(g,h,row,before,blast,context);
   });
   enemyDamage.push(...splash);
  }
  log(`${ability}: Garruk’s extra Basic Attack deals ${result.damage} damage to ${target.en.name}.`);
  return {attack:{...hit},enemyChanged1074:true,enemyDamage};
 }
 function creditHit(g,h,target,hpBefore,result,context){
  const W=world(),hpAfter=Number(target.en.hp),enemyId=target.en.roomEnemyId3301||target.uid;
  if(result.defeated){
   if(context.credit)context.credit(target.en);
   else if(!target.en._killOwner32521&&!target.en.noXp1074&&!target.en.noLoot1074){
    target.en._killOwner32521=target.en._heroKillCredited32519=h;
    const counts=g.heroKills3259??={};counts[h]=Number(counts[h]||0)+1;
   }
   const still=W.find(g,target.en);
   if(still)still.t.enemies=still.t.enemies.filter(en=>en!==target.en);
  }
  return {enemyId,hpBefore,hpAfter,tileBefore:target.key,tileAfter:W.find(g,target.en)?.key||target.key,removed:result.defeated};
 }
 function preserve(before,after,{freshAttempt=false}={}){
  const state=receipt(before);
  if(!freshAttempt&&state?.scope===scope(after))after[field]=JSON.parse(JSON.stringify(state));
  else delete after[field];
 }
 return Object.freeze({receipt,pending,used,active,eligible,start,heroStart,heroEnd,weapon,basicTargets,resolveExtraBasic,offer,targets,resolve,preserve});
});
