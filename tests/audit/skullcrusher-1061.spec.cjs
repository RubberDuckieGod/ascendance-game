const {test,expect}=require('@playwright/test');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),net=require('node:net');
const {spawn}=require('node:child_process'),{once}=require('node:events');

let server;
test.beforeAll(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-skullcrusher-'));
 const port=await new Promise((resolve,reject)=>{
  const listener=net.createServer();listener.on('error',reject);
  listener.listen(0,'127.0.0.1',()=>{const port=listener.address().port;listener.close(()=>resolve(port))});
 });
 const die=path.join(dir,'stagger-face'),preload=path.join(dir,'test-die.cjs');
 fs.writeFileSync(die,'6');
 fs.writeFileSync(preload,`const crypto=require('node:crypto'),fs=require('node:fs');
const roll=crypto.randomInt;
crypto.randomInt=function(min,max,callback){
 if(callback===undefined&&(min===1&&max===7||min===0&&max===6)){
  return Number(fs.readFileSync(process.env.ASC_SKULLCRUSHER_TEST_DIE,'utf8'))-Number(min===0);
 }
 return roll.apply(this,arguments);
};`);
 const child=spawn(process.execPath,['--require',preload,'server.js'],{cwd:path.resolve(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir,ASC_SKULLCRUSHER_TEST_DIE:die},stdio:['ignore','pipe','pipe']});
 let logs='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',chunk=>logs=(logs+chunk).slice(-15000));
 const url=`http://127.0.0.1:${port}/`;
 server={dir,url,roll:face=>fs.writeFileSync(die,String(face)),close:async()=>{
  if(child.exitCode===null){const ended=once(child,'exit');child.kill('SIGTERM');await ended}
  fs.rmSync(dir,{recursive:true,force:true});
 }};
 await expect.poll(async()=>{
  if(child.exitCode!==null)throw Error(logs);
  try{return(await fetch(url+'health')).ok}catch{return false}
 },{timeout:15000}).toBe(true);
});
test.afterAll(async()=>server?.close());

function observeRoom(){
 window.skullcrusherPackets=[];
 const receive=mpHandleMessage;
 mpHandleMessage=function(packet){skullcrusherPackets.push(packet);return receive.apply(this,arguments)};
}
async function open(page){
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>ascEnemyRuntime1074?.ready()&&ascStatus33627?.ready()&&!!window.ascMechanics33621);
 await page.evaluate(observeRoom);
}
function prepare(mode){
 const hero='Elara',multiplayer=mode!=='solo',combat=mode==='room';
 const party=multiplayer?[hero,'Aldric']:[hero],actions=combat?3:4;
 init('Q003',party);lobbyClose();g.activeHero=hero;g.round=3;g.phase='Hero Phase';
 const body=runtimeHeroState(hero);
 // The travel fixtures have one extra general Action for Search, movement, and Attack.
 Object.assign(body,{x:0,y:0,hp:10,conditions:[],hand:[],actions});
 g.equipped[hero]={Weapon:'EQ025',Armor:'EQ094',Shield:null,Offhand:null,Accessory:[]};
 g.inventory[hero]=['EQ025','EQ094'].map(id=>({key:`equipment:${id}`,kind:'equipment',id,qty:1}));
 const start=g.tiles['0,0'];
 const tile=(id,name,edges)=>({...structuredClone(start),id,name,edges,terrain:'Forest',type:'Outdoor',traits:[],
  visited:true,revealed:true,enc:false,firstVisitUsed:true,firstVisitTriggered:true,reveal:'None.',ongoing:'None.',
  special:'None.',searchCount:0,searchLimit:2,enemies:[]});
 const enemy=(name,hp,armor)=>({...encounterEnemy320('E001'),enemyId:'E001',name,hp,max:hp,armor,conditions:[]});
 g.tiles={'0,0':tile('L000','Skullcrusher Approach',{E:true}),
  '1,0':tile('L001','Skullcrusher Crossing',{W:true,E:true}),
  '2,0':tile('L003','Skullcrusher Clearing',{W:true})};
 g.pool=[];
 if(!combat){
  g.tiles['1,0'].enemies=[enemy('Skullcrusher Scout',1,0)];
  g.searchDeck=[structuredClone(SEARCH.find(card=>card.id==='SD033'))];
  g.searchDiscard=[];
 }else{
  g.tiles['0,0'].enemies=[enemy('Skullcrusher Armored Guard',80,99),enemy('Skullcrusher Target',80,0)];
  g.tiles['0,0'].enemies[0].conditions=['Protected'];
 }
 if(!multiplayer){
  render();
  return;
 }
 g.hp=12;g.heroHand=[];g.hero.x=0;g.hero.y=0;
 g.equipped.Aldric={Weapon:null,Armor:'EQ093',Shield:'EQ079',Accessory:[]};
 g.inventory.Aldric=['EQ093','EQ079'].map(id=>({key:`equipment:${id}`,kind:'equipment',id,qty:1}));
 g.adventureStarted32723=true;render();
 const saved=serializableGameState();
 saved.adventureStarted32723=true;
 saved.game.roomAuthority3300={version:'3.36.21',round:3,phase:'Hero Phase',turnHero:hero,
  started:{Elara:true,Aldric:false},actions:{Elara:actions,Aldric:0},startSeqByHero:{Elara:1,Aldric:0},activationSeq:1,seq:4};
 return saved;
}

