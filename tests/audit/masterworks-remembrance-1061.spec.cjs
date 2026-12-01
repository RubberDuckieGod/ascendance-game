const {test, expect} = require('@playwright/test');
const fs = require('node:fs/promises');
const {tmpdir} = require('node:os');
const path = require('node:path');
const net = require('node:net');
const {spawn} = require('node:child_process');
const {once} = require('node:events');

async function isolatedServer() {
 const dir = await fs.mkdtemp(path.join(tmpdir(), 'ascendance-remembrance-'));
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
 await page.waitForFunction(() => window.ascMasterworksRemembranceUI1061 && window.ascDowntime33622);
}

async function fixture(page, downtime) {
 return page.evaluate(downtime => {
  init('Q027', ['Aldric', 'Lyra', 'Rowan']);
  g.campaign.instanceId32537 = 'memorial-fixture-campaign';
  if (!ascMasterworksDowntimeCapability1061.activateFresh(g)) throw Error("Could not opt in the fresh fixture.");
  g.campaign.downtime = downtime;
  g.campaign.heroFates.Rowan = {
   status: 'Lost', quest: 'Q027', day: 12, locationKey: '1,0', cause: 'Enemy Attack', completedQuests: ['Q025', 'Q026'],
  };
  g.heroRuntimeStates.Rowan.hp = 0;
  g.levels.Rowan = 8;
  g.xp.Rowan = 720;
  g.inventory.Rowan = [
   {kind: 'loot', id: 'LT031', key: 'loot:LT031', qty: 2},
   {kind: 'loot', id: 'LT118', key: 'loot:LT118', qty: 1},
  ];
  g.partyQuestItems = ['LT118'];
  g.equipped.Rowan = {Weapon: 'EQ045', Accessory: []};
  const result = ascPartyStash1061.recover(g, 'Rowan', {
   deathReceiptId: 'rowan-027-confirmed', defeatResolved: true,
   definition: (kind, id) => ascMerchantTerrainRules33627.definition(id, kind),
  });
  if (result.error) throw Error(result.error);
  if (downtime) g.campaign.lastQuestOutcome = {quest: 'Q027', day: 12, outcome: 'Completed'};
  else delete g.campaign.lastQuestOutcome;
  g.campaign.questStatus.Q027 = downtime ? 'Completed' : 'Available';
  g.campaign.afterQuestExplore32920 = {active: false};
  g.campaign.afterQuestExploreDismissed32920 = {Q027: downtime};
  lobbyClose();
  render();
  const save = serializableGameState();
  save.adventureStarted32723 = true;
  save.game.adventureStarted32723 = true;
  return save;
 }, downtime);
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

async function openHall(page) {
 await page.locator('#campaign-remembrance1061').click();
 const dialog = page.getByRole('dialog', {name: 'Hall of Remembrance'});
 await expect(dialog.getByRole('heading', {name: /Rowan/})).toBeVisible();
 return dialog;
}

async function edit(dialog, text) {
 await dialog.getByRole('button', {name: 'Add epitaph', exact: true}).click();
 await dialog.getByLabel('Epitaph').fill(text);
 await dialog.getByRole('button', {name: 'Save epitaph', exact: true}).click();
 await expect(dialog.locator('blockquote')).toHaveText(text);
}

test('Hall of Remembrance reads a permanent-death record and allows free text editing only during Downtime', async ({browser}) => {
 const server = await isolatedServer();
 const context = await browser.newContext({viewport: {width: 1280, height: 850}});
 try {
  const page = await context.newPage();
  await load(page, server);
  await fixture(page, false);
  const dialog = await openHall(page);
  await expect(dialog).toContainText('Q025, Q026');
  await expect(dialog).toContainText('720');
  await expect(dialog).toContainText('Enemy Attack');
  await expect(dialog).toContainText('2 × Iron Ore');
  await expect(dialog).not.toContainText('Watchtower Vault Key');
  await expect(dialog.getByRole('button', {name: 'Add epitaph'})).toHaveCount(0);
  const before = await page.evaluate(() => ({gold: g.gold, xp: g.xp, day: g.campaign.day, actions: g.actions}));
  await page.evaluate(() => {
   g.campaign.lastQuestOutcome = {quest: 'Q027', day: 12, outcome: 'Completed'};
   g.campaign.questStatus.Q027 = 'Completed';
   g.campaign.afterQuestExploreDismissed32920 = {Q027: true};
   g.campaign.downtime = true;
   render();
  });
  const text = 'They kept watch. <b>Remember Rowan.</b>';
  await edit(dialog, text);
  await expect(dialog.locator('blockquote b')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => ({gold: g.gold, xp: g.xp, day: g.campaign.day, actions: g.actions}))).toEqual(before);
  await dialog.getByRole('button', {name: 'Close', exact: true}).click();

  await page.getByRole('button', {name: 'Downtime: Shop / Sell / Trade / Craft / Equipment', exact: true}).click();
  await page.locator('#invTabDowntime').click();
  const directHall = page.locator('#downtimeScreen #downtime-remembrance1061');
  await expect(directHall).toBeVisible();
  expect(await directHall.evaluate(button => button.nextElementSibling?.id)).toBe('downtimeActivityStatus');
  await directHall.click();
  await expect(dialog.locator('blockquote')).toHaveText(text);
  await dialog.getByRole('button', {name: 'Close', exact: true}).click();
  await page.locator('#inventoryOverlay').getByRole('button', {name: 'Close', exact: true}).click();

  await page.setViewportSize({width: 390, height: 844});
  await page.locator('#ascPhone1074 [data-phone-command="more"]').click();
  await page.locator('#phoneMore1074').getByRole('button', {name: 'Hall of Remembrance', exact: true}).click();
  await expect(dialog.locator('blockquote')).toHaveText(text);
 } finally {await context.close(); await server.close();}
});

test('Hall of Remembrance epitaph synchronizes to party peers and remains after reconnect', async ({browser}) => {
 const server = await isolatedServer();
 const contexts = await Promise.all([browser.newContext({viewport: {width: 1280, height: 850}}), browser.newContext({viewport: {width: 1280, height: 850}})]);
 const code = `REMEMBER${Date.now()}`;
 try {
  const [a, b] = await Promise.all(contexts.map(context => context.newPage()));
  await Promise.all([load(a, server), load(b, server)]);
  const save = await fixture(a, true);
  await fs.writeFile(path.join(server.dir, code + '.json'), JSON.stringify({room: code, state: save}));
  await join(a, code, 'Aldric');
  await join(b, code, 'Lyra');
  const aDialog = await openHall(a), bDialog = await openHall(b);
  await edit(aDialog, 'Together we held the pass.');
  await expect(bDialog.locator('blockquote')).toHaveText('Together we held the pass.');

  await b.close();
  const refreshed = await contexts[1].newPage();
  await load(refreshed, server);
  await join(refreshed, code, 'Lyra');
  const result = await openHall(refreshed);
  await expect(result.locator('blockquote')).toHaveText('Together we held the pass.');
 } finally {await Promise.all(contexts.map(context => context.close())); await server.close();}
});
