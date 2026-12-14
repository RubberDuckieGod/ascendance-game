// Browser adapters for shared status rules. Room Hero activation ticks are owned
// by the server; this adapter owns solo Hero and seeded Enemy-worker ticks.
(()=>{
'use strict';
const R=window.ascStatusRules33627;let installed=false,syncing=false;
function G(){try{return window.__ascGetGame?.()||g}catch(_){return null}}
// A bound room owns activation effects even while its socket is reconnecting.
function online(){try{return !!(mpMode==='remote'&&typeof mpRoom!=='undefined'&&mpRoom)}catch(_){return false}}
const own=(value,key)=>Object.prototype.hasOwnProperty.call(value||{},key);
const clone=value=>value==null?value:JSON.parse(JSON.stringify(value));
function roomScope(gg){return {instance:String(gg?.campaign?.instanceId32537||'legacy'),quest:String(gg?.campaign?.currentQuest||''),epoch:Number(gg?.questTransitionAuthority33626?.epoch||0)}}
function sameScope(a,b){return !!a&&!!b&&a.instance===b.instance&&a.quest===b.quest&&a.epoch===b.epoch}
function hasExposeWeaknessSource(enemy){
 const sources=enemy?.statusDurations33628?.Exposed?.sources;
 return Array.isArray(sources)&&sources.some(entry=>entry?.source==='H002-003');
}
// Activation receipts and Encounter closure are server-owned metadata. Their
// notifications must not replace unrelated callbacks that are still waiting for
// the compatibility snapshot, including the actual Hero's kill credit.
function applyRoomMetadata(message){
 if(!online()||message?.room!==mpRoom||message.type!=='STATE'||message.from!=='SERVER'||message.statusOnly33627!==true&&message.encounterClosedOnly33627!==true)return false;
 const gg=G(),source=message.data?.game;
 if(!gg||!source||!sameScope(roomScope(gg),roomScope(source)))return true;
 if(Number.isInteger(message.revision)&&message.revision<Number(mpRoomRevision||0))return true;
 if(window.ascPhaseSync33625?.suppress?.(message))return true;
 if(message.statusOnly33627===true){
  const battlefield=globalThis.ascBattlefieldSupport1071;
  if(message.boneStatusOnly1071&&battlefield){
   (gg.asc329??={}).bone=clone(source.asc329?.bone)||{};
   gg.heroCreatedPieces3294=[...(gg.heroCreatedPieces3294||[]).filter(piece=>!battlefield.isBone(piece)),...clone(battlefield.pieces(source))];
   gg.boneRetired1071=clone(source.boneRetired1071)||[];
   gg.boneServantSequence1071=source.boneServantSequence1071;
  }
  battlefield?.copyStand(source,gg);
  globalThis.ascEnemyWorld1074?.preserveFlowingArmor(source,gg);
  globalThis.ascEnemyHeroAttack1074?.preserveArcaneBallista(source,gg);
  globalThis.ascWandTimeShift1061?.preserve(source,gg);
  R.preserveSmoke?.(source,gg);
  R.preserveShamanicMarkings(source,gg);
  R.preserveHollowPressure(source,gg);
  R.preserveArmorDefense1061(source,gg);
  R.preserveShieldEscort1061(source,gg);
  globalThis.ascCloakVanish1061?.preserve(source,gg);
  globalThis.ascHealingSummonsRules33627?.preservePrayerOfShelter(source,gg);
  for(const h of gg.partyHeroes||[]){
   if(!(source.partyHeroes||[]).includes(h))continue;
   const target=R.body(gg,h),from=R.body(source,h);if(!target||!from)continue;
   const stasis=window.ascTemporalStasis1061?.field;
   if(stasis&&(own(from,stasis)||own(target,stasis))){
    if(own(from,stasis))target[stasis]=clone(from[stasis]);else delete target[stasis];
    const position=R.position(source,h);
    if(position)Object.assign(R.position(gg,h),{x:position.x,y:position.y});
    target.hp=from.hp;
   }
   for(const field of ['statusActivation33627','wildGrowthRegenerating33627','natureRenewalRound33627','statusDurations33628']){if(own(from,field))target[field]=clone(from[field]);else delete target[field]}
   if(own(source.campaign?.heroFates,h)){gg.campaign.heroFates??={};gg.campaign.heroFates[h]=clone(source.campaign.heroFates[h])}
   else if(gg.campaign?.heroFates)delete gg.campaign.heroFates[h];
  }
  for(const [key,from]of Object.entries(source.tiles||{})){
   const target=gg.tiles?.[key];if(!target||target.id!==from.id)continue;
   for(const enemy of target.enemies||[]){
    if(!enemy.roomEnemyId3301)continue;
    const canonical=(from.enemies||[]).find(current=>current.roomEnemyId3301===enemy.roomEnemyId3301);
    if(!canonical)continue;
    if(hasExposeWeaknessSource(enemy)&&!hasExposeWeaknessSource(canonical))R.expire(enemy,'source',{source:'H002-003'});
    const damage=canonical.heroDamageRecipients1061;
    if(source.round===gg.round&&damage?.round===gg.round&&Array.isArray(damage.heroes)&&damage.heroes.length){
     enemy.heroDamageRecipients1061=clone(damage);
    }
   }
   if(from.consecratedAuthority33627&&typeof from.consecratedAuthority33627==='object')for(const field of ['consecratedAuthority33627','consecratedUntilRound','consecratedBy']){if(own(from,field))target[field]=clone(from[field]);else delete target[field]}
   if(own(from,'blightHealingSuppressedRound33624'))target.blightHealingSuppressedRound33624=clone(from.blightHealingSuppressedRound33624);
  }
 }
 if(message.encounterClosedOnly33627===true){
  const authority=source.encounterCompletionAuthority33627;
  if(authority&&sameScope(authority.scope,roomScope(gg))&&authority.closed&&typeof authority.closed==='object'){
   gg.encounterCompletionAuthority33627=clone(authority);
   const token=gg.activeEncounter320?.token;
   if(typeof token==='string'&&own(authority.closed,token))gg.activeEncounter320=null;
  }
 }
 if(Number.isInteger(message.revision))mpRoomRevision=Math.max(Number(mpRoomRevision||0),message.revision);
 try{render()}catch(_){}
 return true;
}
function scope(){const gg=G();return `${gg?.campaign?.instanceId32537||''}:${gg?.campaign?.currentQuest||''}:${gg?.campaign?.day||0}:${gg?.round||1}`}
function logEvents(label,out){for(const event of out?.events||[]){if(event.kind==='damage')log(`${label} suffers ${event.amount} ${event.status} damage.`);else if(event.kind==='heal')log(`${label} recovers ${event.amount} Health from ${event.status}.`);else if(event.kind==='remove')log(`${event.status} ends on ${label}.`)}}
function ledger(){const gg=G();if(!gg)return null;const value=gg.statusHeroes33627??={};if(value.scope!==scope()){value.scope=scope();value.started={};value.ended={};value.tokens={};value.serial={};delete value.selected}return value}
function askBoneStatusChoice({victim,status,damage,options}){
 const menu=options.map(({label},index)=>`${index+1}. ${label}`).join('\n');
 const answer=prompt(`${heroDisplayName(victim)} would suffer ${damage} ${status} damage. Spend 1 saved Action and remove a Bone Servant?\n\n${menu}\nCancel to decline.`);
 return options[Number(answer)-1]?.id??'decline';
}
function boneStatusChoice(game,victim){
 return window.ascBattlefieldSupport1071?.boneStatusReaction(game,victim,({status,damage,choices})=>
  askBoneStatusChoice({victim,status,damage,options:choices}));
}
let soloBoneStartChoice=null;
function boneStartCurrent(entry){
 if(!entry||G()!==entry.game||online()||scope()!==entry.scope||entry.game.phase!=='Hero Phase'||
    controlledHero()!==entry.hero||!sameScope(roomScope(entry.game),entry.quest))return false;
 const state=ledger();
 return !state?.started?.[entry.hero]&&Number(state?.serial?.[entry.hero]||0)===entry.lastSerial;
}
function boneStartPending(){return boneStartCurrent(soloBoneStartChoice);}
function boneStatusPending(){return breakFreeStartPending()||boneStartPending()||boneEndPending();}
function boneStartAnswer(answers,{status,damage,choices}){
 const answer=answers[status];
 if(!answer||answer.damage!==damage)return undefined;
 if(!answer.selected)return null;
 return choices.find(choice=>choice.cardUid===answer.selected.cardUid&&choice.pieceId===answer.selected.pieceId)?.id;
}
function prepareBoneStart(game,hero,token,lastSerial){
 const picker=window.ascGameChoice,bones=window.ascBattlefieldSupport1071,unit=R.body(game,hero);
 let entry=soloBoneStartChoice;
 if(entry&&!boneStartCurrent(entry)){
  entry.controller?.abort();soloBoneStartChoice=entry=null;
 }
 if(entry?.opening)return {waiting:true};
 const lethalGarruk=hero==='Garruk'&&Number(unit.hp)<=3&&!window.ascTooAngryToFall1061?.priorUse?.(game)&&
  unit.hand?.some(card=>card.id==='H012-014');
 const stasis=window.ascTemporalStasis1061,returning=hero===stasis?.hero&&stasis.due?.(game,token)?.length;
 if(!picker||lethalGarruk||returning){
  soloBoneStartChoice=null;
  return {reaction:boneStatusChoice(game,hero)};
 }
 const startDamage=R.has(unit,'Bleeding')||R.has(unit,'Poisoned')||unit.statusDurations33628?.Burning?.source==='H004-006';
 if(!entry&&(!startDamage||!bones?.boneProtectionChoices(game,hero,1).length))return {};
 entry??={game,hero,lastSerial,scope:scope(),quest:roomScope(game),answers:{}};
 const random=()=>entry.random??=Math.random();
 const trial=clone(game);let hit=null;
 const probe=bones.boneStatusReaction(trial,hero,options=>{
  const answer=boneStartAnswer(entry.answers,options);
  if(answer!==undefined)return answer;
  hit??=options;return null;
 });
 R.heroStart(trial,hero,{token,random,baseActions:Number(unit.actions||3),beforeStatusDamage:probe.beforeStatusDamage});
 if(!hit){
  soloBoneStartChoice=null;
  return {random,reaction:bones.boneStatusReaction(game,hero,options=>boneStartAnswer(entry.answers,options))};
 }
 const controller=new AbortController();entry.controller=controller;entry.opening=true;soloBoneStartChoice=entry;
 const monitor=setInterval(()=>{if(!boneStartCurrent(entry))controller.abort()},50);
 void picker.choose({title:'Bone Servant protection',
  message:`${heroDisplayName(hero)} would suffer ${hit.damage} ${hit.status} damage. Spend 1 saved Action and remove a Bone Servant?`,
  options:hit.choices,cancelLabel:'Decline Bone Servant protection',signal:controller.signal}).then(id=>{
   if(boneStartCurrent(entry)&&!controller.signal.aborted){
    const selected=hit.choices.find(choice=>choice.id===id);
    entry.answers[hit.status]={damage:hit.damage,selected:selected?{cardUid:selected.cardUid,pieceId:selected.pieceId}:null};
   }
  }).catch(error=>{if(boneStartCurrent(entry))log(error.message||'The Bone Servant Reaction was interrupted.');}).finally(()=>{
   clearInterval(monitor);entry.opening=false;
   if(boneStartCurrent(entry))render();else if(soloBoneStartChoice===entry)soloBoneStartChoice=null;
  });
 return {waiting:true};
}
let soloBreakFreeStart=null;
function breakFreeStartPending(){return boneStartCurrent(soloBreakFreeStart)&&soloBreakFreeStart.cardUid===undefined;}
function breakFreeStartOptions(cards){return cards.map((card,index)=>({id:card.uid,
 label:'Play Break Free — 1 Action'+(cards.length>1?` (copy ${index+1})`:'')}));}
function prepareSoloBreakFreeStart(game,hero,lastSerial){
 if(soloBreakFreeStart&&!boneStartCurrent(soloBreakFreeStart)){
  soloBreakFreeStart.controller.abort();soloBreakFreeStart=null;
 }
 const picker=window.ascGameChoice,options=breakFreeStartOptions(window.ascHealingSummonsRules33627?.breakFreeStartCards(game,hero)||[]);
 if(!picker||!options.length)return {};
 if(soloBreakFreeStart)return {waiting:breakFreeStartPending(),cardUid:soloBreakFreeStart.cardUid};
 const controller=new AbortController(),entry={game,hero,lastSerial,scope:scope(),quest:roomScope(game),controller};
 soloBreakFreeStart=entry;
 const monitor=setInterval(()=>{if(!boneStartCurrent(entry))controller.abort()},50);
 void picker.choose({title:'Break Free',message:'Spend 1 Action to remove Stunned and continue Garruk’s turn?',
  options,cancelLabel:'Skip Stunned turn',signal:controller.signal}).then(id=>{
  if(boneStartCurrent(entry)&&!controller.signal.aborted)entry.cardUid=options.some(option=>option.id===id)?id:null;
 }).catch(()=>{if(boneStartCurrent(entry))entry.cardUid=null}).finally(()=>{
  clearInterval(monitor);
  if(boneStartCurrent(entry))render();else if(soloBreakFreeStart===entry)soloBreakFreeStart=null;
 });
 return {waiting:true};
}
function deferStunnedDraw1061(hero){
 const game=G(),unit=R.body(game,hero);
 if(online()||hero!=='Garruk'||!R.has(unit,'Stunned'))return false;
 unit.breakFreeDeferredDrawRound1061=game.round;
 return true;
}
function heroStart(h,{extra=false}={}){
 const gg=G(),state=ledger(),b=R.body(gg,h);if(!gg||!state||!b||online())return null;
 if(state.started[h]&&!extra)return null;
 const stasis=window.ascTemporalStasis1061;
 if(R.offBoard(b)&&h!==stasis?.hero)return null;
 const lastSerial=Number(state.serial[h]||0),token=`${scope()}:${h}:${lastSerial+1}`;
 const breakFree=extra?{}:prepareSoloBreakFreeStart(gg,h,lastSerial);
 if(breakFree.waiting)return breakFree;
 const bone=h==='Mordren'?{}:extra?{reaction:boneStatusChoice(gg,h)}:prepareBoneStart(gg,h,token,lastSerial);
 if(bone.waiting)return bone;
 if(!extra&&soloBreakFreeStart?.hero===h)soloBreakFreeStart=null;
 state.serial[h]=lastSerial+1;state.tokens[h]=token;state.started[h]=true;delete state.ended[h];
 stasis?.returnAtStart(gg,h,token,{draw:target=>window.drawCardsForHero?.(target,1),log});
 if(h==='Aldric'){
  globalThis.ascBattlefieldSupport1071?.expireStand(gg);
  globalThis.ascBattlefieldSupport1071?.expireHoldLine(gg);
 }
 window.ascHealingSummonsRules33627?.expireOnHeroStart?.(gg,h,{token});
 let spent=0;
 const beforeStatusDefeat=h==='Garruk'?(status,loss,remaining)=>{
  if(remaining-spent-Number(b.attackOnlyActions||0)<1)return false;
  const saved=b.actions;
  b.actions=remaining-spent;
  const protectedFromDefeat=window.ascTooAngryToFall1061?.soloChoice(gg,status,token+':start:'+status)?.(loss)===true;
  if(protectedFromDefeat)spent++;
  b.actions=saved;
  return protectedFromDefeat;
 }:undefined;
 // Before the new Action grant, Mordren can spend a retained Action to protect an ally.
 const afterStatusDamage=!extra?(status,before,after)=>window.ascCloakVanish1061?.blockedPoisonedVanish(gg,h,status,before,after,log):undefined;
 const out=R.heroStart(gg,h,{token,maxHp:heroMaxHp(h),baseActions:Number(b.actions||3),log,beforeStatusDefeat,afterStatusDamage,
  beforeStatusDamage:bone.reaction?.beforeStatusDamage,random:bone.random,breakFreeCardUid:breakFree.cardUid,onDefeat:()=>handleHeroZero(h)});
 out.actions=Math.max(0,out.actions-spent);b.actions=out.actions;logEvents(heroDisplayName(h),out);
 if(!extra&&b.breakFreeDeferredDrawRound1061===gg.round){
  delete b.breakFreeDeferredDrawRound1061;
  if(out.alive&&!out.stunned)window.drawCardsForHero?.(h,2);
 }
 if(!out.alive||out.stunned){b.actions=0;(gg.passedHeroes32521??={})[h]=true;heroEnd(h)}
 return out;
}
let soloBoneEndChoice=null;
function boneEndCurrent(entry){
 if(!entry||G()!==entry.game||online()||scope()!==entry.scope||entry.game.phase!=='Hero Phase')return false;
 const state=ledger();
 return state?.tokens?.[entry.hero]===entry.token&&!state?.ended?.[entry.hero];
}
function boneEndPending(){return boneEndCurrent(soloBoneEndChoice)&&soloBoneEndChoice.answer===undefined;}
function boneEndOpportunity(game,hero,token){
 const bones=window.ascBattlefieldSupport1071;
 if(!R.has(R.body(game,hero),'Burning')||!bones?.boneProtectionChoices(game,hero,1).length)return null;
 const trial=clone(game);let hit=null;
 const probe=bones.boneStatusReaction(trial,hero,options=>{hit=options;return null;});
 R.heroEnd(trial,hero,{token,beforeStatusDamage:probe.beforeStatusDamage});
 return hit;
}
function prepareBoneEnd(game,hero,token){
 let pending=soloBoneEndChoice;
 if(pending&&!boneEndCurrent(pending)){
  pending.controller.abort();soloBoneEndChoice=pending=null;
 }
 if(pending&&(pending.answer===undefined||pending.hero!==hero))return {waiting:pending};
 if(pending)soloBoneEndChoice=null;
 const hit=boneEndOpportunity(game,hero,token);
 if(!hit)return {};
 if(pending){
  const {answer}=pending;
  const selected=answer&&hit.choices.find(choice=>choice.cardUid===answer.cardUid&&choice.pieceId===answer.pieceId);
  if(answer===null||selected)return {reaction:window.ascBattlefieldSupport1071.boneStatusReaction(game,hero,()=>selected?.id)};
 }
 const picker=window.ascGameChoice;
 if(!picker)return {};
 const controller=new AbortController();
 const entry={game,hero,token,scope:scope(),controller};soloBoneEndChoice=entry;
 const monitor=setInterval(()=>{if(!boneEndCurrent(entry))controller.abort()},50);
 entry.promise=picker.choose({title:'Bone Servant protection',
  message:`${heroDisplayName(hero)} would suffer ${hit.damage} ${hit.status} damage. Spend 1 saved Action and remove a Bone Servant?`,
  options:hit.choices,cancelLabel:'Decline Bone Servant protection',signal:controller.signal}).then(id=>{
   if(!boneEndCurrent(entry)||controller.signal.aborted)return false;
   entry.answer=hit.choices.find(choice=>choice.id===id)??null;
   return true;
  }).catch(error=>{
   if(boneEndCurrent(entry))log(error.message||'The Bone Servant Reaction was interrupted.');
   return false;
  }).finally(()=>{
   clearInterval(monitor);
   if(entry.answer===undefined&&soloBoneEndChoice===entry)soloBoneEndChoice=null;
   if(boneEndCurrent(entry))setTimeout(()=>{if(boneEndCurrent(entry))render()},0);
  });
 return {waiting:entry};
}
function heroEnd(h,offerTimeShift=true){
 const gg=G(),state=ledger(),b=R.body(gg,h);if(!state?.started?.[h]||state.ended[h]||!b||online())return null;
 const token=state.tokens[h],bone=prepareBoneEnd(gg,h,token);
 if(bone.waiting)return bone;
 state.ended[h]=true;
 const beforeStatusDefeat=h==='Garruk'?(status,loss)=>window.ascTooAngryToFall1061?.soloChoice(gg,status,token+':end:'+status)?.(loss):undefined;
 const out=R.heroEnd(gg,h,{token,log,beforeStatusDefeat,
  beforeStatusDamage:bone.reaction?.beforeStatusDamage,onDefeat:()=>handleHeroZero(h)});
 window.ascMechanicsRules33621?.expireDeathPatience?.(gg,h);
 window.ascMechanicsRules33621?.expireSacrificialPower?.(gg,h);
 window.ascWhetstone1061?.expire(gg,h);
 logEvents(heroDisplayName(h),out);if(!out.alive)b.actions=0;
 if(offerTimeShift&&!out.duplicate)window.ascWandTimeShift1061?.afterTurn(gg,h,token);
 return out;
}
function syncSolo(){
 const gg=G();if(syncing||online()||!gg||gg.phase!=='Hero Phase'||gg.campaign?.downtime||boneEndPending())return;
 syncing=true;try{const h=controlledHero();if((gg.partyHeroes||[]).includes(h)){
  const state=ledger();if(state.selected&&state.selected!==h)R.expireSmoke?.(gg,state.selected);state.selected=h;
  if(heroStart(h)?.waiting)return;
  const b=R.body(gg,h);
  if(R.has(b,'Stunned')&&!state.ended[h]){b.actions=0;(gg.passedHeroes32521??={})[h]=true;heroEnd(h)}
  else if(window.ascTwinfangFlurry1061?.pending(gg,h)||typeof pSearch!=='undefined'&&pSearch?.hero===h&&pSearch.card?.id==='SD059')return;
  else if(Number(b?.actions)<=0&&!state.ended[h]&&!window.ascHealingSummonsRules33627?.innerFocusKeepsTurn1061(gg,h)&&!window.legacyAttackFollowUpHeld1061?.(h)&&!window.ascLevel3360?.localNoWitnessesPending?.(gg,h)&&!window.ascEnemyRuntime1074?.soloDeathPatienceAttackPending?.(h)&&!window.ascTridentOfTheTides1061?.pending(gg).length&&!window.ascHealingSummonsRules33627?.hasPending(gg,h)&&!window.ascQuickStrike1061?.moves(gg,h).length&&!window.ascWorldTreeBow1061?.pending(gg,h)&&!window.ascGarrukRecklessMomentum1061?.pending(gg,h)&&!window.ascGarrukTitan1061?.pending(gg,h)&&!window.ascGarrukRampage1061?.current(gg,h)&&!window.ascAldricDrivingAssault1061?.current(gg,h))heroEnd(h);
 }}finally{syncing=false}
}
function beforeRoundEnd(){
 if(online()||G()?.phase!=='Hero Phase')return;
 if(breakFreeStartPending()||boneStartPending()||partyHeroes().some(hero=>window.ascTwinfangFlurry1061?.pending(G(),hero)))return true;
 const timeShiftWaiting=()=>partyHeroes().some(owner=>window.ascWandTimeShift1061?.pending(G(),owner));
 if(timeShiftWaiting())return true;
 if(boneEndCurrent(soloBoneEndChoice)){
  const end=heroEnd(soloBoneEndChoice.hero);
  if(end?.waiting)return end.waiting;
 }
 // Ending the round finalizes real activations only. Selecting another Hero is
 // what starts that Hero's activation; a round boundary must not invent one.
 for(const h of partyHeroes()){
  if(timeShiftWaiting())return true;
  const end=heroEnd(h);
  if(end?.waiting)return end.waiting;
 }
 return timeShiftWaiting();
}
function enemyStart(en,p){
 const gg=G();en.statusEnemyToken33627=`${scope()}:enemy:${en.statusEnemySerial33627=Number(en.statusEnemySerial33627||0)+1}`;
 const hpBefore=Number(en.hp);
 const out=R.start(en,{token:en.statusEnemyToken33627,maxHp:en.max||en.maxHp});logEvents(en.name,out);if(out.alive&&!out.stunned&&R.has(en,'Knocked Down')&&R.remove(en,'Knocked Down')){out.removedStatus='Knocked Down';out.standing=true}
 if(!out.alive){
  window.ascQ004ScoutJournal1061?.recordChiefDefeat(gg,en,{hpBefore});
  const ref=findE(en)||p;
  if(hpBefore>0&&ref&&!online())window.ascMechanicsRules33621?.resolveDeathPatience?.(gg,`${ref.x},${ref.y}`);
  if(ref?.t)ref.t.enemies=(ref.t.enemies||[]).filter(e=>e!==en);
  log(`${en.name} is Defeated by a start-of-activation status.`);
 }
 return out;
}
function enemyEnd(en,p){
 if(!en.statusEnemyToken33627)return;
 const hpBefore=Number(en.hp);
 const out=R.end(en,{token:en.statusEnemyToken33627,removeStatus:status=>removeCond(en,status)});logEvents(en.name,out);
 window.ascEnemyWorld1074?.expireNextEnemyActivationEffects(G(),en);
 if(hasCond(en,'Slowed')&&en.slowedUntilActivation){removeCond(en,'Slowed');delete en.slowedUntilActivation}
 // Rooted persists unless its source explicitly limits it to this activation.
 if(R.has(en,'Rooted')&&en.rootedUntilActivation33627){removeCond(en,'Rooted');delete en.rootedUntilActivation33627}
 if(!out.alive){
  window.ascQ004ScoutJournal1061?.recordChiefDefeat(G(),en,{hpBefore});
  const ref=findE(en)||p;
  if(hpBefore>0&&ref&&!online())window.ascMechanicsRules33621?.resolveDeathPatience?.(G(),`${ref.x},${ref.y}`);
  if(hpBefore>0&&ref&&out.events.some(event=>event.status==='Burning'&&event.kind==='damage'))
   window.ascEnemyRuntime1074?.recordImmediatePatienceDefeat?.(en,`${ref.x},${ref.y}`,hpBefore,'Burning');
  if(ref?.t)ref.t.enemies=(ref.t.enemies||[]).filter(e=>e!==en);
  log(`${en.name} is Defeated by an end-of-activation status.`);
 }
 return out;
}
function deny(h,movement=false){if(boneStatusPending())return true;const b=R.body(G(),h),error=movement?R.movementError(b):R.actionError(b,{duringTurn:online()?window.ascRoomTurn33618?.state?.()?.turnHero===h:G()?.phase==='Hero Phase'&&controlledHero()===h});if(error){log(error);return true}return false}
function wrap(name,hero,movement=false){const old=window[name];if(typeof old!=='function')return;window[name]=function(){const h=typeof hero==='function'?hero(...arguments):hero;if(deny(h,movement))return false;return old.apply(this,arguments)}}
function install(){
 if(installed)return;if(!R||!window.ascMechanics33621||!window.ascPhaseSync33625?.ready()){setTimeout(install,20);return}installed=true;
 if(typeof STATUS_RULES!=='undefined')Object.assign(STATUS_RULES,R.TEXT);
 if(typeof WORKBOOK_DATABASE!=='undefined'){const row=WORKBOOK_DATABASE['Status Effects']?.find(row=>row.Name==='Bleeding');if(row)row.Effect='Suffer 1 damage at the start of your activation.'}
 const receive=window.mpHandleMessage,answeredOffers=new Map();
 let pendingStatusChoice=null;
 function choiceScope(){
  const game=G();
  return JSON.stringify([mpRoom,controlledHero(),roomScope(game),game?.campaign?.day,game?.round]);
 }
 function currentChoice(entry){
  return !entry.controller.signal.aborted&&online()&&mpSocket===entry.socket&&entry.socket.readyState===1&&entry.scope===choiceScope();
 }
 function abortStaleChoice(){
  if(pendingStatusChoice&&!currentChoice(pendingStatusChoice))pendingStatusChoice.controller.abort();
 }
 function offerStatusChoice(id,commandId,pick,reply){
  const picker=window.ascGameChoice,socket=typeof mpSocket==='undefined'?null:mpSocket;
  if(!picker||!online()||socket?.readyState!==1)return;
  const scope=choiceScope(),key=JSON.stringify([scope,id]);
  if(pendingStatusChoice?.key===key&&pendingStatusChoice.socket===socket&&!pendingStatusChoice.controller.signal.aborted)return;
  pendingStatusChoice?.controller.abort();
  const controller=new AbortController(),entry={id,commandId,key,scope,socket,controller};
  const disconnected=()=>controller.abort();
  pendingStatusChoice=entry;
  socket.addEventListener('close',disconnected,{once:true});
  queueMicrotask(async()=>{
   try{
    if(!currentChoice(entry))return;
    const answer=answeredOffers.has(key)?answeredOffers.get(key):await pick(picker,controller.signal);
    if(!currentChoice(entry))return;
    answeredOffers.set(key,answer);
    while(answeredOffers.size>16)answeredOffers.delete(answeredOffers.keys().next().value);
    reply(answer);
   }catch(error){
    if(currentChoice(entry))log(error.message||'The status reaction could not be submitted.');
   }finally{
    socket.removeEventListener('close',disconnected);
    if(pendingStatusChoice===entry)pendingStatusChoice=null;
   }
  });
 }
 window.mpHandleMessage=function(message){
  abortStaleChoice();
  if(message?.from==='SERVER'&&message.room===mpRoom){
   const active=pendingStatusChoice;
   if(message.type==='TEMPORAL_STASIS_ORB_WAIT1061'){
    window.ascMechanics33621?.extraTurnAwaitingReaction1061(message.data?.commandId);
    return;
   }
   if(message.type==='TEMPORAL_STASIS_HERO_CLAIM_OFFER1061'&&controlledHero()==='Vaelis'){
    const {requestId,commandId,target,cost}=message.data||{};
    if(!requestId||!commandId||!target||!Number.isSafeInteger(cost))return;
    offerStatusChoice(requestId,null,(picker,signal)=>picker.confirm({title:'Temporal Stasis',
     message:`Fire Bomb would defeat ${heroDisplayName(target)}.`,
     acceptLabel:`Play Temporal Stasis (${cost} Action${cost===1?'':'s'})`,declineLabel:'Decline Reaction',signal}),
    accept=>mpSend('TEMPORAL_STASIS_HERO_CLAIM_ANSWER1061',{requestId,commandId,accept}));
    return;
   }
   if(message.type==='TEMPORAL_STASIS_HERO_CLAIM_REJECTED1061'){
    if(message.data?.retry){
     answeredOffers.delete(JSON.stringify([choiceScope(),message.data.id]));
     if(active?.id===message.data.id){active.controller.abort();pendingStatusChoice=null;}
    }
    log(message.data?.reason||'The Temporal Stasis Reaction was rejected.');
    return;
   }
   if(active&&(active.commandId?message.data?.id===active.commandId&&/^(TURN|MECHANICS)_COMMAND_(ACK|REJECTED)$/.test(message.type):
      message.data?.id===active.id&&/^BONE_END_STATUS_CHOICE_(ACK|REJECTED)1071$/.test(message.type)))active.controller.abort();
   if(message.type==='BONE_END_STATUS_OFFER1071'&&controlledHero()==='Mordren'){
    const offer=message.data;
    if(!offer?.id||!Array.isArray(offer.options)||!offer.options.length)return;
    offerStatusChoice(offer.id,null,(picker,signal)=>picker.choose({title:'Bone Servant protection',
     message:`${heroDisplayName(offer.victim)} would suffer ${offer.damage} ${offer.status} damage. Spend 1 saved Action and remove a Bone Servant?`,
     options:offer.options,cancelLabel:'Decline Bone Servant protection',signal}),
    optionId=>mpSend('BONE_END_STATUS_CHOICE1071',{id:offer.id,optionId:offer.options.some(option=>option.id===optionId)?optionId:'decline'}));
    return;
   }
   if(message.type==='BONE_END_STATUS_RESUME1071'&&message.data?.command?.hero===controlledHero()){
    mpSend('TURN_COMMAND',message.data.command);return;
   }
   if(message.type==='BONE_END_STATUS_CHOICE_REJECTED1071'){
    log(message.data?.reason||'The Bone Servant Reaction was rejected.');return;
   }
  }
  if(message?.type==='GARRUK_BREAK_FREE_START_OFFER1061'&&message.from==='SERVER'&&message.room===mpRoom&&controlledHero()==='Garruk'){
   const {requestId,command,options}=message.data||{};
   if(!requestId||!command?.id||!Array.isArray(options)||!options.length)return;
   offerStatusChoice(requestId,command.id,(picker,signal)=>picker.choose({title:'Break Free',
    message:'Spend 1 Action to remove Stunned and continue Garruk’s turn?',options,cancelLabel:'Skip Stunned turn',signal}),
   cardUid=>mpSend('TURN_COMMAND',{...command,breakFreeStart1061:{requestId,cardUid:options.some(option=>option.id===cardUid)?cardUid:null}}));
   return;
  }
  if(message?.type==='GARRUK_STATUS_OFFER1061'&&message.from==='SERVER'&&message.room===mpRoom&&controlledHero()==='Garruk'){
   const {requestId,source,command,extraTurnSource}=message.data||{};
   if(!requestId||!command?.id)return;
   if(extraTurnSource==='LT150')window.ascMechanics33621?.extraTurnAwaitingReaction1061(command.id);
   offerStatusChoice(requestId,command.id,(picker,signal)=>picker.confirm({title:'Too Angry to Fall',
    message:`${source} would reduce Garruk to 0 Health. Spend 1 Action to remain at 1 Health?`,
    acceptLabel:'Play Too Angry to Fall',declineLabel:'Decline Too Angry to Fall',signal}),
   accept=>mpSend(extraTurnSource?'MECHANICS_COMMAND':'TURN_COMMAND',{...command,garrukStatusChoice1061:{requestId,accept}}));
   return;
  }
  if(applyRoomMetadata(message))return;
  const result=receive.apply(this,arguments);abortStaleChoice();return result;
 };
 const init0=window.init;window.init=function(){const out=init0.apply(this,arguments);if(!online()){delete G().statusHeroes33627;syncSolo()}return out};
 const max0=window.heroMaxHp;if(typeof max0==='function')window.heroMaxHp=function(h){const base=Number(max0.apply(this,arguments));return R.woundActive(G(),h)?Math.max(1,base-1):base};
 const render0=window.render;window.render=function(){abortStaleChoice();if(!online())R.woundReconcile(G());syncSolo();return render0.apply(this,arguments)};
 const end0=window.endTurn;window.endTurn=async function(){
  const gg=G(),round=gg?.round;
  let held=beforeRoundEnd();
  while(held?.promise){
   if(!await held.promise||G()!==gg||gg.round!==round)return;
   held=beforeRoundEnd();
  }
  if(held){render();return}
  const out=await end0.apply(this,arguments);
  if(G()===gg&&Number(gg.round)>Number(round)){
   R.expireRound(gg,round);
   for(const hero of gg.partyHeroes||[]){const unit=R.body(gg,hero);if(R.offBoard(unit))unit.actions=0;}
  }
  syncSolo();return out;
 };
 const pass0=window.passHero32521;
 window.passHero32521=function(){
  if(online())return pass0.apply(this,arguments);
  if(breakFreeStartPending()||boneStartPending())return false;
  const game=G(),hero=controlledHero(),shift=window.ascWandTimeShift1061;
  if(window.ascTwinfangFlurry1061?.pending(game,hero)||window.ascTridentOfTheTides1061?.pending(game).length||window.ascGarrukRecklessMomentum1061?.pending(game,hero)||window.ascGarrukTitan1061?.pending(game,hero)||
     window.ascGarrukRampage1061?.current(game,hero)||partyHeroes().some(owner=>shift?.pending(game,owner)))return;
  const wasPassed=game?.passedHeroes32521?.[hero],end=heroEnd(hero,false);
  if(end?.waiting){
   const entry=end.waiting;
   if(!entry.resumePass){
    entry.resumePass=true;const args=[...arguments];
    void entry.promise.then(ready=>{if(ready&&boneEndCurrent(entry)&&controlledHero()===hero)window.passHero32521.apply(this,args)});
   }
   return false;
  }
  const result=pass0.apply(this,arguments);
  if(!wasPassed&&end&&!end.duplicate&&G()===game&&game.passedHeroes32521?.[hero]&&shift?.afterTurn(game,hero,ledger()?.tokens[hero])){
   render();mpScheduleState();
  }
  return result;
 };
 for(const name of ['attack','explore','search','playExtraCard'])wrap(name,()=>controlledHero());
 for(const [name,h]of [['playHandCard','Aldric'],['playLyraCard','Lyra'],['playSeraphineCard','Seraphine'],['spendLyraReaction','Lyra'],['spendSeraphineReaction','Seraphine']])wrap(name,h);
 wrap('heroBasicAttackFor',h=>h);
 wrap('spendExtraReaction',h=>h);wrap('spendHeroActions',h=>h);
 for(const [name,h]of [['move','Aldric'],['moveLyra','Lyra'],['moveSeraphine','Seraphine'],['runtimeHeroMove',()=>controlledHero()]])wrap(name,h,true);
 const entry0=window.enterHeroLocation;if(typeof entry0==='function')window.enterHeroLocation=function(h,x,y,label='Move'){const forced=/push|pull|forced|knockback|enemy/i.test(String(label));if(R.offBoard(R.body(G(),h))||!forced&&deny(h,true))return false;return entry0.apply(this,arguments)};
 const remove0=window.removeHeroCondition;if(typeof remove0==='function')window.removeHeroCondition=function(h,status){const out=remove0.apply(this,arguments);if(status==='Regenerating'&&!R.has(R.body(G(),h),'Regenerating'))delete R.body(G(),h).wildGrowthRegenerating33627;return out};
 const reaction0=window.runtimeHeroReactionWindow;if(typeof reaction0==='function')window.runtimeHeroReactionWindow=async function(en,target){if(deny(target?.id))return {};return reaction0.apply(this,arguments)};
 const gainHero=window.addHeroCondition;if(typeof gainHero==='function')window.addHeroCondition=function(h,status){
  status=R.name(status);const game=G(),pressure=!online()&&R.pendingHollowPressure(game,h,status)&&!R.beneficialStatuses(R.body(game,h)).includes(status),out=R.application(R.body(game,h),status,{game,hero:h,rollSanctified:!online(),
   deferShamanicMarkings:online()&&!window.ascRoomTurn33618?.state()?.resolving});if(!out.allowed){log(`${heroDisplayName(h)} ignores ${R.name(status)} because of ${out.blockedBy}.`);render();return false}const args=[...arguments];args[1]=status;const value=gainHero.apply(this,args);if(R.has(R.body(game,h),status)){R.recordApplication(R.body(game,h),status,{round:game.round});if(!online()){R.eclipseCheck(game,h,status);if(pressure)R.hollowPressure(game,h,status,{log})}}return value;
 };
 const gainEnemy=window.addCond;if(typeof gainEnemy==='function')window.addCond=function(en,status,cardId){
  status=R.name(status);
  const out=R.application(en,status,{rollSanctified:!online()});
  if(!out.allowed){log(`${en.name} ignores ${status} because of ${out.blockedBy}.`);render();return false}
  const wasPresent=R.has(en,status),result=gainEnemy.call(this,en,status);
  if(R.has(en,status)){
   const round=G().round;
   if(R.printedAttackStatus(cardId)===status)R.recordPrintedAttackStatus(en,cardId,{round,wasPresent});
   else R.recordApplication(en,status,{round});
  }
  return result;
 };
 const healBefore=window.healHeroBy;if(typeof healBefore==='function')window.healHeroBy=function(h,n,label){const unit=R.body(G(),h);return unit?R.withRecovery(unit,()=>healBefore.call(this,h,n,label)):0};
 const searchStateBefore=window.searchHeroState;if(typeof searchStateBefore==='function')window.searchHeroState=function(h){const out=searchStateBefore.apply(this,arguments);if(h==='Aldric'&&out)Object.defineProperty(out,'conditions',{configurable:true,enumerable:true,get:()=>G().conditions||(G().conditions=[]),set:value=>{G().conditions=value}});return out};
 const freeMoveBefore=window.heroMayMoveFree33621;if(typeof freeMoveBefore==='function')window.heroMayMoveFree33621=function(h){if(R.has(R.body(G(),h),'Suppressed')){log('Suppressed Heroes cannot gain a free Move.');return false}return freeMoveBefore.apply(this,arguments)};
 const weaponIds33628=new Set(["EQ001","EQ002","EQ003","EQ004","EQ005","EQ006","EQ007","EQ008","EQ009","EQ010","EQ011","EQ012","EQ013","EQ014","EQ015","EQ016","EQ017","EQ018","EQ019","EQ020","EQ021","EQ022","EQ023","EQ024","EQ025","EQ026","EQ027","EQ028","EQ029","EQ030","EQ031","EQ032","EQ033","EQ034","EQ035","EQ036","EQ037","EQ038","EQ039","EQ040","EQ041","EQ042","EQ043","EQ044","EQ045","EQ046","EQ047","EQ048","EQ049","EQ050","EQ051","EQ052","EQ053","EQ054","EQ055","EQ056","EQ057","EQ058","EQ059","EQ060","EQ061","EQ062","EQ063","EQ064","EQ065","EQ066","EQ067","EQ068","EQ069","EQ070","EQ071","EQ072","EQ073","EQ074","EQ075","EQ076","EQ111","EQ112","EQ113","EQ114","EQ115","EQ116","EQ117","EQ118","EQ119","EQ120","EQ121","EQ122","EQ123","EQ124","EQ125","EQ126","EQ127","EQ128","EQ129","EQ130","EQ131","EQ132","EQ133","EQ134"]);
 const disarmedWeapon=(h,id)=>weaponIds33628.has(id)&&R.has(R.body(G(),h),'Disarmed');
 const definitionsBefore=window.equippedDefinitions;if(typeof definitionsBefore==='function')window.equippedDefinitions=function(h){return definitionsBefore.apply(this,arguments).filter(item=>!disarmedWeapon(h,item.id))};
 const equippedBefore=window.heroHasEquipped;if(typeof equippedBefore==='function')window.heroHasEquipped=function(h,id){return !disarmedWeapon(h,id)&&equippedBefore.apply(this,arguments)};
 const weaponBefore=window.heroWeaponDef;if(typeof weaponBefore==='function')window.heroWeaponDef=function(h){return R.has(R.body(G(),h),'Disarmed')?null:weaponBefore.apply(this,arguments)};
 const rangeBefore=window.equipmentRange;if(typeof rangeBefore==='function')window.equipmentRange=function(h){return R.has(R.body(G(),h),'Disarmed')?0:rangeBefore.apply(this,arguments)};
 // Shared stat consumers cover the four Hero storage layouts and Enemy stats.
 // Keep the legacy Inspired flag compatible without adding its bonus twice.
 for(const [name,who]of [['aldricBaseAttackValue','Aldric'],['lyraBaseAttackValue','Lyra'],['seraphineBaseAttackValue','Seraphine'],['extraBaseAttack',null]]){
  const old=window[name];if(typeof old!=='function')continue;
  window[name]=function(h){const hero=who||h,b=R.body(G(),hero);let delta=R.attackModifier(b);
   if(hero==='Aldric'){delta-=Number(R.has(b,'Weakened'));if(R.has(b,'Inspired')&&!b.inspired)delta++}
   if(hero==='Seraphine')delta-=Number(R.has(b,'Weakened'));
   return Number(old.apply(this,arguments)||0)+delta;
  };
 }
 for(const [name,who]of [['aldricArmor','Aldric'],['lyraArmor','Lyra'],['seraphineArmor','Seraphine'],['extraArmor',null]]){
  const old=window[name];if(typeof old!=='function')continue;
  window[name]=function(h){const hero=who||h,printed=globalThis.ascHeroStats33628?.get(hero,Number(G()?.levels?.[hero]||1))?.armor;return R.armorValue(R.body(G(),hero),old.apply(this,arguments),{printedArmor:printed==null?undefined:printed+Number(window.equipmentArmor?.(hero)||0)})};
 }
 const enemyAttack=window.effAttack;if(typeof enemyAttack==='function')window.effAttack=function(en){return Math.max(0,Number(enemyAttack.apply(this,arguments)||0)+R.attackModifier(en)+Number(en?.encounterFirstAttack1070||0))};
 const enemyArmor=window.effArmor;if(typeof enemyArmor==='function')window.effArmor=function(en){
  let armor=enemyArmor.apply(this,arguments);const ref=window.findE?.(en),id=window.enemyId322?.(en);
  if(id==='E018'&&(ref?.t?.enemies||[]).some(other=>other!==en&&other.hp>0&&(/\b(?:leader|boss)\b/i.test([other.traits,other.enemyType,other.type].flat().join(' '))||/^(?:Boss|Leader)$/i.test(other.difficulty||''))))armor++;
  if(en.forestArmorRound33628===G()?.round&&en.forestArmorPhase33628===G()?.phase)armor++;
  return R.armorValue(en,armor);
 };
 const removeEnemyBefore=window.removeCond;if(typeof removeEnemyBefore==='function')window.removeCond=function(en,status){status=R.name(status);const out=removeEnemyBefore.call(this,en,status);R.remove(en,status);return out};
 const removeHeroBefore=window.removeHeroCondition;if(typeof removeHeroBefore==='function')window.removeHeroCondition=function(h,status){status=R.name(status);const out=removeHeroBefore.call(this,h,status);R.remove(R.body(G(),h),status);return out};
 // These low-level readers have no mutation or timing semantics.
 window.heroHasCondition=(h,status)=>R.has(R.body(G(),h),status);
 window.hasCond=(unit,status)=>R.has(unit,status);window.heroHasCond=(unit,status)=>R.has(unit,status);
 const conditionHtml=window.enemyConditionHtml;if(typeof conditionHtml==='function')window.enemyConditionHtml=function(list){return conditionHtml.call(this,(list||[]).map(R.name).filter(n=>typeof n==='string'))};
 syncSolo();
}
window.ascStatus33627={ready:()=>installed,rules:R,heroStart,heroEnd,boneStatusPending,boneEndPending,deferStunnedDraw1061,syncSolo,beforeRoundEnd,enemyStart,enemyEnd,deny,applyRoomMetadata};
install();
})();

