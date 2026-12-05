'use strict';
const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const net=require('node:net');
const {spawn}=require('node:child_process');
const {once}=require('node:events');

const gameTest=test.extend({server:async({},use)=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-wardens-hide-'));
 const listener=net.createServer().listen(0,'127.0.0.1');
 await once(listener,'listening');
 const port=listener.address().port;
 await new Promise(resolve=>listener.close(resolve));
 const url=`http://127.0.0.1:${port}/`;
 const child=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let output='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',bytes=>{output=(output+bytes).slice(-6000)});
 try{
  await expect.poll(async()=>{
   if(child.exitCode!==null)throw Error(output);
   try{return (await fetch(url+'health')).ok}catch(_){return false}
  }).toBe(true);
  await use({url,dir});
 }finally{
  if(child.exitCode===null){const done=once(child,'exit');child.kill('SIGTERM');await done}
  fs.rmSync(dir,{force:true,recursive:true});
 }
}});

async function open(page,server){
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascDowntime33622);
 await page.evaluate(()=>{
  window.wardenPackets=[];
  const receive=mpHandleMessage;
  mpHandleMessage=function(message){wardenPackets.push(structuredClone(message));return receive.apply(this,arguments)};
 });
}

function prepareHeatMirage({online,severity,sunfall=2}){
 init('Q062',online?['Aldric','Lyra']:['Aldric']);
 lobbyClose();
 const start=g.tiles['0,0'],deck=g.equipmentDecks.Epic,index=deck.indexOf('EQ085');
 if(index<0||start.id!=='L206')throw Error('Missing Q062 East Caravan Gate or its test’s physical EQ085.');
 deck.splice(index,1);
 const old=g.equipped.Aldric.Armor;
 if(old)addInventoryItem('Aldric',old,'equipment',1);
 g.equipped.Aldric.Armor='EQ085';
 Object.assign(start,{enemies:[],revealed:true,visited:false,revealResolved:true,enc:true});
 Object.assign(g,{round:3,phase:'Hero Phase',activeHero:'Aldric',actions:3,hp:12,adventureStarted32723:true});
 g.campaign.instanceId32537='heat-mirage-eq085';
 g.campaign.c6Sunfall=sunfall;
 const card=ENCS.find(row=>row.id==='EN091');
 if(!card)throw Error('Missing authored EN091.');
 // A fixed draw makes the audited printed band deterministic.
 g.encDeck=[structuredClone(card)];
 if(severity!==null)g.encDeck[0].fixedSeverity=severity;
 if(!online)lobbySetMultiplayerControls('local','HEAT-MIRAGE','Aldric');
 render();
 const state=serializableGameState();
 state.adventureStarted32723=true;
 return state;
}
function heatState(game=g){
 return {hp:game.hp,lyraHp:game.partyHeroes.includes('Lyra')?game.lyra.hp:null,
  actions:game.actions,armor:game.equipped.Aldric.Armor,spent:game.equipmentLoot33612?.eq085Enc||null,
  mirage:!!game.tiles['0,0'].c56Mirage,discard:game.encDiscard.filter(card=>card.id==='EN091').length};
}
async function enterHeatMirage(page,severity){
 await page.evaluate(()=>startEncounter('First Visit',{x:0,y:0,hero:'Aldric',firstVisitTileKey:'0,0'}));
 await expect(page.locator('#encName')).toContainText('Heat Mirage',{timeout:15000});
 await page.waitForFunction(severity=>severity===null?pEnc?.severityMode==='rolled':pEnc?.severity===severity,severity);
 await page.locator('#resolveEnc').click();
}
async function connectHeat(page,code,hero){
 await page.evaluate(({code,hero})=>{
  lobbySetMultiplayerControls('remote',code,hero);mpFreshNewGame32529=false;mpConnect();
 },{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}
async function savedHeat(page){
 const from=await page.evaluate(()=>{const from=wardenPackets.length;mpSend('REQUEST_STATE',{});return from});
 await page.waitForFunction(from=>wardenPackets.slice(from).some(m=>m.type==='ROOM_STATE'),from);
 return heatState(await page.evaluate(from=>wardenPackets.slice(from).find(m=>m.type==='ROOM_STATE').data.game,from));
}

gameTest('EN091 Heat Mirage at Severity 4 applies Trailwise to a normal solo Hazard without placing Mirage',async({page,server})=>{
 await open(page,server);
 page.on('dialog',dialog=>dialog.dismiss());
 await page.evaluate(prepareHeatMirage,{online:false,severity:4,sunfall:3});
 const before=await page.evaluate(heatState);
 await enterHeatMirage(page,4);
 await expect.poll(()=>page.evaluate(heatState),{timeout:15000}).toEqual({
  ...before,spent:expect.stringMatching(/^ENC1070-/),discard:1
 });
});

gameTest('EN091 Heat Mirage at Severity 7 places a single Mirage and only damages the unprotected Hero in the room',async({browser,server})=>{
 test.setTimeout(90000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [actor,peer]=await Promise.all(contexts.map(context=>context.newPage())),code=`HEAT-MIRAGE-${Date.now()}`;
 try{
  await Promise.all([open(actor,server),open(peer,server)]);
  for(const page of [actor,peer])page.on('dialog',dialog=>dialog.dismiss());
  const state=await actor.evaluate(prepareHeatMirage,{online:true,severity:7});
  fs.writeFileSync(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state}));
  await connectHeat(actor,code,'Aldric');await connectHeat(peer,code,'Lyra');
  await expect.poll(async()=>{
   await actor.evaluate(()=>{const turn=ascRoomTurn33618.state();if(turn&&!turn.turnHero&&!turn.passed.Aldric)ascRoomTurn33618.claim()});
   return actor.evaluate(()=>ascRoomTurn33618.state()?.turnHero);
  },{timeout:18000}).toBe('Aldric');
  const before=await savedHeat(actor);
  await enterHeatMirage(actor,7);
  const expected={...before,lyraHp:before.lyraHp-1,spent:expect.stringMatching(/^ENC1070-/),mirage:true,discard:1};
  for(const page of [actor,peer])await expect.poll(()=>page.evaluate(heatState),{timeout:15000}).toEqual(expected);
  expect(await savedHeat(peer)).toEqual(expected);
  await actor.evaluate(()=>mpSocket.close());
  await actor.waitForFunction(()=>!mpConnected());
  await open(actor,server);await connectHeat(actor,code,'Aldric');
  expect(await savedHeat(actor)).toEqual(expected);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

gameTest('EN091 uses the authenticated rolled Sunfall modifier while retaining the fixed printed band rule',async({page,server})=>{
 test.setTimeout(90000);
 await open(page,server);
 page.on('dialog',dialog=>{
  const noEffect=dialog.message().match(/^([0-9]+)\. No effect$/m);
  return noEffect?dialog.accept(noEffect[1]):dialog.dismiss();
 });
 const code=`HEAT-SUNFALL-${Date.now()}`;
 const state=await page.evaluate(prepareHeatMirage,{online:true,severity:null,sunfall:3});
 fs.writeFileSync(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state}));
 await connectHeat(page,code,'Aldric');
 await expect.poll(async()=>{
  await page.evaluate(()=>{const turn=ascRoomTurn33618.state();if(turn&&!turn.turnHero&&!turn.passed.Aldric)ascRoomTurn33618.claim()});
  return page.evaluate(()=>ascRoomTurn33618.state()?.turnHero);
 },{timeout:18000}).toBe('Aldric');
 const before=await savedHeat(page);
 await page.evaluate(()=>startEncounter('First Visit',{x:0,y:0,hero:'Aldric',firstVisitTileKey:'0,0'}));
 await expect(page.locator('#encName')).toContainText('Heat Mirage',{timeout:15000});
 await expect(page.locator('#severity')).toContainText('+1 Sunfall');
 const rolled=await page.evaluate(()=>({mode:pEnc.severityMode,base:pEnc.baseRoll,world:pEnc.worldModifier,result:pEnc.severity}));
 expect(rolled.mode).toBe('rolled');
 expect(rolled.result).toBe(Math.max(1,rolled.base+rolled.world)+1);
 await page.locator('#resolveEnc').click();
 const expected={...before,lyraHp:before.lyraHp-Number(rolled.result>=7),mirage:rolled.result>=5,discard:1,
  spent:rolled.result>=3?expect.stringMatching(/^ENC1070-/):null};
 await expect.poll(()=>page.evaluate(heatState),{timeout:15000}).toEqual(expected);
 expect(await savedHeat(page)).toEqual(expected);
});
