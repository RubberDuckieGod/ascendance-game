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
 const citadelField='aldricLastCitadel1061',citadelOp='ALDRIC_LAST_CITADEL_1061',citadelName='Last Citadel';
 const citadelDamageOp='ALDRIC_LAST_CITADEL_REACTION_1061';
 const citadelLegacyKey=`${hero}::${citadelName}`;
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
 function activationError(g,h,{name,level,xp,used},{turnHero,passed,pending}){
  const S=status(),body=S.body(g,h);
  if(h!==hero||Number(g?.xp?.[hero]||0)<xp)return `${name} requires Level ${level} Aldric.`;
  if(!live(g,hero)||g.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded||
     (turnHero??g.activeHero)!==hero||passed||g.passedHeroes32521?.[hero]||S.actionError(body))
   return `Use ${name} during Aldric’s current Hero turn.`;
  if(pending||healing()?.hasPending(g,hero))return `Resolve the current effect before using ${name}.`;
  if(used(g))return `${name} has already been used this Quest.`;
  if(Number(body.actions||0)-Number(body.attackOnlyActions||0)<1)return `${name} costs one general Action.`;
  return null;
 }
 const bastionActivation={name:'Legendary Bastion',level:16,xp:13500,used};
 function start(g,h,options={}){
  const error=activationError(g,h,bastionActivation,options);
  if(error)return {error};
  const body=status().body(g,h);
  body.actions--;
  g[field]={scope:scope(g),active:true,heroes:g.partyHeroes.filter(who=>live(g,who)),hits:{},
   activation:body.statusActivation33627?.start??null};
  options.log?.('Legendary Bastion: living Heroes gain +2 Armor, ignore forced movement and may retaliate until Aldric starts his next turn.');
  return {cost:1,active:true,patchChanged:true};
 }
 function heroStart(g,h,token){
  if(h!==hero)return;
  for(const value of [receipt(g),citadelReceipt(g)]){
   if(value?.active&&token!==value.activation)value.active=false;
  }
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
  return basicAttackPlan(g,h,enemyId);
 }
 function basicAttackPlan(g,h,enemyId){
  const W=world();
  if(W.wargHunterAttackBlocked(g,h))return null;
  const enemy=W.find(g,enemyId,false),attack=attackSource(g,h,enemy);
  if(!attack)return null;
  const redirect=W.A.redirectTarget(W.context(g,enemy.en,{attack,preview:true}),attack);
  const guard=redirect.redirectUid&&W.find(g,redirect.redirectUid,false);
  return {target:guard&&attackSource(g,h,guard)?guard:enemy,attack};
 }
 function resolve(g,h,enemyId,hit,accept,{log,credit,allowDragonfire=true}={}){
  if(!eligible(g,h,hit))return null;
  const ready=accept?plan(g,h,enemyId,hit):null;
  const hitReceipt=receipt(g).hits[h]={enemyId,hitId:hit.hitId,before:hit.heroHpBefore,after:hit.heroHpAfter};
  if(ready)hitReceipt.attack=settleBasicAttack(g,h,ready,hit.hitId,bastionActivation.name,{log,credit,allowDragonfire});
  return hitReceipt;
 }
 function settleBasicAttack(g,h,ready,eventId,name,{log,credit,extraAttack=0,allowDragonfire}){
  const {target,attack}=ready,W=world(),S=status(),A=attacks();
  attack.eventId=eventId;
  const bow=A.reloadableCrossbow(g,h,'EQ054'),body=S.body(g,h);
  const value=A.resolve(g,h,{key:target.key},{primaryWeaponOnly:true,enemy:target.en}).attackValue;
  const exposed=S.has(target.en,'Exposed'),marked=S.has(target.en,'Marked')&&Number(target.en.markedUntilRound||0)>=g.round;
  const attackValue=value-W.enemyAttackPenalty(g,target.en,attack)+Number(exposed)+Number(exposed&&!!g.shadowSignal)+Number(marked)+extraAttack;
  const armor=W.encounterPiercingArmor(g,target.en,attack,Math.max(0,S.armorValue(target.en,Number(target.en.armor||0)+Number(S.has(target.en,'Guarded')))+W.enemyArmor(g,target.en,attack)));
  const etching=A.etchedWeaponAttack(g,h,{tileKey:target.key,basic:true});
  if(etching)attack.etchedWeapon1061=etching;
  const before=Number(target.en.hp);
  S.breakConcealment(body);
  const result=W.damageEnemyFromAttack(g,target.en,attackValue-armor,1,attack,{log,dragonfireAttack:allowDragonfire});
  const damage=result.damage-(result.dragonfire?.damage??0);
  if(exposed){S.remove(target.en,'Exposed');delete target.en.exposedExpiresRound}
  if(result.defeated){
   credit?.(target.en);
   target.t.enemies=target.t.enemies.filter(unit=>unit!==target.en);
  }
  log?.(`${name}: ${h} deals ${damage} damage to ${target.en.name}.`);
  return {enemyId:id(target),attackValue,armor,before,after:Number(target.en.hp),damage,
   ...(result.dragonfire?{dragonfire:{...g[W.dragonfireField][h]}}:{}),
   ...(attack.encounterPiercing1061?{encounterPiercing1061:attack.encounterPiercing1061}:{}),
   ...(attack.weaponId?{weaponId:attack.weaponId}:{}),...(bow?{copy:bow.copy}:{}),...(result.defeated?{defeated:true}:{})};
 }
 function preserve(before,next,{freshAttempt=false}={}){
  preserveCitadel(before,next,{freshAttempt});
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
 function citadelReceipt(g){return g?.[citadelField]?.scope===scope(g)?g[citadelField]:null;}
 function citadelUsed(g){return !!citadelReceipt(g)||g?.heroAbilityRuntime3362?.quest?.[citadelLegacyKey]===true;}
 function citadelBeneficiary(g,h){
  if(!citadelReceipt(g)?.active||h===hero||!g.partyHeroes?.includes(h))return false;
  const S=status(),aldric=S.position(g,hero),ally=S.position(g,h);
  return !!aldric&&!!ally&&aldric.x===ally.x&&aldric.y===ally.y;
 }
 function citadelActive(g,h){return citadelBeneficiary(g,h)&&live(g,h);}
 const citadelActivation={name:citadelName,level:12,xp:7700,used:citadelUsed};
 function citadelError(g,h,options={}){return activationError(g,h,citadelActivation,options);}
 function citadelStart(g,h,options={}){
  const error=citadelError(g,h,options);
  if(error)return {error};
  const body=status().body(g,h);
  body.actions--;
  g[citadelField]={scope:scope(g),active:true,hits:{},activation:body.statusActivation33627?.start??null};
  options.log?.('Last Citadel: until Aldric’s next turn, allies in his Location gain +3 Armor against Enemy Attacks and ignore movement by Enemy effects.');
  return {cost:1,active:true,patchChanged:true};
 }
 function citadelEligible(g,h,{hitId,heroHpBefore,heroHpAfter}={}){
  return citadelBeneficiary(g,h)&&!citadelReceipt(g).hits[h]&&typeof hitId==='string'&&!!hitId&&
   Number.isSafeInteger(heroHpBefore)&&Number.isSafeInteger(heroHpAfter)&&heroHpBefore>heroHpAfter&&heroHpAfter>=0;
 }
 function ritualPulse(effect){
  return effect?.type==='damage'&&effect.sourceId==='E048'&&effect.ability==='E048.RitualPulse'&&effect.amount===1&&effect.unavoidable===true;
 }
 function citadelCanAttack(g,h,hit){
  const body=status().body(g,h);
  return live(g,h)&&hit.heroHpAfter>0&&Number(body.actions||0)-Number(body.attackOnlyActions||0)>=1;
 }
 function citadelOptions(g,h,hit){
  if(!citadelEligible(g,h,hit)||!citadelCanAttack(g,h,hit))return [];
  return world().all(g).filter(row=>basicAttackPlan(g,h,id(row))).map(row=>({id:id(row),label:row.en.name||id(row)}));
 }
 function citadelResolve(g,h,sourceId,hit,targetId,{log,credit,allowDragonfire=true}={}){
  if(!citadelEligible(g,h,hit))return null;
  const ready=targetId&&citadelCanAttack(g,h,hit)?basicAttackPlan(g,h,targetId):null;
  if(targetId&&!ready)return null;
  const receipt=citadelReceipt(g).hits[h]={sourceId,hitId:hit.hitId,before:hit.heroHpBefore,after:hit.heroHpAfter,cost:0};
  if(ready){
   const body=status().body(g,h);
   receipt.cost=1;
   receipt.actionsBefore=body.actions--;
   receipt.actionsAfter=body.actions;
   receipt.targetId=targetId;
   receipt.attack=settleBasicAttack(g,h,ready,hit.hitId,citadelName,{log,credit,allowDragonfire});
  }
  return receipt;
 }
 function citadelDamage(g,h,before,after,sourceId){
  const value=citadelReceipt(g);
  if(g.phase!=='Hero Phase'||!value?.active||value.pending?.[h])return null;
  const hit={hitId:`citadel:${value.activation??g.round}:${h}`,heroHpBefore:before,heroHpAfter:after};
  if(!citadelEligible(g,h,hit))return null;
  const options=citadelOptions(g,h,hit);
  if(!options.length)return citadelResolve(g,h,sourceId,hit,null);
  return ((value.pending??={})[h]={hit,sourceId,options});
 }
 function citadelPending(g,h){
  const value=citadelReceipt(g);
  return value?.active?value.pending?.[h]??null:null;
 }
 function citadelAnswer(g,h,hitId,targetId,options={}){
  const value=citadelReceipt(g),pending=citadelPending(g,h);
  if(!pending||pending.hit.hitId!==hitId||targetId&&!pending.options.some(option=>option.id===targetId))return null;
  const settled=citadelResolve(g,h,pending.sourceId,pending.hit,targetId,options);
  if(!settled)return null;
  delete value.pending[h];
  if(!Object.keys(value.pending).length)delete value.pending;
  return settled;
 }
 function preserveCitadel(before,next,{freshAttempt=false}={}){
  const value=freshAttempt?null:citadelReceipt(before),sameAttempt=!freshAttempt&&scope(before)===scope(next);
  if(value&&sameAttempt)next[citadelField]=JSON.parse(JSON.stringify(value));
  else delete next[citadelField];
  const legacy=before?.heroAbilityRuntime3362?.quest?.[citadelLegacyKey];
  if(sameAttempt&&legacy===true)((next.heroAbilityRuntime3362??={}).quest??={})[citadelLegacyKey]=true;
  else if(next.heroAbilityRuntime3362?.quest)delete next.heroAbilityRuntime3362.quest[citadelLegacyKey];
 }
 const lastCitadel={name:citadelName,field:citadelField,op:citadelOp,receipt:citadelReceipt,used:citadelUsed,
  active:citadelActive,armor:(g,h)=>citadelActive(g,h)?3:0,error:citadelError,start:citadelStart,
  eligible:citadelEligible,options:citadelOptions,resolve:citadelResolve,preserve:preserveCitadel,
  damageOp:citadelDamageOp,damage:citadelDamage,pending:citadelPending,answer:citadelAnswer,ritualPulse};
 return {name:bastionActivation.name,hero,field,op,scope,receipt,used,active,armor,start,heroStart,eligible,plan,resolve,preserve,lastCitadel,
  basicAttackPlan,settleBasicAttack};
});
