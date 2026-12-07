/* v10.74 phone presentation. Reads the existing game and invokes its existing
 * controls; this module never changes Hero ownership, turn authority or rules. */
(()=>{
'use strict';
const by=id=>document.getElementById(id),media=matchMedia('(max-width:760px), (max-height:500px) and (max-width:950px)');
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let installed=false,queued=false,view='battle',viewedHero=null,lastScope='',lastControlled='',lastEnemyFocus=null,moreOpener=null,mapZoom=1;
const game=()=>typeof g==='undefined'?null:g;
const safe=(fn,fallback)=>{try{return fn()??fallback}catch{return fallback}};
const player=()=>safe(()=>controlledHero(),game()?.activeHero||'Aldric');
const roster=()=>safe(()=>partyHeroes(),game()?.partyHeroes||[]);
const point=h=>safe(()=>heroPos(h),{x:0,y:0});
const tileKey=p=>p.x+','+p.y;
const unit=h=>h==='Aldric'?game():h==='Lyra'?game()?.lyra:h==='Seraphine'?game()?.seraphine:game()?.heroRuntimeStates?.[h];
const flag=(el,name,on)=>{if(el.classList.contains(name)!==!!on)el.classList.toggle(name,!!on)};
const html=(el,value)=>{if(el&&el.innerHTML!==value)el.innerHTML=value};
// The browser normalizes HTML attributes. Compare the original markup so an
// unchanged actor stays mounted across incidental board or room renders.
const actorMarkup=new WeakMap();
function renderActorRows(el,markup){
 if(actorMarkup.get(el)===markup)return;
 html(el,markup);
 actorMarkup.set(el,markup);
}
const text=(el,value)=>{value=String(value??'');if(el&&el.textContent!==value)el.textContent=value};
const visibleControl=e=>!!e&&!e.hidden&&!e.closest('.hidden')&&getComputedStyle(e).display!=='none';
const enemies=t=>(t?.enemies||[]).filter(e=>Number(e.hp)>0);
const enemyKey=(e,i)=>String(e.roomEnemyId3301||e.enemyUid1074||e.uid||i);
const statusMarkup=values=>window.ascStatusInfo1081?.chipHTML(values,esc)||esc((values||[]).map(c=>typeof c==='string'?c:c?.name).filter(Boolean).join(' · '));
function active(){const lobby=by('gameLobby');return media.matches&&!!game()?.tiles&&(!lobby||lobby.classList.contains('hidden')||getComputedStyle(lobby).display==='none')}
function schedule(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;render()})}
function ensure(){
 if(by('ascPhone1074'))return;
 const shell=document.createElement('section');shell.id='ascPhone1074';shell.setAttribute('aria-label','Adventure');
 shell.innerHTML=`<header class="phoneHeader1074"><div><span class="phoneEyebrow1074">ASCENDANCE</span><div id="phoneRound1074"></div></div><div class="phoneHeaderTools1074"><button id="phoneChat1078" type="button" data-party-chat1078 hidden aria-label="Party Chat"><span aria-hidden="true">✉</span><small>Chat</small><span class="chatUnread1078" hidden></span></button><button id="phoneSound1074" type="button" aria-label="Sound Settings" title="Sound Settings"><span aria-hidden="true">♫</span><small>Sound</small></button><button id="phoneQuest1074" class="phoneQuest1074" aria-label="Open Quest and objectives"><span>QUEST</span><b id="phoneQuestName1074"></b><span aria-hidden="true">›</span></button></div></header><div id="phoneTurn1074" class="phoneTurn1074" role="status"></div><div id="phonePartyTurn1079" class="partyTurnTracker1079" aria-label="Party turn status" aria-live="polite" hidden></div><main id="phoneMain1074"><section class="phoneScene1074"><div class="phoneLocationHead1074"><div><div id="phoneTerrain1074" class="phoneEyebrow1074"></div><h1 id="phoneLocation1074"></h1><div id="phoneLocationSub1074"></div></div><button id="phoneMiniMap1074" class="phoneMiniMap1074"><span class="phoneMiniGrid1074" id="phoneMiniGrid1074" aria-hidden="true"></span><span>Full map <b aria-hidden="true">›</b></span></button></div><div class="phoneSceneLabel1074"><span id="phoneEnemyCount1074"></span><button id="phoneLocationInfo1074">Location details</button></div><div id="phoneEnemies1074" class="phoneEnemies1074"></div><div id="phoneQuiet1074" class="phoneQuiet1074"></div></section><section class="phoneParty1074" aria-label="Party"><div class="phoneSectionHead1074"><h2>Party</h2><span>Tap a Hero to view their Location</span></div><div id="phonePartyGrid1074" class="phonePartyGrid1074"></div></section><div id="phoneSituation1074" class="phoneSituation1074"></div></main><footer id="phoneCommands1074" class="phoneCommands1074"><button data-phone-command="attack"><b>Attack</b><span>1 Action</span></button><button data-phone-command="cards"><b>Cards</b><span id="phoneHandCount1074">Hero hand</span></button><button data-phone-command="move"><b>Move</b><span>Open map</span></button><button data-phone-command="explore"><b>Explore</b><span>1 Action</span></button><button data-phone-command="search"><b>Search</b><span>1 Action</span></button><button data-phone-command="more"><b>Actions</b><span>More options</span></button></footer><div id="phoneMapBar1074" class="phoneMapBar1074"><button id="phoneMapBack1074">‹ Location</button><button id="phoneMapCenter1074">Center Hero</button><button id="phoneMapOut1074" aria-label="Zoom out map">−</button><button id="phoneMapIn1074" aria-label="Zoom in map">＋</button></div></section>`;
 const searchOffers=document.createElement('div');searchOffers.id='phoneSearchOffers1061';
 shell.insertBefore(searchOffers,shell.querySelector('#phoneMain1074'));
 document.body.appendChild(shell);
 const sheet=document.createElement('section');sheet.id='phoneMore1074';sheet.className='hidden';sheet.setAttribute('role','dialog');sheet.setAttribute('aria-modal','true');sheet.setAttribute('aria-labelledby','phoneMoreTitle1074');sheet.tabIndex=-1;
 sheet.innerHTML='<header><div><span class="phoneEyebrow1074">YOUR HERO</span><h2 id="phoneMoreTitle1074">Actions</h2></div><button id="phoneMoreClose1074">Close</button></header><div id="phoneMoreBody1074"></div>';
 document.body.appendChild(sheet);
 by('phoneQuest1074').onclick=()=>window.ascMobile33610?.openQuest?.();
 by('phoneSound1074').onclick=()=>window.ascendanceAudio33617?.showSettings?.();
 by('phoneChat1078').onclick=()=>window.ascPartyChat1078?.open?.();
 by('phoneMiniMap1074').onclick=()=>openMap();by('phoneMapBack1074').onclick=()=>setView('battle');
 by('phoneMapCenter1074').onclick=()=>centerMap();by('phoneMapOut1074').onclick=()=>zoom(-.1);by('phoneMapIn1074').onclick=()=>zoom(.1);
 by('phoneLocationInfo1074').onclick=openLocation;
 by('phoneMoreClose1074').onclick=closeMore;
 sheet.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();closeMore()}else if(event.key==='Tab'){const list=[...sheet.querySelectorAll('button:not(:disabled),[tabindex="0"]')].filter(e=>e.getClientRects().length);const first=list[0],last=list.at(-1);if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus()}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus()}}});
 shell.addEventListener('click',event=>{const b=event.target.closest('[data-phone-command]');if(!b||b.disabled)return;const cmd=b.dataset.phoneCommand;if(cmd==='move')return openMap();if(cmd==='cards')return window.ascMobile3367?.openCards?.();if(cmd==='more')return openMore();if(viewedHero)return;const original=by(cmd);if(original&&!original.disabled)original.click();schedule()});
 shell.addEventListener('error',event=>{if(event.target.matches?.('img'))event.target.style.visibility='hidden'},true);
}
function controls(){return [...document.querySelectorAll('.app > .grid > main > .actions button,#enemyInteractions1074 button')].filter(visibleControl)}
function currentControl(original){
 const id=original.id,action=original.dataset.enemyAction1074,enemyId=original.dataset.enemyId1074,label=original.textContent.trim(),scope=original.closest('#questObjectivePanel')?'#questObjectivePanel':'.app > .grid > main > .actions';
 return ()=>id?by(id):action?[...by('enemyInteractions1074')?.querySelectorAll('button')||[]].find(b=>b.dataset.enemyAction1074===action&&b.dataset.enemyId1074===enemyId):[...document.querySelectorAll(scope+' button')].find(b=>b.textContent.trim()===label);
}
function syncWagonAction(){
 const button=by('phoneMoveWagon1074'),original=by('q002MoveWagon');if(!button||!original)return;
 const actionVisible=visibleControl(original),help=by('phoneWagonHelp1074');
 button.hidden=help.hidden=!actionVisible;
 button.disabled=original.disabled||!!viewedHero;
 text(help,viewedHero?'Return to your Hero to escort a Wagon.':by('q002EscortHelp33627')?.textContent||'');
}
const q001ActionIds=['q001Villager','q001Fire'];
const liveActionIds=['startTurn33618','pass32521',...q001ActionIds];
function syncActionSheet(){
 const sheet=by('phoneMore1074');
 if(sheet?.classList.contains('hidden'))return;
 const help=by('phoneStonebrookHelp1074'),messages=new Map();
 for(const b of sheet?.querySelectorAll('button[data-phone-live-action]')||[]){
  const original=by(b.dataset.phoneLiveAction);
  b.hidden=!visibleControl(original);
  b.disabled=!original||original.disabled||!!viewedHero;
  if(!original)continue;
  text(b,original.textContent.trim());b.title=original.title;
  if(!q001ActionIds.includes(original.id))continue;
  const description=by(original.getAttribute('aria-describedby'));
  const reason=viewedHero?'Return to your Hero to help Stonebrook.':description?.textContent;
  if(!b.hidden&&reason){
   if(!messages.has(reason))messages.set(reason,`phoneHelp-${original.id}`);
   b.setAttribute('aria-describedby',messages.get(reason));
  }else b.removeAttribute('aria-describedby');
 }
 if(help)html(help,[...messages].map(([reason,id])=>`<p id="${id}">${esc(reason)}</p>`).join(''));
}
function openMore(){
 ensure();moreOpener=document.activeElement;text(by('phoneMoreTitle1074'),'Actions');
 const body=by('phoneMoreBody1074');body.replaceChildren();
 const patrol=document.querySelector('[data-scout-patrol-choice]');
 if(!viewedHero&&patrol&&!patrol.hidden){
  const revealed=patrol.querySelector('span');
  if(revealed?.textContent){
   const summary=document.createElement('p');summary.className='phoneLocationRule1074';
   summary.textContent=revealed.textContent;body.append(summary);
  }
 }
 const heroActions=controls(),questActions=[...by('questObjectivePanel')?.querySelectorAll('button')||[]].filter(visibleControl);
 for(const id of ['startTurn33618','pass32521']){
  const original=by(id);if(original&&!heroActions.includes(original))heroActions.push(original);
 }
 const groups=[['Hero Actions',heroActions],['Quest Actions',questActions]];
 if(questActions.some(button=>button.id==='q002MoveWagon'))groups.reverse();
 for(const [title,buttons]of groups){
  if(!buttons.length)continue;
  const heading=document.createElement('h3');heading.textContent=title;body.append(heading);
  if(buttons.some(button=>q001ActionIds.includes(button.id))){
   const help=document.createElement('div');help.id='phoneStonebrookHelp1074';help.className='muted';help.setAttribute('role','status');body.append(help);
  }
  const list=document.createElement('div');list.className='phoneMoreButtons1074';
  for(const original of buttons){
   const b=document.createElement('button'),resolve=currentControl(original);
   b.textContent=original.textContent.trim();b.disabled=original.disabled||!!viewedHero;
   if(liveActionIds.includes(original.id))b.dataset.phoneLiveAction=original.id;
   if(original.id==='q002MoveWagon'){
    const help=document.createElement('p');help.id='phoneWagonHelp1074';help.className='muted';body.append(help);
    b.id='phoneMoveWagon1074';b.setAttribute('aria-describedby',help.id);
   }else b.title=original.title;
   b.onclick=()=>{const current=resolve();if(!current||current.disabled||viewedHero)return;closeMore();current.click();schedule()};
   list.append(b);
  }
  body.append(list);
 }
 syncWagonAction();
 const tools=document.createElement('div');tools.className='phoneMoreButtons1074';
 const entries=[['Inventory',()=>openInventoryScreen('inventory')]];
 if(window.ascPartyStashUI1061?.available?.())entries.push(['Party Stash',()=>window.ascPartyStashUI1061.open()]);
 if(!viewedHero&&window.ascClericResurrectionUI1061?.available?.())entries.push(['Cleric Resurrection',()=>window.ascClericResurrectionUI1061.open()]);
 if(window.ascMasterworksRemembranceUI1061?.available?.())entries.push(['Hall of Remembrance',()=>window.ascMasterworksRemembranceUI1061.open()]);
 entries.push(['Hero abilities',()=>window.ascMobile3361?.openDrawer?.('hero')],['Sound Settings',()=>window.ascendanceAudio33617?.showSettings?.()]);
 if(window.ascPartyChat1078?.available?.())entries.push(['Party Chat',()=>window.ascPartyChat1078.open()]);
 for(const [label,fn]of entries){const b=document.createElement('button');b.textContent=label;b.onclick=()=>{closeMore();fn()};tools.append(b)}
 body.append(tools);showMore();syncActionSheet();
}
function showMore(){by('phoneMore1074').classList.remove('hidden');flag(document.body,'ascPhoneSheet1074',true);by('phoneMoreClose1074').focus({preventScroll:true})}
function closeMore(){by('phoneMore1074')?.classList.add('hidden');flag(document.body,'ascPhoneSheet1074',false);if(moreOpener?.isConnected)moreOpener.focus({preventScroll:true});moreOpener=null}
function openLocation(){
 const h=viewedHero||player(),t=game()?.tiles?.[tileKey(point(h))];if(!t)return;moreOpener=document.activeElement;text(by('phoneMoreTitle1074'),t.name||'Location');
 const rules=[['Terrain',t.terrain||t.type||'—'],['Special rules',t.special||'None.'],['First reveal',t.reveal||'None.'],['Ongoing effect',t.ongoing||'None.']];
 const body=by('phoneMoreBody1074');
 html(body,rules.map(([label,value])=>`<section class="phoneLocationRule1074"><h3>${label}</h3><p>${esc(value)}</p></section>`).join(''));
 const ritual=document.createElement('section');ritual.id='phoneRitualCircle1061';ritual.className='phoneLocationRule1074';
 body.prepend(ritual);syncRitualDetails(t);
 window.ascBattlefieldInspector1061?.renderPhoneDetails(body,h);showMore();
}
function syncRitualDetails(tile){
 const host=by('phoneRitualCircle1061');if(!host)return;
 const rules=window.ascFirstVisit1061;
 const source=viewedHero?null:by('ritualCircle1061');
 const count=rules?.ritualCircle(tile)?rules.ritualTokens(tile):null;
 const reveal=source?.querySelector('[data-ritual-reveal-prompt]')?.textContent||'';
 const actions=[...source?.querySelectorAll('button')||[]];
 const state=JSON.stringify([count,reveal,actions.map(button=>[button.textContent,button.disabled])]);
 if(host.dataset.ritualState===state)return;
 host.dataset.ritualState=state;
 host.hidden=count===null&&!reveal;
 host.replaceChildren();
 if(host.hidden)return;
 const heading=document.createElement('h3');heading.textContent='Ritual Circle';host.append(heading);
 if(count!==null){
  const tokens=document.createElement('p');tokens.textContent=`Ritual Tokens: ${count}/3`;host.append(tokens);
 }
 if(reveal){
  const prompt=document.createElement('p');prompt.textContent=reveal;host.append(prompt);
 }
 for(const original of actions){
  const button=document.createElement('button');
  button.type='button';button.textContent=original.textContent;button.disabled=original.disabled;
  button.onclick=()=>{
   const current=[...by('ritualCircle1061')?.querySelectorAll('button')||[]].find(control=>control.textContent===button.textContent);
   if(!viewedHero&&current&&!current.disabled)current.click();
  };
  host.append(button);
 }
}
function setView(next){view=next;closeMore();render();if(next==='map')requestAnimationFrame(()=>centerMap())}
function openMap(){setView('map')}
function centerMap(){const k=tileKey(point(viewedHero||player())),tile=[...document.querySelectorAll('#board .tile')].find(e=>e.dataset.key===k),wrap=document.querySelector('.boardwrap');if(!tile||!wrap)return;const a=tile.getBoundingClientRect(),b=wrap.getBoundingClientRect();wrap.scrollLeft+=a.left+a.width/2-b.left-b.width/2;wrap.scrollTop+=a.top+a.height/2-b.top-b.height/2}
function zoom(delta){mapZoom=Math.max(.65,Math.min(1.4,mapZoom+delta));document.documentElement.style.setProperty('--asc-mobile-map-zoom',mapZoom.toFixed(2));centerMap()}
function miniMap(h){
 const party=roster(),entries=Object.entries(game().tiles),points=entries.map(([k])=>k.split(',').map(Number)),xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),minX=Math.min(...xs),minY=Math.min(...ys),cols=Math.max(...xs)-minX+1,rows=Math.max(...ys)-minY+1,step=Math.min(20,86/cols,60/rows),offX=(96-cols*step)/2,offY=(70-rows*step)/2,cell=Math.max(2,step-3);
 const at=k=>{const [x,y]=k.split(',').map(Number);return [offX+(x-minX+.5)*step,offY+(y-minY+.5)*step]};
 const cells=entries.map(([k,t])=>{const [x,y]=at(k),hs=party.filter(who=>tileKey(point(who))===k),count=enemies(t).length,selected=k===tileKey(point(h)),fill=selected?'#8c7950':count?'#624039':'#334c43';return `<g data-phone-map-location="${esc(k)}"><title>${esc(t.name)}${hs.length?' · '+esc(hs.join(', ')):''}${count?' · '+count+' enemies':''}</title><rect x="${x-cell/2}" y="${y-cell/2}" width="${cell}" height="${cell}" rx="2" fill="${fill}" stroke="${selected?'#f0ce83':'#6a7e6a'}" stroke-width="${selected?1.5:.7}"/>${hs.length?`<g data-phone-map-heroes="${esc(hs.join(','))}"><circle cx="${x}" cy="${y}" r="6" fill="${hs.includes(player())?'#dfc682':'#90bdcd'}"/><text x="${x}" y="${y+2.5}" text-anchor="middle" font-family="sans-serif" font-size="7" font-weight="800" fill="#111d23">${hs.length>1?hs.length:esc(hs[0][0])}</text></g>`:''}${count?`<circle cx="${x+cell/2}" cy="${y-cell/2}" r="2.5" fill="#e29679"/>`:''}</g>`});
 html(by('phoneMiniGrid1074'),'<svg viewBox="0 0 96 70" aria-hidden="true">'+cells.join('')+'</svg>');by('phoneMiniMap1074').setAttribute('aria-label','Open full map. '+party.map(who=>who+' at '+(game().tiles[tileKey(point(who))]?.name||'unknown Location')).join('. '));
}
// A refresh may replace the actor markup even while a status chip owns focus.
function focusedStatus1089(root){
 const el=document.activeElement;if(!el?.matches?.('[data-status-info1081]')||!root?.contains(el))return null;
 const row=el.closest('.phoneActorWrap1081');
 return {el,status:el.dataset.statusInfo1081,hero:row?.dataset.phoneHeroOwner1081||'',enemy:row?.querySelector('[data-phone-enemy]')?.dataset.phoneEnemy||''};
}
function restoreFocusedStatus1089(root,focus){
 if(!focus||focus.el.isConnected||document.activeElement!==document.body)return;
 const next=[...root.querySelectorAll('[data-status-info1081]')].find(el=>{
  const row=el.closest('.phoneActorWrap1081');return el.dataset.statusInfo1081===focus.status&&(!focus.hero||row?.dataset.phoneHeroOwner1081===focus.hero)&&(!focus.enemy||row?.querySelector('[data-phone-enemy]')?.dataset.phoneEnemy===focus.enemy);
 });
 next?.focus({preventScroll:true});
}
function renderEnemies(t,inStasis=false){
 const list=enemies(t),focus=document.activeElement?.dataset?.phoneEnemy,statusFocus=focusedStatus1089(by('phoneEnemies1074')),here=tileKey(point(viewedHero||player()));
 renderActorRows(by('phoneEnemies1074'),list.map((e,i)=>{const ref=safe(()=>enemyReference1071(e),{data:{}}),id=ref.id||ref.data.id||safe(()=>ascLocationQuestRules33627.enemyPortraitId(e,typeof ENEMY_WORKBOOK_320==='undefined'?{}:ENEMY_WORKBOOK_320),''),hp=Number(e.hp),max=Math.max(1,Number(e.max??e.maxHp??ref.data.hp??hp)),conditions=(e.conditions||[]).map(c=>typeof c==='string'?c:c.name).join(' · '),range=safe(()=>enemyMapRangeBadge1073(e),'');return `<div class="phoneActorWrap1081"><button class="phoneEnemy1074" data-phone-enemy="${esc(enemyKey(e,i))}" aria-label="Inspect ${esc(e.name)}"><span class="phoneEnemyArt1074"><span aria-hidden="true">◆</span>${/^E\d{3}$/.test(id)?`<img src="/assets/enemy-${id.toLowerCase()}.jpg" alt="" loading="eager">`:''}</span><span class="phoneEnemyInfo1074"><b>${esc(e.name)}</b><span class="phoneEnemyStats1074">${range}<span>♥ ${hp}/${max}</span></span><span class="phoneHealthTrack1074" aria-hidden="true"><i style="width:${Math.max(0,Math.min(100,100*hp/max))}%"></i></span>${conditions?'':'<span class="phoneEnemyConditions1074">Tap for abilities</span>'}</span></button>${conditions?'<div class="phoneEnemyConditions1074 statusInfoChips1081" role="group" aria-label="Enemy statuses">'+statusMarkup(e.conditions)+'</div>':''}</div>`}).join(''));
 [...by('phoneEnemies1074').querySelectorAll('.phoneEnemy1074')].forEach((b,i)=>{b.parentElement.enemy1072=list[i];b.onclick=()=>{lastEnemyFocus={key:b.dataset.phoneEnemy,location:here};b.focus({preventScroll:true});inspectEnemy1071(list[i])}});
 if(focus)by('phoneEnemies1074').querySelector('[data-phone-enemy="'+CSS.escape(focus)+'"]')?.focus({preventScroll:true});
 restoreFocusedStatus1089(by('phoneEnemies1074'),statusFocus);
 text(by('phoneEnemyCount1074'),list.length?list.length+' enem'+(list.length===1?'y':'ies')+' here':'Location');
 flag(by('phoneQuiet1074'),'hidden',!!list.length);flag(by('phoneEnemies1074'),'hidden',!list.length);
 const h=viewedHero||player(),near=Object.entries(game().tiles).filter(([k])=>k!==here).reduce((n,[,tile])=>n+enemies(tile).length,0);
 if(inStasis){html(by('phoneQuiet1074'),'<div><h2>Off the battlefield</h2><p>Returns at the start of Vaelis’s next turn.</p></div>');return;}
 html(by('phoneQuiet1074'),`<img src="/assets/${esc(h.toLowerCase())}.jpg" alt=""/><div><span class="phoneEyebrow1074">${viewedHero?'PARTY VIEW':'EXPLORATION'}</span><h2>No enemies here</h2><p>${near?near+' enem'+(near===1?'y remains':'ies remain')+' on the revealed map.':'The revealed map is clear.'}</p><p>${viewedHero?'View the map, or return to your Hero to take an Action.':'Open the map to travel, or choose an Action below.'}</p></div>`);
}
function renderParty(){
 const mine=player(),ledger=safe(()=>ascRoomTurn33618.state(),null),turn=ledger?.turnHero,remote=safe(()=>ascRoomTurn33618.online(),false),focus=document.activeElement?.dataset?.phoneHero,statusFocus=focusedStatus1089(by('phonePartyGrid1074'));
 renderActorRows(by('phonePartyGrid1074'),roster().map(h=>{
  const b=unit(h)||{},hp=Number(b.hp||0),max=Math.max(1,safe(()=>ascStatusRules33627.maxHp(game(),h),Number(b.maxHp||hp)));
  const actions=remote&&Number.isFinite(ledger?.actions?.[h])?ledger.actions[h]:safe(()=>heroActionCount(h),0);
  const turnStatus=remote?window.ascPartyTurnStatus1079?.status(Number(ledger?.round)===Number(game()?.round)?ledger:null,h,hp<=0):null;
  const loc=window.ascStatusRules33627?.offBoard(b)?'Temporal Stasis':game().tiles[tileKey(point(h))]?.name||'Unknown Location';
  const statusValues=safe(()=>heroStatuses(h),[]);
  const statuses=statusValues.map(x=>typeof x==='string'?x:x.name).filter(Boolean).join(' · ');
  const tileClass=`phoneActorWrap1081 phoneHeroTile1074${h===mine?' isControlled':''}${h===turn?' isTurn':''}${h===viewedHero?' isViewed':''}${hp<=0?' isDown':''}`;
  // The tile frames both controls. Status buttons remain separate from the Location button.
  return `<div class="${tileClass}" data-phone-hero-owner1081="${esc(h)}"><button class="phoneHero1074" data-phone-hero="${esc(h)}" ${h===mine?'aria-current="true"':''} aria-label="View ${esc(h)} at ${esc(loc)}. Health ${hp} of ${max}. ${esc(turnStatus?.text||actions+' Actions')}. ${esc(statuses||'No Conditions')}" title="${esc(statuses||'No Conditions')}"><img src="/assets/${esc(h.toLowerCase())}.jpg" alt=""/><span><span class="phoneHeroName1074"><b>${esc(h)}</b><small>${esc(turnStatus?.label||(h===mine?'YOU':h===turn?'TURN':''))}</small></span><span class="phoneHeroVitals1074">♥ ${hp}/${max}<span>${esc(turnStatus?.kind==='ready'||turnStatus?.kind==='sync'||turnStatus?.kind==='down'?'—':turnStatus?.detail||actions+' AP')}</span></span><span class="phoneHealthTrack1074" aria-hidden="true"><i style="width:${Math.max(0,Math.min(100,100*hp/max))}%"></i></span><span class="phoneHeroPlace1074">${esc(loc)}</span></span></button>${statuses?'<div class="phoneHeroConditions1074 statusInfoChips1081" role="group" aria-label="Hero statuses">'+statusMarkup(statusValues)+'</div>':''}</div>`;
 }).join(''));
 for(const b of by('phonePartyGrid1074').querySelectorAll('.phoneHero1074'))b.onclick=()=>{viewedHero=b.dataset.phoneHero===mine?null:b.dataset.phoneHero;render();by('phoneMain1074').scrollTop=0};
 if(focus)by('phonePartyGrid1074').querySelector('[data-phone-hero="'+CSS.escape(focus)+'"]')?.focus({preventScroll:true});
 restoreFocusedStatus1089(by('phonePartyGrid1074'),statusFocus);
}
function renderTurn(){
 const h=player(),turn=safe(()=>ascRoomTurn33618.state(),null),remote=safe(()=>ascRoomTurn33618.online(),false),actions=safe(()=>heroActionCount(h),0),resolving=!!turn?.resolving||!/Hero Phase/i.test(game()?.phase||'');
 const tracker=by('phonePartyTurn1079'),current=turn&&Number(turn.round)===Number(game()?.round)?turn:null;
 tracker.hidden=!remote;
 if(remote)window.ascPartyTurnStatus1079?.render(tracker,roster(),current,who=>Number(unit(who)?.hp||0)<=0,who=>safe(()=>heroDisplayName(who),who),h);
 const acting=current?.turnHero,activeStatus=acting?window.ascPartyTurnStatus1079?.status(current,acting):null;
 const label=resolving?(turn?.resolving?'Enemy / World Phase · Resolving':'Resolving · '+(game().phase||'Enemy Phase')):remote?turn?.turnHero===h?'Your turn · '+h:turn?.turnHero?turn.turnHero+'’s turn':'Ready for the next Hero':h+' · Your Hero';
 html(by('phoneTurn1074'),`<span><i class="phoneTurnDot1074${resolving?' resolving':''}" aria-hidden="true"></i><span>${esc(label)}${viewedHero?'<small class="phoneViewing1074">Viewing '+esc(viewedHero)+' · Read only</small>':''}</span></span>${viewedHero?'<button id="phoneReturn1074">Back to my Hero</button>':'<b>'+esc(remote?(activeStatus?.detail||(!current?'Syncing':resolving?'':'Choose next Hero')):actions+' Action'+(actions===1?'':'s'))+'</b>'}`);
 if(by('phoneReturn1074'))by('phoneReturn1074').onclick=()=>{viewedHero=null;render();const target=view==='map'?by('phoneMapBack1074'):by('phonePartyGrid1074').querySelector('[data-phone-hero="'+CSS.escape(player())+'"]');target?.focus({preventScroll:true});if(view==='map')requestAnimationFrame(centerMap)};
 text(by('phoneRound1074'),'Round '+game().round+' · '+(game().phase||'Adventure'));
 const count=safe(()=>h==='Aldric'?game().heroHand.length:h==='Lyra'?game().lyraHand.length:h==='Seraphine'?game().seraphineHand.length:unit(h).hand.length,0);text(by('phoneHandCount1074'),count+' in hand');
 for(const b of by('phoneCommands1074').children){const cmd=b.dataset.phoneCommand,original=by(cmd);b.disabled=!!viewedHero||(['attack','explore','search'].includes(cmd)&&(!original||original.disabled));if(cmd==='move')b.disabled=!!viewedHero;b.title=original?.title||''}
 text(by('phoneSituation1074'),viewedHero?'This is a party view. Your Hero and turn remain unchanged.':by('status')?.textContent||'');
 const headerHeight=by('ascPhone1074').querySelector('.phoneHeader1074').offsetHeight+by('phoneTurn1074').offsetHeight+tracker.offsetHeight+
  by('phoneSearchOffers1061').offsetHeight;
 document.body.style.setProperty('--phone-head',headerHeight+'px');
 const commandHeight=by('phoneCommands1074').offsetHeight;if(commandHeight>0)document.body.style.setProperty('--phone-commands',commandHeight+'px');
}
function render(){
 if(!document.body)return;ensure();const on=active();flag(document.body,'ascPhone1074',on);
 const searchHost=by(on?'phoneSearchOffers1061':'eventDrawRail');
 if(searchHost)for(const id of ['partyRationsOffer1061','partyHopeOffer1061']){
  const choice=by(id);
  if(choice&&choice.parentElement!==searchHost)searchHost.appendChild(choice);
 }
 if(!on){flag(document.body,'ascPhoneMap1074',false);if(!media.matches){view='battle';viewedHero=null;closeMore()}return}
 const scope=JSON.stringify([game().campaign?.instanceId32537,game().campaign?.currentQuest,game().campaign?.day]);if(scope!==lastScope||lastControlled!==player()){viewedHero=null;lastEnemyFocus=null;lastScope=scope;lastControlled=player()}
 if(viewedHero&&!roster().includes(viewedHero))viewedHero=null;
 flag(document.body,'ascPhoneMap1074',view==='map');flag(document.body,'ascPhoneInspect1074',!!viewedHero);
 const h=viewedHero||player(),t=game().tiles[tileKey(point(h))]||{},inStasis=window.ascStatusRules33627?.offBoard(unit(h));
 text(by('phoneLocation1074'),inStasis?'Temporal Stasis':t.name||'Current Location');
 text(by('phoneTerrain1074'),inStasis?'Off the battlefield':[t.terrain||t.type,'CURRENT LOCATION'].filter(Boolean).join(' · '));
 text(by('phoneLocationSub1074'),inStasis?'':'Here: '+roster().filter(who=>tileKey(point(who))===tileKey(point(h))).join(' · '));
 text(by('phoneQuestName1074'),game().campaign?.currentQuest||'Objectives');by('phoneQuest1074').title=by('questTitle')?.textContent||'Quest and objectives';
 renderTurn();miniMap(h);renderEnemies(t,inStasis);renderParty();syncWagonAction();syncActionSheet();syncRitualDetails(t);window.ascBattlefieldInspector1061?.renderPhone(h);
 const dock=by('ascMobileDock3361'),map=dock?.querySelector('[data-pane="map"]');if(map){map.innerHTML='<span aria-hidden="true">◆</span><br>Location';map.setAttribute('aria-label','Current Location');map.onclick=()=>{viewedHero=null;window.ascMobile3367?.close?.();window.ascMobile3361?.closeDrawers?.();setView('battle')}}
}
function install(){
 if(installed)return;installed=true;ensure();window.ascStatusInfo1081?.sync();
 const prior=window.render;if(typeof prior==='function')window.render=function(){const out=prior.apply(this,arguments);window.ascStatusInfo1081?.sync();schedule();return out};
 for(const id of ['board','phase','status','heroSummaryName','questTitle','heroSummaryStatuses']){const el=by(id);if(el)new MutationObserver(schedule).observe(el,{childList:true,subtree:true,characterData:true})}
 for(const id of ['questObjectivePanel','locPanel']){
  const panel=by(id);
  if(panel)new MutationObserver(schedule).observe(panel,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['disabled','hidden']});
 }
 new MutationObserver(schedule).observe(document.body,{attributes:true,attributeFilter:['class','data-asc-adventure-active']});
 const lobby=by('gameLobby');if(lobby){new MutationObserver(schedule).observe(lobby,{attributes:true,attributeFilter:['class','style']});
 // Native selection rebuilds its card rail. Restore the swipe position and
 // selected button after that rebuild so choosing a later Hero never jumps back.
 lobby.addEventListener('click',event=>{if(!media.matches)return;const tile=event.target.closest?.('.heroTile3299'),rail=tile?.closest('.heroRail3299'),box=rail?.closest('.heroSelector3299');if(!box?.id||!tile?.dataset.h)return;const id=box.id,hero=tile.dataset.h,left=rail.scrollLeft;requestAnimationFrame(()=>{const next=by(id)?.querySelector('.heroRail3299'),b=next?.querySelector('[data-h="'+CSS.escape(hero)+'"]');if(!next||!b)return;next.scrollLeft=left;b.focus({preventScroll:true})})},true);
 }
 const panel=by('enemyPanel');if(panel)new MutationObserver(()=>{if(panel.classList.contains('hidden')&&lastEnemyFocus){const info=lastEnemyFocus;lastEnemyFocus=null;requestAnimationFrame(()=>{by('phoneEnemies1074')?.querySelector('[data-phone-enemy="'+CSS.escape(info.key)+'"]')?.focus({preventScroll:true})})}}).observe(panel,{attributes:true,attributeFilter:['class']});
 by('board')?.addEventListener('click',event=>{if(active()&&viewedHero&&!event.target.closest('.enemy')){event.preventDefault();event.stopImmediatePropagation()}},true);
 const nativeZoom=Number(getComputedStyle(document.documentElement).getPropertyValue('--asc-mobile-map-zoom'));mapZoom=nativeZoom>=.8?nativeZoom:1;document.documentElement.style.setProperty('--asc-mobile-map-zoom',String(mapZoom));
 media.addEventListener('change',schedule);addEventListener('resize',schedule);window.visualViewport?.addEventListener('resize',schedule);
 window.ascPhone1074={version:'10.78',ready:()=>installed,render,openMap,closeMap:()=>setView('battle'),openActions:openMore,closeActions:closeMore,view:()=>({screen:view,hero:viewedHero||player(),readOnly:!!viewedHero})};schedule();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
})();


