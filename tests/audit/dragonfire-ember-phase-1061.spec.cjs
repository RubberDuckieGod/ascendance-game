'use strict';

const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
const net=require('node:net');
const os=require('node:os');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {once}=require('node:events');

const phaseTest=test.extend({server:async({},use)=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-native-dragonfire-phase-'));
 const socket=net.createServer().listen(0,'127.0.0.1');
 await once(socket,'listening');
 const port=socket.address().port,url=`http://127.0.0.1:${port}/`;
 await new Promise(resolve=>socket.close(resolve));
 const child=spawn(process.execPath,['--preserve-symlinks','server.js'],{cwd:path.join(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let output='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',data=>{output=(output+data).slice(-6000)});
 try{
  await expect.poll(async()=>{
   if(child.exitCode!==null)throw Error(output);
   try{return(await fetch(url+'health')).ok}catch(_){return false}
  },{timeout:15000}).toBe(true);
  await use({url,dir,log:()=>output});
 }finally{
  if(child.exitCode===null&&child.signalCode===null){const done=once(child,'exit');child.kill('SIGTERM');await done}
  fs.rmSync(dir,{recursive:true,force:true});
 }
}});

function seed({hero,ember,etched=false,channel=false,daggers=false}){
 const watch=hero==='Rowan',quest=watch?'Q003':'Q013',cardId=watch?'H005-017':'H001-010';
 init(quest,[hero,'Lyra']);
 lobbyClose();
 g.campaign.instanceId32537='native-dragonfire-phase-'+hero;
 g.activeHero=g.turnHero=hero;
 g.round=1;
 g.phase='Hero Phase';
 let source;
 if(watch){
  const placed={terrain:'Forest',traits:['Outdoor'],edges:{E:true,W:true},visited:true,revealed:true,revealResolved:true,enc:false,enemies:[]};
  const ids=['L001','L002','L003','L004','L005','L006'];
  g.tiles=Object.fromEntries(ids.map((id,x)=>[`${x},0`,{...structuredClone(placed),id,name:`Overwatch approach ${x}`} ]));
  source=daggers?'1,0':'4,0';
  g.tiles[source].enemies=[{...encounterEnemy320('E001'),enemyUid1074:'native-ember-target',hp:35,maxHp:35}];
  const weapon=daggers?'EQ134':'EQ126';
  const copies=g.equipmentDecks.Common,index=copies.indexOf(weapon);
  if(index>=0)copies.splice(index,1);
  else if(g.equipped.Rowan.Weapon!==weapon)throw Error('Missing the physical '+weapon+'.');
  g.equipped.Rowan={Weapon:weapon,Armor:null,Shield:null,Offhand:null,Accessory:[]};
 }else{
  const road=g.pool.find(tile=>tile.id==='L052');
  if(!road)throw Error('Expected the printed Campaign II approach.');
  const soldier=encounterEnemy320('E040');
  // Keep the printed Enemy alive through both test Attacks and make Brace's
  // incoming-damage condition attainable on every Enemy attack die.
  Object.assign(soldier,{attack:9,encounterToken:'native-ember-brace',enemyUid1074:'native-ember-target'});
  g.tiles={'0,0':{...road,revealed:true,visited:true,revealResolved:true,edges:{},enemies:[soldier]},
   '2,0':{...road,id:'L053',name:'Isolated ally approach',revealed:true,visited:true,revealResolved:true,edges:{},enemies:[]}};
  g.activeEncounter320={id:'EN039',name:'Gravebound Patrol',token:'native-ember-brace',origin:{x:0,y:0}};
  g.hero={x:0,y:0};
  g.hp=11;
  g.conditions=[];
  g.lyra.x=2;
  g.lyra.y=0;
  g.equipped.Aldric={Weapon:'EQ003',Armor:null,Shield:null,Offhand:null,Accessory:[]};
  source='0,0';
 }
 const unit=ascStatusRules33627.body(g,hero);
 if(watch)Object.assign(unit,{x:0,y:0});
 if(daggers){g.lyra.x=5;g.lyra.y=0;Object.assign(unit,{hp:16,maxHp:16});}
 unit.actions=3;
 const held=watch?[...unit.hand,...unit.deck,...unit.discard]:[...g.heroHand,...g.heroDeck,...g.heroDiscard];
 const reaction=held.find(card=>card.id===cardId);
 if(!reaction?.uid)throw Error(`Missing the authored ${cardId} and physical card UID.`);
 if(watch)Object.assign(unit,{hand:[reaction],deck:held.filter(card=>card.uid!==reaction.uid&&card.speed==='Action').slice(0,2),discard:[]});
 else {g.heroHand=[reaction];g.heroDeck=[];g.heroDiscard=[]}
 if(ember){
  const index=g.lootDeck.indexOf('LT147');
  if(index<0)throw Error('Missing the single physical Dragonfire Ember.');
  g.lootDeck.splice(index,1);
  addInventoryItem(hero,'LT147','loot',1);
 }
 if(channel){
  const stock=g.equipmentDecks.Rare,index=stock.indexOf('EQ116');
  if(index<0)throw Error('Missing the physical Arcane Channeling Staff.');
  stock.splice(index,1);g.equipped[hero].Weapon='EQ116';
 }
 if(etched){
  const tile=g.tiles['0,0'],enemies=tile.enemies;
  g.gold=50;tile.enemies=[];tile.facilities=['Enchanting Table'];
  Object.assign(g.campaign,{downtime:true,day:2,lastQuestOutcome:{quest,day:1,outcome:'Completed'},
   professionMastery3280:{Enchanting:4},afterQuestExplore32920:{active:false}});
  addInventoryItem(hero,'LT069','loot',2);addInventoryItem(hero,'LT064','loot',1);
  if(ascDowntimeRules33622.act(g,hero,'Craft').error)throw Error('Expected an actual Craft activity.');
  const target=ascDowntimeRules33622.craftState(g,hero,'CR183').targets?.find(row=>row.slot==='Weapon');
  const item=ascDowntimeRules33622.craft(g,hero,'CR183',{targetReference:target?.reference});
  if(item.error||ascEquipmentInstances1061.weaponEtchingDamage(g,hero,g.equipped[hero].Weapon)!==1)
   throw Error(item.error||'The equipped Weapon was not etched.');
  tile.enemies=enemies;g.campaign.downtime=false;delete g.campaign.lastQuestOutcome;
 }
 g.lyra.actions=0;
 g.lyraHand=[];
 g.adventureStarted32723=true;
 g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:hero,started:{[hero]:true,Lyra:false},
  actions:{[hero]:3,Lyra:0},startSeqByHero:{[hero]:1,Lyra:0},passed:{[hero]:false,Lyra:false},activationSeq:1,seq:4};
 const state=serializableGameState();
 state.adventureStarted32723=true;
 return {state,source,cardUid:reaction.uid};
}

