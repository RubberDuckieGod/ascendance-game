// Mechanics updates stay fresh online and retain a playable offline cache.
const CACHE='ascendance-v1245-deferred-damage-seraphine-stock';
const CORE=["./","./index.html","./game-choice.js","./game-choice.css","./search-pack-cache-1061.js","./search-forgotten-armory-1061.js","./search-traveling-tinker-1061.js","./search-wounded-hunter-1061.js","./search-recovery-1061.js","./scattered-debris-1061.js","./mobile-3361.css","./hero-abilities-3360.js","./hero-ability-runtime-3361.js","./level-progression-3360.js","./garruk-titan-unbound-1061.js","./garruk-rage-beyond-death-1061.js","./garruk-relentless-fury-1061.js","./garruk-reckless-momentum-1061.js","./garruk-rampage-1061.js","./aldric-driving-assault-1061.js","./rowan-one-shot-1061.js","./night-sovereign-1061.js","./lucien-storm-blades-1061.js","./perfect-riposte-1061.js","./knights-longsword-1061.js","./aldric-legendary-bastion-1061.js","./kael-perfect-sequence-1061.js","./kael-beyond-motion-1061.js","./level-parity-3360.js","./parity-3360.js","./reputation-3360.js","./campaign56-3350.js","./campaign34-3340.js","./campaign2-3330.js","./quest-narratives-3350.js","./world-map-3342.js","./world-map-3343.js","./world-map-3344.js","./manifest.webmanifest","./assets/ascendance-icon-192.png","./assets/ascendance-icon-512.png","./whetstone-rules-1061.js","./owlbear-fletching-1061.js","./goblinbane-oil-1061.js","./warg-hunter-salve-1061.js","./bear-hide-padding-1061.js","./captains-orders-1061.js","./q004-scout-journal-1061.js","./world-tree-bow-1061.js","./world-tree-bow-runtime-1061.js","./too-angry-to-fall-1061.js","./lighting-loot-rules-1061.js","./mechanics-rules-33621.js?v=33625","./mechanics-runtime-33621.js?v=33625","./encounter-deck-rules-33624.js","./encounter-deck-runtime-33624.js","./blight-encounter-rules-33624.js","./blight-encounter-runtime-33624.js","./blight-patch-runtime-33624.js","./phase-sync-runtime-33625.js","./core-locations-3363.js","./reputation-3350.js","./hero-runtime-parity-3362.js","./mobile-3367.js","./mobile-3368.js","./mobile-3369.js","./mobile-33610.js","./hero-card-parity-33611.js","./equipment-loot-parity-33612.js","./fighting-spear-1061.js","./equipment-autohit-33613.js","./content-sync-33614.js","./reveal-runtime-33615.js","./audio-33617.js","./turn-owner-33619.js","./stability-33621.js?v=33625","./downtime-rules-33622.js","./downtime-runtime-33622.js","./quest-rewards-rules-33622.js","./quest-rewards-runtime-33622.js","./arcane-ward-1061.js","./apprentice-staff-1061.js","./apprentice-wand-1061.js","./arcane-barrier-1061.js","./spell-reflection-1061.js","./phase-shift-1061.js","./dodge-roll-1061.js","./soul-shield-1061.js","./energy-shield-1061.js","./temporal-stasis-1061.js","./blink-1061.js","./automatic-countermeasure-1061.js","./snare-rules-33622.js","./snare-runtime-33622.js","./mobile-3365.css","./mobile-3367.css","./mobile-3368.css","./mobile-3369.css","./mobile-33610.css","./mobile-3361.js?v=33624","./mobile-3365.js?v=33624","./masterworks-downtime-capability-1061.js","./equipment-instances-1061.js","./party-stash-rules-1061.js","./masterworks-catalog-1061.js","./masterworks-downtime-rules-1061.js","./masterworks-recon-1061.js","./masterworks-research-1061.js","./masterworks-salvage-1061.js","./masterworks-crafting-1061.js","./masterworks-forge-1061.js","./crafting-tree-rules-1061.js","./crafting-tree-runtime-1061.js","./masterworks-remembrance-1061.js","./masterworks-remembrance-runtime-1061.js","./party-stash-allocation-1061.js","./party-stash-runtime-1061.js","./cleric-resurrection-1061.js","./cleric-resurrection-runtime-1061.js","./quest-transition-rules-33626.js","./quest-transition-runtime-33626.js","./status-rules-33627.js","./tower-shield-1061.js","./quick-strike-rules-1061.js","./shadowfang-fade-away-1061.js","./twinfang-flurry-1061.js","./wand-shadows-1061.js","./status-runtime-33627.js","./merchant-terrain-rules-33627.js","./merchant-terrain-runtime-33627.js","./location-quest-rules-33627.js","./q005-supply-rules-1061.js","./q010-mine-charge-rules-1061.js","./search-shortcut-rules-1061.js","./search-gold-rewards-1061.js","./search-travel-gold-1061.js","./search-prepared-ambush-1061.js","./location-quest-runtime-33627.js","./world-event-chain-rules-33627.js","./world-event-chain-runtime-33627.js","./healing-summons-rules-33627.js","./healing-summons-runtime-33627.js","./hero-reference-33628.js","./status-reference-33628.js","./workbook-parity-runtime-33628.js","./audio/ambience/crownlands.ogg","./audio/ambience/ironspine.ogg","./audio/ambience/stonebrook.ogg","./audio/ambience/stormcoast.ogg","./audio/ambience/sunscar.ogg","./audio/ambience/underground.ogg","./audio/ambience/verdant.ogg","./audio/sfx/attack.ogg","./audio/sfx/card.ogg","./audio/sfx/click.ogg","./audio/sfx/defeat.ogg","./audio/sfx/discard.ogg","./audio/sfx/enemy.ogg","./audio/sfx/explore.ogg","./audio/sfx/fail.ogg","./audio/sfx/heal.ogg","./audio/sfx/hit.ogg","./audio/sfx/phase.ogg","./audio/sfx/reveal.ogg","./audio/sfx/reward.ogg","./audio/sfx/search.ogg","./audio/sfx/status.ogg","./audio/sfx/victory.ogg","./audio/sfx/warning.ogg","./party-resources-v1058.js","./party-resource-sources-v1058.js","./party-resource-extras-v1058.js","./party-resource-controls-v1058.js","./party-resources-runtime-v1058.js","./quest-cinematics-1059.js","./quest-cinematics-1059.js?v=1064","./first-visit-catalog-v1061.js","./first-visit-rules-v1061.js","./first-forge-master-craft-1061.js","./first-visit-runtime-v1061.js","./q004-owlbear-hunt-1061.js","./battlefield-support-v1071.js?v=1071","./battlefield-support-runtime-v1071.js?v=1071","./battlefield-inspector-rules-1061.js","./battlefield-inspector-runtime-1061.js","./encounter-effects-v1070.js?v=1070","./encounter-effects-runtime-v1070.js?v=1070","./hotfix-rules-v1067.js","./masterwork-rules-1066.js","./masterwork-rules-1066.js?v=1066","./quest-rewards-rules-33622.js","./downtime-resource-rules-33622.js","./enemy-catalog-v1074.js?v=1074","./enemy-behavior-v1074.js?v=1074","./enemy-abilities-v1074.js?v=1074","./enemy-hero-attack-v1074.js?v=1074","./enemy-markers-v1074.js?v=1074","./enemy-world-v1074.js?v=1074","./masters-hunt-rules-1061.js","./scout-tracking-map-rules-1061.js","./scout-tracking-map-runtime-1061.js","./scout-compass-1061.js","./scout-compass-runtime-1061.js","./coordinated-strike-1061.js","./heroic-charge-1061.js","./enemy-runtime-v1074.js?v=1074","./mobile-v1074.css?v=1074","./mobile-v1074.js?v=1074"];
CORE.push('./q006-prisoners-1061.js','./dragon-lance-skewer-1061.js','./dragon-lance-skewer-runtime-1061.js');

