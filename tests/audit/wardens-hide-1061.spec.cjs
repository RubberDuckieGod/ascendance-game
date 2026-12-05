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
async function canonicalGame(page){
 const at=await page.evaluate(()=>{const at=wardenPackets.length;mpSend('REQUEST_STATE',{});return at});
 await page.waitForFunction(at=>wardenPackets.slice(at).some(m=>m.type==='ROOM_STATE'),at);
 return page.evaluate(at=>wardenPackets.slice(at).find(m=>m.type==='ROOM_STATE').data.game,at);
}
async function canonical(page){return snapshot(await canonicalGame(page))}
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
  const wearerArmor=await page.evaluate(()=>equipmentArmor('Aldric'));
  await attack(page);
  await expect.poll(()=>read(page)).toMatchObject({enemyHp:Math.max(0,b.enemyHp-base-bonus),actions:a.actions-2});
  await gear(page,false);
  await expect.poll(()=>read(page)).toMatchObject({armor:null,carried:1});
  const unarmored=await page.evaluate(()=>equipmentArmor('Aldric'));
  expect(wearerArmor-unarmored).toBe(3);
  const c=await read(page);
  if(c.enemyHp>0){
   await attack(page);
   await expect.poll(()=>read(page)).toMatchObject({enemyHp:Math.max(0,c.enemyHp-base)});
  }
 }
});

