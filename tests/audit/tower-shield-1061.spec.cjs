'use strict';
const {test,expect}=require('@playwright/test');
const fs=require('node:fs'),net=require('node:net'),os=require('node:os'),path=require('node:path');
const {spawn}=require('node:child_process'),{once}=require('node:events');
let server;
test.beforeAll(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-native-tower-'));
 const listener=net.createServer().listen(0,'127.0.0.1');await once(listener,'listening');
 const port=listener.address().port,url=`http://127.0.0.1:${port}/`;
 await new Promise(resolve=>listener.close(resolve));
 const child=spawn(process.execPath,['server.js'],{cwd:path.join(__dirname,'../..'),env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let log='';for(const stream of [child.stdout,child.stderr])stream.on('data',data=>{log=(log+data).slice(-10000)});
 server={dir,url,child};
 await expect.poll(async()=>{if(child.exitCode!==null)throw Error(log);try{return(await fetch(url+'health')).ok}catch{return false}},{timeout:15000}).toBe(true);
});
test.afterAll(async()=>{
 if(!server)return;
 const {child,dir}=server;
 if(child.exitCode===null&&child.signalCode===null){const ended=once(child,'exit');child.kill('SIGTERM');await ended}
 fs.rmSync(dir,{recursive:true,force:true});
});
async function open(page){await page.goto(server.url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>ascTowerShield1061&&ascEnemyRuntime1074.ready()&&ascRoomTurn33618)}
function fixture({online,difficult,actions=3,shortcut=false}){
 closeInventory();init('Q003',online?['Aldric','Lyra']:['Aldric']);
 const fields={terrain:'Forest',can:['Forest','Road'],traits:['Outdoor','Forest'],edges:{E:1,W:1},enemies:[],visited:true,revealResolved:true,revealed:true,enc:false,searchLimit:1};
 g.tiles={'0,0':{id:'L001',name:'Forest Path',...structuredClone(fields)},'1,0':{id:'L002',name:'Dense Woods',...structuredClone(fields)},'2,0':{id:'L003',name:'Woodland Clearing',...structuredClone(fields)}};
 if(difficult)g.tiles['0,0'].traits.push('Difficult Terrain');
 g.hero={x:0,y:0};g.actions=actions;g.phase='Hero Phase';g.activeHero=g.turnHero='Aldric';g.round=5;
 g.equipped.Aldric.Shield='EQ079';
 if(online)Object.assign(g.lyra,{x:0,y:0,actions:0});
 if(shortcut)ascSearchShortcut1061.grant(g,'Aldric');
 if(!online){lobbySetMultiplayerControls('local','LOCAL-TOWER-SHIELD','Aldric');lobbyClose();render()}
 const state=serializableGameState();state.adventureStarted32723=state.game.adventureStarted32723=true;
 if(online)state.game.roomAuthority3300={version:'3.36.21',round:5,phase:'Hero Phase',turnHero:'Aldric',
  started:{Aldric:true,Lyra:false},actions:{Aldric:actions,Lyra:0},startSeqByHero:{Aldric:1,Lyra:0},passed:{Aldric:false,Lyra:false},activationSeq:1,seq:4};
 return state;
}
function inspect(game=g){return {x:game.hero.x,actions:game.roomAuthority3300?.actions?.Aldric??game.actions,
 prepared:!!game.difficultPrepared,used:!!game.towerShieldMoves1061?.Aldric};}
const tile=(page,x)=>page.locator(`.tile[data-key="${x},0"] .tname`);
async function move(owner,x){await tile(owner,x).click()}
async function join(page,code,hero){
 await page.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpFreshNewGame32529=false;mpConnect()},{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}

test('Solo Tower Shield Bulky charges the first ordinary or granted Move Action and the Difficult Terrain preparation',async({page})=>{
 test.setTimeout(35000);await open(page);
 await page.evaluate(fixture,{online:false,difficult:false});
 const armor=await page.evaluate(()=>{const equipped=equipmentArmor('Aldric');g.equipped.Aldric.Shield=null;const without=equipmentArmor('Aldric');g.equipped.Aldric.Shield='EQ079';return equipped-without});
 expect(armor).toBe(3);
 await move(page,1);await expect.poll(()=>page.evaluate(inspect)).toEqual({x:1,actions:1,prepared:false,used:true});
 await move(page,2);await expect.poll(()=>page.evaluate(inspect)).toMatchObject({x:2,used:true});
 await page.evaluate(fixture,{online:false,difficult:true});
 await move(page,1);await expect.poll(()=>page.evaluate(inspect)).toEqual({x:0,actions:1,prepared:true,used:true});
 await move(page,1);await expect.poll(()=>page.evaluate(inspect)).toMatchObject({x:1,prepared:false,used:true});
 await page.evaluate(fixture,{online:false,difficult:true,actions:2});
 await move(page,1);await expect.poll(()=>page.evaluate(inspect)).toEqual({x:0,actions:2,prepared:false,used:false});
 await page.evaluate(fixture,{online:false,difficult:false,shortcut:true});
 await move(page,1);await expect.poll(()=>page.evaluate(inspect)).toEqual({x:1,actions:2,prepared:false,used:true});
 await move(page,2);await expect.poll(()=>page.evaluate(inspect)).toEqual({x:2,actions:1,prepared:false,used:true});
});

for(const difficult of [false,true])test(`Room Tower Shield Bulky ${difficult?'pays on Difficult Terrain preparation':'charges once on a paid Move'} and survives reconnect`,async({browser})=>{
 test.setTimeout(55000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try{
  const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));await Promise.all([open(owner),open(peer)]);
  const state=await owner.evaluate(fixture,{online:true,difficult}), code=`TOWERSHIELD${Date.now()}`,file=path.join(server.dir,`${code}.json`);
  fs.writeFileSync(file,JSON.stringify({room:code,state}));await join(owner,code,'Aldric');await join(peer,code,'Lyra');
  await expect.poll(()=>owner.evaluate(()=>ascRoomTurn33618.state()?.turnHero)).toBe('Aldric');
  await move(owner,1);
  const first={x:difficult?0:1,actions:1,prepared:difficult,used:true};
  await expect.poll(()=>peer.evaluate(inspect)).toEqual(first);
  await open(owner);await join(owner,code,'Aldric');
  await expect.poll(()=>owner.evaluate(inspect)).toEqual(first);
  if((await owner.evaluate(()=>ascRoomTurn33618.state()?.turnHero))!=='Aldric')await owner.evaluate(()=>ascRoomTurn33618.claim());
  await expect.poll(()=>owner.evaluate(()=>ascRoomTurn33618.state()?.turnHero)).toBe('Aldric');
  const frames=[];owner.on('websocket',socket=>socket.on('framereceived',frame=>{
   try{const packet=JSON.parse(String(frame.payload));if(/(?:HERO|TURN)_COMMAND_REJECTED/.test(packet.type))frames.push(packet.data.reason)}catch(_){}
  }));
  await move(owner,difficult?1:2);
  await expect.poll(()=>peer.evaluate(inspect)).toEqual({x:difficult?1:2,actions:0,prepared:false,used:true}).catch(async error=>{
   const state=await owner.evaluate(()=>({turn:ascRoomTurn33618.state(),at:g.hero,actions:g.actions,log:g.adventureLog?.slice(0,12)}));
   throw new Error(`${error.message}\nOwner: ${JSON.stringify(state)}\nRejections: ${JSON.stringify(frames)}`);
  });
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

test('The native Buried Step prompt shows the extra Action and charges the moved Tower Shield wearer',async({browser})=>{
 test.setTimeout(90000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try{
  const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));await Promise.all([open(owner),open(peer)]);
  const state=await owner.evaluate(fixture,{online:true,difficult:false});
  const staged=await owner.evaluate(state=>{
   const g=state.game;
   Object.assign(g.tiles['0,0'],{id:'L219',name:'Sunken Ziggurat',visited:false});
   g.lyra.x=1;g.lyra.actions=3;g.equipped.Aldric.Shield=null;g.equipped.Lyra.Shield='EQ079';
   Object.assign(g.roomAuthority3300.actions,{Lyra:3});Object.assign(g.roomAuthority3300.started,{Lyra:true});g.roomAuthority3300.passed.Lyra=true;
   ascStatusRules33627.heroStart(g,'Aldric');
   if(!ascFirstVisit1061.entry(g,'0,0','Aldric'))throw Error('Expected the normal Buried Step First Visit offer.');
   return state;
  },state);
  const code=`TOWERBURIEDSTEP${Date.now()}`,file=path.join(server.dir,`${code}.json`);
  fs.writeFileSync(file,JSON.stringify({room:code,state:staged}));await join(owner,code,'Aldric');await join(peer,code,'Lyra');
  const visit=owner.locator('#firstVisitDialog1061');
  await expect(visit.getByRole('heading',{name:'Buried Step'})).toBeVisible();
  await visit.getByRole('button',{name:/Choose a printed effect/}).click();
  await visit.getByRole('button',{name:'Lyra moves here (pays 1 extra Action)',exact:true}).click();
  await visit.getByRole('button',{name:'Confirm selection',exact:true}).click();
  for(const page of [owner,peer])await expect.poll(()=>page.evaluate(()=>({from:g.hero.x,to:g.lyra.x,
   actor:g.roomAuthority3300.actions.Aldric,ally:g.roomAuthority3300.actions.Lyra,
   count:ascStatusRules33627.moveActionsUsed(g,'Lyra','Aldric')}))).toEqual({from:0,to:0,actor:2,ally:2,count:1});
  const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  expect(saved.towerShieldMoves1061['Lyra@Aldric']).toBeTruthy();
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});
