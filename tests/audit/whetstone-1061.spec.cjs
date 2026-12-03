const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const net=require('node:net');
const {spawn}=require('node:child_process');
const {once}=require('node:events');

let server;
test.beforeAll(async()=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'asc-whetstone-'));
 const port=await new Promise((resolve,reject)=>{
  const listener=net.createServer();
  listener.on('error',reject);
  listener.listen(0,'127.0.0.1',()=>{
   const port=listener.address().port;
   listener.close(()=>resolve(port));
  });
 });
 const child=spawn(process.execPath,['server.js'],{
  cwd:path.resolve(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:directory},
  stdio:['ignore','pipe','pipe']
 });
 let output='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',chunk=>output=(output+chunk).slice(-10000));
 const url=`http://127.0.0.1:${port}/`;
 server={directory,url,async close(){
  if(child.exitCode===null){const exited=once(child,'exit');child.kill('SIGTERM');await exited}
  fs.rmSync(directory,{recursive:true,force:true});
 }};
 await expect.poll(async()=>{
  if(child.exitCode!==null)throw Error(output);
  try{return(await fetch(url+'health')).ok}catch{return false}
 },{timeout:15000}).toBe(true);
});
test.afterAll(async()=>server?.close());

const ready=page=>page.waitForFunction(()=>window.ascWhetstone1061&&window.ascMechanics33621&&
 window.ascStatus33627?.ready()&&window.ascEnemyRuntime1074?.ready(),null,{timeout:20000});
async function open(page){
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await ready(page);
}
function prepare({room=false,armed=true,orb=false}={}){
 init('Q003',room?['Aldric','Lyra']:['Aldric']);
 lobbyClose();
 g.activeHero='Aldric';
 g.round=3;
 g.phase='Hero Phase';
 g.hp=12;
 g.actions=room?0:3;
 g.conditions=[];
 Object.assign(g.hero,{x:0,y:0});
 Object.assign(g.lyra,{x:0,y:0,hp:8,conditions:[],actions:0});
 const enemy={...encounterEnemy320('E001'),enemyId:'E001',name:'Whetstone target',hp:40,max:40,conditions:['Rooted']};
 Object.assign(g.tiles['0,0'],{
  id:'L001',name:'Open Forest',terrain:'Forest',visited:true,revealed:true,
  firstVisitUsed:true,firstVisitTriggered:true,enc:false,traits:[],enemies:[enemy]
 });
 g.pool=[];
 g.lootDiscard=[];
 for(const hero of g.partyHeroes){
  const weapon=hero!=='Aldric'||armed?'EQ046':null;
  g.equipped[hero]={Weapon:weapon,Offhand:null,Shield:null,Armor:null,Accessory:[]};
  g.inventory[hero]=weapon?[{id:weapon,key:`equipment:${weapon}`,kind:'equipment',qty:1}]:[];
 }
 g.inventory.Aldric.push({id:'LT028',key:'loot:LT028',kind:'loot',qty:2});
 if(orb)g.inventory.Aldric.push({id:'LT150',key:'loot:LT150',kind:'loot',qty:1});
 if(room)g.adventureStarted32723=true;
 render();
 if(!room)return;
 const saved=serializableGameState();
 saved.adventureStarted32723=true;
 saved.game.roomAuthority3300={version:'3.36.21',round:3,phase:'Hero Phase',turnHero:null,
  started:{Aldric:false,Lyra:false},actions:{Aldric:0,Lyra:0},startSeqByHero:{Aldric:0,Lyra:0},activationSeq:0,seq:4};
 return saved;
}
function snapshot(game=g){
 const weaponId=game.equipped.Aldric.Weapon;
 return {round:game.round,actions:game.actions,qty:game.inventory.Aldric.find(row=>row.id==='LT028')?.qty||0,
  discard:game.lootDiscard,health:game.tiles['0,0'].enemies[0]?.hp,weaponId,
  bonus:window.ascWhetstone1061.bonus(game,'Aldric',{weaponId})};
}
async function useWhetstone(page){
 await page.locator('#inventoryBtn').click({timeout:12000});
 await page.locator('#inventoryScreen .invCard').filter({hasText:'LT028'}).getByRole('button',{name:'Use',exact:true}).click({timeout:12000});
 await page.locator('#inventoryOverlay').getByRole('button',{name:'Close',exact:true}).click({timeout:12000});
}
const attack=page=>page.locator('#attack').click({timeout:12000});
const fixedRoll=page=>page.evaluate(()=>{Math.random=()=>0.3});
function dialogs(page,answers=[],seen=[]){
 page.on('dialog',dialog=>{
  if(dialog.type()==='confirm'&&/Use Whetstone on/i.test(dialog.message())){
   seen.push(dialog.message());
   return (answers.length?answers.shift():true)?dialog.accept():dialog.dismiss();
  }
  return dialog.dismiss();
 });
}
function observeRoomCommands(page){
 const traffic={use:[],attacks:[],acknowledgements:[]};
 page.on('websocket',socket=>{
  socket.on('framesent',({payload})=>{
   const {type,data}=JSON.parse(payload.toString());
   if(type==='MECHANICS_COMMAND'&&data?.op==='USE_WHETSTONE_1061')traffic.use.push(data);
   if(type==='COMBAT_COMMAND'&&data?.weaponAttack33621)traffic.attacks.push(data);
  });
  socket.on('framereceived',({payload})=>{
   const {type,data}=JSON.parse(payload.toString());
   if(type==='MECHANICS_COMMAND_ACK'||type==='COMBAT_COMMAND_ACK')traffic.acknowledgements.push(data.id);
  });
 });
 return traffic;
}
async function connect(page,code,hero){
 await page.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpFreshNewGame32529=false;mpConnect()},{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1',null,{timeout:16000});
}
async function claim(page){
 await page.locator('#startTurn33618').click({timeout:12000});
 await page.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric',null,{timeout:10000});
}

