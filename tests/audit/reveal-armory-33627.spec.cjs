const {test,expect}=require('@playwright/test');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),net=require('node:net');
const {spawn}=require('node:child_process'),{once}=require('node:events');

async function isolatedServer(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-reveal-armory-33627-'));
 const port=await new Promise((resolve,reject)=>{const s=net.createServer();s.on('error',reject);s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>resolve(p))})});
 const child=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'../..'),env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});let output='';
 for(const s of [child.stdout,child.stderr])s.on('data',d=>{output=(output+d).slice(-40000)});
 const url=`http://127.0.0.1:${port}/`;
 async function close(){if(child.exitCode===null){const ended=once(child,'exit');child.kill('SIGTERM');await ended}fs.rmSync(dir,{recursive:true,force:true})}
 try{await expect.poll(async()=>{if(child.exitCode!==null)throw Error(output);try{return(await fetch(url+'health')).ok}catch(_){return false}},{timeout:15000}).toBe(true);return {url,close,log:()=>output}}
 catch(e){await close();throw e}
}
function fixture(kind){
 const origin=g.tiles['0,0'];origin.enemies=[];origin.edges={N:true,E:true,S:true,W:true};
 if(kind.startsWith('revealRecovery:')){
  const id=kind.split(':')[1],location=id=>structuredClone(LOCS.find(tile=>tile.id===id));
  const tile=location(id);
  if(id==='L073'){
   for(const [key,district] of [['-1,0','L065'],['-1,-1','L067'],['0,-1','L070']])
    g.tiles[key]={...location(district),enemies:[],revealed:true,revealResolved:true,visited:true};
   Object.assign(g.campaign.genericQuest.flags,{urbanEntered:3,firstHunters1058:true});
  }
  Object.assign(tile,{enemies:[],searchCount:0,visited:false,revealResolved:false});
  if(!legal(tile,{x:0,y:0}).length)throw Error(`${tile.name} must have a legal placement from the authored starting tile`);
  g.pool=[tile];runtimeHeroState('Rowan').hp-=3;
  return;
 }
 if(kind==='armorReveal'||kind.startsWith('inspiredReveal:')){
  const id=kind==='armorReveal'?'L088':kind.split(':')[1];
  const tile=structuredClone(LOCS.find(t=>t.id===id));
  origin.terrain=tile.terrain;
  origin.can=[tile.terrain];
  if(tile.required)origin.traits=[...origin.traits,tile.required];
  Object.assign(tile,{enemies:[],searchCount:0,visited:false,revealResolved:false});
  if(!legal(tile,{x:0,y:0}).length)throw Error(`${tile.name} must have a legal placement from the test origin`);
  g.pool=[tile];
  g.inventory.Rowan.push({key:'loot:LT150',kind:'loot',id:'LT150',qty:1});
  if(kind.endsWith(':rest'))runtimeHeroState('Rowan').hp-=3;
  return;
 }
 if(kind==='reveal'){
  const tile=structuredClone(LOCS.find(t=>t.id==='L006'));
  Object.assign(tile,{enemies:[],searchCount:0,visited:false,revealResolved:false});
  if(!legal(tile,{x:0,y:0}).length)throw Error('Authored Goblin Lookout must have a legal placement from Stonebrook');
  g.pool=[tile];return;
 }
 if(kind==='commandingView'){
  const woods=structuredClone(g.pool.find(tile=>tile.id==='L002'));
  Object.assign(woods,{visited:true,revealed:true,revealResolved:true,enemies:[]});
  g.tiles['0,-1']=woods;
  Object.assign(runtimeHeroState('Rowan'),{x:0,y:-1});
  g.pool=['L017','L003','L001'].map(id=>{
   const tile=g.pool.find(candidate=>candidate.id===id);
   if(!tile)throw Error('Missing Q003 Location '+id);
   return tile;
  });
  if(!legal(g.pool[0],{x:0,y:-1}).length)throw Error('The Fallen Watchtower needs a legal connection to Dense Woods.');
  return;
 }
 const watch=structuredClone(LOCS.find(t=>t.id==='L017'));
 Object.assign(watch,{enemies:[],edges:{N:true,E:true,S:true,W:true},searchCount:0,visited:true,revealResolved:true,beaconToken:true,beaconLit:kind==='victory'});
 const raider=enemy('Raider');raider.hp=1;raider.armor=0;watch.enemies=[raider];g.tiles['1,0']=watch;
 for(const h of partyHeroes()){const p=h==='Aldric'?g.hero:h==='Lyra'?g.lyra:h==='Seraphine'?g.seraphine:runtimeHeroState(h);p.x=1;p.y=0}
 Object.assign(q003State(),{watchtowerRevealed:true,spawned:true,beaconLit:kind==='victory',resolved:false,armoryOpened3304:false,vaultKeyClaimed3304:false});
 g.partyQuestItems=[];g.lootDeck=g.lootDeck.filter(id=>id!=='LT118');g.equipmentDecks={Common:['EQ001'],Uncommon:[],Rare:[],Epic:[],Legendary:[]};
 if(kind==='beacon')g.lootDeck=g.lootDeck.filter(id=>id!=='LT126');
 g.pool=g.pool.filter(t=>t.id!=='L017');
}
for(const [mode,inspect] of [['offline solo',false],['online two clients',true]])test(
 `Q003 Commanding View: ${mode} ${inspect?'reads a named unrevealed Location':'cancels the optional inspection'}`,
 async({browser},info)=>{
 const server=await isolatedServer();let room;const native=[];
 const state=()=>({actions:heroActionCount('Rowan'),round:g.round,phase:g.phase,pool:g.pool.map(tile=>tile.id),
  revealed:Object.values(g.tiles).map(tile=>tile.id).sort(),inspections:g.adventureLog.filter(line=>line.includes('Commanding View: inspected'))});
 try{
  room=await setup(browser,server,mode,'commandingView');
  const [owner,peer]=room.pages;
  for(const page of room.pages){
   page.removeAllListeners('dialog');page.on('dialog',async dialog=>{native.push(dialog.message());await dialog.dismiss()});
  }
  if(!peer)await owner.evaluate(()=>{runtimeHeroState('Rowan').actions=1;render()});
  const before=await owner.evaluate(state);
  expect(before.pool).toEqual(['L017','L003','L001','L049']);
  await owner.locator('#explore').click();await owner.waitForFunction(()=>pLoc?.id==='L017');
  await owner.locator('#placements button').first().click();
  const picker=owner.getByRole('dialog',{name:'Commanding View',exact:true});
  await expect(picker.getByRole('button',{name:'Woodland Clearing',exact:true})).toBeVisible();
  await expect(picker.getByRole('button',{name:'Forest Path',exact:true})).toBeVisible();
  await expect(picker.getByRole('button',{name:'Ancient Portal',exact:true})).toBeVisible();
  if(peer)await expect(peer.getByRole('dialog',{name:'Commanding View',exact:true})).toHaveCount(0);
  const atPicker=await owner.evaluate(state);
  const placedPool=peer?(await canonical(owner)).pool.map(tile=>tile.id):atPicker.pool;
  expect([...placedPool].sort()).toEqual(before.pool.slice(1).sort());
  await expect.poll(()=>owner.evaluate(state)).toMatchObject({pool:placedPool});
  if(inspect){
   await picker.getByRole('button',{name:'Woodland Clearing',exact:true}).click();
   const details=owner.getByRole('dialog',{name:'L003 — Woodland Clearing',exact:true});
   await expect(details).toContainText('Terrain: Forest');
   await expect(details).toContainText('Open Sightlines');
   await expect(details).toContainText('Quiet Respite');
   await expect(peer.getByRole('dialog',{name:'L003 — Woodland Clearing',exact:true})).toHaveCount(0);
   await details.getByRole('button',{name:'Close',exact:true}).click();
  }else await picker.getByRole('button',{name:'Cancel',exact:true}).click();
  const expected={actions:before.actions-1,round:before.round,phase:'Hero Phase',pool:placedPool,revealed:[...before.revealed,'L017'].sort(),
   inspections:inspect?['Commanding View: inspected L003 Woodland Clearing; it remains unrevealed in the Quest Location Pool.']:[]};
  await expect.poll(()=>owner.evaluate(state)).toEqual(expected);
  const inspected=await owner.evaluate(state);
  const trail=owner.getByRole('dialog',{name:'Trailblazer',exact:true});
  await expect(trail.getByRole('button',{name:'Skip inspection',exact:true})).toBeVisible();
  if(peer){
   await expect.poll(()=>peer.evaluate(state)).toMatchObject({pool:expected.pool,revealed:expected.revealed});
   const saved=await canonical(owner);
   expect(saved.pool.map(tile=>tile.id)).toEqual(expected.pool);
   await expect(peer.getByRole('dialog',{name:'Trailblazer',exact:true})).toHaveCount(0);
   await trail.getByRole('button',{name:'Inspect top Location',exact:true}).click();
   await expect(trail).toContainText(`Top Location: ${placedPool[0]}`);
   await owner.keyboard.press('Escape');
   await expect(trail.getByRole('button',{name:'Leave on top',exact:true})).toBeVisible();
   expect((await canonical(owner)).pool.map(tile=>tile.id)).toEqual(placedPool);
   await trail.getByRole('button',{name:'Place on bottom',exact:true}).click();
   const reordered=[...placedPool.slice(1),placedPool[0]];
   await expect.poll(()=>owner.evaluate(state)).toMatchObject({actions:expected.actions,pool:reordered});
   await expect.poll(()=>peer.evaluate(state)).toMatchObject({pool:reordered});
   expect((await canonical(owner)).pool.map(tile=>tile.id)).toEqual(reordered);
  }else await trail.getByRole('button',{name:'Skip inspection',exact:true}).click();
  await expect(trail).toBeHidden();
  expect(native).toEqual([]);expect(room.errors).toEqual([]);
  await info.attach('commanding-view-reveal-choice',{contentType:'application/json',
   body:JSON.stringify({before,atPicker,inspected,after:await owner.evaluate(state)})});
 }finally{if(room)await room.close();await server.close()}
});
async function open(page,url,errors){
 page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.type()==='prompt'?d.accept('1'):d.dismiss());
 await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.ascMechanics33621&&window.ascQuestTransition33626&&window.ascEnemyRuntime1074?.ready());
 await page.evaluate(()=>{window.armoryPackets=[];const before=mpHandleMessage;mpHandleMessage=function(m){armoryPackets.push(m);return before.apply(this,arguments)}});
}

