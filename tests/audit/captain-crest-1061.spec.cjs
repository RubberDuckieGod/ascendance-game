'use strict';

const { test, expect } = require('@playwright/test');
const fs = require('node:fs/promises');
const net = require('node:net');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { tmpdir } = require('node:os');

let server;
test.use({ actionTimeout: 12000 });
test.beforeAll(async () => {
  const dir = await fs.mkdtemp(path.join(tmpdir(), 'asc-captain-crest-'));
  const socket = net.createServer().listen(0, '127.0.0.1');
  await once(socket, 'listening');
  const { port } = socket.address();
  await new Promise(done => socket.close(done));
  const url = `http://127.0.0.1:${port}/`;
  const child = spawn(process.execPath, ['server.js'], { cwd: path.resolve(__dirname, '../..'),
    env: { ...process.env, PORT: String(port), ASCENDANCE_DATA_DIR: dir }, stdio: ['ignore', 'pipe', 'pipe'] });
  server = { dir, url, child, output: '' };
  for (const stream of [child.stdout, child.stderr]) stream.on('data', bytes => { server.output = (server.output + bytes).slice(-12000); });
  await expect.poll(async () => {
    if (child.exitCode !== null) throw Error(server.output);
    try { return (await fetch(url + 'health')).ok; } catch { return false; }
  }, { timeout: 15000 }).toBe(true);
});
test.afterAll(async () => {
  if (!server) return;
  const { dir, child } = server;
  if (child.exitCode === null && child.signalCode === null) {
    const exited = once(child, 'exit');
    child.kill('SIGTERM');
    await exited;
  }
  await fs.rm(dir, { recursive: true, force: true });
});

const falchion = { id: 'CR017', name: 'Goblin-Cleaver Falchion', materials: [['LT039', 2], ['LT073', 1]], gold: 45 };
const trophy = { id: 'CR185', name: 'Goblin Captain Trophy', materials: [['LT043', 1]], gold: 10 };

test('LT122 moves from the real Q001 Lookout Captain into Party Quest Items after a solo Attack', async ({ page }) => {
  page.on('dialog', async dialog => {
    if (dialog.type() !== 'prompt') return dialog.dismiss();
    const captain = dialog.message().split('\n').find(line => /\bGoblin Captain\b/.test(line));
    const option = captain?.match(/^\s*(\d+)/)?.[1];
    if (option) return dialog.accept(option);
    return dialog.dismiss();
  });
  await page.goto(server.url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.ascEnemyRuntime1074?.ready() && window.ascCaptainsOrders1061);
  await page.evaluate(() => {
    init('Q001', ['Rowan']);
    lobbySetMultiplayerControls('local', 'CAPTAIN-ORDERS-DRAFT', 'Rowan');
    lobbyClose();
    const stonebrook = g.tiles['0,0'], lookout = g.pool.find(tile => tile.id === 'L006');
    if (stonebrook?.id !== 'L000' || !lookout) throw Error('Expected the printed Q001 route and objective.');
    // This checkpoint is after the opening ordinary Enemy, before the first Lookout reveal.
    stonebrook.enemies = [];
    g.pool = [lookout];
    g.activeHero = 'Rowan';
    const deck = g.equipmentDecks.Rare, crossbow = deck.indexOf('EQ056');
    if (crossbow < 0) throw Error('Use the stocked Sniper Crossbow for the paid ranged attacks.');
    g.equipped.Rowan.Weapon = deck.splice(crossbow, 1)[0];
    Object.assign(runtimeHeroState('Rowan'), { actions: 3, x: 0, y: 0 });
    Math.random = () => 0.99;
    render();
  });
  const snapshot = () => page.evaluate(() => ({
    source: g.captainsOrdersSource1061, receipt: g.campaign.captainsOrders1061,
    items: [...g.partyQuestItems], inDeck: g.lootDeck.includes('LT122'), quest: g.campaign.questStatus.Q001 || 'Available',
    enemies: Object.values(g.tiles).find(tile => tile.id === 'L006')?.enemies.map(en => ({ id: en.workbookId, hp: en.hp })),
    actions: runtimeHeroState('Rowan').actions,
  }));
  expect(await snapshot()).toEqual({ items: [], inDeck: false, quest: 'Available', actions: 3 });
  await page.locator('#explore').click();
  await page.locator('#placements').getByRole('button', { name: 'Place S · rotate 0°', exact: true }).click();
  await expect.poll(snapshot).toMatchObject({ source: { stage: 'alive', stock: 'reserved' },
    enemies: [{ id: 'E006', hp: 10 }, { id: 'E004', hp: 4 }], actions: 2, items: [] });
  const source = (await snapshot()).source;
  for (let index = 0; index < 2; index++) {
    if ((await snapshot()).items.includes('LT122')) break;
    await page.locator('#attack').click();
    if (index === 0) await expect.poll(snapshot).toMatchObject({ actions: 1 });
  }
  await expect.poll(snapshot).toMatchObject({ items: ['LT122'], inDeck: false, source: { stage: 'awarded' },
    receipt: { uid: source.uid, itemId: 'LT122', hpAfter: 0, actor: 'Rowan' }, quest: 'Available' });
  const saved = await page.evaluate(() => buildSaveFile('Captain’s Orders'));
  expect(saved.state.game.campaign.captainsOrders1061.uid).toBe(source.uid);
  expect(saved.state.game.partyQuestItems).toEqual(['LT122']);
});

