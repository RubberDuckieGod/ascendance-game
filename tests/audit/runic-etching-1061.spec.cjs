'use strict';

const {test,expect}=require('@playwright/test');
const {finishTwinBlades}=require('./legacy-hand-choices.cjs');
const fs=require('node:fs/promises'),net=require('node:net'),os=require('node:os'),path=require('node:path');
const {spawn}=require('node:child_process'),{once}=require('node:events');

let server;
test.beforeAll(async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-protective-rune-'));
 const listener=net.createServer().listen(0,'127.0.0.1');
 await once(listener,'listening');
 const port=listener.address().port;
 await new Promise(resolve=>listener.close(resolve));
 const url=`http://127.0.0.1:${port}/`;
 const child=spawn(process.execPath,['server.js'],{cwd:path.join(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let logs='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',chunk=>logs=(logs+chunk).slice(-10000));
 server={url,dir,child};
 await expect.poll(async()=>{
  if(child.exitCode!==null)throw Error(logs);
  try{return (await fetch(url+'health')).ok}catch(_){return false}
 },{timeout:15000}).toBe(true);
});
test.afterAll(async()=>{
 if(!server)return;
 const {child,dir}=server;
 if(child.exitCode===null&&child.signalCode===null){const done=once(child,'exit');child.kill('SIGTERM');await done}
 await fs.rm(dir,{recursive:true,force:true});
});

async function open(page){
 page.on('dialog',dialog=>dialog.dismiss());
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>ascEnemyRuntime1074?.ready()&&ascRoomTurn33618&&ascEquipmentInstances1061&&LOCS.some(tile=>tile.id==='L207'));
 await page.evaluate(()=>{
  window.runePackets=[];
  const handle=mpHandleMessage;
  mpHandleMessage=function(message){runePackets.push(message);return handle.apply(this,arguments)};
 });
}


