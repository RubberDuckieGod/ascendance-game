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
  { id: 'LT110', name: 'Artisan Tools', quest: 'Q001', location: 'L047', source: 'Merchant Caravan', price: 20 },
  { id: 'LT111', name: 'Dragon Incense', quest: 'Q013', location: 'L059', source: 'Roadside Shrine', price: 35 },
  { id: 'LT112', name: 'Ancient Map Fragment', quest: 'Q003', location: 'L005', source: 'Ancient Ruins', price: 25 },
  { id: 'LT113', name: 'Royal Seal', quest: 'Q011', location: 'L025', source: 'Treasure Vault', price: null },
  { id: 'LT114', name: 'Merchant Ledger', quest: 'Q001', location: 'L047', source: 'Merchant Caravan', price: 30 },
  { id: 'LT115', name: 'Sealed Trade Contract', quest: 'Q001', location: 'L047', source: 'Merchant Caravan', price: 25 },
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

function prepareDrownedShrine() {
  init('Q051', ['Aldric']);
  const cavern = g.pool.find(tile => tile.id === 'L175');
  const shrine = g.pool.find(tile => tile.id === 'L177');
  const cache = g.searchDeck.find(card => card.id === 'SD001');
  const encounter = ascEncounterDeckRules33624.catalog(g).find(card => card.id === 'EN080');
  if (g.tiles['0,0'].id !== 'L174' || !cavern || shrine?.required !== 'Bell Cavern' || !cache || !encounter) {
    throw Error('Expected the authored Tidecave Mouth, Bell Cavern, Drowned Shrine, Hidden Cache and Ghost Signal.');
  }
  if (g.lootDeck.filter(id => id === 'LT111').length !== 1) throw Error('Expected the sole printed Dragon Incense.');
  g.tiles['0,0'].visited = true;
  g.tiles['0,-1'] = { ...cavern, revealed: true, revealResolved: true, visited: true, enemies: [] };
  g.hero = { x: 0, y: -1 };
  g.campaign.c56Quest.flags.revealed.L175 = true;
  g.pool = [shrine, ...g.pool.filter(tile => !['L175', 'L177'].includes(tile.id))];
  g.encDeck = [{ ...encounter, fixedSeverity: 1 }];
  g.encDiscard = [];
  g.forceNextEncounterSeverity320 = 1;
  g.searchDeck = [cache];
  g.lootDiscard.push(...g.lootDeck.filter(id => id !== 'LT111'));
  g.lootDeck = ['LT111'];
  Object.assign(g, { activeHero: 'Aldric', actions: 4, gold: 40 });
  lobbySetMultiplayerControls('local', 'DROWNED-SHRINE-INCENSE', 'Aldric');
  lobbyClose();
  render();
}

function inspectDrownedShrine() {
  const key = Object.keys(g.tiles).find(id => g.tiles[id].id === 'L177');
  return {
    tile: key,
    currentLocation: g.tiles[`${g.hero.x},${g.hero.y}`].id,
    round: g.round,
    actions: g.actions,
    searchCount: g.tiles[key]?.searchCount || 0,
    held: g.inventory.Aldric.filter(row => row.id === 'LT111').reduce((count, row) => count + row.qty, 0),
    stock: g.lootDeck.filter(id => id === 'LT111').length,
  };
}

test('LT111 solo explores the Drowned Shrine from Bell Cavern and keeps the paid Dragon Incense through reload', async ({ page }) => {
  page.on('dialog', dialog => dialog.dismiss());
  await open(page);
  await page.evaluate(prepareDrownedShrine);
  const read = () => page.evaluate(inspectDrownedShrine);
  const before = await read();
  expect(before).toMatchObject({ currentLocation: 'L175', stock: 1, held: 0, actions: 4 });
  const explore = page.locator('#explore');
  await expect(explore).toBeEnabled();
  await explore.evaluate(button => button.click());
  await page.waitForFunction(() => pLoc?.id === 'L177');
  await page.locator('#placements button').first().evaluate(button => button.click());
  await page.waitForFunction(() => !pLoc && Object.values(g.tiles).some(tile => tile.id === 'L177' && tile.revealResolved));
  const { tile } = await read();
  await page.locator(`.tile[data-key="${tile}"] .tname`).click();
  await page.waitForFunction(() => pEnc?.card?.id === 'EN080');
  await page.locator('#resolveEnc').click();
  const arrival = page.locator('#firstVisitDialog1061');
  await expect(arrival).toContainText('Borrowed Breath');
  await arrival.getByRole('button', { name: 'Decline this feature', exact: true }).click();
  await search(page);
  const earned = { tile, currentLocation: 'L177', round: before.round, actions: 1, searchCount: 1, held: 1, stock: 0 };
  await expect.poll(read).toEqual(earned);
  const save = await page.evaluate(() => buildSaveFile('Dragon Incense at Drowned Shrine'));
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.ascEnemyRuntime1074?.ready() && window.ascDowntime33622);
  await page.evaluate(payload => { lobbyClose(); applyLoadedSave(payload); }, save);
  await expect.poll(read).toEqual(earned);
});

