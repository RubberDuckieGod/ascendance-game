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
function prepare({enemyId,online}){
 init('Q003',online?['Aldric','Lyra']:['Aldric']);
 lobbyClose();
 const beast=encounterEnemy320(enemyId);
 const tile=g.tiles['0,0'];
 Object.assign(tile,{enemies:[beast],visited:true,enc:false,ongoing:'None.',traits:[]});
 Object.assign(g,{round:2,phase:'Hero Phase',activeHero:'Aldric',actions:online?3:4,hp:12,conditions:[]});
 if(online){
  g.tiles['2,0']={...structuredClone(tile),name:'Other Location',enemies:[],edges:{}};
  Object.assign(g.lyra,{x:2,y:0,actions:3});
 }
 const deck=g.equipmentDecks.Epic,index=deck.indexOf('EQ085');
 if(index<0)throw Error('Missing the physical Epic Warden’s Hide');
 deck.splice(index,1);
 addInventoryItem('Aldric','EQ085','equipment',1);
 g.adventureStarted32723=true;
 if(!online)lobbySetMultiplayerControls('local','LOCAL-WARDEN','Aldric');
 render();
 const state=serializableGameState();
 state.adventureStarted32723=true;
 return state;
}
function snapshot(g){
 return {armor:g.equipped.Aldric.Armor,actions:g.actions,
  carried:g.inventory.Aldric.filter(item=>item.id==='EQ085').reduce((count,row)=>count+Number(row.qty),0),
  enemyHp:g.tiles['0,0'].enemies[0]?.hp??0,round:g.round};
}
const read=page=>page.evaluate(fn=>(0,eval)('('+fn+')')(g),snapshot.toString());
async function canonical(page){
 const at=await page.evaluate(()=>{const at=wardenPackets.length;mpSend('REQUEST_STATE',{});return at});
 await page.waitForFunction(at=>wardenPackets.slice(at).some(m=>m.type==='ROOM_STATE'),at);
 const state=await page.evaluate(at=>wardenPackets.slice(at).find(m=>m.type==='ROOM_STATE').data.game,at);
 return snapshot(state);
}
async function gear(page,equip){
 const dialog=page.locator('#inventoryOverlay');
 await page.locator('#inventoryBtn').click();
 await page.locator('#invTabInventory').click();
 const list=dialog.locator(equip?'#inventoryList':'#equippedList');
 const armor=list.locator('.invCard').filter({hasText:"Warden's Hide"});
 await armor.getByRole('button',{name:equip?'Equip':'Unequip',exact:true}).click();
 await dialog.getByRole('button',{name:'Close',exact:true}).click();
}
async function attack(page){
 const control=page.locator('#attack');
 await expect(control).toBeEnabled();
 await control.click();
}
async function join(page,room,hero){
 await page.evaluate(({room,hero})=>{
  lobbySetMultiplayerControls('remote',room,hero);mpFreshNewGame32529=false;mpConnect();
 },{room,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}

gameTest('EQ085 Beast-Touched follows actual equip and unequip and does not apply to the Goblin Beastmaster',async({page,server})=>{
 await open(page,server);
 for(const [enemyId,bonus] of [['E029',1],['E007',0]]){
  await page.evaluate(prepare,{enemyId,online:false});
  // The test makes three ordinary paid Basic Attacks through their normal UI.
  const a=await read(page);
  expect(a.carried).toBe(1);
  await attack(page);
  await expect.poll(()=>read(page)).toMatchObject({actions:a.actions-1});
  const b=await read(page),base=a.enemyHp-b.enemyHp;
  expect(base).toBeGreaterThan(0);
  await gear(page,true);
  await expect.poll(()=>read(page)).toMatchObject({armor:'EQ085',carried:0});
  expect(await page.evaluate(()=>equipmentArmor('Aldric'))).toBeGreaterThanOrEqual(3);
  await attack(page);
  await expect.poll(()=>read(page)).toMatchObject({enemyHp:Math.max(0,b.enemyHp-base-bonus),actions:a.actions-2});
  await gear(page,false);
  await expect.poll(()=>read(page)).toMatchObject({armor:null,carried:1});
  const c=await read(page);
  if(c.enemyHp>0){
   await attack(page);
   await expect.poll(()=>read(page)).toMatchObject({enemyHp:Math.max(0,c.enemyHp-base)});
  }
 }
});

gameTest('EQ085 Beast-Touched and the authoritative room agree on one extra Warg damage after native equip',async({browser,server})=>{
 test.setTimeout(80000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [actor,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 const room=`WARDEN-WARG-${Date.now()}`;
 try{
  await Promise.all([open(actor,server),open(peer,server)]);
  const state=await actor.evaluate(prepare,{enemyId:'E029',online:true});
  fs.writeFileSync(path.join(server.dir,room+'.json'),JSON.stringify({room,state}));
  await join(actor,room,'Aldric');await join(peer,room,'Lyra');
  await expect.poll(async()=>{
   await actor.evaluate(()=>{const t=ascRoomTurn33618.state();if(t&&!t.turnHero&&!t.passed.Aldric)ascRoomTurn33618.claim()});
   return actor.evaluate(()=>ascRoomTurn33618.state()?.turnHero);
  },{timeout:18000}).toBe('Aldric');
  const a=await canonical(actor);
  await attack(actor);
  await expect.poll(async()=> (await canonical(peer)).enemyHp).toBeLessThan(a.enemyHp);
  const b=await canonical(actor),base=a.enemyHp-b.enemyHp;
  expect(base).toBeGreaterThan(0);
  await gear(actor,true);
  await expect.poll(()=>canonical(peer)).toMatchObject({armor:'EQ085',carried:0});
  await attack(actor);
  const expected={armor:'EQ085',carried:0,enemyHp:b.enemyHp-base-1};
  for(const page of [actor,peer])await expect.poll(()=>canonical(page)).toMatchObject(expected);
  await actor.evaluate(()=>mpSocket.close());
  await actor.waitForFunction(()=>!mpConnected());
  await open(actor,server);await join(actor,room,'Aldric');
  await expect.poll(()=>canonical(actor)).toMatchObject(expected);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});
