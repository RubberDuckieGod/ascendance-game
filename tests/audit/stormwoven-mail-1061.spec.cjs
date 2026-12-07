'use strict';

const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
const net=require('node:net');
const os=require('node:os');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {once}=require('node:events');

async function startServer(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-native-stormwoven-'));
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

function prepareStormwoven(scenario){
 const road=g.pool.find(tile=>tile.id==='L052');
 if(!road)throw Error('Expected the Campaign II fixture Location.');
 const figure=(id,values={})=>({...encounterEnemy320(id),enemyUid1074:'stormwoven-'+id,...values});
 const ray=figure('E101');
 const steel=scenario==='steel',reprisal=scenario==='reprisal'||steel;
 // Electrified needs Lightning to add the second point that defeats this Soldier.
 const soldier=steel?{hp:8,armor:2}:{hp:2,conditions:['Electrified']};
 const attackers=reprisal?[ray,figure('E040',soldier),figure('E030')]:[figure('E104',{conditions:['Weakened']}),ray];
 g.tiles={'0,0':{...road,revealed:true,visited:true,revealResolved:true,edges:{},enemies:attackers},
  '2,0':{...road,id:'L053',name:'Auditor’s isolated road',revealed:true,visited:true,revealResolved:true,edges:{},enemies:[]}};
 g.hero={x:0,y:0};
 if(g.lyra){g.lyra.x=2;g.lyra.y=0;g.lyraHand=[]}
 g.actions=3;
 // The shield and ring hold each opening hit to one. The second fixture
 // lowers Armor to make every Stormray roll deal at least two before Grounded.
 g.equipped.Aldric={Weapon:steel?'EQ015':'EQ002',Armor:'EQ090',Shield:reprisal?'EQ079':null,Offhand:null,Accessory:[reprisal?'EQ102':'EQ097']};
 if(steel){
  for(const id of ['EQ015','EQ090']){
   const stock=g.equipmentDecks[equipmentById(id).rarity],index=stock.indexOf(id);
   if(index<0)throw Error('Expected the stocked '+id);
   stock.splice(index,1);
  }
  const token='native-stormwoven-steel';
  for(const attacker of attackers)attacker.encounterToken=token;
  g.activeEncounter320={id:'EN039',name:'Gravebound Patrol',token,origin:{x:0,y:0}};
 }
 g.conditions=reprisal?[]:['Vulnerable','Cracked Armor'];
 g.hp=heroMaxHp('Aldric');
 const noDefenseCard=card=>!['H001-006','H001-010'].includes(card.id);
 g.heroHand=g.heroHand.filter(noDefenseCard);
 g.heroDeck=g.heroDeck.filter(noDefenseCard);
 g.heroDiscard=g.heroDiscard.filter(noDefenseCard);
 (g.heroKills3259??={}).Aldric=0;
}

async function open(page,url){
 page.on('dialog',dialog=>dialog.dismiss());
 await page.goto(url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascPhaseSync33625?.ready()&&window.ascEnemyRuntime1074?.ready()&&window.ascStatus33627?.ready());
 await page.evaluate(()=>{
  window.stormwovenPackets=[];
  const handle=mpHandleMessage;
  mpHandleMessage=function(message){stormwovenPackets.push(message);return handle.apply(this,arguments)};
 });
}

async function connect(page,code,hero){
 await page.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpConnect()},{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpSocket?.readyState===WebSocket.OPEN);
}

async function canonical(page){
 const at=await page.evaluate(()=>{const at=stormwovenPackets.length;mpSend('REQUEST_STATE',{});return at});
 await page.waitForFunction(at=>stormwovenPackets.slice(at).some(message=>message.type==='ROOM_STATE'),at);
 return page.evaluate(at=>stormwovenPackets.slice(at).find(message=>message.type==='ROOM_STATE').data.game,at);
}

async function hold(page,hero){
 await page.evaluate(()=>ascRoomTurn33618.claim());
 await page.waitForFunction(hero=>ascRoomTurn33618.state()?.turnHero===hero,hero);
 await page.evaluate(()=>ascRoomTurn33618.end());
}

