// Named paid resurrection choices use the room authority in hosted play.
(() => {
 'use strict';
 const game=()=>typeof g==='undefined'?null:g;
 const rules=()=>window.ascClericResurrection1061;
 const actor=()=>typeof controlledHero==='function'?controlledHero():game()?.activeHero;
 const remote=()=>typeof mpMode!=='undefined'&&mpMode==='remote'&&typeof mpRoom!=='undefined'&&!!mpRoom;
 const connected=()=>!remote()||(typeof mpCanControl==='function'&&mpCanControl(actor())&&mpJoinReady&&mpSocket?.readyState===1);
 const scope=()=>JSON.stringify([remote()?mpRoom:null,game()?.campaign?.instanceId32537,actor()]);
 const serviceId=()=>game()?.campaign?.downtime===true?rules()?.services.downtime:rules()?.services.temple;
 const effectsPending=()=>game()?.campaign?.downtime!==true&&typeof busy==='function'&&busy();
 const options=()=>!connected()||effectsPending()?[]:rules()?.offers(game(),actor(),{serviceId:serviceId()})||[];
 const available=()=>options().length>0;
 let dialog,description,choices,notice,opener,openScope,signature,pending=false;

 function element(tag,text){
  const node=document.createElement(tag);
  if(text!=null)node.textContent=text;
  return node;
 }

 async function resurrect(offer){
  if(pending||scope()!==openScope)return;
  const current=options().find(row=>row.id===offer.id);
  if(!current?.affordable){notice.textContent='This resurrection is no longer available.';refresh();return}
  const hero=actor(),command={serviceId:current.serviceId,offerId:current.id};
  pending=true;notice.textContent='Confirming resurrection…';refresh();
  let result;
  try{
   if(remote())result=await window.ascDowntime33622.requestClericResurrection(hero,command);
   else{
    result=rules().resurrect(game(),hero,command,{commandId:`cleric-${crypto.randomUUID()}`});
    if(!result.error){window.render?.();window.mpScheduleState?.()}
   }
  }catch(_){result={error:'The resurrection could not be confirmed. Check the party state.'}}
  pending=false;
  if(!dialog?.open||scope()!==openScope)return;
  notice.textContent=result?.error||(result?.pending?'Wait for your current activity.':result?.hero?
   `${heroDisplayName(result.hero)} returned with ${result.health} Health.`:'The room could not confirm the resurrection.');
  refresh();
 }

 function entry(id,parent){
  let button=document.getElementById(id);
  if(!button&&parent){
   button=element('button','Cleric Resurrection');button.id=id;button.type='button';
   button.setAttribute('aria-haspopup','dialog');parent.append(button);
  }
  if(button)button.onclick=open;
  return button;
 }

 function refresh(){
  const rows=options(),downtime=serviceId()===rules()?.services.downtime;
  const downtimeButton=entry('downtimeClericResurrection1061');
  if(downtimeButton)downtimeButton.hidden=!downtime||!rows.length;
  const cityParent=!downtime&&rows.length?document.getElementById('locPanel'):null;
  const cityButton=entry('cityClericResurrection1061',cityParent);
  if(cityButton)cityButton.hidden=!cityParent;
  if(!dialog?.open)return;
  if(scope()!==openScope){dialog.close();return}
  const next=JSON.stringify([rows,pending]);
  if(next===signature)return;
  signature=next;
  description.textContent=rows.length?`${rows[0].serviceName} · ${rules().goldPerLevel} Gold per Hero Level.`:'';
  choices.replaceChildren(...rows.map(offer=>{
   const row=element('div');row.className='invCard';
   const button=element('button',`${heroDisplayName(offer.hero)} — ${offer.price} Gold`);
   button.type='button';button.disabled=pending||!offer.affordable;button.onclick=()=>void resurrect(offer);
   row.append(element('p',`Level ${offer.level} · ${offer.xp} XP${offer.affordable?'':' · Not enough party Gold'}`),button);
   return row;
  }));
  if(!rows.length&&!notice.textContent)notice.textContent='No Dead Hero can be resurrected here now.';
 }

 function open(){
  if(!available()||dialog?.open)return;
  if(!dialog){
   dialog=element('dialog');dialog.className='party-stash-dialog1061';dialog.setAttribute('aria-labelledby','cleric-resurrection-title1061');
   const header=element('header'),title=element('h2','Cleric Resurrection'),close=element('button','Close');
   title.id='cleric-resurrection-title1061';close.type='button';close.autofocus=true;close.onclick=()=>dialog.close();header.append(title,close);
   description=element('p');choices=element('section');notice=element('p');notice.setAttribute('role','status');
   dialog.append(header,description,choices,notice);
   dialog.addEventListener('close',()=>{if(opener?.isConnected)opener.focus();opener=null;openScope=null});
   document.body.append(dialog);
  }
  opener=document.activeElement;openScope=scope();signature=undefined;notice.textContent='';
  dialog.showModal();refresh();
 }

 function install(){
  const before=window.render;
  if(typeof before==='function')window.render=function(){const result=before.apply(this,arguments);refresh();return result};
  window.ascClericResurrectionUI1061={available,open};refresh();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});
 else install();
})();
