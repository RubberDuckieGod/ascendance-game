'use strict';
const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises'),os=require('node:os'),net=require('node:net'),path=require('node:path');
const {spawn}=require('node:child_process'),{once}=require('node:events');
let server;
test.beforeAll(async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-beyond-motion-'));
 const listener=net.createServer().listen(0,'127.0.0.1');await once(listener,'listening');
 const port=listener.address().port;await new Promise(resolve=>listener.close(resolve));
 const child=spawn(process.execPath,['--preserve-symlinks','server.js'],{cwd:path.join(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let output='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',data=>{output=(output+data).slice(-8000)});
 server={dir,child,url:`http://127.0.0.1:${port}/`};
 await expect.poll(async()=>{if(child.exitCode!==null)throw Error(output);try{return (await fetch(server.url+'health')).ok}catch(_){return false}}).toBe(true);
});
test.afterAll(async()=>{
 if(!server)return;
 if(server.child.exitCode===null&&server.child.signalCode===null){const done=once(server.child,'exit');server.child.kill();await done}
 await fs.rm(server.dir,{recursive:true,force:true});
});
async function visit(page){
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascLevel3360&&window.ascKaelBeyondMotion1061);
 await page.evaluate(()=>{
  window.beyondPackets=[];
  const before=mpHandleMessage;
  mpHandleMessage=function(packet){beyondPackets.push(packet);return before.apply(this,arguments)};
 });
}
async function join(page,room,hero){
 await page.evaluate(({room,hero})=>{lobbySetMultiplayerControls('remote',room,hero);mpFreshNewGame32529=false;mpConnect()},{room,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}
function setup(local){
 init('Q003',['Kael','Aldric']);lobbyClose();
 if(local)lobbySetMultiplayerControls('local','LOCAL-BEYOND-MOTION','Kael');
 Object.assign(g.campaign,{instanceId32537:'native-beyond-motion',downtime:false});
 g.xp.Kael=13500;g.levels.Kael=16;g.activeHero='Kael';g.round=2;g.adventureStarted32723=true;
 const normalized=g.tiles['0,0'];
 const fixtures=[
  ['0,0','L001',{E:true},null,0],
  ['1,0','L003',{E:true,W:true},'First Raider',1],
  ['2,0','L005',{E:true,W:true},'Second Raider',50],
  ['3,0','L007',{W:true},'Fourth Raider',50],
  ['0,1','L002',{N:true},'Closed Route Raider',50],
 ];
 for(const [key,id,edges,name,hp] of fixtures){
  const location=LOCS.find(row=>row.id===id);
  if(!location)throw Error('Missing authored board tile '+id);
  const target={...encounterEnemy320('E001'),name,hp,max:50,maxHp:50,armor:0};
  g.tiles[key]={...normalized,...structuredClone(location),edges,revealed:true,revealResolved:true,visited:true,
   enc:false,enemies:name?[target]:[]};
 }
 g.pool=g.pool.filter(tile=>!fixtures.some(row=>row[1]===tile.id));
 Object.assign(runtimeHeroState('Kael'),{x:0,y:0,actions:3,conditions:[]});
 const deck=g.equipmentDecks.Uncommon;
 if(!deck.includes('EQ004'))throw Error('The fixture needs the available Steel Longsword.');
 deck.splice(deck.indexOf('EQ004'),1);
 const equipped=g.equipped.Kael??={};
 if(equipped.Weapon)addInventoryItem('Kael',equipped.Weapon,'equipment',1);
 Object.assign(equipped,{Weapon:'EQ004',Offhand:null,Shield:null,Accessory:[]});
 const base=ascEnemyHeroAttack1074.preview(g,'Kael',{key:'0,0'}).attackValue;
 const origin=g.tiles['0,0'],originEnemies=origin.enemies;
 Object.assign(g.campaign,{downtime:true,day:2,lastQuestOutcome:{quest:'Q003',day:1,outcome:'Completed'},
  professionMastery3280:{Enchanting:4},afterQuestExplore32920:{active:false}});
 origin.enemies=[];origin.facilities=['Enchanting Table'];g.gold=50;
 g.inventory.Kael.push({key:'loot:LT069',id:'LT069',kind:'loot',qty:2},{key:'loot:LT064',id:'LT064',kind:'loot',qty:1});
 const work=ascDowntimeRules33622.act(g,'Kael','Craft');
 if(work.error)throw Error(work.error);
 const target=ascDowntimeRules33622.craftState(g,'Kael','CR183').targets?.find(row=>row.slot==='Weapon');
 const mount=ascDowntimeRules33622.craft(g,'Kael','CR183',{targetReference:target?.reference});
 if(mount.error||ascEquipmentInstances1061.weaponEtchingDamage(g,'Kael','EQ004')!==1)throw Error(mount.error||'The sword was not etched.');
 g.campaign.downtime=false;delete g.campaign.lastQuestOutcome;origin.enemies=originEnemies;
 // Movement adds the normal +1, Flowing Storm adds +1, and the exact rune adds +1.
 g.tiles['1,0'].enemies[0].hp=base+3;
 render();
 const state=serializableGameState();state.adventureStarted32723=true;
 return {state,base,instance:g.equippedInstances1061.Kael.Weapon.instanceId};
}
function state(){
 const body=runtimeHeroState('Kael');
 return {beyond:g.kaelBeyondMotion1061,kills:Number(g.heroKills3259?.Kael||0),actions:body.actions,position:[body.x,body.y],weapon:g.equipped.Kael.Weapon,
  instance:g.equippedInstances1061.Kael.Weapon.instanceId,moveActions:ascStatusRules33627.moveActionsUsed(g,'Kael'),
  flow:Number(g.campaign?.levelRuntime3360?.hero?.Kael?.buff?.flowingStorm||0),
  hp:Object.fromEntries(Object.entries(g.tiles).map(([key,tile])=>[key,tile.enemies.find(enemy=>enemy.workbookId==='E001')?.hp||0]))};
}
async function choose(page,button,name,absent=[]){
 await expect(button).toBeEnabled();
 const waiting=page.waitForEvent('dialog');
 const click=button.click();
 const dialog=await waiting;
 try{
  expect(dialog.type()).toBe('prompt');
  const message=dialog.message();
  for(const label of absent)expect(message).not.toContain(label);
  const option=message.split('\n').find(line=>line.includes(name));
  expect(option).toBeDefined();
  await dialog.accept(option.match(/^\s*(\d+)\./)[1]);
 }catch(error){await dialog.dismiss().catch(()=>{});throw error}
 await click;
}
for(const online of [false,true])test(`Beyond Motion uses the exact Rune after actual connected Moves in ${online?'two clients':'solo'}`,async({browser},info)=>{
 const contexts=await Promise.all(Array.from({length:online?2:1},()=>browser.newContext()));
 const [kael,peer]=await Promise.all(contexts.map(context=>context.newPage())),sent=[],errors=[];
 kael.on('pageerror',error=>errors.push(String(error)));
 try{
  kael.on('websocket',socket=>socket.on('framesent',frame=>{
   const packet=JSON.parse(frame.payload);
   if(packet.type==='MECHANICS_COMMAND'&&packet.data.op==='KAEL_BEYOND_MOTION_1061')sent.push(packet.data);
  }));
  await visit(kael);
  const {state:seed,base,instance}=await kael.evaluate(setup,!online),room='BEYONDMOTION'+Date.now();
  if(peer){
   await visit(peer);
   await fs.writeFile(path.join(server.dir,room+'.json'),JSON.stringify({room,state:seed}));
   await join(kael,room,'Kael');await join(peer,room,'Aldric');
   await kael.evaluate(()=>ascRoomTurn33618.claim());
   await kael.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Kael');
  }
  const button=kael.locator('#heroAbilities3360 button[data-lv3360="16"]');
  const first=(await kael.evaluate(()=>g.tiles['1,0'].name)),second=(await kael.evaluate(()=>g.tiles['2,0'].name));
  const before=await kael.evaluate(state);
  await choose(kael,button,first,[second,'Closed Route Raider']);
  await expect.poll(async()=>(await kael.evaluate(state)).beyond?.entry).toBe('1,0');
  const pending=await kael.evaluate(state);
  expect(pending).toMatchObject({actions:before.actions,position:[1,0],flow:1,moveActions:1,
   beyond:{entry:'1,0',moves:['1,0'],attacks:[]}});
  if(peer){
   await expect.poll(()=>peer.evaluate(state)).toEqual(pending);
   await visit(kael);await join(kael,room,'Kael');
   await expect.poll(()=>kael.evaluate(state)).toEqual(pending);
  }
  await choose(kael,button,'First Raider',['Second Raider','Closed Route Raider']);
  await expect.poll(async()=>(await kael.evaluate(state)).beyond?.attacks.length).toBe(1);
  const firstHit=await kael.evaluate(state);
  expect(firstHit).toMatchObject({kills:before.kills+1,actions:before.actions,flow:0,hp:{'1,0':0},beyond:{entry:null,attacks:[
   {hpBefore:base+3,hpAfter:0,damage:base+3,weaponId:'EQ004',weaponInstanceId:instance,etched:true}]}});
  await choose(kael,button,second);
  await expect.poll(async()=>(await kael.evaluate(state)).beyond?.entry).toBe('2,0');
  await choose(kael,button,'Second Raider',['Third Raider','Fourth Raider']);
  await expect.poll(async()=>(await kael.evaluate(state)).beyond?.attacks.length).toBe(2);
  await choose(kael,button,'Finish Beyond Motion');
  await expect(button).toBeDisabled();
  const completed=await kael.evaluate(state);
  expect(completed).toMatchObject({kills:before.kills+1,actions:before.actions,position:[2,0],moveActions:2,flow:0,
   hp:{'1,0':0,'2,0':50-base-5,'3,0':50,'0,1':50},beyond:{finished:true}});
  expect(completed.beyond.attacks[1]).toMatchObject({weaponId:'EQ004',weaponInstanceId:instance,damage:base+5,etched:true});
  if(peer){
   expect(sent.map(command=>command.choice)).toEqual(['move','strike','move','strike','finish']);
   await expect.poll(()=>peer.evaluate(state)).toEqual(completed);
   await kael.evaluate(command=>mpSend('MECHANICS_COMMAND',command),sent[3]);
   await kael.waitForFunction(id=>beyondPackets.some(packet=>packet.data?.id===id&&
    (packet.type==='MECHANICS_COMMAND_REJECTED'||packet.type==='MECHANICS_COMMAND_ACK'&&packet.data.duplicate)),sent[3].id);
   await expect.poll(()=>peer.evaluate(state)).toEqual(completed);
  }
  expect(errors).toEqual([]);
 }catch(error){
  const snapshot=await kael.evaluate(()=>({log:g.adventureLog.slice(0,12),beyond:g.kaelBeyondMotion1061})).catch(()=>null);
  await info.attach('Beyond Motion diagnostics',{contentType:'application/json',body:JSON.stringify({errors,snapshot})});
  throw error;
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});
