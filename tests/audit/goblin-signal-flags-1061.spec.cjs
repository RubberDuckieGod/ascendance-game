'use strict';

const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { once } = require('node:events');

const room = 'GOBLINSIGNAL1061';
const reward = 'LT002';
const phoneSearchPeer1061={viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true};

const signalTest = test.extend({
  searchEncounterFace: [null, { option: true }],
  server: async ({ searchEncounterFace }, use) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'asc-goblin-signal-'));
    const listener = net.createServer().listen(0, '127.0.0.1');
    await once(listener, 'listening');
    const { port } = listener.address();
    await new Promise(resolve => listener.close(resolve));

    const url = `http://127.0.0.1:${port}/`;
    const serverArguments = ['server.js'];
    if (searchEncounterFace !== null) {
      if (!Number.isInteger(searchEncounterFace) || searchEncounterFace < 1 || searchEncounterFace > 6) {
        throw Error('Set a legal d6 face for the next Travel Encounter roll.');
      }
      const preload = path.join(dir, 'travel-encounter-die.cjs');
      fs.writeFileSync(preload, `const crypto = require('node:crypto');
const original = crypto.randomInt;
let used = false;
crypto.randomInt = function (min, max, callback) {
  if (!used && min === 1 && max === 7 && callback === undefined &&
      new Error().stack.includes('at drawEncounter3305')) {
    used = true;
    return ${searchEncounterFace};
  }
  return original.apply(this, arguments);
};
`);
      serverArguments.unshift('--require', preload);
    }
    const child = spawn(process.execPath, serverArguments, {
      cwd: path.resolve(__dirname, '../..'),
      env: { ...process.env, PORT: String(port), ASCENDANCE_DATA_DIR: dir },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let output = '';
    for (const stream of [child.stdout, child.stderr]) {
      stream.on('data', data => { output = (output + data).slice(-15000); });
    }
    try {
      await expect.poll(async () => {
        if (child.exitCode !== null) throw Error(output);
        try { return (await fetch(`${url}health`)).ok; } catch { return false; }
      }, { timeout: 15000 }).toBe(true);
      await use({ dir, url });
    } finally {
      if (child.exitCode === null && child.signalCode === null) {
        const ended = once(child, 'exit');
        child.kill('SIGTERM');
        await ended;
      }
      fs.rmSync(dir, { recursive: true, force: true });
    }
  },
});

async function open(page, url, errors, handleDialog) {
  page.on('pageerror', error => errors.push(error.message));
  page.on('dialog', dialog => {
    const handled=handleDialog?.(dialog);
    if(handled)return handled;
    if (dialog.type() === 'prompt') return dialog.accept('1');
    if (dialog.type() === 'alert') errors.push(dialog.message());
    return dialog.dismiss();
  });
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.ascEncounterDeck33624 && window.ascDowntime33622);
}

async function seed(page, { search = 'SD069', encounter = 'EN030', online = false, location, fixed, actions=3, quest='Q003', event, searchLimit=2, followUp=null, ambushTarget=false, villageTrail=false, nextSearch=[], lantern=false, party } = {}) {
  return page.evaluate(({ search, encounter, online, reward, location, fixed, actions, quest, event, searchLimit, followUp, ambushTarget, villageTrail, nextSearch, lantern, party }) => {
    init(quest, party??(online?['Garruk','Rowan']:['Garruk']));
    if (event) g.campaign.activeEvent = event;
    g.campaign.instanceId32537 = 'goblin-signal-audit';
    if (!ascMasterworksDowntimeCapability1061.activateFresh(g)) throw Error('Masterworks did not activate.');
    const tileId = location ?? (search === 'SD072' ? 'L010' : 'L006');
    const tile = structuredClone(LOCS.find(location => location.id === tileId)||Object.values(g.tiles).find(location => location.id === tileId));
    Object.assign(tile, { revealed: true, visited: true, revealResolved: true, enemies: [], searchCount: 0, searchLimit });
    if (search === 'SD079') g.tiles['0,1'] = g.tiles['0,0'];
    g.tiles['0,0'] = tile;
    if(ambushTarget||villageTrail){
      tile.edges={E:true};
      const next=structuredClone(LOCS.find(location=>location.id==='L003'));
      g.tiles['1,0']={...next,edges:{W:true},revealed:true,visited:!villageTrail,revealResolved:true,enc:villageTrail,
        enemies:ambushTarget?[{...encounterEnemy320('E001'),enemyId:'E001',enemyUid1074:'prepared-ambush-raider',hp:1}]:[]};
      g.pool=g.pool.filter(location=>!['L001','L003'].includes(location.id));
    }
    g.round = 10;
    g.phase = 'Hero Phase';
    g.activeHero = g.turnHero = 'Garruk';
    Object.assign(runtimeHeroState('Garruk'), { x: 0, y: 0, hp: heroMaxHp('Garruk') - 2, actions });
    if(search==='SD050')runtimeHeroState('Garruk').conditions=['Guarded'];
    if (online) runtimeHeroState('Rowan').actions = 0;
    g.gold = 100;
    g.encDeck = [structuredClone(ENCS.find(card => card.id === encounter))];
    if (fixed != null) g.encDeck[0].fixedSeverity = fixed;
    g.encDiscard = [];
    if (followUp) {
      const extra=structuredClone(ENCS.find(card=>card.id===followUp.id));
      extra.fixedSeverity=followUp.fixed;
      g.encDeck.push(extra);
      if(followUp.equipment)g.equipmentDecks={Rare:[followUp.equipment]};
    }
    g.searchDeck = [search,...nextSearch].map(id=>structuredClone(SEARCH.find(card=>card.id===id)));
    if(search==='SD014')g.searchDeck[0].uid='sd014-physical-search';
    if (!valid(g.searchDeck[0], tile)) throw Error(`${tileId} must be eligible for ${search}.`);
    if(lantern){
      const stock=g.lootDeck.indexOf('LT137');
      if(stock<0)throw Error('LT137 must be available to prepare the saved bearer.');
      g.lootDeck.splice(stock,1);addInventoryItem('Garruk','LT137','loot',1);
    }
    g.lootDeck = [reward, reward];
    g.lootDiscard = [];
    if (!online) {
      lobbySetMultiplayerControls('local', 'LOCAL-SIGNAL', 'Garruk');
      lobbyClose();
      render();
    }
    const save = serializableGameState();
    save.adventureStarted32723 = save.game.adventureStarted32723 = true;
    if (online) {
      save.game.roomAuthority3300 = {
        version: '3.36.21', round: 10, phase: 'Hero Phase', turnHero: 'Garruk',
        started: { Garruk: true, Rowan: false }, actions: { Garruk: actions, Rowan: 0 },
        startSeqByHero: { Garruk: 1, Rowan: 0 }, passed: { Garruk: false, Rowan: false }, activationSeq: 1, seq: 4,
      };
      save.explorationAuthority3305 = { version: '3.30.7', seq: 6, pendingByHero: {} };
    }
    return save;
  }, { search, encounter, online, reward, location, fixed, actions, quest, event, searchLimit, followUp, ambushTarget, villageTrail, nextSearch, lantern, party });
}

async function join(page, hero) {
  await page.evaluate(({ room, hero }) => {
    window.signalRoomPackets = [];
    const handle = mpHandleMessage;
    mpHandleMessage = function (message) {
      if (message.type === 'ROOM_STATE') signalRoomPackets.push(message);
      return handle.apply(this, arguments);
    };
    lobbySetMultiplayerControls('remote', room, hero);
    mpFreshNewGame32529 = false;
    mpConnect();
  }, { room, hero });
  await page.waitForFunction(() => mpJoinReady && mpConnected() && document.body.dataset.ascAdventureActive === '1');
}

async function canonical(page) {
  const index = await page.evaluate(() => {
    const length = signalRoomPackets.length;
    mpSend('REQUEST_STATE', {});
    return length;
  });
  await page.waitForFunction(index => signalRoomPackets.length > index, index);
  return page.evaluate(index => signalRoomPackets[index].data, index);
}

function outcome(game, reward) {
  return {
    learned: game.campaign.goblinSignalMethods1061 === true,
    rewardCount: (game.inventory?.Garruk || []).filter(item => item.kind === 'loot' && item.id === reward)
      .reduce((sum, item) => sum + item.qty, 0),
    lootDeck: game.lootDeck,
    encounterDiscard: game.encDiscard.map(card => card.id),
    searches: game.tiles['0,0'].searchCount,
  };
}

function current(page) {
  return page.evaluate(([inspect, reward]) => (0, eval)(`(${inspect})`)(g, reward), [outcome.toString(), reward]);
}

async function drawSearch(page, cardId, name) {
  await expect(page.locator('#search')).toBeEnabled();
  await page.locator('#search').click();
  await page.waitForFunction(cardId => pSearch?.card?.id === cardId, cardId);
  await expect(page.locator('#searchName')).toHaveText(name);
}

async function chooseSearchButton(page,title,label,evidence){
 const dialog=page.getByRole('dialog',{name:title,exact:true});
 const control=dialog.getByRole('button',{name:label,exact:true});
 await expect(control).toBeVisible();
 if(evidence)evidence.push(await dialog.innerText());
 await control.click();
}

function hiddenPrisonRouteView(game=g){
 const actor=game.heroRuntimeStates.Garruk;
 return {actions:actor.actions,position:[actor.x,actor.y],searches:game.tiles['0,0'].searchCount,gold:game.gold,
  map:Object.fromEntries(Object.entries(game.tiles).map(([key,tile])=>[key,{id:tile.id,visited:tile.visited===true,ready:tile.revealResolved===true}])),
  pool:game.pool.map(tile=>tile.id).sort(),searchDeck:game.searchDeck.map(card=>card.id),
  encounters:game.encDeck.map(card=>card.id),encounterDiscard:game.encDiscard.map(card=>card.id)};
}

for(const scenario of [
 {quest:'Q009',event:'WE003',location:'L012',pool:['L023','L031','L026'],target:'L031',edge:'N',otherEdge:'E',tileKey:'0,-1',gain:true,rejoin:true},
 {quest:'Q009',event:'WE003',location:'L031',pool:['L023'],target:'L023',edge:'E',tileKey:'1,0',gain:true},
 {quest:'Q011',event:'WE004',location:'L020',pool:['L025'],target:'L025',edge:'N',tileKey:'0,-1',gain:true},
 {quest:'Q009',event:'WE003',location:'L012',pool:['L026'],target:'L026',edge:'N',tileKey:'0,-1'},
])for(const online of [false,true])signalTest(`SD096 actual paid Hidden Prison Route reveals ${scenario.target} ${online?'in two clients':'in solo'}`,
 async({page,browser,server},info)=>{
 const errors=[],peerContext=online?await browser.newContext():null;
 let peer=peerContext?await peerContext.newPage():null;
 const file=path.join(server.dir,room+'.json');
 try{
  await open(page,server.url,errors);
  const initial=await seed(page,{search:'SD096',encounter:'EN001',location:scenario.location,quest:scenario.quest,event:scenario.event,
   actions:2,searchLimit:1,online});
  const prepared=await page.evaluate(({pool,edge,otherEdge})=>{
   g.tiles['0,0'].edges=Object.fromEntries(['N','E','S','W'].map(direction=>[direction,Number(direction===edge||direction===otherEdge)]));
   g.pool=pool.map(id=>structuredClone(LOCS.find(tile=>tile.id===id)));
   g.campaign.questStatus.Q010='Completed';
   render();return {tile:structuredClone(g.tiles['0,0']),pool:structuredClone(g.pool),questStatus:structuredClone(g.campaign.questStatus)};
  },scenario);
  initial.game.tiles['0,0']=prepared.tile;initial.game.pool=prepared.pool;initial.game.campaign.questStatus=prepared.questStatus;
  if(peer){
   fs.writeFileSync(file,JSON.stringify({room,state:initial}));
   await open(peer,server.url,errors);await join(page,'Garruk');await join(peer,'Rowan');
  }
  const before=await page.evaluate(hiddenPrisonRouteView);
  expect(before).toMatchObject({actions:2,position:[0,0],searches:0,gold:100,pool:[...scenario.pool].sort(),searchDeck:['SD096']});
  await drawSearch(page,'SD096','Hidden Prison Route');
  await page.locator('#resolveSearch').click();
  if(scenario.otherEdge){
   const held=await page.evaluate(hiddenPrisonRouteView);
   await chooseSearchButton(page,'Hidden Prison Route','Cancel');
   expect(await page.evaluate(hiddenPrisonRouteView)).toEqual(held);
   await page.waitForFunction(()=>pSearch?.card?.id==='SD096'&&!pLoc);
   await page.locator('#resolveSearch').click();
   await chooseSearchButton(page,'Hidden Prison Route','North');
  }
  const placement=()=>page.waitForFunction(id=>pLoc?.id===id&&!pSearch,scenario.target);
  await placement();
  expect(await page.evaluate(hiddenPrisonRouteView)).toMatchObject({actions:1,position:[0,0],searches:0,map:before.map,searchDeck:[]});
  if(scenario.rejoin){
   if(peer){
    const ownerContext=page.context();await page.close();page=await ownerContext.newPage();
    await open(page,server.url,errors);await join(page,'Garruk');
   }else{
    const saved=path.join(server.dir,'hidden-prison-route-pending.ascendance.json');
    await saveFile(page,saved);await loadFileAfterReload(page,saved);
   }
   await placement();
  }
  const staged=await page.evaluate(hiddenPrisonRouteView);
  expect(staged).toMatchObject({actions:1,position:[0,0],searches:0,map:before.map,searchDeck:[]});
  const choices=page.locator('#placements').getByRole('button',{name:new RegExp(`^Place ${scenario.edge} · rotate`)});
  await expect(choices.first()).toBeEnabled();await choices.first().click();
  await page.waitForFunction(()=>!pLoc&&!pSearch&&!pEnc);
  const expected={actions:1+Number(!!scenario.gain),position:[0,0],searches:1,gold:100,
   map:{...before.map,[scenario.tileKey]:{id:scenario.target,visited:false,ready:true}},
   pool:scenario.pool.filter(id=>id!==scenario.target).sort(),searchDeck:['SD096'],encounters:before.encounters,encounterDiscard:[]};
  const check=client=>expect.poll(()=>client.evaluate(hiddenPrisonRouteView)).toEqual(expected);
  await check(page);
  if(peer){
   await check(peer);
   const disk=JSON.parse(fs.readFileSync(file,'utf8')).state;
   expect(await peer.evaluate(hiddenPrisonRouteView,disk.game)).toEqual(expected);
   expect(disk.explorationAuthority3305.pendingByHero.Garruk).toBeUndefined();
  }
  expect(errors).toEqual([]);
  await info.attach('hidden-prison-route-native-receipt',{contentType:'application/json',
   body:JSON.stringify({scenario,online,before,staged,placed:await page.evaluate(hiddenPrisonRouteView)})});
 }finally{if(peerContext)await peerContext.close()}
});

function inspectionSearchView(game=g){
 return {gold:game.gold,actions:game.heroRuntimeStates.Garruk.actions,searches:game.tiles['0,0'].searchCount,
  searchDeck:game.searchDeck.map(card=>card.id),searchDiscard:(game.partySearchDiscard1058||[]).map(card=>card.id),
  deck:game.encDeck.map(card=>card.id),discard:game.encDiscard.map(card=>card.id)};
}

for(const scenario of [
 {id:'SD025',name:'Abandoned Goblin Satchel',quest:'Q003',event:'WE001',location:'L001',answer:'skip',gold:20},
 {id:'SD025',name:'Abandoned Goblin Satchel',quest:'Q004',event:'WE002',location:'L010',answer:'keep',gold:20},
 {id:'SD025',name:'Abandoned Goblin Satchel',quest:'Q010',event:'WE004',location:'L006',answer:'bottom',deck:['EN030','EN003','EN004','EN001'],gold:20},
 {id:'SD025',name:'Abandoned Goblin Satchel',quest:'Q003',event:'WE001',location:'L001',empty:true,gold:20},
 {id:'SD041',name:'Trail Signs',quest:'Q003',event:'WE001',location:'L001',answer:'keep',gold:0},
 {id:'SD041',name:'Trail Signs',quest:'Q007',event:'WE003',location:'L047',answer:'bottom',deck:['EN030','EN003','EN004','EN001'],gold:0},
 {id:'SD041',name:'Trail Signs',quest:'Q010',event:'WE004',location:'L009',empty:true,gold:0},
 {id:'SD086',name:'Signs of the Uprising',quest:'Q003',event:'WE001',location:'L001',answer:'bottom',deck:['EN030','EN003','EN004','EN001']},
 {id:'SD086',name:'Signs of the Uprising',quest:'Q004',event:'WE002',location:'L001',answer:'keep'},
 {id:'SD086',name:'Signs of the Uprising',quest:'Q008',event:'WE003',location:'L001'},
 {id:'SD094',name:"Chieftain's Orders",quest:'Q010',event:'WE004',location:'L020',answer:'3,1,2',deck:['EN003','EN001','EN030','EN004']},
])for(const online of [false,true])signalTest(
 `${scenario.id} actual paid Encounter deck inspection ${scenario.answer??'without a peek'} in ${scenario.event} ${online?'in two clients':'in solo'}`,
 async({page,browser,server},info)=>{
 const errors=[],prompts=[],peerContext=online?await browser.newContext():null;
 let peer=peerContext?await peerContext.newPage():null;
 const file=path.join(server.dir,room+'.json'),starting=scenario.empty?[]:['EN001','EN030','EN003','EN004'];
 try{
  await open(page,server.url,errors);
  const initial=await seed(page,{search:scenario.id,location:scenario.location,quest:scenario.quest,event:scenario.event,
   actions:2,searchLimit:1,online});
  initial.game.encDeck=await page.evaluate(ids=>{
   g.encDeck=ids.map(id=>structuredClone(ENCS.find(card=>card.id===id)));return structuredClone(g.encDeck);
  },starting);
  if(peer){
   fs.writeFileSync(file,JSON.stringify({room,state:initial}));
   await open(peer,server.url,errors);await join(page,'Garruk');await join(peer,'Rowan');
  }
  const before=await page.evaluate(inspectionSearchView);
  expect(before).toEqual({gold:100,actions:2,searches:0,searchDeck:[scenario.id],searchDiscard:[],deck:starting,discard:[]});
  await drawSearch(page,scenario.id,scenario.name);
  await page.locator('#resolveSearch').click();
  if(scenario.id==='SD094'){
   await chooseSearchButton(page,scenario.name,'Scout Patrol',prompts);
   await expect(page.getByRole('dialog',{name:scenario.name,exact:true})).toContainText('Choose the next card');
   await chooseSearchButton(page,scenario.name,'Goblin Roadblock',prompts);
  }else{
   if(scenario.id==='SD025'&&!scenario.empty)await chooseSearchButton(page,scenario.name,
    scenario.answer==='skip'?'Skip inspection':'Look at top card',prompts);
   if(scenario.answer&&scenario.answer!=='skip')await chooseSearchButton(page,scenario.name,
    scenario.answer==='bottom'?'Put on bottom':'Keep on top',prompts);
  }
  await page.waitForFunction(()=>!pSearch&&!pEnc);
  const expected={...before,gold:100+(scenario.gold??10),actions:1,searches:1,deck:scenario.deck??starting,
   searchDeck:[],searchDiscard:[scenario.id]};
  const check=client=>expect.poll(()=>client.evaluate(inspectionSearchView)).toEqual(expected);
  await check(page);
  const settled=await page.evaluate(inspectionSearchView);
  if(scenario.id==='SD094'){
   expect(prompts).toHaveLength(2);expect(prompts[0]).toContain('Goblin Roadblock');
   expect(prompts[0]).toContain('Quiet Road');expect(prompts[0]).toContain('Scout Patrol');expect(prompts[0]).not.toContain('Wolf Pack');
  }else{
   const expectedPrompts=[];
   if(scenario.id==='SD025'&&!scenario.empty)expectedPrompts.push(expect.stringContaining('You may look at the top Encounter card.'));
   if(scenario.answer&&scenario.answer!=='skip')expectedPrompts.push(expect.stringContaining('Top Encounter card: Goblin Roadblock'));
   expect(prompts).toEqual(expectedPrompts);
  }
  if(peer){
   await check(peer);
   const disk=JSON.parse(fs.readFileSync(file,'utf8')).state;
   expect(await peer.evaluate(inspectionSearchView,disk.game)).toEqual(expected);
   expect(disk.explorationAuthority3305.pendingByHero.Garruk).toBeUndefined();
   await peer.close();peer=await peerContext.newPage();await open(peer,server.url,errors);await join(peer,'Rowan');await check(peer);
  }else{
   const save=path.join(server.dir,'inspection-search.ascendance.json');
   await saveFile(page,save);await loadFileAfterReload(page,save);await check(page);
  }
  expect(errors).toEqual([]);
  await info.attach('paid-encounter-deck-inspection',{contentType:'application/json',
   body:JSON.stringify({scenario,online,prompts,before,settled,restored:await (peer??page).evaluate(inspectionSearchView)})});
 }finally{if(peerContext)await peerContext.close()}
});

async function encounterPending(page, encounterId = 'EN030', name = 'Quiet Road') {
  await page.waitForFunction(encounterId => pEnc?.card?.id === encounterId, encounterId);
  await expect(page.locator('#encName')).toHaveText(name);
  await expect(page.locator('#resolveEnc')).toBeEnabled();
}

async function saveFile(page, destination) {
  const downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save Game', exact: true }).click();
  await (await downloading).saveAs(destination);
  return JSON.parse(fs.readFileSync(destination, 'utf8')).state;
}

async function loadFileAfterReload(page, file) {
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.ascEncounterDeck33624 && window.ascDowntime33622);
  const choosing = page.waitForEvent('filechooser');
  await page.evaluate(() => {
    lobbySetMultiplayerControls('local', 'LOCAL-SIGNAL', 'Garruk');
    lobbyLoadGame();
  });
  await (await choosing).setFiles(file);
  await expect(page.locator('#gameLobby')).toHaveClass(/\bhidden\b/);
}

function replicaCraftView() {
  const ids = ['LT032', 'LT073', 'LT069'];
  const held = id => g.inventory.Garruk.filter(row => row.id === id).reduce((sum, row) => sum + row.qty, 0);
  return {
    quest: g.campaign.currentQuest, site: g.tiles['0,0'].id, instance: g.campaign.instanceId32537,
    learned: g.campaign.goblinSignalMethods1061 === true,
    held: Object.fromEntries(ids.map(id => [id, held(id)])), stock: g.lootDeck, spent: g.lootDiscard,
    gold: g.gold, actions: heroActionCount('Garruk'), items: g.partyQuestItems,
  };
}

async function checkCrafting(page, learned, earned = false) {
  // Move the restored campaign to a completed-quest Downtime with the actual L088 Workbench.
  await page.evaluate(earned => {
    if (!ascMasterworksDowntimeCapability1061.enabled(g)) throw Error('Restored Masterworks campaign is unavailable.');
    const site = structuredClone(LOCS.find(tile => tile.id === 'L088'));
    Object.assign(site, { revealed: true, visited: true, revealResolved: true, enemies: [] });
    g.tiles = { '0,0': site };
    if (earned) Object.assign(g.campaign, { currentQuest: 'Q025', activeEvent: 'WE009' });
    const quest = g.campaign.currentQuest;
    const day = earned ? 15 : 1;
    const outcome = { quest, day, outcome: 'Completed' };
    Object.assign(g.campaign, {
      day: day + 1, downtime: true, lastQuestOutcome: outcome, history: [...(g.campaign.history || []), outcome],
      afterQuestExplore32920: { active: false }, afterQuestExploreDismissed32920: { [quest]: true },
      serviceAccess: { L088: true }, professionMastery3280: { Artificing: 4 }, factionReputation3342: {},
    });
    g.campaign.questStatus[quest] = 'Completed';
    // The Council Workshop was declined on an earlier visit in this campaign.
    ascFirstVisit1061.campaignState(g).used.L088 = { hero: 'Garruk', quest, day, declined: true };
    if (!earned) for (const material of ['LT032', 'LT073', 'LT069']) addInventoryItem('Garruk', material, 'loot', 1);
    render();
  }, earned);
  await page.getByRole('button', { name: 'Downtime: Shop / Sell / Trade / Craft / Equipment', exact: true }).click();
  await page.locator('#invTabDowntime').click();
  const activity = page.locator('[data-downtime-hero33622="Garruk"]');
  await activity.getByRole('button', { name: 'Craft', exact: true }).click();
  await expect(activity).toContainText('Chosen: Craft');
  await page.locator('#invTabCrafting').click();
  await page.locator('#craftSearch').fill('CR166');
  const recipe = page.locator('#craftingList .craftRecipe').filter({ hasText: 'CR166 — Goblin Signal Replica' });
  await expect(recipe).toContainText('Tool: Workbench');
  await expect(recipe.locator('.craftMeta')).toContainText('Tier III · 3 Actions · 25 Gold');
  for (const material of ['Copper Ore', 'Goblin Banner Scrap', 'Runic Ink']) {
    await expect(recipe).toContainText(`${material} x1`);
  }
  const button = recipe.getByRole('button', { name: 'Craft', exact: true });
  if (!learned) {
    await expect(recipe).toContainText(/Discover Goblin signal methods/i);
    await expect(button).toBeDisabled();
    return;
  }
  const before = await page.evaluate(replicaCraftView);
  const expectedGold = before.gold - 25;
  await expect(button).toBeEnabled();
  await button.click();
  await expect.poll(() => page.evaluate(() => ({
    gold: g.gold, replicas: g.partyQuestItems.filter(id => id === 'CRAFT:CR166:Goblin Signal Replica').length,
    remainingMaterials: g.inventory.Garruk.filter(item => ['LT032', 'LT073', 'LT069'].includes(item.id)),
  }))).toEqual({ gold: expectedGold, replicas: 1, remainingMaterials: [] });
  return { before, after: await page.evaluate(replicaCraftView) };
}

signalTest('SD069 solo saves preserve the pending Encounter and its earned crafting unlock', async ({ page, server }) => {
  const errors = [];
  await open(page, server.url, errors);
  await seed(page);
  const before = await current(page);
  expect(before).toMatchObject({ learned: false, lootDeck: [reward, reward], encounterDiscard: [], searches: 0 });
  await drawSearch(page, 'SD069', 'Goblin Signal Flags');
  expect(await current(page)).toEqual(before);
  await page.locator('#resolveSearch').click();
  await encounterPending(page);
  expect(await page.evaluate(() => pEnc.severity - pEnc.baseRoll - worldEncounterSeverityModifier())).toBe(1);

  const waiting = { ...before, searches: 1 };
  const pendingFile = path.join(server.dir, 'signal-pending.ascendance.json');
  const pending = await saveFile(page, pendingFile);
  expect(pending.pending.pEnc.card.id).toBe('EN030');
  expect(outcome(pending.game, reward)).toEqual(waiting);
  await loadFileAfterReload(page, pendingFile);
  await encounterPending(page);
  expect(await current(page)).toEqual(waiting);

  await page.locator('#resolveEnc').click();
  await page.waitForFunction(() => !pEnc);
  const earned = { ...waiting, learned: true, rewardCount: before.rewardCount + 1, lootDeck: [reward], encounterDiscard: ['EN030'] };
  await expect.poll(() => current(page)).toEqual(earned);
  const earnedFile = path.join(server.dir, 'signal-earned.ascendance.json');
  const save = await saveFile(page, earnedFile);
  expect(save.pending.pEnc).toBeFalsy();
  expect(outcome(save.game, reward)).toEqual(earned);
  await loadFileAfterReload(page, earnedFile);
  expect(await current(page)).toEqual(earned);
  await checkCrafting(page, true);
  expect(errors).toEqual([]);
});

signalTest('SD057 ordinary Search and the same Travel Encounter leave Goblin Signal Replica undiscovered', async ({ page, server }) => {
  const errors = [];
  await open(page, server.url, errors);
  await seed(page, { search: 'SD057' });
  const before = await current(page);
  await drawSearch(page, 'SD057', 'False Cache');
  await page.locator('#resolveSearch').click();
  await encounterPending(page);
  await page.locator('#resolveEnc').click();
  await page.waitForFunction(() => !pEnc);
  expect(await current(page)).toEqual({ ...before, learned: false, encounterDiscard: ['EN030'], searches: 1 });
  await checkCrafting(page, false);
  expect(errors).toEqual([]);
});

signalTest('SD069 restored combat awards the crafting unlock and one Loot after the last enemy falls', async ({ page, server }) => {
  const errors = [];
  await open(page, server.url, errors);
  await seed(page, { encounter: 'EN003' });
  const before = await current(page);
  await drawSearch(page, 'SD069', 'Goblin Signal Flags');
  await page.locator('#resolveSearch').click();
  await encounterPending(page, 'EN003', 'Scout Patrol');
  await page.locator('#resolveEnc').click();
  await page.waitForFunction(() => !pEnc && g.tiles['0,0'].enemies.some(enemy => enemy.hp > 0));
  const waiting = { ...before, learned: false, encounterDiscard: [], searches: 1 };
  expect(await current(page)).toEqual(waiting);

  const file = path.join(server.dir, 'signal-combat.ascendance.json');
  expect(outcome((await saveFile(page, file)).game, reward)).toEqual(waiting);
  await loadFileAfterReload(page, file);
  expect(await current(page)).toEqual(waiting);
  const livingEnemies = () => page.evaluate(() => g.tiles['0,0'].enemies.filter(enemy => enemy.hp > 0).length);
  const count = await livingEnemies();
  expect(count).toBeGreaterThan(0);
  // Give the player enough Actions and leave each real spawned enemy ready for a finishing attack.
  await page.evaluate(count => {
    runtimeHeroState('Garruk').actions = count;
    for (const enemy of g.tiles['0,0'].enemies) enemy.hp = 1;
    render();
  }, count);
  for (let remaining = count; remaining > 0; remaining--) {
    const attack = page.locator('#attack');
    await expect(attack).toBeEnabled();
    await attack.click();
    await expect.poll(livingEnemies).toBe(remaining - 1);
    if (remaining > 1) expect(await current(page)).toEqual(waiting);
  }
  const earned = { ...waiting, learned: true, rewardCount: before.rewardCount + 1, lootDeck: [reward], encounterDiscard: ['EN003'] };
  await expect.poll(() => current(page)).toEqual(earned);
  await page.evaluate(() => {
    encounterCompletion320();
    encounterCompletion320();
  });
  expect(await current(page)).toEqual(earned);
  expect(errors).toEqual([]);
});

signalTest('SD069 room Encounter survives actor rejoin and shares one earned reward with both clients', async ({ browser, server }) => {
  const errors = [];
  const actorContext = await browser.newContext();
  const peerContext = await browser.newContext();
  try {
    let actor = await actorContext.newPage();
    const peer = await peerContext.newPage();
    await Promise.all([open(actor, server.url, errors), open(peer, server.url, errors)]);
    const initial = await seed(actor, { online: true });
    fs.writeFileSync(path.join(server.dir, `${room}.json`), JSON.stringify({ room, state: initial }));
    await join(actor, 'Garruk');
    await join(peer, 'Rowan');
    await actor.waitForFunction(() => ascRoomTurn33618.state()?.turnHero === 'Garruk');
    const before = outcome((await canonical(peer)).game, reward);
    await drawSearch(actor, 'SD069', 'Goblin Signal Flags');
    await actor.locator('#resolveSearch').click();
    await encounterPending(actor);
    expect(await actor.evaluate(() => pEnc.severity - pEnc.baseRoll - worldEncounterSeverityModifier())).toBe(1);
    const waiting = { ...before, learned: false, searches: 1 };
    const pending = await canonical(peer);
    expect(pending.explorationAuthority3305.pendingByHero.Garruk.card.id).toBe('EN030');
    expect(outcome(pending.game, reward)).toEqual(waiting);

    await actor.close();
    actor = await actorContext.newPage();
    await open(actor, server.url, errors);
    await join(actor, 'Garruk');
    await encounterPending(actor);
    expect(await current(actor)).toEqual(waiting);
    await actor.locator('#resolveEnc').click();
    await actor.waitForFunction(() => !pEnc);
    const earned = { ...waiting, learned: true, rewardCount: before.rewardCount + 1, lootDeck: [reward], encounterDiscard: ['EN030'] };
    await expect.poll(() => current(actor)).toEqual(earned);
    await expect.poll(() => current(peer)).toEqual(earned);
    const settled = await canonical(peer);
    expect(settled.explorationAuthority3305.pendingByHero.Garruk).toBeUndefined();
    expect(outcome(settled.game, reward)).toEqual(earned);

    await actor.close();
    actor = await actorContext.newPage();
    await open(actor, server.url, errors);
    await join(actor, 'Garruk');
    expect(await current(actor)).toEqual(earned);
    expect(await actor.evaluate(() => !pEnc)).toBe(true);
    expect(errors).toEqual([]);
  } finally {
    await Promise.all([actorContext.close(), peerContext.close()]);
  }
});

for (const online of [false, true]) {
  signalTest(`SD072 Goblin War Party adds its printed +2 exactly once in ${online ? 'a room' : 'solo'}`, async ({ page, browser, server }) => {
    const errors = [];
    await open(page, server.url, errors);
    const initial = await seed(page, { search: 'SD072', online });
    const peer = online ? await browser.newPage() : null;
    try {
      if (peer) {
        fs.writeFileSync(path.join(server.dir, `${room}.json`), JSON.stringify({ room, state: initial }));
        await open(peer, server.url, errors);
        await join(page, 'Garruk');
        await join(peer, 'Rowan');
        await page.waitForFunction(() => ascRoomTurn33618.state()?.turnHero === 'Garruk');
      }

      await drawSearch(page, 'SD072', 'Goblin War Party');
      await page.locator('#resolveSearch').click();
      await encounterPending(page);
      const rolled = await page.evaluate(() => ({
        actual: pEnc.severity,
        expected: Math.max(1, pEnc.baseRoll + worldEncounterSeverityModifier() + 2),
        modifier: pEnc.origin.searchSeverityMod,
        searches: g.tiles['0,0'].searchCount,
      }));
      expect(rolled.modifier).toBe(2);
      expect(rolled.actual).toBe(rolled.expected);
      expect(rolled.searches).toBe(1);

      if (peer) {
        const persisted = await canonical(peer);
        const pending = persisted.explorationAuthority3305.pendingByHero.Garruk;
        expect(pending).toMatchObject({ kind: 'encounter', severity: rolled.expected, card: { id: 'EN030' } });
        expect(persisted.game.tiles['0,0'].searchCount).toBe(1);
      }

      await page.locator('#resolveEnc').click();
      await page.waitForFunction(() => !pEnc);
      expect(await current(page)).toMatchObject({ learned: false, encounterDiscard: ['EN030'], searches: 1 });
      if (peer) await expect.poll(() => current(peer)).toMatchObject({ learned: false, encounterDiscard: ['EN030'], searches: 1 });
      expect(errors).toEqual([]);
    } finally {
      if (peer) await peer.close();
    }
  });
}

const directTravelSearches = [
  {search:'SD060',name:'Alarm Bell',location:'L010',modifier:1},
  {search:'SD061',name:'Fresh Goblin Tracks',location:'L001',modifier:0},
  {search:'SD063',name:'Distant War Horn',location:'L001',modifier:1},
  {search:'SD066',name:'Broken Barricade',location:'L006',modifier:-1},
  {search:'SD067',name:'Echoing Growl',location:'L012',modifier:0},
  {search:'SD071',name:'Unnatural Silence',location:'L001',modifier:1},
  {search:'SD071',name:'Unnatural Silence',location:'L001',modifier:1,fixed:2},
  {search:'SD066',name:'Broken Barricade',location:'L006',modifier:-1,fixed:5},
  {search:'SD066',name:'Broken Barricade',location:'L006',modifier:-1,fixed:1},
];

