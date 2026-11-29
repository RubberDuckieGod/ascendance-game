/* Reward history and owner-only reward notices. The multiplayer panel consumes only server packets. */
(()=>{
'use strict';
const R=window.ascRewardLedger1067;if(!R)return;
let packet=null,roomKey='',localAudit=null,localGame=null,seen=0,seenKey='',hint=null,requested='',claiming=new Set(),installed=false,lastLocalGold=null;
const remote=()=>typeof mpMode!=='undefined'&&mpMode==='remote'&&typeof mpRoom!=='undefined'&&!!mpRoom;
const ready=()=>remote()&&typeof mpConnected==='function'&&mpConnected()&&typeof mpJoinReady!=='undefined'&&mpJoinReady;
const game=()=>typeof g==='undefined'?null:g;
const ownHero=()=>remote()?String(mpRole||''):typeof controlledHero==='function'?controlledHero():'';
const node=(tag,label,cls)=>{const e=document.createElement(tag);if(label!=null)e.textContent=String(label);if(cls)e.className=cls;return e};
const signed=n=>n>0?'+'+n:String(n);
function itemName(e){try{const id=e.itemId,def=e.kind==='Equipment'?equipmentById(id):['Item','Quest Item'].includes(e.kind)?lootById(id):null;return def?def.name+' ('+id+')':id&&id!==e.kind?id:e.kind}catch(_){return e.itemId||e.kind}}
function storeCursor(){try{localStorage.setItem(seenKey,String(seen))}catch(_){}}
function toast(e){
 const wrap=document.getElementById('rewardPopups1067');if(!wrap)return;
 const card=node('section',null,'rewardToast1067'),head=node('div',null,'rewardToastHeader1067');
 head.append(node('strong','Reward received'),node('span',e.recipient==='Party'?'Party reward':e.recipient,'rewardMuted1067'));
 const close=node('button','Dismiss');close.type='button';close.onclick=()=>card.remove();
 const amount=node('div',e.kind==='Gold'?'+'+e.delta+' Gold':signed(e.delta)+' '+itemName(e),'rewardAmount1067');
 card.append(head,amount,node('div',e.source+(e.sourceId?' · '+e.sourceId:''),'rewardMuted1067'));
 if(e.kind==='Gold')card.append(node('div','Party balance: '+e.balance+' Gold'));
 card.append(close);wrap.prepend(card);
}
function accept(p,notify=true){
 if(!p?.journal||!Array.isArray(p.journal.entries))return;
 const j=p.journal,newRoom=remote()?String(mpRoom):'solo';
 const key='asc-rewards-1067:'+newRoom+':'+j.instance+':'+j.startedAt+':'+ownHero();
 if(key!==seenKey){seenKey=key;let old=null;try{old=localStorage.getItem(key)}catch(_){}seen=old===null?Number(j.seq||0):Math.max(0,Math.min(Number(j.seq||0),Number(old)||0));document.getElementById('rewardPopups1067')?.replaceChildren()}
 if(packet&&roomKey===newRoom&&packet.journal?.startedAt===j.startedAt&&Number(j.seq)<Number(packet.journal.seq))return;
 packet=p;roomKey=newRoom;
 if(notify)for(const e of j.entries)if(Number(e.seq)>seen&&R.popupRecipient(e,ownHero()))toast(e);
 seen=Math.max(seen,Number(j.seq||0));storeCursor();drawChoice();if(document.getElementById('rewardLedgerModal1067')?.classList.contains('rewardOpen1067'))drawLedger();
}
function claim(e,choice){
 if(claiming.has(e.key)||!ready())return;claiming.add(e.key);drawChoice();
 const id='REWARD-'+Date.now()+'-'+Math.random().toString(36).slice(2);
 mpSend('REWARD_CHOICE_1067',{id,key:e.key,choice});
 setTimeout(()=>{if(claiming.delete(e.key))drawChoice()},10000);
}
function drawChoice(){
 const box=document.getElementById('rewardChoice1067');if(!box)return;box.replaceChildren();
 const choices=(packet?.choices||[]).filter(e=>e.actor===ownHero());box.hidden=!choices.length||!remote();
 if(box.hidden)return;
 for(const e of choices){
  const card=node('section',null,'rewardChoiceCard1067');card.append(node('strong','Encounter reward ready'),node('div',e.id+' — '+e.name),node('p','Choose one reward. This choice belongs to '+e.actor+'.'));
  const gold=node('button','Take '+e.gold+' Party Gold'),item=node('button','Draw 1 Item');
  gold.type=item.type='button';gold.disabled=claiming.has(e.key)||!ready();item.disabled=gold.disabled||!e.itemAvailable;
  gold.onclick=()=>claim(e,'gold');item.onclick=()=>claim(e,'item');const row=node('div',null,'rewardChoiceButtons1067');row.append(gold,item);card.append(row);
  if(!e.itemAvailable)card.append(node('small','No eligible Items remain. Choose Gold.'));
  box.append(card);
 }
}
function drawLedger(){
 const target=document.getElementById('rewardLedgerContent1067');if(!target)return;target.replaceChildren();
 const j=packet?.journal;
 if(!j){target.append(node('p',remote()?'Waiting for the room’s committed ledger…':'No local reward history yet.'));return}
 const gold=j.entries.filter(e=>e.kind==='Gold'),credits=gold.reduce((sum,e)=>sum+Math.max(0,e.delta),0),debits=gold.reduce((sum,e)=>sum+Math.max(0,-e.delta),0);
 const totals=node('div',null,'rewardTotals1067');
 for(const [label,value]of [['Opening balance',j.opening],['Gold gained',credits],['Gold spent',debits],['Current party Gold',j.balance]]){const tile=node('div');tile.append(node('span',label,'rewardMuted1067'),node('strong',Number(value||0).toLocaleString()));totals.append(tile)}target.append(totals);
 target.append(node('p','Opening balance + credits − debits = '+(j.opening+credits-debits)+' Gold. '+(remote()?'Only server-committed balance changes are counted.':'Local game balance changes.'),'rewardMuted1067'));
 if(j.earlierEntries)target.append(node('p',j.earlierEntries+' older entries were rolled into the opening balance.'));
 const filter=node('select');filter.id='rewardFilter1067';for(const [value,label]of [['Gold','Gold transactions'],['All','All rewards & resource changes'],['Mine','My rewards']]){const opt=node('option',label);opt.value=value;filter.append(opt)}
 filter.value=window.__ascRewardFilter1067||'Gold';filter.onchange=()=>{window.__ascRewardFilter1067=filter.value;drawLedger()};
 const exportBtn=node('button','Export Gold CSV');exportBtn.type='button';exportBtn.onclick=()=>{
  const esc=x=>'"'+String(x??'').replace(/"/g,'""')+'"',rows=[['Sequence','Date','Quest','Round','Hero','Source','Card','Gold change','Balance','Source verification'],...gold.map(e=>[e.seq,e.at,e.quest,e.round,e.actor,e.source,e.sourceId,e.delta,e.balance,e.verified?'Server effect':'Legacy source reported'])];
  const url=URL.createObjectURL(new Blob([rows.map(r=>r.map(esc).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'})),a=node('a');a.href=url;a.download='Ascendance_Gold_Ledger.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 const controls=node('div',null,'rewardChoiceButtons1067');controls.append(filter,exportBtn);target.append(controls);
 let rows=j.entries.filter(e=>filter.value==='Gold'?e.kind==='Gold':filter.value==='Mine'?R.popupRecipient(e,ownHero()):true).slice().reverse();
 if(!rows.length){target.append(node('p','No recorded transactions in this view.'));return}
 const table=node('table',null,'rewardTable1067'),thead=node('thead'),tr=node('tr');
 for(const h of ['Quest / round','Hero','Source','Reward / change','Gold balance','Origin'])tr.append(node('th',h));thead.append(tr);table.append(thead);const tbody=node('tbody');
 for(const e of rows){const r=node('tr');for(const [i,val]of [e.quest+' / '+e.round,e.recipient==='Party'?(e.actor||'Party'):e.recipient,e.source+(e.sourceId?' ('+e.sourceId+')':''),signed(e.delta)+' '+(e.kind==='Gold'?'Gold':itemName(e)),e.kind==='Gold'?e.balance:'—',e.verified?'Verified effect':'Legacy / local'].entries()){const cell=node('td',val);if(i===3)cell.className=e.delta>0?'rewardCredit1067':'rewardDebit1067';r.append(cell)}tbody.append(r)}table.append(tbody);target.append(table);
}
function request(){
 if(!ready())return;const key=mpRoom+'|'+ownHero();if(requested===key)return;requested=key;mpSend('REQUEST_REWARD_LEDGER_1067',{});
}
function open(){const m=document.getElementById('rewardLedgerModal1067');if(!m)return;m.classList.add('rewardOpen1067');drawLedger();if(ready())mpSend('REQUEST_REWARD_LEDGER_1067',{})}
function localCapture(){
 if(remote())return;
 const gg=game();if(!gg?.campaign?.currentQuest)return;
 if(!gg.campaign.instanceId32537&&localAudit&&localAudit.instance!=='legacy')return;
 if(!localAudit||localAudit.instance!==R.instance(gg)||localGame!==gg&&R.valid(gg.rewardLedger1067,gg)){localAudit=R.restore(gg);localGame=gg}
 const out=R.capture(localAudit,gg,{actor:ownHero(),source:hint?.label||'Local game action',sourceId:hint?.id||'',verified:false,suppressNewHeroes:true});
 localAudit=out.audit;localGame=gg;gg.rewardLedger1067=out.audit.journal;accept({journal:out.audit.journal,choices:[]},true);
}
function mount(){
 if(document.getElementById('rewardLedgerModal1067'))return;
 const style=node('style');style.textContent='.rewardLedger1067{display:none;position:fixed;inset:0;background:rgba(4,8,13,.84);z-index:20020;align-items:center;justify-content:center;padding:16px}.rewardLedger1067.rewardOpen1067{display:flex}.rewardLedgerPanel1067{width:min(1050px,98vw);max-height:90vh;overflow:auto;background:#18212c;border:1px solid #947544;border-radius:12px;padding:18px;color:#f1e5c7;box-shadow:0 18px 60px #000}.rewardLedgerHead1067,.rewardToastHeader1067{display:flex;justify-content:space-between;align-items:center;gap:10px}.rewardTotals1067{display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:8px;margin:12px 0}.rewardTotals1067>div{background:#101721;border:1px solid #42505d;padding:10px;border-radius:7px}.rewardTotals1067 span,.rewardTotals1067 strong{display:block}.rewardTotals1067 strong{font-size:22px;color:#efcc85}.rewardMuted1067{font-size:12px;color:#aab6c2}.rewardChoiceButtons1067{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}.rewardTable1067{width:100%;border-collapse:collapse;font-size:12px}.rewardTable1067 td,.rewardTable1067 th{text-align:left;padding:8px 6px;border-bottom:1px solid #394653;vertical-align:top}.rewardCredit1067{color:#9fdaaa;font-weight:bold}.rewardDebit1067{color:#efb0a0;font-weight:bold}#rewardPopups1067{position:fixed;right:16px;top:65px;z-index:20010;width:min(330px,calc(100vw - 32px));max-height:55vh;overflow:auto;pointer-events:none}.rewardToast1067,.rewardChoiceCard1067{padding:12px;background:linear-gradient(150deg,#263729,#15202a);color:#f4e9cb;border:1px solid #b79b59;border-radius:8px;box-shadow:0 8px 25px #0009;margin:8px 0;pointer-events:auto}.rewardToast1067 button{margin-top:8px}.rewardAmount1067{font-size:19px;font-weight:bold;color:#e8d08c;margin:7px 0}#rewardChoice1067{position:fixed;left:16px;bottom:20px;z-index:20011;width:min(360px,calc(100vw - 32px));max-height:44vh;overflow:auto}#rewardChoice1067[hidden]{display:none!important}@media(max-width:650px){.rewardTable1067{font-size:10px}.rewardTable1067 td,.rewardTable1067 th{padding:4px 3px}.rewardLedgerPanel1067{padding:10px}#rewardPopups1067{top:55px;max-height:35vh}}';
 document.head.append(style);
 const overlay=node('div',null,'rewardLedger1067');overlay.id='rewardLedgerModal1067';overlay.setAttribute('role','dialog');overlay.setAttribute('aria-label','Party Gold ledger');
 const panel=node('div',null,'rewardLedgerPanel1067'),head=node('div',null,'rewardLedgerHead1067'),close=node('button','Close');close.type='button';close.onclick=()=>overlay.classList.remove('rewardOpen1067');head.append(node('h2','Party Gold & Reward Ledger'),close);
 const content=node('div');content.id='rewardLedgerContent1067';panel.append(head,content);overlay.append(panel);overlay.onclick=e=>{if(e.target===overlay)close.click()};document.body.append(overlay);
 const pop=node('div');pop.id='rewardPopups1067';pop.setAttribute('aria-live','polite');document.body.append(pop);
 const choice=node('div');choice.id='rewardChoice1067';choice.hidden=true;document.body.append(choice);
}
function button(){const gold=document.getElementById('gold');if(!gold||document.getElementById('goldLedgerBtn1067'))return;const b=node('button','Gold Ledger');b.id='goldLedgerBtn1067';b.type='button';b.style.marginLeft='7px';b.style.padding='3px 7px';b.onclick=open;gold.parentElement.append(b)}
function install(){
 if(installed)return;installed=true;mount();button();
 const beforeLog=window.log;
 if(typeof beforeLog==='function')window.log=function(msg){const gg=game(),label=String(msg||'');if(gg&&Number(gg.gold)!==lastLocalGold&&/\bgold\b/i.test(label)){hint={label:label.slice(0,150),id:label.match(/\b(?:EN|SD|L|Q)\d{3}\b/)?.[0]||'',gold:Number(gg.gold)};lastLocalGold=Number(gg.gold)}return beforeLog.apply(this,arguments)};
 const send=window.mpSend;window.mpSend=function(type,data={}){
  if(type==='RESOURCE_COMMAND'&&hint&&Number(data.resources?.gold)===hint.gold)data={...data,rewardSource1067:{label:hint.label,id:hint.id}};
  return send.call(this,type,data);
 };
 const receive=window.mpHandleMessage;window.mpHandleMessage=function(m){
  if(m?.from==='SERVER'&&m.room===mpRoom&&m.type==='REWARD_LEDGER_STATE_1067'){accept(m.data);return}
  if(m?.from==='SERVER'&&m.room===mpRoom&&['REWARD_CHOICE_ACK_1067','REWARD_CHOICE_REJECTED_1067'].includes(m.type)){claiming.clear();if(m.data?.reason){const q=document.getElementById('rewardChoice1067');if(q)q.prepend(node('p',m.data.reason))}else drawChoice();return}
  const out=receive.apply(this,arguments);
  if(m?.room===mpRoom&&['ADVENTURE_START','ADVENTURE_RESUME','ROOM_STATE'].includes(m.type)){requested='';request()}
  return out;
 };
 const show=window.showLootNotice;if(typeof show==='function')window.showLootNotice=function(title){if(remote()&&/\b(gained|reward|found|crafted|gathered|worked)\b/i.test(String(title||'')))return;return show.apply(this,arguments)};
 const renderBefore=window.render;window.render=function(){const out=renderBefore.apply(this,arguments);button();if(remote()){request();drawChoice()}else localCapture();return out};
 if(ready())request();else localCapture();
 window.ascRewardUI1067={accept,open,request,drawLedger};
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
})();
