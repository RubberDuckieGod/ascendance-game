'use strict';
const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises'),os=require('node:os'),net=require('node:net'),path=require('node:path');
const {spawn}=require('node:child_process'),{once}=require('node:events');
let server;
test.beforeAll(async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-titan-unbound-'));
 const listener=net.createServer().listen(0,'127.0.0.1');await once(listener,'listening');
 const port=listener.address().port;await new Promise(resolve=>listener.close(resolve));
 const child=spawn(process.execPath,['--preserve-symlinks','server.js'],{cwd:path.join(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let output='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',data=>{output=(output+data).slice(-8000)});
 server={dir,child,url:`http://127.0.0.1:${port}/`};
 await expect.poll(async()=>{if(child.exitCode!==null)throw Error(output);try{return (await fetch(server.url+'health')).ok}catch(_){return false}}).toBe(true);
});
test.afterAll(async()=>{
 if(!server)return;
 if(server.child.exitCode===null&&server.child.signalCode===null){const done=once(server.child,'exit');server.child.kill();await done}
 await fs.rm(server.dir,{recursive:true,force:true});
});
async function visit(page){
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascLevel3360&&window.ascGarrukTitan1061);
 await page.evaluate(()=>{
  window.titanPackets=[];
  const before=mpHandleMessage;
  mpHandleMessage=function(packet){titanPackets.push(packet);return before.apply(this,arguments)};
 });
}
async function join(page,room,hero){
 await page.evaluate(({room,hero})=>{lobbySetMultiplayerControls('remote',room,hero);mpFreshNewGame32529=false;mpConnect()},{room,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}
function setup(local){
 init('Q003',['Garruk','Aldric']);lobbyClose();
 if(local)lobbySetMultiplayerControls('local','LOCAL-TITAN-UNBOUND','Garruk');
 Object.assign(g.campaign,{instanceId32537:'native-titan-unbound',downtime:false});
 g.xp.Garruk=13500;g.levels.Garruk=16;g.activeHero='Garruk';g.round=2;g.adventureStarted32723=true;
 const tile=g.tiles['0,0'];
 const enemy=name=>({...encounterEnemy320('E001'),name,hp:50,max:50,maxHp:50,armor:0});
 Object.assign(tile,{edges:{E:true},revealed:true,revealResolved:true,visited:true,
  enemies:[enemy('Primary Raider'),enemy('Extra Raider')]});
 const forest=LOCS.find(location=>location.id==='L001');
 g.tiles['1,0']={...structuredClone(forest),edges:{W:true},revealed:true,revealResolved:true,visited:true,enemies:[enemy('Adjacent Raider')]};
 g.pool=g.pool.filter(location=>location.id!=='L001');
 Object.assign(runtimeHeroState('Garruk'),{x:0,y:0,actions:3,conditions:[]});
 const deck=g.equipmentDecks.Uncommon;
 if(!deck.includes('EQ004'))throw Error('The fixture needs the available Steel Longsword.');
 deck.splice(deck.indexOf('EQ004'),1);
 const equipped=g.equipped.Garruk??={};
 if(equipped.Weapon)addInventoryItem('Garruk',equipped.Weapon,'equipment',1);
 Object.assign(equipped,{Weapon:'EQ004',Offhand:null,Shield:null,Accessory:[]});
 Object.assign(g.campaign,{downtime:true,day:2,lastQuestOutcome:{quest:'Q003',day:1,outcome:'Completed'},
  professionMastery3280:{Enchanting:4},afterQuestExplore32920:{active:false}});
 const enemies=tile.enemies;tile.enemies=[];tile.facilities=['Enchanting Table'];
 g.gold=50;
 g.inventory.Garruk.push({key:'loot:LT069',id:'LT069',kind:'loot',qty:2},{key:'loot:LT064',id:'LT064',kind:'loot',qty:1});
 if(ascDowntimeRules33622.act(g,'Garruk','Craft').error)throw Error('The etched weapon fixture needs the actual Craft activity.');
 const target=ascDowntimeRules33622.craftState(g,'Garruk','CR183').targets?.find(row=>row.slot==='Weapon');
 const mount=ascDowntimeRules33622.craft(g,'Garruk','CR183',{targetReference:target?.reference});
 if(mount.error||ascEquipmentInstances1061.weaponEtchingDamage(g,'Garruk','EQ004')!==1)throw Error(mount.error||'The sword was not etched.');
 g.campaign.downtime=false;delete g.campaign.lastQuestOutcome;tile.enemies=enemies;
 render();
 const state=serializableGameState();state.adventureStarted32723=true;
 return state;
}
function state(){
 return {titan:g.garrukTitan1061,actions:runtimeHeroState('Garruk').actions,weapon:g.equipped.Garruk.Weapon,instance:g.equippedInstances1061.Garruk.Weapon.instanceId,
  hp:Object.fromEntries(Object.values(g.tiles).flatMap(tile=>tile.enemies.map(enemy=>[enemy.name,enemy.hp])))};
}
async function basic(page,followup){
 const options=[];
 let handled;
 const extra=new Promise(resolve=>{handled=resolve});
 const handler=async dialog=>{
  const message=dialog.message(),isExtra=message.startsWith('Titan Unbound —');
  options.push(message);
  const name=isExtra?followup:'Primary Raider';
  const choice=name===null?'0':message.split('\n').find(line=>line.includes(name))?.match(/^\s*(\d+)\./)?.[1];
  if(dialog.type()!=='prompt'){await dialog.dismiss();return;}
  if(!choice){await dialog.dismiss();return;}
  await dialog.accept(choice);
  if(isExtra)handled(message);
 };
 page.on('dialog',handler);
 try{
  const attack=page.locator('#attack');
  await expect(attack).toBeEnabled();
  await attack.click();
  await expect.poll(()=>options.some(message=>message.startsWith('Titan Unbound —')),{message:`Waiting for follow-up on ${followup||'decline'}`}).toBe(true);
  const message=await extra;
  expect(message).toContain('Extra Raider');
  expect(message).not.toContain('Primary Raider');
  expect(message).not.toContain('Adjacent Raider');
 }finally{page.off('dialog',handler)}
}
for(const online of [false,true])test(`CR183 applies to both Titan Unbound’s paid Basic and same-copy free extra target in ${online?'two clients':'solo'}`,async({browser})=>{
 const contexts=await Promise.all(Array.from({length:online?2:1},()=>browser.newContext()));
 const [garruk,peer]=await Promise.all(contexts.map(context=>context.newPage())),sent=[];
 try{
  garruk.on('websocket',socket=>socket.on('framesent',frame=>{
   try{const packet=JSON.parse(frame.payload);if(packet.type==='MECHANICS_COMMAND'&&packet.data.op.startsWith('TITAN_UNBOUND'))sent.push(packet.data)}catch(_){}
  }));
  await visit(garruk);
  const seed=await garruk.evaluate(setup,!online),room='TITANUNBOUND'+Date.now();
  if(peer){
   await visit(peer);
   await fs.writeFile(path.join(server.dir,room+'.json'),JSON.stringify({room,state:seed}));
   await join(garruk,room,'Garruk');await join(peer,room,'Aldric');
   await garruk.evaluate(()=>ascRoomTurn33618.claim());
   await garruk.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Garruk');
  }
  const ability=garruk.locator('#heroAbilities3360 button[data-lv3360="16"]');
  const attackValue=()=>garruk.evaluate(()=>ascEnemyHeroAttack1074.preview(g,'Garruk',{key:'0,0'}).attackValue);
  const armor=()=>garruk.evaluate(()=>heroArmorValue('Garruk'));
 const before=await garruk.evaluate(state),base=await attackValue(),baseArmor=await armor();
  expect(before.actions).toBe(3);
  await expect(ability).toBeEnabled();await ability.click();
  await expect.poll(async()=>(await garruk.evaluate(state)).titan?.active).toBe(true);
  expect((await garruk.evaluate(state)).actions).toBe(2);
  expect(await attackValue()).toBe(base+5);
  expect(await armor()).toBe(baseArmor+2);
  await expect(ability).toBeDisabled();
  await basic(garruk,'Extra Raider');
  await expect.poll(async()=>(await garruk.evaluate(state)).titan.attacks.length).toBe(1);
  const accepted=await garruk.evaluate(state),hit=accepted.titan.attacks[0];
  expect(hit).toMatchObject({hpBefore:50,hpAfter:50-base-6,damage:base+6,etched:true,weapon:{id:'EQ004',instanceId:before.instance}});
  expect(accepted.titan.offer).toBeNull();
  expect(accepted.actions).toBe(1);
  expect(accepted.hp).toEqual({'Primary Raider':50-base-6,'Extra Raider':50-base-6,'Adjacent Raider':50});
  expect(accepted.weapon).toBe('EQ004');
  if(peer)await expect.poll(()=>peer.evaluate(state)).toEqual(accepted);
  if(peer){
   await visit(garruk);await join(garruk,room,'Garruk');
   await expect.poll(()=>garruk.evaluate(state)).toEqual(accepted);
   await garruk.evaluate(()=>ascRoomTurn33618.claim());
   await garruk.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Garruk');
   await expect.poll(()=>garruk.evaluate(state)).toEqual(accepted);
  }
  await basic(garruk,null);
  await expect.poll(async()=>(await garruk.evaluate(state)).titan.attacks.length).toBe(2);
  const declined=await garruk.evaluate(state);
  expect(declined.titan.attacks[1]).toMatchObject({declined:true});
  expect(declined.titan.attacks[1].primaryId).not.toBe(hit.primaryId);
  expect(declined.titan.offer).toBeNull();
  expect(declined.hp).toEqual({...accepted.hp,'Primary Raider':50-2*(base+6)});
  if(peer){
   await expect.poll(()=>peer.evaluate(state)).toEqual(declined);
   const replay=sent.find(command=>command.op==='TITAN_UNBOUND_EXTRA_1061'&&command.targetId);
   expect(replay).toMatchObject({offerId:hit.primaryId,targetId:hit.enemyId});
   await garruk.evaluate(command=>mpSend('MECHANICS_COMMAND',command),replay);
   await garruk.waitForFunction(id=>titanPackets.some(packet=>packet.data?.id===id&&
    (packet.type==='MECHANICS_COMMAND_REJECTED'||packet.type==='MECHANICS_COMMAND_ACK'&&packet.data.duplicate)),replay.id);
   await expect.poll(()=>peer.evaluate(state)).toEqual(declined);
  }
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});
