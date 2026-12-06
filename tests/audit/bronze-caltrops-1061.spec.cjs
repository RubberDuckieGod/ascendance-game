'use strict';

const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { once } = require('node:events');

const iron = { id: 'CR138', name: 'Caltrops', material: 'LT031', text: 'Iron Ore' };
const bronze = { id: 'CR201', name: 'Bronze Caltrops', material: 'LT033', text: 'Tin Ore' };
const copper = 'LT032';
const caltrops = 'LT021';
const room = 'BRONZECALTROPS1061';

const craftTest = test.extend({
  server: async ({}, use) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'asc-bronze-caltrops-'));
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

async function open(page, server, errors) {
  page.on('pageerror', error => errors.push(error.message));
  page.on('dialog', dialog => {
    if (dialog.type() === 'prompt') return dialog.accept('Bronze Caltrops at Stonebrook');
    if (dialog.type() === 'alert') errors.push(dialog.message());
    return dialog.dismiss();
  });
  await page.goto(server.url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.ascDowntime33622 && window.ascMasterworksDowntimeCapability1061);
}

async function seed(page, { online = false, forge = true } = {}) {
  return page.evaluate(({ online, forge }) => {
    init('Q001', online ? ['Aldric', 'Lyra'] : ['Aldric']);
    g.campaign.instanceId32537 = 'bronze-caltrops-audit';
    if (!ascMasterworksDowntimeCapability1061.activateFresh(g)) throw Error('The fixture did not activate Masterworks.');
    const site = g.tiles['0,0'];
    if (site.id !== 'L000') throw Error('Q001 should start in Stonebrook.');
    Object.assign(site, { revealed: true, visited: true, revealResolved: true, enemies: [] });
    const outcome = { event: 'WE001', quest: 'Q001', day: 1, outcome: 'Completed' };
    Object.assign(g.campaign, {
      day: 2, downtime: true, lastQuestOutcome: outcome, history: [outcome],
      afterQuestExplore32920: { active: false }, afterQuestExploreDismissed32920: { Q001: true },
      serviceAccess: { L000: true }, professionMastery3280: {}, factionReputation3342: {},
      facilityChanges: forge ? {} : { L000: { disabled: ['Forge'] } },
    });
    g.campaign.questStatus.Q001 = 'Completed';
    g.campaign.q001.resolved = true;
    g.gold = 50;
    g.lootDiscard = [];
    g.actions = 3;
    const crafter = online ? 'Lyra' : 'Aldric';
    if (online) Object.assign(g.lyra, { x: 0, y: 0 });
    for (const [id, quantity] of [['LT032', 2], ['LT033', 1], ['LT031', 1], ['LT049', 1]]) {
      for (let count = 0; count < quantity; count++) {
        const index = g.lootDeck.indexOf(id);
        if (index < 0) throw Error(`The authored Loot deck has insufficient ${id}.`);
        g.lootDeck.splice(index, 1);
      }
      addInventoryItem(crafter, id, 'loot', quantity);
    }
    if (!online) {
      lobbySetMultiplayerControls('local', 'LOCAL-BRONZE-CALTROPS', 'Aldric');
      lobbyClose();
      render();
    }
    const saved = serializableGameState();
    saved.adventureStarted32723 = saved.game.adventureStarted32723 = true;
    return saved;
  }, { online, forge });
}

function snapshot(game, hero) {
  const rows = game.inventory[hero];
  const ids = ['LT031', 'LT032', 'LT033', 'LT049', 'LT021'];
  const inventory = Object.fromEntries(ids.map(id => [id, rows.filter(row => row.id === id)
    .reduce((total, row) => total + Number(row.qty), 0)]));
  return {
    gold: game.gold, actions: hero === 'Aldric' ? game.actions : game.lyra.actions,
    inventory, discard: game.lootDiscard, deck: game.lootDeck,
    crafted: game.campaign.professionCraftedThisDowntime3280?.Blacksmithing === true,
    caltrops: rows.filter(row => row.id === 'LT021').map(row => ({ kind: row.kind, qty: row.qty })),
  };
}

const inspect = (page, hero = 'Aldric') =>
  page.evaluate(([read, hero]) => (0, eval)(`(${read})`)(g, hero), [snapshot.toString(), hero]);

