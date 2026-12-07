const {test, expect} = require('@playwright/test');
const fs = require('node:fs/promises');
const {tmpdir} = require('node:os');
const path = require('node:path');
const net = require('node:net');
const {spawn} = require('node:child_process');
const {once} = require('node:events');

async function isolatedServer() {
 const dir = await fs.mkdtemp(path.join(tmpdir(), 'ascendance-stash-allocation-'));
 const listener = net.createServer();
 listener.listen(0, '127.0.0.1');
 await once(listener, 'listening');
 const {port} = listener.address();
 await new Promise((resolve, reject) => listener.close(error => error ? reject(error) : resolve()));
 const url = `http://127.0.0.1:${port}/`;
 const child = spawn(process.execPath, ['server.js'], {
  cwd: path.resolve(__dirname, '../..'), env: {...process.env, PORT: String(port), ASCENDANCE_DATA_DIR: dir},
  stdio: ['ignore', 'pipe', 'pipe'],
 });
 let output = '';
 for (const stream of [child.stdout, child.stderr]) stream.on('data', data => {output = (output + data).slice(-5000);});
 async function close() {
  if (child.exitCode === null && !child.signalCode) {
   const ended = once(child, 'exit');
   child.kill('SIGTERM');
   await ended;
  }
  await fs.rm(dir, {recursive: true, force: true});
 }
 try {
  await expect.poll(async () => {
   if (child.exitCode !== null) throw Error(output);
   try {return (await fetch(url + 'health')).ok;} catch (_) {return false;}
  }, {timeout: 15000}).toBe(true);
  return {dir, url, close};
 } catch (error) {await close(); throw error;}
}

async function load(page, server) {
 await page.goto(server.url, {waitUntil: 'domcontentloaded'});
 await page.waitForFunction(() => window.ascPartyStashUI1061 && window.ascPartyStashAllocation1061);
}

async function fixture(page, downtime, restrictions = false, {quest = 'Q027', site = null} = {}) {
 return page.evaluate(({downtime, restrictions, quest, site}) => {
  init(quest, ['Aldric', 'Lyra', 'Rowan']);
  g.campaign.instanceId32537 = 'stash-allocation-fixture';
  if (!ascMasterworksDowntimeCapability1061.activateFresh(g)) throw Error("Could not opt in the fresh fixture.");
  g.campaign.downtime = downtime;
  g.campaign.heroFates.Rowan = {status: 'Lost', quest, day: 1, deathReceiptId: 'rowan-027-stash'};
  g.heroRuntimeStates.Rowan.hp = 0;

  // Transfer two existing finite copies from the Loot Deck before the loss.
  for (let index = 0; index < 2; index++) {
   const copy = g.lootDeck.indexOf('LT031');
   if (copy < 0) throw Error('The fixture requires two available Iron Ore copies.');
   g.lootDeck.splice(copy, 1);
  }
  g.inventory.Rowan.push({kind: 'loot', id: 'LT031', key: 'loot:LT031', qty: 2});
  if (restrictions) g.inventory.Rowan.push(
   {kind: 'loot', id: 'LT118', key: 'loot:LT118', qty: 1, questControlled: true},
   {kind: 'loot', id: 'LT055', key: 'loot:LT055', qty: 1, bound: true},
   {kind: 'loot', id: 'LT001', key: 'loot:LT001', qty: 1, destroyOnDeath: true},
  );
  const result = ascPartyStash1061.recover(g, 'Rowan', {deathReceiptId: 'rowan-027-stash', defeatResolved: true,
   definition: (kind, id) => ascMerchantTerrainRules33627.definition(id, kind)});
  if (result.error) throw Error(result.error);

  g.campaign.questStatus[quest] = downtime ? 'Completed' : 'Available';
  if (downtime) g.campaign.lastQuestOutcome = {quest, day: 1, outcome: 'Completed'};
  g.campaign.afterQuestExplore32920 = {active: false};
  g.campaign.afterQuestExploreDismissed32920 = {[quest]: downtime};
  if (site) {
   const index = g.pool.findIndex(tile => tile.id === site);
   if (index === -1) throw Error(`Missing ${site} in the authored ${quest} pool.`);
   const [location] = g.pool.splice(index, 1);
   g.tiles['1,0'] = {...location, visited: true, revealed: true, revealResolved: true, enemies: []};
   g.hero = {x: 1, y: 0};
   g.lyra.x = g.lyra.y = 0;
  }
  lobbyClose();
  render();
  const save = serializableGameState();
  save.adventureStarted32723 = true;
  save.game.adventureStarted32723 = true;
  return save;
 }, {downtime, restrictions, quest, site});
}

