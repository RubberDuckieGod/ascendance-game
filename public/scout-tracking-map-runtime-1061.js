(function(){
 'use strict';
 const itemName='Scout Tracking Map';
 const directions={N:'North',E:'East',S:'South',W:'West'};
 let local=null,roomChoice=null,orderingToken=null;
 const rules=()=>window.ascScoutTrackingMapRules1061;
 const boundRoom=()=>mpMode==='remote'&&!!mpRoom;
 const activeLocal=()=>local?.game===g?local:null;
 const activeRoom=()=>boundRoom()&&roomChoice?.room===mpRoom?roomChoice:null;
 const pending=()=>!!(activeLocal()||activeRoom());
 const scope=()=>JSON.stringify([g.campaign?.instanceId32537,g.campaign?.currentQuest||g.scenario,
  g.questTransitionAuthority33626?.epoch??g.campaign?.questAttempt??g.campaign?.attempt??0]);
 const positionMatches=choice=>{
  const here=heroPos(choice.hero);
  return here.x===choice.origin.x&&here.y===choice.origin.y;
 };
 const legalOn=(tile,origin,direction)=>legal(tile,origin).some(option=>option.dir===direction);
 const report=message=>{if(message)log(message);return false};
 const cardDescriptions=cards=>cards.map(card=>({id:card.id,name:card.name}));
 const paidCopy=()=>Array.isArray(g.lootDiscard)&&g.lootDiscard.includes('LT076');

 function clearPanel(owner){
  const panel=$('#locDraw');
  if(!panel?.dataset.scoutTrackingMap||owner&&panel.dataset.scoutTrackingMap!==owner)return;
  delete panel.dataset.scoutTrackingMap;
  panel.classList.add('hidden');
  $('#placements').replaceChildren();
 }

 function panelFor(owner,instructions){
  const panel=$('#locDraw');
  if(!panel)return null;
  placeExploreDrawPanel();
  panel.dataset.scoutTrackingMap=owner;
  panel.classList.remove('hidden');
  $('#locName').textContent=itemName;
  $('#placeInfo').textContent=instructions;
  $('#locSkipped').textContent='';
  const controls=$('#placements');
  controls.replaceChildren();
  return controls;
 }

 function button(controls,label,attribute,value,callback,disabled=false){
  const el=document.createElement('button');
  el.type='button';
  el.textContent=label;
  el.setAttribute(attribute,value);
  el.disabled=disabled;
  el.onclick=callback;
  controls.appendChild(el);
 }

 function showEdges(choice){
  const controls=panelFor('edge','Choose an open edge to Explore.');
  if(!controls)return;
  for(const direction of scoutKitDirections1061(choice.origin))
   button(controls,`Choose ${directions[direction]}`,'data-scout-tracking-map-direction',direction,()=>begin(choice,direction));
  button(controls,'Cancel','data-scout-tracking-map-cancel','',()=>{
   if(activeLocal()!==choice)return;
   local=null;
   clearPanel('edge');
   render();
  });
 }

 function showOrder(owner,options,callback,disabled=false){
  const controls=panelFor(owner,'Return both cards to the top of the Location deck in your chosen order.');
  if(!controls)return;
  const list=document.createElement('ol');
  list.dataset.scoutTrackingMapCards='';
  for(const tile of options){
   const row=document.createElement('li');
   row.textContent=`${tile.id} — ${tile.name}`;
   list.appendChild(row);
  }
  $('#placeInfo').appendChild(list);
  button(controls,'Keep order','data-scout-tracking-map-order','keep',()=>callback(false),disabled);
  button(controls,'Reverse order','data-scout-tracking-map-order','reverse',()=>callback(true),disabled);
 }

 function matchingTop(options){
  const top=rules().topTwo(g);
  return !!top&&top.every((card,index)=>card.id===options[index]?.id);
 }

 function canResume(choice){
  return choice.scope===scope()&&choice.round===g.round&&g.phase==='Hero Phase'&&
   !g.campaign?.downtime&&!g.campaign?.campaignEnded&&choice.hero===controlledHero()&&isPartyHero(choice.hero)&&
   !heroDefeated(choice.hero)&&!g.passedHeroes32521?.[choice.hero]&&positionMatches(choice)&&
   !pLoc&&!pSearch&&!pEnc&&paidCopy()&&
   scoutKitDirections1061(choice.origin).includes(choice.direction)&&matchingTop(choice.options);
 }

 function chooseLocalOrder(choice,reverse){
  if(activeLocal()!==choice||boundRoom()||typeof reverse!=='boolean')return false;
  if(!canResume(choice)){
   local=null;
   clearPanel('solo-order');
   render();
   return report('The paid Scout Tracking Map Explore no longer matches this turn and Location deck.');
  }
  const {hero,origin,direction}=choice;
  const proposed=g.pool.slice();
  if(reverse)[proposed[0],proposed[1]]=[proposed[1],proposed[0]];
  const drawIndex=proposed.findIndex(tile=>legalOn(tile,origin,direction));
  if(drawIndex<0)return report('No Location fits through that edge.');
  if(!rules().order(g,choice.options,reverse))return false;

  const drawn=g.pool.splice(0,drawIndex+1);
  pLoc=drawn.pop();
  skipLoc=drawn;
  pLoc.scoutTrackingMapDirection1061=direction;
  g.pendingExploreHero3257=hero;
  local=null;
  clearPanel('solo-order');
  log(`SCOUT TRACKING MAP: ${heroDisplayName(hero)} ${reverse?'reverses':'keeps'} the top two Locations before Exploring.`);
  showScoutKitPlacement1061(origin);
  window.ascOfferExplorerCompass3304?.(hero,origin,direction);
  if(pLoc)pLoc.scoutTrackingMapDirection1061=direction;
  render();
  mpScheduleState();
  return true;
 }

 async function begin(choice,direction){
  if(activeLocal()!==choice)return false;
  const {hero,itemKey,origin}=choice;
  const issue=scoutKitExploreIssue1061(hero,itemName);
  if(issue||choice.scope!==scope()||choice.round!==g.round||!positionMatches(choice)||
     !scoutKitDirections1061(origin).includes(direction)||!rules().held(g,hero,itemKey)){
   local=null;
   clearPanel('edge');
   render();
   return report(issue||'Choose an available Explore edge with your held Scout Tracking Map.');
  }

  if(boundRoom()){
   clearPanel('edge');
   try{return !!await window.ascStartRoomTrackingMap1061?.(hero,itemKey,direction)}
   finally{if(activeLocal()===choice)local=null;render()}
  }

  const options=rules().topTwo(g);
  if(!options)return report('Scout Tracking Map requires two ordinary Locations on top of the deck.');
  if(!g.pool.some(tile=>legalOn(tile,origin,direction)))return report('No Location fits through that edge.');
  if(g.lootDiscard!=null&&!Array.isArray(g.lootDiscard))return report('The Scout Tracking Map discard is unavailable.');

  const paid={...choice,direction,options,stage:'order'};
  local=paid;
  if(spendHeroActions(hero,1)===false){
   local=choice;
   return false;
  }
  rules().discard(g,hero,itemKey);
  g.difficultPrepared=false;
  const body=window.ascStatusRules33627?.body(g,hero);
  if(body)body.difficultPrepared=false;
  render();
  showOrder('solo-order',options,reverse=>chooseLocalOrder(paid,reverse));
  mpScheduleState();
  return true;
 }

 function use(hero,itemKey){
  if(!g||pending()||!rules()?.held(g,hero,itemKey))return false;
  if(scoutKitLocalOffer1061()||window.ascRoomScoutKitPending1061?.()||window.ascTomeOffer1061?.())
   return report('Finish the current action before using Scout Tracking Map.');
  const issue=scoutKitExploreIssue1061(hero,itemName);
  if(issue)return report(issue);
  const origin={...heroPos(hero)},edges=scoutKitDirections1061(origin);
  if(!edges.length)return report('There is no open edge to Explore.');
  const choice={game:g,stage:'edge',hero,origin,itemKey,scope:scope(),round:g.round};
  local=choice;
  closeInventory();
  render();
  showEdges(choice);
  return true;
 }

 function save(){
  const choice=activeLocal();
  if(boundRoom()||choice?.stage!=='order'||!paidCopy())return null;
  const {hero,origin,round,direction,options}=choice;
  return {hero,origin:{...origin},round,direction,scope:choice.scope,options:cardDescriptions(options)};
 }

 function restore(saved){
  if(boundRoom()){
   if(local?.stage==='order')local=null;
   clearPanel('solo-order');
   return false;
  }
  local=null;
  clearPanel('edge');
  clearPanel('solo-order');
  if(!saved||!Array.isArray(saved.options)||saved.options.length!==2||
     !saved.origin||!Number.isSafeInteger(saved.origin.x)||!Number.isSafeInteger(saved.origin.y))return false;
  const {hero,origin,round,direction}=saved;
  const choice={game:g,stage:'order',hero,origin:{...origin},round,direction,scope:saved.scope,options:saved.options};
  if(!canResume(choice))return false;
  choice.options=rules().topTwo(g);
  local=choice;
  showOrder('solo-order',choice.options,reverse=>chooseLocalOrder(choice,reverse));
  return true;
 }

 function roomOffer(offer){
  if(!boundRoom()||typeof offer?.token!=='string'||!offer.token||!Array.isArray(offer.options)||offer.options.length!==2)return false;
  local=null;
  const {token}=offer;
  roomChoice={room:mpRoom,token,options:cardDescriptions(offer.options)};
  const choose=async reverse=>{
   if(activeRoom()?.token!==token||orderingToken!==null)return false;
   orderingToken=token;
   showOrder('room-order',offer.options,choose,true);
   try{return !!await window.ascOrderRoomTrackingMap1061?.(token,reverse)}
   finally{
    if(orderingToken===token)orderingToken=null;
    if(activeRoom()?.token===token)roomOffer(offer);
   }
  };
  showOrder('room-order',roomChoice.options,choose,orderingToken===token);
  return true;
 }

 function clearRoomOffer(){
  roomChoice=null;
  orderingToken=null;
  clearPanel('room-order');
 }

 window.ascScoutTrackingMapRuntime1061=Object.freeze({use,pending,save,restore,roomOffer,clearRoomOffer});
})();
