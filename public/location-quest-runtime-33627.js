// Visible one-time Reveal state and Q003's authoritative, persistent armory action.
(()=>{
'use strict';
const R=window.ascLocationQuestRules33627;
let installed=false,pending=false,q001Pending=false,q002Pending=false,beaconPending=false,tracked=null,lastGame=null;
const portraitChoice=new Map();
const remote=()=>typeof mpMode!=='undefined'&&mpMode==='remote'&&typeof mpRoom!=='undefined'&&!!mpRoom;
const roomReady=()=>typeof mpConnected==='function'&&mpConnected()&&typeof mpJoinReady!=='undefined'&&mpJoinReady;
const q001Actions=[['q001Villager','villager'],['q001Fire','fire']];
function itemText(q){const reward=q?.armoryReward33627,def=reward&&equipmentById(reward.item);return reward?`${reward.item} — ${def?.name||reward.name||reward.item}`:''}
function q001RoomAvailability(h,kind){
 const turn=window.ascRoomTurn33618?.state?.();
 if(q001Pending)return {reason:'Waiting for the room to confirm your Action.'};
 if(!R.q001Active(g))return {reason:'This Stonebrook objective is unavailable.'};
 if(!roomReady()||!turn||!mpCanControl(h))return {reason:'Reconnect as your Hero to help Stonebrook.'};
 if(turn.resolving||turn.phase!=='Hero Phase')return {reason:'Wait for the next Hero Phase.'};
 if(heroDefeated(h))return {reason:'Your Hero must be standing to take this Action.'};
 if(turn.passed?.[h])return {reason:'Your turn is complete. Held Actions are reserved for Reactions.'};
 if(turn.turnHero!==h)return {reason:turn.turnHero?`Wait for ${heroDisplayName(turn.turnHero)} to finish their turn.`:'Choose Start My Turn to help Stonebrook.'};
 if(pLoc)return {reason:'Place the revealed Location first.'};
 if(pSearch)return {reason:'Finish the pending Search first.'};
 if(pEnc)return {reason:'Resolve the pending Travel Encounter first.'};
 const resources=g.partyResourceSources1058;
 const witness=resources?.scope===window.ascPartyResources1058?.scope(g)&&resources?.witness;
 if(turn.pendingByHero?.[h]||window.ascPartyResourceExtras1058?.pending(g)||witness&&!witness.resolved)
  return {reason:'Resolve the pending effect first.'};
 return R.q001ObjectiveEligibility(g,h,kind);
}
function renderQ001Controls(){
 const current=typeof g!=='undefined'&&g?.campaign?.currentQuest==='Q001'&&remote();
 let help=document.getElementById('q001ObjectiveHelp33627');
 if(!current){
  if(help&&!help.hidden){
   help.hidden=true;
   for(const [id] of q001Actions){const b=document.getElementById(id);b?.removeAttribute('aria-describedby');b?.removeAttribute('title')}
  }
  return;
 }
 const h=controlledHero(),buttons=q001Actions.map(([id,kind])=>({b:document.getElementById(id),kind,a:q001RoomAvailability(h,kind)}));
 if(buttons.some(({b})=>!b))return;
 if(!help){
  help=document.createElement('div');help.id='q001ObjectiveHelp33627';help.className='muted';help.setAttribute('role','status');
  for(const {kind} of buttons){
   const line=document.createElement('p');line.id=`q001ObjectiveHelp-${kind}`;line.hidden=true;help.append(line);
  }
  buttons[0].b.parentElement.before(help);
 }
 help.hidden=false;
 const descriptions=new Map();
 for(const {b,kind,a} of buttons){
  b.disabled=!a.ok;
  const title=a.ok?(kind==='fire'?'Spend 1 Action to remove one Fire Token.':'Spend 1 Action to rescue one Villager.'):a.reason;
  if(b.title!==title)b.title=title;
  const line=document.getElementById(`q001ObjectiveHelp-${kind}`);
  const shared=descriptions.get(a.reason);
  line.hidden=!!a.ok||!!shared;
  if(a.ok)b.removeAttribute('aria-describedby');
  else{
   if(!shared){
    descriptions.set(a.reason,line.id);
    if(line.textContent!==a.reason)line.textContent=a.reason;
   }
   b.setAttribute('aria-describedby',shared||line.id);
  }
 }
}
async function roomQ001Objective(kind){
 const h=controlledHero(),a=q001RoomAvailability(h,kind);
 if(!a.ok){if(!q001Pending)log(a.reason);renderQ001Controls();return false}
 q001Pending=true;renderQ001Controls();
 try{
  const result=await window.ascMechanics33621.command('Q001_OBJECTIVE_1065',{kind},h);
  if(!result||result.error)return false;
  // Acknowledgment arrives after the canonical STATE; evaluate victory from it, not a speculative local counter.
  window.checkQ001Objective?.();render();return true;
 }finally{q001Pending=false;renderQ001Controls()}
}
function q002EscortAvailability(allowPending=false){
 const h=controlledHero(),turn=window.ascRoomTurn33618?.state?.(),online=remote();
 if(q002Pending&&!allowPending)return {reason:'Waiting for the Wagon move to finish.'};
 if(!R.q002Active(g))return {reason:'The Merchant Caravan objective is unavailable.'};
 if(pLoc)return {reason:'Place the revealed Location before escorting a Wagon.'};
 if(pSearch)return {reason:'Finish the pending Search before escorting a Wagon.'};
 if(pEnc)return {reason:'Resolve the pending Travel Encounter before escorting a Wagon.'};
 if(window.ascFirstVisit1061?.blocking(g,h))return {reason:'Finish the current First Visit selection before escorting a Wagon.'};
 if(online&&(!roomReady()||!turn))return {reason:'Wait for the room to reconnect before escorting a Wagon.'};
 if(online&&turn.resolving)return {reason:'Wait for the next Hero Phase before escorting a Wagon.'};
 if(online&&turn.pendingByHero?.[h])return {reason:'Resolve your Hero’s pending effect before escorting a Wagon.'};
 const q=g.campaign.q002,wagons=q.wagons||[];
 if(!q.caravanRevealed&&!wagons.length)return {reason:'Reveal the Merchant Caravan to find the Wagons.'};
 const a=R.q002WagonEligibility(g,h,{turnHero:online?(turn.turnHero??null):h});
 return {...a,h,online};
}
function renderQ002Control(){
 const b=document.getElementById('q002MoveWagon');if(!b)return;
 let help=document.getElementById('q002EscortHelp33627');
 const current=typeof g!=='undefined'&&g?.campaign?.currentQuest==='Q002';
 if(!current){if(help)help.hidden=true;return}
 if(!help){
  help=document.createElement('p');help.id='q002EscortHelp33627';help.className='muted';help.setAttribute('role','status');
  b.parentElement.before(help);b.setAttribute('aria-describedby',help.id);
 }
 const a=q002EscortAvailability();
 const locations=[...new Set((g.campaign.q002?.wagons||[]).filter(w=>!w.rescued&&!w.destroyed&&w.supply>0).map(w=>g.tiles[`${w.x},${w.y}`]?.name).filter(Boolean))];
 b.disabled=!a.ok;
 b.title=a.ok?'Move one Wagon to a connected Location for 1 general Action. Your Hero stays here.':a.reason;
 const guidance=!a.ok&&locations.length?`${a.reason} Active Wagons: ${locations.join(', ')}.`:b.title;
 help.hidden=false;if(help.textContent!==guidance)help.textContent=guidance;
}
async function moveQ002(){
 const a=q002EscortAvailability();
 if(!a.ok){log(a.reason);renderQ002Control();return false}
 const {h,online,from}=a,round=g.round,room=mpRoom,scope=window.ascPartyResources1058.scope(g);
 q002Pending=true;renderQ002Control();
 try{
  const wagonId=a.wagons.length===1?String(a.wagons[0].id):await window.ascGameChoice.choose({
   title:'Choose a Wagon to escort',message:'Escorting a Wagon costs 1 general Action.',cancelLabel:'Cancel',
   options:a.wagons.map(w=>({id:String(w.id),label:`Wagon ${w.id}`,description:`${w.supply} Supply`}))});
  if(wagonId===null)return false;
  const to=a.destinations.length===1?a.destinations[0].key:await window.ascGameChoice.choose({
   title:'Choose a connected Location',cancelLabel:'Cancel',options:a.destinations.map(d=>({id:d.key,label:d.name}))});
  if(to===null)return false;
  const current=q002EscortAvailability(true);
  const wagon=current.wagons?.find(w=>String(w.id)===wagonId);
  if(!current.ok||current.h!==h||current.online!==online||current.from!==from||g.round!==round||mpRoom!==room||
     window.ascPartyResources1058.scope(g)!==scope||
     !wagon||!current.destinations.some(d=>d.key===to)){
   log(current.reason||'Wagon escort options changed. Choose again.');return false;
  }
  const args={wagonId:wagon.id,from,to};
  const result=online?await window.ascMechanics33621.command('Q002_MOVE_WAGON_1080',args,h):R.moveQ002Wagon(g,h,args,{turnHero:h});
  if(!result||result.error){if(!online&&result?.error)log(result.error);return false}
  if(!online){window.checkQ002Objective?.();render();mpScheduleState()}else render();
  return true;
 }finally{q002Pending=false;renderQ002Control()}
}
function installPortraitStyle(){
 if(document.getElementById('combatPortrait1065Style'))return;
 const style=document.createElement('style');style.id='combatPortrait1065Style';
 style.textContent='#combatHud32920 .combatPortrait32920{display:block!important;position:relative!important;min-width:0;isolation:isolate}#combatHud32920 .combatPortrait32920 .combatPortraitFallback32920{position:absolute!important;inset:0;display:grid;place-items:center;z-index:0}#combatHud32920 .combatPortrait32920 img{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;display:block;object-fit:cover!important;object-position:center 20%!important;z-index:1;margin:0!important}#combatHud32920 .combatPortrait32920 img[data-portrait-loaded1065="no"]{opacity:0}#combatHud32920 .combatPortrait32920 img[data-portrait-loaded1065="yes"]{opacity:1}';
 document.head.append(style);
}
function wirePortrait(img,urls){
 if(!img||!urls.length)return;
 const key=urls[0],known=portraitChoice.get(key);let index=known?Math.max(0,urls.indexOf(known)):0;
 img.removeAttribute('onerror');img.style.removeProperty('display');img.dataset.portraitLoaded1065='no';
 const attempt=()=>{if(index>=urls.length){img.dataset.portraitLoaded1065='no';return}const url=urls[index];img.onload=()=>{portraitChoice.set(key,url);img.dataset.portraitLoaded1065='yes'};img.onerror=()=>{index++;attempt()};if(img.getAttribute('src')!==url)img.src=url;else if(img.complete&&img.naturalWidth>0)img.onload();else if(img.complete&&img.naturalWidth===0)img.onerror()};
 attempt();
}
function refreshCombatPortraits(){
 const hud=document.getElementById('combatHud32920');if(!hud||typeof g==='undefined'||!g)return;
 const roster=partyHeroes(),heroCards=[...hud.querySelectorAll('.hero32920')];
 for(let i=0;i<heroCards.length;i++){const slug=String(roster[i]||'').toLowerCase();if(/^[a-z]+$/.test(slug))wirePortrait(heroCards[i].querySelector('img'),['/assets/'+slug+'.jpg','/assets/'+slug+'.png'])}
 const enemies=Object.values(g.tiles||{}).flatMap(t=>typeof livingEnemies==='function'?livingEnemies(t):(t.enemies||[]).filter(e=>Number(e.hp)>0));
 for(const [i,card] of [...hud.querySelectorAll('.enemy32920')].entries()){
  const id=R.enemyPortraitId(enemies[i],typeof ENEMY_WORKBOOK_320==='undefined'?{}:ENEMY_WORKBOOK_320);
  if(!id)continue;const root='/assets/enemy-'+id.toLowerCase();
  wirePortrait(card.querySelector('img'),[root+'.jpg',root+'.svg']);
 }
}
function renderRelayApproach(){
 const parent=document.getElementById('questObjectivePanel');
 if(!parent)return;
 const hero=controlledHero(),room=remote(),turn=window.ascRoomTurn33618?.state?.();
 const options=R.q027RelayOptions(g,hero,room?turn?.turnHero??null:hero);
 let panel=parent.querySelector('[data-q027-relay-approach]');
 if(!options){if(panel)panel.hidden=true;return;}
 if(!panel){panel=document.createElement('div');panel.dataset.q027RelayApproach='';parent.append(panel);}
 panel.hidden=false;panel.replaceChildren();
 const runtime=window.ascEncounterEffectsRuntime1070;
 const pending=!runtime||runtime.pending()||pLoc||pSearch||pEnc||room&&(!roomReady()||turn?.resolving);
 for(const [action,label] of [['clear','Clear Relay Vault Obstruction · 1 Action'],['bypass','Bypass with Deepdelver Survey Map']]){
  if(action==='bypass'&&!options.bypass)continue;
  const button=document.createElement('button');
  button.type='button';button.textContent=label;button.disabled=!!pending||!options.ready;
  button.onclick=()=>runtime.useRelayApproach(hero,{action,from:options.from,to:options.to});
  panel.append(button);
 }
}
function renderStatus(){
 renderQ001Controls();renderQ002Control();refreshCombatPortraits();
 if(typeof g==='undefined'||!g)return;
 renderRelayApproach();
 const current=activeTile?.(),labels=document.querySelectorAll('#locPanel .locationRuleTitle33614');
 for(const el of labels)if(/^(?:First )?Reveal(?: Effect)?/.test(el.textContent||'')){const home=current?.id==='L000'&&!!g.revealRuntime33615?.homeBaseStamp;el.textContent=`First Reveal · ${current?.revealResolved||current?.firstReveal33627||home?'Resolved once':'On placement only'}`;el.title='Resolve once when this Location is first revealed. Entering or revisiting does not repeat this effect.'}
 let button=document.getElementById('q003Armory3304'),panel=document.getElementById('questObjectivePanel');
 if(!panel)return;
 if(!button){button=document.createElement('button');button.id='q003Armory3304';button.className='primary';document.getElementById('lightBeacon')?.parentElement?.appendChild(button)}
 const q=g.campaign?.q003,available=R.active(g),isQ003=g.campaign?.currentQuest==='Q003';
 button.style.display=isQ003&&!g.campaign?.downtime?'':'none';button.textContent=q?.armoryOpened3304?'Sealed Armory · Opened':'Open Sealed Armory · 1 Action';button.onclick=openArmory;
 const allowed=R.armoryEligibility(g,controlledHero()),turn=window.ascRoomTurn33618?.state?.();
 button.disabled=pending||!available||!allowed.ok||remote()&&(!roomReady()||!turn||turn.turnHero!==controlledHero()||turn.resolving||turn.passed?.[controlledHero()]);button.title=allowed.ok?'Return LT118 Watchtower Vault Key and draw 1 Equipment Card.':allowed.reason;
 let notice=document.getElementById('q003ArmoryStatus33627');
 if(!notice){notice=document.createElement('div');notice.id='q003ArmoryStatus33627';notice.setAttribute('role','status');notice.style.cssText='margin-top:8px;padding:8px 10px;border:1px solid #a98b48;border-radius:6px;background:#292316;line-height:1.5';panel.appendChild(notice)}
 notice.style.display=isQ003&&!g.campaign?.downtime?'':'none';notice.replaceChildren();
 if(!isQ003)return;
 const title=document.createElement('strong'),detail=document.createElement('div');
 if(q?.armoryOpened3304){title.textContent=`Armory reward found: ${itemText(q)}`;detail.textContent='Added to Inventory. Equip it from Inventory & Equipment.';const inv=document.createElement('button');inv.textContent='View Armory Equipment';inv.onclick=()=>openInventory();notice.append(title,detail,inv)}
 else if((g.partyQuestItems||[]).includes(R.keyId)){title.textContent='Quest Item Found · LT118 Watchtower Vault Key';detail.textContent='At Fallen Watchtower: spend 1 Action to open the sealed armory, return the key, and draw 1 Equipment Card. Available during Victory Exploration.';notice.append(title,detail)}
 else{title.textContent='Sealed Armory · Key not found';detail.textContent='Defeat a Goblin Raider to find LT118 Watchtower Vault Key. Use it at Fallen Watchtower for 1 Action to draw 1 Equipment Card.';notice.append(title,detail)}
}
function announce(result){
 if(!result)return;
 if(result.opened&&result.reward){const e=equipmentById(result.reward.item);showLootNotice(`Armory Equipment Found · ${result.reward.item} — ${e?.name||result.reward.name}`,`${heroDisplayName(result.reward.hero)} gained this Equipment. Open Inventory to equip it.`)}
}
async function openArmory(){
 if(remote()&&!roomReady()){const error='Reconnect to the room before opening the sealed armory.';log(error);renderStatus();return {error}}
 if(pending)return {error:'The sealed armory is awaiting the room.'};
 const h=controlledHero(),allowed=R.armoryEligibility(g,h);if(!allowed.ok){log(allowed.reason);renderStatus();return {error:allowed.reason}}
 if(pLoc||pSearch||pEnc)return {error:'Resolve the pending prompt before opening the sealed armory.'};
 pending=true;renderStatus();
 try{
  const result=remote()?await window.ascMechanics33621.command('OPEN_Q003_ARMORY',{},h):R.openArmory(g,h,{equipmentById});
  if(!result?.error){announce(result);render();mpScheduleState()}return result;
 }finally{pending=false;renderStatus()}
}
function beaconAvailability(){
 const h=controlledHero(),allowed=R.beaconEligibility(g,h);
 if(beaconPending)return {reason:'Waiting for the room to confirm the Beacon Action.'};
 if(remote()){
  const turn=window.ascRoomTurn33618?.state?.();
  if(!roomReady()||!turn||!mpCanControl(h))return {reason:'Reconnect as your Hero to light the Beacon.'};
  if(turn.turnHero!==h||turn.resolving||turn.passed?.[h])return {reason:'Start your own Hero turn to light the Beacon.'};
  if(turn.pendingByHero?.[h])return {reason:'Resolve the pending prompt before lighting the Beacon.'};
 }
 if(pLoc||pSearch||pEnc)return {reason:'Resolve the pending prompt before lighting the Beacon.'};
 return allowed;
}
function renderBeacon(){
 const button=document.getElementById('lightBeacon');if(!button||!g)return;
 const cost=R.beaconCost(g),allowed=beaconAvailability();
 button.textContent=R.beaconLit(g)?'Beacon Lit':`Light Beacon · ${cost} Action${cost===1?'':'s'}`;
 button.disabled=!!allowed.reason;button.title=allowed.reason||'Light the Watchtower Beacon to recover LT126 Beacon Crystal.';
}
async function lightBeacon(){
 const h=controlledHero(),allowed=beaconAvailability();
 if(allowed.reason){log(allowed.reason);return {error:allowed.reason}}
 beaconPending=true;renderBeacon();
 try{
  const result=remote()?await window.ascMechanics33621.command(R.beaconOp,{},h):R.lightBeacon(g,h,crypto.randomUUID());
  if(!result?.error){
   if(!remote())checkQ003Objective();
   if(result.item)showLootNotice('Quest Item Found · LT126 Beacon Crystal','The Beacon Crystal is in Party Quest Items.');
   render();
  }
  return result;
 }finally{beaconPending=false;renderBeacon()}
}
function defeated(h,en){
 if(remote())return {awarded:false,awaitingRoom:true};
 const result=R.awardRaiderKey(g,h,en);announce(result);return result;
}
function capture(){if(typeof g==='undefined'||!g)return;lastGame=g;tracked={campaign:JSON.parse(JSON.stringify(g.campaign||{})),tiles:{previous:{enemies:R.captureRaiders(g)}}}}
function killSnapshot(){return {campaign:JSON.parse(JSON.stringify(g.campaign||{})),tiles:{previous:{enemies:R.captureRaiders(g)}}}}
function install(){
 if(installed)return;if(!R||!window.ascMechanics33621||!window.ascQuestTransition33626?.ready?.()){setTimeout(install,25);return}installed=true;
 window.q003OpenArmory3304=openArmory;
 installPortraitStyle();
 const legacyAward=window.encAward320;
 if(typeof legacyAward==='function')window.encAward320=function(a){
  if(!remote()&&a?.id==='EN035'){
   const evidence=window.ascPartyResourceExtras1058?.quietCrownVictory(g,a.token,a);
   if(evidence?.granted)log(`${a.name} reward: +${evidence.granted} Evidence.`);
  }
  const managed=remote()&&a?.token&&Object.values(g?.encounterGold1065?.entries||{}).some(e=>e.tokens?.includes(a.token));
  if(!managed)return legacyAward.apply(this,arguments);
  return legacyAward.call(this,{...a,reward:String(a.reward||'').replace(/\d+\s+Gold\b/gi,'Gold (room award)')});
 };
 const legacyEncounterResolve=window.resolveEnc;let goldPending=false;
 if(typeof legacyEncounterResolve==='function')window.resolveEnc=async function(){
  const p=typeof pEnc==='undefined'?null:pEnc;
  if(!remote()||!p?.roomAuthority3305||p.roomHero3300!==controlledHero()||! /^(?:gain\s+)?\d+\s+gold\.?$/i.test(String(p.text||'').trim()))return legacyEncounterResolve.apply(this,arguments);
  if(goldPending)return false;goldPending=true;const b=document.getElementById('resolveEnc');if(b)b.disabled=true;
  try{const ack=await window.ascExplorationCommand33615('ENCOUNTER_RESOLVE',{spawnedEnemies:[],firstVisitTileKey:p.firstVisitTileKey||null,encounterSerial33621:p.encounterSerial33621},true);if(!ack||ack.rejected)return false;if(ack.exploration)window.ascExplorationApply33615?.(ack.exploration,'authoritative-encounter-gold');render();return true}finally{goldPending=false;if(b)b.disabled=false}
 };
 const encounterButton=document.getElementById('resolveEnc');if(encounterButton)encounterButton.onclick=()=>window.resolveEnc();
 const legacyQ001=window.q001SpendAction;
 if(typeof legacyQ001==='function')window.q001SpendAction=function(kind){return remote()?roomQ001Objective(kind):legacyQ001.apply(this,arguments)};
 for(const [id,kind] of q001Actions){const button=document.getElementById(id);if(button)button.onclick=()=>window.q001SpendAction(kind)}
 window.q002MoveWagon=moveQ002;
 const wagonButton=document.getElementById('q002MoveWagon');if(wagonButton)wagonButton.onclick=()=>window.q002MoveWagon();
 const q001World=window.q001EndWorldPhase;
 if(typeof q001World==='function')window.q001EndWorldPhase=function(){if(typeof g==='undefined'||!g||!R.claimQ001WorldPhase(g))return;return q001World.apply(this,arguments)};
 // Protect all paid and free reveal paths, including the Compass replacement.
 const beforePlace=window.place;window.place=function(o){
  if(typeof pLoc!=='undefined'&&pLoc&&typeof g!=='undefined'&&g&&R.placementIssue(g,pLoc,`${o?.x},${o?.y}`)){
   log(R.placementIssue(g,pLoc,`${o?.x},${o?.y}`));return false;
  }
  return beforePlace.apply(this,arguments);
 };
 for(const name of ['creditKill3259','recordKill32521']){const before=window[name];if(typeof before!=='function')continue;window[name]=function(h,en){const out=before.apply(this,arguments);if(Number(en?.hp)<=0)defeated(h,en);return out}}
 // Some historical attacks close over a private kill-credit function. Hold the
 // pre-action identity list until that complete action returns, including when
 // its final kill triggers Quest completion and several nested renders.
 for(const name of ['attack','playHandCard','playLyraCard','playSeraphineCard','playExtraCard','heroBasicAttackFor','extraDealDirect','aldricCardAttack','runtimeHeroAttackEnemy','lyraAttackEnemy','seraphineAttackEnemy','endTurn']){
  const before=window[name];if(typeof before!=='function')continue;
  window[name]=function(){if(remote()||typeof g==='undefined'||!g)return before.apply(this,arguments);const game=g,previous=killSnapshot(),hero=controlledHero(),finish=()=>{if(g===game){const result=R.reconcileDefeats(previous,g,hero);if(result.awarded){announce(result);renderStatus();mpScheduleState()}}};let out;try{out=before.apply(this,arguments)}catch(error){finish();throw error}if(out&&typeof out.then==='function')return out.finally(finish);finish();return out};
 }
 const reveal=window.resolveLocationReveal;
 window.resolveLocationReveal=function(tile,x,y,h){
  if(!tile||tile.revealResolved||tile.firstReveal33627)return;
  const out=reveal.apply(this,arguments);
  if(!tile.revealResolved)return out;
  const tileKey=`${x},${y}`;
  const request={tileKey,resourceChoice1058:tile.resourceChoice1058||null};
  if(remote()&&tile.id==='L005'){
   const room=mpRoom,socket=mpSocket;
   const receipt=window.ascExplorationCommand33615?.('REVEAL_RESOLVE',request);
   if(receipt)return receipt.then(ack=>{
    if(room!==mpRoom||socket!==mpSocket)return;
    if(ack?.exploration)window.ascExplorationApply33615?.(ack.exploration,'forgotten-remains-reveal');
    else{
     if(g.tiles?.[tileKey]===tile&&!tile.firstReveal33627)tile.revealResolved=false;
     window.mpSend('REQUEST_EXPLORATION_STATE',{});
    }
    if(ack?.reason)log(ack.reason);
    mpScheduleState();
   });
  }
  R.markReveal(g,tileKey,h);
  if(remote())window.ascExplorationCommand33615?.('REVEAL_RESOLVE',request,false);
  else{
   globalThis.ascPartyResourceSources1058?.migrate(g);
   const before=globalThis.ascPartyResources1058?.balances(g).evidence||0;
   globalThis.ascPartyResourceSources1058?.reveal(g,tile,tile.resourceChoice1058);
   globalThis.ascPartyResourceExtras1058?.revealExtra(g,tile,tile.resourceChoice1058);
   globalThis.ascPartyResourceExtras1058?.evidenceGain(g,before,'reveal');
   globalThis.ascPartyResourceSources1058?.exposeKiller(g);
  }
  mpScheduleState();
  return out;
 };
 const beforeRender=window.render;
 window.render=function(){
  if(typeof g!=='undefined'&&g&&!remote()&&g===lastGame&&tracked){const result=R.reconcileDefeats(tracked,g,controlledHero());announce(result)}
  if(typeof g!=='undefined'&&g)R.repairLocationPool(g,{localPending:typeof pLoc==='undefined'?null:pLoc,skipped:typeof skipLoc==='undefined'?[]:skipLoc,roomClient:remote()});
  capture();const out=beforeRender.apply(this,arguments);renderStatus();return out;
 };
 const receive=window.mpHandleMessage;
 window.mpHandleMessage=function(m){const out=receive.apply(this,arguments);if(m?.room===mpRoom){const meta=m.data?.locationQuest33627;if(meta?.quest==='Q003'&&g?.campaign?.currentQuest==='Q003'){g.campaign.q003??={};for(const field of ['vaultKeyClaimed3304','armoryOpened3304','vaultKeyReceipt33627','armoryReward33627'])if(Object.prototype.hasOwnProperty.call(meta,field))g.campaign.q003[field]=JSON.parse(JSON.stringify(meta[field]))}if(['STATE','ROOM_STATE','RESOURCE_STATE','COMBAT_STATE','MECHANICS_COMMAND_ACK','ADVENTURE_RESUME'].includes(m.type))renderStatus()}return out};
 window.ascLocationQuest33627={rules:R,openArmory,lightBeacon,renderBeacon,defeated,render:renderStatus,pending:()=>pending};
 capture();renderStatus();
 if(typeof g!=='undefined'&&g?.campaign?.currentQuest==='Q003')renderBeacon();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install);else install();
})();
