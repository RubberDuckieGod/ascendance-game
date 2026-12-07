const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
const {tmpdir}=require('node:os');
const path=require('node:path');
const net=require('node:net');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const {poolIds,locations}=require('../../server/masterworks-recon-locations-1061.json');

async function isolatedServer({fixedReconOrder=false,legacyReconPool=false,existingDir,existingPort}={}){
 const dir=existingDir||fs.mkdtempSync(path.join(tmpdir(),'asc-masterworks-prep-'));
 const port=existingPort??await new Promise((resolve,reject)=>{
  const listener=net.createServer();listener.on('error',reject);
  listener.listen(0,'127.0.0.1',()=>{const selected=listener.address().port;listener.close(()=>resolve(selected))});
 });
 const url=`http://127.0.0.1:${port}/`;
 const args=['server.js'];
 if(fixedReconOrder){
  const seed=path.join(dir,'recon-order.cjs');
  // Keep this authored inspection order and make an accidental reshuffle observable.
  fs.writeFileSync(seed,`const crypto=require('node:crypto');
const randomInt=crypto.randomInt;
crypto.randomInt=(...args)=>new Error().stack.includes('at shuffledPoolIds')?args[0]-1:randomInt(...args);
const random=Math.random;
Math.random=()=>new Error().stack.includes('at shuffleCopy')?0:random();
`);
  args.unshift('--require',seed);
 }
 // Test-only historical catalogue: the running server issues the genuine
 // reservation, signature, owner claim and receipt; no saved fields are forged.
 if(legacyReconPool){
  const seed=path.join(dir,'legacy-q003-catalog.cjs');
  const catalogue=path.resolve(__dirname,'../../server/masterworks-recon-locations-1061.json');
  fs.writeFileSync(seed,"const catalogue=require("+JSON.stringify(catalogue)+");catalogue.poolIds.Q003=catalogue.poolIds.Q003.filter(id=>id!=='L049');");
  args.unshift('--require',seed);
 }
 const child=spawn(process.execPath,args,{cwd:path.resolve(__dirname,'../..'),env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let output='';for(const stream of [child.stdout,child.stderr])stream.on('data',data=>{output=(output+data).slice(-15000)});
 async function close({preserve=false}={}){
  if(child.exitCode===null&&child.signalCode===null){const ended=once(child,'exit');child.kill('SIGTERM');await ended}
  if(!preserve)fs.rmSync(dir,{recursive:true,force:true});
 }
 try{
  await expect.poll(async()=>{
   if(child.exitCode!==null)throw Error(output);
   try{return (await fetch(url+'health')).ok}catch(_){return false}
  },{timeout:15000}).toBe(true);
  return {dir,url,port,close};
 }catch(error){await close();throw error}
}

async function load(page,server){
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready()&&window.ascMasterworksRecon1061);
}

async function join(page,code,hero){
 await page.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpFreshNewGame32529=false;mpConnect()},{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpSocket?.readyState===WebSocket.OPEN&&document.body.dataset.ascAdventureActive==='1'&&ascMasterworksDowntimeCapability1061.enabled(g));
}

const authoredRecon=require('../../server/masterworks-recon-locations-1061.json');
const reconPanel=page=>page.locator('#questTransition [data-masterworks-recon]');
async function beginQuest(page,quest){
 await page.locator('#questTransition').getByRole('button',{name:new RegExp(`^Begin ${quest}`)}).click();
 await page.locator('#questNarrativeBegin3341').click();
}
async function reconFixture(page,outcome='Completed',quest='Q001'){
 return page.evaluate(({outcome,quest})=>{
  init(quest,['Aldric','Lyra']);
  const event=quest==='Q004'?'WE002':'WE001',last={quest,day:1,outcome};
  Object.assign(g.campaign,{
   instanceId32537:'production-recon-browser',masterworksDowntime1061:true,masterworksDowntimeAuthority1061:'production-recon-browser',activeEvent:event,downtime:true,day:2,history:[{...last,event}],
   afterQuestExplore32920:{active:false},afterQuestExploreDismissed32920:{[quest]:true},
   lastQuestOutcome:last,
  });
  g.campaign.questStatus[quest]=outcome==='Completed'?'Completed':'Available';
  if(outcome!=='Completed')g.tiles['0,0'].enemies=[];
  lobbyClose();render();
  const save=serializableGameState();
  save.adventureStarted32723=true;save.game.adventureStarted32723=true;
  return save;
 },{outcome,quest});
}