function prepareEtching({online,hero}){
 init('Q003',online?['Aldric','Lyra']:[hero]);lobbyClose();
 if(!online)lobbySetMultiplayerControls('local','RUNES-LOCAL',hero);
 Object.assign(g.campaign,{instanceId32537:'native-weapon-etching',downtime:true,day:2,
  lastQuestOutcome:{quest:'Q003',day:1,outcome:'Completed'},professionMastery3280:{Enchanting:4},
  afterQuestExplore32920:{active:false}});
 const tile=g.tiles['0,0'];
 Object.assign(tile,{enemies:[],revealed:true,visited:true,revealResolved:true,facilities:['Enchanting Table']});
 Object.assign(g,{round:2,gold:50,activeHero:hero,actions:3,phase:'Hero Phase',adventureStarted32723:true});
 if(g.lyra)Object.assign(g.lyra,{actions:3,x:0,y:0});
 g.inventory[hero]=[{key:'loot:LT069',kind:'loot',id:'LT069',qty:2},{key:'loot:LT064',kind:'loot',id:'LT064',qty:1}];
 Object.assign(g.equipped[hero],{Weapon:hero==='Lyra'?'EQ037':'EQ003',Offhand:hero==='Lyra'?'EQ037':null});
 if(ascDowntimeRules33622.act(g,hero,'Craft').error)throw Error('The Hero needs their actual Craft activity.');
 render();
 const state=serializableGameState();
 state.adventureStarted32723=true;
 return state;
}
function armedState(game,hero){
 const worn=game.equippedInstances1061?.[hero];
 const placement=worn?.Weapon?.attachment?.id==='CR183'?'Weapon':worn?.Offhand?.attachment?.id==='CR183'?'Offhand':null;
 return {gold:game.gold,placement,instance:placement?worn[placement].instanceId:null,
  carries:game.inventory[hero].filter(row=>row.attachment?.id==='CR183').map(row=>row.instanceId),
  actions:hero==='Aldric'?game.actions:game.lyra.actions,
  enemyHp:game.tiles['0,0'].enemies[0]?.hp??0,
  paid:game.lootDiscard.filter(id=>['LT069','LT064'].includes(id))};
}
const inspect=(page,hero)=>page.evaluate(({fn,hero})=>(0,eval)('('+fn+')')(g,hero),{fn:armedState.toString(),hero});
async function selectCraft(page,slot){
 const inventory=page.locator('#inventoryOverlay');
 await page.locator('#inventoryBtn').click();
 await page.locator('#invTabCrafting').click();
 await inventory.locator('#craftSearch').fill('CR183');
 const craft=inventory.locator('.craftRecipe').filter({hasText:'CR183'});
 const target=craft.getByLabel('Equipment to etch');
 const option=target.locator('option').filter({hasText:slot});
 if(slot==='Offhand')await expect(option).toContainText('applies when used to attack');
 await target.selectOption(await option.getAttribute('value'));
 await craft.getByRole('button',{name:'Craft and install'}).click();
 await inventory.getByRole('button',{name:'Close',exact:true}).click();
}
async function inventory(page){
 const inv=page.locator('#inventoryOverlay');
 await page.locator('#inventoryBtn').click();await page.locator('#invTabInventory').click();
 return inv;
}
async function join(page,code,hero){
 await page.evaluate(({code,hero})=>{
  lobbySetMultiplayerControls('remote',code,hero);mpFreshNewGame32529=false;mpConnect();
 },{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}
async function roomState(page){
 const from=await page.evaluate(()=>{const from=runePackets.length;mpSend('REQUEST_STATE',{});return from});
 await page.waitForFunction(from=>runePackets.slice(from).some(message=>message.type==='ROOM_STATE'),from);
 return page.evaluate(from=>runePackets.slice(from).find(message=>message.type==='ROOM_STATE').data,from);
}

test('CR183 selects Lyra’s exact Offhand copy and adds one to each attack after moving it into Weapon',async({page})=>{
 test.setTimeout(90000);
 await open(page);await page.evaluate(prepareEtching,{online:false,hero:'Lyra'});
 await selectCraft(page,'Offhand');
 const expected={gold:0,placement:'Offhand',instance:expect.any(String),paid:['LT069','LT069','LT064']};
 await expect.poll(()=>inspect(page,'Lyra')).toMatchObject(expected);
 const instance=(await inspect(page,'Lyra')).instance;
 await page.evaluate(()=>{
  g.campaign.downtime=false;delete g.campaign.lastQuestOutcome;
  g.tiles['0,0'].enemies=[encounterEnemy320('E029')];g.lyra.actions=4;render();
 });
 const first=await inspect(page,'Lyra');
 await page.locator('#attack').click();
 const base=first.enemyHp-(await inspect(page,'Lyra')).enemyHp;
 expect(base).toBeGreaterThan(0);
 const inv=await inventory(page),equipped=inv.locator('#equippedList');
 await equipped.locator('.invCard').filter({hasText:'Iron Dagger'}).filter({hasNotText:'Runic Weapon Etching'}).getByRole('button',{name:'Unequip',exact:true}).click();
 await equipped.locator('.invCard').filter({hasText:'Runic Weapon Etching'}).getByRole('button',{name:'Unequip',exact:true}).click();
 const marked=inv.locator('#inventoryList .invCard').filter({hasText:'Runic Weapon Etching'});
 await expect(marked.getByRole('button',{name:/^Sell /})).toHaveCount(0);
 await marked.getByRole('button',{name:'Equip',exact:true}).click();
 await inv.locator('#inventoryList .invCard').filter({hasText:'Iron Dagger'}).getByRole('button',{name:'Equip',exact:true}).click();
 await inv.getByRole('button',{name:'Close',exact:true}).click();
 expect(await inspect(page,'Lyra')).toMatchObject({placement:'Weapon',instance,carries:[]});
 for(let shot=0;shot<2;shot++){
  const before=await inspect(page,'Lyra');
  await page.locator('#attack').click();
  await expect.poll(()=>inspect(page,'Lyra')).toMatchObject({actions:before.actions-1,enemyHp:before.enemyHp-base-1});
 }
 await page.evaluate(()=>{g.campaign.downtime=true;g.tiles['0,0'].enemies=[];render()});
 const nativePrompts=[];
 page.removeAllListeners('dialog');page.on('dialog',dialog=>{nativePrompts.push(dialog.message());return dialog.dismiss()});
 const after=await inventory(page);
 await after.locator('#equippedList .invCard').filter({hasText:'Runic Weapon Etching'}).getByRole('button',{name:'Unequip',exact:true}).click();
 const carried=after.locator('#inventoryList .invCard').filter({hasText:'Runic Weapon Etching'});
 await expect(carried.getByRole('button',{name:/^Sell /})).toHaveCount(0);
 const strip=carried.getByRole('button',{name:'Strip Runic Enhancement',exact:true});
 const removal=page.getByRole('dialog',{name:'Remove Runic Weapon Etching',exact:true});
 await strip.click();
 await expect(removal).toContainText('keep Iron Dagger');
 await removal.getByRole('button',{name:'Keep enhancement',exact:true}).click();
 await expect(removal).toHaveCount(0);
 expect(await inspect(page,'Lyra')).toMatchObject({gold:0,placement:null,carries:[instance]});
 await strip.click();
 await removal.getByRole('button',{name:'Destroy enhancement',exact:true}).click();
 await expect(removal).toHaveCount(0);
 expect(nativePrompts).toEqual([]);
 expect(await inspect(page,'Lyra')).toMatchObject({gold:0,placement:null,carries:[]});
 const plain=after.locator('#inventoryList .invCard').filter({hasText:'Iron Dagger'});
 const sell=plain.getByRole('button',{name:/^Sell /});
 await expect(sell).toBeVisible();
 await sell.click();
 await expect.poll(async()=> (await inspect(page,'Lyra')).gold).toBeGreaterThan(0);
 expect(await inspect(page,'Lyra')).toMatchObject({placement:null,carries:[]});
});

test('CR183 native multiplayer Craft persists its exact target and confirms a second Weapon Attack',async({browser})=>{
 test.setTimeout(110000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 const code='WEAPONRUNE'+Date.now(),fight=code+'FIGHT';
 const sent=new Map();
 owner.on('websocket',socket=>socket.on('framesent',event=>{
  try{const message=JSON.parse(event.payload);if(message.type==='COMBAT_COMMAND')sent.set(message.data.id,message.data)}catch(_){}
 }));
 try{
  await Promise.all([open(owner),open(peer)]);
  const seed=await owner.evaluate(prepareEtching,{online:true,hero:'Aldric'});
  const enemy=await owner.evaluate(()=>encounterEnemy320('E029'));
  await fs.writeFile(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state:seed}));
  await join(owner,code,'Aldric');await join(peer,code,'Lyra');
  await selectCraft(owner,'Weapon');
  await expect.poll(()=>inspect(peer,'Aldric'),{timeout:15000}).toMatchObject({gold:0,placement:'Weapon',instance:expect.any(String)});
  await owner.reload({waitUntil:'domcontentloaded'});await join(owner,code,'Aldric');
  const mounted=(await inspect(owner,'Aldric')).instance;
  expect(mounted).toBeTruthy();
  await open(owner);
  await join(owner,code,'Aldric');
  const state=await roomState(owner),game=state.game;
  expect(armedState(game,'Aldric')).toMatchObject({gold:0,placement:'Weapon',instance:mounted,paid:['LT069','LT069','LT064']});
  for(const name of ['roomAuthority3300','phaseAuthority3320']){delete state[name];delete game[name]}
  game.campaign.downtime=false;delete game.campaign.lastQuestOutcome;
  game.tiles['0,0'].enemies=[enemy];game.actions=3;
  if(!game.heroHand.some(card=>card.id==='H001-002')){
   const index=game.heroDeck.findIndex(card=>card.id==='H001-002');
   expect(index).toBeGreaterThanOrEqual(0);
   game.heroHand.push(game.heroDeck.splice(index,1)[0]);
  }
  await fs.writeFile(path.join(server.dir,fight+'.json'),JSON.stringify({room:fight,state}));
  await Promise.all([open(owner),open(peer)]);
  await join(owner,fight,'Aldric');await join(peer,fight,'Lyra');
  await owner.evaluate(()=>ascRoomTurn33618.claim());
  await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  for(let shot=0;shot<3;shot++){
   const from=await owner.evaluate(()=>runePackets.length);
   const before=await inspect(owner,'Aldric');
   if(shot<2)await owner.locator('#attack').click();
   else await owner.locator('#hand').getByRole('button',{name:/Longsword Strike/}).first().click();
   const event=await owner.waitForFunction(from=>runePackets.slice(from).find(message=>
    ['COMBAT_COMMAND_ACK','COMBAT_COMMAND_REJECTED'].includes(message.type)),from,{timeout:15000});
   const packet=await event.jsonValue();
   expect(packet.type,packet.data.reason).toBe('COMBAT_COMMAND_ACK');
   const hit=packet.data.applied.find(row=>row.hpAfter<row.hpBefore);
   const attack=sent.get(packet.data.id)?.enemyEvents1074[0];
   expect(attack).toBeDefined();
   expect(attack.attack.etchedWeapon1061).toMatchObject({slot:'Weapon',weaponId:'EQ003',instanceId:mounted});
   if(shot===2)expect(attack.attack.etchedWeapon1061).toMatchObject({cardId:'H001-002',cardUid:expect.any(String)});
   expect(before.enemyHp-hit.hpAfter).toBe(Math.min(before.enemyHp,attack.incoming+1));
   await expect.poll(()=>inspect(peer,'Aldric'),{timeout:15000}).toMatchObject({enemyHp:hit.hpAfter,instance:mounted});
  }
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

test('CR183 authentic Cleave, Twin Strike, Rapid Shot and Rapid Fire etch each Weapon Attack without a second Action',async({browser})=>{
 test.setTimeout(115000);
 const context=await browser.newContext(),owner=await context.newPage();
 const sent=new Map();
 owner.on('websocket',socket=>socket.on('framesent',event=>{
  try{const m=JSON.parse(event.payload);if(m.type==='COMBAT_COMMAND')sent.set(m.data.id,m.data)}catch(_){}
 }));
 try{
  for(const {weapon,ability,firstHealth,secondHealth} of [
   {weapon:'EQ011',ability:'Cleave',firstHealth:1,secondHealth:24},
   {weapon:'EQ041',ability:'Twin Strike',firstHealth:24},
   {weapon:'EQ048',ability:'Rapid Shot',firstHealth:24,secondHealth:24},
   {weapon:'EQ055',ability:'Rapid Fire',firstHealth:24},
  ]){
   await open(owner);owner.removeAllListeners('dialog');
   const nativeWeaponChoices=[];
   owner.on('dialog',dialog=>{
    if(['EQ011','EQ041','EQ048'].includes(weapon)&&dialog.message().includes(ability))nativeWeaponChoices.push(dialog.message());
    if(dialog.type()==='prompt')return dialog.accept('1');
    return dialog.message().includes(ability)?dialog.accept():dialog.dismiss();
   });
   const state=await owner.evaluate(({prepare,weapon,firstHealth,secondHealth})=>{
    (0,eval)('('+prepare+')')({online:true,hero:'Aldric'});
    Object.assign(g.equipped.Aldric,{Weapon:weapon,Shield:null,Offhand:null});
    const plan=ascDowntimeRules33622.craftState(g,'Aldric','CR183');
    const target=plan.targets?.find(row=>row.slot==='Weapon');
    if(!target)throw Error(weapon+': '+JSON.stringify(plan));
    const result=ascDowntimeRules33622.craft(g,'Aldric','CR183',{targetReference:target.reference});
    if(result.error)throw Error(result.error);
    g.campaign.downtime=false;delete g.campaign.lastQuestOutcome;
    const enemy=(hp,name)=>({...encounterEnemy320('E029'),name,hp,maxHp:hp});
    const thirdHealth=weapon==='EQ011'?1:weapon==='EQ048'?secondHealth:0;
    g.tiles['0,0'].enemies=[enemy(firstHealth,'First target'),...(secondHealth?[enemy(secondHealth,'Second target')]:[]),
     ...(thirdHealth?[enemy(thirdHealth,'Third target')]:[])];
    g.actions=3;render();
    return serializableGameState();
   },{prepare:prepareEtching.toString(),weapon,firstHealth,secondHealth});
   const code='RUNEFREE'+weapon+Date.now();
   await fs.writeFile(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state}));
   await join(owner,code,'Aldric');
   await owner.evaluate(()=>ascRoomTurn33618.claim());
   await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
   const from=await owner.evaluate(()=>runePackets.length);
   if(ability==='Rapid Fire'){
    const rapid=owner.getByRole('button',{name:'Rapid Fire · 1 Action'});
    await expect(rapid).toBeVisible();await rapid.click();
   }else{
    await owner.locator('#attack').click();
    if(secondHealth)await owner.getByRole('dialog',{name:'Choose attack target'}).getByRole('button',{name:'First target'}).click();
    if(['EQ011','EQ041','EQ048'].includes(weapon)){
     const titles={EQ011:'Greatsword of the Vanguard — Cleave',EQ041:'Twinfang Blades — Twin Strike',EQ048:'Recurve Bow — Rapid Shot'};
     const followUp=owner.getByRole('dialog',{name:titles[weapon]});
     await expect(followUp).toBeVisible();
     if(weapon==='EQ041'){
      await expect(followUp.getByRole('button',{name:'Decline Twin Strike',exact:true})).toBeVisible();
      await expect(followUp.getByRole('button',{name:'Second target'})).toHaveCount(0);
     }else{
      await expect(followUp.getByRole('button',{name:'Second target'})).toBeVisible();
      await expect(followUp.getByRole('button',{name:'First target'})).toHaveCount(0);
     }
     expect(await owner.evaluate(from=>runePackets.slice(from).filter(message=>
      ['COMBAT_COMMAND_ACK','COMBAT_COMMAND_REJECTED'].includes(message.type)),from)).toEqual([]);
     await followUp.getByRole('button',{name:weapon==='EQ041'?'First target':'Third target'}).click();
    }
   }
   const ack=await owner.waitForFunction(from=>runePackets.slice(from).find(message=>
    ['COMBAT_COMMAND_ACK','COMBAT_COMMAND_REJECTED'].includes(message.type)),from,{timeout:15000});
   const packet=await ack.jsonValue();
   expect(packet.type,ability+': '+JSON.stringify({reason:packet.data.reason,command:sent.get(packet.data.id)})).toBe('COMBAT_COMMAND_ACK');
   const events=sent.get(packet.data.id)?.enemyEvents1074;
   expect(events).toHaveLength(2);
   const [first,second]=events;
   expect(first.attack.etchedWeapon1061).toMatchObject({weaponId:weapon});
   expect(second.attack.etchedWeapon1061).toMatchObject({weaponId:weapon,instanceId:first.attack.etchedWeapon1061.instanceId,
    equipmentAttack:{label:ability,...(ability==='Rapid Fire'?{pendingId:expect.any(String)}:{priorEventId:first.attack.eventId})}});
   expect(packet.data.applied).toHaveLength(new Set(events.map(event=>event.enemyId)).size);
   expect(nativeWeaponChoices).toEqual([]);
   if(weapon==='EQ041')expect(second.enemyId).toBe(first.enemyId);
   if(['EQ011','EQ048'].includes(weapon)){
    expect(await owner.evaluate(()=>g.tiles['0,0'].enemies.find(enemy=>enemy.name==='Second target')?.hp)).toBe(secondHealth);
    const third=await owner.evaluate(()=>g.tiles['0,0'].enemies.find(enemy=>enemy.name==='Third target')?.hp);
    if(weapon==='EQ011')expect(third).toBeUndefined();
    else expect(third).toBeLessThan(secondHealth);
   }
   for(const hit of packet.data.applied){
    const amount=events.filter(event=>event.enemyId===hit.enemyId).reduce((sum,event)=>sum+event.incoming+1,0);
    expect(hit.hpBefore-hit.hpAfter).toBe(Math.min(hit.hpBefore,amount));
   }
   await expect.poll(()=>inspect(owner,'Aldric')).toMatchObject({actions:2});
  }
 }finally{await context.close()}
});

for(const [weapon,label,rarity,location,penalty] of [
 ['EQ011','Cleave','Epic','0,0',0],['EQ048','Rapid Shot','Rare','1,0',1],
])for(const online of [false,true])test(`LT147 unetched ${label} adds its separate Ember hit in ${online?'two clients':'solo'}`,async({browser})=>{
 const contexts=await Promise.all(Array.from({length:online?2:1},()=>browser.newContext()));
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 const sent=[];
 owner.on('websocket',socket=>socket.on('framesent',event=>{
  try{const packet=JSON.parse(event.payload);if(packet.type==='COMBAT_COMMAND')sent.push(packet.data)}catch(_){}
 }));
 try{
  await open(owner);
  const save=await owner.evaluate(({online,weapon,rarity,location})=>{
   init('Q003',online?['Aldric','Lyra']:['Aldric']);lobbyClose();
   if(!online)lobbySetMultiplayerControls('local','EMBER-FOLLOWUP-LOCAL','Aldric');
   Object.assign(g.campaign,{instanceId32537:'ember-unetched-followup',downtime:false,day:2});
   Object.assign(g,{round:2,activeHero:'Aldric',adventureStarted32723:true,actions:3,hero:{x:0,y:0}});
   Object.assign(g.equipped.Aldric,{Weapon:null,Shield:null,Offhand:null,Accessory:[]});
   const stock=g.equipmentDecks[rarity],weaponIndex=stock.indexOf(weapon),emberIndex=g.lootDeck.indexOf('LT147');
   if(weaponIndex<0||emberIndex<0)throw Error('The fixture needs the one carried Ember and the stock weapon.');
   stock.splice(weaponIndex,1);g.lootDeck.splice(emberIndex,1);
   addInventoryItem('Aldric','LT147','loot',1);addInventoryItem('Aldric',weapon,'equipment',1);
   equipInventoryItem('Aldric','equipment:'+weapon);
   if(g.equipped.Aldric.Weapon!==weapon||ascEquipmentInstances1061.weaponEtchingDamage(g,'Aldric',weapon))
    throw Error('The stock weapon must be equipped and unetched.');
   const first={...encounterEnemy320('E001'),name:'Primary Raider',hp:1,max:1,maxHp:1,armor:0};
   const second={...encounterEnemy320('E001'),name:'Follow-up Raider',hp:30,max:30,maxHp:30,armor:0};
   const origin=g.tiles['0,0'];
   Object.assign(origin,{name:'Ember starting road',terrain:'Road',traits:[],edges:{E:true},revealed:true,visited:true,revealResolved:true,enemies:[first]});
   g.tiles['1,0']={...structuredClone(origin),name:'Ember connected road',edges:{W:true},enemies:[]};
   g.tiles[location].enemies.push(second);
   if(online)g.roomAuthority3300={round:g.round,phase:'Hero Phase',turnHero:'Aldric',seq:4,activationSeq:1,
    actions:{Aldric:3,Lyra:3},started:{Aldric:true,Lyra:false},passed:{Aldric:false,Lyra:false},startSeqByHero:{Aldric:1,Lyra:0}};
   render();const state=serializableGameState();state.adventureStarted32723=true;return state;
  },{online,weapon,rarity,location});
  if(peer){
   const code='EMBERFOLLOWUP'+weapon+Date.now();
   await fs.writeFile(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state:save}));
   await open(peer);await join(owner,code,'Aldric');await join(peer,code,'Lyra');
  }
  const view=page=>page.evaluate(()=>({actions:g.actions,weapon:g.equipped.Aldric.Weapon,
   ember:ascEnemyWorld1074.carriesDragonfire(g,'Aldric'),receipt:g.dragonfireEmber1061?.Aldric??null,
   enemies:Object.fromEntries(ascEnemyWorld1074.all(g).map(({en})=>[en.name,en.hp]))}));
  const start=await view(owner),base=await owner.evaluate(()=>heroAttackValueFor('Aldric'));
  expect(start).toMatchObject({actions:3,weapon,ember:true,receipt:null,enemies:{'Primary Raider':1,'Follow-up Raider':30}});
  const attack=owner.locator('#attack');await attack.click();
  await owner.getByRole('dialog',{name:'Choose attack target'}).getByRole('button',{name:'Primary Raider'}).click();
  const title=label==='Cleave'?'Greatsword of the Vanguard — Cleave':'Recurve Bow — Rapid Shot';
  const choice=owner.getByRole('dialog',{name:title});await expect(choice).toBeVisible();
  expect(await view(owner)).toMatchObject({actions:2,receipt:null,enemies:{'Follow-up Raider':30}});
  await choice.getByRole('button',{name:'Follow-up Raider'}).click();
  const value=30-(base-penalty)-1;
  for(const page of [owner,peer].filter(Boolean))await expect.poll(()=>view(page)).toMatchObject({
   actions:2,weapon,ember:true,receipt:{eventId:expect.any(String)},enemies:{'Follow-up Raider':value},
  });
  const after=await view(owner);
  if(peer){
   const payment=sent.find(packet=>packet.enemyEvents1074?.some(event=>event.attack?.emberEquipmentFollowUp1061));
   const events=payment?.enemyEvents1074;
   expect(events).toHaveLength(2);
   expect(events[1].attack.emberEquipmentFollowUp1061).toMatchObject({label,weaponId:weapon,priorEventId:events[0].attack.eventId});
   expect(events[1].attack.etchedWeapon1061).toBeUndefined();
   expect(events[1].attack.dragonfireEmber1061).toBe(true);
   expect(after.receipt.eventId).toBe(events[1].attack.eventId);
   const ack=await owner.evaluate(id=>runePackets.find(message=>
    ['COMBAT_COMMAND_ACK','COMBAT_COMMAND_REJECTED'].includes(message.type)&&message.data?.id===id),payment.id);
   expect(ack?.type,ack?.data?.reason).toBe('COMBAT_COMMAND_ACK');
  }
  await attack.click();
  for(const page of [owner,peer].filter(Boolean))await expect.poll(()=>view(page)).toMatchObject({
   actions:1,receipt:after.receipt,enemies:{'Follow-up Raider':value-base},
  });
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

test('CR183 uses explicit basic Attack instructions on native Movement and Signature cards and both Twin Blades strikes',async({browser})=>{
 test.setTimeout(115000);
 const ctx=await browser.newContext(),page=await ctx.newPage(),sent=new Map();
 page.on('websocket',socket=>socket.on('framesent',frame=>{
  try{const message=JSON.parse(frame.payload);if(message.type==='COMBAT_COMMAND')sent.set(message.data.id,message.data)}catch(_){}
 }));
 try{
  for(const {id,name,stealth} of [
   {id:'H002-016',name:'Hit and Run',stealth:false},
   {id:'H002-020',name:'Death from the Shadows',stealth:true},
   {id:'H002-004',name:'Twin Blades',stealth:false},
  ]){
   await open(page);
   const state=await page.evaluate(({fn,id,stealth})=>{
    (0,eval)('('+fn+')')({online:true,hero:'Lyra'});
    const target=ascDowntimeRules33622.craftState(g,'Lyra','CR183').targets?.find(row=>row.slot==='Weapon');
    if(!target)throw Error('No actual Weapon to enchant.');
    const result=ascDowntimeRules33622.craft(g,'Lyra','CR183',{targetReference:target.reference});
    if(result.error)throw Error(result.error);
    g.campaign.downtime=false;delete g.campaign.lastQuestOutcome;
    g.tiles['0,0'].enemies=[{...encounterEnemy320('E029'),hp:35,max:35,maxHp:35}];
    g.lyra.actions=4;g.lyra.stealth=stealth;
    if(stealth&&!g.lyra.conditions.includes('Stealth'))g.lyra.conditions.push('Stealth');
    if(!g.lyraHand.some(c=>c.id===id)){
     const index=g.lyraDeck.findIndex(c=>c.id===id);
     if(index<0)throw Error('The printed Hero card is unavailable.');
     g.lyraHand.push(g.lyraDeck.splice(index,1)[0]);
    }
    g.adventureStarted32723=true;
    return serializableGameState();
   },{fn:prepareEtching.toString(),id,stealth});
   const code='RUNECARD'+id+Date.now(),physical=state.game.lyraHand.find(card=>card.id===id);
   expect(physical?.uid).toBeTruthy();
   await fs.writeFile(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state}));
   await join(page,code,'Lyra');
   await page.evaluate(()=>ascRoomTurn33618.claim());
   await page.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Lyra');
   const actions=(await inspect(page,'Lyra')).actions;
   const start=await page.evaluate(()=>runePackets.length);
   await page.getByRole('button',{name:new RegExp(name)}).first().click();
   if(id==='H002-004')await finishTwinBlades(page,'same',1);
   const result=await page.waitForFunction(start=>runePackets.slice(start).find(message=>
    ['COMBAT_COMMAND_ACK','COMBAT_COMMAND_REJECTED'].includes(message.type)),start,{timeout:15000});
   const packet=await result.jsonValue();
   expect(packet.type,JSON.stringify({reason:packet.data.reason,command:sent.get(packet.data.id)})).toBe('COMBAT_COMMAND_ACK');
   const events=sent.get(packet.data.id).enemyEvents1074,hit=packet.data.applied[0];
   expect(events).toHaveLength(id==='H002-004'?2:1);
   for(const event of events)
    expect(event.attack.etchedWeapon1061).toMatchObject({weaponId:'EQ037',cardId:id,cardUid:physical.uid});
   expect(hit.hpBefore-hit.hpAfter).toBe(events.reduce((sum,event)=>sum+event.incoming+1,0));
   await expect.poll(()=>inspect(page,'Lyra')).toMatchObject({actions:actions-physical.cost});
  }
 }finally{await ctx.close()}
});

test('CR183 native Ricochet and Echoing Strike use their exact second-target permission',async({browser})=>{
 test.setTimeout(110000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [page,peer]=await Promise.all(contexts.map(ctx=>ctx.newPage())),sent=new Map();
 page.on('websocket',socket=>socket.on('framesent',frame=>{
  try{const m=JSON.parse(frame.payload);if(m.type==='COMBAT_COMMAND')sent.set(m.data.id,m.data)}catch(_){}
 }));
 try{
  for(const config of [
   {hero:'Rowan',id:'H005-006',name:'Ricochet Arrow',weapon:'EQ047',first:3,second:4},
   {hero:'Cassian',id:'H008-006',name:'Echoing Strike',weapon:'EQ003',first:0,second:2},
  ]){
   await Promise.all([open(page),open(peer)]);
   page.removeAllListeners('dialog');
   page.on('dialog',dialog=>dialog.type()==='prompt'?dialog.accept('1'):dialog.dismiss());
   const state=await page.evaluate(config=>{
    init('Q003',[config.hero,'Aldric']);lobbyClose();
    Object.assign(g.campaign,{instanceId32537:'runic-native-'+config.id,downtime:true,day:2,
     lastQuestOutcome:{quest:'Q003',day:1,outcome:'Completed'},professionMastery3280:{Enchanting:4}});
    const parked=g.tiles['0,0'];
    Object.assign(parked,{name:'Enchanting room',revealed:true,visited:true,enemies:[],edges:{N:false,S:false,E:true,W:false},
     facilities:['Enchanting Table'],terrain:'Urban',traits:[],special:'None.',ongoing:'None.'});
    g.equipped[config.hero]={Weapon:config.weapon,Shield:null,Offhand:null,Armor:null,Accessory:[]};
    g.inventory[config.hero]=[{id:'LT069',key:'loot:LT069',kind:'loot',qty:2},{id:'LT064',key:'loot:LT064',kind:'loot',qty:1}];
    g.gold=50;
    ascDowntimeRules33622.act(g,config.hero,'Craft');
    const plan=ascDowntimeRules33622.craftState(g,config.hero,'CR183');
    const target=plan.targets?.find(row=>row.slot==='Weapon');
    if(!target)throw Error(JSON.stringify(plan));
    const result=ascDowntimeRules33622.craft(g,config.hero,'CR183',{targetReference:target.reference});
    if(result.error)throw Error(result.error);
    g.campaign.downtime=false;delete g.campaign.lastQuestOutcome;
    for(let x=1;x<=config.second;x++)g.tiles[x+',0']={...structuredClone(parked),id:x===4?'L007':'L00'+(x+2),
     name:'Open connection '+x,edges:{N:false,S:false,W:true,E:x<config.second},enemies:[]};
    const enemy=(name,hp)=>({...encounterEnemy320('E029'),name,hp,max:hp,maxHp:hp,conditions:[]});
    g.tiles[config.first+',0'].enemies=[enemy('Original target',config.hero==='Cassian'?1:35)];
    g.tiles[config.second+',0'].enemies=[enemy('Second target',35)];
    const body=runtimeHeroState(config.hero),card=HERO_RUNTIME_CARDS[config.hero].find(row=>row.id===config.id);
    Object.assign(body,{x:0,y:0,actions:3,deck:[],hand:[{...card,uid:'physical-'+config.id}],discard:[]});
    g.activeHero=config.hero;g.round=2;g.adventureStarted32723=true;
    const state=serializableGameState();state.adventureStarted32723=true;
    return state;
   },config);
   const code=('RUNECHAIN'+config.hero+Date.now()).toUpperCase();
   await fs.writeFile(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state}));
   await join(page,code,config.hero);await join(peer,code,'Aldric');
   await page.evaluate(()=>ascRoomTurn33618.claim());
   await page.waitForFunction(hero=>ascRoomTurn33618.state()?.turnHero===hero,config.hero);
   const before=await page.evaluate(hero=>({start:runePackets.length,actions:runtimeHeroState(hero).actions}),config.hero);
   await page.locator('#runtimeHeroHand').getByRole('button',{name:new RegExp(config.name)}).click();
   const result=await page.waitForFunction(start=>runePackets.slice(start).find(message=>
    ['COMBAT_COMMAND_ACK','COMBAT_COMMAND_REJECTED'].includes(message.type)),before.start,{timeout:15000});
   const packet=await result.jsonValue(),operation=sent.get(packet.data.id);
   expect(packet.type,JSON.stringify({reason:packet.data.reason,operation})).toBe('COMBAT_COMMAND_ACK');
   const [first,second]=operation.enemyEvents1074;
   expect(second).toBeDefined();
   expect(second.enemyId).not.toBe(first.enemyId);
   expect(first.attack.etchedCardOrigin1061).toEqual({id:config.id,uid:'physical-'+config.id});
   expect(second.attack.etchedWeapon1061).toMatchObject({weaponId:config.weapon,cardId:config.id,
    cardUid:'physical-'+config.id,priorEventId:first.attack.eventId});
   const hit=packet.data.applied.find(hit=>hit.enemyId===second.enemyId);
   expect(hit.hpBefore-hit.hpAfter).toBe(second.incoming+1);
   await expect.poll(()=>peer.evaluate(tile=>g.tiles[tile]?.enemies[0]?.hp,config.second+',0')).toBe(hit.hpAfter);
   await expect.poll(()=>page.evaluate(hero=>runtimeHeroState(hero).actions,config.hero)).toBe(before.actions-2);
  }
 }finally{await Promise.allSettled(contexts.map(ctx=>ctx.close()))}
});

