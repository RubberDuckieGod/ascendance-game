'use strict';
const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises'),os=require('node:os'),net=require('node:net'),path=require('node:path');
const {spawn}=require('node:child_process'),{once}=require('node:events');
let server;
test.beforeAll(async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-one-shot-'));
 const socket=net.createServer().listen(0,'127.0.0.1');await once(socket,'listening');
 const port=socket.address().port;await new Promise(resolve=>socket.close(resolve));
 const child=spawn(process.execPath,['--preserve-symlinks','server.js'],{cwd:path.join(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let logs='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',chunk=>logs=(logs+chunk).slice(-8000));
 server={dir,child,url:`http://127.0.0.1:${port}/`};
 await expect.poll(async()=>{if(child.exitCode!==null)throw Error(logs);try{return (await fetch(server.url+'health')).ok}catch(_){return false}}).toBe(true);
});
test.afterAll(async()=>{
 if(!server)return;
 if(server.child.exitCode===null&&server.child.signalCode===null){const done=once(server.child,'exit');server.child.kill();await done}
 await fs.rm(server.dir,{recursive:true,force:true});
});
async function visit(page){
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascRowanOneShot1061&&window.ascEnemyRuntime1074?.ready());
 await page.evaluate(()=>{
  window.oneShotPackets=[];
  const before=mpHandleMessage;
  mpHandleMessage=function(packet){oneShotPackets.push(packet);return before.apply(this,arguments)};
 });
}
const shotChoice=page=>page.getByRole('dialog',{name:'One Shot, One Legend',exact:true});
async function markQuarry(page,location){
 await page.locator('#runtimeHeroHand').getByRole('button',{name:/Predator.s Mark/}).click();
 await page.getByRole('dialog',{name:'Predator’s Mark: choose an Enemy',exact:true})
  .getByRole('button',{name:`Goblin Champion — ${location}`,exact:true}).click();
}
function guardShotDialog(page,messages){
 page.on('dialog',dialog=>{
  if(dialog.message().includes('One Shot, One Legend')){
   messages.push(dialog.message());return dialog.dismiss();
  }
  return dialog.type()==='prompt'?dialog.accept('1'):dialog.accept();
 });
}
async function join(page,room,hero){
 await page.evaluate(({room,hero})=>{lobbySetMultiplayerControls('remote',room,hero);mpFreshNewGame32529=false;mpConnect()},{room,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}
function setup({local,maul=false}){
 init('Q003',['Rowan','Aldric']);lobbyClose();
 if(local)lobbySetMultiplayerControls('local','LOCAL','Rowan');
 Object.assign(g.campaign,{instanceId32537:'native-quarry-one-shot',downtime:false});
 g.xp.Rowan=13500;g.levels.Rowan=16;g.activeHero='Rowan';g.round=2;g.adventureStarted32723=true;
 const tile=g.tiles['0,0'],body=runtimeHeroState('Rowan');
 const quarry={...encounterEnemy320('E015'),hp:50,max:50,maxHp:50,armor:99};
 Object.assign(tile,{name:'Quarry Approach',id:'L001',enemies:[],edges:{E:true},revealed:true,visited:true});
 g.tiles['1,0']={...structuredClone(tile),name:'Guard Position',id:'L003',edges:{W:true},enemies:[]};
 const mark=HERO_RUNTIME_CARDS.Rowan.find(card=>card.id==='H005-007');
 Object.assign(body,{x:0,y:0,actions:3,conditions:[],hand:[{...mark,uid:'one-shot-native-mark'}],
  deck:body.deck.filter(card=>card.id!==mark.id),discard:body.discard.filter(card=>card.id!==mark.id)});
 const weapon=maul?'EQ023':'EQ046';
 if(maul){
  const rare=g.equipmentDecks.Rare,stocked=rare.indexOf(weapon);
  if(stocked<0)throw Error('The fixture needs the one physical Rare Maul.');
  rare.splice(stocked,1);addInventoryItem('Rowan',weapon,'equipment',1);
  equipInventoryItem('Rowan','equipment:'+weapon);
  if(g.equipped.Rowan.Weapon!==weapon)throw Error('Rowan did not equip the physical Maul.');
  const ember=g.lootDeck.indexOf('LT147');
  if(ember<0)throw Error('The fixture needs the physical Dragonfire Ember.');
  g.lootDeck.splice(ember,1);addInventoryItem('Rowan','LT147','loot',1);
 }else{
  Object.assign(g.equipped.Rowan,{Weapon:weapon,Offhand:null,Shield:null,Accessory:[]});
  for(const deck of Object.values(g.equipmentDecks)){
   const index=deck.indexOf(weapon);if(index>=0)deck.splice(index,1);
  }
 }
 Object.assign(g.campaign,{downtime:true,day:2,lastQuestOutcome:{quest:'Q003',day:1,outcome:'Completed'},
  professionMastery3280:{Enchanting:4},afterQuestExplore32920:{active:false}});
 tile.facilities=['Enchanting Table'];g.gold=50;
 g.inventory.Rowan.push({key:'loot:LT069',id:'LT069',kind:'loot',qty:2},{key:'loot:LT064',id:'LT064',kind:'loot',qty:1});
 if(ascDowntimeRules33622.act(g,'Rowan','Craft').error)throw Error('The etching requires Rowan’s actual Craft activity.');
 const target=ascDowntimeRules33622.craftState(g,'Rowan','CR183').targets?.find(row=>row.slot==='Weapon');
 const mount=ascDowntimeRules33622.craft(g,'Rowan','CR183',{targetReference:target?.reference});
 if(mount.error||ascEquipmentInstances1061.weaponEtchingDamage(g,'Rowan',weapon)!==1)throw Error(mount.error||'The Weapon was not etched.');
 g.campaign.downtime=false;delete g.campaign.lastQuestOutcome;
 g.tiles[maul?'0,0':'1,0'].enemies=[quarry];
 render();
 const state=serializableGameState();state.adventureStarted32723=true;
 return state;
}
function state(){
 const body=runtimeHeroState('Rowan');
 return {quarry:g.rowanQuarry1061,shot:g.rowanOneShot1061,instance:g.equippedInstances1061.Rowan.Weapon.instanceId,actions:body.actions,hp:g.tiles['1,0'].enemies[0]?.hp,discard:body.discard.map(card=>card.uid)};
}
for(const online of [false,true])test(`CR183 adds one to the exact Bow on Rowan’s One Shot, One Legend against his paid Quarry in ${online?'two clients':'solo'}`,async({browser})=>{
 test.setTimeout(90000);
 const rooms=await Promise.all(Array.from({length:online?2:1},()=>browser.newContext()));
 const [rowan,peer]=await Promise.all(rooms.map(context=>context.newPage())),sent=[],nativeShots=[];
 try{
  guardShotDialog(rowan,nativeShots);
  rowan.on('websocket',socket=>socket.on('framesent',frame=>{
   try{const packet=JSON.parse(frame.payload);if(packet.type==='MECHANICS_COMMAND')sent.push(packet.data)}catch(_){}
  }));
  await visit(rowan);
  const seed=await rowan.evaluate(setup,{local:!online});
  const room='ONESHOT'+Date.now();
  if(peer){
   await visit(peer);
   await fs.writeFile(path.join(server.dir,room+'.json'),JSON.stringify({room,state:seed}));
   await join(rowan,room,'Rowan');await join(peer,room,'Aldric');
   await rowan.evaluate(()=>ascRoomTurn33618.claim());
   await rowan.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Rowan');
  }
  const original=await rowan.evaluate(state);
  await markQuarry(rowan,'Guard Position');
  await expect.poll(async()=>(await rowan.evaluate(state)).quarry?.enemyId).toBeTruthy();
  const marked=await rowan.evaluate(state),oracle=await rowan.evaluate(()=>{
   const quarry=ascEnemyWorld1074.find(g,g.rowanQuarry1061.enemyId,false);
   const attack={attackerId:'Rowan',isAttack:true,weaponAttack:true,ranged:true,melee:false,equipmentCard1061:'H005-L16'};
   const base=ascEnemyHeroAttack1074.preview(g,'Rowan',{key:quarry.key}).attackValue;
   const empowered=base+7-ascEnemyWorld1074.enemyAttackPenalty(g,quarry.en,attack);
   return empowered+ascHealingSummonsRules33627.rowanAttackQuote(g,'Rowan',quarry.en,{withoutBonus:empowered,minimum:1,armor:0}).adjustment+1;
  });
  expect(marked.actions).toBe(original.actions-1);
  const button=rowan.locator('#heroAbilities3360 button[data-lv3360="16"]');
  const choice=shotChoice(rowan);
  await expect(button).toBeEnabled();await button.click();
  await expect(choice.getByRole('button',{name:'Attack Goblin Champion',exact:true})).toBeVisible();
  if(peer)await expect(shotChoice(peer)).toHaveCount(0);
  await choice.getByRole('button',{name:'Keep Ability',exact:true}).click();
  await expect(choice).toHaveCount(0);
  expect(await rowan.evaluate(state)).toEqual(marked);
  expect(sent.filter(command=>command.op==='ROWAN_ONE_SHOT_1061')).toHaveLength(0);
  await button.click();
  await choice.getByRole('button',{name:'Attack Goblin Champion',exact:true}).click();
  await expect.poll(async()=>(await rowan.evaluate(state)).shot?.damage).toBe(oracle);
  expect(nativeShots).toEqual([]);
  const accepted=await rowan.evaluate(state);
  const canonicalId=await rowan.evaluate(uid=>{
   const target=ascEnemyWorld1074.find(g,uid,false);
   return target.en.roomEnemyId3301||target.uid;
  },marked.quarry.enemyId);
  expect(accepted.shot).toMatchObject({quarryId:canonicalId,weapon:{id:'EQ046',instanceId:original.instance},etched:true,
   hpBefore:50,hpAfter:50-oracle,damage:oracle,round:2});
  expect(accepted.actions).toBe(marked.actions);
  expect(accepted.discard).toContain('one-shot-native-mark');
  await expect(button).toBeDisabled();
  if(peer){
   await expect.poll(()=>peer.evaluate(state)).toEqual(accepted);
   const command=sent.find(cmd=>cmd.op==='ROWAN_ONE_SHOT_1061');
   expect(command.enemyId).toBe(canonicalId);
   await visit(rowan);await join(rowan,room,'Rowan');
   await expect.poll(()=>rowan.evaluate(state)).toEqual(accepted);
   await rowan.evaluate(command=>mpSend('MECHANICS_COMMAND',command),command);
   await rowan.waitForFunction(id=>oneShotPackets.some(packet=>packet.type==='MECHANICS_COMMAND_ACK'&&packet.data.id===id&&packet.data.duplicate),command.id);
   await expect.poll(()=>peer.evaluate(state)).toEqual(accepted);
  }
 }finally{await Promise.allSettled(rooms.map(context=>context.close()))}
});

function maulState(){
 const body=runtimeHeroState('Rowan'),quarry=g.rowanQuarry1061,shot=g.rowanOneShot1061;
 const target=ascEnemyWorld1074.find(g,shot?.enemyId||quarry?.enemyId,false);
 return {quarry,shot,health:target?.en.hp,tileKey:target?.key,actions:body.actions,discard:body.discard.map(card=>card.uid),
  maul:ascMaulOfTheMountain1061.pending(g,'Rowan'),weapon:g.equippedInstances1061.Rowan.Weapon.instanceId,
  ember:g.dragonfireEmber1061?.Rowan,emberCopies:g.inventory.Rowan.find(row=>row.id==='LT147')?.qty};
}

for(const online of [false,true])test(`Rowan’s etched Maul resolves a paid Quarry One Shot and ${online?'preserves Decline through room rejoin':'pushes from the same Location in solo'}`,async({browser})=>{
 test.setTimeout(90000);
 const contexts=await Promise.all(Array.from({length:online?2:1},()=>browser.newContext()));
 const [rowan,peer]=await Promise.all(contexts.map(context=>context.newPage())),sent=[],nativeShots=[];
 try{
  guardShotDialog(rowan,nativeShots);
  rowan.on('websocket',socket=>socket.on('framesent',frame=>{
   try{const packet=JSON.parse(frame.payload);if(packet.type==='MECHANICS_COMMAND')sent.push(packet.data)}catch(_){}
  }));
  await visit(rowan);
  const seed=await rowan.evaluate(setup,{local:!online,maul:true});
  const room='ROWANMAUL'+Date.now();
  if(peer){
   await visit(peer);
   await fs.writeFile(path.join(server.dir,room+'.json'),JSON.stringify({room,state:seed}));
   await join(rowan,room,'Rowan');await join(peer,room,'Aldric');
   await rowan.evaluate(()=>ascRoomTurn33618.claim());
   await rowan.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Rowan');
  }
  const initial=await rowan.evaluate(maulState);
  expect(initial).toMatchObject({actions:3,maul:[],emberCopies:1});
  await markQuarry(rowan,'Quarry Approach');
  await expect.poll(async()=>(await rowan.evaluate(maulState)).quarry?.enemyId).toBeTruthy();
  const marked=await rowan.evaluate(maulState);
  expect(marked).toMatchObject({actions:2,health:50,tileKey:'0,0',discard:['one-shot-native-mark']});
  const oracle=await rowan.evaluate(()=>{
   const quarry=ascEnemyWorld1074.find(g,g.rowanQuarry1061.enemyId,false);
   const attack={attackerId:'Rowan',isAttack:true,weaponAttack:true,ranged:false,melee:true,equipmentCard1061:'H005-L16'};
   const base=ascEnemyHeroAttack1074.preview(g,'Rowan',{key:quarry.key}).attackValue;
   const attackValue=base+7-ascEnemyWorld1074.enemyAttackPenalty(g,quarry.en,attack);
   const mark=ascHealingSummonsRules33627.rowanAttackQuote(g,'Rowan',quarry.en,{withoutBonus:attackValue,minimum:1,armor:0}).adjustment;
   return {damage:attackValue+mark+2,target:quarry.uid,enemyId:quarry.en.roomEnemyId3301||quarry.uid};
  });
  await rowan.locator('#heroAbilities3360 button[data-lv3360="16"]').click();
  await shotChoice(rowan).getByRole('button',{name:'Attack Goblin Champion',exact:true}).click();
  const panel=rowan.getByRole('group',{name:'Earthbreaker choice'});
  await expect(panel).toContainText('Goblin Champion');
  const waiting=await rowan.evaluate(maulState);
  expect(waiting).toMatchObject({actions:2,health:50-oracle.damage,tileKey:'0,0',emberCopies:1,
   shot:{quarryId:oracle.enemyId,enemyId:oracle.enemyId,weapon:{id:'EQ023',instanceId:initial.weapon},etched:true,
    hpBefore:50,hpAfter:50-oracle.damage,damage:oracle.damage},
   maul:[{hero:'Rowan',weapon:initial.weapon,target:oracle.target,moves:[{tileKey:'1,0'}]}]});
  expect(waiting.ember.eventId).toBe(JSON.parse(waiting.maul[0].id)[0]);
  if(peer){
   await expect.poll(()=>peer.evaluate(maulState)).toEqual(waiting);
   await expect(peer.getByRole('group',{name:'Earthbreaker choice'})).toHaveCount(0);
   const denied=await peer.evaluate(offerId=>{
    const id=crypto.randomUUID();
    mpSend('MECHANICS_COMMAND',{id,op:'MAUL_PUSH_1061',hero:'Aldric',round:g.round,offerId,destination:'1,0'});
    return id;
   },waiting.maul[0].id);
   await peer.waitForFunction(id=>oneShotPackets.some(packet=>packet.type==='MECHANICS_COMMAND_REJECTED'&&packet.data.id===id),denied);
   await visit(rowan);await join(rowan,room,'Rowan');
   await expect.poll(()=>rowan.evaluate(maulState)).toEqual(waiting);
   const command=sent.find(packet=>packet.op==='ROWAN_ONE_SHOT_1061');
   expect(command?.id).toBe(waiting.ember.eventId);
   await rowan.evaluate(command=>mpSend('MECHANICS_COMMAND',command),command);
   await rowan.waitForFunction(id=>oneShotPackets.some(packet=>packet.type==='MECHANICS_COMMAND_ACK'&&packet.data.id===id&&packet.data.duplicate),command.id);
   await panel.getByRole('button',{name:'Decline Push',exact:true}).click();
  }else await panel.getByRole('button',{name:'Push to Guard Position',exact:true}).click();
  await expect(panel).toHaveCount(0);
  const final={...waiting,tileKey:online?'0,0':'1,0',maul:[]};
  expect(nativeShots).toEqual([]);
  await expect.poll(()=>rowan.evaluate(maulState)).toEqual(final);
  if(peer)await expect.poll(()=>peer.evaluate(maulState)).toEqual(final);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});
