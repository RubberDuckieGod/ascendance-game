'use strict';
const { test, expect } = require('@playwright/test');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { randomUUID } = require('node:crypto');
const { mkdtempSync, writeFileSync, readFileSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');
const net = require('node:net');

const cases = [
  { id: 'LT096', name: 'Copper Ingot', quest: 'Q010', location: 'L018', source: 'Abandoned Mine', price: 5 },
  { id: 'LT097', name: 'Silver Ingot', quest: 'Q003', location: 'L005', source: 'Ancient Ruins', price: 20, reputation: 6 },
  { id: 'LT107', name: 'Exotic Spices', quest: 'Q001', location: 'L047', source: 'Merchant Caravan', price: 15 },
  { id: 'LT099', name: 'Ancient Coin', quest: 'Q003', location: 'L005', source: 'Ancient Ruins', price: 30, soloOnly: true },
];

let server;
test.beforeAll(async () => {
  const dir = mkdtempSync(join(tmpdir(), 'asc-finite-trade-ingredients-'));
  const listener = net.createServer().listen(0, '127.0.0.1');
  await once(listener, 'listening');
  const { port } = listener.address();
  await new Promise(done => listener.close(done));
  const url = `http://127.0.0.1:${port}/`;
  const child = spawn(process.execPath, ['server.js'], {
    cwd: resolve(__dirname, '../..'),
    env: { ...process.env, PORT: String(port), ASCENDANCE_DATA_DIR: dir },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  server = { dir, url, child, output: '' };
  for (const stream of [child.stdout, child.stderr]) stream.on('data', data => { server.output = (server.output + data).slice(-9000); });
  await expect.poll(async () => {
    if (child.exitCode !== null) throw Error(server.output);
    try { return (await fetch(url + 'health')).ok; } catch { return false; }
  }, { timeout: 15000 }).toBe(true);
});
test.afterAll(async () => {
  if (!server) return;
  const { dir, child } = server;
  if (child.exitCode === null && child.signalCode === null) {
    const ended = once(child, 'exit');
    child.kill('SIGTERM');
    await ended;
  }
  rmSync(dir, { recursive: true, force: true });
});

function prepare({ id, quest, location, room, reputation = 0 }) {
  const party = room ? ['Aldric', 'Lyra'] : ['Aldric'];
  init('Q003', party);
  window.tradeIngredientTown = structuredClone(g.tiles['0,0']);
  if (quest !== 'Q003') init(quest, party);
  if (g.lootDeck.filter(card => card === id).length !== 1) throw Error('Expected the sole printed copy of ' + id);
  const site = g.pool.find(tile => tile.id === location);
  const hidden = g.searchDeck.find(card => card.id === 'SD001');
  if (!site || !hidden || !valid(hidden, site)) throw Error('Expected the authored Quest, Location and eligible Hidden Cache.');
  g.tiles = { '0,0': { ...site, revealed: true, revealResolved: true, visited: true, searchCount: 0, enemies: [] } };
  g.pool = g.pool.filter(tile => tile !== site);
  g.hero = { x: 0, y: 0 };
  if (room) Object.assign(g.lyra, { x: 0, y: 0, actions: 0 });
  Object.assign(g, { actions: 3, activeHero: 'Aldric', gold: 40, reputation, searchDeck: [hidden] });
  // Keep the physical cards in play. Only the selected remaining Loot card can be drawn.
  g.lootDiscard.push(...g.lootDeck.filter(card => card !== id));
  g.lootDeck = [id];
  lobbySetMultiplayerControls('local', 'TRADE-INGREDIENTS', 'Aldric');
  lobbyClose();
  render();
  const save = serializableGameState();
  save.adventureStarted32723 = save.game.adventureStarted32723 = true;
  return save;
}

function finishForSale(save) {
  const game = save.game, campaign = game.campaign;
  const quest = campaign.currentQuest;
  const completed = { quest, event: campaign.activeEvent, day: campaign.day, outcome: 'Completed' };
  Object.assign(campaign, {
    day: campaign.day + 1, downtime: true, lastQuestOutcome: completed, history: [completed], serviceAccess: { L000: true },
    afterQuestExplore32920: { active: false }, afterQuestExploreDismissed32920: { [quest]: true },
  });
  campaign.questStatus[quest] = 'Completed';
  const town = window.tradeIngredientTown;
  if (town?.id !== 'L000' || !town.edges) throw Error('Expected the authored Stonebrook starting tile.');
  game.tiles = { '0,0': { ...town, revealed: true, revealResolved: true, visited: true, enemies: [] } };
  game.hero = { x: 0, y: 0 };
  return save;
}

function inspect(id, game = g) {
  const count = rows => (rows || []).filter(row => row === id || row.id === id).reduce((sum, row) => sum + Number(row.qty ?? 1), 0);
  return {
    location: game.tiles['0,0'].id, actions: game.actions, used: game.tiles['0,0'].searchCount || 0, gold: game.gold,
    stock: count(game.lootDeck), held: count(game.inventory.Aldric), discarded: count(game.lootDiscard), secondHero: count(game.inventory.Lyra),
  };
}

function storeRoom(save) {
  const room = `TRADEINGREDIENT${randomUUID()}`.toUpperCase();
  const file = join(server.dir, `${room}.json`);
  writeFileSync(file, JSON.stringify({ room, state: save }));
  return { room, file };
}
async function open(page) {
  await page.goto(server.url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.ascEnemyRuntime1074?.ready() && window.ascDowntime33622);
}
async function joinRoom(page, room, hero) {
  await page.evaluate(({ room, hero }) => {
    lobbySetMultiplayerControls('remote', room, hero);
    mpFreshNewGame32529 = false;
    mpConnect();
  }, { room, hero });
  await page.waitForFunction(() => mpConnected() && mpJoinReady && document.body.dataset.ascAdventureActive === '1', null, { timeout: 15000 });
}
async function search(page) {
  await page.locator('#search').click();
  await page.waitForFunction(() => pSearch?.card?.id === 'SD001');
  await page.locator('#resolveSearch').click();
  await page.waitForFunction(() => !pSearch);
}
async function sell(page, row) {
  await page.getByRole('button', { name: 'Downtime: Shop / Sell / Trade / Craft / Equipment', exact: true }).click();
  await page.locator('#invTabInventory').click();
  const item = page.locator('#inventoryList .invCard').filter({ hasText: row.name });
  await item.getByRole('button', { name: `Sell ${row.price}`, exact: true }).click();
  await expect(item).toHaveCount(0);
}

for (const row of cases) {
  test(`${row.id} ${row.source} paid Hidden Cache and Stonebrook sale transfer its only copy in solo`, async ({ page }, info) => {
    test.setTimeout(65000);
    page.on('dialog', dialog => dialog.dismiss());
    await open(page);
    await page.evaluate(prepare, { ...row, room: false });
    const before = await page.evaluate(inspect, row.id);
    expect(before).toEqual({ location: row.location, actions: 3, used: 0, gold: 40, stock: 1, held: 0, discarded: 0, secondHero: 0 });
    await search(page);
    const acquired = { ...before, actions: 2, used: 1, stock: 0, held: 1 };
    await expect.poll(() => page.evaluate(inspect, row.id)).toEqual(acquired);
    const savedTown = await page.evaluate(() => buildSaveFile('Before the merchant sale'));
    const town = await page.evaluate(finishForSale, savedTown.state);
    await page.evaluate(save => { applyLoadedSave(save); lobbyClose(); }, { ...savedTown, state: town });
    const beforeSale = await page.evaluate(inspect, row.id);
    expect(beforeSale).toEqual({ ...acquired, location: 'L000', used: 0 });
    await sell(page, row);
    const after = { ...beforeSale, gold: 40 + row.price, held: 0 };
    await expect.poll(() => page.evaluate(inspect, row.id)).toEqual(after);
    const file = await page.evaluate(() => buildSaveFile('Sold one physical Trade Good'));
    await page.evaluate(save => { closeInventory(); applyLoadedSave(save); lobbyClose(); }, file);
    await expect.poll(() => page.evaluate(inspect, row.id)).toEqual(after);
    await info.attach('trade-ingredient-proof', { body: JSON.stringify({ row, before, acquired, after }), contentType: 'application/json' });
  });

  if (row.soloOnly) continue;
  test(`${row.id} ${row.source} paid Hidden Cache and Stonebrook sale preserve canonical stock in two clients`, async ({ browser }, info) => {
    test.setTimeout(110000);
    const [owner, peer] = await Promise.all([browser.newPage(), browser.newPage()]);
    for (const page of [owner, peer]) page.setDefaultTimeout(15000);
    const messages = [];
    let stage = 'open';
    owner.on('websocket', socket => {
      for (const [event, direction] of [['framesent', 'sent'], ['framereceived', 'received']]) socket.on(event, ({ payload }) => {
        const message = JSON.parse(String(payload));
        if (/^(EXPLORATION_COMMAND|RESOURCE_COMMAND)/.test(message.type)) messages.push({ direction, ...message });
      });
    });
    try {
      await Promise.all([open(owner), open(peer)]);
      const starting = storeRoom(await owner.evaluate(prepare, { ...row, room: true }));
      stage = 'join at the Search site';
      await joinRoom(owner, starting.room, 'Aldric');
      await joinRoom(peer, starting.room, 'Lyra');
      stage = 'claim the Search turn';
      await owner.evaluate(() => ascRoomTurn33618.claim());
      await owner.waitForFunction(() => ascRoomTurn33618.state()?.turnHero === 'Aldric', null, { timeout: 15000 });
      const before = await owner.evaluate(inspect, row.id);
      expect(before).toEqual({ location: row.location, actions: 3, used: 0, gold: 40, stock: 1, held: 0, discarded: 0, secondHero: 0 });
      stage = 'draw the physical card';
      await search(owner);
      const acquired = { ...before, actions: 2, used: 1, stock: 0, held: 1 };
      for (const page of [owner, peer]) await expect.poll(() => page.evaluate(inspect, row.id)).toEqual(acquired);
      const receipt = messages.find(message => message.type === 'EXPLORATION_COMMAND_ACK' && message.data.result?.hiddenCacheReward?.itemId === row.id);
      expect(receipt).toBeTruthy();
      const earned = JSON.parse(readFileSync(starting.file, 'utf8')).state;
      expect(inspect(row.id, earned.game)).toEqual(acquired);
      // Start a separate completed-Quest checkpoint with the authoritative item earned above.
      const town = storeRoom(await owner.evaluate(finishForSale, earned));
      await Promise.all([open(owner), open(peer)]);
      stage = 'join the completed Quest checkpoint';
      await joinRoom(owner, town.room, 'Aldric');
      await joinRoom(peer, town.room, 'Lyra');
      const beforeSale = await owner.evaluate(inspect, row.id);
      expect(beforeSale).toEqual({ ...acquired, location: 'L000', used: 0 });
      const cursor = messages.length;
      stage = 'sell the exact item at Stonebrook';
      await sell(owner, row);
      const after = { ...beforeSale, gold: 40 + row.price, held: 0 };
      for (const page of [owner, peer]) await expect.poll(() => page.evaluate(inspect, row.id)).toEqual(after);
      expect(messages.slice(cursor).some(message => message.type === 'RESOURCE_COMMAND_ACK')).toBe(true);
      expect(inspect(row.id, JSON.parse(readFileSync(town.file, 'utf8')).state.game)).toEqual(after);
      stage = 'rejoin after the sale';
      await open(owner);
      await joinRoom(owner, town.room, 'Aldric');
      await expect.poll(() => owner.evaluate(inspect, row.id)).toEqual(after);
      await info.attach('room-trade-ingredient-proof', { body: JSON.stringify({ row, before, acquired, after }), contentType: 'application/json' });
    } catch (error) {
      const views = await Promise.all([owner, peer].map(page => page.evaluate(() => ({
        room: mpRoom, joined: mpJoinReady, active: document.body.dataset.ascAdventureActive,
        debug: ascDebug3271.events.slice(-8), turn: ascRoomTurn33618.state(),
      })).catch(() => null)));
      await info.attach('room-trade-ingredient-stage', { body: JSON.stringify({ stage, views, server: server.output }), contentType: 'application/json' });
      throw Error(`${stage}: ${error.message}\n${server.output}`, { cause: error });
    } finally {
      await Promise.all([owner.close(), peer.close()]);
    }
  });
}