test('CR183 does not etch Stormcleaver or Halberd direct secondary damage',async({page})=>{
 test.setTimeout(65000);
 for(const weapon of ['EQ018','EQ032']){
  await open(page);
  page.removeAllListeners('dialog');
  page.on('dialog',dialog=>dialog.type()==='prompt'?dialog.accept('1'):dialog.dismiss());
  await page.evaluate(({prepare,weapon})=>{
   (0,eval)('('+prepare+')')({online:false,hero:'Aldric'});
   Object.assign(g.equipped.Aldric,{Weapon:weapon,Shield:null,Offhand:null});
   const selected=ascDowntimeRules33622.craftState(g,'Aldric','CR183').targets?.find(row=>row.slot==='Weapon');
   if(!selected)throw Error('The actual Weapon must be eligible.');
   const crafted=ascDowntimeRules33622.craft(g,'Aldric','CR183',{targetReference:selected.reference});
   if(crafted.error)throw Error(crafted.error);
   g.campaign.downtime=false;delete g.campaign.lastQuestOutcome;
   const foe=name=>({...encounterEnemy320('E029'),name,hp:24,max:24,maxHp:24});
   g.tiles['0,0'].enemies=[foe('Main target'),foe('Direct damage target')];
   g.actions=3;render();
  },{prepare:prepareEtching.toString(),weapon});
  await page.locator('#attack').click();
  const state=await page.evaluate(()=>({actions:g.actions,enemies:g.tiles['0,0'].enemies.map(({hp})=>hp)}));
  expect(state.actions).toBe(2);
  expect(state.enemies[0]).toBeLessThan(23);
  expect(state.enemies[1]).toBe(23);
 }
});

