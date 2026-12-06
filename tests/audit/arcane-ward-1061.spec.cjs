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
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-arcane-ward-'));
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
  const ended=once(child,'exit');child.kill('SIGTERM');await ended;
 }
 await fs.rm(dir,{recursive:true,force:true});
});

async function open(page,wire,checkAccelerate=false){
 page.on('dialog',dialog=>{
  if(checkAccelerate&&dialog.type()==='prompt'&&/Arcane Bolt/i.test(dialog.message()))return dialog.accept('1');
  return dialog.dismiss();
 });
 page.on('websocket',socket=>{
  for(const event of ['framesent','framereceived'])socket.on(event,frame=>{
   let packet;try{packet=JSON.parse(frame.payload)}catch{return}
   if(packet.data?.arcaneWardEntry1061||packet.data?.wardEntry||packet.data?.divineResolve||packet.data?.op==='PLACE_ARCANE_WARD_1061'||
      checkAccelerate&&/^(?:MECHANICS_COMMAND|COMBAT_COMMAND|TURN_COMMAND|RESOURCE_COMMAND)/.test(packet.type)||
      ['ROUND_RESOLVE_REJECTED','ENEMY_CHOICE_REJECTED1074'].includes(packet.type))wire.push(packet);
  });
 });
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascPhaseSync33625?.ready()&&window.ascArcaneWard1061);
}
function seed({room,weapon,accelerate=false}){
 init('Q013',room?['Vaelis','Aldric']:['Vaelis']);lobbyClose();
 lobbySetMultiplayerControls('local','ARCANE-WARD-SOLO','Vaelis');
 g.campaign.instanceId32537='native-arcane-ward';
 Object.assign(g,{activeHero:'Vaelis',turnHero:'Vaelis',phase:'Hero Phase',round:1,actions:0,
  hero:{x:0,y:0},heroHand:[],heroDeck:[],heroDiscard:[],conditions:[],adventureLog:[]});
 const tiles=['L052','L053','L054'].map(id=>g.pool.find(tile=>tile.id===id));
 if(tiles.some(tile=>!tile))throw Error('Missing printed Valewatch Locations.');
 g.tiles=Object.fromEntries(tiles.map((tile,index)=>[`${index},0`,{...tile,
  edges:index===0?{E:true}:index===1?{W:true,E:true}:{W:true},enc:false,revealed:true,visited:true,revealResolved:true,enemies:[]}]));
 const stock=g.equipmentDecks[equipmentById(weapon).rarity],index=stock.indexOf(weapon);
 if(index>=0){
  stock.splice(index,1);addInventoryItem('Vaelis',weapon,'equipment',1);
 }else if(!heroInventory('Vaelis').some(row=>row.id===weapon)){
  if(!room||!removeInventoryEntry('Aldric','equipment:'+weapon))throw Error('Missing the one stocked or awarded '+weapon+'.');
  addInventoryItem('Vaelis',weapon,'equipment',1);
 }
 equipInventoryItem('Vaelis','equipment:'+weapon);
 if(g.equipped.Vaelis.Weapon!==weapon)throw Error('The physical '+weapon+' failed to equip.');
 const actor=ascStatusRules33627.body(g,'Vaelis');
 const cards=[...actor.hand,...actor.deck,...actor.discard],card=cards.find(row=>row.id==='H004-019');
 if(!card?.uid||card.cost!==2)throw Error('Missing the actual two-Action Arcane Ward.');
 const bolt=accelerate&&cards.find(row=>row.id==='H004-001');
 if(accelerate&&(!bolt?.uid||bolt.cost!==1))throw Error('Missing the actual one-Action Arcane Bolt.');
 const held=accelerate?[card,bolt]:[card];
 Object.assign(actor,{x:0,y:0,hp:4,actions:3,conditions:[],hand:held,
  deck:actor.deck.filter(row=>!held.some(heldCard=>heldCard.uid===row.uid)&&row.id!=='H004-019'),discard:[]});
 const token='native-arcane-ward-crypt';
 g.activeEncounter320={id:'EN039',name:'Gravebound Patrol',token,origin:{x:2,y:0}};
 g.tiles[accelerate?'1,0':'2,0'].enemies=[{...encounterEnemy320('E040'),enemyUid1074:'ward-crypt-enemy',
  hp:accelerate?20:weapon==='EQ015'?8:2,encounterToken:token}];
 if(room){
  g.adventureStarted32723=true;
  g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:'Vaelis',
   started:{Vaelis:true,Aldric:false},actions:{Vaelis:3,Aldric:0},startSeqByHero:{Vaelis:1,Aldric:0},
   passed:{Vaelis:false,Aldric:false},activationSeq:1,seq:4};
 }
 render();
 const state=serializableGameState();if(room)state.adventureStarted32723=true;
 return state;
}
function view(){
 const h=ascStatusRules33627.body(g,'Vaelis');
 return {round:g.round,phase:g.phase,hp:h.hp,actions:h.actions,weapon:g.equipped.Vaelis?.Weapon,ward:window.ascArcaneWard1061.active(g),arcane:!!g.tiles['1,0']?.arcaneWard32527,
  enemies:Object.values(g.tiles).flatMap(tile=>(tile.enemies||[]).map(enemy=>({uid:enemy.enemyUid1074,id:enemy.roomEnemyId3301,hp:enemy.hp}))),
  uses:g.divineResolve1061||[],discard:h.discard?.filter(card=>card.id==='H004-019').length||0,
  kills:g.heroKills3259?.Vaelis||0,drain:g.enemyRules1074?.receipts?.lifeDrain1061?.Vaelis??null,
  blood:(g.enemyRules1074?.effects||[]).filter(effect=>effect.sourceId==='EQ007'&&effect.targetId==='Vaelis'),
  log:g.adventureLog.slice(0,12)};
}
async function join(page,room,hero){
 await page.evaluate(({room,hero})=>{lobbySetMultiplayerControls('remote',room,hero);mpFreshNewGame32529=false;mpConnect()},{room,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}
async function selectWardTile(page,tileKey='1,0'){
 const name=await page.evaluate(tileKey=>g.tiles[tileKey].name,tileKey);
 await page.getByRole('dialog',{name:'Arcane Ward',exact:true}).getByRole('button',{name,exact:true}).click();
}
async function pass(page){
 const button=page.locator('#pass32521');await expect(button).toBeEnabled();await button.click();
}
function wardAccelerateView(game){
 const actor=game.heroRuntimeStates.Vaelis,ward=game.arcaneWard3259;
 return {actions:actor.actions,used:actor.wandTimeEncounter32612??null,held:actor.hand.map(row=>row.id),
  discard:actor.discard.map(row=>row.id),ward:ward?{key:ward.locationKey,triggers:ward.triggers}:null,
  enemy:game.tiles['1,0'].enemies[0]?.hp??0};
}
const wardAccelerate=page=>page.evaluate(source=>(0,eval)('('+source+')')(g),wardAccelerateView.toString());
for(const online of [false,true])test(`EQ074 Wand of Time Accelerate gives Arcane Ward zero Actions and the next Arcane Bolt costs one in ${online?'hosted play':'solo play'}`,async({browser},info)=>{
 const contexts=await Promise.all(Array.from({length:online?2:1},()=>browser.newContext()));
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage())),wire=[];
 try{
  await Promise.all([owner,peer].filter(Boolean).map(page=>open(page,wire,true)));
  const state=await owner.evaluate(seed,{room:online,weapon:'EQ074',accelerate:true}),room=`WANDWARD${Date.now()}`;
  const saveFile=path.join(server.dir,room+'.json');
  if(peer){await fs.writeFile(saveFile,JSON.stringify({room,state}));await join(owner,room,'Vaelis');await join(peer,room,'Aldric')}
  const hand=owner.locator('#runtimeHeroHand'),card=(name,cost)=>hand.getByRole('button',{name:`${name} · ${cost}`,exact:true}).first();
  const before=await wardAccelerate(owner);
  expect(before).toMatchObject({actions:3,used:null,discard:[],ward:null,enemy:20});
  expect(before.held.slice(0,2)).toEqual(['H004-019','H004-001']);
  await expect(card('Arcane Ward',0)).toBeEnabled();
  await expect(card('Arcane Bolt',0)).toBeEnabled();
  await card('Arcane Ward',0).click();
  await selectWardTile(owner);
  const armed={actions:3,used:'native-arcane-ward-crypt',held:before.held.slice(1),discard:['H004-019'],ward:{key:'1,0',triggers:0},enemy:20};
  await expect.poll(()=>wardAccelerate(owner)).toEqual(armed);
  if(peer)await expect.poll(()=>wardAccelerate(peer)).toEqual(armed);
  await expect(card('Arcane Bolt',1)).toBeEnabled();
  await card('Arcane Bolt',1).click();
  await expect.poll(async()=>(await wardAccelerate(owner)).enemy).toBeLessThan(20);
  const after=await wardAccelerate(owner);
  expect(after).toEqual({...armed,actions:2,held:before.held.slice(2),discard:['H004-019','H004-001'],enemy:after.enemy});
  if(peer){
   await expect.poll(()=>wardAccelerate(peer)).toEqual(after);
   await expect.poll(async()=>wardAccelerateView(JSON.parse(await fs.readFile(saveFile,'utf8')).state.game)).toEqual(after);
   const placement=wire.find(packet=>packet.data?.op==='PLACE_ARCANE_WARD_1061');
   expect(wire.find(packet=>packet.type==='MECHANICS_COMMAND_ACK'&&packet.data?.id===placement?.data.id)?.data.result.cost).toBe(0);
   expect(wire.some(packet=>packet.type==='COMBAT_COMMAND_ACK'&&packet.data?.applied?.some(row=>row.hpAfter===after.enemy))).toBe(true);
   await owner.reload({waitUntil:'domcontentloaded'});await join(owner,room,'Vaelis');
  }else await owner.evaluate(()=>{applySerializedGameState(serializableGameState());render()});
  await expect.poll(()=>wardAccelerate(owner)).toEqual(after);
  await info.attach('eq074-accelerate-ward-bolt',{contentType:'application/json',body:JSON.stringify({armed,after,wire})});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

for(const online of [false,true])for(const vampiric of [false,true])test(`Arcane Ward credits a moving Undead defeat with ${vampiric?'Vampiric Longsword':'Morningstar'} in ${online?'two-client play':'solo play'}`,async({browser},info)=>{
 const contexts=await Promise.all(Array.from({length:online?2:1},()=>browser.newContext()));
 const [vaelis,peer]=await Promise.all(contexts.map(context=>context.newPage())),wire=[];
 try{
  await Promise.all([vaelis,peer].filter(Boolean).map(page=>open(page,wire)));
  const weapon=vampiric?'EQ007':'EQ024',finalHp=vampiric?4:6;
  const state=await vaelis.evaluate(seed,{room:online,weapon}),room=`ARCANEWARD${Date.now()}`;
  if(peer){
   await fs.writeFile(path.join(server.dir,room+'.json'),JSON.stringify({room,state}));
   await join(vaelis,room,'Vaelis');await join(peer,room,'Aldric');
  }
  const before=await vaelis.evaluate(view);
  expect(before).toMatchObject({round:1,hp:4,actions:3,weapon,ward:null,arcane:false,uses:[],kills:0,drain:null,blood:[]});
  expect(before.enemies).toHaveLength(1);
  await vaelis.locator('#runtimeHeroHand').getByRole('button',{name:/Arcane Ward/}).click();
  await selectWardTile(vaelis);
  const observer=peer||vaelis;
  await expect.poll(()=>observer.evaluate(view)).toMatchObject({hp:4,actions:1,ward:{owner:'Vaelis',triggers:0,locationKey:'1,0'},arcane:true,discard:1,uses:[]});
  const armed=await observer.evaluate(view);
  await pass(vaelis);
  if(peer){
   await peer.evaluate(()=>ascRoomTurn33618.claim());
   await peer.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
   await pass(peer);
  }
  await expect.poll(()=>observer.evaluate(view),{timeout:20000}).toMatchObject({round:2,hp:finalHp,ward:{triggers:1,roundTriggered:1},arcane:true,discard:1,enemies:[],kills:1,drain:null});
  const complete=await observer.evaluate(view);
  expect(complete.uses).toHaveLength(vampiric?0:1);
  expect(complete.blood).toHaveLength(vampiric?1:0);
  if(vampiric)expect(complete.blood[0]).toMatchObject({targetId:'Vaelis',amount:1,duration:'endNextHeroActivation'});
  expect(complete.log.some(line=>line.includes('suffers 2 damage (1/3)'))).toBe(true);
  if(peer){
   const entry=wire.find(packet=>packet.data?.arcaneWardEntry1061)?.data.arcaneWardEntry1061;
   expect(entry).toEqual({wardId:armed.ward.id,enemyId:before.enemies[0].id,beforeHp:2,tileKey:'1,0',route:['2,0','1,0']});
   const reply=wire.find(packet=>packet.type==='ENEMY_CHOICE_RESULT1074'&&packet.data?.wardEntry)?.data;
   if(vampiric)expect(reply?.wardEntry.vampiricDefeat1061).toEqual({wardId:armed.ward.id,enemyId:before.enemies[0].id,hero:'Vaelis',weapon,blood:complete.blood[0]});
   else expect(reply?.divineResolve).toEqual({hero:'Vaelis',enemyId:before.enemies[0].id,used:true,heal:2,encounter:complete.uses[0]});
   await vaelis.reload({waitUntil:'domcontentloaded'});await join(vaelis,room,'Vaelis');
   await expect.poll(()=>vaelis.evaluate(view)).toMatchObject({round:2,hp:finalHp,ward:{triggers:1,roundTriggered:1},arcane:true,enemies:[],uses:complete.uses,blood:complete.blood,kills:1,drain:null});
  }
 }catch(error){
  const views=await Promise.all([vaelis,peer].filter(Boolean).map(page=>page.evaluate(view).catch(()=>null)));
  await info.attach('Arcane Ward and Divine Resolve',{body:JSON.stringify({wire,views}),contentType:'application/json'});
  throw error;
 }finally{await Promise.all(contexts.map(context=>context.close()))}
});

test('EQ015 native room Arcane Ward sunders the surviving Enemy that enters the paid Ward',async({browser},info)=>{
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [vaelis,peer]=await Promise.all(contexts.map(context=>context.newPage())),wire=[];
 const read=page=>page.evaluate(()=>{
  const W=ascEnemyWorld1074,h=W.S.body(g,'Vaelis'),target=W.all(g).find(row=>row.en.enemyUid1074==='ward-crypt-enemy');
  const enemy=target?.en;
  return {round:g.round,actions:h.actions,weapon:g.equipped.Vaelis.Weapon,ward:ascArcaneWard1061.active(g),
   discard:h.discard.filter(card=>card.id==='H004-019').map(card=>card.uid),stock:g.equipmentDecks.Uncommon.includes('EQ015'),
   enemy:{id:enemy?.roomEnemyId3301,key:target?.key,hp:enemy?.hp,armor:enemy?.armor,effectiveArmor:enemy&&enemy.armor+W.enemyArmor(g,enemy)},
   uses:Object.values(g[W.steelBattleAxeField]?.uses||{})};
 });
 try{
  await Promise.all([open(vaelis,wire),open(peer,wire)]);
  const state=await vaelis.evaluate(seed,{room:true,weapon:'EQ015'}),room='AXE-ARCANE-WARD-'+Date.now();
  await fs.writeFile(path.join(server.dir,room+'.json'),JSON.stringify({room,state}));
  await join(vaelis,room,'Vaelis');await join(peer,room,'Aldric');
  const opening=await read(vaelis),original=opening.enemy.id;
  expect(opening).toMatchObject({round:1,actions:3,weapon:'EQ015',stock:false,uses:[],
   enemy:{key:'2,0',hp:8,armor:2,effectiveArmor:2}});
  await vaelis.locator('#runtimeHeroHand').getByRole('button',{name:/Arcane Ward/}).click();
  await selectWardTile(vaelis);
  await expect.poll(()=>read(peer)).toMatchObject({actions:1,ward:{owner:'Vaelis',triggers:0,locationKey:'1,0'}});
  const armed=await read(peer);
  expect(armed.discard).toHaveLength(1);
  await pass(vaelis);
  await peer.evaluate(()=>ascRoomTurn33618.claim());
  await peer.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  await pass(peer);
  const expected={round:2,stock:false,ward:{id:armed.ward.id,triggers:1,roundTriggered:1},
   enemy:{id:original,key:'1,0',hp:6,armor:2,effectiveArmor:1},uses:[{hero:'Vaelis',enemyId:original,applied:true}]};
  for(const page of [vaelis,peer])await expect.poll(()=>read(page),{timeout:18000}).toMatchObject(expected);
  const entry=wire.find(packet=>packet.data?.arcaneWardEntry1061)?.data.arcaneWardEntry1061;
  expect(entry).toEqual({wardId:armed.ward.id,enemyId:original,beforeHp:8,tileKey:'1,0',route:['2,0','1,0']});
  const result=wire.find(packet=>packet.type==='ENEMY_CHOICE_RESULT1074'&&packet.data?.wardEntry)?.data.wardEntry;
  expect(result).toMatchObject({damage:2,afterHp:6,sunderingBlow:{hero:'Vaelis',enemyId:original,applied:true,
   eventId:`arcane-ward:${armed.ward.id}:1:${original}`}});
  await vaelis.reload({waitUntil:'domcontentloaded'});await join(vaelis,room,'Vaelis');
  await expect.poll(()=>read(vaelis)).toMatchObject(expected);
  await info.attach('steel-arcane-ward-native',{contentType:'application/json',body:JSON.stringify({opening,armed,entry,result,after:await read(vaelis)})});
 }catch(error){
  const views=await Promise.all([vaelis,peer].map(page=>read(page).catch(()=>null)));
  await info.attach('steel-arcane-ward-debug',{contentType:'application/json',body:JSON.stringify({wire,views})});
  throw error;
 }finally{await Promise.all(contexts.map(context=>context.close()))}
});

function seedCrisis({room,axe}){
 init('Q058',room?['Vaelis','Aldric']:['Vaelis']);lobbyClose();
 lobbySetMultiplayerControls('local','CRISIS-WARD-SOLO','Vaelis');
 const campaign=g.campaign,quest=campaign.c56Quest;
 campaign.instanceId32537='native-q058-crisis-ward';
 campaign.activeEvent='WE020';campaign.currentQuest='Q058';campaign.downtime=false;
 campaign.questStatus.Q058='Available';
 quest.flags.q058ChosenSites=room?['L163','L164','L165','L166']:['L163','L164','L165'];
 quest.counters={crisis:1,savedSites:0};
 const site=g.pool.find(tile=>tile.id==='L163');
 if(!site)throw Error('Missing printed L163 Admiralty Hall.');
 const origin=g.tiles['0,0'];
 g.pool=g.pool.filter(tile=>tile.id!=='L163');
 g.tiles={'0,0':{...origin,edges:{E:true},enemies:[],enc:false},'1,0':{...site,edges:{W:true},enemies:[],enc:false,
  revealed:true,visited:true,revealResolved:true}};
 (quest.flags.revealed??={}).L163=true;
 Object.assign(g,{activeHero:'Vaelis',turnHero:'Vaelis',phase:'Hero Phase',round:2,actions:0});
 if(axe){
  const stock=g.equipmentDecks.Uncommon,index=stock.indexOf('EQ015');
  if(index>=0)stock.splice(index,1);
  else if(!room||!removeInventoryEntry('Aldric','equipment:EQ015'))throw Error('Missing the stocked Steel Battle Axe.');
  addInventoryItem('Vaelis','EQ015','equipment',1);
  equipInventoryItem('Vaelis','equipment:EQ015');
  if(g.equipped.Vaelis.Weapon!=='EQ015')throw Error('The physical Steel Battle Axe failed to equip.');
 }
 const actor=ascStatusRules33627.body(g,'Vaelis'),card=HERO_RUNTIME_CARDS.Vaelis.find(card=>card.id==='H004-019');
 Object.assign(actor,{x:0,y:0,hp:4,actions:3,conditions:[],hand:[{...card,uid:'native-ward-card'}],
  deck:actor.deck.filter(held=>held.id!==card.id),discard:[]});
 if(room){
  g.adventureStarted32723=true;
  g.roomAuthority3300={version:'3.36.21',round:2,phase:'Hero Phase',turnHero:'Vaelis',
   started:{Vaelis:true,Aldric:false},actions:{Vaelis:3,Aldric:0},startSeqByHero:{Vaelis:1,Aldric:0},
   passed:{Vaelis:false,Aldric:false},activationSeq:1,seq:4};
 }
 render();
 const state=serializableGameState();if(room)state.adventureStarted32723=true;
 return state;
}
function crisisView(){
 const W=ascEnemyWorld1074,ward=ascArcaneWard1061.active(g),arrivals=ascArcaneWard1061.q058CrisisArrivals(g),actor=ascStatusRules33627.body(g,'Vaelis');
 const target=arrivals?.enemies[0];
 return {round:g.round,quest:g.campaign.currentQuest,phase:g.phase,crisis:g.campaign.c56Quest.counters.crisis,hp:actor.hp,actions:actor.actions,
  weapon:g.equipped.Vaelis?.Weapon,stock:g.equipmentDecks.Uncommon.includes('EQ015'),wardId:ward?.id,
  ward:ward&&{locationKey:ward.locationKey,triggers:ward.triggers,roundTriggered:ward.roundTriggered},
  enemies:arrivals?.enemies.map(enemy=>[W.enemyId(enemy),enemy.hp])||[],
  target:target&&{id:target.roomEnemyId3301||target.enemyUid1074,armor:target.armor,effectiveArmor:W.effectiveEnemyArmor(g,target)},
  sundering:Object.values(g[W.steelBattleAxeField]?.uses||{}),uses:g.divineResolve1061||[],lastLog:g.adventureLog.slice(0,12)};
}
for(const [online,axe] of [[false,false],[true,false],[false,true],[true,true]])test(axe?
 `EQ015 native Q058 Crisis Ward sunders the spawned Enemy in ${online?'two-client play':'solo play'}`:
 `Q058 Crisis placement triggers Arcane Ward on the actual authored arrival in ${online?'two-client play':'solo play'}`,async({browser},info)=>{
 const contexts=await Promise.all(Array.from({length:online?2:1},()=>browser.newContext()));
 const [vaelis,peer]=await Promise.all(contexts.map(context=>context.newPage())),wire=[];
 try{
  await Promise.all([vaelis,peer].filter(Boolean).map(page=>open(page,wire)));
  const state=await vaelis.evaluate(seedCrisis,{room:online,axe}),room=`CRISISWARD${Date.now()}`;
  if(peer){
   await fs.writeFile(path.join(server.dir,room+'.json'),JSON.stringify({room,state}));
   await join(vaelis,room,'Vaelis');await join(peer,room,'Aldric');
  }
  const observer=peer||vaelis;
  const fresh={quest:'Q058',round:2,crisis:1,hp:4,actions:3,ward:null,enemies:[],sundering:[]};
  if(axe)Object.assign(fresh,{weapon:'EQ015',stock:false});
  await expect.poll(()=>observer.evaluate(crisisView)).toMatchObject(fresh);
  await vaelis.locator('#runtimeHeroHand').getByRole('button',{name:/Arcane Ward/}).click();
  await selectWardTile(vaelis);
  await expect.poll(()=>observer.evaluate(crisisView)).toMatchObject({crisis:1,actions:1,ward:{locationKey:'1,0',triggers:0},enemies:[]});
  await pass(vaelis);
  if(peer){
   await peer.evaluate(()=>ascRoomTurn33618.claim());
   await peer.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
   await pass(peer);
  }
  const expected={quest:'Q058',round:3,crisis:2,hp:4,ward:{locationKey:'1,0',triggers:1,roundTriggered:2},enemies:[['E090',12]],uses:[]};
  await expect.poll(()=>observer.evaluate(crisisView),{timeout:20000}).toMatchObject(expected);
  const arrived=await observer.evaluate(crisisView);
  if(axe){
   const enemyId=arrived.target.id;
   if(online)expect(enemyId).toMatch(/^room-enemy-/);
   Object.assign(expected,{target:{id:enemyId,armor:2,effectiveArmor:1},sundering:[{hero:'Vaelis',enemyId,applied:true,
    eventId:online?`arcane-ward:${arrived.wardId}:2:${enemyId}`:null}]});
  }else Object.assign(expected,{sundering:[]});
  expect(arrived).toMatchObject(expected);
  if(peer){
   await vaelis.reload({waitUntil:'domcontentloaded'});await join(vaelis,room,'Vaelis');
   await expect.poll(()=>vaelis.evaluate(crisisView)).toMatchObject(expected);
  }
  await info.attach('Q058 Ward, Crisis arrival and saved armor',{body:JSON.stringify({wire,after:await observer.evaluate(crisisView)}),contentType:'application/json'});
 }catch(error){
  const views=await Promise.all([vaelis,peer].filter(Boolean).map(page=>page.evaluate(crisisView).catch(()=>null)));
  await info.attach('Q058 Ward and Crisis wave',{body:JSON.stringify({wire,views}),contentType:'application/json'});
  throw error;
 }finally{await Promise.all(contexts.map(context=>context.close()))}
});

function seedArrows(room){
 init('Q019',room?['Vaelis','Aldric']:['Vaelis']);lobbyClose();
 lobbySetMultiplayerControls('local','ARROWS-WARD-SOLO','Vaelis');
 g.campaign.instanceId32537='native-arrows-ward';
 Object.assign(g,{activeHero:'Vaelis',turnHero:'Vaelis',phase:'Hero Phase',round:1,actions:0,adventureLog:[]});
 const origin=g.pool.find(tile=>tile.id==='L082'),destination=g.pool.find(tile=>tile.id==='L080');
 if(!origin?.edges?.E||!destination?.edges?.W)throw Error('Expected the actual Buried Plaza–Ossuary connection.');
 g.pool=g.pool.filter(tile=>tile.id!==origin.id&&tile.id!==destination.id);
 g.tiles={'0,0':{...origin,revealed:true,visited:true,revealResolved:true,enemies:[]},
  '1,0':{...destination,revealed:true,visited:false,revealResolved:true,enemies:[]}};
 const card=HERO_RUNTIME_CARDS.Vaelis.find(card=>card.id==='H004-019'),actor=ascStatusRules33627.body(g,'Vaelis');
 g.hero={x:0,y:0};
 Object.assign(actor,{x:0,y:0,hp:4,actions:4,conditions:[],hand:[{...card,uid:'native-arrows-ward-card'}],
  deck:actor.deck.filter(held=>held.id!==card.id),discard:[]});
 const encounter=g.encDeck.find(card=>card.id==='EN040');
 if(!encounter)throw Error('Expected the printed Campaign II Travel Encounter.');
 // A prepared draw keeps the live Travel path in a known Severity band.
 g.encDeck=[{...encounter,fixedSeverity:5}];g.encDiscard=[];g.lootDeck=['LT002'];
 if(room){
  g.adventureStarted32723=true;
  g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:'Vaelis',
   started:{Vaelis:true,Aldric:false},actions:{Vaelis:4,Aldric:0},startSeqByHero:{Vaelis:1,Aldric:0},
   passed:{Vaelis:false,Aldric:false},activationSeq:1,seq:4};
 }
 render();
 const state=serializableGameState();if(room)state.adventureStarted32723=true;
 return state;
}
function arrowsView(){
 const ward=ascArcaneWard1061.active(g),actor=ascStatusRules33627.body(g,'Vaelis'),destination=g.tiles['1,0'];
 return {hp:actor.hp,actions:actor.actions,x:actor.x,visited:destination.visited,ward,
  active:g.activeEncounter320?.id,enemies:destination.enemies.map(enemy=>[ascEnemyWorld1074.enemyId(enemy),enemy.hp]),
  archerIds:destination.enemies.map(enemy=>enemy.roomEnemyId3301),uses:g.divineResolve1061||[],deck:g.lootDeck,
  pending:pEnc?.card?.id,discard:g.encDiscard.map(card=>card.id),lastLog:g.adventureLog.slice(0,14)};
}
test('EN040 applies WE007 to an actual solo Travel roll when entering Ossuary',async({page},info)=>{
 const wire=[];
 await open(page,wire);
 await page.evaluate(seedArrows,false);
 await page.evaluate(()=>{delete g.encDeck[0].fixedSeverity});
 await page.locator('.tile[data-key="1,0"] .tname').click();
 await expect(page.locator('#encName')).toHaveText('Arrows of the Dead');
 const roll=await page.evaluate(()=>({
  event:g.campaign.activeEvent,card:pEnc.card.id,base:pEnc.baseRoll,modifier:pEnc.worldModifier,
  severity:pEnc.severity,mode:pEnc.severityMode,origin:pEnc.origin,site:g.tiles['1,0'].id,
 }));
 expect(roll).toMatchObject({event:'WE007',card:'EN040',modifier:1,mode:'rolled',origin:{x:1,y:0},site:'L080'});
 expect(Number.isInteger(roll.base)&&roll.base>=1&&roll.base<=6).toBe(true);
 expect(roll.severity).toBe(roll.base+1);
 await expect(page.locator('#severity')).toContainText(`d6 ${roll.base} +1 World Event`);
 await page.locator('#resolveEnc').click();
 const roster=roll.severity<=2?['E041']:roll.severity<=4?['E041','E041']:
  ['E041','E041',roll.severity<=6?'E040':'E044'];
 const settled=await page.evaluate(arrowsView);
 expect(settled.enemies.map(([id])=>id)).toEqual(roster);
 expect(settled.deck).toEqual(['LT002']);
 await info.attach('Actual solo EN040 roll and roster',{body:JSON.stringify({roll,settled,wire}),contentType:'application/json'});
});
for(const online of [false,true])test(`Arrows of the Dead arrivals trigger Arcane Ward through authentic Travel in ${online?'two-client play':'solo play'}`,async({browser},info)=>{
 const contexts=await Promise.all(Array.from({length:online?2:1},()=>browser.newContext()));
 const [vaelis,peer]=await Promise.all(contexts.map(context=>context.newPage())),wire=[];
 try{
  if(peer)vaelis.on('websocket',socket=>socket.on('framesent',frame=>{
   let packet;try{packet=JSON.parse(frame.payload)}catch{return}
   if(packet.type==='HERO_COMMAND'&&packet.data.changes?.some(change=>change.hero==='Vaelis'&&change.to?.x===1&&change.to.y===0))
    wire.push({route:'entry'});
   if(packet.type==='EXPLORATION_COMMAND'&&packet.data.op==='ENCOUNTER_DRAW'&&packet.data.source==='First Visit')
    wire.push({route:'draw'});
  }));
  await Promise.all([vaelis,peer].filter(Boolean).map(page=>open(page,wire)));
  const state=await vaelis.evaluate(seedArrows,online),room=`ARROWSWARD${Date.now()}`;
  if(peer){
   await fs.writeFile(path.join(server.dir,room+'.json'),JSON.stringify({room,state}));
   await join(vaelis,room,'Vaelis');await join(peer,room,'Aldric');
  }
  const observer=peer||vaelis;
  await vaelis.locator('#runtimeHeroHand').getByRole('button',{name:/Arcane Ward/}).click();
  await selectWardTile(vaelis);
  await expect.poll(()=>observer.evaluate(arrowsView)).toMatchObject({ward:{locationKey:'1,0',triggers:0},enemies:[]});
  await vaelis.locator('.tile[data-key="1,0"] .tname').click();
  await expect(vaelis.locator('#encName')).toHaveText('Arrows of the Dead');
  await expect.poll(()=>vaelis.evaluate(()=>pEnc?.severity)).toBe(5);
  await vaelis.locator('#resolveEnc').click();
  await expect.poll(()=>observer.evaluate(arrowsView)).toMatchObject({x:1,hp:4,visited:true,ward:{triggers:1,roundTriggered:1},
   active:'EN040',enemies:[['E041',7],['E041',9],['E040',12]],uses:[],deck:['LT002'],discard:['EN040']});
  const settled=await observer.evaluate(arrowsView);
  expect(new Set(settled.archerIds).size).toBe(3);
  expect(settled.lastLog.some(line=>line.includes('suffers 2 damage (1/3)'))).toBe(true);
  if(peer){
   expect(wire.filter(packet=>packet.route).map(packet=>packet.route)).toEqual(['entry','draw']);
   await vaelis.reload({waitUntil:'domcontentloaded'});await join(vaelis,room,'Vaelis');
   await expect.poll(()=>vaelis.evaluate(arrowsView)).toMatchObject({x:1,visited:true,ward:settled.ward,
    enemies:settled.enemies,archerIds:settled.archerIds,discard:['EN040']});
  }
 }catch(error){
  const views=await Promise.all([vaelis,peer].filter(Boolean).map(page=>page.evaluate(arrowsView).catch(()=>null)));
  await info.attach('Arrows of the Dead and Arcane Ward',{body:JSON.stringify({wire,views}),contentType:'application/json'});
  throw error;
 }finally{await Promise.all(contexts.map(context=>context.close()))}
});

function stageArrowsMove(online){
 const plaza=g.tiles['0,0'],ossuary=g.tiles['1,0'],card=g.encDeck[0];
 if(online){
  const archive=g.pool.find(tile=>tile.id==='L084');
  if(!archive?.edges?.S||!plaza.edges.N)throw Error('Expected Buried Plaza–Sealed Archive connection.');
  g.tiles['0,-1']={...archive,revealed:true,visited:true,revealResolved:true,enemies:[]};
  g.pool=g.pool.filter(tile=>tile.id!==archive.id);
  g.hero={x:0,y:0};g.conditions=['Hasted'];
 }else{
  const crypt=g.pool.find(tile=>tile.id==='L079');
  if(!crypt?.edges?.E||!plaza.edges?.W)throw Error('Expected Forgotten Crypt–Buried Plaza connection.');
  g.pool=g.pool.filter(tile=>tile.id!==crypt.id);
  g.tiles={'0,0':{...crypt,revealed:true,visited:true,revealResolved:true,enemies:[]},
   '1,0':{...plaza,revealed:true,visited:false,revealResolved:true,enemies:[]}};
  g.pool.push(ossuary);
  const actor=ascStatusRules33627.body(g,'Vaelis');actor.conditions=['Hidden'];actor.actions=6;
 }
 g.encDeck=[card];render();
 const state=serializableGameState();if(online)state.adventureStarted32723=true;
 return state;
}
function moveArrowsView(hero){
 const actor=ascStatusRules33627.body(g,hero),position=ascStatusRules33627.position(g,hero);
 const receipt=Object.values(g.printedHazardCombat1070||{}).find(row=>row.cardId==='EN040');
 return {position:[position.x,position.y],actions:actor.actions,firstMove:receipt?.firstMove||null,stage:receipt?.stage||null,
  foes:Object.values(g.tiles).flatMap(tile=>tile.enemies||[]).filter(enemy=>enemy.hp>0&&enemy.encounterToken===receipt?.token).length,
  lastLog:g.adventureLog.slice(0,14)};
}
for(const online of [false,true])test(`Arrows of the Dead charges the first native voluntary Move once in ${online?'two-client play':'solo play'}`,async({browser},info)=>{
 test.setTimeout(38000);
 const contexts=await Promise.all(Array.from({length:online?2:1},()=>browser.newContext()));
 const [vaelis,peer]=await Promise.all(contexts.map(context=>context.newPage())),wire=[];
 try{
  await Promise.all([vaelis,peer].filter(Boolean).map(page=>open(page,wire)));
  for(const page of [vaelis,peer].filter(Boolean))page.on('websocket',socket=>{
   for(const event of ['framesent','framereceived'])socket.on(event,frame=>{
    let message;try{message=JSON.parse(frame.payload)}catch{return}
    if(message.data?.arrowsMovePayment1061||message.data?.enemyMoves1074?.length||/^(?:TURN|HERO)_COMMAND_(?:REJECTED|ACK)$/.test(message.type))wire.push(message);
   });
  });
  await vaelis.evaluate(seedArrows,online);
  const saved=await vaelis.evaluate(stageArrowsMove,online),room=`ARROWSMOVE${Date.now()}`;
  if(peer){
   await fs.writeFile(path.join(server.dir,room+'.json'),JSON.stringify({room,state:saved}));
   await join(vaelis,room,'Vaelis');await join(peer,room,'Aldric');
  }
  const mover=peer||vaelis,hero=online?'Aldric':'Vaelis';
  const click=(page,key)=>page.locator(`.tile[data-key="${key}"] .tname`).click({timeout:6500});
  await click(vaelis,'1,0');
  await expect(vaelis.locator('#encName')).toHaveText('Arrows of the Dead');
  await vaelis.locator('#resolveEnc').click();
  await expect.poll(()=>mover.evaluate(moveArrowsView,hero)).toMatchObject({stage:'combat',foes:3,firstMove:null});
  const firstVisit=vaelis.locator('#firstVisitDialog1061[open]');
  if(peer||await firstVisit.isVisible()){
   await firstVisit.getByRole('button',{name:/Vaelis.*(?:True Sight|gain|recover)|Decline|Continue/i}).first().click({timeout:8000});
   await expect(firstVisit).toBeHidden();
  }
  if(peer){
   await pass(vaelis);await peer.evaluate(()=>ascRoomTurn33618.claim());
   await peer.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  }
  const actionBefore=(await mover.evaluate(moveArrowsView,hero)).actions;
  const observer=peer?vaelis:mover;
  const destination=peer?'0,-1':'0,0',second=peer?'0,0':'1,0';
  await click(mover,destination);
  await expect.poll(()=>observer.evaluate(moveArrowsView,hero)).toMatchObject({actions:actionBefore-2,
   position:destination.split(',').map(Number),firstMove:{hero,round:1},foes:3});
  await click(mover,second);
  await expect.poll(()=>observer.evaluate(moveArrowsView,hero)).toMatchObject({actions:actionBefore-3,
   position:second.split(',').map(Number),firstMove:{hero,round:1}});
  if(peer){
   const spend=wire.find(message=>message.type==='TURN_COMMAND'&&message.data.arrowsMovePayment1061)?.data;
   expect(spend).toMatchObject({delta:-2,arrowsMovePayment1061:{fromKey:'0,0',toKey:'0,-1',ordinary:true,quote:{cost:1}}});
   await mover.reload({waitUntil:'domcontentloaded'});await join(mover,room,'Aldric');
   await expect.poll(()=>mover.evaluate(moveArrowsView,hero)).toMatchObject({actions:actionBefore-3,firstMove:{hero,round:1}});
  }
 }catch(error){
  const views=await Promise.all([vaelis,peer].filter(Boolean).map(page=>page.evaluate(moveArrowsView,online?'Aldric':'Vaelis').catch(()=>null)));
  await info.attach('Arrows of the Dead voluntary Move costs',{body:JSON.stringify({wire,views}),contentType:'application/json'});
  throw error;
 }finally{await Promise.all(contexts.map(context=>context.close()))}
});

function seedArrowsReactionAmbush({reactor='Lyra',cardId=reactor==='Lyra'?'H002-007':'H015-014',withEvasive=false,ordinary=false,solo=false,prevent=false,twoEvasive=false}={}){
 init('Q019',solo?[reactor]:['Aldric',reactor]);lobbyClose();
 const actor=solo?reactor:'Aldric';
 lobbySetMultiplayerControls('local','EVASIVE-AMBUSH-SETUP',actor);
 g.campaign.instanceId32537='native-evasive-ambush';
 Object.assign(g,{round:1,phase:'Hero Phase',activeHero:actor,turnHero:actor,actions:3,hero:{x:0,y:0},adventureLog:[]});
 const locations={'0,0':'L079','1,0':'L080','2,0':'L082','3,0':'L084','3,-1':'L083'};
 g.tiles=Object.fromEntries(Object.entries(locations).map(([key,id])=>{
  const tile=g.pool.find(row=>row.id===id);
  if(!tile)throw Error(`Missing ${id} from the printed Q019 pool.`);
  // Rotate the Ossuary clockwise so the two crypts and the Plaza connect.
  const edges=id==='L080'?{N:tile.edges.W,E:tile.edges.N,S:tile.edges.E,W:tile.edges.S}:tile.edges;
  return [key,{...tile,edges,revealed:true,visited:true,revealResolved:true,enemies:[]}];
 }));
 g.pool=g.pool.filter(tile=>!Object.values(locations).includes(tile.id));
 if(ordinary)g.tiles['0,0'].enemies=[encounterEnemy320('E041')];
 else{
  const cardIndex=g.encDeck.findIndex(card=>card.id==='EN040');
  if(cardIndex===-1)throw Error('Missing the printed Arrows of the Dead Encounter.');
  const [card]=g.encDeck.splice(cardIndex,1);
  const prepared=ascEncounterEffects1070.resolve(g,{card,hero:'Aldric',origin:{x:0,y:0},severity:5,source:'First Visit'},
   {},{room:true,makeEnemy:encounterEnemy320});
  if(prepared.error||prepared.result?.spawned.length!==3)throw Error(prepared.error||'Expected the printed Severity 5 roster.');
  Object.assign(g,prepared.game);
 }
 const [archer,...otherFoes]=g.tiles['0,0'].enemies;
 if(ascEnemyWorld1074.enemyId(archer)!=='E041'||archer.range!==2)throw Error('Expected the original Crypt Archer at its printed range.');
 // The first E041 is out of range after Lyra's first Move. Leave the second one in range from the Ossuary.
 if(twoEvasive)g.tiles['1,0'].enemies.push(g.tiles['0,0'].enemies.splice(1,1)[0]);
 for(const enemy of otherFoes.slice(twoEvasive?1:0))enemy.conditions=['Stunned'];
 const isLyra=reactor==='Lyra',unit=isLyra?g.lyra:g.heroRuntimeStates[reactor];
 const cards=isLyra?[...g.lyraHand,...g.lyraDeck,...g.lyraDiscard]:[...unit.hand,...unit.deck,...unit.discard];
 const action=cards.find(card=>card.id===cardId);
 if(!action?.uid||action.cost!==1||action.speed!=='Reaction')throw Error(`Missing ${reactor}’s printed Reaction and its physical UID.`);
 const hand=twoEvasive?cards.filter(card=>card.id==='H002-007'):withEvasive?[action,cards.find(card=>card.id==='H002-007')]:[action];
 if(hand.some(card=>!card?.uid)||twoEvasive&&hand.length!==2)throw Error('Missing the required physical Evasive Maneuver.');
 const cardUids=hand.map(card=>card.uid);
 const deck=cards.filter(card=>!cardUids.includes(card.uid));
 deck.sort((a,b)=>Number(a.speed==='Reaction')-Number(b.speed==='Reaction'));
 Object.assign(unit,{x:2,y:0,actions:3,stealth:false,conditions:[]});
 if(ordinary||twoEvasive)Object.assign(unit,{hp:20,maxHp:20});
 if(prevent){
  archer.attack=0;
  g.equipmentDecks.Epic=g.equipmentDecks.Epic.filter(id=>id!=='EQ094');
  g.equipped.Lyra.Armor='EQ094';
  unit.conditions=['Protected'];
 }
 if(isLyra){g.lyraHand=hand;g.lyraDeck=deck;g.lyraDiscard=[]}
 else Object.assign(unit,{hand:[action],deck,discard:[]});
 g.hero={x:3,y:-1};g.heroDeck.unshift(...g.heroHand);g.heroHand=[];
 g.adventureStarted32723=true;
 if(!solo)g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:'Aldric',started:{Aldric:true,[reactor]:true},
  actions:{Aldric:3,[reactor]:3},startSeqByHero:{Aldric:1,[reactor]:1},passed:{Aldric:false,[reactor]:false},activationSeq:2,seq:4};
 render();
 const state=serializableGameState();state.adventureStarted32723=true;
 return {state,cardUid:action.uid,cardUids,archerId:archer.roomEnemyId3301};
}

function evasiveProofView(cardUids){
 const receipt=Object.values(g.printedHazardCombat1070||{}).find(row=>row.cardId==='EN040');
 const position=ascStatusRules33627.position(g,'Lyra');
 return {round:g.round,phase:g.phase,position:[position.x,position.y],health:g.lyra.hp,partyMove:receipt?.firstMove||null,
  held:cardUids.filter(uid=>g.lyraHand.some(card=>card.uid===uid)),discarded:g.lyraDiscard.filter(card=>cardUids.includes(card.uid)).map(card=>card.uid),
  logs:g.adventureLog.slice(0,45).reverse()};
}

const evasiveNativeCases=[
 [true,'armor'],[false,'armor'],[true,'out of range'],[false,'in range'],[false,'out of range'],[false,'two EN040 Moves'],
];
for(const [solo,branch] of evasiveNativeCases)test(`Native Evasive Maneuver ${solo?'solo':'room'} ${branch} settles the triggering Attack`,async({browser},info)=>{
 test.setTimeout(55000);
 const contexts=await Promise.all(Array.from({length:solo?1:2},()=>browser.newContext()));
 const [owner,actor=owner]=await Promise.all(contexts.map(context=>context.newPage()));
 const wire=[],decisions=[],browserPrompts=[],room='NATIVE-EVASIVE-'+Date.now()+Math.floor(Math.random()*100000),file=path.join(server.dir,room+'.json');
 const twoEvasive=branch==='two EN040 Moves',armor=branch==='armor',ended=branch==='out of range';
 const destinations=armor?[null]:twoEvasive?['3,0','2,0']:[ended?'3,0':'1,0'];
 const finalPosition=armor?[2,0]:destinations.at(-1).split(',').map(Number);
 let cardUids,labels=[];
 try{
  await Promise.all([owner,...(solo?[]:[actor])].map(page=>open(page,[])));
  for(const [page,role] of [[owner,solo?'Lyra':'Aldric'],...(solo?[]:[[actor,'Lyra']])])page.on('websocket',socket=>{
   for(const direction of ['framesent','framereceived'])socket.on(direction,({payload})=>{
    const message=JSON.parse(String(payload));
    if(/^(?:ROUND_RESOLVE|ENEMY_CHOICE)/.test(message.type))wire.push({role,direction,type:message.type,data:message.data});
   });
  });
  const seed=await owner.evaluate(seedArrowsReactionAmbush,{cardId:'H002-007',ordinary:!twoEvasive,solo,twoEvasive});
  cardUids=seed.cardUids;
  expect(new Set(cardUids).size).toBe(destinations.length);
  labels=destinations.map((to,i)=>to?`Move to ${seed.state.game.tiles[to].name} (${twoEvasive&&!i?'2 Actions':'1 Action'})`:'Gain +2 Armor against this Attack (1 Action)');
  actor.removeAllListeners('dialog');actor.on('dialog',dialog=>{
   if(dialog.message().includes('Evasive Maneuver'))browserPrompts.push(dialog.message());
   return dialog.dismiss();
  });
  if(!solo){await fs.writeFile(file,JSON.stringify({room,state:seed.state}));await join(owner,room,'Aldric');await join(actor,room,'Lyra')}
  const before=await actor.evaluate(evasiveProofView,cardUids);
  expect(before).toMatchObject({phase:'Hero Phase',round:1,position:[2,0],held:cardUids,discarded:[],health:20,partyMove:null});
  await pass(owner);
  if(solo){
   const dialog=actor.getByRole('dialog',{name:'Evasive Maneuver',exact:true});
   await expect(dialog).toContainText('Crypt Archer declares an Attack against Lyra.');
   await dialog.getByRole('button',{name:labels[0],exact:true}).click();
   decisions.push(labels[0]);
  }else{
   await actor.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero===null);
   await actor.evaluate(()=>ascRoomTurn33618.claim());await actor.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Lyra');
   await pass(actor);
   const overlay=actor.locator('#reactionOverlay'),offers=()=>wire.filter(packet=>packet.type==='ENEMY_CHOICE_OFFER1074'&&packet.data.ability==='H002-007.Evasive');
   const proofs=()=>wire.filter(packet=>packet.type==='ENEMY_CHOICE_REQUEST1074'&&packet.data.lyraStage==='evasive');
   const settlements=()=>wire.filter(packet=>packet.type==='ENEMY_CHOICE_REQUEST1074'&&packet.data.lyraStage==='settle-evasive');
   for(const [index,destination] of destinations.entries()){
    await expect.poll(()=>offers()[index]).toMatchObject({role:'Lyra',direction:'framereceived',data:{responderRole:'Lyra',resolverRole:'Aldric',
     options:expect.arrayContaining([{id:destination?'move:'+destination:'armor',label:labels[index]}])}});
    await expect(overlay).toContainText('Evasive Maneuver');await expect(owner.locator('#reactionOverlay')).toBeHidden();
    await overlay.getByRole('button',{name:labels[index],exact:true}).click();
    decisions.push(labels[index]);
    await expect.poll(()=>settlements()[index]?.data).toMatchObject({cardUid:cardUids[index],priorId:offers()[index].data.id,
     evasiveResult:{beforeActions:index?1:3,afterActions:twoEvasive?(index?0:1):2,to:destination}});
   }
   expect(new Set(proofs().map(packet=>packet.data.sourceUid)).size).toBe(destinations.length);
   expect(new Set(proofs().map(packet=>packet.data.evasiveProof.hitId)).size).toBe(destinations.length);
  }
  const committed={round:2,phase:'Hero Phase',position:finalPosition,held:[],discarded:cardUids,partyMove:twoEvasive?{hero:'Lyra',round:1}:null};
  for(const page of new Set([owner,actor]))await expect.poll(()=>page.evaluate(evasiveProofView,cardUids),{timeout:15000}).toMatchObject(committed);
  const after=await actor.evaluate(evasiveProofView,cardUids);
  // The shared log combines identical lines. Read the two original declarations from the acknowledged phase submission.
  let declarationLog=after.logs;
  if(twoEvasive){
   const submission=wire.find(packet=>packet.type==='ROUND_RESOLVE_RESULT'&&packet.role==='Aldric'&&packet.direction==='framesent');
   expect(wire.find(packet=>packet.type==='ROUND_RESOLVE_ACK'&&packet.role==='Aldric')?.data).toMatchObject({fromRound:1,toRound:2});
   expect(submission?.data.state.game.adventureLog).toBeTruthy();
   declarationLog=[...submission.data.state.game.adventureLog].reverse();
  }
  const declared=declarationLog.map(line=>line.match(/Crypt Archer → Lyra[^:]*: d6 (\d+) · Enemy Attack (\d+) · Effective Armor (\d+) · Pre-Reaction Damage (\d+)/)).filter(Boolean);
  const hits=after.logs.map(line=>line.match(/Crypt Archer: (\d+) \+ Attack (\d+) − Lyra Armor (\d+) = (\d+) damage to Lyra/)).filter(Boolean);
  expect(declared).toHaveLength(destinations.length);
  expect(declared.every(entry=>Number(entry[1])>=1&&Number(entry[1])<=6)).toBe(true);
  expect(decisions).toEqual(labels);
  expect(browserPrompts).toEqual([]);
  if(ended||twoEvasive)expect(after.logs).toContain("Crypt Archer's Attack against Lyra ends before damage.");
  const resolvedAttacks=declared.slice(Number(ended||twoEvasive));
  expect(hits).toHaveLength(resolvedAttacks.length);
  for(const [index,hit] of hits.entries()){
   expect(hit.slice(1,3)).toEqual(resolvedAttacks[index].slice(1,3));
   expect(Number(hit[3])).toBe(Number(resolvedAttacks[index][3])+Number(armor)*2);
   const [die,attack,effectiveArmor,actualDamage]=hit.slice(1).map(Number);
   expect(actualDamage).toBe(Math.max(1,die+attack-effectiveArmor));
   expect(actualDamage).toBe(Number(resolvedAttacks[index][4])-Number(armor)*2);
  }
  expect(after.health).toBe(before.health-hits.reduce((loss,hit)=>loss+Number(hit[4]),0));
  if(solo)await actor.evaluate(()=>applyLoadedSave(buildSaveFile('Native Evasive Maneuver')));
  else{await actor.reload({waitUntil:'domcontentloaded'});await join(actor,room,'Lyra')}
  await expect.poll(()=>actor.evaluate(evasiveProofView,cardUids)).toMatchObject({...committed,health:after.health});
  await info.attach('native-evasive-maneuver',{body:JSON.stringify({before,after,labels,wire,decisions,browserPrompts}),contentType:'application/json'});
 }catch(error){
  const views=cardUids?await Promise.all([owner,actor].map(page=>page.evaluate(evasiveProofView,cardUids).catch(()=>null))):[];
  await info.attach('native-evasive-maneuver',{body:JSON.stringify({wire,labels,decisions,browserPrompts,views}),contentType:'application/json'});throw error;
 }finally{await Promise.all(contexts.map(context=>context.close()))}
});

