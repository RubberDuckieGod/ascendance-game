'use strict';

const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
const net=require('node:net');
const os=require('node:os');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {once}=require('node:events');

const phaseTest=test.extend({server:async({},use)=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-native-dragonfire-counter-'));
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

const reactions={
 Kael:{id:'H009-018',name:'Counter Strike',cost:0},
 Garruk:{id:'H012-018',name:'Blood for Blood',cost:1},
 Lucien:{id:'H015-005',name:'Riposte',cost:1},
};

function seed({hero,online,wrong,emptyDeck=false,immediate=false,etched=false,commonWeapon=false,maul=null,emberWithMaul=false,vampiric=false,preventEnemyHit=false,channel=false,starter,ballista=false,stormcleaver=false}){
 const garruk=hero==='Garruk',kael=hero==='Kael',cardId=garruk?'H012-018':kael?'H009-018':'H015-005';
 const actions=kael&&(!online||immediate)?0:3;
 init('Q003',immediate?['Aldric',hero]:online?[hero,'Lyra']:[hero]);
 lobbyClose();
 g.campaign.instanceId32537='native-ember-counter-'+hero;
 g.activeHero=g.turnHero=hero;
 g.round=1;
 g.phase='Hero Phase';
 const road=g.pool.find(tile=>tile.id==='L001');
 if(!road)throw Error('Missing the printed counterattack Location.');
 const attackerId=immediate?'E032':maul&&!garruk?'E025':kael||stormcleaver?'E001':'E006';
 const enemy={...encounterEnemy320(attackerId),enemyUid1074:'native-counter-attacker'};
 if(maul==='blocked'&&!kael)enemy.conditions=['Immovable'];
 const tile={...road,revealed:true,visited:true,revealResolved:true,enc:false,edges:{},enemies:[enemy]};
 g.tiles={'0,0':tile};
 if(immediate){
  Object.assign(enemy,{hp:15,armor:0,attack:0,range:0});
  Object.assign(tile,{id:'L021',name:'Goblin Throne Room',edges:{E:true}});
 }else if(vampiric)enemy.hp=2;
 else if(stormcleaver)enemy.hp=1;
 const unit=ascStatusRules33627.body(g,hero);
 Object.assign(unit,{x:0,y:0,actions,conditions:garruk||wrong?[]:['Protected',{name:'Barrier',remaining:2}]});
 if(vampiric)unit.hp-=3;
 if(preventEnemyHit){
  enemy.attack=0;
  unit.conditions=['Protected',{name:'Barrier',remaining:2}];
 }
 if(maul&&!garruk)unit.conditions.push('Guarded');
 const cards=[...unit.hand,...unit.deck,...unit.discard],card=cards.find(row=>row.id===cardId);
 if(!card?.uid)throw Error('Missing the actual authored Reaction card.');
 const others=cards.filter(row=>row.uid!==card.uid);
 Object.assign(unit,{hand:[card],deck:emptyDeck?[]:others,discard:emptyDeck?others:[]});
 const epicStock=g.equipmentDecks.Epic;
 if(!stormcleaver){
  const armorIndex=epicStock.indexOf('EQ093'),emberIndex=g.lootDeck.indexOf('LT147');
  if(armorIndex<0||emberIndex<0)throw Error('Missing the physical plate or Dragonfire Ember.');
  epicStock.splice(armorIndex,1);
  g.lootDeck.splice(emberIndex,1);
  if(g.equipped[hero].Armor)addInventoryItem(hero,g.equipped[hero].Armor,'equipment',1);
  g.equipped[hero].Armor='EQ093';
 }
 if(stormcleaver){
  const index=epicStock.indexOf('EQ018');
  if(index<0)throw Error('Missing the physical Epic Stormcleaver.');
  epicStock.splice(index,1);
  addInventoryItem(hero,'EQ018','equipment',1);
  equipInventoryItem(hero,'equipment:EQ018');
  if(g.equipped[hero].Weapon!=='EQ018')throw Error('Garruk could not equip Stormcleaver.');
  const token='native-stormcleaver-counter-encounter';
  const survivor=(id,conditions)=>({...encounterEnemy320('E001'),enemyUid1074:`native-stormcleaver-${id}`,
   encounterToken:token,conditions});
  enemy.encounterToken=token;
  tile.enemies.push(survivor('local',['Stunned']),survivor('ward',['Stunned','Ward']));
  tile.edges.E=true;
  g.tiles['1,0']={...tile,id:'L003',name:'Connected Woodlands',edges:{W:true},enemies:[survivor('distant',['Stunned'])]};
  g.activeEncounter320={id:'EN001',token};
  (g.mechanics33621??={}).encounterSerial=0;
 }else if(ballista){
  const index=epicStock.indexOf('EQ058');
  if(index<0)throw Error('Missing the physical Arcane Ballista.');
  epicStock.splice(index,1);g.lootDeck.push('LT147');
  addInventoryItem(hero,'EQ058','equipment',1);
  equipInventoryItem(hero,'equipment:EQ058');
  if(g.equipped[hero].Weapon!=='EQ058')throw Error('Lucien could not equip the Arcane Ballista.');
  Object.assign(enemy,{hp:40,max:40,attack:0,armor:18,conditions:[{name:'Barrier',remaining:2}]});
 }else if(starter){
  g.lootDeck.push('LT147');
  if(g.equipped[hero].Weapon!==starter){
   if(starter==='EQ133'){
    if(g.equipped.Lucien.Weapon!==starter)throw Error('Missing Lucien’s authored Duelist’s Foil.');
    g.equipped.Lucien.Weapon=null;
   }else{
    const stock=g.equipmentDecks.Common,index=stock.indexOf(starter);
    if(index<0)throw Error('Missing the physical Balanced Daggers.');
    stock.splice(index,1);
   }
   addInventoryItem(hero,starter,'equipment',1);
   equipInventoryItem(hero,'equipment:'+starter);
  }
  if(g.equipped[hero].Weapon!==starter)throw Error(`Expected ${hero} to equip ${starter}.`);
 }else if(channel){
  const rare=g.equipmentDecks.Rare,index=rare.indexOf('EQ116');
  if(index<0)throw Error('Missing the physical Arcane Channeling Staff.');
  rare.splice(index,1);g.lootDeck.push('LT147');
  addInventoryItem(hero,'EQ116','equipment',1);
  equipInventoryItem(hero,'equipment:EQ116');
  if(g.equipped[hero].Weapon!=='EQ116')throw Error(`${hero} could not equip the physical Staff.`);
 }else if(vampiric){
  const epic=g.equipmentDecks.Epic,index=epic.indexOf('EQ007');
  if(index<0)throw Error('Missing the one physical Vampiric Longsword.');
  epic.splice(index,1);addInventoryItem(hero,'EQ007','equipment',1);
  equipInventoryItem(hero,'equipment:EQ007');
  if(g.equipped[hero].Weapon!=='EQ007')throw Error(`${hero} could not equip the physical Vampiric Longsword.`);
  g.lootDeck.push('LT147');
 }else if(maul){
  if(emberWithMaul)addInventoryItem(hero,'LT147','loot',1);else g.lootDeck.push('LT147');
  const rare=g.equipmentDecks.Rare,index=rare.indexOf('EQ023');
  if(index<0)throw Error('Missing the one physical Maul of the Mountain.');
  rare.splice(index,1);
  addInventoryItem(hero,'EQ023','equipment',1);
  equipInventoryItem(hero,'equipment:EQ023');
  if(g.equipped[hero].Weapon!=='EQ023')throw Error(`${hero} could not equip the physical Maul.`);
  tile.edges.E=true;
  g.tiles['1,0']={...tile,id:'L003',name:'Counter Strike Push destination',edges:{W:true},enemies:[],sealed:maul==='blocked'&&kael};
 }else {
  addInventoryItem(hero,'LT147','loot',1);
  if(commonWeapon){
   const stock=g.equipmentDecks.Uncommon,index=stock.indexOf('EQ004');
   if(index<0)throw Error('Expected the stocked Steel Longsword.');
   stock.splice(index,1);
   if(g.equipped[hero].Weapon)addInventoryItem(hero,g.equipped[hero].Weapon,'equipment',1);
   Object.assign(g.equipped[hero],{Weapon:'EQ004',Offhand:null,Shield:null});
  }
 }
 if(etched){
  g.gold=50;const enemies=tile.enemies;tile.enemies=[];tile.facilities=['Enchanting Table'];
  Object.assign(g.campaign,{downtime:true,day:2,lastQuestOutcome:{quest:'Q003',day:1,outcome:'Completed'},
   professionMastery3280:{Enchanting:4},afterQuestExplore32920:{active:false}});
  for(const [id,count] of [['LT069',2],['LT064',1]]){
   if(vampiric||ballista)for(let i=0;i<count;i++){
    const index=g.lootDeck.indexOf(id);
    if(index<0)throw Error('Missing a finite Weapon Etching input '+id);
    g.lootDeck.splice(index,1);
   }
   addInventoryItem(hero,id,'loot',count);
  }
  if(ascDowntimeRules33622.act(g,hero,'Craft').error)throw Error('Expected an actual Craft activity.');
  const target=ascDowntimeRules33622.craftState(g,hero,'CR183').targets?.find(row=>row.slot==='Weapon');
  const item=ascDowntimeRules33622.craft(g,hero,'CR183',{targetReference:target?.reference});
  if(item.error||ascEquipmentInstances1061.weaponEtchingDamage(g,hero,ballista?'EQ058':vampiric?'EQ007':maul?'EQ023':'EQ004')!==1)throw Error(item.error||'The Weapon was not etched.');
  tile.enemies=enemies;g.campaign.downtime=false;delete g.campaign.lastQuestOutcome;
 }
 if(!online){
  lobbySetMultiplayerControls('local','LOCAL-EMBER-COUNTER',hero);
  render();
  return {cardUid:card.uid,attackerId};
 }
 if(immediate){
  g.tiles['1,0']={...tile,id:'L003',name:'Revealed Archer’s approach',edges:{W:true},enemies:[]};
  g.hero={x:1,y:0};
  g.actions=3;
  g.equipped.Aldric={Weapon:'EQ045',Armor:null,Shield:null,Offhand:null,Accessory:[]};
  g.activeHero=g.turnHero='Aldric';
  g.adventureStarted32723=true;
  g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:'Aldric',
   started:{Aldric:true,[hero]:true},actions:{Aldric:3,[hero]:actions},startSeqByHero:{Aldric:1,[hero]:1},
   passed:{Aldric:false,[hero]:false},activationSeq:1,seq:4};
  const state=serializableGameState();
  state.adventureStarted32723=true;
  return {state,cardUid:card.uid};
 }
 g.tiles['2,0']={...tile,id:'L003',name:'Isolated ally approach',enemies:[]};
 Object.assign(g.lyra,{x:2,y:0,actions:0});
 g.lyraHand=[];
 g.adventureStarted32723=true;
 g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:hero,started:{[hero]:true,Lyra:false},
  actions:{[hero]:actions,Lyra:0},startSeqByHero:{[hero]:1,Lyra:0},passed:{[hero]:false,Lyra:false},activationSeq:1,seq:4};
 const state=serializableGameState();
 state.adventureStarted32723=true;
 return {state,cardUid:card.uid,attackerId,uids:cards.map(row=>row.uid).sort()};
}

