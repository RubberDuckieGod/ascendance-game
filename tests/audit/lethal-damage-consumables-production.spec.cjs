'use strict';
const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');
const net=require('node:net');
const {spawn}=require('node:child_process');
const {once}=require('node:events');

let server;
test.beforeAll(async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-lethal-consumable-'));
 const listener=net.createServer();
 listener.listen(0,'127.0.0.1');
 await once(listener,'listening');
 const {port}=listener.address();
 await new Promise(resolve=>listener.close(resolve));
 const child=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 server={dir,child,url:`http://127.0.0.1:${port}/`,log:''};
 for(const stream of [child.stdout,child.stderr])stream.on('data',chunk=>{server.log=(server.log+chunk).slice(-20000)});
 await expect.poll(async()=>{
  try{return (await fetch(server.url+'health')).ok}catch{return false}
 },{timeout:15000}).toBe(true);
});

test.afterAll(async()=>{
 if(!server)return;
 if(server.child.exitCode===null){
  const ended=once(server.child,'exit');
  server.child.kill('SIGTERM');
  await ended;
 }
 await fs.rm(server.dir,{recursive:true,force:true});
});

async function open(page){
 page.on('dialog',dialog=>dialog.dismiss());
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascMechanics33621&&window.ascStatus33627?.ready()&&window.ascEnemyRuntime1074?.ready());
 await page.evaluate(()=>{
  window.testPackets=[];
  const receive=mpHandleMessage;
  mpHandleMessage=function(message){
   if(message.type==='ROOM_STATE'||message.type==='STATE'||message.type==='MECHANICS_COMMAND_ACK')testPackets.push(structuredClone(message));
   return receive.apply(this,arguments);
  };
 });
}

async function saveFixture(page,itemId,finalDay){
 return page.evaluate(({id,finalDay})=>{
  init('Q001',['Aldric','Lyra']);
  const campaignId=g.campaign.instanceId32537||'Q001-VICTORY-HISTORY-FIXTURE';
  g.campaign.instanceId32537=campaignId;
  if(finalDay){
   Object.assign(g.campaign,{masterworksDowntime1061:true,masterworksDowntimeAuthority1061:campaignId});
   g.campaign.day=5;
   g.lyra.hp=0;
   (g.campaign.heroFates??={}).Lyra={status:'Lost',quest:'Q001',day:5,completedQuests:['Q003'],cause:'Enemy Attack',locationKey:'0,0'};
   addInventoryItem('Lyra','LT004','loot',1);
  }
  lobbyClose();
  const origin=g.tiles['0,0'];
  Object.assign(origin,{edges:{E:true},enemies:[],visited:true,firstVisitTriggered:true,revealResolved:true});
  const lookout=structuredClone(origin);
  Object.assign(lookout,{id:'L006',name:'Lookout Hill',edges:{W:true},enemies:[]});
  g.tiles['1,0']=lookout;
  const captain=enemy('Captain');
  captain.hp=id===null?1:2;
  (id===null||id==='LT020'?origin:lookout).enemies.push(captain);
  if(id==='LT016')origin.enemies.push({...encounterEnemy320('E001'),name:'Nearby Goblin Raider',hp:9,max:9});
  Object.assign(q001State(),{captainSpawned:true,lookoutRevealed:true,captainDefeated:false,rescued:2,villagers:2,lost:0,fires:0,resolved:false});
  g.round=3;
  g.phase='Hero Phase';
  g.activeHero='Aldric';
  g.hero={x:0,y:0};
  g.actions=1;
  Object.assign(g.lyra,{x:0,y:0,actions:0});
  if(id!==null)addInventoryItem('Aldric',id,'loot',1);
  if(id==='LT019')heroInventory('Aldric').find(row=>row.id===id).qty='1';
  render();
  const save=serializableGameState();
  save.adventureStarted32723=true;
  save.game.adventureStarted32723=true;
  save.game.roomAuthority3300={version:'3.36.21',round:3,phase:'Hero Phase',turnHero:'Aldric',
   started:{Aldric:true,Lyra:false},actions:{Aldric:1,Lyra:0},startSeqByHero:{Aldric:1,Lyra:0},
   passed:{Aldric:false,Lyra:false},activationSeq:1,seq:4};
  save.explorationAuthority3305={version:'3.30.7',seq:1,pendingByHero:{}};
  return save;
 },{id:itemId,finalDay});
}

