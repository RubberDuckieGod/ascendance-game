// H002-L16, Ascendance v11.23 Heroes row 201 and Systems 004/012.
(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const load=(file,name)=>()=>node?require(file):root[name];
 const api=factory(load('./status-rules-33627.js','ascStatusRules33627'),
  load('./enemy-world-v1074.js','ascEnemyWorld1074'),
  load('./enemy-hero-attack-v1074.js','ascEnemyHeroAttack1074'),
  load('./equipment-instances-1061.js','ascEquipmentInstances1061'),
  load('./owlbear-fletching-1061.js','ascOwlbearFletching1061'),
  load('./healing-summons-rules-33627.js','ascHealingSummonsRules33627'));
 if(node)module.exports=api;else root.ascNightSovereign1061=api;
})(globalThis,(status,world,basic,instances,fletching,healing)=>{
 'use strict';
 const field='nightSovereign1061',hero='Lyra';
 const visible=tile=>!!tile&&tile.revealed!==false&&!tile.unrevealed&&!tile.faceDown;
 const scope=g=>JSON.stringify([g.campaign?.instanceId32537??null,g.campaign?.currentQuest||g.scenario||null,
  g.questTransitionAuthority33626?.epoch??g.campaign?.questAttempt??g.campaign?.attempt??0]);
 const instanceMatches=(first,second)=>!!first&&!!second&&first.id===second.id&&first.instanceId===second.instanceId;
 function weapon(g){
  const id=g.equipped?.[hero]?.Weapon??null,definition=basic()?.equipment?.[id];
  const item=instances()?.equippedAt(g,hero,'Weapon');
  if(item&&item.id!==id)return null;
  if(id!==null&&!definition?.weapon)return null;
  return {id,instanceId:item?.instanceId??null};
 }
 function used(g){
  if(g?.[field]?.scope===scope(g))return true;
  const legacy=g?.campaign?.levelRuntime3360;
  return legacy?.quest===g?.campaign?.currentQuest&&legacy?.hero?.[hero]?.used?.[16]===true;
 }
 function eligibility(g,h,{turnHero,passed,pending}={}){
  const S=status(),body=S?.body(g,hero);
  if(h!==hero||!g?.partyHeroes?.includes(hero)||Number(g.xp?.[hero]||0)<13500)
   return 'Night Sovereign requires Level 16 Lyra.';
  if(g.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded||Number(body?.hp)<=0||
     (turnHero===undefined?g.activeHero:turnHero)!==hero||passed||g.passedHeroes32521?.[hero]||S.actionError(body))
   return 'Night Sovereign requires Lyra’s current Hero turn.';
  if(pending)return 'Finish the current prompt before using Night Sovereign.';
  if(used(g))return 'Night Sovereign was already used this Quest.';
  return null;
 }
 function range(g,tileKey,gear){
  const W=world(),S=status(),from=W.key(S.position(g,hero)),tile=g.tiles?.[tileKey];
  if(!visible(tile)||!visible(g.tiles?.[from]))return null;
  const type=basic().equipment[gear.id]?.range||'';
  const armed=!!gear.id&&!S.has(S.body(g,hero),'Disarmed');
  if(armed&&/ranged|long range/i.test(type)){
   return fletching()?.rangedAttack(g,hero,{tileKey,basic:true})?{ranged:true,melee:false,weaponAttack:true}:null;
  }
  const reach=armed&&/reach/i.test(type)?(/long reach/i.test(type)?2:1):0;
  const queue=[[from,0]],seen=new Set([from]);
  for(const [key,distance] of queue){
   if(key===tileKey)return {ranged:false,melee:true,weaponAttack:armed};
   if(distance===reach)continue;
   for(const edge of W.edges(g,key)){
    if(edge.blocked||edge.fractured||seen.has(edge.key)||!visible(g.tiles[edge.key]))continue;
    seen.add(edge.key);queue.push([edge.key,distance+1]);
   }
  }
  return null;
 }
 function candidates(g,gear,room=false){
  const W=world(),S=status(),targets=[];
  for(const [tileKey,tile] of Object.entries(g.tiles||{})){
   const mode=range(g,tileKey,gear);
   if(!mode)continue;
   for(const enemy of tile.enemies||[]){
    if(Number(enemy.hp)<=0||S.isConcealed(enemy)||room&&!enemy.roomEnemyId3301)continue;
    const id=enemy.roomEnemyId3301||W.uid(g,enemy);
    targets.push({id,name:enemy.name||'Enemy',location:tile.name||'Location',tileKey,enemy,...mode});
   }
  }
  return targets;
 }
 function options(g,h,context={}){
  const error=eligibility(g,h,context);
  if(error)return {error};
  const current=weapon(g);
  if(!current)return {error:'Lyra’s equipped Weapon could not be verified.'};
  const maxTargets=basic().crossbowUnloaded(g,hero)?0:basic().reloadableCrossbow(g,hero,'EQ054')?1:
   Math.min(3,world().wargHunterAttacksRemaining(g,hero));
  return {weapon:current,maxTargets,targets:maxTargets?candidates(g,current,context.room).map(({enemy,...row})=>({...row,hp:enemy.hp})):[]};
 }
 function resolve(g,h,request={},context={}){
  const error=eligibility(g,h,context);
  if(error)return {error};
  const current=weapon(g),ids=request.targetIds;
  if(!instanceMatches(current,request.weapon))return {error:'Lyra’s equipped Weapon changed. Choose Night Sovereign targets again.'};
  if(!Array.isArray(ids)||ids.length>3||ids.some(id=>typeof id!=='string'||!id)||new Set(ids).size!==ids.length)
   return {error:'Choose up to three different legal targets.'};
  if(ids.length&&basic().crossbowUnloaded(g,hero))return {error:basic().reloadError(g,hero)};
  if(ids.length>1&&basic().reloadableCrossbow(g,hero,'EQ054'))return {error:'The Heavy Crossbow can make only one Attack before it needs a Reload.'};
  if(ids.length>world().wargHunterAttacksRemaining(g,hero))return {error:world().wargHunterSlowReload};
  const targets=candidates(g,current,context.room),legal=new Map(targets.map(target=>[target.id,target]));
  if(ids.some(id=>!legal.has(id)))return {error:'Choose targets within the actual equipped Weapon’s range.'};
  const S=status(),W=world(),body=S.body(g,hero),log=context.log||(()=>{}),beforeStealth=S.has(body,'Stealth')||!!body.stealth;
  if(!S.has(body,'Stealth'))(body.conditions??=[]).push('Stealth');
  S.recordTemporaryApplication(body,'Stealth',{source:'Night Sovereign',duration:'Until the end of your turn.',round:g.round,wasPresent:beforeStealth});
  log('Night Sovereign: Lyra gains Stealth until the end of her turn.');
  const receipt=g[field]={scope:scope(g),round:g.round,weapon:current,targetIds:[...ids],attacks:[]};
  const damage=[];
  for(const id of ids){
   if(Number(body.hp)<=0)break;
   const chosen=legal.get(id),target=W.find(g,chosen.enemy,false);
   if(!target||S.isConcealed(chosen.enemy))continue;
   const mode=range(g,target.key,current);
   if(!mode)continue;
   const attack={attackerId:hero,isAttack:true,...mode,equipmentCard1061:'BASIC',
    weaponId:mode.weaponAttack?current.id:null,weaponInstanceId:mode.weaponAttack?current.instanceId:null};
   const redirect=W.A.redirectTarget(W.context(g,chosen.enemy,{attack,preview:true}),attack);
   const guarded=redirect.redirectUid&&W.find(g,redirect.redirectUid,false);
   const actual=guarded&&range(g,guarded.key,current)&&!S.isConcealed(guarded.en)?guarded:target;
   const actualId=actual.en.roomEnemyId3301||actual.uid;
   if(receipt.attacks.some(prior=>prior.enemyId===actualId))continue;
   const exposed=S.has(actual.en,'Exposed'),shadow=exposed&&g.shadowSignal;
   const base=basic().resolve(g,hero,{key:actual.key},{primaryWeaponOnly:true,enemy:actual.en});
   const mods=Object.values(base.breakdown).reduce((sum,value)=>sum+value,0);
   const value=Math.max(0,mods+3+Number(exposed)+Number(!!shadow)-W.enemyAttackPenalty(g,actual.en,attack));
   const armor=W.encounterPiercingArmor(g,actual.en,attack,Math.max(0,Number(actual.en.armor||0)+Number(S.has(actual.en,'Guarded'))+W.enemyArmor(g,actual.en,attack)));
   const hpBefore=Number(actual.en.hp);
   if(!body.opportunistUsedThisTurn&&actual.en.activatedRound!==g.round){
    body.opportunistUsedThisTurn=true;
    healing()?.draw(g,hero,1,{random:context.random,log});
   }
   const etching=attack.weaponAttack&&basic().etchedWeaponAttack(g,hero,{tileKey:actual.key,basic:true});
   if(etching)attack.etchedWeapon1061=etching;
   const result=W.damageEnemyFromAttack(g,actual.en,value-armor,1,attack,{log});
   if(exposed){S.remove(actual.en,'Exposed');delete actual.en.exposedExpiresRound}
   const hpAfter=Number(actual.en.hp),removed=!!result.defeated;
   const hit={enemyId:actualId,hpBefore,hpAfter,tileBefore:actual.key,tileAfter:W.find(g,actual.en)?.key||actual.key,removed};
   damage.push(hit);
   receipt.attacks.push({targetId:id,enemyId:actualId,weaponId:attack.weaponId,weaponInstanceId:attack.weaponInstanceId,
    ranged:attack.ranged,attackValue:value,armor,damage:result.damage,...(etching?{etched:true}:{})});
   log(`Night Sovereign: Lyra’s Basic Attack ${value} against ${actual.en.name} deals ${result.damage} damage.`);
   if(!removed)continue;
   if(!actual.en.noXp1074&&!actual.en.noLoot1074&&!actual.en._killOwner32521){
    if(context.credit)context.credit(actual.en);
    else{
     actual.en._killOwner32521=actual.en._heroKillCredited32519=hero;
     const kills=g.heroKills3259??={};kills[hero]=Number(kills[hero]||0)+1;
    }
   }
   const after=W.find(g,actual.en);if(after)after.t.enemies=after.t.enemies.filter(enemy=>enemy!==actual.en);
   if(shadow&&!g.shadowSignalDefeatDrawUsed){
    g.shadowSignalDefeatDrawUsed=true;
    healing()?.draw(g,hero,1,{random:context.random,log});
   }
  }
  return {used:true,attacks:receipt.attacks.slice(),enemyDamage:damage,enemyChanged1074:damage.length>0};
 }
 function preserve(before,after,{freshAttempt=false}={}){
  if(!freshAttempt&&before?.[field]?.scope===scope(after))after[field]=JSON.parse(JSON.stringify(before[field]));
  else delete after[field];
 }
 return Object.freeze({field,scope,weapon,used,options,resolve,preserve});
});
