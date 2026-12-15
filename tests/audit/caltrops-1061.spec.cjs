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

function seedAxeCaltrops({online,spent,lethal}){
 init('Q013',online?['Aldric','Lyra']:['Aldric']);lobbyClose();
 lobbySetMultiplayerControls('local','AXECALTROPS','Aldric');
 g.campaign.instanceId32537='steel-axe-ordinary-caltrops';
 Object.assign(g,{activeHero:'Aldric',turnHero:'Aldric',phase:'Hero Phase',round:1,actions:3,hero:{x:0,y:0},
  heroHand:[],heroDiscard:[],lyraHand:[],lyraDiscard:[],adventureLog:[]});
 Object.assign(g.lyra,{x:1,y:0,actions:0,conditions:[]});
 const tiles=['L054','L053','L052','L051'].map(id=>LOCS.find(tile=>tile.id===id));
 g.tiles=Object.fromEntries(tiles.map((tile,index)=>[`${index-2},0`,{...tile,
  edges:{W:index>0,E:index<3},enc:false,revealed:true,revealResolved:true,visited:true,
  firstVisitUsed:true,firstVisitTriggered:true,enemies:[]}]));
 const token='steel-axe-caltrops-gravebound-patrol';
 g.activeEncounter320={id:'EN039',name:'Gravebound Patrol',token,origin:{x:-1,y:0}};
 const enemy=(id,uid)=>({...encounterEnemy320(id),enemyUid1074:uid,encounterToken:token});
 const entrant=enemy('E040','axe-caltrops-entrant');
 g.tiles['-1,0'].enemies.push(entrant);
 if(spent)g.tiles['0,0'].enemies.push({...enemy('E040','axe-caltrops-direct'),hp:1});
 if(lethal){
  entrant.hp=1;
  // Keep the same Encounter open without a second eligible Caltrops entrant.
  g.tiles['-2,0'].enemies.push({...enemy('E040','axe-caltrops-reserve'),conditions:['Stunned']});
 }
 const transfer=(deck,id,kind)=>{
  const index=deck.indexOf(id);if(index<0)throw Error('Expected a physical copy of '+id);
  deck.splice(index,1);addInventoryItem('Aldric',id,kind,1);
 };
 transfer(g.equipmentDecks.Uncommon,'EQ015','equipment');
 const axe=g.inventory.Aldric.find(item=>item.id==='EQ015');
 equipInventoryItem('Aldric',axe.key,axe.instanceId);
 if(!ascEnemyWorld1074.steelBattleAxe(g,'Aldric'))throw Error('The physical Steel Battle Axe did not equip.');
 transfer(g.lootDeck,'LT021','loot');
 if(online){
  g.adventureStarted32723=true;
  g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:'Aldric',
   started:{Aldric:true,Lyra:false},actions:{Aldric:3,Lyra:0},startSeqByHero:{Aldric:1,Lyra:0},
   passed:{Aldric:false,Lyra:false},activationSeq:1,seq:4};
 }
 render();return serializableGameState();
}

function viewAxeCaltrops(game=g){
 const world=ascEnemyWorld1074;
 const enemy=uid=>{
  const row=world.find(game,uid,false);
  return row?{enemyId:row.en.roomEnemyId3301||row.uid,hp:row.en.hp,location:row.key,
   armor:world.effectiveEnemyArmor(game,row.en),baseArmor:row.en.armor}:null;
 };
 return {round:game.round,phase:game.phase,position:[game.hero.x,game.hero.y],actions:game.actions,
  weapon:game.equipped.Aldric.Weapon,encounter:game.activeEncounter320?.token??null,
  qty:Number(game.inventory.Aldric.find(row=>row.id==='LT021')?.qty||0),discard:game.lootDiscard.filter(id=>id==='LT021').length,
  token:Number(game.tiles['0,0'].caltrops||0),kills:Number(game.heroKills3259?.Aldric||0),
  entrant:enemy('axe-caltrops-entrant'),direct:enemy('axe-caltrops-direct'),
  uses:Object.values(game[world.steelBattleAxeField]?.uses||{})};
}