for(const mode of ['offline solo','online two clients'])test(`First Reveal Armor: ${mode}, Ironhaven lasts until Rowan’s next activation`,async({browser})=>{
 const server=await isolatedServer();let room;
 try{
  room=await setup(browser,server,mode,'armorReveal');let page=room.pages[0];
  const armor=()=>heroArmorValue('Rowan');
  const token=()=>ascStatusRules33627.body(g,'Rowan').statusActivation33627?.start;
  const baseArmor=await page.evaluate(armor),firstToken=await page.evaluate(token);
  expect(firstToken).toBeTruthy();
  await page.locator('#explore').click();
  await page.waitForFunction(()=>pLoc?.id==='L088');
  await page.locator('#placements button').first().click();
  await page.waitForFunction(()=>!pLoc&&Object.values(g.tiles).some(t=>t.id==='L088'&&t.revealResolved));
  for(const peer of room.pages)await expect.poll(()=>peer.evaluate(armor)).toBe(baseArmor+1);
  await page.evaluate(()=>{
   const [key,tile]=Object.entries(g.tiles).find(([,tile])=>tile.id==='L088');
   resolveLocationReveal(tile,...key.split(',').map(Number),'Rowan');
  });
  expect(await page.evaluate(armor)).toBe(baseArmor+1);
  if(room.online){
   page=await rejoin(room,server);
   await expect.poll(()=>page.evaluate(armor)).toBe(baseArmor+1);
   await page.evaluate(()=>ascRoomTurn33618.claim());
   await page.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Rowan');
   expect(await page.evaluate(token)).toBe(firstToken);
  }
  const extra=await page.evaluate(()=>extraTurn33621('Rowan'));
  expect(extra,JSON.stringify(extra)).toMatchObject({extraTurn:'LT150'});
  await expect.poll(()=>page.evaluate(token)).not.toBe(firstToken);
  for(const peer of room.pages)await expect.poll(()=>peer.evaluate(armor)).toBe(baseArmor);
  expect(await page.evaluate(()=>g.round)).toBe(1);
  expect(room.errors).toEqual([]);
 }finally{if(room)await room.close();await server.close()}
});

