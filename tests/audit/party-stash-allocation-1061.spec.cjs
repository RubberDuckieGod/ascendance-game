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

async function fixture(page, downtime, enhanced = false) {
 return page.evaluate(({downtime, enhanced}) => {
  init('Q027', ['Aldric', 'Lyra', 'Rowan']);
  g.campaign.instanceId32537 = 'stash-allocation-fixture';
  g.campaign.masterworksDowntime1061 = true;
  g.campaign.downtime = downtime;
  g.campaign.heroFates.Rowan = {status: 'Lost', quest: 'Q027', day: 1, deathReceiptId: 'rowan-027-stash'};
  g.heroRuntimeStates.Rowan.hp = 0;

  // Transfer two existing finite copies from the Loot Deck before the loss.
  for (let index = 0; index < 2; index++) {
   const copy = g.lootDeck.indexOf('LT031');
   if (copy < 0) throw Error('The fixture requires two available Iron Ore copies.');
   g.lootDeck.splice(copy, 1);
  }
  g.inventory.Rowan.push({kind: 'loot', id: 'LT031', key: 'loot:LT031', qty: 2});
  if (enhanced) {
   const index = g.equipmentDecks.Common.indexOf('EQ086');
   if (index < 0) throw Error('The fixture requires an available Chain Shirt.');
   g.equipmentDecks.Common.splice(index, 1);
   if (g.equipped.Rowan.Armor) addInventoryItem('Rowan', g.equipped.Rowan.Armor, 'equipment');
   g.equipped.Rowan.Armor = 'EQ086';
   ascEquipmentInstances1061.storeEquipped(g, 'Rowan', 'Armor', 0, exactCopy());
  }
  const result = ascPartyStash1061.recover(g, 'Rowan', {deathReceiptId: 'rowan-027-stash', defeatResolved: true,
   definition: (kind, id) => ascMerchantTerrainRules33627.definition(id, kind)});
  if (result.error) throw Error(result.error);

  g.campaign.questStatus.Q027 = downtime ? 'Completed' : 'Available';
  if (downtime) g.campaign.lastQuestOutcome = {quest: 'Q027', day: 1, outcome: 'Completed'};
  g.campaign.afterQuestExplore32920 = {active: false};
  g.campaign.afterQuestExploreDismissed32920 = {Q027: downtime};
  lobbyClose();
  render();
  const save = serializableGameState();
  save.adventureStarted32723 = true;
  save.game.adventureStarted32723 = true;
  return save;
  function exactCopy() {
   return {key: 'equipment:EQ086', kind: 'equipment', id: 'EQ086', qty: 1, instanceId: 'rowan-chain-shirt',
    attachment: {id: 'XR017', receipts: {'quest:Q027:attempt:1': 'round:2'}}};
  }
 }, {downtime, enhanced});
}

async function join(page, code, hero) {
 await page.evaluate(({code, hero}) => {
  lobbySetMultiplayerControls('remote', code, hero);
  mpFreshNewGame32529 = false;
  mpConnect();
 }, {code, hero});
 await page.waitForFunction(() => mpJoinReady && mpSocket?.readyState === WebSocket.OPEN &&
  document.body.dataset.ascAdventureActive === '1' && g.campaign.masterworksDowntime1061 === true);
}

async function openStash(page, downtime) {
 if (downtime) await page.getByRole('button', {name: 'Downtime: Shop / Sell / Trade / Craft / Equipment', exact: true}).click();
 else await page.locator('#inventoryBtn').click();
 await page.locator('#invPartyStash1061').click();
 return page.getByRole('dialog', {name: 'Party Stash'});
}

const oreCard = dialog => dialog.locator('article').filter({hasText: 'Iron Ore'});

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

