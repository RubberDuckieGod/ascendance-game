'use strict';

const {test,expect}=require('@playwright/test');
const fs=require('node:fs'),net=require('node:net'),os=require('node:os'),path=require('node:path');
const {spawn}=require('node:child_process'),{once}=require('node:events');

let server;
test.beforeAll(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-native-ancient-oak-'));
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

function prepare({online=false,branch}){
 closeInventory();init('Q004',online?['Aldric','Lyra']:['Aldric']);
 g.campaign.instanceId32537=`ancient-oak-${online?'room':'solo'}-${branch}`;
 const base=['L001','L002','L003','L006','L007','L010','L019','L022','L043'];
 const pool=g.pool.map(tile=>tile.id),woods=g.pool.find(tile=>tile.id==='L001'),oak=g.pool.find(tile=>tile.id==='L045');
 if(pool.length!==10||![...base,'L045'].every(id=>pool.filter(candidate=>candidate===id).length===1)){
  throw Error(`Fresh Q004 should contain nine base cards and one optional Ancient Oak: ${pool.join(', ')}`);
 }
 // Prepare a cleared Forest approach after the opening patrols, and move the
 // actual optional card to the top for an ordinary deterministic Explore.
 g.tiles={'0,0':{...woods,revealed:true,revealResolved:true,visited:true,enemies:[]}};
 g.hero={x:0,y:0};
 const route=legal(oak,g.hero)[0];
 if(!route)throw Error('Expected the Ancient Oak to have a legal Forest connection.');
 if(online)Object.assign(g.lyra,{x:0,y:0});
 g.pool=[oak,...g.pool.filter(tile=>tile.id!=='L001'&&tile.id!=='L045')];
 const quest=genericQuestState();quest.counters.trails=3;quest.flags.startingScouts3304=true;quest.revealed.L001=true;
 const encounter=g.encDeck.find(card=>card.id==='EN017');
 if(!encounter)throw Error('Expected the normal Q004 Saboteur’s Cache card.');
 // Freeze this fixture's Encounter result, never the authored Encounter Level.
 g.encDeck=[{...encounter,fixedSeverity:3}];g.encDiscard=[];g.forceNextEncounterSeverity320=3;
 g.lootDeck=g.lootDeck.filter(id=>id==='LT039'||(branch==='loot'?id==='LT044':id==='LT045'));
 g.lootDiscard=[];g.equipmentDecks={Common:[],Uncommon:[],Rare:['EQ047'],Epic:[],Legendary:[]};
 g.hp=6;g.gold=100;g.actions=3;g.activeHero='Aldric';lobbyClose();render();
 const state=serializableGameState();state.adventureStarted32723=state.game.adventureStarted32723=true;
 return state;
}

function inspect(game=g){
 const hero='Aldric',count=(rows,id)=>rows.reduce((sum,row)=>sum+(typeof row==='string'?Number(row===id):row.id===id?Number(row.qty??1):0),0);
 return {inventory:Object.fromEntries(['LT044','LT045','EQ047'].map(id=>[id,count(game.inventory[hero],id)])),
  stock:game.lootDeck,equipment:game.equipmentDecks.Rare,hp:game.hp,actions:game.actions,gold:game.gold,
  receipt:game.firstVisitCacheSolo1061?.entries?.L045??game.firstVisitCaches1061?.entries?.L045};
}

async function open(page){
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascFirstVisit1061?.afterEncounterReward?.('L045')&&window.ascQuestTransition33626?.ready?.());
}

async function join(page,code,hero){
 await page.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpFreshNewGame32529=false;mpConnect()},{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}

async function activate(button){await expect(button).toBeEnabled();await button.evaluate(element=>element.click())}

