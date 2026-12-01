const {test,expect}=require('@playwright/test');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),net=require('node:net');
const {spawn}=require('node:child_process'),{once}=require('node:events');
let server;
test.beforeAll(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-iphone1074-'));
 const port=await new Promise((resolve,reject)=>{const listener=net.createServer();listener.on('error',reject);listener.listen(0,'127.0.0.1',()=>{const p=listener.address().port;listener.close(()=>resolve(p))})});
 const child=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'../..'),env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let output='';for(const stream of [child.stdout,child.stderr])stream.on('data',d=>output=(output+d).slice(-10000));
 const url='http://127.0.0.1:'+port+'/';await expect.poll(async()=>{if(child.exitCode!==null)throw Error(output);try{return(await fetch(url+'health')).ok}catch{return false}}).toBe(true);
 server={dir,url,close:async()=>{if(child.exitCode===null){const ended=once(child,'exit');child.kill('SIGTERM');await ended}fs.rmSync(dir,{recursive:true,force:true})}};
});
test.afterAll(async()=>server?.close());
async function open(browser,size,device={},beforeLoad){
 const context=await browser.newContext({viewport:size,isMobile:true,hasTouch:true,deviceScaleFactor:2,...device}),page=await context.newPage();
 if(beforeLoad)await beforeLoad(page);
 page.phoneErrors1074=[];page.on('pageerror',e=>page.phoneErrors1074.push(String(e)));page.phoneDialogs1074=[];page.on('dialog',d=>{page.phoneDialogs1074.push({type:d.type(),message:d.message()});return d.type()==='prompt'?d.accept('1'):d.dismiss()});
 await page.goto(server.url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.ascPhone1074?.ready()&&window.ascEnemyRuntime1074?.ready()&&window.ascStatus33627?.ready()&&window.ascPhaseSync33625?.ready());
 return {context,page};
}
function seed(options={}){
 const party=options.party||['Lyra','Aldric','Seraphine','Mira'],actor=party[0];init(options.quest||'Q003',party);
 const base=structuredClone(g.tiles['0,0']);Object.assign(base,{id:'L003',terrain:'Road',visited:true,firstVisitUsed:true,firstVisitTriggered:true,enc:false,traits:[],special:'Open trail.',reveal:'None.',ongoing:'None.',enemies:[]});
 const names=['Forest Path','Fallen Watchtower','Ancient Ruins','Sunlit Crossing','Stone Bridge','Hilltop Camp'];g.tiles={};for(let x=0;x<6;x++)g.tiles[x+',0']={...structuredClone(base),name:names[x],edges:{W:x>0,E:x<5}};
 g.round=3;g.phase='Hero Phase';g.activeHero=actor;g.actions=3;g.conditions=[];g.hero={x:2,y:0};
 for(const h of party){const b=ascStatusRules33627.body(g,h),x=options.positions?.[h]??({Lyra:0,Aldric:2,Seraphine:0,Mira:5}[h]||0);Object.assign(b,{actions:3,conditions:h==='Mira'?['Guarded']:[],stealth:false});if(h==='Aldric')g.hero={x,y:0};else Object.assign(b,{x,y:0});}
 if(options.potion){
  const b=ascStatusRules33627.body(g,actor);b.hp=1;b.actions=options.actorActions??2;g.inventory[actor]=[{kind:'loot',id:options.potion,key:'loot:'+options.potion,qty:2}];
 }
 const source=[...g.lyraHand,...g.lyraDeck,...g.lyraDiscard];g.lyraHand=['Backstab','Smoke Bomb','Shadowstep'].map(name=>source.find(c=>c.name===name));g.lyraDeck=source.filter(c=>!g.lyraHand.includes(c));g.lyraDiscard=[];
 for(const [i,spec] of (options.enemies||[{id:'E001',key:'0,0'},{id:'E002',key:'0,0'},{id:'E005',key:'5,0'}]).entries()){const en=encounterEnemy320(spec.id);en.enemyUid1074='phone-'+spec.id+(options.malacharCards?'-'+i:'');if(options.malacharCards&&spec.hp){en.hp=spec.hp;en.max=spec.hp;}g.tiles[spec.key].enemies.push(en)}
 if(options.quest==='Q002'){
  g.tiles['0,0'].id='L000';g.tiles['0,0'].name='Stonebrook';g.tiles['1,0'].id='L047';g.tiles['1,0'].name='Merchant Caravan';g.tiles['1,0'].edges.E=false;g.tiles['2,0'].edges.W=false;
  g.campaign.q002={caravanRevealed:true,caravanSetup1067:true,resolved:false,reinforcementCount:0,wagons:[1,2].map(id=>({id,x:1,y:0,supply:3,rescued:false,destroyed:false}))};
  ascStatusRules33627.body(g,actor).actions=options.actorActions??3;
 }else g.campaign.q003={watchtowerRevealed:false,spawned:false,beaconLit:false,emptyRounds:0,resolved:false};
 if(options.malacharCards){
  const b=runtimeHeroState('Malachar'),all=[...(b.hand||[]),...(b.deck||[]),...(b.discard||[])];
  b.hand=options.malacharCards.map(id=>{const c=all.find(x=>x.id===id);if(!c)throw Error('Malachar card missing: '+id);return c});
  b.deck=all.filter(c=>!b.hand.includes(c));b.discard=[];
   if(options.heatSinkSpent){b.equipmentLoot33612=b.equipmentLoot33612||{};b.equipmentLoot33612['eq140:round']=g.round;}
  g.tiles['1,0'].id='L017';g.campaign.q003.watchtowerRevealed=true;g.campaign.q003.spawned=true;
 }

 lobbyClose();lobbySetMultiplayerControls('local','PHONE1074',actor);render();
 const save=serializableGameState();save.adventureStarted32723=true;save.game.adventureStarted32723=true;
 save.game.roomAuthority3300={version:'3.36.21',round:3,phase:'Hero Phase',turnHero:actor,started:Object.fromEntries(party.map(h=>[h,h===actor])),actions:Object.fromEntries(party.map(h=>[h,h===actor?(options.actorActions??3):0])),startSeqByHero:Object.fromEntries(party.map(h=>[h,h===actor?1:0])),passed:Object.fromEntries(party.map(h=>[h,false])),activationSeq:1,seq:4};
 return save;
}
function snapshot(){return {controlled:controlledHero(),active:g.activeHero,round:g.round,phase:g.phase,heroes:Object.fromEntries(partyHeroes().map(h=>{const b=ascStatusRules33627.body(g,h);return [h,{hp:b.hp,actions:heroActionCount(h),pos:heroPos(h),conditions:b.conditions}]})),enemies:Object.entries(g.tiles).flatMap(([key,t])=>t.enemies.map(e=>({key,name:e.name,hp:e.hp,conditions:e.conditions}))),hand:g.lyraHand.map(c=>c.uid)}}
async function ready(page){await page.waitForFunction(()=>document.body.classList.contains('ascPhone1074'));await expect(page.locator('#phoneLocation1074')).not.toBeEmpty();await page.waitForFunction(()=>!document.getElementById('heroAbilityToast3366')||Number(getComputedStyle(document.getElementById('heroAbilityToast3366')).opacity)===0)}
// Rendering replaces phone rows; wait for the locator to resolve a visible
// current row, then keep the original strict geometry assertions.
async function bounds(locator,size){let b;await expect.poll(async()=>{b=await locator.boundingBox();return b!==null},{message:'Visible bounding box for '+locator.toString()}).toBe(true);expect(b).not.toBeNull();expect(b.x).toBeGreaterThanOrEqual(-1);expect(b.y).toBeGreaterThanOrEqual(-1);expect(b.x+b.width).toBeLessThanOrEqual(size.width+1);expect(b.y+b.height).toBeLessThanOrEqual(size.height+1);return b}
async function shot(page,info,name){const out=info.outputPath(name+'.png');await page.screenshot({path:out});fs.mkdirSync('/tmp/asc-iphone-final',{recursive:true});fs.copyFileSync(out,'/tmp/asc-iphone-final/'+name+'.png')}

