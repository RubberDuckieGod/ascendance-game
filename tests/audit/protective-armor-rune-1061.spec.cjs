'use strict';

const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises'),net=require('node:net'),os=require('node:os'),path=require('node:path');
const {spawn}=require('node:child_process'),{once}=require('node:events');
const downtime=require('../../public/downtime-rules-33622.js');
const instances=require('../../public/equipment-instances-1061.js');

let server;
test.beforeAll(async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-protective-rune-'));
 const listener=net.createServer().listen(0,'127.0.0.1');
 await once(listener,'listening');
 const port=listener.address().port;
 await new Promise(resolve=>listener.close(resolve));
 const url=`http://127.0.0.1:${port}/`;
 const child=spawn(process.execPath,['server.js'],{cwd:path.join(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let logs='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',chunk=>logs=(logs+chunk).slice(-10000));
 server={url,dir,child};
 await expect.poll(async()=>{
  if(child.exitCode!==null)throw Error(logs);
  try{return (await fetch(url+'health')).ok}catch(_){return false}
 },{timeout:15000}).toBe(true);
});
test.afterAll(async()=>{
 if(!server)return;
 const {child,dir}=server;
 if(child.exitCode===null&&child.signalCode===null){const done=once(child,'exit');child.kill('SIGTERM');await done}
 await fs.rm(dir,{recursive:true,force:true});
});

async function open(page){
 page.on('dialog',dialog=>dialog.dismiss());
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>ascEnemyRuntime1074?.ready()&&ascRoomTurn33618&&ascEquipmentInstances1061&&LOCS.some(tile=>tile.id==='L207'));
 await page.evaluate(()=>{
  window.runePackets=[];
  const handle=mpHandleMessage;
  mpHandleMessage=function(message){runePackets.push(message);return handle.apply(this,arguments)};
 });
}

async function prepare(page,online){
 return page.evaluate(online=>{
  init('Q003',online?['Aldric','Lyra']:['Aldric']);lobbyClose();
  const site={id:'L000',name:'Stonebrook',terrain:'Urban',edges:{},enemies:[],revealed:true,visited:true,
   revealResolved:true,facilities:['Enchanting Table']};
  const desert=structuredClone(LOCS.find(tile=>tile.id==='L207'));
  g.tiles={'0,0':site};
  Object.assign(g.campaign,{instanceId32537:'protective-armor-rune',downtime:true,day:2,
   lastQuestOutcome:{quest:'Q003',day:1,outcome:'Completed'},professionMastery3280:{Enchanting:4},
   afterQuestExplore32920:{active:false}});
  g.inventory.Aldric=[{key:'loot:LT069',kind:'loot',id:'LT069',qty:2},{key:'loot:LT061',kind:'loot',id:'LT061',qty:1}];
  g.equipped.Aldric={Weapon:'EQ002',Armor:'EQ082',Shield:null,Offhand:null,Accessory:[]};
  Object.assign(g,{gold:50,round:1,hp:heroMaxHp('Aldric'),actions:3,hero:{x:0,y:0},conditions:[],activeHero:'Aldric',phase:'Hero Phase'});
  const hasDefense=card=>['Brace','Raise Shield','Interpose'].includes(card.name);
  for(const field of ['heroHand','heroDeck','heroDiscard'])g[field]=g[field].filter(card=>!hasDefense(card));
  const state=serializableGameState();
  state.adventureStarted32723=state.game.adventureStarted32723=true;
  const attackers=['E051','E112'].map(id=>encounterEnemy320(id));
  return {state,desert,attackers};
 },online);
}

function equipRune({state}){
 const {game}=state;
 expect(downtime.act(game,'Aldric','Craft').error).toBeUndefined();
 const quote=downtime.craftState(game,'Aldric','CR184');
 expect(quote.error).toBeUndefined();
 const target=quote.targets.find(option=>option.source==='equipped'&&option.slot==='Armor');
 expect(target).toBeDefined();
 const result=downtime.craft(game,'Aldric','CR184',{targetReference:target.reference,commandId:'armor-rune-fixture'});
 expect(result.error).toBeUndefined();
 expect(instances.protectiveRuneArmor(game,'Aldric')).toBe(1);
 return instances.equippedAt(game,'Aldric','Armor').instanceId;
}

function enterBattle({state,desert,attackers},online){
 const {game}=state;
 game.campaign.downtime=false;
 delete game.campaign.lastQuestOutcome;
 game.tiles={'0,0':{...desert,edges:{},revealed:true,visited:true,revealResolved:true,enc:false,enemies:attackers}};
 if(online){
  game.tiles['3,0']={...game.tiles['0,0'],enemies:[]};
  Object.assign(game.lyra,{x:3,y:0,actions:3});
 }
 game.adventureLog=[];
 return state;
}

async function round(page){
 const hits=[];
 for(let count=0;count<2;count++){
  const decline=page.locator('#declineReaction');
  await expect(decline).toBeVisible({timeout:15000});
  hits.push(await page.locator('#reactionText').innerText());
  await decline.click();
 }
 await page.waitForFunction(()=>g.round===2&&g.phase==='Hero Phase',null,{timeout:20000});
 return hits;
}

