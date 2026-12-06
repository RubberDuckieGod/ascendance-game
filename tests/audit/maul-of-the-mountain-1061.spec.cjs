'use strict';
const {test,expect}=require('@playwright/test');
const fs=require('node:fs'),net=require('node:net'),os=require('node:os'),path=require('node:path');
const {spawn}=require('node:child_process'),{once}=require('node:events');
let server;
test.beforeAll(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-native-earthbreaker-'));
 const listener=net.createServer().listen(0,'127.0.0.1');await once(listener,'listening');
 const port=listener.address().port,url=`http://127.0.0.1:${port}/`;
 await new Promise(resolve=>listener.close(resolve));
 const child=spawn(process.execPath,['server.js'],{cwd:path.join(__dirname,'../..'),env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let log='';for(const stream of [child.stdout,child.stderr])stream.on('data',data=>{log=(log+data).slice(-10000)});
 server={dir,url,child,log:()=>log};
 await expect.poll(async()=>{if(child.exitCode!==null)throw Error(log);try{return(await fetch(url+'health')).ok}catch{return false}},{timeout:15000}).toBe(true);
});
test.afterEach(async({},info)=>{if(info.status!=='passed'&&server){const artifact=info.outputPath('server.log');fs.writeFileSync(artifact,server.log());await info.attach('server-log',{path:artifact,contentType:'text/plain'});}});
test.afterAll(async()=>{
 if(!server)return;
 const {child,dir}=server;
 if(child.exitCode===null&&child.signalCode===null){const ended=once(child,'exit');child.kill('SIGTERM');await ended}
 fs.rmSync(dir,{recursive:true,force:true});
});

async function open(page){
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascMaulOfTheMountain1061);
}
function arena({online=false,blocked=false,ember=false,etched=false}={}){
 init('Q003',online?['Aldric','Lyra']:['Aldric']);
 lobbySetMultiplayerControls('local','EARTHBREAKER-FIXTURE','Aldric');lobbyClose();
 Object.assign(g.campaign,{instanceId32537:'maul-native',downtime:false});
 Object.assign(g,{activeHero:'Aldric',round:1,phase:'Hero Phase',actions:online?1:3});
 const origin=g.tiles['0,0'];
 const bear=encounterEnemy320('E025');
 const road=structuredClone(LOCS.find(tile=>tile.id==='L001'));
 Object.assign(origin,{edges:{E:1},enc:false,visited:true,firstVisitTriggered:true,revealed:true,revealResolved:true,enemies:[bear]});
 Object.assign(road,{edges:{W:1},enc:false,visited:true,revealed:true,revealResolved:true,enemies:[],sealed:blocked});
 g.tiles['1,0']=road;
 const rare=g.equipmentDecks.Rare,index=rare.indexOf('EQ023');
 if(index<0)throw Error('Expected one physical Maul of the Mountain.');
 rare.splice(index,1);
 g.equipped.Aldric={Weapon:'EQ023',Armor:null,Shield:null,Offhand:null,Accessory:[]};
 if(etched){
  origin.enemies=[];
  origin.facilities=['Enchanting Table'];
  Object.assign(g.campaign,{downtime:true,day:2,lastQuestOutcome:{quest:'Q003',day:1,outcome:'Completed'},
   professionMastery3280:{Enchanting:4},afterQuestExplore32920:{active:false}});
  g.gold=50;
  for(const [id,qty] of [['LT069',2],['LT064',1]]){
   for(let copy=0;copy<qty;copy++){
    const stock=g.lootDeck.indexOf(id);
    if(stock<0)throw Error(`Missing physical etching ingredient ${id}.`);
    g.lootDeck.splice(stock,1);
   }
   addInventoryItem('Aldric',id,'loot',qty);
  }
  if(ascDowntimeRules33622.act(g,'Aldric','Craft').error)throw Error('Expected an actual Craft activity.');
  const {targets}=ascDowntimeRules33622.craftState(g,'Aldric','CR183');
  const order=ascDowntimeRules33622.craft(g,'Aldric','CR183',{targetReference:targets.find(target=>target.slot==='Weapon')?.reference});
  if(order.error)throw Error(order.error);
  origin.enemies=[bear];
  g.campaign.downtime=false;
  delete g.campaign.lastQuestOutcome;
 }
 if(ember){
  const index=g.lootDeck.indexOf('LT147');
  if(index<0)throw Error('Expected one physical Dragonfire Ember.');
  g.lootDeck.splice(index,1);addInventoryItem('Aldric','LT147','loot',1);
 }
 g.hero={x:0,y:0};
 if(online){
  g.adventureStarted32723=true;
  g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:'Aldric',started:{Aldric:true,Lyra:false},
   actions:{Aldric:1,Lyra:0},startSeqByHero:{Aldric:1,Lyra:0},passed:{Aldric:false,Lyra:false},activationSeq:1,seq:4};
  return {...serializableGameState(),adventureStarted32723:true};
 }
 render();
}
async function join(page,code,hero){
 await page.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpFreshNewGame32529=false;mpConnect()},{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1',null,{timeout:17000});
}
function observe(game=g){
 const bear=Object.entries(game.tiles).flatMap(([key,tile])=>(tile.enemies||[]).map(enemy=>({key,enemy}))).find(row=>row.enemy.name==='Cave Bear');
 return {hp:bear?.enemy.hp||0,location:bear?.key||null,actions:game.actions};
}
const menu=page=>page.getByRole('group',{name:'Earthbreaker choice'});

