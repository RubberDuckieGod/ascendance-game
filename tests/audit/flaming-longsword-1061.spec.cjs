'use strict';
const {test,expect}=require('@playwright/test');
const {cardTargetDialog}=require('./legacy-hand-choices.cjs');
const fs=require('node:fs/promises');
const net=require('node:net');
const os=require('node:os');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {once}=require('node:events');

const names=['Three-damage Raider','First four-damage Raider','Second four-damage Raider'];
let server;
test.beforeAll(async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-flaming-longsword-'));
 const listener=net.createServer().listen(0,'127.0.0.1');
 await once(listener,'listening');
 const {port}=listener.address();
 await new Promise(resolve=>listener.close(resolve));
 const url=`http://127.0.0.1:${port}/`;
 const child=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'../..'),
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
 const selections=[];
 page.on('dialog',dialog=>{
  if(dialog.message().startsWith('Choose target:')&&selections.length){
   const choice=selections.shift();
   return choice===null?dialog.dismiss():dialog.accept(String(choice));
  }
  return dialog.dismiss();
 });
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascQuestTransition33626?.ready());
 return selections;
}

async function seed(page,{room=false,nextEncounter=false,etched=false}={}){
 return page.evaluate(({room,nextEncounter,names,etched})=>{
  init('Q003',room?['Aldric','Lyra']:['Aldric']);
  lobbySetMultiplayerControls('local','FLAMINGSWORDFIXTURE','Aldric');lobbyClose();
  g.campaign.instanceId32537='flaming-longsword-native';
  g.activeHero=g.turnHero='Aldric';g.round=3;g.phase='Hero Phase';g.actions=3;g.adventureLog=[];
  g.hero={x:0,y:0};g.conditions=[];g.attackOnlyActions=0;
  g.equipped.Aldric={Weapon:'EQ006',Armor:null,Shield:null,Offhand:null,Accessory:[]};
  g.equipmentDecks.Epic=g.equipmentDecks.Epic.filter(id=>id!=='EQ006');
  if(room){
   const strikes=g.heroHand.filter(card=>card.id==='H001-002');
   if(!strikes.length){
    const index=g.heroDeck.findIndex(card=>card.id==='H001-002');
    if(index<0)throw Error('The starting deck needs Longsword Strike.');
    g.heroHand.push(g.heroDeck.splice(index,1)[0]);
   }else if(strikes.length>1){
    const extras=new Set(strikes.slice(1));
    g.heroHand=g.heroHand.filter(card=>!extras.has(card));
    g.heroDeck.push(...extras);
   }
  }
  const token='ACTUAL-FLAMING-FIRST-ENCOUNTER';
  g.activeEncounter320={id:'EN001',name:'Goblin Roadblock',token,severity:1,origin:{x:0,y:0}};
  const enemy=(name,hp,armor)=>({...encounterEnemy320('E001'),name,hp,max:hp,maxHp:hp,armor,encounterToken:token});
  const origin=g.tiles['0,0'];
  Object.assign(origin,{edges:nextEncounter?{E:1}:{},enc:false,revealResolved:true,visited:true,
   enemies:nextEncounter?[enemy('First encounter Raider',9,1)]:names.map((name,index)=>enemy(name,20,index===0?2:1))});
  if(nextEncounter){
   const clearing=structuredClone(LOCS.find(tile=>tile.id==='L003'));
   g.tiles['1,0']={...clearing,edges:{W:1},enc:true,revealResolved:true,revealed:true,visited:false,enemies:[]};
   const roadblock=ENCS.find(card=>card.id==='EN001');
   g.encDeck=[{...structuredClone(roadblock),fixedSeverity:1}];g.encDiscard=[];
  }
  if(room){
   const ember=g.lootDeck.indexOf('LT147');
   if(ember>=0)g.lootDeck.splice(ember,1);
   addInventoryItem('Aldric','LT147','loot',1);
  }
  const orbIndex=g.lootDeck.indexOf('LT150');
  if(orbIndex>=0)g.lootDeck.splice(orbIndex,1);
  addInventoryItem('Aldric','LT150','loot',1);
  if(etched){
   const enemies=origin.enemies;origin.enemies=[];origin.facilities=['Enchanting Table'];
   g.gold=50;
   Object.assign(g.campaign,{downtime:true,day:2,lastQuestOutcome:{quest:'Q003',day:1,outcome:'Completed'},
    professionMastery3280:{Enchanting:4},afterQuestExplore32920:{active:false}});
   for(const [id,qty] of [['LT069',2],['LT064',1]]){
    for(let copy=0;copy<qty;copy++){
     const index=g.lootDeck.indexOf(id);
     if(index<0)throw Error('Expected one available physical etching ingredient '+id);
     g.lootDeck.splice(index,1);
    }
    addInventoryItem('Aldric',id,'loot',qty);
   }
   if(ascDowntimeRules33622.act(g,'Aldric','Craft').error)throw Error('Expected an actual Craft activity.');
   const {targets}=ascDowntimeRules33622.craftState(g,'Aldric','CR183');
   const order=ascDowntimeRules33622.craft(g,'Aldric','CR183',{targetReference:targets.find(target=>target.slot==='Weapon')?.reference});
   if(order.error||ascEquipmentInstances1061.weaponEtchingDamage(g,'Aldric','EQ006')!==1)throw Error(order.error||'Expected the actual etched Sword.');
   origin.enemies=enemies;
   g.campaign.downtime=false;delete g.campaign.lastQuestOutcome;
  }
  render();
  if(!room)return;
  g.adventureStarted32723=true;
  g.roomAuthority3300={version:'3.36.21',round:3,phase:'Hero Phase',turnHero:'Aldric',started:{Aldric:true,Lyra:false},
   actions:{Aldric:3,Lyra:0},startSeqByHero:{Aldric:1,Lyra:0},passed:{Aldric:false,Lyra:false},activationSeq:1,seq:4};
  const state=serializableGameState();state.adventureStarted32723=true;return state;
 },{room,nextEncounter,names,etched});
}

