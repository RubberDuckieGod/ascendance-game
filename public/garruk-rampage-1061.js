// H012-007: a paid Move, an Attack at the destination, then a Basic on defeat.
(function(root,factory){
 const dep=(file,key)=>()=>typeof module==='object'&&module.exports?require(file):root[key];
 const api=factory(dep('./enemy-world-v1074.js','ascEnemyWorld1074'),dep('./status-rules-33627.js','ascStatusRules33627'),
  dep('./healing-summons-rules-33627.js','ascHealingSummonsRules33627'),dep('./enemy-hero-attack-v1074.js','ascEnemyHeroAttack1074'),
  dep('./equipment-instances-1061.js','ascEquipmentInstances1061'),dep('./merchant-terrain-rules-33627.js','ascMerchantTerrainRules33627'),
  dep('./garruk-titan-unbound-1061.js','ascGarrukTitan1061'),dep('./maul-of-the-mountain-1061.js','ascMaulOfTheMountain1061'));
 if(typeof module==='object'&&module.exports)module.exports=api;else root.ascGarrukRampage1061=api;
})(globalThis,(world,status,healing,attacks,instances,terrain,titan,maul)=>{
 'use strict';
 const hero='Garruk',cardId='H012-007',field='garrukRampage1061';
 const scope=g=>JSON.stringify([g?.campaign?.instanceId32537??null,g?.campaign?.currentQuest||g?.scenario||null,
  g?.questTransitionAuthority33626?.epoch??g?.campaign?.questAttempt??g?.campaign?.attempt??0,g?.round??0]);
 const receipt=g=>g?.[field]?.scope===scope(g)?g[field]:null;
 const current=(g,h=hero)=>h===hero&&g?.phase==='Hero Phase'&&!g.campaign?.downtime&&
  !g.passedHeroes32521?.[hero]&&Number(status().body(g,hero)?.hp)>0&&!status().actionError(status().body(g,hero))&&
  ['primary','bonus'].includes(receipt(g)?.stage)?receipt(g):null;
 const unit=g=>status().body(g,hero);
 const position=g=>world().key(status().position(g,hero));
 const enemyId=row=>row.en.roomEnemyId3301||row.uid;
 const nearby=(g,tileKey)=>world().all(g).filter(row=>row.key===tileKey&&!status().isConcealed(row.en));
 function eligible(g,h,{turnHero,pending}={}){
  if(h!==hero||!g?.partyHeroes?.includes(hero)||g.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded||
     !(Number(unit(g)?.hp)>0)||(turnHero??g.activeHero)!==hero||g.passedHeroes32521?.[hero]||status().actionError(unit(g)))
   return 'Rampage requires Garruk’s current Hero turn.';
  if(maul().pending(g,hero).length)return 'Resolve the Earthbreaker choice before continuing Rampage.';
  if(pending||healing().hasPending(g,hero)||titan()?.pending(g,hero))return 'Resolve the current effect before continuing Rampage.';
  return null;
 }
 function cardPlan(g,uid){
  const body=unit(g),card=body?.hand?.find(row=>row.id===cardId&&row.uid===uid);
  if(!card||typeof uid!=='string'||!uid)return null;
  return {card,cost:2};
 }
 function moves(g,h,uid,context={}){
  if(eligible(g,h,context)||current(g,h)||world().wargHunterAttackBlocked(g,h)||attacks().crossbowUnloaded(g,h))return [];
  const plan=cardPlan(g,uid);
  if(!plan)return [];
  return healing().perfectFinaleMoves(g,h,plan.cost).filter(move=>move.t.revealed!==false&&!move.t.unrevealed&&nearby(g,move.key).length);
 }
 function move(g,h,request={},context={}){
  const error=eligible(g,h,context);
  if(error)return {error};
  if(world().wargHunterAttackBlocked(g,h))return {error:world().wargHunterSlowReload};
  const plan=cardPlan(g,request.cardUid),selected=moves(g,h,request.cardUid,context).find(row=>row.key===request.tileKey);
  if(!plan)return {error:'You must hold the submitted Rampage card.'};
  if(!selected||!context.commandId)return {error:'Rampage requires 2 Actions and a connected revealed Location with a visible Enemy.'};
  const actor=unit(g),fromKey=position(g),tileKey=selected.key,[x,y]=tileKey.split(',').map(Number),dest=g.tiles[tileKey];
  if(dest.id==='L043'&&dest.hiddenMovementByHero33627?.[h]!==g.round&&!['Hidden','Armor'].includes(request.entryChoices?.[h]?.fog))
   return {error:'Choose the Foggy Meadow entry effect before moving.'};
  if(selected.sureFooting)terrain().terrainFree(g,h,g.tiles[fromKey]);
  for(const marker of selected.hazards.filter(piece=>piece.kind==='flood-exit')){
   const hazard=g.encounterHazards1070[marker.receipt];
   hazard.tokens=hazard.tokens.filter(piece=>piece.id!==marker.id);
   if(!hazard.tokens.length)hazard.cleared=true;
  }
  actor.actions-=plan.cost+selected.cost;
  actor.hand.splice(actor.hand.indexOf(plan.card),1);
  (actor.discard??=[]).push(plan.card);
  Object.assign(status().position(g,h),{x,y});
  g[field]={id:context.commandId,scope:scope(g),stage:'primary',fromKey,tileKey,cardUid:request.cardUid,attacks:[]};
  world().heroMoved(g,h,fromKey,{...context,arrowsMove:selected.arrows});
  healing().entryPassives(g,[h],tileKey,request,context,h);
  context.log?.(`Rampage: Garruk moves to ${dest.name} and discards Rampage.`);
  const entryReceipt=healing().makeEntryReceipt(g,h,tileKey,context);
  if(entryReceipt){entryReceipt.firstVisit1063=true;g.healingEntries33627[h].firstVisit1063=true}
  return {moved:[h],tileKey,cost:plan.cost+selected.cost,entryReceipt,
   enemyEntries1074:[{hero:h,fromKey,toKey:tileKey}],rampage:receipt(g)};
 }
 function targets(g,h){
  const progress=current(g,h);
  if(!progress||progress.tileKey!==position(g)||world().wargHunterAttackBlocked(g,h)||attacks().crossbowUnloaded(g,h))return [];
  return nearby(g,progress.tileKey).filter(row=>!progress.attacks.some(hit=>hit.enemyId===enemyId(row)));
 }
 function strike(g,h,request={},context={}){
  const error=eligible(g,h,context);
  if(error)return {error};
  const progress=current(g,h);
  if(!progress||request.moveId!==progress.id)return {error:'There is no current Rampage attack.'};
  const options=targets(g,h);
  if(request.enemyId===null&&!options.length){
   progress.stage='finished';return {declined:true,rampage:progress};
  }
  if(world().wargHunterAttackBlocked(g,h))return {error:world().wargHunterSlowReload};
  const selected=options.find(row=>enemyId(row)===request.enemyId);
  if(!selected)return {error:'Choose a different visible Enemy in Rampage’s destination.'};
  const W=world(),A=attacks(),S=status(),body=unit(g),basic=progress.stage==='bonus';
  if(A.crossbowUnloaded(g,h))return {error:A.reloadError(g,h)};
  const weaponId=S.has(body,'Disarmed')?null:g.equipped?.[h]?.Weapon??null;
  const item=weaponId&&instances().equippedAt(g,h,'Weapon'),physical=!!A.equipment[weaponId]?.weapon;
  const ranged=physical&&/ranged|long range/i.test(A.equipment[weaponId]?.range||'');
  const hit={attackerId:h,attackerKind:'hero',isAttack:true,weaponAttack:physical,ranged,melee:!ranged,
   equipmentCard1061:basic?'BASIC':cardId,eventId:progress.id+':'+progress.stage};
  const uid=W.A.redirectTarget(W.context(g,selected.en,{attack:hit,preview:true}),hit).redirectUid;
  const target=uid?options.find(row=>row.uid===uid||enemyId(row)===uid):selected;
  if(!target)return {error:'Rampage’s redirect must target a different visible Enemy at the destination.'};
  const etching=physical&&A.etchedWeaponAttack?.(g,h,{tileKey:target.key,basic:true});
  if(etching)hit.etchedWeapon1061=etching;
  const paidCard=!basic&&weaponId==='EQ116'&&body.discard?.find(card=>card.id===cardId&&card.uid===progress.cardUid);
  const channel=paidCard&&W.channelAttack(g,h,{...paidCard,speed:'Action',category:'Attack'},hit);
  if(channel){
   W.takeChannelAttack(g,h,channel,hit.eventId);
   context.log?.(`Arcane Channeling Staff — Channel: +${channel.bonus} Attack.`);
  }
  const exposed=S.has(target.en,'Exposed'),marked=S.has(target.en,'Marked')&&Number(target.en.markedUntilRound||0)>=g.round;
  const value=A.resolve(g,h,{key:target.key},{enemy:target.en}).attackValue+(basic?0:2)+(channel?.bonus||0)+
   Number(exposed)+Number(exposed&&!!g.shadowSignal)+Number(marked);
  const armor=W.encounterPiercingArmor(g,target.en,hit,Math.max(0,Number(target.en.armor||0)+Number(S.has(target.en,'Guarded'))+W.enemyArmor(g,target.en,hit)));
  const hpBefore=Number(target.en.hp);
  const result=W.damageEnemyFromAttack(g,target.en,value-armor-W.enemyAttackPenalty(g,target.en,hit),1,hit,
   {...context,maulAttack:physical&&weaponId===maul().id});
  if(exposed){S.remove(target.en,'Exposed');delete target.en.exposedExpiresRound}
  const id=enemyId(target),hpAfter=Number(target.en.hp);
  const attack={enemyId:id,hpBefore,hpAfter,damage:result.damage,defeated:result.defeated,basic,weaponId,
   weaponInstanceId:item?.instanceId??null,...(etching?{etching:1}:{})};
  if(result.defeated){
   if(context.credit)context.credit(target.en);
   else if(!target.en._killOwner32521&&!target.en.noXp1074&&!target.en.noLoot1074){
    target.en._killOwner32521=target.en._heroKillCredited32519=h;
    const counts=g.heroKills3259??={};counts[h]=Number(counts[h]||0)+1;
   }
   const still=W.find(g,target.en);
   if(still)still.t.enemies=still.t.enemies.filter(en=>en!==target.en);
  }
  progress.attacks.push(attack);
  progress.stage=!basic&&result.defeated&&targets(g,h).length?'bonus':'finished';
  if(basic)titan()?.offer(g,h,{eventId:hit.eventId,enemyId:id},{turnHero:h});
  context.log?.(`Rampage: ${target.en.name} suffers ${result.damage} damage from Garruk’s ${basic?'Basic Attack':'Attack'}.`);
  return {rampage:progress,enemyChanged1074:true,enemyDamage:[{enemyId:id,hpBefore,hpAfter,tileBefore:target.key,
   tileAfter:W.find(g,target.en)?.key||target.key,removed:result.defeated}]};
 }
 function preserve(before,after,{freshAttempt=false}={}){
  const state=receipt(before);
  if(!freshAttempt&&state?.scope===scope(after))after[field]=JSON.parse(JSON.stringify(state));
  else delete after[field];
 }
 return Object.freeze({hero,cardId,receipt,current,eligible,moves,move,targets,strike,preserve});
});