for (const scenario of directTravelSearches) for (const online of [false, true]) {
  signalTest(`${scenario.search} draws one ${scenario.fixed ? 'fixed '+scenario.fixed : 'rolled'} Encounter immediately in ${online ? 'a room' : 'solo'}`, async ({ page, browser, server }) => {
    const errors = [];
    await open(page, server.url, errors);
    const initial = await seed(page, { ...scenario, online });
    const peer = online ? await browser.newPage() : null;
    try {
      if (peer) {
        fs.writeFileSync(path.join(server.dir, `${room}.json`), JSON.stringify({ room, state: initial }));
        await open(peer, server.url, errors);
        await join(page, 'Garruk');
        await join(peer, 'Rowan');
        await page.waitForFunction(() => ascRoomTurn33618.state()?.turnHero === 'Garruk');
      }
      await drawSearch(page, scenario.search, scenario.name);
      const hands=(game=g)=>Object.fromEntries(game.partyHeroes.map(hero=>{
        const state=game.heroRuntimeStates[hero];
        return [hero,{hand:state.hand.map(card=>card.uid),deck:state.deck.map(card=>card.uid)}];
      }));
      const before=scenario.search==='SD071'?await page.evaluate(hands):null;
      await page.locator('#resolveSearch').click();
      await encounterPending(page);
      const taken = await page.evaluate(() => ({
        severity:pEnc.severity, base:pEnc.baseRoll, world:worldEncounterSeverityModifier(),
        searchCount:g.tiles['0,0'].searchCount, actions:heroActionCount('Garruk'),
        next:Number(g.searchNextEncounterMod||0), queued:g.encDeck.length,
      }));
      const expected = Math.max(1, (scenario.fixed ?? taken.base+taken.world) + scenario.modifier);
      expect(taken).toMatchObject({severity:expected,searchCount:1,actions:2,next:0,queued:0});
      const expectedHands=before&&Object.fromEntries(Object.entries(before).map(([hero,{hand,deck}])=>{
        expect(deck.length).toBeGreaterThan(0);
        return [hero,{hand:[...hand,deck[0]],deck:deck.slice(1)}];
      }));
      if(expectedHands)await expect.poll(()=>page.evaluate(hands)).toEqual(expectedHands);
      if(peer){
        const state=await canonical(peer);
        expect(state.explorationAuthority3305.pendingByHero.Garruk).toMatchObject({kind:'encounter',severity:expected,card:{id:'EN030'}});
        expect(state.game.tiles['0,0'].searchCount).toBe(1);
        if(expectedHands)expect(await peer.evaluate(hands,state.game)).toEqual(expectedHands);
      }
      await page.locator('#resolveEnc').click();
      await page.waitForFunction(() => !pEnc);
      const settled={encounterDiscard:['EN030'],searches:1};
      expect(await current(page)).toMatchObject(settled);
      if(peer)await expect.poll(()=>current(peer),{timeout:15000}).toMatchObject(settled);
      if(expectedHands)expect(await page.evaluate(hands)).toEqual(expectedHands);
      expect(errors).toEqual([]);
    }finally{ if(peer)await peer.close(); }
  });
}

function suppressedSearchState(game = g) {
  return {
    quest:game.campaign.currentQuest, event:game.campaign.activeEvent, gold:game.gold,
    site:game.tiles['0,0'].id, searches:game.tiles['0,0'].searchCount, searchLimit:game.tiles['0,0'].searchLimit,
    encDeck:game.encDeck, encDiscard:game.encDiscard, lootDeck:game.lootDeck,
    linkedSearches:Object.values(game.searchTravelGold1061?.entries||{}),
    goblinSignalMethods:game.campaign.goblinSignalMethods1061===true,
    goblinSignalBattles:Object.keys(game.goblinSignalBattles1061||game.goblinSignalLocalBattles1061||[]),
    lantern:(game.inventory?.Garruk||[]).filter(row=>row.id==='LT137').reduce((total,row)=>total+row.qty,0),
    lanternAmbush:game.lanternAmbush1061??null,
    enemies:game.tiles['0,0'].enemies,
    guarded:game.partyHeroes.filter(hero=>(game.heroRuntimeStates[hero].conditions||[]).some(condition=>
      (typeof condition==='string'?condition:condition.name)==='Guarded')),
    health:Object.fromEntries(game.partyHeroes.map(hero=>[hero,game.heroRuntimeStates[hero].hp])),
    potionCount:(game.inventory?.Garruk||[]).filter(row=>row.id==='LT002').reduce((sum,row)=>sum+row.qty,0),
    preparedAmbush:!!game.preparedAmbush1061,
    hands:Object.fromEntries(game.partyHeroes.map(hero=>{
      const state=game.heroRuntimeStates[hero];
      return [hero,{hand:state.hand.map(card=>card.uid||card.id),deck:state.deck.map(card=>card.uid||card.id)}];
    })),
  };
}

function smugglerStashSearchCards(game=g){
  const physical=({id,uid})=>({id,uid});
  return {deck:game.searchDeck.map(physical),discard:(game.partySearchDiscard1058||[]).map(physical)};
}
const paidSmugglerStash={deck:[],discard:[{id:'SD014',uid:'sd014-physical-search'}]};

const preDrawSearchCases=[
  {search:'SD014',name:"Smuggler's Stash",location:'L012',gold:25,loot:1,earlier:{quest:'Q003',event:'WE001',location:'L017'}},
  {search:'SD050',name:'Goblin Trap',location:'L006',damage:1,earlier:{quest:'Q004',event:'WE002',location:'L006'}},
];
function withSearchEffects(before,scenario){
  return {...before,searches:1,gold:before.gold+(scenario.gold??0),
    health:{...before.health,Garruk:before.health.Garruk-(scenario.damage??0)},
    potionCount:before.potionCount+(scenario.loot??0),lootDeck:before.lootDeck.slice(scenario.loot??0),preparedAmbush:!!scenario.ambush};
}

for(const scenario of [
  ...preDrawSearchCases,
  { search:'SD057', name:'False Cache', gold:10 },
  { search:'SD060', name:'Alarm Bell', location:'L006' },
  { search:'SD061', name:'Fresh Goblin Tracks', gold:0 },
  { search:'SD062', name:'Arrows in the Bark', encounter:'EN002', lantern:true },
  { search:'SD063', name:'Distant War Horn' },
  { search:'SD064', name:'Predator Signs', encounter:'EN012', fixed:1 },
  { search:'SD065', name:'Goblin Campfire Smoke', encounter:'EN003', fixed:1 },
  { search:'SD066', name:'Broken Barricade', location:'L006' },
  { search:'SD067', name:'Echoing Growl', location:'L012' },
  { search:'SD068', name:'Scattered Bones', encounter:'EN004', fixed:1 },
  { search:'SD069', name:'Goblin Signal Flags', location:'L006', encounter:'EN003', fixed:3 },
  { search:'SD070', name:'Ransacked Wagon', location:'L000', encounter:'EN008', fixed:1 },
  { search:'SD071', name:'Unnatural Silence', fixed:2 },
  { search:'SD072', name:'Goblin War Party', location:'L020', encounter:'EN003' },
  { search:'SD073', name:'Beast Territory', encounter:'EN030', followUp:{id:'EN004',fixed:1} },
  { search:'SD073', name:'Beast Territory', encounter:'EN004', followUp:{id:'EN030',fixed:1}, startingBeast:true },
  { search:'SD074', name:'Enemy Scouts', encounter:'EN003', fixed:1 },
  { search:'SD075', name:'Prepared Ambush', ambush:true },
  { search:'SD090', name:'Missing Patrol', gold:0 },
])for(const online of [false,true]){
  signalTest(`${scenario.search} Q010 WE004 paid Search suppresses the Travel draw in ${online?'two clients':'solo'}${scenario.startingBeast?' with a Beast on top':''}`,async({page,browser,server},info)=>{
    const errors=[], encounterCommands=[];
    page.on('websocket',socket=>socket.on('framesent',({payload})=>{
      const packet=JSON.parse(String(payload));
      if(packet.type==='EXPLORATION_COMMAND'&&packet.data?.op==='ENCOUNTER_DRAW')encounterCommands.push(packet.data.op);
    }));
    await open(page,server.url,errors);
    const initial=await seed(page,{location:'L001',...scenario,actions:1,quest:'Q010',event:'WE004',searchLimit:1,online});
    const peer=online?await browser.newPage():null;
    const file=path.join(server.dir,`${room}.json`);
    try{
      if(peer){
        fs.writeFileSync(file,JSON.stringify({room,state:initial}));
        await open(peer,server.url,errors);
        await join(page,'Garruk');
        await join(peer,'Rowan');
        await page.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Garruk');
      }
      const before=await page.evaluate(suppressedSearchState);
      expect(before).toMatchObject({quest:'Q010',event:'WE004',gold:100,searches:0,searchLimit:1,site:scenario.location??'L001',
        encDeck:[{id:scenario.encounter??'EN030'},...(scenario.followUp?[{id:scenario.followUp.id}]:[])],
        encDiscard:[],linkedSearches:[],preparedAmbush:false,
        goblinSignalMethods:false,goblinSignalBattles:[],
        lantern:Number(!!scenario.lantern),lanternAmbush:null,enemies:[],guarded:scenario.damage?['Garruk']:[]});
      const openingRound=await page.evaluate(()=>g.round);
      expect(await page.evaluate(()=>heroActionCount('Garruk'))).toBe(1);
      await drawSearch(page,scenario.search,scenario.name);
      await expect.poll(()=>page.evaluate(()=>({round:g.round,actions:heroActionCount('Garruk')})))
        .toEqual({round:openingRound,actions:0});
      expect(await page.evaluate(()=>g.gold)).toBe(before.gold);
      await page.locator('#resolveSearch').click();
      const expected=withSearchEffects(before,scenario);
      for(const client of [page,peer].filter(Boolean)){
        await expect.poll(()=>client.evaluate(suppressedSearchState)).toEqual(expected);
        if(scenario.search==='SD014')await expect.poll(()=>client.evaluate(smugglerStashSearchCards)).toEqual(paidSmugglerStash);
        await expect.poll(async()=>{
          const settled=await client.evaluate(()=>({search:!!pSearch,encounter:!!pEnc,round:g.round,
            phase:g.phase,actions:heroActionCount('Garruk')}));
          const stillPaid=settled.round===openingRound&&settled.actions===0;
          const nextSoloRound=!online&&settled.round===openingRound+1&&settled.phase==='Hero Phase'&&settled.actions===3;
          return !settled.search&&!settled.encounter&&(stillPaid||nextSoloRound);
        }).toBe(true);
      }
      if(peer){
        const state=await canonical(peer);
        expect(suppressedSearchState(state.game)).toEqual(expected);
        expect(state.explorationAuthority3305.pendingByHero.Garruk).toBeUndefined();
        expect(suppressedSearchState(JSON.parse(fs.readFileSync(file,'utf8')).state.game)).toEqual(expected);
      }
      expect(encounterCommands).toEqual([]);
      expect(errors).toEqual([]);
      const searchCards=scenario.search==='SD014'?await page.evaluate(smugglerStashSearchCards):undefined;
      await info.attach('we004-search-receipt',{body:JSON.stringify({before,after:await page.evaluate(suppressedSearchState),encounterCommands,searchCards}),contentType:'application/json'});
    }finally{if(peer)await peer.close();}
  });
}

for(const scenario of preDrawSearchCases)for(const online of [false,true]){
  signalTest(`${scenario.search} applies the printed pre-draw effect before the earlier Travel Encounter in ${online?'two clients':'solo'}`,
    async({page,browser,server},info)=>{
      const errors=[];
      await open(page,server.url,errors);
      const state=await seed(page,{search:scenario.search,...scenario.earlier,fixed:1,actions:1,searchLimit:1,online});
      const peer=online?await browser.newPage():null;
      try{
        if(peer){
          fs.writeFileSync(path.join(server.dir,`${room}.json`),JSON.stringify({room,state}));
          await open(peer,server.url,errors);
          await join(page,'Garruk');await join(peer,'Rowan');
          await page.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Garruk');
        }
        const before=await page.evaluate(suppressedSearchState);
        expect(before).toMatchObject({quest:scenario.earlier.quest,event:scenario.earlier.event,site:scenario.earlier.location,searches:0,
          gold:100,encDeck:[{id:'EN030'}],encDiscard:[],guarded:scenario.damage?['Garruk']:[]});
        await drawSearch(page,scenario.search,scenario.name);
        await page.locator('#resolveSearch').click();
        await encounterPending(page);
        const beforeSetup={...withSearchEffects(before,scenario),encDeck:[]};
        const read=async()=>peer?suppressedSearchState((await canonical(peer)).game):page.evaluate(suppressedSearchState);
        await expect.poll(read).toEqual(beforeSetup);
        await expect.poll(()=>page.evaluate(suppressedSearchState)).toEqual(beforeSetup);
        const beforeTravelCards=scenario.search==='SD014'?await page.evaluate(smugglerStashSearchCards):undefined;
        if(beforeTravelCards){
          expect(beforeTravelCards).toEqual(paidSmugglerStash);
          if(peer)expect(smugglerStashSearchCards((await canonical(peer)).game)).toEqual(paidSmugglerStash);
        }
        expect(await page.evaluate(()=>heroActionCount('Garruk'))).toBe(0);
        await page.locator('#resolveEnc').click();
        await page.waitForFunction(()=>!pEnc);
        const after=await read();
        expect(after).toMatchObject({gold:beforeSetup.gold,potionCount:beforeSetup.potionCount,searches:1,encDiscard:[{id:'EN030'}]});
        expect(errors).toEqual([]);
        const afterTravelCards=scenario.search==='SD014'?await page.evaluate(smugglerStashSearchCards):undefined;
        if(afterTravelCards){
          expect(afterTravelCards).toEqual(paidSmugglerStash);
          if(peer)expect(smugglerStashSearchCards((await canonical(peer)).game)).toEqual(paidSmugglerStash);
        }
        await info.attach('predraw-search-receipt',{body:JSON.stringify({before,beforeSetup,after,beforeTravelCards,afterTravelCards}),contentType:'application/json'});
      }finally{if(peer)await peer.close();}
    });
}

for(const scenario of [{quest:'Q004',event:'WE002'},{quest:'Q010',event:'WE004'}])for(const online of [false,true]){
  signalTest(`SD050 ${scenario.quest} lethal paid Search commits Quest Defeat in ${online?'two clients':'solo'}`,async({page,browser,server},info)=>{
    const errors=[],socketCommands=[];
    page.on('websocket',socket=>socket.on('framesent',({payload})=>{
      const packet=JSON.parse(String(payload));
      socketCommands.push(packet.data?.op||packet.type);
    }));
    await open(page,server.url,errors);
    await seed(page,{search:'SD050',location:'L006',fixed:1,actions:1,...scenario,searchLimit:1,online});
    const state=await page.evaluate(online=>{
      runtimeHeroState('Garruk').hp=1;
      if(online){
        runtimeHeroState('Rowan').hp=0;
        g.campaign.heroFates={Rowan:{status:'Downed',quest:g.campaign.currentQuest,day:g.campaign.day}};
      }
      render();
      const save=serializableGameState();
      if(online)save.game.roomAuthority3300={version:'3.36.21',round:g.round,phase:'Hero Phase',turnHero:'Garruk',
       started:{Garruk:true,Rowan:true},actions:{Garruk:1,Rowan:0},startSeqByHero:{Garruk:1,Rowan:1},
       passed:{Garruk:false,Rowan:false},activationSeq:1,seq:4};
      save.adventureStarted32723=save.game.adventureStarted32723=true;
      return save;
    },online);
    const peer=online?await browser.newPage():null;
    const file=path.join(server.dir,`${room}.json`);
    try{
      if(peer){
        fs.writeFileSync(file,JSON.stringify({room,state}));
        await open(peer,server.url,errors);
        await join(page,'Garruk');await join(peer,'Rowan');
        await page.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Garruk');
      }
      const before=await page.evaluate(()=>({health:runtimeHeroState('Garruk').hp,actions:heroActionCount('Garruk'),
       day:g.campaign.day,outcome:g.campaign.lastQuestOutcome??null,travel:g.encDeck.map(card=>card.id)}));
      expect(before).toMatchObject({health:1,actions:1,outcome:null,travel:['EN030']});
      await drawSearch(page,'SD050','Goblin Trap');
      await expect.poll(()=>page.evaluate(()=>heroActionCount('Garruk'))).toBe(0);
      await page.locator('#resolveSearch').click();
      const view=game=>{
        const roster=game.partyHeroes;
        return {outcome:game.campaign.lastQuestOutcome??null,downtime:game.campaign.downtime,
          history:(game.campaign.history||[]).filter(row=>row.outcome==='Failed').map(row=>({quest:row.quest,day:row.day})),
          pendingDefeat:game.goblinTrapQuestDefeat1061??null,party:roster,
          campaignEnded:!!game.campaign.campaignEnded,defeat:!!game.campaign.goblinUprisingDefeat1061,
          falls:(game.campaign.effects||[]).includes('Stonebrook Falls')
        };
      };
      const campaignDefeat=scenario.event==='WE004';
      const expected={outcome:{quest:scenario.quest,day:before.day,outcome:'Failed'},downtime:true,
        history:[{quest:scenario.quest,day:before.day}],pendingDefeat:null,
        campaignEnded:campaignDefeat,defeat:campaignDefeat,falls:false};
      for(const client of [page,peer].filter(Boolean)){
        await expect.poll(async()=>view(await client.evaluate(()=>g)),{timeout:10000}).toMatchObject(expected);
        expect(await client.evaluate(()=>!!pEnc)).toBe(false);
      }
      let saved=null;
      if(peer){
        const canonicalState=await canonical(peer);
        expect(view(canonicalState.game)).toMatchObject(expected);
        saved=view(JSON.parse(fs.readFileSync(file,'utf8')).state.game);
        expect(saved).toMatchObject(expected);
      }
      expect(socketCommands).not.toContain('ENCOUNTER_DRAW');
      expect(socketCommands).not.toContain('ENCOUNTER_RESOLVE');
      expect(errors).toEqual([]);
      await info.attach('goblin-trap-quest-defeat',{body:JSON.stringify({before,after:view(await page.evaluate(()=>g)),saved,socketCommands}),
       contentType:'application/json'});
    }finally{if(peer)await peer.close()}
  });
}

const beastTerritoryEarlierNative=[
  {label:'keeps the first printed Beast',stock:['EN013','EN030','EN004'],picked:'EN013',name:'Boar Charge',remaining:['EN030','EN004']},
  {label:'bottoms Combat for the next printed Beast',stock:['EN025','EN004','EN030'],picked:'EN004',name:'Wolf Pack',remaining:['EN030','EN025']},
  {label:'resolves a non-Beast replacement without a second redraw',stock:['EN025','EN030','EN004'],
   picked:'EN030',name:'Quiet Road',remaining:['EN004','EN025'],peaceful:true},
];
for(const scenario of beastTerritoryEarlierNative)for(const online of [false,true]){
  signalTest(`SD073 earlier paid Search ${scenario.label} in ${online?'two clients':'solo'}`,async({page,browser,server},info)=>{
    const errors=[],encounterCommands=[];
    page.on('websocket',socket=>socket.on('framesent',({payload})=>{
      const packet=JSON.parse(String(payload));
      if(packet.type==='EXPLORATION_COMMAND'&&packet.data?.op==='ENCOUNTER_DRAW')encounterCommands.push(packet.data.op);
    }));
    await open(page,server.url,errors);
    const canonicalSeed=await seed(page,{search:'SD073',encounter:scenario.stock[0],location:'L006',
      quest:'Q004',event:'WE002',actions:3,searchLimit:1,online});
    canonicalSeed.game.encDeck=await page.evaluate(stock=>{
      g.encDeck=stock.map(id=>({...structuredClone(ENCS.find(card=>card.id===id)),fixedSeverity:1,uid:`beast-territory-${id}`}));
      return structuredClone(g.encDeck);
    },scenario.stock);
    const peer=online?await browser.newPage():null;
    const file=path.join(server.dir,`${room}.json`);
    try{
      if(peer){
        fs.writeFileSync(file,JSON.stringify({room,state:canonicalSeed}));
        await open(peer,server.url,errors);await join(page,'Garruk');await join(peer,'Rowan');
        await page.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Garruk');
      }
      const view=(game=g)=>({stock:game.encDeck.map(card=>[card.id,card.uid]),discard:game.encDiscard.map(card=>card.id),
        hp:game.heroRuntimeStates.Garruk.hp,loot:game.lootDeck,site:game.tiles['0,0'].id,searches:game.tiles['0,0'].searchCount});
      const before=await page.evaluate(view);
      expect(before).toMatchObject({stock:scenario.stock.map(id=>[id,`beast-territory-${id}`]),discard:[],site:'L006',searches:0});
      expect(await page.evaluate(()=>heroActionCount('Garruk'))).toBe(3);
      await drawSearch(page,'SD073','Beast Territory');
      await page.locator('#resolveSearch').click();
      await encounterPending(page,scenario.picked,scenario.name);
      const selection=await page.evaluate(()=>({id:pEnc.card.id,uid:pEnc.card.uid,base:pEnc.baseRoll,
        severity:pEnc.severity,actions:heroActionCount('Garruk')}));
      expect(selection).toEqual({id:scenario.picked,uid:`beast-territory-${scenario.picked}`,base:null,severity:1,actions:2});
      const expected={...before,stock:scenario.remaining.map(id=>[id,`beast-territory-${id}`]),searches:1};
      expect(await page.evaluate(view)).toEqual(expected);
      let savedView=null;
      if(peer){
        const state=await canonical(peer);
        expect(state.explorationAuthority3305.pendingByHero.Garruk.card.id).toBe(scenario.picked);
        savedView=await peer.evaluate(view,JSON.parse(fs.readFileSync(file,'utf8')).state.game);
        expect(savedView).toEqual(expected);
      }
      let peaceful=null;
      if(scenario.peaceful){
        await page.locator('#resolveEnc').click();
        await page.waitForFunction(()=>!pEnc);
        peaceful={...expected,hp:expected.hp+1,discard:['EN030']};
        await expect.poll(()=>page.evaluate(view)).toEqual(peaceful);
        if(peer)await expect.poll(()=>peer.evaluate(view)).toEqual(peaceful);
      }
      expect(encounterCommands).toEqual([]);
      expect(errors).toEqual([]);
      await info.attach('beast-territory-earlier-receipt',{body:JSON.stringify({before,selection,
       afterSelection:expected,savedView,peaceful,encounterCommands}),contentType:'application/json'});
    }finally{if(peer)await peer.close()}
  });
}

for(const online of [false,true])for(const beast of [false,true]){
  const encounter=beast?'EN004':'EN030',name=beast?'Wolf Pack':'Quiet Road';
  signalTest(`SD068 Scattered Bones applies Guarded before ${name} setup only for Beast in ${online?'two clients':'solo'}`,
    async({page,browser,server},info)=>{
      const errors=[];
      await open(page,server.url,errors);
      const state=await seed(page,{search:'SD068',location:'L001',encounter,fixed:1,actions:1,quest:'Q003',event:'WE001',online});
      const peer=online?await browser.newPage():null;
      try{
        if(peer){
          fs.writeFileSync(path.join(server.dir,`${room}.json`),JSON.stringify({room,state}));
          await open(peer,server.url,errors);
          await join(page,'Garruk');await join(peer,'Rowan');
          await page.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Garruk');
        }
        const view=(game=g)=>({guarded:game.partyHeroes.filter(hero=>(game.heroRuntimeStates[hero].conditions||[]).some(
          condition=>(typeof condition==='string'?condition:condition.name)==='Guarded')),
          enemies:game.tiles['0,0'].enemies.map(unit=>unit.workbookId||unit.enemyId||unit.type),searches:game.tiles['0,0'].searchCount});
        const expected=beast?(online?['Garruk','Rowan']:['Garruk']):[];
        const before=await page.evaluate(view);
        expect(before).toEqual({guarded:[],enemies:[],searches:0});
        await drawSearch(page,'SD068','Scattered Bones');
        await page.locator('#resolveSearch').click();
        await encounterPending(page,encounter,name);
        const read=async()=>peer?view((await canonical(peer)).game):page.evaluate(view);
        const beforeSetup={guarded:expected,enemies:[],searches:1};
        await expect.poll(read).toEqual(beforeSetup);
        await expect.poll(()=>page.evaluate(view)).toEqual(beforeSetup);
        expect(await page.evaluate(()=>heroActionCount('Garruk'))).toBe(0);
        await page.locator('#resolveEnc').click();
        await expect.poll(read).toEqual({...beforeSetup,enemies:beast?['E020']:[]});
        expect(errors).toEqual([]);
        await info.attach('scattered-bones-receipt',{body:JSON.stringify({before,beforeSetup,after:await read()}),contentType:'application/json'});
      }finally{if(peer)await peer.close();}
    });
}

for(const online of [false,true])for(const fixed of [null,2]){
 signalTest(`SD075 holds voluntary Retreat after ${fixed?'fixed':'rolled'} Quiet Road until a real Enemy defeat in ${online?'a room':'solo'}`,
 async({page,browser,server},info)=>{
  const errors=[],dialogs=[];
  await open(page,server.url,errors);
  page.removeAllListeners('dialog');
  page.on('dialog',dialog=>{
   if(dialog.type()==='alert'){errors.push(dialog.message());return dialog.dismiss()}
   if(dialog.type()==='prompt')return dialog.accept('1');
   if(dialog.type()==='confirm'&&/^Retreat from Q003/.test(dialog.message()))dialogs.push(dialog.message());
   return dialog.dismiss();
  });
  const initial=await seed(page,{search:'SD075',online,location:'L001',actions:4,ambushTarget:true,fixed});
  const peer=online?await browser.newPage():null;
  try{
   if(peer){
    fs.writeFileSync(path.join(server.dir,`${room}.json`),JSON.stringify({room,state:initial}));
    await open(peer,server.url,errors);
    await join(page,'Garruk');
    await join(peer,'Rowan');
    await page.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Garruk');
   }
   await drawSearch(page,'SD075','Prepared Ambush');
   await page.locator('#resolveSearch').click();
   await encounterPending(page);
   const linked=await page.evaluate(()=>({card:pEnc.card.id,base:pEnc.baseRoll,severity:pEnc.severity,
    mode:pEnc.severityMode,world:worldEncounterSeverityModifier(),actions:heroActionCount('Garruk')}));
   expect(linked).toMatchObject({card:'EN030',severity:(fixed??linked.base+linked.world)+1,
    ...(fixed?{base:null,mode:'fixed'}:{}),actions:3});
   await page.locator('#resolveEnc').click();
   if(linked.severity>=3&&linked.severity<=4){
    const respite=page.getByRole('dialog',{name:'Quiet Road',exact:true});
    await respite.getByRole('button',{name:'Continue without Rest',exact:true}).click();
   }
   await page.waitForFunction(()=>!pEnc&&ascSearchPreparedAmbush1061.blocked(g));
   const retreat=page.locator('#campaignRetreatTop');
   const confirmation=page.getByRole('dialog',{name:'Retreat from Q003?',exact:true});
   await retreat.click();
   await page.waitForFunction(()=>g.adventureLog.some(line=>line.includes(ascSearchPreparedAmbush1061.error)));
   await expect(confirmation).toHaveCount(0);
   expect(dialogs).toEqual([]);
   expect(await page.evaluate(()=>[g.campaign.downtime,g.encDiscard.map(card=>card.id)])).toEqual([false,['EN030']]);
   if(peer)expect((await canonical(peer)).game.preparedAmbush1061?.attempt).toBeTruthy();
   await page.evaluate(()=>runtimeHeroMove(1,0));
   await page.waitForFunction(()=>runtimeHeroState('Garruk').x===1&&!pEnc);
   await expect(page.locator('#attack')).toBeEnabled();
   await page.locator('#attack').click();
   await page.waitForFunction(()=>!g.tiles['1,0'].enemies.some(enemy=>enemy.hp>0)&&!ascSearchPreparedAmbush1061.blocked(g));
   if(peer)await expect.poll(async()=>{
    const {game}=await canonical(peer);
    return [game.tiles['1,0'].enemies.some(enemy=>enemy.hp>0),!!game.preparedAmbush1061];
   }).toEqual([false,false]);
   await retreat.click();
   await confirmation.getByRole('button',{name:'Retreat Quest',exact:true}).click();
   await page.waitForFunction(()=>g.campaign.downtime&&g.campaign.lastQuestOutcome?.outcome==='Retreated');
   expect(dialogs).toEqual([]);
   if(peer)await expect.poll(async()=>(await canonical(peer)).game.campaign.lastQuestOutcome?.outcome).toBe('Retreated');
   await info.attach('prepared-ambush-native', {contentType:'application/json',
    body:JSON.stringify({online,linked,peacefulRetreatBlocked:true,raiderDefeated:true,outcome:'Retreated'})});
   expect(errors).toEqual([]);
  }finally{if(peer)await peer.close()}
 });
}

for(const online of [false,true])for(const scenario of [
 {site:'L005',name:'Ancient Ruins',recovered:1},
 {site:'L032',name:'Ancient Crypt',recovered:0},
]){
 signalTest(`SD095 draws the searching Hero’s own card at ${scenario.name} in ${online?'a room':'solo'}`,
 async({page,browser,server},info)=>{
  const errors=[];
  await open(page,server.url,errors);
  const initial=await seed(page,{search:'SD095',online,location:scenario.site,actions:1});
  const peer=online?await browser.newPage():null;
  const settlement=(game=g)=>{
   const owner=game.heroRuntimeStates.Garruk,ally=game.heroRuntimeStates.Rowan;
   const cardZones=hero=>hero&&({hp:hero.hp,hand:hero.hand.map(card=>card.uid),deck:hero.deck.map(card=>card.uid)});
   return {owner:cardZones(owner),ally:cardZones(ally)??null,actions:owner.actions,
    searchCount:game.tiles['0,0'].searchCount};
  };
  try{
   if(peer){
    fs.writeFileSync(path.join(server.dir,`${room}.json`),JSON.stringify({room,state:initial}));
    await open(peer,server.url,errors);
    await join(page,'Garruk');
    await join(peer,'Rowan');
    await page.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Garruk');
   }
   await drawSearch(page,'SD095','Old Kingdom Inscription');
   const before=await page.evaluate(settlement);
   expect(before.actions).toBe(0);
   expect(before.owner.deck.length).toBeGreaterThan(0);
   await page.locator('#resolveSearch').click();
   await page.waitForFunction(()=>!pSearch);
   const expected={...before,owner:{hp:before.owner.hp+scenario.recovered,
    hand:[...before.owner.hand,before.owner.deck[0]],deck:before.owner.deck.slice(1)},searchCount:1};
   await expect.poll(()=>page.evaluate(settlement)).toEqual(expected);
   if(peer)await expect.poll(async()=>peer.evaluate(settlement,(await canonical(peer)).game)).toEqual(expected);
   await info.attach('old-kingdom-inscription', {contentType:'application/json',
    body:JSON.stringify({online,location:scenario.site,drawn:before.owner.deck[0],recovered:scenario.recovered,searches:1})});
   expect(errors).toEqual([]);
  }finally{if(peer)await peer.close()}
 });
}

for(const scenario of [
 {online:false,recipient:'Garruk',encounter:'EN003',name:'Scout Patrol',scouts:1,cancel:true},
 {online:true,recipient:'Rowan',encounter:'EN003',name:'Scout Patrol',scouts:1,cancel:true,rejoin:true},
 {online:true,recipient:null,encounter:'EN003',name:'Scout Patrol',scouts:1},
 {online:false,recipient:null,encounter:'EN030',name:'Quiet Road',scouts:0},
]){
 signalTest(`SD074 chooses before setup in ${scenario.online?'a room':'solo'} with ${scenario.recipient|| (scenario.scouts?'decline':'no Scouts')}`,
 async({page,browser,server},info)=>{
  const errors=[],choices=[],acks=[],commands=[];
  let owner=page,pausedSetup;
  const openOwner=async client=>{
   client.on('websocket',socket=>{
    socket.on('framereceived',frame=>{
     const message=JSON.parse(String(frame.payload));
     if(message.type==='EXPLORATION_COMMAND_ACK')acks.push(message.data);
    });
    socket.on('framesent',frame=>{
     const message=JSON.parse(String(frame.payload));
     if(message.type==='EXPLORATION_COMMAND'&&message.data.op==='ENEMY_SCOUTS_CHOOSE_1061')commands.push(message.data);
    });
   });
   await open(client,server.url,errors,dialog=>{
    if(dialog.type()!=='prompt'||!dialog.message().startsWith('Enemy Scouts'))return;
    errors.push('Enemy Scouts opened a browser prompt instead of named choices.');
    return dialog.dismiss();
   });
  };
  // Drop the first setup message to rejoin after the real draw is saved, while the Encounter is still pending.
  if(scenario.rejoin)await page.routeWebSocket(/\/ws(?:\?|$)/,connection=>{
   const serverSocket=connection.connectToServer();
   connection.onMessage(raw=>{
    const message=JSON.parse(String(raw));
    if(!pausedSetup&&message.type==='EXPLORATION_COMMAND'&&message.data.op==='ENCOUNTER_RESOLVE'){
     pausedSetup=message.data;return;
    }
    serverSocket.send(raw);
   });
  });
  await openOwner(owner);
  // Quiet Road clears the board, so keep one Action to prevent the next round from drawing or shuffling.
  const remainingActions=scenario.scouts?0:1;
  const initial=await seed(owner,{search:'SD074',encounter:scenario.encounter,online:scenario.online,location:'L001',actions:remainingActions+1,fixed:1});
  const peer=scenario.online?await browser.newPage():null;
  const state=(game=g)=>{
   const cards=Object.fromEntries(game.partyHeroes.map(hero=>{
    const unit=game.heroRuntimeStates[hero];
    return [hero,{hand:unit.hand.map(c=>c.uid),deck:unit.deck.map(c=>c.uid)}];
   }));
   return {cards,total:game.tiles['0,0'].enemies.filter(enemy=>enemy.hp>0).length,
    scouts:game.tiles['0,0'].enemies.filter(enemy=>enemy.hp>0&&ascEnemyWorld1074.enemyId(enemy)==='E004').length,
    searches:game.tiles['0,0'].searchCount,actions:game.heroRuntimeStates.Garruk.actions};
  };
  const dialog=client=>client.getByRole('dialog',{name:'Enemy Scouts',exact:true});
  try{
   if(peer){
    fs.writeFileSync(path.join(server.dir,`${room}.json`),JSON.stringify({room,state:initial}));
    await open(peer,server.url,errors);
    await join(owner,'Garruk');
    await join(peer,'Rowan');
    await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Garruk');
   }
   await drawSearch(owner,'SD074','Enemy Scouts');
   await owner.locator('#resolveSearch').click();
   await encounterPending(owner,scenario.encounter,scenario.name);
   const serial=await owner.evaluate(()=>pEnc.encounterSerial33621);
   const before=await owner.evaluate(state);
   expect(before).toMatchObject({scouts:0,actions:remainingActions,searches:1,total:0});
   const expectedCards=structuredClone(before.cards);
   const label=scenario.recipient?await owner.evaluate(hero=>heroDisplayName(hero),scenario.recipient):'Decline the draw';
   if(scenario.recipient){
    const zones=expectedCards[scenario.recipient];
    expect(zones.deck.length).toBeGreaterThan(0);
    zones.hand.push(zones.deck.shift());
   }
   await owner.locator('#resolveEnc').click();
   if(scenario.scouts){
    await expect(dialog(owner)).toBeVisible();
    expect(await owner.evaluate(state)).toEqual(before);
    expect(await owner.evaluate(()=>window.ascEncounterEffectsRuntime1070.pending())).toBe(true);
    if(peer){
     await expect(dialog(peer)).toBeHidden();
     const held=await canonical(peer);
     expect(held.explorationAuthority3305.pendingByHero.Garruk).toMatchObject({encounterSerial33621:serial,enemyScouts1061:{owner:'Garruk',decision:null}});
     expect(held.explorationAuthority3305.pendingByHero.Rowan).toBeUndefined();
    }
    if(scenario.cancel){
     await chooseSearchButton(owner,'Enemy Scouts','Cancel',choices);
     await expect(dialog(owner)).toBeHidden();
     await expect.poll(()=>owner.evaluate(()=>window.ascEncounterEffectsRuntime1070.pending())).toBe(false);
     expect(await owner.evaluate(()=>pEnc?.enemyScouts1061?.decision)).toBeNull();
     expect(await owner.evaluate(state)).toEqual(before);
     expect(commands).toHaveLength(0);
     await owner.locator('#resolveEnc').click();
    }
    await chooseSearchButton(owner,'Enemy Scouts',label,choices);
   }
   if(scenario.rejoin){
    await expect.poll(()=>pausedSetup?.encounterSerial33621).toBe(serial);
    const staged=await canonical(peer);
    expect(staged.explorationAuthority3305.pendingByHero.Garruk).toMatchObject({encounterSerial33621:serial,
     enemyScouts1061:{owner:'Garruk',decision:{recipient:scenario.recipient,drawn:1,scouts:1}}});
    expect(await peer.evaluate(state,staged.game)).toEqual({...before,cards:expectedCards});
    const context=owner.context();await owner.close();owner=await context.newPage();
    await openOwner(owner);await join(owner,'Garruk');
    await encounterPending(owner,scenario.encounter,scenario.name);
    expect(await owner.evaluate(()=>pEnc.enemyScouts1061.decision)).toMatchObject({recipient:scenario.recipient,drawn:1});
    expect(await owner.evaluate(state)).toEqual({...before,cards:expectedCards});
    await owner.locator('#resolveEnc').click();
   }
   await owner.waitForFunction(()=>!pEnc);
   await expect(dialog(owner)).toBeHidden();
   const expected={cards:expectedCards,scouts:scenario.scouts,total:scenario.scouts,actions:remainingActions,searches:1};
   await expect.poll(()=>owner.evaluate(state)).toMatchObject(expected);
   if(peer)await expect.poll(async()=>peer.evaluate(state,(await canonical(peer)).game)).toMatchObject(expected);
   expect(choices).toHaveLength(scenario.scouts?1+Number(!!scenario.cancel):0);
   const choice=acks.findIndex(packet=>packet.op==='ENEMY_SCOUTS_CHOOSE_1061');
   if(scenario.online&&scenario.scouts){
    expect(commands).toHaveLength(1);
    expect(commands[0]).toMatchObject({hero:'Garruk',encounterSerial33621:serial,recipient:scenario.recipient});
    expect(choice).toBeGreaterThan(-1);
    expect(acks[choice].result).toMatchObject({recipient:scenario.recipient,drawn:Number(!!scenario.recipient),scouts:1});
    expect(acks.findIndex(packet=>packet.op==='ENCOUNTER_RESOLVE')).toBeGreaterThan(choice);
   }
   await info.attach('enemy-scouts-native', {contentType:'application/json',
    body:JSON.stringify({scenario,choices,pausedSetup,after:await owner.evaluate(state)})});
   expect(errors).toEqual([]);
  }finally{
   if(peer)await peer.close();
   if(owner!==page)await owner.close();
  }
 });
}

