// Acting-player choices and visible, saved Spirit Wolf pieces.
(()=>{
'use strict';
const R=globalThis.ascHealingSummonsRules33627;
if(!R)return;
let pending=false,finaleInFlight=null,finaleAttackActive=false;
const entryInFlight=new Set();
const remote=()=>typeof mpMode!=='undefined'&&mpMode==='remote'&&typeof mpRoom!=='undefined'&&!!mpRoom;
const moveCardChoicePending=h=>R.passiveChoices(g,h).some(choice=>choice.type==='moveCardBenefit'||R.isLyraStrikeMove1061(choice));
const creditKill=(...args)=>(window.recordKill32521||window.creditKill3259)?.(...args);
function permitted(h){
 if(!g||h!==controlledHero()||!R.alive(g,h)||g.phase!=='Hero Phase'||g.campaign?.downtime||pLoc||pSearch||pEnc||!mpCanControl(h))return false;
 if(!remote())return true;
 const t=globalThis.ascRoomTurn33618?.state?.();return mpConnected()&&mpJoinReady&&t?.turnHero===h&&!t.resolving&&!t.passed?.[h];
}
function choose(options,label,format,always=false){
 if(!options.length)return null;if(options.length===1&&!always)return options[0];
 const answer=prompt(label+'\n'+options.map((x,i)=>`${i+1}. ${format(x)}`).join('\n'));
 if(answer===null||!/^\d+$/.test(answer.trim()))return null;
 return options[Number(answer)-1]??null;
}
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
 const restorationControls=restoration&&(restorationOffer||h==='Elara');
 const hasActions=wolf||turret||choice||rocket||grand||crown||finale||restorationControls;
 let panel=document.getElementById('healingSummonActions33627');
 if(!panel&&hasActions){const attack=document.getElementById('attack');if(attack){panel=document.createElement('div');panel.id='healingSummonActions33627';panel.className='mechanicsActions';panel.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin-top:8px';attack.parentElement.appendChild(panel)}}
 let finaleControls=finale&&panel?.querySelector('#perfectFinaleControls1061');
 if(panel){
  for(const child of Array.from(panel.children))if(child!==finaleControls)child.remove();
  panel.hidden=!hasActions;panel.style.display=hasActions?'flex':'none';
 }
 if(panel&&restorationControls){
  if(h==='Elara')for(const id of ['pass32521','end','attack']){
   const control=document.getElementById(id);if(control)control.disabled=true;
  }
  const name=R.CARDS[restoration.cardId].name,recipient=restoration.recipients[restoration.selections.length];
  const state=document.createElement('span');state.setAttribute('role','status');
  state.textContent=restorationOffer?`${name}: choose your Hero’s benefit.`:`${name}: waiting for ${heroDisplayName(recipient)}.`;
  panel.appendChild(state);
  const button=(id,label,handler)=>{
   const control=document.createElement('button');control.type='button';control.id=id;control.textContent=label;
   control.disabled=pending||!mpConnected()||!mpJoinReady;control.onclick=handler;panel.appendChild(control);
  };
  if(restorationOffer)button('restorationAnswer1061','Choose '+name,()=>answerRestoration1061(h,restorationOffer));
  button('restorationCancel1061','Cancel '+name,()=>cancelRestoration1061(h,restoration.id));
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
  const moves=finale.footwork?R.perfectFinaleFootworkMoves(g,h):finale.steps<2?R.perfectFinaleMoves(g,h):[];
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
 const enemy=choose((g.tiles[p.locationKey]?.enemies||[]).filter(e=>e.hp>0),'Turret: choose an Enemy in its Location',e=>e.name,true);if(!enemy)return {cancelled:true};
 pending=true;try{const out=await globalThis.ascMechanics33621.command('FIRE_TURRET',{pieceId,enemyId:String(enemy.roomEnemyId3301||enemy.uid||enemy.id||'')},h);if(!out?.error&&out.killed)window.q001AfterEnemyDefeat?.();return out}finally{pending=false;render()}
}
async function defeat(pieceId,h=controlledHero()){
 if(pending||!permitted(h))return {error:'Remove your Spirit Wolf during your own turn without a pending prompt.'};
 pending=true;
 try{return await globalThis.ascMechanics33621.command('DEFEAT_SPIRIT_WOLF',{pieceId},h)}finally{pending=false;render()}
}
async function processEntry(receipt){
 const undertow=!remote()&&window.ascEncounterEffects1070?.undertow(g);
 const forcedEntry=undertow?.actor===controlledHero()&&undertow.entry?.hero===receipt?.actor&&undertow.entry?.tileKey===receipt?.tileKey;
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
async function resolvePassives(h){
 for(let count=0;count<100;count++){
  const q=R.passiveChoices(g,h)[0];if(!q)return true;const args={choiceId:q.id};
  if(q.type==='moveCardBenefit'){
   if(g.healingEntries33627?.[h]||!permitted(h))return false;
   const benefit=R.CARDS[q.card.id].benefit;
   args.mode=choose([benefit,'draw'],`${q.label} — choose one`,mode=>mode==='armor'?'+1 Armor until the start of your next turn':mode==='stealth'?'Gain Stealth':'Draw 1 card',true);
   if(!args.mode)return false;
  }else if(R.isLyraStrikeMove1061(q)){
   if(g.healingEntries33627?.[h]||!permitted(h))return false;
   const moves=R.lyraStrikeMoves1061(g);
   const move=choose(moves,`${q.label}: choose a connected revealed Location (Cancel stays)`,
    row=>row.t.name+(row.cost?` · ${row.cost} extra Action${row.cost===1?'':'s'}`:''),true);
   args.tileKey=move?.key??null;
   if(move){args.entryChoices=cardMoveEntryChoices(h,move.key);if(!args.entryChoices)return false}
  }else if(q.type==='drawDiscard'||q.type==='draw')args.accept=confirm(`${q.label}: ${heroDisplayName(q.hero)} may draw 1 card${q.type==='drawDiscard'?', then discard 1 card':''}. Use this ability?`);
  else if(q.type==='cleanseHero'){const list=R.harmful(g,q.hero);if(!list.length)args.accept=false;else{args.condition=choose(list,`${q.label}: choose a harmful Condition on ${heroDisplayName(q.hero)} (Cancel declines)`,x=>x,true);if(!args.condition)args.accept=false}}
  else if(q.type==='discard'){
   const hand=q.hero==='Aldric'?g.heroHand:q.hero==='Lyra'?g.lyraHand:q.hero==='Seraphine'?g.seraphineHand:R.body(g,q.hero).hand;
   const card=choose(hand||[],`${q.label}: choose a card in ${heroDisplayName(q.hero)}’s hand to discard`,c=>c.name||c.id,true);if(!card)return false;args.discardUid=String(card.uid||card.id||'');
  }else{
   const targets=g.partyHeroes.filter(w=>R.alive(g,w)&&`${R.position(g,w).x},${R.position(g,w).y}`===q.tileKey&&(!['guardedHero','livingArrowBloom'].includes(q.type)||w!==q.owner));
   args.targetHero=choose(targets,`${q.label}: choose the Hero to benefit`,heroDisplayName,true);if(!args.targetHero){if(q.type==='livingArrowBloom')return false;args.accept=false}else if(q.type==='totemAid'){args.mode=choose(['heal','draw'],`${q.label}: choose the benefit`,x=>x==='heal'?'Recover 1 Health':'Draw 1 card',true);if(!args.mode)args.accept=false}
  }
  const out=await globalThis.ascMechanics33621.command('RESOLVE_HEAL_PASSIVE',args,h);if(out?.error)return false;
  if(R.isLyraStrikeMove1061(q)&&out?.moved?.includes(h)&&!remote()){
   const {fromKey,toKey}=out.enemyEntries1074[0];
   const [x,y]=fromKey.split(',').map(Number),[tx,ty]=toKey.split(',').map(Number);
   window.ascPartyResourceEntry1058?.(h,{x,y},{x:tx,y:ty});
  }
 }
 return false;
}
function conditionChoice(h,label){const list=R.removable(g,h);if(!list.length)return undefined;return choose(list,label,x=>x,true)}
function chooseOptions(h,label,options,max){
 const first=choose(options,label,x=>x==='heal'?'Recover Health':x==='cleanse'?'Remove one Condition':'Gain Inspired',true);if(!first)return null;
 const out=[first];if(max>1){const rest=options.filter(x=>x!==first),raw=prompt(label+': choose a second different option (0 = Done)\n'+rest.map((x,i)=>`${i+1}. ${x}`).join('\n')+'\n0. Done');if(raw===null)return null;if(raw!=='0'){const selected=rest[Number(raw)-1];if(!selected)return null;out.push(selected)}}
 const condition=out.includes('cleanse')?conditionChoice(h,label+': choose Condition'):undefined;if(condition===null)return null;return {hero:h,options:out,condition};
}
async function answerRestoration1061(h,offer){
 if(pending||!offer)return;
 const name=R.CARDS[offer.cardId].name;
 const choice=chooseOptions(h,`${name} — ${heroDisplayName(h)}`,offer.options,offer.maximum);
 if(!choice)return;
 pending=true;
 try{
  const out=await globalThis.ascMechanics33621.command('ANSWER_RESTORATION_1061',{
   draftId:offer.id,options:choice.options,condition:choice.condition,
  },h);
  if(!out?.error&&out?.cost&&h==='Elara')await resolvePassives(h);
 }finally{pending=false;render()}
}
async function cancelRestoration1061(h,draftId){
 if(pending)return;
 pending=true;
 try{await globalThis.ascMechanics33621.command('CANCEL_RESTORATION_1061',{draftId},h)}
 finally{pending=false;render()}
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
 if(remote()&&!window.ascCombat33621?.flush)return {error:'Reconnect before resolving Grand Invention.'};
 const gear=globalThis.ascEnemyHeroAttack1074;
 const ballista=receipt.attack1069&&gear?.arcaneBallistaMiraCard(receipt.card.id)&&gear.arcaneBallistaCopy(g,h);
 if(ballista&&gear.arcaneBallistaExhausted(g,h))return {error:gear.arcaneBallistaError};
 const t=g.tiles?.[receipt.tileKey];if(!t)return {error:'Grand Invention Location unavailable.'};
 grandInFlight=receipt.id;const prior=window.ascApplyingRoom33621;window.ascApplyingRoom33621=true;
 try{
  if(receipt.attack1069){
   const plans=receipt.targets.map(ref=>R.miraAttackPlan(g,h,receipt,ref)).filter(Boolean);
   const second=receipt.secondary?R.miraTarget(g,receipt.secondary):null;
   for(const plan of plans){const {q,bonus,ignore,onHit}=plan;if(q.en.hp<=0)continue;const before=Number(q.en.hp);const safeCard={...receipt.card,rules:'Make an Attack.'};window.runtimeHeroAttackEnemy(h,safeCard,q,bonus,ignore);
    if(q.en.hp>0&&before>q.en.hp&&onHit)addCond(q.en,onHit);
   }
   if(ballista&&!gear.arcaneBallistaExhausted(g,h)){grandInFlight=null;return {error:'The paid Arcane Ballista Attack has not resolved.'}}
   if(second?.en.hp>0)miraDirectDamage(h,second,2,'Arc Cannon',receipt,ballista);
  }else{
   const [x,y]=receipt.tileKey.split(',').map(Number),targets=(t.enemies||[]).filter(e=>Number(e.hp)>0);
   for(const en of targets){if(en.hp>0)window.runtimeHeroAttackEnemy(h,receipt.card,{en,t,x,y,d:0},2,0);if(en.hp>0&&!globalThis.ascStatusRules33627.has(en,'Burning'))addCond(en,'Burning')}
  }
  if(remote())g.pendingWeaponAttack33621={...g.pendingWeaponAttack33621,grandInventionId:receipt.id};
  else R.completeGrand(g,h,receipt.id);
 }finally{window.ascApplyingRoom33621=prior}
 if(remote()){if(!window.ascCombat33621.flush('grand-invention-1068')){grandInFlight=null;return {error:'Combat submission unavailable. Reconnect to resolve the saved Attack.'}}}else grandInFlight=null;
 render();mpScheduleState();return {resolved:true};
}
async function continueRocketBoots(){
 const h=controlledHero(),move=R.body(g,h)?.rocketBootsMove1068;if(!move||pending||!permitted(h)||g.healingEntries33627?.[h]||R.passiveChoices(g,h).length)return {error:'Resolve the first Location before continuing Rocket Boots.'};
 const options=R.moveError(g,h)?[]:R.neighbors(g,h),choice=choose([{key:null,t:{name:'Stop moving'}},...options],'Rocket Boots: choose your second connected Location, or Stop',q=>q.t.name,true);if(!choice)return {cancelled:true};
 const args={moveId:move.id,tileKey:choice.key,entryChoices:{[h]:{}}};
 if(choice.key){const t=g.tiles[choice.key],entry=args.entryChoices[h];if(t.id==='L043'){entry.fog=choose(['Hidden','Armor'],'Foggy Meadow: choose Hidden Movement benefit',x=>x==='Hidden'?'Gain Hidden':'Gain +1 Armor',true);if(!entry.fog)return {cancelled:true}}if(R.alive(g,'Thorne')&&`${R.position(g,'Thorne').x},${R.position(g,'Thorne').y}`===choice.key&&g.heroAbilityRuntime3362?.round?.['Thorne::Wild Growth']!==g.round)entry.wildGrowth=confirm('Wild Growth: give Mira Regenerating?')}
 pending=true;try{const result=await globalThis.ascMechanics33621.command('ROCKET_BOOTS_CONTINUE',args,h);if(!result?.error){await resolvePassives(h);if(result.entryReceipt)await processEntry(result.entryReceipt)}return result}finally{pending=false;render()}
}
function cardMoveEntryChoices(h,tileKey){
 const entry={},t=g.tiles[tileKey];
 if(t.id==='L043'&&t.hiddenMovementByHero33627?.[h]!==g.round){
  entry.fog=choose(['Hidden','Armor'],'Foggy Meadow: choose Hidden Movement benefit',x=>x==='Hidden'?'Gain Hidden':'Gain +1 Armor',true);
  if(!entry.fog)return null;
 }
 if(R.alive(g,'Thorne')&&`${R.position(g,'Thorne').x},${R.position(g,'Thorne').y}`===tileKey&&g.heroAbilityRuntime3362?.round?.['Thorne::Wild Growth']!==g.round)
  entry.wildGrowth=confirm(`Wild Growth: give ${heroDisplayName(h)} Regenerating?`);
 return {[h]:entry};
}
async function settleCardMove(op,args,h){
 pending=true;
 try{
  const result=await globalThis.ascMechanics33621.command(op,args,h);
  if(!result?.error&&result.moved?.includes(h)){
   if(!remote()){
    const {fromKey,toKey}=result.enemyEntries1074[0];
    const [x,y]=fromKey.split(',').map(Number),[tx,ty]=toKey.split(',').map(Number);
    window.ascPartyResourceEntry1058?.(h,{x,y},{x:tx,y:ty});
   }
   await resolvePassives(h);
   if(result.entryReceipt){
    await processEntry(result.entryReceipt);
    if(R.passiveChoices(g,h)[0]?.type==='moveCardBenefit')await resolvePassives(h);
   }
  }
  return result;
 }finally{pending=false;render()}
}
function finaleEarthbreakerPending(hero){return !!globalThis.ascMaulOfTheMountain1061?.pending(g,hero).length}
async function continuePerfectFinale(tileKey,footworkId){
 const h=controlledHero(),receipt=R.perfectFinaleReceipt(g,h);
 if(!receipt||pending||finaleInFlight||!permitted(h)||finaleEarthbreakerPending(h))return {error:'Perfect Finale cannot continue now.'};
 const entryChoices=tileKey===null?{}:g.tiles[tileKey]&&cardMoveEntryChoices(h,tileKey);
 if(!entryChoices)return {cancelled:true};
 const args={finaleId:receipt.id,tileKey,entryChoices};
 if(footworkId)args.footworkId=footworkId;
 return settleCardMove('PERFECT_FINALE_CONTINUE_1061',args,h);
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
 const args={cardId:card.id,cardUid:card.uid||null};
 if(card.id==='H001-012'){
  const first=choose(R.rallyTargets(g),'Rally: choose a Hero in Aldric’s Location (Cancel keeps the card)',heroDisplayName,true);
  if(!first)return {cancelled:true};
  const remaining=R.rallyTargets(g).filter(target=>target!==first);
  const second=choose(remaining,'Rally: choose a second Hero (Cancel finishes selection)',heroDisplayName,true);
  pending=true;
  try{
   const result=await globalThis.ascMechanics33621.command('PLAY_HEAL_SUMMON',{...args,targets:second?[first,second]:[first]},h);
   if(!result?.error)await resolvePassives(h);
   return result;
  }finally{pending=false;render()}
 }
 const moveCard=R.CARDS[card.id];
 if(R.isMoveCard(card.id)){
  const destinations=R.moveCardDestinations(g,h,card.id);
  if(!destinations.length){const error=`${moveCard.name} needs a legal connected revealed Location and enough Actions to Move.`;log(error);return {error}}
  const chosen=choose(destinations,`${moveCard.name}: choose a connected revealed Location (Cancel keeps the card)`,
   move=>move.t.name+(move.cost?` · ${move.cost} extra Action${move.cost===1?'':'s'}`:''),true);
  if(!chosen)return {cancelled:true};
  if(moveCard.servant){
   const servants=R.graveMarchServants(g);
   if(servants.length){
    const follower=choose([{id:null},...servants],'Grave March: choose a Bone Servant to move (Cancel keeps the card)',
     piece=>piece.id?`Bone Servant · ${piece.hp} / ${piece.maxHp} Health`:'Leave every Bone Servant here',true);
    if(!follower)return {cancelled:true};
    args.pieceId=follower.id;
   }
  }
  args.tileKey=chosen.key;args.entryChoices=cardMoveEntryChoices(h,chosen.key);
  if(!args.entryChoices)return {cancelled:true};
  return settleCardMove('PLAY_HEAL_SUMMON',args,h);
 }
 if(card.id==='H001-018'){
  const discard=g.heroDiscard||[],conditions=R.veteransResolveConditions(g);
  const modes=[...(discard.length?[{id:'recover',label:'Recover a discarded Hero Deck card'}]:[]),
   ...(conditions.length?[{id:'remove',label:'Remove a Condition affecting Aldric'}]:[])];
  if(!modes.length){log('Veteran’s Resolve: no discarded card or removable Condition is available.');return {cancelled:true}}
  const mode=choose(modes,'Veteran’s Resolve — choose one (Cancel keeps the card)',option=>option.label,true);
  if(!mode)return {cancelled:true};
  if(mode.id==='recover'){
   const recovered=choose(discard,'Veteran’s Resolve — choose a discarded card (Cancel keeps the card)',held=>held.name,true);
   if(!recovered)return {cancelled:true};
   args.recoverUid=recovered.uid;
  }else{
   args.condition=choose(conditions,'Veteran’s Resolve — choose a Condition (Cancel keeps the card)',condition=>condition,true);
   if(!args.condition)return {cancelled:true};
  }
  const preview=R.preview(g,h,args);
  if(preview.error){log(preview.error);return preview}
  pending=true;
  try{return await globalThis.ascMechanics33621.command('PLAY_HEAL_SUMMON',args,h)}
  finally{pending=false;render()}
 }
 if(card.id==='H005-007'){
  const targets=R.rowanMarkTargets(g);
  if(!targets.length){const error='Predator’s Mark needs a visible Enemy within three connections.';log(error);return {error}}
  const target=choose(targets,'Predator’s Mark: choose an Enemy',row=>row.en.name+' — '+row.t.name,true);
  if(!target)return {cancelled:true};
  pending=true;
  try{return await globalThis.ascMechanics33621.command('PLAY_HEAL_SUMMON',{...args,enemyId:target.uid},h)}
  finally{pending=false;render()}
 }
 if(card.id==='H002-013'){
  const targets=R.createOpeningTargets(g);
  if(!targets.length){const error='Create Opening needs a visible enemy in Lyra’s Location.';log(error);return {error}}
  const target=choose(targets,'Create Opening: choose an Enemy',row=>row.en.name);
  if(!target)return {cancelled:true};
  pending=true;
  try{return await globalThis.ascMechanics33621.command('PLAY_HEAL_SUMMON',{...args,enemyId:target.uid},h)}
  finally{pending=false;render()}
 }
 if(card.id==='H009-020'){
  pending=true;
  try{return await globalThis.ascMechanics33621.command('PLAY_HEAL_SUMMON',args,h)}
  finally{pending=false;render()}
 }
 if(card.id==='H015-020'){
  if(R.perfectFinaleUsed(g)){log('Perfect Finale has already been used this Quest.');return {error:'Perfect Finale has already been used this Quest.'}}
  const cost=Math.max(0,3-Math.max(0,Number(R.body(g,h)?.nextCardDiscount)||0));
  const destinations=R.perfectFinaleMoves(g,h,cost);
  if(!destinations.length){log('Perfect Finale needs a legal connected revealed Location and enough Actions to enter it.');return {error:'No eligible Perfect Finale Move.'}}
  const first=choose(destinations,'Perfect Finale: choose the first connected revealed Location (Cancel keeps the card)',entry=>entry.t.name+(entry.cost?' · '+entry.cost+' extra Action'+(entry.cost===1?'':'s'):''),true);
  if(!first)return {cancelled:true};
  args.tileKey=first.key;args.entryChoices=cardMoveEntryChoices(h,first.key);
  if(!args.entryChoices)return {cancelled:true};
  return settleCardMove('PLAY_HEAL_SUMMON',args,h);
 }
 const options=R.choices(g,h,card.id);
 if(R.MIRA_ATTACKS[card.id]){
 const spec=R.MIRA_ATTACKS[card.id],targets=R.miraTargets(g,h,card.id);
 if(!targets.length)return {error:'No eligible Enemy within range.'};
 if(!spec.area){args.target=choose(targets,card.name+': choose an Enemy',q=>q.name+' — '+g.tiles[q.tileKey].name,true);if(!args.target)return {cancelled:true}}
 if(card.id==='H010-007'){const others=targets.filter(q=>q.tileKey===args.target.tileKey&&q.index!==args.target.index);if(others.length){args.secondary=choose(others,'Arc Cannon: choose the second Enemy to suffer 2 direct damage',q=>q.name,true);if(!args.secondary)return {cancelled:true}}}
 if(card.id==='H010-002'){const others=(R.body(g,h).hand||[]).filter(c=>c.uid!==card.uid);if(others.length&&confirm('Repeating Shot: discard one other card after the Attack to draw one?')){const chosen=choose(others,'Repeating Shot: choose card to discard',c=>c.name,true);if(!chosen)return {cancelled:true};args.discardUid=String(chosen.uid)}}
 }else if(card.id==='H010-015'){
 const destination=choose(options.locations,'Grapple Launcher: choose connected revealed Location',q=>q.t.name,true);if(!destination)return {cancelled:true};args.tileKey=destination.key;
 }else if(card.id==='H010-016'){
 const moves=R.moveError(g,h)?[]:options.locations;
 const destination=choose([{key:null,t:{name:'Stay in this Location'}},...moves],'Rocket Boots: choose your first connected Location, or Stay (Cancel keeps the card)',q=>q.t.name,true);if(!destination)return {cancelled:true};args.tileKey=destination.key;args.continueMove=destination.key!==null&&confirm('Rocket Boots: choose a second Move after resolving this Location?');
 }else if(['H010-009','H010-019','H010-020','H016-017'].includes(card.id)){
  // These cards have no picked target. The shared rules determine their effects.
 }else if(card.id==='H010-011'){
  const constructs=R.constructs(g).filter(p=>p.hp>0&&(p.locationKey||p.k)===`${R.position(g,h).x},${R.position(g,h).y}`);
  const targets=[...options.heroes.map(hero=>({hero})),...constructs.map(piece=>({piece}))];
  const target=choose(targets,'Emergency Repair: choose a Hero or Construct',q=>q.hero?heroDisplayName(q.hero):q.piece.name+' ('+q.piece.hp+'/'+q.piece.maxHp+' Health)',true);if(!target)return {cancelled:true};
  if(target.hero)args.targetHero=target.hero;else args.pieceId=target.piece.id;
 }else if(card.id==='H007-012'){
  args.targetHero=choose(options.heroes,card.name+': choose one Hero',heroDisplayName,true);if(!args.targetHero)return {cancelled:true};
  const eligible=R.removable(g,args.targetHero).filter(n=>['Bleeding','Burning'].includes(n));
  if(eligible.length){args.condition=choose(eligible,card.name+': choose exactly one Condition to remove',x=>x);if(!args.condition)return {cancelled:true}}
 }else if(card.id==='H016-011'){
  args.targetHero=choose(options.heroes,'Ancestor’s Blessing: choose one Hero in Asha’s Location',heroDisplayName,true);
  if(!args.targetHero)return {cancelled:true};
 }else if(card.id==='H016-012'){
  const targets=R.cleansingSmokeTargets(g,h);
  if(!targets.length){const error='Cleansing Smoke needs a Hero here with a removable harmful Status Effect.';log(error);return {error}}
  args.targetHero=choose(targets,'Cleansing Smoke: choose a Hero in Asha’s Location',heroDisplayName);
  if(!args.targetHero)return {cancelled:true};
  const eligible=R.cleansingSmokeConditions(g,args.targetHero);
  args.condition=choose(eligible,`Cleansing Smoke: choose a harmful Status Effect to remove from ${heroDisplayName(args.targetHero)}`,status=>status);
  if(!args.condition)return {cancelled:true};
 }else if(['H003-013','H003-014'].includes(card.id)){
  const holy=R.consecrated(g,`${R.position(g,h).x},${R.position(g,h).y}`),prayer=card.id==='H003-013';args.selections=[];
  let selected=[];
  if(prayer){const pool=[...options.heroes];for(let i=0;i<2&&pool.length;i++){const answer=prompt(`${card.name}: choose Hero ${i+1} of up to 2 (0 = Done)\n`+pool.map((who,j)=>`${j+1}. ${heroDisplayName(who)}`).join('\n')+'\n0. Done');if(answer===null)return {cancelled:true};if(answer==='0')break;const who=pool[Number(answer)-1];if(!who)return {cancelled:true};selected.push(who);pool.splice(pool.indexOf(who),1)}}else selected=[...options.heroes];
  if(!selected.length)return {cancelled:true};
  if(remote()){
   const begin={cardId:card.id,cardUid:card.uid,...(prayer?{recipients:selected}:{})};
   if(R.body(g,h).supportInnateRound!==g.round){
    begin.graceHero=choose(options.heroes,'Divine Grace: choose the Hero here to recover 1 Health',heroDisplayName,true);
    if(!begin.graceHero)return {cancelled:true};
   }
   pending=true;
   try{return await globalThis.ascMechanics33621.command('BEGIN_RESTORATION_1061',begin,h)}
   finally{pending=false;render()}
  }
  let prayerBothUsed=false;
  for(const who of selected){const both=holy&&(!prayer||!prayerBothUsed)&&(!prayer||confirm(`${card.name}: let ${heroDisplayName(who)} both recover 1 Health and remove one Condition?`));
   let selection;if(prayer&&both){const condition=conditionChoice(who,card.name+': choose Condition');if(condition===null)return {cancelled:true};selection={hero:who,options:['heal','cleanse'],condition};prayerBothUsed=true}else selection=chooseOptions(who,`${card.name} — ${heroDisplayName(who)}`,prayer?['heal','cleanse']:['heal','cleanse','inspired'],both?2:1);
   if(!selection)return {cancelled:true};args.selections.push(selection);
  }
  if(R.body(g,h).supportInnateRound!==g.round){args.graceHero=choose(options.heroes,'Divine Grace: choose the Hero here to recover 1 Health',heroDisplayName,true);if(!args.graceHero)return {cancelled:true}}
 }else if(['H003-015','H003-017'].includes(card.id)){
  const destination=choose(options.locations,card.name+': choose connected Location (Cancel keeps the card)',q=>q.t.name||q.key,true);if(!destination)return {cancelled:true};args.tileKey=destination.key;
  args.mode=choose(['heal','cleanse'],card.name+': choose the effect after moving',x=>x==='heal'?'Recover Health':'Remove Condition',true);if(!args.mode)return {cancelled:true};
  if(card.id==='H003-015'&&args.mode==='cleanse'){args.condition=conditionChoice(h,card.name+': choose your Condition');if(args.condition===null)return {cancelled:true}}
  if(card.id==='H003-017'){
   const allies=g.partyHeroes.filter(w=>w!==h&&R.alive(g,w)&&`${R.position(g,w).x},${R.position(g,w).y}`===destination.key);
   if(args.mode==='heal'){if(!allies.length){const error='Wings of Mercy: no living allied Hero occupies the selected destination. Choose a different Location or the cleanse effect.';log(error);return {error}}args.healHero=choose(allies,card.name+': choose allied Hero in the destination to recover 2 Health',who=>heroDisplayName(who)+' ('+R.body(g,who).hp+'/'+globalThis.ascStatusRules33627.maxHp(g,who)+' Health)',true);if(!args.healHero)return {cancelled:true}}
   else{args.cleanse={};for(const who of allies){const condition=conditionChoice(who,card.name+': choose Condition on '+heroDisplayName(who));if(condition===null)return {cancelled:true};if(condition)args.cleanse[who]=condition}}
  }
 }else if(card.id==='H003-016'){
  if(!options.allies.length||!options.locations.length){const error='Shepherd the Faithful needs an allied Hero here and a connected revealed Location.';log(error);return {error}}
  args.allyHero=choose(options.allies,'Shepherd the Faithful: choose the allied Hero to move with Elara',heroDisplayName);
  if(!args.allyHero)return {cancelled:true};
  const destination=choose(options.locations,'Shepherd the Faithful: choose the same connected Location for both Heroes',q=>q.t.name||q.key,true);
  if(!destination)return {cancelled:true};args.tileKey=destination.key;
  args.healHero=choose([h,args.allyHero],'Shepherd the Faithful: after moving, choose who recovers 1 Health',who=>`${heroDisplayName(who)} (${R.body(g,who).hp} Health)`,true);
  if(!args.healHero)return {cancelled:true};
 }else{
  if(!options.enemies.length){const error='Spirit Wolf needs an Enemy in Thorne’s Location for its immediate damage.';log(error);return {error}}
  const target=choose(options.enemies,'Spirit Wolf: choose the Enemy here that suffers 2 damage',q=>`${q.en.name} (${q.en.hp} Health)`);
  if(!target)return {cancelled:true};args.enemyIndex=target.index;args.enemyId=String(target.en.roomEnemyId3301||target.en.uid||target.en.id||'');
 }
 if(args.tileKey){args.entryChoices={};const moved=card.id==='H003-016'?[h,args.allyHero]:[h],t=g.tiles[args.tileKey],thorneAt=R.alive(g,'Thorne')&&(moved.includes('Thorne')||`${R.position(g,'Thorne').x},${R.position(g,'Thorne').y}`===args.tileKey);
  for(const who of moved){const entry=args.entryChoices[who]={};if(t.id==='L043'){entry.fog=choose(['Hidden','Armor'],`Foggy Meadow: choose ${heroDisplayName(who)}’s Hidden Movement benefit`,x=>x==='Hidden'?'Gain Hidden':'Gain +1 Armor',true);if(!entry.fog)return {cancelled:true}}if(thorneAt&&g.heroAbilityRuntime3362?.round?.['Thorne::Wild Growth']!==g.round)entry.wildGrowth=confirm(`Wild Growth: give ${heroDisplayName(who)} Regenerating?`)}
 }
 const preview=R.preview(g,h,args);if(preview.error){log(preview.error);return preview}
 pending=true;
 try{
  const result=await globalThis.ascMechanics33621.command('PLAY_HEAL_SUMMON',args,h);
  if(!result?.error&&result.grandAttack)resolveGrand();
  if(!result?.error&&card.id==='H007-006'&&result.killed)window.q001AfterEnemyDefeat?.();
  if(!result?.error){if(card.id==='H003-017'&&result.healHero)log('WINGS OF MERCY — '+heroDisplayName(result.healHero)+' recovered '+result.heal+' Health. Current Health: '+result.healHealth+'.');await resolvePassives(h);if(result.entryReceipt)await processEntry(result.entryReceipt)}
  return result;
 }finally{pending=false;render()}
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
  if(op==='RESOLVE_HEAL_PASSIVE')return R.resolveChoice(game,h,args,game===g?{log}:{});
  if(op==='FIRE_TURRET')return R.fireTurret(game,h,args,game===g?{log,kill:creditKill}:{});
  if(op==='DEFEAT_SPIRIT_WOLF')return R.defeat(game,h,args);
  return actionBefore.apply(this,arguments);
 };
 const busyBefore=window.busy;
 window.busy=function(){const h=controlledHero();return !!R.perfectFinaleReceipt(g,h)||moveCardChoicePending(h)||busyBefore.apply(this,arguments)};
 const passBefore=window.passHero32521;
 window.passHero32521=function(){
  if(R.perfectFinaleReceipt(g,controlledHero())){log('Finish Perfect Finale before ending this Hero’s turn.');return}
  if(moveCardChoicePending(controlledHero())){log('Resolve the current movement card before ending this Hero’s turn.');return}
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
 const playBefore=window.playExtraCard;window.playExtraCard=function(card){if(R.CARDS[card?.id])return play(card);return playBefore.apply(this,arguments)};
 const renderBefore=window.render;window.render=function(){if(g)R.reconcile(g);const out=renderBefore.apply(this,arguments);markers();const undertow=!remote()&&window.ascEncounterEffects1070?.undertow(g);
  const entry=g?.healingEntries33627?.[controlledHero()]||
   (undertow?.actor===controlledHero()&&g?.healingEntries33627?.[undertow.entry?.hero]);if(entry&&!pending&&!pLoc&&!pSearch&&!pEnc)setTimeout(()=>processEntry(entry),0);return out};
 globalThis.ascHealingSummons33627={playingPerfectFinaleAttack:()=>finaleAttackActive,play,defeat,fireTurret,continueRocketBoots,resolveGrand,processEntry,resolvePassives,render:markers,pending:()=>pending};if(g)render();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(install,160),{once:true});else install();
})();
