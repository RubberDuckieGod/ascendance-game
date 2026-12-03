'use strict';
const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');
const net=require('node:net');
const {spawn}=require('node:child_process');
const {once}=require('node:events');

let host;
test.beforeAll(async()=>{
 const directory=await fs.mkdtemp(path.join(os.tmpdir(),'ascendance-hunting-trap-'));
 const listener=net.createServer();listener.listen(0,'127.0.0.1');await once(listener,'listening');
 const {port}=listener.address();await new Promise(resolve=>listener.close(resolve));
 const child=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'../..'),env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:directory},stdio:['ignore','pipe','pipe']});
 const url=`http://127.0.0.1:${port}/`;host={directory,child,url};
 for(const stream of [child.stdout,child.stderr])stream.resume();
 await expect.poll(async()=>{try{return(await fetch(url+'health')).ok}catch(_){return false}},{timeout:15000}).toBe(true);
});
test.afterAll(async()=>{
 if(!host)return;
 if(host.child.exitCode===null){const closed=once(host.child,'exit');host.child.kill('SIGTERM');await closed;}
 await fs.rm(host.directory,{recursive:true,force:true});
});

async function ready(page){
 await page.waitForFunction(()=>window.ascStatus33627?.ready()&&window.ascEnemyRuntime1074?.ready()&&window.ascMechanics33621);
 await page.evaluate(()=>{
  setInterval(()=>{const overlay=document.querySelector('#reactionOverlay');if(overlay&&!overlay.classList.contains('hidden'))document.querySelector('#declineReaction')?.click()},20);
 });
}
async function open(page){
 page.on('dialog',dialog=>dialog.dismiss());
 await page.goto(host.url,{waitUntil:'domcontentloaded'});
 await ready(page);
}
function seed(multiplayer){
 init('Q003',multiplayer?['Aldric','Lyra']:['Aldric']);g.round=1;g.phase='Hero Phase';g.activeHero='Aldric';g.actions=3;
 Object.assign(g.lyra,{x:1,y:0,hp:8,actions:3,conditions:[],stealth:false});
 const template=structuredClone(g.tiles['0,0']);
 const tile=(id,name,edges,enemies=[])=>({...structuredClone(template),id,name,terrain:'Road',type:'Road',traits:[],edges,enemies,visited:true,enc:false,revealResolved:true});
 const makeEnemy=name=>Object.assign(encounterEnemy320('E001'),{name,hp:8,max:8,move:2,range:0,attack:0,conditions:[]});
 g.tiles={'-1,0':tile('L003','West Road',{E:true},[makeEnemy('Lead Raider'),makeEnemy('Following Raider')]),
  '0,0':tile('L001','Middle Road',{W:true,E:true}),'1,0':tile('L006','East Road',{W:true})};
 g.inventory.Aldric=[{id:'LT022',kind:'loot',key:'loot:LT022',qty:2}];g.lootDiscard=['LT015'];
 g.heroHand=[];g.lyraHand=[];
 lobbyClose();render();
 if(!multiplayer)return;
 const state=serializableGameState();
 state.adventureStarted32723=true;state.game.adventureStarted32723=true;
 delete state.game.statusActivation33627;delete state.game.lyra.statusActivation33627;
 return state;
}
const inventory=page=>page.locator('#inventoryBtn').click({timeout:12000});
const closeInventory=page=>page.locator('#inventoryOverlay').getByRole('button',{name:'Close',exact:true}).click({timeout:12000});
const pass=page=>page.locator('#pass32521').click({timeout:12000});
const marker=page=>page.locator('.tile[data-key="0,0"] [data-hunting-trap1061]');
async function placeTrap(page){
 await inventory(page);
 await page.locator('#inventoryScreen .invCard').filter({hasText:'LT022'}).getByRole('button',{name:'Use',exact:true}).click({timeout:12000});
 await closeInventory(page);
}
async function join(page,code,hero){
 await page.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpFreshNewGame32529=false;mpConnect()},{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1',null,{timeout:16000});
}
async function claim(page,hero){
 await page.locator('#startTurn33618').click({timeout:12000});
 await page.waitForFunction(hero=>ascRoomTurn33618.state()?.turnHero===hero&&!!ascStatusRules33627.body(g,hero)?.statusActivation33627?.start,hero);
}
function summarize(game=g){
 const enemies=Object.entries(game.tiles).flatMap(([location,tile])=>tile.enemies.map(enemy=>({
  name:enemy.name,location,hp:enemy.hp,rooted:ascStatusRules33627.has(enemy,'Rooted')
 }))).sort((a,b)=>a.name.localeCompare(b.name));
 const pile=game.tiles['0,0'];
 return {traps:pile.traps||0,actions:game.actions,stock:Number(game.inventory.Aldric.find(row=>row.id==='LT022')?.qty||0),discard:game.lootDiscard,enemies};
}
const read=page=>page.evaluate(summarize);
const survivors=[
 {name:'Following Raider',location:'1,0',hp:8,rooted:false},
 {name:'Lead Raider',location:'0,0',hp:8,rooted:false}
];
function watchActivationEnds(){
 window.huntingTrapActivationEnds=[];
 const api=ascEnemyWorld1074,original=api.activationEnd;
 api.activationEnd=function(game,enemy){
  const before=ascStatusRules33627.has(enemy,'Rooted');
  const result=original.apply(this,arguments);
  huntingTrapActivationEnds.push({name:enemy.name,before,after:ascStatusRules33627.has(enemy,'Rooted')});
  return result;
 };
}

