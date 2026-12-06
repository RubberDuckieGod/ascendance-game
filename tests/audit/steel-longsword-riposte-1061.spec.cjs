'use strict';
const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises');
const net=require('node:net');
const os=require('node:os');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {once}=require('node:events');

let server;
test.beforeAll(async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-steel-riposte-'));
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
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascPhaseSync33625?.ready());
 await page.evaluate(()=>{
  window.riposteDiagnostics=[];
  const receive=mpHandleMessage;
  mpHandleMessage=function(message){
   if(['ENEMY_CHOICE_REJECTED1074','ENEMY_CHOICE_RESULT1074','ROUND_RESOLVE_REJECTED'].includes(message.type))
    riposteDiagnostics.push(message);
   return receive.apply(this,arguments);
  };
 });
}
async function seed(page,{room=false,etched=false,rangedOnly=false,trophy=false,ember=false}={}){
 return page.evaluate(({room,etched,rangedOnly,trophy,ember})=>{
  const roster=room?['Aldric','Lyra']:['Aldric'];
  init('Q003',roster);lobbyClose();
  lobbySetMultiplayerControls('local','LOCAL-RIPOSTE','Aldric');
  g.campaign.instanceId32537='native-steel-riposte';
  g.activeHero=g.turnHero='Aldric';g.round=2;g.phase='Hero Phase';g.actions=3;g.adventureLog=[];g.hero={x:0,y:0};
  g.heroHand=[];g.heroDeck=[];g.heroDiscard=[];g.lyraHand=[];g.lyraDeck=[];g.lyraDiscard=[];
  const origin=g.tiles['0,0'];
  Object.assign(origin,{edges:{},enc:false,revealResolved:true,visited:true,enemies:[]});
  const surface=LOCS.find(tile=>tile.id==='L129');
  g.tiles['1,0']={...structuredClone(surface),edges:{},visited:true,revealResolved:true,revealed:true,enemies:[]};
  Object.assign(g.campaign,{downtime:true,day:2,lastQuestOutcome:{quest:'Q003',day:1,outcome:'Completed'},
   professionMastery3280:{Blacksmithing:2,Enchanting:4},afterQuestExplore32920:{active:false},factionReputation3342:{spiritCourt:1}});
  addInventoryItem('Aldric','LT039','loot',2);addInventoryItem('Aldric','LT049','loot',1);
  g.gold=etched?80:30;
  if(ascDowntimeRules33622.act(g,'Aldric','Craft').error)throw Error('Missing native Forge Craft activity.');
  if(g.equipmentDecks.Uncommon.filter(id=>id==='EQ004').length!==1)throw Error('Missing the one stocked Steel Longsword.');
  const crafted=ascDowntimeRules33622.craft(g,'Aldric','CR010');
  if(crafted.error||g.equipmentDecks.Uncommon.includes('EQ004'))throw Error(crafted.error||'The Sword did not transfer from the Uncommon deck.');
  const sword=g.inventory.Aldric.find(item=>item.id==='EQ004');
  equipInventoryItem('Aldric',sword.key,sword.instanceId);
  if(g.equipped.Aldric.Weapon!=='EQ004')throw Error('The crafted Steel Longsword did not equip.');
  if(etched){
   g.hero.x=1;
   addInventoryItem('Aldric','LT069','loot',2);addInventoryItem('Aldric','LT064','loot',1);
   const quote=ascDowntimeRules33622.craftState(g,'Aldric','CR183');
   const target=quote.targets?.find(row=>row.itemId==='EQ004'&&row.slot==='Weapon');
   const mounted=ascDowntimeRules33622.craft(g,'Aldric','CR183',{targetReference:target?.reference});
   if(mounted.error||ascEquipmentInstances1061.weaponEtchingDamage(g,'Aldric','EQ004')!==1)
    throw Error(mounted.error||'Exact Steel Longsword was not etched.');
   g.hero.x=0;
  }
  g.campaign.downtime=false;delete g.campaign.lastQuestOutcome;
  const armor=g.equipmentDecks.Epic;
  armor.splice(armor.indexOf('EQ093'),1);addInventoryItem('Aldric','EQ093','equipment',1);
  equipInventoryItem('Aldric','equipment:EQ093');
  if(trophy){
   const stock=g.equipmentDecks.Uncommon;
   if(stock.filter(id=>id==='EQ101').length!==1)throw Error('Expected one physical Goblin Fang Talisman.');
   stock.splice(stock.indexOf('EQ101'),1);
   addInventoryItem('Aldric','EQ101','equipment',1);
   const talisman=g.inventory.Aldric.find(item=>item.id==='EQ101');
   equipInventoryItem('Aldric',talisman.key,talisman.instanceId);
   if(!ascEnemyWorld1074.goblinFangTalisman(g,'Aldric'))throw Error('The Goblin Fang Talisman did not equip.');
   g.gold=40;
  }
  if(ember){
   const stock=g.lootDeck.findIndex(card=>(typeof card==='string'?card:card.id)==='LT147');
   if(stock<0)throw Error('Expected the stocked Dragonfire Ember.');
   g.lootDeck.splice(stock,1);
   addInventoryItem('Aldric','LT147','loot',1);
  }
  g.conditions=['Protected',{name:'Barrier',remaining:2}];
  const enemy=(id,label,hp)=>({...encounterEnemy320(id),enemyUid1074:label,name:label,hp,max:hp,attack:0});
  origin.enemies=rangedOnly?[enemy('E002','ranged-attacker',18)]:
   [enemy('E001','original-attacker',etched||ember?18:1),enemy('E001','other-attacker',18)];
  if(room){
   g.tiles['2,0']={...structuredClone(origin),id:'L003',enemies:[]};
   Object.assign(g.lyra,{x:2,y:0,actions:0});
   g.adventureStarted32723=true;
   g.roomAuthority3300={version:'3.36.21',round:2,phase:'Hero Phase',turnHero:'Aldric',started:{Aldric:true,Lyra:false},
    actions:{Aldric:3,Lyra:0},startSeqByHero:{Aldric:1,Lyra:0},passed:{Aldric:false,Lyra:false},activationSeq:1,seq:4};
  }
  render();
  if(!room)return;
  const state=serializableGameState();state.adventureStarted32723=true;return state;
 },{room,etched,rangedOnly,trophy,ember});
}
function view(){
 const enemies=Object.values(g.tiles).flatMap(tile=>tile.enemies||[]);
 return {round:g.round,phase:g.phase,heroHp:g.hp,receipt:g.steelLongswordRiposte1061??null,ember:g.dragonfireEmber1061?.Aldric??null,
  enemies:Object.fromEntries(enemies.map(enemy=>[enemy.enemyUid1074,enemy.hp])),
  equipped:g.equipped.Aldric.Weapon,instance:g.equippedInstances1061?.Aldric?.Weapon?.instanceId,
  kills:g.heroKills3259?.Aldric??0,gold:g.gold,trophies:Object.values(g.trophyHunter1061?.defeats||{}),
  logs:g.adventureLog,packet:window.riposteDiagnostics};
}
async function pass(page){
 const button=page.locator('#pass32521');
 await expect(button).toBeEnabled();await button.click();
}
async function declineDefenses(page,count){
 const decline=page.locator('#reactionOverlay #declineReaction');
 for(let index=0;index<count;index++){
  await expect(decline).toBeVisible({timeout:10000});
  await decline.click();
 }
}
async function join(page,room,hero){
 await page.evaluate(({room,hero})=>{lobbySetMultiplayerControls('remote',room,hero);mpFreshNewGame32529=false;mpConnect()},{room,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}

for(const ember of [false,true])test(ember?'LT147 native solo Steel Longsword Riposte adds a separate Ember hit to the surviving attacker':
 'Steel Longsword automatically Ripostes against the first fully blocked melee attacker in solo and credits its defeat',async({page},info)=>{
 await open(page);await seed(page,{ember});
 await pass(page);
 try{
  await declineDefenses(page,2);
  await expect.poll(()=>page.evaluate(view),{timeout:12000}).toMatchObject({round:3,equipped:'EQ004',kills:ember?0:1,
   receipt:{round:2,hero:'Aldric',enemyId:'original-attacker',hpBefore:ember?18:1,etched:false},
   enemies:{'other-attacker':18}});
 }catch(error){
  await info.attach('solo melee', {contentType:'application/json',body:JSON.stringify(await page.evaluate(view))});
  throw error;
 }
 const state=await page.evaluate(view);
 if(ember){
  expect(state.enemies['original-attacker']).toBe(18-state.receipt.damage-1);
  expect(state.ember).toEqual(state.receipt.dragonfire);
  expect(state.ember.enemyUid).toBe('original-attacker');
  await page.evaluate(()=>applyLoadedSave(JSON.parse(JSON.stringify(buildSaveFile('Riposte Ember')))));
  expect((await page.evaluate(view)).ember).toEqual(state.ember);
 }else expect(state.enemies).not.toHaveProperty('original-attacker');
 expect(state.logs.filter(line=>line.includes('Steel Longsword — Riposte: Aldric makes a free melee Attack'))).toHaveLength(1);
});

test('Steel Longsword does not Riposte against a fully blocked ranged Attack from the same Location',async({page},info)=>{
 await open(page);await seed(page,{rangedOnly:true});
 const before=await page.evaluate(view);
 await pass(page);
 try{
  await declineDefenses(page,1);
  await expect.poll(()=>page.evaluate(view),{timeout:12000}).toMatchObject({round:3,heroHp:before.heroHp,receipt:null,enemies:{'ranged-attacker':18}});
 }catch(error){
  await info.attach('solo ranged', {contentType:'application/json',body:JSON.stringify(await page.evaluate(view))});
  throw error;
 }
 expect((await page.evaluate(view)).logs.some(line=>line.includes('ENEMY ATTACK — ranged-attacker'))).toBe(true);
});

for(const ember of [false,true])test(ember?'LT147 native room Steel Longsword Riposte saves the separate Ember hit through rejoin':
 'Two owners share the exact etched Steel Longsword Riposte after the Enemy phase and reconnect',async({browser},info)=>{
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 try{
  await Promise.all([open(owner),open(peer)]);
  const state=await seed(owner,{room:true,etched:true,ember}),room='STEELRIPOSTE'+Date.now();
  await fs.writeFile(path.join(server.dir,room+'.json'),JSON.stringify({room,state}));
  await join(owner,room,'Aldric');await join(peer,room,'Lyra');
  await pass(owner);
  await peer.evaluate(()=>{if(ascRoomTurn33618.state()?.turnHero!=='Lyra')ascRoomTurn33618.claim()});
  await peer.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Lyra');
  await pass(peer);
  await declineDefenses(owner,2);
  const weapon=state.game.equippedInstances1061.Aldric.Weapon;
  await expect.poll(()=>peer.evaluate(view),{timeout:22000}).toMatchObject({round:3,
   receipt:{round:2,hero:'Aldric',etched:true,weapon:{id:'EQ004',instanceId:weapon.instanceId}},enemies:{'other-attacker':18}});
  const resolved=await peer.evaluate(view);
  expect(resolved.enemies['original-attacker']).toBe(18-resolved.receipt.damage-Number(ember));
  if(ember)expect(resolved.ember).toEqual(resolved.receipt.dragonfire);
  expect(resolved.receipt.damage).toBeGreaterThan(1);
  expect(resolved.logs.filter(line=>line.includes('Steel Longsword — Riposte: Aldric makes a free melee Attack'))).toHaveLength(1);
  await owner.reload({waitUntil:'domcontentloaded'});
  await owner.waitForFunction(()=>window.ascEnemyRuntime1074?.ready());
  await join(owner,room,'Aldric');
  await expect.poll(async()=>(await owner.evaluate(view)).receipt).toEqual(resolved.receipt);
  if(ember)await expect.poll(async()=>(await owner.evaluate(view)).ember).toEqual(resolved.ember);
 }catch(error){
  for(const [label,page] of [['owner',owner],['peer',peer]]){
   const diagnostics=await page.evaluate(view).catch(()=>null);
   await info.attach(label+' Riposte diagnostics',{contentType:'application/json',body:JSON.stringify(diagnostics)});
  }
  throw error;
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

test('Approved Steel Longsword Riposte pays Trophy Hunter through the live room Enemy phase and rejoin',async({browser},info)=>{
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 try{
  await Promise.all([open(owner),open(peer)]);
  const state=await seed(owner,{room:true,trophy:true}),room='RIPOSTETROPHY'+Date.now();
  const file=path.join(server.dir,room+'.json');
  await fs.writeFile(file,JSON.stringify({room,state}));
  await join(owner,room,'Aldric');await join(peer,room,'Lyra');
  expect(await peer.evaluate(view)).toMatchObject({round:2,gold:40,trophies:[],enemies:{'original-attacker':1,'other-attacker':18}});
  await pass(owner);
  await peer.evaluate(()=>{if(ascRoomTurn33618.state()?.turnHero!=='Lyra')ascRoomTurn33618.claim()});
  await peer.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Lyra');
  await pass(peer);
  await declineDefenses(owner,2);
  await expect.poll(()=>peer.evaluate(view),{timeout:22000}).toMatchObject({round:3,gold:45,kills:1,trophies:[{hero:'Aldric'}],
   receipt:{round:2,hero:'Aldric',hpBefore:1,hpAfter:0},enemies:{'other-attacker':18}});
  const committed=await peer.evaluate(view),proof=committed.receipt;
  expect(committed.enemies).not.toHaveProperty('original-attacker');
  expect(committed.trophies).toEqual([{hero:'Aldric',enemyId:proof.enemyId}]);
  const approved=(await owner.evaluate(view)).packet.find(message=>message.type==='ENEMY_CHOICE_RESULT1074'&&message.data?.riposte?.enemyId===proof.enemyId);
  expect(approved?.data.riposte).toEqual(proof);
  const saved=JSON.parse(await fs.readFile(file,'utf8')).state.game;
  expect(saved.gold).toBe(45);
  expect(Object.values(saved.trophyHunter1061.defeats)).toEqual(committed.trophies);
  await owner.reload({waitUntil:'domcontentloaded'});
  await owner.waitForFunction(()=>window.ascEnemyRuntime1074?.ready());
  await join(owner,room,'Aldric');
  await expect.poll(()=>owner.evaluate(view)).toMatchObject({gold:45,trophies:committed.trophies,receipt:proof});
 }catch(error){
  for(const [label,page] of [['owner',owner],['peer',peer]]){
   const diagnostic=await page.evaluate(view).catch(()=>null);
   await info.attach(label+' Trophy Hunter Riposte diagnostics',{contentType:'application/json',body:JSON.stringify(diagnostic)});
  }
  throw error;
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

async function stageLastStand(page,room){
 return page.evaluate(room=>{
  init('Q003',['Aldric','Kael']);lobbyClose();
  lobbySetMultiplayerControls('local','RIPOSTE-LAST-STAND','Aldric');
  Object.assign(g,{activeHero:'Aldric',turnHero:'Aldric',round:1,phase:'Hero Phase',actions:3,adventureLog:[]});
  g.campaign.instanceId32537='steel-riposte-last-stand';
  const print=LOCS.find(tile=>tile.id==='L129');
  const throne={...structuredClone(print),edges:{E:true},revealed:true,revealResolved:true,visited:true,enc:false,enemies:[]};
  g.tiles={'0,0':throne};
  g.hero={x:0,y:0};g.heroHand=[];g.heroDeck=[];g.heroDiscard=[];
  const kael=ascStatusRules33627.body(g,'Kael');
  const held=[...kael.hand,...kael.deck,...kael.discard].find(card=>card.speed==='Action');
  if(!held?.uid)throw Error('Missing a real unspent Hero card for the Last Stand fixture.');
  Object.assign(kael,{x:0,y:0,actions:room?2:0,hand:[held],deck:[],discard:[],
   conditions:['Protected',{name:'Barrier',remaining:2}]});
  const transfer=(rarity,id)=>{
   const cards=g.equipmentDecks[rarity],index=cards.indexOf(id);
   if(index<0)throw Error('Missing the printed stock for '+id);
   cards.splice(index,1);
   addInventoryItem('Kael',id,'equipment',1);
   equipInventoryItem('Kael','equipment:'+id);
  };
  transfer('Uncommon','EQ004');transfer('Epic','EQ093');
  if(g.equipped.Kael.Weapon!=='EQ004'||g.equipped.Kael.Armor!=='EQ093')throw Error('The real Sword and armor must be equipped.');
  Object.assign(g.campaign,{downtime:true,day:1,lastQuestOutcome:{quest:'Q003',day:1,outcome:'Completed'},
   professionMastery3280:{Enchanting:4},afterQuestExplore32920:{active:false},factionReputation3342:{spiritCourt:1}});
  g.gold=50;
  addInventoryItem('Kael','LT069','loot',2);addInventoryItem('Kael','LT064','loot',1);
  if(ascDowntimeRules33622.act(g,'Kael','Craft').error)throw Error('Missing the legal Enchanting activity.');
  const selected=ascDowntimeRules33622.craftState(g,'Kael','CR183').targets?.find(slot=>slot.itemId==='EQ004'&&slot.slot==='Weapon');
  const mounted=ascDowntimeRules33622.craft(g,'Kael','CR183',{targetReference:selected?.reference});
  if(mounted.error||ascEquipmentInstances1061.weaponEtchingDamage(g,'Kael','EQ004')!==1)throw Error(mounted.error||'The equipped Sword was not etched.');
  g.campaign.downtime=false;delete g.campaign.lastQuestOutcome;
  g.equipped.Aldric={Weapon:'EQ045',Offhand:null,Shield:null,Armor:null,Accessory:[]};
  g.tiles['1,0']={...structuredClone(LOCS.find(tile=>tile.id==='L003')),edges:{W:true},revealed:true,
   visited:true,revealResolved:true,enemies:[],enc:false};
  g.hero={x:1,y:0};
  Object.assign(throne,{id:'L021',name:'Goblin Throne Room',
   enemies:[{...encounterEnemy320('E032'),enemyId:'E032',name:'The Goblin King',enemyUid1074:'riposte-goblin-king',hp:15,armor:0,attack:0,range:0}]});
  if(room){
   g.adventureStarted32723=true;
   g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:'Aldric',
    started:{Aldric:true,Kael:true},actions:{Aldric:3,Kael:2},startSeqByHero:{Aldric:1,Kael:1},
    passed:{Aldric:false,Kael:false},activationSeq:1,seq:4};
  }
  render();
  return {state:serializableGameState(),cardUid:held.uid,hp:kael.hp,instance:g.equippedInstances1061.Kael.Weapon.instanceId};
 },room);
}
function lastStandView(){
 const unit=g.heroRuntimeStates.Kael,king=Object.values(g.tiles).flatMap(tile=>tile.enemies||[])
  .find(enemy=>enemy.enemyUid1074==='riposte-goblin-king');
 return {round:g.round,phase:g.phase,heroHp:unit.hp,actions:unit.actions,hand:unit.hand.map(card=>card.uid),
  discard:unit.discard.map(card=>card.uid),enemyHp:king?.hp??0,lastStand:!!king?.enemyState1074?.lastStand,
  kingActivation:king?.enemyState1074?.activationSerial,receipt:g.steelLongswordRiposte1061??null,
  log:g.adventureLog.slice(0,40),diagnostics:window.riposteDiagnostics};
}
async function hitLastStand(page){
 const button=page.locator('#attack');
 await expect(button).toBeEnabled();await button.click();
}
test('Solo Steel Longsword Ripostes during the real Goblin King’s immediate Last Stand',async({page},info)=>{
 await open(page);
 const {hp,cardUid,instance}=await stageLastStand(page,false);
 await hitLastStand(page);
 try{
  await expect.poll(()=>page.evaluate(lastStandView),{timeout:12000}).toMatchObject({round:1,phase:'Hero Phase',heroHp:hp,
   actions:0,hand:[cardUid],discard:[],lastStand:true,receipt:{round:1,hero:'Kael',enemyId:'riposte-goblin-king',
    weapon:{id:'EQ004',instanceId:instance},etched:true}});
  const result=await page.evaluate(lastStandView);
  expect(result.receipt.damage).toBeGreaterThan(0);
  expect(result.enemyHp).toBe(result.receipt.hpAfter);
 }catch(error){
  await info.attach('solo immediate Riposte',{contentType:'application/json',body:JSON.stringify(await page.evaluate(lastStandView))});
  throw error;
 }
});

test('Two owners settle one etched Riposte in the Goblin King’s immediate job, across rejoin and the ordinary phase',async({browser},info)=>{
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [worker,owner]=await Promise.all(contexts.map(context=>context.newPage())),wire=[];
 try{
  for(const [page,role] of [[worker,'Aldric'],[owner,'Kael']])page.on('websocket',socket=>{
   for(const direction of ['framesent','framereceived'])socket.on(direction,({payload})=>{
    const msg=JSON.parse(String(payload));
    if(/^(ENEMY_ACTIVATION|ENEMY_CHOICE|ROUND_RESOLVE|COMBAT_COMMAND)/.test(msg.type))wire.push({role,direction,type:msg.type,data:msg.data});
   });
  });
  await Promise.all([open(worker),open(owner)]);
  const {state,cardUid,hp,instance}=await stageLastStand(worker,true),room='RIPOSTELASTSTAND'+Date.now();
  await fs.writeFile(path.join(server.dir,room+'.json'),JSON.stringify({room,state}));
  await join(worker,room,'Aldric');await join(owner,room,'Kael');
  await hitLastStand(worker);
  await expect.poll(()=>wire.find(item=>item.type==='ENEMY_ACTIVATION_ACK1074'&&!item.data.duplicate),{timeout:16000}).toBeTruthy();
  await expect.poll(()=>owner.evaluate(lastStandView)).toMatchObject({round:1,heroHp:hp,phase:'Hero Phase',
   actions:2,hand:[cardUid],discard:[],lastStand:true,receipt:{round:1,hero:'Kael',weapon:{id:'EQ004',instanceId:instance},etched:true}});
  const immediate=await owner.evaluate(lastStandView);
  const job=wire.find(item=>item.role==='Aldric'&&item.type==='ENEMY_ACTIVATION_RESOLVE1074')?.data;
  const requests=()=>wire.filter(item=>item.direction==='framesent'&&item.data?.steelLongswordRiposte1061);
  expect(requests()).toHaveLength(1);
  expect(requests()[0].data.phaseTxnId).toBe(job.token);
  expect(immediate.receipt.enemyId).toBe(requests()[0].data.steelLongswordRiposte1061.enemyId);
  expect(immediate.enemyHp).toBe(immediate.receipt.hpAfter);
  expect(immediate.receipt.damage).toBeGreaterThan(0);
  const ordinaryCombat=wire.filter(item=>item.direction==='framesent'&&item.type==='COMBAT_COMMAND').flatMap(item=>item.data.enemyEvents1074||[]);
  expect(ordinaryCombat.some(event=>event.attack?.attackerId==='Kael')).toBe(false);

  await owner.reload({waitUntil:'domcontentloaded'});await owner.waitForFunction(()=>window.ascEnemyRuntime1074?.ready());
  await join(owner,room,'Kael');
  await expect.poll(async()=>(await owner.evaluate(lastStandView)).receipt).toEqual(immediate.receipt);
  await pass(worker);
  await owner.evaluate(()=>{if(ascRoomTurn33618.state()?.turnHero!=='Kael')ascRoomTurn33618.claim()});
  await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Kael');
  await pass(owner);
  await expect.poll(async()=>{
   const decline=worker.locator('#reactionOverlay #declineReaction');
   if(await decline.isVisible())await decline.click();
   return owner.evaluate(lastStandView);
  },{timeout:20000}).toMatchObject({round:2,phase:'Hero Phase',enemyHp:immediate.enemyHp,receipt:immediate.receipt});
  expect(requests()).toHaveLength(1);
  const ordinary=await owner.evaluate(lastStandView);
  expect(ordinary.kingActivation).toBeGreaterThan(immediate.kingActivation);
  expect(ordinary.log.some(line=>line.includes('damage to Kael')&&line.includes('The Goblin King')&&line.includes(' = 0 damage'))).toBe(true);
 }catch(error){
  for(const [label,page] of [['worker',worker],['owner',owner]]){
   const diagnostics=await page.evaluate(lastStandView).catch(()=>null);
   await info.attach(label+' immediate Riposte',{contentType:'application/json',body:JSON.stringify(diagnostics)});
  }
  const short=wire.map(item=>({role:item.role,type:item.type,reason:item.data?.reason,hit:item.data?.steelLongswordRiposte1061?.hitId}));
  await info.attach('Riposte phase wire',{contentType:'application/json',body:JSON.stringify(short)});
  throw error;
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

async function stageCrackTheWhip(page,room){
 await seed(page,{room,etched:room});
 return page.evaluate(room=>{
  const origin=g.tiles['0,0'];
  origin.enemies=[{...encounterEnemy320('E007'),enemyUid1074:'crack-the-whip-source',name:'Goblin Beastmaster'},
   {...encounterEnemy320('E020'),enemyUid1074:'crack-the-whip-wolf',name:'Commanded Wolf',hp:1,attack:0}];
  g.adventureLog=[];
  render();
  if(room){
   const state=serializableGameState();state.adventureStarted32723=true;return state;
  }
 },room);
}
for(const room of [false,true])test(`Steel Longsword Ripostes against Crack the Whip’s actual commanded Wolf in ${room?'two-client play':'solo play'}`,async({browser},info)=>{
 const ownerContext=await browser.newContext(),owner=await ownerContext.newPage();
 const peerContext=room?await browser.newContext():null,peer=peerContext?await peerContext.newPage():null;
 const outbound=[];
 try{
  owner.on('websocket',socket=>socket.on('framesent',({payload})=>{
   const msg=JSON.parse(String(payload));
   if(msg.type==='ENEMY_CHOICE_REQUEST1074'&&msg.data?.steelLongswordRiposte1061)outbound.push(msg.data);
  }));
  await open(owner);if(peer)await open(peer);
  const state=await stageCrackTheWhip(owner,room);
  if(peer){
   const code='RIPOSTECRACKTHEWHIP'+Date.now();
   await fs.writeFile(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state}));
   await join(owner,code,'Aldric');await join(peer,code,'Lyra');
  }
  await pass(owner);
  if(peer){
   await peer.evaluate(()=>{if(ascRoomTurn33618.state()?.turnHero!=='Lyra')ascRoomTurn33618.claim()});
   await peer.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Lyra');
   await pass(peer);
  }
  await declineDefenses(owner,1);
  await expect.poll(()=>(peer||owner).evaluate(view),{timeout:18000}).toMatchObject({round:3,kills:1,equipped:'EQ004',
   receipt:{round:2,hero:'Aldric',hpBefore:1,hpAfter:0,etched:room,command:{ability:'E007.CrackTheWhip'}}});
  const result=await (peer||owner).evaluate(view);
  expect(result.enemies['crack-the-whip-source']).toBeGreaterThan(0);
  expect(result.enemies).not.toHaveProperty('crack-the-whip-wolf');
  expect(result.logs.some(line=>line.includes('ENEMY ATTACK — Commanded Wolf'))).toBe(true);
  expect(result.logs.some(line=>line.includes('ENEMY ATTACK — Goblin Beastmaster'))).toBe(false);
  if(peer){
   expect(outbound).toHaveLength(1);
   const evidence=outbound[0].steelLongswordRiposte1061;
   expect(evidence.enemyId).toBe(result.receipt.enemyId);
   expect(evidence.hitId).toContain('crack-the-whip-source');
   expect(evidence.beforeState?.activationSerial??0).toBe(0);
   expect(evidence.command.sourceId).toBe(result.receipt.command.sourceId);
  }
 }catch(error){
  for(const [label,page] of [['owner',owner],...(peer?[['peer',peer]]:[])]){
   const diagnostics=await page.evaluate(view).catch(()=>null);
   await info.attach(label+' commanded Riposte',{contentType:'application/json',body:JSON.stringify(diagnostics)});
  }
  await info.attach('commanded Riposte requests',{contentType:'application/json',body:JSON.stringify(outbound)});
  throw error;
 }finally{await Promise.allSettled([ownerContext.close(),peerContext?.close()])}
});


async function seedDuelist(page,{room=false,ranged=false,attackOnly=0,ember=false}={}){
 return page.evaluate(({room,ranged,attackOnly,ember})=>{
  const hero=room?'Lyra':'Aldric',weapon='EQ010';
  init('Q003',room?['Aldric','Lyra']:['Aldric']);lobbyClose();
  lobbySetMultiplayerControls('local','LOCAL-DUELIST','Aldric');
  g.campaign.instanceId32537='native-duelist-riposte';
  Object.assign(g,{activeHero:'Aldric',turnHero:'Aldric',round:2,phase:'Hero Phase',actions:3,hp:30,maxHp:30,
   heroHand:[],heroDeck:[],heroDiscard:[],lyraHand:[],lyraDeck:[],lyraDiscard:[],adventureLog:[],adventureStarted32723:true});
  const origin=g.tiles['0,0'];
  Object.assign(origin,{edges:{},enc:false,revealResolved:true,visited:true});
  const enemy=(id,label)=>({...encounterEnemy320(id),enemyUid1074:label,name:label,hp:18,max:18,maxHp:18,attack:0});
  origin.enemies=[enemy(ranged?'E002':'E001','rapier-attacker'),...(!ranged?[enemy('E001','later-attacker')]:[])];
  const stock=g.equipmentDecks.Rare.indexOf(weapon);
  if(stock<0)throw Error("Expected a stocked Duelist's Rapier.");
  g.equipmentDecks.Rare.splice(stock,1);
  addInventoryItem(hero,weapon,'equipment',1);
  equipInventoryItem(hero,'equipment:'+weapon);
  if(g.equipped[hero].Weapon!==weapon)throw Error('The physical Rapier did not equip.');
  if(ember){
   const index=g.lootDeck.findIndex(card=>(typeof card==='string'?card:card.id)==='LT147');
   if(index<0)throw Error('Expected the stocked Dragonfire Ember.');
   g.lootDeck.splice(index,1);
   addInventoryItem(hero,'LT147','loot',1);
  }
  if(room){
   g.hero={x:2,y:0};g.lyra.x=0;g.lyra.y=0;g.lyra.actions=3;g.lyra.hp=g.lyra.maxHp=30;
   g.tiles['2,0']={...structuredClone(origin),id:'L003',enemies:[]};
   g.roomAuthority3300={version:'3.36.21',round:2,phase:'Hero Phase',turnHero:'Aldric',actions:{Aldric:3,Lyra:3},
    started:{Aldric:true,Lyra:false},startSeqByHero:{Aldric:1,Lyra:0},passed:{Aldric:false,Lyra:false},activationSeq:1,seq:4};
  }else{
   g.hero={x:0,y:0};g.attackOnlyActions=attackOnly;
  }
  render();
  return serializableGameState();
 },{room,ranged,attackOnly,ember});
}
function duelistView(hero='Aldric'){
 const enemies=Object.values(g.tiles).flatMap(tile=>tile.enemies||[]);
 return {round:g.round,phase:g.phase,hp:ascStatusRules33627.body(g,hero).hp,receipt:g.duelistRapierRiposte1061?.[hero]??null,
  ember:g.dragonfireEmber1061?.[hero]??null,
  enemies:Object.fromEntries(enemies.map(enemy=>[enemy.enemyUid1074,enemy.hp])),logs:g.adventureLog,packet:window.riposteDiagnostics};
}

for(const ember of [false,true])test(ember?'LT147 native solo Rapier Riposte Master adds a separate Ember hit and preserves the saved Action cost':
 'EQ010 Riposte Master spends a saved Action on the first melee attacker in solo and persists across save/load',async({page},info)=>{
 const prompts=[];
 await open(page);await seedDuelist(page,{ember});
 await pass(page);
 try{
  await declineDefenses(page,1);
  const riposte=page.getByRole('dialog',{name:'Riposte Master',exact:true});
  await expect(riposte).toContainText('rapier-attacker');
  prompts.push(await riposte.innerText());
  await riposte.getByRole('button',{name:'Riposte Master (1 Action)',exact:true}).click();
  await declineDefenses(page,1);
  await expect.poll(()=>page.evaluate(duelistView),{timeout:12000}).toMatchObject({round:3,
   receipt:{round:2,hero:'Aldric',enemyId:'rapier-attacker',heroActionsBefore:3,heroActionsAfter:2,attackOnlyActions:0},
   enemies:{'later-attacker':18}});
 }catch(error){
  await info.attach('Duelist solo evidence',{contentType:'application/json',body:JSON.stringify({prompts,state:await page.evaluate(duelistView)})});
  throw error;
 }
 const resolved=await page.evaluate(duelistView);
 expect(resolved.receipt.damage).toBeGreaterThan(0);
 expect(resolved.enemies['rapier-attacker']).toBe(18-resolved.receipt.damage-Number(ember));
 if(ember)expect(resolved.ember).toEqual(resolved.receipt.dragonfire);
 expect(resolved.logs.filter(line=>line.includes('ENEMY ATTACK —'))).toHaveLength(2);
 expect(prompts).toHaveLength(1);
 await page.evaluate(()=>applyLoadedSave(JSON.parse(JSON.stringify(buildSaveFile('Riposte Master')))));
 expect((await page.evaluate(duelistView)).receipt).toEqual(resolved.receipt);
 if(ember)expect((await page.evaluate(duelistView)).ember).toEqual(resolved.ember);
});

for(const scenario of [{ranged:true,attackOnly:0,reason:'ranged Attack'},{ranged:false,attackOnly:3,reason:'Attack-only Actions'}])
 test(`EQ010 Riposte Master is unavailable for ${scenario.reason}`,async({page})=>{
  const prompts=[];
  page.on('dialog',dialog=>{prompts.push(dialog.message());return dialog.dismiss()});
  await open(page);await seedDuelist(page,scenario);
  await pass(page);
  await declineDefenses(page,scenario.ranged?1:2);
  await expect.poll(()=>page.evaluate(duelistView),{timeout:12000}).toMatchObject({
   round:3,receipt:null,enemies:{'rapier-attacker':18}
  });
  expect((await page.evaluate(duelistView)).logs.some(line=>line.includes('ENEMY ATTACK — rapier-attacker'))).toBe(true);
  expect(prompts.filter(line=>line.includes('Riposte Master'))).toEqual([]);
 });

for(const ember of [false,true])test(ember?'LT147 native room Rapier Riposte Master saves one approved separate Ember hit through rejoin':
 'EQ010 Riposte Master requires the Rapier owner and exact melee attacker in a two-client room',async({browser},info)=>{
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [worker,owner]=await Promise.all(contexts.map(context=>context.newPage()));
 const frames=[];
 try{
  for(const [role,page] of [['Aldric',worker],['Lyra',owner]])page.on('websocket',socket=>{
   for(const direction of ['framesent','framereceived'])socket.on(direction,frame=>{
    const packet=JSON.parse(String(frame.payload));
    if(/^(ENEMY_CHOICE|ROUND_RESOLVE)/.test(packet.type))frames.push({role,direction,...packet});
   });
  });
  await Promise.all([open(worker),open(owner)]);
  const snapshot=await seedDuelist(worker,{room:true,ember}),room='DUELISTRIPOSTE'+Date.now(),file=path.join(server.dir,room+'.json');
  await fs.writeFile(file,JSON.stringify({room,state:snapshot}));
  await join(worker,room,'Aldric');await join(owner,room,'Lyra');
  await pass(worker);
  await owner.evaluate(()=>{if(ascRoomTurn33618.state()?.turnHero!=='Lyra')ascRoomTurn33618.claim()});
  await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Lyra');
  await pass(owner);
  const ownerOffer=()=>frames.find(entry=>entry.role==='Lyra'&&entry.direction==='framereceived'&&entry.type==='ENEMY_CHOICE_OFFER1074'&&entry.data.ability==='EQ010.RiposteMaster');
  await expect.poll(()=>ownerOffer()?.data,{timeout:15000}).toMatchObject({hero:'Lyra',responderRole:'Lyra',resolverRole:'Aldric'});
  const request=frames.find(entry=>entry.role==='Aldric'&&entry.direction==='framesent'&&entry.type==='ENEMY_CHOICE_REQUEST1074'&&entry.data.id===ownerOffer().data.id)?.data;
  expect(request).toBeDefined();
  await worker.evaluate(({choiceId,request})=>{
   const receive=mpHandleMessage;
   mpHandleMessage=function(packet){
    if(packet.type==='ENEMY_CHOICE_REJECTED1074'&&packet.data.id===choiceId&&packet.data.reason.includes('assigned Hero owner')){
     mpHandleMessage=receive;
     return;
    }
    return receive.apply(this,arguments);
   };
   mpSend('ENEMY_CHOICE_RESPONSE1074',{id:choiceId,optionId:'riposte'});
   mpSend('ENEMY_CHOICE_REQUEST1074',{...request,id:'wrong-riposte-source',sourceUid:'wrong-source'});
  },{choiceId:ownerOffer().data.id,request});
  const rejected=id=>frames.find(entry=>entry.role==='Aldric'&&entry.direction==='framereceived'&&entry.type==='ENEMY_CHOICE_REJECTED1074'&&entry.data.id===id)?.data.reason;
  await expect.poll(()=>rejected(ownerOffer().data.id)).toContain('assigned Hero owner');
  await expect.poll(()=>rejected('wrong-riposte-source')).toContain('original attacker');
  await owner.locator('#reactionOverlay').getByRole('button',{name:'Riposte Master (1 Action)',exact:true}).click();
  for(const page of [worker,owner])await expect.poll(()=>page.evaluate(duelistView,'Lyra'),{timeout:18000}).toMatchObject({
   round:3,receipt:{round:2,hero:'Lyra',enemyId:request.sourceUid,heroActionsBefore:3,heroActionsAfter:2,attackOnlyActions:0},
   enemies:{'later-attacker':18}
  });
  const {receipt,enemies,ember:emberUse}=await owner.evaluate(duelistView,'Lyra');
  expect(enemies['rapier-attacker']).toBe(18-receipt.damage-Number(ember));
  if(ember)expect(emberUse).toEqual(receipt.dragonfire);
  expect(frames.filter(entry=>entry.direction==='framesent'&&entry.data?.duelistRapierRiposte1061&&entry.data.id!=='wrong-riposte-source')).toHaveLength(1);
  const stored=JSON.parse(await fs.readFile(file,'utf8')).state.game;
  expect(stored.duelistRapierRiposte1061.Lyra).toEqual(receipt);
  if(ember)expect(stored.dragonfireEmber1061.Lyra).toEqual(emberUse);
  await owner.reload({waitUntil:'domcontentloaded'});
  await owner.waitForFunction(()=>window.ascEnemyRuntime1074?.ready());
  await join(owner,room,'Lyra');
  await expect.poll(async()=>(await owner.evaluate(duelistView,'Lyra')).receipt).toEqual(receipt);
  if(ember)await expect.poll(async()=>(await owner.evaluate(duelistView,'Lyra')).ember).toEqual(emberUse);
 }finally{
  await info.attach('duelist room frames',{contentType:'application/json',body:JSON.stringify(frames)});
  await Promise.allSettled(contexts.map(context=>context.close()));
 }
});

async function seedMatronTempo(page){
 return page.evaluate(()=>{
  const hero='Lucien',W=ascEnemyWorld1074;
  init('Q039',[hero,'Aldric']);lobbyClose();
  lobbySetMultiplayerControls('local','LOCAL-MATRON-TEMPO',hero);
  const route=g.pool.find(tile=>tile.id==='L137'),den=g.pool.find(tile=>tile.id==='L139');
  const entry=legal(route,heroPos(hero))[0];
  if(!entry)throw Error('Fungal Hollow needs a legal approach from the opening Location.');
  const opening=g.tiles['0,0'],entryKey=key(entry.x,entry.y);
  Object.assign(opening,{visited:true,revealed:true,revealResolved:true,enemies:[],enc:false});
  g.tiles[entryKey]={...route,edges:entry.edges,visited:true,revealed:true,revealResolved:true,enemies:[],enc:false};
  const choice=legal(den,entry)[0];
  if(!choice)throw Error('Blightheart Den needs a legal approach from Fungal Hollow.');
  const denKey=key(choice.x,choice.y);
  g.tiles[denKey]={...den,edges:choice.edges,visited:true,revealed:true,revealResolved:true,enemies:[]};
  g.pool=g.pool.filter(tile=>![route.id,den.id].includes(tile.id));
  g.campaign.instanceId32537='native-matron-tempo';
  g.campaign.c4FirstCureDistilled=false;
  g.campaign.c34Quest.flags.revealed.L137=true;
  if(!W.q039RevealDen(g,denKey).changed)throw Error('Expected to reveal the canonical Matron and Root Veins.');
  const roots=g.campaign.c34Quest.objectives;
  roots['L139#0'].hp=0;roots['L139#1'].hp=0;roots['L139#2'].hp=1;
  const stock=g.equipmentDecks.Rare,index=stock.indexOf('EQ010');
  if(index<0)throw Error('Expected a physical Duelist’s Rapier.');
  stock.splice(index,1);
  addInventoryItem(hero,'EQ010','equipment',1);
  equipInventoryItem(hero,'equipment:EQ010');
  const unit=runtimeHeroState(hero);
  Object.assign(unit,{x:entry.x,y:entry.y,actions:3,hp:12,maxHp:12,conditions:[]});
  Object.assign(g,{round:3,phase:'Hero Phase',activeHero:hero,adventureStarted32723:true});
  g.roomAuthority3300={version:'3.36.21',round:3,phase:'Hero Phase',turnHero:hero,actions:{[hero]:3,Aldric:0},
   started:{[hero]:true,Aldric:false},startSeqByHero:{[hero]:1,Aldric:0},passed:{[hero]:false,Aldric:false},activationSeq:1,seq:4};
  if(g.equipped[hero].Weapon!=='EQ010'||!g.equipped[hero].Accessory.includes('EQ143'))
   throw Error('The physical Rapier and Lucien’s starter Token must both be equipped.');
  render();
  const state=serializableGameState();
  state.adventureStarted32723=true;
  return {state,entryKey,denKey};
 });
}

function matronTempoView(){
 const hero='Lucien',W=ascEnemyWorld1074,unit=runtimeHeroState(hero),quest=g.campaign.c34Quest;
 const matron=W.find(g,quest.flags.q039MatronUid,false)?.en;
 return {round:g.round,phase:g.phase,location:W.key(ascStatusRules33627.position(g,hero)),actions:unit.actions,
  hp:unit.hp,root:quest.objectives['L139#2'].hp,matron:matron?.hp,
  receipt:g.duelistRapierRiposte1061?.[hero]??null,tempo:g.enemyRules1074?.receipts?.starterAttackBonuses1061?.[hero]?.EQ143??null,
  logs:g.adventureLog.filter(line=>/ROOT VEIN|Root Vein|Riposte|Tempo|Matron/.test(line)).slice(0,25)};
}

for(const multi of [false,true])test(`EQ143 Q039 ${multi?'room':'local'} uses Tempo on the actual Matron’s immediate Riposte Master`,async({page,browser},info)=>{
 const peerContext=multi?await browser.newContext():null,peer=peerContext?await peerContext.newPage():null;
 const room='MATRONTEMPO'+Date.now(),wire=[],prompts=[];
 for(const [role,client] of [['Lucien',page],['Aldric',peer]])if(client)client.on('websocket',socket=>{
  for(const direction of ['framesent','framereceived'])socket.on(direction,frame=>{
   const packet=JSON.parse(String(frame.payload));
   if(/^(ENEMY_ACTIVATION|ENEMY_CHOICE|COMBAT_COMMAND|HERO_COMMAND)/.test(packet.type))wire.push({role,direction,...packet});
  });
 });
 try{
  await Promise.all([open(page),...(peer?[open(peer)]:[])]);
  const {state,denKey,entryKey}=await seedMatronTempo(page);
  if(peer){
   await fs.writeFile(path.join(server.dir,room+'.json'),JSON.stringify({room,state}));
   await join(page,room,'Lucien');await join(peer,room,'Aldric');
  }else await page.evaluate(()=>{delete g.roomAuthority3300});
  for(const client of [page,...(peer?[peer]:[])])await client.evaluate(()=>{Math.random=()=>0.01});
  const read=client=>client.evaluate(matronTempoView);
  const opening=await read(page);
  expect(opening).toMatchObject({location:entryKey,actions:3,root:1,receipt:null,tempo:null});
  await page.evaluate(key=>runtimeHeroMove(...key.split(',').map(Number)),denKey);
  await expect.poll(()=>read(page)).toMatchObject({location:denKey,actions:2,root:1,tempo:null});
  if(peer)await expect.poll(()=>read(peer)).toMatchObject({location:denKey,actions:2,root:1,tempo:null});
  const baseline=await page.evaluate(()=>{
   const hero='Lucien',W=ascEnemyWorld1074,S=ascStatusRules33627,trial=JSON.parse(JSON.stringify(g));
   trial.equipped[hero].Accessory=[];
   const {en,key}=W.find(trial,trial.campaign.c34Quest.flags.q039MatronUid);
   const frame={attackerId:hero,attackerKind:'hero',isAttack:true,weaponAttack:true,weaponId:'EQ010',melee:true,ranged:false,damageType:'Physical'};
   const value=ascEnemyHeroAttack1074.preview(trial,hero,{key}).attackValue;
   const armor=S.armorValue(en,Number(en.armor||0)+Number(S.has(en,'Guarded')))+W.enemyArmor(trial,en,frame);
   return Math.max(1,value-W.enemyAttackPenalty(trial,en,frame)-armor);
  });
  await page.locator('#questObjectivePanel').getByRole('button',{name:/^Damage Root Vein 3/}).click();
  const panel=multi?page.locator('#reactionOverlay'):page.getByRole('dialog',{name:'Riposte Master',exact:true});
  const riposte=panel.getByRole('button',{name:'Riposte Master (1 Action)',exact:true});
  const decline=page.locator('#reactionOverlay #declineReaction');
  await expect.poll(async()=>{
   if((await read(page)).receipt)return true;
   if(await riposte.isVisible()){
    if(!multi)prompts.push(await panel.innerText());
    await riposte.click();
    return true;
   }
   if(await decline.isVisible())await decline.click();
   return false;
  },{timeout:17000}).toBe(true);
  const expected={round:opening.round,phase:'Hero Phase',location:denKey,actions:0,root:0,matron:opening.matron-baseline-1,
   receipt:{hero:'Lucien',heroActionsBefore:1,heroActionsAfter:0,damage:baseline+1},
   tempo:{round:opening.round,eventId:expect.any(String)}};
  for(const client of [page,...(peer?[peer]:[])])await expect.poll(()=>read(client)).toMatchObject(expected);
  const resolved=await read(page);
  expect(resolved.tempo.eventId).toBe(resolved.receipt.hitId);
  expect(wire.filter(entry=>entry.direction==='framesent'&&entry.type==='COMBAT_COMMAND')).toHaveLength(0);
  if(peer){
   expect(wire.find(entry=>entry.type==='ENEMY_ACTIVATION_RESOLVE1074')?.data.effect.sourceUid).toBe('Q039:RootVein:3');
   expect(wire.find(entry=>entry.data?.duelistRapierRiposte1061)?.data.sourceUid).toBe(resolved.receipt.enemyId);
   expect(wire.filter(entry=>entry.direction==='framesent'&&entry.type==='HERO_COMMAND')).toHaveLength(1);
   const saved=JSON.parse(await fs.readFile(path.join(server.dir,room+'.json'),'utf8')).state.game;
   expect(saved.enemyRules1074.receipts.starterAttackBonuses1061.Lucien.EQ143).toEqual(resolved.tempo);
   await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready());
   await join(page,room,'Lucien');
  }else{
   expect(prompts).toHaveLength(1);
   await page.evaluate(()=>applyLoadedSave(JSON.parse(JSON.stringify(buildSaveFile('Q039 after Tempo Riposte')))));
  }
  await expect.poll(()=>read(page)).toMatchObject({tempo:resolved.tempo,receipt:resolved.receipt,matron:resolved.matron,root:0});
  await info.attach('matron-tempo-riposte',{body:JSON.stringify({opening,baseline,resolved,prompts,wire}),contentType:'application/json'});
 }catch(error){
  await info.attach('matron-tempo-diagnostics',{body:JSON.stringify({state:await page.evaluate(matronTempoView).catch(()=>null),wire,prompts}),contentType:'application/json'});
  throw error;
 }finally{await peerContext?.close()}
});