test('authored Reconnaissance source matches the production early Quest builders',async({browser})=>{
 const server=await isolatedServer(),context=await browser.newContext();
 try{
  const page=await context.newPage();await load(page,server);
  for(const quest of ['Q001','Q002','Q003','Q005']){
   const actual=await page.evaluate(quest=>{
    init(quest,['Aldric','Lyra']);render();
    const start=structuredClone(g.tiles['0,0']);
    if(quest==='Q001')start.enemies=[];
    return {pool:[...g.pool].sort((a,b)=>a.id.localeCompare(b.id)),start};
   },quest);
   expect(actual).toEqual({pool:authoredRecon.poolIds[quest].map(id=>authoredRecon.locations[id]),start:authoredRecon.locations.L000});
  }
 }finally{await context.close();await server.close()}
});

test('Masterworks solo Reconnaissance reorders a Q001 retry without replacing its opening Enemies',async({browser})=>{
 test.slow();
 const server=await isolatedServer(),context=await browser.newContext();
 try{
  const page=await context.newPage();await load(page,server);await reconFixture(page,'Failed');
  const panel=reconPanel(page);
  await panel.getByRole('button',{name:'Inspect Q001'}).click();
  await expect(panel).toContainText('Private preview for Q001');
  const offer=await page.evaluate(()=>g.campaign[ascMasterworksRecon1061.key]);
  expect(offer.tiles.map(tile=>tile.id)).not.toContain('L006');
  await beginQuest(page,'Q001');
  expect(await page.evaluate(()=>({downtime:g.campaign.downtime,day:g.campaign.day,enemies:g.tiles['0,0'].enemies})))
   .toEqual({downtime:true,day:2,enemies:[]});
  await panel.getByRole('button',{name:'Swap order'}).click();
  await expect(panel).toContainText('Location order confirmed.');
  await beginQuest(page,'Q001');
  await expect(panel).toBeHidden();
  const actual=await page.evaluate(()=>({quest:g.campaign.currentQuest,day:g.campaign.day,round:g.round,
   pool:g.pool.map(tile=>tile.id),consumed:g.campaign[ascMasterworksRecon1061.key].consumed,
   enemies:g.tiles['0,0'].enemies.map(({type,hp})=>({type,hp}))}));
  const expected=offer.privateSetup.pool.map(tile=>tile.id),[i,j]=offer.indices,lookout=expected.indexOf('L006');
  [expected[i],expected[j]]=[expected[j],expected[i]];
  expect(actual).toEqual({quest:'Q001',day:2,round:1,pool:expected,consumed:true,enemies:[{type:'Raider',hp:6},{type:'Archer',hp:5}]});
  expect(actual.pool[lookout]).toBe('L006');
 }finally{await context.close();await server.close()}
});