function crafted(before, recipe) {
  const inventory = {
    ...before.inventory,
    [copper]: before.inventory[copper] - 1,
    [recipe.material]: before.inventory[recipe.material] - 1,
    [caltrops]: before.inventory[caltrops] + 1,
  };
  const deck = [...before.deck];
  expect(deck).toContain(caltrops);
  deck.splice(deck.indexOf(caltrops), 1);
  return {
    ...before, inventory, deck, gold: before.gold - 5, crafted: true,
    discard: [...before.discard, copper, recipe.material],
    caltrops: [{ kind: 'loot', qty: inventory[caltrops] }],
  };
}

async function openCrafting(page, hero) {
  await page.getByRole('button', { name: 'Downtime: Shop / Sell / Trade / Craft / Equipment', exact: true }).click();
  await page.locator('#invTabDowntime').click();
  const activity = page.locator(`[data-downtime-hero33622="${hero}"]`);
  await activity.getByRole('button', { name: 'Craft', exact: true }).click();
  await expect(activity).toContainText('Chosen: Craft');
  await page.locator('#invTabCrafting').click();
  await page.locator('#craftSearch').fill('Caltrops');
}

async function recipeCard(page, recipe) {
  const card = page.locator('#craftingList .craftRecipe').filter({ hasText: `${recipe.id} — ${recipe.name}` });
  await expect(card).toContainText(/5 Gold · Tool: Forge/);
  if (recipe.id === bronze.id) {
    await expect(card.locator('.craftMeta')).toContainText('Tier I · Downtime · 5 Gold · Tool: Forge');
  }
  await expect(card).toContainText('Copper Ore x1');
  await expect(card).toContainText(`${recipe.text} x1`);
  await expect(card).toContainText('Result: Caltrops');
  return { card, button: card.getByRole('button', { name: 'Craft', exact: true }) };
}

async function saveAndReopen(page, file) {
  await page.locator('#inventoryOverlay').getByRole('button', { name: 'Close', exact: true }).click();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Save Game', exact: true }).click(),
  ]);
  await download.saveAs(file);
  const portable = JSON.parse(fs.readFileSync(file, 'utf8'));
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.ascDowntime33622 && window.ascMasterworksDowntimeCapability1061);
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.evaluate(() => {
      lobbySetMultiplayerControls('local', 'LOCAL-BRONZE-CALTROPS', 'Aldric');
      lobbyLoadGame();
    }),
  ]);
  await chooser.setFiles(file);
  await expect(page.locator('#gameLobby')).toHaveClass(/\bhidden\b/);
  return portable.state.game;
}

craftTest('LT033 Bronze Caltrops and the original recipe make the same item at the Forge in solo Downtime', async ({ page, server }) => {
  const errors = [];
  await open(page, server, errors);
  await seed(page);
  await openCrafting(page, 'Aldric');
  const alternate = await recipeCard(page, bronze);
  const original = await recipeCard(page, iron);
  await expect(alternate.button).toBeEnabled();
  await expect(original.button).toBeEnabled();
  const before = await inspect(page);
  expect(before).toMatchObject({ gold: 50, actions: 3, inventory: { LT031: 1, LT032: 2, LT033: 1, LT049: 1, LT021: 0 } });

  await alternate.button.click();
  const afterBronze = crafted(before, bronze);
  await expect.poll(() => inspect(page)).toEqual(afterBronze);
  await expect(alternate.card).toContainText('Missing Tin Ore: 0/1.');
  await expect(alternate.button).toBeDisabled();
  await expect(original.button).toBeEnabled();
  await original.button.click();
  const afterBoth = crafted(afterBronze, iron);
  await expect.poll(() => inspect(page)).toEqual(afterBoth);
  await expect(original.button).toBeDisabled();
  await expect(alternate.button).toBeDisabled();

  const save = await saveAndReopen(page, path.join(server.dir, 'caltrops.ascendance.json'));
  expect(snapshot(save, 'Aldric')).toEqual(afterBoth);
  expect(await inspect(page)).toEqual(afterBoth);
  expect(errors).toEqual([]);
});

