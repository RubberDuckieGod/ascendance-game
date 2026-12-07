'use strict';

const { test, expect } = require('@playwright/test');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');

const caveTest = test.extend({
  server: async ({}, use) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'asc-q009-cave-browser-'));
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

async function prepareCavernCheckpoint(page, pending) {
  return page.evaluate(pending => {
    init('Q009', ['Aldric']);
    g.campaign.activeEvent = 'WE003';
    g.campaign.instanceId32537 = 'q009-cavern-checkpoint';
    const entrance = g.pool.find(tile => tile.id === 'L012');
    const cavern = g.pool.find(tile => tile.id === 'L026');
    // Start at a prepared mid-quest checkpoint with the printed Cavern already revealed.
    g.tiles['1,0'] = Object.assign(cavern, { visited: true, revealed: true, revealResolved: true });
    g.hero = { x: 1, y: 0 };
    g.pool = [entrance, ...g.pool.filter(tile => tile !== entrance && tile !== cavern)];
    g.adventureStarted32723 = true;
    lobbySetMultiplayerControls('local', 'LOCAL-Q009-CAVE', 'Aldric');
    lobbyClose();
    render();
    if (!pending) return null;
    const state = serializableGameState();
    state.version = '3.14.3';
    state.adventureStarted32723 = true;
    state.game.actions = 2;
    state.game.pendingExploreHero3257 = 'Aldric';
    state.game.pool.shift();
    state.pending.explorationPlacement1061 = { hero: 'Aldric', tile: entrance, skipped: [] };
    return state;
  }, pending);
}

async function placeEntrance(page) {
  await expect(page.locator('#locName')).toHaveText('L012 — Cave Entrance');
  await expect(page.locator('#placeInfo')).toContainText('One open connection must lead to a Cave, Mine, or Underground Location.');
  await page.locator('#placements').getByRole('button', { name: 'Place E · rotate 0°', exact: true }).click();
  await page.waitForFunction(() => !pLoc && g.tiles['2,0']?.id === 'L012');
  expect(await page.evaluate(() => ({
    hero: heroPos('Aldric'), actions: heroActionCount('Aldric'), edges: g.tiles['2,0'].edges,
    entranceCopies: [...Object.values(g.tiles), ...g.pool].filter(tile => tile.id === 'L012').length,
  }))).toEqual({ hero: { x: 1, y: 0 }, actions: 2, edges: { N: 1, E: 0, S: 0, W: 1 }, entranceCopies: 1 });
}

caveTest('Q009 solo Explore places the authored Cave Entrance from a revealed Crystal Cavern', async ({ page, server }) => {
  await open(page, server);
  await prepareCavernCheckpoint(page, false);
  const explore = page.locator('#explore');
  await expect(explore).toBeEnabled();
  await explore.click();
  expect(await page.evaluate(() => heroActionCount('Aldric'))).toBe(2);
  await placeEntrance(page);
});

caveTest('Q009 Cave Entrance can leave its other printed edge open for a future underground Location', async ({ page, server }) => {
  page.on('dialog', dialog => dialog.accept());
  await open(page, server);
  await page.evaluate(() => {
    init('Q009', ['Aldric']);
    g.campaign.activeEvent = 'WE003';
    g.campaign.instanceId32537 = 'q009-cave-reservation';
    const pass = g.pool.find(tile => tile.id === 'L009');
    const entrance = g.pool.find(tile => tile.id === 'L012');
    g.tiles['1,0'] = Object.assign(pass, { edges: rot(pass.edges, 1), visited: true, revealResolved: true });
    g.hero = { x: 1, y: 0 };
    g.pool = [entrance, ...g.pool.filter(tile => tile !== entrance && tile !== pass)];
    g.adventureStarted32723 = true;
    lobbySetMultiplayerControls('local', 'LOCAL-Q009-CAVE-EXIT', 'Aldric');
    lobbyClose();
    render();
  });
  await page.locator('#explore').click();
  await placeEntrance(page);
  expect(await page.evaluate(() => ({
    vacant: !g.tiles['2,-1'],
    futureCavern: legal(g.pool.find(tile => tile.id === 'L026'), { x: 2, y: 0 })
      .some(option => option.dir === 'N' && option.edges.S === 1),
    stillInPool: g.pool.filter(tile => tile.id === 'L026').length,
  }))).toEqual({ vacant: true, futureCavern: true, stillInPool: 1 });
});

