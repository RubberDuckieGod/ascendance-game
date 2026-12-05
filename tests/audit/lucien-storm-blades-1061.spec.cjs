'use strict';
const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises'),os=require('node:os'),net=require('node:net'),path=require('node:path');
const {spawn}=require('node:child_process'),{once}=require('node:events');
let server;
test.beforeAll(async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-storm-of-blades-'));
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
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascLevel3360&&window.ascLucienStorm1061);
 await page.evaluate(()=>{
  window.stormPackets=[];
  const before=mpHandleMessage;
  mpHandleMessage=function(packet){stormPackets.push(packet);return before.apply(this,arguments)};
 });
}
async function join(page,room,hero){
 await page.evaluate(({room,hero})=>{lobbySetMultiplayerControls('remote',room,hero);mpFreshNewGame32529=false;mpConnect()},{room,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}
function setup(local){
 init('Q003',['Lucien','Aldric']);lobbyClose();
 if(local)lobbySetMultiplayerControls('local','LOCAL-STORM-BLADES','Lucien');
 Object.assign(g.campaign,{instanceId32537:'native-storm-of-blades',downtime:false});
 g.xp.Lucien=11900;g.levels.Lucien=15;g.activeHero='Lucien';g.round=2;g.adventureStarted32723=true;
 const normalized=g.tiles['0,0'];
 const fixtures=[
  ['0,0','L001',{E:true},'First Raider',1],
  ['1,0','L003',{E:true,W:true},'Second Raider',1],
  ['2,0','L005',{E:true,W:true},'Third Raider',50],
  ['3,0','L007',{W:true},'Fourth Raider',50],
  ['0,1','L002',{N:true},'Closed Route Raider',50],
 ];
 for(const [key,id,edges,name,hp] of fixtures){
  const location=LOCS.find(row=>row.id===id);
  if(!location)throw Error('Missing authored board tile '+id);
  const target={...encounterEnemy320('E001'),name,hp,max:50,maxHp:50,armor:0};
  g.tiles[key]={...normalized,...structuredClone(location),edges,revealed:true,revealResolved:true,visited:true,
   enc:false,enemies:[target]};
 }
 g.pool=g.pool.filter(tile=>!fixtures.some(row=>row[1]===tile.id));
 Object.assign(runtimeHeroState('Lucien'),{x:0,y:0,actions:3,conditions:[]});
 const deck=g.equipmentDecks.Uncommon;
 if(!deck.includes('EQ004'))throw Error('The fixture needs the available Steel Longsword.');
 deck.splice(deck.indexOf('EQ004'),1);
 const equipped=g.equipped.Lucien??={};
 if(equipped.Weapon)addInventoryItem('Lucien',equipped.Weapon,'equipment',1);
 Object.assign(equipped,{Weapon:'EQ004',Offhand:null,Shield:null,Accessory:[]});
 const base=ascEnemyHeroAttack1074.preview(g,'Lucien',{key:'0,0'}).attackValue;
 const origin=g.tiles['0,0'],originEnemies=origin.enemies;
 Object.assign(g.campaign,{downtime:true,day:2,lastQuestOutcome:{quest:'Q003',day:1,outcome:'Completed'},
  professionMastery3280:{Enchanting:4},afterQuestExplore32920:{active:false}});
 origin.enemies=[];origin.facilities=['Enchanting Table'];g.gold=50;
 g.inventory.Lucien.push({key:'loot:LT069',id:'LT069',kind:'loot',qty:2},{key:'loot:LT064',id:'LT064',kind:'loot',qty:1});
 const work=ascDowntimeRules33622.act(g,'Lucien','Craft');
 if(work.error)throw Error(work.error);
 const target=ascDowntimeRules33622.craftState(g,'Lucien','CR183').targets?.find(row=>row.slot==='Weapon');
 const mount=ascDowntimeRules33622.craft(g,'Lucien','CR183',{targetReference:target?.reference});
 if(mount.error||ascEquipmentInstances1061.weaponEtchingDamage(g,'Lucien','EQ004')!==1)throw Error(mount.error||'The sword was not etched.');
 g.campaign.downtime=false;delete g.campaign.lastQuestOutcome;origin.enemies=originEnemies;
 g.tiles['0,0'].enemies[0].hp=base+1;
 // Master’s Tempo grants one Attack point on each of Lucien’s first two Moves.
 g.tiles['1,0'].enemies[0].hp=base+2;
 render();
 const state=serializableGameState();state.adventureStarted32723=true;
 return {state,base,instance:g.equippedInstances1061.Lucien.Weapon.instanceId};
}
function state(){
 const body=runtimeHeroState('Lucien');
 return {storm:g.lucienStorm1061,kills:Number(g.heroKills3259?.Lucien||0),actions:body.actions,position:[body.x,body.y],weapon:g.equipped.Lucien.Weapon,
  instance:g.equippedInstances1061.Lucien.Weapon.instanceId,moveActions:ascStatusRules33627.moveActionsUsed(g,'Lucien'),
  tempo:Number(g.heroAbilityRuntime3362?.counters?.['Lucien::Tempo']||0),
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
for(const online of [false,true])test(`Storm of Blades applies CR183 to three distinct same-copy Weapon Attacks across connected Locations in ${online?'two clients':'solo'}`,async({browser})=>{
 const contexts=await Promise.all(Array.from({length:online?2:1},()=>browser.newContext()));
 const [lucien,peer]=await Promise.all(contexts.map(context=>context.newPage())),sent=[],errors=[];
 lucien.on('pageerror',error=>errors.push(String(error)));
 try{
  lucien.on('websocket',socket=>socket.on('framesent',frame=>{
   try{const packet=JSON.parse(frame.payload);if(packet.type==='MECHANICS_COMMAND'&&packet.data.op==='LUCIEN_STORM_1061')sent.push(packet.data)}catch(_){}
  }));
  await visit(lucien);
  const {state:seed,base,instance}=await lucien.evaluate(setup,!online),room='STORMBLADES'+Date.now();
  if(peer){
   await visit(peer);
   await fs.writeFile(path.join(server.dir,room+'.json'),JSON.stringify({room,state:seed}));
   await join(lucien,room,'Lucien');await join(peer,room,'Aldric');
   await lucien.evaluate(()=>ascRoomTurn33618.claim());
   await lucien.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Lucien');
  }
  const button=lucien.locator('#heroAbilities3360 button[data-lv3360="15"]'),before=await lucien.evaluate(state);
  for(const [index,target,tile] of [[0,'First Raider','0,0'],[1,'Second Raider','1,0'],[2,'Third Raider','2,0']]){
   await choose(lucien,button,target,index===0?['Closed Route Raider','Third Raider','Fourth Raider']:['Closed Route Raider','First Raider']);
   await expect.poll(async()=>(await lucien.evaluate(state)).storm?.attacks.length).toBe(index+1);
   const snapshot=await lucien.evaluate(state),attack=snapshot.storm.attacks[index];
   const damage=base+1+Number(index>0);
   expect(attack).toMatchObject({tileKey:tile,weaponId:'EQ004',weaponInstanceId:instance,
    hpBefore:index<2?damage:50,damage,etched:true});
   expect(snapshot.hp[tile]).toBe(attack.hpAfter);
   expect(snapshot.kills).toBe(before.kills+Math.min(2,index+1));
   expect(errors).toEqual([]);
   expect(snapshot.position).toEqual([index,0]);
   expect(snapshot.actions).toBe(before.actions);
   expect(snapshot.weapon).toBe('EQ004');
   expect(snapshot.instance).toBe(instance);
   expect(snapshot.moveActions).toBe(index);
   expect(snapshot.tempo).toBe(index);
   expect(snapshot.storm.finished).toBe(index===2);
   if(peer){
    await expect.poll(()=>peer.evaluate(state)).toEqual(snapshot);
    if(index===0){
     await visit(lucien);await join(lucien,room,'Lucien');
     await expect.poll(()=>lucien.evaluate(state)).toEqual(snapshot);
    }
   }
  }
  const complete=await lucien.evaluate(state);
  expect(complete.hp).toMatchObject({'0,0':0,'1,0':0,'2,0':50-base-2,'3,0':50,'0,1':50});
  expect(new Set(complete.storm.attacks.map(row=>row.enemyId)).size).toBe(3);
  await expect(button).toBeDisabled();
  if(peer){
   expect(sent.map(command=>command.choice)).toEqual(['strike','strike','strike']);
   await visit(lucien);await join(lucien,room,'Lucien');
   // A completed ability no longer reserves the turn across disconnect. Reclaim it to read the same activation’s counters.
   await lucien.evaluate(()=>ascRoomTurn33618.claim());
   await lucien.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Lucien');
   await expect.poll(()=>lucien.evaluate(state)).toEqual(complete);
   const replay=sent[2];
   await lucien.evaluate(command=>mpSend('MECHANICS_COMMAND',command),replay);
   await lucien.waitForFunction(id=>stormPackets.some(packet=>packet.data?.id===id&&
    (packet.type==='MECHANICS_COMMAND_REJECTED'||packet.type==='MECHANICS_COMMAND_ACK'&&packet.data.duplicate)),replay.id);
   await expect.poll(()=>peer.evaluate(state)).toEqual(complete);
  }
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});
