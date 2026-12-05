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
  { id: 'LT098', name: 'Gold Ingot', quest: 'Q003', location: 'L005', source: 'Ancient Ruins', price: 45 },
  { id: 'LT107', name: 'Exotic Spices', quest: 'Q001', location: 'L047', source: 'Merchant Caravan', price: 15 },
  { id: 'LT108', name: 'Rare Wine', quest: 'Q001', location: 'L047', source: 'Merchant Caravan', price: 30 },
  { id: 'LT109', name: 'Ivory Carving', quest: 'Q003', location: 'L005', source: 'Ancient Ruins', price: 70 },
  { id: 'LT099', name: 'Ancient Coin', quest: 'Q003', location: 'L005', source: 'Ancient Ruins', price: 30 },
  { id: 'LT114', name: 'Merchant Ledger', quest: 'Q001', location: 'L047', source: 'Merchant Caravan', price: 30 },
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
  const site = Object.values(g.tiles).find(tile => tile.id === location) || g.pool.find(tile => tile.id === location);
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

const voidCrystal = { id: 'LT066', quest: 'Q011', location: 'L024' };
const craftedWand = {
  gold: 150, inventory: { LT066: 0, LT060: 0, LT068: 0, EQ073: 1 }, resultStock: 0,
  spentCrystal: 1, spentIngredients: ['LT066', 'LT060', 'LT060', 'LT068'],
};

function prepareWandCraft(earned) {
  const game = earned.game;
  init('Q025', game.partyHeroes);
  g.campaign.instanceId32537 = 'finite-void-crystal-craft';
  if (!ascMasterworksDowntimeCapability1061.activateFresh(g)) throw Error('Expected an eligible Downtime campaign.');
  const forge = LOCS.find(tile => tile.id === 'L089');
  if (g.tiles['0,0']?.id !== 'L088' || !forge) throw Error('Expected Ironhaven and its actual High Forge.');
  g.tiles['0,1'] = { ...forge, revealed: true, visited: true, revealResolved: true, enemies: [] };
  g.hero = { x: 0, y: 1 };
  g.actions = 2;
  g.gold = 300;
  g.inventory = structuredClone(game.inventory);
  g.lootDeck = [...game.lootDeck];
  g.lootDiscard = [...game.lootDiscard];
  g.equipmentDecks = structuredClone(game.equipmentDecks);
  const outcome = { event: 'WE009', quest: 'Q025', day: 1, outcome: 'Completed' };
  Object.assign(g.campaign, {
    day: 2, downtime: true, lastQuestOutcome: outcome, history: [outcome],
    afterQuestExplore32920: { active: false }, afterQuestExploreDismissed32920: { Q025: true },
    professionMastery3280: { Enchanting: 7 }, factionReputation3342: {},
  });
  g.campaign.questStatus.Q025 = 'Completed';
  const visits = ascFirstVisit1061.campaignState(g).used;
  for (const id of ['L088', 'L089']) visits[id] = { hero: 'Aldric', quest: 'Q025', day: 1, declined: true };
  for (const [id, quantity] of [['LT060', 2], ['LT068', 1]]) {
    for (let copy = 0; copy < quantity; copy++) {
      const index = g.lootDiscard.indexOf(id);
      if (index < 0) throw Error('Missing a printed supporting card ' + id);
      g.lootDiscard.splice(index, 1);
    }
    addInventoryItem('Aldric', id, 'loot', quantity);
  }
  const save = buildSaveFile('Earned Void Crystal at the Arcane Forge');
  save.state.adventureStarted32723 = save.state.game.adventureStarted32723 = true;
  return save;
}

function inspectWand(game = g) {
  const ids = ['LT066', 'LT060', 'LT068', 'EQ073'];
  const inventory = Object.fromEntries(ids.map(id => [id, game.inventory.Aldric.filter(row => row.id === id).reduce((sum, row) => sum + Number(row.qty), 0)]));
  return {
    gold: game.gold, actions: game.actions, inventory,
    resultStock: game.equipmentDecks.Epic.filter(id => id === 'EQ073').length,
    spentCrystal: game.lootDiscard.filter(id => id === 'LT066').length,
    spentIngredients: game.lootDiscard.slice(-4),
  };
}