async function encounter(page){
 await activate(page.locator('#explore'));
 await page.waitForFunction(()=>pLoc?.id==='L045');
 await activate(page.locator('#placements button').first());
 await page.waitForFunction(()=>!pLoc&&Object.values(g.tiles).some(tile=>tile.id==='L045'&&tile.revealResolved));
 const placement=await page.evaluate(()=>({key:Object.keys(g.tiles).find(k=>g.tiles[k].id==='L045'),inPool:g.pool.some(tile=>tile.id==='L045'),actions:g.actions}));
 expect(placement).toMatchObject({inPool:false,actions:2});
 const panel=page.locator('#ancientOakRootsOfAges1061');
 await page.locator(`.tile[data-key="${placement.key}"] .tname`).click();
 await page.waitForFunction(()=>pEnc?.card?.id==='EN017').catch(async error=>{
  const state=await page.evaluate(()=>({at:g.hero,actions:g.actions,loc:pLoc?.id,enc:pEnc?.card?.id,
   oak:Object.values(g.tiles).find(tile=>tile.id==='L045'),log:g.adventureLog.slice(0,5)}));
  throw new Error(`${error.message}\nAncient Oak movement: ${JSON.stringify(state)}`);
 });
 await expect(panel.getByText('Finish the First Visit Encounter to unlock the reward.')).toBeVisible();
 await activate(page.locator('#resolveEnc'));
 const ordinary=page.locator('#firstVisitDialog1061');
 await expect(ordinary.getByRole('heading',{name:'Rest Beneath the Old Branches'})).toBeVisible();
 await activate(ordinary.getByRole('button',{name:/^Aldric.*Regrouped/}));
 await expect.poll(()=>page.evaluate(()=>ascStatusRules33627.has(g,'Regrouped'))).toBe(true);
 await expect(panel.getByText('Choose one reward.',{exact:true})).toBeVisible();
 await expect(page.locator('[data-ancient-oak-reward="equipment"]')).toBeEnabled();
 return panel;
}

test('Solo Ancient Oak waits for its first Encounter and offers Equipment, stocked Bark, or source Loot and recovery',async({page})=>{
 test.setTimeout(65000);await open(page);
 for(const branch of ['equipment','bark','loot'])await test.step(branch,async()=>{
  await page.evaluate(prepare,{branch});
  await encounter(page);
  const before=await page.evaluate(inspect),picked=branch==='equipment'?'EQ047':branch==='bark'?'LT045':'LT044';
  expect(before).toMatchObject({hp:6,actions:1,gold:120,inventory:{LT044:0,LT045:0,EQ047:0},receipt:{stage:'ready',hero:'Aldric'}});
  if(branch==='loot')await expect(page.locator('#ancientOakRootsOfAges1061').getByLabel('Hero to recover')).toHaveValue('Aldric');
  await activate(page.locator(`[data-ancient-oak-reward="${branch}"]`));
  await expect.poll(()=>page.evaluate(inspect)).toMatchObject({hp:branch==='loot'?8:6,actions:1,gold:120,
   inventory:{[picked]:1},receipt:{stage:'resolved',reward:{name:'Roots of Ages',choice:branch,itemIds:[picked]}}});
  const after=await page.evaluate(inspect);
  expect(after.equipment).toEqual(before.equipment.filter(id=>id!==picked));
  expect(after.stock).toEqual(branch==='equipment'?before.stock:before.stock.filter((id,index)=>id!==picked||index!==before.stock.indexOf(picked)));
  await expect(page.locator('#ancientOakRootsOfAges1061').getByText('Reward claimed.')).toBeVisible();
 });
});

test('Two-client Ancient Oak grants one ordinary stocked Bark to the entering Hero and persists the choice',async({browser})=>{
 test.setTimeout(65000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try{
  const [actor,peer]=await Promise.all(contexts.map(context=>context.newPage()));
  await Promise.all([open(actor),open(peer)]);
  const state=await actor.evaluate(prepare,{online:true,branch:'bark'});
  const code=`ANCIENTOAK${Date.now()}`,file=path.join(server.dir,code+'.json');
  fs.writeFileSync(file,JSON.stringify({room:code,state}));
  await join(actor,code,'Aldric');await join(peer,code,'Lyra');
  await actor.evaluate(()=>ascRoomTurn33618.claim());
  await actor.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  await encounter(actor);
  await expect(peer.locator('[data-ancient-oak-reward="bark"]')).toHaveCount(0);
  await activate(actor.locator('[data-ancient-oak-reward="bark"]'));
  const expected={hp:6,gold:120,actions:1,inventory:{LT044:0,LT045:1,EQ047:0},receipt:{stage:'resolved',reward:{name:'Roots of Ages',choice:'bark',itemIds:['LT045']}}};
  for(const page of [actor,peer])await expect.poll(()=>page.evaluate(inspect)).toMatchObject(expected);
  const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  expect(inspect(saved)).toMatchObject(expected);
  expect(saved.lootDeck).not.toContain('LT045');
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});