async function join(page, code, hero) {
 await page.evaluate(({code, hero}) => {
  lobbySetMultiplayerControls('remote', code, hero);
  mpFreshNewGame32529 = false;
  mpConnect();
 }, {code, hero});
 await page.waitForFunction(() => mpJoinReady && mpSocket?.readyState === WebSocket.OPEN &&
  document.body.dataset.ascAdventureActive === '1' && ascMasterworksDowntimeCapability1061.enabled(g));
}

async function openStash(page, downtime) {
 if (downtime) {
  await page.getByRole('button', {name: 'Downtime: Shop / Sell / Trade / Craft / Equipment', exact: true}).click();
  await page.locator('#invTabDowntime').click();
  await page.locator('#downtimeScreen').getByRole('button', {name: 'Fallen Hero Party Stash', exact: true}).click();
 } else {
  await page.locator('#inventoryBtn').click();
  await page.locator('#invPartyStash1061').click();
 }
 return page.getByRole('dialog', {name: 'Party Stash'});
}

const oreCard = dialog => dialog.locator('article.invCard').filter({hasText: 'Iron Ore'});

function oreSummary(game) {
 const count = rows => (rows || []).filter(item => item.id === 'LT031').reduce((sum, item) => sum + item.qty, 0);
 const ledger = game.campaign.partyStash1061;
 return {
  stash: count(ledger.items.map(row => row.item)),
  recovered: count(Object.values(ledger.receipts).flatMap(receipt => receipt.recovered.map(row => row.item))),
  aldric: count(game.inventory.Aldric), lyra: count(game.inventory.Lyra), rowan: count(game.inventory.Rowan),
  available: game.lootDeck.filter(id => id === 'LT031').length,
  gold: game.gold, day: game.campaign.day, xp: game.xp, prep: game.campaign.masterworksPreparation1061,
 };
}

async function browserSummary(page) {
 return oreSummary(await page.evaluate(() => ({campaign: g.campaign, inventory: g.inventory, lootDeck: g.lootDeck, gold: g.gold, xp: g.xp})));
}

test('Party Stash is viewable during an adventure and allocates an actual copy in solo Downtime', async ({browser}) => {
 test.setTimeout(75000);
 const server = await isolatedServer();
 const context = await browser.newContext({viewport: {width: 1280, height: 850}});
 try {
  const page = await context.newPage();
  await load(page, server);
  await fixture(page, false);
  const before = await browserSummary(page);
  expect(before).toMatchObject({stash: 2, recovered: 2, aldric: 0, rowan: 0});
  const dialog = await openStash(page, false);
  await expect(oreCard(dialog)).toContainText('2 × Iron Ore');
  await expect(oreCard(dialog)).toContainText(/Downtime.*merchant|merchant.*Downtime/i);
  await expect(dialog.getByRole('button', {name: 'Allocate to my Hero'})).toHaveCount(0);

  await page.evaluate(() => {
   g.campaign.downtime = true;
   g.campaign.lastQuestOutcome = {quest: 'Q027', day: 1, outcome: 'Completed'};
   g.campaign.questStatus.Q027 = 'Completed';
   g.campaign.afterQuestExploreDismissed32920 = {Q027: true};
   render();
  });
  await oreCard(dialog).getByRole('button', {name: 'Allocate to my Hero', exact: true}).click();
  await expect(dialog.getByRole('status')).toHaveText('Iron Ore allocated.');
  await expect(oreCard(dialog)).toContainText('1 × Iron Ore');
  await expect.poll(() => browserSummary(page)).toEqual({...before, stash: 1, aldric: 1});
  await dialog.getByRole('button', {name: 'Close', exact: true}).click();
  await expect(page.locator('#materialsList')).toContainText('Iron Ore');
 } finally {await context.close(); await server.close();}
});

