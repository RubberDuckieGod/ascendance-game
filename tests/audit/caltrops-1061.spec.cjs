'use strict';
const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');
const net=require('node:net');
const {spawn}=require('node:child_process');
const {once}=require('node:events');

let host;
test.beforeAll(async()=>{
 const directory=await fs.mkdtemp(path.join(os.tmpdir(),'ascendance-caltrops-'));
 const listener=net.createServer();listener.listen(0,'127.0.0.1');await once(listener,'listening');
 const {port}=listener.address();await new Promise(resolve=>listener.close(resolve));
 const child=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'../..'),env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:directory},stdio:['ignore','pipe','pipe']});
 const url=`http://127.0.0.1:${port}/`;host={directory,child,url};
 for(const stream of [child.stdout,child.stderr])stream.resume();
 await expect.poll(async()=>{try{return(await fetch(url+'health')).ok}catch(_){return false}},{timeout:15000}).toBe(true);
});
test.afterAll(async()=>{
 if(!host)return;
 if(host.child.exitCode===null){const closed=once(host.child,'exit');host.child.kill('SIGTERM');await closed;}
 await fs.rm(host.directory,{recursive:true,force:true});
});

async function open(page){
 page.on('dialog',dialog=>dialog.dismiss());
 await page.goto(host.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascStatus33627?.ready()&&window.ascEnemyRuntime1074?.ready()&&window.ascMechanics33621);
 await page.evaluate(()=>setInterval(()=>{const overlay=document.querySelector('#reactionOverlay');if(overlay&&!overlay.classList.contains('hidden'))document.querySelector('#declineReaction')?.click()},20));
}
async function seed(page,{multiplayer=false,quest='Q003'}={}){
 return page.evaluate(({multiplayer,quest})=>{
  const party=multiplayer?['Aldric','Lyra']:['Aldric'];
  init(quest,party);g.round=1;g.phase='Hero Phase';g.activeHero='Aldric';g.actions=3;
  Object.assign(g.lyra,{x:1,y:0,hp:8,actions:3,conditions:[],stealth:false});
  const card=structuredClone(g.tiles['0,0']);
  const tile=(id,name,edges,enemies=[])=>({...structuredClone(card),id,name,terrain:'Road',type:'Road',traits:[],edges,enemies,visited:true,enc:false,revealResolved:true});
  const enemy=name=>Object.assign(encounterEnemy320('E001'),{name,hp:8,max:8,move:2,range:0,attack:0,conditions:[]});
  g.tiles={'-1,0':tile('L003','West Road',{E:true},[enemy('Lead Raider'),enemy('Following Raider')]),
   '0,0':tile('L001','Middle Road',{W:true,E:true}),'1,0':tile('L006','East Road',{W:true})};
  g.inventory.Aldric=[{id:'LT021',kind:'loot',key:'loot:LT021',qty:'2'}];g.lootDiscard=['LT015'];
  if(quest==='Q002'){
   Object.assign(g.tiles['0,0'],{id:'L000',name:'Stonebrook',revealed:true});
   Object.assign(g.tiles['1,0'],{id:'L047',name:'Merchant Caravan',revealed:true});
   Object.assign(g.campaign.q002,{caravanRevealed:true,caravanSetup1067:true,
    wagons:[1,2].map(id=>({id,x:1,y:0,supply:3,rescued:false,destroyed:false}))});
   // The saved Caravan visit has already declined its separate merchant offer.
   g.firstVisitCampaign1063={instance:String(g.campaign.instanceId32537||'legacy'),
    used:{L047:{hero:'Aldric',quest,day:g.campaign.day,declined:true}},deferred:{},returns:{}};
  }
  g.heroHand=[];g.lyraHand=[];
  lobbyClose();render();
  const state=serializableGameState();state.adventureStarted32723=true;state.game.adventureStarted32723=true;
  delete state.game.statusActivation33627;delete state.game.lyra.statusActivation33627;
  return state;
 },{multiplayer,quest});
}
const marker=page=>page.locator('.tile[data-key="0,0"] [data-caltrops1061]');
async function useFromInventory(page){
 await page.evaluate(()=>openInventory());
 const item=page.locator('#materialsList .invCard').filter({hasText:'Caltrops'});
 await item.getByRole('button',{name:/^Use/}).click({timeout:10000});
 await expect(marker(page)).toBeVisible();
 await page.evaluate(()=>closeInventory());
}
async function join(page,code,hero){
 await page.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpFreshNewGame32529=false;mpConnect()},{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}
