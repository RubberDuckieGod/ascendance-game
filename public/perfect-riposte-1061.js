// Lucien's Level 14 automatic Basic Attack after a resolved Enemy Attack.
(function(root,factory){
 const dep=(file,key)=>()=>typeof module==='object'&&module.exports?require(file):root[key];
 const api=factory(dep('./enemy-world-v1074.js','ascEnemyWorld1074'),dep('./enemy-hero-attack-v1074.js','ascEnemyHeroAttack1074'),
  dep('./owlbear-fletching-1061.js','ascOwlbearFletching1061'));
 if(typeof module==='object'&&module.exports)module.exports=api;else root.ascPerfectRiposte1061=api;
})(globalThis,(world,attacks,fletching)=>{
 'use strict';
 const hero='Lucien',field='perfectRiposte1061';
 const id=row=>row.en.roomEnemyId3301||row.uid;
 const visible=tile=>tile&&tile.revealed!==false&&!tile.unrevealed&&!tile.faceDown;
 function active(g){return ['EQ015','EQ054','EQ058'].includes(g?.equipped?.[hero]?.Weapon)&&Number(g.xp?.[hero]||0)>=10400}
 function used(g){
  const saved=g?.[field],legacy=g?.campaign?.levelRuntime3360;
  return saved?.scope===world().scope(g)&&saved.round===Number(g.round)||
   legacy?.quest===g?.campaign?.currentQuest&&legacy?.hero?.[hero]?.round?.perfectRiposte===Number(g.round);
 }
 function source(g,target){
  const W=world(),S=W.S,from=W.key(S.position(g,hero)),A=attacks();
  if(!target||!visible(g.tiles[from])||!visible(target.t)||S.isConcealed(target.en))return null;
  const weapon=A.reloadableCrossbow(g,hero,'EQ054');
  const axe=S.wearWeapon(g,hero,'EQ015');
  const ballistaCopy=A.arcaneBallistaCopy(g,hero);
  const ballista=ballistaCopy&&A.arcaneBallistaPlan(g,hero,{tileKey:target.key,basic:true});
  if(weapon&&(!fletching().rangedAttack(g,hero,{tileKey:target.key,basic:true})||A.crossbowUnloaded(g,hero)))return null;
  if(ballistaCopy&&(!ballista||A.arcaneBallistaExhausted(g,hero)))return null;
  if(!weapon&&!ballista&&target.key!==from)return null;
  const ranged=!!weapon||!!ballista&&target.key!==from;
  return {attackerId:hero,attackerKind:'hero',isAttack:true,weaponAttack:!!(axe||weapon||ballista),ranged,melee:!ranged,
   weaponId:ballista?A.arcaneBallistaId:axe?'EQ015':weapon?.id,equipmentCard1061:'BASIC',damageType:ballista?'Force':'Physical',
   ...(ballista?{arcaneBallista1061:ballista}:{})};
 }
 function plan(g,enemyId,{heroHpBefore,heroHpAfter}={}){
  const W=world(),S=W.S,body=S.body(g,hero),damage=heroHpBefore-heroHpAfter;
  if(!active(g)||!W.party(g).includes(hero)||used(g)||!(body?.hp>0)||g.campaign?.downtime||g.campaign?.campaignEnded||
     S.actionError(body,{duringTurn:false})||!Number.isSafeInteger(damage)||damage<0||damage>2||heroHpAfter<=0)return null;
  const enemy=W.find(g,enemyId,false),attack=source(g,enemy);
  if(!attack)return null;
  const redirect=W.A.redirectTarget(W.context(g,enemy.en,{attack,preview:true}),attack);
  const guard=redirect.redirectUid&&W.find(g,redirect.redirectUid,false);
  const target=guard&&source(g,guard)?guard:enemy;
  return {target,attack,sourceEnemyId:id(enemy)};
 }
 function resolve(g,enemyId,hit,{eventId,log,credit,allowDragonfire=true}={}){
  const ready=plan(g,enemyId,hit);
  if(!ready)return null;
  const {target,attack,sourceEnemyId}=ready,W=world(),S=W.S,A=attacks();
  attack.eventId=eventId;
  const attackValue=A.resolve(g,hero,{key:target.key},{primaryWeaponOnly:true,enemy:target.en}).attackValue;
  const armor=attack.arcaneBallista1061?W.effectiveEnemyArmor(g,target.en,attack):
   W.judgmentArmor1061(g,attack,Math.max(0,S.armorValue(target.en,Number(target.en.armor||0)+Number(S.has(target.en,'Guarded')))+W.enemyArmor(g,target.en,attack)));
  const exposed=S.has(target.en,'Exposed'),marked=S.has(target.en,'Marked')&&Number(target.en.markedUntilRound||0)>=g.round;
  const value=attackValue-W.enemyAttackPenalty(g,target.en,attack)+Number(exposed)+Number(exposed&&!!g.shadowSignal)+Number(marked);
  const etching=A.etchedWeaponAttack(g,hero,{tileKey:target.key,basic:true});
  if(etching)attack.etchedWeapon1061=etching;
  S.breakConcealment(S.body(g,hero));
  const beforeHp=Number(target.en.hp),result=W.damageEnemyFromAttack(g,target.en,value-armor,1,attack,
   {log,dragonfireAttack:allowDragonfire,...(attack.weaponId==='EQ015'?{sunderingBlow:true}:{})});
  const damage=result.damage-(result.dragonfire?.damage??0);
  if(exposed){S.remove(target.en,'Exposed');delete target.en.exposedExpiresRound}
  if(result.defeated){
   credit?.(target.en);
   target.t.enemies=target.t.enemies.filter(unit=>unit!==target.en);
  }
  const receipt=g[field]={scope:W.scope(g),round:Number(g.round),sourceEnemyId,enemyId:id(target),eventId,armor,
   beforeHp,afterHp:Number(target.en.hp),damage,...(attack.weaponId?{weaponId:attack.weaponId}:{}),
   ...(result.sunderingBlow?{sunderingBlow:result.sunderingBlow}:{}),
   ...(attack.arcaneBallista1061?{arcaneBallistaCopy:attack.arcaneBallista1061.copy,damageType:attack.damageType}:{}),
   ...(result.dragonfire?{dragonfire:{...g[W.dragonfireField][hero]}}:{}),
   ...(result.defeated?{defeated:true}:{})};
  log?.(`Perfect Riposte: Lucien deals ${damage} damage to ${target.en.name}.`);
  return receipt;
 }
 function preserve(before,after){
  const prior=before?.[field];
  if(prior&&prior.scope===world().scope(after)&&prior.round>=Number(after.round)-1)after[field]={...prior};
  else delete after[field];
 }
 return {hero,field,active,used,source,plan,resolve,preserve};
});
