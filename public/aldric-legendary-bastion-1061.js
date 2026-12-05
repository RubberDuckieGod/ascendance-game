// H001 Level 16: paid protection and one optional Basic Attack for each living beneficiary.
(function(root,factory){
 const dep=(file,key)=>()=>typeof module==='object'&&module.exports?require(file):root[key];
 const api=factory(dep('./status-rules-33627.js','ascStatusRules33627'),
  dep('./enemy-world-v1074.js','ascEnemyWorld1074'),dep('./enemy-hero-attack-v1074.js','ascEnemyHeroAttack1074'),
  dep('./owlbear-fletching-1061.js','ascOwlbearFletching1061'),dep('./healing-summons-rules-33627.js','ascHealingSummonsRules33627'));
 if(typeof module==='object'&&module.exports)module.exports=api;else root.ascAldricLegendaryBastion1061=api;
})(globalThis,(status,world,attacks,fletching,healing)=>{
 'use strict';
 const hero='Aldric',field='aldricLegendaryBastion1061',op='ALDRIC_LEGENDARY_BASTION_1061';
 const scope=g=>JSON.stringify([g?.campaign?.instanceId32537??null,g?.campaign?.currentQuest??null,
  g?.questTransitionAuthority33626?.epoch??g?.campaign?.questAttempt??0]);
 const receipt=g=>g?.[field]?.scope===scope(g)?g[field]:null;
 const id=row=>row.en.roomEnemyId3301||row.uid;
 const visible=tile=>!!tile&&tile.revealed!==false&&!tile.unrevealed&&!tile.faceDown;
 const live=(g,h)=>g?.partyHeroes?.includes(h)&&Number(status().body(g,h)?.hp)>0;
 const beneficiary=(g,h)=>receipt(g)?.active===true&&receipt(g).heroes.includes(h);
 const active=(g,h)=>beneficiary(g,h)&&live(g,h);
 const armor=(g,h)=>active(g,h)?2:0;
 function used(g){
  const legacy=g?.campaign?.levelRuntime3360;
  return !!receipt(g)||legacy?.quest===g?.campaign?.currentQuest&&legacy?.hero?.[hero]?.used?.[16]===true;
 }
 function start(g,h,{turnHero,passed,pending,log}={}){
  const S=status(),body=S.body(g,h);
  if(h!==hero||Number(g?.xp?.[hero]||0)<13500)return {error:'Legendary Bastion requires Level 16 Aldric.'};
  if(!live(g,hero)||g.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded||
     (turnHero??g.activeHero)!==hero||passed||g.passedHeroes32521?.[hero]||S.actionError(body))
   return {error:'Use Legendary Bastion during Aldric’s current Hero turn.'};
  if(pending||healing()?.hasPending(g,hero))return {error:'Resolve the current effect before using Legendary Bastion.'};
  if(used(g))return {error:'Legendary Bastion has already been used this Quest.'};
  if(Number(body.actions||0)-Number(body.attackOnlyActions||0)<1)return {error:'Legendary Bastion costs one general Action.'};
  body.actions--;
  g[field]={scope:scope(g),active:true,heroes:g.partyHeroes.filter(who=>live(g,who)),hits:{},
   activation:body.statusActivation33627?.start??null};
  log?.('Legendary Bastion: living Heroes gain +2 Armor, ignore forced movement and may retaliate until Aldric starts his next turn.');
  return {cost:1,active:true,patchChanged:true};
 }
 function heroStart(g,h,token){
  const value=receipt(g);
  if(h===hero&&value?.active&&token!==value.activation)value.active=false;
 }
 function eligible(g,h,{hitId,heroHpBefore,heroHpAfter}={}){
  return beneficiary(g,h)&&!receipt(g).hits[h]&&typeof hitId==='string'&&!!hitId&&
   Number.isSafeInteger(heroHpBefore)&&Number.isSafeInteger(heroHpAfter)&&heroHpBefore>heroHpAfter&&heroHpAfter>=0;
 }
 function attackSource(g,h,target){
  const W=world(),S=status(),A=attacks(),body=S.body(g,h),from=W.key(S.position(g,h));
  if(!target||!visible(g.tiles[from])||!visible(target.t)||S.isConcealed(target.en)||S.actionError(body,{duringTurn:false}))return null;
  const weaponId=g.equipped?.[h]?.Weapon,weapon=S.wearWeapon(g,h,weaponId)&&A.equipment[weaponId]?.weapon?weaponId:undefined;
  const ranged=!!fletching().weapon(g,h);
  if(ranged?(!fletching().rangedAttack(g,h,{tileKey:target.key,basic:true})||A.crossbowUnloaded(g,h)):
     target.key!==from&&!W.equipmentMeleeReachTarget(g,h,target.key))return null;
  return {attackerId:h,attackerKind:'hero',isAttack:true,weaponAttack:!!weapon,ranged,melee:!ranged,weaponId:weapon,
   equipmentCard1061:'BASIC',damageType:'Physical'};
 }
 function plan(g,h,enemyId,hit){
  if(!eligible(g,h,hit)||!live(g,h)||hit.heroHpAfter<=0)return null;
  const W=world(),enemy=W.find(g,enemyId,false),attack=attackSource(g,h,enemy);
  if(!attack)return null;
  const redirect=W.A.redirectTarget(W.context(g,enemy.en,{attack,preview:true}),attack);
  const guard=redirect.redirectUid&&W.find(g,redirect.redirectUid,false);
  return {target:guard&&attackSource(g,h,guard)?guard:enemy,attack};
 }
 function resolve(g,h,enemyId,hit,accept,{log,credit}={}){
  if(!eligible(g,h,hit))return null;
  const ready=accept?plan(g,h,enemyId,hit):null;
  const hitReceipt=receipt(g).hits[h]={enemyId,hitId:hit.hitId,before:hit.heroHpBefore,after:hit.heroHpAfter};
  if(!ready)return hitReceipt;
  const {target,attack}=ready,W=world(),S=status(),A=attacks();
  attack.eventId=hit.hitId;
  const bow=A.reloadableCrossbow(g,h,'EQ054'),body=S.body(g,h);
  const value=A.resolve(g,h,{key:target.key},{primaryWeaponOnly:true,enemy:target.en}).attackValue;
  const exposed=S.has(target.en,'Exposed'),marked=S.has(target.en,'Marked')&&Number(target.en.markedUntilRound||0)>=g.round;
  const attackValue=value-W.enemyAttackPenalty(g,target.en,attack)+Number(exposed)+Number(exposed&&!!g.shadowSignal)+Number(marked);
  const armor=Math.max(0,S.armorValue(target.en,Number(target.en.armor||0)+Number(S.has(target.en,'Guarded')))+W.enemyArmor(g,target.en,attack));
  const etching=A.etchedWeaponAttack(g,h,{tileKey:target.key,basic:true});
  if(etching)attack.etchedWeapon1061=etching;
  const before=Number(target.en.hp);
  S.breakConcealment(body);
  const result=W.damageEnemy(g,target.en,Math.max(1,attackValue-armor),attack,{log,dragonfireAttack:false});
  if(exposed){S.remove(target.en,'Exposed');delete target.en.exposedExpiresRound}
  if(result.defeated){
   credit?.(target.en);
   target.t.enemies=target.t.enemies.filter(unit=>unit!==target.en);
  }
  hitReceipt.attack={enemyId:id(target),attackValue,armor,before,after:Number(target.en.hp),damage:result.damage,
   ...(attack.weaponId?{weaponId:attack.weaponId}:{}),...(bow?{copy:bow.copy}:{}),...(result.defeated?{defeated:true}:{})};
  log?.(`Legendary Bastion: ${h} deals ${result.damage} damage to ${target.en.name}.`);
  return hitReceipt;
 }
 function preserve(before,next,{freshAttempt=false}={}){
  const value=freshAttempt?null:receipt(before);
  if(value&&value.scope===scope(next))next[field]=JSON.parse(JSON.stringify(value));
  else delete next[field];
  const previous=before?.campaign?.levelRuntime3360,proposed=next?.campaign?.levelRuntime3360;
  const legacy=!freshAttempt&&scope(before)===scope(next)&&previous?.quest===next?.campaign?.currentQuest?previous?.hero?.[hero]:null;
  const outgoing=proposed?.hero?.[hero];
  if(!outgoing)return;
  for(const [group,key] of [['used','16'],['buff','bastion'],['buff','bastionUntilRound']]){
   if(Object.hasOwn(legacy?.[group]||{},key))(outgoing[group]??={})[key]=legacy[group][key];
   else if(outgoing[group])delete outgoing[group][key];
  }
 }
 return {hero,field,op,scope,receipt,used,active,armor,start,heroStart,eligible,plan,resolve,preserve};
});