test('LT022 solo Hunting Trap discards once and Roots only the first entrant until its activation ends',async({page})=>{
 test.setTimeout(65000);
 await open(page);await page.evaluate(seed,false);await page.evaluate(watchActivationEnds);
 const before=await read(page);
 await placeTrap(page);
 await expect.poll(()=>read(page)).toEqual({...before,traps:1,actions:2,stock:1,discard:['LT015','LT022']});
 await expect(marker(page)).toBeVisible();
 await page.evaluate(()=>move(1,0));await page.waitForFunction(()=>g.hero.x===1);
 await pass(page);
 await page.waitForFunction(()=>g.round===2&&g.phase==='Hero Phase',null,{timeout:18000});
 await expect.poll(()=>read(page)).toMatchObject({traps:0,stock:1,discard:['LT015','LT022'],enemies:survivors});
 await expect(marker(page)).toHaveCount(0);
 expect(await page.evaluate(()=>huntingTrapActivationEnds)).toEqual([
  {name:'Lead Raider',before:true,after:false},
  {name:'Following Raider',before:false,after:false}
 ]);
});

test('LT022 room Hunting Trap placement survives rejoin and resolves one Rooted trigger',async({browser})=>{
 test.setTimeout(110000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try{
  const [actor,peer]=await Promise.all(contexts.map(context=>context.newPage()));
  await Promise.all([open(actor),open(peer)]);
  const code=`HUNTINGTRAP${Date.now()}`,save=await actor.evaluate(seed,true),file=path.join(host.directory,`${code}.json`);
  await fs.writeFile(file,JSON.stringify({room:code,state:save}));
  const disk=async()=>actor.evaluate(summarize,JSON.parse(await fs.readFile(file,'utf8')).state.game);
  await join(actor,code,'Aldric');await join(peer,code,'Lyra');await claim(actor,'Aldric');
  await expect.poll(async()=>(await read(peer)).actions).toBe(3);
  const before=await read(peer);
  await placeTrap(actor);
  const placed={...before,traps:1,actions:2,stock:1,discard:['LT015','LT022']};
  await expect.poll(()=>read(actor)).toEqual(placed);
  await expect.poll(()=>read(peer)).toEqual(placed);
  await expect.poll(disk).toEqual(placed);
  await expect(marker(actor)).toBeVisible();
  await expect(marker(peer)).toBeVisible();
  await peer.reload({waitUntil:'domcontentloaded'});await ready(peer);await join(peer,code,'Lyra');
  expect(await read(peer)).toEqual(placed);
  await expect(marker(peer)).toBeVisible();
  await actor.evaluate(()=>move(1,0));await peer.waitForFunction(()=>g.hero.x===1);
  await pass(actor);await peer.waitForFunction(()=>ascRoomTurn33618.state()?.passed?.Aldric===true);
  await claim(peer,'Lyra');await pass(peer);
  const result={traps:0,stock:1,discard:['LT015','LT022'],enemies:survivors};
  for(const page of [actor,peer]){
   await page.waitForFunction(()=>g.round===2&&g.phase==='Hero Phase',null,{timeout:22000});
   await expect.poll(()=>read(page)).toMatchObject(result);
   await expect(marker(page)).toHaveCount(0);
  }
  await expect.poll(disk).toMatchObject(result);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()));}
});
