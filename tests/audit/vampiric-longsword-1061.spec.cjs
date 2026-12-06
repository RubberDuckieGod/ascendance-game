'use strict';

const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises'),net=require('node:net'),os=require('node:os'),path=require('node:path');
const {spawn}=require('node:child_process'),{once}=require('node:events');

let server;
test.beforeAll(async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-vampiric-longsword-'));
 const listener=net.createServer().listen(0,'127.0.0.1');await once(listener,'listening');
 const port=listener.address().port;await new Promise(resolve=>listener.close(resolve));
 const child=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let output='';for(const stream of [child.stdout,child.stderr])stream.on('data',chunk=>{output=(output+chunk).slice(-8000)});
 server={dir,child,url:`http://127.0.0.1:${port}/`};
 await expect.poll(async()=>{if(child.exitCode!==null)throw Error(output);try{return (await fetch(server.url+'health')).ok}catch{return false}}).toBe(true);
});
test.afterAll(async()=>{
 if(!server)return;
 if(server.child.exitCode===null){const done=once(server.child,'exit');server.child.kill();await done}
 await fs.rm(server.dir,{recursive:true,force:true});
});

async function open(page){
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascDowntimeRules33622);
}
async function join(page,room,hero){
 await page.evaluate(({room,hero})=>{lobbySetMultiplayerControls('remote',room,hero);mpFreshNewGame32529=false;mpConnect()},{room,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}

function seed({room,knives=false,bloodletter=false}){
 init('Q025',['Aldric','Lyra']);lobbyClose();
 const role='Aldric',weapon=bloodletter?'EQ019':'EQ007',recipe=bloodletter?'CR038':'CR036',site='L089';
 const forge={...structuredClone(LOCS.find(location=>location.id===site)),revealed:true,visited:true,revealResolved:true,enemies:[]};
 g.tiles['0,1']=forge;g.hero={x:0,y:1};g.gold=300;g.lootDiscard=[];
 const outcome={event:'WE009',quest:'Q025',day:1,outcome:'Completed'};
 Object.assign(g.campaign,{instanceId32537:'native-cr036-vampiric',day:2,downtime:true,lastQuestOutcome:outcome,history:[outcome],
  afterQuestExplore32920:{active:false},professionMastery3280:{Blacksmithing:7},factionReputation3342:{}});
 g.campaign.questStatus.Q025='Completed';
 const ingredients=bloodletter?[['LT039',3],['LT084',1],['LT085',1],['LT060',1]]:[['LT039',3],['LT060',2],['LT068',1],['LT085',1]];
 for(const [id,quantity] of ingredients){
  for(let n=0;n<quantity;n++){
   const index=g.lootDeck.indexOf(id);
   if(index<0)throw Error('Missing a physical ingredient '+id);
   g.lootDeck.splice(index,1);
  }
  addInventoryItem(role,id,'loot',quantity);
 }
 const initialWeapon=g.inventory.Aldric.findIndex(row=>row.id===weapon);
 if(initialWeapon>=0&&!g.equipmentDecks.Epic.includes(weapon)){
  g.inventory.Aldric.splice(initialWeapon,1);
  g.equipmentDecks.Epic.push(weapon);
 }
 const prepared=ascDowntimeRules33622.act(g,role,'Craft');
 const supplied=g.equipmentDecks.Epic.filter(id=>id===weapon).length;
 if(prepared.error||supplied!==1)throw Error(prepared.error||'Expected the one stocked Epic copy.');
 const craft=ascDowntimeRules33622.craft(g,role,recipe);
 if(craft.error||craft.goldSpent!==(bloodletter?150:145)||g.equipmentDecks.Epic.includes(weapon))throw Error(craft.error||recipe+' did not settle the exact paid Epic copy.');
 equipInventoryItem(role,'equipment:'+weapon);
 if(g.equipped.Aldric.Weapon!==weapon)throw Error('The crafted weapon was not equipped.');
 Object.assign(g.equipped.Aldric,{Armor:null,Shield:null,Offhand:null,Accessory:[]});
 const paid={gold:g.gold,discard:[...g.lootDiscard]};
 const tile={...structuredClone(LOCS.find(location=>location.id==='L001')),revealed:true,visited:true,revealResolved:true,edges:{},enc:false};
 const enemy=(uid,name,hp)=>({...encounterEnemy320('E001'),name,enemyUid1074:uid,hp,max:hp,maxHp:hp,attack:0,armor:0,conditions:['Stunned']});
 tile.enemies=[enemy('vampiric-tall','Long-lived Raider',50),enemy('vampiric-weak','Wounded Raider',1)];
 if(bloodletter)tile.enemies.push(enemy('bloodletter-knife','Another Raider',15));
 if(knives){
  const guarded=enemy('vampiric-barrier','Shielded Raider',8);
  guarded.conditions.push({name:'Barrier',remaining:2});
  tile.enemies.unshift(guarded);
  for(let copy=0;copy<3;copy++){
   const index=g.lootDeck.indexOf('LT019');
   if(index<0)throw Error('Expected three physical Throwing Knives.');
   g.lootDeck.splice(index,1);
  }
  addInventoryItem(role,'LT019','loot',3);
 }
 g.tiles={'0,0':tile};g.hero={x:0,y:0};g.hp=6;g.actions=3;g.conditions=[];
 g.levels.Aldric=1;g.xp.Aldric=0;
 g.heroHand=[];g.heroDeck=[];g.heroDiscard=[];
 Object.assign(g.lyra,{x:0,y:0,actions:3,conditions:[]});
 Object.assign(g.campaign,{currentQuest:'Q003',downtime:false});delete g.campaign.lastQuestOutcome;
 Object.assign(g,{scenario:'Q003',round:1,phase:'Hero Phase',activeHero:role,turnHero:role,adventureStarted32723:true});
 if(room)g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:role,started:{Aldric:true,Lyra:false},
  actions:{Aldric:3,Lyra:3},startSeqByHero:{Aldric:1,Lyra:0},passed:{Aldric:false,Lyra:false},activationSeq:1,seq:4};
 else lobbySetMultiplayerControls('local','LOCAL-VAMPIRIC-LONGSWORD',role);
 render();
 const state=serializableGameState();state.adventureStarted32723=true;
 return {state,paid};
}

function view(){
 return {hp:g.hp,actions:g.actions,round:g.round,phase:g.phase,blood:ascEnemyWorld1074.buffs(g,'Aldric','attack'),
  inspired:ascStatusRules33627.has(g,'Inspired'),weapon:g.equipped.Aldric.Weapon,
  enemies:Object.fromEntries(Object.values(g.tiles).flatMap(tile=>tile.enemies.map(enemy=>[enemy.enemyUid1074,enemy.hp]))),
  drain:g.enemyRules1074?.receipts?.lifeDrain1061?.Aldric??null};
}

for(const room of [false,true])test(`CR036 Vampiric Longsword applies actual Life Drain and Blood Hunger in ${room?'two clients':'solo'}`,async({browser})=>{
 test.setTimeout(90000);
 const contexts=await Promise.all(Array.from({length:room?2:1},()=>browser.newContext()));
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage())),wire=[];
 let target='Long-lived Raider';
 try{
  owner.on('dialog',dialog=>{
   if(dialog.type()!=='prompt')return dialog.dismiss();
   const name=dialog.message().split('\n').find(line=>line.includes(target));
   return dialog.accept(name?.match(/^\s*(\d+)/)?.[1]||'1');
  });
  owner.on('websocket',socket=>socket.on('framereceived',({payload})=>{
   const packet=JSON.parse(String(payload));if(/^COMBAT_COMMAND_(ACK|REJECTED)$/.test(packet.type))wire.push(packet);
  }));
  await open(owner);
  const {state,paid}=await owner.evaluate(seed,{room}),code='VAMPIRICSWORD'+Date.now();
  expect(paid).toEqual({gold:155,discard:['LT039','LT039','LT039','LT060','LT060','LT068','LT085']});
  if(peer){
   await open(peer);await fs.writeFile(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state}));
   await join(owner,code,'Aldric');await join(peer,code,'Lyra');
  }
  const check=expected=>expect.poll(()=>owner.evaluate(view)).toMatchObject(expected);
  await check({hp:6,actions:3,weapon:'EQ007',blood:0,inspired:false,drain:null});
  const strike=async(name,expected)=>{
   target=name;const count=wire.length,attack=owner.locator('#attack');
   await expect(attack).toBeEnabled();await attack.click();
   if(room){
    await expect.poll(()=>wire[count]).toBeTruthy();
    expect(wire[count].type,wire[count].data.reason).toBe('COMBAT_COMMAND_ACK');
   }
   await check(expected);
   if(peer)await expect.poll(()=>peer.evaluate(view)).toEqual(await owner.evaluate(view));
  };
  await strike('Long-lived Raider',{hp:7,actions:2,blood:0,inspired:false,enemies:{'vampiric-tall':45}});
  const once=(await owner.evaluate(view)).drain;
  expect(once).toEqual(expect.any(String));
  await strike('Wounded Raider',{hp:7,actions:1,blood:1,inspired:false,enemies:{'vampiric-tall':45}});
  expect((await owner.evaluate(view)).enemies['vampiric-weak']).toBeUndefined();
  if(peer){
   await open(owner);await join(owner,code,'Aldric');await check({hp:7,blood:1,drain:once});
   await owner.evaluate(()=>{if(ascRoomTurn33618.state()?.turnHero!=='Aldric')ascRoomTurn33618.claim()});
   await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  }
  await strike('Long-lived Raider',{hp:7,actions:0,blood:1,drain:once,inspired:false,enemies:{'vampiric-tall':39}});
  if(peer){
   await peer.evaluate(()=>ascRoomTurn33618.claim());
   await peer.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Lyra');
   await peer.evaluate(()=>ascRoomTurn33618.end());
   await check({round:2,phase:'Hero Phase',blood:1,hp:7});
   await owner.evaluate(()=>ascRoomTurn33618.claim());
   await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
   await strike('Long-lived Raider',{hp:8,actions:2,blood:1,inspired:false,enemies:{'vampiric-tall':33}});
   expect((await owner.evaluate(view)).drain).not.toBe(once);
   await owner.evaluate(()=>ascRoomTurn33618.end());
   await check({blood:0,hp:8,round:2,phase:'Hero Phase'});
   await expect.poll(()=>peer.evaluate(view)).toEqual(await owner.evaluate(view));
  }
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