for(const size of [{width:390,height:844},{width:430,height:932},{width:375,height:667}])test(`Phone ${size.width}×${size.height}: Location scene, original full map, readable sheets and thumb controls remain contained`,async({browser},info)=>{
 const {context,page}=await open(browser,size);
 try{
  await page.evaluate(seed);await ready(page);const before=await page.evaluate(snapshot);
  await expect(page.locator('#phoneLocation1074')).toHaveText('Forest Path');await expect(page.locator('.phoneEnemy1074')).toHaveCount(2);await expect(page.locator('.phoneHero1074')).toHaveCount(4);
  await expect(page.locator('#phoneQuiet1074')).toBeHidden();await expect(page.locator('#phoneEnemies1074')).toBeVisible();await expect(page.locator('#phoneLocationSub1074')).toHaveText('Here: Lyra · Seraphine');
  expect(await page.evaluate(()=>Math.max(document.body.scrollWidth,document.documentElement.scrollWidth))).toBeLessThanOrEqual(size.width);
  const footer=await bounds(page.locator('#phoneCommands1074'),size),dock=await bounds(page.locator('#ascMobileDock3361'),size);expect(footer.y+footer.height).toBeLessThanOrEqual(dock.y+1);
  const touchTargets=await page.locator('#phoneCommands1074 button,.phoneEnemy1074,.phoneHero1074').evaluateAll(nodes=>nodes.map(e=>{const r=e.getBoundingClientRect();return {name:e.getAttribute('aria-label')||e.textContent,width:r.width,height:r.height}}));for(const box of touchTargets){expect(box.width,box.name).toBeGreaterThanOrEqual(44);expect(box.height,box.name).toBeGreaterThanOrEqual(44)}
  expect(await page.locator('#phonePartyGrid1074').evaluate(e=>e.scrollHeight<=e.clientHeight+1)).toBe(true);
  await shot(page,info,'battle-'+size.width);
  const lastHero=page.locator('.phoneHero1074').last();await lastHero.scrollIntoViewIfNeeded();const lastBox=await bounds(lastHero,size);expect(lastBox.y+lastBox.height).toBeLessThanOrEqual(footer.y+1);await page.locator('#phoneMain1074').evaluate(e=>e.scrollTop=0);
  const archer=page.getByRole('button',{name:'Inspect Goblin Archer',exact:true});await archer.click();await expect(page.locator('#enemyName')).toHaveText('Goblin Archer');await bounds(page.locator('#enemyPanel'),size);
  await expect(page.locator('#enemyStats')).toContainText('One normal Attack per activation');await expect(page.locator('#enemyStats')).toContainText('Maintain ranged distance');
  await shot(page,info,'enemy-'+size.width);await page.locator('#enemyPanel').press('Escape');await expect(archer).toBeFocused();
  await page.locator('[data-phone-command="cards"]').click();await expect(page.locator('#ascMobileCardsOverlay3367')).toBeVisible();await bounds(page.locator('.ascMobileCardNav3367'),size);await page.locator('#ascMobileCardNext3367').click();await expect(page.locator('.ascMobileCardName3367')).toHaveText('Smoke Bomb');await page.locator('#ascMobileCardsClose3367').click();
  await page.locator('[data-phone-command="more"]').click();await expect(page.locator('#phoneMore1074')).toBeVisible();await bounds(page.locator('#phoneMore1074'),size);await expect(page.locator('#phoneMoreBody1074')).toContainText('Pass');await page.locator('#phoneMore1074').press('Escape');await expect(page.locator('[data-phone-command="more"]')).toBeFocused();
  await page.locator('#phoneMiniMap1074').click();await expect(page.locator('.boardwrap')).toBeVisible();await bounds(page.locator('.phoneHeader1074'),size);await bounds(page.locator('#phoneTurn1074'),size);await bounds(page.locator('.boardwrap'),size);await bounds(page.locator('#phoneMapBar1074'),size);
  const list=page.locator('.tile[data-key="0,0"] .enemyList');expect(await list.evaluate(e=>({width:getComputedStyle(e).scrollbarWidth,webkit:getComputedStyle(e,'::-webkit-scrollbar').display}))).toEqual({width:'none',webkit:'none'});
  await expect(list.locator('.enemy')).toHaveCount(2);await expect(list.locator('.enemyRange1071')).toHaveText(['M','R1']);await shot(page,info,'full-map-'+size.width);await page.locator('#phoneMapBack1074').click();
  await page.locator('#ascMobileDock3361 [data-pane="log"]').click();await expect(page.locator('#ascMobileLogOverlay3367')).toBeVisible();await expect(page.locator('#ascMobileLogContent3367')).not.toBeEmpty();await page.locator('#ascMobileLogClose3367').click();
  expect(await page.evaluate(snapshot)).toEqual(before);
 }finally{await context.close()}
});

