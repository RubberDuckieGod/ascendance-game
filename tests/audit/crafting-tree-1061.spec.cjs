'use strict';

const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { once } = require('node:events');

const treeTest = test.extend({
  server: async ({}, use) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'asc-crafting-tree-'));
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
      await use({ url });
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

async function open(page, server, errors) {
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(server.url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.ascDowntime33622 && window.ascPhone1074?.ready?.());
  await page.evaluate(() => {
    init('Q001', ['Aldric']);
    g.tiles['0,0'].enemies = [];
    g.gold = 75;
    g.actions = 3;
    const copy = g.lootDeck.indexOf('LT021');
    if (copy < 0) throw Error('Expected an authored Caltrops copy.');
    g.lootDeck.splice(copy, 1);
    addInventoryItem('Aldric', 'LT021', 'loot', 1);
    lobbySetMultiplayerControls('local', 'LOCAL-CRAFTING-TREE', 'Aldric');
    lobbyClose();
    render();
  });
}

const item = (parent, id) => parent.locator(`[data-crafting-tree-item="${id}"]`);
const branch = (dialog, id) => dialog.locator(`[data-crafting-tree-branch="${id}"]`);
const currentHeading = (dialog, name) => dialog.getByRole('heading', { level: 2, name, exact: true });
const readParty = page => page.evaluate(() => ({
  gold: g.gold, actions: g.actions, inventory: g.inventory, lootDeck: g.lootDeck, discard: g.lootDiscard,
}));

async function ingredient(recipe, id, name, quantity) {
  const row = recipe.locator(`[data-crafting-tree-ingredient="${id}"]`);
  await expect(row).toHaveAttribute('data-quantity', String(quantity));
  await expect(row).toContainText(name);
  await expect(row).toContainText(new RegExp(`(?:×|x)\\s*${quantity}(?!\\d)`));
  return item(row, id);
}