async function wandRecipe(page) {
  await page.getByRole('button', { name: 'Downtime: Shop / Sell / Trade / Craft / Equipment', exact: true }).click();
  await page.locator('#invTabDowntime').click();
  const activity = page.locator('[data-downtime-hero33622="Aldric"]');
  await activity.getByRole('button', { name: 'Craft', exact: true }).click();
  await expect(activity).toContainText('Chosen: Craft');
  await page.locator('#invTabCrafting').click();
  await page.locator('#craftSearch').fill('CR090');
  const card = page.locator('#craftingList .craftRecipe').filter({ hasText: 'CR090 — Wand of Curses' });
  await expect(card).toContainText('150 Gold · Tool: Arcane Forge');
  await expect(card).toContainText('Void Crystal x1');
  await expect(card).toContainText('Nightshade x2');
  await expect(card).toContainText('Spirit Essence x1');
  return card.getByRole('button', { name: 'Craft', exact: true });
}

test('LT066 Ritual Circle paid Hidden Cache supplies the stocked Epic CR090 in solo', async ({ page }) => {
  test.setTimeout(65000);
  page.on('dialog', dialog => dialog.dismiss());
  await open(page);
  await page.evaluate(prepare, { ...voidCrystal, room: false });
  await search(page);
  await expect.poll(() => page.evaluate(inspect, 'LT066')).toMatchObject({ location: 'L024', actions: 2, used: 1, stock: 0, held: 1 });
  const earned = await page.evaluate(() => serializableGameState());
  const forge = await page.evaluate(prepareWandCraft, earned);
  const depleted = structuredClone(forge);
  depleted.state.game.equipmentDecks.Epic = depleted.state.game.equipmentDecks.Epic.filter(id => id !== 'EQ073');
  for (const file of [depleted, forge]) {
    await page.evaluate(save => { closeInventory(); applyLoadedSave(save); lobbyClose(); }, file);
    const expectedResult = file === forge ? 1 : 0;
    const before = await page.evaluate(inspectWand);
    expect(before).toMatchObject({ gold: 300, actions: 2, resultStock: expectedResult, inventory: { LT066: 1, LT060: 2, LT068: 1, EQ073: 0 } });
    const craft = await wandRecipe(page);
    if (!expectedResult) {
      await expect(craft).toBeDisabled();
      expect(await page.evaluate(inspectWand)).toEqual(before);
      continue;
    }
    await craft.click();
    await expect.poll(() => page.evaluate(inspectWand)).toEqual({ ...craftedWand, actions: before.actions });
  }
});

test('LT066 Ritual Circle paid Hidden Cache and CR090 spend one physical crystal in two clients', async ({ browser }) => {
  test.setTimeout(95000);
  const [owner, peer] = await Promise.all([browser.newPage(), browser.newPage()]);
  try {
    for (const page of [owner, peer]) page.setDefaultTimeout(15000);
    await Promise.all([open(owner), open(peer)]);
    const ritual = storeRoom(await owner.evaluate(prepare, { ...voidCrystal, room: true }));
    await joinRoom(owner, ritual.room, 'Aldric');
    await joinRoom(peer, ritual.room, 'Lyra');
    await owner.evaluate(() => ascRoomTurn33618.claim());
    await owner.waitForFunction(() => ascRoomTurn33618.state()?.turnHero === 'Aldric', null, { timeout: 15000 });
    await search(owner);
    const expectedSearch = { location: 'L024', actions: 2, used: 1, stock: 0, held: 1, secondHero: 0, discarded: 0 };
    for (const page of [owner, peer]) await expect.poll(() => page.evaluate(inspect, 'LT066')).toMatchObject(expectedSearch);
    const earned = JSON.parse(readFileSync(ritual.file, 'utf8')).state;
    expect(inspect('LT066', earned.game)).toMatchObject(expectedSearch);

    await open(owner);
    const forge = storeRoom((await owner.evaluate(prepareWandCraft, earned)).state);
    await Promise.all([open(owner), open(peer)]);
    await joinRoom(owner, forge.room, 'Aldric');
    await joinRoom(peer, forge.room, 'Lyra');
    const before = await owner.evaluate(inspectWand);
    expect(before).toMatchObject({ gold: 300, resultStock: 1, inventory: { LT066: 1, LT060: 2, LT068: 1, EQ073: 0 } });
    const craft = await wandRecipe(owner);
    await craft.click();
    const after = { ...craftedWand, actions: before.actions };
    for (const page of [owner, peer]) await expect.poll(() => page.evaluate(inspectWand)).toEqual(after);
    expect(inspectWand(JSON.parse(readFileSync(forge.file, 'utf8')).state.game)).toEqual(after);
    await open(peer);
    await joinRoom(peer, forge.room, 'Lyra');
    await expect.poll(() => peer.evaluate(inspectWand)).toEqual(after);
  } finally {
    await Promise.all([owner.close(), peer.close()]);
  }
});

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

