const {test,expect:playwrightExpect}=require('@playwright/test');
const expect=playwrightExpect.configure({timeout:15000});
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),net=require('node:net');
const {spawn}=require('node:child_process'),{once}=require('node:events');
let server;
async function isolatedServer(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-explorers-compass-'));
 const port=await new Promise((resolve,reject)=>{const listener=net.createServer();listener.on('error',reject);listener.listen(0,'127.0.0.1',()=>{const p=listener.address().port;listener.close(()=>resolve(p))})});
 const child=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'../..'),env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});let logs='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',chunk=>logs=(logs+chunk).slice(-18000));
 const url=`http://127.0.0.1:${port}/`;child.on('exit',code=>{if(code)console.error('Isolated Quest server failed:',logs)});
 async function close(){if(child.exitCode===null){const ended=once(child,'exit');child.kill('SIGTERM');await ended}fs.rmSync(dir,{recursive:true,force:true})}
 try{await expect.poll(async()=>{if(child.exitCode!==null)throw Error(logs);try{return(await fetch(url+'health')).ok}catch(_){return false}},{timeout:15000}).toBe(true);return {url,dir,close}}
 catch(error){await close();throw error}
}
test.beforeAll(async()=>{server=await isolatedServer()});test.afterAll(async()=>{await server?.close()});

function prepare(online){
 init('Q003',online?['Aldric','Lyra']:['Aldric']);
 lobbySetMultiplayerControls('local','COMPASS-NATIVE','Aldric');lobbyClose();
 const origin=structuredClone(g.tiles['0,0']);
 if(origin.id!=='L000')throw Error('Expected the authored Stonebrook start.');
 Object.assign(origin,{visited:true,enc:false,enemies:[],searchCount:0});
 g.tiles={'0,0':origin};g.hero={x:0,y:0};if(online)Object.assign(g.lyra,{x:0,y:0});
 g.activeHero='Aldric';g.phase='Hero Phase';g.round=3;g.actions=3;
 g.campaign.instanceId32537='explorers-compass-native';
 // Keep the authored location cards in a deterministic Exploration order.
 const ids=['L001','L017','L003','L002','L043','L049'];
 g.pool=ids.map(id=>{
  const card=g.pool.find(tile=>tile.id===id);if(!card)throw Error('Missing Q003 location '+id);return card;
 });
 const cache=g.searchDeck.find(card=>card.id==='SD001');if(!cache)throw Error('Missing Hidden Cache.');
 g.searchDeck=[cache];g.lootDeck=g.lootDeck.filter(id=>id==='LT136'||id==='LT033');
 if(g.lootDeck.filter(id=>id==='LT136').length!==1)throw Error('Expected the single physical Compass.');
 g.explorationDiscard3304=[];render();
 const save=serializableGameState();save.adventureStarted32723=save.game.adventureStarted32723=true;return save;
}
async function open(page){
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascRenderExplorerCompass1061&&window.ascEnemyRuntime1074?.ready());
}
async function join(page,code,hero){
 await page.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpFreshNewGame32529=false;mpConnect()},{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}
function progress(game=g){
 return {actions:game.actions,round:game.round,held:game.inventory.Aldric.filter(row=>row.id==='LT136').reduce((n,row)=>n+row.qty,0),
  stocked:game.lootDeck.filter(card=>card==='LT136').length,pool:game.pool.map(card=>card.id),discard:game.explorationDiscard3304.map(card=>card.id),
  used:game.relicQuest3304?.compassUsed?.Aldric??null,locations:Object.values(game.tiles).map(card=>card.id).sort()};
}
const compass=page=>page.getByRole('button',{name:'Use Explorer’s Compass',exact:true});
async function search(page){
 await page.locator('#search').click();await page.waitForFunction(()=>pSearch?.card?.id==='SD001');
 await page.locator('#resolveSearch').click();
 await expect.poll(()=>page.evaluate(progress)).toMatchObject({actions:2,held:1,stocked:0});
}
async function explore(page,id){
 await page.locator('#explore').click();await page.waitForFunction(id=>pLoc?.id===id,id);
}
async function anotherExplore(page){
 await page.locator('#explore').click();
 await page.waitForFunction(()=>['L002','L043'].includes(pLoc?.id));
}
async function use(page){
 await compass(page).click();await page.waitForFunction(()=>pLoc?.id==='L003');
 await expect(compass(page)).toBeHidden();
 await expect.poll(()=>page.evaluate(progress)).toMatchObject({actions:1,held:1,stocked:0,pool:['L002','L043','L049'],discard:['L001'],used:3});
}
async function place(page){
 await page.locator('#placements').getByRole('button',{name:'Place N · rotate 0°'}).click();
 await page.waitForFunction(()=>g.tiles['0,-1']?.id==='L003'&&!pLoc);
}
async function loadSoloSave(page){
 const save=await page.evaluate(()=>buildSaveFile('Explorer’s Compass'));
 await open(page);
 await page.evaluate(state=>{lobbyClose();applyLoadedSave(state)},save);
}