function seedLyraHiddenTrailReaction(cardId){
 init('Q003',['Aldric','Lyra']);lobbyClose();lobbySetMultiplayerControls('local','SMOKE-TRAIL-SETUP','Aldric');
 const escape=cardId==='H002-011';
 g.campaign.instanceId32537='native-lyra-hidden-trail';
 Object.assign(g,{round:1,phase:'Hero Phase',activeHero:'Aldric',turnHero:'Aldric',actions:3,hero:{x:3,y:0},adventureLog:[]});
 const locations=['L005','L009','L003','L001'];
 g.tiles=Object.fromEntries(locations.map((id,column)=>{
  const tile=g.pool.find(row=>row.id===id);
  if(!tile)throw Error(`Missing ${id} from the printed Watchtower pool.`);
  const edges=id==='L009'?{N:tile.edges.W,E:tile.edges.N,S:tile.edges.E,W:tile.edges.S}:
   id==='L001'?{N:tile.edges.S,E:tile.edges.W,S:tile.edges.N,W:tile.edges.E}:tile.edges;
  return [`${column},0`,{...tile,edges,revealed:true,visited:id!=='L003',revealResolved:true,enemies:[]}];
 }));
 g.pool=g.pool.filter(tile=>!locations.includes(tile.id));
 g.tiles['0,0'].enemies=[encounterEnemy320('E002')];
 if(!g.tiles['2,0'].enc)throw Error('Woodland Clearing must retain its printed First Visit Encounter.');
 const trailIndex=g.encDeck.findIndex(row=>row.id==='EN028');
 if(trailIndex<0)throw Error('The original Campaign I Hidden Trail is missing.');
 const [trail]=g.encDeck.splice(trailIndex,1);g.encDeck.unshift({...trail,fixedSeverity:7});
 const available=[...g.lyraHand,...g.lyraDeck,...g.lyraDiscard],reaction=available.find(card=>card.id===cardId);
 if(!reaction?.uid||reaction.cost!==1||reaction.speed!=='Reaction')throw Error('Missing Lyra’s printed First Visit Reaction.');
 Object.assign(g.lyra,{x:1,y:0,hp:escape?18:6,maxHp:escape?20:8,actions:3,stealth:false,conditions:[]});
 g.lyraHand=[reaction];g.lyraDeck=available.filter(card=>card.uid!==reaction.uid).sort((a,b)=>Number(a.speed==='Reaction')-Number(b.speed==='Reaction'));g.lyraDiscard=[];
 g.heroDeck.unshift(...g.heroHand);g.heroHand=[];g.adventureStarted32723=true;
 g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:'Aldric',started:{Aldric:true,Lyra:true},
  actions:{Aldric:3,Lyra:3},startSeqByHero:{Aldric:1,Lyra:1},passed:{Aldric:false,Lyra:false},activationSeq:2,seq:4};
 render();const state=serializableGameState();state.adventureStarted32723=true;
 return {state,cardUid:reaction.uid};
}
function hiddenTrailReactionView(cardUid){
 const firstVisit=ascFirstVisit1061.rows(g).L003;
 return {phase:g.phase,round:g.round,health:g.lyra.hp,stealth:g.lyra.stealth,position:[g.lyra.x,g.lyra.y],
  trail:ascHotfix1067.hiddenTrailPending(g),visited:g.tiles['2,0']?.visited,firstVisit,
  inHand:g.lyraHand.some(card=>card.uid===cardUid),discarded:g.lyraDiscard.filter(card=>card.uid===cardUid).length,
  encounterDeck:g.encDeck.map(card=>card.id),encounterDiscard:g.encDiscard.map(card=>card.id),logs:g.adventureLog.slice(0,40)};
}

