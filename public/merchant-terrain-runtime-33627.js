// Keep printed merchant outcomes and Sure Footing connected to actual state changes.
(()=>{
'use strict';
const R=globalThis.ascMerchantTerrainRules33627;
if(!R)return;
const remote=()=>typeof mpMode!=='undefined'&&mpMode==='remote'&&typeof mpConnected==='function'&&mpConnected();
const boundRoom=()=>typeof mpMode!=='undefined'&&mpMode==='remote'&&typeof mpRoom!=='undefined'&&!!mpRoom;
const roomReady=()=>typeof mpConnected==='function'&&mpConnected()&&typeof mpJoinReady!=='undefined'&&mpJoinReady;
let installed=false,purchasePending=false;
function redraw(){window.renderInventory?.();window.render?.();window.mpScheduleState?.()}
function fail(message){log(message);window.showLootNotice?.('Purchase not completed',message);return {error:message}}
function spendDifficultMove(h,from){
 const b=R.body(g,h);if(!b||Number(b.actions)<1)return false;
 if(!R.separateDifficultDeparture(from)||b.difficultPrepared)return true;
 if(R.terrainFree(g,h,from)){log(`SURE FOOTING: ${heroDisplayName(h)} ignores the additional Move Action required to leave ${from.name} this Round.`);return true}
 if(Number(b.actions)<2){log(`DIFFICULT TERRAIN: ${heroDisplayName(h)} needs 2 Move Actions available to leave ${from.name}.`);window.render?.();return false}
 b.actions--;b.difficultPrepared=true;log(`DIFFICULT TERRAIN: ${heroDisplayName(h)} spends 1 Move Action overcoming ${from.name} and does not move. A second Move Action is required to leave.`);window.render?.();window.mpScheduleState?.();return false;
}
function install(){
 if(installed)return;installed=true;
 window.spendDifficultMove33627=spendDifficultMove;
 const access=window.merchantAccess;
 window.merchantAccess=function(h){const legacy=access.apply(this,arguments);if(g?.campaign?.downtime&&legacy?.ok===false)return legacy;if(g?.activeMerchant?.closed){const p=R.position(g,h);if(p&&g.activeMerchant.locationKey===`${p.x},${p.y}`)return R.access(g,h)||{ok:false,reason:'This merchant offer has been used.',rarities:[]}}if(R.blockedByGuards(g,h))return {ok:false,reason:'Defeat all Merchant Under Guard opponents to trade here.',rarities:[]};
  const here=R.position(g,h),active=g.activeMerchant;
  if(active?.sourceCard==='EN011'&&here&&active.locationKey===`${here.x},${here.y}`)return R.access(g,h)||{ok:false,reason:'Merchant Under Guard is unavailable here.',rarities:[]};
  if(here&&g.tiles?.[`${here.x},${here.y}`]?.id==='L047')return R.access(g,h)||{ok:false,reason:'The Merchant Caravan cannot trade here right now.',rarities:[]};
  return R.offer(g,h)?R.access(g,h):legacy};
 const price=window.merchantPrice;
 window.merchantPrice=function(a,def){if(g?.campaign?.downtime!==true&&R.offer(g,inventoryHero())){const quote=R.quote(g,inventoryHero(),def.id);if(!quote.error)return quote.price}return price.apply(this,arguments)};
 const buy=window.merchantBuyEquipment;
 async function purchase(h,id,kind='equipment'){
  if(boundRoom()&&!roomReady())return fail('Reconnect to the room before buying an item.');
  // Downtime's existing Resource transaction validates optional-shop Reputation perks.
  if(g?.campaign?.downtime===true)return kind==='equipment'?buy.call(this,h,id):fail('This Item offer is available during the adventure.');
  if(purchasePending)return {pending:true};
  if(!mpCanControl(h)||h!==controlledHero()||heroDefeated(h)||g?.phase!=='Hero Phase')return fail('Use your living Hero during Hero Phase to buy Equipment.');
  if(pLoc||pSearch||pEnc)return fail('Resolve the current prompt before buying an item.');
  const quoted=R.quote(g,h,id,kind);if(quoted.error)return fail(quoted.error);
  if(Number(g.gold||0)<quoted.price)return fail(`The party needs ${quoted.price} Gold to buy ${quoted.name}.`);
  purchasePending=true;
  try{
   let result;
   if(remote()){
    const room=mpRoom,context=R.purchaseContext(g,h,id,kind),seq=()=>Number(window.ascendance3312?.().resourceSeq??-1);
    const submit=()=>window.ascMechanics33621.command('MERCHANT_BUY',{itemId:id,kind,baseResourceSeq:seq(),quotedPrice:quoted.price},h);
    result=await submit();
    // Never retry a timeout, lost ACK, changed offer, or changed price.
    if(result?.code==='STALE_MERCHANT_RESOURCE'&&roomReady()&&mpRoom===room&&mpRole===h&&Number.isSafeInteger(result.resourceSeq)&&seq()===result.resourceSeq&&context&&R.purchaseContext(g,h,id,kind)===context&&Number(g.gold||0)>=quoted.price)result=await submit();
   }else result=R.purchase(g,h,id,kind);
   if(!result||result.error)return fail(result?.error||'The room did not confirm this purchase.');
   log(`SHOP: ${heroDisplayName(h)} buys ${result.name||quoted.name} for ${result.price??quoted.price} Party Gold.`);
   redraw();window.switchInventoryScreen?.('merchant');window.showLootNotice?.('Purchase complete',`${result.name||quoted.name} added to ${heroDisplayName(h)}’s inventory. ${result.price??quoted.price} Gold paid. No Action spent; item not used.`);return result;
  }finally{purchasePending=false}
 }
 window.merchantBuyEquipment=(h,id)=>purchase(h,id,'equipment');
 window.merchantBuyLoot33627=(h,id)=>purchase(h,id,'loot');
 function showLostMerchant(result,h){
  if(!result.opened){log('Lost Merchant: no eligible purchase is available.');return}
  log('Lost Merchant: one stocked Common purchase costs 10 Gold less.');
  setTimeout(()=>{if(!pSearch&&!pEnc&&R.hasLostMerchantChoice(g,h))window.openInventoryScreen?.('merchant')},0);
 }
 const closeInventory=window.closeInventory;
 window.closeInventory=function(){
  const h=controlledHero(),decline=!purchasePending&&document.querySelector('#inventoryOverlay:not(.hidden)')&&R.offer(g,h)?.sourceCard==='SD080';
  const result=closeInventory.apply(this,arguments);
  if(decline){
   if(remote())window.ascMechanics33621.command('DECLINE_LOST_MERCHANT',{},h).then(reply=>{if(reply?.error)fail(reply.error)}).catch(error=>fail(error.message));
   else if(!boundRoom()){R.declineLostMerchant(g,h);redraw()}
  }
  return result;
 };
 const merchantRender=window.renderMerchant;
 window.renderMerchant=function(){
  const rarity=window.merchantFilter3351?.rarity;
  const out=merchantRender.apply(this,arguments),h=inventoryHero(),a=R.offer(g,h),list=document.querySelector('#merchantList'),filter=window.merchantFilter3351||{};
  const access=R.access(g,h),downtime=window.ascDowntimeResourceRules33622;
  const nightOffer=g.campaign?.downtime===true?downtime?.nightMarketQuote(g,h):null;
  if(!list||!access&&(!nightOffer||nightOffer.error))return out;
  const query=String(filter.q||'').trim().toLowerCase();
  const available=LOOT_CARDS.filter(d=>(a?.sourceCard==='SD080'||d.consumable)&&access?.rarities.includes(d.rarity))
   .map(d=>({d,q:R.quote(g,h,d.id,'loot')})).filter(({q})=>!q.error);
  if(nightOffer&&!nightOffer.error){
   const def=LOOT_CARDS.find(row=>row.id===nightOffer.itemId);
   if(def){
    available.push({d:def,q:nightOffer,nightMarket:true});
    const select=document.getElementById('merchantRarity3351');
    if(select&&!Array.from(select.options).some(option=>option.value==='Rare'))select.add(new Option('Rare','Rare'));
    if(select&&rarity==='Rare')select.value=filter.rarity='Rare';
   }
  }
  const type=document.getElementById('merchantType3351');
  for(const category of new Set(available.map(({d})=>d.category))){
   if(type&&!Array.from(type.options).some(o=>o.value===category)){const opt=document.createElement('option');opt.value=category;opt.textContent=category;type.append(opt)}
  }
  if(type&&Array.from(type.options).some(o=>o.value===filter.type))type.value=filter.type;
  const rows=available.filter(({d,q})=>(!filter.type||filter.type==='All'||filter.type===d.category)&&
   (!query||[d.id,d.name,d.effect].join(' ').toLowerCase().includes(query))&&
   (!filter.rarity||filter.rarity==='All'||d.rarity===filter.rarity)&&(!filter.family||filter.family==='All')&&
   (!filter.affordable||Number(g.gold||0)>=q.price));
  if(!rows.length)return out;
  list.querySelector('.merchantEmpty3351')?.remove();
  for(const {d,q,nightMarket}of rows){const card=document.createElement('div');card.className='invCard';const name=document.createElement('b');name.textContent=d.name;const detail=document.createElement('div');detail.className='muted';detail.textContent=`${d.id} · ${d.category} · ${d.rarity} · Buy ${q.price} Gold${nightMarket?' · Night Market':''}`;const text=document.createElement('div');text.className='merchantAbility3351';text.textContent=d.effect;const button=document.createElement('button');button.textContent=q.price?`Buy ${q.price}`:'Buy FREE';button.disabled=Number(g.gold||0)<q.price;button.onclick=()=>nightMarket?window.ascDowntime33622?.buyNightMarket(h,q):window.merchantBuyLoot33627(h,d.id);card.append(name,detail,text,button);list.appendChild(card)}
  const count=document.querySelector('#merchantResultCount3351');if(count)count.textContent=`Showing ${list.querySelectorAll('.invCard').length} available items`;
  return out;
 };
 // The solo resolver owns its local offer; the room constructs its own from the
 // canonical pending card when ENCOUNTER_RESOLVE/SEARCH_RESOLVE commits.
 const resolve=window.resolveEnc;
 window.resolveEnc=async function(){
  const p=pEnc,network=remote();const result=await resolve.apply(this,arguments);
  if(!network&&p&&pEnc!==p&&p.card?.id==='EN029'){
   const active=g.activeEncounter320,token=active?.id===p.card.id?active.token:null;
   const enemies=token?Object.values(g.tiles||{}).flatMap(t=>t.enemies||[]).filter(e=>e.encounterToken===token):[];
   const offer=R.encounterOffer(g,p,enemies);if(offer?.error)log(offer.error);redraw();
  }
  if(p&&pEnc!==p&&p.card?.id==='EN029'){const h=controlledHero();if(!network||p.hero===h||p.roomHero3300===h||p.origin?.hero===h){const show=()=>{if(!R.access(g,h))return;log('Merchant access is available. Choose Buy to add an item to inventory; a new Hero turn is not required.');if(purchasePending||document.querySelector('#inventoryOverlay:not(.hidden)'))return;window.openInventoryScreen?.('merchant');window.switchInventoryScreen?.('merchant')};if(network)setTimeout(show,50);else show()}}
  return result;
 };
 const search=window.searchResolveWorkbook;
 if(typeof search==='function')window.searchResolveWorkbook=function(state,card,tile){const result=search.apply(this,arguments);if(card?.id==='SD080'&&!remote())showLostMerchant(R.searchOffer(g,{...state,card,tileKey:`${state.x},${state.y}`}),state.hero);return result};
 const complete=window.encounterCompletion320;
 if(typeof complete==='function')window.encounterCompletion320=function(){const opened=!remote()&&R.completeGuardedOffer(g),result=complete.apply(this,arguments);if(opened){log('Merchant Under Guard: all listed Enemies are Defeated. Merchant access and the printed discount are available here.');redraw()}return result};
 const statuses=window.heroStatuses;
 window.heroStatuses=function(h){const out=statuses.apply(this,arguments).filter(s=>!String(s).startsWith("Traveler's Charm (Sure Footing used"));if(Number(R.body(g,h)?.travelersCharmRound??-1)===Number(g?.round))out.push("Traveler's Charm (Sure Footing used this Round)");return out};
 window.ascMerchantTerrain33627={version:R.version,rules:R,pending:()=>purchasePending,spendDifficultMove,showLostMerchant};
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>queueMicrotask(install),{once:true});else install();
})();
