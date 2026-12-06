'use strict';
const {test,expect}=require('@playwright/test');
const fs=require('node:fs'),net=require('node:net'),os=require('node:os'),path=require('node:path');
const {spawn}=require('node:child_process'),{once}=require('node:events');
let server;
test.beforeAll(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-night-sovereign-'));
 const listener=net.createServer().listen(0,'127.0.0.1');await once(listener,'listening');
 const port=listener.address().port,url=`http://127.0.0.1:${port}/`;
 await new Promise(resolve=>listener.close(resolve));
 const child=spawn(process.execPath,['server.js'],{cwd:path.join(__dirname,'../..'),
  env:{...process.env,NODE_OPTIONS:'--preserve-symlinks',PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let log='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',data=>{log=(log+data).slice(-10000)});
 server={dir,url,child};
 await expect.poll(async()=>{if(child.exitCode!==null)throw Error(log);try{return(await fetch(url+'health')).ok}catch{return false}},
  {timeout:15000}).toBe(true);
});
test.afterAll(async()=>{
 if(!server)return;
 const {child,dir}=server;
 if(child.exitCode===null&&child.signalCode===null){const ended=once(child,'exit');child.kill('SIGTERM');await ended}
 fs.rmSync(dir,{recursive:true,force:true});
});

function arena({room=false,bow=false,etch=false,trophy=false}={}){
 init('Q013',room?['Lyra','Aldric']:['Lyra']);lobbyClose();
 g.campaign.instanceId32537='night-sovereign-native';g.activeHero=g.turnHero='Lyra';g.round=2;g.phase='Hero Phase';
 g.xp.Lyra=13500;refreshHeroLevels();
 g.lyra.actions=2;g.lyra.x=0;g.lyra.y=0;g.lyra.conditions=[];
 g.hero.x=1;g.hero.y=0;
 const origin=g.tiles['0,0'],weapon=bow?'EQ045':'EQ038';
 origin.id='L001';origin.name='Melee Location';origin.edges={E:true};origin.visited=true;origin.enc=false;origin.revealed=true;
 const enemy=(name,hp,id='E001')=>({...encounterEnemy320(id),name,hp,maxHp:hp,armor:1,activatedRound:2});
 origin.enemies=[enemy('First guard',30),enemy('Second guard',30),enemy('Third guard',30)];
 g.tiles['1,0']={...structuredClone(origin),id:'L003',name:'Ranged Location',edges:{W:true},enemies:[enemy('Visible lookout',30),{...enemy('Concealed lookout',30),conditions:['Hidden']}]};
 g.equipped.Lyra={Weapon:weapon,Offhand:bow?null:'EQ044',Armor:null,Shield:null,Accessory:[]};
 if(etch){
  const foes=origin.enemies;origin.enemies=[];origin.facilities=['Enchanting Table'];g.gold=50;
  Object.assign(g.campaign,{downtime:true,day:2,professionMastery3280:{Enchanting:4},lastQuestOutcome:{quest:'Q013',day:1,outcome:'Completed'}});
  g.inventory.Lyra=[{key:'loot:LT069',id:'LT069',kind:'loot',qty:2},{key:'loot:LT064',id:'LT064',kind:'loot',qty:1}];
  const activity=ascDowntimeRules33622.act(g,'Lyra','Craft');
  if(activity.error)throw Error(activity.error);
  const target=ascDowntimeRules33622.craftState(g,'Lyra','CR183').targets?.find(row=>row.slot==='Weapon');
  if(!target)throw Error('The real Enchanting Table could not quote the worn Weapon.');
  const crafted=ascDowntimeRules33622.craft(g,'Lyra','CR183',{targetReference:target.reference});
  if(crafted.error)throw Error(crafted.error);
  origin.enemies=foes;g.campaign.downtime=false;delete g.campaign.lastQuestOutcome;
 }else{
  ascEquipmentInstances1061.storeEquipped(g,'Lyra','Weapon',0,{id:weapon,kind:'equipment',instanceId:'night-sovereign-native-weapon',key:`equipment:${weapon}`,qty:1});
 }
 for(const rarity of Object.keys(g.equipmentDecks))g.equipmentDecks[rarity]=g.equipmentDecks[rarity].filter(id=>id!==weapon&&id!=='EQ044');
 if(trophy){
  const stock=g.equipmentDecks.Uncommon;
  if(stock.filter(id=>id==='EQ101').length!==1)throw Error('Expected one physical Goblin Fang Talisman.');
  stock.splice(stock.indexOf('EQ101'),1);
  addInventoryItem('Lyra','EQ101','equipment',1);
  const talisman=g.inventory.Lyra.find(item=>item.id==='EQ101');
  equipInventoryItem('Lyra',talisman.key,talisman.instanceId);
  if(!ascEnemyWorld1074.goblinFangTalisman(g,'Lyra'))throw Error('The Goblin Fang Talisman did not equip.');
  origin.enemies=[enemy('Goblin-named Wolf',1,'E020'),enemy('Goblin Raider',1),enemy('Goblin Spearman',1,'E003')];
  g.tiles['1,0'].enemies=[];
  g.gold=40;
 }
 render();
 if(!room)return;
 g.adventureStarted32723=true;
 g.roomAuthority3300={version:'3.36.21',round:2,phase:'Hero Phase',turnHero:'Lyra',started:{Lyra:true,Aldric:false},
  actions:{Lyra:2,Aldric:0},startSeqByHero:{Lyra:1,Aldric:0},passed:{Lyra:false,Aldric:false},activationSeq:1,seq:4};
 const state=serializableGameState();state.adventureStarted32723=true;return state;
}
async function open(page){
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascLevel3360&&window.ascEnemyRuntime1074?.ready()&&window.ascNightSovereign1061&&window.ascQuestTransition33626?.ready());
}
async function join(page,code,hero){
 await page.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpFreshNewGame32529=false;mpConnect()},{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}
