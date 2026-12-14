const {test,expect}=require('@playwright/test');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),net=require('node:net');
const {spawn}=require('node:child_process'),{once}=require('node:events');
async function isolatedServer(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-encounter-prompt-'));
 const port=await new Promise((resolve,reject)=>{const s=net.createServer();s.on('error',reject);s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>resolve(p))})});
 const child=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'../..'),env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});let log='';for(const s of[child.stdout,child.stderr])s.on('data',v=>log=(log+v).slice(-30000));
 const url=`http://127.0.0.1:${port}/`;
 const close=async()=>{if(child.exitCode===null){const ended=once(child,'exit');child.kill('SIGTERM');await ended}fs.rmSync(dir,{recursive:true,force:true})};
 try{await expect.poll(async()=>{try{return(await fetch(url+'health')).ok}catch(_){return false}},{timeout:15000}).toBe(true);return{url,dir,close,log:()=>log}}catch(e){await close();throw e}
}
async function open(page,server,errors,dialogChoice=()=> '1'){page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.type()==='prompt'?d.accept(dialogChoice(d.message())):d.dismiss());await page.goto(server.url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.ascEncounterDeck33624&&window.ascRoomTurn33618);await page.evaluate(()=>{window.promptPackets=[];const prior=mpHandleMessage;mpHandleMessage=function(m){promptPackets.push(m);return prior.apply(this,arguments)}})}
async function seed(page,server,room,{stale=false,quietRoad=null,worldFinale=false}={}){
 const snapshot=await page.evaluate(({stale,quietRoad,worldFinale})=>{
  init(worldFinale?'Q010':'Q003',['Garruk','Rowan']);
  const tile=structuredClone(g.pool.find(location=>location.id==='L001'));
  if(!tile?.traits?.includes('Outdoor'))throw Error('Forest Path must be Outdoor.');
  Object.assign(tile,{enemies:[],searchCount:0,searchLimit:worldFinale?1:2,revealed:true,visited:!worldFinale});
  g.tiles[worldFinale?'0,-1':'0,0']=tile;
  g.pool=g.pool.filter(location=>location.id!==tile.id);
  g.round=10;g.phase='Hero Phase';g.activeHero='Garruk';g.turnHero='Garruk';g.encDeck=[structuredClone(ENCS.find(c=>c.id==='EN030'))];g.encDiscard=[];g.gold=23;
  g.searchDeck=[structuredClone(SEARCH.find(c=>c.id==='SD057'))];
  runtimeHeroState('Garruk').hp=heroMaxHp('Garruk')-2;runtimeHeroState('Garruk').actions=3;runtimeHeroState('Rowan').actions=0;
  if(worldFinale){
   g.campaign.activeEvent='WE004';
   tile.enc=true;tile.revealResolved=true;
   g.encDeck.push(structuredClone(ENCS.find(c=>c.id==='EN028')));
   render();
  }
  if(quietRoad){
   g.campaign.activeEvent='WE001';
   const card=(id,fixedSeverity)=>({...structuredClone(ENCS.find(row=>row.id===id)),...(fixedSeverity?{fixedSeverity}:{})});
   g.encDeck=[card('EN030',quietRoad.severity),card('EN027',1),card('EN020'),card('EN028')];
   tile.edges={E:true};
   const path=LOCS.find(row=>row.id==='L001');
   for(let x=1;x<=4;x++){
    g.tiles[x+',0']={...structuredClone(path),id:'QUIET-ROAD-'+x,name:'Quiet Road test path '+x,
     terrain:x===2?'Road':path.terrain,edges:{E:true,W:true},revealed:true,enc:true,visited:false,enemies:[],revealResolved:true,ongoing:'None.',special:'None.'};
   }
   runtimeHeroState('Garruk').hp=heroMaxHp('Garruk')-4;
   runtimeHeroState('Rowan').hp=heroMaxHp('Rowan')-4;
   if(quietRoad.severity===6){
    runtimeHeroState('Garruk').conditions=['Weakened'];
    runtimeHeroState('Rowan').conditions=['Poisoned'];
   }
   runtimeHeroState('Garruk').actions=6;
   render();
  }
  const save=serializableGameState();save.adventureStarted32723=true;save.game.adventureStarted32723=true;
  save.game.roomAuthority3300={version:'3.36.21',round:10,phase:'Hero Phase',turnHero:'Garruk',started:{Garruk:true,Rowan:false},actions:{Garruk:quietRoad?6:3,Rowan:0},startSeqByHero:{Garruk:1,Rowan:0},passed:{Garruk:false,Rowan:false},activationSeq:1,seq:4};
  save.explorationAuthority3305={version:'3.30.7',seq:6,pendingByHero:{}};
  if(stale)save.pending.pEnc={roomWaiting3305:true,roomHero3300:'Garruk',source:'Search Card',origin:{hero:'Garruk',x:0,y:0},text:'Waiting for room Encounter draw…'};
  return save;
 },{stale,quietRoad,worldFinale});
 fs.writeFileSync(path.join(server.dir,room+'.json'),JSON.stringify({room,state:snapshot}));return snapshot;
}
async function join(page,room,hero){await page.evaluate(({room,hero})=>{lobbySetMultiplayerControls('remote',room,hero);mpConnect()},{room,hero});await page.waitForFunction(()=>mpJoinReady&&mpSocket?.readyState===WebSocket.OPEN&&document.body.dataset.ascAdventureActive==='1',null,{timeout:15000})}
async function canonical(page){const at=await page.evaluate(()=>{const n=promptPackets.length;mpSend('REQUEST_STATE',{});return n});await page.waitForFunction(n=>promptPackets.slice(n).some(m=>m.type==='ROOM_STATE'),at);return page.evaluate(n=>promptPackets.slice(n).find(m=>m.type==='ROOM_STATE').data.game,at)}

test('Encounter prompt: authoritative restore clears a foreign waiting placeholder and leaves peer able to continue',async({browser},info)=>{
 const server=await isolatedServer(),context=await browser.newContext(),page=await context.newPage(),errors=[];const room=`PROMPT${Date.now()}`;
 try{await open(page,server,errors);await seed(page,server,room,{stale:true});await join(page,room,'Rowan');await page.evaluate(()=>mpSend('REQUEST_EXPLORATION_STATE',{}));await page.waitForFunction(()=>promptPackets.some(m=>m.type==='EXPLORATION_STATE'));
  await expect.poll(()=>page.evaluate(()=>({pending:pEnc&&{waiting:!!pEnc.roomWaiting3305,owner:pEnc.roomHero3300},hidden:document.querySelector('#encPanel').classList.contains('hidden')}))).toEqual({pending:null,hidden:true});
  const before=await canonical(page);expect(before.gold).toBe(23);expect(before.encDeck.map(c=>c.id)).toEqual(['EN030']);expect(before.encDiscard).toEqual([]);expect(errors).toEqual([]);
 }finally{await info.attach('encounter-prompt-server',{body:server.log(),contentType:'text/plain'});await context.close();await server.close()}
});

test('Encounter prompt: delayed draw cannot resolve a cardless placeholder and the real encounter still heals exactly once',async({browser},info)=>{
 const server=await isolatedServer(),context=await browser.newContext(),page=await context.newPage(),errors=[];const room=`DRAW${Date.now()}`;
 try{await open(page,server,errors);const initial=await seed(page,server,room);await join(page,room,'Garruk');await page.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Garruk');
  await page.evaluate(()=>{window.holdPromptPackets=true;window.heldPromptPackets=[];const before=mpHandleMessage;window.releasePromptPackets=()=>{holdPromptPackets=false;for(const m of heldPromptPackets.splice(0))before(m)};mpHandleMessage=function(m){if(holdPromptPackets&&['EXPLORATION_STATE','EXPLORATION_COMMAND_ACK'].includes(m.type)){heldPromptPackets.push(m);return}return before.apply(this,arguments)};startEncounter('Search Card',{x:0,y:0,hero:'Garruk',fixedSeverity:2})});
  await page.waitForFunction(()=>pEnc?.roomWaiting3305&&heldPromptPackets.some(m=>m.type==='EXPLORATION_COMMAND_ACK'));
  const early=await page.evaluate(async()=>{try{await resolveEnc();return {error:null,waiting:!!pEnc?.roomWaiting3305,actions:heroActionCount('Garruk'),hp:runtimeHeroState('Garruk').hp,gold:g.gold}}catch(e){return{error:e.message}}});
  expect(early).toEqual({error:null,waiting:true,actions:3,hp:initial.game.heroRuntimeStates.Garruk.hp,gold:23});
  await page.evaluate(()=>releasePromptPackets());await page.waitForFunction(()=>pEnc?.card?.id==='EN030'&&pEnc.roomAuthority3305);
  await page.locator('#resolveEnc').click();await expect.poll(()=>page.evaluate(()=>({pending:!!pEnc,resolving:ascendance3305().resolvingEncounter,hp:runtimeHeroState('Garruk').hp}))).toEqual({pending:false,resolving:false,hp:initial.game.heroRuntimeStates.Garruk.hp+1});
  const saved=await canonical(page);expect(saved.encDiscard.map(c=>c.id)).toEqual(['EN030']);expect(saved.heroRuntimeStates.Garruk.hp).toBe(initial.game.heroRuntimeStates.Garruk.hp+1);expect(saved.gold).toBe(23);expect(errors).toEqual([]);
 }finally{await info.attach('encounter-prompt-server',{body:server.log(),contentType:'text/plain'});await context.close();await server.close()}
});

