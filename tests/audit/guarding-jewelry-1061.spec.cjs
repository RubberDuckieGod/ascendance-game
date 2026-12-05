const {expect,test}=require('@playwright/test');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const {randomUUID}=require('node:crypto');
const fs=require('node:fs'),net=require('node:net'),os=require('node:os'),path=require('node:path');
let host;
test.beforeAll(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-jewelry-'));
 const listener=net.createServer().listen(0,'127.0.0.1');await once(listener,'listening');
 const port=listener.address().port;await new Promise(resolve=>listener.close(resolve));
 const processHandle=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','ignore','pipe']});
 let error='';processHandle.stderr.on('data',chunk=>error=(error+chunk).slice(-5000));
 host={dir,url:`http://127.0.0.1:${port}/`,processHandle};
 await expect.poll(async()=>{
  if(processHandle.exitCode!==null)throw Error(error);
  try{return (await fetch(host.url+'health')).ok}catch{return false}
 }).toBe(true);
});
test.afterAll(async()=>{
 if(!host)return;
 const cp=host.processHandle;
 if(cp.exitCode===null&&cp.signalCode===null){const finished=once(cp,'exit');cp.kill('SIGTERM');await finished;}
 fs.rmSync(host.dir,{recursive:true,force:true});
});
async function open(page){
 page.on('dialog',dialog=>dialog.dismiss());
 await page.goto(host.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascMechanics33621&&window.ascStatus33627?.ready());
}
function prepare({remote=false,engaged=false,worn=true}={}){
 init('Q003',remote?['Aldric','Lyra']:['Aldric']);lobbyClose();
 Object.assign(g,{activeHero:'Aldric',phase:'Hero Phase',round:2,hp:5,actions:3,conditions:[]});
 const origin=g.tiles['0,0'];Object.assign(origin,{enemies:[],visited:true,enc:false,traits:[],ongoing:'None.'});
 if(engaged){
  const enemy=encounterEnemy320('E001');Object.assign(enemy,{enemyUid1074:'guarding-enemy',attack:1});origin.enemies=[enemy];
 }
 if(remote){
  g.tiles['2,0']={...structuredClone(origin),name:'Peer Camp',enemies:[],edges:{}};
  Object.assign(g.lyra,{x:2,y:0,actions:3,conditions:[]});
 }
 g.equipped.Aldric={Weapon:null,Shield:null,Offhand:null,Armor:null,Accessory:[]};
 for(const id of ['EQ099','EQ102']){
  const stock=g.equipmentDecks[equipmentById(id).rarity],index=stock.indexOf(id);
  if(index<0)throw Error('Missing physical '+id+' stock');
  stock.splice(index,1);
  if(worn)g.equipped.Aldric.Accessory.push(id);else addInventoryItem('Aldric',id,'equipment',1);
 }
 render();
 if(remote){
  g.roomAuthority3300={version:'3.36.21',round:2,phase:'Hero Phase',turnHero:engaged?null:'Aldric',started:{Aldric:!engaged,Lyra:false},
   actions:{Aldric:engaged?0:3,Lyra:0},startSeqByHero:{Aldric:engaged?0:1,Lyra:0},activationSeq:1,seq:4};
  g.adventureStarted32723=true;const out=serializableGameState();out.adventureStarted32723=true;return out;
 }
}
function read(){return {hp:g.hp,actions:g.actions,equipped:[...g.equipped.Aldric.Accessory].filter(Boolean),
 armor:heroArmorValue('Aldric'),equipmentArmor:equipmentArmor('Aldric'),round:g.round};}
async function connect(page,room,hero){
 await page.evaluate(({room,hero})=>{lobbySetMultiplayerControls('remote',room,hero);mpFreshNewGame32529=false;mpConnect()},{room,hero});
 await page.waitForFunction(()=>mpConnected()&&mpJoinReady&&document.body.dataset.ascAdventureActive==='1',null,{timeout:15000});
}
async function roomFixture(page,browser,options){
 const context=await browser.newContext(),peer=await context.newPage(),room='JEWELRY'+randomUUID().toUpperCase();
 await Promise.all([open(page),open(peer)]);
 const saved=await page.evaluate(prepare,{...options,remote:true});
 fs.writeFileSync(path.join(host.dir,room+'.json'),JSON.stringify({room,state:saved}));
 await connect(page,room,'Aldric');await connect(peer,room,'Lyra');
 return {peer,room,close:()=>context.close()};
}
const check=(page,state)=>expect.poll(()=>page.evaluate(read),{timeout:13000}).toMatchObject(state);

async function equip(page,name){
 const inventory=page.locator('#inventoryOverlay');
 if(!await inventory.isVisible())await page.locator('#inventoryBtn').click();
 await inventory.locator('#inventoryList .invCard').filter({hasText:name}).getByRole('button',{name:'Equip',exact:true}).click();
}
const rest=page=>page.getByRole('button',{name:'Rest · 2 Actions',exact:true}).click();