test('Phone commands use the real Attack and Move consumers without changing card or turn rules',async({browser})=>{
 const {context,page}=await open(browser,{width:390,height:844});
 try{
  await page.evaluate(seed,{party:['Lyra','Aldric'],enemies:[{id:'E001',key:'1,0'}]});await ready(page);
  await expect(page.locator('#phoneQuiet1074')).toBeVisible();await expect(page.locator('#phoneEnemies1074')).toBeHidden();
  await page.locator('[data-phone-command="move"]').click();await page.locator('.tile[data-key="1,0"] .tname').click();await expect.poll(()=>page.evaluate(()=>({x:g.lyra.x,actions:g.lyra.actions}))).toEqual({x:1,actions:2});
  await page.locator('#phoneMapBack1074').click();await expect(page.locator('#phoneLocation1074')).toHaveText('Fallen Watchtower');
  // Native level-1 Lyra has 4 Attack plus two Iron Daggers; Raider Armor 1 leaves 5 damage.
  await page.locator('[data-phone-command="attack"]').click();await expect.poll(()=>page.evaluate(()=>({hp:g.tiles['1,0'].enemies[0].hp,actions:g.lyra.actions}))).toEqual({hp:1,actions:1});
 }finally{await context.close()}
});

async function twoClients(browser,options={}){
 const a=await open(browser,{width:390,height:844}),b=await open(browser,options.peerSize||{width:430,height:932},options.peerDevice||{}),pages=[a.page,b.page],party=options.party||['Lyra','Aldric','Seraphine','Mira'],save=await a.page.evaluate(seed,{...options,party}),code='PHONE'+Date.now()+Math.floor(Math.random()*100000);
 fs.writeFileSync(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state:save}));
 for(const [i,page]of pages.entries()){await page.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpConnect()},{code,hero:party[i]});await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');if(i===0||!options.peerDesktop)await ready(page)}
 return {pages,close:()=>Promise.all([a.context.close(),b.context.close()])};
}
test('Two phones: all party Locations and Conditions stay visible, distant Heroes appear on minimap, and teammate inspection remains read only off turn',async({browser},info)=>{
 const room=await twoClients(browser);try{
  const [owner,peer]=room.pages;await expect(peer.locator('#phonePartyTurn1079')).toBeVisible();await expect(peer.locator('#phonePartyTurn1079 [data-party-turn-hero="Lyra"]')).toContainText('Acting · 3 AP');await expect(peer.locator('#phonePartyTurn1079 [data-party-turn-hero="Aldric"]')).toContainText('Ready');await expect(peer.locator('#phoneLocation1074')).toHaveText('Ancient Ruins');await expect(peer.locator('#phoneTurn1074')).toContainText('Lyra’s turn');await expect(peer.locator('[data-phone-command="attack"]')).toBeDisabled();
  const mira=peer.locator('[data-phone-hero="Mira"]');await expect(mira.locator('.phoneHeroPlace1074')).toHaveText('Hilltop Camp');await expect(peer.locator('[data-phone-hero-owner1081="Mira"] .phoneHeroConditions1074')).toContainText('Guarded');
  expect(await peer.locator('[data-phone-map-heroes]').evaluateAll(nodes=>nodes.flatMap(e=>e.dataset.phoneMapHeroes.split(',')).sort())).toEqual(['Aldric','Lyra','Mira','Seraphine']);
  const before=await peer.evaluate(snapshot);await mira.click();await expect(peer.locator('#phoneLocation1074')).toHaveText('Hilltop Camp');await expect(peer.locator('#phoneTurn1074')).toContainText('Viewing Mira · Read only');await expect(peer.locator('#phoneTurn1074')).toContainText('Lyra’s turn');
  for(const b of await peer.locator('#phoneCommands1074 button').all())await expect(b).toBeDisabled();await shot(peer,info,'teammate-preview-430');
  await peer.locator('#phoneMiniMap1074').click();await peer.locator('.tile[data-key="4,0"]').click();expect(await peer.evaluate(snapshot)).toEqual(before);
  await peer.locator('#phoneReturn1074').click();await expect(peer.locator('#phoneMapBack1074')).toBeFocused();await peer.locator('#phoneMapBack1074').click();await expect(peer.locator('#phoneLocation1074')).toHaveText('Ancient Ruins');
  await owner.locator('[data-phone-command="attack"]').click();await expect.poll(()=>peer.evaluate(()=>g.tiles['0,0'].enemies.find(e=>enemyId322(e)==='E001').hp)).toBe(1);await expect(peer.locator('[data-phone-hero="Lyra"] .phoneHeroVitals1074')).toContainText('2 AP');await expect(peer.locator('#phonePartyTurn1079 [data-party-turn-hero="Lyra"]')).toContainText('Acting · 2 AP');expect(await peer.evaluate(()=>controlledHero())).toBe('Aldric');
 }finally{await room.close()}
});

test('Two phones hand off turns through Actions and show Enemy Phase while a saved-Action Smoke Bomb resolves',async({browser})=>{
 const room=await twoClients(browser,{party:['Lyra','Mira'],positions:{Lyra:0,Mira:1},enemies:[{id:'E001',key:'0,0'}]});try{
  const [owner,peer]=room.pages;
  await owner.evaluate(()=>{for(const name of ['lyraDeclaredReactionWindow','runtimeHeroReactionWindow']){const before=window[name];window[name]=function(){const self=this,args=arguments;return new Promise((resolve,reject)=>{window.phoneReactionRelease1074=async()=>{try{resolve(await before.apply(self,args))}catch(e){reject(e)}}})}}});
  await owner.locator('[data-phone-command="more"]').click();await owner.locator('#phoneMoreBody1074').getByRole('button',{name:'End Turn / Hold Actions',exact:true}).click();await peer.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero===null);for(const page of room.pages){await expect(page.locator('#phonePartyTurn1079 [data-party-turn-hero="Lyra"]')).toContainText('Done · 3 held');await expect(page.locator('#phonePartyTurn1079 [data-party-turn-hero="Mira"]')).toContainText('Ready')}
  await peer.locator('[data-phone-command="more"]').click();await peer.locator('#phoneMoreBody1074').getByRole('button',{name:'Start My Turn',exact:true}).click();await expect(peer.locator('#phoneTurn1074')).toContainText('Your turn · Mira');await expect(owner.locator('#phonePartyTurn1079 [data-party-turn-hero="Mira"]')).toContainText('Acting · 3 AP');
  await peer.locator('[data-phone-command="more"]').click();await peer.locator('#phoneMoreBody1074').getByRole('button',{name:'End Turn / Hold Actions',exact:true}).click();
  await owner.waitForFunction(()=>typeof window.phoneReactionRelease1074==='function');for(const page of room.pages)await expect(page.locator('#phoneTurn1074')).toContainText('Resolving');await owner.evaluate(()=>phoneReactionRelease1074());
  for(const page of room.pages){await page.waitForFunction(()=>g.round===4&&g.phase==='Hero Phase');expect(await page.evaluate(()=>g.lyraDiscard.some(c=>c.name==='Smoke Bomb'))).toBe(true)}
  expect(owner.phoneDialogs1074.some(d=>d.message.includes('Available Reactions')&&d.message.includes('Smoke Bomb'))).toBe(true);
 }finally{await room.pages[0].evaluate(()=>window.phoneReactionRelease1074?.()).catch(()=>{});await room.close()}
});