for(const mode of ['offline solo','online one Hero','online two clients'])test(`Encounter prompt: ${mode}, Garruk's paid Search completes its Gold and healing encounter exactly once`,async({browser},info)=>{
 const server=await isolatedServer(),contexts=[],pages=[],errors=[],room=`SEARCH${Date.now()}${Math.floor(Math.random()*1000)}`;let initial;
 try{
  const count=mode==='online two clients'?2:1;
  for(let i=0;i<count;i++){const c=await browser.newContext();contexts.push(c);const p=await c.newPage();pages.push(p);await open(p,server,errors)}
  const actor=pages[0];initial=await seed(actor,server,room);
  if(mode==='offline solo')await actor.evaluate(()=>{lobbySetMultiplayerControls('local','LOCAL-PROMPT','Garruk');lobbyClose()});
  else{await join(actor,room,'Garruk');if(count===2)await join(pages[1],room,'Rowan');await actor.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Garruk')}
  await actor.evaluate(()=>{const before=startEncounter;startEncounter=function(source,origin){return before.call(this,source,{...(origin||{}),fixedSeverity:2})}});
  await expect(actor.locator('#search')).toBeEnabled();await actor.locator('#search').click();await actor.waitForFunction(()=>pSearch?.card?.id==='SD057');
  await expect.poll(()=>actor.evaluate(()=>heroActionCount('Garruk'))).toBe(2);
  await actor.locator('#resolveSearch').click();await actor.waitForFunction(()=>pEnc?.card?.id==='EN030'&&pEnc.severity===2);
  await actor.locator('#resolveEnc').click();await expect.poll(()=>actor.evaluate(()=>({search:!!pSearch,encounter:!!pEnc,searchCount:g.tiles['0,0'].searchCount,gold:g.gold,hp:runtimeHeroState('Garruk').hp,actions:heroActionCount('Garruk')}))).toEqual({search:false,encounter:false,searchCount:1,gold:33,hp:initial.game.heroRuntimeStates.Garruk.hp+1,actions:2});
  await actor.evaluate(async()=>{await resolveEnc();await resolveEnc()});
  if(mode!=='offline solo'){
   const saved=await canonical(actor);expect(saved.gold).toBe(33);expect(saved.heroRuntimeStates.Garruk.hp).toBe(initial.game.heroRuntimeStates.Garruk.hp+1);expect(saved.tiles['0,0'].searchCount).toBe(1);expect(saved.encDiscard.map(c=>c.id)).toEqual(['EN030']);
   for(const peer of pages)await expect.poll(()=>peer.evaluate(()=>({gold:g.gold,hp:runtimeHeroState('Garruk').hp,search:g.tiles['0,0'].searchCount}))).toEqual({gold:33,hp:initial.game.heroRuntimeStates.Garruk.hp+1,search:1});
   expect(await actor.evaluate(()=>ascendance3305().pending)).toEqual({});
  }
  expect(await actor.evaluate(()=>({gold:g.gold,hp:runtimeHeroState('Garruk').hp,actions:heroActionCount('Garruk'),encDiscard:g.encDiscard.map(c=>c.id)}))).toEqual({gold:33,hp:initial.game.heroRuntimeStates.Garruk.hp+1,actions:2,encDiscard:['EN030']});
  expect(errors).toEqual([]);
  await info.attach('garruk-search-encounter-measurement',{body:JSON.stringify({mode,expected:{gold:33,hp:initial.game.heroRuntimeStates.Garruk.hp+1,actions:2,searchCount:1,discard:['EN030']},actual:await actor.evaluate(()=>({gold:g.gold,hp:runtimeHeroState('Garruk').hp,actions:heroActionCount('Garruk'),searchCount:g.tiles['0,0'].searchCount,discard:g.encDiscard.map(c=>c.id)}))}),contentType:'application/json'});
 }finally{for(const [i,p]of pages.entries())if(!p.isClosed())await info.attach('prompt-search-client-'+i,{body:JSON.stringify(await p.evaluate(()=>({pending:{encounter:pEnc&&{id:pEnc.card?.id,waiting:pEnc.roomWaiting3305},search:pSearch?.card?.id},turn:window.ascRoomTurn33618?.state?.(),debug:ascDebug3271.events.slice(-45)})).catch(e=>({error:e.message}))),contentType:'application/json'});await Promise.allSettled(contexts.map(c=>c.close()));await server.close()}
});

test('Encounter prompt: a failed local resolver releases the room lock and the pending encounter can be retried once',async({browser})=>{
 const server=await isolatedServer(),context=await browser.newContext(),page=await context.newPage(),errors=[],room=`RETRY${Date.now()}`;
 try{await open(page,server,errors);const initial=await seed(page,server,room);await join(page,room,'Garruk');await page.evaluate(()=>startEncounter('Search Card',{x:0,y:0,hero:'Garruk',fixedSeverity:2}));await page.waitForFunction(()=>pEnc?.card?.id==='EN030'&&pEnc.roomAuthority3305);
  const failure=await page.evaluate(async()=>{const shared=window.ascEncounterEffects1070,beforeText=encounterText320,beforeShared=shared?.resolve,beforeSchedule=mpScheduleState,fail=()=>{throw Error('Isolated encounter resolver failure')};if(shared?.supports(pEnc))shared.resolve=fail;else encounterText320=fail;let message;try{await resolveEnc()}catch(e){message=e.message}finally{encounterText320=beforeText;if(shared)shared.resolve=beforeShared}return{message,locked:ascendance3305().resolvingEncounter||!!window.ascEncounterEffectsRuntime1070?.pending?.(),scheduleRestored:mpScheduleState===beforeSchedule,pending:pEnc?.card?.id,discard:g.encDiscard.map(c=>c.id),gold:g.gold,hp:runtimeHeroState('Garruk').hp}});
  expect(failure).toEqual({message:'Isolated encounter resolver failure',locked:false,scheduleRestored:true,pending:'EN030',discard:[],gold:23,hp:initial.game.heroRuntimeStates.Garruk.hp});
  await page.locator('#resolveEnc').click();await expect.poll(()=>page.evaluate(()=>({pending:!!pEnc,locked:ascendance3305().resolvingEncounter,hp:runtimeHeroState('Garruk').hp,discard:g.encDiscard.map(c=>c.id)}))).toEqual({pending:false,locked:false,hp:initial.game.heroRuntimeStates.Garruk.hp+1,discard:['EN030']});expect(errors).toEqual([]);
 }finally{await context.close();await server.close()}
});

test('Encounter prompt: canonical card identity replaces a stale restored card even when the Severity roll matches',async({browser})=>{
 const server=await isolatedServer(),context=await browser.newContext(),page=await context.newPage(),errors=[],room=`IDENTITY${Date.now()}`;
 try{await open(page,server,errors);await seed(page,server,room);await join(page,room,'Garruk');await page.evaluate(()=>startEncounter('Search Card',{x:0,y:0,hero:'Garruk',fixedSeverity:2}));await page.waitForFunction(()=>pEnc?.card?.id==='EN030'&&pEnc.roomAuthority3305);
  await page.evaluate(()=>{const save=serializableGameState();save.pending.pEnc.card=structuredClone(ENCS.find(c=>c.id==='EN029'));applySerializedGameState(save);window.beforeIdentityRefresh=promptPackets.length;mpSend('REQUEST_EXPLORATION_STATE',{})});
  await page.waitForFunction(()=>promptPackets.slice(beforeIdentityRefresh).some(m=>m.type==='EXPLORATION_STATE'));
  await expect.poll(()=>page.evaluate(()=>({card:pEnc?.card?.id,severity:pEnc?.severity,authoritative:pEnc?.roomAuthority3305,discard:g.encDiscard.map(c=>c.id)}))).toEqual({card:'EN030',severity:2,authoritative:true,discard:[]});expect(errors).toEqual([]);
 }finally{await context.close();await server.close()}
});

function quietRoadState(game=g){
 const hero=game.heroRuntimeStates.Garruk,peer=game.heroRuntimeStates.Rowan;
 return {actions:hero.actions,x:hero.x,health:[hero.hp,peer.hp],modifier:Number(game.searchNextEncounterMod||0),discard:game.encDiscard.map(card=>card.id)};
}
async function moveToQuietRoad(page,x,id){
 await page.evaluate(x=>runtimeHeroMove(x,0),x);
 await page.waitForFunction(({x,id})=>runtimeHeroState('Garruk').x===x&&pEnc?.card?.id===id,{x,id},{timeout:20000});
 return page.evaluate(()=>({source:pEnc.source,severity:pEnc.severity,base:pEnc.baseRoll,world:pEnc.worldModifier}));
}
async function resolveQuietRoad(page){
 await page.locator('#resolveEnc').click();await page.waitForFunction(()=>!pEnc);
}
for(const online of [false,true])test(`WE004 ${online?'two clients':'solo'} pays the real Forest Path Move without drawing Quiet Road`,async({browser})=>{
 const server=await isolatedServer(),contexts=[],errors=[],room=`FINALEVISIT${Date.now()}`;
 const view=(game=g)=>{
  const hero=game.heroRuntimeStates.Garruk;
  return {event:game.campaign.activeEvent,at:[hero.x,hero.y],actions:hero.actions,health:hero.hp,
   visited:game.tiles['0,-1'].visited,deck:game.encDeck.map(card=>card.id),discard:game.encDiscard.map(card=>card.id)};
 };
 try{
  const context=await browser.newContext();contexts.push(context);
  let owner=await context.newPage();await open(owner,server,errors);
  await seed(owner,server,room,{worldFinale:true});
  let peer;
  if(online){
   const peerContext=await browser.newContext();contexts.push(peerContext);peer=await peerContext.newPage();
   await open(peer,server,errors);await join(owner,room,'Garruk');await join(peer,room,'Rowan');
   await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Garruk');
  }else await owner.evaluate(()=>{lobbySetMultiplayerControls('local','FINALE-VISIT','Garruk');lobbyClose()});
  const before=await owner.evaluate(view);
  expect(before).toMatchObject({event:'WE004',at:[0,0],actions:3,visited:false,deck:['EN030','EN028'],discard:[]});
  await owner.locator('#board .tile[data-key="0,-1"] .tname').click();
  const after={...before,at:[0,-1],actions:2,visited:true};
  await expect.poll(()=>owner.evaluate(view)).toEqual(after);
  expect(await owner.evaluate(()=>!!pEnc)).toBe(false);
  if(peer){
   await expect.poll(async()=>peer.evaluate(view,await canonical(peer))).toEqual(after);
   const saved=JSON.parse(fs.readFileSync(path.join(server.dir,room+'.json'),'utf8')).state.game;
   expect(await owner.evaluate(view,saved)).toEqual(after);
   expect(await owner.evaluate(()=>promptPackets.some(m=>m.type==='EXPLORATION_COMMAND_ACK'&&m.data.op==='FIRST_VISIT'&&m.data.result?.skipped))).toBe(true);
   await owner.close();owner=await context.newPage();await open(owner,server,errors);await join(owner,room,'Garruk');
   expect(await owner.evaluate(view)).toEqual(after);
   expect(await owner.evaluate(()=>!!pEnc)).toBe(false);
  }
  expect(errors).toEqual([]);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()));await server.close()}
});

