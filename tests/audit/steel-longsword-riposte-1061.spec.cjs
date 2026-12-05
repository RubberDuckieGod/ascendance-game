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
async function seed(page,{room=false,etched=false,rangedOnly=false}={}){
 return page.evaluate(({room,etched,rangedOnly})=>{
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
  g.conditions=['Protected',{name:'Barrier',remaining:2}];
  const enemy=(id,label,hp)=>({...encounterEnemy320(id),enemyUid1074:label,name:label,hp,max:hp,attack:0});
  origin.enemies=rangedOnly?[enemy('E002','ranged-attacker',18)]:
   [enemy('E001','original-attacker',etched?18:1),enemy('E001','other-attacker',18)];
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
 },{room,etched,rangedOnly});
}
function view(){
 const enemies=Object.values(g.tiles).flatMap(tile=>tile.enemies||[]);
 return {round:g.round,phase:g.phase,heroHp:g.hp,receipt:g.steelLongswordRiposte1061??null,
  enemies:Object.fromEntries(enemies.map(enemy=>[enemy.enemyUid1074,enemy.hp])),
  equipped:g.equipped.Aldric.Weapon,instance:g.equippedInstances1061?.Aldric?.Weapon?.instanceId,
  kills:g.heroKills3259?.Aldric??0,logs:g.adventureLog,packet:window.riposteDiagnostics};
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

test('Steel Longsword automatically Ripostes against the first fully blocked melee attacker in solo and credits its defeat',async({page},info)=>{
 await open(page);await seed(page);
 await pass(page);
 try{
  await declineDefenses(page,2);
  await expect.poll(()=>page.evaluate(view),{timeout:12000}).toMatchObject({round:3,equipped:'EQ004',kills:1,
   receipt:{round:2,hero:'Aldric',enemyId:'original-attacker',hpBefore:1,hpAfter:0,etched:false},
   enemies:{'other-attacker':18}});
 }catch(error){
  await info.attach('solo melee', {contentType:'application/json',body:JSON.stringify(await page.evaluate(view))});
  throw error;
 }
 const state=await page.evaluate(view);
 expect(state.enemies).not.toHaveProperty('original-attacker');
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

test('Two owners share the exact etched Steel Longsword Riposte after the Enemy phase and reconnect',async({browser},info)=>{
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 try{
  await Promise.all([open(owner),open(peer)]);
  const state=await seed(owner,{room:true,etched:true}),room='STEELRIPOSTE'+Date.now();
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
  expect(resolved.enemies['original-attacker']).toBe(18-resolved.receipt.damage);
  expect(resolved.receipt.damage).toBeGreaterThan(1);
  expect(resolved.logs.filter(line=>line.includes('Steel Longsword — Riposte: Aldric makes a free melee Attack'))).toHaveLength(1);
  await owner.reload({waitUntil:'domcontentloaded'});
  await owner.waitForFunction(()=>window.ascEnemyRuntime1074?.ready());
  await join(owner,room,'Aldric');
  await expect.poll(async()=>(await owner.evaluate(view)).receipt).toEqual(resolved.receipt);
 }catch(error){
  for(const [label,page] of [['owner',owner],['peer',peer]]){
   const diagnostics=await page.evaluate(view).catch(()=>null);
   await info.attach(label+' Riposte diagnostics',{contentType:'application/json',body:JSON.stringify(diagnostics)});
  }
  throw error;
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});
