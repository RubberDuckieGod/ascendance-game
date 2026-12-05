'use strict';

const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { once } = require('node:events');

const refineTest = test.extend({
  server: async ({}, use) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'asc-silver-refining-'));
    const listener = net.createServer().listen(0, '127.0.0.1');
    await once(listener, 'listening');
    const { port } = listener.address();
    await new Promise(resolve => listener.close(resolve));

    const url = `http://127.0.0.1:${port}/`;
    const child = spawn(process.execPath, ['server.js'], {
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
      await use({ url, dir });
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

async function seed(page, server, { stock = 'in-deck', downtime = true } = {}) {
  await page.goto(server.url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.ascDowntime33622 && window.ascMasterworksDowntimeCapability1061);
  await page.evaluate(({ stock, downtime }) => {
    init('Q001', ['Aldric']);
    g.campaign.instanceId32537 = 'silver-refining-audit';
    if (!ascMasterworksDowntimeCapability1061.activateFresh(g)) throw Error('The fixture did not activate Masterworks.');
    if (g.tiles['0,0'].id !== 'L000') throw Error('Expected the authored Stonebrook starting tile.');
    g.tiles['0,0'].enemies = [];
    Object.assign(g.campaign, { professionMastery3280: { Blacksmithing: 2 }, factionReputation3342: {} });
    if (downtime) {
      const outcome = { event: 'WE001', quest: 'Q001', day: 1, outcome: 'Completed' };
      Object.assign(g.campaign, {
        day: 2, downtime: true, lastQuestOutcome: outcome, history: [outcome],
        afterQuestExplore32920: { active: false }, afterQuestExploreDismissed32920: { Q001: true },
      });
      g.campaign.questStatus.Q001 = 'Completed';
      g.campaign.q001.resolved = true;
    }
    g.gold = 30;
    g.actions = 3;
    g.lootDiscard = [];
    if (g.lootDeck.filter(card => card === 'LT097').length !== 1) throw Error('Expected the sole authored Silver Ingot.');
    if (stock === 'absent') g.lootDeck = g.lootDeck.filter(card => card !== 'LT097');
    if (stock === 'old-held-copy') addInventoryItem('Aldric', 'LT097', 'loot', 1);
    for (const [id, amount] of [['LT035', 2], ['LT034', 1]]) {
      for (let n = 0; n < amount; n++) {
        const index = g.lootDeck.indexOf(id);
        if (index < 0) throw Error('Not enough actual Loot Deck copies of ' + id);
        g.lootDeck.splice(index, 1);
      }
      addInventoryItem('Aldric', id, 'loot', amount);
    }
    lobbySetMultiplayerControls('local', 'LOCAL-SILVER-REFINING', 'Aldric');
    lobbyClose();
    render();
  }, { stock, downtime });
}

const inspect = page => page.evaluate(() => {
  const inventory = g.inventory.Aldric;
  const count = id => inventory.filter(row => row.id === id && row.kind === 'loot').reduce((total, row) => total + row.qty, 0);
  return {
    gold: g.gold, actions: g.actions, deck: [...g.lootDeck], discard: [...g.lootDiscard],
    ore: count('LT035'), coal: count('LT034'), ingot: count('LT097'),
  };
});

async function recipeCard(page, { downtime = true } = {}) {
  if (downtime) {
    await page.getByRole('button', { name: 'Downtime: Shop / Sell / Trade / Craft / Equipment', exact: true }).click();
    await page.locator('#invTabDowntime').click();
    const activity = page.locator('[data-downtime-hero33622="Aldric"]');
    await activity.getByRole('button', { name: 'Craft', exact: true }).click();
    await expect(activity).toContainText('Chosen: Craft');
  } else {
    await page.locator('#inventoryBtn').click();
  }
  await page.locator('#invTabCrafting').click();
  await page.locator('#craftSearch').fill('CR148');
  const card = page.locator('#craftingList .craftRecipe').filter({ hasText: 'CR148 — Refined Silver' });
  await expect(card.locator('.craftMeta')).toContainText('Tier II · Downtime');
  await expect(card).toContainText('12 Gold · Tool: Forge');
  await expect(card).toContainText('Silver Ore x2');
  await expect(card).toContainText('Coal x1');
  await expect(card).toContainText('Result: Silver Ingot');
  return { card, button: card.getByRole('button', { name: 'Craft', exact: true }) };
}

refineTest('LT035 Refined Silver transfers the only Silver Ingot from the Loot Deck at Stonebrook', async ({ page, server }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await seed(page, server);
  const before = await inspect(page);
  const { button } = await recipeCard(page);
  await expect(page.locator('#craftLocation')).toContainText(/Stonebrook.*Forge/);
  expect(before).toMatchObject({ gold: 30, actions: 3, ore: 2, coal: 1, ingot: 0, discard: [] });
  expect(before.deck.filter(card => card === 'LT097')).toEqual(['LT097']);
  await expect(button).toBeEnabled();
  await button.click();
  await expect.poll(() => inspect(page)).toEqual({
    ...before, gold: 18, ore: 0, coal: 0, ingot: 1, deck: before.deck.filter(card => card !== 'LT097'),
    discard: ['LT035', 'LT035', 'LT034'],
  });
  await expect(button).toBeDisabled();
  expect(errors).toEqual([]);
});

refineTest('LT035 Refined Silver cannot be crafted with missing stock, a previously held ingot, or outside Downtime', async ({ page, server }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const cases = [
    { stock: 'absent', error: 'Refined Silver requires one available Silver Ingot in the Loot Deck.' },
    { stock: 'old-held-copy', error: 'The party already has the only printed Silver Ingot.' },
    { downtime: false, error: 'Craft during Campaign Downtime.' },
  ];
  for (const scenario of cases) {
    await test.step(scenario.error, async () => {
      await seed(page, server, scenario);
      const { card, button } = await recipeCard(page, scenario);
      const before = await inspect(page);
      expect(before).toMatchObject({ gold: 30, actions: 3, ore: 2, coal: 1, discard: [] });
      await expect(card).toContainText(scenario.error);
      await expect(button).toBeDisabled();
      expect((await page.evaluate(() => craftRecipe('CR148'))).error).toBe(scenario.error);
      expect(await inspect(page)).toEqual(before);
    });
  }
  expect(errors).toEqual([]);
});

async function join(page, code, hero) {
  await page.evaluate(({ code, hero }) => {
    lobbySetMultiplayerControls('remote', code, hero);
    mpFreshNewGame32529 = false;
    mpConnect();
  }, { code, hero });
  await page.waitForFunction(() => mpJoinReady && mpConnected() && document.body.dataset.ascAdventureActive === '1' &&
    g.campaign.downtime && ascMasterworksDowntimeCapability1061.enabled(g));
}

function request(page, data) {
  return page.evaluate(data => new Promise(resolve => {
    const receive = mpHandleMessage;
    mpHandleMessage = function(message) {
      if (message.data?.id === data.id && /^DOWNTIME_COMMAND_(ACK|REJECTED)$/.test(message.type)) {
        mpHandleMessage = receive;
        resolve(message);
      }
      return receive.apply(this, arguments);
    };
    mpSend('DOWNTIME_COMMAND', data);
  }), data);
}


refineTest('LT035 room Refined Silver transfers finite stock once and persists across rejoin', async ({ browser, server }) => {
  test.setTimeout(60000);
  const contexts = await Promise.all([browser.newContext(), browser.newContext()]);
  try {
    const [peer, actor] = await Promise.all(contexts.map(context => context.newPage()));
    const errors = [], frames = [];
    for (const page of [peer, actor]) page.on('pageerror', error => errors.push(error.message));
    actor.on('websocket', socket => socket.on('framesent', frame => {
      const message = JSON.parse(String(frame.payload));
      if (message.type === 'DOWNTIME_COMMAND' && message.data.op === 'CRAFT_RECIPE') frames.push(message.data);
    }));
    await Promise.all([peer, actor].map(async page => {
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => window.ascDowntime33622 && window.ascMasterworksDowntimeCapability1061);
    }));
    const saved = await peer.evaluate(() => {
      init('Q001', ['Aldric', 'Lyra']);
      g.campaign.instanceId32537 = 'silver-refining-room-audit';
      if (!ascMasterworksDowntimeCapability1061.activateFresh(g)) throw Error('The fixture did not activate Masterworks.');
      if (g.tiles['0,0'].id !== 'L000') throw Error('Expected Stonebrook.');
      g.tiles['0,0'].enemies = [];
      g.hero = {x:0,y:0};
      Object.assign(g.lyra, {x:0,y:0});
      const outcome = {event:'WE001', quest:'Q001', day:1, outcome:'Completed'};
      Object.assign(g.campaign, {
        name32537:'Silver at Stonebrook', day:2, downtime:true, lastQuestOutcome:outcome, history:[outcome],
        afterQuestExplore32920:{active:false}, afterQuestExploreDismissed32920:{Q001:true},
        serviceAccess:{L000:true}, professionMastery3280:{Blacksmithing:2}, factionReputation3342:{}
      });
      g.campaign.questStatus.Q001 = 'Completed';
      g.campaign.q001.resolved = true;
      g.activeHero = 'Aldric';
      g.gold = 30;
      g.lootDiscard = [];
      if (g.lootDeck.filter(id => id === 'LT097').length !== 1) throw Error('Expected one printed Silver Ingot.');
      for (const [id, amount] of [['LT035',2],['LT034',1]]) {
        for (let n=0;n<amount;n++) {
          const i=g.lootDeck.indexOf(id);
          if (i<0) throw Error('Missing actual Loot stock '+id);
          g.lootDeck.splice(i,1);
        }
        addInventoryItem('Lyra',id,'loot',amount);
      }
      lobbyClose();
      render();
      const state=serializableGameState();
      state.adventureStarted32723=state.game.adventureStarted32723=true;
      return state;
    });
    const code = 'SILVER'+Date.now(), file = path.join(server.dir, code+'.json');
    fs.writeFileSync(file, JSON.stringify({room:code,state:saved}));
    await join(peer, code, 'Aldric');
    await join(actor, code, 'Lyra');
    await actor.getByRole('button', {name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}).click();
    await actor.locator('#invTabDowntime').click();
    const activity=actor.locator('[data-downtime-hero33622="Lyra"]');
    await activity.getByRole('button',{name:'Craft',exact:true}).click();
    await expect(activity).toContainText('Chosen: Craft');
    await actor.locator('#invTabCrafting').click();
    await actor.locator('#craftSearch').fill('CR148');
    const card=actor.locator('#craftingList .craftRecipe').filter({hasText:'CR148 — Refined Silver'});
    await expect(card).toContainText('12 Gold · Tool: Forge');
    await expect(card).toContainText('Silver Ore x2');
    await expect(card).toContainText('Coal x1');
    const inspectRoom = (game = g) => {
      const count=id=>game.inventory.Lyra.filter(row=>row.id===id&&row.kind==='loot').reduce((sum,row)=>sum+Number(row.qty),0);
      return {gold:game.gold, actions:game.actions, lyraActions:game.lyra.actions,
        ore:count('LT035'), coal:count('LT034'), ingot:count('LT097'),
        deck:[...game.lootDeck], discard:[...game.lootDiscard], peerInventory:game.inventory.Aldric};
    };
    const before=await actor.evaluate(inspectRoom);
    expect(before).toMatchObject({gold:30,ore:2,coal:1,ingot:0,discard:[]});
    expect(before.deck.filter(id=>id==='LT097')).toEqual(['LT097']);
    const expected={...before,gold:18,ore:0,coal:0,ingot:1,deck:before.deck.filter(id=>id!=='LT097'),discard:['LT035','LT035','LT034']};
    const button=card.getByRole('button',{name:'Craft',exact:true});
    await expect(button).toBeEnabled();
    await button.click();
    for (const page of [actor,peer]) await expect.poll(()=>page.evaluate(inspectRoom)).toEqual(expected);
    expect(frames).toHaveLength(1);
    const [command]=frames;
    expect(command).toMatchObject({hero:'Lyra',type:'CraftRecipe',recipeId:'CR148'});
    const persisted=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
    expect(inspectRoom(persisted())).toEqual(expected);
    expect(persisted().downtimeAuthority33622.commands[command.id].result).toMatchObject({
      recipeId:'CR148',goldSpent:12,materials:[{id:'LT035',qty:2},{id:'LT034',qty:1}]
    });
    expect((await request(peer,{...command,id:command.id+'-peer'})).type).toBe('DOWNTIME_COMMAND_REJECTED');
    expect((await request(actor,command)).data.duplicate).toBe(true);
    expect((await request(actor,{...command,id:command.id+'-again'})).type).toBe('DOWNTIME_COMMAND_REJECTED');
    expect(inspectRoom(persisted())).toEqual(expected);
    await actor.evaluate(()=>mpSocket.close());
    await actor.waitForFunction(()=>!mpConnected());
    await actor.reload({waitUntil:'domcontentloaded'});
    await actor.waitForFunction(()=>window.ascDowntime33622 && window.ascMasterworksDowntimeCapability1061);
    await join(actor,code,'Lyra');
    await expect.poll(()=>actor.evaluate(inspectRoom)).toEqual(expected);
    expect((await request(actor,command)).data.duplicate).toBe(true);
    expect(inspectRoom(persisted())).toEqual(expected);
    expect(errors).toEqual([]);
  } finally {
    await Promise.allSettled(contexts.map(context=>context.close()));
  }
});