function hoardCatalog(game = g) {
  const ids = ['LT153', 'LT114', 'LT069'];
  const held = id => game.inventory.Aldric.filter(item => item.id === id).reduce((sum, item) => sum + item.qty, 0);
  return { gold: game.gold, actions: game.actions, materials: ids.map(held),
    discarded: game.lootDiscard.slice(-3),
    results: (game.craftedSpecials || []).filter(row => row.recipeId === 'CR196').map(({ owner, name }) => ({ owner, name })) };
}

const firstKingCrown = { id: 'LT151', quest: 'Q020', location: 'L083', reputation: 1 };
const earnedCrown = { hero: 'Aldric', locationId: 'L083', quest: 'Q020', reputation: 2 };

function inspectFirstKingCrown(game = g) {
  const items = ['LT151', 'LT097', 'LT105', 'LT155', 'EQ043'];
  const held = Object.fromEntries(items.map(id => [id, game.inventory.Aldric.filter(item => item.id === id).reduce((sum, row) => sum + row.qty, 0)]));
  return {
    actions: game.actions, reputation: game.reputation, gold: game.gold, held,
    crownStock: game.lootDeck.filter(id => id === 'LT151').length,
    mercyStock: game.equipmentDecks.Legendary.filter(id => id === 'EQ043').length,
    receipt: game.firstKingCrown1061 || null,
    discard: game.lootDiscard.slice(-3),
  };
}

function prepareCrownCraft({ earned, recipeId }) {
  init('Q036', earned.game.partyHeroes);
  const outcome = { quest: 'Q036', event: 'WE012', day: 1, outcome: 'Completed' };
  const instance = 'first-king-legendary-forge-' + recipeId;
  Object.assign(g.campaign, {
    instanceId32537: instance, masterworksDowntime1061: true, masterworksDowntimeAuthority1061: instance,
    day: 2, downtime: true, campaignEnded: true, c3CampaignVictory: true, c3MountainHeartChoice: 'Harmonize',
    history: [outcome], lastQuestOutcome: outcome, professionMastery3280: { Enchanting: 10 },
    afterQuestExplore32920: { active: false }, afterQuestExploreDismissed32920: { Q036: true },
  });
  g.campaign.questStatus.Q036 = 'Completed';
  for (const key of ['actions', 'gold', 'reputation', 'inventory', 'lootDeck', 'lootDiscard', 'lootAcquired321', 'firstKingCrown1061']) {
    g[key] = structuredClone(earned.game[key]);
  }
  // Keep the earned Crown and move exact supporting stock into this post-Q036 checkpoint.
  const supports = {
    CR113: ['LT100', 'LT100', 'LT070', 'LT070', 'LT155'],
    CR117: ['LT097', 'LT105', 'LT155'],
    CR195: ['LT098', 'LT105'],
  };
  for (const id of supports[recipeId]) {
    const index = g.lootDiscard.indexOf(id);
    if (index < 0) throw Error('Expected physical supporting stock for ' + id);
    g.lootDiscard.splice(index, 1);
    addInventoryItem('Aldric', id, 'loot', 1);
  }
  if (recipeId === 'CR117' && g.equipmentDecks.Legendary.filter(id => id === 'EQ043').length !== 1) throw Error('Expected the one stocked King’s Mercy.');
  return buildSaveFile(recipeId + ' after Heart of the Mountain');
}

async function selectCrownRecipe(page, recipeId) {
  await page.getByRole('button', { name: 'Downtime: Shop / Sell / Trade / Craft / Equipment', exact: true }).click();
  await page.locator('#invTabDowntime').click();
  await page.locator('[data-downtime-hero33622="Aldric"]').getByRole('button', { name: 'Craft', exact: true }).click();
  await page.locator('#invTabCrafting').click();
  await page.locator('#craftSearch').fill(recipeId);
  return page.locator('#craftingList .craftRecipe').filter({ hasText: recipeId + ' —' });
}

