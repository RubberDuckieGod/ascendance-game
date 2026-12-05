'use strict';

const { test, expect } = require('@playwright/test');
const { spawn } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const { once } = require('node:events');
const { mkdtempSync, readFileSync, rmSync, writeFileSync } = require('node:fs');
const net = require('node:net');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');

let server;
test.beforeAll(async () => {
  const listener = net.createServer().listen(0, '127.0.0.1');
  await once(listener, 'listening');
  const { port } = listener.address();
  await new Promise(done => listener.close(done));
  const directory = mkdtempSync(join(tmpdir(), 'asc-consecrated-rosary-'));
  const url = `http://127.0.0.1:${port}/`;
  const child = spawn(process.execPath, ['server.js'], {
    cwd: resolve(__dirname, '../..'), env: { ...process.env, PORT: String(port), ASCENDANCE_DATA_DIR: directory },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let logs = '';
  for (const stream of [child.stdout, child.stderr]) stream.on('data', output => { logs = (logs + output).slice(-6000); });
  server = { child, directory, url };
  await expect.poll(async () => {
    if (child.exitCode !== null) throw Error(logs);
    try { return (await fetch(url + 'health')).ok; } catch { return false; }
  }, { timeout: 15000 }).toBe(true);
});

test.afterAll(async () => {
  if (!server) return;
  if (server.child.exitCode === null) {
    const exited = once(server.child, 'exit');
    server.child.kill('SIGTERM');
    await exited;
  }
  rmSync(server.directory, { recursive: true, force: true });
});

async function open(page) {
  await page.goto(server.url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.ascHealingSummons33627 && ascStatus33627?.ready() && ascEnemyRuntime1074?.ready());
}

function prepare({ room = false, carried = false, existing = false, full = false, attackCard = null } = {}) {
  init('Q003', room ? ['Elara', 'Aldric'] : ['Elara']);
  g.activeHero = 'Elara';
  const [origin, destination] = ['L001', 'L003'].map(id => LOCS.find(tile => tile.id === id));
  const checkpoint = (tile, edges) => ({ ...tile, edges, revealed: true, visited: true, revealResolved: true, enemies: [] });
  g.tiles = { '0,0': checkpoint(origin, { E: true }), '1,0': checkpoint(destination, { W: true }) };
  g.pool = g.pool.filter(tile => ![origin.id, destination.id].includes(tile.id));
  if (existing) g.tiles['1,0'].consecrated32526 = true;
  if (attackCard === 'H003-004') {
    const sidestep = LOCS.find(tile => tile.id === 'L007');
    g.tiles['0,0'].edges.S = true;
    g.tiles['0,1'] = checkpoint(sidestep, { N: true });
    g.tiles['1,0'].enemies = [encounterEnemy320('E001')];
  }
  if (attackCard === 'H003-006') g.tiles['0,0'].enemies = [encounterEnemy320('E001')];
  const elara = ascStatusRules33627.body(g, 'Elara');
  const chosenCard = [...elara.hand, ...elara.deck].find(card => card.id === (attackCard || 'H003-017'));
  if (!chosenCard?.uid || !g.equipped.Elara.Accessory.includes('EQ105')) throw Error('Expected Elara’s physical starting Rosary and the authored Hero card');
  elara.deck = [...elara.hand, ...elara.deck].filter(card => card.uid !== chosenCard.uid);
  Object.assign(elara, { x: 0, y: 0, hp: full ? ascStatusRules33627.maxHp(g, 'Elara') : 4,
    actions: existing ? 4 : 3, conditions: [], hand: [chosenCard], discard: [] });
  if (carried) {
    g.equipped.Elara.Accessory = g.equipped.Elara.Accessory.filter(card => card !== 'EQ105');
    addInventoryItem('Elara', 'EQ105', 'equipment', 1);
  }
  if (room) {
    Object.assign(g, { hp: 8, conditions: ['Weakened'] });
    g.hero = { x: 1, y: 0 };
  }
  lobbySetMultiplayerControls('local', 'ROSARY-PROOF', 'Elara');
  lobbyClose();
  render();
  const save = serializableGameState();
  if (room) save.adventureStarted32723 = save.game.adventureStarted32723 = true;
  return save;
}

function status(game = g) {
  const elara = game.heroRuntimeStates.Elara;
  return {
    round: game.round, hp: elara.hp, actions: elara.actions, x: elara.x, y: elara.y,
    worn: game.equipped.Elara.Accessory.includes('EQ105'),
    carried: (game.inventory.Elara || []).filter(card => card.id === 'EQ105').reduce((n, card) => n + card.qty, 0),
    holy: game.tiles['1,0'].consecratedAuthority33627?.active === true || game.tiles['1,0'].consecrated32526 === true,
    holyCard: game.tiles['1,0'].consecratedAuthority33627?.cardId || null,
    prayerRound: elara.prayerOfShelter1061?.round ?? null,
    wings: elara.hand.filter(card => card.id === 'H003-017').length,
    discarded: elara.discard.filter(card => card.id === 'H003-017').length,
    aldricHp: game.partyHeroes.includes('Aldric') ? game.hp : null,
    aldricConditions: game.partyHeroes.includes('Aldric') ? game.conditions : [],
  };
}

function chooseWingsCleanse(page) {
  page.on('dialog', dialog => {
    if (dialog.type() !== 'prompt') return dialog.dismiss();
    const message = dialog.message();
    return dialog.accept(message.includes('effect after moving') ? '2' : '1');
  });
}

const playWings = page => page.locator('#runtimeHeroHand').getByRole('button', { name: 'Wings of Mercy · 2', exact: true }).click();
const move = (page, key) => page.locator(`.tile[data-key="${key}"] .tname`).click();

for (const carried of [false, true]) {
  test(`EQ105 Wings of Mercy creation ${carried ? 'leaves Health unchanged when carried' : 'recovers 1 Health when worn'}`, async ({ page }) => {
    await open(page);
    await page.evaluate(prepare, { carried });
    chooseWingsCleanse(page);
    const before = await page.evaluate(status);
    expect(before).toMatchObject({ hp: 4, actions: 3, holy: false, worn: !carried, carried: Number(carried), wings: 1, discarded: 0 });
    await playWings(page);
    await expect.poll(() => page.evaluate(status)).toEqual({ ...before, hp: carried ? 4 : 5, actions: 1, x: 1,
      holy: true, holyCard: 'H003-017', prayerRound: carried ? null : before.round, wings: 0, discarded: 1 });
  });
}

test('EQ105 ordinary entry to Consecrated ground recovers once per Round, while an ordinary tile does not', async ({ page }) => {
  await open(page);
  await page.evaluate(prepare, { existing: true });
  await move(page, '1,0');
  await expect.poll(() => page.evaluate(status)).toMatchObject({ round: 1, x: 1, hp: 5, actions: 3, prayerRound: 1 });
  await move(page, '0,0');
  await expect.poll(() => page.evaluate(status)).toMatchObject({ round: 1, x: 0, hp: 5, actions: 2 });
  await move(page, '1,0');
  await expect.poll(() => page.evaluate(status)).toMatchObject({ round: 1, x: 1, hp: 5, actions: 1 });
  await page.locator('#pass32521').click();
  await expect.poll(() => page.evaluate(() => ({ round: g.round, phase: g.phase }))).toEqual({ round: 2, phase: 'Hero Phase' });
  await move(page, '0,0');
  await expect.poll(() => page.evaluate(status)).toMatchObject({ round: 2, x: 0, hp: 5 });
  await move(page, '1,0');
  await expect.poll(() => page.evaluate(status)).toMatchObject({ round: 2, x: 1, hp: 6, prayerRound: 2 });
});

test('EQ105 ordinary Consecrated entry cannot recover above current maximum Health', async ({ page }) => {
  await open(page);
  await page.evaluate(prepare, { existing: true, full: true });
  const before = await page.evaluate(status);
  expect(before.hp).toBe(await page.evaluate(() => ascStatusRules33627.maxHp(g, 'Elara')));
  await move(page, '1,0');
  await expect.poll(() => page.evaluate(status)).toMatchObject({ hp: before.hp, actions: before.actions - 1, x: 1 });
});

async function connect(page, room, hero) {
  await page.evaluate(({ room, hero }) => {
    lobbySetMultiplayerControls('remote', room, hero);
    mpFreshNewGame32529 = false;
    mpConnect();
  }, { room, hero });
  await page.waitForFunction(() => mpConnected() && mpJoinReady && document.body.dataset.ascAdventureActive === '1');
}

async function roomFixture(owner, peer, options) {
  await Promise.all([open(owner), open(peer)]);
  const room = `ROSARY${randomUUID()}`.toUpperCase();
  const file = join(server.directory, `${room}.json`);
  writeFileSync(file, JSON.stringify({ room, state: await owner.evaluate(prepare, { ...options, room: true }) }));
  await connect(owner, room, 'Elara');
  await connect(peer, room, 'Aldric');
  await owner.evaluate(() => ascRoomTurn33618.claim());
  await owner.waitForFunction(() => ascRoomTurn33618.state()?.turnHero === 'Elara');
  return { room, file };
}

test('EQ105 room Wings of Mercy creation recovers the owner once and survives peer sync and rejoin', async ({ browser }) => {
  const [owner, peer] = await Promise.all([browser.newPage(), browser.newPage()]);
  try {
    const { room, file } = await roomFixture(owner, peer);
    const before = await owner.evaluate(status);
    expect(before).toMatchObject({ hp: 4, actions: 3, holy: false, worn: true, carried: 0, aldricHp: 8, aldricConditions: ['Weakened'] });
    chooseWingsCleanse(owner);
    await playWings(owner);
    const after = { ...before, hp: 5, actions: 1, x: 1, holy: true, holyCard: 'H003-017', prayerRound: before.round,
      wings: 0, discarded: 1, aldricConditions: [] };
    for (const page of [owner, peer]) await expect.poll(() => page.evaluate(status)).toEqual(after);
    expect(status(JSON.parse(readFileSync(file, 'utf8')).state.game)).toEqual(after);
    await open(owner);
    await connect(owner, room, 'Elara');
    await expect.poll(() => owner.evaluate(status)).toEqual(after);
  } finally {
    await Promise.all([owner.close(), peer.close()]);
  }
});

test('EQ105 room ordinary entry books one recovery and a second entry in the same Round conserves Health', async ({ browser }) => {
  const [owner, peer] = await Promise.all([browser.newPage(), browser.newPage()]);
  try {
    const { room, file } = await roomFixture(owner, peer, { existing: true });
    const before = await owner.evaluate(status);
    expect(before).toMatchObject({ x: 0, hp: 4, holy: true, prayerRound: null, actions: 3 });
    let after;
    for (const [x, cost] of [[1, 1], [0, 2], [1, 3]]) {
      await move(owner, `${x},0`);
      after = { ...before, x, hp: 5, prayerRound: before.round, actions: 3 - cost };
      for (const page of [owner, peer]) await expect.poll(() => page.evaluate(status)).toEqual(after);
    }
    expect(status(JSON.parse(readFileSync(file, 'utf8')).state.game)).toEqual(after);
    await open(owner);
    await connect(owner, room, 'Elara');
    await expect.poll(() => owner.evaluate(status)).toEqual(after);
  } finally {
    await Promise.all([owner.close(), peer.close()]);
  }
});

function blowStatus(game = g) {
  const elara = game.heroRuntimeStates.Elara;
  return {
    x: elara.x, y: elara.y, actions: elara.actions, hp: elara.hp,
    enemyHp: game.tiles['1,0'].enemies[0]?.hp ?? 0,
    holyCard: game.tiles['0,0'].consecratedAuthority33627?.cardId || null,
    used: elara.prayerOfShelter1061?.round ?? null,
    discarded: elara.discard.filter(card => card.id === 'H003-004').length,
  };
}

test('EQ105 room Consecrated Blow on the final Action creates sacred ground and applies its printed extra recovery', async ({ browser }) => {
  const [owner, peer] = await Promise.all([browser.newPage(), browser.newPage()]);
  try {
    const { room, file } = await roomFixture(owner, peer, { attackCard: 'H003-004' });
    await move(owner, '0,1');
    await expect.poll(() => peer.evaluate(blowStatus)).toMatchObject({ x: 0, y: 1, actions: 2, hp: 4 });
    await move(owner, '0,0');
    await expect.poll(() => peer.evaluate(blowStatus)).toMatchObject({ x: 0, y: 0, actions: 1, hp: 4 });
    const before = await owner.evaluate(blowStatus);
    expect(before).toMatchObject({ x: 0, y: 0, actions: 1, hp: 4, holyCard: null, used: null, discarded: 0 });
    const cardUid = await owner.evaluate(() => g.heroRuntimeStates.Elara.hand.find(card => card.id === 'H003-004').uid);
    owner.on('dialog', dialog => dialog.type() === 'prompt' ? dialog.accept('1') : dialog.dismiss());
    await owner.locator('#runtimeHeroHand').getByRole('button', { name: 'Consecrated Blow · 1', exact: true }).first().click();
    const expected = { x: 0, y: 0, actions: 0, hp: 6, holyCard: 'H003-004', used: 1, discarded: 1 };
    for (const page of [owner, peer]) await expect.poll(() => page.evaluate(blowStatus)).toMatchObject(expected);
    const savedGame = JSON.parse(readFileSync(file, 'utf8')).state.game;
    const saved = blowStatus(savedGame);
    expect(saved).toMatchObject(expected);
    expect(saved.enemyHp).toBeLessThan(before.enemyHp);
    expect(savedGame.heroRuntimeStates.Elara.discard.filter(card => card.uid === cardUid)).toHaveLength(1);
    expect(savedGame.heroRuntimeStates.Elara.hand.some(card => card.uid === cardUid)).toBe(false);
    await open(owner);
    await connect(owner, room, 'Elara');
    await expect.poll(() => owner.evaluate(blowStatus)).toEqual(saved);
  } finally {
    await Promise.all([owner.close(), peer.close()]);
  }
});

test('EQ105 room Beacon of Hope creates sacred ground and recovers exactly 1 Health through the Rosary', async ({ browser }) => {
  const [owner, peer] = await Promise.all([browser.newPage(), browser.newPage()]);
  const inspect = (game = g) => {
    const elara = game.heroRuntimeStates.Elara;
    return {
      hp: elara.hp, actions: elara.actions, alliedHp: game.hp,
      enemyHp: game.tiles['0,0'].enemies[0]?.hp ?? 0,
      source: game.tiles['0,0'].consecratedAuthority33627?.cardId ?? null, used: elara.prayerOfShelter1061?.round ?? null,
      discarded: elara.discard.filter(card => card.id === 'H003-006').length,
    };
  };
  try {
    const { file } = await roomFixture(owner, peer, { attackCard: 'H003-006' });
    const before = await owner.evaluate(inspect);
    expect(before).toMatchObject({ hp: 4, alliedHp: 8, actions: 3, source: null, used: null, discarded: 0 });
    owner.on('dialog', dialog => dialog.type() === 'prompt' ? dialog.accept('1') : dialog.dismiss());
    await owner.locator('#runtimeHeroHand').getByRole('button', { name: 'Beacon of Hope · 2', exact: true }).click();
    const expected = { hp: 5, actions: 1, alliedHp: 8, source: 'H003-006', used: 1, discarded: 1 };
    for (const page of [owner, peer]) await expect.poll(() => page.evaluate(inspect)).toMatchObject(expected);
    const saved = inspect(JSON.parse(readFileSync(file, 'utf8')).state.game);
    expect(saved).toMatchObject(expected);
    expect(saved.enemyHp).toBeLessThan(before.enemyHp);
  } finally {
    await Promise.all([owner.close(), peer.close()]);
  }
});