async function open(page,url){
 await page.goto(url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascPhaseSync33625?.ready()&&window.ascEnemyRuntime1074?.ready()&&window.ascStatus33627?.ready());
 await page.evaluate(()=>{
  window.nativeEmberMessages=[];
  const receiver=mpHandleMessage;
  mpHandleMessage=function(message){
   if(['ROOM_STATE','ROUND_RESOLVE_ACK','ENEMY_CHOICE_OFFER1074','ENEMY_CHOICE_REJECTED1074'].includes(message.type))nativeEmberMessages.push(message);
   return receiver.apply(this,arguments);
  };
 });
}
async function join(page,code,hero){
 await page.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpFreshNewGame32529=false;mpConnect()},{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1',null,{timeout:20000});
}
async function canonical(page){
 const after=await page.evaluate(()=>{const current=nativeEmberMessages.length;mpSend('REQUEST_STATE',{});return current});
 await page.waitForFunction(after=>nativeEmberMessages.slice(after).some(message=>message.type==='ROOM_STATE'),after);
 return page.evaluate(after=>nativeEmberMessages.slice(after).find(message=>message.type==='ROOM_STATE').data.game,after);
}
async function offer(page,ability){
 await page.waitForFunction(ability=>nativeEmberMessages.some(message=>message.type==='ENEMY_CHOICE_OFFER1074'&&
  message.data.ability===ability),ability,{timeout:20000});
 return page.evaluate(ability=>nativeEmberMessages.find(message=>message.type==='ENEMY_CHOICE_OFFER1074'&&message.data.ability===ability).data,ability);
}
async function pass(page){
 const button=page.locator('#pass32521');
 await expect(button).toBeEnabled();
 await button.click();
}
function observe(game,hero,enemyId,cardUid){
 const target=Object.entries(game.tiles).flatMap(([key,tile])=>(tile.enemies||[]).map(enemy=>({key,enemy})))
  .find(({enemy})=>enemy.roomEnemyId3301===enemyId);
 const zones=hero==='Rowan'?game.heroRuntimeStates.Rowan:{hand:game.heroHand,deck:game.heroDeck,discard:game.heroDiscard};
 return {round:game.round,tile:target?.key||null,hp:target?.enemy.hp??0,receipt:game.dragonfireEmber1061?.[hero]||null,
  ...(game.enemyRules1074?.receipts?.channelAttack1061?.[hero]?{channel:game.enemyRules1074.receipts.channelAttack1061[hero]}:{}),
  ...(game.enemyRules1074?.receipts?.starterAttackBonuses1061?.[hero]?.EQ134?
   {openingCut:game.enemyRules1074.receipts.starterAttackBonuses1061[hero].EQ134}:{}),
  discard:(zones.discard||[]).filter(card=>card.uid===cardUid).length,
  held:[...(zones.hand||[]),...(zones.deck||[])].some(card=>card.uid===cardUid),
  ember:(game.inventory[hero]||[]).filter(item=>item.id==='LT147').reduce((qty,item)=>qty+Number(item.qty),0),
  burned:game.lootDiscard.filter(item=>(item?.id||item)==='LT147').length};
}