test('LT151 earned in Royal Catacombs grants Reputation once and enables the exact CR117 craft at a post-Q036 checkpoint', async ({ page }) => {
  await open(page);
  await page.evaluate(prepare, { ...firstKingCrown, room: false });
  await search(page);
  await expect.poll(() => page.evaluate(inspectFirstKingCrown)).toMatchObject({ actions: 2, reputation: 3, crownStock: 0, held: { LT151: 1 }, receipt: earnedCrown });
  const earned = await page.evaluate(() => buildSaveFile('Earned Crown of the First King'));
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.ascEnemyRuntime1074?.ready() && window.ascDowntime33622);
  await page.evaluate(save => { applyLoadedSave(save); lobbyClose(); }, earned);
  expect(await page.evaluate(inspectFirstKingCrown)).toMatchObject({ reputation: 3, crownStock: 0, held: { LT151: 1 }, receipt: earnedCrown });
  const forge = await page.evaluate(prepareCrownCraft, { earned: earned.state, recipeId: 'CR117' });
  await page.evaluate(save => { applyLoadedSave(save); lobbyClose(); }, forge);
  const before = await page.evaluate(inspectFirstKingCrown);
  expect(before).toMatchObject({ mercyStock: 1, held: { LT151: 1, LT097: 1, LT105: 1, LT155: 1, EQ043: 0 } });

  const recipe = await selectCrownRecipe(page, 'CR117');
  await expect(recipe).toContainText(/CR117 — King.s Mercy/);
  for (const text of ['Crown of the First King x1', 'Silver Ingot x1', 'Moonstone x1', '0 Gold']) await expect(recipe).toContainText(text);
  const craft = recipe.getByRole('button', { name: 'Craft', exact: true });
  await expect(craft).toBeDisabled();
  await page.getByRole('button', { name: 'Visit Legendary Forge', exact: true }).click();
  await craft.click();
  await expect.poll(() => page.evaluate(inspectFirstKingCrown)).toEqual({
    ...before, mercyStock: 0, held: { LT151: 0, LT097: 0, LT105: 0, LT155: 1, EQ043: 1 },
    discard: ['LT151', 'LT097', 'LT105'],
  });
  await expect(craft).toBeDisabled();
});

test('LT151 alternate Crown recipes craft the one CR113 Spear or a visible CR195 Restored Crown', async ({ page }) => {
  test.setTimeout(65000);
  await open(page);
  await page.evaluate(prepare, { ...firstKingCrown, room: false });
  await search(page);
  await expect.poll(() => page.evaluate(inspectFirstKingCrown)).toMatchObject({ held: { LT151: 1 }, receipt: earnedCrown });
  const earned = await page.evaluate(() => serializableGameState());
  for (const [recipeId, resultId, name, inputs, spent] of [
    ['CR113', 'EQ036', 'Spear of the First King', ['Dwarven Steel Bar x2', 'Blessed Silver x2'], ['LT151', 'LT100', 'LT100', 'LT070', 'LT070']],
    ['CR195', 'Legendary Treasure', 'Restored Crown of the First King', ['Gold Ingot x1', 'Moonstone x1'], ['LT151', 'LT098', 'LT105']],
  ]) {
    const ready = await page.evaluate(prepareCrownCraft, { earned, recipeId });
    await page.evaluate(save => { closeInventory(); applyLoadedSave(save); lobbyClose(); }, ready);
    const recipe = await selectCrownRecipe(page, recipeId);
    for (const text of [name, 'Crown of the First King x1', '0 Gold', ...inputs]) await expect(recipe).toContainText(text);
    const button = recipe.getByRole('button', { name: 'Craft', exact: true });
    await expect(button).toBeDisabled();
    await page.getByRole('button', { name: 'Visit Legendary Forge', exact: true }).click();
    await button.click();
    const display = recipeId === 'CR113' ? '#inventoryList' : '#campaignTrophies1061';
    await page.locator('#invTabInventory').click();
    await expect(page.locator(display).getByRole('button', { name, exact: true })).toBeVisible();
    const saved = await page.evaluate(() => buildSaveFile('Crown craft result'));
    const game = saved.state.game;
    const justCrafted = (game.craftedSpecials || []).filter(row => row.recipeId === recipeId);
    expect(justCrafted).toHaveLength(1);
    expect(justCrafted[0]).toMatchObject({ recipeId, resultId, name, owner: 'Aldric' });
    expect(game.lootDiscard.slice(-spent.length)).toEqual(spent);
    expect(game.firstKingCrown1061).toEqual(earnedCrown);
    expect(game.reputation).toBe(3);
    expect(game.gold).toBe(ready.state.game.gold);
    expect(game.actions).toBe(ready.state.game.actions);
    if (recipeId === 'CR113') {
      expect(game.inventory.Aldric.filter(row => row.id === 'EQ036')).toHaveLength(1);
      expect(game.inventory.Aldric.filter(row => row.id === 'LT155')).toHaveLength(1);
    } else {
      expect(game.inventory.Aldric.some(row => row.id === 'LT151' || row.id === resultId)).toBe(false);
      await open(page);
      await page.evaluate(save => { applyLoadedSave(save); lobbyClose(); }, saved);
      await page.getByRole('button', { name: 'Downtime: Shop / Sell / Trade / Craft / Equipment', exact: true }).click();
      await page.locator('#invTabInventory').click();
      await expect(page.locator(display).getByRole('button', { name, exact: true })).toBeVisible();
      await expect(page.locator(display).getByRole('button', { name: 'Use', exact: true })).toHaveCount(0);
    }
  }
});