function view(game,hero,cardUid){
 const unit=game.heroRuntimeStates[hero];
 const enemy=Object.values(game.tiles).flatMap(tile=>tile.enemies||[]).find(row=>row.enemyUid1074==='native-counter-attacker');
 return {
  round:game.round,heroHp:unit.hp,enemyHp:enemy?.hp??0,
  receipt:game.dragonfireEmber1061?.[hero]||null,
  ...(game.enemyRules1074?.receipts?.channelAttack1061?.[hero]?{channel:game.enemyRules1074.receipts.channelAttack1061[hero]}:{}),
  ...(game.enemyRules1074?.receipts?.starterAttackBonuses1061?.[hero]?{starter:game.enemyRules1074.receipts.starterAttackBonuses1061[hero]}:{}),
  ...(game.equipped?.[hero]?.Weapon==='EQ058'?{ballista:'EQ058:copy:'+game.equippedInstances1061?.[hero]?.Weapon?.instanceId,
   exhausted:game.arcaneBallistaExhausted1061??null,barrier:enemy?.conditions.find(condition=>condition?.name==='Barrier')??null}:{}),
  held:unit.hand.some(card=>card.uid===cardUid),discard:unit.discard.filter(card=>card.uid===cardUid).length,
  ember:game.inventory[hero].find(row=>row.id==='LT147')?.qty||0,
  spends:game.adventureLog.filter(line=>String(line).includes(hero+' spends '+(hero==='Kael'?'0 Actions':'1 Action')+' to React.')).length,
  nativeAttack:game.adventureLog.some(line=>String(line).includes('ENEMY ATTACK')),
 };
}
const localView=(page,hero,cardUid)=>page.evaluate(({fn,hero,cardUid})=>(0,eval)('('+fn+')')(g,hero,cardUid),
 {fn:view.toString(),hero,cardUid});