test('Phone Actions resolve the current native Enemy interaction after a room-style rerender',async({browser})=>{
 const {context,page}=await open(browser,{width:390,height:844});try{
  await page.evaluate(seed,{party:['Lyra','Mira'],enemies:[]});await ready(page);
  await page.evaluate(()=>{ascEnemyWorld1074.state(g).pieces.push({id:'phone-tribal-totem',kind:'TribalTotem',name:'Tribal Totem',key:'0,0',hp:5,armor:0,active:true,hostile:true,destructible:true});render()});
  await page.locator('[data-phone-command="more"]').click();const action=page.locator('#phoneMoreBody1074').getByRole('button',{name:'Attack Tribal Totem (5 Health, 0 Armor)',exact:true});await expect(action).toBeEnabled();
  await page.evaluate(()=>render());await action.click();await expect.poll(()=>page.evaluate(()=>({pieces:g.enemyRules1074.pieces,actions:g.lyra.actions}))).toEqual({pieces:[],actions:2});
 }finally{await context.close()}
});

test('Phone Quest and Menu keep campaign downtime and the next Quest reachable',async({browser})=>{
 const {context,page}=await open(browser,{width:375,height:667});try{
  await page.evaluate(seed,{party:['Lyra','Mira'],enemies:[]});await ready(page);
  await page.evaluate(()=>{resolveQuestAttempt('Retreated');render()});
  await page.locator('#phoneQuest1074').click();await expect(page.locator('#ascMobileQuestOverlay33610')).toBeVisible();await expect(page.locator('#ascMobileQuestTransitionCard33610')).toBeVisible();
  const begin=page.locator('#ascMobileQuestTransition33610').getByRole('button',{name:/^Begin Q001/});await expect(begin).toBeEnabled();await begin.scrollIntoViewIfNeeded();await bounds(begin,{width:375,height:667});
  await page.locator('#ascMobileQuestClose33610').click();await page.locator('#ascMobileDock3361 [data-pane="menu"]').click();await page.locator('#ascMobileMenuOverlay33610 [data-go="downtime"]').click();await expect(page.locator('#inventoryOverlay')).toBeVisible();await page.locator('#inventoryOverlay').getByRole('button',{name:'Close',exact:true}).click();
  await page.locator('#phoneQuest1074').click();await begin.click();await expect(page.locator('#questNarrativeModal3341')).toBeVisible();await page.locator('#questNarrativeBegin3341').scrollIntoViewIfNeeded();await bounds(page.locator('#questNarrativeBegin3341'),{width:375,height:667});await page.locator('#questNarrativeBegin3341').click();await expect.poll(()=>page.evaluate(()=>({quest:g.campaign.currentQuest,downtime:g.campaign.downtime}))).toEqual({quest:'Q001',downtime:false});expect(page.phoneErrors1074).toEqual([]);
 }finally{await context.close()}
});

test('Phone Sound Settings stay reachable in Location, full map, and Menu; the dialog fits narrow and landscape screens',async({browser})=>{
 for(const size of [{width:320,height:568},{width:852,height:393},{width:390,height:844}]){
  const {context,page}=await open(browser,size);try{
   await page.waitForFunction(()=>!!window.ascendanceAudio33617);await page.evaluate(seed);await ready(page);
   const before=await page.evaluate(snapshot),sound=page.locator('#phoneSound1074');await bounds(sound,size);await sound.click();const mixer=page.locator('#audioOverlay33617');await expect(mixer).toBeVisible();await bounds(mixer,size);
   await expect(mixer.getByRole('checkbox',{name:'Music',exact:true})).toBeChecked();await expect(mixer.locator('#audioCompat33617')).toBeAttached();
   await mixer.getByRole('button',{name:'Close',exact:true}).click();await expect(mixer).toHaveCount(0);
   await page.locator('#phoneMiniMap1074').click();await bounds(page.locator('.boardwrap'),size);await bounds(page.locator('#phoneMapBar1074'),size);await sound.click();await expect(mixer).toBeVisible();await mixer.getByRole('button',{name:'Close',exact:true}).click();
   await page.locator('#phoneMapBack1074').click();await page.locator('[data-phone-command="more"]').click();await page.locator('#phoneMoreBody1074').getByRole('button',{name:'Sound Settings',exact:true}).click();await expect(mixer).toBeVisible();await mixer.getByRole('button',{name:'Close',exact:true}).click();
   await page.locator('#ascMobileDock3361 [data-pane="menu"]').click();await page.locator('#ascMobileMenuOverlay33610 [data-go="sound"]').click();await expect(mixer).toBeVisible();await mixer.getByRole('button',{name:'Close',exact:true}).click();expect(await page.evaluate(snapshot)).toEqual(before);
   expect(await page.evaluate(()=>Math.max(document.body.scrollWidth,document.documentElement.scrollWidth))).toBeLessThanOrEqual(size.width);expect(page.phoneErrors1074).toEqual([]);
  }finally{await context.close()}
 }
});