for(const scenario of [
 {online:false,answer:'bottom',recycle:true},
 {online:true,answer:'bottom',recycle:true,rejoin:true},
 {online:true,answer:'keep'},
 {online:true,answer:'leave'},
]){
 signalTest(`SD076 ${scenario.answer} on the real Wounded Hunter Search ${scenario.online?'in a room':'in solo'}`,
 async({page,browser,server},info)=>{
  const errors=[],prompts=[];
  let owner=page;
  const choose=label=>chooseSearchButton(owner,'Wounded Hunter',label,prompts);
  await open(owner,server.url,errors);
  const initial=await seed(owner,{search:'SD076',online:scenario.online,location:'L001',actions:3,
   encounter:'EN030',followUp:{id:'EN003',fixed:1}});
  const peer=scenario.online?await browser.newPage():null;
  const view=(game=g)=>({gold:game.gold,actions:game.heroRuntimeStates.Garruk.actions,
   deck:game.encDeck.map(card=>card.id),discard:game.encDiscard.map(card=>card.id),
   searchDeck:game.searchDeck.map(card=>card.id),searchDiscard:(game.partySearchDiscard1058||[]).map(card=>card.id),
   searches:game.tiles['0,0'].searchCount});
  try{
   if(peer){
    fs.writeFileSync(path.join(server.dir,`${room}.json`),JSON.stringify({room,state:initial}));
    await open(peer,server.url,errors);
    await join(owner,'Garruk');
    await join(peer,'Rowan');
    await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Garruk');
   }
   await drawSearch(owner,'SD076','Wounded Hunter');
   expect(await owner.evaluate(view)).toMatchObject({gold:100,actions:2,deck:['EN030','EN003'],searches:0});
   await owner.locator('#resolveSearch').click();
   await choose(scenario.answer==='leave'?'Leave the Hunter':'Spend 1 Action to help');
   if(scenario.rejoin){
    await choose('Cancel');
    await owner.waitForFunction(()=>!!pSearch?.woundedHunter1061&&g.gold===120);
    const interrupted=await canonical(peer);
    expect(interrupted.explorationAuthority3305.pendingByHero.Garruk.woundedHunter1061.card.id).toBe('EN030');
    expect(await peer.evaluate(view,interrupted.game)).toMatchObject({gold:120,actions:1,deck:['EN030','EN003'],searches:0});
    const context=owner.context();await owner.close();owner=await context.newPage();
    await open(owner,server.url,errors);await join(owner,'Garruk');
    await owner.waitForFunction(()=>pSearch?.woundedHunter1061?.card.id==='EN030');
    await owner.locator('#resolveSearch').click();
   }
   if(scenario.answer!=='leave')await choose(scenario.answer==='bottom'?'Put it on the bottom':'Keep it on top');
   await owner.waitForFunction(()=>!pSearch);
   const endingDeck=scenario.answer==='bottom'?['EN003','EN030']:['EN030','EN003'];
   const final={gold:scenario.answer==='leave'?100:120,actions:scenario.answer==='leave'?2:1,
    deck:endingDeck,discard:[],searchDeck:[],searchDiscard:['SD076'],searches:1};
   await expect.poll(()=>owner.evaluate(view)).toEqual(final);
   if(peer)await expect.poll(async()=>peer.evaluate(view,(await canonical(peer)).game)).toEqual(final);
   if(scenario.recycle){
    await drawSearch(owner,'SD076','Wounded Hunter');
    await owner.locator('#resolveSearch').click();
    await owner.waitForFunction(()=>!pSearch);
    await expect.poll(()=>owner.evaluate(view)).toEqual({...final,actions:0,searches:2});
   }
   expect(prompts.filter(text=>text.includes('Top Encounter card: Quiet Road'))).toHaveLength(scenario.answer==='leave'?0:scenario.rejoin?2:1);
   await info.attach('wounded-hunter-native', {contentType:'application/json',body:JSON.stringify({scenario,final,prompts})});
   expect(errors).toEqual([]);
  }finally{if(peer)await peer.close()}
 });
}

for(const online of [false,true]){
 signalTest(`SD045 moves one owned physical Hero card and bottoms Quiet Discovery in ${online?'a room':'solo'}`,
 async({page,browser,server},info)=>{
  const errors=[];
  await open(page,server.url,errors);
  const initial=await seed(page,{search:'SD045',nextSearch:['SD076','SD071'],online,location:'L001',actions:1});
  const peer=online?await browser.newPage():null;
  const view=(game=g)=>{
   const owner=game.heroRuntimeStates.Garruk;
   return {hand:owner.hand.map(card=>card.uid),deck:owner.deck.map(card=>card.uid),
    search:game.searchDeck.map(card=>card.id),discard:(game.partySearchDiscard1058||[]).map(card=>card.id),
    actions:owner.actions,searches:game.tiles['0,0'].searchCount};
  };
  try{
   if(peer){
    fs.writeFileSync(path.join(server.dir,`${room}.json`),JSON.stringify({room,state:initial}));
    await open(peer,server.url,errors);
    await join(page,'Garruk');
    await join(peer,'Rowan');
    await page.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Garruk');
   }
   await drawSearch(page,'SD045','Quiet Discovery');
   const before=await page.evaluate(view);
   expect(before).toMatchObject({search:['SD076','SD071'],discard:[],actions:0,searches:0});
   expect(before.deck.length).toBeGreaterThan(0);
   await page.locator('#resolveSearch').click();
   await page.waitForFunction(()=>!pSearch);
   const expected={...before,hand:[...before.hand,before.deck[0]],deck:before.deck.slice(1),
    search:['SD076','SD071','SD045'],searches:1};
   await expect.poll(()=>page.evaluate(view)).toEqual(expected);
   if(peer)await expect.poll(async()=>peer.evaluate(view,(await canonical(peer)).game)).toEqual(expected);
   await info.attach('quiet-discovery', {contentType:'application/json',
    body:JSON.stringify({online,drawn:before.deck[0],search:expected.search,searches:1})});
   expect(errors).toEqual([]);
  }finally{if(peer)await peer.close()}
 });
}

signalTest('SD069 room pays one stocked Loot only after its last real Scout falls on the final Action', async ({ browser, server }, info) => {
  const errors = [];
  const actorContext = await browser.newContext(), peerContext = await browser.newContext();
  test.setTimeout(90000);
  const combatCommands = [], combatReplies = [], measured = {};
  try {
    let actor = await actorContext.newPage();
    const peer = await peerContext.newPage();
    actor.on('websocket', socket => {
      socket.on('framesent', ({payload}) => {
        const packet = JSON.parse(String(payload));
        if (packet.type === 'COMBAT_COMMAND') combatCommands.push(packet.data);
      });
      socket.on('framereceived', ({payload}) => {
        const packet = JSON.parse(String(payload));
        if (packet.type === 'COMBAT_COMMAND_ACK') combatReplies.push(packet.data);
      });
    });
    await Promise.all([open(actor, server.url, errors), open(peer, server.url, errors)]);
    const initial = await seed(actor, { encounter: 'EN003', online: true });
    // Set the actual card's saved fixed Severity after the client's catalogue normalization.
    initial.game.encDeck[0].fixedSeverity = 3;
    fs.writeFileSync(path.join(server.dir, `${room}.json`), JSON.stringify({ room, state: initial }));
    await join(actor, 'Garruk');
    await join(peer, 'Rowan');
    await actor.waitForFunction(() => ascRoomTurn33618.state()?.turnHero === 'Garruk');
    const preSearch = (await canonical(peer)).game;
    expect(preSearch.encDeck[0]).toMatchObject({id:'EN003',fixedSeverity:3});
    const before = outcome(preSearch, reward);
    await drawSearch(actor, 'SD069', 'Goblin Signal Flags');
    await actor.locator('#resolveSearch').click();
    await encounterPending(actor, 'EN003', 'Scout Patrol');
    await actor.waitForFunction(()=>pEnc?.roomAuthority3305);
    const serial = await actor.evaluate(() => pEnc.encounterSerial33621);
    expect(await actor.evaluate(() => ({severity:pEnc.severity,base:pEnc.baseRoll}))).toEqual({severity:3,base:null});
    await actor.locator('#resolveEnc').click();
    await actor.waitForFunction(() => !pEnc);
    const read = async () => {
      const {game} = await canonical(peer);
      return {
        reward:outcome(game,reward),
        scouts:game.tiles['0,0'].enemies.filter(enemy=>enemy.hp>0).map(enemy=>({id:enemy.roomEnemyId3301,type:enemy.workbookId||enemy.enemyId||enemy.type,hp:enemy.hp})),
        battle:game.goblinSignalBattles1061?.[serial]?.enemyIds||[],
        actions:game.roomAuthority3300.actions.Garruk,
      };
    };
    const waiting = { ...before, searches:1, encounterDiscard:[] };
    await expect.poll(async()=>{const state=await read();return [state.scouts.length,state.actions]}).toEqual([2,2]);
    measured.started = await read();
    expect(measured.started).toMatchObject({reward:waiting,scouts:[{type:'E004',hp:4},{type:'E004',hp:4}]});
    expect(measured.started.battle).toEqual(expect.arrayContaining(measured.started.scouts.map(scout=>scout.id)));
    expect(new Set(measured.started.battle).size).toBe(2);

    await expect(actor.locator('#attack')).toBeEnabled();await actor.locator('#attack').click();
    await actor.getByRole('dialog',{name:'Choose attack target',exact:true})
      .getByRole('button',{name:/^Goblin Scout/}).first().click();
    await expect.poll(async()=>{const state=await read();return [state.scouts.length,state.actions]}).toEqual([1,1]);
    measured.afterFirst = await read();
    expect(measured.afterFirst).toMatchObject({reward:waiting,battle:measured.started.battle});

    await expect(actor.locator('#attack')).toBeEnabled();await actor.locator('#attack').click();
    const earned = { ...waiting, learned:true, rewardCount:before.rewardCount+1, lootDeck:[reward], encounterDiscard:['EN003'] };
    const settled = { reward:earned,scouts:[],battle:[],actions:0 };
    await expect.poll(read).toEqual(settled);
    for(const client of [actor,peer])await expect.poll(()=>current(client)).toEqual(earned);
    const finishingAttack = combatCommands.at(-1);
    expect(finishingAttack?.id).toBeTruthy();
    await actor.evaluate(command=>mpSend('COMBAT_COMMAND',command),finishingAttack);
    await expect.poll(()=>combatReplies.some(reply=>reply.id===finishingAttack.id&&reply.duplicate)).toBe(true);
    expect(await read()).toEqual(settled);
    await actor.close();actor=await actorContext.newPage();await open(actor,server.url,errors);await join(actor,'Garruk');
    await expect.poll(()=>current(actor)).toEqual(earned);
    expect(await read()).toEqual(settled);
    expect(errors).toEqual([]);
    measured.settled = settled;
  } finally {
    await info.attach('sd069-room-last-enemy',{body:JSON.stringify(measured),contentType:'application/json'});
    await Promise.all([actorContext.close(),peerContext.close()]);
  }
});

for(const online of [false,true])signalTest(`SD048 Poisonous Spores settles final Action at Forest Path in ${online?'two clients':'solo'}`,async({browser,server},info)=>{
 const actorContext=await browser.newContext(),peerContext=online?await browser.newContext():null;
 const actor=await actorContext.newPage(),peer=peerContext?await peerContext.newPage():null;
 const errors=[];
 try{
  await open(actor,server.url,errors);
  if(peer)await open(peer,server.url,errors);
  const state=await seed(actor,{search:'SD048',location:'L001',encounter:'EN030',online,fixed:1,actions:1});
  if(peer){
   fs.writeFileSync(path.join(server.dir,`${room}.json`),JSON.stringify({room,state}));
   await join(actor,'Garruk');await join(peer,'Rowan');
   await actor.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Garruk');
  }
  const read=async()=>{
   const game=(peer?await canonical(peer):await actor.evaluate(()=>({game:g}))).game;
   const body=game.heroRuntimeStates.Garruk;
   return {searches:game.tiles['0,0'].searchCount,actions:body.actions,
    poisoned:(body.conditions||[]).some(c=>(typeof c==='string'?c:c.name)==='Poisoned'),
    deck:game.encDeck.map(card=>card.id),discard:game.encDiscard.map(card=>card.id)};
  };
  expect(await read()).toEqual({searches:0,actions:1,poisoned:false,deck:['EN030'],discard:[]});
  await drawSearch(actor,'SD048','Poisonous Spores');
  expect(await read()).toEqual({searches:0,actions:0,poisoned:false,deck:['EN030'],discard:[]});
  await actor.locator('#resolveSearch').click();
  await expect.poll(read).toMatchObject({searches:1,poisoned:true,deck:['EN030'],discard:[]});
  expect(errors).toEqual([]);
  await info.attach('ordinary-poisonous-spores',{body:JSON.stringify(await read()),contentType:'application/json'});
 }finally{
  await actorContext.close();if(peerContext)await peerContext.close();
 }
});

const linkedSearchCases=[
 {search:'SD064',name:'Predator Signs',encounter:'EN012',encounterName:'Spider Webs',severity:1,amount:10},
 {search:'SD064',name:'Predator Signs',encounter:'EN030',encounterName:'Quiet Road',severity:1,amount:0},
 {search:'SD065',name:'Goblin Campfire Smoke',encounter:'EN003',encounterName:'Scout Patrol',severity:3,amount:10,combat:true},
 {search:'SD065',name:'Goblin Campfire Smoke',encounter:'EN030',encounterName:'Quiet Road',severity:1,amount:0},
 {search:'SD070',name:'Ransacked Wagon',encounter:'EN030',encounterName:'Quiet Road',severity:1,amount:15,location:'L000'},
 {search:'SD070',name:'Ransacked Wagon',encounter:'EN003',encounterName:'Scout Patrol',severity:3,amount:15,combat:true,location:'L047',quest:'Q007'},
 {search:'SD090',name:'Missing Patrol',encounter:'EN030',encounterName:'Quiet Road',severity:1,amount:25},
 {search:'SD090',name:'Missing Patrol',encounter:'EN003',encounterName:'Scout Patrol',severity:3,amount:25,combat:true},
];
for(const online of [false,true])for(const scenario of linkedSearchCases)signalTest(
 `${scenario.search} ${scenario.encounter} completes its printed Search follow-up in ${online?'two clients':'solo'}`,
 async({browser,server},info)=>{
  const ownerContext=await browser.newContext(),peerContext=online?await browser.newContext():null;
  const errors=[],acks=[],commands=[];
  let actor=await ownerContext.newPage();
  const peer=peerContext?await peerContext.newPage():null;
  const file=path.join(server.dir,`${room}.json`),measured={};
  const startActions=scenario.combat?3:1;
  actor.on('websocket',socket=>{
   socket.on('framesent',({payload})=>{const p=JSON.parse(String(payload));if(p.type==='EXPLORATION_COMMAND')commands.push(p.data)});
   socket.on('framereceived',({payload})=>{const p=JSON.parse(String(payload));if(/^EXPLORATION_COMMAND_(ACK|REJECTED)$/.test(p.type))acks.push(p)});
  });
  try{
   await open(actor,server.url,errors);
   if(peer)await open(peer,server.url,errors);
   const state=await seed(actor,{search:scenario.search,location:scenario.location||'L001',encounter:scenario.encounter,
    online,fixed:scenario.severity,actions:startActions,quest:scenario.quest||'Q003'});
   if(peer){
    fs.writeFileSync(file,JSON.stringify({room,state}));
    await join(actor,'Garruk');await join(peer,'Rowan');
    await actor.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Garruk');
   }
   const quantify=game=>{const body=game.heroRuntimeStates.Garruk;return {gold:game.gold,searches:game.tiles['0,0'].searchCount,
    scouts:game.tiles['0,0'].enemies.filter(e=>e.hp>0).length,actions:body.actions,
    poisoned:(body.conditions||[]).some(c=>(typeof c==='string'?c:c.name)==='Poisoned'),
    actorHp:body.hp,deck:game.encDeck.length,discard:game.encDiscard.map(card=>card.id),
    bonuses:Object.values(game.searchTravelGold1061?.entries||{}).map(r=>[r.searchId,r.amount,r.status])}};
   const read=async()=>quantify((peer?await canonical(peer):await actor.evaluate(()=>({game:g}))).game);
   const before=await read();
   expect(before).toMatchObject({gold:100,searches:0,scouts:0,actions:startActions,poisoned:false,deck:1,discard:[],bonuses:[]});
   await drawSearch(actor,scenario.search,scenario.name);
   await actor.locator('#resolveSearch').click();
   await encounterPending(actor,scenario.encounter,scenario.encounterName);
   expect(await actor.evaluate(()=>pEnc.severity)).toBe(scenario.severity);
   const waiting={...before,searches:1,actions:startActions-1,deck:0};
   expect(await read()).toEqual(waiting);
   await actor.locator('#resolveEnc').click();
   await actor.waitForFunction(()=>!pEnc);
   if(scenario.combat){
    const battling={...waiting,scouts:online?2:1,discard:[],bonuses:[[scenario.search,scenario.amount,'combat']]};
    await expect.poll(read).toEqual(battling);
    measured.started=await read();
    await actor.locator('#attack').click();
    if(online){
     await expect.poll(read).toEqual({...battling,scouts:1,actions:1});
     measured.afterFirst=await read();
     await actor.locator('#attack').click();
    }
   }
   const settled={gold:100+scenario.amount+(scenario.combat?10:0),searches:1,scouts:0,deck:0,discard:[scenario.encounter],
    bonuses:scenario.amount?[[scenario.search,scenario.amount,'awarded']]:[]};
   await expect.poll(read).toMatchObject(settled);
   if(peer){
    const resolve=commands.findLast(c=>c.op==='ENCOUNTER_RESOLVE');
    await actor.evaluate(cmd=>mpSend('EXPLORATION_COMMAND',cmd),resolve);
    await expect.poll(()=>acks.some(p=>p.data.id===resolve.id&&p.data.duplicate)).toBe(true);
    await actor.close();actor=await ownerContext.newPage();await open(actor,server.url,errors);await join(actor,'Garruk');
    await expect.poll(()=>actor.evaluate(()=>g.gold)).toBe(settled.gold);
    expect(await read()).toMatchObject(settled);
   }
   expect(errors).toEqual([]);
   measured.settled=await read();
  }finally{
   await info.attach('linked-search-gold',{body:JSON.stringify(measured),contentType:'application/json'});
   await ownerContext.close();if(peerContext)await peerContext.close();
  }
 });

for(const online of [false,true])for(const wagon of [false,true]){
 const root=wagon?'EN027':'EN015',name=wagon?'Supply Wagon Wreck':'Goblin Toll Collectors';
 signalTest(`SD065 ${root} ${wagon?'finishes the mandatory Goblin child without extra Gold':'records the printed Gold after paying the Goblin toll'} in ${online?'two clients':'solo'}`,
  async({page,browser,server},info)=>{
   const errors=[];
   await open(page,server.url,errors);
   const state=await seed(page,{search:'SD065',location:'L047',encounter:root,actions:3,fixed:wagon?7:1,quest:'Q007',event:'WE003',online,
    ...(wagon?{followUp:{id:'EN003',fixed:3,equipment:'EQ024'}}:{})});
   const peer=online?await browser.newPage():null;
   try{
    if(peer){
     fs.writeFileSync(path.join(server.dir,`${room}.json`),JSON.stringify({room,state}));
     await open(peer,server.url,errors);
     await join(page,'Garruk');await join(peer,'Rowan');
     await page.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Garruk');
    }
    const outcome=(game=g)=>({gold:game.gold,searches:game.tiles['0,0'].searchCount,
     encounterDiscard:game.encDiscard.map(card=>card.id).sort(),foes:game.tiles['0,0'].enemies.filter(enemy=>enemy.hp>0).length,
     goldEntries:game.goldLedger1067?.entries?.filter(row=>row.cardId).map(row=>[row.cardId,row.delta]),
     equipment:(game.inventory.Garruk||[]).filter(row=>row.id==='EQ024').map(row=>row.id)});
    const read=async()=>peer?outcome((await canonical(peer)).game):page.evaluate(outcome);
    await drawSearch(page,'SD065','Goblin Campfire Smoke');
    await page.locator('#resolveSearch').click();
    await encounterPending(page,root,name);
    expect(await read()).toMatchObject({gold:100,searches:1,encounterDiscard:[],foes:0});
    await page.locator('#resolveEnc').click();
    if(wagon){
     await encounterPending(page,'EN003','Scout Patrol');
     expect(await page.evaluate(()=>({severity:pEnc.severity,mode:pEnc.severityMode}))).toEqual({severity:3,mode:'fixed'});
     await expect.poll(read).toMatchObject({gold:100,encounterDiscard:[],foes:0,equipment:['EQ024']});
     await page.locator('#resolveEnc').click();
     await expect.poll(read).toMatchObject({gold:100,foes:online?2:1});
     if(online){
      await page.locator('#attack').click();
      await expect.poll(read).toMatchObject({gold:100,foes:1});
     }
     await page.locator('#attack').click();
     await expect.poll(read).toMatchObject({gold:110,foes:0,encounterDiscard:['EN003','EN027'],equipment:['EQ024']});
     expect((await read()).goldEntries.some(([id])=>id==='SD065')).toBe(false);
    }else{
     await expect.poll(read).toMatchObject({gold:105,foes:0,encounterDiscard:['EN015'],goldEntries:[['EN015',-5],['SD065',10]]});
    }
    expect(errors).toEqual([]);
    await info.attach('goblin-campfire-receipt',{body:JSON.stringify(await read()),contentType:'application/json'});
   }finally{if(peer)await peer.close();}
  });
}