async function playSolo(browser,server,hero,{wrong=false,commonWeapon=false,maul=false,starter,ballista=false}={}){
 const context=await browser.newContext();
 try{
  const page=await context.newPage(),reaction=reactions[hero],prompts=[];
  page.on('dialog',dialog=>{
   if(dialog.type()==='confirm'&&dialog.message().includes('Play '+reaction.name+' for '+reaction.cost+' Action'+(reaction.cost===1?'':'s')+'?')){
    prompts.push(dialog.message());return dialog.accept();
   }
   return dialog.dismiss();
  });
  await open(page,server.url);
  const {cardUid}=await page.evaluate(seed,{hero,online:false,wrong,commonWeapon,maul:maul?'push':null,etched:maul||ballista,emberWithMaul:maul,starter,ballista});
  const before=await localView(page,hero,cardUid);
  const ember=Number(!starter&&!ballista);
  expect(before).toMatchObject({round:1,held:true,discard:0,receipt:null,ember,spends:0});
  const readTurn=()=>page.evaluate(()=>({hero:g.activeHero,actions:ascStatusRules33627.body(g,'Lucien').actions}));
  const beforeTurn=ballista?await readTurn():null;
  if(ballista)await page.evaluate(cardUid=>{
   const world=ascEnemyWorld1074,original=world.damageEnemy;
   world.damageEnemy=function(game,enemy,amount,attack){
    const result=original.apply(this,arguments);
    if(attack?.arcaneBallista1061?.cardUid===cardUid){
     const unit=ascStatusRules33627.body(game,'Lucien');
     window.paidBallistaRiposteShot={round:game.round,actions:unit.actions,
      discarded:unit.discard.some(card=>card.uid===cardUid),damage:result.damage,damageType:attack.damageType,
      exhausted:{...game.arcaneBallistaExhausted1061}};
    }
    return result;
   };
  },cardUid);
  await pass(page);
  if(maul){
   const overlay=page.locator('#reactionOverlay');
   await expect(overlay.locator('#reactionText')).toContainText('Earthbreaker');
   await expect(overlay.locator('#useReaction')).toHaveText(/^Push to /);
   await overlay.locator('#useReaction').click();
  }
  await expect.poll(()=>localView(page,hero,cardUid),{timeout:20000}).toMatchObject({round:2});
  const after=await localView(page,hero,cardUid);
  expect(after.nativeAttack).toBe(true);
  if(wrong){
   expect(prompts).toHaveLength(0);
   expect(after.heroHp).toBeLessThan(before.heroHp);
   expect(after).toMatchObject({enemyHp:before.enemyHp,held:true,discard:0,receipt:null,ember:1,spends:0});
  }else{
   expect(prompts).toHaveLength(1);
   expect(after).toMatchObject({held:false,discard:1,receipt:starter||ballista?null:{round:1,eventId:expect.any(String)},ember,spends:1});
   if(starter)expect(after.starter).toEqual({[starter]:{round:1,eventId:expect.any(String)}});
   if(hero!=='Garruk'){expect(after.heroHp).toBe(before.heroHp);expect(prompts[0]).toContain('dealt 0 damage')}
   else expect(after.heroHp).toBeLessThan(before.heroHp);
   expect(after.enemyHp).toBeGreaterThan(0);
   expect(after.enemyHp).toBeLessThan(before.enemyHp);
  }
  if(maul){
   expect(await page.evaluate(hero=>({tile:g.tiles['1,0'].enemies.find(enemy=>enemy.enemyUid1074==='native-counter-attacker')?.hp,
    weapon:g.equippedInstances1061[hero].Weapon}),hero)).toMatchObject({tile:after.enemyHp,weapon:{id:'EQ023',attachment:{id:'CR183'}}});
  }
  const shot=ballista?await page.evaluate(()=>paidBallistaRiposteShot):null;
  if(ballista){
   expect(beforeTurn).toEqual({hero:'Lucien',actions:3});
   expect(before).toMatchObject({enemyHp:40,barrier:{name:'Barrier',remaining:2},exhausted:null});
   expect(shot).toEqual({round:1,actions:beforeTurn.actions-1,discarded:true,damage:10,damageType:'Force',exhausted:{[before.ballista]:true}});
   expect(await readTurn()).toEqual({hero:'Lucien',actions:3});
   expect(after).toMatchObject({round:2,enemyHp:30,barrier:before.barrier,exhausted:null});
   await page.evaluate(()=>{applySerializedGameState(serializableGameState());render()});
   await expect.poll(()=>localView(page,hero,cardUid)).toEqual(after);
  }
  return ballista?{...after,shot}:after;
 }finally{await context.close()}
}

async function playRoom(browser,server,hero,info,{decline=false,emptyDeck=false,etched=false,commonWeapon=false,channel=false,starter,ballista=false}={}){
 const code=`EMBERCOUNTER${hero}${Date.now()}`.toUpperCase(),file=path.join(server.dir,code+'.json');
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 const wire=[];
 try{
  for(const [client,role] of [[owner,hero],[peer,'Lyra']]){
   client.on('dialog',dialog=>dialog.dismiss());
   client.on('websocket',socket=>{
    for(const direction of ['framesent','framereceived'])socket.on(direction,({payload})=>{
     let packet;try{packet=JSON.parse(String(payload))}catch(_){return}
     if(!/^(ENEMY_CHOICE|ROUND_RESOLVE)/.test(packet.type))return;
     const {ability,optionId,reason,postDamageCounter1061}=packet.data||{};
     wire.push({role,direction,type:packet.type,ability,optionId,reason,postDamageCounter1061});
    });
   });
  }
  await Promise.all([open(owner,server.url),open(peer,server.url)]);
  const {state,cardUid,uids}=await owner.evaluate(seed,{hero,online:true,wrong:false,emptyDeck,etched:etched||ballista,commonWeapon,channel,starter,ballista});
  fs.writeFileSync(file,JSON.stringify({room:code,state}));
  await join(owner,code,hero);await join(peer,code,'Lyra');
  await owner.waitForFunction(who=>ascRoomTurn33618.state()?.turnHero===who,hero);
  const initial=await canonical(owner);
  const before=view(initial,hero,cardUid);
  if(hero==='Kael')expect(initial.roomAuthority3300.actions.Kael).toBe(3);
  const ember=Number(!channel&&!starter&&!ballista);
  expect(before).toMatchObject({round:1,held:true,discard:0,receipt:null,ember,spends:0});
  await pass(owner);
  await peer.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero===null);
  await peer.evaluate(()=>ascRoomTurn33618.claim());
  await peer.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Lyra');
  await pass(peer);
  const reaction=reactions[hero],pending=await offer(owner,reaction.id+'.Counter');
  expect(pending).toMatchObject({hero,responderRole:hero,postDamageCounter1061:true});
  const incoming=Number(pending.prompt.match(/dealt (\d+) damage/)?.[1]);
  if(hero!=='Garruk')expect(incoming).toBe(0);
  else expect(incoming).toBeGreaterThan(0);
  await owner.locator('#reactionOverlay').getByRole('button',{name:decline?'Decline':`Use ${reaction.name} (${reaction.cost} Action${reaction.cost===1?'':'s'})`,exact:true})
   .click({timeout:15000});
  await expect.poll(async()=>view(await canonical(peer),hero,cardUid),{timeout:20000}).toMatchObject({round:2});
  const result=view(await canonical(peer),hero,cardUid);
  expect(result).toMatchObject({heroHp:before.heroHp-incoming,held:decline,discard:decline?0:1,ember,spends:decline?0:1});
  const hit=wire.find(message=>message.postDamageCounter1061?.stage==='settle')?.postDamageCounter1061;
  if(decline){expect(hit).toBeUndefined();expect(result.receipt).toBeNull();expect(result.enemyHp).toBe(before.enemyHp)}
  else{
   expect(hit?.cardUid).toBe(cardUid);
   expect(hit?.strike?.afterDamage).toBeGreaterThan(0);
   if(etched)expect(hit.strike.attack.etchedWeapon1061).toMatchObject({weaponId:'EQ004',instanceId:state.game.equippedInstances1061[hero].Weapon.instanceId,slot:'Weapon'});
   expect(result.enemyHp).toBe(before.enemyHp-hit.strike.afterDamage-ember);
   if(channel){
    expect(result.receipt).toBeNull();
    expect(result.channel).toMatchObject({round:1,cardUid,eventId:hit.strike.attack.eventId});
    expect(hit.strike.attack.channelAttack1061).toMatchObject({round:1,cardUid});
    expect(hit.strike.afterDamage).toBe(hit.strike.incoming+1);
    await info.attach('channel-counterattack',{body:JSON.stringify({before,result,hit}),contentType:'application/json'});
   }else if(ballista){
    expect(before).toMatchObject({enemyHp:40,barrier:{name:'Barrier',remaining:2},exhausted:null});
    expect(result).toMatchObject({enemyHp:30,receipt:null,barrier:before.barrier,exhausted:{[before.ballista]:true}});
    expect(hit.strike).toMatchObject({sourceEnemyId:hit.strike.enemyId,incoming:9,afterDamage:10,
     payment:{cardUid,before:3,after:2,attackOnly:0,discarded:true},
     attack:{attackerId:'Lucien',weaponId:'EQ058',weaponAttack:true,ranged:false,damageType:'Force',
      arcaneBallista1061:{copy:before.ballista,cardUid}}});
    await info.attach('paid-ballista-riposte',{body:JSON.stringify({before,result,hit}),contentType:'application/json'});
   }else if(starter){
    expect(result.receipt).toBeNull();
    expect(result.starter).toEqual({[starter]:{round:1,eventId:hit.strike.attack.eventId}});
    expect(hit.strike.attack.starterRiposte1061).toEqual({weapon:starter,round:1,cardUid,minimum:0,withoutBonus:hit.strike.incoming});
    expect(hit.strike.afterDamage).toBe(hit.strike.incoming+1);
    await info.attach('starter-riposte',{body:JSON.stringify({before,result,hit}),contentType:'application/json'});
   }else expect(result.receipt).toMatchObject({round:1,eventId:hit.strike.attack.eventId});
  }
  expect(view(JSON.parse(fs.readFileSync(file,'utf8')).state.game,hero,cardUid)).toEqual(result);
  await open(owner,server.url);
  await join(owner,code,hero);
  await expect.poll(()=>localView(owner,hero,cardUid)).toEqual(result);
  if(emptyDeck){
   const beforeClaim=(await canonical(peer)).heroRuntimeStates[hero];
   expect(beforeClaim.deck).toHaveLength(0);
   expect(beforeClaim.hand).toHaveLength(0);
   expect(beforeClaim.discard.map(card=>card.uid).sort()).toEqual(uids);
   await owner.evaluate(()=>ascRoomTurn33618.claim());
   await owner.waitForFunction(who=>ascRoomTurn33618.state()?.turnHero===who,hero);
   const claimed=await canonical(peer),zones=claimed.heroRuntimeStates[hero];
   expect(zones.hand).toHaveLength(2);
   expect(zones.discard).toHaveLength(0);
   expect([...zones.hand,...zones.deck].map(card=>card.uid).sort()).toEqual(uids);
   expect(claimed.dragonfireEmber1061[hero]).toEqual(result.receipt);
  }
  return result;
 }catch(error){
  const transcript=info.outputPath('counterattack-wire.json');
  fs.writeFileSync(transcript,JSON.stringify(wire));
  await info.attach('counterattack-wire',{contentType:'application/json',path:transcript});
  await info.attach('counterattack-server',{contentType:'text/plain',body:server.log()});
  throw error;
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
}

