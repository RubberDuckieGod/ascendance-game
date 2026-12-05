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
 const child=spawn(process.execPath,['server.js'],{cwd:path.join(__dirname,'../..'),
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
 Garruk:{id:'H012-018',name:'Blood for Blood'},
 Lucien:{id:'H015-005',name:'Riposte'},
};

function seed({hero,online,wrong,emptyDeck=false}){
 const garruk=hero==='Garruk',cardId=garruk?'H012-018':'H015-005';
 init('Q003',online?[hero,'Lyra']:[hero]);
 lobbyClose();
 g.campaign.instanceId32537='native-ember-counter-'+hero;
 g.activeHero=g.turnHero=hero;
 g.round=1;
 g.phase='Hero Phase';
 const road=g.pool.find(tile=>tile.id==='L001');
 if(!road)throw Error('Missing the printed counterattack Location.');
 const attackerId='E006';
 const enemy={...encounterEnemy320(attackerId),enemyUid1074:'native-counter-attacker'};
 const tile={...road,revealed:true,visited:true,revealResolved:true,enc:false,edges:{},enemies:[enemy]};
 g.tiles={'0,0':tile};
 const unit=ascStatusRules33627.body(g,hero);
 Object.assign(unit,{x:0,y:0,actions:3,conditions:garruk||wrong?[]:['Protected',{name:'Barrier',remaining:2}]});
 const cards=[...unit.hand,...unit.deck,...unit.discard],card=cards.find(row=>row.id===cardId);
 if(!card?.uid)throw Error('Missing the actual authored Reaction card.');
 const others=cards.filter(row=>row.uid!==card.uid);
 Object.assign(unit,{hand:[card],deck:emptyDeck?[]:others,discard:emptyDeck?others:[]});
 const armorStock=g.equipmentDecks.Epic,armorIndex=armorStock.indexOf('EQ093');
 const emberIndex=g.lootDeck.indexOf('LT147');
 if(armorIndex<0||emberIndex<0)throw Error('Missing the physical plate or Dragonfire Ember.');
 armorStock.splice(armorIndex,1);
 g.lootDeck.splice(emberIndex,1);
 if(g.equipped[hero].Armor)addInventoryItem(hero,g.equipped[hero].Armor,'equipment',1);
 g.equipped[hero].Armor='EQ093';
 addInventoryItem(hero,'LT147','loot',1);
 if(!online){
  lobbySetMultiplayerControls('local','LOCAL-EMBER-COUNTER',hero);
  render();
  return {cardUid:card.uid,attackerId};
 }
 g.tiles['2,0']={...tile,id:'L003',name:'Isolated ally approach',enemies:[]};
 Object.assign(g.lyra,{x:2,y:0,actions:0});
 g.lyraHand=[];
 g.adventureStarted32723=true;
 g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:hero,started:{[hero]:true,Lyra:false},
  actions:{[hero]:3,Lyra:0},startSeqByHero:{[hero]:1,Lyra:0},passed:{[hero]:false,Lyra:false},activationSeq:1,seq:4};
 const state=serializableGameState();
 state.adventureStarted32723=true;
 return {state,cardUid:card.uid,attackerId,uids:cards.map(row=>row.uid).sort()};
}

function view(game,hero,cardUid){
 const unit=game.heroRuntimeStates[hero];
 const enemy=game.tiles['0,0'].enemies.find(row=>row.enemyUid1074==='native-counter-attacker');
 return {
  round:game.round,heroHp:unit.hp,enemyHp:enemy?.hp??0,
  receipt:game.dragonfireEmber1061?.[hero]||null,
  held:unit.hand.some(card=>card.uid===cardUid),discard:unit.discard.filter(card=>card.uid===cardUid).length,
  ember:game.inventory[hero].find(row=>row.id==='LT147')?.qty||0,
  spends:game.adventureLog.filter(line=>String(line).includes(hero+' spends 1 Action to React.')).length,
  nativeAttack:game.adventureLog.some(line=>String(line).includes('ENEMY ATTACK')),
 };
}
const localView=(page,hero,cardUid)=>page.evaluate(({fn,hero,cardUid})=>(0,eval)('('+fn+')')(g,hero,cardUid),
 {fn:view.toString(),hero,cardUid});