const rolledCampfireTollTest=signalTest.extend({searchEncounterFace:5});
rolledCampfireTollTest('SD065 hosted paid Q007 Merchant Caravan Search applies the saved WE002 penalty and settles EN015',
 async({page,browser,server},info)=>{
  const errors=[],peer=await browser.newPage();
  const file=path.join(server.dir,room+'.json');
  const scope='goblin-signal-audit',searchUid='q007-campfire-smoke-paid',encounterUid='q007-campfire-toll-paid';
  const expectedSettlement={event:'WE002',required:false};
  const readSave=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
  const view=(game=g)=>({
   quest:game.campaign.currentQuest,event:game.campaign.activeEvent,site:game.tiles['0,0'].id,
   actions:game.heroRuntimeStates.Garruk.actions,gold:game.gold,searches:game.tiles['0,0'].searchCount,
   searchStock:game.searchDeck.map(card=>card.uid),stock:game.encDeck.map(card=>card.uid),
   spent:game.encDiscard.map(card=>card.uid),foes:game.tiles['0,0'].enemies.filter(enemy=>enemy.hp>0).length,
   goldEntries:(game.goldLedger1067?.entries||[]).filter(row=>['SD065','EN015'].includes(row.cardId))
    .map(row=>[row.cardId,row.delta]),
  });
  const roomView=()=>page.evaluate(view,readSave().game);
  try{
   await open(page,server.url,errors);
   const initial=await seed(page,{search:'SD065',encounter:'EN015',quest:'Q007',
    event:'WE003',location:'L047',searchLimit:1,online:true});
   expect(initial.game.campaign.instanceId32537).toBe(scope);
   expect(initial.game.encDeck[0].fixedSeverity).toBeUndefined();
   initial.game.worldEventAuthority33627={commands:{},settlements:{[scope+'|WE002']:expectedSettlement}};
   initial.game.searchDeck[0].uid=searchUid;
   initial.game.encDeck[0].uid=encounterUid;
   fs.writeFileSync(file,JSON.stringify({room,state:initial}));
   await open(peer,server.url,errors);
   await join(page,'Garruk');await join(peer,'Rowan');
   await page.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Garruk');
   expect(readSave().game.worldEventAuthority33627.settlements[scope+'|WE002']).toEqual(expectedSettlement);
   const before=await roomView();
   expect(before).toEqual({quest:'Q007',event:'WE003',site:'L047',actions:3,gold:100,searches:0,
    searchStock:[searchUid],stock:[encounterUid],spent:[],foes:0,goldEntries:[]});
   await drawSearch(page,'SD065','Goblin Campfire Smoke');
   const searchPanel=page.locator('#searchDraw');
   const encounterPanel=page.locator('#encPanel');
   const resolveSearch=page.locator('#resolveSearch');
   await expect(searchPanel).toBeVisible();
   const searchVisibleWhileHeld=await searchPanel.isVisible();
   expect(await page.evaluate(()=>pSearch.card.uid)).toBe(searchUid);
   const search=readSave().explorationAuthority3305.pendingByHero.Garruk;
   expect(search.card).toMatchObject({id:'SD065',uid:searchUid});
   const drawn=await roomView();
   expect(drawn).toEqual({...before,actions:2,searchStock:[]});
   await page.locator('#resolveSearch').click();
   await encounterPending(page,'EN015','Goblin Toll Collectors');
   const pending=readSave().explorationAuthority3305.pendingByHero.Garruk;
   expect(pending).toMatchObject({card:{id:'EN015',uid:encounterUid},source:'Search Card',
    severityMode:'rolled',baseRoll:5,worldModifier:1,severity:6,searchTravelGold1061:{searchId:'SD065'}});
   await expect(searchPanel).toBeHidden();
   await expect(resolveSearch).toBeHidden();
   const staleSearchPending=await page.evaluate(()=>pSearch);
   expect(staleSearchPending).toBeNull();
   await expect(encounterPanel).toBeVisible();
   const ui={searchVisibleWhileHeld,searchVisibleAfterHandoff:await searchPanel.isVisible(),
    staleSearchPending,encounterVisibleAfterHandoff:await encounterPanel.isVisible(),
    resolveSearchVisibleAfterHandoff:await resolveSearch.isVisible()};
   await expect(page.locator('#severity')).toContainText('6 (d6 5 +1 World Event)');
   const held=await roomView();
   expect(held).toEqual({...before,actions:2,searches:1,stock:[]});

   await page.locator('#resolveEnc').click();
   await chooseSearchButton(page,'Goblin Toll Collectors','Pay 15 Gold');
   const expected={...held,gold:95,spent:[encounterUid],goldEntries:[['EN015',-15],['SD065',10]]};
   await expect.poll(roomView).toEqual(expected);
   const paid=await roomView();
   const outcome=readSave().game.searchTravelGold1061.entries[pending.encounterSerial33621];
   expect(outcome).toMatchObject({searchId:'SD065',encounterId:'EN015',status:'awarded',amount:10});
   expect(await page.evaluate(view,(await canonical(peer)).game)).toEqual(paid);

   await page.reload({waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.ascEncounterDeck33624&&window.ascDowntime33622);
   await join(page,'Garruk');
   const restored=await page.evaluate(view,(await canonical(page)).game);
   expect(restored).toEqual(paid);
   expect(readSave().explorationAuthority3305.pendingByHero.Garruk).toBeUndefined();
   expect(errors).toEqual([]);
   await info.attach('sd065-en015-we003-paid-linked-toll',{contentType:'application/json',
    body:JSON.stringify({settlement:expectedSettlement,before,search,drawn,held,pending,ui,paid,outcome,restored})});
  }finally{await peer.close()}
 });

for(const online of [false,true])signalTest(`SD090 waits for the printed Supply Wagon Wreck follow-up in ${online?'two clients':'solo'}`,async({browser,server},info)=>{
 const actorContext=await browser.newContext(),peerContext=online?await browser.newContext():null;
 const actor=await actorContext.newPage(),peer=peerContext?await peerContext.newPage():null;
 const errors=[];
 try{
  await open(actor,server.url,errors);
  if(peer)await open(peer,server.url,errors);
  const state=await seed(actor,{quest:'Q007',location:'L047',search:'SD090',encounter:'EN027',online,fixed:7,actions:1,
   followUp:{id:'EN030',fixed:6,equipment:'EQ024'}});
  if(peer){
   fs.writeFileSync(path.join(server.dir,`${room}.json`),JSON.stringify({room,state}));
   await join(actor,'Garruk');await join(peer,'Rowan');
   await actor.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Garruk');
  }
  const read=async()=>{
   const game=(peer?await canonical(peer):await actor.evaluate(()=>({game:g}))).game;
   return {gold:game.gold,equipment:game.partyHeroes.flatMap(hero=>(game.inventory[hero]||[]).filter(item=>item.id==='EQ024').map(()=>hero)),
    stock:game.equipmentDecks.Rare,discard:game.encDiscard.map(card=>card.id).sort(),
    deck:game.encDeck.map(card=>card.id)};
  };
  expect(await read()).toEqual({gold:100,equipment:[],stock:['EQ024'],discard:[],deck:['EN027','EN030']});
  await drawSearch(actor,'SD090','Missing Patrol');
  await actor.locator('#resolveSearch').click();
  await encounterPending(actor,'EN027','Supply Wagon Wreck');
  await actor.locator('#resolveEnc').click();
  await encounterPending(actor,'EN030','Quiet Road');
  expect(await actor.evaluate(()=>({severity:pEnc.severity,mode:pEnc.severityMode}))).toEqual({severity:3,mode:'fixed'});
  await expect.poll(read).toEqual({gold:100,equipment:['Garruk'],stock:[],discard:[],deck:[]});
  await actor.locator('#resolveEnc').click();
  await expect.poll(read).toEqual({gold:125,equipment:['Garruk'],stock:[],discard:['EN027','EN030'],deck:[]});
  expect(errors).toEqual([]);
  await info.attach('deferred-search-reward',{body:JSON.stringify(await read()),contentType:'application/json'});
 }finally{await actorContext.close();if(peerContext)await peerContext.close()}
});

for(const online of [false,true])signalTest(`SD064 waits for the printed Warg Hunt reward choice in ${online?'two clients':'solo'}`,async({browser,server},info)=>{
 const actorContext=await browser.newContext(),peerContext=online?await browser.newContext():null;
 const actor=await actorContext.newPage(),peer=peerContext?await peerContext.newPage():null;
 const errors=[];
 try{
  await open(actor,server.url,errors);
  if(peer)await open(peer,server.url,errors);
  const state=await seed(actor,{location:'L001',search:'SD064',encounter:'EN005',online,fixed:1,actions:4});
  if(peer){
   fs.writeFileSync(path.join(server.dir,`${room}.json`),JSON.stringify({room,state}));
   await join(actor,'Garruk');await join(peer,'Rowan');
   await actor.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Garruk');
  }
  const read=async()=>{
   const game=(peer?await canonical(peer):await actor.evaluate(()=>({game:g}))).game;
   return {gold:game.gold,wolf:game.tiles['0,0'].enemies.find(enemy=>enemy.hp>0)?.hp||0,
    reward:Object.values(game.beastEncounterRewards1061||{}).map(row=>row.stage),
    search:Object.values(game.searchTravelGold1061?.entries||{}).map(row=>[row.searchId,row.amount,row.status])};
  };
  await drawSearch(actor,'SD064','Predator Signs');
  await actor.locator('#resolveSearch').click();
  await encounterPending(actor,'EN005','Warg Hunt');
  await actor.locator('#resolveEnc').click();
  await expect.poll(async()=>(await read()).wolf).toBeGreaterThan(0);
  for(let hit=0;hit<3&&(await read()).wolf;hit++){
   const hp=(await read()).wolf;
   await actor.locator('#attack').click();
   await expect.poll(async()=>(await read()).wolf).toBeLessThan(hp);
  }
  const reward=actor.getByRole('button',{name:'Gain 25 Gold',exact:true});
  await expect(reward).toBeVisible();
  await expect.poll(read).toEqual({gold:100,wolf:0,reward:['ready'],search:[['SD064',10,'combat']]});
  await reward.click();
  await expect.poll(read).toEqual({gold:135,wolf:0,reward:['resolved'],search:[['SD064',10,'awarded']]});
  expect(errors).toEqual([]);
  await info.attach('deferred-search-reward',{body:JSON.stringify(await read()),contentType:'application/json'});
 }finally{await actorContext.close();if(peerContext)await peerContext.close()}
});

for(const {online,choice,phone} of [
 {online:false,choice:'keep'}, {online:false,choice:'bottom'}, {online:true,choice:'keep'}, {online:true,choice:'bottom'},
 {online:false,choice:'keep',phone:true},
])signalTest(
 `EN003 Scout Patrol pays and lets its owner ${choice} the real top card in ${phone?'the phone Actions menu':online?'two clients':'solo'}`,
 async({browser,server},info)=>{
  const actorContext=await browser.newContext(),peerContext=online?await browser.newContext():null;
  const actor=await actorContext.newPage(),peer=peerContext?await peerContext.newPage():null;
  const errors=[];
  try{
   await open(actor,server.url,errors);
   if(peer)await open(peer,server.url,errors);
   const state=await seed(actor,{location:'L001',search:'SD090',encounter:'EN003',online,fixed:3,actions:3,
    followUp:{id:'EN030',fixed:1}});
   const second=await actor.evaluate(()=>structuredClone(ENCS.find(card=>card.id==='EN020')));
   state.game.encDeck.push(second);
   if(peer){
    fs.writeFileSync(path.join(server.dir,`${room}.json`),JSON.stringify({room,state}));
    await join(actor,'Garruk');await join(peer,'Rowan');
    await actor.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Garruk');
   }else await actor.evaluate(card=>g.encDeck.push(card),second);
   const read=async()=>{
    const game=(peer?await canonical(peer):await actor.evaluate(()=>({game:g}))).game;
    return {gold:game.gold,scouts:game.tiles['0,0'].enemies.filter(enemy=>enemy.hp>0).map(enemy=>enemy.enemyId||enemy.type),
     deck:game.encDeck.map(card=>card.id)};
   };
   await drawSearch(actor,'SD090','Missing Patrol');
   await actor.locator('#resolveSearch').click();
   await encounterPending(actor,'EN003','Scout Patrol');
   await actor.locator('#resolveEnc').click();
   const count=online?2:1;
   const waiting={gold:100,scouts:Array(count).fill('E004'),deck:['EN030','EN020']};
   await expect.poll(read).toEqual(waiting);
   for(let i=count;i>0;i--){
    await actor.locator('#attack').click();
    if(i>1)await expect.poll(read).toEqual({...waiting,scouts:['E004']});
   }
   const offered={...waiting,gold:110,scouts:[]};
   await expect.poll(read).toEqual(offered);
   const panel=actor.locator('[data-scout-patrol-choice]');
   await expect(panel).toContainText('Quiet Road');
   if(peer)await expect(peer.locator('[data-scout-patrol-choice]')).toBeHidden();
   let selector=panel;
   if(phone){
    await actor.setViewportSize({width:390,height:844});
    await actor.locator('#ascPhone1074 [data-phone-command="more"]').click();
    selector=actor.locator('#phoneMore1074');
    await expect(selector).toContainText('Scout Patrol · top Encounter: Quiet Road');
   }
   await selector.getByRole('button',{name:choice==='keep'?'Keep on top':'Put on bottom',exact:true}).click();
   await expect.poll(read).toEqual({...offered,gold:135,deck:choice==='keep'?['EN030','EN020']:['EN020','EN030']});
   await expect(panel).toBeHidden();
   expect(errors).toEqual([]);
   await info.attach('scout-patrol-settlement',{body:JSON.stringify(await read()),contentType:'application/json'});
  }finally{await actorContext.close();if(peerContext)await peerContext.close()}
 });

for(const online of [false,true])signalTest(`EN026 Chieftain's Scouts clears a pending +1 on the actual fixed Encounter victory in ${online?'two clients':'solo'}`,async({browser,server},info)=>{
 const actorContext=await browser.newContext(),peerContext=online?await browser.newContext():null;
 const actor=await actorContext.newPage(),peer=peerContext?await peerContext.newPage():null;
 const errors=[];
 try{
  await open(actor,server.url,errors);
  if(peer)await open(peer,server.url,errors);
  const state=await seed(actor,{location:'L001',search:'SD090',encounter:'EN026',online,fixed:3,actions:3,
   followUp:{id:'EN030',fixed:1}});
  const before=await actor.evaluate(()=>{
   ascScoutPatrol1061.addQuietRoadIncrease(g);
   return {modifier:g.searchNextEncounterMod,scouts:structuredClone(g.scoutPatrol1061)};
  });
  state.game.searchNextEncounterMod=before.modifier;
  state.game.scoutPatrol1061=before.scouts;
  if(peer){
   fs.writeFileSync(path.join(server.dir,`${room}.json`),JSON.stringify({room,state}));
   await join(actor,'Garruk');await join(peer,'Rowan');
   await actor.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Garruk');
  }
  const read=async()=>{
   const game=(peer?await canonical(peer):await actor.evaluate(()=>({game:g}))).game;
   return {gold:game.gold,modifier:game.searchNextEncounterMod,
    scouts:game.tiles['0,0'].enemies.filter(enemy=>enemy.hp>0).map(enemy=>enemy.enemyId||enemy.type),
    deck:game.encDeck.map(card=>card.id),discard:game.encDiscard.map(card=>card.id)};
  };
  await drawSearch(actor,'SD090','Missing Patrol');
  await actor.locator('#resolveSearch').click();
  await encounterPending(actor,'EN026',"Chieftain's Scouts");
  expect(await actor.evaluate(()=>({severity:pEnc.severity,mode:pEnc.severityMode}))).toEqual({severity:3,mode:'fixed'});
  const count=online?2:1;
  await actor.locator('#resolveEnc').click();
  const waiting={gold:100,modifier:1,scouts:Array(count).fill('E004'),deck:['EN030'],discard:[]};
  await expect.poll(read).toEqual(waiting);
  for(let i=count;i>0;i--){
   await actor.locator('#attack').click();
   if(i>1)await expect.poll(read).toEqual({...waiting,scouts:['E004']});
  }
  await expect.poll(read).toEqual({...waiting,gold:145,modifier:0,scouts:[],discard:['EN026']});
  await expect(actor.locator('[data-scout-patrol-choice]')).toBeHidden();
  expect(errors).toEqual([]);
  await info.attach('chieftains-scouts-reward',{body:JSON.stringify(await read()),contentType:'application/json'});
 }finally{await actorContext.close();if(peerContext)await peerContext.close()}
});

for(const schedule of [
 {id:'SD081',name:'Village Scout',location:'L001',field:'villageScout1061',receipt:'villageScoutReduction1061'},
 {id:'SD042',name:'Goblin Patrol Schedule',location:'L006',quest:'Q004',event:'WE002',
  field:'goblinPatrolSchedule1061',receipt:'goblinPatrolScheduleReduction1061'},
])for(const online of [false,true]){
 signalTest(`${schedule.id} reduces the next fixed First Visit Encounter in ${online?'a room':'solo'}`,async({page,browser,server},info)=>{
  const errors=[];
  await open(page,server.url,errors);
  const initial=await seed(page,{search:schedule.id,online,location:schedule.location,quest:schedule.quest,event:schedule.event,
   fixed:3,villageTrail:true});
  const peer=online?await browser.newPage():null;
  try{
   if(peer){
    fs.writeFileSync(path.join(server.dir,`${room}.json`),JSON.stringify({room,state:initial}));
    await open(peer,server.url,errors);
    await join(page,'Garruk');
    await join(peer,'Rowan');
    await page.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Garruk');
   }
   const before=await page.evaluate(()=>runtimeHeroState('Garruk').actions);
   await drawSearch(page,schedule.id,schedule.name);
   await page.locator('#resolveSearch').click();
   await page.waitForFunction(id=>!pSearch&&ascPartyResourceExtras1058.travelReductionCount(g,id)===1,schedule.id);
   const armed=peer?(await canonical(peer)).game:await page.evaluate(()=>g);
   expect(armed[schedule.field]).toMatchObject({round:10,count:1});
   expect(armed.heroRuntimeStates.Garruk.actions).toBe(before-1);
   expect(armed.tiles['0,0'].searchCount).toBe(1);
   if(schedule.id==='SD042')expect(armed.partySearchDiscard1058.map(card=>card.id)).toEqual(['SD042']);
   await page.evaluate(()=>runtimeHeroMove(1,0));
   await encounterPending(page);
   const pending=await page.evaluate(({id,receipt})=>({location:runtimeHeroState('Garruk').x,card:pEnc.card.id,source:pEnc.source,
    mode:pEnc.severityMode,base:pEnc.baseRoll,world:pEnc.worldModifier,fixed:pEnc.fixedSeverity,severity:pEnc.severity,
    reduction:pEnc[receipt],count:ascPartyResourceExtras1058.travelReductionCount(g,id)}),schedule);
   expect(pending).toEqual({location:1,card:'EN030',source:'First Visit',mode:'fixed',base:null,world:0,
    fixed:3,severity:2,reduction:1,count:0});
   await expect(page.locator('#severity')).toContainText(`${schedule.name} −1 Severity`);
   if(peer){
    const state=await canonical(peer);
    expect(state.game[schedule.field]).toBeUndefined();
    expect(state.explorationAuthority3305.pendingByHero.Garruk).toMatchObject({
     severityMode:'fixed',baseRoll:null,fixedSeverity:3,severity:2,[schedule.receipt]:1});
   }
   await page.locator('#resolveEnc').click();
   await page.waitForFunction(()=>!pEnc&&g.tiles['1,0'].visited);
   const closed=peer?(await canonical(peer)).game:await page.evaluate(()=>g);
   expect(closed.encDiscard.map(card=>card.id)).toEqual(['EN030']);
   expect(closed.tiles['1,0'].visited).toBe(true);
   await info.attach(schedule.id==='SD081'?'village-scout-native':'goblin-patrol-schedule-native',{contentType:'application/json',
    body:JSON.stringify({online,round:armed.round,location:armed.tiles['0,0'].id,actions:[before,armed.heroRuntimeStates.Garruk.actions],
     armed:armed[schedule.field],pending,discard:closed.encDiscard.map(card=>card.id)})});
   expect(errors).toEqual([]);
  }finally{if(peer)await peer.close()}
 });
}

for(const branch of [
 {name:'uses the last Action and opens the selected First Visit',site:'L006',actions:1,accept:true},
 {name:'declines the immediate Move',site:'L043',actions:2},
 {name:'requires the remaining Action to leave Difficult Terrain',site:'L002',actions:2,accept:true,extra:1},
 {name:'cannot leave Difficult Terrain without the extra Action',site:'L002',actions:1,noOffer:true},
])for(const online of [false,true]){
 signalTest(`SD022 actual paid Search ${branch.name} in ${online?'two clients':'solo'}`,async({page,browser,server},info)=>{
  const errors=[],choices=[],peer=online?await browser.newPage():null;
  const file=path.join(server.dir,room+'.json');
  try{
   await open(page,server.url,errors);
   const initial=await seed(page,{search:'SD022',online,location:branch.site,quest:'Q004',event:'WE002',
    fixed:3,actions:branch.actions,searchLimit:1,villageTrail:true,party:['Garruk','Rowan']});
   if(peer){
    fs.writeFileSync(file,JSON.stringify({room,state:initial}));
    await open(peer,server.url,errors);await join(page,'Garruk');await join(peer,'Rowan');
   }
   const read=(game=g)=>({round:game.round,actions:game.heroRuntimeStates.Garruk.actions,x:game.heroRuntimeStates.Garruk.x,
    otherX:game.heroRuntimeStates.Rowan.x,searches:game.tiles['0,0'].searchCount,
    discarded:(game.partySearchDiscard1058??[]).map(card=>card.id),travel:game.encDeck.map(card=>card.id)});
   const before=await page.evaluate(read);
   expect(before).toMatchObject({round:10,actions:branch.actions,x:0,searches:0,discarded:[],travel:['EN030']});
   await drawSearch(page,'SD022','Secret Footpath');
   await expect.poll(()=>page.evaluate(read)).toMatchObject({actions:branch.actions-1,searches:0});
   await page.locator('#resolveSearch').click();
   if(!branch.noOffer)await chooseSearchButton(page,'Secret Footpath',branch.accept?'Move to Woodland Clearing':'Decline move',choices);
   const expected={...before,actions:branch.actions-1-(branch.extra??0),x:Number(!!branch.accept),
    searches:1,discarded:['SD022'],travel:branch.accept?[]:['EN030']};
   if(branch.accept){
    await encounterPending(page,'EN030','Quiet Road');
    expect(await page.evaluate(()=>[pEnc.source,pEnc.severity])).toEqual(['First Visit',3]);
   }else{
    await page.waitForFunction(()=>!pSearch&&!pEnc);
   }
   await expect.poll(()=>page.evaluate(read)).toEqual(expected);
   if(peer){
    expect(await peer.evaluate(read,(await canonical(peer)).game)).toEqual(expected);
    expect(await peer.evaluate(read,JSON.parse(fs.readFileSync(file,'utf8')).state.game)).toEqual(expected);
   }
   if(branch.accept){
    await page.locator('#resolveEnc').click();
    await page.waitForFunction(()=>!pEnc&&g.tiles['1,0'].visited);
   }
   expect(choices).toHaveLength(branch.noOffer?0:1);
   if(branch.extra)expect(choices[0]).toContain('1 additional Action');
   expect(errors).toEqual([]);
   await info.attach('secret-footpath-native',{contentType:'application/json',
    body:JSON.stringify({online,branch:branch.name,before,after:expected,choices})});
  }finally{if(peer)await peer.close()}
 });
}

for(const forced of [false,true])for(const online of [false,true]){
 signalTest(`SD054 actual paid Search ${forced?'allows physical Undertow Forced Movement':'blocks the exploring Hero’s ordinary Move'} in ${online?'two clients':'solo'}`,
 async({page,browser,server},info)=>{
  const errors=[],peer=online?await browser.newPage():null;
  const file=path.join(server.dir,room+'.json');
  try{
   await open(page,server.url,errors);
   const initial=await seed(page,{search:'SD054',online,location:forced?'L180':'L012',
    quest:forced?'Q054':'Q009',event:forced?'WE018':'WE003',actions:3,searchLimit:2,
    encounter:forced?'EN084':'EN030',fixed:1,nextSearch:forced?['SD067']:[]});
   const tiles=await page.evaluate(forced=>{
    const destination=structuredClone(LOCS.find(loc=>loc.id===(forced?'L185':'L026')));
    Object.assign(destination,{revealed:true,visited:true,revealResolved:true,edges:{W:1},enemies:[]});
    const origin=g.tiles['0,0'];origin.edges={E:1};g.tiles={'0,0':origin,'1,0':destination};
    if(forced)g.campaign.c5Doomtide=2;
    render();return structuredClone(g.tiles);
   },forced);
   initial.game.tiles=tiles;
   if(forced)initial.game.campaign.c5Doomtide=2;
   if(peer){
    fs.writeFileSync(file,JSON.stringify({room,state:initial}));
    await open(peer,server.url,errors);await join(page,'Garruk');await join(peer,'Rowan');
   }
   const view=(game=g)=>({x:game.heroRuntimeStates.Garruk.x,otherX:game.heroRuntimeStates.Rowan.x,
    actions:game.heroRuntimeStates.Garruk.actions,searches:game.tiles['0,0'].searchCount,
    effects:ascEnemyWorld1074.heroEffects(game,'Garruk','endMovement').map(effect=>effect.sourceId),
    otherEffects:ascEnemyWorld1074.heroEffects(game,'Rowan','endMovement').length,
    sd:(game.partySearchDiscard1058??[]).map(card=>card.id),encounters:game.encDeck.map(card=>card.id),
    resolved:game.encDiscard.map(card=>card.id)});
   const before=await page.evaluate(view);
   expect(before).toMatchObject({x:0,actions:3,searches:0,effects:[],otherEffects:0,sd:[],encounters:[forced?'EN084':'EN030']});
   await drawSearch(page,'SD054','Unstable Ground');
   await page.locator('#resolveSearch').click();
   await page.waitForFunction(()=>!pSearch&&ascEnemyWorld1074.heroEffects(g,'Garruk','endMovement').length===1);
   const arming={...before,actions:2,searches:1,effects:['SD054'],sd:['SD054']};
   await expect.poll(()=>page.evaluate(view)).toEqual(arming);
   await page.evaluate(()=>runtimeHeroMove(1,0));
   expect(await page.evaluate(()=>g.adventureLog.some(message=>message.includes('Movement has ended')))).toBe(true);
   expect(await page.evaluate(view)).toEqual(arming);
   if(forced){
    await drawSearch(page,'SD067','Echoing Growl');await page.locator('#resolveSearch').click();
    await encounterPending(page,'EN084','Undertow');
    await page.locator('#resolveEnc').click();
    await page.waitForFunction(()=>!pEnc&&!g.undertow1070&&runtimeHeroState('Garruk').x===1);
    const result=await page.evaluate(view);
    expect(result).toMatchObject({x:1,otherX:before.otherX,actions:1,searches:2,effects:['SD054'],otherEffects:0,
     encounters:[],resolved:['EN084']});
    await page.evaluate(()=>runtimeHeroMove(0,0));
    expect(await page.evaluate(view)).toEqual(result);
   }
   if(peer){
    const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
    expect(await peer.evaluate(view,saved)).toEqual(await page.evaluate(view));
    expect(await peer.evaluate(view,(await canonical(peer)).game)).toEqual(await page.evaluate(view));
   }
   expect(errors).toEqual([]);
   await info.attach('unstable-ground-native',{contentType:'application/json',
    body:JSON.stringify({online,forced,before,armed:arming,after:await page.evaluate(view)})});
  }finally{if(peer)await peer.close()}
 });
}

for(const scenario of [
 {id:'SD031',name:'Moment of Calm',location:'L006',choice:'draw',button:'Draw 1 Hero card'},
 {id:'SD031',name:'Moment of Calm',location:'L017',choice:'recover',button:'Recover 1 Health',health:1},
 {id:'SD031',name:'Moment of Calm',location:'L006',choice:'decline',button:'Decline benefit'},
 {id:'SD031',name:'Moment of Calm',location:'L036',choice:'decline',button:'Decline benefit',cabin:'LT002'},
 {id:'SD034',name:'Fresh Water',location:'L012',choice:'cure',button:'Remove Poisoned',poisoned:true,rejoin:true},
 {id:'SD034',name:'Fresh Water',location:'L004',choice:'recover',button:'Recover 2 Health',poisoned:true,health:2},
])for(const online of [false,true]){
 signalTest(scenario.id+' actual paid Search '+scenario.choice+' at '+scenario.location+' in '+(online?'two clients':'solo'),
 async({browser,server},info)=>{
  const ownerContext=await browser.newContext(),peerContext=online?await browser.newContext():null;
  let owner=await ownerContext.newPage();
  const peer=peerContext?await peerContext.newPage():null;
  const errors=[],dialogs=[],receipts=[];
  const file=path.join(server.dir,room+'.json');
  const conditions=scenario.poisoned?['Bleeding','Poisoned']:[];
  const view=(game=g)=>{
   const heroes=Object.fromEntries(game.partyHeroes.map(hero=>{
    const unit=game.heroRuntimeStates[hero];
    const ids=cards=>cards.map(card=>card.uid||card.id);
    return [hero,{health:unit.hp,conditions:(unit.conditions||[]).map(ascStatusRules33627.name),
     deck:ids(unit.deck),hand:ids(unit.hand),discard:ids(unit.discard)}];
   }));
   const cabin=game.tiles['0,0'].id==='L036'?{used:!!game.tiles['0,0'].wellStockedCabinUsed,stock:game.lootDeck,
    held:(game.inventory.Garruk||[]).filter(item=>item.id==='LT002').reduce((total,item)=>total+item.qty,0)}:null;
   return {heroes,actions:game.heroRuntimeStates.Garruk.actions,searches:game.tiles['0,0'].searchCount,cabin,
    searchDeck:game.searchDeck.map(card=>card.id),searchDiscard:(game.partySearchDiscard1058||[]).map(card=>card.id),
    travelDeck:game.encDeck.map(card=>card.id),travelDiscard:game.encDiscard.map(card=>card.id)};
  };
  async function openOwner(){
   owner.on('websocket',socket=>socket.on('framereceived',frame=>{
    const msg=JSON.parse(String(frame.payload));
    if(msg.type==='EXPLORATION_COMMAND_ACK'&&msg.data.result?.searchRecovery1061)receipts.push(msg.data.result.searchRecovery1061);
   }));
   await open(owner,server.url,errors);
  }
  try{
   await openOwner();
   const initial=await seed(owner,{search:scenario.id,location:scenario.location,online,actions:2,searchLimit:1});
   initial.game.heroRuntimeStates.Garruk.conditions=conditions;
   const stock=scenario.cabin?['LT031',scenario.cabin]:null;
   if(stock)initial.game.lootDeck=stock;
   await owner.evaluate(({conditions,stock})=>{
    runtimeHeroState('Garruk').conditions=conditions;
    if(stock)g.lootDeck=stock;
    render();
   },{conditions,stock});
   if(peer){
    fs.writeFileSync(file,JSON.stringify({room,state:initial}));
    await open(peer,server.url,errors);
    await join(owner,'Garruk');await join(peer,'Rowan');
    await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Garruk');
   }
   const before=await owner.evaluate(view);
   expect(before).toMatchObject({actions:2,searches:0,searchDeck:[scenario.id],searchDiscard:[],heroes:{Garruk:{conditions}}});
   await drawSearch(owner,scenario.id,scenario.name);
   await expect.poll(()=>owner.evaluate(view)).toMatchObject({actions:1,searches:0,heroes:before.heroes});
   if(scenario.rejoin){
    if(peer){
     const pending=(await canonical(peer)).explorationAuthority3305.pendingByHero.Garruk;
     expect(pending.card.id).toBe(scenario.id);
     expect(pending.searchRecoveryToken1061).toEqual(expect.any(String));
     await owner.close();owner=await ownerContext.newPage();await openOwner();await join(owner,'Garruk');
    }else{
     const pendingFile=path.join(server.dir,'recovery-pending.ascendance.json');
     const saved=await saveFile(owner,pendingFile);
     expect(saved.pending.pSearch.card.id).toBe(scenario.id);
     await loadFileAfterReload(owner,pendingFile);
    }
    await owner.waitForFunction(id=>pSearch?.card?.id===id,scenario.id);
    await expect.poll(()=>owner.evaluate(view)).toMatchObject({actions:1,searches:0,heroes:before.heroes});
   }
   const expected=structuredClone(before),hero=expected.heroes.Garruk;
   Object.assign(expected,{actions:1,searches:1,searchDeck:[scenario.id],searchDiscard:[]});
   if(scenario.choice==='draw'){
    expect(hero.deck.length).toBeGreaterThan(0);
    hero.hand.push(hero.deck.shift());
   }
   if(scenario.health)hero.health+=scenario.health;
   if(scenario.choice==='cure')hero.conditions=hero.conditions.filter(status=>status!=='Poisoned');
   if(scenario.cabin){
    expect(before.cabin).toMatchObject({used:false,stock});
    expected.cabin={used:true,stock:['LT031'],held:before.cabin.held+1};
   }
   await owner.locator('#resolveSearch').click();
   await chooseSearchButton(owner,scenario.name,scenario.button,dialogs);
   await owner.waitForFunction(()=>!pSearch&&!pEnc);
   await expect.poll(()=>owner.evaluate(view)).toEqual(expected);
   await expect(owner.locator('#search')).toBeDisabled();
   expect(dialogs).toEqual([expect.stringContaining(scenario.id==='SD031'?'Recover 1 Health':'Remove Poisoned')]);
   if(peer){
    const final=await canonical(peer);
    expect(await peer.evaluate(view,final.game)).toEqual(expected);
    expect(final.explorationAuthority3305.pendingByHero.Garruk).toBeUndefined();
    expect(await peer.evaluate(view,JSON.parse(fs.readFileSync(file,'utf8')).state.game)).toEqual(expected);
    const effect=scenario.choice==='draw'?{drawn:1}:scenario.choice==='cure'?{cured:true}:scenario.health?{recovered:scenario.health}:{};
    expect(receipts).toEqual([{cardId:scenario.id,choice:scenario.choice,...effect,
     ...(scenario.cabin?{cabinLoot:{itemId:scenario.cabin}}:{})}]);
   }else if(scenario.rejoin){
    const settledFile=path.join(server.dir,'recovery-settled.ascendance.json');
    const settled=await saveFile(owner,settledFile);
    expect(settled.pending.pSearch).toBeFalsy();
    await loadFileAfterReload(owner,settledFile);
    await expect.poll(()=>owner.evaluate(view)).toEqual(expected);
   }
   expect(errors).toEqual([]);
   await info.attach('search-recovery-native-receipt',{contentType:'application/json',
    body:JSON.stringify({scenario,online,before,after:await owner.evaluate(view),dialogs,receipts,persisted:!!peer||!!scenario.rejoin})});
  }finally{await ownerContext.close();if(peerContext)await peerContext.close()}
 });
}

for(const scenario of [
 {location:'L017',hand:4,health:1},
 {location:'L000',hand:5,health:0},
 {location:'L017',hand:4,health:0,noDraw:true},
])for(const online of [false,true]){
 signalTest('SD024 actual paid Search '+scenario.location+' from '+scenario.hand+' cards'+(scenario.noDraw?' with no draw stock':'')+
  ' in '+(online?'two clients':'solo'),async({page,browser,server},info)=>{
  const errors=[],dialogs=[];
  await open(page,server.url,errors);
  page.on('dialog',dialog=>dialogs.push(dialog.message()));
  const initial=await seed(page,{search:'SD024',location:scenario.location,actions:2,searchLimit:1,online});
  const staged=await page.evaluate(({hand,noDraw})=>{
   const hero=runtimeHeroState('Garruk'),cards=[...hero.hand,...hero.deck,...hero.discard];
   if(cards.length<=hand)throw Error('Garruk needs one available physical card before the prepared exhaustion case.');
   hero.hand=cards.slice(0,hand);hero.deck=noDraw?[]:cards.slice(hand);hero.discard=[];
   render();
   return structuredClone(hero);
  },scenario);
  initial.game.heroRuntimeStates.Garruk=staged;
  const peer=online?await browser.newPage():null;
  const file=path.join(server.dir,room+'.json');
  const snapshot=(game=g)=>{
   const visible=hero=>{
    const unit=game.heroRuntimeStates[hero],ids=cards=>cards.map(card=>card.uid||card.id);
    return {hp:unit.hp,hand:ids(unit.hand),deck:ids(unit.deck),discard:ids(unit.discard)};
   };
   return {garruk:visible('Garruk'),rowan:game.partyHeroes.includes('Rowan')?visible('Rowan'):null,
    actions:game.heroRuntimeStates.Garruk.actions,searches:game.tiles['0,0'].searchCount,
    encDeck:game.encDeck.map(card=>card.id),encDiscard:game.encDiscard.map(card=>card.id)};
  };
  try{
   if(peer){
    fs.writeFileSync(file,JSON.stringify({room,state:initial}));
    await open(peer,server.url,errors);await join(page,'Garruk');await join(peer,'Rowan');
   }
   const before=await page.evaluate(snapshot);
   expect(before.garruk.hand).toHaveLength(scenario.hand);
   expect(before.actions).toBe(2);
   await drawSearch(page,'SD024','Forgotten Memorial');
   await expect.poll(()=>page.evaluate(snapshot)).toEqual({...before,actions:1});
   const expected=structuredClone(before);
   expected.actions=1;expected.searches=1;
   if(!scenario.noDraw)expected.garruk.hand.push(expected.garruk.deck.shift());
   expected.garruk.hp+=scenario.health;
   await page.locator('#resolveSearch').click();
   await page.waitForFunction(()=>!pSearch&&!pEnc);
   await expect.poll(()=>page.evaluate(snapshot)).toEqual(expected);
   if(peer){
    const saved=JSON.parse(fs.readFileSync(file,'utf8')).state;
    expect(await peer.evaluate(snapshot,saved.game)).toEqual(expected);
    expect((await canonical(peer)).explorationAuthority3305.pendingByHero.Garruk).toBeUndefined();
   }
   expect(dialogs).toEqual([]);expect(errors).toEqual([]);
   await info.attach('forgotten-memorial-native-receipt',{contentType:'application/json',
    body:JSON.stringify({scenario,online,before,after:await page.evaluate(snapshot)})});
  }finally{if(peer)await peer.close()}
 });
}

for(const {garrukAccepts,online,phone=false,id='SD015'} of [
 {garrukAccepts:false,online:false},{garrukAccepts:false,online:true},
 {garrukAccepts:true,online:false},{garrukAccepts:true,online:true},
 {garrukAccepts:false,online:true,phone:true},
 {id:'SD036',garrukAccepts:false,online:false},{id:'SD036',garrukAccepts:false,online:true,phone:true},
 {id:'SD036',garrukAccepts:true,online:false},{id:'SD036',garrukAccepts:true,online:true},
]){
 const campsite=id==='SD036',name=campsite?'Safe Campsite':'Discarded Rations',decline=campsite?'Decline Recovery':'Decline Rations';
 signalTest(id+' actual paid Search Garruk '+(garrukAccepts?'opts in':'declines')+' and Rowan '+
  (garrukAccepts?'declines':'opts in')+' in '+(online?'three clients':'solo')+(phone?' with a phone peer':''),
 async({browser,server},info)=>{
  const party=['Garruk','Rowan','Elara'],errors=[],prompts=[];
  const contexts=await Promise.all(Array.from({length:online?3:1},(_,index)=>
   browser.newContext(phone&&index===1?phoneSearchPeer1061:undefined)));
  const [owner,originalPeer,outsider]=await Promise.all(contexts.map(context=>context.newPage()));
  let peer=originalPeer;
  const file=path.join(server.dir,room+'.json');
  const state=(game=g)=>({hp:game.partyHeroes.map(hero=>game.heroRuntimeStates[hero].hp),
   actions:game.heroRuntimeStates.Garruk.actions,searches:game.tiles['0,0'].searchCount,
   limitRound:game.tiles['0,0'].noExploreRound??null,discard:(game.partySearchDiscard1058??[]).map(card=>card.id),
   heroCards:game.partyHeroes.map(hero=>game.heroRuntimeStates[hero].hand.map(card=>card.uid||card.id)),
   encounterDeck:game.encDeck.map(card=>card.id),encounterDiscard:game.encDiscard.map(card=>card.id)});
  try{
   await open(owner,server.url,errors);
   const initial=await seed(owner,{search:id,location:'L006',actions:2,searchLimit:1,online,party,
    quest:campsite?'Q004':'Q003',event:campsite?'WE002':'WE001'});
   const fixtures=await owner.evaluate(campsite=>{
    const tile=structuredClone(LOCS.find(loc=>loc.id==='L003'));
    Object.assign(tile,{revealed:true,visited:true,revealResolved:true,enemies:[]});
    g.tiles['1,0']=tile;
    if(campsite){
     g.tiles['0,0'].edges={E:1,W:1};
     g.pool=[structuredClone(LOCS.find(loc=>loc.id==='L002'))];
    }
    for(const hero of g.partyHeroes){
     const unit=runtimeHeroState(hero);
     Object.assign(unit,{x:hero==='Elara'?1:0,y:0,hp:heroMaxHp(hero)-2});
    }
    render();return structuredClone({heroes:g.heroRuntimeStates,tile,origin:g.tiles['0,0'],pool:g.pool});
   },campsite);
   initial.game.heroRuntimeStates=fixtures.heroes;initial.game.tiles['1,0']=fixtures.tile;
   if(campsite){initial.game.tiles['0,0']=fixtures.origin;initial.game.pool=fixtures.pool;}
   if(peer){
    fs.writeFileSync(file,JSON.stringify({room,state:initial}));
    await open(peer,server.url,errors);await open(outsider,server.url,errors);
    await join(owner,'Garruk');await join(peer,'Rowan');await join(outsider,'Elara');
   }
   const before=await owner.evaluate(state);
   const during={...before,actions:1},after=structuredClone({...during,searches:1});
   after.hp[garrukAccepts?0:1]++;
   if(campsite){
    await expect(owner.locator('#explore')).toBeEnabled();
    after.limitRound=10;after.discard.push(id);
   }
   await drawSearch(owner,id,name);
   await expect.poll(()=>owner.evaluate(state)).toEqual(during);
   await owner.locator('#resolveSearch').click();
   if(peer){
    const ownerOffer=owner.locator('#ownerRationsOffer1061');
    await expect(ownerOffer).toContainText('Waiting for Rowan');
    await expect(outsider.locator('#partyRationsOffer1061')).toBeHidden();
    await ownerOffer.getByRole('button',{name:garrukAccepts?'Recover 1 Health':decline}).click();
    await expect(ownerOffer.getByRole('button',{name:'Recover 1 Health'})).toHaveCount(0);
    expect(await owner.evaluate(state)).toEqual(during);
    const savedBeforeReply=(await canonical(peer)).explorationAuthority3305.pendingByHero.Garruk;
    expect(savedBeforeReply.discardedRations1061).toEqual({recipients:['Garruk','Rowan'],
     answers:{Garruk:garrukAccepts?'recover':'decline'}});
    await peer.close();peer=await contexts[1].newPage();await open(peer,server.url,errors);await join(peer,'Rowan');
    const peerOffer=peer.locator(phone?'#phoneSearchOffers1061 #partyRationsOffer1061':'#partyRationsOffer1061');
    await expect(peerOffer).toBeVisible();
    await expect(peerOffer).toContainText(name);
    await peerOffer.getByRole('button',{name:garrukAccepts?decline:'Recover 1 Health'}).click();
    await expect(ownerOffer).toContainText('All participating Heroes have chosen.');
    expect(await owner.evaluate(state)).toEqual(during);
    await owner.locator('#resolveSearch').click();
   }else{
    await chooseSearchButton(owner,name,garrukAccepts?'Recover 1 Health':'Decline recovery',prompts);
    const rowan=owner.getByRole('dialog',{name,exact:true});
    await expect(rowan).toContainText('Should Rowan');
    await chooseSearchButton(owner,name,garrukAccepts?'Decline recovery':'Recover 1 Health',prompts);
   }
   await owner.waitForFunction(()=>!pSearch&&!pEnc);
   await expect.poll(()=>owner.evaluate(state)).toEqual(after);
   if(campsite)await expect(owner.locator('#explore')).toBeDisabled();
   if(peer){
    const saved=JSON.parse(fs.readFileSync(file,'utf8')).state;
    for(const client of [peer,outsider]){
     expect(await client.evaluate(state,(await canonical(client)).game)).toEqual(after);
     await expect(client.locator('#partyRationsOffer1061')).toBeHidden();
    }
    expect(await peer.evaluate(state,saved.game)).toEqual(after);
    expect(saved.explorationAuthority3305.pendingByHero.Garruk).toBeUndefined();
   }else{
    expect(prompts).toEqual([expect.stringContaining('Garruk'),expect.stringContaining('Rowan')]);
   }
   expect(errors).toEqual([]);
   await info.attach(campsite?'safe-campsite-native-receipt':'discarded-rations-native-receipt',{contentType:'application/json',
    body:JSON.stringify({online,phone,garrukAccepts,before,after:await owner.evaluate(state),prompts,outsider:'Elara'})});
  }finally{await Promise.all(contexts.map(context=>context.close()))}
 });
}

async function claimInspiredSearchTurn(page,hero,round){
 await page.waitForFunction(({hero,round})=>{
  const turn=ascRoomTurn33618.state();
  return turn?.round===round&&turn.phase==='Hero Phase'&&!turn.resolving&&(!turn.turnHero||turn.turnHero===hero);
 },{hero,round});
 expect(await page.evaluate(()=>ascRoomTurn33618.claim())).toBe(true);
 await page.waitForFunction(hero=>ascRoomTurn33618.state()?.turnHero===hero,hero);
}

function prisonerMessageView(game=g){
 const owned=game.inventory.Garruk.filter(item=>item.kind==='loot'&&item.id==='LT002');
 return {actions:game.heroRuntimeStates.Garruk.actions,searches:game.tiles['0,0'].searchCount,gold:game.gold,
  lootDeck:game.lootDeck,lootCount:owned.reduce((quantity,item)=>quantity+item.qty,0),searchDeck:game.searchDeck.map(card=>card.id),
  encDeck:game.encDeck.map(card=>card.id),encDiscard:game.encDiscard.map(card=>card.id)};
}

for(const scenario of [
 {quest:'Q006',location:'L010',event:'WE002',gain:true},
 {quest:'Q009',location:'L023',event:'WE003',gain:true},
 {quest:'Q002',location:'L010',event:'WE001'},
])for(const online of [false,true])signalTest(`SD091 actual paid Prisoner Message in ${scenario.quest} ${online?'in two clients':'in solo'}`,
 async({page,browser,server},info)=>{
 const errors=[],peerContext=online?await browser.newContext():null;
 let peer=peerContext?await peerContext.newPage():null;
 const file=path.join(server.dir,room+'.json'),stock=['LT034','LT002','LT117'];
 const unlock=scenario.location==='L023',spare=Number(!online&&!scenario.gain);
 try{
  await open(page,server.url,errors);
  const initial=await seed(page,{search:'SD091',encounter:'EN001',location:scenario.location,quest:scenario.quest,event:scenario.event,
   actions:1+Number(unlock)+spare,searchLimit:1,online});
  initial.game.lootDeck=stock;initial.game.campaign.effects=['A rumor about captives in a different Quest'];
  await page.evaluate(stock=>{g.lootDeck=stock;g.campaign.effects=['A rumor about captives in a different Quest'];render()},stock);
  if(peer){
   fs.writeFileSync(file,JSON.stringify({room,state:initial}));
   await open(peer,server.url,errors);await join(page,'Garruk');await join(peer,'Rowan');
  }
  if(unlock){
   const button=page.getByRole('button',{name:'Unlock · 1 Action',exact:true});await expect(button).toBeEnabled();await button.click();
   await page.waitForFunction(()=>g.tiles['0,0'].lockpickBypassed33621===true);
  }
  const before=await page.evaluate(prisonerMessageView);
  expect(before).toMatchObject({actions:1+spare,searches:0,gold:100,lootDeck:stock,searchDeck:['SD091'],encDeck:['EN001'],encDiscard:[]});
  await drawSearch(page,'SD091','Prisoner Message');
  await expect.poll(()=>page.evaluate(prisonerMessageView)).toMatchObject({actions:spare,searches:0,lootDeck:stock});
  await page.locator('#resolveSearch').click();await page.waitForFunction(()=>!pSearch&&!pEnc);
  const expected={...before,actions:spare+Number(!!scenario.gain),searches:1,lootDeck:scenario.gain?stock:['LT034','LT117'],
   lootCount:before.lootCount+(scenario.gain?0:1)};
  const check=client=>expect.poll(()=>client.evaluate(prisonerMessageView)).toEqual(expected);
  await check(page);
  const settled=await page.evaluate(prisonerMessageView);
  if(peer){
   await check(peer);
   const disk=JSON.parse(fs.readFileSync(file,'utf8')).state;
   expect(await peer.evaluate(prisonerMessageView,disk.game)).toEqual(expected);
   expect(disk.explorationAuthority3305.pendingByHero.Garruk).toBeUndefined();
   await peer.close();peer=await peerContext.newPage();await open(peer,server.url,errors);await join(peer,'Rowan');await check(peer);
  }else{
   const save=path.join(server.dir,'prisoner-message.ascendance.json');
   await saveFile(page,save);await loadFileAfterReload(page,save);await check(page);
  }
  expect(errors).toEqual([]);
  await info.attach('prisoner-message-native-receipt',{contentType:'application/json',
   body:JSON.stringify({scenario,online,before,settled,restored:await (peer??page).evaluate(prisonerMessageView)})});
 }finally{if(peerContext)await peerContext.close()}
});

function beaconInstructionsView(game=g){
 const unit=game.heroRuntimeStates.Garruk,cards=rows=>rows.map(card=>card.uid??card.id);
 return {round:game.round,actions:unit.actions,searches:game.tiles['0,0'].searchCount,searchDeck:game.searchDeck.map(card=>card.id),
  hand:cards(unit.hand),deck:cards(unit.deck),discount:game.q003BeaconDiscountRound??null,
  beaconLit:game.campaign.q003?.beaconLit??false,receipt:game.campaign.q003?.beaconReceipt1061??null,
  status:game.campaign.questStatus?.Q003??null,victoryExploration:game.campaign.afterQuestExplore32920?.active===true};
}

for(const discount of [true,false])for(const online of [false,true])signalTest(
 `SD098 actual paid Beacon Instructions ${discount?'discounts the Watchtower Beacon':'draws one Hero card outside Q003'} in ${online?'two clients':'solo'}`,
 async({page,browser,server},info)=>{
 const errors=[],peerContext=online?await browser.newContext():null;
 let peer=peerContext?await peerContext.newPage():null;
 const file=path.join(server.dir,room+'.json');
 try{
  await open(page,server.url,errors);
  const initial=await seed(page,{search:'SD098',location:'L017',quest:discount?'Q003':'Q005',
   event:discount?'WE001':'WE002',actions:2,searchLimit:1,online});
  if(discount)initial.game.campaign.q003=await page.evaluate(()=>{
   Object.assign(g.campaign.q003,{watchtowerRevealed:true,spawned:true,beaconLit:false,resolved:false});
   render();return structuredClone(g.campaign.q003);
  });
  if(peer){
   fs.writeFileSync(file,JSON.stringify({room,state:initial}));
   await open(peer,server.url,errors);await join(page,'Garruk');await join(peer,'Rowan');
  }
  const before=await page.evaluate(beaconInstructionsView);
  expect(before).toMatchObject({round:10,actions:2,searches:0,discount:null,searchDeck:['SD098']});
  expect(before.deck.length).toBeGreaterThan(0);
  if(discount)await expect(page.locator('#lightBeacon')).toHaveText('Light Beacon · 2 Actions');
  await drawSearch(page,'SD098','Beacon Instructions');
  await page.locator('#resolveSearch').click();await page.waitForFunction(()=>!pSearch&&!pEnc);
  const expected={...before,actions:1,searches:1,discount:discount?10:null,
   hand:discount?before.hand:[...before.hand,before.deck[0]],deck:discount?before.deck:before.deck.slice(1)};
  const check=(client,view=expected)=>expect.poll(()=>client.evaluate(beaconInstructionsView)).toMatchObject(view);
  await check(page);
  const settled=await page.evaluate(beaconInstructionsView);
  if(peer){
   await check(peer);
   const disk=JSON.parse(fs.readFileSync(file,'utf8')).state;
   expect(await peer.evaluate(beaconInstructionsView,disk.game)).toMatchObject(expected);
   expect(disk.explorationAuthority3305.pendingByHero.Garruk).toBeUndefined();
   await peer.close();peer=await peerContext.newPage();await open(peer,server.url,errors);await join(peer,'Rowan');await check(peer);
  }else{
   const save=path.join(server.dir,'beacon-instructions.ascendance.json');
   await saveFile(page,save);await loadFileAfterReload(page,save);await check(page);
  }
  const restored=await (peer??page).evaluate(beaconInstructionsView);
  if(discount){
   await info.attach('beacon-instructions-restored-cost',{
    contentType:'application/json',body:JSON.stringify(await page.evaluate(()=>({
     round:g.round,stamp:g.q003BeaconDiscountRound,cost:ascLocationQuestRules33627.beaconCost(g),
     runtimeReady:!!window.ascLocationQuest33627,button:document.getElementById('lightBeacon').textContent,
    }))),
   });
   const beacon=page.locator('#lightBeacon');await expect(beacon).toHaveText('Light Beacon · 1 Action');
   await expect(beacon).toBeEnabled();await beacon.click();
   const lit={searches:1,beaconLit:true,receipt:{hero:'Garruk',cost:1,tileKey:'0,0'},status:'Completed',victoryExploration:true};
   await check(page,lit);if(peer)await check(peer,lit);
  }
  expect(errors).toEqual([]);
  await info.attach('beacon-instructions-native-receipt',{contentType:'application/json',
   body:JSON.stringify({discount,online,before,settled,restored,final:await page.evaluate(beaconInstructionsView)})});
 }finally{if(peerContext)await peerContext.close()}
});

function inspiredSearchView(game=g){
 const rules=ascStatusRules33627,attack=ascEnemyHeroAttack1074,hero=game.heroRuntimeStates.Garruk;
 const owner=id=>{
  const unit=game.heroRuntimeStates[id];
  return {inspired:rules.has(unit,'Inspired'),attack:attack.attackValue(game,id),duration:unit.statusDurations33628?.Inspired?.sources?.[0]?.duration??null};
 };
 return {round:game.round,searches:game.tiles['0,0'].searchCount,actions:hero.actions,
  owners:Object.fromEntries(game.partyHeroes.map(id=>[id,owner(id)])),stock:game.lootDeck,
  inventory:game.inventory,activeHero:game.roomAuthority3300?.turnHero??game.activeHero};
}

for(const online of [false,true])signalTest('SD088 actual paid Search draws one Loot and retains Inspired through the recipient’s next turn in '+
 (online?'two clients':'solo'),async({page,browser,server},info)=>{
 const errors=[];
 const peerContext=online?await browser.newContext():null;
 let peer=peerContext?await peerContext.newPage():null;
 const file=path.join(server.dir,room+'.json'),stock=['LT031','LT117','LT002'];
 try{
  await open(page,server.url,errors);
  const initial=await seed(page,{search:'SD088',location:'L006',actions:2,searchLimit:1,online});
  initial.game.lootDeck=stock;
  await page.evaluate(stock=>{g.lootDeck=stock;render()},stock);
  if(peer){
   fs.writeFileSync(file,JSON.stringify({room,state:initial}));
   await open(peer,server.url,errors);
   await join(page,'Garruk');await join(peer,'Rowan');
  }
  const before=await page.evaluate(inspiredSearchView),base=before.owners.Garruk.attack;
  expect(before).toMatchObject({round:10,actions:2,searches:0,stock,owners:{Garruk:{inspired:false}}});
  await drawSearch(page,'SD088','Burned Farmstead');
  await page.locator('#resolveSearch').click();
  await page.waitForFunction(()=>!pSearch&&!pEnc);
  const check=(client,expected)=>expect.poll(()=>client.evaluate(inspiredSearchView)).toMatchObject(expected);
  const inspired={inspired:true,attack:base+1,duration:'Until the end of your next turn.'};
  const retired={inspired:false,attack:base,duration:null},expectedLoot=['LT031','LT117'];
  await check(page,{actions:1,searches:1,stock:expectedLoot,owners:{Garruk:inspired}});
  const settled=await page.evaluate(inspiredSearchView);
  const ownQty=inv=>inv.Garruk.filter(row=>row.id==='LT002').reduce((n,row)=>n+row.qty,0);
  expect(ownQty(settled.inventory)).toBe(ownQty(before.inventory)+1);
  if(peer){
   expect(settled.inventory.Rowan).toEqual(before.inventory.Rowan);
   await check(peer,{stock:expectedLoot,owners:{Garruk:inspired,Rowan:before.owners.Rowan}});
   await peer.close();peer=await peerContext.newPage();await open(peer,server.url,errors);await join(peer,'Rowan');
   await check(peer,{stock:expectedLoot,owners:{Garruk:inspired}});
   expect(await page.evaluate(()=>ascRoomTurn33618.end())).toBe(true);
   await claimInspiredSearchTurn(peer,'Rowan',10);
   await check(peer,{round:10,owners:{Garruk:inspired}});
   expect(await peer.evaluate(()=>ascRoomTurn33618.end())).toBe(true);
   await claimInspiredSearchTurn(page,'Garruk',11);
  }else{
   const save=path.join(server.dir,'burned-farmstead.ascendance.json');
   await saveFile(page,save);await loadFileAfterReload(page,save);
   await check(page,{stock:expectedLoot,owners:{Garruk:inspired}});
   await page.evaluate(()=>endTurn());
   await page.waitForFunction(()=>g.round===11&&g.phase==='Hero Phase');
  }
  const next=await page.evaluate(inspiredSearchView);
  await check(page,{round:11,owners:{Garruk:inspired}});
  if(peer)expect(await page.evaluate(()=>ascRoomTurn33618.end())).toBe(true);
  else await page.evaluate(()=>endTurn());
  await check(page,{stock:expectedLoot,owners:{Garruk:retired}});
  if(peer){
   await check(peer,{owners:{Garruk:retired,Rowan:before.owners.Rowan}});
   const disk=JSON.parse(fs.readFileSync(file,'utf8')).state;
   expect(await peer.evaluate(inspiredSearchView,disk.game)).toMatchObject({stock:expectedLoot,searches:1,owners:{Garruk:retired}});
   expect(disk.explorationAuthority3305.pendingByHero.Garruk).toBeUndefined();
  }
  expect(errors).toEqual([]);
  await info.attach('burned-farmstead-native-receipt',{contentType:'application/json',
   body:JSON.stringify({online,before,settled,next,expired:await page.evaluate(inspiredSearchView)})});
 }finally{if(peerContext)await peerContext.close()}
});

function goblinKingEvidenceView(game=g){
 const cards=rows=>rows.map(card=>card.uid??card.id);
 return {actions:game.heroRuntimeStates.Garruk.actions,searches:game.tiles['0,0'].searchCount,gold:game.gold,
  lootDeck:game.lootDeck,lootCount:game.inventory.Garruk.filter(item=>item.id==='LT002').reduce((qty,item)=>qty+item.qty,0),
  heroes:Object.fromEntries(game.partyHeroes.map(hero=>{
   const unit=game.heroRuntimeStates[hero];return [hero,{hand:cards(unit.hand),deck:cards(unit.deck),position:[unit.x,unit.y]}];
  })),searchDeck:game.searchDeck.map(card=>card.id),searchDiscard:(game.partySearchDiscard1058||[]).map(card=>card.id),
  encDeck:game.encDeck.map(card=>card.id),encDiscard:game.encDiscard.map(card=>card.id)};
}

for(const scenario of [{quest:'Q010',event:'WE004',location:'L020',drawHeroes:true},{quest:'Q005',event:'WE002',location:'L019'}])
for(const online of [false,true])signalTest(`SD099 actual paid Evidence of the Goblin King in ${scenario.event} ${online?'in two clients':'in solo'}`,
 async({page,browser,server},info)=>{
 const errors=[],peerContext=online?await browser.newContext():null;
 let peer=peerContext?await peerContext.newPage():null;
 const file=path.join(server.dir,room+'.json'),stock=['LT034','LT002','LT117'];
 try{
  await open(page,server.url,errors);
  const initial=await seed(page,{search:'SD099',location:scenario.location,quest:scenario.quest,event:scenario.event,
   actions:2,searchLimit:1,online,party:['Garruk','Rowan']});
  const scene=await page.evaluate(stock=>{
   g.lootDeck=stock;runtimeHeroState('Rowan').x=1;
   const tile=LOCS.find(tile=>tile.id==='L001');
   g.tiles['1,0']={...tile,visited:true,revealed:true,revealResolved:true,enemies:[]};
   render();return structuredClone(g.tiles);
  },stock);
  initial.game.tiles=scene;initial.game.lootDeck=stock;initial.game.heroRuntimeStates.Rowan.x=1;
  if(peer){
   fs.writeFileSync(file,JSON.stringify({room,state:initial}));
   await open(peer,server.url,errors);await join(page,'Garruk');await join(peer,'Rowan');
  }
  const before=await page.evaluate(goblinKingEvidenceView);
  expect(before).toMatchObject({actions:2,searches:0,gold:100,lootDeck:stock,searchDeck:['SD099'],
   heroes:{Garruk:{position:[0,0]},Rowan:{position:[1,0]}}});
  await drawSearch(page,'SD099','Evidence of the Goblin King');
  await page.locator('#resolveSearch').click();await page.waitForFunction(()=>!pSearch&&!pEnc);
  const extra=Number(!!scenario.drawHeroes);
  const heroes=Object.fromEntries(Object.entries(before.heroes).map(([hero,unit])=>{
   expect(unit.deck.length).toBeGreaterThan(0);
   return [hero,{...unit,hand:[...unit.hand,...unit.deck.slice(0,extra)],deck:unit.deck.slice(extra)}];
  }));
  const expected={...before,actions:1,searches:1,gold:130,lootDeck:['LT034','LT117'],lootCount:before.lootCount+1,heroes,
   searchDeck:[],searchDiscard:['SD099']};
  const check=client=>expect.poll(()=>client.evaluate(goblinKingEvidenceView)).toEqual(expected);
  await check(page);
  const settled=await page.evaluate(goblinKingEvidenceView);
  if(peer){
   await check(peer);
   const disk=JSON.parse(fs.readFileSync(file,'utf8')).state;
   expect(await peer.evaluate(goblinKingEvidenceView,disk.game)).toEqual(expected);
   expect(disk.explorationAuthority3305.pendingByHero.Garruk).toBeUndefined();
   await peer.close();peer=await peerContext.newPage();await open(peer,server.url,errors);await join(peer,'Rowan');await check(peer);
  }else{
   const save=path.join(server.dir,'goblin-king-evidence.ascendance.json');
   await saveFile(page,save);await loadFileAfterReload(page,save);await check(page);
  }
  expect(errors).toEqual([]);
  await info.attach('goblin-king-evidence-native-receipt',{contentType:'application/json',
   body:JSON.stringify({scenario,online,before,settled,restored:await (peer??page).evaluate(goblinKingEvidenceView)})});
 }finally{if(peerContext)await peerContext.close()}
});

function stonebrookRefugeesView(game=g){
 return {gold:game.gold,searches:game.tiles['0,0'].searchCount,
  actors:Object.fromEntries(game.partyHeroes.map(hero=>{
   const unit=game.heroRuntimeStates[hero];
   return [hero,{hp:unit.hp,actions:unit.actions,x:unit.x,y:unit.y}];
  })),encounters:game.encDeck.map(card=>card.id),encounterDiscard:game.encDiscard.map(card=>card.id),
  searchDeck:game.searchDeck.map(card=>card.id),searchDiscard:(game.partySearchDiscard1058??[]).map(card=>card.id),
  effects:game.campaign.effects??[]};
}

for(const scenario of [
 {label:'Q001 local recovery',quest:'Q001',event:'WE001',site:'L000'},
 {label:'Q008 active Siege supplies',quest:'Q008',event:'WE003',site:'L000',siege:true},
 {label:'Stonebrook Falls prevents recovery',quest:'Q003',event:'WE001',site:'L040',fallen:true},
])for(const online of [false,true])signalTest(`SD087 actual paid Search ${scenario.label} in ${online?'two clients':'solo'}`,
 async({page,browser,server},info)=>{
 const errors=[],peerContext=online?await browser.newContext():null;
 let peer=peerContext?await peerContext.newPage():null;
 const file=path.join(server.dir,room+'.json');
 try{
  await open(page,server.url,errors);
  const initial=await seed(page,{search:'SD087',encounter:'EN001',location:scenario.site,quest:scenario.quest,
   event:scenario.event,actions:2,searchLimit:1,online,party:['Garruk','Rowan']});
  initial.game=await page.evaluate(fallen=>{
   const rowan=runtimeHeroState('Rowan');Object.assign(rowan,{x:0,y:0,hp:heroMaxHp('Rowan')-2});
   if(fallen)g.campaign.effects=['Stonebrook Falls'];
   render();return structuredClone(g);
  },!!scenario.fallen);
  if(peer){
   initial.game.roomAuthority3300={version:'3.36.21',round:10,phase:'Hero Phase',turnHero:'Garruk',
    started:{Garruk:true,Rowan:false},actions:{Garruk:2,Rowan:0},startSeqByHero:{Garruk:1,Rowan:0},
    passed:{Garruk:false,Rowan:false},activationSeq:1,seq:4};
   fs.writeFileSync(file,JSON.stringify({room,state:initial}));
   await open(peer,server.url,errors);await join(page,'Garruk');await join(peer,'Rowan');
  }
  const before=await page.evaluate(stonebrookRefugeesView);
  expect(before).toMatchObject({gold:100,searches:0,actors:{Garruk:{actions:2},Rowan:{x:0,y:0}},
   encounters:['EN001'],encounterDiscard:[],searchDeck:['SD087'],searchDiscard:[]});
  await drawSearch(page,'SD087','Stonebrook Refugees');
  await page.locator('#resolveSearch').click();await page.waitForFunction(()=>!pSearch&&!pEnc);
  const heal=scenario.siege||scenario.fallen?0:1;
  const expected={gold:100+(scenario.siege?20:0),searches:1,encounters:['EN001'],encounterDiscard:[],searchDeck:[],searchDiscard:['SD087'],
   actors:{Garruk:{hp:before.actors.Garruk.hp+heal,actions:1},Rowan:{hp:before.actors.Rowan.hp+heal}},effects:before.effects};
  const check=client=>expect.poll(()=>client.evaluate(stonebrookRefugeesView)).toMatchObject(expected);
  await check(page);
  const settled=await page.evaluate(stonebrookRefugeesView);
  if(peer){
   await check(peer);
   const disk=JSON.parse(fs.readFileSync(file,'utf8')).state;
   expect(await peer.evaluate(stonebrookRefugeesView,disk.game)).toMatchObject(expected);
   expect(disk.explorationAuthority3305.pendingByHero.Garruk).toBeUndefined();
   await peer.close();peer=await peerContext.newPage();await open(peer,server.url,errors);await join(peer,'Rowan');await check(peer);
  }else{
   const save=path.join(server.dir,'stonebrook-refugees.ascendance.json');
   await saveFile(page,save);await loadFileAfterReload(page,save);await check(page);
  }
  expect(errors).toEqual([]);
  await info.attach('stonebrook-refugees-native-receipt',{contentType:'application/json',
   body:JSON.stringify({scenario,online,before,settled,restored:await (peer??page).evaluate(stonebrookRefugeesView)})});
 }finally{if(peerContext)await peerContext.close()}
});

for(const online of [false,true])signalTest('SD084 actual paid Search gives the chosen off-site Hero Inspired until their own next turn ends in '+
 (online?'two clients':'solo'),async({page,browser,server},info)=>{
 const errors=[],prompts=[];
 const peerContext=online?await browser.newContext():null;
 let peer=peerContext?await peerContext.newPage():null;
 const file=path.join(server.dir,room+'.json'),stock=['LT001','LT002'];
 try{
  await open(page,server.url,errors);
  const initial=await seed(page,{search:'SD084',location:'L000',actions:2,searchLimit:1,online,party:['Garruk','Rowan']});
  const staged=await page.evaluate(stock=>{
   const tile=structuredClone(LOCS.find(loc=>loc.id==='L003'));
   Object.assign(tile,{revealed:true,visited:true,revealResolved:true,enemies:[]});
   g.tiles['1,0']=tile;
   Object.assign(runtimeHeroState('Rowan'),{x:1,y:0});
   g.lootDeck=stock;
   render();return structuredClone({rowan:runtimeHeroState('Rowan'),tile});
  },stock);
  initial.game.lootDeck=stock;initial.game.heroRuntimeStates.Rowan=staged.rowan;initial.game.tiles['1,0']=staged.tile;
  if(peer){
   fs.writeFileSync(file,JSON.stringify({room,state:initial}));
   await open(peer,server.url,errors);
   await join(page,'Garruk');await join(peer,'Rowan');
  }
  const before=await page.evaluate(inspiredSearchView),base=before.owners.Rowan.attack;
  expect(before).toMatchObject({round:10,actions:2,searches:0,stock,owners:{Garruk:{inspired:false},Rowan:{inspired:false}}});
  expect(await page.evaluate(()=>({searcher:runtimeHeroState('Garruk').x,recipient:runtimeHeroState('Rowan').x}))).toEqual({searcher:0,recipient:1});
  await drawSearch(page,'SD084','Old Soldier');
  await page.locator('#resolveSearch').click();
  await chooseSearchButton(page,'Old Soldier','Rowan',prompts);
  await page.waitForFunction(()=>!pSearch&&!pEnc);
  const check=(client,expected)=>expect.poll(()=>client.evaluate(inspiredSearchView)).toMatchObject(expected);
  const inspired={inspired:true,attack:base+1,duration:'Until the end of your next turn.'};
  const retired={inspired:false,attack:base,duration:null};
  await check(page,{actions:1,searches:1,stock,owners:{Garruk:before.owners.Garruk,Rowan:inspired}});
  const settled=await page.evaluate(inspiredSearchView);
  expect(settled.inventory).toEqual(before.inventory);
  if(peer){
   await check(peer,{stock,owners:{Garruk:before.owners.Garruk,Rowan:inspired}});
   await peer.close();peer=await peerContext.newPage();await open(peer,server.url,errors);await join(peer,'Rowan');
   await check(peer,{stock,owners:{Rowan:inspired}});
   expect(await page.evaluate(()=>ascRoomTurn33618.end())).toBe(true);
   await claimInspiredSearchTurn(peer,'Rowan',10);
  }else{
   await page.evaluate(()=>passHero32521());
   await check(page,{round:10,owners:{Rowan:inspired}});
   await page.evaluate(()=>switchHero('Rowan'));
  }
  const next=await (peer??page).evaluate(inspiredSearchView);
  expect(next).toMatchObject({round:10,activeHero:'Rowan',owners:{Rowan:inspired}});
  if(peer)expect(await peer.evaluate(()=>ascRoomTurn33618.end())).toBe(true);
  else await page.evaluate(()=>passHero32521());
  await check(page,{stock,owners:{Garruk:before.owners.Garruk,Rowan:retired}});
  if(peer){
   await check(peer,{owners:{Rowan:retired}});
   const disk=JSON.parse(fs.readFileSync(file,'utf8')).state;
   expect(await peer.evaluate(inspiredSearchView,disk.game)).toMatchObject({stock,searches:1,owners:{Rowan:retired}});
   expect(disk.explorationAuthority3305.pendingByHero.Garruk).toBeUndefined();
  }
  expect(prompts).toEqual([expect.stringContaining('Rowan')]);
  expect(errors).toEqual([]);
  await info.attach('old-soldier-native-receipt',{contentType:'application/json',
   body:JSON.stringify({online,before,settled,next,expired:await page.evaluate(inspiredSearchView),recipientLocation:'1,0',prompts})});
 }finally{if(peerContext)await peerContext.close()}
});

for(const treatment of [
 {id:'SD083',name:'Herbalist',branch:'uses local recovery fallback',site:'L043',heal:2,recipient:'Rowan',prompts:1},
 {id:'SD083',name:'Herbalist',branch:'chooses a local Hero and exact Condition',site:'L006',recipient:'Rowan',
  starting:['Poisoned','Bleeding','Burning','Inspired'],condition:'Burning',prompts:2},
 {id:'SD035',name:'Medicinal Herbs',branch:'removes only Poisoned',site:'L006',recipient:'Rowan',
  starting:['Poisoned','Burning','Inspired'],condition:'Poisoned',prompts:1},
 {id:'SD035',name:'Medicinal Herbs',branch:'removes only Bleeding',site:'L043',recipient:'Rowan',
  starting:['Bleeding','Burning','Inspired'],condition:'Bleeding',prompts:1},
 {id:'SD035',name:'Medicinal Herbs',branch:'chooses Bleeding with both present',site:'L006',recipient:'Rowan',
  starting:['Poisoned','Bleeding','Burning','Inspired'],condition:'Bleeding',prompts:2},
 {id:'SD035',name:'Medicinal Herbs',branch:'recovers 1 Health with only one local Hero',site:'L043',heal:1,recipient:'Garruk',prompts:0},
])for(const online of [false,true]){
 signalTest(`${treatment.id} actual paid Search ${treatment.branch} in ${online?'two clients':'solo'}`,async({page,browser,server},info)=>{
  const errors=[],prompts=[],peer=online?await browser.newPage():null;
  const file=path.join(server.dir,room+'.json');
  try{
   await open(page,server.url,errors);
   const original=treatment.id==='SD083';
   const initial=await seed(page,{search:treatment.id,location:treatment.site,actions:2,searchLimit:1,online,
    quest:original?'Q003':'Q004',event:original?'WE001':'WE002',party:['Garruk','Rowan','Elara']});
   const staged=await page.evaluate(({condition,starting,recipient,id})=>{
    const site=structuredClone(LOCS.find(loc=>loc.id==='L003'));
    Object.assign(site,{revealed:true,visited:true,revealResolved:true,enemies:[]});g.tiles['1,0']=site;
    const A=runtimeHeroState('Garruk'),B=runtimeHeroState('Rowan'),C=runtimeHeroState('Elara');
    A.conditions=condition?['Poisoned']:id==='SD035'?['Rooted']:[];
    Object.assign(B,{x:recipient==='Rowan'?0:1,y:0,hp:heroMaxHp('Rowan')-2,conditions:starting??['Rooted']});
    Object.assign(C,{x:1,y:0,hp:heroMaxHp('Elara')-2,conditions:['Poisoned']});
    for(const status of B.conditions)ascStatusRules33627.recordApplication(B,status,{source:'herbalist-fixture',round:g.round,duration:'Until removed.'});
    render();return structuredClone({heroes:g.heroRuntimeStates,site});
   },treatment);
   initial.game.heroRuntimeStates=staged.heroes;initial.game.tiles['1,0']=staged.site;
   if(peer){
    fs.writeFileSync(file,JSON.stringify({room,state:initial}));
    await open(peer,server.url,errors);await join(page,'Garruk');await join(peer,'Rowan');
   }
   const read=(game=g)=>({actions:game.heroRuntimeStates.Garruk.actions,searches:game.tiles['0,0'].searchCount,loot:game.lootDeck,
    discarded:(game.partySearchDiscard1058??[]).map(card=>card.id),
    heroes:Object.fromEntries(game.partyHeroes.map(hero=>{
     const u=game.heroRuntimeStates[hero];
     return [hero,{hp:u.hp,conditions:(u.conditions||[]).map(ascStatusRules33627.name),x:u.x}];
    }))});
   const before=await page.evaluate(read),expected=structuredClone(before);
   expect(before).toMatchObject({actions:2,searches:0,heroes:{Rowan:{x:treatment.recipient==='Rowan'?0:1},Elara:{x:1,conditions:['Poisoned']}}});
   expected.actions=1;expected.searches=1;
   const recipient=expected.heroes[treatment.recipient];
   if(treatment.condition)recipient.conditions=recipient.conditions.filter(name=>name!==treatment.condition);
   else recipient.hp+=treatment.heal;
   if(!original)expected.discarded.push(treatment.id);
   await drawSearch(page,treatment.id,treatment.name);
   await page.locator('#resolveSearch').click();
   if(treatment.prompts>=1){
    const recipientName=await page.evaluate(hero=>heroDisplayName(hero),treatment.recipient);
    await chooseSearchButton(page,treatment.name,recipientName,prompts);
   }
   if(treatment.prompts===2)await chooseSearchButton(page,treatment.name,'Remove '+treatment.condition,prompts);
   await page.waitForFunction(()=>!pSearch&&!pEnc);
   await expect.poll(()=>page.evaluate(read)).toEqual(expected);
   if(peer){
    const saved=JSON.parse(fs.readFileSync(file,'utf8')).state;
    expect(await peer.evaluate(read,saved.game)).toEqual(expected);
    expect((await canonical(peer)).explorationAuthority3305.pendingByHero.Garruk).toBeUndefined();
   }
   expect(prompts).toHaveLength(treatment.prompts);
   if(prompts.length)expect(prompts[0]).not.toContain('Elara');
   expect(errors).toEqual([]);
   await info.attach(original?'herbalist-native-receipt':'medicinal-herbs-native-receipt',{contentType:'application/json',
    body:JSON.stringify({online,card:treatment.id,recipient:treatment.recipient,condition:treatment.condition,before,after:await page.evaluate(read),prompts})});
  }finally{if(peer)await peer.close()}
 });
}

for(const {online,phone=false} of [{online:false},{online:true},{online:true,phone:true}]){
 signalTest('SD100 actual paid Search recovers the party and removes only each chosen eligible Condition in '+
 (online?'two clients':'solo')+(phone?' with a phone peer':''),async({page,browser,server},info)=>{
 const errors=[],prompts=[],peerContext=online?await browser.newContext(phone?phoneSearchPeer1061:undefined):null;
 let peer=peerContext?await peerContext.newPage():null;
 const file=path.join(server.dir,room+'.json');
 const view=(game=g)=>({
  actions:game.heroRuntimeStates.Garruk.actions,searches:game.tiles['0,0'].searchCount,
  heroes:Object.fromEntries(game.partyHeroes.map(hero=>{
   const unit=game.heroRuntimeStates[hero];
   return [hero,{hp:unit.hp,conditions:(unit.conditions||[]).map(ascStatusRules33627.name),x:unit.x}];
  })),loot:game.lootDeck,
 });
 try{
  await open(page,server.url,errors);
  const initial=await seed(page,{search:'SD100',location:'L012',actions:2,searchLimit:1,online,party:['Garruk','Rowan','Elara']});
  const staged=await page.evaluate(()=>{
   const site=structuredClone(LOCS.find(loc=>loc.id==='L003'));
   Object.assign(site,{revealed:true,visited:true,revealResolved:true,enemies:[]});
   g.tiles['1,0']=site;
   const conditions={
    Garruk:['Scorched','Rooted','Weakened','Inspired'],
    Rowan:['Diseased','Poisoned','Rooted','Crippled'],
    Elara:['Cursed','Disarmed','Infected'],
   };
   for(const hero of g.partyHeroes){
    const unit=runtimeHeroState(hero);
    Object.assign(unit,{x:hero==='Garruk'?0:1,y:0,hp:heroMaxHp(hero)-3,conditions:conditions[hero]});
    for(const condition of unit.conditions)ascStatusRules33627.recordApplication(unit,condition,{
     source:'hope-native-fixture',round:g.round,duration:'Until the end of your next turn.',
    });
   }
   render();return structuredClone({heroes:g.heroRuntimeStates,site});
  });
  initial.game.heroRuntimeStates=staged.heroes;initial.game.tiles['1,0']=staged.site;
  if(peer){
   fs.writeFileSync(file,JSON.stringify({room,state:initial}));
   await open(peer,server.url,errors);await join(page,'Garruk');await join(peer,'Rowan');
  }
  const before=await page.evaluate(view),during={...before,actions:1},expected=structuredClone(during);
  expect(before).toMatchObject({actions:2,searches:0,heroes:{Garruk:{x:0},Rowan:{x:1},Elara:{x:1}}});
  Object.assign(expected.heroes.Garruk,{hp:before.heroes.Garruk.hp+1,conditions:['Weakened','Inspired']});
  Object.assign(expected.heroes.Rowan,{hp:before.heroes.Rowan.hp+1,conditions:['Diseased','Rooted','Crippled']});
  expected.heroes.Elara.hp+=2;expected.searches=1;
  await drawSearch(page,'SD100','Hope Endures');
  await expect.poll(()=>page.evaluate(view)).toEqual(during);
  await page.locator('#resolveSearch').click();
  if(peer){
   const ownerOffer=page.locator('#ownerHopeOffer1061');
   await expect(ownerOffer).toContainText('Waiting for Rowan');
   await expect(ownerOffer.getByRole('button',{name:'Remove Scorched'})).toHaveCount(0);
   await ownerOffer.getByRole('button',{name:'Remove Rooted'}).click();
   await expect(ownerOffer.getByRole('button',{name:'Remove Rooted'})).toHaveCount(0);
   expect(await page.evaluate(view)).toEqual(during);
   await peer.close();peer=await peerContext.newPage();await open(peer,server.url,errors);await join(peer,'Rowan');
   const panel=peer.locator(phone?'#phoneSearchOffers1061 #partyHopeOffer1061':'#partyHopeOffer1061');
   await expect(panel).toBeVisible();
   await expect(panel).toContainText('Hope Endures');
   await expect(panel.getByRole('button',{name:'Remove Diseased'})).toHaveCount(0);
   await expect(panel.getByRole('button',{name:'Remove Crippled'})).toHaveCount(0);
   await panel.getByRole('button',{name:'Remove Poisoned'}).click();
   await expect(ownerOffer).toContainText('All affected Heroes have chosen.');
   expect(await page.evaluate(view)).toEqual(during);
   await page.locator('#resolveSearch').click();
  }else{
   await chooseSearchButton(page,'Hope Endures','Remove Rooted',prompts);
   const rowan=page.getByRole('dialog',{name:'Hope Endures',exact:true});
   await expect(rowan).toContainText('remove from Rowan');
   await chooseSearchButton(page,'Hope Endures','Remove Poisoned',prompts);
   expect(prompts).toHaveLength(2);
   expect(prompts[0]).not.toContain('Scorched');
   expect(prompts[1]).not.toContain('Diseased');
  }
  await page.waitForFunction(()=>!pSearch&&!pEnc);
  await expect.poll(()=>page.evaluate(view)).toEqual(expected);
  if(peer){
   await expect(peer.locator('#partyHopeOffer1061')).toBeHidden();
   const state=JSON.parse(fs.readFileSync(file,'utf8')).state;
   expect(await peer.evaluate(view,state.game)).toEqual(expected);
   expect((await canonical(peer)).explorationAuthority3305.pendingByHero.Garruk).toBeUndefined();
  }
  expect(errors).toEqual([]);
  await info.attach('hope-endures-native-receipt',{contentType:'application/json',
   body:JSON.stringify({online,phone,before,after:await page.evaluate(view),prompts,paidSearch:true})});
  }finally{if(peerContext)await peerContext.close()}
 });
}

function supplyRouteGoldView(game=g){
 return {gold:game.gold,actions:game.heroRuntimeStates.Garruk.actions,searches:game.tiles['0,0'].searchCount,
  searchDeck:game.searchDeck.map(card=>card.id),searchDiscard:(game.partySearchDiscard1058||[]).map(card=>card.id),
  encounterDeck:game.encDeck.map(card=>card.id),encounterDiscard:game.encDiscard.map(card=>card.id),lootDeck:game.lootDeck};
}

for(const online of [false,true])signalTest(`SD093 actual paid Supply Route Search awards its independent 20 Gold in ${online?'two clients':'solo'}`,
 async({page,browser,server},info)=>{
 const errors=[],peerContext=online?await browser.newContext():null;
 let peer=peerContext?await peerContext.newPage():null;
 const file=path.join(server.dir,room+'.json');
 try{
  await open(page,server.url,errors);
  const initial=await seed(page,{search:'SD093',encounter:'EN001',location:'L052',actions:2,searchLimit:1,online});
  if(peer){
   fs.writeFileSync(file,JSON.stringify({room,state:initial}));
   await open(peer,server.url,errors);await join(page,'Garruk');await join(peer,'Rowan');
  }
  const before=await page.evaluate(supplyRouteGoldView);
  expect(before).toMatchObject({gold:100,actions:2,searches:0,searchDeck:['SD093'],encounterDeck:['EN001'],encounterDiscard:[]});
  await drawSearch(page,'SD093','Supply Route');
  await page.locator('#resolveSearch').click();await page.waitForFunction(()=>!pSearch&&!pEnc);
  const expected={...before,gold:120,actions:1,searches:1,searchDeck:[],searchDiscard:['SD093']};
  const check=client=>expect.poll(()=>client.evaluate(supplyRouteGoldView)).toEqual(expected);
  await check(page);
  const settled=await page.evaluate(supplyRouteGoldView);
  if(peer){
   await check(peer);
   const disk=JSON.parse(fs.readFileSync(file,'utf8')).state;
   expect(await peer.evaluate(supplyRouteGoldView,disk.game)).toEqual(expected);
   expect(disk.explorationAuthority3305.pendingByHero.Garruk).toBeUndefined();
   await peer.close();peer=await peerContext.newPage();await open(peer,server.url,errors);await join(peer,'Rowan');await check(peer);
  }else{
   const save=path.join(server.dir,'supply-route-gold.ascendance.json');
   await saveFile(page,save);await loadFileAfterReload(page,save);await check(page);
  }
  expect(errors).toEqual([]);
  await info.attach('supply-route-independent-gold-receipt',{contentType:'application/json',
   body:JSON.stringify({online,before,settled,restored:await (peer??page).evaluate(supplyRouteGoldView)})});
 }finally{if(peerContext)await peerContext.close()}
});

for(const mode of ['rolled','fixed'])for(const online of [false,true])signalTest(
 `SD093 Supply Route reduces a ${mode} Goblin First Visit after ${online?'room rejoin':'solo save reload'}`,async({page,browser,server},info)=>{
 const errors=[],peerContext=online?await browser.newContext():null;
 const file=path.join(server.dir,room+'.json');
 let peer=peerContext?await peerContext.newPage():null;
 try{
  await open(page,server.url,errors);
  const state=await seed(page,{search:'SD093',encounter:'EN009',location:'L052',actions:3,searchLimit:1,villageTrail:true,online,
   fixed:mode==='fixed'?3:undefined});
  if(peer){
   fs.writeFileSync(file,JSON.stringify({room,state}));
   await open(peer,server.url,errors);await join(page,'Garruk');await join(peer,'Rowan');
   await page.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Garruk');
  }
  await drawSearch(page,'SD093','Supply Route');
  await page.locator('#resolveSearch').click();
  const armed=()=>({gold:g.gold,round:g.round,reduction:ascPartyResourceExtras1058.travelReductionCount(g,'SD093'),
   searches:g.tiles['0,0'].searchCount,actions:runtimeHeroState('Garruk').actions});
  const expected={gold:120,round:10,reduction:1,searches:1,actions:2};
  await expect.poll(()=>page.evaluate(armed)).toEqual(expected);
  if(peer){
   await peer.close();peer=await peerContext.newPage();await open(peer,server.url,errors);await join(peer,'Rowan');
   await expect.poll(()=>peer.evaluate(armed)).toEqual(expected);
  }else{
   const save=path.join(server.dir,'supply-route-armed.ascendance.json');
   await saveFile(page,save);await loadFileAfterReload(page,save);
   await expect.poll(()=>page.evaluate(armed)).toEqual(expected);
  }
  await page.evaluate(()=>runtimeHeroMove(1,0));
  await encounterPending(page,'EN009','Abandoned Goblin Camp');
  const pending=await page.evaluate(()=>({source:pEnc.source,mode:pEnc.severityMode,base:pEnc.baseRoll,fixed:pEnc.fixedSeverity,
   modifier:pEnc.worldModifier,severity:pEnc.severity,reduction:pEnc.supplyRouteReduction1061,
   remaining:ascPartyResourceExtras1058.travelReductionCount(g,'SD093')}));
  expect(pending).toMatchObject({source:'First Visit',mode,reduction:1,remaining:0,
   severity:mode==='fixed'?2:Math.max(1,Math.max(1,pending.base+pending.modifier)-1)});
  if(mode==='fixed')expect(pending).toMatchObject({base:null,fixed:3});
  await expect(page.locator('#severity')).toContainText('Supply Route −1 Severity');
  if(peer){
   const saved=JSON.parse(fs.readFileSync(file,'utf8')).state;
   expect(saved.game.supplyRoute1061).toBeUndefined();
   expect((await canonical(peer)).explorationAuthority3305.pendingByHero.Garruk).toMatchObject({
    card:{id:'EN009'},severity:pending.severity,supplyRouteReduction1061:1});
  }
  await page.locator('#resolveEnc').click();
  await page.waitForFunction(()=>!pEnc&&g.tiles['1,0'].visited);
  const closed=peer?(await canonical(peer)).game:await page.evaluate(()=>g);
  expect(closed.encDiscard.map(card=>card.id)).toEqual(['EN009']);
  expect(closed.supplyRoute1061).toBeUndefined();
  expect(errors).toEqual([]);
  await info.attach('supply-route-native-severity',{contentType:'application/json',
   body:JSON.stringify({online,armed:expected,pending,discard:closed.encDiscard.map(card=>card.id)})});
 }finally{if(peerContext)await peerContext.close()}
});

for(const online of [false,true])signalTest(
 `SD089 Goblin War Plans can be kept or discarded by name before a ${online?'hosted':'solo'} Encounter`,async({page,browser,server},info)=>{
 const errors=[],decisions=[],peerContext=online?await browser.newContext():null;
 let peer=peerContext?await peerContext.newPage():null;
 const file=path.join(server.dir,room+'.json'),physical='physical-war-plans';
 try{
  await open(page,server.url,errors);
  const initial=await seed(page,{search:'SD089',encounter:'EN009',location:'L010',actions:2,searchLimit:1,
   fixed:3,villageTrail:true,quest:'Q004',event:'WE002',online});
  initial.game.searchDeck[0].uid=physical;
  await page.evaluate(uid=>g.searchDeck[0].uid=uid,physical);
  if(peer){
   fs.writeFileSync(file,JSON.stringify({room,state:initial}));
   await open(peer,server.url,errors);await join(page,'Garruk');await join(peer,'Rowan');
   await page.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Garruk');
  }
  const view=()=>({held:ascPartyResourceExtras1058.warPlans(g)?.card?.uid??null,
   deck:g.searchDeck.map(card=>card.uid),discard:(g.partySearchDiscard1058||[]).map(card=>card.uid),
   actions:runtimeHeroState('Garruk').actions});
  await drawSearch(page,'SD089','Goblin War Plans');
  expect(await page.evaluate(()=>pSearch.card.uid)).toBe(physical);
  await page.locator('#resolveSearch').click();
  const kept={held:physical,deck:[],discard:[],actions:1};
  await expect.poll(()=>page.evaluate(view)).toEqual(kept);
  await page.waitForFunction(()=>!pSearch);
  if(peer){
   await peer.close();peer=await peerContext.newPage();await open(peer,server.url,errors);await join(peer,'Rowan');
   await expect.poll(()=>peer.evaluate(view)).toEqual(kept);
  }else{
   const save=path.join(server.dir,'war-plans-kept.ascendance.json');
   await saveFile(page,save);await loadFileAfterReload(page,save);
   await expect.poll(()=>page.evaluate(view)).toEqual(kept);
  }
  expect(await page.evaluate(()=>!pSearch)).toBe(true);
  await page.evaluate(()=>runtimeHeroMove(1,0));
  await encounterPending(page,'EN009','Abandoned Goblin Camp');
  const use=page.getByRole('button',{name:'Use Goblin War Plans',exact:true});
  if(peer)await expect(peer.getByRole('button',{name:'Use Goblin War Plans',exact:true})).toBeHidden();
  await use.click();
  await chooseSearchButton(page,'Goblin War Plans','Keep War Plans',decisions);
  expect(await page.evaluate(view)).toEqual({...kept,actions:0});
  expect(await page.evaluate(()=>pEnc.severity)).toBe(3);
  await use.click();
  await chooseSearchButton(page,'Goblin War Plans','Discard War Plans',decisions);
  await expect.poll(()=>page.evaluate(view)).toEqual({held:null,deck:[],discard:[physical],actions:0});
  await expect(use).toBeHidden();
  await expect(page.locator('#warPlansApplied1061')).toBeVisible();
  const pending=await page.evaluate(()=>({severity:pEnc.severity,text:pEnc.text,reduction:pEnc.warPlansReduction1061}));
  expect(pending).toMatchObject({severity:1,reduction:2});
  expect(pending.text).toContain('10 Gold');
  if(peer){
   const roomPending=(await canonical(peer)).explorationAuthority3305.pendingByHero.Garruk;
   expect(roomPending).toMatchObject({severity:1,warPlansReduction1061:2});
   await expect.poll(()=>peer.evaluate(view)).toEqual({held:null,deck:[],discard:[physical],actions:0});
  }
  await page.locator('#resolveEnc').click();
  await page.waitForFunction(()=>!pEnc&&g.tiles['1,0'].visited);
  expect(errors).toEqual([]);
  await info.attach('war-plans-physical-severity',{contentType:'application/json',
   body:JSON.stringify({online,physical,kept,decisions,pending,spent:await page.evaluate(view)})});
 }finally{if(peerContext)await peerContext.close()}
});

function journalSearchView(game=g){
 return {actions:game.heroRuntimeStates.Garruk.actions,health:game.heroRuntimeStates.Garruk.hp,
  searches:game.tiles['0,0'].searchCount,gold:game.gold,
  search:game.searchDeck.map(card=>card.id),discard:(game.partySearchDiscard1058||[]).map(card=>card.id),
  locations:game.pool.map(tile=>tile.id),encounters:game.encDeck.map(card=>card.id),loot:game.lootDeck};
}

for(const order of ['swap','keep'])for(const online of [false,true])signalTest(
 `SD010 actual paid Traveler’s Journal ${order} ${online?'in two clients':'in solo'}`,
 async({page,browser,server},info)=>{
  const errors=[],peerContext=online?await browser.newContext():null;
  let peer=peerContext?await peerContext.newPage():null;
  const file=path.join(server.dir,room+'.json');
  try{
   const inspected=[];
   await open(page,server.url,errors);
   const initial=await seed(page,{search:'SD010',online,actions:2,searchLimit:1,nextSearch:['SD001','SD002','SD003']});
   if(peer){
    fs.writeFileSync(file,JSON.stringify({room,state:initial}));
    await open(peer,server.url,errors);await join(page,'Garruk');await join(peer,'Rowan');
   }
   const before=await page.evaluate(journalSearchView);
   expect(before).toMatchObject({actions:2,searches:0,search:['SD010','SD001','SD002','SD003'],discard:[]});
   await drawSearch(page,'SD010',"Traveler's Journal");
   const pending=await page.evaluate(journalSearchView);
   expect(pending).toEqual({...before,actions:1,search:['SD001','SD002','SD003']});
   await page.locator('#resolveSearch').click();
   await chooseSearchButton(page,"Traveler's Journal",order==='swap'?'Swap cards':'Keep order',inspected);
   expect(inspected[0]).toContain('1. Hidden Cache');expect(inspected[0]).toContain('2. Forgotten Coin Purse');
   expect(inspected[0]).not.toContain('Abandoned Pack');
   const expected={...pending,searches:1,discard:['SD010'],search:order==='swap'?['SD002','SD001','SD003']:pending.search};
   const check=client=>expect.poll(()=>client.evaluate(journalSearchView)).toEqual(expected);
   await check(page);
   expect(await page.evaluate(()=>!pSearch)).toBe(true);
   const settled=await page.evaluate(journalSearchView);
   if(peer){
    await check(peer);
    const disk=JSON.parse(fs.readFileSync(file,'utf8')).state;
    expect(await peer.evaluate(journalSearchView,disk.game)).toEqual(expected);
    expect(disk.explorationAuthority3305.pendingByHero.Garruk).toBeUndefined();
    await peer.close();peer=await peerContext.newPage();await open(peer,server.url,errors);await join(peer,'Rowan');await check(peer);
   }else{
    const save=path.join(server.dir,'travelers-journal.ascendance.json');
    await saveFile(page,save);await loadFileAfterReload(page,save);await check(page);
   }
   expect(errors).toEqual([]);
   await info.attach('travelers-journal-native-receipt',{contentType:'application/json',
    body:JSON.stringify({order,online,inspected,before,pending,settled,restored:await (peer??page).evaluate(journalSearchView)})});
  }finally{if(peerContext)await peerContext.close()}
 });

for(const scenario of [
 {id:'SD026',name:'Hidden Grotto',site:'L012',order:'discard'},
 {id:'SD026',name:'Hidden Grotto',site:'L012',order:'keep'},
 {id:'SD037',name:"Old Watcher's Perch",site:'L009',order:'3,1,2'},
 {id:'SD037',name:"Old Watcher's Perch",site:'L009',order:'2,3,1'},
])for(const online of [false,true])signalTest(
 `${scenario.id} actual paid ${scenario.name} ${scenario.order} ${online?'in two clients':'in solo'}`,
 async({page,browser,server},info)=>{
  const errors=[],peerContext=online?await browser.newContext():null;
  let peer=peerContext?await peerContext.newPage():null;
  const file=path.join(server.dir,room+'.json'),grotto=scenario.id==='SD026';
  const view=journalSearchView;
  try{
   const inspected=[];
   await open(page,server.url,errors);
   const initial=await seed(page,{search:scenario.id,location:scenario.site,quest:'Q009',event:'WE003',
    online,actions:2,searchLimit:1,nextSearch:['SD001','SD002','SD003','SD007']});
   initial.game.pool=await page.evaluate(site=>{
    g.pool=g.pool.filter(tile=>tile.id!==site);return structuredClone(g.pool);
   },scenario.site);
   if(peer){
    fs.writeFileSync(file,JSON.stringify({room,state:initial}));
    await open(peer,server.url,errors);await join(page,'Garruk');await join(peer,'Rowan');
   }
   const before=await page.evaluate(view);
   expect(before).toMatchObject({actions:2,searches:0,search:[scenario.id,'SD001','SD002','SD003','SD007'],discard:[]});
   await drawSearch(page,scenario.id,scenario.name);
   const pending=await page.evaluate(view);
   expect(pending).toEqual({...before,actions:1,search:before.search.slice(1)});
   await page.locator('#resolveSearch').click();
   const choice=page.getByRole('dialog',{name:scenario.name,exact:true});
   await expect(choice).toBeVisible();
   const atInspection=await page.evaluate(()=>({health:runtimeHeroState('Garruk').hp,searches:g.tiles['0,0'].searchCount,
    top:g.searchDeck[0]?.id}));
   if(grotto)await chooseSearchButton(page,scenario.name,scenario.order==='discard'?'Discard card':'Keep on top',inspected);
   else{
    const names=['Hidden Cache','Forgotten Coin Purse','Abandoned Pack'];
    const [first,second]=scenario.order.split(',').map(index=>names[Number(index)-1]);
    await chooseSearchButton(page,scenario.name,first,inspected);
    await expect(choice).toContainText('Choose the next card');
    await chooseSearchButton(page,scenario.name,second,inspected);
   }
   await page.waitForFunction(()=>!pSearch);
   const expected={...pending,searches:1,discard:[scenario.id]};
   if(grotto){
    expected.health+=2;
    expect(atInspection).toEqual({health:expected.health,searches:0,top:'SD001'});
    expect(inspected[0]).toContain('Hidden Cache');expect(inspected[0]).not.toContain('Forgotten Coin Purse');
    if(scenario.order==='discard'){
     expected.discard.unshift(expected.search[0]);expected.search=expected.search.slice(1);
    }
   }else{
    for(const name of ['Hidden Cache','Forgotten Coin Purse','Abandoned Pack'])expect(inspected[0]).toContain(name);
    expect(inspected[0]).not.toContain('Buried Strongbox');
    expected.search=[...scenario.order.split(',').map(index=>pending.search[Number(index)-1]),pending.search[3]];
   }
   const check=client=>expect.poll(()=>client.evaluate(view)).toEqual(expected);
   await check(page);
   const settled=await page.evaluate(view);
   if(peer){
    await check(peer);
    const disk=JSON.parse(fs.readFileSync(file,'utf8')).state;
    expect(await peer.evaluate(view,disk.game)).toEqual(expected);
    expect(disk.explorationAuthority3305.pendingByHero.Garruk).toBeUndefined();
    await peer.close();peer=await peerContext.newPage();await open(peer,server.url,errors);await join(peer,'Rowan');await check(peer);
   }else{
    const save=path.join(server.dir,'search-deck-inspection.ascendance.json');
    await saveFile(page,save);await loadFileAfterReload(page,save);await check(page);
   }
   expect(errors).toEqual([]);
   await info.attach('search-deck-inspection-native-receipt',{contentType:'application/json',
    body:JSON.stringify({scenario,online,inspected,atInspection,before,pending,settled,restored:await (peer??page).evaluate(view)})});
  }finally{if(peerContext)await peerContext.close()}
 });

function journalAtRuinsView(game=g){
 const actor=game.heroRuntimeStates.Garruk;
 const ruins=game.tiles['1,0'];
 return {actions:actor.actions,position:[actor.x,actor.y],originSearches:game.tiles['0,0'].searchCount,
  ruins:ruins?{id:ruins.id,searches:ruins.searchCount}:null,stack:game.pool.map(tile=>tile.id),
  search:game.searchDeck.map(card=>card.id),discard:(game.partySearchDiscard1058||[]).map(card=>card.id)};
}

for(const online of [false,true])signalTest(
 `SD002 named Forgotten Remains resolves an offsite free Gold Search ${online?'in two clients':'after a solo save'}`,
 async({page,browser,server},info)=>{
  const errors=[],choices=[],peerContext=online?await browser.newContext():null,peer=await peerContext?.newPage();
  const file=path.join(server.dir,room+'.json');
  const save=path.join(server.dir,'forgotten-remains-pending.ascendance.json');
  try{
   await open(page,server.url,errors,dialog=>{if(dialog.message().includes('Forgotten Remains'))errors.push(dialog.message())});
   const initial=await seed(page,{search:'SD002',location:'L003',online,actions:2,searchLimit:1});
   initial.game.pool=await page.evaluate(()=>{
    const tile=g.pool.find(tile=>tile.id==='L005');
    if(!tile)throw Error('Q003 must supply its printed Ancient Ruins.');
    g.pool=[tile];return structuredClone(g.pool);
   });
   if(peer){
    fs.writeFileSync(file,JSON.stringify({room,state:initial}));
    await open(peer,server.url,errors);await join(page,'Garruk');await join(peer,'Rowan');
   }
   await page.locator('#explore').click();await page.waitForFunction(()=>pLoc?.id==='L005');
   await page.locator('#placements').getByRole('button',{name:'Place E · rotate 0°',exact:true}).click();
   const dialog=page.getByRole('dialog',{name:'Forgotten Remains',exact:true});
   await expect(dialog).toBeVisible();
   if(peer)await expect(peer.getByRole('dialog',{name:'Forgotten Remains',exact:true})).toBeHidden();
   else{
    const downloading=page.waitForEvent('download');
    await page.evaluate(()=>saveGameFile());
    await (await downloading).saveAs(save);
    const saved=JSON.parse(fs.readFileSync(save,'utf8')).state.game;
    expect(saved.tiles['1,0']).toMatchObject({revealingHero33627:'Garruk',revealResolved:false});
    await loadFileAfterReload(page,save);
   }
   await chooseSearchButton(page,'Forgotten Remains','Search Ancient Ruins',choices);
   await expect(page.locator('#searchName')).toHaveText('Forgotten Coin Purse');
   const pending=await page.evaluate(journalAtRuinsView);
   expect(pending).toMatchObject({actions:1,position:[0,0],originSearches:0,ruins:{id:'L005',searches:0},search:[]});
   const oldGold=await page.evaluate(()=>g.gold);
   await page.locator('#resolveSearch').click();
   const checked=client=>expect.poll(()=>client.evaluate(()=>({
    gold:g.gold,position:[runtimeHeroState('Garruk').x,runtimeHeroState('Garruk').y],actions:heroActionCount('Garruk'),
    origin:g.tiles['0,0'].searchCount,ruins:g.tiles['1,0'].searchCount,revealer:g.tiles['1,0'].firstReveal33627?.hero,
   }))).toEqual({gold:oldGold+15,position:[0,0],actions:1,origin:0,ruins:1,revealer:'Garruk'});
   await checked(page);if(peer)await checked(peer);
   await expect(dialog).toBeHidden();
   expect(errors).toEqual([]);
   await info.attach('forgotten-remains-gold-receipt',{contentType:'application/json',
    body:JSON.stringify({online,choices,pending,after:await page.evaluate(journalAtRuinsView),gold:oldGold+15})});
  }finally{if(peerContext)await peerContext.close()}
 });

function hiddenAlcoveView(game=g){
 const hero=game.heroRuntimeStates.Garruk;
 const site=game.tiles['1,0']?.id==='L005'?game.tiles['1,0']:game.tiles['0,0'];
 return {actions:hero.actions,position:[hero.x,hero.y],hp:hero.hp,gold:game.gold,
  site:{id:site.id,searches:site.searchCount},originSearches:game.tiles['0,0'].searchCount,
  cardStock:game.searchDeck.map(card=>card.id),cardDiscard:(game.partySearchDiscard1058||[]).map(card=>card.id),
  loot:game.lootDeck,inventory:game.inventory.Garruk.map(item=>[item.id,item.qty]),
  encounterDeck:game.encDeck.map(card=>card.id),encounterDiscard:game.encDiscard.map(card=>card.id),
  encounter:game.activeEncounter320?.id??null};
}

for(const scenario of [
 {location:'L012',quest:'Q009',event:'WE003',encounter:'EN030'},
 {location:'L005',quest:'Q003',event:'WE001',encounter:'EN030'},
 {location:'L079',quest:'Q018',event:'WE006',encounter:'EN041',empty:true},
 {location:'L003',quest:'Q003',event:'WE001',encounter:'EN030',reveal:true},
])for(const online of [false,true])signalTest(
 `SD018 actual Hidden Alcove ${scenario.reveal?'through the offsite Ancient Ruins Reveal':'at '+scenario.location} ${online?'in two clients':'in solo'}`,
 async({page,browser,server},info)=>{
 const errors=[],dialogs=[],peerContext=online?await browser.newContext():null;
 let peer=peerContext?await peerContext.newPage():null;
 const file=path.join(server.dir,room+'.json');
 const contained={id:'LT002',qty:1,sealed:true};
 const stock=scenario.empty?[contained,'LT118']:[{id:'LT002',qty:2},contained,'LT118'];
 try{
  await open(page,server.url,errors,dialog=>{if(dialog.message().includes('Forgotten Remains'))errors.push(dialog.message())});
  // Seed the authored deck and map state. During the free branch, draw SD018
  // only after the actual Explore places Ancient Ruins next to the Hero.
  const initial=await seed(page,{search:scenario.reveal?'SD002':'SD018',location:scenario.location,
   quest:scenario.quest,event:scenario.event,encounter:scenario.encounter,actions:2,online});
  const snapshot=await page.evaluate(({reveal,stock})=>{
   g.lootDeck=stock;
   if(reveal){
    const ruins=g.pool.find(tile=>tile.id==='L005');
    if(!ruins)throw Error('Q003 must supply its printed Ancient Ruins.');
    g.pool=[ruins];g.searchDeck=[structuredClone(SEARCH.find(card=>card.id==='SD018'))];
   }
   return {lootDeck:g.lootDeck,pool:g.pool,searchDeck:g.searchDeck};
  },{reveal:!!scenario.reveal,stock});
  Object.assign(initial.game,snapshot);
  if(peer){
   fs.writeFileSync(file,JSON.stringify({room,state:initial}));
   await open(peer,server.url,errors);await join(page,'Garruk');await join(peer,'Rowan');
  }
  const before=await page.evaluate(hiddenAlcoveView);
  expect(before).toMatchObject({actions:2,position:[0,0],cardStock:['SD018'],cardDiscard:[],loot:stock,encounter:null});
  if(scenario.reveal){
   await page.locator('#explore').click();
   await page.waitForFunction(()=>pLoc?.id==='L005');
   await page.locator('#placements').getByRole('button',{name:'Place E · rotate 0°',exact:true}).click();
   if(peer)await expect(peer.getByRole('dialog',{name:'Forgotten Remains',exact:true})).toBeHidden();
   await chooseSearchButton(page,'Forgotten Remains','Search Ancient Ruins',dialogs);
   await page.waitForFunction(()=>pSearch?.card?.id==='SD018');
   expect(await page.evaluate(()=>({source:pSearch.source,free:pSearch.free,x:pSearch.x,y:pSearch.y})))
    .toEqual({source:'Forgotten Remains',free:true,x:1,y:0});
  }else await drawSearch(page,'SD018','Hidden Alcove');
  await page.locator('#resolveSearch').click();
  await page.waitForFunction(()=>!pSearch&&!pEnc);
  const inventory=structuredClone(before.inventory);
  if(!scenario.empty){
   const potion=inventory.find(row=>row[0]==='LT002');
   if(potion)potion[1]++;
   else inventory.push(['LT002',1]);
  }
  const expected={...before,actions:1,site:{id:scenario.reveal?'L005':scenario.location,searches:1},
   originSearches:scenario.reveal?0:1,cardStock:[],cardDiscard:['SD018'],
   loot:scenario.empty?stock:[{id:'LT002',qty:1},contained,'LT118'],inventory};
  const check=client=>expect.poll(()=>client.evaluate(hiddenAlcoveView)).toEqual(expected);
  await check(page);
  if(peer){
   await check(peer);
   const disk=JSON.parse(fs.readFileSync(file,'utf8')).state;
   expect(await peer.evaluate(hiddenAlcoveView,disk.game)).toEqual(expected);
   expect(disk.explorationAuthority3305.pendingByHero.Garruk).toBeUndefined();
   await peer.close();peer=await peerContext.newPage();await open(peer,server.url,errors);await join(peer,'Rowan');await check(peer);
  }else{
   const save=path.join(server.dir,'hidden-alcove.ascendance.json');
   await saveFile(page,save);await loadFileAfterReload(page,save);await check(page);
  }
  expect(dialogs).toHaveLength(scenario.reveal?1:0);
  expect(errors).toEqual([]);
  await info.attach('hidden-alcove-native-receipt',{contentType:'application/json',
   body:JSON.stringify({scenario,online,before,expected,restored:await (peer??page).evaluate(hiddenAlcoveView)})});
 }finally{if(peerContext)await peerContext.close()}
});

for(const online of [false,true])signalTest(`SD010 actual Ancient Ruins Reveal free Search ${online?'in two clients':'in solo'}`,
 async({page,browser,server},info)=>{
  const errors=[],peerContext=online?await browser.newContext():null;
  let peer=peerContext?await peerContext.newPage():null;
  const file=path.join(server.dir,room+'.json'),dialogs=[];
  try{
   await open(page,server.url,errors,dialog=>{if(dialog.message().includes('Forgotten Remains'))errors.push(dialog.message())});
   const initial=await seed(page,{search:'SD010',location:'L003',online,actions:3,searchLimit:1,
    nextSearch:['SD001','SD002','SD003']});
   initial.game.pool=await page.evaluate(()=>{
    const ruins=g.pool.find(tile=>tile.id==='L005');
    if(!ruins)throw Error('Q003 must supply its printed Ancient Ruins.');
    g.pool=[ruins];return structuredClone(g.pool);
   });
   if(peer){
    fs.writeFileSync(file,JSON.stringify({room,state:initial}));
    await open(peer,server.url,errors);await join(page,'Garruk');await join(peer,'Rowan');
   }
   const before=await page.evaluate(journalAtRuinsView);
   expect(before.stack).toContain('L005');
   expect(before).toMatchObject({actions:3,position:[0,0],originSearches:0,ruins:null,
    search:['SD010','SD001','SD002','SD003'],discard:[]});
   await page.locator('#explore').click();
   await page.waitForFunction(()=>pLoc?.id==='L005');
   await page.locator('#placements').getByRole('button',{name:'Place E · rotate 0°',exact:true}).click();
   await chooseSearchButton(page,'Forgotten Remains','Search Ancient Ruins',dialogs);
   await page.waitForFunction(()=>pSearch?.card?.id==='SD010');
   await expect(page.locator('#searchName')).toHaveText("Traveler's Journal");
   const pending=await page.evaluate(journalAtRuinsView);
   expect(pending.stack).not.toContain('L005');
   expect(pending).toEqual({...before,actions:2,stack:pending.stack,ruins:{id:'L005',searches:0},search:before.search.slice(1)});
   expect(await page.evaluate(()=>({source:pSearch.source,free:pSearch.free,x:pSearch.x,y:pSearch.y})))
    .toEqual({source:'Forgotten Remains',free:true,x:1,y:0});
   await page.locator('#resolveSearch').click();
   await chooseSearchButton(page,"Traveler's Journal",'Swap cards',dialogs);
   await page.waitForFunction(()=>!pSearch);
   expect(dialogs).toHaveLength(2);
   expect(dialogs[0]).toContain('Immediately Search Ancient Ruins without spending an Action');
   expect(dialogs[1]).toContain('1. Hidden Cache');expect(dialogs[1]).toContain('2. Forgotten Coin Purse');
   const expected={...pending,ruins:{id:'L005',searches:1},search:['SD002','SD001','SD003'],discard:['SD010']};
   const check=client=>expect.poll(()=>client.evaluate(journalAtRuinsView)).toEqual(expected);
   await check(page);
   if(peer){
    await check(peer);
    const disk=JSON.parse(fs.readFileSync(file,'utf8')).state;
    expect(await peer.evaluate(journalAtRuinsView,disk.game)).toEqual(expected);
    expect(disk.game.tiles['1,0'].firstReveal33627.hero).toBe('Garruk');
    await peer.close();peer=await peerContext.newPage();await open(peer,server.url,errors);await join(peer,'Rowan');await check(peer);
   }else{
    const save=path.join(server.dir,'free-search-travelers-journal.ascendance.json');
    await saveFile(page,save);await loadFileAfterReload(page,save);await check(page);
   }
   expect(errors).toEqual([]);
   await info.attach('ancient-ruins-travelers-journal-receipt',{contentType:'application/json',
    body:JSON.stringify({online,dialogs,before,pending,restored:await (peer??page).evaluate(journalAtRuinsView)})});
  }finally{if(peerContext)await peerContext.close()}
 });

for(const accepts of [true,false])signalTest(`Last-Action Ancient Ruins Reveal resumes ${accepts?'Journal Search':'decline'} after owner rejoin`,
 async({page,browser,server},info)=>{
  const errors=[],peerContext=await browser.newContext(),peer=await peerContext.newPage();
  const hostContext=page.context(),file=path.join(server.dir,room+'.json'),dialogs=[];
  let resumed,upstream,disconnected=false;
  const saved=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  try{
   await page.routeWebSocket(/\/ws(?:\?|$)/,route=>{
    if(disconnected)return route.close();
    upstream=route.connectToServer();
    route.onMessage(message=>{if(!disconnected)upstream.send(message)});
   });
   await open(page,server.url,errors,dialog=>{if(dialog.message().includes('Forgotten Remains'))errors.push(dialog.message())});
   await open(peer,server.url,errors);
   const initial=await seed(page,{search:'SD010',location:'L003',online:true,actions:1,searchLimit:1,
    nextSearch:['SD001','SD002','SD003']});
   initial.game.pool=await page.evaluate(()=>{
    const ruins=g.pool.find(tile=>tile.id==='L005');
    if(!ruins)throw Error('Q003 must supply its printed Ancient Ruins.');
    g.pool=[ruins];return structuredClone(g.pool);
   });
   fs.writeFileSync(file,JSON.stringify({room,state:initial}));
   await join(page,'Garruk');await join(peer,'Rowan');
   const before=await page.evaluate(journalAtRuinsView);
   expect(before).toMatchObject({actions:1,position:[0,0],originSearches:0,ruins:null,search:['SD010','SD001','SD002','SD003']});
   await page.locator('#explore').click();await page.waitForFunction(()=>pLoc?.id==='L005');
   await page.locator('#placements').getByRole('button',{name:'Place E · rotate 0°',exact:true}).click();
   const originalDialog=page.getByRole('dialog',{name:'Forgotten Remains',exact:true});
   await expect(originalDialog).toContainText('Immediately Search Ancient Ruins without spending an Action');
   expect(saved().roomAuthority3300).toMatchObject({turnHero:'Garruk',actions:{Garruk:0}});
   expect(saved().tiles['1,0'].revealResolved).toBe(false);
   expect(upstream).toBeDefined();
   disconnected=true;
   await page.close();
   expect(saved().tiles['1,0'].revealResolved).toBe(false);
   expect(saved().roomAuthority3300.turnHero).toBe('Garruk');
   resumed=await hostContext.newPage();
   await open(resumed,server.url,errors,dialog=>{if(dialog.message().includes('Forgotten Remains'))errors.push(dialog.message())});
   await join(resumed,'Garruk');
   await chooseSearchButton(resumed,'Forgotten Remains',accepts?'Search Ancient Ruins':'Skip Search',dialogs);
   if(accepts){
    await expect(resumed.locator('#searchName')).toHaveText("Traveler's Journal");
    await expect.poll(()=>saved().roomAuthority3300.turnHero).toBe('Garruk');
    await resumed.locator('#resolveSearch').click();
    await chooseSearchButton(resumed,"Traveler's Journal",'Swap cards',dialogs);
   }
   await expect.poll(()=>saved().roomAuthority3300.turnHero).toBeNull();
   const final=saved();
   expect(final.roomAuthority3300.round).toBe(10);
   expect(final.tiles['1,0']).toMatchObject({searchCount:Number(accepts),revealResolved:true});
   expect(final.heroRuntimeStates.Garruk).toMatchObject({actions:0,x:0,y:0});
   expect(final.searchDeck.map(card=>card.id)).toEqual(accepts?['SD002','SD001','SD003']:before.search);
   expect((final.partySearchDiscard1058||[]).map(card=>card.id)).toEqual(accepts?['SD010']:[]);
   expect(dialogs).toHaveLength(accepts?2:1);expect(dialogs[0]).toContain('Immediately Search Ancient Ruins without spending an Action');
   if(accepts){expect(dialogs[1]).toContain('1. Hidden Cache');expect(dialogs[1]).toContain('2. Forgotten Coin Purse');}
   expect(errors).toEqual([]);
   await info.attach('last-action-ancient-ruins-native-receipt',{contentType:'application/json',
    body:JSON.stringify({accepts,before,dialogs,final:await peer.evaluate(journalAtRuinsView,final),released:true,round:10})});
  }finally{
   if(fs.existsSync(file)){
    const last=saved();
    await info.attach('ancient-ruins-reconnect-diagnostic',{contentType:'application/json',body:JSON.stringify({
     dialogs,errors,disconnected,turn:last.roomAuthority3300,reveal:last.tiles['1,0']?.revealResolved,
     searches:last.tiles['1,0']?.searchCount,deck:last.searchDeck.map(card=>card.id),
    })});
   }
   if(resumed)await resumed.close();await peerContext.close();
  }
 });

function bedrollSearchView(game=g){
 const heroes=Object.fromEntries(game.partyHeroes.map(hero=>{
  const unit=game.heroRuntimeStates[hero];
  return [hero,{health:unit.hp,conditions:ascStatusRules33627.conditions(unit).map(ascStatusRules33627.name)}];
 }));
 return {actions:game.heroRuntimeStates.Garruk.actions,searches:game.tiles['0,0'].searchCount,heroes,
  search:game.searchDeck.map(card=>card.id),discard:(game.partySearchDiscard1058||[]).map(card=>card.id)};
}

for(const cursed of [false,true])for(const online of [false,true])signalTest(
 `SD016 actual paid Makeshift Bedroll ${cursed?'respects Cursed':'removes the chosen Condition'} ${online?'in two clients':'in solo'}`,
 async({page,browser,server},info)=>{
  const errors=[],peerContext=online?await browser.newContext():null,prompts=[];
  let peer=peerContext?await peerContext.newPage():null;
  const file=path.join(server.dir,room+'.json'),conditions=cursed?['Poisoned','Exposed','Cursed']:['Poisoned','Exposed','Diseased','Guarded'];
  try{
   await open(page,server.url,errors);
   const initial=await seed(page,{search:'SD016',location:'L006',online,actions:2,searchLimit:1,party:['Garruk','Rowan']});
   initial.game.heroRuntimeStates.Garruk.conditions=conditions;initial.game.heroRuntimeStates.Rowan.conditions=['Poisoned'];
   await page.evaluate(conditions=>{
    runtimeHeroState('Garruk').conditions=conditions;runtimeHeroState('Rowan').conditions=['Poisoned'];render();
   },conditions);
   if(peer){
    fs.writeFileSync(file,JSON.stringify({room,state:initial}));
    await open(peer,server.url,errors);await join(page,'Garruk');await join(peer,'Rowan');
   }
   const before=await page.evaluate(bedrollSearchView);
   expect(before).toMatchObject({actions:2,searches:0,heroes:{Garruk:{conditions},Rowan:{conditions:['Poisoned']}}});
   await drawSearch(page,'SD016','Makeshift Bedroll');
   await page.locator('#resolveSearch').click();
   if(!cursed)await chooseSearchButton(page,'Makeshift Bedroll','Remove Exposed',prompts);
   await page.waitForFunction(()=>!pSearch);
   const expected={...before,actions:1,searches:1,search:[],discard:['SD016'],heroes:{...before.heroes,
    Garruk:{...before.heroes.Garruk,conditions:cursed?conditions:conditions.filter(condition=>condition!=='Exposed')}}};
   const check=client=>expect.poll(()=>client.evaluate(bedrollSearchView)).toEqual(expected);
   await check(page);
   if(cursed)expect(prompts).toEqual([]);
   else{
    expect(prompts).toHaveLength(1);
    expect(prompts[0]).toContain('Remove Poisoned');expect(prompts[0]).toContain('Remove Exposed');
    expect(prompts[0]).not.toContain('Diseased');expect(prompts[0]).not.toContain('Guarded');
   }
   if(peer){
    await check(peer);
    const disk=JSON.parse(fs.readFileSync(file,'utf8')).state;
    expect(await peer.evaluate(bedrollSearchView,disk.game)).toEqual(expected);
    await peer.close();peer=await peerContext.newPage();await open(peer,server.url,errors);await join(peer,'Rowan');await check(peer);
   }else{
    const save=path.join(server.dir,'makeshift-bedroll.ascendance.json');
    await saveFile(page,save);await loadFileAfterReload(page,save);await check(page);
   }
   expect(errors).toEqual([]);
   await info.attach('makeshift-bedroll-native-receipt',{contentType:'application/json',
    body:JSON.stringify({cursed,online,prompts,before,restored:await (peer??page).evaluate(bedrollSearchView)})});
  }finally{if(peerContext)await peerContext.close()}
 });

for(const online of [false,true])signalTest(`SD039 actual paid Inspirational Relic expires after the searching Hero’s next turn ${online?'in two clients':'in solo'}`,
 async({page,browser,server},info)=>{
  const errors=[],peerContext=online?await browser.newContext():null;
  let peer=peerContext?await peerContext.newPage():null;
  const file=path.join(server.dir,room+'.json');
  try{
   await open(page,server.url,errors);
   const initial=await seed(page,{search:'SD039',location:'L005',actions:2,searchLimit:1,online});
   initial.game.pool=await page.evaluate(()=>{g.pool=g.pool.filter(tile=>tile.id!=='L005');return structuredClone(g.pool)});
   if(peer){
    fs.writeFileSync(file,JSON.stringify({room,state:initial}));
    await open(peer,server.url,errors);await join(page,'Garruk');await join(peer,'Rowan');
   }
   const before=await page.evaluate(inspiredSearchView),base=before.owners.Garruk.attack;
   expect(before).toMatchObject({round:10,actions:2,searches:0,owners:{Garruk:{inspired:false}}});
   await drawSearch(page,'SD039','Inspirational Relic');
   await page.locator('#resolveSearch').click();await page.waitForFunction(()=>!pSearch&&!pEnc);
   const check=(client,expected)=>expect.poll(()=>client.evaluate(inspiredSearchView)).toMatchObject(expected);
   const active={inspired:true,attack:base+1,duration:'Until the end of your next turn.'},retired={inspired:false,attack:base,duration:null};
   const unchanged={stock:before.stock,inventory:before.inventory};
   await check(page,{...unchanged,actions:1,searches:1,owners:{Garruk:active}});
   const settled=await page.evaluate(inspiredSearchView);
   expect(await page.evaluate(()=>g.partySearchDiscard1058.map(card=>card.id))).toEqual(['SD039']);
   if(peer){
    await check(peer,{...unchanged,owners:{Garruk:active,Rowan:before.owners.Rowan}});
    await peer.close();peer=await peerContext.newPage();await open(peer,server.url,errors);await join(peer,'Rowan');
    await check(peer,{...unchanged,owners:{Garruk:active}});
    expect(await page.evaluate(()=>ascRoomTurn33618.end())).toBe(true);
    await claimInspiredSearchTurn(peer,'Rowan',10);
    await check(peer,{round:10,owners:{Garruk:active,Rowan:before.owners.Rowan}});
    expect(await peer.evaluate(()=>ascRoomTurn33618.end())).toBe(true);
    await claimInspiredSearchTurn(page,'Garruk',11);
   }else{
    const save=path.join(server.dir,'inspirational-relic.ascendance.json');
    await saveFile(page,save);await loadFileAfterReload(page,save);
    await check(page,{...unchanged,owners:{Garruk:active}});
    await page.evaluate(()=>endTurn());await page.waitForFunction(()=>g.round===11&&g.phase==='Hero Phase');
   }
   const next=await page.evaluate(inspiredSearchView);
   await check(page,{round:11,owners:{Garruk:active}});
   if(peer)expect(await page.evaluate(()=>ascRoomTurn33618.end())).toBe(true);
   else await page.evaluate(()=>endTurn());
   await check(page,{...unchanged,owners:{Garruk:retired}});
   if(peer){
    await check(peer,{...unchanged,owners:{Garruk:retired,Rowan:before.owners.Rowan}});
    const disk=JSON.parse(fs.readFileSync(file,'utf8')).state;
    expect(await peer.evaluate(inspiredSearchView,disk.game)).toMatchObject({searches:1,owners:{Garruk:retired}});
   }
   expect(errors).toEqual([]);
   await info.attach('inspirational-relic-native-receipt',{contentType:'application/json',
    body:JSON.stringify({online,before,settled,next,expired:await page.evaluate(inspiredSearchView)})});
  }finally{if(peerContext)await peerContext.close()}
 });

function trailMarkerSearchView(game=g){
 const hero=game.heroRuntimeStates.Garruk;
 return {actions:hero.actions,position:[hero.x,hero.y],originSearches:game.tiles['0,0'].searchCount,
  map:Object.entries(game.tiles).map(([key,tile])=>({key,id:tile.id,visited:!!tile.visited,revealResolved:!!tile.revealResolved})),
  stack:game.pool.map(tile=>tile.id),search:game.searchDeck.map(card=>card.id),
  discard:(game.partySearchDiscard1058||[]).map(card=>card.id)};
}

for(const reveal of [false,true])for(const online of [false,true])signalTest(
 `SD006 actual paid Forgotten Trail Marker ${reveal?'reveals the inspected Location':'leaves the inspected Location unrevealed'} ${online?'in two clients':'in solo'}`,
 async({page,browser,server},info)=>{
  const errors=[],dialogs=[],peerContext=online?await browser.newContext():null;
  let peer=peerContext?await peerContext.newPage():null;
  const file=path.join(server.dir,room+'.json');
  try{
   await open(page,server.url,errors);
   const initial=await seed(page,{search:'SD006',location:'L003',online,actions:2,searchLimit:1});
   initial.game.pool=await page.evaluate(()=>{
    const wanted=['L005','L036','L049'];
    const picked=wanted.map(id=>g.pool.find(tile=>tile.id===id));
    if(picked.some(tile=>!tile))throw Error('Q003 must supply the two inspected candidates and its fallback Location.');
    g.pool=picked;return structuredClone(g.pool);
   });
   if(peer){
    fs.writeFileSync(file,JSON.stringify({room,state:initial}));
    await open(peer,server.url,errors);await join(page,'Garruk');await join(peer,'Rowan');
   }
   const before=await page.evaluate(trailMarkerSearchView);
   expect(before).toMatchObject({actions:2,position:[0,0],originSearches:0,map:[{key:'0,0',id:'L003'}],search:['SD006'],discard:[]});
   expect(before.stack.slice(0,2)).toEqual(['L005','L036']);
   await drawSearch(page,'SD006','Forgotten Trail Marker');
   await page.locator('#resolveSearch').click();
   await chooseSearchButton(page,'Forgotten Trail Marker','East',dialogs);
   await chooseSearchButton(page,'Forgotten Trail Marker',reveal?'Reveal Location':'Leave unrevealed',dialogs);
   let held;
   if(reveal){
    await page.waitForFunction(()=>pLoc?.id==='L005');
    held=await page.evaluate(trailMarkerSearchView);
    expect(held).toMatchObject({actions:1,position:[0,0],originSearches:0,map:before.map,search:[],discard:[]});
    expect(held.stack).not.toContain('L005');
    if(peer){
     const state=JSON.parse(fs.readFileSync(file,'utf8')).state;
     expect(state.explorationAuthority3305.pendingByHero.Garruk.trailMarkerSearch1061.card.id).toBe('SD006');
    }else{
     const offer=path.join(server.dir,'trail-marker-held-location.ascendance.json');
     const saved=await saveFile(page,offer);
     expect(saved.pending.explorationPlacement1061.tile.trailMarkerSearch1061.card.id).toBe('SD006');
     await loadFileAfterReload(page,offer);
     await page.waitForFunction(()=>pLoc?.id==='L005');
    }
    await page.locator('#placements').getByRole('button',{name:'Place E · rotate 0°',exact:true}).click();
   }
   await page.waitForFunction(()=>!pSearch&&!pLoc);
   expect(dialogs).toHaveLength(2);
   expect(dialogs[0]).toContain('Choose an open edge');expect(dialogs[0]).toContain('East');
   expect(dialogs[1]).toContain('Ancient Ruins');expect(dialogs[1]).not.toContain('Hunter’s Lodge');
   const expected={...before,actions:1,originSearches:1,search:[],discard:['SD006'],
    ...(reveal?{map:[...before.map,{key:'1,0',id:'L005',visited:false,revealResolved:true}],stack:held.stack}:{})};
   const check=client=>expect.poll(()=>client.evaluate(trailMarkerSearchView)).toEqual(expected);
   await check(page);
   if(peer){
    await check(peer);
    const state=JSON.parse(fs.readFileSync(file,'utf8')).state;
    expect(await peer.evaluate(trailMarkerSearchView,state.game)).toEqual(expected);
    expect(state.explorationAuthority3305.pendingByHero.Garruk).toBeUndefined();
    await peer.close();peer=await peerContext.newPage();await open(peer,server.url,errors);await join(peer,'Rowan');await check(peer);
   }else{
    const save=path.join(server.dir,'forgotten-trail-marker.ascendance.json');
    await saveFile(page,save);await loadFileAfterReload(page,save);await check(page);
   }
   expect(errors).toEqual([]);
   await info.attach('forgotten-trail-marker-native-receipt',{contentType:'application/json',
    body:JSON.stringify({online,reveal,dialogs,before,held,restored:await (peer??page).evaluate(trailMarkerSearchView)})});
  }finally{if(peerContext)await peerContext.close()}
 });

function oldRangerSignalView(game=g){
 const unit=game.heroRuntimeStates.Garruk,tile=game.tiles['1,0'];
 return {actions:unit.actions,position:[unit.x,unit.y],originSearches:game.tiles['0,0'].searchCount,
  location:tile?.id||null,visited:!!tile?.visited,
  revealedCaptain:!!tile?.enemies?.some(enemy=>[enemy.workbookId,enemy.enemyId,enemy.id].includes('E006')),
  deck:game.lootDeck,potions:(game.inventory.Garruk||[]).filter(row=>row.id==='LT002').reduce((total,row)=>total+row.qty,0),
  discards:(game.partySearchDiscard1058||[]).map(card=>card.id)};
}

for(const online of [false,true])for(const qualified of [false,true])signalTest(
 `SD021 actual paid Old Ranger Signal reveals ${qualified?'Goblin Lookout and draws one physical Loot':'Woodland Clearing without drawing Loot'} in ${online?'two clients':'solo'}`,
 async({page,browser,server},info)=>{
 const errors=[],dialogs=[],peerContext=online?await browser.newContext():null;
 const peer=peerContext?await peerContext.newPage():null;
 const destination=qualified?'L006':'L003',file=path.join(server.dir,room+'.json');
 try{
  await open(page,server.url,errors);
  const initial=await seed(page,{search:'SD021',location:'L001',quest:'Q001',event:'WE001',online,actions:1,searchLimit:1,party:['Garruk','Rowan']});
  const resources=await page.evaluate(destination=>{
   const candidate=g.pool.find(tile=>tile.id===destination);
   if(!candidate||!legal(candidate,heroPos('Garruk')).some(option=>option.dir==='E'))throw Error(`Q001 must legally connect ${destination} east of Forest Path.`);
   g.pool=[candidate];g.lootDeck=[{id:'LT002',qty:2},{id:'LT002',qty:1,sealed:true}];
   return {pool:structuredClone(g.pool),lootDeck:structuredClone(g.lootDeck)};
  },destination);
  Object.assign(initial.game,resources);
  if(peer){fs.writeFileSync(file,JSON.stringify({room,state:initial}));await open(peer,server.url,errors);await join(page,'Garruk');await join(peer,'Rowan');}
  const initialView=await page.evaluate(oldRangerSignalView);
  await drawSearch(page,'SD021','Old Ranger Signal');await page.locator('#resolveSearch').click();
  await chooseSearchButton(page,'Old Ranger Signal','East',dialogs);
  await page.waitForFunction(id=>pLoc?.id===id,destination);
  expect(await page.evaluate(oldRangerSignalView)).toEqual({...initialView,actions:0});
  if(!peer){
   const held=path.join(server.dir,'ranger-signal-held-location.ascendance.json');
   const saved=await saveFile(page,held);
   expect(saved.pending.explorationPlacement1061.tile.oldRangerSignalSearch1061.card.id).toBe('SD021');
   await loadFileAfterReload(page,held);
   await page.waitForFunction(id=>pLoc?.id===id,destination);
  }
  await page.locator('#placements').getByRole('button',{name:/^Place E · rotate/}).first().click();
  const expected={...initialView,actions:0,originSearches:1,location:destination,revealedCaptain:qualified,discards:['SD021'],
   ...(qualified?{potions:initialView.potions+1,deck:[{id:'LT002',qty:1},{id:'LT002',qty:1,sealed:true}]}:{})};
  const check=client=>expect.poll(()=>client.evaluate(oldRangerSignalView)).toEqual(expected);
  await check(page);
  if(peer){await check(peer);expect(await peer.evaluate(oldRangerSignalView,(await canonical(peer)).game)).toEqual(expected);}
  else{
   const completed=path.join(server.dir,'ranger-signal-completed.ascendance.json');
   await saveFile(page,completed);await loadFileAfterReload(page,completed);await check(page);
  }
  expect(errors).toEqual([]);
  await info.attach('old-ranger-signal-native-receipt',{contentType:'application/json',
   body:JSON.stringify({online,qualified,before:initialView,settled:await (peer??page).evaluate(oldRangerSignalView)})});
 }finally{if(peerContext)await peerContext.close();}
});

function oldRangerView(game=g){
 const unit=game.heroRuntimeStates.Garruk,tile=game.tiles['1,0'];
 return {actions:unit.actions,position:[unit.x,unit.y],searches:game.tiles['0,0'].searchCount,
  pool:game.pool.map(card=>card.id),location:tile?.id||null,visited:!!tile?.visited,
  discards:(game.partySearchDiscard1058||[]).map(card=>card.id),loot:game.lootDeck,encounters:game.encDeck.map(card=>card.id)};
}

for(const online of [false,true])for(const reveal of [false,true])signalTest(
 `SD079 actual paid Old Ranger ${reveal?'reveals the second inspected Location':'explicitly leaves both inspected Locations'} in ${online?'two clients':'solo'}`,
 async({page,browser,server},info)=>{
 const errors=[],dialogs=[],peerContext=online?await browser.newContext():null;
 const peer=peerContext?await peerContext.newPage():null;
 const file=path.join(server.dir,room+'.json');
 try{
  await open(page,server.url,errors);
  const initial=await seed(page,{search:'SD079',location:'L001',quest:'Q003',event:'WE001',online,actions:1,searchLimit:1,party:['Garruk','Rowan']});
  const checkpoint=await page.evaluate(()=>{
   const ids=['L049','L003','L043','L036','L009'];
   const candidates=ids.map(id=>g.pool.find(tile=>tile.id===id));
   if(candidates.some(tile=>!tile))throw Error('Q003 must supply all five authored pool Locations.');
   g.pool=candidates;
   return structuredClone({tiles:g.tiles,pool:g.pool});
  });
  Object.assign(initial.game,checkpoint);
  if(peer){fs.writeFileSync(file,JSON.stringify({room,state:initial}));await open(peer,server.url,errors);await join(page,'Garruk');await join(peer,'Rowan');}
  const before=await page.evaluate(oldRangerView);
  const armor=await page.evaluate(()=>heroArmorValue('Garruk'));
  await drawSearch(page,'SD079','Old Ranger');await page.locator('#resolveSearch').click();
  const dialog=page.getByRole('dialog',{name:'Old Ranger'});
  await expect(dialog.getByRole('button',{name:'Reveal Woodland Clearing'})).toBeVisible();
  await expect(dialog.getByRole('button',{name:'Reveal Foggy Meadow'})).toBeVisible();
  await expect(dialog).not.toContainText(/Ancient Portal|Hunter.s Lodge|Rocky Pass/);
  if(peer)await expect(peer.getByRole('dialog',{name:'Old Ranger'})).toHaveCount(0);
  await chooseSearchButton(page,'Old Ranger',reveal?'Reveal Foggy Meadow':'Leave Locations unrevealed',dialogs);
  const expected={...before,actions:0,searches:1,discards:['SD079'],
   ...(reveal?{pool:before.pool.filter(id=>id!=='L043'),location:'L043'}:{})};
  if(reveal){
   await page.waitForFunction(()=>pLoc?.id==='L043');
   expect(await page.evaluate(oldRangerView)).toEqual({...before,actions:0,pool:expected.pool});
   if(!peer){
    const saved=path.join(server.dir,'old-ranger-held-location.ascendance.json');
    await saveFile(page,saved);await loadFileAfterReload(page,saved);
    await page.waitForFunction(()=>pLoc?.id==='L043');
   }
   await page.locator('#placements').getByRole('button',{name:/^Place E · rotate/}).first().click();
  }
  const check=client=>expect.poll(()=>client.evaluate(oldRangerView)).toEqual(expected);
  await check(page);
  await expect.poll(()=>page.evaluate(()=>heroArmorValue('Garruk'))).toBe(armor+Number(reveal));
  if(peer){await check(peer);expect(await peer.evaluate(oldRangerView,(await canonical(peer)).game)).toEqual(expected);}
  expect(errors).toEqual([]);
  await info.attach('old-ranger-native-receipt',{contentType:'application/json',body:JSON.stringify({online,reveal,dialogs,before,
   settled:await (peer??page).evaluate(oldRangerView)})});
 }finally{if(peerContext)await peerContext.close();}
});

function weatheredMapView(game=g){
 const tile=game.tiles['1,0'];
 return {round:game.round,originSearches:game.tiles['0,0'].searchCount,
  heroes:Object.fromEntries(Object.entries(game.heroRuntimeStates).map(([hero,body])=>[hero,{
   actions:body.actions,position:[body.x,body.y],inspired:!!body.conditions?.some(value=>value==='Inspired'||value?.name==='Inspired'),
  }])),tile:tile?{id:tile.id,visited:!!tile.visited,resolved:!!tile.revealResolved,
   waiting:!!tile.weatheredMapReveal1061,firstReveal:tile.firstReveal33627?.hero??null,searches:tile.searchCount}:null,
  search:game.searchDeck.map(card=>card.id),discard:(game.partySearchDiscard1058||[]).map(card=>card.id)};
}

for(const accept of [false,true])for(const online of [false,true])signalTest(
 `SD005 actual paid Weathered Map delays Forgotten Remains until entry, ${accept?'accept':'decline'} ${online?'in two clients':'in solo'}`,
 async({page,browser,server},info)=>{
  const errors=[],prompts=[],peerContext=online?await browser.newContext():null;
  let peer=peerContext?await peerContext.newPage():null;
  const file=path.join(server.dir,room+'.json'),save=path.join(server.dir,'weathered-map.ascendance.json');
  const rejectNative=dialog=>{if(dialog.message().includes('Forgotten Remains'))errors.push(dialog.message())};
  try{
   await open(page,server.url,errors,rejectNative);
   const initial=await seed(page,{search:'SD005',nextSearch:['SD039'],location:'L003',online,party:['Garruk','Rowan'],
    actions:2,searchLimit:1,fixed:1});
   initial.game.pool=await page.evaluate(()=>{
    g.pool=['L005','L036','L049'].map(id=>g.pool.find(tile=>tile.id===id));
    return structuredClone(g.pool);
   });
   if(peer){
    initial.game.heroRuntimeStates.Rowan.actions=3;
    fs.writeFileSync(file,JSON.stringify({room,state:initial}));
    await open(peer,server.url,errors,rejectNative);await join(page,'Garruk');await join(peer,'Rowan');
   }
   const before=await page.evaluate(weatheredMapView);
   await drawSearch(page,'SD005','Weathered Map');
   await page.locator('#resolveSearch').click();
   const directions=[];
   await chooseSearchButton(page,'Weathered Map','East',directions);
   prompts.push({hero:'Garruk',message:directions[0]});
   await page.waitForFunction(()=>pLoc?.id==='L005');
   await page.locator('#placements').getByRole('button',{name:'Place E · rotate 0°',exact:true}).click();
   const waiting={id:'L005',visited:false,resolved:false,waiting:true,firstReveal:null,searches:0};
   const held=(client)=>expect.poll(()=>client.evaluate(weatheredMapView)).toMatchObject({originSearches:1,
    heroes:{Garruk:{actions:1,position:[0,0],inspired:false}},tile:waiting,search:['SD039'],discard:['SD005']});
   await held(page);
   expect(prompts).toEqual([{hero:'Garruk',message:expect.stringContaining('Choose an open edge')}]);
   if(peer){
    await held(peer);await peer.close();peer=await peerContext.newPage();
    await open(peer,server.url,errors,rejectNative);await join(peer,'Rowan');await held(peer);
    expect(await page.evaluate(()=>ascRoomTurn33618.end())).toBe(true);
    await claimInspiredSearchTurn(peer,'Rowan',10);
   }else{
    await saveFile(page,save);await loadFileAfterReload(page,save);await held(page);
   }
   const entrant=peer??page,hero=peer?'Rowan':'Garruk',movesBefore=await entrant.evaluate(h=>runtimeHeroState(h).actions,hero);
   await entrant.locator('#board .tile[data-key="1,0"]').click();
   if(peer&&!accept){
    const offer=entrant.getByRole('dialog',{name:'Forgotten Remains',exact:true});
    await expect(offer).toBeVisible();
    const beforeDecline=JSON.parse(fs.readFileSync(file,'utf8')).state;
    fs.mkdirSync(file+'.tmp');
    try{
     await chooseSearchButton(entrant,'Forgotten Remains','Skip Search');
     await entrant.waitForFunction(()=>window.ascDebug3271?.events.some(event=>
      event.type==='EXPLORATION_COMMAND_REJECTED_3305'&&event.detail?.op==='REVEAL_RESOLVE'&&/could not be saved/i.test(event.detail.reason)));
     expect(JSON.parse(fs.readFileSync(file,'utf8')).state.game.tiles['1,0']).toEqual(beforeDecline.game.tiles['1,0']);
     await expect(offer).toBeVisible();
    }finally{fs.rmdirSync(file+'.tmp')}
   }
   const choices=[];
   await chooseSearchButton(entrant,'Forgotten Remains',accept?'Search Ancient Ruins':'Skip Search',choices);
   prompts.push({hero,message:choices[0]});
   if(accept){
    await entrant.waitForFunction(()=>pSearch?.card?.id==='SD039');
    await entrant.locator('#resolveSearch').click();
   }
   if(peer)await expect.poll(()=>JSON.parse(fs.readFileSync(file,'utf8')).state.explorationAuthority3305.pendingByHero[hero]).toMatchObject({
    kind:'encounter',source:'First Visit',firstVisitTileKey:'1,0',card:{id:'EN030'},
   });
   else await entrant.waitForFunction(()=>pEnc?.source==='First Visit'&&pEnc.card?.id==='EN030');
   await encounterPending(entrant,'EN030','Quiet Road');
   expect(await entrant.evaluate(()=>pEnc?.severity)).toBe(1);
   const inFirstVisit=await entrant.evaluate(weatheredMapView);
   expect(inFirstVisit.heroes[hero].inspired).toBe(accept);
   if(peer)expect(inFirstVisit.tile.visited).toBe(false);
   await entrant.locator('#resolveEnc').click();
   const afterMatch={originSearches:1,heroes:{[hero]:{actions:movesBefore-1,position:[1,0]}},
    tile:{...waiting,visited:true,resolved:true,waiting:false,firstReveal:hero,searches:accept?1:0},
    search:accept?[]:['SD039'],discard:accept?['SD005','SD039']:['SD005']};
   const settled=client=>expect.poll(()=>client.evaluate(weatheredMapView)).toMatchObject(afterMatch);
   await settled(entrant);
   if(peer)await settled(page);
   expect(prompts.map(entry=>entry.hero)).toEqual(['Garruk',hero]);
   expect(prompts[1].message).toContain('Immediately Search Ancient Ruins without spending an Action');
   expect(errors).toEqual([]);
   await info.attach('weathered-map-native-receipt',{contentType:'application/json',
    body:JSON.stringify({online,accept,hero,before,prompts,inFirstVisit,after:await entrant.evaluate(weatheredMapView)})});
  }finally{if(peerContext)await peerContext.close()}
 });

function shrineOfferingView(game=g){
 const owners={};
 for(const hero of ['Garruk','Rowan']){
  const body=game.heroRuntimeStates[hero];
  owners[hero]={hp:body.hp,actions:body.actions,position:[body.x,body.y],conditions:body.conditions};
 }
 return {owners,searches:game.tiles['0,0'].searchCount,search:game.searchDeck.map(card=>card.id),
  discard:(game.partySearchDiscard1058||[]).map(card=>card.id)};
}

for(const cleanup of [false,true])for(const online of [false,true])signalTest(
 `SD020 actual paid Shrine Offering ${cleanup?'removes a chosen condition':'recovers Health'} for one other local Hero ${online?'in two clients':'in solo'}`,
 async({page,browser,server},info)=>{
  const errors=[],dialogs=[],peerContext=online?await browser.newContext():null;
  let peer=peerContext?await peerContext.newPage():null;
  const file=path.join(server.dir,room+'.json');
  try{
   await open(page,server.url,errors);
   const initial=await seed(page,{search:'SD020',location:'L005',online,party:['Garruk','Rowan'],actions:2,searchLimit:1});
   initial.game.heroRuntimeStates.Rowan=await page.evaluate(()=>{
    const body=runtimeHeroState('Rowan');body.hp=5;body.conditions=['Poisoned','Bleeding'];return structuredClone(body);
   });
   if(peer){
    fs.writeFileSync(file,JSON.stringify({room,state:initial}));
    await open(peer,server.url,errors);await join(page,'Garruk');await join(peer,'Rowan');
   }
   const before=await page.evaluate(shrineOfferingView);
   await drawSearch(page,'SD020','Shrine Offering');
   await page.locator('#resolveSearch').click();
   await chooseSearchButton(page,'Shrine Offering','Rowan',dialogs);
   await chooseSearchButton(page,'Shrine Offering',cleanup?'Remove Poisoned':'Recover 2 Health',dialogs);
   const after={...before,owners:{Garruk:{...before.owners.Garruk,actions:1},Rowan:{...before.owners.Rowan,
    hp:cleanup?5:7,conditions:cleanup?['Bleeding']:['Poisoned','Bleeding']}},searches:1,search:[],discard:['SD020']};
   const check=client=>expect.poll(()=>client.evaluate(shrineOfferingView)).toEqual(after);
   await check(page);
   if(peer){
    await check(peer);
    const state=JSON.parse(fs.readFileSync(file,'utf8')).state;
    expect(await peer.evaluate(shrineOfferingView,state.game)).toEqual(after);
    await peer.close();peer=await peerContext.newPage();await open(peer,server.url,errors);await join(peer,'Rowan');await check(peer);
   }else{
    const save=path.join(server.dir,'shrine-offering.ascendance.json');
    await saveFile(page,save);await loadFileAfterReload(page,save);await check(page);
   }
   expect(dialogs).toHaveLength(2);
   expect(dialogs[0]).toContain('Rowan');expect(dialogs[1]).toContain('Recover 2 Health');
   expect(dialogs[1]).toContain('Remove Poisoned');expect(dialogs[1]).toContain('Remove Bleeding');
   expect(errors).toEqual([]);
   await info.attach('shrine-offering-native-receipt',{contentType:'application/json',
    body:JSON.stringify({online,cleanup,before,dialogs,restored:await (peer??page).evaluate(shrineOfferingView)})});
  }finally{if(peerContext)await peerContext.close()}
 });

function armorySearchView(game=g){
 return {actions:game.heroRuntimeStates.Garruk.actions,searches:game.tiles['0,0'].searchCount,gold:game.gold,
  stock:game.equipmentDecks,held:game.inventory.Garruk.filter(row=>row.kind==='equipment').map(row=>row.id),
  search:game.searchDeck.map(card=>card.id),discard:(game.partySearchDiscard1058||[]).map(card=>card.id),
  encounters:game.encDeck.map(card=>card.id)};
}

for(const scenario of [
 {name:'selects one of two cards and returns the other',site:'L005',quest:'Q003',event:'WE001',mode:'choice',
  stock:{Common:['EQ001'],Uncommon:['EQ004'],'Legendary Artifact':['EQ012']},kept:'EQ004',gold:100},
 {name:'keeps the sole qualifying card',site:'L023',quest:'Q009',event:'WE003',
  stock:{Common:['EQ001'],Rare:['EQ005'],'Legendary Artifact':['EQ012']},kept:'EQ001',gold:100},
 {name:'returns both physical cards and grants the printed Gold',site:'L031',quest:'Q009',event:'WE003',
  stock:{Rare:['EQ005','EQ010'],'Mythic Artifact':['EQ076']},kept:null,gold:130},
])for(const online of [false,true])signalTest(
 `SD019 actual paid Forgotten Armory ${scenario.name} in ${online?'two clients':'solo'}`,async({page,browser,server},info)=>{
  const errors=[],peerContext=online?await browser.newContext():null;
  const peer=peerContext?await peerContext.newPage():null;
  const file=path.join(server.dir,room+'.json');
  try{
   await open(page,server.url,errors);
   const actions=online?1:2;
   const needsUnlock=scenario.site==='L023';
   const initial=await seed(page,{search:'SD019',location:scenario.site,quest:scenario.quest,event:scenario.event,
    online,actions:actions+Number(needsUnlock),searchLimit:1,party:['Garruk','Rowan']});
   initial.game.pool=await page.evaluate(({site,stock})=>{
    g.equipmentDecks=stock;
    g.pool=g.pool.filter(tile=>tile.id!==site);
    render();return structuredClone(g.pool);
   },scenario);
   initial.game.equipmentDecks=scenario.stock;
   if(peer){
    fs.writeFileSync(file,JSON.stringify({room,state:initial}));
    await open(peer,server.url,errors);await join(page,'Garruk');await join(peer,'Rowan');
   }
   if(needsUnlock){
    await page.getByRole('button',{name:'Unlock · 1 Action',exact:true}).click();
    await expect.poll(()=>page.evaluate(()=>ascMechanicsRules33621.restriction(g.tiles['0,0']))).toBeNull();
   }
   const before=await page.evaluate(armorySearchView);
   expect(before).toMatchObject({actions,searches:0,gold:100,stock:scenario.stock,search:['SD019'],discard:[]});
   await drawSearch(page,'SD019','Forgotten Armory');
   await page.locator('#resolveSearch').click();
   const offer=page.getByRole('dialog',{name:'Forgotten Armory',exact:true});
   let held=null;
   if(scenario.mode==='choice'){
    await expect(offer).toBeVisible();
    await expect(offer.getByRole('button',{name:'Rusted Shortsword',exact:true})).toBeVisible();
    await expect(offer.getByRole('button',{name:'Steel Longsword',exact:true})).toBeVisible();
    await expect(offer.getByRole('button',{name:'Blade of Ascendance',exact:true})).toHaveCount(0);
    expect(await page.evaluate(armorySearchView)).toEqual({...before,actions:actions-1,search:[],
     stock:{...scenario.stock,Common:[],Uncommon:[]}});
    if(peer){
     await expect(peer.getByRole('dialog',{name:'Forgotten Armory',exact:true})).toHaveCount(0);
     held=JSON.parse(fs.readFileSync(file,'utf8')).state.explorationAuthority3305.pendingByHero.Garruk.forgottenArmoryOffer1061;
     await page.reload({waitUntil:'domcontentloaded'});await join(page,'Garruk');
    }else{
     const saved=path.join(server.dir,'forgotten-armory-held.ascendance.json');
     // Build the actual save while the required choice covers the save button.
     const payload=await page.evaluate(()=>buildSaveFile('Forgotten Armory'));
     held=payload.state.pending.pSearch.forgottenArmoryOffer1061;
     fs.writeFileSync(saved,JSON.stringify(payload));await loadFileAfterReload(page,saved);
    }
    expect(held.cards.map(card=>card.id).sort()).toEqual(['EQ001','EQ004']);
    await page.waitForFunction(()=>pSearch?.card?.id==='SD019');
    await page.locator('#resolveSearch').click();
    await offer.getByRole('button',{name:'Steel Longsword',exact:true}).click();
   }
   await page.waitForFunction(()=>!pSearch&&!pEnc);
   const after=await page.evaluate(armorySearchView);
   expect(after).toMatchObject({actions:actions-1,searches:1,gold:scenario.gold,search:[],discard:['SD019'],encounters:before.encounters});
   expect(after.held).toEqual(scenario.kept?[...before.held,scenario.kept]:before.held);
   if(scenario.kept)expect(after.stock).toEqual({...scenario.stock,[scenario.mode==='choice'?'Uncommon':'Common']:[]});
   else expect({...after.stock,Rare:[...after.stock.Rare].sort()}).toEqual(scenario.stock);
   if(peer){
    expect(await peer.evaluate(armorySearchView,(await canonical(peer)).game)).toEqual(after);
    expect(await peer.evaluate(armorySearchView,JSON.parse(fs.readFileSync(file,'utf8')).state.game)).toEqual(after);
   }else{
    const saved=path.join(server.dir,'forgotten-armory-settled.ascendance.json');
    await saveFile(page,saved);await loadFileAfterReload(page,saved);
    expect(await page.evaluate(armorySearchView)).toEqual(after);
   }
   expect(errors).toEqual([]);
   await info.attach('forgotten-armory-native-receipt',{contentType:'application/json',body:JSON.stringify({online,scenario,before,held,after})});
  }finally{if(peerContext)await peerContext.close();}
 });

function stolenVillageGoodsView(game=g){
 const siege=game.campaign.genericQuest?.counters;
 return {actions:game.heroRuntimeStates.Garruk.actions,searches:game.tiles['0,0'].searchCount,gold:game.gold,
  stock:game.lootDeck,held:game.inventory.Garruk,peerHeld:game.inventory.Rowan,
  search:game.searchDeck.map(card=>card.id),discard:(game.partySearchDiscard1058||[]).map(card=>card.id),
  encounters:game.encDeck.map(card=>card.id),engines:siege?.engines??0,wall:siege?.wall??null};
}

for(const scenario of [
 {label:'at a cleared Q006 camp',quest:'Q006',event:'WE002',gold:25},
 {label:'at a cleared Q008 camp before bombardment',quest:'Q008',event:'WE003',gold:25},
 {label:'during active Q008 bombardment',quest:'Q008',event:'WE003',siege:true,gold:35},
 {label:'during active Q008 bombardment with exhausted Loot',quest:'Q008',event:'WE003',siege:true,gold:35,empty:true},
])for(const online of [false,true])signalTest(
 `SD029 actual paid Stolen Village Goods ${scenario.label} in ${online?'two clients':'solo'}`,async({page,browser,server},info)=>{
  const errors=[],peerContext=online?await browser.newContext():null;
  const peer=peerContext?await peerContext.newPage():null;
  const file=path.join(server.dir,room+'.json'),actions=2;
  try{
   await open(page,server.url,errors);
   const initial=await seed(page,{search:'SD029',location:'L010',quest:scenario.quest,event:scenario.event,online,
    actions,searchLimit:1,party:['Garruk','Rowan']});
   const excluded=[{id:'LT002',qty:1,sealed:true},'LT033','LT123'];
   const stock=scenario.empty?excluded:[{id:'LT002',qty:2},...excluded];
   const prepared=await page.evaluate(({siege,stock})=>{
    g.pool=g.pool.filter(tile=>tile.id!=='L010'&&(!siege||tile.id!=='L006'));
    if(siege){
     const lookout=structuredClone(LOCS.find(tile=>tile.id==='L006'));
     Object.assign(lookout,{revealed:true,visited:true,revealResolved:true,enemies:[]});
     g.tiles['0,-1']=lookout;
     genericQuestReveal(lookout,0,-1);
     genericQuestEndWorldPhase();
    }
    g.lootDeck=stock;g.inventory.Garruk=[];g.inventory.Rowan=[];
    g.partySearchDiscard1058=[];
    render();
    return structuredClone({campaign:g.campaign,tiles:g.tiles,pool:g.pool,lootDeck:g.lootDeck,
     inventory:g.inventory,partySearchDiscard1058:g.partySearchDiscard1058});
   },{siege:!!scenario.siege,stock});
   Object.assign(initial.game,prepared);
   if(peer){
    fs.writeFileSync(file,JSON.stringify({room,state:initial}));
    await open(peer,server.url,errors);await join(page,'Garruk');await join(peer,'Rowan');
   }
   const before=await page.evaluate(stolenVillageGoodsView);
   expect(before).toMatchObject({actions,searches:0,gold:100,stock,held:[],peerHeld:[],search:['SD029'],discard:[],
    engines:scenario.siege?1:0,wall:scenario.siege?5:null});
   await drawSearch(page,'SD029','Stolen Village Goods');
   await page.locator('#resolveSearch').click();
   const expected={...before,actions:actions-1,searches:1,gold:100+scenario.gold,
    stock:scenario.empty?excluded:[{id:'LT002',qty:1},...excluded],
    held:scenario.empty?[]:[{key:'loot:LT002',kind:'loot',id:'LT002',qty:1}],search:[],discard:['SD029']};
   const check=client=>expect.poll(()=>client.evaluate(stolenVillageGoodsView)).toEqual(expected);
   await check(page);
   if(peer){
    await check(peer);
    expect(await peer.evaluate(stolenVillageGoodsView,JSON.parse(fs.readFileSync(file,'utf8')).state.game)).toEqual(expected);
    await page.reload({waitUntil:'domcontentloaded'});await join(page,'Garruk');
    expect(await page.evaluate(stolenVillageGoodsView,(await canonical(page)).game)).toEqual(expected);
   }else{
    const saved=path.join(server.dir,'stolen-village-goods-settled.ascendance.json');
    await saveFile(page,saved);await loadFileAfterReload(page,saved);
    await check(page);
   }
   expect(errors).toEqual([]);
   await info.attach('stolen-village-goods-native-receipt',{contentType:'application/json',
    body:JSON.stringify({online,scenario,before,settled:expected})});
  }finally{if(peerContext)await peerContext.close();}
 });

function stingingSwarmView(game=g){
 const unit=game.heroRuntimeStates.Garruk,peer=game.heroRuntimeStates.Rowan;
 return {round:game.round,actions:unit.actions,hp:unit.hp,locked:!!unit.noHealUntilTurnEnd,
  peerHealth:peer.hp,peerLocked:!!peer.noHealUntilTurnEnd,searches:game.tiles['0,0'].searchCount,
  discards:(game.partySearchDiscard1058||[]).map(card=>card.id),encounters:game.encDeck.map(card=>card.id)};
}

for(const online of [false,true])for(const lastAction of [false,true])signalTest(
 `SD059 actual paid Stinging Swarm ${lastAction?'finishes the last Action and expires':'blocks the saved owner’s Rest only through their own turn'} in ${online?'two clients':'solo'}`,
 async({page,browser,server},info)=>{
 const errors=[],peerContext=online?await browser.newContext():null;
 const peer=peerContext?await peerContext.newPage():null;
 const file=path.join(server.dir,room+'.json'),actions=lastAction?1:3,site=lastAction?'L043':'L001';
 try{
  await open(page,server.url,errors);
  const initial=await seed(page,{search:'SD059',location:site,online,actions,searchLimit:1,party:['Garruk','Rowan']});
  if(peer){
   fs.writeFileSync(file,JSON.stringify({room,state:initial}));
   await open(peer,server.url,errors);await join(page,'Garruk');await join(peer,'Rowan');
  }
  const before=await page.evaluate(stingingSwarmView);
  expect(before).toMatchObject({round:10,actions,locked:false,peerLocked:false,searches:0,discards:[]});
  await drawSearch(page,'SD059','Stinging Swarm');
  await expect.poll(()=>page.evaluate(stingingSwarmView)).toEqual({...before,actions:actions-1});
  await page.locator('#resolveSearch').click();
  const expected={...before,actions:actions-1,hp:before.hp-1,locked:!lastAction,searches:1,discards:['SD059']};
  const check=(client,expected)=>expect.poll(()=>client.evaluate(stingingSwarmView)).toEqual(expected);
  await check(page,expected);
  if(peer)await check(peer,expected);
  if(!lastAction){
   if(peer){
    await page.reload({waitUntil:'domcontentloaded'});await join(page,'Garruk');
    if(await page.evaluate(()=>ascRoomTurn33618.state()?.turnHero)!=='Garruk')await page.evaluate(()=>ascRoomTurn33618.claim());
    await page.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Garruk');
   }else{
    const saved=path.join(server.dir,'stinging-swarm-live-turn.ascendance.json');
    const save=await saveFile(page,saved);
    expect(save.game.heroRuntimeStates.Garruk.noHealUntilTurnEnd).toBe(true);
    await loadFileAfterReload(page,saved);
   }
   await check(page,expected);
   await page.getByRole('button',{name:'Rest · 2 Actions',exact:true}).click();
   Object.assign(expected,{actions:0,locked:false});
   await check(page,expected);
   if(peer)await check(peer,expected);
  }
  if(peer)expect(await peer.evaluate(stingingSwarmView,(await canonical(peer)).game)).toEqual(expected);
  expect(errors).toEqual([]);
  await info.attach('stinging-swarm-native-receipt',{contentType:'application/json',body:JSON.stringify({site,before,after:expected,online,lastAction})});
 }finally{if(peerContext)await peerContext.close();}
});

function cursedTrinketView(game=g){
 const unit=game.heroRuntimeStates.Garruk;
 const prior=unit.statusDurations33628?.Weakened;
 return {round:game.round,actions:unit.actions,hp:unit.hp,conditions:(unit.conditions||[]).map(ascStatusRules33627.name),
  sources:(prior?.sources||(prior?[prior]:[])).map(entry=>entry.source),
  peerConditions:(game.heroRuntimeStates.Rowan.conditions||[]).map(ascStatusRules33627.name),
  loot:game.lootDeck,held:(game.inventory.Garruk||[]).filter(row=>row.id==='LT002').reduce((n,row)=>n+row.qty,0),
  searches:game.tiles['0,0'].searchCount,discard:(game.partySearchDiscard1058||[]).map(card=>card.id),
  encounters:game.encDeck.map(card=>card.id)};
}

function clearVantageView(game=g){
 return {locationPool:game.pool,searches:game.tiles['0,0'].searchCount,
  locations:Object.entries(game.tiles).map(([key,tile])=>[key,tile.id,tile.revealed,tile.visited,tile.revealResolved]),
  actions:game.heroRuntimeStates.Garruk.actions,searchDiscard:(game.partySearchDiscard1058||[]).map(card=>card.id),
  explorationDiscard:game.explorationDiscard3304||[],inventory:game.inventory,lootDeck:game.lootDeck,
  encounters:game.encDeck,encounterDiscard:game.encDiscard,gold:game.gold};
}

for(const online of [false,true])for(const empty of [false,true])signalTest(
 `SD032 actual paid Clear Vantage Point ${empty?'returns an entirely ineligible stack':'privately previews two connected Locations'} in ${online?'two clients':'solo'}`,
 async({page,browser,server},info)=>{
 const errors=[],peerContext=online?await browser.newContext():null;
 const peer=peerContext?await peerContext.newPage():null;
 const file=path.join(server.dir,room+'.json'),ids=empty?['L049']:['L049','L009','L001','L036'];
 try{
  await open(page,server.url,errors);
  const initial=await seed(page,{search:'SD032',location:'L003',quest:'Q003',event:'WE001',online,searchLimit:1});
  initial.game.pool=await page.evaluate(ids=>{
   g.pool=ids.map(id=>structuredClone(LOCS.find(tile=>tile.id===id)));
   return structuredClone(g.pool);
  },ids);
  if(peer){
   fs.writeFileSync(file,JSON.stringify({room,state:initial}));
   await open(peer,server.url,errors);await join(page,'Garruk');await join(peer,'Rowan');
  }
  const before=await page.evaluate(clearVantageView);
  expect(before.locationPool.map(tile=>tile.id)).toEqual(ids);
  expect(before).toMatchObject({actions:3,searches:0,searchDiscard:[]});
  await drawSearch(page,'SD032','Clear Vantage Point');
  const openPreview=async()=>{
   await page.locator('#resolveSearch').click();
   const dialog=page.getByRole('dialog',{name:'Clear Vantage Point'});
   await expect(dialog).toBeVisible();
   if(empty)await expect(dialog).toContainText('No connected unrevealed Locations');
   else{
    await expect(dialog).toContainText('Rocky Pass (L009)');
    await expect(dialog).toContainText('Forest Path (L001)');
    await expect(dialog).not.toContainText("Hunter's Lodge");
   }
   await expect(dialog).not.toContainText('Ancient Portal');
   return dialog;
  };
  let dialog=await openPreview();
  const staged={...before,actions:2};
  await expect.poll(()=>page.evaluate(clearVantageView)).toEqual(staged);
  if(peer){
   await expect(peer.getByRole('dialog',{name:'Clear Vantage Point'})).toHaveCount(0);
   expect(await peer.evaluate(clearVantageView,(await canonical(peer)).game)).toEqual(staged);
   if(!empty){
    await page.reload({waitUntil:'domcontentloaded'});await join(page,'Garruk');
    dialog=await openPreview();
   }
  }
  await dialog.getByRole('button',{name:'Return unrevealed'}).click();
  await expect(dialog).toHaveCount(0);
  const settled={...staged,searches:1,searchDiscard:['SD032']};
  await expect.poll(()=>page.evaluate(clearVantageView)).toEqual(settled);
  if(peer){
   await expect.poll(()=>peer.evaluate(clearVantageView)).toEqual(settled);
   expect(await peer.evaluate(clearVantageView,(await canonical(peer)).game)).toEqual(settled);
  }
  expect(errors).toEqual([]);
  await info.attach('clear-vantage-native-receipt',{contentType:'application/json',body:JSON.stringify({online,empty,before,staged,settled})});
 }finally{if(peerContext)await peerContext.close();}
});

function shamanicMarkingsView(game=g){
 return {round:game.round,armed:!!ascStatusRules33627.shamanicMarkingsReceipt(game),
  sites:['0,0','0,2'].map(key=>{
   const tile=game.tiles[key];return {id:tile.id,searches:tile.searchCount,limit:tile.searchLimit};
  }),discard:(game.partySearchDiscard1058||[]).map(card=>card.id),
  searchDeck:game.searchDeck.map(card=>card.id),encounters:game.encDeck.map(card=>card.id),
  heroes:Object.fromEntries(game.partyHeroes.map(hero=>{
   const unit=ascStatusRules33627.body(game,hero);
   return [hero,{actions:unit.actions,burning:ascStatusRules33627.has(unit,'Burning'),tileKey:`${unit.x},${unit.y}`}];
  }))};
}

function caveInView(game=g){
 const tile=game.tiles['0,0'];
 return {round:game.round,rubble:tile.rubbleSearch===true,searches:tile.searchCount,limit:tile.searchLimit,
  discards:(game.partySearchDiscard1058||[]).map(card=>card.id),
  markers:ascBattlefieldInspectorRules1061.location(game,'0,0').pieces.filter(piece=>piece.definition==='SD058').length,
  weakSupports:!!tile.rubble1058,difficult:tile.traits.includes('Difficult Terrain'),
  heroes:Object.fromEntries(game.partyHeroes.map(hero=>{
   const unit=ascStatusRules33627.body(game,hero);
   return [hero,{x:unit.x,y:unit.y,actions:unit.actions,prepared:!!unit.difficultPrepared}];
  }))};
}

for(const shared of [false,true])for(const online of [false,true])for(const insufficient of [false,true])signalTest(
 `SD058 actual paid Cave-In${shared?' shares Weak Supports Rubble at Abandoned Mine and':''} ${insufficient?'holds through an unaffordable Move then clears for another Hero':'clears on a two-Action Move'} in ${online?'two clients':'solo'}`,
 async({page,browser,server},info)=>{
 const errors=[],peerContext=online?await browser.newContext():null;
 const peer=peerContext?await peerContext.newPage():null;
 const file=path.join(server.dir,room+'.json'),actions=insufficient?2:3,x=shared?1:-1;
 const location=shared?'L018':'L012';
 try{
  await open(page,server.url,errors);
  const initial=await seed(page,{search:'SD058',location,quest:'Q009',event:'WE003',online,actions,
   searchLimit:1,party:['Garruk','Rowan']});
  const prepared=await page.evaluate(({shared,x,location})=>{
   const cavern=structuredClone(LOCS.find(tile=>tile.id==='L026'));
   Object.assign(cavern,{revealed:true,visited:true,revealResolved:true,enemies:[],searchCount:0});
   const origin=g.tiles['0,0'],to=`${x},0`;
   if(shared){origin.rubble1058=1;origin.traits=[...new Set([...origin.traits,'Difficult Terrain'])];}
   else origin.edges={N:0,E:0,S:1,W:1};
   g.tiles[to]=cavern;
   if(!ascEnemyWorld1074.openRevealedConnection(g,'0,0',to))throw Error(`${location} must connect to Crystal Cavern.`);
   g.pool=g.pool.filter(tile=>tile.id!==location&&tile.id!=='L026');
   render();return structuredClone({tiles:g.tiles,pool:g.pool});
  },{shared,x,location});
  Object.assign(initial.game,prepared);
  if(peer){
   fs.writeFileSync(file,JSON.stringify({room,state:initial}));
   await open(peer,server.url,errors);await join(page,'Garruk');await join(peer,'Rowan');
  }
  const check=(client,expected)=>expect.poll(()=>client.evaluate(caveInView)).toMatchObject(expected);
  const before=await page.evaluate(caveInView);
  expect(before).toMatchObject({round:10,limit:1,searches:0,rubble:false,markers:0,weakSupports:shared,difficult:shared,discards:[]});
  await drawSearch(page,'SD058','Cave-In');await page.locator('#resolveSearch').click();
  const staged={round:10,limit:1,searches:1,rubble:true,markers:1,weakSupports:shared,difficult:shared,
   discards:['SD058'],heroes:{Garruk:{x:0,y:0,actions:actions-1,prepared:false}}};
  await check(page,staged);
  if(peer)await check(peer,staged);
  else{
   const save=path.join(server.dir,'cave-in.ascendance.json');
   await saveFile(page,save);await loadFileAfterReload(page,save);await check(page,staged);
  }
  for(const client of [page,...(peer?[peer]:[])])await client.waitForFunction(()=>window.ascEnemyRuntime1074?.ready());
  let payer=page,hero='Garruk';
  if(insufficient){
   await page.evaluate(x=>runtimeHeroMove(x,0),x);
   await check(page,staged);
   expect(await page.evaluate(()=>g.adventureLog.some(message=>message.includes('Move needs 2 Actions')))).toBe(true);
   if(peer){
    expect(await page.evaluate(()=>ascRoomTurn33618.end())).toBe(true);
    await claimInspiredSearchTurn(peer,'Rowan',10);payer=peer;
   }else{
    await page.evaluate(()=>passHero32521());await page.evaluate(()=>switchHero('Rowan'));
   }
   hero='Rowan';
  }
  expect(await payer.evaluate(()=>controlledHero())).toBe(hero);
  const preMove=(await payer.evaluate(caveInView)).heroes[hero].actions;
  await payer.evaluate(x=>runtimeHeroMove(x,0),x);
  const settled={round:10,limit:1,searches:1,rubble:false,markers:0,weakSupports:false,difficult:false,
   discards:['SD058'],heroes:{[hero]:{x,y:0,actions:preMove-2,prepared:false}}};
  await check(payer,settled);
  if(peer){
   await check(payer===page?peer:page,settled);
   expect(await payer.evaluate(caveInView,(await canonical(payer)).game)).toMatchObject(settled);
  }
  expect(errors).toEqual([]);
  await info.attach('cave-in-native-receipt',{contentType:'application/json',body:JSON.stringify({shared,online,insufficient,before,staged,settled,
   verified:await payer.evaluate(caveInView)})});
 }finally{if(peerContext)await peerContext.close();}
});

for(const online of [false,true])for(const expire of [false,true])signalTest(
 `SD092 actual paid Shamanic Markings ${expire?'expires before next-round Burning':'prevents one paid Burning'} in ${online?'two clients':'solo'}`,
 async({page,browser,server},info)=>{
 const errors=[],peerContext=online?await browser.newContext():null;
 let peer=peerContext?await peerContext.newPage():null;
 const file=path.join(server.dir,room+'.json');
 try{
  await open(page,server.url,errors);
  const initial=await seed(page,{search:'SD092',nextSearch:['SD055'],location:'L010',quest:'Q006',event:'WE002',online,
   searchLimit:1,party:['Garruk','Rowan']});
  const prepared=await page.evaluate(()=>{
   const gate=structuredClone(LOCS.find(tile=>tile.id==='L020'));
   if(!valid(g.searchDeck[1],gate))throw Error('Fortress Gate must be eligible for Burning Embers.');
   Object.assign(gate,{revealed:true,visited:true,revealResolved:true,enemies:[],searchCount:0,searchLimit:1});
   g.tiles['0,2']=gate;
   g.pool=g.pool.filter(tile=>tile.id!=='L010'&&tile.id!=='L020');
   const rowan=runtimeHeroState('Rowan');Object.assign(rowan,{x:0,y:2});
   render();return structuredClone({gate,pool:g.pool,rowan});
  });
  initial.game.tiles['0,2']=prepared.gate;
  initial.game.pool=prepared.pool;initial.game.heroRuntimeStates.Rowan=prepared.rowan;
  if(peer){
   fs.writeFileSync(file,JSON.stringify({room,state:initial}));
   await open(peer,server.url,errors);await join(page,'Garruk');await join(peer,'Rowan');
  }
  const check=(client,expected)=>expect.poll(()=>client.evaluate(shamanicMarkingsView)).toMatchObject(expected);
  const before=await page.evaluate(shamanicMarkingsView);
  expect(before).toMatchObject({round:10,armed:false,discard:[],searchDeck:['SD092','SD055'],
   sites:[{id:'L010',searches:0,limit:1},{id:'L020',searches:0,limit:1}],
   heroes:{Garruk:{tileKey:'0,0'},Rowan:{tileKey:'0,2'}}});
  await drawSearch(page,'SD092','Shamanic Markings');await page.locator('#resolveSearch').click();
  const stageSites=[{...before.sites[0],searches:1},before.sites[1]];
  const staged={round:10,armed:true,sites:stageSites,discard:['SD092'],searchDeck:['SD055'],encounters:before.encounters,
   heroes:{Garruk:{actions:2,burning:false}}};
  await check(page,staged);
  if(peer){
   await check(peer,staged);
   await peer.close();peer=await peerContext.newPage();await open(peer,server.url,errors);await join(peer,'Rowan');
   await check(peer,staged);
   expect(await page.evaluate(()=>ascRoomTurn33618.end())).toBe(true);
   await claimInspiredSearchTurn(peer,'Rowan',10);
   if(expire){
    expect(await peer.evaluate(()=>ascRoomTurn33618.end())).toBe(true);
    await claimInspiredSearchTurn(page,'Garruk',11);
    expect(await page.evaluate(()=>ascRoomTurn33618.end())).toBe(true);
    await claimInspiredSearchTurn(peer,'Rowan',11);
   }
  }else{
   const save=path.join(server.dir,'shamanic-markings.ascendance.json');
   await saveFile(page,save);await loadFileAfterReload(page,save);await check(page,staged);
   await page.evaluate(()=>passHero32521());
   await page.evaluate(()=>switchHero('Rowan'));
   if(expire){
    await page.evaluate(()=>passHero32521());
    await page.waitForFunction(()=>g.round===11&&g.phase==='Hero Phase');
    await page.evaluate(()=>switchHero('Rowan'));
   }
  }
  const actor=peer??page;
  await check(actor,{round:expire?11:10,armed:!expire});
  expect(await actor.evaluate(()=>controlledHero())).toBe('Rowan');
  const actions=(await actor.evaluate(shamanicMarkingsView)).heroes.Rowan.actions;
  await drawSearch(actor,'SD055','Burning Embers');await actor.locator('#resolveSearch').click();
  const final={round:expire?11:10,armed:false,sites:[stageSites[0],{...stageSites[1],searches:1}],
   discard:['SD092','SD055'],searchDeck:[],heroes:{Rowan:{actions:actions-1,burning:expire,tileKey:'0,2'}}};
  await check(actor,final);
  if(peer){
   await check(page,final);
   expect(await actor.evaluate(shamanicMarkingsView,(await canonical(actor)).game)).toMatchObject(final);
  }
  expect(errors).toEqual([]);
  await info.attach('shamanic-markings-native-receipt',{contentType:'application/json',body:JSON.stringify({online,expire,before,staged,final:await actor.evaluate(shamanicMarkingsView)})});
 }finally{if(peerContext)await peerContext.close();}
});

for(const scenario of [
 {name:'transfers a physical Loot card and Rest removes its saved Weakened',location:'L005',quest:'Q003',event:'WE001'},
 {name:'resolves at full Health with an exhausted eligible pile and still allows Rest',location:'L079',quest:'Q018',event:'WE006',exhausted:true},
])for(const online of [false,true])signalTest(
 `SD056 actual paid Cursed Trinket ${scenario.name} in ${online?'two clients':'solo'}`,
 async({page,browser,server},info)=>{
 const errors=[],peerContext=online?await browser.newContext():null;
 const peer=peerContext?await peerContext.newPage():null;
 const file=path.join(server.dir,room+'.json');
 const sealed={id:'LT002',qty:1,sealed:true},loot=scenario.exhausted?[sealed,'LT123']:[{id:'LT002',qty:2},sealed,'LT123'];
 try{
  await open(page,server.url,errors);
  const initial=await seed(page,{search:'SD056',location:scenario.location,quest:scenario.quest,event:scenario.event,
   online,actions:3,searchLimit:1,party:['Garruk','Rowan']});
  const patch=await page.evaluate(({loot,scenario})=>{
   g.lootDeck=loot;
   g.pool=g.pool.filter(tile=>tile.id!==scenario.location);
   const hero=runtimeHeroState('Garruk');
   if(scenario.exhausted)hero.hp=heroMaxHp('Garruk');
   render();
   return structuredClone({pool:g.pool,hero});
  },{loot,scenario});
  initial.game.pool=patch.pool;initial.game.heroRuntimeStates.Garruk=patch.hero;initial.game.lootDeck=loot;
  if(peer){
   fs.writeFileSync(file,JSON.stringify({room,state:initial}));
   await open(peer,server.url,errors);await join(page,'Garruk');await join(peer,'Rowan');
  }
  const before=await page.evaluate(cursedTrinketView);
  expect(before).toMatchObject({actions:3,conditions:[],sources:[],peerConditions:[],loot,searches:0,discard:[]});
  await drawSearch(page,'SD056','Cursed Trinket');await page.locator('#resolveSearch').click();
  const staged={...before,actions:2,conditions:['Weakened'],sources:['SD056'],searches:1,discard:['SD056'],
   loot:scenario.exhausted?loot:[{id:'LT002',qty:1},sealed,'LT123'],held:before.held+Number(!scenario.exhausted)};
  const check=(client,expected)=>expect.poll(()=>client.evaluate(cursedTrinketView)).toEqual(expected);
  await check(page,staged);
  if(peer){
   await check(peer,staged);
   await page.reload({waitUntil:'domcontentloaded'});await join(page,'Garruk');
   if(await page.evaluate(()=>ascRoomTurn33618.state()?.turnHero)!=='Garruk')await page.evaluate(()=>ascRoomTurn33618.claim());
   await page.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Garruk');
  }else{
   const save=path.join(server.dir,'cursed-trinket-before-rest.ascendance.json');
   await saveFile(page,save);await loadFileAfterReload(page,save);
  }
  await check(page,staged);
  await page.getByRole('button',{name:'Rest · 2 Actions',exact:true}).click();
  const expected={...staged,actions:0,hp:await page.evaluate(()=>heroMaxHp('Garruk')),conditions:[],sources:[]};
  await check(page,expected);
  if(peer){
   await check(peer,expected);
   expect(await peer.evaluate(cursedTrinketView,(await canonical(peer)).game)).toEqual(expected);
  }
  expect(errors).toEqual([]);
  await info.attach('cursed-trinket-native-receipt',{contentType:'application/json',body:JSON.stringify({online,scenario,before,staged,expected})});
 }finally{if(peerContext)await peerContext.close();}
});

function signalCaptainView(game=g){
 return {
  quest:game.campaign.currentQuest,site:game.tiles['0,0'].id,searches:game.tiles['0,0'].searchCount,
  enemies:game.tiles['0,0'].enemies.filter(enemy=>enemy.hp>0).map(enemy=>[enemy.enemyId||enemy.workbookId,enemy.hp]),
  learned:game.campaign.goblinSignalMethods1061===true,stock:game.lootDeck,
  banner:Object.fromEntries(game.partyHeroes.map(hero=>[hero,(game.inventory[hero]||[])
   .filter(item=>item.id==='LT073').reduce((count,item)=>count+item.qty,0)])),
 };
}

for(const {online,craftReplica} of [{online:false},{online:true},{online:false,craftReplica:true}]){
 signalTest(craftReplica?'CR166 solo earns three physical inputs and crafts one named party Replica at Ironhaven':
  online?'LT073 Q004 Signal Flags grants one eligible copy after its own Captain in a room':
  'LT073 Q004 Signal Flags grants one eligible copy after its own Captain in solo',async({page,browser,server},info)=>{
  if(craftReplica)info.setTimeout(65000);
  const errors=[],peerContext=online?await browser.newContext():null;
  let peer=peerContext?await peerContext.newPage():null;
  try{
   await open(page,server.url,errors);
   const initial=await seed(page,{online,quest:'Q004',location:'L006',encounter:'EN001',fixed:7,searchLimit:1});
   const adjusted=await page.evaluate(({online,craftReplica})=>{
    g.pool=g.pool.filter(tile=>tile.id!=='L006');
    g.lootDeck=[{id:'LT073',qty:2},{id:'LT073',qty:1,sealed:true},'LT078',
     ...(craftReplica?['LT032','LT032','LT069','LT069']:[])];
    // Use physical equipped weapons and the Longsword’s named declaration for the full-health Captain.
    for(const [hero,weapon] of [['Garruk','EQ008'],...(online?[['Rowan','EQ020']]:[])]){
     g.equipped[hero]={Weapon:weapon,Accessory:[]};
     g.inventory[hero]=[{key:'equipment:'+weapon,kind:'equipment',id:weapon,qty:1}];
    }
    render();
    return serializableGameState().game;
   },{online,craftReplica});
   for(const key of ['pool','lootDeck','equipped','inventory','heroRuntimeStates'])initial.game[key]=adjusted[key];
   const before=await page.evaluate(signalCaptainView);
   const file=path.join(server.dir,room+'.json');
   if(peer){
    fs.writeFileSync(file,JSON.stringify({room,state:initial}));
    await open(peer,server.url,errors);await join(page,'Garruk');await join(peer,'Rowan');
    await page.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Garruk');
   }
   await drawSearch(page,'SD069','Goblin Signal Flags');
   await page.locator('#resolveSearch').click();
   await encounterPending(page,'EN001','Goblin Roadblock');
   expect(await page.evaluate(()=>pEnc.severity)).toBe(7);
   await page.locator('#resolveEnc').click();
   await page.waitForFunction(()=>!pEnc&&g.tiles['0,0'].enemies.length===3);
   const read=async()=>peer
    ?peer.evaluate(signalCaptainView,(await canonical(peer)).game)
    :page.evaluate(signalCaptainView);
   const fighting={...before,searches:1,enemies:[['E006',10],['E001',6],['E001',6]]};
   await expect.poll(read).toEqual(fighting);

   const strike=async(client,left)=>{
    const beforeStrike=await read();
    await expect(client.locator('#attack')).toBeEnabled();
    await client.locator('#attack').click();
    if(left>0)await client.getByRole('dialog',{name:'Choose attack target',exact:true})
     .getByRole('button',{name:left===2?/^Goblin Captain/:/^Goblin Raider/}).first().click();
    if(left===2)await client.getByRole('dialog',{name:'Dragonsteel Longsword — Dragon Strike',exact:true})
     .getByRole('button',{name:'Use Dragon Strike',exact:true}).click();
    await expect.poll(async()=>(await read()).enemies).toEqual(beforeStrike.enemies.slice(1));
   };
   await strike(page,2);
   const afterCaptain={...fighting,enemies:[['E001',6],['E001',6]]};
   await expect.poll(read).toEqual(afterCaptain);
   await strike(page,1);
   const oneLeft={...fighting,enemies:[['E001',6]]};
   await expect.poll(read).toEqual(oneLeft);
   if(peer)await claimInspiredSearchTurn(peer,'Rowan',10);
   else{
    const saved=path.join(server.dir,'signal-captain-combat.ascendance.json');
    await saveFile(page,saved);await loadFileAfterReload(page,saved);
    await expect.poll(read).toEqual(oneLeft);
    await page.evaluate(()=>{
     if(g.phase==='Hero Phase'&&runtimeHeroState('Garruk').actions===0)return endTurn();
    });
    await page.waitForFunction(()=>g.phase==='Hero Phase'&&runtimeHeroState('Garruk').actions>0);
   }
   await strike(peer??page,0);
   const earned={...oneLeft,enemies:[],learned:true,stock:[{id:'LT073',qty:1},...before.stock.slice(1)],
    banner:{...before.banner,Garruk:1}};
   await expect.poll(read).toEqual(earned);
   if(peer){
    await peer.close();peer=await peerContext.newPage();await open(peer,server.url,errors);await join(peer,'Rowan');
    await expect.poll(read).toEqual(earned);
    expect(await peer.evaluate(signalCaptainView,JSON.parse(fs.readFileSync(file,'utf8')).state.game)).toEqual(earned);
   }else{
    const saved=path.join(server.dir,'signal-captain-earned.ascendance.json');
    await saveFile(page,saved);await loadFileAfterReload(page,saved);
    await expect.poll(read).toEqual(earned);
   }
   if(craftReplica){
    const paidSearches=[];
    for(const checkpoint of [
     {quest:'Q009',event:'WE003',day:5,site:'L031',itemId:'LT032'},
     {quest:'Q014',event:'WE005',day:10,site:'L068',itemId:'LT069'},
    ]){
     await page.evaluate(({quest,event,day,site})=>{
      const tile=structuredClone(LOCS.find(row=>row.id===site));
      Object.assign(tile,{enemies:[],revealed:true,visited:true,revealResolved:true,searchCount:0,searchLimit:1});
      Object.assign(g,{tiles:{'0,0':tile},pool:[],activeHero:'Garruk',phase:'Hero Phase'});
      Object.assign(runtimeHeroState('Garruk'),{x:0,y:0,actions:3});
      Object.assign(g.campaign,{currentQuest:quest,activeEvent:event,day,downtime:false,afterQuestExplore32920:{active:false}});
      g.campaign.questStatus[quest]='Available';
      g.searchDeck=[structuredClone(SEARCH.find(row=>row.id==='SD001'))];
      render();
     },checkpoint);
     const start=await page.evaluate(replicaCraftView);
     await drawSearch(page,'SD001','Hidden Cache');
     await page.locator('#resolveSearch').click();
     const reducedStock=[...start.stock];
     reducedStock.splice(reducedStock.indexOf(checkpoint.itemId),1);
     await expect.poll(()=>page.evaluate(replicaCraftView)).toEqual({...start,
      held:{...start.held,[checkpoint.itemId]:1},stock:reducedStock,actions:start.actions-1});
     paidSearches.push({before:start,after:await page.evaluate(replicaCraftView)});
    }
    const crafted=await checkCrafting(page,true,true);
    expect(crafted.before).toMatchObject({quest:'Q025',site:'L088',learned:true,held:{LT032:1,LT073:1,LT069:1}});
    expect(crafted.after).toEqual({...crafted.before,held:{LT032:0,LT073:0,LT069:0},
     spent:[...crafted.before.spent,'LT032','LT073','LT069'],gold:crafted.before.gold-25,
     items:[...crafted.before.items,'CRAFT:CR166:Goblin Signal Replica']});
    const slot=path.join(server.dir,'cr166-earned-replica.ascendance.json');
    await page.locator('#inventoryOverlay').getByRole('button',{name:'Close',exact:true}).click();
    await saveFile(page,slot);await loadFileAfterReload(page,slot);
    await expect.poll(()=>page.evaluate(replicaCraftView)).toEqual(crafted.after);
    await info.attach('cr166-earned-signal-replica',{contentType:'application/json',
     body:JSON.stringify({before,fighting,afterCaptain,earned,paidSearches,crafted,reopened:await page.evaluate(replicaCraftView)})});
   }else await info.attach('lt073-q004-signal-captain-native-receipt',{contentType:'application/json',
    body:JSON.stringify({online,before,fighting,afterCaptain,earned:await read()})});
   expect(errors).toEqual([]);
  }finally{if(peerContext)await peerContext.close();}
 });
}

function warDrumsLeaderView(game=g) {
  const tile=game.tiles['0,0'];
  const entry=Object.values(game.scoutPatrol1061?.entries||{}).find(row=>row.cardId==='EN016');
  return { quest:game.campaign.currentQuest, event:game.campaign.activeEvent, site:tile.id, searches:tile.searchCount,
    actions:game.heroRuntimeStates.Garruk.actions, gold:game.gold, stock:game.encDeck.map(card=>card.uid),
    spent:game.encDiscard.map(card=>card.uid), enemies:tile.enemies.map(enemy=>({
      id:ascEnemyWorld1074.enemyId(enemy), uid:enemy.roomEnemyId3301, hp:enemy.hp, max:enemy.max,
    })), fight:entry?{ stage:entry.stage, copy:entry.card?.uid??null, enemyIds:entry.enemyIds,
      defeatedIds:entry.defeatedIds }:null };
}

const warDrumsLeaderTest=signalTest.extend({ searchEncounterFace:6 });
warDrumsLeaderTest('EN016 WE002 paid Distant War Horn Search rolls severity 7 and persists War Drummer Leader Health',
 async ({ page, browser, server }, info) => {
  const errors=[],peer=await browser.newPage();
  const roomFile=path.join(server.dir,`${room}.json`);
  const view=target=>target.evaluate(warDrumsLeaderView);
  try {
    await open(page,server.url,errors);
    const initial=await seed(page,{ search:'SD063', encounter:'EN016', online:true, location:'L001',
      quest:'Q004', event:'WE002', searchLimit:1 });
    const physical=initial.game.encDeck[0];
    expect(physical.id).toBe('EN016');
    expect(physical.fixedSeverity).toBeUndefined();
    physical.uid='war-drums-we002-physical-copy';
    fs.writeFileSync(roomFile,JSON.stringify({ room, state:initial }));
    await open(peer,server.url,errors);
    await join(page,'Garruk');
    await join(peer,'Rowan');
    await page.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Garruk');
    const before=await view(page);
    expect(before).toMatchObject({ quest:'Q004', event:'WE002', site:'L001', searches:0, actions:3, gold:100,
      enemies:[], stock:[physical.uid], spent:[], fight:null });

    await drawSearch(page,'SD063','Distant War Horn');
    await page.locator('#resolveSearch').click();
    await encounterPending(page,'EN016','War Drums in the Distance');
    const rolled=await page.evaluate(()=>({
      id:pEnc.card.id, copy:pEnc.card.uid, source:pEnc.source, mode:pEnc.severityMode, base:pEnc.baseRoll,
      fixed:pEnc.fixedSeverity, modifier:pEnc.origin.searchSeverityMod, total:pEnc.severity,
    }));
    expect(rolled).toEqual({ id:'EN016', copy:physical.uid, source:'Search Card', mode:'rolled', base:6,
      fixed:null, modifier:1, total:7 });
    const pending=await view(page);
    expect(pending).toMatchObject({ actions:2, searches:1, stock:[], spent:[], enemies:[], fight:null });
    const pendingSaved=(await canonical(peer)).explorationAuthority3305.pendingByHero.Garruk;
    expect(pendingSaved).toMatchObject({ source:'Search Card', severityMode:'rolled', baseRoll:6, fixedSeverity:null,
      severity:7, card:{ id:'EN016', uid:physical.uid }, origin:{ searchSeverityMod:1 } });

    await page.locator('#resolveEnc').click();
    await expect.poll(async()=>(await view(page)).fight?.stage).toBe('combat');
    const beforeCombat=await view(page);
    expect(beforeCombat).toMatchObject({ actions:2, searches:1, gold:100, stock:[], spent:[],
      fight:{ stage:'combat', copy:physical.uid, defeatedIds:[] } });
    const drummers=beforeCombat.enemies.filter(enemy=>enemy.id==='E008');
    const raiders=beforeCombat.enemies.filter(enemy=>enemy.id==='E001');
    expect(drummers).toEqual([{ id:'E008', uid:expect.any(String), hp:8, max:8 }]);
    expect(raiders.length).toBeGreaterThan(0);
    for(const raider of raiders)expect(raider).toMatchObject({ hp:6, max:6 });
    expect(beforeCombat.fight.enemyIds).toEqual(beforeCombat.enemies.map(enemy=>enemy.uid));
    await expect.poll(()=>view(peer)).toEqual(beforeCombat);
    const disk=await page.evaluate(warDrumsLeaderView,JSON.parse(fs.readFileSync(roomFile,'utf8')).state.game);
    expect(disk).toEqual(beforeCombat);
    await peer.reload({waitUntil:'domcontentloaded'});
    await join(peer,'Rowan');
    await expect.poll(()=>view(peer)).toEqual(beforeCombat);
    expect(errors).toEqual([]);
    await info.attach('en016-we002-paid-war-horn-leader-health',{contentType:'application/json',
      body:JSON.stringify({ before, rolled, pending, beforeCombat, disk, rejoined:await view(peer) })});
  } finally { await peer.close(); }
 });