function stormcleaverCounterView(game,cardUid){
 const hero='Garruk',unit=game.heroRuntimeStates[hero];
 const find=id=>Object.values(game.tiles).flatMap(tile=>tile.enemies||[]).find(enemy=>enemy.enemyUid1074===id);
 const state=id=>{
  const enemy=find(`native-stormcleaver-${id}`);
  const conditions=(enemy?.conditions||[]).map(condition=>typeof condition==='string'?condition:condition.name);
  return {hp:enemy?.hp??0,staggered:conditions.includes('Staggered'),ward:conditions.includes('Ward')};
 };
 return {round:game.round,heroHp:unit.hp,sourceHp:find('native-counter-attacker')?.hp??0,
  local:state('local'),protected:state('ward'),distant:state('distant'),
  held:unit.hand.some(card=>card.uid===cardUid),discard:unit.discard.filter(card=>card.uid===cardUid).length,
  counterPayments:game.adventureLog.filter(line=>line.includes('Garruk spends 1 Action to React.')).length,
  crash:game.enemyRules1074?.receipts?.stormcleaverCrash1061??[],
  weapon:game.equipped[hero].Weapon,stock:game.equipmentDecks.Epic.filter(id=>id==='EQ018').length,
  copies:game.inventory[hero].filter(item=>item.id==='EQ018').reduce((quantity,item)=>quantity+Number(item.qty),
   Number(game.equipped[hero].Weapon==='EQ018')),
  ember:game.inventory[hero].some(item=>item.id==='LT147'),
 };
}

