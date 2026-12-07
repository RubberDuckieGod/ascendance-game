'use strict';

const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
const net=require('node:net');
const os=require('node:os');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {once}=require('node:events');

async function startServer(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-native-spiked-'));
 const socket=net.createServer().listen(0,'127.0.0.1');
 await once(socket,'listening');
 const port=socket.address().port;
 await new Promise(resolve=>socket.close(resolve));
 const url=`http://127.0.0.1:${port}/`;
 const child=spawn(process.execPath,['server.js'],{cwd:path.join(__dirname,'../..'),env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let log='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',data=>{log=(log+data).slice(-10000)});
 async function close(){
  if(child.exitCode===null&&child.signalCode===null){const ended=once(child,'exit');child.kill('SIGTERM');await ended}
  fs.rmSync(dir,{recursive:true,force:true});
 }
 try{
  await expect.poll(async()=>{if(child.exitCode!==null)throw Error(log);try{return(await fetch(url+'health')).ok}catch{return false}},{timeout:15000}).toBe(true);
  return {url,dir,close};
 }catch(error){await close();throw error}
}

function seedSpikedEncounter(weapon='EQ002',push=false,trophy=false){
 const road=g.pool.find(tile=>tile.id==='L052');
 if(!road)throw Error('Expected the Campaign II fixture Location.');
 const hydra=encounterEnemy320('E030'),soldier=encounterEnemy320('E040');
 Object.assign(hydra,{hp:4,enemyUid1074:'spiked-hydra'});
 Object.assign(soldier,{hp:1,enemyUid1074:'spiked-soldier'});
 g.tiles={'0,0':{...road,revealed:true,visited:true,revealResolved:true,edges:{},enemies:[hydra,soldier]},
  '2,0':{...road,id:'L053',name:'Auditor’s isolated road',revealed:true,visited:true,revealResolved:true,edges:{},enemies:[]}};
 g.hero={x:0,y:0};
 if(g.lyra){g.lyra.x=2;g.lyra.y=0;g.lyraHand=[]}
 g.hp=7;
 g.actions=3;
 g.conditions=['Protected','Barrier'];
 const reactions=['H001-006','H001-010'];
 const noDefenseCard=card=>!reactions.includes(card.id);
 g.heroHand=g.heroHand.filter(noDefenseCard);
 g.heroDeck=g.heroDeck.filter(noDefenseCard);
 g.heroDiscard=g.heroDiscard.filter(noDefenseCard);
 // Even a maximum roll deals one damage before these existing protections.
 g.equipped.Aldric={Weapon:weapon,Armor:'EQ093',Shield:'EQ080',Offhand:null,Accessory:['EQ102']};
 if(weapon==='EQ015'){
  const stock=g.equipmentDecks.Uncommon;
  if(stock.filter(id=>id===weapon).length!==1)throw Error('Expected one stocked Steel Battle Axe.');
  g.equipped.Aldric.Weapon=null;
  stock.splice(stock.indexOf(weapon),1);
  addInventoryItem('Aldric',weapon,'equipment',1);
  const item=g.inventory.Aldric.find(row=>row.id===weapon);
  equipInventoryItem('Aldric',item.key,item.instanceId);
  soldier.encounterToken='spiked-shield-steel-encounter';
 }
 (g.heroKills3259??={}).Aldric=0;
 if(trophy){
  g.equipped.Aldric.Shield=null;
  g.equipped.Aldric.Accessory=[];
  for(const [rarity,id] of [['Rare','EQ080'],['Uncommon','EQ101']]){
   const stock=g.equipmentDecks[rarity];
   if(stock.filter(item=>item===id).length!==1)throw Error('Expected one stocked copy of '+id);
   stock.splice(stock.indexOf(id),1);
   addInventoryItem('Aldric',id,'equipment',1);
   const item=g.inventory.Aldric.find(row=>row.id===id);
   equipInventoryItem('Aldric',item.key,item.instanceId);
  }
  if(g.equipped.Aldric.Shield!=='EQ080'||!ascEnemyWorld1074.goblinFangTalisman(g,'Aldric'))
   throw Error('The Spiked Shield and Goblin Fang Talisman must both be equipped.');
  g.gold=40;
  const raider=encounterEnemy320('E001');
  Object.assign(raider,{hp:1,enemyUid1074:'spiked-goblin-raider'});
  g.tiles['0,0'].enemies=[raider];
 }
 if(push){
  const next=(weapon==='EQ015'?LOCS:g.pool).find(tile=>tile.id==='L053');
  const origin=g.tiles['0,0'];
  origin.edges=weapon==='EQ015'?{E:1}:road.edges;
  origin.enemies=[soldier];soldier.hp=2;
  delete g.tiles['2,0'];
  const route=next&&(weapon==='EQ015'?{x:1,y:0,edges:{W:1}}:legal(next,{x:0,y:0})[0]);
  if(!route)throw Error('Expected a reciprocal route next to the prepared Shield Bash attacker.');
  g.tiles[`${route.x},${route.y}`]={...next,edges:route.edges,revealed:true,visited:true,revealResolved:true,enemies:[]};
  if(g.lyra)g.tiles['2,0']={...road,id:'AUDIT-SAFE',name:'Auditor’s isolated road',revealed:true,visited:true,revealResolved:true,edges:{},enemies:[]};
 }
}

async function open(page,url,onDialog=dialog=>dialog.dismiss()){
 page.on('dialog',onDialog);
 await page.goto(url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascPhaseSync33625?.ready()&&window.ascEnemyRuntime1074?.ready()&&window.ascStatus33627?.ready());
 await page.evaluate(()=>{
  window.shieldPackets=[];
  const handle=mpHandleMessage;
  mpHandleMessage=function(message){shieldPackets.push(message);return handle.apply(this,arguments)};
 });
}

async function connect(page,code,hero){
 await page.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpConnect()},{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpSocket?.readyState===WebSocket.OPEN);
}

