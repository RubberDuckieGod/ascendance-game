const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises');
const path=require('node:path');
const os=require('node:os');
const net=require('node:net');
const {spawn}=require('node:child_process');
const {once}=require('node:events');

let host;
test.beforeAll(async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-q002-reinforcements-'));
 const listener=net.createServer();
 listener.listen(0,'127.0.0.1');
 await once(listener,'listening');
 const {port}=listener.address();
 await new Promise((resolve,reject)=>listener.close(error=>error?reject(error):resolve()));
 const url='http://127.0.0.1:'+port+'/';
 const child=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let output='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',data=>{output=(output+data).slice(-12000)});
 host={dir,url,child,log:()=>output};
 await expect.poll(async()=>{
  if(child.exitCode!==null)throw Error(output);
  try{return(await fetch(url+'health')).ok}catch{return false}
 },{timeout:15000}).toBe(true);
});
test.afterAll(async()=>{
 if(!host)return;
 if(host.child.exitCode===null){
  const exited=once(host.child,'exit');
  host.child.kill('SIGTERM');
  await exited;
 }
 await fs.rm(host.dir,{recursive:true,force:true});
});

async function open(context){
 const page=await context.newPage(),packets=[],errors=[];
 page.on('dialog',dialog=>dialog.dismiss());
 page.on('pageerror',error=>errors.push(error.message));
 page.on('websocket',ws=>ws.on('framereceived',frame=>{try{packets.push(JSON.parse(String(frame.payload)))}catch{}}));
 await page.goto(host.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>ascEnemyRuntime1074?.ready()&&ascPhaseSync33625?.ready()&&window.ascSnare33622);
 return {page,packets,errors};
}
async function fixture(page,party,{snare=false}={}){
 return page.evaluate(({party,snare})=>{
  init('Q002',party);
  g.campaign.instanceId32537='q002-phase-browser';
  const start=g.tiles['0,0'];
  Object.assign(start,{edges:{N:0,E:1,S:0,W:0},enemies:[]});
  const caravan={...structuredClone(start),id:'L047',name:'Merchant Caravan',edges:{N:0,E:0,S:0,W:1}};
  g.tiles['1,0']=caravan;
  Object.assign(g.campaign.q002,{caravanSetup1067:true,caravanRevealed:true,
   wagons:[1,2].map(id=>({id,x:1,y:0,supply:3,rescued:false,destroyed:false}))});
  for(const hero of party){
   const body=ascLocationQuestRules33627.body(g,hero),position=ascLocationQuestRules33627.pos(g,hero);
   body.hp=40;body.maxHp=40;
   position.x=hero==='Rowan'?0:1;position.y=0;
   // Keep the phase test focused on reinforcements and the rooted entry.
   const zones=ascPartyResources1058.zones(g,hero);
   for(const zone of ['hand','deck']){
    const reactions=zones[zone].filter(card=>card.speed==='Reaction');
    zones[zone].splice(0,zones[zone].length,...zones[zone].filter(card=>card.speed!=='Reaction'));
    zones.discard.push(...reactions);
   }
  }
  if(snare)ascSnareRules33622.arm(g,'0,0','Rowan','q002-first-reinforcement-test');
  lobbyClose();
  lobbySetMultiplayerControls('local','Q002REINFORCEMENTSOLO',party[0]);
  render();
  const state=serializableGameState();
  state.adventureStarted32723=true;
  state.game.adventureStarted32723=true;
  return state;
 },{party,snare});
}
const view=game=>({
 round:game.round,count:game.campaign.q002.reinforcementCount,stamp:game.campaign.q002.lastReinforcementRound1083,
 captain:game.campaign.q002.captainSpawned,trapped:game.tiles['0,0'].snare32526,
 enemies:Object.fromEntries(Object.entries(game.tiles).map(([key,tile])=>[key,tile.enemies.map(e=>({name:e.name,hp:e.hp,conditions:e.conditions}))])),
});
async function nextRound(page,round){
 await expect.poll(async()=>{
  const decline=page.locator('#declineReaction');
  if(await decline.isVisible())await decline.click();
  return page.evaluate(()=>({round:g.round,phase:g.phase}));
 },{timeout:12000}).toEqual({round,phase:'Hero Phase'});
}