async function showFrontMenu1077(page){
 await page.evaluate(()=>{document.getElementById('playerLogin32714').classList.add('hidden');document.getElementById('frontMain32714').classList.remove('hidden');document.getElementById('frontPlayer32714').textContent='Long Test Player Name';document.getElementById('gameLobby').classList.remove('hidden');lobbyShow()});
 await page.waitForFunction(()=>document.getElementById('audioMenuBtn33617')?.closest('.frontProfile32714')&&document.getElementById('worldMapLobbyBtn3342'));
}
test('World map keeps the selected region across delayed startup retries',async({browser})=>{
 const {context,page}=await open(browser,{width:320,height:568},{},p=>p.addInitScript(()=>{
  // Hold only the real world-map initialization retries, then release them
  // after the user changes regions. This makes the startup race reproducible.
  const original=window.setTimeout;window.worldMapBootRetries1090=[];
  window.setTimeout=function(fn,delay,...args){
   if(typeof fn==='function'&&[350,1400,1900,2600].includes(Number(delay))&&String(fn).includes('installButtons()')&&String(fn).includes('ASCENDANCE_WORLD_MAP_VERSION')){
    window.worldMapBootRetries1090.push(()=>fn(...args));return original(()=>{},delay)
   }
   return original.call(window,fn,delay,...args)
  };
 }));
 try{
  await showFrontMenu1077(page);
  await page.locator('#worldMapLobbyBtn3342').click();
  const map=page.locator('#worldMapOverlay3342'),pick=map.locator('.wmMobileRegions1077 [data-region="stormcoast"]');
  await pick.scrollIntoViewIfNeeded();await pick.click();
  await expect(pick).toHaveAttribute('aria-pressed','true');
  expect(await page.evaluate(()=>ascendance3342().selected)).toBe('stormcoast');
  expect(await page.evaluate(()=>{const callbacks=window.worldMapBootRetries1090.splice(0);for(const run of callbacks)run();return callbacks.length})).toBe(4);
  expect(await page.evaluate(()=>ascendance3342().selected)).toBe('stormcoast');
  await expect(pick).toHaveAttribute('aria-pressed','true');
  await expect(map.locator('#wmDetails3342 h3')).toHaveText('Storm Coast');
  expect(page.phoneErrors1074).toEqual([]);
 }finally{await context.close()}
});
async function noHorizontalOverflow1077(locator){
 const dims=await locator.evaluate(e=>({scroll:e.scrollWidth,client:e.clientWidth}));
 expect(dims.scroll).toBeLessThanOrEqual(dims.client+1)
}
for(const size of [{width:320,height:568},{width:393,height:852},{width:430,height:932},{width:852,height:393}])test('Phone lobby and world map '+size.width+'×'+size.height+': all actions fit and remain reachable',async({browser},info)=>{
 test.setTimeout(90000);const {context,page}=await open(browser,size);
 try{
  await showFrontMenu1077(page);const lobby=page.locator('#gameLobby'),shell=lobby.locator('.lobbyShell'),nav=lobby.locator('#frontMain32714>.lobbyMenu'),profile=lobby.locator('.frontProfile32714');
  await bounds(shell,size);await bounds(profile,size);await bounds(nav,size);await noHorizontalOverflow1077(lobby);await noHorizontalOverflow1077(nav);
  const name=await profile.locator('#frontPlayer32714').boundingBox(),switcher=await profile.getByRole('button',{name:'Switch Player'}).boundingBox(),menu=await nav.boundingBox();
  expect(name.x+name.width).toBeLessThanOrEqual(size.width+1);expect(switcher.y+switcher.height).toBeLessThanOrEqual(menu.y+1);await shot(page,info,'lobby-'+size.width+'x'+size.height);
  await profile.locator('#audioMenuBtn33617').click();await expect(page.locator('#audioOverlay33617')).toBeVisible();await page.locator('#audioClose33617').click();
  await nav.getByRole('button',{name:/^New Game/}).click();const rail=page.locator('#lobbyNew .heroRail3299');await expect(rail.locator('.heroTile3299')).toHaveCount(16);
  await noHorizontalOverflow1077(lobby);await noHorizontalOverflow1077(page.locator('#lobbyNew'));
  const last=rail.locator('.heroTile3299').last(),h=await last.getAttribute('data-h');await last.scrollIntoViewIfNeeded();await last.click();await expect(page.locator('#lobbyNewHero')).toHaveValue(h);await expect(rail.locator('[data-h="'+h+'"]')).toHaveClass(/active/);
  expect(await rail.locator('.heroTileName3299').evaluateAll(nodes=>nodes.every(n=>getComputedStyle(n).whiteSpace!=='nowrap'&&getComputedStyle(n).textOverflow!=='ellipsis'))).toBe(true);
  await page.locator('#lobbyNew .heroStart3299').scrollIntoViewIfNeeded();await bounds(page.locator('#lobbyNew .heroStart3299'),size);await expect(page.locator('#lobbyNew .heroStart3299')).toBeEnabled();
  // Read-only fixture responses: never touch a production save or Delete.
  await page.route('**/api/saves',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({rooms:[{room:'LONG-TEST-ROOM-CODE',campaignName:'A long campaign title to verify wrapping',savedAt:'2026-11-29T12:00:00Z'}]})}));
  await nav.getByRole('button',{name:/^Manage Saves/}).click();await expect(page.locator('#savedRoomList')).toContainText('LONG-TEST-ROOM-CODE');await noHorizontalOverflow1077(lobby);await page.locator('#savedRoomList').getByRole('button',{name:'Delete',exact:true}).scrollIntoViewIfNeeded();await bounds(page.locator('#savedRoomList').getByRole('button',{name:'Delete',exact:true}),size);
  await nav.getByRole('button',{name:/^Load Game/}).click();await expect(page.locator('#loadRoomList')).toContainText('LONG-TEST-ROOM-CODE');await noHorizontalOverflow1077(lobby);
  await nav.getByRole('button',{name:/^Join Game/}).click();await page.locator('#lobbyJoinRoom').scrollIntoViewIfNeeded();await bounds(page.locator('#lobbyJoinRoom'),size);await noHorizontalOverflow1077(lobby);
  await nav.locator('#worldMapLobbyBtn3342').click();const map=page.locator('#worldMapOverlay3342'),body=map.locator('.wmBody3342'),art=map.locator('#wmMap3342'),close=map.locator('#wmClose3342');
  await expect(map).toBeVisible();await bounds(close,size);await bounds(art,size);await noHorizontalOverflow1077(body);await noHorizontalOverflow1077(map.locator('.wmMapWrap3342'));
  const ratio=await art.evaluate(e=>e.clientWidth/e.clientHeight);expect(ratio).toBeGreaterThan(1.29);expect(ratio).toBeLessThan(1.38);await expect(map.locator('#wmArt3344')).toBeAttached();await expect.poll(()=>map.locator('#wmArt3344').evaluate(img=>img.naturalWidth>0&&img.naturalHeight>0)).toBe(true);await shot(page,info,'world-map-'+size.width+'x'+size.height);
  const picks=map.locator('.wmMobileRegions1077 button');await expect(picks).toHaveCount(6);for(let i=0;i<6;i++){const p=picks.nth(i);await p.scrollIntoViewIfNeeded();await p.click();await expect(p).toHaveAttribute('aria-pressed','true');const region=await p.getAttribute('data-region');expect(await page.evaluate(()=>ascendance3342().selected)).toBe(region);await noHorizontalOverflow1077(body)}
  await close.click();await expect(map).toBeHidden();await expect(lobby).toBeVisible();expect(page.phoneErrors1074).toEqual([]);
 }finally{await context.close()}
});

