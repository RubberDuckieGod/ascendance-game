'use strict';
const {test,expect}=require('@playwright/test');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),net=require('node:net');
const {spawn}=require('node:child_process'),{once}=require('node:events');
let server;
async function isolatedServer(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-lantern-first-watch-'));
 const port=await new Promise((resolve,reject)=>{const listener=net.createServer();listener.on('error',reject);listener.listen(0,'127.0.0.1',()=>{const p=listener.address().port;listener.close(()=>resolve(p))})});
 const child=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'../..'),env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});let logs='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',chunk=>logs=(logs+chunk).slice(-18000));
 const url=`http://127.0.0.1:${port}/`;child.on('exit',code=>{if(code)console.error('Isolated Quest server failed:',logs)});
 async function close(){if(child.exitCode===null){const ended=once(child,'exit');child.kill('SIGTERM');await ended}fs.rmSync(dir,{recursive:true,force:true})}
 try{await expect.poll(async()=>{if(child.exitCode!==null)throw Error(logs);try{return(await fetch(url+'health')).ok}catch(_){return false}},{timeout:15000}).toBe(true);return {url,dir,close}}
 catch(error){await close();throw error}
}
test.beforeAll(async()=>{server=await isolatedServer()});test.afterAll(async()=>{await server?.close()});

async function load(page){
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascLightingLoot1061?.searchAmbush&&window.ascEnemyRuntime1074?.ready());
}

function prepareLantern({present,encounterId}){
 init('Q003',['Aldric','Lyra']);
 lobbySetMultiplayerControls('local','LANTERN-PREP','Aldric');lobbyClose();
 g.campaign.instanceId32537='lantern-first-watch';g.campaign.activeEvent='WE001';
 const origin=structuredClone(LOCS.find(tile=>tile.id==='L001'));
 const next=structuredClone(LOCS.find(tile=>tile.id==='L003'));
 Object.assign(origin,{edges:{E:1},enc:false,visited:true,revealed:true,searchLimit:1,searchCount:0,enemies:[]});
 Object.assign(next,{edges:{W:1},enc:false,visited:true,revealed:true,searchLimit:1,searchCount:0,enemies:[]});
 g.tiles={'0,0':origin,'1,0':next};g.hero={x:0,y:0};Object.assign(g.lyra,{x:present?0:1,y:0});
 g.activeHero='Aldric';g.actions=2;g.phase='Hero Phase';
 // Prepared possession: use the one real printed Loot card for this effect fixture.
 const stock=g.lootDeck.indexOf('LT137');if(stock<0)throw Error('LT137 missing from normal stock.');
 g.lootDeck.splice(stock,1);addInventoryItem('Lyra','LT137','loot',1);
 const search=g.searchDeck.find(row=>row.id==='SD062');
 const encounter=g.encDeck.find(row=>row.id===encounterId);
 if(!search||!encounter)throw Error('Missing authored SD062 or '+encounterId+'.');
 g.searchDeck=[search];g.encDeck=[encounter];g.encDiscard=[];render();
 const state=serializableGameState();state.adventureStarted32723=state.game.adventureStarted32723=true;
 return state;
}

async function join(page,code,hero){
 await page.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpFreshNewGame32529=false;mpConnect()},{code,hero});
 await page.waitForFunction(()=>mpConnected()&&mpJoinReady&&document.body.dataset.ascAdventureActive==='1');
}

const encounter=page=>page.evaluate(()=>({id:pEnc?.card?.id,base:pEnc?.baseRoll,world:pEnc?.worldModifier,severity:pEnc?.severity,ambush:pEnc?.ambush1061}));
const ambushCases=[
 {solo:'LT137 native Arrows in the Bark ignores the first colocated Ambush modifier, preserving the World Event',
  room:'LT137 canonical two-client Arrows in the Bark persists its compensated Ambush and survives rejoin',
  present:true,encounterId:'EN002',ambush:{modifier:0,bearer:'Lyra'},label:'ignores +1 Ambush Severity'},
 {solo:'LT137 native Arrows in the Bark adds the Ambush modifier with no colocated bearer, preserving the World Event',
  room:'SD062 two-client Arrows in the Bark adds +1 for an Ambush with no colocated Lantern bearer',
  present:false,encounterId:'EN002',ambush:{modifier:1},label:'+1 Ambush Severity from Arrows in the Bark'},
 {solo:'SD062 solo Arrows in the Bark leaves a non-Ambush roll unchanged',
  room:'SD062 two-client Arrows in the Bark leaves a non-Ambush roll unchanged and preserves it on rejoin',
  present:false,encounterId:'EN030',ambush:undefined,label:null}
];
async function expectAmbush(page,scenario){
 const state=await encounter(page);
 expect(state.id).toBe(scenario.encounterId);
 expect(state.base).toBeGreaterThanOrEqual(1);
 expect(state.base).toBeLessThanOrEqual(6);
 expect(state.ambush).toEqual(scenario.ambush);
 expect(state.world).toBe(1);
 expect(state.severity).toBe(Math.max(1,state.base+state.world)+(scenario.ambush?.modifier??0));
 if(scenario.label)await expect(page.locator('#severity')).toContainText(scenario.label);
 else await expect(page.locator('#severity')).not.toContainText('Ambush Severity');
 return state;
}
async function drawArrowsInTheBark(page){
 const before=await page.evaluate(()=>g.actions);
 await page.locator('#search').click();
 await page.waitForFunction(()=>pSearch?.card?.id==='SD062');
 await expect.poll(()=>page.evaluate(()=>g.actions)).toBe(before-1);
}

