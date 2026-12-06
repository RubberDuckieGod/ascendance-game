'use strict';
const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises');
const net=require('node:net');
const os=require('node:os');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {once}=require('node:events');

const melee=['First Raider','Second Raider'];
const archer='Remote Archer';
const parryLog='Iron Longsword — Parry: reduced melee Attack damage by 1.';
let server;

test.beforeAll(async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-parry-shield-wall-'));
 const listener=net.createServer().listen(0,'127.0.0.1');
 await once(listener,'listening');
 const {port}=listener.address();
 await new Promise(resolve=>listener.close(resolve));
 const url=`http://127.0.0.1:${port}/`;
 const child=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let logs='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',chunk=>{logs=(logs+chunk).slice(-10000)});
 server={url,dir,child};
 await expect.poll(async()=>{
  if(child.exitCode!==null)throw Error(logs);
  try{return (await fetch(url+'health')).ok}catch{return false}
 },{timeout:15000}).toBe(true);
});
test.afterAll(async()=>{
 if(!server)return;
 const {child,dir}=server;
 if(child.exitCode===null&&child.signalCode===null){
  const done=once(child,'exit');child.kill('SIGTERM');await done;
 }
 await fs.rm(dir,{recursive:true,force:true});
});

async function open(page){
 page.on('dialog',dialog=>dialog.dismiss());
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascPhaseSync33625?.ready()&&window.ascStatus33627?.ready());
}

async function fixture(page,{weapon='worn',shield=null,ranged=false,withMelee=true,room=false}={}){
 return page.evaluate(({weapon,shield,ranged,withMelee,room,melee,archer})=>{
  const ally=room||['ally','adjacent','pocket'].includes(shield);
  init('Q003',ally?['Seraphine','Aldric']:['Seraphine']);
  lobbySetMultiplayerControls('local','DEFENSEFIXTURE','Seraphine');
  lobbyClose();
  g.campaign.instanceId32537='parry-shield-wall-native';
  const road=structuredClone(LOCS.find(tile=>tile.id==='L052'));
  const tile=(id,edges,enemies)=>({...road,id,edges,enemies,visited:true,revealed:true,revealResolved:true,enc:false});
  const raiders=withMelee?melee.map(name=>({...encounterEnemy320('E001'),name})):[];
  const archers=ranged?[{...encounterEnemy320('E002'),name:archer}]:[];
  g.tiles={'0,0':tile('L052',{E:1,W:1},raiders),'1,0':tile('L053',{W:1},archers),'-1,0':tile('L054',{E:1},[])};
  g.round=1;g.phase='Hero Phase';g.activeHero='Seraphine';g.adventureLog=[];
  g.passedHeroes32521={};g.actions=3;g.conditions=[];
  Object.assign(g.seraphine,{x:0,y:0,actions:3,hp:heroMaxHp('Seraphine'),conditions:[]});
  g.equipped.Seraphine={Weapon:weapon==='worn'?'EQ003':null,Armor:'EQ082',
   Shield:shield==='self'?'EQ078':null,Offhand:null,Accessory:[]};
  if(ally){
   g.hero={x:shield==='adjacent'?-1:0,y:0};
   g.conditions=['Hidden'];
   g.equipped.Aldric={Weapon:null,Armor:null,Shield:['ally','adjacent'].includes(shield)?'EQ078':null,Offhand:null,Accessory:[]};
  }
  if(weapon==='carried')addInventoryItem('Seraphine','EQ003','equipment',1);
  if(shield==='pocket')addInventoryItem('Aldric','EQ078','equipment',1);
  for(const rarity of Object.keys(g.equipmentDecks))g.equipmentDecks[rarity]=g.equipmentDecks[rarity].filter(id=>!['EQ003','EQ078','EQ082'].includes(id));
  for(const prefix of ['hero','seraphine'])for(const zone of ['Hand','Deck','Discard'])
   g[prefix+zone]=(g[prefix+zone]||[]).filter(card=>card.speed!=='Reaction');
  Math.random=()=>0.25;
  render();
  if(!room)return;
  g.adventureStarted32723=true;
  const state=serializableGameState();state.adventureStarted32723=true;return state;
 },{weapon,shield,ranged,withMelee,room,melee,archer});
}

const baseline=page=>page.evaluate(()=>({hp:g.seraphine.hp,armor:heroArmorValue('Seraphine')}));
const actual=page=>page.evaluate(()=>serializableGameState().game);
const settled=page=>page.waitForFunction(()=>g.round===2&&g.phase==='Hero Phase',null,{timeout:20000});
const oneOrZero=game=>game.seraphine.armorDefense1061?.rounds?.EQ003??null;