test('EQ099 and EQ102 apply their printed bonuses only when equipped and the Guarding bonus ends above five Health',async({page})=>{
 await open(page);await page.evaluate(prepare,{worn:false});
 const base=(await page.evaluate(read)).armor;
 await check(page,{hp:5,armor:base,equipmentArmor:0,equipped:[]});
 await equip(page,'Band of Recovery');await equip(page,'Ring of Guarding');
 await check(page,{hp:5,armor:base+2,equipmentArmor:2,equipped:['EQ099','EQ102']});
 await page.locator('#inventoryOverlay').getByRole('button',{name:'Close',exact:true}).click();
 await rest(page);
 await check(page,{hp:9,actions:1,armor:base+1,equipmentArmor:1,equipped:['EQ099','EQ102']});
 await page.locator('#inventoryBtn').click();
 await page.locator('#equippedList .invCard').filter({hasText:'Ring of Guarding'}).getByRole('button',{name:'Unequip',exact:true}).click();
 await check(page,{hp:9,armor:base,equipmentArmor:0,equipped:['EQ099']});
 await page.evaluate(()=>applyLoadedSave(buildSaveFile('Jewelry after Rest')));
 await check(page,{hp:9,actions:1,armor:base,equipped:['EQ099']});
});

test('EQ099 room Rest restores four Health without retaining the low-Health EQ102 Armor bonus',async({page,browser})=>{
 test.setTimeout(60000);
 const fixture=await roomFixture(page,browser,{});
 try{
  const before=await page.evaluate(read);
  expect(before).toMatchObject({hp:5,actions:3,equipmentArmor:2,equipped:['EQ099','EQ102']});
  await rest(page);
  const expected={hp:9,actions:1,armor:before.armor-1,equipmentArmor:1,equipped:['EQ099','EQ102']};
  await check(page,expected);await check(fixture.peer,expected);
  const disk=JSON.parse(fs.readFileSync(path.join(host.dir,fixture.room+'.json'),'utf8')).state.game;
  expect(disk.hp).toBe(9);expect(disk.actions).toBe(1);
  await fixture.peer.reload({waitUntil:'domcontentloaded'});
  await fixture.peer.waitForFunction(()=>window.ascMechanics33621);
  await connect(fixture.peer,fixture.room,'Lyra');await check(fixture.peer,expected);
 }finally{await fixture.close()}
});

test('EQ102 contributes its low-Health Armor to the actual room Enemy Attack',async({page,browser})=>{
 test.setTimeout(65000);
 const fixture=await roomFixture(page,browser,{engaged:true});
 try{
  const before=await page.evaluate(read);
  expect(before).toMatchObject({hp:5,equipmentArmor:2,equipped:['EQ099','EQ102']});
  for(const client of [page,fixture.peer])await client.evaluate(()=>{
   Math.random=()=>0;
   const old=log;window.guardingAttackTrace=[];
   window.log=function(line){guardingAttackTrace.push(String(line));return old.apply(this,arguments)};
  });
  for(const [client,hero] of [[page,'Aldric'],[fixture.peer,'Lyra']]){
   await client.evaluate(()=>ascRoomTurn33618.claim());
   await client.waitForFunction(who=>ascRoomTurn33618.state()?.turnHero===who,hero);
   await client.evaluate(()=>ascRoomTurn33618.end());
  }
  const decline=page.locator('#reactionOverlay #declineReaction');
  const advanced=page.waitForFunction(()=>g.round===3&&g.phase==='Hero Phase');
  const visible=decline.waitFor({state:'visible',timeout:12000});
  if(await Promise.race([advanced.then(()=>false),visible.then(()=>true)]))await decline.click();
  await advanced;
  const readSave=()=>JSON.parse(fs.readFileSync(path.join(host.dir,fixture.room+'.json'),'utf8')).state.game;
  const saved=readSave();
  const traces=await Promise.all([page,fixture.peer].map(client=>client.evaluate(()=>({hp:g.hp,tiles:Object.keys(g.tiles),
   trace:guardingAttackTrace.slice(-24),log:g.adventureLog.slice(0,18)}))));
  const lines=[...saved.adventureLog,...traces.flatMap(t=>t.trace)];
  const source=lines.find(line=>/ENEMY ATTACK.*Aldric.*Effective Armor/.test(line));
  expect(source,JSON.stringify({savedHp:saved.hp,traces})).toBeTruthy();
  const attack=source.match(/Enemy Attack (\d+) · Effective Armor (\d+) · Pre-Reaction Damage (\d+)/);
  expect(Number(attack[2])).toBe(before.armor);
  const remaining=before.hp-Number(attack[3]);
  expect(remaining).toBeGreaterThan(0);
  expect(remaining).toBeLessThan(before.hp);
  await check(page,{round:3,hp:remaining});await check(fixture.peer,{round:3,hp:remaining});
  await expect.poll(()=>readSave(),{timeout:13000}).toMatchObject({round:3,hp:remaining});
 }finally{await fixture.close()}
});