test('Masterworks room settles a Q001 Reconnaissance retry with the native Stonebrook enemies',async({browser})=>{
 test.slow();
 const server=await isolatedServer(),contextA=await browser.newContext(),contextB=await browser.newContext();
 const code=`MWRECONQ001${Date.now()}`;
 try{
  const a=await contextA.newPage(),b=await contextB.newPage();await Promise.all([load(a,server),load(b,server)]);
  const save=await reconFixture(a,'Retreated'),file=path.join(server.dir,code+'.json');
  fs.writeFileSync(file,JSON.stringify({room:code,state:save}));
  await join(a,code,'Aldric');await join(b,code,'Lyra');
  const persisted=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  await reconPanel(a).getByRole('button',{name:'Inspect Q001'}).click();
  await expect(reconPanel(a)).toContainText('Private preview for Q001');
  await expect(reconPanel(b)).toContainText('Reconnaissance is reserved for Q001.');
  expect(await b.evaluate(()=>Object.hasOwn(g.campaign,ascMasterworksRecon1061.key))).toBe(false);
  const offer=persisted().campaign.masterworksReconnaissance1061;
  expect(offer.tiles.map(tile=>tile.id)).not.toContain('L006');
  expect(persisted().tiles['0,0'].enemies).toEqual([]);
  await reconPanel(a).getByRole('button',{name:'Swap order'}).click();
  await expect(reconPanel(a)).toContainText('Location order confirmed.');
  await beginQuest(a,'Q001');
  await expect.poll(()=>persisted().campaign.downtime).toBe(false);
  const expected=[...offer.privateSetup.poolIds],[i,j]=offer.indices,lookout=expected.indexOf('L006');
  [expected[i],expected[j]]=[expected[j],expected[i]];
  const game=persisted();
  expect(game.pool.map(tile=>tile.id)).toEqual(expected);
  expect(game.pool[lookout].id).toBe('L006');
  expect(game.campaign.day).toBe(2);expect(game.round).toBe(1);
  expect(game.campaign.masterworksReconnaissance1061).toMatchObject({quest:'Q001',consumed:true});
  const enemies=[{type:'Raider',hp:6},{type:'Archer',hp:5}];
  expect({...game.tiles['0,0'],enemies:[]}).toEqual(authoredRecon.starts.Q001);
  expect(game.tiles['0,0'].enemies.map(({type,hp})=>({type,hp}))).toEqual(enemies);
  for(const page of [a,b])await expect.poll(()=>page.evaluate(()=>({downtime:g.campaign.downtime,pool:g.pool.map(tile=>tile.id),
   enemies:g.tiles['0,0'].enemies.map(({type,hp})=>({type,hp})),privateRecord:Object.hasOwn(g.campaign,ascMasterworksRecon1061.key)})))
   .toEqual({downtime:false,pool:expected,enemies,privateRecord:false});
 }finally{await contextA.close();await contextB.close();await server.close()}
});

for(const online of [false,true])test(`Masterworks ${online?'room':'solo'} Reconnaissance reorders Q005 around the fixed War Camp`,async({browser})=>{
 test.slow();
 const server=await isolatedServer(),context=await browser.newContext(),code=`MWRECONQ005${Date.now()}`;
 try{
  const page=await context.newPage();await load(page,server);
  const save=await reconFixture(page,'Completed','Q004'),file=path.join(server.dir,code+'.json');
  if(online){
   fs.writeFileSync(file,JSON.stringify({room:code,state:save}));
   await join(page,code,'Aldric');
  }
  const read=async()=>online?JSON.parse(fs.readFileSync(file,'utf8')).state.game:page.evaluate(()=>g);
  const panel=reconPanel(page);
  await expect(panel.getByRole('button',{name:'Inspect Q006'})).toHaveCount(0);
  await panel.getByRole('button',{name:'Inspect Q005'}).click();
  await expect(panel).toContainText('Private preview for Q005');
  const reserved=(await read()).campaign.masterworksReconnaissance1061;
  const order=online?reserved.privateSetup.poolIds.slice():reserved.privateSetup.pool.map(tile=>tile.id);
  const [i,j]=reserved.indices,camp=order.indexOf('L019');
  expect([...order].sort()).toEqual(authoredRecon.poolIds.Q005);
  expect(reserved.tiles.map(tile=>tile.id)).not.toContain('L019');
  expect(camp).toBeGreaterThanOrEqual(0);
  await panel.getByRole('button',{name:'Swap order'}).click();
  await expect(panel).toContainText('Location order confirmed.');
  await beginQuest(page,'Q005');
  await expect.poll(async()=>(await read()).campaign.downtime).toBe(false);
  [order[i],order[j]]=[order[j],order[i]];
  const game=await read();
  expect(game.campaign.currentQuest).toBe('Q005');
  expect(game.campaign.day).toBe(2);expect(game.round).toBe(1);
  expect(game.campaign.genericQuest).toEqual({id:'Q005',resolved:false,revealed:{},counters:{},flags:{}});
  expect(game.tiles['0,0'].enemies).toEqual([]);
  expect(game.pool.map(tile=>tile.id)).toEqual(order);
  expect(game.pool[camp].id).toBe('L019');
  expect(game.campaign.masterworksReconnaissance1061).toMatchObject({quest:'Q005',consumed:true});
 }finally{await context.close();await server.close()}
});