gameTest('EQ085 Beast-Touched and the authoritative room agree on one extra Warg damage after native equip',async({browser,server})=>{
 test.setTimeout(100000);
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
  await expect.poll(()=>canonical(actor),{timeout:15000}).toMatchObject(expected);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

function prepareRootVein(online){
 init('Q039',online?['Aldric','Lyra']:['Aldric']);
 lobbyClose();
 const W=ascEnemyWorld1074;
 const route=g.pool.find(tile=>tile.id==='L137'),den=g.pool.find(tile=>tile.id==='L139');
 if(!route||!den)throw Error('Q039 needs its printed Fungal Hollow and Blightheart Den cards.');
 const opening=g.tiles['0,0'],entry=legal(route,heroPos('Aldric'))[0];
 if(!entry)throw Error('Fungal Hollow needs an open approach from the Q039 start.');
 Object.assign(opening,{visited:true,revealed:true,revealResolved:true,enemies:[]});
 g.tiles[key(entry.x,entry.y)]={...route,edges:entry.edges,visited:true,revealed:true,revealResolved:true,enemies:[]};
 const placement=legal(den,entry)[0];
 if(!placement)throw Error('Blightheart Den needs an open approach from Fungal Hollow.');
 const denKey=key(placement.x,placement.y);
 g.tiles[denKey]={...den,edges:placement.edges,visited:true,revealed:true,revealResolved:true,enemies:[]};
 g.pool=g.pool.filter(tile=>![route.id,den.id].includes(tile.id));
 g.campaign.instanceId32537='warden-trailwise-q039';
 g.partyQuestItems=g.partyQuestItems.filter(item=>(item?.id||item)!=='LT173');
 g.campaign.c4FirstCureDistilled=false;
 g.campaign.c34Quest.flags.revealed.L137=true;
 if(!W.q039RevealDen(g,denKey).changed)throw Error('Could not prepare the canonical Q039 Den and Veins.');
 const deck=g.equipmentDecks.Epic,index=deck.indexOf('EQ085');
 if(index<0)throw Error('Missing the physical Epic Warden’s Hide.');
 deck.splice(index,1);
 const old=g.equipped.Aldric.Armor;
 if(old)addInventoryItem('Aldric',old,'equipment',1);
 g.equipped.Aldric.Armor='EQ085';
 Object.assign(g.hero,{x:placement.x,y:placement.y});
 Object.assign(g,{round:3,phase:'Hero Phase',activeHero:'Aldric',actions:3,hp:12,adventureStarted32723:true});
 if(online)Object.assign(g.lyra,{x:placement.x,y:placement.y});
 else lobbySetMultiplayerControls('local','WARDEN-VEIN','Aldric');
 render();
 const state=serializableGameState();
 state.adventureStarted32723=true;
 return state;
}
function rootVeinState(game){
 const W=game.enemyRules1074;
 return {hp:game.hp,lyraHp:game.partyHeroes.includes('Lyra')?game.lyra.hp:null,
  actions:game.actions,armor:game.equipped.Aldric.Armor,
  spent:game.equipmentLoot33612?.eq085Enc||null,lyraSpent:game.lyra?.equipmentLoot33612?.eq085Enc||null,
  vein:game.campaign.c34Quest.objectives['L139#0'].hp,
  pending:W.pending.filter(effect=>effect.sourceId==='Q039').length};
}
const rootView=page=>page.evaluate(fn=>(0,eval)('('+fn+')')(g),rootVeinState.toString());
function chooseSporeDamage(page,choices){
 page.on('dialog',dialog=>{
  const damage=dialog.message().match(/^([0-9]+)\. Suffer 1 damage$/m);
  if(!damage||!dialog.message().includes('Root Vein Spore Burst'))return dialog.dismiss();
  choices.push(dialog.message());
  return dialog.accept(damage[1]);
 });
}
async function damageFirstVein(page){
 const button=page.locator('#questObjectivePanel').getByRole('button',{name:/^Damage Root Vein 1/});
 const before=await rootView(page);
 expect(before).toMatchObject({vein:2,armor:'EQ085',spent:null});
 await button.click();
 await expect.poll(()=>rootView(page)).toMatchObject({vein:1,actions:before.actions-1});
 await button.click();
 return before;
}
gameTest('EQ085 Trailwise prevents the chosen first Q039 Root Vein Spore Burst in solo and persists through reload',async({page,server})=>{
 await open(page,server);
 const choices=[];
 chooseSporeDamage(page,choices);
 await page.evaluate(prepareRootVein,false);
 const before=await damageFirstVein(page),expected={...before,actions:before.actions-2,vein:0,spent:expect.stringContaining('Q039')};
 await expect.poll(()=>rootView(page)).toMatchObject(expected);
 expect(choices).toHaveLength(1);
 const save=await page.evaluate(()=>buildSaveFile('Trailwise after the Root Vein'));
 await open(page,server);
 await page.evaluate(payload=>{
  lobbySetMultiplayerControls('local','WARDEN-VEIN','Aldric');lobbyClose();applyLoadedSave(payload);
 },save);
 await expect.poll(()=>rootView(page)).toMatchObject(expected);
});

gameTest('EQ085 Trailwise protects only the wearer in two native Q039 Spore Burst choices and survives room rejoin',async({browser,server})=>{
 test.setTimeout(100000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [actor,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 const code=`WARDEN-VEIN-${Date.now()}`,actorChoices=[],peerChoices=[];
 try{
  await Promise.all([open(actor,server),open(peer,server)]);
  chooseSporeDamage(actor,actorChoices);
  chooseSporeDamage(peer,peerChoices);
  const state=await actor.evaluate(prepareRootVein,true);
  fs.writeFileSync(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state}));
  await join(actor,code,'Aldric');await join(peer,code,'Lyra');
  await expect.poll(async()=>{
   await actor.evaluate(()=>{const turn=ascRoomTurn33618.state();if(turn&&!turn.turnHero&&!turn.passed.Aldric)ascRoomTurn33618.claim()});
   return actor.evaluate(()=>ascRoomTurn33618.state()?.turnHero);
  },{timeout:18000}).toBe('Aldric');
  const before=await damageFirstVein(actor);
  const expected={...before,lyraHp:before.lyraHp-1,actions:before.actions-2,vein:0,spent:expect.stringContaining('Q039')};
  for(const page of [actor,peer])await expect.poll(()=>rootView(page),{timeout:15000}).toMatchObject(expected);
  expect(rootVeinState(await canonicalGame(peer))).toMatchObject(expected);
  expect(actorChoices).toHaveLength(1);
  expect(peerChoices).toHaveLength(1);
  await actor.evaluate(()=>mpSocket.close());
  await actor.waitForFunction(()=>!mpConnected());
  await open(actor,server);await join(actor,code,'Aldric');
  await expect.poll(()=>rootView(actor),{timeout:15000}).toMatchObject(expected);
  expect(rootVeinState(await canonicalGame(actor))).toMatchObject(expected);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});
