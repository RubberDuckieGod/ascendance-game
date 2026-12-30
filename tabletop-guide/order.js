'use strict';
(()=>{
const heroes=window.HEROES;
const cost=[5,10],shipping=7,recipient='twocoppergoblins@gmail.com';
const money=amount=>'$'+amount.toFixed(2);
const bundles=[50,100],finishes=['unpainted','painted'];
function quote(cart){
  const deals=cost.map((single,k)=>{
    const quantities=cart.map(pair=>pair[k]);
    // One of every distinct hero in this finish makes a set.
    const sets=quantities.length===heroes.length?Math.min(...quantities):0;
    const units=quantities.reduce((sum,n)=>sum+n,0);
    const savings=sets*(heroes.length*single-bundles[k]);
    return {sets,units,savings,amount:units*single-savings};
  });
  return {deals,amount:deals[0].amount+deals[1].amount};
}
const subtotal=cart=>quote(cart).amount;
const count=cart=>cart.reduce((n,pair)=>n+pair[0]+pair[1],0);
function summary(cart){
  const {amount,deals}=quote(cart),post=amount?shipping:0;
  const lines=['Hello The Two Copper Goblins,','','Please confirm this Ascendance miniature request.',''];
  for (let i=0;i<heroes.length;i++){
    const [u,p]=cart[i];
    if(u+p)lines.push(heroes[i].id+' '+heroes[i].name+' — '+[u?u+' unpainted':'',p?p+' painted':''].filter(Boolean).join(', '));
  }
  lines.push('','Miniatures: '+count(cart));
  deals.forEach(({sets,units},k)=>{
    if(sets)lines.push('Full '+finishes[k]+' sets: '+sets+' × '+money(bundles[k])+' = '+money(bundles[k]*sets));
    const singles=units-heroes.length*sets;
    if(singles)lines.push('Individual '+finishes[k]+': '+singles+' × '+money(cost[k])+' = '+money(cost[k]*singles));
  });
  lines.push('Subtotal: '+money(amount),'Shipping: '+money(post),'Total (USD): '+money(amount+post),'','Please reply to confirm availability, delivery details and how to pay. Thank you.');
  return lines.join('\r\n');
}
const mailto=cart=>'mailto:'+recipient+'?subject='+encodeURIComponent('Ascendance miniature request ‒ '+count(cart)+' figures')+'&body='+encodeURIComponent(summary(cart));
window.Shop={subtotal,summary,mailto};
// UI
const $=id=>document.getElementById(id);
const shop='https://ascendance-orders.onrender.com';
const providers=['stripe','paypal'];
let mode='off',busy=false;
const params=new URLSearchParams(location.search);
const single=params.get('hero');
const pick=heroes.findIndex(h=>h.id===single);
let cart=heroes.map(()=>[0,0]);
const storage='ascendance-order:2';
const attemptPrefix=storage+':checkout:';
const attempts=new Map();
function clearOrder(){
  cart=heroes.map(()=>[0,0]);
  attempts.clear();
  try{
    sessionStorage.removeItem(storage);
    for(const k of Object.keys(sessionStorage))if(k.startsWith(attemptPrefix))sessionStorage.removeItem(k);
  }catch{}
}
try{
  const saved=JSON.parse(sessionStorage.getItem(storage));
  if(Array.isArray(saved)&&saved.length===16&&saved.every(r=>Array.isArray(r)&&r.length===2&&r.every(n=>Number.isInteger(n)&&n>=0&&n<=99)))cart=saved;
}catch{}
if(params.get('new')==='1'){
  clearOrder();
  try{history.replaceState(null,'','order.html')}catch{}
}
if(pick>=0){
  if(!cart[pick][0]&&!cart[pick][1])cart[pick][new URLSearchParams(location.search).get('finish')==='painted'?1:0]=1;
  try{history.replaceState(null,'','order.html')}catch{}
}
const cells=[],receipt=$('receipt');
function dom(tag,cl,label){
  const e=document.createElement(tag);e.className=cl;if(label!==undefined)e.textContent=label;return e;
}
function qty(i,k){
  const title=heroes[i].name+(k?' painted':' unpainted'),group=dom('div','stepper');
  const less=dom('button','minus','−'),more=dom('button','plus','+'),value=dom('output','quantity');
  less.setAttribute('aria-label','Remove one '+title);more.setAttribute('aria-label','Add one '+title);
  value.setAttribute('aria-label',title+' quantity');
  const modify=delta=>{cart[i][k]=Math.max(0,Math.min(99,cart[i][k]+delta));refresh()};
  less.onclick=()=>modify(-1);more.onclick=()=>modify(1);group.append(less,value,more);
  return {group,less,more,value};
}
heroes.forEach((h,i)=>{
  const line=dom('div','item'),who=dom('a','who'),face=dom('span','portrait'),name=dom('span','person');
  face.style.backgroundPosition=(i*100/15)+'% center';face.setAttribute('aria-hidden','true');
  name.append(dom('strong','',h.name),dom('small','',h.job));
  who.href='paint.html#'+h.id+'.63';who.title='Preview '+h.name;who.append(face,name);
  const parts=[qty(i,0),qty(i,1)];cells.push({line,parts});
  line.append(who,...parts.map(p=>p.group));$('items').append(line);
});
function showDeals(deals){
  const offers=$('offers');
  offers.replaceChildren();
  deals.forEach(({sets,savings},k)=>{
    const key=k?'painted':'bare';
    $(key+'Deal').hidden=!sets;
    $(key+'Label').textContent=sets+' '+finishes[k]+' set'+(sets===1?'':'s')+' discount';
    $(key+'Discount').textContent='−'+money(savings);
    // Offer missing figures when completing the set costs no more.
    const missing=cart.filter(row=>row[k]===sets).length;
    const saving=(heroes.length-missing)*cost[k]-bundles[k];
    if(saving<0||sets>=99)return;
    const offer=dom('button','offer','Add '+missing+' missing '+finishes[k]+' hero'+(missing===1?'':'es')+(saving?' and save $'+saving:' at no extra cost')+' →');
    offer.onclick=()=>{
      for(const row of cart)if(row[k]===sets)row[k]++;
      refresh();
    };
    offers.append(offer);
  });
}
function refresh(){
  const {amount:base,deals}=quote(cart),n=count(cart),freight=base?shipping:0;
  receipt.replaceChildren();
  cart.forEach(([u,p],i)=>{
    const cell=cells[i];cell.line.classList.toggle('chosen',u+p>0);
    cell.parts.forEach(({value,less,more},k)=>{
      value.textContent=cart[i][k];less.disabled=cart[i][k]===0;more.disabled=cart[i][k]>=99;
    });
    if(!u&&!p)return;
    const row=dom('li','rec'),label=dom('div','');
    label.append(dom('span','',heroes[i].short),dom('small','',[u?u+' unpainted':'',p?p+' painted':''].filter(Boolean).join(' · ')));
    row.append(label,dom('span','',money(u*cost[0]+p*cost[1])));receipt.append(row);
  });
  $('zero').hidden=n!==0;
  $('count').textContent=n+' miniature'+(n===1?'':'s');
  $('bareTotal').textContent=deals[0].units+' × $5';$('colourTotal').textContent=deals[1].units+' × $10';
  showDeals(deals);
  $('sub').textContent=money(base);$('post').textContent=money(freight);$('total').textContent=money(base+freight);
  $('jump').textContent=n?'Review '+n+' · '+money(base+freight)+' ↓':'Your order ↓';
  $('reset').disabled=!n;$('copy').disabled=!n;$('review').disabled=!n;
  $('send').setAttribute('aria-disabled',String(!n));
  if(n)$('send').href=mailto(cart);else $('send').removeAttribute('href');
  $('draft').value=n?summary(cart):'';
  $('feedback').textContent='';
  for(const key of providers)$(key).disabled=!n||busy||$(key).hidden;
  $('cancelled').hidden=true;
  try{sessionStorage.setItem(storage,JSON.stringify(cart))}catch{}
}
function fill(k){cart=heroes.map(()=>[Number(k===0),Number(k===1)]);refresh()}
$('allBare').onclick=()=>fill(0);$('allPainted').onclick=()=>fill(1);$('reset').onclick=()=>fill(-1);
$('send').addEventListener('click',()=>{$('feedback').textContent='Send the draft in your email app. If it didn’t open, copy the request below.'});
$('copy').onclick=async()=>{
  if(!count(cart))return;
  try{
    await navigator.clipboard.writeText(summary(cart));
    $('feedback').textContent='Copied. Paste into your email and send to '+recipient+'.';
  }catch{
    $('letter').showModal();$('draft').focus();$('draft').select();
    $('feedback').textContent='Select and copy the request from the preview.';
  }
};
$('review').onclick=()=>$('letter').showModal();
$('back').onclick=()=>$('letter').close();
$('address').textContent=recipient;

// Never hold up the cart or the email option while the ordering service wakes up.
const status=$('paymentStatus');
async function request(path,options={}){
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),75000);
  try{
    const response=await fetch(shop+'/api'+path,{
      credentials:'omit',cache:'no-store',redirect:'error',signal:controller.signal,...options
    });
    if(response.status===409&&(await response.json()).error==='expired')throw new Error('expired');
    if(!response.ok)throw new Error('Checkout unavailable');
    return await response.json();
  }finally{clearTimeout(timer)}
}
async function loadOptions(){
  if(!/^https?:$/.test(location.protocol)||!window.crypto?.randomUUID)return;
  $('retry').hidden=true;
  status.textContent='';
  const slow=setTimeout(()=>{status.textContent='Checking online payment options…'},1800);
  const email=$('emailOrder');
  try{
    const config=await request('/config');
    status.textContent='';
    if(!['live','test'].includes(config.mode)||!providers.some(p=>config[p]===true))return;
    mode=config.mode;
    $('testMode').hidden=mode!=='test';
    providers.forEach(p=>{
      $(p).hidden=config[p]!==true;
      $(p).disabled=$(p).hidden||!count(cart);
    });
    $('checkout').hidden=false;
    email.querySelector('summary').hidden=false;
    if(!email.contains(document.activeElement)&&!$('feedback').textContent)email.open=false;
  }catch{
    status.textContent='Online checkout is unavailable. You can still request your order by email.';
    $('retry').hidden=false;
  }finally{clearTimeout(slow)}
}
// Keep the same attempt across a timeout or reload. Each finish, hero,
// quantity, provider and payment mode contributes to the cart identity.
function requestId(key){
  let id=attempts.get(key);
  try{id=sessionStorage.getItem(key)||id}catch{}
  if(!id){
    id=crypto.randomUUID();
    attempts.set(key,id);
    try{sessionStorage.setItem(key,id)}catch{}
  }
  return id;
}
function setBusy(active){
  busy=active;
  $('checkout').setAttribute('aria-busy',String(active));
  for(const key of providers)$(key).disabled=busy||!count(cart)||$(key).hidden;
  for(const key of ['choose','reset','offers','emailOrder'])$(key).inert=busy;
}
async function checkout(provider){
  if(busy||!count(cart)||$(provider).hidden)return;
  setBusy(true);
  $('cancelled').hidden=true;
  status.textContent='Opening '+(provider==='stripe'?'Stripe':'PayPal')+'…';
  const key=attemptPrefix+mode+':'+provider+':'+JSON.stringify(cart);
  try{
    const {url}=await request('/checkout',{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({cart,provider,requestId:requestId(key)})
    });
    const target=new URL(url);
    const expected=provider==='stripe'?'https://checkout.stripe.com':
      mode==='test'?'https://www.sandbox.paypal.com':'https://www.paypal.com';
    const paid=target.origin===shop&&target.pathname==='/track'&&!target.search&&target.hash.length>1;
    if((target.origin!==expected&&!paid)||target.username||target.password)throw new Error('Invalid checkout link');
    if(paid){clearOrder();refresh()}
    location.assign(target.href);
  }catch(error){
    setBusy(false);
    if(error.message==='expired'){
      attempts.delete(key);
      try{sessionStorage.removeItem(key)}catch{}
      status.textContent='Your checkout expired. Choose a payment method to start a new checkout.';
      return;
    }
    status.textContent='We couldn’t open checkout. Try again or request your order by email.';
  }
}
providers.forEach(p=>{$(p).onclick=()=>checkout(p)});
$('retry').onclick=loadOptions;
window.addEventListener('pageshow',event=>{
  if(event.persisted){setBusy(false);status.textContent=''}
});
refresh();
if(params.get('cancelled')==='1'){
  $('cancelled').textContent=count(cart)?'Checkout canceled. Your selections are still here.':'Checkout canceled.';
  $('cancelled').hidden=false;
  try{history.replaceState(null,'','order.html')}catch{}
  $('summary').scrollIntoView({block:'start'});
}else if(pick>2)cells[pick].line.scrollIntoView({block:'center'});
loadOptions();
})();
