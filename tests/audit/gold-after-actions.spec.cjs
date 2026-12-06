const {test,expect}=require('@playwright/test');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),net=require('node:net');
const {spawn}=require('node:child_process'),{once}=require('node:events');

function prepareGoldSearch(savedTracking=true,reward='gold'){
 g.gold=25;
 // A legitimate restored current-round record: action tracking is authored data,
 // not a cooldown stamp. Still perform real movement before resolving the reward.
 const levels=g.campaign.levelRuntime3360||(g.campaign.levelRuntime3360={quest:g.campaign.currentQuest,hero:{},groupDamage:{},round:g.round,roundStart:{}});levels.round=g.round;levels.hero.Rowan??={used:{},round:{},buff:{},turnStart:null};if(savedTracking)levels.hero.Rowan.round.actionTypes=['Move'];else delete levels.hero.Rowan.round.actionTypes;
 const origin=g.tiles['0,0'];origin.enemies=[];origin.edges={N:true,E:true,S:true,W:true};origin.searchCount=0;origin.searchLimit=1;
 const road=structuredClone(origin);Object.assign(road,{id:'GOLD-REGRESSION-ROAD',name:'Gold Regression Road',terrain:'Road',type:'Outdoor',traits:['Road'],enemies:[],special:'None',ongoing:'None',searchCount:0,searchLimit:1,edges:{N:true,E:true,S:true,W:true}});g.tiles['1,0']=road;
 g.searchDeck=[structuredClone(SEARCH.find(card=>card.id==='SD004'))];g.searchDiscard=[];
 if(reward==='loot')g.lootDeck=['LT133','LT071','LT002','LT002'];
 render();
}
async function isolatedServer(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-gold-actions-'));
 const port=await new Promise((resolve,reject)=>{const socket=net.createServer();socket.on('error',reject);socket.listen(0,'127.0.0.1',()=>{const n=socket.address().port;socket.close(()=>resolve(n))})});
 const child=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'../..'),env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});let log='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',data=>{log=(log+data).slice(-40000)});
 const url=`http://127.0.0.1:${port}/`;
 async function close(){if(child.exitCode===null){const ended=once(child,'exit');child.kill('SIGTERM');await ended}fs.rmSync(dir,{recursive:true,force:true})}
 try{await expect.poll(async()=>{if(child.exitCode!==null)throw Error('Isolated Gold server exited');try{return(await fetch(url+'health')).ok}catch(_){return false}},{timeout:15000}).toBe(true);return {dir,url,close,log:()=>log}}
 catch(error){await close();throw error}
}
async function open(page,url,errors,reward='gold'){
 page.on('pageerror',e=>errors.push(e.message));page.on('dialog',dialog=>dialog.type()==='prompt'?dialog.accept('1'):dialog.type()==='confirm'&&reward==='gold'?dialog.accept():dialog.dismiss());
 await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.ascMechanics33621&&window.ascDowntime33622);
 await page.evaluate(()=>{window.goldPackets=[];const before=mpHandleMessage;mpHandleMessage=function(m){goldPackets.push(m);return before.apply(this,arguments)}});
}
async function canonical(page){
 const at=await page.evaluate(()=>{const at=goldPackets.length;mpSend('REQUEST_STATE',{});return at});
 await page.waitForFunction(at=>goldPackets.slice(at).some(m=>m.type==='ROOM_STATE'),at);
 return page.evaluate(at=>goldPackets.slice(at).find(m=>m.type==='ROOM_STATE').data.game,at);
}
async function setup(browser,server,mode,savedTracking=true,reward='gold'){
 const errors=[],contexts=[],pages=[],online=mode!=='offline solo',count=mode==='online two clients'?2:1,code=`GOLD${Date.now()}${Math.floor(Math.random()*10000)}`;
 for(let i=0;i<count;i++){const c=await browser.newContext();contexts.push(c);const p=await c.newPage();pages.push(p);await open(p,server.url,errors,reward)}
 await pages[0].evaluate(({prepare,online,code,savedTracking,reward})=>{
  const original=init;init=function(){const out=original.apply(this,arguments);(0,eval)('('+prepare+')')(savedTracking,reward);return out};
  init('Q003',['Rowan']);lobbySetMultiplayerControls(online?'remote':'local',code,'Rowan');lobbyClose();
  if(online){mpFreshNewGame32529=true;mpConnect()}
 },{prepare:prepareGoldSearch.toString(),online,code,savedTracking,reward});
 if(online){
  await pages[0].waitForFunction(()=>mpJoinReady&&mpSocket?.readyState===WebSocket.OPEN&&ascendancePartyLobby32759().players.some(p=>p.hero==='Rowan'));
  if(count===2){await pages[1].evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Aldric');mpConnect()},code);await pages[1].waitForFunction(()=>mpJoinReady&&mpSocket?.readyState===WebSocket.OPEN&&ascendancePartyLobby32759().players.some(p=>p.hero==='Aldric'))}
  for(const p of pages)await p.evaluate(()=>mpSend('LOBBY_READY',{ready:true}));
  await expect.poll(()=>pages[0].evaluate(()=>ascendancePartyLobby32759().players.filter(p=>p.ready).length)).toBe(count);
  await pages[0].evaluate(()=>partyStart32716());
  for(const p of pages)await p.waitForFunction(()=>document.body.dataset.ascAdventureActive==='1'&&ascRoomTurn33618.state()?.phase==='Hero Phase');
  await pages[0].evaluate(()=>ascRoomTurn33618.claim());await pages[0].waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Rowan');
  await pages[0].evaluate(()=>goldPackets=[]);
 }
 return {errors,contexts,pages,online,code,close:()=>Promise.allSettled(contexts.map(c=>c.close()))};
}

// Capture actual native gates without altering state or dismissing choices.
async function movementGateSnapshot(page){
 return page.evaluate(()=>{
  const hero=controlledHero(),position=activePos(),tile=g.tiles[position.x+','+position.y];
  const summarize=value=>value?{id:value.id??value.card?.id??null,hero:value.hero??value.origin?.hero??null,source:value.source??null}:null;
  return {hero,position:{x:position.x,y:position.y},round:g.round,phase:g.phase,actions:heroActionCount(hero),busy:busy(),
   activeEngaged:activeEngaged(),tile:tile?{id:tile.id,visited:tile.visited,revealResolved:tile.revealResolved,enc:tile.enc,searchCount:tile.searchCount,searchLimit:tile.searchLimit,
    liveEnemies:(tile.enemies||[]).filter(e=>e.hp>0).map(e=>e.id)}:null,
   pending:{location:summarize(pLoc),search:summarize(pSearch),encounter:summarize(pEnc),
    firstVisitBlocking:!!window.ascFirstVisit1061?.blocking?.(g,hero),
    heldDeparture:!!window.ascEnemyWorld1074?.pendingHoldLineDeparture?.(g,hero),
    abilityInspection:!!window.ascHeroAbilityRuntime3361?.inspectionPending?.(g),
    noWitnesses:!!window.ascLevel3360?.localNoWitnessesPending?.(g)},
   searchDisabled:document.getElementById('search')?.disabled,
   dialogs:[...document.querySelectorAll('dialog[open]')].map(d=>({label:d.getAttribute('aria-label'),heading:d.querySelector('h1,h2,h3')?.textContent??null})),
   recentLog:(g.adventureLog||[]).slice(-12)};
 });
}

function lootCount(state){return (state.inventory?.Rowan||[]).filter(row=>row.kind==='loot'&&row.id==='LT002').reduce((qty,row)=>qty+row.qty,0)}
const goldCases=['offline solo','online one Hero','online two clients'].flatMap(mode=>[false,true].map(finalAction=>({mode,finalAction,savedTracking:true})));goldCases.push({mode:'online one Hero',finalAction:false,savedTracking:false});
const lootCases=['offline solo','online two clients'].map(mode=>({mode,finalAction:true,savedTracking:true,reward:'loot'}));
for(const {mode,finalAction,savedTracking,reward='gold'} of [...goldCases,...lootCases])test(`${reward==='gold'?'Gold':'Loot'} after actions: ${mode}, ${finalAction?'final-Action':'mid-turn'} SD004 Search retains ${reward==='gold'?'20 Gold':'one source-matched Loot card'} after real movement in a ${savedTracking?'restored':'fresh'} round`,async({browser},info)=>{
 const finalGold=reward==='gold'?45:25;
 test.setTimeout(90000);const server=await isolatedServer();let room;const measured={expected:{initialGold:25,reward,finalGold,resourceRejections:0},moves:[]};
 try{
  room=await setup(browser,server,mode,savedTracking,reward);let page=room.pages[0];const before=await page.evaluate(()=>({gold:g.gold,round:g.round,actions:heroActionCount('Rowan'),lootDeck:g.lootDeck,inventory:g.inventory}));expect(before.gold).toBe(25);expect(before.actions).toBe(3);
  const assertLoot=state=>{if(reward==='loot'){expect(state.lootDeck).toEqual(['LT133','LT071','LT002']);expect(lootCount(state)).toBe(lootCount(before)+1)}};
  if(!savedTracking){expect(await page.evaluate(()=>g.campaign.levelRuntime3360?.hero?.Rowan?.round?.actionTypes)).toBeUndefined();if(room.online)expect((await canonical(page)).campaign.levelRuntime3360?.hero?.Rowan?.round?.actionTypes).toBeUndefined()}
  measured.gates=[];measured.gates.push({stage:'before-first-move',state:await movementGateSnapshot(page)});
  for(const [index,destination]of (finalAction?[[1,0],[0,0]]:[[1,0]]).entries()){
   const move=await page.evaluate(([x,y])=>{const before=heroActionCount('Rowan');runtimeHeroMove(x,y);return {before,after:heroActionCount('Rowan'),x:runtimeHeroState('Rowan').x,y:runtimeHeroState('Rowan').y,actionTypes:g.campaign.levelRuntime3360?.hero?.Rowan?.round?.actionTypes}},destination);
   measured.moves.push(move);measured.gates.push({stage:'after-move-'+(index+1),state:await movementGateSnapshot(page)});expect(move).toMatchObject({before:3-index,after:2-index,x:destination[0],y:destination[1]});expect(move.actionTypes).toContain('Move');
   if(room.online)await expect.poll(async()=>{const saved=await canonical(page),rowan=saved.heroRuntimeStates?.Rowan||saved.extraHeroes?.Rowan;return {x:rowan.x,y:rowan.y,actions:saved.roomAuthority3300.actions.Rowan,tracksMove:Array.isArray(saved.campaign.levelRuntime3360?.hero?.Rowan?.round?.actionTypes)&&saved.campaign.levelRuntime3360.hero.Rowan.round.actionTypes.includes('Move')}}).toEqual({x:destination[0],y:destination[1],actions:2-index,tracksMove:true});
  }
  const actionCount=finalAction?1:2;expect(await page.evaluate(()=>heroActionCount('Rowan'))).toBe(actionCount);
  measured.gates.push({stage:'before-search',state:await movementGateSnapshot(page)});
  await expect(page.locator('#search')).toBeEnabled();await page.locator('#search').click();await page.waitForFunction(()=>pSearch?.card?.id==='SD004');
  const packetAt=await page.evaluate(()=>goldPackets.length);
  await page.locator('#resolveSearch').click();
  const crate=page.getByRole('dialog',{name:'Old Supply Crate',exact:true});
  await expect(crate).toBeVisible();
  expect(await page.evaluate(()=>({gold:g.gold,card:pSearch?.card?.id}))).toEqual({gold:25,card:'SD004'});
  await crate.getByRole('button',{name:reward==='gold'?'Gain 20 Gold':'Draw 1 Loot card',exact:true}).click();
  await page.waitForFunction(()=>!pSearch);
  if(room.online){
   const ack=await page.evaluate(at=>goldPackets.slice(at).find(m=>m.type==='EXPLORATION_COMMAND_ACK'&&m.data.op==='SEARCH_RESOLVE')?.data,packetAt);
   expect(ack?.result.oldSupplyCrateReward).toEqual(reward==='gold'?{kind:'gold',amount:20}:{kind:'loot',itemId:'LT002'});
   expect(ack.resource.resources.gold).toBe(finalGold);assertLoot(ack.resource.resources);
   expect(ack.turn.actions.Rowan).toBe(finalAction?0:1);expect(ack.exploration.tiles[finalAction?'0,0':'1,0'].searchCount).toBe(1);expect(ack.exploration.pendingByHero.Rowan).toBeUndefined();
   const searchState=await canonical(page);measured.canonicalAfterSearch={gold:searchState.gold,round:searchState.round,tracking:searchState.campaign.levelRuntime3360?.hero?.Rowan?.round,actions:searchState.roomAuthority3300.actions.Rowan,searchCount:searchState.tiles[finalAction?'0,0':'1,0'].searchCount};measured.rejections=await page.evaluate(()=>goldPackets.filter(m=>m.type==='RESOURCE_COMMAND_REJECTED').map(m=>({reason:m.data?.reason,seq:m.data?.resource?.seq})));
   expect(measured.canonicalAfterSearch.gold).toBe(finalGold);assertLoot(searchState);expect(measured.rejections).toEqual([]);
   if(mode==='online two clients'&&finalAction){
    await page.evaluate(({id,round})=>mpSend('EXPLORATION_COMMAND',{id,op:'SEARCH_RESOLVE',hero:'Rowan',round}),{id:ack.id,round:before.round});
    await page.waitForFunction(id=>goldPackets.some(m=>m.type==='EXPLORATION_COMMAND_ACK'&&m.data.id===id&&m.data.duplicate),ack.id);
    const afterReplay=await canonical(page);expect(afterReplay.gold).toBe(finalGold);assertLoot(afterReplay);
   }
  }else{const settled=await page.evaluate(()=>({gold:g.gold,inventory:g.inventory,lootDeck:g.lootDeck}));expect(settled.gold).toBe(finalGold);assertLoot(settled)}
  for(const client of room.pages)await expect.poll(()=>client.evaluate(()=>g.gold)).toBe(finalGold);
  if(room.online){
   if(!finalAction)await page.evaluate(()=>ascRoomTurn33618.end());
   if(mode==='online two clients')await page.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero!=='Rowan');
   if(mode==='online two clients'){const peer=room.pages[1];await peer.evaluate(()=>ascRoomTurn33618.claim());await peer.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');await peer.evaluate(()=>ascRoomTurn33618.end())}
  }else if(!finalAction)await page.evaluate(async()=>await endTurn());
  for(const client of room.pages)await client.waitForFunction(round=>g.round===round+1&&g.phase==='Hero Phase',before.round,{timeout:15000});
  for(const client of room.pages)expect(await client.evaluate(()=>g.gold)).toBe(finalGold);
  if(room.online){
   const roundState=await canonical(page);measured.afterRound={gold:roundState.gold,round:roundState.round};expect(measured.afterRound.gold).toBe(finalGold);assertLoot(roundState);
   await page.close();page=await room.contexts[0].newPage();room.pages[0]=page;await open(page,server.url,room.errors);
   await page.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Rowan');mpConnect()},room.code);
   await page.waitForFunction(()=>mpJoinReady&&mpSocket?.readyState===WebSocket.OPEN&&document.body.dataset.ascAdventureActive==='1');
   await expect.poll(()=>page.evaluate(()=>g.gold)).toBe(finalGold);const rejoined=await canonical(page);measured.afterRejoin={gold:rejoined.gold,round:rejoined.round};expect(measured.afterRejoin.gold).toBe(finalGold);assertLoot(rejoined);
  }
  expect(room.errors).toEqual([]);
 }finally{
  if(room?.pages[0]&&!room.pages[0].isClosed()){
   try{(measured.gates??=[]).push({stage:'final',state:await movementGateSnapshot(room.pages[0])})}catch(error){measured.finalSnapshotError=String(error.message||error)}
  }
  await info.attach('gold-after-actions-measurement',{body:JSON.stringify(measured),contentType:'application/json'});await info.attach('isolated-gold-server',{body:server.log(),contentType:'text/plain'});
  if(room)await room.close();await server.close();
 }
});

for(const searchId of ['SD004','SD001'])test(`${searchId} Search at the revealed Q002 Caravan claims only the authored Manifest`,async({browser})=>{
 const server=await isolatedServer(),context=await browser.newContext(),page=await context.newPage(),code='CARAVAN'+searchId,errors=[];
 let crateDialogs=0;
 page.on('dialog',async dialog=>{if(dialog.message().includes('Old Supply Crate'))crateDialogs++;await dialog.dismiss()});
 try{
  await open(page,server.url,errors);
  const state=await page.evaluate(searchId=>{
   init('Q002',['Rowan']);lobbyClose();
   const caravan=g.pool.find(tile=>tile.id==='L047');
   if(!caravan)throw Error('Missing authored Caravan');
   g.pool=g.pool.filter(tile=>tile!==caravan);
   g.tiles['1,0']={...caravan,enemies:[],visited:true,revealResolved:true,searchCount:0,searchLimit:2};
   g.campaign.q002.caravanRevealed=true;
   Object.assign(runtimeHeroState('Rowan'),{x:1,y:0});
   g.gold=25;g.lootDeck=['LT002'];g.searchDeck=[structuredClone(SEARCH.find(card=>card.id===searchId))];
   const save=serializableGameState();save.adventureStarted32723=true;save.game.adventureStarted32723=true;
   return save;
  },searchId);
  fs.writeFileSync(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state}));
  await page.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Rowan');mpFreshNewGame32529=false;mpConnect()},code);
  await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
  await page.evaluate(()=>ascRoomTurn33618.claim());
  await page.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Rowan');
  await expect(page.locator('#search')).toBeEnabled();await page.locator('#search').click();
  await page.waitForFunction(id=>pSearch?.card?.id===id,searchId);
  if(searchId==='SD004'){
   await page.evaluate(()=>mpSend('EXPLORATION_COMMAND',{id:'stale-crate',op:'SEARCH_RESOLVE',hero:'Rowan',round:g.round,oldSupplyCrateToken:'stale',oldSupplyCrateChoice:'gold'}));
   await page.waitForFunction(()=>goldPackets.some(m=>m.type==='EXPLORATION_COMMAND_REJECTED'&&m.data.id==='stale-crate'&&m.data.reason.includes('current Old Supply Crate')));
   expect(await page.evaluate(()=>pSearch?.card?.id)).toBe(searchId);
  }
  await page.locator('#resolveSearch').click();await page.waitForFunction(()=>!pSearch);
  const resolved=await canonical(page);
  expect(resolved.campaign.q002.manifestClaimed).toBe(true);expect(resolved.partyQuestItems.filter(id=>id==='LT123')).toHaveLength(1);
  expect(resolved.gold).toBe(25);expect(resolved.lootDeck).toEqual(['LT002']);expect(resolved.tiles['1,0'].searchCount).toBe(1);
  await expect(page.getByRole('dialog',{name:'Old Supply Crate',exact:true})).toHaveCount(0);
  expect(crateDialogs).toBe(0);expect(errors).toEqual([]);
 }finally{await context.close();await server.close()}
});
