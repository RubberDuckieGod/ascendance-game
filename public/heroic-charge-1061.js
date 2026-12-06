(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const api=factory(()=>node?require('./enemy-world-v1074.js'):root.ascEnemyWorld1074,
  ()=>node?require('./enemy-hero-attack-v1074.js'):root.ascEnemyHeroAttack1074,
  ()=>node?require('./healing-summons-rules-33627.js'):root.ascHealingSummonsRules33627,
  ()=>node?require('./maul-of-the-mountain-1061.js'):root.ascMaulOfTheMountain1061,
  ()=>node?require('./trident-of-the-tides-1061.js'):root.ascTridentOfTheTides1061,
  ()=>node?require('./automatic-countermeasure-1061.js'):root.ascAutomaticCountermeasure1061);
 if(node)module.exports=api;else root.ascHeroicCharge1061=api;
})(globalThis,(world,gear,healing,maul,trident,countermeasure)=>{
 'use strict';
 const hero='Aldric',cardId='H001-020',op='HEROIC_CHARGE_1061',field='heroicCharge1061';
 const selfAttackAbility='H001-020.AldricBasicAttack',chooseAllyAbility='H001-020.ChooseAlly',allyAttackAbility='H001-020.AlliedBasicAttack';
 const cost=game=>game.leylineDiscount32517||Number(game.nextCardDiscount)>0?1:2;
 const general=unit=>Number(unit.actions||0)-Number(unit.attackOnlyActions||0);
 const isChoice=e=>e?.type==='choice'&&e.sourceId===cardId&&[selfAttackAbility,chooseAllyAbility,allyAttackAbility].includes(e.ability);
 function current(game){
  const charge=game?.enemyRules1074?.[field];
  return charge?.scope===world().scope(game)&&charge.round===game.round?charge:null;
 }
 function alliesAtOrigin(game){
  const W=world(),S=W.S,origin=W.key(S.position(game,hero));
  return W.party(game).filter(ally=>ally!==hero&&Number(S.body(game,ally)?.hp)>0&&!S.offBoard(S.body(game,ally))&&
   W.key(S.position(game,ally))===origin);
 }
 function destinations(game){
  const W=world(),origin=W.key(W.S.position(game,hero));
  return W.edges(game,origin).filter(edge=>W.openRevealedConnection(game,origin,edge.key));
 }
 function plan(game,actor,{id,cardUid,allies,destination}={},{turnHero}={}){
  const W=world(),S=W.S,price=cost(game),origin=W.key(S.position(game,hero));
  if(actor!==hero||turnHero!==hero||game.phase!=='Hero Phase'||game.campaign?.downtime||game.campaign?.campaignEnded||
     !(Number(game.hp)>0)||S.actionError(game)||current(game)||general(game)<price)
   return {error:'Play Heroic Charge during Aldric’s own turn with its general Actions available.'};
  const card=game.heroHand?.find(held=>held.id===cardId&&held.uid===cardUid);
  if(!id||typeof cardUid!=='string'||!card||!Array.isArray(allies)||allies.length>2||
     new Set(allies).size!==allies.length||allies.some(ally=>!alliesAtOrigin(game).includes(ally)))
   return {error:'Choose the held Heroic Charge card and up to two living allied Heroes in Aldric’s Location.'};
  if(!destinations(game).some(edge=>edge.key===destination))
   return {error:'Heroic Charge needs one open connected Location for all chosen Heroes.'};
  const movers=[hero,...allies],quotes=[];
  for(const [index,mover] of movers.entries()){
   const unit=S.body(game,mover),blocked=S.movementError(unit)||healing()?.moveError(game,mover);
   if(blocked)return {error:blocked};
   const quote=W.moveCost(game,mover,destination,{free:true,arrowsMove:index===0});
   if(!quote.allowed)return {error:quote.error};
   if(general(unit)-(mover===hero?price:0)<quote.cost)
    return {error:`${mover} needs ${quote.cost} additional Action for this card-granted Move.`};
   quotes.push(quote);
  }
  return {card,movers,quotes,cost:price,origin,destination};
 }
 function availableTarget(game,charge,attacker){
  const W=world(),S=W.S,b=S.body(game,attacker),weapons=gear();
  return charge.movers.includes(attacker)&&W.key(S.position(game,attacker))===charge.destination&&
   Number(b?.hp)>0&&!S.actionError(b,{duringTurn:attacker===hero})&&
   !W.wargHunterAttackBlocked(game,attacker)&&!weapons?.crossbowUnloaded(game,attacker)&&
   !weapons?.arcaneBallistaExhausted(game,attacker);
 }
 function targets(game,charge,attacker){
  const W=world();
  if(!availableTarget(game,charge,attacker))return [];
  return W.all(game).filter(row=>row.key===charge.destination&&!W.S.isConcealed(row.en));
 }
 function queue(game,charge,stage,ability,owner,prompt,options){
  const W=world();
  charge.stage=stage;
  W.state(game).pending.push({type:'choice',id:`${charge.id}:${stage}`,sourceId:cardId,sourceUid:charge.id,targetId:owner,
   ability,round:game.round,phaseToken:W.phaseToken(game),prompt,
   options:[...options.map(option=>({...option,effects:[]})),{id:'decline',label:'Decline',effects:[]}]});
 }
 function offerAttack(game,charge,attacker,available){
  charge.attacker=attacker;
  const self=attacker===hero;
  queue(game,charge,self?'self-choice':'ally-choice',self?selfAttackAbility:allyAttackAbility,attacker,
   'Heroic Charge — choose a free Basic Attack against an Enemy here, or decline.',
   available.map(row=>({id:row.uid,label:`Attack ${row.en.name}`})));
 }
 function offerAlly(game,charge){
  const W=world(),choices=charge.allies.filter(ally=>targets(game,charge,ally).length);
  if(!choices.length){delete W.state(game)[field];return}
  if(choices.length===1){offerAttack(game,charge,choices[0],targets(game,charge,choices[0]));return}
  queue(game,charge,'choose-ally',chooseAllyAbility,hero,'Heroic Charge — choose one allied Hero who may make the other Basic Attack.',
   choices.map(ally=>({id:ally,label:`Offer Attack to ${ally}`})));
 }
 function immediatePending(game){
  const W=world();
  return W.state(game).pending.some(effect=>effect.type==='immediateActivation'&&
   W.find(game,effect.targetUid||effect.sourceUid,false));
 }
 function interruptionPending(game){
  return immediatePending(game)||maul().pending(game,hero).length>0||trident().pending(game,hero).length>0||
   world().pendingArcLightning(game,hero).length>0||!!countermeasure().pendingForced(game);
 }
 function continueCharge(game,charge,next,pendingLocalActivation=false){
  if(pendingLocalActivation||interruptionPending(game)){
   Object.assign(charge,{stage:'deferred',next});
   delete charge.enemyId;
   return;
  }
  if(next==='self'){
   const self=targets(game,charge,hero);
   if(self.length){offerAttack(game,charge,hero,self);return}
  }
  offerAlly(game,charge);
 }
 function deferred(game){
  const charge=current(game);
  return charge?.stage==='deferred'?charge:null;
 }
 function resume(game,pendingLocalActivation=false){
  const charge=deferred(game);
  if(!charge||pendingLocalActivation||interruptionPending(game))return false;
  const next=charge.next;
  delete charge.next;
  continueCharge(game,charge,next);
  return true;
 }
 function applyInspired(game,mover,log){
  const S=world().S,unit=S.body(game,mover);
  if(!(Number(unit?.hp)>0))return;
  const wasPresent=S.has(unit,'Inspired')||!!unit.inspired;
  healing().grant(game,mover,'Inspired',{actor:hero,log},hero);
  S.recordTemporaryApplication(unit,'Inspired',{source:cardId,duration:'Until Aldric starts his next turn.',round:game.round,wasPresent});
 }
 function start(game,actor,cmd,{turnHero,connected=()=>true,entry,log}={}){
  const W=world(),S=W.S,payment=plan(game,actor,cmd,{turnHero});
  if(payment.error)return payment;
  const {card,cost:price,origin,destination,movers,quotes}=payment;
  game.actions-=price;game.nextCardDiscount=0;game.leylineDiscount32517=false;
  (game.heroDiscard??=[]).push(game.heroHand.splice(game.heroHand.indexOf(card),1)[0]);
  const [x,y]=destination.split(',').map(Number);
  for(const [index,mover] of movers.entries()){
   const unit=S.body(game,mover);
   unit.actions-=quotes[index].cost;unit.difficultPrepared=false;
   Object.assign(S.position(game,mover),{x,y});
  }
  const enemyEntries1074=[];
  for(const [index,mover] of movers.entries()){
   W.heroMoved(game,mover,origin,{arrowsMove:quotes[index].arrows,vanguardMove:true,log});
   enemyEntries1074.push({hero:mover,fromKey:origin,toKey:destination});
  }
  entry?.(movers,origin,destination);
  for(const mover of movers)applyInspired(game,mover,log);
  log?.('Heroic Charge moves the chosen Heroes and grants Inspired until Aldric starts his next turn.');
  const store=W.state(game),cycle=Number(store.grantPlayCycles?.[JSON.stringify(card.uid)]||0);
  const charge=store[field]={id:cmd.id,scope:W.scope(game),round:game.round,cardUid:card.uid,cost:price,cycle,
   movers,destination,allies:movers.slice(1).filter(connected)};
  continueCharge(game,charge,'self');
  return {cost:price,moved:movers,destination,enemyEntries1074,offered:!!current(game)};
 }
 function answer(game,choice,optionId){
  const W=world(),charge=current(game),store=W.state(game);
  if(!charge||choice.sourceUid!==charge.id||!isChoice(choice)||!choice.options.some(option=>option.id===optionId))return false;
  const type=choice.ability;
  if(type===chooseAllyAbility){
   if(charge.stage!=='choose-ally')return false;
   if(optionId==='decline')delete store[field];
   else {
    const available=charge.allies.includes(optionId)?targets(game,charge,optionId):[];
    if(!available.length)return false;
    offerAttack(game,charge,optionId,available);
   }
  }else{
   const self=type===selfAttackAbility,attacker=charge.attacker;
   if(charge.stage!==(self?'self-choice':'ally-choice')||choice.targetId!==attacker)return false;
   if(optionId==='decline')finishAttack(game);
   else {
    const target=targets(game,charge,attacker).find(row=>row.uid===optionId);
    if(!target)return false;
    Object.assign(charge,{stage:'attack',enemyId:target.uid});
   }
  }
  store.pending=store.pending.filter(effect=>effect!==choice);
  return true;
 }
 function finishAttack(game,pendingLocalActivation=false){
  const charge=current(game);
  if(!charge)return;
  if(charge.attacker===hero)continueCharge(game,charge,'ally',pendingLocalActivation);
  else delete world().state(game)[field];
 }
 return {hero,cardId,op,field,selfAttackAbility,chooseAllyAbility,allyAttackAbility,cost,current,isChoice,
  alliesAtOrigin,destinations,plan,targets,start,answer,finishAttack,deferred,resume};
});