for(const online of [false,true])for(const scenario of [
 {severity:2,choice:null,label:'recovers one Health for each Hero at Severity 2'},
 {severity:6,choice:'Rowan',label:'recovers one Health each and cleanses the chosen Hero at Severity 6'},
 {severity:4,choice:'Garruk',label:'allows one Hero to Rest for no Action'},
 {severity:4,choice:'Continue without Rest',label:'allows the party to decline the free Rest'},
 {severity:7,choice:null,label:'applies +1 to only the next ordinary rolled Encounter'},
])test(`EN030 Quiet Road ${online?'two clients':'solo'} ${scenario.label}`,async({browser})=>{
 const server=await isolatedServer(),contexts=[],errors=[],room=`QUIETROAD${Date.now()}`;
 let prompts=0;
 const choice=message=>{
  if(!message.startsWith('Quiet Road')||!scenario.choice)return '1';
  prompts++;
  return message.split('\n').find(line=>line.endsWith('. '+scenario.choice))?.split('.')[0]||'0';
 };
 try{
  const ownerContext=await browser.newContext();contexts.push(ownerContext);
  const owner=await ownerContext.newPage();await open(owner,server,errors,choice);
  const initial=await seed(owner,server,room,{quietRoad:scenario});
  let peer;
  if(online){
   const context=await browser.newContext();contexts.push(context);peer=await context.newPage();
   await open(peer,server,errors);await join(owner,room,'Garruk');await join(peer,room,'Rowan');
   await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Garruk');
  }else await owner.evaluate(()=>{lobbySetMultiplayerControls('local','QUIET-ROAD','Garruk');lobbyClose()});
  const before=await owner.evaluate(quietRoadState);
  expect(before).toEqual({actions:6,x:0,health:[initial.game.heroRuntimeStates.Garruk.hp,initial.game.heroRuntimeStates.Rowan.hp],modifier:0,discard:[]});
  expect(await moveToQuietRoad(owner,1,'EN030')).toEqual({source:'First Visit',severity:scenario.severity,base:null,world:0});
  await resolveQuietRoad(owner);
  const recovery=scenario.severity===7?[2,2]:[2,6].includes(scenario.severity)?[1,1]:scenario.choice==='Garruk'?[3,0]:[0,0];
  const after={...before,actions:5,x:1,health:before.health.map((hp,i)=>hp+recovery[i]),modifier:scenario.severity===7?1:0,discard:['EN030']};
  await expect.poll(()=>owner.evaluate(quietRoadState)).toEqual(after);
  if(peer)await expect.poll(async()=>peer.evaluate(quietRoadState,await canonical(peer))).toEqual(after);
  expect(prompts).toBe(scenario.choice?1:0);
  if(scenario.severity===6){
   const statuses=(game=g)=>['Garruk','Rowan'].map(h=>game.heroRuntimeStates[h].conditions.map(ascStatusRules33627.name));
   expect(await owner.evaluate(statuses)).toEqual([['Weakened'],[]]);
   if(peer)expect(await peer.evaluate(statuses,await canonical(peer))).toEqual([['Weakened'],[]]);
  }
  if(scenario.severity!==7){expect(errors).toEqual([]);return}
  if(online){
   const ack=await owner.evaluate(()=>promptPackets.findLast(m=>m.type==='EXPLORATION_COMMAND_ACK'&&m.data.op==='ENCOUNTER_RESOLVE').data);
   await owner.evaluate(id=>mpSend('EXPLORATION_COMMAND',{id,op:'ENCOUNTER_RESOLVE',hero:'Garruk',round:g.round}),ack.id);
   await owner.waitForFunction(id=>promptPackets.some(m=>m.type==='EXPLORATION_COMMAND_ACK'&&m.data.id===id&&m.data.duplicate),ack.id);
   expect(await owner.evaluate(quietRoadState,await canonical(owner))).toEqual(after);
   const persisted=JSON.parse(fs.readFileSync(path.join(server.dir,room+'.json'),'utf8')).state.game;
   expect(await owner.evaluate(quietRoadState,persisted)).toEqual(after);
  }
  expect(await moveToQuietRoad(owner,2,'EN027')).toEqual({source:'First Visit',severity:1,base:null,world:0});
  await resolveQuietRoad(owner);
  expect((await owner.evaluate(quietRoadState)).modifier).toBe(1);
  const boosted=await moveToQuietRoad(owner,3,'EN020');
  expect(boosted).toMatchObject({source:'First Visit',world:2});
  expect(boosted.severity).toBe(boosted.base+2);
  if(peer)await expect.poll(async()=>peer.evaluate(quietRoadState,await canonical(peer))).toMatchObject({modifier:0,x:3});
  await resolveQuietRoad(owner);
  const ordinary=await moveToQuietRoad(owner,4,'EN028');
  expect(ordinary).toMatchObject({source:'First Visit',world:1});
  expect(ordinary.severity).toBe(ordinary.base+1);
  expect((await owner.evaluate(quietRoadState)).discard.filter(id=>id==='EN030')).toEqual(['EN030']);
  expect(errors).toEqual([]);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()));await server.close()}
});

function hiddenTrailView(game=g){
 return {quest:game.campaign.currentQuest,event:game.campaign.activeEvent,position:game.heroRuntimeStates.Garruk.x,
  actions:game.heroRuntimeStates.Garruk.actions,mark:game.campaign.hiddenTrail1067||null,
  legacy:game.skipNextTravelEncounter320===true,deck:game.encDeck.map(card=>card.id),discard:game.encDiscard.map(card=>card.id),
  visited:Object.values(game.tiles).filter(tile=>tile.visited).map(tile=>tile.id)};
}

async function seedHiddenTrail(page,server,room,severity){
 const snapshot=await page.evaluate(severity=>{
  init('Q001',['Garruk','Rowan']);
  const card=(id,fixedSeverity)=>({...structuredClone(ENCS.find(row=>row.id===id)),fixedSeverity});
  g.encDeck=[card('EN028',severity),card('EN030',2),card('EN027',1),card('EN020',1),card('EN029',1)];
  g.encDiscard=[];g.round=10;g.phase='Hero Phase';g.activeHero=g.turnHero='Garruk';
  g.campaign.instanceId32537='hidden-trail-native';
  Object.assign(g.tiles['0,0'],{enemies:[],edges:{E:true}});
  const path=LOCS.find(tile=>tile.id==='L001');
  for(let x=1;x<=3;x++)g.tiles[x+',0']={...structuredClone(path),id:'TRAIL-PATH-'+x,name:'Hidden Trail test path '+x,
   edges:{E:true,W:true},revealed:true,enc:true,visited:false,enemies:[],revealResolved:true,ongoing:'None.',special:'None.'};
  runtimeHeroState('Garruk').actions=5;runtimeHeroState('Rowan').actions=0;
  const state=serializableGameState();state.adventureStarted32723=true;state.game.adventureStarted32723=true;
  state.game.roomAuthority3300={version:'3.36.21',round:10,phase:'Hero Phase',turnHero:'Garruk',started:{Garruk:true,Rowan:false},
   actions:{Garruk:5,Rowan:0},startSeqByHero:{Garruk:1,Rowan:0},passed:{Garruk:false,Rowan:false},activationSeq:1,seq:4};
  return state;
 },severity);
 fs.writeFileSync(path.join(server.dir,room+'.json'),JSON.stringify({room,state:snapshot}));
 return snapshot;
}

test('EN028 Hidden Trail solo resolves each printed band and retains its earned skip on next Quest and Save/Load',async({browser},info)=>{
 test.setTimeout(100000);
 const server=await isolatedServer(),context=await browser.newContext(),page=await context.newPage(),errors=[],observations=[];
 const deck=['EN030','EN027','EN020','EN029'];
 try{
  await open(page,server,errors);
  for(const severity of [2,4,6,7]){
   await seedHiddenTrail(page,server,'TRAILLOCAL'+severity,severity);
   await page.evaluate(()=>{lobbySetMultiplayerControls('local','HIDDEN-TRAIL','Garruk');lobbyClose();render()});
   expect(await moveToQuietRoad(page,1,'EN028')).toEqual({source:'First Visit',severity,base:null,world:0});
   await page.locator('#resolveEnc').click();
   const choices=page.getByRole('dialog').filter({hasText:/Hidden Trail/});
   let expected=[...deck];
   if(severity===4){
    await expect(choices).toContainText('Quiet Road');
    await expect(choices).toContainText('EN027');
    await choices.getByRole('button',{name:'Cancel',exact:true}).click();
    expect(await page.evaluate(()=>pEnc?.card?.id)).toBe('EN028');
    expect(await page.evaluate(()=>g.encDeck.map(card=>card.id))).toEqual(deck);
    await page.locator('#resolveEnc').click();
    await choices.getByRole('button',{name:'Put on bottom',exact:true}).first().click();
    await choices.getByRole('button',{name:'Confirm',exact:true}).click();
    expected=['EN027','EN020','EN029','EN030'];
   }
   if(severity===6){
    await expect(choices).toContainText('EN020');
    await expect(choices).not.toContainText('EN029');
    const down=choices.getByRole('button',{name:'↓',exact:true});
    await down.first().click();await down.nth(1).click();
    await choices.getByRole('button',{name:'Confirm',exact:true}).click();
    expected=['EN027','EN020','EN030','EN029'];
   }
   await page.waitForFunction(()=>!pEnc);
   const resolved=await page.evaluate(hiddenTrailView);
   expect(resolved).toMatchObject({actions:4,position:1,deck:expected,discard:['EN028'],mark:severity===7?{chapter:'WE001'}:null,legacy:false});
   observations.push({severity,resolved});
  }
  const next=await page.evaluate(()=>{
   const complete={quest:'Q001',event:'WE001',day:1,outcome:'Completed'};
   Object.assign(g.campaign,{downtime:true,day:2,history:[complete],lastQuestOutcome:complete,
    afterQuestExplore32920:{active:false,quest:'Q001'},afterQuestExploreDismissed32920:{Q001:true}});
   Object.assign(g.campaign.questStatus,{Q001:'Completed',Q002:'Available'});
   startCampaignQuest('Q002');
   const first=buildSaveFile('Earned Hidden Trail before traveling in Q002');
   applyLoadedSave(first);lobbyClose();
   return {quest:g.campaign.currentQuest,chapter:g.campaign.activeEvent,mark:g.campaign.hiddenTrail1067};
  });
  expect(next).toEqual({quest:'Q002',chapter:'WE001',mark:{chapter:'WE001'}});
  expect(errors).toEqual([]);
  await info.attach('hidden-trail-solo',{body:JSON.stringify({observations,next}),contentType:'application/json'});
 }finally{await context.close();await server.close()}
});