async function join(page,code,hero){
 await page.evaluate(({code,hero})=>{
  lobbySetMultiplayerControls('remote',code,hero);
  mpFreshNewGame32529=false;
  mpConnect();
 },{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}

async function canonical(page){
 const before=await page.evaluate(()=>{
  const before=testPackets.length;
  mpSend('REQUEST_STATE',{});
  return before;
 });
 await page.waitForFunction(before=>testPackets.slice(before).some(message=>message.type==='ROOM_STATE'),before);
 return page.evaluate(before=>testPackets.slice(before).find(message=>message.type==='ROOM_STATE').data.game,before);
}

for(const [itemId,finalDay] of [['LT016',false],['LT019',false],['LT020',false],['LT020',true]])test(`Q001 ${itemId} uses the last Action, removes the Captain and commits one reward before turn release${finalDay?' on the final Masterworks day':''}`,async({browser},info)=>{
 test.setTimeout(90000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try{
  const [actor,peer]=await Promise.all(contexts.map(context=>context.newPage()));
  await Promise.all([open(actor),open(peer)]);
  const code=`LETHAL${Date.now()}${Math.floor(Math.random()*10000)}`;
  const save=await saveFixture(actor,itemId,finalDay);
  expect(save.game.campaign.q001).toMatchObject({captainDefeated:false,resolved:false});
  await fs.writeFile(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state:save}));
  await join(actor,code,'Aldric');
  await join(peer,code,'Lyra');
  await actor.waitForFunction(()=>ascRoomTurn33618.state()?.damageConsumables1089===true);
  const before=await canonical(actor);
  const captain=Object.values(before.tiles).flatMap(tile=>tile.enemies||[]).find(enemy=>enemy.type==='Captain');
  expect(captain).toMatchObject({hp:2,name:'Goblin Captain',roomEnemyId3301:expect.any(String)});
  expect(before.actions).toBe(1);
  expect(before.campaign.q001.captainDefeated).toBe(false);
  expect(Number(before.inventory.Aldric.find(row=>row.id===itemId).qty)).toBe(1);
  let payment;
  if(itemId==='LT016'){
   await actor.locator('#inventoryBtn').click();
   const inventory=actor.locator('#inventoryOverlay');
   await inventory.locator('#invTabInventory').click();
   await inventory.locator('#inventoryList .invCard').filter({hasText:'Fire Flask'}).getByRole('button',{name:'Use',exact:true}).click();
   const picker=actor.getByRole('dialog',{name:'Fire Flask',exact:true});
   await expect(picker.getByRole('button',{name:'Nearby Goblin Raider',exact:true})).toBeVisible();
   await expect(peer.getByRole('dialog',{name:'Fire Flask',exact:true})).toHaveCount(0);
   const whileChoosing=await canonical(actor);
   expect(whileChoosing.inventory.Aldric).toEqual(before.inventory.Aldric);
   expect(whileChoosing.actions).toBe(1);
   await picker.getByRole('button',{name:'Goblin Captain',exact:true}).click();
   const received=await actor.waitForFunction(id=>testPackets.find(message=>
    message.type==='MECHANICS_COMMAND_ACK'&&message.data?.result?.itemId===id)?.data.result,itemId);
   payment=await received.jsonValue();
  }else payment=await actor.evaluate(itemId=>useConsumable('Aldric','loot:'+itemId),itemId);
  const xpReward=finalDay?{Aldric:100}:{Aldric:100,Lyra:100};
  const heroInstances=finalDay?{Aldric:1}:{Aldric:1,Lyra:1};
  expect(payment).toMatchObject({cost:1,itemId,enemyId:captain.roomEnemyId3301,damage:2,killed:true,
   q001Victory1089:{quest:'Q001',gold:75,xpByHero:xpReward,reputation:1,heroInstances1061:heroInstances}});
  for(const page of [actor,peer]){
   await page.waitForFunction(finalDay=>g.campaign.questStatus.Q001==='Completed'&&
    (finalDay?Object.values(g.campaign.partyStash1061?.receipts||{}).some(receipt=>receipt.hero==='Lyra'):ascRoomTurn33618.state()?.passed?.Aldric===true),finalDay);
   const firstReward=await page.evaluate(()=>testPackets.find(message=>message.type==='STATE'&&message.data?.game?.campaign?.questStatus?.Q001==='Completed')?.data.game);
   expect(firstReward).toBeTruthy();
   expect(firstReward.actions).toBe(0);
   expect(firstReward.inventory.Aldric.some(row=>row.id===itemId)).toBe(false);
   expect(firstReward.lootDiscard.filter(id=>id===itemId)).toHaveLength((before.lootDiscard||[]).filter(id=>id===itemId).length+1);
   expect(firstReward.roomAuthority3300.turnHero).toBe('Aldric');
   if(finalDay)expect(firstReward.campaign).toMatchObject({day:5,downtime:true,afterQuestExplore32920:{active:false}});
  }
  const after=await canonical(peer);
  expect(after).toMatchObject({gold:before.gold+75,xp:{Aldric:(before.xp.Aldric||0)+100,Lyra:(before.xp.Lyra||0)+(xpReward.Lyra||0)},
   reputation:before.reputation+1,actions:0,roomAuthority3300:{turnHero:null}});
  expect(after.campaign.q001).toMatchObject({captainDefeated:true,resolved:true});
  expect(Object.values(after.campaign.questRewardReceipts33622).filter(row=>row.quest==='Q001')).toEqual([
   expect.objectContaining({heroInstances1061:heroInstances}),
  ]);
  expect(after.equipmentDecks.Common).toEqual(before.equipmentDecks.Common.slice(1));
  expect(Object.values(after.tiles).flatMap(tile=>tile.enemies||[]).some(enemy=>enemy.roomEnemyId3301===captain.roomEnemyId3301)).toBe(false);
  if(itemId==='LT016')expect(after.tiles['0,0'].enemies).toContainEqual(expect.objectContaining({name:'Nearby Goblin Raider',hp:9}));
  if(finalDay){
   expect(after.campaign.history).toContainEqual(expect.objectContaining({quest:'Q001',day:5,outcome:'Completed'}));
   expect(after.inventory.Lyra).toEqual([]);
   expect(Object.values(after.campaign.partyStash1061.receipts)).toEqual([
    expect.objectContaining({hero:'Lyra',completedQuests:['Q003'],cause:'Enemy Attack',locationKey:'0,0'}),
   ]);
   expect(after.campaign.partyStash1061.items).toContainEqual(expect.objectContaining({item:expect.objectContaining({kind:'loot',id:'LT004',qty:1})}));
  }
  await peer.evaluate(()=>mpSocket.close());
  await peer.waitForFunction(()=>!mpConnected());
  await join(peer,code,'Lyra');
  const restored=await canonical(peer);
  expect(restored.inventory).toEqual(after.inventory);
  expect(restored.campaign.questRewardReceipts33622).toEqual(after.campaign.questRewardReceipts33622);
  expect(restored.lootDiscard).toEqual(after.lootDiscard);
  if(finalDay)expect(restored.campaign.partyStash1061).toEqual(after.campaign.partyStash1061);
 }finally{
  await info.attach('lethal-consumable-room-log',{body:server.log,contentType:'text/plain'});
  await Promise.allSettled(contexts.map(context=>context.close()));
 }
});

test('Q001 last Basic Attack uses the generic room victory award and records living Hero instances',async({browser})=>{
 test.setTimeout(90000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try{
  const [actor,peer]=await Promise.all(contexts.map(context=>context.newPage()));
  await Promise.all([open(actor),open(peer)]);
  const code=`GENERICHISTORY${Date.now()}`;
  const save=await saveFixture(actor,null,false);
  await fs.writeFile(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state:save}));
  await join(actor,code,'Aldric');
  await join(peer,code,'Lyra');
  const before=await canonical(actor);
  expect(before.actions).toBe(1);
  expect(before.tiles['0,0'].enemies).toEqual([expect.objectContaining({type:'Captain',hp:1})]);
  await actor.locator('#attack').click();
  for(const page of [actor,peer]){
   await page.waitForFunction(()=>g.campaign.questStatus.Q001==='Completed'&&ascRoomTurn33618.state()?.passed?.Aldric===true,null,{timeout:15000});
   const completion=await page.evaluate(()=>testPackets.find(message=>message.type==='STATE'&&message.data?.game?.campaign?.questStatus?.Q001==='Completed')?.data.game);
   expect(completion?.roomAuthority3300.turnHero).toBe('Aldric');
   expect(Object.values(completion.campaign.questRewardReceipts33622)).toEqual([
    expect.objectContaining({quest:'Q001',heroInstances1061:{Aldric:1,Lyra:1}}),
   ]);
  }
  await expect.poll(()=>server.log).toContain(`Q001 VICTORY ${code} captain confirmed; completed=true`);
  const saved=await canonical(peer);
  expect(saved.xp).toMatchObject({Aldric:before.xp.Aldric+100,Lyra:before.xp.Lyra+100});
  expect(Object.values(saved.campaign.questRewardReceipts33622)).toEqual([
   expect.objectContaining({quest:'Q001',heroInstances1061:{Aldric:1,Lyra:1}}),
  ]);
 }finally{
  await Promise.allSettled(contexts.map(context=>context.close()));
 }
});