for(const [mode,id] of [['offline solo','L130'],['online two clients','L145']])test(`First Reveal Inspired: ${mode}, ${id} lasts through Rowan’s next activation`,async({browser})=>{
 const server=await isolatedServer();let room;
 try{
  room=await setup(browser,server,mode,`inspiredReveal:${id}`);let page=room.pages[0];
  const token=()=>ascStatusRules33627.body(g,'Rowan').statusActivation33627?.start;
  const inspired=()=>ascStatusRules33627.has(ascStatusRules33627.body(g,'Rowan'),'Inspired');
  const attack=()=>heroAttackValueFor('Rowan');
  const currentToken=await page.evaluate(token),baseAttack=await page.evaluate(attack);
  expect(currentToken).toBeTruthy();
  expect(await page.evaluate(inspired)).toBe(false);
  await page.locator('#explore').click();
  await page.waitForFunction(id=>pLoc?.id===id,id);
  await page.locator('#placements button').first().click();
  await page.waitForFunction(id=>!pLoc&&Object.values(g.tiles).some(t=>t.id===id&&t.revealResolved),id);
  for(const peer of room.pages){
   await expect.poll(()=>peer.evaluate(inspired)).toBe(true);
   expect(await peer.evaluate(attack)).toBe(baseAttack+1);
   expect(await peer.evaluate(()=>ascStatusRules33627.has(g,'Inspired'))).toBe(false);
  }
  if(room.online){
   page=await rejoin(room,server);
   await expect.poll(()=>page.evaluate(inspired)).toBe(true);
   await page.evaluate(()=>ascRoomTurn33618.claim());
   await page.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Rowan');
   expect(await page.evaluate(token)).toBe(currentToken);
  }
  const extra=await page.evaluate(()=>extraTurn33621('Rowan'));
  expect(extra,JSON.stringify(extra)).toMatchObject({extraTurn:'LT150'});
  await expect.poll(()=>page.evaluate(token)).not.toBe(currentToken);
  expect(await page.evaluate(()=>g.round)).toBe(1);
  expect(await page.evaluate(inspired)).toBe(true);
  if(room.online)await page.evaluate(()=>ascRoomTurn33618.end());
  else await page.locator('#pass32521').click();
  await expect.poll(()=>page.evaluate(inspired)).toBe(false);
  expect(await page.evaluate(attack)).toBe(baseAttack);
  if(room.online){
   await expect.poll(()=>room.pages[1].evaluate(inspired)).toBe(false);
   const saved=await canonical(page);
   expect(saved.heroRuntimeStates.Rowan.statusDurations33628?.Inspired).toBeUndefined();
  }
  expect(room.errors).toEqual([]);
 }finally{if(room)await room.close();await server.close()}
});

