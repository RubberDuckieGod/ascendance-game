'use strict';

const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
const net=require('node:net');
const os=require('node:os');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {once}=require('node:events');

async function roomServer(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-brace-credit-'));
 const socket=net.createServer().listen(0,'127.0.0.1');
 await once(socket,'listening');
 const port=socket.address().port;
 await new Promise(resolve=>socket.close(resolve));
 const url=`http://127.0.0.1:${port}/`;
 let child;
 async function start(){
  let log='';
  child=spawn(process.execPath,['server.js'],{cwd:path.join(__dirname,'../..'),env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
  for(const stream of [child.stdout,child.stderr])stream.on('data',data=>{log=(log+data).slice(-12000)});
  await expect.poll(async()=>{if(child.exitCode!==null)throw Error(log);try{return(await fetch(url+'health')).ok}catch{return false}},{timeout:15000}).toBe(true);
 }
 async function stop(){
  if(child?.exitCode===null&&child.signalCode===null){const ended=once(child,'exit');child.kill('SIGTERM');await ended}
 }
 await start();
 return {url,dir,restart:async()=>{await stop();await start()},close:async()=>{await stop();fs.rmSync(dir,{recursive:true,force:true})}};
}

function seedBraceEncounter({wand,flamingSword,bloodletter,bleeding,steel}){
 const road=g.pool.find(tile=>tile.id==='L052');
 if(!road)throw Error('Expected the Campaign II fixture Location.');
 const first=encounterEnemy320('E040'),remaining=encounterEnemy320('E041');
 // A prepared high-damage attacker keeps Brace above its 2-Health threshold on every d6.
 Object.assign(first,{attack:8,hp:wand||bloodletter?24:steel?12:flamingSword?9:1,...(wand||bloodletter?{max:24,armor:0}:steel?{max:12,armor:2}:flamingSword?{armor:1}:{}),
  ...(bleeding?{conditions:['Bleeding']}:{}),encounterToken:'brace-crypt-ambush',enemyUid1074:'brace-soldier'});
 Object.assign(remaining,{hp:1,encounterToken:'brace-crypt-ambush',enemyUid1074:'brace-archer',conditions:['Stunned']});
 g.tiles={'0,0':{...road,revealed:true,visited:true,revealResolved:true,edges:{},enemies:[first,remaining]},
  '2,0':{...road,id:'L053',name:'Auditor’s isolated road',revealed:true,visited:true,revealResolved:true,edges:{},enemies:[]}};
 g.hero={x:0,y:0};
 if(g.lyra){g.lyra.x=2;g.lyra.y=0;g.lyraHand=[]}
 g.hp=wand?18:11;
 g.actions=3;
 g.conditions=[];
 const zones=[g.heroHand,g.heroDeck,g.heroDiscard];
 const inZone=zones.find(zone=>zone.some(card=>card.id==='H001-010'));
 if(!inZone)throw Error('Expected the authored Brace card.');
 const [brace]=inZone.splice(inZone.findIndex(card=>card.id==='H001-010'),1);
 g.heroHand=[brace];
 g.heroDeck=[];
 g.heroDiscard=[];
 g.equipped.Aldric={Weapon:wand?'EQ073':flamingSword?'EQ006':bloodletter?'EQ019':steel?'EQ015':'EQ024',Armor:null,Shield:null,Offhand:null,Accessory:[]};
 if(steel){
  const deck=g.equipmentDecks.Uncommon,index=deck.indexOf('EQ015');
  if(index<0)throw Error('Expected the one stocked Steel Battle Axe.');
  deck.splice(index,1);
 }
 if(wand||bloodletter){
  const stock=g.equipmentDecks.Epic,index=stock.indexOf(wand?'EQ073':'EQ019');
  if(index>=0)stock.splice(index,1);
 }
 g.activeEncounter320={id:'EN039',name:'Gravebound Patrol',token:'brace-crypt-ambush',origin:{x:0,y:0}};
 g.encDeck=g.encDeck.filter(card=>card.id==='EN040');
}

async function open(page,url){
 await page.goto(url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascPhaseSync33625?.ready()&&window.ascEnemyRuntime1074?.ready()&&window.ascStatus33627?.ready());
 await page.evaluate(()=>{window.bracePackets=[];const handle=mpHandleMessage;mpHandleMessage=function(message){bracePackets.push(message);return handle.apply(this,arguments)}});
}

async function connect(page,code,hero){
 await page.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpConnect()},{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpSocket?.readyState===WebSocket.OPEN);
}

async function canonical(page){
 const at=await page.evaluate(()=>{const at=bracePackets.length;mpSend('REQUEST_STATE',{});return at});
 await page.waitForFunction(at=>bracePackets.slice(at).some(message=>message.type==='ROOM_STATE'),at);
 return page.evaluate(at=>bracePackets.slice(at).find(message=>message.type==='ROOM_STATE').data.game,at);
}

async function claim(page,hero){
 await page.evaluate(()=>ascRoomTurn33618.claim());
 await page.waitForFunction(hero=>ascRoomTurn33618.state()?.turnHero===hero,hero);
}

async function offer(page,ability){
 await page.waitForFunction(ability=>bracePackets.some(message=>message.type==='ENEMY_CHOICE_OFFER1074'&&message.data.ability===ability),ability);
 return page.evaluate(ability=>bracePackets.find(message=>message.type==='ENEMY_CHOICE_OFFER1074'&&message.data.ability===ability).data,ability);
}

async function attack(page,enemyId){
 const button=page.locator('#attack');
 await expect(button).toBeEnabled();
 const previous=enemies(await canonical(page)).find(enemy=>enemy.roomEnemyId3301===enemyId).hp;
 await button.click();
 await expect.poll(async()=>enemies(await canonical(page)).find(enemy=>enemy.roomEnemyId3301===enemyId)?.hp??0).toBeLessThan(previous);
}

const enemies=game=>Object.values(game.tiles).flatMap(tile=>tile.enemies||[]);

for(const [kit,bleeding] of [['EQ024'],['EQ073'],['EQ006'],['EQ019',false],['EQ019',true],['EQ015']]){
const wand=kit==='EQ073',flamingSword=kit==='EQ006',bloodletter=kit==='EQ019',steel=kit==='EQ015';
test(steel?'EQ015 native room Brace sunders the paid Basic’s actual surviving target':bloodletter?
 `EQ019 room Brace ${bleeding?'gains Blood Frenzy before Armor on the surviving Bleeding attacker':'applies Deep Wounds to the surviving attacker'}`:flamingSword?
 'EQ006 room Brace applies Ignite from the real surviving counterattack and keeps the Encounter use across restart':wand?
 'room Brace owner chooses EQ073 Hex after actual positive damage and keeps it across restart':
 'room Brace credits its real Undead counterattack to the Blessed Morningstar wearer once across restart',async({browser},info)=>{
 test.setTimeout(75000);
 const server=await roomServer();
 const [wearerContext,peerContext]=await Promise.all([browser.newContext(),browser.newContext()]);
 const [wearer,peer]=await Promise.all([wearerContext.newPage(),peerContext.newPage()]);
 const code='BRACE'+Date.now();
 const phasePackets=[];
 try{
  for(const [page,role] of [[wearer,'Aldric'],[peer,'Lyra']]){
   page.on('dialog',dialog=>dialog.type()==='prompt'?dialog.accept('1'):dialog.dismiss());
   page.on('websocket',socket=>{
    for(const direction of ['framesent','framereceived'])socket.on(direction,({payload})=>{
     let message;
     try{message=JSON.parse(String(payload))}catch{return}
     if(!/^(?:ROUND_RESOLVE|ENEMY_CHOICE|TURN_COMMAND_(?:ACK|REJECTED))/.test(message.type))return;
     const {ability,braceStage,id,op,optionId,reason,strike,turn,deepWounds,sunderingBlow}=message.data||{};
     phasePackets.push({role,direction,type:message.type,ability,braceStage,id,op,optionId,reason,strike,turn,deepWounds,sunderingBlow});
    });
   });
  }
  await Promise.all([open(wearer,server.url),open(peer,server.url)]);
  await wearer.evaluate(({seed,wand,flamingSword,bloodletter,bleeding,steel})=>{
   window.braceFixtureInit=init;
   init=function(){const out=braceFixtureInit.apply(this,arguments);(0,eval)('('+seed+')')({wand,flamingSword,bloodletter,bleeding,steel});return out};
   init('Q013',['Aldric']);mpFreshNewGame32529=true;
  },{seed:seedBraceEncounter.toString(),wand,flamingSword,bloodletter,bleeding,steel});
  await connect(wearer,code,'Aldric');
  await connect(peer,code,'Lyra');
  for(const page of [wearer,peer])await page.evaluate(()=>mpSend('LOBBY_READY',{ready:true}));
  await expect.poll(()=>wearer.evaluate(()=>ascendancePartyLobby32759().players.filter(player=>player.ready).length)).toBe(2);
  await wearer.evaluate(()=>partyStart32716());
  for(const page of [wearer,peer])await page.waitForFunction(()=>document.body.dataset.ascAdventureActive==='1'&&ascRoomTurn33618.state()?.phase==='Hero Phase');
  await wearer.evaluate(()=>{init=braceFixtureInit;delete window.braceFixtureInit});
  const initial=await canonical(wearer);
  const soldier=enemies(initial).find(enemy=>enemy.enemyUid1074==='brace-soldier');
  const guard=enemies(initial).find(enemy=>enemy.enemyUid1074==='brace-archer');
  const brace=initial.heroHand.find(card=>card.id==='H001-010');
  expect(initial.hp).toBe(wand?18:11);
  expect(initial.equipped.Aldric.Weapon).toBe(kit);
  expect(brace?.uid).toBeTruthy();
  expect(soldier?.roomEnemyId3301).toBeTruthy();
  expect(guard?.roomEnemyId3301).toBeTruthy();
  await claim(wearer,'Aldric');
  const held=(await canonical(wearer)).roomAuthority3300.actions.Aldric;
  expect(held).toBeGreaterThanOrEqual(2);
  await wearer.evaluate(()=>ascRoomTurn33618.end());
  await claim(peer,'Lyra');
  await peer.evaluate(()=>ascRoomTurn33618.end());
  const reaction=wearer.locator('#reactionOverlay');
  const declared=await offer(wearer,'H001-010.Brace');
  expect(declared).toMatchObject({hero:'Aldric',responderRole:'Aldric',braceStage:'play'});
  expect(declared.options).toContainEqual({id:'brace',label:'Use Brace — 2 Actions'});
  await peer.evaluate(id=>mpSend('ENEMY_CHOICE_RESPONSE1074',{id,optionId:'brace'}),declared.id);
  await peer.waitForFunction(id=>bracePackets.some(message=>message.type==='ENEMY_CHOICE_REJECTED1074'&&message.data.id===id),declared.id);
  await expect(reaction.getByRole('button',{name:/Use Brace/})).toBeVisible();
  await reaction.getByRole('button',{name:/Use Brace/}).click();
  const counter=await offer(wearer,'H001-010.Counter');
  expect(counter).toMatchObject({hero:'Aldric',responderRole:'Aldric',braceStage:'counter'});
  const resolver=counter.resolverRole==='Aldric'?wearer:peer;
  expect(await resolver.evaluate(()=>g.actions)).toBe(held-2);
  const incoming=Number(counter.prompt.match(/dealt (\d+) damage/)?.[1]);
  expect(incoming).toBeGreaterThan(2);
  const withoutBloodFrenzy=bloodletter?await resolver.evaluate(id=>{
   const enemy=Object.values(g.tiles).flatMap(tile=>tile.enemies||[]).find(enemy=>enemy.roomEnemyId3301===id);
   const world=ascEnemyWorld1074,frame={attackerId:'Aldric',isAttack:true,ranged:false,melee:true};
   const attackOnlyArmor=world.enemyArmor(g,enemy,frame)-world.enemyArmor(g,enemy);
   return aldricBaseAttackValue()+(g.inspired?1:0)+(g.divineBlessing_Aldric||0)-effArmor(enemy)-attackOnlyArmor;
  },soldier.roomEnemyId3301):null;
  await reaction.getByRole('button',{name:/Make basic Attack/i}).click();
  if(wand){
   const hex=await offer(wearer,'EQ073.Hex');
   expect(hex).toMatchObject({hero:'Aldric',responderRole:'Aldric',jobToken:counter.jobToken});
   expect(hex.options.map(option=>option.id)).toEqual(['attack','armor','movement']);
   await expect(peer.locator('#reactionOverlay')).toBeHidden();
   await peer.evaluate(id=>mpSend('ENEMY_CHOICE_RESPONSE1074',{id,optionId:'armor'}),hex.id);
   await peer.waitForFunction(id=>bracePackets.some(message=>message.type==='ENEMY_CHOICE_REJECTED1074'&&message.data.id===id),hex.id);
   await reaction.getByRole('button',{name:'−2 attack',exact:true}).click();
  }
  await wearer.waitForFunction(()=>bracePackets.some(message=>message.type==='ROUND_RESOLVE_ACK'));
  const after=await canonical(wearer);
  if(steel){
   const source=soldier.roomEnemyId3301,countered=enemies(after).find(enemy=>enemy.roomEnemyId3301===source);
   const strike=phasePackets.find(packet=>packet.braceStage==='settle'&&packet.direction==='framesent')?.strike;
   expect(strike).toMatchObject({enemyId:source,sourceEnemyId:source,enemyHpBefore:12,afterDamage:expect.any(Number)});
   expect(strike.afterDamage).toBeGreaterThan(0);
   const proof=phasePackets.find(packet=>packet.sunderingBlow)?.sunderingBlow;
   expect(proof).toMatchObject({hero:'Aldric',enemyId:source,eventId:strike.attack.eventId,applied:true});
   expect(initial.equipmentDecks.Uncommon).not.toContain('EQ015');
   expect(countered).toMatchObject({hp:12-strike.afterDamage,armor:2});
   expect(after.heroDiscard.filter(card=>card.uid===brace.uid)).toHaveLength(1);
   const ledger=after.steelBattleAxe1061;
   expect(Object.values(ledger.uses)).toEqual([{hero:'Aldric',enemyId:source,eventId:strike.attack.eventId,applied:true}]);
   const armor=client=>client.evaluate(id=>{const W=ascEnemyWorld1074,enemy=W.find(g,id,false).en;return enemy.armor+W.enemyArmor(g,enemy)},source);
   expect(await armor(wearer)).toBe(1);
   await server.restart();await open(wearer,server.url);await connect(wearer,code,'Aldric');
   expect((await canonical(wearer)).steelBattleAxe1061).toEqual(ledger);
   expect(await armor(wearer)).toBe(1);
   await info.attach('steel-brace-native',{contentType:'application/json',body:JSON.stringify({declared,counter,strike,proof,ledger})});
   return;
  }
  if(bloodletter){
   const countered=enemies(after).find(enemy=>enemy.roomEnemyId3301===soldier.roomEnemyId3301);
   const settle=phasePackets.find(packet=>packet.braceStage==='settle'&&packet.direction==='framesent');
   const expectedDamage=Math.max(1,withoutBloodFrenzy+Number(bleeding));
   expect(settle?.strike).toMatchObject({enemyHpBefore:24-Number(bleeding),incoming:expectedDamage,afterDamage:expectedDamage});
   expect(countered.hp).toBe(24-Number(bleeding)-expectedDamage);
   expect(countered.conditions.filter(condition=>condition==='Bleeding')).toHaveLength(1);
   expect(countered.statusDurations33628.Bleeding.duration).toBe('Until removed.');
   if(!bleeding)expect(phasePackets.some(packet=>packet.deepWounds?.applied===true&&packet.deepWounds.enemyId===soldier.roomEnemyId3301)).toBe(true);
   expect(after.heroDiscard.filter(card=>card.uid===brace.uid)).toHaveLength(1);
   expect(enemies(await canonical(peer)).find(enemy=>enemy.roomEnemyId3301===soldier.roomEnemyId3301)).toEqual(countered);
   await server.restart();await open(wearer,server.url);await connect(wearer,code,'Aldric');
   expect(enemies(await canonical(wearer)).find(enemy=>enemy.roomEnemyId3301===soldier.roomEnemyId3301)).toEqual(countered);
   return;
  }
  if(flamingSword){
   const countered=enemies(after).find(enemy=>enemy.roomEnemyId3301===soldier.roomEnemyId3301);
   expect(countered?.conditions).toContain('Burning');
   const settle=phasePackets.find(packet=>packet.braceStage==='settle'&&packet.direction==='framesent');
   expect(settle?.strike).toMatchObject({enemyHpBefore:9,enemyHpAfter:5,incoming:4,afterDamage:4});
   // The round-ending Burning tick is separate from the four-point counterattack.
   expect(countered?.hp).toBe(4);
   expect(after.hp).toBe(initial.hp-incoming);
   const receipt=after.enemyRules1074?.receipts?.flamingLongsword1061;
   expect(receipt).toMatchObject({turn:null,blazing:[],ignite:{EQ006:[expect.any(String)]}});
   await server.restart();
   await Promise.all([open(wearer,server.url),open(peer,server.url)]);
   await connect(wearer,code,'Aldric');await connect(peer,code,'Lyra');
   expect((await canonical(wearer)).enemyRules1074.receipts.flamingLongsword1061).toEqual(receipt);
   return;
  }
  expect(after.hp).toBe(initial.hp-incoming+(wand?0:2));
  if(!wand)expect(after.divineResolve1061).toHaveLength(1);
  expect(after.heroHand.some(card=>card.uid===brace.uid)).toBe(false);
  expect(after.heroDiscard.filter(card=>card.uid===brace.uid)).toHaveLength(1);
  if(wand){
   const hit=enemies(after).find(enemy=>enemy.roomEnemyId3301===soldier.roomEnemyId3301);
   expect(hit.hp).toBeLessThan(soldier.hp);
   expect(hit.hp).toBeGreaterThan(0);
   const hex=after.enemyRules1074.effects.filter(effect=>effect.sourceId==='EQ073');
   expect(hex).toEqual([expect.objectContaining({sourceHero:'Aldric',targetUid:soldier.enemyUid1074||soldier.roomEnemyId3301,stat:'attack',amount:-2,endActivation:2})]);
   expect(after.enemyRules1074.receipts.wandCurseHex1061).toEqual({Aldric:initial.round});
   expect((await canonical(peer)).enemyRules1074).toEqual(after.enemyRules1074);
   await server.restart();
   await Promise.all([open(wearer,server.url),open(peer,server.url)]);
   await connect(wearer,code,'Aldric');await connect(peer,code,'Lyra');
   for(const page of [wearer,peer]){
    const rejoined=await canonical(page);
    expect(rejoined.enemyRules1074).toEqual(after.enemyRules1074);
    expect(rejoined.heroDiscard.filter(card=>card.uid===brace.uid)).toHaveLength(1);
   }
   await info.attach('room-brace-wand-hex',{contentType:'application/json',body:JSON.stringify({hex,proof:after.enemyRules1074.receipts.wandCurseHex1061,incoming,card:brace.uid})});
   return;
  }
  expect(enemies(after).map(enemy=>enemy.roomEnemyId3301)).toEqual([guard.roomEnemyId3301]);
  expect((await canonical(peer)).hp).toBe(after.hp);
  expect(JSON.parse(fs.readFileSync(path.join(server.dir,code+'.json'),'utf8')).state.game.divineResolve1061).toEqual(after.divineResolve1061);

  await server.restart();
  await Promise.all([open(wearer,server.url),open(peer,server.url)]);
  await connect(wearer,code,'Aldric');await connect(peer,code,'Lyra');
  const rejoined=await canonical(wearer);
  expect(rejoined.hp).toBe(after.hp);
  expect(rejoined.divineResolve1061).toEqual(after.divineResolve1061);
  expect(enemies(rejoined).map(enemy=>enemy.roomEnemyId3301)).toEqual([guard.roomEnemyId3301]);
  await claim(wearer,'Aldric');
  await attack(wearer,guard.roomEnemyId3301);
  const same=await canonical(wearer);
  expect(same.hp).toBe(after.hp);
  expect(same.divineResolve1061).toEqual(after.divineResolve1061);
  expect(enemies(same)).toEqual([]);
  await info.attach('room-brace-credit',{contentType:'application/json',body:JSON.stringify({enemy:soldier.roomEnemyId3301,incoming,before:initial.hp,recovered:2,after:after.hp,uses:same.divineResolve1061})});
 }catch(error){
  await info.attach('phase-packets',{contentType:'application/json',body:JSON.stringify(phasePackets)});
  throw error;
 }finally{await Promise.allSettled([wearerContext.close(),peerContext.close()]);await server.close()}
});
}