async function open(page) {
  page.on('dialog', dialog => dialog.dismiss());
  await page.goto(server.url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.ascEnemyRuntime1074?.ready() && window.ascDowntime33622);
}

function prepare({ recipe, room }) {
  init('Q001', room ? ['Aldric', 'Lyra'] : ['Aldric']);
  lobbySetMultiplayerControls('local', 'CAPTAIN-CREST-FIXTURE', 'Aldric');
  lobbyClose();
  const origin = g.tiles['0,0'];
  const lookout = g.pool.find(tile => tile.id === 'L006');
  if (origin?.id !== 'L000' || !lookout) throw Error('Expected the authored Q001 locations.');
  const captain = enemy('Captain');
  captain.hp = 1;
  Object.assign(origin, { edges: { E: true }, enemies: [captain], visited: true, firstVisitTriggered: true, revealResolved: true });
  Object.assign(lookout, { edges: { W: true }, enemies: [], visited: true, firstVisitTriggered: true, revealResolved: true });
  g.tiles['1,0'] = lookout;
  g.pool = g.pool.filter(tile => tile !== lookout);
  Object.assign(q001State(), { captainSpawned: true, lookoutRevealed: true, captainDefeated: false,
    rescued: 2, villagers: 2, lost: 0, fires: 0, resolved: false });
  Object.assign(g, { round: 3, phase: 'Hero Phase', activeHero: 'Aldric', hero: { x: 0, y: 0 }, actions: 3, gold: 100 });
  g.campaign.professionMastery3280 = { Blacksmithing: 2, Artificing: 2 };
  g.campaign.defeatedEnemyNames = [];
  g.campaign.goblinDefeatCount = 0;
  if (room) Object.assign(g.lyra, { x: 0, y: 0, actions: 0 });
  if (g.lootDeck.filter(id => id === 'LT078').length !== 1) throw Error('Expected exactly one printed Captain Crest.');
  // Start from the history of a carried copy. Neither the setup nor the kill claims an authored Loot grant.
  for (const [id, quantity] of [['LT078', 1], ...recipe.materials]) {
    for (let copy = 0; copy < quantity; copy++) {
      const index = g.lootDeck.indexOf(id);
      if (index < 0) throw Error('Missing physical item ' + id);
      g.lootDeck.splice(index, 1);
    }
    addInventoryItem('Aldric', id, 'loot', quantity);
  }
  if (g.equipmentDecks.Uncommon.filter(id => id === 'EQ112').length !== 1) throw Error('Expected the one physical Falchion.');
  Math.random = () => 0.99;
  render();
  const save = serializableGameState();
  save.adventureStarted32723 = save.game.adventureStarted32723 = true;
  if (room) {
    save.game.roomAuthority3300 = { version: '3.36.21', round: 3, phase: 'Hero Phase', turnHero: 'Aldric',
      started: { Aldric: true, Lyra: false }, actions: { Aldric: 3, Lyra: 0 }, startSeqByHero: { Aldric: 1, Lyra: 0 },
      passed: { Aldric: false, Lyra: false }, activationSeq: 1, seq: 4 };
  }
  return save;
}

