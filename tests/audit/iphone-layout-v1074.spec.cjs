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
async function open(browser,size,device={}){
 const context=await browser.newContext({viewport:size,isMobile:true,hasTouch:true,deviceScaleFactor:2,...device}),page=await context.newPage();
 page.phoneErrors1074=[];page.on('pageerror',e=>page.phoneErrors1074.push(String(e)));page.phoneDialogs1074=[];page.on('dialog',d=>{page.phoneDialogs1074.push({type:d.type(),message:d.message()});return d.type()==='prompt'&&!page.cancelPhonePrompt1074?d.accept('1'):d.dismiss()});
 await page.goto(server.url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.ascPhone1074?.ready()&&window.ascEnemyRuntime1074?.ready()&&window.ascStatus33627?.ready()&&window.ascPhaseSync33625?.ready());
 return {context,page};
}
function seed(options={}){
 const party=options.party||['Lyra','Aldric','Seraphine','Mira'],actor=party[0];init(options.quest||'Q003',party);
 if(options.remembrance){
  g.campaign.instanceId32537='hall-after-q002-fixture';
  if(!ascMasterworksDowntimeCapability1061.activateFresh(g))throw Error('Quest fixture requires an authorized new campaign.');
 }
 const base=structuredClone(g.tiles['0,0']);Object.assign(base,{id:'L003',terrain:'Road',visited:true,firstVisitUsed:true,firstVisitTriggered:true,enc:false,traits:[],special:'Open trail.',reveal:'None.',ongoing:'None.',enemies:[]});
 const names=['Forest Path','Fallen Watchtower','Ancient Ruins','Sunlit Crossing','Stone Bridge','Hilltop Camp'];g.tiles={};for(let x=0;x<6;x++)g.tiles[x+',0']={...structuredClone(base),name:names[x],edges:{W:x>0,E:x<5}};
 g.round=3;g.phase='Hero Phase';g.activeHero=actor;g.actions=3;g.conditions=[];g.hero={x:2,y:0};
 for(const h of party){const b=ascStatusRules33627.body(g,h),x=options.positions?.[h]??({Lyra:0,Aldric:2,Seraphine:0,Mira:5}[h]||0);Object.assign(b,{actions:3,conditions:h==='Mira'?['Guarded']:[],stealth:false});if(h==='Aldric')g.hero={x,y:0};else Object.assign(b,{x,y:0});}
 const source=[...g.lyraHand,...g.lyraDeck,...g.lyraDiscard];g.lyraHand=['Backstab','Smoke Bomb','Shadowstep'].map(name=>source.find(c=>c.name===name));g.lyraDeck=source.filter(c=>!g.lyraHand.includes(c));g.lyraDiscard=[];
 for(const spec of options.enemies||[{id:'E001',key:'0,0'},{id:'E002',key:'0,0'},{id:'E005',key:'5,0'}]){const en=encounterEnemy320(spec.id);en.enemyUid1074='phone-'+spec.id;g.tiles[spec.key].enemies.push(en)}
 if(options.quest==='Q002'){
  g.tiles['0,0'].id='L000';g.tiles['0,0'].name='Stonebrook';g.tiles['1,0'].id='L047';g.tiles['1,0'].name='Merchant Caravan';g.tiles['1,0'].edges.E=false;g.tiles['2,0'].edges.W=false;
  g.campaign.q002={caravanRevealed:true,caravanSetup1067:true,resolved:false,reinforcementCount:0,wagons:[1,2].map(id=>({id,x:1,y:0,supply:3,rescued:false,destroyed:false}))};
  ascStatusRules33627.body(g,actor).actions=options.actorActions??3;
  if(options.merchantLedger){
   const index=g.lootDeck.indexOf('LT114');
   if(index<0)throw Error('Expected the physical Merchant Ledger stock.');
   g.lootDeck.splice(index,1);addInventoryItem(actor,'LT114','loot',1);
  }
 }else g.campaign.q003={watchtowerRevealed:false,spawned:false,beaconLit:false,emptyRounds:0,resolved:false};
 lobbyClose();lobbySetMultiplayerControls('local','PHONE1074',actor);render();
 const save=serializableGameState();save.adventureStarted32723=true;save.game.adventureStarted32723=true;
 save.game.roomAuthority3300={version:'3.36.21',round:3,phase:'Hero Phase',turnHero:actor,started:Object.fromEntries(party.map(h=>[h,h===actor])),actions:Object.fromEntries(party.map(h=>[h,h===actor?(options.actorActions??3):0])),startSeqByHero:Object.fromEntries(party.map(h=>[h,h===actor?1:0])),passed:Object.fromEntries(party.map(h=>[h,false])),activationSeq:1,seq:4};
 return save;
}
function snapshot(){return {controlled:controlledHero(),active:g.activeHero,round:g.round,phase:g.phase,heroes:Object.fromEntries(partyHeroes().map(h=>{const b=ascStatusRules33627.body(g,h);return [h,{hp:b.hp,actions:heroActionCount(h),pos:heroPos(h),conditions:b.conditions}]})),enemies:Object.entries(g.tiles).flatMap(([key,t])=>t.enemies.map(e=>({key,name:e.name,hp:e.hp,conditions:e.conditions}))),hand:g.lyraHand.map(c=>c.uid)}}
async function ready(page){await page.waitForFunction(()=>document.body.classList.contains('ascPhone1074'));await expect(page.locator('#phoneLocation1074')).not.toBeEmpty();await page.waitForFunction(()=>!document.getElementById('heroAbilityToast3366')||Number(getComputedStyle(document.getElementById('heroAbilityToast3366')).opacity)===0)}
async function bounds(locator,size){const b=await locator.boundingBox();expect(b).not.toBeNull();expect(b.x).toBeGreaterThanOrEqual(-1);expect(b.y).toBeGreaterThanOrEqual(-1);expect(b.x+b.width).toBeLessThanOrEqual(size.width+1);expect(b.y+b.height).toBeLessThanOrEqual(size.height+1);return b}
async function shot(page,info,name){const out=info.outputPath(name+'.png');await page.screenshot({path:out});fs.mkdirSync('/tmp/asc-iphone-final',{recursive:true});fs.copyFileSync(out,'/tmp/asc-iphone-final/'+name+'.png')}