test('Party chat: iPhone and Android-sized Chrome clients send during another Hero turn, display unread counts and preserve game state',async({browser},info)=>{
 const android={width:412,height:915},room=await twoClients(browser,{party:['Lyra','Aldric'],peerSize:android,peerDevice:{userAgent:'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'}});
 try{
  const [owner,peer]=room.pages;
  for(const page of room.pages)await page.waitForFunction(()=>window.ascPartyChat1078?.state().connected);
  const before=await peer.evaluate(snapshot);await expect(peer.locator('#phoneTurn1074')).toContainText('Lyra’s turn');await expect(peer.locator('[data-phone-command="attack"]')).toBeDisabled();
  await bounds(peer.locator('#phoneChat1078'),android);await peer.locator('#phoneChat1078').click();
  const panel=peer.locator('#partyChat1078');await expect(panel).toBeVisible();await bounds(panel,android);
  await panel.locator('#chatInput1078').fill('I can cover the archer. <img src=x onerror=alert(1)>');await panel.locator('#chatSend1078').click();
  await expect(panel.locator('.chatMessage1078')).toHaveCount(1);await expect(panel.locator('.chatMessage1078 p')).toHaveText('I can cover the archer. <img src=x onerror=alert(1)>');await expect(panel.locator('.chatMessage1078 img')).toHaveCount(0);
  await expect(owner.locator('#phoneChat1078 .chatUnread1078')).toHaveText('1');
  await owner.locator('#phoneChat1078').click();await expect(owner.locator('#partyChat1078 .chatMessageHead1078')).toContainText('Aldric');await expect(owner.locator('#phoneChat1078 .chatUnread1078')).toBeHidden();
  await owner.locator('#chatInput1078').fill('Agreed.');await owner.locator('#chatInput1078').press('Enter');await expect(panel.locator('.chatMessage1078')).toHaveCount(2);await expect(panel.locator('.chatMessage1078').last()).toContainText('Agreed.');
  await shot(peer,info,'party-chat-android');
  await peer.locator('#chatClose1078').click();await owner.locator('#chatClose1078').click();expect(await peer.evaluate(snapshot)).toEqual(before);
  const code=await peer.evaluate(()=>mpRoom);await peer.evaluate(code=>{mpDisconnect();lobbySetMultiplayerControls('remote',code,'Aldric');mpConnect()},code);
  await peer.waitForFunction(()=>ascPartyChat1078.state().connected&&ascPartyChat1078.state().messages.length===2);
  await peer.locator('#phoneChat1078').click();await expect(peer.locator('#partyChat1078 .chatMessage1078')).toHaveCount(2);
 }finally{await room.close()}
});
test('Party chat is available on desktop and in the multiplayer waiting lobby; solo has no room chat',async({browser})=>{
 const context=await browser.newContext({viewport:{width:1280,height:800}}),page=await context.newPage();
 try{await page.goto(server.url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.ascPartyChat1078?.ready());await expect(page.locator('#desktopChat1078')).toBeHidden();
  await page.evaluate(()=>{init('Q003',['Lyra']);lobbyClose();lobbySetMultiplayerControls('remote','CHAT-DESKTOP-'+Date.now(),'Lyra');mpFreshNewGame32529=true;mpConnect()});
  await page.waitForFunction(()=>ascPartyChat1078.state().connected);await expect(page.locator('#lobbyChat1078')).toBeAttached();
  const lobby=page.locator('#partyLobby32716');const button=await lobby.isVisible()?page.locator('#lobbyChat1078'):page.locator('#desktopChat1078');
  await expect(button).toBeVisible();await button.click();await expect(page.locator('#partyChat1078')).toBeVisible();await page.locator('#chatInput1078').fill('Ready when you are.');await page.locator('#chatSend1078').click();await expect(page.locator('#partyChat1078 .chatMessage1078')).toContainText('Ready when you are.');
 }finally{await context.close()}
});

test('Phone and desktop: final Action automatically marks the teammate Done and the next Hero Ready',async({browser})=>{
 const room=await twoClients(browser,{party:['Lyra','Aldric'],enemies:[],peerDesktop:true,peerSize:{width:1440,height:900},peerDevice:{isMobile:false,hasTouch:false,deviceScaleFactor:1}});
 try{
  const [owner,peer]=room.pages;
  const desktop=peer.locator('#desktopPartyTurn1079');
  const phone=owner.locator('#phonePartyTurn1079');
  await expect(desktop).toBeVisible();
  await expect(desktop.locator('[data-party-turn-hero="Lyra"]')).toContainText('Acting · 3 AP');
  await expect(desktop.locator('[data-party-turn-hero="Aldric"]')).toContainText('Ready');
  await owner.locator('[data-phone-command="move"]').click();
  await expect(phone).toBeVisible();
  for(const [i,x] of [1,2,3].entries()){
   await owner.locator('.tile[data-key="'+x+',0"] .tname').click();
   await expect.poll(()=>peer.evaluate(()=>ascRoomTurn33618.state()?.actions?.Lyra)).toBe(2-i);
   if(i<2)await expect(desktop.locator('[data-party-turn-hero="Lyra"]')).toContainText('Acting · '+(2-i)+' AP');
  }
  await expect(desktop.locator('[data-party-turn-hero="Lyra"]')).toContainText('Done · 0 AP');
  await expect(phone.locator('[data-party-turn-hero="Lyra"]')).toContainText('Done · 0 AP');
  await expect(desktop.locator('[data-party-turn-hero="Aldric"]')).toContainText('Ready');
  await expect.poll(()=>peer.evaluate(()=>ascRoomTurn33618.state()?.turnHero)).toBeNull();
 }finally{await room.close()}
});