function prepareWorkbench(prior) {
  const game = prior.game;
  init('Q025', game.partyHeroes);
  lobbySetMultiplayerControls('local', 'CAPTAIN-CREST-WORKBENCH', 'Aldric');
  lobbyClose();
  if (g.tiles['0,0']?.id !== 'L088') throw Error('Expected the printed Ironhaven Workbench provider.');
  Object.assign(g.tiles['0,0'], { enemies: [], revealed: true, visited: true, revealResolved: true });
  const completed = { quest: 'Q025', event: 'WE009', day: 1, outcome: 'Completed' };
  Object.assign(g.campaign, {
    day: 2, downtime: true, lastQuestOutcome: completed, history: [...(game.campaign.history || []), completed],
    instanceId32537: game.campaign.instanceId32537 || 'captain-crest-audit', defeatedEnemyNames: game.campaign.defeatedEnemyNames,
    goblinDefeatCount: game.campaign.goblinDefeatCount, professionMastery3280: game.campaign.professionMastery3280,
    afterQuestExplore32920: { active: false }, afterQuestExploreDismissed32920: { Q025: true },
  });
  Object.assign(g.campaign.questStatus, { Q001: 'Completed', Q025: 'Completed' });
  ascFirstVisit1061.campaignState(g).used.L088 = { hero: 'Aldric', quest: 'Q025', day: 1, declined: true };
  for (const field of ['inventory', 'gold', 'reputation', 'lootDeck', 'lootDiscard', 'equipmentDecks']) g[field] = game[field];
  g.hero = { x: 0, y: 0 };
  g.adventureStarted32723 = true;
  const save = serializableGameState();
  save.adventureStarted32723 = true;
  return save;
}

function inspect(game = g) {
  const quantity = id => game.inventory.Aldric.filter(row => row.id === id).reduce((total, row) => total + Number(row.qty), 0);
  return {
    actions: game.actions, gold: game.gold, crest: quantity('LT078'), crestStock: game.lootDeck.filter(id => id === 'LT078').length,
    steel: quantity('LT039'), banner: quantity('LT073'), planks: quantity('LT043'), falchion: quantity('EQ112'),
    falchionStock: game.equipmentDecks.Uncommon.filter(id => id === 'EQ112').length,
    discard: game.lootDiscard, victory: game.campaign.questStatus.Q001, defeats: game.campaign.defeatedEnemyNames || [],
    trophy: (game.craftedSpecials || []).filter(row => row.recipeId === 'CR185').map(({ recipeId, resultId, name, owner }) => ({ recipeId, resultId, name, owner })),
  };
}

async function join(page, code, hero, { downtime = false } = {}) {
  await page.evaluate(({ code, hero }) => {
    lobbySetMultiplayerControls('remote', code, hero);
    mpFreshNewGame32529 = false;
    mpConnect();
  }, { code, hero });
  await page.waitForFunction(downtime => mpJoinReady && mpConnected() && mpRoomRevision > 0 && (downtime
    ? g.campaign.downtime === true && g.tiles['0,0']?.id === 'L088'
    : document.body.dataset.ascAdventureActive === '1'), downtime, { timeout: 15000 });
  if (downtime) await page.evaluate(() => lobbyClose());
}

async function win(page, peers = []) {
  await page.evaluate(() => { Math.random = () => 0.99; });
  await page.locator('#attack').click();
  for (const player of [page, ...peers]) await expect.poll(() => player.evaluate(inspect))
    .toMatchObject({ victory: 'Completed', defeats: ['Goblin Captain'], crest: 1, crestStock: 0 });
  const proceed = page.getByRole('button', { name: 'Proceed to Downtime →', exact: true });
  if (await proceed.isVisible()) await proceed.click();
  for (const player of [page, ...peers]) await player.waitForFunction(() => g.campaign.downtime === true && !g.campaign.afterQuestExplore32920?.active);
}

async function openRecipe(page, recipe) {
  await page.getByRole('button', { name: 'Downtime: Shop / Sell / Trade / Craft / Equipment', exact: true }).click();
  await page.locator('#invTabDowntime').click();
  const activities = page.locator('[data-downtime-hero33622="Aldric"]');
  await activities.getByRole('button', { name: 'Craft', exact: true }).click();
  await expect(activities).toContainText('Chosen: Craft');
  await page.locator('#invTabCrafting').click();
  await page.locator('#craftSearch').fill(recipe.id);
  const card = page.locator('#craftingList .craftRecipe').filter({ hasText: `${recipe.id} — ${recipe.name}` });
  await expect(card).toContainText('Captain Crest x1');
  await expect(card).toContainText(`${recipe.gold} Gold`);
  return card.getByRole('button', { name: 'Craft', exact: true });
}

