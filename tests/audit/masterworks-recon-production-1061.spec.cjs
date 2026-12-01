const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
const {tmpdir}=require('node:os');
const path=require('node:path');
const net=require('node:net');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const {poolIds,locations}=require('../../server/masterworks-recon-locations-1061.json');

async function isolatedServer(){
 const dir=fs.mkdtempSync(path.join(tmpdir(),'asc-masterworks-prep-'));
 const port=await new Promise((resolve,reject)=>{
  const listener=net.createServer();listener.on('error',reject);
  listener.listen(0,'127.0.0.1',()=>{const selected=listener.address().port;listener.close(()=>resolve(selected))});
 });
 const url=`http://127.0.0.1:${port}/`;
 const child=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'../..'),env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let output='';for(const stream of [child.stdout,child.stderr])stream.on('data',data=>{output=(output+data).slice(-15000)});
 async function close(){
  if(child.exitCode===null){const ended=once(child,'exit');child.kill('SIGTERM');await ended}
  fs.rmSync(dir,{recursive:true,force:true});
 }
 try{
  await expect.poll(async()=>{
   if(child.exitCode!==null)throw Error(output);
   try{return (await fetch(url+'health')).ok}catch(_){return false}
  },{timeout:15000}).toBe(true);
  return {dir,url,close};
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
async function reconFixture(page){
 return page.evaluate(()=>{
  init('Q001',['Aldric','Lyra']);
  Object.assign(g.campaign,{
   instanceId32537:'production-recon-browser',masterworksDowntime1061:true,masterworksDowntimeAuthority1061:'production-recon-browser',downtime:true,day:2,history:[{quest:'Q001',day:1,outcome:'Completed'}],
   afterQuestExplore32920:{active:false},afterQuestExploreDismissed32920:{Q001:true},
   lastQuestOutcome:{quest:'Q001',day:1,outcome:'Completed'},
  });
  g.campaign.questStatus.Q001='Completed';
  lobbyClose();render();
  const save=serializableGameState();
  save.adventureStarted32723=true;save.game.adventureStarted32723=true;
  return save;
 });
}

test('authored Reconnaissance source matches both production early Quest builders',async({browser})=>{
 const server=await isolatedServer(),context=await browser.newContext();
 try{
  const page=await context.newPage();await load(page,server);
  for(const quest of ['Q002','Q003']){
   const actual=await page.evaluate(quest=>{
    init(quest,['Aldric','Lyra']);render();
    return {pool:[...g.pool].sort((a,b)=>a.id.localeCompare(b.id)),start:g.tiles['0,0']};
   },quest);
   expect(actual).toEqual({pool:authoredRecon.poolIds[quest].map(id=>authoredRecon.locations[id]),start:authoredRecon.locations.L000});
  }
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