test('EN028 Hidden Trail room saves one owned skip and spends it only on a legal entered First Visit',async({browser},info)=>{
 test.setTimeout(85000);
 const server=await isolatedServer(),ownerContext=await browser.newContext(),peerContext=await browser.newContext();
 const owner=await ownerContext.newPage(),peer=await peerContext.newPage(),errors=[],room=`TRAILROOM${Date.now()}`;
 try{
  await open(owner,server,errors);await open(peer,server,errors);
  await seedHiddenTrail(owner,server,room,7);
  await join(owner,room,'Garruk');await join(peer,room,'Rowan');
  expect(await moveToQuietRoad(owner,1,'EN028')).toEqual({source:'First Visit',severity:7,base:null,world:0});
  const saveBlock=path.join(server.dir,room+'.json.tmp');
  fs.mkdirSync(saveBlock);
  try{
   await owner.locator('#resolveEnc').click();
   await owner.waitForFunction(()=>promptPackets.some(packet=>packet.type==='EXPLORATION_COMMAND_REJECTED'&&
    packet.data?.reason?.includes('Hidden Trail Encounter could not be saved')));
   expect(await owner.evaluate(()=>pEnc?.card?.id)).toBe('EN028');
   expect(await owner.evaluate(hiddenTrailView,await canonical(owner))).toMatchObject({mark:null,discard:[]});
  }finally{fs.rmdirSync(saveBlock)}
  await resolveQuietRoad(owner);
  const earned=await owner.evaluate(hiddenTrailView,await canonical(peer));
  expect(earned).toMatchObject({mark:{chapter:'WE001'},deck:['EN030','EN027','EN020','EN029'],discard:['EN028'],actions:4,position:1});
  const rejected=await owner.evaluate(()=>ascExplorationCommand33615('ENCOUNTER_DRAW',{
   source:'First Visit',origin:{x:2,y:0,hero:'Garruk',firstVisitTileKey:'2,0'}},true));
  expect(rejected).toMatchObject({rejected:true,reason:'Enter this revealed Location to begin its First Visit Encounter.'});
  expect(await owner.evaluate(hiddenTrailView,await canonical(owner))).toEqual(earned);
  await owner.evaluate(()=>runtimeHeroMove(2,0));
  await expect.poll(async()=>owner.evaluate(hiddenTrailView,await canonical(owner))).toMatchObject({mark:null,
   deck:earned.deck,discard:earned.discard,actions:3,position:2,visited:[...earned.visited,'TRAIL-PATH-2']});
  await owner.waitForFunction(()=>!pEnc);
  await peer.reload({waitUntil:'domcontentloaded'});
  await open(peer,server,errors);await join(peer,room,'Rowan');
  const restored=await owner.evaluate(hiddenTrailView,await canonical(peer));
  expect(restored).toMatchObject({mark:null,deck:earned.deck,discard:earned.discard,actions:3,position:2});
  expect(await moveToQuietRoad(owner,3,'EN030')).toEqual({source:'First Visit',severity:2,base:null,world:0});
  await resolveQuietRoad(owner);
  expect(await owner.evaluate(hiddenTrailView,await canonical(peer))).toMatchObject({mark:null,deck:['EN027','EN020','EN029'],
   discard:['EN028','EN030'],actions:2,position:3});
  expect(errors).toEqual([]);
  await info.attach('hidden-trail-room',{body:JSON.stringify({earned,rejected,restored}),contentType:'application/json'});
 }finally{await Promise.allSettled([ownerContext.close(),peerContext.close()]);await server.close()}
});

for(const severity of [2,4,6])test(`EN028 Hidden Trail room settles the printed Severity ${severity} choice and saves the physical order`,async({browser},info)=>{
 const server=await isolatedServer(),ownerContext=await browser.newContext(),peerContext=await browser.newContext();
 const owner=await ownerContext.newPage(),peer=await peerContext.newPage(),errors=[],room=`TRAILCHOICE${severity}`;
 const deck=['EN030','EN027','EN020','EN029'];
 const expected=severity===4?['EN030','EN020','EN029','EN027']:severity===6?['EN020','EN030','EN027','EN029']:deck;
 const snapshot=async page=>page.evaluate(hiddenTrailView,await canonical(page));
 try{
  await open(owner,server,errors);await open(peer,server,errors);
  await seedHiddenTrail(owner,server,room,severity);
  await join(owner,room,'Garruk');await join(peer,room,'Rowan');
  expect(await moveToQuietRoad(owner,1,'EN028')).toEqual({source:'First Visit',severity,base:null,world:0});
  const before=await snapshot(peer);
  expect(before).toMatchObject({actions:4,position:1,mark:null,deck,discard:[]});
  if(severity>=4){
   const stale=await owner.evaluate(()=>ascExplorationCommand33615('ENCOUNTER_RESOLVE',{
    encounterSerial33621:pEnc.encounterSerial33621,hiddenTrail1067:{expected:['EN029']}
   },true));
   expect(stale).toMatchObject({rejected:true,reason:'The top Encounter cards changed. Review the current cards and try again.'});
   expect(await snapshot(peer)).toEqual(before);
  }
  await owner.locator('#resolveEnc').click();
  const choices=owner.getByRole('dialog').filter({hasText:/Hidden Trail/});
  if(severity===4){
   await expect(choices).toContainText('EN027');
   await expect(choices).not.toContainText('EN020');
   await choices.getByRole('button',{name:'Put on bottom',exact:true}).nth(1).click();
   await choices.getByRole('button',{name:'Confirm',exact:true}).click();
  }else if(severity===6){
   await expect(choices).toContainText('EN020');
   await expect(choices).not.toContainText('EN029');
   const up=choices.getByRole('button',{name:'↑',exact:true});
   await up.last().click();await up.nth(1).click();
   await choices.getByRole('button',{name:'Confirm',exact:true}).click();
  }
  await owner.waitForFunction(()=>!pEnc);
  const settled=await snapshot(peer);
  expect(settled).toMatchObject({actions:4,position:1,mark:null,deck:expected,discard:['EN028']});
  await peer.reload({waitUntil:'domcontentloaded'});
  await open(peer,server,errors);await join(peer,room,'Rowan');
  expect(await snapshot(peer)).toEqual(settled);
  expect(hiddenTrailView(JSON.parse(fs.readFileSync(path.join(server.dir,room+'.json'))).state.game)).toEqual(settled);
  expect(errors).toEqual([]);
  await info.attach('hidden-trail-authenticated-order',{body:JSON.stringify({severity,before,settled}),contentType:'application/json'});
 }finally{await Promise.allSettled([ownerContext.close(),peerContext.close()]);await server.close()}
});

test('Forest Shrine inspires the Hero now and through the real next Quest’s first Round',async({browser},info)=>{
 const server=await isolatedServer(),context=await browser.newContext(),page=await context.newPage(),errors=[];
 try{
  await open(page,server,errors);
  page.removeAllListeners('dialog');
  page.on('dialog',dialog=>dialog.type()==='prompt'?dialog.accept('1'):dialog.accept());
  await page.waitForFunction(()=>window.ascQuestTransition33626?.ready()&&window.ascEncounterEffectsRuntime1070?.ready());
  await page.evaluate(()=>{
   init('Q003',['Garruk']);
   const location=g.pool.find(tile=>tile.id==='L001'),entrance=legal(location,heroPos('Garruk')).find(option=>option.dir==='E');
   g.tiles['0,0'].enemies=[];
   g.tiles['1,0']={...location,edges:entrance.edges,enc:true,visited:false,revealed:true,revealResolved:true,enemies:[]};
   g.pool=g.pool.filter(tile=>tile.id!==location.id);
   const forest=structuredClone(ENCS.find(card=>card.id==='EN020'));
   g.encDeck=[{...forest,fixedSeverity:7}];g.encDiscard=[];
   g.round=4;
   const c=g.campaign;
   Object.assign(c,{activeEvent:'WE001',instanceId32537:'forest-shrine-quest-receipt',masterworksDowntime1061:true,
    masterworksDowntimeAuthority1061:'forest-shrine-quest-receipt',day:2,downtime:false,
    questStatus:{Q001:'Completed',Q002:'Available',Q003:'Available'}});
   const state=runtimeHeroState('Garruk');
   state.hp=heroMaxHp('Garruk')-4;state.actions=3;state.conditions=[];
   lobbySetMultiplayerControls('local','FOREST-SHRINE-SOLO','Garruk');lobbyClose();render();
  });
  const read=()=>page.evaluate(()=>({
   quest:g.campaign.currentQuest,event:g.campaign.activeEvent,round:g.round,actions:heroActionCount('Garruk'),
   hp:runtimeHeroState('Garruk').hp,inspired:heroHasCondition('Garruk','Inspired'),
   attack:activeAttackValue(),pending:g.campaign.forestShrineInspired1070||null,
   shrineInDiscard:g.encDiscard.some(card=>card.id==='EN020'),
   duration:runtimeHeroState('Garruk').statusDurations33628?.Inspired?.sources?.[0]?.duration||null,
  }));
  const before=await read();
  await page.locator('.tile[data-key="1,0"] .tname').click({timeout:10000});
  await page.waitForFunction(()=>pEnc?.card?.id==='EN020'&&pEnc.severity===7);
  await expect(page.locator('#severity')).toContainText('7 (Fixed');
  await page.locator('#resolveEnc').click();
  await expect.poll(read).toMatchObject({quest:'Q003',round:4,hp:before.hp+2,actions:before.actions-1,
   inspired:true,attack:before.attack+1,shrineInDiscard:true});
  const earned=await read();
  expect(earned.pending?.Garruk).toBeTruthy();
  const arrival=page.locator('#firstVisitDialog1061');
  if(await arrival.isVisible())await arrival.getByRole('button',{name:'Decline this feature',exact:true}).click();
  await page.locator('#pass32521').click({timeout:10000});
  await expect.poll(read).toMatchObject({quest:'Q003',round:5,inspired:true,pending:earned.pending});
  await page.locator('#campaignRetreatTop').click({timeout:10000});
  await page.getByRole('dialog',{name:'Retreat from Q003?',exact:true}).getByRole('button',{name:'Retreat Quest',exact:true}).click();
  await page.waitForFunction(()=>g.campaign.downtime&&g.campaign.lastQuestOutcome?.outcome==='Retreated');
  const save=await page.evaluate(()=>buildSaveFile('Forest Shrine after Retreat'));
  await page.evaluate(save=>{applyLoadedSave(save);lobbyClose()},save);
  await expect.poll(read).toMatchObject({quest:'Q003',round:5,inspired:true,pending:earned.pending});
  await page.getByRole('button',{name:/^Begin Q002/}).click({timeout:10000});
  await page.locator('#questNarrativeBegin3341').click({timeout:10000});
  await expect.poll(read).toMatchObject({quest:'Q002',event:'WE001',round:1,inspired:true,pending:null,duration:'Until the end of the round.'});
  const opening=await read();
  await page.locator('#pass32521').click({timeout:10000});
  await expect.poll(read).toMatchObject({quest:'Q002',round:2,inspired:false,pending:null,duration:null,attack:opening.attack-1});
  const expired=await read();
  expect(errors).toEqual([]);
  await info.attach('forest-shrine-native-quest-progression',{body:JSON.stringify({before,earned,opening,expired}),contentType:'application/json'});
 }finally{await context.close();await server.close()}
});