for(const hosted of [false,true])phaseTest(`EQ018 ${hosted?'hosted':'solo'} Blood for Blood triggers Thunder Crash in the Enemy phase`,async({browser,server},info)=>{
 const code=`STORMCLEAVERCOUNTER${Date.now()}`,file=path.join(server.dir,code+'.json');
 const contexts=await Promise.all(Array.from({length:hosted?2:1},()=>browser.newContext()));
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 const pages=[owner,...(peer?[peer]:[])];
 const hero='Garruk',reaction=reactions[hero];
 try{
  await Promise.all(pages.map(page=>open(page,server.url)));
  const {state,cardUid}=await owner.evaluate(seed,{hero,online:hosted,stormcleaver:true});
  const local=page=>page.evaluate(({source,cardUid})=>(0,eval)(`(${source})`)(g,cardUid),
   {source:stormcleaverCounterView.toString(),cardUid});
  if(peer){
   fs.writeFileSync(file,JSON.stringify({room:code,state}));
   await join(owner,code,hero);await join(peer,code,'Lyra');
   await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Garruk');
  }
  const before=peer?stormcleaverCounterView(await canonical(owner),cardUid):await local(owner);
  expect(before).toMatchObject({round:1,sourceHp:1,held:true,discard:0,counterPayments:0,
   weapon:'EQ018',stock:0,copies:1,ember:false,crash:[],local:{staggered:false},protected:{ward:true,staggered:false},distant:{staggered:false}});
  await pass(owner);
  if(peer){
   await peer.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero===null);
   await peer.evaluate(()=>ascRoomTurn33618.claim());
   await peer.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Lyra');
   await pass(peer);
   const pending=await offer(owner,reaction.id+'.Counter');
   expect(pending).toMatchObject({hero,responderRole:hero,postDamageCounter1061:true});
   expect(Number(pending.prompt.match(/dealt (\d+) damage/)?.[1])).toBeGreaterThan(0);
  }
  const choice=peer?owner.locator('#reactionOverlay'):owner.getByRole('dialog',{name:reaction.name,exact:true});
  await choice.getByRole('button',{name:'Use Blood for Blood (1 Action)',exact:true}).click();
  const read=peer?async()=>stormcleaverCounterView(await canonical(peer),cardUid):()=>local(owner);
  await expect.poll(read,{timeout:20000}).toMatchObject({round:2,sourceHp:0,held:false,discard:1,counterPayments:1});
  const after=await read();
  expect(after.heroHp).toBeLessThan(before.heroHp);
  expect(after).toMatchObject({weapon:before.weapon,stock:before.stock,copies:before.copies,ember:false,
   local:{...before.local,staggered:true},protected:{...before.protected,ward:false},distant:before.distant});
  expect(after.crash).toHaveLength(1);
  expect(JSON.parse(after.crash[0]).slice(-2)).toEqual(['travel','native-stormcleaver-counter-encounter']);
  if(peer){
   expect(stormcleaverCounterView(JSON.parse(fs.readFileSync(file,'utf8')).state.game,cardUid)).toEqual(after);
   await open(owner,server.url);
   await join(owner,code,hero);
  }else await owner.evaluate(()=>{applySerializedGameState(serializableGameState());render()});
  await expect.poll(()=>local(owner)).toEqual(after);
  await info.attach('stormcleaver-enemy-phase-counter',{body:JSON.stringify({before,after}),contentType:'application/json'});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

phaseTest('EQ058 Solo native paid Riposte fires after Lucien actually takes zero damage',async({browser,server},info)=>{
 const settled=await playSolo(browser,server,'Lucien',{ballista:true});
 await info.attach('paid-ballista-solo-riposte',{body:JSON.stringify(settled),contentType:'application/json'});
});

phaseTest('EQ058 Room native paid Riposte spends the owner’s Action and exact card',async({browser,server},info)=>{
 await playRoom(browser,server,'Lucien',info,{ballista:true});
});

for(const hero of ['Lucien','Kael','Garruk'])for(const starter of ['EQ133','EQ134'])phaseTest(
 `${starter} native ${reactions[hero].name} applies the real Enemy Attack Reaction in solo and room`,async({browser,server},info)=>{
 test.setTimeout(95000);
 const solo=await playSolo(browser,server,hero,{starter});
 const room=await playRoom(browser,server,hero,info,{starter});
 expect(room.enemyHp).toBe(solo.enemyHp);
});

for(const hero of Object.keys(reactions)){
 phaseTest(`EQ116 Channel adds one Attack to native ${reactions[hero].name}`,async({browser,server},info)=>{
  test.setTimeout(85000);
  await playRoom(browser,server,hero,info,{channel:true});
 });
 phaseTest(`LT147 native ${reactions[hero].name} adds one damage after its printed Enemy Attack trigger in solo and room`,async({browser,server},info)=>{
  test.setTimeout(125000);
  const solo=await playSolo(browser,server,hero);
  const room=await playRoom(browser,server,hero,info);
  expect(room.enemyHp).toBe(solo.enemyHp);
 });
}

phaseTest('LT147 Decline and a wrong Riposte trigger leave its Action, card and Ember unspent',async({browser,server},info)=>{
 test.setTimeout(115000);
 await playSolo(browser,server,'Lucien',{wrong:true});
 await playRoom(browser,server,'Lucien',info,{decline:true});
});

phaseTest('LT147 Counter Strike declines or stays unavailable when Kael actually loses Health',async({browser,server},info)=>{
 test.setTimeout(115000);
 await playSolo(browser,server,'Kael',{wrong:true});
 await playRoom(browser,server,'Kael',info,{decline:true});
});

phaseTest('LT147 authenticated Riposte keeps the empty deck until the next Hero activation reshuffles it',async({browser,server},info)=>{
 test.setTimeout(100000);
 await playRoom(browser,server,'Lucien',info,{emptyDeck:true});
});


for(const [hero,etched,maul] of [['Kael',false,null],['Lucien',false,null],['Kael',true,null],['Kael',false,'push']])phaseTest(
 `${maul?'EQ023':etched?'CR183 and LT147':'LT147'} ${reactions[hero].name} settles during the Goblin King’s immediate Last Stand`,async({browser,server},info)=>{
  const code=`EMBERIMMEDIATE${hero}${Date.now()}`.toUpperCase(),file=path.join(server.dir,code+'.json');
  const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
  const [worker,owner]=await Promise.all(contexts.map(context=>context.newPage())),wire=[];
  try{
   for(const [page,role] of [[worker,'Aldric'],[owner,hero]]){
    page.on('dialog',dialog=>dialog.type()==='prompt'?dialog.accept('1'):dialog.dismiss());
    page.on('websocket',socket=>{
     for(const direction of ['framesent','framereceived'])socket.on(direction,({payload})=>{
      const message=JSON.parse(String(payload));
      if(!/^(?:ENEMY_CHOICE|ENEMY_ACTIVATION|COMBAT_COMMAND)/.test(message.type))return;
      wire.push({role,direction,message});
     });
    });
   }
   await Promise.all([open(worker,server.url),open(owner,server.url)]);
   const {state,cardUid}=await worker.evaluate(seed,{hero,online:true,immediate:true,etched,commonWeapon:etched,maul});
   fs.writeFileSync(file,JSON.stringify({room:code,state}));
   await join(worker,code,'Aldric');
   await join(owner,code,hero);
   const initial=await canonical(worker),before=view(initial,hero,cardUid);
   expect(before).toMatchObject({round:1,enemyHp:15,held:true,discard:0,receipt:null,ember:maul?0:1});
   if(maul){
    expect(initial.equipped.Kael.Weapon).toBe('EQ023');
    expect(initial.roomAuthority3300.actions.Kael).toBe(0);
   }
   await expect(worker.locator('#attack')).toBeEnabled();
   await worker.locator('#attack').click();
   const reaction=reactions[hero],choice=await offer(owner,reaction.id+'.Counter');
   expect(choice).toMatchObject({hero,responderRole:hero,resolverRole:'Aldric',postDamageCounter1061:true,prompt:expect.stringContaining('dealt 0 damage')});
   await expect(worker.locator('#reactionOverlay')).toBeHidden();
   await owner.locator('#reactionOverlay').getByRole('button',{name:`Use ${reaction.name} (${reaction.cost} Action${reaction.cost===1?'':'s'})`,exact:true}).click();
   if(maul){
    const push=await offer(owner,'EQ023.Earthbreaker');
    expect(push).toMatchObject({hero:'Kael',responderRole:'Kael',resolverRole:'Aldric',phaseMaulCounter1061:true});
    expect(push.options.map(option=>option.id)).toEqual(['decline','1,0']);
    await owner.locator('#reactionOverlay').getByRole('button',{name:'Push to Revealed Archer’s approach',exact:true}).click();
   }
   await expect.poll(()=>wire.some(({role,message})=>role==='Aldric'&&message.type==='ENEMY_ACTIVATION_ACK1074'&&!message.data.duplicate)).toBe(true);
   const requests=wire.filter(({role,direction,message})=>role==='Aldric'&&direction==='framesent'&&message.data?.postDamageCounter1061?.stage==='settle');
   expect(requests).toHaveLength(1);
   const strike=requests[0].message.data.postDamageCounter1061.strike;
   const committed=await canonical(worker),after=view(committed,hero,cardUid);
   expect(strike.afterDamage).toBeGreaterThan(0);
   expect(after).toMatchObject({round:1,heroHp:before.heroHp,enemyHp:strike.enemyHpAfter-Number(!maul),held:false,discard:1,
    ember:maul?0:1,spends:1,receipt:maul?null:{round:1,eventId:strike.attack.eventId}});
   if(maul){
    expect(strike).toMatchObject({maulWeapon1061:'EQ023',attack:{weaponAttack:true}});
    expect(committed.tiles['0,0'].enemies.map(enemy=>enemy.enemyUid1074)).not.toContain('native-counter-attacker');
    expect(committed.tiles['0,0'].enemies).toContainEqual(expect.objectContaining({enemyId:'E002',variant1074:'Elite'}));
    expect(committed.tiles['1,0'].enemies).toContainEqual(expect.objectContaining({enemyUid1074:'native-counter-attacker'}));
   }
   expect(committed.roomAuthority3300.actions[hero]).toBe(initial.roomAuthority3300.actions[hero]-reaction.cost);
   if(etched){
    expect(initial.roomAuthority3300.actions.Kael).toBe(0);
    expect(strike.attack.etchedWeapon1061).toMatchObject({weaponId:'EQ004',instanceId:expect.any(String)});
   }
   expect(view(await canonical(owner),hero,cardUid)).toEqual(after);
   const prePhase=wire.find(({role,message})=>role==='Aldric'&&message.type==='ENEMY_ACTIVATION_RESOLVE1074')?.message;
   expect(prePhase.data.state.game.tiles['0,0'].enemies[0].hp).toBe(strike.enemyHpBefore);
   const ordinary=wire.filter(({direction,message})=>direction==='framesent'&&message.type==='COMBAT_COMMAND').flatMap(({message})=>message.data.enemyEvents1074||[]);
   expect(ordinary.filter(event=>event.attack?.attackerId===hero)).toEqual([]);
   await open(owner,server.url);
   await join(owner,code,hero);
   expect(view(await canonical(owner),hero,cardUid)).toEqual(after);
   await info.attach('immediate-counter',{contentType:'application/json',body:JSON.stringify({hero,strike,after})});
  }catch(error){
   const summary=wire.map(({role,direction,message})=>({role,direction,type:message.type,
    ability:message.data?.ability,stage:message.data?.postDamageCounter1061?.stage,reason:message.data?.reason}));
   await info.attach('immediate-wire',{contentType:'application/json',body:JSON.stringify(summary)});
   throw error;
  }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
 });

function vampiricCounterState(game,hero,cardUid){
 const {heroHp,enemyHp,held,discard,spends,round}=view(game,hero,cardUid);
 return {heroHp,enemyHp,held,discard,spends,round,phase:game.phase,kills:game.heroKills3259?.[hero]||0,
  actions:game.roomAuthority3300.actions[hero],weapon:game.equippedInstances1061[hero].Weapon.instanceId,
  drain:game.enemyRules1074?.receipts?.lifeDrain1061?.[hero]??null,
  blood:(game.enemyRules1074?.effects||[]).filter(effect=>effect.sourceId==='EQ007'&&effect.targetId===hero)};
}

for(const [hero,immediate] of [['Lucien',false],['Lucien',true],['Garruk',false],['Kael',true]])phaseTest(
 `EQ007 authentic ${hero} ${reactions[hero].name} ${immediate?'drains once in the Goblin King’s immediate Enemy activation':'drains and grants Blood Hunger after lethal Enemy-phase damage'}`,async({browser,server},info)=>{
 test.setTimeout(90000);
 const {id,name,cost}=reactions[hero],ally=immediate?'Aldric':'Lyra';
 const code=`VAMP${hero.toUpperCase()}${immediate?'K':'R'}${Date.now()}`;
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage())),wire=[];
 try{
  for(const [page,role] of [[owner,hero],[peer,ally]]){
   page.on('dialog',dialog=>dialog.type()==='prompt'?dialog.accept('1'):dialog.dismiss());
   page.on('websocket',socket=>{
    for(const direction of ['framesent','framereceived'])socket.on(direction,({payload})=>{
     let message;try{message=JSON.parse(String(payload))}catch(_){return;}
     if(/^(?:ENEMY_CHOICE|ENEMY_ACTIVATION|ROUND_RESOLVE)/.test(message.type))wire.push({role,direction,message});
    });
   });
  }
  await Promise.all([open(owner,server.url),open(peer,server.url)]);
  const {state,cardUid}=await owner.evaluate(seed,{hero,online:true,immediate,vampiric:true,etched:true});
  const file=path.join(server.dir,code+'.json');
  fs.writeFileSync(file,JSON.stringify({room:code,state}));
  if(immediate){await join(peer,code,ally);await join(owner,code,hero);}
  else{await join(owner,code,hero);await join(peer,code,ally);}
  const initial=await canonical(owner),before=vampiricCounterState(initial,hero,cardUid);
  expect(initial.equipped[hero].Weapon).toBe('EQ007');
  expect(initial.equippedInstances1061[hero].Weapon).toMatchObject({id:'EQ007',attachment:{id:'CR183'}});
  expect(initial.equipmentDecks.Epic).not.toContain('EQ007');
  expect(before).toMatchObject({round:1,enemyHp:immediate?15:2,held:true,discard:0,spends:0,drain:null,blood:[]});
  if(hero==='Kael')expect(before.actions).toBe(0);
  if(immediate){
   await expect(peer.locator('#attack')).toBeEnabled();
   await peer.locator('#attack').click();
  }else{
   await pass(owner);
   await peer.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero===null);
   await peer.evaluate(()=>ascRoomTurn33618.claim());
   await peer.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Lyra');
   await pass(peer);
  }
  const choice=await offer(owner,id+'.Counter');
  expect(choice).toMatchObject({hero,responderRole:hero,postDamageCounter1061:true});
  const damageTaken=Number(choice.prompt.match(/dealt (\d+) damage/)?.[1]);
  if(hero==='Garruk')expect(damageTaken).toBeGreaterThan(0);
  else expect(damageTaken).toBe(0);
  const sentOffer=wire.find(({message})=>message.data?.postDamageCounter1061?.stage==='offer')?.message.data;
  expect(sentOffer.postDamageCounter1061).toMatchObject({cardUid,hit:{
   heroHpBefore:before.heroHp,heroHpAfter:before.heroHp-damageTaken,attackResolved:true,heroKey:'0,0',enemyKey:'0,0',
  }});
  if(immediate){
   expect(choice.resolverRole).toBe(ally);
   await expect(peer.locator('#reactionOverlay')).toBeHidden();
  }
  expect(wire.some(({role,message})=>role===ally&&message.type==='ENEMY_CHOICE_OFFER1074'&&message.data.id===choice.id)).toBe(false);
  await owner.locator('#reactionOverlay').getByRole('button',{name:`Use ${name} (${cost} Action${cost===1?'':'s'})`,exact:true}).click({timeout:10000});
  const ackType=immediate?'ENEMY_ACTIVATION_ACK1074':'ROUND_RESOLVE_ACK';
  await expect.poll(()=>wire.some(({message})=>message.type===ackType),{timeout:20000}).toBe(true);
  const incoming=wire.filter(({direction,message})=>direction==='framesent'&&message.data?.postDamageCounter1061?.stage==='settle');
  expect(incoming).toHaveLength(1);
  const {strike,hitId}=incoming[0].message.data.postDamageCounter1061;
  const turn=hitId.slice(0,hitId.lastIndexOf('/'));
  expect(turn).toContain(':round:1:Enemy:native-counter-attacker:');
  expect(strike).toMatchObject({enemyId:sentOffer.sourceUid,vampiricWeapon1061:before.weapon,beforeState:{activationToken:turn},attack:{weaponAttack:true,
   etchedWeapon1061:{weaponId:'EQ007',instanceId:before.weapon}}});
  expect(strike.afterDamage).toBeGreaterThan(0);
  const counters=wire.filter(({message})=>message.type==='ENEMY_CHOICE_RESULT1074'&&message.data?.vampiricCounter);
  expect(counters).toHaveLength(1);
  const proof=counters[0].message.data.vampiricCounter;
  expect(proof).toMatchObject({hero,weapon:before.weapon,turn,enemyId:strike.enemyId,eventId:strike.attack.eventId,
   heroHpBefore:before.heroHp-damageTaken,heroHpAfter:before.heroHp-damageTaken+1,enemyHpBefore:strike.enemyHpBefore,enemyHpAfter:strike.enemyHpAfter,
   effects:{lifeDrain:{turn,healed:1},blood:immediate?null:expect.objectContaining({sourceId:'EQ007',targetId:hero,amount:1,duration:'endNextHeroActivation'})}});
  if(immediate)expect(proof.enemyHpAfter).toBeGreaterThan(0);
  else expect(proof.enemyHpAfter).toBe(0);
  const resultType=immediate?'ENEMY_ACTIVATION_RESULT1074':'ROUND_RESOLVE_RESULT';
  const submitted=wire.find(({direction,message})=>direction==='framesent'&&message.type===resultType);
  expect(submitted.message.data.state.game.vampiricBraceReceipts1061).toEqual({[proof.eventId]:proof});
  const committed=await canonical(peer),after=vampiricCounterState(committed,hero,cardUid);
  expect(after).toMatchObject({round:immediate?1:2,phase:'Hero Phase',heroHp:before.heroHp-damageTaken+1,enemyHp:proof.enemyHpAfter,
   held:false,discard:1,spends:1,weapon:before.weapon,drain:turn,blood:immediate?[]:[proof.effects.blood],kills:before.kills+Number(!immediate)});
  if(immediate)expect(after.actions).toBe(before.actions-cost);
  if(hero==='Kael'){
   expect(committed.roomAuthority3300).toMatchObject({turnHero:'Aldric',actions:{Aldric:2,Kael:0}});
   expect(view(committed,hero,cardUid).nativeAttack).toBe(true);
  }
  const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  expect(saved.vampiricBraceReceipts1061).toBeUndefined();
  expect(vampiricCounterState(saved,hero,cardUid)).toEqual(after);
  await open(owner,server.url);await join(owner,code,hero);
  expect(vampiricCounterState(await canonical(owner),hero,cardUid)).toEqual(after);
  const worker=submitted.role===hero?owner:peer,past=wire.length;
  await worker.evaluate(({type,data})=>mpSend(type,data),submitted.message);
  await expect.poll(()=>wire.slice(past).some(({message})=>immediate?
   message.type===ackType&&message.data.duplicate:message.type==='ROUND_RESOLVE_REJECTED'&&/token is no longer valid/.test(message.data.reason))).toBe(true);
  expect(vampiricCounterState(await canonical(peer),hero,cardUid)).toEqual(after);
 }catch(error){
  const summary=wire.map(({role,direction,message})=>({role,direction,type:message.type,
   stage:message.data?.postDamageCounter1061?.stage,reason:message.data?.reason,proof:message.data?.vampiricCounter}));
  await info.attach('vampiric-riposte-wire',{contentType:'application/json',body:JSON.stringify(summary)});
  await info.attach('vampiric-riposte-server',{contentType:'text/plain',body:server.log()});
  throw error;
 }finally{await Promise.allSettled(contexts.map(context=>context.close()));}
});