treeTest('Crafting names open a read-only tree with nested Silver Ingot quantities and Silver Ore sources', async ({ page, server }) => {
  const errors = [];
  await open(page, server, errors);
  const before = await readParty(page);
  await page.locator('#inventoryBtn').click();
  await page.locator('#invTabCrafting').click();
  await page.locator('#craftSearch').fill('CR082');
  const recipe = page.locator('#craftingList .craftRecipe').filter({ hasText: 'CR082' });
  const opener = item(recipe.locator('.craftReq'), 'EQ103');
  await expect(opener).toHaveText('Lantern of True Paths');
  await opener.focus();
  await page.keyboard.press('Enter');

  const dialog = page.locator('#craftingTreeDialog1061');
  await expect(dialog).toBeVisible();
  await expect(currentHeading(dialog, 'Lantern of True Paths')).toBeFocused();
  const lantern = branch(dialog, 'CR082');
  await expect(lantern).toContainText('Enchanting Table');
  await expect(lantern).toContainText('80 Gold');
  await ingredient(lantern, 'LT057', 'Glow Moss', 2);
  await ingredient(lantern, 'LT063', 'Runestone Fragment', 1);
  await (await ingredient(lantern, 'LT097', 'Silver Ingot', 1)).click();

  await expect(currentHeading(dialog, 'Silver Ingot')).toBeFocused();
  const refining = branch(dialog, 'CR148');
  await expect(refining).toContainText('Refined Silver');
  await expect(refining).toContainText('12 Gold');
  await ingredient(refining, 'LT034', 'Coal', 1);
  await (await ingredient(refining, 'LT035', 'Silver Ore', 2)).click();

  await expect(currentHeading(dialog, 'Silver Ore')).toBeFocused();
  await expect(dialog).toContainText('Stonegate Pass');
  await expect(dialog).toContainText('Ember Wells');
  await expect(dialog.locator('[data-crafting-tree-branch]')).toHaveCount(0);
  await expect(dialog.getByRole('heading', { name: 'What it can make', exact: true })).toBeVisible();
  const silverUse = dialog.locator('[data-crafting-tree-use="CR148"]');
  await expect(silverUse).toContainText('Refined Silver');
  await expect(silverUse).toHaveAttribute('data-quantity', '2');
  await expect(dialog.locator('[data-crafting-tree-use="CR082"]')).toHaveCount(0);
  await dialog.locator('#craftingTreeBack1061').click();
  await expect(currentHeading(dialog, 'Silver Ingot')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(opener).toBeFocused();

  const craftIngredient = item(recipe, 'LT097');
  await craftIngredient.click();
  await expect(currentHeading(dialog, 'Silver Ingot')).toBeVisible();
  await dialog.getByRole('button', { name: /^Close(?: crafting tree)?$/i }).click();
  await expect(dialog).not.toBeVisible();
  await expect(craftIngredient).toBeFocused();
  expect(await readParty(page)).toEqual(before);
  expect(errors).toEqual([]);
});

treeTest.describe('Phone crafting trees', () => {
  treeTest.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });

  treeTest('Phone Inventory opens both Caltrops recipe alternatives and a tappable Tin Ore source', async ({ page, server }) => {
    const errors = [];
    await open(page, server, errors);
    const before = await readParty(page);
    await page.locator('[data-phone-command="more"]').tap();
    await page.locator('#phoneMoreBody1074').getByRole('button', { name: 'Inventory', exact: true }).tap();
    const opener = item(page.locator('#materialsList'), 'LT021');
    await expect(opener).toHaveText('Caltrops');
    await opener.tap();

    const dialog = page.locator('#craftingTreeDialog1061');
    await expect(currentHeading(dialog, 'Caltrops')).toBeVisible();
    const iron = branch(dialog, 'CR138');
    const bronze = branch(dialog, 'CR201');
    await expect(iron).toContainText('5 Gold');
    await expect(bronze).toContainText('Bronze Caltrops');
    await expect(bronze).toContainText('5 Gold');
    await ingredient(iron, 'LT032', 'Copper Ore', 1);
    await ingredient(iron, 'LT031', 'Iron Ore', 1);
    await ingredient(bronze, 'LT032', 'Copper Ore', 1);
    const tin = await ingredient(bronze, 'LT033', 'Tin Ore', 1);

    const bounds = await dialog.boundingBox();
    expect(bounds).not.toBeNull();
    expect(bounds.x).toBeGreaterThanOrEqual(0);
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(391);
    expect(bounds.y).toBeGreaterThanOrEqual(0);
    expect(bounds.y + bounds.height).toBeLessThanOrEqual(845);

    await tin.tap();
    await expect(currentHeading(dialog, 'Tin Ore')).toBeVisible();
    await expect(dialog).toContainText(/Mine.*Cave/i);
    await expect(dialog.getByRole('heading', { name: 'What it can make', exact: true })).toBeVisible();
    const bronzeUse = dialog.locator('[data-crafting-tree-use="CR201"]');
    await expect(bronzeUse).toContainText('Bronze Caltrops');
    await expect(bronzeUse).toHaveAttribute('data-quantity', '1');
    await expect(dialog.locator('[data-crafting-tree-use="CR138"]')).toHaveCount(0);
    await expect(dialog.getByText('Hunting Trap', { exact: true })).toHaveCount(0);
    await item(bronzeUse, 'LT021').tap();
    await expect(currentHeading(dialog, 'Caltrops')).toBeVisible();
    await expect(branch(dialog, 'CR201')).toHaveAttribute('data-crafting-tree-preferred', 'true');
    await expect(branch(dialog, 'CR138')).toBeVisible();
    await dialog.getByRole('button', { name: /^Close(?: crafting tree)?$/i }).tap();
    await expect(dialog).not.toBeVisible();
    await expect(opener).toBeVisible();
    expect(await readParty(page)).toEqual(before);
    expect(errors).toEqual([]);
  });
});