test('Phone Actions opens Party Stash directly and Downtime opens the recovered copy for allocation', async ({browser}) => {
 test.setTimeout(75000);
 const server = await isolatedServer();
 const context = await browser.newContext({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true});
 try {
  const page = await context.newPage();
  await load(page, server);
  await fixture(page, true);
  const before = await browserSummary(page);
  const more = page.locator('#ascPhone1074 [data-phone-command="more"]');
  await more.tap();
  const actions = page.locator('#phoneMore1074');
  await actions.getByRole('button', {name: 'Party Stash', exact: true}).tap();
  const dialog = page.getByRole('dialog', {name: 'Party Stash'});
  await expect(dialog).toBeVisible();
  await expect(page.locator('#inventoryOverlay')).toBeHidden();
  await expect(oreCard(dialog)).toContainText('2 × Iron Ore');
  await dialog.getByRole('button', {name: 'Close'}).tap();
  await expect(more).toBeFocused();

  await more.tap();
  await actions.getByRole('button', {name: 'Inventory', exact: true}).tap();
  await page.locator('#invTabDowntime').tap();
  const entry = page.locator('#downtimeScreen').getByRole('button', {name: 'Fallen Hero Party Stash', exact: true});
  await entry.tap();
  await oreCard(dialog).getByRole('button', {name: 'Allocate to my Hero', exact: true}).tap();
  await expect(dialog.getByRole('status')).toHaveText('Iron Ore allocated.');
  await expect.poll(() => browserSummary(page)).toEqual({...before, stash: 1, aldric: 1});
  await dialog.getByRole('button', {name: 'Close'}).tap();
  await expect(entry).toBeFocused();
 } finally {await context.close(); await server.close();}
});

test('Party Stash shares one conserved allocation across two clients, persistence and reconnect', async ({browser}) => {
 test.setTimeout(75000);
 const server = await isolatedServer();
 const contexts = await Promise.all([browser.newContext({viewport: {width: 1280, height: 850}}), browser.newContext({viewport: {width: 1280, height: 850}})]);
 const code = `STASH${Date.now()}`;
 const roomFile = path.join(server.dir, code + '.json');
 try {
  const [a, b] = await Promise.all(contexts.map(context => context.newPage()));
  await Promise.all([load(a, server), load(b, server)]);
  const save = await fixture(a, true, true);
  await fs.writeFile(roomFile, JSON.stringify({room: code, state: save}));
  await join(a, code, 'Aldric');
  await join(b, code, 'Lyra');
  const before = await browserSummary(a);
  expect(before).toMatchObject({stash: 2, recovered: 2, aldric: 0, lyra: 0});
  const aDialog = await openStash(a, true), bDialog = await openStash(b, true);
  await expect(oreCard(bDialog)).toContainText('2 × Iron Ore');
  await bDialog.getByText('Recovery history (1)', {exact: true}).click();
  const history = bDialog.locator('details');
  await expect(history.getByRole('heading', {name: 'Retained at death'})).toBeVisible();
  await expect(history.getByText('1 × Watchtower Vault Key · Quest Item', {exact: true})).toBeVisible();
  await expect(history.getByText('1 × Moonleaf · bound or personal', {exact: true})).toBeVisible();
  await expect(history.getByText('1 × Minor Healing Potion · destroyed by source rule', {exact: true})).toBeVisible();
  await expect(history.getByRole('button', {name: 'Allocate to my Hero'})).toHaveCount(0);
  await oreCard(aDialog).getByLabel('Quantity').selectOption('2');
  await oreCard(aDialog).getByRole('button', {name: 'Allocate to my Hero', exact: true}).click();
  await expect(aDialog.getByRole('status')).toHaveText('Iron Ore allocated.');
  await expect(oreCard(bDialog)).toHaveCount(0);
  await expect(history.getByText('2 × Iron Ore', {exact: true})).toBeVisible();
  const after = {...before, stash: 0, aldric: 2};
  for (const page of [a, b]) await expect.poll(() => browserSummary(page)).toEqual(after);
  await expect.poll(async () => oreSummary(JSON.parse(await fs.readFile(roomFile, 'utf8')).state.game)).toEqual(after);
  await aDialog.getByRole('button', {name: 'Close', exact: true}).click();
  await a.locator('#invTabInventory').click();
  await expect(a.locator('#materialsList')).toContainText('Iron Ore');

  await b.close();
  const fresh = await contexts[1].newPage();
  await load(fresh, server);
  await join(fresh, code, 'Lyra');
  await expect.poll(() => browserSummary(fresh)).toEqual(after);
  await fresh.locator('#campaignPartyStash1061').click();
  const reopened = fresh.getByRole('dialog', {name: 'Party Stash'});
  await expect(reopened).toBeVisible();
  await expect(oreCard(reopened)).toHaveCount(0);
  await reopened.getByText('Recovery history (1)', {exact: true}).click();
  await expect(reopened.getByText('1 × Watchtower Vault Key · Quest Item', {exact: true})).toBeVisible();
 } finally {await Promise.all(contexts.map(context => context.close())); await server.close();}
});

