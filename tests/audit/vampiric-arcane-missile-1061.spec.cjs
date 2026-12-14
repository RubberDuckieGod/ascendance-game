'use strict';

const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises'),net=require('node:net'),os=require('node:os'),path=require('node:path');
const {spawn}=require('node:child_process'),{once}=require('node:events');

let server;
test.beforeAll(async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-native-vampiric-missile-'));
 const listener=net.createServer().listen(0,'127.0.0.1');await once(listener,'listening');
 const port=listener.address().port;await new Promise(resolve=>listener.close(resolve));
 const child=spawn(process.execPath,['--preserve-symlinks','server.js'],{cwd:path.resolve(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let output='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',data=>{output=(output+data).slice(-8000)});
 server={dir,child,url:`http://127.0.0.1:${port}/`,log:()=>output};
 await expect.poll(async()=>{if(child.exitCode!==null)throw Error(output);try{return(await fetch(server.url+'health')).ok}catch(_){return false}}).toBe(true);
});
test.afterAll(async()=>{
 if(!server)return;
 if(server.child.exitCode===null){const done=once(server.child,'exit');server.child.kill();await done}
 await fs.rm(server.dir,{recursive:true,force:true});
});

async function open(page){
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascRoomTurn33618);
}
async function join(page,room,hero){
 await page.evaluate(({room,hero})=>{lobbySetMultiplayerControls('remote',room,hero);mpFreshNewGame32529=false;mpConnect()},{room,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}

function seed(options){
 const online=typeof options==='boolean'?options:options.online,archmage=options?.archmage===true;
 const encounterWeapon=options?.encounterWeapon,freeMissile=archmage||!!encounterWeapon;
 init('Q003',online?['Vaelis','Aldric']:['Vaelis']);lobbyClose();
 const hero='Vaelis',lens=options?.lens===true,plain=options?.plain===true;
 const quickWand=options?.quickWand===true;
 const weapon=options?.riderWeapon??encounterWeapon??(archmage?'EQ067':quickWand?'EQ069':lens||plain?'EQ045':'EQ007'),actions=options?.actions??3;
 const id=options?.frost?'H004-003':'H004-002',cost=options?.frost?2:1;
 if(g.equipped.Vaelis.Weapon!==weapon){
  const stock=g.equipmentDecks[equipmentById(weapon).rarity],index=stock.indexOf(weapon);
  if(index<0)throw Error('The fixture needs the physical '+weapon);
  stock.splice(index,1);addInventoryItem(hero,weapon,'equipment',1);equipInventoryItem(hero,'equipment:'+weapon);
 }
 if(g.equipped.Vaelis.Weapon!==weapon)throw Error('Vaelis must equip the selected physical Weapon.');
 if(!lens)g.equipped.Vaelis.Accessory=g.equipped.Vaelis.Accessory.filter(id=>id!=='EQ106');
 if(lens){
  const stock=g.equipmentDecks.Rare,index=stock.indexOf('EQ106');
  if(index<0)throw Error('The fixture needs a physical Arcane Lens.');
  stock.splice(index,1);addInventoryItem(hero,'EQ106','equipment',1);equipInventoryItem(hero,'equipment:EQ106');
  if(!g.equipped.Vaelis.Accessory.includes('EQ106'))throw Error('Vaelis must equip his Arcane Lens.');
 }
 if(freeMissile&&!lens){
  const ember=g.lootDeck.indexOf('LT147');
  if(ember<0)throw Error('The fixture needs the physical Dragonfire Ember.');
  g.lootDeck.splice(ember,1);addInventoryItem(hero,'LT147','loot',1);
 }
 const held=runtimeHeroState(hero);
 const [card,spare]=[...held.hand,...held.deck,...held.discard].filter(row=>row.id===id);
 if(!card?.uid||card.cost!==cost)throw Error(`The fixture needs the exact printed ${id} card and cost.`);
 if((encounterWeapon||quickWand)&&(!spare?.uid||spare.uid===card.uid||spare.cost!==1))throw Error('The fixture needs both physical copies of Arcane Missile.');
 const tile=(id,edges)=>{
  const source=LOCS.find(row=>row.id===id);
  if(!source)throw Error('Expected the authored Location '+id);
  return {...structuredClone(source),edges,revealed:true,visited:true,revealResolved:true,enc:false,enemies:[]};
 };
 const arcane=options?.arcane!==false,origin=tile(arcane?'L068':'L001',{E:true}),
  destination=tile(options?.arcaneTarget?'L068':'L052',{W:true});
 if(!!origin.traits.includes('Arcane')!==arcane)throw Error('The source Location must have its authored traits.');
 if(arcane)origin.arcaneUntilRound=g.round;
 if(options?.arcaneTarget)destination.arcaneUntilRound=g.round;
 if(options?.riderWeapon==='EQ115')origin.consecratedUntilRound=g.round;
 const secondHp=freeMissile||lens||plain?20:['EQ019','EQ115'].includes(options?.riderWeapon)?3:1;
 destination.enemies=[
  {...encounterEnemy320(freeMissile||lens||plain?'E001':'E031'),name:'Missile protected primary',enemyUid1074:'missile-primary',hp:20,maxHp:20,armor:0},
  {...encounterEnemy320('E002'),name:'Missile second target',enemyUid1074:'missile-secondary',hp:secondHp,maxHp:secondHp,armor:0,
   ...(options?.riderWeapon==='EQ115'?{conditions:['Guarded']}:{})},
 ];
 const encounter=encounterWeapon?`native-missile-${encounterWeapon}`:null;
 if(encounter){
  g.activeEncounter320={token:encounter,id:'EN001',name:'Goblin Ambush',severity:3,origin:{x:0,y:0,hero}};
  destination.enemies.forEach(enemy=>{enemy.encounterToken=encounter});
 }
 g.tiles={'0,0':origin,'1,0':destination};
 g.pool=g.pool.filter(location=>location.id!==origin.id&&location.id!==destination.id);
 Object.assign(held,{x:0,y:0,hp:5,maxHp:10,actions,conditions:[],hand:encounter||quickWand?[card,spare]:[card],discard:[],deck:[]});
 Object.assign(g.campaign,{instanceId32537:'native-vampiric-missile',downtime:false});
 Object.assign(g,{round:1,phase:'Hero Phase',activeHero:hero,turnHero:hero,adventureStarted32723:true,adventureLog:[]});
 if(options?.frost){
  const enemy=(id,name,uid)=>({...encounterEnemy320(id),name:`Frost ${name}`,enemyUid1074:uid,hp:20,maxHp:20,armor:0});
  origin.enemies=[enemy('E001','Raider','raider'),enemy('E002','Archer','archer'),
   enemy('E031','Spirit','spirit'),enemy('E005','Shaman','shaman')];
  destination.enemies=[enemy('E001','Across the edge','far')];
  origin.edges.S={blocked:true};g.tiles['0,1']=tile('L053',{N:{blocked:true}});
  held.playedSpellRound=g.round;
 }
 if(online)g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:hero,started:{Vaelis:true,Aldric:false},
  actions:{Vaelis:actions,Aldric:0},startSeqByHero:{Vaelis:1,Aldric:0},passed:{Vaelis:false,Aldric:false},activationSeq:1,seq:4};
 else lobbySetMultiplayerControls('local','LOCAL-VAMPIRIC-MISSILE',hero);
 render();
 const state=serializableGameState();state.adventureStarted32723=true;
 return {state,uid:card.uid,spareUid:encounter||quickWand?spare.uid:null,encounter,destination:destination.name};
}

function snapshot(game,uid){
 const body=game.heroRuntimeStates.Vaelis;
 return {phase:game.phase,round:game.round,hp:body.hp,actions:body.actions,weapon:game.equipped.Vaelis.Weapon,
  kills:game.heroKills3259?.Vaelis??0,drain:game.enemyRules1074?.receipts?.lifeDrain1061?.Vaelis??null,
  blood:(game.enemyRules1074?.effects||[]).filter(effect=>effect.sourceId==='EQ007'&&effect.targetId==='Vaelis'),
  held:body.hand.some(row=>row.uid===uid),discard:body.discard.filter(row=>row.uid===uid).length,
  enemies:Object.fromEntries(Object.values(game.tiles).flatMap(tile=>tile.enemies.map(enemy=>[enemy.enemyUid1074,enemy.hp])))};
}
const local=(page,uid)=>page.evaluate(({snapshot,uid})=>(0,eval)('('+snapshot+')')(g,uid),{snapshot:snapshot.toString(),uid});
function watchTargetPrompts(page){
 const prompts=[];
 page.on('dialog',dialog=>{
  if(/Arcane Missile.*choose/i.test(dialog.message()))prompts.push(dialog.message());
  return dialog.dismiss();
 });
 return prompts;
}
async function selectTargets(page,arcane,follow=true,beforeSecondary){
 const primary=page.getByRole('dialog',{name:'Arcane Missile: choose an Enemy'});
 await primary.getByRole('button',{name:'Missile protected primary',exact:true}).click();
 const secondary=page.getByRole('dialog',{name:'Arcane Missile: choose a different Enemy for 1 damage'});
 if(!arcane){await expect(secondary).toHaveCount(0);return}
 const target=secondary.getByRole('button',{name:'Missile second target',exact:true});
 await expect(target).toBeVisible();
 await expect(secondary.getByRole('button',{name:'Missile protected primary',exact:true})).toHaveCount(0);
 if(beforeSecondary)await beforeSecondary();
 await (follow?target:secondary.getByRole('button',{name:'Skip secondary damage',exact:true})).click();
}

for(const follow of [false,true])test(`EQ007 Arcane Missile solo ${follow?'credits Vaelis for the lethal follow-on':'can decline its only eligible follow-on'}`,async({page})=>{
 test.setTimeout(45000);
 await open(page);
 const prompts=watchTargetPrompts(page),{uid}=await page.evaluate(seed,false),before=await local(page,uid);
 expect(before).toMatchObject({hp:5,actions:3,weapon:'EQ007',kills:0,blood:[],drain:null,held:true,discard:0,
  enemies:{'missile-primary':20,'missile-secondary':1}});
 await page.locator('#runtimeHeroHand').getByRole('button',{name:/Arcane Missile/}).click();
 await selectTargets(page,true,follow);
 await expect.poll(()=>local(page,uid)).toMatchObject({hp:follow?6:5,actions:2,weapon:'EQ007',kills:Number(follow),held:false,discard:1,
  enemies:follow?{'missile-primary':20}:before.enemies});
 const after=await local(page,uid);
 expect(prompts).toEqual([]);
 if(follow){
  expect(after.enemies).toEqual({'missile-primary':20});
  expect(after.drain).toEqual(expect.any(String));
  expect(after.blood).toMatchObject([{sourceId:'EQ007',targetId:'Vaelis',amount:1,duration:'endNextHeroActivation'}]);
 }else expect(after).toMatchObject({blood:[],drain:null});
});

function freeMissileView(game,uid){
 const body=game.heroRuntimeStates.Vaelis,weapon=game.equipped.Vaelis.Weapon;
 const discount=weapon==='EQ061'?body.apprenticeStaffUsedEncounter32611:weapon==='EQ074'?body.wandTimeEncounter32612:body.archmageStaffRound32612;
 const receipt=weapon==='EQ061'?game.enemyRules1074?.runicApprenticeCasts1061?.Vaelis:
  weapon==='EQ074'?game.enemyRules1074?.runicWandCasts1061?.Vaelis:null;
 return {actions:body.actions,discount:discount??null,receipt:receipt??null,hand:body.hand.map(card=>card.uid),
  discard:body.discard.filter(card=>card.uid===uid).length,mark:game.dragonfireEmber1061?.Vaelis??null,
  ember:game.inventory.Vaelis.find(item=>item.id==='LT147')?.qty,
  health:game.tiles['1,0'].enemies.map(enemy=>enemy.hp)};
}
const freeMissileState=(page,uid)=>page.evaluate(({view,uid})=>(0,eval)('('+view+')')(g,uid),{view:freeMissileView.toString(),uid});

for(const [online,arcane,encounterWeapon,follow=true] of [[false,false],[true,false],[true,true],
 [false,false,'EQ061'],[true,false,'EQ061'],[true,true,'EQ061'],[true,true,'EQ061',false],
 [false,false,'EQ074'],[true,true,'EQ074'],[true,true,'EQ074',false]])test(
 `LT147 ${online?'Room':'Solo'} ${encounterWeapon??'Archmage'} Arcane Missile settles at 0 Actions ${!arcane?'from an ordinary Location':follow?'with a separate Arcane follow-up':'after skipping its Arcane follow-up'}`,async({browser},info)=>{
 const contexts=await Promise.all(Array.from({length:online?2:1},()=>browser.newContext()));
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage())),wire=[];
 try{
  const prompts=watchTargetPrompts(owner);
  owner.on('websocket',socket=>{
   for(const direction of ['framesent','framereceived'])socket.on(direction,({payload})=>{
    let packet;try{packet=JSON.parse(String(payload))}catch(_){return;}
    if(/^COMBAT_COMMAND/.test(packet.type)||packet.type==='TURN_COMMAND'&&packet.data?.op==='ADJUST_ACTIONS')wire.push({direction,...packet});
   });
  });
  await Promise.all([open(owner),...(peer?[open(peer)]:[])]);
  const {state,uid,spareUid,encounter}=await owner.evaluate(seed,{online,arcane,archmage:!encounterWeapon,encounterWeapon});
  const room='FREEMISSILE'+Date.now(),file=path.join(server.dir,room+'.json');
  if(peer){
   await fs.writeFile(file,JSON.stringify({room,state}));
   await join(owner,room,'Vaelis');await join(peer,room,'Aldric');
   await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Vaelis');
  }
  const hand=owner.locator('#runtimeHeroHand'),free=hand.getByRole('button',{name:'Arcane Missile · 0',exact:true});
  const before={actions:3,discount:null,receipt:null,hand:spareUid?[uid,spareUid]:[uid],discard:0,mark:null,ember:1,health:[20,20]};
  expect(await freeMissileState(owner,uid)).toEqual(before);
  await expect(free).toHaveCount(encounter?2:1);
  await free.first().click();
  await selectTargets(owner,arcane,follow,async()=>{
   const waiting=await freeMissileState(owner,uid);
   expect(waiting.health[0]).toBeLessThan(19);
   expect(waiting.health[1]).toBe(20);
   if(peer){
    expect(await freeMissileState(peer,uid)).toEqual(before);
    expect(wire.filter(({direction})=>direction==='framesent')).toEqual([]);
   }
  });
  await expect.poll(()=>freeMissileState(owner,uid)).toMatchObject({actions:3,discount:encounter??1,hand:spareUid?[spareUid]:[],
   discard:1,mark:{round:1,enemyUid:'missile-primary'},ember:1});
  const after=await freeMissileState(owner,uid);
  expect(after.health[0]).toBeLessThan(19);
  expect(after.health[1]).toBe(arcane&&follow?19:20);
  expect(prompts).toEqual([]);
  if(peer){
   const cast=wire.find(packet=>packet.direction==='framesent'&&packet.data?.weaponAttack33621?.arcaneMissile1061);
   expect(cast).toBeDefined();
   const reply=wire.find(packet=>packet.type==='COMBAT_COMMAND_ACK'&&packet.data?.id===cast.data.id);
   const [first,second]=cast.data.enemyEvents1074;
   expect(reply?.data?.arcaneMissile1061?.cardUid).toBe(uid);
   if(encounter){
    expect(cast.data.weaponAttack33621.arcaneMissile1061.encounter).toBe(encounter);
    expect(after.receipt).toEqual({cardId:'H004-002',cardUid:uid,encounter,attack:true});
   }
   expect(first.attack).toMatchObject({arcaneMissileCardUid1061:uid,dragonfireEmber1061:true,eventId:after.mark.eventId});
   expect(after.health[0]).toBe(20-first.afterDamage);
   if(arcane&&follow)expect(second.attack).toMatchObject({isAttack:false,arcaneMissileSecond1061:true});
   else expect(second).toBeUndefined();
   expect(wire.filter(packet=>packet.direction==='framesent'&&packet.type==='TURN_COMMAND')).toEqual([]);
   await expect.poll(()=>freeMissileState(peer,uid)).toEqual(after);
   expect(freeMissileView(JSON.parse(await fs.readFile(file,'utf8')).state.game,uid)).toEqual(after);
   await open(owner);await join(owner,room,'Vaelis');
  }else await owner.evaluate(()=>{applySerializedGameState(serializableGameState());render()});
  await expect.poll(()=>freeMissileState(owner,uid)).toEqual(after);
  if(encounter)await expect(hand.getByRole('button',{name:'Arcane Missile · 1',exact:true})).toBeVisible();
  await info.attach('free-missile-ember',{contentType:'application/json',body:JSON.stringify({after,wire})});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

for(const [weapon,follow] of [['EQ007',true],['EQ019',true],['EQ115',true],['EQ115',false]])test(
 weapon==='EQ007'?'EQ007 Arcane Missile commits two exact ordered room events and credits the lethal second target to Vaelis':
 `H004-002 hosted ${weapon} waits for the primary before ${follow?'the separate Arcane Missile hit':'Skip'}`,async({browser},info)=>{
 test.setTimeout(45000);
 const vampiric=weapon==='EQ007',sunhammer=weapon==='EQ115',secondDamage=sunhammer?2:1;
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage())),wire=[];
 try{
  const prompts=watchTargetPrompts(owner),peerPrompts=[];
  peer.on('dialog',dialog=>{peerPrompts.push(dialog.message());return dialog.dismiss()});
  owner.on('websocket',socket=>{
   for(const direction of ['framesent','framereceived'])socket.on(direction,({payload})=>{
    let packet;try{packet=JSON.parse(String(payload))}catch(_){return;}
    if(/^COMBAT_COMMAND/.test(packet.type)||packet.type==='TURN_COMMAND'&&packet.data?.op==='ADJUST_ACTIONS')wire.push({direction,...packet});
   });
  });
  await Promise.all([open(owner),open(peer)]);
  const {state,uid}=await owner.evaluate(seed,{online:true,riderWeapon:weapon}),room='VAMPIRICMISSILE'+Date.now(),file=path.join(server.dir,room+'.json');
  expect(Object.values(state.game.equipmentDecks).flat()).not.toContain(weapon);
  await fs.writeFile(file,JSON.stringify({room,state}));
  await join(owner,room,'Vaelis');await join(peer,room,'Aldric');
  await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Vaelis');
  const before=await local(owner,uid);
  expect(before).toMatchObject({phase:'Hero Phase',round:1,hp:5,actions:3,weapon,kills:0,blood:[],drain:null,held:true,discard:0});
  const targets=await owner.evaluate(()=>Object.fromEntries(g.tiles['1,0'].enemies.map(enemy=>[enemy.enemyUid1074,enemy.roomEnemyId3301])));
  const primaryId=targets['missile-primary'],secondaryId=targets['missile-secondary'];
  expect(await owner.evaluate(()=>ascEnemyWorld1074.wearsArcaneLens1061(g,'Vaelis'))).toBe(false);
  expect(primaryId).toEqual(expect.any(String));expect(secondaryId).toEqual(expect.any(String));
  await owner.locator('#runtimeHeroHand').getByRole('button',{name:/Arcane Missile/}).click();
  await selectTargets(owner,true,follow,async()=>{
   const opening=await owner.evaluate(()=>g.pendingEnemyEvents1074?.find(event=>event.attack?.arcaneMissileCardUid1061));
   expect(opening).toMatchObject({enemyId:primaryId,afterDamage:0,attack:{isAttack:true,equipmentCard1061:'H004-002'}});
   expect(await local(peer,uid)).toEqual(before);
   expect(wire.filter(packet=>packet.direction==='framesent'&&packet.type==='COMBAT_COMMAND')).toEqual([]);
  });
  await expect.poll(()=>wire.find(packet=>packet.direction==='framesent'&&packet.data?.weaponAttack33621?.arcaneMissile1061)).toBeTruthy();
  const command=wire.find(packet=>packet.direction==='framesent'&&packet.data?.weaponAttack33621?.arcaneMissile1061).data;
  await expect.poll(()=>wire.find(packet=>packet.direction==='framereceived'&&packet.data?.id===command.id&&
   /^COMBAT_COMMAND_(ACK|REJECTED)$/.test(packet.type))).toBeTruthy();
  const reply=wire.find(packet=>packet.direction==='framereceived'&&packet.data?.id===command.id&&
   /^COMBAT_COMMAND_(ACK|REJECTED)$/.test(packet.type));
  expect(reply.type,reply.data.reason).toBe('COMBAT_COMMAND_ACK');
  expect(wire.filter(packet=>packet.direction==='framesent'&&packet.type==='TURN_COMMAND')).toEqual([]);
  expect(command.enemyEvents1074).toHaveLength(follow?2:1);
  const [primary,secondary]=command.enemyEvents1074;
  const claim={cardUid:uid,paid:true,primaryEventId:primary.attack.eventId,...(follow?{secondaryEventId:secondary.attack.eventId}:{})};
  expect(command.weaponAttack33621.arcaneMissile1061).toEqual(claim);
  expect(primary).toMatchObject({enemyId:primaryId,afterDamage:0,
   attack:{attackerId:'Vaelis',attackerKind:'hero',equipmentCard1061:'H004-002',isAttack:true}});
  if(follow){
   expect(secondary).toMatchObject({enemyId:secondaryId,incoming:1,afterDamage:secondDamage,
    attack:{attackerId:'Vaelis',attackerKind:'hero',isAttack:false,weaponAttack:false}});
   expect(reply.data.arcaneMissile1061).toMatchObject({...claim,secondaryEnemyId:secondaryId,damage:secondDamage,killed:vampiric});
  }else expect(reply.data.arcaneMissile1061).toMatchObject({...claim,primaryEnemyId:primaryId,damage:0,killed:false});
  const enemies=vampiric?{'missile-primary':20}:{...before.enemies,'missile-secondary':3-(follow?secondDamage:0)};
  await expect.poll(()=>local(owner,uid)).toMatchObject({hp:vampiric?6:5,actions:2,held:false,discard:1,kills:Number(vampiric),
   drain:vampiric?expect.any(String):null,blood:vampiric?[{sourceId:'EQ007',targetId:'Vaelis',amount:1,duration:'endNextHeroActivation'}]:[]});
  const first=await local(owner,uid);
  const expected={...before,hp:vampiric?6:5,actions:2,held:false,discard:1,kills:Number(vampiric),drain:first.drain,blood:first.blood,enemies};
  await expect.poll(()=>local(owner,uid)).toEqual(expected);
  await expect.poll(()=>local(peer,uid)).toEqual(expected);
  const saved=JSON.parse(await fs.readFile(file,'utf8')).state.game;
  expect(snapshot(saved,uid)).toEqual(expected);
  const effect=game=>({conditions:game.tiles['1,0'].enemies.find(enemy=>enemy.enemyUid1074==='missile-secondary')?.conditions||[],
   radiant:game.enemyRules1074?.receipts?.radiantImpact1061?.Vaelis??null});
  const proof={conditions:weapon==='EQ019'?['Bleeding']:sunhammer&&!follow?['Guarded']:[],
   radiant:sunhammer&&follow?{round:1,eventId:secondary.attack.eventId}:null};
  expect(effect(saved)).toEqual(proof);
  expect(prompts).toEqual([]);
  expect(peerPrompts).toEqual([]);
  await open(owner);await join(owner,room,'Vaelis');
  await expect.poll(()=>local(owner,uid)).toEqual(expected);
  await expect.poll(()=>owner.evaluate(source=>(0,eval)('('+source+')')(g),effect.toString())).toEqual(proof);
  const past=wire.length;
  await owner.evaluate(command=>mpSend('COMBAT_COMMAND',command),command);
  await expect.poll(()=>wire.slice(past).some(packet=>packet.type==='COMBAT_COMMAND_ACK'&&packet.data.id===command.id&&packet.data.duplicate)).toBe(true);
  await expect.poll(()=>local(peer,uid)).toEqual(expected);
  await info.attach('arcane-missile-paid-equipment-rider',{contentType:'application/json',
   body:JSON.stringify({weapon,follow,expected,proof,claim,damage:command.enemyEvents1074.map(({incoming,afterDamage})=>({incoming,afterDamage}))})});
 }catch(error){
  await info.attach('vampiric-arcane-missile-wire',{contentType:'application/json',body:JSON.stringify(wire)});
  await info.attach('vampiric-arcane-missile-server',{contentType:'text/plain',body:server.log()});
  throw error;
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

for(const [online,follow,lens=true] of [
 [false,false],[false,true],[true,false],[true,true],[true,null],
 [false,true,false],[true,true,false],[true,false,false],[true,null,false],
])test(
 `${lens?'EQ106 Arcane Lens':'H004-002 Arcane Missile without Arcane Lens'} resolves the paid Arcane Missile before ${follow===null?'an invalidated choice':follow?'offering a separate hit':'offering Skip'} in ${online?'a room':'solo'}`,async({browser},info)=>{
 test.setTimeout(45000);
 const contexts=await Promise.all(Array.from({length:online?2:1},()=>browser.newContext()));
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage())),wire=[];
 try{
  const prompts=watchTargetPrompts(owner);
  owner.on('websocket',socket=>{
   for(const direction of ['framesent','framereceived'])socket.on(direction,({payload})=>{
    let packet;try{packet=JSON.parse(String(payload))}catch(_){return;}
    if(/^COMBAT_COMMAND/.test(packet.type)||packet.type==='TURN_COMMAND'&&packet.data?.op==='ADJUST_ACTIONS'||
       packet.type==='GAME_PATCH_3322'||packet.type==='STATE')wire.push({direction,...packet});
   });
  });
  await Promise.all([open(owner),...(peer?[open(peer)]:[])]);
  const actions=lens||!online?3:1;
  const {state,uid}=await owner.evaluate(seed,{online,lens,plain:!lens,actions}),room='LENSMISSILE'+Date.now();
  const file=path.join(server.dir,room+'.json');
  if(peer){
   await fs.writeFile(file,JSON.stringify({room,state}));
   await join(owner,room,'Vaelis');await join(peer,room,'Aldric');
   await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Vaelis');
  }
  const card=owner.locator('#runtimeHeroHand').getByRole('button',{name:'Arcane Missile · 1',exact:true});
  const base=await owner.evaluate(()=>extraAttack('Vaelis')+1),bonus=Number(lens);
  const before={actions,held:true,discard:0,enemies:{'missile-primary':20,'missile-secondary':20}};
  expect(await local(owner,uid)).toMatchObject(before);
  await card.click();
  await owner.getByRole('dialog',{name:'Arcane Missile: choose an Enemy'}).getByRole('button',{name:'Cancel',exact:true}).click();
  expect(await local(owner,uid)).toMatchObject(before);
  const health=20-base-bonus,castStart=wire.length;
  if(follow===null){
   await card.click();
   await owner.getByRole('dialog',{name:'Arcane Missile: choose an Enemy'})
    .getByRole('button',{name:'Missile protected primary',exact:true}).click();
   const secondary=owner.getByRole('dialog',{name:'Arcane Missile: choose a different Enemy for 1 damage'});
   await expect(secondary).toBeVisible();
   await owner.evaluate(()=>mpSend('REQUEST_STATE',{}));
   await expect(secondary).toBeHidden();
   await expect.poll(()=>local(owner,uid)).toMatchObject(before);
   await expect.poll(()=>local(peer,uid)).toMatchObject(before);
   expect(wire.slice(castStart).filter(packet=>packet.direction==='framesent'&&packet.type==='COMBAT_COMMAND')).toEqual([]);
   return;
  }
  await card.click();await selectTargets(owner,true,follow,async()=>{
   expect(await local(owner,uid)).toMatchObject({enemies:{'missile-primary':health,'missile-secondary':20}});
   if(peer){
    await owner.evaluate(async()=>{
     mpSend('STATE',serializableGameState());
     mpScheduleState();
     await new Promise(resolve=>setTimeout(resolve,70));
    });
    expect(wire.slice(castStart).filter(packet=>packet.direction==='framesent')).toEqual([]);
    expect(await local(peer,uid)).toMatchObject(before);
   }
  });
  const expected={actions:actions-1,held:false,discard:1,enemies:{'missile-primary':health,'missile-secondary':20-(follow?1+bonus:0)}};
  await expect.poll(()=>local(owner,uid)).toMatchObject(expected);
  expect(prompts).toEqual([]);
  if(peer){
   const cast=wire.find(packet=>packet.direction==='framesent'&&packet.data?.weaponAttack33621?.arcaneMissile1061);
   const reply=wire.find(packet=>packet.type==='COMBAT_COMMAND_ACK'&&packet.data?.id===cast?.data.id);
   expect(reply?.data.arcaneMissile1061?.cardUid).toBe(uid);
   expect(reply?.data.arcaneMissile1061?.paid).toBe(lens?undefined:true);
   expect(cast.data.enemyEvents1074.map(({incoming,afterDamage})=>({incoming,afterDamage}))).toEqual([
    {incoming:base,afterDamage:base+bonus},...(follow?[{incoming:1,afterDamage:1+bonus}]:[])]);
   expect(wire.filter(packet=>packet.direction==='framesent'&&packet.type==='COMBAT_COMMAND')).toHaveLength(1);
   expect(wire.filter(packet=>packet.direction==='framesent'&&packet.type==='TURN_COMMAND')).toEqual([]);
   await expect.poll(()=>local(peer,uid)).toMatchObject(expected);
   expect(snapshot(JSON.parse(await fs.readFile(file,'utf8')).state.game,uid)).toMatchObject(expected);
   await open(owner);await join(owner,room,'Vaelis');
  }else await owner.evaluate(()=>applyLoadedSave(buildSaveFile('Arcane Lens')));
  await expect.poll(()=>local(owner,uid)).toMatchObject(expected);
  await info.attach('arcane-lens-missile',{contentType:'application/json',body:JSON.stringify({after:await local(owner,uid),wire})});
 }catch(error){
  await info.attach('arcane-lens-missile-wire',{contentType:'application/json',body:JSON.stringify(wire)});
  await info.attach('arcane-lens-missile-server',{contentType:'text/plain',body:server.log()});
  throw error;
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

for(const arcane of [true,false])test(`EQ106 paid solo Frost Nova names its targets and saves its ${arcane?'two Arcane':'one ordinary'} damage-qualified Moves`,async({page},info)=>{
 await open(page);
 const dialogs=[];
 page.on('dialog',dialog=>{dialogs.push(dialog.message());return dialog.dismiss()});
 const {uid,destination}=await page.evaluate(seed,{online:false,lens:true,frost:true,arcane,arcaneTarget:!arcane});
 const card=page.locator('#runtimeHeroHand').getByRole('button',{name:'Frost Nova · 2',exact:true});
 const base=await page.evaluate(()=>extraAttack('Vaelis'));
 const view=()=>page.evaluate(uid=>{
  const body=runtimeHeroState('Vaelis');
  return {actions:body.actions,hand:body.hand.filter(card=>card.uid===uid).length,
   discard:body.discard.filter(card=>card.uid===uid).length,move:g.soloFrostNovaMoves1061??null,
   enemies:Object.fromEntries(Object.entries(g.tiles).flatMap(([location,tile])=>tile.enemies.map(enemy=>
    [enemy.enemyUid1074,{location,hp:enemy.hp}])))};
 },uid);
 const first=page.getByRole('dialog',{name:'Frost Nova: choose an Enemy'});
 const another=page.getByRole('dialog',{name:'Frost Nova: choose another Enemy'});
 await card.click();
 await expect(first.getByRole('button',{name:'Frost Across the edge',exact:true})).toHaveCount(0);
 await first.getByRole('button',{name:'Cancel',exact:true}).click();
 expect(await view()).toMatchObject({actions:3,hand:1,discard:0,move:null});
 await card.click();
 await first.getByRole('button',{name:'Frost Raider',exact:true}).click();
 await expect(another.getByRole('button',{name:'Frost Raider',exact:true})).toHaveCount(0);
 await another.getByRole('button',{name:'Frost Archer',exact:true}).click();
 await another.getByRole('button',{name:'Frost Spirit',exact:true}).click();
 const move=page.getByRole('dialog',{name:'Frost Nova: move a damaged Enemy'});
 await expect(move).toBeVisible();
 const hitHp=20-base-Number(arcane);
 expect(await view()).toMatchObject({actions:1,hand:0,discard:1,move:{cardUid:uid,remaining:arcane?2:1},
  enemies:{raider:{location:'0,0',hp:hitHp},archer:{location:'0,0',hp:hitHp},
   spirit:{location:'0,0',hp:20},shaman:{location:'0,0',hp:20},far:{location:'1,0',hp:20}}});
 await expect(move.locator('.asc-game-choice-option')).toHaveCount(2);
 await expect(move.getByRole('button',{name:'Finish Frost Nova',exact:true})).toHaveCount(Number(arcane));
 await move.getByRole('button',{name:`Frost Raider → ${destination}`,exact:true}).click();
 if(arcane){
  await expect(move.locator('.asc-game-choice-option')).toHaveCount(1);
  const saved=await page.evaluate(()=>JSON.stringify(buildSaveFile('Frost Nova after the first Move')));
  await open(page);
  await page.evaluate(raw=>{
   lobbySetMultiplayerControls('local','LOCAL-VAMPIRIC-MISSILE','Vaelis');lobbyClose();applyLoadedSave(JSON.parse(raw));
  },saved);
  await expect(move.locator('.asc-game-choice-option')).toHaveCount(1);
  await expect(move.getByRole('button',{name:`Frost Raider → ${destination}`,exact:true})).toHaveCount(0);
  await move.getByRole('button',{name:`Frost Archer → ${destination}`,exact:true}).click();
 }
 await expect.poll(view).toMatchObject({actions:1,hand:0,discard:1,move:null,
  enemies:{raider:{location:'1,0',hp:hitHp},archer:{location:arcane?'1,0':'0,0',hp:hitHp},
   spirit:{location:'0,0',hp:20},shaman:{location:'0,0',hp:20},far:{location:'1,0',hp:20}}});
 expect(dialogs).toEqual([]);
 await info.attach('frost-nova-paid-card',{contentType:'application/json',body:JSON.stringify(await view())});
});

for(const [online,arcane] of [[false,true],[true,true],[true,false]])test(
 `EQ106 free Apprentice's Staff Arcane Missile ${online?'hosted':'solo'} (${arcane?'Arcane source':'Arcane target only'})`,async({browser},info)=>{
 const contexts=await Promise.all(Array.from({length:online?2:1},()=>browser.newContext()));
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage())),wire=[];
 try{
  const prompts=watchTargetPrompts(owner);
  owner.on('websocket',socket=>{
   for(const direction of ['framesent','framereceived'])socket.on(direction,({payload})=>{
    let packet;try{packet=JSON.parse(String(payload))}catch(_){return}
    if(/^COMBAT_COMMAND/.test(packet.type)||packet.type==='TURN_COMMAND'&&packet.data?.op==='ADJUST_ACTIONS')wire.push({direction,...packet});
   });
  });
  await Promise.all([open(owner),...(peer?[open(peer)]:[])]);
  const {state,uid,spareUid,encounter}=await owner.evaluate(seed,{online,lens:true,arcane,arcaneTarget:!arcane,encounterWeapon:'EQ061'});
  const room='LENSFREESTAFF'+Date.now(),file=path.join(server.dir,room+'.json');
  if(peer){
   await fs.writeFile(file,JSON.stringify({room,state}));
   await join(owner,room,'Vaelis');await join(peer,room,'Aldric');
   await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Vaelis');
  }
  const before={actions:3,discount:null,receipt:null,hand:[uid,spareUid],discard:0,mark:null,health:[20,20]};
  const free=owner.locator('#runtimeHeroHand').getByRole('button',{name:'Arcane Missile · 0',exact:true});
  const primaryPower=await owner.evaluate(()=>extraAttack('Vaelis')+1);
  await expect(free).toHaveCount(2);
  await expect.poll(()=>freeMissileState(owner,uid)).toMatchObject(before);
  await free.first().click();
  await owner.getByRole('dialog',{name:'Arcane Missile: choose an Enemy'}).getByRole('button',{name:'Cancel',exact:true}).click();
  await expect.poll(()=>freeMissileState(owner,uid)).toMatchObject(before);
  await free.first().click();await selectTargets(owner,arcane);
  const expected={...before,discount:encounter,hand:[spareUid],discard:1,
   receipt:online?{cardId:'H004-002',cardUid:uid,encounter,attack:true}:null,
   health:[20-primaryPower-Number(arcane),arcane?18:20]};
  await expect.poll(()=>freeMissileState(owner,uid)).toMatchObject(expected);
  await expect(owner.locator('#runtimeHeroHand').getByRole('button',{name:'Arcane Missile · 1',exact:true})).toHaveCount(1);
  expect(prompts).toEqual([]);
  if(peer){
   const cast=wire.find(packet=>packet.direction==='framesent'&&packet.data?.weaponAttack33621?.arcaneMissile1061);
   const reply=wire.find(packet=>packet.type==='COMBAT_COMMAND_ACK'&&packet.data?.id===cast?.data.id);
   expect(cast?.data.weaponAttack33621.arcaneMissile1061).toMatchObject({cardUid:uid,encounter});
   expect(reply?.data.arcaneMissile1061?.cardUid).toBe(uid);
   const packets=[{incoming:primaryPower,afterDamage:primaryPower+Number(arcane)}];
   if(arcane)packets.push({incoming:1,afterDamage:2});
   expect(cast.data.enemyEvents1074.map(({incoming,afterDamage})=>({incoming,afterDamage}))).toEqual(packets);
   expect(wire.filter(packet=>packet.direction==='framesent'&&packet.type==='TURN_COMMAND')).toEqual([]);
   await expect.poll(()=>freeMissileState(peer,uid)).toMatchObject(expected);
   expect(freeMissileView(JSON.parse(await fs.readFile(file,'utf8')).state.game,uid)).toMatchObject(expected);
   await open(owner);await join(owner,room,'Vaelis');
  }else await owner.evaluate(()=>applyLoadedSave(buildSaveFile('Arcane Lens with Apprentice’s Staff')));
  await expect.poll(()=>freeMissileState(owner,uid)).toMatchObject(expected);
  await info.attach('arcane-lens-free-staff-missile',{contentType:'application/json',body:JSON.stringify({after:await freeMissileState(owner,uid),wire})});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

test('H004-002 hosted Apprentice’s Wand grants Quick Cast only once across rejoin',async({browser},info)=>{
 test.setTimeout(45000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage())),casts=[];
 const view=game=>{
  const vaelis=game.heroRuntimeStates.Vaelis;
  const quickCast=game.enemyRules1074?.apprenticeWandCasts1061?.Vaelis??null;
  return {round:game.round,actions:vaelis.actions,quickCast,hand:vaelis.hand.map(card=>card.uid),
   discard:vaelis.discard.map(card=>card.uid),health:game.tiles['1,0'].enemies.map(enemy=>enemy.hp)};
 };
 const read=page=>page.evaluate(source=>(0,eval)('('+source+')')(g),view.toString());
 try{
  owner.on('websocket',socket=>socket.on('framesent',({payload})=>{
   let packet;try{packet=JSON.parse(String(payload))}catch{return}
   if(packet.type==='COMBAT_COMMAND'&&packet.data?.weaponAttack33621?.arcaneMissile1061)casts.push(packet.data);
  }));
  await Promise.all([open(owner),open(peer)]);
  const {state,uid,spareUid}=await owner.evaluate(seed,{online:true,plain:true,quickWand:true});
  const room='QUICKCASTMISSILE'+Date.now(),file=path.join(server.dir,room+'.json');
  expect(state.game.equipped.Vaelis.Weapon).toBe('EQ069');
  expect(state.game.equipped.Vaelis.Accessory).not.toContain('EQ106');
  await fs.writeFile(file,JSON.stringify({room,state}));
  await join(owner,room,'Vaelis');await join(peer,room,'Aldric');
  await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Vaelis');
  const hand=owner.locator('#runtimeHeroHand').getByRole('button',{name:'Arcane Missile · 1',exact:true});
  const base=await owner.evaluate(()=>extraAttack('Vaelis')+1);
  const before={round:1,actions:3,quickCast:null,hand:[uid,spareUid],discard:[],health:[20,20]};
  await expect.poll(()=>read(peer)).toEqual(before);
  await hand.first().click();await selectTargets(owner,true);
  const mark={cardId:'H004-002',cardUid:uid,round:1};
  const first={...before,actions:2,quickCast:mark,hand:[spareUid],discard:[uid],health:[20-base-1,19]};
  await expect.poll(()=>read(owner)).toEqual(first);
  await expect.poll(()=>read(peer)).toEqual(first);
  expect(view(JSON.parse(await fs.readFile(file,'utf8')).state.game)).toEqual(first);
  await open(owner);await join(owner,room,'Vaelis');
  await expect.poll(()=>read(owner)).toEqual(first);
  await owner.evaluate(()=>{if(!ascRoomTurn33618.state()?.turnHero)ascRoomTurn33618.claim()});
  await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Vaelis');
  const reopened=await read(owner);
  expect(reopened).toMatchObject({round:1,quickCast:mark,hand:[spareUid],discard:[uid]});
  await hand.click();await selectTargets(owner,true,false);
  const second={...first,actions:reopened.actions-1,hand:[],discard:[uid,spareUid],health:[20-base-1-base,19]};
  await expect.poll(()=>read(owner)).toEqual(second);
  await expect.poll(()=>read(peer)).toEqual(second);
  expect(view(JSON.parse(await fs.readFile(file,'utf8')).state.game)).toEqual(second);
  expect(casts.map(({enemyEvents1074,weaponAttack33621})=>({
   cardUid:weaponAttack33621.arcaneMissile1061.cardUid,
   damage:enemyEvents1074.map(({incoming,afterDamage})=>({incoming,afterDamage})),
  }))).toEqual([
   {cardUid:uid,damage:[{incoming:base+1,afterDamage:base+1},{incoming:1,afterDamage:1}]},
   {cardUid:spareUid,damage:[{incoming:base,afterDamage:base}]},
  ]);
  await info.attach('apprentice-wand-arcane-missile-quick-cast',{contentType:'application/json',
   body:JSON.stringify({before,first,reopened,second,damage:casts.map(({enemyEvents1074})=>enemyEvents1074.map(({afterDamage})=>afterDamage))})});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});