for(const [cardId,name,stage,ability] of [
 ['H002-008','Smoke Bomb','smoke','H002-008.SmokeBomb'],
 ['H002-011','Acrobatic Escape','escape','H002-011.AcrobaticEscape'],
])test(`${name} uses an earned Hidden Trail for the hosted Woodland Clearing First Visit`,async({browser},info)=>{
 test.setTimeout(55000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [owner,lyra]=await Promise.all(contexts.map(context=>context.newPage()));
 const escape=stage==='escape',moveLabel='Move to Woodland Clearing (1 Action)';
 const wire=[],dialogs=[],room='LYRA-TRAIL-'+Date.now()+Math.floor(Math.random()*100000),file=path.join(server.dir,room+'.json');
 let cardUid;
 try{
  await Promise.all([open(owner,[]),open(lyra,[])]);
  for(const [page,role] of [[owner,'Aldric'],[lyra,'Lyra']])page.on('websocket',socket=>{
   for(const direction of ['framesent','framereceived'])socket.on(direction,({payload})=>{
    const message=JSON.parse(String(payload));
    if(/^(?:ROUND_RESOLVE|ENEMY_CHOICE|EXPLORATION_COMMAND|MECHANICS_COMMAND)/.test(message.type))wire.push({role,direction,type:message.type,data:message.data});
   });
  });
  lyra.removeAllListeners('dialog');lyra.on('dialog',dialog=>{
   dialogs.push(dialog.message());return dialog.dismiss();
  });
  const seed=await owner.evaluate(seedLyraHiddenTrailReaction,cardId);cardUid=seed.cardUid;
  await fs.writeFile(file,JSON.stringify({room,state:seed.state}));await join(owner,room,'Aldric');await join(lyra,room,'Lyra');
  await owner.evaluate(()=>startEncounter('Travel',{x:3,y:0,hero:'Aldric'}));
  await expect(owner.locator('#encPanel')).toContainText('Hidden Trail');
  await owner.locator('#resolveEnc').click();
  await expect.poll(()=>lyra.evaluate(hiddenTrailReactionView,cardUid)).toMatchObject({trail:true,visited:false,inHand:true,encounterDiscard:['EN028']});
  const before=await lyra.evaluate(hiddenTrailReactionView,cardUid);
  await pass(owner);
  await lyra.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero===null);
  await lyra.evaluate(()=>ascRoomTurn33618.claim());await lyra.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Lyra');
  await pass(lyra);
  await expect.poll(()=>wire.find(packet=>packet.type==='ENEMY_CHOICE_OFFER1074'&&packet.data.ability===ability))
   .toMatchObject({role:'Lyra',data:{responderRole:'Lyra',options:expect.arrayContaining([{id:'move:2,0',label:moveLabel}])}});
  let health=before.health;
  if(escape){
   const proof=wire.find(packet=>packet.type==='ENEMY_CHOICE_REQUEST1074'&&packet.data.lyraStage==='escape').data.escapeProof;
   expect(proof.hit.before).toBe(before.health);
   expect(proof.hit.after).toBeGreaterThan(0);
   expect(proof.hit.after).toBeLessThan(proof.hit.before);
   health=proof.hit.after+1;
   const dialog=lyra.getByRole('dialog',{name,exact:true});
   await expect(dialog).toContainText(`dealt ${proof.hit.before-proof.hit.after} damage to Lyra`);
   await expect(owner.getByRole('dialog',{name,exact:true})).toHaveCount(0);
   await dialog.getByRole('button',{name:moveLabel,exact:true}).click();
  }else{
   const overlay=lyra.locator('#reactionOverlay');await expect(overlay).toContainText(name);
   await expect(owner.locator('#reactionOverlay')).toBeHidden();
   await overlay.getByRole('button',{name:moveLabel,exact:true}).click();
  }
  await expect.poll(()=>wire.find(packet=>packet.type==='ENEMY_CHOICE_REQUEST1074'&&packet.data.lyraStage==='settle-'+stage)?.data[stage+'Result'])
   .toMatchObject({beforeActions:3,afterActions:2,to:'2,0',firstVisit:{entry:{id:'L003',key:'2,0',hero:'Lyra',stage:'ready',round:1}},
    ...(escape?{reduced:1,beforeHealth:before.health,afterHealth:health}:{})});
  const committed={round:2,phase:'Hero Phase',health,position:[2,0],stealth:!escape,trail:false,visited:true,inHand:false,discarded:1,
   firstVisit:{id:'L003',key:'2,0',hero:'Lyra',stage:'ready',round:1},encounterDeck:before.encounterDeck,encounterDiscard:before.encounterDiscard};
  for(const page of [owner,lyra])await expect.poll(()=>page.evaluate(hiddenTrailReactionView,cardUid),{timeout:15000}).toMatchObject(committed);
  const after=await lyra.evaluate(hiddenTrailReactionView,cardUid);
  expect(after.logs).toContain('Hidden Trail: Travel Encounter skipped.');
  if(escape){
   expect(after.logs).toContain('Acrobatic Escape: reduces the damage by 1.');
   const damage=after.logs.map(line=>line.match(/Goblin Archer: .* = (\d+) damage to Lyra\./)).find(Boolean);
   expect(Number(damage?.[1])).toBe(before.health-health);
  }else expect(after.logs).toContain("Goblin Archer's Attack against Lyra ends before damage.");
  expect(dialogs).toEqual([]);
  await lyra.reload({waitUntil:'domcontentloaded'});await join(lyra,room,'Lyra');
  await expect.poll(()=>lyra.evaluate(hiddenTrailReactionView,cardUid)).toMatchObject(committed);
  const feature=lyra.locator('#firstVisitDialog1061');await expect(feature).toContainText('A Moment in the Sun');
  expect(await lyra.evaluate(()=>ascRoomTurn33618.state()?.turnHero??null)).toBeNull();
  await feature.getByRole('button',{name:/Lyra.*Recover 1 Health/}).click();
  await expect.poll(()=>wire.some(packet=>packet.role==='Lyra'&&packet.type==='MECHANICS_COMMAND'&&packet.data.feature==='L003')).toBe(true);
  await expect.poll(()=>lyra.evaluate(hiddenTrailReactionView,cardUid)).toMatchObject({health:health+1,firstVisit:{stage:'used'},trail:false,discarded:1});
  await info.attach(stage+'-hidden-trail',{body:JSON.stringify({before,after,wire}),contentType:'application/json'});
 }catch(error){
  const views=cardUid?await Promise.all([owner,lyra].map(page=>page.evaluate(hiddenTrailReactionView,cardUid).catch(()=>null))):[];
  await info.attach(stage+'-hidden-trail',{body:JSON.stringify({wire,views,dialogs}),contentType:'application/json'});throw error;
 }finally{await Promise.all(contexts.map(context=>context.close()))}
});

