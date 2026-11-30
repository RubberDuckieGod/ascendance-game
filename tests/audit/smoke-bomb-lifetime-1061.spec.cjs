'use strict';
const {test, expect} = require('@playwright/test');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const net = require('node:net');
const {spawn} = require('node:child_process');
const {once} = require('node:events');

let server;
test.beforeAll(async () => {
 const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'ascendance-smoke-turn-'));
 const listener = net.createServer();listener.listen(0, '127.0.0.1');await once(listener, 'listening');
 const {port} = listener.address();await new Promise(resolve => listener.close(resolve));
 const child = spawn(process.execPath, ['server.js'], {cwd: path.resolve(__dirname, '../..'),
  env: {...process.env, PORT: String(port), ASCENDANCE_DATA_DIR: directory}, stdio: ['ignore', 'pipe', 'pipe']});
 const url = `http://127.0.0.1:${port}/`;
 server = {directory, url, child};
 await expect.poll(async () => {try{return (await fetch(`${url}health`)).ok}catch(_){return false}}, {timeout: 15000}).toBe(true);
});
test.afterAll(async () => {
 if (!server) return;
 if (server.child.exitCode === null) {const stopped = once(server.child, 'exit');server.child.kill('SIGTERM');await stopped;}
 await fs.rm(server.directory, {recursive: true, force: true});
});

async function open(page) {
 await page.goto(server.url, {waitUntil: 'domcontentloaded'});
 await page.waitForFunction(() => window.ascStatus33627?.ready() && window.ascEnemyRuntime1074?.ready());
}

async function fixture(page) {
 return page.evaluate(() => {
  init('Q003', ['Aldric','Lyra']);
  g.round=3;g.phase='Hero Phase';g.activeHero='Aldric';g.hp=12;g.actions=3;g.conditions=[];
  Object.assign(g.lyra,{x:0,y:0,hp:8,actions:3,conditions:[],stealth:false});
  const origin=g.tiles['0,0'];
  Object.assign(origin,{edges:{E:true},visited:true,firstVisitUsed:true,enc:false,traits:[],
   enemies:[{id:'E001',type:'Raider',name:'Goblin Raider',hp:8,max:8,armor:1,conditions:[]}]});
  g.tiles['1,0']={...structuredClone(origin),id:'L003',edges:{W:true},name:'Clear road',enemies:[]};
  g.inventory.Aldric=[{id:'LT015',kind:'loot',key:'loot:LT015',qty:'1'}];g.inventory.Lyra=[];
  lobbyClose();render();
  const save=serializableGameState();save.adventureStarted32723=true;save.game.adventureStarted32723=true;
  delete save.game.statusActivation33627;delete save.game.lyra.statusActivation33627;
  return save;
 });
}

async function join(page, code, hero) {
 await page.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpFreshNewGame32529=false;mpConnect()},{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}

async function read(page) {
 return page.evaluate(()=>({round:g.round,aldric:[g.hero.x,g.actions],lyra:[g.lyra.x,g.lyra.actions],
  remaining:g.inventory.Aldric.filter(row=>row.id==='LT015').reduce((sum,row)=>sum+row.qty,0),enemy:g.tiles['0,0'].enemies[0]?.hp}));
}

test('LT015 allows the user to leave while Engaged and ends before another Hero acts in the same round', async ({page}) => {
 await open(page);await fixture(page);
 await page.evaluate(async()=>{await useConsumable('Aldric','loot:LT015');move(1,0);passHero32521();switchHero('Lyra');moveLyra(1,0)});
 expect(await read(page)).toEqual({round:3,aldric:[1,1],lyra:[0,3],remaining:0,enemy:8});
});

test('room LT015 survives reconnects, then expires with its user’s turn even with a retained Action', async ({browser}) => {
 test.setTimeout(75000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try{
  const [a,b]=await Promise.all(contexts.map(ctx=>ctx.newPage()));await Promise.all([open(a),open(b)]);
  const code='SMOKE'+Date.now(),save=await fixture(a),saveFile=path.join(server.directory,`${code}.json`);
  await fs.writeFile(saveFile,JSON.stringify({room:code,state:save}));
  await join(a,code,'Aldric');await join(b,code,'Lyra');
  await a.evaluate(()=>ascRoomTurn33618.claim());await a.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  await a.evaluate(()=>useConsumable('Aldric','loot:LT015'));
  await expect.poll(async()=>(await read(b)).remaining).toBe(0);
  const smoke=async()=>JSON.parse(await fs.readFile(saveFile,'utf8')).state.game.tiles['0,0'].smokeBombTurn1061;
  await expect.poll(smoke).toMatchObject({hero:'Aldric',round:3});
  await b.evaluate(()=>mpSocket.close());await b.waitForFunction(()=>!mpConnected());await join(b,code,'Lyra');
  await b.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  await a.evaluate(()=>mpSocket.close());await a.waitForFunction(()=>!mpConnected());
  // Observe the room's release before claiming again, rather than racing the old socket's close event.
  await b.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero===null);
  await join(a,code,'Aldric');
  await a.waitForFunction(()=>g.roomAuthority3300?.turnHero===null);
  await a.evaluate(()=>ascRoomTurn33618.claim());await a.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  await expect.poll(()=>a.evaluate(()=>ascStatusRules33627.smokeAllowsMove(g,g.tiles['0,0']))).toBe(true);
  await a.evaluate(()=>move(1,0));await expect.poll(async()=>(await read(b)).aldric).toEqual([1,1]);
  await a.evaluate(()=>ascRoomTurn33618.end());await b.waitForFunction(()=>!ascRoomTurn33618.state()?.turnHero);
  await expect.poll(smoke).toBeUndefined();
  await b.evaluate(()=>ascRoomTurn33618.claim());await b.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Lyra');
  await b.evaluate(()=>moveLyra(1,0));
  expect(await read(b)).toEqual({round:3,aldric:[1,1],lyra:[0,3],remaining:0,enemy:8});
 }finally{await Promise.allSettled(contexts.map(ctx=>ctx.close()));}
});
