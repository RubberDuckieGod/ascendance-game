const {test,expect,chromium}=require('@playwright/test');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const express=require('express');

const ROOT=path.resolve(__dirname,'../..'),OLD_CACHE='ascendance-3.36.27-mechanics-1';
const CACHE=fs.readFileSync(path.join(ROOT,'public/sw-3365.js'),'utf8').match(/^const CACHE='([^']+)';/m)?.[1];
if(!CACHE||CACHE===OLD_CACHE)throw Error('The active offline cache needs its own release name.');
// The deployed worker's original navigation/network and asset/cache-first policy.
// Keep this fixture independent of the implementation being tested.
const LEGACY_WORKER=`const CACHE=${JSON.stringify(OLD_CACHE)};
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET'||new URL(event.request.url).origin!==self.location.origin)return;
 if(event.request.mode==='navigate'){event.respondWith(fetch(event.request).then(async response=>{const cache=await caches.open(CACHE);await cache.put('./index.html',response.clone());return response}).catch(()=>caches.match('./index.html')));return}
 event.respondWith(caches.match(event.request).then(hit=>hit||fetch(event.request).then(async response=>{if(response.ok&&['script','style','image','font','manifest'].includes(event.request.destination)){const cache=await caches.open(CACHE);await cache.put(event.request,response.clone())}return response})));
});`;
// Hold only the worker's CacheStorage API, keeping the real HTTP server and
// navigation available. Online gameplay must not wait for offline storage.
const CACHE_PRESSURE_HOOK=`
const pwaOriginalOpen33624=caches.open.bind(caches),pwaHeld33624=[];let pwaHold33624=false;
caches.open=function(...args){return pwaHold33624?new Promise((resolve,reject)=>pwaHeld33624.push(()=>pwaOriginalOpen33624(...args).then(resolve,reject))):pwaOriginalOpen33624(...args)};
self.addEventListener('message',event=>{
 if(event.data?.type!=='ASC_TEST_CACHE_PRESSURE_33624')return;
 pwaHold33624=event.data.hold===true;if(!pwaHold33624)for(const release of pwaHeld33624.splice(0))release();
 event.ports[0]?.postMessage({held:pwaHold33624});
});`;
async function cachePressure(page,hold){return page.evaluate(hold=>new Promise((resolve,reject)=>{
 const channel=new MessageChannel();
 const finish=(error,value)=>{clearTimeout(timer);channel.port1.close();error?reject(error):resolve(value)};
 const timer=setTimeout(()=>finish(Error('Cache pressure control did not reply')),5000);
 channel.port1.onmessage=event=>finish(null,event.data);
 channel.port1.onmessageerror=()=>finish(Error('Cache pressure control reply could not be decoded'));
 try{navigator.serviceWorker.controller.postMessage({type:'ASC_TEST_CACHE_PRESSURE_33624',hold},[channel.port2])}catch(error){finish(error)}
}),hold)}