for(const [solo,branch] of [[true,'stay'],[false,'stay'],[true,'out of range'],[false,'out of range'],[true,'decline']])test(`Ordinary Smoke Bomb ${solo?'solo':'room'} ${branch} uses the exact targeted Reaction without EN040`,async({browser},info)=>{
 test.setTimeout(45000);
 const contexts=await Promise.all(Array.from({length:solo?1:2},()=>browser.newContext()));
 const [owner,actor=owner]=await Promise.all(contexts.map(context=>context.newPage()));
 const wire=[],browserDialogs=[],room='ORDINARY-SMOKE-'+Date.now()+Math.floor(Math.random()*100000),file=path.join(server.dir,room+'.json');
 const moved=branch==='out of range',declined=branch==='decline';
 const label=declined?'Decline Reaction':moved?'Move to Sealed Archive (1 Action)':'Use Smoke Bomb without moving (1 Action)';
 let cardUid;
 try{
  await Promise.all([owner,...(solo?[]:[actor])].map(page=>open(page,[])));
  for(const [page,role] of [[owner,solo?'Lyra':'Aldric'],...(solo?[]:[[actor,'Lyra']])])page.on('websocket',socket=>{
   for(const direction of ['framesent','framereceived'])socket.on(direction,({payload})=>{
    const message=JSON.parse(String(payload));
    if(/^(?:ROUND_RESOLVE|ENEMY_CHOICE)/.test(message.type))wire.push({role,direction,type:message.type,data:message.data});
   });
  });
  actor.removeAllListeners('dialog');actor.on('dialog',dialog=>{
   if(dialog.message().includes('Smoke Bomb'))browserDialogs.push(dialog.message());
   return dialog.dismiss();
  });
  const seed=await owner.evaluate(seedArrowsReactionAmbush,{cardId:'H002-008',ordinary:true,solo});cardUid=seed.cardUid;
  if(!solo){await fs.writeFile(file,JSON.stringify({room,state:seed.state}));await join(owner,room,'Aldric');await join(actor,room,'Lyra')}
  const before=await actor.evaluate(evasiveState,cardUid);
  expect(before).toMatchObject({phase:'Hero Phase',round:1,position:[2,0],inHand:true,discarded:0,stealth:false,stage:null});
  await pass(owner);
  if(solo){
   const dialog=actor.getByRole('dialog',{name:'Smoke Bomb',exact:true});
   await expect(dialog).toContainText('Crypt Archer declares an Attack against Lyra.');
   await dialog.getByRole('button',{name:label,exact:true}).click();
  }else{
   await actor.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero===null);
   await actor.evaluate(()=>ascRoomTurn33618.claim());await actor.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Lyra');
   await pass(actor);
   const overlay=actor.locator('#reactionOverlay');await expect(overlay).toContainText('Smoke Bomb');await expect(owner.locator('#reactionOverlay')).toBeHidden();
   await expect.poll(()=>wire.find(packet=>packet.type==='ENEMY_CHOICE_OFFER1074'&&packet.data.ability==='H002-008.SmokeBomb'))
    .toMatchObject({role:'Lyra',direction:'framereceived',data:{responderRole:'Lyra',resolverRole:'Aldric',options:expect.arrayContaining([{id:moved?'move:3,0':'stay',label}])}});
   await overlay.getByRole('button',{name:label,exact:true}).click();
   await expect.poll(()=>wire.find(packet=>packet.type==='ENEMY_CHOICE_REQUEST1074'&&packet.data.lyraStage==='settle-smoke')?.data?.smokeResult)
    .toMatchObject({beforeActions:3,afterActions:2,to:moved?'3,0':null});
  }
  const committed={round:2,phase:'Hero Phase',position:moved?[3,0]:[2,0],stealth:!declined,inHand:declined,discarded:declined?0:1,stage:null};
  for(const page of new Set([owner,actor]))await expect.poll(()=>page.evaluate(evasiveState,cardUid),{timeout:15000}).toMatchObject(committed);
  const after=await actor.evaluate(evasiveState,cardUid);
  if(moved){
   expect(after.lyraHp).toBe(before.lyraHp);
   expect(after.lastLog).toContain("Crypt Archer's Attack against Lyra ends before damage.");
  }else{
   const declared=after.lastLog.map(line=>line.match(/Crypt Archer → Lyra[^:]*: d6 (\d+) · Enemy Attack (\d+)/)).find(Boolean);
   const hit=after.lastLog.map(line=>line.match(/Crypt Archer: (\d+) \+ Attack (\d+) − Lyra Armor (\d+) = (\d+) damage to Lyra/)).find(Boolean);
   expect(declared).toBeTruthy();expect(hit).toBeTruthy();expect(Number(hit[2])).toBe(Math.max(0,Number(declared[2])-(declined?0:2)));
   expect(after.lyraHp).toBe(before.lyraHp-Number(hit[4]));
  }
  expect(browserDialogs).toEqual([]);
  if(solo)await actor.evaluate(()=>applyLoadedSave(buildSaveFile('Ordinary Smoke Bomb')));
  else{await actor.reload({waitUntil:'domcontentloaded'});await join(actor,room,'Lyra')}
  await expect.poll(()=>actor.evaluate(evasiveState,cardUid)).toMatchObject({...committed,lyraHp:after.lyraHp});
  await info.attach('ordinary-smoke-bomb',{body:JSON.stringify({before,after,label,browserDialogs,wire}),contentType:'application/json'});
 }catch(error){
  const views=cardUid?await Promise.all([owner,actor].map(page=>page.evaluate(evasiveState,cardUid).catch(()=>null))):[];
  await info.attach('ordinary-smoke-bomb',{body:JSON.stringify({wire,label,browserDialogs,views}),contentType:'application/json'});throw error;
 }finally{await Promise.all(contexts.map(context=>context.close()))}
});
for(const solo of [true,false])for(const branch of ['stealth','move','decline','prevented'])test(`Ordinary Acrobatic Escape ${solo?'solo':'room'} ${branch} uses actual Attack damage`,async({browser},info)=>{
 test.setTimeout(45000);
 const contexts=await Promise.all(Array.from({length:solo?1:2},()=>browser.newContext()));
 const [owner,actor=owner]=await Promise.all(contexts.map(context=>context.newPage()));
 const wire=[],browserDialogs=[],room='ORDINARY-ESCAPE-'+Date.now()+Math.floor(Math.random()*100000),file=path.join(server.dir,room+'.json');
 const moved=branch==='move',prevent=branch==='prevented',declined=branch==='decline',spent=!prevent&&!declined;
 const label=declined?'Decline Reaction':moved?'Move to Sealed Archive (1 Action)':'Gain Stealth (1 Action)';
 const dialog=actor.getByRole('dialog',{name:'Acrobatic Escape',exact:true});
 let cardUid,offerText,awaiting;
 try{
  await Promise.all([owner,...(solo?[]:[actor])].map(page=>open(page,[])));
  for(const [page,role] of [[owner,solo?'Lyra':'Aldric'],...(solo?[]:[[actor,'Lyra']])])page.on('websocket',socket=>{
   for(const direction of ['framesent','framereceived'])socket.on(direction,({payload})=>{
    const message=JSON.parse(String(payload));
    if(/^(?:ROUND_RESOLVE|ENEMY_CHOICE)/.test(message.type))wire.push({role,direction,type:message.type,data:message.data});
   });
  });
  actor.removeAllListeners('dialog');actor.on('dialog',dialog=>{browserDialogs.push(dialog.message());return dialog.dismiss()});
  const seed=await owner.evaluate(seedArrowsReactionAmbush,{cardId:'H002-011',ordinary:true,solo,prevent});cardUid=seed.cardUid;
  if(!solo){await fs.writeFile(file,JSON.stringify({room,state:seed.state}));await join(owner,room,'Aldric');await join(actor,room,'Lyra')}
  const before=await actor.evaluate(evasiveState,cardUid);
  expect(before).toMatchObject({phase:'Hero Phase',round:1,position:[2,0],inHand:true,discarded:0,lyraHp:20,stealth:false,stage:null});
  await pass(owner);
  if(!solo){
   await actor.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero===null);
   await actor.evaluate(()=>ascRoomTurn33618.claim());await actor.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Lyra');
   await pass(actor);
  }
  if(!prevent){
   await expect(dialog).toBeVisible();
   offerText=await dialog.innerText();
   expect(offerText).toMatch(/dealt [1-9]\d* damage to Lyra/);
   await expect(dialog.getByRole('button',{name:'Gain Stealth (1 Action)',exact:true})).toBeVisible();
   await expect(dialog.getByRole('button',{name:'Move to Sealed Archive (1 Action)',exact:true})).toBeVisible();
   if(solo){
    awaiting=await actor.evaluate(evasiveState,cardUid);
    expect(awaiting).toMatchObject({position:[2,0],lyraActions:before.lyraActions,inHand:true,discarded:0,stealth:false});
    expect(awaiting.lyraHp).toBeLessThan(before.lyraHp);
   }else{
    await expect(owner.getByRole('dialog',{name:'Acrobatic Escape',exact:true})).toHaveCount(0);
    await expect.poll(()=>wire.find(packet=>packet.type==='ENEMY_CHOICE_OFFER1074'&&packet.data.ability==='H002-011.AcrobaticEscape'))
     .toMatchObject({role:'Lyra',direction:'framereceived',data:{responderRole:'Lyra',resolverRole:'Aldric',
      options:expect.arrayContaining([{id:declined?'decline':moved?'move:3,0':'stealth',label}])}});
   }
   await dialog.getByRole('button',{name:label,exact:true}).click();
  }
  const committed={round:2,phase:'Hero Phase',position:moved?[3,0]:[2,0],stealth:branch==='stealth',inHand:!spent,discarded:spent?1:0,stage:null};
  for(const page of new Set([owner,actor]))await expect.poll(()=>page.evaluate(evasiveState,cardUid),{timeout:15000}).toMatchObject(committed);
  const after=await actor.evaluate(evasiveState,cardUid);
  const hit=after.lastLog.map(line=>line.match(/Crypt Archer: (\d+) \+ Attack (\d+) − Lyra Armor (\d+) = (\d+) damage to Lyra/)).find(Boolean);
  expect(hit).toBeTruthy();
  expect(browserDialogs).toEqual([]);
  await expect(dialog).toHaveCount(0);
  if(prevent){
   expect(Number(hit[3])).toBeGreaterThanOrEqual(6);
   expect(Number(hit[4])).toBe(0);expect(after.lyraHp).toBe(before.lyraHp);
   expect(offerText).toBeUndefined();
   expect(wire.some(packet=>packet.data?.lyraStage==='escape'||packet.data?.ability==='H002-011.AcrobaticEscape')).toBe(false);
  }else{
   const unmitigated=Math.max(1,Number(hit[1])+Number(hit[2])-Number(hit[3])),reduced=spent?1:0;
   expect(Number(hit[4])).toBe(unmitigated-reduced);
   expect(after.lyraHp).toBe(before.lyraHp-unmitigated+reduced);
   expect(after.lastLog.some(line=>line.includes('Acrobatic Escape: reduces the damage by 1'))).toBe(spent);
   expect(offerText).toContain(`dealt ${unmitigated} damage to Lyra`);
   if(solo)expect(awaiting.lyraHp).toBe(before.lyraHp-unmitigated);
   else{
    const trigger=wire.find(packet=>packet.type==='ENEMY_CHOICE_REQUEST1074'&&packet.data.lyraStage==='escape');
    const settlement=wire.find(packet=>packet.type==='ENEMY_CHOICE_REQUEST1074'&&packet.data.lyraStage==='settle-escape');
    expect(trigger?.data.escapeProof.hit).toEqual({before:20,after:20-unmitigated});
    if(spent)expect(settlement?.data.escapeResult).toEqual({beforeActions:3,afterActions:2,to:moved?'3,0':null,reduced:1,beforeHealth:20,afterHealth:after.lyraHp});
    else expect(settlement).toBeUndefined();
   }
  }
  if(solo)await actor.evaluate(()=>applyLoadedSave(buildSaveFile('Ordinary Acrobatic Escape')));
  else{await actor.reload({waitUntil:'domcontentloaded'});await join(actor,room,'Lyra')}
  await expect.poll(()=>actor.evaluate(evasiveState,cardUid)).toMatchObject({...committed,lyraHp:after.lyraHp});
  await info.attach('ordinary-acrobatic-escape',{body:JSON.stringify({before,awaiting,after,wire,browserDialogs,offerText}),contentType:'application/json'});
 }catch(error){
  const views=cardUid?await Promise.all([owner,actor].map(page=>page.evaluate(evasiveState,cardUid).catch(()=>null))):[];
  await info.attach('ordinary-acrobatic-escape',{body:JSON.stringify({wire,browserDialogs,offerText,views}),contentType:'application/json'});throw error;
 }finally{await Promise.all(contexts.map(context=>context.close()))}
});
function evasiveState(cardUid){
 const receipt=Object.values(g.printedHazardCombat1070||{}).find(row=>row.cardId==='EN040');
 const position=ascStatusRules33627.position(g,'Lyra');
 return {round:g.round,phase:g.phase,position:[position.x,position.y],lyraActions:g.lyra.actions,lyraHp:g.lyra.hp,stealth:g.lyra.stealth,
  partyMove:receipt?.firstMove||null,stage:receipt?.stage||null,
  inHand:g.lyraHand.some(card=>card.uid===cardUid),discarded:g.lyraDiscard.filter(card=>card.uid===cardUid).length,
  aldricPosition:[g.hero.x,g.hero.y],lastLog:g.adventureLog.slice(0,20)};
}

