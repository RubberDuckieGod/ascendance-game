// Shared inventory view. The room owns allocations in multiplayer.
(() => {
 'use strict';
 const game=()=>typeof g==='undefined'?null:g;
 const rules=()=>window.ascPartyStashAllocation1061;
 const available=()=>window.ascMasterworksDowntimeCapability1061?.enabled(game())===true&&!!rules();
 const hero=()=>typeof controlledHero==='function'?controlledHero():game()?.activeHero;
 const remote=()=>typeof mpMode!=='undefined'&&mpMode==='remote'&&typeof mpRoom!=='undefined'&&!!mpRoom;
 const scope=()=>JSON.stringify([typeof mpRoom==='undefined'?'':mpRoom,game()?.campaign?.instanceId32537]);
 let dialog,content,history,historyTitle,historyBody,notice,opener,openScope,signature,historySignature,pending=false;

 function element(tag,text){
  const node=document.createElement(tag);
  if(text!=null)node.textContent=String(text);
  return node;
 }

 async function claim(row,quantity){
  if(pending||!available()||scope()!==openScope)return;
  const currentHero=hero(),current=game();
  const error=rules().accessError(current,currentHero);
  if(error){notice.textContent=error;refresh();return}
  const request={token:rules().token(current,currentHero),stashId:row.stashId,quantity};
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
  notice.textContent=result?.error||(result?.pending?'Wait for your current activity.':`${row.itemName} allocated.`);
  refresh();
 }

 function rowView(row){
  const card=element('article');
  card.className='invCard';
  card.append(element('b',`${row.quantity} × ${row.itemName}`));
  if(row.attached)card.append(element('p','Has an attached enhancement'));
  if(row.maxQuantity>0){
   const form=element('form');
   const quantity=element('select');
   if(row.maxQuantity>1){
    const label=element('label','Quantity ');
    for(let count=1;count<=row.maxQuantity;count++)quantity.append(element('option',count));
    quantity.disabled=pending;
    label.append(quantity);form.append(label);
   }
   const action=element('button','Allocate to my Hero');action.type='submit';
   action.disabled=pending;form.append(action);
   form.onsubmit=event=>{event.preventDefault();void claim(row,Number(quantity.value||1))};
   card.append(form);
  }else if(row.reason)card.append(element('p',row.reason));
  return card;
 }

 function recoveryList(record,label,entries){
  if(!Array.isArray(entries))return;
  const items=element('ul');
  for(const entry of entries){
   const item=entry?.item,reason=entry?.reason;
   if(typeof item?.id!=='string'||!Number.isSafeInteger(item.qty)||item.qty<=0)continue;
   const definition=window.ascMerchantTerrainRules33627?.definition(item.id,item.kind);
   const name=definition?.name||window.ascMasterworksCatalog1061?.salvage?.find(row=>row.inputId===item.id)?.inputName||item.id;
   items.append(element('li',`${item.qty} × ${name}${reason?` · ${reason}`:''}`));
  }
  if(items.childElementCount)record.append(element('h4',label),items);
 }

 function refreshHistory(current){
  const ledger=window.ascPartyStash1061?.snapshot(current);
  const receipts=Object.entries(ledger?.receipts||{}).filter(([key,receipt])=>receipt?.key===key&&
   key===JSON.stringify([ledger.campaignId,receipt.hero,receipt.heroInstance,receipt.deathReceiptId])).map(([,receipt])=>receipt);
  const next=JSON.stringify(receipts);
  if(next===historySignature)return;
  historySignature=next;
  historyTitle.textContent=receipts.length?`Recovery history (${receipts.length})`:'Recovery history';
  const records=receipts.map(receipt=>{
   const record=element('article');
   const name=typeof heroDisplayName==='function'?heroDisplayName(receipt.hero):receipt.hero;
   record.append(element('h3',name));
   const context=[receipt.quest,receipt.day!=null?`Day ${receipt.day}`:null].filter(Boolean);
   if(context.length)record.append(element('p',context.join(' · ')));
   recoveryList(record,'Recovered',receipt.recovered);
   recoveryList(record,'Retained at death',receipt.retained);
   recoveryList(record,'Destroyed on death',receipt.destroyed);
   return record;
  });
  historyBody.replaceChildren(...(records.length?records:[element('p','No permanent deaths recorded.')]));
 }

 function refresh(){
  for(const id of ['invPartyStash1061','campaignPartyStash1061','downtimePartyStash1061']){
   const button=document.getElementById(id);
   if(button)button.hidden=!available();
  }
  const merchantButton=document.getElementById('merchantPartyStash1061');
  if(merchantButton)merchantButton.hidden=!available()||!!rules().accessError(game(),hero());
  if(!dialog?.open)return;
  if(!available()||scope()!==openScope){dialog.close();return}
  const current=game(),currentHero=hero();
  refreshHistory(current);
  const mayControl=typeof mpCanControl!=='function'||mpCanControl(currentHero);
  const connected=!remote()||(typeof mpConnected==='function'&&mpConnected()&&mpJoinReady);
  const rows=rules().options(current,mayControl&&connected?currentHero:null);
  const next=JSON.stringify([rows,pending,currentHero]);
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
   header.append(title,close);content=element('section');history=element('details');notice=element('p');notice.setAttribute('role','status');
   historyTitle=element('summary');historyBody=element('section');history.append(historyTitle,historyBody);
   dialog.append(header,content,notice,history);
   dialog.addEventListener('close',()=>{if(opener?.isConnected)opener.focus();opener=null;openScope=null});
   document.body.append(dialog);
  }
  if(dialog.open)return;
  opener=document.activeElement;
  openScope=scope();signature=undefined;historySignature=undefined;history.open=false;notice.textContent='';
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
   .party-stash-dialog1061 select{min-width:3rem;padding:7px;background:#222d2f;color:inherit;border:1px solid #8e7953;border-radius:6px}
   .party-stash-dialog1061 details{border-top:1px solid #564c35;margin-top:12px;padding-top:8px}
   .party-stash-dialog1061 summary{cursor:pointer}
  `));
  for(const [id,parent] of [['invPartyStash1061',document.querySelector('.inventoryTabs')],['campaignPartyStash1061',document.getElementById('campaignPanel')]]){
   if(!parent)continue;
   const button=element('button','Party Stash');button.id=id;button.type='button';button.onclick=open;
   button.setAttribute('aria-haspopup','dialog');parent.append(button);
  }
  const downtimeButton=document.getElementById('downtimePartyStash1061');
  if(downtimeButton)downtimeButton.onclick=open;
  const merchantButton=document.getElementById('merchantPartyStash1061');
  if(merchantButton)merchantButton.onclick=open;
  const before=window.render;
  if(typeof before==='function')window.render=function(){const result=before.apply(this,arguments);refresh();return result};
  window.ascPartyStashUI1061={available,open};
  refresh();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});
 else install();
})();
