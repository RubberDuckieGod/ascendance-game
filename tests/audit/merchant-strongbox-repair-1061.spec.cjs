'use strict';

const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { once } = require('node:events');

const recipe = 'CR173';
const room = 'STRONGBOX1061';

const strongboxTest = test.extend({
  server: async ({}, use) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'asc-strongbox-repair-'));
    const port = await new Promise((resolve, reject) => {
      const listener = net.createServer().on('error', reject).listen(0, '127.0.0.1', () => {
        const port = listener.address().port;
        listener.close(() => resolve(port));
      });
    });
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
    if (dialog.type() === 'prompt') return dialog.accept('Strongbox checkpoint');
    if (dialog.type() === 'alert') errors.push(dialog.message());
    return dialog.dismiss();
  });
  await page.goto(server.url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.ascDowntime33622 && window.ascFirstVisit1061);
}

async function seed(page, { online = false, active = false, missingKey = false, workbench = true } = {}) {
  const save = await page.evaluate(({ online, active, missingKey, workbench }) => {
    const quest = active ? 'Q002' : 'Q025';
    init(quest, online ? ['Aldric', 'Lyra'] : ['Aldric']);
    g.campaign.instanceId32537 = 'strongbox-repair-audit';
    if (!ascMasterworksDowntimeCapability1061.activateFresh(g)) throw Error('The fixture did not activate Masterworks.');
    const site = structuredClone(active ? LOCS.find(location => location.id === 'L047') : g.tiles['0,0']);
    if (!active && site.id !== 'L088') throw Error('Q025 should start in Ironhaven.');
    Object.assign(site, { revealed: true, visited: true, revealResolved: true, enemies: [] });
    if (active) g.tiles['1,0'] = site;
    else g.tiles = { '0,0': site };
    g.tiles['0,0'].enemies = [];
    Object.assign(g.hero, { x: active ? 1 : 0, y: 0 });
    if (online) Object.assign(g.lyra, { x: 0, y: 0 });
    Object.assign(g.campaign.q002, {
      caravanRevealed: true, captainSpawned: true, captainDefeated: true, reinforcementCount: 3,
      strongboxKeyClaimed: true, strongboxOpened: false, resolved: !active,
    });
    g.gold = 50;
    g.lootDeck = active ? ['LT052', 'LT052'] : ['LT002', 'LT123', 'LT052', 'LT052'];
    g.lootDiscard = [];
    g.partyQuestItems = missingKey ? [] : ['LT119'];
    if (!active) {
      const victory = { event: 'WE001', quest: 'Q002', day: 1, outcome: 'Completed' };
      const outcome = { event: 'WE009', quest, day: 1, outcome: 'Completed' };
      Object.assign(g.campaign, {
        day: 2, downtime: true, lastQuestOutcome: outcome, history: [victory, outcome],
        afterQuestExplore32920: { active: false }, afterQuestExploreDismissed32920: { [quest]: true },
        serviceAccess: { L088: true }, professionMastery3280: { Artificing: 2 }, factionReputation3342: {},
        facilityChanges: workbench ? {} : { L088: { disabled: ['Workbench'] } },
      });
      g.campaign.questStatus[quest] = 'Completed';
      g.campaign.questStatus.Q002 = 'Completed';
      g.campaign.q002.wagons = [
        { id: 1, x: 0, y: 0, supply: 3, rescued: true, destroyed: false },
        { id: 2, x: 0, y: 0, supply: 3, rescued: true, destroyed: false },
      ];
      ascFirstVisit1061.campaignState(g).used.L088 = { hero: 'Aldric', quest, day: 1, declined: true };
      for (const hero of partyHeroes()) {
        addInventoryItem(hero, 'LT032', 'loot', 2);
        addInventoryItem(hero, 'LT038', 'loot', 2);
      }
    }
    if (active) {
      lobbySetMultiplayerControls('local', 'LOCAL-STRONGBOX', 'Aldric');
      lobbyClose();
      render();
    }
    const state = serializableGameState();
    state.adventureStarted32723 = state.game.adventureStarted32723 = true;
    return state;
  }, { online, active, missingKey, workbench });
  // Older victory settlement removed the physical Quest item but kept the earned-key marker.
  if (missingKey) save.game.partyQuestItems = save.game.partyQuestItems.filter(id => id !== 'LT119');
  return save;
}

async function importSave(page, file) {
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.ascDowntime33622 && window.ascFirstVisit1061);
  const selecting = page.waitForEvent('filechooser');
  await page.evaluate(() => {
    lobbySetMultiplayerControls('local', 'LOCAL-STRONGBOX', 'Aldric');
    lobbyLoadGame();
  });
  await (await selecting).setFiles(file);
  await expect(page.locator('#gameLobby')).toHaveClass(/\bhidden\b/);
}