test('LT028 solo Whetstone spends and discards one item for exactly the next weapon attack',async({page})=>{
 test.setTimeout(60000);
 const prompts=[];
 await open(page);
 dialogs(page,[false,true],prompts);
 await page.evaluate(prepare,{});
 await fixedRoll(page);
 await attack(page);
 const baseline=40-(await page.evaluate(snapshot)).health;
 expect(baseline).toBeGreaterThan(1);
 await page.evaluate(prepare,{});
 await fixedRoll(page);
 const before=await page.evaluate(snapshot);
 expect(before).toEqual({round:3,actions:3,qty:2,discard:[],health:40,weaponId:'EQ046',bonus:0});
 await useWhetstone(page);
 expect(await page.evaluate(snapshot)).toEqual(before);
 await useWhetstone(page);
 const applied={...before,actions:2,qty:1,discard:['LT028'],bonus:1};
 await expect.poll(()=>page.evaluate(snapshot)).toEqual(applied);
 expect(prompts).toHaveLength(2);
 expect(prompts.every(prompt=>/Longbow/i.test(prompt))).toBe(true);
 await attack(page);
 await expect.poll(()=>page.evaluate(snapshot)).toEqual({...applied,actions:1,health:40-baseline-1,bonus:0});
 await attack(page);
 await expect.poll(()=>page.evaluate(snapshot)).toEqual({...applied,actions:0,health:40-2*baseline-1,bonus:0});
});

