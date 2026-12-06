(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const api=factory(()=>node?require('./enemy-world-v1074.js'):root.ascEnemyWorld1074,
  ()=>node?require('./aldric-legendary-bastion-1061.js'):root.ascAldricLegendaryBastion1061,
  ()=>node?require('./healing-summons-rules-33627.js'):root.ascHealingSummonsRules33627,
  ()=>node?require('./mechanics-rules-33621.js'):root.ascMechanicsRules33621,
  ()=>node?require('./enemy-hero-attack-v1074.js'):root.ascEnemyHeroAttack1074,
  ()=>node?require('./encounter-effects-v1070.js'):root.ascEncounterEffects1070);
 if(node)module.exports=api;else root.ascWandTimeShift1061=api;
})(globalThis,(world,basic,healing,mechanics,weapons,encounterEffects)=>{
 'use strict';
 const field='temporalShift1061',op='TEMPORAL_SHIFT_1061';
 const live=(g,h)=>world().party(g).includes(h)&&Number(world().S.body(g,h)?.hp)>0&&!world().S.offBoard(world().S.body(g,h));
 const scope=g=>JSON.stringify([g.campaign?.instanceId32537,g.campaign?.currentQuest,g.questTransitionAuthority33626?.epoch??0]);
 function encounter(g){
  const token=g?.activeEncounter320?.token;
  return typeof token==='string'&&token&&world().all(g).some(({en})=>en.encounterToken===token)?token:null;
 }
 function state(g){
  const record=g?.[field];
  return record&&record.scope===scope(g)&&record.encounter===encounter(g)?record:null;
 }
 function ready(g,h){
  const S=world().S;
  return g?.phase==='Hero Phase'&&!g.campaign?.downtime&&!g.campaign?.campaignEnded&&live(g,h)&&
   S.wearWeapon(g,h,'EQ074')&&!S.actionError(S.body(g,h),{duringTurn:false});
 }
 function move(g,h,to){
  const W=world(),S=W.S,body=S.body(g,h),from=W.key(S.position(g,h));
  if(!W.openRevealedConnection(g,from,to)||healing().moveError(g,h)||body.partyMoveBlocked1058?.round===g.round||
     !mechanics().freeMoveAllowed(g,h))return null;
  const quote=W.moveCost(g,h,to,{free:true}),hazards=encounterEffects().tax(g,from,to),surcharge=quote.cost+hazards.cost;
  if(!quote.allowed||surcharge>Number(body.actions||0)-Number(body.attackOnlyActions||0))return null;
  return {from,to,quote,hazards:hazards.tokens,surcharge};
 }
 function attack(g,h,enemyId){
  if(weapons().arcaneBallistaExhausted(g,h))return null;
  return basic().basicAttackPlan(g,h,enemyId);
 }
 function options(g,h){
  const W=world(),from=W.key(W.S.position(g,h));
  if(!g.tiles?.[from])return {moves:[],attacks:[]};
  return {moves:W.edges(g,from).map(edge=>move(g,h,edge.key)).filter(Boolean).map(option=>({tileKey:option.to,surcharge:option.surcharge})),
   attacks:W.all(g).filter(({uid})=>attack(g,h,uid)).map(({uid,en})=>({id:uid,name:en.name}))};
 }
 function pending(g,h){
  const record=state(g),offer=record?.offers?.[h];
  if(!offer||!ready(g,h)||!live(g,offer.targetHero)||offer.round!==g.round)return null;
  return offer;
 }
 function eligible(g,allowed=()=>true){
  const old=state(g);
  return encounter(g)?world().party(g).filter(h=>ready(g,h)&&allowed(h)&&!old?.used?.[h]):[];
 }
 function afterTurn(g,hero,activation,allowed=()=>true){
  const token=encounter(g);
  if(!activation||!token||!live(g,hero))return false;
  const holders=eligible(g,allowed);
  if(!holders.length)return false;
  const finish=options(g,hero);
  if(!finish.moves.length&&!finish.attacks.length)return false;
  const next=g[field]=state(g)||{scope:scope(g),encounter:token,offers:{},used:{}};
  for(const h of holders)next.offers[h]={id:JSON.stringify([token,activation,h]),targetHero:hero,round:g.round};
  return true;
 }
 function answer(g,h,{offerId,targetHero,choice,tileKey,enemyId},{commandId,entry,log,credit}={}){
  const W=world(),S=W.S,offer=pending(g,h),record=state(g);
  if(!offer||offer.id!==offerId||offer.targetHero!==targetHero)return {error:'That Temporal Shift choice is no longer available to this Wand wielder.'};
  if(choice==='decline'){
   delete record.offers[h];
   return {cost:0,declined:true};
  }
  const movement=choice==='move'&&typeof tileKey==='string'&&enemyId==null&&move(g,targetHero,tileKey);
  const strike=choice==='attack'&&typeof enemyId==='string'&&tileKey==null&&attack(g,targetHero,enemyId);
  if(!movement&&!strike)return {error:'Choose a legal connected Location or Basic Attack target for the Hero who finished.'};
  delete record.offers[h];
  const receipt=record.used[h]={commandId,offerId,targetHero,choice,...(movement?{tileKey}:{enemyId})};
  if(movement){
   const {from,to,quote,hazards,surcharge}=movement,[x,y]=to.split(',').map(Number),body=S.body(g,targetHero);
   body.actions-=surcharge;body.difficultPrepared=false;
   Object.assign(S.position(g,targetHero),{x,y});
   encounterEffects().settleMoveTax(g,hazards);
   W.heroMoved(g,targetHero,from,{arrowsMove:quote.arrows,vanguardMove:true,log});
   const entryResult=entry?.(targetHero,from,to,commandId);
   log?.(`Temporal Shift: ${targetHero} moves to ${g.tiles[to].name}.`);
   return {cost:0,surcharge,shift:receipt,moved:[targetHero],patchChanged:true,enemyChanged1074:true,
    enemyEntries1074:[{hero:targetHero,fromKey:from,toKey:to}],entryReceipt:entryResult};
  }
  const hit=basic().settleBasicAttack(g,targetHero,strike,commandId,'Temporal Shift',{log,credit,allowDragonfire:true});
  return {cost:0,shift:receipt,enemyDamage:[{enemyId:hit.enemyId,hpBefore:hit.before,hpAfter:hit.after,
   tileBefore:strike.target.key,tileAfter:strike.target.key,removed:!!hit.defeated}]};
 }
 function preserve(before,next){
  const saved=before&&state(before);
  if(saved&&saved.scope===scope(next)&&saved.encounter===encounter(next))next[field]=JSON.parse(JSON.stringify(saved));
  else delete next[field];
 }
 function discardOffer(g,h){
  const record=state(g);
  if(!record?.offers?.[h])return false;
  delete record.offers[h];
  return true;
 }
 return {field,op,afterTurn,eligible,options,pending,answer,preserve,discardOffer,used:(g,h)=>state(g)?.used?.[h]};
});
