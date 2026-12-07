// H009-L15: repeat the Attack with Kael's exact equipped Weapon.
(function(root,factory){
 const dep=(file,key)=>()=>typeof module==='object'&&module.exports?require(file):root[key];
 const api=factory(dep('./enemy-world-v1074.js','ascEnemyWorld1074'),dep('./enemy-hero-attack-v1074.js','ascEnemyHeroAttack1074'),
  dep('./owlbear-fletching-1061.js','ascOwlbearFletching1061'));
 if(typeof module==='object'&&module.exports)module.exports=api;else root.ascKaelPerfectSequence1061=api;
})(globalThis,(world,attacks,fletching)=>{
 'use strict';
 const hero='Kael',heavyId='EQ054',wargId='EQ114',daggersId='EQ134',field='kaelPerfectSequence1061',historyField='kaelSequenceActions1061',op='KAEL_PERFECT_SEQUENCE_1061';
 const idOf=row=>String(row.en.roomEnemyId3301||row.uid);
 const visible=tile=>tile&&tile.revealed!==false&&!tile.unrevealed&&!tile.faceDown;
 const currentLevel=g=>g?.campaign?.levelRuntime3360?.quest===g?.campaign?.currentQuest?g?.campaign?.levelRuntime3360:null;
 const receipt=g=>g?.[field]?.scope===world().scope(g)?g[field]:null;
 function used(g){return !!receipt(g)||currentLevel(g)?.hero?.[hero]?.used?.[15]===true}
 const activation=g=>world().S.activationToken(g,hero);
 function eligibleHero(g,h){return h===hero&&Number(g?.xp?.[hero]||0)>=11900}
 function types(g,room=false){
  const history=g?.[historyField];
  if(room)return history?.activation===activation(g)&&Array.isArray(history?.types)?history.types:[];
  const level=currentLevel(g);
  const state=level?.hero?.[hero],turn=state?.perfectSequenceTurn1061;
  const values=level?.round===g?.round&&(!turn||turn===activation(g))&&state?.round?.actionTypes;
  return Array.isArray(values)?[...new Set(values)]:[];
 }
 function record(g,h,type){
  if(!eligibleHero(g,h)||g.phase!=='Hero Phase'||g.roomAuthority3300?.turnHero!==h||used(g))return false;
  const current=activation(g),typesForTurn=types(g,true);
  if(typesForTurn.includes(type))return false;
  g[historyField]={activation:current,types:[...typesForTurn,type]};
  return true;
 }
 function recordLocal(g,h,type){
  if(!eligibleHero(g,h)||g.phase!=='Hero Phase'||g.activeHero!==h||used(g))return false;
  const level=currentLevel(g);
  if(level?.round!==g.round)return false;
  const actions=types(g);
  if(actions.includes(type))return false;
  const state=(level.hero??={})[h]??={used:{},round:{},buff:{},turnStart:null};
  state.perfectSequenceTurn1061=activation(g);
  (state.round??={}).actionTypes=[...actions,type];
  return true;
 }
 function attackWeapon(g,h){
  const weaponId=g.equipped?.[h]?.Weapon;
  if(weaponId!==wargId&&weaponId!==daggersId)return attacks().reloadableCrossbow(g,h,heavyId);
  if(!world().S.wearWeapon(g,h,weaponId))return null;
  const equipped=g.equippedInstances1061?.[h]?.Weapon;
  const instance=equipped?.id===weaponId&&typeof equipped.instanceId==='string'?equipped.instanceId:null;
  return {id:weaponId,name:weaponId===daggersId?'Balanced Daggers':'Warg-Hunter Crossbow',
   copy:instance?weaponId+':copy:'+instance:weaponId};
 }
 function offer(g,h,{turnHero=g?.activeHero,passed,pending,room=false,actions=types(g,room)}={}){
  const W=world(),S=W.S,unit=S.body(g,h),weapon=attackWeapon(g,h);
  if(!eligibleHero(g,h)||!g?.partyHeroes?.includes(hero))
   return {error:'Perfect Sequence requires Level 15 Kael.'};
  if(turnHero!==hero||g.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded||passed||
     g.passedHeroes32521?.[h]||!(unit?.hp>0)||S.actionError(unit))
   return {error:'Perfect Sequence requires Kael’s current Hero turn.'};
  if(used(g))return {error:'Perfect Sequence has already been used this Quest.'};
  if(pending)return {error:'Resolve the current effect before using Perfect Sequence.'};
  if(actions.length<3||!actions.includes('Attack'))
   return {error:'Resolve an Attack and two other different Actions this turn before repeating the Attack.'};
  if(!weapon)return {error:'Equip the Heavy Crossbow, Warg-Hunter Crossbow, or Balanced Daggers to repeat this Attack.'};
  if(W.wargHunterAttackBlocked(g,h))return {error:W.wargHunterSlowReload};
  if(attacks().crossbowUnloaded(g,h))return {error:attacks().reloadError(g,h)};
  const from=W.key(S.position(g,h));
  const targets=visible(g.tiles[from])?W.all(g).filter(({en,t,key})=>visible(t)&&!S.isConcealed(en)&&
   (weapon.id===daggersId?key===from:fletching().rangedAttack(g,h,{tileKey:key,basic:true})?.weaponId===weapon.id)):[];
  if(!targets.length)return {error:`Choose a visible Enemy in range of the ${weapon.name}.`};
  return {weaponId:weapon.id,name:weapon.name,copy:weapon.copy,targets};
 }
 function pendingSoloAttack(g,h){
  return h===hero&&!offer(g,h).error;
 }
 function resolve(g,h,request={},context={}){
  const available=offer(g,h,context);
  if(available.error)return available;
  if(request.copy!==available.copy)return {error:`The equipped ${available.name} changed. Choose the Attack again.`};
  const chosen=available.targets.find(row=>idOf(row)===request.targetId);
  if(!chosen)return {error:`Choose a visible Enemy in range of the ${available.name}.`};
  const W=world(),S=W.S,A=attacks(),body=S.body(g,h),weaponId=available.weaponId;
  const ranged=weaponId!==daggersId;
  const attack={attackerId:h,attackerKind:'hero',isAttack:true,weaponAttack:true,weaponId,ranged,melee:!ranged,
   equipmentCard1061:'BASIC',damageType:'Physical',eventId:context.commandId};
  const redirect=W.A.redirectTarget(W.context(g,chosen.en,{attack,preview:true}),attack).redirectUid;
  const target=redirect?available.targets.find(row=>row.uid===redirect||idOf(row)===redirect):chosen;
  if(!target)return {error:`The intercepting Enemy is outside the ${available.name}’s legal targets.`};
  const etching=A.etchedWeaponAttack(g,h,{tileKey:target.key,basic:true});
  if(etching)attack.etchedWeapon1061=etching;
  const value=A.resolve(g,h,{key:target.key},{primaryWeaponOnly:true,enemy:target.en}).attackValue;
  const exposed=S.has(target.en,'Exposed'),marked=S.has(target.en,'Marked')&&Number(target.en.markedUntilRound||0)>=g.round;
  const ignore=Number(!(body.conditions||[]).some(S.isHarmful));
  const armor=Math.max(0,S.armorValue(target.en,Number(target.en.armor||0)+Number(S.has(target.en,'Guarded')))+
   W.enemyArmor(g,target.en,attack)-ignore);
  const withoutBonus=value-armor-W.enemyAttackPenalty(g,target.en,attack)+Number(exposed)+Number(exposed&&!!g.shadowSignal)+Number(marked);
  S.breakConcealment(body);
  const hpBefore=Number(target.en.hp),hit=W.damageEnemyFromAttack(g,target.en,withoutBonus,1,attack,context);
  if(exposed){S.remove(target.en,'Exposed');delete target.en.exposedExpiresRound}
  const enemyId=idOf(target),hpAfter=Number(target.en.hp);
  if(hit.defeated){context.credit?.(target.en);target.t.enemies=target.t.enemies.filter(enemy=>enemy!==target.en)}
  const attackDamage=hit.damage-(hit.dragonfire?.damage??0);
  const use=g[field]={scope:W.scope(g),round:g.round,commandId:context.commandId,targetId:request.targetId,enemyId,weaponId,copy:available.copy,
   hpBefore,hpAfter,armor,damage:attackDamage,
   ...(hit.dragonfire?{dragonfire:{...g[W.dragonfireField][hero]}}:{})};
  context.log?.(`Perfect Sequence: Kael’s free Basic Attack deals ${attackDamage} damage to ${target.en.name}.`);
  return {cost:0,perfectSequence:use,enemyChanged1074:true,
   enemyDamage:[{enemyId,hpBefore,hpAfter,tileBefore:target.key,tileAfter:W.find(g,target.en)?.key||target.key,removed:hit.defeated}]};
 }
 function preserve(before,after,{freshAttempt=false}={}){
  const prior=!freshAttempt&&receipt(before);
  if(prior?.scope===world().scope(after))after[field]={...prior};
  else delete after[field];
  const history=!freshAttempt&&before?.[historyField];
  if(history?.activation===activation(after))after[historyField]={...history,types:[...history.types]};
  else delete after[historyField];
 }
 return Object.freeze({field,hero,historyField,offer,op,pendingSoloAttack,preserve,receipt,record,recordLocal,resolve,types,used});
});
