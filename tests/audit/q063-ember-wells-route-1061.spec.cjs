'use strict';

const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { once } = require('node:events');

const routeTest = test.extend({
  server: async ({}, use) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'asc-q063-route-'));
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
    for (const stream of [child.stdout, child.stderr]) stream.on('data', data => { output = (output + data).slice(-15000); });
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

async function open(page, server, errors, answerPrompt = () => '1') {
  page.on('pageerror', error => errors.push(error.message));
  page.on('dialog', dialog => {
    if (dialog.type() === 'prompt') return dialog.accept(answerPrompt(dialog.message()));
    return dialog.dismiss();
  });
  await page.goto(server.url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.ascLocationQuestRules33627 && window.ascEncounterDeck33624 &&
    window.ascQuestTransition33626?.ready?.());
}

async function seed(page, legacy = false) {
  return page.evaluate(legacy => {
    init('Q063', ['Aldric']);
    if (g.tiles['0,0'].id !== 'L214') throw Error('Expected the authored Whispering Dunes start.');
    const encounters = ['EN091', 'EN102'].map(id => ({ ...structuredClone(ENCS.find(card => card.id === id)), fixedSeverity: 3 }));
    g.encDeck = encounters;
    g.encDiscard = [];
    g.campaign.activeEvent = 'WE021';
    g.campaign.instanceId32537 = 'q063-route-audit';
    if (legacy) {
      g.round = 7;
      g.actions = 3;
      g.gold = 47;
      g.hp = 7;
    }
    lobbySetMultiplayerControls('local', 'LOCAL-Q063-ROUTE', 'Aldric');
    lobbyClose();
    render();
    const state = serializableGameState();
    state.adventureStarted32723 = state.game.adventureStarted32723 = true;
    // A pre-fix save never contained Scorched Road in its Q063 Exploration deck.
    if (legacy) state.game.pool = state.game.pool.filter(tile => tile.id !== 'L208');
    return state;
  }, legacy);
}

function snapshot(game) {
  return {
    round: game.round, gold: game.gold, hp: game.hp, actions: game.actions,
    hero: { x: game.hero.x, y: game.hero.y },
    quest: game.campaign.currentQuest, event: game.campaign.activeEvent, downtime: game.campaign.downtime,
    tiles: Object.fromEntries(Object.entries(game.tiles).map(([key, tile]) => [key, { id: tile.id, visited: tile.visited }])),
    pool: game.pool.map(tile => tile.id),
    encounterDeck: game.encDeck.map(card => card.id),
  };
}

const inspect = page => page.evaluate(read => (0, eval)(`(${read})`)(g), snapshot.toString());

async function importLegacyFile(page, server, state) {
  const file = path.join(server.dir, 'old-q063.ascendance.json');
  fs.writeFileSync(file, JSON.stringify({
    format: 'ascendance-save', saveFileVersion: 1, appVersion: '3.25.0', name: 'Whispering Dunes checkpoint', state,
  }));
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.ascLocationQuestRules33627 && window.ascQuestTransition33626?.ready?.());
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.evaluate(() => {
      lobbySetMultiplayerControls('local', 'LOCAL-Q063-ROUTE', 'Aldric');
      lobbyLoadGame();
    }),
  ]);
  await chooser.setFiles(file);
  await expect(page.locator('#gameLobby')).toHaveClass(/\bhidden\b/);
}

async function drawAndPlace(page, id, name, rotation, target) {
  const explore = page.locator('#explore');
  await expect(explore).toBeEnabled();
  const before = await page.evaluate(() => heroActionCount('Aldric'));
  await explore.click();
  await page.waitForFunction(id => pLoc?.id === id, id);
  await expect(page.locator('#locName')).toHaveText(`${id} — ${name}`);
  expect(await page.evaluate(() => heroActionCount('Aldric'))).toBe(before - 1);
  await page.locator('#placements').getByRole('button', { name: `Place E · rotate ${rotation}°`, exact: true }).click();
  await page.waitForFunction(({ id, target }) => !pLoc && g.tiles[target]?.id === id, { id, target });
}

async function enterAndResolve(page, target, id, encounter) {
  await page.locator(`.tile[data-key="${target}"] .tname`).click();
  await page.waitForFunction(({ target, id }) => {
    const position = heroPos('Aldric');
    return `${position.x},${position.y}` === target && pEnc?.card?.id === id;
  }, { target, id });
  await expect(page.locator('#encName')).toHaveText(encounter);
  await page.locator('#resolveEnc').click();
  await page.waitForFunction(({ target, id }) => !pEnc && g.tiles[target].visited && g.encDiscard.some(card => card.id === id), { target, id });
}

async function declineFirstVisit(page, name) {
  const dialog = page.getByRole('dialog').filter({ hasText: name });
  await dialog.getByRole('button', { name: /^(Decline this feature|No eligible option — continue)$/ }).click();
  await expect(dialog).toHaveCount(0);
}