test('Masterworks solo Reconnaissance previews and applies the reserved swap to the next Quest',async({browser})=>{
 test.slow();
 const server=await isolatedServer(),context=await browser.newContext();
 try{
  const page=await context.newPage();await load(page,server);await reconFixture(page);
  const panel=reconPanel(page);
  await panel.getByRole('button',{name:'Inspect Q003'}).click();
  await expect(panel).toContainText('Private preview for Q003');
  const offer=await page.evaluate(()=>g.campaign[ascMasterworksRecon1061.key]);
  expect(offer.tiles.map(tile=>tile.id)).not.toContain('L049');
  expect(offer.privateSetup.pool.filter(tile=>tile.id==='L049')).toHaveLength(1);
  await beginQuest(page,'Q003');
  expect(await page.evaluate(()=>g.campaign.downtime)).toBe(true);
  await panel.getByRole('button',{name:'Swap order'}).click();
  await expect(panel).toContainText('Location order confirmed.');
  await beginQuest(page,'Q003');
  await expect(panel).toBeHidden();
  const actual=await page.evaluate(()=>({quest:g.campaign.currentQuest,pool:g.pool.map(tile=>tile.id),consumed:g.campaign[ascMasterworksRecon1061.key].consumed}));
  const expected=offer.privateSetup.pool.map(tile=>tile.id),[i,j]=offer.indices;
  [expected[i],expected[j]]=[expected[j],expected[i]];
  expect(actual).toEqual({quest:'Q003',pool:expected,consumed:true});
 }finally{await context.close();await server.close()}
});

test('Masterworks room shows its remote Reconnaissance only to the authenticated player',async({browser})=>{
 test.slow();
 const server=await isolatedServer(),contextA=await browser.newContext(),contextB=await browser.newContext();
 const code=`MWRECON${Date.now()}`;
 try{
  const a=await contextA.newPage(),b=await contextB.newPage();await load(a,server);await load(b,server);
  const save=await reconFixture(a);
  fs.writeFileSync(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state:save}));
  await join(a,code,'Aldric');await join(b,code,'Lyra');
  const file=path.join(server.dir,code+'.json');
  const original=await b.evaluate(()=>g.pool.map(tile=>tile.id));
  await reconPanel(a).getByRole('button',{name:'Inspect Q002'}).click();
  await expect(reconPanel(a)).toContainText('Private preview for Q002');
  await expect(reconPanel(b)).toContainText('Reconnaissance is reserved for Q002.');
  await expect(reconPanel(b).getByRole('button',{name:'Swap order'})).toHaveCount(0);
  expect(await b.evaluate(()=>Object.hasOwn(g.campaign,ascMasterworksRecon1061.key))).toBe(false);
  expect(await b.evaluate(()=>g.pool.map(tile=>tile.id))).toEqual(original);
  const reserved=JSON.parse(fs.readFileSync(file,'utf8')).state.game.campaign.masterworksReconnaissance1061;
  const inspected=await reconPanel(a).locator('p').allTextContents();
  await a.close();const fresh=await contextA.newPage();await load(fresh,server);await join(fresh,code,'Aldric');
  const reopen=reconPanel(fresh).getByRole('button',{name:'View private preview for Q002'});
  await expect(reopen).toBeEnabled();
  await reopen.click();
  await expect(reconPanel(fresh)).toContainText('Private preview for Q002');
  expect(await reconPanel(fresh).locator('p').allTextContents()).toEqual(inspected);
  await reconPanel(fresh).getByRole('button',{name:'Swap order'}).click();
  await expect(reconPanel(fresh)).toContainText('Location order confirmed.');
  const host=await b.evaluate(()=>window.ascendancePartyLobby32759?.().players.find(player=>player.hero==='Lyra')?.isHost)?b:fresh;
  await beginQuest(host,'Q002');
  for(const page of [fresh,b])await expect.poll(()=>page.evaluate(()=>({quest:g.campaign.currentQuest,downtime:g.campaign.downtime}))).toEqual({quest:'Q002',downtime:false});
  const actual=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  const expected=[...reserved.privateSetup.poolIds],[i,j]=reserved.indices;
  [expected[i],expected[j]]=[expected[j],expected[i]];
  expect(actual.pool.map(tile=>tile.id)).toEqual(expected);
  expect(actual.campaign.masterworksReconnaissance1061).toMatchObject({quest:'Q002',consumed:true});
  for(const page of [fresh,b])expect(await page.evaluate(()=>({pool:g.pool.map(tile=>tile.id),privateRecord:Object.hasOwn(g.campaign,ascMasterworksRecon1061.key)}))).toEqual({pool:expected,privateRecord:false});
 }finally{await contextA.close();await contextB.close();await server.close()}
});