test('LT151 Royal Catacombs Hidden Cache gives one Crown and +2 Reputation in two native clients and after rejoin', async ({ browser }) => {
  test.setTimeout(65000);
  const [owner, peer] = await Promise.all([browser.newPage(), browser.newPage()]);
  try {
    await Promise.all([open(owner), open(peer)]);
    const { room, file } = storeRoom(await owner.evaluate(prepare, { ...firstKingCrown, room: true }));
    await joinRoom(owner, room, 'Aldric');
    await joinRoom(peer, room, 'Lyra');
    await owner.evaluate(() => ascRoomTurn33618.claim());
    await owner.waitForFunction(() => ascRoomTurn33618.state()?.turnHero === 'Aldric');
    await search(owner);
    const expected = { reputation: 3, crownStock: 0, held: { LT151: 1 }, receipt: earnedCrown };
    for (const page of [owner, peer]) await expect.poll(() => page.evaluate(inspectFirstKingCrown)).toMatchObject(expected);
    expect(inspectFirstKingCrown(JSON.parse(readFileSync(file, 'utf8')).state.game)).toMatchObject(expected);
    await open(owner);
    await joinRoom(owner, room, 'Aldric');
    await expect.poll(() => owner.evaluate(inspectFirstKingCrown)).toMatchObject(expected);
  } finally {
    await Promise.all([owner.close(), peer.close()]);
  }
});

test('CR196 uses the naturally found Merchant Ledger in the normal Stonebrook Craft menu', async ({ page }) => {
  const ledger = cases.find(row => row.id === 'LT114');
  await open(page);
  await page.evaluate(prepare, { ...ledger, room: false });
  await search(page);
  await expect.poll(() => page.evaluate(inspect, ledger.id)).toMatchObject({ held: 1, stock: 0, actions: 2 });
  const found = await page.evaluate(() => buildSaveFile('Earned Merchant Ledger'));
  const town = await page.evaluate(finishForSale, found.state);
  town.game.campaign.professionMastery3280 = { Artificing: 7 };
  // Retain the earned Ledger and move the other physical inputs from the saved supply.
  for (const id of ['LT153', 'LT069']) {
    const index = town.game.lootDiscard.indexOf(id);
    if (index < 0) throw Error(`Expected physical stock for ${id}.`);
    town.game.lootDiscard.splice(index, 1);
    town.game.inventory.Aldric.push({ key: `loot:${id}`, kind: 'loot', id, qty: 1 });
  }
  await page.evaluate(save => { applyLoadedSave(save); lobbyClose(); }, { ...found, state: town });

  await page.getByRole('button', { name: 'Downtime: Shop / Sell / Trade / Craft / Equipment', exact: true }).click();
  await page.locator('#invTabDowntime').click();
  await page.locator('[data-downtime-hero33622="Aldric"]').getByRole('button', { name: 'Craft', exact: true }).click();
  await page.locator('#invTabCrafting').click();
  await page.locator('#craftSearch').fill('CR196');
  const craft = page.locator('#craftingList .craftRecipe').filter({ hasText: 'CR196 — Dragonlord Hoard Catalog' })
    .getByRole('button', { name: 'Craft', exact: true });
  const before = await page.evaluate(hoardCatalog);
  expect(before).toMatchObject({ gold: 40, materials: [1, 1, 1], results: [] });
  await craft.click();
  const after = { ...before, materials: [0, 0, 0], discarded: ['LT153', 'LT114', 'LT069'],
    results: [{ owner: 'Aldric', name: 'Cataloged Dragonlord Hoard' }] };
  await expect.poll(() => page.evaluate(hoardCatalog)).toEqual(after);
  await expect(craft).toBeDisabled();
  const saved = await page.evaluate(() => buildSaveFile('Cataloged Dragonlord Hoard'));
  expect(hoardCatalog(saved.state.game)).toEqual(after);
});

function inspectDossier(game = g) {
  const held = id => game.inventory.Aldric.some(item => item.id === id);
  return {
    gold: game.gold,
    actions: game.actions,
    ledger: held('LT114'),
    documents: game.partyQuestItems,
    result: game.craftedSpecials?.find(row => row.recipeId === 'CR174')?.name || null,
  };
}

