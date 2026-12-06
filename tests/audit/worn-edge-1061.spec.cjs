'use strict';
const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises');
const net=require('node:net');
const os=require('node:os');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {once}=require('node:events');

const name='Worn Edge control';
let server;
test.beforeAll(async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-worn-edge-'));
 const listener=net.createServer().listen(0,'127.0.0.1');
 await once(listener,'listening');
 const {port}=listener.address();
 await new Promise(resolve=>listener.close(resolve));
 const url=`http://127.0.0.1:${port}/`;
 const child=spawn(process.execPath,['--preserve-symlinks','server.js'],{cwd:path.resolve(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let log='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',chunk=>{log=(log+chunk).slice(-10000)});
 server={url,dir,child};
 await expect.poll(async()=>{
  if(child.exitCode!==null)throw Error(log);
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
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascStatusRules33627?.takeWornEdge);
}
async function seed(page,{room=false,travel=false}={}){
 return page.evaluate(({room,travel,name})=>{
  init('Q003',room?['Aldric','Lyra']:['Aldric']);
  lobbySetMultiplayerControls('local','WORNEDGEFIXTURE','Aldric');lobbyClose();
  g.campaign.instanceId32537='worn-edge-native';
  g.activeHero=g.turnHero='Aldric';g.round=2;g.phase='Hero Phase';g.actions=3;g.adventureLog=[];g.hero={x:0,y:0};
  g.heroHand=[];g.heroDeck=[];g.heroDiscard=[];g.lyraHand=[];g.lyraDeck=[];g.lyraDiscard=[];
  g.conditions=[];
  const origin=g.tiles['0,0'];
  Object.assign(origin,{edges:travel?{E:1}:{},enc:false,revealResolved:true,visited:true,enemies:[]});
  const common=g.equipmentDecks.Common;
  const index=common.indexOf('EQ001');
  if(index<0)throw Error('The Common reward deck must contain the Rusted Shortsword.');
  common.unshift(common.splice(index,1)[0]);
  const reward=drawEquipmentReward('Common','Aldric');
  if(reward?.id!=='EQ001'||common.includes('EQ001'))throw Error('The stocked Sword did not transfer from the reward deck.');
  const item=g.inventory.Aldric.find(row=>row.id==='EQ001');
  equipInventoryItem('Aldric',item.key,item.instanceId);
  if(!ascStatusRules33627.wearWeapon(g,'Aldric','EQ001'))throw Error('Aldric did not equip the starting Sword.');
  const token='worn-edge-first-encounter';
  g.activeEncounter320={id:'EN001',name:'Goblin Roadblock',token,severity:1,origin:{x:0,y:0}};
  const hp=travel?1:22;
  origin.enemies=[{...encounterEnemy320('E003'),name,hp,max:hp,maxHp:hp,armor:1,encounterToken:token}];
  if(travel){
   const clearing=structuredClone(LOCS.find(tile=>tile.id==='L003'));
   g.tiles['1,0']={...clearing,edges:{W:1},enc:true,revealResolved:true,revealed:true,visited:false,enemies:[]};
   const roadblock=ENCS.find(card=>card.id==='EN001');
   g.encDeck=[{...structuredClone(roadblock),fixedSeverity:1}];g.encDiscard=[];
   g.forceNextEncounterSeverity320=1;
  }
  render();
  if(!room)return;
  g.adventureStarted32723=true;
  g.roomAuthority3300={version:'3.36.21',round:2,phase:'Hero Phase',turnHero:'Aldric',started:{Aldric:true,Lyra:false},
   actions:{Aldric:3,Lyra:0},startSeqByHero:{Aldric:1,Lyra:0},passed:{Aldric:false,Lyra:false},activationSeq:1,seq:4};
  const state=serializableGameState();state.adventureStarted32723=true;return state;
 },{room,travel,name});
}
function view(){
 const enemies=Object.values(g.tiles).flatMap(tile=>tile.enemies||[]);
 return {round:g.round,actions:g.actions,weapon:g.equipped.Aldric.Weapon,encounter:g.activeEncounter320?.token,
  used:g.statusActivation33627?.wornEdgeEncounter1061??null,
  enemies:Object.fromEntries(enemies.map(enemy=>[enemy.name,{hp:enemy.hp,armor:effArmor(enemy),baseArmor:enemy.armor}]))};
}
async function join(page,room,hero){
 await page.evaluate(({room,hero})=>{
  lobbySetMultiplayerControls('remote',room,hero);mpFreshNewGame32529=false;mpConnect();
 },{room,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}
async function basic(page){
 const button=page.locator('#attack');
 await expect(button).toBeEnabled();
 await button.click();
}

test('EQ001 uses Worn Edge again on the first Basic Attack in a newly revealed Travel Encounter',async({page})=>{
 await open(page);await seed(page,{travel:true});
 const initial=await page.evaluate(view);
 expect(initial.used).toBeNull();
 await basic(page);
 await expect.poll(async()=>(await page.evaluate(view)).enemies).toEqual({});
 const spent=await page.evaluate(view);
 expect(JSON.parse(spent.used)[1]).toBe(initial.encounter);
 await page.locator('#board .tile[data-key="1,0"] .tname').click();
 await page.waitForFunction(()=>pEnc?.card?.id==='EN001');
 await page.locator('#resolveEnc').click();
 await expect.poll(()=>page.evaluate(view)).toMatchObject({actions:1,enemies:{'Goblin Raider':{armor:1}}});
 const fresh=await page.evaluate(view);
 expect(fresh.encounter).not.toBe(initial.encounter);
 const expectedDamage=await page.evaluate(()=>Math.max(0,aldricBaseAttackValue()+1-effArmor(Object.values(g.tiles).flatMap(tile=>tile.enemies).find(enemy=>enemy.name==='Goblin Raider'))));
 await basic(page);
 const expectedHp=fresh.enemies['Goblin Raider'].hp-expectedDamage;
 await expect.poll(async()=>(await page.evaluate(view)).enemies).toEqual(expectedHp<=0?{}:{'Goblin Raider':{...fresh.enemies['Goblin Raider'],hp:expectedHp}});
 const attacked=await page.evaluate(view);
 expect(attacked.actions).toBe(0);
 expect(JSON.parse(attacked.used)[1]).toBe(fresh.encounter);
});

test('EQ001 adds exactly one damage to the first Basic Attack and keeps the spent receipt across two clients and rejoin',async({browser})=>{
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 try{
  await Promise.all([open(owner),open(peer)]);
  const state=await seed(owner,{room:true}),room='WORNEDGE'+Date.now();
  await fs.writeFile(path.join(server.dir,room+'.json'),JSON.stringify({room,state}));
  await join(owner,room,'Aldric');await join(peer,room,'Lyra');
  const before=await peer.evaluate(view);
  expect(before.enemies[name]).toEqual({hp:22,armor:1,baseArmor:1});
  expect(before.used).toBeNull();
  await basic(owner);
  await expect.poll(async()=>(await peer.evaluate(view)).actions).toBe(2);
  const first=await peer.evaluate(view),firstDamage=22-first.enemies[name].hp;
  const expectedFirst=await owner.evaluate(()=>aldricBaseAttackValue()+1-effArmor(g.tiles['0,0'].enemies[0]));
  expect(firstDamage).toBe(expectedFirst);
  const saved=JSON.parse(await fs.readFile(path.join(server.dir,room+'.json'),'utf8')).state.game;
  const consumed=saved.statusActivation33627?.wornEdgeEncounter1061;
  expect(JSON.parse(consumed)[1]).toBe(before.encounter);
  await owner.reload({waitUntil:'domcontentloaded'});
  await owner.waitForFunction(()=>window.ascEnemyRuntime1074?.ready());
  await join(owner,room,'Aldric');
  await expect.poll(async()=>(await owner.evaluate(view)).used).toBe(consumed);
  await owner.evaluate(()=>{if(ascRoomTurn33618.state()?.turnHero!=='Aldric')ascRoomTurn33618.claim()});
  await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  await basic(owner);
  await expect.poll(()=>peer.evaluate(view)).toMatchObject({actions:1,enemies:{[name]:{hp:22-2*firstDamage+1,armor:1}}});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});