test('First Reveal Inspired: placement grants Inspired when Explore spends the final room Action',async({browser})=>{
 const server=await isolatedServer();let room;
 try{
  room=await setup(browser,server,'online two clients','inspiredReveal:L130:rest');
  const [page]=room.pages;
  expect(await page.evaluate(()=>restHero33621('Rowan'))).toMatchObject({cost:2});
  await expect.poll(()=>page.evaluate(()=>heroActionCount('Rowan'))).toBe(1);
  await page.locator('#explore').click();
  await page.waitForFunction(()=>pLoc?.id==='L130');
  await page.locator('#placements button').first().click();
  await page.waitForFunction(()=>ascRoomTurn33618.state()?.passed?.Rowan===true);
  const saved=await canonical(page);
  const grant=saved.heroRuntimeStates.Rowan.statusDurations33628?.Inspired?.sources;
  expect(grant).toContainEqual(expect.objectContaining({source:'locationReveal:L130',appliedToken:saved.heroRuntimeStates.Rowan.statusActivation33627.end}));
  for(const peer of room.pages)await expect.poll(()=>peer.evaluate(()=>ascStatusRules33627.has(runtimeHeroState('Rowan'),'Inspired'))).toBe(true);
  expect(room.errors).toEqual([]);
 }finally{if(room)await room.close();await server.close()}
});

