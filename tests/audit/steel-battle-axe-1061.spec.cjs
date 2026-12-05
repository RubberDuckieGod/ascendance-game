'use strict';
const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises');
const net=require('node:net');
const os=require('node:os');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {once}=require('node:events');

const names=['First Spearman','Other Spearman'];
let server;
test.beforeAll(async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-steel-battle-axe-'));
 const listener=net.createServer().listen(0,'127.0.0.1');
 await once(listener,'listening');
 const {port}=listener.address();
 await new Promise(resolve=>listener.close(resolve));
 const url=`http://127.0.0.1:${port}/`;
 const child=spawn(process.execPath,['--preserve-symlinks','server.js'],{cwd:path.resolve(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let log='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',chunk=>{log=(log+chunk).slice(-10000)});
 server={url,dir,child};
 await expect.poll(async()=>{
  if(child.exitCode!==null)throw Error(log);
  try{return (await fetch(url+'health')).ok}catch{return false}
 },{timeout:15000}).toBe(true);
});
test.afterAll(async()=>{
 if(!server)return;
 const {child,dir}=server;
 if(child.exitCode===null&&child.signalCode===null){
  const done=once(child,'exit');child.kill('SIGTERM');await done;
 }
 await fs.rm(dir,{recursive:true,force:true});
});

async function open(page){
 const choices=[];
 page.on('dialog',async dialog=>{
  const target=choices[0],message=dialog.message();
  const line=target&&message.split(/\r?\n|\\n/).find(row=>row.includes(target));
  const index=line?.match(/^\s*(\d+)\./)?.[1];
  if(dialog.type()==='prompt'&&index){choices.shift();return dialog.accept(index);}
  return dialog.dismiss();
 });
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascEnemyWorld1074.steelBattleAxeField);
 return choices;
}
async function seed(page,{room=false,travel=false}={}){
 return page.evaluate(({room,travel,names})=>{
  init('Q003',room?['Aldric','Lyra']:['Aldric']);
  lobbySetMultiplayerControls('local','STEELBATTLEAXEFIXTURE','Aldric');lobbyClose();
  g.campaign.instanceId32537='steel-battle-axe-native';
  g.activeHero=g.turnHero='Aldric';g.round=2;g.phase='Hero Phase';g.actions=3;g.adventureLog=[];g.hero={x:0,y:0};
  g.heroHand=[];g.heroDeck=[];g.heroDiscard=[];g.lyraHand=[];g.lyraDeck=[];g.lyraDiscard=[];
  g.conditions=[];
  const origin=g.tiles['0,0'];
  Object.assign(origin,{edges:travel?{E:1}:{},enc:false,revealResolved:true,visited:true,enemies:[]});
  Object.assign(g.campaign,{downtime:true,day:2,lastQuestOutcome:{quest:'Q003',day:1,outcome:'Completed'},
   professionMastery3280:{Blacksmithing:2},afterQuestExplore32920:{active:false}});
  addInventoryItem('Aldric','LT039','loot',2);addInventoryItem('Aldric','LT043','loot',1);
  g.gold=32;
  if(ascDowntimeRules33622.act(g,'Aldric','Craft').error)throw Error('Missing actual Forge Craft activity.');
  if(g.equipmentDecks.Uncommon.filter(id=>id==='EQ015').length!==1)throw Error('Missing the single printed Steel Battle Axe.');
  const crafted=ascDowntimeRules33622.craft(g,'Aldric','CR011');
  if(crafted.error||g.gold!==0||g.equipmentDecks.Uncommon.includes('EQ015'))throw Error(crafted.error||'Steel Battle Axe did not transfer from the Uncommon deck.');
  const item=g.inventory.Aldric.find(row=>row.id==='EQ015');
  equipInventoryItem('Aldric',item.key,item.instanceId);
  if(!ascEnemyWorld1074.steelBattleAxe(g,'Aldric'))throw Error('The crafted Weapon did not equip.');
  g.campaign.downtime=false;delete g.campaign.lastQuestOutcome;
  const token='steel-battle-axe-first-encounter';
  g.activeEncounter320={id:'EN001',name:'Goblin Roadblock',token,severity:1,origin:{x:0,y:0}};
  const enemy=(name,hp)=>({...encounterEnemy320('E003'),name,hp,max:hp,maxHp:hp,armor:2,encounterToken:token});
  origin.enemies=travel?[enemy(names[0],2)]:names.map(name=>enemy(name,22));
  if(travel){
   const clearing=structuredClone(LOCS.find(tile=>tile.id==='L003'));
   g.tiles['1,0']={...clearing,edges:{W:1},enc:true,revealResolved:true,revealed:true,visited:false,enemies:[]};
   const roadblock=ENCS.find(card=>card.id==='EN001');
   g.encDeck=[{...structuredClone(roadblock),fixedSeverity:1}];g.encDiscard=[];
   g.forceNextEncounterSeverity320=1;
  }
  render();
  if(!room)return;
  g.adventureStarted32723=true;
  g.roomAuthority3300={version:'3.36.21',round:2,phase:'Hero Phase',turnHero:'Aldric',started:{Aldric:true,Lyra:false},
   actions:{Aldric:3,Lyra:0},startSeqByHero:{Aldric:1,Lyra:0},passed:{Aldric:false,Lyra:false},activationSeq:1,seq:4};
  const state=serializableGameState();state.adventureStarted32723=true;return state;
 },{room,travel,names});
}
function view(){
 const enemies=Object.values(g.tiles).flatMap(tile=>tile.enemies||[]);
 return {round:g.round,actions:g.actions,weapon:g.equipped.Aldric.Weapon,encounter:g.activeEncounter320?.token,
  uses:g.steelBattleAxe1061?.uses,
  enemies:Object.fromEntries(enemies.map(enemy=>[enemy.name,{hp:enemy.hp,armor:effArmor(enemy),baseArmor:enemy.armor}]))};
}
async function join(page,room,hero){
 await page.evaluate(({room,hero})=>{
  lobbySetMultiplayerControls('remote',room,hero);mpFreshNewGame32529=false;mpConnect();
 },{room,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}
async function basic(page,choices,target){
 if(target)choices.push(target);
 const button=page.locator('#attack');
 await expect(button).toBeEnabled();
 await button.click();
}
test('Steel Battle Axe spends a lethal first strike and sunders a fresh enemy from a real Travel Encounter in solo',async({page})=>{
 const choices=await open(page);await seed(page,{travel:true});
 const before=await page.evaluate(view);
 expect(before.enemies[names[0]]).toMatchObject({hp:2,armor:2,baseArmor:2});
 await basic(page,choices);
 await expect.poll(async()=>(await page.evaluate(view)).enemies).toEqual({});
 const defeated=await page.evaluate(view);
 expect(Object.values(defeated.uses)).toMatchObject([{hero:'Aldric',applied:false}]);
 await page.locator('#board .tile[data-key="1,0"] .tname').click();
 await page.waitForFunction(()=>pEnc?.card?.id==='EN001');
 await page.locator('#resolveEnc').click();
 await expect.poll(()=>page.evaluate(view)).toMatchObject({actions:1,enemies:{'Goblin Raider':{armor:1,baseArmor:1}}});
 expect((await page.evaluate(view)).encounter).not.toBe(before.encounter);
 await basic(page,choices);
 await expect.poll(()=>page.evaluate(view)).toMatchObject({actions:0,enemies:{'Goblin Raider':{armor:0,baseArmor:1}}});
 const fresh=await page.evaluate(view);
 expect(Object.values(fresh.uses)).toMatchObject([{hero:'Aldric',applied:false},{hero:'Aldric',applied:true}]);
});

test('Steel Battle Axe changes Armor on exactly the first damaged enemy in multiplayer, across attacks and owner rejoin',async({browser},info)=>{
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 try{
  const [choices]=await Promise.all([open(owner),open(peer)]);
  const state=await seed(owner,{room:true}),room='STEELBATTLEAXE'+Date.now();
  await fs.writeFile(path.join(server.dir,room+'.json'),JSON.stringify({room,state}));
  await join(owner,room,'Aldric');await join(peer,room,'Lyra');
  const before=await peer.evaluate(view);
  expect(before.enemies).toMatchObject({[names[0]]:{hp:22,armor:2,baseArmor:2},[names[1]]:{hp:22,armor:2,baseArmor:2}});

  await basic(owner,choices,names[0]);
  await expect.poll(()=>peer.evaluate(view)).toMatchObject({actions:2,
   enemies:{[names[0]]:{armor:1,baseArmor:2},[names[1]]:{hp:22,armor:2,baseArmor:2}}});
  const first=await peer.evaluate(view),firstDamage=22-first.enemies[names[0]].hp;
  expect(firstDamage).toBeGreaterThan(0);
  expect(Object.values(first.uses)).toMatchObject([{hero:'Aldric',applied:true}]);

  await owner.reload({waitUntil:'domcontentloaded'});
  await owner.waitForFunction(()=>window.ascEnemyRuntime1074?.ready());
  await join(owner,room,'Aldric');
  await expect.poll(async()=>(await owner.evaluate(view)).uses).toEqual(first.uses);
  await owner.evaluate(()=>{if(ascRoomTurn33618.state()?.turnHero!=='Aldric')ascRoomTurn33618.claim()});
  await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  await basic(owner,choices,names[0]);
  await expect.poll(()=>peer.evaluate(view)).toMatchObject({actions:1,
   enemies:{[names[0]]:{hp:22-2*firstDamage-1,armor:1,baseArmor:2},[names[1]]:{hp:22,armor:2,baseArmor:2}}});

  await basic(owner,choices,names[1]);
  await expect.poll(()=>peer.evaluate(view)).toMatchObject({actions:0,
   enemies:{[names[0]]:{hp:22-2*firstDamage-1,armor:1,baseArmor:2},[names[1]]:{hp:22-firstDamage,armor:2,baseArmor:2}}});
  expect((await peer.evaluate(view)).uses).toEqual(first.uses);
 }catch(error){
  const snapshot=await peer.evaluate(()=>({log:g.adventureLog.slice(0,20),phase:g.phase,round:g.round,turn:g.roomAuthority3300,
   axe:g.steelBattleAxe1061,tiles:Object.values(g.tiles).map(tile=>(tile.enemies||[]).map(enemy=>({name:enemy.name,hp:enemy.hp,armor:enemy.armor,effective:effArmor(enemy)})))})).catch(()=>null);
  await info.attach('Sundering Blow diagnostics',{contentType:'application/json',body:JSON.stringify(snapshot)});
  throw error;
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});