test('EQ023 native Decline preserves damage, and Push moves the same surviving Enemy without another Action',async({page})=>{
 test.setTimeout(45000);
 await open(page);await page.evaluate(arena,{});
 expect(await page.evaluate(observe)).toEqual({hp:18,location:'0,0',actions:3});
 await page.locator('#attack').click();
 await expect(menu(page).getByRole('button',{name:'Push to Forest Path'})).toBeVisible();
 await menu(page).getByRole('button',{name:'Decline Push'}).click();
 expect(await page.evaluate(observe)).toEqual({hp:14,location:'0,0',actions:2});
 await page.locator('#attack').click();
 await menu(page).getByRole('button',{name:'Push to Forest Path'}).click();
 expect(await page.evaluate(observe)).toEqual({hp:10,location:'1,0',actions:1});
 await expect(menu(page)).toBeHidden();
});

test('EQ023 native Heavy Impact automatically adds one damage when the only exit is sealed',async({page})=>{
 await open(page);await page.evaluate(arena,{blocked:true});
 await page.locator('#attack').click();
 await expect.poll(()=>page.evaluate(observe)).toEqual({hp:13,location:'0,0',actions:2});
 await expect(menu(page)).toBeHidden();
 await expect.poll(()=>page.evaluate(()=>g.adventureLog.some(line=>line.includes('Heavy Impact')))).toBe(true);
});

test('EQ023 Heavy Impact and the carried LT147 each add one point while the relic remains held',async({page})=>{
 await open(page);await page.evaluate(arena,{blocked:true,ember:true});
 await page.locator('#attack').click();
 await expect.poll(()=>page.evaluate(observe)).toEqual({hp:12,location:'0,0',actions:2});
 const first=await page.evaluate(()=>g.dragonfireEmber1061);
 expect(first.Aldric.round).toBe(1);
 await page.locator('#attack').click();
 await expect.poll(()=>page.evaluate(observe)).toEqual({hp:7,location:'0,0',actions:1});
 expect(await page.evaluate(()=>g.dragonfireEmber1061)).toEqual(first);
 expect(await page.evaluate(()=>g.inventory.Aldric.find(row=>row.id==='LT147').qty)).toBe(1);
});

test('EQ023 authenticated etched Heavy Impact and Ember share one final Action',async({browser})=>{
 const [owner,peer]=await Promise.all([browser.newPage(),browser.newPage()]);
 const room='ETCHEDMAUL'+Date.now(),file=path.join(server.dir,room+'.json');
 try{
  await Promise.all([open(owner),open(peer)]);
  const state=await owner.evaluate(arena,{online:true,blocked:true,ember:true,etched:true});
  fs.writeFileSync(file,JSON.stringify({room,state}));
  await join(owner,room,'Aldric');await join(peer,room,'Lyra');
  await owner.locator('#attack').click();
  const after={hp:11,location:'0,0',actions:0};
  await expect.poll(()=>peer.evaluate(observe)).toEqual(after);
  const canonical=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  expect(observe(canonical)).toEqual(after);
  expect(canonical.equippedInstances1061.Aldric.Weapon.attachment.id).toBe('CR183');
  expect(canonical.dragonfireEmber1061.Aldric.round).toBe(1);
  await expect(menu(owner)).toBeHidden();
 }finally{await Promise.allSettled([owner.close(),peer.close()]);}
});

test('EQ023 authenticated last-Action native Push remains owner-only and resumes after reload',async({browser})=>{
 test.setTimeout(65000);
 const [owner,peer]=await Promise.all([browser.newPage(),browser.newPage()]);
 const room='NATIVEMAUL'+Date.now(),file=path.join(server.dir,room+'.json');
 try{
  await Promise.all([open(owner),open(peer)]);
  const state=await owner.evaluate(arena,{online:true});fs.writeFileSync(file,JSON.stringify({room,state}));
  await join(owner,room,'Aldric');await join(peer,room,'Lyra');
  await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  await owner.locator('#attack').click();
  await expect(menu(owner).getByRole('button',{name:'Push to Forest Path'})).toBeVisible();
  await expect(menu(peer)).toBeHidden();
  await expect.poll(()=>peer.evaluate(observe)).toEqual({hp:14,location:'0,0',actions:0});
  await open(owner);await join(owner,room,'Aldric');
  await menu(owner).getByRole('button',{name:'Push to Forest Path'}).click();
  const after={hp:14,location:'1,0',actions:0};
  await expect.poll(()=>peer.evaluate(observe)).toEqual(after);
  expect(observe(JSON.parse(fs.readFileSync(file,'utf8')).state.game)).toEqual(after);
  await expect(menu(owner)).toBeHidden();
 }finally{await Promise.all([owner.close(),peer.close()]);}
});
