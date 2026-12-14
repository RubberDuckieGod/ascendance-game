// A Quest setup is one room transaction, never a collection of Hero Actions.
(()=>{
 'use strict';
 const clone=v=>v==null?v:JSON.parse(JSON.stringify(v));
 const mutating=new Set(['STATE','GAME_PATCH_3322','TURN_COMMAND','HERO_COMMAND','COMBAT_COMMAND','RESOURCE_COMMAND','EXPLORATION_COMMAND','MECHANICS_COMMAND','MECHANICS_COMMAND_33621','DOWNTIME_COMMAND','DOWNTIME_COMMAND_33622','RECONNAISSANCE_1061','QUEST_RETREAT_1061','ROUND_RESOLVE_RESULT','ROUND_RESOLVE_ERROR','LEAVE_PARTY','SET_AWAY']);
 const snapshots=new Set(['STATE','ROOM_STATE','STATE_REJECTED','ADVENTURE_START','ADVENTURE_RESUME','HERO_STATE','COMBAT_STATE','RESOURCE_STATE','EXPLORATION_STATE','PHASE_STATE','TURN_STATE','DOWNTIME_STATE','TURN_COMMAND_ACK','TURN_COMMAND_REJECTED','HERO_COMMAND_ACK','HERO_COMMAND_REJECTED','COMBAT_COMMAND_ACK','COMBAT_COMMAND_REJECTED','RESOURCE_COMMAND_ACK','RESOURCE_COMMAND_REJECTED','EXPLORATION_COMMAND_ACK','EXPLORATION_COMMAND_REJECTED','MECHANICS_COMMAND_ACK','MECHANICS_COMMAND_REJECTED','DOWNTIME_COMMAND_ACK','DOWNTIME_COMMAND_REJECTED']);
 let installed=false,preparing=false,applying=false,pending=null,recoveryError=null,retryTimer=null,lastResult=null,lastTransitionEpoch=0;
 let retreatPending=null,finaleRequest=null,mountainHeartRefresh=null,failedResolutionDepth=0;
 let setupChoice=null;
 const finales={
  Q024:{name:'Veiled Crown',type:'Q024_VEILED_CROWN_CHOICE',key:'c2CrownOutcome',ready:'veiledCrownReady',finish:'finishVeiledCrown'},
  Q036:{name:'Mountain Heart',type:'Q036_MOUNTAIN_HEART_CHOICE',key:'c3MountainHeartChoice',ready:'mountainHeartReady',finish:'finishMountainHeart'},
  Q048:{name:'Hollow Bloom',type:'Q048_HOLLOW_BLOOM_CHOICE',key:'c4HollowBloomChoice',ready:'hollowBloomReady',finish:'finishHollowBloom'},
  Q060:{name:'Leviathan Heart',type:'Q060_DROWNED_TIDE_CHOICE',key:'c5LeviathanOutcome',ready:'drownedTideReady',finish:'finishDrownedTide'},
  Q072:{name:'Fallen Crown',type:'Q072_FALLEN_CROWN_CHOICE',key:'c6CrownOutcome',ready:'fallenSunReady',finish:'finishFallenSun'},
 };
 let soloQuestAward=null;
 let reconPending=null,reconOffer=null,reconError='',reconScope='',reconDelegate=null;
 const reconId=()=>globalThis.crypto?.randomUUID?.()||`${Date.now()}-${Math.random()}`;
 const roomMode=()=>typeof mpMode!=='undefined'&&mpMode==='remote'&&!!mpRoom;
 const optedIn=game=>window.ascMasterworksDowntimeCapability1061?.enabled(game)===true;
 const retryLimit=4,retryDelay=2500,retryTimeout=45000;
 const remote=()=>typeof mpMode!=='undefined'&&mpMode==='remote'&&typeof mpConnected==='function'&&mpConnected();
 const epoch=()=>Number(g?.questTransitionAuthority33626?.epoch||0);
 function diag(type,detail){try{window.ascDebug3271?.events?.push({t:new Date().toISOString().slice(11,23),dir:'QUEST',type,detail,s:window.ascDebug3271.snap()})}catch(_){}}
 function settleResources(){const id=window.ascendance3312?.().inFlight;if(id)window.ascResourceLedger33621?.settlePhaseReply?.(id)}
 function rebase(){window.ascHeroLedger33621?.rebase?.();window.ascCombat33621?.rebase?.();window.ascResourceLedger33621?.rebase?.();window.ascActionGuard33621?.reset?.()}
 function stopRetry(){clearTimeout(retryTimer);retryTimer=null}
 function sendPending(){
  if(!pending)return;
  pending.attempts++;pending.lastSent=Date.now();
  diag('QUEST_TRANSITION_ATTEMPT_33626',{id:pending.id,attempt:pending.attempts});
  // Keep the same random setup, request ID and revision after reconnect. The
  // persisted server receipt returns the first commit instead of starting twice.
  window.mpSend('QUEST_TRANSITION_33626',clone(pending.command));
 }
 function retryPending(){
  stopRetry();if(!pending)return;
  if(pending.room!==mpRoom){pending=null;return}
  const now=Date.now();
  if(now-pending.started>=retryTimeout||pending.attempts>=retryLimit&&now-pending.lastSent>=5000){
   recoveryError={id:pending.id,room:pending.room,quest:pending.quest};pending=null;
   lastResult={accepted:false,uncertain:true,id:recoveryError.id,reason:'The connection did not confirm the new Quest. Refresh the room to load its saved state.'};
   diag('QUEST_TRANSITION_CONFIRMATION_TIMEOUT_33626',lastResult);log(lastResult.reason);window.render?.();return;
  }
  if(mpMode==='remote'&&mpSocket?.readyState===WebSocket.OPEN&&mpJoinReady&&pending.attempts<retryLimit&&now-pending.lastSent>=retryDelay)sendPending();
  retryTimer=setTimeout(retryPending,250);
 }
 function logShardStart(result){
  if(result.shardToken)log('Shard of the Ascendant: +1 Ascendance Token.');
  if(result.shardDraw)log(`Shard of the Ascendant: ${heroDisplayName(result.shardOwner)} draws 1 Hero card.`);
 }
 function retryShardStart(before,quest){
  if(g?.campaign?.currentQuest!==quest||g.campaign.downtime)return;
  const result=window.ascQuestTransitionRules33626.applyShardSetup(before,g,quest);
  if(result.error)log(result.error);else logShardStart(result);
 }
 function masterworkSetupEquipment(quest){
  if(roomMode()||!g?.partyHeroes?.includes('Mira')||!window.ascHeroRuntime3362?.chooseMasterworkSlot)return null;
  const rules=window.ascMasterwork1066;
  if(!rules?.unlocked(g))return null;
  const carry=window.ascQuestTransitionRules33626.canonicalResources(g,quest);
  const equipped=carry.values?.equipped;
  return rules?.equipment({equipped}).length?equipped.Mira:null;
 }
 function openingChoiceScope(quest){
  const c=g?.campaign,role=roomMode()?mpRole:controlledHero();
  const host=roomMode()?window.ascendancePartyLobby32759?.().players?.find(player=>player.hero===role):null;
  return JSON.stringify([roomMode()?mpRoom:null,role,host?.isHost,remote(),roomMode()?mpJoinReady:null,
   c?.instanceId32537,c?.activeEvent,c?.currentQuest,c?.day,c?.downtime,epoch(),g?.round,g?.phase,g?.partyHeroes,
   !!pLoc,!!pSearch,!!pEnc,window.ascRoomTurn33618?.state?.()?.resolving,
   c?.factionReputation3342?.spiritCourt,c?.factionReputation3342?.beaconOrder,
   c?.repPerks3360?.quest?.[quest]?.startPerks3360,g?.xp?.Seraphine,g?.levels?.Seraphine,c?.heroFates?.Seraphine?.status,
   g?.equipped?.Mira,g?.xp?.Mira,c?.heroFates?.Mira?.status]);
 }
 function chooseOpeningSetup(quest,start){
  const rules=window.ascQuestTransitionRules33626,options=rules.setupDecisionOptions(g,quest),masterwork=masterworkSetupEquipment(quest);
  if(options.error||!masterwork&&!options.spiritCourt&&options.sanctifiedVanguard.length<2)return false;
  const controller=new AbortController(),{signal}=controller,scope=openingChoiceScope(quest);
  const request={quest};setupChoice=request;
  const current=()=>setupChoice===request&&!signal.aborted&&!!g&&rules.available(g,quest)&&openingChoiceScope(quest)===scope;
  const monitor=setInterval(()=>{if(!current())controller.abort()},100);
  void (async()=>{
   const choices={};
   try{
    if(options.spiritCourt){
     if(options.spiritCourtRecipients.length>1){
      choices.spiritCourtHero=await window.ascGameChoice.choose({title:'Spirit Court Exalted',message:'Choose one Hero to receive the opening blessing.',
       options:options.spiritCourtRecipients.map(hero=>({id:hero,label:heroDisplayName(hero)})),cancelLabel:null,signal});
      if(!choices.spiritCourtHero||!current())return;
     }
     choices.spiritCourt=await window.ascGameChoice.choose({title:'Spirit Court Exalted',message:'Choose the opening blessing.',
      options:[{id:'Guarded',label:'Begin Guarded'},{id:'Inspired',label:'Begin Inspired'}],cancelLabel:null,signal});
     if(!choices.spiritCourt||!current())return;
    }
    const targets=rules.setupDecisionOptions(g,quest,choices).sanctifiedVanguard;
    if(targets?.length>1){
     choices.sanctifiedVanguard=await window.ascGameChoice.choose({title:'Sanctified Vanguard',message:'Choose another Hero to gain Guarded.',
      options:targets.map(hero=>({id:hero,label:heroDisplayName(hero)})),cancelLabel:'Decline the ally blessing',signal});
    }
    if(!current())return;
    if(masterwork){
     choices.masterworkSlot=await window.ascHeroRuntime3362.chooseMasterworkSlot(masterwork,{required:true,signal});
     if(!choices.masterworkSlot||!current()||JSON.stringify(masterworkSetupEquipment(quest))!==JSON.stringify(masterwork))return;
    }
    setupChoice=null;start(choices);
   }catch(error){log(`Quest not started: ${error.message}`)}
   finally{
    clearInterval(monitor);controller.abort();
    if(setupChoice===request){setupChoice=null;window.render?.()}
   }
  })();
  return true;
 }
 function normalizeSetup(before,quest,choices={}){
  const rules=window.ascQuestTransitionRules33626,carry=rules.canonicalResources(before,quest);
  if(carry.error)throw new Error(carry.error);
  rules.applyChapterContinuation(before,g,quest);
  window.ascHotfix1067.preserveHiddenTrail(before,g);
  window.ascLocationQuestRules33627?.repairLocationPool(g);
  for(const name of rules.persistent){if(Object.prototype.hasOwnProperty.call(carry.values,name))g[name]=clone(carry.values[name]);else delete g[name]}
  g.partyEvidence1058=0;g.partyResourceSpent1058={};g.partySupplySetupSpent1058=0;g.partyResourceSetupOpen1058=false;
  if(!(typeof mpMode!=='undefined'&&mpMode==='remote')&&window.ascPartyResources1058){window.ascPartyResources1058.beginQuest(g,Number(before.partyResourceEpoch1058||0)+1);delete g.partyResourceSources1058;window.ascPartyResourceExtras1058?.setup(g);}
  if(!roomMode())window.ascEncounterEffects1070?.setupDeepRoadFractures(g);
  rules.applySetupFates(before,g,quest,carry);
  if(!roomMode())window.ascEncounterEffects1070?.settleCacheTeardown(before,g);
  for(const hero of partyHeroes()){
   const state=searchHeroState(hero);state.hp=rules.setupMaxHealth(g,hero);if(hero==='Aldric')g.conditions=[];else state.conditions=[];
   if(carry.replacements.includes(hero)){
    const equipment=optedIn(before)?'available starting Equipment':'starting Equipment and 1 Common Healing Potion';
    log(`HERO REPLACEMENT: ${heroDisplayName(hero)} begins ${quest} at Level 1 with ${equipment}.`);
   }
  }
  // Per-Quest cooldowns and temporary progression buffs belong to the new setup.
  g.campaign.levelRuntime3360={quest,hero:{},groupDamage:{},round:0,roundStart:{}};
  // init ran before persistent XP was restored. Apply the central Quest-start
  // hooks at the correct Level, retaining choices already made in this setup.
  const addBefore=window.addHeroCondition;let seraphineTrigger=0;
  window.addHeroCondition=function(hero,condition){
   const source=hero==='Seraphine'&&condition==='Guarded';if(source)seraphineTrigger++;
   try{
    if(seraphineTrigger&&hero!=='Seraphine'&&condition==='Guarded'&&g.heroAbilityRuntime3362?.round?.['Seraphine::Sanctified Vanguard']===g.round)choices.sanctifiedVanguard=hero;
    return addBefore.apply(this,arguments);
   }finally{if(source)seraphineTrigger--}
  };
  try{
   window.ascHeroRuntime3362?.questStart?.({reuseChoices:true,masterworkSlot:choices.masterworkSlot});
   const alreadyGuarded=new Set(partyHeroes().filter(hero=>heroHasCondition(hero,'Guarded')));
   const benefits=rules.applySetupBenefits(before,g,quest,choices);
   if(benefits.error)throw new Error(benefits.error);
   logShardStart(benefits);
   const recipient=benefits.factionBlessingRecipient;
   if(benefits.factionBlessing==='Guarded'&&recipient&&!alreadyGuarded.has(recipient)){
    const body=searchHeroState(recipient),duration=clone(body.statusDurations33628?.Guarded);
    body.conditions=body.conditions.filter(n=>n!=='Guarded');
    const priorPrompt=window.prompt;
    if(Object.hasOwn(choices,'sanctifiedVanguard'))window.prompt=function(text){
     return String(text).startsWith('Sanctified Vanguard:')?null:priorPrompt.apply(this,arguments);
    };
    try{addHeroCondition(recipient,'Guarded')}finally{window.prompt=priorPrompt}
    if(duration&&heroHasCondition(recipient,'Guarded'))(body.statusDurations33628??={}).Guarded=duration;
   }
  }finally{window.addHeroCondition=addBefore}
  const propagation=rules.applySetupPropagation(before,g,quest,choices);if(propagation.error)throw new Error(propagation.error);
  window.ascStatusRules33627?.woundSetup(before,g,quest);
  rules.applyOpeningStatuses(before,g);
  if(!remote()){
   window.ascEncounterEffects1070?.setupForestShrine?.(before,g,carry.replacements);
   window.ascPartyResourceExtras1058?.setupLostChild(before,g);window.ascFirstVisit1061?.setupDeferred(before,g);window.ascFirstVisit1061?.seed(g);
  }
  return carry;
 }
 function runSetup(delegate,receiver,args){
  const previousPrompt=window.prompt,previousReplacement=window.resetLostHeroForNextQuest;
  // Marked campaigns perform replacement through the finite, receipt-backed
  // transition. The older builders use this hook to grant unrestricted copies.
  if(optedIn(g))window.resetLostHeroForNextQuest=()=>false;
  // Older scenario wrappers render before persistent Levels/Health are restored.
  // Defer this trigger's choice until normalizeSetup applies the fresh setup.
  window.prompt=function(text){if(String(text).startsWith('Sanctified Vanguard:'))return null;return previousPrompt.apply(this,arguments)};
  try{return delegate.apply(receiver,args)}finally{window.prompt=previousPrompt;window.resetLostHeroForNextQuest=previousReplacement}
 }
 function localPointers(){return {pLoc,skipLoc,pEnc,pSearch,skipSearch,selected}}
 function restorePointers(saved){pLoc=saved.pLoc;skipLoc=saved.skipLoc;pEnc=saved.pEnc;pSearch=saved.pSearch;skipSearch=saved.skipSearch;selected=saved.selected}
 function prepare(delegate,quest,args,choices={}){
  const original=g,pointers=localPointers(),oldRender=window.render,oldSchedule=window.mpScheduleState,oldSend=window.mpSend,oldApplying=window.ascApplyingRoom33621,oldMpApplying=mpApplying;
  preparing=true;window.ascApplyingRoom33621=true;mpApplying=true;g=clone(original);
  window.render=()=>{};window.mpScheduleState=()=>{};window.mpSend=()=>false;
  try{
   const out=runSetup(delegate,window,args);
   if(out&&typeof out.then==='function')throw new Error('Quest setup did not finish before its transaction was prepared.');
   if(g?.campaign?.currentQuest!==quest||g.campaign.downtime)throw new Error('That Quest could not be started.');
   normalizeSetup(original,quest,choices);
   return serializableGameState();
  }finally{
   g=original;restorePointers(pointers);window.render=oldRender;window.mpScheduleState=oldSchedule;window.mpSend=oldSend;window.ascApplyingRoom33621=oldApplying;mpApplying=oldMpApplying;preparing=false;
  }
 }
 function reconAvailability(){
  const p=window.ascMasterworksDowntime1061,r=window.ascMasterworksRecon1061,q=window.ascQuestTransitionRules33626;
  const enabled=optedIn(g)&&g.campaign.downtime===true&&!!r;
  if(!enabled||!p?.token(g)||q.deadlineSpent(g))return null;
  const hero=roomMode()?mpRole:controlledHero(),token=p.token(g);
  return {p,r,q,hero,token,scope:JSON.stringify([roomMode()?mpRoom:'solo',hero,token,g.campaign.activeEvent,g.campaign.currentQuest,epoch()])};
 }
 function localReconAuthority(setup,setupId){
  return {setup,setupId,reorderable:true,canPlace(next,tile){
   if(window.ascMasterworksRecon1061.fixedLocation(next.campaign.currentQuest,tile.id))return false;
   const original=g;g=next;
   try{return legal(tile,{x:0,y:0}).length>0}finally{g=original}
  }};
 }
 function localReconInspect(view,quest){
  const {r,hero,token}=view,reserved=r.publicState(g);
  if(reserved)return reserved.quest===quest?r.preview(g,hero,token):{error:'Reconnaissance is already reserved for a different Quest.'};
  const blocked=view.p.validatePreparation(g,hero,'DT01',token);
  if(blocked)return {error:blocked};
  if(!r.quests.includes(quest)||!view.q.available(g,quest))return {error:'Choose an available Reconnaissance Quest.'};
  // The private inspection saves only tiles and deck order. Apply the real
  // opening blessing when its Quest begins.
  const previewChoices=view.q.setupDecisionOptions(g,quest).spiritCourt?{spiritCourt:'Inspired'}:{};
  const setup=prepare(reconDelegate,quest,[quest],previewChoices).game,setupId=reconId();
  const result=r.inspect(g,hero,{token,quest},localReconAuthority(setup,setupId));
  if(!result.error)g.campaign[r.key].privateSetup={setupId,...(quest==='Q001'?{}:{tiles:clone(setup.tiles)}),pool:clone(setup.pool)};
  return result;
 }
 function reconReply(request,result){
  if(request.scope!==reconAvailability()?.scope)return;
  reconError=result?.error||'';
  if(!reconError){
   if(request.op==='INSPECT')reconOffer=result;
   else if(reconOffer)reconOffer={...reconOffer,order:result.order};
  }
  window.render?.();
 }
 function requestRecon(view,op,quest,order){
  if(view.scope!==reconAvailability()?.scope||reconPending||pending||recoveryError)return;
  const {r,hero,token,scope}=view;
  const request={op,scope};
  if(!roomMode()){
   try{reconReply(request,op==='INSPECT'?localReconInspect(view,quest):r.choose(g,hero,{token,order}))}
   catch(error){reconReply(request,{error:error.message})}
   return;
  }
  if(!remote()||!mpJoinReady){reconReply(request,{error:'Reconnect to the room to use Reconnaissance.'});return}
  const id=reconId(),command={id,op,token,...(op==='INSPECT'?{quest}:{order})};
  reconPending={...request,id};
  window.mpSend('RECONNAISSANCE_1061',command);
  setTimeout(()=>{
   if(reconPending?.id!==id)return;
   reconPending=null;reconReply(request,{error:'The room has not confirmed Reconnaissance. Try again to recover the saved choice.'});
  },10000);
  reconUi();
 }
 function reconUi(){
  const box=document.getElementById('questTransition');if(!box)return;
  box.querySelector('[data-masterworks-recon]')?.remove();
  const view=reconAvailability();
  if((view?.scope||'')!==reconScope){reconScope=view?.scope||'';reconPending=null;reconOffer=null;reconError=''}
  if(!view)return;
  const {p,q,r,hero,token}=view;
  const receipt=p.state(g).receipts.find(row=>row.activity==='DT01');
  const quests=r.quests.filter(quest=>q.available(g,quest));
  if(!quests.length)return;
  const panel=document.createElement('div');panel.dataset.masterworksRecon='1';panel.className='downtimeHero';
  const append=(tag,label)=>{const el=document.createElement(tag);el.textContent=label;panel.appendChild(el);return el};
  const action=(label,callback)=>{const el=append('button',label);el.disabled=!!(reconPending||pending||recoveryError);el.onclick=callback;return el};
  append('h4','Reconnaissance');
  if(reconError)append('p',reconError).className='bad';
  if(reconPending)append('p','Waiting for the room…').className='muted';
  if(receipt&&receipt.hero!==hero){
   append('p',`Reconnaissance is reserved for ${receipt.details.quest}.`).className='muted';
  }else if(reconOffer){
   append('p',`Private preview for ${reconOffer.quest}`);
   const tiles=reconOffer.order==='swap'?[...reconOffer.tiles].reverse():reconOffer.tiles;
   for(const [index,tile] of tiles.entries()){
    const details=[tile.terrain,tile.type,tile.required&&`Requires ${tile.required}`].filter(Boolean).join(' · ');
    append('p',`${index+1}. ${tile.name} · ${details}`);
   }
   if(reconOffer.order)append('p','Location order confirmed.').className='muted';
   else{
    action('Keep order',()=>requestRecon(view,'CHOOSE',reconOffer.quest,'keep'));
    action('Swap order',()=>requestRecon(view,'CHOOSE',reconOffer.quest,'swap'));
   }
  }else if(receipt){
   if(quests.includes(receipt.details.quest))action(`View private preview for ${receipt.details.quest}`,()=>requestRecon(view,'INSPECT',receipt.details.quest));
  }else if(!p.validatePreparation(g,hero,'DT01',token)){
   for(const quest of quests)action(`Inspect ${quest}`,()=>requestRecon(view,'INSPECT',quest));
  }else return;
  const layout=box.querySelector('.downtimeBox');
  if(layout?.lastElementChild)layout.lastElementChild.before(panel);else box.appendChild(panel);
 }
 function beginLocalRecon(delegate,qid,args,choices){
  const before=g,r=window.ascMasterworksRecon1061,record=before.campaign[r.key],saved=record.privateSetup;
  if(!saved)throw new Error('The reserved Quest setup is unavailable.');
  if(!record.order)throw new Error('Confirm the Reconnaissance order before beginning its Quest.');
  const prepared=prepare(delegate,qid,args,choices);
  if(qid!=='Q001')prepared.game.tiles=clone(saved.tiles);
  prepared.game.pool=clone(saved.pool);
  const result=r.consume(before,prepared.game,localReconAuthority(prepared.game,saved.setupId));
  if(result.error||!result.consumed)throw new Error(result.error||'Could not apply the reserved Reconnaissance.');
  pLoc=null;pSearch=null;pEnc=null;skipLoc=[];skipSearch=[];selected=null;
  window.applySerializedGameState(prepared);mpLastSent='';
  return true;
 }
 function renderChapterContinuation(){
  const section=document.getElementById('questTransition');
  if(!section)return;
  section.querySelector('[data-continue-to-eldergrove1061],[data-continue-to-ironhaven1061]')?.remove();
  const opening=window.ascQuestTransitionRules33626?.chapterContinuation(g);
  const box=section.querySelector('.downtimeBox');
  if(!opening||!box)return;
  const button=document.createElement('button');
  const ironhaven=opening.quest==='Q025';
  button.dataset[ironhaven?'continueToIronhaven1061':'continueToEldergrove1061']='';
  button.type='button';button.className='primary';
  button.textContent=ironhaven?'Continue to Ironhaven · Q025':'Continue to Eldergrove · Q037';
  const player=roomMode()&&window.ascendancePartyLobby32759?.().players?.find(row=>row.hero===mpRole);
  button.disabled=!!(pending||recoveryError||pLoc||pSearch||pEnc||roomMode()&&(!remote()||!mpJoinReady||player?.isHost!==true));
  button.onclick=()=>window.startCampaignQuest(opening.quest);
  box.appendChild(button);
 }
 function pendingUi(){
  const box=document.getElementById('questTransition');if(!box)return;
  const notice=box.querySelector('[data-quest-transition-33626]');if(notice)notice.remove();
  const expired=window.ascQuestTransitionRules33626?.deadlineSpent(g),current=pending||recoveryError;
  if(!current&&expired){const warning=document.createElement('div');warning.dataset.questTransition33626='1';warning.className='muted';warning.textContent='Final Campaign Day spent — no more Quest attempts in this World Event.';box.prepend(warning);for(const button of box.querySelectorAll('button'))if(/^Begin Q\d{3}/.test(button.textContent||''))button.disabled=true;return}
  if(!current)return;
  const text=document.createElement('div');text.dataset.questTransition33626='1';text.className='muted';text.textContent=recoveryError?'The connection did not confirm the new Quest. Refresh the room to load its saved state.':`Starting ${pending.quest}… waiting for the room to confirm the new board.`;
  if(recoveryError){const refresh=document.createElement('button');refresh.textContent='Refresh room';refresh.onclick=()=>location.reload();text.append(' ',refresh)}
  box.prepend(text);
  for(const button of box.querySelectorAll('button'))if(/^Begin Q\d{3}/.test(button.textContent||''))button.disabled=true;
 }
 function settleLocalDeaths(){
  if(roomMode())return;
  const result=window.ascQuestTransitionRules33626.settlePermanentDeaths(g);
  if(result.error)log(result.error);
  if(result.changed||result.error)window.render?.();
 }
 function finalePending(quest){return !!finaleRequest&&finaleRequest.room===mpRoom&&finaleRequest.quest===quest&&!g?.campaign?.[finales[quest].key]}
 function mountainHeartScope(){
  return {room:mpRoom,campaignId:String(g?.campaign?.instanceId32537||''),questEpoch33626:epoch()};
 }
 function currentMountainHeartRefresh(scope){
  return mountainHeartRefresh?.room===scope.room&&mountainHeartRefresh?.campaignId===scope.campaignId&&
   mountainHeartRefresh?.questEpoch33626===scope.questEpoch33626?mountainHeartRefresh:null;
 }
 function mountainHeartWaiting(){
  if(!roomMode())return false;
  const scope=mountainHeartScope(),turn=window.ascRoomTurn33618?.state(),ready=turn?.mountainHeartReady1061;
  return !!(currentMountainHeartRefresh(scope)||pLoc||pSearch||pEnc||window.ascRoomPhaseWorker33625?.pending?.()||
   window.ascMechanics33621?.commandPending?.()||!turn||turn.round!==g.round||turn.phase!=='Hero Phase'||turn.resolving||
   Object.values(turn.pendingByHero||{}).some(Boolean)||ready?.campaignId!==scope.campaignId||ready?.questEpoch33626!==scope.questEpoch33626);
 }
 function refreshMountainHeartChoice(message){
  const refresh=currentMountainHeartRefresh(mountainHeartScope());
  if(!refresh||message.from!=='SERVER')return;
  if(message.type==='ROOM_STATE')refresh.state=true;
  if(message.type==='TURN_STATE')refresh.turn=true;
  if(refresh.state&&refresh.turn){mountainHeartRefresh=null;window.render?.();}
 }
 function showFinaleLoot(receipt){
  const fragment=receipt?.q024CrownFragment1061;
  if(fragment?.status==='awarded'){
   const recipient=window.heroDisplayName?.(fragment.hero)||fragment.hero;
   window.showLootNotice?.('LT165 Veiled Crown Fragment',`${recipient} recovered the fragment by destroying the Veiled Crown.`);
  }
  const gains=[
   {award:receipt?.mountainHeartEmber1061,name:'Eternal Forge Ember'},
   {award:receipt?.mountainHeartCrystal1061,name:'Crystal of Creation'},
  ].filter(item=>item.award?.status==='awarded');
  if(!gains.length)return;
  const recipient=gains[0].award.hero,hero=window.heroDisplayName?.(recipient)||recipient;
  const names=gains.map(item=>item.name).join(' and ');
  window.showLootNotice?.(names,`${hero} received ${gains.length===1?'this':'these'} for completing Heart of the Mountain.`);
 }
 function chooseFinale(quest,choice){
  const finale=finales[quest];
  const rules=window.ascQuestRewardRules33622;
  if(finalePending(quest)||!rules?.[finale.ready]?.(g))return false;
  const id=reconId();
  if(!roomMode()){
   if(pLoc||pSearch||pEnc){log(`Finish the current prompt before choosing the ${finale.name} outcome.`);window.render?.();return false}
   const actor=partyHeroes().find(hero=>!heroDefeated(hero));
   const result=rules[finale.finish](g,choice,{id,actor});
   const error=result.error||window.ascQuestTransitionRules33626.settlePermanentDeaths(result.game).error;
   if(error){log(error);window.render?.();return false}
   g=result.game;
   questResolutionEpoch3283++;
   window.render?.();
   showFinaleLoot(result.receipt);
   return true;
  }
  if(!remote()||!mpJoinReady){log(`Reconnect to the room before choosing the ${finale.name} outcome.`);window.render?.();return false}
  if(quest==='Q036'&&mountainHeartWaiting()){window.render?.();return false;}
  const request={room:mpRoom,id,quest};
  finaleRequest=request;
  request.timer=setTimeout(()=>{
   if(finaleRequest!==request)return;
   finaleRequest=null;
   if(request.room===mpRoom){
    if(quest==='Q036')mountainHeartRefresh=mountainHeartScope();
    window.mpSend('REQUEST_STATE',{});window.render?.();
   }
  },10000);
  window.mpSend(finale.type,{id,choice,campaignId:String(g.campaign.instanceId32537||''),baseRevision:Number(mpRoomRevision||0),questEpoch33626:epoch()});
  window.render?.();
  return true;
 }
 function requestRetreat(){
  const c=g.campaign;
  if(retreatPending?.room===mpRoom)return false;
  if(!remote()||!mpJoinReady){log('Reconnect to the room before retreating.');window.render?.();return false}
  if(pLoc||pSearch||pEnc||window.ascRoomPhaseWorker33625?.pending?.()||window.ascWorldEventChain33627?.pending?.()){
   log('Finish the current phase and outstanding prompts before retreating.');window.render?.();return false;
  }
  const request={id:globalThis.crypto?.randomUUID?.()||`${Date.now()}-${Math.random()}`,room:mpRoom};
  retreatPending=request;
  window.mpSend('QUEST_RETREAT_1061',{id:request.id,baseRevision:Number(mpRoomRevision||0),campaignId:c.instanceId32537,
   event:c.activeEvent,quest:c.currentQuest,day:c.day,questEpoch33626:epoch()});
  const button=document.getElementById('campaignRetreatTop');if(button)button.disabled=true;
  request.timer=setTimeout(()=>{
   if(retreatPending!==request)return;
   retreatPending=null;
   if(mpRoom===request.room){log('The room did not confirm the Retreat. Checking the saved Quest.');window.mpSend('REQUEST_STATE',{});window.render?.()}
  },5000);
  return true;
 }
 function startWrapper(delegate){
  function start(qid,args,choices){
   if(preparing)return delegate.apply(this,args);
   if(window.ascQuestTransitionRules33626?.deadlineSpent(g)){log('Final Campaign Day spent. Advance the World Event before starting another Quest.');window.render?.();return false}
   if(window.ascWorldEventChain33627?.pending?.()){log('Wait for the room to confirm World Event advancement before beginning a Quest.');window.render?.();return false}
   const campaign=g?.campaign,rules=window.ascQuestTransitionRules33626;
   const opening=rules.chapterContinuation(g,qid);
   if(rules.ironhavenChapterExit(g)&&!opening){log('Only a completed Mountain Heart victory can continue to Q037.');window.render?.();return false}
   if(opening&&(pLoc||pSearch||pEnc)){log('Resolve the current prompt before continuing.');window.render?.();return false}
   if(optedIn(g)&&failedResolutionDepth>0&&campaign.downtime&&campaign.lastQuestOutcome?.outcome==='Failed'&&campaign.lastQuestOutcome.quest===qid){
    const before=clone(g),out=runSetup(delegate,this,args);
    window.ascHotfix1067.preserveHiddenTrail(before,g);
    if(window.ascQuestTransitionRules33626.stageFailedAttemptReset(before,g)){
     if(before.questTransitionAuthority33626)g.questTransitionAuthority33626=before.questTransitionAuthority33626;
     if(!roomMode())window.ascEncounterEffects1070?.settleCacheTeardown(before,g);
    }
    retryShardStart(before,qid);
    return out;
   }
   // Failed-Quest cleanup already belongs to the authenticated round worker's
   // atomic result. Keep that established path, including its room epoch.
   if(remote()&&window.ascRoomPhaseWorker33625?.executing?.()&&g?.campaign?.downtime&&g.campaign.lastQuestOutcome?.outcome==='Failed'&&g.campaign.lastQuestOutcome.quest===qid){
    const before=clone(g),out=delegate.apply(this,args);
    window.ascHotfix1067.preserveHiddenTrail(before,g);
    if(before.questTransitionAuthority33626)g.questTransitionAuthority33626=before.questTransitionAuthority33626;
    retryShardStart(before,qid);
    return out;
   }
   if(pending||recoveryError||setupChoice){pendingUi();return false}
   if(!remote()){
    if((opening||optedIn(g))&&roomMode()){log('Reconnect to the room before beginning another Quest.');window.render?.();return false}
    if(!choices&&rules.available(g,qid)&&chooseOpeningSetup(qid,selected=>start.call(this,qid,args,selected)))return false;
    const before=clone(g);choices??={};
    if(opening){
     try{
      const prepared=prepare(delegate,qid,args,choices);
      const checked=rules.validate(before,prepared,{quest:qid,fromQuest:before.campaign.currentQuest});
      if(checked.error)throw new Error(checked.error);
      window.applySerializedGameState(prepared);mpLastSent='';window.mpScheduleState?.();return true;
     }catch(error){log(`Quest not started: ${error.message}`);window.render?.();return false}
    }
    if(optedIn(before)&&window.ascQuestTransitionRules33626.available(before,qid)){
     const carry=window.ascQuestTransitionRules33626.canonicalResources(before,qid);
     if(carry.error){log(carry.error);window.render?.();return false}
     if(window.ascMasterworksRecon1061?.publicState(before)?.quest===qid){
      try{return beginLocalRecon(delegate,qid,args,choices)}
      catch(error){log(`Quest not started: ${error.message}`);window.render?.();return false}
     }
    }
    const out=runSetup(delegate,this,args);
    if(g?.campaign?.currentQuest===qid&&!g.campaign.downtime&&window.ascQuestTransitionRules33626?.available(before,qid)){
     if(optedIn(before)&&window.ascMasterworksRecon1061)delete g.campaign[window.ascMasterworksRecon1061.key];
     normalizeSetup(before,qid,choices);window.render?.();
    }
    return out;
   }
   if(opening&&!mpJoinReady){log('Reconnect to the room before beginning another Quest.');window.render?.();return false}
   const host=window.ascendancePartyLobby32759?.().players?.find(player=>player.hero===mpRole);
   if(host&&host.isHost===false){log('Only the party host may begin the next Quest.');window.render?.();return false}
   const turn=window.ascRoomTurn33618?.state?.();
   if(!g?.campaign?.downtime||turn?.resolving||window.ascRoomPhaseWorker33625?.pending?.()){
    log('Finish the current Quest and proceed to Downtime before starting another Quest.');window.render?.();return false;
   }
   if(!window.ascQuestTransitionRules33626.available(g,qid)){log('That Quest is not available in the current World Event.');window.render?.();return false}
   if(!choices&&chooseOpeningSetup(qid,selected=>start.call(this,qid,args,selected)))return false;
   const command={id:`${mpRoom}-${mpRole}-QUEST-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,10)}`,baseRevision:Number(mpRoomRevision||0),fromQuest:g.campaign.currentQuest,quest:qid};
   try{command.state=prepare(delegate,qid,args,choices||{})}catch(error){log(`Quest not started: ${error.message}`);window.render?.();return false}
   const checked=window.ascQuestTransitionRules33626.validate(g,command.state,command);
   if(checked.error){log(`Quest not started: ${checked.error}`);window.render?.();return false}
   command.state=checked.state;pending={id:command.id,quest:qid,fromQuest:command.fromQuest,command:clone(command),room:mpRoom,attempts:0,lastSent:0,started:Date.now()};lastResult=null;
   diag('QUEST_TRANSITION_SENT_33626',{id:command.id,quest:qid,fromQuest:command.fromQuest,baseRevision:command.baseRevision});
   sendPending();retryTimer=setTimeout(retryPending,250);pendingUi();return true;
  }
  return function(qid){/* QUEST_TRANSITION_33626 */return start.call(this,qid,[...arguments],null)};
 }
 let wrappedStart=null;
 function installStart(){if(window.startCampaignQuest!==wrappedStart){reconDelegate=window.startCampaignQuest;wrappedStart=startWrapper(reconDelegate);window.startCampaignQuest=wrappedStart}}
 function install(){
  if(installed)return;
  if(!window.ascQuestTransitionRules33626||!window.ascMechanics33621||!window.ascPhaseSync33625?.ready?.()){setTimeout(install,25);return}
  installed=true;installStart();
  const resolveBefore=window.resolveQuestAttempt,proceedBefore=window.proceedAfterQuest32920;
  window.resolveQuestAttempt=function(outcome){
   const ambush=window.ascSearchPreparedAmbush1061;
   if(outcome==='Retreated'&&ambush?.blocked(g)){log(ambush.error);window.render?.();return false}
   if(!optedIn(g))return resolveBefore.apply(this,arguments);
   if(outcome==='Retreated'&&roomMode())return requestRetreat();
   const previousLength=g.campaign.history?.length||0;
   const {currentQuest:quest,activeEvent:event,day,instanceId32537:campaignId}=g.campaign;
   const award=outcome==='Completed'&&!roomMode()?{quest,event,day,campaignId}:null;
   const previousAward=soloQuestAward;
   soloQuestAward=award;
   if(outcome==='Failed')failedResolutionDepth++;
   let out;
   try{out=resolveBefore.apply(this,arguments)}finally{
    soloQuestAward=previousAward;
    if(outcome==='Failed')failedResolutionDepth--;
   }
   const history=g?.campaign?.history;
   if(history?.length===previousLength+1){
    const entry=history[previousLength];
    if(award?.heroInstances&&entry?.outcome==='Completed'&&entry.quest===quest&&entry.event===event&&entry.day===day&&g.campaign.instanceId32537===campaignId){
     window.ascPartyStash1061?.recordSoloCompletion?.(g,entry,award.heroInstances);
    }
    settleLocalDeaths();
   }
   return out;
  };
  window.proceedAfterQuest32920=function(){
   if(optedIn(g)&&(pLoc||pSearch||pEnc)){
    log('Finish the current exploration or encounter before proceeding to Downtime.');window.render?.();return false;
   }
   const out=proceedBefore.apply(this,arguments);
   if(optedIn(g))settleLocalDeaths();
   return out;
  };
  // Seal progressed save snapshots before the legacy apply() calls render(),
  // where the old roster migration could otherwise award another LT002.
  const applyBefore=window.applySerializedGameState;
  if(typeof applyBefore==='function')window.applySerializedGameState=function(payload){if(payload?.game)window.ascQuestTransitionRules33626.sealStartingItems(payload.game);return applyBefore.apply(this,arguments)};
  const repairBefore=window.repairStartingPotions3233;
  if(typeof repairBefore==='function')window.repairStartingPotions3233=function(){if(window.ascQuestTransitionRules33626.sealStartingItems(g))return;return repairBefore.apply(this,arguments)};
  const renderBefore=window.render,scheduleBefore=window.mpScheduleState,sendBefore=window.mpSend,receiveBefore=window.mpHandleMessage;
  window.render=function(){installStart();const out=renderBefore.apply(this,arguments);pendingUi();reconUi();renderChapterContinuation();return out};
  window.mpScheduleState=function(){if(preparing||applying||pending||recoveryError)return false;return scheduleBefore.apply(this,arguments)};
  window.mpSend=function(type,data={}){
   if(window.ascQuestTransition33626.suppressesWire(type))return false;
   if(mutating.has(type)&&data&&typeof data==='object')data={...data,questEpoch33626:epoch()};
   return sendBefore.call(this,type,data);
  };
  function applyCanonical(message){
   const packet=message.data||{},state=packet.state;if(!state?.game)return false;
   recoveryError=null;
   const oldApplying=window.ascApplyingRoom33621;applying=true;window.ascApplyingRoom33621=true;
   try{
    settleResources();pLoc=null;pSearch=null;pEnc=null;skipLoc=[];skipSearch=[];selected=null;
    const feed=(type,data)=>{if(data)receiveBefore.call(window,{type,room:mpRoom,from:'SERVER',revision:message.revision,data})};
    feed('TURN_STATE',packet.turn);feed('STATE',state);
    feed('COMBAT_STATE',packet.combat);feed('HERO_STATE',packet.heroState);feed('EXPLORATION_STATE',packet.exploration);
    feed('RESOURCE_STATE',packet.resource);feed('PHASE_STATE',packet.phase);feed('TURN_STATE',packet.turn);
    lastTransitionEpoch=Math.max(lastTransitionEpoch,epoch());rebase();
    mpLastSent='';
   }finally{window.ascApplyingRoom33621=oldApplying;applying=false}
   window.render?.();window.ascQuestCinematics1059?.committed?.(message);return true;
  }
  window.mpHandleMessage=function(message){
   if(message?.room!==mpRoom)return receiveBefore.apply(this,arguments);
   const finale=finaleRequest&&finales[finaleRequest.quest];
   if(finale&&(message.type===`${finale.type}_ACK`||message.type===`${finale.type}_REJECTED`)){
    if(message.from!=='SERVER'||finaleRequest.room!==mpRoom||message.data?.id!==finaleRequest.id)return;
    clearTimeout(finaleRequest.timer);finaleRequest=null;
    if(message.type===`${finale.type}_ACK`){
     if(applyCanonical(message)&&!message.data.duplicate)showFinaleLoot(message.data.receipt);
    }
    else{
     const reason=message.data.reason||`The room rejected the ${finale.name} choice.`;
     if(finale.type==='Q036_MOUNTAIN_HEART_CHOICE'&&
        /^(The room changed\.|Finish the current action and outstanding prompts)/.test(reason))mountainHeartRefresh=mountainHeartScope();
     log(reason);
     window.mpSend('REQUEST_STATE',{});window.render?.();
    }
    return;
   }
   if(message.type==='QUEST_RETREAT_1061_ACK'||message.type==='QUEST_RETREAT_1061_REJECTED'){
    if(retreatPending?.id===message.data?.id){
     clearTimeout(retreatPending.timer);retreatPending=null;
     if(message.type==='QUEST_RETREAT_1061_REJECTED'){
      log(message.data.reason||'The room rejected the Retreat.');window.render?.();window.mpSend('REQUEST_STATE',{});
     }
    }
    return;
   }
   if(pending&&pending.room!==mpRoom){pending=null;stopRetry()}
   if(recoveryError&&recoveryError.room!==mpRoom)recoveryError=null;
   if(['RECONNAISSANCE_1061_ACK','RECONNAISSANCE_1061_REJECTED'].includes(message.type)){
    const data=message.data||{},request=reconPending;
    if(message.from!=='SERVER'||!request||request.id!==data.id)return;
    reconPending=null;
    if(Number.isSafeInteger(message.revision))mpRoomRevision=Math.max(mpRoomRevision,message.revision);
    reconReply(request,data.result||{error:data.reason});
    return;
   }
   if(['QUEST_TRANSITION_ACK_33626','QUEST_TRANSITION_REJECTED_33626','QUEST_TRANSITION_STATE_33626'].includes(message.type)){
    const packet=message.data||{},mine=packet.id===(pending||recoveryError)?.id,rejected=message.type==='QUEST_TRANSITION_REJECTED_33626';
    if(message.type!=='QUEST_TRANSITION_STATE_33626'&&!mine)return;
    if(mine){pending=null;recoveryError=null;stopRetry()}
    if(rejected&&window.ascRoomPhaseWorker33625?.pending?.()){
     lastResult={accepted:false,id:packet.id,reason:packet.reason};log(`Quest not started: ${packet.reason||'The room changed. Please try again.'}`);setTimeout(()=>window.mpSend('REQUEST_STATE',{}),0);return;
    }
    const incomingEpoch=Number(packet.state?.game?.questTransitionAuthority33626?.epoch||0);
    if(!rejected&&incomingEpoch<Math.max(lastTransitionEpoch,epoch()))return;
    applyCanonical(message);lastResult={accepted:!rejected,id:packet.id,reason:packet.reason||null,quest:packet.state?.game?.campaign?.currentQuest};
    diag(rejected?'QUEST_TRANSITION_REJECTED_33626':'QUEST_TRANSITION_APPLIED_33626',{...lastResult,epoch:epoch()});
    if(rejected){log(`Quest not started: ${packet.reason||'The room changed. Please try again.'}`);window.render?.()}
    return;
   }
   if((pending||preparing)&&snapshots.has(message.type)){
    if(pending&&message.type==='ROOM_STATE'&&mpSocket?.readyState===WebSocket.OPEN){
     // JOIN succeeded. Its ordinary snapshot remains suppressed until the
     // receipt replay atomically rebases every domain of the pending Quest.
     mpJoinReady=true;mpStopRestoreRetry();
    }
    if(/^RESOURCE_COMMAND_(ACK|REJECTED)$/.test(message.type))window.ascResourceLedger33621?.settlePhaseReply?.(message.data?.id);
    diag('QUEST_TRANSITION_STALE_REPLY_SUPPRESSED_33626',{type:message.type,id:pending?.id||null});return;
   }
   if(recoveryError&&message.type==='ROOM_STATE'){
    const out=receiveBefore.apply(this,arguments);recoveryError=null;rebase();window.render?.();return out;
   }
   const snapshotGame=message.data?.game?.game||message.data?.game;
   if(snapshots.has(message.type)&&snapshotGame?.campaign&&Number(snapshotGame.questTransitionAuthority33626?.epoch||0)<epoch()){
    diag('QUEST_TRANSITION_OLD_EPOCH_SUPPRESSED_33626',{type:message.type,incoming:Number(snapshotGame.questTransitionAuthority33626?.epoch||0),current:epoch()});return;
   }
   const out=receiveBefore.apply(this,arguments);
   if(message.type==='ROOM_STATE'||message.type==='TURN_STATE')refreshMountainHeartChoice(message);
   return out;
  };
 }
 window.ascQuestTransition33626={build:'atomic-next-quest-33626',ready:()=>installed,pending:()=>pending?{id:pending.id,quest:pending.quest,fromQuest:pending.fromQuest,attempts:pending.attempts}:setupChoice?{quest:setupChoice.quest,choosing:true}:null,result:()=>clone(lastResult),
  chooseVeiledCrown:choice=>chooseFinale('Q024',choice),veiledCrownPending:()=>finalePending('Q024'),
  chooseMountainHeart:choice=>chooseFinale('Q036',choice),mountainHeartPending:()=>finalePending('Q036'),mountainHeartWaiting,
  chooseHollowBloom:choice=>chooseFinale('Q048',choice),hollowBloomPending:()=>finalePending('Q048'),
  chooseDrownedTide:choice=>chooseFinale('Q060',choice),drownedTidePending:()=>finalePending('Q060'),
  chooseFallenSun:choice=>chooseFinale('Q072',choice),fallenSunPending:()=>finalePending('Q072'),
  suppressesWire:type=>preparing||applying||!!(pending||recoveryError)&&mutating.has(type),
  captureQuestXP(quest,heroes){
   if(soloQuestAward?.quest===quest&&soloQuestAward.campaignId===g.campaign.instanceId32537){
    soloQuestAward.heroInstances=window.ascPartyStash1061?.participatingInstances?.(g,heroes);
   }
  }
 };
 function loadCinematics1059(){
  if(!installed){setTimeout(loadCinematics1059,50);return}
  if(document.getElementById('questCinematicsScript1059'))return;
  const s=document.createElement('script');s.id='questCinematicsScript1059';s.src='/quest-cinematics-1059.js?v=1064';document.head.appendChild(s);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{setTimeout(install,0);setTimeout(loadCinematics1059,100)});else{install();loadCinematics1059();}
})();
