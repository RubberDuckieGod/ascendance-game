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
const text=(el,value)=>{value=String(value??'');if(el&&el.textContent!==value)el.textContent=value};
const visibleControl=e=>!!e&&!e.hidden&&!e.closest('.hidden')&&getComputedStyle(e).display!=='none';
const enemies=t=>(t?.enemies||[]).filter(e=>Number(e.hp)>0);
const enemyKey=(e,i)=>String(e.roomEnemyId3301||e.enemyUid1074||e.uid||i);
function active(){const lobby=by('gameLobby');return media.matches&&!!game()?.tiles&&(!lobby||lobby.classList.contains('hidden')||getComputedStyle(lobby).display==='none')}
function schedule(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;render()})}
function ensure(){
 if(by('ascPhone1074'))return;
 const shell=document.createElement('section');shell.id='ascPhone1074';shell.setAttribute('aria-label','Adventure');
 shell.innerHTML=`<header class="phoneHeader1074"><div><span class="phoneEyebrow1074">ASCENDANCE</span><div id="phoneRound1074"></div></div><div class="phoneHeaderTools1074"><button id="phoneSound1074" type="button" aria-label="Sound Settings" title="Sound Settings"><span aria-hidden="true">♫</span><small>Sound</small></button><button id="phoneQuest1074" class="phoneQuest1074" aria-label="Open Quest and objectives"><span>QUEST</span><b id="phoneQuestName1074"></b><span aria-hidden="true">›</span></button></div></header><div id="phoneTurn1074" class="phoneTurn1074" role="status"></div><main id="phoneMain1074"><section class="phoneScene1074"><div class="phoneLocationHead1074"><div><div id="phoneTerrain1074" class="phoneEyebrow1074"></div><h1 id="phoneLocation1074"></h1><div id="phoneLocationSub1074"></div></div><button id="phoneMiniMap1074" class="phoneMiniMap1074"><span class="phoneMiniGrid1074" id="phoneMiniGrid1074" aria-hidden="true"></span><span>Full map <b aria-hidden="true">›</b></span></button></div><div class="phoneSceneLabel1074"><span id="phoneEnemyCount1074"></span><button id="phoneLocationInfo1074">Location details</button></div><div id="phoneEnemies1074" class="phoneEnemies1074"></div><div id="phoneQuiet1074" class="phoneQuiet1074"></div></section><section class="phoneParty1074" aria-label="Party"><div class="phoneSectionHead1074"><h2>Party</h2><span>Tap a Hero to view their Location</span></div><div id="phonePartyGrid1074" class="phonePartyGrid1074"></div></section><div id="phoneSituation1074" class="phoneSituation1074"></div></main><footer id="phoneCommands1074" class="phoneCommands1074"><button data-phone-command="attack"><b>Attack</b><span>1 Action</span></button><button data-phone-command="cards"><b>Cards</b><span id="phoneHandCount1074">Hero hand</span></button><button data-phone-command="move"><b>Move</b><span>Open map</span></button><button data-phone-command="explore"><b>Explore</b><span>1 Action</span></button><button data-phone-command="search"><b>Search</b><span>1 Action</span></button><button data-phone-command="more"><b>Actions</b><span>More options</span></button></footer><div id="phoneMapBar1074" class="phoneMapBar1074"><button id="phoneMapBack1074">‹ Location</button><button id="phoneMapCenter1074">Center Hero</button><button id="phoneMapOut1074" aria-label="Zoom out map">−</button><button id="phoneMapIn1074" aria-label="Zoom in map">＋</button></div></section>`;
 document.body.appendChild(shell);
 const sheet=document.createElement('section');sheet.id='phoneMore1074';sheet.className='hidden';sheet.setAttribute('role','dialog');sheet.setAttribute('aria-modal','true');sheet.setAttribute('aria-labelledby','phoneMoreTitle1074');sheet.tabIndex=-1;
 sheet.innerHTML='<header><div><span class="phoneEyebrow1074">YOUR HERO</span><h2 id="phoneMoreTitle1074">Actions</h2></div><button id="phoneMoreClose1074">Close</button></header><div id="phoneMoreBody1074"></div>';
 document.body.appendChild(sheet);
 by('phoneQuest1074').onclick=()=>window.ascMobile33610?.openQuest?.();
 by('phoneSound1074').onclick=()=>window.ascendanceAudio33617?.showSettings?.();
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
 const tools=document.createElement('div');tools.className='phoneMoreButtons1074';for(const [label,fn]of [['Inventory',()=>openInventoryScreen('inventory')],['Hero abilities',()=>window.ascMobile3361?.openDrawer?.('hero')],['Sound Settings',()=>window.ascendanceAudio33617?.showSettings?.()]]){const b=document.createElement('button');b.textContent=label;b.onclick=()=>{closeMore();fn()};tools.append(b)}body.append(tools);showMore();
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
 html(by('phoneEnemies1074'),list.map((e,i)=>{const ref=safe(()=>enemyReference1071(e),{data:{}}),id=ref.id||ref.data.id||safe(()=>ascLocationQuestRules33627.enemyPortraitId(e,typeof ENEMY_WORKBOOK_320==='undefined'?{}:ENEMY_WORKBOOK_320),''),hp=Number(e.hp),max=Math.max(1,Number(e.max??e.maxHp??ref.data.hp??hp)),conditions=(e.conditions||[]).map(c=>typeof c==='string'?c:c.name).join(' · '),range=safe(()=>enemyMapRangeBadge1073(e),'');return `<button class="phoneEnemy1074" data-phone-enemy="${esc(enemyKey(e,i))}" aria-label="Inspect ${esc(e.name)}"><span class="phoneEnemyArt1074"><span aria-hidden="true">◆</span>${/^E\d{3}$/.test(id)?`<img src="/assets/enemy-${id.toLowerCase()}.jpg" alt="" loading="eager">`:''}</span><span class="phoneEnemyInfo1074"><b>${esc(e.name)}</b><span class="phoneEnemyStats1074">${range}<span>♥ ${hp}/${max}</span></span><span class="phoneHealthTrack1074" aria-hidden="true"><i style="width:${Math.max(0,Math.min(100,100*hp/max))}%"></i></span><span class="phoneEnemyConditions1074">${esc(conditions||'Tap for abilities')}</span></span></button>`}).join(''));
 [...by('phoneEnemies1074').children].forEach((b,i)=>{b.onclick=()=>{lastEnemyFocus={key:b.dataset.phoneEnemy,location:here};b.focus({preventScroll:true});inspectEnemy1071(list[i])}});
 if(focus)by('phoneEnemies1074').querySelector('[data-phone-enemy="'+CSS.escape(focus)+'"]')?.focus({preventScroll:true});
 text(by('phoneEnemyCount1074'),list.length?list.length+' enem'+(list.length===1?'y':'ies')+' here':'Location');
 flag(by('phoneQuiet1074'),'hidden',!!list.length);flag(by('phoneEnemies1074'),'hidden',!list.length);
 const h=viewedHero||player(),near=Object.entries(game().tiles).filter(([k])=>k!==here).reduce((n,[,tile])=>n+enemies(tile).length,0);
 html(by('phoneQuiet1074'),`<img src="/assets/${esc(h.toLowerCase())}.jpg" alt=""/><div><span class="phoneEyebrow1074">${viewedHero?'PARTY VIEW':'EXPLORATION'}</span><h2>No enemies here</h2><p>${near?near+' enem'+(near===1?'y remains':'ies remain')+' on the revealed map.':'The revealed map is clear.'}</p><p>${viewedHero?'View the map, or return to your Hero to take an Action.':'Open the map to travel, or choose an Action below.'}</p></div>`);
}
function renderParty(){
 const mine=player(),turn=safe(()=>ascRoomTurn33618.state()?.turnHero,null),focus=document.activeElement?.dataset?.phoneHero;
 html(by('phonePartyGrid1074'),roster().map(h=>{const b=unit(h)||{},hp=Number(b.hp||0),max=Math.max(1,safe(()=>ascStatusRules33627.maxHp(game(),h),Number(b.maxHp||hp))),actions=safe(()=>heroActionCount(h),0),loc=game().tiles[tileKey(point(h))]?.name||'Unknown Location',statuses=safe(()=>heroStatuses(h),[]).map(x=>typeof x==='string'?x:x.name).filter(Boolean).join(' · ');return `<button class="phoneHero1074${h===mine?' isControlled':''}${h===turn?' isTurn':''}${h===viewedHero?' isViewed':''}${hp<=0?' isDown':''}" data-phone-hero="${esc(h)}" ${h===mine?'aria-current="true"':''} aria-label="View ${esc(h)} at ${esc(loc)}. Health ${hp} of ${max}. ${actions} Actions. ${esc(statuses||'No Conditions')}" title="${esc(statuses||'No Conditions')}"><img src="/assets/${esc(h.toLowerCase())}.jpg" alt=""/><span><span class="phoneHeroName1074"><b>${esc(h)}</b><small>${h===mine?'YOU':h===turn?'TURN':''}</small></span><span class="phoneHeroVitals1074">♥ ${hp}/${max}<span>${actions} AP</span></span><span class="phoneHealthTrack1074" aria-hidden="true"><i style="width:${Math.max(0,Math.min(100,100*hp/max))}%"></i></span><span class="phoneHeroPlace1074">${esc(loc)}</span>${statuses?'<span class="phoneHeroConditions1074">'+esc(statuses)+'</span>':''}</span></button>`}).join(''));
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
 window.ascPhone1074={version:'10.77',ready:()=>installed,render,openMap,closeMap:()=>setView('battle'),openActions:openMore,closeActions:closeMore,view:()=>({screen:view,hero:viewedHero||player(),readOnly:!!viewedHero})};schedule();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
})();