test('Masterworks room uses both confirmed Reconnaissance cards in successive no-skip Explores',async({browser})=>{
 test.slow();
 const server=await isolatedServer({fixedReconOrder:true}),context=await browser.newContext(),code=`MWRECONORDER${Date.now()}`;
 try{
  const page=await context.newPage();
  page.on('dialog',dialog=>dialog.dismiss());
  await load(page,server);
  const save=await reconFixture(page),file=path.join(server.dir,code+'.json');
  fs.writeFileSync(file,JSON.stringify({room:code,state:save}));
  await join(page,code,'Aldric');
  const persisted=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game,panel=reconPanel(page);
  await panel.getByRole('button',{name:'Inspect Q002'}).click();
  await expect(panel).toContainText('Private preview for Q002');
  const reserved=persisted().campaign.masterworksReconnaissance1061;
  expect(reserved.indices).toEqual([0,1]);
  expect(reserved.tiles.map(tile=>tile.id)).toEqual(['L001','L003']);
  await panel.getByRole('button',{name:'Swap order'}).click();
  await expect(panel).toContainText('Location order confirmed.');
  await beginQuest(page,'Q002');
  const order=reserved.privateSetup.poolIds.slice();
  [order[0],order[1]]=[order[1],order[0]];
  await expect.poll(()=>persisted().pool.map(tile=>tile.id)).toEqual(order);
  await page.evaluate(()=>ascRoomTurn33618.claim());
  await page.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  await page.locator('#explore').click();
  await page.waitForFunction(first=>pLoc?.id===first,order[0]);
  expect(await page.evaluate(()=>skipLoc.length)).toBe(0);
  await page.locator('#placements button').first().click();
  await page.waitForFunction(first=>!pLoc&&Object.values(g.tiles).some(tile=>tile.id===first),order[0]);
  expect(persisted().pool.map(tile=>tile.id)).toEqual(order.slice(1));
  await page.locator('#explore').click();
  await page.waitForFunction(second=>pLoc?.id===second,order[1]);
  expect(await page.evaluate(()=>skipLoc.length)).toBe(0);
 }finally{await context.close();await server.close()}
});

test('Q003 room Reconnaissance retains the Ancient Portal and protects the reserved preview',async({browser})=>{
 test.slow();
 const server=await isolatedServer({fixedReconOrder:true}),context=await browser.newContext(),code=`MWRECONPORTAL${Date.now()}`;
 try{
  const page=await context.newPage();await load(page,server);
  const save=await reconFixture(page),file=path.join(server.dir,code+'.json');
  fs.writeFileSync(file,JSON.stringify({room:code,state:save}));
  await join(page,code,'Aldric');
  const persisted=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  const setup=require('../../server/masterworks-recon-setup-1061.js');
  const oldIds=authoredRecon.poolIds.Q003.filter(id=>id!=='L049');
  expect(setup.samePool('Q003',oldIds)).toBe(false);
  const legacy=setup.build(persisted(),'Q003',{setupId:'legacy-portal',poolIds:oldIds});
  expect(legacy.error).toBeUndefined();
  expect(legacy.setup.pool.map(tile=>tile.id)).toEqual(oldIds);
  expect(legacy.legacyPortal.id).toBe('L049');
  expect(setup.build(persisted(),'Q003',{setupId:'forged',poolIds:oldIds.slice(1)}).error).toBeTruthy();
  const panel=reconPanel(page);
  await panel.getByRole('button',{name:'Inspect Q003'}).click();
  await expect(panel).toContainText('Private preview for Q003');
  const reserved=persisted().campaign.masterworksReconnaissance1061;
  expect(reserved.tiles.map(tile=>tile.id)).not.toContain('L049');
  expect(reserved.privateSetup.poolIds.filter(id=>id==='L049')).toHaveLength(1);
  await panel.getByRole('button',{name:'Swap order'}).click();
  await expect(panel).toContainText('Location order confirmed.');
  await beginQuest(page,'Q003');
  const order=reserved.privateSetup.poolIds.slice(),[i,k]=reserved.indices;
  [order[i],order[k]]=[order[k],order[i]];
  await expect.poll(()=>persisted().pool.map(tile=>tile.id)).toEqual(order);
  expect(persisted().campaign.masterworksReconnaissance1061).toMatchObject({quest:'Q003',consumed:true});
 }finally{await context.close();await server.close()}
});