for(const scenario of ambushCases)test(scenario.solo,async({page})=>{
 await load(page);await page.evaluate(prepareLantern,scenario);
 await drawArrowsInTheBark(page);
 await page.locator('#resolveSearch').click();
 await page.waitForFunction(id=>pEnc?.card?.id===id,scenario.encounterId);
 await expectAmbush(page,scenario);
 expect(await page.evaluate(()=>g.lanternAmbush1061?.locations)).toEqual(scenario.ambush?['0,0']:undefined);
 expect(await page.evaluate(()=>[g.tiles['0,0'].searchCount,g.encDeck.length])).toEqual([1,0]);
});

for(const scenario of ambushCases)test(scenario.room,async({browser})=>{
 const owner=await browser.newPage(),peer=await browser.newPage();
 const code='LANTERN'+Date.now(),file=`${server.dir}/${code}.json`;
 try{
  await Promise.all([load(owner),load(peer)]);
  const state=await owner.evaluate(prepareLantern,scenario);
  fs.writeFileSync(file,JSON.stringify({room:code,state}));
  await join(owner,code,'Aldric');await join(peer,code,'Lyra');
  await owner.evaluate(()=>ascRoomTurn33618.claim());
  await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  await drawArrowsInTheBark(owner);
  if(scenario.ambush?.bearer){
   await expect.poll(()=>{
    try{fs.mkdirSync(file+'.tmp');return true}catch(error){if(error.code!=='EEXIST')throw error;return false}
   }).toBe(true);
   await owner.locator('#resolveSearch').click();
   await owner.waitForFunction(()=>g.adventureLog.some(message=>message.includes('Arrows in the Bark Search could not be saved')));
   expect(await owner.evaluate(()=>[pSearch?.card?.id,pEnc?.card?.id,g.lanternAmbush1061])).toEqual(['SD062',undefined,undefined]);
   expect(await peer.evaluate(()=>[g.tiles['0,0'].searchCount,g.encDeck.map(card=>card.id)])).toEqual([0,[scenario.encounterId]]);
   fs.rmdirSync(file+'.tmp');
  }
  await owner.locator('#resolveSearch').click();
  await owner.waitForFunction(id=>pEnc?.card?.id===id,scenario.encounterId);
  const expected=await expectAmbush(owner,scenario);
  await expect.poll(()=>peer.evaluate(()=>[g.tiles['0,0'].searchCount,g.encDeck.length])).toEqual([1,0]);
  const saved=JSON.parse(fs.readFileSync(file,'utf8')).state;
  expect(saved.game.lanternAmbush1061?.locations).toEqual(scenario.ambush?['0,0']:undefined);
  const pending=saved.explorationAuthority3305.pendingByHero.Aldric;
  expect(pending).toMatchObject({kind:'encounter',source:'Search Card',card:{id:scenario.encounterId},severity:expected.severity,baseRoll:expected.base,worldModifier:1});
  expect(pending.ambush1061).toEqual(expected.ambush);
  await load(owner);
  await join(owner,code,'Aldric');
  await owner.waitForFunction(id=>pEnc?.card?.id===id,scenario.encounterId);
  expect(await encounter(owner)).toEqual(expected);
  expect(await owner.evaluate(()=>g.lanternAmbush1061?.locations)).toEqual(scenario.ambush?['0,0']:undefined);
 }finally{await owner.close();await peer.close();fs.rmSync(file,{force:true});fs.rmSync(file+'.tmp',{recursive:true,force:true});}
});

