// Garruk's Level 15 survival and Basic Attack when equipped with a Heavy Crossbow.
(function(root,factory){
 const dep=(file,key)=>()=>typeof module==='object'&&module.exports?require(file):root[key];
 const api=factory(dep('./status-rules-33627.js','ascStatusRules33627'),dep('./enemy-world-v1074.js','ascEnemyWorld1074'),
  dep('./enemy-hero-attack-v1074.js','ascEnemyHeroAttack1074'),dep('./owlbear-fletching-1061.js','ascOwlbearFletching1061'),
  dep('./too-angry-to-fall-1061.js','ascTooAngryToFall1061'));
 if(typeof module==='object'&&module.exports)module.exports=api;else root.ascGarrukRageBeyondDeath1061=api;
})(globalThis,(status,world,attacks,fletching,survival)=>{
 'use strict';
 const hero='Garruk',weaponId='EQ054',field='garrukRageBeyondDeath1061',managedDamage=new WeakSet();
 const scope=g=>survival().scope(g),id=row=>row.en.roomEnemyId3301||row.uid;
 function used(g){
  const legacy=g?.campaign?.levelRuntime3360;
  return Boolean(g?.[field]&&g[field].scope===scope(g))||
   legacy?.quest===g?.campaign?.currentQuest&&legacy?.hero?.[hero]?.used?.rageBeyondDeath===true;
 }
 function available(g,h=hero){
  return h===hero&&!!scope(g)&&g.partyHeroes?.includes(hero)&&!g.campaign.downtime&&!g.campaign.campaignEnded&&
   Number(g.xp?.[hero]||0)>=11900&&Number(status().body(g,hero)?.hp)>0&&g.equipped?.[hero]?.Weapon===weaponId&&!used(g);
 }
 function withManagedDamage(g,apply){
  managedDamage.add(g);
  try{return apply()}finally{managedDamage.delete(g)}
 }
 function inRange(g,row){
  const S=status(),W=world(),body=S.body(g,hero);
  if(!row||Number(row.en.hp)<=0||S.isConcealed(row.en)||S.actionError(body,{duringTurn:false})||
     row.t.revealed===false||row.t.unrevealed||row.t.faceDown)return false;
  if(S.has(body,'Disarmed'))return row.key===W.key(S.position(g,hero));
  return !attacks().crossbowUnloaded(g,hero)&&!!fletching().rangedAttack(g,hero,{tileKey:row.key,basic:true});
 }
 function targets(g){
  return world().all(g).filter(row=>inRange(g,row)).map(row=>({id:id(row),name:row.en.name,tileKey:row.key,hp:Number(row.en.hp)}));
 }
 function earthshaker(g,target,damage,log){
  if(damage<6)return [];
  const W=world(),S=status(),q=g.campaign.currentQuest;
  const progression=g.campaign.levelRuntime3360??={};
  if(progression.quest!==q)Object.assign(progression,{quest:q,hero:{},groupDamage:{},round:0,roundStart:{}});
  const heroProgression=(progression.hero??={})[hero]??={used:{},round:{},buff:{},turnStart:null};
  const rounds=heroProgression.round??={};
  if(rounds.earthshaker===g.round)return [];
  rounds.earthshaker=g.round;
  return W.all(g).filter(row=>row.key===W.key(S.position(g,hero))&&row.en!==target.en&&Number(row.en.hp)>0&&
   !/\b(?:elite|boss|legendary)\b/i.test(String(W.C.byId[W.enemyId(row.en)]?.traits||row.en.enemyType||row.en.type))).map(row=>{
   const before=Number(row.en.hp);
   row.en.hp=Math.max(0,before-1);
   log?.(`Earthshaker: ${row.en.name} suffers 1 damage.`);
   return {enemyId:id(row),before,after:Number(row.en.hp)};
  });
 }
 function resolve(g,{sourceId,lossId,targetId,before,damage},{log,credit,allowDragonfire=true}={}){
  const W=world(),S=status(),A=attacks(),body=S.body(g,hero);
  if(!available(g)||!Number.isSafeInteger(before)||!Number.isSafeInteger(damage)||before!==Number(body.hp)||
     damage<before||typeof sourceId!=='string'||!sourceId||typeof lossId!=='string'||!lossId)return null;
  const selected=targetId==null?null:W.find(g,targetId,false);
  if(targetId!=null&&!inRange(g,selected))return null;
  body.hp=1;
  const receipt=g[field]={scope:scope(g),round:Number(g.round),sourceId,lossId,before,damage,health:1};
  log?.('Rage Beyond Death: Garruk remains at 1 Health.');
  if(!selected)return receipt;
  const bow=A.reloadableCrossbow(g,hero,weaponId);
  const attack={attackerId:hero,attackerKind:'hero',isAttack:true,equipmentCard1061:'BASIC',
   weaponAttack:!!bow,ranged:!!bow,melee:!bow,weaponId:bow?.id,damageType:'Physical',eventId:lossId};
  const redirect=W.A.redirectTarget(W.context(g,selected.en,{attack,preview:true}),attack);
  const guard=redirect.redirectUid&&W.find(g,redirect.redirectUid,false);
  const target=guard&&inRange(g,guard)?guard:selected;
  const exposed=S.has(target.en,'Exposed'),shadow=exposed&&!!g.shadowSignal;
  const marked=Number(S.has(target.en,'Marked')&&Number(target.en.markedUntilRound||0)>=g.round);
  const value=A.resolve(g,hero,{key:target.key},{primaryWeaponOnly:true,enemy:target.en}).attackValue+4+
   Number(exposed)+Number(shadow)+marked-W.enemyAttackPenalty(g,target.en,attack);
  const armor=W.encounterPiercingArmor(g,target.en,attack,Math.max(0,S.armorValue(target.en,Number(target.en.armor||0)+Number(S.has(target.en,'Guarded')))+W.enemyArmor(g,target.en,attack)));
  const etching=bow&&A.etchedWeaponAttack(g,hero,{tileKey:target.key,basic:true});
  if(etching)attack.etchedWeapon1061=etching;
  S.breakConcealment(body);
  const hpBefore=Number(target.en.hp);
  const result=W.damageEnemy(g,target.en,Math.max(1,value-armor),attack,{log,dragonfireAttack:allowDragonfire});
  const attackDamage=result.damage-(result.dragonfire?.damage??0);
  if(exposed){S.remove(target.en,'Exposed');delete target.en.exposedExpiresRound}
  const affected=earthshaker(g,target,attackDamage,log);
  if(result.defeated){
   credit?.(target.en);
   target.t.enemies=target.t.enemies.filter(unit=>unit!==target.en);
  }
  receipt.attack={targetId,enemyId:id(target),value,armor,damage:attackDamage,before:hpBefore,after:Number(target.en.hp),
   ...(attack.encounterPiercing1061?{encounterPiercing1061:attack.encounterPiercing1061}:{}),
   ...(result.dragonfire?{dragonfire:{...g[W.dragonfireField][hero]}}:{}),
   ...(bow?{copy:bow.copy}:{}),...(result.defeated?{defeated:true}:{}),...(affected.length?{earthshaker:affected}:{})};
  log?.(`Rage Beyond Death: Garruk’s Basic Attack deals ${attackDamage} damage to ${target.en.name}.`);
  return receipt;
 }
 function preserve(before,next){
  const prior=before?.[field];
  if(prior&&prior.scope===scope(next))next[field]={...prior};
  else delete next[field];
 }
 return {hero,field,scope,available,used,targets,resolve,preserve,withManagedDamage,managed:g=>managedDamage.has(g)};
});