test('Q003 room restores a signed eight-card reservation across restart and appends exactly one Ancient Portal',async({browser})=>{
 test.slow();
 let server=await isolatedServer({fixedReconOrder:true,legacyReconPool:true});
 const contextA=await browser.newContext(),contextB=await browser.newContext(),code='MWRECONLEGACY'+Date.now();
 const file=path.join(server.dir,code+'.json');
 const persisted=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 const record=()=>persisted().campaign.masterworksReconnaissance1061;
 try{
  let a=await contextA.newPage(),b=await contextB.newPage();
  await load(a,server);await load(b,server);
  const save=await reconFixture(a);
  fs.writeFileSync(file,JSON.stringify({room:code,state:save}));
  await join(a,code,'Aldric');await join(b,code,'Lyra');
  await reconPanel(a).getByRole('button',{name:'Inspect Q003'}).click();
  await expect(reconPanel(a)).toContainText('Private preview for Q003');
  await expect(reconPanel(b)).toContainText('Reconnaissance is reserved for Q003.');
  expect(await b.evaluate(()=>Object.hasOwn(g.campaign,ascMasterworksRecon1061.key))).toBe(false);
  const reservation=record();
  expect(reservation.privateSetup.poolIds).toEqual(authoredRecon.poolIds.Q003.filter(id=>id!=='L049'));
  expect(reservation.signature).toBeTruthy();
  expect(reservation.ownerClaim).toBeTruthy();
  await reconPanel(a).getByRole('button',{name:'Swap order'}).click();
  await expect(reconPanel(a)).toContainText('Location order confirmed.');
  const confirmed=record();
  expect(confirmed.order).toBe('swap');
  expect(confirmed.signature).toBe(reservation.signature);
  const expected=confirmed.privateSetup.poolIds.slice(),[i,j]=confirmed.indices;
  [expected[i],expected[j]]=[expected[j],expected[i]];
  expected.push('L049');
  const {dir,port}=server;
  await a.close();await b.close();
  await server.close({preserve:true});
  server=await isolatedServer({existingDir:dir,existingPort:port});
  a=await contextA.newPage();b=await contextB.newPage();
  await load(a,server);await load(b,server);
  await join(a,code,'Aldric');await join(b,code,'Lyra');
  expect(record()).toEqual(confirmed);
  await expect(reconPanel(b)).toContainText('Reconnaissance is reserved for Q003.');
  expect(await b.evaluate(()=>Object.hasOwn(g.campaign,ascMasterworksRecon1061.key))).toBe(false);
  const reopen=reconPanel(a).getByRole('button',{name:'View private preview for Q003'});
  await expect(reopen).toBeEnabled();
  await reopen.click();
  await expect(reconPanel(a)).toContainText('Location order confirmed.');
  expect(record()).toEqual(confirmed);
  const host=await b.evaluate(()=>window.ascendancePartyLobby32759?.().players.find(player=>player.hero==='Lyra')?.isHost)?b:a;
  await beginQuest(host,'Q003');
  await expect.poll(()=>persisted().pool.map(tile=>tile.id)).toEqual(expected);
  expect(record()).toMatchObject({quest:'Q003',consumed:true,token:confirmed.token,scope:confirmed.scope});
  for(const page of [a,b])await expect.poll(()=>page.evaluate(()=>({quest:g.campaign.currentQuest,downtime:g.campaign.downtime,privateRecord:Object.hasOwn(g.campaign,ascMasterworksRecon1061.key)})))
   .toEqual({quest:'Q003',downtime:false,privateRecord:false});
  // Rejoining cannot append another Portal or apply the reserved swap twice.
  await a.close();
  a=await contextA.newPage();await load(a,server);await join(a,code,'Aldric');
  expect(persisted().pool.map(tile=>tile.id)).toEqual(expected);
  expect(persisted().pool.filter(tile=>tile.id==='L049')).toHaveLength(1);
  expect(record()).toMatchObject({quest:'Q003',consumed:true});
 }finally{await contextA.close();await contextB.close();await server.close()}
});