function preparedRoute(){
 init('Q019',['Aldric','Lyra']);lobbySetMultiplayerControls('local','LANTERN-STOCK','Aldric');lobbyClose();
 const crypt=structuredClone(LOCS.find(tile=>tile.id==='L079'));
 if(crypt.terrain!=='Crypt'||!g.pool.some(tile=>tile.id==='L079'))throw Error('Q019 does not contain the authored Crypt.');
 Object.assign(crypt,{visited:true,revealed:true,enemies:[],searchCount:0});
 g.tiles['1,0']=crypt;Object.assign(g.tiles['0,0'],{visited:true,enc:false,enemies:[]});
 g.pool=g.pool.filter(tile=>tile.id!=='L079');
 g.hero={x:1,y:0};Object.assign(g.lyra,{x:1,y:0});g.activeHero='Aldric';g.actions=2;g.phase='Hero Phase';
 const card=g.searchDeck.find(row=>row.id==='SD001');
 if(!card||g.lootDeck.filter(id=>id==='LT137').length!==1)throw Error('Expected one initialized LT137 in real physical stock.');
 g.searchDeck=[card];g.lootDeck=g.lootDeck.filter(id=>id==='LT137'||id==='LT033');render();
 const state=serializableGameState();state.adventureStarted32723=state.game.adventureStarted32723=true;
 return state;
}

async function search(page){
 await page.locator('#search').click();await page.waitForFunction(()=>pSearch?.card?.id==='SD001');
 await page.locator('#resolveSearch').click();
}
const receipt=page=>page.evaluate(()=>({count:countInventoryItem('Aldric','LT137'),lanternDeck:g.lootDeck.filter(id=>id==='LT137').length,unmatched:g.lootDeck.filter(id=>id==='LT033').length}));
const expected={count:1,lanternDeck:0,unmatched:2};

test('LT137 paid Hidden Cache in Q019 Forgotten Crypt draws its sole matching physical Lantern in native solo',async({page})=>{
 await load(page);await page.evaluate(preparedRoute);await search(page);
 await expect.poll(()=>receipt(page)).toEqual(expected);
});

test('LT137 paid Hidden Cache in Q019 Forgotten Crypt draws its sole matching physical Lantern in a two-client room',async({browser})=>{
 const owner=await browser.newPage(),peer=await browser.newPage();const code='LANTERNSTOCK'+Date.now(),file=`${server.dir}/${code}.json`;
 try{
  await Promise.all([load(owner),load(peer)]);
  const state=await owner.evaluate(preparedRoute);
  fs.writeFileSync(file,JSON.stringify({room:code,state}));
  await join(owner,code,'Aldric');await join(peer,code,'Lyra');
  await owner.evaluate(()=>ascRoomTurn33618.claim());
  await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  await search(owner);
  await expect.poll(()=>receipt(owner)).toEqual(expected);
  await expect.poll(()=>receipt(peer)).toEqual(expected);
  const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  expect(saved.inventory.Aldric.find(row=>row.id==='LT137')).toMatchObject({kind:'loot',qty:1});
  expect(saved.lootDeck).toEqual(['LT033','LT033']);
 }finally{await owner.close();await peer.close();fs.rmSync(file,{force:true});}
});


test('LT137 co-located Lantern bearer restores the native Ranged Attack at Cave Entrance',async({page})=>{
 await load(page);
 const initial=await page.evaluate(()=>{
  init('Q003',['Rowan','Lyra']);
  lobbySetMultiplayerControls('local','LANTERN-DARK','Rowan');lobbyClose();
  const road=structuredClone(LOCS.find(tile=>tile.id==='L003'));
  const cave=structuredClone(LOCS.find(tile=>tile.id==='L012'));
  Object.assign(road,{edges:{E:true},enemies:[],visited:true,enc:false});
  const enemy=encounterEnemy320('E001');Object.assign(enemy,{hp:40,max:40,armor:0});
  Object.assign(cave,{edges:{W:true},enemies:[enemy],visited:true,enc:false});
  g.tiles={'0,0':road,'1,0':cave};g.activeHero='Rowan';g.phase='Hero Phase';
  const rowan=runtimeHeroState('Rowan');Object.assign(rowan,{x:0,y:0,actions:3});
  Object.assign(g.lyra,{x:1,y:0});g.equipped.Rowan.Weapon='EQ126';
  const stock=g.lootDeck.indexOf('LT137');if(stock<0)throw Error('LT137 missing from normal stock.');
  g.lootDeck.splice(stock,1);addInventoryItem('Lyra','LT137','loot',1);render();
  return {hp:enemy.hp,actions:heroActionCount('Rowan')};
 });
 await expect(page.locator('#attack')).toBeDisabled();
 await page.evaluate(()=>{g.lyra.x=0;render()});
 await expect(page.locator('#attack')).toBeEnabled();
 await page.locator('#attack').click();
 await expect.poll(()=>page.evaluate(()=>heroActionCount('Rowan'))).toBe(initial.actions-1);
 expect(await page.evaluate(()=>g.tiles['1,0'].enemies[0]?.hp||0)).toBeLessThan(initial.hp);
});
