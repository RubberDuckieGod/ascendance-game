// Acting-player choices and visible, saved Spirit Wolf pieces.
(()=>{
'use strict';
const R=globalThis.ascHealingSummonsRules33627;
if(!R)return;
let pending=false,finaleInFlight=null,finaleAttackActive=false,arcaneIntellectSelection=null;
const entryInFlight=new Set();
const passiveInFlight=new Set();
const done=Symbol('Done');
const remote=()=>typeof mpMode!=='undefined'&&mpMode==='remote'&&typeof mpRoom!=='undefined'&&!!mpRoom;
const attackMoveChoice=choice=>choice?.type==='attackMoveCard1061'||R.isLyraStrikeMove1061(choice);
const followUpMove=choice=>attackMoveChoice(choice)||R.isSecondMoveCardChoice1061(choice)||choice?.type===R.dashingAssaultReturn1061;
const moveCardChoicePending=h=>R.passiveChoices(g,h).some(choice=>choice.type==='moveCardBenefit'||followUpMove(choice)||R.isDashingAssaultChoice1061(choice));
const creditKill=(...args)=>(window.recordKill32521||window.creditKill3259)?.(...args);
function permitted(h){
 if(!g||h!==controlledHero()||!R.alive(g,h)||g.phase!=='Hero Phase'||g.campaign?.downtime||pLoc||pSearch||pEnc||!mpCanControl(h))return false;
 if(!remote())return true;
 const t=globalThis.ascRoomTurn33618?.state?.();return mpConnected()&&mpJoinReady&&t?.turnHero===h&&!t.resolving&&!t.passed?.[h];
}
function turnStamp(h){
 const turn=remote()?globalThis.ascRoomTurn33618?.state?.():null,campaign=g?.campaign;
 return JSON.stringify([remote()?mpRoom:null,controlledHero(),campaign?.instanceId32537,campaign?.currentQuest,
  campaign?.day,campaign?.questAttempt,g?.questTransitionAuthority33626?.epoch,g?.round,g?.phase,
  turn?.turnHero??g?.activeHero,turn?.activationSeq,R.body(g,h)?.statusActivation33627?.start,
  turn?.passed?.[h]??g?.passedHeroes32521?.[h]]);
}
function actionChoices(h,available){
 const initial=turnStamp(h),controller=new AbortController(),{signal}=controller;
 const current=()=>!signal.aborted&&!!g&&(!remote()||mpConnected()&&mpJoinReady)&&turnStamp(h)===initial&&available();
 const monitor=setInterval(()=>{if(!current())close()},100);
 function close(){clearInterval(monitor);controller.abort()}
 async function choose(options,title,format,always=false,cancelLabel='Cancel'){
  if(!current()||!options.length)return null;
  if(options.length===1&&!always)return options[0];
  const picked=await window.ascGameChoice.choose({title,options:options.map((item,id)=>({id,label:format(item)})),cancelLabel,signal});
  return current()&&picked!==null?options[picked]??null:null;
 }
 async function confirm(title,acceptLabel,declineLabel){
  if(!current())return false;
  const accepted=await window.ascGameChoice.confirm({title,acceptLabel,declineLabel,signal});
  return current()&&accepted;
 }
 async function send(op,args){
  if(!current())return {cancelled:true};
  close();
  return window.ascMechanics33621.command(op,args,h);
 }
 return {choose,confirm,send,close};
}
function heroHand(h){return h==='Aldric'?g.heroHand:h==='Lyra'?g.lyraHand:h==='Seraphine'?g.seraphineHand:R.body(g,h)?.hand}
function markers(){
 for(const el of document.querySelectorAll('.ascHeroPiece3294.piece-wolf')){
  el.classList.add('ascSpiritWolfMarker33627');
  const text=el.textContent;el.textContent='';
  const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');icon.setAttribute('viewBox','0 0 32 28');icon.setAttribute('width','24');icon.setAttribute('height','22');icon.setAttribute('aria-hidden','true');
  const path=document.createElementNS(icon.namespaceURI,'path');path.setAttribute('d','M5 2 12 7h8l7-5-1 15-5 9H11l-5-9Zm6 10 3 3m7-3-3 3m-5 5h6l-3 3Z');path.setAttribute('fill','none');path.setAttribute('stroke','currentColor');path.setAttribute('stroke-width','2');icon.appendChild(path);el.appendChild(icon);
  const label=document.createElement('span');label.textContent=text.replace(/^🐺\s*/,'');el.appendChild(label);
  el.style.color='#d3eaf8';el.style.display='flex';el.style.alignItems='center';el.style.justifyContent='center';el.style.gap='3px';
  el.setAttribute('role','img');el.setAttribute('aria-label',text);el.title='Spirit Wolf remains at this Location until Defeated or the encounter ends.';
 }
 const h=controlledHero(),turret=(g?.heroCreatedPieces3294||[]).find(p=>p.type==='turret'&&p.owner===h),wolf=(g?.heroCreatedPieces3294||[]).find(p=>p.type==='wolf'&&p.owner===h),choice=R.passiveChoices(g,h)[0],rocket=R.body(g,h)?.rocketBootsMove1068,grand=R.grandReceipt(g,h);
 const finale=R.perfectFinaleReceipt(g,h),crown=g?.equipped?.[h]?.Accessory?.includes('EQ109');
 const restoration=remote()&&R.currentRestoration1061(g),restorationOffer=restoration&&R.restorationOffer1061(g,h);
 const restorationActor=R.restorationActor1061(restoration?.cardId);
 const restorationControls=restoration&&(restorationOffer||h===restorationActor);
 const engineer=R.currentMasterEngineer1061(g),engineerRecipients=engineer?.remaining.filter(hero=>!remote()||hero===h)||[];
 const engineerControls=engineer&&(h==='Mira'||engineerRecipients.length>0);
 const verse=R.currentRousingVerse1061(g),verseAnswer=canAnswerRousingVerse(h,verse);
 const intellect=R.currentArcaneIntellect1061(g),intellectOwner=intellect&&(remote()?intellect.recipient:'Vaelis');
 const intellectControls=intellect&&(h===intellectOwner||h==='Vaelis');
 const intellectMaestro=R.currentArcaneIntellectMaestro1061(g),intellectMaestroOwner=remote()?'Cassian':'Vaelis';
 const intellectMaestroControls=intellectMaestro&&(h===intellectMaestroOwner||h==='Vaelis');
 const eagleEffect=R.currentEagleEye1061(g),eagleEye=h==='Rowan'&&eagleEffect?.[R.eagleEyePrivateKey1061];
 const maestro=eagleEffect?.maestro,maestroOwner=remote()?'Cassian':'Rowan';
 const maestroControls=maestro&&(h==='Rowan'||h===maestroOwner);
 const animalEffect=R.currentAnimalSpeech1061(g),animalSpeech=h==='Thorne'&&animalEffect?.[R.animalSpeechPrivate1061];
 const animalMaestro=animalEffect?.maestro,animalMaestroOwner=remote()?'Cassian':'Thorne';
 const animalControls=animalSpeech||animalMaestro&&(h==='Thorne'||h===animalMaestroOwner);
 const hasActions=wolf||turret||choice||rocket||grand||crown||finale||restorationControls||engineerControls||intellectControls||intellectMaestroControls||eagleEye||maestroControls||animalControls||verse&&(verseAnswer||h==='Cassian');
 let panel=document.getElementById('healingSummonActions33627');
 if(!panel&&hasActions){const attack=document.getElementById('attack');if(attack){panel=document.createElement('div');panel.id='healingSummonActions33627';panel.className='mechanicsActions';panel.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin-top:8px';attack.parentElement.appendChild(panel)}}
 let finaleControls=finale&&panel?.querySelector('#perfectFinaleControls1061');
 if(panel){
  for(const child of Array.from(panel.children))if(child!==finaleControls)child.remove();
  panel.hidden=!hasActions;panel.style.display=hasActions?'flex':'none';
 }
 if(panel&&restorationControls){
  if(h===restorationActor)for(const id of ['pass32521','end','attack']){
   const control=document.getElementById(id);if(control)control.disabled=true;
  }
  const name=R.CARDS[restoration.cardId].name,recipient=restoration.recipients[restoration.selections.length];
  const state=document.createElement('span');state.setAttribute('role','status');
  state.textContent=restorationOffer?`${name}: ${restorationOffer.removeCondition?'choose a Condition to remove':'choose your Hero’s benefit'}.`:`${name}: waiting for ${heroDisplayName(recipient)}.`;
  panel.appendChild(state);
  const button=(id,label,handler)=>{
   const control=document.createElement('button');control.type='button';control.id=id;control.textContent=label;
   control.disabled=pending||!mpConnected()||!mpJoinReady;control.onclick=handler;panel.appendChild(control);
  };
  if(restorationOffer)button('restorationAnswer1061','Choose '+name,()=>answerRestoration1061(h,restorationOffer));
  button('restorationCancel1061','Cancel '+name,()=>cancelRestoration1061(h,restoration.id));
 }
 if(panel&&engineerControls){
  if(h==='Mira')for(const id of ['pass32521','end','attack']){
   const control=document.getElementById(id);if(control)control.disabled=true;
  }
  if(!engineerRecipients.length){
   const status=document.createElement('span');status.setAttribute('role','status');
   status.textContent=`Master Engineer: waiting for ${engineer.remaining.map(heroDisplayName).join(', ')}.`;
   panel.appendChild(status);
  }
  for(const hero of engineerRecipients){
   const button=document.createElement('button');button.type='button';
   button.textContent=`Master Engineer — ${heroDisplayName(hero)}`;
   button.disabled=pending||remote()&&(!mpConnected()||!mpJoinReady);
   button.onclick=()=>answerMasterEngineer1061(hero,engineer.id);panel.appendChild(button);
  }
 }
 if(panel&&verse&&(verseAnswer||h==='Cassian')){
  const name=verse.name,recipient=heroDisplayName(verse.recipient),state=document.createElement('span');
  state.setAttribute('role','status');
  state.textContent=verseAnswer?`${name}: ${recipient} may answer.`:`${name}: waiting for ${recipient}.`;
  panel.appendChild(state);
  if(verseAnswer){
   const button=document.createElement('button');button.type='button';button.id='rousingVerseAnswer1061';
   button.textContent=verse.stage==='offer'?`Answer ${name}`:'Choose a card to discard';
   button.disabled=pending||remote()&&(!mpConnected()||!mpJoinReady);
   button.onclick=()=>answerRousingVerse(h,verse);panel.appendChild(button);
  }
 }
 if(panel&&intellectControls){
  if(h===intellectOwner){
   const control=document.createElement('button');control.type='button';control.id='arcaneIntellectDiscard1061';
   control.textContent=`Arcane Intellect — discard for ${heroDisplayName(intellect.recipient)}`;
   control.disabled=pending;control.onclick=()=>answerArcaneIntellect1061(intellect);panel.appendChild(control);
  }else{
   const status=document.createElement('span');status.setAttribute('role','status');
   status.textContent=`Arcane Intellect: waiting for ${heroDisplayName(intellect.recipient)} to discard a card.`;
   panel.appendChild(status);
  }
  if(h==='Vaelis')for(const id of ['pass32521','end','attack']){
   const control=document.getElementById(id);if(control)control.disabled=true;
  }
 }
 if(panel&&intellectMaestroControls){
  if(h===intellectMaestroOwner){
   const button=document.createElement('button');button.type='button';button.id='arcaneIntellectMaestro1061';
   button.textContent='Answer Cassian’s Maestro';button.disabled=pending||remote()&&(!mpConnected()||!mpJoinReady);
   button.onclick=()=>answerArcaneIntellectMaestro1061(intellectMaestro);panel.appendChild(button);
  }else{
   const status=document.createElement('span');status.setAttribute('role','status');
   status.textContent=maestro.encore?'Waiting for Cassian’s follow-up choice.':'Maestro: waiting for Cassian’s draw choice.';panel.appendChild(status);
  }
  if(h==='Vaelis'){
   for(const id of ['pass32521','end','attack']){
    const control=document.getElementById(id);if(control)control.disabled=true;
   }
  }
 }
 if(panel&&(eagleEye||maestroControls)){
  if(eagleEye){
  const button=document.createElement('button');button.type='button';button.id='orderEagleEye1061';
  button.textContent='Order Eagle Eye cards';button.disabled=pending;button.onclick=()=>answerEagleEye1061(eagleEye);
  panel.appendChild(button);
  }else if(h===maestroOwner){
   const button=document.createElement('button');button.type='button';button.id='eagleEyeMaestro1061';
   button.textContent=maestro.encore?'Resolve Cassian’s follow-ups':'Answer Cassian’s Maestro';
   button.disabled=pending||!!R.passiveChoices(g,'Rowan').length;
   button.onclick=()=>answerExplorationCardMaestro1061(maestro);
   panel.appendChild(button);
  }else{
   const status=document.createElement('span');status.setAttribute('role','status');
   status.textContent='Maestro: waiting for Cassian’s draw choice.';panel.appendChild(status);
  }
  if(h==='Rowan')for(const id of ['pass32521','end','attack']){
   const control=document.getElementById(id);if(control)control.disabled=true;
  }
 }
 if(panel&&animalControls){
  if(animalSpeech||h===animalMaestroOwner){
   const button=document.createElement('button');button.type='button';button.disabled=pending;
   button.id=animalSpeech?'animalSpeechChoice1061':'animalSpeechMaestro1061';
   button.textContent=animalSpeech?'Finish Animal Speech':'Answer Cassian’s Maestro';
   button.onclick=()=>animalSpeech?answerAnimalSpeech1061(animalSpeech):answerExplorationCardMaestro1061(animalMaestro,true);
   panel.appendChild(button);
  }else{
   const status=document.createElement('span');status.setAttribute('role','status');
   status.textContent='Maestro: waiting for Cassian’s draw choice.';panel.appendChild(status);
  }
 }
 if(panel&&crown&&R.rallyingPresenceState){
  const quote=R.rallyingPresenceState(g,h),button=document.createElement('button');
  button.type='button';button.id='rallyingPresence1061';button.textContent=quote.used?'Rallying Presence · Used':'Rallying Presence';
  button.disabled=pending||!permitted(h)||!!quote.error;
  button.title=quote.error||'Recover 2 Health for all Heroes here. Once per Encounter.';
  button.onclick=()=>rallyingPresence(h);panel.appendChild(button);
 }
 if(panel&&turret){const button=document.createElement('button');button.id='fireTurret33628';button.textContent='Fire Turret';const token=String(R.body(g,h)?.statusActivation33627?.start||'round:'+g.round);button.disabled=pending||!permitted(h)||turret.data?.firedToken===token;button.onclick=()=>fireTurret(turret.id,h);panel.appendChild(button)}
 if(panel&&wolf){const button=document.createElement('button');button.id='defeatSpiritWolf33627';button.textContent='Remove Defeated Spirit Wolf';button.disabled=pending||!permitted(h);button.onclick=()=>defeat(wolf.id,h);panel.appendChild(button)}
 if(panel&&grand){const button=document.createElement('button');button.id='grandInventionResolve1068';button.textContent='Resolve '+(grand.card?.name||'Mira')+' Attack';button.disabled=pending||!permitted(h)||grandInFlight===grand.id;button.onclick=()=>resolveGrand();panel.appendChild(button)}
 if(panel&&rocket){const button=document.createElement('button');button.id='rocketBootsContinue1068';button.textContent='Rocket Boots: second Move or Stop';button.disabled=pending||!permitted(h)||!!g.healingEntries33627?.[h]||!!choice;button.onclick=()=>continueRocketBoots();panel.appendChild(button)}
 if(panel&&finale){
  const blocked=pending||!!finaleInFlight||!permitted(h)||!!g.healingEntries33627?.[h]||!!choice||finaleEarthbreakerPending(h);
  for(const id of ['pass32521','end']){const control=document.getElementById(id);if(control)control.disabled=true}
  const targets=finale.footwork?[]:R.perfectFinaleTargets(g,h)
   .filter(target=>R.perfectFinaleAttack(g,h,{finaleId:finale.id,enemyId:target.id}));
  const moves=finale.footwork?R.perfectFinaleFootworkMoves(g,h):finale.steps<2?R.perfectFinaleMoves(g,h,0,{caveInMove:true}):[];
  const snapshot=JSON.stringify([finale.id,finale.steps,finale.attacked.length,finale.footwork?.id,blocked,
   targets.map(target=>[target.id,target.en.name]),moves.map(move=>[move.key,move.t.name,move.cost])]);
  if(!finaleControls){
   finaleControls=document.createElement('div');finaleControls.id='perfectFinaleControls1061';
   finaleControls.style.display='contents';panel.appendChild(finaleControls);
  }
  if(finaleControls.dataset.snapshot!==snapshot){
   finaleControls.dataset.snapshot=snapshot;finaleControls.replaceChildren();
   const label=document.createElement('span');label.textContent='Perfect Finale · '+finale.steps+'/2 Moves · '+finale.attacked.length+'/3 Targets';
   finaleControls.appendChild(label);
   const button=(text,handler)=>{
    const el=document.createElement('button');el.type='button';el.textContent=text;el.disabled=blocked;el.onclick=handler;finaleControls.appendChild(el);return el;
   };
   for(const target of targets)button('Attack '+target.en.name,()=>attackPerfectFinale(target.id)).dataset.perfectFinaleEnemy=target.id;
   for(const move of moves){
    const cost=move.cost?' · '+move.cost+' extra Action'+(move.cost===1?'':'s'):'';
    if(finale.footwork)button('Fancy Footwork: move to '+move.t.name+cost,()=>continuePerfectFinale(move.key,finale.footwork.id)).dataset.perfectFinaleFootwork=move.key;
    else button('Move to '+move.t.name+cost,()=>continuePerfectFinale(move.key)).dataset.perfectFinaleMove=move.key;
   }
   if(finale.footwork)button('Decline Fancy Footwork',()=>continuePerfectFinale(null,finale.footwork.id)).id='declinePerfectFinaleFootwork1061';
   else button('Finish Perfect Finale',()=>continuePerfectFinale(null)).id='finishPerfectFinale1061';
  }
 }
 if(choice?.key==='Rowan::Last Arrow discard'){
  for(const id of ['pass32521','end','attack']){const control=document.getElementById(id);if(control)control.disabled=true}
 }
 if(moveCardChoicePending(h))for(const id of ['pass32521','end','attack']){
  const control=document.getElementById(id);if(control)control.disabled=true;
 }
 if(panel&&choice){const button=document.createElement('button');button.id='resolveHealingPassive33627';button.textContent='Resolve '+choice.label;button.disabled=pending||!permitted(h)||(choice.type==='moveCardBenefit'&&!!g.healingEntries33627?.[h]);button.onclick=async()=>{pending=true;try{await resolvePassives(h);await processEntry(g.healingEntries33627?.[h])}finally{pending=false;render()}};panel.appendChild(button)}
}
async function rallyingPresence(h=controlledHero()){
 if(pending||!permitted(h))return {error:'Use Rallying Presence during your own Hero turn.'};
 const quote=R.rallyingPresenceState(g,h);if(quote.error)return quote;
 pending=true;
 try{return await globalThis.ascMechanics33621.command('RALLYING_PRESENCE',{},h)}finally{pending=false;render()}
}
async function fireTurret(pieceId,h=controlledHero()){
 if(pending||!permitted(h))return {error:'Fire during Mira’s turn.'};const p=(g.heroCreatedPieces3294||[]).find(p=>p.id===pieceId);if(!p)return {error:'Turret no longer exists.'};
 const choices=actionChoices(h,()=>permitted(h)&&g.heroCreatedPieces3294?.some(piece=>piece.id===pieceId));
 pending=true;
 try{
  const enemy=await choices.choose((g.tiles[p.locationKey]?.enemies||[]).filter(e=>e.hp>0),'Turret: choose an Enemy in its Location',e=>e.name,true);
  if(!enemy)return {cancelled:true};
  const out=await choices.send('FIRE_TURRET',{pieceId,enemyId:String(enemy.roomEnemyId3301||enemy.uid||enemy.id||'')});
  if(!out?.error&&out.killed)window.q001AfterEnemyDefeat?.();return out;
 }finally{choices.close();pending=false;render()}
}
async function defeat(pieceId,h=controlledHero()){
 if(pending||!permitted(h))return {error:'Remove your Spirit Wolf during your own turn without a pending prompt.'};
 pending=true;
 try{return await globalThis.ascMechanics33621.command('DEFEAT_SPIRIT_WOLF',{pieceId},h)}finally{pending=false;render()}
}
async function processEntry(receipt,{skewerActivationToken}={}){
 const undertow=!remote()&&window.ascEncounterEffects1070?.undertow(g);
 const skewer=skewerActivationToken&&!remote()&&window.ascDragonLanceSkewer1061;
 const skewerTurn=skewer&&skewer.enemyTurn(g,skewerActivationToken);
 const skewerEntry=skewerTurn&&receipt&&g.healingEntries33627?.[receipt.actor]?.id===receipt.id&&
  skewer.receipt(g,receipt.actor,skewerTurn)?.used?.to===receipt.tileKey;
 const forcedEntry=undertow?.actor===controlledHero()&&undertow.entry?.hero===receipt?.actor&&undertow.entry?.tileKey===receipt?.tileKey||
  !remote()&&receipt?.magmaVanishActor1061===controlledHero()||skewerEntry;
 if(!receipt||entryInFlight.has(receipt.id)||receipt.actor!==controlledHero()&&!forcedEntry||R.passiveChoices(g,receipt.actor).some(choice=>choice.type!=='moveCardBenefit')||pLoc||pSearch||pEnc)return;
 if(remote()&&(!mpConnected()||!mpJoinReady||(!receipt.firstVisit1063&&globalThis.ascRoomTurn33618?.state?.()?.turnHero!==receipt.actor)))return;
 if(globalThis.ascPartyResourceExtras1058?.pending?.(g))return;
 const t=g.tiles?.[receipt.tileKey];if(!t)return;entryInFlight.add(receipt.id);
 try{
  const [x,y]=receipt.tileKey.split(',').map(Number);
  if(t.weatheredMapReveal1061&&!t.revealResolved){
   if(remote()||t.revealingHero33627!==receipt.actor)return;
   resolveLocationReveal(t,x,y,receipt.actor);
   if(!t.revealResolved||pSearch||pEnc)return;
  }
  const triggered=triggerFirstVisitIfEligible(t,x,y,receipt.actor);
  if(!remote())R.completeEntry(g,receipt.actor,{tileKey:receipt.tileKey,entryId:receipt.id},{authoritativeFirstVisit:true});
  else if(!triggered&&!pEnc)await globalThis.ascMechanics33621.command('CARD_ENTRY_COMPLETE',{tileKey:receipt.tileKey,entryId:receipt.id},receipt.actor);
 }finally{entryInFlight.delete(receipt.id)}
}
function moveCardDestinationLabel1061(move){
 const name=move.t.name||move.key;
 const terrain=move.wallRunnerTerrain1061==='ignore'?' · Ignore Difficult Terrain':
  move.wallRunnerTerrain1061==='pay'?' · Pay for Difficult Terrain':'';
 const cost=move.cost?` · ${move.cost} extra Action${move.cost===1?'':'s'}`:'';
 return name+terrain+cost;
}
async function resolvePassives(h){
 if(passiveInFlight.has(h))return false;
 passiveInFlight.add(h);
 try{return await resolveOwnedPassives(h)}finally{passiveInFlight.delete(h)}
}
async function resolveOwnedPassives(h){
 for(let count=0;count<100;count++){
  const q=R.passiveChoices(g,h)[0];if(!q)return true;const args={choiceId:q.id};
  const {id,type}=q;
  const movementChoice=q.type==='moveCardBenefit'||followUpMove(q)||R.isDashingAssaultChoice1061(q);
  const movementReady=()=>!g.healingEntries33627?.[h]&&permitted(h);
  if((movementChoice||q.type==='repeatingShot1061')&&!movementReady())return false;
  const choices=actionChoices(h,()=>{
   const step=R.passiveChoices(g,h)[0];
   return step?.id===id&&step.type===type&&(!movementChoice||movementReady());
  });
  let out;
  try{
   const {choose,confirm}=choices;
   if(q.type==='repeatingShot1061'){
    const held=(heroHand(h)||[]).filter(card=>card.uid);
    const selected=await choose(held,'Repeating Shot: discard one card to draw one',card=>card.name||card.id,true,'Keep hand');
    args.discardUid=selected?.uid??null;
   }else if(q.type===R.judgmentChoiceType1061){
    const allies=R.judgmentAllies1061(g,q.tileKey);
    if(allies.length){
     args.targetHero=await choose(allies,'Judgment of the Faithful: choose an allied Hero to gain Inspired',heroDisplayName,true,null);
     if(!args.targetHero)return false;
    }
   }else if(q.type==='moveCardBenefit'){
    const {benefit,drawAtTotem}=R.CARDS[q.card.id];
    args.mode=drawAtTotem?'draw':await choose([benefit,'draw'],`${q.label} — choose one`,mode=>mode==='armor'?'+1 Armor until the start of your next turn':mode==='stealth'?'Gain Stealth':'Draw 1 card',true);
    if(!args.mode)return false;
   }else if(type===R.dashingAssaultAttack1061){
    const targets=R.dashingAssaultAttackTargets1061(g,h,q.tileKey);
    const chosen=targets.length?await choose(targets,'Dashing Assault: choose an Enemy',
     ({en})=>`Attack ${en.name} · ${en.hp} Health`,true,null):null;
    if(!chosen&&targets.length)return false;
    args.targetId=chosen?String(chosen.en.roomEnemyId3301||globalThis.ascEnemyWorld1074.uid(g,chosen.en)):null;
   }else if(type===R.dashingAssaultReturn1061){
    const destinations=R.dashingAssaultReturnMoves1061(g,h,q);
    const move=await choose(destinations,'Dashing Assault: return to your previous Location?',
     row=>`Return to ${row.t.name}`+(row.cost?` · ${row.cost} extra Action${row.cost===1?'':'s'}`:''),true,'Stay here');
    args.tileKey=move?.key??null;
    if(move){args.entryChoices=await cardMoveEntryChoices(h,move.key,choices);if(!args.entryChoices)return false}
   }else if(followUpMove(q)){
    const destinations=R.isSecondMoveCardChoice1061(q)?R.secondMoveCardDestinations1061(g,h,q):
     type==='attackMoveCard1061'?R.attackMoveCardDestinations1061(g,h,q.cardId):R.lyraStrikeMoves1061(g);
    const move=await choose(destinations,`${q.label}: choose a connected revealed Location`,moveCardDestinationLabel1061,true,'Stay here');
    args.tileKey=move?.key??null;
    if(move?.wallRunnerTerrain1061)args.wallRunnerTerrain1061=move.wallRunnerTerrain1061;
    if(move){args.entryChoices=await cardMoveEntryChoices(h,move.key,choices);if(!args.entryChoices)return false}
   }else if(q.type==='drawDiscard'||q.type==='draw'){
    const draw=q.type==='drawDiscard'?'Draw 1 card, then discard 1 card':'Draw 1 card';
    args.accept=await confirm(`${q.label} — ${heroDisplayName(q.hero)}`,draw,'Decline the draw');
   }else if(q.type==='cleanseHero'){
    const list=R.harmful(g,q.hero);
    args.condition=await choose(list,`${q.label}: choose a harmful Condition on ${heroDisplayName(q.hero)}`,x=>`Remove ${x}`,true,'Decline the cleanse');
    if(!args.condition)args.accept=false;
   }else if(q.type==='discard'){
    const card=await choose(heroHand(q.hero)||[],`${q.label}: choose a card in ${heroDisplayName(q.hero)}’s hand to discard`,c=>c.name||c.id,true);
    if(!card)return false;args.discardUid=String(card.uid||card.id||'');
   }else{
    const targets=g.partyHeroes.filter(w=>R.alive(g,w)&&`${R.position(g,w).x},${R.position(g,w).y}`===q.tileKey&&(!['guardedHero','livingArrowBloom'].includes(q.type)||w!==q.owner));
    args.targetHero=await choose(targets,`${q.label}: choose the Hero to benefit`,heroDisplayName,true,q.type==='livingArrowBloom'?'Cancel':'Decline the benefit');
    if(!args.targetHero){if(q.type==='livingArrowBloom')return false;args.accept=false}
    else if(q.type==='totemAid'){
     args.mode=await choose(['heal','draw'],`${q.label}: choose the benefit`,x=>x==='heal'?'Recover 1 Health':'Draw 1 card',true,'Decline the benefit');
     if(!args.mode)args.accept=false;
    }
   }
   out=await choices.send('RESOLVE_HEAL_PASSIVE',args);
   if(out?.error||out?.cancelled)return false;
  }finally{choices.close()}
  if(followUpMove(q)&&out?.moved?.includes(h)&&!remote()){
   const {fromKey,toKey}=out.enemyEntries1074[0];
   const [x,y]=fromKey.split(',').map(Number),[tx,ty]=toKey.split(',').map(Number);
   window.ascPartyResourceEntry1058?.(h,{x,y},{x:tx,y:ty});
  }
  if((R.isSecondMoveCardChoice1061(q)||R.isDashingAssaultChoice1061(q))&&out?.entryReceipt)await processEntry(out.entryReceipt);
 }
 return false;
}
function conditionChoice(choices,h,label,list=R.removable(g,h)){if(!list.length)return undefined;return choices.choose(list,label,x=>`Remove ${x}`,true)}
function recoveryLabel(option){return option==='heal'?'Recover Health':option==='cleanse'?'Remove one Condition':'Gain Inspired'}
async function chooseOptions(choices,h,label,options,max){
 const first=await choices.choose(options,label,recoveryLabel,true);if(!first)return null;
 const out=[first];
 if(max>1){
  const rest=options.filter(x=>x!==first);
  const second=await choices.choose([...rest,done],`${label} — choose a second benefit`,option=>option===done?'Done':recoveryLabel(option),true);
  if(second===null)return null;if(second!==done)out.push(second);
 }
 const condition=out.includes('cleanse')?await conditionChoice(choices,h,label+': choose Condition'):undefined;
 if(condition===null)return null;return {hero:h,options:out,condition};
}
async function answerRestoration1061(h,offer){
 if(pending||!offer)return;
 const name=R.CARDS[offer.cardId].name;
 const choices=actionChoices(h,()=>h===controlledHero()&&R.restorationOffer1061(g,h)?.id===offer.id);
 pending=true;
 try{
  const label=`${name} — ${heroDisplayName(h)}`;
  const choice=offer.removeCondition?
   {condition:await conditionChoice(choices,h,label+': choose Condition',offer.conditions)}:await chooseOptions(choices,h,label,offer.options,offer.maximum);
  if(choice?.condition===null)return;
  if(!choice)return;
  const out=await choices.send('ANSWER_RESTORATION_1061',{
   draftId:offer.id,options:choice.options,condition:choice.condition,
  });
  if(!out?.error&&out?.cost&&h===R.restorationActor1061(offer.cardId))await resolvePassives(h);
 }finally{choices.close();pending=false;render()}
}
async function cancelRestoration1061(h,draftId){
 if(pending)return;
 pending=true;
 try{await globalThis.ascMechanics33621.command('CANCEL_RESTORATION_1061',{draftId},h)}
 finally{pending=false;render()}
}
async function answerMasterEngineer1061(hero,offerId){
 if(pending)return;
 const offer=R.masterEngineerOffer1061(g,hero);
 if(offer?.id!==offerId)return;
 const choices=actionChoices(hero,()=>R.masterEngineerOffer1061(g,hero)?.id===offerId);
 pending=true;
 try{
  const decline={decline:true};
  const picked=await choices.choose([...offer.options,decline],`Master Engineer — ${heroDisplayName(hero)}`,
   row=>row.decline?'Decline':`${row.name} → ${heroDisplayName(row.targetHero)}`,true,'Cancel');
  if(!picked)return;
  await choices.send(R.masterEngineerChoiceOp1061,{offerId,decline:picked.decline===true,itemKey:picked.itemKey,targetHero:picked.targetHero});
 }finally{choices.close();pending=false;render();}
}
function canAnswerRousingVerse(h,offer){return !!offer&&h===(remote()?offer.recipient:'Cassian')}
async function answerRousingVerse(h,offer){
 if(pending||!canAnswerRousingVerse(h,offer))return;
 pending=true;
 const makeChoices=stage=>actionChoices(h,()=>{
  const current=R.currentRousingVerse1061(g);
  return canAnswerRousingVerse(h,current)&&current.id===offer.id&&current.stage===stage;
 });
 let choices=makeChoices(offer.stage);
 try{
  if(offer.stage==='offer'){
   const accept=await choices.confirm(`${offer.name} — ${heroDisplayName(offer.recipient)}`,
    `Draw ${offer.count} card${offer.count===1?'':'s'} and discard 1 card`,'Decline the draw');
   const result=await choices.send(R.rousingVerseReplyOp1061,{offerId:offer.id,accept});
   if(!result?.awaitingDiscard)return;
   choices=makeChoices('discard');
  }
  const hand=heroHand(offer.recipient)||[];
  const card=await choices.choose(hand,`${offer.name}: choose a card to discard`,held=>{
   const copies=hand.filter(candidate=>candidate.name===held.name);
   return copies.length===1?held.name:`${held.name} · Copy ${copies.indexOf(held)+1}`;
  },true,null);
  if(card)await choices.send(R.rousingVerseReplyOp1061,{offerId:offer.id,discardUid:card.uid});
 }finally{choices.close();pending=false;render()}
}
async function answerArcaneIntellect1061(offer){
 const online=remote(),hero=online?offer.recipient:'Vaelis';
 if(pending||controlledHero()!==hero||R.currentArcaneIntellect1061(g)?.id!==offer.id)return;
 const choices=actionChoices(hero,()=>R.currentArcaneIntellect1061(g)?.id===offer.id);
 pending=true;
 try{
  const hand=R.arcaneIntellectChoices1061(g,offer);
  const card=await choices.choose(hand,`Arcane Intellect: choose a card for ${heroDisplayName(offer.recipient)} to discard`,held=>{
   const copies=hand.filter(copy=>copy.name===held.name);
   return copies.length===1?held.name:`${held.name} · Copy ${copies.indexOf(held)+1}`;
  },true,'Choose later');
  if(card){
   const reply={offerId:offer.id,discardUid:card.uid};
   if(online)await choices.send(R.arcaneIntellectDiscardOp1061,reply);
   else R.advanceArcaneIntellect1061(g,R.discardArcaneIntellect1061(g,offer.recipient,reply,{log}),
    {maestroSource:offer.maestro?offer.id:null,staffSource:offer.staffSource});
  }
 }finally{choices.close();pending=false;render();mpScheduleState()}
 const maestro=!online&&R.currentArcaneIntellectMaestro1061(g);
 if(maestro)await answerArcaneIntellectMaestro1061(maestro);
}
async function answerArcaneIntellectMaestro1061(offer){
 const online=remote(),hero=online?'Cassian':'Vaelis';
 if(pending||controlledHero()!==hero||R.currentArcaneIntellectMaestro1061(g)?.id!==offer.id)return;
 const choices=actionChoices(hero,()=>R.currentArcaneIntellectMaestro1061(g)?.id===offer.id);
 pending=true;
 try{
  const accept=await choices.choose([true,false],'Maestro after Arcane Intellect',
   value=>value?'Draw 1 card':'Decline',true,'Choose later');
  if(accept===null)return;
  const reply={offerId:offer.id,accept};
  if(online)await choices.send(R.arcaneIntellectMaestroOp1061,reply);
  else R.advanceArcaneIntellect1061(g,R.answerArcaneIntellectMaestro1061(g,'Cassian',reply,{log}),{staffSource:offer.staffSource});
 }finally{choices.close();pending=false;render();mpScheduleState()}
}
function defersArcaneIntellectMaestro1061(hero,card){
 const selection=arcaneIntellectSelection;
 return hero==='Vaelis'&&!!selection?.staffSource&&selection.game===g&&selection.uid===card?.uid;
}
function drawSelectedArcaneIntellect1061(h,card){
 const selection=arcaneIntellectSelection;
 if(remote()||h!=='Vaelis'||!selection||selection.game!==g||selection.uid!==card.uid)return undefined;
 selection.draw=R.drawArcaneIntellect1061(g,selection.recipient,card.uid,{log,commandId:selection.staffSource?.id});
 return selection.draw;
}
async function playArcaneIntellect1061(card,legacyPlay){
 const game=g,h='Vaelis',actor=R.body(game,h),online=remote();
 if(pending||R.hasPending(game,h)||!permitted(h)||!actor||window.busy())return false;
 const timeStopOfferId=online&&R.timeStopArcaneIntellect1061(game,card);
 const realityEcho=online&&window.ascEnemyRuntime1074?.realityEchoCard1061(h,card);
 // Room snapshots refresh the Hero objects even when the activation is unchanged.
 const availableCard=()=>{
  const current=R.body(g,h);
  if(!current||!permitted(h)||R.hasPending(g,h)||!online&&(g!==game||current!==actor))return null;
  const held=current.hand.find(candidate=>candidate.id===card.id&&candidate.uid===card.uid);
  if(!held)return null;
  if(timeStopOfferId)return R.timeStopArcaneIntellect1061(g,held)===timeStopOfferId?held:null;
  if(realityEcho)return window.ascEnemyRuntime1074?.realityEchoCard1061(h,held)?.sourceUid===realityEcho.sourceUid?held:null;
  if(online&&!R.ordinaryHostedArcaneIntellect1061(g,held))return null;
  return Number(current.actions||0)-Number(current.attackOnlyActions||0)>=extraCardActionCost32611(h,held,current)?held:null;
 };
 const choices=actionChoices(h,()=>!!availableCard());
 pending=true;
 let result;
 try{
  const recipient=await choices.choose(R.arcaneIntellectTargets1061(game),'Arcane Intellect: choose a Hero',heroDisplayName,false,'Keep card');
  const held=availableCard();
  if(!recipient||!held||!R.arcaneIntellectTargets1061(g).includes(recipient))return {cancelled:true};
  if(online){
   result=await choices.send(R.arcaneIntellectCastOp1061,{cardUid:held.uid,recipient,
    ...(timeStopOfferId?{timeStopOfferId}:{}),...(realityEcho?{realitySourceUid:realityEcho.sourceUid}:{})});
  }else{
   const staffSource=R.scopedArcaneIntellectStaffEcho1061(game,held)?{id:crypto.randomUUID(),cardUid:held.uid}:null;
   arcaneIntellectSelection={game,recipient,uid:held.uid,staffSource};
   result=await legacyPlay(held);
   const draw=arcaneIntellectSelection.draw;
   if(staffSource&&g===game&&draw&&!draw.error&&R.body(game,h)?.discard?.some(copy=>copy.uid===held.uid))
    R.advanceArcaneIntellect1061(game,draw,{staffSource,maestroSource:R.arcaneIntellectMaestroReady1061(game)?staffSource.id:null});
  }
 }finally{arcaneIntellectSelection=null;choices.close();pending=false;render()}
 const offer=R.currentArcaneIntellect1061(g);
 if(offer?.cardUid===card.uid&&(!online||offer.recipient===h))await answerArcaneIntellect1061(offer);
 else if(!online){
  const maestro=R.currentArcaneIntellectMaestro1061(g);
  if(maestro)await answerArcaneIntellectMaestro1061(maestro);
 }
 return result;
}
async function explorationDeckCardCommand1061(op,args,name='Eagle Eye'){
 const ack=await window.ascExplorationCommand33615(op,args,true);
 if(!ack||ack.rejected){log(ack?.reason||`The room did not confirm the ${name} choice.`);return false}
 window.ascExplorationApply33615(ack.exploration,name);
 return true;
}
async function chooseEagleEyeOrder1061(offer){
 const hero='Rowan',online=remote();
 const current=()=>R.currentEagleEye1061(g)?.[R.eagleEyePrivateKey1061]?.token===offer.token;
 if(pending||controlledHero()!==hero||!current())return false;
 const choices=actionChoices(hero,current),remaining=[...offer.options],order=[];
 pending=true;
 try{
  do{
   const label=order.length===0?'Choose the top Location':'Choose the next Location';
   const card=await choices.choose(remaining,`Eagle Eye: ${label}`,row=>`${row.name} · ${row.id}`,true,'Choose later');
   if(!card)return false;
   remaining.splice(remaining.indexOf(card),1);order.push(card.index);
  }while(remaining.length>1);
  if(remaining.length)order.push(remaining[0].index);
  if(!current())return false;
  if(online)return await explorationDeckCardCommand1061(R.eagleEyeOrder1061,{token:offer.token,order});
  const result=R.orderEagleEye1061(g,hero,{token:offer.token,order},{log});
  if(result.error)log(result.error);
  return !result.error;
 }finally{choices.close();pending=false;render();mpScheduleState()}
}
async function answerEagleEye1061(offer){
 const done=await chooseEagleEyeOrder1061(offer);
 if(done&&!remote()){
  const maestro=R.currentEagleEye1061(g)?.maestro;
  if(maestro)await answerExplorationCardMaestro1061(maestro);
 }
 return done;
}
async function answerExplorationCardMaestro1061(offer,animal=false){
 const online=remote(),owner=online?'Cassian':animal?'Thorne':'Rowan';
 const current=()=>(animal?R.currentAnimalSpeech1061(g):R.currentEagleEye1061(g))?.maestro?.token===offer.token;
 if(pending||controlledHero()!==owner||!current()||(!animal&&R.passiveChoices(g,'Rowan').length))return false;
 const choices=actionChoices(owner,current);
 pending=true;
 try{
  const benefits=animal?[{id:'maestro'}]:R.eagleEyeBenefits1061(g);
  const selected=benefits.length>1?await choices.choose(benefits,'Eagle Eye: Choose Cassian’s next follow-up',
   row=>row.id==='maestro'?'Maestro':'Encore',true,'Choose later'):benefits[0];
  if(!selected||!current())return false;
  let accept,recipient;
  if(selected.id==='encore'){
   const decline={decline:true};
   const value=await choices.choose([...selected.recipients,decline],'Encore: Give Inspired to a different Hero',
    choice=>choice===decline?'Decline Encore':heroDisplayName(choice),true,'Choose later');
   if(value==null||!current())return false;
   accept=value!==decline;
   if(accept)recipient=value;
  }else{
   accept=await choices.choose([true,false],'Maestro: Cassian may draw 1 card',
    yes=>yes?'Draw 1 card':'Decline draw',true,'Choose later');
   if(accept===null||!current())return false;
  }
  const args={token:offer.token,accept};
  if(selected.id==='encore')Object.assign(args,{benefit:'encore',recipient});
  if(online)return await explorationDeckCardCommand1061(animal?R.animalSpeechMaestro1061:R.eagleEyeMaestroOp1061,
   args,animal?'Animal Speech':'Eagle Eye');
  const submit=animal?R.answerAnimalSpeechMaestro1061:R.answerEagleEyeMaestro1061;
  const result=submit(g,'Cassian',args,{log});
  if(result.error)log(result.error);
  return !result.error;
 }finally{choices.close();pending=false;render();mpScheduleState()}
}
async function playEagleEye1061(card,legacyPlay){
 const hero='Rowan',game=g,unit=R.body(game,hero);
 if(pending||!permitted(hero)||window.busy()||R.hasPending(game,hero)||
    !unit?.hand?.some(held=>held.id===card.id&&held.uid===card.uid)||
    Number(unit.actions||0)-Number(unit.attackOnlyActions||0)<extraCardActionCost32611(hero,card,unit))return false;
 pending=true;
 try{
  if(remote()){
   if(!await explorationDeckCardCommand1061(R.eagleEyeStart1061,{cardUid:card.uid}))return false;
  }else await legacyPlay(card);
 }finally{pending=false;render()}
 const offer=R.currentEagleEye1061(g)?.[R.eagleEyePrivateKey1061];
 if(offer)return answerEagleEye1061(offer);
 const maestro=R.currentEagleEye1061(g)?.maestro;
 if(maestro&&!remote())return answerExplorationCardMaestro1061(maestro);
 return true;
}
async function answerAnimalSpeech1061(offer){
 const hero='Thorne',online=remote();
 const current=()=>R.currentAnimalSpeech1061(g)?.[R.animalSpeechPrivate1061]?.token===offer.token;
 if(pending||controlledHero()!==hero||!current())return false;
 const choices=actionChoices(hero,current);
 let resolved=false;
 pending=true;
 try{
  const options=[...offer.options,{index:null}];
  const selected=await choices.choose(options,'Animal Speech: Choose what to keep',
   row=>row.index===null?'Keep the inspected cards in order':`Discard ${row.name} · ${row.id}`,true,'Choose later');
  if(!selected||!current())return false;
  const args={token:offer.token,discardIndex:selected.index};
  if(online)return await explorationDeckCardCommand1061(R.animalSpeechReply1061,args,'Animal Speech');
  const result=R.answerAnimalSpeech1061(g,hero,args,{log});
  if(result.error){log(result.error);return false}
  resolved=true;
 }finally{choices.close();pending=false;render();mpScheduleState()}
 const maestro=R.currentAnimalSpeech1061(g)?.maestro;
 return maestro?answerExplorationCardMaestro1061(maestro,true):resolved;
}
async function playAnimalSpeech1061(card){
 const hero='Thorne',unit=R.body(g,hero),held=unit?.hand?.find(row=>row.id==='H007-011'&&row.uid===card.uid);
 if(pending||!held||!permitted(hero)||window.busy()||R.hasPending(g,hero)||
    window.ascStatusRules33627?.actionError(unit)||Number(unit.actions||0)-Number(unit.attackOnlyActions||0)<1)return false;
 pending=true;
 try{
  if(remote()){
   if(!await explorationDeckCardCommand1061(R.animalSpeechStart1061,{cardUid:held.uid},'Animal Speech'))return false;
  }else{
   const result=R.startAnimalSpeech1061(g,hero,held.uid);
   if(result.error){log(result.error);return false;}
   unit.actions--;unit.difficultPrepared=false;
   if(result.awaitingChoice)unit.hand.splice(unit.hand.indexOf(held),1);
   else discardExtraCard(hero,held);
   if(unit.leylineDiscount32517){unit.leylineDiscount32517=false;unit.nextCardDiscount=0}
   log('Thorne plays Animal Speech.');
  }
 }finally{pending=false;render();mpScheduleState()}
 const effect=R.currentAnimalSpeech1061(g),offer=effect?.[R.animalSpeechPrivate1061];
 if(offer)return answerAnimalSpeech1061(offer);
 if(effect?.maestro&&!remote())return answerExplorationCardMaestro1061(effect.maestro,true);
 return true;
}
let grandInFlight=null;
function miraDirectDamage(h,q,amount,label,arcCannon,ballista){
 if(!q?.en||Number(q.en.hp)<=0)return;
 const W=globalThis.ascEnemyWorld1074,S=globalThis.ascStatusRules33627;
 const sunhammer=arcCannon&&S.wearWeapon(g,h,'EQ115');
 const source=sunhammer||ballista||W?.flamingLongswordCopy(g,h)||W?.bloodletterAxe(g,h)?
  {attackerId:h,attackerKind:'hero',isAttack:false,weaponAttack:false,
   ...(sunhammer?{equipmentCard1061:arcCannon.card.id,damageType:'Physical',
    miraArcCannon1061:{receiptId:arcCannon.id,cardUid:arcCannon.card.uid}}:{}),
   ...(ballista?{damageType:'Physical',arcCannonSecondary1061:arcCannon.id}:{})}:undefined;
 const damage=S.damage(q.en,amount,source);
 log(label+': '+q.en.name+' suffers '+damage+' direct damage.');
 if(q.en.hp<=0){q.t.enemies=q.t.enemies.filter(e=>e!==q.en);creditKill(h,q.en,label);window.q001AfterEnemyDefeat?.()}
}
function resolveGrand(){
 const h=controlledHero(),receipt=R.grandReceipt(g,h);if(!receipt||!permitted(h)||grandInFlight===receipt.id)return {error:'No Grand Invention Attack is ready.'};
 if(!remote()&&['H010-001','H010-003'].includes(receipt.card?.id))
  return window.resolveAttackFollowUp1061(h,()=>resolveGrandAttack(h,receipt),receipt.card);
 return resolveGrandAttack(h,receipt);
}
function resolveGrandAttack(h,receipt){
 if(remote()&&!window.ascCombat33621?.flush)return {error:'Reconnect before resolving Grand Invention.'};
 const gear=globalThis.ascEnemyHeroAttack1074;
 const ballista=receipt.attack1069&&gear?.arcaneBallistaMiraCard(receipt.card.id)&&gear.arcaneBallistaCopy(g,h);
 if(ballista&&gear.arcaneBallistaExhausted(g,h))return {error:gear.arcaneBallistaError};
 const t=g.tiles?.[receipt.tileKey];if(!t)return {error:'Grand Invention Location unavailable.'};
 const flurry=window.ascTwinfangFlurry1061,W=window.ascEnemyWorld1074;
 const twinCandidate=remote()&&h==='Mira'&&receipt.attack1069&&receipt.card.id==='H010-001'&&receipt.targets?.length===1&&
  flurry?.copyId(g,h)&&!flurry.used(g,h)&&!window.ascEquipmentInstances1061?.weaponEtchingDamage(g,h,'EQ041');
 const twinTarget=twinCandidate&&R.miraTarget(g,receipt.targets[0]);
 const localTwin=twinTarget&&W.find(g,twinTarget.en,false)?.key===W.key(heroPos(h));
 grandInFlight=receipt.id;const prior=window.ascApplyingRoom33621;window.ascApplyingRoom33621=true;
 try{
  if(receipt.attack1069){
   const plans=receipt.targets.map(ref=>R.miraAttackPlan(g,h,receipt,ref)).filter(Boolean);
   const second=receipt.secondary?R.miraTarget(g,receipt.secondary):null;
   for(const plan of plans){const {q,bonus,ignore,onHit}=plan;if(q.en.hp<=0)continue;const before=Number(q.en.hp);
    const safeCard={...receipt.card,rules:'Make an Attack.',...(localTwin?{twinfangNamedPrimary1061:true}:{})};
    window.runtimeHeroAttackEnemy(h,safeCard,q,bonus,ignore);
    if(q.en.hp>0&&before>q.en.hp&&onHit)addCond(q.en,onHit);
   }
   if(ballista&&!gear.arcaneBallistaExhausted(g,h)){grandInFlight=null;return {error:'The paid Arcane Ballista Attack has not resolved.'}}
   if(second?.en.hp>0)miraDirectDamage(h,second,2,'Arc Cannon',receipt,ballista);
  }else{
   const [x,y]=receipt.tileKey.split(',').map(Number),targets=(t.enemies||[]).filter(e=>Number(e.hp)>0);
   for(const en of targets){if(en.hp>0)window.runtimeHeroAttackEnemy(h,receipt.card,{en,t,x,y,d:0},2,0);if(en.hp>0&&!globalThis.ascStatusRules33627.has(en,'Burning'))addCond(en,'Burning')}
  }
 }finally{window.ascApplyingRoom33621=prior}
 const finish=(deferredDefeat=false)=>{
  if(remote()){
   const livingTwin=localTwin&&flurry.precisionPrimaryEvent(g,h,receipt.card);
   g.pendingWeaponAttack33621={...g.pendingWeaponAttack33621,grandInventionId:receipt.id,
    ...(livingTwin?{twinfangPrecisionBolt1061:{cardUid:receipt.card.uid}}:{})};
   if(!window.ascCombat33621.flush('grand-invention-1068')){grandInFlight=null;return {error:'Combat submission unavailable. Reconnect to resolve the saved Attack.'}}
  }else{
   R.completeGrand(g,h,receipt.id);
   grandInFlight=null;
   if(deferredDefeat)window.q001AfterEnemyDefeat?.();
  }
  render();mpScheduleState();return {resolved:true};
 };
 const followUp=receipt.card?.id==='H010-003'?window.ascEnemyRuntime1074?.finishNamedLightning1061?.(h,finish):
  window.ascBasicWeaponFollowUp1061?.finishPaidCleave1061(h,receipt,finish);
 if(followUp)return followUp.finally(()=>{if(grandInFlight===receipt.id)grandInFlight=null});
 return finish();
}
async function continueRocketBoots(){
 const h=controlledHero(),move=R.body(g,h)?.rocketBootsMove1068;if(!move||pending||!permitted(h)||g.healingEntries33627?.[h]||R.passiveChoices(g,h).length)return {error:'Resolve the first Location before continuing Rocket Boots.'};
 const choices=actionChoices(h,()=>permitted(h)&&R.body(g,h)?.rocketBootsMove1068?.id===move.id&&
  !g.healingEntries33627?.[h]&&!R.passiveChoices(g,h).length);
 pending=true;
 try{
  const options=R.moveError(g,h)?[]:R.choices(g,h,'H010-016').locations;
  const choice=await choices.choose([{key:null,t:{name:'Stop moving'}},...options],'Rocket Boots: choose your second connected Location',q=>q.t.name,true);
  if(!choice)return {cancelled:true};
  const entryChoices=choice.key?await cardMoveEntryChoices(h,choice.key,choices,true):{[h]:{}};
  if(!entryChoices)return {cancelled:true};
  const result=await choices.send('ROCKET_BOOTS_CONTINUE',{moveId:move.id,tileKey:choice.key,entryChoices});
  if(!result?.error&&!result?.cancelled){await resolvePassives(h);if(result.entryReceipt)await processEntry(result.entryReceipt)}
  return result;
 }finally{choices.close();pending=false;render()}
}
async function cardMoveEntryChoices(h,tileKey,choices,alwaysChooseFog=false){
 const entry={},t=g.tiles[tileKey];
 if(!t)return null;
 if(t.id==='L043'&&(alwaysChooseFog||R.cardMoveFogChoice1061(g,h,t))){
  entry.fog=await choices.choose(['Hidden','Armor'],'Foggy Meadow: choose the Movement benefit',x=>x==='Hidden'?'Gain Hidden':'Gain +1 Armor',true);
  if(!entry.fog)return null;
 }
 if(R.alive(g,'Thorne')&&`${R.position(g,'Thorne').x},${R.position(g,'Thorne').y}`===tileKey&&g.heroAbilityRuntime3362?.round?.['Thorne::Wild Growth']!==g.round)
  entry.wildGrowth=await choices.confirm(`Wild Growth — ${heroDisplayName(h)}`,'Grant Regenerating','Skip Regenerating');
 return {[h]:entry};
}
async function settleCardMove(op,args,h,choices){
  const result=await choices.send(op,args);
  if(!result?.error&&result.moved?.includes(h)){
   if(!remote()){
    const {fromKey,toKey}=result.enemyEntries1074[0];
    const [x,y]=fromKey.split(',').map(Number),[tx,ty]=toKey.split(',').map(Number);
    window.ascPartyResourceEntry1058?.(h,{x,y},{x:tx,y:ty});
   }
   await resolvePassives(h);
   if(result.entryReceipt){
    await processEntry(result.entryReceipt);
    if(moveCardChoicePending(h))await resolvePassives(h);
   }
  }
  return result;
}
function finaleEarthbreakerPending(hero){return !!globalThis.ascMaulOfTheMountain1061?.pending(g,hero).length}
async function continuePerfectFinale(tileKey,footworkId){
 const h=controlledHero(),receipt=R.perfectFinaleReceipt(g,h);
 if(!receipt||pending||finaleInFlight||!permitted(h)||finaleEarthbreakerPending(h))return {error:'Perfect Finale cannot continue now.'};
 const {id,steps,footwork}=receipt;
 const choices=actionChoices(h,()=>{
  const active=R.perfectFinaleReceipt(g,h);
  return permitted(h)&&!finaleInFlight&&!finaleEarthbreakerPending(h)&&active?.id===id&&
   active.steps===steps&&active.footwork?.id===footwork?.id;
 });
 pending=true;
 try{
  const entryChoices=tileKey===null?{}:await cardMoveEntryChoices(h,tileKey,choices);
  if(!entryChoices)return {cancelled:true};
  const args={finaleId:id,tileKey,entryChoices};
  if(footworkId)args.footworkId=footworkId;
  return await settleCardMove('PERFECT_FINALE_CONTINUE_1061',args,h,choices);
 }finally{choices.close();pending=false;render()}
}
function attackPerfectFinale(enemyId){
 const h=controlledHero(),receipt=R.perfectFinaleReceipt(g,h);
 if(!receipt||pending||finaleInFlight||!permitted(h)||finaleEarthbreakerPending(h))return;
 const command={finaleId:receipt.id,enemyId},target=R.perfectFinaleAttack(g,h,command);
 if(!target)return;
 const {chosen,actual}=target,[x,y]=chosen.tileKey.split(',').map(Number);
 const prior=window.ascApplyingRoom33621,healthBefore=Number(actual.en.hp);
 window.ascApplyingRoom33621=true;finaleAttackActive=true;
 try{
  window.runtimeHeroAttackEnemy(h,receipt.card,{en:chosen.en,t:chosen.t,x,y,d:0,dist:0},3,0);
  if(remote()){
   finaleInFlight={id:receipt.id,enemyId};
   g.pendingWeaponAttack33621={...g.pendingWeaponAttack33621,perfectFinale1061:command};
  }else R.recordPerfectFinaleAttack(g,h,receipt.id,[enemyId,actual.id],{damage:healthBefore-Number(actual.en.hp)});
 }finally{window.ascApplyingRoom33621=prior;finaleAttackActive=false}
 if(remote()&&!window.ascCombat33621?.flush('perfect-finale-1061')){
  finaleInFlight=null;mpSend('REQUEST_STATE',{});
 }
 render();mpScheduleState();
}
async function play(card){
 const h=controlledHero();if(pending||!permitted(h)){const error='Start your own living Hero’s turn without a pending prompt before playing this card.';log(error);return {error}}
 const choices=actionChoices(h,()=>permitted(h)&&(heroHand(h)||[]).some(held=>
  held===card||held.id===card.id&&held.uid===card.uid));
 pending=true;
 try{return await playChosenCard(card,h,choices)}finally{choices.close();pending=false;render()}
}
async function playChosenCard(card,h,choices){
 const {choose,confirm,send}=choices;
 const args={cardId:card.id,cardUid:card.uid||null};
 if(R.isSeraphineSupport1061(card.id)){
  if(card.id==='H006-009'){
   args.targetHero=await choose(R.seraphineSupportRecipients1061(g,card.id),'Lay on Hands: choose a Hero in this Location',heroDisplayName,true,'Keep Card');
   if(!args.targetHero)return {cancelled:true};
  }
  const result=await send('PLAY_HEAL_SUMMON',args);
  if(!result?.error&&!result?.cancelled)await resolvePassives(h);
  return result;
 }
 if(card.id==='H012-011')return send('PLAY_HEAL_SUMMON',args);
 if(card.id==='H001-014'){
  const result=await send('PLAY_HEAL_SUMMON',args);
  if(!result?.error&&!result?.cancelled)await resolvePassives(h);
  return result;
 }
 if(card.id==='H012-016'){
  const blocked=globalThis.ascStatusRules33627.actionError(R.body(g,h));
  if(blocked){log(blocked);return {error:blocked}}
  const eligible=R.breakFreeConditions(g);
  if(!eligible.length){const error='Break Free needs a Status it can remove from Garruk.';log(error);return {error}}
  const condition=await choose(eligible,'Break Free: choose a Status to remove',status=>status,false,'Keep Card');
  if(!condition)return {cancelled:true};
  return send('PLAY_HEAL_SUMMON',{...args,condition});
 }
 if(card.id==='H005-010'){
  const result=await send('PLAY_HEAL_SUMMON',args);
  if(!result?.error&&!result?.cancelled)await resolvePassives(h);
  return result;
 }
 if(card.id==='H001-012'){
  const first=await choose(R.rallyTargets(g),'Rally: choose a Hero in Aldric’s Location (Cancel keeps the card)',heroDisplayName,true);
  if(!first)return {cancelled:true};
  const remaining=R.rallyTargets(g).filter(target=>target!==first);
  const second=await choose(remaining,'Rally: choose a second Hero',heroDisplayName,true,'Done');
  const result=await send('PLAY_HEAL_SUMMON',{...args,targets:second?[first,second]:[first]});
  if(!result?.error&&!result?.cancelled)await resolvePassives(h);
  return result;
 }
 if(card.id==='H010-010'){
  const sites=R.mechanicalTrapSites1061(g,h);
  if(!sites.length){const error='Mechanical Trap needs a legal connected revealed Location.';log(error);return {error}}
  const site=await choose(sites,'Mechanical Trap: choose a connected revealed Location',row=>row.t.name||row.key,true);
  if(!site)return {cancelled:true};
  return send('PLAY_HEAL_SUMMON',{...args,tileKey:site.key});
 }
 const moveCard=R.CARDS[card.id];
 if(R.isMoveCard(card.id)){
  const destinations=R.moveCardDestinations(g,h,card.id,card.uid);
  if(!destinations.length){const error=`${moveCard.name} needs a legal connected revealed Location and enough Actions to Move.`;log(error);return {error}}
  const chosen=await choose(destinations,`${moveCard.name}: choose a connected revealed Location (Cancel keeps the card)`,
   moveCardDestinationLabel1061,true);
  if(!chosen)return {cancelled:true};
  if(moveCard.servant){
   const servants=R.graveMarchServants(g);
   if(servants.length){
    const follower=await choose([{id:null},...servants],'Grave March: choose a Bone Servant to move (Cancel keeps the card)',
     piece=>piece.id?`Bone Servant · ${piece.hp} / ${piece.maxHp} Health`:'Leave every Bone Servant here',true);
    if(!follower)return {cancelled:true};
    args.pieceId=follower.id;
   }
  }
  args.tileKey=chosen.key;
  if(chosen.wallRunnerTerrain1061)args.wallRunnerTerrain1061=chosen.wallRunnerTerrain1061;
  args.entryChoices=await cardMoveEntryChoices(h,chosen.key,choices);
  if(!args.entryChoices)return {cancelled:true};
  return settleCardMove('PLAY_HEAL_SUMMON',args,h,choices);
 }
 if(card.id==='H001-018'){
  const discard=g.heroDiscard||[],conditions=R.veteransResolveConditions(g);
  const modes=[...(discard.length?[{id:'recover',label:'Recover a discarded Hero Deck card'}]:[]),
   ...(conditions.length?[{id:'remove',label:'Remove a Condition affecting Aldric'}]:[])];
  if(!modes.length){log('Veteran’s Resolve: no discarded card or removable Condition is available.');return {cancelled:true}}
  const mode=await choose(modes,'Veteran’s Resolve — choose one (Cancel keeps the card)',option=>option.label,true);
  if(!mode)return {cancelled:true};
  if(mode.id==='recover'){
   const recovered=await choose(discard,'Veteran’s Resolve — choose a discarded card (Cancel keeps the card)',held=>held.name,true);
   if(!recovered)return {cancelled:true};
   args.recoverUid=recovered.uid;
  }else{
   args.condition=await choose(conditions,'Veteran’s Resolve — choose a Condition (Cancel keeps the card)',condition=>condition,true);
   if(!args.condition)return {cancelled:true};
  }
  const preview=R.preview(g,h,args);
  if(preview.error){log(preview.error);return preview}
  return send('PLAY_HEAL_SUMMON',args);
 }
 if(card.id==='H005-007'){
  const targets=R.rowanMarkTargets(g);
  if(!targets.length){const error='Predator’s Mark needs a visible Enemy within three connections.';log(error);return {error}}
  const target=await choose(targets,'Predator’s Mark: choose an Enemy',row=>row.en.name+' — '+row.t.name,true);
  if(!target)return {cancelled:true};
  return send('PLAY_HEAL_SUMMON',{...args,enemyId:target.uid});
 }
 if(['H016-018','H013-009'].includes(card.id)){
  const name=R.CARDS[card.id].name,targets=R.spiritSnareTargets(g,h);
  if(!targets.length){const error=`${name} needs a visible Enemy within two legal connections.`;log(error);return {error}}
  const target=await choose(targets,`${name}: choose an Enemy`,row=>row.enemy.name+' at '+g.tiles[row.locationKey].name,true);
  if(!target)return {cancelled:true};
  return send('PLAY_HEAL_SUMMON',{...args,enemyId:target.id});
 }
 if(card.id==='H015-015'){
  const targets=R.tauntingSaluteTargets1061(g);
  if(!targets.length){const error='Taunting Salute needs a visible Enemy in Lucien’s Location.';log(error);return {error}}
  const target=await choose(targets,'Taunting Salute: choose an Enemy',row=>`${row.en.name} (${row.en.hp} Health)`,true,'Keep Card');
  if(!target)return {cancelled:true};
  return send('PLAY_HEAL_SUMMON',{...args,enemyId:target.uid});
 }
 if(card.id==='H002-013'){
  const targets=R.createOpeningTargets(g);
  if(!targets.length){const error='Create Opening needs a visible enemy in Lyra’s Location.';log(error);return {error}}
  const target=await choose(targets,'Create Opening: choose an Enemy',row=>row.en.name);
  if(!target)return {cancelled:true};
  return send('PLAY_HEAL_SUMMON',{...args,enemyId:target.uid});
 }
 if(card.id==='H003-018'){
  const site=R.holyInsightContext1061(g,h);
  if(!site)return {error:'Holy Insight requires Elara’s current revealed Location.'};
  const options=[{id:'reveal',label:'Reveal face-down tokens'}];
  if(site.objective)options.push({id:'insight',label:'Gain 2 Insight toward the Objective'});
  const choice=await choose(options,'Holy Insight',option=>option.label,true,'Keep Card');
  if(!choice)return {cancelled:true};
  const result=await send('PLAY_HEAL_SUMMON',{...args,tileKey:site.tileKey,insightScope:site.insightScope,insightChoice:choice.id});
  if(result?.holyInsight?.suspect)window.checkGenericQuestObjective?.();
  return result;
 }
 if(card.id==='H003-019'){
  const site=R.purificationOptions1061(g,h);
  if(!site?.options.length){const error='Rite of Purification has no available benefit at this Location.';log(error);return {error}}
  const first=await choose(site.options,'Rite of Purification: choose a benefit',option=>option.label,true,'Keep card');
  if(!first)return {cancelled:true};
  const remaining=site.options.filter(option=>option.category!==first.category);
  const second=site.consecrated&&remaining.length?await choose(remaining,'Rite of Purification: choose a second benefit',
   option=>option.label,true,'Use first benefit only'):null;
  const purificationChoices=[];
  for(const option of second?[first,second]:[first]){
   const selected={id:option.id};
   if(option.rewards?.length){
    const reward=await choose(option.rewards,'Rite of Purification: choose the final Fracture reward',row=>row.label,true,'Keep card');
    if(!reward)return {cancelled:true};
    selected.reward=reward.id;
   }
   purificationChoices.push(selected);
  }
  return send('PLAY_HEAL_SUMMON',{...args,tileKey:site.tileKey,insightScope:site.insightScope,purificationChoices});
 }
 if(R.isKaelSupport1061(card.id)&&card.id!=='H009-012'){
  const result=await send('PLAY_HEAL_SUMMON',args);
  if(result?.pendingChoices)await resolvePassives(h);
  return result;
 }
 if(card.id==='H009-020'){
  return send('PLAY_HEAL_SUMMON',args);
 }
 if(card.id==='H015-020'){
  if(R.perfectFinaleUsed(g)){log('Perfect Finale has already been used this Quest.');return {error:'Perfect Finale has already been used this Quest.'}}
  const cost=Math.max(0,3-Math.max(0,Number(R.body(g,h)?.nextCardDiscount)||0));
  const destinations=R.perfectFinaleMoves(g,h,cost,{caveInMove:true});
  if(!destinations.length){log('Perfect Finale needs a legal connected revealed Location and enough Actions to enter it.');return {error:'No eligible Perfect Finale Move.'}}
  const first=await choose(destinations,'Perfect Finale: choose the first connected revealed Location (Cancel keeps the card)',entry=>entry.t.name+(entry.cost?' · '+entry.cost+' extra Action'+(entry.cost===1?'':'s'):''),true);
  if(!first)return {cancelled:true};
  args.tileKey=first.key;args.entryChoices=await cardMoveEntryChoices(h,first.key,choices);
  if(!args.entryChoices)return {cancelled:true};
  return settleCardMove('PLAY_HEAL_SUMMON',args,h,choices);
 }
 const options=R.choices(g,h,card.id);
 if(R.MIRA_ATTACKS[card.id]){
 const spec=R.MIRA_ATTACKS[card.id],targets=R.miraTargets(g,h,card.id);
 if(!targets.length)return {error:'No eligible Enemy within range.'};
 if(!spec.area){args.target=await choose(targets,card.name+': choose an Enemy',q=>q.name+' — '+g.tiles[q.tileKey].name,true);if(!args.target)return {cancelled:true}}
 if(card.id==='H010-007'){const others=targets.filter(q=>q.tileKey===args.target.tileKey&&q.index!==args.target.index);if(others.length){args.secondary=await choose(others,'Arc Cannon: choose the second Enemy to suffer 2 direct damage',q=>q.name,true);if(!args.secondary)return {cancelled:true}}}
 }else if(card.id==='H010-015'){
 const destination=await choose(options.locations,'Grapple Launcher: choose connected revealed Location',q=>q.t.name,true);if(!destination)return {cancelled:true};args.tileKey=destination.key;
 }else if(card.id==='H010-016'){
 const moves=R.moveError(g,h)?[]:options.locations;
 const destination=await choose([{key:null,t:{name:'Stay in this Location'}},...moves],'Rocket Boots: choose your first connected Location, or Stay (Cancel keeps the card)',q=>q.t.name,true);if(!destination)return {cancelled:true};args.tileKey=destination.key;args.continueMove=destination.key!==null&&await confirm('Rocket Boots','Offer a second Move after entry','Stop after the first Move');
 }else if(['H010-009','H010-019','H010-020','H016-017'].includes(card.id)){
  // These cards have no picked target. The shared rules determine their effects.
 }else if(card.id==='H010-011'){
  const constructs=R.constructs(g).filter(p=>p.hp>0&&(p.locationKey||p.k)===`${R.position(g,h).x},${R.position(g,h).y}`);
  const targets=[...options.heroes.map(hero=>({hero})),...constructs.map(piece=>({piece}))];
  const target=await choose(targets,'Emergency Repair: choose a Hero or Construct',q=>q.hero?heroDisplayName(q.hero):q.piece.name+' ('+q.piece.hp+'/'+q.piece.maxHp+' Health)',true);if(!target)return {cancelled:true};
  if(target.hero)args.targetHero=target.hero;else args.pieceId=target.piece.id;
 }else if(card.id==='H007-010'){
  args.targetHero=await choose(options.heroes,'Wild Growth: choose one Hero in Thorne’s Location',heroDisplayName,true);
  if(!args.targetHero)return {cancelled:true};
 }else if(card.id==='H007-012'){
  args.targetHero=await choose(options.heroes,card.name+': choose one Hero',heroDisplayName,true);if(!args.targetHero)return {cancelled:true};
  const eligible=R.removable(g,args.targetHero).filter(n=>['Bleeding','Burning'].includes(n));
  if(eligible.length){args.condition=await choose(eligible,card.name+': choose exactly one Condition to remove',x=>x);if(!args.condition)return {cancelled:true}}
 }else if(card.id==='H016-011'){
  args.targetHero=await choose(options.heroes,'Ancestor’s Blessing: choose one Hero in Asha’s Location',heroDisplayName,true);
  if(!args.targetHero)return {cancelled:true};
 }else if(card.id==='H009-012'){
  const eligible=R.removableHarmfulStatuses(g,h);
  if(eligible.length){
   args.condition=await choose(eligible,'Meditate: choose one harmful Status to remove',status=>status,true,'Keep Card');
   if(!args.condition)return {cancelled:true};
  }
 }else if(card.id==='H016-012'){
  const targets=R.cleansingSmokeTargets(g,h);
  if(!targets.length){const error='Cleansing Smoke needs a Hero here with a removable harmful Status Effect.';log(error);return {error}}
  args.targetHero=await choose(targets,'Cleansing Smoke: choose a Hero in Asha’s Location',heroDisplayName);
  if(!args.targetHero)return {cancelled:true};
  const eligible=R.cleansingSmokeConditions(g,args.targetHero);
  args.condition=await choose(eligible,`Cleansing Smoke: choose a harmful Status Effect to remove from ${heroDisplayName(args.targetHero)}`,status=>status);
  if(!args.condition)return {cancelled:true};
 }else if(['H008-009','H008-010','H008-012'].includes(card.id)){
  if(card.id==='H008-010'){
   const enemies=R.distractingTuneTargets1061(g);
   if(!enemies.length){const error='Distracting Tune needs a visible Enemy in Cassian’s Location.';log(error);return {error}}
   const picked=await choose(enemies,'Distracting Tune: choose an Enemy in Cassian’s Location',
    ({en})=>`${en.name} · ${en.hp} Health`,true,'Keep Card');
   if(!picked)return {cancelled:true};
   args.enemyId=picked.uid;
  }
  const targets=R.rousingVerseTargets1061(g);
  if(targets.length){
   args.verseHero=await choose(targets,'Rousing Verse: choose another Hero in Cassian’s Location',heroDisplayName,true,'Keep Card');
   if(!args.verseHero)return {cancelled:true};
  }
 }else if(card.id==='H003-012'){
  args.targets=[];
  const remaining=[...options.allies];
  while(args.targets.length<2){
   if(args.targets.length&&!remaining.length)break;
   const first=!args.targets.length;
   const target=await choose([...remaining,done],first?'Bless: Choose allied Heroes':'Bless: Choose a second ally',
    option=>option===done?(first?'Bless without choosing a Hero':'Bless the selected Hero'):heroDisplayName(option),true,'Keep Card');
   if(target===null)return {cancelled:true};
   if(target===done)break;
   args.targets.push(target);
   remaining.splice(remaining.indexOf(target),1);
  }
  if(R.body(g,h).supportInnateRound!==g.round){
   args.graceHero=await choose(R.choices(g,h,card.id).heroes,'Divine Grace: Choose a Hero here to recover Health',
    heroDisplayName,true,'Keep Card');
   if(!args.graceHero)return {cancelled:true};
  }
 }else if(R.isFixedRestoration1061(card.id)){
  const recipients=R.fixedRestorationTargets1061(g,card.id);
  if(!recipients.length){const error=`${card.name} needs eligible Heroes in this Location.`;log(error);return {error}}
  if(remote())return send('BEGIN_RESTORATION_1061',args);
  args.selections=[];
  for(const hero of recipients){
   const conditions=R.fixedRestorationConditions1061(g,hero,card.id);
   const condition=conditions.length>1?await conditionChoice(choices,hero,card.name+` — ${heroDisplayName(hero)}: choose Condition`,conditions):conditions[0];
   if(condition===null)return {cancelled:true};
   args.selections.push({hero,condition});
  }
 }else if(['H003-013','H003-014'].includes(card.id)){
  const holy=R.consecrated(g,`${R.position(g,h).x},${R.position(g,h).y}`),prayer=card.id==='H003-013';args.selections=[];
  let selected=[];
  if(prayer){
   const pool=[...options.heroes];
   while(selected.length<2&&pool.length){
    const eligible=selected.length?[...pool,done]:pool;
    const who=await choose(eligible,`${card.name}: choose Hero ${selected.length+1} of up to 2`,option=>option===done?'Done':heroDisplayName(option),true);
    if(who===null)return {cancelled:true};if(who===done)break;
    selected.push(who);pool.splice(pool.indexOf(who),1);
   }
  }else selected=[...options.heroes];
  if(!selected.length)return {cancelled:true};
  if(remote()){
   const begin={cardId:card.id,cardUid:card.uid,...(prayer?{recipients:selected}:{})};
   if(R.body(g,h).supportInnateRound!==g.round){
    begin.graceHero=await choose(options.heroes,'Divine Grace: choose the Hero here to recover 1 Health',heroDisplayName,true);
    if(!begin.graceHero)return {cancelled:true};
   }
   return send('BEGIN_RESTORATION_1061',begin);
  }
  let prayerBothUsed=false;
  for(const who of selected){const both=holy&&(!prayer||!prayerBothUsed)&&(!prayer||await confirm(`${card.name} — ${heroDisplayName(who)}`,'Recover 1 Health and remove one Condition','Choose one benefit'));
   let selection;if(prayer&&both){const condition=await conditionChoice(choices,who,card.name+': choose Condition');if(condition===null)return {cancelled:true};selection={hero:who,options:['heal','cleanse'],condition};prayerBothUsed=true}else selection=await chooseOptions(choices,who,`${card.name} — ${heroDisplayName(who)}`,prayer?['heal','cleanse']:['heal','cleanse','inspired'],both?2:1);
   if(!selection)return {cancelled:true};args.selections.push(selection);
  }
  if(R.body(g,h).supportInnateRound!==g.round){args.graceHero=await choose(options.heroes,'Divine Grace: choose the Hero here to recover 1 Health',heroDisplayName,true);if(!args.graceHero)return {cancelled:true}}
 }else if(['H003-015','H003-017'].includes(card.id)){
  const destination=await choose(options.locations,card.name+': choose connected Location (Cancel keeps the card)',q=>q.t.name||q.key,true);if(!destination)return {cancelled:true};args.tileKey=destination.key;
  args.mode=await choose(['heal','cleanse'],card.name+': choose the effect after moving',x=>x==='heal'?'Recover Health':'Remove Condition',true);if(!args.mode)return {cancelled:true};
  if(card.id==='H003-015'&&args.mode==='cleanse'){args.condition=await conditionChoice(choices,h,card.name+': choose your Condition');if(args.condition===null)return {cancelled:true}}
  if(card.id==='H003-017'){
   const allies=g.partyHeroes.filter(w=>w!==h&&R.alive(g,w)&&`${R.position(g,w).x},${R.position(g,w).y}`===destination.key);
   if(args.mode==='heal'){if(!allies.length){const error='Wings of Mercy: no living allied Hero occupies the selected destination. Choose a different Location or the cleanse effect.';log(error);return {error}}args.healHero=await choose(allies,card.name+': choose allied Hero in the destination to recover 2 Health',who=>heroDisplayName(who)+' ('+R.body(g,who).hp+'/'+globalThis.ascStatusRules33627.maxHp(g,who)+' Health)',true);if(!args.healHero)return {cancelled:true}}
   else{args.cleanse={};for(const who of allies){const condition=await conditionChoice(choices,who,card.name+': choose Condition on '+heroDisplayName(who));if(condition===null)return {cancelled:true};if(condition)args.cleanse[who]=condition}}
  }
 }else if(card.id==='H001-016'){
  const escort=R.shieldEscortOptions1061(g,h,args);
  if(escort.error||!escort.options.length){const error=escort.error||'Shield Escort needs an allied Hero here and a legal connected Move for both Heroes.';log(error);return {error}}
  const target=await choose(escort.options,'Shield Escort: choose an allied Hero',row=>heroDisplayName(row.ally),true);
  if(!target)return {cancelled:true};
  const destination=await choose(target.destinations,'Shield Escort: choose a connected Location',row=>row.t.name||row.key,true);
  if(!destination)return {cancelled:true};
  args.allyHero=target.ally;args.tileKey=destination.key;
 }else if(card.id==='H003-016'){
  if(!options.allies.length||!options.locations.length){const error='Shepherd the Faithful needs an allied Hero here and a connected revealed Location.';log(error);return {error}}
  args.allyHero=await choose(options.allies,'Shepherd the Faithful: choose the allied Hero to move with Elara',heroDisplayName);
  if(!args.allyHero)return {cancelled:true};
  const destination=await choose(options.locations,'Shepherd the Faithful: choose the same connected Location for both Heroes',q=>q.t.name||q.key,true);
  if(!destination)return {cancelled:true};args.tileKey=destination.key;
  args.healHero=await choose([h,args.allyHero],'Shepherd the Faithful: after moving, choose who recovers 1 Health',who=>`${heroDisplayName(who)} (${R.body(g,who).hp} Health)`,true);
  if(!args.healHero)return {cancelled:true};
 }else{
  if(!options.enemies.length){const error='Spirit Wolf needs an Enemy in Thorne’s Location for its immediate damage.';log(error);return {error}}
  const target=await choose(options.enemies,'Spirit Wolf: choose the Enemy here that suffers 2 damage',q=>`${q.en.name} (${q.en.hp} Health)`);
  if(!target)return {cancelled:true};args.enemyIndex=target.index;args.enemyId=String(target.en.roomEnemyId3301||target.en.uid||target.en.id||'');
 }
 if(args.tileKey){args.entryChoices={};const moved=['H001-016','H003-016'].includes(card.id)?[h,args.allyHero]:[h],t=g.tiles[args.tileKey],thorneAt=R.alive(g,'Thorne')&&(moved.includes('Thorne')||`${R.position(g,'Thorne').x},${R.position(g,'Thorne').y}`===args.tileKey);
  for(const who of moved){const entry=args.entryChoices[who]={};if(t.id==='L043'){entry.fog=await choose(['Hidden','Armor'],`Foggy Meadow: choose ${heroDisplayName(who)}’s Hidden Movement benefit`,x=>x==='Hidden'?'Gain Hidden':'Gain +1 Armor',true);if(!entry.fog)return {cancelled:true}}if(thorneAt&&g.heroAbilityRuntime3362?.round?.['Thorne::Wild Growth']!==g.round)entry.wildGrowth=await confirm(`Wild Growth — ${heroDisplayName(who)}`,'Grant Regenerating','Skip Regenerating')}
 }
 const preview=R.preview(g,h,args);if(preview.error){log(preview.error);return preview}
 const result=await send('PLAY_HEAL_SUMMON',args);
 if(!result?.error&&!result?.cancelled){
  if(result.grandAttack)await resolveGrand();
  if(card.id==='H007-006'&&result.killed)window.q001AfterEnemyDefeat?.();
  if(card.id==='H003-017'&&result.healHero)log('WINGS OF MERCY — '+heroDisplayName(result.healHero)+' recovered '+result.heal+' Health. Current Health: '+result.healHealth+'.');
  await resolvePassives(h);if(result.entryReceipt)await processEntry(result.entryReceipt);
 }
 return result;
}
function install(){
 const mechanics=globalThis.ascMechanicsRules33621;
 if(!globalThis.ascMechanics33621||!mechanics){setTimeout(install,15);return}
 if(globalThis.ascHealingSummons33627)return;
 const actionBefore=mechanics.action;
 mechanics.action=function(game,h,op,args={}){
  if(op==='PLAY_HEAL_SUMMON')return R.playCard(game,h,args,game===g?{log,kill:creditKill}:{});
  if(op==='CARD_ENTRY_COMPLETE')return R.completeEntry(game,h,args);
  if(op==='ROCKET_BOOTS_CONTINUE')return R.continueRocketBoots(game,h,args,game===g?{log}:{});
  if(op==='PERFECT_FINALE_CONTINUE_1061')return R.continuePerfectFinale(game,h,args,game===g?{log}:{});
  if(op==='RESOLVE_HEAL_PASSIVE')return R.resolveChoice(game,h,args,game===g?{log,kill:creditKill}:{});
  if(op==='FIRE_TURRET')return R.fireTurret(game,h,args,game===g?{log,kill:creditKill}:{});
  if(op==='DEFEAT_SPIRIT_WOLF')return R.defeat(game,h,args);
  return actionBefore.apply(this,arguments);
 };
 const busyBefore=window.busy;
 window.busy=function(){const h=controlledHero();return !!R.currentMasterEngineer1061(g)||!!R.perfectFinaleReceipt(g,h)||moveCardChoicePending(h)||
  h==='Rowan'&&!!R.currentEagleEye1061(g)||h==='Thorne'&&!!R.currentAnimalSpeech1061(g)||
  h==='Vaelis'&&!remote()&&!!(R.currentArcaneIntellect1061(g)||R.currentArcaneIntellectMaestro1061(g))||
  h==='Cassian'&&!!R.currentRousingVerse1061(g)||busyBefore.apply(this,arguments)};
 const passBefore=window.passHero32521;
 window.passHero32521=function(){
  if(R.currentMasterEngineer1061(g)){log('Finish the immediate Master Engineer choices first.');return;}
  if(controlledHero()==='Thorne'&&R.currentAnimalSpeech1061(g)){log('Finish Animal Speech before ending Thorne’s turn.');return}
  if(controlledHero()==='Vaelis'&&!remote()&&(R.currentArcaneIntellect1061(g)||R.currentArcaneIntellectMaestro1061(g)||
     window.ascArchmageSpellEcho1061?.offer(g,'Vaelis'))){log('Finish Arcane Intellect and its follow-up choices before ending Vaelis’s turn.');return}
  if(controlledHero()==='Cassian'&&R.currentRousingVerse1061(g)){log('Finish Rousing Verse before ending Cassian’s turn.');return}
  if(R.perfectFinaleReceipt(g,controlledHero())){log('Finish Perfect Finale before ending this Hero’s turn.');return}
  if(moveCardChoicePending(controlledHero())){log('Resolve the current movement card before ending this Hero’s turn.');return}
  if(R.passiveChoices(g,controlledHero())[0]?.type==='repeatingShot1061'){log('Finish the Repeating Shot choice before ending Mira’s turn.');return}
  return passBefore.apply(this,arguments);
 };
 const receiveBefore=window.mpHandleMessage;window.mpHandleMessage=function(message){
  if(message?.room===mpRoom&&message.type==='COMBAT_COMMAND_REJECTED'&&(grandInFlight||finaleInFlight)){
   grandInFlight=null;finaleInFlight=null;setTimeout(()=>{if(remote())mpSend('REQUEST_STATE',{})},0);
  }
  const out=receiveBefore.apply(this,arguments);
  if(finaleInFlight&&message?.room===mpRoom&&['STATE','ADVENTURE_RESUME'].includes(message.type)){
   const receipt=R.perfectFinaleReceipt(g,controlledHero());
   if(message.type==='ADVENTURE_RESUME'||receipt?.id!==finaleInFlight.id||receipt.attacked.includes(finaleInFlight.enemyId)){finaleInFlight=null;markers()}
  }
  return out;
 };
 const playBefore=window.playExtraCard;window.playExtraCard=function(card){
  if(card?.id==='H007-011')return playAnimalSpeech1061(card);
  if(card?.id==='H013-009'&&!R.curseOfFrailtyTyped1061(g))return playBefore.apply(this,arguments);
  if(R.CARDS[card?.id])return play(card);
  return playBefore.apply(this,arguments);
 };
 const renderBefore=window.render;window.render=function(){if(g)R.reconcile(g);const out=renderBefore.apply(this,arguments);markers();const undertow=!remote()&&window.ascEncounterEffects1070?.undertow(g);
  const entries=g?.healingEntries33627;
  const entry=entries?.[controlledHero()]||(undertow?.actor===controlledHero()&&entries?.[undertow.entry?.hero])||
   (!remote()&&Object.values(entries||{}).find(receipt=>receipt.magmaVanishActor1061===controlledHero()));
  if(entry&&!pending&&!pLoc&&!pSearch&&!pEnc)setTimeout(()=>processEntry(entry),0);
  if(!pending&&!pLoc&&!pSearch&&!pEnc&&R.passiveChoices(g,'Mira')[0]?.type==='repeatingShot1061'&&permitted('Mira'))
   setTimeout(()=>resolvePassives('Mira'),0);
  const owner=controlledHero(),choice=R.passiveChoices(g,owner)[0];
  if(['attackMoveCard1061',R.judgmentChoiceType1061].includes(choice?.type)&&!pending&&!entry&&permitted(owner))setTimeout(()=>{
   if(!pending&&!g.healingEntries33627?.[owner]&&R.passiveChoices(g,owner)[0]?.id===choice.id&&permitted(owner))
    void resolvePassives(owner);
  },0);
  return out};
 globalThis.ascHealingSummons33627={playingPerfectFinaleAttack:()=>finaleAttackActive,play,playArcaneIntellect1061,drawSelectedArcaneIntellect1061,defersArcaneIntellectMaestro1061,playEagleEye1061,playAnimalSpeech1061,
  defeat,fireTurret,continueRocketBoots,resolveGrand,processEntry,resolvePassives,render:markers,pending:()=>pending};if(g)render();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(install,160),{once:true});else install();
})();
