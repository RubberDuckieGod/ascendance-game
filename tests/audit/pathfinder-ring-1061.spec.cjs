'use strict';

const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
const net=require('node:net');
const os=require('node:os');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {once}=require('node:events');

const isolated=test.extend({server:async({},use)=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-pathfinder-ring-'));
 const listener=net.createServer().listen(0,'127.0.0.1');
 await once(listener,'listening');
 const {port}=listener.address();
 await new Promise(resolve=>listener.close(resolve));
 const url=`http://127.0.0.1:${port}/`;
 const child=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'../..'),env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let output='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',data=>{output=(output+data).slice(-12000)});
 try{
  await expect.poll(async()=>{if(child.exitCode!==null)throw Error(output);try{return(await fetch(url+'health')).ok}catch{return false}},{timeout:15000}).toBe(true);
  await use({url,dir});
 }finally{
  if(child.exitCode===null&&child.signalCode===null){const ended=once(child,'exit');child.kill('SIGTERM');await ended}
  fs.rmSync(dir,{recursive:true,force:true});
 }
}});

isolated('LT140 normal map Move costs zero Actions and consumes the allowance',async({page,server})=>{
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascSearchShortcut1061&&window.ascEnemyRuntime1074?.ready());
 await page.evaluate(()=>{
  init('Q003',['Aldric','Lyra']);lobbySetMultiplayerControls('local','PATHFINDER','Aldric');lobbyClose();
  g.tiles['0,0']={id:'L000',name:'Stonebrook',terrain:'Settlement',traits:['Settlement'],visited:true,revealed:true,enc:false,edges:{E:1},enemies:[],searchCount:0,searchLimit:1};
  g.tiles['1,0']={id:'L003',name:'Woodland Clearing',terrain:'Forest',traits:[],visited:true,revealed:true,enc:false,edges:{W:1},enemies:[],searchCount:0,searchLimit:1};
  g.activeHero='Aldric';g.hero={x:0,y:0};g.phase='Hero Phase';
  g.searchDeck=[g.searchDeck.find(card=>card.id==='SD004')];g.lootDeck=g.lootDeck.filter(id=>id==='LT140');
  g.actions=1;render();
 });
 await page.locator('#search').click();
 await page.waitForFunction(()=>pSearch?.card?.id==='SD004');
 await page.locator('#resolveSearch').click();
 await page.getByRole('dialog',{name:'Old Supply Crate',exact:true}).getByRole('button',{name:'Draw 1 Loot card',exact:true}).click();
 await expect.poll(()=>page.evaluate(()=>[g.actions,countInventoryItem('Aldric','LT140'),g.lootDeck])).toEqual([0,1,[]]);
 await page.locator('.tile[data-key="1,0"] .tname').click();
 await expect.poll(()=>page.evaluate(()=>[g.hero.x,g.actions,countInventoryItem('Aldric','LT140')])).toEqual([1,0,1]);
 expect(await page.evaluate(()=>g.pathfinderMoves1061?.Aldric)).toBeTruthy();
 expect(await page.evaluate(()=>ascSearchShortcut1061.pathfinderCanMove(g,'Aldric'))).toBe(false);
});


async function loaded(page,server){
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascSearchShortcut1061&&window.ascEnemyRuntime1074?.ready());
}

async function connected(page,code,hero){
 await page.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpFreshNewGame32529=false;mpConnect()},{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}