test('CR174 pays the earned Merchant Ledger and both exact Quest documents at Stonebrook', async ({ page }) => {
  const ledger = cases.find(row => row.id === 'LT114');
  await open(page);
  await page.evaluate(prepare, { ...ledger, room: false });
  await search(page);
  await expect.poll(() => page.evaluate(inspect, ledger.id)).toMatchObject({ held: 1, stock: 0, actions: 2 });
  const found = await page.evaluate(() => buildSaveFile('Earned Merchant Ledger'));
  const town = await page.evaluate(finishForSale, found.state);
  town.game.campaign.professionMastery3280 = { Artificing: 4 };
  // The scout and captain document sources are independent of this prepared crafting checkpoint.
  town.game.partyQuestItems = ['LT121', 'LT122', 'LT118'];
  await page.evaluate(save => { applyLoadedSave(save); lobbyClose(); }, { ...found, state: town });
  await page.getByRole('button', { name: 'Downtime: Shop / Sell / Trade / Craft / Equipment', exact: true }).click();
  await page.locator('#invTabDowntime').click();
  await page.locator('[data-downtime-hero33622="Aldric"]').getByRole('button', { name: 'Craft', exact: true }).click();
  await page.locator('#invTabCrafting').click();
  await page.locator('#craftSearch').fill('CR174');
  const recipe = page.locator('#craftingList .craftRecipe').filter({ hasText: 'CR174 — Goblin Intelligence Dossier' });
  const craft = recipe.getByRole('button', { name: 'Craft', exact: true });
  await expect(recipe).toContainText('Downtime · 20 Gold · Tool: Stonebrook');
  const before = await page.evaluate(inspectDossier);
  expect(before).toMatchObject({ gold: 40, actions: 2, ledger: true, documents: ['LT121', 'LT122', 'LT118'], result: null });
  await craft.click();
  const after = { ...before, gold: 20, ledger: false, documents: ['LT118'], result: 'Goblin Intelligence Dossier' };
  await expect.poll(() => page.evaluate(inspectDossier)).toEqual(after);
  await expect(craft).toBeDisabled();
  await page.locator('#invTabInventory').click();
  await expect(page.locator('#campaignTrophyList1061')).toContainText(after.result);
  const recorded = await page.evaluate(() => buildSaveFile('Saved Goblin Intelligence Dossier'));
  await open(page);
  await page.evaluate(save => { applyLoadedSave(save); lobbyClose(); }, recorded);
  expect(await page.evaluate(inspectDossier)).toEqual(after);
});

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
      await expect.poll(() => messages.slice(cursor).some(message => message.type === 'RESOURCE_COMMAND_ACK')).toBe(true);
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

function prepareHeadstone(room) {
  init('Q003', room ? ['Aldric', 'Lyra'] : ['Aldric']);
  const crypt = LOCS.find(tile => tile.id === 'L032');
  const cemetery = LOCS.find(tile => tile.id === 'L014');
  const quietRoad = g.encDeck.find(card => card.id === 'EN030');
  const coinPurse = g.searchDeck.find(card => card.id === 'SD002');
  if (!crypt || !cemetery || !quietRoad || !coinPurse) throw Error('Expected the authored Cemetery and its test encounter cards.');
  g.tiles = { '0,0': { ...crypt, revealed: true, revealResolved: true, visited: true, enemies: [] } };
  const legalEdge = legal(cemetery, { x: 0, y: 0 })[0];
  if (!legalEdge) throw Error('The printed Crypt and Cemetery do not allow a legal connection.');
  const key = `${legalEdge.x},${legalEdge.y}`;
  g.tiles[key] = { ...cemetery, edges: legalEdge.edges, revealed: true, revealResolved: true, visited: false, enemies: [], searchCount: 1 };
  g.hero = { x: 0, y: 0 };
  if (room) Object.assign(g.lyra, { x: 0, y: 0 });
  g.actions = 6;
  g.encDeck = [{ ...quietRoad, fixedSeverity: 1 }];
  g.searchDeck = [coinPurse];
  g.gold = 40;
  const coin = g.lootDeck.indexOf('LT099');
  if (coin < 0) throw Error('Expected a physical Ancient Coin in stock.');
  g.lootDeck.splice(coin, 1);
  g.lootDiscard.push(...g.lootDeck);
  g.lootDeck = ['LT099'];
  lobbySetMultiplayerControls('local', 'WEATHERED-HEADSTONE', 'Aldric');
  lobbyClose();
  render();
  const save = serializableGameState();
  save.adventureStarted32723 = save.game.adventureStarted32723 = true;
  return { key, save };
}