async function playSolo(browser,server,hero,{wrong=false}={}){
 const context=await browser.newContext();
 try{
  const page=await context.newPage(),reaction=reactions[hero],prompts=[];
  page.on('dialog',dialog=>{
   if(dialog.type()==='confirm'&&dialog.message().includes('Play '+reaction.name+' for 1 Action?')){
    prompts.push(dialog.message());return dialog.accept();
   }
   return dialog.dismiss();
  });
  await open(page,server.url);
  const {cardUid}=await page.evaluate(seed,{hero,online:false,wrong});
  const before=await localView(page,hero,cardUid);
  expect(before).toMatchObject({round:1,held:true,discard:0,receipt:null,ember:1,spends:0});
  await pass(page);
  await expect.poll(()=>localView(page,hero,cardUid),{timeout:20000}).toMatchObject({round:2});
  const after=await localView(page,hero,cardUid);
  expect(after.nativeAttack).toBe(true);
  if(wrong){
   expect(prompts).toHaveLength(0);
   expect(after.heroHp).toBeLessThan(before.heroHp);
   expect(after).toMatchObject({enemyHp:before.enemyHp,held:true,discard:0,receipt:null,ember:1,spends:0});
  }else{
   expect(prompts).toHaveLength(1);
   expect(after).toMatchObject({held:false,discard:1,receipt:{round:1,eventId:expect.any(String)},ember:1,spends:1});
   if(hero==='Lucien'){expect(after.heroHp).toBe(before.heroHp);expect(prompts[0]).toContain('dealt 0 damage')}
   else expect(after.heroHp).toBeLessThan(before.heroHp);
   expect(after.enemyHp).toBeGreaterThan(0);
   expect(after.enemyHp).toBeLessThan(before.enemyHp);
  }
  return after;
 }finally{await context.close()}
}

async function playRoom(browser,server,hero,info,{decline=false,emptyDeck=false}={}){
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
  const {state,cardUid,uids}=await owner.evaluate(seed,{hero,online:true,wrong:false,emptyDeck});
  fs.writeFileSync(file,JSON.stringify({room:code,state}));
  await join(owner,code,hero);await join(peer,code,'Lyra');
  await owner.waitForFunction(who=>ascRoomTurn33618.state()?.turnHero===who,hero);
  const before=view(await canonical(owner),hero,cardUid);
  expect(before).toMatchObject({round:1,held:true,discard:0,receipt:null,ember:1,spends:0});
  await pass(owner);
  await peer.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero===null);
  await peer.evaluate(()=>ascRoomTurn33618.claim());
  await peer.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Lyra');
  await pass(peer);
  const reaction=reactions[hero],pending=await offer(owner,reaction.id+'.Counter');
  expect(pending).toMatchObject({hero,responderRole:hero,postDamageCounter1061:true});
  const incoming=Number(pending.prompt.match(/dealt (\d+) damage/)?.[1]);
  if(hero==='Lucien')expect(incoming).toBe(0);
  else expect(incoming).toBeGreaterThan(0);
  await owner.locator('#reactionOverlay').getByRole('button',{name:decline?'Decline':`Use ${reaction.name} (1 Action)`,exact:true})
   .click({timeout:15000});
  await expect.poll(async()=>view(await canonical(peer),hero,cardUid),{timeout:20000}).toMatchObject({round:2});
  const result=view(await canonical(peer),hero,cardUid);
  expect(result).toMatchObject({heroHp:before.heroHp-incoming,held:decline,discard:decline?0:1,ember:1,spends:decline?0:1});
  const hit=wire.find(message=>message.postDamageCounter1061?.stage==='settle')?.postDamageCounter1061;
  if(decline){expect(hit).toBeUndefined();expect(result.receipt).toBeNull();expect(result.enemyHp).toBe(before.enemyHp)}
  else{
   expect(hit?.cardUid).toBe(cardUid);
   expect(hit?.strike?.afterDamage).toBeGreaterThan(0);
   expect(result.enemyHp).toBe(before.enemyHp-hit.strike.afterDamage-1);
   expect(result.receipt).toMatchObject({round:1,eventId:hit.strike.attack.eventId});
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

for(const hero of Object.keys(reactions)){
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

phaseTest('LT147 authenticated Riposte keeps the empty deck until the next Hero activation reshuffles it',async({browser,server},info)=>{
 test.setTimeout(100000);
 await playRoom(browser,server,'Lucien',info,{emptyDeck:true});
});