for(const room of [false,true])test(`EQ007 recognizes the wielder’s positive Throwing Knife damage in ${room?'two clients':'solo'}`,async({browser})=>{
 test.setTimeout(80000);
 const contexts=await Promise.all(Array.from({length:room?2:1},()=>browser.newContext()));
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage())),wire=[];
 let target;
 try{
  owner.on('dialog',dialog=>{
   if(dialog.type()!=='prompt')return dialog.dismiss();
   const option=dialog.message().split('\n').find(line=>line.includes(target));
   return option?dialog.accept(option.match(/^\s*(\d+)/)?.[1]||'1'):dialog.dismiss();
  });
  owner.on('websocket',socket=>{
   for(const direction of ['framesent','framereceived'])socket.on(direction,({payload})=>{
    const packet=JSON.parse(String(payload));
    if(packet.type.startsWith('MECHANICS_COMMAND'))wire.push({direction,...packet});
   });
  });
  await open(owner);
  const {state}=await owner.evaluate(seed,{room,knives:true}),code='VAMPIRICKNIFE'+Date.now();
  if(peer){
   await open(peer);
   await fs.writeFile(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state}));
   await join(owner,code,'Aldric');
   await join(peer,code,'Lyra');
  }
  const check=expected=>expect.poll(()=>owner.evaluate(view)).toMatchObject(expected);
  const quantities=page=>page.evaluate(()=>({held:countInventoryItem('Aldric','LT019'),discard:g.lootDiscard.filter(id=>id==='LT019').length,
   kills:g.heroKills3259?.Aldric||0}));
  const dialog=owner.locator('#inventoryOverlay');
  const useKnife=async(name,{damage,killed,held,expected})=>{
   target=name;
   if(!await dialog.isVisible()){
    await owner.locator('#inventoryBtn').click();
    await dialog.locator('#invTabInventory').click();
   }
   const use=dialog.locator('#inventoryList .invCard').filter({hasText:'Throwing Knife'}).getByRole('button',{name:'Use',exact:true});
   await expect(use).toBeEnabled();
   const count=wire.length;
   await use.click();
   if(room){
    const sent=()=>wire.slice(count).find(packet=>packet.direction==='framesent'&&packet.data?.op==='DAMAGE_CONSUMABLE_1089');
    await expect.poll(sent).toBeTruthy();
    const ack=()=>wire.find(packet=>packet.direction==='framereceived'&&packet.data?.id===sent().data.id);
    await expect.poll(ack).toBeTruthy();
    expect(ack().type,ack().data.reason).toBe('MECHANICS_COMMAND_ACK');
    expect(ack().data.result).toMatchObject({itemId:'LT019',cost:1,damage,killed,enemyId:sent().data.enemyId});
   }
   await check(expected);
   await expect.poll(()=>quantities(owner)).toEqual({held,discard:3-held,kills:Number(killed)});
   if(peer)await expect.poll(()=>peer.evaluate(view)).toEqual(await owner.evaluate(view));
  };
  await check({hp:6,actions:3,blood:0,drain:null,weapon:'EQ007'});
  expect(await quantities(owner)).toEqual({held:3,discard:0,kills:0});
  await useKnife('Shielded Raider',{damage:0,killed:false,held:2,expected:{hp:6,actions:2,blood:0,drain:null,
   enemies:{'vampiric-barrier':8,'vampiric-tall':50,'vampiric-weak':1}}});
  await useKnife('Long-lived Raider',{damage:2,killed:false,held:1,expected:{hp:7,actions:1,blood:0,
   enemies:{'vampiric-barrier':8,'vampiric-tall':48,'vampiric-weak':1}}});
  const {drain}=await owner.evaluate(view);
  expect(drain).toEqual(expect.any(String));
  if(peer){
   await open(owner);await join(owner,code,'Aldric');
   await check({hp:7,actions:1,blood:0,drain});
   await owner.evaluate(()=>{if(ascRoomTurn33618.state()?.turnHero!=='Aldric')ascRoomTurn33618.claim()});
   await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  }
  await useKnife('Wounded Raider',{damage:1,killed:true,held:0,expected:{hp:7,actions:0,blood:1,drain,
   enemies:{'vampiric-barrier':8,'vampiric-tall':48}}});
  expect((await owner.evaluate(view)).enemies['vampiric-weak']).toBeUndefined();
  if(peer){
   const saved=JSON.parse(await fs.readFile(path.join(server.dir,code+'.json'),'utf8')).state.game;
   expect(saved).toMatchObject({hp:7,heroKills3259:{Aldric:1},enemyRules1074:{receipts:{lifeDrain1061:{Aldric:drain}}}});
   expect(saved.lootDiscard.filter(id=>id==='LT019')).toHaveLength(3);
   await open(owner);await join(owner,code,'Aldric');
   await check({hp:7,blood:1,drain});
  }
 }finally{await Promise.allSettled(contexts.map(context=>context.close()));}
});