function inspectHeadstone(key, game = g) {
  const tile = game.tiles[key];
  const visit = (game.firstVisitCaches1061 || game.firstVisitCacheSolo1061)?.entries?.L014;
  return {
    gold: game.gold, searchCount: tile.searchCount, visited: tile.visited,
    bats: tile.enemies.filter(enemy => enemy.name === 'Giant Bat' && enemy.hp > 0).length,
    actions: game.actions,
    coins: (game.inventory.Aldric || []).filter(item => item.id === 'LT099').reduce((sum, item) => sum + item.qty, 0),
    lyraCoins: (game.inventory.Lyra || []).filter(item => item.id === 'LT099').reduce((sum, item) => sum + item.qty, 0),
    stock: game.lootDeck.filter(item => item === 'LT099').length, stage: visit?.stage || null,
  };
}

test('L014 solo naturally re-enters after Disturbed Graves and resolves a Weathered Headstone Search at its limit', async ({ page }) => {
  page.on('dialog', dialog => dialog.dismiss());
  await open(page);
  const { key } = await page.evaluate(prepareHeadstone, false);
  const cemetery = page.locator(`.tile[data-key="${key}"] .tname`);
  await cemetery.click();
  await expect.poll(() => page.evaluate(inspectHeadstone, key)).toMatchObject({ visited: false, bats: 1, stage: null });
  expect(await page.evaluate(() => pEnc)).toBeFalsy();
  for (let i = 0; i < 4 && (await page.evaluate(inspectHeadstone, key)).bats; i++) await page.locator('#attack').click();
  await expect.poll(() => page.evaluate(inspectHeadstone, key)).toMatchObject({ visited: false, bats: 0, stage: null });
  expect(await page.evaluate(() => pEnc)).toBeFalsy();
  await page.locator('.tile[data-key="0,0"] .tname').click();
  await cemetery.click();
  await page.waitForFunction(() => pEnc?.card?.id === 'EN030');
  await page.locator('#resolveEnc').click();
  const panel = page.locator('#weatheredHeadstone1061');
  await page.locator('#firstVisitDialog1061').getByRole('button', { name: /Decline/i }).click();
  await expect(panel).toContainText('Choose one reward.');
  const before = await page.evaluate(inspectHeadstone, key);
  await panel.getByRole('button', { name: 'Resolve 1 free Search card' }).click();
  await page.waitForFunction(() => pSearch?.card?.id === 'SD002' && pSearch.free && pSearch.consumeSearch === false);
  await expect(page.locator('#cancelSearch')).toBeHidden();
  await page.locator('#resolveSearch').click();
  await expect.poll(() => page.evaluate(inspectHeadstone, key)).toEqual({ ...before, gold: before.gold + 15, stage: 'resolved' });
  await expect(panel).toContainText('Reward claimed.');
});

test('L014 room Weathered Headstone grants one stocked Ancient Coin to its native entrant and persists', async ({ browser }) => {
  const [owner, peer] = await Promise.all([browser.newPage(), browser.newPage()]);
  try {
    for (const page of [owner, peer]) page.on('dialog', dialog => dialog.dismiss());
    await Promise.all([open(owner), open(peer)]);
    const { key, save } = await owner.evaluate(prepareHeadstone, true);
    const room = storeRoom(save);
    await joinRoom(owner, room.room, 'Aldric');
    await joinRoom(peer, room.room, 'Lyra');
    await owner.evaluate(() => ascRoomTurn33618.claim());
    await owner.waitForFunction(() => ascRoomTurn33618.state()?.turnHero === 'Aldric');
    const cemetery = owner.locator(`.tile[data-key="${key}"] .tname`);
    await cemetery.click();
    for (const page of [owner, peer]) await expect.poll(() => page.evaluate(inspectHeadstone, key)).toMatchObject({ visited: false, bats: 1, stage: null });
    for (let i = 0; i < 4 && (await owner.evaluate(inspectHeadstone, key)).bats; i++) {
      const hp = await owner.evaluate(key => g.tiles[key].enemies[0].hp, key);
      await owner.locator('#attack').click();
      await expect.poll(() => peer.evaluate(key => g.tiles[key].enemies[0]?.hp ?? 0, key)).toBeLessThan(hp);
    }
    await expect.poll(() => owner.evaluate(inspectHeadstone, key)).toMatchObject({ visited: false, bats: 0, stage: null });
    if (await owner.evaluate(() => ascRoomTurn33618.state()?.turnHero === 'Aldric')) {
      await owner.locator('#end').click();
    }
    await peer.evaluate(() => ascRoomTurn33618.claim());
    await peer.waitForFunction(() => ascRoomTurn33618.state()?.turnHero === 'Lyra');
    await peer.locator(`.tile[data-key="${key}"] .tname`).click();
    await peer.waitForFunction(() => pEnc?.card?.id === 'EN030');
    await peer.locator('#resolveEnc').click();
    const panel = peer.locator('#weatheredHeadstone1061');
    await peer.locator('#firstVisitDialog1061').getByRole('button', { name: /Decline/i }).click();
    await expect(panel).toContainText('Choose one reward.');
    const before = await peer.evaluate(inspectHeadstone, key);
    await panel.getByRole('button', { name: 'Gain 1 Ancient Coin' }).click();
    const expected = { ...before, lyraCoins: 1, stock: 0, stage: 'resolved' };
    for (const page of [owner, peer]) await expect.poll(() => page.evaluate(inspectHeadstone, key)).toEqual(expected);
    expect(inspectHeadstone(key, JSON.parse(readFileSync(room.file, 'utf8')).state.game)).toEqual(expected);
    await open(owner);
    await joinRoom(owner, room.room, 'Aldric');
    await expect.poll(() => owner.evaluate(inspectHeadstone, key)).toEqual(expected);
  } finally {
    await Promise.all([owner.close(), peer.close()]);
  }
});