/* v10.81 — Read-only status inspector. Uses the same rules and definitions as
 * the activation engine; never modifies a Hero, Enemy, turn or room. */
(()=>{
'use strict';
const R=window.ascStatusRules33627,by=id=>document.getElementById(id);
if(!R||window.ascStatusInfo1081||typeof document==='undefined'||!document.head||typeof window.addEventListener!=='function')return;
// SE103 was added in v10.55 and is present in the v10.59 workbook. Include its
// printed reference here without modifying the separate status timing engine.
const supplemental={ 'Status ID':'SE103',Name:'Invisible',Type:'Beneficial',Category:'Targeting',Effect:'Enemy Behavior Profiles ignore you when choosing a target unless you are their only legal target or an effect explicitly allows them to target Invisible units. Invisible is distinct from Hidden and Stealth.',Duration:'Until immediately after you perform an Attack, its source expires, or another effect removes it.',Removal:'Remove immediately after you perform an Attack unless the granting effect explicitly says otherwise.',Stacks:'No'};
const catalog=[...R.definitions.rows,...(R.definitions.byName.Invisible?[]:[supplemental])];
const clean=v=>String(v??'').trim(),canonical=v=>clean(v)==='SE103'?'Invisible':R.name(clean(v).replace(/\s+\(.*$/,''))||clean(v);
const definition=v=>R.definitions.byName[canonical(v)]||(canonical(v)==='Invisible'?supplemental:null);
const lookup=(v,unit=null,detail='')=>{
 const n=canonical(v),d=definition(n),meta=unit?.statusDurations33628?.[n],sources=Array.isArray(meta?.sources)?meta.sources:[];
 let legacy='';try{legacy=typeof STATUS_RULES!=='undefined'?STATUS_RULES[n]||'':''}catch(_){}
 const durations=[...new Set((sources.length?sources:[meta]).map(s=>clean(s?.duration)).filter(Boolean))];
 if(sources.some(s=>s.firstVisitLocation1061)&&durations.length)durations.push('This location-bound grant also ends when its recipient leaves that Location.');
 return {name:n,id:d?.['Status ID']||'',type:d?.Type||'Ongoing effect',category:d?.Category||'',effect:R.TEXT[n]||d?.Effect||clean(detail)||legacy||'No authored rule is available for this effect.',duration:d?.Duration||'',removal:d?.Removal||'',stacks:d?.Stacks||'',activeDurations:durations,round:Number(meta?.round)>0?Number(meta.round):null,known:!!d};
};
let dialog=null,opener=null,anchor=null;
function statusAnchor1089(el,name,owner){
 const surface=el?.closest?.('#phonePartyGrid1074,#phoneEnemies1074,#combatHud32920,#enemyPanel,#heroSummaryStatuses,#partyPanel,#board');
 const actor=el?.closest?.('.phoneActorWrap1081');
 return {name,owner,surface:surface?.id||'',hero:actor?.dataset.phoneHeroOwner1081||'',enemy:actor?.querySelector('[data-phone-enemy]')?.dataset.phoneEnemy||''};
}
function restoreStatusFocus1089(old,a){
 const visible=e=>e?.isConnected&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'&&!e.closest('[inert]');
 if(visible(old)){old.focus({preventScroll:true});return;}
 if(!a)return;
 const root=a.surface?by(a.surface):document;if(!root)return;
 const next=[...root.querySelectorAll('[data-status-info1081],.statusHover,.enemyCondHover')].find(e=>{
  if(!visible(e)||canonical(e.dataset.statusInfo1081||e.dataset.status||e.dataset.enemyCond||e.textContent)!==a.name||ownerOf(e).owner!==a.owner)return false;
  const row=e.closest('.phoneActorWrap1081');
  return (!a.hero||row?.dataset.phoneHeroOwner1081===a.hero)&&(!a.enemy||row?.querySelector('[data-phone-enemy]')?.dataset.phoneEnemy===a.enemy);
 });
 next?.focus({preventScroll:true});
}
const style=document.createElement('style');style.id='statusInfoStyle1081';
style.textContent=`
 #statusInfo1081{box-sizing:border-box;width:min(460px,calc(100% - 24px));max-height:min(80dvh,700px);margin:auto;padding:0;border:1px solid #a08a58;border-radius:12px;background:#172127;color:#eee6d7;font:14px/1.5 system-ui,sans-serif;box-shadow:0 14px 50px #0009;overflow:auto}
 #statusInfo1081::backdrop{background:#060b10b8}
 #statusInfo1081 header{display:flex;align-items:flex-start;gap:12px;justify-content:space-between;padding:16px;border-bottom:1px solid #615b49}
 #statusInfo1081 h2{margin:0;font:700 24px/1.2 Georgia,serif;color:#f4ddb1;overflow-wrap:anywhere}
 #statusInfo1081 .statusInfoMeta1081{font-size:11px;letter-spacing:.07em;color:#c9baa0;margin-top:4px}
 #statusInfo1081 .statusInfoOwner1081{font-size:13px;color:#b7c9c5;margin-top:5px}
 #statusInfo1081 button{min-width:48px;min-height:44px;background:#2b3a41;border:1px solid #77877e;border-radius:7px;color:#f2e9d9;padding:6px 12px;font:600 13px system-ui}
 #statusInfo1081 .statusInfoBody1081{padding:12px 16px 17px;display:grid;gap:12px}
 #statusInfo1081 section{display:grid;gap:3px;min-width:0}
 #statusInfo1081 h3{margin:0;font:600 12px system-ui;color:#dbbf85;text-transform:uppercase;letter-spacing:.04em}
 #statusInfo1081 p{margin:0;color:#e1e7e4;overflow-wrap:anywhere;white-space:pre-line}
 .statusHover,.enemyCondHover,[data-status-info1081]{cursor:pointer!important}
 .statusHover:focus-visible,.enemyCondHover:focus-visible,[data-status-info1081]:focus-visible{outline:2px solid #e4c77c;outline-offset:2px}
 .statusInfoChips1081{display:flex;flex-wrap:wrap;align-items:center;gap:4px;min-width:0;margin:3px 0}
 .statusInfoChips1081[hidden]{display:none!important}
 .statusInfoChips1081 button{font:600 11px/1.3 system-ui!important;min-height:32px;padding:4px 7px;border:1px solid #637c7e;border-radius:7px;background:#203039;color:#c8e0df;white-space:normal;overflow-wrap:anywhere;text-align:center;letter-spacing:0;text-transform:none}
 .statusInfoChips1081 button[data-status-type="Harmful"]{background:#3c2628;border-color:#986467;color:#f4c4be}
 .statusInfoChips1081 button[data-status-type="Beneficial"]{background:#243a32;border-color:#638c72;color:#c7efd4}
 #ascPhone1074 .phoneActorWrap1081{display:flex;flex-direction:column;min-width:0;gap:2px}
 #ascPhone1074 .phoneActorWrap1081>.phoneHero1074,#ascPhone1074 .phoneActorWrap1081>.phoneEnemy1074{width:100%;flex:1}
 #ascPhone1074 .statusInfoChips1081{margin:0 0 3px;padding:0 2px}
 #ascPhone1074 .statusInfoChips1081 button{min-height:44px;min-width:44px;flex:0 1 auto}
 #combatHud32920 .statusInfoChips1081 button{min-height:25px;font-size:10px!important;padding:3px 5px}
 `;document.head.appendChild(style);
function currentGame(){try{return window.__ascGetGame?.()||g}catch(_){return null}}
function unitName(hero){try{return heroDisplayName(hero)||hero}catch(_){return hero}}
function ownerOf(el){
 const h=el.closest('[data-phone-hero-owner1081],[data-status-hero1081]')?.dataset;
 const hero=h?.phoneHeroOwner1081||h?.statusHero1081;
 if(hero)return {unit:R.body(currentGame(),hero),owner:unitName(hero)};
 const row=el.closest('.phoneActorWrap1081,.enemy,.enemy32920');
 if(row?.enemy1072)return {unit:row.enemy1072,owner:row.enemy1072.name};
 if(el.closest('#enemyPanel')){try{return {unit:selected,owner:selected?.name}}catch(_){}}
 if(el.closest('#heroSummaryStatuses')){try{const hero=controlledHero();return {unit:R.body(currentGame(),hero),owner:unitName(hero)}}catch(_){}}
 if(el.closest('#partyPanel')){try{const parent=el.closest('#partyPanel > div'),heroes=partyHeroes(),hero=heroes[[...by('partyPanel').children].indexOf(parent)];if(hero)return {unit:R.body(currentGame(),hero),owner:unitName(hero)}}catch(_){}}
 return {unit:null,owner:''};
}
function ensureDialog(){
 if(dialog?.isConnected)return dialog;
 dialog=document.createElement('dialog');dialog.id='statusInfo1081';dialog.setAttribute('aria-labelledby','statusInfoTitle1081');
 dialog.innerHTML='<header><div><h2 id="statusInfoTitle1081"></h2><div class="statusInfoMeta1081" id="statusInfoMeta1081"></div><div class="statusInfoOwner1081" id="statusInfoOwner1081"></div></div><button type="button" id="statusInfoClose1081" autofocus>Close</button></header><div class="statusInfoBody1081"></div>';
 document.body.append(dialog);by('statusInfoClose1081').onclick=()=>dialog.close();
 dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
 dialog.addEventListener('close',()=>{if(dialog.open)return;const old=opener,a=anchor;opener=null;anchor=null;restoreStatusFocus1089(old,a)});
 return dialog;
}
function open(v,opts={}){
 const info=lookup(v,opts.unit,opts.detail),d=ensureDialog();
 if(typeof hideCardTip==='function')hideCardTip();
 opener=opts.trigger||document.activeElement;anchor=statusAnchor1089(opener,info.name,opts.owner||'');
 by('statusInfoTitle1081').textContent=info.name;
 by('statusInfoMeta1081').textContent=[info.id,info.type,info.category].filter(Boolean).join(' · ');
 by('statusInfoOwner1081').textContent=opts.owner?'Applied to '+opts.owner:'';
 const parts=[['Effect',info.effect],['Normal duration',info.duration],['Current applied duration',info.activeDurations.join('\n')],['Applied in round',info.round==null?'':String(info.round)],['Removal',info.removal],['Stacks',info.stacks]];
 d.querySelector('.statusInfoBody1081').replaceChildren(...parts.filter(([,v])=>v).map(([label,value])=>{const section=document.createElement('section'),h=document.createElement('h3'),p=document.createElement('p');h.textContent=label;p.textContent=value;section.append(h,p);return section}));
 if(!d.open)d.showModal();return info;
}
const selector='[data-status-info1081],.statusHover,.enemyCondHover';
function click(e){
 const el=e.target?.closest?.(selector);if(!el||el.closest('#statusInfo1081'))return;
 e.preventDefault();e.stopImmediatePropagation();
 const ctx=ownerOf(el),n=el.dataset.statusInfo1081||el.dataset.status||el.dataset.enemyCond||el.textContent;
 open(n,{...ctx,detail:el.dataset.detail||'',trigger:el});
}
// Window capture precedes the old mobile tooltip and parent actor-inspection
// handlers. Opening a rules panel cannot claim a turn, spend AP or inspect a tile.
window.addEventListener('click',click,true);
window.addEventListener('keydown',e=>{
 const el=e.target?.closest?.(selector);
 if(el&&(e.key==='Enter'||e.key===' '))click(e);
},true);
function decorate(root=document){
 for(const el of root.querySelectorAll('.statusHover,.enemyCondHover')){
  // Preserve the original map's enemy-to-enemy Tab order. The same status is
  // keyboard-accessible inside the Enemy details panel and desktop HUD.
  el.setAttribute('role','button');el.tabIndex=el.closest('.enemy:not(.enemy32920)')?-1:0;
  el.setAttribute('aria-label','Read status: '+canonical(el.dataset.status||el.dataset.enemyCond||el.textContent));
  el.setAttribute('aria-haspopup','dialog');
 }
}
function chipHTML(statuses,escape){
 const names=[...new Set((statuses||[]).map(x=>typeof x==='string'?x:x?.name).filter(Boolean))];
 return names.length?names.map(v=>{const n=canonical(v),d=definition(n);return '<button type="button" data-status-info1081="'+escape(n)+'" data-status-type="'+escape(d?.Type||'')+'" aria-label="Read status: '+escape(n)+'" aria-haspopup="dialog">'+escape(v)+'</button>'}).join(''):'';
}
function desktopChips(){
 const hud=by('combatHud32920');if(!hud)return;
 let heroes=[];try{heroes=partyHeroes()}catch(_){}
 for(const [i,card] of [...hud.querySelectorAll('.hero32920')].entries()){
  const hero=heroes[i];if(!hero)continue;
  card.dataset.statusHero1081=hero;let values=[];try{values=heroStatuses(hero)}catch(_){}
  addRow(card,values);
 }
 for(const card of hud.querySelectorAll('.enemy32920'))addRow(card,card.enemy1072?.conditions||[]);
}
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function addRow(card,values){
 let row=card.querySelector('.statusInfoChips1081');
 if(!row){row=document.createElement('div');row.className='statusInfoChips1081';row.style.gridColumn='1/-1';card.append(row)}
 const markup=chipHTML(values,escape);if(row.innerHTML!==markup)row.innerHTML=markup;row.hidden=!markup;
}
function sync(){decorate();desktopChips()}
// The final phone/desktop presentation wrapper calls sync after the HUD has
// been rebuilt. Running before later render wrappers would decorate stale DOM.
for(const name of ['wireStatusHovers','wireEnemyConditionHovers']){
 const old=window[name];if(typeof old==='function')window[name]=function(root=document){const out=old.apply(this,arguments);decorate(root);return out};
}
window.ascStatusInfo1081={lookup,open,chipHTML,sync,catalog:()=>catalog.map(x=>({...x})),ready:()=>true};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',sync,{once:true});else sync();
})();