function view(game){
 const conditions=enemy=>(enemy.conditions||[]).map(condition=>typeof condition==='string'?condition:condition.name);
 return {round:game.round,actions:game.actions,turn:game.roomAuthority3300?.startSeqByHero?.Aldric||null,
  extra:game.extraTurns33621?.active?.Aldric??null,encounter:game.activeEncounter320?.token??null,
  enemies:Object.fromEntries(Object.values(game.tiles).flatMap(tile=>tile.enemies||[]).map(enemy=>[
   enemy.name,{hp:enemy.hp,burning:conditions(enemy).includes('Burning'),fire:enemy.enemyState1074?.fireSinceActivation===true}
  ]))};
}
const read=page=>page.evaluate(code=>(0,eval)(`(${code})`)(g),view.toString());
const orb=page=>page.getByRole('button',{name:'End turn / Orb of Ages',exact:true});
async function attack(page,selections,pick){
 if(pick!==undefined)selections.push(pick);
 const button=page.locator('#attack');
 await expect(button).toBeEnabled();
 await button.click();
}

async function join(page,code,hero){
 await page.evaluate(({code,hero})=>{
  lobbySetMultiplayerControls('remote',code,hero);mpFreshNewGame32529=false;mpConnect();
 },{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}

test('EQ006 solo adds one Fire hit per turn and checks Ignite against the Attack damage alone',async({page})=>{
 const selections=await open(page);await seed(page);
 const start=await read(page);
 expect(start).toMatchObject({round:3,actions:3,encounter:'ACTUAL-FLAMING-FIRST-ENCOUNTER'});
 await attack(page,selections,null);
 expect(await read(page)).toEqual(start);

 await attack(page,selections,1);
 await expect.poll(()=>read(page)).toMatchObject({actions:2,enemies:{[names[0]]:{hp:16,burning:false,fire:true}}});
 await attack(page,selections,2);
 await expect.poll(()=>read(page)).toMatchObject({actions:1,enemies:{[names[1]]:{hp:16,burning:true}}});

 await orb(page).click();
 await expect.poll(()=>read(page)).toMatchObject({round:3,actions:3,extra:'LT150'});
 await attack(page,selections,3);
 await expect.poll(()=>read(page)).toMatchObject({round:3,actions:2,enemies:{[names[2]]:{hp:15,burning:false,fire:true}}});
 await attack(page,selections,1);
 await expect.poll(()=>read(page)).toMatchObject({actions:1,enemies:{[names[0]]:{hp:13,burning:false}}});
});

test('EQ006 solo can Ignite again after entering and resolving a distinct real Travel Encounter',async({page})=>{
 const selections=await open(page);await seed(page,{nextEncounter:true});
 await attack(page,selections);
 await expect.poll(()=>read(page)).toMatchObject({actions:2,enemies:{'First encounter Raider':{hp:4,burning:true,fire:true}}});
 await attack(page,selections);
 await expect.poll(async()=>Object.keys((await read(page)).enemies)).toEqual([]);
 expect((await read(page)).actions).toBe(1);

 await orb(page).click();
 await expect.poll(()=>read(page)).toMatchObject({round:3,actions:3,extra:'LT150'});
 await page.locator('#board .tile[data-key="1,0"] .tname').click();
 await page.waitForFunction(()=>pEnc?.card?.id==='EN001');
 await page.locator('#resolveEnc').click();
 await expect.poll(()=>read(page)).toMatchObject({actions:2,enemies:{'Goblin Raider':{hp:6,burning:false}}});
 const encounter=(await read(page)).encounter;
 expect(encounter).toBeTruthy();
 expect(encounter).not.toBe('ACTUAL-FLAMING-FIRST-ENCOUNTER');
 await attack(page,selections);
 await expect.poll(()=>read(page)).toMatchObject({encounter,actions:1,enemies:{'Goblin Raider':{hp:1,burning:true,fire:true}}});
});

for(const etched of [false,true])test(etched?'CR183 and EQ006 room commit the etched Ignite threshold, separate riders and repeated full-strength attacks':
 'EQ006 and LT147 room commit both riders, rejoin, and keep their different limits in an extra turn',async({browser})=>{
 test.setTimeout(65000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try{
  const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
  const commands=[],packets=[];
  owner.on('websocket',socket=>{
   socket.on('framesent',({payload})=>{const packet=JSON.parse(String(payload));if(packet.type==='COMBAT_COMMAND')commands.push(packet.data)});
   socket.on('framereceived',({payload})=>{const packet=JSON.parse(String(payload));if(/^COMBAT_COMMAND_(ACK|REJECTED)$/.test(packet.type))packets.push(packet)});
  });
  const [selections]=await Promise.all([open(owner),open(peer)]);
  const state=await seed(owner,{room:true,etched}),code='FLAMINGSWORD'+Date.now(),file=path.join(server.dir,code+'.json');
  await fs.writeFile(file,JSON.stringify({room:code,state}));
  await join(owner,code,'Aldric');await join(peer,code,'Lyra');

  await attack(owner,selections,1);
  await expect.poll(()=>read(peer)).toMatchObject({actions:2,turn:1,enemies:{[names[0]]:{hp:etched?14:15,burning:etched,fire:true}}});
  await owner.locator('#hand').getByRole('button',{name:/Longsword Strike/}).click();
  await cardTargetDialog(owner,'Longsword Strike').getByRole('button',{name:new RegExp(names[1])}).click();
  await expect.poll(()=>read(peer)).toMatchObject({actions:1,turn:1,enemies:{[names[1]]:{hp:etched?15:16,burning:!etched}}});
  await owner.reload({waitUntil:'domcontentloaded'});
  await join(owner,code,'Aldric');
  await expect.poll(()=>read(owner)).toEqual(await read(peer));

  await owner.evaluate(()=>{if(ascRoomTurn33618.state()?.turnHero!=='Aldric')ascRoomTurn33618.claim()});
  await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  await orb(owner).click();
  await expect.poll(()=>read(peer)).toMatchObject({actions:3,turn:2,round:3,extra:'LT150'});
  await attack(owner,selections,3);
  await expect.poll(()=>read(peer)).toMatchObject({actions:2,turn:2,round:3,enemies:{[names[2]]:{hp:etched?14:15,burning:false,fire:true}}});
  await attack(owner,selections,1);
  await expect.poll(()=>read(peer)).toMatchObject({actions:1,turn:2,enemies:{[names[0]]:{hp:etched?10:12,burning:etched}}});

  const attacks=commands.filter(command=>command.enemyEvents1074?.some(event=>event.attack?.isAttack));
  expect(attacks).toHaveLength(4);
  expect(attacks.map(command=>command.enemyEvents1074[0].attack.dragonfireEmber1061===true)).toEqual([true,false,false,false]);
  expect(attacks[1].enemyEvents1074[0].attack).toMatchObject({equipmentCard1061:'H001-002',equipmentCardUid1061:expect.any(String),weaponAttack:true});
  if(etched){
   const proof=attacks.map(command=>command.enemyEvents1074[0].attack.etchedWeapon1061);
   expect(proof).toHaveLength(4);
   for(const row of proof)expect(row).toMatchObject({weaponId:'EQ006',instanceId:proof[0].instanceId});
  }
  for(const command of attacks)
   await expect.poll(()=>packets.find(packet=>packet.data.id===command.id)?.type).toBe('COMBAT_COMMAND_ACK');
  const saved=view(JSON.parse(await fs.readFile(file,'utf8')).state.game);
  expect(saved).toEqual(await read(peer));
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});