for(const options of [
 {name:'Wand of Time zero-Action Weapon cast only once per actual Encounter',weapon:'EQ074',
  spells:[['Arcane Bolt','H004-001'],['Arcane Missile','H004-002']],costs:[0,1]},
 {name:'Vaelis’s discounted Weapon spell only once per Round',weapon:'EQ063',
  spells:[['Arcane Surge','H004-004'],['Frost Nova','H004-003']],costs:[1,2]},
 {name:'Apprentice’s Staff Arcane Focus stacks the first Spell discount once',weapon:'EQ061',
  spells:[['Arcane Surge','H004-004'],['Frost Nova','H004-003']],costs:[0,2]},
 {name:'Apprentice’s Staff Arcane Focus spends one Action after Spellweaver was already used',weapon:'EQ061',spellweaverUsed:true,questFight:true,
  spells:[['Arcane Surge','H004-004'],['Frost Nova','H004-003']],costs:[1,2]},
])test('CR183 trusts '+options.name,async({browser})=>{
 test.setTimeout(110000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [owner,peer]=await Promise.all(contexts.map(ctx=>ctx.newPage())),sent=new Map(),turnPackets=[];
 owner.on('websocket',socket=>socket.on('framesent',frame=>{
  try{const m=JSON.parse(frame.payload);if(m.type==='COMBAT_COMMAND')sent.set(m.data.id,m.data);if(m.type==='TURN_COMMAND')turnPackets.push(m.data)}catch(_){}
 }));
 const code='RUNICTIME'+Date.now();
 try{
  await Promise.all([open(owner),open(peer)]);
  const seed=await owner.evaluate(({weapon,spells,spellweaverUsed,questFight})=>{
   const hero='Vaelis';
   init('Q003',[hero,'Aldric']);lobbyClose();
   Object.assign(g.campaign,{instanceId32537:'native-etched-time-wand',downtime:true,day:2,
    lastQuestOutcome:{quest:'Q003',day:1,outcome:'Completed'},professionMastery3280:{Enchanting:4}});
   Object.assign(g.tiles['0,0'],{revealed:true,visited:true,traits:[],terrain:'Forest',facilities:['Enchanting Table'],enemies:[]});
   g.inventory[hero]=[{id:'LT069',kind:'loot',key:'loot:LT069',qty:2},{id:'LT064',kind:'loot',key:'loot:LT064',qty:1}];
   g.equipped[hero]={Weapon:weapon,Armor:null,Offhand:null,Shield:null,Accessory:[]};g.gold=50;
   ascDowntimeRules33622.act(g,hero,'Craft');
   const plan=ascDowntimeRules33622.craftState(g,hero,'CR183');
   const target=plan.targets?.find(row=>row.slot==='Weapon');
   if(!target)throw Error(JSON.stringify(plan));
   const crafted=ascDowntimeRules33622.craft(g,hero,'CR183',{targetReference:target.reference});
   if(crafted.error)throw Error(crafted.error);
   g.campaign.downtime=false;delete g.campaign.lastQuestOutcome;
   const token='ENC1070-runic-time-en001';
   g.activeEncounter320=questFight?null:{token,id:'EN001',name:'Goblin Ambush',severity:3,origin:{x:0,y:0,hero}};
   g.tiles['0,0'].enemies=[{...encounterEnemy320('E029'),hp:40,max:40,maxHp:40,...(questFight?{}:{encounterToken:token})}];
   const body=runtimeHeroState(hero),ids=spells.map(([,id])=>id);
   Object.assign(body,{actions:3,x:0,y:0,conditions:[],deck:[],discard:[],
    hand:ids.map(id=>({...HERO_RUNTIME_CARDS[hero].find(card=>card.id===id),uid:'time-'+id}))});
   if(spellweaverUsed)body.playedSpellRound=2;
   g.round=2;g.activeHero=hero;g.adventureStarted32723=true;
   const state=serializableGameState();state.adventureStarted32723=true;
   return state;
  },options);
  await fs.writeFile(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state:seed}));
  await test.step('Join the existing Encounter room as Vaelis and Aldric',async()=>{await join(owner,code,'Vaelis');await join(peer,code,'Aldric')});
  await owner.evaluate(()=>ascRoomTurn33618.claim());
  await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Vaelis',null,{timeout:15000});
  async function cast(name,id){
   const before=await owner.evaluate(()=>runePackets.length);
   await owner.locator('#runtimeHeroHand').getByRole('button',{name:new RegExp(name)}).click();
   const wait=await owner.waitForFunction(start=>runePackets.slice(start).find(message=>
    ['COMBAT_COMMAND_ACK','COMBAT_COMMAND_REJECTED'].includes(message.type)),before,{timeout:15000});
   const packet=await wait.jsonValue(),operation=sent.get(packet.data.id);
   if(packet.type!=='COMBAT_COMMAND_ACK'){
    const state=(await roomState(owner)).game;
    expect(packet.type,JSON.stringify({reason:packet.data.reason,operation,turnPackets,
     body:state.heroRuntimeStates.Vaelis.actions,paid:state.enemyRules1074.heroActionSpends?.Vaelis,
     spellweaver:state.enemyRules1074.runicSpellweaver1061,hand:state.heroRuntimeStates.Vaelis.hand.map(c=>[c.id,c.cost,c.range])})).toBe('COMBAT_COMMAND_ACK');
   }
   const event=operation.enemyEvents1074[0],hit=packet.data.applied[0];
   expect(event.attack.etchedWeapon1061).toMatchObject({weaponId:options.weapon,cardId:id,cardUid:'time-'+id});
   expect(hit.hpBefore-hit.hpAfter).toBe(event.incoming+1);
   await expect.poll(()=>peer.evaluate(()=>g.tiles['0,0'].enemies[0].hp)).toBe(hit.hpAfter);
   return event.attack.etchedWeapon1061;
  }
  const firstActions=await owner.evaluate(()=>runtimeHeroState('Vaelis').actions);
  if(options.weapon==='EQ061')
   expect(await owner.evaluate(()=>apprenticeStaffDiscountAvailable32611('Vaelis',{speed:'Action',traits:'Martial; Melee'}))).toBe(false);
  const first=await cast(...options.spells[0]),[,firstId]=options.spells[0];
  const firstRecord={cardId:firstId,cardUid:'time-'+firstId};
  if(options.weapon==='EQ074')expect(first.wandCast).toEqual({...firstRecord,encounter:'ENC1070-runic-time-en001'});
  if(options.weapon==='EQ061')expect(first.staffCast).toEqual({...firstRecord,encounter:options.questFight?'QUEST:Q003':'ENC1070-runic-time-en001'});
  if(options.weapon!=='EQ074'&&!options.spellweaverUsed)expect(first.spellweaverCast).toEqual({...firstRecord,round:2});
  await expect.poll(()=>owner.evaluate(()=>runtimeHeroState('Vaelis').actions)).toBe(firstActions-options.costs[0]);
  const second=await cast(...options.spells[1]),remaining=firstActions-options.costs[0]-options.costs[1];
  expect(second.wandCast).toBeUndefined();expect(second.staffCast).toBeUndefined();expect(second.spellweaverCast).toBeUndefined();
  await expect.poll(()=>owner.evaluate(()=>runtimeHeroState('Vaelis').actions)).toBe(remaining);
  await contexts[1].close();
  await open(owner);await join(owner,code,'Vaelis');
  const canonical=(await roomState(owner)).game;
  if(options.weapon==='EQ074')expect(canonical.enemyRules1074.runicWandCasts1061.Vaelis).toEqual({...first.wandCast,attack:true});
  if(options.weapon==='EQ061')expect(canonical.enemyRules1074.runicApprenticeCasts1061.Vaelis).toEqual({...first.staffCast,attack:true});
  if(options.weapon!=='EQ074'&&!options.spellweaverUsed)expect(canonical.enemyRules1074.runicSpellweaver1061).toEqual({...first.spellweaverCast,attack:true});
  expect(canonical.heroRuntimeStates.Vaelis.actions).toBe(remaining);
 }finally{await Promise.allSettled(contexts.map(ctx=>ctx.close()))}
});