function expectBattle(state,{health,armor,bonus,dialogs}){
 const logs=state.adventureLog.map(row=>typeof row==='string'?row:row.message||row.text);
 let total=0;
 for(const [name,ignore]of [['Shale Crawler',0],['Solar Archer',1]]){
  const attack=logs.find(line=>line?.includes('ENEMY ATTACK — '+name));
  const math=attack?.match(/d6 (\d+) · Enemy Attack (\d+) · Effective Armor (\d+) · Pre-Reaction Damage (\d+)/);
  expect(math,attack||name).not.toBeNull();
  const [die,value,applied,damage]=math.slice(1).map(Number);
  expect(applied,name).toBe(Math.max(0,armor+bonus-ignore));
  expect(damage,name).toBe(Math.max(1,die+value-applied));
  const prompt=dialogs.find(line=>line.includes(name));
  expect(prompt,name).toContain(`Roll ${die} + Attack ${value} − Armor ${applied} = ${damage} damage`);
  total+=damage;
 }
 expect(state.hp).toBe(health-total);
}

test('Protective Armor Rune applies to each Solo Enemy Attack while its exact Armor is worn',async({page})=>{
 test.setTimeout(70000);
 await open(page);
 const physical=await prepare(page,false);
 await page.evaluate(state=>{
  lobbySetMultiplayerControls('local','SOLO-RUNE','Aldric');
  lobbyClose();applySerializedGameState(state);
  if(ascDowntimeRules33622.act(g,'Aldric','Craft').error)throw Error('Choose the Craft activity.');
  render();
 },physical.state);
 const inventory=page.locator('#inventoryOverlay');
 await page.locator('#inventoryBtn').click();
 await page.locator('#invTabCrafting').click();
 await inventory.locator('#craftSearch').fill('CR184');
 const recipe=inventory.locator('.craftRecipe').filter({hasText:'CR184'});
 const target=recipe.getByLabel('Equipment to etch');
 await expect(target.locator('option').filter({hasText:'Leather Jerkin · Armor'})).toHaveCount(1);
 await target.selectOption({label:'Leather Jerkin · Armor'});
 await recipe.getByRole('button',{name:'Craft and install'}).click();
 await inventory.getByRole('button',{name:'Close',exact:true}).click();
 const installed={...physical,state:await page.evaluate(()=>serializableGameState())};
 const instance=instances.equippedAt(installed.state.game,'Aldric','Armor').instanceId;
 expect(installed.state.game.gold).toBe(0);
 expect(installed.state.game.lootDiscard).toEqual(['LT069','LT069','LT061']);
 const examples=[{fixture:installed,bonus:1},{fixture:physical,bonus:0}];
 for(const {fixture,bonus}of examples){
  const state=enterBattle(fixture,false);
  const {armor,health,hazardDamage}=await page.evaluate(state=>{
   lobbySetMultiplayerControls('local','SOLO-RUNE','Aldric');lobbyClose();applySerializedGameState(state);
   Math.random=()=>0.25;
   const before=g.hp;
   ascEnemyWorld1074.apply(g,{type:'damage',targetId:'Aldric',amount:2,hazard:true,ability:'Test hazard'});
   const hazardDamage=before-g.hp;
   g.hp=before;render();
   return {armor:heroArmorValue('Aldric'),health:g.hp,hazardDamage};
  },state);
  expect(hazardDamage).toBe(2);
  await page.locator('#pass32521').click();
  const dialogs=await round(page);
  const settled=await page.evaluate(()=>serializableGameState().game);
  expectBattle(settled,{health,armor,bonus,dialogs});
  expect(instances.equippedAt(settled,'Aldric','Armor')?.instanceId).toBe(bonus?instance:undefined);
 }
});

async function join(page,code,hero){
 await page.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpFreshNewGame32529=false;mpConnect();},{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}

async function pass(page,hero){
 await page.evaluate(()=>ascRoomTurn33618.claim());
 await page.waitForFunction(hero=>ascRoomTurn33618.state()?.turnHero===hero,hero);
 await page.evaluate(()=>ascRoomTurn33618.end());
}

test('Protective Armor Rune changes the authenticated two-client Enemy Phase and persists at rejoin',async({browser})=>{
 test.setTimeout(90000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 const code='ARMORRUNE'+Date.now(),filename=path.join(server.dir,code+'.json');
 try{
  await Promise.all([open(owner),open(peer)]);
  const fixture=await prepare(owner,true),instance=equipRune(fixture);
  await fs.writeFile(filename,JSON.stringify({room:code,state:enterBattle(fixture,true)}));
  await join(owner,code,'Aldric');await join(peer,code,'Lyra');
  const {armor,health}=await owner.evaluate(()=>({armor:heroArmorValue('Aldric'),health:g.hp}));
  expect(await owner.evaluate(()=>ascEquipmentInstances1061.protectiveRuneArmor(g,'Aldric'))).toBe(1);
  for(const page of [owner,peer])await page.evaluate(()=>{Math.random=()=>0.25});
  await pass(owner,'Aldric');await pass(peer,'Lyra');
  const dialogs=await round(owner);
  await expect.poll(async()=>{
   const saved=JSON.parse(await fs.readFile(filename,'utf8')).state.game;
   return saved.round;
  },{timeout:20000}).toBe(2);
  const saved=JSON.parse(await fs.readFile(filename,'utf8')).state.game;
  expectBattle(saved,{health,armor,bonus:1,dialogs});
  expect(instances.equippedAt(saved,'Aldric','Armor')?.instanceId).toBe(instance);
  await expect.poll(()=>peer.evaluate(()=>g.hp),{timeout:15000}).toBe(saved.hp);
  await owner.reload({waitUntil:'domcontentloaded'});await join(owner,code,'Aldric');
  await expect.poll(()=>owner.evaluate(()=>({hp:g.hp,rune:ascEquipmentInstances1061.protectiveRuneArmor(g,'Aldric')})))
   .toEqual({hp:saved.hp,rune:1});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});
