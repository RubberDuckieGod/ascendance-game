/* Ascendance v10.59 named First Visit choices. Shared reducer; room validates multiplayer. */
(()=>{
'use strict';
const hunt=()=>globalThis.ascQ004OwlbearHunt1061;
const R=globalThis.ascFirstVisit1061;if(!R||globalThis.ascFirstVisitRuntime1061)return;
const game=()=>typeof g==='undefined'?null:g,hero=()=>typeof controlledHero==='function'?controlledHero():'';
const online=()=>typeof mpMode!=='undefined'&&mpMode==='remote'&&typeof mpRoom!=='undefined'&&!!mpRoom;
const connected=()=>!online()||typeof mpConnected==='function'&&mpConnected()&&typeof mpJoinReady!=='undefined'&&mpJoinReady;
const copy=v=>v==null?v:JSON.parse(JSON.stringify(v));
const waiting=new Map();let busy=false,scheduled=false,installed=false,dialog=null,lastSignature='',currentOffer=null;
let postponedCourtOffer=null,forcedForestEntry=null;
const forestEntryFor=gg=>forcedForestEntry?.game===gg?forcedForestEntry:null;
const encounterChoicePending=gg=>globalThis.ascEncounterEffects1070?.pendingWolfRiderSweep?.(gg)||
 globalThis.ascScoutPatrol1061?.watchtowerPending?.(gg);
function pending(){
 const gg=game(),h=forestEntryFor(gg)?.hero||hero(),entry=globalThis.ascEncounterEffects1070?.undertow(gg)?.entry;
 // A paused Undertow is waiting for this very First Visit. Other pending effects still take priority.
 const pendingHeroEffect=gg&&globalThis.ascHealingSummonsRules33627?.hasPending(gg,h,{includeUndertow:entry?.hero!==h});
 return !!((typeof pLoc!=='undefined'&&pLoc)||(typeof pEnc!=='undefined'&&pEnc)||(typeof pSearch!=='undefined'&&pSearch)||
  forestEntryFor(gg)?.resolvingOpening||encounterChoicePending(gg)||globalThis.ascPartyResourceExtras1058?.pending?.(gg)||pendingHeroEffect||
  (gg?.autoRoundResolving3259&&!forestEntryFor(gg))||
  globalThis.ascRoomPhaseWorker33625?.executing?.());
}
function currentTurn(){return online()?globalThis.ascRoomTurn33618?.state?.()?.turnHero||null:hero()}
function options(){
 const gg=game(),entry=forestEntryFor(gg),actor=entry?.hero||hero();
 if(!gg||!actor||!entry&&gg.phase!=='Hero Phase'&&!gg.campaign?.downtime)return [];
 const available=R.offers(gg,actor,{turnHero:currentTurn(),requireActive:online()});
 return entry?available.filter(offer=>offer.id==='L001'&&offer.key===entry.tileKey):available;
}
function msg(x){if(typeof log==='function')log(String(x))}
const encounterTokens=gg=>[...new Set(Object.values(gg.tiles||{}).flatMap(tile=>(tile.enemies||[]).filter(enemy=>enemy.hp>0&&enemy.encounterToken).map(enemy=>enemy.encounterToken)))];
function cacheEntries(gg,create=false){
 const scope=R.scope(gg);
 if(gg.firstVisitCacheSolo1061?.scope===scope)return gg.firstVisitCacheSolo1061.entries;
 if(create)return (gg.firstVisitCacheSolo1061={scope,entries:{}}).entries;
 return {};
}
function trackCacheDraw(gg){
 const p=typeof pEnc==='undefined'?null:pEnc;
 if(!p?.card||p.roomAuthority3305||p.roomWaiting3305||!p.origin)return;
 const {x,y,firstVisitCacheFollowUp1061}=p.origin;
 const tileKey=p.firstVisitTileKey||x+','+y,tile=gg.tiles?.[tileKey];
 const rewardName=R.afterEncounterRewardName(tile);
 if(!R.cacheName(tile)&&!rewardName)return;
 let row=cacheEntries(gg)[tile.id];
 if(p.source==='First Visit'&&!row){
  const recipient=p.origin.hero||p.hero||p.roomHero3300||hero();
  if(!recipient)return;
  row=cacheEntries(gg,true)[tile.id]={tileKey,hero:recipient,stage:'draw',priorTokens:encounterTokens(gg)};
  if(rewardName){
   row.locationId=tile.id;
   row.encounterSerial=`${R.scope(gg)}:${tileKey}:${p.card.id}`;
  }
 }
 if(row?.tileKey!==tileKey||row.stage!=='draw'||(p.source!=='First Visit'&&firstVisitCacheFollowUp1061!==tileKey))return;
 // The committed discard carries this marker through all Encounter resolvers and save files.
 if(p.card.firstVisitCacheDraw1061!==tileKey)p.card={...p.card,firstVisitCacheDraw1061:tileKey};
}
function closeSuppressedWagonCache(gg,row){
 if(row.heldCards?.length)(gg.encDiscard??=[]).push(...row.heldCards);
 delete row.heldCards;
 delete row.priorTokens;
 delete row.enemyTokens;
 if(gg.forceNextEncounterSeverity320===3)delete gg.forceNextEncounterSeverity320;
 row.stage='suppressed';
 R.finish(gg,row.tileKey);
}
function suppressWagonCache(gg,pending){
 const travel=globalThis.ascSearchTravelGold1061;
 if(!travel?.wagonFirstVisitCache(gg,pending))return false;
 const tileKey=pending.firstVisitTileKey||`${pending.origin?.x},${pending.origin?.y}`,tile=gg.tiles[tileKey];
 const entries=cacheEntries(gg,true);
 const row=entries[tile.id]??={tileKey,hero:pending.hero,stage:'draw'};
 if(row.stage!=='draw')return false;
 closeSuppressedWagonCache(gg,row);
 return true;
}
function settleLocalCaches(gg){
 trackCacheDraw(gg);
 if(typeof pEnc!=='undefined'&&pEnc)return false;
 if(gg.phase==='Defeat'||gg.campaign?.downtime||gg.campaign?.campaignEnded)return false;
 const rows=Object.values(cacheEntries(gg)).filter(row=>row.stage==='draw'||row.stage==='combat');
 if(!rows.length)return false;
 const tokens=encounterTokens(gg);let changed=false;
 for(const row of rows){
  const tile=gg.tiles?.[row.tileKey],rewardName=R.afterEncounterRewardName(tile);
  if(!R.cacheName(tile)&&!rewardName)continue;
  if(row.stage==='draw'){
   const discard=gg.encDiscard||[],index=discard.findIndex(card=>card?.firstVisitCacheDraw1061===row.tileKey);
   const wagonSuppressed=gg.forceNextEncounterSeverity320===3&&globalThis.ascSearchTravelGold1061?.suppressWagonFollowUp(gg);
   if(index<0){
    if(wagonSuppressed&&row.followUp&&row.heldCards?.some(card=>card.id==='EN027')){
     closeSuppressedWagonCache(gg,row);changed=true;
    }
    continue;
   }
   const card=discard[index],followUp=card.id==='EN027'&&gg.forceNextEncounterSeverity320===3&&!row.followUp;
   if(followUp&&wagonSuppressed){
    delete card.firstVisitCacheDraw1061;
    closeSuppressedWagonCache(gg,row);changed=true;continue;
   }
   if(followUp&&!gg.encDeck?.length&&discard.length===1)continue;
   delete card.firstVisitCacheDraw1061;
   (row.heldCards??=[]).push(...discard.splice(index,1));
   if(followUp){
    row.followUp=true;
    const [x,y]=row.tileKey.split(',').map(Number);
    window.startEncounter('First Visit follow-up',{x,y,hero:row.hero,firstVisitCacheFollowUp1061:row.tileKey,fixedSeverity:3});
    trackCacheDraw(gg);
    return true;
   }
   row.stage='combat';row.enemyTokens=tokens.filter(token=>!row.priorTokens.includes(token));delete row.priorTokens;
  }
  if(row.enemyTokens.some(token=>tokens.includes(token)||token===gg.activeEncounter320?.token))continue;
  const reward=!rewardName&&R.cacheReward(gg,tile,row.hero,{drawLoot:(state,recipient,source)=>drawLootForHero(recipient,{
   tile:source,canGain:card=>R.cacheLootFits(state,recipient,card.id,card.stack)
  })?.id});
  const prepared=rewardName?R.settleEncounterReward(gg,tile,row):reward;
  if(!prepared)continue;
  (gg.encDiscard??=[]).push(...(row.heldCards||[]));delete row.heldCards;
  delete row.enemyTokens;
  if(rewardName){
   const choice=R.afterEncounterReward(tile.id);
   if(row.reward){
    const message=choice.log(row.reward);
    if(message)msg(message);
   }else if(!choice.automatic)msg(`${rewardName}: the First Visit Encounter is clear. ${row.hero} can choose one reward here.`);
  }else{
   row.stage='resolved';
   row.reward=reward;
   msg(R.cacheRewardLog(row.reward));
  }
  R.finish(gg,row.tileKey);changed=true;
 }
 return changed;
}
function rewardAt(gg,tileKey,feature){
 const entries=online()?gg.firstVisitCaches1061?.entries:cacheEntries(gg);
 const row=entries?.[feature];
 return row?.tileKey===tileKey?row:null;
}
function rewardNames(reward){
 const names=(reward?.itemIds||[]).map(id=>lootById(id)?.name||equipmentById(id)?.name||id);
 if(reward?.gold)names.push(`${reward.gold} Gold`);
 if(reward?.recovery)names.push(`${heroDisplayName(reward.recovery.hero)} recovered ${reward.recovery.healed} Health`);
 if(reward?.heroCard)names.push(`${heroDisplayName(reward.heroCard.hero)} drew 1 Hero card`);
 if(reward?.blessed)names.push(`${heroDisplayName(reward.blessed.hero)} gained Blessed`);
 return names;
}
async function claimLocalReward(gg,h,{feature,option,encounterSerial33621,target}){
 const pos=globalThis.ascStatusRules33627?.position(gg,h),choice=R.afterEncounterReward(feature);
 const k=choice?.automatic?cacheEntries(gg)[feature]?.tileKey:pos&&`${pos.x},${pos.y}`;
 const tile=gg.tiles?.[k],row=rewardAt(gg,k,feature);
 if(tile?.id!==feature||!choice||row?.stage!=='ready'||row.hero!==h||row.encounterSerial!==encounterSerial33621||
    gg.phase!=='Hero Phase'||gg.campaign?.downtime||gg.campaign?.campaignEnded||pending()||!choice.automatic&&!R.clear(tile)||
    !(Number(globalThis.ascStatusRules33627?.body(gg,h)?.hp)>0))return {error:'The First Visit reward is not available to this Hero here.'};
 const reward=choice.award(gg,tile,h,option,{random:Math.random,recipient:target,record:row});
 if(reward.error)return reward;
 if(reward.search){
  if(!gg.searchDeck.length&&gg.partySearchDiscard1058?.length){
   gg.searchDeck=shuffle(gg.partySearchDiscard1058);gg.partySearchDiscard1058=[];
  }
  const [x,y]=k.split(',').map(Number);
  await window.startFreeLocationSearch(h,x,y,{...reward.search,consumeSearch:false});
  if(gg!==game())return {error:'The First Visit changed.'};
  if(pSearch?.source!==reward.search.source){
   if(!choice.automatic)return {error:'No eligible Search card is available here.'};
   msg(R.rockyPassFallback(gg,reward));
  }
 }
 row.reward=reward;
 row.stage='resolved';
 const message=choice.log(reward);
 if(message)msg(message);
 window.render?.();window.mpScheduleState?.();
 return feature==='L035'?{workshop:reward}:{reward};
}
function send(args){
 const gg=game(),entry=forestEntryFor(gg),h=entry?.hero||hero();
 if(!gg)return Promise.resolve({error:'No active Quest.'});
 if(entry&&args.feature!=='L001')return Promise.resolve({error:'Settle Trailside Bearings before using another First Visit.'});
 if(!connected())return Promise.resolve({error:'Reconnect to the room first.'});
 if(!online()){
  if(args.op==='Q004_OWLBEAR_HUNT_1061'){
   const id=globalThis.crypto.randomUUID(),result=hunt().start(gg,h,args.tileKey,{turnHero:currentTurn(),
    pending:pending()||R.blocking(gg,h),makeEnemy:window.encounterEnemy320,commandId:id,enemyUid:`owlbear-${id}`});
   if(!result.error){window.render?.();window.mpScheduleState?.()}
   return Promise.resolve(result);
  }
  if(args.feature==='L045'&&args.action==='oak-choice')return Promise.resolve(R.chooseOak(gg,h,args.choice));
  const choice=R.afterEncounterReward(args.feature);
  if(choice&&choice.action===args.action){
   return Promise.resolve(claimLocalReward(gg,h,args));
  }
  const trial=copy(gg);let result;try{result=R.execute(trial,h,args,{turnHero:currentTurn(),random:Math.random})}catch(_){result={error:'Invalid First Visit choice.'}}
  if(!result.error){Object.assign(gg,trial);if(result.fvMove){const m=result.fvMove,pos=globalThis.ascStatusRules33627.position(gg,m.hero),[x,y]=m.to.split(',').map(Number),[fx,fy]=m.from.split(',').map(Number);pos.x=fx;pos.y=fy;window.enterHeroLocation?.(m.hero,x,y,'FIRST VISIT MOVE',{teleport1061:typeof result.portalStabilizer==='boolean'})}if(result.fvDamage?.some(x=>x.removed)){window.encounterCompletion320?.();window.q001AfterEnemyDefeat?.();window.checkQ003Objective?.()}window.render?.();window.mpScheduleState?.()}return Promise.resolve(result)
 }
 const id='FV1061-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
 return new Promise(resolve=>{const timer=setTimeout(()=>{waiting.delete(id);resolve({error:'Room reply timed out. Refresh the room before retrying.'})},11000);waiting.set(id,out=>{clearTimeout(timer);resolve(out)});try{mpSend('MECHANICS_COMMAND',{id,hero:h,round:gg.round,op:'FIRST_VISIT_FEATURE_1061',...args})}catch(e){clearTimeout(timer);waiting.delete(id);resolve({error:String(e.message||e)})}})
}
function make(tag,txt){const e=document.createElement(tag);if(txt!=null)e.textContent=txt;return e}
function btn(txt,fn){const e=make('button',txt);e.type='button';e.onclick=fn;return e}
async function claimReward(feature,choice,record,option,box,target){
 if(busy)return;
 busy=true;
 for(const button of box.querySelectorAll('button'))button.disabled=true;
 try{
  const result=await send({feature,action:choice.action,option,encounterSerial33621:record.encounterSerial,...(target?{target}:{})});
  if(result.error){msg(result.error);return}
  const reward=result.reward||result.workshop,names=rewardNames(reward);
  if(names.length){
   const notice=document.getElementById('lootNotice');
   if(notice){notice.replaceChildren(make('b',reward.name),make('div',names.join(' · ')));notice.classList.remove('hidden')}
  }
 }finally{busy=false;schedule()}
}
function encounterRewardPanel(gg,h,tile,tileKey,priorRecipient){
 const choice=R.afterEncounterReward(tile.id);if(!choice||choice.automatic)return null;
 const box=make('section');box.id=choice.panel;box.dataset.firstVisitEncounterReward1061='';box.style.cssText='padding:9px;margin:8px 0;border:1px solid #7a6945;border-radius:7px';
 box.append(make('strong',choice.name));
 const record=rewardAt(gg,tileKey,tile.id);
 if(record?.stage==='ready'&&record.hero===h){
  box.append(make('div',record.roll?`Rolled ${record.roll}. Choose one reward.`:
   choice.cost&&!tile.gatewayStabilized1063?'Activate Dormant Gateway for 1 Action and choose one reward.':'Choose one reward.'));
  const available=connected()&&!busy&&!pending()&&(!choice.cost||currentTurn()===h)&&gg.phase==='Hero Phase'&&!gg.campaign?.downtime&&!gg.campaign?.campaignEnded&&R.clear(tile)&&Number(globalThis.ascStatusRules33627?.body(gg,h)?.hp)>0;
  const list=make('div');list.style.cssText='display:grid;gap:6px;margin-top:6px';
  const options=choice.options(gg,tile,h,record);
  const recipients=choice.recipients?.(gg,tile,h)||[];
  const needsTarget=option=>(choice.targetChoices||['loot']).includes(option.id);
  let recipient;
  if(recipients.length&&options.some(option=>needsTarget(option)&&option.available)){
   const label=make('label',choice.targetLabel||'Hero to recover');
   recipient=make('select');recipient.disabled=!available;
   for(const hero of recipients){const option=make('option',heroDisplayName(hero));option.value=hero;recipient.append(option)}
   recipient.value=recipients.includes(priorRecipient)?priorRecipient:h;
   label.append(recipient);list.append(label);
  }
  for(const option of options){
   const button=btn(option.label,()=>void claimReward(tile.id,choice,record,option.id,box,needsTarget(option)?recipient?.value:null));
   button.dataset[choice.button]=option.id;
   const update=()=>{button.disabled=!available||!option.available||
    !!option.eligibleRecipients&&!option.eligibleRecipients.includes(recipient?.value)};
   update();if(option.eligibleRecipients)recipient?.addEventListener('change',update);
   if(option.reason){
    const explanation=make('div',option.reason);explanation.className='muted';
    list.append(button,explanation);
   }else list.append(button);
  }
  box.append(list);
 }else{
  const text=record?.stage==='suppressed'?'The Goblin King prevented the required follow-up.':record?.stage==='resolved'?'Reward claimed.':record?.stage==='ready'?`The reward is reserved for ${record.hero}.`:record||!tile.visited?'Finish the First Visit Encounter to unlock the reward.':'The reward was available on the first visit.';
  const note=make('div',text);note.className='muted';box.append(note);
 }
 return box;
}
function close(){if(dialog?.open)try{dialog.close()}catch(_){}dialog?.remove();dialog=null;currentOffer=null;lastSignature=''}
const courtOfferKey=(gg,offer)=>JSON.stringify([R.scope(gg),hero(),offer.key]);
function postponeCourt(o){postponedCourtOffer=courtOfferKey(game(),o);close();schedule()}
async function commit(o,action,extra={}){if(busy)return;busy=true;try{const out=await send({feature:o.id,action,...extra});if(out?.error){msg(out.error);if(dialog?.open){const e=dialog.querySelector('[data-fv-error]');if(e)e.textContent=out.error}return}close()}finally{busy=false;schedule()}}
function show(o){
 const signature=JSON.stringify([o.id,o.stage,o.target,o.options,o.pending]);
 if(dialog?.open&&lastSignature===signature)return;
 close();currentOffer=o;lastSignature=signature;
 const d=make('dialog');dialog=d;d.id='firstVisitDialog1061';d.dataset.firstVisitFeature1061=o.id;d.style.cssText='color:#efe7d5;background:#171b1d;border:1px solid #9d8150;border-radius:12px;width:min(600px,92vw);max-height:85dvh;overflow:auto;padding:20px;box-shadow:0 15px 70px #0009';
 const f=R.catalog[o.id],title=make('h2',o.title),meta=make('p',f.name+' · '+(f.campaign?'First Campaign Visit':f.timing==='arrival'?'Arrival':'Once Clear')+' · '+o.id);title.style.color='#e1be7d';
 const description=make('p',o.description);description.style.lineHeight='1.5';d.append(title,meta,description);
 const error=make('p');error.dataset.fvError='1';error.style.color='#e9a68c';d.append(error);
 const actions=make('div');actions.style.cssText='display:grid;gap:8px;margin-top:14px';
 if(o.stage==='ready'){
  for(const opt of o.options||[])actions.append(btn(opt.target+' — '+opt.label,()=>commit(o,'choose',{option:opt.index,target:opt.target})));
  if(o.id==='L129')actions.append(btn('Keep available',()=>postponeCourt(o)));
  actions.append(btn((o.options||[]).length?'Decline this feature':'No eligible option — continue',()=>commit(o,'decline')));
 }else if(o.stage==='reserved'){
  actions.append(btn('Resolve reserved feature',()=>commit(o,'resume')),btn('Keep reserved until eligible',close));
 }else if(o.stage==='steps'&&o.pending){
  const p=o.pending,chosen=[];let bottom=false;
  const min=p.min??(p.optional?0:p.count),max=p.max??p.count;
  if(max===0){actions.append(make('p',p.options.join(' · ')),btn('Continue',()=>commit(o,'pick',{indices:[]})))}
  else{
   const explain=make('p',p.kind==='deferredHero'?'Select all cards in order: FIRST enters your hand, the rest return to the deck in order.':p.kind==='deferredPool'?'Select all cards in order: LAST goes to the bottom, the rest return to the top.':p.kind==='deferredEnc'?'Keep the original order, or select the card to move to the bottom last and tick the box.':p.kind==='P'?'Select all inspected cards in order; the LAST selected card is discarded. The others return to the top in selected order.':p.kind==='D'?'Select cards to KEEP, in desired top-deck order; unselected cards will be discarded.':p.kind==='N'?'Select all cards in desired order; the last selected card goes to the bottom.':p.kind==='O'?'Select all cards: first becomes the top card; the rest go to the bottom in selected order.':p.order?'Choose in the desired order.':'Choose '+(min===max?String(max):min+'–'+max)+' option(s).');actions.append(explain);
   const buttons=[];const confirmBtn=btn('Confirm selection',()=>commit(o,'pick',{indices:chosen.slice(),bottom}));
   const refresh=()=>{buttons.forEach((b,i)=>{b.textContent=(chosen.includes(i)?'['+(chosen.indexOf(i)+1)+'] ':'')+p.options[i];b.setAttribute('aria-pressed',String(chosen.includes(i)))});confirmBtn.disabled=chosen.length<min||chosen.length>max};
   p.options.forEach((name,i)=>{const b=btn(name,()=>{const at=chosen.indexOf(i);if(at>=0)chosen.splice(at,1);else if(chosen.length<max)chosen.push(i);refresh()});buttons.push(b);actions.append(b)});
   if(p.allowBottom){const l=make('label'),c=make('input');c.type='checkbox';c.onchange=()=>bottom=c.checked;l.append(c,document.createTextNode(' Move the last selected card to the bottom'));actions.append(l)}
   actions.append(confirmBtn);refresh()
  }
 }
 d.append(actions);d.addEventListener('cancel',e=>{e.preventDefault();if(o.stage==='ready'&&o.id==='L129')postponeCourt(o);else if(o.stage==='ready')void commit(o,'decline');else if(o.stage==='reserved')close()});
 document.body.appendChild(d);try{d.showModal()}catch(_){d.setAttribute('open','')}
}
function menuOpen(){const e=document.getElementById('gameLobby');return !!e&&!e.hidden&&!e.classList.contains('hidden')&&getComputedStyle(e).display!=='none'}
function panel(gg){
 const h=hero(),courtHub=gg.campaign?.downtime&&gg.tiles?.['0,0']?.id==='L129';
 const pos=courtHub?{x:0,y:0}:typeof heroPos==='function'?heroPos(h):null,t=pos&&gg.tiles?.[pos.x+','+pos.y],f=R.catalog[t?.id],host=document.getElementById('locPanel');if(!host)return;
 const previousReward=host.querySelector('[data-first-visit-encounter-reward1061]'),priorRecipient=previousReward?.querySelector('select')?.value;
 host.querySelector('#firstVisitPanel1061')?.remove();previousReward?.remove();
 const reward=t&&encounterRewardPanel(gg,h,t,`${pos.x},${pos.y}`,priorRecipient);if(reward)host.append(reward);
 if(!f?.title)return;
 const box=make('div');box.id='firstVisitPanel1061';box.style.cssText='padding:9px;margin-top:8px;border:1px solid #7a6945;border-radius:7px;background:#201f19;line-height:1.4';
 const state=R.rows(gg)[f.id],ready=options().find(x=>x.id===f.id&&(f.id!=='L035'||x.stage!=='ready'||x.options?.length));
 box.append(make('strong','First Visit — '+f.title),make('div',f.description));
 const note=make('div',!R.plans[f.id]?'Printed rule — specialized effect not automated yet.':R.campaignUsed(gg,f.id)?'Resolved or declined for this Campaign.':state?.stage==='used'?'Resolved or declined for this Quest.':state?.stage==='expired'?'Window expired.':state?.stage==='waiting'?'Waiting for entry Encounter.':state?.stage==='reserved'?'Action-cost option reserved.':state?'Pending named First Visit.':t.visited?'Previously visited; no retroactive reward.':'Requires a qualifying entry.');
 note.className='muted';box.append(note);
 if(R.isRevealedPortal(gg,t)&&!busy&&!pending()&&connected()){
  if(t.id!=='L049')box.append(make('strong','Ancient Portal'));
  const plan=R.portalCraftOffer(gg,h,{turnHero:currentTurn()});
  if(plan?.error)box.append(make('div',plan.error));
  if(plan?.spend)box.append(btn(`Work on Portal Stabilizer · ${plan.spend} ${plan.spend===1?'Action':'Actions'} (${plan.progress}/${plan.required})`,
   ()=>commit({id:'L049'},'portal-craft')));
  const env={turnHero:currentTurn()};
  if(R.q035PortalActivation(gg,h,env))box.append(btn('Activate Ancient Portal · 1 Action',()=>commit({id:'L049'},'portal-activate')));
  const destinations=R.portalTargets(gg,h,env,true);
  for(const destination of destinations)box.append(btn(`Use Portal Stabilizer · ${destination.name} (${destination.key})`,
   ()=>commit({id:'L049'},'portal-stabilizer',{destination:destination.key})));
  for(const destination of R.portalTargets(gg,h,env,false))box.append(btn(`Teleport to ${destination.name} · 1 Action`,
   ()=>commit({id:'L049'},'portal-teleport',{destination:destination.key})));
 }
 for(const gate of R.gateOptions(gg,h,{turnHero:currentTurn(),requireActive:online()}))if(!pending()&&connected())box.append(btn(gate.label,()=>commit({id:gate.id},'gate')));if(ready&&!pending()&&connected())box.append(btn('Resolve First Visit',()=>show(ready)));host.append(box)
}
async function startOwlbearHunt(tileKey){
 if(busy)return;
 busy=true;
 try{
  const result=await send({op:'Q004_OWLBEAR_HUNT_1061',tileKey});
  if(result.error)msg(result.error);
 }finally{busy=false;schedule()}
}
function owlbearPanel(gg){
 const host=document.getElementById('locPanel');if(!host)return;
 host.querySelector('#owlbearHunt1061')?.remove();
 const h=hero(),position=globalThis.ascStatusRules33627?.position(gg,h),tileKey=position&&`${position.x},${position.y}`;
 if(gg.campaign?.currentQuest!=='Q004'||gg.tiles?.[tileKey]?.id!=='L022'||!hunt())return;
 const entry=hunt().record(gg),receipt=hunt().victory(gg);
 if(!gg.tiles[tileKey].visited&&!entry&&!receipt)return;
 const box=make('section');box.id='owlbearHunt1061';box.style.cssText='padding:9px;margin:8px 0;border:1px solid #7a6945;border-radius:7px';
 box.append(make('strong','Owlbear Hunt'));
 if(receipt){
  box.append(make('div','Hunt complete.'));
  if(receipt.quantity)box.append(make('div',`${receipt.quantity} Owlbear Feather${receipt.quantity===1?'':'s'} recovered.`));
  if(receipt.talon)box.append(make('div','1 Owlbear Talon recovered.'));
 }
 else if(entry?.stage==='hunting')box.append(make('div','Defeat the Owlbear from this hunt.'));
 else if(entry?.stage==='defeated')box.append(make('div','The Owlbear is defeated. The reward requires available Loot stock and space in Inventory.'));
 else{
  box.append(make('div','Optional: Defeat the Owlbear to recover the stocked Owlbear Feathers and Owlbear Talon.'));
  const error=hunt().eligibility(gg,h,tileKey,{turnHero:currentTurn(),pending:pending()||R.blocking(gg,h)||!!dialog?.open});
  const button=btn('Begin Owlbear Hunt',()=>void startOwlbearHunt(tileKey));button.disabled=busy||!connected()||!!error;box.append(button);
 }
 host.append(box);
}
async function chooseOakEffect(offer,option){
 if(busy)return;
 busy=true;
 try{
  const {kind,tileKey,round}=offer;
  const result=await send({feature:'L045',action:'oak-choice',choice:{kind,tileKey,round,action:option.type,target:option.target,condition:option.condition}});
  if(result.error)msg(result.error);
  else{
   const label=kind==='blessing'?'Ancient Blessing':'Guardian of the Forest';
   if(result.ancientOak?.healed)msg(`${label}: ${heroDisplayName(result.ancientOak.target)} recovers ${result.ancientOak.healed} Health.`);
   if(result.ancientOak?.condition)msg(`${label}: ${heroDisplayName(result.ancientOak.target)} removes ${result.ancientOak.condition}.`);
  }
 }finally{busy=false;window.render?.();schedule()}
}
async function rerollWisdom(){
 if(busy)return;
 busy=true;
 try{
  const encounter=typeof pEnc==='undefined'?null:pEnc;
  let result;
  if(online()){
   const ack=await window.ascExplorationCommand33615?.('ANCIENT_WISDOM_1061',{encounterSerial33621:encounter?.encounterSerial33621},true);
   if(ack?.exploration)window.ascExplorationApply33615?.(ack.exploration,'ancient-wisdom');
   result=ack?.result;
  }else result=R.rerollOakWisdom(game(),hero(),encounter);
  if(result?.error)msg(result.error);
  else if(result?.ancientWisdom)msg(`Ancient Wisdom: the rolled ${result.ancientWisdom.original} is replaced by ${result.ancientWisdom.rolled}.`);
 }finally{busy=false;window.render?.();schedule()}
}
function oakPanel(gg){
 document.getElementById('ancientOakEffect1061')?.remove();
 const h=hero(),offer=R.oakOffers(gg,h)[0],encounter=typeof pEnc==='undefined'?null:pEnc;
 const wisdom=!offer&&R.wisdomAvailable(gg,h,encounter);
 if(!(offer||wisdom)||!connected())return;
 const host=document.getElementById(encounter?'encPanel':'locPanel');if(!host)return;
 const box=make('section');box.id='ancientOakEffect1061';box.style.cssText='padding:9px;margin:8px 0;border:1px solid #7a6945;border-radius:7px';
 box.append(make('strong',wisdom?'Ancient Wisdom':offer.kind==='blessing'?'Ancient Blessing':'Guardian of the Forest'));
 if(wisdom){const button=btn('Reroll this Severity die',()=>void rerollWisdom());button.disabled=busy;box.append(button)}
 else{
  for(const option of [...offer.options,{type:'decline'}]){
   const label=option.type==='recover'?'Recover 2 Health':option.type==='decline'?'Decline':`${heroDisplayName(option.target)} — Remove ${option.condition}`;
   const button=btn(label,()=>void chooseOakEffect(offer,option));button.disabled=busy;box.append(button);
  }
 }
 host.append(box);
}
function ritualCirclePanel(gg){
 document.getElementById('ritualCircle1061')?.remove();
 const player=hero(),at=window.ascStatusRules33627?.position(gg,player);
 const tile=at&&gg.tiles?.[`${at.x},${at.y}`],reveal=R.ritualRevealChoice(gg,player);
 if(!reveal&&!R.ritualCircle(tile))return;
 const host=document.getElementById('locPanel');if(!host)return;
 const box=make('section');box.id='ritualCircle1061';
 const canUse=!busy&&connected()&&!pending()&&currentTurn()===player;
 const action=async args=>{
  if(busy)return;
  busy=true;
  try{
   const result=await send({feature:'L024',...args});
   if(result.error)msg(result.error);
  }finally{busy=false;window.render?.();schedule()}
 };
 if(reveal){
  const prompt=make('div','Unstable Magic — remove one Ritual Token from the revealed Ritual Circle?');
  prompt.dataset.ritualRevealPrompt='';box.append(prompt);
  for(const [text,remove] of [['Remove Ritual Token',true],['Leave Ritual Token',false]]){
   const button=btn(text,()=>void action({action:'unstable-magic',tileKey:reveal,remove}));
   button.disabled=!canUse;box.append(button);
  }
 }
 if(R.ritualCircle(tile)){
  box.append(make('div',`Ritual Tokens: ${R.ritualTokens(tile)}/3`));
  if(R.ritualSearchBlocked(tile)){
   const button=btn('Disrupt Ritual · 1 Action',()=>void action({action:'disrupt-ritual'}));
   button.disabled=!canUse||R.blocking(gg,player)||!!R.ritualDisruptError(gg,player,currentTurn());box.append(button);
   const search=document.getElementById('search');if(search)search.disabled=true;
  }
 }
 host.append(box);
}
function automaticOffer(gg,offer){
 return offer.stage==='steps'||offer.stage==='ready'&&offer.id!=='L035'&&
  (offer.id!=='L129'||globalThis.ascDowntimeRules33622?.state(gg)?.activities?.[hero()]?.type==='Craft'&&postponedCourtOffer!==courtOfferKey(gg,offer));
}
function holdsEntry(gg,actor,tileKey){
 return gg===game()&&gg?.phase==='Hero Phase'&&actor===hero()&&
  (R.blocking(gg,actor)||options().some(offer=>offer.key===tileKey&&automaticOffer(gg,offer)));
}
function tick(){
 scheduled=false;const gg=game();if(!gg||menuOpen()){close();return}
 // The room can confirm the paid entry before it delivers the Encounter. Let the
 // Encounter resolve before reopening the Arrival that was already on screen.
 const hostedEncounter=online()&&typeof pEnc!=='undefined'&&pEnc?.roomAuthority3305&&pEnc.roomHero3300===hero();
 if(hostedEncounter||encounterChoicePending(gg))close();
 // The Arrival can open before the room restores this Search on rejoin.
 if(dialog&&typeof pSearch!=='undefined'&&pSearch?.source===R.rockyPassSearchSource)close();
 if(!online()){
  const huntReward=hunt()?.settle(gg);
  if(settleLocalCaches(gg)||huntReward){window.render?.();window.mpScheduleState?.()}
  R.reconcile(gg);
 }
 panel(gg);oakPanel(gg);owlbearPanel(gg);ritualCirclePanel(gg);if(busy||pending()||!connected()||R.oakOffers(gg,hero()).length)return;
 const rockyPass=(online()?gg.firstVisitCaches1061?.entries:cacheEntries(gg))?.L009;
 if(rockyPass?.stage==='ready'&&rockyPass.hero===hero()&&gg.phase==='Hero Phase'&&
    !gg.campaign?.downtime&&!gg.campaign?.campaignEnded&&Number(globalThis.ascStatusRules33627?.body(gg,hero())?.hp)>0){
  busy=true;
  send({feature:'L009',action:'loose-stones-search',option:'search',encounterSerial33621:rockyPass.encounterSerial})
   .then(result=>{if(result.error)msg(result.error);}).finally(()=>{busy=false;schedule();});
  return;
 }
 const available=options();
 const offer=available.find(row=>automaticOffer(gg,row));
 const manualOffer=['L035','L129'].includes(currentOffer?.id)&&available.find(x=>
  x.id===currentOffer.id&&x.stage==='ready'&&x.options?.length);
 if(offer||manualOffer)show(offer||manualOffer);else if(dialog&&currentOffer?.stage!=='reserved')close()
}
function schedule(){if(!scheduled){scheduled=true;setTimeout(tick,30)}}
async function resolveForcedForestEntry(gg,tileKey,h,resolveOpening){
 const tile=gg.tiles?.[tileKey],stamp=tile?.firstReveal33627;
 if(online()||gg!==game()||forcedForestEntry||gg.campaign?.currentQuest!=='Q005'||gg.phase!=='World Phase'||
    tile?.id!=='L001'||tile.visited||!tile.revealResolved||!stamp?.weatheredMap1061||stamp.hero!==h||stamp.round!==gg.round)return;
 if(!R.clear(tile)){tile.weatheredForestFirstVisitBlocked1061=true;return;}
 const entry={game:gg,tileKey,hero:h};forcedForestEntry=entry;
 try{
  const [x,y]=tileKey.split(',').map(Number);
  window.triggerFirstVisitIfEligible(tile,x,y,h);
  while(gg===game()&&forcedForestEntry===entry){
   if(!pEnc&&resolveOpening&&globalThis.ascEncounterEffects1070?.pendingWolfRiderSweep?.(gg)){
    entry.resolvingOpening=true;
    try{await resolveOpening()}finally{entry.resolvingOpening=false}
   }
   const row=R.rows(gg).L001;
   if(!pEnc&&!['waiting','ready','steps'].includes(row?.stage))break;
   await new Promise(resolve=>setTimeout(resolve,40));
  }
 }finally{
  if(forcedForestEntry===entry){forcedForestEntry=null;if(currentOffer?.id==='L001')close();schedule();}
 }
}
function install(){
 if(installed)return;if(typeof window.triggerFirstVisitIfEligible!=='function'||typeof window.render!=='function'||!window.ascQuestTransition33626?.ready?.()){setTimeout(install,40);return}
 installed=true;
 try{for(const row of WORKBOOK_DATABASE.Locations||[]){const f=R.catalog[row['Card ID']];if(f)row['First Visit Effect']=f.text}}catch(_){}
 const reveal=window.resolveLocationReveal;
 if(typeof reveal==='function')window.resolveLocationReveal=function(tile,x,y,h){
  if(!online()&&!tile?.revealResolved&&tile?.id==='L045')R.oakReveal(game(),`${x},${y}`,h);
  return reveal.apply(this,arguments);
 };
 const beforeEntry=window.triggerFirstVisitIfEligible;
 window.triggerFirstVisitIfEligible=function(t,x,y,h){
  const gg=game(),k=x+','+y;
  if(t?.weatheredMapReveal1061&&!t.revealResolved)return beforeEntry.apply(this,arguments);
  if(t?.weatheredForestFirstVisitBlocked1061&&R.clear(t))delete t.weatheredForestFirstVisitBlocked1061;
  if(t?.id==='L014'&&!online()){
   const entry=R.headstoneEntry(gg,k,h,{makeEnemy:window.encounterEnemy320});
   if(entry?.spawned){msg('Disturbed Graves — First Visit remains unused until a later qualifying entry.');schedule();return false;}
  }
  const qualifies=!online()&&(!t?.visited||R.catalog[t?.id]?.campaign)&&R.clear(t);
  if(!online()&&t?.id==='L092')window.ascMasterworksDowntime1061?.rememberRuneChapelVisit(gg,h,k);
  if(qualifies)R.entry(gg,k,h,{waiting:!t.visited});
  const out=beforeEntry.apply(this,arguments);
  if(!online()&&gg===game())trackCacheDraw(gg);
  if(qualifies&&gg===game()&&(!(typeof pEnc!=='undefined'&&pEnc)||!out))R.finish(gg,k);
  schedule();return out
 };
 const beforeResolve=window.resolveEnc;
 window.resolveEnc=async function(){
  const gg=game(),p=typeof pEnc==='undefined'?null:pEnc,o=p?.origin,k=p?.firstVisitTileKey||(o?o.x+','+o.y:null),fv=p?.source==='First Visit';
  if(R.oakOffers(gg,hero()).length){msg('Resolve the pending Ancient Oak effect first.');return false}
  const out=await beforeResolve.apply(this,arguments);
  if(!online()&&gg===game()&&fv&&k&&(!pEnc||pEnc!==p))R.finish(gg,k);
  schedule();return out
 };
 const beforeInit=window.init;
 if(typeof beforeInit==='function')window.init=function(){const out=beforeInit.apply(this,arguments);if(!online())R.seed(game());schedule();return out};
 const beforeProceed=window.proceedAfterQuest32920;
 if(typeof beforeProceed==='function')window.proceedAfterQuest32920=function(){
  const gg=game();
  if(gg&&!online()){
   settleLocalCaches(gg);
   if(Object.values(cacheEntries(gg)).some(row=>row.stage==='draw'||row.stage==='combat')){
    msg('Finish the First Visit Encounter before proceeding to Downtime.');return false;
   }
  }
  return beforeProceed.apply(this,arguments);
 };
 const beforeRender=window.render;window.render=function(){
  const gg=game();
  if(gg&&!online()&&!R.sacredForgeDiscovered(gg))Object.keys(gg.tiles||{}).some(key=>R.rememberSacredForge(gg,key));
  const result=beforeRender.apply(this,arguments);
  const cancelSearch=document.getElementById('cancelSearch');
  if(cancelSearch)cancelSearch.hidden=typeof pSearch!=='undefined'&&['Weathered Headstone',R.rockyPassSearchSource].includes(pSearch?.source);
  schedule();return result
 };
 const receive=window.mpHandleMessage;
 window.mpHandleMessage=function(m){
  const out=receive.apply(this,arguments);
  if(m?.room===mpRoom&&['MECHANICS_COMMAND_ACK','MECHANICS_COMMAND_REJECTED'].includes(m.type)){const cb=waiting.get(m.data?.id);if(cb){waiting.delete(m.data.id);cb(m.type.endsWith('REJECTED')?{error:m.data.reason||'First Visit rejected.'}:m.data.result||{resolved:true})}}
  schedule();return out
 };
 for(const name of ['explore','search','attack','endTurn','passHero32521','move','moveLyra','moveSeraphine','runtimeHeroMove','playHandCard','playLyraCard','playSeraphineCard','playExtraCard']){
  const before=window[name];if(typeof before!=='function')continue;
  window[name]=function(){if(['move','moveLyra','moveSeraphine','runtimeHeroMove'].includes(name)&&game()){const gg=game(),h=hero(),p=globalThis.ascStatusRules33627.position(gg,h),t=p&&gg.tiles?.[p.x+','+p.y];if(t?.id==='L029'&&R.gateNeeded(t)){msg('Clear Blocked Passage before voluntarily leaving.');return false}}if(!online()&&!pending()&&R.blocking(game(),hero())){msg('Resolve the current First Visit selection first.');schedule();return false}if(!online()&&(name==='endTurn'||name==='passHero32521'))R.expireReserved(game(),hero());return before.apply(this,arguments)}
 }
 globalThis.ascFirstVisitRuntime1061={version:'1061-first-visit-1',ready:()=>installed,offers:options,resolve:send,audit:R.audit,schedule,holdsEntry,suppressWagonCache,resolveForcedForestEntry};
 schedule()
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install);else install();
})();