test('Q002 solo: moving a Wagon spends exactly one Action and zero Actions blocks another move',async({browser})=>{
 const {context,page}=await open(browser,{width:390,height:844});
 try{
  await page.evaluate(seed,{quest:'Q002',party:['Lyra'],positions:{Lyra:1},enemies:[],actorActions:1});await ready(page);
  await page.locator('[data-phone-command="more"]').click();
  await page.locator('#phoneMoreBody1074').getByRole('button',{name:'Move Wagon · 1 Action',exact:true}).click();
  await expect.poll(()=>page.evaluate(()=>({actions:g.lyra.actions,rescued:g.campaign.q002.wagons.filter(w=>w.rescued).length}))).toEqual({actions:0,rescued:1});
  await page.evaluate(()=>window.q002MoveWagon());expect(await page.evaluate(()=>g.campaign.q002.wagons.filter(w=>w.rescued).length)).toBe(1);
 }finally{await context.close()}
});
test('Q002 two phones: Wagon movement and Action payment synchronize and the last paid rescue completes the quest',async({browser})=>{
 const room=await twoClients(browser,{quest:'Q002',party:['Lyra','Aldric'],positions:{Lyra:1,Aldric:0},enemies:[],actorActions:2});
 try{
  const [owner,peer]=room.pages;
  for(let i=1;i<=2;i++){
   await owner.locator('[data-phone-command="more"]').click();
   await owner.locator('#phoneMoreBody1074').getByRole('button',{name:'Move Wagon · 1 Action',exact:true}).click();
   for(const page of room.pages)await expect.poll(()=>page.evaluate(()=>({actions:ascRoomTurn33618.state()?.actions?.Lyra,rescued:g.campaign.q002.wagons.filter(w=>w.rescued).length}))).toEqual({actions:2-i,rescued:i});
  }
  for(const page of room.pages){
   await expect.poll(()=>page.evaluate(()=>g.campaign.questStatus.Q002)).toBe('Completed');
   expect(await page.evaluate(()=>g.campaign.history.filter(x=>x.quest==='Q002'&&x.outcome==='Completed').length)).toBe(1);
   expect(await page.evaluate(()=>Object.values(g.campaign.questRewardReceipts33622||{}).filter(r=>r.quest==='Q002').length)).toBe(1);
  }
 }finally{await room.close()}
});

test('Phone status inspection: tap each Hero and Enemy condition for its authored effect, duration and removal without spending AP',async({browser})=>{
 const size={width:390,height:844}, {context,page}=await open(browser,size);
 try{
  await page.evaluate(seed,{party:['Lyra','Aldric'],enemies:[{id:'E001',key:'0,0'}]});await ready(page);
  await page.evaluate(()=>{
   g.lyra.conditions=['Poisoned','Guarded'];const e=g.tiles['0,0'].enemies[0];e.conditions=['Bleeding'];
   ascStatusRules33627.recordApplication(g.lyra,'Poisoned',{round:g.round});
   ascStatusRules33627.recordApplication(g.lyra,'Guarded',{round:g.round,duration:'Until the end of your next turn.'});
   render();
  });
  const before=await page.evaluate(snapshot),modal=page.locator('#statusInfo1081'),hero=page.locator('#phonePartyGrid1074 [data-phone-hero-owner1081="Lyra"]');
  const poison=hero.getByRole('button',{name:'Read status: Poisoned',exact:true});await poison.tap();
  await expect(modal).toBeVisible();await expect(modal.locator('h2')).toHaveText('Poisoned');await expect(modal).toContainText('Suffer 1 damage at the start of your activation.');await expect(modal).toContainText('Antidote');await expect(modal).toContainText('Until removed.');await expect(modal).toContainText('Lyra');
  await bounds(modal,size);
  // Simulate an incoming room refresh rebuilding the chip while its rules are open.
  await page.evaluate(()=>{const chip=document.querySelector('#phonePartyGrid1074 [data-phone-hero-owner1081="Lyra"] [data-status-info1081="Poisoned"]');chip.replaceWith(chip.cloneNode(true));render()});
  await modal.getByRole('button',{name:'Close',exact:true}).click();await expect(modal).toBeHidden();await expect(poison).toBeFocused();
  await page.evaluate(()=>render());await expect(poison).toBeFocused();
  await hero.getByRole('button',{name:'Read status: Guarded',exact:true}).tap();await expect(modal).toContainText('Current applied duration');await expect(modal).toContainText('Until the end of your next turn.');await modal.getByRole('button',{name:'Close',exact:true}).click();
  await page.locator('#phoneEnemies1074').getByRole('button',{name:'Read status: Bleeding',exact:true}).tap();await expect(modal.locator('h2')).toHaveText('Bleeding');await expect(modal).toContainText('Goblin Raider');await expect(modal).toContainText('start of your activation');await modal.getByRole('button',{name:'Close',exact:true}).click();
  await expect(page.locator('#enemyPanel')).toBeHidden();expect(await page.evaluate(snapshot)).toEqual(before);
  expect(await page.evaluate(()=>ascStatusInfo1081.catalog().length===103&&ascStatusInfo1081.catalog().every(r=>{const x=ascStatusInfo1081.lookup(r['Status ID']);return x.known&&x.name===r.Name&&!!x.effect&&!!x.duration&&!!x.removal}))).toBe(true);
  expect(page.phoneErrors1074).toEqual([]);
 }finally{await context.close()}
});
test('Off-turn status inspection works on desktop and mobile without claiming a Hero or mutating room state',async({browser})=>{
 const room=await twoClients(browser,{peerDesktop:true,peerSize:{width:1440,height:900},peerDevice:{isMobile:false,hasTouch:false,deviceScaleFactor:1}});
 try{
  const [phone,desktop]=room.pages;
  for(const [page,root] of [[phone,'#phonePartyGrid1074 [data-phone-hero-owner1081="Mira"]'],[desktop,'#combatHud32920 [data-status-hero1081="Mira"]']]){
   const before=await page.evaluate(snapshot),chip=page.locator(root).getByRole('button',{name:'Read status: Guarded',exact:true}),modal=page.locator('#statusInfo1081');
   await chip.click();await expect(modal.locator('h2')).toHaveText('Guarded');await expect(modal).toContainText('Mira');await expect(modal).toContainText('Armor');await modal.getByRole('button',{name:'Close',exact:true}).click();
   expect(await page.evaluate(snapshot)).toEqual(before);await expect(modal).toBeHidden();
   expect(await page.evaluate(()=>ascRoomTurn33618.state()?.turnHero)).toBe('Lyra');
  }
 }finally{await room.close()}
});

