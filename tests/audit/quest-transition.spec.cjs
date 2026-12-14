const {test,expect}=require('@playwright/test');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),net=require('node:net');
const {spawn}=require('node:child_process'),{once}=require('node:events');
let server;
async function isolatedServer(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-quest-transition-'));
 const port=await new Promise((resolve,reject)=>{const listener=net.createServer();listener.on('error',reject);listener.listen(0,'127.0.0.1',()=>{const p=listener.address().port;listener.close(()=>resolve(p))})});
 const child=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'../..'),env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});let logs='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',chunk=>logs=(logs+chunk).slice(-18000));
 const url=`http://127.0.0.1:${port}/`;child.on('exit',code=>{if(code)console.error('Isolated Quest server failed:',logs)});
 async function close(){if(child.exitCode===null){const ended=once(child,'exit');child.kill('SIGTERM');await ended}fs.rmSync(dir,{recursive:true,force:true})}
 try{await expect.poll(async()=>{if(child.exitCode!==null)throw Error(logs);try{return(await fetch(url+'health')).ok}catch(_){return false}},{timeout:15000}).toBe(true);return {url,dir,close}}
 catch(error){await close();throw error}
}
function recordQuestPackets(){
 window.questPackets=[];const before=mpHandleMessage;mpHandleMessage=function(message){questPackets.push(message);return before.apply(this,arguments)};
}
async function open(page){
 page.on('dialog',dialog=>dialog.dismiss());await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready()&&window.ascPhaseSync33625?.ready()&&window.ascEnemyRuntime1074?.ready());
 await page.evaluate(recordQuestPackets);
}
function setup(){
 g.round=10;g.phase='Hero Phase';g.gold=37;g.reputation=4;
 g.campaign.currentQuest='Q001';g.campaign.activeEvent='WE001';g.campaign.day=2;g.campaign.questStatus.Q001='Completed';g.campaign.questStatus.Q002='Available';g.campaign.downtime=true;
 g.campaign.lastQuestOutcome={quest:'Q001',outcome:'Completed',event:'WE001',day:1};
 g.campaign.usesAscendanceTokens=true;g.campaign.ascendanceTokens=4;
 g.campaign.history=[{quest:'Q001',outcome:'Completed',event:'WE001',day:1}];
 g.campaign.afterQuestExploreDismissed32920={Q001:true};g.campaign.afterQuestExplore32920={active:false,quest:'Q001'};
 g.campaign.heroFates.Rowan={status:'Lost',quest:'Q001',day:1};runtimeHeroState('Rowan').hp=0;g.xp.Rowan=3000;g.levels.Rowan=heroLevel('Rowan');
 g.inventory.Rowan=[{key:'loot:LT001',kind:'loot',id:'LT001',qty:4}];g.equipped.Rowan={...startingEquipmentFor('Rowan'),Accessory:['EQ097']};
 if(g.partyHeroes.includes('Lyra')){g.lyra.hp=2;g.xp.Lyra=900;g.levels.Lyra=heroLevel('Lyra');g.inventory.Lyra=[{key:'loot:LT001',kind:'loot',id:'LT001',qty:3},{key:'loot:LT149',kind:'loot',id:'LT149',qty:1}]}
 g.tiles['0,0'].enemies=[];
 g.tiles['1,0']={...structuredClone(g.tiles['0,0']),id:'L006',name:'Previous Quest board',searchCount:1,enemies:[{type:'audit-old-enemy',name:'Previous Quest Enemy',hp:6,max:6,attack:0,armor:0,move:0,range:0,conditions:[]}]};
 g.pool=[];render();
}
function prepareHeartshaftPortals({online=false}={}){
 init('Q035',online?['Aldric','Lyra']:['Aldric']);
 if(!online)lobbySetMultiplayerControls('local','HEARTSHAFT-PORTALS','Aldric');
 lobbyClose();
 const shaft=g.tiles['0,0'],gallery=g.pool.find(tile=>tile.id==='L119');
 if(shaft.id!=='L116'||!gallery)throw Error('Expected the authored Q035 Heartshaft and Heartstone Gallery.');
 g.campaign.instanceId32537='q035-portal-native';
 g.campaign.professionMastery3280={Enchanting:7};g.gold=100;g.round=3;
 g.activeHero=g.turnHero='Aldric';g.actions=3;g.phase='Hero Phase';
 Object.assign(shaft,{enemies:[],revealed:true,visited:true,revealResolved:true});
 g.encDeck=[];
 for(const id of ['LT063','LT063','LT062','LT069','LT069']){
  const stock=g.lootDeck.indexOf(id);
  if(stock<0)throw Error('Expected a physical recipe card, '+id);
  g.lootDeck.splice(stock,1);addInventoryItem('Aldric',id,'loot',1);
 }
 let via,site;
 for(const route of g.pool.filter(tile=>['L117','L118','L120','L121'].includes(tile.id))){
  for(const placement of legal(route,heroPos('Aldric'))){
   const routeKey=key(placement.x,placement.y);
   g.tiles[routeKey]={...route,edges:placement.edges,visited:true,revealed:true,revealResolved:true,enemies:[]};
   site=legal(gallery,placement).find(candidate=>Math.abs(candidate.x)+Math.abs(candidate.y)>1);
   if(site){via=routeKey;break}
   delete g.tiles[routeKey];
  }
  if(via)break;
 }
 if(!via||!site)throw Error('The gallery needs an authored open route through the Heartshaft.');
 g.pool=[gallery];
 if(online){
  g.tiles[key(site.x,site.y)]={...gallery,edges:site.edges,revealed:true,visited:true,revealResolved:true,enemies:[]};
  g.pool=[];g.adventureStarted32723=true;
  g.roomAuthority3300={version:'3.36.21',round:3,phase:'Hero Phase',turnHero:'Aldric',started:{Aldric:true,Lyra:false},
   actions:{Aldric:3,Lyra:0},startSeqByHero:{Aldric:1,Lyra:0},passed:{Aldric:false,Lyra:false},activationSeq:1,seq:4};
 }
 render();
 return via;
}
function heartshaftPortalView(game=g){
 const [gallery]=Object.entries(game.tiles).filter(([,tile])=>tile.id==='L119');
 const item='CRAFT:CR171:Portal Stabilizer';
 return {position:game.hero,atGallery:!!gallery&&`${game.hero.x},${game.hero.y}`===gallery[0],active:!!game.tiles['0,0'].gatewayStabilized1063,
  held:game.partyQuestItems.filter(value=>value===item).length,work:game.portalStabilizerWork1061?.byHero?.Aldric?.spent??0,
  actions:game.actions,gold:game.gold,round:game.round,phase:game.phase};
}
async function heartshaftWork(page){
 const button=page.getByRole('button',{name:/^Work on Portal Stabilizer/});
 await expect(button).toBeEnabled();
 await button.click({timeout:5000});
}
async function keepHeartshaftPursuit(page){
 const pursuit=await page.evaluate(()=>ascPartyResourceExtras1058.pending(g));
 if(pursuit?.source==='Q035_PURSUIT'){
  await page.getByRole('button',{name:`Keep Q035 PURSUIT roll: ${pursuit.result}`,exact:true}).click({timeout:5000});
  await page.waitForFunction(()=>!ascPartyResourceExtras1058.pending(g));
 }
}

test('Q035 Portal Stabilizer is crafted for six live Actions and travels to the newly revealed Gallery in solo',async({page})=>{
 await open(page);const via=await page.evaluate(prepareHeartshaftPortals);
 await page.evaluate(()=>{Math.random=()=>0.45});
 await declineDeepheartVisit(page);
 await page.locator(`#board .tile[data-key="${via}"] .tname`).click({timeout:5000});
 await page.waitForFunction(via=>key(g.hero.x,g.hero.y)===via,via);
 await keepHeartshaftPursuit(page);
 await page.locator('#explore').click({timeout:5000});
 await page.waitForFunction(()=>pLoc?.id==='L119');await page.locator('#placements button').first().click({timeout:5000});
 await page.waitForFunction(()=>!pLoc&&Object.values(g.tiles).some(tile=>tile.id==='L119'));
 await keepHeartshaftPursuit(page);
 await declineDeepheartVisit(page);
 await page.locator('#board .tile[data-key="0,0"] .tname').click({timeout:5000});
 await page.waitForFunction(()=>g.hero.x===0&&g.hero.y===0);
 await keepHeartshaftPursuit(page);
 if(await page.evaluate(()=>g.phase==='Hero Phase'&&g.actions===0)&&await page.locator('#pass32521').isEnabled()){
  await page.locator('#pass32521').click({timeout:5000});
 }
 await page.waitForFunction(()=>g.phase==='Hero Phase'&&g.actions>0);
 for(let round=0;round<3;round++){
  await declineDeepheartVisit(page);
  const before=await page.evaluate(heartshaftPortalView);
  await heartshaftWork(page);
  await expect.poll(()=>page.evaluate(heartshaftPortalView)).toMatchObject({work:(before.work+before.actions)>=6?0:before.work+before.actions});
  const after=await page.evaluate(heartshaftPortalView);
  if(after.held){expect(after.gold).toBe(10);break}
  expect(after.gold).toBe(100);
  const pass=page.locator('#pass32521');if(await pass.isEnabled())await pass.click({timeout:5000});
  await page.waitForFunction(round=>g.round>round&&g.phase==='Hero Phase',before.round,{timeout:15000});
 }
 await expect.poll(()=>page.evaluate(heartshaftPortalView)).toMatchObject({held:1,gold:10,work:0});
 await page.waitForFunction(()=>g.phase==='Hero Phase'&&g.actions>0);
 const before=await page.evaluate(heartshaftPortalView);
 await page.getByRole('button',{name:/Use Portal Stabilizer.*Heartstone Gallery/}).click({timeout:5000});
 await expect.poll(()=>page.evaluate(heartshaftPortalView)).toMatchObject({atGallery:true,active:true,held:0,actions:before.actions});
 await keepHeartshaftPursuit(page);
 await expect(async()=>{
  await declineDeepheartVisit(page);
  await page.getByRole('button',{name:'Activate Ancient Portal · 1 Action'}).click({timeout:1200});
 }).toPass({timeout:10000});
 await expect.poll(()=>page.evaluate(heartshaftPortalView)).toMatchObject({actions:before.actions-1});
 await page.getByRole('button',{name:'Teleport to Heartshaft · 1 Action'}).click({timeout:5000});
 await expect.poll(()=>page.evaluate(heartshaftPortalView)).toMatchObject({atGallery:false,active:true,held:0,actions:before.actions-2});
});

test('Q035 Portal Stabilizer room saves work, consumes one copy, and keeps the destination on reconnect',async({browser})=>{
 const connected=await room(browser,2,{hostHero:'Aldric',fromDisk:true,orderedJoin:true,restoreRound:3,
  prepare:prepareHeartshaftPortals,prepareArgs:{online:true}});
 const [host,peer]=connected.pages;
 try{
  await claimDeepheartTurn(host,'Aldric');await heartshaftWork(host);
  await expect.poll(()=>peer.evaluate(heartshaftPortalView)).toMatchObject({work:3,held:0,gold:100});
  await finishDeepheartRound(connected);
  await heartshaftWork(host);
  await expect.poll(()=>peer.evaluate(heartshaftPortalView)).toMatchObject({work:0,held:1,gold:10});
  await finishDeepheartRound(connected);
  const before=await peer.evaluate(heartshaftPortalView);
  await host.getByRole('button',{name:/Use Portal Stabilizer.*Heartstone Gallery/}).click({timeout:5000});
  await expect.poll(()=>peer.evaluate(heartshaftPortalView)).toMatchObject({atGallery:true,active:true,held:0,actions:before.actions});
  const fresh=await connected.contexts[0].newPage();await open(fresh);
  await host.close();
  await fresh.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Aldric');mpFreshNewGame32529=false;mpConnect()},connected.code);
  await fresh.waitForFunction(()=>mpJoinReady&&document.body.dataset.ascAdventureActive==='1');
  await expect.poll(()=>fresh.evaluate(heartshaftPortalView)).toMatchObject({atGallery:true,active:true,held:0,gold:10});
 }finally{await connected.close()}
});
async function room(browser,count=2,{hostHero='Rowan',peerHero='Lyra',extraHeroes=[],prepare=setup,prepareArgs,fromDisk=false,orderedJoin=false,restoreRound=10}={}){
 const contexts=[],pages=[],code=`QUEST${Date.now()}${Math.floor(Math.random()*10000)}`;
 for(let i=0;i<count;i++){const context=await browser.newContext();contexts.push(context);const page=await context.newPage();pages.push(page);await open(page)}
 if(fromDisk){
  const heroes=[hostHero,peerHero,...extraHeroes];
  const state=await pages[0].evaluate(({source,heroes,args})=>{
   init('Q001',heroes);(0,eval)('('+source+')')(args);
   const state=serializableGameState();state.adventureStarted32723=true;state.game.adventureStarted32723=true;return state;
  },{source:prepare.toString(),heroes,args:prepareArgs});
  fs.writeFileSync(path.join(server.dir,code+'.json'),JSON.stringify({state}));
  const waitForRestore=page=>page.waitForFunction(round=>mpJoinReady&&document.body.dataset.ascAdventureActive==='1'&&ascRoomTurn33618.state()?.round===round,restoreRound);
  for(const [i,page] of pages.entries()){
   await page.evaluate(({code,hero})=>{
    lobbySetMultiplayerControls('remote',code,hero);mpFreshNewGame32529=false;mpConnect();
   },{code,hero:heroes[i]});
   if(orderedJoin)await waitForRestore(page);
  }
  if(!orderedJoin)for(const page of pages)await waitForRestore(page);
  return {pages,contexts,code,heroes:heroes.slice(0,count),close:()=>Promise.allSettled(contexts.map(context=>context.close()))};
 }
 await pages[0].evaluate(({code,prepare,hostHero,args})=>{
  const prior=init;window.questOriginalInit33626=prior;init=function(){const out=prior.apply(this,arguments);(0,eval)('('+prepare+')')(args);return out};
  init('Q001',[hostHero]);lobbySetMultiplayerControls('remote',code,hostHero);mpFreshNewGame32529=true;mpConnect();
 },{code,prepare:prepare.toString(),hostHero,args:prepareArgs});
 await pages[0].waitForFunction(hostHero=>mpJoinReady&&mpSocket?.readyState===WebSocket.OPEN&&ascendancePartyLobby32759().players.some(player=>player.hero===hostHero),hostHero);
 if(count===2){await pages[1].evaluate(({code,peerHero})=>{lobbySetMultiplayerControls('remote',code,peerHero);mpConnect()},{code,peerHero});await pages[1].waitForFunction(peerHero=>mpJoinReady&&ascendancePartyLobby32759().players.some(player=>player.hero===peerHero),peerHero)}
 for(const page of pages)await page.evaluate(()=>mpSend('LOBBY_READY',{ready:true}));
 await expect.poll(()=>pages[0].evaluate(()=>ascendancePartyLobby32759().players.filter(player=>player.ready).length)).toBe(count);
 await pages[0].evaluate(()=>partyStart32716());
 for(const page of pages)await page.waitForFunction(()=>document.body.dataset.ascAdventureActive==='1'&&ascRoomTurn33618.state()?.round===10,null,{timeout:10000}).catch(async error=>{throw new Error('Native Quest fixture did not start: '+JSON.stringify(await page.evaluate(()=>({active:document.body.dataset.ascAdventureActive,turn:ascRoomTurn33618.state(),types:questPackets.slice(-12).map(p=>p.type)})))+' '+error.message)});
 // The fixture hook is for the original server seed only, not the next-Quest builder.
 await pages[0].evaluate(()=>{init=window.questOriginalInit33626;delete window.questOriginalInit33626});
 return {pages,contexts,code,close:()=>Promise.allSettled(contexts.map(context=>context.close()))};
}
async function savedRoom(browser,prepare){
 const context=await browser.newContext(),host=await context.newPage(),code=`TERMINAL${Date.now()}`;
 try{
  await open(host);
  const state=await host.evaluate(source=>{
   init('Q001',['Rowan']);(0,eval)('('+source+')')();g.adventureStarted32723=true;
   const state=serializableGameState();state.adventureStarted32723=true;return state;
  },prepare.toString());
  fs.writeFileSync(path.join(server.dir,code+'.json'),JSON.stringify({state}));
  await host.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Rowan');mpFreshNewGame32529=false;mpConnect()},code);
  await host.waitForFunction(()=>mpJoinReady&&document.body.dataset.ascAdventureActive==='1'&&ascRoomTurn33618.state()?.round===10);
  return {host,initial:state.game,close:()=>context.close()};
 }catch(error){await context.close();throw error}
}
async function canonical(page){
 const at=await page.evaluate(()=>{const at=questPackets.length;mpSend('REQUEST_STATE',{});return at});
 await page.waitForFunction(at=>questPackets.slice(at).some(message=>message.type==='ROOM_STATE'),at,{timeout:10000}).catch(async error=>{throw new Error('Canonical Quest reply missing: '+JSON.stringify(await page.evaluate(()=>({connected:mpSocket?.readyState,types:questPackets.slice(-15).map(p=>p.type)})))+' '+error.message)});
 return page.evaluate(at=>questPackets.slice(at).find(message=>message.type==='ROOM_STATE').data.game,at);
}
async function settleFixtureWrites(connected){
 // This setup-effect oracle starts from a completely seeded fixture. Stop new
 // legacy snapshots, then drain each socket's already-queued seed writes using
 // its ordered canonical reply. The host reads last, after the peer is drained.
 // Typed Quest transactions remain real; stale-revision refusal has its own
 // deterministic test below rather than racing bootstrap timers here.
 for(const page of connected.pages)await page.evaluate(()=>{const send=mpSend;mpSend=function(type,data){if(type==='STATE'||type==='GAME_PATCH_3322')return false;return send.apply(this,arguments)}});
 for(const page of connected.pages.slice(1))await canonical(page);
 return canonical(connected.pages[0]);
}
test.beforeAll(async()=>{server=await isolatedServer()});test.afterAll(async()=>{await server?.close()});

function prepareRoyalTomb(){
 const c=g.campaign;
 Object.assign(c,{instanceId32537:'royal-tomb-native',masterworksDowntime1061:true,masterworksDowntimeAuthority1061:'royal-tomb-native',
  currentQuest:'Q019',activeEvent:'WE007',day:2,downtime:true,questStatus:{Q019:'Completed',Q020:'Available',Q021:'Available'},
  lastQuestOutcome:{event:'WE007',quest:'Q019',day:1,outcome:'Completed'},afterQuestExplore32920:{active:false,quest:'Q019'},
  afterQuestExploreDismissed32920:{Q019:true}});
 c.history=[{...c.lastQuestOutcome}];g.round=10;g.phase='Hero Phase';g.tiles['0,0'].enemies=[];
}

test('Quest transition: Q020 opens the authored Royal Tomb in solo and a shared room',async({browser})=>{
 test.setTimeout(90000);
 const soloContext=await browser.newContext();
 const connected=await room(browser,2,{fromDisk:true,prepare:prepareRoyalTomb});
 try{
  const solo=await soloContext.newPage();await open(solo);
  await solo.evaluate(source=>{init('Q001',['Rowan','Lyra']);(0,eval)('('+source+')')();lobbyClose();render()},prepareRoyalTomb.toString());
  const expected={quest:'Q020',round:1,phase:'Hero Phase',location:'L083',locks:3,
   enemies:[{id:'E044',hp:18,armor:3,conditions:[]}]};
  const snapshot=page=>page.evaluate(()=>({quest:g.campaign.currentQuest,round:g.round,phase:g.phase,location:g.tiles['0,0']?.id,
   locks:g.campaign.genericQuest?.counters?.locks,enemies:g.tiles['0,0']?.enemies.map(enemy=>({id:enemy.enemyId,hp:enemy.hp,armor:enemy.armor,conditions:enemy.conditions}))}));
  for(const page of [solo,connected.pages[0]]){
   await page.locator('#questTransition').getByRole('button',{name:/^Begin Q020/}).click();
   await page.locator('#questNarrativeBegin3341').click();
   await expect.poll(()=>snapshot(page)).toEqual(expected);
  }
  await expect.poll(()=>snapshot(connected.pages[1])).toEqual(expected);
  const game=await canonical(connected.pages[0]);
  expect(game.tiles['0,0'].enemies[0].roomEnemyId3301).toBeTruthy();
  expect(game.campaign.genericQuest.counters.locks).toBe(3);
 }finally{await soloContext.close();await connected.close()}
});

function prepareVeiledSanctum(){
 const c=g.campaign,solo=g.partyHeroes.length===1;
 const city={event:'WE008',quest:'Q022',day:1,outcome:'Completed'};
 const descent={event:'WE008',quest:'Q023',day:2,outcome:'Completed'};
 Object.assign(c,{instanceId32537:'veiled-sanctum-native',masterworksDowntime1061:true,masterworksDowntimeAuthority1061:'veiled-sanctum-native',
  currentQuest:'Q023',activeEvent:'WE008',day:3,downtime:true,questStatus:{Q022:'Completed',Q023:'Completed',Q024:'Available'},
  lastQuestOutcome:descent,history:[city,descent],afterQuestExplore32920:{active:false,quest:'Q023'},
  afterQuestExploreDismissed32920:{Q022:true,Q023:true},c2VeiledSanctumUnlocked:true,
  c2SavedDistricts:solo?{'Grand Market':true,"Scholar's Row":true}:{'Grand Market':true,'Temple Square':true,'Watch Barracks':true}});
 g.partyQuestItems=solo?[]:['LT164'];
 g.lootDeck=['LT001','LT002','LT002','LT003'];
 if(!solo){c.c2RoyalSealRecovered=true;c.c2EventReward_WE007=true}
 for(const [index,hero] of g.partyHeroes.entries()){
  const inventory=[{key:'loot:LT001',kind:'loot',id:'LT001',qty:1}];
  if(solo||index===1)inventory.push({key:'loot:LT002',kind:'loot',id:'LT002',qty:1});
  g.inventory[hero]=inventory;
 }
 g.round=10;g.phase='Hero Phase';g.tiles['0,0'].enemies=[];
}

function inspectVeiledSanctum(game=g){
 const c=game.campaign,tile=game.tiles['0,0'],setup=c.genericQuest,enemies=tile?.enemies||[];
 const rules=ascStatusRules33627;
 return {quest:c.currentQuest,round:game.round,phase:game.phase,location:tile?.id,wards:setup?.counters?.wards,wardHp:setup?.counters?.wardHp,
  wardHealth:setup?.counters?.wardHealth,haleStrain:setup?.counters?.haleStrain,surge:setup?.flags?.sovereignSurge,
  enemies:enemies.map(enemy=>({id:enemy.enemyId,hp:enemy.hp,max:enemy.max})).sort((a,b)=>a.id.localeCompare(b.id)),
  lootDeck:game.lootDeck,heroes:game.partyHeroes.map(hero=>{
   const count=id=>(game.inventory[hero]||[]).filter(item=>item.id===id).reduce((sum,item)=>sum+item.qty,0);
   return {hero,guarded:rules.has(rules.body(game,hero),'Guarded'),healingPotions:count('LT002'),minorPotions:count('LT001')};
  })};
}

async function beginVeiledSanctum(page){
 await page.locator('#questTransition').getByRole('button',{name:/^Begin Q024/}).click();
 await page.locator('#questNarrativeBegin3341').click();
}

const VEILED_SANCTUM_OPENING={quest:'Q024',round:1,phase:'Hero Phase',location:'L087',wards:2,haleStrain:1,surge:false,
 enemies:[{id:'E045',hp:14,max:14},{id:'E049',hp:26,max:26}]};

function prepareWardenSignet({online=false}={}){
 const party=online?['Aldric','Lyra']:['Aldric'];
 init('Q024',party);
 if(!online)lobbySetMultiplayerControls('local','WARDENS-OF-VALEWATCH','Aldric');
 lobbyClose();
 const c=g.campaign, sanctum=g.tiles['0,0'];
 if(sanctum?.id!=='L087')throw Error('Expected the authored Veiled Sanctum opening.');
 c.instanceId32537=online?'wardens-native-room':'wardens-native-solo';
 if(!ascMasterworksDowntimeCapability1061.activateFresh(g))throw Error('Expected a fresh Masterworks campaign.');
 Object.assign(c,{currentQuest:'Q024',activeEvent:'WE008',day:3,downtime:false,campaignEnded:false,
  questStatus:{Q022:'Available',Q023:'Completed',Q024:'Available'},
  history:[{quest:'Q023',event:'WE008',outcome:'Completed',day:2}]});
 const q=c.genericQuest;
 q.resolved=false;
 q.counters.wardHealth=Array(party.length===1?2:3).fill(0);q.counters.wardHealth[0]=1;
 Object.assign(q.counters,{wards:1,wardHp:1,haleStrain:3});
 q.flags.sovereignSurge=true;
 // A saved late fight after Hale transformed and E050's one-time activation.
 // The final Ward and the Sovereign's printed Ward floor are still live.
 const sovereign=encounterEnemy320('E050');
 Object.assign(sovereign,{hp:15,armor:0});
 Object.assign(sanctum,{revealed:true,visited:true,revealResolved:true,enemies:[sovereign]});
 g.hero={x:0,y:0};g.activeHero=g.turnHero='Aldric';g.phase='Hero Phase';g.round=3;
 // Local play applies Hasted on entry. The joined room resumes a started turn.
 g.conditions=['Hasted'];g.actions=online?4:3;
 if(online){
  g.roomAuthority3300={version:'3.36.21',round:3,phase:'Hero Phase',turnHero:'Aldric',
   started:{Aldric:true,Lyra:false},actions:{Aldric:4,Lyra:0},startSeqByHero:{Aldric:1,Lyra:0},
   passed:{Aldric:false,Lyra:false},activationSeq:1,seq:4};
 }
 g.equipped.Aldric={Weapon:'EQ008',Offhand:null,Armor:null,Accessory:[]};
 g.equipmentDecks.Legendary=online?['EQ027','EQ035']:['EQ027'];
 g.gold=20;g.reputation=0;g.lootDiscard=[];g.partyQuestItems=[];
 render();
}

function wardenSignetView(game=g){
 const c=game.campaign,marker=c.q024Wardens1061;
 const copies=(rows,id)=>(rows||[]).reduce((total,row)=>total+(typeof row==='string'?Number(row===id):row?.id===id?Number(row.qty??1):0),0);
 const bosses=Object.values(game.tiles).flatMap(tile=>tile.enemies||[])
  .filter(e=>(e.workbookId||e.enemyId||e.type)==='E050'&&e.hp>0);
 return {instance:c.instanceId32537,status:c.questStatus.Q024,ended:c.campaignEnded===true,
  recognized:c.c2WardensUnlocked===true,seal:copies(game.partyQuestItems,'LT166'),otherOwned:game.partyHeroes.reduce((n,h)=>n+copies(game.inventory[h],'LT166'),0),
  deck:copies(game.lootDeck,'LT166'),discard:copies(game.lootDiscard,'LT166'),ward:c.genericQuest.counters.wardHp,
  fate:c.c2CrownOutcome??null,fragmentStock:copies(game.lootDeck,'LT165'),
  fragmentHeld:Object.fromEntries(game.partyHeroes.map(hero=>[hero,copies(game.inventory[hero],'LT165')])),
  hp:bosses[0]?.hp??0,actions:game.actions,gold:game.gold,reputation:game.reputation,
  xp:Object.fromEntries(game.partyHeroes.map(hero=>[hero,game.xp[hero]||0])),
  legendaryStock:[...(game.equipmentDecks.Legendary||[])],
  legendaryHeld:game.partyHeroes.flatMap(hero=>(game.inventory[hero]||[]).map(row=>row.id))
   .filter(id=>['EQ027','EQ035'].includes(id)).sort(),
  history:c.history.filter(row=>row.quest==='Q024'&&row.outcome==='Completed').length,marker:marker??null,
 };
}

async function destroyCrownWardAndSovereign(page,choice){
 const read=()=>page.evaluate(wardenSignetView);
 const before=await read();
 expect(before).toMatchObject({status:'Available',recognized:false,seal:0,deck:0,ward:1,hp:15,actions:4,fate:null,fragmentStock:1});
 const button=page.locator('#questObjectiveStatus').getByRole('button',{name:'Quest Interaction · 1 Action',exact:true});
 await button.click();
 await expect.poll(read).toMatchObject({ward:0,actions:3,hp:15,seal:0,recognized:false});
 // Use the normal Attack button/authoritative combat path. Only the die is fixed.
 await page.evaluate(()=>{Math.random=()=>0.98});
 for(let i=0;i<3;i++){
  const {hp}=await read();
  if(!hp)break;
  await page.locator('#attack').click();
  await expect.poll(async()=> (await read()).hp).toBeLessThan(hp);
 }
 await expect.poll(read).toMatchObject({hp:0});
 await expect.poll(read).toMatchObject({status:'Available',recognized:false,seal:0,fragmentStock:1,fate:null});
 await page.locator('#questObjectiveStatus').getByRole('button',{name:`${choice} the Veiled Crown`,exact:true}).click();
 await expect.poll(read).toMatchObject({status:'Completed',ended:true,recognized:true,seal:1,otherOwned:0,deck:0,
  discard:0,ward:0,hp:0,gold:20,reputation:3,history:1,marker:{quest:'Q024',event:'WE008',source:'sovereign-victory'}});
 const earned=await read();
 expect(earned.fate).toBe(choice);
 const recover=choice==='Destroy';
 expect(earned.fragmentStock).toBe(Number(!recover));
 expect(earned.fragmentHeld).toEqual({...before.fragmentHeld,Aldric:Number(recover)});
 expect(earned.xp).toEqual(Object.fromEntries(Object.entries(before.xp).map(([hero,xp])=>[hero,xp+300])));
 expect(earned.legendaryStock).toEqual([]);
 expect(earned.legendaryHeld).toEqual(before.legendaryStock.sort());
 return earned;
}

async function viewWardensRecognition(page){
 await page.locator('#worldMapTopBtn3342').click();
 const map=page.locator('#worldMapOverlay3342');
 await map.locator('.wmRegion3342[data-region="crownlands"]').click();
 await expect(map.getByText('Wardens of Valewatch',{exact:true})).toBeVisible();
 await map.locator('#wmClose3342').click();
}

test('LT165 solo destroys the Veiled Crown and reloads the fragment, Warden’s Signet and World Map title',async({page})=>{
 test.setTimeout(45000);
 await open(page);
 await page.evaluate(prepareWardenSignet,{});
 const earned=await destroyCrownWardAndSovereign(page,'Destroy');
 await page.evaluate(()=>openInventory());
 await expect(page.locator('#inventoryList')).toContainText('Veiled Crown Fragment');
 await page.evaluate(()=>closeInventory());
 await viewWardensRecognition(page);
 const save=await page.evaluate(()=>buildSaveFile('Warden Signet after the Veiled Sovereign'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready()&&window.ascEnemyRuntime1074?.ready());
 await page.evaluate(file=>{applyLoadedSave(file);lobbyClose();},save);
 await expect.poll(()=>page.evaluate(wardenSignetView)).toEqual(earned);
 await viewWardensRecognition(page);
});

test('LT165 hosted Seals the Veiled Crown and saves the Warden’s Signet without awarding a fragment',async({browser})=>{
 test.setTimeout(60000);
 const connected=await room(browser,2,{hostHero:'Aldric',fromDisk:true,orderedJoin:true,restoreRound:3,
  prepare:prepareWardenSignet,prepareArgs:{online:true}});
 const [host,peer]=connected.pages;
 try{
  await host.evaluate(()=>ascRoomTurn33618.claim());
  await host.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  const earned=await destroyCrownWardAndSovereign(host,'Seal');
  await expect.poll(()=>peer.evaluate(wardenSignetView)).toEqual(earned);
  await viewWardensRecognition(peer);
  await peer.reload({waitUntil:'domcontentloaded'});
  await peer.waitForFunction(()=>window.ascQuestTransition33626?.ready());
  await peer.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Lyra');mpConnect()},connected.code);
  await peer.waitForFunction(()=>mpJoinReady&&document.body.dataset.ascAdventureActive==='1');
  await expect.poll(()=>peer.evaluate(wardenSignetView)).toEqual(earned);
  await viewWardensRecognition(peer);
  const saved=JSON.parse(fs.readFileSync(path.join(server.dir,connected.code+'.json'),'utf8')).state.game;
  expect(wardenSignetView(saved)).toEqual(earned);
 }finally{await connected.close()}
});

test('Quest transition: Q024 solo opens with earned district aid and preserves it through save and reload',async({page})=>{
 await open(page);
 await page.evaluate(source=>{init('Q001',['Rowan']);(0,eval)('('+source+')')();lobbyClose();render()},prepareVeiledSanctum.toString());
 const expected={...VEILED_SANCTUM_OPENING,wardHp:2,wardHealth:[1,1],lootDeck:['LT001','LT002','LT003'],heroes:[{hero:'Rowan',guarded:false,healingPotions:2,minorPotions:1}]};
 await beginVeiledSanctum(page);
 await expect.poll(()=>page.evaluate(inspectVeiledSanctum)).toEqual(expected);
 const saved=await page.evaluate(()=>buildSaveFile('Veiled Sanctum — Q024'));
 // Older saves serialized this flag but could not serialize the HP setter.
 saved.state.game.tiles['0,0'].enemies.find(enemy=>enemy.enemyId==='E049').__c2Protected=true;
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready());
 await page.evaluate(payload=>{lobbyClose();applyLoadedSave(payload)},saved);
 await expect.poll(()=>page.evaluate(inspectVeiledSanctum)).toEqual(expected);
 expect(await page.evaluate(()=>typeof Object.getOwnPropertyDescriptor(g.tiles['0,0'].enemies.find(enemy=>enemy.enemyId==='E049'),'hp').set)).toBe('function');
 const before=await page.evaluate(()=>heroActionCount('Rowan'));
 const interaction=page.locator('#questObjectivePanel').getByRole('button',{name:/Quest Interaction/});
 await interaction.click();
 await expect.poll(()=>page.evaluate(inspectVeiledSanctum)).toEqual({...expected,wards:1,wardHp:1,wardHealth:[0,1]});
 expect(await page.evaluate(()=>heroActionCount('Rowan'))).toBe(before-1);
 await interaction.click();
 await expect.poll(()=>page.evaluate(inspectVeiledSanctum)).toEqual({...expected,wards:0,wardHp:0,wardHealth:[0,0],
  enemies:[{id:'E045',hp:11,max:14},{id:'E049',hp:26,max:26}]});
 expect(await page.evaluate(()=>heroActionCount('Rowan'))).toBe(before-2);
});

test('Quest transition: Q024 room applies earned Royal Seal and district aid once through replay and rejoin',async({browser})=>{
 test.setTimeout(90000);
 const connected=await room(browser,2,{fromDisk:true,orderedJoin:true,prepare:prepareVeiledSanctum});
 const [host,peer]=connected.pages;
 try{
  const initial=await settleFixtureWrites(connected);
  const districts={'Grand Market':true,'Temple Square':true,'Watch Barracks':true};
  expect(initial.partyHeroes).toEqual(['Rowan','Lyra']);
  expect(initial.partyQuestItems).toEqual(['LT164']);
  expect(initial.campaign).toMatchObject({currentQuest:'Q023',activeEvent:'WE008',c2SavedDistricts:districts});
  await expect.poll(()=>host.evaluate(()=>({
   heroes:g.partyHeroes,items:g.partyQuestItems,districts:g.campaign.c2SavedDistricts
  }))).toEqual({heroes:initial.partyHeroes,items:initial.partyQuestItems,districts});
  const expected={...VEILED_SANCTUM_OPENING,wardHp:4,wardHealth:[2,2],lootDeck:['LT001','LT003'],heroes:[{hero:'Rowan',guarded:true,healingPotions:1,minorPotions:1},
   {hero:'Lyra',guarded:true,healingPotions:2,minorPotions:1}]};
  await host.evaluate(()=>{
   const send=mpSend;
   mpSend=function(type,data){
    if(type==='QUEST_TRANSITION_33626'&&data?.quest==='Q024'&&!window.veiledSanctumCommand)window.veiledSanctumCommand=structuredClone(data);
    return send.apply(this,arguments);
   };
  });
  await beginVeiledSanctum(host);
  await host.waitForFunction(()=>ascQuestTransition33626.result(),null,{timeout:15000}).catch(async error=>{
   const detail=await host.evaluate(()=>({pending:ascQuestTransition33626.pending(),sent:!!window.veiledSanctumCommand,
    packets:questPackets.filter(message=>message.type.startsWith('QUEST_TRANSITION_')).map(message=>message.type).slice(-5),log:g.adventureLog.slice(-5)}));
   throw new Error(JSON.stringify(detail),{cause:error});
  });
  const result=await host.evaluate(()=>ascQuestTransition33626.result());
  if(!result.accepted){
   const proposal=await host.evaluate(()=>({
    round:veiledSanctumCommand?.state.game.round,
    heroes:veiledSanctumCommand?.state.game.partyHeroes,
    enemies:veiledSanctumCommand?.state.game.tiles['0,0'].enemies,
    replies:questPackets.filter(message=>message.type.startsWith('QUEST_TRANSITION_')).map(message=>message.type)
   }));
   await test.info().attach('rejected Q024 opening proposal',{body:JSON.stringify(proposal),contentType:'application/json'});
  }
  expect(result.accepted,result.reason).toBe(true);
  for(const page of connected.pages)await expect.poll(()=>page.evaluate(inspectVeiledSanctum)).toEqual(expected);
  const committed=await canonical(host),openingIds=committed.tiles['0,0'].enemies.map(enemy=>enemy.roomEnemyId3301);
  expect(await host.evaluate(inspectVeiledSanctum,committed)).toEqual(expected);
  expect(openingIds.every(Boolean)).toBe(true);
  expect(new Set(openingIds).size).toBe(2);
  expect(committed.partyQuestItems).toContain('LT164');
  const replayAt=await host.evaluate(()=>{const at=questPackets.length;mpSend('QUEST_TRANSITION_33626',veiledSanctumCommand);return at});
  await host.waitForFunction(at=>questPackets.slice(at).some(msg=>msg.type==='QUEST_TRANSITION_ACK_33626'&&msg.data.duplicate),replayAt);
  await peer.reload({waitUntil:'domcontentloaded'});
  await peer.waitForFunction(()=>window.ascQuestTransition33626?.ready());
  await peer.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Lyra');mpConnect()},connected.code);
  await peer.waitForFunction(()=>mpJoinReady&&document.body.dataset.ascAdventureActive==='1'&&g.campaign.currentQuest==='Q024');
  await expect.poll(()=>peer.evaluate(inspectVeiledSanctum)).toEqual(expected);
  expect(await peer.evaluate(()=>g.tiles['0,0'].enemies.map(enemy=>enemy.roomEnemyId3301))).toEqual(openingIds);
  const rejoined=await canonical(host);
  expect(await host.evaluate(inspectVeiledSanctum,rejoined)).toEqual(expected);
  expect(rejoined.partyQuestItems).toEqual(committed.partyQuestItems);
  expect(await peer.evaluate(()=>g.partyQuestItems)).toEqual(committed.partyQuestItems);
  expect(rejoined.questTransitionAuthority33626).toEqual(committed.questTransitionAuthority33626);
 }finally{await connected.close()}
});

function prepareMountainHeart(){
 const solo=g.partyHeroes.length===1;
 const descent={event:'WE012',quest:'Q035',day:solo?1:2,outcome:'Completed'};
 const facilities={event:'WE012',quest:'Q034',day:1,outcome:'Completed'};
 const history=solo?[descent]:[facilities,descent];
 const questStatus={Q034:solo?'Available':'Completed',Q035:'Completed',Q036:'Available'};
 Object.assign(g.campaign,{instanceId32537:'mountain-heart-native',masterworksDowntime1061:true,masterworksDowntimeAuthority1061:'mountain-heart-native',
  currentQuest:'Q035',activeEvent:'WE012',day:descent.day+1,downtime:true,questStatus,lastQuestOutcome:descent,history,
  afterQuestExplore32920:{active:false,quest:'Q035'},afterQuestExploreDismissed32920:{Q035:true},c3Instability:solo?4:8,
  c34Quest:{id:'Q035',resolved:true,counters:{descent:solo?6:4},flags:{},objectives:{}}});
 if(!solo){
  Object.assign(g.campaign,{c3FastDescent:true,c3SavedFacilities:{L089:true,L093:true}});
  g.worldEventAuthority33627={version:'3.36.27',commands:{},settlements:{
   'mountain-heart-native|WE011':{event:'WE011',all:true,required:true,xpByHero:{Rowan:125,Lyra:125},recordedEffects:[]}}};
 }
 g.partyQuestItems=['LT170'];
 g.lootDeck=['LT001','LT002','LT003'];
 for(const hero of g.partyHeroes)g.inventory[hero]=[{key:'loot:LT002',kind:'loot',id:'LT002',qty:1}];
 g.round=10;g.phase='Hero Phase';g.tiles['0,0'].enemies=[];
}

function inspectMountainHeart(game=g){
 const campaign=game.campaign,setup=campaign.c34Quest,tile=game.tiles['0,0'];
 return {quest:campaign.currentQuest,round:game.round,phase:game.phase,location:tile?.id,instability:campaign.c3Instability,
  resolved:setup?.resolved,transformed:setup?.flags?.transformed,remainingLocations:(game.pool||[]).map(location=>location.id).sort(),
  wards:Object.entries(setup?.objectives||{}).sort(([left],[right])=>left.localeCompare(right))
   .map(([id,ward])=>({id,location:ward.loc,hp:ward.hp,max:ward.max})),
  enemies:(tile?.enemies||[]).map(enemy=>({id:enemy.enemyId,hp:enemy.hp,max:enemy.max})).sort((left,right)=>left.id.localeCompare(right.id)),
  items:game.partyQuestItems,lootDeck:game.lootDeck,
  healingPotions:Object.fromEntries(game.partyHeroes.map(hero=>[hero,(game.inventory[hero]||[]).filter(item=>item.id==='LT002')
   .reduce((total,item)=>total+Number(item.qty||0),0)]))};
}

async function beginMountainHeart(page){
 await page.locator('#questTransition').getByRole('button',{name:/^Begin Q036/}).click();
 await page.locator('#questNarrativeBegin3341').click();
}

const MOUNTAIN_HEART_OPENING={quest:'Q036',round:1,phase:'Hero Phase',location:'L124',resolved:false,transformed:false,remainingLocations:['L121','L122','L123']};
const mountainWard=(index,hp)=>({id:`L124#${index}`,location:'L124',hp,max:2});
const forgeLord={id:'E067',hp:28,max:28};

function prepareHerbalistCheckpoint(){
 const party=[...g.partyHeroes];init('Q038',party);
 const start=g.tiles['0,0'],briar=g.pool.find(tile=>tile.id==='L132'),glade=g.pool.find(tile=>tile.id==='L138');
 if(start.id!=='L127'||!legal(briar,heroPos(party[0])).length||legal(glade,heroPos(party[0])).length){
  throw Error('The printed Q038 opening must allow Briar Gate and gate Moonherb Glade.');
 }
 const prior={quest:'Q037',event:'WE013',day:1,outcome:'Completed'};
 Object.assign(g.campaign,{instanceId32537:'bloomward-q038',currentQuest:'Q038',activeEvent:'WE013',day:2,history:[prior],
  questStatus:{Q037:'Completed',Q038:'Available',Q039:'Available'},lastQuestOutcome:prior,c4Blight:3,downtime:false});
 const route=['L132','L133','L137','L138'];
 for(const [index,id] of route.entries()){
  const position=g.pool.findIndex(tile=>tile.id===id),[tile]=g.pool.splice(position,1);
  g.tiles[`${index+1},0`]={...tile,visited:true,revealed:true,revealResolved:true,enemies:[]};
 }
 const quest=g.campaign.c34Quest;
 quest.flags.revealed=Object.fromEntries(route.map(id=>[id,true]));
 if(party.length===1&&Object.keys(quest.objectives).join(',')!=='L138#0')throw Error('Q038 Solo needs one printed ingredient at L138.');
 if(party.length>1)quest.objectives['L137#0'].hp=0;
 const actor=runtimeHeroState('Rowan');Object.assign(actor,{x:4,y:0,actions:3,hp:9});
 g.round=3;g.phase='Hero Phase';g.activeHero='Rowan';render();
}

function inspectBloomward(game=g){
 const quest=game.campaign;
 return {formula:game.partyQuestItems.filter(id=>id==='LT173'),stock:game.lootDeck.filter(id=>id==='LT173'),
  status:quest.questStatus.Q038,cure:quest.c4FirstCureDistilled===true,saved:quest.c4MasterHerbalistSaved===true,blight:quest.c4Blight,
  reputation:quest.factionReputation3342?.lanternApothecary||0,
  receipt:Object.values(quest.questRewardReceipts33622||{}).find(row=>row.quest==='Q038')||null};
}

test('Bloomward Formula: Q038 pays for the solo Ingredient and the Formula ignores exactly one Q039 hazard',async({page})=>{
 await open(page);
 await page.evaluate(source=>{init('Q001',['Rowan']);(0,eval)('('+source+')')();lobbySetMultiplayerControls('local','LOCAL-BLOOMWARD','Rowan');lobbyClose();render()},prepareHerbalistCheckpoint.toString());
 const actions=page.locator('#questObjectivePanel');
 await expect(actions.getByRole('button',{name:'Rescue Nemi · 1 Action'})).toBeVisible();
 await actions.getByRole('button',{name:'Recover Cure Ingredient · 1 Action'}).click({timeout:8000});
 await expect.poll(()=>page.evaluate(inspectBloomward)).toMatchObject({formula:['LT173'],stock:[],status:'Completed',cure:false,saved:false,blight:3,reputation:0});
 const proceed=page.locator('#questTransition').getByRole('button',{name:/Proceed to Downtime/i});
 if(await proceed.isVisible())await proceed.click({timeout:8000});
 const firstVisit=page.locator('#firstVisitDialog1061[open]');
 const decline=firstVisit.getByRole('button',{name:/^(Decline this feature|No eligible option — continue)$/});
 const begin=page.locator('#questTransition').getByRole('button',{name:/^Begin Q039/});
 await expect(async()=>{
  if(await decline.isVisible())await decline.click({timeout:1500});
  await begin.click({timeout:1200});
 }).toPass({timeout:15000});
 await page.locator('#questNarrativeBegin3341').click({timeout:8000});
 await expect.poll(()=>page.evaluate(()=>({quest:g.campaign.currentQuest,phase:g.phase,ended:g.campaign.campaignEnded})),{timeout:9000})
  .toMatchObject({quest:'Q039',phase:'Hero Phase'});
 await page.evaluate(()=>{
  const sd=SEARCH.find(card=>card.id==='SD048'),en=ENCS.find(card=>card.id==='EN061');
  if(!sd||!en)throw Error('Missing printed Q039 hazards.');
  g.searchDeck=[structuredClone(sd)];g.encDeck=[{...structuredClone(en),fixedSeverity:7}];g.forceNextEncounterSeverity320=7;
  const index=g.pool.findIndex(tile=>tile.id==='L137'),[fungal]=g.pool.splice(index,1);
  const placement=legal(fungal,heroPos('Rowan')).find(option=>option.x===1&&option.y===0);
  if(!placement)throw Error('Fungal Hollow needs its printed open route.');
  g.tiles['1,0']={...fungal,edges:placement.edges,enemies:[],enc:true,visited:false,revealed:true,revealResolved:true};
  g.heroRuntimeStates.Rowan.actions=3;render();
 });
 if(await decline.isVisible())await decline.click({timeout:8000});
 await page.locator('#search').click({timeout:8000});
 await expect(page.locator('#searchName')).toContainText('Poisonous Spores');
 await page.locator('#resolveSearch').click({timeout:8000});
 expect(await page.evaluate(()=>({poison:ascStatusRules33627.has(runtimeHeroState('Rowan'),'Poisoned'),used:g.campaign.c34Quest.flags.firstCureHazard33624,count:g.tiles['0,0'].searchCount})))
  .toMatchObject({poison:false,used:expect.any(String),count:1});
 const save=await page.evaluate(()=>buildSaveFile('Bloomward Formula used'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready(),null,{timeout:8000});
 await page.evaluate(payload=>{lobbySetMultiplayerControls('local','LOCAL-BLOOMWARD','Rowan');lobbyClose();applyLoadedSave(payload)},save);
 const hp=await page.evaluate(()=>runtimeHeroState('Rowan').hp);
 await page.locator('.tile[data-key="1,0"] .tname').click({timeout:8000});
 await expect(page.locator('#encName')).toContainText('Blight Spores');
 await page.locator('#resolveEnc').click({timeout:8000});
 await expect.poll(()=>page.evaluate(()=>[runtimeHeroState('Rowan').hp,g.tiles['1,0'].blightPatches33624,g.partyQuestItems.filter(id=>id==='LT173').length])).toEqual([hp-1,1,1]);
});

test('Bloomward Formula: Q038 room records a paid Nemi rescue separately from the Ingredient reward',async({browser})=>{
 const connected=await room(browser,2,{fromDisk:true,orderedJoin:true,prepare:prepareHerbalistCheckpoint,restoreRound:3});
 const [host,peer]=connected.pages;
 try{
  await host.evaluate(()=>ascRoomTurn33618.claim());
  await host.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Rowan');
  const actions=host.locator('#questObjectivePanel');
  await actions.getByRole('button',{name:'Rescue Nemi · 1 Action'}).click();
  await expect.poll(async()=>{
   const state=await canonical(host);return [state.campaign.c34Quest.flags.optional?.nemi,state.campaign.c4Blight,state.heroRuntimeStates.Rowan.actions];
  }).toEqual([true,2,2]);
  expect(await host.evaluate(inspectBloomward)).toMatchObject({formula:[],status:'Available',cure:false});
  await actions.getByRole('button',{name:'Recover Cure Ingredient · 1 Action'}).click();
  const expected={formula:['LT173'],stock:[],status:'Completed',cure:true,saved:true,blight:2,reputation:1,receipt:expect.objectContaining({quest:'Q038',nemiRescued:true,questItems:['LT173']})};
  await expect.poll(()=>peer.evaluate(inspectBloomward)).toMatchObject(expected);
  const saved=JSON.parse(fs.readFileSync(path.join(server.dir,`${connected.code}.json`),'utf8')).state.game;
  expect(inspectBloomward(saved)).toMatchObject(expected);
 }finally{await connected.close()}
});

test('Blightheart Sample: solo legally reveals the Den, pays for both Veins, and defeats the bound Matron',async({page})=>{
 test.setTimeout(90000);
 await open(page);
 page.removeAllListeners('dialog');
 page.on('dialog',dialog=>{
  const matron=dialog.message().match(/^([0-9]+)[.] Blightheart Matron —/m);
  return matron?dialog.accept(matron[1]):dialog.dismiss();
 });
 const legalBefore=await page.evaluate(()=>{
  init('Q039',['Aldric']);lobbySetMultiplayerControls('local','BLIGHTHEART-NATIVE','Aldric');lobbyClose();
  const previous=[
   {quest:'Q037',event:'WE013',day:1,outcome:'Completed'},
   {quest:'Q038',event:'WE013',day:2,outcome:'Completed'}
  ];
  Object.assign(g.campaign,{instanceId32537:'blightheart-sample-journey',day:3,history:previous,c4Blight:5,
   questStatus:{Q037:'Completed',Q038:'Completed',Q039:'Available'},c4FirstCureDistilled:true});
  g.partyQuestItems=['LT173'];
  g.round=3;g.actions=4;g.hp=14;g.activeHero='Aldric';
  const fungal=g.pool.find(tile=>tile.id==='L137'),den=g.pool.find(tile=>tile.id==='L139');
  g.pool=[fungal,den];g.encDeck=[];
  render();return legal(den,heroPos('Aldric')).length;
 });
 expect(legalBefore).toBe(0);
 const chooseVisit=page.locator('#firstVisitDialog1061[open]').getByRole('button',{name:/^(Decline this feature|No eligible option — continue)$/});
 await expect(async()=>{
  if(await chooseVisit.isVisible())await chooseVisit.click({timeout:1500});
  await page.locator('#explore').click({timeout:1500});
 }).toPass({timeout:12000});
 await page.waitForFunction(()=>pLoc?.id==='L137');
 await page.locator('#placements button').first().click();
 const go=async id=>{
  const tileKey=await page.evaluate(id=>{
   const [k,tile]=Object.entries(g.tiles).find(([,t])=>t.id===id);
   tile.visited=true;render();return k;
  },id);
  if(await chooseVisit.isVisible())await chooseVisit.click();
  await page.locator(`#board .tile[data-key="${tileKey}"] .tname`).click();
  await page.waitForFunction(id=>g.tiles[key(g.hero.x,g.hero.y)].id===id,id);
  return tileKey;
 };
 await go('L137');
 await page.locator('#explore').click();
 await page.waitForFunction(()=>pLoc?.id==='L139');
 await page.locator('#placements button').first().click();
 const roster=await page.evaluate(()=>{
  const den=Object.values(g.tiles).find(tile=>tile.id==='L139');
  return {enemies:den.enemies.map(e=>e.enemyId),roots:Object.values(g.campaign.c34Quest.objectives).map(root=>root.hp),enc:den.enc};
 });
 expect(roster).toEqual({enemies:['E074','E072'],roots:[1,2],enc:false});
 const matrix=await page.evaluate(()=>{
  // Begin the paid fight from a late combat checkpoint. No Quest objective or reward is injected.
  g.actions=5;g.equipped.Aldric.Weapon='EQ021';
  const den=Object.values(g.tiles).find(tile=>tile.id==='L139');
  den.enemies.find(e=>e.enemyId==='E074').hp=12;
  render();return heroAttackValueFor('Aldric');
 });
 expect(matrix).toBeGreaterThan(0);
 const denKey=await go('L139');
 const guardAttack=page.locator('#attack');
 const controls=page.locator('#questObjectivePanel');
 for(const name of [/Damage Root Vein 1/,/Damage Root Vein 2/,/Damage Root Vein 2/]){
  await controls.getByRole('button',{name}).click();
 }
 await expect.poll(()=>page.evaluate(()=>g.tiles[key(g.hero.x,g.hero.y)].enemies.map(e=>e.enemyId))).toContain('E070');
 expect(await page.evaluate(()=>g.partyQuestItems.includes('LT174'))).toBe(false);
 await page.evaluate(()=>{
  g.actions=3;
  const den=g.tiles[key(g.hero.x,g.hero.y)];
  den.enemies.find(e=>e.enemyId==='E074').hp=1;
  render();
 });
 await guardAttack.click();
 await expect.poll(()=>page.evaluate(()=>({status:g.campaign.questStatus.Q039,
  sample:g.partyQuestItems.filter(id=>id==='LT174'),proof:g.campaign.c34Quest.flags.q039MatronDefeat}))).toMatchObject({
   status:'Completed',sample:['LT174'],proof:{uid:expect.any(String),round:3}
  });
 const save=await page.evaluate(()=>buildSaveFile('Earned Blightheart Sample'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready());
 await page.evaluate(payload=>{lobbySetMultiplayerControls('local','BLIGHTHEART-NATIVE','Aldric');lobbyClose();applyLoadedSave(payload)},save);
 expect(await page.evaluate(k=>[g.tiles[k].id,g.partyQuestItems.filter(id=>id==='LT174').length],denKey)).toEqual(['L139',1]);

 // The same earned copy goes through the normal event and Quest transitions.
 const proceed=page.getByRole('button',{name:/^Proceed to Downtime/});
 if(await proceed.isVisible()){
  await page.evaluate(()=>{
   // Resume the recorded Q039 victory after the remaining ordinary guards were cleared.
   for(const tile of Object.values(g.tiles))tile.enemies=[];
   render();
  });
  await proceed.click({timeout:8000});
 }
 const worldState=()=>page.evaluate(()=>({
  event:g.campaign.activeEvent,quest:g.campaign.currentQuest,day:g.campaign.day,
  blight:g.campaign.c4Blight,xp:g.xp.Aldric,items:g.partyQuestItems.filter(id=>id==='LT174')
 }));
 const beforeAdvance=await worldState();
 await page.locator('#questTransition').getByRole('button',{name:'Advance to WE014',exact:true}).click();
 await expect.poll(worldState).toEqual({event:'WE014',quest:'Q040',day:1,
  blight:Math.max(0,beforeAdvance.blight-1),xp:beforeAdvance.xp+100,items:['LT174']});
 const beginCircle=page.locator('#questTransition').getByRole('button',{name:/^Begin Q041/});
 await expect(beginCircle).toBeVisible({timeout:6000});
 await beginCircle.click();
 const briefing=page.locator('#questNarrativeBegin3341');
 if(await briefing.isVisible())await briefing.click();
 await expect.poll(()=>page.evaluate(()=>({quest:g.campaign.currentQuest,location:g.tiles['0,0'].id}))).toEqual({quest:'Q041',location:'L142'});
 const control=await page.evaluate(()=>{
  const [location,home]=Object.entries(g.tiles).find(([,tile])=>tile.id==='L142');
  const encounter=ENCS.find(card=>card.id==='EN068');
  const destination=g.pool.find(tile=>tile.id==='L144'&&legal(tile,heroPos('Aldric')).length);
  if(!home||!encounter||!destination)throw Error('Expected a legal Broken Spirit Circle route to Ashen Grove.');
  // Use a pre-existing unmarked Patch as the legacy provenance control.
  home.blightPatches33624=1;
  g.pool=[destination];
  g.encDeck=[{...structuredClone(encounter),fixedSeverity:1}];
  g.encDiscard=[];
  render();
  return {location,actions:g.actions,items:g.partyQuestItems.filter(id=>id==='LT174')};
 });
 expect(control.items).toEqual(['LT174']);
 const inspection=page.getByRole('button',{name:'Inspect Blight Patch with the Sample'});
 await expect(async()=>{
  if(await chooseVisit.isVisible())await chooseVisit.click({timeout:1000});
  await inspection.click({timeout:1500});
 }).toPass({timeout:10000});
 await expect(page.locator('#lootNotice')).toContainText('origin of this Blight Patch is undetermined');
 await expect.poll(()=>page.evaluate(()=>({
  actions:g.actions,used:g.campaign.c34Quest.flags.sampleInspection33624??null
 }))).toEqual({actions:control.actions,used:null});

 await page.locator('#explore').click();
 await page.waitForFunction(()=>pLoc?.id==='L144');
 await page.locator('#placements button').first().click();
 const ritualSite=await page.evaluate(()=>Object.entries(g.tiles).find(([,tile])=>tile.id==='L144')[0]);
 if(await chooseVisit.isVisible())await chooseVisit.click();
 await page.locator(`#board .tile[data-key="${ritualSite}"] .tname`).click({timeout:8000});
 await expect(page.locator('#encName')).toHaveText('Ash Druid Rite');
 await page.locator('#resolveEnc').click();
 await expect.poll(()=>page.evaluate(site=>({
  rite:Object.values(g.blightRites33624??{}).find(row=>row.key===site),
  ashDruids:g.tiles[site].enemies.filter(enemy=>ascEnemyWorld1074.enemyId(enemy)==='E076').length,
  discard:g.encDiscard.map(card=>card.id),
  origins:g.tiles[site].blightPatchSources33624??[]
 }),ritualSite)).toMatchObject({rite:{deadline:2},ashDruids:1,discard:['EN068'],origins:[]});
 for(const round of [1,2]){
  if(await chooseVisit.isVisible())await chooseVisit.click();
  await page.locator('#pass32521').click();
  await expect.poll(async()=>{
   await declineEnemyReaction(page);
   return page.evaluate(()=>({round:g.round,phase:g.phase}));
  },{timeout:15000}).toEqual({round:round+1,phase:'Hero Phase'});
  if(round===1)expect(await page.evaluate(site=>g.tiles[site].blightPatchSources33624??[],ritualSite)).toEqual([]);
 }
 const beforeInspection=await page.evaluate(site=>({
  actions:g.actions,patches:g.tiles[site].blightPatches33624,origins:g.tiles[site].blightPatchSources33624
 }),ritualSite);
 expect(beforeInspection.origins).toContainEqual({origin:'thorned-circle',cardId:'EN068'});
 await inspection.click();
 await expect(page.locator('#lootNotice')).toContainText('Thorned Circle’s Ash Druid Rite');
 const used=await page.evaluate(site=>({
  actions:g.actions,patches:g.tiles[site].blightPatches33624,origins:g.tiles[site].blightPatchSources33624,
  receipt:g.campaign.c34Quest.flags.sampleInspection33624,items:g.partyQuestItems.filter(id=>id==='LT174')
 }),ritualSite);
 expect(used).toEqual({...beforeInspection,receipt:expect.stringMatching(/^Q041:/),items:['LT174']});
 const afterInspection=await page.evaluate(()=>buildSaveFile('Earned Blightheart Sample identified EN068'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready());
 await page.evaluate(payload=>{lobbySetMultiplayerControls('local','BLIGHTHEART-NATIVE','Aldric');lobbyClose();applyLoadedSave(payload)},afterInspection);
 expect(await page.evaluate(site=>({
  actions:g.actions,patches:g.tiles[site].blightPatches33624,origins:g.tiles[site].blightPatchSources33624,
  receipt:g.campaign.c34Quest.flags.sampleInspection33624,items:g.partyQuestItems.filter(id=>id==='LT174')
 }),ritualSite)).toEqual(used);
});

test('Blightheart Sample: a WE014 Hero can identify a documented Ash Druid Rite Patch and save the use',async({page})=>{
 await open(page);
 await page.evaluate(()=>{
  init('Q041',['Aldric']);lobbySetMultiplayerControls('local','RITE-PROVENANCE','Aldric');lobbyClose();
  g.partyQuestItems=['LT174'];g.round=1;g.actions=3;g.activeHero='Aldric';
  const {x,y}=heroPos('Aldric'),tile=g.tiles[key(x,y)];
  const rite=encounterEnemy320('E076');rite.encounterToken='audit-en068';
  tile.enemies=[rite];
  ascBlightEncounterRules33624.registerRite(g,key(x,y),'audit-en068');
  g.round=2;
  ascEnemyWorld1074.phaseEnd(g);render();
 });
 const action=page.getByRole('button',{name:'Inspect Blight Patch with the Sample'});
 await expect(async()=>{
  const visit=page.locator('#firstVisitDialog1061[open]').getByRole('button',{name:/^(Decline this feature|No eligible option — continue)$/});
  if(await visit.isVisible())await visit.click({timeout:1000});
  await action.click({timeout:1500});
 }).toPass({timeout:10000});
 await expect(page.locator('#lootNotice')).toContainText('Thorned Circle’s Ash Druid Rite');
 const marked=await page.evaluate(()=>({actions:g.actions,has:g.partyQuestItems.includes('LT174'),used:g.campaign.c34Quest.flags.sampleInspection33624}));
 expect(marked).toEqual({actions:3,has:true,used:expect.stringMatching(/^Q041:/)});
 const save=await page.evaluate(()=>buildSaveFile('Sample inspected one Patch'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready());
 await page.evaluate(payload=>{lobbySetMultiplayerControls('local','RITE-PROVENANCE','Aldric');lobbyClose();applyLoadedSave(payload)},save);
 expect(await page.evaluate(()=>g.campaign.c34Quest.flags.sampleInspection33624)).toBe(marked.used);
});

function prepareIronspineQuest({quest,event,site,enemy=null,items=[]}){
 init(quest,['Aldric','Lyra']);
 const instance='ironspine-loot-'+quest;
 Object.assign(g.campaign,{instanceId32537:instance,masterworksDowntime1061:true,masterworksDowntimeAuthority1061:instance,
  currentQuest:quest,activeEvent:event,downtime:false,campaignEnded:false,c3Instability:5});
 const index=g.pool.findIndex(location=>location.id===site);
 if(index<0)throw Error('No authored '+site+' in '+quest);
 const [tile]=g.pool.splice(index,1);
 Object.assign(tile,{enemies:[],visited:true,revealed:true,revealResolved:true});
 g.tiles['0,0']=tile;
 g.campaign.c34Quest.flags.revealed={[site]:true};
 if(enemy)tile.enemies.push({...encounterEnemy320(enemy),enemyId:enemy,hp:1,armor:0});
 const objectives=Object.values(g.campaign.c34Quest.objectives);
 for(const objective of objectives.slice(0,-1))objective.hp=0;
 objectives.at(-1).hp=1;
 g.partyQuestItems=items;
 g.round=4;g.phase='Hero Phase';g.activeHero='Aldric';g.actions=3;
 lobbyClose();render();
}

function inspectIronspineAward({quest,id}){
 const c=g.campaign;
 return {item:g.partyQuestItems.filter(value=>value===id),stored:g.lootDeck.filter(value=>value===id),status:c.questStatus[quest],
  receipt:Object.values(c.questRewardReceipts33622||{}).filter(receipt=>receipt.quest===quest).map(receipt=>receipt.questItems),
  instability:c.c3Instability};
}

test('Ironspine Loot: Q027 paid final Anchor and Emberhand defeat award one Ember Relay Core through save and reload',async({page})=>{
 await open(page);
 await page.evaluate(prepareIronspineQuest,{quest:'Q027',event:'WE009',site:'L100',enemy:'E056'});
 const item={quest:'Q027',id:'LT168'};
 expect(await page.evaluate(inspectIronspineAward,item)).toMatchObject({item:[],stored:[],status:'Available',receipt:[]});
 await page.locator('#questObjectivePanel').getByRole('button',{name:/Quest Interaction/}).click();
 expect(await page.evaluate(()=>[g.actions,g.campaign.c34Quest.objectives['L100#2'].hp])).toEqual([2,0]);
 expect(await page.evaluate(inspectIronspineAward,item)).toMatchObject({item:[],status:'Available'});
 await page.locator('#attack').click();
 expect(await page.evaluate(()=>({enemies:g.tiles['0,0'].enemies.map(enemy=>[enemy.enemyId,enemy.hp]),log:g.adventureLog?.slice(0,8)}))).toMatchObject({enemies:[]});
 await expect.poll(()=>page.evaluate(inspectIronspineAward,item)).toMatchObject({item:['LT168'],stored:[],status:'Completed'});
 const saved=await page.evaluate(()=>buildSaveFile('Paid Q027 Core'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready());
 await page.evaluate(payload=>{lobbyClose();applyLoadedSave(payload)},saved);
 expect(await page.evaluate(inspectIronspineAward,item)).toMatchObject({item:['LT168'],stored:[],status:'Completed'});
});

function prepareSurveyCacheCheckpoint(){
 const heroes=[...g.partyHeroes];init('Q026',heroes);
 const campaign=g.campaign,instance='deepdelver-survey-native';
 const rescue={event:'WE009',quest:'Q025',day:1,outcome:'Completed'};
 Object.assign(campaign,{instanceId32537:instance,masterworksDowntime1061:true,masterworksDowntimeAuthority1061:instance,
  currentQuest:'Q026',activeEvent:'WE009',day:2,downtime:false,campaignEnded:false,c3Instability:3,
  history:[rescue],lastQuestOutcome:rescue,questStatus:{Q025:'Completed',Q026:'Available',Q027:'Available'}});
 for(const [location,tileKey,y] of [['L094','0,-1',-1],['L098','0,-2',-2]]){
  const authored=g.pool.find(tile=>tile.id===location);
  if(!authored)throw Error('Missing Q026 tile '+location);
  g.tiles[tileKey]={...structuredClone(authored),enemies:[],revealed:true,visited:true,revealResolved:true};
  genericQuestReveal(g.tiles[tileKey],0,y);
  g.tiles[tileKey].enemies=[];
 }
 g.pool=g.pool.filter(tile=>!['L094','L098'].includes(tile.id));
 const caches=Object.values(campaign.c34Quest.objectives);
 if(caches.length!==(heroes.length===1?1:2))throw Error('Wrong fresh Q026 Cache count.');
 for(const cache of caches.slice(0,-1))cache.hp=0;
 g.partyQuestItems=[];g.hero={x:0,y:-2};g.actions=3;g.round=4;g.phase='Hero Phase';
 g.activeHero=g.turnHero='Aldric';
}

function surveyMapView(game=g){
 const c=game.campaign,q=c.c34Quest;
 return {quest:c.currentQuest,status:c.questStatus[c.currentQuest],actions:game.actions,
  map:game.partyQuestItems.filter(item=>item==='LT167'),stock:game.lootDeck.filter(item=>item==='LT167'),
  objectives:Object.values(q.objectives).map(row=>[row.loc,row.hp,row.max]),network:c.c3SurveyNetworkRestored===true,
  vault:Object.values(game.tiles).some(tile=>tile.id==='L100'&&tile.revealed!==false),
  award:Object.values(c.questRewardReceipts33622||{}).filter(row=>row.quest==='Q026').map(row=>row.questItems)};
}

async function startRelayAfterSurvey(page){
 const proceed=page.getByRole('button',{name:/^Proceed to Downtime/});
 await declineDeepheartVisit(page);
 if(await proceed.isVisible())await proceed.click();
 const begin=page.locator('#questTransition').getByRole('button',{name:/^Begin Q027/});
 await expect(async()=>{await declineDeepheartVisit(page);await begin.click({timeout:1500})}).toPass({timeout:8000});
 await page.locator('#questNarrativeBegin3341').click({timeout:8000});
 await page.waitForFunction(()=>g.campaign.currentQuest==='Q027'&&!g.campaign.downtime,null,{timeout:8000});
}

test('Deepdelver Survey Map: solo earns the Map from one paid Cache and reveals the printed Relay route with a damaged Anchor',async({page})=>{
 await open(page);
 await page.evaluate(source=>{init('Q001',['Aldric']);(0,eval)('('+source+')')();lobbyClose();render()},prepareSurveyCacheCheckpoint.toString());
 expect(await page.evaluate(surveyMapView)).toMatchObject({quest:'Q026',actions:3,map:[],stock:[],objectives:[['L098',1,1]],network:false});
 await page.locator('#questObjectivePanel').getByRole('button',{name:/Quest Interaction/}).click();
 await expect.poll(()=>page.evaluate(surveyMapView)).toMatchObject({quest:'Q026',status:'Completed',map:['LT167'],stock:[],network:false});
 await startRelayAfterSurvey(page);
 await expect.poll(()=>page.evaluate(surveyMapView)).toMatchObject({quest:'Q027',status:'Available',map:['LT167'],
  objectives:[['L100',1,2],['L100',2,2]],vault:false});
 await page.evaluate(()=>{
  const order=['L098','L100'];
  g.pool=[...order.map(id=>g.pool.find(card=>card.id===id)),...g.pool.filter(card=>!order.includes(card.id))];
  const seam=g.encDeck.find(card=>card.id==='EN049');
  g.encDeck=[seam,...g.encDeck.filter(card=>card!==seam)];render();
 });
 await deepCoastExplore(page,['L098'],'N');
 await declineDeepheartVisit(page);
 await page.evaluate(()=>move(0,-1));
 await page.waitForFunction(()=>g.hero.y===-1);
 await page.waitForFunction(()=>pEnc?.card?.id==='EN049',null,{timeout:5000});
 const oreReward=page.getByRole('dialog',{name:'Rich Ore Seam',exact:true}).getByRole('button',{name:/^(25|40) Gold$/});
 await page.locator('#resolveEnc').click({timeout:5000});
 await expect.poll(async()=>{
  if(!await page.evaluate(()=>Boolean(pEnc)))return true;
  if(await oreReward.isVisible())await oreReward.click();
  return false;
 }).toBe(true);
 await declineDeepheartVisit(page);
 if(await page.evaluate(()=>g.phase==='Hero Phase'&&heroActionCount('Aldric')===0))
  await page.locator('#pass32521').click({timeout:3000});
 await expect.poll(async()=>{
  await declineDeepheartVisit(page);
  if(await page.locator('#explore').isEnabled())return 'ready';
  return page.evaluate(()=>JSON.stringify({phase:g.phase,round:g.round,ap:g.actions,busy:busy(),foes:(cur()?.enemies||[]).map(e=>e.name),
   location:cur()?.id,pool:g.pool.map(tile=>tile.id),legal:legal(g.pool.find(tile=>tile.id==='L100'),heroPos('Aldric'))}));
 }).toBe('ready');
 await deepCoastExplore(page,['L100'],'N');
 await expect.poll(()=>page.evaluate(surveyMapView)).toMatchObject({quest:'Q027',map:['LT167'],vault:true,
  objectives:[['L100',1,2],['L100',2,2]]});
});

test('Deepdelver Survey Map: hosted final Cache pays once and typed Relay setup carries the damaged Anchor through rejoin',async({browser})=>{
 const connected=await room(browser,2,{hostHero:'Aldric',fromDisk:true,orderedJoin:true,restoreRound:4,prepare:prepareSurveyCacheCheckpoint});
 const [host,peer]=connected.pages;
 const read=async()=>host.evaluate(surveyMapView,await canonical(host));
 try{
  await claimDeepheartTurn(host,'Aldric');
  await expect.poll(read).toMatchObject({quest:'Q026',actions:3,map:[],objectives:[['L098',0,1],['L098',1,1]]});
  await host.locator('#questObjectivePanel').getByRole('button',{name:/Quest Interaction/}).click();
  await expect.poll(read).toMatchObject({quest:'Q026',status:'Completed',map:['LT167'],stock:[],award:[['LT167']],network:false});
  await startRelayAfterSurvey(host);
  await expect.poll(read).toMatchObject({quest:'Q027',status:'Available',map:['LT167'],objectives:[['L100',1,2],['L100',2,2],['L100',2,2]]});
  await rejoinBeaconOrChains(peer,connected.code,'Q027');
  await expect.poll(()=>peer.evaluate(surveyMapView)).toMatchObject({quest:'Q027',map:['LT167'],award:[['LT167']],
   objectives:[['L100',1,2],['L100',2,2],['L100',2,2]]});
 }finally{await connected.close()}
});

for(const withMap of [false,true])test(`Q027 Relay Vault named ${withMap?'Map bypass':'obstruction clear'} preserves the actual Move cost`,async({page},info)=>{
 await open(page);
 const dialogs=[];
 page.on('dialog',dialog=>dialogs.push(dialog.message()));
 await page.evaluate(withMap=>{
  init('Q027',['Aldric']);
  const chamber=g.pool.find(tile=>tile.id==='L098'),vault=g.pool.find(tile=>tile.id==='L100');
  if(!chamber||!vault)throw Error('Missing the authored Survey Chamber or First Relay Vault.');
  g.tiles={'0,0':{...structuredClone(chamber),enemies:[],revealed:true,visited:true,revealResolved:true}};
  g.pool=[vault,...g.pool.filter(tile=>!['L098','L100'].includes(tile.id))];
  g.partyQuestItems=withMap?['LT167']:[];
  g.campaign.c34Quest.objectives=ascQuestTransitionRules33626.ironspineSurveyObjectives(g,'Q027');
  g.actions=3;g.hero={x:0,y:0};g.activeHero='Aldric';g.phase='Hero Phase';
  lobbyClose();render();
 },withMap);
 await deepCoastExplore(page,['L100'],'N');
 const read=()=>page.evaluate(()=>({actions:g.actions,hero:g.hero,route:g.q027RelayApproach1061,
  hasMap:g.partyQuestItems.includes('LT167'),anchors:Object.values(g.campaign.c34Quest.objectives).map(row=>row.hp),
  open:ascEnemyWorld1074.openRevealedConnection(g,'0,0','0,-1'),
 }));
 await expect.poll(read).toMatchObject({actions:2,hero:{x:0,y:0},open:false,
  route:{approach:'0,0',vault:'0,-1',bypassed:false,cleared:false},hasMap:withMap,anchors:withMap?[1,2]:[2,2]});
 const clear=page.getByRole('button',{name:'Clear Relay Vault Obstruction · 1 Action',exact:true});
 const bypass=page.getByRole('button',{name:'Bypass with Deepdelver Survey Map',exact:true});
 if(withMap){
  await bypass.click();
  await expect.poll(read).toMatchObject({actions:1,hero:{x:0,y:-1},open:false,route:{bypassed:true,cleared:false},hasMap:true});
  await expect(bypass).toHaveCount(0);
 }else{
  await expect(bypass).toHaveCount(0);
  await clear.click();
  await expect.poll(read).toMatchObject({actions:1,hero:{x:0,y:0},open:true,route:{bypassed:false,cleared:true},hasMap:false});
  await page.locator('#board .tile[data-key="0,-1"] .tname').click();
  await expect.poll(read).toMatchObject({actions:0,hero:{x:0,y:-1},open:true});
 }
 expect(dialogs).toEqual([]);
 await info.attach('relay-vault-obstruction',{body:JSON.stringify(await read()),contentType:'application/json'});
});

test('Ironspine Loot: Q029 awards one Clan Key and Q035 ignores the first actual Pursuit spawn through save and reload',async({page})=>{
 await open(page);
 await page.evaluate(prepareIronspineQuest,{quest:'Q029',event:'WE010',site:'L108'});
 const item={quest:'Q029',id:'LT169'};
 expect(await page.evaluate(inspectIronspineAward,item)).toMatchObject({item:[],stored:[],status:'Available',receipt:[]});
 await page.locator('#questObjectivePanel').getByRole('button',{name:/Quest Interaction/}).click();
 await expect.poll(()=>page.evaluate(inspectIronspineAward,item)).toMatchObject({item:['LT169'],stored:[],status:'Completed'});
 const saved=await page.evaluate(()=>buildSaveFile('Paid Q029 Clan Key'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready());
 await page.evaluate(payload=>{lobbyClose();applyLoadedSave(payload)},saved);
 expect(await page.evaluate(inspectIronspineAward,item)).toMatchObject({item:['LT169'],stored:[],status:'Completed'});
 await page.evaluate(()=>{
  // Carry the earned Key into a later Q035 checkpoint with a revealed Heartshaft route.
  const earned=structuredClone(g.partyQuestItems);
  init('Q035',['Aldric','Lyra']);g.partyQuestItems=earned;
  for(const [index,id] of ['L117','L119','L121'].entries()){
   const location=g.pool.findIndex(tile=>tile.id===id);
   if(location<0)throw Error('Missing Q035 Location '+id);
   const [tile]=g.pool.splice(location,1);
   g.tiles['0,'+(index+1)]={...tile,visited:true,revealed:true,revealResolved:true,enemies:[]};
  }
  g.tiles['0,0'].enemies=[];g.actions=3;g.activeHero='Aldric';g.round=4;g.phase='Hero Phase';lobbyClose();render();
 });
 const pursue=async(position,result)=>{
  const firstVisit=page.locator('#firstVisitDialog1061[open]');
  const continueVisit=firstVisit.getByRole('button',{name:/^(Decline this feature|No eligible option — continue)$/});
  if(await continueVisit.isVisible())await continueVisit.click();
  await page.evaluate(value=>{window.priorIronspineRandom=Math.random;Math.random=()=>value;},(result-.5)/6);
  await page.locator(`.tile[data-key="0,${position}"] .tname`).click({timeout:7000});
  await page.evaluate(()=>{Math.random=window.priorIronspineRandom;});
  await expect.poll(()=>page.evaluate(()=>g.hero.y)).toBe(position);
  await page.getByRole('button',{name:new RegExp('Keep Q035 PURSUIT roll: '+result)}).click();
  return page.evaluate(position=>g.tiles['0,'+position].enemies.map(enemy=>enemy.enemyId),position);
 };
 expect(await pursue(1,3)).toEqual([]);
 expect(await pursue(2,1)).toEqual([]);
 const routeSave=await page.evaluate(()=>buildSaveFile('Clan Key pursuit spent'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready());
 await page.evaluate(payload=>{lobbyClose();applyLoadedSave(payload)},routeSave);
 expect(await pursue(3,5)).toEqual(['E061']);
 expect(await page.evaluate(()=>g.partyQuestItems)).toEqual(['LT169']);
});

test('Ironspine Loot: Q032 paid final Tone awards one Regulator and lowers Instability through save and reload',async({page})=>{
 await open(page);
 await page.evaluate(prepareIronspineQuest,{quest:'Q032',event:'WE011',site:'L113'});
 const item={quest:'Q032',id:'LT170'};
 expect(await page.evaluate(inspectIronspineAward,item)).toMatchObject({item:[],stored:[],status:'Available',receipt:[],instability:5});
 await page.evaluate(()=>{window.priorIronspineRandom=Math.random;Math.random=()=>0.52;});
 await page.locator('#questObjectivePanel').getByRole('button',{name:/Quest Interaction/}).click();
 await page.evaluate(()=>{Math.random=window.priorIronspineRandom;});
 await page.getByRole('button',{name:/Keep Q032 TONE roll: 4/}).click();
 await expect.poll(()=>page.evaluate(inspectIronspineAward,item)).toMatchObject({item:['LT170'],stored:[],status:'Completed',instability:4});
 const saved=await page.evaluate(()=>buildSaveFile('Paid Q032 Regulator'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready());
 await page.evaluate(payload=>{lobbyClose();applyLoadedSave(payload)},saved);
 expect(await page.evaluate(inspectIronspineAward,item)).toMatchObject({item:['LT170'],stored:[],status:'Completed',instability:4});
 await page.evaluate(()=>{
  // Continue with the earned Regulator at the actual Forge Node site in a Q033 checkpoint.
  const earned=structuredClone(g.partyQuestItems);
  init('Q033',['Aldric','Lyra']);g.partyQuestItems=earned;
  g.tiles['-1,0']=g.tiles['0,0'];
  const [forge]=g.pool.splice(g.pool.findIndex(tile=>tile.id==='L115'),1);
  g.tiles['0,0']={...forge,visited:true,revealed:true,revealResolved:true,enemies:[]};
  const boss=encounterEnemy320('E066');boss.enemyId='E066';g.tiles['0,0'].enemies.push(boss);
  g.actions=3;g.activeHero='Aldric';g.round=4;g.phase='Hero Phase';lobbyClose();render();
 });
 const interact=page.locator('#questObjectivePanel').getByRole('button',{name:/Quest Interaction/});
 const before=await page.evaluate(()=>[g.hp,g.lyra.hp]);
 await interact.click();
 expect(await page.evaluate(()=>[g.hp,g.lyra.hp,g.actions])).toEqual([...before,2]);
 await interact.click();
 expect(await page.evaluate(()=>g.tiles['-1,0'].enemies.map(enemy=>enemy.enemyId))).toEqual(['E061']);
 await interact.click();
 expect(await page.evaluate(()=>[g.hp,g.lyra.hp,g.actions])).toEqual([...before.map(hp=>hp-1),0]);
 expect(await page.evaluate(()=>g.partyQuestItems)).toEqual(['LT170']);
});

test('Worldforge Master Key: earn LT171 in Q033, reveal Q035 Core at three sites, and take the paired Lift',async({page})=>{
 await open(page);
 await page.evaluate(prepareIronspineQuest,{quest:'Q033',event:'WE011',site:'L115',enemy:'E066'});
 const item={quest:'Q033',id:'LT171'};
 expect(await page.evaluate(inspectIronspineAward,item)).toMatchObject({item:[],stored:[],status:'Available'});
 await page.locator('#questObjectivePanel').getByRole('button',{name:/Quest Interaction/}).click();
 expect(await page.evaluate(()=>[g.actions,g.campaign.c34Quest.objectives['L115#3'].hp])).toEqual([2,0]);
 expect(await page.evaluate(inspectIronspineAward,item)).toMatchObject({item:[],status:'Available'});
 await page.locator('#attack').click();
 await expect.poll(()=>page.evaluate(inspectIronspineAward,item)).toMatchObject({item:['LT171'],stored:[],status:'Completed'});
 const reward=await page.evaluate(()=>buildSaveFile('Earned Worldforge Master Key'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready());
 await page.evaluate(payload=>{lobbyClose();applyLoadedSave(payload)},reward);
 expect(await page.evaluate(inspectIronspineAward,item)).toMatchObject({item:['LT171'],stored:[],status:'Completed'});
 const gate=await page.evaluate(()=>{
  // Carry the earned item into a Q035 checkpoint at a revealed Ancient Lift.
  const earned=structuredClone(g.partyQuestItems);
  init('Q035',['Aldric','Lyra']);
  for(const [index,id] of ['L117','L118'].entries()){
   const [location]=g.pool.splice(g.pool.findIndex(tile=>tile.id===id),1);
   g.tiles['0,'+(index+1)]={...location,enemies:[],visited:true,revealed:true,revealResolved:true};
  }
  g.tiles['0,0'].enemies=[];
  g.hero.y=g.lyra.y=2;g.actions=3;g.activeHero='Aldric';g.round=4;g.phase='Hero Phase';
  g.pool=g.pool.filter(tile=>['L122','L123'].includes(tile.id));
  const core=g.pool.find(tile=>tile.id==='L122');
  const without=legal(core,heroPos('Aldric')).length;
  g.partyQuestItems=earned;
  const withKey=legal(core,heroPos('Aldric')).length;
  lobbyClose();render();
  return {without,withKey,count:ascLocationQuestRules33627.q035RevealedRoute(g).length};
 });
 expect(gate).toMatchObject({without:0,count:3});
 expect(gate.withKey).toBeGreaterThan(0);
 await page.locator('#explore').click();
 await expect(page.locator('#locName')).toContainText('L122');
 await page.locator('#placements').getByRole('button',{name:/Place S · rotate/}).first().click();
 expect(await page.evaluate(()=>ascLocationQuestRules33627.q035LocationAvailable(g,'L123'))).toBe(false);
 const coreLift=page.locator('#questObjectivePanel');
 await coreLift.getByLabel('Core Lift ally').selectOption('Lyra');
 await coreLift.getByLabel('Core Lift destination').selectOption('0,3');
 const before=await page.evaluate(()=>[g.actions,g.lyra.actions]);
 await page.evaluate(()=>{window.priorIronspineRandom=Math.random;Math.random=()=>0.45;});
 await coreLift.getByRole('button',{name:'Use Core Lift · 1 Action',exact:true}).click();
 await page.evaluate(()=>{Math.random=window.priorIronspineRandom;});
 await page.getByRole('button',{name:'Keep Q035 PURSUIT roll: 3',exact:true}).click();
 const completed=await page.evaluate(()=>({positions:[g.hero.y,g.lyra.y],actions:[g.actions,g.lyra.actions],items:g.partyQuestItems,
  reached:ascLocationQuestRules33627.q035LocationAvailable(g,'L123'),used:g.enemyRules1074.q035CoreLift}));
 expect(completed).toMatchObject({positions:[3,3],actions:[before[0]-1,before[1]],items:['LT171'],reached:true,used:{hero:'Aldric',ally:'Lyra',toKey:'0,3'}});
 const save=await page.evaluate(()=>buildSaveFile('Used Worldforge Core Lift'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready());
 await page.evaluate(payload=>{lobbyClose();applyLoadedSave(payload)},save);
 expect(await page.evaluate(()=>[g.hero.y,g.lyra.y,g.partyQuestItems,g.enemyRules1074.q035CoreLift,ascLocationQuestRules33627.q035LocationAvailable(g,'L123')]))
  .toEqual([3,3,['LT171'],completed.used,true]);
});

test('Quest transition: Q036 solo opens with its Regulator-damaged Ward and preserves it through save and reload',async({page})=>{
 await open(page);
 await page.evaluate(source=>{init('Q001',['Rowan']);(0,eval)('('+source+')')();lobbyClose();render()},prepareMountainHeart.toString());
 const expected={...MOUNTAIN_HEART_OPENING,instability:4,wards:[mountainWard(0,1),mountainWard(1,2)],
  enemies:[{id:'E063',hp:14,max:14},forgeLord],items:['LT170'],lootDeck:['LT001','LT002','LT003'],healingPotions:{Rowan:1}};
 await beginMountainHeart(page);
 await expect.poll(()=>page.evaluate(inspectMountainHeart)).toEqual(expected);
 const saved=await page.evaluate(()=>buildSaveFile('Mountain Heart — Q036'));
 // Old saves serialized this flag but could not retain the HP setter.
 saved.state.game.tiles['0,0'].enemies.find(enemy=>enemy.enemyId==='E067').__c34Protected=true;
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready());
 await page.evaluate(payload=>{lobbyClose();applyLoadedSave(payload)},saved);
 await expect.poll(()=>page.evaluate(inspectMountainHeart)).toEqual(expected);
 expect(await page.evaluate(()=>typeof Object.getOwnPropertyDescriptor(g.tiles['0,0'].enemies.find(enemy=>enemy.enemyId==='E067'),'hp').set)).toBe('function');
 const actions=await page.evaluate(()=>heroActionCount('Rowan'));
 await page.locator('#questObjectivePanel').getByRole('button',{name:/Quest Interaction/}).click();
 await expect.poll(()=>page.evaluate(inspectMountainHeart)).toEqual({...expected,wards:[mountainWard(0,0),mountainWard(1,2)]});
 expect(await page.evaluate(()=>heroActionCount('Rowan'))).toBe(actions-1);
});

test('Quest transition: Q036 room persists the Mountain Heart opening and earned finale aid',async({browser})=>{
 const connected=await room(browser,2,{fromDisk:true,orderedJoin:true,prepare:prepareMountainHeart});
 const [host,peer]=connected.pages;
 try{
  const initial=await canonical(host);
  expect(initial.campaign).toMatchObject({currentQuest:'Q035',c3Instability:8,c3FastDescent:true,c3SavedFacilities:{L089:true,L093:true}});
  expect(await host.evaluate(()=>ascendancePartyLobby32759().players.find(player=>player.hero==='Rowan')?.isHost)).toBe(true);
  const expected={...MOUNTAIN_HEART_OPENING,instability:8,wards:[mountainWard(0,1),mountainWard(1,2),mountainWard(2,2)],
   enemies:[{id:'E064',hp:18,max:18},forgeLord],
   items:['LT170'],lootDeck:['LT001','LT003'],healingPotions:{Rowan:2,Lyra:1}};
  await beginMountainHeart(host);
  await host.waitForFunction(()=>ascQuestTransition33626.result(),null,{timeout:15000}).catch(async error=>{
   const detail=await host.evaluate(()=>({pending:ascQuestTransition33626.pending(),quest:g.campaign.currentQuest,log:g.adventureLog.slice(0,5)}));
   throw new Error(JSON.stringify(detail),{cause:error});
  });
  const result=await host.evaluate(()=>ascQuestTransition33626.result());
  expect(result.accepted,result.reason).toBe(true);
  for(const page of connected.pages)await expect.poll(()=>page.evaluate(inspectMountainHeart)).toEqual(expected);
  const committed=await canonical(host);
  expect(await host.evaluate(inspectMountainHeart,committed)).toEqual(expected);
  const openingIds=committed.tiles['0,0'].enemies.map(enemy=>enemy.roomEnemyId3301);
  expect(openingIds.every(Boolean)).toBe(true);
  expect(new Set(openingIds).size).toBe(expected.enemies.length);
  const persisted=JSON.parse(fs.readFileSync(path.join(server.dir,`${connected.code}.json`),'utf8')).state.game;
  expect(await host.evaluate(inspectMountainHeart,persisted)).toEqual(expected);
  expect(persisted.questTransitionAuthority33626).toEqual(committed.questTransitionAuthority33626);
  await peer.reload({waitUntil:'domcontentloaded'});
  await peer.waitForFunction(()=>window.ascQuestTransition33626?.ready());
  await peer.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Lyra');mpConnect()},connected.code);
  await peer.waitForFunction(()=>mpJoinReady&&document.body.dataset.ascAdventureActive==='1'&&g.campaign.currentQuest==='Q036');
  await expect.poll(()=>peer.evaluate(inspectMountainHeart)).toEqual(expected);
  expect(await peer.evaluate(()=>g.tiles['0,0'].enemies.map(enemy=>enemy.roomEnemyId3301))).toEqual(openingIds);
 }finally{await connected.close()}
});

function prepareMountainHeartDecision({wardHp=0,kingHp=0,emberCraft=false,crystalCraft=false,wardenCraft=false,archmageCraft=false}={}){
 const party=[...g.partyHeroes];
 init('Q036',party);
 const descent={event:'WE012',quest:'Q035',day:2,outcome:'Completed'};
 Object.assign(g.campaign,{instanceId32537:'mountain-heart-decision',masterworksDowntime1061:true,
  masterworksDowntimeAuthority1061:'mountain-heart-decision',currentQuest:'Q036',activeEvent:'WE012',day:3,downtime:false,
  questStatus:{Q034:'Available',Q035:'Completed',Q036:'Available'},lastQuestOutcome:descent,history:[descent],campaignEnded:false,
  afterQuestExplore32920:{active:false,quest:'Q035'},afterQuestExploreDismissed32920:{Q035:true},c3Instability:4});
 const count=party.length===1?2:3;
 const objectives=Object.fromEntries(Array.from({length:count},(_,index)=>[`L124#${index}`,{loc:'L124',hp:index===0?wardHp:0,max:2}]));
 g.campaign.c34Quest={id:'Q036',resolved:false,counters:{},flags:{transformed:true,heartforgedSurge:true,optional:{},revealed:{L124:true}},objectives};
 const king=encounterEnemy320('E068');
 Object.assign(king,{enemyId:'E068',hp:kingHp,armor:0});
 g.tiles['0,0'].enemies=[king];
 g.partyQuestItems=['LT170'];
 const legendaryRewards=party.length===1?['EQ008']:['EQ008','EQ027'];
 if(crystalCraft){
  if(g.equipmentDecks.Legendary.filter(id=>id==='EQ109').length!==1)throw Error('Fresh Q036 needs the one physical Crown of Resolve.');
  legendaryRewards.push('EQ109');
 }
 if(archmageCraft){
  if(g.equipmentDecks.Legendary.filter(id=>id==='EQ067').length!==1)throw Error('Fresh Q036 needs the one physical Archmage’s Staff.');
  legendaryRewards.push('EQ067');
 }
 g.equipmentDecks={...g.equipmentDecks,Legendary:legendaryRewards};
 for(const hero of party){g.xp[hero]=900;g.levels[hero]=4;g.inventory[hero]=[];}
 g.reputation=1;g.gold=37;g.round=10;g.phase='Hero Phase';
 g.questTransitionAuthority33626={version:'3.36.26',epoch:4,commands:{}};
 if(emberCraft||crystalCraft||archmageCraft){
  g.gold=400;
  g.lootDiscard=[];
  g.campaign.c3SavedFacilities={L089:true};
  g.campaign.professionMastery3280={Blacksmithing:10,Enchanting:10};
  g.campaign.factionReputation3342={};
  // Stage existing printed stock on Rowan. The Ember itself stays in the Loot Deck.
  const materials=archmageCraft?[['LT062',2],['LT066',1],['LT105',1]]
   :crystalCraft?[['LT100',2],['LT040',2],['LT098',1],['LT105',1],['LT068',1]]:[['LT100',2],['LT040',3]];
  for(const [id,quantity] of materials){
   for(let copy=0;copy<quantity;copy++){
    const index=g.lootDeck.indexOf(id);
    if(index<0)throw Error(`Fresh Q036 is missing a physical ${id}.`);
    g.lootDeck.splice(index,1);
   }
   addInventoryItem('Rowan',id,'loot',quantity);
  }
  for(const id of ['LT155','LT159'])if(g.lootDeck.filter(card=>card===id).length!==1)throw Error(`Fresh Q036 needs the one physical ${id}.`);
 }
 if(wardenCraft){
  g.campaign.history.unshift({quest:'Q025',event:'WE009',outcome:'Completed',day:1});
  g.campaign.questStatus.Q025='Completed';
  if(g.equipmentDecks.Epic.filter(id=>id==='EQ085').length!==1)throw Error('Expected the one Epic Warden’s Hide.');
  for(const [id,quantity] of [['LT082',2],['LT086',1]]){
   if(g.lootDeck.filter(card=>card===id).length!==2)throw Error('Incorrect printed stock for '+id);
   for(let copy=0;copy<quantity;copy++)g.lootDeck.splice(g.lootDeck.indexOf(id),1);
   addInventoryItem('Rowan',id,'loot',quantity);
  }
 }
}

function inspectMountainDecision(game=g){
 const c=game.campaign;
 return {choice:c.c3MountainHeartChoice??null,kharvek:c.c3KharvekFate??null,victory:c.c3CampaignVictory===true,
  unlocked:c.c3HeartwardensUnlocked===true,ended:c.campaignEnded===true,status:c.questStatus.Q036,last:c.lastQuestOutcome,
  history:(c.history||[]).filter(entry=>entry.quest==='Q036'&&entry.outcome==='Completed'),
  awards:Object.values(c.questRewardReceipts33622||{}).filter(receipt=>receipt.quest==='Q036'),
  xp:Object.fromEntries(game.partyHeroes.map(hero=>[hero,game.xp[hero]])),reputation:game.reputation,gold:game.gold,
  equipment:Object.fromEntries(game.partyHeroes.map(hero=>[hero,(game.inventory[hero]||[]).filter(item=>item.kind==='equipment').map(item=>item.id).sort()])),
  deck:game.equipmentDecks.Legendary,items:game.partyQuestItems};
}

function mountainChoice(page,choice){
 return page.getByRole('group',{name:'Mountain Heart choice'}).getByRole('button',{name:`${choice} the Mountain Heart`,exact:true});
}

async function seedSoloMountainDecision(page,state){
 await page.evaluate(({source,state})=>{init('Q001',['Rowan']);(0,eval)('('+source+')')(state);lobbyClose();render()},
  {source:prepareMountainHeartDecision.toString(),state});
}

function expectMountainDecision(after,before,choice){
 const xp=Object.fromEntries(Object.entries(before.xp).map(([hero,value])=>[hero,value+350]));
 expect(after).toMatchObject({choice,kharvek:'Defeated',victory:true,unlocked:true,ended:true,status:'Completed',
  last:{quest:'Q036',outcome:'Completed',day:3},history:[{quest:'Q036',event:'WE012',outcome:'Completed',day:3}],
  xp,reputation:before.reputation+3,gold:before.gold,deck:[],items:['LT170','LT172']});
 expect(after.items.filter(id=>id==='LT172')).toHaveLength(1);
 expect(after.awards).toHaveLength(1);
 const awarded=Object.values(after.equipment);
 expect(awarded.every(cards=>cards.length===1)).toBe(true);
 expect(awarded.flat().sort()).toEqual([...before.deck].sort());
}

const MOUNTAIN_DECISIONS=['Seal','Harmonize','Shatter'];

test('Quest transition: Q036 keeps the Mountain Heart choice closed until its Wards and Heartforged King are defeated',async({page})=>{
 await open(page);
 for(const state of [{wardHp:1,kingHp:18},{wardHp:1,kingHp:0},{wardHp:0,kingHp:1}]){
  await seedSoloMountainDecision(page,state);
  for(const choice of MOUNTAIN_DECISIONS)await expect(mountainChoice(page,choice)).toHaveCount(0);
  expect(await page.evaluate(inspectMountainDecision)).toMatchObject({choice:null,status:'Available',awards:[],history:[]});
 }
 await page.locator('#attack').click();
 for(const choice of MOUNTAIN_DECISIONS)await expect(mountainChoice(page,choice)).toBeVisible();
 expect(await page.evaluate(inspectMountainDecision)).toMatchObject({choice:null,status:'Available',awards:[],history:[],items:['LT170']});
});

for(const choice of MOUNTAIN_DECISIONS)test(`Quest transition: Q036 solo commits ${choice} once and restores the Mountain Heart decision`,async({page})=>{
 await open(page);
 await seedSoloMountainDecision(page,{});
 for(const available of MOUNTAIN_DECISIONS)await expect(mountainChoice(page,available)).toBeEnabled();
 const before=await page.evaluate(inspectMountainDecision);
 expect(before).toMatchObject({choice:null,status:'Available',history:[]});
 await mountainChoice(page,choice).click();
 await expect.poll(()=>page.evaluate(()=>g.campaign.c3MountainHeartChoice)).toBe(choice);
 const completed=await page.evaluate(inspectMountainDecision);
 expectMountainDecision(completed,before,choice);
 for(const option of MOUNTAIN_DECISIONS)await expect(mountainChoice(page,option)).toHaveCount(0);
 const saved=await page.evaluate(()=>buildSaveFile('Mountain Heart aftermath'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready());
 await page.evaluate(payload=>{lobbyClose();applyLoadedSave(payload)},saved);
 expect(await page.evaluate(inspectMountainDecision)).toEqual(completed);
 for(const option of MOUNTAIN_DECISIONS)await expect(mountainChoice(page,option)).toHaveCount(0);
});

test('Quest transition: Q036 room host chooses once with an authoritative reward preserved through replay and rejoin',async({browser})=>{
 const connected=await room(browser,2,{fromDisk:true,orderedJoin:true,prepare:prepareMountainHeartDecision});
 const [host,peer]=connected.pages;
 try{
  const original=await canonical(host);
  const before=await host.evaluate(inspectMountainDecision,original);
  expect(before).toMatchObject({choice:null,status:'Available',awards:[],history:[],xp:{Rowan:900,Lyra:900}});
  for(const choice of MOUNTAIN_DECISIONS)await expect(mountainChoice(host,choice)).toBeEnabled();
  await expect(peer.locator('#questObjectiveStatus').getByText('The room host chooses the Mountain Heart outcome.',{exact:true})).toBeVisible();
  for(const choice of MOUNTAIN_DECISIONS)await expect(mountainChoice(peer,choice)).toHaveCount(0);
  const rejectedAt=await peer.evaluate(()=>{
   const at=questPackets.length;
   mpSend('Q036_MOUNTAIN_HEART_CHOICE',{id:'peer-mountain-heart',choice:'Shatter',baseRevision:mpRoomRevision,
    campaignId:g.campaign.instanceId32537,questEpoch33626:g.questTransitionAuthority33626.epoch});
   return at;
  });
  const rejection=await peer.waitForFunction(at=>questPackets.slice(at).find(packet=>packet.type==='Q036_MOUNTAIN_HEART_CHOICE_REJECTED'&&packet.data?.id==='peer-mountain-heart')?.data,rejectedAt);
  const rejected=await rejection.jsonValue();
  expect(rejected.reason||rejected.error).toMatch(/host/i);
  expect(await host.evaluate(inspectMountainDecision,await canonical(host))).toEqual(before);
  const selectedAt=await host.evaluate(()=>{
   const send=mpSend;
   mpSend=function(type,data){
    if(type==='Q036_MOUNTAIN_HEART_CHOICE')window.mountainChoiceCommand=structuredClone(data);
    return send.apply(this,arguments);
   };
   return questPackets.length;
  });
  await mountainChoice(host,'Harmonize').click();
  await host.waitForFunction(at=>questPackets.slice(at).some(packet=>packet.type==='Q036_MOUNTAIN_HEART_CHOICE_ACK'),selectedAt);
  const canonicalAfter=await canonical(host);
  const completed=await host.evaluate(inspectMountainDecision,canonicalAfter);
  expectMountainDecision(completed,before,'Harmonize');
  expect(completed.awards[0]).toMatchObject({quest:'Q036',xpByHero:{Rowan:350,Lyra:350},reputation:3,questItems:['LT172']});
  await expect.poll(()=>peer.evaluate(inspectMountainDecision)).toEqual(completed);
  const replayAt=await host.evaluate(()=>{const at=questPackets.length;mpSend('Q036_MOUNTAIN_HEART_CHOICE',mountainChoiceCommand);return at});
  await host.waitForFunction(at=>questPackets.slice(at).some(packet=>packet.type==='Q036_MOUNTAIN_HEART_CHOICE_ACK'&&packet.data?.duplicate),replayAt);
  const persisted=JSON.parse(fs.readFileSync(path.join(server.dir,`${connected.code}.json`),'utf8')).state.game;
  expect(await host.evaluate(inspectMountainDecision,persisted)).toEqual(completed);
  await peer.reload({waitUntil:'domcontentloaded'});
  await peer.waitForFunction(()=>window.ascQuestTransition33626?.ready());
  await peer.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Lyra');mpConnect()},connected.code);
  await peer.waitForFunction(()=>mpJoinReady&&document.body.dataset.ascAdventureActive==='1'&&g.campaign.currentQuest==='Q036');
  await expect.poll(()=>peer.evaluate(inspectMountainDecision)).toEqual(completed);
  expect(await host.evaluate(inspectMountainDecision,await canonical(host))).toEqual(completed);
 }finally{await connected.close()}
});

function inspectEmberForge(game=g){
 const count=(rows,id)=>(rows||[]).reduce((total,row)=>total+(typeof row==='string'?Number(row===id):row?.id===id?Number(row.qty??1):0),0);
 const inventory=Object.fromEntries(game.partyHeroes.map(hero=>[hero,Object.fromEntries(['LT100','LT040','LT068','LT098','LT105','LT155','LT159','EQ020','EQ109'].map(id=>[id,count(game.inventory[hero],id)]))]));
 const c=game.campaign;
 return {inventory,emberStock:count(game.lootDeck,'LT155'),crystalStock:count(game.lootDeck,'LT159'),
  crownStock:count(game.equipmentDecks.Legendary,'EQ109'),discard:game.lootDiscard,items:game.partyQuestItems,
  gold:game.gold,status:c.questStatus.Q036,choice:c.c3MountainHeartChoice??null,
  awards:Object.values(c.questRewardReceipts33622||{}).filter(receipt=>receipt.quest==='Q036'),
  position:{x:game.heroRuntimeStates.Rowan.x,y:game.heroRuntimeStates.Rowan.y},actions:game.heroRuntimeStates.Rowan.actions};
}

async function earnMountainEmber(page,crystalCraft=false){
 const option=mountainChoice(page,'Harmonize');
 const before=await page.evaluate(inspectEmberForge);
 const materials={LT100:2,LT040:crystalCraft?2:3,LT068:crystalCraft?1:0,LT098:crystalCraft?1:0,LT105:crystalCraft?1:0};
 expect(before).toMatchObject({emberStock:1,crystalStock:1,crownStock:crystalCraft?1:0,status:'Available',choice:null,items:['LT170'],gold:400,awards:[],
  inventory:{Rowan:{...materials,LT155:0,LT159:0,EQ020:0,EQ109:0}}});
 await expect(option).toHaveCount(0);
 const attack=await page.evaluate(()=>mpMode==='remote'&&mpRoom?{at:questPackets.length,
  target:Object.values(g.tiles).flatMap(tile=>tile.enemies||[]).find(enemy=>ascEnemyWorld1074.enemyId(enemy)==='E068')?.roomEnemyId3301}:null);
 await page.locator('#attack').click();
 if(attack){
  expect(attack.target).toBeTruthy();
  await page.waitForFunction(({at,target})=>questPackets.slice(at).some(packet=>packet.type==='COMBAT_COMMAND_ACK'&&
   packet.data.applied?.some(hit=>hit.enemyId===target&&hit.hpAfter===0)),attack,{timeout:12000});
 }
 for(let attempt=0;attempt<2;attempt++){
  await expect(option).toBeEnabled({timeout:12000});
  const at=await page.evaluate(()=>questPackets.length);
  await option.click();
  if(!attack)break;
  const receipt=await page.waitForFunction(at=>questPackets.slice(at).find(packet=>
   ['Q036_MOUNTAIN_HEART_CHOICE_ACK','Q036_MOUNTAIN_HEART_CHOICE_REJECTED'].includes(packet.type)),at);
  const packet=await receipt.jsonValue();
  if(packet.type==='Q036_MOUNTAIN_HEART_CHOICE_ACK')break;
  if(attempt||!/^(The room changed\.|Finish the current action and outstanding prompts)/.test(packet.data.reason||''))
   throw new Error(packet.data.reason||'The room rejected Harmonize.');
  // The stale click was rejected. Continue only after the game's own refresh returns
  // the current room and turn state, then explicitly choose the named option again.
  await page.waitForFunction(at=>{
   const received=questPackets.slice(at);
   const rejection=received.findIndex(packet=>packet.type==='Q036_MOUNTAIN_HEART_CHOICE_REJECTED');
   const refreshed=received.slice(rejection+1);
   return refreshed.some(packet=>packet.type==='ROOM_STATE')&&refreshed.some(packet=>packet.type==='TURN_STATE');
  },at);
 }
 await expect.poll(()=>page.evaluate(()=>g.campaign.c3MountainHeartChoice)).toBe('Harmonize').catch(async error=>{
  const replies=await page.evaluate(()=>questPackets.filter(packet=>packet.type.startsWith('Q036_MOUNTAIN_HEART_CHOICE'))
   .map(packet=>({type:packet.type,reason:packet.data?.reason})));
  throw new Error(`The Mountain Heart choice did not settle. Replies: ${JSON.stringify(replies)}`,{cause:error});
 });
 await expect(page.locator('#lootNotice')).toContainText('Eternal Forge Ember and Crystal of Creation');
 await expect(page.locator('#lootNotice')).toContainText('Rowan Greenward received these for completing Heart of the Mountain.');
 const awarded=await page.evaluate(inspectEmberForge);
 expect(awarded).toMatchObject({emberStock:0,crystalStock:0,crownStock:crystalCraft?1:0,gold:400,status:'Completed',choice:'Harmonize',items:['LT170','LT172'],
  inventory:{Rowan:{...materials,LT155:1,LT159:1,EQ020:0,EQ109:0}}});
 expect(awarded.awards).toHaveLength(1);
 expect(awarded.awards[0]).toMatchObject({quest:'Q036',source:'mountain-heart-choice',choiceActor:'Rowan',questItems:['LT172'],
  mountainHeartEmber1061:{itemId:'LT155',status:'awarded',hero:'Rowan'},
  mountainHeartCrystal1061:{itemId:'LT159',status:'awarded',hero:'Rowan'}});
 for(const id of ['LT155','LT159'])expect(Object.values(awarded.inventory).reduce((total,items)=>total+items[id],0)).toBe(1);
 await expect(option).toHaveCount(0);
 return awarded;
}

async function openMountainLegendaryForge(page){
 await page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}).click();
 await page.locator('#invTabDowntime').click();
 const activity=page.locator('[data-downtime-hero33622="Rowan"]');
 await activity.getByRole('button',{name:'Craft',exact:true}).click();
 await expect(activity).toContainText('Chosen: Craft');
 await page.locator('#invTabCrafting').click();
 await page.locator('#legendaryForgeVisit1061').click();
 await expect(page.locator('#craftLocation')).toHaveText('Rowan · High Forge · Legendary Forge');
}

async function craftWorldsplitter(page,before){
 await openMountainLegendaryForge(page);
 await page.locator('#craftSearch').fill('CR107');
 const recipe=page.locator('#craftingList .craftRecipe').filter({hasText:'CR107 — Worldsplitter'});
 for(const material of ['Dwarven Steel Bar x2','Obsidian Chunk x3','Eternal Forge Ember x1'])await expect(recipe).toContainText(material);
 const button=recipe.getByRole('button',{name:'Craft',exact:true});
 await expect(button).toBeEnabled();await button.click();
 const crafted={...before,gold:105,discard:['LT100','LT100','LT040','LT040','LT040','LT155'],
  inventory:{...before.inventory,Rowan:{...before.inventory.Rowan,LT100:0,LT040:0,LT155:0,EQ020:1}}};
 await expect.poll(()=>page.evaluate(inspectEmberForge)).toEqual(crafted);
 await expect(button).toBeDisabled();
 return crafted;
}

function prepareMorningstarForge({restoredRoom=false}={}){
 const party=restoredRoom?['Aldric','Lyra']:['Aldric'];
 const quest=restoredRoom?'Q030':'Q031',event=restoredRoom?'WE010':'WE011';
 init(quest,party);
 lobbySetMultiplayerControls('local','SACRED-MORNINGSTAR','Aldric');
 lobbyClose();
 g.campaign.instanceId32537='morningstar-sacred-forge-'+(restoredRoom?'room':'solo');
 if(!ascMasterworksDowntimeCapability1061.activateFresh(g))throw Error('Expected a fresh Masterworks campaign.');
 const outcome={quest,event,day:1,outcome:'Completed'};
 Object.assign(g.campaign,{currentQuest:quest,activeEvent:event,day:2,downtime:true,campaignEnded:false,
  questStatus:{[quest]:'Completed',Q032:'Available',Q033:'Available'},history:[outcome],lastQuestOutcome:outcome,
  professionMastery3280:{Blacksmithing:4},factionReputation3342:{},afterQuestExplore32920:{active:false},
  afterQuestExploreDismissed32920:{[quest]:true}});
 g.campaign.c34Quest.resolved=true;
 g.tiles['0,0'].enemies=[];
 if(restoredRoom){
  const revealed=id=>({...structuredClone(LOCS.find(tile=>tile.id===id)),revealed:true,visited:true,revealResolved:true,enemies:[]});
  g.tiles={'0,0':revealed('L105'),'1,0':revealed('L107')};
  g.pool=g.pool.filter(tile=>tile.id!=='L107');
  g.round=10;
 }
 g.hero={x:0,y:0};
 g.actions=3;
 g.gold=180;
 g.lootDiscard=[];
 for(const [id,quantity] of [['LT039',3],['LT070',1],['LT068',1]]){
  for(let copy=0;copy<quantity;copy++){
   const index=g.lootDeck.indexOf(id);
   if(index<0)throw Error('Missing the printed physical '+id);
   g.lootDeck.splice(index,1);
  }
  addInventoryItem('Aldric',id,'loot',quantity);
 }
 if(g.equipmentDecks.Rare.filter(id=>id==='EQ024').length!==1||
    party.some(hero=>g.inventory[hero].some(row=>row.id==='EQ024')))throw Error('Expected one stocked, unowned Morningstar.');
 render();
}

function morningstarCraftView(game=g){
 const campaign=game.campaign;
 const held=id=>(game.inventory.Aldric||[]).filter(row=>row.id===id).reduce((count,row)=>count+Number(row.qty),0);
 return {quest:campaign.currentQuest,status:campaign.questStatus[campaign.currentQuest],instance:campaign.instanceId32537,
  position:game.hero,downtime:campaign.downtime,discovery:game.firstVisitCampaign1063?.sacredForge===true,
  gold:game.gold,actions:game.actions,discard:game.lootDiscard,lootDeck:game.lootDeck,Rare:game.equipmentDecks.Rare,
  materials:{LT039:held('LT039'),LT070:held('LT070'),LT068:held('LT068')},
  crafted:(game.inventory.Aldric||[]).filter(row=>row.id==='EQ024')};
}

async function openMorningstarCrafting(page){
 await page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}).click();
 await page.locator('#invTabDowntime').click();
 const activity=page.locator('[data-downtime-hero33622="Aldric"]');
 if(!((await activity.textContent())||'').includes('Chosen: Craft'))await activity.getByRole('button',{name:'Craft',exact:true}).click();
 await expect(activity).toContainText('Chosen: Craft');
 await page.locator('#invTabCrafting').click();
 await page.locator('#craftSearch').fill('CR025');
 const row=page.locator('#craftingList .craftRecipe').filter({hasText:'CR025 — Blessed Morningstar'});
 return {row,button:row.getByRole('button',{name:'Craft',exact:true})};
}

async function earnMorningstar(page,before){
 const {row,button}=await openMorningstarCrafting(page);
 await expect(row.locator('.craftMeta')).toContainText('Tier III · Downtime · 95 Gold · Tool: Sacred Forge');
 for(const material of ['Steel Ingot x2','Blessed Silver x1','Spirit Essence x1'])await expect(row).toContainText(material);
 await expect(button).toBeDisabled();
 const visit=page.getByRole('button',{name:'Visit Sacred Forge',exact:true});
 await visit.click();
 await expect(page.locator('#craftLocation')).toHaveText('Aldric · Forge-Shrine · Sacred Forge');
 await expect(button).toBeEnabled();
 await button.click();
 const paid={...before,gold:before.gold-95,discard:[...before.discard,'LT039','LT039','LT070','LT068'],
  Rare:before.Rare.filter(id=>id!=='EQ024'),materials:{LT039:1,LT070:0,LT068:0},
  crafted:[{key:'equipment:EQ024',kind:'equipment',id:'EQ024',qty:1}]};
 await expect.poll(()=>page.evaluate(morningstarCraftView)).toEqual(paid);
 await expect(button).toBeDisabled();
 return paid;
}

test('CR025 solo discovers Forge-Shrine, pays the Sacred Forge and reopens the stocked Blessed Morningstar',async({page})=>{
 test.setTimeout(65000);
 await open(page);
 await page.waitForFunction(()=>window.ascDowntime33622&&window.ascFirstVisitRuntime1061?.ready());
 await page.evaluate(prepareMorningstarForge,{});
 const earliest=await page.evaluate(morningstarCraftView);
 expect(earliest).toMatchObject({quest:'Q031',status:'Completed',downtime:true,discovery:false,gold:180,
  materials:{LT039:3,LT070:1,LT068:1},crafted:[]});
 const locked=await openMorningstarCrafting(page);
 await expect(locked.button).toBeDisabled();
 await expect(page.locator('#sacredForgeVisit1061')).toBeHidden();
 await page.locator('#inventoryOverlay').getByRole('button',{name:'Close',exact:true}).click();

 await page.locator('#worldMapTopBtn3342').click();
 const map=page.locator('#worldMapOverlay3342');
 await map.locator('.wmRegion3342[data-region="ironspine"]').click();
 await map.getByRole('button',{name:'Available Quests',exact:true}).click();
 await map.locator('[data-q="Q032"]').click();
 await page.locator('#questNarrativeBegin3341').click();
 const cinematic=page.locator('#questCinematics1059');
 if(await cinematic.isVisible()){
  const skip=cinematic.getByRole('button',{name:/Continue to objectives|Skip cinematic/});
  if(await skip.isVisible())await skip.click();
  await cinematic.getByRole('button',{name:'Begin Quest',exact:true}).click();
 }
 await expect.poll(()=>page.evaluate(morningstarCraftView)).toMatchObject({quest:'Q032',downtime:false,discovery:true});
 expect(await page.evaluate(()=>g.tiles['0,0'].id)).toBe('L107');

 // Resume the already discovered Q032 at one remaining authored Tone.
 await page.evaluate(()=>{
  const room=structuredClone(g.pool.find(tile=>tile.id==='L113'));
  const tones=Object.values(g.campaign.c34Quest.objectives);
  if(!room||!tones.every(row=>row.loc==='L113'&&row.hp>0))throw Error('Missing the printed Resonance Chamber objectives.');
  g.tiles['1,0']={...room,revealed:true,visited:true,revealResolved:true,enemies:[]};
  g.pool=g.pool.filter(tile=>tile.id!=='L113');g.hero={x:1,y:0};g.actions=3;
  tones.slice(0,-1).forEach(row=>{row.hp=0;});
  render();
 });
 await page.locator('#questObjectiveStatus').getByRole('button',{name:'Quest Interaction · 1 Action',exact:true}).click();
 await page.locator('#partyResourcesPanel1058').getByRole('button',{name:/^Keep Q032 TONE roll: [1-6]$/}).click();
 await expect.poll(()=>page.evaluate(morningstarCraftView)).toMatchObject({quest:'Q032',status:'Completed',discovery:true});
 if(!(await page.evaluate(morningstarCraftView)).downtime)await page.getByRole('button',{name:/^Proceed to Downtime/}).click();
 const before=await page.evaluate(morningstarCraftView);
 const paid=await earnMorningstar(page,before);
 const save=await page.evaluate(()=>buildSaveFile('Blessed Morningstar from the discovered Sacred Forge'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascDowntime33622&&window.ascFirstVisitRuntime1061?.ready());
 await page.evaluate(payload=>{applyLoadedSave(payload);lobbyClose();},save);
 await expect.poll(()=>page.evaluate(morningstarCraftView)).toEqual(paid);
});

test('CR025 room uses the restored Shrine visit and keeps one paid Blessed Morningstar after replay and rejoin',async({browser})=>{
 test.setTimeout(70000);
 const connected=await room(browser,2,{hostHero:'Aldric',fromDisk:true,orderedJoin:true,
  prepare:prepareMorningstarForge,prepareArgs:{restoredRoom:true}});
 const [host,peer]=connected.pages;
 try{
  const original=morningstarCraftView(await canonical(host));
  expect(original).toMatchObject({quest:'Q030',downtime:true,discovery:true,gold:180,actions:0,
   materials:{LT039:3,LT070:1,LT068:1},crafted:[]});
  await host.evaluate(()=>{
   const send=mpSend;
   mpSend=function(type,data){
    if(type==='DOWNTIME_COMMAND'&&data.recipeId==='CR025')window.morningstarCommand=structuredClone(data);
    return send.apply(this,arguments);
   };
  });
  const paid=await earnMorningstar(host,original);
  expect(await host.evaluate(()=>morningstarCommand)).toMatchObject({hero:'Aldric',op:'CRAFT_RECIPE',recipeId:'CR025',craftSite:'L107'});
  await expect.poll(()=>peer.evaluate(morningstarCraftView)).toEqual(paid);
  const replayAt=await host.evaluate(()=>{const at=questPackets.length;mpSend('DOWNTIME_COMMAND',morningstarCommand);return at;});
  await host.waitForFunction(at=>questPackets.slice(at).some(packet=>packet.type==='DOWNTIME_COMMAND_ACK'&&packet.data?.duplicate),replayAt);
  expect(morningstarCraftView(await canonical(host))).toEqual(paid);
  await peer.reload({waitUntil:'domcontentloaded'});
  await peer.waitForFunction(()=>window.ascQuestTransition33626?.ready());
  await peer.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Lyra');mpConnect()},connected.code);
  await peer.waitForFunction(()=>mpJoinReady&&document.body.dataset.ascAdventureActive==='1'&&g.campaign.currentQuest==='Q030');
  await peer.evaluate(recordQuestPackets);
  expect(morningstarCraftView(await canonical(peer))).toEqual(paid);
  const saved=JSON.parse(fs.readFileSync(path.join(server.dir,connected.code+'.json'),'utf8')).state.game;
  expect(morningstarCraftView(saved)).toEqual(paid);
 }finally{await connected.close()}
});

test('CR080 solo crafts one stocked Phoenix Ash at Eldergrove and keeps it after reloading',async({page},info)=>{
 await open(page);
 await page.evaluate(()=>{
  init('Q037',['Aldric']);
  lobbySetMultiplayerControls('local','ELDERGROVE-ALCHEMY','Aldric');lobbyClose();
  const site=g.tiles['0,0'];
  if(site?.id!=='L125')throw Error('Q037 did not start at Eldergrove.');
  Object.assign(site,{revealed:true,visited:true,revealResolved:true,enemies:[]});
  const outcome={quest:'Q037',event:'WE013',day:1,outcome:'Completed'};
  Object.assign(g.campaign,{day:2,downtime:true,lastQuestOutcome:outcome,history:[outcome],
   professionMastery3280:{Alchemy:7},afterQuestExplore32920:{active:false},afterQuestExploreDismissed32920:{Q037:true}});
  g.campaign.questStatus.Q037='Completed';
  g.gold=150;g.actions=2;
  for(const id of ['LT059','LT059','LT068','LT068','LT067','LT103']){
   const index=g.lootDeck.indexOf(id);
   if(index<0)throw Error('Missing a physical recipe card '+id);
   g.lootDeck.splice(index,1);addInventoryItem('Aldric',id,'loot',1);
  }
  render();
 });
 const view=()=>page.evaluate(()=>({location:g.tiles['0,0'].id,gold:g.gold,actions:g.actions,
  stock:g.lootDeck.filter(id=>id==='LT030').length,discard:g.lootDiscard.slice(-6),
  held:Object.fromEntries(['LT030','LT059','LT068','LT067','LT103'].map(id=>[id,countInventoryItem('Aldric',id)]))}));
 const before=await view();
 expect(before).toMatchObject({location:'L125',gold:150,actions:2,held:{LT030:0,LT059:2,LT068:2,LT067:1,LT103:1}});
 expect(before.stock).toBeGreaterThan(0);
 const arrival=page.locator('#firstVisitDialog1061[data-first-visit-feature1061="L125"]');
 await arrival.getByRole('button',{name:'Decline this feature',exact:true}).click();
 await page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}).click();
 await page.locator('#invTabDowntime').click();
 await page.locator('[data-downtime-hero33622="Aldric"]').getByRole('button',{name:'Craft',exact:true}).click();
 await page.locator('#invTabCrafting').click();
 await page.locator('#craftSearch').fill('CR080');
 const recipe=page.locator('#craftingList .craftRecipe').filter({hasText:'CR080 — Phoenix Ash'});
 await expect(recipe).toContainText('80 Gold · Tool: Arcane Alchemy Lab');
 await recipe.getByRole('button',{name:'Craft',exact:true}).click();
 const paid={...before,gold:70,stock:before.stock-1,discard:['LT059','LT059','LT068','LT068','LT067','LT103'],
  held:{LT030:1,LT059:0,LT068:0,LT067:0,LT103:0}};
 await expect.poll(view).toEqual(paid);
 const save=await page.evaluate(()=>buildSaveFile('Eldergrove Phoenix Ash'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascDowntime33622&&window.ascFirstVisitRuntime1061?.ready());
 await page.evaluate(save=>{applyLoadedSave(save);lobbyClose()},save);
 await expect.poll(view).toEqual(paid);
 await info.attach('cr080-eldergrove-craft',{contentType:'application/json',body:JSON.stringify({before,paid,reloaded:await view()})});
});

test('Quest transition: Q036 solo awards a stocked Eternal Forge Ember and spends it at the Legendary Forge',async({page})=>{
 await open(page);
 await seedSoloMountainDecision(page,{kingHp:1,emberCraft:true});
 const awarded=await earnMountainEmber(page);
 const crafted=await craftWorldsplitter(page,awarded);
 const saved=await page.evaluate(()=>buildSaveFile('Earned Eternal Forge Ember'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready());
 await page.evaluate(payload=>{lobbyClose();applyLoadedSave(payload)},saved);
 expect(await page.evaluate(inspectEmberForge)).toEqual(crafted);
 await expect(mountainChoice(page,'Harmonize')).toHaveCount(0);
});

async function openSavedCampaignTrophy(page,name,recipeId){
 const saved=await page.evaluate(name=>buildSaveFile(name),name);
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready()&&window.ascDowntime33622);
 await page.evaluate(save=>{applyLoadedSave(save);lobbyClose()},saved);
 await page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}).click();
 await page.locator('#invTabInventory').click();
 const trophy=page.locator('#campaignTrophyList1061').getByRole('button',{name,exact:true});
 await expect(trophy).toHaveCount(1);
 await trophy.click();
 const dialog=page.locator('#craftingTreeDialog1061');
 await expect(dialog.getByRole('heading',{name,exact:true})).toBeVisible();
 const branch=dialog.locator(`[data-crafting-tree-branch="${recipeId}"][data-crafting-tree-preferred="true"]`);
 await expect(branch).toBeVisible();
 return branch;
}

for(const {id,carried,recipeName,product,craftTime,ingredients} of [
 {id:'CR191',carried:'Phoenix Heart',recipeName:'Phoenix Heart Reliquary',product:'Phoenix Heart Reliquary',craftTime:8,
  ingredients:[['LT157','Phoenix Heart',1],['LT070','Blessed Silver',2],['LT103','Ruby Gemstone',1]]},
 {id:'CR192',carried:'Codex',recipeName:'Codex Protective Binding',product:'Protected Codex of Eternity',craftTime:7,
  ingredients:[['LT158','Codex of Eternity',1],['LT106','Fine Silk',2],['LT070','Blessed Silver',1]]},
])test(`${id} forges the carried ${carried} after Q036 and opens its saved crafting tree`,async({page},info)=>{
 await open(page);
 await seedSoloMountainDecision(page,{kingHp:1,emberCraft:true});
 await page.evaluate(materials=>{
  for(const [id,,qty] of materials){
   for(let copy=0;copy<qty;copy++){
    const index=g.lootDeck.indexOf(id);
    if(index<0)throw Error(`Expected ${qty} printed copies of ${id} to stage the held ingredients.`);
    g.lootDeck.splice(index,1);
   }
   g.inventory.Rowan.push({key:`loot:${id}`,kind:'loot',id,qty});
  }
 },ingredients);
 await earnMountainEmber(page);
 const read=()=>page.evaluate(({recipeId,materials})=>{
  return {held:materials.map(id=>g.inventory.Rowan.filter(row=>row.id===id).reduce((sum,row)=>sum+row.qty,0)),
   spent:g.lootDiscard.filter(id=>materials.includes(id)),gold:g.gold,actions:runtimeHeroState('Rowan').actions,
   origin:heroPos('Rowan'),stock:g.lootDeck,awards:g.campaign.questRewardReceipts33622,
   ember:countInventoryItem('Rowan','LT155'),trophy:g.craftedSpecials?.filter(record=>record.recipeId===recipeId)||[]};
 },{recipeId:id,materials:ingredients.map(([id])=>id)});
 const before=await read();
 expect(before).toMatchObject({held:[1,2,1],spent:[],ember:1,trophy:[]});
 await openMountainLegendaryForge(page);
 await page.locator('#craftSearch').fill(id);
 const recipe=page.locator('#craftingList .craftRecipe').filter({hasText:`${id} — ${recipeName}`});
 for(const material of [...ingredients.map(([,name,qty])=>`${name} x${qty}`),'0 Gold','Legendary Forge'])
  await expect(recipe).toContainText(material);
 const craft=recipe.getByRole('button',{name:'Craft',exact:true});
 await craft.click();
 const expected={...before,held:[0,0,0],spent:ingredients.flatMap(([id,,qty])=>Array(qty).fill(id)),
  trophy:[{recipeId:id,resultId:'Legendary Treasure',name:product,owner:'Rowan',at:expect.any(String)}]};
 await expect.poll(read).toEqual(expected);
 await expect(craft).toBeDisabled();
 const branch=await openSavedCampaignTrophy(page,product,id);
 for(const text of ['Legendary Forge','0 Gold listed',`${craftTime} Actions printed Craft Time`,`Records the ${product} in Campaign Trophies.`])
  await expect(branch).toContainText(text);
 for(const [id,,quantity] of ingredients)
  await expect(branch.locator(`:scope > ul > [data-crafting-tree-ingredient="${id}"]`)).toHaveAttribute('data-quantity',String(quantity));
 const restored=await read();
 expect(restored).toEqual(expected);
 if(id==='CR191'){
  const retained=branch.locator('[data-crafting-tree-retained="LT155"]');
  await expect(retained).toHaveAttribute('data-quantity','1');
  await retained.getByRole('button',{name:'Eternal Forge Ember',exact:true}).click();
  const tree=page.locator('#craftingTreeDialog1061');
  await expect(tree.getByRole('heading',{name:'Eternal Forge Ember',exact:true})).toBeVisible();
  await expect(tree.getByRole('button',{name:'Phoenix Heart Reliquary',exact:true})).toBeVisible();
 }
 await info.attach(`${id}-legendary-treasure-native`,{contentType:'application/json',body:JSON.stringify({before,restored},null,2)});
});

test('CR198 forges the earned Eternal Forge Ember and opens its saved Crucible crafting tree',async({page})=>{
 await open(page);
 await seedSoloMountainDecision(page,{kingHp:1,emberCraft:true});
 const awarded=await earnMountainEmber(page);
 await openMountainLegendaryForge(page);
 await page.locator('#craftSearch').fill('CR198');
 const recipe=page.locator('#craftingList .craftRecipe').filter({hasText:'CR198 — Eternal Forge Crucible'});
 for(const material of ['Eternal Forge Ember x1','Dwarven Steel Bar x2','Obsidian Chunk x2','0 Gold'])
  await expect(recipe).toContainText(material);
 const craft=recipe.getByRole('button',{name:'Craft',exact:true});
 await craft.click();
 const spent={...awarded,discard:['LT155','LT100','LT100','LT040','LT040'],
  inventory:{...awarded.inventory,Rowan:{...awarded.inventory.Rowan,LT155:0,LT100:0,LT040:1}}};
 await expect.poll(()=>page.evaluate(inspectEmberForge)).toEqual(spent);
 await expect(craft).toBeDisabled();

 const name='Eternal Forge Crucible';
 const branch=await openSavedCampaignTrophy(page,name,'CR198');
 for(const text of ['Legendary Forge','0 Gold listed','9 Actions printed Craft Time','Records the Eternal Forge Crucible in Campaign Trophies.'])
  await expect(branch).toContainText(text);
 for(const [id,quantity] of [['LT155',1],['LT100',2],['LT040',2]])
  await expect(branch.locator(`[data-crafting-tree-ingredient="${id}"]`)).toHaveAttribute('data-quantity',String(quantity));
 expect(await page.evaluate(inspectEmberForge)).toEqual(spent);
 expect(await page.evaluate(()=>g.craftedSpecials)).toMatchObject([{recipeId:'CR198',resultId:'Campaign',name,owner:'Rowan'}]);
});

test('Quest transition: Q036 room awards the stocked Ember once and syncs Worldsplitter crafting',async({browser})=>{
 const connected=await room(browser,2,{fromDisk:true,orderedJoin:true,prepare:prepareMountainHeartDecision,prepareArgs:{kingHp:1,emberCraft:true}});
 const [host,peer]=connected.pages;
 try{
  await host.evaluate(()=>ascRoomTurn33618.claim());
  await host.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Rowan');
  await host.evaluate(()=>{
   const send=mpSend;
   window.emberCommands={};
   mpSend=function(type,data){
    if(type==='Q036_MOUNTAIN_HEART_CHOICE'||type==='DOWNTIME_COMMAND'&&data.op==='CRAFT_RECIPE')emberCommands[type]=structuredClone(data);
    return send.apply(this,arguments);
   };
  });
  const awarded=await earnMountainEmber(host);
  expect(awarded.inventory.Lyra.LT155).toBe(0);
  await expect.poll(()=>peer.evaluate(inspectEmberForge)).toEqual(awarded);
  const crafted=await craftWorldsplitter(host,awarded);
  await expect.poll(()=>peer.evaluate(inspectEmberForge)).toEqual(crafted);
  expect(await host.evaluate(()=>emberCommands.DOWNTIME_COMMAND)).toMatchObject({hero:'Rowan',op:'CRAFT_RECIPE',recipeId:'CR107',craftSite:'L089'});
  const replayAt=await host.evaluate(()=>{
   const at=questPackets.length;
   mpSend('Q036_MOUNTAIN_HEART_CHOICE',emberCommands.Q036_MOUNTAIN_HEART_CHOICE);
   mpSend('DOWNTIME_COMMAND',emberCommands.DOWNTIME_COMMAND);
   return at;
  });
  for(const ack of ['Q036_MOUNTAIN_HEART_CHOICE_ACK','DOWNTIME_COMMAND_ACK']){
   await host.waitForFunction(({at,type})=>questPackets.slice(at).some(packet=>packet.type===type&&packet.data?.duplicate),{at:replayAt,type:ack});
  }
  const persisted=JSON.parse(fs.readFileSync(path.join(server.dir,`${connected.code}.json`),'utf8')).state.game;
  expect(inspectEmberForge(persisted)).toEqual(crafted);
  await peer.reload({waitUntil:'domcontentloaded'});
  await peer.waitForFunction(()=>window.ascQuestTransition33626?.ready());
  await peer.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Lyra');mpConnect()},connected.code);
  await peer.waitForFunction(()=>mpJoinReady&&document.body.dataset.ascAdventureActive==='1'&&g.campaign.currentQuest==='Q036');
  await expect.poll(()=>peer.evaluate(inspectEmberForge)).toEqual(crafted);
 }finally{await connected.close()}
});

async function craftCrownWithMountainCrystal(page,before){
 await openMountainLegendaryForge(page);
 await page.locator('#craftSearch').fill('CR107');
 const worldsplitter=page.locator('#craftingList .craftRecipe').filter({hasText:'CR107 — Worldsplitter'});
 await expect(worldsplitter).toContainText('Missing Obsidian Chunk: 2/3.');
 await expect(worldsplitter.getByRole('button',{name:'Craft',exact:true})).toBeDisabled();
 await page.locator('#craftSearch').fill('CR104');
 const crown=page.locator('#craftingList .craftRecipe').filter({hasText:'CR104 — Crown of Resolve'});
 for(const material of ['Gold Ingot x1','Moonstone x1','Spirit Essence x2'])await expect(crown).toContainText(material);
 await expect(crown).toContainText('Crystal of Creation covers one Spirit Essence.');
 const quote=await page.evaluate(()=>recipeState(ascDowntimeRules33622.recipe('CR104'),'Rowan').downtimeCraft33622);
 expect(quote).toMatchObject({goldSpent:220,materialSubstitution:{id:'LT068',qty:1},consumeCrystal:false});
 expect(quote.materials.map(({id,qty})=>[id,qty])).toEqual([['LT098',1],['LT105',1],['LT068',1]]);
 const button=crown.getByRole('button',{name:'Craft',exact:true});
 await expect(button).toBeEnabled();await button.click();
 const crafted={...before,gold:180,crownStock:0,discard:['LT098','LT105','LT068'],
  inventory:{...before.inventory,Rowan:{...before.inventory.Rowan,LT098:0,LT105:0,LT068:0,EQ109:1}}};
 await expect.poll(()=>page.evaluate(inspectEmberForge)).toEqual(crafted);
 await expect(button).toBeDisabled();
 return crafted;
}

test('Quest transition: Q036 solo awards the physical Crystal with the Ember and replaces one Rare crafting material',async({page})=>{
 await open(page);
 await seedSoloMountainDecision(page,{kingHp:1,crystalCraft:true});
 const awarded=await earnMountainEmber(page,true);
 const crafted=await craftCrownWithMountainCrystal(page,awarded);
 const saved=await page.evaluate(()=>buildSaveFile('Earned Crystal of Creation'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready());
 await page.evaluate(payload=>{lobbyClose();applyLoadedSave(payload)},saved);
 expect(await page.evaluate(inspectEmberForge)).toEqual(crafted);
 await expect(mountainChoice(page,'Harmonize')).toHaveCount(0);
});

test('CR130 spends the actual Q036 Ember for one stocked Archmage’s Staff',async({page})=>{
 await open(page);
 await seedSoloMountainDecision(page,{kingHp:1,archmageCraft:true});
 const inspect=()=>page.evaluate(()=>({
  gold:g.gold,actions:g.heroRuntimeStates.Rowan.actions,stock:g.equipmentDecks.Legendary.filter(id=>id==='EQ067').length,
  emberStock:g.lootDeck.filter(id=>id==='LT155').length,discard:g.lootDiscard,
  materials:Object.fromEntries(['LT062','LT066','LT105','LT155','LT159','EQ067'].map(id=>[id,
   g.inventory.Rowan.filter(item=>item.id===id).reduce((total,item)=>total+item.qty,0)])),
 }));
 expect(await inspect()).toMatchObject({emberStock:1,stock:1,materials:{LT062:2,LT066:1,LT105:1,LT155:0}});
 await page.locator('#attack').click();
 const harmonize=mountainChoice(page,'Harmonize');
 await expect(harmonize).toBeEnabled();
 await harmonize.click();
 await expect.poll(inspect).toMatchObject({emberStock:0,stock:1,materials:{LT155:1,LT159:1}});
 await openMountainLegendaryForge(page);
 await page.locator('#craftSearch').fill('CR130');
 const craft=page.locator('#craftingList .craftRecipe').filter({hasText:/CR130.*Archmage/});
 for(const material of ['Mana Crystal x2','Void Crystal x1','Moonstone x1','Eternal Forge Ember x1']){
  await expect(craft).toContainText(material);
 }
 const before=await inspect();
 await craft.getByRole('button',{name:'Craft',exact:true}).click();
 await expect.poll(inspect).toEqual({...before,gold:140,stock:0,discard:['LT062','LT062','LT066','LT105','LT155'],
  materials:{LT062:0,LT066:0,LT105:0,LT155:0,LT159:1,EQ067:1}});
});

function inspectIronhavenVisit(game=g){
 const available=(rows,id)=>(rows||[]).reduce((sum,row)=>sum+(typeof row==='string'?Number(row===id):row?.id===id?Number(row.qty??1):0),0);
 const items=game.inventory.Rowan;
 return {held:Object.fromEntries(['LT068','LT082','LT086','LT159','EQ085'].map(id=>[id,available(items,id)])),
  hideStock:{thick:available(game.lootDeck,'LT082'),warg:available(game.lootDeck,'LT086')},
  crystalStock:available(game.lootDeck,'LT159'),armorStock:available(game.equipmentDecks.Epic,'EQ085'),
  gold:game.gold,discard:game.lootDiscard,actions:game.heroRuntimeStates.Rowan.actions,
  tiles:Object.fromEntries(Object.entries(game.tiles).map(([key,tile])=>[key,tile.id])),
  positions:Object.fromEntries(game.partyHeroes.map(hero=>{
   const position=hero==='Rowan'?game.heroRuntimeStates.Rowan:game.lyra;
   return [hero,{x:position.x,y:position.y}];
  }))};
}

function prepareShadowleatherWorkbench(){
 const hero='Aldric';
 init('Q025',[hero]);lobbySetMultiplayerControls('local','',hero);lobbyClose();
 const campaign=g.campaign,instance='q025-shadowleather-native';
 campaign.instanceId32537=instance;
 campaign.professionMastery3280={Blacksmithing:4};
 campaign.factionReputation3342={};
 if(!ascMasterworksDowntimeCapability1061.activateFresh(g))throw Error('Expected a fresh Q025 Downtime campaign.');
 if(g.tiles['0,0']?.id!=='L088')throw Error('Expected the published Q025 Ironhaven setup.');

 // Load a revealed checkpoint after the earlier mine fights. Both crews still need their paid rescue.
 let origin={x:0,y:0};const route={};
 for(const id of ['L094','L095','L097']){
  const index=g.pool.findIndex(tile=>tile.id===id);
  if(index<0)throw Error(`Expected the authored ${id} in the Q025 deck.`);
  const [tile]=g.pool.splice(index,1);
  const placement=legal(tile,origin)[0];
  if(!placement)throw Error(`Expected a legal ${id} connection from the raised mine route.`);
  origin={x:placement.x,y:placement.y};
  const at=key(origin.x,origin.y);
  g.tiles[at]={...tile,edges:placement.edges,revealed:true,visited:true,revealResolved:true,enemies:[]};
  genericQuestReveal(g.tiles[at],origin.x,origin.y);
  g.tiles[at].enemies=[];
  route[id]=at;
 }
 g.hero=origin;g.activeHero=g.turnHero=hero;g.actions=3;g.round=3;g.phase='Hero Phase';
 g.gold=300;g.encDeck=[];
 for(const [id,qty] of [['LT051',3],['LT060',1],['LT104',1]]){
  for(let copy=0;copy<qty;copy++){
   const index=g.lootDeck.indexOf(id);
   if(index<0)throw Error(`Expected ${qty} printed copies of ${id}.`);
   g.lootDeck.splice(index,1);
  }
  addInventoryItem(hero,id,'loot',qty);
 }
 if(g.equipmentDecks.Rare.filter(id=>id==='EQ084').length!==1)throw Error('Expected one printed Shadowleather Coat.');
 render();return route;
}

function inspectShadowleatherWorkbench(){
 const hero='Aldric',campaign=g.campaign,materials=['LT051','LT060','LT104'];
 const inventory=id=>(g.inventory[hero]||[]).filter(item=>item.id===id).reduce((total,item)=>total+item.qty,0);
 const crews=Object.fromEntries(Object.values(campaign.c34Quest.objectives).map(crew=>[crew.loc,crew.hp]));
 return {status:campaign.questStatus.Q025,downtime:campaign.downtime===true,actions:heroActionCount(hero),gold:g.gold,
  location:key(g.hero.x,g.hero.y),crews,round:g.round,
  workbench:ascDowntimeRules33622.availableTool(g,hero,'Master Workbench','L088')?.id==='L088',
  victory:(campaign.history||[]).filter(entry=>entry.quest==='Q025'&&entry.outcome==='Completed'),
  held:materials.map(inventory),spent:(g.lootDiscard||[]).filter(id=>materials.includes(id)),
  coat:inventory('EQ084'),equipped:Object.values(g.equipped[hero]||{}).flat().includes('EQ084'),stock:g.equipmentDecks.Rare};
}

test('CR053 crafts one Shadowleather Coat after two paid Q025 crew rescues and a saved Ironhaven Workbench visit',async({page},info)=>{
 await open(page);
 const route=await page.evaluate(prepareShadowleatherWorkbench);
 const read=()=>page.evaluate(inspectShadowleatherWorkbench);
 const opening=await read();
 expect(opening).toMatchObject({status:'Available',location:route.L097,actions:3,workbench:false,
  crews:{L095:1,L097:1},held:[3,1,1],coat:0,equipped:false,victory:[]});

 const rescue=page.locator('#questObjectivePanel').getByRole('button',{name:/Quest Interaction/});
 await rescue.click();
 const first=await read();
 expect(first).toMatchObject({status:'Available',actions:2,workbench:false,crews:{L095:1,L097:0},victory:[]});
 await page.locator(`#board .tile[data-key="${route.L095}"] .tname`).click();
 await expect.poll(read).toMatchObject({location:route.L095});
 if((await read()).actions===0){
  const round=(await read()).round;
  const pass=page.locator('#pass32521');
  if(await pass.isEnabled())await pass.click();
  await page.waitForFunction(round=>g.round>round&&g.phase==='Hero Phase'&&heroActionCount('Aldric')>0,round);
 }
 await rescue.click();
 await expect.poll(read).toMatchObject({status:'Completed',crews:{L095:0,L097:0},coat:0,
  victory:[{quest:'Q025',event:'WE009',outcome:'Completed'}]});
 const proceed=page.getByRole('button',{name:/^Proceed to Downtime/});
 if(await proceed.isVisible())await proceed.click();
 await expect.poll(read).toMatchObject({downtime:true,workbench:true,location:route.L095});

 const inventory=page.locator('#inventoryOverlay');
 await page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}).click();
 await inventory.locator('#invTabDowntime').click();
 const activity=inventory.locator('[data-downtime-hero33622="Aldric"]');
 await activity.getByRole('button',{name:'Craft',exact:true}).click();
 await expect(activity).toContainText('Chosen: Craft');
 await inventory.locator('#invTabCrafting').click();
 await inventory.locator('#craftSearch').fill('CR053');
 const recipe=inventory.locator('#craftingList .craftRecipe').filter({hasText:'CR053 — Shadowleather Coat'});
 const craft=recipe.getByRole('button',{name:'Craft',exact:true});
 await expect(craft).toBeDisabled();
 await inventory.getByRole('button',{name:'Visit Ironhaven Master Workbench',exact:true}).click();
 await expect(inventory.locator('#craftLocation')).toHaveText('Aldric · Ironhaven · Master Workbench');
 for(const content of ['Fine Leather x3','Nightshade x1','Black Pearl x1','75 Gold','Master Workbench'])
  await expect(recipe).toContainText(content);
 const before=await read();
 expect(before).toMatchObject({location:route.L095,held:[3,1,1],coat:0,equipped:false,spent:[]});
 await craft.click();
 const after={...before,gold:before.gold-75,held:[0,0,0],coat:1,
  stock:before.stock.filter(id=>id!=='EQ084'),spent:['LT051','LT051','LT051','LT060','LT104']};
 await expect.poll(read).toEqual(after);
 await expect(craft).toBeDisabled();

 const save=await page.evaluate(()=>buildSaveFile('Earned Shadowleather Coat'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready()&&window.ascDowntime33622);
 await page.evaluate(save=>{applyLoadedSave(save);lobbyClose()},save);
 await expect.poll(read).toEqual(after);
 await page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}).click();
 await inventory.locator('#invTabInventory').click();
 await inventory.locator('#inventoryList').getByRole('button',{name:'Shadowleather Coat',exact:true}).click();
 const tree=page.locator('#craftingTreeDialog1061');
 await expect(tree.getByRole('heading',{name:'Shadowleather Coat',exact:true})).toBeVisible();
 const branch=tree.locator('[data-crafting-tree-branch="CR053"]');
 for(const content of ['Leatherworking','Tier III','Master Workbench','75 Gold listed','5 Actions printed Craft Time'])
  await expect(branch).toContainText(content);
 for(const [id,qty] of [['LT051',3],['LT060',1],['LT104',1]])
  await expect(branch.locator(`:scope > ul > [data-crafting-tree-ingredient="${id}"]`)).toHaveAttribute('data-quantity',String(qty));
 await info.attach('cr053-earned-master-workbench-paid-native',{contentType:'application/json',body:JSON.stringify({opening,first,before,after},null,2)});
});

async function craftWardenAtVisitedIronhaven(page){
 const before=await page.evaluate(inspectIronhavenVisit);
 expect(before).toMatchObject({held:{LT068:1,LT082:2,LT086:1,LT159:1,EQ085:0},
  hideStock:{thick:0,warg:1},crystalStock:0,armorStock:1,tiles:{'0,0':'L124'}});
 expect(Object.values(before.tiles)).not.toContain('L088');
 await page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}).click();
 await page.locator('#invTabDowntime').click();
 const activity=page.locator('[data-downtime-hero33622="Rowan"]');
 await activity.getByRole('button',{name:'Craft',exact:true}).click();
 await expect(activity).toContainText('Chosen: Craft');
 await page.locator('#invTabCrafting').click();
 await page.locator('#craftSearch').fill('CR102');
 const warden=page.locator('#craftingList .craftRecipe').filter({hasText:'CR102 — Warden\'s Hide'});
 const craft=warden.getByRole('button',{name:'Craft',exact:true});
 await expect(craft).toBeDisabled();
 await page.getByRole('button',{name:'Visit Ironhaven Master Workbench',exact:true}).click();
 await expect(page.locator('#craftLocation')).toHaveText('Rowan · Ironhaven · Master Workbench');
 await expect(warden).toContainText('Crystal of Creation covers one Warg Hide.');
 await expect(craft).toBeEnabled();
 const quote=await page.evaluate(()=>recipeState(ascDowntimeRules33622.recipe('CR102'),'Rowan').downtimeCraft33622);
 expect(quote).toMatchObject({goldSpent:135,materialSubstitution:{id:'LT086',qty:1},consumeCrystal:false});
 expect(quote.materials.map(({id,qty})=>[id,qty])).toEqual([['LT086',1],['LT082',2],['LT068',1]]);
 expect(await page.evaluate(inspectIronhavenVisit)).toEqual(before);
 await craft.click();
 const built={...before,gold:before.gold-135,armorStock:0,discard:['LT086','LT082','LT082','LT068'],held:{LT068:0,LT082:0,LT086:0,LT159:1,EQ085:1}};
 await expect.poll(()=>page.evaluate(inspectIronhavenVisit)).toEqual(built);
 await expect(craft).toBeDisabled();
 return built;
}

test('Ironhaven visit: earned Q036 Crystal crafts stocked Warden’s Hide and preserves the solo finale board',async({page})=>{
 await open(page);
 await seedSoloMountainDecision(page,{kingHp:1,crystalCraft:true,wardenCraft:true});
 await earnMountainEmber(page,true);
 const built=await craftWardenAtVisitedIronhaven(page);
 const save=await page.evaluate(()=>buildSaveFile('Warden’s Hide from Ironhaven'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready());
 await page.evaluate(payload=>{lobbyClose();applyLoadedSave(payload)},save);
 expect(await page.evaluate(inspectIronhavenVisit)).toEqual(built);
});

test('Ironhaven visit: native Q036 room crafting saves the exact Warden’s Hide without moving the party',async({browser})=>{
 const connected=await room(browser,2,{fromDisk:true,orderedJoin:true,prepare:prepareMountainHeartDecision,prepareArgs:{kingHp:1,crystalCraft:true,wardenCraft:true}});
 const [host,peer]=connected.pages;
 try{
  await host.evaluate(()=>ascRoomTurn33618.claim());
  await host.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Rowan');
  await host.evaluate(()=>{
   const send=mpSend;
   mpSend=function(type,data){
    if(type==='DOWNTIME_COMMAND'&&data.op==='CRAFT_RECIPE')window.ironhavenCraftCommand=structuredClone(data);
    return send.apply(this,arguments);
   };
  });
  await earnMountainEmber(host,true);
  const built=await craftWardenAtVisitedIronhaven(host);
  await expect.poll(()=>peer.evaluate(inspectIronhavenVisit)).toEqual(built);
  const command=await host.evaluate(()=>ironhavenCraftCommand);
  expect(command).toMatchObject({hero:'Rowan',op:'CRAFT_RECIPE',recipeId:'CR102',craftSite:'L088'});
  const ack=await host.evaluate(id=>questPackets.find(packet=>packet.type==='DOWNTIME_COMMAND_ACK'&&packet.data?.id===id)?.data?.result,command.id);
  expect(ack).toMatchObject({materialSubstitution:{id:'LT086',qty:1},consumeCrystal:false,goldSpent:135});
  const replayAt=await host.evaluate(()=>{const at=questPackets.length;mpSend('DOWNTIME_COMMAND',ironhavenCraftCommand);return at});
  await host.waitForFunction(at=>questPackets.slice(at).some(packet=>packet.type==='DOWNTIME_COMMAND_ACK'&&packet.data?.duplicate),replayAt);
  const persisted=JSON.parse(fs.readFileSync(path.join(server.dir,`${connected.code}.json`),'utf8')).state.game;
  expect(inspectIronhavenVisit(persisted)).toEqual(built);
  await peer.reload({waitUntil:'domcontentloaded'});
  await peer.waitForFunction(()=>window.ascQuestTransition33626?.ready());
  await peer.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Lyra');mpConnect()},connected.code);
  await peer.waitForFunction(()=>mpJoinReady&&document.body.dataset.ascAdventureActive==='1'&&g.campaign.currentQuest==='Q036');
  await expect.poll(()=>peer.evaluate(inspectIronhavenVisit)).toEqual(built);
 }finally{await connected.close()}
});

test('Quest transition: Q036 room Crystal substitutes once per craft, survives replay, and persists through rejoin',async({browser})=>{
 const connected=await room(browser,2,{fromDisk:true,orderedJoin:true,prepare:prepareMountainHeartDecision,prepareArgs:{kingHp:1,crystalCraft:true}});
 const [host,peer]=connected.pages;
 try{
  await host.evaluate(()=>ascRoomTurn33618.claim());
  await host.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Rowan');
  await host.evaluate(()=>{
   const send=mpSend;
   window.crystalCommands={};
   mpSend=function(type,data){
    if(type==='Q036_MOUNTAIN_HEART_CHOICE'||type==='DOWNTIME_COMMAND'&&data.op==='CRAFT_RECIPE')crystalCommands[type]=structuredClone(data);
    return send.apply(this,arguments);
   };
  });
  const awarded=await earnMountainEmber(host,true);
  await expect.poll(()=>peer.evaluate(inspectEmberForge)).toEqual(awarded);
  const crafted=await craftCrownWithMountainCrystal(host,awarded);
  await expect.poll(()=>peer.evaluate(inspectEmberForge)).toEqual(crafted);
  const command=await host.evaluate(()=>crystalCommands.DOWNTIME_COMMAND);
  expect(command).toMatchObject({hero:'Rowan',op:'CRAFT_RECIPE',recipeId:'CR104',craftSite:'L089'});
  const ack=await host.evaluate(id=>questPackets.find(packet=>packet.type==='DOWNTIME_COMMAND_ACK'&&packet.data?.id===id)?.data?.result,command.id);
  expect(ack).toMatchObject({materialSubstitution:{id:'LT068',qty:1},consumeCrystal:false,goldSpent:220});
  const replayAt=await host.evaluate(()=>{
   const at=questPackets.length;
   mpSend('Q036_MOUNTAIN_HEART_CHOICE',crystalCommands.Q036_MOUNTAIN_HEART_CHOICE);
   mpSend('DOWNTIME_COMMAND',crystalCommands.DOWNTIME_COMMAND);
   return at;
  });
  for(const type of ['Q036_MOUNTAIN_HEART_CHOICE_ACK','DOWNTIME_COMMAND_ACK']){
   await host.waitForFunction(({at,type})=>questPackets.slice(at).some(packet=>packet.type===type&&packet.data?.duplicate),{at:replayAt,type});
  }
  const persisted=JSON.parse(fs.readFileSync(path.join(server.dir,`${connected.code}.json`),'utf8')).state.game;
  expect(inspectEmberForge(persisted)).toEqual(crafted);
  await peer.reload({waitUntil:'domcontentloaded'});
  await peer.waitForFunction(()=>window.ascQuestTransition33626?.ready());
  await peer.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Lyra');mpConnect()},connected.code);
  await peer.waitForFunction(()=>mpJoinReady&&document.body.dataset.ascAdventureActive==='1'&&g.campaign.currentQuest==='Q036');
  await expect.poll(()=>peer.evaluate(inspectEmberForge)).toEqual(crafted);
 }finally{await connected.close()}
});

function prepareHollowBloom(){
 const solo=g.partyHeroes.length===1,paths={event:'WE016',quest:'Q047',day:solo?1:2,outcome:'Completed'};
 const sites={event:'WE016',quest:'Q046',day:1,outcome:'Completed'};
 Object.assign(g.campaign,{instanceId32537:'hollow-bloom-native',masterworksDowntime1061:true,masterworksDowntimeAuthority1061:'hollow-bloom-native',
  currentQuest:'Q047',activeEvent:'WE016',day:paths.day+1,downtime:true,
  questStatus:{Q044:'Completed',Q046:solo?'Available':'Completed',Q047:'Completed',Q048:'Available'},
  lastQuestOutcome:paths,history:solo?[paths]:[sites,paths],afterQuestExplore32920:{active:false,quest:'Q047'},
  afterQuestExploreDismissed32920:{Q047:true},c4Blight:solo?4:8,c4FreeSpiritsAllied:true,
  c34Quest:{id:'Q047',resolved:true,counters:{pursuit:solo?6:4},flags:{},objectives:{}}});
 if(!solo)Object.assign(g.campaign,{c4SwiftBriarPursuit:true,c4SavedSites:['L127','L129','L130']});
 g.partyQuestItems=['LT176'];
 g.lootDeck=['LT001','LT003','LT002'];
 for(const hero of g.partyHeroes)g.inventory[hero]=hero==='Lyra'?[{key:'loot:LT003',kind:'loot',id:'LT003',qty:1}]:[];
 g.round=10;g.phase='Hero Phase';g.tiles['0,0'].enemies=[];
}

function inspectHollowBloom(game=g){
 const campaign=game.campaign,setup=campaign.c34Quest,tile=game.tiles['0,0'];
 const rules=ascStatusRules33627;
 return {quest:campaign.currentQuest,round:game.round,phase:game.phase,location:tile?.id,blight:campaign.c4Blight,
  resolved:setup?.resolved,transformed:setup?.flags?.transformed,remainingLocations:(game.pool||[]).map(location=>location.id).sort(),
  roots:Object.entries(setup?.objectives||{}).sort(([left],[right])=>left.localeCompare(right))
   .map(([id,root])=>({id,location:root.loc,hp:root.hp,max:root.max})),
  enemies:(tile?.enemies||[]).map(enemy=>({id:enemy.enemyId,hp:enemy.hp,max:enemy.max})).sort((left,right)=>left.id.localeCompare(right.id)),
  items:game.partyQuestItems,lootDeck:game.lootDeck,
  heroes:Object.fromEntries(game.partyHeroes.map(hero=>[hero,{inspired:rules.has(rules.body(game,hero),'Inspired'),
   greaterPotions:(game.inventory[hero]||[]).filter(item=>item.id==='LT003').reduce((total,item)=>total+Number(item.qty||0),0)}]))};
}

const HOLLOW_BLOOM_OPENING={quest:'Q048',round:1,phase:'Hero Phase',location:'L161',resolved:false,transformed:false,
 remainingLocations:['L158','L159','L160'],items:['LT176']};
const hollowRoot=(index,hp)=>({id:`L161#${index}`,location:'L161',hp,max:2});
const maelor={id:'E086',hp:30,max:30};
const bloomHerald={id:'E085',hp:18,max:18};

async function beginHollowBloom(page){
 await page.locator('#questTransition').getByRole('button',{name:/^Begin Q048/}).click();
 await page.locator('#questNarrativeBegin3341').click();
}

test('Quest transition: Q048 solo opens the authored Hollow Bloom and restores it from an older save',async({page})=>{
 await open(page);
 await page.evaluate(source=>{init('Q001',['Rowan']);(0,eval)('('+source+')')();lobbyClose();render()},prepareHollowBloom.toString());
 const expected={...HOLLOW_BLOOM_OPENING,blight:4,roots:[hollowRoot(0,1),hollowRoot(1,2)],enemies:[bloomHerald,maelor],
  lootDeck:['LT001','LT003','LT002'],heroes:{Rowan:{inspired:false,greaterPotions:0}}};
 await beginHollowBloom(page);
 await expect.poll(()=>page.evaluate(inspectHollowBloom)).toEqual(expected);
 const saved=await page.evaluate(()=>buildSaveFile('Hollow Bloom Core — Q048'));
 saved.state.game.tiles['0,0'].enemies.find(enemy=>enemy.enemyId==='E086').__c34Protected=true;
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready());
 await page.evaluate(payload=>{lobbyClose();applyLoadedSave(payload)},saved);
 await expect.poll(()=>page.evaluate(inspectHollowBloom)).toEqual(expected);
 expect(await page.evaluate(()=>typeof Object.getOwnPropertyDescriptor(g.tiles['0,0'].enemies.find(enemy=>enemy.enemyId==='E086'),'hp').set)).toBe('function');
});

test('Quest transition: Q048 room persists earned finale aids and does not spend the recorded campaign Blight',async({browser})=>{
 const connected=await room(browser,2,{fromDisk:true,orderedJoin:true,prepare:prepareHollowBloom});
 const [host,peer]=connected.pages;
 try{
  const initial=await canonical(host);
  expect(initial.campaign).toMatchObject({currentQuest:'Q047',c4Blight:8,c4SwiftBriarPursuit:true,c4SavedSites:['L127','L129','L130']});
  expect(await host.evaluate(()=>ascendancePartyLobby32759().players.find(player=>player.hero==='Rowan')?.isHost)).toBe(true);
  const expected={...HOLLOW_BLOOM_OPENING,blight:8,roots:[hollowRoot(0,1),hollowRoot(1,2),hollowRoot(2,2)],
   enemies:[{id:'E080',hp:20,max:20},bloomHerald,maelor],lootDeck:['LT001','LT002'],
   heroes:{Rowan:{inspired:true,greaterPotions:1},Lyra:{inspired:true,greaterPotions:1}}};
  await beginHollowBloom(host);
  await host.waitForFunction(()=>ascQuestTransition33626.result(),null,{timeout:15000}).catch(async error=>{
   const detail=await host.evaluate(()=>({pending:ascQuestTransition33626.pending(),quest:g.campaign.currentQuest,log:g.adventureLog.slice(0,5)}));
   throw new Error(JSON.stringify(detail),{cause:error});
  });
  const result=await host.evaluate(()=>ascQuestTransition33626.result());
  expect(result.accepted,result.reason).toBe(true);
  for(const page of connected.pages)await expect.poll(()=>page.evaluate(inspectHollowBloom)).toEqual(expected);
  const saved=await canonical(host),ids=saved.tiles['0,0'].enemies.map(enemy=>enemy.roomEnemyId3301);
  expect(await host.evaluate(inspectHollowBloom,saved)).toEqual(expected);
  expect(ids.every(Boolean)).toBe(true);
  expect(new Set(ids).size).toBe(expected.enemies.length);
  const persisted=JSON.parse(fs.readFileSync(path.join(server.dir,`${connected.code}.json`),'utf8')).state.game;
  expect(await host.evaluate(inspectHollowBloom,persisted)).toEqual(expected);
  await peer.reload({waitUntil:'domcontentloaded'});
  await peer.waitForFunction(()=>window.ascQuestTransition33626?.ready());
  await peer.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Lyra');mpConnect()},connected.code);
  await peer.waitForFunction(()=>mpJoinReady&&document.body.dataset.ascAdventureActive==='1'&&g.campaign.currentQuest==='Q048');
  await expect.poll(()=>peer.evaluate(inspectHollowBloom)).toEqual(expected);
  expect(await peer.evaluate(()=>g.tiles['0,0'].enemies.map(enemy=>enemy.roomEnemyId3301))).toEqual(ids);
 }finally{await connected.close()}
});

function prepareHollowBloomOutcome({rootHp=0,bossHp,herald=false,heartseed=false}={}){
 const party=[...g.partyHeroes],liveBoss=bossHp??(party.length===1?0:1);
 init('Q048',party);
 const paths={event:'WE016',quest:'Q047',day:2,outcome:'Completed'};
 Object.assign(g.campaign,{instanceId32537:'hollow-bloom-outcome',masterworksDowntime1061:true,
  masterworksDowntimeAuthority1061:'hollow-bloom-outcome',currentQuest:'Q048',activeEvent:'WE016',day:3,downtime:false,
  questStatus:{Q044:'Completed',Q046:'Completed',Q047:'Completed',Q048:'Available'},lastQuestOutcome:paths,history:[paths],campaignEnded:false,
  afterQuestExplore32920:{active:false,quest:'Q047'},afterQuestExploreDismissed32920:{Q047:true},c4Blight:5,
  c4SavedSites:party.length===1?['L129','L130']:['L127','L129','L130'],c4FreeSpiritsAllied:true});
 const count=party.length===1?2:3;
 const objectives=Object.fromEntries(Array.from({length:count},(_,index)=>[`L161#${index}`,{loc:'L161',hp:index===0?rootHp:0,max:2}]));
 g.campaign.c34Quest={id:'Q048',resolved:false,counters:{},flags:{transformed:true,hollowBloomSurge:true,optional:{},revealed:{L161:true}},objectives};
 const boss=encounterEnemy320('E087');
 Object.assign(boss,{enemyId:'E087',hp:liveBoss,armor:0});
 g.tiles['0,0'].enemies=[boss];
 if(herald)g.tiles['0,0'].enemies.push({...encounterEnemy320('E085'),enemyId:'E085'});
 g.partyQuestItems=heartseed?['LT176','LT177']:['LT176'];
 if(heartseed)runtimeHeroState('Rowan').hp-=4;
 g.equipmentDecks={...g.equipmentDecks,Legendary:party.length===1?['EQ008']:['EQ008','EQ027'],Mythic:['EQ076']};
 for(const hero of party){g.xp[hero]=2700;g.levels[hero]=7;g.inventory[hero]=[];}
 g.reputation=1;g.gold=37;g.round=10;g.phase='Hero Phase';
 g.questTransitionAuthority33626={version:'3.36.26',epoch:4,commands:{}};
}

function inspectHollowBloomOutcome(game=g){
 const c=game.campaign;
 return {choice:c.c4HollowBloomChoice??null,maelor:c.c4MaelorFate??null,victory:c.c4CampaignVictory===true,
  unlocked:c.c4WardensUnlocked===true,ended:c.campaignEnded===true,status:c.questStatus.Q048,last:c.lastQuestOutcome,
  history:(c.history||[]).filter(entry=>entry.quest==='Q048'&&entry.outcome==='Completed'),finale:c.c4FinaleState,
  savedSites:c.c4SavedSites,awards:Object.values(c.questRewardReceipts33622||{}).filter(receipt=>receipt.quest==='Q048'),
  xp:Object.fromEntries(game.partyHeroes.map(hero=>[hero,game.xp[hero]])),reputation:game.reputation,gold:game.gold,
  equipment:Object.fromEntries(game.partyHeroes.map(hero=>[hero,(game.inventory[hero]||[]).filter(item=>item.kind==='equipment').map(item=>item.id).sort()])),
  deck:game.equipmentDecks.Legendary,mythic:game.equipmentDecks.Mythic,items:game.partyQuestItems};
}

function hollowChoice(page,choice){
 return page.getByRole('group',{name:'Hollow Bloom choice'}).getByRole('button',{name:`${choice} the Hollow Bloom`,exact:true});
}

async function seedSoloHollowBloomOutcome(page,state){
 await page.evaluate(({source,state})=>{init('Q001',['Rowan']);(0,eval)('('+source+')')(state);lobbyClose();render()},
  {source:prepareHollowBloomOutcome.toString(),state});
}

function expectHollowBloomOutcome(after,before,choice){
 const xp=Object.fromEntries(Object.entries(before.xp).map(([hero,value])=>[hero,value+550]));
 expect(after).toMatchObject({choice,maelor:'Defeated',victory:true,unlocked:true,ended:true,status:'Completed',
  last:{quest:'Q048',outcome:'Completed',day:3},history:[{quest:'Q048',event:'WE016',outcome:'Completed',day:3,hollowBloomChoice:choice}],
  finale:{finalBlight:5,savedSites:before.savedSites,spiritAnchorsRestored:false,freeSpiritsAllied:true,maelorFate:'Defeated',hollowBloomChoice:choice},
  xp,reputation:before.reputation+3,gold:before.gold,deck:[],mythic:before.mythic,items:['LT176','LT178']});
 expect(after.items.filter(id=>id==='LT178')).toHaveLength(1);
 expect(after.awards).toHaveLength(1);
 expect(after.awards[0]).toMatchObject({quest:'Q048',hollowBloomChoice:choice,reputation:3,questItems:['LT178']});
 const awarded=Object.values(after.equipment);
 expect(awarded.every(cards=>cards.length===1)).toBe(true);
 expect(awarded.flat().sort()).toEqual([...before.deck].sort());
}

const HOLLOW_DECISIONS=['Purge','Seal','Reconcile'];

test('Quest transition: Q048 cuts the last Root and requires a real Hollow Bloom defeat before offering a choice',async({page})=>{
 await open(page);
 await seedSoloHollowBloomOutcome(page,{rootHp:1,bossHp:0});
 for(const choice of HOLLOW_DECISIONS)await expect(hollowChoice(page,choice)).toHaveCount(0);
 await seedSoloHollowBloomOutcome(page,{rootHp:1,bossHp:20,herald:true,heartseed:true});
 for(const choice of HOLLOW_DECISIONS)await expect(hollowChoice(page,choice)).toHaveCount(0);
 const actions=await page.evaluate(()=>heroActionCount('Rowan'));
 const recovery=page.locator('#questObjectiveStatus button[data-q048-recovery]');
 await expect(recovery).toHaveCount(0);
 await page.locator('#questObjectiveStatus button[data-q048-root="L161#0"]').click();
 await expect.poll(()=>page.evaluate(inspectHollowBloom)).toMatchObject({roots:[hollowRoot(0,0),hollowRoot(1,0)],enemies:[{id:'E085',hp:15},{id:'E087',hp:17}]});
 expect(await page.evaluate(()=>heroActionCount('Rowan'))).toBe(actions-1);
 const beforeRecovery=await page.evaluate(()=>runtimeHeroState('Rowan').hp);
 await recovery.click();
 await expect.poll(()=>page.evaluate(()=>runtimeHeroState('Rowan').hp)).toBe(beforeRecovery+2);
 await expect(recovery).toHaveCount(0);
 expect(await page.evaluate(()=>({actions:heroActionCount('Rowan'),items:g.partyQuestItems}))).toEqual({actions:actions-1,items:['LT176','LT177']});
 for(const choice of HOLLOW_DECISIONS)await expect(hollowChoice(page,choice)).toHaveCount(0);
 await seedSoloHollowBloomOutcome(page,{rootHp:0,bossHp:1});
 await page.locator('#attack').click();
 for(const choice of HOLLOW_DECISIONS)await expect(hollowChoice(page,choice)).toBeVisible();
 expect(await page.evaluate(inspectHollowBloomOutcome)).toMatchObject({choice:null,status:'Available',awards:[],history:[],items:['LT176']});
});

for(const choice of HOLLOW_DECISIONS)test(`Quest transition: Q048 solo commits ${choice} once and restores the Hollow Bloom outcome`,async({page})=>{
 await open(page);
 await seedSoloHollowBloomOutcome(page,{});
 for(const available of HOLLOW_DECISIONS)await expect(hollowChoice(page,available)).toBeEnabled();
 const before=await page.evaluate(inspectHollowBloomOutcome);
 expect(before).toMatchObject({choice:null,status:'Available',history:[]});
 await hollowChoice(page,choice).click();
 await expect.poll(()=>page.evaluate(()=>g.campaign.c4HollowBloomChoice)).toBe(choice);
 const completed=await page.evaluate(inspectHollowBloomOutcome);
 expectHollowBloomOutcome(completed,before,choice);
 for(const option of HOLLOW_DECISIONS)await expect(hollowChoice(page,option)).toHaveCount(0);
 const saved=await page.evaluate(()=>buildSaveFile('Hollow Bloom aftermath'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready());
 await page.evaluate(payload=>{lobbyClose();applyLoadedSave(payload)},saved);
 expect(await page.evaluate(inspectHollowBloomOutcome)).toEqual(completed);
 for(const option of HOLLOW_DECISIONS)await expect(hollowChoice(page,option)).toHaveCount(0);
});

test('Quest transition: Q048 room survives a real killing blow and records only the host outcome through replay and rejoin',async({browser})=>{
 const connected=await room(browser,2,{fromDisk:true,orderedJoin:true,prepare:prepareHollowBloomOutcome});
 const [host,peer]=connected.pages;
 try{
  const initial=await canonical(host);
  expect(initial.tiles['0,0'].enemies[0]).toMatchObject({enemyId:'E087',hp:1});
  for(const choice of HOLLOW_DECISIONS)await expect(hollowChoice(host,choice)).toHaveCount(0);
  await host.locator('#startTurn33618').click();
  await host.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Rowan');
  await host.locator('#attack').click();
  for(const choice of HOLLOW_DECISIONS)await expect(hollowChoice(host,choice)).toBeEnabled();
  const defeated=await canonical(host);
  expect(defeated.campaign).toMatchObject({questStatus:{Q048:'Available'},c34Quest:{flags:{hollowBloomDefeated:true}}});
  const before=await host.evaluate(inspectHollowBloomOutcome,defeated);
  expect(before).toMatchObject({choice:null,status:'Available',awards:[],history:[]});
  await expect(peer.locator('#questObjectiveStatus').getByText('The room host chooses the Hollow Bloom outcome.',{exact:true})).toBeVisible();
  for(const choice of HOLLOW_DECISIONS)await expect(hollowChoice(peer,choice)).toHaveCount(0);
  const rejectedAt=await peer.evaluate(()=>{
   const at=questPackets.length;
   mpSend('Q048_HOLLOW_BLOOM_CHOICE',{id:'peer-hollow-bloom',choice:'Purge',baseRevision:mpRoomRevision,
    campaignId:g.campaign.instanceId32537,questEpoch33626:g.questTransitionAuthority33626.epoch});
   return at;
  });
  const rejection=await peer.waitForFunction(at=>questPackets.slice(at).find(packet=>packet.type==='Q048_HOLLOW_BLOOM_CHOICE_REJECTED'&&packet.data?.id==='peer-hollow-bloom')?.data,rejectedAt);
  const rejected=await rejection.jsonValue();
  expect(rejected.reason||rejected.error).toMatch(/host/i);
  expect(await host.evaluate(inspectHollowBloomOutcome,await canonical(host))).toEqual(before);
  const selectedAt=await host.evaluate(()=>{
   const send=mpSend;
   mpSend=function(type,data){
    if(type==='Q048_HOLLOW_BLOOM_CHOICE')window.hollowBloomChoiceCommand=structuredClone(data);
    return send.apply(this,arguments);
   };
   return questPackets.length;
  });
  await hollowChoice(host,'Reconcile').click();
  await host.waitForFunction(at=>questPackets.slice(at).some(packet=>packet.type==='Q048_HOLLOW_BLOOM_CHOICE_ACK'),selectedAt);
  const completed=await host.evaluate(inspectHollowBloomOutcome,await canonical(host));
  expectHollowBloomOutcome(completed,before,'Reconcile');
  expect(completed.awards[0]).toMatchObject({xpByHero:{Rowan:550,Lyra:550}});
  await expect.poll(()=>peer.evaluate(inspectHollowBloomOutcome)).toEqual(completed);
  const replayAt=await host.evaluate(()=>{const at=questPackets.length;mpSend('Q048_HOLLOW_BLOOM_CHOICE',hollowBloomChoiceCommand);return at});
  await host.waitForFunction(at=>questPackets.slice(at).some(packet=>packet.type==='Q048_HOLLOW_BLOOM_CHOICE_ACK'&&packet.data?.duplicate),replayAt);
  const persisted=JSON.parse(fs.readFileSync(path.join(server.dir,`${connected.code}.json`),'utf8')).state.game;
  expect(await host.evaluate(inspectHollowBloomOutcome,persisted)).toEqual(completed);
  await peer.reload({waitUntil:'domcontentloaded'});
  await peer.waitForFunction(()=>window.ascQuestTransition33626?.ready());
  await peer.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Lyra');mpConnect()},connected.code);
  await peer.waitForFunction(()=>mpJoinReady&&document.body.dataset.ascAdventureActive==='1'&&g.campaign.currentQuest==='Q048');
  await expect.poll(()=>peer.evaluate(inspectHollowBloomOutcome)).toEqual(completed);
  expect(await host.evaluate(inspectHollowBloomOutcome,await canonical(host))).toEqual(completed);
 }finally{await connected.close()}
});

function prepareBreakwaterOpening(){
 const bells={event:'WE017',quest:'Q051',day:2,outcome:'Completed'};
 Object.assign(g.campaign,{instanceId32537:'breakwater-opening-native',masterworksDowntime1061:true,
  masterworksDowntimeAuthority1061:'breakwater-opening-native',currentQuest:'Q052',activeEvent:'WE018',day:1,downtime:true,
  questStatus:{Q049:'Completed',Q051:'Completed',Q052:'Available',Q053:'Available',Q054:'Available'},lastQuestOutcome:bells,history:[bells],
  afterQuestExplore32920:{active:false,quest:'Q051'},afterQuestExploreDismissed32920:{Q051:true},c5Doomtide:2});
 g.round=10;g.phase='Hero Phase';g.tiles['0,0'].enemies=[];
}

function prepareBreakwaterPhase(){
 const party=[...g.partyHeroes],wave=party.length>=3,round=wave?2:6;
 init('Q052',party);
 const bells={event:'WE017',quest:'Q051',day:1,outcome:'Completed'};
 Object.assign(g.campaign,{instanceId32537:'breakwater-phase-native',masterworksDowntime1061:true,
  masterworksDowntimeAuthority1061:'breakwater-phase-native',currentQuest:'Q052',activeEvent:'WE018',day:1,downtime:false,
  questStatus:{Q049:'Completed',Q051:'Completed',Q052:'Available',Q053:'Available',Q054:'Available'},lastQuestOutcome:bells,history:[bells],
  afterQuestExplore32920:{active:false,quest:'Q051'},afterQuestExploreDismissed32920:{Q051:true},c5Doomtide:2});
 const sections={'L169#0':{loc:'L169',hp:wave?3:2,max:3,kind:'Breakwater Section',label:'Breakwater Section'},'L169#1':{loc:'L169',hp:3,max:3,kind:'Breakwater Section',label:'Breakwater Section'}};
 g.campaign.c56Quest={id:'Q052',resolved:false,counters:{hold:round-1},flags:{optional:{},revealed:{L169:true},transformed:false},objectives:sections};
 g.tiles['0,0'].enemies=wave?[]:[{...encounterEnemy320('E090'),enemyId:'E090',conditions:['Stunned']}];
 for(const hero of party){g.xp[hero]=6500;g.levels[hero]=11;}
 g.gold=37;g.round=round;g.phase='Hero Phase';
}

function inspectBreakwater(game=g){
 const c=game.campaign,state=c.c56Quest;
 return {quest:c.currentQuest,round:game.round,phase:game.phase,location:game.tiles['0,0']?.id,
  hold:state?.counters?.hold,resolved:state?.resolved,doomtide:c.c5Doomtide,status:c.questStatus.Q052,held:c.c5BreakwaterHolds===true,
  pool:(game.pool||[]).map(tile=>tile.id).sort(),
  sections:Object.entries(state?.objectives||{}).sort(([left],[right])=>left.localeCompare(right))
   .map(([id,section])=>({id,loc:section.loc,hp:section.hp,max:section.max,label:section.label})),
  enemies:Object.values(game.tiles).flatMap(tile=>(tile.enemies||[]).filter(enemy=>enemy.hp>0)
   .map(enemy=>({id:enemy.enemyId||enemy.workbookId,hp:enemy.hp,location:tile.id}))).sort((left,right)=>left.id.localeCompare(right.id)),
  history:(c.history||[]).filter(entry=>entry.quest==='Q052'),awards:Object.values(c.questRewardReceipts33622||{}).filter(receipt=>receipt.quest==='Q052'),
  gold:game.gold,xp:Object.fromEntries(game.partyHeroes.map(hero=>[hero,game.xp[hero]]))};
}

const breakwaterSection=(index,hp=3)=>({id:`L169#${index}`,loc:'L169',hp,max:3,label:'Breakwater Section'});
const breakwaterCorsair={id:'E090',hp:14,location:'L169'};
const BREAKWATER_OPENING={quest:'Q052',round:1,phase:'Hero Phase',location:'L169',hold:0,status:'Available',doomtide:2,resolved:false,
 sections:[breakwaterSection(0),breakwaterSection(1)],enemies:[breakwaterCorsair,breakwaterCorsair,{id:'E093',hp:15,location:'L169'}],
 pool:['L168','L170','L178','L179','L180'],history:[],awards:[]};

async function beginBreakwater(page){
 await page.locator('#questTransition').getByRole('button',{name:/^Begin Q052/}).click();
 await page.locator('#questNarrativeBegin3341').click();
}

async function claimBreakwaterTurn(page,hero){
 const actor=await page.evaluate(()=>ascRoomTurn33618.state()?.turnHero);
 if(actor!==hero)await page.locator('#startTurn33618').click();
 await page.waitForFunction(hero=>ascRoomTurn33618.state()?.turnHero===hero,hero);
}

async function finishBreakwaterRound(connected){
 for(const [index,page] of connected.pages.entries()){
  await claimBreakwaterTurn(page,connected.heroes[index]);
  await page.locator('#pass32521').click();
 }
}

async function rejoinBreakwater(page,code,hero){
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready());
 await page.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpConnect()},{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&document.body.dataset.ascAdventureActive==='1'&&g.campaign.currentQuest==='Q052');
}

test('Quest transition: Q052 opens two Sections and the baseline enemies in solo and a three-Hero room',async({page,browser})=>{
 await open(page);
 await page.evaluate(source=>{init('Q001',['Rowan']);(0,eval)('('+source+')')();lobbyClose();render()},prepareBreakwaterOpening.toString());
 await beginBreakwater(page);
 await expect.poll(()=>page.evaluate(inspectBreakwater)).toMatchObject(BREAKWATER_OPENING);
 const soloSave=await page.evaluate(()=>buildSaveFile('Breakwater Watch — Q052'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready());
 await page.evaluate(payload=>{lobbyClose();applyLoadedSave(payload)},soloSave);
 await expect.poll(()=>page.evaluate(inspectBreakwater)).toMatchObject(BREAKWATER_OPENING);
 const connected=await room(browser,3,{fromDisk:true,orderedJoin:true,extraHeroes:['Mira'],prepare:prepareBreakwaterOpening});
 const [host,peer]=connected.pages;
 try{
  await beginBreakwater(host);
  await host.waitForFunction(()=>ascQuestTransition33626.result(),null,{timeout:15000}).catch(async error=>{
   const log=await host.evaluate(()=>g.adventureLog.slice(0,6));throw new Error(JSON.stringify(log),{cause:error});
  });
  const outcome=await host.evaluate(()=>ascQuestTransition33626.result());
  expect(outcome.accepted,outcome.reason).toBe(true);
  for(const observer of connected.pages)await expect.poll(()=>observer.evaluate(inspectBreakwater)).toMatchObject(BREAKWATER_OPENING);
  const saved=await canonical(host),ids=saved.tiles['0,0'].enemies.map(enemy=>enemy.roomEnemyId3301);
  expect(ids.every(Boolean)).toBe(true);
  expect(new Set(ids).size).toBe(3);
  await rejoinBreakwater(peer,connected.code,'Lyra');
  await expect.poll(()=>peer.evaluate(inspectBreakwater)).toMatchObject(BREAKWATER_OPENING);
  expect(await peer.evaluate(()=>g.tiles['0,0'].enemies.map(enemy=>enemy.roomEnemyId3301))).toEqual(ids);
 }finally{await connected.close()}
});

test('Quest transition: Q052 legally explores Reef Road and reveals the third Section at Stormwatch Isle',async({page})=>{
 await open(page);
 const route=await page.evaluate(()=>{
  init('Q052',['Rowan','Lyra']);lobbySetMultiplayerControls('local','BREAKWATER-ROUTE','Rowan');lobbyClose();
  g.tiles['0,0'].enemies=[];g.round=2;g.activeHero='Rowan';runtimeHeroState('Rowan').actions=3;
  const road=g.pool.find(tile=>tile.id==='L178'),isle=g.pool.find(tile=>tile.id==='L179');
  if(!road||!isle)return null;
  const choices={road:legal(road,heroPos('Rowan')).length,isle:legal(isle,heroPos('Rowan')).length};
  g.pool=[road,isle];
  render();return choices;
 });
 expect(route?.road).toBeGreaterThan(0);
 expect(route?.isle).toBe(0);
 await page.locator('#explore').click();
 await page.waitForFunction(()=>pLoc?.id==='L178');
 await page.locator('#placements button').first().click();
 await page.waitForFunction(()=>!pLoc&&Object.values(g.tiles).some(tile=>tile.id==='L178'));
 await expect.poll(()=>page.evaluate(inspectBreakwater)).toMatchObject({sections:[breakwaterSection(0),breakwaterSection(1)]});
 await page.evaluate(()=>{
  const [tileKey,road]=Object.entries(g.tiles).find(([,tile])=>tile.id==='L178');
  // This case exercises the route and Section reveal. First Visit has its own regression suite.
  road.visited=true;
  const [x,y]=tileKey.split(',').map(Number);
  return runtimeHeroMove(x,y);
 });
 await page.waitForFunction(()=>{const p=heroPos('Rowan');return g.tiles[key(p.x,p.y)].id==='L178'});
 expect(await page.evaluate(()=>legal(g.pool.find(tile=>tile.id==='L179'),heroPos('Rowan')).length)).toBeGreaterThan(0);
 await page.locator('#explore').click();
 await page.waitForFunction(()=>pLoc?.id==='L179');
 await page.locator('#placements button').first().click();
 await expect.poll(()=>page.evaluate(inspectBreakwater)).toMatchObject({sections:[breakwaterSection(0),breakwaterSection(1),
  {id:'L179#0',loc:'L179',hp:3,max:3,label:'Breakwater Section'}],enemies:[{id:'E095',hp:20,location:'L179'}]});
});

test('Quest transition: Q052 room spends one Action repairing and wins Round 6 with enemies present',async({browser})=>{
 const connected=await room(browser,2,{fromDisk:true,orderedJoin:true,restoreRound:6,prepare:prepareBreakwaterPhase});
 const [host,peer]=connected.pages;
 try{
  await claimBreakwaterTurn(host,'Rowan');
  const before=await canonical(host),actions=before.roomAuthority3300.actions.Rowan;
  expect(await host.evaluate(inspectBreakwater,before)).toMatchObject({round:6,hold:5,status:'Available',history:[],awards:[],
   sections:[breakwaterSection(0,2),breakwaterSection(1)],enemies:[breakwaterCorsair]});
  const repair=host.locator('#questObjectiveStatus button[data-q052-section="L169#0"]');
  await expect(repair).toBeEnabled();
  await repair.click();
  await expect.poll(async()=>{
   const game=await canonical(host);
   return {actions:game.roomAuthority3300.actions.Rowan,hp:game.campaign.c56Quest.objectives['L169#0'].hp};
  }).toEqual({actions:actions-1,hp:3});
  await expect(repair).toHaveCount(0);
  await expect.poll(()=>peer.evaluate(inspectBreakwater)).toMatchObject({hold:5,status:'Available',history:[],awards:[],
   sections:[breakwaterSection(0),breakwaterSection(1)],enemies:[breakwaterCorsair]});
  await finishBreakwaterRound(connected);
  await host.waitForFunction(()=>g.campaign.questStatus.Q052==='Completed',null,{timeout:20000});
  const completed=await canonical(host);
  const projected=await host.evaluate(inspectBreakwater,completed);
  expect(projected).toMatchObject({hold:6,status:'Completed',resolved:true,doomtide:2,held:true,
   sections:[breakwaterSection(0),breakwaterSection(1)],enemies:[breakwaterCorsair],
   history:[{quest:'Q052',event:'WE018',outcome:'Completed',day:1}],
   awards:[{quest:'Q052',source:'phase-result',adopted:true,q052Breakwater:{round:6,hold:6,outcome:'Completed',sectionHealth:{'L169#0':3,'L169#1':3}}}],
   gold:237,xp:{Rowan:6750,Lyra:6750}});
  expect(completed.campaign.factionReputation3342.ashenportAdmiralty).toBe(1);
  const persisted=JSON.parse(fs.readFileSync(path.join(server.dir,`${connected.code}.json`),'utf8')).state.game;
  expect(await host.evaluate(inspectBreakwater,persisted)).toEqual(projected);
  await rejoinBreakwater(peer,connected.code,'Lyra');
  await expect.poll(()=>peer.evaluate(inspectBreakwater)).toEqual(projected);
 }finally{await connected.close()}
});

for(const extraHeroes of [['Mira'],['Mira','Aldric']])test(`Quest transition: Q052 ${2+extraHeroes.length}-Hero room opens Round 3 with exactly one wave after rejoin`,async({browser})=>{
 const count=2+extraHeroes.length;
 const connected=await room(browser,count,{fromDisk:true,orderedJoin:true,extraHeroes,restoreRound:2,prepare:prepareBreakwaterPhase});
 const [host,peer]=connected.pages;
 try{
  expect(await host.evaluate(inspectBreakwater,await canonical(host))).toMatchObject({round:2,hold:1,enemies:[]});
  await finishBreakwaterRound(connected);
  await host.waitForFunction(()=>g.round===3&&g.phase==='Hero Phase');
  const afterWave=await canonical(host),projected=await host.evaluate(inspectBreakwater,afterWave);
  const enemies=count===3?[breakwaterCorsair]:[breakwaterCorsair,{id:'E093',hp:15,location:'L169'}];
  expect(projected).toMatchObject({round:3,hold:2,status:'Available',enemies,history:[],awards:[]});
  const ids=afterWave.tiles['0,0'].enemies.map(enemy=>enemy.roomEnemyId3301).sort();
  expect(ids.every(Boolean)).toBe(true);
  expect(new Set(ids).size).toBe(enemies.length);
  await rejoinBreakwater(peer,connected.code,'Lyra');
  await expect.poll(()=>peer.evaluate(inspectBreakwater)).toEqual(projected);
  expect(await peer.evaluate(()=>g.tiles['0,0'].enemies.map(enemy=>enemy.roomEnemyId3301).sort())).toEqual(ids);
  await finishBreakwaterRound(connected);
  const declineReaction=host.locator('#reactionOverlay').getByRole('button',{name:'Decline',exact:true});
  await expect.poll(async()=>{
   if(await declineReaction.isVisible())await declineReaction.click({timeout:4000});
   return host.evaluate(()=>g.round===4&&g.phase==='Hero Phase');
  },{timeout:20000}).toBe(true);
  const next=await canonical(host);
  expect(next.campaign.c56Quest.counters.hold).toBe(3);
  expect(Object.values(next.tiles).flatMap(tile=>tile.enemies||[]).filter(enemy=>enemy.hp>0).map(enemy=>enemy.roomEnemyId3301).sort()).toEqual(ids);
 }finally{await connected.close()}
});

function prepareCathedralOpening(){
 const party=[...g.partyHeroes],solo=party.length===1;
 init('Q052',party);
 const watch={event:'WE018',quest:'Q052',day:1,outcome:'Completed'};
 const harbor={event:'WE017',quest:'Q051',day:2,outcome:'Completed'};
 Object.assign(g.campaign,{instanceId32537:'cathedral-opening-native',masterworksDowntime1061:true,
  masterworksDowntimeAuthority1061:'cathedral-opening-native',currentQuest:'Q052',activeEvent:'WE018',day:2,downtime:true,
  questStatus:{Q049:'Completed',Q051:solo?'Completed':'Failed',Q052:'Completed',Q053:'Available',Q054:'Available'},
  lastQuestOutcome:watch,history:solo?[harbor,watch]:[watch],afterQuestExplore32920:{active:false,quest:'Q052'},
  afterQuestExploreDismissed32920:{Q052:true},c5Doomtide:2,c5BreakwaterHolds:true});
 g.partyQuestItems=solo?['LT180']:[];
 g.tiles['0,0'].enemies=[];
 g.round=10;g.phase='Hero Phase';
}

function inspectCathedral(game=g){
 const c=game.campaign,quest=c.c56Quest;
 return {quest:c.currentQuest,round:game.round,phase:game.phase,location:game.tiles['0,0']?.id,
  doomtide:c.c5Doomtide,status:c.questStatus.Q054,resolved:quest?.resolved,items:game.partyQuestItems,
  pool:(game.pool||[]).map(tile=>tile.id).sort(),
  bells:Object.entries(quest?.objectives||{}).sort(([left],[right])=>left.localeCompare(right))
   .map(([id,bell])=>({id,location:bell.loc,hp:bell.hp,max:bell.max,removedByKey:bell.removedByLT180===true})),
  enemies:Object.values(game.tiles).flatMap(tile=>(tile.enemies||[]).filter(enemy=>enemy.hp>0)
   .map(enemy=>({id:enemy.enemyId||enemy.workbookId,hp:enemy.hp,location:tile.id}))).sort((left,right)=>left.id.localeCompare(right.id)),
  history:(c.history||[]).filter(row=>row.quest==='Q054'),awards:Object.values(c.questRewardReceipts33622||{}).filter(row=>row.quest==='Q054'),
  gold:game.gold,xp:Object.fromEntries(game.partyHeroes.map(hero=>[hero,game.xp[hero]]))};
}

const cathedralBell=(id,hp=2,removedByKey=false)=>({id,location:id.split('#')[0],hp,max:2,removedByKey});
const cathedralEnemy=(id,hp)=>({id,hp,location:'L183'});
const CATHEDRAL_ENEMIES=[cathedralEnemy('E096',12),cathedralEnemy('E098',14),cathedralEnemy('E100',28)];
const CATHEDRAL_OPENING={quest:'Q054',round:1,phase:'Hero Phase',location:'L183',doomtide:2,status:'Available',resolved:false,
 pool:['L180','L181','L182','L184','L185'],history:[],awards:[]};

async function beginCathedral(page){
 await page.locator('#questTransition').getByRole('button',{name:/^Begin Q054/}).click();
 await page.locator('#questNarrativeBegin3341').click();
}

const cathedralBellButton=(page,id)=>page.locator(`#questObjectiveStatus button[data-q054-bell="${id}"]`);

async function rejoinCathedral(page,code){
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready());
 await page.evaluate(recordQuestPackets);
 await page.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Lyra');mpConnect()},code);
 await page.waitForFunction(()=>mpJoinReady&&document.body.dataset.ascAdventureActive==='1'&&g.campaign.currentQuest==='Q054');
}

test('Quest transition: Q054 solo opens the Cathedral with an earned Bellbreaker Key and restores it from a save',async({page})=>{
 await open(page);
 await page.evaluate(source=>{init('Q001',['Rowan']);(0,eval)('('+source+')')();lobbyClose();render()},prepareCathedralOpening.toString());
 const expected={...CATHEDRAL_OPENING,items:['LT180'],bells:[cathedralBell('L183#0',0,true),cathedralBell('L183#1')],enemies:CATHEDRAL_ENEMIES};
 await beginCathedral(page);
 await expect.poll(()=>page.evaluate(inspectCathedral)).toMatchObject(expected);
 await expect(cathedralBellButton(page,'L183#0')).toHaveCount(0);
 await expect(cathedralBellButton(page,'L183#1')).toHaveText(/1 Action.*2\/2 HP/);
 const saved=await page.evaluate(()=>buildSaveFile('Cathedral Below — Q054'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready());
 await page.evaluate(payload=>{lobbyClose();applyLoadedSave(payload)},saved);
 await expect.poll(()=>page.evaluate(inspectCathedral)).toMatchObject(expected);
});

function prepareBellbreakerVictory(){
 const party=[...g.partyHeroes];init('Q051',party);
 const harbor={event:'WE017',quest:'Q049',day:1,outcome:'Completed'};
 Object.assign(g.campaign,{instanceId32537:'bellbreaker-victory',masterworksDowntime1061:true,
  masterworksDowntimeAuthority1061:'bellbreaker-victory',activeEvent:'WE017',day:2,downtime:false,
  questStatus:{Q049:'Completed',Q050:'Available',Q051:'Available'},lastQuestOutcome:harbor,history:[harbor],c5Doomtide:3});
 g.partyQuestItems=[];g.xp.Aldric=7700;g.levels.Aldric=12;
 g.equipped.Aldric.Weapon='EQ008';addInventoryItem('Aldric','EQ008','equipment',1);
 g.equipped.Aldric.Armor='EQ093';addInventoryItem('Aldric','EQ093','equipment',1);
 g.hp=heroMaxHp('Aldric');
 for(const [id,k,y] of [['L175','0,-1',-1],['L176','0,-2',-2]]){
  const tile=g.pool.find(row=>row.id===id);
  if(!tile)throw Error('Missing authored Q051 tile '+id);
  g.tiles[k]={...structuredClone(tile),enemies:[],revealed:true,visited:true,revealResolved:true};
  genericQuestReveal(g.tiles[k],0,y);
 }
 g.pool=g.pool.filter(tile=>!['L175','L176'].includes(tile.id));
 const tower=g.tiles['0,-2'],keeper=tower.enemies.find(e=>ascEnemyWorld1074.enemyId(e)==='E097');
 if(!keeper)throw Error('Expected actual Morcant Bell-Keeper at the Sunken Bell Tower.');
 tower.enemies=[keeper];keeper.hp=13;
 const locks=Object.values(g.campaign.c56Quest.objectives);
 for(const lock of locks.slice(0,-1))lock.hp=0;
 locks.at(-1).hp=1;
 g.hero={x:0,y:-2};g.activeHero=g.turnHero='Aldric';g.round=4;g.phase='Hero Phase';g.actions=3;
}

function inspectBellbreaker(game=g){
 const c=game.campaign,q=c.c56Quest;
 return {quest:c.currentQuest,status:c.questStatus[c.currentQuest],actions:game.actions,doomtide:c.c5Doomtide,
  silenced:c.c5HarborBellsSilenced===true,items:game.partyQuestItems.filter(item=>item==='LT180'),
  stock:game.lootDeck.filter(item=>item==='LT180'),locks:Object.values(q.objectives).map(row=>row.hp),
  keeper:Object.values(game.tiles).flatMap(tile=>tile.enemies||[]).find(enemy=>ascEnemyWorld1074.enemyId(enemy)==='E097')?.hp??0,
  receipts:Object.values(c.questRewardReceipts33622||{}).filter(receipt=>receipt.quest==='Q051').map(receipt=>receipt.questItems)};
}

async function fightForBellbreaker(page,connected){
 await page.evaluate(()=>{Math.random=()=>0.999});
 for(let strike=0;strike<4;strike++){
  const before=await page.evaluate(inspectBellbreaker);
  if(!before.keeper||before.status==='Completed')return;
  if(connected&&before.actions===0)await finishDeepheartRound(connected);
  await expect.poll(async()=>{
   await declineEnemyReaction(page);
   if(await page.locator('#attack').isEnabled())return 'ready';
   return page.evaluate(()=>JSON.stringify({phase:g.phase,actions:g.actions,hp:g.hp,busy:busy(),turn:ascRoomTurn33618.state()?.turnHero}));
  }).toBe('ready');
  await page.locator('#attack').click();
  await expect.poll(async()=>{
   await declineEnemyReaction(page);
   return (await page.evaluate(inspectBellbreaker)).keeper;
  },{timeout:10000}).toBeLessThan(before.keeper);
 }
}

async function advanceBellbreakerToCathedral(page){
 await declineDeepheartVisit(page);
 const proceed=page.getByRole('button',{name:/^Proceed to Downtime/});
 if(await proceed.isVisible())await proceed.click();
 const advance=page.locator('#questTransition').getByRole('button',{name:'Advance to WE018',exact:true});
 await expect(async()=>{await declineDeepheartVisit(page);await advance.click({timeout:2000})}).toPass({timeout:10000});
 await page.waitForFunction(()=>g.campaign.activeEvent==='WE018'&&g.campaign.downtime,null,{timeout:10000});
 await beginCathedral(page);
}

test('Bellbreaker Key: solo earns one from the paid final Lock and Bell-Keeper defeat, then removes one opening Choir Bell',async({page})=>{
 await open(page);
 await page.evaluate(source=>{init('Q001',['Aldric']);(0,eval)('('+source+')')();lobbyClose();render()},prepareBellbreakerVictory.toString());
 const read=()=>page.evaluate(inspectBellbreaker);
 expect(await read()).toMatchObject({quest:'Q051',status:'Available',actions:3,items:[],stock:[],keeper:13,locks:[0,1]});
 await page.locator('#questObjectiveStatus').getByRole('button',{name:/Quest Interaction/}).click();
 await expect.poll(read).toMatchObject({quest:'Q051',status:'Available',actions:2,items:[],keeper:13,locks:[0,0]});
 await fightForBellbreaker(page);
 await expect.poll(read).toMatchObject({quest:'Q051',status:'Completed',items:['LT180'],stock:[],keeper:0,doomtide:2,silenced:true});
 await advanceBellbreakerToCathedral(page);
 const opened={...CATHEDRAL_OPENING,items:['LT180'],bells:[cathedralBell('L183#0',0,true),cathedralBell('L183#1')],enemies:CATHEDRAL_ENEMIES};
 await expect.poll(()=>page.evaluate(inspectCathedral)).toMatchObject(opened);
 await expect(cathedralBellButton(page,'L183#0')).toHaveCount(0);
 const save=await page.evaluate(()=>buildSaveFile('Q054 — earned Bellbreaker Key'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready());
 await page.evaluate(payload=>{lobbyClose();applyLoadedSave(payload)},save);
 await expect.poll(()=>page.evaluate(inspectCathedral)).toMatchObject(opened);
});

test('Bellbreaker Key: hosted Q051 award carries one actual opening Choir Bell removal into Q054 and survives peer rejoin',async({browser})=>{
 const connected=await room(browser,2,{hostHero:'Aldric',fromDisk:true,orderedJoin:true,restoreRound:4,prepare:prepareBellbreakerVictory});
 const [host,peer]=connected.pages;
 const read=async()=>host.evaluate(inspectBellbreaker,await canonical(host));
 try{
  await claimDeepheartTurn(host,'Aldric');
  await expect.poll(read).toMatchObject({quest:'Q051',status:'Available',actions:3,items:[],stock:[],keeper:13,locks:[0,0,1]});
  await host.locator('#questObjectiveStatus').getByRole('button',{name:/Quest Interaction/}).click();
  await expect.poll(read).toMatchObject({quest:'Q051',actions:2,items:[],keeper:13,locks:[0,0,0]});
  await fightForBellbreaker(host,connected);
  await expect.poll(read).toMatchObject({quest:'Q051',status:'Completed',items:['LT180'],stock:[],keeper:0,doomtide:2,silenced:true,receipts:[['LT180']]});
  await advanceBellbreakerToCathedral(host);
  const opened={...CATHEDRAL_OPENING,items:['LT180'],pool:['L180','L181','L182','L185'],
   bells:[cathedralBell('L183#0',0,true),cathedralBell('L183#1'),cathedralBell('L184#0')],enemies:CATHEDRAL_ENEMIES};
  await expect.poll(()=>peer.evaluate(inspectCathedral)).toMatchObject(opened);
  await rejoinCathedral(peer,connected.code);
  await expect.poll(()=>peer.evaluate(inspectCathedral)).toMatchObject(opened);
  expect(await peer.evaluate(()=>g.tiles['0,-1']?.id)).toBe('L184');
 }finally{await connected.close()}
});

test('Quest transition: Q054 opens scaled enemies and keeps the connected Salt Crypt Bell after a room rejoin',async({browser})=>{
 const connected=await room(browser,3,{fromDisk:true,orderedJoin:true,extraHeroes:['Mira'],prepare:prepareCathedralOpening});
 const [host,peer]=connected.pages;
 try{
  const previous=await canonical(host);
  expect(previous.campaign).toMatchObject({currentQuest:'Q052',questStatus:{Q052:'Completed'},c5BreakwaterHolds:true});
  await beginCathedral(host);
  await host.waitForFunction(()=>ascQuestTransition33626.result(),null,{timeout:15000});
  const result=await host.evaluate(()=>ascQuestTransition33626.result());
  expect(result.accepted,result.reason).toBe(true);
  const expected={...CATHEDRAL_OPENING,items:[],pool:['L180','L181','L182','L185'],
   bells:[cathedralBell('L183#0'),cathedralBell('L183#1'),cathedralBell('L184#0')],
   enemies:[cathedralEnemy('E094',13),...CATHEDRAL_ENEMIES]};
  for(const observer of connected.pages)await expect.poll(()=>observer.evaluate(inspectCathedral)).toMatchObject(expected);
  await expect(cathedralBellButton(host,'L184#0')).toHaveCount(0);
  const saltCrypt=page=>page.evaluate(()=>({id:g.tiles['0,-1']?.id,revealed:g.tiles['0,-1']?.revealed!==false,
   connected:neighbors(0,0).some(({x,y})=>x===0&&y===-1)}));
  expect(await saltCrypt(host)).toEqual({id:'L184',revealed:true,connected:true});
  const persisted=await canonical(host),ids=persisted.tiles['0,0'].enemies.map(enemy=>enemy.roomEnemyId3301).sort();
  expect(ids.every(Boolean)).toBe(true);
  expect(new Set(ids).size).toBe(expected.enemies.length);
  await rejoinCathedral(peer,connected.code);
  await expect.poll(()=>peer.evaluate(inspectCathedral)).toMatchObject(expected);
  expect(await saltCrypt(peer)).toEqual({id:'L184',revealed:true,connected:true});
  expect(await peer.evaluate(()=>g.tiles['0,0'].enemies.map(enemy=>enemy.roomEnemyId3301).sort())).toEqual(ids);
 }finally{await connected.close()}
});

function prepareCathedralCombat({bossHp=1,bellHp=0,cryptBellHp=0,ghostFleet=false,round=3,legacyCrypt=false}={}){
 const party=[...g.partyHeroes];
 init('Q054',party);
 const watch={event:'WE018',quest:'Q052',day:1,outcome:'Completed'};
 const fleet={event:'WE018',quest:'Q053',day:2,outcome:'Completed'};
 Object.assign(g.campaign,{instanceId32537:'cathedral-combat-native',masterworksDowntime1061:true,
  masterworksDowntimeAuthority1061:'cathedral-combat-native',currentQuest:'Q054',activeEvent:'WE018',day:ghostFleet?3:2,downtime:false,
  questStatus:{Q049:'Completed',Q051:'Failed',Q052:'Completed',Q053:ghostFleet?'Completed':'Available',Q054:'Available'},
  lastQuestOutcome:ghostFleet?fleet:watch,history:ghostFleet?[watch,fleet]:[watch],afterQuestExplore32920:{active:false,quest:'Q052'},
  afterQuestExploreDismissed32920:{Q052:true},c5Doomtide:5,c5BreakwaterHolds:true});
 const first=ghostFleet?bellHp:0,second=ghostFleet?2:bellHp;
 const bell=(loc,hp)=>({loc,hp,max:2,kind:'Choir Bell',label:'Choir Bell'});
 const objectives={'L183#0':bell('L183',first),'L183#1':bell('L183',second)};
 const revealed={L183:true};
 if(party.length>1){
  const crypt=g.tiles['0,-1']||g.pool.find(tile=>tile.id==='L184');
  g.pool=g.pool.filter(tile=>tile.id!=='L184');
  g.tiles['0,-1']={...crypt,revealed:true,enemies:[],searchCount:0};
  revealed.L184=true;
  objectives['L184#0']=bell('L184',cryptBellHp);
  if(legacyCrypt){
   delete g.tiles['0,-1'];
   delete revealed.L184;
   g.pool.splice(1,0,{...crypt,revealed:false,visited:false});
  }
 }
 g.campaign.c56Quest={id:'Q054',resolved:false,counters:{},flags:{optional:{},revealed,transformed:false},objectives};
 if(ghostFleet)g.campaign.c5GhostFleetReleased=true;
 g.partyQuestItems=ghostFleet?['LT181']:[];
 g.tiles['0,0'].enemies=[{...encounterEnemy320('E100'),enemyId:'E100',hp:bossHp}];
 for(const hero of party){g.xp[hero]=6500;g.levels[hero]=11;}
 g.equipmentDecks.Epic=['EQ057','EQ066'];
 g.gold=37;g.round=round;g.phase='Hero Phase';
}

function inspectCathedralBattle(game=g){
 const rowan=ascStatusRules33627.body(game,'Rowan'),lyra=ascStatusRules33627.body(game,'Lyra');
 return {boss:game.tiles['0,0'].enemies.find(enemy=>enemy.enemyId==='E100')?.hp,
  bell:game.campaign.c56Quest.objectives['L183#1'].hp,turnHero:game.roomAuthority3300?.turnHero,
  actions:game.roomAuthority3300?.actions.Rowan,health:{Rowan:rowan.hp,Lyra:lyra.hp},
  hand:rowan.hand.map(card=>card.uid),discard:rowan.discard.map(card=>card.uid)};
}

test('Quest transition: Q054 restores a legacy Salt Crypt and lets the party reach its standing Bell for one Action',async({browser})=>{
 const connected=await room(browser,2,{fromDisk:true,orderedJoin:true,restoreRound:3,prepare:prepareCathedralCombat,
  prepareArgs:{bossHp:14,cryptBellHp:1,legacyCrypt:true}});
 const [host,peer]=connected.pages;
 try{
  await claimBreakwaterTurn(host,'Rowan');
  const before=await canonical(host);
  expect(before.roomAuthority3300.actions.Rowan).toBe(3);
  expect(before.tiles['0,0'].enemies.map(enemy=>[enemy.enemyId,enemy.hp])).toEqual([['E100',14]]);
  expect(before.tiles['0,-1']).toMatchObject({id:'L184',revealed:true,visited:false});
  expect(before.pool.some(tile=>tile.id==='L184')).toBe(false);
  expect(before.campaign.c56Quest.flags.revealed.L184).toBe(true);
  expect(before.campaign.c56Quest.objectives['L184#0'].hp).toBe(1);
  await host.locator('#board .tile[data-key="0,-1"]').click();
  await expect.poll(async()=>{
   const state=await canonical(host);
   return host.evaluate(game=>{
    const position=ascStatusRules33627.position(game,'Rowan');
    return {x:position.x,y:position.y,actions:game.roomAuthority3300.actions.Rowan,
     bell:game.campaign.c56Quest.objectives['L184#0'].hp,boss:game.tiles['0,0'].enemies[0]?.hp};
   },state);
  }).toEqual({x:0,y:-1,actions:2,bell:1,boss:14});
  await expect.poll(()=>peer.evaluate(()=>({x:heroPos('Rowan').x,y:heroPos('Rowan').y}))).toEqual({x:0,y:-1});
 }finally{await connected.close()}
});

async function cathedralTrace(page){
 return page.evaluate(()=>({log:g.adventureLog.slice(0,10),packets:questPackets
  .filter(({type})=>/REJECTED|MECHANICS_COMMAND_ACK|ENEMY_CHOICE/.test(type)).slice(-16)
  .map(({type,data})=>({type,reason:data?.reason,hero:data?.hero,ability:data?.ability,result:data?.result}))}));
}

test('Quest transition: Q054 holds E100 at 14 and resolves each owner’s choice on the paid last-Action Bell',async({browser})=>{
 const connected=await room(browser,2,{fromDisk:true,orderedJoin:true,restoreRound:3,prepare:prepareCathedralCombat,
  prepareArgs:{bossHp:15,bellHp:1,cryptBellHp:2}});
 const [host,peer]=connected.pages;
 try{
  await claimBreakwaterTurn(host,'Rowan');
  const battle=async()=>host.evaluate(inspectCathedralBattle,await canonical(host));
  expect(await battle()).toMatchObject({boss:15,bell:1,turnHero:'Rowan',actions:3});
  for(const actions of [2,1]){
   await host.locator('#attack').click();
   await expect.poll(battle).toMatchObject({boss:14,bell:1,turnHero:'Rowan',actions});
  }
  const before=await battle(),selected=before.hand[0];
  expect(selected).toBeTruthy();
  expect((await canonical(host)).lyraHand.length).toBeGreaterThan(0);
  const bell=cathedralBellButton(host,'L183#1');
  await expect(bell).toBeEnabled();
  await expect(bell).toHaveText(/1 Action.*1\/2 HP/);
  const hostChoice=host.getByRole('dialog',{name:/Rowan/}).filter({hasText:'Choir Bell'});
  const peerChoice=peer.getByRole('dialog',{name:/Lyra/}).filter({hasText:'Choir Bell'});
  await bell.click();
  await expect(hostChoice).toBeVisible({timeout:15000});
  await hostChoice.getByRole('button',{name:'Discard 1 Hero card',exact:true}).click();
  const discardChoice=host.getByRole('dialog',{name:'Choose a card to discard'});
  await expect(discardChoice).toBeVisible();
  await discardChoice.locator('.asc-game-choice-option').first().click();
  await expect(peerChoice).toBeVisible({timeout:15000}).catch(async error=>{
   throw new Error(JSON.stringify({trace:await cathedralTrace(host),battle:await battle()}),{cause:error});
  });
  const pending=await battle();
  expect(pending).toMatchObject({boss:14,bell:0,turnHero:'Rowan',actions:0});
  expect(pending.health.Lyra).toBe(before.health.Lyra);
  await peerChoice.getByRole('button',{name:'Suffer 1 damage',exact:true}).click();
  await expect.poll(battle).toMatchObject({boss:14,bell:0,turnHero:null,actions:0,health:{Rowan:before.health.Rowan,Lyra:before.health.Lyra-1},
   hand:before.hand.slice(1),discard:[...before.discard,selected]});
  await expect(bell).toHaveCount(0);
  const settled=await canonical(host);
  expect(settled.campaign.questStatus.Q054).toBe('Available');
  await rejoinCathedral(peer,connected.code);
  await expect.poll(()=>peer.evaluate(inspectCathedralBattle)).toEqual(await host.evaluate(inspectCathedralBattle,settled));
 }finally{await connected.close()}
});

function prepareGhostFleetPennant({secondResolved=false}={}){
 const party=[...g.partyHeroes];
 init('Q053',party);
 const watch={event:'WE018',quest:'Q052',day:1,outcome:'Completed'};
 Object.assign(g.campaign,{instanceId32537:'ghost-fleet-pennant-native',masterworksDowntime1061:true,
  masterworksDowntimeAuthority1061:'ghost-fleet-pennant-native',currentQuest:'Q053',activeEvent:'WE018',day:2,downtime:false,
  questStatus:{Q049:'Completed',Q051:'Failed',Q052:'Completed',Q053:'Available',Q054:'Available'},
  lastQuestOutcome:watch,history:[watch],afterQuestExplore32920:{active:false,quest:'Q052'},
  afterQuestExploreDismissed32920:{Q052:true},c5Doomtide:3,c5BreakwaterHolds:true});
 const revealed=[['L181','1,0'],['L182','1,-1']];
 for(const [id,key] of revealed){
  const index=g.pool.findIndex(tile=>tile.id===id);
  const tile=g.pool.splice(index,1)[0];
  g.tiles[key]={...tile,revealed:true,visited:true,enemies:[]};
  g.campaign.c56Quest.flags.revealed[id]=true;
 }
 if(secondResolved)for(const [id,objective] of Object.entries(g.campaign.c56Quest.objectives))if(id.startsWith('L181'))objective.hp=0;
 g.tiles['0,0'].enemies=secondResolved?[]:[{...encounterEnemy320('E094'),enemyId:'E094'}];
 Object.assign(ascStatusRules33627.position(g,party[0]),{x:1,y:secondResolved?-1:0});
 ascStatusRules33627.body(g,party[0]).actions=3;
 g.partyQuestItems=[];g.gold=37;g.round=3;g.phase='Hero Phase';g.activeHero=party[0];
}
function inspectPennant(game=g){
 const c=game.campaign,q=c.c56Quest,hero=game.partyHeroes[0];
 return {status:c.questStatus.Q053,doomtide:c.c5Doomtide,released:c.c5GhostFleetReleased===true,
  anchors:Object.fromEntries(Object.entries(q.objectives).map(([id,objective])=>[id,objective.hp])),
  items:(game.partyQuestItems||[]).map(item=>typeof item==='string'?item:item.id),
  ghosts:Object.values(game.tiles).flatMap(t=>t.enemies||[]).filter(enemy=>enemy.hp>0&&enemy.enemyId==='E094').length,
  hand:(hero==='Aldric'?game.heroHand:ascStatusRules33627.body(game,hero).hand).length,
  awards:Object.values(c.questRewardReceipts33622||{}).filter(receipt=>receipt.quest==='Q053').map(receipt=>receipt.questItems),
  history:c.history.filter(row=>row.quest==='Q053').map(row=>row.outcome)};
}
const pennantAnchor=(page,id)=>page.locator(`#questObjectiveStatus button[data-q053-anchor="${id}"]`);

test('Ghost Fleet Pennant: solo paid Anchors earn the unique Pennant and cancel the first Q054 Bell reinforcement',async({page})=>{
 await open(page);
 await page.evaluate(source=>{init('Q001',['Aldric']);(0,eval)('('+source+')')();lobbyClose();render()},prepareGhostFleetPennant.toString());
 const read=()=>page.evaluate(inspectPennant),start=await read();
 expect(start).toMatchObject({doomtide:3,anchors:{'L181#0':1,'L181#1':1},items:[],ghosts:1});
 await pennantAnchor(page,'L181#0').click({timeout:5000});
 await expect.poll(read).toMatchObject({doomtide:3,anchors:{'L181#0':0,'L181#1':1},items:[],ghosts:1,hand:start.hand+1});
 await pennantAnchor(page,'L181#1').click({timeout:5000});
 await expect.poll(read).toMatchObject({status:'Completed',doomtide:2,released:true,items:['LT181'],ghosts:0,history:['Completed']});
 await page.getByRole('button',{name:'Proceed to Downtime →',exact:true}).click();
 await beginCathedral(page);
 expect(await page.evaluate(()=>({items:g.partyQuestItems,released:g.campaign.c56Quest.flags.ghostFleetReleased})))
  .toEqual({items:['LT181'],released:true});
 await cathedralBellButton(page,'L183#0').click();
 await cathedralBellButton(page,'L183#0').click();
 const cathedral=()=>page.evaluate(()=>({item:g.partyQuestItems,bell:g.campaign.c56Quest.objectives['L183#0'].hp,
  used:g.campaign.c56Quest.flags.ghostCancelUsed,enemies:g.tiles['0,0'].enemies.filter(enemy=>enemy.hp>0).map(enemy=>enemy.enemyId)}));
 const expected={item:['LT181'],bell:0,used:true,enemies:['E100','E096','E098']};
 await expect.poll(cathedral).toEqual(expected);
 const saved=await page.evaluate(()=>buildSaveFile('Cathedral Below — earned Ghost Fleet Pennant'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready());
 await page.evaluate(payload=>{lobbyClose();applyLoadedSave(payload)},saved);
 await expect.poll(cathedral).toEqual(expected);
});

test('Ghost Fleet Pennant: hosted paid Wreckfield Anchor grants one Pennant and one Doomtide reduction after rejoin',async({browser})=>{
 const connected=await room(browser,2,{hostHero:'Aldric',fromDisk:true,orderedJoin:true,restoreRound:3,
  prepare:prepareGhostFleetPennant,prepareArgs:{secondResolved:true}});
 const [host,peer]=connected.pages;
 try{
  await claimBreakwaterTurn(host,'Aldric');
  const inspect=async page=>page.evaluate(inspectPennant,await canonical(page));
  const prior=await inspect(host);
  expect(prior).toMatchObject({status:'Available',doomtide:3,released:false,anchors:{'L181#0':0,'L181#1':0,'L182#0':1},items:[],history:[]});
  await expect(host.locator('#questObjectiveStatus')).toContainText('Ghost Fleet Pennant revealed');
  await pennantAnchor(host,'L182#0').click({timeout:5000});
  const earned={status:'Completed',doomtide:2,released:true,anchors:{'L181#0':0,'L181#1':0,'L182#0':0},
   items:['LT181'],history:['Completed'],awards:[['LT181']]};
  await expect.poll(()=>inspect(host)).toMatchObject(earned).catch(async error=>{
   const trace=await host.evaluate(()=>({campaign:{status:g.campaign.questStatus.Q053,last:g.campaign.lastQuestOutcome,resolved:g.campaign.c56Quest.resolved},
    bound:mpMode,revision:mpRoomRevision,turn:ascRoomTurn33618.state(),log:g.adventureLog.slice(0,8),
    replies:questPackets.slice(-22).map(message=>({type:message.type,rev:message.revision,reason:message.data?.reason,
     action:message.data?.result?.anchorId,victory:message.data?.result?.completed}))}));
   throw new Error(JSON.stringify(trace),{cause:error});
  });
  await expect.poll(()=>peer.evaluate(inspectPennant)).toMatchObject(earned);
  await rejoinBeaconOrChains(peer,connected.code,'Q053');
  await expect.poll(()=>inspect(peer)).toMatchObject(earned);
 }finally{await connected.close()}
});

function prepareOasisCovenant({oneResolved=false}={}){
 const party=[...g.partyHeroes];
 init('Q065',party);
 const vault={event:'WE022',quest:'Q064',day:1,outcome:'Completed'};
 Object.assign(g.campaign,{instanceId32537:'oasis-covenant-native',masterworksDowntime1061:true,
  masterworksDowntimeAuthority1061:'oasis-covenant-native',currentQuest:'Q065',activeEvent:'WE022',day:2,downtime:false,
  questStatus:{Q064:'Completed',Q065:'Available',Q066:'Available'},lastQuestOutcome:vault,history:[vault],
  afterQuestExplore32920:{active:false,quest:'Q064'},afterQuestExploreDismissed32920:{Q064:true},c6Sunfall:3});
 const index=g.pool.findIndex(tile=>tile.id==='L220'),[oasis]=g.pool.splice(index,1);
 g.tiles['1,0']={...oasis,revealed:true,visited:true,enemies:[]};
 g.campaign.c56Quest.flags.revealed.L220=true;
 if(oneResolved)g.campaign.c56Quest.objectives['L220#0'].hp=0;
 g.tiles['0,0'].enemies=[{...encounterEnemy320('E110'),enemyId:'E110'},{...encounterEnemy320('E116'),enemyId:'E116'}];
 Object.assign(ascStatusRules33627.position(g,party[0]),{x:1,y:0});
 const actor=ascStatusRules33627.body(g,party[0]);
 actor.actions=3;actor.conditions=oneResolved?[]:['Inspired','Weakened'];
 g.partyQuestItems=[];g.gold=37;g.round=3;g.phase='Hero Phase';g.activeHero=party[0];
}
function inspectOasis(game=g){
 const c=game.campaign,q=c.c56Quest;
 return {quest:c.currentQuest,status:c.questStatus.Q065,sunfall:c.c6Sunfall,restored:c.c6OasisCovenant===true,
  shrines:Object.values(q.objectives||{}).map(row=>row.hp),
  items:(game.partyQuestItems||[]).map(item=>typeof item==='string'?item:item.id),
  enemies:Object.values(game.tiles).flatMap(t=>t.enemies||[]).filter(enemy=>enemy.hp>0).map(enemy=>enemy.enemyId).sort(),
  conditions:game.conditions.map(condition=>typeof condition==='string'?condition:condition.name),
  rewards:Object.values(c.questRewardReceipts33622||{}).filter(receipt=>receipt.quest==='Q065').map(receipt=>receipt.questItems),
  history:c.history.filter(row=>row.quest==='Q065').map(row=>row.outcome)};
}
function inspectCovenantWards(game=g){
 const c=game.campaign,q=c.c56Quest;
 return {quest:c.currentQuest,items:game.partyQuestItems,
  wards:Object.fromEntries(Object.entries(q.objectives).map(([id,ward])=>[id,{hp:ward.hp,removed:ward.removedByLT187===true}]))};
}
function prepareEclipseWithEarnedCovenant(source){
 const party=[...g.partyHeroes];
 init('Q067',party);
 const saved=source.campaign,forge={event:'WE023',quest:'Q067',day:1,outcome:'Completed'};
 Object.assign(g.campaign,{instanceId32537:saved.instanceId32537,masterworksDowntime1061:true,
  masterworksDowntimeAuthority1061:saved.instanceId32537,currentQuest:'Q067',activeEvent:'WE023',day:2,downtime:true,c6Sunfall:2,
  questStatus:{...saved.questStatus,Q066:'Completed',Q067:'Completed',Q068:'Available',Q069:'Available'},
  lastQuestOutcome:forge,history:[...saved.history,forge],questRewardReceipts33622:saved.questRewardReceipts33622,
  afterQuestExplore32920:{active:false,quest:'Q067'},afterQuestExploreDismissed32920:{Q067:true},c6OasisCovenant:saved.c6OasisCovenant});
 g.partyQuestItems=source.partyQuestItems;
 g.campaign.c56Quest.resolved=true;
 g.tiles['0,0'].enemies=[];
 g.round=10;g.phase='Hero Phase';
}
const oasisShrine=(page,id)=>page.locator(`#questObjectiveStatus button[data-q065-shrine="${id}"]`);

function prepareFirstDawnPrism({afterGuard=false}={}){
 const party=[...g.partyHeroes];
 init('Q068',party);
 const forge={event:'WE023',quest:'Q067',day:1,outcome:'Completed'};
 Object.assign(g.campaign,{instanceId32537:'first-dawn-prism-native',masterworksDowntime1061:true,
  masterworksDowntimeAuthority1061:'first-dawn-prism-native',currentQuest:'Q068',activeEvent:'WE023',day:2,downtime:false,
  questStatus:{Q067:'Completed',Q068:'Available',Q069:'Available'},lastQuestOutcome:forge,history:[forge],
  afterQuestExplore32920:{active:false,quest:'Q067'},afterQuestExploreDismissed32920:{Q067:true},c6Sunfall:4});
 g.activeHero='Aldric';g.round=3;g.phase='Hero Phase';g.actions=6;g.partyQuestItems=[];
 g.tiles['0,0'].enemies=[];
 if(afterGuard){
  for(const id of ['L221','L225','L226']){
   const index=g.pool.findIndex(tile=>tile.id===id),tile=g.pool[index];
   const [placement]=legal(tile,heroPos('Aldric'));
   if(!placement)throw Error(`Missing legal route to ${id}`);
   g.tiles[key(placement.x,placement.y)]={...tile,edges:placement.edges,visited:true,revealed:true,revealResolved:true,enemies:[]};
   g.pool.splice(index,1);g.hero={x:placement.x,y:placement.y};
   g.campaign.c56Quest.flags.revealed[id]=true;
  }
  for(const id of ['L204#0','L221#0'])g.campaign.c56Quest.objectives[id].hp=0;
 }else{
  const observatory=g.pool.find(card=>card.id==='L221');
  observatory.enc=false;
 }
}
function inspectFirstDawnPrism(game=g){
 const c=game.campaign;
 return {quest:c.currentQuest,sunfall:c.c6Sunfall,objectives:Object.fromEntries(Object.entries(c.c56Quest.objectives).map(([id,row])=>[id,row.hp])),
  items:game.partyQuestItems,status:c.questStatus.Q068,beacon:c.c6DawnBeaconRestored===true};
}
const dawnPrism=(page,id)=>page.locator(`#questObjectiveStatus button[data-q068-prism="${id}"]`);

test('First Dawn Prism LT188: solo Explore links Temple to Observatory and both paid Prisms carry into Q069',async({page})=>{
 await open(page);
 await page.evaluate(source=>{init('Q001',['Aldric']);(0,eval)('('+source+')')();lobbySetMultiplayerControls('local','DAWN-PRISM-SOLO','Aldric');lobbyClose();render()},prepareFirstDawnPrism.toString());
 await expect(dawnPrism(page,'L204#0')).toBeEnabled();
 await dawnPrism(page,'L204#0').click({timeout:5000});
 const found=await page.evaluate(()=>g.pool.filter(tile=>legal(tile,heroPos('Aldric')).length).map(tile=>tile.id));
 expect(found).toEqual(['L221']);
 await page.locator('#explore').click({timeout:5000});
 await page.waitForFunction(()=>pLoc?.id==='L221',null,{timeout:5000}).catch(async error=>{
  const trace=await page.evaluate(()=>({pending:pLoc?.id,at:g.hero,actions:g.actions,log:g.adventureLog.slice(0,10)}));
  throw new Error('The Observatory Explore did not open: '+JSON.stringify(trace),{cause:error});
 });
 await page.locator('#placements button').first().click({timeout:5000});
 const site=await page.evaluate(()=>Object.keys(g.tiles).find(key=>g.tiles[key].id==='L221'));
 await page.locator(`#board .tile[data-key="${site}"] .tname`).click({timeout:5000});
 await page.locator('#firstVisitDialog1061').getByRole('button',{name:'Decline this feature',exact:true}).click({timeout:5000});
 await expect(dawnPrism(page,'L221#0')).toBeEnabled();
 await dawnPrism(page,'L221#0').click({timeout:5000});
 await expect.poll(()=>page.evaluate(inspectFirstDawnPrism)).toMatchObject({status:'Completed',sunfall:3,beacon:true,items:['LT188']});
 await page.getByRole('button',{name:'Proceed to Downtime →',exact:true}).click({timeout:5000});
 await page.locator('#questTransition').getByRole('button',{name:/^Begin Q069/}).click({timeout:5000});
 await page.locator('#questNarrativeBegin3341').click({timeout:5000});
 await expect.poll(()=>page.evaluate(inspectFirstDawnPrism)).toMatchObject({quest:'Q069',items:['LT188'],objectives:{'L227#0':1,'L227#1':2,'L229#0':2}});
});

test('First Dawn Prism LT188: room pays for the cleared Eclipse Stair and keeps one earned item across rejoin',async({browser})=>{
 const party=await room(browser,2,{hostHero:'Aldric',fromDisk:true,orderedJoin:true,restoreRound:3,
  prepare:prepareFirstDawnPrism,prepareArgs:{afterGuard:true}});
 const [host,peer]=party.pages;
 try{
  await claimBreakwaterTurn(host,'Aldric');
  const view=async page=>page.evaluate(inspectFirstDawnPrism,await canonical(page));
  expect(await view(host)).toMatchObject({status:'Available',sunfall:4,items:[],objectives:{'L204#0':0,'L221#0':0,'L226#0':1}});
  await dawnPrism(host,'L226#0').click({timeout:5000});
  const earned={status:'Completed',sunfall:3,beacon:true,items:['LT188'],objectives:{'L204#0':0,'L221#0':0,'L226#0':0}};
  await expect.poll(()=>view(host),{timeout:12000}).toMatchObject(earned);
  await rejoinBeaconOrChains(peer,party.code,'Q068');
  await expect.poll(()=>view(peer)).toMatchObject(earned);
 }finally{await party.close()}
});

function prepareFinalEclipseRecovery(){
 init('Q072',[...g.partyHeroes]);
 const core=LOCS.find(tile=>tile.id==='L234');
 g.tiles={'0,0':{...core,revealed:true,visited:true,revealResolved:true,enemies:[]}};
 Object.assign(g.campaign,{instanceId32537:'first-dawn-prism-finale-native',currentQuest:'Q072',activeEvent:'WE024',day:1,
  questStatus:{Q072:'Available'},c6Sunfall:6,history:[],downtime:false});
 g.hero={x:0,y:0};Object.assign(g.lyra,{x:0,y:0,hp:4});g.hp=5;g.partyQuestItems=['LT188'];
 g.activeHero='Aldric';g.round=3;g.phase='Hero Phase';g.actions=3;
}
test('First Dawn Prism LT188: Q072 room Rest shows one cancellation and one ordinary reduction after rejoin',async({browser})=>{
 const party=await room(browser,2,{hostHero:'Aldric',fromDisk:true,orderedJoin:true,restoreRound:3,prepare:prepareFinalEclipseRecovery});
 const [host,peer]=party.pages;
 const rest=page=>page.getByRole('button',{name:'Rest · 2 Actions',exact:true});
 const read=async page=>{
  const {hp,lyra,campaign,partyQuestItems}=await canonical(page);
  return {aldric:hp,lyra:lyra.hp,receipt:campaign.eclipseRecovery1061,items:partyQuestItems};
 };
 try{
  await claimBreakwaterTurn(host,'Aldric');
  await rest(host).click({timeout:5000});
  await expect.poll(()=>read(host)).toMatchObject({aldric:8,lyra:4,receipt:{heroes:['Aldric'],prism:true},items:['LT188']});
  await rejoinBeaconOrChains(peer,party.code,'Q072');
  await host.locator('#pass32521').click({timeout:5000});
  await claimBreakwaterTurn(peer,'Lyra');
  await rest(peer).click({timeout:5000});
  await expect.poll(()=>read(peer)).toMatchObject({aldric:8,lyra:6,receipt:{heroes:['Aldric','Lyra'],prism:true},items:['LT188']});
 }finally{await party.close()}
});

test('Oasis Covenant Seal: solo paid Echo Shrines earn one Seal and remove one Palace Ward',async({page})=>{
 await open(page);
 await page.evaluate(source=>{init('Q001',['Aldric']);(0,eval)('('+source+')')();lobbyClose();render()},prepareOasisCovenant.toString());
 const read=()=>page.evaluate(inspectOasis);
 expect(await read()).toMatchObject({quest:'Q065',sunfall:3,shrines:[1,1],items:[],enemies:['E110','E116'],conditions:['Inspired','Weakened']});
 await oasisShrine(page,'L220#0').click({timeout:5000});
 await expect.poll(read).toMatchObject({sunfall:3,shrines:[0,1],items:[],conditions:['Inspired']});
 await oasisShrine(page,'L220#1').click({timeout:5000});
 await expect.poll(read).toMatchObject({status:'Completed',sunfall:2,restored:true,items:['LT187'],enemies:['E116'],history:['Completed']});
 await page.getByRole('button',{name:'Proceed to Downtime →',exact:true}).click({timeout:5000});
 await beginBeaconOrChains(page,'Q066');
 const opening={quest:'Q066',items:['LT187'],wards:{'L223#0':{hp:0,removed:true},'L223#1':{hp:2,removed:false}}};
 await expect.poll(()=>page.evaluate(inspectCovenantWards)).toEqual(opening);
 const save=await page.evaluate(()=>buildSaveFile('Palace of Noon — earned Oasis Covenant'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready());
 await page.evaluate(payload=>{lobbyClose();applyLoadedSave(payload)},save);
 await expect.poll(()=>page.evaluate(inspectCovenantWards)).toEqual(opening);
});

test('Oasis Covenant Seal: hosted earned Seal removes one Ward and waives one real Eclipse Anchor reinforcement',async({browser})=>{
 test.setTimeout(85000);
 const party=await room(browser,2,{hostHero:'Aldric',fromDisk:true,orderedJoin:true,restoreRound:3,
  prepare:prepareOasisCovenant,prepareArgs:{oneResolved:true}});
 const [host,peer]=party.pages;
 let earned;
 try{
  await claimBreakwaterTurn(host,'Aldric');
  const read=async page=>page.evaluate(inspectOasis,await canonical(page));
  expect(await read(host)).toMatchObject({sunfall:3,shrines:[0,1,1],items:[]});
  const packetStart=await host.evaluate(()=>questPackets.length);
  await oasisShrine(host,'L220#1').click({timeout:5000});
  const actionReply=await host.waitForFunction(start=>questPackets.slice(start).find(message=>
   message.type==='MECHANICS_COMMAND_REJECTED'||
   message.type==='MECHANICS_COMMAND_ACK'&&message.data?.result?.objectiveId==='L220#1'),packetStart,{timeout:16000})
   .then(handle=>handle.jsonValue()).catch(async error=>{
    const trace=await host.evaluate(start=>({turn:ascRoomTurn33618.state(),log:g.adventureLog.slice(0,10),
     replies:questPackets.slice(start).map(message=>[message.type,message.data?.reason,message.data?.result?.objectiveId])}),packetStart);
    throw new Error('Second Shrine acknowledgment missing '+JSON.stringify(trace),{cause:error});
   });
  expect(actionReply.type,actionReply.data?.reason).toBe('MECHANICS_COMMAND_ACK');
  expect(actionReply.data.result).toMatchObject({objectiveId:'L220#1',ordinal:2,afterHp:0,completed:false});
  expect(actionReply.data.result.pacified).toBeTruthy();
  const restoredSecond={sunfall:3,shrines:[0,0,1],enemies:['E116'],items:[]};
  await expect.poll(()=>host.evaluate(inspectOasis),{timeout:12000}).toMatchObject(restoredSecond);
  expect(await read(host)).toMatchObject(restoredSecond);
  await oasisShrine(host,'L220#2').click({timeout:5000});
  const victory={status:'Completed',sunfall:2,restored:true,items:['LT187'],history:['Completed'],rewards:[['LT187']]};
  await expect.poll(()=>read(host),{timeout:12000}).toMatchObject(victory).catch(async error=>{
   const disk=JSON.parse(fs.readFileSync(path.join(server.dir,party.code+'.json'),'utf8')).state.game;
   const trace=await host.evaluate(()=>({turn:ascRoomTurn33618.state(),log:g.adventureLog.slice(0,14),
    replies:questPackets.slice(-36).map(message=>({type:message.type,revision:message.revision,reason:message.data?.reason,
     last:message.data?.game?.campaign?.lastQuestOutcome,status:message.data?.game?.campaign?.questStatus?.Q065,
     items:message.data?.game?.partyQuestItems,completed:message.data?.result?.completed}))}));
   throw new Error(JSON.stringify({trace,disk:{last:disk.campaign.lastQuestOutcome,xp:disk.xp,gold:disk.gold,
    status:disk.campaign.questStatus.Q065,items:disk.partyQuestItems,awards:disk.campaign.questRewardReceipts33622}}),{cause:error});
  });
  await expect.poll(()=>peer.evaluate(inspectOasis)).toMatchObject(victory);
  earned=await canonical(host);
  await host.getByRole('button',{name:'Proceed to Downtime →',exact:true}).click({timeout:5000});
  await beginBeaconOrChains(host,'Q066');
  const wards={quest:'Q066',items:['LT187'],wards:{'L223#0':{hp:0,removed:true},'L223#1':{hp:2,removed:false},'L224#0':{hp:2,removed:false}}};
  await expect.poll(()=>peer.evaluate(inspectCovenantWards)).toEqual(wards);
  await rejoinBeaconOrChains(peer,party.code,'Q066');
  await expect.poll(async()=>peer.evaluate(inspectCovenantWards,await canonical(peer))).toEqual(wards);
 }finally{await party.close()}
 const gateRoom=await room(browser,2,{hostHero:'Aldric',fromDisk:true,orderedJoin:true,prepare:prepareEclipseWithEarnedCovenant,prepareArgs:earned});
 const [gate,gatePeer]=gateRoom.pages;
 try{
  await beginBeaconOrChains(gate,'Q069');
  await gatePeer.waitForFunction(()=>g.campaign.currentQuest==='Q069',null,{timeout:8000});
  await claimBreakwaterTurn(gate,'Aldric');
  const measure=async page=>page.evaluate(game=>{
   const q=game.campaign.c56Quest;
   return {quest:game.campaign.currentQuest,waived:q.flags.oasisCancelUsed,hp:q.objectives['L227#0'].hp,
    enemyIds:game.tiles['0,0'].enemies.map(enemy=>enemy.enemyId),items:game.partyQuestItems};
  },await canonical(page));
  const opening={quest:'Q069',waived:false,hp:2,enemyIds:['E123','E122','E119'],items:['LT187']};
  expect(await measure(gate)).toEqual(opening);
  const anchor=gate.locator('#questObjectiveStatus button[data-q069-anchor="L227#0"]');
  await anchor.click({timeout:5000});
  await expect.poll(()=>measure(gate)).toEqual({...opening,hp:1});
  await anchor.click({timeout:5000});
  const abated={...opening,waived:true,hp:0};
  await expect.poll(()=>measure(gatePeer)).toEqual(abated);
  await rejoinBeaconOrChains(gatePeer,gateRoom.code,'Q069');
  await expect.poll(()=>measure(gatePeer)).toEqual(abated);
 }finally{await gateRoom.close()}
});

function prepareBlackSunKey(){
 const party=[...g.partyHeroes];
 init('Q069',party);
 const forge={event:'WE023',quest:'Q067',day:1,outcome:'Completed'};
 Object.assign(g.campaign,{instanceId32537:'black-sun-key-native',masterworksDowntime1061:true,
  masterworksDowntimeAuthority1061:'black-sun-key-native',currentQuest:'Q069',activeEvent:'WE023',day:2,downtime:false,c6Sunfall:3,
  questStatus:{Q067:'Completed',Q068:'Available',Q069:'Available'},lastQuestOutcome:forge,history:[forge],
  afterQuestExplore32920:{active:false,quest:'Q067'},afterQuestExploreDismissed32920:{Q067:true}});
 const crownless=g.pool.splice(g.pool.findIndex(tile=>tile.id==='L229'),1)[0];
 g.tiles['0,-1']={...crownless,revealed:true,visited:true,revealResolved:true,enemies:[]};
 g.campaign.c56Quest.flags.revealed.L229=true;
 const colossus=g.tiles['0,0'].enemies.find(enemy=>enemy.enemyId==='E123');
 g.tiles['0,0'].enemies=[colossus];colossus.hp=1;
 for(const [id,anchor] of Object.entries(g.campaign.c56Quest.objectives))anchor.hp=id==='L227#0'?1:0;
 for(const hero of party){g.xp[hero]=9000;g.levels[hero]=13;}
 g.equipped.Aldric={Weapon:'EQ008',Armor:'EQ093',Shield:'EQ079',Offhand:null,Accessory:[]};
 g.inventory.Aldric=['EQ008','EQ093','EQ079'].map(id=>({key:'equipment:'+id,kind:'equipment',id,qty:1}));
 g.partyQuestItems=[];g.equipmentDecks.Epic=['EQ057','EQ066'];g.gold=37;
 g.round=4;g.phase='Hero Phase';g.actions=3;g.activeHero='Aldric';
}
function inspectBlackSunKey(game=g){
 const c=game.campaign,q=c.c56Quest;
 return {quest:c.currentQuest,status:c.questStatus.Q069,sunfall:c.c6Sunfall,items:game.partyQuestItems,
  objectives:Object.values(q.objectives||{}).map(row=>row.hp),
  boss:Object.values(game.tiles).flatMap(tile=>tile.enemies||[]).find(enemy=>enemy.enemyId==='E123')?.hp??0,
  routes:Object.values(game.tiles).filter(tile=>tile.revealed!==false&&!tile.unrevealed&&!tile.faceDown).map(tile=>tile.id).sort(),
  ascent:q.counters?.ascent,pool:game.pool.map(tile=>tile.id).sort(),reserved:Object.keys(q.flags.gated||{}),
  rewards:Object.values(c.questRewardReceipts33622||{}).filter(receipt=>receipt.quest==='Q069').map(receipt=>receipt.questItems)};
}
async function earnNativeBlackSunKey(page,read){
 await page.evaluate(()=>{Math.random=()=>0.999});
 await page.locator('#attack').click({timeout:5000});
 await expect.poll(async()=>{await declineEnemyReaction(page);return read()},{timeout:10000})
  .toMatchObject({quest:'Q069',status:'Available',boss:0,items:[]});
 await page.locator('#questObjectiveStatus button[data-q069-anchor="L227#0"]').click({timeout:5000});
 await expect.poll(read,{timeout:12000}).toMatchObject({quest:'Q069',status:'Completed',boss:0,sunfall:2,items:['LT189']});
}
async function openNativeZenithRoad(page){
 const proceed=page.getByRole('button',{name:/^Proceed to Downtime/});
 if(await proceed.isVisible())await proceed.click({timeout:6000});
 const packetStart=await page.evaluate(()=>questPackets.length);
 await page.locator('#questTransition').getByRole('button',{name:'Advance to WE024',exact:true}).click({timeout:8000});
 await page.waitForFunction(()=>g.campaign.activeEvent==='WE024'&&g.campaign.downtime,null,{timeout:12000}).catch(async error=>{
  const state=await page.evaluate(start=>({event:g.campaign.activeEvent,quest:g.campaign.currentQuest,day:g.campaign.day,
   downtime:g.campaign.downtime,turn:ascRoomTurn33618.state(),exploration:g.campaign.afterQuestExplore32920,
   packets:questPackets.slice(start).map(message=>[message.type,message.data?.reason]),log:g.adventureLog.slice(0,8)}),packetStart);
  throw new Error('WE024 transition did not settle '+JSON.stringify(state),{cause:error});
 });
 await beginBeaconOrChains(page,'Q071');
}
async function placeNativeZenithRoute(page){
 const first=await deepCoastExplore(page,['L229','L231'],'N');
 const second=first==='L229'?'L231':'L229';
 return {first,second};
}

test('Black Sun Key: solo physical Q069 award opens the actual Q071 Crown Chamber with three route Locations',async({page})=>{
 test.setTimeout(65000);
 await open(page);
 await page.evaluate(source=>{init('Q001',['Aldric']);(0,eval)('('+source+')')();lobbyClose();render()},prepareBlackSunKey.toString());
 const read=()=>page.evaluate(inspectBlackSunKey);
 await earnNativeBlackSunKey(page,read);
 await openNativeZenithRoad(page);
 expect(await read()).toMatchObject({quest:'Q071',items:['LT189'],routes:['L228'],reserved:['L233'],ascent:0});
 const {second}=await placeNativeZenithRoute(page);
 expect((await read()).reserved).toEqual(['L233']);
 await deepCoastExplore(page,[second],'E');
 await expect.poll(read).toMatchObject({routes:['L228','L229','L231'],reserved:[],pool:['L230','L232','L233'],items:['LT189']});
 await expect.poll(async()=>{
  await declineEnemyReaction(page);
  return page.evaluate(()=>g.phase==='Hero Phase'&&heroActionCount('Aldric')>0);
 },{timeout:12000}).toBe(true);
 await deepCoastExplore(page,['L233'],'S');
 await expect.poll(read).toMatchObject({routes:['L228','L229','L231','L233'],items:['LT189']});
 const saved=await page.evaluate(()=>buildSaveFile('Road to Zenith — earned Black Sun Key'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready());
 await page.evaluate(payload=>{lobbyClose();applyLoadedSave(payload)},saved);
 await expect.poll(read).toMatchObject({routes:['L228','L229','L231','L233'],items:['LT189']});
});

test('Black Sun Key: hosted native Colossus defeat and final paid Anchor produce one Key and real Crown Chamber placement',async({browser})=>{
 test.setTimeout(75000);
 const connected=await room(browser,2,{hostHero:'Aldric',fromDisk:true,orderedJoin:true,restoreRound:4,prepare:prepareBlackSunKey});
 const [host,peer]=connected.pages;
 const read=async page=>page.evaluate(inspectBlackSunKey,await canonical(page));
 try{
  await claimDeepheartTurn(host,'Aldric');
  await earnNativeBlackSunKey(host,()=>read(host));
  expect(await read(peer)).toMatchObject({status:'Completed',items:['LT189'],rewards:[['LT189']]});
  await openNativeZenithRoad(host);
  await peer.waitForFunction(()=>g.campaign.currentQuest==='Q071',null,{timeout:10000});
  await claimDeepheartTurn(host,'Aldric');
  expect(await read(host)).toMatchObject({quest:'Q071',routes:['L228'],reserved:['L233'],items:['LT189']});
  const {second}=await placeNativeZenithRoute(host);
  expect((await read(host)).reserved).toEqual(['L233']);
  await deepCoastExplore(host,[second],'E');
  await expect.poll(()=>read(peer)).toMatchObject({routes:['L228','L229','L231'],reserved:[],pool:['L230','L232','L233']});
  if(await host.evaluate(()=>heroActionCount('Aldric')<=0))await finishDeepheartRound(connected);
  await deepCoastExplore(host,['L233'],'S');
  const chamber={routes:['L228','L229','L231','L233'],reserved:[],pool:['L230','L232'],items:['LT189'],rewards:[['LT189']]};
  await expect.poll(()=>read(peer)).toMatchObject(chamber);
  await rejoinBeaconOrChains(peer,connected.code,'Q071');
  await expect.poll(()=>read(peer)).toMatchObject(chamber);
 }finally{await connected.close()}
});


function prepareWE001InspiredSolo(){
 init('Q003',['Aldric','Lyra']);
 lobbySetMultiplayerControls('local','WE001-INSPIRED-SOLO','Aldric');lobbyClose();
 const history=['Q001','Q002','Q003'].map((quest,index)=>({event:'WE001',quest,outcome:'Completed',day:index+1}));
 Object.assign(g.campaign,{instanceId32537:'we001-inspired-solo-opening',activeEvent:'WE001',currentQuest:'Q003',
  day:4,downtime:true,questStatus:{Q001:'Completed',Q002:'Completed',Q003:'Completed'},
  history,lastQuestOutcome:history.at(-1),effects:[],heroFates:{},
  afterQuestExplore32920:{active:false,quest:'Q003'},afterQuestExploreDismissed32920:{Q003:true}});
 g.xp={Aldric:200,Lyra:300};g.levels={Aldric:2,Lyra:2};g.gold=37;
 g.tiles['0,0'].enemies=[];render();
}

function inspectWE001InspiredSolo(){
 const c=g.campaign,details=hero=>{
  const body=ascStatusRules33627.body(g,hero);
  return {condition:ascStatusRules33627.has(body,'Inspired'),
   sources:(body.statusDurations33628?.Inspired?.sources||[]).map(entry=>entry.source)};
 };
 return {event:c.activeEvent,quest:c.currentQuest,downtime:c.downtime,receipt:c.we001OpeningInspiration1061??null,
  round:g.round,xp:g.xp,gold:g.gold,aldric:details('Aldric'),lyra:details('Lyra')};
}

test('WE001 solo Advance and first WE002 setup give each Hero Inspired until their own first End',async({page},info)=>{
 const none={condition:false,sources:[]},inspired={condition:true,sources:['WE001']};
 const view=()=>page.evaluate(inspectWE001InspiredSolo);
 await open(page);
 await page.evaluate(prepareWE001InspiredSolo);
 const before=await view();
 expect(before).toMatchObject({event:'WE001',quest:'Q003',downtime:true,receipt:null,gold:37,
  xp:{Aldric:200,Lyra:300},aldric:none,lyra:none});
 const transition=page.locator('#questTransition');
 await transition.getByRole('button',{name:/^Advance to WE002/}).click();
 const waiting={event:'WE002',quest:'Q004',downtime:true,receipt:{state:'pending'},gold:37,
  xp:{Aldric:250,Lyra:350},aldric:none,lyra:none};
 await expect.poll(view).toMatchObject(waiting);
 const pending=await view();
 await transition.getByRole('button',{name:/^Begin Q004/}).click();
 const opening={...waiting,downtime:false,round:1,receipt:{state:'applied',quest:'Q004',heroes:['Aldric','Lyra']},
  aldric:inspired,lyra:inspired};
 const narrative=page.locator('#questNarrativeBegin3341');
 await expect(async()=>{
  if(await narrative.isVisible())await narrative.click();
  expect(await view()).toMatchObject(opening);
 }).toPass({timeout:10000});
 await declineDeepheartVisit(page);
 const opened=await view();
 await expect.poll(()=>page.evaluate(()=>controlledHero())).toBe('Aldric');
 const pass=page.locator('#pass32521');
 await expect(pass).toBeEnabled();
 await pass.click();
 await expect.poll(view).toMatchObject({...opening,aldric:none});
 const firstEnded=await view();
 const save=await page.evaluate(()=>buildSaveFile('WE001 opening after Aldric’s first End'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready()&&window.ascEnemyRuntime1074?.ready());
 await page.evaluate(state=>{applyLoadedSave(state);lobbyClose()},save);
 await expect.poll(view).toEqual(firstEnded);
 const restored=await view();
 await declineDeepheartVisit(page);
 await page.evaluate(()=>{if(controlledHero()!=='Lyra')switchHero('Lyra')});
 await expect.poll(()=>page.evaluate(()=>controlledHero())).toBe('Lyra');
 expect((await view()).lyra).toEqual(inspired);
 await expect(pass).toBeEnabled();
 await pass.click();
 const {round,...after}=opening;
 await expect.poll(view).toMatchObject({...after,aldric:none,lyra:none});
 const ended=await view();
 await info.attach('we001-first-we002-inspired',{body:JSON.stringify({before,pending,opened,firstEnded,restored,ended}),contentType:'application/json'});
});


function prepareWE001Q004Roster({outcome}){
 const all=outcome==='all',partial=outcome==='partial',expired=['expired','floor','partial'].includes(outcome);
 const current=outcome==='main'||partial?'Q002':'Q003';
 init(current,['Aldric']);
 lobbySetMultiplayerControls('local','WE001-Q004-ROSTER','Aldric');lobbyClose();
 const c=g.campaign,history=[{event:'WE001',quest:'Q001',outcome:'Completed',day:1}];
 c.instanceId32537='we001-q004-roster-'+outcome;
 if(expired&&!ascMasterworksDowntimeCapability1061.activateFresh(g))
  throw Error('Expected a fresh actual Masterworks campaign before restoring its later checkpoint.');
 if(partial)history.push(
  {event:'WE001',quest:'Q002',outcome:'Retreated',day:2},
  {event:'WE001',quest:'Q003',outcome:'Completed',day:3},
  {event:'WE001',quest:'Q002',outcome:'Failed',day:4});
 else if(expired)history.push(
  {event:'WE001',quest:'Q002',outcome:'Retreated',day:2},
  {event:'WE001',quest:'Q002',outcome:'Failed',day:3},
  {event:'WE001',quest:'Q003',outcome:'Retreated',day:4});
 else{
  history.push({event:'WE001',quest:'Q002',outcome:'Completed',day:2});
  if(all)history.push({event:'WE001',quest:'Q003',outcome:'Completed',day:3});
 }
 Object.assign(c,{activeEvent:'WE001',currentQuest:current,
  day:expired?5:all?4:3,downtime:!expired,history,lastQuestOutcome:history.at(-1),
  questStatus:{Q001:'Completed',Q002:expired?'Available':'Completed',Q003:all||partial?'Completed':'Available'},
  afterQuestExplore32920:{active:false,quest:current},afterQuestExploreDismissed32920:{[current]:true},
  heroFates:{},effects:[]});
 g.reputation=outcome==='floor'?-5:4;g.xp.Aldric=200;g.levels.Aldric=2;g.gold=37;
 g.tiles['0,0'].enemies=[];g.phase='Hero Phase';g.actions=3;
 render();
}

function inspectWE001Q004Roster(){
 const c=g.campaign,q=c.genericQuest;
 return {event:c.activeEvent,quest:c.currentQuest,downtime:c.downtime,day:c.day,general:g.reputation,xp:g.xp.Aldric,
  last:c.lastQuestOutcome,ledger:c.questStatus,actions:g.actions,opening:q?.flags?.startingScouts3304===true,
  trails:q?.counters?.trails??null,forestPlaced:q?.flags?.q004CanonicalReveals1061?.L001===true,
  roster:Object.entries(g.tiles).flatMap(([key,tile])=>(tile.enemies||[]).filter(enemy=>enemy.hp>0).map(enemy=>({
   key,location:tile.id,id:ascEnemyWorld1074.enemyId(enemy),openingScout:ascQ004ScoutJournal1061.isOpeningScout(g,enemy),
   uid:enemy.roomEnemyId3301??enemy.enemyUid1074??null
  })))};
}

for(const outcome of ['all','main','expired','floor','partial'])test(`WE001 solo ${outcome} settlement sets the first paid Q004 reveal roster`,async({page},info)=>{
 const expired=['expired','floor','partial'].includes(outcome),current=outcome==='partial'?'Q002':'Q003';
 const reputation=outcome==='floor'?-5:4;
 await open(page);await page.evaluate(prepareWE001Q004Roster,{outcome});
 const read=()=>page.evaluate(inspectWE001Q004Roster);
 const before=await read();
 expect(before).toMatchObject({event:'WE001',downtime:!expired,general:reputation,xp:200,roster:[]});
 if(expired){
  await page.locator('#campaignRetreatTop').click();
  const confirmation=page.getByRole('dialog',{name:`Retreat from ${current}?`,exact:true});
  await expect(confirmation).toContainText('consumes the current Campaign Day');
  await confirmation.getByRole('button',{name:'Retreat Quest',exact:true}).click();
 }else await page.locator('#questTransition').getByRole('button',{name:/^Advance to WE002/}).click();
 await expect.poll(read).toMatchObject({event:'WE002',quest:'Q004',day:1,downtime:true,
  general:outcome==='expired'?3:reputation,xp:outcome==='all'?250:200,roster:[]});
 const advanced=await read();
 if(expired)expect(advanced.last).toMatchObject({quest:current,outcome:'Retreated',day:5});
 if(outcome==='partial')expect(advanced.ledger).toMatchObject({Q001:'Completed',Q002:'Failed',Q003:'Completed'});
 await page.locator('#questTransition').getByRole('button',{name:/^Begin Q004/}).click();
 const narrative=page.locator('#questNarrativeBegin3341');
 await expect(async()=>{
  if(await narrative.isVisible())await narrative.click();
  expect(await read()).toMatchObject({quest:'Q004',downtime:false,opening:false,trails:0,roster:[]});
 }).toPass({timeout:10000});
 await declineDeepheartVisit(page);
 await page.evaluate(()=>{
  const index=g.pool.findIndex(tile=>tile.id==='L001');
  if(index<0)throw Error('Missing the actual Q004 Forest Path card.');
  g.pool.unshift(g.pool.splice(index,1)[0]);
  // Isolate the scripted reveal from the later ordinary Travel Deck.
  g.encDeck=[];render();
 });
 const opening=await read();
 await expect.poll(()=>page.evaluate(()=>heroActionCount('Aldric'))).toBeGreaterThan(0);
 await page.locator('#explore').click();
 await expect(page.locator('#locName')).toContainText('L001');
 const choice=page.locator('#placements').getByRole('button',{name:/^Place [NSEW] ·/}).first();
 await expect(choice).toBeVisible();
 await choice.click();
 const scout={location:'L001',id:'E004',openingScout:true};
 const raider={location:'L001',id:'E001',openingScout:false};
 const roster=outcome==='all'?[scout]:outcome==='expired'||outcome==='floor'?[scout,scout,raider]:[scout,scout];
 await expect.poll(read).toMatchObject({event:'WE002',quest:'Q004',downtime:false,opening:true,
  forestPlaced:true,trails:1,actions:opening.actions-1,roster});
 const revealed=await read();
 expect(revealed.roster).toHaveLength(roster.length);
 const save=await page.evaluate(()=>buildSaveFile('Q004 first actual reveal after WE001'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready()&&window.ascEnemyRuntime1074?.ready());
 await page.evaluate(value=>{applyLoadedSave(value);lobbyClose()},save);
 await expect.poll(read).toEqual(revealed);
 await info.attach('we001-q004-first-paid-reveal',{body:JSON.stringify({outcome,before,advanced,opening,revealed,restored:await read()}),contentType:'application/json'});
});

test('WE001 solo all-three settlement awards XP to Downed Lyra and preserves a Lost Hero',async({page},info)=>{
 await open(page);
 await page.evaluate(()=>{
  init('Q003',['Aldric','Lyra','Seraphine']);
  lobbySetMultiplayerControls('local','WE001-XP','Aldric');lobbyClose();
  const history=['Q001','Q002','Q003'].map((quest,index)=>({event:'WE001',quest,outcome:'Completed',day:index+1}));
  Object.assign(g.campaign,{instanceId32537:'we001-down-saved',downtime:true,activeEvent:'WE001',currentQuest:'Q003',day:4,
   history,lastQuestOutcome:history.at(-1),questStatus:{Q001:'Completed',Q002:'Completed',Q003:'Completed'},
   afterQuestExplore32920:{active:false,quest:'Q003'},afterQuestExploreDismissed32920:{Q003:true},heroFates:{
    Lyra:{status:'Downed',quest:'Q003',day:3},Seraphine:{status:'Lost',quest:'Q003',day:3}}});
  Object.assign(g,{xp:{Aldric:200,Lyra:475,Seraphine:300},levels:{Aldric:2,Lyra:2,Seraphine:2}});
  g.lyra.hp=0;g.seraphine.hp=0;render();
 });
 const read=()=>page.evaluate(()=>{
  const participants=['Aldric','Lyra','Seraphine'];
  const partyProgress=values=>Object.fromEntries(participants.map(hero=>[hero,values[hero]]));
  return {event:g.campaign.activeEvent,quest:g.campaign.currentQuest,day:g.campaign.day,downtime:g.campaign.downtime,
   xp:partyProgress(g.xp),levels:partyProgress(g.levels),hp:{Lyra:g.lyra.hp,Seraphine:g.seraphine.hp},fates:g.campaign.heroFates,
   inspiration:g.campaign.we001OpeningInspiration1061??null};
 });
 const before=await read();
 expect(before).toMatchObject({event:'WE001',downtime:true,xp:{Aldric:200,Lyra:475,Seraphine:300},
  hp:{Lyra:0,Seraphine:0},inspiration:null});
 await page.locator('#questTransition').getByRole('button',{name:/^Advance to WE002/}).click();
 const expected={...before,event:'WE002',quest:'Q004',day:1,xp:{Aldric:250,Lyra:525,Seraphine:300},
  levels:{Aldric:2,Lyra:3,Seraphine:2},inspiration:{state:'pending'}};
 await expect.poll(read).toEqual(expected);
 const settled=await read();
 const save=await page.evaluate(()=>buildSaveFile('Goblin Raids XP settlement with Downed Lyra'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready()&&window.ascWorldEventChain33627?.ready());
 await page.evaluate(value=>{applyLoadedSave(value);lobbyClose()},save);
 await expect.poll(read).toEqual(expected);
 await info.attach('we001-goblin-raids-down-hero-xp',{body:JSON.stringify({before,settled,restored:await read()}),contentType:'application/json'});
});

test('World Event: a rapid hosted Advance waits for the completed Quest Downtime save',async({browser},info)=>{
 test.setTimeout(65000);
 const connected=await room(browser,2,{hostHero:'Aldric',fromDisk:true,orderedJoin:true,restoreRound:4,prepare:prepareBlackSunKey});
 const [host,peer]=connected.pages;
 const read=async page=>page.evaluate(inspectBlackSunKey,await canonical(page));
 try{
  await claimDeepheartTurn(host,'Aldric');
  await earnNativeBlackSunKey(host,()=>read(host));
  await expect(host.getByRole('button',{name:/^Proceed to Downtime/})).toBeVisible();
  const before=await host.evaluate(()=>{
   const cursor=questPackets.length,revision=mpRoomRevision;
   window.worldEventAdvanceSent=[];
   const send=mpSend;
   mpSend=function(type,data){if(type==='WORLD_EVENT_ADVANCE_33627')worldEventAdvanceSent.push(data);return send.apply(this,arguments)};
   const button=label=>[...document.querySelectorAll('#questTransition button')].find(control=>control.textContent.trim().startsWith(label));
   button('Proceed to Downtime').click();
   const advance=button('Advance to WE024');
   if(!advance||advance.disabled)throw new Error('The normal Advance control is unavailable after Proceed.');
   advance.click();
   return {cursor,revision};
  });
  await host.waitForFunction(cursor=>questPackets.slice(cursor).some(({type})=>/^WORLD_EVENT_ADVANCE_(ACK|REJECTED)_33627$/.test(type)),before.cursor);
  const observed=await host.evaluate(({cursor})=>questPackets.slice(cursor).flatMap(({type,revision,data})=>{
   if(type==='STATE'&&data?.game?.campaign?.downtime===true)return [{type,revision,event:data.game.campaign.activeEvent}];
   if(/^WORLD_EVENT_ADVANCE_(ACK|REJECTED)_33627$/.test(type))return [{type,revision,reason:data?.reason,receipt:data?.receipt}];
   return [];
  }),before);
  const sent=await host.evaluate(()=>worldEventAdvanceSent);
  await info.attach('rapid-hosted-world-event-advance',{body:JSON.stringify({before,observed,sent}),contentType:'application/json'});
  const committed=observed.find(({type})=>type==='WORLD_EVENT_ADVANCE_ACK_33627');
  const saved=observed.find(({type,event})=>type==='STATE'&&event==='WE023');
  expect(observed).toEqual(expect.arrayContaining([
   expect.objectContaining({type:'STATE',event:'WE023'}),
   expect.objectContaining({type:'WORLD_EVENT_ADVANCE_ACK_33627'}),
  ]));
  expect(saved.revision).toBeGreaterThan(before.revision);
  expect(committed.revision).toBeGreaterThan(saved.revision);
  expect(sent).toEqual([expect.objectContaining({fromEvent:'WE023',fromQuest:'Q069',baseRevision:saved.revision})]);
  await peer.waitForFunction(()=>g.campaign.activeEvent==='WE024'&&g.campaign.downtime===true);
  expect(await read(peer)).toMatchObject({items:['LT189']});
 }finally{await connected.close()}
});

test('Quest transition: Q054 Ghost Fleet aid cancels the first odd Bell reinforcement and persists in a solo save',async({page})=>{
 await open(page);
 await page.evaluate(source=>{
  init('Q001',['Rowan']);(0,eval)('('+source+')')({bossHp:14,bellHp:2,ghostFleet:true});
  lobbyClose();g.activeHero='Rowan';runtimeHeroState('Rowan').actions=3;render();
 },prepareCathedralCombat.toString());
 const bell=cathedralBellButton(page,'L183#0');
 const measure=()=>page.evaluate(()=>{
  const c=g.campaign,quest=c.c56Quest;
  return {actions:heroActionCount('Rowan'),bells:Object.values(quest.objectives).map(row=>row.hp),
   cancelled:quest.flags.ghostCancelUsed===true,enemies:g.tiles['0,0'].enemies.map(enemy=>enemy.enemyId),
   status:c.questStatus.Q054,items:g.partyQuestItems};
 });
 await expect(bell).toBeEnabled();
 await bell.click();
 await expect.poll(measure).toEqual({actions:2,bells:[1,2],cancelled:false,enemies:['E100'],status:'Available',items:['LT181']});
 await bell.click();
 const cancelled={actions:1,bells:[0,2],cancelled:true,enemies:['E100'],status:'Available',items:['LT181']};
 await expect.poll(measure).toEqual(cancelled);
 await expect(bell).toHaveCount(0);
 const saved=await page.evaluate(()=>buildSaveFile('Cathedral Below — after Ghost Fleet aid'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready());
 await page.evaluate(payload=>{lobbyClose();applyLoadedSave(payload)},saved);
 await expect.poll(measure).toEqual(cancelled);
});

test('Quest transition: Q054 real room boss defeat silences the Choir and commits one finite Epic reward after rejoin',async({browser})=>{
 const connected=await room(browser,2,{fromDisk:true,orderedJoin:true,restoreRound:3,prepare:prepareCathedralCombat});
 const [host,peer]=connected.pages;
 try{
  await claimBreakwaterTurn(host,'Rowan');
  const before=await canonical(host);
  expect(await host.evaluate(inspectCathedral,before)).toMatchObject({round:3,status:'Available',doomtide:5,gold:37,
   bells:[cathedralBell('L183#0',0),cathedralBell('L183#1',0),cathedralBell('L184#0',0)],enemies:[cathedralEnemy('E100',1)],
   history:[],awards:[],xp:{Rowan:6500,Lyra:6500}});
  expect(before.equipmentDecks.Epic).toEqual(['EQ057','EQ066']);
  await host.locator('#attack').click();
  await host.waitForFunction(()=>g.campaign.questStatus.Q054==='Completed',null,{timeout:15000});
  await expect.poll(async()=>Object.values((await canonical(host)).campaign.questRewardReceipts33622||{})
   .filter(receipt=>receipt.quest==='Q054').length,{timeout:10000}).toBe(1).catch(async error=>{
   throw new Error(JSON.stringify(await cathedralTrace(host)),{cause:error});
  });
  const completed=await canonical(host),projected=await host.evaluate(inspectCathedral,completed);
  expect(projected).toMatchObject({status:'Completed',resolved:true,doomtide:4,gold:287,xp:{Rowan:6800,Lyra:6800},enemies:[],
   history:[{quest:'Q054',event:'WE018',outcome:'Completed',day:2}],awards:[{quest:'Q054',event:'WE018',day:2}]});
  const proof={bellHealth:{'L183#0':0,'L183#1':0,'L184#0':0},removedBellId:null,round4:null,reductionEligible:true,
   defeatedBoss:{uid:before.tiles['0,0'].enemies[0].roomEnemyId3301,tileKey:'0,0',locationId:'L183',round:3,hp:0}};
  expect(completed.campaign.lastQuestOutcome.q054Cathedral).toMatchObject(proof);
  expect(projected.awards[0].q054Cathedral).toMatchObject(proof);
  expect(completed.campaign.c5DrownedChoirSilenced).toBe(true);
  expect(completed.equipmentDecks.Epic).toEqual(['EQ066']);
  expect(completed.inventory.Rowan.filter(item=>item.id==='EQ057')).toEqual([{key:'equipment:EQ057',kind:'equipment',id:'EQ057',qty:1}]);
  expect(completed.inventory.Lyra.some(item=>item.id==='EQ057')).toBe(false);
  const saved=JSON.parse(fs.readFileSync(path.join(server.dir,`${connected.code}.json`),'utf8')).state.game;
  expect(await host.evaluate(inspectCathedral,saved)).toEqual(projected);
  await rejoinCathedral(peer,connected.code);
  await expect.poll(()=>peer.evaluate(inspectCathedral)).toEqual(projected);
  const reopened=await canonical(peer);
  expect(reopened.equipmentDecks.Epic).toEqual(['EQ066']);
  expect(reopened.inventory.Rowan.filter(item=>item.id==='EQ057')).toEqual(completed.inventory.Rowan.filter(item=>item.id==='EQ057'));
 }finally{await connected.close()}
});

function prepareMaelstromOpening(){
 const party=[...g.partyHeroes];
 init('Q054',party);
 const watch={event:'WE018',quest:'Q052',day:1,outcome:'Completed'};
 const cathedral={event:'WE018',quest:'Q054',day:2,outcome:'Completed'};
 Object.assign(g.campaign,{instanceId32537:'maelstrom-opening-native',masterworksDowntime1061:true,
  masterworksDowntimeAuthority1061:'maelstrom-opening-native',currentQuest:'Q054',activeEvent:'WE018',day:3,downtime:true,
  questStatus:{Q052:'Completed',Q053:'Available',Q054:'Completed'},lastQuestOutcome:cathedral,history:[watch,cathedral],
  afterQuestExplore32920:{active:false,quest:'Q054'},afterQuestExploreDismissed32920:{Q054:true},
  c5Doomtide:2,c5BreakwaterHolds:true,c5DrownedChoirSilenced:true});
 Object.assign(g.campaign.c56Quest,{resolved:true});
 for(const bell of Object.values(g.campaign.c56Quest.objectives))bell.hp=0;
 for(const tile of Object.values(g.tiles))tile.enemies=[];
 for(const hero of party){g.xp[hero]=6500;g.levels[hero]=11;}
 g.gold=37;g.round=10;g.phase='Hero Phase';
}

function inspectMaelstrom(game=g){
 const c=game.campaign,state=c.c56Quest;
 return {event:c.activeEvent,quest:c.currentQuest,status:c.questStatus.Q055,downtime:c.downtime,day:c.day,doomtide:c.c5Doomtide,
  round:game.round,phase:game.phase,storm:state?.counters?.storm,resolved:state?.resolved,
  locations:Object.values(game.tiles).map(tile=>tile.id).sort(),pool:(game.pool||[]).map(tile=>tile.id).sort(),
  reserved:state?.flags?.gated?.L189?.id??null,release:state?.flags?.q055ChainworksReleased33627??null,
  enemies:Object.values(game.tiles).flatMap(tile=>(tile.enemies||[]).filter(enemy=>enemy.hp>0)
   .map(enemy=>({id:enemy.enemyId||enemy.workbookId,hp:enemy.hp,location:tile.id}))).sort((left,right)=>left.id.localeCompare(right.id)),
  history:(c.history||[]).filter(row=>row.quest==='Q055'),awards:Object.values(c.questRewardReceipts33622||{}).filter(row=>row.quest==='Q055'),
  gold:game.gold,xp:Object.fromEntries(game.partyHeroes.map(hero=>[hero,game.xp[hero]]))};
}

const MAELSTROM_OPENING={event:'WE019',quest:'Q055',status:'Available',downtime:false,day:1,doomtide:2,round:1,phase:'Hero Phase',
 storm:0,resolved:false,locations:['L179'],pool:['L180','L185','L186','L187'],reserved:'L189',release:null,enemies:[],history:[],awards:[],gold:37};

async function advanceToMaelstrom(page){
 await page.locator('#questTransition').getByRole('button',{name:'Advance to WE019',exact:true}).click();
 await page.waitForFunction(()=>g.campaign.activeEvent==='WE019'&&g.campaign.currentQuest==='Q055'&&g.campaign.downtime);
}

async function beginMaelstrom(page){
 await page.locator('#questTransition').getByRole('button',{name:/^Begin Q055/}).click();
 await page.locator('#questNarrativeBegin3341').click();
}

async function rejoinMaelstrom(page,code,hero='Lyra'){
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready());
 await page.evaluate(recordQuestPackets);
 await page.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpConnect()},{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&document.body.dataset.ascAdventureActive==='1'&&g.campaign.currentQuest==='Q055');
}

test('Quest transition: Q055 solo advances completed Cathedral Below, plays the full route and earns victory once',async({page})=>{
 await open(page);
 page.removeAllListeners('dialog');
 page.on('dialog',dialog=>{
  if(dialog.type()==='prompt'&&/^Choose target:/i.test(dialog.message())){
   const chosen=dialog.message().split('\n').map(line=>line.match(/^\s*(\d+)\.\s+(?:Tempest Herald|Kraken Spawn)\b/)).find(Boolean);
   if(chosen)return dialog.accept(chosen[1]);
  }
  return dialog.dismiss();
 });
 await page.evaluate(source=>{
  init('Q001',['Aldric']);(0,eval)('('+source+')')();lobbyClose();
  const equipment={Weapon:'EQ008',Armor:'EQ093',Shield:'EQ079',Offhand:null,Accessory:[]};
  g.equipped.Aldric=equipment;
  g.inventory.Aldric=Object.values(equipment).filter(id=>typeof id==='string').map(id=>({key:'equipment:'+id,kind:'equipment',id,qty:1}));
  render();
 },prepareMaelstromOpening.toString());
 await advanceToMaelstrom(page);
 await beginMaelstrom(page);
 await expect.poll(()=>page.evaluate(inspectMaelstrom)).toMatchObject({...MAELSTROM_OPENING,xp:{Aldric:6500}});
 await page.evaluate(()=>{
  g.pool=['L185','L186','L187','L180'].map(id=>g.pool.find(tile=>tile.id===id));
  g.encDeck=[{...g.encDeck.find(card=>card.id==='EN080'),fixedSeverity:1}];g.encDiscard=[];
  render();
 });
 const endRound=async round=>{
  await page.locator('#pass32521').click();
  await page.waitForFunction(round=>g.round===round&&g.phase==='Hero Phase',round);
 };
 const moveTo=async tileKey=>{
  await page.locator(`#board .tile[data-key="${tileKey}"] .tname`).click();
  await page.waitForFunction(tileKey=>{const p=heroPos('Aldric');return key(p.x,p.y)===tileKey},tileKey);
  await settleMaelstromArrival(page);
 };
 await exploreMaelstrom(page,'L185','N');
 await exploreMaelstrom(page,'L186','W');
 await endRound(2);
 await moveTo('-1,0');
 await exploreMaelstrom(page,'L187','N');
 await expect.poll(()=>page.evaluate(inspectMaelstrom)).toMatchObject({pool:['L180','L189'],
  release:{round:2,routeIds:['L185','L186','L187']}});
 await endRound(3);
 await exploreMaelstrom(page,'L189','S');
 await expect.poll(()=>page.evaluate(inspectMaelstrom)).toMatchObject({enemies:[{id:'E102',hp:18,location:'L189'},{id:'E104',hp:19,location:'L189'}],storm:1});
 await moveTo('-1,1');
 const before=await page.evaluate(()=>({guards:g.campaign.c56Quest.flags.q055Guards,rep:g.campaign.factionReputation3342?.tidewardens||0}));
 const decline=page.locator('#reactionOverlay #declineReaction');
 const attack=page.locator('#attack');
 for(let attempt=0;attempt<10;attempt++){
  if(await page.evaluate(()=>questStatus('Q055')==='Completed'))break;
  await settleMaelstromArrival(page);
  await attack.click();
  await expect.poll(async()=>{
   if(await decline.isVisible())await decline.click();
   return page.evaluate(()=>questStatus('Q055')==='Completed'||g.phase==='Hero Phase'&&g.actions>0);
  },{timeout:10000}).toBe(true);
 }
 const completed=await page.evaluate(inspectMaelstrom);
 expect(completed).toMatchObject({status:'Completed',resolved:true,doomtide:1,gold:227,xp:{Aldric:6800},enemies:[],
  history:[{quest:'Q055',event:'WE019',outcome:'Completed',day:1}]});
 expect(await page.evaluate(()=>({won:g.campaign.c5MaelstromRouteCharted,rep:g.campaign.factionReputation3342.tidewardens,
  proof:g.campaign.lastQuestOutcome.q055Maelstrom}))).toMatchObject({won:true,rep:before.rep+1,
  proof:{tileKey:'-1,1',hero:'Aldric',revealStorm:1,guards:before.guards,reductionEligible:true}});
 const saved=await page.evaluate(()=>buildSaveFile('Into the Maelstrom — completed'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready());
 await page.evaluate(payload=>{lobbyClose();applyLoadedSave(payload)},saved);
 await expect.poll(()=>page.evaluate(inspectMaelstrom)).toEqual(completed);
});

test('Quest transition: Q055 two-client room advances the completed Cathedral and commits the new Quest opening',async({browser})=>{
 const connected=await room(browser,2,{fromDisk:true,orderedJoin:true,prepare:prepareMaelstromOpening});
 const [host,peer]=connected.pages;
 try{
  const before=await canonical(host);
  expect(before.campaign).toMatchObject({activeEvent:'WE018',currentQuest:'Q054',questStatus:{Q052:'Completed',Q054:'Completed'},downtime:true});
  await advanceToMaelstrom(host);
  const advance=await host.evaluate(()=>questPackets.find(packet=>packet.type==='WORLD_EVENT_ADVANCE_ACK_33627')?.data.state.game);
  expect(advance?.campaign).toMatchObject({activeEvent:'WE019',currentQuest:'Q055',day:1,downtime:true});
  await beginMaelstrom(host);
  await host.waitForFunction(()=>ascQuestTransition33626.result(),null,{timeout:15000});
  const result=await host.evaluate(()=>ascQuestTransition33626.result());
  expect(result.accepted,result.reason).toBe(true);
  const expected={...MAELSTROM_OPENING,xp:{Rowan:6500,Lyra:6500}};
  for(const observer of connected.pages)await expect.poll(()=>observer.evaluate(inspectMaelstrom)).toMatchObject(expected);
  const started=await canonical(host);
  expect(await host.evaluate(inspectMaelstrom,started)).toMatchObject(expected);
  expect(started.campaign.history).toEqual(before.campaign.history);
  await rejoinMaelstrom(peer,connected.code);
  await expect.poll(()=>peer.evaluate(inspectMaelstrom)).toMatchObject(expected);
 }finally{await connected.close()}
});

function prepareMaelstromRoute({progress='opening'}={}){
 const party=[...g.partyHeroes];
 init('Q055',party);
 const watch={event:'WE018',quest:'Q052',day:1,outcome:'Completed'};
 const cathedral={event:'WE018',quest:'Q054',day:2,outcome:'Completed'};
 Object.assign(g.campaign,{instanceId32537:'maelstrom-route-native',masterworksDowntime1061:true,
  masterworksDowntimeAuthority1061:'maelstrom-route-native',currentQuest:'Q055',activeEvent:'WE019',day:1,downtime:false,
  questStatus:{Q052:'Completed',Q053:'Available',Q054:'Completed',Q055:'Available',Q056:'Available',Q057:'Available'},
  lastQuestOutcome:cathedral,history:[watch,cathedral],afterQuestExplore32920:{active:false,quest:'Q054'},
  afterQuestExploreDismissed32920:{Q054:true},c5Doomtide:2,c5BreakwaterHolds:true,c5DrownedChoirSilenced:true});
 g.pool=['L185','L186','L187','L180'].map(id=>g.pool.find(tile=>tile.id===id));
 const encounter=g.encDeck.find(card=>card.id==='EN080');
 g.encDeck=[{...encounter,fixedSeverity:1}];g.encDiscard=[];
 for(const hero of party){g.xp[hero]=6500;g.levels[hero]=11;}
 g.gold=37;g.round=1;g.phase='Hero Phase';
 if(progress==='opening')return;
 const state=g.campaign.c56Quest,endpoint=progress==='endpoint';
 const route=endpoint?[['0,-1','L185'],['-1,0','L186'],['-1,-1','L187'],['-1,1','L189']]:[['0,-1','L185'],['0,-2','L186']];
 for(const [key,id] of route){
  const tile=id==='L189'?state.flags.gated.L189:g.pool.find(tile=>tile.id===id);
  g.pool=g.pool.filter(tile=>tile.id!==id);
  g.tiles[key]={...tile,revealed:true,visited:endpoint,enemies:[]};
  state.flags.revealed[id]=true;
 }
 if(!endpoint)return;
 g.round=5;g.campaign.c5Doomtide=4;state.counters.storm=4;
 delete state.flags.gated.L189;
 state.flags.q055ChainworksReleased33627={round:2,routeIds:['L185','L186','L187']};
 state.flags.q055RevealStorm=4;
 state.flags.q055Guards=['q055-fixture-herald','q055-fixture-kraken'];
 state.flags.q055DefeatedGuards=['q055-fixture-kraken'];
 g.tiles['-1,1'].enemies=[{...encounterEnemy320('E104'),enemyId:'E104',enemyUid1074:'q055-fixture-herald',hp:1}];
 Object.assign(runtimeHeroState('Rowan'),{x:-1,y:1});
}

async function settleMaelstromArrival(page){
 const encounter=await page.evaluate(()=>pEnc?.card?.id);
 if(encounter){
  expect(encounter).toBe('EN080');
  await page.locator('#resolveEnc').click();
  await page.waitForFunction(()=>!pEnc);
 }
 const visit=page.locator('#firstVisitDialog1061');
 if(!await visit.isVisible())return !!encounter;
 await visit.getByRole('button',{name:/Decline this feature|No eligible option/}).click();
 await expect(visit).toBeHidden();
 return true;
}

async function exploreMaelstrom(page,id,dir){
 const explore=page.locator('#explore');
 await settleMaelstromArrival(page);
 await explore.click({timeout:4000}).catch(async error=>{
  if(!await settleMaelstromArrival(page))throw error;
  await explore.click();
 });
 await page.waitForFunction(id=>pLoc?.id===id,id);
 await page.locator('#placements').getByRole('button',{name:new RegExp(`^Place ${dir} ·`)}).first().click();
 await page.waitForFunction(id=>!pLoc&&Object.values(g.tiles).some(tile=>tile.id===id),id);
}

test('Quest transition: Q055 three actual route Explores release one Chainworks card in the room and after rejoin',async({browser})=>{
 const connected=await room(browser,2,{fromDisk:true,orderedJoin:true,restoreRound:1,prepare:prepareMaelstromRoute});
 const [host,peer]=connected.pages;
 try{
  const measure=async()=>host.evaluate(inspectMaelstrom,await canonical(host));
  expect(await measure()).toMatchObject({locations:['L179'],reserved:'L189',release:null});
  expect(await host.evaluate(()=>legal(g.pool.find(tile=>tile.id==='L186'),heroPos('Rowan')).length)).toBeGreaterThan(0);
  await claimBreakwaterTurn(host,'Rowan');
  await exploreMaelstrom(host,'L185','N');
  await expect.poll(measure).toMatchObject({locations:['L179','L185'],reserved:'L189',release:null,pool:['L180','L186','L187']});
  await exploreMaelstrom(host,'L186','W');
  await expect.poll(measure).toMatchObject({locations:['L179','L185','L186'],reserved:'L189',release:null,pool:['L180','L187']});
  expect((await canonical(host)).roomAuthority3300.actions.Rowan).toBe(1);
  await host.locator('#pass32521').click();
  await claimBreakwaterTurn(peer,'Lyra');
  await peer.locator('#board .tile[data-key="-1,0"]').click();
  await peer.waitForFunction(()=>heroPos('Lyra').x===-1&&heroPos('Lyra').y===0);
  await exploreMaelstrom(peer,'L187','N');
  const release={round:1,routeIds:['L185','L186','L187']};
  const unlocked={locations:['L179','L185','L186','L187'],reserved:null,release,pool:['L180','L189']};
  await expect.poll(measure).toMatchObject(unlocked);
  expect((await canonical(host)).roomAuthority3300.actions.Lyra).toBe(1);
  await rejoinMaelstrom(peer,connected.code);
  await expect.poll(()=>peer.evaluate(inspectMaelstrom)).toMatchObject(unlocked);
  expect(await peer.evaluate(()=>legal(g.pool.find(tile=>tile.id==='L189'),heroPos('Lyra')).length)).toBeGreaterThan(0);
  await claimBreakwaterTurn(peer,'Lyra');
  expect((await canonical(host)).roomAuthority3300.actions.Lyra).toBe(1);
  await exploreMaelstrom(peer,'L189','S');
  await expect.poll(async()=>{
   const game=await canonical(host),flags=game.campaign.c56Quest.flags;
   const guards=Object.values(game.tiles).flatMap(tile=>tile.enemies||[]).filter(enemy=>flags.q055Guards?.includes(enemy.enemyUid1074));
   return {endpoint:game.tiles['-1,1']?.id,revealStorm:flags.q055RevealStorm,guards:guards.map(enemy=>enemy.enemyId).sort()};
  }).toEqual({endpoint:'L189',revealStorm:0,guards:['E102','E104']});
 }finally{await connected.close()}
});

test('Quest transition: Q055 clears the last Chainworks guard and awards the route once after room rejoin',async({browser})=>{
 const connected=await room(browser,2,{fromDisk:true,orderedJoin:true,restoreRound:5,prepare:prepareMaelstromRoute,prepareArgs:{progress:'endpoint'}});
 const [host,peer]=connected.pages;
 try{
  await claimBreakwaterTurn(host,'Rowan');
  const before=await canonical(host);
  expect(await host.evaluate(inspectMaelstrom,before)).toMatchObject({quest:'Q055',round:5,storm:4,doomtide:4,status:'Available',
   locations:['L179','L185','L186','L187','L189'],enemies:[{id:'E104',hp:1,location:'L189'}],
   history:[],awards:[],gold:37,xp:{Rowan:6500,Lyra:6500}});
  await host.locator('#attack').click();
  await expect.poll(async()=>Object.values((await canonical(host)).campaign.questRewardReceipts33622||{})
   .filter(receipt=>receipt.quest==='Q055').length,{timeout:15000}).toBe(1);
  const completed=await canonical(host),observed=await host.evaluate(inspectMaelstrom,completed);
  expect(observed).toMatchObject({status:'Completed',resolved:true,doomtide:3,storm:4,enemies:[],gold:287,xp:{Rowan:6800,Lyra:6800},
   history:[{quest:'Q055',event:'WE019',outcome:'Completed',day:1}],awards:[{quest:'Q055',event:'WE019',day:1}]});
  const proof={tileKey:'-1,1',hero:'Rowan',storm:4,revealStorm:4,guards:['q055-fixture-herald','q055-fixture-kraken'],reductionEligible:true};
  expect(completed.campaign.lastQuestOutcome.q055Maelstrom).toEqual(proof);
  expect(observed.awards[0].q055Maelstrom).toEqual(proof);
  expect(completed.campaign.c5MaelstromRouteCharted).toBe(true);
  expect(completed.campaign.factionReputation3342.tidewardens).toBe((before.campaign.factionReputation3342?.tidewardens||0)+1);
  expect(completed.equipmentDecks).toEqual(before.equipmentDecks);
  const persisted=JSON.parse(fs.readFileSync(path.join(server.dir,`${connected.code}.json`),'utf8')).state.game;
  expect(await host.evaluate(inspectMaelstrom,persisted)).toEqual(observed);
  await rejoinMaelstrom(peer,connected.code);
  await expect.poll(()=>peer.evaluate(inspectMaelstrom)).toEqual(observed);
 }finally{await connected.close()}
});

test('Quest transition: Q055 solo advances Storm on alternating Enemy Phases and places Gale at the farthest exposed route',async({page})=>{
 await open(page);
 await page.evaluate(source=>{
  init('Q001',['Rowan']);(0,eval)('('+source+')')({progress:'cadence'});lobbyClose();render();
 },prepareMaelstromRoute.toString());
 const measure=()=>page.evaluate(()=>({round:g.round,phase:g.phase,storm:g.campaign.c56Quest.counters.storm,
  gale:Object.values(g.tiles).filter(tile=>tile.c56Gale).map(tile=>tile.id)}));
 expect(await measure()).toEqual({round:1,phase:'Hero Phase',storm:0,gale:[]});
 for(const [round,storm,gale] of [[2,1,[]],[3,1,[]],[4,2,['L186']],[5,2,['L186']]]){
  await page.locator('#pass32521').click();
  await expect.poll(measure).toEqual({round,phase:'Hero Phase',storm,gale});
  if(round!==2)continue;
  const saved=await page.evaluate(()=>buildSaveFile('Into the Maelstrom — first Storm tick'));
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.ascQuestTransition33626?.ready());
  await page.evaluate(payload=>{lobbyClose();applyLoadedSave(payload)},saved);
  await expect.poll(measure).toEqual({round:2,phase:'Hero Phase',storm:1,gale:[]});
 }
 await expect(page.locator('#questObjectiveStatus [data-q055-storm]')).toHaveText('Storm 2/8');
 await expect(page.locator('#questObjectiveStatus [data-q055-route]')).toContainText('2/3 route Locations revealed');
 expect(await page.evaluate(()=>g.campaign.c56Quest.flags.q055StormPhase)).toEqual({round:4,beforeStorm:2,storm:2,advanced:false,
  markedKey:null,chainworksRevealed:false,failure:false});
});

test('Quest transition: Q055 records a two-client party wipe once before the final Storm tick',async({browser})=>{
 test.setTimeout(60000);
 const connected=await room(browser,2,{fromDisk:true,orderedJoin:true,hostHero:'Aldric',restoreRound:8,prepare:()=>{
  init('Q055',['Aldric','Lyra']);lobbyClose();
  const prior={event:'WE018',quest:'Q054',day:1,outcome:'Completed'};
  Object.assign(g.campaign,{instanceId32537:'maelstrom-wipe-native',masterworksDowntime1061:true,
   masterworksDowntimeAuthority1061:'maelstrom-wipe-native',currentQuest:'Q055',activeEvent:'WE019',day:2,downtime:false,
   questStatus:{Q054:'Completed',Q055:'Available'},history:[prior],lastQuestOutcome:prior,c5Doomtide:2});
  const routeTile=(id,edges)=>({...structuredClone(id==='L179'?g.tiles['0,0']:g.pool.find(tile=>tile.id===id)),
   edges,revealed:true,visited:true,firstVisitUsed:true,firstVisitTriggered:true,revealResolved:true,enc:false,enemies:[]});
  g.tiles={'0,0':routeTile('L179',{N:true}),'0,-1':routeTile('L185',{N:true,S:true}),'0,-2':routeTile('L186',{S:true})};
  g.pool=g.pool.filter(tile=>!['L185','L186'].includes(tile.id));
  g.campaign.c56Quest.counters.storm=7;g.campaign.c56Quest.flags.revealed={L179:true,L185:true,L186:true};
  g.round=8;g.phase='Hero Phase';g.activeHero='Aldric';g.hero={x:0,y:-2};
  // Leave an Action on each Hero so the explicit End Turn clicks own the phase transition.
  Object.assign(g.lyra,{x:0,y:0,hp:1,actions:1});g.hp=1;g.actions=1;g.heroHand=[];g.lyraHand=[];
  g.tiles['0,-1'].enemies=['E101','E102','E104','E101','E102','E104'].map(id=>encounterEnemy320(id));
 }});
 const [host,peer]=connected.pages;
 const outcome=(game=g)=>({round:game.round,hp:[game.hp,game.lyra.hp],day:game.campaign.day,downtime:game.campaign.downtime,
  failed:game.campaign.history.filter(row=>row.quest==='Q055'&&row.outcome==='Failed')});
 try{
  for(const [index,page] of connected.pages.entries()){
   await claimBreakwaterTurn(page,connected.heroes[index]);
   await page.locator('#pass32521').click();
  }
  await expect.poll(async()=>{
   for(const page of connected.pages)await declineEnemyReaction(page);
   return host.evaluate(()=>g.round);
  },{timeout:25000}).toBe(1);
  const saved=await canonical(host),actual=outcome(saved);
  expect(actual).toMatchObject({round:1,hp:[0,0],day:3,downtime:true,failed:[{quest:'Q055',event:'WE019',outcome:'Failed',day:2}]});
  expect(actual.failed[0].q055Storm).toBeUndefined();
  expect(saved.campaign.heroFates).toMatchObject({Aldric:{status:'Lost',day:2},Lyra:{status:'Lost',day:2}});
  for(const page of connected.pages)await expect.poll(()=>page.evaluate(outcome)).toEqual(actual);
  await rejoinMaelstrom(peer,connected.code);
  await expect.poll(()=>peer.evaluate(outcome)).toEqual(actual);
 }finally{await connected.close()}
});

function prepareBeaconOpening(){
 const party=[...g.partyHeroes];
 init('Q055',party);
 const maelstrom={event:'WE019',quest:'Q055',day:1,outcome:'Completed'};
 Object.assign(g.campaign,{instanceId32537:'beacon-opening-native',masterworksDowntime1061:true,
  masterworksDowntimeAuthority1061:'beacon-opening-native',currentQuest:'Q055',activeEvent:'WE019',day:2,downtime:true,
  questStatus:{Q055:'Completed',Q056:'Available',Q057:'Available'},lastQuestOutcome:maelstrom,history:[maelstrom],
  afterQuestExplore32920:{active:false,quest:'Q055'},afterQuestExploreDismissed32920:{Q055:true},c5Doomtide:4,c5MaelstromRouteCharted:true});
 g.campaign.c56Quest.resolved=true;
 g.tiles['0,0'].enemies=[];
 for(const hero of party){g.xp[hero]=6500;g.levels[hero]=11;}
 const equipment={Weapon:'EQ008',Armor:'EQ093',Shield:'EQ079',Offhand:null,Accessory:[]};
 g.equipped.Aldric=equipment;
 g.inventory.Aldric=Object.values(equipment).filter(id=>typeof id==='string').map(id=>({key:'equipment:'+id,kind:'equipment',id,qty:1}));
 g.partyQuestItems=[];g.gold=37;g.round=10;g.phase='Hero Phase';
}

function inspectBeaconOrChains(game=g){
 const c=game.campaign,state=c.c56Quest;
 return {event:c.activeEvent,quest:c.currentQuest,status:c.questStatus[c.currentQuest],round:game.round,day:c.day,doomtide:c.c5Doomtide,
  resolved:state?.resolved,location:game.tiles['0,0']?.id,pool:(game.pool||[]).map(tile=>tile.id).sort(),
  reserved:state?.flags?.gated?.L188?.id??null,release:state?.flags?.q056BeaconVaultReleased33627??null,
  objectives:Object.entries(state?.objectives||{}).sort(([left],[right])=>left.localeCompare(right))
   .map(([id,value])=>({id,hp:value.hp,max:value.max,headStart:value.headStartByLT182===true})),
  enemies:Object.values(game.tiles).flatMap(tile=>(tile.enemies||[]).filter(enemy=>enemy.hp>0)
   .map(enemy=>({id:enemy.enemyId||enemy.workbookId,hp:enemy.hp,location:tile.id}))).sort((left,right)=>left.id.localeCompare(right.id)),
  history:(c.history||[]).filter(row=>row.quest===c.currentQuest),
  awards:Object.values(c.questRewardReceipts33622||{}).filter(row=>row.quest===c.currentQuest),
  items:(game.partyQuestItems||[]).map(item=>typeof item==='string'?item:item.id),gold:game.gold,
  xp:Object.fromEntries(game.partyHeroes.map(hero=>[hero,game.xp[hero]]))};
}

const beaconObjective=(id,hp=1,max=1,headStart=false)=>({id,hp,max,headStart});
const BEACON_OPENING={event:'WE019',quest:'Q056',status:'Available',round:1,day:2,doomtide:4,resolved:false,location:'L187',
 pool:['L179','L186','L189'],reserved:'L188',release:null,enemies:[{id:'E093',hp:15,location:'L187'}],history:[],awards:[],items:[],gold:37};

async function beginBeaconOrChains(page,quest){
 await page.locator('#questTransition').getByRole('button',{name:new RegExp(`^Begin ${quest}`)}).click();
 await page.locator('#questNarrativeBegin3341').click();
}

async function rejoinBeaconOrChains(page,code,quest){
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready());
 await page.evaluate(recordQuestPackets);
 await page.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Lyra');mpConnect()},code);
 await page.waitForFunction(quest=>mpJoinReady&&document.body.dataset.ascAdventureActive==='1'&&g.campaign.currentQuest===quest,quest);
}

const beaconSegment=(page,id)=>page.locator(`#questObjectiveStatus button[data-q056-segment="${id}"]`);
const chainAnchor=(page,id)=>page.locator(`#questObjectiveStatus button[data-q057-anchor="${id}"]`);

async function soloBeaconTurn(page){
 const decline=page.locator('#reactionOverlay #declineReaction');
 await expect.poll(async()=>{
  if(await decline.isVisible())await decline.click();
  return page.evaluate(()=>g.campaign.questStatus.Q056==='Completed'||g.phase==='Hero Phase'&&heroActionCount('Aldric')>0);
 },{timeout:10000}).toBe(true);
}

test('Quest transition: Q056 solo clears and restores the Beacon, then starts Q057 with the earned Lens',async({page})=>{
 await open(page);
 await page.evaluate(source=>{init('Q001',['Aldric']);(0,eval)('('+source+')')();lobbyClose();render()},prepareBeaconOpening.toString());
 await beginBeaconOrChains(page,'Q056');
 await expect.poll(()=>page.evaluate(inspectBeaconOrChains)).toMatchObject({...BEACON_OPENING,xp:{Aldric:6500},
  objectives:[beaconObjective('L187#0'),beaconObjective('L188#0')]});
 const first=beaconSegment(page,'L187#0');
 await expect(first).toBeDisabled();
 for(let attack=0;attack<2;attack++)await page.locator('#attack').click();
 await expect.poll(()=>page.evaluate(inspectBeaconOrChains)).toMatchObject({reserved:null,pool:['L179','L186','L188','L189'],
  release:{round:1,openedBy:'clear'},enemies:[]});
 await page.locator('#pass32521').click();
 await page.waitForFunction(()=>g.round===2&&g.phase==='Hero Phase');
 expect(await page.evaluate(()=>heroActionCount('Aldric'))).toBe(3);
 await expect(first).toHaveText(/1 Action/);
 await first.click();
 await expect.poll(()=>page.evaluate(()=>({actions:heroActionCount('Aldric'),hp:g.campaign.c56Quest.objectives['L187#0'].hp}))).toEqual({actions:2,hp:0});
 await page.locator('#explore').click();
 await page.waitForFunction(()=>pLoc?.id==='L188');
 await page.locator('#placements').getByRole('button',{name:/^Place N ·/}).first().click();
 await expect.poll(()=>page.evaluate(inspectBeaconOrChains)).toMatchObject({enemies:[{id:'E103',hp:22,location:'L188'}]});
 await page.locator('#board .tile[data-key="0,-1"] .tname').click();
 await page.waitForFunction(()=>heroPos('Aldric').y===-1);
 await soloBeaconTurn(page);
 const vault=beaconSegment(page,'L188#0');
 await expect(vault).toBeDisabled();
 for(let attack=0;attack<6;attack++){
  if(await vault.isEnabled())break;
  await page.locator('#attack').click();
  await soloBeaconTurn(page);
 }
 await expect(vault).toBeEnabled();
 await vault.click();
 await expect.poll(()=>page.evaluate(inspectBeaconOrChains)).toMatchObject({quest:'Q056',status:'Completed',doomtide:3,resolved:true,enemies:[],
  items:['LT182'],gold:167,xp:{Aldric:6700},history:[{event:'WE019',quest:'Q056',day:2,outcome:'Completed'}]});
 expect(await page.evaluate(()=>({restored:g.campaign.c5BeaconRestored,rep:g.campaign.factionReputation3342.beaconOrder,
  proof:g.campaign.lastQuestOutcome.q056Beacon}))).toEqual({restored:true,rep:1,proof:{vaultKey:'0,-1',segments:['L187#0','L188#0']}});
 const completed=await page.evaluate(inspectBeaconOrChains);
 const saved=await page.evaluate(()=>buildSaveFile('Beacon in the Deep — completed'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready());
 await page.evaluate(payload=>{lobbyClose();applyLoadedSave(payload)},saved);
 await expect.poll(()=>page.evaluate(inspectBeaconOrChains)).toEqual(completed);
 await page.getByRole('button',{name:'Proceed to Downtime →',exact:true}).click();
 await beginBeaconOrChains(page,'Q057');
 await expect.poll(()=>page.evaluate(inspectBeaconOrChains)).toMatchObject({quest:'Q057',event:'WE019',status:'Available',round:1,
  location:'L189',items:['LT182'],enemies:[],objectives:[beaconObjective('L189#0',1,2,true),beaconObjective('L189#1',2,2),beaconObjective('L190#0',2,2)]});
});

test('Quest transition: Q056 room starts from Q055, pays for a real segment and keeps the Vault release after rejoin',async({browser})=>{
 const connected=await room(browser,2,{hostHero:'Aldric',fromDisk:true,orderedJoin:true,prepare:prepareBeaconOpening});
 const [host,peer]=connected.pages;
 try{
  const before=await canonical(host);
  expect(before.campaign).toMatchObject({currentQuest:'Q055',questStatus:{Q055:'Completed'},downtime:true});
  await beginBeaconOrChains(host,'Q056');
  await host.waitForFunction(()=>ascQuestTransition33626.result(),null,{timeout:15000});
  const result=await host.evaluate(()=>ascQuestTransition33626.result());
  expect(result.accepted,result.reason).toBe(true);
  const live=async()=>host.evaluate(inspectBeaconOrChains,await canonical(host));
  const objectives=[beaconObjective('L187#0'),beaconObjective('L187#1'),beaconObjective('L188#0')];
  await expect.poll(live).toMatchObject({...BEACON_OPENING,objectives,xp:{Aldric:6500,Lyra:6500}});
  await claimBreakwaterTurn(host,'Aldric');
  const segment=beaconSegment(host,'L187#0');
  await expect(segment).toBeDisabled();
  for(let actions=2;actions>=1;actions--){
   await host.locator('#attack').click();
   await expect.poll(async()=>(await canonical(host)).roomAuthority3300.actions.Aldric).toBe(actions);
  }
  await expect.poll(live).toMatchObject({reserved:null,pool:['L179','L186','L188','L189'],release:{round:1,openedBy:'clear'},enemies:[]});
  await expect(segment).toBeEnabled();
  await segment.click();
  const progress={objectives:[beaconObjective('L187#0',0),...objectives.slice(1)],items:[],status:'Available',release:{round:1,openedBy:'clear'}};
  await expect.poll(live).toMatchObject(progress);
  expect((await canonical(host)).roomAuthority3300.actions.Aldric).toBe(0);
  await rejoinBeaconOrChains(peer,connected.code,'Q056');
  await expect.poll(()=>peer.evaluate(inspectBeaconOrChains)).toMatchObject(progress);
 }finally{await connected.close()}
});

test('Quest transition: Q056 awards the paid last-Action Lens before the Enemy Phase',async({browser})=>{
 const connected=await room(browser,2,{fromDisk:true,orderedJoin:true,hostHero:'Aldric',restoreRound:6,prepare:()=>{
  init('Q056',['Aldric','Lyra']);lobbyClose();
  const prior={event:'WE019',quest:'Q055',day:1,outcome:'Completed'},c=g.campaign;
  Object.assign(c,{instanceId32537:'beacon-last-action-native',masterworksDowntime1061:true,
   masterworksDowntimeAuthority1061:'beacon-last-action-native',currentQuest:'Q056',activeEvent:'WE019',day:2,downtime:false,
   questStatus:{Q055:'Completed',Q056:'Available',Q057:'Available'},history:[prior],lastQuestOutcome:prior,
   afterQuestExplore32920:{active:false,quest:'Q055'},afterQuestExploreDismissed32920:{Q055:true},c5Doomtide:4,c5MaelstromRouteCharted:true});
  const state=c.c56Quest,vault=state.flags.gated.L188;
  g.tiles['0,0'].edges={N:true};g.tiles['0,0'].enemies=[encounterEnemy320('E103')];
  g.tiles['0,-1']={...vault,edges:{S:true},revealed:true,visited:true,firstVisitUsed:true,firstVisitTriggered:true,revealResolved:true,enc:false,enemies:[]};
  delete state.flags.gated.L188;
  Object.assign(state.flags,{revealed:{L187:true,L188:true},q056VaultRevealed:true,q056BeaconVaultReleased33627:{round:4,openedBy:'clear'}});
  state.objectives['L187#0'].hp=0;state.objectives['L187#1'].hp=0;state.counters.segmentsRestored=2;
  g.round=6;g.phase='Hero Phase';g.activeHero='Aldric';g.hero={x:0,y:-1};g.actions=1;g.partyQuestItems=[];
  Object.assign(g.lyra,{x:0,y:0,hp:1,actions:0});
  g.passedHeroes32521={Lyra:true};g.roomAuthority3300={version:'3.36.21',round:6,phase:'Hero Phase',seq:4,
   actions:{Aldric:1,Lyra:0},started:{Aldric:true,Lyra:true},startSeqByHero:{Aldric:1,Lyra:1},turnHero:'Aldric',activationSeq:2};
 }});
 const [host,peer]=connected.pages;
 try{
  expect((await canonical(host)).roomAuthority3300).toMatchObject({turnHero:'Aldric',actions:{Aldric:1,Lyra:0},passed:{Lyra:true}});
  await beaconSegment(host,'L188#0').click();
  await host.waitForFunction(()=>questPackets.some(packet=>packet.type==='MECHANICS_COMMAND_ACK'&&packet.data?.result?.segmentId==='L188#0'&&
   packet.data.result.cost===1&&packet.data.result.completed===true));
  const proof={vaultKey:'0,-1',segments:['L187#0','L187#1','L188#0']};
  const expected={quest:'Q056',status:'Completed',round:6,day:3,doomtide:3,items:['LT182'],
   history:[{quest:'Q056',day:2,outcome:'Completed'}],awards:[{quest:'Q056',day:2,q056Beacon:proof,
    questItems:['LT182'],gold:175,xpByHero:{Aldric:200,Lyra:200},factionReputation:{beaconOrder:1}}]};
  for(const page of connected.pages)await expect.poll(()=>page.evaluate(inspectBeaconOrChains)).toMatchObject(expected);
  const saved=await canonical(host);
  expect(saved.lyra.hp).toBe(1);
  expect(saved.roomAuthority3300.actions.Aldric).toBe(0);
  expect(saved.campaign.lastQuestOutcome.q056Beacon).toEqual(proof);
  for(const page of connected.pages)expect(await page.evaluate(()=>questPackets.some(packet=>/^ROUND_RESOLVE(?:_WAIT)?$/.test(packet.type)))).toBe(false);
  await rejoinBeaconOrChains(peer,connected.code,'Q056');
  await expect.poll(()=>peer.evaluate(inspectBeaconOrChains)).toMatchObject(expected);
  await host.getByRole('button',{name:'Proceed to Downtime →',exact:true}).click();
  await beginBeaconOrChains(host,'Q057');
  for(const page of connected.pages)await expect.poll(()=>page.evaluate(inspectBeaconOrChains)).toMatchObject({quest:'Q057',status:'Available',
   round:1,location:'L189',items:['LT182'],objectives:expect.arrayContaining([beaconObjective('L189#0',1,2,true)])});
  expect((await canonical(peer)).campaign.c56Quest.objectives['L189#0']).toMatchObject({hp:1,max:2,headStartByLT182:true});
 }finally{await connected.close()}
});

function prepareLeviathanCombat(){
 const party=[...g.partyHeroes];
 init('Q057',party);
 const maelstrom={event:'WE019',quest:'Q055',day:1,outcome:'Completed'};
 const beacon={event:'WE019',quest:'Q056',day:2,outcome:'Completed'};
 Object.assign(g.campaign,{instanceId32537:'leviathan-combat-native',masterworksDowntime1061:true,
  masterworksDowntimeAuthority1061:'leviathan-combat-native',currentQuest:'Q057',activeEvent:'WE019',day:3,downtime:false,
  questStatus:{Q055:'Completed',Q056:'Completed',Q057:'Available'},lastQuestOutcome:beacon,history:[maelstrom,beacon],
  afterQuestExplore32920:{active:false,quest:'Q056'},afterQuestExploreDismissed32920:{Q056:true},
  c5Doomtide:4,c5MaelstromRouteCharted:true,c5BeaconRestored:true});
 g.partyQuestItems=['LT182'];
 const {quest}=ascQuestTransitionRules33626.chainsSetup(g);
 g.campaign.c56Quest=quest;
 for(const [id,anchor] of Object.entries(quest.objectives))anchor.hp=id==='L190#1'?1:0;
 quest.counters.anchorsDestroyed=3;
 const trench=g.pool.find(tile=>tile.id==='L190');
 g.pool=g.pool.filter(tile=>tile.id!=='L190');
 g.tiles['0,-1']={...trench,revealed:true,visited:true,enemies:[]};
 quest.flags.revealed.L190=true;
 g.round=3;g.phase='Hero Phase';
 ascEnemyWorld1074.q057RevealTrench(g,'0,-1');
 const boss=g.tiles['0,-1'].enemies.find(enemy=>enemy.enemyId==='E105');
 boss.hp=1;
 g.tiles['0,-1'].enemies=[boss];
 Object.assign(g.hero,{x:0,y:-1});
 for(const hero of party){g.xp[hero]=6500;g.levels[hero]=11;}
 g.equipmentDecks.Epic=['EQ057','EQ066'];g.gold=37;
}

test('Quest transition: Q057 pays for the final Anchor beside a living E105 and awards one confirmed victory after rejoin',async({browser})=>{
 const connected=await room(browser,2,{hostHero:'Aldric',fromDisk:true,orderedJoin:true,restoreRound:3,prepare:prepareLeviathanCombat});
 const [host,peer]=connected.pages;
 try{
  await claimBreakwaterTurn(host,'Aldric');
  const before=await canonical(host);
  expect(await host.evaluate(inspectBeaconOrChains,before)).toMatchObject({quest:'Q057',round:3,status:'Available',doomtide:4,gold:37,
   items:['LT182'],enemies:[{id:'E105',hp:1,location:'L190'}],history:[],awards:[],xp:{Aldric:6500,Lyra:6500},
   objectives:[beaconObjective('L189#0',0,2,true),beaconObjective('L189#1',0,2),beaconObjective('L190#0',0,2),beaconObjective('L190#1',1,2)]});
  const bossUid=before.campaign.c56Quest.flags.q057BossUid;
  expect(bossUid).toBeTruthy();
  expect(before.roomAuthority3300.actions.Aldric).toBe(3);
  const anchor=chainAnchor(host,'L190#1');
  await expect(anchor).toBeEnabled();
  await expect(anchor).toHaveText(/1 Action/);
  const at=await host.evaluate(()=>questPackets.length);
  await anchor.click();
  const survivor={status:'Available',objectives:[beaconObjective('L189#0',0,2,true),beaconObjective('L189#1',0,2),
   beaconObjective('L190#0',0,2),beaconObjective('L190#1',0,2)],enemies:[{id:'E105',hp:1,location:'L190'}],awards:[]};
  const decline=host.locator('#reactionOverlay #declineReaction');
  await expect.poll(async()=>{
   if(await decline.isVisible())await decline.click();
   return host.evaluate(at=>questPackets.slice(at).some(packet=>packet.type==='ENEMY_ACTIVATION_ACK1074'),at);
  },{timeout:12000}).toBe(true);
  const activation=await host.evaluate(at=>questPackets.slice(at).find(packet=>packet.type==='ENEMY_ACTIVATION_ACK1074').data,at);
  expect([bossUid,before.tiles['0,-1'].enemies[0].roomEnemyId3301]).toContain(activation.enemyId);
  const afterAnchor=await canonical(peer);
  expect(await peer.evaluate(inspectBeaconOrChains,afterAnchor)).toMatchObject(survivor);
  expect(afterAnchor.roomAuthority3300.actions.Aldric).toBe(2);
  expect(afterAnchor.enemyRules1074.activationJobs[activation.token]).toMatchObject({enemyId:activation.enemyId,round:3});
  await host.locator('#attack').click();
  await expect.poll(async()=>Object.values((await canonical(host)).campaign.questRewardReceipts33622||{})
   .filter(receipt=>receipt.quest==='Q057').length,{timeout:15000}).toBe(1);
  const completed=await canonical(host),observed=await host.evaluate(inspectBeaconOrChains,completed);
  expect(observed).toMatchObject({status:'Completed',resolved:true,doomtide:3,gold:337,xp:{Aldric:6850,Lyra:6850},
   items:['LT182','LT183'],enemies:[],history:[{event:'WE019',quest:'Q057',day:3,outcome:'Completed'}],
   awards:[{quest:'Q057',event:'WE019',day:3}]});
  const proof={anchorHealth:{'L189#0':0,'L189#1':0,'L190#0':0,'L190#1':0},
   defeatedBoss:{uid:bossUid,tileKey:'0,-1',locationId:'L190',round:3,hp:0},round6:null,reductionEligible:true};
  expect(completed.campaign.lastQuestOutcome.q057LeviathanChains).toMatchObject(proof);
  expect(observed.awards[0].q057LeviathanChains).toMatchObject(proof);
  expect(completed.campaign.c5OuterChainsBroken).toBe(true);
  expect(completed.equipmentDecks.Epic).toEqual(['EQ066']);
  expect(completed.inventory.Aldric.filter(item=>item.id==='EQ057')).toEqual([{key:'equipment:EQ057',kind:'equipment',id:'EQ057',qty:1}]);
  await rejoinBeaconOrChains(peer,connected.code,'Q057');
  await expect.poll(()=>peer.evaluate(inspectBeaconOrChains)).toEqual(observed);
  const restored=await canonical(peer);
  expect(restored.equipmentDecks.Epic).toEqual(['EQ066']);
  expect(restored.inventory.Aldric.filter(item=>item.id==='EQ057')).toEqual(completed.inventory.Aldric.filter(item=>item.id==='EQ057'));
 }finally{await connected.close()}
});

function prepareDeepheartOpening(){
 const party=[...g.partyHeroes];
 init('Q057',party);
 const maelstrom={event:'WE019',quest:'Q055',day:1,outcome:'Completed'};
 const chains={event:'WE019',quest:'Q057',day:2,outcome:'Completed'};
 Object.assign(g.campaign,{instanceId32537:'deepheart-opening-native',masterworksDowntime1061:true,
  masterworksDowntimeAuthority1061:'deepheart-opening-native',currentQuest:'Q057',activeEvent:'WE019',day:3,downtime:true,
  questStatus:{Q055:'Completed',Q056:'Available',Q057:'Completed'},lastQuestOutcome:chains,history:[maelstrom,chains],
  afterQuestExplore32920:{active:false,quest:'Q057'},afterQuestExploreDismissed32920:{Q057:true},
  c5Doomtide:4,c5MaelstromRouteCharted:true,c5OuterChainsBroken:true});
 g.campaign.c56Quest.resolved=true;
 for(const anchor of Object.values(g.campaign.c56Quest.objectives))anchor.hp=0;
 for(const tile of Object.values(g.tiles))tile.enemies=[];
 g.partyQuestItems=['LT183'];
 const key='deepheart-opening-native|WE019|Q057|2|Completed';
 g.campaign.questRewardReceipts33622={[key]:{key,quest:'Q057',event:'WE019',day:2,instance:'deepheart-opening-native',questItems:['LT183']}};
 for(const hero of party){g.xp[hero]=6500;g.levels[hero]=11;}
 const equipment={Aldric:{Weapon:'EQ008',Armor:'EQ093',Shield:'EQ079',Offhand:null,Accessory:[]}};
 if(party.includes('Lyra'))equipment.Lyra={...g.equipped.Lyra,Armor:'EQ094',Accessory:['EQ097']};
 for(const [hero,slots] of Object.entries(equipment)){
  g.equipped[hero]=slots;
  g.inventory[hero]=Object.values(slots).flat().filter(id=>typeof id==='string')
   .map(id=>({key:'equipment:'+id,kind:'equipment',id,qty:1}));
 }
 g.equipmentDecks.Epic=['EQ057','EQ066'];g.gold=37;g.round=10;g.phase='Hero Phase';
}

function inspectDeepheart(game=g){
 const c=game.campaign,q=c.c56Quest,flags=q?.flags;
 return {event:c.activeEvent,quest:c.currentQuest,status:c.questStatus.Q059,day:c.day,round:game.round,doomtide:c.c5Doomtide,
  descent:q?.counters?.descent,routeNeed:flags?.q059RouteNeed,swift:c.c5SwiftDescent===true,
  locations:Object.values(game.tiles).map(tile=>tile.id).sort(),pool:(game.pool||[]).map(tile=>tile.id).sort(),
  reserved:Object.keys(flags?.gated||{}).sort(),deepheart:flags?.q059DeepheartReleased33627??null,
  heart:flags?.q059LeviathanHeartReleased33627??null,
  enemies:Object.values(game.tiles).flatMap(tile=>(tile.enemies||[]).filter(enemy=>enemy.hp>0)
   .map(enemy=>({id:enemy.enemyId||enemy.workbookId,hp:enemy.hp,location:tile.id}))).sort((left,right)=>left.id.localeCompare(right.id)),
  items:(game.partyQuestItems||[]).map(item=>typeof item==='string'?item:item.id),
  history:(c.history||[]).filter(row=>row.quest==='Q059'),awards:Object.values(c.questRewardReceipts33622||{}).filter(row=>row.quest==='Q059'),
  gold:game.gold,xp:Object.fromEntries(game.partyHeroes.map(hero=>[hero,game.xp[hero]]))};
}

async function advanceToDrownedTide(page){
 await page.locator('#questTransition').getByRole('button',{name:'Advance to WE020',exact:true}).click();
 await page.waitForFunction(()=>g.campaign.activeEvent==='WE020'&&g.campaign.downtime);
}

async function declineDeepheartVisit(page){
 const visit=page.locator('#firstVisitDialog1061');
 if(!await visit.isVisible())return false;
 await visit.getByRole('button',{name:/Decline this feature|No eligible option/}).click();
 await expect(visit).toBeHidden();
 return true;
}

async function claimDeepheartTurn(page,hero){
 await declineDeepheartVisit(page);
 await claimBreakwaterTurn(page,hero);
 await declineDeepheartVisit(page);
}

async function deepCoastExplore(page,ids,dir){
 await declineDeepheartVisit(page);
 await page.locator('#explore').click({timeout:5000});
 await page.waitForFunction(ids=>ids.includes(pLoc?.id),ids,{timeout:10000});
 const id=await page.evaluate(()=>pLoc.id);
 await page.locator('#placements').getByRole('button',{name:new RegExp(`^Place ${dir} ·`)}).first().click();
 await page.waitForFunction(id=>!pLoc&&Object.values(g.tiles).some(tile=>tile.id===id),id);
 return id;
}

async function finishDeepheartRound(connected){
 const [host,peer]=connected.pages;
 const round=await host.evaluate(()=>g.round);
 if(await host.evaluate(()=>heroActionCount('Aldric')>0))await host.locator('#pass32521').click();
 await host.waitForFunction(()=>ascRoomTurn33618.state()?.passed?.Aldric===true);
 await claimDeepheartTurn(peer,'Lyra');
 await peer.locator('#pass32521').click();
 await expect.poll(async()=>{
  for(const page of connected.pages){
   const decline=page.locator('#reactionOverlay #declineReaction');
   if(await decline.isVisible())await decline.click();
  }
  return host.evaluate(round=>g.round>round&&g.phase==='Hero Phase',round);
 },{timeout:15000}).toBe(true);
 await claimDeepheartTurn(host,'Aldric');
}

test('Quest transition: Q059 room advances from Q057 and earns the Leviathan Heart route through actual gate combat',async({browser})=>{
 test.setTimeout(180000);
 const connected=await room(browser,2,{hostHero:'Aldric',fromDisk:true,orderedJoin:true,prepare:prepareDeepheartOpening});
 const [host,peer]=connected.pages;
 try{
  const before=await canonical(host);
  expect(before.campaign).toMatchObject({activeEvent:'WE019',currentQuest:'Q057',questStatus:{Q055:'Completed',Q057:'Completed'},downtime:true});
  expect(before.partyQuestItems).toEqual(['LT183']);
  await advanceToDrownedTide(host);
  const advance=await host.evaluate(()=>questPackets.find(packet=>packet.type==='WORLD_EVENT_ADVANCE_ACK_33627')?.data.state.game);
  expect(advance?.campaign).toMatchObject({activeEvent:'WE020',day:1,downtime:true});
  await beginBeaconOrChains(host,'Q059');
  await host.waitForFunction(()=>ascQuestTransition33626.result(),null,{timeout:15000});
  const result=await host.evaluate(()=>ascQuestTransition33626.result());expect(result.accepted,result.reason).toBe(true);
  const opened=await host.evaluate(id=>questPackets.find(packet=>packet.type==='QUEST_TRANSITION_ACK_33626'&&packet.data.id===id)?.data.state.game,result.id);
  expect(opened?.campaign.currentQuest).toBe('Q059');
  const read=async()=>host.evaluate(inspectDeepheart,await canonical(host));
  expect(await host.evaluate(inspectDeepheart,opened)).toMatchObject({event:'WE020',quest:'Q059',status:'Available',descent:0,routeNeed:2,locations:['L194'],
   pool:['L195','L196'],reserved:['L197','L198'],deepheart:null,heart:null,enemies:[],items:['LT183']});
  await claimDeepheartTurn(host,'Aldric');
  const first=await deepCoastExplore(host,['L195','L196'],'N');
  const second=first==='L195'?'L196':'L195';
  const release={round:1,routeIds:['L194',first],needed:2};
  await expect.poll(read,{timeout:15000}).toMatchObject({locations:['L194',first],pool:[second,'L197'],reserved:['L198'],deepheart:release,heart:null});
  await deepCoastExplore(host,[second],'E');
  await expect.poll(read,{timeout:15000}).toMatchObject({locations:['L194','L195','L196'],pool:['L197'],deepheart:release,heart:null});
  await finishDeepheartRound(connected);
  await deepCoastExplore(host,['L197'],'S');
  const initial=await canonical(host),gate=initial.tiles['0,1'];
  expect(gate.id).toBe('L197');
  expect(gate.enemies.map(enemy=>[enemy.enemyId,enemy.hp]).sort()).toEqual([['E103',22],['E104',19]]);
  expect(initial.campaign.c56Quest.flags.gated.L198.id).toBe('L198');
  const guardIds=gate.enemies.map(enemy=>enemy.enemyUid1074||enemy.roomEnemyId3301);
  expect(guardIds.every(Boolean)).toBe(true);
  await host.locator('#board .tile[data-key="0,1"] .tname').click();
  await host.waitForFunction(()=>heroPos('Aldric').x===0&&heroPos('Aldric').y===1);
  await declineDeepheartVisit(host);
  host.removeAllListeners('dialog');
  host.on('dialog',dialog=>{
   if(dialog.type()==='prompt'&&/^Choose target:/i.test(dialog.message())){
    const match=dialog.message().split('\n').map(line=>line.match(/^\s*(\d+)\.\s+(?:Tempest Herald|Chainwarden Golem)\b/)).find(Boolean);
    if(match)return dialog.accept(match[1]);
   }
   return dialog.dismiss();
  });
  for(let attack=0;attack<10;attack++){
   if(await host.evaluate(()=>g.campaign.questStatus.Q059==='Completed'||!g.tiles['0,1'].enemies.some(enemy=>enemy.hp>0)))break;
   const before=await host.evaluate(()=>({hp:g.tiles['0,1'].enemies.reduce((sum,enemy)=>sum+Math.max(0,enemy.hp),0),actions:heroActionCount('Aldric')}));
   if(before.actions===0)await finishDeepheartRound(connected);
   await host.locator('#attack').click();
   await host.waitForFunction(hp=>g.tiles['0,1'].enemies.reduce((sum,enemy)=>sum+Math.max(0,enemy.hp),0)<hp,before.hp,{timeout:10000});
  }
  await expect.poll(async()=>Object.values((await canonical(peer)).campaign.questRewardReceipts33622||{})
   .filter(row=>row.quest==='Q059').length,{timeout:15000}).toBe(1);
  const completed=await canonical(peer),observed=await peer.evaluate(inspectDeepheart,completed);
  expect(observed).toMatchObject({status:'Completed',swift:true,pool:['L198'],reserved:[],heart:{deepheartTileKey:'0,1'},enemies:[],
   items:['LT183'],gold:initial.gold+300,xp:{Aldric:6850,Lyra:6850},history:[{event:'WE020',quest:'Q059',day:1,outcome:'Completed'}],
   awards:[{quest:'Q059',event:'WE020',day:1}]});
  expect(completed.equipmentDecks.Epic).toEqual(['EQ066']);
  expect(completed.inventory.Aldric.filter(item=>item.id==='EQ057')).toEqual([{key:'equipment:EQ057',kind:'equipment',id:'EQ057',qty:1}]);
  const proof=completed.campaign.lastQuestOutcome.q059ShatteredDeep;
  expect(proof).toMatchObject({tileKey:'0,1',swiftDescent:true});
  expect([...proof.guardIds].sort()).toEqual([...guardIds].sort());
  expect(proof.descent).toBeLessThanOrEqual(5);
  expect(observed.awards[0].q059ShatteredDeep).toEqual(proof);
  await rejoinBeaconOrChains(peer,connected.code,'Q059');
  await expect.poll(()=>peer.evaluate(inspectDeepheart)).toEqual(observed);
 }finally{await connected.close()}
});

test('Quest transition: Q058 solo chooses exactly three Ashenport sites and restores that choice from a save',async({page})=>{
 await open(page);
 await page.evaluate(source=>{init('Q001',['Aldric']);(0,eval)('('+source+')')();lobbyClose();render()},prepareDeepheartOpening.toString());
 await advanceToDrownedTide(page);
 await beginBeaconOrChains(page,'Q058');
 const measure=()=>page.evaluate(()=>({quest:g.campaign.currentQuest,round:g.round,crisis:g.campaign.c56Quest.counters.crisis,
  chosen:g.campaign.c56Quest.flags.q058ChosenSites,sites:Object.keys(g.campaign.c56Quest.objectives).sort(),
  location:g.tiles['0,0'].id,actions:heroActionCount('Aldric')}));
 const opened={quest:'Q058',round:1,crisis:0,chosen:null,sites:['L163#0','L164#0','L165#0','L166#0'],location:'L162',actions:3};
 await expect.poll(measure).toEqual(opened);
 const choices=page.locator('#questObjectiveStatus button[data-q058-omit-site]');
 await expect(choices).toHaveCount(4);
 await page.locator('#questObjectiveStatus button[data-q058-omit-site="L166"]').click();
 const chosen={...opened,chosen:['L163','L164','L165']};
 await expect.poll(measure).toEqual(chosen);
 await expect(choices).toHaveCount(0);
 const saved=await page.evaluate(()=>buildSaveFile('Ashenport — selected sites'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready());
 await page.evaluate(payload=>{lobbyClose();applyLoadedSave(payload)},saved);
 await expect.poll(measure).toEqual(chosen);
 await expect(choices).toHaveCount(0);
});

test('Quest transition: Q058 one paid site rescue cannot prevent the real Crisis 7 failure',async({page})=>{
 await open(page);
 await page.evaluate(()=>{
  init('Q058',['Aldric']);lobbyClose();
  const c=g.campaign,q=c.c56Quest;
  c.activeEvent='WE020';c.currentQuest='Q058';c.day=1;c.downtime=false;c.questStatus.Q058='Available';
  c.questStatus.Q059='Available';c.history=[];delete c.lastQuestOutcome;delete c.c5SavedSites;
  q.flags.q058ChosenSites=['L163','L164','L165'];
  q.counters={crisis:6,savedSites:0};
  const hall=g.pool.find(tile=>tile.id==='L163');
  g.pool=g.pool.filter(tile=>tile.id!=='L163');
  g.tiles['0,-1']={...hall,revealed:true,visited:true,enemies:[]};
  q.flags.revealed.L163=true;
  Object.assign(g.hero,{x:0,y:-1});
  g.gold=37;g.xp.Aldric=6500;g.levels.Aldric=11;g.round=7;g.phase='Hero Phase';g.actions=3;render();
 });
 const site=page.locator('#questObjectiveStatus button[data-q058-site="L163#0"]');
 await expect(site).toBeEnabled();
 await expect(site).toHaveText(/1 Action/);
 await site.click();
 await expect.poll(()=>page.evaluate(()=>({actions:heroActionCount('Aldric'),hp:g.campaign.c56Quest.objectives['L163#0'].hp,
  saved:g.campaign.c56Quest.counters.savedSites,status:g.campaign.questStatus.Q058}))).toEqual({actions:2,hp:0,saved:1,status:'Available'});
 await page.locator('#pass32521').click();
 const proof={round:7,beforeCrisis:6,crisis:7,wave:null,failure:true};
 await expect.poll(()=>page.evaluate(()=>({status:g.campaign.questStatus.Q058,day:g.campaign.day,downtime:g.campaign.downtime,
  last:g.campaign.lastQuestOutcome,gold:g.gold,xp:g.xp.Aldric,
  awards:Object.values(g.campaign.questRewardReceipts33622||{}).filter(row=>row.quest==='Q058')}))).toMatchObject({status:'Available',day:2,downtime:true,
  last:{quest:'Q058',outcome:'Failed',q058Crisis:proof},gold:37,xp:6500,awards:[]});
 expect(await page.evaluate(()=>g.campaign.history.filter(row=>row.quest==='Q058'))).toMatchObject([{quest:'Q058',outcome:'Failed',q058Crisis:proof}]);
});

test('Quest transition: Q059 solo resumes alternating Descent and crushes a cleared route behind the Hero',async({page})=>{
 await open(page);
 await page.evaluate(()=>{
  init('Q059',['Aldric']);lobbyClose();
  const shelf=g.pool.find(tile=>tile.id==='L195');
  g.pool=g.pool.filter(tile=>tile.id!=='L195');
  g.tiles['0,-1']={...shelf,revealed:true,visited:true,enemies:[]};
  g.campaign.c56Quest.flags.revealed.L195=true;
  Object.assign(g.hero,{x:0,y:-1});render();
 });
 const measure=()=>page.evaluate(()=>({round:g.round,phase:g.phase,descent:g.campaign.c56Quest.counters.descent,
  crushed:Object.values(g.tiles).filter(tile=>tile.c56Crushed&&tile.enemyCrushed1074).map(tile=>tile.id)}));
 expect(await measure()).toEqual({round:1,phase:'Hero Phase',descent:0,crushed:[]});
 for(const [round,descent,crushed] of [[2,1,[]],[3,1,[]],[4,2,['L194']],[5,2,['L194']]]){
  await page.locator('#pass32521').click();
  await expect.poll(measure).toEqual({round,phase:'Hero Phase',descent,crushed});
  if(round!==2)continue;
  const saved=await page.evaluate(()=>buildSaveFile('The Shattered Deep — first Descent tick'));
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.ascQuestTransition33626?.ready());
  await page.evaluate(payload=>{lobbyClose();applyLoadedSave(payload)},saved);
  await expect.poll(measure).toEqual({round,phase:'Hero Phase',descent,crushed});
 }
 await expect(page.locator('#questObjectiveStatus [data-q059-descent]')).toHaveText('Descent 2/8');
});

function prepareDrownedTideOpening({doomtide=3,combat=false}={}){
 const party=[...g.partyHeroes];
 init('Q059',party);
 const instance='drowned-tide-opening-native';
 const savedSites=party.length===1?['L164','L165']:['L164','L165','L166'];
 const beacon={event:'WE019',quest:'Q056',day:2,outcome:'Completed'};
 const chains={event:'WE019',quest:'Q057',day:3,outcome:'Completed'};
 const ash={event:'WE020',quest:'Q058',day:1,outcome:'Completed',q058Ashenport:{
  chosenSites:party.length===1?['L163','L164','L165']:['L163','L164','L165','L166'],savedSites,crisis:3}};
 const proof={tileKey:'0,1',descent:3,round:4,guardIds:['finale-prior-herald','finale-prior-golem'],swiftDescent:true};
 const depths={event:'WE020',quest:'Q059',day:2,outcome:'Completed',q059ShatteredDeep:proof};
 const receipt=(record,extra={})=>{
  const key=[instance,record.event,record.quest,record.day,'Completed'].join('|');
  return [key,{...record,key,instance,...extra}];
 };
 Object.assign(g.campaign,{instanceId32537:instance,masterworksDowntime1061:true,masterworksDowntimeAuthority1061:instance,
  currentQuest:'Q059',activeEvent:'WE020',day:3,downtime:true,campaignEnded:false,
  questStatus:{Q056:'Completed',Q057:'Completed',Q058:'Completed',Q059:'Completed',Q060:'Available'},
  lastQuestOutcome:depths,history:[beacon,chains,ash,depths],
  afterQuestExplore32920:{active:false,quest:'Q059'},afterQuestExploreDismissed32920:{Q059:true},
  c5Doomtide:doomtide,c5SavedSites:savedSites,c5BeaconRestored:true,c5OuterChainsBroken:true,c5SwiftDescent:true,
  factionReputation3342:{admiralty:2,tidewardens:3,freewake:1},
  questRewardReceipts33622:Object.fromEntries([receipt(beacon,{questItems:['LT182']}),receipt(chains,{questItems:['LT183']}),receipt(ash),receipt(depths)])});
 g.campaign.c56Quest.resolved=true;
 for(const tile of Object.values(g.tiles))tile.enemies=[];
 g.partyQuestItems=['LT182','LT183'];
 g.lootDeck=['LT002','LT001'];
 g.lootDiscard=[];
 g.equipmentDecks={...g.equipmentDecks,Legendary:party.length===1?['EQ027']:['EQ027','EQ035'],Mythic:['EQ076']};
 g.equipped.Aldric={Weapon:'EQ008',Armor:'EQ093',Shield:'EQ079',Offhand:null,Accessory:['EQ097']};
 if(party.includes('Lyra'))g.equipped.Lyra={...g.equipped.Lyra,Armor:'EQ094'};
 for(const hero of party){
  g.xp[hero]=6500;g.levels[hero]=11;
  g.inventory[hero]=Object.values(g.equipped[hero]||{}).flat().filter(id=>typeof id==='string')
   .map(id=>({key:'equipment:'+id,kind:'equipment',id,qty:1}));
 }
 g.gold=37;g.reputation=4;g.round=10;g.phase='Hero Phase';
 if(combat){
  startCampaignQuest('Q060');
  g.round=4;
  const world=ascEnemyWorld1074,tile=g.tiles['0,0'],quest=g.campaign.c56Quest;
  for(const [id,key] of [['L197','0,-1'],['L196','0,-2']]){
   const location=g.pool.find(card=>card.id===id);
   g.tiles[key]={...location,revealed:true,visited:true,enemies:[]};
   quest.flags.revealed[id]=true;
  }
  g.pool=[];
  Object.assign(g.lyra,{x:0,y:-2});
  world.q060BindOpening(g,'0,0');
  Object.assign(quest.objectives['L198#0'],{hp:0});
  Object.assign(quest.objectives['L198#1'],{hp:0});
  Object.assign(quest.objectives['L198#2'],{hp:1});
  const serik=tile.enemies.find(enemy=>enemy.enemyId==='E105');
  const herald=tile.enemies.find(enemy=>enemy.enemyId==='E104');
  tile.enemies=[serik,herald];
  herald.hp=3;
  const attack={attackerId:'Aldric',damageType:'Slashing',isAttack:true};
  ascEnemyRuntime1074.damage(serik,16,attack);
  const heart=tile.enemies.find(enemy=>world.enemyId(enemy)==='E106');
  ascEnemyRuntime1074.damage(heart,20,attack);
 }
}

function inspectDrownedTide(game=g){
 const c=game.campaign,q=c.c56Quest,flags=q?.flags;
 const rows=Object.entries(q?.objectives||{}).sort(([left],[right])=>left.localeCompare(right));
 return {event:c.activeEvent,quest:c.currentQuest,status:c.questStatus.Q060,day:c.day,round:game.round,doomtide:c.c5Doomtide,
  effective:flags?.effectiveFinalTrack,aids:flags?.q060Aids,savedSites:c.c5SavedSites,
  locations:Object.values(game.tiles).map(tile=>tile.id).sort(),pool:(game.pool||[]).map(tile=>tile.id).sort(),
  chains:Object.fromEntries(rows.map(([id,chain])=>[id,{hp:chain.hp,max:chain.max,headStart:chain.headStartByLT183===true}])),
  enemies:Object.values(game.tiles).flatMap(tile=>(tile.enemies||[]).filter(enemy=>enemy.hp>0)
   .map(enemy=>({id:enemy.enemyId||enemy.workbookId,hp:enemy.hp,loc:tile.id}))).sort((left,right)=>left.id.localeCompare(right.id)),
  choice:c.c5LeviathanOutcome??null,fate:c.c5SerikFate??null,victory:c.c5CampaignVictory===true,
  unlocked:c.c5StormwardensUnlocked===true,ended:c.campaignEnded===true,finale:c.c5FinaleState,last:c.lastQuestOutcome,
  history:(c.history||[]).filter(row=>row.quest==='Q060'),awards:Object.values(c.questRewardReceipts33622||{}).filter(row=>row.quest==='Q060'),
  items:(game.partyQuestItems||[]).map(item=>typeof item==='string'?item:item.id),gold:game.gold,reputation:game.reputation,
  xp:Object.fromEntries(game.partyHeroes.map(hero=>[hero,game.xp[hero]])),
  potions:Object.fromEntries(game.partyHeroes.map(hero=>[hero,(game.inventory[hero]||[]).filter(item=>item.id==='LT002').reduce((sum,item)=>sum+item.qty,0)])),
  equipment:Object.fromEntries(game.partyHeroes.map(hero=>[hero,(game.inventory[hero]||[]).filter(item=>item.kind==='equipment').map(item=>item.id).sort()])),
  lootDeck:game.lootDeck,legendary:game.equipmentDecks.Legendary,mythic:game.equipmentDecks.Mythic};
}

const DROWNED_TIDE_CHOICES=['Bind','Banish','Bargain'];
const deepChain=(page,id)=>page.locator(`#questObjectiveStatus button[data-q060-chain="${id}"]`);
const drownedTideChoice=(page,choice)=>page.locator(`#questObjectiveStatus button[data-q060-ending="${choice}"]`);
const drownedTideChain=(hp,headStart=false)=>({hp,max:2,headStart});

async function declineEnemyReaction(page){
 const decline=page.locator('#reactionOverlay #declineReaction');
 if(await decline.isVisible())await decline.click();
}

async function awaitDrownedTideActions(page){
 await expect.poll(async()=>{
  await declineEnemyReaction(page);
  await declineDeepheartVisit(page);
  return page.evaluate(()=>g.phase==='Hero Phase'&&!g.autoRoundResolving3259&&heroActionCount('Aldric')>0);
 },{timeout:15000}).toBe(true);
}

async function drownedTideEnemyHp(page,id){
 return page.evaluate(id=>(g.tiles['0,0'].enemies||[]).find(enemy=>ascEnemyWorld1074.enemyId(enemy)===id)?.hp||0,id);
}

async function attackDrownedTideBoss(page,id,{floor=false}={}){
 await awaitDrownedTideActions(page);
 const before=await drownedTideEnemyHp(page,id);
 const actions=await page.evaluate(()=>({round:g.round,count:heroActionCount('Aldric')}));
 await page.locator('#attack').click();
 await expect.poll(async()=>{
 await declineEnemyReaction(page);
  if(!floor)return await drownedTideEnemyHp(page,id)<before;
  return page.evaluate(({round,count})=>g.round>round||heroActionCount('Aldric')<count,actions);
 },{timeout:10000}).toBe(true);
 if(floor)expect(await drownedTideEnemyHp(page,id)).toBe(before);
}

function expectDrownedTideReward(after,before,choice){
 const xp=Object.fromEntries(Object.entries(before.xp).map(([hero,value])=>[hero,value+450]));
 expect(after).toMatchObject({choice,fate:'Defeated',victory:true,unlocked:true,ended:true,status:'Completed',
  last:{quest:'Q060',outcome:'Completed',q060Leviathan:{defeatedBoss:{hp:0}}},
  history:[{quest:'Q060',event:'WE020',outcome:'Completed'}],
  finale:{finalDoomtide:before.doomtide,savedSites:before.savedSites,factionReputation:{admiralty:2,tidewardens:3,freewake:1},serikFate:'Defeated',leviathanOutcome:choice},
  xp,reputation:before.reputation+3,gold:before.gold,legendary:[],mythic:before.mythic,items:['LT182','LT183','LT184'],savedSites:before.savedSites});
 expect(after.items.filter(id=>id==='LT184')).toHaveLength(1);
 expect(after.awards).toHaveLength(1);
 expect(after.awards[0]).toMatchObject({quest:'Q060',event:'WE020',drownedTideChoice:choice,reputation:3,questItems:['LT184'],q060Leviathan:after.last.q060Leviathan});
 const equipment=Object.entries(after.equipment).map(([hero,ids])=>ids.filter(id=>!before.equipment[hero].includes(id)));
 expect(equipment.every(cards=>cards.length===1)).toBe(true);
 expect(equipment.flat().sort()).toEqual([...before.legendary].sort());
}

test('Quest transition: Q060 solo completes the Drowned Tide from a saved Q059 using real combat and Chains',async({page})=>{
 test.setTimeout(110000);
 await open(page);
 const saved=await page.evaluate(source=>{
  init('Q001',['Aldric']);(0,eval)('('+source+')')();lobbyClose();return buildSaveFile('Drowned Tide — after Shattered Deep');
 },prepareDrownedTideOpening.toString());
 await page.evaluate(payload=>applyLoadedSave(payload),saved);
 await beginBeaconOrChains(page,'Q060');
 await expect.poll(()=>page.evaluate(inspectDrownedTide)).toMatchObject({event:'WE020',quest:'Q060',status:'Available',day:3,round:1,
  doomtide:3,effective:2,aids:{freewake:true,beaconChapel:false,beaconLens:true,chainSigil:true,swiftDescent:true},
  locations:['L198'],pool:['L196','L197'],chains:{'L198#0':drownedTideChain(1,true),'L198#1':drownedTideChain(2)},
  enemies:[{id:'E105',hp:32,loc:'L198'}],items:['LT182','LT183'],savedSites:['L164','L165'],lootDeck:['LT001'],potions:{Aldric:1},
  history:[],awards:[],choice:null});
 expect(await page.evaluate(()=>Object.keys(g.campaign.c56Quest.objectives).sort())).toEqual(['L198#0','L198#1']);
 for(const choice of DROWNED_TIDE_CHOICES)await expect(drownedTideChoice(page,choice)).toHaveCount(0);
 await awaitDrownedTideActions(page);
 const firstChain=deepChain(page,'L198#0');
 await expect(firstChain).toHaveText(/1 Action/);
 await firstChain.click();
 await expect.poll(()=>page.evaluate(()=>({actions:heroActionCount('Aldric'),hp:g.campaign.c56Quest.objectives['L198#0'].hp}))).toEqual({actions:2,hp:0});
 for(let attacks=0;attacks<4&&await drownedTideEnemyHp(page,'E105')>0;attacks++)await attackDrownedTideBoss(page,'E105');
 const replacement=await page.evaluate(()=>g.tiles['0,0'].enemies.map(enemy=>[ascEnemyWorld1074.enemyId(enemy),enemy.hp]));
 expect(replacement).toEqual([['E106',44]]);
 expect(await page.evaluate(()=>g.campaign.c56Quest.flags.q060Transformation)).toMatchObject({tileKey:'0,0',hp:16});
 for(let attacks=0;attacks<5&&await drownedTideEnemyHp(page,'E106')>22;attacks++)await attackDrownedTideBoss(page,'E106');
 expect(await drownedTideEnemyHp(page,'E106')).toBe(22);
 await attackDrownedTideBoss(page,'E106',{floor:true});
 expect(await page.evaluate(()=>g.campaign.c56Quest.flags.q060Surge)).toMatchObject({tileKey:'0,0',hp:22});
 for(const choice of DROWNED_TIDE_CHOICES)await expect(drownedTideChoice(page,choice)).toHaveCount(0);
 for(const hp of [1,0]){
  await awaitDrownedTideActions(page);
  await deepChain(page,'L198#1').click();
  await expect.poll(()=>page.evaluate(()=>g.campaign.c56Quest.objectives['L198#1'].hp)).toBe(hp);
 }
 for(const choice of DROWNED_TIDE_CHOICES)await expect(drownedTideChoice(page,choice)).toHaveCount(0);
 for(let attacks=0;attacks<5&&await drownedTideEnemyHp(page,'E106')>0;attacks++)await attackDrownedTideBoss(page,'E106');
 for(const choice of DROWNED_TIDE_CHOICES)await expect(drownedTideChoice(page,choice)).toBeEnabled();
 const before=await page.evaluate(inspectDrownedTide);
 expect(before).toMatchObject({status:'Available',choice:null,awards:[]});
 await drownedTideChoice(page,'Bind').click();
 await expect.poll(()=>page.evaluate(()=>g.campaign.c5LeviathanOutcome)).toBe('Bind');
 const completed=await page.evaluate(inspectDrownedTide);
 expectDrownedTideReward(completed,before,'Bind');
 const aftermath=await page.evaluate(()=>buildSaveFile('The Drowned Tide — Bind'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready());
 await page.evaluate(payload=>{lobbyClose();applyLoadedSave(payload)},aftermath);
 expect(await page.evaluate(inspectDrownedTide)).toEqual(completed);
 for(const choice of DROWNED_TIDE_CHOICES)await expect(drownedTideChoice(page,choice)).toHaveCount(0);
});

test('Quest transition: Q060 room applies saved-site aids, finite potions and the final Doomtide roster on Begin',async({browser})=>{
 const connected=await room(browser,2,{hostHero:'Aldric',fromDisk:true,orderedJoin:true,prepare:prepareDrownedTideOpening,prepareArgs:{doomtide:8}});
 const [host,peer]=connected.pages;
 try{
  await beginBeaconOrChains(host,'Q060');
  await host.waitForFunction(()=>ascQuestTransition33626.result());
  const result=await host.evaluate(()=>ascQuestTransition33626.result());
  expect(result.accepted,result.reason).toBe(true);
  const opened=await canonical(host),observed=await host.evaluate(inspectDrownedTide,opened);
  expect(observed).toMatchObject({event:'WE020',quest:'Q060',status:'Available',day:3,round:1,doomtide:8,effective:7,
   aids:{freewake:true,beaconChapel:true,beaconLens:true,chainSigil:true,swiftDescent:true},locations:['L198'],pool:['L196','L197'],
   chains:{'L198#0':drownedTideChain(1,true),'L198#1':drownedTideChain(2),'L198#2':drownedTideChain(2)},
   enemies:[{id:'E103',hp:22,loc:'L198'},{id:'E104',hp:19,loc:'L198'},{id:'E105',hp:32,loc:'L198'}],
   items:['LT182','LT183'],savedSites:['L164','L165','L166'],lootDeck:['LT001'],potions:{Aldric:1,Lyra:0},history:[],awards:[],choice:null});
  expect(Object.keys(observed.chains)).toEqual(['L198#0','L198#1','L198#2']);
  await expect.poll(()=>peer.evaluate(inspectDrownedTide)).toEqual(observed);
  await expect.poll(()=>peer.evaluate(()=>partyHeroes().map(hero=>heroHasCondition(hero,'Guarded')))).toEqual([true,true]);
  await rejoinBeaconOrChains(peer,connected.code,'Q060');
  await expect.poll(()=>peer.evaluate(inspectDrownedTide)).toEqual(observed);
 }finally{await connected.close()}
});

test('Quest transition: Q060 room pays the last Chain, defeats the Leviathan Heart and records only the host ending',async({browser})=>{
 test.setTimeout(150000);
 const connected=await room(browser,2,{hostHero:'Aldric',fromDisk:true,orderedJoin:true,restoreRound:4,
  prepare:prepareDrownedTideOpening,prepareArgs:{doomtide:8,combat:true}});
 const [host,peer]=connected.pages;
 try{
  const initial=await canonical(host),hearts=initial.tiles['0,0'].enemies.filter(enemy=>enemy.enemyId==='E106');
  expect(hearts).toMatchObject([{hp:24}]);
  const [heart]=hearts;
  const transformed=initial.campaign.c56Quest.flags.q060Transformation;
  expect(transformed).toMatchObject({tileKey:'0,0',hp:16});
  for(const choice of DROWNED_TIDE_CHOICES)await expect(drownedTideChoice(host,choice)).toHaveCount(0);
  await claimDeepheartTurn(host,'Aldric');
  host.removeAllListeners('dialog');
  host.on('dialog',dialog=>{
   if(dialog.type()==='prompt'&&/^Choose target:/i.test(dialog.message())){
    const match=dialog.message().split('\n').map(line=>line.match(/^\s*(\d+)\.\s+(?:The )?Leviathan Heart\b/i)).find(Boolean);
    if(match)return dialog.accept(match[1]);
   }
   return dialog.dismiss();
  });
  const attackAt=await host.evaluate(()=>questPackets.length);
  await host.locator('#attack').click();
  await expect.poll(async()=>{
   for(const page of connected.pages)await declineEnemyReaction(page);
   return host.evaluate(at=>questPackets.slice(at).some(packet=>packet.type==='ENEMY_ACTIVATION_ACK1074'),attackAt);
  },{timeout:15000}).toBe(true);
  const activation=await host.evaluate(at=>questPackets.slice(at).find(packet=>packet.type==='ENEMY_ACTIVATION_ACK1074').data,attackAt);
  const threshold=await canonical(peer),surge=threshold.campaign.c56Quest.flags.q060Surge;
  expect(await peer.evaluate(inspectDrownedTide,threshold)).toMatchObject({status:'Available',awards:[],
   enemies:[{id:'E104',hp:3,loc:'L198'},{id:'E106',hp:22,loc:'L198'}],chains:{'L198#2':drownedTideChain(1)}});
  expect(surge).toMatchObject({tileKey:'0,0',hp:22});
  expect([heart.enemyUid1074,heart.roomEnemyId3301]).toContain(activation.enemyId);
  expect(threshold.enemyRules1074.activationJobs[activation.token]).toMatchObject({enemyId:activation.enemyId,round:4});
  const last=deepChain(host,'L198#2');
  await expect(last).toBeEnabled();
  await expect(last).toHaveText(/1 Action/);
  const chainAt=await host.evaluate(()=>questPackets.length);
  await last.click();
  const chainReply=await host.waitForFunction(at=>questPackets.slice(at).find(packet=>
   packet.type==='MECHANICS_COMMAND_ACK'&&packet.data?.result?.chainId==='L198#2')?.data.result,chainAt,{timeout:15000});
  expect(await chainReply.jsonValue()).toMatchObject({cost:1,afterHp:0,destroyed:true,lastChain:true});
  const unbound=await canonical(peer);
  expect(await peer.evaluate(inspectDrownedTide,unbound)).toMatchObject({status:'Available',awards:[],
   enemies:[{id:'E106',hp:22,loc:'L198'}],chains:{'L198#2':drownedTideChain(0)}});
  expect(unbound.roomAuthority3300.actions.Aldric).toBe(threshold.roomAuthority3300.actions.Aldric-1);
  for(const choice of DROWNED_TIDE_CHOICES)await expect(drownedTideChoice(host,choice)).toHaveCount(0);
  for(let n=0;n<5&&await drownedTideEnemyHp(host,'E106')>0;n++){
   if(await host.evaluate(()=>heroActionCount('Aldric')===0))await finishDeepheartRound(connected);
   const before=await drownedTideEnemyHp(host,'E106');
   await host.locator('#attack').click();
   await expect.poll(async()=>{
    for(const page of connected.pages)await declineEnemyReaction(page);
    return await drownedTideEnemyHp(host,'E106')<before;
   },{timeout:10000}).toBe(true);
  }
  for(const choice of DROWNED_TIDE_CHOICES)await expect(drownedTideChoice(host,choice)).toBeEnabled();
  await expect(peer.locator('#questObjectiveStatus').getByText('The room host chooses the Leviathan Heart outcome.',{exact:true})).toBeVisible();
  for(const choice of DROWNED_TIDE_CHOICES)await expect(drownedTideChoice(peer,choice)).toHaveCount(0);
  const before=await host.evaluate(inspectDrownedTide,await canonical(host));
  expect(before).toMatchObject({status:'Available',choice:null,awards:[]});
  const rejectedAt=await peer.evaluate(()=>{
   const at=questPackets.length;
   mpSend('Q060_DROWNED_TIDE_CHOICE',{id:'peer-drowned-tide',choice:'Banish',baseRevision:mpRoomRevision,
    campaignId:g.campaign.instanceId32537,questEpoch33626:g.questTransitionAuthority33626?.epoch??0});
   return at;
  });
  const rejection=await peer.waitForFunction(at=>questPackets.slice(at).find(packet=>packet.type==='Q060_DROWNED_TIDE_CHOICE_REJECTED'&&packet.data?.id==='peer-drowned-tide')?.data,rejectedAt);
  const rejected=await rejection.jsonValue();
  expect(rejected.reason||rejected.error).toMatch(/host/i);
  const selectedAt=await host.evaluate(()=>{
   const send=mpSend;
   mpSend=function(type,data){
    if(type==='Q060_DROWNED_TIDE_CHOICE')window.drownedTideChoiceCommand=structuredClone(data);
    return send.apply(this,arguments);
   };
   return questPackets.length;
  });
  await drownedTideChoice(host,'Bargain').click();
  await host.waitForFunction(at=>questPackets.slice(at).some(packet=>packet.type==='Q060_DROWNED_TIDE_CHOICE_ACK'),selectedAt);
  const completed=await host.evaluate(inspectDrownedTide,await canonical(host));
  expectDrownedTideReward(completed,before,'Bargain');
  expect(completed.last.q060Leviathan).toMatchObject({chainHealth:{'L198#0':0,'L198#1':0,'L198#2':0},transformation:transformed,surge,
   defeatedBoss:{uid:transformed.toUid,locationId:'L198',tileKey:'0,0',hp:0}});
  await expect.poll(()=>peer.evaluate(inspectDrownedTide)).toEqual(completed);
  const replayAt=await host.evaluate(()=>{const at=questPackets.length;mpSend('Q060_DROWNED_TIDE_CHOICE',drownedTideChoiceCommand);return at});
  await host.waitForFunction(at=>questPackets.slice(at).some(packet=>packet.type==='Q060_DROWNED_TIDE_CHOICE_ACK'&&packet.data?.duplicate),replayAt);
  await rejoinBeaconOrChains(peer,connected.code,'Q060');
  await expect.poll(()=>peer.evaluate(inspectDrownedTide)).toEqual(completed);
  expect(await host.evaluate(inspectDrownedTide,await canonical(host))).toEqual(completed);
 }finally{await connected.close()}
});

test('Quest transition: every solo Lost Hero returns at Level 1 on a clean next-Quest board',async({page},info)=>{
 await open(page);
 const results=await page.evaluate(()=>{
  const heroes=['Aldric','Lyra','Elara','Vaelis','Rowan','Seraphine','Thorne','Cassian','Kael','Mira','Malachar','Garruk','Veyra','Mordren','Lucien','Asha'];
  return heroes.map(hero=>{
   init('Q001',[hero]);lobbyClose();const initial=searchHeroState(hero),initialZones=hero==='Aldric'?[g.heroDeck,g.heroHand,g.heroDiscard]:hero==='Lyra'?[g.lyraDeck,g.lyraHand,g.lyraDiscard]:hero==='Seraphine'?[g.seraphineDeck,g.seraphineHand,g.seraphineDiscard]:[initial.deck,initial.hand,initial.discard],expectedCards=initialZones.reduce((n,z)=>n+z.length,0);g.campaign.day=2;g.campaign.questStatus.Q001='Completed';g.campaign.questStatus.Q002='Available';g.campaign.downtime=true;
   g.campaign.heroFates[hero]={status:'Lost',quest:'Q001',day:1};searchHeroState(hero).hp=0;g.xp[hero]=3000;g.levels[hero]=heroLevel(hero);g.inventory[hero]=[{key:'loot:LT001',kind:'loot',id:'LT001',qty:4}];
   g.round=10;g.tiles['9,9']={...structuredClone(g.tiles['0,0']),id:'AUDIT-OLD',enemies:[]};g.gold=37;g.reputation=4;
   startCampaignQuest('Q002');const body=searchHeroState(hero),zones=hero==='Aldric'?[g.heroDeck,g.heroHand,g.heroDiscard]:hero==='Lyra'?[g.lyraDeck,g.lyraHand,g.lyraDiscard]:hero==='Seraphine'?[g.seraphineDeck,g.seraphineHand,g.seraphineDiscard]:[body.deck,body.hand,body.discard];
   return {hero,level:heroLevel(hero),xp:g.xp[hero],hp:body.hp,max:ascQuestTransitionRules33626.maxHealth(g,hero),fate:g.campaign.heroFates[hero],board:Object.keys(g.tiles),round:g.round,quest:g.campaign.currentQuest,inventory:g.inventory[hero],equipment:g.equipped[hero],expectedEquipment:ascQuestTransitionRules33626.starting(hero).equipment,gold:g.gold,reputation:g.reputation,cards:zones.map(z=>z.length),expectedCards,position:heroPos(hero)};
  });
 });
 await info.attach('all-hero-death-replacement-measurement',{body:JSON.stringify(results),contentType:'application/json'});
 for(const result of results){expect(result.quest,result.hero).toBe('Q002');expect(result.level,result.hero).toBe(1);expect(result.xp,result.hero).toBe(0);expect(result.hp,result.hero).toBe(result.max);expect(result.fate).toMatchObject({status:'Replacement',quest:'Q002'});expect(result.board).toEqual(['0,0']);expect(result.round).toBe(1);expect(result.inventory).toEqual([{key:'loot:LT002',kind:'loot',id:'LT002',qty:1}]);expect(result.equipment).toEqual(result.expectedEquipment);expect(result.gold).toBe(37);expect(result.reputation).toBe(4);expect(result.cards.reduce((a,b)=>a+b,0),result.hero).toBe(result.expectedCards);expect(result.cards[1]).toBe(5);expect(result.position).toEqual({x:0,y:0})}
});

test('Masterworks marks Death at real solo attempt closure, then replaces using finite copies',async({page})=>{
 await open(page);
 await page.evaluate(()=>{
  init('Q001',['Aldric','Lyra','Rowan']);lobbyClose();
  const c=g.campaign;c.instanceId32537='death-lifecycle-solo';c.masterworksDowntime1061=true;c.masterworksDowntimeAuthority1061=c.instanceId32537;
  c.questStatus.Q001='Completed';c.questStatus.Q002='Available';c.day=2;
  c.history=[{event:'WE001',quest:'Q001',outcome:'Completed',day:1}];c.lastQuestOutcome={quest:'Q001',outcome:'Completed',day:1};
  c.afterQuestExplore32920={active:true,quest:'Q001'};c.downtime=false;
  g.tiles['1,0']={...structuredClone(g.tiles['0,0']),id:'L001',enemies:[]};
  g.lyra.x=1;g.lyra.hp=0;handleHeroZero('Lyra');healHeroBy('Lyra',1,'Existing revival');
  g.lyra.hp=0;g.lyra.x=0;handleHeroZero('Lyra');
  runtimeHeroState('Rowan').x=1;runtimeHeroState('Rowan').hp=0;handleHeroZero('Rowan');
  g.xp.Rowan=3000;g.levels.Rowan=heroLevel('Rowan');
  g.inventory.Rowan=[{key:'loot:LT001',kind:'loot',id:'LT001',qty:2}];
  g.equipped.Rowan={Weapon:'EQ045',Accessory:['EQ097']};g.equipmentDecks={Common:['EQ082','EQ003']};
  g.lootDeck=['LT002'];render();
 });
 expect(await page.evaluate(()=>Object.values(ascPartyStash1061.snapshot(g).receipts))).toEqual([]);
 await page.getByRole('button',{name:'Proceed to Downtime →',exact:true}).click();
 const closed=await page.evaluate(()=>({hall:Object.values(ascPartyStash1061.snapshot(g).receipts),fates:g.campaign.heroFates,gear:g.equipped.Rowan}));
 expect(closed.hall).toHaveLength(1);
 expect(closed.hall[0]).toMatchObject({hero:'Rowan',heroInstance:1,quest:'Q001',day:2,xp:3000});
 expect(closed.hall[0].recovered.map(entry=>[entry.item.id,entry.item.qty])).toEqual([['LT001',2],['EQ045',1],['EQ097',1]]);
 expect(closed.fates.Lyra.status).toBe('Downed');
 expect(closed.gear.Weapon).toBeNull();
 await page.evaluate(()=>startCampaignQuest('Q002'));
 const next=await page.evaluate(()=>({quest:g.campaign.currentQuest,stash:ascPartyStash1061.snapshot(g),loot:g.lootDeck,stock:g.equipmentDecks.Common,
  fates:g.campaign.heroFates,xp:g.xp.Rowan,level:g.levels.Rowan,inventory:g.inventory.Rowan,equip:g.equipped.Rowan}));
 expect(next.quest).toBe('Q002');
 expect(next.stash.heroInstances.Rowan).toBe(2);
 expect(next.stash.replacements[closed.hall[0].key]).toBe(2);
 expect(next.stash.items).toHaveLength(3);
 expect(next.fates.Rowan.status).toBe('Replacement');expect(next.fates.Lyra.status).toBe('Survived');
 expect([next.level,next.xp]).toEqual([1,0]);expect(next.inventory).toEqual([]);expect(next.loot).toEqual(['LT002']);
 expect(next.equip).toEqual({Weapon:null,Armor:'EQ082',Shield:null,Offhand:null,Accessory:[]});expect(next.stock).toEqual(['EQ003']);
});

test('Masterworks preserves pre-reset death and Downed state through solo failure staging',async({page})=>{
 await open(page);
 const result=await page.evaluate(()=>{
  init('Q001',['Aldric','Rowan']);lobbyClose();
  const c=g.campaign;c.instanceId32537='death-failure-solo';c.masterworksDowntime1061=true;c.masterworksDowntimeAuthority1061=c.instanceId32537;
  g.round=4;runtimeHeroState('Rowan').x=1;runtimeHeroState('Rowan').hp=0;handleHeroZero('Rowan');
  g.xp.Rowan=1000;g.levels.Rowan=heroLevel('Rowan');
  g.inventory.Rowan=[{key:'loot:LT001',kind:'loot',id:'LT001',qty:2}];g.equipped.Rowan={Weapon:'EQ045',Accessory:[]};
  g.equipmentDecks={Common:[]};g.lootDeck=[];
  resolveQuestAttempt('Failed');
  const failed={quest:g.campaign.currentQuest,round:g.round,downtime:g.campaign.downtime,hp:runtimeHeroState('Rowan').hp,
   xp:g.xp.Rowan,stash:ascPartyStash1061.snapshot(g),fate:g.campaign.heroFates.Rowan.status};
  startCampaignQuest('Q001');
  return {failed,retry:{quest:g.campaign.currentQuest,downtime:g.campaign.downtime,hp:runtimeHeroState('Rowan').hp,
   xp:g.xp.Rowan,stash:ascPartyStash1061.snapshot(g),fate:g.campaign.heroFates.Rowan.status,inventory:g.inventory.Rowan}};
 });
 expect(result.failed).toMatchObject({quest:'Q001',round:1,downtime:true,hp:0,xp:1000,fate:'Lost'});
 expect(Object.values(result.failed.stash.receipts)).toHaveLength(1);
 expect(result.failed.stash.items.map(entry=>entry.item.id)).toEqual(['LT001','EQ045']);
 expect(result.retry).toMatchObject({quest:'Q001',downtime:false,hp:9,xp:0,fate:'Replacement',inventory:[]});
 expect(result.retry.stash.heroInstances.Rowan).toBe(2);
 expect(result.retry.stash.receipts).toEqual(result.failed.stash.receipts);
});

test('Masterworks room closes aftermath, persists one death and preserves the receipt on replacement and rejoin',async({browser})=>{
 const connected=await room(browser,2,{hostHero:'Lyra',peerHero:'Rowan',fromDisk:true,orderedJoin:true,prepare:()=>{
  const c=g.campaign;c.instanceId32537='death-lifecycle-room';c.masterworksDowntime1061=true;c.masterworksDowntimeAuthority1061=c.instanceId32537;c.day=2;c.downtime=false;
  c.currentQuest='Q001';c.activeEvent='WE001';c.questStatus.Q001='Completed';c.questStatus.Q002='Available';
  c.history=[{event:'WE001',quest:'Q001',outcome:'Completed',day:1}];c.lastQuestOutcome={quest:'Q001',outcome:'Completed',day:1};
  c.afterQuestExplore32920={active:true,quest:'Q001',startedRound:10};c.afterQuestExploreDismissed32920={Q001:false};
  c.heroFates.Rowan={status:'Lost',quest:'Q001',day:2};
  g.round=10;g.phase='Hero Phase';g.tiles['0,0'].enemies=[];runtimeHeroState('Rowan').hp=0;
  g.xp.Rowan=3000;g.levels.Rowan=heroLevel('Rowan');
  g.inventory.Rowan=[{key:'loot:LT001',kind:'loot',id:'LT001',qty:2}];
  g.equipped.Rowan={Weapon:'EQ045',Accessory:['EQ097']};g.equipmentDecks={Common:['EQ082','EQ003']};g.lootDeck=['LT002'];
  render();
 }});
 const [host,peer]=connected.pages;
 try{
  // The server assigns host to the first connected socket, not the fixture array index.
  // Await the real roster before executing host-only actions.
  for(const page of connected.pages)await expect.poll(()=>page.evaluate(()=>ascendancePartyLobby32759().players.find(player=>player.isHost)?.hero),{timeout:10000}).toBe('Lyra');
  await canonical(peer);
  const before=await canonical(host);
  expect(before.campaign.instanceId32537).toBe('death-lifecycle-room');
  expect(before.campaign.downtime).toBe(false);expect(before.campaign.afterQuestExplore32920.active).toBe(true);
  expect(before.campaign.partyStash1061?.items||[]).toEqual([]);
  await host.evaluate(()=>{
   window.masterworksClosureSends=[];
   const send=mpSend;mpSend=function(type,data){
    if(type==='STATE'||type==='GAME_PATCH_3322'){
     const c=(data?.state||data)?.game?.campaign;
     masterworksClosureSends.push({type,downtime:c?.downtime,aftermath:c?.afterQuestExplore32920,baseline:mpRoomRevision});
    }
    return send.apply(this,arguments);
   };
  });
  await host.getByRole('button',{name:'Proceed to Downtime →',exact:true}).click();
  for(const page of connected.pages)await expect.poll(()=>page.evaluate(()=>({downtime:g.campaign.downtime,records:Object.values(ascPartyStash1061.snapshot(g).receipts).length})),{timeout:15000}).toEqual({downtime:true,records:1}).catch(async error=>{
   const diagnosis=await host.evaluate(()=>({sends:masterworksClosureSends,pending:{location:!!pLoc,search:!!pSearch,encounter:!!pEnc},
    received:questPackets.slice(-20).map(p=>({type:p.type,revision:p.revision,reason:p.data?.reason,downtime:p.data?.game?.campaign?.downtime})),lastLog:g.adventureLog?.slice(0,5)}));
   throw Error(`${error.message}\n${JSON.stringify(diagnosis)}`);
  });
  const closed=await settleFixtureWrites(connected);
  const [receipt]=Object.values(closed.campaign.partyStash1061.receipts);
  expect(receipt).toMatchObject({hero:'Rowan',heroInstance:1,xp:3000});
  expect(receipt.recovered.map(entry=>entry.item.id)).toEqual(['LT001','EQ045','EQ097']);
  expect(closed.inventory.Rowan).toEqual([]);expect(closed.equipped.Rowan.Weapon).toBeNull();
  await host.evaluate(()=>startCampaignQuest('Q002'));
  await host.waitForFunction(()=>ascQuestTransition33626.result()&&!ascQuestTransition33626.pending(),null,{timeout:15000}).catch(async error=>{
   const diagnosis=await host.evaluate(()=>({role:mpRole,host:ascendancePartyLobby32759().players.find(player=>player.isHost)?.hero,revision:mpRoomRevision,quest:g.campaign.currentQuest,downtime:g.campaign.downtime,pending:ascQuestTransition33626.pending(),result:ascQuestTransition33626.result(),received:questPackets.slice(-20).map(p=>({type:p.type,revision:p.revision,reason:p.data?.reason})),lastLog:g.adventureLog?.slice(0,5)}));
   throw Error(`${error.message}\n${JSON.stringify(diagnosis)}`);
  });
  const outcome=await host.evaluate(()=>ascQuestTransition33626.result());expect(outcome.accepted,outcome.reason||'Server confirmed replacement').toBe(true);
  const saved=await canonical(host);
  expect(saved.campaign.partyStash1061.receipts).toEqual(closed.campaign.partyStash1061.receipts);
  expect(saved.campaign.partyStash1061.heroInstances.Rowan).toBe(2);
  expect(saved.campaign.partyStash1061.replacements[receipt.key]).toBe(2);
  expect(saved.inventory.Rowan).toEqual([]);expect(saved.lootDeck).toEqual(['LT002']);
  expect(saved.equipped.Rowan).toEqual({Weapon:null,Armor:'EQ082',Shield:null,Offhand:null,Accessory:[]});
  expect(saved.equipmentDecks.Common).toEqual(['EQ003']);
  expect([saved.levels.Rowan,saved.xp.Rowan,saved.heroRuntimeStates.Rowan.hp]).toEqual([1,0,9]);
  await peer.reload({waitUntil:'domcontentloaded'});await peer.waitForFunction(()=>window.ascQuestTransition33626?.ready());
  await peer.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Rowan');mpConnect()},connected.code);
  await peer.waitForFunction(()=>mpJoinReady&&document.body.dataset.ascAdventureActive==='1'&&g.campaign.currentQuest==='Q002');
  const rejoined=await peer.evaluate(()=>({memorials:Object.values(ascPartyStash1061.snapshot(g).receipts),instance:g.campaign.partyStash1061.heroInstances.Rowan}));
  expect(rejoined.instance).toBe(2);expect(rejoined.memorials).toHaveLength(1);expect(rejoined.memorials[0].key).toBe(receipt.key);
 }finally{await connected.close()}
});

test('Masterworks room Retreat button commits the final-day result before advancing the World Event',async({browser})=>{
 const connected=await savedRoom(browser,()=>{
  const c=g.campaign;c.instanceId32537='marked-retreat-room';c.masterworksDowntime1061=true;c.masterworksDowntimeAuthority1061=c.instanceId32537;c.day=5;c.downtime=false;
  c.currentQuest='Q001';c.activeEvent='WE001';c.questStatus.Q001='Available';c.q001.resolved=false;
  c.history=[];delete c.lastQuestOutcome;g.round=10;g.phase='Hero Phase';g.tiles['0,0'].enemies=[];
  runtimeHeroState('Rowan').hp=4;render();
 });
 const {host}=connected;
 try{
  const unexpected=[];
  host.removeAllListeners('dialog');
  host.on('dialog',dialog=>{unexpected.push(dialog.message());return dialog.dismiss()});
  const read=()=>host.evaluate(()=>({
   event:g.campaign.activeEvent,day:g.campaign.day,history:g.campaign.history,downtime:g.campaign.downtime,
   resolved:g.campaign.q001.resolved,acks:questPackets.filter(packet=>packet.type==='QUEST_RETREAT_1061_ACK').length,
  }));
  const before=await read();
  const button=host.locator('#campaignRetreatTop');
  const confirmation=host.getByRole('dialog',{name:'Retreat from Q001?',exact:true});
  await button.click();
  await expect(confirmation).toContainText('consumes the current Campaign Day');
  expect(await read()).toEqual(before);
  await confirmation.getByRole('button',{name:'Keep playing',exact:true}).click();
  await expect(confirmation).toHaveCount(0);
  expect(await read()).toEqual(before);
  await button.click();
  await confirmation.getByRole('button',{name:'Retreat Quest',exact:true}).click();
  await host.waitForFunction(()=>questPackets.some(packet=>packet.type==='QUEST_RETREAT_1061_ACK')&&g.campaign.activeEvent==='WE002');
  expect((await read()).acks).toBe(before.acks+1);
  expect(unexpected).toEqual([]);
  const next=await host.evaluate(()=>questPackets.find(packet=>packet.type==='WORLD_EVENT_ADVANCE_ACK_33627').data.state.game);
  expect(next.campaign).toMatchObject({day:1,currentQuest:'Q004',activeEvent:'WE002',downtime:true,
   lastQuestOutcome:{quest:'Q001',day:5,outcome:'Retreated'}});
  expect(next.campaign.history).toHaveLength(1);
  expect(next.campaign.history[0]).toMatchObject({event:'WE001',quest:'Q001',day:5,outcome:'Retreated'});
  expect(next.heroRuntimeStates.Rowan.hp).toBe(4);
 }finally{await connected.close()}
});

test('Masterworks phase worker closes completed victory exploration when the last Hero falls',async({browser})=>{
 const connected=await savedRoom(browser,()=>{
  const c=g.campaign;c.instanceId32537='marked-aftermath-defeat';c.masterworksDowntime1061=true;c.masterworksDowntimeAuthority1061=c.instanceId32537;c.day=2;c.downtime=false;
  c.currentQuest='Q001';c.activeEvent='WE001';c.questStatus.Q001='Completed';c.q001.resolved=true;
  c.lastQuestOutcome={quest:'Q001',outcome:'Completed',day:1};c.history=[{event:'WE001',...c.lastQuestOutcome}];
  c.afterQuestExplore32920={active:true,quest:'Q001',startedRound:10};c.afterQuestExploreDismissed32920={Q001:false};
  g.round=10;g.phase='Hero Phase';
  g.tiles['0,0'].enemies=[{type:'audit-attacker',name:'Audit attacker',hp:10,max:10,armor:0,attack:20,move:0,range:0,conditions:[]}];
  const rowan=runtimeHeroState('Rowan');rowan.hp=1;
  const cards=[...rowan.deck,...rowan.hand,...rowan.discard];
  rowan.deck=cards.filter(card=>card.speed!=='Reaction'&&card.category!=='Reaction');rowan.hand=[];
  rowan.discard=cards.filter(card=>card.speed==='Reaction'||card.category==='Reaction');
  g.xp.Rowan=3000;g.levels.Rowan=heroLevel('Rowan');
  g.inventory.Rowan=[{key:'loot:LT001',kind:'loot',id:'LT001',qty:2}];g.equipped.Rowan={Weapon:'EQ045',Accessory:[]};
  render();
 });
 const {host,initial:before}=connected;
 try{
  expect(before.campaign.afterQuestExplore32920.active).toBe(true);expect(before.heroRuntimeStates.Rowan.hp).toBe(1);
  await host.evaluate(()=>ascRoomTurn33618.claim());
  await host.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Rowan');
  await host.evaluate(()=>ascRoomTurn33618.end());
  await host.waitForFunction(()=>questPackets.some(packet=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(packet.type)));
  const reply=await host.evaluate(()=>questPackets.find(packet=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(packet.type)));
  expect(reply.type,reply.data.reason||'Server closed the aftermath').toBe('ROUND_RESOLVE_ACK');
  const closed=await host.evaluate(()=>questPackets.find(packet=>packet.type==='STATE'&&packet.data.game.campaign.downtime).data.game);
  expect(closed.campaign).toMatchObject({downtime:true,questStatus:{Q001:'Completed'},afterQuestExplore32920:{active:false,quest:'Q001'}});
  expect(closed.campaign.history).toEqual(before.campaign.history);
  expect(closed.heroRuntimeStates.Rowan.hp).toBe(0);
  const [receipt]=Object.values(closed.campaign.partyStash1061.receipts);
  expect(receipt).toMatchObject({hero:'Rowan',heroInstance:1,xp:3000});
  expect(receipt.recovered.map(entry=>entry.item.id)).toEqual(['LT001','EQ045']);
 }finally{await connected.close()}
});

test('Quest transition: a solo Downed survivor keeps progression and gear, recovers setup Health and gets no replacement Potion',async({page},info)=>{
 await open(page);const result=await page.evaluate(()=>{
  init('Q001',['Rowan']);lobbyClose();g.campaign.day=2;g.campaign.questStatus.Q001='Completed';g.campaign.questStatus.Q002='Available';g.campaign.downtime=true;
  g.campaign.heroFates.Rowan={status:'Downed',quest:'Q001',day:1};runtimeHeroState('Rowan').hp=0;g.xp.Rowan=3000;g.levels.Rowan=heroLevel('Rowan');g.inventory.Rowan=[{key:'loot:LT001',kind:'loot',id:'LT001',qty:4}];g.equipped.Rowan={...startingEquipmentFor('Rowan'),Accessory:['EQ097']};
  const before={xp:g.xp.Rowan,level:heroLevel('Rowan'),inventory:structuredClone(g.inventory.Rowan),gear:structuredClone(g.equipped.Rowan)};startCampaignQuest('Q002');
  return {before,after:{xp:g.xp.Rowan,level:heroLevel('Rowan'),inventory:g.inventory.Rowan,gear:g.equipped.Rowan},hp:runtimeHeroState('Rowan').hp,max:ascQuestTransitionRules33626.maxHealth(g,'Rowan'),fate:g.campaign.heroFates.Rowan};
 });
 expect(result.after).toEqual(result.before);expect(result.hp).toBe(result.max);expect(result.fate).toMatchObject({status:'Survived',quest:'Q002'});
 await info.attach('downed-survivor-measurement',{body:JSON.stringify(result),contentType:'application/json'});
});

test('Quest transition: retained-Level abilities refresh and Level 5 Mira keeps her selected Masterwork once',async({page},info)=>{
 await open(page);
 const aldric=await page.evaluate(()=>{
  init('Q001',['Aldric']);lobbyClose();g.xp.Aldric=3000;g.levels.Aldric=heroLevel('Aldric');g.campaign.questStatus.Q001='Completed';g.campaign.questStatus.Q002='Available';g.campaign.downtime=true;
  g.campaign.levelRuntime3360={quest:'Q001',hero:{Aldric:{used:{oldQuest:true},round:{},buff:{}}},round:9};
  startCampaignQuest('Q002');return {level:heroLevel('Aldric'),guarded:heroHasCondition('Aldric','Guarded'),quest:g.campaign.levelRuntime3360.quest,oldUse:g.campaign.levelRuntime3360.hero?.Aldric?.used?.oldQuest||false};
 });
 await page.waitForFunction(()=>window.ascMasterwork1066);
 await page.evaluate(()=>{init('Q001',['Mira']);lobbySetMultiplayerControls('local','','Mira');lobbyClose();render()});
 const masterwork=page.getByRole('dialog',{name:'Mira’s Masterwork',exact:true});
 await expect(masterwork).toHaveCount(0);
 await expect(page.getByRole('button',{name:'Choose Masterwork · Mira',exact:true})).toHaveCount(0);
 await page.evaluate(()=>{g.xp.Mira=1400;g.levels.Mira=heroLevel('Mira');render()});
 await masterwork.getByRole('button',{name:'Weapon',exact:true}).click();
 await page.waitForFunction(()=>g.heroAbilityRuntime3362?.flags?.['Mira::Masterwork']==='Weapon');
 await page.evaluate(()=>{
  g.campaign.questStatus.Q001='Completed';g.campaign.questStatus.Q002='Available';g.campaign.downtime=true;
  startCampaignQuest('Q002');
 });
 await expect(masterwork).toBeVisible();
 expect(await page.evaluate(()=>({quest:g.campaign.currentQuest,slot:g.heroAbilityRuntime3362.flags['Mira::Masterwork']}))).toEqual({quest:'Q001',slot:'Weapon'});
 await masterwork.getByRole('button',{name:'Armor',exact:true}).click();
 await page.waitForFunction(()=>g.campaign.currentQuest==='Q002');
 const mira=await page.evaluate(()=>{
  const saved=serializableGameState();applySerializedGameState(saved);
  return {choice:g.heroAbilityRuntime3362?.flags?.['Mira::Masterwork'],level:heroLevel('Mira'),receipts:g.adventureLog.filter(line=>line.includes('Masterwork: Armor selected.')).length};
 });
 await expect(masterwork).toHaveCount(0);
 expect(aldric.level).toBeGreaterThanOrEqual(2);expect(aldric.guarded).toBe(true);expect(aldric.quest).toBe('Q002');expect(aldric.oldUse).toBe(false);
 expect(mira.choice).toBe('Armor');expect(mira.level).toBe(5);expect(mira.receipts).toBe(1);
 await info.attach('quest-start-ability-measurement',{body:JSON.stringify({aldric,mira}),contentType:'application/json'});
});

test('Quest transition: existing relic and faction setup effects survive the new board without duplicate benefits',async({page},info)=>{
 await open(page);
 const effects=[];
 for(const spec of [{quest:'Q043',faction:'spiritCourt',condition:'Inspired'},{quest:'Q049',faction:'beaconOrder',condition:'Guarded'},{quest:'Q067',faction:'firstDawn',condition:'Inspired'}]){
  await page.evaluate(spec=>{
   init('Q001',['Rowan']);lobbyClose();g.campaign.activeEvent='WE'+String(Math.floor((Number(spec.quest.slice(1))-1)/3)+1).padStart(3,'0');g.campaign.currentQuest='Q001';g.campaign.questStatus[spec.quest]='Available';g.campaign.questStatus.Q001='Completed';g.campaign.downtime=true;g.campaign.factionReputation3342={[spec.faction]:5};
   startCampaignQuest(spec.quest);
  },spec);
  if(spec.faction==='spiritCourt'){
   const blessing=page.getByRole('dialog',{name:'Spirit Court Exalted',exact:true});
   await expect(blessing.getByRole('button',{name:'Begin Guarded',exact:true})).toBeVisible();
   await page.keyboard.press('Escape');
   await expect(blessing).toBeVisible();
   expect(await page.evaluate(()=>g.campaign.currentQuest)).toBe('Q001');
   await blessing.getByRole('button',{name:'Begin Inspired',exact:true}).click();
  }
  await page.waitForFunction(quest=>g.campaign.currentQuest===quest,spec.quest);
  effects.push(await page.evaluate(spec=>({...spec,actualQuest:g.campaign.currentQuest,conditions:[...searchHeroState('Rowan').conditions],marked:g.campaign.repPerks3360?.quest?.[spec.quest]?.startPerks3360,choices:g.questSetupChoices33626}),spec));
 }
 const noTokenRelic=await page.evaluate(()=>{
  init('Q001',['Rowan']);g.campaign.questStatus.Q001='Completed';g.campaign.questStatus.Q002='Available';g.campaign.downtime=true;g.inventory.Rowan.push({key:'loot:LT149',kind:'loot',id:'LT149',qty:1});g.campaign.usesAscendanceTokens=false;startCampaignQuest('Q002');
  return {hand:searchHeroState('Rowan').hand.length,tokens:g.campaign.ascendanceTokens||0,marked:g.relicShardQuest33612?.['Q002:1:0']};
 });
 for(const effect of effects){expect(effect.actualQuest).toBe(effect.quest);expect(effect.conditions).toContain(effect.condition);expect(effect.marked).toBe(true);expect(effect.choices).toEqual(effect.faction==='spiritCourt'?{spiritCourt:'Inspired'}:{})}
 expect(noTokenRelic).toEqual({hand:6,tokens:0,marked:true});
 await info.attach('quest-setup-existing-benefits-measurement',{body:JSON.stringify({effects,noTokenRelic}),contentType:'application/json'});
});

for(const count of [1,2])test(`Quest transition: ${count===1?'one online Hero':'two native browser clients'} atomically reset the board and replace a dead host without resource rollback`,async({browser},info)=>{
 const connected=await room(browser,count),host=connected.pages[0];
 try{
  const before=await canonical(host);expect(before.campaign.currentQuest).toBe('Q001');expect(before.round).toBe(10);if(count===2)expect(before.inventory.Lyra).toEqual([{key:'loot:LT001',kind:'loot',id:'LT001',qty:3},{key:'loot:LT149',kind:'loot',id:'LT149',qty:1}]);expect(before.heroRuntimeStates.Rowan.hp).toBe(0);expect(before.campaign.heroFates.Rowan.status).toBe('Lost');
  await host.evaluate(()=>{window.oldQuestRead33626=structuredClone([...questPackets].reverse().find(message=>message.type==='ROOM_STATE'))});
  await host.evaluate(()=>startCampaignQuest('Q002'));
  await host.waitForFunction(()=>!!ascQuestTransition33626.result()&&!ascQuestTransition33626.pending(),null,{timeout:10000}).catch(async error=>{throw new Error('Quest transition did not commit: '+JSON.stringify(await host.evaluate(()=>({result:ascQuestTransition33626.result(),pending:ascQuestTransition33626.pending(),quest:g.campaign.currentQuest,round:g.round,log:g.adventureLog?.slice(-5),types:questPackets.slice(-15).map(p=>p.type)})))+' '+error.message)});
  const transitionResult=await host.evaluate(()=>ascQuestTransition33626.result());expect(transitionResult.accepted,transitionResult.reason||'Server confirmed the next Quest').toBe(true);
  const saved=await canonical(host);expect(saved.campaign.currentQuest).toBe('Q002');expect(saved.round).toBe(1);expect(saved.phase).toBe('Hero Phase');expect(Object.keys(saved.tiles)).toEqual(['0,0']);expect(saved.pool.length).toBeGreaterThan(0);expect(saved.heroRuntimeStates.Rowan.hp).toBe(9);expect(saved.xp.Rowan).toBe(0);expect(saved.levels.Rowan).toBe(1);expect(saved.campaign.heroFates.Rowan).toMatchObject({status:'Replacement',quest:'Q002'});expect(saved.inventory.Rowan).toEqual([{key:'loot:LT002',kind:'loot',id:'LT002',qty:1}]);expect(saved.gold).toBe(before.gold);expect(saved.reputation).toBe(before.reputation);
  expect(saved.campaign.ascendanceTokens).toBe(count===2?5:4);
  expect(saved.startingHealingPotionsInitialized).toBe(true);expect(saved.startingPotionRosterFix3233).toBe(true);
  if(count===2){expect(saved.inventory.Lyra).toEqual(before.inventory.Lyra);expect(saved.xp.Lyra).toBe(before.xp.Lyra);expect(saved.lyra.hp).toBe(8);expect(saved.lyraHand).toHaveLength(5);expect(saved.relicShardQuest33612['Q002:2:0']).toBe(true)}
  for(const page of connected.pages){await expect.poll(()=>page.evaluate(()=>({quest:g.campaign.currentQuest,round:g.round,hp:runtimeHeroState('Rowan').hp,tiles:Object.keys(g.tiles)}))).toEqual({quest:'Q002',round:1,hp:9,tiles:['0,0']});await page.evaluate(()=>{mpSend('REQUEST_HERO_STATE',{});mpSend('REQUEST_EXPLORATION_STATE',{});mpSend('REQUEST_RESOURCE_STATE',{});mpSend('REQUEST_PHASE_STATE',{});mpSend('REQUEST_TURN_STATE',{})})}
  await host.waitForTimeout(200);const afterReads=await canonical(host);expect(afterReads.inventory).toEqual(saved.inventory);for(const page of connected.pages)await expect.poll(()=>page.evaluate(()=>({inventory:g.inventory,initialized:g.startingHealingPotionsInitialized,repaired:g.startingPotionRosterFix3233}))).toEqual({inventory:saved.inventory,initialized:true,repaired:true});expect(afterReads.heroRuntimeStates.Rowan.hp).toBe(9);expect(afterReads.round).toBe(1);expect(Object.keys(afterReads.tiles)).toEqual(['0,0']);
  await host.evaluate(()=>mpHandleMessage(oldQuestRead33626));expect(await host.evaluate(()=>({quest:g.campaign.currentQuest,round:g.round,hp:runtimeHeroState('Rowan').hp,tiles:Object.keys(g.tiles)}))).toEqual({quest:'Q002',round:1,hp:9,tiles:['0,0']});
  await host.reload({waitUntil:'domcontentloaded'});await host.waitForFunction(()=>window.ascQuestTransition33626?.ready());
  await host.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Rowan');mpConnect()},connected.code);
  await host.waitForFunction(()=>mpJoinReady&&document.body.dataset.ascAdventureActive==='1'&&g.campaign.currentQuest==='Q002');
  expect(await host.evaluate(()=>({round:g.round,hp:runtimeHeroState('Rowan').hp,level:heroLevel('Rowan'),tiles:Object.keys(g.tiles),tokens:g.campaign.ascendanceTokens}))).toEqual({round:1,hp:9,level:1,tiles:['0,0'],tokens:count===2?5:4});
  expect(await host.evaluate(()=>({inventory:g.inventory,initialized:g.startingHealingPotionsInitialized,repaired:g.startingPotionRosterFix3233}))).toEqual({inventory:saved.inventory,initialized:true,repaired:true});
  await host.evaluate(()=>ascRoomTurn33618.claim());await host.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Rowan');
  expect(await host.evaluate(()=>heroActionCount('Rowan'))).toBe(3);
  await info.attach('atomic-quest-transition-measurement',{body:JSON.stringify({clients:count,before:{quest:before.campaign.currentQuest,round:before.round,hp:before.heroRuntimeStates.Rowan.hp,gold:before.gold},after:{quest:saved.campaign.currentQuest,round:saved.round,hp:saved.heroRuntimeStates.Rowan.hp,gold:saved.gold,level:saved.levels.Rowan,tiles:Object.keys(saved.tiles),epoch:saved.questTransitionAuthority33626.epoch}}),contentType:'application/json'});
 }finally{await connected.close()}
});

test('Quest transition: reconnect replays the same request after the commit reply is lost without a second setup reward',async({browser},info)=>{
 const connected=await room(browser,2),host=connected.pages[0];
 try{
  await settleFixtureWrites(connected);
  await host.evaluate(()=>{
   window.questRetryCommands33626=[];const priorSend=mpSend,priorReceive=mpHandleMessage;let lostSocket=null;
   mpSend=function(type,data){if(type==='QUEST_TRANSITION_33626')questRetryCommands33626.push(JSON.stringify(data));return priorSend.apply(this,arguments)};
   mpHandleMessage=function(message){
    if(['QUEST_TRANSITION_ACK_33626','QUEST_TRANSITION_STATE_33626'].includes(message.type)){
     if(!lostSocket){lostSocket=mpSocket;window.questLostReply33626={type:message.type,id:message.data.id};lostSocket.close();return}
     if(mpSocket===lostSocket)return;
    }
    return priorReceive.apply(this,arguments);
   };
   startCampaignQuest('Q002');
  });
  await host.waitForFunction(()=>window.questLostReply33626&&ascQuestTransition33626.result()?.accepted&&!ascQuestTransition33626.pending(),null,{timeout:20000});
  const attempts=await host.evaluate(()=>({commands:questRetryCommands33626,lost:questLostReply33626,result:ascQuestTransition33626.result(),joined:mpJoinReady}));
  expect(attempts.commands.length).toBeGreaterThanOrEqual(2);expect(new Set(attempts.commands).size).toBe(1);expect(JSON.parse(attempts.commands[0]).id).toBe(attempts.lost.id);expect(attempts.result.id).toBe(attempts.lost.id);expect(attempts.joined).toBe(true);
  const saved=await canonical(host);expect(saved.questTransitionAuthority33626.epoch).toBe(1);expect(saved.campaign.currentQuest).toBe('Q002');expect(saved.round).toBe(1);expect(Object.keys(saved.tiles)).toEqual(['0,0']);expect(saved.campaign.ascendanceTokens).toBe(5);expect(saved.gold).toBe(37);expect(saved.reputation).toBe(4);expect(saved.levels.Rowan).toBe(1);expect(saved.xp.Rowan).toBe(0);expect(saved.heroRuntimeStates.Rowan.hp).toBe(9);expect(saved.inventory.Rowan).toEqual([{key:'loot:LT002',kind:'loot',id:'LT002',qty:1}]);expect(Object.keys(saved.questTransitionAuthority33626.commands)).toHaveLength(1);
  await expect.poll(()=>connected.pages[1].evaluate(()=>({quest:g.campaign.currentQuest,epoch:g.questTransitionAuthority33626.epoch,tokens:g.campaign.ascendanceTokens}))).toEqual({quest:'Q002',epoch:1,tokens:5});
  await info.attach('quest-transition-reconnect-measurement',{body:JSON.stringify({attempts:attempts.commands.length,sameRequest:true,epoch:saved.questTransitionAuthority33626.epoch,quest:saved.campaign.currentQuest,tokens:saved.campaign.ascendanceTokens,level:saved.levels.Rowan,hp:saved.heroRuntimeStates.Rowan.hp}),contentType:'application/json'});
 }finally{await connected.close()}
});

test('Quest transition: repeated lost confirmations stop retrying, show safe recovery and preserve the single committed Quest',async({browser},info)=>{
 test.setTimeout(75000); // The production recovery deadline is 45 seconds, including reconnect delays.
 const connected=await room(browser,1),host=connected.pages[0];
 try{
  await settleFixtureWrites(connected);
  await host.evaluate(()=>{
   window.questRetryCommands33626=[];const priorSend=mpSend,priorReceive=mpHandleMessage;
   mpSend=function(type,data){if(type==='QUEST_TRANSITION_33626')questRetryCommands33626.push(JSON.stringify(data));return priorSend.apply(this,arguments)};
   mpHandleMessage=function(message){if(['QUEST_TRANSITION_ACK_33626','QUEST_TRANSITION_STATE_33626'].includes(message.type))return;return priorReceive.apply(this,arguments)};
   startCampaignQuest('Q002');
  });
  try{await host.waitForFunction(()=>ascQuestTransition33626.result()?.uncertain&&!ascQuestTransition33626.pending(),null,{timeout:55000})}
  catch(error){const state=await host.evaluate(()=>({result:ascQuestTransition33626.result(),pending:ascQuestTransition33626.pending(),ready:mpJoinReady,socket:mpSocket?.readyState,quest:g.campaign.currentQuest,commands:questRetryCommands33626.map(raw=>{const c=JSON.parse(raw);return {id:c.id,baseRevision:c.baseRevision,fromQuest:c.fromQuest,quest:c.quest}}),events:window.ascDebug3271?.events?.filter(e=>e.dir==='QUEST').slice(-12).map(e=>({type:e.type,detail:e.detail}))}));throw new Error(error.message+'; transition diagnostics='+JSON.stringify(state))}
  await expect(host.getByRole('button',{name:'Refresh room',exact:true})).toBeVisible();
  const failure=await host.evaluate(()=>({commands:questRetryCommands33626,result:ascQuestTransition33626.result(),quest:g.campaign.currentQuest,guarded:ascQuestTransition33626.suppressesWire('STATE')}));
  expect(failure.commands).toHaveLength(4);expect(new Set(failure.commands).size).toBe(1);expect(failure.quest).toBe('Q001');expect(failure.guarded).toBe(true);expect(failure.result.reason).toContain('Refresh the room');
  // A later canonical read is safe even when every specialized reply was lost.
  const saved=await canonical(host);expect(saved.campaign.currentQuest).toBe('Q002');expect(saved.questTransitionAuthority33626.epoch).toBe(1);expect(saved.campaign.ascendanceTokens).toBe(4);expect(saved.inventory.Rowan).toEqual([{key:'loot:LT002',kind:'loot',id:'LT002',qty:1}]);expect(saved.gold).toBe(37);expect(saved.reputation).toBe(4);
  expect(await host.evaluate(()=>({quest:g.campaign.currentQuest,guarded:ascQuestTransition33626.suppressesWire('STATE')}))).toEqual({quest:'Q002',guarded:false});await expect(host.getByRole('button',{name:'Refresh room',exact:true})).toHaveCount(0);
  await host.evaluate(()=>ascRoomTurn33618.claim());await host.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Rowan');expect(await host.evaluate(()=>({actions:heroActionCount('Rowan'),round:g.round,hp:runtimeHeroState('Rowan').hp}))).toEqual({actions:3,round:1,hp:9});
  await info.attach('quest-transition-bounded-recovery-measurement',{body:JSON.stringify({attempts:failure.commands.length,sameRequest:true,actionableRecovery:true,epoch:saved.questTransitionAuthority33626.epoch,quest:saved.campaign.currentQuest,nextTurnActions:3}),contentType:'application/json'});
 }finally{await connected.close()}
});

test('Quest transition: Sanctified Vanguard starts at Level 11 only after Seraphine gains Guarded, without recursion or repeated round use',async({page},info)=>{
 await open(page);
 const baseline=await page.evaluate(()=>{
  const rows=[],marker='Seraphine::Sanctified Vanguard';
  function campaign(level,heroes=['Seraphine','Rowan']){
   init('Q001',heroes);lobbyClose();g.xp.Seraphine=level===11?6500:5700;g.levels.Seraphine=level;
   g.campaign.activeEvent='WE017';g.campaign.currentQuest='Q049';g.campaign.questStatus.Q049='Completed';g.campaign.questStatus.Q050='Available';g.campaign.downtime=true;g.campaign.factionReputation3342={beaconOrder:5};
  }
  for(const level of [10,11]){campaign(level);startCampaignQuest('Q050');rows.push({level:heroLevel('Seraphine'),self:heroHasCondition('Seraphine','Guarded'),ally:heroHasCondition('Rowan','Guarded'),used:g.heroAbilityRuntime3362.round[marker]||0,choice:g.questSetupChoices33626.sanctifiedVanguard||null})}
  init('Q001',['Aldric','Seraphine']);g.xp.Aldric=3000;g.levels.Aldric=heroLevel('Aldric');g.xp.Seraphine=6500;g.levels.Seraphine=11;g.campaign.questStatus.Q001='Completed';g.campaign.questStatus.Q002='Available';g.campaign.downtime=true;startCampaignQuest('Q002');
  const otherHero={aldric:heroHasCondition('Aldric','Guarded'),seraphine:heroHasCondition('Seraphine','Guarded'),used:g.heroAbilityRuntime3362.round[marker]||0};
  campaign(11,['Seraphine','Rowan','Lyra']);startCampaignQuest('Q050');
  return {rows,otherHero};
 });
 const allyChoice=page.getByRole('dialog',{name:'Sanctified Vanguard',exact:true});
 await expect(allyChoice.getByRole('button',{name:'Decline the ally blessing',exact:true})).toBeVisible();
 expect(await page.evaluate(()=>g.campaign.currentQuest)).toBe('Q049');
 await allyChoice.getByRole('button',{name:'Lyra Nightshade',exact:true}).click();
 await page.waitForFunction(()=>g.campaign.currentQuest==='Q050');
 const afterChoice=await page.evaluate(()=>{
  const marker='Seraphine::Sanctified Vanguard';
  const selected={self:heroHasCondition('Seraphine','Guarded'),rowan:heroHasCondition('Rowan','Guarded'),lyra:heroHasCondition('Lyra','Guarded'),used:g.heroAbilityRuntime3362.round[marker],choice:g.questSetupChoices33626.sanctifiedVanguard};
  const previous=window.prompt;let prompts=0;window.prompt=function(text,...args){if(String(text).startsWith('Sanctified Vanguard:')){prompts++;return '2'}return previous.call(this,text,...args)};
  try{
   removeHeroCondition('Lyra','Guarded');removeHeroCondition('Seraphine','Guarded');addHeroCondition('Seraphine','Guarded');const repeated={prompts,ally:heroHasCondition('Lyra','Guarded'),used:g.heroAbilityRuntime3362.round[marker]};
   g.round=2;removeHeroCondition('Seraphine','Guarded');addHeroCondition('Seraphine','Guarded');const nextRound={prompts,ally:heroHasCondition('Lyra','Guarded'),used:g.heroAbilityRuntime3362.round[marker]};return {selected,repeated,nextRound};
  }finally{window.prompt=previous}
 });
 const measured={...baseline,...afterChoice};
 expect(measured.rows).toEqual([{level:10,self:true,ally:false,used:0,choice:null},{level:11,self:true,ally:true,used:1,choice:'Rowan'}]);
 expect(measured.otherHero).toEqual({aldric:true,seraphine:false,used:0});expect(measured.selected).toEqual({self:true,rowan:false,lyra:true,used:1,choice:'Lyra'});expect(measured.repeated).toEqual({prompts:0,ally:false,used:1});expect(measured.nextRound).toEqual({prompts:1,ally:true,used:2});
 await info.attach('quest-setup-vanguard-measurement',{body:JSON.stringify(measured),contentType:'application/json'});
});

function vanguardSetup(){
 g.round=10;g.phase='Hero Phase';g.gold=37;g.reputation=4;g.campaign.currentQuest='Q050';g.campaign.activeEvent='WE017';g.campaign.day=2;g.campaign.questStatus.Q050='Completed';g.campaign.questStatus.Q049='Available';g.campaign.downtime=true;
 g.campaign.afterQuestExploreDismissed32920={Q050:true};g.campaign.afterQuestExplore32920={active:false,quest:'Q050'};g.campaign.lastQuestOutcome={quest:'Q050',outcome:'Completed',event:'WE017',day:1};g.campaign.history=[{quest:'Q050',outcome:'Completed',event:'WE017',day:1}];g.campaign.factionReputation3342={beaconOrder:5};g.campaign.heroFates={};g.xp.Seraphine=6500;g.levels.Seraphine=11;g.seraphine.hp=3;if(g.partyHeroes.includes('Lyra'))g.lyra.hp=2;g.tiles['0,0'].enemies=[];g.pool=[];render();
}

test('Quest transition: two native clients preserve Sanctified Vanguard Guarded and its single round use through duplicate setup and rejoin',async({browser},info)=>{
 const connected=await room(browser,2,{hostHero:'Seraphine',peerHero:'Lyra',prepare:vanguardSetup}),host=connected.pages[0];
 try{
  const seeded=await settleFixtureWrites(connected);expect(seeded.campaign.currentQuest).toBe('Q050');expect(seeded.round).toBe(10);expect(seeded.partyHeroes).toEqual(['Seraphine','Lyra']);
  const started=await host.evaluate(()=>{const previous=mpSend;mpSend=function(type,data){if(type==='QUEST_TRANSITION_33626')window.vanguardCommand33626=structuredClone(data);return previous.apply(this,arguments)};const out=startCampaignQuest('Q049');return {out,pending:ascQuestTransition33626.pending(),result:ascQuestTransition33626.result(),quest:g.campaign.currentQuest,party:partyHeroes(),log:g.adventureLog?.slice(-4),dom:document.getElementById('log')?.innerText.slice(-1000),available:ascQuestTransitionRules33626.available(g,'Q049'),downtime:g.campaign.downtime}});expect(started.pending,JSON.stringify(started)).toBeTruthy();
  await host.waitForFunction(()=>ascQuestTransition33626.result()&&!ascQuestTransition33626.pending(),null,{timeout:10000});const result=await host.evaluate(()=>ascQuestTransition33626.result());expect(result.accepted,result.reason).toBe(true);const saved=await canonical(host),marker='Seraphine::Sanctified Vanguard';
  expect(saved.campaign.currentQuest).toBe('Q049');expect(saved.round).toBe(1);expect(saved.levels.Seraphine).toBe(11);expect(saved.seraphine.conditions).toEqual(['Guarded']);expect(saved.lyra.conditions).toEqual(['Guarded']);expect(saved.heroAbilityRuntime3362.round[marker]).toBe(1);expect(saved.questSetupChoices33626.sanctifiedVanguard).toBe('Lyra');expect(saved.gold).toBe(37);expect(saved.reputation).toBe(4);
  for(const page of connected.pages)await expect.poll(()=>page.evaluate(()=>({self:heroHasCondition('Seraphine','Guarded'),ally:heroHasCondition('Lyra','Guarded'),used:g.heroAbilityRuntime3362.round['Seraphine::Sanctified Vanguard']}))).toEqual({self:true,ally:true,used:1});
  const at=await host.evaluate(()=>{const at=questPackets.length;mpSend('QUEST_TRANSITION_33626',vanguardCommand33626);return at});await host.waitForFunction(at=>questPackets.slice(at).some(m=>m.type==='QUEST_TRANSITION_ACK_33626'&&m.data.duplicate),at);
  const duplicated=await canonical(host);expect(duplicated.questTransitionAuthority33626.epoch).toBe(1);expect(duplicated.lyra.conditions).toEqual(['Guarded']);expect(duplicated.heroAbilityRuntime3362.round[marker]).toBe(1);
  await host.reload({waitUntil:'domcontentloaded'});await host.waitForFunction(()=>ascQuestTransition33626?.ready());await host.evaluate(code=>{window.questPackets=[];const previous=mpHandleMessage;mpHandleMessage=function(m){questPackets.push(m);return previous.apply(this,arguments)};lobbySetMultiplayerControls('remote',code,'Seraphine');mpConnect()},connected.code);await host.waitForFunction(()=>mpJoinReady&&document.body.dataset.ascAdventureActive==='1'&&g.campaign.currentQuest==='Q049');
  const rejoined=await canonical(host);expect(rejoined.seraphine.conditions).toEqual(['Guarded']);expect(rejoined.lyra.conditions).toEqual(['Guarded']);expect(rejoined.heroAbilityRuntime3362.round[marker]).toBe(1);expect(rejoined.questTransitionAuthority33626.epoch).toBe(1);
  await info.attach('quest-setup-vanguard-measurement',{body:JSON.stringify({clients:2,quest:rejoined.campaign.currentQuest,level:rejoined.levels.Seraphine,seraphine:rejoined.seraphine.conditions,ally:rejoined.lyra.conditions,used:rejoined.heroAbilityRuntime3362.round[marker],epoch:rejoined.questTransitionAuthority33626.epoch,duplicate:true,rejoined:true}),contentType:'application/json'});
 }finally{await connected.close()}
});

test('Quest transition: a queued compatibility write refuses stale setup, and a new reviewed request commits once',async({browser},info)=>{
 const connected=await room(browser,2,{hostHero:'Seraphine',peerHero:'Lyra',prepare:vanguardSetup}),host=connected.pages[0];
 try{
  const before=await settleFixtureWrites(connected);
  await host.evaluate(()=>{
   window.questRaceSent33627=[];const prior=mpSend;let inject=true;
   mpSend=function(type,data){
    if(type==='QUEST_TRANSITION_33626'){
     window.questRaceLastCommand33627=structuredClone(data);questRaceSent33627.push({type,id:data.id,baseRevision:data.baseRevision});
     if(inject){
      inject=false;
      // The real socket processes this valid unchanged metadata snapshot first.
      // Its revision advance must make the following prepared Quest stale.
      const patch={type:'GAME_PATCH_3322',room:mpRoom,from:mpRole,data:{baseRevision:data.baseRevision,state:serializableGameState(),questEpoch33626:Number(g.questTransitionAuthority33626?.epoch||0)}};
      mpSocket.send(JSON.stringify(patch));questRaceSent33627.push({type:patch.type,baseRevision:patch.data.baseRevision});
     }
    }
    return prior.apply(this,arguments);
   };
   startCampaignQuest('Q049');
  });
  await host.waitForFunction(()=>ascQuestTransition33626.result()&&!ascQuestTransition33626.pending());
  const refused=await host.evaluate(()=>({result:ascQuestTransition33626.result(),sent:questRaceSent33627,packets:questPackets.filter(m=>m.type==='QUEST_TRANSITION_REJECTED_33626').map(m=>({type:m.type,revision:m.revision,id:m.data.id,reason:m.data.reason,quest:m.data.state.game.campaign.currentQuest}))}));
  expect(refused.result.accepted).toBe(false);expect(refused.result.reason).toContain('room changed before Quest setup');expect(refused.packets).toHaveLength(1);expect(refused.packets[0].revision).toBe(refused.sent[0].baseRevision+1);
  const unchanged=await canonical(host),boardAndResources=game=>({quest:game.campaign.currentQuest,round:game.round,tiles:game.tiles,gold:game.gold,reputation:game.reputation,inventory:game.inventory,equipped:game.equipped,seraphineHand:game.seraphineHand,lyraHand:game.lyraHand});
  expect(boardAndResources(unchanged)).toEqual(boardAndResources(before));expect(unchanged.questTransitionAuthority33626?.epoch||0).toBe(0);expect(unchanged.questSetupChoices33626?.sanctifiedVanguard).toBeUndefined();
  // A real new user request is prepared from the returned canonical campaign.
  await host.evaluate(()=>startCampaignQuest('Q049'));await host.waitForFunction(()=>ascQuestTransition33626.result()&&!ascQuestTransition33626.pending());
  const accepted=await host.evaluate(()=>ascQuestTransition33626.result());expect(accepted.accepted,accepted.reason).toBe(true);expect(accepted.id).not.toBe(refused.result.id);
  const after=await canonical(host);expect(after.campaign.currentQuest).toBe('Q049');expect(after.questTransitionAuthority33626.epoch).toBe(1);expect(Object.keys(after.questTransitionAuthority33626.commands)).toEqual([accepted.id]);expect(after.seraphine.conditions).toEqual(['Guarded']);expect(after.lyra.conditions).toEqual(['Guarded']);expect(after.heroAbilityRuntime3362.round['Seraphine::Sanctified Vanguard']).toBe(1);expect(after.gold).toBe(before.gold);expect(after.reputation).toBe(before.reputation);
  const at=await host.evaluate(()=>{const at=questPackets.length;mpSend('QUEST_TRANSITION_33626',questRaceLastCommand33627);return at});await host.waitForFunction(at=>questPackets.slice(at).some(m=>m.type==='QUEST_TRANSITION_ACK_33626'&&m.data.duplicate),at);
  const duplicated=await canonical(host);expect(duplicated.questTransitionAuthority33626.epoch).toBe(1);expect(Object.keys(duplicated.questTransitionAuthority33626.commands)).toEqual([accepted.id]);expect(duplicated.lyra.conditions).toEqual(['Guarded']);expect(duplicated.heroAbilityRuntime3362.round['Seraphine::Sanctified Vanguard']).toBe(1);expect(duplicated.gold).toBe(before.gold);expect(duplicated.reputation).toBe(before.reputation);
  for(const page of connected.pages)await expect.poll(()=>page.evaluate(()=>({quest:g.campaign.currentQuest,guarded:heroHasCondition('Lyra','Guarded'),used:g.heroAbilityRuntime3362.round['Seraphine::Sanctified Vanguard']}))).toEqual({quest:'Q049',guarded:true,used:1});
  await info.attach('deterministic-quest-revision-evidence',{body:JSON.stringify({refused,unchanged:{quest:unchanged.campaign.currentQuest,round:unchanged.round,gold:unchanged.gold,reputation:unchanged.reputation},accepted,after:{quest:duplicated.campaign.currentQuest,epoch:duplicated.questTransitionAuthority33626.epoch,used:duplicated.heroAbilityRuntime3362.round['Seraphine::Sanctified Vanguard'],duplicate:true}}),contentType:'application/json'});
 }finally{await connected.close()}
});

test('Quest transition: restoring a progressed legacy snapshot missing potion initialization flags never refills survivor inventory',async({page})=>{
 await open(page);const result=await page.evaluate(()=>{init('Q001',['Rowan','Lyra']);lobbyClose();g.round=10;g.campaign.day=2;g.campaign.history=[{quest:'Q001',outcome:'Completed',day:1}];g.campaign.questStatus.Q001='Completed';g.campaign.questStatus.Q002='Available';g.campaign.downtime=true;g.inventory.Rowan=[];g.inventory.Lyra=[{key:'loot:LT149',kind:'loot',id:'LT149',qty:1}];const expected=structuredClone(g.inventory),payload=serializableGameState();delete payload.game.startingHealingPotionsInitialized;delete payload.game.startingPotionRosterFix3233;applySerializedGameState(payload);render();render();const restored=structuredClone(g.inventory);startCampaignQuest('Q002');render();render();return {expected,restored,after:structuredClone(g.inventory),flags:[g.startingHealingPotionsInitialized,g.startingPotionRosterFix3233],quest:g.campaign.currentQuest}});
 expect(result.quest).toBe('Q002');expect(result.restored).toEqual(result.expected);expect(result.after).toEqual(result.expected);expect(result.flags).toEqual([true,true]);
});

function prepareGoblinUprisingDefeat({online=false,quest='Q012'}={}){
 init(quest,online?['Aldric','Lyra']:['Aldric']);lobbyClose();
 if(!online)lobbySetMultiplayerControls('local','GOBLIN-UPRISING-DEFEAT','Aldric');
 const completed={event:'WE004',quest:'Q010',day:1,outcome:'Completed'};
 Object.assign(g.campaign,{activeEvent:'WE004',instanceId32537:'goblin-uprising-defeat',day:2,downtime:false,
  questStatus:{Q010:'Completed',Q011:'Available',Q012:'Available'},history:[completed],lastQuestOutcome:completed,
  heroFates:online?{Lyra:{status:'Downed',quest,day:2}}:{}});
 const place=quest==='Q012'?'L021':'L020';
 const tile=g.pool.find(location=>location.id===place);
 if(!tile)throw Error(`Expected ${quest}'s authored ${place} starting Location in its Location pool.`);
 Object.assign(tile,{visited:true,revealed:true,firstVisitUsed:true,firstVisitTriggered:true,revealResolved:true,enemies:[]});
 g.tiles['0,0']=tile;
 g.pool=g.pool.filter(location=>location.id!==place);
 if(quest==='Q012'){
  q012Setup3231(tile);
  if(!online){
   const bodyguard=tile.enemies.find(enemy=>enemyId322(enemy)==='E018');
   tile.enemies=tile.enemies.filter(enemy=>enemyId322(enemy)==='E032'||enemy===bodyguard);
  }
 }else spawnQuestEnemies(tile,[['E001',1]]);
 g.round=4;g.hp=1;g.actions=1;g.conditions=[];g.heroHand=[];
 g.lyra.hp=0;g.lyra.actions=0;g.lyra.conditions=[];
 for(const hero of partyHeroes())g.equipped[hero]={Weapon:null,Armor:null,Shield:null,Offhand:null,Accessory:[]};
 if(online)g.roomAuthority3300={version:'3.36.21',round:4,phase:'Hero Phase',turnHero:'Aldric',activationSeq:1,
  actions:{Aldric:1,Lyra:0},started:{Aldric:true,Lyra:false},startSeqByHero:{Aldric:1,Lyra:0}};
 render();
}
function goblinUprisingDefeatView(game=g){
 const c=game.campaign,quest=c.currentQuest;
 return {round:game.round,hp:game.hp,xp:game.xp,gold:game.gold,items:game.partyQuestItems,loot:game.lootDeck,
  quest,day:c.day,ended:!!c.campaignEnded,status:c.questStatus[quest],fallCount:(c.effects||[]).filter(effect=>effect==='Stonebrook Falls').length,
  last:c.lastQuestOutcome,history:(c.history||[]).map(({quest,day,outcome})=>({quest,day,outcome})),
  continuation:ascQuestTransitionRules33626.chapterContinuation(game,'Q025')};
}
for(const scenario of [{quest:'Q011',online:false},{quest:'Q012',online:false},{quest:'Q012',online:true}]){
 test(`WE004 ${scenario.quest} ordinary Enemy Phase defeat ends Goblin Uprising in ${scenario.online?'two clients':'solo'}`,async({browser,page},info)=>{
  const connected=scenario.online?await room(browser,2,{fromDisk:true,orderedJoin:true,hostHero:'Aldric',restoreRound:4,
   prepare:prepareGoblinUprisingDefeat,prepareArgs:scenario}):null;
  const [host,peer]=connected?.pages||[page];
  try{
   if(!connected){await open(host);await host.evaluate(prepareGoblinUprisingDefeat,scenario)}
   const before=await host.evaluate(goblinUprisingDefeatView);
   expect(before).toMatchObject({round:4,hp:1,ended:false,status:'Available',fallCount:0});
   if(!connected)await host.evaluate(()=>{Math.random=()=>0.9});
   const pass=host.locator('#pass32521');
   await expect(pass).toBeEnabled();
   await pass.click();
   const expected={round:4,hp:0,quest:scenario.quest,day:2,ended:true,status:'Failed',fallCount:scenario.quest==='Q012'?1:0,
    last:{quest:scenario.quest,day:2,outcome:'Failed',goblinUprisingDefeat1061:true},continuation:null,
    history:[...before.history,{quest:scenario.quest,day:2,outcome:'Failed'}],xp:before.xp,gold:before.gold,items:before.items,loot:before.loot};
   const read=async()=>{
    for(const client of [host,peer].filter(Boolean))await declineEnemyReaction(client);
    return host.evaluate(goblinUprisingDefeatView);
   };
   await expect.poll(read,{timeout:18000}).toMatchObject(expected).catch(async error=>{
    const state=await host.evaluate(()=>({phase:g.phase,enemies:g.tiles['0,0']?.enemies.map(enemy=>[enemyId322(enemy),enemy.hp]),
     reports:g.adventureLog?.slice(0,10),turn:ascendancePassAudit32748(),busy:busy(),
     packets:questPackets.filter(packet=>/REJECTED|ROUND_RESOLVE/.test(packet.type)).slice(-6).map(packet=>[packet.type,packet.data?.reason])}));
    throw Error(error.message+' '+JSON.stringify(state));
   });
   let rejoined=null;
   if(peer){
    const saved=await canonical(peer);
    expect(await peer.evaluate(goblinUprisingDefeatView,saved)).toMatchObject(expected);
    await rejoinBeaconOrChains(peer,connected.code,'Q012');
    rejoined=await peer.evaluate(goblinUprisingDefeatView,await canonical(peer));
    expect(rejoined).toMatchObject(expected);
   }
   expect(await host.evaluate(()=>ascQuestTransitionRules33626.available(g,'Q012'))).toBe(false);
   await info.attach('we004-campaign-defeat-receipt',{body:JSON.stringify({before,after:await read(),rejoined}),
    contentType:'application/json'});
  }finally{if(connected)await connected.close()}
 });
}

test('Quest transition: Q060 rejects Retreat and a real two-Hero defeat ends Campaign V once',async({browser})=>{
 const connected=await room(browser,2,{fromDisk:true,orderedJoin:true,hostHero:'Aldric',restoreRound:4,prepare:()=>{
  init('Q060',['Aldric','Lyra']);lobbyClose();
  const prior={event:'WE020',quest:'Q059',day:1,outcome:'Completed'};
  Object.assign(g.campaign,{instanceId32537:'drowned-tide-defeat',masterworksDowntime1061:true,
   masterworksDowntimeAuthority1061:'drowned-tide-defeat',day:2,downtime:false,
   questStatus:{Q059:'Completed',Q060:'Available'},history:[prior],lastQuestOutcome:prior,c5SavedSites:['L164','L165','L166']});
  const tile=g.tiles['0,0'];
  Object.assign(tile,{visited:true,firstVisitUsed:true,firstVisitTriggered:true,revealResolved:true});
  tile.enemies.push(...['E104','E102','E102','E104'].map(id=>encounterEnemy320(id)));
  g.round=4;g.hp=1;g.actions=1;g.conditions=[];g.lyra.hp=0;g.lyra.actions=0;g.lyra.conditions=[];
  g.roomAuthority3300={version:'3.36.21',round:4,phase:'Hero Phase',turnHero:'Aldric',activationSeq:1,
   actions:{Aldric:1,Lyra:0},started:{Aldric:true,Lyra:false},startSeqByHero:{Aldric:1,Lyra:0}};
  g.campaign.heroFates={Lyra:{status:'Downed',quest:'Q060',day:2}};
  for(const hero of partyHeroes())g.equipped[hero]={Weapon:null,Armor:null,Shield:null,Offhand:null,Accessory:[]};
 }});
 const [host,peer]=connected.pages;
 try{
  const opening=await canonical(host);
  await expect(host.locator('#campaignRetreatTop')).toBeDisabled();
  await host.evaluate(()=>mpSend('QUEST_RETREAT_1061',{id:'q060-retreat-denied',baseRevision:mpRoomRevision,
   campaignId:g.campaign.instanceId32537,event:g.campaign.activeEvent,quest:'Q060',day:g.campaign.day}));
  await host.waitForFunction(()=>questPackets.some(packet=>packet.type==='QUEST_RETREAT_1061_REJECTED'&&
   packet.data.id==='q060-retreat-denied'&&packet.data.reason.includes('Retreat is unavailable')),null,{timeout:6000});
  await expect.poll(async()=>{
   for(const page of connected.pages)await declineEnemyReaction(page);
   await declineDeepheartVisit(host);
   await host.evaluate(()=>{
    const turn=ascRoomTurn33618.state();
    if(!turn||turn.resolving||turn.phase!=='Hero Phase'||g.hp<=0||turn.passed?.Aldric||turn.pendingByHero?.Aldric)return;
    if(turn.turnHero==='Aldric')ascRoomTurn33618.end();
    else if(!turn.turnHero)ascRoomTurn33618.claim();
   });
   return host.evaluate(()=>{
    const rejected=questPackets.findLast(packet=>packet.type==='ROUND_RESOLVE_REJECTED');
    if(rejected)return rejected.data.reason;
    return g.campaign.campaignEnded&&g.campaign.lastQuestOutcome?.q060Defeat===true;
   });
  },{timeout:20000}).toBe(true);
  const saved=await canonical(peer);
  expect(saved).toMatchObject({round:4,hp:0,lyra:{hp:0},xp:opening.xp,gold:opening.gold,campaign:{
   campaignEnded:true,downtime:true,day:2,questStatus:{Q060:'Failed'},c5AshenportDrowned:true,
   c5FinaleState:{savedSites:['L164','L165','L166'],serikFate:null,leviathanOutcome:null},
  }});
  expect(saved.campaign.history.filter(row=>row.quest==='Q060')).toMatchObject([{quest:'Q060',outcome:'Failed',q060Defeat:true}]);
  expect(saved.partyQuestItems).toEqual(opening.partyQuestItems);
  await rejoinBeaconOrChains(peer,connected.code,'Q060');
  const rejoined=await canonical(peer);
  expect(rejoined.campaign.history).toEqual(saved.campaign.history);
  expect(rejoined.campaign.c5FinaleState).toEqual(saved.campaign.c5FinaleState);
 }finally{await connected.close()}
});

test('LT149 room adds the exact sixth opening Hero card without Ascendance Tokens and replays only once',async({browser})=>{
 test.setTimeout(90000);
 const connected=await room(browser,2,{prepare:()=>{
  g.round=10;g.phase='Hero Phase';
  Object.assign(g.campaign,{currentQuest:'Q001',activeEvent:'WE001',day:2,downtime:true,
   usesAscendanceTokens:false,ascendanceTokens:4,lastQuestOutcome:{quest:'Q001',outcome:'Completed',event:'WE001',day:1},
   history:[{quest:'Q001',outcome:'Completed',event:'WE001',day:1}],afterQuestExploreDismissed32920:{Q001:true},
   afterQuestExplore32920:{active:false,quest:'Q001'}});
  g.campaign.questStatus.Q001='Completed';g.campaign.questStatus.Q002='Available';g.tiles['0,0'].enemies=[];
  g.inventory.Lyra=[{key:'loot:LT149',kind:'loot',id:'LT149',qty:1}];
  g.lootDeck=g.lootDeck.filter(id=>id!=='LT149');render();
 }});
 const [owner,peer]=connected.pages;
 try{
  await settleFixtureWrites(connected);
  await owner.evaluate(()=>{
   const send=mpSend;window.shardOpeningProbe=null;window.shardOpeningCommand=null;
   mpSend=function(type,data){
    if(type==='QUEST_TRANSITION_33626'&&data.state.game.lyraHand.length===6){
     const proposed=structuredClone(data),g=proposed.state.game;
     const sixth=g.lyraHand.pop();g.lyraDeck.unshift(sixth);delete g.relicShardQuest33612;
     window.shardOpeningProbe={originalHand:g.lyraHand.map(card=>card.uid),top:sixth.uid,drawCount:g.lyraDeck.length};
     window.shardOpeningCommand=proposed;
     return send.call(this,type,proposed);
    }
    return send.apply(this,arguments);
   };
  });
  await owner.getByRole('button',{name:/^Begin Q002/}).click();
  await expect(owner.getByRole('dialog')).toContainText('Q002');
  await owner.locator('#questNarrativeBegin3341').click();
  await owner.waitForFunction(()=>!!ascQuestTransition33626.result()&&!ascQuestTransition33626.pending(),null,{timeout:9000}).catch(async error=>{
   throw new Error(error.message+' '+JSON.stringify(await owner.evaluate(()=>({pending:ascQuestTransition33626.pending(),probe:shardOpeningProbe,packets:questPackets.slice(-12).map(packet=>[packet.type,packet.data?.reason]),recent:g.adventureLog?.slice(0,9),room:ascendancePartyLobby32759().players.map(p=>[p.hero,p.isHost])}))));
  });
  const result=await owner.evaluate(()=>ascQuestTransition33626.result());expect(result.accepted,result.reason).toBe(true);
  const probe=await owner.evaluate(()=>shardOpeningProbe);
  expect(probe.originalHand).toHaveLength(5);expect(probe.top).toBeTruthy();
  const expected={quest:'Q002',tokenCount:4,hand:[...probe.originalHand,probe.top],deck:probe.drawCount-1,stock:0,held:1,marked:true};
  const read=page=>page.evaluate(()=>({quest:g.campaign.currentQuest,tokenCount:g.campaign.ascendanceTokens,
   hand:g.lyraHand.map(card=>card.uid),deck:g.lyraDeck.length,stock:g.lootDeck.filter(id=>id==='LT149').length,
   held:countInventoryItem('Lyra','LT149'),marked:g.relicShardQuest33612?.['Q002:2:0']}));
  await expect.poll(()=>read(owner)).toEqual(expected);await expect.poll(()=>read(peer)).toEqual(expected);
  await owner.evaluate(()=>mpSend('QUEST_TRANSITION_33626',shardOpeningCommand));
  await owner.waitForFunction(()=>questPackets.some(packet=>packet.type==='QUEST_TRANSITION_ACK_33626'&&packet.data.duplicate===true));
  const saved=JSON.parse(fs.readFileSync(path.join(server.dir,connected.code+'.json'),'utf8')).state.game;
  expect(saved.lyraHand.map(card=>card.uid)).toEqual(expected.hand);
  expect(saved.lyraDeck).toHaveLength(expected.deck);
  await peer.reload({waitUntil:'domcontentloaded'});
  await peer.waitForFunction(()=>window.ascQuestTransition33626?.ready());
  await peer.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Lyra');mpConnect()},connected.code);
  await peer.waitForFunction(()=>mpJoinReady&&document.body.dataset.ascAdventureActive==='1'&&g.campaign.currentQuest==='Q002');
  await expect.poll(()=>read(peer)).toEqual(expected);
 }finally{await connected.close()}
});

function inspectEldergroveContinuation(game=g){
 const c=game.campaign;
 const carry={
  instance:c.instanceId32537,heroes:game.partyHeroes,inventory:game.inventory,equipped:game.equipped,
  equipmentInstances:game.equippedInstances1061,gold:game.gold,xp:game.xp,levels:game.levels,reputation:game.reputation,
  factionReputation:c.factionReputation3342,professions:c.professionMastery3280,stash:c.partyStash1061,
  items:game.partyQuestItems,loot:game.lootDeck,spentLoot:game.lootDiscard,equipmentDecks:game.equipmentDecks,
  choices:c.c3MountainHeartChoice,victory:c.c3CampaignVictory,title:c.c3HeartwardensUnlocked,
  instability:c.c3Instability,facilities:c.c3SavedFacilities,history:c.history,finale:c.questRewardReceipts33622,
  last:c.lastQuestOutcome,standalone:c.c4StandaloneApplied===true,
 };
 return {carry,quest:c.currentQuest,event:c.activeEvent,day:c.day,blight:c.c4Blight,ended:c.campaignEnded,
  downtime:c.downtime,round:game.round,phase:game.phase,tile:game.tiles['0,0']?.id,locations:game.pool.map(tile=>tile.id).sort()};
}
function expectEldergrove(after,before){
 expect(after.carry).toEqual(before.carry);
 expect(after.carry.standalone).toBe(false);
 expect(after).toMatchObject({quest:'Q037',event:'WE013',day:1,blight:2,ended:false,downtime:false,round:1,
  phase:'Hero Phase',tile:'L125',locations:['L126','L127','L129','L132','L133','L134','L135','L136']});
}

function prepareGoblinKingForContinuation({solo=false,prepareKeystone=false,prepareCrown=false,priorSignet=null}={}){
 const roster=solo?['Aldric']:['Aldric','Lyra'];
 init('Q012',roster);
 g.campaign.instanceId32537='q012-ironhaven-actual-victory';
 if(!ascMasterworksDowntimeCapability1061.activateFresh(g))throw Error('Expected a fresh Masterworks campaign.');
 const throne=g.pool.find(tile=>tile.id==='L021');
 if(!throne)throw Error('The authored Goblin Throne Room is absent.');
 const history=[{event:'WE004',quest:'Q010',day:1,outcome:'Completed'},
  {event:'WE004',quest:'Q011',day:2,outcome:'Completed'}];
 Object.assign(g.campaign,{activeEvent:'WE004',day:3,downtime:false,history,lastQuestOutcome:history[1],
  questStatus:{Q010:'Completed',Q011:'Completed',Q012:'Available'},professionMastery3280:{Blacksmithing:4}});
 Object.assign(throne,{visited:true,revealed:true,revealResolved:true,enemies:[]});
 g.tiles['0,0'].enemies=[];
 g.tiles['1,0']=throne;
 g.pool=g.pool.filter(tile=>tile.id!=='L021');
 g.hero={x:1,y:0};g.activeHero=g.turnHero='Aldric';g.round=3;g.phase='Hero Phase';g.actions=3;
 q3231().flags.q012Setup=false;q012Setup3231(throne);q3231().counters.banners=1;
 const king=throne.enemies.find(enemy=>enemyId322(enemy)==='E032');
 Object.assign(king,{hp:1,armor:0});throne.enemies=[king];
 if(!solo&&!priorSignet){
  g.equipped.Lyra={Weapon:'EQ057',Offhand:null,Shield:null,Armor:g.equipped.Lyra.Armor,Accessory:[]};
  g.equipmentDecks.Epic=g.equipmentDecks.Epic.filter(id=>id!=='EQ057');
  g.explosiveCrossbow1061={EQ057:true};
  g.xp.Lyra=200;
 }
 if(prepareKeystone||prepareCrown){
  g.campaign.professionMastery3280.Enchanting=10;
  for(const id of ['LT098',prepareCrown?'LT070':'LT105']){
   const printedCopy=g.lootDeck.indexOf(id);
   if(printedCopy<0)throw Error('Expected one physical '+id+' in the Q012 Loot Deck.');
   g.lootDeck.splice(printedCopy,1);
   addInventoryItem('Aldric',id,'loot',1);
  }
 }
 g.gold=320;g.xp.Aldric=250;
 if(priorSignet){
  const c=priorSignet.campaign,carry=ascQuestTransitionRules33626.canonicalResources(priorSignet,'Q012');
  if(carry.error)throw Error(carry.error);
  Object.assign(g,carry.values);
  // Resume the late-Q012 battlefield with the authenticated Q005 save's
  // campaign and physical cards. The intervening quest outcomes are fixture records.
  const intervening=[['Q007','WE003',1],['Q008','WE003',2],['Q010','WE004',1],['Q011','WE004',2]]
   .map(([quest,event,day])=>({quest,event,day,outcome:'Completed'}));
  Object.assign(g.campaign,{instanceId32537:c.instanceId32537,masterworksDowntimeAuthority1061:c.instanceId32537,
   questStatus:{...c.questStatus,...Object.fromEntries(intervening.map(({quest})=>[quest,'Completed'])),Q012:'Available'},
   lastQuestOutcome:intervening.at(-1),history:[...c.history,...intervening],
   q005WarChiefSignet1061:c.q005WarChiefSignet1061,questRewardReceipts33622:c.questRewardReceipts33622,
   professionMastery3280:c.professionMastery3280});
 }
 render();
}
function goblinContinuationView(game=g){
 const c=game.campaign;
 const fields=['partyHeroes','inventory','equipped','explosiveCrossbow1061','gold','xp','levels',
  'equipmentDecks','lootDeck','lootDiscard','partyQuestItems'];
 return {quest:c.currentQuest,event:c.activeEvent,day:c.day,ended:c.campaignEnded,round:game.round,
  downtime:c.downtime,phase:game.phase,location:game.tiles['0,0']?.id,instability:c.c3Instability,
  carry:Object.fromEntries(fields.map(key=>[key,game[key]])),
  instance:c.instanceId32537,proof:c.q012Trophies1061,history:c.history,
  standalone:c.c3StandaloneApplied===true,
 };
}

async function hostedGoblinKingContinuation(browser,{prepareKeystone=false,prepareCrown=false,priorSignet=null}={}){
 const connected=await room(browser,2,{hostHero:'Aldric',fromDisk:true,orderedJoin:true,
  restoreRound:3,prepare:prepareGoblinKingForContinuation,prepareArgs:{prepareKeystone,prepareCrown,priorSignet}});
 const [host,peer]=connected.pages;
 const ironhaven=page=>page.locator('#questTransition [data-continue-to-ironhaven1061]');
 try{
  await expect(ironhaven(host)).toHaveCount(0);
  const original=await canonical(host);
  expect(original.lootDeck.filter(id=>id==='LT094')).toEqual(['LT094']);
  expect(original.inventory.Aldric.some(item=>item.id==='LT094')).toBe(false);
  expect(original.lootDeck.filter(id=>id==='LT160')).toEqual(['LT160']);
  expect(original.partyHeroes.flatMap(hero=>original.inventory[hero]).filter(item=>item.id==='LT160')).toEqual([]);
  if(priorSignet)expect(inspectGoblinRelic(original)).toMatchObject({signet:priorSignet.campaign.q005WarChiefSignet1061,
   held:{LT093:1,LT094:0,LT070:1},writ:null,writCount:0});
  await host.evaluate(()=>ascRoomTurn33618.claim());
  await host.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  await host.locator('#questObjectiveStatus').getByRole('button',{name:'Destroy Banner · 1 Action',exact:true}).click();
  await host.waitForFunction(()=>q3231().counters.banners===0);
  await host.locator('#attack').click();
  await host.waitForFunction(()=>!g.tiles['1,0'].enemies.some(enemy=>enemy.hp>0));
  if(await host.evaluate(()=>g.campaign.questStatus.Q012!=='Completed')){
   await host.locator('#pass32521').click();
   await peer.waitForFunction(()=>g.campaign.questStatus.Q012==='Completed'||ascRoomTurn33618.state()?.turnHero==='Lyra'||ascRoomTurn33618.state()?.turnHero===null);
   if(await peer.evaluate(()=>g.campaign.questStatus.Q012!=='Completed')){
    await peer.evaluate(()=>ascRoomTurn33618.claim());
    await peer.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Lyra');
    await peer.locator('#pass32521').click();
   }
  }
  await host.waitForFunction(()=>g.campaign.questStatus.Q012==='Completed'&&g.campaign.q012Trophies1061,null,{timeout:10000}).catch(async error=>{
   const state=await host.evaluate(()=>({status:g.campaign.questStatus.Q012,throne:g.tiles['1,0'].enemies.map(enemy=>[enemy.name,enemy.hp]),
    quest:q3231(),turn:ascRoomTurn33618.state(),job:ascRoomPhaseWorker33625.pending(),
    packets:questPackets.filter(packet=>/REJECT|PHASE|COMMAND_ACK/.test(packet.type)).slice(-12).map(packet=>[packet.type,packet.data?.reason]),
    log:g.adventureLog?.slice(-10)}));
   throw new Error(error.message+' '+JSON.stringify(state));
  });
  const dismiss=host.getByRole('button',{name:/^Proceed to Downtime/});
  const completed=await canonical(host);
  if(completed.campaign.afterQuestExplore32920?.active){
   await expect(dismiss).toBeVisible();
   const afterVictory=await host.evaluate(()=>questPackets.length);
   await dismiss.click();
   await host.waitForFunction(at=>questPackets.slice(at).some(packet=>packet.type==='STATE'&&
    packet.data?.game?.campaign?.downtime===true),afterVictory,{timeout:10000}).catch(async error=>{
    const state=await host.evaluate(at=>({downtime:g.campaign.downtime,exploration:g.campaign.afterQuestExplore32920,
     packets:questPackets.slice(at).filter(packet=>/REJECT|STATE/.test(packet.type)).slice(-12).map(packet=>[packet.type,packet.data?.reason]),
     log:g.adventureLog?.slice(-5)}),afterVictory);
    throw new Error(error.message+' '+JSON.stringify(state));
   });
  }
  const before=await host.evaluate(goblinContinuationView,await canonical(host));
  expect(before.downtime).toBe(true);
  expect(before.proof.items.LT094).toEqual({status:'awarded',hero:'Aldric'});
  expect(before.carry.inventory.Aldric.filter(item=>item.id==='LT094')).toEqual([{key:'loot:LT094',kind:'loot',id:'LT094',qty:1}]);
  expect(before.carry.lootDeck).not.toContain('LT094');
  expect(before.proof.items.LT160).toEqual({status:'awarded',hero:'Aldric'});
  expect(before.carry.inventory.Aldric.filter(item=>item.id==='LT160')).toEqual([{key:'loot:LT160',kind:'loot',id:'LT160',qty:1}]);
  expect(before.carry.lootDeck).not.toContain('LT160');
  if(!priorSignet)expect(before.carry.explosiveCrossbow1061).toEqual({EQ057:true});
  await expect(ironhaven(host)).toBeEnabled().catch(async error=>{
   const state=await host.evaluate(()=>({downtime:g.campaign.downtime,ended:g.campaign.campaignEnded,
    proof:g.campaign.q012Trophies1061,opening:ascQuestTransitionRules33626.chapterContinuation(g),
    exploration:g.campaign.afterQuestExplore32920,dialog:document.querySelector('#questTransition')?.innerText?.slice(0,1200)}));
   throw new Error(error.message+' '+JSON.stringify(state));
  });
  await expect(ironhaven(peer)).toBeDisabled();
  await host.evaluate(()=>{
   const send=mpSend;
   mpSend=function(type,data){
    if(type==='QUEST_TRANSITION_33626')window.ironhavenContinuation=structuredClone(data);
    return send.apply(this,arguments);
   };
  });
  await ironhaven(host).click();
  await host.waitForFunction(()=>questPackets.some(packet=>packet.type==='QUEST_TRANSITION_ACK_33626'&&packet.data?.receipt?.quest==='Q025'),null,{timeout:10000}).catch(async error=>{
   const state=await host.evaluate(()=>({transition:ascQuestTransition33626.result(),
    packets:questPackets.filter(packet=>packet.type.startsWith('QUEST_TRANSITION')).slice(-5).map(packet=>[packet.type,packet.data?.reason]),
    log:g.adventureLog?.slice(-8)}));
   throw new Error(error.message+' '+JSON.stringify(state));
  });
  const after=await host.evaluate(goblinContinuationView,await canonical(host));
  expect(after).toMatchObject({quest:'Q025',event:'WE009',day:1,round:1,phase:'Hero Phase',location:'L088',
   instability:2,ended:false,downtime:false,standalone:false,instance:before.instance,proof:before.proof,history:before.history});
  expect(after.carry).toEqual(before.carry);
  if(priorSignet)expect(inspectGoblinRelic(await canonical(host))).toMatchObject({
   signet:priorSignet.campaign.q005WarChiefSignet1061,writ:{quest:'Q012',source:'Q012-victory',status:'awarded'},
   held:{LT093:1,LT094:1,LT070:1},writCount:1});
  await expect.poll(()=>peer.evaluate(goblinContinuationView)).toEqual(after);
  const replayAt=await host.evaluate(()=>{const at=questPackets.length;mpSend('QUEST_TRANSITION_33626',ironhavenContinuation);return at});
  await host.waitForFunction(at=>questPackets.slice(at).some(packet=>packet.type==='QUEST_TRANSITION_ACK_33626'&&packet.data?.duplicate),replayAt);
  await peer.reload({waitUntil:'domcontentloaded'});
  await peer.waitForFunction(()=>window.ascQuestTransition33626?.ready());
  await peer.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Lyra');mpConnect()},connected.code);
  await peer.waitForFunction(()=>mpJoinReady&&document.body.dataset.ascAdventureActive==='1'&&g.campaign.currentQuest==='Q025');
  await expect.poll(()=>peer.evaluate(goblinContinuationView)).toEqual(after);
  return await canonical(host);
 }finally{await connected.close()}
}

test('Q012 continuation: the host carries the actual Goblin King trophy and an unloaded crossbow into Q025',async({browser})=>{
 await hostedGoblinKingContinuation(browser);
});

function inspectMonumentCraft(game=g){
 const held=id=>game.inventory.Aldric.filter(row=>row.id===id).reduce((sum,row)=>sum+Number(row.qty),0);
 return {gold:game.gold,actions:game.actions,materials:['LT098','LT100'].map(held),
  banners:game.partyQuestItems.filter(value=>value==='LT134').length,
  bannerReceipt:game.campaign.ancientBanner1061,discard:game.lootDiscard,
  trophies:(game.craftedSpecials||[]).filter(row=>row.recipeId==='CR199')};
}

test('CR199 spends the earned Q012 Banner and opens the saved Stonebrook Hero Monument crafting tree',async({page})=>{
 await open(page);
 await page.evaluate(source=>{
  (0,eval)(`(${source})`)({solo:true});
  g.campaign.professionMastery3280.Artificing=10;
  g.lootDiscard=[];
  for(const id of ['LT098','LT100','LT100']){
   const stock=g.lootDeck.indexOf(id);
   if(stock<0)throw Error('Expected a printed '+id+' copy.');
   g.lootDeck.splice(stock,1);addInventoryItem('Aldric',id,'loot',1);
  }
  lobbySetMultiplayerControls('local','Q012-MONUMENT-TROPHY','Aldric');
  lobbyClose();render();
 },prepareGoblinKingForContinuation.toString());
 expect(await page.evaluate(inspectMonumentCraft)).toMatchObject({banners:0,trophies:[]});
 await page.locator('#questObjectiveStatus').getByRole('button',{name:'Destroy Banner · 1 Action',exact:true}).click();
 await expect.poll(()=>page.evaluate(()=>q3231().counters.banners)).toBe(0);
 await page.locator('#attack').click();
 await page.waitForFunction(()=>!g.tiles['1,0'].enemies.some(enemy=>Number(enemy.hp)>0));
 if(await page.evaluate(()=>g.campaign.questStatus.Q012!=='Completed'))await page.getByRole('button',{name:'Pass / Hold Actions',exact:true}).click();
 await expect.poll(()=>page.evaluate(inspectMonumentCraft)).toMatchObject({banners:1,bannerReceipt:{quest:'Q012',source:'Q012-victory'}});
 if(await page.evaluate(()=>!g.campaign.downtime))await page.getByRole('button',{name:/^Proceed to Downtime/}).click();
 const before=await page.evaluate(inspectMonumentCraft);

 await page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}).click();
 await page.locator('#invTabDowntime').click();
 await page.locator('[data-downtime-hero33622="Aldric"]').getByRole('button',{name:'Craft',exact:true}).click();
 await page.locator('#invTabCrafting').click();
 await page.locator('#craftSearch').fill('CR199');
 const name='Stonebrook Hero Monument';
 const recipe=page.locator('#craftingList .craftRecipe').filter({hasText:'CR199 — '+name});
 for(const text of ['Ancient Banner x1 (Party Quest Item)','Gold Ingot x1','Dwarven Steel Bar x2','200 Gold'])
  await expect(recipe).toContainText(text);
 const craft=recipe.getByRole('button',{name:'Craft',exact:true});
 await expect(page.locator('#craftLocation')).toContainText('Stonebrook');
 await craft.click();
 await expect.poll(()=>page.evaluate(inspectMonumentCraft)).toMatchObject({...before,gold:before.gold-200,
  materials:[0,0],banners:0,discard:[...before.discard,'LT098','LT100','LT100'],
  trophies:[{recipeId:'CR199',resultId:'Campaign',name,owner:'Aldric'}]});
 await expect(craft).toBeDisabled();
 const after=await page.evaluate(inspectMonumentCraft);

 const branch=await openSavedCampaignTrophy(page,name,'CR199');
 for(const text of ['200 Gold listed','10 Actions printed Craft Time','Records the Stonebrook Hero Monument in Campaign Trophies.',
  'Ancient Banner can be spent from Party Quest Items.'])await expect(branch).toContainText(text);
 for(const [id,quantity] of [['LT098',1],['LT100',2],['LT134',1]])
  await expect(branch.locator(`[data-crafting-tree-ingredient="${id}"]`)).toHaveAttribute('data-quantity',String(quantity));
 expect(await page.evaluate(inspectMonumentCraft)).toEqual(after);
});

test('Q036 continuation: an earned Mountain Heart save can continue in solo through the World Map without any entry package',async({page})=>{
 await open(page);await seedSoloMountainDecision(page,{kingHp:1,emberCraft:true});
 const awarded=await earnMountainEmber(page);
 expect(awarded.inventory.Rowan).toMatchObject({LT155:1,LT159:1});
 await expect(page.locator('#questTransition [data-continue-to-eldergrove1061]')).toBeEnabled();
 await expect(page.locator('#questTransition').getByRole('button',{name:'Advance to WE013'})).toHaveCount(0);
 const before=await page.evaluate(inspectEldergroveContinuation);
 expect(before).toMatchObject({quest:'Q036',event:'WE012',day:4,ended:true,downtime:true,tile:'L124',carry:{standalone:false}});
 const save=await page.evaluate(()=>buildSaveFile('Finished Ironhaven before continuation'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready());
 await page.evaluate(state=>{lobbyClose();applyLoadedSave(state)},save);
 await expect(page.locator('#questTransition [data-continue-to-eldergrove1061]')).toBeEnabled();
 await page.evaluate(()=>openWorldMap3342('verdant'));
 await page.locator('#wmQuests3342').click();
 await expect(page.locator('#wmQuestGrid3342 [data-q="Q038"]')).toContainText('Unavailable');
 await page.locator('#wmQuestGrid3342 [data-q="Q037"]').click();
 const begin=page.locator('#questNarrativeBegin3341');
 await expect(begin).toBeVisible();
 await begin.click();
 await page.waitForFunction(()=>g.campaign.currentQuest==='Q037');
 const after=await page.evaluate(inspectEldergroveContinuation);
 expectEldergrove(after,before);
 await expect(page.locator('#questTransition [data-continue-to-eldergrove1061]')).toHaveCount(0);
});

test('Q036 continuation: the host starts Q037 once for both room clients and the same earned party rejoins',async({browser})=>{
 const connected=await room(browser,2,{fromDisk:true,orderedJoin:true,prepare:prepareMountainHeartDecision,prepareArgs:{kingHp:1,emberCraft:true}});
 const [host,peer]=connected.pages;
 try{
  await host.evaluate(()=>ascRoomTurn33618.claim());
  await host.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Rowan');
  const awarded=await earnMountainEmber(host);
  expect(awarded.inventory.Rowan).toMatchObject({LT155:1,LT159:1});
  const before=await host.evaluate(inspectEldergroveContinuation,await canonical(host));
  await expect(host.locator('#questTransition [data-continue-to-eldergrove1061]')).toBeEnabled();
  await expect(peer.locator('#questTransition [data-continue-to-eldergrove1061]')).toBeDisabled();
  await host.evaluate(()=>{
   const send=mpSend;
   mpSend=function(type,data){
    if(type==='QUEST_TRANSITION_33626')window.continuationCommand=structuredClone(data);
    return send.apply(this,arguments);
   };
  });
  await host.locator('#questTransition [data-continue-to-eldergrove1061]').click();
  await host.waitForFunction(()=>questPackets.some(packet=>packet.type==='QUEST_TRANSITION_ACK_33626'&&packet.data?.receipt?.quest==='Q037'));
  const after=await host.evaluate(inspectEldergroveContinuation,await canonical(host));
  expectEldergrove(after,before);
  await expect.poll(()=>peer.evaluate(inspectEldergroveContinuation)).toEqual(after);
  const replayAt=await host.evaluate(()=>{const at=questPackets.length;mpSend('QUEST_TRANSITION_33626',continuationCommand);return at});
  await host.waitForFunction(at=>questPackets.slice(at).some(packet=>packet.type==='QUEST_TRANSITION_ACK_33626'&&packet.data?.duplicate),replayAt);
  await peer.reload({waitUntil:'domcontentloaded'});
  await peer.waitForFunction(()=>window.ascQuestTransition33626?.ready());
  await peer.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Lyra');mpConnect()},connected.code);
  await peer.waitForFunction(()=>mpJoinReady&&document.body.dataset.ascAdventureActive==='1'&&g.campaign.currentQuest==='Q037');
  await expect.poll(()=>peer.evaluate(inspectEldergroveContinuation)).toEqual(after);
  await host.evaluate(()=>ascRoomTurn33618.claim());
  await host.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Rowan');
  expectEldergrove(await host.evaluate(inspectEldergroveContinuation,await canonical(host)),before);
 }finally{await connected.close()}
});

function prepareThornsigilCheckpoint(){
 const heroes=[...g.partyHeroes];
 init('Q041',heroes);
 g.campaign.instanceId32537='thornsigil-checkpoint';
 g.partyQuestItems=[];
 const site=LOCS.find(location=>location.id==='L145');
 const rows=Object.values(g.campaign.c34Quest.objectives);
 if(!site||rows.length!==(heroes.length===1?2:3)||rows.some(row=>row.loc!=='L145'||row.hp!==1)){
  throw Error('Expected the authored Spirit Well and party-sized Anchors.');
 }
 for(const row of rows.slice(0,-1))row.hp=0;
 g.tiles['1,0']={...structuredClone(site),enemies:[],revealed:true,visited:true,revealResolved:true};
 g.hero={x:1,y:0};g.activeHero=g.turnHero='Aldric';g.actions=3;
 g.round=3;g.phase='Hero Phase';g.campaign.downtime=false;
}
function thornsigilState(game=g){
 const c=game.campaign,q=c.c34Quest;
 return {quest:c.currentQuest,status:c.questStatus[c.currentQuest],downtime:c.downtime,
  item:game.partyQuestItems.filter(item=>(typeof item==='string'?item:item.id)==='LT175'),
  objectives:Object.values(q?.objectives||{}).map(row=>[row.loc,row.hp]),
  bossPlaced:Object.values(game.tiles).some(tile=>tile.enemies.some(enemy=>ascEnemyWorld1074.enemyId(enemy)==='E077'))};
}
test('Thornsigil: a paid solo Spirit Anchor removes one physical next-Quest Ward before combat',async({page})=>{
 await open(page);
 await page.evaluate(source=>{
  init('Q001',['Aldric']);(0,eval)('('+source+')')();lobbySetMultiplayerControls('local','LOCAL-THORNSIGIL','Aldric');lobbyClose();render();
 },prepareThornsigilCheckpoint.toString());
 expect(await page.evaluate(thornsigilState)).toMatchObject({quest:'Q041',status:'Available',item:[],objectives:[['L145',0],['L145',1]]});
 await page.evaluate(()=>genericQuestAction('primary'));
 await expect.poll(()=>page.evaluate(thornsigilState)).toMatchObject({quest:'Q041',status:'Completed',item:['LT175']});
 const proceed=page.getByRole('button',{name:/^Proceed to Downtime/});
 if(await proceed.isVisible())await proceed.click({timeout:8000});
 await page.evaluate(()=>startCampaignQuest('Q042'));
 await expect.poll(()=>page.evaluate(thornsigilState)).toMatchObject({quest:'Q042',status:'Available',
  item:['LT175'],objectives:[['L146',2]],bossPlaced:false});
});

test('Thornsigil: the authenticated paid Q041 reward opens Q042 with two intact Wards and survives rejoin',async({browser})=>{
 const connected=await room(browser,2,{hostHero:'Aldric',peerHero:'Lyra',prepare:prepareThornsigilCheckpoint,fromDisk:true,restoreRound:3});
 const [host,peer]=connected.pages;
 try{
  await expect.poll(async()=>{
   await host.evaluate(()=>{const turn=ascRoomTurn33618.state();if(turn&&!turn.turnHero&&!turn.passed.Aldric)ascRoomTurn33618.claim()});
   return host.evaluate(()=>ascRoomTurn33618.state()?.turnHero);
  },{timeout:12000}).toBe('Aldric');
  expect(await host.evaluate(thornsigilState)).toMatchObject({quest:'Q041',status:'Available',item:[],objectives:[['L145',0],['L145',0],['L145',1]]});
  await host.evaluate(()=>genericQuestAction('primary'));
  await expect.poll(async()=>{const saved=await canonical(peer);return [saved.campaign.questStatus.Q041,saved.partyQuestItems]})
   .toEqual(['Completed',['LT175']]);
  await host.getByRole('button',{name:/^Proceed to Downtime/}).click({timeout:8000});
  await expect.poll(async()=>(await canonical(peer)).campaign.downtime).toBe(true);
  await host.evaluate(()=>startCampaignQuest('Q042'));
  const expected={quest:'Q042',status:'Available',item:['LT175'],objectives:[['L146',2],['L146',2]],bossPlaced:false};
  for(const page of connected.pages)await expect.poll(()=>page.evaluate(thornsigilState)).toMatchObject(expected);
  expect((await canonical(peer)).partyQuestItems).toEqual(['LT175']);
  await host.evaluate(()=>mpSocket.close());
  await host.waitForFunction(()=>!mpConnected());
  await host.reload({waitUntil:'domcontentloaded'});
  await host.waitForFunction(()=>window.ascQuestTransition33626?.ready());
  await host.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Aldric');mpFreshNewGame32529=false;mpConnect()},connected.code);
  await host.waitForFunction(()=>mpJoinReady&&mpConnected());
  await expect.poll(()=>host.evaluate(thornsigilState)).toMatchObject(expected);
 }finally{await connected.close()}
});

function prepareHeartseedWardCheckpoint(){
 const heroes=[...g.partyHeroes];
 init('Q044',heroes);
 g.campaign.instanceId32537='heartseed-ward-checkpoint';g.campaign.c4Blight=7;
 g.partyQuestItems=[];
 const sanctuary=LOCS.find(location=>location.id==='L154');
 const binding=Object.values(g.campaign.c34Quest.objectives);
 if(!sanctuary||binding.length!==(heroes.length===1?2:3)||binding.some(row=>row.hp!==2)){
  throw Error('Expected the authored Binding Totems at Rootbound Sanctuary.');
 }
 for(const row of binding.slice(0,-1))row.hp=0;
 binding.at(-1).hp=1;
 g.tiles['1,0']={...structuredClone(sanctuary),enemies:[],revealed:true,visited:true,revealResolved:true};
 g.hero={x:1,y:0};g.activeHero=g.turnHero='Aldric';g.actions=3;
 g.round=3;g.phase='Hero Phase';g.campaign.downtime=false;
 const tonic=g.lootDeck.indexOf('LT009');
 if(tonic<0)throw Error('The physical Focus Tonic stock is empty.');
 g.lootDeck.splice(tonic,1);addInventoryItem('Aldric','LT009','loot',1);
}
function heartseedWardView(game=g){
 const c=game.campaign,q=c.c34Quest,tonic=game.inventory.Aldric.find(row=>row.id==='LT009');
 return {quest:c.currentQuest,status:c.questStatus[c.currentQuest],downtime:c.downtime,actions:game.actions,
  ward:game.partyQuestItems.filter(item=>(typeof item==='string'?item:item.id)==='LT176'),
  roots:Object.values(q?.objectives||{}).map(row=>[row.loc,row.hp,row.heartseedDamage1061||0]),
  inspired:game.conditions.some(condition=>(typeof condition==='string'?condition:condition.name)==='Inspired'),
  tonic:tonic?.qty||0,pressure:game.hollowPressure1061};
}
async function advanceHeartseedWard(page){
 const proceed=page.getByRole('button',{name:/^Proceed to Downtime/});
 if(await proceed.isVisible())await proceed.click({timeout:8000});
 await page.waitForFunction(()=>g.campaign.downtime);
 await page.evaluate(()=>startCampaignQuest('Q045'));
}
async function drinkHeartseedTonic(page){
 return page.evaluate(async()=>{
  const row=g.inventory.Aldric.find(row=>row.id==='LT009');
  if(!row)throw Error('No physical Focus Tonic is available.');
  return useConsumable('Aldric',row.key);
 });
}
test('Heartseed Ward: solo paid Binding Totem starts Q045 with the damaged Root and prevents a real low Focus Tonic pressure roll',async({page})=>{
 await open(page);
 await page.evaluate(source=>{
  init('Q001',['Aldric']);(0,eval)('('+source+')')();lobbySetMultiplayerControls('local','LOCAL-HEARTSEED','Aldric');lobbyClose();render();
 },prepareHeartseedWardCheckpoint.toString());
 expect(await page.evaluate(heartseedWardView)).toMatchObject({quest:'Q044',status:'Available',ward:[],roots:[['L154',0,0],['L154',1,0]]});
 await page.evaluate(()=>genericQuestAction('primary'));
 await expect.poll(()=>page.evaluate(heartseedWardView)).toMatchObject({quest:'Q044',status:'Completed',ward:['LT176']});
 await advanceHeartseedWard(page);
 await expect.poll(()=>page.evaluate(heartseedWardView)).toMatchObject({quest:'Q045',status:'Available',ward:['LT176'],
  roots:[['L155',1,1],['L155',1,0],['L155',1,0]],tonic:1,inspired:false});
 const before=await page.evaluate(heartseedWardView);
 const result=await page.evaluate(async()=>{
  const roll=Math.random;
  try{
   Math.random=()=>0;
   const row=g.inventory.Aldric.find(row=>row.id==='LT009');
   return await useConsumable('Aldric',row.key);
  }finally{Math.random=roll}
 });
 expect(result?.error).toBeUndefined();
 await expect.poll(()=>page.evaluate(heartseedWardView)).toMatchObject({quest:'Q045',actions:before.actions-1,ward:['LT176'],
  inspired:true,tonic:0,pressure:{hero:'Aldric',status:'Inspired',roll:1,ward:true,lost:false}});
 const root=await page.evaluate(()=>{
  const cathedral=LOCS.find(location=>location.id==='L155');
  g.tiles['1,0']={...structuredClone(cathedral),revealed:true,visited:true,revealResolved:true,enemies:[]};
  g.hero={x:1,y:0};genericQuestAction('primary');
  return g.campaign.c34Quest.objectives['L155#0'].hp;
 });
 expect(root).toBe(0);
 expect((await page.evaluate(heartseedWardView)).actions).toBe(before.actions-2);
});

test('Heartseed Ward: the authenticated final Binding Totem pays one Ward, damages one Q045 Root, and survives rejoin',async({browser})=>{
 const connected=await room(browser,2,{hostHero:'Aldric',peerHero:'Lyra',prepare:prepareHeartseedWardCheckpoint,fromDisk:true,restoreRound:3});
 const [host,peer]=connected.pages;
 const claim=async()=>{
  await expect.poll(async()=>{
   await host.evaluate(()=>{const turn=ascRoomTurn33618.state();if(turn&&!turn.turnHero&&!turn.passed.Aldric)ascRoomTurn33618.claim()});
   return host.evaluate(()=>ascRoomTurn33618.state()?.turnHero);
  },{timeout:12000}).toBe('Aldric');
 };
 try{
  await claim();
  expect(await host.evaluate(heartseedWardView)).toMatchObject({quest:'Q044',status:'Available',ward:[],
   roots:[['L154',0,0],['L154',0,0],['L154',1,0]]});
  await host.evaluate(()=>genericQuestAction('primary'));
  await expect.poll(async()=>{const saved=await canonical(peer);return [saved.campaign.questStatus.Q044,saved.partyQuestItems]})
   .toEqual(['Completed',['LT176']]);
  await advanceHeartseedWard(host);
  const expected={quest:'Q045',status:'Available',ward:['LT176'],roots:[['L155',1,1],['L155',1,0],['L155',1,0],['L155',1,0]]};
  for(const page of connected.pages)await expect.poll(()=>page.evaluate(heartseedWardView)).toMatchObject(expected);
  await claim();
  const before=await host.evaluate(heartseedWardView);
  const result=await drinkHeartseedTonic(host);
  expect(result?.error).toBeUndefined();
  await expect.poll(()=>peer.evaluate(heartseedWardView)).toMatchObject({...expected,actions:before.actions-1,
   inspired:true,tonic:0,pressure:{hero:'Aldric',status:'Inspired',lost:false}});
  const after=await canonical(peer),receipt=after.hollowPressure1061;
  expect(receipt.ward).toBe(receipt.roll<=2);
  await host.evaluate(()=>mpSocket.close());
  await host.waitForFunction(()=>!mpConnected());
  await host.reload({waitUntil:'domcontentloaded'});
  await host.waitForFunction(()=>window.ascQuestTransition33626?.ready());
  await host.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Aldric');mpFreshNewGame32529=false;mpConnect()},connected.code);
  await host.waitForFunction(()=>mpJoinReady&&mpConnected());
  await expect.poll(()=>host.evaluate(heartseedWardView)).toMatchObject({...expected,inspired:true,tonic:0,pressure:receipt});
 }finally{await connected.close()}
});

function prepareHollowBloomAid({mode,earned}){
 prepareHollowBloom();
 if(earned){
  g.campaign.instanceId32537=earned.instance;
  g.campaign.masterworksDowntimeAuthority1061=earned.instance;
  g.campaign.history.unshift(earned.outcome);
 }
 g.partyQuestItems=mode==='physical'?earned.items.slice():[];
 g.campaign.c4FreeSpiritsAllied=mode==='alliance'&&(earned?earned.allied:true);
}
test('Heartseed Ward: earned Ward and Free Spirits Allied independently damage the first Q048 Bloom Root',async({page})=>{
 await open(page);
 await page.evaluate(source=>{
  init('Q001',['Aldric']);(0,eval)('('+source+')')();lobbySetMultiplayerControls('local','BLOOM-WARD','Aldric');lobbyClose();render();
 },prepareHeartseedWardCheckpoint.toString());
 await page.evaluate(()=>genericQuestAction('primary'));
 await expect.poll(()=>page.evaluate(heartseedWardView)).toMatchObject({quest:'Q044',status:'Completed',ward:['LT176']});
 const earned=await page.evaluate(()=>({
  instance:g.campaign.instanceId32537,outcome:g.campaign.lastQuestOutcome,
  items:g.partyQuestItems.slice(),allied:g.campaign.c4FreeSpiritsAllied===true
 }));
 expect(earned).toMatchObject({outcome:{quest:'Q044',outcome:'Completed'},items:['LT176'],allied:true});
 for(const [mode,firstHP] of [['physical',1],['alliance',1],['neither',2]]){
  // Reuse the earned proof at a later, prepared legal Q047 completion rather
  // than replaying the intervening Quests to test each independent setup aid.
  await page.evaluate(({prepare,aid,mode,earned})=>{
   init('Q001',['Aldric']);lobbyClose();
   const prepareHollowBloom=(0,eval)('('+prepare+')');
   eval('('+aid+')')({mode,earned});
   render();
  },{prepare:prepareHollowBloom.toString(),aid:prepareHollowBloomAid.toString(),mode,earned});
  await beginHollowBloom(page);
  const expected={quest:'Q048',round:1,roots:[hollowRoot(0,firstHP),hollowRoot(1,2)],
   items:mode==='physical'?earned.items:[]};
  await expect.poll(()=>page.evaluate(inspectHollowBloom)).toMatchObject(expected);
  if(mode==='physical'){
   const saved=await page.evaluate(()=>buildSaveFile('Earned Heartseed Ward — Q048'));
   await page.reload({waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.ascQuestTransition33626?.ready());
   await page.evaluate(payload=>{lobbyClose();applyLoadedSave(payload)},saved);
   await expect.poll(()=>page.evaluate(inspectHollowBloom)).toMatchObject(expected);
  }
 }
});

function prepareHollowAllianceRoom(args){
 const prepareHollowBloom=(0,eval)('('+args.prepare+')');
 eval('('+args.aid+')')({mode:'alliance'});
}
test('Heartseed Ward: the distinct Free Spirits Allied record reaches Q048 with no physical Ward in the room',async({browser})=>{
 const connected=await room(browser,2,{fromDisk:true,orderedJoin:true,prepare:prepareHollowAllianceRoom,
  prepareArgs:{prepare:prepareHollowBloom.toString(),aid:prepareHollowBloomAid.toString()}});
 const [host,peer]=connected.pages;
 try{
  const opening=await canonical(host);
  expect(opening.partyQuestItems).toEqual([]);
  expect(opening.campaign.c4FreeSpiritsAllied).toBe(true);
  await beginHollowBloom(host);
  const expected={quest:'Q048',round:1,roots:[hollowRoot(0,1),hollowRoot(1,2),hollowRoot(2,2)],items:[]};
  for(const page of connected.pages)await expect.poll(()=>page.evaluate(inspectHollowBloom)).toMatchObject(expected);
  await peer.reload({waitUntil:'domcontentloaded'});
  await peer.waitForFunction(()=>window.ascQuestTransition33626?.ready());
  await peer.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Lyra');mpConnect()},connected.code);
  await peer.waitForFunction(()=>mpJoinReady&&mpConnected()&&g.campaign.currentQuest==='Q048');
  await expect.poll(()=>peer.evaluate(inspectHollowBloom)).toMatchObject(expected);
 }finally{await connected.close()}
});

function prepareHeartseedCoreVictory(){
 init('Q045',['Aldric']);
 const campaign=g.campaign,cathedral=LOCS.find(location=>location.id==='L155');
 const prior={event:'WE015',quest:'Q043',day:1,outcome:'Completed'};
 Object.assign(campaign,{instanceId32537:'heartseed-core-victory',masterworksDowntime1061:true,
  masterworksDowntimeAuthority1061:'heartseed-core-victory',activeEvent:'WE015',day:2,downtime:false,
  questStatus:{Q043:'Completed',Q044:'Available',Q045:'Available'},history:[prior],lastQuestOutcome:prior,c4Blight:3});
 g.partyQuestItems=[];g.tiles['1,0']={...structuredClone(cathedral),enemies:[],revealed:true,visited:true,revealResolved:true};
 genericQuestReveal(g.tiles['1,0'],1,0);
 const hp=Object.values(campaign.c34Quest.objectives),boss=g.tiles['1,0'].enemies.find(e=>ascEnemyWorld1074.enemyId(e)==='E084');
 if(!boss||hp.length!==3)throw Error('Expected the authored solo Green Cathedral boss and three Feeding Roots.');
 for(const row of hp.slice(0,-1))row.hp=0;
 g.tiles['1,0'].enemies=[boss];boss.hp=1;
 g.hero={x:1,y:0};g.activeHero=g.turnHero='Aldric';g.actions=3;g.round=3;g.phase='Hero Phase';
 g.equipped.Aldric.Weapon='EQ008';
}

function prepareHeartseedCoreRoute({checkpoint=true,core=true}={}){
 if(checkpoint){
  const heroes=[...g.partyHeroes];init('Q047',heroes);
  g.campaign.instanceId32537='heartseed-core-saved-room';g.campaign.activeEvent='WE016';
  g.campaign.questStatus.Q047='Available';g.partyQuestItems=core?['LT177']:[];
 }
 const quest=g.campaign.c34Quest;
 for(const [location,tileKey] of [['L157','0,-1'],['L158','0,-2']]){
  const tile=g.pool.find(row=>row.id===location);
  if(!tile)throw Error('Missing the authored Briar Path tile '+location);
  g.tiles[tileKey]={...structuredClone(tile),enemies:[],revealed:true,visited:true,revealResolved:true};
  quest.flags.revealed[location]=true;
 }
 g.pool=g.pool.filter(tile=>!['L157','L158'].includes(tile.id));
 g.hero={x:0,y:-1};
 if(g.partyHeroes.includes('Lyra'))Object.assign(g.lyra,{x:0,y:-1});
 ascPartyResourceExtras1058.ext(g).entered={'0,-1':true,'0,-2':true};
 quest.counters.pursuit=1;g.round=g.partyHeroes.length===1?3:2;g.phase='Hero Phase';g.actions=3;
}

function heartseedCoreView(game=g){
 const q=game.campaign.c34Quest;
 return {quest:game.campaign.currentQuest,status:game.campaign.questStatus[game.campaign.currentQuest],
  round:game.round,phase:game.phase,pursuit:q.counters?.pursuit,items:game.partyQuestItems,
  where:[game.hero.x,game.hero.y],actions:game.actions,receipt:game.enemyRules1074?.markerReceipts?.heartseedCoreRoute??null,
  choked:Object.values(game.tiles).filter(tile=>tile.c34Choked&&tile.enemyChoked1074).map(tile=>tile.id),
  roots:Object.values(q.objectives).map(root=>root.hp),
  e084:Object.values(game.tiles).flatMap(tile=>tile.enemies||[]).find(enemy=>ascEnemyWorld1074.enemyId(enemy)==='E084')?.hp??0};
}

const coreRouteReceipt=(round)=>({item:'LT177',round,hero:'Aldric',from:'0,-1',to:'0,0',markerId:'Q047-Pursuit-Choked-2',direction:'enter'});

test('Heartseed Core: the actual Treant victory awards the Core, then its first Choked route waiver persists in a solo save',async({page})=>{
 await open(page);
 await page.evaluate(source=>{(0,eval)('('+source+')')();lobbyClose();render()},prepareHeartseedCoreVictory.toString());
 const root=page.locator('#questObjectiveStatus').getByRole('button',{name:/Quest Interaction/});
 await expect.poll(()=>page.evaluate(heartseedCoreView)).toMatchObject({quest:'Q045',roots:[0,0,1],e084:1,items:[],actions:3});
 await root.click();
 await expect.poll(()=>page.evaluate(heartseedCoreView)).toMatchObject({quest:'Q045',roots:[0,0,0],e084:1,items:[],actions:2});
 await page.locator('#attack').click();
 await expect.poll(async()=>{await declineEnemyReaction(page);return page.evaluate(heartseedCoreView)}).toMatchObject({quest:'Q045',status:'Completed',e084:0,items:['LT177']});
 const proceed=page.getByRole('button',{name:/^Proceed to Downtime/});
 if(await proceed.isVisible())await proceed.click();
 await page.locator('#questTransition').getByRole('button',{name:'Advance to WE016',exact:true}).click();
 await beginBeaconOrChains(page,'Q047');
 await page.evaluate(prepareHeartseedCoreRoute,{checkpoint:false});
 await page.evaluate(()=>render());
 await page.locator('#pass32521').click();
 const measure=()=>page.evaluate(heartseedCoreView);
 await expect.poll(measure).toMatchObject({quest:'Q047',round:4,pursuit:2,choked:['L156'],receipt:null});
 const before=await measure();expect(before.actions).toBeGreaterThanOrEqual(3);
 await page.evaluate(()=>move(0,0));
 const used=coreRouteReceipt(4);
 await expect.poll(measure).toMatchObject({where:[0,0],actions:before.actions-1,receipt:used,items:['LT177'],choked:['L156']});
 const save=await page.evaluate(()=>buildSaveFile('The Briar Path — Heartseed Core used'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready());
 await page.evaluate(payload=>{lobbyClose();applyLoadedSave(payload)},save);
 await expect.poll(measure).toMatchObject({where:[0,0],actions:before.actions-1,receipt:used});
 await page.evaluate(()=>move(0,-1));
 await expect.poll(measure).toMatchObject({where:[0,-1],actions:before.actions-3,receipt:used,items:['LT177']});
});

test('Heartseed Core: a real room pays the next Choked route tax and its one waiver survives command replay and peer rejoin',async({browser})=>{
 const connected=await room(browser,2,{hostHero:'Aldric',fromDisk:true,orderedJoin:true,prepare:prepareHeartseedCoreRoute,restoreRound:2});
 const [host,peer]=connected.pages;
 const read=async()=>host.evaluate(heartseedCoreView,await canonical(host));
 try{
  await claimDeepheartTurn(host,'Aldric');
  await finishDeepheartRound(connected);
  await expect.poll(read).toMatchObject({round:3,pursuit:2,where:[0,-1],choked:['L156'],receipt:null});
  const before=await read();
  await host.evaluate(()=>{
   const send=mpSocket.send;
   mpSocket.send=function(packet){
    const {type,data}=JSON.parse(packet);
    if(type==='HERO_COMMAND'&&data.enemyMoves1074?.some(move=>move.q047Choked))window.heartseedCoreMove=structuredClone(data);
    return send.apply(this,arguments);
   };
   move(0,0);
  });
  const used=coreRouteReceipt(3);
  await expect.poll(read).toMatchObject({where:[0,0],actions:before.actions-1,receipt:used,items:['LT177']});
  await expect.poll(()=>peer.evaluate(heartseedCoreView)).toMatchObject({where:[0,0],receipt:used});
  const replay=await host.evaluate(()=>{const at=questPackets.length,id=heartseedCoreMove.id;mpSend('HERO_COMMAND',heartseedCoreMove);return {at,id}});
  await host.waitForFunction(({at,id})=>questPackets.slice(at).some(msg=>msg.type==='HERO_COMMAND_ACK'&&msg.data.id===id&&msg.data.duplicate),replay);
  await host.evaluate(()=>move(0,-1));
  await expect.poll(read).toMatchObject({where:[0,-1],actions:before.actions-3,receipt:used,items:['LT177'],choked:['L156']});
  await peer.reload({waitUntil:'domcontentloaded'});
  await peer.waitForFunction(()=>window.ascQuestTransition33626?.ready());
  await peer.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Lyra');mpFreshNewGame32529=false;mpConnect()},connected.code);
  await peer.waitForFunction(()=>mpJoinReady&&mpConnected()&&g.campaign.currentQuest==='Q047');
  await expect.poll(()=>peer.evaluate(heartseedCoreView)).toMatchObject({where:[0,-1],actions:before.actions-3,receipt:used,choked:['L156']});
 }finally{await connected.close()}
});

function prepareCrownshardQuest({lateRoom=false}={}){
 const party=[...g.partyHeroes];init('Q063',party);
 const road={event:'WE021',quest:'Q061',day:1,outcome:'Completed'};
 Object.assign(g.campaign,{instanceId32537:'crownshard-victory',masterworksDowntime1061:true,
  masterworksDowntimeAuthority1061:'crownshard-victory',activeEvent:'WE021',day:2,downtime:false,
  questStatus:{Q061:'Completed',Q062:'Available',Q063:'Available'},lastQuestOutcome:road,history:[road],c6Sunfall:4});
 g.partyQuestItems=[];g.xp.Aldric=7700;g.levels.Aldric=12;
 g.equipped.Aldric.Weapon='EQ008';addInventoryItem('Aldric','EQ008','equipment',1);
 g.equipped.Aldric.Armor='EQ093';addInventoryItem('Aldric','EQ093','equipment',1);
 g.hp=heroMaxHp('Aldric');
 const tomb=g.pool.find(tile=>tile.id==='L215');
 g.pool=[tomb,...g.pool.filter(tile=>tile!==tomb)];
 if(lateRoom){
  g.tiles['0,-1']={...structuredClone(tomb),enemies:[],revealed:true,visited:true,revealResolved:true};
  g.pool.shift();genericQuestReveal(g.tiles['0,-1'],0,-1);
  const seer=g.tiles['0,-1'].enemies.find(enemy=>ascEnemyWorld1074.enemyId(enemy)==='E115');
  g.tiles['0,-1'].enemies=[seer];seer.hp=15;
  const seals=Object.values(g.campaign.c56Quest.objectives);
  for(const seal of seals.slice(0,-1))seal.hp=0;
  seals.at(-1).hp=1;
  g.hero={x:0,y:-1};g.activeHero=g.turnHero='Aldric';g.round=4;g.phase='Hero Phase';g.actions=3;
 }
}

function inspectCrownshard(game=g){
 const campaign=game.campaign,quest=campaign.c56Quest;
 return {quest:campaign.currentQuest,status:campaign.questStatus[campaign.currentQuest],items:game.partyQuestItems,
  sunfall:campaign.c6Sunfall,actions:game.actions,first:campaign.c6FirstCrownshard===true,
  second:campaign.c6SecondCrownshard===true,third:campaign.c6ThirdCrownshard===true,cache:quest.flags.crownshardCache===true,
  objectives:Object.values(quest.objectives).map(row=>row.hp),
  seer:Object.values(game.tiles).flatMap(tile=>tile.enemies||[]).find(enemy=>ascEnemyWorld1074.enemyId(enemy)==='E115')?.hp??0,
  receipts:Object.values(campaign.questRewardReceipts33622||{}).filter(row=>['Q063','Q064','Q066'].includes(row.quest))};
}

async function crownshardFight(page,connected){
 await page.evaluate(()=>{Math.random=()=>0.999});
 for(let strike=0;strike<3;strike++){
  const before=await page.evaluate(inspectCrownshard);
  if(!before.seer||before.status==='Completed')break;
  if(connected&&before.actions===0)await finishDeepheartRound(connected);
  await expect.poll(async()=>{
   await declineEnemyReaction(page);
   if(await page.locator('#attack').isEnabled())return 'ready';
   return page.evaluate(()=>JSON.stringify({phase:g.phase,hero:controlledHero(),actions:heroActionCount('Aldric'),
    hp:g.hp,busy:busy(),turn:ascRoomTurn33618.state()?.turnHero,position:g.hero,conditions:g.conditions,
    messages:questPackets.slice(-8).map(msg=>[msg.type,msg.data?.reason])}));
  }).toBe('ready');
  await page.locator('#attack').click();
  await expect.poll(async()=>{
   await declineEnemyReaction(page);
   return (await page.evaluate(inspectCrownshard)).seer;
  },{timeout:10000}).toBeLessThan(before.seer);
 }
}

test('Crownshard of Dawn: the paid Q063 Tomb and Cinder Seer award one shard, and the later Vault records a separate recovery',async({page})=>{
 await open(page);
 await page.evaluate(source=>{init('Q001',['Aldric']);(0,eval)('('+source+')')();lobbyClose();render()},prepareCrownshardQuest.toString());
 await deepCoastExplore(page,['L215'],'N');
 await declineDeepheartVisit(page);
 expect(await page.evaluate(inspectCrownshard)).toMatchObject({quest:'Q063',objectives:[2,2],seer:30,items:[],first:false});
 await page.evaluate(()=>{
  // A legal late fight checkpoint after the other defenders and one Seal were cleared.
  const tomb=g.tiles['0,-1'],seer=tomb.enemies.find(enemy=>ascEnemyWorld1074.enemyId(enemy)==='E115');
  tomb.enemies=[seer];seer.hp=15;
  const seals=Object.values(g.campaign.c56Quest.objectives);seals[0].hp=0;seals[1].hp=1;
  g.hero={x:0,y:-1};g.round=4;g.phase='Hero Phase';g.actions=3;render();
 });
 const objective=page.locator('#questObjectiveStatus').getByRole('button',{name:/Quest Interaction/});
 await objective.click();
 await expect.poll(()=>page.evaluate(inspectCrownshard)).toMatchObject({quest:'Q063',objectives:[0,0],seer:15,items:[],first:false,actions:2});
 await crownshardFight(page);
 await expect.poll(()=>page.evaluate(inspectCrownshard)).toMatchObject({quest:'Q063',status:'Completed',items:['LT186'],first:true,second:false,third:false,sunfall:3});
 const proceed=page.getByRole('button',{name:/^Proceed to Downtime/});
 if(await proceed.isVisible())await proceed.click();
 await page.locator('#questTransition').getByRole('button',{name:'Advance to WE022',exact:true}).click();
 await beginBeaconOrChains(page,'Q064');
 await page.evaluate(()=>{
  g.pool.sort((a,b)=>Number(b.id==='L216')-Number(a.id==='L216'));render();
 });
 await deepCoastExplore(page,['L216'],'N');
 await declineDeepheartVisit(page);
 expect(await page.evaluate(inspectCrownshard)).toMatchObject({quest:'Q064',objectives:[2,2],items:['LT186'],first:true,second:false});
 await page.evaluate(()=>{
  const vault=g.tiles['0,-1'];vault.enemies=[];
  const locks=Object.values(g.campaign.c56Quest.objectives);locks[0].hp=0;locks[1].hp=1;
  g.hero={x:0,y:-1};g.actions=3;render();
 });
 await objective.click();
 await expect.poll(()=>page.evaluate(inspectCrownshard)).toMatchObject({quest:'Q064',status:'Completed',cache:true,
  objectives:[0,0],items:['LT186'],first:true,second:true,third:false});
});

test('Crownshard of Dawn: a hosted Q063 victory earns one stored shard after the paid last Seal and survives rejoin',async({browser})=>{
 const connected=await room(browser,2,{hostHero:'Aldric',fromDisk:true,orderedJoin:true,prepare:prepareCrownshardQuest,
  prepareArgs:{lateRoom:true},restoreRound:4});
 const [host,peer]=connected.pages;
 const read=async()=>host.evaluate(inspectCrownshard,await canonical(host));
 try{
  await claimDeepheartTurn(host,'Aldric');
  await expect.poll(read).toMatchObject({quest:'Q063',objectives:[0,0,1],seer:15,items:[],first:false,actions:3});
  await host.locator('#questObjectiveStatus').getByRole('button',{name:/Quest Interaction/}).click();
  await expect.poll(read).toMatchObject({quest:'Q063',objectives:[0,0,0],seer:15,items:[],first:false,actions:2});
  await crownshardFight(host,connected);
  await expect.poll(read).toMatchObject({quest:'Q063',status:'Completed',items:['LT186'],first:true,second:false,sunfall:3,
   receipts:[{quest:'Q063',questItems:['LT186']}] });
  await rejoinBeaconOrChains(peer,connected.code,'Q063');
  await expect.poll(()=>peer.evaluate(inspectCrownshard)).toMatchObject({quest:'Q063',status:'Completed',items:['LT186'],first:true});
 }finally{await connected.close()}
});

function inspectKeystoneCraft(game=g){
 const campaign=game.campaign,ids=['LT094','LT098','LT105','LT160'];
 const count=(rows,id)=>(rows||[]).reduce((total,row)=>total+(typeof row==='string'?Number(row===id):row?.id===id?Number(row.qty??1):0),0);
 const held=Object.fromEntries(game.partyHeroes.map(hero=>[hero,Object.fromEntries(ids.map(id=>[id,count(game.inventory[hero],id)]))]));
 return {instance:campaign.instanceId32537,quest:campaign.currentQuest,award:campaign.q012Trophies1061,keystoneStock:count(game.lootDeck,'LT160'),
  held,discard:ids.map(id=>[id,count(game.lootDiscard,id)]),results:(game.craftedSpecials||[]).filter(row=>row.recipeId==='CR190'),
  gold:game.gold,actions:game.actions,status:campaign.questStatus.Q036,heart:campaign.c3MountainHeartChoice,questItems:game.partyQuestItems,
  receipt:Object.values(campaign.questRewardReceipts33622||{}).find(row=>row.quest==='Q036')?.source};
}
function prepareKeystoneMountain({prior,source}){
 // The intervening Ironhaven quests are a prepared checkpoint. Use the actual
 // Q025 save's inventory, decks and Campaign proofs, including the awarded copy.
 (0,eval)('('+source+')')({kingHp:1});
 const template=g.campaign,carry=ascQuestTransitionRules33626.canonicalResources(prior,'Q036');
 if(carry.error)throw Error(carry.error);
 Object.assign(g,carry.values);
 g.campaign={...prior.campaign,currentQuest:'Q036',activeEvent:'WE012',day:3,downtime:false,campaignEnded:false,
  questStatus:{...prior.campaign.questStatus,Q025:'Completed',Q035:'Completed',Q036:'Available'},
  history:[...prior.campaign.history,{quest:'Q025',event:'WE009',day:1,outcome:'Completed'},...template.history],
  lastQuestOutcome:template.lastQuestOutcome,c34Quest:template.c34Quest,c3SavedFacilities:{L089:true},c3Instability:4,
  afterQuestExplore32920:{active:false,quest:'Q035'},afterQuestExploreDismissed32920:{...prior.campaign.afterQuestExploreDismissed32920,Q035:true}};
 if(!ascQuestRewardRules33622.goblinTrophyVictory(g)||g.inventory.Aldric.filter(row=>row.id==='LT160').length!==1||
    g.lootDeck.some(id=>id==='LT160'))throw Error('The source Q025 save did not supply the exact earned Keystone.');
 lobbyClose();
 render();
}
async function earnKeystoneForge(page){
 const option=mountainChoice(page,'Harmonize');
 await expect(option).toHaveCount(0);
 await page.locator('#attack').click();
 await expect(option).toBeEnabled({timeout:12000});
 await option.click();
 await expect.poll(()=>page.evaluate(inspectKeystoneCraft)).toMatchObject({status:'Completed',heart:'Harmonize'});
}
async function mountEarnedKeystone(page,before){
 await page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}).click();
 await page.locator('#invTabDowntime').click();
 const activity=page.locator('[data-downtime-hero33622="Aldric"]');
 await activity.getByRole('button',{name:'Craft',exact:true}).click();
 await expect(activity).toContainText('Chosen: Craft');
 await page.locator('#invTabCrafting').click();
 await page.locator('#legendaryForgeVisit1061').click();
 await expect(page.locator('#craftLocation')).toHaveText('Aldric · High Forge · Legendary Forge');
 await page.locator('#craftSearch').fill('CR190');
 const recipe=page.locator('#craftingList .craftRecipe').filter({hasText:'CR190 — Ascendant Keystone Setting'});
 for(const material of ['Ascendant Keystone x1','Gold Ingot x1','Moonstone x1'])await expect(recipe).toContainText(material);
 const button=recipe.getByRole('button',{name:'Craft',exact:true});
 await expect(button).toBeEnabled();
 await button.click();
 await expect.poll(()=>page.evaluate(inspectKeystoneCraft)).toMatchObject({
  instance:before.instance,award:before.award,keystoneStock:0,gold:before.gold,actions:before.actions,
  held:{Aldric:{LT094:1,LT098:0,LT105:0,LT160:0}},
  discard:before.discard.map(([id,count])=>[id,count+Number(id!=='LT094')]),
  results:[{recipeId:'CR190',resultId:'Campaign',name:'Mounted Ascendant Keystone',owner:'Aldric'}],
 });
 const crafted=await page.evaluate(inspectKeystoneCraft);
 expect(crafted.results).toHaveLength(1);
 await expect(button).toBeDisabled();
 return crafted;
}

test('LT160 solo carries the earned Goblin King Keystone through Q025 and mounts it at the Legendary Forge',async({page})=>{
 test.setTimeout(80000);
 await open(page);
 await page.evaluate(({source})=>{
  lobbySetMultiplayerControls('local','ASCENDANT-KEYSTONE','Aldric');
  (0,eval)('('+source+')')({solo:true,prepareKeystone:true});lobbyClose();render();
 },{source:prepareGoblinKingForContinuation.toString()});
 const before=await page.evaluate(inspectKeystoneCraft);
 expect(before).toMatchObject({quest:'Q012',keystoneStock:1,held:{Aldric:{LT094:0,LT098:1,LT105:1,LT160:0}}});
 await page.locator('#questObjectiveStatus').getByRole('button',{name:'Destroy Banner · 1 Action',exact:true}).click();
 await page.waitForFunction(()=>q3231().counters.banners===0);
 await page.locator('#attack').click();
 await page.waitForFunction(()=>!g.tiles['1,0'].enemies.some(enemy=>enemy.hp>0));
 if(await page.evaluate(()=>g.campaign.questStatus.Q012!=='Completed'))await page.locator('#pass32521').click();
 await expect.poll(()=>page.evaluate(inspectKeystoneCraft)).toMatchObject({keystoneStock:0,
  award:{quest:'Q012',source:'Q012-victory',items:{LT160:{status:'awarded',hero:'Aldric'}}},
  held:{Aldric:{LT094:1,LT098:1,LT105:1,LT160:1}}});
 const aftermath=page.getByRole('button',{name:/^Proceed to Downtime/});
 if(await aftermath.isVisible())await aftermath.click();
 await page.locator('#questTransition [data-continue-to-ironhaven1061]').click();
 await page.waitForFunction(()=>g.campaign.currentQuest==='Q025');
 const checkpoint=await page.evaluate(()=>buildSaveFile('Q025 with the actual Q012 Keystone'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready()&&window.ascEnemyRuntime1074?.ready());
 await page.evaluate(save=>{applyLoadedSave(save);lobbyClose()},checkpoint);
 await expect.poll(()=>page.evaluate(inspectKeystoneCraft)).toMatchObject({quest:'Q025',instance:before.instance,keystoneStock:0,held:{Aldric:{LT160:1}}});
 await page.evaluate(prepareKeystoneMountain,{prior:checkpoint.state.game,source:prepareMountainHeartDecision.toString()});
 await earnKeystoneForge(page);
 const available=await page.evaluate(inspectKeystoneCraft);
 expect(available).toMatchObject({quest:'Q036',keystoneStock:0,held:{Aldric:{LT160:1}},receipt:'mountain-heart-choice'});
 const crafted=await mountEarnedKeystone(page,available);
 const saved=await page.evaluate(()=>buildSaveFile('Mounted the earned Ascendant Keystone'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready());
 await page.evaluate(snapshot=>{applyLoadedSave(snapshot);lobbyClose()},saved);
 expect(await page.evaluate(inspectKeystoneCraft)).toEqual(crafted);
});

test('LT160 hosted Goblin King reward survives the Q025 continuation, Mounting and room rejoin',async({browser})=>{
 test.setTimeout(110000);
 const prior=await hostedGoblinKingContinuation(browser,{prepareKeystone:true});
 const connected=await room(browser,2,{hostHero:'Aldric',fromDisk:true,orderedJoin:true,prepare:prepareKeystoneMountain,
  prepareArgs:{prior,source:prepareMountainHeartDecision.toString()}});
 const [host,peer]=connected.pages;
 try{
  const before=inspectKeystoneCraft(await canonical(host));
  expect(before).toMatchObject({instance:prior.campaign.instanceId32537,quest:'Q036',status:'Available',keystoneStock:0,
   award:prior.campaign.q012Trophies1061,held:{Aldric:{LT094:1,LT098:1,LT105:1,LT160:1},Lyra:{LT160:0}}});
  await host.evaluate(()=>{
   const send=mpSend;
   mpSend=function(type,data){
    if(type==='DOWNTIME_COMMAND'&&data.op==='CRAFT_RECIPE'&&data.recipeId==='CR190')window.keystoneCraftCommand=structuredClone(data);
    return send.apply(this,arguments);
   };
  });
  await host.evaluate(()=>ascRoomTurn33618.claim());
  await host.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  await earnKeystoneForge(host);
  const available=inspectKeystoneCraft(await canonical(host));
  expect(available).toMatchObject({quest:'Q036',keystoneStock:0,receipt:'mountain-heart-choice',held:{Aldric:{LT160:1}}});
  const result=await mountEarnedKeystone(host,available);
  await expect.poll(()=>peer.evaluate(inspectKeystoneCraft)).toEqual(result);
  const replayAt=await host.evaluate(()=>{
   const at=questPackets.length;
   mpSend('DOWNTIME_COMMAND',keystoneCraftCommand);
   return at;
  });
  await host.waitForFunction(at=>questPackets.slice(at).some(packet=>packet.type==='DOWNTIME_COMMAND_ACK'&&packet.data?.duplicate),replayAt);
  expect(inspectKeystoneCraft(await canonical(host))).toEqual(result);
  await peer.reload({waitUntil:'domcontentloaded'});
  await peer.waitForFunction(()=>window.ascQuestTransition33626?.ready());
  await peer.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Lyra');mpConnect()},connected.code);
  await peer.waitForFunction(()=>mpJoinReady&&document.body.dataset.ascAdventureActive==='1'&&g.campaign.currentQuest==='Q036');
  expect(await peer.evaluate(inspectKeystoneCraft)).toEqual(result);
  expect(inspectKeystoneCraft(JSON.parse(fs.readFileSync(path.join(server.dir,connected.code+'.json'),'utf8')).state.game)).toEqual(result);
 }finally{await connected.close()}
});

function inspectChieftainCrownCraft(game=g){
 const c=game.campaign,ids=['LT094','LT098','LT070','LT160'];
 const count=(rows,id)=>(rows||[]).reduce((total,row)=>total+
  (typeof row==='string'?Number(row===id):row?.id===id?Number(row.qty??1):0),0);
 return {quest:c.currentQuest,instance:c.instanceId32537,award:c.q012Trophies1061,
  held:Object.fromEntries(ids.map(id=>[id,count(game.inventory.Aldric,id)])),
  crownStock:count(game.lootDeck,'LT094'),lootDeck:game.lootDeck,discard:game.lootDiscard,
  gold:game.gold,actions:game.actions,questItems:game.partyQuestItems,
  trophy:(game.craftedSpecials||[]).filter(row=>row.recipeId==='CR187')};
}

async function earnHostedChieftainCrownForge(page){
 const option=mountainChoice(page,'Harmonize');
 await expect(option).toHaveCount(0);
 const attack=await page.evaluate(()=>({at:questPackets.length,
  target:Object.values(g.tiles).flatMap(tile=>tile.enemies||[]).find(enemy=>ascEnemyWorld1074.enemyId(enemy)==='E068')?.roomEnemyId3301}));
 expect(attack.target).toBeTruthy();
 await page.locator('#attack').click();
 try{
  await page.waitForFunction(({at,target})=>questPackets.slice(at).some(packet=>packet.type==='COMBAT_COMMAND_ACK'&&
   packet.data.applied?.some(hit=>hit.enemyId===target&&hit.hpAfter===0)),attack,{timeout:12000});
  for(let attempt=0;attempt<2;attempt++){
   await expect.poll(async()=>{
    const game=await canonical(page);
    const at=await page.evaluate(()=>{const start=questPackets.length;mpSend('REQUEST_TURN_STATE',{});return start});
    const response=await page.waitForFunction(at=>questPackets.slice(at).find(packet=>packet.type==='TURN_STATE')?.data,at);
    const turn=await response.jsonValue();
    return {ready:await page.evaluate(game=>ascQuestRewardRules33622.mountainHeartReady(game),game),
     defeated:game.campaign?.c34Quest?.flags?.heartforgedDefeated===true,phase:turn.phase,
     pending:Object.values(turn.pendingByHero).some(Boolean)};
   },{timeout:10000}).toEqual({ready:true,defeated:true,phase:'Hero Phase',pending:false});
   await expect(option).toBeEnabled({timeout:10000});
   const at=await page.evaluate(()=>questPackets.length);
   await option.click();
   const reply=await page.waitForFunction(at=>window.crownMountainHeartCommand&&questPackets.slice(at).find(packet=>
    ['Q036_MOUNTAIN_HEART_CHOICE_ACK','Q036_MOUNTAIN_HEART_CHOICE_REJECTED'].includes(packet.type)&&
    packet.data?.id===window.crownMountainHeartCommand.id),at,{timeout:10000});
   const packet=await reply.jsonValue();
   if(packet.type==='Q036_MOUNTAIN_HEART_CHOICE_ACK'){
    await expect.poll(async()=>page.evaluate(inspectKeystoneCraft,await canonical(page))).toMatchObject({
     status:'Completed',heart:'Harmonize',receipt:'mountain-heart-choice'});
    return;
   }
   if(attempt||!/^The room changed\.|^Finish the current action and outstanding prompts/.test(packet.data.reason||''))
    throw new Error(packet.data.reason||'The room rejected Harmonize.');
  }
 }catch(error){
  const evidence=await page.evaluate(at=>({sent:window.crownMountainHeartCommand??null,roomRevision:mpRoomRevision,
   status:g.campaign.questStatus.Q036,turn:ascRoomTurn33618.state(),flags:g.campaign.c34Quest?.flags,
   packets:questPackets.slice(at).filter(packet=>/COMBAT_COMMAND|Q036_MOUNTAIN_HEART_CHOICE|STATE_REJECTED/.test(packet.type))
    .map(packet=>({type:packet.type,revision:packet.revision,id:packet.data?.id,reason:packet.data?.reason,applied:packet.data?.applied})),
   log:g.adventureLog?.slice(-6)}),attack.at);
  throw new Error(`The hosted Mountain Heart decision did not settle. ${JSON.stringify(evidence)}`,{cause:error});
 }
}

test('CR187 restores the actual earned Q012 Crown Fragment at hosted High Forge and saves the Trophy',async({browser},info)=>{
 test.setTimeout(115000);
 const prior=await hostedGoblinKingContinuation(browser,{prepareCrown:true});
 const opening=inspectChieftainCrownCraft(prior);
 expect(opening).toMatchObject({quest:'Q025',award:{quest:'Q012',source:'Q012-victory',items:{LT094:{status:'awarded',hero:'Aldric'}}},
  held:{LT094:1,LT098:1,LT070:1,LT160:1},crownStock:0,trophy:[]});
 const connected=await room(browser,2,{hostHero:'Aldric',fromDisk:true,orderedJoin:true,prepare:prepareKeystoneMountain,
  prepareArgs:{prior,source:prepareMountainHeartDecision.toString()}});
 const [host,peer]=connected.pages,name='Restored Chieftain Crown';
 try{
  const checkpoint=inspectChieftainCrownCraft(await canonical(host));
  expect(checkpoint).toEqual({...opening,quest:'Q036',actions:checkpoint.actions});
  await host.evaluate(()=>{
   const send=mpSend;
   mpSend=function(type,data){
    if(type==='Q036_MOUNTAIN_HEART_CHOICE')window.crownMountainHeartCommand=structuredClone(data);
    if(type==='DOWNTIME_COMMAND'&&data.op==='CRAFT_RECIPE'&&data.recipeId==='CR187')window.crownCraftCommand=structuredClone(data);
    return send.apply(this,arguments);
   };
  });
  await host.evaluate(()=>ascRoomTurn33618.claim());
  await host.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  await earnHostedChieftainCrownForge(host);
  const before=inspectChieftainCrownCraft(await canonical(host));
  expect(before).toMatchObject({instance:opening.instance,award:opening.award,held:opening.held,trophy:[]});
  await host.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}).click();
  await host.locator('#invTabDowntime').click();
  const activity=host.locator('[data-downtime-hero33622="Aldric"]');
  await activity.getByRole('button',{name:'Craft',exact:true}).click();
  await expect(activity).toContainText('Chosen: Craft');
  await host.locator('#invTabCrafting').click();
  await host.locator('#craftSearch').fill('CR187');
  const recipe=host.locator('#craftingList .craftRecipe').filter({hasText:'CR187 — Chieftain Crown Restoration'});
  for(const line of ["Chieftain's Crown Fragment x1",'Gold Ingot x1','Blessed Silver x1','120 Gold'])await expect(recipe).toContainText(line);
  await expect(recipe.locator('.craftMeta')).toContainText('Tier V · Downtime · 120 Gold · Tool: Legendary Forge');
  const craft=recipe.getByRole('button',{name:'Craft',exact:true});
  await expect(craft).toBeDisabled();
  await host.locator('#legendaryForgeVisit1061').click();
  await expect(host.locator('#craftLocation')).toHaveText('Aldric · High Forge · Legendary Forge');
  await expect(craft).toBeEnabled();
  await craft.click();
  const expected={...before,gold:before.gold-120,held:{LT094:0,LT098:0,LT070:0,LT160:1},
   discard:[...before.discard,'LT094','LT098','LT070'],
   trophy:[{recipeId:'CR187',resultId:'Campaign',name,owner:'Aldric'}]};
  await expect.poll(()=>peer.evaluate(inspectChieftainCrownCraft)).toMatchObject(expected);
  await expect(craft).toBeDisabled();
  const command=await host.evaluate(()=>crownCraftCommand);
  expect(command).toMatchObject({op:'CRAFT_RECIPE',recipeId:'CR187',hero:'Aldric',craftSite:'L089'});
  const replayAt=await host.evaluate(()=>{const at=questPackets.length;mpSend('DOWNTIME_COMMAND',crownCraftCommand);return at});
  await host.waitForFunction(at=>questPackets.slice(at).some(packet=>packet.type==='DOWNTIME_COMMAND_ACK'&&packet.data?.duplicate),replayAt);
  const result=inspectChieftainCrownCraft(await canonical(host));
  expect(result).toMatchObject(expected);
  await rejoinBeaconOrChains(peer,connected.code,'Q036');
  await expect.poll(()=>peer.evaluate(inspectChieftainCrownCraft)).toEqual(result);
  expect(inspectChieftainCrownCraft(JSON.parse(fs.readFileSync(path.join(server.dir,connected.code+'.json'),'utf8')).state.game)).toEqual(result);
  await peer.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}).click();
  await peer.locator('#invTabInventory').click();
  await peer.locator('#campaignTrophyList1061').getByRole('button',{name,exact:true}).click();
  const dialog=peer.locator('#craftingTreeDialog1061');
  await expect(dialog.getByRole('heading',{name,exact:true})).toBeVisible();
  const branch=dialog.locator('[data-crafting-tree-branch="CR187"][data-crafting-tree-preferred="true"]');
  for(const line of ['Legendary Forge','120 Gold listed','7 Actions printed Craft Time'])await expect(branch).toContainText(line);
  for(const id of ['LT094','LT098','LT070'])
   await expect(branch.locator(`:scope > ul > [data-crafting-tree-ingredient="${id}"]`)).toHaveAttribute('data-quantity','1');
  await info.attach('cr187-earned-fragment-and-saved-restoration',{body:JSON.stringify({opening,checkpoint,before,result,command}),contentType:'application/json'});
 }finally{await connected.close()}
});

function prepareRelicWarCamp(){
 init('Q005',['Aldric','Lyra']);
 const camp=structuredClone(g.pool.find(tile=>tile.id==='L019'));
 if(!camp)throw Error('Expected the authored War Camp.');
 const history=[['Q001','WE001',1],['Q002','WE001',2],['Q004','WE002',1]]
  .map(([quest,event,day])=>({quest,event,day,outcome:'Completed'}));
 const instance='hosted-goblin-relic';
 g.campaign.instanceId32537=instance;
 if(!ascMasterworksDowntimeCapability1061.activateFresh(g))throw Error('Expected Masterworks.');
 Object.assign(g.campaign,{instanceId32537:instance,activeEvent:'WE002',day:2,history,
  questStatus:{Q001:'Completed',Q002:'Completed',Q004:'Completed',Q005:'Available'},
  professionMastery3280:{Enchanting:10},lastQuestOutcome:history.at(-1)});
 g.tiles={'0,0':{...camp,visited:true,revealed:true,revealResolved:true,enemies:[]}};
 g.pool=g.pool.filter(tile=>tile.id!==camp.id);
 g.hero={x:0,y:0};Object.assign(g.lyra,{x:0,y:0});
 const rule=ascQ005Supply1061,options={makeEnemy:encounterEnemy320};
 if(!rule.revealQ005Camp(g,'0,0',options).changed)throw Error('Expected the authored crates.');
 for(let i=0;i<3;i++){
  g.actions=3;
  const out=rule.resolveQ005Crates(g,'Aldric',{tileKey:'0,0'},options);
  if(out.error)throw Error(out.error);
 }
 const chief=g.tiles['0,0'].enemies.find(enemy=>enemy.q005WarChief1061);
 chief.hp=1;chief.armor=0;g.tiles['0,0'].enemies=[chief];
 g.activeHero=g.turnHero='Aldric';g.round=2;g.actions=3;g.phase='Hero Phase';
 g.equipped.Aldric.Weapon='EQ008';
 g.equipmentDecks.Legendary=g.equipmentDecks.Legendary.filter(id=>id!=='EQ008');
 const silver=g.lootDeck.indexOf('LT070');
 if(silver<0||g.lootDeck.filter(id=>id==='LT093').length!==1)throw Error('Expected physical Silver and Signet copies.');
 g.lootDeck.splice(silver,1);addInventoryItem('Aldric','LT070','loot',1);
}

function inspectGoblinRelic(game=g){
 const c=game.campaign,ids=['LT093','LT094','LT070'];
 const count=(rows,id)=>rows.filter(row=>(typeof row==='string'?row:row.id)===id)
  .reduce((sum,row)=>sum+Number(row.qty??1),0);
 return {quest:c.currentQuest,instance:c.instanceId32537,signet:c.q005WarChiefSignet1061??null,
  writ:c.q012HeroWrit1061??null,crown:c.q012Trophies1061?.items.LT094??null,
  held:Object.fromEntries(ids.map(id=>[id,count(game.inventory.Aldric,id)])),
  writCount:count(game.partyQuestItems,'LT135'),questItems:game.partyQuestItems,
  gold:game.gold,actions:game.actions,discard:game.lootDiscard,
  result:(game.craftedSpecials||[]).filter(row=>row.recipeId==='CR200')};
}

async function hostEarnedRelicSignet(browser){
 const connected=await room(browser,2,{hostHero:'Aldric',fromDisk:true,orderedJoin:true,
  restoreRound:2,prepare:prepareRelicWarCamp});
 const [host,peer]=connected.pages;
 try{
  const original=await canonical(host);
  expect(inspectGoblinRelic(original)).toMatchObject({signet:null,held:{LT093:0,LT094:0,LT070:1}});
  await host.evaluate(()=>ascRoomTurn33618.claim());
  await host.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  await host.locator('#attack').click();
  await host.waitForFunction(()=>g.q005WarChiefDefeat1061?.uid);
  expect(inspectGoblinRelic(await canonical(host)).signet).toBeNull();
  await host.getByRole('button',{name:'Destroy Supply Crate · 1 Action',exact:true}).first().click();
  await expect.poll(()=>peer.evaluate(inspectGoblinRelic)).toMatchObject({
   signet:{quest:'Q005',event:'WE002',status:'awarded',hero:'Aldric'},held:{LT093:1,LT094:0,LT070:1}});
  const earned=await canonical(host);
  expect(earned.lootDeck).not.toContain('LT093');
  const afterVictory=host.getByRole('button',{name:/^Proceed to Downtime/});
  if(await afterVictory.isVisible())await afterVictory.click();
  await host.waitForFunction(()=>g.campaign.downtime===true);
  await host.getByRole('button',{name:/^Advance to WE003/}).click();
  await host.waitForFunction(()=>g.campaign.activeEvent==='WE003');
  const arrived=await canonical(host);
  expect(arrived.campaign.activeEvent).toBe('WE003');
  expect(inspectGoblinRelic(arrived)).toMatchObject({signet:earned.campaign.q005WarChiefSignet1061,held:{LT093:1}});
  return arrived;
 }finally{await connected.close()}
}

test('CR200 spends exact earned Q005 and Q012 trophies in hosted High Forge and opens the saved relic',async({browser})=>{
 test.setTimeout(120000);
 const signet=await hostEarnedRelicSignet(browser);
 const prior=await hostedGoblinKingContinuation(browser,{priorSignet:signet});
 const connected=await room(browser,2,{hostHero:'Aldric',fromDisk:true,orderedJoin:true,
  prepare:prepareKeystoneMountain,prepareArgs:{prior,source:prepareMountainHeartDecision.toString()}});
 const [host,peer]=connected.pages;
 const name='Goblin Uprising Commemorative Relic';
 try{
  const start=inspectGoblinRelic(await canonical(host));
  expect(start).toMatchObject({instance:signet.campaign.instanceId32537,quest:'Q036',signet:signet.campaign.q005WarChiefSignet1061,
   writ:{quest:'Q012',source:'Q012-victory',status:'awarded'},crown:{status:'awarded',hero:'Aldric'},
   held:{LT093:1,LT094:1,LT070:1},writCount:1,result:[]});
  await host.evaluate(()=>ascRoomTurn33618.claim());
  await host.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  await earnKeystoneForge(host);
  const before=inspectGoblinRelic(await canonical(host));
  await host.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}).click();
  await host.locator('#invTabDowntime').click();
  await host.locator('[data-downtime-hero33622="Aldric"]').getByRole('button',{name:'Craft',exact:true}).click();
  await host.locator('#invTabCrafting').click();
  await host.locator('#craftSearch').fill('CR200');
  const recipe=host.locator('#craftingList .craftRecipe').filter({hasText:'CR200 — Goblin Uprising Campaign Relic'});
  for(const line of ["Hero's Writ x1 (Party Quest Item)","War Chief's Signet x1","Chieftain's Crown Fragment x1",'Blessed Silver x1','0 Gold'])
   await expect(recipe).toContainText(line);
  const craft=recipe.getByRole('button',{name:'Craft',exact:true});
  await expect(craft).toBeDisabled();
  await host.locator('#legendaryForgeVisit1061').click();
  await craft.click();
  const spent={...before,held:{LT093:0,LT094:0,LT070:0},writCount:0,
   questItems:before.questItems.filter(id=>id!=='LT135'),discard:[...before.discard,'LT093','LT094','LT070'],
   result:[{recipeId:'CR200',resultId:'Campaign',name,owner:'Aldric'}]};
  await expect.poll(()=>peer.evaluate(inspectGoblinRelic)).toMatchObject(spent);
  await expect(craft).toBeDisabled();
  const exact=inspectGoblinRelic(await canonical(host));
  expect(exact).toMatchObject(spent);
  await peer.reload({waitUntil:'domcontentloaded'});
  await peer.waitForFunction(()=>window.ascQuestTransition33626?.ready());
  await peer.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Lyra');mpConnect()},connected.code);
  await peer.waitForFunction(()=>mpJoinReady&&document.body.dataset.ascAdventureActive==='1'&&g.campaign.currentQuest==='Q036');
  expect(await peer.evaluate(inspectGoblinRelic)).toEqual(exact);
  await peer.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}).click();
  await peer.locator('#invTabInventory').click();
  await peer.locator('#campaignTrophyList1061').getByRole('button',{name,exact:true}).click();
  const dialog=peer.locator('#craftingTreeDialog1061');
  await expect(dialog.getByRole('heading',{name,exact:true})).toBeVisible();
  const branch=dialog.locator('[data-crafting-tree-branch="CR200"][data-crafting-tree-preferred="true"]');
  for(const line of ['Legendary Forge','0 Gold listed','10 Actions printed Craft Time',
   'Complete all nine Goblin Uprising main quests through Q012.','Records the Goblin Uprising Commemorative Relic in Campaign Trophies.'])
   await expect(branch).toContainText(line);
  for(const id of ['LT135','LT093','LT094','LT070'])
   await expect(branch.locator(`:scope > ul > [data-crafting-tree-ingredient="${id}"]`)).toHaveAttribute('data-quantity','1');
 }finally{await connected.close()}
});


function prepareWE001GoblinMovement({online=false}={}){
  init('Q003',online?['Aldric','Lyra']:['Aldric']);lobbySetMultiplayerControls('local','WE001-GOBLIN-MOVE','Aldric');lobbyClose();
  Object.assign(g.campaign,{instanceId32537:'native-we001-goblin-raider-move',activeEvent:'WE001',currentQuest:'Q003',downtime:false});
  g.round=3;g.phase='Hero Phase';g.activeHero=g.turnHero='Aldric';g.actions=3;
  g.tiles['0,0'].enemies=[];
  const routeIds=['L001','L036','L003'];
  function place(i,previous,route){
   if(i===routeIds.length){
    const destination=route.at(-1);
    return graphDistance(0,0,destination.x,destination.y)===3&&!route.some(step=>isDifficult(g.tiles[step.at]))?route:null;
   }
   const id=routeIds[i],tile=g.pool.find(row=>row.id===id);
   if(!tile)throw Error('Missing actual Q003 Location '+id);
   for(const position of legal(tile,previous)){
    const at=key(position.x,position.y);
    g.tiles[at]={...tile,edges:position.edges,visited:true,revealed:true,revealResolved:true,enemies:[]};
    const result=place(i+1,position,[...route,{...position,at}]);
    if(result)return result;
    delete g.tiles[at];
   }
   return null;
  }
  const route=place(0,{x:0,y:0},[]);
  if(!route)throw Error('Expected three legal Q003 connections out of Stonebrook.');
  const from=route.at(-1).at,expected=route[0].at,enemy=encounterEnemy320('E001');
  if(enemy.move!==1)throw Error('Expected the printed E001 Movement of 1.');
  g.tiles[from].enemies.push(enemy);
  g.pool=g.pool.filter(tile=>!routeIds.includes(tile.id));
  if(online){
   g.adventureStarted32723=true;
   g.roomAuthority3300={version:'3.36.21',round:3,phase:'Hero Phase',turnHero:'Aldric',started:{Aldric:true,Lyra:false},
    actions:{Aldric:3,Lyra:0},startSeqByHero:{Aldric:1,Lyra:0},passed:{Aldric:false,Lyra:false},activationSeq:1,seq:4};
  }
  render();
  return {from,expected,baseMovement:enemy.move,hp:g.hp,round:g.round,route:route.map(step=>({at:step.at,id:g.tiles[step.at].id,difficult:isDifficult(g.tiles[step.at])}))};
}

test('WE001 solo Goblin Raider moves two Locations in its first actual Enemy activation',async({page},info)=>{
 await open(page);
 const prepared=await page.evaluate(prepareWE001GoblinMovement,{online:false});
 await declineDeepheartVisit(page);
 await expect(page.locator('#pass32521')).toBeEnabled();
 await page.locator('#pass32521').click();
 await page.waitForFunction(round=>g.round>round&&g.phase==='Hero Phase',prepared.round);
 const settled=await page.evaluate(()=>{
  const found=Object.entries(g.tiles).flatMap(([at,tile])=>(tile.enemies||[]).map(enemy=>({at,enemy})))
   .find(({enemy})=>ascEnemyWorld1074.enemyId(enemy)==='E001');
  return {from:found?.at,move:found?.enemy.move,moved:found?.enemy.movedThisActivation322,
   round:g.round,hp:g.hp};
 });
 expect(settled).toMatchObject({from:prepared.expected,move:1,moved:2,round:prepared.round+1,hp:prepared.hp});
 await info.attach('we001-goblin-raider-first-movement',{body:JSON.stringify({prepared,settled}),contentType:'application/json'});
});

function inspectHostedWE001GoblinMovement(game=g){
 const route=Object.entries(game.tiles);
 const mover=route.flatMap(([at,tile])=>(tile.enemies||[]).map(enemy=>({at,enemy})))
  .find(({enemy})=>ascEnemyWorld1074.enemyId(enemy)==='E001');
 return {at:mover?.at,expected:route.find(([,tile])=>tile.id==='L001')?.[0],
  uid:mover?.enemy.roomEnemyId3301,move:mover?.enemy.move,moved:mover?.enemy.movedThisActivation322,
  round:game.round,hp:{Aldric:game.hp,Lyra:game.lyra.hp}};
}
test('WE001 hosted Enemy-phase worker moves the named Goblin Raider two Locations and preserves the route result through rejoin',async({browser},info)=>{
 test.setTimeout(55000);
 const connected=await room(browser,2,{hostHero:'Aldric',peerHero:'Lyra',fromDisk:true,orderedJoin:true,restoreRound:3,
  prepare:prepareWE001GoblinMovement,prepareArgs:{online:true}});
 const [host,peer]=connected.pages;
 try{
  const before=await host.evaluate(inspectHostedWE001GoblinMovement);
  expect(before).toMatchObject({round:3,move:1});
  expect(before.uid).toBeTruthy();
  expect(before.at).not.toBe(before.expected);
  await declineDeepheartVisit(host);
  await host.locator('#pass32521').click();
  await claimDeepheartTurn(peer,'Lyra');
  await peer.locator('#pass32521').click();
  const expected={...before,at:before.expected,moved:2,round:4};
  await expect.poll(()=>peer.evaluate(inspectHostedWE001GoblinMovement),{timeout:20000}).toEqual(expected);
  await expect.poll(()=>host.evaluate(inspectHostedWE001GoblinMovement)).toEqual(expected);
  expect(await host.evaluate(inspectHostedWE001GoblinMovement,await canonical(host))).toEqual(expected);
  await rejoinBeaconOrChains(peer,connected.code,'Q003');
  await expect.poll(()=>peer.evaluate(inspectHostedWE001GoblinMovement)).toEqual(expected);
  await info.attach('we001-goblin-raider-hosted-first-movement',{body:JSON.stringify({before,settled:expected,
   restored:await peer.evaluate(inspectHostedWE001GoblinMovement)}),contentType:'application/json'});
 }finally{await connected.close()}
});

function prepareBlackWaxSeal({online=false}={}){
 const party=online?['Aldric','Lyra']:['Aldric'];
 init('Q013',party);lobbyClose();
 Object.assign(g.campaign,{instanceId32537:'q013-black-wax-seal',activeEvent:'WE005',day:2,downtime:false,
  questStatus:{Q013:'Available',Q014:'Available',Q015:'Available'}});
 const placement=(id,at)=>{
  const definition=g.pool.find(tile=>tile.id===id);
  const valid=definition&&legal(definition,at)[0];
  if(!valid)throw Error('The printed Q013 route does not connect to '+id);
  const tile={...definition,edges:valid.edges,visited:true,revealed:true,revealResolved:true,enemies:[]};
  g.tiles[key(valid.x,valid.y)]=tile;g.pool=g.pool.filter(candidate=>candidate.id!==id);
  return {...valid,tile};
 };
 const road=placement('L054',{x:0,y:0});
 const coach=placement('L055',road);
 genericQuestReveal(coach.tile,coach.x,coach.y);
 if(coach.tile.enemies.length!==(online?3:2))throw Error('Q013 should use the printed Coach House roster.');
 coach.tile.enemies=[]; // Prepared checkpoint after defeating the properly scaled defenders.
 g.hero={x:coach.x,y:coach.y};g.activeHero=g.turnHero='Aldric';g.round=3;g.phase='Hero Phase';g.actions=4;
 g.equipped.Aldric.Weapon='EQ051';g.equipped.Aldric.Offhand=null;addInventoryItem('Aldric','EQ051','equipment',1);
 g.hp=heroMaxHp('Aldric');g.gold=0;g.partyQuestItems=[];
 for(const site of [road,coach])ascPartyResourceSources1058.search(g,site.tile);
 if(online){g.adventureStarted32723=true;
  g.roomAuthority3300={version:'3.36.21',round:3,phase:'Hero Phase',turnHero:'Aldric',started:{Aldric:true,Lyra:false},
   actions:{Aldric:4,Lyra:0},startSeqByHero:{Aldric:1,Lyra:0},passed:{Aldric:false,Lyra:false},activationSeq:1,seq:4};}
 render();
 return {road:key(road.x,road.y),coach:key(coach.x,coach.y)};
}

function inspectBlackWaxSeal(game=g){
 const progress=game.campaign.genericQuest;
 const tagged=Object.entries(game.tiles).flatMap(([location,tile])=>
  (tile.enemies||[]).filter(enemy=>enemy.caravanAmbush1061&&enemy.hp>0).map(enemy=>({location,hp:enemy.hp,id:ascEnemyWorld1074.enemyId(enemy)})));
 return {quest:game.campaign.currentQuest,status:game.campaign.questStatus.Q013,actions:game.actions,
  evidence:ascPartyResources1058.balances(game).evidence,freed:progress?.counters?.survivorsFreed,
  tagged,award:(game.partyQuestItems||[]).filter(item=>item==='LT161'),
  receipts:Object.values(game.campaign.questRewardReceipts33622||{}).filter(receipt=>receipt.quest==='Q013').map(receipt=>receipt.questItems)};
}

async function rescueFromCoachHouse(page){
 const interact=page.locator('#questObjectiveStatus').getByRole('button',{name:/^Quest Interaction/});
 await expect.poll(()=>page.evaluate(inspectBlackWaxSeal)).toMatchObject({freed:0,evidence:2,actions:4,tagged:[],award:[]});
 await interact.click({timeout:5000});
 await expect.poll(()=>page.evaluate(inspectBlackWaxSeal)).toMatchObject({freed:1,actions:3,tagged:[],award:[]});
 await interact.click({timeout:5000});
 await expect.poll(()=>page.evaluate(inspectBlackWaxSeal)).toMatchObject({freed:2,actions:2,tagged:[{id:'E036',hp:10}],award:[]});
 await page.evaluate(()=>{Math.random=()=>0.999});
 await page.locator('#attack').click({timeout:5000});
 await expect.poll(()=>page.evaluate(inspectBlackWaxSeal)).not.toMatchObject({tagged:[{id:'E036',hp:10}]});
 if((await page.evaluate(inspectBlackWaxSeal)).tagged.length)await page.locator('#attack').click({timeout:5000});
}

async function continueCaravanToQ014(page){
 await declineDeepheartVisit(page);
 const proceed=page.getByRole('button',{name:/^Proceed to Downtime/});
 if(await proceed.isVisible())await proceed.click({timeout:5000});
 const begin=page.locator('#questTransition').getByRole('button',{name:/^Begin Q014/});
 await expect(async()=>{
  await declineDeepheartVisit(page);
  await begin.click({timeout:2000});
 }).toPass({timeout:10000});
 const narrative=page.locator('#questNarrativeBegin3341');
 if(await narrative.isVisible())await narrative.click({timeout:5000});
 await expect.poll(()=>page.evaluate(inspectBlackWaxSeal),{timeout:10000}).toMatchObject({quest:'Q014',award:['LT161']});
}

test('Black Wax Seal earns one physical copy after two paid Q013 rescues and an actual Agent attack in solo',async({page})=>{
 await open(page);
 await page.evaluate(prepareBlackWaxSeal);
 await rescueFromCoachHouse(page);
 await expect.poll(()=>page.evaluate(inspectBlackWaxSeal)).toMatchObject({status:'Completed',tagged:[],award:['LT161']});
 const saved=await page.evaluate(()=>buildSaveFile('Q013 with the earned Black Wax Seal'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready()&&window.ascEnemyRuntime1074?.ready());
 await page.evaluate(save=>{applyLoadedSave(save);lobbyClose()},saved);
 await expect.poll(()=>page.evaluate(inspectBlackWaxSeal)).toMatchObject({status:'Completed',award:['LT161']});
 await continueCaravanToQ014(page);
});

test('Black Wax Seal settles the actual paid Q013 ambush and authentic room rejoin',async({browser})=>{
 const connected=await room(browser,2,{hostHero:'Aldric',peerHero:'Lyra',fromDisk:true,orderedJoin:true,restoreRound:3,
  prepare:prepareBlackWaxSeal,prepareArgs:{online:true}});
 const [host,peer]=connected.pages;
 try{
  await rescueFromCoachHouse(host);
  await expect.poll(()=>peer.evaluate(inspectBlackWaxSeal)).toMatchObject({status:'Completed',tagged:[],award:['LT161'],receipts:[['LT161']]});
  await peer.reload({waitUntil:'domcontentloaded'});
  await peer.waitForFunction(()=>window.ascQuestTransition33626?.ready());
  await peer.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Lyra');mpFreshNewGame32529=false;mpConnect()},connected.code);
  await peer.waitForFunction(()=>mpJoinReady&&document.body.dataset.ascAdventureActive==='1'&&g.campaign.currentQuest==='Q013');
  await expect.poll(()=>peer.evaluate(inspectBlackWaxSeal)).toMatchObject({status:'Completed',award:['LT161'],receipts:[['LT161']]});
  await continueCaravanToQ014(host);
  await expect.poll(()=>peer.evaluate(inspectBlackWaxSeal)).toMatchObject({quest:'Q014',award:['LT161']});
 }finally{await connected.close()}
});


function prepareWE005Q016FirstCombat({online=false}={}){
 const party=online?['Aldric','Lyra']:['Aldric'];
 init('Q014',party);
 lobbySetMultiplayerControls('local','WE005-Q016-START','Aldric');lobbyClose();
 const failed={event:'WE005',quest:'Q014',outcome:'Failed',day:5};
 Object.assign(g.campaign,{instanceId32537:'we005-q016-first-scripted-combat',activeEvent:'WE005',currentQuest:'Q014',
  day:5,downtime:true,questStatus:{Q013:'Completed',Q014:'Available',Q015:'Available'},
  history:[{event:'WE005',quest:'Q013',outcome:'Completed',day:1},failed],lastQuestOutcome:failed,
  afterQuestExplore32920:{active:false,quest:'Q014'},effects:[]});
 g.reputation=4;g.partyQuestItems=[];
 const command={id:'native-we005-q016-deadline',baseRevision:1,fromEvent:'WE005',fromQuest:'Q014',
  questEpoch33626:ascWorldEventRules33627.epoch(g)};
 const advanced=ascWorldEventRules33627.advance(g,command,{actor:'Aldric',isHost:true,revision:1});
 if(!advanced.game||advanced.game.reputation!==3||advanced.game.campaign.currentQuest!=='Q016')
  throw Error('Expected the canonical WE005 Day 5 handoff: '+JSON.stringify(advanced.receipt||advanced.error));
 g=advanced.game;startCampaignQuest('Q016');
 const q=g.campaign.genericQuest,site=g.tiles['0,0'];
 if(q?.id!=='Q016'||q.counters.suspicion!==1||site?.id!=='L066'||g.campaign.downtime)
  throw Error('Expected ordinary Q016 Gilded Ward setup with the earned Day 5 Suspicion.');
 const order=online?['Innocent','Innocent','Cult','Cult','Cult','Innocent']:['Cult','Cult','Cult','Innocent','Innocent'];
 if(Object.keys(q.flags.suspects).length!==order.length)throw Error('Expected the printed Q016 Suspect stock.');
 for(const [i,id] of Object.keys(q.flags.suspects).entries())q.flags.suspects[id]={type:order[i],revealed:false};
 Object.assign(site,{enemies:[],visited:true,revealed:true,revealResolved:true});
 g.activeHero=g.turnHero='Aldric';g.actions=3;g.round=3;g.phase='Hero Phase';
 if(online){
  const estate=g.pool.find(tile=>tile.id==='L062'),placement=estate&&legal(estate,heroPos('Aldric'))[0];
  if(!placement)throw Error('Expected a legal Q016 connection to Noble Estate.');
  g.tiles[key(placement.x,placement.y)]={...estate,edges:placement.edges,visited:true,revealed:true,revealResolved:true,enemies:[]};
  g.pool=g.pool.filter(tile=>tile!==estate);
  Object.assign(g.lyra,{x:placement.x,y:placement.y,actions:0});
  g.adventureStarted32723=true;
  g.roomAuthority3300={version:'3.36.21',round:3,phase:'Hero Phase',turnHero:'Aldric',started:{Aldric:true,Lyra:false},
   actions:{Aldric:3,Lyra:0},startSeqByHero:{Aldric:1,Lyra:0},passed:{Aldric:false,Lyra:false},activationSeq:1,seq:4};
 }
 render();lobbyClose();
}

function inspectWE005Q016FirstCombat(game=g){
 const quest=game.campaign.genericQuest;
 return {event:game.campaign.activeEvent,quest:game.campaign.currentQuest,reputation:game.reputation,round:game.round,
  suspicion:quest?.counters?.suspicion,evidence:ascPartyResources1058.balances(game).evidence,
  reinforcement:quest?.flags?.we005FirstScriptedCombat1058===true,
  suspects:Object.entries(quest?.flags?.suspects||{}).filter(([,suspect])=>suspect.revealed).map(([id])=>id),
  acts:{Aldric:game.roomAuthority3300?.actions?.Aldric??game.actions,Lyra:game.roomAuthority3300?.actions?.Lyra??null},
  roster:Object.entries(game.tiles).flatMap(([site,tile])=>(tile.enemies||[]).map(enemy=>({
   site,location:tile.id,id:ascEnemyWorld1074.enemyId(enemy),hp:enemy.hp,uid:enemy.roomEnemyId3301??enemy.enemyUid1074??null
  })))};
}

async function questionWE005Q016Suspect(page){
 await declineDeepheartVisit(page);
 const narrative=page.locator('#questNarrativeBegin3341');
 if(await narrative.isVisible())await narrative.click();
 const question=page.locator('#questObjectiveStatus').getByRole('button',{name:/^Quest Interaction/});
 await expect(question).toBeEnabled();
 await question.click({timeout:5000});
}

test('WE005 solo Q016 paid first Cult reveal adds one Acolyte to the authored combat',async({page},info)=>{
 await open(page);
 await page.evaluate(prepareWE005Q016FirstCombat,{online:false});
 const before=await page.evaluate(inspectWE005Q016FirstCombat);
 expect(before).toMatchObject({event:'WE006',quest:'Q016',reputation:3,suspicion:1,evidence:0,reinforcement:false,suspects:[],acts:{Aldric:3},roster:[]});
 await questionWE005Q016Suspect(page);
 await expect.poll(()=>page.evaluate(inspectWE005Q016FirstCombat)).toMatchObject({round:before.round,suspicion:2,
  evidence:1,reinforcement:true,suspects:['L066'],acts:{Aldric:2},roster:[
   {site:'0,0',location:'L066',id:'E035',hp:8},{site:'0,0',location:'L066',id:'E035',hp:8}]});
 const settled=await page.evaluate(inspectWE005Q016FirstCombat);
 const save=await page.evaluate(()=>buildSaveFile('WE005 first Q016 scripted combat'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready()&&window.ascEnemyRuntime1074?.ready());
 await page.evaluate(state=>{applyLoadedSave(state);lobbyClose()},save);
 await expect.poll(()=>page.evaluate(inspectWE005Q016FirstCombat)).toEqual(settled);
 await info.attach('q016-we005-first-scripted-combat',{body:JSON.stringify({route:'cult',before,settled,restored:await page.evaluate(inspectWE005Q016FirstCombat)}),contentType:'application/json'});
});

test('WE005 hosted Q016 paid second Innocent reveal joins the first scripted Veiled Agent with one Acolyte',async({browser},info)=>{
 const connected=await room(browser,2,{hostHero:'Aldric',peerHero:'Lyra',fromDisk:true,orderedJoin:true,restoreRound:3,
  prepare:prepareWE005Q016FirstCombat,prepareArgs:{online:true}});
 const [host,peer]=connected.pages;
 try{
  const before=await host.evaluate(inspectWE005Q016FirstCombat);
  expect(before).toMatchObject({event:'WE006',quest:'Q016',reputation:3,suspicion:1,evidence:0,reinforcement:false,suspects:[],acts:{Aldric:3,Lyra:0},roster:[]});
  await questionWE005Q016Suspect(host);
  await expect.poll(()=>peer.evaluate(inspectWE005Q016FirstCombat)).toMatchObject({round:before.round,
   suspicion:2,evidence:0,reinforcement:false,suspects:['L066'],acts:{Aldric:2},roster:[]});
  const first=await peer.evaluate(inspectWE005Q016FirstCombat);
  await host.locator('#pass32521').click();
  await claimDeepheartTurn(peer,'Lyra');
  const ready=await peer.evaluate(inspectWE005Q016FirstCombat);
  expect(ready).toMatchObject({round:before.round,suspicion:2,acts:{Lyra:3},roster:[]});
  const wireAt=await peer.evaluate(()=>questPackets.length);
  await questionWE005Q016Suspect(peer);
  await expect.poll(()=>host.evaluate(inspectWE005Q016FirstCombat)).toMatchObject({round:before.round,reputation:3,
   suspicion:3,evidence:0,reinforcement:true,suspects:['L066','L062'],acts:{Lyra:2},roster:[{id:'E036',hp:10},{id:'E035',hp:8}]});
  const settled=await host.evaluate(inspectWE005Q016FirstCombat),[agent,acolyte]=settled.roster;
  expect(agent.site).toBe(acolyte.site);expect(agent.uid).toBeTruthy();expect(acolyte.uid).toBeTruthy();expect(agent.uid).not.toBe(acolyte.uid);
  const wire=await peer.evaluate(at=>questPackets.slice(at).find(packet=>packet.type==='PARTY_LORE_ACK'&&packet.data.spawned===2)?.data,wireAt);
  expect(wire).toMatchObject({actionsSpent:1,spawned:2,suspicion:3,granted:0});
  const serverGame=await canonical(host),disk=JSON.parse(fs.readFileSync(path.join(server.dir,connected.code+'.json'),'utf8')).state.game;
  for(const game of [serverGame,disk]){
   expect(game.partyResourceCommands1058[wire.id]).toMatchObject({actor:'Lyra',use:'QUESTION_SUSPECT',result:{spawned:2,actionsSpent:1}});
   expect(await host.evaluate(inspectWE005Q016FirstCombat,game)).toEqual(settled);
  }
  await rejoinBeaconOrChains(peer,connected.code,'Q016');
  await expect.poll(()=>peer.evaluate(inspectWE005Q016FirstCombat)).toEqual(settled);
  await info.attach('q016-we005-first-scripted-combat',{body:JSON.stringify({route:'suspicion',before,first,ready,settled,wire,
   restored:await peer.evaluate(inspectWE005Q016FirstCombat)}),contentType:'application/json'});
 }finally{await connected.close()}
});

function prepareHeldRestoration({online=false,recipe='CR157'}={}){
 init('Q003',online?['Aldric','Lyra']:['Aldric']);
 lobbySetMultiplayerControls('local','HELD-RESTORATION','Aldric');lobbyClose();
 g.campaign.instanceId32537='held-restoration-'+recipe;
 if(!ascMasterworksDowntimeCapability1061.activateFresh(g))throw Error('Expected printed Downtime Craft.');
 const beacon=recipe==='CR157',site=beacon?'L017':'L032',questItem=beacon?'LT126':'LT120';
 const definition=LOCS.find(tile=>tile.id===site);
 if(!definition)throw Error('No authored restoration location '+site);
 g.tiles['1,0']={...definition,revealed:true,visited:true,revealResolved:true,enemies:[]};
 g.hero={x:1,y:0};g.gold=100;g.actions=3;g.phase='Hero Phase';g.round=3;g.lootDiscard=[];
 const win={event:'WE001',quest:'Q003',day:1,outcome:'Completed'};
 Object.assign(g.campaign,{activeEvent:'WE001',day:2,downtime:true,lastQuestOutcome:win,history:[win],
  afterQuestExplore32920:{active:false},afterQuestExploreDismissed32920:{Q003:true},
  professionMastery3280:{Enchanting:4},factionReputation3342:{}});
 g.campaign.questStatus.Q003='Completed';
 g.adventureStarted32723=true;
 const visits=ascFirstVisit1061.campaignState(g).used;
 visits[site]={hero:'Aldric',quest:'Q003',day:1,declined:true};
 g.partyQuestItems=[questItem];
 const ingredients=beacon?[['LT061',2],['LT097',1]]:[['LT070',1],['LT069',1]];
 for(const [id,qty] of ingredients){
  for(let i=0;i<qty;i++){
   const index=g.lootDeck.indexOf(id);
   if(index<0)throw Error('No physical copy in the prepared stock of '+id);
   g.lootDeck.splice(index,1);
  }
  addInventoryItem('Aldric',id,'loot',qty);
 }
 render();
}

function inspectHeldRestoration({game=g,recipe='CR157'}={}){
 const beacon=recipe==='CR157',item=beacon?'LT126':'LT120';
 return {gold:game.gold,combatActions:game.actions,held:game.partyQuestItems.filter(value=>value===item),
  stock:game.lootDeck.filter(value=>value===item).length,discard:[...game.lootDiscard]};
}

async function openRestorationCraft(page,recipe){
 await declineDeepheartVisit(page);
 await page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}).click();
 await page.locator('#invTabDowntime').click();
 const activity=page.locator('[data-downtime-hero33622="Aldric"]');
 await activity.getByRole('button',{name:'Craft',exact:true}).click();
 await expect(activity).toContainText('Chosen: Craft');
 await page.locator('#invTabCrafting').click();
 await page.locator('#craftSearch').fill(recipe);
 const entry=page.locator('#craftingList .craftRecipe').filter({hasText:new RegExp(recipe+' —')});
 await expect(entry.locator('.craftMeta')).toContainText('Tier III · 4 Actions');
 return entry.getByRole('button',{name:'Craft',exact:true});
}

for(const row of [
 {recipe:'CR157',item:'LT126',gold:60,spent:['LT061','LT061','LT097']},
 {recipe:'CR172',item:'LT120',gold:50,spent:['LT070','LT069']},
]){
 test(`${row.recipe} restores the held party Quest Item once from the printed site in solo`,async({page})=>{
  test.setTimeout(45000);
  await test.step('Open the printed restoration site with one held copy',async()=>{
   await open(page);
   await page.evaluate(prepareHeldRestoration,{recipe:row.recipe});
  });
  const measure=()=>page.evaluate(inspectHeldRestoration,{recipe:row.recipe});
  expect(await measure()).toMatchObject({gold:100,held:[row.item],stock:0,discard:[]});
  await test.step('Pay the restoration through the Craft activity',async()=>{
   const craft=await openRestorationCraft(page,row.recipe);
   await expect(craft).toBeEnabled();
   await craft.click({timeout:5000});
  });
  await expect.poll(measure).toEqual({gold:row.gold,combatActions:3,held:[row.item],stock:0,discard:row.spent});
  const save=await page.evaluate(()=>buildSaveFile('Restored party Quest Item'));
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.ascQuestTransition33626?.ready()&&window.ascDowntime33622);
  await page.evaluate(snapshot=>{applyLoadedSave(snapshot);lobbyClose()},save);
  expect(await measure()).toMatchObject({gold:row.gold,held:[row.item],stock:0,discard:row.spent});
 });
 test(`${row.recipe} restores the existing held item in an authenticated room across rejoin`,async({browser})=>{
  const connected=await room(browser,2,{hostHero:'Aldric',peerHero:'Lyra',fromDisk:true,orderedJoin:true,restoreRound:3,
   prepare:prepareHeldRestoration,prepareArgs:{online:true,recipe:row.recipe}});
  const [host,peer]=connected.pages;
  try{
   const measure=()=>peer.evaluate(inspectHeldRestoration,{recipe:row.recipe});
   const before=await measure();
   expect(before).toMatchObject({gold:100,held:[row.item],stock:0,discard:[]});
   await (await openRestorationCraft(host,row.recipe)).click();
   await expect.poll(measure).toEqual({...before,gold:row.gold,discard:row.spent});
   await peer.reload({waitUntil:'domcontentloaded'});
   await peer.waitForFunction(()=>window.ascQuestTransition33626?.ready());
   await peer.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Lyra');mpFreshNewGame32529=false;mpConnect()},connected.code);
   await peer.waitForFunction(()=>mpJoinReady&&document.body.dataset.ascAdventureActive==='1'&&g.campaign.currentQuest==='Q003');
   await expect.poll(measure).toEqual({...before,gold:row.gold,discard:row.spent});
  }finally{await connected.close()}
 });
}

function prepareFallenSunOpening({combat=false,sunfall=2}={}){
 const party=[...g.partyHeroes];
 init('Q071',party);
 const instance='fallen-sun-native';
 const sites={event:'WE024',quest:'Q070',day:1,outcome:'Completed'};
 const prior={event:'WE024',quest:'Q071',day:2,outcome:'Completed'};
 Object.assign(g.campaign,{instanceId32537:instance,masterworksDowntime1061:true,masterworksDowntimeAuthority1061:instance,
  currentQuest:'Q071',activeEvent:'WE024',day:3,downtime:true,campaignEnded:false,
  questStatus:{Q070:'Completed',Q071:'Completed',Q072:'Available'},history:[sites,prior],lastQuestOutcome:prior,
  afterQuestExplore32920:{active:false,quest:'Q071'},afterQuestExploreDismissed32920:{Q071:true},
  c6Sunfall:sunfall,c6SavedSites:['L202','L203','L204'],c6SwiftZenith:false,
  factionReputation3342:{concord:2,duneWardens:3,firstDawn:2}});
 g.campaign.c56Quest.resolved=true;
 for(const tile of Object.values(g.tiles))tile.enemies=[];
 g.equipmentDecks={...g.equipmentDecks,Legendary:['EQ027'],Mythic:['EQ076']};
 g.equipped.Aldric={Weapon:'EQ008',Armor:'EQ093',Shield:'EQ079',Offhand:null,Accessory:['EQ097']};
 for(const hero of party){
  g.xp[hero]=6500;g.levels[hero]=11;
  g.inventory[hero]=Object.values(g.equipped[hero]||{}).flat().filter(id=>typeof id==='string')
   .map(id=>({key:'equipment:'+id,kind:'equipment',id,qty:1}));
 }
 g.gold=37;g.reputation=4;g.round=10;g.phase='Hero Phase';
 if(!combat)return;
 startCampaignQuest('Q072');
 g.round=4;
 const world=ascEnemyWorld1074,tile=g.tiles['0,0'],quest=g.campaign.c56Quest;
 const aurelian=tile.enemies.find(enemy=>world.enemyId(enemy)==='E124');
 tile.enemies=[aurelian];
 for(const id of ['L235#0','L235#1'])quest.objectives[id].hp=0;
 quest.objectives['L235#2'].hp=1;
 const attack={attackerId:'Aldric',damageType:'Slashing',isAttack:true};
 ascEnemyRuntime1074.damage(aurelian,18,attack);
 const sun=tile.enemies.find(enemy=>world.enemyId(enemy)==='E125');
 ascEnemyRuntime1074.damage(sun,22,attack);
}

function inspectFallenSun(game=g){
 const c=game.campaign,q=c.c56Quest,flags=q.flags,awards=Object.values(c.questRewardReceipts33622||{});
 return {quest:c.currentQuest,event:c.activeEvent,day:c.day,round:game.round,status:c.questStatus.Q072,
  sunfall:c.c6Sunfall,savedSites:c.c6SavedSites,effective:flags.effectiveFinalTrack,
  locations:Object.values(game.tiles).map(tile=>tile.id).sort(),pool:(game.pool||[]).map(tile=>tile.id).sort(),
  wards:Object.fromEntries(Object.entries(q.objectives).map(([id,ward])=>[id,ward.hp])),
  enemies:Object.values(game.tiles).flatMap(tile=>(tile.enemies||[]).filter(enemy=>enemy.hp>0)
   .map(enemy=>({id:enemy.enemyId||enemy.workbookId,hp:enemy.hp}))).sort((a,b)=>a.id.localeCompare(b.id)),
  boss:flags.q072Boss,defeat:flags.q072Defeat,choice:c.c6CrownOutcome||null,fate:c.c6AurelianFate||null,
  saga:c.c6InitialSagaCompleted===true,ended:c.campaignEnded===true,title:c.c6DawnbearersUnlocked===true,
  state:c.c6FinaleState,reputation:game.reputation,gold:game.gold,xp:Object.fromEntries(game.partyHeroes.map(hero=>[hero,game.xp[hero]])),mythic:game.equipmentDecks.Mythic,
  legendary:game.equipmentDecks.Legendary,items:game.partyQuestItems||[],last:c.lastQuestOutcome,
  awards:awards.filter(award=>award.quest==='Q072')};
}

const solarCrownWard=(page,id)=>page.locator(`#questObjectiveStatus button[data-q072-ward="${id}"]`);
const fallenSunChoice=(page,choice)=>page.locator(`#questObjectiveStatus button[data-q072-ending="${choice}"]`);
const FALLEN_SUN_CHOICES=['Restore','Shatter','Bear'];

async function expectFallenSunChoices(page,{shown=false}={}){
 for(const choice of FALLEN_SUN_CHOICES){
  const button=fallenSunChoice(page,choice);
  if(shown)await expect(button).toBeEnabled();
  else await expect(button).toHaveCount(0);
 }
}

function expectFallenSunReward(after,before,choice){
 const xp=Object.fromEntries(Object.entries(before.xp).map(([hero,value])=>[hero,value+550]));
 expect(after).toMatchObject({quest:'Q072',event:'WE024',status:'Completed',choice,fate:'Defeated',saga:true,ended:true,title:true,
  state:{finalSunfall:before.sunfall,savedSites:before.savedSites,aurelianFate:'Defeated',crownOutcome:choice},
  reputation:before.reputation+3,gold:before.gold,xp,mythic:[],legendary:before.legendary,
  items:['LT190'],last:{quest:'Q072',outcome:'Completed',q072FallenSun:{fallenSun:before.defeat}}});
 expect(after.awards).toHaveLength(1);
 expect(after.awards[0]).toMatchObject({fallenSunChoice:choice,questItems:['LT190'],equipment:[{hero:'Aldric',id:'EQ076',rarity:'Mythic'}]});
}

test('Quest transition: Q072 solo earns the Dawnbearer Sigil after real fights and paid Solar Crown Wards',async({page})=>{
 test.setTimeout(100000);
 await open(page);
 const prior=await page.evaluate(source=>{
  init('Q001',['Aldric']);(0,eval)('('+source+')')();lobbyClose();return buildSaveFile('After The Zenith Gate');
 },prepareFallenSunOpening.toString());
 await page.evaluate(payload=>applyLoadedSave(payload),prior);
 await beginBeaconOrChains(page,'Q072');
 await expect.poll(()=>page.evaluate(inspectFallenSun)).toMatchObject({quest:'Q072',event:'WE024',status:'Available',day:3,round:1,
  sunfall:2,effective:1,locations:['L235'],pool:['L233','L234'],wards:{'L235#0':1,'L235#1':2},enemies:[{id:'E124',hp:36}],items:[],awards:[]});
 await expectFallenSunChoices(page);
 const bossHp=id=>page.evaluate(id=>g.tiles['0,0'].enemies.find(enemy=>ascEnemyWorld1074.enemyId(enemy)===id)?.hp||0,id);
 const attack=async id=>{
  await awaitDrownedTideActions(page);
  const before=await bossHp(id);
  await page.locator('#attack').click();
  await expect.poll(async()=>{await declineEnemyReaction(page);return await bossHp(id)<before},{timeout:12000}).toBe(true);
 };
 for(let n=0;n<6&&await bossHp('E124')>0;n++)await attack('E124');
 const replacement=await page.evaluate(inspectFallenSun);
 expect(replacement).toMatchObject({enemies:[{id:'E125',hp:48}],boss:{stage:'E125'}});
 expect(replacement.boss.activeId).toBe('Q072:FallenSun:'+replacement.boss.openingId);
 for(let n=0;n<6&&await bossHp('E125')>24;n++)await attack('E125');
 expect(await bossHp('E125')).toBe(24);
 await expectFallenSunChoices(page);
 for(const [id,health] of [['L235#0',0],['L235#1',1],['L235#1',0]]){
  await awaitDrownedTideActions(page);
  const ward=solarCrownWard(page,id);
  await expect(ward).toHaveText(/1 Action/);
  await ward.click();
  await expect.poll(()=>page.evaluate(id=>g.campaign.c56Quest.objectives[id].hp,id)).toBe(health);
 }
 await expectFallenSunChoices(page);
 for(let n=0;n<6&&await bossHp('E125')>0;n++)await attack('E125');
 await expectFallenSunChoices(page,{shown:true});
 const before=await page.evaluate(inspectFallenSun);
 expect(before).toMatchObject({status:'Available',choice:null,items:[],awards:[],wards:{'L235#0':0,'L235#1':0},enemies:[]});
 await fallenSunChoice(page,'Restore').click();
 await expect.poll(()=>page.evaluate(()=>g.campaign.c6CrownOutcome)).toBe('Restore');
 const completed=await page.evaluate(inspectFallenSun);
 expectFallenSunReward(completed,before,'Restore');
 const saved=await page.evaluate(()=>buildSaveFile('Fallen Crown — Restore'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready());
 await page.evaluate(payload=>{lobbyClose();applyLoadedSave(payload)},saved);
 expect(await page.evaluate(inspectFallenSun)).toEqual(completed);
 await expectFallenSunChoices(page);
});

test('Quest transition: Q072 hosted opening commits its High Sunfall defenders and saved Sites',async({browser})=>{
 test.setTimeout(65000);
 const connected=await room(browser,2,{hostHero:'Aldric',fromDisk:true,orderedJoin:true,
  prepare:prepareFallenSunOpening,prepareArgs:{sunfall:8}});
 const [host,peer]=connected.pages;
 try{
  await beginBeaconOrChains(host,'Q072');
  await host.waitForFunction(()=>ascQuestTransition33626.result(),null,{timeout:10000}).catch(async error=>{
   throw new Error('Q072 transition did not commit: '+JSON.stringify(await host.evaluate(()=>({
    quest:g.campaign.currentQuest,mode:mpMode,pending:ascQuestTransition33626.pending(),log:g.adventureLog?.slice(0,8),
    packets:questPackets.slice(-8).map(packet=>packet.type)})))+' '+error.message);
  });
  const result=await host.evaluate(()=>ascQuestTransition33626.result());
  expect(result.accepted,result.reason).toBe(true);
  const opened=await host.evaluate(inspectFallenSun,await canonical(host));
  expect(opened).toMatchObject({quest:'Q072',event:'WE024',status:'Available',day:3,round:1,sunfall:8,effective:7,
   savedSites:['L202','L203','L204'],locations:['L235'],pool:['L233','L234'],wards:{'L235#0':1,'L235#1':2,'L235#2':2},
   enemies:[{id:'E117'},{id:'E122'},{id:'E122'},{id:'E124'}],boss:{stage:'E124'},items:[],awards:[]});
  await expect.poll(()=>peer.evaluate(inspectFallenSun)).toEqual(opened);
  await rejoinBeaconOrChains(peer,connected.code,'Q072');
  await expect.poll(()=>peer.evaluate(inspectFallenSun)).toEqual(opened);
  await expectFallenSunChoices(host);
 }finally{await connected.close()}
});

test('Quest transition: Q072 hosted paid Ward and actual Fallen Sun combat earn one persisted Crown choice',async({browser})=>{
 test.setTimeout(100000);
 const connected=await room(browser,2,{hostHero:'Aldric',fromDisk:true,orderedJoin:true,restoreRound:4,
  prepare:prepareFallenSunOpening,prepareArgs:{combat:true}});
 const [host,peer]=connected.pages;
 try{
  const initial=await canonical(host),view=await host.evaluate(inspectFallenSun,initial);
  expect(view).toMatchObject({boss:{stage:'E125'},wards:{'L235#0':0,'L235#1':0,'L235#2':1},enemies:[{id:'E125',hp:26}],items:[],awards:[]});
  await expectFallenSunChoices(host);
  await claimDeepheartTurn(host,'Aldric');
  const activationAt=await host.evaluate(()=>questPackets.length);
  await host.locator('#attack').click();
  await expect.poll(async()=>{
   for(const page of connected.pages)await declineEnemyReaction(page);
   return host.evaluate(at=>questPackets.slice(at).some(packet=>packet.type==='ENEMY_ACTIVATION_ACK1074'),activationAt);
  },{timeout:15000}).toBe(true);
  const threshold=await canonical(peer);
  expect(await peer.evaluate(inspectFallenSun,threshold)).toMatchObject({enemies:[{id:'E125',hp:24}],awards:[]});
  const wardAt=await host.evaluate(()=>questPackets.length);
  await solarCrownWard(host,'L235#2').click();
  const wardReply=await host.waitForFunction(at=>questPackets.slice(at).find(packet=>
   packet.type==='MECHANICS_COMMAND_ACK'&&packet.data?.result?.wardId==='L235#2')?.data.result,wardAt,{timeout:15000});
  expect(await wardReply.jsonValue()).toMatchObject({cost:1,damage:1,afterHp:0,lastWard:true});
  expect((await canonical(peer)).roomAuthority3300.actions.Aldric).toBe(threshold.roomAuthority3300.actions.Aldric-1);
  await expectFallenSunChoices(host);
  let lastAttackRound=threshold.round;
  for(let n=0;n<8;n++){
   const before=await host.evaluate(()=>g.tiles['0,0'].enemies.find(enemy=>enemy.enemyId==='E125')?.hp||0);
   if(before===0)break;
   if(await host.evaluate(()=>heroActionCount('Aldric')===0)){
    if(await host.evaluate(round=>g.round>round,lastAttackRound))await claimDeepheartTurn(host,'Aldric');
    else if(await peer.evaluate(()=>g.lyra.hp>0))await finishDeepheartRound(connected);
    else{
     await expect.poll(async()=>{
      for(const page of connected.pages)await declineEnemyReaction(page);
      return host.evaluate(round=>g.round>round&&g.phase==='Hero Phase',lastAttackRound);
     },{timeout:15000}).toBe(true);
     await claimDeepheartTurn(host,'Aldric');
    }
   }
   lastAttackRound=await host.evaluate(()=>g.round);
   await host.locator('#attack').click();
   await expect.poll(async()=>{
    for(const page of connected.pages)await declineEnemyReaction(page);
    return host.evaluate(before=>(g.tiles['0,0'].enemies.find(enemy=>enemy.enemyId==='E125')?.hp||0)<before,before);
   },{timeout:12500}).toBe(true);
  }
  await expectFallenSunChoices(host,{shown:true});
  await expect(peer.locator('#questObjectiveStatus').getByText('The room host chooses the Fallen Crown outcome.',{exact:true})).toBeVisible();
  await expectFallenSunChoices(peer);
  const before=await host.evaluate(inspectFallenSun,await canonical(host));
  expect(before).toMatchObject({status:'Available',choice:null,awards:[],items:[],enemies:[]});
  const choiceAt=await host.evaluate(()=>questPackets.length);
  await fallenSunChoice(host,'Bear').click();
  await host.waitForFunction(at=>questPackets.slice(at).some(packet=>packet.type==='Q072_FALLEN_CROWN_CHOICE_ACK'),choiceAt);
  const closed=await host.evaluate(inspectFallenSun,await canonical(host));
  expectFallenSunReward(closed,before,'Bear');
  expect(closed.awards[0].pendingEquipment).toMatchObject([{hero:'Lyra',rarity:'Mythic'}]);
  await expect.poll(()=>peer.evaluate(inspectFallenSun)).toEqual(closed);
  await rejoinBeaconOrChains(peer,connected.code,'Q072');
  await expect.poll(()=>peer.evaluate(inspectFallenSun)).toEqual(closed);
 }finally{await connected.close()}
});

function prepareFirstDamageTool({weapon='EQ015',online=false}={}){
 const party=online?['Aldric','Lyra']:['Aldric'];
 init('Q003',party);
 lobbySetMultiplayerControls('local','FIRST-DAMAGE-TOOL','Aldric');lobbyClose();
 const mark='first-damage-'+weapon;
 Object.assign(g.campaign,{instanceId32537:mark,activeEvent:'WE001',downtime:false});
 g.round=2;g.phase='Hero Phase';g.activeHero=g.turnHero='Aldric';g.actions=3;g.hp=heroMaxHp('Aldric');
 g.equipped.Aldric={Weapon:weapon,Offhand:null,Armor:null,Accessory:[]};
 const deck=g.equipmentDecks.Uncommon,index=deck.indexOf(weapon);
 if(index<0)throw Error('Missing the physical Weapon '+weapon);
 deck.splice(index,1);
 const token=mark+'-encounter';
 g.activeEncounter320={id:'EN001',name:'Goblin Roadblock',token,severity:1,origin:{x:0,y:0}};
 const tile=g.tiles['0,0'];
 Object.assign(tile,{edges:{},enemies:['First Knife Target','Second Knife Target'].map(name=>
  ({...encounterEnemy320('E001'),name,hp:12,max:12,maxHp:12,armor:2,encounterToken:token})),revealed:true,visited:true,revealResolved:true,enc:false});
 g.hero={x:0,y:0};g.lootDiscard=[];
 for(let i=0;i<2;i++){
  const stock=g.lootDeck.indexOf('LT019');
  if(stock<0)throw Error('Missing the physical Throwing Knife.');
  g.lootDeck.splice(stock,1);
 }
 addInventoryItem('Aldric','LT019','loot',2);
 g.adventureStarted32723=true;
 if(online)g.roomAuthority3300={version:'3.36.21',round:2,phase:'Hero Phase',turnHero:'Aldric',started:{Aldric:true,Lyra:false},
  actions:{Aldric:3,Lyra:0},startSeqByHero:{Aldric:1,Lyra:0},passed:{Aldric:false,Lyra:false},activationSeq:1,seq:4};
 render();
}

function inspectFirstDamageTool(){
 const weapon=g.equipped.Aldric.Weapon;
 const field=weapon==='EQ015'?'steelBattleAxe1061':'steelWarhammer1061';
 return {weapon,actions:g.actions,uses:Object.values(g[field]?.uses||{}).map(use=>({hero:use.hero,applied:use.applied})),
  discard:g.lootDiscard.filter(id=>id==='LT019').length,
  enemies:(g.tiles['0,0'].enemies||[]).map(enemy=>({hp:enemy.hp,baseArmor:enemy.armor,armor:effArmor(enemy),staggered:hasCond(enemy,'Staggered')}))};
}

async function throwKnivesWhileWielding(page,weapon){
 const targets=['First Knife Target','Second Knife Target'];
 page.removeAllListeners('dialog');
 page.on('dialog',dialog=>{
  if(dialog.type()!=='prompt')return dialog.dismiss();
  const line=targets[0]&&dialog.message().split('\n').find(row=>row.includes(targets[0]));
  if(!line)return dialog.dismiss();
  targets.shift();
  return dialog.accept(line.match(/^\s*(\d+)/)?.[1]||'1');
 });
 const read=()=>page.evaluate(inspectFirstDamageTool);
 await expect.poll(read).toMatchObject({weapon,actions:3,uses:[],discard:0});
 const inventory=page.locator('#inventoryOverlay');
 const openInventory=async()=>{
  if(!await inventory.isVisible())await page.locator('#inventoryBtn').click({timeout:5000});
  await inventory.locator('#invTabInventory').click({timeout:5000});
 };
 const use=inventory.locator('#inventoryList .invCard').filter({hasText:'Throwing Knife'}).getByRole('button',{name:'Use',exact:true});
 const first={hp:10,baseArmor:2,armor:weapon==='EQ015'?1:2,staggered:weapon==='EQ022'};
 await openInventory();await use.click({timeout:5000});
 await expect.poll(read).toMatchObject({actions:2,discard:1,uses:[{hero:'Aldric',applied:true}],enemies:[first,{hp:12,baseArmor:2,armor:2,staggered:false}]});
 await openInventory();await use.click({timeout:5000});
 const saved={weapon,actions:1,discard:2,uses:[{hero:'Aldric',applied:true}],enemies:[first,{hp:10,baseArmor:2,armor:2,staggered:false}]};
 await expect.poll(read).toEqual(saved);
 return saved;
}

for(const weapon of ['EQ015','EQ022']){
 test(`${weapon} settles its first credited Throwing Knife damage in solo and saves the actual result`,async({page})=>{
  await open(page);await page.evaluate(prepareFirstDamageTool,{weapon});
  const expected=await throwKnivesWhileWielding(page,weapon);
  const save=await page.evaluate(()=>buildSaveFile('First damage Equipment proof'));
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready());
  await page.evaluate(file=>{applyLoadedSave(file);lobbyClose()},save);
  await expect.poll(()=>page.evaluate(inspectFirstDamageTool)).toEqual(expected);
 });
 test(`${weapon} settles the first inventory Throwing Knife in the authenticated room across rejoin`,async({browser})=>{
  const connected=await room(browser,2,{hostHero:'Aldric',peerHero:'Lyra',fromDisk:true,orderedJoin:true,restoreRound:2,
   prepare:prepareFirstDamageTool,prepareArgs:{weapon,online:true}});
  const [host,peer]=connected.pages;
  try{
   const expected=await throwKnivesWhileWielding(host,weapon);
   await expect.poll(()=>peer.evaluate(inspectFirstDamageTool)).toEqual(expected);
   await peer.reload({waitUntil:'domcontentloaded'});await peer.waitForFunction(()=>window.ascEnemyRuntime1074?.ready());
   await peer.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Lyra');mpFreshNewGame32529=false;mpConnect()},connected.code);
   await peer.waitForFunction(()=>mpJoinReady&&document.body.dataset.ascAdventureActive==='1');
   await expect.poll(()=>peer.evaluate(inspectFirstDamageTool)).toEqual(expected);
  }finally{await connected.close()}
 });
}


function prepareWE001MerchantDowntime({traveling}){
 init('Q002',['Aldric']);
 lobbySetMultiplayerControls('local','WE001-DOWNTIME-MERCHANT','Aldric');lobbyClose();
 const c=g.campaign;
 const outcome={event:'WE001',quest:'Q002',outcome:'Retreated',day:2};
 Object.assign(c,{instanceId32537:traveling?'we001-retained-en029':'we001-paid-stonebrook',
  activeEvent:'WE001',currentQuest:'Q002',day:3,downtime:true,history:[
   {event:'WE001',quest:'Q001',outcome:'Completed',day:1},outcome],lastQuestOutcome:outcome,
  questStatus:{Q001:'Completed',Q002:'Available',Q003:'Available'},
  afterQuestExplore32920:{active:false,quest:'Q002'},afterQuestExploreDismissed32920:{Q002:true}});
 g.gold=200;g.reputation=0;g.tiles['0,0'].enemies=[];
 g.equipmentDecks={Common:['EQ029'],Uncommon:['EQ004']};
 if(traveling){
  const caravan=g.pool.find(tile=>tile.id==='L047');
  if(!caravan)throw Error('Expected the actual Q002 Merchant Caravan card.');
  function place(tile,origin){
   const next=tile&&legal(tile,origin)[0];
   if(!next)return null;
   g.tiles[key(next.x,next.y)]={...tile,edges:next.edges,revealed:true,visited:true,revealResolved:true,enemies:[]};
   return {x:next.x,y:next.y};
  }
  let at=place(caravan,heroPos('Aldric'));
  if(!at){
   const road=place(g.pool.find(tile=>tile.id==='L001'),heroPos('Aldric'));
   at=road&&place(caravan,road);
  }
  if(!at)throw Error('Expected the authored Caravan to connect to the revealed Q002 route.');
  g.hero=at;
  const card=g.encDeck.find(row=>row.id==='EN029');
  if(!card)throw Error('Expected an authored Traveling Merchant card for the retained offer.');
  const retained=ascMerchantTerrainRules33627.encounterOffer(g,{card,hero:'Aldric',origin:at,severity:3});
  if(!retained?.opened)throw Error('Expected the canonical severity-three Traveling Merchant offer.');
 }
 render();
}

function inspectWE001MerchantDowntime(){
 return {downtime:g.campaign.downtime,event:g.campaign.activeEvent,quest:g.campaign.currentQuest,gold:g.gold,
  items:g.inventory.Aldric.map(item=>item.id),common:g.equipmentDecks.Common,uncommon:g.equipmentDecks.Uncommon,
  offer:g.activeMerchant?.sourceCard??null,rarities:g.activeMerchant?.rarities??null};
}

async function openWE001DowntimeEquipment(page){
 await page.locator('#questTransition').getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}).click();
 await page.locator('#invTabMerchant').click();
 await expect(page.locator('#merchantList')).toBeVisible();
}

test('WE001 solo Downtime hides retained Traveling Merchant Uncommon and sells one stocked Common at Stonebrook',async({page},info)=>{
 await open(page);
 const read=()=>page.evaluate(inspectWE001MerchantDowntime);
 await page.evaluate(prepareWE001MerchantDowntime,{traveling:true});
 const retained=await read();
 expect(retained).toMatchObject({event:'WE001',quest:'Q002',downtime:true,gold:200,offer:'EN029',rarities:['Common','Uncommon']});
 await openWE001DowntimeEquipment(page);
 const list=page.locator('#merchantList'),search=page.locator('#merchantSearch3351');
 await search.fill('Steel Longsword');
 await expect(list.getByText('Steel Longsword',{exact:true})).toHaveCount(0);
 const blocked=await page.evaluate(()=>merchantBuyEquipment('Aldric','EQ004'));
 expect(blocked.error).toMatch(/Only Common Equipment/);
 expect(await read()).toEqual(retained);
 await search.fill('Iron Spear');
 await expect(list.getByText('Iron Spear',{exact:true})).toBeVisible();

 await page.evaluate(()=>closeInventory());
 await page.evaluate(prepareWE001MerchantDowntime,{traveling:false});
 const stonebrook=await read();
 expect(stonebrook).toMatchObject({event:'WE001',downtime:true,gold:200,offer:null,common:['EQ029'],uncommon:['EQ004']});
 await openWE001DowntimeEquipment(page);
 await search.fill('Iron Spear');
 const offer=list.locator('.invCard').filter({has:page.getByText('Iron Spear',{exact:true})});
 await offer.getByRole('button',{name:'Buy 40',exact:true}).click();
 expect(stonebrook.items).not.toContain('EQ029');
 await expect.poll(read).toMatchObject({gold:160,items:[...stonebrook.items,'EQ029'],common:[],uncommon:['EQ004']});
 const settled=await read();
 const save=await page.evaluate(()=>buildSaveFile('WE001 stocked Stonebrook purchase'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready());
 await page.evaluate(state=>{applyLoadedSave(state);lobbyClose()},save);
 await expect.poll(read).toEqual(settled);
 await info.attach('we001-downtime-common-equipment',{body:JSON.stringify({retained,blocked,stonebrook,settled,restored:await read()}),contentType:'application/json'});
});

function spiritCourtSetup(){
 g.round=10;g.phase='Hero Phase';
 Object.assign(g.campaign,{currentQuest:'Q043',activeEvent:'WE015',day:2,downtime:true,c4Blight:2,
  questStatus:{Q043:'Completed',Q044:'Available',Q045:'Available'},factionReputation3342:{spiritCourt:5},heroFates:{},
  afterQuestExplore32920:{active:false,quest:'Q043'},afterQuestExploreDismissed32920:{Q043:true},
  lastQuestOutcome:{quest:'Q043',outcome:'Completed',event:'WE015',day:1},history:[{quest:'Q043',outcome:'Completed',event:'WE015',day:1}]});
 g.tiles['0,0'].enemies=[];g.pool=[];render();
}
for(const online of [false,true])test(`Spirit Court ${online?'hosted':'solo'} uses named recipient and blessing buttons across save restore`,async({browser},info)=>{
 test.setTimeout(50000);
 let connected,solo,host,peer;
 const native=[];
 const choice=online?'Guarded':'Inspired';
 const measure=({game,condition})=>({quest:game.campaign.currentQuest,receipt:game.questSetupChoices33626,
  rowan:game.heroRuntimeStates.Rowan.conditions.some(row=>(row.name||row)===condition),
  lyra:game.lyra.conditions.some(row=>(row.name||row)===condition),source:game.lyra.statusDurations33628?.[condition]?.source});
 const view=page=>page.evaluate(({source,condition})=>(0,eval)('('+source+')')({game:g,condition}),{source:measure.toString(),condition:choice});
 const expected={quest:'Q044',receipt:{spiritCourt:choice,spiritCourtHero:'Lyra'},rowan:false,lyra:true,source:'Spirit Court Exalted'};
 try{
  if(online){
   connected=await room(browser,2,{prepare:spiritCourtSetup,fromDisk:true,orderedJoin:true});
   [host,peer]=connected.pages;await settleFixtureWrites(connected);
  }else{
   solo=await browser.newContext();host=await solo.newPage();await open(host);
   await host.evaluate(source=>{
    init('Q001',['Rowan','Lyra']);lobbySetMultiplayerControls('local','SPIRIT-COURT-OPENING','Rowan');lobbyClose();
    (0,eval)('('+source+')')();
   },spiritCourtSetup.toString());
  }
  host.removeAllListeners('dialog');host.on('dialog',async dialog=>{native.push(dialog.message());await dialog.dismiss();});
  const court=host.getByRole('dialog',{name:'Spirit Court Exalted',exact:true});
  await host.evaluate(()=>startCampaignQuest('Q044'));
  await expect(court.getByRole('button',{name:'Lyra Nightshade',exact:true})).toBeVisible();
  expect((await view(host)).quest).toBe('Q043');
  if(peer)await expect(peer.getByRole('dialog',{name:'Spirit Court Exalted',exact:true})).toHaveCount(0);
  await court.getByRole('button',{name:'Lyra Nightshade',exact:true}).click();
  await expect(court.getByRole('button',{name:'Begin Guarded',exact:true})).toBeVisible();
  await expect(court.getByRole('button',{name:'Begin Inspired',exact:true})).toBeVisible();
  await host.keyboard.press('Escape');
  await expect(court).toBeVisible();
  expect((await view(host)).quest).toBe('Q043');
  await court.getByRole('button',{name:`Begin ${choice}`,exact:true}).click();
  await expect.poll(()=>view(host)).toEqual(expected).catch(async error=>{
   const transition=await host.evaluate(()=>({result:ascQuestTransition33626.result(),pending:ascQuestTransition33626.pending(),
    messages:g.adventureLog.slice(0,8),packets:questPackets.slice(-8).map(packet=>packet.type)}));
   throw new Error(`${error.message}\nQuest transition: ${JSON.stringify(transition)}`);
  });
  expect(native).toEqual([]);
  if(peer){
   await expect.poll(()=>view(peer)).toEqual(expected);
   expect(measure({game:await canonical(host),condition:choice})).toEqual(expected);
   await host.reload({waitUntil:'domcontentloaded'});await host.waitForFunction(()=>ascQuestTransition33626?.ready());
   await host.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Rowan');mpConnect();},connected.code);
   await host.waitForFunction(()=>mpJoinReady&&document.body.dataset.ascAdventureActive==='1');
  }else{
   const save=await host.evaluate(()=>buildSaveFile('Spirit Court Exalted opening blessing'));
   await host.reload({waitUntil:'domcontentloaded'});await host.waitForFunction(()=>ascQuestTransition33626?.ready());
   await host.evaluate(state=>applyLoadedSave(state),save);
  }
  await expect.poll(()=>view(host)).toEqual(expected);
  await info.attach('Spirit Court recipient and saved status',{body:JSON.stringify(await view(host)),contentType:'application/json'});
 }finally{if(connected)await connected.close();if(solo)await solo.close();}
});

test('EN035 solo First Visit holds Quiet Crown Cell until a paid named Dragon Strike defeats the full-health Acolyte',async({page})=>{
 await open(page);
 await page.waitForFunction(()=>ascEncounterEffectsRuntime1070?.ready());
 const before=await page.evaluate(()=>{
  init('Q019',['Aldric']);
  lobbySetMultiplayerControls('local','QUIET-CROWN-CELL','Aldric');lobbyClose();
  const site=g.pool.find(tile=>tile.id==='L082');
  const draw=g.encDeck.find(card=>card.id==='EN035');
  if(g.tiles['0,0']?.id!=='L076'||!site||!draw)throw Error('Expected Q019 Sewer Junction, Buried Plaza, and the physical Quiet Crown Cell card.');
  const placement=legal(site,heroPos('Aldric'))[0];
  if(!placement)throw Error('Buried Plaza requires a legal connection from Sewer Junction.');
  const destination=key(placement.x,placement.y);
  g.tiles['0,0'].enemies=[];
  g.tiles[destination]={...site,edges:placement.edges,revealed:true,visited:false,revealResolved:true,enemies:[]};
  g.pool=g.pool.filter(tile=>tile!==site);
  g.encDeck=[{...draw,uid:'native-one-quiet-crown-cell'}];g.encDiscard=[];
  g.equipped.Aldric={Weapon:'EQ008',Armor:null,Shield:null,Offhand:null,Accessory:[]};
  g.activeHero=g.turnHero='Aldric';g.actions=3;g.phase='Hero Phase';
  Math.random=()=>0.01;
  render();
  return {destination,gold:g.gold,evidence:ascPartyResources1058.balances(g).evidence};
 });
 const maintenanceMask=page.locator('#firstVisitDialog1061[data-first-visit-feature1061="L076"]');
 await maintenanceMask.getByRole('button',{name:/^(Decline this feature|No eligible option — continue)$/}).click();
 await expect(maintenanceMask).toBeHidden();
 const location=page.locator(`#board .tile[data-key="${before.destination}"] .tname`);
 await location.click();
 if(await page.evaluate(()=>g.difficultPrepared))await location.click();
 await expect(page.locator('#encName')).toHaveText('Quiet Crown Cell');
 await expect(page.locator('#severity')).toContainText('d6 1 +1 World Event');
 const attackActions=await page.evaluate(()=>g.actions);
 expect([1,2]).toContain(attackActions);
 await page.locator('#resolveEnc').click();
 await page.waitForFunction(()=>g.activeEncounter320?.id==='EN035');
 const firstVisit=page.locator('#firstVisitDialog1061');
 if(await firstVisit.isVisible())await firstVisit.getByRole('button',{name:/^(Decline this feature|No eligible option — continue)$/}).click();
 await expect.poll(()=>page.evaluate(destination=>({
  at:key(g.hero.x,g.hero.y),card:g.activeEncounter320?.id,discard:g.encDiscard.map(card=>card.uid),
  enemies:g.tiles[destination].enemies.map(e=>({name:e.name,hp:e.hp})),gold:g.gold,actions:g.actions,
 }),before.destination)).toEqual({at:before.destination,card:'EN035',discard:[],enemies:[{name:'Masked Acolyte',hp:8}],gold:before.gold,actions:attackActions});
 await page.locator('#attack').click();
 const choice=page.getByRole('dialog',{name:'Dragonsteel Longsword — Dragon Strike',exact:true});
 await choice.getByRole('button',{name:'Use Dragon Strike',exact:true}).click();
 await expect.poll(()=>page.evaluate(()=>({
  card:g.activeEncounter320?.id??null,discard:g.encDiscard.map(card=>card.uid),
  gold:g.gold,actions:g.actions,evidence:ascPartyResources1058.balances(g).evidence,
 }))).toEqual({card:null,discard:['native-one-quiet-crown-cell'],gold:before.gold+25,actions:attackActions-1,evidence:before.evidence});
});