/* v10.67 — shared treasury viewer, explicit Hidden Trail selections, and Q002 setup. */
(()=>{
'use strict';
const online=()=>typeof mpMode!=='undefined'&&mpMode==='remote'&&!!mpRoom;
const keyOf=c=>String(c?.id||c?.uid||c?.name||'');
let installed=false,ledgerSeq=-1,ledgerGame=null,opening=null,dialog=null,hiddenBusy=false,ledgerContext1069=null;
function loadRules(){
 if(globalThis.ascHotfix1067){install();return}
 if(typeof document.createElement!=='function'||!document.head)return;
 const script=document.createElement('script');script.src='/hotfix-rules-v1067.js';script.onload=install;document.head.append(script);
}
function localLedger(){
 if(!g||online())return;
 const R=globalThis.ascHotfix1067;
 const recorded=g.goldLedger1067;
 // A named transaction may have committed its receipt directly before the next render.
 if(ledgerGame!==g||recorded?.scope===R.scope(g)&&Number(recorded.sequence)>Number(opening?.sequence||0)){
  ledgerGame=g;opening=recorded||null;
 }
 const last=Array.isArray(g.adventureLog)?g.adventureLog[0]:'';
 opening=R.ledger(g,opening,{hero:typeof controlledHero==='function'?controlledHero():'',source:'Local gold adjustment',detail:last||'',...(ledgerContext1069||{})});
}
function showLedger(){
 if(!g)return;localLedger();const l=g.goldLedger1067;
 let d=document.createElement('dialog');d.style.cssText='max-width:min(92vw,760px);width:94%;max-height:85vh;overflow:auto;background:#20282a;color:#f4ead4;border:1px solid #b99d6b;padding:16px;z-index:99999';
 const title=document.createElement('h2');title.textContent='Party Gold Ledger — '+Number(g.gold||0)+' Gold';
 const note=document.createElement('p');note.textContent='Opening balance reflects existing saved gold; older transactions are not reconstructed. Entries show committed balance changes; some older resource handlers may have an unclassified source.';
 const table=document.createElement('table');table.style.width='100%';let tr=document.createElement('tr');for(const t of ['Quest / Round','Hero','Source','Change','Balance']){const th=document.createElement('th');th.textContent=t;tr.append(th)}table.append(tr);
 for(const e of [...(l?.entries||[])].reverse()){const row=document.createElement('tr');for(const t of [e.quest+' / '+e.round,e.hero||'Party',[e.source,e.cardId,e.detail].filter(Boolean).join(' · '),(e.delta>0?'+':'')+e.delta,e.balance]){const td=document.createElement('td');td.textContent=String(t);td.style.cssText='padding:6px;border-top:1px solid #655b48';row.append(td)}table.append(row)}
 const close=document.createElement('button');close.textContent='Close';close.onclick=()=>d.close();d.append(title,note,table,close);d.onclose=()=>d.remove();document.body.append(d);d.showModal()
}
function button(){
 for(const id of ['gold','invGold']){const el=document.getElementById(id);if(!el||el.dataset.ledger1067)continue;el.dataset.ledger1067='1';const b=document.createElement('button');b.type='button';b.textContent='Gold Ledger';b.style.cssText='margin-left:6px;font-size:11px;padding:4px 6px';b.onclick=showLedger;el.insertAdjacentElement('afterend',b)}
}
function chooseTrail(cards,severity){
 const n=severity<=4?2:3,a=cards.slice(0,n),expected=a.map(keyOf);
 if(!a.length)return Promise.resolve({expected,order:[]});
 return new Promise(resolve=>{
  const d=document.createElement('dialog');dialog=d;d.style.cssText='width:min(90vw,520px);background:#20282a;color:#f4ead4;border:1px solid #b99d6b;padding:18px';
  const title=document.createElement('h2');title.textContent=severity<=4?'Hidden Trail — put one card on the bottom':'Hidden Trail — reorder the top cards';
  const desc=document.createElement('p');desc.textContent=severity<=4?'Select the card to move to the bottom of the Encounter deck.':'Use the arrow buttons to arrange the cards, top of deck first.';
  const rows=document.createElement('div');let order=a.map((_,i)=>i),bottom=null;
  const ok=document.createElement('button');ok.textContent='Confirm';ok.disabled=severity<=4;
  function refresh(){rows.replaceChildren();order.forEach((idx,i)=>{let line=document.createElement('div');line.style.cssText='display:flex;align-items:center;gap:8px;padding:8px;border:1px solid #655b48;margin:4px 0';let name=document.createElement('span');name.style.flex='1';name.textContent=(i+1)+'. '+a[idx].name+' ('+keyOf(a[idx])+')';line.append(name);if(severity<=4){const b=document.createElement('button');b.textContent=bottom===idx?'Selected':'Put on bottom';b.onclick=()=>{bottom=idx;ok.disabled=false;refresh()};line.append(b)}else for(const step of [-1,1]){const b=document.createElement('button');b.textContent=step===-1?'↑':'↓';b.disabled=i+step<0||i+step>=order.length;b.onclick=()=>{[order[i],order[i+step]]=[order[i+step],order[i]];refresh()};line.append(b)}rows.append(line)})}
  let finished=false;const finish=v=>{if(finished)return;finished=true;d.close();d.remove();dialog=null;resolve(v)};
  ok.onclick=()=>finish({expected,order,bottom});const cancel=document.createElement('button');cancel.textContent='Cancel';cancel.onclick=()=>finish(null);d.oncancel=e=>{e.preventDefault();finish(null)};
  d.append(title,desc,rows,ok,cancel);refresh();document.body.append(d);d.showModal()
 })
}
function install(){
 if(installed||!globalThis.ascHotfix1067)return;installed=true;const R=globalThis.ascHotfix1067;
 const priorRender=window.render;window.render=function(){localLedger();const out=priorRender.apply(this,arguments);button();return out};
 const priorLog=window.log;window.log=function(message){const out=priorLog.apply(this,arguments);localLedger();return out};
 const oldSetup=window.q002SetupCaravan;window.q002SetupCaravan=function(t,x,y){if(online())return;if(g?.campaign?.currentQuest==='Q002'&&t?.id==='L047'){const result=R.caravan(g,x+','+y,partyHeroes().length);if(result.changed)log('Q002 SETUP: 2 Wagons, 3 Supply each, '+result.spawned+' Enemies.');checkQ002Objective();return result}return oldSetup.apply(this,arguments)};
 const priorReceive=mpHandleMessage;mpHandleMessage=function(m){const out=priorReceive.apply(this,arguments);if(m?.room===mpRoom&&g){const packet=m.type==='RESOURCE_STATE'?m.data:m.data?.resource;const l=packet?.resources?.goldLedger1067,seq=Number(packet?.seq??-1);if(l&&seq>=ledgerSeq){ledgerSeq=seq;g.goldLedger1067=l}if(['ADVENTURE_START','ADVENTURE_RESUME','ROOM_STATE'].includes(m.type))ledgerSeq=-1}return out};
 const before=window.resolveEnc;window.resolveEnc=async function(){
  const p=typeof pEnc!=='undefined'?pEnc:null;
  if(p?.truePaths33621?.chosen===null){log('Choose which True Paths roll to keep first.');return false}
  if(p?.card?.id!=='EN028'){
   if(online()||!p?.card)return before.apply(this,arguments);
   localLedger();const previous=ledgerContext1069;ledgerContext1069={source:'Encounter reward / cost',hero:p.origin?.hero||controlledHero(),cardId:p.card.id,detail:p.card.name};
   try{return await before.apply(this,arguments)}finally{localLedger();ledgerContext1069=previous}
  }
  if(hiddenBusy||p.roomWaiting3305||p.goblinSignalSearch1061&&(!online()||!mpJoinReady))return false;
  if(online()&&(!p.roomAuthority3305||p.roomHero3300!==mpRole))return false;
  hiddenBusy=true;try{
   const severity=Number(p.severity??p.roll),choice=severity>=3&&severity<=6?await chooseTrail(g.encDeck||[],severity):null;
   if(severity>=3&&severity<=6&&!choice)return false;
   if(pEnc!==p)return false;
   if(online()){
    const ack=await window.ascExplorationCommand33615('ENCOUNTER_RESOLVE',{hiddenTrail1067:choice,encounterSerial33621:p.encounterSerial33621},true);
    if(!ack||ack.rejected){if(ack?.exploration)window.ascExplorationApply33615?.(ack.exploration,'hidden-trail-rejected');log(ack?.reason||'Hidden Trail did not resolve; try again.');return false}
    if(ack.exploration)window.ascExplorationApply33615?.(ack.exploration,'hidden-trail-ack');
   }else{
    const result=R.hiddenTrail(g,severity,choice);if(result.error){log(result.error);return false}
    (g.encDiscard??=[]).push(p.card);const k=p.firstVisitTileKey||(p.source==='First Visit'&&p.origin?p.origin.x+','+p.origin.y:null);if(k&&g.tiles[k]){g.tiles[k].visited=true;globalThis.ascFirstVisit1061?.finish?.(g,k)}
    pEnc=null;document.getElementById('encPanel')?.classList.add('hidden');
   }
   log('Hidden Trail resolved.');render();mpScheduleState();return true
  }finally{hiddenBusy=false}
 };
 const award=window.encAward320;if(typeof award==='function')window.encAward320=function(active){
  if(online()||!active?.id)return award.apply(this,arguments);
  localLedger();const previous=ledgerContext1069;ledgerContext1069={source:'Encounter reward',hero:controlledHero(),cardId:active.id,detail:active.name};
  try{return award.apply(this,arguments)}finally{localLedger();ledgerContext1069=previous}
 };
 const b=document.getElementById('resolveEnc');if(b)b.onclick=()=>window.resolveEnc();
 button()
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',loadRules,{once:true});else loadRules();
})();
