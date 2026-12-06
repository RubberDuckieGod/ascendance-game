'use strict';
const {test,expect}=require('@playwright/test');
const fs=require('node:fs'),net=require('node:net'),os=require('node:os'),path=require('node:path');
const {spawn}=require('node:child_process'),{once}=require('node:events');
let server;
test.beforeAll(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-native-explosive-crossbow-'));
 const listener=net.createServer().listen(0,'127.0.0.1');await once(listener,'listening');
 const port=listener.address().port,url=`http://127.0.0.1:${port}/`;
 await new Promise(resolve=>listener.close(resolve));
 const child=spawn(process.execPath,['--preserve-symlinks','server.js'],{cwd:path.join(__dirname,'../..'),env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let log='';for(const stream of [child.stdout,child.stderr])stream.on('data',data=>{log=(log+data).slice(-10000)});
 server={dir,url,child,log:()=>log};
 await expect.poll(async()=>{if(child.exitCode!==null)throw Error(log);try{return(await fetch(url+'health')).ok}catch{return false}},{timeout:15000}).toBe(true);
});
test.afterEach(async({},info)=>{if(info.status!=='passed'&&server){const artifact=info.outputPath('server.log');fs.writeFileSync(artifact,server.log());await info.attach('server-log',{path:artifact,contentType:'text/plain'});}});
test.afterAll(async()=>{
 if(!server)return;
 const {child,dir}=server;
 if(child.exitCode===null&&child.signalCode===null){const ended=once(child,'exit');child.kill('SIGTERM');await ended}
 fs.rmSync(dir,{recursive:true,force:true});
});

let answer='1';
async function open(page){
 page.removeAllListeners('dialog');
 page.on('dialog',dialog=>dialog.type()==='prompt'&&answer!==null?dialog.accept(answer):dialog.dismiss());
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascEnemyHeroAttack1074?.crossbowCopy&&window.ascQuestTransition33626?.ready());
}
function arena({online=false,hero='Aldric',weapon='EQ057',unloaded=false,etched=false,ember=false,actions=3}={}){
 init('Q003',online?[hero,'Lyra']:[hero]);lobbyClose();
 g.campaign.instanceId32537='explosive-crossbow-native';
 g.activeHero=g.turnHero=hero;g.round=1;g.phase='Hero Phase';
 const origin=g.tiles['0,0'];
 origin.edges={E:1};origin.visited=true;origin.enc=false;
 const foe=(name,hp=30)=>({...encounterEnemy320('E001'),name,hp,maxHp:hp,armor:0});
 const tile=(name,edges,enemies)=>({...structuredClone(origin),id:'L001',name,edges,visited:true,revealed:true,enemies});
 g.tiles['1,0']=tile('Target Location',{W:1,E:1},[foe('Selected Enemy'),foe('Nearby Enemy'),foe('Frail Enemy',2)]);
 g.tiles['2,0']=tile('Other Location',{W:1},[foe('Other Location Enemy')]);
 g.equipped[hero]={Weapon:weapon,Armor:null,Shield:null,Offhand:null,Accessory:[]};
 if(etched){
  Object.assign(g.campaign,{downtime:true,day:2,professionMastery3280:{Enchanting:4},lastQuestOutcome:{quest:'Q003',day:1,outcome:'Completed'}});
  origin.facilities=['Enchanting Table'];g.gold=50;
  g.inventory[hero]=[{key:'loot:LT069',kind:'loot',id:'LT069',qty:2},{key:'loot:LT064',kind:'loot',id:'LT064',qty:1}];
  const activity=ascDowntimeRules33622.act(g,hero,'Craft');if(activity.error)throw Error(activity.error);
  const plan=ascDowntimeRules33622.craftState(g,hero,'CR183');
  const target=plan.targets?.find(row=>row.slot==='Weapon');
  if(!target)throw Error(JSON.stringify(plan));
  const crafted=ascDowntimeRules33622.craft(g,hero,'CR183',{targetReference:target.reference});
  if(crafted.error)throw Error(crafted.error);
  g.campaign.downtime=false;delete g.campaign.lastQuestOutcome;
 }
 for(const rarity of Object.keys(g.equipmentDecks))g.equipmentDecks[rarity]=g.equipmentDecks[rarity].filter(id=>id!==weapon);
 const body=ascStatusRules33627.body(g,hero);body.actions=actions;
 if(ember){
  const index=g.lootDeck.indexOf('LT147');
  if(index<0)throw Error('Missing the physical Dragonfire Ember.');
  g.lootDeck.splice(index,1);
  addInventoryItem(hero,'LT147','loot',1);
 }
 if(unloaded)g.explosiveCrossbow1061={EQ057:true};
 if(hero==='Malachar'){
  const cards=[...body.hand,...body.deck],spell=cards.find(card=>card.id==='H011-001');
  if(!spell?.uid)throw Error('Fire Bolt card missing');
  body.hand=[spell];body.deck=cards.filter(card=>card.uid!==spell.uid);
 }
 if(!online){render();return}
 g.adventureStarted32723=true;
 g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:hero,started:{[hero]:true,Lyra:false},
  actions:{[hero]:actions,Lyra:0},startSeqByHero:{[hero]:1,Lyra:0},passed:{[hero]:false,Lyra:false},activationSeq:1,seq:4};
 const state=serializableGameState();state.adventureStarted32723=true;return state;
}
async function join(page,code,hero){
 await page.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpFreshNewGame32529=false;mpConnect()},{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1',null,{timeout:17000});
}
function observe(game,hero='Aldric'){
 const foes=name=>game.tiles['1,0'].enemies.find(enemy=>enemy.name===name);
 const physical=game.equippedInstances1061?.[hero]?.Weapon;
 const loadKey=physical?.id==='EQ057'?'copy:'+physical.instanceId:'EQ057';
 return {hp:foes('Selected Enemy')?.hp,neighbor:foes('Nearby Enemy')?.hp,fire:foes('Nearby Enemy')?.enemyState1074?.fireSinceActivation===true,
  frail:foes('Frail Enemy')?.hp??0,other:game.tiles['2,0'].enemies[0].hp,
  actions:hero==='Aldric'?game.actions:game.heroRuntimeStates[hero].actions,unloaded:game.explosiveCrossbow1061?.[loadKey]===true};
}
const read=(page,hero='Aldric')=>page.evaluate(({hero,code})=>(0,eval)('('+code+')')(g,hero),{hero,code:observe.toString()});
const bolt=page=>page.getByRole('button',{name:'Explosive Bolt · 1 Action',exact:true});
const reload=page=>page.getByRole('button',{name:'Reload Explosive Crossbow · 1 Action',exact:true});
const attack=page=>page.locator('#attack').evaluate(button=>button.click());
test('EQ057 native solo keeps ordinary Attack separate, cancels freely, splashes only its target Location and requires paid Reload',async({page})=>{
 await open(page);await page.evaluate(arena,{});
 answer='1';await attack(page);
 const ordinary=await read(page);
 expect(ordinary).toMatchObject({actions:2,neighbor:30,frail:2,fire:false,other:30,unloaded:false});
 answer=null;await bolt(page).click();
 expect(await read(page)).toEqual(ordinary);
 answer='1';await bolt(page).click();
 const fired=await read(page);
 expect(fired).toMatchObject({actions:1,neighbor:28,frail:0,other:30,fire:true,unloaded:true});
 expect(30-ordinary.hp).toBe(ordinary.hp-fired.hp);
 await attack(page);
 expect(await read(page)).toEqual(fired);
 await reload(page).click();
 expect(await read(page)).toMatchObject({actions:0,unloaded:false,neighbor:28});
});
test('EQ057 native solo unloaded crossbow still permits the held Fire Bolt Spell without equipment splash',async({page})=>{
 answer='1';await open(page);await page.evaluate(arena,{hero:'Malachar',unloaded:true});
 await page.locator('#runtimeHeroHand').getByRole('button',{name:/Fire Bolt/}).first().evaluate(card=>card.click());
 await expect.poll(()=>read(page,'Malachar')).toMatchObject({actions:2,neighbor:30,frail:2,other:30,unloaded:true});
 expect((await read(page,'Malachar')).hp).toBeLessThan(30);
});
test('EQ057 native Bolt splashes when protection absorbs the whole primary hit',async({page})=>{
 answer='1';await open(page);await page.evaluate(arena,{});
 await page.evaluate(()=>{
  const target=g.tiles['1,0'].enemies[0];
  target.armor=99;
  target.conditions=['Protected'];
  render();
 });
 await bolt(page).click();
 await expect.poll(()=>read(page)).toMatchObject({hp:30,actions:2,neighbor:28,frail:0,other:30,unloaded:true});
});
for(const [etched,ember] of [[false,false],[true,false],[true,true]])test(ember?'CR183 and LT147 stack on the same paid Explosive Bolt and leave its splash at two':etched?'EQ057 etched Explosive Bolt adds one primary damage, keeps two-point splash, and waits for Reload':
 'EQ057 authenticated Bolt and Reload commit exact target damage and load state through rejoin',async({browser})=>{
 test.setTimeout(65000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try{
  answer='1';const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage())),commands=[],responses=[];
  owner.on('websocket',socket=>{
   socket.on('framesent',({payload})=>{const m=JSON.parse(String(payload));if(m.type==='COMBAT_COMMAND')commands.push(m.data);});
   socket.on('framereceived',({payload})=>{const m=JSON.parse(String(payload));if(/^COMBAT_COMMAND_(?:ACK|REJECTED)$/.test(m.type))responses.push(m);});
  });
  await Promise.all([open(owner),open(peer)]);
  const state=await owner.evaluate(arena,{online:true,etched,ember}),code='EXPLOSIVECROSSBOW'+Date.now(),file=path.join(server.dir,code+'.json');
  const physicalId=state.game.equippedInstances1061?.Aldric?.Weapon?.instanceId;
  fs.writeFileSync(file,JSON.stringify({room:code,state}));
  await join(owner,code,'Aldric');await join(peer,code,'Lyra');
  await bolt(owner).click();
  await expect.poll(()=>read(peer)).toMatchObject({actions:2,neighbor:28,frail:0,other:30,fire:true,unloaded:true});
  const fired=await read(peer);
  expect(fired.hp).toBeLessThan(30);
  expect(commands.flatMap(command=>command.enemyEvents1074).filter(event=>event.attack?.explosiveBolt1061)).toHaveLength(1);
  expect(observe(JSON.parse(fs.readFileSync(file,'utf8')).state.game)).toEqual(fired);
  await open(owner);await join(owner,code,'Aldric');
  expect(await read(owner)).toEqual(fired);
  await owner.evaluate(()=>{if(ascRoomTurn33618.turnHero()!=='Aldric')ascRoomTurn33618.claim()});
  await owner.waitForFunction(()=>ascRoomTurn33618.turnHero()==='Aldric',null,{timeout:15000});
  await attack(owner);
  expect(await read(owner)).toEqual(fired);
  const shot=commands.find(command=>command.enemyEvents1074.some(event=>event.attack?.explosiveBolt1061));
  const primary=shot.enemyEvents1074.find(event=>event.attack?.explosiveBolt1061);
  expect(primary.attack.etchedWeapon1061).toEqual(etched?{weaponId:'EQ057',instanceId:physicalId,slot:'Weapon'}:undefined);
  expect(primary.afterDamage).toBe(primary.incoming+Number(etched)+Number(ember));
  expect(primary.attack.dragonfireEmber1061).toBe(ember||undefined);
  if(ember){
   const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
   expect(saved.dragonfireEmber1061.Aldric).toMatchObject({round:1,eventId:primary.attack.eventId});
  }
  expect(fired.hp).toBe(30-primary.afterDamage);
  expect(shot.enemyEvents1074.filter(event=>event.attack?.etchedWeapon1061)).toHaveLength(Number(etched));
  await owner.evaluate(command=>mpSend('COMBAT_COMMAND',{
   ...command,id:command.id+'-repeat',changes:[],
   enemyEvents1074:command.enemyEvents1074.map(event=>({...event,attack:{...event.attack,eventId:event.attack.eventId+'-repeat'}})),
  }),shot);
  await expect.poll(()=>responses.find(response=>response.data.id===shot.id+'-repeat')).toMatchObject({type:'COMBAT_COMMAND_REJECTED'});
  expect(await read(peer)).toEqual(fired);
  await reload(owner).click({timeout:8000});
  await expect.poll(()=>read(peer)).toMatchObject({actions:1,unloaded:false,neighbor:28});
  await bolt(owner).click();
  await expect.poll(()=>read(peer)).toMatchObject({actions:0,unloaded:true,neighbor:26,other:30});
  expect(observe(JSON.parse(fs.readFileSync(file,'utf8')).state.game)).toEqual(await read(peer));
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

test('EQ057 and LT147 share one paid last Action without increasing the Bolt splash',async({browser})=>{
 test.setTimeout(65000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try{
  answer='1';
  const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage())),events=[];
  owner.on('websocket',socket=>socket.on('framesent',({payload})=>{
   const message=JSON.parse(String(payload));
   if(message.type==='COMBAT_COMMAND')events.push(...message.data.enemyEvents1074);
  }));
  await Promise.all([open(owner),open(peer)]);
  const state=await owner.evaluate(arena,{online:true,ember:true,actions:1}),code='EMBERBOLT'+Date.now();
  const file=path.join(server.dir,code+'.json');
  fs.writeFileSync(file,JSON.stringify({room:code,state}));
  await join(owner,code,'Aldric');await join(peer,code,'Lyra');
  await bolt(owner).click();
  await expect.poll(()=>read(peer)).toMatchObject({actions:0,neighbor:28,frail:0,other:30,fire:true,unloaded:true});
  const shot=events.filter(event=>event.attack?.explosiveBolt1061);
  expect(shot).toHaveLength(1);
  expect(shot[0].attack.dragonfireEmber1061).toBe(true);
  const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  expect(saved.dragonfireEmber1061.Aldric).toMatchObject({round:1,eventId:shot[0].attack.eventId});
  expect(shot[0].afterDamage).toBe(shot[0].incoming+1);
  expect(observe(saved).hp).toBe(30-shot[0].afterDamage);
  await open(owner);await join(owner,code,'Aldric');
  expect(await read(owner)).toEqual(observe(saved));
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});