caveTest('Q009 solo imports an old pending Cave Entrance with the printed connection text', async ({ page, server }) => {
  await open(page, server);
  const state = await prepareCavernCheckpoint(page, true);
  const file = path.join(server.dir, 'old-q009-pending.ascendance.json');
  fs.writeFileSync(file, JSON.stringify({
    format: 'ascendance-save', saveFileVersion: 1, appVersion: '3.14.3', name: 'Pending Cave Entrance', state,
  }));
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.ascLocationQuestRules33627 && window.ascQuestTransition33626?.ready?.());
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.evaluate(() => {
      lobbySetMultiplayerControls('local', 'LOCAL-Q009-CAVE', 'Aldric');
      lobbyLoadGame();
    }),
  ]);
  await chooser.setFiles(file);
  await expect(page.locator('#gameLobby')).toHaveClass(/\bhidden\b/);
  await placeEntrance(page);
});

caveTest('Q009 starts at Stonebrook and opens a paid route through Rocky Pass to Crystal Cavern', async ({ page, server }) => {
  page.on('dialog', dialog => dialog.accept());
  await open(page, server);
  await page.evaluate(() => {
    init('Q007', ['Aldric']);
    Object.assign(g.campaign, {
      currentQuest: 'Q007', activeEvent: 'WE003', instanceId32537: 'q009-fresh-route',
      day: 1, questStatus: { Q007: 'Completed', Q008: 'Available', Q009: 'Available' }, downtime: true,
    });
    g.adventureStarted32723 = true;
    lobbySetMultiplayerControls('local', 'LOCAL-Q009-ROUTE', 'Aldric');
    lobbyClose();
    render();
  });
  await page.locator('#questTransition').getByRole('button', { name: /^Begin Q009/ }).click();
  await page.locator('#questNarrativeBegin3341').click();
  await page.waitForFunction(() => g.campaign.currentQuest === 'Q009' && !g.campaign.downtime);
  expect(await page.evaluate(() => ({
    origin: g.tiles['0,0'].id, connections: g.tiles['0,0'].can,
    pool: g.pool.map(tile => tile.id).sort(),
    legal: g.pool.filter(tile => legal(tile, heroPos('Aldric')).length).map(tile => tile.id),
  }))).toEqual({
    origin: 'L000', connections: ['Forest', 'Road', 'River', 'Meadow'],
    pool: ['L009', 'L012', 'L018', 'L023', 'L026', 'L028', 'L029', 'L031', 'L033', 'L034'], legal: ['L009'],
  });
  const explore = page.locator('#explore');
  await explore.click();
  await expect(page.locator('#locName')).toHaveText('L009 — Rocky Pass');
  await page.locator('#placements').getByRole('button', { name: 'Place E · rotate 90°', exact: true }).click();
  await page.getByRole('dialog', { name: 'Loose Stones', exact: true }).getByRole('button', { name: 'Suffer 1 Damage', exact: true }).click();
  await page.waitForFunction(() => !pLoc && g.tiles['1,0']?.id === 'L009' && g.tiles['1,0'].revealResolved);
  expect(await page.evaluate(() => ({ edges: g.tiles['1,0'].edges, actions: heroActionCount('Aldric') })))
    .toEqual({ edges: { N: 0, E: 1, S: 0, W: 1 }, actions: 2 });

  // Prioritize one existing physical Cavern and one printed noncombat Encounter for the route proof.
  await page.evaluate(() => {
    const card = g.encDeck.find(card => card.id === 'EN028');
    const cavern = g.pool.find(tile => tile.id === 'L026');
    g.encDeck = [card, ...g.encDeck.filter(other => other !== card)];
    g.searchDeck = [{ ...SEARCH.find(row => row.id === 'SD044'), uid: 'rocky-pass-q009-lucky-break' }];
    g.pool = [cavern, ...g.pool.filter(tile => tile !== cavern)];
    g.forceNextEncounterSeverity320 = 1;
  });
  await page.locator('.tile[data-key="1,0"] .tname').click();
  await page.waitForFunction(() => heroPos('Aldric').x === 1 && pEnc?.card?.id === 'EN028');
  await page.locator('#resolveEnc').click();
  await page.waitForFunction(() => !pEnc && g.tiles['1,0'].visited);
  await page.waitForFunction(() => pSearch?.card?.uid === 'rocky-pass-q009-lucky-break' && pSearch.consumeSearch === false);
  await page.locator('#resolveSearch').click();
  await page.waitForFunction(() => !pSearch);
  expect(await page.evaluate(() => g.tiles['1,0'].searchCount || 0)).toBe(0);
  await page.locator('#firstVisitDialog1061').getByRole('button', { name: 'Decline this feature' }).click();
  await explore.click();
  await expect(page.locator('#locName')).toHaveText('L026 — Crystal Cavern');
  await page.locator('#placements').getByRole('button', { name: 'Place E · rotate 0°', exact: true }).click();
  await page.waitForFunction(() => !pLoc && g.tiles['2,0']?.id === 'L026');
  expect(await page.evaluate(() => g.tiles['2,0'].edges)).toEqual({ N: 1, E: 1, S: 1, W: 1 });
});

