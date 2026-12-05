'use strict';

const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { once } = require('node:events');

const craftTest = test.extend({
  server: async ({}, use) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'asc-coal-arcane-forge-'));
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
      await use({ url });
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

async function seed(page, server, { completed = true, equipped = false, smelt = false, disabled = false } = {}) {
  await page.goto(server.url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.ascDowntime33622 && window.ascFirstVisitRuntime1061?.ready?.());
  await page.evaluate(({ completed, equipped, smelt, disabled }) => {
    init('Q025', ['Aldric']);
    g.campaign.instanceId32537 = 'coal-arcane-forge-audit';
    if (!ascMasterworksDowntimeCapability1061.activateFresh(g)) throw Error('The fixture did not activate Masterworks.');
    if (g.tiles['0,0'].id !== 'L088') throw Error('Q025 should start at Ironhaven.');
    const forge = structuredClone(LOCS.find(tile => tile.id === 'L089'));
    Object.assign(forge, { revealed: true, visited: true, revealResolved: true, enemies: [] });
    g.tiles['0,1'] = forge;
    g.hero = { x: 0, y: 1 };
    g.actions = 3;
    const outcome = { event: 'WE009', quest: 'Q025', day: 1, outcome: completed ? 'Completed' : 'Failed' };
    Object.assign(g.campaign, {
      day: 2, downtime: true, lastQuestOutcome: outcome, history: [outcome],
      afterQuestExplore32920: { active: false }, afterQuestExploreDismissed32920: { Q025: true },
      professionMastery3280: { Blacksmithing: 7 }, factionReputation3342: {},
    });
    g.campaign.questStatus.Q025 = completed ? 'Completed' : 'Available';
    if (disabled) g.campaign.facilityChanges = { L089: { disabled: ['Forge', 'Master Forge'] } };
    const visits = ascFirstVisit1061.campaignState(g).used;
    visits.L088 = { hero: 'Aldric', quest: 'Q025', day: 1, declined: true };
    if (!smelt) visits.L089 = { hero: 'Aldric', quest: 'Q025', day: 1, declined: true };
    g.gold = 300;
    g.lootDiscard = [];
    // The fixture starts with materials already carried into Downtime.
    const materials = smelt ? [['LT031', 2], ['LT034', 2]] : [['LT039', 1], ['LT065', 2], ['LT034', 2], ['LT049', 1]];
    for (const [id, count] of materials) {
      for (let copy = 0; copy < count; copy++) {
        const index = g.lootDeck.indexOf(id);
        if (index >= 0) g.lootDeck.splice(index, 1);
      }
      addInventoryItem('Aldric', id, 'loot', count);
    }
    if (!smelt) {
      const copies = g.equipmentDecks.Uncommon;
      const index = copies.indexOf('EQ054');
      if (index < 0) throw Error('Expected the Heavy Crossbow in the authored Equipment supply.');
      copies.splice(index, 1);
      if (equipped) g.equipped.Aldric.Weapon = 'EQ054';
      else addInventoryItem('Aldric', 'EQ054', 'equipment', 1);
    }
    lobbySetMultiplayerControls('local', 'LOCAL-COAL-ARCANE-FORGE', 'Aldric');
    lobbyClose();
    if (smelt && !ascFirstVisit1061.entry(g, '0,1', 'Aldric')) throw Error('Could not enter the First Smelt fixture.');
    render();
  }, { completed, equipped, smelt, disabled });
}

async function openCrossbowRecipe(page) {
  await page.getByRole('button', { name: 'Downtime: Shop / Sell / Trade / Craft / Equipment', exact: true }).click();
  await page.locator('#invTabDowntime').click();
  const activity = page.locator('[data-downtime-hero33622="Aldric"]');
  await activity.getByRole('button', { name: 'Craft', exact: true }).click();
  await expect(activity).toContainText('Chosen: Craft');
  await page.locator('#invTabCrafting').click();
  await page.locator('#craftSearch').fill('CR123');
  const card = page.locator('#craftingList .craftRecipe').filter({ hasText: 'CR123 — Explosive Crossbow' });
  await expect(card.locator('.craftMeta')).toContainText('Tier IV · Downtime · 210 Gold · Tool: Arcane Forge');
  await expect(card).toContainText('EQ054 Heavy Crossbow x1');
  for (const label of ['Steel Ingot x1', 'Arcane Resin x2', 'Coal x2']) await expect(card).toContainText(label);
  return { card, button: card.getByRole('button', { name: 'Craft', exact: true }), facility: page.locator('#craftLocation') };
}

