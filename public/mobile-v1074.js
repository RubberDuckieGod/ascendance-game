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
const markupCache=new WeakMap();
const html=(el,value)=>{if(el&&markupCache.get(el)!==value){el.innerHTML=value;markupCache.set(el,value)}};
// Keep the same button instance during rendering, including AP/HP updates.
// The browser normalizes markup; comparing a raw string with innerHTML caused
// unchanged cards to detach during a touch/scroll.
function syncCards(el,markup,attr){
 if(!el)return;const template=document.createElement('template');template.innerHTML=markup;
 const old=new Map([...el.children].map(b=>[b.getAttribute(attr),b]));let index=0;
 for(const incoming of [...template.content.children]){const key=incoming.getAttribute(attr);let node=old.get(key);if(node){old.delete(key);for(const a of [...node.attributes])if(!incoming.hasAttribute(a.name))node.removeAttribute(a.name);for(const a of [...incoming.attributes])if(node.getAttribute(a.name)!==a.value)node.setAttribute(a.name,a.value);if(markupCache.get(node)!==incoming.innerHTML){node.innerHTML=incoming.innerHTML;markupCache.set(node,incoming.innerHTML)}}else{node=incoming;markupCache.set(node,node.innerHTML)}if(el.children[index]!==node)el.insertBefore(node,el.children[index]||null);index++}
 for(const node of old.values())node.remove();
}
const text=(el,value)=>{value=String(value??'');if(el&&el.textContent!==value)el.textContent=value};
const visibleControl=e=>!!e&&!e.hidden&&!e.closest('.hidden')&&getComputedStyle(e).display!=='none';
const enemies=t=>(t?.enemies||[]).filter(e=>Number(e.hp)>0);
const enemyKey=(e,i)=>String(e.roomEnemyId3301||e.enemyUid1074||e.uid||i);
function active(){const lobby=by('gameLobby');return media.matches&&!!game()?.tiles&&(!lobby||lobby.classList.contains('hidden')||getComputedStyle(lobby).display==='none')}
function schedule(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;render()})}
function ensure(){
 if(by('ascPhone1074'))return;
 const shell=document.createElement('section');shell.id='ascPhone1074';shell.setAttribute('aria-label','Adventure');
 shell.innerHTML=`<header class="phoneHeader1074"><div><span class="phoneEyebrow1074">ASCENDANCE</span><div id="phoneRound1074"></div></div><div class="phoneHeaderTools1074"><button id="phoneChat1078" type="button" data-party-chat1078 hidden aria-label="Party Chat"><span aria-hidden="true">✉</span><small>Chat</small><span class="chatUnread1078" hidden></span></button><button id="phoneSound1074" type="button" aria-label="Sound Settings" title="Sound Settings"><span aria-hidden="true">♫</span><small>Sound</small></button><button id="phoneQuest1074" class="phoneQuest1074" aria-label="Open Quest and objectives"><span>QUEST</span><b id="phoneQuestName1074"></b><span aria-hidden="true">›</span></button></div></header><div id="phoneTurn1074" class="phoneTurn1074" role="status"></div><main id="phoneMain1074"><section id="phoneVictory1079" class="phoneVictory1079 hidden" aria-label="Quest victory"><div><b id="phoneVictoryTitle1079"></b><span id="phoneVictoryDetail1079"></span></div><button id="phoneVictoryAction1079" type="button">Proceed to Downtime</button></section><section class="phoneScene1074"><div class="phoneLocationHead1074"><div><div id="phoneTerrain1074" class="phoneEyebrow1074"></div><h1 id="phoneLocation1074"></h1><div id="phoneLocationSub1074"></div></div><button id="phoneMiniMap1074" class="phoneMiniMap1074"><span class="phoneMiniGrid1074" id="phoneMiniGrid1074" aria-hidden="true"></span><span>Full map <b aria-hidden="true">›</b></span></button></div><div class="phoneSceneLabel1074"><span id="phoneEnemyCount1074"></span><button id="phoneLocationInfo1074">Location details</button></div><div id="phoneEnemies1074" class="phoneEnemies1074"></div><div id="phoneQuiet1074" class="phoneQuiet1074"></div></section><section class="phoneParty1074" aria-label="Party"><div class="phoneSectionHead1074"><h2>Party</h2><span>Tap a Hero to view their Location</span></div><div id="phonePartyGrid1074" class="phonePartyGrid1074"></div></section><div id="phoneSituation1074" class="phoneSituation1074"></div></main><footer id="phoneCommands1074" class="phoneCommands1074"><button data-phone-command="attack"><b>Attack</b><span>1 Action</span></button><button data-phone-command="cards"><b>Cards</b><span id="phoneHandCount1074">Hero hand</span></button><button data-phone-command="move"><b>Move</b><span>Open map</span></button><button data-phone-command="explore"><b>Explore</b><span>1 Action</span></button><button data-phone-command="search"><b>Search</b><span>1 Action</span></button><button data-phone-command="more"><b>Actions</b><span>More options</span></button></footer><div id="phoneMapBar1074" class="phoneMapBar1074"><button id="phoneMapBack1074">‹ Location</button><button id="phoneMapCenter1074">Center Hero</button><button id="phoneMapOut1074" aria-label="Zoom out map">−</button><button id="phoneMapIn1074" aria-label="Zoom in map">＋</button></div></section>`;
 document.body.appendChild(shell);
 const sheet=document.createElement('section');sheet.id='phoneMore1074';sheet.className='hidden';sheet.setAttribute('role','dialog');sheet.setAttribute('aria-modal','true');sheet.setAttribute('aria-labelledby','phoneMoreTitle1074');sheet.tabIndex=-1;
 sheet.innerHTML='<header><div><span class="phoneEyebrow1074">YOUR HERO</span><h2 id="phoneMoreTitle1074">Actions</h2></div><button id="phoneMoreClose1074">Close</button></header><div id="phoneMoreBody1074"></div>';
 document.body.appendChild(sheet);
 by('phoneQuest1074').onclick=()=>window.ascMobile33610?.openQuest?.();
 by('phoneSound1074').onclick=()=>window.ascendanceAudio33617?.showSettings?.();
 by('phoneVictoryAction1079').onclick=()=>{if(game()?.campaign?.downtime)openInventoryScreen('downtime');else window.proceedAfterQuest32920?.()};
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
function openMore(){
 ensure();moreOpener=document.activeElement;text(by('phoneMoreTitle1074'),'Actions');
 const body=by('phoneMoreBody1074');body.replaceChildren();
 const groups=[['Hero Actions',controls()],['Quest Actions',[...by('questObjectivePanel')?.querySelectorAll('button')||[]].filter(visibleControl)]];
 for(const [title,buttons]of groups){if(!buttons.length)continue;const heading=document.createElement('h3');heading.textContent=title;body.append(heading);const list=document.createElement('div');list.className='phoneMoreButtons1074';for(const original of buttons){const b=document.createElement('button'),resolve=currentControl(original);b.textContent=original.textContent.trim();b.disabled=!!original.disabled||!!viewedHero;b.title=original.title;b.onclick=()=>{const current=resolve();if(!current||current.disabled||viewedHero)return;closeMore();current.click();schedule()};list.append(b)}body.append(list)}
 const tools=document.createElement('div');tools.className='phoneMoreButtons1074';for(const [label,fn]of [['Inventory',()=>openInventoryScreen('inventory')],['Hero abilities',()=>window.ascMobile3361?.openDrawer?.('hero')],['Sound Settings',()=>window.ascendanceAudio33617?.showSettings?.()],['Debug',()=>window.ascDiagnostics1079?.open?.()],...(window.ascPartyChat1078?.available?.()?[['Party Chat',()=>window.ascPartyChat1078.open()]]:[])]){const b=document.createElement('button');b.textContent=label;b.onclick=()=>{closeMore();fn()};tools.append(b)}body.append(tools);showMore();
}
function showMore(){by('phoneMore1074').classList.remove('hidden');flag(document.body,'ascPhoneSheet1074',true);by('phoneMoreClose1074').focus({preventScroll:true})}
function closeMore(){by('phoneMore1074')?.classList.add('hidden');flag(document.body,'ascPhoneSheet1074',false);if(moreOpener?.isConnected)moreOpener.focus({preventScroll:true});moreOpener=null}
function openLocation(){
 const h=viewedHero||player(),t=game()?.tiles?.[tileKey(point(h))];if(!t)return;moreOpener=document.activeElement;text(by('phoneMoreTitle1074'),t.name||'Location');
 const rules=[['Terrain',t.terrain||t.type||'—'],['Special rules',t.special||'None.'],['First reveal',t.reveal||'None.'],['Ongoing effect',t.ongoing||'None.']];
 html(by('phoneMoreBody1074'),rules.map(([label,value])=>`<section class="phoneLocationRule1074"><h3>${label}</h3><p>${esc(value)}</p></section>`).join(''));showMore();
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
function renderEnemies(t){
 const list=enemies(t),focus=document.activeElement?.dataset?.phoneEnemy,here=tileKey(point(viewedHero||player()));
 syncCards(by('phoneEnemies1074'),list.map((e,i)=>{const ref=safe(()=>enemyReference1071(e),{data:{}}),id=ref.id||ref.data.id||safe(()=>ascLocationQuestRules33627.enemyPortraitId(e,typeof ENEMY_WORKBOOK_320==='undefined'?{}:ENEMY_WORKBOOK_320),''),hp=Number(e.hp),max=Math.max(1,Number(e.max??e.maxHp??ref.data.hp??hp)),conditions=(e.conditions||[]).map(c=>typeof c==='string'?c:c.name).join(' · '),range=safe(()=>enemyMapRangeBadge1073(e),'');return `<button class="phoneEnemy1074" data-phone-enemy="${esc(enemyKey(e,i))}" aria-label="Inspect ${esc(e.name)}"><span class="phoneEnemyArt1074"><span aria-hidden="true">◆</span>${/^E\d{3}$/.test(id)?`<img src="/assets/enemy-${id.toLowerCase()}.jpg" alt="" loading="eager">`:''}</span><span class="phoneEnemyInfo1074"><b>${esc(e.name)}</b><span class="phoneEnemyStats1074">${range}<span>♥ ${hp}/${max}</span></span><span class="phoneHealthTrack1074" aria-hidden="true"><i style="width:${Math.max(0,Math.min(100,100*hp/max))}%"></i></span><span class="phoneEnemyConditions1074">${esc(conditions||'Tap for abilities')}</span></span></button>`}).join(''),'data-phone-enemy');
 [...by('phoneEnemies1074').children].forEach((b,i)=>{b.onclick=()=>{lastEnemyFocus={key:b.dataset.phoneEnemy,location:here};b.focus({preventScroll:true});inspectEnemy1071(list[i])}});
 if(focus)by('phoneEnemies1074').querySelector('[data-phone-enemy="'+CSS.escape(focus)+'"]')?.focus({preventScroll:true});
 text(by('phoneEnemyCount1074'),list.length?list.length+' enem'+(list.length===1?'y':'ies')+' here':'Location');
 flag(by('phoneQuiet1074'),'hidden',!!list.length);flag(by('phoneEnemies1074'),'hidden',!list.length);
 const h=viewedHero||player(),near=Object.entries(game().tiles).filter(([k])=>k!==here).reduce((n,[,tile])=>n+enemies(tile).length,0);
 html(by('phoneQuiet1074'),`<img src="/assets/${esc(h.toLowerCase())}.jpg" alt=""/><div><span class="phoneEyebrow1074">${viewedHero?'PARTY VIEW':'EXPLORATION'}</span><h2>No enemies here</h2><p>${near?near+' enem'+(near===1?'y remains':'ies remain')+' on the revealed map.':'The revealed map is clear.'}</p><p>${viewedHero?'View the map, or return to your Hero to take an Action.':'Open the map to travel, or choose an Action below.'}</p></div>`);
}
function renderParty(){
 const mine=player(),turn=safe(()=>ascRoomTurn33618.state()?.turnHero,null),focus=document.activeElement?.dataset?.phoneHero;
 syncCards(by('phonePartyGrid1074'),roster().map(h=>{const b=unit(h)||{},hp=Number(b.hp||0),max=Math.max(1,safe(()=>ascStatusRules33627.maxHp(game(),h),Number(b.maxHp||hp))),actions=safe(()=>heroActionCount(h),0),loc=game().tiles[tileKey(point(h))]?.name||'Unknown Location',statuses=safe(()=>heroStatuses(h),[]).map(x=>typeof x==='string'?x:x.name).filter(Boolean).join(' · ');return `<button class="phoneHero1074${h===mine?' isControlled':''}${h===turn?' isTurn':''}${h===viewedHero?' isViewed':''}${hp<=0?' isDown':''}" data-phone-hero="${esc(h)}" ${h===mine?'aria-current="true"':''} aria-label="View ${esc(h)} at ${esc(loc)}. Health ${hp} of ${max}. ${actions} Actions. ${esc(statuses||'No Conditions')}" title="${esc(statuses||'No Conditions')}"><img src="/assets/${esc(h.toLowerCase())}.jpg" alt=""/><span><span class="phoneHeroName1074"><b>${esc(h)}</b><small>${h===mine?'YOU':h===turn?'TURN':''}</small></span><span class="phoneHeroVitals1074">♥ ${hp}/${max}<span>${actions} AP</span></span><span class="phoneHealthTrack1074" aria-hidden="true"><i style="width:${Math.max(0,Math.min(100,100*hp/max))}%"></i></span><span class="phoneHeroPlace1074">${esc(loc)}</span>${statuses?'<span class="phoneHeroConditions1074">'+esc(statuses)+'</span>':''}</span></button>`}).join(''),'data-phone-hero');
 for(const b of by('phonePartyGrid1074').children)b.onclick=()=>{viewedHero=b.dataset.phoneHero===mine?null:b.dataset.phoneHero;render();by('phoneMain1074').scrollTop=0};
 if(focus)by('phonePartyGrid1074').querySelector('[data-phone-hero="'+CSS.escape(focus)+'"]')?.focus({preventScroll:true});
}
function renderTurn(){
 const h=player(),turn=safe(()=>ascRoomTurn33618.state(),null),remote=safe(()=>ascRoomTurn33618.online(),false),actions=safe(()=>heroActionCount(h),0),resolving=!!turn?.resolving||!/Hero Phase/i.test(game()?.phase||'');
 const label=resolving?(turn?.resolving?'Enemy / World Phase · Resolving':'Resolving · '+(game().phase||'Enemy Phase')):remote?turn?.turnHero===h?'Your turn · '+h:turn?.turnHero?turn.turnHero+'’s turn':'Ready for the next Hero':h+' · Your Hero';
 html(by('phoneTurn1074'),`<span><i class="phoneTurnDot1074${resolving?' resolving':''}" aria-hidden="true"></i><span>${esc(label)}${viewedHero?'<small class="phoneViewing1074">Viewing '+esc(viewedHero)+' · Read only</small>':''}</span></span>${viewedHero?'<button id="phoneReturn1074">Back to my Hero</button>':'<b>'+actions+' Action'+(actions===1?'':'s')+'</b>'}`);
 if(by('phoneReturn1074'))by('phoneReturn1074').onclick=()=>{viewedHero=null;render();const target=view==='map'?by('phoneMapBack1074'):by('phonePartyGrid1074').querySelector('[data-phone-hero="'+CSS.escape(player())+'"]');target?.focus({preventScroll:true});if(view==='map')requestAnimationFrame(centerMap)};
 text(by('phoneRound1074'),'Round '+game().round+' · '+(game().phase||'Adventure'));
 const count=safe(()=>h==='Aldric'?game().heroHand.length:h==='Lyra'?game().lyraHand.length:h==='Seraphine'?game().seraphineHand.length:unit(h).hand.length,0);text(by('phoneHandCount1074'),count+' in hand');
 for(const b of by('phoneCommands1074').children){const cmd=b.dataset.phoneCommand,original=by(cmd);b.disabled=!!viewedHero||(['attack','explore','search'].includes(cmd)&&(!original||original.disabled));if(cmd==='move')b.disabled=!!viewedHero;b.title=original?.title||''}
 text(by('phoneSituation1074'),viewedHero?'This is a party view. Your Hero and turn remain unchanged.':by('status')?.textContent||'');
 const headerHeight=by('ascPhone1074').querySelector('.phoneHeader1074').offsetHeight+by('phoneTurn1074').offsetHeight;document.body.style.setProperty('--phone-head',headerHeight+'px');
 const commandHeight=by('phoneCommands1074').offsetHeight;if(commandHeight>0)document.body.style.setProperty('--phone-commands',commandHeight+'px');
}
function render(){
 if(!document.body)return;ensure();const on=active();flag(document.body,'ascPhone1074',on);
 if(!on){flag(document.body,'ascPhoneMap1074',false);if(!media.matches){view='battle';viewedHero=null;closeMore()}return}
 const scope=JSON.stringify([game().campaign?.instanceId32537,game().campaign?.currentQuest,game().campaign?.day]);if(scope!==lastScope||lastControlled!==player()){viewedHero=null;lastEnemyFocus=null;lastScope=scope;lastControlled=player()}
 if(viewedHero&&!roster().includes(viewedHero))viewedHero=null;
 flag(document.body,'ascPhoneMap1074',view==='map');flag(document.body,'ascPhoneInspect1074',!!viewedHero);
 const h=viewedHero||player(),t=game().tiles[tileKey(point(h))]||{};
 text(by('phoneLocation1074'),t.name||'Current Location');text(by('phoneTerrain1074'),[t.terrain||t.type,'CURRENT LOCATION'].filter(Boolean).join(' · '));
 text(by('phoneLocationSub1074'),'Here: '+roster().filter(who=>tileKey(point(who))===tileKey(point(h))).join(' · '));
 text(by('phoneQuestName1074'),game().campaign?.currentQuest||'Objectives');by('phoneQuest1074').title=by('questTitle')?.textContent||'Quest and objectives';
 renderTurn();miniMap(h);renderEnemies(t);renderParty();
 const campaign=game().campaign,victory=campaign?.questStatus?.[campaign.currentQuest]==='Completed'&&(campaign?.afterQuestExplore32920?.active||campaign?.downtime);flag(by('phoneVictory1079'),'hidden',!victory);if(victory){text(by('phoneVictoryTitle1079'),campaign.currentQuest+' COMPLETE');text(by('phoneVictoryDetail1079'),campaign.downtime?'Campaign Downtime':'Rewards secured · optional free exploration');text(by('phoneVictoryAction1079'),campaign.downtime?'Open Downtime':'Proceed to Downtime');}
 const dock=by('ascMobileDock3361'),map=dock?.querySelector('[data-pane="map"]');if(map){map.innerHTML='<span aria-hidden="true">◆</span><br>Location';map.setAttribute('aria-label','Current Location');map.onclick=()=>{viewedHero=null;window.ascMobile3367?.close?.();window.ascMobile3361?.closeDrawers?.();setView('battle')}}
}
function install(){
 if(installed)return;installed=true;ensure();
 const prior=window.render;if(typeof prior==='function')window.render=function(){const out=prior.apply(this,arguments);schedule();return out};
 for(const id of ['board','phase','status','heroSummaryName','questTitle','heroSummaryStatuses']){const el=by(id);if(el)new MutationObserver(schedule).observe(el,{childList:true,subtree:true,characterData:true})}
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
 window.ascPhone1074={version:'10.79',ready:()=>installed,render,openMap,closeMap:()=>setView('battle'),openActions:openMore,closeActions:closeMore,view:()=>({screen:view,hero:viewedHero||player(),readOnly:!!viewedHero})};schedule();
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


/* v10.79: mobile Debug entry point and bounded, redacted room diagnostics.
 * Chat text, auth tokens, and serialized save payloads are never collected. */
(()=>{
'use strict';
const by=id=>document.getElementById(id),safe=(fn,fb=null)=>{try{return fn()??fb}catch{return fb}};
const clean=(v,n=220)=>typeof v==='string'?v.replace(/[\x00-\x1f\x7f]/g,' ').replace(/(?:Bearer\s+|(?:token|password|authorization|secret)\s*[=:]\s*)[^\s,;]+/gi,'[redacted]').slice(0,n):null;
let installed=false,socket=null,serverReport=null,roomKey='',events=[],debug=null,wrappedCheck=null,wrappedProceed=null;
const online=()=>safe(()=>mpMode==='remote'&&!!mpRoom,false);
const socketReady=()=>online()&&safe(()=>mpSocket?.readyState===WebSocket.OPEN,false);
function snapshot(){const game=safe(()=>g),c=game?.campaign,t=safe(()=>window.ascRoomTurn33618?.state?.(),{}),q=c?.q001;
 return {release:'10.79',room:safe(()=>String(mpRoom||'')),hero:safe(()=>controlledHero()),connected:socketReady(),joinReady:safe(()=>!!mpJoinReady),revision:safe(()=>Number(mpRoomRevision||0)),quest:c?.currentQuest||null,event:c?.activeEvent||null,day:c?.day||null,round:game?.round||null,phase:game?.phase||null,status:c?.questStatus?.[c?.currentQuest]||null,downtime:!!c?.downtime,afterQuest:!!c?.afterQuestExplore32920?.active,turnHero:t.turnHero||null,resolving:!!t.resolving,actions:t.actions||null,seq:t.seq||null,party:(game?.partyHeroes||[]).map(hero=>{const b=safe(()=>ascStatusRules33627.body(game,hero),{});return {hero,hp:b.hp??null,actions:b.actions??null}}),q001:c?.currentQuest==='Q001'&&q?{captainSpawned:!!q.captainSpawned,captainDefeated:!!q.captainDefeated,rescued:q.rescued,villagers:q.villagers,lost:q.lost,fires:q.fires,resolved:!!q.resolved,lookout:Object.values(game.tiles||{}).some(t=>t.id==='L006')}:null,lastOutcome:c?.lastQuestOutcome?{quest:c.lastQuestOutcome.quest,outcome:c.lastQuestOutcome.outcome,day:c.lastQuestOutcome.day}:null,ledger:{combat:game?.combatAuthority3301?.seq??null,resource:game?.resourceAuthority3310?.seq??null,hero:game?.heroAuthority3303?.seq??null,phase:game?.phaseAuthority3311?.seq??null,epoch:game?.questTransitionAuthority33626?.epoch??null}};
}
function add(kind,detail={}){events.push({at:new Date().toISOString(),kind:clean(kind,64),type:clean(detail.type,64),reason:clean(detail.reason),revision:Number.isFinite(detail.revision)?detail.revision:null});if(events.length>100)events.shift()}
function packet(event){let m;try{m=JSON.parse(event.data)}catch{return}if(m?.room!==safe(()=>mpRoom)||m.from!=='SERVER')return;
 if(m.type==='DEBUG_STATE1079'){serverReport=m.data;return}
 if(/^PARTY_CHAT_/.test(m.type)||/CREDENTIAL|AUTH_TOKEN/.test(m.type))return;
 if(/REJECTED|DENIED|_ACK|^TURN_STATE$|^ADVENTURE_RESUME$|^ROOM_STATE$|^STATE$/.test(m.type)){add('room-message',{type:m.type,reason:m.data?.reason,revision:m.revision});}
 if(m.type==='Q001_PROCEED_REJECTED1079'){safe(()=>log('Downtime not entered: '+clean(m.data?.reason)));safe(()=>window.render?.());}
}
function wire(type){if(!socketReady())return false;try{mpSocket.send(JSON.stringify({type,room:mpRoom,from:mpRole,data:{}}));return true}catch{return false}}
function report(){return {version:'10.79-diagnostics',device:{userAgent:navigator.userAgent,viewport:{width:innerWidth,height:innerHeight,visualWidth:Math.round(window.visualViewport?.width||innerWidth),visualHeight:Math.round(window.visualViewport?.height||innerHeight)},visibility:document.visibilityState},state:snapshot(),events:events.slice(-100),server:serverReport,legacyEvents:(window.ascDebug3271?.events||[]).slice(-60).map(x=>({t:x.t,dir:clean(x.dir,12),type:clean(x.type,64),revision:Number.isFinite(x.s?.rev)?x.s.rev:null}))};}
function open(){sync();wire('REQUEST_DEBUG1079');const b=by('ascDbg3271Btn');if(b){b.click();return true}return false}
function installNative(){
 const d=window.ascDebug3271;if(d&&d!==debug){debug=d;d.report=report;}
 if(window.checkQ001Objective&&window.checkQ001Objective!==wrappedCheck){
  const prior=window.checkQ001Objective;wrappedCheck=function(){const c=safe(()=>g.campaign),q=c?.q001;if(online()&&!safe(()=>window.ascRoomPhaseWorker33625?.executing?.(),false)&&c?.currentQuest==='Q001'&&q&&!c.downtime&&(c.questStatus?.Q001||'Available')==='Available'){
   // Suppress speculative client victory only. Authored failure checks and the
   // phase worker still execute through the existing rules.
   const alive=safe(()=>partyAllDefeated(),false),defeated=q.captainDefeated||q.captainSpawned&&!safe(()=>q001CaptainAlive(),true);
   if(defeated&&Number(q.rescued)>=2&&Number(q.fires)<5&&Number(q.lost||0)<3&&!alive)return;
  }return prior.apply(this,arguments)};window.checkQ001Objective=wrappedCheck;
 }
 if(window.proceedAfterQuest32920&&window.proceedAfterQuest32920!==wrappedProceed){
  const prior=window.proceedAfterQuest32920;wrappedProceed=function(){if(online()&&safe(()=>g.campaign.currentQuest)==='Q001'){if(!wire('Q001_PROCEED_DOWNTIME1079'))safe(()=>log('Reconnect to the room before entering Downtime.'));return false;}return prior.apply(this,arguments)};window.proceedAfterQuest32920=wrappedProceed;
 }
}
function sync(){const room=safe(()=>String(mpRoom||''),'');if(room!==roomKey){roomKey=room;serverReport=null;events=[]}
 const current=safe(()=>mpSocket);if(current!==socket){socket=current;if(socket){socket.addEventListener('message',packet);socket.addEventListener('close',()=>add('socket-close'));socket.addEventListener('error',()=>add('socket-error'));}}
 installNative();
}
function boot(){if(installed)return;installed=true;sync();setInterval(sync,300);window.addEventListener('error',e=>{if(e.message)add('client-error',{reason:e.message})});window.addEventListener('unhandledrejection',e=>add('unhandled-rejection',{reason:clean(e.reason?.message||String(e.reason))}));window.addEventListener('offline',()=>add('offline'));window.addEventListener('online',()=>add('online'));window.ascDiagnostics1079={open,report,ready:()=>installed,request:()=>wire('REQUEST_DEBUG1079')};}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