test('CR183 stacks with Steel Dagger Backstab on the real paid room Attack',async({browser})=>{
 test.setTimeout(85000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [owner,peer]=await Promise.all(contexts.map(ctx=>ctx.newPage())),sent=new Map();
 owner.on('websocket',socket=>socket.on('framesent',frame=>{
  try{const message=JSON.parse(frame.payload);if(message.type==='COMBAT_COMMAND')sent.set(message.data.id,message.data)}catch(_){}
 }));
 try{
  await Promise.all([open(owner),open(peer)]);
  const seed=await owner.evaluate(fn=>{
   (0,eval)('('+fn+')')({online:true,hero:'Lyra'});
   Object.assign(g.equipped.Lyra,{Weapon:'EQ038',Offhand:null,Shield:null});
   const targets=ascDowntimeRules33622.craftState(g,'Lyra','CR183').targets;
   const mounted=ascDowntimeRules33622.craft(g,'Lyra','CR183',{targetReference:targets[0].reference});
   if(mounted.error)throw Error(mounted.error);
   g.campaign.downtime=false;delete g.campaign.lastQuestOutcome;
   g.tiles['0,0'].enemies=[{...encounterEnemy320('E029'),hp:35,max:35,maxHp:35}];
   return serializableGameState();
  },prepareEtching.toString());
  const code='RUNEBACKSTAB'+Date.now();
  await fs.writeFile(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state:seed}));
  await join(owner,code,'Lyra');await join(peer,code,'Aldric');
  await owner.evaluate(()=>ascRoomTurn33618.claim());
  await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Lyra');
  const before=await owner.evaluate(()=>runePackets.length),actions=(await inspect(owner,'Lyra')).actions;
  await owner.locator('#attack').click();
  const reply=await owner.waitForFunction(start=>runePackets.slice(start).find(message=>
   ['COMBAT_COMMAND_ACK','COMBAT_COMMAND_REJECTED'].includes(message.type)),before,{timeout:15000});
  const packet=await reply.jsonValue(),operation=sent.get(packet.data.id),hit=packet.data.applied?.[0];
  expect(packet.type,packet.data.reason).toBe('COMBAT_COMMAND_ACK');
  const event=operation.enemyEvents1074[0];
  expect(event.attack.weaponAttack).toBe(true);
  expect(event.attack.etchedWeapon1061).toMatchObject({weaponId:'EQ038',slot:'Weapon'});
  expect(hit.hpBefore-hit.hpAfter).toBe(event.incoming+3);
  await expect.poll(()=>inspect(peer,'Lyra')).toMatchObject({enemyHp:hit.hpAfter,actions:actions-1,placement:'Weapon'});
 }finally{await Promise.allSettled(contexts.map(ctx=>ctx.close()))}
});

test('CR183 observes Master’s Hunt and both waived Ricochet strikes in one authentic room action',async({browser})=>{
 test.setTimeout(95000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [owner,peer]=await Promise.all(contexts.map(ctx=>ctx.newPage())),sent=new Map();
 owner.on('websocket',socket=>socket.on('framesent',frame=>{
  try{const message=JSON.parse(frame.payload);if(message.type==='COMBAT_COMMAND')sent.set(message.data.id,message.data)}catch(_){}
 }));
 try{
  await Promise.all([open(owner),open(peer)]);
  owner.removeAllListeners('dialog');
  owner.on('dialog',dialog=>dialog.type()==='prompt'?dialog.accept('1'):dialog.dismiss());
  const seed=await owner.evaluate(()=>{
   const hero='Rowan';init('Q003',[hero,'Aldric']);lobbyClose();
   Object.assign(g.campaign,{instanceId32537:'native-etched-masters-hunt',downtime:true,day:2,
    lastQuestOutcome:{quest:'Q003',day:1,outcome:'Completed'},professionMastery3280:{Enchanting:4}});
   g.gold=50;
   g.equipped[hero]={Weapon:'EQ047',Shield:null,Offhand:null,Armor:null,Accessory:[]};
   g.inventory[hero]=[{id:'LT069',key:'loot:LT069',kind:'loot',qty:2},{id:'LT064',key:'loot:LT064',kind:'loot',qty:1}];
   const site=g.tiles['0,0'];
   Object.assign(site,{name:'Hunt camp',enemies:[],traits:[],visited:true,revealed:true,edges:{E:true},enc:false,facilities:['Enchanting Table']});
   ascDowntimeRules33622.act(g,hero,'Craft');
   const plan=ascDowntimeRules33622.craftState(g,hero,'CR183'),target=plan.targets?.find(row=>row.slot==='Weapon');
   if(!target)throw Error(JSON.stringify(plan));
   const rune=ascDowntimeRules33622.craft(g,hero,'CR183',{targetReference:target.reference});
   if(rune.error)throw Error(rune.error);
   g.campaign.downtime=false;delete g.campaign.lastQuestOutcome;
   g.round=2;
   for(let x=1;x<=3;x++)g.tiles[x+',0']={...structuredClone(site),id:'L00'+(x+3),name:'Hunt road '+x,
    edges:{W:true,E:x<3},enemies:[]};
   const enemy=(name,hp,conditions=[])=>({...encounterEnemy320('E029'),name,hp,max:hp,maxHp:hp,conditions,markedUntilRound:conditions.length?2:0});
   g.tiles['2,0'].enemies=[enemy('Ricochet original',30)];
   g.tiles['3,0'].enemies=[enemy('Hunt quarry',1,['Marked']),enemy('Ricochet second',30)];
   const body=runtimeHeroState(hero);
   body.hand=['H005-019','H005-006'].map(id=>({...HERO_RUNTIME_CARDS[hero].find(row=>row.id===id),uid:'runic-hunt-'+id}));
   Object.assign(body,{actions:3,x:0,y:0,deck:[],discard:[],conditions:[]});
   g.activeHero=hero;g.adventureStarted32723=true;
   const state=serializableGameState();state.adventureStarted32723=true;return state;
  });
  const code='RUNICHUNT'+Date.now();
  await fs.writeFile(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state:seed}));
  await join(owner,code,'Rowan');await join(peer,code,'Aldric');
  await owner.evaluate(()=>ascRoomTurn33618.claim());
  await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Rowan');
  const start=await owner.evaluate(()=>runePackets.length);
  await owner.locator('#runtimeHeroHand').getByRole('button',{name:/Master.s Hunt/}).click();
  const reply=await owner.waitForFunction(start=>runePackets.slice(start).find(message=>
   ['COMBAT_COMMAND_ACK','COMBAT_COMMAND_REJECTED'].includes(message.type)),start,{timeout:15000});
  const packet=await reply.jsonValue(),operation=sent.get(packet.data.id);
  expect(packet.type,JSON.stringify({reason:packet.data.reason,operation})).toBe('COMBAT_COMMAND_ACK');
  expect(packet.data.mastersHunt1061).toMatchObject({originalUid:'runic-hunt-H005-019',followUid:'runic-hunt-H005-006',paid:2});
  const events=operation.enemyEvents1074;
  expect(events).toHaveLength(3);
  for(const event of events){
   expect(event.attack.etchedWeapon1061,JSON.stringify(events)).toMatchObject({weaponId:'EQ047',cardUid:event.attack.mastersHunt1061});
   const hit=packet.data.applied.find(row=>row.enemyId===event.enemyId);
   expect(hit.hpBefore-hit.hpAfter).toBe(Math.min(hit.hpBefore,event.incoming+1));
  }
  expect(events[2].attack.etchedWeapon1061.priorEventId).toBe(events[1].attack.eventId);
  await expect.poll(()=>peer.evaluate(()=>({actions:runtimeHeroState('Rowan').actions,
   first:g.tiles['2,0'].enemies[0].hp,second:g.tiles['3,0'].enemies[0].hp}))).toEqual({
    actions:1,first:packet.data.applied.find(hit=>hit.enemyId===events[1].enemyId).hpAfter,
    second:packet.data.applied.find(hit=>hit.enemyId===events[2].enemyId).hpAfter});
 }finally{await Promise.allSettled(contexts.map(ctx=>ctx.close()))}
});

test('CR183 Time Stop additional Weapon Attack carries no Action cost through room rejoin',async({browser})=>{
 test.setTimeout(110000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [owner,peer]=await Promise.all(contexts.map(ctx=>ctx.newPage())),sent=new Map();
 owner.on('websocket',socket=>socket.on('framesent',frame=>{
  try{const message=JSON.parse(frame.payload);if(message.type==='COMBAT_COMMAND')sent.set(message.data.id,message.data)}catch(_){}
 }));
 try{
  await Promise.all([open(owner),open(peer)]);
  const seed=await owner.evaluate(()=>{
   const hero='Vaelis';
   init('Q003',[hero,'Aldric']);lobbyClose();
   Object.assign(g.campaign,{instanceId32537:'native-etched-time-stop',downtime:true,day:2,
    lastQuestOutcome:{quest:'Q003',day:1,outcome:'Completed'},professionMastery3280:{Enchanting:4}});
   Object.assign(g.tiles['0,0'],{revealed:true,visited:true,traits:[],terrain:'Forest',facilities:['Enchanting Table'],enemies:[]});
   g.inventory[hero]=[{id:'LT069',kind:'loot',key:'loot:LT069',qty:2},{id:'LT064',kind:'loot',key:'loot:LT064',qty:1}];
   g.equipped[hero]={Weapon:'EQ063',Armor:null,Offhand:null,Shield:null,Accessory:[]};g.gold=50;
   ascDowntimeRules33622.act(g,hero,'Craft');
   const plan=ascDowntimeRules33622.craftState(g,hero,'CR183');
   const target=plan.targets?.find(row=>row.slot==='Weapon');
   if(!target)throw Error(JSON.stringify(plan));
   const crafted=ascDowntimeRules33622.craft(g,hero,'CR183',{targetReference:target.reference});
   if(crafted.error)throw Error(crafted.error);
   g.campaign.downtime=false;delete g.campaign.lastQuestOutcome;
   g.tiles['0,0'].enemies=[{...encounterEnemy320('E029'),hp:40,max:40,maxHp:40}];
   Object.assign(runtimeHeroState(hero),{actions:3,x:0,y:0,conditions:[],deck:[],discard:[],
    hand:['H004-020','H004-001','H004-002'].map(id=>({...HERO_RUNTIME_CARDS[hero].find(card=>card.id===id),uid:'time-stop-'+id}))});
   g.round=2;g.activeHero=hero;g.adventureStarted32723=true;
   const state=serializableGameState();state.adventureStarted32723=true;
   return state;
  });
  const code='ETCHESTOP'+Date.now();
  await fs.writeFile(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state:seed}));
  await join(owner,code,'Vaelis');await join(peer,code,'Aldric');
  await owner.evaluate(()=>ascRoomTurn33618.claim());
  await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Vaelis');
  const starting=await owner.evaluate(()=>runtimeHeroState('Vaelis').actions);
  await owner.locator('#runtimeHeroHand').getByRole('button',{name:/Time Stop/}).click();
  await expect(owner.locator('#runicTimeStopOffer1061')).toBeVisible();
  await expect(peer.locator('#runicTimeStopOffer1061')).toHaveCount(0);
  const offered=(await roomState(owner)).game.runicTimeStopOffer1061;
  expect(offered).toMatchObject({round:2});
  await open(owner);await join(owner,code,'Vaelis');
  await expect(owner.locator('#runicTimeStopOffer1061')).toBeVisible();
  expect((await roomState(owner)).game.runicTimeStopOffer1061.id).toBe(offered.id);
  expect(await owner.evaluate(()=>runtimeHeroState('Vaelis').actions)).toBe(starting-2);
  const before=await owner.evaluate(()=>runePackets.length);
  await owner.locator('[data-time-stop-card="H004-001"]').click();
  const reply=await owner.waitForFunction(start=>runePackets.slice(start).find(message=>
   ['COMBAT_COMMAND_ACK','COMBAT_COMMAND_REJECTED'].includes(message.type)),before,{timeout:10000}).catch(async failure=>{
    throw Error(JSON.stringify(await owner.evaluate(start=>({
     packets:runePackets.slice(start).map(message=>[message.type,message.data?.reason]),
     pending:g.pendingEnemyEvents1074,weapon:g.pendingWeaponAttack33621,blocked:busy(),
     hand:runtimeHeroState('Vaelis').hand.map(card=>card.id),actions:runtimeHeroState('Vaelis').actions,
     authority:ascRoomTurn33618.state(),offered:g.runicTimeStopOffer1061,log:g.adventureLog?.slice(0,15)
    }),before))+' '+failure);
   });
  const packet=await reply.jsonValue(),operation=sent.get(packet.data.id);
  expect(packet.type,JSON.stringify({reason:packet.data.reason,operation})).toBe('COMBAT_COMMAND_ACK');
  const event=operation.enemyEvents1074[0],hit=packet.data.applied[0];
  expect(operation.weaponAttack33621.runicTimeStop1061).toMatchObject({offerId:offered.id,cardUid:'time-stop-H004-001'});
  expect(event.attack.etchedWeapon1061).toMatchObject({weaponId:'EQ063',cardUid:'time-stop-H004-001'});
  expect(hit.hpBefore-hit.hpAfter).toBe(event.incoming+1);
  await expect(owner.locator('#runicTimeStopOffer1061')).toHaveCount(0);
  await expect.poll(()=>peer.evaluate(()=>g.tiles['0,0'].enemies[0].hp)).toBe(hit.hpAfter);
  const state=(await roomState(peer)).game,body=state.heroRuntimeStates.Vaelis;
  expect(body.actions).toBe(starting-2);
  expect(body.discard.map(card=>card.id)).toEqual(['H004-020','H004-001']);
  expect(state.timeStop32525.attackBonus).toEqual({Vaelis:false,Aldric:true});
  expect(state.runicTimeStopOffer1061).toBeUndefined();
  await open(owner);await join(owner,code,'Vaelis');
  expect((await roomState(owner)).game.campaign.runicTimeStopUse1061.cardUid).toBe('time-stop-H004-020');
  await expect(owner.locator('#runicTimeStopOffer1061')).toHaveCount(0);
 }finally{await Promise.allSettled(contexts.map(ctx=>ctx.close()))}
});