function seedWolfRiderSweep({hidden,hosted,detour,onlyRaiseShield=false}){
 const party=hosted?['Aldric','Rowan']:['Aldric'];
 init('Q003',party);
 const site=g.pool.find(tile=>tile.id===(detour?'L009':'L001'));
 const clearing=g.pool.find(tile=>tile.id==='L003');
 const other=detour?g.pool.find(tile=>tile.id==='L001'):clearing;
 if(detour)g.tiles['0,0']={...clearing,visited:true,revealed:true,revealResolved:true};
 const entrance=legal(site,heroPos('Aldric')).find(option=>option.dir==='E');
 if(!entrance)throw Error('The checkpoint needs an authored connection to '+site.name+'.');
 const card=(id,fixedSeverity)=>({...structuredClone(ENCS.find(row=>row.id===id)),fixedSeverity});
 g.tiles['0,0'].enemies=[];
 g.tiles['1,0']={...site,edges:{...entrance.edges,E:true},enc:true,visited:false,revealed:true,revealResolved:true,enemies:[]};
 const unrelated={...encounterEnemy320('E002'),workbookId:'E002'};
 g.tiles['2,0']={...other,edges:{W:true},enc:false,visited:true,revealed:true,revealResolved:true,enemies:[unrelated]};
 g.pool=g.pool.filter(tile=>![g.tiles['0,0'].id,site.id,other.id].includes(tile.id));
 g.encDeck=[card('EN023',hidden?7:5),...(detour?[card('EN030',1),card('EN017',1)]:[])];g.encDiscard=[];
 g.gold=100;g.hp=heroMaxHp('Aldric');g.actions=3;
 const defenseIds=new Set(['H001-007','H001-010']);
 const defense=[...g.heroHand,...g.heroDeck].filter(card=>defenseIds.has(card.id));
 if(defense.length<2)throw Error('Aldric’s printed defense cards are missing.');
 g.heroHand=onlyRaiseShield?[defense.find(card=>card.id==='H001-007')]:defense;
 g.heroDeck=g.heroDeck.filter(card=>!defenseIds.has(card.id));
 if(onlyRaiseShield)moveEquippedToInventory1061('Aldric','Weapon');
 g.campaign.activeEvent='WE001';g.campaign.instanceId32537='wolf-rider-sweep-native';
 if(hosted){
  const rowan=runtimeHeroState('Rowan');
  rowan.hand=[];rowan.conditions=hidden?['Hidden']:[];
 }
 lobbyClose();render();
 const state=serializableGameState();
 state.adventureStarted32723=state.game.adventureStarted32723=true;
 return state;
}

function wolfRiderView(){
 const game=g,E=ascEncounterEffects1070,W=ascEnemyWorld1074;
 const rows=W.all(game).map(({en})=>({id:W.enemyId(en),serial:en.statusEnemySerial33627||0,
  round:en.activatedRound||null,swept:E.wolfRiderActivated(game,en)}));
 return {round:game.round,phase:game.phase,actions:heroActionCount('Aldric'),hp:game.hp,marker:E.pendingWolfRiderSweep(game)?.targetUid||null,
  rows,hidden:partyHeroes().includes('Rowan')&&heroHasCondition('Rowan','Hidden'),
  activations:game.adventureLog.filter(message=>message.includes('immediately activates (Wolf Rider Sweep)')),
  returned:(window.promptPackets||[]).filter(packet=>packet.type==='ENEMY_ACTIVATION_ACK1074').length,
  defenseOffers:(window.promptPackets||[]).filter(packet=>packet.type==='ENEMY_CHOICE_OFFER1074'&&packet.data.braceStage==='play').length,
  attacks:game.adventureLog.filter(message=>message.includes('ENEMY ATTACK')&&message.includes('Goblin Wolf Rider')),
  errors:(window.promptPackets||[]).filter(packet=>['ENEMY_ACTIVATION_REJECTED1074','ENEMY_ACTIVATION_ERROR1074'].includes(packet.type)).map(packet=>packet.data.reason||packet.data.error)};
}

async function declineWolfRiderReactions(pages,{beforeFirstVisit=false}={}){
 for(const page of pages){
  const decline=page.locator('#reactionOverlay #declineReaction');
  if(!await decline.isVisible())continue;
  if(beforeFirstVisit)await expect(page.locator('#firstVisitDialog1061')).toBeHidden();
  await decline.click({timeout:2000});
 }
}

for(const scenario of [
 {name:'solo without Hidden',hosted:false,hidden:false},
 {name:'hosted without Hidden',hosted:true,hidden:false},
 {name:'hosted with a Hidden teammate elsewhere',hosted:true,hidden:true},
 {name:'solo outside eligible Terrain',hosted:false,detour:true},
 {name:'hosted outside eligible Terrain',hosted:true,detour:true},
])test(`Wolf Rider Sweep native ${scenario.name} follows the printed ${scenario.detour?'Terrain':'first-activation'} rule`,async({browser},info)=>{
 const server=await isolatedServer(),ownerContext=await browser.newContext(),owner=await ownerContext.newPage(),errors=[];
 const peerContext=scenario.hosted?await browser.newContext():null,peer=peerContext?await peerContext.newPage():null;
 try{
  await open(owner,server,errors);
  if(peer)await open(peer,server,errors);
  for(const page of peer?[owner,peer]:[owner])await page.evaluate(()=>{
   window.sweepOutgoing=[];
   const sendBefore=mpSend;
   mpSend=function(type,data){
    if(/ENEMY_ACTIVATION|REACTION|HERO_STATE|TURN_COMMAND/.test(type))sweepOutgoing.push({type,error:data?.error});
    return sendBefore.apply(this,arguments);
   };
  });
  await owner.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascEncounterEffectsRuntime1070?.ready());
  const state=await owner.evaluate(seedWolfRiderSweep,scenario);
  if(scenario.hosted){
   const room='SWEEPNATIVE'+Date.now();
   fs.writeFileSync(path.join(server.dir,room+'.json'),JSON.stringify({room,state}));
   await join(owner,room,'Aldric');await join(peer,room,'Rowan');
   await owner.evaluate(()=>ascRoomTurn33618.claim());
   await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  }else await owner.evaluate(()=>{lobbySetMultiplayerControls('local','LOCAL-WOLF-RIDER-SWEEP','Aldric');lobbyClose()});
  await owner.locator('.tile[data-key="1,0"] .tname').click({timeout:10000});
  await owner.waitForFunction(id=>pEnc?.card?.id===id,scenario.detour?'EN030':'EN023');
  if(scenario.detour){
   const readDeck=(game=g)=>({terrain:game.tiles['1,0'].terrain,hero:game.hero,actions:game.actions,
    deck:game.encDeck.map(card=>card.id),discard:game.encDiscard.map(card=>card.id)});
   const drawn=await owner.evaluate(readDeck);
   expect(drawn).toMatchObject({terrain:'Hills',hero:{x:1,y:0},actions:2,deck:['EN023','EN017'],discard:[]});
   if(peer)expect(await peer.evaluate(readDeck,await canonical(peer))).toEqual(drawn);
   await owner.locator('#resolveEnc').click();
   await owner.waitForFunction(()=>!pEnc);
   await expect.poll(()=>owner.evaluate(readDeck)).toMatchObject({deck:['EN023','EN017'],discard:['EN030']});
   expect(errors).toEqual([]);
   await info.attach('wolf-rider-native-terrain',{body:JSON.stringify({drawn,resolved:await owner.evaluate(readDeck)}),contentType:'application/json'});
   return;
  }
  await owner.locator('#resolveEnc').click();
  await owner.waitForFunction(()=>!pEnc);
  const read=()=>owner.evaluate(wolfRiderView);
  if(scenario.hidden){
   const hidden=await read();
   expect(hidden).toMatchObject({round:1,phase:'Hero Phase',actions:2,hp:state.game.hp,hidden:true,marker:null,returned:0});
   expect(hidden.rows.map(row=>row.id)).toEqual(['E013','E013','E004','E002']);
   expect(hidden.rows.every(row=>row.serial===0&&row.swept===false)).toBe(true);
   expect(hidden.activations).toEqual([]);
   expect(errors).toEqual([]);
   await info.attach('wolf-rider-hidden-native',{body:JSON.stringify(hidden),contentType:'application/json'});
   return;
  }
  const pages=peer?[owner,peer]:[owner];
  const sweepIds=scenario.hosted?['E013','E004']:['E013'];
  await expect.poll(async()=>{await declineWolfRiderReactions(pages,{beforeFirstVisit:true});return read()},{timeout:15000}).toMatchObject({round:1,phase:'Hero Phase',actions:2,marker:null,
   rows:[...sweepIds.map(id=>({id,serial:1,round:1,swept:true})),{id:'E002',serial:0,round:null,swept:false}],
   returned:scenario.hosted?sweepIds.length:0});
  const early=await read();
  expect(early.activations).toHaveLength(sweepIds.length);
  expect(early.hp).toBeLessThanOrEqual(state.game.hp);
  expect(early.attacks.length).toBeGreaterThan(0);
  if(scenario.hosted)expect(early.defenseOffers).toBeGreaterThan(0);
  expect(early.errors).toEqual([]);
  const arrival=owner.locator('#firstVisitDialog1061');
  if(await arrival.isVisible())await arrival.getByRole('button',{name:'Decline this feature',exact:true}).click();
  await owner.locator('#pass32521').click({timeout:10000});
  if(scenario.hosted){
   await peer.evaluate(()=>ascRoomTurn33618.claim());
   await peer.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Rowan');
   await peer.locator('#pass32521').click({timeout:10000});
  }
  await expect.poll(async()=>{await declineWolfRiderReactions(pages);return read()},{timeout:15000}).toMatchObject({round:2,phase:'Hero Phase',marker:null});
  const normal=await read();
  expect(normal.rows.map(({id,serial,round})=>({id,serial,round}))).toEqual([...sweepIds,'E002'].map(id=>({id,serial:1,round:1})));
  expect(normal.errors).toEqual([]);
  expect(errors).toEqual([]);
  await info.attach('wolf-rider-native-activations',{body:JSON.stringify({early,normal}),contentType:'application/json'});
 }catch(error){
  const clients=await Promise.allSettled((peer?[owner,peer]:[owner]).map(page=>page.evaluate(view=>({
   view:(0,eval)('('+view+')')(),outgoing:sweepOutgoing,
   dialogs:['#reactionOverlay','#firstVisitDialog1061'].map(selector=>({selector,visible:!!document.querySelector(selector)?.getClientRects().length,text:document.querySelector(selector)?.textContent?.trim()})),
   incoming:promptPackets.filter(p=>/ENEMY_ACTIVATION|REACTION|HERO_STATE|TURN_COMMAND/.test(p.type)).map(p=>({type:p.type,reason:p.data?.reason,changedFields:p.data?.changedFields})),
  }),wolfRiderView.toString())));
  await info.attach('wolf-rider-native-diagnostic',{body:JSON.stringify({clients,errors,server:server.log(),events:(await (await fetch(server.url+'api/debug/events')).json()).events.filter(event=>event.kind.startsWith('ENEMY_ACTIVATION'))}),contentType:'application/json'});
  throw error;
 }finally{await ownerContext.close();if(peerContext)await peerContext.close();await server.close()}
});

