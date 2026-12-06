(()=>{
 'use strict';
 const rules=window.ascScoutCompass1061;
 const phoneViewport=window.matchMedia('(max-width:760px),(max-height:500px) and (max-width:950px)');
 let roomState=null,settling=false;
 const inRoom=()=>mpMode==='remote'&&!!mpRoom;
 const hero=()=>inRoom()?mpRole:controlledHero();

 function localBlocked(game,owner){
  return !!(pLoc||pSearch||pEnc||window.ascFirstVisit1061?.blocking(game,owner)||
   window.ascHealingSummonsRules33627?.hasPending(game,owner)||
   window.ascHealingSummonsRules33627?.passiveChoices(game,owner).length||
   window.ascAldricDrivingAssault1061?.current(game,owner)||window.ascGarrukRampage1061?.current(game,owner));
 }

 function active(){
  if(!g||g.phase!=='Hero Phase'||g.campaign?.downtime)return null;
  const owner=hero();
  if(!inRoom())return rules.view(rules.ready(g,owner,localBlocked(g,owner)));
  return roomState?.room===mpRoom&&roomState.round===Number(g.round)?roomState.offers?.[owner]??null:null;
 }

 function sync(offers,round){
  if(offers&&inRoom())roomState={room:mpRoom,round:Number(round),offers};
 }

 async function settle(offer,choice){
  if(settling||active()?.id!==offer.id)return;
  const command={offerId:offer.id,choice};
  settling=true;paint();
  try{
   let result;
   if(inRoom()){
    const ack=await window.ascExplorationCommand33615(rules.op,command,true);
    if(ack?.exploration)window.ascExplorationApply33615(ack.exploration,'pathfinder');
    if(!ack||ack.rejected){log(ack?.reason||'The Scout’s Compass choice did not reach the room.');return;}
    result=ack.result;
   }else result=rules.resolve(g,offer.hero,command,{blocked:localBlocked(g,offer.hero)});
   if(result?.error)log(result.error);
   else if(result?.choice==='leave')log('Pathfinder leaves the Encounter card on top.');
   else if(result?.choice==='bottom')log('Pathfinder puts the Encounter card on the bottom.');
   else if(result?.choice==='stale')log('The Encounter Deck changed after the Pathfinder look.');
  }finally{settling=false;render();mpScheduleState();}
 }

 function paint(){
  const actions=document.getElementById('attack')?.parentElement;
  const phone=phoneViewport.matches&&document.getElementById('phonePartyTurn1079');
  const anchor=phone||actions;
  if(!anchor)return;
  const offer=active();
  let panel=document.getElementById('scoutCompassPathfinder1061');
  if(!offer){panel?.remove();return;}
  if(!panel){
   panel=document.createElement('section');panel.id='scoutCompassPathfinder1061';panel.className='notice';
   panel.setAttribute('aria-label','Scout’s Compass — Pathfinder');
   panel.style.cssText='display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:6px 0';
  }
  panel.classList.toggle('phonePathfinder1061',!!phone);
  if(panel.previousElementSibling!==anchor)anchor.after(panel);
  const connected=!inRoom()||mpConnected()&&mpJoinReady;
  const value=offer[rules.privateKey],card=inRoom()?value:value?.card;
  const signature=JSON.stringify([offer.id,offer.stage,card?.id??card,settling,connected]);
  if(panel.dataset.renderSignature===signature)return;
  panel.dataset.renderSignature=signature;
  panel.replaceChildren();
  const heading=document.createElement('strong');heading.textContent='Scout’s Compass — Pathfinder';panel.append(heading);
  if(offer.stage==='peek'){
   if(!card)return;
   const title=document.createElement('span');title.dataset.pathfinderCard='';
   title.textContent=typeof card==='string'?card:`${card.name||card.id} (${card.id})`;panel.append(title);
   if(card.name){
    const details=document.createElement('details'),label=document.createElement('summary');
    label.textContent='Encounter rules';details.append(label);
    const descriptions={Type:card.type,Trigger:card.trigger,'Severity 1–2':card.a,'Severity 3–4':card.b,
     'Severity 5–6':card.c,'Severity 7+':card.d,Reward:card.reward,Failure:card.failure,Scaling:card.scaling};
    for(const [name,text] of Object.entries(descriptions)){
     if(!text)continue;
     const description=document.createElement('div');description.textContent=`${name} — ${text}`;details.append(description);
    }
    panel.append(details);
   }
  }
  const options=offer.stage==='peek'?[['leave','Leave on top'],['bottom','Put on bottom']]:
   [['peek','Look at top Encounter card'],['skip','Skip Pathfinder']];
  for(const [choice,label] of options){
   const button=document.createElement('button');button.type='button';button.dataset.pathfinderChoice=choice;
   button.textContent=label;button.disabled=settling||!connected;
   button.onclick=()=>settle(offer,choice);panel.append(button);
  }
 }

 function install(){
  const busyBefore=window.busy;
  window.busy=function(){return !!active()||busyBefore.apply(this,arguments);};
  for(const name of ['passHero32521','endTurn']){
   const before=window[name];
   if(typeof before!=='function')continue;
   window[name]=function(){
    if(active()){log('Finish the Scout’s Compass choice first.');return false;}
    return before.apply(this,arguments);
   };
  }
  const renderBefore=window.render;
  window.render=function(){const result=renderBefore.apply(this,arguments);paint();return result;};
  phoneViewport.addEventListener('change',paint);
  paint();
 }
 window.ascScoutCompassRuntime1061={sync,pending:()=>!!active()};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
})();