async function startRoom(browser,server,scenario){
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [wearer,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 const code='STORMMAIL'+Date.now();
 const close=()=>Promise.allSettled(contexts.map(context=>context.close()));
 try{
  await Promise.all([open(wearer,server.url),open(peer,server.url)]);
  if(scenario==='steel'){
   const state=await wearer.evaluate(({seed,scenario})=>{
    init('Q013',['Aldric','Lyra']);
    (0,eval)('('+seed+')')(scenario);
    const save=serializableGameState();
    save.adventureStarted32723=save.game.adventureStarted32723=true;
    return save;
   },{seed:prepareStormwoven.toString(),scenario});
   fs.writeFileSync(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state,adventureStarted32723:true}));
   await connect(wearer,code,'Aldric');await connect(peer,code,'Lyra');
   await wearer.waitForFunction(()=>document.body.dataset.ascAdventureActive==='1'&&ascRoomTurn33618.state()?.phase==='Hero Phase');
   return {wearer,peer,code,close};
  }
  await wearer.evaluate(({seed,scenario})=>{
   window.stormwovenFixtureInit=init;
   init=function(){const out=stormwovenFixtureInit.apply(this,arguments);(0,eval)('('+seed+')')(scenario);return out};
   init('Q013',['Aldric']);mpFreshNewGame32529=true;
  },{seed:prepareStormwoven.toString(),scenario});
  await connect(wearer,code,'Aldric');await connect(peer,code,'Lyra');
  for(const page of [wearer,peer])await page.evaluate(()=>mpSend('LOBBY_READY',{ready:true}));
  await expect.poll(()=>wearer.evaluate(()=>ascendancePartyLobby32759().players.filter(player=>player.ready).length)).toBe(2);
  await wearer.evaluate(()=>partyStart32716());
  for(const page of [wearer,peer])await page.waitForFunction(()=>document.body.dataset.ascAdventureActive==='1'&&ascRoomTurn33618.state()?.phase==='Hero Phase');
  await wearer.evaluate(()=>{init=stormwovenFixtureInit;delete window.stormwovenFixtureInit});
  return {wearer,peer,code,close};
 }catch(error){await close();throw error}
}

async function openSolo(page,server,scenario){
 await open(page,server.url);
 await page.evaluate(({seed,scenario})=>{
  init('Q013',['Aldric']);(0,eval)('('+seed+')')(scenario);
  lobbySetMultiplayerControls('local','SOLO-STORMWOVEN','Aldric');lobbyClose();render();
 },{seed:prepareStormwoven.toString(),scenario});
}

async function armorFromMail(page){
 return page.evaluate(()=>{
  const equipment=g.equipped.Aldric,armor=equipment.Armor;
  const equipped=equipmentArmor('Aldric');
  equipment.Armor=null;
  try{return {id:armor,armor:equipped-equipmentArmor('Aldric')}}finally{equipment.Armor=armor}
 });
}

async function finishRound(page,room,round,attackCount,captureText=false){
 if(room){await hold(page,'Aldric');await hold(room.peer,'Lyra')}
 else await page.locator('#pass32521').click();
 const reaction=page.locator('#reactionOverlay');
 const decline=reaction.locator('#declineReaction');
 const attacks=[];
 for(let index=0;index<attackCount;index++){
  await expect(decline).toBeVisible({timeout:12000});
  const prompt=await reaction.locator('#reactionText').innerText();
  // The solo legacy dialog and authenticated Raise Shield/Brace offer
  // report the same pre-Reaction damage with different authored wording.
  const legacy=prompt.match(/^(.+?) is attacking Aldric\.[\s\S]*?=\s*(\d+) damage\./);
  const hosted=prompt.match(/^(.+?) targets Aldric\. It would deal (\d+) damage before Reactions\. (?:Raise Shield adds 2 Armor(?: and Brace adds 3 Armor)?|Brace adds 3 Armor) against this Attack\.$/);
  const hit=legacy||hosted;
  if(!hit)throw Error('Unrecognized Aldric Attack prompt: '+JSON.stringify(prompt));
  attacks.push({name:hit[1],damage:Number(hit[2]),...(captureText?{prompt}:{})});
  await decline.click();
 }
 await page.waitForFunction(round=>g.round===round&&g.phase==='Hero Phase',round);
 if(room)await page.waitForFunction(round=>stormwovenPackets.filter(message=>message.type==='ROUND_RESOLVE_ACK').length>=round-1,round);
 return attacks;
}

function observed(game){
 const foes=Object.values(game.tiles).flatMap(tile=>tile.enemies||[]);
 const hpFor=id=>foes.find(enemy=>enemy.enemyUid1074==='stormwoven-'+id)?.hp??0;
 return {health:game.hp,kills:game.heroKills3259.Aldric,soldier:hpFor('E040'),hydra:hpFor('E030'),stormray:hpFor('E101'),herald:hpFor('E104')};
}

