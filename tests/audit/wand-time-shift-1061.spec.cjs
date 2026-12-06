'use strict';

const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises'),net=require('node:net'),os=require('node:os'),path=require('node:path');
const {spawn}=require('node:child_process'),{once}=require('node:events');

let server;
test.beforeAll(async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-native-temporal-shift-'));
 const listener=net.createServer().listen(0,'127.0.0.1');await once(listener,'listening');
 const port=listener.address().port;await new Promise(resolve=>listener.close(resolve));
 const child=spawn(process.execPath,['--preserve-symlinks','server.js'],{cwd:path.resolve(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let output='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',data=>{output=(output+data).slice(-8000)});
 server={dir,child,url:`http://127.0.0.1:${port}/`};
 await expect.poll(async()=>{if(child.exitCode!==null)throw Error(output);try{return(await fetch(server.url+'health')).ok}catch(_){return false}}).toBe(true);
});
test.afterAll(async()=>{
 if(!server)return;
 if(server.child.exitCode===null){const done=once(server.child,'exit');server.child.kill();await done}
 await fs.rm(server.dir,{recursive:true,force:true});
});

async function open(page){
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascRoomTurn33618&&window.ascWandTimeShift1061);
}
async function join(page,room,hero){
 await page.evaluate(({room,hero})=>{lobbySetMultiplayerControls('remote',room,hero);mpFreshNewGame32529=false;mpConnect()},{room,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}

function seed({hosted,mode}){
 init('Q003',['Aldric','Vaelis']);lobbyClose();
 const weapon='EQ074',stock=g.equipmentDecks[equipmentById(weapon).rarity],index=stock.indexOf(weapon);
 if(index<0)throw Error('The fixture needs the physical Wand of Time.');
 stock.splice(index,1);addInventoryItem('Vaelis',weapon,'equipment',1);equipInventoryItem('Vaelis','equipment:'+weapon);
 if(g.equipped.Vaelis.Weapon!==weapon)throw Error('Vaelis must equip the physical Wand of Time.');
 const tile=(id,edges)=>({...structuredClone(LOCS.find(row=>row.id===id)),edges,revealed:true,visited:true,revealResolved:true,enc:false,enemies:[]});
 const origin=tile('L001',{E:true}),connection=tile('L003',{W:true,E:true}),far=tile('L004',{W:true});
 const token=`native-temporal-${hosted}-${mode}`;
 const enemy={...encounterEnemy320('E001'),name:'Temporal Raider',enemyUid1074:'temporal-raider',hp:20,maxHp:20,armor:1,encounterToken:token};
 (mode==='move'?far:origin).enemies=[enemy];
 g.tiles={'0,0':origin,'1,0':connection,'2,0':far};
 g.pool=g.pool.filter(location=>!Object.values(g.tiles).some(tile=>tile.id===location.id));
 g.activeEncounter320={token,id:'EN001',name:'Goblin Ambush',severity:3,origin:{x:0,y:0,hero:'Aldric'}};
 Object.assign(g.campaign,{instanceId32537:token,downtime:false});
 Object.assign(g,{round:1,phase:'Hero Phase',activeHero:'Aldric',turnHero:'Aldric',actions:3,adventureStarted32723:true,adventureLog:[]});
 Object.assign(g.hero,{x:0,y:0});
 Object.assign(runtimeHeroState('Vaelis'),{x:0,y:0,actions:3,conditions:[]});
 g.passedHeroes32521={};
 if(hosted)g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:'Aldric',started:{Vaelis:false,Aldric:true},
  actions:{Vaelis:3,Aldric:3},startSeqByHero:{Vaelis:0,Aldric:1},passed:{Vaelis:false,Aldric:false},activationSeq:1,seq:4};
 else lobbySetMultiplayerControls('local','LOCAL-TEMPORAL','Aldric');
 render();
 const state=serializableGameState();state.adventureStarted32723=true;
 return {state,destination:connection.name};
}
function snapshot(game){
 const enemy=Object.values(game.tiles).flatMap(tile=>tile.enemies).find(row=>row.enemyUid1074==='temporal-raider');
 const vaelis=game.heroRuntimeStates.Vaelis;
 return {round:game.round,phase:game.phase,weapon:game.equipped.Vaelis.Weapon,aldric:[game.hero.x,game.hero.y,game.actions],
  vaelis:[vaelis.x,vaelis.y,vaelis.actions],passed:game.passedHeroes32521?.Aldric===true,
  enemyHp:enemy.hp,used:game.temporalShift1061?.used?.Vaelis??null};
}
const view=page=>page.evaluate(source=>(0,eval)('('+source+')')(g),snapshot.toString());

for(const hosted of [false,true])for(const mode of ['move','attack'])test(
 `EQ074 Temporal Shift ${hosted?'hosted':'solo'} ${mode==='move'?'moves':'grants a Basic Attack to'} the other Hero after visible End Hero Turn`,async({browser},info)=>{
 const contexts=await Promise.all(Array.from({length:hosted?2:1},()=>browser.newContext()));
 const [finisher,wearer]=await Promise.all(contexts.map(context=>context.newPage())),wire=[];
 try{
  await Promise.all([open(finisher),...(wearer?[open(wearer)]:[])]);
  const {state,destination}=await finisher.evaluate(seed,{hosted,mode});
  const room=`TIMESHIFT${mode.toUpperCase()}${Date.now()}`,file=path.join(server.dir,room+'.json');
  const choicePage=wearer||finisher;
  for(const page of [finisher,...(wearer?[wearer]:[])])page.on('websocket',socket=>{
   for(const direction of ['framesent','framereceived'])socket.on(direction,({payload})=>{
    let packet;try{packet=JSON.parse(String(payload))}catch(_){return}
    if(packet.type==='TURN_COMMAND'&&packet.data?.op==='PASS'||packet.type.startsWith('MECHANICS_COMMAND')&&
       (packet.data?.op==='TEMPORAL_SHIFT_1061'||packet.data?.result?.shift))wire.push({direction,...packet});
   });
  });
  if(wearer){
   await fs.writeFile(file,JSON.stringify({room,state}));
   await join(finisher,room,'Aldric');await join(wearer,room,'Vaelis');
   await finisher.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  }
  const before=await view(finisher),overlay=choicePage.locator('#reactionOverlay');
  expect(before).toMatchObject({round:1,phase:'Hero Phase',weapon:'EQ074',aldric:[0,0,3],passed:false,enemyHp:20,used:null});
  await expect(overlay).toBeHidden();
  await finisher.locator('#pass32521').click();
  await expect(overlay.getByRole('heading',{name:'Temporal Shift'})).toBeVisible();
  await expect(overlay.getByText(/Aldric.*finished their turn/)).toBeVisible();
  if(wearer)await expect(finisher.locator('#reactionOverlay')).toBeHidden();
  const end=await view(choicePage);
  expect(end).toMatchObject({aldric:[0,0,3],passed:true,enemyHp:20,used:null});
  await overlay.getByRole('button',{name:mode==='move'?`Move to ${destination}`:'Basic Attack: Temporal Raider',exact:true}).click();
  await expect.poll(async()=>(await view(choicePage)).used?.choice).toBe(mode);
  const after=await view(choicePage);
  expect(after).toMatchObject({round:1,phase:'Hero Phase',weapon:'EQ074',aldric:[mode==='move'?1:0,0,3],
   vaelis:end.vaelis,passed:true,used:{targetHero:'Aldric',choice:mode}});
  if(mode==='move')expect(after.enemyHp).toBe(20);else expect(after.enemyHp).toBeLessThan(20);
  await expect(overlay).toBeHidden();
  if(wearer){
   expect(wire.find(row=>row.direction==='framesent'&&row.type==='TURN_COMMAND')?.data.hero).toBe('Aldric');
   const command=wire.find(row=>row.direction==='framesent'&&row.data?.op==='TEMPORAL_SHIFT_1061');
   expect(command?.data).toMatchObject({hero:'Vaelis',targetHero:'Aldric',choice:mode});
   expect(wire.find(row=>row.type==='MECHANICS_COMMAND_ACK'&&row.data.id===command.data.id)?.data.result.shift).toEqual(after.used);
   await expect.poll(()=>view(finisher)).toEqual(after);
   expect(snapshot(JSON.parse(await fs.readFile(file,'utf8')).state.game)).toEqual(after);
   await open(wearer);await join(wearer,room,'Vaelis');
  }else await finisher.evaluate(()=>{applySerializedGameState(serializableGameState());render()});
  await expect.poll(()=>view(choicePage)).toEqual(after);
  await info.attach('eq074-temporal-shift',{contentType:'application/json',body:JSON.stringify({end,after,wire})});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});