async function canonical(page){
 const at=await page.evaluate(()=>{const at=shieldPackets.length;mpSend('REQUEST_STATE',{});return at});
 await page.waitForFunction(at=>shieldPackets.slice(at).some(message=>message.type==='ROOM_STATE'),at);
 return page.evaluate(at=>shieldPackets.slice(at).find(message=>message.type==='ROOM_STATE').data.game,at);
}

async function hold(page,hero){
 await page.evaluate(()=>ascRoomTurn33618.claim());
 await page.waitForFunction(hero=>ascRoomTurn33618.state()?.turnHero===hero,hero);
 await page.evaluate(()=>ascRoomTurn33618.end());
}

async function shieldArmor(page){
 return page.evaluate(()=>{
  const equipment=g.equipped.Aldric,shield=equipment.Shield;
  const equipped=equipmentArmor('Aldric');
  equipment.Shield=null;
  try{return {shield,armor:equipped-equipmentArmor('Aldric')}}finally{equipment.Shield=shield}
 });
}

async function startRoom(browser,server,{weapon,push=false,trophy=false,onDialog}={}){
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [wearer,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 const code='SPIKESH'+Date.now();
 const close=()=>Promise.allSettled(contexts.map(context=>context.close()));
 try{
  await Promise.all([open(wearer,server.url,onDialog),open(peer,server.url)]);
  await wearer.evaluate(({seed,weapon,push,trophy})=>{
   window.shieldFixtureInit=init;
   init=function(){
    const originalRandom=Math.random;
    let out;
    // Leave the deck in order during Q013's starter grant so it cannot deal the shield first.
    if(trophy||weapon==='EQ015')Math.random=()=>0.999999;
    try{out=shieldFixtureInit.apply(this,arguments)}
    finally{Math.random=originalRandom}
    (0,eval)('('+seed+')')(weapon,push,trophy);
    return out;
   };
   init('Q013',['Aldric']);mpFreshNewGame32529=true;
  },{seed:seedSpikedEncounter.toString(),weapon,push,trophy});
  await connect(wearer,code,'Aldric');await connect(peer,code,'Lyra');
  for(const page of [wearer,peer])await page.evaluate(()=>mpSend('LOBBY_READY',{ready:true}));
  await expect.poll(()=>wearer.evaluate(()=>ascendancePartyLobby32759().players.filter(player=>player.ready).length)).toBe(2);
  await wearer.evaluate(()=>partyStart32716());
  for(const page of [wearer,peer])await page.waitForFunction(()=>document.body.dataset.ascAdventureActive==='1'&&ascRoomTurn33618.state()?.phase==='Hero Phase');
  await wearer.evaluate(()=>{init=shieldFixtureInit;delete window.shieldFixtureInit});
  return {wearer,peer,code,close};
 }catch(error){await close();throw error}
}

function snapshot(game){
 const hydra=Object.values(game.tiles).flatMap(tile=>tile.enemies||[]).find(enemy=>enemy.enemyUid1074==='spiked-hydra');
 const soldier=Object.values(game.tiles).flatMap(tile=>tile.enemies||[]).find(enemy=>enemy.enemyUid1074==='spiked-soldier');
 return {hp:game.hp,round:game.round,kills:game.heroKills3259.Aldric,hydra:hydra?.hp??0,soldier:soldier?.hp??0,
  conditions:game.conditions,
  retaliations:game.adventureLog.filter(line=>/Spiked Shield.*Shield Bash: .* deals .* Physical Damage/i.test(line)),
  divineResolve:game.divineResolve1061??[]};
}

async function declineDefenses(page,count=3){
 const reaction=page.locator('#reactionOverlay');
 const decline=reaction.locator('#declineReaction');
 const attackers=[];
 for(let attack=0;attack<count;attack++){
  await expect(decline).toBeVisible({timeout:12000});
  const prompt=await reaction.locator('#reactionText').innerText();
  attackers.push(prompt.match(/^(.+?) is attacking Aldric/)?.[1]);
  await decline.click();
 }
 return attackers;
}

const expected={hp:7,round:2,kills:1,hydra:6,soldier:0,conditions:[]};
const expectedAttackers=['Forest Hydra','Forest Hydra','Gravebound Soldier'];

test('Solo Spiked Shield retaliates once during a Hydra’s two-hit turn and again on the next Enemy turn',async({page},info)=>{
 test.setTimeout(60000);
 const server=await startServer();
 try{
  await open(page,server.url);
  await page.evaluate(seed=>{
   init('Q013',['Aldric']);(0,eval)('('+seed+')')();
   lobbySetMultiplayerControls('local','SOLO-SPIKED','Aldric');lobbyClose();render();
  },seedSpikedEncounter.toString());
  expect(await shieldArmor(page)).toEqual({shield:'EQ080',armor:2});
  await page.locator('#pass32521').click();
  const attackers=await declineDefenses(page);
  expect(attackers.sort()).toEqual(expectedAttackers);
  await page.waitForFunction(()=>g.round===2&&g.phase==='Hero Phase');
  const state=await page.evaluate(()=>serializableGameState().game);
  const result=snapshot(state);
  expect(result).toMatchObject({...expected,divineResolve:[]});
  expect(result.retaliations).toHaveLength(2);
  await info.attach('spiked-shield-solo',{contentType:'application/json',body:JSON.stringify({...result,attackers})});
 }finally{await server.close()}
});

test('Two-client Spiked Shield commits the same per-Enemy-turn retaliations and lethal Hero credit',async({browser},info)=>{
 test.setTimeout(75000);
 const server=await startServer();
 let room;
 try{
  room=await startRoom(browser,server,{weapon:'EQ024'});
  const {wearer,peer,code}=room;
  const initial=await canonical(wearer);
  expect(initial.equipped.Aldric).toMatchObject({Shield:'EQ080',Weapon:'EQ024'});
  expect(await shieldArmor(wearer)).toEqual({shield:'EQ080',armor:2});
  expect(snapshot(initial)).toMatchObject({hp:7,round:1,kills:0,hydra:4,soldier:1,conditions:['Protected','Barrier']});
  await hold(wearer,'Aldric');await hold(peer,'Lyra');
  const attackers=await declineDefenses(wearer);
  expect(attackers.sort()).toEqual(expectedAttackers);
  await wearer.waitForFunction(()=>shieldPackets.some(message=>message.type==='ROUND_RESOLVE_ACK'));
  const result=snapshot(await canonical(peer));
  const saved=snapshot(JSON.parse(fs.readFileSync(path.join(server.dir,code+'.json'),'utf8')).state.game);
  for(const state of [result,saved]){
   expect(state).toMatchObject({...expected,hp:9});
   expect(state.retaliations).toHaveLength(2);
   expect(state.divineResolve).toHaveLength(1);
  }
  await info.attach('spiked-shield-room',{contentType:'application/json',body:JSON.stringify({...result,attackers})});
 }finally{await room?.close();await server.close()}
});

test('Approved Spiked Shield Bash pays Trophy Hunter after the actual room Goblin defeat',async({browser},info)=>{
 test.setTimeout(75000);
 const server=await startServer();
 let room;
 try{
  room=await startRoom(browser,server,{trophy:true});
  const {wearer,peer,code}=room;
  const before=await canonical(peer),[raider]=before.tiles['0,0'].enemies;
  expect(before.gold).toBe(40);
  expect(raider.hp).toBe(1);
  expect(before.equipped.Aldric).toMatchObject({Shield:'EQ080',Accessory:['EQ101']});
  await wearer.evaluate(()=>{
   window.shieldTrophyRequests=[];
   const send=mpSend;
   mpSend=function(type,data){
    if(type==='ENEMY_CHOICE_REQUEST1074'&&data?.shieldBash)shieldTrophyRequests.push(data);
    return send.apply(this,arguments);
   };
  });
  await hold(wearer,'Aldric');await hold(peer,'Lyra');
  expect(await declineDefenses(wearer,1)).toEqual(['Goblin Raider']);
  await wearer.waitForFunction(()=>shieldPackets.some(message=>message.type==='ROUND_RESOLVE_ACK'));
  const evidence=await wearer.evaluate(()=>shieldTrophyRequests.map(request=>({request,
   answer:shieldPackets.find(message=>message.type==='ENEMY_CHOICE_RESULT1074'&&message.data.id===request.id)?.data})));
  expect(evidence).toHaveLength(1);
  expect(evidence[0]).toMatchObject({
   request:{targetId:'Aldric',sourceUid:raider.roomEnemyId3301,
    shieldBash:{enemyId:raider.roomEnemyId3301,enemyHpBefore:1,enemyHpAfter:0}},
   answer:{hero:'Aldric',optionId:'decline'},
  });
  const defeat={hero:'Aldric',enemyId:raider.roomEnemyId3301};
  const saved=JSON.parse(fs.readFileSync(path.join(server.dir,code+'.json'),'utf8')).state.game;
  for(const state of [saved,await canonical(peer)]){
   expect(state.tiles['0,0'].enemies).toEqual([]);
   expect(state.heroKills3259.Aldric).toBe(1);
   expect(state.gold).toBe(45);
   expect(Object.values(state.trophyHunter1061.defeats)).toEqual([defeat]);
  }
  await open(wearer,server.url);
  await wearer.evaluate(()=>{mpFreshNewGame32529=false;});
  await connect(wearer,code,'Aldric');
  const resumed=await canonical(wearer);
  expect(resumed.gold).toBe(45);
  expect(Object.values(resumed.trophyHunter1061.defeats)).toEqual([defeat]);
  await info.attach('approved-spiked-shield-trophy-hunter',{contentType:'application/json',body:JSON.stringify({evidence,defeat,gold:resumed.gold})});
 }finally{await room?.close();await server.close()}
});

test('Two-client Brutal Counter offers the Push to the Shield wearer and commits the chosen Location',async({browser},info)=>{
 test.setTimeout(75000);
 const server=await startServer();
 const nativeDialogs=[];
 let room;
 try{
  const onDialog=dialog=>{nativeDialogs.push(dialog.message());return dialog.dismiss()};
  room=await startRoom(browser,server,{push:true,onDialog});
  const {wearer,peer,code}=room;
  const initial=await canonical(wearer);
  const [attacker]=initial.tiles['0,0'].enemies;
  const enemyId=attacker.roomEnemyId3301;
  const [destination,tile]=Object.entries(initial.tiles).find(([,row])=>row.id==='L053');
  expect(enemyId).toBeTruthy();
  expect(attacker.enemyUid1074).toBe('spiked-soldier');
  await hold(wearer,'Aldric');await hold(peer,'Lyra');
  await declineDefenses(wearer,1);
  const push=wearer.getByRole('dialog',{name:/^Enemy decision/}).filter({hasText:'Brutal Counter'});
  await expect(push.getByRole('button',{name:'Decline Push',exact:true})).toBeVisible();
  await push.getByRole('button',{name:tile.name,exact:true}).click();
  await wearer.waitForFunction(()=>shieldPackets.some(message=>message.type==='ROUND_RESOLVE_ACK'));
  const ability='EQ080.BrutalCounter';
  const offered=await wearer.evaluate(ability=>shieldPackets.filter(message=>message.type==='ENEMY_CHOICE_OFFER1074'&&message.data.ability===ability).map(message=>message.data),ability);
  expect(offered).toHaveLength(1);
  expect(offered[0]).toMatchObject({hero:'Aldric',responderRole:'Aldric',options:[{id:'decline'},{id:destination,label:tile.name}]});
  expect(nativeDialogs).toEqual([]);
  expect(await peer.evaluate(ability=>shieldPackets.some(message=>message.type==='ENEMY_CHOICE_OFFER1074'&&message.data.ability===ability),ability)).toBe(false);
  const result=await canonical(peer),saved=JSON.parse(fs.readFileSync(path.join(server.dir,code+'.json'),'utf8')).state.game;
  for(const state of [result,saved]){
   expect(state.tiles['0,0'].enemies).toEqual([]);
   expect(state.tiles[destination].enemies).toMatchObject([{roomEnemyId3301:enemyId,hp:1}]);
   expect(state.hero).toMatchObject({x:0,y:0});
   expect(state.hp).toBe(7);
  }
  await info.attach('room-brutal-counter-route',{contentType:'application/json',body:JSON.stringify({hero:'Aldric',enemyId,destination})});
 }finally{await room?.close();await server.close()}
});

test('EQ015 native Shield Bash sunders the attacker before its owner-authorized Push',async({browser},info)=>{
 test.setTimeout(75000);
 const server=await startServer();
 let room;
 try{
  const nativeDialogs=[];
  room=await startRoom(browser,server,{weapon:'EQ015',push:true,onDialog:dialog=>{
   nativeDialogs.push(dialog.message());return dialog.dismiss();
  }});
  const {wearer,peer,code}=room,before=await canonical(peer);
  expect(before.equipped.Aldric).toMatchObject({Weapon:'EQ015',Shield:'EQ080'});
  expect(before.equipmentDecks.Uncommon).not.toContain('EQ015');
  const [attacker]=before.tiles['0,0'].enemies;
  const [destination,tile]=Object.entries(before.tiles).find(([,tile])=>tile.id==='L053');
  const read=page=>page.evaluate(id=>{
   const enemy=Object.values(g.tiles).flatMap(tile=>tile.enemies).find(row=>row.roomEnemyId3301===id);
   return {base:enemy?.armor,effective:enemy?effArmor(enemy):null,hp:enemy?.hp,receipt:g.steelBattleAxe1061,round:g.round};
  },attacker.roomEnemyId3301);
  const initial=await read(peer);
  expect(initial.hp).toBe(2);expect(initial.base).toBeGreaterThan(0);expect(initial.receipt).toBeUndefined();
  await hold(wearer,'Aldric');await hold(peer,'Lyra');
  expect(await declineDefenses(wearer,1)).toEqual(['Gravebound Soldier']);
  await wearer.getByRole('dialog',{name:/^Enemy decision/}).filter({hasText:'Brutal Counter'})
   .getByRole('button',{name:tile.name,exact:true}).click();
  await wearer.waitForFunction(()=>shieldPackets.some(message=>message.type==='ROUND_RESOLVE_ACK'));
  expect(nativeDialogs).toEqual([]);
  const saved=await canonical(peer),result=await read(peer),uses=Object.values(saved.steelBattleAxe1061.uses);
  expect(saved.tiles[destination].enemies).toMatchObject([{roomEnemyId3301:attacker.roomEnemyId3301,hp:1,armor:initial.base}]);
  expect(uses).toEqual([{hero:'Aldric',enemyId:attacker.roomEnemyId3301,eventId:expect.stringMatching(/^shield-bash:/),applied:true}]);
  expect(result).toMatchObject({base:initial.base,effective:initial.effective-1,hp:1,round:initial.round+1});
  const proof=await wearer.evaluate(()=>shieldPackets.find(message=>message.type==='ENEMY_CHOICE_RESULT1074'&&message.data?.sunderingBlow)?.data);
  expect(proof).toMatchObject({hero:'Aldric',optionId:destination,sunderingBlow:uses[0]});
  await open(wearer,server.url);await wearer.evaluate(()=>{mpFreshNewGame32529=false;});await connect(wearer,code,'Aldric');
  await expect.poll(()=>read(wearer)).toEqual(result);
  await info.attach('shield-bash-sundering',{contentType:'application/json',body:JSON.stringify({initial,result,destination,proof},null,2)});
 }finally{await room?.close();await server.close()}
});

test('Spiked Shield Brutal Counter can push a surviving attacker along a legal connection',async({page},info)=>{
 const server=await startServer();
 const nativeDialogs=[];
 try{
  await open(page,server.url,dialog=>{nativeDialogs.push(dialog.message());return dialog.dismiss()});
  await page.evaluate(seed=>{
   init('Q013',['Aldric']);(0,eval)('('+seed+')')('EQ002',true);
   lobbySetMultiplayerControls('local','SOLO-BRUTAL','Aldric');lobbyClose();render();
  },seedSpikedEncounter.toString());
  const destination=await page.evaluate(()=>Object.values(g.tiles).find(tile=>tile.id==='L053').name);
  await page.locator('#pass32521').click();
  expect(await declineDefenses(page,1)).toEqual(['Gravebound Soldier']);
  const push=page.getByRole('dialog',{name:/^Enemy decision/}).filter({hasText:'Brutal Counter'});
  await expect(push.getByRole('button',{name:'Decline Push',exact:true})).toBeVisible();
  const options=await push.getByRole('button').allTextContents();
  await push.getByRole('button',{name:`Push to ${destination}`,exact:true}).click();
  await page.waitForFunction(()=>g.round===2&&g.phase==='Hero Phase');
  const result=await page.evaluate(()=>{
   const target=Object.entries(g.tiles).find(([,tile])=>tile.enemies.some(enemy=>enemy.enemyUid1074==='spiked-soldier'));
   return {id:target?.[1].id,hp:target?.[1].enemies[0].hp,hero:heroPos('Aldric'),heroHp:g.hp,kills:g.heroKills3259.Aldric};
  });
  expect(nativeDialogs).toEqual([]);
  expect(result).toMatchObject({id:'L053',hp:1,hero:{x:0,y:0},heroHp:7,kills:0});
  await info.attach('brutal-counter-route',{contentType:'application/json',body:JSON.stringify({options,result})});
 }finally{await server.close()}
});