for(const online of [false,true])for(const spent of [false,true])for(const lethal of [false,true]){
 test(`EQ015 ${online?'hosted':'solo'} ordinary paid Caltrops ${lethal?'lethal':'surviving'} entry with Sundering ${spent?'already spent':'available'}`,
  async({browser},info)=>{
   test.setTimeout(60000);
   const contexts=await Promise.all(Array.from({length:online?2:1},()=>browser.newContext()));
   const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage())),clients=[owner,peer].filter(Boolean),observer=peer||owner;
   const code=`AXECALTROPS${Date.now()}`,file=path.join(host.directory,code+'.json'),read=page=>page.evaluate(viewAxeCaltrops);
   const move=key=>owner.locator(`#board .tile[data-key="${key}"] .tname`).click();
   async function attack(){await owner.locator('#attack').click()}
   async function waitAll(expected,timeout){for(const page of clients)await expect.poll(()=>read(page),{timeout}).toMatchObject(expected)}
   try{
    await Promise.all(clients.map(open));
    const state=await owner.evaluate(seedAxeCaltrops,{online,spent,lethal});
    if(peer){
     await fs.writeFile(file,JSON.stringify({room:code,state}));
     await join(owner,code,'Aldric');await join(peer,code,'Lyra');
    }
    const before=await read(observer);
    expect(before).toMatchObject({round:1,phase:'Hero Phase',position:[0,0],actions:3,weapon:'EQ015',
     qty:1,discard:0,token:0,uses:[],entrant:{enemyId:expect.any(String),location:'-1,0',hp:lethal?1:12,armor:2,baseArmor:2}});
    let ready=before;
    if(spent){
     expect(before.direct).toMatchObject({enemyId:expect.any(String),hp:1,armor:2});
     await attack();
     await waitAll({actions:2,direct:null,kills:before.kills+1,uses:[
      {hero:'Aldric',enemyId:before.direct.enemyId,applied:false}]});
     ready=await read(observer);
    }
    await useFromInventory(owner);
    const armed={...ready,actions:ready.actions-1,qty:0,discard:1,token:1};
    await waitAll(armed);
    await move('1,0');
    if(!spent){
     await waitAll({position:[1,0],actions:1,qty:0,discard:1,token:1,uses:ready.uses});
     await owner.locator('#pass32521').click();
    }
    if(peer){
     await peer.waitForFunction(()=>ascRoomTurn33618.state()?.passed.Aldric===true);
     await claim(peer,'Lyra');await peer.locator('#pass32521').click();
    }
    await waitAll({round:2,phase:'Hero Phase',position:[1,0],encounter:before.encounter,
     qty:0,discard:1,token:0,kills:ready.kills,uses:ready.uses,
     entrant:lethal?null:{...before.entrant,location:'0,0',hp:11}},20000);
    const trapped=await read(observer);
    await expect(marker(owner)).toHaveCount(0);
    for(const page of clients)expect(await page.evaluate(()=>g.adventureLog.some(line=>
     line.startsWith('CALTROPS: Gravebound Soldier suffers 1 damage and ends movement')))).toBe(true);
    if(!lethal){
     if(peer&&await owner.evaluate(()=>ascRoomTurn33618.state()?.turnHero!=='Aldric'))await claim(owner,'Aldric');
     await move('0,0');
     await waitAll({actions:2,position:[0,0],uses:ready.uses});
     const value=await owner.evaluate(()=>activeAttackValue());
     await attack();
     await waitAll({actions:1,entrant:{...trapped.entrant,hp:11-Math.max(1,value-2),armor:spent?2:1},
      uses:spent?ready.uses:[{hero:'Aldric',enemyId:before.entrant.enemyId,applied:true}]});
    }
    const final=await read(observer);
    if(peer){
     const saved=JSON.parse(await fs.readFile(file,'utf8')).state.game;
     expect(await owner.evaluate(viewAxeCaltrops,saved)).toEqual(final);
     await owner.reload({waitUntil:'domcontentloaded'});await join(owner,code,'Aldric');
    }else{
     const saved=await owner.evaluate(()=>buildSaveFile('Steel Battle Axe and paid Caltrops'));
     await owner.reload({waitUntil:'domcontentloaded'});
     await owner.waitForFunction(()=>window.ascEnemyRuntime1074?.ready());
     await owner.evaluate(raw=>applyLoadedSave(raw),saved);
    }
    await expect.poll(()=>read(owner)).toEqual(final);
    await info.attach('eq015-ordinary-caltrops-attribution',{contentType:'application/json',
     body:JSON.stringify({online,spent,lethal,before,ready,armed,trapped,final,restored:await read(owner)})});
   }catch(error){
    await info.attach('eq015-ordinary-caltrops-diagnostics',{contentType:'application/json',body:JSON.stringify(
     await Promise.all(clients.map(async page=>({view:await read(page).catch(()=>null),
      state:await page.evaluate(()=>({log:g.adventureLog.slice(0,18),turn:g.roomAuthority3300,blocked:busy()})).catch(()=>null)}))))});
    throw error;
   }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
  });
}