test('LT136 solo Hidden Cache supplies the Compass and ordinary Explore uses its next legal draw once per Round',async({page})=>{
 await open(page);await page.evaluate(prepare,false);
 await search(page);await explore(page,'L001');
 await expect(compass(page)).toBeVisible();
 expect(await page.evaluate(progress)).toMatchObject({actions:1,held:1,discard:[],used:null});
 await loadSoloSave(page);
 await expect(compass(page)).toBeVisible();
 await use(page);
 await loadSoloSave(page);
 await expect(page.locator('#locName')).toContainText('L003');
 await expect(compass(page)).toBeHidden();
 expect(await page.evaluate(progress)).toMatchObject({actions:1,held:1,stocked:0,discard:['L001'],used:3});
 await place(page);await anotherExplore(page);
 await expect(compass(page)).toBeHidden();
 expect(await page.evaluate(progress)).toMatchObject({actions:0,discard:['L001'],used:3,locations:['L000','L003']});
});

test('LT136 room Hidden Cache and ordinary Explore keep a single replacement through retry and rejoin',async({browser})=>{
 test.setTimeout(140000);
 const owner=await browser.newPage(),peer=await browser.newPage(),code='COMPASS'+Date.now();
 const file=path.join(server.dir,code+'.json');
 try{
  await Promise.all([open(owner),open(peer)]);
  const state=await owner.evaluate(prepare,true);fs.writeFileSync(file,JSON.stringify({room:code,state}));
  await join(owner,code,'Aldric');await join(peer,code,'Lyra');
  await owner.evaluate(()=>ascRoomTurn33618.claim());
  await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  await search(owner);
  await expect.poll(()=>peer.evaluate(progress)).toMatchObject({held:1,stocked:0});
  await explore(owner,'L001');
  await open(owner);await join(owner,code,'Aldric');
  await expect(compass(owner)).toBeVisible();
  const before=await owner.evaluate(progress);
  fs.mkdirSync(file+'.tmp');
  await compass(owner).click();
  await owner.waitForFunction(()=>g.adventureLog.some(line=>line.includes('Explorer’s Compass draw could not be saved')));
  expect(await owner.evaluate(progress)).toEqual(before);
  expect(await peer.evaluate(progress)).toEqual(before);
  fs.rmdirSync(file+'.tmp');
  await use(owner);
  const accepted=await owner.evaluate(progress);
  await expect.poll(()=>peer.evaluate(progress)).toEqual(accepted);
  const saved=JSON.parse(fs.readFileSync(file,'utf8')).state;
  expect(progress(saved.game)).toEqual(accepted);
  expect(saved.explorationAuthority3305.pendingByHero.Aldric).toMatchObject({tile:{id:'L003'},skipped:[{id:'L017'}],replaced:true});
  await open(owner);await join(owner,code,'Aldric');
  await expect(pageLoc(owner)).toContainText('L003');
  await expect(compass(owner)).toBeHidden();
  await expect.poll(()=>owner.evaluate(progress)).toEqual(accepted);
  await place(owner);await anotherExplore(owner);
  await expect(compass(owner)).toBeHidden();
  await expect.poll(()=>peer.evaluate(progress)).toMatchObject({actions:0,discard:['L001'],used:3,locations:['L000','L003']});
 }finally{await owner.close();await peer.close();fs.rmSync(file,{force:true});fs.rmSync(file+'.tmp',{force:true,recursive:true});}
});

function pageLoc(page){return page.locator('#locName')}
