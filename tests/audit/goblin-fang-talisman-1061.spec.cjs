'use strict';
const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises');
const net=require('node:net');
const os=require('node:os');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {once}=require('node:events');

let server;
test.beforeAll(async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-goblin-fang-talisman-'));
 const listener=net.createServer().listen(0,'127.0.0.1');
 await once(listener,'listening');
 const {port}=listener.address();
 await new Promise(resolve=>listener.close(resolve));
 const url=`http://127.0.0.1:${port}/`;
 const child=spawn(process.execPath,['--preserve-symlinks','server.js'],{cwd:path.resolve(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let log='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',chunk=>{log=(log+chunk).slice(-5000)});
 server={dir,url,child};
 await expect.poll(async()=>{
  if(child.exitCode!==null)throw Error(log);
  try{return (await fetch(url+'health')).ok}catch{return false}
 },{timeout:15000}).toBe(true);
});
test.afterAll(async()=>{
 if(!server)return;
 const {child,dir}=server;
 if(child.exitCode===null&&child.signalCode===null){const done=once(child,'exit');child.kill('SIGTERM');await done;}
 await fs.rm(dir,{recursive:true,force:true});
});

async function open(page){
 const choices=[];
 page.on('dialog',async dialog=>{
  const line=dialog.message().split(/\r?\n|\\n/).find(row=>choices[0]&&row.includes(choices[0]));
  const index=line?.match(/^\s*(\d+)\./)?.[1];
  if(dialog.type()==='prompt'&&index){choices.shift();return dialog.accept(index);}
  return dialog.dismiss();
 });
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascEnemyWorld1074.trophyHunter);
 return choices;
}
async function arena(page,{room=false}={}){
 return page.evaluate(({room})=>{
  init('Q003',room?['Aldric','Lyra']:['Aldric']);
  lobbySetMultiplayerControls('local','TALISMANFIXTURE','Aldric');lobbyClose();
  Object.assign(g,{activeHero:'Aldric',turnHero:'Aldric',round:2,phase:'Hero Phase',actions:3,adventureLog:[],
   hero:{x:0,y:0},heroHand:[],heroDeck:[],heroDiscard:[],lyraHand:[],lyraDeck:[],lyraDiscard:[],conditions:[],gold:40});
  g.campaign.instanceId32537='trophy-hunter-native';
  const stock=g.equipmentDecks.Uncommon;
  if(stock.filter(id=>id==='EQ101').length!==1)throw Error('Expected one physical Talisman.');
  stock.splice(stock.indexOf('EQ101'),1);
  addInventoryItem('Aldric','EQ101','equipment',1);
  const carried=g.inventory.Aldric.find(row=>row.id==='EQ101');
  equipInventoryItem('Aldric',carried.key,carried.instanceId);
  if(!ascEnemyWorld1074.goblinFangTalisman(g,'Aldric'))throw Error('The physical Talisman did not equip.');
  const token='trophy-hunter-first-encounter';
  g.activeEncounter320={id:'EN001',name:'Goblin Roadblock',token,severity:1,origin:{x:0,y:0}};
  const enemy=(id,name)=>({...encounterEnemy320(id),name,hp:1,max:1,maxHp:1,armor:0,encounterToken:token});
  Object.assign(g.tiles['0,0'],{edges:room?{}:{E:1},enc:false,revealResolved:true,visited:true,
   enemies:room?[enemy('E001','First Raider'),enemy('E003','Second Spearman'),enemy('E020','Goblin-named Wolf')]:[enemy('E001','First Raider')]});
  if(!room){
   const clearing=structuredClone(LOCS.find(tile=>tile.id==='L003'));
   g.tiles['1,0']={...clearing,edges:{W:1},enc:true,revealResolved:true,revealed:true,visited:false,enemies:[]};
   const roadblock=ENCS.find(card=>card.id==='EN001');
   g.encDeck=[{...structuredClone(roadblock),fixedSeverity:1}];g.encDiscard=[];
   g.forceNextEncounterSeverity320=1;
  }
  if(room){
   g.adventureStarted32723=true;
   g.roomAuthority3300={version:'3.36.21',round:2,phase:'Hero Phase',turnHero:'Aldric',started:{Aldric:true,Lyra:false},
    actions:{Aldric:3,Lyra:0},startSeqByHero:{Aldric:1,Lyra:0},passed:{Aldric:false,Lyra:false},activationSeq:1,seq:4};
  }
  render();
  return serializableGameState();
 },{room});
}
function view(){
 return {gold:g.gold,accessories:g.equipped.Aldric.Accessory,
  deckCopies:g.equipmentDecks.Uncommon.filter(id=>id==='EQ101').length,
  encounter:g.activeEncounter320?.token,enemies:Object.values(g.tiles).flatMap(tile=>tile.enemies||[]).map(en=>en.name),
  defeats:Object.values(g.trophyHunter1061?.defeats||{}),
  awards:g.adventureLog.filter(line=>String(line).includes('Goblin Fang Talisman — Trophy Hunter: +5 Gold.')).length};
}
async function attack(page,choices,target){
 if(target)choices.push(target);
 const button=page.locator('#attack');
 await expect(button).toBeEnabled();
 await button.click();
}
async function join(page,room,hero){
 await page.evaluate(({room,hero})=>{
  lobbySetMultiplayerControls('remote',room,hero);mpFreshNewGame32529=false;mpConnect();
 },{room,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}

test('EQ101 solo pays once on the original Goblin and again on the next actual Travel Encounter',async({page})=>{
 const choices=await open(page);await arena(page);
 const original=await page.evaluate(view);
 await attack(page,choices);
 await expect.poll(()=>page.evaluate(view)).toMatchObject({gold:45,enemies:[],defeats:[{hero:'Aldric'}],awards:1});
 await page.locator('#board .tile[data-key="1,0"] .tname').click();
 await page.waitForFunction(()=>pEnc?.card?.id==='EN001');
 await page.locator('#resolveEnc').click();
 await expect.poll(()=>page.evaluate(view)).toMatchObject({enemies:['Goblin Raider']});
 expect((await page.evaluate(view)).encounter).not.toBe(original.encounter);
 // Keep the live spawned Enemy and its Encounter receipt. Set up the final hit within the remaining Action.
 await page.evaluate(()=>{g.tiles['1,0'].enemies[0].hp=1;render();});
 await attack(page,choices);
 // EN001 has its own 15 Gold reward in addition to the Talisman's 5 Gold.
 await expect.poll(()=>page.evaluate(view)).toMatchObject({gold:65,enemies:[],defeats:[{hero:'Aldric'},{hero:'Aldric'}],awards:2});
});

test('EQ101 authenticated Goblin defeat pays only the equipped owner’s first award and preserves Gold through rejoin',async({browser})=>{
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 try{
  const [choices]=await Promise.all([open(owner),open(peer)]);
  const state=await arena(owner,{room:true}),room=`TROPHYHUNTER${Date.now()}`;
  state.adventureStarted32723=true;
  await fs.writeFile(path.join(server.dir,`${room}.json`),JSON.stringify({room,state}));
  await join(owner,room,'Aldric');await join(peer,room,'Lyra');
  await attack(owner,choices,'Goblin-named Wolf');
  await expect.poll(()=>peer.evaluate(view)).toMatchObject({gold:40,enemies:['First Raider','Second Spearman'],defeats:[]});
  await attack(owner,choices,'First Raider');
  await expect.poll(()=>peer.evaluate(view)).toMatchObject({gold:45,enemies:['Second Spearman'],defeats:[{hero:'Aldric'}]});
  const first=await peer.evaluate(view);
  await owner.reload({waitUntil:'domcontentloaded'});
  await owner.waitForFunction(()=>window.ascEnemyRuntime1074?.ready());
  await join(owner,room,'Aldric');
  await expect.poll(()=>owner.evaluate(view)).toEqual(first);
  await owner.evaluate(()=>{if(ascRoomTurn33618.state()?.turnHero!=='Aldric')ascRoomTurn33618.claim()});
  await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  await attack(owner,choices);
  await expect.poll(()=>peer.evaluate(view)).toMatchObject({gold:45,enemies:[],deckCopies:0,accessories:['EQ101'],defeats:first.defeats});
  const persisted=JSON.parse(await fs.readFile(path.join(server.dir,`${room}.json`),'utf8')).state.game;
  expect(persisted.gold).toBe(45);
  expect(Object.values(persisted.trophyHunter1061.defeats)).toEqual(first.defeats);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()));}
});