test('Arrows of the Dead charges Lyra’s owned Evasive Maneuver Move in the room Enemy Phase',async({browser},info)=>{
 test.setTimeout(42000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [host,lyra]=await Promise.all(contexts.map(context=>context.newPage())),wire=[],decisions=[];
 let cardUid;
 try{
  await Promise.all([open(host,[]),open(lyra,[])]);
  for(const [page,role] of [[host,'Aldric'],[lyra,'Lyra']])page.on('websocket',socket=>{
   for(const direction of ['framesent','framereceived'])socket.on(direction,({payload})=>{
    let packet;try{packet=JSON.parse(String(payload))}catch{return}
    if(/^(?:ROUND_RESOLVE|ENEMY_CHOICE)/.test(packet.type))wire.push({role,direction,...packet});
   });
  });
  lyra.removeAllListeners('dialog');
  lyra.on('dialog',dialog=>{
   if(dialog.message().includes('Evasive Maneuver'))decisions.push(dialog.message());
   return dialog.dismiss();
  });
  const {state,cardUid:physicalCard,archerId}=await host.evaluate(seedArrowsReactionAmbush,{reactor:'Lyra'});
  cardUid=physicalCard;
  const room=`EVASIVEAMBUSH${Date.now()}`,savedFile=path.join(server.dir,room+'.json');
  await fs.writeFile(savedFile,JSON.stringify({room,state}));
  await join(host,room,'Aldric');await join(lyra,room,'Lyra');
  const before=await lyra.evaluate(evasiveState,cardUid);
  expect(before).toMatchObject({round:1,phase:'Hero Phase',position:[2,0],lyraActions:3,stage:'combat',partyMove:null,inHand:true,discarded:0});
  await pass(host);
  await lyra.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero===null);
  await lyra.evaluate(()=>ascRoomTurn33618.claim());
  await lyra.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Lyra');
  await pass(lyra);

  await expect.poll(()=>wire.find(packet=>packet.type==='ENEMY_CHOICE_OFFER1074'&&packet.data?.ability==='H002-007.Evasive')?.data)
   .toMatchObject({hero:'Lyra',responderRole:'Lyra',resolverRole:'Aldric',lyraStage:'evasive',
    options:expect.arrayContaining([{id:'move:3,0',label:'Move to Sealed Archive (2 Actions)'}])});
  const receivedOffer=wire.find(packet=>packet.type==='ENEMY_CHOICE_OFFER1074'&&packet.data?.ability==='H002-007.Evasive');
  expect(receivedOffer).toMatchObject({role:'Lyra',direction:'framereceived'});
  expect(wire).toContainEqual(expect.objectContaining({role:'Aldric',direction:'framesent',type:'ENEMY_CHOICE_REQUEST1074',
   data:expect.objectContaining({lyraStage:'evasive',sourceUid:archerId,cardUid})}));
  const overlay=lyra.locator('#reactionOverlay');
  await expect(overlay).toBeVisible();
  await expect(overlay).toContainText('Crypt Archer');
  await expect(host.locator('#reactionOverlay')).toBeHidden();
  await overlay.getByRole('button',{name:'Move to Sealed Archive (2 Actions)',exact:true}).click();
  await expect.poll(()=>wire.find(packet=>packet.type==='ENEMY_CHOICE_RESPONSE1074'&&packet.data?.id===receivedOffer.data.id)?.data?.optionId)
   .toBe('move:3,0');
  expect(decisions).toEqual([]);
  await expect.poll(()=>wire.find(packet=>packet.role==='Aldric'&&packet.type==='ENEMY_CHOICE_REQUEST1074'&&
    packet.data?.lyraStage==='settle-evasive')?.data).toMatchObject({cardUid,priorId:receivedOffer.data.id,
    evasiveResult:{beforeActions:3,afterActions:1,to:'3,0'}});
  await expect.poll(()=>wire.some(packet=>packet.role==='Aldric'&&packet.type==='ENEMY_CHOICE_RESULT1074'&&packet.data?.evasiveSettled===true)).toBe(true);
  await expect.poll(()=>wire.find(packet=>packet.role==='Aldric'&&packet.type==='ROUND_RESOLVE_ACK')?.data?.toRound,{timeout:12000}).toBe(2);
  const paid={hero:'Lyra',round:1};
  const committed={round:2,phase:'Hero Phase',position:[3,0],lyraHp:before.lyraHp,partyMove:paid,stage:'combat',inHand:false,discarded:1};
  await Promise.all([host,lyra].map(page=>expect.poll(()=>page.evaluate(evasiveState,cardUid)).toMatchObject(committed)));
  const persisted=JSON.parse(await fs.readFile(savedFile,'utf8')).state.game;
  expect(Object.values(persisted.printedHazardCombat1070).find(row=>row.cardId==='EN040').firstMove).toEqual(paid);
  await lyra.reload({waitUntil:'domcontentloaded'});await join(lyra,room,'Lyra');
  await expect.poll(()=>lyra.evaluate(evasiveState,cardUid)).toMatchObject(committed);

  await host.evaluate(()=>ascRoomTurn33618.claim());
  await host.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  const actions=await host.evaluate(()=>ascRoomTurn33618.state().actions.Aldric);
  await host.locator('.tile[data-key="3,0"] .tname').click({timeout:6500});
  await expect.poll(()=>lyra.evaluate(()=>({position:[g.hero.x,g.hero.y],actions:ascRoomTurn33618.state()?.actions?.Aldric})))
   .toEqual({position:[3,0],actions:actions-1});
  await expect.poll(()=>host.evaluate(evasiveState,cardUid)).toMatchObject({...committed,aldricPosition:[3,0]});
 }catch(error){
  const views=cardUid?await Promise.all([host,lyra].map(page=>page.evaluate(evasiveState,cardUid).catch(()=>null))):[];
  await info.attach('Arrows of the Dead and Evasive Maneuver',{body:JSON.stringify({wire,views,decisions}),contentType:'application/json'});
  throw error;
 }finally{await Promise.all(contexts.map(context=>context.close()))}
});


