// Blight Spores uses the existing authored damage/reaction pipeline, staged in an
// isolated game clone. A connected room commits the complete outcome once.
(()=>{
'use strict';
const clone=value=>JSON.parse(JSON.stringify(value));
const rules=()=>window.ascBlightEncounterRules33624;
// The solo lobby updates the mode control without opening a connection. A
// persisted remote prompt still requires its room after a disconnect.
const remote=()=>pEnc?.roomAuthority3305===true||(typeof mpMode!=='undefined'&&mpMode==='remote'&&(mpConnected()||document.querySelector('#mpMode')?.value!=='local'));
let busy=false,installed=false;
const bystanderWaiters=new Map(),answeredBystanderOffers=new Map(),pendingBystanderOffers=new Set();
function fail(message){log(`Blight Spores: ${message}`);if(typeof showLootNotice==='function')showLootNotice('Blight Spores not resolved',message);return {error:message}}
function heroOf(p){return p.roomHero3300||p.hero||p.origin?.hero||controlledHero()}
function body(game,h){return h==='Aldric'?game:h==='Lyra'?game.lyra:h==='Seraphine'?game.seraphine:game.heroRuntimeStates?.[h]||game.extraHeroes?.[h]}
async function chooseBlightDiscard(p){
 const {plan}=rules().preview(g,p,{});
 if(!plan||plan.cureIgnored||plan.band!==0)return {};
 if(!plan.hand.length)return {noEffect:true};
 const hand=plan.hand.filter(card=>card.uid!=null&&String(card.uid));
 const copies=new Map(),numbered=new Map();
 for(const card of hand)copies.set(card.id,(copies.get(card.id)||0)+1);
 const options=hand.map(card=>{
  const copy=(numbered.get(card.id)||0)+1,total=copies.get(card.id);
  numbered.set(card.id,copy);
  return {id:`discard:${card.uid}`,label:card.name||card.id,
   description:total>1?`${card.id} · Copy ${copy} of ${total}`:card.id};
 });
 options.push({id:'no-effect',label:'Resolve without discarding'});
 const selected=await window.ascGameChoice.choose({title:'Blight Spores',message:'Choose one card to discard, or resolve without discarding.',
  options,cancelLabel:'Keep Encounter pending'});
 if(selected==null)return {cancelled:true};
 if(selected==='no-effect')return {noEffect:true};
 const card=hand.find(row=>`discard:${row.uid}`===selected);
 return card?{discardUid:String(card.uid)}:{error:'Choose one listed card or resolve without discarding.'};
}
function renderPlan(){
 const panel=document.querySelector('#encPanel');let note=document.querySelector('#blightSeverityNote33624');
 if(!pEnc||pEnc.card?.id!=='EN061'){note?.remove();return}
 const plan=rules()?.preview(g,pEnc,{}).plan;if(!plan||!panel)return;
 if(!note){note=document.createElement('div');note.id='blightSeverityNote33624';note.className='muted';note.style.marginTop='8px';panel.appendChild(note)}
 const band=['1–2','3–4','5–6','7+'][plan.band],text=pEnc.card[['a','b','c','d'][plan.band]]||'';
 const effect=document.querySelector('#encEffect');if(effect)effect.textContent=plan.cureIgnored?'Bloomward Tonic Formula ignores this Spore Hazard.':text;
 note.textContent=`Resolves the Severity ${band} effect.${plan.scaled?' Blight pressure makes the first Spore Hazard this Quest one band stronger.':''} Reward: 1 Moonleaf (Herb material).`;
}
function chooseBlightSurvival(){
 return window.ascGameChoice.confirm({title:'Too Angry to Fall',
  message:'Blight Spores would reduce Garruk to 0 Health. This Reaction leaves him at 1 Health.',
  acceptLabel:'Play Too Angry to Fall (1 Action)',declineLabel:'Decline Reaction'});
}
function stage(p,choice){
 const live=g,trial=clone(g),messages=[],connected=remote(),encounter=rules().preview(trial,p,choice).plan;
 const quiet=['render','renderInventory','mpScheduleState','mpSend','showLootNotice'];
 let lethal=null;
 function inTrial(work){
  const previous=g,saved=new Map(),applying=window.ascApplyingRoom33621,mode=typeof mpMode==='undefined'?undefined:mpMode;
  try{
   g=trial;window.ascApplyingRoom33621=true;if(mode!==undefined)mpMode='local';
   for(const key of quiet){saved.set(key,window[key]);window[key]=()=>{}}
   saved.set('log',window.log);window.log=message=>messages.push(String(message));
   return work();
  }finally{
   g=previous;if(mode!==undefined)mpMode=mode;window.ascApplyingRoom33621=applying;
   for(const [key,value]of saved)window[key]=value;
  }
 }
 function complete(result){
  for(const key of ['roomAuthority3300','resourceAuthority3310','heroAuthority3303','explorationAuthority3305','campaignAuthority3321','combatAuthority3301','phaseAuthority3311']){
   if(Object.hasOwn(live,key))trial[key]=clone(live[key]);else delete trial[key];
  }
  return result?.error||result?.ok===false?{error:result.error||result.reason||'The encounter could not be resolved.'}:{trial,result,messages};
 }
 function damage(h,n,unavoidable){
  const st=body(trial,h),before=Number(st?.hp||0);if(!st)return 0;
  const dealt=()=>Math.max(0,before-Number(st.hp||0));
  if(unavoidable){
   st.hp=Math.max(0,before-Number(n||0));log(`Blight Spores Hazard: ${heroDisplayName(h)} suffers ${dealt()} unavoidable damage.`);
   handleHeroZero(h);
   window.ascHeroRuntime3362?.afterDamage?.(h,dealt(),'Blight Spores Hazard — unavoidable damage');
  }else if(h==='Garruk'){
   const A=window.ascTooAngryToFall1061;
   const bystander=connected&&encounter?.actor!==h;
   const deferDefeat=(loss,settle)=>{
    const card=A.option(trial);if(!card)return false;
    lethal={cardUid:card.uid,lossId:encounter.token,before:loss.before,damage:loss.damage,bystander};
    lethal.resume=answer=>{
     const choose=()=>answer?.cardUid===card.uid?card.uid:null;
     settle(A.decideAtLethalDamage(trial,{sourceId:'EN061',lossId:encounter.token,choose}));
     return dealt();
    };
    return true;
   };
   window.ascStatusRules33627.heroDamage(trial,h,n,{deferDefeat},amount=>damageHeroBy(h,amount,'Blight Spores Hazard'));
   if(lethal)return lethal;
  }else damageHeroBy(h,n,'Blight Spores Hazard');
  return dealt();
 }
 try{
  const result=inTrial(()=>rules().apply(trial,p,choice,{log:message=>messages.push(String(message)),damage}));
  if(result.pending&&lethal){
   const {cardUid,lossId,before,damage,bystander}=lethal;
   return {proof:{cardUid,lossId,before,damage},bystander,resume:answer=>complete(inTrial(()=>result.resume(answer)))};
  }
  return complete(result);
 }catch(error){return {error:String(error?.message||error)}}
}
function requestBystander(base,choice,proof){
 const id=crypto.randomUUID();
 return new Promise(resolve=>{
  const timer=setTimeout(()=>{bystanderWaiters.delete(id);resolve({error:'Waiting for Garruk’s owner. Reopen the Encounter to resume.'});},60000);
  bystanderWaiters.set(id,answer=>{clearTimeout(timer);resolve(answer)});
  mpSend('BLIGHT_GARRUK_CHOICE_REQUEST1061',{...base,id,blightChoice:choice,proof});
 });
}
function receiveBystander(message){
 if(message?.room!==mpRoom||message.from!=='SERVER')return false;
 const data=message.data||{};
 if(message.type==='BLIGHT_GARRUK_CHOICE_RESULT1061'){
  const reply=bystanderWaiters.get(data.id);
  if(reply){bystanderWaiters.delete(data.id);reply(data)}
  return true;
 }
 if(message.type!=='BLIGHT_GARRUK_CHOICE_OFFER1061'||controlledHero()!=='Garruk')return false;
 const {challenge}=data,room=message.room;
 if(!challenge||pendingBystanderOffers.has(challenge))return true;
 pendingBystanderOffers.add(challenge);
 queueMicrotask(async()=>{
  try{
   if(mpRoom!==room||controlledHero()!=='Garruk')return;
   if(!answeredBystanderOffers.has(challenge)){
    const accept=await chooseBlightSurvival();
    if(mpRoom!==room||controlledHero()!=='Garruk')return;
    answeredBystanderOffers.set(challenge,accept);
    while(answeredBystanderOffers.size>16)answeredBystanderOffers.delete(answeredBystanderOffers.keys().next().value);
   }
   if(mpConnected()&&mpJoinReady)mpSend('BLIGHT_GARRUK_CHOICE_RESPONSE1061',{challenge,accept:answeredBystanderOffers.get(challenge)});
  }catch(error){
   log(`Blight Spores: ${error.message}`);
  }finally{pendingBystanderOffers.delete(challenge)}
 });
 return true;
}
function applyPacket(packet){
 const applying=window.ascApplyingRoom33621;window.ascApplyingRoom33621=true;
 try{
  if(packet.state)window.mpHandleMessage({type:'STATE',room:mpRoom,from:'SERVER',data:packet.state});
  if(packet.resource)window.mpHandleMessage({type:'RESOURCE_STATE',room:mpRoom,from:'SERVER',data:packet.resource});
  if(packet.heroState)window.mpHandleMessage({type:'HERO_STATE',room:mpRoom,from:'SERVER',data:packet.heroState});
  if(packet.exploration)window.ascExplorationApply33615?.(packet.exploration,'blight-encounter-result');
  window.ascResourceLedger33621?.rebase?.();window.ascHeroLedger33621?.rebase?.('blight-encounter-result');
 }finally{window.ascApplyingRoom33621=applying}
}
function resolutionFrame(game,pending){
 const plan=rules().preview(game,pending,{}).plan;
 if(!plan)return null;
 return JSON.stringify([plan.token,game.round,game.phase,plan.actor,plan.originKey,
  plan.rawSeverity,plan.band,plan.cureIgnored,pending.source,pending.firstVisitTileKey]);
}
function commandBase(pending){
 return {encounterSerial33621:pending.encounterSerial33621||g.mechanics33621?.encounterSerial,
  baseExploreSeq:window.ascendance3305?.().exploreSeq,baseResourceSeq:window.ascendance3312?.().resourceSeq,
  baseHeroSeq:window.ascendance3303?.().heroSeq};
}
async function resolve(){
 if(busy)return {pending:true};if(!pEnc||pEnc.card?.id!=='EN061')return null;
 if(!rules()?.apply)return fail('Rules are still loading. Try again.');
 const live=g,initial=pEnc,hero=heroOf(initial),hosted=remote(),room=hosted?mpRoom:null,socket=hosted?mpSocket:null;
 if(hosted&&(!room||!mpConnected()||!mpJoinReady||mpRole!==hero))return fail('Reconnect as the resolving Hero before resolving this Encounter.');
 const frame=resolutionFrame(live,initial);
 if(!frame)return fail('Blight Spores is no longer pending for this Hero.');
 const current=()=>remote()===hosted&&pEnc?.card?.id==='EN061'&&heroOf(pEnc)===hero&&resolutionFrame(g,pEnc)===frame&&
  (hosted?mpRoom===room&&mpSocket===socket&&mpRole===hero&&mpConnected()&&mpJoinReady:g===live&&pEnc===initial);
 busy=true;
 try{
  const choice=await chooseBlightDiscard(initial);
  if(choice.cancelled||!current())return {cancelled:true};
  if(choice.error)return fail(choice.error);
  let pending=pEnc;
  const base=commandBase(pending);
  let staged=stage(pending,choice);if(staged.error)return fail(staged.error);
  let approval=null;
  if(staged.proof){
   const answer=staged.bystander?await requestBystander(base,choice,staged.proof):
    {cardUid:await chooseBlightSurvival()?staged.proof.cardUid:null};
   if(answer.error)return fail(answer.error);
   if(!current()||rules().token(g,pEnc)!==staged.proof.lossId)
    return fail('The pending Encounter changed while Garruk answered.');
   // A room snapshot may replace both objects without changing the staged hit.
   // Keep the exact original proof and reject a newer authority version.
   if(hosted){
    const latest=commandBase(pEnc);
    if(Object.keys(base).some(key=>base[key]!==latest[key]))
     return fail('The room state changed while Garruk answered. Review the Encounter and resolve it again.');
    pending=pEnc;
   }
   approval=answer.challenge||null;
   staged=staged.resume(answer);
   if(staged.error)return fail(staged.error);
  }
  if(remote()){
   const ack=await window.ascExplorationCommand33615('ENCOUNTER_RESOLVE',{...base,blightChoice:choice,blightOutcome:{game:staged.trial},blightGarrukApproval1061:approval},true);
   if(ack)applyPacket(ack);
   if(!ack||ack.rejected){if(!ack){mpSend('REQUEST_STATE',{});mpSend('REQUEST_EXPLORATION_STATE',{})}return fail(ack?.reason||'Connection timed out. Reconnect to confirm the saved result.');}
  }else{
   g=staged.trial;g.encDiscard??=[];g.encDiscard.push(clone(pending.card));
   const key=pending.firstVisitTileKey||pending.origin?.firstVisitTileKey;if(key&&g.tiles?.[key])g.tiles[key].visited=true;
  }
  if(pEnc===pending)pEnc=null;
  document.querySelector('#encPanel')?.classList.add('hidden');
  for(const message of staged.messages)log(message);
  log(`Encounter resolved: EN061 Blight Spores — ${pending.card[['a','b','c','d'][staged.result?.plan?.band]]||pending.text||''}`);
  render();if(!remote())mpScheduleState();return staged.result;
 }finally{busy=false;render()}
}
function install(){
 if(installed)return;if(!rules()?.apply||!window.ascMechanics33621||typeof window.resolveEnc!=='function'){setTimeout(install,25);return}
 installed=true;
 const receive=window.mpHandleMessage;
 window.mpHandleMessage=function(message){if(!receiveBystander(message))return receive.apply(this,arguments)};
 const before=window.resolveEnc;
 window.resolveEnc=function(){return pEnc?.card?.id==='EN061'?resolve():before.apply(this,arguments)};
 const button=document.querySelector('#resolveEnc');if(button)button.onclick=()=>window.resolveEnc();
 const renderBefore=window.render;window.render=function(){const out=renderBefore.apply(this,arguments);renderPlan();return out};
 window.ascBlightEncounter33624={pending:()=>busy,stage,resolve,rules:rules()};
}
install();
})();