for(const hosted of [false,true])test(`Watchtower Patrol native ${hosted?'hosted':'solo'} earns the printed deck reorder by defeating its Scout`,async({browser},info)=>{
 const server=await isolatedServer(),errors=[],room='WATCHTOWERNATIVE'+Date.now();
 const contexts=await Promise.all(Array.from({length:hosted?2:1},()=>browser.newContext()));
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 try{
  await open(owner,server,errors);if(peer)await open(peer,server,errors);
  await owner.waitForFunction(()=>window.ascEncounterEffectsRuntime1070?.ready());
  const state=await owner.evaluate(hosted=>{
   init('Q003',hosted?['Aldric','Rowan']:['Aldric']);
   const clearing=g.pool.find(tile=>tile.id==='L003'),pass=g.pool.find(tile=>tile.id==='L009');
   g.tiles['0,0']={...clearing,visited:true,revealed:true,revealResolved:true,enemies:[]};
   const route=legal(pass,heroPos('Aldric')).find(option=>option.dir==='E');
   if(!route)throw Error('No authored Woodland Clearing–Rocky Pass connection.');
   g.tiles['1,0']={...pass,edges:route.edges,enc:true,visited:false,revealed:true,revealResolved:true,enemies:[]};
   g.pool=g.pool.filter(tile=>![clearing.id,pass.id].includes(tile.id));
   const card=id=>structuredClone(ENCS.find(row=>row.id===id));
   g.encDeck=[{...card('EN022'),fixedSeverity:1},card('EN030'),card('EN020'),card('EN017')];g.encDiscard=[];
   g.searchDeck=[structuredClone(SEARCH.find(card=>card.id==='SD001'))];
   g.gold=37;g.campaign.activeEvent='WE001';g.campaign.instanceId32537='watchtower-patrol-native';
   lobbyClose();render();
   const checkpoint=serializableGameState();checkpoint.adventureStarted32723=checkpoint.game.adventureStarted32723=true;
   return checkpoint;
  },hosted);
  if(hosted){
   fs.writeFileSync(path.join(server.dir,room+'.json'),JSON.stringify({room,state}));
   await join(owner,room,'Aldric');await join(peer,room,'Rowan');
   await owner.evaluate(()=>ascRoomTurn33618.claim());
   await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  }else await owner.evaluate(()=>{lobbySetMultiplayerControls('local','WATCHTOWER-LOCAL','Aldric');lobbyClose()});
  const snapshot=(game=g)=>({gold:game.gold,deck:game.encDeck.map(card=>card.id),discard:game.encDiscard.map(card=>card.id),
   roster:game.tiles['1,0'].enemies.filter(enemy=>enemy.hp>0).map(enemy=>enemy.workbookId),owner:ascScoutPatrol1061.offer(game,'Aldric')?.cardId||null});
  const read=()=>owner.evaluate(snapshot);
  await owner.locator('.tile[data-key="1,0"] .tname').click();
  await owner.waitForFunction(()=>pEnc?.card?.id==='EN022'&&pEnc.severity===1);
  await owner.locator('#resolveEnc').click();
  await expect.poll(read).toMatchObject({gold:37,roster:['E004'],deck:['EN030','EN020','EN017'],discard:[],owner:null});
  const started=await read(),arrival=owner.locator('#firstVisitDialog1061');
  if(await arrival.isVisible())await arrival.getByRole('button',{name:'Decline this feature',exact:true}).click();
  const scoutHealth=()=>owner.evaluate(()=>g.tiles['1,0'].enemies.find(enemy=>enemy.workbookId==='E004')?.hp||0);
  for(let hp=await scoutHealth(),attacks=0;hp>0&&attacks<2;attacks++){
   await expect(owner.locator('#attack')).toBeEnabled();
   await owner.locator('#attack').click();
   await expect.poll(scoutHealth).toBeLessThan(hp);
   hp=await scoutHealth();
  }
  const panel=owner.locator('[data-scout-patrol-choice]');
  await expect(panel).toContainText('Watchtower Patrol · Quiet Road → Forest Shrine');
  await expect.poll(read).toMatchObject({gold:62,roster:[],deck:['EN030','EN020','EN017'],discard:[],owner:'EN022'});
  const earned=await read();
  if(peer)await expect(peer.locator('[data-scout-patrol-choice]')).toBeHidden();
  await panel.getByRole('button',{name:'Swap cards',exact:true}).click();
  await expect.poll(read).toMatchObject({gold:62,roster:[],deck:['EN020','EN030','EN017'],discard:['EN022'],owner:null});
  const resolved=await read();
  if(peer)expect(await peer.evaluate(snapshot,await canonical(peer))).toEqual(resolved);
  expect(errors).toEqual([]);
  await info.attach('watchtower-patrol-native-order',{body:JSON.stringify({started,earned,resolved}),contentType:'application/json'});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()));await server.close();}
});

test('H001-007 Raise Shield spends one Action on the original immediate EN023 Attack',async({browser},info)=>{
 test.setTimeout(65000);
 const server=await isolatedServer(),contexts=await Promise.all([browser.newContext(),browser.newContext()]),errors=[];
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage())),wire=[];
 owner.on('websocket',socket=>socket.on('framereceived',({payload})=>{
  const packet=JSON.parse(String(payload));
  if(/^(ENEMY_CHOICE|ENEMY_ACTIVATION)/.test(packet.type))wire.push(packet);
 }));
 try{
  for(const page of [owner,peer])await open(page,server,errors);
  await owner.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascEncounterEffectsRuntime1070?.ready());
  const state=await owner.evaluate(seedWolfRiderSweep,{hidden:false,hosted:true,onlyRaiseShield:true});
  const room='SWEEPSHIELD'+Date.now(),[card]=state.game.heroHand;
  expect(card).toMatchObject({id:'H001-007',cost:1,speed:'Reaction'});
  expect(state.game.equipped.Aldric.Weapon).toBeNull();
  fs.writeFileSync(path.join(server.dir,room+'.json'),JSON.stringify({room,state}));
  await join(owner,room,'Aldric');await join(peer,room,'Rowan');
  await owner.evaluate(()=>ascRoomTurn33618.claim());
  await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  await owner.locator('.tile[data-key="1,0"] .tname').click();
  await owner.waitForFunction(()=>pEnc?.card?.id==='EN023');
  await owner.locator('#resolveEnc').click();
  await expect(owner.locator('#firstVisitDialog1061')).toBeHidden();
  await expect(peer.locator('#reactionOverlay')).toBeHidden();
  const defense=owner.locator('#reactionOverlay').getByRole('button',{name:'Use Raise Shield — 1 Action'});
  await expect(defense).toBeVisible();
  const offered=()=>wire.find(packet=>packet.type==='ENEMY_CHOICE_OFFER1074'&&
   packet.data.options?.some(option=>option.id==='raise-shield'))?.data;
  await expect.poll(offered).toMatchObject({hero:'Aldric',responderRole:'Aldric',braceStage:'play'});
  const offer=offered();
  expect(await owner.evaluate(uid=>g.heroDiscard.some(card=>card.uid===uid),card.uid)).toBe(false);
  await defense.click();
  await expect.poll(async()=>{
   await declineWolfRiderReactions([owner,peer],{beforeFirstVisit:true});
   return owner.evaluate(wolfRiderView);
  },{timeout:18000}).toMatchObject({round:1,phase:'Hero Phase',actions:1,marker:null,errors:[]});
  await expect.poll(()=>wire.filter(packet=>packet.type==='ENEMY_ACTIVATION_ACK1074')).toHaveLength(2);
  const saved=await canonical(peer),logs=saved.adventureLog;
  expect(saved.heroHand.some(held=>held.uid===card.uid)).toBe(false);
  expect(saved.heroDiscard.filter(discarded=>discarded.uid===card.uid)).toHaveLength(1);
  const protectedLines=logs.filter(line=>line.includes('(Raise Shield included)'));
  expect(protectedLines).toHaveLength(1);
  const applied=protectedLines[0],enemy=applied.split(': ')[0];
  const declaration=logs.find(line=>line.includes(`ENEMY ATTACK — ${enemy}`)&&line.includes('Sir Aldric'));
  const hit=applied.match(/(\d+) \+ Attack (\d+) − Aldric Armor (\d+) \(Raise Shield included\) = (\d+) damage/);
  expect(declaration).toBeTruthy();
  expect(hit?.slice(1)).toHaveLength(4);
  const [die,attack,armor,damage]=hit.slice(1).map(Number);
  expect(armor).toBe(Number(declaration.match(/Effective Armor (\d+)/)[1])+2);
  expect(damage).toBe(Math.max(1,die+attack-armor));
  const activations=wire.filter(packet=>packet.type==='ENEMY_ACTIVATION_RESOLVE1074');
  const source=activations.findIndex(packet=>packet.data.token===offer.jobToken);
  expect(source).toBeGreaterThanOrEqual(0);
  const hpBefore=activations[source].data.state.game.hp;
  const hpAfter=activations[source+1]?.data.state.game.hp??saved.hp;
  expect(hpAfter).toBe(hpBefore-damage);
  expect(logs.findIndex(line=>line.includes('discards Raise Shield after it resolves'))).toBeLessThan(logs.indexOf(applied));
  await info.attach('raise-shield-wolf-rider-payment',{contentType:'application/json',
   body:JSON.stringify({offer,cardUid:card.uid,armor,damage,declaration,applied,hpBefore,hpAfter,finalActions:1,health:saved.hp})});
  await owner.reload({waitUntil:'domcontentloaded'});
  await join(owner,room,'Aldric');
  const rejoined=()=>owner.evaluate(uid=>({discard:g.heroDiscard.filter(card=>card.uid===uid).length,
   actions:g.roomAuthority3300?.actions.Aldric,hp:g.hp}),card.uid);
  await expect.poll(rejoined).toEqual({discard:1,actions:1,hp:saved.hp});
  expect(errors).toEqual([]);
 }finally{
  await info.attach('raise-shield-en023-wire',{body:JSON.stringify(wire),contentType:'application/json'});
  await info.attach('encounter-prompt-server',{body:server.log(),contentType:'text/plain'});
  await Promise.all(contexts.map(context=>context.close()));await server.close();
 }
});