function assertBattle(game,start,{names,parry,wall}){
 const log=game.adventureLog.map(row=>typeof row==='string'?row:row.message||row.text);
 expect(log.filter(line=>line?.includes(parryLog))).toHaveLength(parry?1:0);
 expect(log.filter(line=>line?.includes('IRON SHIELD — Shield Wall:'))).toHaveLength(wall?1:0);
 expect(oneOrZero(game)).toBe(parry?1:null);
 const differences=[];
 let damageSum=0;
 for(const name of names){
  const attack=log.find(line=>line?.includes(`ENEMY ATTACK — ${name} → `));
  const resolved=log.find(line=>line?.startsWith(`${name}: `)&&line.includes('damage to Seraphine'));
  expect(attack,name).toContain('Seraphine');
  const math=attack?.match(/d6 (\d+) · Enemy Attack (\d+) · Effective Armor (\d+) · Pre-Reaction Damage (\d+)/);
  expect(math,name).not.toBeNull();
  const [die,value,armor,pre]=math.slice(1).map(Number);
  expect(armor,name).toBe(start.armor+Number(name===archer&&wall));
  expect(pre,name).toBe(Math.max(1,die+value-armor));
  const damage=Number(resolved?.match(/= (\d+) damage to Seraphine/)?.[1]??NaN);
  expect(Number.isInteger(damage),resolved||name).toBe(true);
  if(name===archer)expect(pre-damage,'ranged damage').toBe(0);
  else differences.push(pre-damage);
  damageSum+=damage;
 }
 expect(differences.sort()).toEqual(names.includes(melee[0])?(parry?[0,1]:[0,0]):[]);
 expect(game.seraphine.hp).toBe(start.hp-damageSum);
}

async function passSolo(page){
 for(const hero of await page.evaluate(()=>partyHeroes())){
  await page.evaluate(hero=>switchHero(hero),hero);
  await page.locator('#pass32521').click();
 }
 await settled(page);
}

test('EQ003 Parry stops one point of the first actual melee hit on Seraphine and does not trigger from direct damage or carried gear',async({page})=>{
 await open(page);
 for(const weapon of ['worn','carried']){
  await fixture(page,{weapon});
  const before=await baseline(page);
  const afterHazard=await page.evaluate(()=>{
   ascEnemyWorld1074.apply(g,{type:'damage',targetId:'Seraphine',amount:2,hazard:true,ability:'Test direct hazard'});
   return {hp:g.seraphine.hp,parry:g.seraphine.armorDefense1061?.rounds?.EQ003??null};
  });
  expect(afterHazard).toEqual({hp:before.hp-2,parry:null});
  await passSolo(page);
  assertBattle(await actual(page),{...before,hp:afterHazard.hp},{names:melee,parry:weapon==='worn',wall:false});
 }
});

test('EQ078 Shield Wall requires a different living holder in this Location with the Shield equipped',async({page})=>{
 await open(page);
 for(const shield of ['ally','adjacent','self','pocket']){
  await fixture(page,{weapon:null,shield,ranged:true,withMelee:false});
  const start=await baseline(page);
  await passSolo(page);
  assertBattle(await actual(page),start,{names:[archer],parry:false,wall:shield==='ally'});
 }
});

async function join(page,code,hero){
 await page.evaluate(({code,hero})=>{
  lobbySetMultiplayerControls('remote',code,hero);
  mpFreshNewGame32529=false;
  mpConnect();
 },{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}

async function passRoom(page,hero){
 await page.evaluate(()=>ascRoomTurn33618.claim());
 await page.waitForFunction(hero=>ascRoomTurn33618.state()?.turnHero===hero,hero);
 await page.locator('#pass32521').click();
}

test('EQ003 and EQ078 settle separate melee and ranged defenses in an authenticated room and keep the receipt on rejoin',async({browser})=>{
 test.setTimeout(65000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try{
  const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
  const ack=[];
  owner.on('websocket',socket=>socket.on('framereceived',({payload})=>{
   const packet=JSON.parse(String(payload));
   if(packet.type==='ROUND_RESOLVE_ACK')ack.push(packet);
  }));
  await Promise.all([open(owner),open(peer)]);
  const state=await fixture(owner,{room:true,shield:'ally',ranged:true}),code='PARRYSHIELD'+Date.now(),file=path.join(server.dir,code+'.json');
  await fs.writeFile(file,JSON.stringify({room:code,state}));
  await join(owner,code,'Seraphine');await join(peer,code,'Aldric');
  for(const page of [owner,peer])await page.evaluate(()=>{Math.random=()=>0.25});
  const start=await baseline(owner);
  await passRoom(owner,'Seraphine');
  await passRoom(peer,'Aldric');
  await Promise.all([settled(owner),settled(peer)]);
  await expect.poll(()=>ack.length).toBeGreaterThan(0);
  const saved=JSON.parse(await fs.readFile(file,'utf8')).state.game;
  assertBattle(saved,start,{names:[...melee,archer],parry:true,wall:true});
  const readDefense=page=>page.evaluate(()=>({hp:g.seraphine.hp,parry:g.seraphine.armorDefense1061?.rounds?.EQ003??null}));
  const snapshot={hp:saved.seraphine.hp,parry:1};
  await expect.poll(()=>readDefense(peer)).toEqual(snapshot);
  await owner.reload({waitUntil:'domcontentloaded'});
  await join(owner,code,'Seraphine');
  await expect.poll(()=>readDefense(owner)).toEqual(snapshot);
 }finally{
  await Promise.allSettled(contexts.map(context=>context.close()));
 }
});