phaseTest('EQ007 Garruk’s Blood for Blood remains unspent after a real Enemy Attack is fully prevented',async({browser,server},info)=>{
 test.setTimeout(75000);
 const hero='Garruk',room=`VAMPIREPREVENT${Date.now()}`,file=path.join(server.dir,room+'.json');
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 try{
  for(const page of [owner,peer])page.on('dialog',dialog=>dialog.dismiss());
  await Promise.all([open(owner,server.url),open(peer,server.url)]);
  const {state,cardUid}=await owner.evaluate(seed,{hero,online:true,vampiric:true,etched:true,preventEnemyHit:true});
  fs.writeFileSync(file,JSON.stringify({room,state}));
  await join(owner,room,hero);
  await join(peer,room,'Lyra');
  const initial=await canonical(owner),before=vampiricCounterState(initial,hero,cardUid);
  expect(initial.equipped[hero].Weapon).toBe('EQ007');
  await pass(owner);
  await peer.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero===null);
  await peer.evaluate(()=>ascRoomTurn33618.claim());
  await peer.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Lyra');
  await pass(peer);
  await expect.poll(async()=>(await canonical(peer)).round,{timeout:20000}).toBe(2);
  const committed=await canonical(peer),after=vampiricCounterState(committed,hero,cardUid);
  expect(view(committed,hero,cardUid).nativeAttack).toBe(true);
  expect(after).toMatchObject({heroHp:before.heroHp,enemyHp:before.enemyHp,held:true,discard:0,spends:0,drain:null,blood:[],kills:before.kills});
  expect(await owner.evaluate(()=>nativeEmberMessages.some(message=>message.type==='ENEMY_CHOICE_OFFER1074'&&
   message.data.ability==='H012-018.Counter'))).toBe(false);
  expect(vampiricCounterState(JSON.parse(fs.readFileSync(file,'utf8')).state.game,hero,cardUid)).toEqual(after);
 }catch(error){
  await info.attach('vampiric-blood-for-blood-server',{contentType:'text/plain',body:server.log()});
  throw error;
 }finally{await Promise.allSettled(contexts.map(context=>context.close()));}
});