caveTest('Q006 explores from Stonebrook through the War Camp to Prison Pens in a fresh game', async ({ page, server }) => {
  await open(page, server);
  const starting = await page.evaluate(() => {
    init('Q006', ['Aldric']);
    const route = ['L010', 'L019', 'L023'].map(id => g.pool.find(tile => tile.id === id));
    const pens = route[2];
    // Pick a reproducible order from the actual quest pool and omit unrelated random encounters.
    g.pool = [...route, ...g.pool.filter(tile => !route.includes(tile))];
    g.encDeck = [];
    g.encDiscard = [];
    lobbySetMultiplayerControls('local', 'LOCAL-Q006-DIRECT-PENS', 'Aldric');
    lobbyClose();
    render();
    return { round: g.round, pool: g.pool.map(tile => tile.id), routeFromTown: legal(pens, g.hero).length };
  });
  expect(starting.routeFromTown).toBe(0);
  expect(starting.pool.slice(0, 3)).toEqual(['L010', 'L019', 'L023']);
  expect(starting.pool).toContain('L020');
  const explore = async (x, name, id) => {
    const actions = await page.evaluate(() => heroActionCount('Aldric'));
    await page.locator('#explore').click();
    await expect(page.locator('#locName')).toHaveText(`${id} — ${name}`);
    expect(await page.evaluate(() => heroActionCount('Aldric'))).toBe(actions - 1);
    await page.locator('#placements').getByRole('button', { name: 'Place E · rotate 0°', exact: true }).click();
    await page.waitForFunction(({ x, id }) => !pLoc && g.tiles[`${x},0`]?.id === id, { x, id });
  };
  const enter = async (x, id) => {
    await page.locator(`.tile[data-key="${x},0"] .tname`).click();
    await page.waitForFunction(x => heroPos('Aldric').x === x && !pEnc && !pSearch, x);
    const firstVisit = page.locator(`#firstVisitDialog1061[data-first-visit-feature1061="${id}"]`);
    await firstVisit.getByRole('button', { name: /Decline this feature|No eligible option — continue/ }).click();
    await expect(firstVisit).toBeHidden();
  };
  await explore(1, 'Goblin Encampment', 'L010');
  await enter(1, 'L010');
  await explore(2, 'Goblin War Camp', 'L019');
  if (await page.evaluate(round => g.round === round && g.phase === 'Hero Phase', starting.round)) {
    await page.locator('#pass32521').click();
  }
  await page.waitForFunction(round => g.round > round && g.phase === 'Hero Phase', starting.round);
  await enter(2, 'L019');
  await explore(3, 'Prison Pens', 'L023');
  expect(await page.evaluate(() => ({
    hero: heroPos('Aldric'), board: Object.values(g.tiles).map(tile => tile.id),
    pensCopies: [...Object.values(g.tiles), ...g.pool].filter(tile => tile.id === 'L023').length,
    captive: g.campaign.genericQuest.counters.captive, gateStillInPool: g.pool.some(tile => tile.id === 'L020'),
    defenders: g.tiles['3,0'].enemies.map(enemy => enemy.workbookId ?? enemy.enemyId).sort(),
  }))).toEqual({
    hero: { x: 2, y: 0 }, board: ['L000', 'L010', 'L019', 'L023'],
    pensCopies: 1, captive: 6, gateStillInPool: true, defenders: ['E001', 'E002', 'E006'],
  });
});