async function setup(browser,server,mode,kind){
 const contexts=[],pages=[],errors=[],online=mode!=='offline solo',count=mode==='online two clients'?2:1,code=`AR33627${Date.now()}${Math.floor(Math.random()*10000)}`;
 try{
  for(let i=0;i<count;i++){const c=await browser.newContext();contexts.push(c);const p=await c.newPage();pages.push(p);await open(p,server.url,errors)}
  await pages[0].evaluate(({source,kind,online,code})=>{
   const before=init;init=function(){const r=before.apply(this,arguments);(0,eval)('('+source+')')(kind);render();return r};
   const quest={L057:'Q013',L073:'Q015',L104:'Q028',L150:'Q043'}[kind.split(':')[1]]||'Q003';
   init(quest,['Rowan']);lobbySetMultiplayerControls(online?'remote':'local',code,'Rowan');lobbyClose();if(online){mpFreshNewGame32529=true;mpConnect()}
  },{source:fixture.toString(),kind,online,code});
  if(online){
   await pages[0].waitForFunction(()=>mpJoinReady&&mpSocket?.readyState===WebSocket.OPEN&&ascendancePartyLobby32759().players.some(p=>p.hero==='Rowan'));
   if(count===2){await pages[1].evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Aldric');mpConnect()},code);await pages[1].waitForFunction(()=>mpJoinReady&&mpSocket?.readyState===WebSocket.OPEN&&ascendancePartyLobby32759().players.some(p=>p.hero==='Aldric'))}
   for(const p of pages)await p.evaluate(()=>mpSend('LOBBY_READY',{ready:true}));
   await expect.poll(()=>pages[0].evaluate(()=>ascendancePartyLobby32759().players.filter(p=>p.ready).length)).toBe(count);
   await pages[0].evaluate(()=>partyStart32716());for(const p of pages)await p.waitForFunction(()=>document.body.dataset.ascAdventureActive==='1'&&ascRoomTurn33618.state()?.phase==='Hero Phase');
   await pages[0].evaluate(()=>ascRoomTurn33618.claim());await pages[0].waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Rowan');
  }
  for(const p of pages)await p.evaluate(()=>{armoryPackets=[];ascDebug3271.events=[]});
  return {contexts,pages,errors,online,code,close:()=>Promise.allSettled(contexts.map(c=>c.close()))};
 }catch(e){await Promise.allSettled(contexts.map(c=>c.close()));throw e}
}
async function canonical(page){
 const at=await page.evaluate(()=>{const n=armoryPackets.length;mpSend('REQUEST_STATE',{});return n});
 await page.waitForFunction(at=>armoryPackets.slice(at).some(m=>m.type==='ROOM_STATE'),at);
 return page.evaluate(at=>armoryPackets.slice(at).find(m=>m.type==='ROOM_STATE').data.game,at);
}
function summary(game){return {key:game.partyQuestItems.includes('LT118'),returned:game.lootDeck.filter(id=>id==='LT118').length,opened:!!game.campaign.q003.armoryOpened3304,equipment:(game.inventory.Rowan||[]).filter(x=>x.kind==='equipment'&&x.id==='EQ001').reduce((n,x)=>n+Number(x.qty||0),0),remaining:(game.equipmentDecks.Common||[]).filter(id=>id==='EQ001').length}}
async function rejoin(room,server){
 await room.pages[0].close();const page=await room.contexts[0].newPage();room.pages[0]=page;await open(page,server.url,room.errors);
 await page.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Rowan');mpConnect()},room.code);
 await page.waitForFunction(()=>mpJoinReady&&mpSocket?.readyState===WebSocket.OPEN&&document.body.dataset.ascAdventureActive==='1');return page;
}
for(const mode of ['offline solo','online two clients'])test(`Q003 Beacon Crystal: ${mode}, pay, earn, then clear the Watchtower and restore the save`,async({browser},info)=>{
 test.setTimeout(75000);const server=await isolatedServer();let room;
 const summary=()=>({
  actions:heroActionCount('Rowan'),lit:g.campaign.q003.beaconLit,receipt:g.campaign.q003.beaconReceipt1061,
  status:g.campaign.questStatus.Q003,crystals:g.partyQuestItems.filter(id=>id==='LT126').length,
  defenders:g.tiles['1,0'].enemies.filter(enemy=>enemy.hp>0).length,
 });
 try{
  room=await setup(browser,server,mode,'beacon');let page=room.pages[0];
  const button=page.locator('#lightBeacon');
  await expect(button).toHaveText('Light Beacon · 2 Actions');await expect(button).toBeEnabled();
  expect(await page.evaluate(summary)).toMatchObject({actions:3,lit:false,status:'Available',crystals:0,defenders:1});
  await button.click();
  await expect.poll(()=>page.evaluate(summary)).toMatchObject({actions:1,lit:true,status:'Available',crystals:1,defenders:1,
   receipt:{hero:'Rowan',tileKey:'1,0',cost:2,crystal:'awarded'}});
  await expect(button).toBeDisabled();
  await page.evaluate(()=>openInventory());await expect(page.locator('#questItemsList')).toContainText('Beacon Crystal');
  await page.evaluate(()=>closeInventory());
  if(room.online){
   await expect.poll(()=>room.pages[1].evaluate(summary)).toMatchObject({lit:true,crystals:1,defenders:1,status:'Available'});
   expect((await canonical(page)).campaign.q003BeaconCrystal1061).toMatchObject({item:'LT126',source:'reserved',cost:2});
  }
  await expect(page.locator('#attack')).toBeEnabled();await page.locator('#attack').click();
  await expect.poll(()=>page.evaluate(summary)).toMatchObject({lit:true,status:'Completed',crystals:1,defenders:0});
  if(room.online){
   page=await rejoin(room,server);
   const saved=await canonical(page);
   expect(saved.campaign.questStatus.Q003).toBe('Completed');expect(saved.partyQuestItems.filter(id=>id==='LT126')).toEqual(['LT126']);
  }else{
   const saved=await page.evaluate(()=>buildSaveFile('Paid Beacon audit'));
   await page.reload();await page.waitForFunction(()=>window.ascLocationQuest33627?.renderBeacon);
   await page.evaluate(save=>applyLoadedSave(save),saved);
  }
  await expect.poll(()=>page.evaluate(summary)).toMatchObject({lit:true,status:'Completed',crystals:1,defenders:0});
  expect(room.errors).toEqual([]);
 }finally{
  if(room)for(const [i,page] of room.pages.entries())if(!page.isClosed())
   await info.attach('beacon-client-'+i,{body:JSON.stringify(await page.evaluate(summary).catch(error=>({error:String(error)}))),contentType:'application/json'});
  await info.attach('isolated-server',{body:server.log(),contentType:'text/plain'});
  if(room)await room.close();await server.close();
 }
});

for(const mode of ['offline solo','online two clients'])test(`CR018 ${mode} Beacon click unlocks Watchtower Longbow while its defender remains`,async({browser},info)=>{
 test.setTimeout(75000);
 const server=await isolatedServer();let room;
 const state=game=>({actions:game.heroRuntimeStates.Rowan.actions,beacon:game.campaign.q003?.beaconLit??false,
  known:window.ascLocationQuestRules33627.watchtowerLongbowUnlocked(game),restored:game.campaign.q003WatchtowerRestoration1061??false,
  quest:game.campaign.questStatus.Q003,crystals:game.partyQuestItems.filter(id=>id==='LT126').length,
  defenders:game.tiles['1,0']?.enemies.filter(enemy=>enemy.hp>0).length??0});
 const view=page=>page.evaluate(fn=>(0,eval)('('+fn+')')(g),state.toString());
 try{
  room=await setup(browser,server,mode,'beacon');let [owner,peer]=room.pages;
  const before=await view(owner);
  expect(before).toEqual({actions:3,beacon:false,known:false,restored:false,quest:'Available',crystals:0,defenders:1});
  const unlock=page=>page.evaluate(()=>recipeUnlockState(
   {id:'CR018',unlock:'Complete Q003 or restore Fallen Watchtower'},'Rowan').ok);
  await expect.poll(()=>unlock(owner)).toBe(false);
  const button=owner.locator('#lightBeacon');
  await expect(button).toHaveText('Light Beacon · 2 Actions');
  await expect(button).toBeEnabled();await button.click();
  const lit={...before,actions:1,beacon:true,known:true,restored:true,crystals:1};
  for(const page of room.pages)await expect.poll(()=>view(page)).toEqual(lit);
  await expect.poll(()=>unlock(owner)).toBe(true);
  if(room.online){
   const canonicalGame=await canonical(owner);
   expect(canonicalGame.campaign).toMatchObject({q003WatchtowerRestoration1061:true,questStatus:{Q003:'Available'}});
   expect(canonicalGame.tiles['1,0'].enemies.filter(enemy=>enemy.hp>0)).toHaveLength(1);
   owner=await rejoin(room,server);
  }else{
   const save=await owner.evaluate(()=>buildSaveFile('Q003 Watchtower Longbow unlock'));
   await owner.reload();await owner.waitForFunction(()=>window.ascLocationQuest33627?.renderBeacon);
   await owner.evaluate(value=>applyLoadedSave(value),save);
  }
  await expect.poll(()=>view(owner)).toEqual(lit);
  await expect.poll(()=>unlock(owner)).toBe(true);
  if(peer)await expect.poll(()=>view(peer)).toEqual(lit);
  expect(room.errors).toEqual([]);
  await info.attach('cr018-paid-beacon-unlock',{contentType:'application/json',body:JSON.stringify({mode,before,lit,reloaded:await view(owner)})});
 }finally{if(room)await room.close();await server.close();}
});

for(const mode of ['offline solo','online one Hero','online two clients'])for(const kind of ['armory','victory'])test(`Q003 armory: ${mode}, ${kind==='victory'?'last Raider completes Quest before opening':'open during active Quest'}`,async({browser},info)=>{
 test.setTimeout(75000);const server=await isolatedServer();let room;const measured={mode,kind};
 try{
  room=await setup(browser,server,mode,kind);let page=room.pages[0];
  expect(await page.evaluate(()=>heroActionCount('Rowan'))).toBe(3);await expect(page.locator('#attack')).toBeEnabled();await page.locator('#attack').click();
  await expect.poll(()=>page.evaluate(()=>g.heroKills3259?.Rowan||0)).toBe(1);
  // A kill line alone cannot prove that the authored, usable Quest Item exists.
  await expect.poll(()=>page.evaluate(()=>g.partyQuestItems.includes('LT118'))).toBe(true);
  expect(await page.evaluate(()=>heroActionCount('Rowan'))).toBe(2);
  if(kind==='victory')await expect.poll(()=>page.evaluate(()=>g.campaign.questStatus.Q003)).toBe('Completed');
  const button=page.locator('#q003Armory3304');await expect(button).toBeVisible();await expect(button).toBeEnabled();
  measured.key=room.online?summary(await canonical(page)):await page.evaluate('('+summary.toString()+')(g)');
  expect(measured.key).toEqual({key:true,returned:0,opened:false,equipment:0,remaining:1});
  // The quest panel must explain that the key is acquired and where it is usable.
  await expect(page.locator('#questObjectivePanel')).toContainText(/Watchtower Vault Key|LT118/);
  await button.click();await expect.poll(()=>page.evaluate(()=>!!g.campaign.q003.armoryOpened3304)).toBe(true);
  measured.local=await page.evaluate('('+summary.toString()+')(g)');expect(measured.local).toEqual({key:false,returned:1,opened:true,equipment:1,remaining:0});
  expect(await page.evaluate(()=>heroActionCount('Rowan'))).toBe(1);
  // The reward is named where the player acts, and the Inventory contains the real item.
  await expect(page.locator('#questObjectivePanel')).toContainText(/EQ001|Shortsword/);
  await page.evaluate(()=>openInventory());await expect(page.locator('#inventoryList')).toContainText('Shortsword');await page.evaluate(()=>document.getElementById('inventoryOverlay').classList.add('hidden'));
  await page.evaluate(()=>q003OpenArmory3304());expect(await page.evaluate('('+summary.toString()+')(g)')).toEqual(measured.local);expect(await page.evaluate(()=>heroActionCount('Rowan'))).toBe(1);
  if(room.online){
   await expect.poll(async()=>summary(await canonical(page))).toEqual(measured.local);
   for(const peer of room.pages)await expect.poll(()=>peer.evaluate('('+summary.toString()+')(g)')).toEqual(measured.local);
   page=await rejoin(room,server);measured.rejoined=summary(await canonical(page));expect(measured.rejoined).toEqual(measured.local);expect(await page.evaluate(()=>heroActionCount('Rowan'))).toBe(1);
   await expect(page.locator('#questObjectivePanel')).toContainText(/EQ001|Shortsword/);
  }
  expect(room.errors).toEqual([]);
 }finally{
  await info.attach('reveal-armory-measurement',{body:JSON.stringify(measured),contentType:'application/json'});
  if(room)for(const [i,p]of room.pages.entries())if(!p.isClosed())await info.attach('reveal-armory-client-'+i,{body:JSON.stringify(await p.evaluate(()=>({quest:g.campaign?.q003,status:g.campaign?.questStatus?.Q003,items:g.partyQuestItems,inventory:g.inventory?.Rowan,turn:ascRoomTurn33618.state(),packets:armoryPackets.slice(-35).map(m=>({type:m.type,reason:m.data?.reason})),debug:ascDebug3271.events.slice(-60)})).catch(e=>({error:String(e)}))),contentType:'application/json'});
  await info.attach('isolated-server',{body:server.log(),contentType:'text/plain'});if(room)await room.close();await server.close();
 }
});

for(const mode of ['offline solo','online two clients'])test(`First Reveal: ${mode}, actual Gold reward remains once after both Heroes enter, re-enter and reconnect`,async({browser},info)=>{
 test.setTimeout(75000);const server=await isolatedServer();let room;const measured={mode};
 try{
  room=await setup(browser,server,mode,'reveal');let page=room.pages[0];measured.before=await page.evaluate(()=>Number(g.gold||0));
  await page.locator('#explore').click();await page.waitForFunction(()=>pLoc?.id==='L006');await page.locator('#placements button').first().click();
  await page.waitForFunction(()=>!pLoc&&Object.values(g.tiles).some(t=>t.id==='L006'&&t.revealResolved));
  const after=measured.before+10;await expect.poll(()=>page.evaluate(()=>g.gold)).toBe(after);
  await page.evaluate(()=>{const [k,t]=Object.entries(g.tiles).find(([,t])=>t.id==='L006'),[x,y]=k.split(',').map(Number);for(const h of partyHeroes()){enterHeroLocation(h,x,y,'First Reveal audit');enterHeroLocation(h,0,0,'First Reveal audit return');enterHeroLocation(h,x,y,'First Reveal audit re-entry')}render()});
  expect(await page.evaluate(()=>g.gold)).toBe(after);
  if(room.online){
   const saved=await canonical(page),tile=Object.values(saved.tiles).find(t=>t.id==='L006');expect(saved.gold).toBe(after);expect(tile.revealResolved).toBe(true);
   for(const peer of room.pages)await expect.poll(()=>peer.evaluate(()=>({gold:g.gold,revealed:!!Object.values(g.tiles).find(t=>t.id==='L006')?.revealResolved}))).toEqual({gold:after,revealed:true});
   page=await rejoin(room,server);expect((await canonical(page)).gold).toBe(after);expect(await page.evaluate(()=>Object.values(g.tiles).find(t=>t.id==='L006').revealResolved)).toBe(true);
   await page.evaluate(()=>{const [k]=Object.entries(g.tiles).find(([,t])=>t.id==='L006'),[x,y]=k.split(',').map(Number);enterHeroLocation('Rowan',x,y,'Restored entry');render()});
   expect((await canonical(page)).gold).toBe(after);
  }
  measured.after=after;expect(room.errors).toEqual([]);
 }finally{await info.attach('first-reveal-measurement',{body:JSON.stringify(measured),contentType:'application/json'});await info.attach('isolated-server',{body:server.log(),contentType:'text/plain'});if(room)await room.close();await server.close()}
});

for(const source of [
 {id:'L057',title:'Washed Ashore',mode:'offline solo',button:'Recover 1 Health',hp:1,supply:0},
 {id:'L073',title:'Resupply',mode:'online two clients',button:'Gain 1 Supply',hp:0,supply:1,arrival:'L069'},
 {id:'L104',title:'Prepared Refuge',mode:'offline solo',button:'Recover 1 Health',hp:1,supply:0,optional:true,arrival:'L101'},
 {id:'L150',title:'Living Shelter',mode:'online two clients',button:'Skip recovery',hp:0,supply:0,optional:true,arrival:'L147',pathMarker:true},
])test(`${source.title}: ${source.mode} resumes the named Reveal reward after restoring play`,async({browser},info)=>{
 test.setTimeout(75000);
 const server=await isolatedServer(),native=[];let room;
 const show=page=>{
  page.removeAllListeners('dialog');
  page.on('dialog',async dialog=>{native.push(dialog.message());await dialog.dismiss();});
  return page.getByRole('dialog',{name:source.title,exact:true});
 };
 const state=id=>{
  const [tileKey,tile]=Object.entries(g.tiles).find(([,candidate])=>candidate.id===id)||[];
  return {tileKey,hp:runtimeHeroState('Rowan').hp,supply:ascPartyResources1058.balances(g).supply,
   location:heroPos('Rowan'),actions:heroActionCount('Rowan'),receipt:tile?.firstReveal33627||null,
   pathMarker:g.campaign.c34Quest?.objectives?.['L150#0']||null};
 };
 try{
  room=await setup(browser,server,source.mode,`revealRecovery:${source.id}`);
  let [owner,peer]=room.pages,picker=show(owner);
  if(peer)show(peer);
  else await owner.evaluate(()=>{runtimeHeroState('Rowan').actions=2;render();});
  if(source.arrival){
   const arrival=owner.locator(`#firstVisitDialog1061[data-first-visit-feature1061="${source.arrival}"]`);
   await expect(arrival).toBeVisible();
   await arrival.getByRole('button',{name:/^(Decline this feature|No eligible option — continue)$/}).click();
   await expect(arrival).toBeHidden();
  }
  const before=await owner.evaluate(state,source.id);
  expect(before.receipt).toBeNull();
  await owner.locator('#explore').click();
  await owner.waitForFunction(id=>pLoc?.id===id,source.id);
  await owner.locator('#placements button').first().click();
  await expect(picker.getByRole('button',{name:source.optional?'Skip recovery':'Gain 1 Supply',exact:true})).toBeVisible();
  await expect(picker.getByRole('button',{name:'Recover 1 Health',exact:true})).toBeVisible();
  await owner.keyboard.press('Escape');
  await expect(picker).toBeVisible();
  const pending=await owner.evaluate(state,source.id);
  expect(pending).toMatchObject({hp:before.hp,supply:before.supply,location:before.location,receipt:null});
  if(peer){
   await expect(peer.getByRole('dialog',{name:source.title,exact:true})).toHaveCount(0);
   owner=await rejoin(room,server);
  }else{
   const saved=await owner.evaluate(()=>buildSaveFile('Pending Explore Reveal reward'));
   await owner.reload();await owner.waitForFunction(()=>window.ascLocationQuest33627?.renderBeacon);
   await owner.evaluate(value=>applyLoadedSave(value),saved);
  }
  picker=show(owner);
  await expect(picker.getByRole('button',{name:source.button,exact:true})).toBeVisible();
  await picker.getByRole('button',{name:source.button,exact:true}).click();
  const final={hp:before.hp+source.hp,supply:before.supply+source.supply,location:before.location,
   actions:before.actions-1,receipt:{location:source.id,hero:'Rowan',round:1}};
  await expect.poll(()=>owner.evaluate(state,source.id)).toMatchObject(final);
  await expect(picker).toBeHidden();
  if(source.pathMarker){
   expect(pending.pathMarker).toMatchObject({loc:'L150',hp:1,max:1});
   expect((await owner.evaluate(state,source.id)).pathMarker).toEqual(pending.pathMarker);
  }
  if(peer){
   await expect.poll(()=>peer.evaluate(state,source.id)).toMatchObject({hp:final.hp,supply:final.supply,receipt:final.receipt});
   const saved=await canonical(owner);
   expect(saved.tiles[pending.tileKey].firstReveal33627).toEqual(final.receipt);
   expect(saved.heroRuntimeStates.Rowan.hp).toBe(final.hp);
  }
  expect(native).toEqual([]);expect(room.errors).toEqual([]);
  await info.attach('location-recovery-reveal',{contentType:'application/json',body:JSON.stringify({before,pending,after:await owner.evaluate(state,source.id)})});
 }finally{if(room)await room.close();await server.close()}
});