craftTest('LT033 Bronze Caltrops stays blocked when Stonebrook’s Forge is unavailable', async ({ page, server }) => {
  const errors = [];
  await open(page, server, errors);
  await seed(page, { forge: false });
  await openCrafting(page, 'Aldric');
  const { card, button } = await recipeCard(page, bronze);
  const before = await inspect(page);
  await expect(card).toContainText(/Requires (?:an available )?Forge/i);
  await expect(button).toBeDisabled();
  const refusal = await page.evaluate(id => craftRecipe(id), bronze.id);
  expect(refusal.error).toMatch(/Requires (?:an available )?Forge/i);
  expect(await inspect(page)).toEqual(before);
  expect(errors).toEqual([]);
});

async function join(page, hero) {
  await page.evaluate(({ room, hero }) => {
    lobbySetMultiplayerControls('remote', room, hero);
    mpFreshNewGame32529 = false;
    mpConnect();
  }, { room, hero });
  await page.waitForFunction(() => mpJoinReady && mpConnected() && document.body.dataset.ascAdventureActive === '1');
}

function request(page, data) {
  return page.evaluate(data => new Promise(resolve => {
    const receive = mpHandleMessage;
    mpHandleMessage = function (message) {
      if (message.data?.id === data.id && /^DOWNTIME_COMMAND_(ACK|REJECTED)$/.test(message.type)) {
        mpHandleMessage = receive;
        resolve(message);
      }
      return receive.apply(this, arguments);
    };
    mpSend('DOWNTIME_COMMAND', data);
  }), data);
}

craftTest('LT033 room Bronze Caltrops commits Copper and Tin once and keeps the result across rejoin', async ({ browser, server }) => {
  const errors = [];
  const actorContext = await browser.newContext();
  const peerContext = await browser.newContext();
  try {
    let actor = await actorContext.newPage();
    const peer = await peerContext.newPage();
    const commands = [];
    actor.on('websocket', socket => socket.on('framesent', frame => {
      const message = JSON.parse(String(frame.payload));
      if (message.type === 'DOWNTIME_COMMAND' && message.data.op === 'CRAFT_RECIPE') commands.push(message.data);
    }));
    await Promise.all([open(actor, server, errors), open(peer, server, errors)]);
    const save = await seed(actor, { online: true });
    const roomFile = path.join(server.dir, `${room}.json`);
    fs.writeFileSync(roomFile, JSON.stringify({ room, state: save }));
    await join(actor, 'Lyra');
    await join(peer, 'Aldric');
    await openCrafting(actor, 'Lyra');
    const { button } = await recipeCard(actor, bronze);
    const before = await inspect(actor, 'Lyra');
    expect(before.actions).toBe(0);
    const afterBronze = crafted(before, bronze);
    await expect(button).toBeEnabled();
    await button.click();
    for (const client of [actor, peer]) await expect.poll(() => inspect(client, 'Lyra')).toEqual(afterBronze);

    expect(commands).toHaveLength(1);
    const [command] = commands;
    expect(command).toMatchObject({ hero: 'Lyra', recipeId: 'CR201', op: 'CRAFT_RECIPE' });
    const persisted = () => JSON.parse(fs.readFileSync(roomFile, 'utf8')).state.game;
    const receipt = persisted().downtimeAuthority33622.commands[command.id].result;
    expect(receipt).toMatchObject({ recipeId: 'CR201', goldSpent: 5, materials: [{ id: 'LT032', qty: 1 }, { id: 'LT033', qty: 1 }] });
    await expect(button).toBeDisabled();

    await actor.close();
    actor = await actorContext.newPage();
    await open(actor, server, errors);
    await join(actor, 'Lyra');
    await expect.poll(() => inspect(actor, 'Lyra')).toEqual(afterBronze);
    expect((await request(actor, command)).data.duplicate).toBe(true);
    const missing = await request(actor, { ...command, id: `${command.id}-missing-tin` });
    expect(missing.type).toBe('DOWNTIME_COMMAND_REJECTED');
    expect(missing.data.reason).toBe('Missing Tin Ore: 0/1.');
    expect(snapshot(persisted(), 'Lyra')).toEqual(afterBronze);
    expect(errors).toEqual([]);
  } finally {
    await Promise.all([actorContext.close(), peerContext.close()]);
  }
});