test('EQ015 native room Stormwoven Static Reprisal sunders the first damaging Enemy',async({browser},info)=>{
 const server=await startServer();
 let room;
 let attacks=[];
 try{
  room=await startRoom(browser,server,'steel');
  const read=page=>page.evaluate(()=>{
   const W=ascEnemyWorld1074,enemy=g.tiles['0,0'].enemies.find(row=>row.enemyUid1074==='stormwoven-E040');
   return {hp:enemy?.hp,id:enemy?.roomEnemyId3301,armor:enemy?.armor,effectiveArmor:enemy&&enemy.armor+W.enemyArmor(g,enemy),
    uses:Object.values(g[W.steelBattleAxeField]?.uses||{}),stock:g.equipmentDecks.Uncommon.includes('EQ015')};
  });
  const {wearer,peer,code}=room,opening=await read(wearer);
  expect(opening).toMatchObject({hp:8,armor:2,effectiveArmor:2,uses:[],stock:false});
  attacks=await finishRound(wearer,room,2,4,true);
  const expected={hp:7,id:opening.id,armor:2,effectiveArmor:1,stock:false,
   uses:[{hero:'Aldric',enemyId:opening.id,applied:true}]};
  for(const page of [wearer,peer])await expect.poll(()=>read(page)).toMatchObject(expected);
  const proof=await wearer.evaluate(()=>stormwovenPackets.find(message=>message.type==='ENEMY_CHOICE_RESULT1074'&&
   message.data.sunderingBlow)?.data.sunderingBlow);
  expect(proof).toMatchObject({hero:'Aldric',enemyId:opening.id,applied:true});
  expect(observed(await canonical(wearer))).toMatchObject({soldier:7,hydra:30,stormray:13});
  await open(wearer,server.url);await connect(wearer,code,'Aldric');
  await expect.poll(()=>read(wearer)).toMatchObject(expected);
  await info.attach('steel-stormwoven-native',{contentType:'application/json',body:JSON.stringify({opening,attacks,proof,after:await read(wearer)})});
 }catch(error){
  const debug=await room?.wearer.evaluate(()=>({game:serializableGameState().game,
   results:stormwovenPackets.filter(message=>['ENEMY_CHOICE_RESULT1074','ROUND_RESOLVE_REJECTED'].includes(message.type))})).catch(()=>null);
  await info.attach('steel-stormwoven-debug',{contentType:'application/json',body:JSON.stringify({attacks,debug})});
  throw error;
 }finally{await room?.close();await server.close()}
});

for(const mode of ['Solo','Two-client']){
 test(`${mode} Stormwoven Mail retaliates against the first damaging Enemy in each round`,async({page,browser},info)=>{
  test.setTimeout(90000);
  const server=await startServer();
  let room;
  try{
   if(mode==='Two-client')room=await startRoom(browser,server,'reprisal');
   else await openSolo(page,server,'reprisal');
   const active=room?.wearer??page;
   const read=()=>room?canonical(room.peer):active.evaluate(()=>serializableGameState().game);
   expect(await armorFromMail(active)).toEqual({id:'EQ090',armor:3});
   const start=observed(await read());
   expect(start).toMatchObject({kills:0,soldier:2,hydra:30,stormray:13});
   const first=await finishRound(active,room,2,4);
   expect(first).toEqual(['Stormray','Gravebound Soldier','Forest Hydra','Forest Hydra'].map(name=>({name,damage:1})));
   const firstGame=await read(),firstOutcome=observed(firstGame);
   expect(firstOutcome).toEqual({...start,health:start.health-3,kills:1,soldier:0});
   expect(firstGame.stormwovenReprisal1061).toMatchObject({round:1,heroes:['Aldric']});
   const second=await finishRound(active,room,3,3);
   expect(second).toEqual(['Stormray','Forest Hydra','Forest Hydra'].map(name=>({name,damage:1})));
   const secondGame=await read(),secondOutcome=observed(secondGame);
   expect(secondOutcome).toEqual({...firstOutcome,health:firstOutcome.health-2,hydra:29});
   expect(secondGame.stormwovenReprisal1061).toMatchObject({round:2,heroes:['Aldric']});
   if(room){
    const saved=JSON.parse(fs.readFileSync(path.join(server.dir,room.code+'.json'),'utf8')).state.game;
    expect(observed(saved)).toEqual(secondOutcome);
    expect(saved.stormwovenReprisal1061).toEqual(secondGame.stormwovenReprisal1061);
   }
   await info.attach('static-reprisal',{contentType:'application/json',body:JSON.stringify({start,first,firstOutcome,second,secondOutcome})});
  }finally{await room?.close();await server.close()}
 });

 test(`${mode} Grounded reduces a typed Stormray hit by two`,async({page,browser},info)=>{
  test.setTimeout(75000);
  const server=await startServer();
  let room;
  try{
   if(mode==='Two-client')room=await startRoom(browser,server,'grounded');
   else await openSolo(page,server,'grounded');
   const active=room?.wearer??page;
   const read=()=>room?canonical(room.peer):active.evaluate(()=>serializableGameState().game);
   const start=observed(await read());
   const attacks=await finishRound(active,room,2,2);
   expect(attacks.map(attack=>attack.name)).toEqual(['Tempest Herald','Stormray']);
   const [physical,lightning]=attacks.map(attack=>attack.damage);
   expect(physical).toBeGreaterThanOrEqual(2);
   expect(lightning).toBeGreaterThanOrEqual(2);
   const outcome=observed(await read());
   expect(outcome).toEqual({...start,health:start.health-physical-(lightning-2),herald:start.herald-1});
   if(room)expect(observed(JSON.parse(fs.readFileSync(path.join(server.dir,room.code+'.json'),'utf8')).state.game)).toEqual(outcome);
   await info.attach('grounded-lightning',{contentType:'application/json',body:JSON.stringify({start,attacks,outcome})});
  }finally{await room?.close();await server.close()}
 });
}