async function checkMerchantSale(page, row, before) {
  await page.getByRole('button', { name: 'Downtime: Shop / Sell / Trade / Craft / Equipment', exact: true }).click();
  await page.locator('#invTabInventory').click();
  const item = page.locator('#inventoryList .invCard').filter({ hasText: row.name });
  if (row.price === null) {
    await expect(item).toBeVisible();
    await expect(item.getByRole('button', { name: /^Sell\b/ })).toHaveCount(0);
    return before;
  }
  await item.getByRole('button', { name: `Sell ${row.price}`, exact: true }).click();
  await expect(item).toHaveCount(0);
  return { ...before, gold: before.gold + row.price, held: 0 };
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
  await open(page);
  await page.evaluate(save => { applyLoadedSave(save); lobbyClose(); }, saved);
  await expect.poll(() => page.evaluate(hoardCatalog)).toEqual(after);
  await page.getByRole('button', { name: 'Downtime: Shop / Sell / Trade / Craft / Equipment', exact: true }).click();
  await page.locator('#invTabInventory').click();
  await page.locator('#campaignTrophyList1061').getByRole('button', { name: 'Cataloged Dragonlord Hoard', exact: true }).click();
  await expect(page.locator('#craftingTreeDialog1061')).toContainText('Records the Cataloged Dragonlord Hoard in Campaign Trophies.');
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

test('Earned Q001 Orders and Ledger carry into Q004 and pay the Dossier at Stonebrook', async ({ page }, info) => {
  test.setTimeout(95000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.stack || error.message));
  page.on('dialog', dialog => dialog.dismiss());
  await open(page);
  await page.waitForFunction(() => window.ascQuestTransition33626?.ready() && window.ascWorldEventChain33627?.ready());
  await page.evaluate(() => {
    init('Q001', ['Aldric']);
    lobbySetMultiplayerControls('local', 'DOSSIER-PROGRESSION', 'Aldric');
    lobbyClose();
    // Begin from an ongoing Q001 after completing Q002, clearing the opening fight and rescuing two villagers.
    const town = g.tiles['0,0'], caravan = g.pool.find(tile => tile.id === 'L047');
    const lookout = g.pool.find(tile => tile.id === 'L006'), cache = g.searchDeck.find(card => card.id === 'SD001');
    if (town?.id !== 'L000' || !caravan || !lookout || !cache || !valid(cache, caravan)) throw Error('Expected the printed Q001 Locations and Hidden Cache.');
    Object.assign(town, { enemies: [], revealed: true, visited: true });
    g.tiles['0,-1'] = { ...caravan, revealed: true, revealResolved: true, visited: true, enemies: [] };
    const completed = { quest: 'Q002', outcome: 'Completed', event: 'WE001', day: 1 };
    Object.assign(g.campaign, { day: 2, history: [completed], lastQuestOutcome: completed,
      questStatus: { Q001: 'Available', Q002: 'Completed' }, professionMastery3280: { Artificing: 4 } });
    Object.assign(q001State(), { rescued: 2, villagers: 2, lost: 0, fires: 0 });
    Object.assign(g, { hero: { x: 0, y: -1 }, actions: 5, gold: 100, pool: [lookout], searchDeck: [cache], encDeck: [] });
    const crossbow = g.equipmentDecks.Rare.indexOf('EQ056');
    const armor = g.equipmentDecks.Epic.indexOf('EQ093');
    if (crossbow < 0 || armor < 0 || g.lootDeck.filter(item => item === 'LT114').length !== 1) throw Error('Expected physical Equipment and Merchant Ledger stock.');
    g.equipped.Aldric = { Weapon: g.equipmentDecks.Rare.splice(crossbow, 1)[0], Armor: g.equipmentDecks.Epic.splice(armor, 1)[0],
      Shield: null, Offhand: null, Accessory: [] };
    const supplies = g.lootDeck.filter(item => item === 'LT003');
    if (supplies.length < 2) throw Error('Expected two physical Greater Healing Potions.');
    g.inventory.Aldric.push({ id: 'LT003', key: 'loot:LT003', kind: 'loot', qty: 2 });
    const remaining = [...g.lootDeck];
    for (let copy = 0; copy < 2; copy++) remaining.splice(remaining.indexOf('LT003'), 1);
    g.lootDiscard.push(...remaining.filter(item => item !== 'LT114'));
    g.lootDeck = ['LT114'];
    Math.random = () => 0.99;
    render();
  });
  async function click(control) {
    await expect(control).toBeEnabled();
    await control.evaluate(element => element.click(), undefined, { timeout: 12000 });
  }
  async function explore(name, direction) {
    await click(page.locator('#explore'));
    await expect(page.locator('#locName')).toContainText(name);
    await click(page.locator('#placements').getByRole('button', { name: new RegExp(`^Place ${direction} ·`) }).first());
  }
  async function resolveTravel() {
    const travel = page.locator('#resolveEnc');
    if (await travel.isVisible()) await travel.click();
  }
  const afterQuest = page.getByRole('button', { name: /Proceed to Downtime/ });
  const pass = page.locator('#end');
  const read = () => page.evaluate(() => ({
    instance: g.campaign.instanceId32537, quest: g.campaign.currentQuest, event: g.campaign.activeEvent,
    status: g.campaign.questStatus[g.campaign.currentQuest] || 'Available', downtime: g.campaign.downtime,
    round: g.round, phase: g.phase, position: [g.hero.x, g.hero.y], actions: g.actions, health: g.hp, gold: g.gold,
    lastOutcome: g.campaign.lastQuestOutcome,
    attempts: g.campaign.history.map(({ quest, outcome }) => ({ quest, outcome })),
    inventory: (g.inventory.Aldric || []).filter(item => item.id === 'LT114').reduce((sum, item) => sum + item.qty, 0),
    stock: g.lootDeck.filter(id => id === 'LT114').length, ledgerDiscard: g.lootDiscard.filter(id => id === 'LT114').length,
    healing: g.inventory.Aldric.find(item => item.id === 'LT003')?.qty || 0,
    healingDiscard: g.lootDiscard.filter(id => id === 'LT003').length,
    documents: g.partyQuestItems.filter(id => ['LT121', 'LT122'].includes(id)).sort(),
    orders: g.campaign.captainsOrders1061, journal: g.campaign.q004ScoutJournal1061,
    trails: g.campaign.genericQuest?.counters?.trails, hasCamp: g.pool.some(tile => tile.id === 'L019'),
    heldCamp: g.campaign.genericQuest?.flags?.[ascQ004ScoutJournal1061.campField]?.id,
    defeated: g.campaign.defeatedEnemyNames || [],
    dossier: g.craftedSpecials?.find(row => row.recipeId === 'CR174')?.name,
  }));
  async function waitForHeroAction({ aftermath = false } = {}) {
    try {
      await expect.poll(async () => {
        const decline = page.locator('#declineReaction');
        if (await decline.isVisible()) await click(decline);
        const stage = await read();
        return !aftermath && stage.status === 'Completed' || stage.phase === 'Hero Phase' && stage.actions > 0;
      }, { timeout: 12000 }).toBe(true);
    } catch (error) {
      const details = await page.evaluate(() => ({ log: g.adventureLog.slice(0, 10), phase: g.phase, actions: g.actions,
        pending: pEnc?.card?.id || pLoc?.id, overlay: document.querySelector('#reactionOverlay:not(.hidden)')?.textContent }));
      throw Error(JSON.stringify({ ...details, errors }), { cause: error });
    }
  }
  async function recoverIfNeeded() {
    const before = await read();
    if (before.phase !== 'Hero Phase' || before.actions <= 0 || before.health > 7 || !before.healing) return;
    await page.evaluate(() => openInventoryScreen('inventory'));
    const inventory = page.locator('#inventoryOverlay');
    const potions = inventory.locator('.invCard').filter({ hasText: 'LT003' });
    await potions.getByRole('button', { name: 'Use', exact: true }).click();
    await expect.poll(read).toMatchObject({ healing: before.healing - 1, healingDiscard: before.healingDiscard + 1 });
    await inventory.getByRole('button', { name: 'Close', exact: true }).click();
    await waitForHeroAction({ aftermath: before.status === 'Completed' });
  }
  const battle = () => page.evaluate(() => {
    let chief;
    for (const [tileKey, tile] of Object.entries(g.tiles)) {
      const enemy = livingEnemies(tile).find(enemy => enemy.enemyId === 'E010' || enemy.workbookId === 'E010');
      if (enemy) { chief = { tile: tileKey, hp: enemy.hp }; break; }
    }
    const hero = heroPos('Aldric'), origin = g.tiles[key(hero.x, hero.y)];
    return { hero, origin: origin.id, actions: g.actions, phase: g.phase, chief,
      weapon: g.equipped.Aldric.Weapon, targets: enemiesInWeaponRange('Aldric').map(row => row.en.name),
      engaged: livingEnemies(origin).map(enemy => enemy.name), busy: busy(), conditions: g.conditions,
      chiefProof: g[ascQ004ScoutJournal1061.chiefField], outcome: g.campaign.lastQuestOutcome, attempts: g.campaign.history,
      health: g.hp, ledger: g.inventory.Aldric.filter(item => item.id === 'LT114'),
      stock: g.lootDeck.filter(id => id === 'LT114').length, discard: g.lootDiscard.filter(id => id === 'LT114').length,
      board: Object.fromEntries(Object.entries(g.tiles).map(([tileKey, tile]) => [tileKey, tile.id])), log: g.adventureLog.slice(0, 24),
      prompts: { location: pLoc?.id, encounter: pEnc?.card?.id, search: pSearch?.card?.id },
      adjacent: neighbors(hero.x, hero.y).map(point => key(point.x, point.y)) };
  });
  async function attackWhenReady(target) {
    const attack = page.locator('#attack');
    try {
      await expect.poll(async () => {
        const decline = page.locator('#declineReaction');
        if (await decline.isVisible()) await click(decline);
        return await attack.isEnabled();
      }, { timeout: 12000 }).toBe(true);
    } catch (error) {
      throw Error(JSON.stringify({ ...await battle(), errors }), { cause: error });
    }
    const before = await read();
    const {hero,targets} = await page.evaluate(() => ({hero:controlledHero(),
      targets:basicAttackTargetOptions('Aldric').map(row=>row.en.name)}));
    expect(hero).toBe('Aldric');
    expect(targets).toContain(target);
    await click(attack);
    if(targets.length>1){
      const choice=page.getByRole('dialog',{name:'Choose attack target',exact:true});
      await choice.getByRole('button',{name:target,exact:true}).first().click();
      await expect(choice).toBeHidden();
    }
    await expect.poll(async()=>{
      const after=await read();
      return after.actions<before.actions||after.round>before.round||
        after.phase!==before.phase||after.status!==before.status;
    }).toBe(true);
  }

  await test.step('Search the real Caravan, defeat the real Lookout Captain and complete Q001', async () => {
    await search(page);
    await expect.poll(read).toMatchObject({ quest: 'Q001', event: 'WE001', inventory: 1, stock: 0, actions: 4, documents: [] });
    await click(page.locator('#board .tile[data-key="0,0"] .tname'));
    await expect.poll(read).toMatchObject({ position: [0, 0], actions: 3 });
    await resolveTravel();
    await explore('Goblin Lookout', 'S');
    for (let hit = 0; hit < 2 && (await read()).status !== 'Completed'; hit++) await attackWhenReady('Goblin Captain');
    await expect.poll(read).toMatchObject({ status: 'Completed', documents: ['LT122'], inventory: 1,
      orders: { location: 'L006', itemId: 'LT122', actor: 'Aldric' } });
    await afterQuest.click();
    await expect.poll(read).toMatchObject({ downtime: true });
  });

  const q001 = await read();
  await test.step('Advance World Events normally and earn the first Q004 Scout Journal', async () => {
    await page.locator('#questTransition').getByRole('button', { name: 'Advance to WE002', exact: true }).click();
    await expect.poll(read).toMatchObject({ event: 'WE002', documents: ['LT122'], inventory: 1, orders: q001.orders });
    if ((await read()).downtime) {
      await page.locator('#questTransition').getByRole('button', { name: /^Begin Q004/ }).click();
      const briefing = page.locator('#questNarrativeBegin3341');
      if (await briefing.isVisible()) await briefing.click();
    }
    await expect.poll(read).toMatchObject({ instance: q001.instance, quest: 'Q004', event: 'WE002', downtime: false,
      round: 1, inventory: 1, documents: ['LT122'], orders: q001.orders, hasCamp: false, heldCamp: 'L019' });
    await page.evaluate(() => {
      const route = ['L010', 'L003', 'L007'];
      const opening = route.map(id => g.pool.find(tile => tile.id === id));
      if (opening.some(tile => !tile)) throw Error('Expected the authored Forest route to the Q004 War Camp.');
      g.pool = [...opening, ...g.pool.filter(tile => !route.includes(tile.id))];
      const shrine = g.encDeck.findIndex(card => card.id === 'EN020');
      if (shrine < 0) throw Error('Expected the authored Forest Shrine Encounter.');
      g.encDeck.unshift(g.encDeck.splice(shrine, 1)[0]);
      // Keep the full authored deck. Roll the first legal Camp insertion slot and keep both sides' dice deterministic.
      Math.random = () => {
        const quest = g.campaign.genericQuest;
        const releasingCamp = quest?.counters?.trails === 3 && quest.flags?.[ascQ004ScoutJournal1061.campField];
        return g.phase === 'World Phase' || releasingCamp ? 0.01 : 0.99;
      };
      render();
    });
    await explore('Goblin Encampment', 'E');
    await attackWhenReady('Goblin Scout');
    await expect.poll(read).toMatchObject({ quest: 'Q004', trails: 1, documents: ['LT121', 'LT122'],
      journal: { sourceTileKey: '1,0' }, inventory: 1 });
    await attackWhenReady('Goblin Scout');
    await expect.poll(async () => { const stage = await read(); return stage.round >= 2 && stage.phase === 'Hero Phase' && stage.actions >= 3; }).toBe(true);
  });

  await test.step('Follow the three trails, defeat the actual Q004 War Chief and enter Downtime', async () => {
    await page.locator('#board .tile[data-key="1,0"] .tname').click();
    await expect.poll(read).toMatchObject({ position: [1, 0] });
    await expect(page.locator('#encName')).toContainText('Forest Shrine');
    await resolveTravel();
    await expect.poll(() => page.evaluate(() => g.encDiscard.some(card => card.id === 'EN020'))).toBe(true);
    await explore('Woodland Clearing', 'N');
    await explore('Abandoned Campsite', 'E');
    await expect.poll(read).toMatchObject({ trails: 3, hasCamp: true, documents: ['LT121', 'LT122'] });
    await waitForHeroAction();
    await recoverIfNeeded();
    // The forest patrols can reach the Encampment during the real Enemy Phase.
    // Clear any enemies engaging Aldric before taking the last Explore action.
    const exploreButton = page.locator('#explore');
    for (let fight = 0; fight < 8 && !await exploreButton.isEnabled(); fight++) {
      const blocking = await page.evaluate(() => livingEnemies(g.tiles[key(g.hero.x, g.hero.y)])[0]?.name);
      if (!blocking) break;
      await attackWhenReady(blocking);
      await waitForHeroAction();
      await recoverIfNeeded();
    }
    await click(exploreButton);
    await expect(page.locator('#locName')).toContainText('Goblin War Camp');
    await click(page.locator('#placements').getByRole('button', { name: /^Place / }).first());
    await expect.poll(battle).toMatchObject({ chief: { hp: expect.any(Number) }, weapon: 'EQ056' });
    for (let hit = 0; hit < 9; hit++) {
      const stage = await read();
      if (stage.attempts.some(attempt => attempt.quest === 'Q004' && attempt.outcome === 'Failed')) {
        throw Error(JSON.stringify({ ...await battle(), errors }));
      }
      if (stage.status === 'Completed' || stage.defeated.includes('Goblin War Chief')) break;
      await waitForHeroAction();
      await recoverIfNeeded();
      let scene = await battle();
      if (!scene.targets.includes('Goblin War Chief') && !scene.engaged.length && scene.adjacent.includes(scene.chief?.tile)) {
        await click(page.locator(`#board .tile[data-key="${scene.chief.tile}"] .tname`));
        await resolveTravel();
        await waitForHeroAction();
        scene = await battle();
      }
      const target = scene.engaged.length && !scene.engaged.includes('Goblin War Chief') ? scene.engaged[0] : 'Goblin War Chief';
      await attackWhenReady(target);
    }
    try {
      await expect.poll(read).toMatchObject({ status: 'Completed', inventory: 1, documents: ['LT121', 'LT122'],
        orders: q001.orders, defeated: expect.arrayContaining(['Goblin War Chief']) });
      expect((await battle()).chiefProof.defeat.hpAfter).toBe(0);
    } catch (error) {
      throw Error(JSON.stringify({ ...await battle(), errors }), { cause: error });
    }
    await expect(afterQuest).toBeVisible();
    // Stonebrook facilities require the Hero physically in L000. Use the retained map after victory.
    for (let action = 0; action < 10; action++) {
      const current = await battle();
      if (current.origin === 'L000' && !current.engaged.length) break;
      await waitForHeroAction({ aftermath: true });
      await recoverIfNeeded();
      const scene = await battle();
      if (scene.engaged.length) {
        const target = scene.engaged.find(name => scene.targets.includes(name));
        if (target) await attackWhenReady(target);
        else await click(pass);
        continue;
      }
      if (scene.origin === 'L000') break;
      const homeward = await page.evaluate(() => {
        const p = heroPos('Aldric');
        return neighbors(p.x, p.y).filter(point => distance(point.x, point.y, 0, 0) < distance(p.x, p.y, 0, 0))
          .sort((left, right) => distance(left.x, left.y, 0, 0) - distance(right.x, right.y, 0, 0))[0];
      });
      if (!homeward) throw Error(JSON.stringify(await battle()));
      await click(page.locator(`#board .tile[data-key="${homeward.x},${homeward.y}"] .tname`));
      await resolveTravel();
      if ((await read()).phase === 'Hero Phase' && (await read()).actions === 0 && await pass.isEnabled()) await click(pass);
    }
    await expect.poll(read).toMatchObject({ position: [0, 0], status: 'Completed', inventory: 1 });
    await expect.poll(battle).toMatchObject({ origin: 'L000', engaged: [] });
    await afterQuest.click();
    await expect.poll(read).toMatchObject({ downtime: true });
  });

  await test.step('Spend all three earned documents at the real Stonebrook Downtime and reload', async () => {
    await page.getByRole('button', { name: 'Downtime: Shop / Sell / Trade / Craft / Equipment', exact: true }).click();
    await page.locator('#invTabDowntime').click();
    await page.locator('[data-downtime-hero33622="Aldric"]').getByRole('button', { name: 'Craft', exact: true }).click();
    await page.locator('#invTabCrafting').click();
    await page.locator('#craftSearch').fill('CR174');
    const card = page.locator('#craftingList .craftRecipe').filter({ hasText: 'CR174 — Goblin Intelligence Dossier' });
    await expect(card.locator('.craftMeta')).toContainText('Tier III · Downtime · 20 Gold · Tool: Stonebrook');
    const before = await read();
    const craft = card.getByRole('button', { name: 'Craft', exact: true });
    if (!await craft.isEnabled()) {
      const service = await page.evaluate(() => {
        const town = g.tiles['0,0'];
        return { quote: ascDowntimeRules33622.craftState(g, 'Aldric', 'CR174'),
          site: ascFirstVisit1061.serviceAvailable(g, { id: 'L000', key: '0,0', hero: 'Aldric' }),
          town: { id: town.id, revealed: town.revealed, locked: town.locked, serviceDisabled: town.serviceDisabled,
            functional: town.functional, foes: livingEnemies(town).map(enemy => enemy.name) },
          access: g.campaign.serviceAccess };
      });
      throw Error(JSON.stringify({ service, before, display: await card.innerText() }));
    }
    await craft.click();
    const crafted = { gold: before.gold - 20, actions: before.actions, documents: [], inventory: 0, stock: 0, ledgerDiscard: 1,
      orders: q001.orders, journal: before.journal, dossier: 'Goblin Intelligence Dossier' };
    await expect.poll(read).toMatchObject(crafted);
    const settled = await read();
    await expect(craft).toBeDisabled();
    const saved = await page.evaluate(() => buildSaveFile('Earned Goblin Intelligence Dossier'));
    await open(page);
    await page.evaluate(save => { applyLoadedSave(save); lobbyClose(); }, saved);
    const reopened = await read();
    expect(reopened).toMatchObject(crafted);
    await info.attach('cr174-earned-intelligence-dossier', {contentType:'application/json',
      body:JSON.stringify({q001,before,settled,reopened})});
  });
});

