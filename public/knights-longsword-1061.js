// EQ005: Defender of the Realm and the paid Hold the Line damage Reaction.
(function(root,factory){
 const dependency=(file,key)=>()=>typeof module==='object'&&module.exports?require(file):root[key];
 const api=factory(dependency('./status-rules-33627.js','ascStatusRules33627'),
  dependency('./enemy-world-v1074.js','ascEnemyWorld1074'),
  dependency('./healing-summons-rules-33627.js','ascHealingSummonsRules33627'));
 if(typeof module==='object'&&module.exports)module.exports=api;else root.ascKnightsLongsword1061=api;
})(globalThis,(status,world,healing)=>{
 'use strict';
 const field='knightsLongsword1061',weapon='EQ005',ability='EQ005.HoldTheLine',cost=1;
 const directDamage={
  'E096.ResonantToll':{name:'Resonant Toll',sourceId:'E096'},
  'E097.DrowningToll':{name:'Drowning Toll',sourceId:'E097'},
  'E087.FeedingPulse':{name:'Feeding Pulse',sourceId:'E087',location:'L161'},
  'E069.RotCloud':{name:'Rot Cloud',sourceId:'E069',defeat:true},
  'E106.Heartshock':{name:'Heartshock',sourceId:'E106',location:'L198'},
  'E125.BurningHalo':{name:'Burning Halo',sourceId:'E125',location:'L235'},
  'EN084.Undertow':{name:'Undertow’s damage',sourceId:'EN084',undertow:true},
 };
 const scope=g=>world().scope(g),clone=value=>JSON.parse(JSON.stringify(value));
 const ready=(g,hero)=>status().wearWeapon(g,hero,weapon)&&Number(status().body(g,hero)?.hp)>0;
 const position=(g,hero)=>world().key(status().position(g,hero));
 const legacyEnemy=en=>en?.enemyId==='E023_SPIDERLING'&&en.summoned1074===true&&en.noXp1074===true&&en.noLoot1074===true;
 const legacyHitId=(g,en)=>`${world().phaseToken(g)}:${world().uid(g,en)}:legacy/1`;
 function legacyRoute(g,source,route){
  const W=world(),S=status();
  if(!legacyEnemy(source?.en)||!Array.isArray(route)||route.length!==2||route[0]!==source.key||
     S.movementError(source.en)||Number(source.en.move)<1||S.has(source.en,'Slowed')||
     source.en.locationMovePenaltyRound===g.round&&Number(source.en.locationMovePenalty)>0)return null;
  const ctx=W.context(g,source.en);
  if(ctx.tiles[source.key]?.difficult||W.B.engagedAt(ctx,source.key)||
     !W.edges(g,source.key).some(edge=>edge.key===route[1]&&!edge.blocked&&!edge.fractured))return null;
  return route;
 }
 function armor(g,hero){
  return Number(ready(g,hero)&&world().party(g).some(ally=>
   ally!==hero&&Number(status().body(g,ally)?.hp)>0&&position(g,ally)===position(g,hero)));
 }
 function uses(g){
  const saved=g?.[field];
  return saved?.scope===scope(g)?saved.uses||[]:[];
 }
 function eligibleHero(g,hero,victim){
  const S=status(),W=world(),unit=S.body(g,hero),tile=position(g,hero);
  if(!g?.campaign?.currentQuest||g.campaign.downtime||g.campaign.campaignEnded||!ready(g,hero)||hero===victim||
     !W.party(g).includes(hero)||!W.party(g).includes(victim)||S.actionError(unit,{duringTurn:false})||
     Number(unit.actions||0)-Number(unit.attackOnlyActions||0)<cost||tile!==position(g,victim)||!g.tiles[tile])return null;
  return {unit,tile};
 }
 function used(g,encounter,hitId){return uses(g).some(row=>row.encounter===encounter||row.hitId===hitId)}
 function reaction(g,hero,hit,defeat){
  const W=world(),victim=hit?.victim,wearer=eligibleHero(g,hero,victim);
  if(!wearer||!Number.isSafeInteger(hit.damage)||hit.damage<1||typeof hit.hitId!=='string'||!hit.hitId)return null;
  const {unit,tile}=wearer,source=defeat||W.find(g,hit.sourceId,false);
  if(!source||!defeat&&!(Number(source.en.hp)>0))return null;
  const token=Object.hasOwn(source.en,'roomDivineResolveEncounter1061')?
   source.en.roomDivineResolveEncounter1061:source.en.encounterToken;
  const encounter=healing().divineResolveEncounter(g,{encounterToken:token});
  if(!encounter||used(g,encounter,hit.hitId))return null;
  return {source,receipt:{scope:scope(g),hero,victim,sourceId:hit.sourceId,hitId:hit.hitId,tile,encounter,cost,beforeActions:Number(unit.actions)}};
 }
 function offer(g,hero,hit){
  const W=world(),plan=reaction(g,hero,hit);
  if(!plan)return null;
  const {source,receipt}=plan,{tile,victim}=receipt;
  const context=W.context(g,source.en,{preview:true}),legal=W.B.legalHeroes(context);
  if(!legal.some(row=>row.id===hero)||!legal.some(row=>row.id===victim))return null;
  const distance=W.B.distance(context,source.key,tile);
  const range=W.B.attackRange(context,context.enemy,source.key,tile,distance,Number(hit.range??context.enemy.range));
  if(!(distance<=range))return null;
  return receipt;
 }
 function accept(g,hero,hit){
  const proof=offer(g,hero,hit);
  if(!proof)return null;
  return pay(g,proof);
 }
 function ballistaOffer(g,hero,proof,redirectedVictim){
  const W=world(),S=status(),shot=W.q010BallistaShot(g,proof?.index);
  const victim=redirectedVictim??shot?.victim;
  if(!shot||shot.hitId!==proof.hitId||shot.sourceKey!==proof.sourceKey||victim!==proof.victim||shot.victimKey!==proof.victimKey||
     !Number.isSafeInteger(proof.die)||proof.die<1||proof.die>6||!Number.isSafeInteger(proof.armor)||proof.armor<0)return null;
  const wearer=eligibleHero(g,hero,victim),encounter=healing().divineResolveEncounter(g);
  if(!wearer||!W.B.legalHeroes(W.context(g,null)).some(target=>target.id===hero)||!encounter||used(g,encounter,shot.hitId))return null;
  const damage=Math.max(1,proof.die+4-proof.armor);
  if(!S.heroDamage(clone(g),victim,damage))return null;
  return {scope:scope(g),hero,victim,sourceId:shot.sourceId,hitId:shot.hitId,tile:wearer.tile,
   encounter,cost,beforeActions:Number(wearer.unit.actions),ballista:shot.index+1};
 }
 function ballistaAccept(g,hero,proof,redirectedVictim){
  const receipt=ballistaOffer(g,hero,proof,redirectedVictim);
  return receipt?pay(g,receipt):null;
 }
 function pay(g,receipt){
  status().body(g,receipt.hero).actions-=cost;
  append(g,receipt);
  return receipt;
 }
 function append(g,receipt){
  if(receipt.scope!==scope(g))return;
  const prior=uses(g);
  if(!prior.some(row=>row.encounter===receipt.encounter))
   g[field]={scope:scope(g),uses:[...prior,clone(receipt)]};
 }
 function preserve(before,next){
  const prior=before?.[field];
  if(prior?.scope===scope(next))next[field]=clone(prior);
  else delete next[field];
 }
 function directRule(effect){
  const rule=directDamage[effect?.ability];
  return rule&&effect.type==='damage'&&effect.sourceId===rule.sourceId&&effect.amount===1&&!effect.unavoidable?rule:null;
 }
 function directHitId(effect){
  return JSON.stringify([effect.ability,effect.sourceUid,Number(effect.round),effect.activationToken||null,effect.targetId]);
 }
 function undertowOffer(g,hero,effect,{undertow,wouldDamage}){
  const W=world(),victim=effect.targetId,wearer=eligibleHero(g,hero,victim);
  if(!wearer||!undertow||g.undertow1070!==undertow||undertow.band!==3||
     !undertow.targets.includes(hero)||!undertow.targets.includes(victim)||!(Number(status().body(g,victim)?.hp)>0)||
     effect.sourceUid!=='ENC1070-'+undertow.receipt||effect.phaseToken!==W.phaseToken(g)||!wouldDamage?.())return null;
  const hitId=directHitId(effect),encounter=healing().divineResolveEncounter(g,{encounterToken:effect.sourceUid});
  if(!encounter||used(g,encounter,hitId))return null;
  return {scope:scope(g),hero,victim,sourceId:effect.sourceUid,hitId,tile:wearer.tile,encounter,cost,
   beforeActions:Number(wearer.unit.actions),directAbility:effect.ability};
 }
 function directOffer(g,hero,effect,damageOptions={}){
  const rule=directRule(effect),W=world(),S=status();
  if(!rule)return null;
  if(rule.undertow)return undertowOffer(g,hero,effect,damageOptions);
  const victim=effect.targetId,sourceId=effect.sourceUid;
  const defeat=rule.defeat?damageOptions.rotCloudDefeat:null;
  const defeatedRow=defeat&&W.find(g,sourceId);
  if(rule.defeat&&(!defeatedRow||defeatedRow.en!==defeat.en||defeatedRow.key!==defeat.key||Number(defeat.en.hp)!==0||
     !defeat.en.enemyState1074?.defeatProcessed||!W.party(g).includes(defeat.attacker)||!defeat.eventId||S.has(S.body(g,victim),'Guarded')))return null;
  const hitId=defeat?JSON.stringify([directHitId(effect),defeat.eventId]):directHitId(effect);
  const plan=reaction(g,hero,{victim,sourceId,hitId,damage:effect.amount},defeat);
  if(!plan)return null;
  const {source,receipt}=plan,tile=g.tiles[receipt.tile];
  if(W.enemyId(source.en)!==rule.sourceId||Number(effect.round)!==Number(g.round)||
     tile.revealed===false||tile.unrevealed||tile.faceDown)return null;
  if(rule.location?tile.id!==rule.location:source.key!==receipt.tile||!S.canEnemyTarget(g,hero)||!S.canEnemyTarget(g,victim))return null;
  if(rule.sourceId==='E097'&&S.has(S.body(g,victim),'Inspired'))return null;
  const damage={damageType:effect.damageType,minimumHealth:damageOptions.minimumHealth,enemyRules1074:true};
  if(!S.heroDamage(clone(g),victim,effect.amount,damage))return null;
  return {...receipt,directAbility:effect.ability,...(defeat?{defeatAttacker:defeat.attacker,defeatEventId:defeat.eventId}:{})};
 }
 function replacementDamage(g,hero,effect){
  const S=status(),unit=S.body(g,hero),replacement={...effect,targetId:hero};
  if(effect.ability==='E097.DrowningToll'&&S.has(unit,'Inspired'))return {...replacement,type:'removeStatus',statuses:['Inspired']};
  if(effect.ability==='E069.RotCloud'&&S.has(unit,'Guarded'))return {...replacement,amount:0};
  return replacement;
 }
 function directAccept(g,hero,effect,damageOptions){
  const receipt=directOffer(g,hero,effect,damageOptions);
  if(!receipt)return null;
  return {receipt:pay(g,receipt),effect:replacementDamage(g,hero,effect)};
 }
 const isDamageChoice=effect=>effect?.type==='choice'&&effect.sourceId===weapon&&effect.ability===ability&&!!directRule(effect.holdTheLineDamage1061);
 function queueDamage(g,effect,available,damageOptions){
  const W=world(),rule=directRule(effect);
  if(!rule?.location&&!rule?.defeat&&!rule?.undertow)return false;
  const receipt=W.party(g).filter(available).map(hero=>directOffer(g,hero,effect,damageOptions)).find(Boolean);
  if(!receipt)return false;
  const {hero}=receipt;
  const id=JSON.stringify([ability,effect.sourceUid,effect.ability,effect.round,effect.targetId]);
  const pending=W.state(g).pending;
  if(pending.some(row=>row.id===id))return true;
  pending.push({id,type:'choice',sourceId:weapon,sourceUid:effect.sourceUid,ability,targetId:hero,
   round:effect.round,phaseToken:effect.phaseToken,activationToken:effect.activationToken,
   holdTheLineDamage1061:clone(effect),holdTheLineReceipt1061:receipt,prompt:`Hold the Line — spend 1 saved Action to take ${rule.name} instead of ${effect.targetId}?`,
   options:[{id:'redirect',label:'Redirect effect · 1 Action',effects:[]},{id:'decline',label:'Decline Reaction',effects:[]}]});
  return true;
 }
 function acceptQueuedDamage(g,hero,choice){
  if(!isDamageChoice(choice)||choice.targetId!==hero)return null;
  const effect=choice.holdTheLineDamage1061,receipt=choice.holdTheLineReceipt1061;
  const wearer=eligibleHero(g,hero,effect.targetId);
  if(!receipt||!wearer||receipt.hero!==hero||receipt.scope!==scope(g)||receipt.tile!==wearer.tile||
     receipt.beforeActions!==Number(wearer.unit.actions)||used(g,receipt.encounter,receipt.hitId))return null;
  if(directRule(effect).defeat&&(!receipt.defeatEventId||!world().party(g).includes(receipt.defeatAttacker)||
     !status().canEnemyTarget(g,hero)||!status().canEnemyTarget(g,effect.targetId)))return null;
  if(directRule(effect).undertow&&(receipt.victim!==effect.targetId||receipt.sourceId!==effect.sourceUid||
     receipt.hitId!==directHitId(effect)||effect.phaseToken!==world().phaseToken(g)||
     !(Number(status().body(g,effect.targetId)?.hp)>0)))return null;
  // A last objective can defeat the source after its pulse was already emitted.
  return {receipt:pay(g,receipt),effect:replacementDamage(g,hero,effect)};
 }
 return {field,ability,cost,armor,offer,accept,uses,append,preserve,legacyEnemy,legacyHitId,legacyRoute,ballistaOffer,ballistaAccept,
  directRule,directHitId,directOffer,directAccept,isDamageChoice,queueDamage,acceptQueuedDamage};
});
