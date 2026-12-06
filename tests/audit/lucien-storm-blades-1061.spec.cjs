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
function setup({local,maul=false,ballista=false}){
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
 const alternate=ballista?g.equipped.Lucien.Weapon:null;
 const weapon=ballista?'EQ058':maul?'EQ023':'EQ004',deck=g.equipmentDecks[ballista?'Epic':maul?'Rare':'Uncommon'];
 const index=deck.indexOf(weapon);
 if(index<0)throw Error('The fixture needs the stocked physical Weapon.');
 deck.splice(index,1);
 if(maul){
  addInventoryItem('Lucien',weapon,'equipment',1);equipInventoryItem('Lucien','equipment:'+weapon);
  if(g.equipped.Lucien.Weapon!==weapon)throw Error('Lucien could not equip the physical Maul.');
  const emberIndex=g.lootDeck.indexOf('LT147');
  if(emberIndex<0)throw Error('The fixture needs the stocked Dragonfire Ember.');
  g.lootDeck.splice(emberIndex,1);addInventoryItem('Lucien','LT147','loot',1);
 }else{
  const equipped=g.equipped.Lucien??={};
  if(equipped.Weapon)addInventoryItem('Lucien',equipped.Weapon,'equipment',1);
  Object.assign(equipped,{Weapon:weapon,Offhand:null,Shield:null,Accessory:[]});
 }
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
 if(mount.error||ascEquipmentInstances1061.weaponEtchingDamage(g,'Lucien',weapon)!==1)throw Error(mount.error||'The Weapon was not etched.');
 g.campaign.downtime=false;delete g.campaign.lastQuestOutcome;origin.enemies=originEnemies;
 if(ballista){
  const first=g.tiles['0,0'].enemies[0],second=g.tiles['1,0'].enemies.shift();
  Object.assign(first,{hp:40,armor:18,conditions:[{name:'Barrier',remaining:2}]});
  second.hp=30;
  g.tiles['0,0'].enemies.push(second);
 }else if(maul){
  g.tiles['0,0'].enemies[0].hp=50;g.tiles['1,0'].enemies[0].hp=50;
  g.tiles['1,0'].enemies.push(g.tiles['2,0'].enemies.shift());
 }else{
  g.tiles['0,0'].enemies[0].hp=base+1;
  // Master’s Tempo grants one Attack point on each of Lucien’s first two Moves.
  g.tiles['1,0'].enemies[0].hp=base+2;
 }
 render();
 const state=serializableGameState();state.adventureStarted32723=true;
 return {state,base,instance:g.equippedInstances1061.Lucien.Weapon.instanceId,alternate};
}
function state(){
 const body=runtimeHeroState('Lucien');
 const maul=ascMaulOfTheMountain1061.pending(g,'Lucien');
 return {storm:g.lucienStorm1061,kills:Number(g.heroKills3259?.Lucien||0),actions:body.actions,position:[body.x,body.y],weapon:g.equipped.Lucien.Weapon,
  instance:g.equippedInstances1061?.Lucien?.Weapon?.instanceId??null,moveActions:ascStatusRules33627.moveActionsUsed(g,'Lucien'),
  tempo:Number(g.heroAbilityRuntime3362?.counters?.['Lucien::Tempo']||0),
  hp:Object.fromEntries(Object.entries(g.tiles).map(([key,tile])=>[key,tile.enemies.find(enemy=>enemy.workbookId==='E001')?.hp||0])),
  foes:Object.fromEntries(Object.entries(g.tiles).flatMap(([tileKey,tile])=>tile.enemies.map(enemy=>[enemy.name,{tileKey,hp:enemy.hp}]))),
  maul,maulTargets:maul.map(offer=>{const row=ascEnemyWorld1074.find(g,offer.target);return row?.en.roomEnemyId3301||row?.uid;}),
  barrier:g.tiles['0,0'].enemies.find(enemy=>enemy.name==='First Raider')?.conditions.find(condition=>ascStatusRules33627.name(condition)==='Barrier')??null,
  ballista:g.arcaneBallistaExhausted1061??null,carriedBallista:g.inventory.Lucien.find(item=>item.id==='EQ058')?.instanceId??null,
  ember:g.dragonfireEmber1061?.Lucien||null};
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
  const {state:seed,base,instance}=await lucien.evaluate(setup,{local:!online}),room='STORMBLADES'+Date.now();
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

for(const online of [false,true])test(`An etched Maul Push opens Lucien’s next legal Storm of Blades Move in ${online?'two clients':'solo'}`,async({browser})=>{
 test.setTimeout(90000);
 const contexts=await Promise.all(Array.from({length:online?2:1},()=>browser.newContext()));
 const [lucien,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 try{
  await visit(lucien);
  const {state:seed,base,instance}=await lucien.evaluate(setup,{local:!online,maul:true}),room='MAULSTORMBLADES'+Date.now();
  if(peer){
   await visit(peer);
   await fs.writeFile(path.join(server.dir,room+'.json'),JSON.stringify({room,state:seed}));
   await join(lucien,room,'Lucien');await join(peer,room,'Aldric');
   await lucien.evaluate(()=>ascRoomTurn33618.claim());
   await lucien.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Lucien');
  }
  const button=lucien.locator('#heroAbilities3360 button[data-lv3360="15"]'),before=await lucien.evaluate(state);
  const panel=lucien.getByRole('group',{name:'Earthbreaker choice'});
  await choose(lucien,button,'First Raider',['Second Raider','Third Raider']);
  await expect(panel).toContainText('First Raider');
  const waiting=await lucien.evaluate(state);
  expect(waiting).toMatchObject({actions:before.actions, position:[0,0],moveActions:0,
   foes:{'First Raider':{tileKey:'0,0',hp:50-base-2}},storm:{finished:false,attacks:[
    {damage:base+2,weaponId:'EQ023',weaponInstanceId:instance,etched:true}]},ember:{round:2}});
  expect(waiting.maulTargets).toEqual([waiting.storm.attacks[0].enemyId]);
  if(peer){
   await expect.poll(()=>peer.evaluate(state)).toEqual(waiting);
   await expect(peer.getByRole('group',{name:'Earthbreaker choice'})).toHaveCount(0);
   const id=await lucien.evaluate(()=>{
    const id=crypto.randomUUID();mpSend('MECHANICS_COMMAND',{id,op:'LUCIEN_STORM_1061',hero:'Lucien',round:g.round,choice:'finish'});return id;
   });
   await lucien.waitForFunction(id=>stormPackets.some(packet=>packet.type==='MECHANICS_COMMAND_REJECTED'&&packet.data.id===id&&/Earthbreaker/.test(packet.data.reason)),id);
   await visit(lucien);await join(lucien,room,'Lucien');
   await expect.poll(()=>lucien.evaluate(state)).toEqual(waiting);
  }
  const push=panel.getByRole('button',{name:/^Push to /});
  await expect(push).toHaveCount(1);await push.click();
  await expect.poll(async()=>(await lucien.evaluate(state)).foes['First Raider'].tileKey).toBe('1,0');
  const afterMoveAttack=await lucien.evaluate(()=>{
   const trial=structuredClone(g);
   ascHealingSummonsRules33627.stormBladesAdvance(trial,'Lucien','1,0');
   return ascEnemyHeroAttack1074.preview(trial,'Lucien',{key:'1,0'});
  });
  await choose(lucien,button,'Second Raider',['First Raider','Fourth Raider']);
  await expect(panel).toContainText('Second Raider');
  const second=await lucien.evaluate(state);
  expect(afterMoveAttack.breakdown.pending).toBe(1);
  expect(second).toMatchObject({actions:before.actions,position:[1,0],moveActions:1,tempo:1,
   foes:{'First Raider':{tileKey:'1,0',hp:waiting.foes['First Raider'].hp},
    'Second Raider':{tileKey:'1,0',hp:50-afterMoveAttack.attackValue-1}},ember:waiting.ember});
  await panel.getByRole('button',{name:'Decline Push',exact:true}).click();
  await expect(panel).toHaveCount(0);
  await choose(lucien,button,'Third Raider',['First Raider','Second Raider','Fourth Raider']);
  await expect(panel).toContainText('Third Raider');
  const terminal=await lucien.evaluate(state);
  expect(terminal.storm.finished).toBe(true);
  expect(terminal.storm.attacks).toHaveLength(3);
  expect(terminal.maulTargets).toEqual([terminal.storm.attacks[2].enemyId]);
  expect(terminal.storm.attacks[2]).toMatchObject({weaponId:'EQ023',weaponInstanceId:instance,etched:true});
  await panel.getByRole('button',{name:'Decline Push',exact:true}).click();
  await expect(panel).toHaveCount(0);
  await expect(button).toBeDisabled();
  const finished=await lucien.evaluate(state);
  expect(finished).toMatchObject({actions:before.actions,foes:terminal.foes,ember:waiting.ember,maul:[]});
  if(peer)await expect.poll(()=>peer.evaluate(state)).toEqual(finished);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

for(const online of [false,true])test(`EQ058 ${online?'Room':'Solo'} native Storm of Blades fires once and continues with a legally equipped Sword`,async({browser},info)=>{
 const contexts=await Promise.all(Array.from({length:online?2:1},()=>browser.newContext()));
 const [lucien,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 try{
  await visit(lucien);
  const {state:seed,base,instance,alternate}=await lucien.evaluate(setup,{local:!online,ballista:true});
  const room='BALLISTASTORM'+Date.now(),copy='EQ058:copy:'+instance,barrier={name:'Barrier',remaining:2};
  if(peer){
   await visit(peer);
   await fs.writeFile(path.join(server.dir,room+'.json'),JSON.stringify({room,state:seed}));
   await join(lucien,room,'Lucien');await join(peer,room,'Aldric');
   await lucien.evaluate(()=>ascRoomTurn33618.claim());
   await lucien.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Lucien');
  }
  const button=lucien.locator('#heroAbilities3360 button[data-lv3360="15"]'),before=await lucien.evaluate(state);
  expect(before).toMatchObject({weapon:'EQ058',instance,ballista:null,barrier,position:[0,0]});
  await choose(lucien,button,'First Raider',['Closed Route Raider','Third Raider']);
  await expect.poll(async()=>(await lucien.evaluate(state)).storm?.attacks.length).toBe(1);
  const fired=await lucien.evaluate(state);
  expect(fired).toMatchObject({actions:before.actions,position:[0,0],barrier,ballista:{[copy]:true},
   foes:{'First Raider':{hp:40-base-1},'Second Raider':{hp:30}},storm:{finished:false,attacks:[
    {weaponId:'EQ058',weaponInstanceId:instance,damageType:'Force',damage:base+1,arcaneBallistaCopy:copy}]}});
  if(peer){
   await expect.poll(()=>peer.evaluate(state)).toEqual(fired);
   await visit(lucien);await join(lucien,room,'Lucien');
  }else await lucien.evaluate(()=>{applySerializedGameState(serializableGameState());render()});
  await expect.poll(()=>lucien.evaluate(state)).toEqual(fired);
  const waiting=lucien.waitForEvent('dialog'),click=button.click(),prompt=await waiting;
  try{
   expect(prompt.message()).toContain('0. Finish Storm of Blades');
   expect(prompt.message()).not.toContain('Second Raider');
  }finally{await prompt.dismiss();}
  await click;
  expect(await lucien.evaluate(state)).toEqual(fired);
  await lucien.locator('#inventoryBtn').click();
  const inventory=lucien.locator('#inventoryOverlay');
  await inventory.locator('#inventoryList .invCard').filter({hasText:alternate}).getByRole('button',{name:'Equip',exact:true}).click();
  await inventory.getByRole('button',{name:'Close',exact:true}).click();
  await expect.poll(()=>lucien.evaluate(state)).toMatchObject({weapon:alternate,carriedBallista:instance,ballista:{[copy]:true}});
  if(peer)await expect.poll(()=>peer.evaluate(state)).toMatchObject({weapon:alternate,carriedBallista:instance});
  await choose(lucien,button,'Second Raider',['First Raider','Third Raider']);
  await expect.poll(async()=>(await lucien.evaluate(state)).storm?.attacks.length).toBe(2);
  const completed=await lucien.evaluate(state);
  expect(completed).toMatchObject({actions:before.actions,position:[0,0],weapon:alternate,carriedBallista:instance,
   ballista:{[copy]:true},barrier,storm:{finished:true,attacks:[{weaponId:'EQ058'},{weaponId:alternate}]}});
  expect(completed.foes['Second Raider'].hp).toBeLessThan(30);
  expect(completed.foes['First Raider']).toEqual(fired.foes['First Raider']);
  await expect(button).toBeDisabled();
  if(peer)await expect.poll(()=>peer.evaluate(state)).toEqual(completed);
  await info.attach('storm-of-blades-ballista-and-sword',{body:JSON.stringify({before,fired,completed},null,2),contentType:'application/json'});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});