for(const hero of Object.keys(reactions)){
 phaseTest(`CR183 and LT147 both resolve on the exact ${reactions[hero].name} Basic Attack in the room`,async({browser,server},info)=>{
  test.setTimeout(105000);
  const ordinary=await playSolo(browser,server,hero,{commonWeapon:true});
  const etched=await playRoom(browser,server,hero,info,{commonWeapon:true,etched:true});
  expect(etched.enemyHp).toBe(ordinary.enemyHp-1);
 });
}

const expectedMaulChoices={push:'an owner-only Earthbreaker push',decline:'an optional Push decline without bonus damage',blocked:'automatic Heavy Impact'};
for(const hero of ['Garruk','Lucien'])phaseTest(`EQ023 ${hero}’s native ${reactions[hero].name} Pushes the original attacker in solo`,async({browser,server})=>{
 test.setTimeout(45000);
 await playSolo(browser,server,hero,{maul:true});
});
for(const [hero,maul] of [['Kael','push'],['Kael','decline'],['Kael','blocked'],['Garruk','push'],['Garruk','blocked'],['Lucien','push'],['Lucien','decline']]){
 const reaction=reactions[hero],etched=hero!=='Kael',emberWithMaul=etched;
 phaseTest(`EQ023 ${hero}’s authentic ${hero==='Kael'?'zero-cost ':''}${reaction.name} resolves ${expectedMaulChoices[maul]}`,async({browser,server},info)=>{
 test.setTimeout(120000);
 const [owner,peer]=await Promise.all([browser.newPage(),browser.newPage()]);
 const code=`MAULCOUNTER${Date.now()}`,file=path.join(server.dir,code+'.json'),wire=[];
 try{
  for(const [page,role] of [[owner,hero],[peer,'Lyra']]){
   page.on('dialog',dialog=>dialog.dismiss());
   page.on('websocket',socket=>{
    for(const direction of ['framesent','framereceived'])socket.on(direction,({payload})=>{
     let msg;try{msg=JSON.parse(String(payload))}catch(_){return}
     if(/^(ENEMY_CHOICE|ROUND_RESOLVE)/.test(msg.type))wire.push({role,direction,type:msg.type,data:msg.data});
    });
   });
  }
  await Promise.all([open(owner,server.url),open(peer,server.url)]);
  const {state,cardUid}=await owner.evaluate(seed,{hero,online:true,wrong:false,maul,etched,emberWithMaul});
  fs.writeFileSync(file,JSON.stringify({room:code,state}));
  await join(peer,code,'Lyra');await join(owner,code,hero);
  const initial=await canonical(owner);
  expect(initial.equipped[hero].Weapon).toBe('EQ023');
  const copy=initial.equippedInstances1061?.[hero]?.Weapon?.instanceId||'EQ023';
  expect(initial.equipmentDecks.Rare).not.toContain('EQ023');
  const baseHealth=initial.tiles['0,0'].enemies[0].hp;
  await owner.waitForFunction(hero=>ascRoomTurn33618.state()?.turnHero===hero,hero);
  await pass(owner);
  await peer.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero===null);
  await peer.evaluate(()=>ascRoomTurn33618.claim());
  await peer.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Lyra');
  await pass(peer);
  const counter=await offer(owner,reaction.id+'.Counter');
  expect(counter).toMatchObject({hero,responderRole:hero,resolverRole:'Lyra'});
  const incoming=Number(counter.prompt.match(/dealt (\d+) damage/)?.[1]);
  if(hero==='Garruk')expect(incoming).toBeGreaterThan(0);else expect(incoming).toBe(0);
  await owner.locator('#reactionOverlay').getByRole('button',{name:`Use ${reaction.name} (${reaction.cost} Action${reaction.cost===1?'':'s'})`,exact:true}).click();
  if(maul!=='blocked'){
   const push=await offer(owner,'EQ023.Earthbreaker');
   expect(push).toMatchObject({hero,responderRole:hero,resolverRole:'Lyra',phaseMaulCounter1061:true});
   expect(push.options.map(option=>option.id)).toEqual(['decline','1,0']);
   expect(wire.some(msg=>msg.role==='Lyra'&&msg.type==='ENEMY_CHOICE_OFFER1074'&&msg.data.ability==='EQ023.Earthbreaker')).toBe(false);
   if(maul==='push'){
    await peer.evaluate(id=>mpSend('ENEMY_CHOICE_RESPONSE1074',{id,optionId:'1,0'}),push.id);
    await peer.waitForFunction(id=>nativeEmberMessages.some(msg=>msg.type==='ENEMY_CHOICE_REJECTED1074'&&msg.data.id===id),push.id);
    if(etched){
     const saved=await peer.evaluate(hero=>ascStatusRules33627.body(g,hero).actions,hero);
     expect(saved).toBe(initial.roomAuthority3300.actions[hero]-reaction.cost);
     await open(owner,server.url);await join(owner,code,hero);
     expect(await offer(owner,'EQ023.Earthbreaker')).toMatchObject({id:push.id,hero,responderRole:hero});
    }
   }
   const button=maul==='push'?'Push to Counter Strike Push destination':'Decline';
   await owner.locator('#reactionOverlay').getByRole('button',{name:button,exact:true}).click();
  }
  await expect.poll(async()=>(await canonical(peer)).round,{timeout:20000}).toBe(2);
  const updated=await canonical(peer),unit=updated.heroRuntimeStates[hero];
  const expectedTile=maul==='push'?'1,0':'0,0',enemy=updated.tiles[expectedTile].enemies.find(row=>row.enemyUid1074==='native-counter-attacker');
  const settlement=wire.find(msg=>msg.data?.postDamageCounter1061?.stage==='settle')?.data.postDamageCounter1061.strike;
  expect(settlement).toMatchObject({maulWeapon1061:copy,attack:{attackerId:hero,weaponAttack:true,isAttack:true}});
  if(etched)expect(settlement.attack.etchedWeapon1061).toMatchObject({weaponId:'EQ023',instanceId:copy,slot:'Weapon'});
  expect(settlement.afterDamage).toBe(settlement.incoming+Number(etched)+Number(maul==='blocked'));
  const targetHp=baseHealth-settlement.afterDamage-Number(emberWithMaul);
  if(targetHp>0)expect(enemy?.hp).toBe(targetHp);
  else expect(Object.values(updated.tiles).flatMap(tile=>tile.enemies).some(row=>row.roomEnemyId3301===settlement.enemyId)).toBe(false);
  expect(unit.hp).toBe(initial.heroRuntimeStates[hero].hp-incoming);
  expect(view(updated,hero,cardUid)).toMatchObject({discard:1,held:false,spends:1,ember:Number(emberWithMaul),
   receipt:emberWithMaul?{round:1,eventId:settlement.attack.eventId}:null});
  expect(updated.maulCounterReceipts1061).toBeUndefined();
  const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  const savedTarget=Object.entries(saved.tiles).find(([,tile])=>tile.enemies.some(row=>row.roomEnemyId3301===settlement.enemyId));
  expect(savedTarget?.[0]).toBe(targetHp>0?expectedTile:undefined);
  if(maul==='blocked')expect(wire.some(msg=>msg.type==='ENEMY_CHOICE_OFFER1074'&&msg.data.ability==='EQ023.Earthbreaker')).toBe(false);
  if(etched&&maul==='push'){
   await open(owner,server.url);await join(owner,code,hero);
   await expect.poll(()=>localView(owner,hero,cardUid)).toEqual(view(updated,hero,cardUid));
  }
 }catch(error){
  const wirePath=info.outputPath('maul-counter-wire.json');fs.writeFileSync(wirePath,JSON.stringify(wire));
  await info.attach('maul-counter-wire',{contentType:'application/json',path:wirePath});
  await info.attach('maul-counter-server',{contentType:'text/plain',body:server.log()});
  throw error;
 }finally{await Promise.allSettled([owner.close(),peer.close()]);}
});
}