function stageRunicVaelisProgression({level,xp,actions,spells,enemyHealth=60}){
  const hero='Vaelis';
  init('Q003',[hero,'Aldric']);lobbyClose();
  Object.assign(g.campaign,{instanceId32537:'native-etched-vaelis-progression',downtime:true,day:2,
   lastQuestOutcome:{quest:'Q003',day:1,outcome:'Completed'},professionMastery3280:{Enchanting:4}});
  Object.assign(g.tiles['0,0'],{revealed:true,visited:true,traits:[],terrain:'Forest',facilities:['Enchanting Table'],enemies:[]});
  g.inventory[hero]=[{id:'LT069',kind:'loot',key:'loot:LT069',qty:2},{id:'LT064',kind:'loot',key:'loot:LT064',qty:1}];
  g.equipped[hero]={Weapon:'EQ063',Armor:null,Offhand:null,Shield:null,Accessory:[]};g.gold=50;
  const activity=ascDowntimeRules33622.act(g,hero,'Craft');
  if(activity.error)throw Error(activity.error);
  const plan=ascDowntimeRules33622.craftState(g,hero,'CR183'),target=plan.targets?.find(row=>row.slot==='Weapon');
  if(!target)throw Error(JSON.stringify(plan));
  const crafted=ascDowntimeRules33622.craft(g,hero,'CR183',{targetReference:target.reference});
  if(crafted.error)throw Error(crafted.error);
  g.campaign.downtime=false;delete g.campaign.lastQuestOutcome;
  const token='ENC1070-runic-progression-en001';
  g.activeEncounter320={token,id:'EN001',name:'Goblin Ambush',severity:3,origin:{x:0,y:0,hero}};
  g.tiles['0,0'].enemies=[{...encounterEnemy320('E029'),hp:enemyHealth,max:enemyHealth,maxHp:enemyHealth,encounterToken:token}];
  if(spells.some(card=>card.id==='H004-006')){
   const origin=g.tiles['0,0'];
   origin.edges.E=true;
   g.tiles['1,0']={...structuredClone(origin),name:'Connected Runic Target',edges:{W:true},revealed:true};
   g.tiles['1,0'].enemies[0].name='Connected Runic Enemy';
  }
  const physicalCard=({id,uid})=>({...HERO_RUNTIME_CARDS[hero].find(card=>card.id===id),uid});
  const deck=['H004-008','H004-009','H004-010','H004-011'].map((id,index)=>physicalCard({id,uid:'progression-reserve-'+index}));
  Object.assign(runtimeHeroState(hero),{actions,x:0,y:0,conditions:[],deck,discard:[],
   hand:[physicalCard({id:'H004-007',uid:'progression-discard'}),...spells.map(physicalCard)]});
  g.xp[hero]=xp;g.levels[hero]=level;g.round=2;g.activeHero=hero;g.adventureStarted32723=true;
  // Level 9 resumes a turn with two temporary Spell Actions already granted.
  g.roomAuthority3300={version:'3.36.21',round:2,turnHero:hero,started:{Vaelis:true,Aldric:false},
   startSeqByHero:{Vaelis:1,Aldric:0},actions:{Vaelis:actions,Aldric:0}};
  const state=serializableGameState();state.adventureStarted32723=true;
  return state;
}

function chooseRunicFixtureDiscard(page){
 page.removeAllListeners('dialog');
 page.on('dialog',dialog=>{
  const choice=dialog.message().match(/(?:^|\n)(\d+)\. (?:Arcane Barrier|Blink|Spell Reflection|Phase Shift|Temporal Stasis)\b/);
  if(choice)return dialog.accept(choice[1]);
  if(/^(?:Echo: )?(?:Arcane Bolt|Arcane Missile|Arcane Surge): choose Enemy\b/.test(dialog.message()))return dialog.accept('1');
  return dialog.dismiss();
 });
}

for(const config of [
 {name:'level-nine Spellweaver and Arcane Cascade',level:9,xp:4400,actions:5,spells:[
  {id:'H004-004',uid:'progression-conduit',name:'Arcane Surge',cost:1},
  {id:'H004-003',uid:'progression-spellweaver',name:'Frost Nova',cost:1},
  {id:'H004-006',uid:'progression-cascade',name:'Meteor Shard',cost:1},
  {id:'H004-004',uid:'progression-full-cost',name:'Arcane Surge',cost:2},
 ]},
 {name:'level-fourteen Parallel Casting once',level:14,xp:10400,actions:3,spells:[
  {id:'H004-004',uid:'progression-conduit',name:'Arcane Surge',cost:1},
  {id:'H004-001',uid:'progression-parallel',name:'Arcane Bolt',cost:0},
  {id:'H004-002',uid:'progression-after-parallel',name:'Arcane Missile',cost:1},
 ]},
])test('CR183 honors Vaelis’s '+config.name+' across room rejoin',async({browser})=>{
 test.setTimeout(110000);
 const rooms=await Promise.all([browser.newContext(),browser.newContext()]);
 const [owner,peer]=await Promise.all(rooms.map(ctx=>ctx.newPage())),sent=new Map(),wire=[];
 const {level,actions,spells}=config;
 owner.on('websocket',socket=>socket.on('framesent',frame=>{
  try{
   const {type,data}=JSON.parse(frame.payload);
   if(type==='COMBAT_COMMAND'){sent.set(data.id,data);wire.push({type,id:data.id})}
   if(type==='TURN_COMMAND')wire.push({type,id:data.id,op:data.op,delta:data.delta,reason:data.reason,pending:data.combatPending33621});
   const cards=data?.resources?.cards?.Vaelis;
   if(type==='RESOURCE_COMMAND')wire.push({type,id:data.id,baseSeq:data.baseSeq,claim:data.runicVaelisSpell1061,
    hand:cards?.hand.map(card=>card.uid),discard:cards?.discard.map(card=>card.uid)});
  }catch(_){}
 }));

 try{
  await Promise.all([open(owner),open(peer)]);chooseRunicFixtureDiscard(owner);
  const seed=await owner.evaluate(stageRunicVaelisProgression,config);
  const code='ETCHPROGRESS'+Date.now();
  await fs.writeFile(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state:seed}));
  await join(owner,code,'Vaelis');await join(peer,code,'Aldric');
  await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Vaelis');
  expect(await owner.evaluate(()=>({level:heroLevel('Vaelis'),actions:runtimeHeroState('Vaelis').actions}))).toEqual({level,actions});
  let remaining=actions,usedParallel;
  const [firstSpell,secondSpell]=spells;
  const parallelProof=level===14?{round:2,firstCardId:firstSpell.id,firstCardUid:firstSpell.uid,
   cardId:secondSpell.id,cardUid:secondSpell.uid}:undefined;
  const spent=[];
  const snapshot=game=>({actions:game.heroRuntimeStates.Vaelis.actions,
   hp:game.tiles[level===9&&spent.at(-1)===spells[2].uid?'1,0':'0,0'].enemies[0].hp,
   discarded:game.heroRuntimeStates.Vaelis.discard.map(card=>card.uid).filter(uid=>spells.some(spell=>spell.uid===uid)),
   countedSpells:game.enemyRules1074?.runicVaelisSpells1061?.resolved.map(row=>row.cardUid),
   parallel:game.enemyRules1074?.runicVaelisSpells1061?.parallel});
  const awaitCombat=(start,id)=>owner.waitForFunction(({start,id})=>runePackets.slice(start).find(message=>
   ['COMBAT_COMMAND_ACK','COMBAT_COMMAND_REJECTED'].includes(message.type)&&(!id||message.data.id===id)),{start,id},{timeout:15000})
   .then(handle=>handle.jsonValue());
  async function cast({id,uid,name,cost}){
   const before=await owner.evaluate(()=>runePackets.length),commandStart=wire.length;
   const button=owner.locator('#runtimeHeroHand').getByRole('button',{name:new RegExp(name)}).first();
   await expect(button).toHaveText(name+' · '+cost);
   await button.click();
   const packet=await awaitCombat(before);
   const command=sent.get(packet.data.id);
   if(packet.type!=='COMBAT_COMMAND_ACK'){
    const room=(await roomState(owner)).game;
    const {hand,discard,actions}=room.heroRuntimeStates.Vaelis;
    const replies=await owner.evaluate(()=>runePackets.filter(message=>/^(?:TURN|RESOURCE|COMBAT)_COMMAND_(?:ACK|REJECTED)$/.test(message.type))
     .slice(-14).map(message=>({type:message.type,id:message.data.id,reason:message.data.reason,duplicate:message.data.duplicate})));
    expect(packet.type,JSON.stringify({reason:packet.data.reason,command,actions,hand:hand.map(card=>card.uid),discard:discard.map(card=>card.uid),
     spends:room.enemyRules1074?.heroActionSpends?.Vaelis,wire:wire.slice(-14),replies})).toBe('COMBAT_COMMAND_ACK');
   }
   const event=command.enemyEvents1074.find(row=>row.attack?.equipmentCard1061===id),hit=packet.data.applied[0];
   const etching=event.attack.etchedWeapon1061;
   expect(etching).toMatchObject({weaponId:'EQ063',cardId:id,cardUid:uid});
   if(spent.length===1||spent.length===2)expect(etching.progressionCast).toEqual({cardId:id,cardUid:uid,round:2,previous:spent.length});
   else expect(etching.progressionCast).toBeUndefined();
   if(spent.length===0)expect(etching.spellweaverCast).toEqual({cardId:id,cardUid:uid,round:2});
   const parallel=spent.length===1?parallelProof:undefined;
   expect(etching.parallelCast).toEqual(parallel);
   if(parallel)usedParallel=parallel;
   if(level===14)expect(wire.slice(commandStart).filter(packet=>packet.op==='ADJUST_ACTIONS')
    .reduce((sum,packet)=>sum-packet.delta,0)).toBe(cost);
   expect(hit.hpBefore-hit.hpAfter).toBe(event.incoming+1);
   remaining-=cost;spent.push(uid);
   const expected={actions:remaining,hp:hit.hpAfter,discarded:[...spent],countedSpells:spent.slice(0,3),parallel:usedParallel};
   await expect.poll(async()=>snapshot((await roomState(peer)).game)).toEqual(expected);
   return {command,expected};
  }
  await cast(spells[0]);
  const second=await cast(spells[1]);
  await open(owner);chooseRunicFixtureDiscard(owner);await join(owner,code,'Vaelis');
  if((await owner.evaluate(()=>ascRoomTurn33618.state()?.turnHero))!=='Vaelis')await owner.evaluate(()=>ascRoomTurn33618.claim());
  await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Vaelis');
  expect(snapshot((await roomState(owner)).game)).toEqual(second.expected);
  const third=await cast(spells[2]);
  const replayed=level===14?second.command:third.command;
  const replayFrom=await owner.evaluate(command=>{const from=runePackets.length;mpSend('COMBAT_COMMAND',command);return from},replayed);
  const replay=await awaitCombat(replayFrom,replayed.id);
  expect(replay.type).toBe('COMBAT_COMMAND_ACK');
  expect(replay.data.duplicate).toBe(true);
  expect(snapshot((await roomState(peer)).game)).toEqual(third.expected);
  if(spells[3])await cast(spells[3]);
 }finally{await Promise.allSettled(rooms.map(ctx=>ctx.close()))}
});