for(const hosted of [false,true])test(`Goblin Toll Collectors native ${hosted?'hosted fight':'solo payment'} settles the quoted toll from a Road entry`,async({browser},info)=>{
 const server=await isolatedServer(),errors=[],room='TOLLNATIVE'+Date.now();
 const contexts=await Promise.all(Array.from({length:hosted?2:1},()=>browser.newContext()));
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 try{
  await open(owner,server,errors,message=>message.includes('Pay the party toll or fight')?(hosted?'2':'1'):'1');
  if(peer)await open(peer,server,errors);
  await owner.waitForFunction(()=>window.ascEncounterEffectsRuntime1070?.ready());
  const state=await owner.evaluate(hosted=>{
   init('Q001',hosted?['Aldric','Rowan']:['Aldric']);const road=g.pool.find(tile=>tile.id==='L047');
   const route=legal(road,heroPos('Aldric')).find(option=>option.dir==='E');
   if(!route)throw Error('No authored Stonebrook–Merchant Caravan Road connection.');
   g.tiles['0,0'].enemies=[];
   g.tiles['1,0']={...road,edges:route.edges,enc:true,visited:false,revealed:true,revealResolved:true,enemies:[]};
   g.pool=g.pool.filter(tile=>tile.id!==road.id);
   g.encDeck=[{...structuredClone(ENCS.find(row=>row.id==='EN015')),fixedSeverity:2}];g.encDiscard=[];
   g.gold=37;g.campaign.activeEvent='WE001';g.campaign.instanceId32537='goblin-toll-native';
   ascHotfix1067.ledger(g);lobbyClose();render();
   const checkpoint=serializableGameState();checkpoint.adventureStarted32723=checkpoint.game.adventureStarted32723=true;
   return checkpoint;
  },hosted);
  if(hosted){
   fs.writeFileSync(path.join(server.dir,room+'.json'),JSON.stringify({room,state}));
   await join(owner,room,'Aldric');await join(peer,room,'Rowan');
   await owner.evaluate(()=>ascRoomTurn33618.claim());
   await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  }else await owner.evaluate(()=>{lobbySetMultiplayerControls('local','TOLL-LOCAL','Aldric');lobbyClose()});
  const observe=(game=g)=>({gold:game.gold,actions:game.actions,pos:game.hero,terrain:game.tiles['1,0'].terrain,
   roster:game.tiles['1,0'].enemies.filter(enemy=>enemy.hp>0).map(enemy=>enemy.workbookId),discard:game.encDiscard.map(card=>card.id),
   change:game.goldLedger1067?.entries.at(-1)?.delta??null});
  const read=()=>owner.evaluate(observe);
  await owner.locator('.tile[data-key="1,0"] .tname').click();
  await owner.waitForFunction(()=>pEnc?.card?.id==='EN015'&&pEnc.severity===2);
  const drawn=await read();
  expect(drawn).toMatchObject({gold:37,actions:2,pos:{x:1,y:0},terrain:'Road',roster:[],discard:[]});
  await owner.locator('#resolveEnc').click();
  await owner.waitForFunction(()=>!pEnc);
  if(hosted){
   await expect.poll(read).toMatchObject({gold:37,actions:2,roster:['E001'],discard:[]});
   const raiderHealth=()=>owner.evaluate(()=>g.tiles['1,0'].enemies.find(enemy=>enemy.workbookId==='E001')?.hp||0);
   for(let hp=await raiderHealth(),strikes=0;hp>0&&strikes<2;strikes++){
    await expect(owner.locator('#attack')).toBeEnabled();await owner.locator('#attack').click();
    await expect.poll(raiderHealth).toBeLessThan(hp);hp=await raiderHealth();
   }
   if(await raiderHealth()>0){
    await peer.evaluate(()=>ascRoomTurn33618.claim());
    await peer.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Rowan');
    for(let hp=await raiderHealth(),strikes=0;hp>0&&strikes<2;strikes++){
     await expect(peer.locator('#attack')).toBeEnabled();await peer.locator('#attack').click();
     await expect.poll(raiderHealth).toBeLessThan(hp);hp=await raiderHealth();
    }
   }
   await expect.poll(read).toMatchObject({gold:42,roster:[],discard:['EN015'],change:5});
   expect(await peer.evaluate(observe,await canonical(peer))).toEqual(await read());
  }else await expect.poll(read).toMatchObject({gold:32,actions:2,roster:[],discard:['EN015'],change:-5});
  expect(errors).toEqual([]);
  await info.attach('goblin-toll-native-transaction',{body:JSON.stringify({drawn,resolved:await read()}),contentType:'application/json'});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()));await server.close();}
});

for(const hosted of [false,true])test(`Supply Wagon Wreck native ${hosted?'hosted':'solo'} pays Equipment and immediately resolves one fixed follow-up`,async({browser},info)=>{
 const server=await isolatedServer(),errors=[],room='WRECKNATIVE'+Date.now();
 const contexts=await Promise.all(Array.from({length:hosted?2:1},()=>browser.newContext()));
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 try{
  await open(owner,server,errors);
  if(peer)await open(peer,server,errors);
  await owner.waitForFunction(()=>window.ascEncounterEffectsRuntime1070?.ready());
  const state=await owner.evaluate(hosted=>{
   init('Q001',hosted?['Garruk','Rowan']:['Garruk']);
   const road=g.pool.find(tile=>tile.id==='L047'),route=legal(road,heroPos('Garruk')).find(option=>option.dir==='E');
   if(!route)throw Error('No authored Stonebrook to Merchant Caravan connection.');
   g.tiles['0,0'].enemies=[];
   g.tiles['1,0']={...road,edges:route.edges,enc:true,visited:true,revealed:true,revealResolved:true,enemies:[],searchCount:0,searchLimit:1};
   g.pool=g.pool.filter(tile=>tile.id!==road.id);
   const hero=runtimeHeroState('Garruk');
   Object.assign(hero,{x:1,y:0,hp:hero.maxHp-4,actions:3,conditions:['Bleeding']});
   if(hosted)Object.assign(runtimeHeroState('Rowan'),{x:1,y:0});
   g.activeHero='Garruk';g.gold=37;g.campaign.activeEvent='WE001';
   g.campaign.instanceId32537='supply-wagon-wreck-native';
   g.searchDeck=[structuredClone(SEARCH.find(card=>card.id==='SD061'))];
   g.encDeck=[['EN027',7],['EN030',6]].map(([id,fixedSeverity])=>({...structuredClone(ENCS.find(card=>card.id===id)),fixedSeverity}));
   g.encDiscard=[];
   for(const rarity of Object.keys(g.equipmentDecks))g.equipmentDecks[rarity]=[];
   g.equipmentDecks.Common=['EQ001'];
   ascHotfix1067.ledger(g);lobbyClose();render();
   const checkpoint=serializableGameState();
   checkpoint.adventureStarted32723=checkpoint.game.adventureStarted32723=true;
   return checkpoint;
  },hosted);
  if(peer){
   fs.writeFileSync(path.join(server.dir,room+'.json'),JSON.stringify({room,state}));
   await join(owner,room,'Garruk');await join(peer,room,'Rowan');
   await owner.evaluate(()=>ascRoomTurn33618.claim());
   await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Garruk');
  }else await owner.evaluate(()=>{lobbySetMultiplayerControls('local','WRECK-LOCAL','Garruk');lobbyClose()});
  const observe=(game=g)=>({gold:game.gold,hp:game.heroRuntimeStates.Garruk.hp,actions:game.heroRuntimeStates.Garruk.actions,
   bleeding:game.heroRuntimeStates.Garruk.conditions.some(condition=>(condition?.name||condition)==='Bleeding'),searches:game.tiles['1,0'].searchCount,
   stock:game.equipmentDecks.Common,discard:game.encDiscard.map(card=>card.id),
   gear:game.partyHeroes.flatMap(hero=>(game.inventory[hero]||[]).filter(item=>item.id==='EQ001').map(()=>hero))});
  const read=()=>owner.evaluate(observe);
  const health=(await read()).hp,recipient=hosted?'Rowan':'Garruk';
  expect(health).toBe(state.game.heroRuntimeStates.Garruk.hp-Number(hosted));
  await expect(owner.locator('#search')).toBeEnabled();
  await owner.locator('#search').click();
  await owner.waitForFunction(()=>pSearch?.card?.id==='SD061');
  await owner.locator('#resolveSearch').click();
  await owner.waitForFunction(()=>pEnc?.card?.id==='EN027'&&pEnc.severity===7);
  expect(await read()).toEqual({gold:37,hp:health,bleeding:true,actions:2,searches:1,stock:['EQ001'],discard:[],gear:[]});
  await owner.locator('#resolveEnc').click();
  if(hosted)await owner.getByRole('dialog',{name:'Supply Wagon Wreck',exact:true}).getByRole('button',{name:'Rowan',exact:true}).click();
  await owner.waitForFunction(()=>pEnc?.card?.id==='EN030'&&pEnc.severity===3);
  const opened=await owner.evaluate(()=>({id:pEnc.card.id,source:pEnc.source,severity:pEnc.severity,mode:pEnc.severityMode}));
  expect(opened).toEqual({id:'EN030',source:'Supply Wagon Wreck Follow-up',severity:3,mode:'fixed'});
  const held=await read();
  expect(held).toEqual({gold:37,hp:health,bleeding:true,actions:2,searches:1,stock:[],discard:[],gear:[recipient]});
  if(peer)expect(await peer.evaluate(observe,await canonical(peer))).toEqual(held);
  await owner.locator('#resolveEnc').click();
  await owner.getByRole('dialog',{name:'Quiet Road',exact:true}).getByRole('button',{name:'Garruk',exact:true}).click();
  await owner.waitForFunction(()=>!pEnc);
  const settled={...held,hp:health+3,bleeding:false,discard:['EN027','EN030']};
  await expect.poll(async()=>{const view=await read();return {...view,discard:[...view.discard].sort()}}).toEqual(settled);
  if(peer){
   const view=await peer.evaluate(observe,await canonical(peer));
   expect({...view,discard:[...view.discard].sort()}).toEqual(settled);
  }
  expect(errors).toEqual([]);
  await info.attach('supply-wagon-wreck-native-receipt',{body:JSON.stringify({opened,held,settled}),contentType:'application/json'});
 }finally{
  const debug=await owner.evaluate(()=>({search:pSearch?.card?.id,encounter:pEnc?.card?.id,turn:window.ascRoomTurn33618?.state?.(),log:g?.adventureLog?.slice(0,12)})).catch(()=>null);
  await info.attach('supply-wagon-wreck-diagnostic',{body:JSON.stringify({debug,errors,server:server.log()}),contentType:'application/json'});
  await Promise.allSettled(contexts.map(context=>context.close()));await server.close();
 }
});