async function playPhase(browser,server,{hero,ember,decline=false,etched=false,channel=false,daggers=false},info){
 const watch=hero==='Rowan',code=`DRAGONFIRE${hero}${ember?'ON':'OFF'}${Date.now()}`.toUpperCase();
 const file=path.join(server.dir,code+'.json');
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 const ordinaryOverwatch=[],phasePackets=[];
 try{
  for(const [page,role] of [[owner,hero],[peer,'Lyra']])page.on('websocket',socket=>{
   for(const direction of ['framesent','framereceived'])socket.on(direction,({payload})=>{
    let message;
    try{message=JSON.parse(String(payload))}catch(_){return}
    if(!/^(ROUND_RESOLVE|ENEMY_CHOICE|TURN_COMMAND)/.test(message.type))return;
    const {ability,braceStage,dragonfireOverwatchStage,op,optionId,reason,route,unavailable,strike}=message.data||{};
    phasePackets.push({role,direction,type:message.type,ability,braceStage,dragonfireOverwatchStage,op,optionId,reason,route,unavailable,
     ...((channel||daggers)&&strike?{strike}:{})});
   });
  });
  owner.on('dialog',dialog=>{
   if(watch&&dialog.type()==='confirm'&&dialog.message().includes('Play Overwatch')){
    ordinaryOverwatch.push(dialog.message());
    return ember||channel||daggers?dialog.dismiss():dialog.accept();
   }
   return dialog.type()==='prompt'?dialog.accept('1'):dialog.dismiss();
  });
  peer.on('dialog',dialog=>dialog.dismiss());
  await Promise.all([open(owner,server.url),open(peer,server.url)]);
  const {state,source,cardUid}=await owner.evaluate(seed,{hero,ember,etched,channel,daggers});
  fs.writeFileSync(file,JSON.stringify({room:code,state}));
  await join(owner,code,hero);await join(peer,code,'Lyra');
  await owner.waitForFunction(who=>ascRoomTurn33618.state()?.turnHero===who,hero);
  const start=await canonical(owner),enemyId=start.tiles[source].enemies[0].roomEnemyId3301;
  expect(enemyId).toBeTruthy();
  const before=observe(start,hero,enemyId,cardUid);
  expect(before).toMatchObject({round:1,tile:source,held:true,discard:0,receipt:null,ember:Number(ember),burned:0});
  await pass(owner);
  await peer.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero===null);
  await peer.evaluate(()=>ascRoomTurn33618.claim());
  await peer.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Lyra');
  await pass(peer);
  const reaction=owner.locator('#reactionOverlay');
  if(watch&&(ember||channel||daggers)){
   const pending=await offer(owner,'H005-017.Overwatch');
   expect(pending).toMatchObject({hero:'Rowan',responderRole:'Rowan',options:expect.arrayContaining([{id:'overwatch',label:'Play Overwatch (1 Action)'}])});
   if(daggers)await expect(peer.locator('#reactionOverlay').getByRole('button',{name:'Play Overwatch (1 Action)',exact:true})).toHaveCount(0);
   await reaction.getByRole('button',{name:decline?'Decline':'Play Overwatch (1 Action)',exact:true}).click({timeout:15000});
  }else if(!watch){
   const play=await offer(owner,'H001-010.Brace');
   expect(play).toMatchObject({hero:'Aldric',responderRole:'Aldric',braceStage:'play'});
   await reaction.getByRole('button',{name:/Use Brace/}).click();
   const counter=await offer(owner,'H001-010.Counter');
   expect(counter).toMatchObject({hero:'Aldric',responderRole:'Aldric',braceStage:'counter'});
   expect(Number(counter.prompt.match(/dealt (\d+) damage/)?.[1])).toBeGreaterThan(2);
   await reaction.getByRole('button',{name:/Make basic Attack/i}).click();
  }
  await expect.poll(async()=>observe(await canonical(peer),hero,enemyId,cardUid),{timeout:20000})
   .toMatchObject({round:2,discard:decline?0:1,held:decline,ember:Number(ember),burned:0});
  const result=observe(await canonical(peer),hero,enemyId,cardUid);
  expect(result.tile).toBe(watch&&!daggers?'3,0':'0,0');
  expect(result.hp).toBeGreaterThan(0);
  if(decline)expect(result.hp).toBe(before.hp);
  else expect(result.hp).toBeLessThan(before.hp);
  if(etched){
   const canonicalWeapon=(await canonical(peer)).equippedInstances1061[hero].Weapon;
   expect(canonicalWeapon).toMatchObject({instanceId:state.game.equippedInstances1061[hero].Weapon.instanceId,
    attachment:{id:'CR183'}});
  }
  expect(observe(await canonical(owner),hero,enemyId,cardUid)).toEqual(result);
  expect(observe(JSON.parse(fs.readFileSync(file,'utf8')).state.game,hero,enemyId,cardUid)).toEqual(result);
  if(ember||channel||daggers){
   if(decline||channel||daggers)expect(result.receipt).toBeNull();
   else expect(result.receipt).toMatchObject({round:1,eventId:expect.any(String)});
   if(channel){
    const hit=phasePackets.find(packet=>packet.direction==='framesent'&&packet.strike?.attack?.channelAttack1061)?.strike;
    expect(hit?.attack.channelAttack1061).toMatchObject({round:1,cardUid});
    expect(hit.afterDamage).toBe(hit.incoming+1);
    expect(result.channel).toMatchObject({round:1,cardUid,eventId:hit.attack.eventId});
    expect(result.hp).toBe(before.hp-hit.afterDamage);
    await info.attach('channel-phase-attack',{body:JSON.stringify({before,result,hit}),contentType:'application/json'});
   }
   if(daggers){
    const hit=phasePackets.find(packet=>packet.direction==='framesent'&&packet.strike?.attack?.starterRiposte1061)?.strike;
    expect(hit?.attack).toMatchObject({ranged:false,starterRiposte1061:{weapon:'EQ134',round:1,cardUid}});
    expect(hit.afterDamage).toBe(hit.incoming+1);
    expect(result.openingCut).toEqual({round:1,eventId:hit.attack.eventId});
    expect(result.hp).toBe(before.hp-hit.afterDamage);
    await info.attach('opening-cut-melee-overwatch',{body:JSON.stringify({before,result,hit}),contentType:'application/json'});
   }
   expect(ordinaryOverwatch).toHaveLength(0);
   await open(owner,server.url);
   await join(owner,code,hero);
   expect(observe(await canonical(owner),hero,enemyId,cardUid)).toEqual(result);
  }else{
   expect(result.receipt).toBeNull();
   if(watch)expect(ordinaryOverwatch).toHaveLength(1);
  }
  return result;
 }catch(error){
  const transcript=info.outputPath(`${hero}-${ember?'ember':'control'}-phase.json`);
  fs.writeFileSync(transcript,JSON.stringify(phasePackets));
  await info.attach('phase-wire',{contentType:'application/json',path:transcript});
  await info.attach('phase-room-server',{contentType:'text/plain',body:server.log()});
  throw error;
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
}