for(const size of [{width:390,height:844},{width:430,height:932},{width:375,height:667}])test(`Phone ${size.width}×${size.height}: Location scene, original full map, readable sheets and thumb controls remain contained`,async({browser},info)=>{
 const {context,page}=await open(browser,size);
 try{
  await page.evaluate(seed);await ready(page);const before=await page.evaluate(snapshot);
  await expect(page.locator('#phoneLocation1074')).toHaveText('Forest Path');await expect(page.locator('.phoneEnemy1074')).toHaveCount(2);await expect(page.locator('.phoneHero1074')).toHaveCount(4);
  await expect(page.locator('#phoneQuiet1074')).toBeHidden();await expect(page.locator('#phoneEnemies1074')).toBeVisible();await expect(page.locator('#phoneLocationSub1074')).toHaveText('Here: Lyra · Seraphine');
  expect(await page.evaluate(()=>Math.max(document.body.scrollWidth,document.documentElement.scrollWidth))).toBeLessThanOrEqual(size.width);
  const footer=await bounds(page.locator('#phoneCommands1074'),size),dock=await bounds(page.locator('#ascMobileDock3361'),size);expect(footer.y+footer.height).toBeLessThanOrEqual(dock.y+1);
  // Query and measure the current controls in the same browser task.
  const touchTargets=await page.evaluate(()=>[...document.querySelectorAll('#phoneCommands1074 button,.phoneEnemy1074,.phoneHero1074,#ascPhone1074 [data-status-info1081]')].map(e=>{const r=e.getBoundingClientRect();return {name:e.getAttribute('aria-label')||e.textContent,width:r.width,height:r.height}}));for(const box of touchTargets){expect(box.width,box.name).toBeGreaterThanOrEqual(44);expect(box.height,box.name).toBeGreaterThanOrEqual(44)}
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

test('Phone Crafting combines merchant-style filters, shows availability, and clears them without spending resources',async({browser})=>{
 const size={width:390,height:844},{context,page}=await open(browser,size);
 const state=()=>page.evaluate(()=>({gold:g.gold,actions:g.actions,inventory:structuredClone(g.inventory.Aldric)}));
 try{
  await page.evaluate(()=>{
   init('Q002',['Aldric']);lobbyClose();lobbySetMultiplayerControls('local','CRAFTFILTER','Aldric');
   g.gold=100;g.actions=3;g.inventory.Aldric=[];
   addInventoryItem('Aldric','LT031','loot',2);addInventoryItem('Aldric','LT034','loot',1);render();
  });
  await ready(page);const before=await state();
  await page.locator('[data-phone-command="more"]').click();
  await page.locator('#phoneMoreBody1074').getByRole('button',{name:'Inventory',exact:true}).click();
  await page.locator('#invTabCrafting').click();
  const filters=page.getByRole('form',{name:'Filter crafting recipes'}),rows=page.locator('#craftingList .craftRecipe');
  const count=page.locator('#craftResultCount'),search=filters.getByRole('searchbox');
  const profession=filters.getByRole('combobox',{name:'Filter recipes by profession'}),type=filters.getByRole('combobox',{name:'Filter recipes by result type'});
  const tier=filters.getByRole('combobox',{name:'Filter recipes by tier'}),sort=filters.getByRole('combobox',{name:'Sort crafting recipes'});
  const craftable=filters.getByRole('checkbox',{name:'Craftable only'});
  await bounds(filters,size);await expect(count).toHaveText(/^Showing 60 of \d+ recipes$/);
  await profession.selectOption('Blacksmithing');await type.selectOption('Weapon');await tier.selectOption('I');await sort.selectOption('goldDesc');
  const displayed=await rows.locator('.craftMeta').allTextContents();expect(displayed.length).toBeGreaterThan(1);
  expect(displayed.every(text=>text.includes('Blacksmithing')&&text.includes('· Weapon · Tier I ·'))).toBe(true);
  const gold=displayed.map(text=>Number(text.match(/(\d+) Gold/)[1]));expect(gold).toEqual([...gold].sort((a,b)=>b-a));
  await craftable.check();await expect(rows).toHaveCount(1);await expect(rows.first()).toContainText('CR001 — Iron Shortsword');
  await expect(rows.getByRole('button',{name:'Craft',exact:true})).toBeEnabled();
  await search.fill(' eq002 ');await expect(rows).toHaveCount(1);
  await search.fill('nothing matches this');await expect(count).toHaveText(/^Showing 0 of \d+ recipes$/);
  await expect(page.locator('#craftingList')).toContainText('No recipes match those filters.');
  await filters.getByRole('button',{name:'Clear Filters'}).click();
  await expect(search).toHaveValue('');await expect(profession).toHaveValue('');await expect(type).toHaveValue('');await expect(tier).toHaveValue('');
  await expect(sort).toHaveValue('recipe');await expect(craftable).not.toBeChecked();await expect(rows).toHaveCount(60);
  expect(await state()).toEqual(before);expect(page.phoneErrors1074).toEqual([]);
 }finally{await context.close()}
});

test('Room Crafting applies the Craftable filter before and after a shared craft',async({browser})=>{
 const desktop={isMobile:false,hasTouch:false,deviceScaleFactor:1};
 const owner=await open(browser,{width:1440,height:900},desktop),peer=await open(browser,{width:1440,height:900},desktop);
 const room='CRAFTFILTER'+Date.now();
 try{
  const save=await owner.page.evaluate(()=>{
   init('Q027',['Aldric','Lyra']);
   const forge=structuredClone(LOCS.find(tile=>tile.id==='L088'));
   g.tiles={'0,0':{...forge,revealed:true,enemies:[],revealResolved:true}};
   g.hero={x:0,y:0};g.lyra.x=0;g.lyra.y=0;
   g.campaign.instanceId32537='room-crafting-filters';
   if(!ascMasterworksDowntimeCapability1061.activateFresh(g))throw Error('Failed to seed the campaign');
   Object.assign(g.campaign,{downtime:true,lastQuestOutcome:{quest:'Q027',day:1,outcome:'Completed'},afterQuestExplore32920:{active:false},afterQuestExploreDismissed32920:{Q027:true}});
   g.campaign.questStatus.Q027='Completed';g.gold=100;g.inventory.Aldric=[];
   addInventoryItem('Aldric','LT031','loot',2);addInventoryItem('Aldric','LT034','loot',1);lobbyClose();render();
   const result=serializableGameState();result.adventureStarted32723=true;result.game.adventureStarted32723=true;return result;
  });
  fs.writeFileSync(path.join(server.dir,room+'.json'),JSON.stringify({room,state:save}));
  for(const [client,hero]of [[owner,'Aldric'],[peer,'Lyra']]){
   await client.page.evaluate(({room,hero})=>{lobbySetMultiplayerControls('remote',room,hero);mpFreshNewGame32529=false;mpConnect()},{room,hero});
   await client.page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1'&&g.campaign.downtime);
  }
  const page=owner.page;
  await page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}).click();
  await page.locator('#invTabDowntime').click();
  const activity=page.locator('[data-downtime-hero33622="Aldric"]');
  await activity.getByRole('button',{name:'Craft',exact:true}).click();await expect(activity).toContainText('Chosen: Craft');
  await page.locator('#firstVisitDialog1061').getByRole('button',{name:'Decline this feature',exact:true}).click();
  await page.locator('#invTabCrafting').click();
  await page.locator('#craftProfession').selectOption('Blacksmithing');await page.locator('#craftType').selectOption('Weapon');await page.locator('#craftTier').selectOption('I');
  await page.locator('#craftSearch').fill('CR001');await page.getByRole('checkbox',{name:'Craftable only'}).check();
  const list=page.locator('#craftingList'),recipe=list.locator('.craftRecipe');
  await expect(recipe).toHaveCount(1);await expect(recipe).toContainText('CR001 — Iron Shortsword');
  await recipe.getByRole('button',{name:'Craft',exact:true}).click();
  for(const client of [owner,peer])await expect.poll(()=>client.page.evaluate(()=>({gold:g.gold,swords:g.inventory.Aldric.filter(row=>row.id==='EQ002').length}))).toEqual({gold:90,swords:1});
  await expect(page.locator('#craftResultCount')).toHaveText(/^Showing 0 of \d+ recipes$/);
  await expect(list).toContainText('No recipes match those filters.');
  await page.getByRole('checkbox',{name:'Craftable only'}).uncheck();
  await expect(recipe).toContainText('Missing Iron Ore');await expect(recipe.getByRole('button',{name:'Craft',exact:true})).toBeDisabled();
 }finally{await Promise.all([owner.context.close(),peer.context.close()])}
});

async function twoClients(browser,options={}){
 const a=await open(browser,{width:390,height:844}),b=await open(browser,options.peerSize||{width:430,height:932},options.peerDevice||{}),pages=[a.page,b.page],party=options.party||['Lyra','Aldric','Seraphine','Mira'],save=await a.page.evaluate(seed,{...options,party}),code='PHONE'+Date.now()+Math.floor(Math.random()*100000);
 fs.writeFileSync(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state:save}));
 for(const [i,page]of pages.entries()){await page.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpConnect()},{code,hero:party[i]});await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');if(i===0||!options.peerDesktop)await ready(page)}
 return {pages,code,close:()=>Promise.all([a.context.close(),b.context.close()])};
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
  await owner.waitForFunction(()=>typeof window.phoneReactionRelease1074==='function');for(const page of room.pages)await expect(page.locator('#phoneTurn1074')).toContainText('Resolving');
  await owner.evaluate(()=>{void phoneReactionRelease1074()});
  await expect(owner.locator('#reactionOverlay')).toContainText('Smoke Bomb');
  await expect(peer.locator('#reactionOverlay')).toBeHidden();
  await owner.locator('#reactionOverlay').getByRole('button',{name:'Use Smoke Bomb without moving (1 Action)',exact:true}).click();
  for(const page of room.pages){await page.waitForFunction(()=>g.round===4&&g.phase==='Hero Phase');expect(await page.evaluate(()=>g.lyraDiscard.some(c=>c.name==='Smoke Bomb'))).toBe(true)}
 }finally{await room.pages[0].evaluate(()=>{void window.phoneReactionRelease1074?.()}).catch(()=>{});await room.close()}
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