async function exportSave(page, file) {
  const downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save Game', exact: true }).click();
  await (await downloading).saveAs(file);
}

async function join(page, hero) {
  await page.evaluate(({ room, hero }) => {
    lobbySetMultiplayerControls('remote', room, hero);
    mpFreshNewGame32529 = false;
    mpConnect();
  }, { room, hero });
  await page.waitForFunction(() => mpJoinReady && mpConnected() && document.body.dataset.ascAdventureActive === '1');
}

function contents(game, hero = 'Aldric') {
  const inventory = game.inventory[hero];
  const quantity = id => inventory.filter(item => item.kind === 'loot' && item.id === id)
    .reduce((sum, item) => sum + item.qty, 0);
  return {
    gold: game.gold,
    copper: quantity('LT032'),
    iron: quantity('LT038'),
    linen: quantity('LT052'),
    keys: game.partyQuestItems.filter(id => id === 'LT119').length,
    lootDeck: game.lootDeck,
    discard: game.lootDiscard,
    opened: game.campaign.q002.strongboxOpened === true,
    repaired: game.campaign.q002.strongboxRepaired1061 === true,
  };
}

const inspect = (page, hero = 'Aldric') => page.evaluate(([read, hero]) => (0, eval)(`(${read})`)(g, hero), [contents.toString(), hero]);

function afterRepair(before) {
  return {
    ...before, gold: before.gold - 15, copper: before.copper - 1, iron: before.iron - 1,
    linen: before.linen + 1, keys: 0, lootDeck: ['LT002', 'LT123', 'LT052', 'LT119'],
    discard: ['LT032', 'LT038'], opened: true, repaired: true,
  };
}

async function findRecipe(page, hero = 'Aldric') {
  await page.getByRole('button', { name: 'Downtime: Shop / Sell / Trade / Craft / Equipment', exact: true }).click();
  await page.locator('#invTabDowntime').click();
  const activity = page.locator(`[data-downtime-hero33622="${hero}"]`);
  if (!(await activity.textContent()).includes('Chosen: Craft')) {
    await activity.getByRole('button', { name: 'Craft', exact: true }).click();
    await expect(activity).toContainText('Chosen: Craft');
  }
  await page.locator('#invTabCrafting').click();
  await page.locator('#craftSearch').fill(recipe);
  const card = page.locator('#craftingList .craftRecipe').filter({ hasText: 'CR173 — Merchant Strongbox Repair' });
  await expect(card).toContainText('Tool: Workbench');
  return { card, button: card.getByRole('button', { name: 'Craft', exact: true }) };
}

strongboxTest('CR173 loads a legacy Q002 victory and repairs the unopened strongbox exactly once', async ({ page, server }) => {
  const errors = [];
  await open(page, server, errors);
  const legacy = await seed(page, { missingKey: true });
  expect(legacy.game.campaign).toMatchObject({ currentQuest: 'Q025', questStatus: { Q002: 'Completed' } });
  expect(legacy.game.campaign.q002).toMatchObject({ strongboxKeyClaimed: true, strongboxOpened: false });
  expect(legacy.game.partyQuestItems).not.toContain('LT119');
  const legacyFile = path.join(server.dir, 'legacy-victory.ascendance.json');
  fs.writeFileSync(legacyFile, JSON.stringify({ format: 'ascendance-save', saveFileVersion: 1, name: 'Legacy Q002 victory', state: legacy }));
  await importSave(page, legacyFile);
  const before = await inspect(page);
  expect(before).toMatchObject({ gold: 50, keys: 1, copper: 2, iron: 2, linen: 0, opened: false, repaired: false });
  const { card, button } = await findRecipe(page);
  await expect(card).toContainText('Copper Ore x1');
  await expect(card).toContainText('Refined Iron x1');
  await expect(button).toBeEnabled();
  await button.click();
  const repaired = afterRepair(before);
  await expect.poll(() => inspect(page)).toEqual(repaired);

  await page.locator('#inventoryOverlay').getByRole('button', { name: 'Close', exact: true }).click();
  const repairedFile = path.join(server.dir, 'repaired.ascendance.json');
  await exportSave(page, repairedFile);
  await importSave(page, repairedFile);
  expect(await inspect(page)).toEqual(repaired);
  const repeat = await findRecipe(page);
  await expect(repeat.card).toContainText(/already (?:open|repair)/i);
  await expect(repeat.button).toBeDisabled();
  expect(await inspect(page)).toEqual(repaired);
  expect(errors).toEqual([]);
});