async function claim(page,hero){
 await page.evaluate(()=>ascRoomTurn33618.claim());
 await page.waitForFunction(hero=>ascRoomTurn33618.state()?.turnHero===hero&&!!ascStatusRules33627.body(g,hero)?.statusActivation33627?.start,hero);
}
function summarize(game){
 const enemies=Object.entries(game.tiles).flatMap(([location,tile])=>tile.enemies.map(enemy=>({name:enemy.name,location,hp:enemy.hp}))).sort((a,b)=>a.name.localeCompare(b.name));
 return {caltrops:game.tiles['0,0'].caltrops||0,actions:game.actions,stock:Number(game.inventory.Aldric.find(row=>row.id==='LT021')?.qty||0),discard:game.lootDiscard,enemies};
}
const read=async page=>summarize(await page.evaluate(()=>g));
const survivors=[{name:'Following Raider',location:'1,0',hp:8},{name:'Lead Raider',location:'0,0',hp:7}];

test('LT021 solo Caltrops place and discard one copy, damage the first entrant and end only its movement',async({page})=>{
 test.setTimeout(90000);
 await open(page);await seed(page);
 const before=await read(page);
 await useFromInventory(page);
 expect(await read(page)).toEqual({...before,caltrops:1,actions:2,stock:1,discard:['LT015','LT021']});
 await page.evaluate(()=>move(1,0));await page.waitForFunction(()=>g.hero.x===1);
 await page.evaluate(()=>endTurn());
 await page.waitForFunction(()=>g.round===2&&g.phase==='Hero Phase');
 const after=await read(page);
 expect(after.enemies).toEqual(survivors);
 expect(after.caltrops).toBe(0);
 await expect(marker(page)).toHaveCount(0);
});

test('LT021 room Caltrops placement and Enemy entry synchronize one discard, one hit and one removed token',async({browser})=>{
 test.setTimeout(120000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try{
  const [a,b]=await Promise.all(contexts.map(context=>context.newPage()));await Promise.all([open(a),open(b)]);
  const code=`CALTROPS${Date.now()}`,save=await seed(a,{multiplayer:true}),file=path.join(host.directory,`${code}.json`);
  await fs.writeFile(file,JSON.stringify({room:code,state:save}));
  await join(a,code,'Aldric');await join(b,code,'Lyra');await claim(a,'Aldric');
  const before=await read(b);
  await useFromInventory(a);await expect(marker(b)).toBeVisible();
  const placed={...before,caltrops:1,actions:2,stock:1,discard:['LT015','LT021']};
  await expect.poll(()=>read(b)).toEqual(placed);
  expect(summarize(JSON.parse(await fs.readFile(file,'utf8')).state.game)).toEqual(placed);
  await a.evaluate(()=>move(1,0));await b.waitForFunction(()=>g.hero.x===1);
  await a.evaluate(()=>ascRoomTurn33618.end());await b.waitForFunction(()=>ascRoomTurn33618.state()?.passed.Aldric===true);
  await claim(b,'Lyra');await b.evaluate(()=>ascRoomTurn33618.end());
  for(const page of [a,b]){
   await page.waitForFunction(()=>g.round===2&&g.phase==='Hero Phase');
   const after=await read(page);
   expect(after.enemies).toEqual(survivors);expect(after.caltrops).toBe(0);expect(after.discard).toEqual(placed.discard);
   await expect(marker(page)).toHaveCount(0);
  }
  const saved=summarize(JSON.parse(await fs.readFile(file,'utf8')).state.game);
  expect(saved.enemies).toEqual(survivors);expect(saved.caltrops).toBe(0);expect(saved.stock).toBe(1);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()));}
});

test('LT021 stops the first Raider during real Q002 movement into the Caravan approach',async({page})=>{
 test.setTimeout(90000);
 await open(page);await seed(page,{quest:'Q002'});
 await useFromInventory(page);
 await page.evaluate(()=>move(1,0));await page.waitForFunction(()=>g.hero.x===1);
 await page.evaluate(()=>endTurn());
 await page.waitForFunction(()=>g.round===2&&g.phase==='Hero Phase');
 const result=await read(page);
 expect(result.enemies).toEqual([
  survivors[0],
  {name:'Goblin Archer',location:'1,0',hp:5},
  {name:'Goblin Raider',location:'1,0',hp:6},
  survivors[1],
 ]);
 expect(result.caltrops).toBe(0);
 expect(await page.evaluate(()=>({quest:g.campaign.currentQuest,count:g.campaign.q002.reinforcementCount,
  round:g.campaign.q002.lastReinforcementRound1083,wagons:g.campaign.q002.wagons}))).toEqual({quest:'Q002',count:1,round:1,
  wagons:[1,2].map(id=>({id,x:1,y:0,supply:3,rescued:false,destroyed:false}))});
 await expect(marker(page)).toHaveCount(0);
});
