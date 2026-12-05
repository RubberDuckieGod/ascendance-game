'use strict';

const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
const net=require('node:net');
const os=require('node:os');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {once}=require('node:events');

const gameTest=test.extend({server:async({},use)=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-native-dragonfire-'));
 const listener=net.createServer().listen(0,'127.0.0.1');
 await once(listener,'listening');
 const port=listener.address().port,url=`http://127.0.0.1:${port}/`;
 await new Promise(resolve=>listener.close(resolve));
 const child=spawn(process.execPath,['server.js'],{cwd:path.join(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let output='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',data=>{output=(output+data).slice(-7000)});
 try{
  await expect.poll(async()=>{
   if(child.exitCode!==null)throw Error(output);
   try{return(await fetch(url+'health')).ok}catch(_){return false}
  },{timeout:15000}).toBe(true);
  await use(url);
 }finally{
  if(child.exitCode===null&&child.signalCode===null){const done=once(child,'exit');child.kill('SIGTERM');await done}
  fs.rmSync(dir,{recursive:true,force:true});
 }
}});

function preparePerch(){
 init('Q034',['Aldric']);
 lobbyClose();
 lobbySetMultiplayerControls('local','LOCAL-DRAGONFIRE','Aldric');
 g.campaign.instanceId32537='native-dragonfire-ember';
 const perch=g.pool.find(tile=>tile.id==='L050'),pass=g.pool.find(tile=>tile.id==='L094');
 if(!perch||!pass)throw Error('Q034 must include Dragon’s Perch and Stonegate Pass.');
 for(const id of ['LT147','LT023'])if(!g.lootDeck.includes(id))throw Error(`Missing ordinary stock: ${id}`);
 g.tiles['1,0']={...pass,revealed:true,revealResolved:true,visited:true,enemies:[]};
 g.hero={x:1,y:0};
 if(!legal(perch,g.hero).length)throw Error('Stonegate Pass must have a reciprocal Mountain exit.');
 g.pool=[perch,...g.pool.filter(tile=>tile.id!=='L094'&&tile.id!=='L050')];
 g.campaign.c34Quest.flags.revealed.L094=true;
 const encounter=g.encDeck.find(card=>card.id==='EN049');
 if(!encounter)throw Error('Expected Rich Ore Seam in the Ironspine Encounter catalogue.');
 g.encDeck=[{...encounter,fixedSeverity:3}];
 g.encDiscard=[];
 g.forceNextEncounterSeverity320=3;
 g.lootDeck=['LT147','LT023'];
 g.actions=3;
 g.activeHero='Aldric';
 render();
}

function beginForgeFight(){
 // Advance the same saved adventurer to an already revealed location before
 // drawing a printed Encounter. The actual award, Attack and phase stay native.
 const save=buildSaveFile('Earned Dragonfire Ember'),game=save.state.game;
 const forge=structuredClone(game.pool.find(tile=>tile.id==='L089'));
 if(!forge)throw Error('Q034 must include High Forge.');
 game.pool=game.pool.filter(tile=>tile.id!==forge.id);
 game.tiles['0,0']={...forge,revealed:true,revealResolved:true,visited:true,enemies:[]};
 game.hero={x:0,y:0};
 if(game.heroRuntimeStates?.Aldric)Object.assign(game.heroRuntimeStates.Aldric,{x:0,y:0});
 game.campaign.c34Quest.flags.revealed.L089=true;
 game.campaign.c34Quest.objectives={};
 game.round+=2;
 game.actions=4;
 const draw=ascEncounterDeckRules33624.catalog(game).find(card=>card.id==='EN055');
 if(!draw)throw Error('Expected printed Dormant Sentinel.');
 game.encDeck=[{...draw,fixedSeverity:3}];
 const sword=game.equipmentDecks.Rare.indexOf('EQ005');
 if(sword<0)throw Error('Missing the physical Knight’s Longsword.');
 game.equipmentDecks.Rare.splice(sword,1);
 game.inventory.Aldric.push({key:'equipment:EQ005',kind:'equipment',id:'EQ005',qty:1});
 closeInventory();
 lobbyClose();
 applyLoadedSave(save);
 render();
 startEncounter('Travel',{x:0,y:0,hero:'Aldric'});
}

function view(){
 const target=g.tiles['0,0']?.enemies.find(enemy=>ascEnemyWorld1074.enemyId(enemy)==='E055');
 const loot=g.inventory.Aldric||[];
 return {hp:target?.hp??0,actions:g.actions,round:g.round,receipt:g.dragonfireEmber1061?.Aldric||null,
  ember:loot.find(item=>item.id==='LT147')?.qty||0,torch:loot.find(item=>item.id==='LT023')?.qty||0,
  heldReward:g.firstVisitCacheSolo1061?.entries?.L050?.reward?.itemIds||[],
  discarded:g.lootDiscard.filter(item=>(item?.id||item)==='LT147').length};
}

async function act(button){
 await expect(button).toBeEnabled();
 await button.click();
}
async function equipKnightSword(page){
 const dialog=page.locator('#inventoryOverlay');
 await act(page.locator('#inventoryBtn'));
 await act(page.locator('#invTabInventory'));
 const sword=dialog.locator('#inventoryList .invCard').filter({hasText:"Knight's Longsword"});
 await act(sword.getByRole('button',{name:'Equip',exact:true}));
 await act(dialog.getByRole('button',{name:'Close',exact:true}));
 await expect.poll(()=>page.evaluate(()=>g.equipped.Aldric.Weapon)).toBe('EQ005');
}

gameTest('LT147 earns one physical Dragonfire Ember from Dragon’s Perch and applies only after the first positive Attack each round',async({page,server})=>{
 test.setTimeout(100000);
 page.on('dialog',dialog=>dialog.dismiss());
 await page.goto(server,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascFirstVisit1061?.afterEncounterReward?.('L050')&&
  window.ascEnemyRuntime1074?.ready()&&window.ascQuestTransition33626?.ready?.());
 await page.evaluate(preparePerch);
 await act(page.locator('#explore'));
 await page.waitForFunction(()=>pLoc?.id==='L050');
 await act(page.locator('#placements button').first());
 await page.waitForFunction(()=>!pLoc&&Object.values(g.tiles).some(tile=>tile.id==='L050'&&tile.revealResolved));
 const perch=await page.evaluate(()=>Object.keys(g.tiles).find(key=>g.tiles[key].id==='L050'));
 await page.locator(`.tile[data-key="${perch}"] .tname`).click();
 await page.waitForFunction(()=>pEnc?.card?.id==='EN049');
 await act(page.locator('#resolveEnc'));
 const hoard=page.locator('#ancientDragonHoard1061');
 await expect(hoard).toContainText('Choose one reward.');
 const arrival=page.locator('#firstVisitDialog1061');
 const resolveArrival=page.getByRole('button',{name:'Resolve First Visit',exact:true});
 if(!await arrival.isVisible()&&await resolveArrival.isVisible())await act(resolveArrival);
 if(await arrival.isVisible())await act(arrival.getByRole('button',{name:/Decline/i}));
 await act(hoard.locator('[data-ancient-dragon-hoard-reward="loot"]'));
 const items=['LT023','LT147'];
 await expect.poll(()=>page.evaluate(()=>g.firstVisitCacheSolo1061?.entries?.L050?.reward?.itemIds?.slice().sort())).toEqual(items);
 await expect.poll(()=>page.evaluate(view)).toMatchObject({ember:1,torch:1,receipt:null,discarded:0});
 expect(await page.evaluate(()=>g.lootDeck)).toEqual([]);

 await page.evaluate(beginForgeFight);
 await expect(page.locator('#encName')).toHaveText('Dormant Sentinel');
 await act(page.locator('#resolveEnc'));
 await expect.poll(()=>page.evaluate(view)).toMatchObject({hp:17,receipt:null});
 const attack=page.locator('#attack');
 await equipKnightSword(page);
 const before=await page.evaluate(view);
 await act(attack);
 await expect.poll(()=>page.evaluate(view)).toMatchObject({actions:before.actions-1,receipt:{round:before.round}});
 const first=await page.evaluate(view);
 await act(attack);
 await expect.poll(()=>page.evaluate(view)).toMatchObject({actions:first.actions-1,receipt:first.receipt});
 const second=await page.evaluate(view),normal=first.hp-second.hp;
 expect(normal).toBeGreaterThan(0);
 expect(before.hp-first.hp).toBe(normal+1);

 await page.evaluate(()=>setInterval(()=>{
  if(!document.querySelector('#reactionOverlay')?.classList.contains('hidden'))document.querySelector('#declineReaction')?.click();
 },40));
 await act(page.locator('#pass32521'));
 await expect.poll(()=>page.evaluate(()=>({round:g.round,phase:g.phase})),{timeout:20000})
  .toEqual({round:before.round+1,phase:'Hero Phase'});
 await act(attack);
 await expect.poll(()=>page.evaluate(view)).toMatchObject({hp:second.hp-normal-1,ember:1,torch:1,discarded:0,
  receipt:{round:before.round+1}});
});