const control=page=>page.locator('#heroAbilities3360 [data-lv3360="16"]');
const read=page=>page.evaluate(()=>{
 const hitList=Object.fromEntries(Object.values(g.tiles).flatMap(tile=>tile.enemies||[]).map(enemy=>[enemy.name,enemy.hp]));
 return {used:ascNightSovereign1061.used(g),actions:g.lyra.actions,stealth:ascStatusRules33627.has(g.lyra,'Stealth'),
  hitList,receipt:g.nightSovereign1061||null,gold:g.gold,trophies:Object.values(g.trophyHunter1061?.defeats||{})};
});
async function chooseTargets(page,choices){
 const seen=[];
 const dialog=page.getByRole('dialog',{name:/^Night Sovereign — target/});
 for(const choice of choices){
  await expect(dialog).toBeVisible();
  seen.push(await dialog.innerText());
  await dialog.getByRole('button',{name:choice,exact:true}).click();
 }
 return seen;
}

test('Night Sovereign native solo cancels without use and then makes three free distinct melee Attacks',async({page})=>{
 await open(page);await page.evaluate(arena,{});
 await expect(control(page)).toBeEnabled();await control(page).click();
 const seen=await chooseTargets(page,['Cancel']);
 await expect.poll(()=>read(page)).toMatchObject({used:false,actions:2,hitList:{'First guard':30}});
 expect(seen[0]).not.toContain('Visible lookout');
 expect(seen[0]).not.toContain('Concealed lookout');
 await control(page).click();
 await chooseTargets(page,['First guard','Second guard','Third guard']);
 await expect.poll(()=>read(page)).toMatchObject({used:true,actions:2,stealth:false,
  hitList:{'First guard':22,'Second guard':22,'Third guard':22,'Visible lookout':30,'Concealed lookout':30}});
 await expect(control(page)).toBeDisabled();
});