isolated('LT140 paid Hidden Cache commits before the owner takes a zero-Action Move in a two-client room',async({browser,server})=>{
 const owner=await browser.newPage(),peer=await browser.newPage();
 const code='PATHFINDER'+Date.now();
 const file=path.join(server.dir,code+'.json');
 try{
  await Promise.all([loaded(owner,server),loaded(peer,server)]);
  const state=await owner.evaluate(()=>{
   init('Q003',['Aldric','Lyra']);
   const origin={...structuredClone(g.tiles['0,0']),id:'L000',name:'Stonebrook',terrain:'Village',traits:['Settlement'],edges:{E:1},enc:false,visited:true,searchLimit:1,searchCount:0,enemies:[]};
   const next=structuredClone(LOCS.find(tile=>tile.id==='L003'));
   Object.assign(next,{edges:{W:1},enc:false,visited:true,searchLimit:1,searchCount:0,enemies:[]});
   g.tiles={'0,0':origin,'1,0':next};g.hero={x:0,y:0};Object.assign(g.lyra,{x:0,y:0});
   g.campaign.instanceId32537='pathfinder-two-client';g.activeHero='Aldric';
   g.searchDeck=[g.searchDeck.find(card=>card.id==='SD001')];g.lootDeck=g.lootDeck.filter(id=>id==='LT140');
   const state=serializableGameState();state.adventureStarted32723=state.game.adventureStarted32723=true;
   return state;
  });
  fs.writeFileSync(file,JSON.stringify({room:code,state}));
  await connected(owner,code,'Aldric');await connected(peer,code,'Lyra');
  await owner.evaluate(()=>ascRoomTurn33618.claim());
  await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  await owner.evaluate(()=>ascRoomTurn33618.adjust(-2));
  await owner.waitForFunction(()=>ascRoomTurn33618.state()?.actions?.Aldric===1);
  await owner.locator('#search').click();
  await owner.waitForFunction(()=>pSearch?.card?.id==='SD001');
  await owner.locator('#resolveSearch').click();
  await expect.poll(()=>owner.evaluate(()=>[g.actions,countInventoryItem('Aldric','LT140'),g.lootDeck,ascRoomTurn33618.state()?.turnHero])).toEqual([0,1,[],'Aldric']);
  await owner.locator('.tile[data-key="1,0"] .tname').click();
  await expect.poll(()=>peer.evaluate(()=>[g.hero.x,g.actions,countInventoryItem('Aldric','LT140'),!!g.pathfinderMoves1061?.Aldric])).toEqual([1,0,1,true]);
  const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  expect(saved.hero).toMatchObject({x:1,y:0});expect(saved.actions).toBe(0);expect(saved.pathfinderMoves1061.Aldric).toBeTruthy();
  await loaded(owner,server);
  await connected(owner,code,'Aldric');
  await owner.waitForFunction(()=>!!g.pathfinderMoves1061?.Aldric);
  expect(await owner.evaluate(()=>ascSearchShortcut1061.pathfinderCanMove(g,'Aldric'))).toBe(false);
 }finally{await owner.close();await peer.close();fs.rmSync(file,{force:true});}
});

function shortcutRoute(room){
 init('Q003',room?['Aldric','Lyra']:['Aldric']);
 if(!room)lobbySetMultiplayerControls('local','SHORTCUTPATHFINDER','Aldric');
 lobbyClose();
 const route=[['0,0','L005'],['0,-1','L001'],['0,-2','L003'],['1,-2','L007']];
 g.tiles=Object.fromEntries(route.map(([at,id])=>{
  const tile=structuredClone(LOCS.find(location=>location.id===id));
  Object.assign(tile,{revealed:true,visited:true,enc:false,firstVisitUsed:true,firstVisitTriggered:true,
   revealResolved:true,searchCount:0,enemies:[]});
  return [at,tile];
 }));
 g.activeHero='Aldric';g.phase='Hero Phase';g.actions=3;
 g.hero={x:0,y:room?-1:0};
 if(room)Object.assign(g.lyra,{x:0,y:0});
 g.campaign.instanceId32537='shortcut-pathfinder';
 g.searchDeck=[structuredClone(SEARCH.find(card=>card.id==='SD033'))];
 g.partySearchDiscard1058=[];
 g.inventory.Aldric=[{key:'loot:LT140',kind:'loot',id:'LT140',qty:1}];
 g.lootDeck=g.lootDeck.filter(card=>(typeof card==='string'?card:card.id)!=='LT140');
 render();
 if(room){
  const state=serializableGameState();
  state.adventureStarted32723=state.game.adventureStarted32723=true;
  return state;
 }
}

function shortcutPosition(){
 const rules=ascSearchShortcut1061;
 return {at:`${g.hero.x},${g.hero.y}`,actions:g.actions,shortcut:rules.available(g,'Aldric'),
  ringSpent:rules.movedVoluntarilyThisRound(g,'Aldric'),ring:countInventoryItem('Aldric','LT140')};
}

const moveShortcutRoute=(page,at)=>page.locator(`#board .tile[data-key="${at}"] .tname`).click();

async function rejectedShortcutSearch(page,hero){
 const before=await page.evaluate(hero=>heroActionCount(hero),hero);
 expect(before).toBe(3);
 await page.locator('#search').click();
 await page.waitForFunction(()=>g.adventureLog.some(line=>/No eligible Search card/.test(line)));
 expect(await page.evaluate(hero=>({actions:heroActionCount(hero),count:g.tiles['0,0'].searchCount,
  deck:g.searchDeck.map(card=>card.id),pending:!!pSearch,shortcut:ascSearchShortcut1061.available(g,hero)}),hero))
  .toEqual({actions:before,count:0,deck:['SD033'],pending:false,shortcut:false});
}

async function resolveShortcutSearch(page){
 await page.locator('#search').click();
 await page.waitForFunction(()=>pSearch?.card?.id==='SD033');
 await page.locator('#resolveSearch').click();
 await expect.poll(()=>page.evaluate(()=>[g.tiles['0,-1'].searchCount,!!pSearch])).toEqual([1,false]);
}