test('LT028 solo Whetstone refuses an unarmed Hero and expires at turn end',async({page})=>{
 test.setTimeout(60000);
 const prompts=[];
 await open(page);
 dialogs(page,[],prompts);
 await page.evaluate(prepare,{armed:false});
 const unarmed=await page.evaluate(snapshot);
 expect(unarmed).toMatchObject({actions:3,qty:2,discard:[],weaponId:null,bonus:0});
 await useWhetstone(page);
 expect(await page.evaluate(snapshot)).toEqual(unarmed);
 expect(prompts).toHaveLength(0);
 await page.evaluate(prepare,{});
 await fixedRoll(page);
 await attack(page);
 const baseline=40-(await page.evaluate(snapshot)).health;
 expect(baseline).toBeGreaterThan(1);
 await page.evaluate(prepare,{orb:true});
 await fixedRoll(page);
 await useWhetstone(page);
 const active={round:3,actions:2,qty:1,discard:['LT028'],health:40,weaponId:'EQ046',bonus:1};
 await expect.poll(()=>page.evaluate(snapshot)).toEqual(active);
 const token=await page.evaluate(()=>g.statusActivation33627.start);
 await page.getByRole('button',{name:'End turn / Orb of Ages',exact:true}).click({timeout:12000});
 await page.waitForFunction(token=>g.statusActivation33627.start!==token,token);
 await expect.poll(()=>page.evaluate(snapshot)).toEqual({...active,actions:3,bonus:0});
 await attack(page);
 await expect.poll(()=>page.evaluate(snapshot)).toEqual({...active,actions:2,health:40-baseline,bonus:0});
});

test('LT028 room Whetstone survives rejoin and adds one damage to one canonical weapon attack',async({browser})=>{
 test.setTimeout(110000);
 const ownerContext=await browser.newContext();
 const peerContext=await browser.newContext();
 const owner=await ownerContext.newPage(),peer=await peerContext.newPage();
 const traffic=observeRoomCommands(owner);
 const code=`WHETSTONE${Date.now()}`,file=path.join(server.directory,`${code}.json`);
 try{
  await open(owner);await open(peer);
  const saved=await owner.evaluate(prepare,{room:true});
  fs.writeFileSync(file,JSON.stringify({room:code,state:saved}));
  dialogs(owner);dialogs(peer);
  await connect(owner,code,'Aldric');
  await connect(peer,code,'Lyra');
  await claim(owner);
  const both=expected=>Promise.all([owner,peer].map(page=>expect.poll(()=>page.evaluate(snapshot),{timeout:15000}).toMatchObject(expected)));
  const disk=()=>owner.evaluate(snapshot,JSON.parse(fs.readFileSync(file,'utf8')).state.game);
  const start={round:3,actions:3,qty:2,discard:[],health:40,weaponId:'EQ046',bonus:0};
  await both(start);
  const activation=await owner.evaluate(()=>g.statusActivation33627.start);
  await useWhetstone(owner);
  const applied={...start,actions:2,qty:1,discard:['LT028'],bonus:1};
  await both(applied);
  await expect.poll(disk).toEqual(applied);
  expect(traffic.use).toHaveLength(1);
  expect(traffic.use[0]).toMatchObject({itemKey:'loot:LT028',weaponId:'EQ046'});
  await expect.poll(()=>traffic.acknowledgements.filter(ack=>ack===traffic.use[0].id).length).toBe(1);

  await owner.reload({waitUntil:'domcontentloaded'});
  await ready(owner);
  dialogs(owner);
  await connect(owner,code,'Aldric');
  if(await owner.evaluate(()=>ascRoomTurn33618.state()?.turnHero)!=='Aldric')await claim(owner);
  await both(applied);
  expect(await owner.evaluate(()=>g.statusActivation33627.start)).toBe(activation);
  await fixedRoll(owner);
  await attack(owner);
  await expect.poll(async()=>(await disk()).health).toBeLessThan(40);
  const firstHealth=(await disk()).health;
  await both({...applied,actions:1,health:firstHealth,bonus:0});
  await attack(owner);
  await expect.poll(async()=>(await disk()).health).toBeLessThan(firstHealth);
  const secondHealth=(await disk()).health;
  const normalDamage=firstHealth-secondHealth;
  expect(normalDamage).toBeGreaterThan(1);
  expect(40-firstHealth).toBe(normalDamage+1);
  await both({...applied,actions:0,health:secondHealth,bonus:0});
  expect(await disk()).toEqual({...applied,actions:0,health:secondHealth,bonus:0});
  expect(traffic.attacks).toHaveLength(2);
  await expect.poll(()=>traffic.attacks.every(a=>traffic.acknowledgements.filter(ack=>ack===a.id).length===1)).toBe(true);
 }finally{await Promise.allSettled([ownerContext.close(),peerContext.close()])}
});