for(const etch of [false,true])test(etch?'Night Sovereign native room adds the Rune to all three free Bow Attacks':
 'Night Sovereign native room uses the equipped Bow at range and keeps its exact receipt on rejoin',async({browser})=>{
 const ownerContext=await browser.newContext(),peerContext=await browser.newContext();
 try{
  const owner=await ownerContext.newPage(),peer=await peerContext.newPage(),requests=[],replies=[];
  owner.on('websocket',socket=>{
   socket.on('framesent',({payload})=>{const message=JSON.parse(String(payload));if(message.data?.op==='NIGHT_SOVEREIGN_1061')requests.push(message.data)});
   socket.on('framereceived',({payload})=>{const message=JSON.parse(String(payload));if(message.type.startsWith('MECHANICS_COMMAND_'))replies.push(message)});
  });
  await Promise.all([open(owner),open(peer)]);
  const state=await owner.evaluate(arena,{room:true,bow:true,etch}),code='SOVEREIGN'+Date.now(),file=path.join(server.dir,code+'.json');
  const instanceId=state.game.equippedInstances1061.Lyra.Weapon.instanceId;
  const hp=etch?{'First guard':21,'Second guard':21,'Third guard':30,'Visible lookout':20,'Concealed lookout':30}:
   {'First guard':30,'Second guard':30,'Third guard':30,'Visible lookout':21,'Concealed lookout':30};
  fs.writeFileSync(file,JSON.stringify({room:code,state}));
  await join(owner,code,'Lyra');await join(peer,code,'Aldric');
  await expect(control(owner)).toBeEnabled();await control(owner).click();
  const seen=await chooseTargets(owner,etch?['Visible lookout','First guard','Second guard']:['Visible lookout','Finish and activate']);
  await expect.poll(()=>replies.find(reply=>requests.some(request=>request.id===reply.data.id))?.type).toBe('MECHANICS_COMMAND_ACK');
  expect(seen[0]).toContain('Visible lookout');expect(seen[0]).not.toContain('Concealed lookout');
  expect(requests[0].weapon).toEqual({id:'EQ045',instanceId});
  await expect.poll(()=>read(peer)).toMatchObject({used:true,actions:2,stealth:false,
   hitList:hp,receipt:{weapon:requests[0].weapon}});
  const attacks=JSON.parse(fs.readFileSync(file,'utf8')).state.game.nightSovereign1061.attacks;
  expect(attacks).toHaveLength(etch?3:1);
  expect(attacks[0]).toMatchObject({weaponId:'EQ045',ranged:true});
  if(etch)expect(attacks.map(hit=>[hit.etched,hit.weaponInstanceId])).toEqual(Array.from({length:3},()=>[true,instanceId]));
  await owner.reload({waitUntil:'domcontentloaded'});await join(owner,code,'Lyra');
  await expect.poll(()=>read(owner)).toMatchObject({used:true,actions:2,hitList:hp});
  await expect(control(owner)).toBeDisabled();
 }finally{await Promise.all([ownerContext.close(),peerContext.close()])}
});


test('Night Sovereign native room pays Trophy Hunter once for two Goblin defeats after a Wolf',async({browser})=>{
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try{
  const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
  await Promise.all([open(owner),open(peer)]);
  const state=await owner.evaluate(arena,{room:true,trophy:true}),code='TROPHYSOVEREIGN'+Date.now();
  const file=path.join(server.dir,code+'.json');
  fs.writeFileSync(file,JSON.stringify({room:code,state}));
  await join(owner,code,'Lyra');await join(peer,code,'Aldric');
  const before=await read(peer);
  expect(before).toMatchObject({gold:40,trophies:[],hitList:{'Goblin-named Wolf':1,'Goblin Raider':1,'Goblin Spearman':1}});
  await expect(control(owner)).toBeEnabled();await control(owner).click();
  const seen=await chooseTargets(owner,['Goblin-named Wolf','Goblin Raider','Goblin Spearman']);
  await expect.poll(()=>read(peer)).toMatchObject({used:true,actions:2,gold:45,trophies:[{hero:'Lyra'}]});
  const after=await read(peer);
  expect(after.hitList).toEqual({});
  expect(after.receipt.attacks).toHaveLength(3);
  expect(after.trophies).toEqual([{hero:'Lyra',enemyId:after.receipt.attacks[1].enemyId}]);
  expect(seen).toHaveLength(3);
  const persisted=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  expect(persisted.gold).toBe(45);
  expect(Object.values(persisted.trophyHunter1061.defeats)).toEqual(after.trophies);
  await owner.reload({waitUntil:'domcontentloaded'});await join(owner,code,'Lyra');
  await expect.poll(()=>read(owner)).toMatchObject({gold:45,trophies:after.trophies,hitList:{}});
  await expect(control(owner)).toBeDisabled();
 }finally{await Promise.all(contexts.map(context=>context.close()))}
});