function sidestepState(cardUid){
 const receipt=Object.values(g.printedHazardCombat1070||{}).find(row=>row.cardId==='EN040');
 const lucien=g.heroRuntimeStates.Lucien;
 return {round:g.round,phase:g.phase,position:[lucien.x,lucien.y],actions:lucien.actions,hp:lucien.hp,
  partyMove:receipt?.firstMove||null,stage:receipt?.stage,
  inHand:lucien.hand.some(card=>card.uid===cardUid),discarded:lucien.discard.filter(card=>card.uid===cardUid).length};
}

test('Arrows of the Dead charges Lucien’s owned Sidestep and the Crypt Archer loses its target',async({browser},info)=>{
 test.setTimeout(42000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [host,lucien]=await Promise.all(contexts.map(context=>context.newPage())),wire=[],decisions=[];
 let cardUid;
 try{
  await Promise.all([open(host,[]),open(lucien,[])]);
  for(const [page,role] of [[host,'Aldric'],[lucien,'Lucien']])page.on('websocket',socket=>{
   for(const direction of ['framesent','framereceived'])socket.on(direction,({payload})=>{
    let packet;try{packet=JSON.parse(String(payload))}catch{return}
    if(/^(?:ROUND_RESOLVE|ENEMY_CHOICE)/.test(packet.type))wire.push({role,direction,type:packet.type,data:packet.data});
   });
  });
  lucien.removeAllListeners('dialog');
  lucien.on('dialog',dialog=>{
   const move=dialog.type()==='prompt'&&dialog.message().match(/^\s*(\d+)\. Move to Sealed Archive \(2 Actions\)\s*$/m);
   if(!move)return dialog.dismiss();
   decisions.push(dialog.message());return dialog.accept(move[1]);
  });
  const {state,cardUid:physicalCard,archerId}=await host.evaluate(seedArrowsReactionAmbush,{reactor:'Lucien'});
  cardUid=physicalCard;
  const room=`SIDESTEPAMBUSH${Date.now()}`,savedFile=path.join(server.dir,room+'.json');
  await fs.writeFile(savedFile,JSON.stringify({room,state}));
  await join(host,room,'Aldric');await join(lucien,room,'Lucien');
  const before=await lucien.evaluate(sidestepState,cardUid);
  expect(before).toMatchObject({round:1,phase:'Hero Phase',position:[2,0],actions:3,stage:'combat',partyMove:null,inHand:true,discarded:0});
  await pass(host);
  await lucien.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero===null);
  await lucien.evaluate(()=>ascRoomTurn33618.claim());
  await lucien.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Lucien');
  await pass(lucien);

  await expect.poll(()=>wire.find(packet=>packet.type==='ENEMY_CHOICE_OFFER1074'&&packet.data?.ability==='H015-014.Sidestep'))
   .toMatchObject({role:'Lucien',direction:'framereceived',data:{hero:'Lucien',responderRole:'Lucien',resolverRole:'Aldric',
    options:expect.arrayContaining([{id:'move:3,0',label:'Move to Sealed Archive (2 Actions)'}])}});
  const offer=wire.find(packet=>packet.type==='ENEMY_CHOICE_OFFER1074'&&packet.data?.ability==='H015-014.Sidestep').data;
  expect(wire).toContainEqual(expect.objectContaining({role:'Aldric',direction:'framesent',type:'ENEMY_CHOICE_REQUEST1074',
   data:expect.objectContaining({sidestepStage:'offer',sourceUid:archerId,cardUid})}));
  const overlay=lucien.locator('#reactionOverlay');
  await expect(overlay).toBeVisible();
  await expect(overlay).toContainText('Crypt Archer');
  await expect(host.locator('#reactionOverlay')).toBeHidden();
  await overlay.locator('#useReaction').click();
  await expect.poll(()=>wire.find(packet=>packet.type==='ENEMY_CHOICE_RESPONSE1074'&&packet.data?.id===offer.id)?.data?.optionId)
   .toBe('move:3,0');
  expect(decisions).toHaveLength(1);
  await expect.poll(()=>wire.find(packet=>packet.role==='Aldric'&&packet.type==='ENEMY_CHOICE_REQUEST1074'&&packet.data?.sidestepStage==='settle')?.data)
   .toMatchObject({cardUid,priorId:offer.id,sidestepResult:{beforeActions:3,afterActions:1,to:'3,0'}});
  await expect.poll(()=>wire.some(packet=>packet.role==='Aldric'&&packet.type==='ENEMY_CHOICE_RESULT1074'&&packet.data?.sidestepSettled===true)).toBe(true);
  await expect.poll(()=>wire.find(packet=>packet.role==='Aldric'&&packet.type==='ROUND_RESOLVE_ACK')?.data?.toRound,{timeout:12000}).toBe(2);
  const paid={hero:'Lucien',round:1};
  const committed={round:2,phase:'Hero Phase',position:[3,0],hp:before.hp,partyMove:paid,stage:'combat',inHand:false,discarded:1};
  await Promise.all([host,lucien].map(page=>expect.poll(()=>page.evaluate(sidestepState,cardUid)).toMatchObject(committed)));
  const persisted=JSON.parse(await fs.readFile(savedFile,'utf8')).state.game;
  expect(Object.values(persisted.printedHazardCombat1070).find(row=>row.cardId==='EN040').firstMove).toEqual(paid);
  await lucien.reload({waitUntil:'domcontentloaded'});await join(lucien,room,'Lucien');
  await expect.poll(()=>lucien.evaluate(sidestepState,cardUid)).toMatchObject(committed);

  await host.evaluate(()=>ascRoomTurn33618.claim());
  await host.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  const actions=await host.evaluate(()=>ascRoomTurn33618.state().actions.Aldric);
  await host.locator('.tile[data-key="3,0"] .tname').click({timeout:6500});
  await expect.poll(()=>lucien.evaluate(()=>({position:[g.hero.x,g.hero.y],actions:ascRoomTurn33618.state()?.actions?.Aldric})))
   .toEqual({position:[3,0],actions:actions-1});
 }catch(error){
  const views=cardUid?await Promise.all([host,lucien].map(page=>page.evaluate(sidestepState,cardUid).catch(()=>null))):[];
  await info.attach('Arrows of the Dead and Sidestep',{body:JSON.stringify({wire,views,decisions}),contentType:'application/json'});
  throw error;
 }finally{await Promise.all(contexts.map(context=>context.close()))}
});