test('Solo Q049 Saltmarket allocates in the Merchant screen only while city commerce is open', async ({browser}) => {
 const server = await isolatedServer();
 const context = await browser.newContext({viewport: {width: 1280, height: 850}});
 try {
  const page = await context.newPage();
  await load(page, server);
  await fixture(page, false, false, {quest: 'Q049', site: 'L167'});
  const before = await browserSummary(page);
  await page.locator('#inventoryBtn').click();
  await page.locator('#invTabMerchant').click();
  const entry = page.locator('#merchantPartyStash1061');
  await expect(page.locator('#merchantStatus')).toContainText('Saltmarket · Party Stash available');
  await entry.click();
  const dialog = page.getByRole('dialog', {name: 'Party Stash'});
  const allocation = oreCard(dialog).getByRole('button', {name: 'Allocate to my Hero'});
  await expect(allocation).toBeVisible();
  await page.evaluate(() => {g.tiles['1,0'].damaged = true;render()});
  await expect(allocation).toHaveCount(0);
  await expect(entry).toBeHidden();
  await page.evaluate(() => {delete g.tiles['1,0'].damaged;render()});
  await allocation.click();
  await expect(dialog.getByRole('status')).toHaveText('Iron Ore allocated.');
  await expect.poll(() => browserSummary(page)).toEqual({...before, stash: 1, aldric: 1});
  await dialog.getByRole('button', {name: 'Close'}).click();
  await expect(entry).toBeFocused();
 } finally {await context.close();await server.close();}
});

test('Hosted Q002 phone can claim at the Merchant Caravan while an offsite Hero can only view', async ({browser}) => {
 const server = await isolatedServer();
 const contexts = await Promise.all([
  browser.newContext({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true}),
  browser.newContext({viewport: {width: 1280, height: 850}}),
 ]);
 const code = `TRADINGSTASH${Date.now()}`;
 const roomFile = path.join(server.dir, code + '.json');
 try {
  const [a, b] = await Promise.all(contexts.map(context => context.newPage()));
  await Promise.all([load(a, server), load(b, server)]);
  const save = await fixture(a, false, false, {quest: 'Q002', site: 'L047'});
  await fs.writeFile(roomFile, JSON.stringify({room: code, state: save}));
  await join(a, code, 'Aldric');
  await join(b, code, 'Lyra');
  const before = await browserSummary(a);
  const bDialog = await openStash(b, false);
  await expect(oreCard(bDialog)).toContainText('2 × Iron Ore');
  await expect(oreCard(bDialog).getByRole('button', {name: 'Allocate to my Hero'})).toHaveCount(0);
  await a.locator('#ascPhone1074 [data-phone-command="more"]').tap();
  await a.locator('#phoneMore1074').getByRole('button', {name: 'Party Stash', exact: true}).tap();
  const aDialog = a.getByRole('dialog', {name: 'Party Stash'});
  await oreCard(aDialog).getByRole('button', {name: 'Allocate to my Hero'}).tap();
  await expect(aDialog.getByRole('status')).toHaveText('Iron Ore allocated.');
  await expect(oreCard(bDialog)).toContainText('1 × Iron Ore');
  const after = {...before, stash: 1, aldric: 1};
  for (const page of [a,b]) await expect.poll(() => browserSummary(page)).toEqual(after);
  await expect.poll(async () => oreSummary(JSON.parse(await fs.readFile(roomFile, 'utf8')).state.game)).toEqual(after);
  await a.reload({waitUntil: 'domcontentloaded'});
  await a.waitForFunction(() => window.ascPartyStashUI1061);
  await join(a, code, 'Aldric');
  await expect.poll(() => browserSummary(a)).toEqual(after);
 } finally {await Promise.all(contexts.map(context => context.close()));await server.close();}
});