for (const row of cases) {
  const soloSale = row.price === null ? 'sale protection preserve its only copy' : 'sale transfer its only copy';
  test(`${row.id} ${row.source} paid Hidden Cache and Stonebrook ${soloSale} in solo`, async ({ page }, info) => {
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
    const after = await checkMerchantSale(page, row, beforeSale);
    await expect.poll(() => page.evaluate(inspect, row.id)).toEqual(after);
    const file = await page.evaluate(() => buildSaveFile('Trade Good after a merchant visit'));
    await page.evaluate(save => { closeInventory(); applyLoadedSave(save); lobbyClose(); }, file);
    await expect.poll(() => page.evaluate(inspect, row.id)).toEqual(after);
    await info.attach('trade-ingredient-proof', { body: JSON.stringify({ row, before, acquired, after }), contentType: 'application/json' });
  });

  const roomSale = row.price === null ? 'sale protection' : 'sale';
  test(`${row.id} ${row.source} paid Hidden Cache and Stonebrook ${roomSale} preserve canonical stock in two clients`, async ({ browser }, info) => {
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
      stage = 'check ordinary sale of the exact item at Stonebrook';
      const after = await checkMerchantSale(owner, row, beforeSale);
      for (const page of [owner, peer]) await expect.poll(() => page.evaluate(inspect, row.id)).toEqual(after);
      if (row.price !== null) {
        await expect.poll(() => messages.slice(cursor).some(message => message.type === 'RESOURCE_COMMAND_ACK')).toBe(true);
      }
      expect(inspect(row.id, JSON.parse(readFileSync(town.file, 'utf8')).state.game)).toEqual(after);
      stage = 'rejoin after the merchant visit';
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

function prepareNightMarket(hosted) {
  const party = hosted ? ['Aldric', 'Lyra'] : ['Aldric'];
  init('Q014', party);
  const valewatch = g.tiles['0,0'];
  if (valewatch?.id !== 'L051' || g.lootDeck.filter(card => card === 'LT111').length !== 1) {
    throw Error('Expected the printed Valewatch hub and sole ordinary Dragon Incense card.');
  }
  const completed = { quest: 'Q014', event: 'WE005', day: 2, outcome: 'Completed' };
  // This fixture starts with an eligible saved standing. The room test owns the paid Quest predecessor.
  Object.assign(g.campaign, { day: 3, downtime: true, lastQuestOutcome: completed, history: [completed],
    factionReputation3342: { nightglass: 5 }, serviceAccess: { L051: true }, afterQuestExplore32920: { active: false },
    afterQuestExploreDismissed32920: { Q014: true } });
  g.campaign.questStatus.Q014 = 'Completed';
  ascFirstVisit1061.campaignState(g).used.L051 = { hero: 'Aldric', quest: 'Q013', day: 1, declined: true };
  Object.assign(valewatch, { revealed: true, revealResolved: true, visited: true, enemies: [] });
  Object.assign(g, { hero: { x: 0, y: 0 }, actions: 0, activeHero: 'Aldric', gold: 100, reputation: 0 });
  if (hosted) Object.assign(g.lyra, { x: 0, y: 0, actions: 0 });
  lobbySetMultiplayerControls('local', 'NIGHT-MARKET-INCENSE', 'Aldric');
  lobbyClose();
  render();
  const state = serializableGameState();
  state.adventureStarted32723 = state.game.adventureStarted32723 = true;
  return state;
}

function inspectNightMarket(game = g) {
  const id = 'LT111', rules = ascDowntimeResourceRules33622;
  const count = hero => (game.inventory[hero] || []).filter(row => row.id === id)
    .reduce((sum, row) => sum + Number(row.qty), 0);
  const stock = game.lootDeck.filter(card => card === id).length;
  const receipt = game.campaign.repPerks3360?.downtime?.[`nightMarket:${ascMasterworksDowntime1061.token(game)}`]?.nightMarket;
  return { hub: game.tiles['0,0'].id, standing: game.campaign.factionReputation3342.nightglass,
    quest: game.campaign.currentQuest, downtime: game.campaign.downtime, gold: game.gold, actions: game.actions,
    owner: count('Aldric'), peer: count('Lyra'), stock, otherStock: game.lootDeck.filter(card => card !== id),
    receipt: receipt ?? false, quote: rules.nightMarketQuote(game, 'Aldric') };
}

async function findNightMarketListing(page) {
  await page.getByRole('button', { name: 'Downtime: Shop / Sell / Trade / Craft / Equipment', exact: true }).click();
  await page.locator('#invTabMerchant').click();
  await page.locator('#merchantSearch3351').fill('Dragon Incense');
  return page.locator('#merchantList .invCard').filter({ hasText: 'Dragon Incense' });
}

for (const hosted of [false, true]) test(`LT111 ${hosted ? 'hosted' : 'solo'} Exalted Valewatch Merchant buys the stocked Dragon Incense once`, async ({ browser }, info) => {
  const owner = await browser.newPage(), peer = hosted ? await browser.newPage() : null;
  const dialogs = [];
  try {
    owner.on('dialog', dialog => {
      if (!hosted && dialog.type() === 'prompt' && dialog.message() === 'Name this save game:') {
        return dialog.accept('Valewatch Dragon Incense');
      }
      dialogs.push(dialog.message());
      return dialog.dismiss();
    });
    await open(owner);
    const seed = await owner.evaluate(prepareNightMarket, hosted);
    let market;
    if (hosted) {
      market = storeRoom(seed);
      await open(peer);
      await joinRoom(owner, market.room, 'Aldric');
      await joinRoom(peer, market.room, 'Lyra');
    }
    const read = page => page.evaluate(inspectNightMarket);
    const before = await read(owner);
    expect(before).toMatchObject({ hub: 'L051', standing: 5, quest: 'Q014', downtime: true, gold: 100,
      owner: 0, peer: 0, stock: 1, receipt: false, quote: { itemId: 'LT111', price: 75 } });
    await owner.evaluate(() => {
      window.nightMarketRequests = [];
      const send = WebSocket.prototype.send;
      WebSocket.prototype.send = function (data) {
        if (typeof data === 'string') {
          const packet = JSON.parse(data);
          if (packet.type === 'DOWNTIME_COMMAND' && packet.data?.op === 'BUY_NIGHT_MARKET_LOOT_1061') {
            nightMarketRequests.push(packet.data);
          }
        }
        return send.apply(this, arguments);
      };
    });
    const listing = await findNightMarketListing(owner);
    await expect(listing).toHaveCount(1);
    await expect(listing).toContainText('LT111 · Trade Good · Rare · Buy 75 Gold · Night Market');
    await listing.getByRole('button', { name: 'Buy 75', exact: true }).click();
    const expected = { ...before, gold: 25, owner: 1, stock: 0, receipt: true,
      quote: { error: 'The party already used this Night Market offer this Downtime.' } };
    await expect.poll(() => read(owner)).toEqual(expected);
    await expect(listing).toHaveCount(0);
    const requests = await owner.evaluate(() => nightMarketRequests);
    const after = await read(owner);
    let saved;
    if (hosted) {
      expect(requests).toEqual([expect.objectContaining({ hero: 'Aldric', itemId: 'LT111', quotedPrice: 75,
        token: before.quote.token, baseResourceSeq: expect.any(Number) })]);
      await expect.poll(() => read(peer)).toEqual(expected);
      const disk = JSON.parse(readFileSync(market.file, 'utf8')).state.game;
      saved = await owner.evaluate(inspectNightMarket, disk);
      expect(saved).toEqual(expected);
      await owner.reload({ waitUntil: 'domcontentloaded' });
      await owner.waitForFunction(() => window.ascEnemyRuntime1074?.ready() && window.ascDowntime33622);
      await joinRoom(owner, market.room, 'Aldric');
    } else {
      expect(requests).toEqual([]);
      const downloaded = owner.waitForEvent('download');
      await owner.evaluate(() => saveGameFile());
      const file = await downloaded, path = await file.path();
      expect(file.suggestedFilename()).toBe('Valewatch-Dragon-Incense.ascendance.json');
      const disk = JSON.parse(readFileSync(path, 'utf8'));
      saved = await owner.evaluate(inspectNightMarket, disk.state.game);
      expect(saved).toEqual(expected);
      await owner.reload({ waitUntil: 'domcontentloaded' });
      await owner.waitForFunction(() => window.ascEnemyRuntime1074?.ready() && window.ascDowntime33622);
      const choosing = owner.waitForEvent('filechooser');
      await owner.evaluate(() => {lobbySetMultiplayerControls('local', '', 'Aldric');lobbyClose();loadGameFile();});
      await (await choosing).setFiles(path);
      await expect(owner.locator('#syncStatus')).toContainText('Loaded · Valewatch Dragon Incense');
    }
    await expect.poll(() => read(owner)).toEqual(expected);
    await expect(await findNightMarketListing(owner)).toHaveCount(0);
    expect(dialogs).toEqual([]);
    await info.attach('lt111-night-market-finite-purchase', { contentType: 'application/json',
      body: JSON.stringify({ hosted, before, after, saved, restored: await read(owner), requests, dialogs }) });
  } finally {
    await owner.close();
    await peer?.close();
  }
});