caveTest('Q009 reveals Prison Pens from Goblin Mines, frees Roland for one Action and completes at Stonebrook', async ({ page, server }) => {
  await open(page, server);
  await page.evaluate(() => {
    init('Q009', ['Aldric', 'Lyra']);
    Object.assign(g.campaign, {
      currentQuest: 'Q009', activeEvent: 'WE003', instanceId32537: 'q009-prison-rescue',
      questStatus: { Q009: 'Available' }, downtime: false,
    });
    g.adventureStarted32723 = true;
    // Prepared approach reached the mine by the actual two rotated connectors.
    for (const [x, id, turns] of [[1, 'L009', 1], [2, 'L026', 0], [3, 'L031', 1]]) {
      const tile = g.pool.find(tile => tile.id === id);
      g.tiles[`${x},0`] = Object.assign(tile, { edges: rot(tile.edges, turns), visited: true, revealResolved: true });
      g.pool = g.pool.filter(card => card !== tile);
    }
    const prison = g.pool.find(tile => tile.id === 'L023');
    g.pool = [prison, ...g.pool.filter(card => card !== prison)];
    g.hero = { x: 3, y: 0 };
    lobbySetMultiplayerControls('local', 'LOCAL-Q009-RESCUE', 'Aldric');
    lobbyClose();
    render();
  });
  await page.locator('#explore').click();
  await expect(page.locator('#locName')).toHaveText('L023 — Prison Pens');
  await page.locator('#placements').getByRole('button', { name: 'Place E · rotate 0°', exact: true }).click();
  await page.waitForFunction(() => !pLoc && g.tiles['4,0']?.id === 'L023');
  const inspectPrison = () => page.evaluate(() => {
    const { flags, counters } = g.campaign.genericQuest;
    return {
      captive: flags.roland, freed: flags.rolandFreed, rescuer: flags.rolandHero || null,
      execution: counters.execution, health: counters.rolandHp,
      enemies: g.tiles['4,0'].enemies.map(enemy => enemy.enemyId || enemy.workbookId || enemy.id).sort(),
      actions: heroActionCount('Aldric'),
    };
  });
  expect(await inspectPrison()).toEqual({
    captive: true, freed: false, rescuer: null, execution: 5, health: 5,
    enemies: ['E001', 'E001', 'E002', 'E006'], actions: 2,
  });
  await expect(page.locator('#questObjectiveStatus')).toContainText('Execution Track: 5/5');
  await page.locator('.tile[data-key="4,0"] .tname').click();
  await page.waitForFunction(() => heroPos('Aldric').x === 4);
  const rescue = page.locator('#questObjectiveStatus').getByRole('button', { name: 'Quest Interaction · 1 Action' });
  await rescue.click();
  await expect.poll(inspectPrison).toEqual({
    captive: true, freed: true, rescuer: 'Aldric', execution: 5, health: 5,
    enemies: ['E001', 'E001', 'E001', 'E002', 'E002', 'E006', 'E011'], actions: 0,
  });
  await expect(page.locator('#questObjectiveStatus')).toContainText('Roland: Freed');
  await expect(page.locator('#questObjectiveStatus')).not.toContainText('Execution Track:');
  const gold = await page.evaluate(() => {
    // Prepare the final escort step after combat, retaining the actual Rescue result and board.
    g.tiles['4,0'].enemies = [];
    g.hero = { x: 1, y: 0 };
    g.actions = 3;
    render();
    return g.gold;
  });
  const stonebrook = page.locator('.tile[data-key="0,0"] .tname');
  await stonebrook.click(); // Pay Rocky Pass's first, preparatory Difficult Terrain Move Action.
  await stonebrook.click();
  await page.waitForFunction(() => heroPos('Aldric').x === 0);
  await page.evaluate(() => endTurn());
  await page.waitForFunction(() => g.campaign.questStatus.Q009 === 'Completed');
  expect(await page.evaluate(() => ({ x: heroPos('Aldric').x, gold: g.gold }))).toEqual({ x: 0, gold: gold + 100 });
});