test('Party Stash shares one conserved allocation across two clients, persistence and reconnect', async ({browser}) => {
 test.setTimeout(75000);
 const server = await isolatedServer();
 const contexts = await Promise.all([browser.newContext({viewport: {width: 1280, height: 850}}), browser.newContext({viewport: {width: 1280, height: 850}})]);
 const code = `STASH${Date.now()}`;
 const roomFile = path.join(server.dir, code + '.json');
 try {
  const [a, b] = await Promise.all(contexts.map(context => context.newPage()));
  await Promise.all([load(a, server), load(b, server)]);
  const save = await fixture(a, true);
  await fs.writeFile(roomFile, JSON.stringify({room: code, state: save}));
  await join(a, code, 'Aldric');
  await join(b, code, 'Lyra');
  const before = await browserSummary(a);
  expect(before).toMatchObject({stash: 2, recovered: 2, aldric: 0, lyra: 0});
  const aDialog = await openStash(a, true), bDialog = await openStash(b, true);
  await expect(oreCard(bDialog)).toContainText('2 × Iron Ore');
  await oreCard(aDialog).getByLabel('Quantity').fill('2');
  await oreCard(aDialog).getByRole('button', {name: 'Allocate to my Hero', exact: true}).click();
  await expect(aDialog.getByRole('status')).toHaveText('Iron Ore allocated.');
  await expect(oreCard(bDialog)).toHaveCount(0);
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
 } finally {await Promise.all(contexts.map(context => context.close())); await server.close();}
});

test('a recovered enhanced copy can be equipped and unequipped exactly in an authoritative room', async ({browser}) => {
 test.setTimeout(75000);
 const server = await isolatedServer();
 const contexts = await Promise.all([browser.newContext(), browser.newContext()]);
 const code = `STASHEQ${Date.now()}`;
 const roomFile = path.join(server.dir, code + '.json');
 const stored = async () => JSON.parse(await fs.readFile(roomFile, 'utf8')).state.game;
 const clientCopy = page => page.evaluate(() => g.equippedInstances1061?.Aldric?.Armor ?? null);
 try {
  const [a, b] = await Promise.all(contexts.map(context => context.newPage()));
  await Promise.all([load(a, server), load(b, server)]);
  const save = await fixture(a, true, true);
  const recovered = save.game.campaign.partyStash1061.items.find(entry => entry.item.instanceId === 'rowan-chain-shirt');
  expect(recovered.origin).toEqual({area: 'equipment', slot: 'Armor', index: 0});
  await fs.writeFile(roomFile, JSON.stringify({room: code, state: save}));
  await join(a, code, 'Aldric');
  await join(b, code, 'Lyra');
  const originalArmor = await a.evaluate(() => aldricArmor());
  const dialog = await openStash(a, true);
  await dialog.locator('article').filter({hasText: 'Has an attached enhancement'}).getByRole('button', {name: 'Allocate to my Hero'}).click();
  await expect.poll(async () => (await stored()).inventory.Aldric.find(row => row.instanceId === recovered.item.instanceId)).toEqual(recovered.item);
  await dialog.getByRole('button', {name: 'Close', exact: true}).click();
  await a.locator('#invTabInventory').click();
  const carried = a.locator('#inventoryList .invCard').filter({hasText: 'Attached enhancement · Eternal Steel'});
  await expect(carried).toBeVisible();
  await expect(carried.getByRole('button', {name: /Sell/})).toHaveCount(0);
  await carried.getByRole('button', {name: 'Equip', exact: true}).click();
  await expect.poll(() => clientCopy(b)).toEqual(recovered.item);
  await expect.poll(async () => (await stored()).equippedInstances1061?.Aldric?.Armor).toEqual(recovered.item);
  expect(await a.evaluate(() => aldricArmor())).toBe(originalArmor);
  expect((await stored()).inventory.Aldric.find(row => row.id === 'EQ086')).toEqual({key: 'equipment:EQ086', kind: 'equipment', id: 'EQ086', qty: 1});

  await b.close();
  const fresh = await contexts[1].newPage();
  await load(fresh, server);
  await join(fresh, code, 'Lyra');
  await expect.poll(() => clientCopy(fresh)).toEqual(recovered.item);
  const equipped = a.locator('#equippedList .invCard').filter({hasText: 'Attached enhancement · Eternal Steel'});
  await expect(equipped.getByRole('button', {name: /Sell/})).toHaveCount(0);
  await equipped.getByRole('button', {name: 'Unequip', exact: true}).click();
  await expect.poll(() => clientCopy(fresh)).toEqual(null);
  const final = await stored();
  expect(final.inventory.Aldric.find(row => row.instanceId === recovered.item.instanceId)).toEqual(recovered.item);
  expect(final.campaign.partyStash1061.receipts).toEqual(save.game.campaign.partyStash1061.receipts);
  expect(final.equipmentDecks).toEqual(save.game.equipmentDecks);
 } finally {await Promise.all(contexts.map(context => context.close())); await server.close();}
});