test('Phone world map: delayed boot retry cannot overwrite a selected region',async({browser})=>{
 const context=await browser.newContext({viewport:{width:320,height:568},isMobile:true,hasTouch:true,deviceScaleFactor:2});
 try{
  // Defer only the genuine final world-map boot callback so the old race
  // reproduces deterministically, even on fast or heavily loaded runners.
  await context.addInitScript(()=>{
   const original=window.setTimeout.bind(window);
   window.setTimeout=(callback,delay,...args)=>{
    if(delay===2600&&typeof callback==='function'&&callback.name==='boot'&&String(callback).includes('ASCENDANCE_WORLD_MAP_VERSION')){
     window.releaseWorldMapBoot=()=>callback(...args);
     return original(()=>{},0);
    }
    return original(callback,delay,...args);
   };
  });
  const page=await context.newPage();page.on('dialog',d=>d.dismiss());
  await page.goto(server.url,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.ascPhone1074?.ready()&&window.releaseWorldMapBoot&&window.ascendance3342);
  await showFrontMenu1077(page);
  // Let the other normal boot retries finish; the last is deliberately held.
  await page.waitForTimeout(2000);
  await page.locator('#worldMapLobbyBtn3342').click();
  const map=page.locator('#worldMapOverlay3342'),pick=map.locator('.wmMobileRegions1077 [data-region="stormcoast"]');
  await pick.tap();await expect(pick).toHaveAttribute('aria-pressed','true');
  expect(await page.evaluate(()=>ascendance3342().selected)).toBe('stormcoast');
  await page.evaluate(()=>window.releaseWorldMapBoot());
  await expect(pick).toHaveAttribute('aria-pressed','true');
  expect(await page.evaluate(()=>ascendance3342().selected)).toBe('stormcoast');
  await expect(map.locator('#wmDetails3342 h3')).toHaveText(await pick.textContent());
  await expect(map.locator('.wmRegion3342[data-region="stormcoast"]')).toHaveClass(/selected/);
  await map.locator('#wmClose3342').click();
  await expect(map).toBeHidden();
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

const wagonChoice=page=>page.getByRole('dialog',{name:'Choose a Wagon to escort',exact:true});

for(const phone of [false,true])test(`Q002 solo ${phone?'phone':'desktop'}: real Caravan reveal and first entry explain when a Wagon can move`,async({browser})=>{
 const {context,page}=await open(browser,phone?{width:390,height:844}:{width:1440,height:900},phone?{}:{isMobile:false,hasTouch:false,deviceScaleFactor:1});
 const wagonName='Move Wagon · 1 Action',phoneMore=page.locator('[data-phone-command="more"]');
 const help=page.locator(phone?'#phoneWagonHelp1074':'#q002EscortHelp33627');
 const wagon=phone?page.locator('#phoneMoreBody1074').getByRole('button',{name:wagonName,exact:true}):page.locator('#q002MoveWagon');
 const state=()=>page.evaluate(()=>({round:g.round,phase:g.phase,actions:heroActionCount('Aldric'),position:heroPos('Aldric'),encounter:!!pEnc,rescued:g.campaign.q002.wagons.filter(w=>w.rescued).length}));
 const openActions=async()=>{if(phone)await phoneMore.click()};
 const closeActions=async()=>{if(phone)await page.locator('#phoneMoreClose1074').click()};
 try{
  await page.evaluate(()=>{
   // Keep Lyra ready locally so exhausting Aldric does not automatically advance the round.
   init('Q002',['Aldric','Lyra']);lobbyClose();lobbySetMultiplayerControls('local','CARAVANAUDIT','Aldric');
   g.activeHero='Aldric';g.actions=3;
   for(const [deck,id] of [[g.pool,'L047'],[g.encDeck,'EN020']]){
    const index=deck.findIndex(card=>card.id===id);if(index<0)throw Error('Missing authored card '+id);
    deck.unshift(...deck.splice(index,1));
   }
   g.forceNextEncounterSeverity320=1;
   render();
  });
  if(phone)await ready(page);
  await openActions();await expect(wagon).toBeDisabled();await expect(help).toHaveText('Reveal the Merchant Caravan to find the Wagons.');await closeActions();
  await page.locator(phone?'[data-phone-command="explore"]':'#explore').click();
  await page.locator(phone?'#ascMobileExploreChoices3368':'#placements').getByRole('button',{name:'Place N · rotate 0°',exact:true}).click();
  const revealed=await page.evaluate(()=>({actions:heroActionCount('Aldric'),sharesCaravan:g.campaign.q002.wagons.map(w=>[w.x,w.y,w.supply])}));
  expect(revealed).toEqual({actions:2,sharesCaravan:[[0,-1,3],[0,-1,3]]});
  await openActions();await expect(wagon).toBeDisabled();await expect(help).toContainText('Active Wagons: Merchant Caravan.');
  if(phone)await expect(wagon).toBeInViewport();
  await closeActions();
  if(phone){
   await page.locator('#phoneQuest1074').click();
   await expect(page.locator('#ascMobileQuestWagonHelp33610')).toContainText('Active Wagons: Merchant Caravan.');
   await expect(page.locator('#ascMobileQuestActions33610').getByRole('button',{name:wagonName,exact:true})).toBeDisabled();
   await page.locator('#ascMobileQuestClose33610').click();
   await page.locator('[data-phone-command="move"]').click();
  }
  // Keep the actual first-visit Encounter and isolate it from printed opening combat.
  await page.evaluate(()=>{g.tiles['0,-1'].enemies=[];render()});
  await page.locator('.tile[data-key="0,-1"] .tname').click();
  if(phone){await page.locator('#ascMobileEncounterMap3369').click();await page.locator('#phoneMapBack1074').click()}
  await openActions();await expect(wagon).toBeDisabled();await expect(help).toContainText('Resolve the pending Travel Encounter');await closeActions();
  const before={round:1,phase:'Hero Phase',actions:1,position:{x:0,y:-1},encounter:true,rescued:0};
  expect(await state()).toEqual(before);
  if(phone)await page.locator('#ascMobileEncounterResume3369').click();
  await page.locator(phone?'#ascMobileEncounterResolve3369':'#resolveEnc').click();
  await expect.poll(state).toEqual({...before,encounter:false});
  const firstVisit=page.locator('#firstVisitDialog1061');
  await firstVisit.getByRole('button',{name:/Decline this feature|No eligible option/}).click();
  await expect(firstVisit).toBeHidden();
  await openActions();await expect(wagon).toBeEnabled();await expect(help).toContainText('Your Hero stays here.');
  await wagon.click();
  await wagonChoice(page).getByRole('button',{name:'Cancel',exact:true}).click();
  await expect.poll(state).toEqual({...before,encounter:false});
  await openActions();await wagon.click();
  await wagonChoice(page).getByRole('button',{name:'Wagon 1',exact:true}).click();
  await expect.poll(state).toEqual({...before,actions:0,encounter:false,rescued:1});
  await openActions();await expect(wagon).toBeDisabled();await expect(help).toContainText('Moving a Wagon requires 1 general Action.');
  expect(page.phoneErrors1074).toEqual([]);
 }finally{await context.close()}
});

test('Q002 solo: moving a Wagon spends exactly one Action and zero Actions blocks another move',async({browser})=>{
 const {context,page}=await open(browser,{width:390,height:844});
 try{
  await page.evaluate(seed,{quest:'Q002',party:['Lyra','Aldric'],positions:{Lyra:1,Aldric:0},enemies:[],actorActions:1});await ready(page);
  const escortState=()=>page.evaluate(()=>({round:g.round,actions:g.lyra.actions,rescued:g.campaign.q002.wagons.filter(w=>w.rescued).length}));
  await page.locator('[data-phone-command="more"]').click();
  await page.locator('#phoneMoreBody1074').getByRole('button',{name:'Move Wagon · 1 Action',exact:true}).click();
  await wagonChoice(page).getByRole('button',{name:'Wagon 1',exact:true}).click();
  await expect.poll(escortState).toEqual({round:3,actions:0,rescued:1});
  await page.locator('[data-phone-command="more"]').click();
  await expect(page.locator('#phoneMoveWagon1074')).toBeDisabled();
  expect(await page.evaluate(()=>window.q002MoveWagon())).toBe(false);
  expect(await escortState()).toEqual({round:3,actions:0,rescued:1});
 }finally{await context.close()}
});
test('Q002 two phones: Wagon movement and Action payment synchronize and the last paid rescue completes the quest',async({browser})=>{
 const room=await twoClients(browser,{quest:'Q002',party:['Lyra','Aldric'],positions:{Lyra:1,Aldric:0},enemies:[],actorActions:2,remembrance:true});
 try{
  const [owner,peer]=room.pages;
  for(let i=1;i<=2;i++){
   await owner.locator('[data-phone-command="more"]').click();
   await owner.locator('#phoneMoreBody1074').getByRole('button',{name:'Move Wagon · 1 Action',exact:true}).click();
   if(i===1)await wagonChoice(owner).getByRole('button',{name:'Wagon 1',exact:true}).click();
   for(const page of room.pages)await expect.poll(()=>page.evaluate(()=>({actions:ascRoomTurn33618.state()?.actions?.Lyra,rescued:g.campaign.q002.wagons.filter(w=>w.rescued).length}))).toEqual({actions:2-i,rescued:i});
  }
  for(const page of room.pages){
   await expect.poll(()=>page.evaluate(()=>g.campaign.questStatus.Q002)).toBe('Completed');
   expect(await page.evaluate(()=>g.campaign.history.filter(x=>x.quest==='Q002'&&x.outcome==='Completed').length)).toBe(1);
   expect(await page.evaluate(()=>Object.values(g.campaign.questRewardReceipts33622||{}).filter(r=>r.quest==='Q002').length)).toBe(1);
   expect(await page.evaluate(()=>Object.values(g.campaign.questRewardReceipts33622).find(r=>r.quest==='Q002').heroInstances1061)).toEqual({Lyra:1,Aldric:1});
  }
  const saved=JSON.parse(fs.readFileSync(path.join(server.dir,room.code+'.json'),'utf8')).state.game;
  expect(Object.values(saved.campaign.questRewardReceipts33622).find(r=>r.quest==='Q002').heroInstances1061).toEqual({Lyra:1,Aldric:1});
 }finally{await room.close()}
});

for(const hosted of [false,true])test(`LT114 native paid Q002 escort opens the named Merchant Ledger turn-in in ${hosted?'a hosted room':'solo'}`,async({browser},info)=>{
 const options={quest:'Q002',party:['Lyra','Aldric'],positions:{Lyra:1,Aldric:0},enemies:[],actorActions:3,remembrance:true,merchantLedger:true};
 const session=hosted?await twoClients(browser,options):await open(browser,{width:390,height:844});
 const [page,peer]=hosted?session.pages:[session.page];
 const inspect=(game=g)=>({reputation:game.reputation,held:game.inventory.Lyra.filter(row=>row.id==='LT114').reduce((n,row)=>n+row.qty,0),
  stock:game.lootDeck.filter(id=>id==='LT114').length,discard:game.lootDiscard.filter(id=>id==='LT114').length,gold:game.gold,actions:game.lyra.actions});
 const openBoard=async()=>{
  await page.locator('#ascMobileDock3361 [data-pane="menu"]').click();
  await page.locator('#ascMobileMenuOverlay33610 [data-go="quests"]').click();
  const board=page.locator('#questBoardOverlay32543');
  await expect(board).toBeVisible();
  return board;
 };
 try{
  if(!hosted){await page.evaluate(seed,options);await ready(page)}
  expect(await page.evaluate(inspect)).toMatchObject({held:1,stock:0,discard:0});
  const firstBoard=await openBoard();
  await expect(firstBoard.getByRole('button',{name:'Turn in Merchant Ledger · +1 Reputation',exact:true})).toHaveCount(0);
  await firstBoard.getByRole('button',{name:'Close',exact:true}).click();
  for(const wagonId of [1,2]){
   await page.locator('[data-phone-command="more"]').click();
   await page.locator('#phoneMoreBody1074').getByRole('button',{name:'Move Wagon · 1 Action',exact:true}).click();
   if(wagonId===1)await wagonChoice(page).getByRole('button',{name:'Wagon 1',exact:true}).click();
   await page.waitForFunction(wagon=>g.campaign.q002.wagons.filter(row=>row.rescued).length===wagon,wagonId);
  }
  await page.waitForFunction(()=>g.campaign.questStatus.Q002==='Completed');
  const victory=await page.evaluate(()=>({wagons:g.campaign.q002.wagons.map(row=>({id:row.id,rescued:row.rescued,supply:row.supply})),
   receipt:Object.values(g.campaign.questRewardReceipts33622||{}).find(row=>row.quest==='Q002')}));
  expect(victory.wagons).toEqual([{id:1,rescued:true,supply:3},{id:2,rescued:true,supply:3}]);
  expect(victory.receipt.quest).toBe('Q002');
  await page.locator('[data-phone-command="move"]').click();
  await page.locator('.tile[data-key="0,0"] .tname').click();
  await page.waitForFunction(()=>g.lyra.x===0&&g.lyra.y===0);
  await page.locator('#phoneMapBack1074').click();
  await page.locator('#phoneQuest1074').click();
  await page.locator('#ascMobileQuestTransition33610').getByRole('button',{name:'Proceed to Downtime →',exact:true}).click();
  await page.waitForFunction(()=>g.campaign.downtime===true);
  if(await page.locator('#ascMobileQuestOverlay33610').isVisible())await page.locator('#ascMobileQuestClose33610').click();
  const before=await page.evaluate(inspect),board=await openBoard();
  const button=board.getByRole('button',{name:'Turn in Merchant Ledger · +1 Reputation',exact:true});
  await expect(button).toBeEnabled();
  await button.click();
  await expect(board.getByRole('status',{name:'Merchant Ledger'})).toContainText(`General Reputation is now ${before.reputation+1}`);
  await expect(button).toBeDisabled();
  const expected={...before,reputation:before.reputation+1,held:0,discard:1};
  await expect.poll(()=>page.evaluate(inspect)).toEqual(expected);
  const stored=hosted?JSON.parse(fs.readFileSync(path.join(server.dir,session.code+'.json'),'utf8')).state:
   (await page.evaluate(()=>buildSaveFile('Merchant Ledger Turn-in'))).state;
  expect(await page.evaluate(inspect,stored.game)).toEqual(expected);
  if(peer)await expect.poll(()=>peer.evaluate(inspect)).toEqual(expected);
  expect(page.phoneErrors1074).toEqual([]);
  await info.attach('lt114-merchant-ledger-native',{contentType:'application/json',body:JSON.stringify({hosted,victory,before,after:expected})});
 }finally{if(hosted)await session.close();else await session.context.close()}
});

test('Solo phone shows a compact blue Hidden badge inside Garruk’s tappable Party tile',async({browser})=>{
 const {context,page}=await open(browser,{width:390,height:844});
 try{
  await page.evaluate(seed,{party:['Garruk'],enemies:[]});await ready(page);
  await page.evaluate(()=>{addHeroCondition('Garruk','Hidden');render()});
  const tile=page.locator('[data-phone-hero-owner1081="Garruk"]'),chip=tile.getByRole('button',{name:'Read status: Hidden'});
  await expect(chip).toBeVisible();
  const badge=await chip.evaluate(button=>{
   const tile=button.closest('[data-phone-hero-owner1081]'),frame=tile.getBoundingClientRect(),target=button.getBoundingClientRect();
   const style=getComputedStyle(button,'::before');
   return {inside:target.bottom<frame.bottom,border:getComputedStyle(tile).borderTopWidth,
    touchHeight:target.height,pillHeight:parseFloat(style.height),color:style.backgroundColor,nested:!!button.parentElement.closest('button')};
  });
  expect(badge).toMatchObject({inside:true,border:'1px',color:'rgb(27, 36, 53)',nested:false});
  expect(badge.touchHeight).toBeGreaterThanOrEqual(44);expect(badge.pillHeight).toBeLessThanOrEqual(26);
  const before=await page.evaluate(snapshot),rules=page.getByRole('dialog',{name:'Hidden',exact:true});
  await chip.tap();await expect(rules).toContainText('Garruk');
  await rules.getByRole('button',{name:'Close',exact:true}).tap();await expect(chip).toBeFocused();
  expect(await page.evaluate(snapshot)).toEqual(before);
 }finally{await context.close()}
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
test('Solo desktop status details open from the keyboard without acting',async({browser})=>{
 const {context,page}=await open(browser,{width:1440,height:900},{isMobile:false,hasTouch:false,deviceScaleFactor:1});
 try{
  await page.evaluate(seed,{party:['Lyra','Aldric'],enemies:[]});
  await page.evaluate(()=>{g.lyra.conditions=[{name:'Guarded'}];render()});
  const before=await page.evaluate(snapshot);
  const chip=page.locator('#combatHud32920 [data-status-hero1081="Lyra"]').getByRole('button',{name:'Read status: Guarded',exact:true});
  const details=page.getByRole('dialog',{name:'Guarded',exact:true});
  await expect(page.locator('#heroSummaryStatuses')).toContainText('Guarded');
  await chip.focus();await chip.press('Enter');
  await expect(details).toContainText('Armor');
  await details.getByRole('button',{name:'Close',exact:true}).press('Escape');
  await expect(details).toBeHidden();await expect(chip).toBeFocused();
  expect(await page.evaluate(snapshot)).toEqual(before);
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
test('Q002 solo: paid completion appears in the Hall after the earning Hero is permanently lost',async({browser})=>{
 const {context,page}=await open(browser,{width:1280,height:850},{isMobile:false,hasTouch:false,deviceScaleFactor:1});
 try{
  await page.evaluate(seed,{quest:'Q002',party:['Lyra','Aldric'],positions:{Lyra:1,Aldric:0},enemies:[],actorActions:2,remembrance:true});
  await page.waitForFunction(()=>window.ascQuestTransition33626?.ready());
  const before=await page.evaluate(()=>g.xp.Lyra);
  const escort=page.getByRole('button',{name:'Move Wagon · 1 Action',exact:true});
  await escort.click();
  await wagonChoice(page).getByRole('button',{name:'Wagon 1',exact:true}).click();
  await escort.click();
  await page.waitForFunction(()=>g.campaign.questStatus.Q002==='Completed');
  expect(await page.evaluate(()=>g.xp.Lyra)).toBe(before+125);
  expect(await page.evaluate(()=>Object.values(g.campaign.questRewardReceipts33622).find(r=>r.quest==='Q002'))).toMatchObject({
   source:'solo-quest-reward',heroInstances1061:{Lyra:1,Aldric:1},
  });
  await page.evaluate(()=>{
   g.lyra.hp=0;
   handleHeroZero('Lyra');
   if(g.campaign.heroFates.Lyra.status!=='Lost')throw Error('Lyra must be alone when reduced to 0 Health.');
   render();
  });
  await page.getByRole('button',{name:'Proceed to Downtime →',exact:true}).click();
  await page.locator('#campaign-remembrance1061').click();
  const hall=page.getByRole('dialog',{name:'Hall of Remembrance'});
  await expect(hall.getByRole('heading',{name:/Lyra/})).toBeVisible();
  await expect(hall.locator('dt').filter({hasText:/^Completed Quests$/}).locator('xpath=following-sibling::dd[1]')).toHaveText('Q002');
 }finally{await context.close()}
});


const androidPwaUA='Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
test('Android PWA: manifest icons are real PNGs, install prompt is user initiated, cancellation preserves menu, installed event removes control',async({browser})=>{
 const size={width:412,height:915},{context,page}=await open(browser,size,{userAgent:androidPwaUA});
 try{
  await showFrontMenu1077(page);
  const button=page.locator('#androidInstallAscendance');
  await expect(button).toBeVisible();
  const manifest=await page.evaluate(async()=>{
   const link=document.querySelector('link[rel=manifest]'),response=await fetch(link.href);
   if(!response.ok)throw Error('Manifest unavailable');
   const m=await response.json(),icons=await Promise.all(m.icons.map(async icon=>{
    const url=new URL(icon.src,link.href).href,r=await fetch(url);
    if(!r.ok)throw Error('Missing icon: '+url);
    const bitmap=await createImageBitmap(await r.blob());
    const result={width:bitmap.width,height:bitmap.height,type:r.headers.get('content-type')};
    bitmap.close();return result;
   }));
   return {display:m.display,name:m.name,icons};
  });
  expect(manifest.name).toBe('Ascendance');expect(manifest.display).toBe('standalone');
  expect(manifest.icons).toEqual([{width:192,height:192,type:'image/png'},{width:512,height:512,type:'image/png'}]);
  await page.evaluate(()=>{window.androidPromptCalls=0;const e=new Event('beforeinstallprompt',{cancelable:true});e.prompt=async()=>{window.androidPromptCalls++};e.userChoice=Promise.resolve({outcome:'dismissed'});window.androidEventCancelled=!window.dispatchEvent(e)});
  expect(await page.evaluate(()=>({calls:window.androidPromptCalls,cancelled:window.androidEventCancelled}))).toEqual({calls:0,cancelled:true});
  await button.click();await expect(button).toContainText('Installation cancelled');
  expect(await page.evaluate(()=>window.androidPromptCalls)).toBe(1);
  await button.click();await expect(button).toContainText('Add to Home screen');
  await noHorizontalOverflow1077(page.locator('#frontMain32714>.lobbyMenu'));
  await page.evaluate(()=>window.dispatchEvent(new Event('appinstalled')));
  await expect(button).toHaveCount(0);await expect(page.locator('#frontMain32714>.lobbyMenu').getByRole('button',{name:/Join Game/})).toBeVisible();
 }finally{await context.close()}
});
test('iPhone Safari user agent: Android installation control is absent from the existing menu',async({browser})=>{
 const {context,page}=await open(browser,{width:390,height:844},{userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'});
 try{await showFrontMenu1077(page);await expect(page.locator('#androidInstallAscendance')).toHaveCount(0);await expect(page.locator('#frontMain32714>.lobbyMenu').getByRole('button',{name:/Join Game/})).toBeVisible()}finally{await context.close()}
});
for(const [name,size] of [['Pixel',{width:412,height:915}],['Samsung',{width:360,height:800}]])test('Android '+name+': same touch battle layout, paid Move and Attack, no lobby installation control during play',async({browser})=>{
 const {context,page}=await open(browser,size,{userAgent:androidPwaUA.replace('Pixel 7',name==='Samsung'?'SM-S921U':'Pixel 7')});
 try{
  await page.evaluate(seed,{party:['Lyra','Aldric'],enemies:[{id:'E001',key:'1,0'}]});await ready(page);
  await expect(page.locator('#androidInstallAscendance')).toBeHidden();
  await bounds(page.locator('#phoneCommands1074'),size);
  await page.locator('[data-phone-command="move"]').tap();await page.locator('.tile[data-key="1,0"] .tname').tap();await expect.poll(()=>page.evaluate(()=>({x:g.lyra.x,actions:g.lyra.actions}))).toEqual({x:1,actions:2});
  await page.locator('#phoneMapBack1074').tap();await expect(page.locator('#phoneLocation1074')).toHaveText('Fallen Watchtower');
  await page.locator('[data-phone-command="attack"]').tap();await expect.poll(()=>page.evaluate(()=>({hp:g.tiles['1,0'].enemies[0].hp,actions:g.lyra.actions}))).toEqual({hp:1,actions:1});
 }finally{await context.close()}
});
