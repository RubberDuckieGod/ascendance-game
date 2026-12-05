'use strict';

const { test, expect } = require('@playwright/test');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');

const relicTest = test.extend({
  server: async ({}, use) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'asc-exploration-relics-browser-'));
    const listener = net.createServer().listen(0, '127.0.0.1');
    await once(listener, 'listening');
    const url = `http://127.0.0.1:${listener.address().port}/`;
    await new Promise(resolve => listener.close(resolve));
    const child = spawn(process.execPath, ['server.js'], {
      cwd: path.resolve(__dirname, '../..'),
      env: { ...process.env, PORT: new URL(url).port, ASCENDANCE_DATA_DIR: dir },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let output = '';
    for (const stream of [child.stdout, child.stderr]) stream.on('data', data => { output = (output + data).slice(-6000); });
    try {
      await expect.poll(async () => {
        if (child.exitCode !== null) throw Error(output);
        try { return (await fetch(`${url}health`)).ok; } catch { return false; }
      }, { timeout: 10000 }).toBe(true);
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

async function open(page, server) {
  await page.goto(server.url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.ascLocationQuestRules33627 && window.ascQuestTransition33626?.ready?.());
}

async function acquireAtAncientRuins(page, id) {
  await page.evaluate(id => {
    init('Q003', ['Aldric']);
    g.campaign.instanceId32537 = 'relic-source-' + id;
    // Prepared prior reveals, using only actual Q003 cards and runtime legal rotations.
    for (const [x, card] of [[1, 'L003'], [2, 'L005']]) {
      const tile = g.pool.find(tile => tile.id === card);
      const option = legal(tile, { x: x - 1, y: 0 }).find(option => option.dir === 'E');
      if (!option) throw Error('Expected Woodland Clearing to provide the actual runtime approach to Ancient Ruins.');
      g.tiles[x + ',0'] = { ...tile, edges: option.edges, enemies: [], visited: true, revealResolved: true, revealingHero33627: 'Aldric' };
      g.pool = g.pool.filter(entry => entry !== tile);
    }
    const hidden = SEARCH.find(card => card.id === 'SD001');
    g.hero = { x: 2, y: 0 };
    g.searchDeck = [hidden];
    g.lootDeck = [id];
    g.lootDiscard = [];
    g.inventory.Aldric = [];
    g.gold = 37;
    g.actions = 3;
    const first = g.pool.find(tile => tile.id === 'L001');
    g.pool = [first, ...g.pool.filter(tile => tile !== first)];
    g.adventureStarted32723 = true;
    lobbySetMultiplayerControls('local', 'LOCAL-RELIC-EVIDENCE', 'Aldric');
    lobbyClose();
    render();
  }, id);
  await page.locator('#search').click();
  await expect(page.locator('#searchName')).toHaveText('Hidden Cache');
  await page.locator('#resolveSearch').click();
  await page.waitForFunction(id => !pSearch && g.inventory.Aldric.some(item => item.id === id && item.qty === 1), id);
  expect(await page.evaluate(() => ({ pool: g.lootDeck, searched: g.tiles['2,0'].searchCount })))
    .toEqual({ pool: [], searched: 1 });
}

async function exploreAndPlace(page) {
  await expect(page.locator('#explore')).toBeEnabled();
  await page.locator('#explore').click();
  await page.waitForFunction(() => !!pLoc);
  await page.locator('#placements button').first().click();
  await page.waitForFunction(() => !pLoc);
}

relicTest('the earned Cartographer’s Journal pays 10 Gold only on the next Scenario’s first actual reveal', async ({ page, server }) => {
  page.on('dialog', dialog => dialog.dismiss());
  await open(page, server);
  await acquireAtAncientRuins(page, 'LT138');
  await exploreAndPlace(page);
  expect(await page.evaluate(() => g.gold)).toBe(37);
  await page.evaluate(() => {
    Object.assign(g.campaign, {
      activeEvent: 'WE002', currentQuest: 'Q005', day: 1, downtime: true,
      lastQuestOutcome: { quest: 'Q005', event: 'WE002', day: 1, outcome: 'Completed' },
      questStatus: { Q004: 'Available', Q005: 'Completed', Q006: 'Available' },
    });
    render();
  });
  await page.locator('#questTransition').getByRole('button', { name: /^Proceed to Downtime/ }).click();
  await page.locator('#questTransition').getByRole('button', { name: /^Begin Q004/ }).click();
  await page.locator('#questNarrativeBegin3341').click();
  await page.waitForFunction(() => g.campaign.currentQuest === 'Q004' && !g.campaign.downtime);
  await page.evaluate(() => {
    // Both printed Locations connect to the Q004 start and neither has an independent Gold award.
    const next = ['L001', 'L002'].map(id => g.pool.find(tile => tile.id === id));
    if (next.some(tile => !tile)) throw Error('Missing ordinary Q004 Forest Locations.');
    g.pool = [...next, ...g.pool.filter(tile => !next.includes(tile))];
  });
  const before = await page.evaluate(() => ({ gold: g.gold, journal: g.inventory.Aldric.find(item => item.id === 'LT138').qty }));
  expect(before.journal).toBe(1);
  await exploreAndPlace(page);
  expect(await page.evaluate(() => g.gold)).toBe(before.gold + 10);
  await exploreAndPlace(page);
  expect(await page.evaluate(() => g.gold)).toBe(before.gold + 10);
});

relicTest('the earned Tome of Forgotten Lore reloads its optional peek and moves only the shown top Location', async ({ page, server }) => {
  page.on('dialog', dialog => dialog.dismiss());
  await open(page, server);
  await acquireAtAncientRuins(page, 'LT145');
  await exploreAndPlace(page);
  const dialog = page.locator('#tomeOfForgottenLore1061');
  await expect(dialog).toBeVisible();
  const before = await page.evaluate(() => ({pool: g.pool.map(tile => tile.id), top:g.pool[0].name, actions: g.actions, save:buildSaveFile('Tome after Explore')}));
  expect(before.actions).toBe(1);
  const file = path.join(server.dir, 'tome-pending.ascendance.json');
  fs.writeFileSync(file, JSON.stringify(before.save));
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.ascLocationQuestRules33627 && window.ascQuestTransition33626?.ready?.());
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.evaluate(() => {
      lobbySetMultiplayerControls('local', 'LOCAL-RELIC-EVIDENCE', 'Aldric');
      lobbyLoadGame();
    }),
  ]);
  await chooser.setFiles(file);
  await expect(dialog).toBeVisible();
  await expect(dialog).not.toContainText(before.top);
  await dialog.getByRole('button', { name: 'Look at top Location' }).click();
  await expect(dialog).toContainText(before.top);
  await dialog.getByRole('button', { name: 'Move to bottom' }).click();
  await expect(dialog).toBeHidden();
  expect(await page.evaluate(() => ({ pool: g.pool.map(tile => tile.id), actions: g.actions })))
    .toEqual({ pool: [...before.pool.slice(1), before.pool[0]], actions: before.actions });
});