function bloodletterView(){
 const enemies=Object.fromEntries(Object.values(g.tiles).flatMap(tile=>(tile.enemies||[]).map(enemy=>
  [enemy.enemyUid1074,{hp:enemy.hp,bleeding:enemy.conditions.filter(condition=>ascStatusRules33627.name(condition)==='Bleeding').length}])));
 return {weapon:g.equipped.Aldric.Weapon,hp:g.hp,actions:g.actions,enemies,knives:countInventoryItem('Aldric','LT019')};
}

for(const room of [false,true])test(`EQ019 Bloodletter Axe handles Basic Attacks and the wielder’s Throwing Knife in ${room?'two clients':'solo'}`,async({browser})=>{
 test.setTimeout(80000);
 const contexts=await Promise.all(Array.from({length:room?2:1},()=>browser.newContext()));
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 let target='Long-lived Raider';
 try{
  owner.on('dialog',dialog=>{
   if(dialog.type()!=='prompt')return dialog.dismiss();
   const option=dialog.message().split('\n').find(line=>line.includes(target));
   return option?dialog.accept(option.match(/^\s*(\d+)/)?.[1]||'1'):dialog.dismiss();
  });
  await open(owner);
  const {state,paid}=await owner.evaluate(seed,{room,knives:true,bloodletter:true});
  expect(paid).toEqual({gold:150,discard:['LT039','LT039','LT039','LT084','LT085','LT060']});
  const code='BLOODLETTERAXE'+Date.now();
  if(peer){
   await open(peer);
   await fs.writeFile(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state}));
   await join(owner,code,'Aldric');await join(peer,code,'Lyra');
  }
  const check=(page,expected)=>expect.poll(()=>page.evaluate(bloodletterView)).toMatchObject(expected);
  await check(owner,{weapon:'EQ019',hp:6,actions:3,enemies:{'vampiric-tall':{hp:50,bleeding:0}},knives:3});
  const attack=owner.locator('#attack');
  await expect(attack).toBeEnabled();await attack.click();
  await check(owner,{actions:2,enemies:{'vampiric-tall':{hp:45,bleeding:1}}});
  if(peer)await check(peer,{enemies:{'vampiric-tall':{hp:45,bleeding:1}}});

  await expect(attack).toBeEnabled();await attack.click();
  await check(owner,{actions:1,enemies:{'vampiric-tall':{hp:39,bleeding:1}}});
  if(peer)await check(peer,{enemies:{'vampiric-tall':{hp:39,bleeding:1}}});

  target='Another Raider';
  const inventory=owner.locator('#inventoryOverlay');
  await owner.locator('#inventoryBtn').click();
  await inventory.locator('#invTabInventory').click();
  await inventory.locator('#inventoryList .invCard').filter({hasText:'Throwing Knife'}).getByRole('button',{name:'Use',exact:true}).click();
  const final={weapon:'EQ019',hp:6,enemies:{'vampiric-tall':{hp:39,bleeding:1},'bloodletter-knife':{hp:13,bleeding:1}},knives:2};
  await check(owner,final);
  if(peer){
   await check(peer,final);
   await open(owner);await join(owner,code,'Aldric');
  }else await owner.evaluate(()=>{const save=buildSaveFile('Bloodletter Axe');applyLoadedSave(save);lobbyClose()});
  await check(owner,final);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});