for(const branch of ['stay','in range','out of range']){
 const move=branch!=='stay',evaded=branch==='out of range';
 test('Arrows of the Dead charges Lyra’s owned Smoke Bomb — '+branch,async({browser},info)=>{
  test.setTimeout(42000);
  const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
  const [host,lyra]=await Promise.all(contexts.map(context=>context.newPage())),wire=[];
  let cardUid;
  try{
   await Promise.all([open(host,[]),open(lyra,[])]);
   for(const [page,role] of [[host,'Aldric'],[lyra,'Lyra']])page.on('websocket',socket=>{
    for(const direction of ['framesent','framereceived'])socket.on(direction,({payload})=>{
     let packet;try{packet=JSON.parse(String(payload))}catch{return}
     if(/^(?:ROUND_RESOLVE|ENEMY_CHOICE)/.test(packet.type))wire.push({role,direction,type:packet.type,data:packet.data});
    });
   });
   const label=evaded?'Move to Sealed Archive (2 Actions)':move?'Move to Ossuary (2 Actions)':'Use Smoke Bomb without moving (1 Action)';
   const destination=evaded?'3,0':move?'1,0':null;
   const seed=await host.evaluate(seedArrowsReactionAmbush,{cardId:'H002-008',withEvasive:!move});
   cardUid=seed.cardUid;
   const room=`SMOKEAMBUSH${branch.toUpperCase().replaceAll(' ','')}${Date.now()}`,savedFile=path.join(server.dir,room+'.json');
   await fs.writeFile(savedFile,JSON.stringify({room,state:seed.state}));
   await join(host,room,'Aldric');await join(lyra,room,'Lyra');
   const before=await lyra.evaluate(evasiveState,cardUid);
   expect(before).toMatchObject({round:1,phase:'Hero Phase',position:[2,0],lyraActions:3,stealth:false,stage:'combat',partyMove:null,inHand:true,discarded:0});
   await pass(host);
   await lyra.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero===null);
   await lyra.evaluate(()=>ascRoomTurn33618.claim());
   await lyra.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Lyra');
   await pass(lyra);

   const overlay=lyra.locator('#reactionOverlay');
   if(!move){
    await expect(overlay).toContainText('Evasive Maneuver',{timeout:12000});
    await overlay.locator('#declineReaction').click();
   }
   const optionId=move?'move:'+destination:'stay';
   const getOffer=()=>wire.find(packet=>packet.type==='ENEMY_CHOICE_OFFER1074'&&packet.data?.ability==='H002-008.SmokeBomb');
   await expect.poll(getOffer,{timeout:12000}).toMatchObject({role:'Lyra',direction:'framereceived',data:{hero:'Lyra',responderRole:'Lyra',
    resolverRole:'Aldric',lyraStage:'smoke',options:expect.arrayContaining([{id:optionId,label}])}});
   await expect(overlay).toBeVisible();
   await expect(overlay).toContainText('Crypt Archer');
   await expect(host.locator('#reactionOverlay')).toBeHidden();
   await overlay.getByRole('button',{name:label,exact:true}).click();
   const offer=getOffer().data;
   await expect.poll(()=>wire.find(packet=>packet.role==='Lyra'&&packet.type==='ENEMY_CHOICE_RESPONSE1074'&&packet.data?.id===offer.id)?.data)
    .toMatchObject({optionId});
   await expect.poll(()=>wire.find(packet=>packet.role==='Aldric'&&packet.type==='ENEMY_CHOICE_REQUEST1074'&&packet.data?.lyraStage==='settle-smoke')?.data)
    .toMatchObject({cardUid,priorId:offer.id,sourceUid:seed.archerId,smokeResult:{beforeActions:3,afterActions:move?1:2,to:destination}});
   await expect.poll(()=>wire.some(packet=>packet.role==='Aldric'&&packet.type==='ENEMY_CHOICE_RESULT1074'&&packet.data?.smokeSettled===true)).toBe(true);
   await expect.poll(()=>wire.find(packet=>packet.role==='Aldric'&&packet.type==='ROUND_RESOLVE_ACK')?.data?.toRound,{timeout:12000}).toBe(2);

   const paid=move?{hero:'Lyra',round:1}:null;
   const committed={round:2,phase:'Hero Phase',position:evaded?[3,0]:move?[1,0]:[2,0],stealth:true,partyMove:paid,stage:'combat',inHand:false,discarded:1};
   await Promise.all([host,lyra].map(page=>expect.poll(()=>page.evaluate(evasiveState,cardUid)).toMatchObject(committed)));
   const observed=await lyra.evaluate(evasiveState,cardUid);
   const attack=observed.lastLog.map(line=>line.match(/Crypt Archer → Lyra[^:]*: d6 (\d+) · Enemy Attack (\d+)/)).find(Boolean);
   const hit=observed.lastLog.map(line=>line.match(/Crypt Archer: (\d+) \+ Attack (\d+) − Lyra Armor (\d+) = (\d+) damage to Lyra/)).find(Boolean);
   expect(attack).toBeTruthy();
   if(evaded){
    expect(hit).toBeUndefined();
    expect(observed.lastLog).toContain("Crypt Archer's Attack against Lyra ends before damage.");
    expect(observed.lyraHp).toBe(before.lyraHp);
   }else{
    expect(hit).toBeTruthy();
    expect(Number(attack[2])).toBeGreaterThanOrEqual(2);
    expect(Number(hit[1])).toBe(Number(attack[1]));
    expect(Number(hit[2])).toBe(Number(attack[2])-2);
    expect(Number(hit[4])).toBe(Math.max(1,Number(hit[1])+Number(hit[2])-Number(hit[3])));
    expect(observed.lyraHp).toBe(before.lyraHp-Number(hit[4]));
   }
   const persisted=JSON.parse(await fs.readFile(savedFile,'utf8')).state.game;
   expect(persisted.lyra.stealth).toBe(true);
   expect(Object.values(persisted.printedHazardCombat1070).find(row=>row.cardId==='EN040').firstMove??null).toEqual(paid);
   await lyra.reload({waitUntil:'domcontentloaded'});await join(lyra,room,'Lyra');
   await expect.poll(()=>lyra.evaluate(evasiveState,cardUid)).toMatchObject(committed);

   await host.evaluate(()=>ascRoomTurn33618.claim());
   await host.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
   const actions=await host.evaluate(()=>ascRoomTurn33618.state().actions.Aldric);
   await host.locator('.tile[data-key="3,0"] .tname').click({timeout:6500});
   const nextPayer=paid||{hero:'Aldric',round:2};
   await expect.poll(()=>lyra.evaluate(evasiveState,cardUid)).toMatchObject({aldricPosition:[3,0],partyMove:nextPayer});
   await expect.poll(()=>lyra.evaluate(()=>ascRoomTurn33618.state()?.actions?.Aldric)).toBe(actions-(move?1:2));
  }catch(error){
   const views=cardUid?await Promise.all([host,lyra].map(page=>page.evaluate(evasiveState,cardUid).catch(()=>null))):[];
   await info.attach('Arrows of the Dead and Smoke Bomb',{body:JSON.stringify({wire,views}),contentType:'application/json'});
   throw error;
  }finally{await Promise.all(contexts.map(context=>context.close()))}
 });
}