const moveTo=(page,x)=>page.locator(`#board .tile[data-key="${x},0"] .tname`).click();
async function search(page,id){
 await page.locator('#search').click();
 await page.waitForFunction(id=>pSearch?.card?.id===id,id,{timeout:10000});
 await page.locator('#resolveSearch').click();
 await page.waitForFunction(()=>!pSearch,null,{timeout:10000});
}
async function movement(page){return page.evaluate(()=>({x:heroPos('Elara').x,actions:heroActionCount('Elara'),round:g.round}))}
async function connect(page,code,hero){
 await page.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpFreshNewGame32529=false;mpConnect()},{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1',null,{timeout:15000});
}
async function roomGame(page){
 const at=await page.evaluate(()=>{const at=skullcrusherPackets.length;mpSend('REQUEST_STATE',{});return at});
 await page.waitForFunction(at=>skullcrusherPackets.slice(at).some(packet=>packet.type==='ROOM_STATE'),at,{timeout:12000});
 return page.evaluate(at=>skullcrusherPackets.slice(at).find(packet=>packet.type==='ROOM_STATE').data.game,at);
}
function battle(game=g){
 const enemies=game.tiles['0,0'].enemies;
 const target=enemies.find(e=>e.name==='Skullcrusher Target'),guard=enemies.find(e=>e.name==='Skullcrusher Armored Guard');
 const record=game.mechanics33621?.heroes?.Elara;
 return {round:game.round,actions:game.heroRuntimeStates.Elara.actions,targetHp:target.hp,guardHp:guard.hp,
  stunned:ascStatusRules33627.has(target,'Stunned'),guardStunned:ascStatusRules33627.has(guard,'Stunned'),
  guardProtected:ascStatusRules33627.has(guard,'Protected'),
  lastAttack:record?.lastAttackTurn??null,stagger:record?.staggerTurn??null};
}
async function passRound(pages){
 const [actor,peer]=pages,round=await actor.evaluate(()=>g.round);
 const canPass=await actor.evaluate(()=>heroActionCount('Elara')>0&&!ascRoomTurn33618.state()?.passed?.Elara);
 if(canPass)await actor.locator('#pass32521').click({timeout:10000});
 await actor.waitForFunction(()=>ascRoomTurn33618.state()?.passed?.Elara,null,{timeout:10000});
 await peer.locator('#startTurn33618').click();
 await peer.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric',null,{timeout:10000});
 await peer.locator('#pass32521').click();
 await expect.poll(async()=>{
  for(const page of pages){const decline=page.locator('#reactionOverlay #declineReaction');if(await decline.isVisible())await decline.click()}
  return actor.evaluate(round=>g.round===round+1&&g.phase==='Hero Phase',round);
 },{timeout:20000}).toBe(true);
 await actor.locator('#startTurn33618').click();
 await actor.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Elara',null,{timeout:10000});
}