for(const [hero,description] of [['Aldric','Brace against the original attacker'],['Rowan','Overwatch on the third connection']]){
 phaseTest(`EQ116 Channel adds one Attack to native ${description}`,async({browser,server},info)=>{
  test.setTimeout(85000);
  await playPhase(browser,server,{hero,ember:false,channel:true},info);
 });
 phaseTest(`LT147 authenticated ${description} deals exactly one more damage and keeps the receipt across rejoin`,async({browser,server},info)=>{
  test.setTimeout(140000);
  const control=await playPhase(browser,server,{hero,ember:false},info);
  const withEmber=await playPhase(browser,server,{hero,ember:true},info);
  expect(withEmber.hp).toBe(control.hp-1);
 });
}

phaseTest('LT147 explicitly declining authenticated Overwatch keeps its physical card and Ember unspent',async({browser,server},info)=>{
 test.setTimeout(90000);
 await playPhase(browser,server,{hero:'Rowan',ember:true,decline:true},info);
});

for(const [hero,label] of [['Aldric','Brace'],['Rowan','Overwatch beyond the Bow range']]){
 phaseTest(`CR183 and LT147 both resolve on authenticated ${label}`,async({browser,server},info)=>{
  test.setTimeout(140000);
  const withEmber=await playPhase(browser,server,{hero,ember:true},info);
  const etched=await playPhase(browser,server,{hero,ember:true,etched:true},info);
  expect(etched.hp).toBe(withEmber.hp-1);
 });
}

phaseTest('EQ134 native melee Overwatch preserves the owner’s exact paid Opening Cut across rejoin',async({browser,server},info)=>{
 test.setTimeout(85000);
 await playPhase(browser,server,{hero:'Rowan',ember:false,daggers:true},info);
});
