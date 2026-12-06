'use strict';

const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
const net=require('node:net');
const os=require('node:os');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {once}=require('node:events');

let server;
test.beforeAll(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-dark-hex-'));
 const listener=net.createServer().listen(0,'127.0.0.1');
 await once(listener,'listening');
 const port=listener.address().port,url=`http://127.0.0.1:${port}/`;
 await new Promise(resolve=>listener.close(resolve));
 const child=spawn(process.execPath,['server.js'],{
  cwd:path.join(__dirname,'../..'),env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},
  stdio:['ignore','pipe','pipe'],
 });
 let log='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',data=>{log=(log+data).slice(-10000)});
 server={dir,url,child};
 await expect.poll(async()=>{
  if(child.exitCode!==null)throw Error(log);
  try{return (await fetch(url+'health')).ok}catch{return false}
 },{timeout:15000}).toBe(true);
});

test.afterAll(async()=>{
 if(!server)return;
 const {child,dir}=server;
 if(child.exitCode===null&&child.signalCode===null){const ended=once(child,'exit');child.kill('SIGTERM');await ended}
 fs.rmSync(dir,{recursive:true,force:true});
});

async function open(page,pick=()=>1){
 page.removeAllListeners('dialog');
 page.on('dialog',dialog=>dialog.type()==='prompt'?dialog.accept(String(pick())):dialog.dismiss());
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascStatus33627?.ready());
}

function seed(online){
 init('Q003',online?['Vaelis','Lyra']:['Vaelis']);
 lobbyClose();
 g.campaign.instanceId32537='dark-hex-native';
 g.round=1;
 g.phase='Hero Phase';
 g.activeHero=g.turnHero='Vaelis';
 g.equipped.Vaelis={Weapon:'EQ072',Armor:null,Shield:null,Offhand:null,Accessory:[]};
 g.equipmentDecks.Rare=g.equipmentDecks.Rare.filter(id=>id!=='EQ072');
 const tile=g.tiles['0,0'];
 tile.visited=true;
 tile.enc=false;
 tile.enemies=['First target','Second target'].map(name=>({
  ...encounterEnemy320('E001'),name,hp:40,maxHp:40,armor:3,conditions:['Stunned'],
 }));
 const vaelis=ascStatusRules33627.body(g,'Vaelis');
 vaelis.actions=3;
 vaelis.hand=[];
 if(!online){render();return null}
 g.lyraHand=[];
 g.adventureStarted32723=true;
 g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:'Vaelis',
  started:{Vaelis:true,Lyra:false},actions:{Vaelis:3,Lyra:0},startSeqByHero:{Vaelis:1,Lyra:0},
  passed:{Vaelis:false,Lyra:false},activationSeq:1,seq:4};
 const state=serializableGameState();
 state.adventureStarted32723=true;
 return state;
}

const board=page=>page.evaluate(()=>({
 round:g.round,phase:g.phase,actions:heroActionCount('Vaelis'),
 armor:g.tiles['0,0'].enemies.map(enemy=>effArmor(enemy)),
 hp:g.tiles['0,0'].enemies.map(enemy=>enemy.hp),
}));

async function attack(page){
 const button=page.locator('#attack');
 await expect(button).toBeEnabled();
 await button.evaluate(element=>element.click());
}

async function join(page,code,hero){
 await page.evaluate(({code,hero})=>{
  lobbySetMultiplayerControls('remote',code,hero);
  mpFreshNewGame32529=false;
  mpConnect();
 },{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}

async function claim(page,hero){
 await page.waitForFunction(()=>ascRoomTurn33618.turnHero()===null);
 await page.evaluate(()=>ascRoomTurn33618.claim());
 await page.waitForFunction(hero=>ascRoomTurn33618.turnHero()===hero,hero);
}

test('Dark Hex lowers the first damaged Enemy’s Armor during an actual solo turn',async({page})=>{
 let target=1;
 await open(page,()=>target);
 await page.evaluate(seed,false);
 expect(await board(page)).toMatchObject({actions:3,armor:[3,3],hp:[40,40]});
 await attack(page);
 await expect.poll(()=>board(page)).toMatchObject({actions:2,armor:[2,3]});
 expect((await board(page)).hp[0]).toBeLessThan(40);
 target=2;
 await attack(page);
 await expect.poll(()=>board(page)).toMatchObject({actions:1,armor:[2,3]});
 expect((await board(page)).hp[1]).toBeLessThan(40);

 await page.evaluate(()=>applyLoadedSave(buildSaveFile('Dark Hex in progress')));
 await expect.poll(()=>board(page)).toMatchObject({round:1,actions:1,armor:[2,3]});
 await page.locator('#pass32521').evaluate(button=>button.click());
 await expect.poll(()=>board(page)).toMatchObject({round:2,phase:'Hero Phase',actions:3,armor:[3,3]});
 await attack(page);
 await expect.poll(()=>board(page)).toMatchObject({round:2,actions:2,armor:[3,2]});
});

test('Dark Hex is accepted by the room, survives rejoin and round rollover, and expires on its wearer’s claim',async({browser})=>{
 test.setTimeout(90000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try{
  const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
  const commands=[],replies=[];
  owner.on('websocket',socket=>{
   socket.on('framesent',({payload})=>{const packet=JSON.parse(String(payload));if(packet.type==='COMBAT_COMMAND')commands.push(packet.data)});
   socket.on('framereceived',({payload})=>{const packet=JSON.parse(String(payload));if(/^COMBAT_COMMAND_(ACK|REJECTED)$/.test(packet.type))replies.push(packet)});
  });
  await Promise.all([open(owner),open(peer)]);
  const code=`DARKHEX${Date.now()}`,file=path.join(server.dir,code+'.json');
  const state=await owner.evaluate(seed,true);
  fs.writeFileSync(file,JSON.stringify({room:code,state}));
  await join(owner,code,'Vaelis');
  await join(peer,code,'Lyra');
  expect(await board(peer)).toMatchObject({actions:3,armor:[3,3]});
  await attack(owner);
  await expect.poll(()=>replies.find(reply=>reply.data.id===commands[0]?.id)?.type).toBe('COMBAT_COMMAND_ACK');
  await expect.poll(()=>board(peer)).toMatchObject({actions:2,armor:[2,3]});
  expect((await board(peer)).hp[0]).toBeLessThan(40);
  const accepted=await board(peer);
  const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  expect(saved.enemyRules1074.effects).toContainEqual(expect.objectContaining({
   sourceId:'EQ072',sourceHero:'Vaelis',targetUid:saved.tiles['0,0'].enemies[0].roomEnemyId3301,stat:'armor',amount:-1,
  }));
  await owner.evaluate(packet=>mpSend('COMBAT_COMMAND',packet),commands[0]);
  await expect.poll(()=>replies.some(reply=>reply.data.id===commands[0].id&&reply.data.duplicate)).toBe(true);
  await open(peer);
  await join(peer,code,'Lyra');
  await expect.poll(()=>board(peer)).toEqual(accepted);

  await owner.locator('#pass32521').evaluate(button=>button.click());
  await claim(peer,'Lyra');
  await expect.poll(()=>board(peer)).toMatchObject({round:1,armor:[2,3]});
  await peer.locator('#pass32521').evaluate(button=>button.click());
  await expect.poll(()=>board(peer),{timeout:18000}).toMatchObject({round:2,phase:'Hero Phase',armor:[2,3]});
  await claim(owner,'Vaelis');
  await expect.poll(()=>board(peer)).toMatchObject({round:2,actions:3,armor:[3,3]});
 }finally{await Promise.all(contexts.map(context=>context.close()))}
});