strongboxTest('CR173 checks the actual Workbench before spending the earned key or materials', async ({ page, server }) => {
  const errors = [];
  await open(page, server, errors);
  const legacy = await seed(page, { workbench: false });
  const file = path.join(server.dir, 'disabled-workbench.ascendance.json');
  fs.writeFileSync(file, JSON.stringify(legacy));
  await importSave(page, file);
  const before = await inspect(page);
  const { card, button } = await findRecipe(page);
  expect(before.keys).toBe(1);
  await expect(card).toContainText(/Requires (?:an available )?Workbench/i);
  await expect(button).toBeDisabled();
  expect(await inspect(page)).toEqual(before);
  expect(errors).toEqual([]);
});

strongboxTest('CR173 shares one room repair and leaves no second claim after rejoin', async ({ browser, server }) => {
  const errors = [];
  const actorContext = await browser.newContext();
  const peerContext = await browser.newContext();
  try {
    let actor = await actorContext.newPage();
    const peer = await peerContext.newPage();
    await Promise.all([open(actor, server, errors), open(peer, server, errors)]);
    const save = await seed(actor, { online: true });
    const roomFile = path.join(server.dir, `${room}.json`);
    fs.writeFileSync(roomFile, JSON.stringify({ room, state: save }));
    await join(actor, 'Aldric');
    await join(peer, 'Lyra');
    const peerRecipe = await findRecipe(peer, 'Lyra');
    await expect(peerRecipe.button).toBeEnabled();
    const actorRecipe = await findRecipe(actor);
    const before = await inspect(actor);
    await expect(actorRecipe.button).toBeEnabled();
    await actorRecipe.button.click();
    const repaired = afterRepair(before);
    for (const client of [actor, peer]) await expect.poll(() => inspect(client)).toEqual(repaired);
    await expect.poll(() => contents(JSON.parse(fs.readFileSync(roomFile, 'utf8')).state.game)).toEqual(repaired);
    await expect(peerRecipe.card).toContainText(/already (?:open|repair)/i);
    await expect(peerRecipe.button).toBeDisabled();
    expect(await inspect(peer, 'Lyra')).toMatchObject({ copper: 2, iron: 2, linen: 0 });

    await actor.close();
    actor = await actorContext.newPage();
    await open(actor, server, errors);
    await join(actor, 'Aldric');
    expect(await inspect(actor)).toEqual(repaired);
    expect(errors).toEqual([]);
  } finally {
    await Promise.all([actorContext.close(), peerContext.close()]);
  }
});

strongboxTest('Active Q002 still opens the Merchant Strongbox at the Caravan for one Action using LT119', async ({ page, server }) => {
  const errors = [];
  await open(page, server, errors);
  await seed(page, { active: true });
  const before = await inspect(page);
  const actions = await page.evaluate(() => heroActionCount('Aldric'));
  expect(before).toMatchObject({ keys: 1, linen: 0, opened: false, repaired: false });
  const button = page.locator('#q002Strongbox');
  await expect(button).toBeEnabled();
  await button.click();
  const result = await inspect(page);
  expect(result).toEqual({
    ...before, keys: 0, linen: 1, lootDeck: ['LT052', 'LT119'], opened: true,
  });
  expect(await page.evaluate(() => heroActionCount('Aldric'))).toBe(actions - 1);
  await expect(button).toBeDisabled();
  expect(errors).toEqual([]);
});

strongboxTest('Winning Q002 with the strongbox unopened carries the earned key into Downtime', async ({ page, server }) => {
  const errors = [];
  await open(page, server, errors);
  await seed(page, { active: true });
  await page.evaluate(() => {
    g.partyQuestItems.push('LT123');
    g.campaign.q002.manifestClaimed = true;
    g.campaign.q002.wagons = [
      { id: 1, x: 0, y: 0, supply: 3, rescued: true, destroyed: false },
      { id: 2, x: 1, y: 0, supply: 3, rescued: false, destroyed: false },
    ];
    g.tiles['0,0'].edges.E = true;
    g.tiles['1,0'].edges.W = true;
    render();
  });

  const escort = page.locator('#q002MoveWagon');
  await expect(escort).toBeEnabled();
  await escort.click();
  await expect.poll(() => page.evaluate(() => g.campaign.questStatus.Q002)).toBe('Completed');
  await page.getByRole('button', { name: /Proceed to Downtime/i }).click();
  await expect.poll(() => page.evaluate(() => ({
    quest: g.campaign.questStatus.Q002,
    downtime: g.campaign.downtime,
    keys: g.partyQuestItems.filter(id => id === 'LT119').length,
    manifest: g.partyQuestItems.includes('LT123'),
    opened: g.campaign.q002.strongboxOpened,
  }))).toEqual({ quest: 'Completed', downtime: true, keys: 1, manifest: false, opened: false });
  expect(errors).toEqual([]);
});