test('Healing potion solo: using one potion pays one Action and consumes one copy',async({browser})=>{
 const {context,page}=await open(browser,{width:390,height:844});
 try{
  await page.evaluate(seed,{party:['Lyra'],enemies:[],potion:'LT002',actorActions:2});await ready(page);
  const out=await page.evaluate(()=>window.useConsumable('Lyra','loot:LT002'));
  expect(out?.error).toBeUndefined();
  await expect.poll(()=>page.evaluate(()=>({hp:g.lyra.hp,actions:g.lyra.actions,qty:g.inventory.Lyra.find(r=>r.id==='LT002')?.qty||0,discard:g.lootDiscard}))).toEqual({hp:5,actions:1,qty:1,discard:['LT002']});
 }finally{await context.close()}
});
test('Healing potion multiplayer: payment, recovery and consumption agree on both phones; last AP ends turn',async({browser})=>{
 const room=await twoClients(browser,{party:['Lyra','Aldric'],enemies:[],potion:'LT001',actorActions:1});
 try{
  const [owner,peer]=room.pages;
  const denied=await peer.evaluate(()=>window.useConsumable('Aldric','loot:LT002'));
  expect(denied?.error).toBeTruthy();
  for(const page of room.pages)expect(await page.evaluate(()=>g.lootDiscard)).toEqual([]);
  await owner.evaluate(()=>window.useConsumable('Lyra','loot:LT001'));
  for(const page of room.pages){
   await expect.poll(()=>page.evaluate(()=>({hp:g.lyra.hp,actions:ascRoomTurn33618.state()?.actions?.Lyra,qty:g.inventory.Lyra.find(r=>r.id==='LT001')?.qty||0,discard:g.lootDiscard}))).toEqual({hp:3,actions:0,qty:1,discard:['LT001']});
   await expect(page.locator('#phonePartyTurn1079 [data-party-turn-hero="Lyra"]')).toContainText('Done · 0 AP');
  }
  await owner.evaluate(()=>window.useConsumable('Lyra','loot:LT001'));
  for(const page of room.pages)await expect.poll(()=>page.evaluate(()=>({hp:g.lyra.hp,qty:g.inventory.Lyra.find(r=>r.id==='LT001')?.qty||0,discard:g.lootDiscard}))).toEqual({hp:3,qty:1,discard:['LT001']});
 }finally{await room.close()}
});

const malacharFixture1081={party:['Malachar','Garruk'],positions:{Malachar:1,Garruk:2},enemies:[{id:'E004',key:'1,0',hp:30},{id:'E004',key:'1,0',hp:30},{id:'E002',key:'1,0',hp:30},{id:'E001',key:'5,0',hp:30}]};
function spellSnapshot1081(){
 const b=runtimeHeroState('Malachar');
 return {hp:b.hp,actions:b.actions,bonus:Number(b.nextAttackBonus||0),volatile:!!b.volatileAfter,heatSinkSpent:b.equipmentLoot33612?.['eq140:round']===g.round,watchtower:g.tiles['1,0'].enemies.map(e=>e.hp),outside:g.tiles['5,0'].enemies.map(e=>e.hp),hand:b.hand.map(c=>c.id),discard:b.discard.map(c=>c.id)};
}
async function cast1081(page,id){
 await page.evaluate(id=>{const card=runtimeHeroState('Malachar').hand.find(c=>c.id===id);if(!card)throw Error('Card unavailable: '+id);return playExtraCard(card)},id);
}
test('Q003 Fireball in solo: all three Watchtower Enemies take damage, distant Enemy does not, card costs 3 Actions once',async({browser})=>{
 const {context,page}=await open(browser,{width:390,height:844});try{
  await page.evaluate(seed,{...malacharFixture1081,malacharCards:['H011-005']});await ready(page);
  const before=await page.evaluate(spellSnapshot1081);expect(before.watchtower).toEqual([30,30,30]);
  await cast1081(page,'H011-005');
  const after=await page.evaluate(spellSnapshot1081);expect(after.watchtower).toHaveLength(3);expect(after.watchtower.every((hp,i)=>hp<before.watchtower[i])).toBe(true);expect(after.watchtower[0]).toBe(after.watchtower[1]);expect(after.outside).toEqual(before.outside);
  expect(after.actions).toBe(0);expect(after.discard.filter(x=>x==='H011-005')).toHaveLength(1);
 }finally{await context.close()}
});
test('Q003 two clients: Fireball commits every Watchtower hit before final-Action turn handoff',async({browser})=>{
 const room=await twoClients(browser,{...malacharFixture1081,malacharCards:['H011-005']});try{
  const [owner,peer]=room.pages;const before=await peer.evaluate(spellSnapshot1081);expect(before.watchtower).toEqual([30,30,30]);
  await cast1081(owner,'H011-005');
  await expect.poll(async()=>{const after=await peer.evaluate(spellSnapshot1081);return after.watchtower.length===3&&after.watchtower.every((hp,i)=>hp<before.watchtower[i])}).toBe(true);
  const after=await peer.evaluate(spellSnapshot1081);expect(after.watchtower[0]).toBe(after.watchtower[1]);expect(after.outside).toEqual(before.outside);
  await expect.poll(()=>peer.evaluate(()=>ascRoomTurn33618.state()?.passed?.Malachar)).toBe(true);
  await expect.poll(()=>peer.evaluate(spellSnapshot1081)).toMatchObject({actions:0,watchtower:after.watchtower,discard:['H011-005']});
  await expect.poll(()=>owner.evaluate(spellSnapshot1081)).toMatchObject({actions:0,watchtower:after.watchtower,discard:['H011-005']});
 }finally{await room.close()}
});
for(const remote of [false,true])for(const heatSinkSpent of [false,true])test('Volatile Magic + Arc Lightning '+(remote?'two clients':'solo')+' / '+(heatSinkSpent?'Heat Sink spent':'Heat Sink ready')+': +3 to next Attack, all 3 distinct targets, one self-damage event',async({browser})=>{
 const options={...malacharFixture1081,malacharCards:['H011-015','H011-007'],heatSinkSpent};
 let room=null,context=null,owner,peer;
 if(remote){room=await twoClients(browser,options);[owner,peer]=room.pages}else{const opened=await open(browser,{width:390,height:844});context=opened.context;owner=opened.page;await owner.evaluate(seed,options);await ready(owner);peer=owner}
 try{
  const before=await owner.evaluate(spellSnapshot1081);expect(before.heatSinkSpent).toBe(heatSinkSpent);
  expect(await owner.evaluate(()=>heroHasEquipped('Malachar','EQ140'))).toBe(true);
  const expectedHp=before.hp-(heatSinkSpent?1:0);
  await cast1081(owner,'H011-015');
  await expect.poll(()=>owner.evaluate(spellSnapshot1081)).toMatchObject({actions:2,bonus:3,volatile:true,discard:['H011-015']});
  if(remote)await expect.poll(()=>peer.evaluate(spellSnapshot1081)).toMatchObject({actions:2,bonus:3,volatile:true});
  await cast1081(owner,'H011-007');
  await expect.poll(async()=>{const s=await peer.evaluate(spellSnapshot1081);return s.watchtower.every((hp,i)=>hp<before.watchtower[i])&&s.actions===0&&s.hp===expectedHp&&s.heatSinkSpent}).toBe(true);
  const after=await peer.evaluate(spellSnapshot1081);expect(after.watchtower[1]-after.watchtower[0]).toBe(3);expect(after.outside).toEqual(before.outside);
  await expect.poll(()=>owner.evaluate(spellSnapshot1081)).toMatchObject({hp:expectedHp,actions:0,bonus:0,volatile:false,heatSinkSpent:true,watchtower:after.watchtower});
 }finally{if(room)await room.close();else await context.close()}
});