test('EQ025 Heavy Swing blocks free movement before an Attack and resets on the next activation',async({page})=>{
 const prompts=[];
 page.on('dialog',dialog=>{prompts.push(dialog.message());return dialog.accept('1')});
 await open(page);await page.evaluate(prepare,'solo');
 await search(page,'SD033');
 expect(await movement(page)).toEqual({x:0,actions:3,round:3});
 await moveTo(page,1);
 await expect.poll(()=>movement(page)).toEqual({x:1,actions:2,round:3});
 await page.locator('#attack').click();
 await expect.poll(()=>page.evaluate(()=>({actions:heroActionCount('Elara'),enemies:g.tiles['1,0'].enemies.length})))
  .toEqual({actions:1,enemies:0});
 await moveTo(page,2);
 await expect.poll(()=>movement(page)).toEqual({x:2,actions:1,round:3});
 await page.locator('#pass32521').click();
 await expect.poll(()=>movement(page)).toEqual({x:2,actions:3,round:4});
 const before=prompts.length;
 // Search returns and shuffles the resolved card. Set the next authored draw.
 await page.evaluate(()=>{g.searchDeck=[structuredClone(SEARCH.find(card=>card.id==='SD022'))]});
 await search(page,'SD022');
 expect(await movement(page)).toEqual({x:2,actions:2,round:4});
 expect(prompts.slice(before).some(message=>/Secret Footpath.*(?:choose|move)/i.test(message))).toBe(false);
 await moveTo(page,1);
 await expect.poll(()=>movement(page)).toEqual({x:1,actions:1,round:4});
});

test('EQ025 Heavy Swing preserves the room’s Useful Shortcut until an actual Attack',async({browser})=>{
 const actorContext=await browser.newContext(),peerContext=await browser.newContext();
 const actor=await actorContext.newPage(),peer=await peerContext.newPage(),pages=[actor,peer];
 const code=`SKULLCRUSHERMOVE${Date.now()}`;
 try{
  await open(actor);await open(peer);
  const saved=await actor.evaluate(prepare,'roomMovement');
  fs.writeFileSync(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state:saved}));
  await connect(actor,code,'Elara');await connect(peer,code,'Aldric');
  const settled=expected=>Promise.all(pages.map(page=>expect.poll(()=>movement(page),{timeout:10000}).toEqual(expected)));
  const shortcut=game=>({available:ascSearchShortcut1061.available(game,'Elara'),
   lastAttack:game.mechanics33621?.heroes?.Elara?.lastAttackTurn??null,
   x:game.heroRuntimeStates.Elara.x,actions:game.heroRuntimeStates.Elara.actions});
  const canonical=async()=>peer.evaluate(shortcut,await roomGame(peer));
  await settled({x:0,actions:4,round:3});
  await search(actor,'SD033');
  await settled({x:0,actions:3,round:3});
  expect(await canonical()).toEqual({x:0,actions:3,available:true,lastAttack:null});
  await moveTo(actor,1);
  await settled({x:1,actions:2,round:3});
  expect(await canonical()).toEqual({x:1,actions:2,available:true,lastAttack:null});
  await actor.locator('#attack').click();
  await settled({x:1,actions:1,round:3});
  for(const page of pages)await page.waitForFunction(()=>g.tiles['1,0'].enemies.length===0);
  const afterAttack=await canonical();
  expect(afterAttack).toMatchObject({x:1,actions:1,available:true,lastAttack:expect.any(String)});
  await moveTo(actor,2);
  await settled({x:2,actions:1,round:3});
  expect(await canonical()).toEqual({x:2,actions:1,available:false,lastAttack:afterAttack.lastAttack});
 }finally{await Promise.allSettled([actorContext.close(),peerContext.close()])}
});

