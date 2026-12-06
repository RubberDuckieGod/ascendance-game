'use strict';
const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises'),net=require('node:net'),os=require('node:os'),path=require('node:path');
const {spawn}=require('node:child_process'),{once}=require('node:events');

let server;
test.beforeAll(async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-bear-hide-padding-'));
 const listener=net.createServer().listen(0,'127.0.0.1');
 await once(listener,'listening');
 const port=listener.address().port,url=`http://127.0.0.1:${port}/`;
 await new Promise(resolve=>listener.close(resolve));
 const child=spawn(process.execPath,['server.js'],{cwd:path.join(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let logs='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',chunk=>logs=(logs+chunk).slice(-9000));
 server={url,dir,child};
 await expect.poll(async()=>{
  if(child.exitCode!==null)throw Error(logs);
  try{return(await fetch(url+'health')).ok}catch{return false}
 },{timeout:15000}).toBe(true);
});
test.afterAll(async()=>{
 if(!server)return;
 const {dir,child}=server;
 if(child.exitCode===null){const done=once(child,'exit');child.kill('SIGTERM');await done}
 await fs.rm(dir,{recursive:true,force:true});
});

async function open(page){
 page.removeAllListeners('dialog');
 page.on('dialog',dialog=>dialog.dismiss());
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascBearHidePadding1061);
}
async function join(page,room,hero){
 await page.evaluate(({room,hero})=>{lobbySetMultiplayerControls('remote',room,hero);mpFreshNewGame32529=false;mpConnect();},{room,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1',null,{timeout:15000});
}
async function pass(page,hero){
 await page.evaluate(()=>ascRoomTurn33618.claim());
 await page.waitForFunction(hero=>ascRoomTurn33618.state()?.turnHero===hero,hero);
 await page.evaluate(()=>ascRoomTurn33618.end());
}

function setup(){
 init('Q003',['Aldric','Lyra']);lobbyClose();
 const site=g.tiles['0,0'];
 Object.assign(site,{facilities:['Workbench'],revealed:true,visited:true,enemies:[]});
 g.tiles={'0,0':site};
 Object.assign(g.campaign,{instanceId32537:'native-bear-hide-padding',downtime:true,day:2,
  lastQuestOutcome:{quest:'Q003',day:1,outcome:'Completed'},professionMastery3280:{Blacksmithing:4},
  defeatedEnemyNames:['Cave Bear'],afterQuestExplore32920:{active:false}});
 for(const id of ['LT082','LT088','LT053']){
  const index=g.lootDeck.indexOf(id);
  if(index<0)throw Error('Expected one stocked '+id+'.');
  g.lootDeck.splice(index,1);
  addInventoryItem('Aldric',id,'loot',1);
 }
 if(!g.equipmentDecks.Uncommon.includes('EQ091'))throw Error('Expected the stocked Iron Plate.');
 g.equipmentDecks.Uncommon.splice(g.equipmentDecks.Uncommon.indexOf('EQ091'),1);
 g.equipped.Aldric={Weapon:'EQ002',Armor:'EQ091',Shield:null,Offhand:null,Accessory:[]};
 Object.assign(g,{gold:35,round:1,hp:heroMaxHp('Aldric'),actions:3,hero:{x:0,y:0},conditions:[],activeHero:'Aldric',phase:'Hero Phase'});
 for(const field of ['heroHand','heroDeck','heroDiscard'])g[field]=g[field].filter(card=>!['Brace','Raise Shield','Interpose'].includes(card.name));
 lobbySetMultiplayerControls('local','LOCAL-PADDING','Aldric');
 if(ascDowntimeRules33622.act(g,'Aldric','Craft').error)throw Error('The native fixture needs Craft.');
 render();
}
function read(state=g){
 return {hp:state.hp,round:state.round,gold:state.gold,actions:state.actions,discard:state.lootDiscard,
  armor:state.equippedInstances1061?.Aldric?.Armor||null,padding:state.bearHidePadding1061||null,
  attacks:state.adventureLog.filter(line=>typeof line==='string'&&line.startsWith('ENEMY ATTACK —')),
  pads:state.adventureLog.filter(line=>typeof line==='string'&&line.includes('Bear-Hide Armor Padding:')&&line.includes('prevents'))};
}
function stageBattle(){
 const state=serializableGameState(),game=state.game;
 const forest=structuredClone(LOCS.find(tile=>tile.id==='L001'));
 const attackers=['E001','E001','E002'].map(id=>encounterEnemy320(id));
 game.campaign.downtime=false;delete game.campaign.lastQuestOutcome;
 game.tiles={'0,0':{...forest,edges:{},revealed:true,visited:true,revealResolved:true,enc:false,enemies:attackers},
  '3,0':{...forest,edges:{},revealed:true,visited:true,revealResolved:true,enc:false,enemies:[]}};
 Object.assign(game.lyra,{x:3,y:0,actions:3});
 game.adventureLog=[];game.adventureStarted32723=state.adventureStarted32723=true;
 return state;
}

test('Bear-Hide Padding mounts the paid physical Armor and reduces only the first melee hit of the authenticated Enemy Round',async({browser},info)=>{
 test.setTimeout(75000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 try{
  await Promise.all([open(owner),open(peer)]);await owner.evaluate(setup);
  await owner.locator('#inventoryBtn').click();await owner.locator('#invTabCrafting').click();
  await owner.locator('#craftSearch').fill('CR181');
  const recipe=owner.locator('.craftRecipe').filter({hasText:'CR181'});
  await recipe.getByLabel('Armor to pad').selectOption({label:'Iron Plate · Armor'});
  await recipe.getByRole('button',{name:'Craft and install',exact:true}).click();
  const paid=await owner.evaluate(read);
  expect(paid).toMatchObject({gold:0,actions:3,discard:['LT082','LT088','LT053'],armor:{id:'EQ091',attachment:{id:'CR181'}}});
  const instanceId=paid.armor.instanceId;
  const room='BEARHIDEPADDING'+Date.now(),file=path.join(server.dir,room+'.json');
  await fs.writeFile(file,JSON.stringify({room,state:await owner.evaluate(stageBattle)}));
  await Promise.all([open(owner),open(peer)]);
  await join(owner,room,'Aldric');await join(peer,room,'Lyra');
  const health=(await owner.evaluate(read)).hp;
  await pass(owner,'Aldric');await pass(peer,'Lyra');
  for(let attack=0;attack<3;attack++){
   const decline=owner.locator('#declineReaction');
   await expect(decline).toBeVisible({timeout:12000});
   await decline.click();
  }
  await expect.poll(async()=>JSON.parse(await fs.readFile(file,'utf8')).state.game.round,{timeout:18000}).toBe(2);
  const saved=JSON.parse(await fs.readFile(file,'utf8')).state.game;
  const state=await owner.evaluate(state=>({hp:state.hp,padding:state.bearHidePadding1061,attackLog:state.adventureLog}),saved);
  const attacks=state.attackLog.filter(line=>line.startsWith('ENEMY ATTACK —'));
  expect(attacks.filter(line=>line.includes('Goblin Raider'))).toHaveLength(2);
  expect(attacks.filter(line=>line.includes('Goblin Archer'))).toHaveLength(1);
  const original=attacks.reduce((sum,line)=>sum+Number(line.match(/Pre-Reaction Damage (\d+)/)?.[1]),0);
  expect(state.hp).toBe(health-original+1);
  expect(state.attackLog.filter(line=>line.includes('Bear-Hide Armor Padding:')&&line.includes('prevents'))).toHaveLength(1);
  expect(state.padding.rounds).toEqual({[instanceId]:1});
  await expect.poll(()=>peer.evaluate(read)).toMatchObject({hp:state.hp,padding:state.padding});
  await owner.reload({waitUntil:'domcontentloaded'});await join(owner,room,'Aldric');
  expect(await owner.evaluate(read)).toMatchObject({hp:state.hp,padding:state.padding,armor:{instanceId,attachment:{id:'CR181'}}});
  await info.attach('verified-paid-padding-and-phase-use',{contentType:'application/json',body:JSON.stringify({paid,health,state})});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

test('Room Inventory keeps or destroys only the owner’s paid Bear-Hide Armor Padding',async({browser},info)=>{
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 const wire=[],nativePrompts=[];
 owner.on('websocket',socket=>socket.on('framesent',({payload})=>{
  const message=JSON.parse(payload);
  if(message.type==='DOWNTIME_COMMAND'&&message.data.op==='STRIP_CRAFTED_UPGRADE')wire.push(message.data);
 }));
 try{
  await open(owner);await owner.evaluate(setup);
  await owner.locator('#inventoryBtn').click();await owner.locator('#invTabCrafting').click();
  await owner.locator('#craftSearch').fill('CR181');
  const recipe=owner.locator('.craftRecipe').filter({hasText:'CR181'});
  await recipe.getByLabel('Armor to pad').selectOption({label:'Iron Plate · Armor'});
  await recipe.getByRole('button',{name:'Craft and install'}).click();
  const paid=await owner.evaluate(read);
  const instance=paid.armor?.instanceId;
  expect(paid).toMatchObject({gold:0,discard:['LT082','LT088','LT053'],armor:{id:'EQ091',attachment:{id:'CR181'}}});
  expect(instance).toBeTruthy();
  const state=await owner.evaluate(()=>{
   const snapshot=serializableGameState();
   snapshot.adventureStarted32723=snapshot.game.adventureStarted32723=true;
   return snapshot;
  });
  const room='PADDINGSTRIP'+Date.now(),file=path.join(server.dir,room+'.json');
  await fs.writeFile(file,JSON.stringify({room,state}));
  await Promise.all([open(owner),open(peer)]);
  await join(owner,room,'Aldric');await join(peer,room,'Lyra');
  owner.removeAllListeners('dialog');
  owner.on('dialog',dialog=>{nativePrompts.push(dialog.message());return dialog.dismiss()});
  expect(await peer.evaluate(instance=>ascDowntime33622.stripCrafted('Aldric',instance),instance))
   .toMatchObject({error:'Choose Equipment owned by your Hero.'});
  expect(await peer.evaluate(read)).toMatchObject({gold:0,armor:{instanceId:instance,attachment:{id:'CR181'}}});
  await owner.locator('#inventoryBtn').click();await owner.locator('#invTabInventory').click();
  const strip=owner.locator('#equippedList').getByRole('button',{name:'Strip Bear-Hide Padding',exact:true});
  const remove=owner.getByRole('dialog',{name:'Remove Bear-Hide Armor Padding',exact:true});
  await strip.click();
  await expect(remove).toContainText('keep Iron Plate');
  await remove.getByRole('button',{name:'Keep enhancement',exact:true}).click();
  await expect(remove).toHaveCount(0);
  expect(wire).toEqual([]);
  expect(await peer.evaluate(read)).toMatchObject({gold:0,armor:{instanceId:instance,attachment:{id:'CR181'}}});
  await strip.click();
  await remove.getByRole('button',{name:'Destroy enhancement',exact:true}).click();
  const result={gold:0,armor:null,discard:paid.discard};
  await expect.poll(()=>peer.evaluate(read)).toMatchObject(result);
  expect(wire).toEqual([expect.objectContaining({hero:'Aldric',targetId:instance})]);
  expect(nativePrompts).toEqual([]);
  const saved=JSON.parse(await fs.readFile(file,'utf8')).state.game;
  expect(saved.equipped.Aldric.Armor).toBe('EQ091');
  const receipts=saved.campaign.masterworksForge1061.receipts.filter(row=>row.operation==='strip');
  expect(receipts).toEqual([expect.objectContaining({hero:'Aldric',targetId:instance,itemId:'EQ091',recipeId:'CR181'})]);
  await open(owner);await join(owner,room,'Aldric');
  expect(await owner.evaluate(read)).toMatchObject(result);
  await info.attach('room-inventory-bear-hide-strip',{contentType:'application/json',body:JSON.stringify({paid,wire,receipts})});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});