test('solo Q002 starts no second reinforcement on the intervening even Round',async({browser})=>{
 const context=await browser.newContext();
 try{
  const {page,errors}=await open(context);
  await fixture(page,['Aldric']);
  await page.locator('#pass32521').click();
  await nextRound(page,2);
  const first=view((await page.evaluate(()=>serializableGameState())).game);
  expect(first).toMatchObject({count:1,stamp:1,enemies:{'1,0':[
   expect.objectContaining({name:'Goblin Raider'}),expect.objectContaining({name:'Goblin Archer'}),
  ]}});
  await page.locator('#pass32521').click();
  await nextRound(page,3);
  expect(await page.evaluate(()=>g.campaign.q002.reinforcementCount)).toBe(1);
  await page.locator('#pass32521').click();
  await nextRound(page,4);
  expect(await page.evaluate(()=>g.campaign.q002.reinforcementCount)).toBe(2);
  expect(errors).toEqual([]);
 }finally{await context.close()}
});

test('room Q002 commits one wave per phase, processes Rooted entry once, and stops after the Captain wave',async({browser},info)=>{
 test.setTimeout(60000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 let players=[];
 try{
  players=await Promise.all(contexts.map(open));
  const [rowan,lyra]=players,code='Q002WAVES'+Date.now();
  const state=await fixture(rowan.page,['Rowan','Lyra'],{snare:true}),file=path.join(host.dir,code+'.json');
  await fs.writeFile(file,JSON.stringify({room:code,state}));
  for(const [player,hero] of [[rowan,'Rowan'],[lyra,'Lyra']]){
   await player.page.evaluate(({code,hero})=>{
    lobbySetMultiplayerControls('remote',code,hero);
    mpFreshNewGame32529=false;
    mpConnect();
   },{code,hero});
   await player.page.waitForFunction(()=>mpJoinReady&&mpConnected()&&ascRoomTurn33618.state()?.phase==='Hero Phase');
  }
  for(const round of [1,2,3,4]){
   for(const [player,hero] of [[rowan,'Rowan'],[lyra,'Lyra']]){
    await player.page.evaluate(()=>ascRoomTurn33618.claim());
    await player.page.waitForFunction(hero=>ascRoomTurn33618.state()?.turnHero===hero,hero);
    await player.page.evaluate(()=>ascRoomTurn33618.end());
   }
   await Promise.all(players.map(player=>nextRound(player.page,round+1)));
   const saved=view(JSON.parse(await fs.readFile(file,'utf8')).state.game);
   expect(saved.count).toBe(Math.min(round,3));
   expect(saved.stamp).toBe(Math.min(round,3));
   if(round===1){
    expect(saved.trapped).toBeUndefined();
    expect(saved.enemies['0,0']).toEqual([{name:'Goblin Raider',hp:4,conditions:['Rooted']}]);
    expect(saved.enemies['1,0']).toEqual([{name:'Goblin Archer',hp:5,conditions:[]}]);
   }
   if(round>=3)expect(Object.values(saved.enemies).flat().filter(e=>e.name==='Goblin Captain')).toHaveLength(1);
   for(const player of players)expect(view((await player.page.evaluate(()=>serializableGameState())).game)).toEqual(saved);
  }
  expect(rowan.packets.filter(packet=>packet.type==='ROUND_RESOLVE_ACK')).toHaveLength(4);
  expect(rowan.packets.filter(packet=>packet.type==='ROUND_RESOLVE_REJECTED')).toEqual([]);
  for(const player of players)expect(player.errors).toEqual([]);
 }finally{
  await info.attach('q002-room-phase-rejections',{body:JSON.stringify(players.flatMap(player=>player.packets.filter(packet=>packet.type==='ROUND_RESOLVE_REJECTED').map(packet=>packet.data))),contentType:'application/json'});
  await info.attach('q002-room-server-log',{body:host.log(),contentType:'text/plain'});
  await Promise.allSettled(contexts.map(context=>context.close()));
 }
});