/* v10.78 — party chat on the existing authenticated room socket.
 * Intentionally separate from game state, action guards, and phase workers. */
(()=>{
'use strict';
const by=id=>document.getElementById(id),HEROES=new Set(['Aldric','Lyra','Elara','Vaelis','Rowan','Seraphine','Thorne','Cassian','Kael','Mira','Malachar','Garruk','Veyra','Mordren','Lucien','Asha']);
let room='',hero='',epoch='',messages=[],readSeq=0,historyReady=false,socket=null,originalMessage=null,lastHistoryRequest=0,dialog=null,opener=null,pending=null,retry=null,notice='',installed=false;
const session=()=>{try{return mpMode==='remote'&&mpRoom&&HEROES.has(mpRole)?{room:String(mpRoom),hero:mpRole,socket:mpSocket}:null}catch{return null}};
const available=()=>!!session();
const ready=()=>!!socket&&socket.readyState===WebSocket.OPEN&&historyReady;
const unread=()=>messages.filter(m=>m.seq>readSeq&&m.hero!==hero).length;
function markRead(){readSeq=Math.max(readSeq,messages.at(-1)?.seq||0)}
function wire(type,data={}){const s=session();if(!s||s.room!==room||s.hero!==hero||s.socket!==socket||socket?.readyState!==WebSocket.OPEN)return false;try{socket.send(JSON.stringify({type,room,from:hero,data}));return true}catch{return false}}
function validMessage(m){return m&&Number.isSafeInteger(m.seq)&&m.seq>0&&HEROES.has(m.hero)&&typeof m.text==='string'&&m.text.length>0&&m.text.length<=500&&typeof m.clientId==='string'&&typeof m.at==='string'&&Number.isFinite(Date.parse(m.at))}
function epochChanged(next){if(typeof next!=='string'||!next||next.length>96)return false;if(epoch!==next){epoch=next;messages=[];readSeq=0;pending=null;retry=null;notice='';historyReady=false}return true}
function merge(list){const map=new Map(messages.map(m=>[m.seq,m]));for(const m of list)if(validMessage(m))map.set(m.seq,m);messages=[...map.values()].sort((a,b)=>a.seq-b.seq).slice(-100);}
function acknowledge(m){if(!m||m.hero!==hero)return;const id=pending?.id||retry?.id;if(!id||m.clientId!==id)return;const input=by('chatInput1078'),sent=pending?.text||retry?.text;if(input&&input.value.trim()===sent)input.value='';pending=null;retry=null;notice='';}
function receive(m){
 if(m?.from!=='SERVER'||m.room!==room)return false;
 const d=m.data||{};
 if(m.type==='PARTY_CHAT_HISTORY1078'){
  const first=!historyReady,previous=epoch;if(!epochChanged(d.epoch)||!Array.isArray(d.messages))return true;
  merge(d.messages);historyReady=true;if(!previous||previous!==epoch)markRead();for(const item of d.messages)acknowledge(item);
  if(dialog?.open)markRead();renderMessages();sync();return true;
 }
 if(m.type==='PARTY_CHAT_MESSAGE1078'){
  if(!epochChanged(d.epoch)||!validMessage(d.message))return true;
  merge([d.message]);acknowledge(d.message);if(dialog?.open)markRead();renderMessages();sync();return true;
 }
 if(m.type==='PARTY_CHAT_REJECTED1078'){
  if(pending&&d.id===pending.id){pending=null;retry=null;notice=String(d.reason||'Message rejected.').slice(0,200);sync()}return true;
 }
 return false;
}
function attach(next){
 socket=next;historyReady=false;lastHistoryRequest=0;
 if(!socket)return;
 const current=socket,prior=current.onmessage;originalMessage=prior;
 // The native handler dispatches gameplay packets; chat packets never reach
 // state replication, debug snapshots, or action-lock wrappers.
 current.onmessage=function(ev){if(current!==socket){return prior?.call(this,ev)}let packet;try{packet=JSON.parse(ev.data)}catch{}if(packet&&receive(packet))return;return prior?.call(this,ev)};
}
function newSession(s){
 if(room===(s?.room||'')&&hero===(s?.hero||''))return;
 if(dialog?.open)close();
 room=s?.room||'';hero=s?.hero||'';epoch='';messages=[];readSeq=0;historyReady=false;pending=null;retry=null;notice='';socket=null;
 if(by('chatInput1078'))by('chatInput1078').value='';renderMessages();
}
function button(id,label,host){if(!host||by(id))return;const b=document.createElement('button');b.type='button';b.id=id;b.dataset.partyChat1078='';b.hidden=true;b.append(document.createTextNode(label+' '));const u=document.createElement('span');u.className='chatUnread1078';u.hidden=true;b.append(u);b.onclick=open;host.append(b)}
function installButtons(){button('desktopChat1078','Party Chat',document.querySelector('.app>.top>span'));button('lobbyChat1078','Party Chat',document.querySelector('#partyLobby32716 .partyActions32716'))}
function sync(){
 const s=session(),count=unread();
 for(const b of document.querySelectorAll('[data-party-chat1078]')){b.hidden=!s;const label='Party Chat'+(count?' — '+count+' unread':'');if(b.getAttribute('aria-label')!==label)b.setAttribute('aria-label',label);const badge=b.querySelector('.chatUnread1078');if(badge){badge.hidden=!count;const value=count>99?'99+':String(count);if(badge.textContent!==value)badge.textContent=value}}
 if(!dialog)return;const status=by('chatConnection1078'),input=by('chatInput1078'),send=by('chatSend1078'),meta=by('chatStatus1078'),title=by('chatRoom1078');
 const connection=ready()?'Connected · '+hero:s?'Connecting / reconnecting…':'Not in a multiplayer room';
 if(status.textContent!==connection)status.textContent=connection;
 if(title.textContent!==room)title.textContent=room;
 input.readOnly=!!pending;send.disabled=!ready()||!!pending||!input.value.trim();
 const label=pending?'Sending…':retry?'Retry':'Send';if(send.textContent!==label)send.textContent=label;
 const detail=notice||(!ready()?'Messages cannot be sent until the room reconnects.':'Room chat · 500 characters maximum');
 if(meta.textContent!==detail)meta.textContent=detail;
}
function renderMessages(){
 const list=by('chatMessages1078');if(!list)return;const near=list.scrollHeight-list.scrollTop-list.clientHeight<70,oldTop=list.scrollTop;
 const frag=document.createDocumentFragment();
 if(!messages.length){const p=document.createElement('p');p.className='chatEmpty1078';p.textContent='No messages yet. Say hello to your party.';frag.append(p)}
 for(const m of messages){const item=document.createElement('article');item.className='chatMessage1078'+(m.hero===hero?' chatOwn1078':'');item.dataset.seq=String(m.seq);const head=document.createElement('div');head.className='chatMessageHead1078';const who=document.createElement('strong');who.textContent=m.hero+(m.hero===hero?' · You':'');const t=document.createElement('time');t.dateTime=m.at;t.textContent=new Date(m.at).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'});head.append(who,t);const body=document.createElement('p');body.textContent=m.text;item.append(head,body);frag.append(item)}
 list.replaceChildren(frag);if(near||!list.dataset.rendered)list.scrollTop=list.scrollHeight;else list.scrollTop=oldTop;list.dataset.rendered='1';
}
function resize(){if(!dialog)return;const vv=window.visualViewport;dialog.style.setProperty('--chat-vh',Math.round(vv?.height||innerHeight)+'px');dialog.style.setProperty('--chat-vtop',Math.round(vv?.offsetTop||0)+'px');dialog.style.setProperty('--chat-vleft',Math.round(vv?.offsetLeft||0)+'px');dialog.style.setProperty('--chat-vw',Math.round(vv?.width||innerWidth)+'px')}
function ensureDialog(){
 if(dialog)return;dialog=document.createElement('dialog');dialog.id='partyChat1078';dialog.setAttribute('aria-labelledby','chatTitle1078');
 dialog.innerHTML='<header class="chatHead1078"><div><div class="chatKicker1078">ASCENDANCE · PARTY</div><h2 id="chatTitle1078">Party Chat</h2><div id="chatConnection1078" role="status"></div><div id="chatRoom1078"></div></div><button id="chatClose1078" type="button" autofocus>Close</button></header><div id="chatMessages1078" role="log" aria-label="Party messages" aria-live="polite" aria-relevant="additions"></div><form id="chatForm1078"><label class="chatSr1078" for="chatInput1078">Message your party</label><div class="chatCompose1078"><textarea id="chatInput1078" maxlength="500" rows="2" placeholder="Message your party…" enterkeyhint="send" autocomplete="off"></textarea><button id="chatSend1078" type="submit" disabled>Send</button></div><p id="chatStatus1078" role="status"></p></form>';
 document.body.appendChild(dialog);by('chatClose1078').onclick=close;dialog.addEventListener('cancel',e=>{e.preventDefault();close()});dialog.addEventListener('close',()=>{if(!dialog.open&&opener?.isConnected){opener.focus({preventScroll:true});opener=null}});
 by('chatForm1078').addEventListener('submit',e=>{e.preventDefault();submit()});by('chatInput1078').addEventListener('input',()=>{notice='';if(retry&&retry.text!==by('chatInput1078').value.trim())retry=null;sync()});
 by('chatInput1078').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();submit()}});
 resize();window.visualViewport?.addEventListener('resize',resize);window.visualViewport?.addEventListener('scroll',resize);window.addEventListener('resize',resize);
}
function open(){tick();if(!available())return false;ensureDialog();if(dialog.open)return true;opener=document.activeElement;markRead();renderMessages();sync();resize();try{dialog.showModal()}catch{dialog.setAttribute('open','')}by('chatMessages1078').scrollTop=by('chatMessages1078').scrollHeight;by('chatClose1078').focus({preventScroll:true});return true}
function close(){if(!dialog?.open)return;markRead();try{dialog.close()}catch{dialog.removeAttribute('open')}if(opener?.isConnected)opener.focus({preventScroll:true});opener=null;sync()}
function submit(){
 if(!ready()||pending||!dialog)return false;const input=by('chatInput1078'),text=input.value.trim();if(!text||text.length>500)return false;
 const id=retry?.text===text?retry.id:(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2));
 pending={id,text,at:Date.now()};retry={id,text};notice='';if(!wire('PARTY_CHAT_SEND1078',{id,text})){pending=null;notice='Message not sent. Reconnect and retry.'}sync();return !notice
}
function tick(){
 const s=session();newSession(s);
 if((s?.socket||null)!==socket){if(pending){pending=null;notice='Connection interrupted. Retry when connected.'}attach(s?.socket||null)}
 if(socket?.readyState===WebSocket.OPEN&&!historyReady&&Date.now()-lastHistoryRequest>1800){lastHistoryRequest=Date.now();wire('PARTY_CHAT_HISTORY_REQUEST1078')}
 if(pending&&Date.now()-pending.at>8000){pending=null;notice='No delivery confirmation. Tap Retry to send the same message safely.'}
 installButtons();sync();
}
function boot(){if(installed)return;installed=true;tick();setInterval(tick,250)}
 window.ascPartyChat1078={ready:()=>installed,available,open,close,state:()=>({room,hero,epoch,connected:ready(),unread:unread(),messages:messages.map(m=>({...m}))})};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