test('LT078 solo real Captain defeat unlocks CR017 and spends one Crest for the stocked Falchion', async ({ page }) => {
  test.setTimeout(60000);
  await open(page);
  await page.evaluate(prepare, { recipe: falchion, room: false });
  await win(page);
  const before = await page.evaluate(inspect);
  expect(before).toMatchObject({ crest: 1, steel: 2, banner: 1, falchionStock: 1 });
  const craft = await openRecipe(page, falchion);
  await craft.click();
  await expect.poll(() => page.evaluate(inspect)).toEqual({ ...before, gold: before.gold - 45,
    crest: 0, steel: 0, banner: 0, falchion: 1, falchionStock: 0,
    discard: [...before.discard, 'LT039', 'LT039', 'LT073', 'LT078'] });
  await expect(craft).toBeDisabled();
});

test('LT078 real Captain defeat and CR185 store the paid Trophy in two clients and after rejoin', async ({ browser }, info) => {
  test.setTimeout(90000);
  const [owner, peer] = await Promise.all([browser.newPage(), browser.newPage()]);
  const stamp = Date.now().toString(36).toUpperCase();
  const room = `CAPTAINCREST${stamp}`, questFile = path.join(server.dir, room + '.json');
  const workshop = `CRESTBENCH${stamp}`, workshopFile = path.join(server.dir, workshop + '.json');
  try {
    await Promise.all([open(owner), open(peer)]);
    const state = await owner.evaluate(prepare, { recipe: trophy, room: true });
    await fs.writeFile(questFile, JSON.stringify({ room, state }));
    await join(owner, room, 'Aldric');
    await join(peer, room, 'Lyra');
    await owner.waitForFunction(() => ascRoomTurn33618.state()?.turnHero === 'Aldric');
    await win(owner, [peer]);
    const defeated = JSON.parse(await fs.readFile(questFile, 'utf8')).state;
    expect(defeated.game.campaign.defeatedEnemyNames).toEqual(['Goblin Captain']);
    await Promise.all([open(owner), open(peer)]);
    const bench = await owner.evaluate(prepareWorkbench, defeated);
    await fs.writeFile(workshopFile, JSON.stringify({ room: workshop, state: bench }));
    await join(owner, workshop, 'Aldric', { downtime: true });
    await join(peer, workshop, 'Lyra', { downtime: true });
    const before = await owner.evaluate(inspect);
    expect(before).toMatchObject({ crest: 1, planks: 1, trophy: [], defeats: ['Goblin Captain'] });
    const button = await openRecipe(owner, trophy);
    await button.click();
    const after = { ...before, gold: before.gold - 10, crest: 0, planks: 0,
      trophy: [{ recipeId: 'CR185', resultId: 'Campaign', name: 'Goblin Captain Trophy', owner: 'Aldric' }],
      discard: [...before.discard, 'LT078', 'LT043'] };
    for (const page of [owner, peer]) await expect.poll(() => page.evaluate(inspect)).toEqual(after);
    expect(inspect(JSON.parse(await fs.readFile(workshopFile, 'utf8')).state.game)).toEqual(after);
    await open(peer);
    await join(peer, workshop, 'Lyra', { downtime: true });
    await expect.poll(() => peer.evaluate(inspect)).toEqual(after);
  } catch (error) {
    await info.attach('captain-trophy-server', { body: server.output, contentType: 'text/plain' });
    await fs.writeFile(info.outputPath('server.txt'), server.output);
    const clients = await Promise.all([owner, peer].map(page => page.evaluate(() => ({
      room: mpRoom, hero: mpRole, joining: mpJoinReady, revision: mpRoomRevision, status: $('#mpStatus').textContent,
      started: document.body.dataset.ascAdventureActive, quest: g.campaign.currentQuest, downtime: g.campaign.downtime,
    })).catch(() => null)));
    await fs.writeFile(info.outputPath('clients.json'), JSON.stringify(clients, null, 2));
    throw error;
  } finally {
    await Promise.all([owner.close(), peer.close()]);
  }
});