test('CR118 forges one Night’s Whisper at the earned Legendary Forge in solo Downtime', async ({ page }) => {
  await open(page);
  const before = await page.evaluate(() => {
    init('Q036', ['Aldric']);
    lobbySetMultiplayerControls('local', 'NIGHTWHISPER-FORGE', 'Aldric');
    lobbyClose();
    const instance = 'night-whisper-forge-native';
    const outcome = { quest: 'Q036', event: 'WE012', day: 1, outcome: 'Completed' };
    Object.assign(g.campaign, {
      instanceId32537: instance, masterworksDowntime1061: true, masterworksDowntimeAuthority1061: instance,
      day: 2, downtime: true, campaignEnded: true, c3CampaignVictory: true, c3MountainHeartChoice: 'Harmonize',
      history: [outcome], lastQuestOutcome: outcome, professionMastery3280: { Enchanting: 10 },
      factionReputation3342: {}, afterQuestExplore32920: { active: false }, afterQuestExploreDismissed32920: { Q036: true },
    });
    g.campaign.questStatus.Q036 = 'Completed';
    for (const id of ['LT066', 'LT104', 'LT155']) {
      const stock = g.lootDeck.indexOf(id);
      if (stock < 0) throw Error('Expected the available physical ' + id);
      g.lootDeck.splice(stock, 1);
      addInventoryItem('Aldric', id, 'loot', 1);
    }
    g.gold = 400;
    render();
    return { gold: g.gold, actions: g.actions };
  });
  const recipe = await selectCrownRecipe(page, 'CR118');
  await expect(recipe).toContainText(/CR118 — Night.s Whisper/);
  for (const text of ['Void Crystal x1', 'Black Pearl x1', 'Eternal Forge Ember x1', '270 Gold']) await expect(recipe).toContainText(text);
  const craft = recipe.getByRole('button', { name: 'Craft', exact: true });
  await expect(craft).toBeDisabled();
  await page.getByRole('button', { name: 'Visit Legendary Forge', exact: true }).click();
  await craft.click();
  const result = await page.evaluate(() => buildSaveFile('Forged Night’s Whisper'));
  const game = result.state.game;
  expect(game.gold).toBe(before.gold - 270);
  expect(game.actions).toBe(before.actions);
  expect(game.lootDiscard.slice(-3)).toEqual(['LT066', 'LT104', 'LT155']);
  expect(game.inventory.Aldric.filter(row => row.id === 'EQ044')).toMatchObject([{ kind: 'equipment', qty: 1 }]);
  expect(game.craftedSpecials.filter(row => row.recipeId === 'CR118')).toMatchObject([{ resultId: 'EQ044', owner: 'Aldric' }]);
  await expect(craft).toBeDisabled();
  await open(page);
  await page.evaluate(save => { applyLoadedSave(save); lobbyClose(); }, result);
  expect(await page.evaluate(() => g.inventory.Aldric.filter(row => row.id === 'EQ044'))).toMatchObject([{ kind: 'equipment', qty: 1 }]);
});