async function followRoute(page) {
  const start = await inspect(page);
  expect(start.tiles).toEqual({ '0,0': { id: 'L214', visited: true } });
  const initial = await page.evaluate(() => ({
    wellsPlacements: legal(g.pool.find(tile => tile.id === 'L211'), heroPos('Aldric')).length,
    tombRevealed: Object.values(g.tiles).some(tile => tile.id === 'L215'),
  }));
  expect(initial).toEqual({ wellsPlacements: 0, tombRevealed: false });
  // Keep every card in the pool, choosing a deterministic shuffle for the two draws.
  await page.evaluate(() => {
    const picks = ['L208', 'L211'];
    g.pool = [...picks.map(id => g.pool.find(tile => tile.id === id)), ...g.pool.filter(tile => !picks.includes(tile.id))];
    render();
  });
  await drawAndPlace(page, 'L208', 'Scorched Road', 90, '1,0');
  expect((await inspect(page)).hero).toEqual({ x: 0, y: 0 });
  await enterAndResolve(page, '1,0', 'EN091', 'Heat Mirage');
  await declineFirstVisit(page, 'Shade Stop');
  await drawAndPlace(page, 'L211', 'Ember Wells', 0, '2,0');
  await page.waitForFunction(round => g.round > round && g.phase === 'Hero Phase', start.round);
  await enterAndResolve(page, '2,0', 'EN102', 'First Dawn Ray');
  await declineFirstVisit(page, 'Mineral Wash');

  const end = await inspect(page);
  expect(end).toMatchObject({
    hero: { x: 2, y: 0 }, quest: 'Q063', event: 'WE021', downtime: false,
    tiles: { '0,0': { id: 'L214', visited: true }, '1,0': { id: 'L208', visited: true }, '2,0': { id: 'L211', visited: true } },
    pool: expect.arrayContaining(['L210', 'L215', 'L216']),
  });
  expect(end.pool).toHaveLength(3);
  expect(Object.keys(end.tiles)).toHaveLength(3);
}

routeTest('Q063 ordinary Explore connects Whispering Dunes to Ember Wells through Scorched Road', async ({ page, server }) => {
  const errors = [];
  await open(page, server, errors);
  await seed(page);
  const fresh = await inspect(page);
  expect([...fresh.pool].sort()).toEqual(['L208', 'L210', 'L211', 'L215', 'L216']);
  await followRoute(page);
  expect(errors).toEqual([]);
});

routeTest('Q063 imports a pre-fix ongoing save and restores one usable Scorched Road', async ({ page, server }) => {
  const errors = [];
  await open(page, server, errors);
  const saved = await seed(page, true);
  const before = snapshot(saved.game);
  expect([...before.pool].sort()).toEqual(['L210', 'L211', 'L215', 'L216']);
  expect(before).toMatchObject({ round: 7, gold: 47, hp: 7, actions: 3, quest: 'Q063' });
  await importLegacyFile(page, server, saved);
  const restored = await inspect(page);
  expect(restored.pool.filter(id => id === 'L208')).toEqual(['L208']);
  expect({ ...restored, pool: restored.pool.filter(id => id !== 'L208') }).toEqual(before);
  await followRoute(page);
  expect(errors).toEqual([]);
});

routeTest('EQ142 native Oasis Echo restores an ally without spending the exploring Hero’s Pilgrim Symbol', async ({ page, server }) => {
  const errors = [];
  await open(page, server, errors);
  await page.evaluate(() => {
    init('Q065', ['Aldric', 'Rowan']);
    lobbySetMultiplayerControls('local', 'LOCAL-Q065-OASIS', 'Aldric');
    lobbyClose();
    g.campaign.activeEvent = 'WE022';
    g.campaign.c6Sunfall = 2;
    g.encDeck = [{...ENCS.find(card => card.id === 'EN096'), fixedSeverity: 1}];
    g.encDiscard = [];
    runtimeHeroState('Rowan').hp = 5;
    ensureLootState();
    const stock = g.equipmentDecks.Common;
    const index = stock.indexOf('EQ142');
    if (index < 0) throw Error('Expected the physical Pilgrim’s Holy Symbol.');
    stock.splice(index, 1);
    addInventoryItem('Aldric', 'EQ142', 'equipment', 1);
    equipInventoryItem('Aldric', 'equipment:EQ142');
    if (!g.equipped.Aldric.Accessory.includes('EQ142')) throw Error('Aldric could not equip the Holy Symbol.');
    if (g.tiles['0,0'].id !== 'L218') throw Error('Expected the authored Moonwell Ruins start.');
    render();
  });
  const firstVisit = page.locator('#firstVisitDialog1061[data-first-visit-feature1061="L218"]');
  if (await firstVisit.isVisible()) await firstVisit.getByRole('button', { name: /Decline this feature|No eligible option/ }).click();
  await page.evaluate(() => startEncounter('Travel', { x: 0, y: 0, hero: 'Aldric' }));
  await page.waitForFunction(() => pEnc?.card?.id === 'EN096');
  await page.locator('#resolveEnc').click();
  await page.getByRole('dialog', { name: 'Oasis Echo' }).getByRole('button', { name: 'Rowan', exact: true }).click();
  await page.waitForFunction(() => !pEnc && g.encDiscard.some(card => card.id === 'EN096'));
  const actual = await page.evaluate(() => ({
    hp: runtimeHeroState('Rowan').hp,
    protection: runtimeHeroState('Rowan').equipmentLoot33612?.steadfastPrayerRound ?? null,
    spent: g.equipmentLoot33612?.['eq142:round'] ?? null,
  }));
  expect(actual).toEqual({hp: 7, protection: null, spent: null});
  expect(errors).toEqual([]);
});