function seedDragonhide(room){
 init('Q013',room?['Lyra','Aldric']:['Lyra']);lobbyClose();
 lobbySetMultiplayerControls('local','DRAGONHIDE-SOLO','Lyra');
 Object.assign(g,{activeHero:'Lyra',phase:'Hero Phase',round:1,hero:{x:0,y:0},adventureLog:[]});
 Object.assign(g.lyra,{x:0,y:0,hp:2,actions:3,conditions:['Protected'],stealth:false});
 g.levels.Lyra=1;g.xp.Lyra=0;
 const ids=['L052','L053','L054'];
 g.tiles=Object.fromEntries(ids.map((id,x)=>{
  const definition=LOCS.find(tile=>tile.id===id);
  if(!definition)throw Error(`Missing authored Location ${id}.`);
  return [`${x},0`,{...definition,edges:{W:x>0,E:x<2},enemies:[],visited:true,enc:false,revealed:true,revealResolved:true}];
 }));
 g.pool=g.pool.filter(tile=>!ids.includes(tile.id));
 const id='EQ094',equipment=equipmentById(id),stock=g.equipmentDecks[equipment.rarity];
 if(!heroInventory('Lyra').some(row=>row.id===id)){
  const index=stock.indexOf(id);
  if(index>=0)stock.splice(index,1);
  else if(!room||!removeInventoryEntry('Aldric','equipment:'+id))throw Error('Missing the stocked Dragonhide Cuirass.');
  addInventoryItem('Lyra',id,'equipment',1);
 }
 g.equipped.Lyra.Armor=null;
 const baseline=heroArmorValue('Lyra');
 equipInventoryItem('Lyra','equipment:'+id);
 if(g.equipped.Lyra.Armor!==id||heroArmorValue('Lyra')!==baseline+5)throw Error('Dragonhide Armor did not increase by the printed five.');
 const token='dragonhide-native-encounter';
 g.activeEncounter320={id:'EN035',token,origin:{x:2,y:0}};
 g.mechanics33621??={heroes:{}};
 g.mechanics33621.encounterSerial=1;
 const world=ascEnemyWorld1074;
 const foe=(id,key)=>({...encounterEnemy320(id),enemyUid1074:key,encounterToken:token});
 const firestarter=foe('E014','dragonhide-native-firestarter');
 const trappers=[foe('E012','dragonhide-native-trapper-1'),foe('E012','dragonhide-native-trapper-2')];
 g.tiles['2,0'].enemies=[firestarter,...trappers];
 world.apply(g,{type:'piece',kind:'Fire',key:'1,0',sourceId:'E014',sourceUid:firestarter.enemyUid1074,
  ability:'E014.FireBomb',entryDamage:2,activationDamage:2,damageType:'Fire',duration:'encounter'});
 for(const trapper of trappers)world.apply(g,{type:'piece',kind:'Snare',key:'1,0',sourceId:'E012',sourceUid:trapper.enemyUid1074,
  ability:'E012.SetSnare',entryDamage:2,consumeOnEntry:true,endMovement:true,duration:'encounter'});
 if(room){
  g.adventureStarted32723=true;
  g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:'Lyra',started:{Lyra:true},
   actions:{Lyra:3,Aldric:0},startSeqByHero:{Lyra:1,Aldric:0},passed:{Lyra:false,Aldric:false},activationSeq:1,seq:4};
 }
 render();
 const state=serializableGameState();if(room)state.adventureStarted32723=true;
 return state;
}
function dragonhideView(game){
 const lyra=game.lyra;
 return {hp:lyra.hp,x:lyra.x,armor:game.equipped.Lyra.Armor,protected:lyra.conditions.some(row=>(row.name||row)==='Protected'),
  scales:lyra.ancientScales1061?.encounter??null};
}
for(const online of [false,true])test(`EQ094 Dragonhide ${online?'hosted':'solo'} handles Fire, Protected and Ancient Scales through save restore`,async({browser},info)=>{
 test.setTimeout(40000);
 const contexts=await Promise.all(Array.from({length:online?2:1},()=>browser.newContext()));
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage())),room=`DRAGONHIDE${Date.now()}`,wire=[];
 const view=page=>page.evaluate(source=>(0,eval)('('+source+')')(g),dragonhideView.toString());
 try{
  await Promise.all([owner,peer].filter(Boolean).map(page=>open(page,wire)));
  const state=await owner.evaluate(seedDragonhide,online),saveFile=path.join(server.dir,room+'.json');
  if(peer){
   await fs.writeFile(saveFile,JSON.stringify({room,state}));await join(owner,room,'Lyra');await join(peer,room,'Aldric');
   await owner.evaluate(()=>ascRoomTurn33618.claim());
   await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Lyra');
  }
  const before={hp:2,x:0,armor:'EQ094',protected:true,scales:null};
  expect(await view(owner)).toEqual(before);
  await owner.evaluate(()=>moveLyra(1,0));
  const observable={hp:1,x:1,armor:'EQ094',protected:false};
  const after={...observable,scales:'Q013:1:1'};
  await expect.poll(()=>view(owner)).toEqual(after);
  if(peer){
   await expect.poll(()=>view(peer)).toMatchObject(observable);
   await expect.poll(async()=>dragonhideView(JSON.parse(await fs.readFile(saveFile,'utf8')).state.game)).toEqual(after);
   await owner.reload({waitUntil:'domcontentloaded'});await join(owner,room,'Lyra');
  }else{
   const saved=await owner.evaluate(()=>buildSaveFile('Dragonhide Ancient Scales'));
   await owner.reload({waitUntil:'domcontentloaded'});
   await owner.waitForFunction(()=>window.ascEnemyRuntime1074?.ready());
   await owner.evaluate(save=>applyLoadedSave(save),saved);
  }
  await expect.poll(()=>view(owner)).toEqual(after);
  await info.attach('Dragonhide before and restored',{contentType:'application/json',body:JSON.stringify({before,after,restored:await view(owner)})});
 }finally{await Promise.all(contexts.map(context=>context.close()))}
});