async function server(){
 const app=express(),state={legacy:true,assetVersion:'A',requests:[]};
 app.use((req,res,next)=>{res.set('Cache-Control','no-store');state.requests.push(req.originalUrl);next()});
 for(const name of ['sw-3361.js','sw-3365.js'])app.get('/'+name,(_req,res)=>res.type('application/javascript').send(state.legacy?LEGACY_WORKER:fs.readFileSync(path.join(ROOT,'public',name),'utf8')+CACHE_PRESSURE_HOOK));
 app.get('/pwa-upgrade-fixture.js',(_req,res)=>res.type('application/javascript').send(`globalThis.pwaFixtureRuns33624??=[];globalThis.pwaFixtureRuns33624.push(${JSON.stringify(state.assetVersion)});`));
 app.get('/pwa-upgrade-fixture.css',(_req,res)=>res.type('text/css').send(`.pwa-upgrade-probe{color:${state.assetVersion==='A'?'rgb(10, 20, 30)':'rgb(40, 50, 60)'}}`));
 app.get('/',(req,res,next)=>{
  if(req.query.pwaFixture!=='1')return next();
  const html=fs.readFileSync(path.join(ROOT,'public/index.html'),'utf8').replace('</head>','<link rel="stylesheet" href="./pwa-upgrade-fixture.css"><script src="./pwa-upgrade-fixture.js"></script></head>').replace(/<body\b[^>]*>/,'$&<div class="pwa-upgrade-probe">Cache upgrade fixture</div>');
  res.type('html').send(html);
 });
 app.use('/assets',express.static(path.join(ROOT,'public','assets')));app.use('/audio',express.static(path.join(ROOT,'audio')));app.use(express.static(path.join(ROOT,'public')));
 const http=await new Promise(resolve=>{const instance=app.listen(0,'127.0.0.1',()=>resolve(instance))});
 return {state,url:`http://127.0.0.1:${http.address().port}/`,close:()=>new Promise(resolve=>http.close(resolve))};
}
test('PWA upgrade: an existing persistent profile bypasses old mechanics, updates mutable assets, and retains an offline game shell without reloading a live game',async({},info)=>{
 test.setTimeout(90000);const host=await server(),profile=fs.mkdtempSync(path.join(os.tmpdir(),'asc-pwa-upgrade-')),measurements={};let context,controlPage,holdingCache=false;
 const launch={headless:true,...info.project.use.launchOptions};
 const mark=phase=>{measurements.phase=phase;if(process.env.ASC_PWA_DEBUG)console.log('PWA upgrade:',phase)};
 try{
  mark('initial legacy worker');context=await chromium.launchPersistentContext(profile,launch);context.setDefaultTimeout(15000);context.setDefaultNavigationTimeout(15000);let page=context.pages()[0]||await context.newPage();page.on('dialog',dialog=>dialog.dismiss());
  await page.goto(host.url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.ascBlightPatch33624?.ready&&navigator.serviceWorker.controller);
  const oldRules='globalThis.ascStaleRules33624=true;\n'+fs.readFileSync(path.join(ROOT,'public/mechanics-rules-33621.js'),'utf8').replace(',validateCooldownSnapshot,',',');
  const oldRuntime='globalThis.ascStaleRuntime33624=true;\n'+fs.readFileSync(path.join(ROOT,'public/mechanics-runtime-33621.js'),'utf8').replace('globalThis.ascBlightPatch33624?.render?.();','');
  await page.evaluate(async({oldRules,oldRuntime,cacheName})=>{
   const cache=await caches.open(cacheName);
   for(const [url,source]of [['./mechanics-rules-33621.js',oldRules],['./mechanics-runtime-33621.js',oldRuntime]])await cache.put(url,new Response(source,{headers:{'Content-Type':'application/javascript'}}));
  },{oldRules,oldRuntime,cacheName:OLD_CACHE});
  // Demonstrate that the old active worker really serves the stale, bare URL.
  expect(await page.evaluate(async()=> (await(await fetch('./mechanics-runtime-33621.js')).text()).includes('ascStaleRuntime33624=true'))).toBe(true);
  mark('first reload under old worker');await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.ascBlightPatch33624?.ready);
  measurements.firstReload=await page.evaluate(()=>{
   init('Q001',['Rowan']);lobbySetMultiplayerControls('local','PWA-UPGRADE-ISOLATED','Rowan');lobbyClose();
   const tracking=g.campaign.levelRuntime3360||(g.campaign.levelRuntime3360={quest:g.campaign.currentQuest,hero:{}});tracking.hero.Rowan??={round:{}};tracking.hero.Rowan.round.actionTypes=['Move'];
   const validation=ascMechanicsRules33621.validateCooldownSnapshot(g,ascMechanicsRules33621.cooldownSnapshot(g));
   g.tiles['0,0'].blightPatches33624=1;render();ascMechanics33621.render();
   return {staleRules:!!globalThis.ascStaleRules33624,staleRuntime:!!globalThis.ascStaleRuntime33624,validation,cleanseVisible:!!document.querySelector('#cleanseBlight33624'),scriptUrls:[...document.scripts].map(script=>script.src).filter(url=>/mechanics-(?:rules|runtime)-33621/.test(url))};
  });
  expect(measurements.firstReload).toMatchObject({staleRules:false,staleRuntime:false,validation:null,cleanseVisible:true});
  expect(measurements.firstReload.scriptUrls).toHaveLength(2);expect(measurements.firstReload.scriptUrls.every(url=>new URL(url).searchParams.get('v')==='33625')).toBe(true);
  // Activate the new worker while an intentionally unsaved game is running.
  await page.evaluate(()=>{g.gold=777;globalThis.pwaUnsavedGuard33624='retain-this-window';localStorage.setItem('asc-pwa-upgrade-proof','persistent-profile');render()});
  mark('activate current worker');host.state.legacy=false;await page.evaluate(async()=>{
   globalThis.pwaPreviousController33624=navigator.serviceWorker.controller;
   const registration=await navigator.serviceWorker.getRegistration();await registration.update();
   globalThis.pwaUpgradeWorker33625=registration.installing||registration.waiting||registration.active;
   if(!pwaUpgradeWorker33625||pwaUpgradeWorker33625===pwaPreviousController33624)throw Error('The upgrade did not create a new Service Worker');
  });
  // waitForFunction polls synchronous truthiness. An async predicate returns a
  // truthy Promise and can finish while its resolved activation check is false.
  // Observe the exact upgraded worker first, then poll asynchronous CacheStorage.
  await page.waitForFunction(()=>globalThis.pwaUpgradeWorker33625?.state==='activated'&&navigator.serviceWorker.controller===globalThis.pwaUpgradeWorker33625&&navigator.serviceWorker.controller!==globalThis.pwaPreviousController33624);
  await expect.poll(()=>page.evaluate(async({current,old})=>{const names=await caches.keys();return {current:names.includes(current),old:names.includes(old)}},{current:CACHE,old:OLD_CACHE})).toEqual({current:true,old:false});
  measurements.workerActivation=await page.evaluate(()=>({exactWorker:navigator.serviceWorker.controller===pwaUpgradeWorker33625,changed:navigator.serviceWorker.controller!==pwaPreviousController33624,state:navigator.serviceWorker.controller.state}));
  expect(measurements.workerActivation).toEqual({exactWorker:true,changed:true,state:'activated'});
  const newModules=['status','merchant-terrain','location-quest','world-event-chain','healing-summons'].flatMap(name=>['rules','runtime'].map(kind=>`./${name}-${kind}-33627.js`)).concat(["./hero-reference-33628.js","./status-reference-33628.js","./workbook-parity-runtime-33628.js","./battlefield-support-v1071.js?v=1071","./battlefield-support-runtime-v1071.js?v=1071","./encounter-effects-v1070.js?v=1070","./encounter-effects-runtime-v1070.js?v=1070","./phase-shift-1061.js","./temporal-stasis-1061.js","./coordinated-strike-1061.js","./heroic-charge-1061.js"]);
  newModules.push(...['catalog','behavior','abilities','hero-attack','markers','world','runtime'].map(name=>`./enemy-${name}-v1074.js?v=1074`),'./mobile-v1074.css?v=1074','./mobile-v1074.js?v=1074');
  newModules.push('./masterworks-downtime-capability-1061.js','./equipment-instances-1061.js','./party-stash-rules-1061.js');
  newModules.push('./search-pack-cache-1061.js','./scattered-debris-1061.js');
  newModules.push('./q006-prisoners-1061.js');
  newModules.push('./game-choice.js','./game-choice.css','./search-forgotten-armory-1061.js','./garruk-reckless-momentum-1061.js','./search-travel-gold-1061.js','./search-traveling-tinker-1061.js');
  newModules.push('./apprentice-staff-1061.js','./apprentice-wand-1061.js','./spell-reflection-1061.js','./blink-1061.js');
  newModules.push('./dragon-lance-skewer-1061.js','./dragon-lance-skewer-runtime-1061.js');
  newModules.push('./fighting-spear-1061.js','./energy-shield-1061.js');
  await expect.poll(()=>page.evaluate(async({cacheName,urls})=>{const cache=await caches.open(cacheName);return Promise.all(urls.map(async url=>!!await cache.match(url)))},{cacheName:CACHE,urls:newModules})).toEqual(newModules.map(()=>true));
  measurements.cachedEffectModules=newModules;
  measurements.unsaved=await page.evaluate(()=>({gold:g.gold,guard:globalThis.pwaUnsavedGuard33624,hero:controlledHero()}));
  expect(measurements.unsaved).toEqual({gold:777,guard:'retain-this-window',hero:'Rowan'});
  mark('online mutable assets');
  // Reload a separate tab so the browser requests mutable URLs for a fresh
  // document, while the original unsaved game remains running untouched.
  const assetPage=await context.newPage();assetPage.on('dialog',dialog=>dialog.dismiss());
  await assetPage.goto(host.url+'?pwaFixture=1',{waitUntil:'domcontentloaded'});await assetPage.waitForFunction(()=>window.ascBlightPatch33624?.ready&&window.pwaFixtureRuns33624);
  expect(await assetPage.evaluate(()=>pwaFixtureRuns33624)).toEqual(['A']);expect(await assetPage.locator('.pwa-upgrade-probe').evaluate(element=>getComputedStyle(element).color)).toBe('rgb(10, 20, 30)');
  controlPage=page;expect(await cachePressure(controlPage,true)).toEqual({held:true});holdingCache=true;
  mark('online mutable assets while CacheStorage is blocked');
  host.state.assetVersion='B';await assetPage.reload({waitUntil:'domcontentloaded'});await assetPage.waitForFunction(()=>window.ascBlightPatch33624?.ready&&window.pwaFixtureRuns33624);
  expect(await assetPage.evaluate(()=>pwaFixtureRuns33624)).toEqual(['B']);expect(await assetPage.locator('.pwa-upgrade-probe').evaluate(element=>getComputedStyle(element).color)).toBe('rgb(40, 50, 60)');
  measurements.cachePressure={navigationCompleted:true,scriptVersion:await assetPage.evaluate(()=>pwaFixtureRuns33624[0])};
  expect(await cachePressure(controlPage,false)).toEqual({held:false});holdingCache=false;
  // Cache writes run independently of document parsing; wait for the real
  // updated responses to be durable before intentionally disconnecting.
  await expect.poll(()=>assetPage.evaluate(async cacheName=>{
   const cache=await caches.open(cacheName),html=await cache.match(location.href),script=await cache.match('./pwa-upgrade-fixture.js'),css=await cache.match('./pwa-upgrade-fixture.css');
   return {html:!!html&&(await html.text()).includes('pwa-upgrade-fixture.js'),script:!!script&&(await script.text()).includes('push("B")'),css:!!css&&(await css.text()).includes('rgb(40, 50, 60)')};
  },CACHE)).toEqual({html:true,script:true,css:true});
  mark('offline mutable assets');await context.setOffline(true);await assetPage.reload({waitUntil:'domcontentloaded'});await assetPage.waitForFunction(()=>window.ascBlightPatch33624?.ready&&window.pwaFixtureRuns33624);
  measurements.offlineAssets=await assetPage.evaluate(()=>({runs:pwaFixtureRuns33624,color:getComputedStyle(document.querySelector('.pwa-upgrade-probe')).color,hasDowntime:!!window.ascDowntime33622}));
  expect(measurements.offlineAssets).toEqual({runs:['B'],color:'rgb(40, 50, 60)',hasDowntime:true});
  expect(await page.evaluate(()=>({gold:g.gold,guard:globalThis.pwaUnsavedGuard33624}))).toEqual({gold:777,guard:'retain-this-window'});
  // Close/reopen the same on-disk profile, then load entirely offline. This is
  // an explicit user navigation; worker activation itself never reloaded it.
  mark('reopen persistent profile offline');await context.close();context=await chromium.launchPersistentContext(profile,launch);context.setDefaultTimeout(15000);context.setDefaultNavigationTimeout(15000);await context.setOffline(true);page=context.pages()[0]||await context.newPage();
  await page.goto(host.url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.ascBlightPatch33624?.ready&&window.ascMechanicsRules33621?.validateCooldownSnapshot&&window.ascBlightEncounter33624&&window.ascDowntime33622&&window.ascPhaseSync33625&&window.ascHealingSummons33627&&window.ascStatus33627?.ready()&&window.ascLocationQuest33627&&window.ascMerchantTerrain33627&&window.ascWorldEventChain33627?.ready()&&window.ascWorkbookParity33628?.ready);
  measurements.reopenedOffline=await page.evaluate(async()=>({proof:localStorage.getItem('asc-pwa-upgrade-proof'),caches:await caches.keys(),hasMechanics:!!ascMechanics33621,hasBlight:!!ascBlightEncounter33624,hasDowntime:!!window.ascDowntime33622,hasPhaseSync:!!window.ascPhaseSync33625,hasHealing:!!window.ascHealingSummons33627,hasStatuses:!!window.ascStatus33627?.ready(),hasHeroReference:!!window.ascHeroStats33628,hasStatusReference:window.ascStatusDefinitions33628?.rows?.length===102,hasWorkbookParity:!!window.ascWorkbookParity33628?.ready,hasLocationQuest:!!window.ascLocationQuest33627,hasMerchant:!!window.ascMerchantTerrain33627,hasWorldEvent:!!window.ascWorldEventChain33627?.ready()}));
  expect(measurements.reopenedOffline).toMatchObject({proof:'persistent-profile',hasMechanics:true,hasBlight:true,hasDowntime:true,hasPhaseSync:true,hasHealing:true,hasStatuses:true,hasHeroReference:true,hasStatusReference:true,hasWorkbookParity:true,hasLocationQuest:true,hasMerchant:true,hasWorldEvent:true});expect(measurements.reopenedOffline.caches).toContain(CACHE);expect(measurements.reopenedOffline.caches).not.toContain(OLD_CACHE);
  await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascPhone1074?.ready());
  expect(await page.evaluate(()=>({stash:!!window.ascPartyStash1061,enabled:window.ascMasterworksDowntimeCapability1061?.enabled(g)}))).toEqual({stash:true,enabled:false});
  expect(await page.evaluate(()=>({goldPerLevel:window.ascClericResurrection1061?.goldPerLevel,available:typeof window.ascClericResurrectionUI1061?.available}))).toEqual({goldPerLevel:50,available:'function'});
  measurements.reopenedOffline.apprenticeEquipment=await page.evaluate(()=>({staff:!!window.ascApprenticeStaff1061,wand:!!window.ascApprenticeWand1061,reflection:!!window.ascSpellReflection1061,blink:!!window.ascBlink1061}));
  expect(measurements.reopenedOffline.apprenticeEquipment).toEqual({staff:true,wand:true,reflection:true,blink:true});
  expect(await page.evaluate(()=>typeof window.ascFirstForgeMasterCraft1061?.begin)).toBe('function');
  measurements.reopenedOffline.dragonLanceSkewer=await page.evaluate(()=>({
   rules:typeof window.ascDragonLanceSkewer1061?.offer,choice:typeof window.ascDragonLanceSkewerRuntime1061?.render}));
  expect(measurements.reopenedOffline.dragonLanceSkewer).toEqual({rules:'function',choice:'function'});
  measurements.reopenedOffline.fightingSpear=await page.evaluate(()=>typeof window.ascFightingSpear1061?.decide);
  expect(measurements.reopenedOffline.fightingSpear).toBe('function');
  measurements.reopenedOffline.energyShield=await page.evaluate(()=>typeof window.ascEnergyShield1061?.offer);
  expect(measurements.reopenedOffline.energyShield).toBe('function');
  measurements.reopenedOffline.hasEnemyRules=true;measurements.reopenedOffline.hasPhoneLayout=true;
  mark('complete');
 }finally{
  if(holdingCache&&controlPage&&!controlPage.isClosed())await cachePressure(controlPage,false).catch(()=>{});
  await info.attach('service-worker-upgrade-measurement',{body:JSON.stringify(measurements),contentType:'application/json'});if(context)await context.close();await host.close();fs.rmSync(profile,{recursive:true,force:true});
 }
});