const inspect = page => page.evaluate(() => {
  const inventory = g.inventory.Aldric;
  const ids = ['EQ054', 'LT039', 'LT065', 'LT034', 'LT049'];
  return {
    gold: g.gold, actions: g.actions, weapon: g.equipped.Aldric.Weapon,
    materials: Object.fromEntries(ids.map(id => [id, inventory.filter(row => row.id === id).reduce((sum, row) => sum + row.qty, 0)])),
    result: inventory.filter(row => row.id === 'EQ057').map(row => ({ id: row.id, kind: row.kind, qty: row.qty })),
    discard: g.lootDiscard, deck: g.lootDeck,
  };
});

craftTest('LT034 CR123 crafts at the real High Forge after Q025 and spends exactly 205 Gold', async ({ page, server }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await seed(page, server);
  const { card, button, facility } = await openCrossbowRecipe(page);
  await expect(facility).toContainText(/Current Location: High Forge · Facilities:.*Arcane Forge/);
  await expect(card).toContainText('1 eligible in Inventory');
  const before = await inspect(page);
  expect(before).toMatchObject({
    gold: 300, actions: 3, materials: { EQ054: 1, LT039: 1, LT065: 2, LT034: 2, LT049: 1 }, result: [], discard: [],
  });
  await expect(button).toBeEnabled();
  await button.click();
  await expect.poll(() => inspect(page)).toEqual({
    ...before, gold: 95, materials: { EQ054: 0, LT039: 0, LT065: 0, LT034: 0, LT049: 1 },
    result: [{ id: 'EQ057', kind: 'equipment', qty: 1 }],
    discard: ['LT039', 'LT065', 'LT065', 'LT034', 'LT034'],
  });
  await expect(button).toBeDisabled();
  expect(errors).toEqual([]);
});

craftTest('LT034 CR123 refuses the High Forge before Q025 and protects an equipped Heavy Crossbow', async ({ page, server }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await seed(page, server, { completed: false });
  const locked = await openCrossbowRecipe(page);
  const before = await inspect(page);
  expect(await page.evaluate(() => g.tiles[`${g.hero.x},${g.hero.y}`].id)).toBe('L089');
  await expect(locked.facility).not.toContainText('Arcane Forge');
  await expect(locked.card).toContainText('Requires Arcane Forge at a functioning High Forge after completing Q025.');
  await expect(locked.button).toBeDisabled();
  expect(await inspect(page)).toEqual(before);

  await seed(page, server, { equipped: true });
  const equipped = await openCrossbowRecipe(page);
  const protectedWeapon = await inspect(page);
  expect(protectedWeapon.weapon).toBe('EQ054');
  await expect(equipped.facility).toContainText('Arcane Forge');
  await expect(equipped.card).toContainText('0 eligible in Inventory');
  await expect(equipped.card).toContainText('Missing Heavy Crossbow: 0/1.');
  await expect(equipped.button).toBeDisabled();
  expect(await inspect(page)).toEqual(protectedWeapon);
  expect(errors).toEqual([]);
});

craftTest('LT034 High Forge First Smelt requires a functioning Forge service', async ({ page, server }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await seed(page, server, { smelt: true, disabled: true });
  const dialog = page.getByRole('dialog').filter({ hasText: 'The First Smelt' });
  const before = await inspect(page);
  expect(await page.evaluate(() => ({
    stock: g.lootDeck.filter(id => id === 'LT038').length,
    active: ascFirstVisitRuntime1061.offers().some(offer => offer.id === 'L089'),
  }))).toEqual({ stock: 4, active: false });
  await expect(page.locator('#firstVisitPanel1061')).toContainText('The First Smelt');
  await expect(page.locator('#firstVisitPanel1061').getByRole('button', { name: 'Resolve First Visit' })).toHaveCount(0);
  await expect(dialog).toHaveCount(0);
  expect(await inspect(page)).toEqual(before);

  await seed(page, server, { smelt: true });
  await dialog.getByRole('button', { name: 'Aldric — Choose a printed service', exact: true }).click();
  await dialog.getByRole('button', { name: 'Exchange Iron Ore and Coal for Refined Iron', exact: true }).click();
  await dialog.getByRole('button', { name: 'Confirm selection', exact: true }).click();
  await expect.poll(() => page.evaluate(() => ({
    used: ascFirstVisit1061.campaignUsed(g, 'L089'), gold: g.gold, actions: g.actions,
    iron: g.inventory.Aldric.find(row => row.id === 'LT031')?.qty,
    coal: g.inventory.Aldric.find(row => row.id === 'LT034')?.qty,
    refined: g.inventory.Aldric.find(row => row.id === 'LT038')?.qty,
    stock: g.lootDeck.filter(id => id === 'LT038').length,
  }))).toEqual({ used: true, gold: 300, actions: 3, iron: 1, coal: 1, refined: 1, stock: 3 });
  expect(errors).toEqual([]);
});