isolated('SD033 solo Search skips Ancient Ruins and expires when LT140 covers its first Forest Path Move',async({page,server})=>{
 await loaded(page,server);
 await page.evaluate(shortcutRoute,false);
 await rejectedShortcutSearch(page,'Aldric');
 const round=await page.evaluate(()=>g.round);
 await moveShortcutRoute(page,'0,-1');
 await expect.poll(()=>page.evaluate(shortcutPosition)).toEqual({at:'0,-1',actions:3,shortcut:false,ringSpent:true,ring:1});
 await page.locator('#pass32521').click();
 await page.waitForFunction(round=>g.round===round+1&&g.phase==='Hero Phase',round);
 await expect.poll(()=>page.evaluate(()=>g.actions)).toBe(3);
 await resolveShortcutSearch(page);
 await expect.poll(()=>page.evaluate(shortcutPosition)).toEqual({at:'0,-1',actions:2,shortcut:true,ringSpent:false,ring:1});
 await moveShortcutRoute(page,'0,-2');
 await expect.poll(()=>page.evaluate(shortcutPosition)).toEqual({at:'0,-2',actions:2,shortcut:false,ringSpent:true,ring:1});
 expect(await page.evaluate(()=>g.adventureLog.some(line=>line.includes('Ring of the Pathfinder: Aldric enters Woodland Clearing.')))).toBe(true);
 await moveShortcutRoute(page,'1,-2');
 await expect.poll(()=>page.evaluate(shortcutPosition)).toEqual({at:'1,-2',actions:1,shortcut:false,ringSpent:true,ring:1});
});

isolated('SD033 two-client paid Search and held LT140 leave the second Move paid after owner rejoin',async({browser,server})=>{
 const owner=await browser.newPage(),peer=await browser.newPage();
 const code='SD033PATHFINDER'+Date.now(),file=path.join(server.dir,code+'.json');
 const moves=[];
 owner.on('websocket',socket=>socket.on('framesent',({payload})=>{
  if(typeof payload!=='string')return;
  const message=JSON.parse(payload);
  if(message.type==='HERO_COMMAND')moves.push(...(message.data.enemyMoves1074||[]));
 }));
 const saved=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 try{
  await Promise.all([loaded(owner,server),loaded(peer,server)]);
  const state=await owner.evaluate(shortcutRoute,true);
  fs.writeFileSync(file,JSON.stringify({room:code,state}));
  await connected(owner,code,'Aldric');await connected(peer,code,'Lyra');
  await peer.locator('#startTurn33618').click();
  await peer.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Lyra');
  await rejectedShortcutSearch(peer,'Lyra');
  expect(saved().searchDeck.map(card=>card.id)).toEqual(['SD033']);
  expect(saved().tiles['0,0'].searchCount).toBe(0);
  await peer.locator('#pass32521').click();
  await owner.waitForFunction(()=>ascRoomTurn33618.state()?.passed?.Lyra);
  await owner.locator('#startTurn33618').click();
  await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  await expect.poll(()=>owner.evaluate(()=>g.actions)).toBe(3);
  await resolveShortcutSearch(owner);
  await expect.poll(()=>owner.evaluate(shortcutPosition)).toEqual({at:'0,-1',actions:2,shortcut:true,ringSpent:false,ring:1});
  await moveShortcutRoute(owner,'0,-2');
  const first={at:'0,-2',actions:2,shortcut:false,ringSpent:true,ring:1};
  await expect.poll(()=>peer.evaluate(shortcutPosition)).toEqual(first);
  expect(moves.find(move=>move.toKey==='0,-2')).toMatchObject({hero:'Aldric',moveGrant1061:'LT140'});
  expect(saved().actions).toBe(2);
  expect(saved().tiles['0,-1'].searchCount).toBe(1);
  expect(saved().searchShortcut1061?.Aldric).toBeUndefined();
  expect(saved().pathfinderMoves1061?.Aldric).toBeTruthy();
  await loaded(owner,server);
  await connected(owner,code,'Aldric');
  await owner.waitForFunction(()=>!!ascRoomTurn33618.state());
  if(await owner.evaluate(()=>ascRoomTurn33618.state()?.turnHero!=='Aldric')){
   await owner.locator('#startTurn33618').click();
   await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  }
  await expect.poll(()=>owner.evaluate(shortcutPosition)).toEqual(first);
  await moveShortcutRoute(owner,'1,-2');
  await expect.poll(()=>peer.evaluate(shortcutPosition)).toEqual({...first,at:'1,-2',actions:1});
  expect(moves.find(move=>move.toKey==='1,-2')).toMatchObject({hero:'Aldric',ordinaryPaid1061:true});
  expect(saved().actions).toBe(1);
 }finally{await owner.close();await peer.close();fs.rmSync(file,{force:true});}
});