for(const scenario of [
 {severity:5,mode:'solo victory',hosted:false,retreat:false,roster:['E020'],reward:1},
 {severity:7,mode:'hosted victory',hosted:true,retreat:false,roster:['E021','E020'],reward:2},
 {severity:7,mode:'hosted Retreat',hosted:true,retreat:true,roster:['E021','E020'],reward:-1},
])test(`Lost Child EN019 native ${scenario.mode} resolves its actual bound rescue`,async({browser},info)=>{
 test.setTimeout(75000);
 const server=await isolatedServer(),room='LOSTCHILDNATIVE'+Date.now(),errors=[];
 const contexts=await Promise.all(Array.from({length:scenario.hosted?2:1},()=>browser.newContext()));
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 try{
  await open(owner,server,errors);if(peer)await open(peer,server,errors);
  await owner.waitForFunction(()=>window.ascEncounterEffectsRuntime1070?.ready()&&window.ascQuestTransition33626?.ready());
  const save=await owner.evaluate(({hosted,severity,retreat})=>{
   init('Q001',hosted?['Garruk','Rowan']:['Garruk']);
   const path=LOCS.find(tile=>tile.id==='L001'),route=legal(path,heroPos('Garruk')).find(option=>option.dir==='E');
   if(!route)throw Error('Expected the authored Stonebrook to Forest Path connection.');
   g.tiles['0,0'].enemies=[];
   g.tiles['1,0']={...structuredClone(path),edges:route.edges,visited:true,revealed:true,revealResolved:true,enemies:[],searchCount:0,searchLimit:1};
   g.pool=g.pool.filter(tile=>tile.id!==path.id);
   Object.assign(runtimeHeroState('Garruk'),{x:1,y:0,actions:6});
   g.equipped.Garruk.Weapon='EQ017';
   if(hosted)Object.assign(runtimeHeroState('Rowan'),{x:1,y:0,actions:0});
   g.activeHero='Garruk';g.reputation=0;g.gold=37;
   g.campaign.activeEvent='WE001';g.campaign.instanceId32537='lost-child-rescue-native';
   if(retreat){
    g.campaign.masterworksDowntime1061=true;
    g.campaign.masterworksDowntimeAuthority1061=g.campaign.instanceId32537;
   }
   g.searchDeck=[structuredClone(SEARCH.find(card=>card.id==='SD061'))];
   g.encDeck=[{...structuredClone(ENCS.find(card=>card.id==='EN019')),fixedSeverity:severity}];
   g.encDiscard=[];lobbyClose();render();
   const checkpoint=serializableGameState();
   checkpoint.adventureStarted32723=checkpoint.game.adventureStarted32723=true;
   checkpoint.game.roomAuthority3300={version:'3.36.21',round:g.round,phase:'Hero Phase',turnHero:'Garruk',
    started:{Garruk:true,Rowan:false},actions:{Garruk:6,Rowan:0},startSeqByHero:{Garruk:1,Rowan:0},activationSeq:1,seq:4};
   return checkpoint;
  },scenario);
  if(peer){
   fs.writeFileSync(path.join(server.dir,room+'.json'),JSON.stringify({room,state:save}));
   await join(owner,room,'Garruk');await join(peer,room,'Rowan');
   await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Garruk');
  }else await owner.evaluate(()=>{lobbySetMultiplayerControls('local','LOST-CHILD-LOCAL','Garruk');lobbyClose()});
  const observe=(game=g)=>({reputation:game.reputation,gold:game.gold,actions:game.heroRuntimeStates.Garruk.actions,
   enemies:game.tiles['1,0'].enemies.filter(enemy=>enemy.hp>0).map(enemy=>({id:enemy.workbookId,hp:enemy.hp})),
   discards:game.encDiscard.map(card=>card.id),active:game.activeEncounter320?.id||null,
   resolved:game.campaign.lastQuestOutcome?.outcome||null});
  const read=()=>owner.evaluate(observe);
  await expect(owner.locator('#search')).toBeEnabled();
  await owner.locator('#search').click();
  await owner.waitForFunction(()=>pSearch?.card?.id==='SD061');
  await owner.locator('#resolveSearch').click();
  await owner.waitForFunction(severity=>pEnc?.card?.id==='EN019'&&pEnc.severity===severity,scenario.severity);
  await owner.locator('#resolveEnc').click();
  await owner.waitForFunction(()=>!pEnc);
  const opened=await read();
  expect(opened).toMatchObject({reputation:0,gold:37,actions:5,discards:[],active:'EN019'});
  expect(opened.enemies.map(enemy=>enemy.id)).toEqual(scenario.roster);
  if(scenario.retreat){
   await owner.locator('#campaignRetreatTop').click();
   await owner.getByRole('dialog',{name:'Retreat from Q001?',exact:true}).getByRole('button',{name:'Retreat Quest',exact:true}).click();
   await expect.poll(read).toMatchObject({reputation:-1,gold:37,discards:['EN019'],active:null,resolved:'Retreated'});
   expect((await read()).enemies).toEqual(opened.enemies);
  }else{
   const health=async()=>(await read()).enemies.reduce((total,enemy)=>total+enemy.hp,0);
   for(let hp=await health(),strikes=0;hp>0&&strikes<5;strikes++){
    await expect(owner.locator('#attack')).toBeEnabled();
    await owner.locator('#attack').click();
    await expect.poll(health).toBeLessThan(hp);
    hp=await health();
    if(hp>0)expect((await read()).reputation).toBe(0);
   }
   await expect.poll(read).toMatchObject({reputation:scenario.reward,gold:37,enemies:[],discards:['EN019'],active:null});
  }
  const settled=await read();
  await info.attach('lost-child-native-rescue',{body:JSON.stringify({scenario,opened,settled}),contentType:'application/json'});
  if(peer)await expect.poll(()=>peer.evaluate(observe),{timeout:8000}).toEqual(settled);
  expect(errors).toEqual([]);
 }finally{
  const debug=await owner.evaluate(()=>({search:pSearch?.card?.id,encounter:pEnc?.card?.id,turn:window.ascRoomTurn33618?.state?.(),log:g?.adventureLog?.slice(0,16)})).catch(()=>null);
  await info.attach('lost-child-native-diagnostic',{body:JSON.stringify({debug,errors,server:server.log()}),contentType:'application/json'});
  await Promise.allSettled(contexts.map(context=>context.close()));await server.close();
 }
});

for(const {mode,hosted,cache,paid} of [
 {mode:'solo held parent'}, {mode:'hosted held parent',hosted:true},
 {mode:'solo held First Visit parent',cache:true}, {mode:'solo already-paid First Visit parent',cache:true,paid:true},
])test(`EN027 approved saved WE004 recovery closes the ${mode} and retains Quiet Road stock`,async({browser},info)=>{
 const server=await isolatedServer(),room='WE004WAGON'+Date.now(),errors=[];
 const contexts=await Promise.all(Array.from({length:hosted?2:1},()=>browser.newContext()));
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 try{
  await open(owner,server,errors);if(peer)await open(peer,server,errors);
  const state=await seed(owner,server,room,{worldFinale:true});
  const {card,mine}=await owner.evaluate(()=>({card:structuredClone(ENCS.find(row=>row.id==='EN027')),
   mine:structuredClone(g.pool.find(tile=>tile.id==='L018'))}));
  const tileKey='0,-1',game=state.game,gear={kind:'equipment',id:'EQ001',key:'equipment:EQ001',qty:1};
  Object.assign(game.heroRuntimeStates.Garruk,{x:0,y:-1,actions:3});
  for(const rarity of Object.keys(game.equipmentDecks))game.equipmentDecks[rarity]=[];
  game.equipmentDecks.Common=paid?[]:['EQ001'];game.inventory.Garruk=paid?[gear]:[];game.inventory.Rowan=[];
  game.mechanics33621={heroes:{},encounterSerial:1};
  const parent={kind:'encounter',hero:'Garruk',round:10,card,source:cache?'First Visit':'Travel',origin:{x:0,y:-1,hero:'Garruk'},
   severity:7,roll:7,severityMode:'fixed',fixedSeverity:7,encounterSerial33621:1,text:card.d,
   ...(cache?{firstVisitTileKey:tileKey}:{})};
  if(cache){
   if(!mine?.id)throw Error('Expected authored Q010 Abandoned Mine in the Location pool.');
   game.tiles[tileKey]={...mine,enc:true,visited:!!paid,revealed:true,revealResolved:true,enemies:[]};
   game.pool=game.pool.filter(tile=>tile.id!==mine.id);
   parent.card={...card,firstVisitCacheDraw1061:tileKey};
   game.firstVisitCacheSolo1061={scope:await owner.evaluate(g=>ascFirstVisit1061.scope(g),game),
    entries:{L018:{tileKey,hero:'Garruk',stage:'draw',priorTokens:[]}}};
   if(paid){game.encDiscard=[parent.card];game.forceNextEncounterSeverity320=3;}
  }
  const disk=path.join(server.dir,room+'.json');
  if(peer){
   state.explorationAuthority3305.pendingByHero.Garruk=parent;
   fs.writeFileSync(disk,JSON.stringify({room,state}));
   await join(owner,room,'Garruk');await join(peer,room,'Rowan');
   await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Garruk');
  }else{
   delete game.roomAuthority3300;
   delete state.explorationAuthority3305;
   if(!paid)state.pending.pEnc=parent;
   const choosing=owner.waitForEvent('filechooser');
   await owner.evaluate(()=>{lobbySetMultiplayerControls('local','LOCAL-RECOVERED-WAGON','Garruk');lobbyLoadGame()});
   await (await choosing).setFiles({name:'older-goblin-king-wagon.ascendance.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({
    format:'ascendance-save',saveFileVersion:1,appVersion:'3.36.21',name:'Older Goblin King checkpoint',state,
   }))});
   await expect(owner.locator('#gameLobby')).toHaveClass(/\bhidden\b/);
  }
  await owner.waitForFunction(()=>window.ascEncounterEffectsRuntime1070?.ready());
  const read=(game=g)=>({deck:game.encDeck.map(card=>card.id),discard:game.encDiscard.map(card=>card.id),gold:game.gold,
   stock:game.equipmentDecks.Common,equipment:[game.inventory.Garruk,game.inventory.Rowan],loot:game.lootDeck,
   rewards:game.searchTravelGold1061??null,actions:game.heroRuntimeStates.Garruk.actions});
  const before=await owner.evaluate(read);
  if(!paid){
   await owner.waitForFunction(()=>pEnc?.card?.id==='EN027');
   expect(before).toMatchObject({deck:['EN030','EN028'],discard:[],gold:23,stock:['EQ001'],equipment:[[],[]],rewards:null,actions:3});
   await expect(owner.locator('#encName')).toHaveText('Supply Wagon Wreck');
   await expect(owner.locator('#resolveEnc')).toBeEnabled();
   await owner.locator('#resolveEnc').click();
   await owner.getByRole('dialog',{name:'Supply Wagon Wreck'}).getByRole('button',{name:hosted?'Rowan':'Garruk',exact:true}).click();
  }
  const expected={...before,deck:['EN030','EN028'],discard:['EN027'],gold:23,stock:[],
   equipment:hosted?[[],[gear]]:[[gear],[]],loot:game.lootDeck,rewards:null,actions:3};
  await owner.waitForFunction(()=>!pEnc);
  await expect.poll(()=>owner.evaluate(read)).toEqual(expected);
  if(cache)await expect.poll(()=>owner.evaluate(()=>({stage:g.firstVisitCacheSolo1061.entries.L018.stage,
   marker:g.forceNextEncounterSeverity320??null,reward:g.firstVisitCacheSolo1061.entries.L018.reward??null}))).toEqual({stage:'suppressed',marker:null,reward:null});
  if(peer){
   expect(await peer.evaluate(read,await canonical(peer))).toEqual(expected);
   expect(JSON.parse(fs.readFileSync(disk,'utf8')).state.explorationAuthority3305.pendingByHero.Garruk).toBeUndefined();
  }
  expect(errors).toEqual([]);
  await info.attach('we004-approved-wagon-recovery',{body:JSON.stringify({mode,before,after:await owner.evaluate(read),closed:true}),contentType:'application/json'});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()));await server.close()}
});
