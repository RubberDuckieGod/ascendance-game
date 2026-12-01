// Shared inventory view. The room owns allocations in multiplayer.
(() => {
 'use strict';
 const game=()=>typeof g==='undefined'?null:g;
 const rules=()=>window.ascPartyStashAllocation1061;
 const available=()=>window.ascMasterworksDowntimeCapability1061?.enabled(game())===true&&!!rules();
 const hero=()=>typeof controlledHero==='function'?controlledHero():game()?.activeHero;
 const remote=()=>typeof mpMode!=='undefined'&&mpMode==='remote'&&typeof mpRoom!=='undefined'&&!!mpRoom;
 const scope=()=>JSON.stringify([typeof mpRoom==='undefined'?'':mpRoom,game()?.campaign?.instanceId32537]);
 let dialog,content,notice,opener,openScope,signature,pending=false;

 function element(tag,text){
  const node=document.createElement(tag);
  if(text!=null)node.textContent=String(text);
  return node;
 }

 async function claim(row,quantity){
  if(pending||!available()||scope()!==openScope)return;
  const currentHero=hero(),current=game();
  const request={token:window.ascMasterworksDowntime1061.token(current),stashId:row.stashId,quantity};
  pending=true;
  notice.textContent='Allocating item…';
  refresh();
  let result;
  try{
   if(remote())result=await window.ascDowntime33622.requestStashAllocation(currentHero,request);
   else{
    result=rules().allocate(current,currentHero,request);
    if(!result.error){window.render?.();window.mpScheduleState?.()}
   }
  }catch(_){result={error:'The allocation could not be confirmed. Try again.'}}
  pending=false;
  if(!dialog.open||scope()!==openScope)return;
  notice.textContent=result?.error||(result?.pending?'Wait for your current Downtime activity.':`${row.itemName} allocated.`);
  refresh();
 }

 function rowView(row){
  const card=element('article');
  card.className='invCard';
  card.append(element('b',`${row.quantity} × ${row.itemName}`));
  if(row.attached)card.append(element('p','Has an attached enhancement'));
  if(row.maxQuantity>0){
   const form=element('form'),label=element('label','Quantity '),input=element('input');
   input.type='number';input.min='1';input.max=String(row.maxQuantity);input.step='1';input.value='1';input.required=true;
   const action=element('button','Allocate to my Hero');action.type='submit';
   action.disabled=input.disabled=pending;
   label.append(input);form.append(label,action);
   form.onsubmit=event=>{event.preventDefault();void claim(row,Number(input.value))};
   card.append(form);
  }else if(row.reason)card.append(element('p',row.reason));
  return card;
 }

 function refresh(){
  for(const id of ['invPartyStash1061','campaignPartyStash1061','downtimePartyStash1061']){
   const button=document.getElementById(id);
   if(button)button.hidden=!available();
  }
  if(!dialog?.open)return;
  if(!available()||scope()!==openScope){dialog.close();return}
  const current=game(),currentHero=hero();
  const mayControl=typeof mpCanControl!=='function'||mpCanControl(currentHero);
  const connected=!remote()||(typeof mpConnected==='function'&&mpConnected()&&mpJoinReady);
  const rows=rules().options(current,mayControl&&connected?currentHero:null);
  const next=JSON.stringify([rows,pending,currentHero,current.campaign.downtime]);
  if(next===signature)return;
  signature=next;
  if(!rows.length){content.replaceChildren(element('p','The Party Stash is empty.'));return}
  content.replaceChildren(...rows.map(rowView));
 }

 function open(){
  if(!available())return;
  if(!dialog){
   dialog=element('dialog');
   dialog.className='party-stash-dialog1061';
   const header=element('header'),title=element('h2','Party Stash'),close=element('button','Close');
   title.id='party-stash-title1061';dialog.setAttribute('aria-labelledby',title.id);
   close.type='button';close.onclick=()=>dialog.close();close.autofocus=true;
   header.append(title,close);content=element('section');notice=element('p');notice.setAttribute('role','status');
   dialog.append(header,content,notice);
   dialog.addEventListener('close',()=>{if(opener?.isConnected)opener.focus();opener=null;openScope=null});
   document.body.append(dialog);
  }
  if(dialog.open)return;
  opener=document.activeElement;
  openScope=scope();signature=undefined;notice.textContent='';
  dialog.showModal();refresh();
 }

 function install(){
  document.head.append(element('style', `
   .party-stash-dialog1061{box-sizing:border-box;width:min(34rem,calc(100vw - 24px));max-height:80vh;border:1px solid #aa8952;border-radius:10px;background:#191e1d;color:#f5e6c9}
   .party-stash-dialog1061::backdrop{background:rgba(7,11,12,.75)}
   .party-stash-dialog1061 header,.party-stash-dialog1061 form{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
   .party-stash-dialog1061 header{justify-content:space-between}
   .party-stash-dialog1061 h2{font-size:1.2rem;margin:0}
   .party-stash-dialog1061 article{margin-top:8px}
   .party-stash-dialog1061 input{width:4rem}
  `));
  for(const [id,parent] of [['invPartyStash1061',document.querySelector('.inventoryTabs')],['campaignPartyStash1061',document.getElementById('campaignPanel')]]){
   if(!parent)continue;
   const button=element('button','Party Stash');button.id=id;button.type='button';button.onclick=open;
   button.setAttribute('aria-haspopup','dialog');parent.append(button);
  }
  const downtimeButton=document.getElementById('downtimePartyStash1061');
  if(downtimeButton)downtimeButton.onclick=open;
  const before=window.render;
  if(typeof before==='function')window.render=function(){const result=before.apply(this,arguments);refresh();return result};
  window.ascPartyStashUI1061={available,open};
  refresh();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});
 else install();
})();