test('CR183 Master of Reality resolves exactly three free Weapon Spell echoes in a room',async({browser})=>{
 test.setTimeout(110000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage())),sent=[];
 const spells=[
  {id:'H004-004',uid:'reality-surge',name:'Arcane Surge',cost:1},
  {id:'H004-001',uid:'reality-bolt',name:'Arcane Bolt',cost:0},
  {id:'H004-002',uid:'reality-missile',name:'Arcane Missile',cost:1},
  {id:'H004-006',uid:'reality-meteor',name:'Meteor Shard',cost:2},
 ];
 owner.on('websocket',socket=>socket.on('framesent',frame=>{
  try{
   const {type,data}=JSON.parse(frame.payload);
   if(['TURN_COMMAND','COMBAT_COMMAND','MECHANICS_COMMAND'].includes(type))sent.push({type,data});
  }catch(_){}
 }));
 const response=async(start,type,id)=>{
  const handle=await owner.waitForFunction(({start,type,id})=>runePackets.slice(start).find(message=>
   [type+'_ACK',type+'_REJECTED'].includes(message.type)&&(!id||message.data.id===id)),{start,type,id},{timeout:15000});
  return handle.jsonValue();
 };
 const use=game=>game.campaign.runicMasterRealityUses1061?.Q003;
 const echoes=game=>Object.values(game.runicMasterReality1061?.echoes||{});
 const heroState=game=>game.heroRuntimeStates.Vaelis;
 const enemyHp=(game,cardId)=>game.tiles[cardId==='H004-006'?'1,0':'0,0'].enemies[0].hp;
 const ability=owner.locator('#heroAbilities3360 button[data-lv3360="16"]');
 const hand=owner.locator('#runtimeHeroHand');
 try{
  await Promise.all([open(owner),open(peer)]);chooseRunicFixtureDiscard(owner);
  const seed=await owner.evaluate(stageRunicVaelisProgression,{level:16,xp:13500,actions:5,enemyHealth:90,spells});
  const code='ETCHREALITY'+Date.now();
  await fs.writeFile(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state:seed}));
  await join(owner,code,'Vaelis');await join(peer,code,'Aldric');
  await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Vaelis');
  expect(await owner.evaluate(()=>({level:heroLevel('Vaelis'),actions:runtimeHeroState('Vaelis').actions}))).toEqual({level:16,actions:5});
  const activateFrom=await owner.evaluate(()=>runePackets.length);
  await ability.click();
  const started=await response(activateFrom,'MECHANICS_COMMAND');
  expect(started.type,started.data.reason).toBe('MECHANICS_COMMAND_ACK');
  expect(started.data.result).toMatchObject({masterReality:true,cost:1});
  const activation=sent.find(packet=>packet.type==='MECHANICS_COMMAND'&&packet.data.id===started.data.id);
  expect(activation.data.op).toBe('RUNIC_MASTER_REALITY_1061');
  const active=(await roomState(peer)).game;
  expect(use(active)).toMatchObject({commandId:activation.data.id,round:2});
  expect(echoes(active)).toEqual([]);
  expect(heroState(active).actions).toBe(4);
  await expect(ability).toBeDisabled();

  let actions=4;
  async function cast(spell,echo){
   const replyStart=await owner.evaluate(()=>runePackets.length),wireStart=sent.length;
   const label=echo?'Echo: '+spell.name:spell.name,cost=echo?0:spell.cost;
   const button=hand.getByRole('button',{name:label+' · '+cost,exact:true});
   await expect(button).toBeEnabled();
   await button.click();
   const packet=await response(replyStart,'COMBAT_COMMAND');
   const command=sent.find(message=>message.type==='COMBAT_COMMAND'&&message.data.id===packet.data.id)?.data;
   expect(packet.type,JSON.stringify({reason:packet.data.reason,command})).toBe('COMBAT_COMMAND_ACK');
   const event=command.enemyEvents1074.find(row=>row.attack?.equipmentCard1061===spell.id);
   const hit=packet.data.applied.find(row=>row.enemyId===event.enemyId);
   expect(event.attack.etchedWeapon1061).toMatchObject({weaponId:'EQ063',cardId:spell.id,cardUid:echo?.uid??spell.uid});
   expect(hit.hpBefore-hit.hpAfter).toBe(event.incoming+1);
   expect(sent.slice(wireStart).filter(({type,data})=>type==='TURN_COMMAND'&&data.op==='ADJUST_ACTIONS')
    .reduce((sum,{data})=>sum-data.delta,0)).toBe(cost);
   if(echo)expect(command.weaponAttack33621.runicRealityEcho1061).toEqual({
    cardUid:echo.uid,cardId:spell.id,sourceUid:spell.uid,
   });
   else expect(command.weaponAttack33621?.runicRealityEcho1061).toBeUndefined();
   actions-=cost;
   await expect.poll(async()=>{
    const game=(await roomState(peer)).game;
    return [heroState(game).actions,enemyHp(game,spell.id)];
   }).toEqual([actions,hit.hpAfter]);
   return command;
  }

  const originals=[];
  for(const [index,spell] of spells.entries()){
   await cast(spell);
   originals.push(spell.uid);
   const after=(await roomState(peer)).game;
   expect(after.enemyRules1074.runicVaelisSpells1061.resolved.map(card=>card.cardUid)).toEqual(originals.slice(0,3));
   if(index===3){
    expect(echoes(after).length).toBe(3);
    expect(echoes(after).some(echo=>echo.sourceUid===spell.uid)).toBe(false);
    break;
   }
   expect(echoes(after).length).toBe(index+1);
   const offered=echoes(after).find(echo=>echo.sourceUid===spell.uid);
   expect(offered).toEqual({uid:expect.stringMatching(/^RUNICECHO-/),sourceUid:spell.uid,cardId:spell.id,used:false});
   expect(heroState(after).hand).toContainEqual(expect.objectContaining({uid:offered.uid,name:'Echo: '+spell.name,cost:0}));
   if(index===0){
    await open(owner);chooseRunicFixtureDiscard(owner);await join(owner,code,'Vaelis');
    if((await owner.evaluate(()=>ascRoomTurn33618.state()?.turnHero))!=='Vaelis')await owner.evaluate(()=>ascRoomTurn33618.claim());
    await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Vaelis');
    const restored=(await roomState(owner)).game;
    expect(use(restored)).toEqual(use(active));
    expect(echoes(restored)).toEqual([offered]);
    await expect(ability).toBeDisabled();
   }
   const command=await cast(spell,offered);
   const resolved=(await roomState(peer)).game;
   expect(echoes(resolved).length).toBe(index+1);
   expect(echoes(resolved).find(echo=>echo.uid===offered.uid)).toEqual({...offered,used:true});
   expect(resolved.enemyRules1074.runicVaelisSpells1061.resolved.map(card=>card.cardUid)).toEqual(originals);
   const {deck,hand,discard}=heroState(resolved);
   expect([...deck,...hand,...discard].some(card=>card.uid===offered.uid)).toBe(false);
   if(index===0){
    const replayFrom=await owner.evaluate(command=>{const from=runePackets.length;mpSend('COMBAT_COMMAND',command);return from},command);
    const replay=await response(replayFrom,'COMBAT_COMMAND',command.id);
    expect(replay.type).toBe('COMBAT_COMMAND_ACK');
    expect(replay.data.duplicate).toBe(true);
    const replayed=(await roomState(peer)).game;
    expect([heroState(replayed).actions,enemyHp(replayed)]).toEqual([actions,enemyHp(resolved)]);
    expect(echoes(replayed)).toEqual(echoes(resolved));
   }
  }
  const completed=(await roomState(peer)).game;
  expect(heroState(completed).actions).toBe(0);
  expect(echoes(completed).map(({sourceUid,used})=>({sourceUid,used}))).toEqual(
   spells.slice(0,3).map(spell=>({sourceUid:spell.uid,used:true})));
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

test('EQ041 native solo names the exact Twin Strike target and can decline without losing the Basic Attack',async({page})=>{
 await open(page);
 page.removeAllListeners('dialog');
 const dialogs=[];
 page.on('dialog',dialog=>{dialogs.push(dialog.message());return dialog.dismiss()});
 await page.evaluate(prepareEtching,{online:false,hero:'Aldric'});
 await page.evaluate(()=>{
  Object.assign(g.equipped.Aldric,{Weapon:'EQ041',Shield:null,Offhand:null});
  g.campaign.downtime=false;delete g.campaign.lastQuestOutcome;
  g.tiles['0,0'].enemies=[{...encounterEnemy320('E029'),name:'Adjacent Raider',hp:40,maxHp:40,armor:0}];
  render();
 });
 const attack=page.locator('#attack'),dialog=page.getByRole('dialog',{name:'Twinfang Blades — Twin Strike'});
 const state=()=>page.evaluate(()=>({
  actions:g.actions,hp:g.tiles['0,0'].enemies[0].hp,
  use:g.equipmentLoot33612?.eq041Turn1061??null
 }));
 const before=await state();
 await attack.click();
 await expect(dialog.getByRole('button',{name:'Adjacent Raider',exact:true})).toBeVisible();
 await dialog.getByRole('button',{name:'Decline Twin Strike',exact:true}).click();
 await expect(dialog).toBeHidden();
 await expect.poll(state).toMatchObject({actions:2,use:null});
 const afterDecline=await state(),firstDamage=before.hp-afterDecline.hp;
 expect(firstDamage).toBeGreaterThan(1);
 await attack.click();
 await dialog.getByRole('button',{name:'Adjacent Raider',exact:true}).click();
 await expect(dialog).toBeHidden();
 await expect.poll(state).toMatchObject({actions:1,hp:afterDecline.hp-(2*firstDamage-1)});
 const settled=await state();
 expect(settled.use).toBeTruthy();
 await attack.click();
 await expect.poll(state).toEqual({actions:0,hp:settled.hp-firstDamage,use:settled.use});
 await expect(dialog).toBeHidden();
 expect(dialogs).toEqual([]);
});

