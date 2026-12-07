// H005-L16: one final Attack against Rowan's current Quest Quarry.
(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const from=(file,name)=>()=>node?require(file):root[name];
 const api=factory(from('./status-rules-33627.js','ascStatusRules33627'),
  from('./enemy-world-v1074.js','ascEnemyWorld1074'),
  from('./enemy-hero-attack-v1074.js','ascEnemyHeroAttack1074'),
  from('./equipment-instances-1061.js','ascEquipmentInstances1061'),
  from('./owlbear-fletching-1061.js','ascOwlbearFletching1061'),
  from('./healing-summons-rules-33627.js','ascHealingSummonsRules33627'));
 if(node)module.exports=api;else root.ascRowanOneShot1061=api;
})(globalThis,(status,world,attacks,instances,fletching,healing)=>{
 'use strict';
 const hero='Rowan',field='rowanOneShot1061';
 const scope=g=>JSON.stringify([g?.campaign?.instanceId32537??null,g?.campaign?.currentQuest||g?.scenario||null,
  g?.questTransitionAuthority33626?.epoch??g?.campaign?.questAttempt??g?.campaign?.attempt??0]);
 const receipt=g=>g?.[field]?.scope===scope(g)?g[field]:null;
 function used(g){
  if(receipt(g))return true;
  const legacy=g?.campaign?.levelRuntime3360;
  return legacy?.quest===g?.campaign?.currentQuest&&legacy?.hero?.[hero]?.used?.[16]===true;
 }
 function weapon(g){
  const id=g.equipped?.[hero]?.Weapon??null,item=instances()?.equippedAt(g,hero,'Weapon');
  if(id&&!attacks().equipment[id]?.weapon||item&&item.id!==id)return null;
  return {id,instanceId:item?.instanceId??null};
 }
 function mode(g,key){
  const W=world(),S=status(),from=W.key(S.position(g,hero)),gear=weapon(g);
  const tile=g.tiles?.[key];
  if(!gear||!tile||tile.revealed===false||tile.faceDown||tile.unrevealed)return null;
  const physical=!!gear.id&&!S.has(S.body(g,hero),'Disarmed');
  const ranged=physical&&/ranged|long range/i.test(attacks().equipment[gear.id]?.range||'');
  if(ranged&&!fletching()?.rangedAttack(g,hero,{tileKey:key,basic:true}))return null;
  if(!ranged&&key!==from&&(!physical||!W.equipmentMeleeReachTarget(g,hero,key)))return null;
  return {isAttack:true,attackerId:hero,ranged,melee:!ranged,weaponAttack:physical,
   equipmentCard1061:'H005-L16',weaponId:physical?gear.id:null,weaponInstanceId:physical?gear.instanceId:null};
 }
 function options(g,h,{turnHero,passed,pending}={}){
  const W=world(),S=status(),wearer=S.body(g,hero);
  if(h!==hero||!g?.partyHeroes?.includes(hero)||Number(g.xp?.[hero]||0)<13500)
   return {error:'One Shot, One Legend requires Level 16 Rowan.'};
  if(g.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded||Number(wearer?.hp)<=0||
     (turnHero===undefined?g.activeHero:turnHero)!==hero||passed||g.passedHeroes32521?.[hero]||S.actionError(wearer))
   return {error:'One Shot, One Legend requires Rowan’s current Hero turn.'};
  if(pending)return {error:'Finish the current prompt before taking this shot.'};
  if(used(g))return {error:'One Shot, One Legend has already been used this Quest.'};
  if(W.wargHunterAttackBlocked(g,h))return {error:W.wargHunterSlowReload};
  if(attacks().crossbowUnloaded(g,h))return {error:attacks().reloadError(g,h)};
  const quarry=healing().rowanQuarry(g),target=quarry&&W.find(g,quarry.enemyId,false);
  const source=target&&mode(g,target.key);
  if(!target||Number(target.en.hp)<=0||S.isConcealed(target.en)||!source)
   return {error:'Rowan needs a living Quarry within his legal Attack range.'};
  return {enemyId:target.en.roomEnemyId3301||target.uid,name:target.en.name,weapon:weapon(g)};
 }
 function resolve(g,h,request={},context={}){
  const pick=options(g,h,context);
  if(pick.error)return pick;
  if(request.enemyId!==pick.enemyId||request.weapon?.id!==pick.weapon.id||request.weapon?.instanceId!==pick.weapon.instanceId)
   return {error:'Rowan’s Quarry or equipped Weapon changed. Choose this shot again.'};
  const W=world(),S=status(),A=attacks(),H=healing(),log=context.log||(()=>{});
  const original=W.find(g,pick.enemyId,false);
  const source=mode(g,original.key);
  const guardPlan=W.A.redirectTarget(W.context(g,original.en,{attack:source,preview:true}),source);
  const guard=guardPlan.redirectUid&&W.find(g,guardPlan.redirectUid,false);
  const target=guard&&mode(g,guard.key)&&!S.isConcealed(guard.en)?guard:original;
  const attack=mode(g,target.key),enemyId=target.en.roomEnemyId3301||target.uid;
  const base=A.resolve(g,hero,{key:target.key},{primaryWeaponOnly:true,enemy:target.en}).attackValue;
  const value=Math.max(0,base+7-W.enemyAttackPenalty(g,target.en,attack));
  const quote=H.rowanAttackQuote(g,hero,target.en,{withoutBonus:value,minimum:1,armor:0});
  const withoutBonus=value+(quote?.adjustment||0),amount=Math.max(1,withoutBonus);
  const hpBefore=Number(target.en.hp);
  const etching=attack.weaponAttack&&A.etchedWeaponAttack?.(g,hero,{tileKey:target.key,basic:true});
  if(etching)attack.etchedWeapon1061=etching;
  const maulAttack=attack.weaponId==='EQ023';
  if(maulAttack)attack.eventId=context.commandId||`One Shot, One Legend:${scope(g)}`;
  const result=W.damageEnemyFromAttack(g,target.en,withoutBonus,1,attack,{log,ignoreDamageReduction:true,maulAttack});
  if(quote)H.settleRowanAttack(g,quote,{eventId:context.commandId,defeated:result.defeated},{random:context.random,log});
  const hpAfter=Number(target.en.hp);
  const saved=g[field]={scope:scope(g),round:g.round,commandId:context.commandId??null,quarryId:pick.enemyId,
   enemyId,weapon:pick.weapon,attackValue:amount,damage:result.damage,etched:!!etching,hpBefore,hpAfter};
  if(result.defeated){
   if(context.credit)context.credit(target.en);
   else if(!target.en.noXp1074&&!target.en.noLoot1074&&!target.en._killOwner32521){
    target.en._killOwner32521=target.en._heroKillCredited32519=hero;
    const kills=g.heroKills3259??={};kills[hero]=Number(kills[hero]||0)+1;
   }
   const still=W.find(g,target.en);if(still)still.t.enemies=still.t.enemies.filter(enemy=>enemy!==target.en);
  }
  log(`One Shot, One Legend: Rowan’s Attack deals ${result.damage} damage to ${target.en.name}.`);
  return {used:true,shot:{...saved},enemyChanged1074:true,pendingChoices:H.hasPending(g,hero),enemyDamage:[
   {enemyId,hpBefore,hpAfter,tileBefore:target.key,tileAfter:W.find(g,target.en)?.key||target.key,removed:result.defeated}]};
 }
 function preserve(before,after,{freshAttempt=false}={}){
  const current=receipt(before);
  if(!freshAttempt&&current?.scope===scope(after))after[field]=JSON.parse(JSON.stringify(current));
  else delete after[field];
 }
 return Object.freeze({scope,receipt,used,options,resolve,preserve});
});
