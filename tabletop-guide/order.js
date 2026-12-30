'use strict';
(()=>{
const heroes=window.HEROES;
const cost=[5,10],shipping=7;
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
window.Shop={subtotal};
// UI
const $=id=>document.getElementById(id);
const shop='https://ascendance-orders.onrender.com';
const providers=['stripe','paypal'];
const taxPause='Online ordering is paused while we finish sales tax setup. You can still compare prices.';
const standardNote=$('checkoutNote').textContent;
let mode='off',busy=false,stripeTax=false;
const params=new URLSearchParams(location.search);
const preview=params.get('preview')==='test';
const shopPage=preview?'order.html?preview=test':'order.html';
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
  try{history.replaceState(null,'',shopPage)}catch{}
}
if(pick>=0){
  if(!cart[pick][0]&&!cart[pick][1])cart[pick][params.get('finish')==='painted'?1:0]=1;
  try{history.replaceState(null,'',shopPage)}catch{}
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
function showEstimate(){
  const n=count(cart);
  $('taxRow').hidden=!stripeTax||!n;
  $('totalLabel').textContent=stripeTax&&n?'Before tax':'Total';
  $('jump').textContent=n?'Review '+n+(stripeTax?'':' · '+$('total').textContent)+' ↓':'Your order ↓';
  $('checkoutNote').textContent=stripeTax?
    'Stripe calculates any sales tax from your US shipping address. Review the final total before you pay.':standardNote;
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
  showEstimate();
  $('reset').disabled=!n;
  for(const key of providers)$(key).disabled=!n||busy||$(key).hidden;
  $('cancelled').hidden=true;
  try{sessionStorage.setItem(storage,JSON.stringify(cart))}catch{}
}
function fill(k){cart=heroes.map(()=>[Number(k===0),Number(k===1)]);refresh()}
$('allBare').onclick=()=>fill(0);$('allPainted').onclick=()=>fill(1);$('reset').onclick=()=>fill(-1);
// Keep the cart usable while the payment service wakes up.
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
function closeCheckout(message){
  mode='off';
  stripeTax=false;
  showEstimate();
  $('checkout').hidden=true;
  $('testMode').hidden=true;
  for(const p of providers)$(p).hidden=$(p).disabled=true;
  $('shopNotice').hidden=!message;
  $('shopNotice').textContent=message||'';
  status.textContent=message?'Checkout is unavailable. You can still review your total.':'Checking payment options…';
  $('retry').hidden=!message;
}
function available(config,provider){
  return config.taxPending!==true&&config[provider]===true&&(provider==='stripe'||config.stripeTax!==true);
}
async function loadOptions(){
  closeCheckout();
  if(!/^https?:$/.test(location.protocol)||!window.crypto?.randomUUID){
    closeCheckout('Open the shop in an up-to-date browser over HTTPS to check out.');
    return;
  }
  try{
    const config=await request('/config');
    // The preview must never switch to real payments when sales open.
    if(config.taxPending===true&&!preview)return closeCheckout(taxPause);
    if(config.mode!==(preview?'test':'live')||!providers.some(p=>available(config,p))){
      closeCheckout(preview?'Test checkout is off. Open the regular shop to check live availability.':
        'Ordering is currently closed. You can still choose heroes and compare prices.');
      return;
    }
    mode=config.mode;
    stripeTax=config.stripeTax===true;
    showEstimate();
    status.textContent='';
    $('shopNotice').hidden=true;
    $('testMode').hidden=mode!=='test';
    providers.forEach(p=>{
      $(p).hidden=!available(config,p);
      $(p).disabled=$(p).hidden||!count(cart);
    });
    $('checkout').hidden=false;
  }catch{
    closeCheckout('We couldn’t reach the payment service. Try again in a moment.');
  }
}
// Keep the same attempt across a timeout or reload. Each finish, hero,
// quantity, provider, tax setting and payment mode contributes to the cart identity.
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
  for(const key of ['choose','reset','offers'])$(key).inert=busy;
}
async function checkout(provider){
  if(busy||mode==='off'||!count(cart)||$(provider).hidden)return;
  setBusy(true);
  $('cancelled').hidden=true;
  status.textContent='Opening '+(provider==='stripe'?'Stripe':'PayPal')+'…';
  const key=attemptPrefix+mode+':'+provider+':'+(stripeTax?'tax:':'')+JSON.stringify(cart);
  try{
    // A tab can remain open across a change from sandbox to live or back.
    const config=await request('/config');
    if(config.taxPending===true&&!preview){
      setBusy(false);
      return closeCheckout(taxPause);
    }
    if(config.mode!==mode||!available(config,provider)||(config.stripeTax===true)!==stripeTax)
      throw new Error('Payment settings changed');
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
    closeCheckout('We couldn’t open checkout. Your selections are still here.');
  }
}
providers.forEach(p=>{$(p).onclick=()=>checkout(p)});
$('retry').onclick=loadOptions;
window.addEventListener('pageshow',event=>{
  if(event.persisted){setBusy(false);loadOptions()}
});
refresh();
if(params.get('cancelled')==='1'){
  $('cancelled').textContent=count(cart)?'Checkout canceled. Your selections are still here.':'Checkout canceled.';
  $('cancelled').hidden=false;
  try{history.replaceState(null,'',shopPage)}catch{}
  $('summary').scrollIntoView({block:'start'});
}else if(pick>2)cells[pick].line.scrollIntoView({block:'center'});
loadOptions();
})();