for(const [online,prevented] of [[false,false],[true,false],[false,true],[true,true]])test(
 `EQ041 native Flurry follows both Basic hits, then settles First Visit in ${online?'hosted':'solo'} play${prevented?' after Ethereal Form prevents the first hit':''}`,async({page})=>{
 test.setTimeout(60000);
 const nativeDialogs=[],combat=[];
 await open(page);
 page.removeAllListeners('dialog');
 page.on('dialog',dialog=>{nativeDialogs.push(dialog.message());return dialog.dismiss()});
 page.on('websocket',socket=>socket.on('framesent',frame=>{
  const packet=JSON.parse(String(frame.payload));
  if(packet.type==='COMBAT_COMMAND')combat.push(packet.data);
 }));
 const prepared=await page.evaluate(({online,prevented,prepare})=>{
  (0,eval)('('+prepare+')')({online,hero:'Aldric'});
  Object.assign(g.equipped.Aldric,{Weapon:'EQ041',Shield:null,Offhand:null});
  g.campaign.downtime=false;delete g.campaign.lastQuestOutcome;
  const start=g.tiles['0,0'];
  const next={...structuredClone(start),id:'L001',name:'Flurry Trail',edges:{W:true},visited:false,enc:false,
   firstVisitUsed:false,firstVisitTriggered:false,revealed:true,revealResolved:true,enemies:[]};
  start.edges={E:true};
  const hp=prevented?2:Number(activeAttackValue())+2;
  start.enemies=[{...encounterEnemy320(prevented?'E031':'E001'),name:'Paired Raider',hp,maxHp:hp,armor:0}];
  g.tiles={'0,0':start,'1,0':next};
  g.actions=3;
  render();
  return serializableGameState();
 },{online,prevented,prepare:prepareEtching.toString()});
 if(online){
  const room='PAIRED-FLURRY-'+Date.now();
  await fs.writeFile(path.join(server.dir,room+'.json'),JSON.stringify({room,state:prepared}));
  await join(page,room,'Aldric');
  await page.evaluate(()=>ascRoomTurn33618.claim());
  await page.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
 }
 const twin=page.getByRole('dialog',{name:'Twinfang Blades — Twin Strike'});
 const flurry=page.getByRole('button',{name:'Flurry → Flurry Trail · 0 Actions',exact:true});
 await expect(flurry).toHaveCount(0);
 await page.locator('#attack').click();
 await expect(twin.getByRole('button',{name:'Paired Raider',exact:true})).toBeVisible();
 if(prevented){
  const {hp,recordedRound,round}=await page.evaluate(()=>{
   const target=g.tiles['0,0'].enemies[0];
   return {hp:target.hp,recordedRound:target.enemyState1074?.receipts?.EtherealForm,round:String(g.round)};
  });
  expect(hp).toBe(2);
  expect(recordedRound).toBe(round);
 }
 await expect(flurry).toHaveCount(0);
 await twin.getByRole('button',{name:'Paired Raider',exact:true}).click();
 await expect(flurry).toBeEnabled();
 const state=()=>page.evaluate(()=>({x:g.hero.x,actions:g.actions,remaining:g.tiles['0,0'].enemies.length,
  arrival:ascFirstVisit1061.rows(g).L001?.stage,declined:ascFirstVisit1061.rows(g).L001?.declined??false}));
 await expect.poll(state).toMatchObject({x:0,actions:2,remaining:0});
 if(online){
  const paired=combat.find(packet=>packet.enemyEvents1074.some(event=>event.attack?.twinfangStrike1061));
  expect(paired?.enemyEvents1074).toHaveLength(2);
  const [first,second]=paired.enemyEvents1074;
  expect(second.enemyId).toBe(first.enemyId);
  if(prevented)expect(first.afterDamage).toBe(0);
  expect(second.attack.twinfangStrike1061).toEqual({priorEventId:first.attack.eventId,weapon:'EQ041'});
 }
 await flurry.click();
 const arrival=page.locator('#firstVisitDialog1061').filter({hasText:'Trailside Bearings'});
 await expect(arrival.getByRole('heading',{name:'Trailside Bearings',exact:true})).toBeVisible();
 await arrival.getByRole('button',{name:'Decline this feature',exact:true}).click();
 await expect(arrival).toBeHidden();
 await expect.poll(state).toEqual({x:1,actions:2,remaining:0,arrival:'used',declined:true});
 await expect(page.getByRole('button',{name:'Finish Flurry',exact:true})).toHaveCount(0);
 expect(nativeDialogs).toEqual([]);
});

for(const [online,prevented,hero='Aldric'] of [[false,false],[true,false],[false,true],[true,true],[false,false,'Rowan'],[true,false,'Rowan']])
test(`EQ048 ordinary Mobile Archer and Rapid Shot use one paid Attack and refresh in the same Round (${online?'room':'solo'}${prevented?', prevented opening':''}${hero==='Rowan'?', Rowan Runtime Hero':''})`,async({browser})=>{
 const contexts=await Promise.all(Array.from({length:online?2:1},()=>browser.newContext()));
 const [page,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 const dialogs=[],wire=[];
 page.on('websocket',socket=>socket.on('framesent',({payload})=>{
  try{const packet=JSON.parse(payload);if(packet.type==='COMBAT_COMMAND')wire.push(packet.data)}catch(_){}
 }));
 try{
 await Promise.all([open(page),...(peer?[open(peer)]:[])]);
 page.on('dialog',async dialog=>{dialogs.push(dialog.message());await dialog.dismiss()});
 const seed=await page.evaluate(({online,prevented,hero})=>{
  init('Q003',online?[hero,'Lyra']:[hero]);lobbyClose();
  if(!online)lobbySetMultiplayerControls('local','LOCALRECURVEBOW',hero);
  Object.assign(g.campaign,{instanceId32537:'rapid-shot-actual-turn',downtime:false,day:2});
  Object.assign(g,{round:2,activeHero:hero,adventureStarted32723:true,hero:{x:0,y:0}});
  const owner=ascStatusRules33627.body(g,hero);
  owner.actions=5;
  Object.assign(g.equipped[hero],{Weapon:null,Shield:null,Offhand:null,Accessory:[]});
  const bow=g.equipmentDecks.Rare.indexOf('EQ048'),orb=g.lootDeck.indexOf('LT150');
  if(bow<0||orb<0)throw Error('Missing the physical Recurve Bow or Orb of Ages.');
  g.equipmentDecks.Rare.splice(bow,1);g.lootDeck.splice(orb,1);
  addInventoryItem(hero,'EQ048','equipment',1);equipInventoryItem(hero,'equipment:EQ048');
  addInventoryItem(hero,'LT150','loot',1);
  const tile=(id,name,edges)=>({...structuredClone(LOCS.find(row=>row.id===id)),name,edges,enemies:[],enc:false,
   visited:true,revealed:true,revealResolved:true});
  g.tiles={'0,0':tile('L001','Recurve starting road',{E:true}),
   '1,0':tile('L005','Recurve firing road',{W:true,E:true}),'2,0':tile('L013','Recurve target road',{W:true})};
  g.tiles['2,0'].enemies=['First Raider','Second Raider'].map((name,index)=>({...encounterEnemy320(!index&&prevented?'E031':'E001'),
   name,enemyUid1074:`named-recurve-raider-${index}`,hp:50,max:50,maxHp:50,armor:0}));
  ascStatus33627.syncSolo();render();
  const state=serializableGameState();state.adventureStarted32723=true;
  if(online)state.game.roomAuthority3300={version:'3.36.21',turnProtocol:'room-turn-owner-v2',
   round:g.round,phase:'Hero Phase',turnHero:hero,seq:4,activationSeq:1,
   actions:{[hero]:5,Lyra:3},started:{[hero]:true,Lyra:false},passed:{[hero]:false,Lyra:false},startSeqByHero:{[hero]:1,Lyra:0}};
  return {state,base:heroAttackValueFor(hero)};
 },{online,prevented,hero});
 const {base}=seed,room='RECURVEBOW'+Date.now();
 const openingDamage=prevented?0:base;
 if(peer){
  await fs.writeFile(path.join(server.dir,room+'.json'),JSON.stringify({room,state:seed.state}));
  await join(page,room,hero);await join(peer,room,'Lyra');
 }
 const view=()=> (peer||page).evaluate(hero=>{
  const S=ascStatusRules33627,unit=S.body(g,hero);
  return {round:g.round,actions:unit.actions,x:S.position(g,hero).x,
   activation:g.roomAuthority3300?S.activationToken(g,hero):unit.statusActivation33627?.start,
   health:Object.fromEntries(ascEnemyWorld1074.all(g).map(({en})=>[en.name,en.hp]))};
 },hero);
 const initial=await view();expect(initial).toMatchObject({actions:5,x:0,health:{'First Raider':50,'Second Raider':50}});
 await page.locator('#board .tile[data-key="1,0"] .tname').click();
 await expect.poll(view).toMatchObject({actions:4,x:1});
 const target=page.getByRole('dialog',{name:'Choose attack target',exact:true});
 const rapid=page.getByRole('dialog',{name:'Recurve Bow — Rapid Shot',exact:true});
 const strike=async()=>{await page.locator('#attack').click();await target.getByRole('button',{name:'First Raider',exact:true}).click()};
 await strike();
 await expect(rapid.getByRole('button',{name:'First Raider',exact:true})).toHaveCount(0);
 await rapid.getByRole('button',{name:'Keep first Attack',exact:true}).click();
 await expect.poll(view).toMatchObject({actions:3,x:1,health:{'First Raider':50-openingDamage,'Second Raider':50}});
 await strike();await rapid.getByRole('button',{name:'Second Raider',exact:true}).click();
 const after={...initial,actions:2,x:1,health:{'First Raider':50-openingDamage-base,'Second Raider':51-base}};
 const paidRapidShot=()=>wire.find(message=>message.enemyEvents1074?.some(row=>row.attack?.rapidShot1061));
 if(peer){
  await expect.poll(paidRapidShot).toBeTruthy();
  const shot=paidRapidShot();
  expect(shot.weaponAttack33621?.enemyId).toBe(shot.enemyEvents1074[0].enemyId);
 }
 await expect.poll(view).toEqual(after);
 if(peer){
  const shot=paidRapidShot();
  expect(shot?.enemyEvents1074).toHaveLength(2);
  expect(shot?.enemyEvents1074[1].attack.rapidShot1061).toMatchObject({weaponId:'EQ048',priorEventId:shot?.enemyEvents1074[0].attack.eventId});
  await open(page);await join(page,room,hero);
  if((await page.evaluate(()=>ascRoomTurn33618.state()?.turnHero))!==hero){
   await page.evaluate(()=>ascRoomTurn33618.claim());
  }
  await page.waitForFunction(hero=>{
   const turn=ascRoomTurn33618.state();
   return turn?.turnHero===hero&&!turn.resolving&&turn.actions?.[hero]===2;
  },hero);
 }else{
  const save=await page.evaluate(()=>buildSaveFile('Recurve Bow after using Rapid Shot'));
  await page.evaluate(payload=>applyLoadedSave(payload),save);
 }
 await expect.poll(view).toEqual(after);
 await strike();
 await expect.poll(view).toMatchObject({actions:1,health:{'First Raider':50-openingDamage-2*base,'Second Raider':51-base}});
 await expect(rapid).toHaveCount(0);
 const orb=page.getByRole('button',{name:'End turn / Orb of Ages',exact:true});
 await orb.click();
 await page.waitForFunction(hero=>g.extraTurns33621?.active?.[hero]==='LT150',hero);
 await expect.poll(async()=>(await view()).activation).not.toBe(initial.activation);
 const extra=await view();expect(extra.round).toBe(initial.round);
 await strike();await rapid.getByRole('button',{name:'Second Raider',exact:true}).click();
 await expect.poll(view).toMatchObject({round:initial.round,actions:extra.actions-1,x:1,
  health:{'First Raider':50-openingDamage-3*base,'Second Raider':52-2*base}});
 expect(dialogs).toEqual([]);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});