async function store(cache,request,response){
 if(response.ok)try{await cache.put(request,response.clone())}catch(_){}
 return response;
}
async function networkFirst(event,navigation=false){
 const request=event.request;
 try{
  const response=await fetch(request,{cache:'no-store'});
  if(response.ok){
   // Offline storage can be busy or unavailable. A successful online response
   // must not wait for CacheStorage.open or writes before navigation can parse.
   const copies=[[request,response.clone()]];
   if(navigation)copies.push(['./index.html',response.clone()]);
   event.waitUntil(caches.open(CACHE).then(cache=>Promise.all(copies.map(async([key,copy])=>{
    try{await cache.put(key,copy)}catch(_){}
   }))).catch(()=>{}));
  }else if(response.status>=500){
   const cache=await caches.open(CACHE);
   const fallback=await cache.match(request)||(navigation?await cache.match('./index.html'):null);
   if(fallback)return fallback;
  }
  return response;
 }catch(error){
  const cache=await caches.open(CACHE);
  const fallback=await cache.match(request)||(navigation?await cache.match('./index.html'):null);
  if(fallback)return fallback;
  throw error;
 }
}
async function cachedMedia(request){
 const cache=await caches.open(CACHE),hit=await cache.match(request);
 return hit||store(cache,request,await fetch(request));
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 // A missing optional audio/image must not cancel the playable offline shell.
 await Promise.all(CORE.map(async url=>{try{await store(cache,url,await fetch(url,{cache:'no-store'}))}catch(_){}}));
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const names=await caches.keys();
 await Promise.all(names.filter(name=>name!==CACHE&&name.startsWith('ascendance-')).map(name=>caches.delete(name)));
 // Claim clients without reloading their in-progress, potentially unsaved game.
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET')return;
 const url=new URL(event.request.url);if(url.origin!==self.location.origin)return;
 const destination=event.request.destination;
 if(event.request.mode==='navigate'){event.respondWith(networkFirst(event,true));return}
 // These URLs are mutable across mechanics releases, including unversioned
 // URLs retained by older tabs. Prefer the network and retain offline fallback.
 if(['script','style','manifest'].includes(destination)||/\.(?:js|css|webmanifest)$/i.test(url.pathname)){
  event.respondWith(networkFirst(event));return;
 }
 if(['image','font','audio'].includes(destination))event.respondWith(cachedMedia(event.request));
});