test('EQ025 Stunning Blow uses the Stagger Save once per turn and persists through a room rejoin',async({browser})=>{
 test.setTimeout(110000);
 const actorContext=await browser.newContext(),peerContext=await browser.newContext();
 const actor=await actorContext.newPage(),peer=await peerContext.newPage(),pages=[actor,peer];
 const code=`SKULLCRUSHER${Date.now()}`;
 try{
  await open(actor);await open(peer);
  const saved=await actor.evaluate(prepare,'room');
  fs.writeFileSync(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state:saved}));
  await connect(actor,code,'Elara');await connect(peer,code,'Aldric');
  await actor.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Elara',null,{timeout:10000});
  let chosen='Skullcrusher Armored Guard';
  actor.on('dialog',dialog=>{
   if(dialog.type()!=='prompt'||!/^Choose target:/i.test(dialog.message()))return dialog.dismiss();
   const option=dialog.message().split('\n').find(line=>line.includes(chosen));
   return dialog.accept(option?.match(/^\d+/)?.[0]||'1');
  });
  peer.on('dialog',dialog=>dialog.dismiss());
  const read=page=>page.evaluate(battle);
  const start=await read(actor);
  expect(start).toMatchObject({round:3,actions:3,targetHp:80,guardHp:80,stunned:false,guardStunned:false,guardProtected:true,stagger:null});
  const swing=async expected=>{
   await actor.locator('#attack').click();
   await Promise.all(pages.map(page=>expect.poll(()=>read(page),{timeout:12000}).toMatchObject(expected)));
  };
  server.roll(1);
  await swing({actions:2,targetHp:80,guardHp:80,stunned:false,guardStunned:false,guardProtected:false});
  const missed=await actor.evaluate(battle,await roomGame(peer));
  expect(missed.stagger).toBeNull();
  expect(missed.lastAttack).toBeTruthy();
  chosen='Skullcrusher Target';server.roll(6);
  const damage=await actor.evaluate(()=>extraAttack('Elara'));
  await swing({actions:1,targetHp:80-damage,stunned:false});
  const passing=await actor.evaluate(battle,await roomGame(peer));
  expect(passing.stagger).toBe(passing.lastAttack);
  expect(passing.stagger).toBe(missed.lastAttack);
  server.roll(1);
  await swing({actions:0,targetHp:80-2*damage,stunned:false});
  await passRound(pages);
  const next=await read(actor);
  await swing({round:4,actions:2,targetHp:next.targetHp-damage,stunned:true,guardStunned:false});
  const stunned=await actor.evaluate(battle,await roomGame(peer));
  expect(stunned.stagger).toBe(stunned.lastAttack);
  expect(stunned.stagger).not.toBe(missed.lastAttack);
  await peer.reload({waitUntil:'domcontentloaded'});
  await peer.waitForFunction(()=>ascEnemyRuntime1074?.ready()&&ascStatus33627?.ready());
  await peer.evaluate(observeRoom);await connect(peer,code,'Aldric');
  await expect.poll(()=>read(peer)).toMatchObject({round:4,actions:2,targetHp:stunned.targetHp,stunned:true,guardStunned:false});
  await passRound(pages);
  for(const page of pages)await expect.poll(()=>read(page)).toMatchObject({round:5,stunned:false,targetHp:stunned.targetHp});
  expect(await peer.evaluate(battle,await roomGame(peer))).toMatchObject({round:5,stunned:false,targetHp:stunned.targetHp});
 }finally{await Promise.allSettled([actorContext.close(),peerContext.close()])}
});
