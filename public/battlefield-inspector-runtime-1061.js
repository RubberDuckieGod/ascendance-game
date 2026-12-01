// Inspection reads the same board snapshot as the map. It submits no game commands.
(()=>{
'use strict';

const R=window.ascBattlefieldInspectorRules1061;
const game=()=>typeof g==='undefined'?null:g;
const positionKey=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)?`${p.x},${p.y}`:null;
const heroKey=hero=>positionKey(window.ascStatusRules33627?.position(game(),hero));
const scope=()=>JSON.stringify([typeof mpRoom==='undefined'?'':mpRoom,window.ascEnemyWorld1074?.scope(game())]);
let queued=false,dialog,body,title,openedScope,openedKey,opener,phoneDetails;

function element(tag,text,className){
 const node=document.createElement(tag);
 if(text)node.textContent=text;
 if(className)node.className=className;
 return node;
}

function badge(host,location,{map=false,after}={}){
 if(!host)return;
 const old=host.querySelector(':scope > [data-battlefield-location]');
 const quantity=location?.pieces.reduce((total,piece)=>total+piece.quantity,0)||0;
 if(!quantity&&(map||!location?.ongoing.length)){old?.remove();return}
 const button=old||element('button','',map?'battlefield-badge1061 battlefield-map1061':'battlefield-badge1061');
 const label=map?`Effects ${quantity}`:quantity?`Battlefield effects · ${quantity}`:'Location rules';
 if(button.textContent!==label)button.textContent=label;
 button.type='button';
 button.dataset.battlefieldLocation=location.key;
 button.setAttribute('aria-label',quantity?`Inspect ${quantity} battlefield ${quantity===1?'effect':'effects'} at ${location.name}`:`Inspect Location rules at ${location.name}`);
 button.setAttribute('aria-haspopup','dialog');
 if(!old){if(after)after.after(button);else host.append(button)}
}

function makeDialog(){
 if(dialog)return;
 dialog=element('dialog','', 'battlefield-dialog1061');
 dialog.setAttribute('aria-labelledby','battlefield-title1061');
 const header=element('header');
 title=element('h2');title.id='battlefield-title1061';
 const close=element('button','Close');close.type='button';close.autofocus=true;close.onclick=()=>dialog.close();
 body=element('div');body.className='battlefield-details1061';
 header.append(title,close);dialog.append(header,body);document.body.append(dialog);
 dialog.addEventListener('close',()=>{
  if(opener?.isConnected)opener.focus({preventScroll:true});
  else if(opener){
   const replacement=[...document.querySelectorAll('[data-battlefield-location]')]
    .find(button=>button.dataset.battlefieldLocation===openedKey&&button.classList.contains('battlefield-map1061')===opener.classList.contains('battlefield-map1061')&&button.getClientRects().length);
   replacement?.focus({preventScroll:true});
  }
  opener=null;openedKey=null;openedScope=null;
 });
}

function display(location){
 title.textContent=`Battlefield · ${location.name}`;
 const sections=[];
 const effects=element('section');
 effects.append(element('h3','Active effects and pieces'));
 if(!location.pieces.length)effects.append(element('p','No active effects remain here.'));
 for(const piece of location.pieces){
  const card=element('article','', 'battlefield-piece1061');
  card.dataset.battlefieldInstance=piece.id;
  card.append(element('h4',piece.name+(piece.quantity>1?` ×${piece.quantity}`:'')));
  const fields=[
   ['Source',piece.source],['Creator',piece.owner],
   ['Definition',/^(?:E|EN|H|L|LT|Q|SE)\d{3}/.test(piece.definition)?piece.definition:undefined],
   ['Health',piece.hp==null?undefined:piece.maxHp==null?piece.hp:`${piece.hp}/${piece.maxHp}`],
   ['Armor',piece.armor],['Attack',piece.attack],['Move',piece.move],['Charges',piece.charges],['Supply',piece.supply],
   ['Progress',piece.progress],['Targets',piece.targets],['Removal',piece.removal],
   ['Applied',piece.createdRound==null?undefined:`Round ${piece.createdRound}`],['Duration',piece.duration],
  ];
  const details=element('dl');
  for(const [key,value] of fields)if(value!=null)details.append(element('dt',key),element('dd',String(value)));
  if(details.childElementCount)card.append(details);
  if(piece.rules)card.append(element('p',piece.rules));
  if(piece.note)card.append(element('p',piece.note));
  effects.append(card);
 }
 sections.push(effects);
 if(location.ongoing.length){
  const native=element('section');native.append(element('h3','Printed Location rules'));
  for(const row of location.ongoing)native.append(element('h4',row.label),element('p',row.text));
  sections.push(native);
 }
 body.replaceChildren(...sections);
}

function open(key,button){
 const location=R.location(game(),key);
 if(!location||!location.pieces.length&&!location.ongoing.length)return;
 makeDialog();openedKey=key;openedScope=scope();opener=button;
 display(location);
 if(!dialog.open)dialog.showModal();
}

function refresh(){
 const state=game(),projected=R.project(state);
 for(const tile of document.querySelectorAll('#board .tile[data-key]'))badge(tile,R.location(state,tile.dataset.key,projected),{map:true});
 const active=typeof activePos==='function'&&state?positionKey(activePos()):null;
 badge(document.getElementById('locPanel'),R.location(state,active,projected));
 if(dialog?.open){
  const location=scope()===openedScope&&R.location(state,openedKey,projected);
  if(location)display(location);else dialog.close();
 }
}

function enqueue(){
 if(queued)return;queued=true;
 requestAnimationFrame(()=>{queued=false;refresh()});
}

function renderPhone(hero){
 const header=document.querySelector('#ascPhone1074 .phoneLocationHead1074');
 if(header)badge(header.parentElement,R.location(game(),heroKey(hero)),{after:header});
 if(phoneDetails?.host.isConnected&&phoneDetails.scope===scope())badge(phoneDetails.host,R.location(game(),phoneDetails.key));
}

function renderPhoneDetails(container,hero){
 const host=element('div');container.append(host);
 phoneDetails={host,key:heroKey(hero),scope:scope()};
 badge(host,R.location(game(),phoneDetails.key));
}

function install(){
 const style=element('style',`
 .battlefield-badge1061{padding:5px 8px;border:1px solid #aa8952;border-radius:6px;background:#252923;color:#f3e2b9;font:600 .85rem system-ui;box-shadow:none;cursor:pointer}
 .battlefield-badge1061:focus-visible,.battlefield-dialog1061 button:focus-visible{outline:2px solid #f5cf7e;outline-offset:2px}
 #board .battlefield-map1061{position:absolute;z-index:2;right:5px;bottom:4px;min-height:24px;padding:2px 5px;font-size:10px}
 #ascPhone1074 .battlefield-badge1061,#phoneMoreBody1074 .battlefield-badge1061{min-height:36px;margin-block:6px}
 .battlefield-dialog1061{box-sizing:border-box;width:min(35rem,calc(100vw - 1.5rem));max-height:min(85vh,44rem);padding:0;border:1px solid #aa8952;border-radius:10px;background:#191e1d;color:#f5e6c9;overscroll-behavior:contain}
 .battlefield-dialog1061::backdrop{background:rgba(7,11,12,.75)}
 .battlefield-dialog1061 header{position:sticky;top:0;z-index:1;display:flex;align-items:center;justify-content:space-between;gap:12px;background:#252923;padding:12px 16px;border-bottom:1px solid #aa8952}
 .battlefield-dialog1061 h2{margin:0;font-size:1.2rem}
 .battlefield-details1061{padding:10px 16px 16px;line-height:1.45;overflow-wrap:anywhere}
 .battlefield-details1061 h3{font-size:1rem}
 .battlefield-details1061 h4,.battlefield-details1061 p{margin:0 0 6px}
 .battlefield-piece1061{border:1px solid #564c35;border-radius:7px;margin-bottom:8px;padding:8px 10px}
 .battlefield-piece1061 dl{display:grid;grid-template-columns:auto 1fr;gap:2px 10px;margin:0 0 6px;font-size:.9rem}
 .battlefield-piece1061 dt{color:#d4b77a}.battlefield-piece1061 dd{margin:0}
 `);
 document.head.append(style);
 document.addEventListener('click',event=>{
  const button=event.target.closest?.('button[data-battlefield-location]');
  if(!button)return;
  event.preventDefault();event.stopPropagation();
  open(button.dataset.battlefieldLocation,button);
 },true);
 const render=window.render;
 if(typeof render==='function')window.render=function(){const out=render.apply(this,arguments);enqueue();return out};
 enqueue();
}

if(!R)return;
window.ascBattlefieldInspector1061={renderPhone,renderPhoneDetails};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
})();
