'use strict';

const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { once } = require('node:events');

const craftTest = test.extend({
  server: async ({}, use) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'asc-coal-arcane-forge-'));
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
    for (const stream of [child.stdout, child.stderr]) {
      stream.on('data', data => { output = (output + data).slice(-15000); });
    }
    try {
      await expect.poll(async () => {
        if (child.exitCode !== null) throw Error(output);
        try { return (await fetch(`${url}health`)).ok; } catch { return false; }
      }, { timeout: 15000 }).toBe(true);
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

async function seed(page, server, { completed = true, equipped = false, smelt = false, disabled = false,
  stormwoven = false, stock = true, online = false, earnResin = false, flamingSword = false, arcaneBallista = false,
  bloodletter = false, stormcleaver = false, goblinbreaker = false, stormBow = false, mastery } = {}) {
  await page.goto(server.url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.ascDowntime33622 && window.ascFirstVisitRuntime1061?.ready?.());
  return page.evaluate(({ completed, equipped, smelt, disabled, stormwoven, stock, online, earnResin, flamingSword, arcaneBallista,
    bloodletter, stormcleaver, goblinbreaker, stormBow, mastery }) => {
    init('Q025', online ? ['Aldric', 'Lyra'] : ['Aldric']);
    g.campaign.instanceId32537 = 'coal-arcane-forge-audit';
    if (!ascMasterworksDowntimeCapability1061.activateFresh(g)) throw Error('The fixture did not activate Masterworks.');
    if (g.tiles['0,0'].id !== 'L088') throw Error('Q025 should start at Ironhaven.');
    const forge = structuredClone(LOCS.find(tile => tile.id === 'L089'));
    Object.assign(forge, { revealed: true, visited: true, revealResolved: true, enemies: [] });
    g.tiles['0,1'] = forge;
    g.hero = { x: 0, y: 1 };
    g.actions = 3;
    const outcome = { event: 'WE009', quest: 'Q025', day: 1, outcome: completed ? 'Completed' : 'Failed' };
    Object.assign(g.campaign, {
      day: 2, downtime: true, lastQuestOutcome: outcome, history: [outcome],
      afterQuestExplore32920: { active: false }, afterQuestExploreDismissed32920: { Q025: true },
      professionMastery3280: stormwoven || arcaneBallista || stormBow ? { Enchanting: mastery ?? 7 } : { Blacksmithing: 7 },
      factionReputation3342: {},
    });
    g.campaign.questStatus.Q025 = completed ? 'Completed' : 'Available';
    if (goblinbreaker) g.campaign.defeatedEnemyNames = ['Goblin Captain'];
    if (disabled) g.campaign.facilityChanges = { L089: { disabled: stormwoven || stormBow ? ['Arcane Forge'] : ['Forge', 'Master Forge'] } };
    const visits = ascFirstVisit1061.campaignState(g).used;
    visits.L088 = { hero: 'Aldric', quest: 'Q025', day: 1, declined: true };
    if (!smelt) visits.L089 = { hero: 'Aldric', quest: 'Q025', day: 1, declined: true };
    g.gold = 300;
    g.lootDiscard = [];
    // The fixture starts with materials already carried into Downtime.
    const materials = flamingSword ? [['LT039', 3], ['LT103', 1], ['LT065', 1], ['LT034', 2]]
      : bloodletter ? [['LT039', 3], ['LT084', 1], ['LT085', 1], ['LT060', 1]]
      : stormcleaver ? [['LT039', 4], ['LT062', 1], ['LT103', 1], ['LT090', 1]]
      : goblinbreaker ? [['LT039', 3], ['LT078', 1], ['LT073', 2]]
      : arcaneBallista ? [['LT062', 2], ['LT069', 2]]
      : stormBow ? [['LT062', 1], ['LT102', 1]]
      : stormwoven ? [['LT062', 1], ['LT064', 2], ['LT102', 1]]
      : smelt ? [['LT031', 2], ['LT034', 2]]
      : [['LT039', 1], ...(earnResin ? [] : [['LT065', 2]]), ['LT034', 2], ['LT049', 1]];
    for (const [id, count] of materials) {
      for (let copy = 0; copy < count; copy++) {
        const index = g.lootDeck.indexOf(id);
        if (index < 0) throw Error('Missing printed supporting material '+id);
        g.lootDeck.splice(index, 1);
      }
      addInventoryItem('Aldric', id, 'loot', count);
    }
    if (stormBow) {
      const deck = g.equipmentDecks.Rare;
      for (const hero of g.partyHeroes) {
        const held = g.inventory[hero].findIndex(row => row.id === 'EQ047');
        if (held < 0) continue;
        if (deck.includes('EQ047') || g.inventory[hero][held].qty !== 1) throw Error('Duplicate physical Elven Longbow');
        g.inventory[hero].splice(held, 1);
        deck.push('EQ047');
      }
      const index = deck.indexOf('EQ047');
      if (index < 0) throw Error('Expected the authored Rare Elven Longbow');
      deck.splice(index, 1);
      if (equipped) g.equipped.Aldric.Weapon = 'EQ047';
      else addInventoryItem('Aldric', 'EQ047', 'equipment', 1);
    }
    if (!smelt && !flamingSword && !bloodletter && !stormcleaver && !goblinbreaker && !stormBow) {
      const copies = g.equipmentDecks.Uncommon;
      const base = stormwoven ? 'EQ087' : 'EQ054';
      const index = copies.indexOf(base);
      if (index < 0) throw Error('Expected the base card in the authored Equipment supply: '+base);
      copies.splice(index, 1);
      if (equipped) g.equipped.Aldric[stormwoven ? 'Armor' : 'Weapon'] = base;
      else addInventoryItem('Aldric', base, 'equipment', 1);
    }
    if (!smelt) {
      const result = flamingSword ? 'EQ006' : bloodletter ? 'EQ019' : stormcleaver ? 'EQ018' : arcaneBallista ? 'EQ058'
        : stormBow ? 'EQ049' : stormwoven ? 'EQ090' : goblinbreaker ? 'EQ088' : 'EQ057';
      const deck = g.equipmentDecks[goblinbreaker ? 'Rare' : 'Epic'];
      // Advanced starts can award the exact result to either Hero.
      for (const hero of g.partyHeroes) {
        const initial = g.inventory[hero].findIndex(row => row.id === result);
        if (initial < 0) continue;
        if (deck.includes(result) || g.inventory[hero][initial].qty !== 1) throw Error('Unexpected duplicate starting Equipment: ' + result);
        g.inventory[hero].splice(initial, 1);
        deck.push(result);
      }
      const index = deck.indexOf(result);
      if (index < 0) throw Error('Missing printed Equipment: ' + result);
      if (!stock) deck.splice(index, 1);
    }
    lobbySetMultiplayerControls('local', 'LOCAL-COAL-ARCANE-FORGE', 'Aldric');
    lobbyClose();
    if (smelt && !ascFirstVisit1061.entry(g, '0,1', 'Aldric')) throw Error('Could not enter the First Smelt fixture.');
    if (!online) { render(); return; }
    g.adventureStarted32723 = true;
    const state = serializableGameState();
    state.adventureStarted32723 = true;
    return state;
  }, { completed, equipped, smelt, disabled, stormwoven, stock, online, earnResin, flamingSword, arcaneBallista, bloodletter,
    stormcleaver, goblinbreaker, stormBow, mastery });
}

async function openRecipe(page, id, name) {
  await page.getByRole('button', { name: 'Downtime: Shop / Sell / Trade / Craft / Equipment', exact: true }).click();
  await page.locator('#invTabDowntime').click();
  const activity = page.locator('[data-downtime-hero33622="Aldric"]');
  await activity.getByRole('button', { name: 'Craft', exact: true }).click();
  await expect(activity).toContainText('Chosen: Craft');
  await page.locator('#invTabCrafting').click();
  await page.locator('#craftSearch').fill(id);
  return page.locator('#craftingList .craftRecipe').filter({ hasText: `${id} — ${name}` });
}

async function openCrossbowRecipe(page) {
  const card = await openRecipe(page, 'CR123', 'Explosive Crossbow');
  await expect(card.locator('.craftMeta')).toContainText('Tier IV · Downtime · 210 Gold · Tool: Arcane Forge');
  await expect(card).toContainText('EQ054 Heavy Crossbow x1');
  for (const label of ['Steel Ingot x1', 'Arcane Resin x2', 'Coal x2']) await expect(card).toContainText(label);
  return { card, button: card.getByRole('button', { name: 'Craft', exact: true }), facility: page.locator('#craftLocation') };
}

const inspect = page => page.evaluate(() => {
  const inventory = g.inventory.Aldric;
  const ids = ['EQ054', 'LT039', 'LT065', 'LT034', 'LT049'];
  return {
    gold: g.gold, actions: g.actions, weapon: g.equipped.Aldric.Weapon,
    materials: Object.fromEntries(ids.map(id => [id, inventory.filter(row => row.id === id).reduce((sum, row) => sum + row.qty, 0)])),
    result: inventory.filter(row => row.id === 'EQ057').map(row => ({ id: row.id, kind: row.kind, qty: row.qty })),
    discard: g.lootDiscard, deck: g.lootDeck, outputStock: g.equipmentDecks.Epic.filter(id => id === 'EQ057').length,
  };
});

craftTest('CR035 spends the printed materials for a stocked Flaming Longsword', async ({ page, server }) => {
  const inspectSword = () => page.evaluate(() => ({
    gold: g.gold, actions: g.actions, inventory: g.inventory.Aldric,
    discard: g.lootDiscard, stock: g.equipmentDecks.Epic.filter(id => id === 'EQ006').length,
  }));
  await seed(page, server, { flamingSword: true });
  const card = await openRecipe(page, 'CR035', 'Flaming Longsword');
  await expect(card.locator('.craftMeta')).toContainText('Tier IV · Downtime · 140 Gold · Tool: Arcane Forge');
  for (const material of ['Steel Ingot x3', 'Ruby Gemstone x1', 'Arcane Resin x1', 'Coal x2']) {
    await expect(card).toContainText(material);
  }
  const payment = await inspectSword();
  expect(payment).toMatchObject({ gold: 300, actions: 3, stock: 1, discard: [] });
  await card.getByRole('button', { name: 'Craft', exact: true }).click();
  const ingredients = new Set(['LT039', 'LT103', 'LT065', 'LT034']);
  const crafted = { gold: 165, actions: 3, stock: 0,
    inventory: [...payment.inventory.filter(row => !ingredients.has(row.id)),
      { key: 'equipment:EQ006', kind: 'equipment', id: 'EQ006', qty: 1 }],
    discard: ['LT039', 'LT039', 'LT039', 'LT103', 'LT065', 'LT034', 'LT034'] };
  await expect.poll(inspectSword).toEqual(crafted);
  await page.evaluate(() => { const save = buildSaveFile('Flaming Longsword'); applyLoadedSave(save); lobbyClose(); });
  expect(await inspectSword()).toEqual(crafted);

  await seed(page, server, { flamingSword: true, stock: false });
  const depleted = await openRecipe(page, 'CR035', 'Flaming Longsword');
  const unavailable = await inspectSword();
  expect(unavailable).toMatchObject({ gold: 300, stock: 0 });
  await expect(depleted).toContainText('requires its one available card in the Epic Equipment Deck');
  await expect(depleted.getByRole('button', { name: 'Craft', exact: true })).toBeDisabled();
  expect(await inspectSword()).toEqual(unavailable);
});

craftTest('CR054 crafts one stocked Goblinbreaker Mail at High Forge from the exact carried materials', async ({ page, server }, info) => {
  const inspect = () => page.evaluate(() => ({
    gold: g.gold, actions: g.actions, materials: ['LT039', 'LT078', 'LT073'].map(id => countInventoryItem('Aldric', id)),
    stock: g.equipmentDecks.Rare.filter(id => id === 'EQ088').length,
    result: g.inventory.Aldric.filter(row => row.id === 'EQ088'),
    discard: [...g.lootDiscard],
  }));
  await seed(page, server, { goblinbreaker: true });
  const recipe = await openRecipe(page, 'CR054', 'Goblinbreaker Mail');
  await expect(recipe.locator('.craftMeta')).toContainText('Tool: Master Forge');
  for (const label of ['Steel Ingot x3', 'Captain Crest x1', 'Goblin Banner Scrap x2']) await expect(recipe).toContainText(label);
  const before = await inspect();
  expect(before).toMatchObject({ gold: 300, materials: [3, 1, 2], stock: 1, result: [], discard: [] });
  await recipe.getByRole('button', { name: 'Craft', exact: true }).click();
  const expected = { ...before, gold: 225, materials: [0, 0, 0], stock: 0,
    result: [{ key: 'equipment:EQ088', kind: 'equipment', id: 'EQ088', qty: 1 }],
    discard: ['LT039', 'LT039', 'LT039', 'LT078', 'LT073', 'LT073'] };
  await expect.poll(inspect).toEqual(expected);
  await page.evaluate(() => { const save = buildSaveFile('Goblinbreaker Mail from the Master Forge'); applyLoadedSave(save); lobbyClose(); });
  expect(await inspect()).toEqual(expected);
  await info.attach('goblinbreaker-physical-craft', { body: JSON.stringify({ before, after: await inspect() }), contentType: 'application/json' });
});

craftTest('CR037 spends one physical Owlbear Talon for the stocked Stormcleaver at High Forge', async ({ page, server }, info) => {
  const materials = { LT039: 4, LT062: 1, LT103: 1, LT090: 1 };
  const inspectStormcleaver = () => page.evaluate(ids => ({
    gold: g.gold, actions: g.actions,
    materials: Object.fromEntries(ids.map(id => [id, countInventoryItem('Aldric', id)])),
    weapons: g.inventory.Aldric.filter(row => row.id === 'EQ018'),
    deck: g.lootDeck, discard: g.lootDiscard,
    resultStock: g.equipmentDecks.Epic.filter(id => id === 'EQ018').length,
  }), Object.keys(materials));
  await seed(page, server, { stormcleaver: true });
  const recipe = await openRecipe(page, 'CR037', 'Stormcleaver');
  await expect(recipe.locator('.craftMeta')).toContainText('Tier IV · Downtime · 160 Gold · Tool: Arcane Forge');
  for (const label of ['Steel Ingot x4', 'Mana Crystal x1', 'Ruby Gemstone x1', 'Owlbear Talon x1']) {
    await expect(recipe).toContainText(label);
  }
  const before = await inspectStormcleaver();
  expect(before).toMatchObject({ gold: 300, actions: 3, materials, weapons: [], discard: [], resultStock: 1 });
  await recipe.getByRole('button', { name: 'Craft', exact: true }).click();
  const crafted = { gold: 145, actions: 3, materials: { LT039: 0, LT062: 0, LT103: 0, LT090: 0 },
    weapons: [{ key: 'equipment:EQ018', kind: 'equipment', id: 'EQ018', qty: 1 }],
    deck: before.deck, discard: ['LT039', 'LT039', 'LT039', 'LT039', 'LT062', 'LT103', 'LT090'], resultStock: 0 };
  await expect.poll(inspectStormcleaver).toEqual(crafted);
  await page.evaluate(() => { const save = buildSaveFile('Stormcleaver from the Arcane Forge'); applyLoadedSave(save); lobbyClose(); });
  expect(await inspectStormcleaver()).toEqual(crafted);

  await seed(page, server, { stormcleaver: true, stock: false });
  const depleted = await openRecipe(page, 'CR037', 'Stormcleaver');
  const unavailable = await inspectStormcleaver();
  expect(unavailable).toMatchObject({ gold: 300, materials, resultStock: 0, weapons: [] });
  await expect(depleted).toContainText('requires its one available card in the Epic Equipment Deck');
  await expect(depleted.getByRole('button', { name: 'Craft', exact: true })).toBeDisabled();
  expect(await inspectStormcleaver()).toEqual(unavailable);
  await seed(page, server, { stormcleaver: true, completed: false });
  const locked = await openRecipe(page, 'CR037', 'Stormcleaver');
  const beforeUnlock = await inspectStormcleaver();
  await expect(locked).toContainText('Requires Arcane Forge at a functioning High Forge after completing Q025.');
  await expect(locked.getByRole('button', { name: 'Craft', exact: true })).toBeDisabled();
  expect(await inspectStormcleaver()).toEqual(beforeUnlock);
  await info.attach('stormcleaver-finite-craft', { body: JSON.stringify({ before, crafted, unavailable, beforeUnlock }), contentType: 'application/json' });
});

craftTest('CR038 transfers the physical Epic Bloodletter Axe at the unlocked High Forge Arcane Forge', async ({ page, server }) => {
  const ingredients = ['LT039', 'LT084', 'LT085', 'LT060'];
  const inspectAxe = () => page.evaluate(ids => ({
    gold: g.gold, actions: g.actions, stock: g.equipmentDecks.Epic.filter(id => id === 'EQ019').length,
    axe: g.inventory.Aldric.filter(row => row.id === 'EQ019').reduce((sum, row) => sum + row.qty, 0),
    materials: Object.fromEntries(ids.map(id => [id, countInventoryItem('Aldric', id)])), discard: g.lootDiscard,
  }), ingredients);
  await seed(page, server, { bloodletter: true });
  const card = await openRecipe(page, 'CR038', 'Bloodletter Axe');
  await expect(card.locator('.craftMeta')).toContainText('Tier IV · Downtime · 155 Gold · Tool: Arcane Forge');
  for (const material of ['Steel Ingot x3', 'Venom Sac x1', 'Beast Heart x1', 'Nightshade x1']) {
    await expect(card).toContainText(material);
  }
  expect(await inspectAxe()).toMatchObject({ gold: 300, actions: 3, stock: 1, axe: 0 });
  await card.getByRole('button', { name: 'Craft', exact: true }).click();
  const crafted = { gold: 150, actions: 3, axe: 1, stock: 0,
    materials: { LT039: 0, LT084: 0, LT085: 0, LT060: 0 },
    discard: ['LT039', 'LT039', 'LT039', 'LT084', 'LT085', 'LT060'] };
  await expect.poll(inspectAxe).toEqual(crafted);
  await page.evaluate(() => { const save = buildSaveFile('Bloodletter Axe'); applyLoadedSave(save); lobbyClose(); });
  expect(await inspectAxe()).toEqual(crafted);

  await seed(page, server, { bloodletter: true, stock: false });
  const depleted = await openRecipe(page, 'CR038', 'Bloodletter Axe');
  const before = await inspectAxe();
  await expect(depleted.getByRole('button', { name: 'Craft', exact: true })).toBeDisabled();
  expect(await inspectAxe()).toEqual(before);
});

craftTest('CR124 transfers the Arcane Ballista and spends its specific Heavy Crossbow and runic materials', async ({ page, server }) => {
  await seed(page, server, { arcaneBallista: true });
  const card = await openRecipe(page, 'CR124', 'Arcane Ballista');
  await expect(card.locator('.craftMeta')).toContainText('Tier IV · Downtime · 180 Gold · Tool: Arcane Forge');
  for (const ingredient of ['Heavy Crossbow x1', 'Mana Crystal x2', 'Runic Ink x2']) await expect(card).toContainText(ingredient);
  const state = () => page.evaluate(() => ({
    gold: g.gold, actions: g.actions, items: g.inventory.Aldric, lootDiscard: g.lootDiscard, epic: g.equipmentDecks.Epic,
  }));
  const before = await state();
  expect(before.epic.filter(id => id === 'EQ058')).toHaveLength(1);
  await card.getByRole('button', { name: 'Craft', exact: true }).click();
  const spent = new Set(['EQ054', 'LT062', 'LT069']);
  await expect.poll(state).toEqual({
    gold: 120, actions: 3, epic: before.epic.filter(id => id !== 'EQ058'), lootDiscard: ['LT062', 'LT062', 'LT069', 'LT069'],
    items: [...before.items.filter(row => !spent.has(row.id)), { key: 'equipment:EQ058', kind: 'equipment', id: 'EQ058', qty: 1 }],
  });
});

craftTest('CR123 spends both stocked Arcane Resin copies earned at Crystal Fault', async ({page,server})=>{
  await seed(page,server,{earnResin:true});
  const legacySave=await page.evaluate(()=>buildSaveFile('Arcane Forge with legacy Resin stock'));
  const legacy=legacySave.state.game;
  expect(legacy.lootDeck.filter(id=>id==='LT065')).toHaveLength(2);
  legacy.lootDeck.splice(legacy.lootDeck.indexOf('LT065'),1);
  delete legacy.campaign.arcaneResinStock1061;
  await page.evaluate(save=>{applyLoadedSave(save);lobbyClose()},legacySave);
  const forgeSave=await page.evaluate(()=>buildSaveFile('Arcane Forge before Resin'));
  expect(forgeSave.state.game.lootDeck.filter(id=>id==='LT065')).toHaveLength(2);
  for(const [index,quest] of ['Q028','Q030'].entries()){
    await page.evaluate(quest=>{
      const prior=structuredClone({inventory:g.inventory,lootDeck:g.lootDeck,lootDiscard:g.lootDiscard});
      init(quest,['Aldric']);
      const fault=g.pool.find(tile=>tile.id==='L106'),cache=g.searchDeck.find(card=>card.id==='SD001');
      if(!fault||!cache||!valid(cache,fault))throw Error(`Expected an authored Crystal Fault Search at ${quest}.`);
      g.pool=g.pool.filter(tile=>tile!==fault);
      g.tiles={'0,0':{...fault,revealed:true,revealResolved:true,visited:true,searchCount:0,enemies:[]}};
      g.hero={x:0,y:0};
      g.activeHero='Aldric';
      g.actions=3;
      g.inventory=prior.inventory;
      g.lootDeck=prior.lootDeck.filter(id=>id==='LT065');
      g.lootDiscard=[...prior.lootDiscard,...prior.lootDeck.filter(id=>id!=='LT065')];
      g.searchDeck=[cache];
      closeInventory();lobbyClose();render();
    },quest);
    await page.locator('#search').click();
    await page.waitForFunction(()=>pSearch?.card?.id==='SD001');
    await page.locator('#resolveSearch').click();
    await expect.poll(()=>page.evaluate(()=>({
      location:g.tiles['0,0'].id,actions:g.actions,stock:g.lootDeck.filter(id=>id==='LT065').length,
      held:g.inventory.Aldric.find(row=>row.id==='LT065')?.qty,
    }))).toEqual({location:'L106',actions:2,stock:1-index,held:1+index});
  }
  await page.evaluate(save=>{
    Object.assign(save.state.game,{inventory:g.inventory,lootDeck:g.lootDeck,lootDiscard:g.lootDiscard});
    closeInventory();applyLoadedSave(save);lobbyClose();
  },forgeSave);
  const before=await inspect(page);
  expect(before).toMatchObject({gold:300,outputStock:1,materials:{EQ054:1,LT065:2}});
  const {button}=await openCrossbowRecipe(page);
  await button.click();
  await expect.poll(()=>inspect(page)).toEqual({...before,gold:95,outputStock:0,
    materials:{EQ054:0,LT039:0,LT065:0,LT034:0,LT049:1},
    result:[{id:'EQ057',kind:'equipment',qty:1}],discard:[...before.discard,'LT039','LT065','LT065','LT034','LT034']});
});

craftTest('LT034 CR123 crafts at the real High Forge after Q025 and spends exactly 205 Gold', async ({ page, server }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await seed(page, server);
  const { card, button, facility } = await openCrossbowRecipe(page);
  await expect(facility).toContainText(/Current Location: High Forge · Facilities:.*Arcane Forge/);
  await expect(card).toContainText('1 eligible in Inventory');
  const before = await inspect(page);
  expect(before).toMatchObject({
    gold: 300, actions: 3, materials: { EQ054: 1, LT039: 1, LT065: 2, LT034: 2, LT049: 1 }, result: [], discard: [], outputStock: 1,
  });
  await expect(button).toBeEnabled();
  await button.click();
  await expect.poll(() => inspect(page)).toEqual({
    ...before, gold: 95, materials: { EQ054: 0, LT039: 0, LT065: 0, LT034: 0, LT049: 1 },
    result: [{ id: 'EQ057', kind: 'equipment', qty: 1 }], outputStock: 0,
    discard: ['LT039', 'LT065', 'LT065', 'LT034', 'LT034'],
  });
  await expect(button).toBeDisabled();
  expect(errors).toEqual([]);
});

craftTest('LT034 CR123 refuses the High Forge before Q025 and protects an equipped Heavy Crossbow', async ({ page, server }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await seed(page, server, { completed: false });
  const locked = await openCrossbowRecipe(page);
  const before = await inspect(page);
  expect(await page.evaluate(() => g.tiles[`${g.hero.x},${g.hero.y}`].id)).toBe('L089');
  await expect(locked.facility).not.toContainText('Arcane Forge');
  await expect(locked.card).toContainText('Requires Arcane Forge at a functioning High Forge after completing Q025.');
  await expect(locked.button).toBeDisabled();
  expect(await inspect(page)).toEqual(before);

  await seed(page, server, { equipped: true });
  const equipped = await openCrossbowRecipe(page);
  const protectedWeapon = await inspect(page);
  expect(protectedWeapon.weapon).toBe('EQ054');
  await expect(equipped.facility).toContainText('Arcane Forge');
  await expect(equipped.card).toContainText('0 eligible in Inventory');
  await expect(equipped.card).toContainText('Missing Heavy Crossbow: 0/1.');
  await expect(equipped.button).toBeDisabled();
  expect(await inspect(page)).toEqual(protectedWeapon);
  expect(errors).toEqual([]);
});

craftTest('LT034 High Forge First Smelt requires a functioning Forge service', async ({ page, server }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await seed(page, server, { smelt: true, disabled: true });
  const dialog = page.getByRole('dialog').filter({ hasText: 'The First Smelt' });
  const before = await inspect(page);
  expect(await page.evaluate(() => ({
    stock: g.lootDeck.filter(id => id === 'LT038').length,
    active: ascFirstVisitRuntime1061.offers().some(offer => offer.id === 'L089'),
  }))).toEqual({ stock: 4, active: false });
  await expect(page.locator('#firstVisitPanel1061')).toContainText('The First Smelt');
  await expect(page.locator('#firstVisitPanel1061').getByRole('button', { name: 'Resolve First Visit' })).toHaveCount(0);
  await expect(dialog).toHaveCount(0);
  expect(await inspect(page)).toEqual(before);

  await seed(page, server, { smelt: true });
  await dialog.getByRole('button', { name: 'Aldric — Choose a printed service', exact: true }).click();
  await dialog.getByRole('button', { name: 'Exchange Iron Ore and Coal for Refined Iron', exact: true }).click();
  await dialog.getByRole('button', { name: 'Confirm selection', exact: true }).click();
  await expect.poll(() => page.evaluate(() => ({
    used: ascFirstVisit1061.campaignUsed(g, 'L089'), gold: g.gold, actions: g.actions,
    iron: g.inventory.Aldric.find(row => row.id === 'LT031')?.qty,
    coal: g.inventory.Aldric.find(row => row.id === 'LT034')?.qty,
    refined: g.inventory.Aldric.find(row => row.id === 'LT038')?.qty,
    stock: g.lootDeck.filter(id => id === 'LT038').length,
  }))).toEqual({ used: true, gold: 300, actions: 3, iron: 1, coal: 1, refined: 1, stock: 3 });
  expect(errors).toEqual([]);
});

async function openStormwovenRecipe(page) {
  const card = await openRecipe(page, 'CR092', 'Stormwoven Mail');
  await expect(card.locator('.craftMeta')).toContainText('Tier IV · Downtime · 150 Gold · Tool: Arcane Forge');
  for (const text of ['EQ087 Scale Mail x1', 'Mana Crystal x1', 'Enchanted Dust x2', 'Polished Sapphire x1']) {
    await expect(card).toContainText(text);
  }
  return { card, craft: card.getByRole('button', { name: 'Craft', exact: true }) };
}

function inspectStormwoven() {
  const count = id => g.inventory.Aldric.filter(row => row.id === id).reduce((sum, row) => sum + row.qty, 0);
  return {
    gold: g.gold, actions: g.actions, armor: g.equipped.Aldric.Armor,
    scaleMail: count('EQ087'), crystal: count('LT062'), dust: count('LT064'), sapphire: count('LT102'),
    epicStock: g.equipmentDecks.Epic.filter(id => id === 'EQ090').length,
    result: g.inventory.Aldric.filter(row => row.id === 'EQ090').map(({ id, kind, qty }) => ({ id, kind, qty })),
    discard: g.lootDiscard,
  };
}

craftTest('CR092 trades exact carried Scale Mail and runic materials for one stocked Stormwoven Mail at the Arcane Forge', async ({ page, server }) => {
  for (const denied of [{ equipped: true }, { stock: false }, { disabled: true }]) {
    await seed(page, server, { ...denied, stormwoven: true });
    const before = await page.evaluate(inspectStormwoven);
    const recipe = await openStormwovenRecipe(page);
    await expect(recipe.craft).toBeDisabled();
    expect(await page.evaluate(inspectStormwoven)).toEqual(before);
  }
  await seed(page, server, { stormwoven: true });
  const recipe = await openStormwovenRecipe(page);
  const before = await page.evaluate(inspectStormwoven);
  expect(before).toMatchObject({
    gold: 300, actions: 3, scaleMail: 1, crystal: 1, dust: 2, sapphire: 1, epicStock: 1, result: [], discard: [],
  });
  await expect(recipe.craft).toBeEnabled();
  await recipe.craft.click();
  const after = { ...before, gold: 150, scaleMail: 0, crystal: 0, dust: 0, sapphire: 0, epicStock: 0,
    result: [{ id: 'EQ090', kind: 'equipment', qty: 1 }], discard: ['LT062', 'LT064', 'LT064', 'LT102'] };
  await expect.poll(() => page.evaluate(inspectStormwoven)).toEqual(after);
  await expect(recipe.craft).toBeDisabled();
  await page.evaluate(() => applyLoadedSave(buildSaveFile('Crafted Stormwoven Mail')));
  await expect.poll(() => page.evaluate(inspectStormwoven)).toEqual(after);
});

craftTest('Room CR092 settles one physical Stormwoven Mail upgrade and preserves it on rejoin', async ({ browser, server }) => {
  test.setTimeout(65000);
  const [hostContext, peerContext] = await Promise.all([browser.newContext(), browser.newContext()]);
  try {
    const [host, peer] = await Promise.all([hostContext.newPage(), peerContext.newPage()]);
    const room = 'STORMWOVENCRAFT' + Date.now();
    const file = path.join(server.dir, room + '.json');
    const state = await seed(host, server, { stormwoven: true, online: true });
    fs.writeFileSync(file, JSON.stringify({ room, state }));
    await peer.goto(server.url, { waitUntil: 'domcontentloaded' });
    const join = async (page, hero) => {
      await page.evaluate(({ room, hero }) => {
        lobbySetMultiplayerControls('remote', room, hero);
        mpFreshNewGame32529 = false;
        mpConnect();
      }, { room, hero });
      await page.waitForFunction(() => mpJoinReady && mpConnected() && document.body.dataset.ascAdventureActive === '1');
    };
    await join(host, 'Aldric');
    await join(peer, 'Lyra');
    const recipe = await openStormwovenRecipe(host);
    const before = await peer.evaluate(inspectStormwoven);
    await expect(recipe.craft).toBeEnabled();
    await recipe.craft.click();
    const after = { ...before, gold: before.gold - 150, scaleMail: 0, crystal: 0, dust: 0, sapphire: 0, epicStock: 0,
      result: [{ id: 'EQ090', kind: 'equipment', qty: 1 }], discard: ['LT062', 'LT064', 'LT064', 'LT102'] };
    await expect.poll(() => peer.evaluate(inspectStormwoven)).toEqual(after);
    await expect(recipe.craft).toBeDisabled();
    const saved = JSON.parse(fs.readFileSync(file, 'utf8')).state.game;
    expect(saved.equipmentDecks.Epic).not.toContain('EQ090');
    expect(saved.inventory.Aldric.filter(row => row.id === 'EQ090')).toEqual([
      { id: 'EQ090', kind: 'equipment', key: 'equipment:EQ090', qty: 1 },
    ]);
    await host.reload({ waitUntil: 'domcontentloaded' });
    await join(host, 'Aldric');
    await expect.poll(() => host.evaluate(inspectStormwoven)).toEqual(after);
  } finally {
    await Promise.allSettled([hostContext.close(), peerContext.close()]);
  }
});

function inspectStormBowCraft() {
  const hero = 'Aldric', inventory = g.inventory[hero], ids = ['EQ047', 'LT062', 'LT102'];
  return {
    quest: g.campaign.currentQuest, q025: g.campaign.questStatus.Q025, downtime: g.campaign.downtime,
    gold: g.gold, actions: g.actions, weapon: g.equipped[hero].Weapon,
    equippedMetadata: ascEquipmentInstances1061.equippedAt(g, hero, 'Weapon') ?? null,
    materials: Object.fromEntries(ids.map(id => [id, inventory.filter(row => row.id === id).reduce((sum, row) => sum + row.qty, 0)])),
    inventory: inventory.filter(row => row.id === 'EQ049'), stock: g.equipmentDecks.Epic.filter(id => id === 'EQ049').length,
    discard: g.lootDiscard, total: g.partyHeroes.reduce((count, name) => count +
      Number(g.equipped[name].Weapon === 'EQ049') + g.inventory[name].filter(row => row.id === 'EQ049').reduce((sum, row) => sum + row.qty, 0), 0),
  };
}

async function openStormBowRecipe(page) {
  const row = await openRecipe(page, 'CR119', 'Storm Bow');
  await expect(row.locator('.craftMeta')).toContainText('Tier IV · Downtime · 205 Gold · Tool: Arcane Forge');
  for (const ingredient of ['EQ047 Elven Longbow x1', 'Mana Crystal x1', 'Polished Sapphire x1']) {
    await expect(row).toContainText(ingredient);
  }
  return { row, craft: row.getByRole('button', { name: 'Craft', exact: true }) };
}

craftTest('Solo CR119 checks Q025, Forge service, Enchanting Tier IV, the unequipped Bow and finite Epic stock', async ({ page, server }, info) => {
  craftTest.setTimeout(65000);
  const denied = [];
  for (const reason of [{ completed: false }, { disabled: true }, { mastery: 6 }, { equipped: true }, { stock: false }]) {
    await seed(page, server, { stormBow: true, ...reason });
    const before = await page.evaluate(inspectStormBowCraft);
    const { craft } = await openStormBowRecipe(page);
    await expect(craft).toBeDisabled();
    expect(await page.evaluate(inspectStormBowCraft)).toEqual(before);
    denied.push({ reason, before });
  }
  await seed(page, server, { stormBow: true });
  const { craft } = await openStormBowRecipe(page);
  await expect(page.locator('#craftLocation')).toContainText(/Current Location: High Forge · Facilities:.*Arcane Forge/);
  const before = await page.evaluate(inspectStormBowCraft);
  expect(before).toMatchObject({ q025: 'Completed', gold: 300, actions: 3, stock: 1, total: 0,
    materials: { EQ047: 1, LT062: 1, LT102: 1 }, discard: [] });
  await expect(craft).toBeEnabled();
  await craft.click();
  const after = { ...before, gold: 95, stock: 0, total: 1, materials: { EQ047: 0, LT062: 0, LT102: 0 },
    inventory: [{ key: 'equipment:EQ049', kind: 'equipment', id: 'EQ049', qty: 1 }], discard: ['LT062', 'LT102'] };
  await expect.poll(() => page.evaluate(inspectStormBowCraft)).toEqual(after);
  await expect(craft).toBeDisabled();
  await page.locator('#invTabInventory').click();
  await page.locator('#inventoryList .invCard').filter({ hasText: 'Storm Bow' }).getByRole('button', { name: 'Equip', exact: true }).click();
  const equipped = { ...after, inventory: [], weapon: 'EQ049', equippedMetadata: null };
  await expect.poll(() => page.evaluate(inspectStormBowCraft)).toEqual(equipped);
  await page.evaluate(() => { applyLoadedSave(buildSaveFile('CR119 equipped Storm Bow')); lobbyClose(); });
  await expect.poll(() => page.evaluate(inspectStormBowCraft)).toEqual(equipped);
  await info.attach('cr119-solo-finite-copy', { contentType: 'application/json', body: JSON.stringify({ denied, before, after, equipped }) });
});

craftTest('Room CR119 transfers one ordinary EQ049 at High Forge for 205 Gold and preserves it on rejoin', async ({ browser, server }, info) => {
  craftTest.setTimeout(65000);
  const [hostContext, peerContext] = await Promise.all([browser.newContext(), browser.newContext()]);
  try {
    const [host, peer] = await Promise.all([hostContext.newPage(), peerContext.newPage()]);
    const room = 'STORMBOWCRAFT' + Date.now(), file = path.join(server.dir, room + '.json');
    const sent = [], received = [];
    host.on('websocket', socket => {
      if (new URL(socket.url()).pathname !== '/ws') return;
      const collect = (frame, destination, wanted) => {
        const payload = String(frame.payload);
        if (!payload.startsWith('{')) return;
        const packet = JSON.parse(payload);
        if (packet.type === wanted) destination.push(packet);
      };
      socket.on('framesent', frame => collect(frame, sent, 'DOWNTIME_COMMAND'));
      socket.on('framereceived', frame => collect(frame, received, 'DOWNTIME_COMMAND_ACK'));
    });
    const state = await seed(host, server, { stormBow: true, online: true });
    fs.writeFileSync(file, JSON.stringify({ room, state }));
    await peer.goto(server.url, { waitUntil: 'domcontentloaded' });
    const join = async (page, hero) => {
      await page.evaluate(({ room, hero }) => {
        lobbySetMultiplayerControls('remote', room, hero);
        mpFreshNewGame32529 = false;
        mpConnect();
      }, { room, hero });
      await page.waitForFunction(() => mpJoinReady && mpConnected() && document.body.dataset.ascAdventureActive === '1');
    };
    await join(host, 'Aldric');
    await join(peer, 'Lyra');
    const { craft } = await openStormBowRecipe(host);
    await expect(host.locator('#craftLocation')).toContainText(/Current Location: High Forge · Facilities:.*Arcane Forge/);
    const site = game => ({
      occupied: game.tiles[`${game.hero.x},${game.hero.y}`]?.id,
      q025: game.campaign.questStatus.Q025,
      disabled: (game.campaign.facilityChanges?.L089?.disabled || []).includes('Arcane Forge'),
    });
    const preCraft = JSON.parse(fs.readFileSync(file, 'utf8')).state.game;
    expect(site(preCraft)).toEqual({ occupied: 'L089', q025: 'Completed', disabled: false });
    const tool = await peer.evaluate(() => ascDowntimeRules33622.availableTool(g, 'Aldric', 'Arcane Forge')?.id);
    expect(tool).toBe('L089');
    const before = await peer.evaluate(inspectStormBowCraft);
    expect(before).toMatchObject({ q025: 'Completed', gold: 300, stock: 1, total: 0,
      materials: { EQ047: 1, LT062: 1, LT102: 1 } });
    await expect(craft).toBeEnabled();
    await craft.click();
    const after = { ...before, gold: 95, stock: 0, total: 1, materials: { EQ047: 0, LT062: 0, LT102: 0 },
      inventory: [{ key: 'equipment:EQ049', kind: 'equipment', id: 'EQ049', qty: 1 }], discard: ['LT062', 'LT102'] };
    await expect.poll(() => peer.evaluate(inspectStormBowCraft)).toEqual(after);
    await expect(craft).toBeDisabled();
    const crafts = sent.filter(packet => packet.data?.op === 'CRAFT_RECIPE' && packet.data.recipeId === 'CR119');
    expect(crafts).toHaveLength(1);
    const request = crafts[0].data;
    expect(request).toMatchObject({ hero: 'Aldric', op: 'CRAFT_RECIPE', recipeId: 'CR119', id: expect.any(String) });
    expect(request).not.toHaveProperty('craftSite');
    const matchingAcks = () => received.filter(packet => packet.data?.id === request.id);
    await expect.poll(matchingAcks).toHaveLength(1);
    const [ack] = matchingAcks();
    expect(ack.data.result).toMatchObject({ type: 'CraftRecipe', recipeId: 'CR119', profession: 'Enchanting',
      resultName: 'Storm Bow', goldSpent: 205 });
    expect(ack.data.result.materials.map(({ id, qty }) => [id, qty])).toEqual([['EQ047', 1], ['LT062', 1], ['LT102', 1]]);
    const saved = JSON.parse(fs.readFileSync(file, 'utf8')).state.game;
    expect(site(saved)).toEqual(site(preCraft));
    expect(saved.inventory.Aldric.filter(row => row.id === 'EQ049')).toEqual(after.inventory);
    expect(saved.equipmentDecks.Epic).not.toContain('EQ049');
    await host.reload({ waitUntil: 'domcontentloaded' });
    await join(host, 'Aldric');
    await expect.poll(() => host.evaluate(inspectStormBowCraft)).toEqual(after);
    await info.attach('cr119-room-finite-copy', { contentType: 'application/json',
      body: JSON.stringify({ before, after, craftSite: site(saved), craft: crafts[0], ack }) });
  } finally {
    await Promise.allSettled([hostContext.close(), peerContext.close()]);
  }
});

craftTest('Solo CR119 carries the actual crafted Storm Bow into Q026 and lands a paid hit on the Survey Chamber Crawler', async ({ page, server }, info) => {
  craftTest.setTimeout(65000);
  const dialogs = [];
  page.on('dialog', async dialog => {
    const message = dialog.message();
    dialogs.push(message);
    if (dialog.type() === 'confirm' && message.startsWith('Clear Bearing:')) await dialog.accept();
    else await dialog.dismiss();
  });
  await seed(page, server, { stormBow: true });
  const { craft } = await openStormBowRecipe(page);
  await expect(craft).toBeEnabled();
  await craft.click();
  await expect.poll(() => page.evaluate(inspectStormBowCraft)).toMatchObject({
    gold: 95, stock: 0, total: 1, inventory: [{ key: 'equipment:EQ049', kind: 'equipment', id: 'EQ049', qty: 1 }],
  });
  await page.locator('#invTabInventory').click();
  await page.locator('#inventoryList .invCard').filter({ hasText: 'Storm Bow' }).getByRole('button', { name: 'Equip', exact: true }).click();
  const carried = await page.evaluate(inspectStormBowCraft);
  expect(carried).toMatchObject({ quest: 'Q025', weapon: 'EQ049', equippedMetadata: null, stock: 0, total: 1, gold: 95, inventory: [] });
  await page.locator('#inventoryOverlay').getByRole('button', { name: 'Close', exact: true }).click();
  await page.locator('#questTransition').getByRole('button', { name: /^Begin Q026/ }).click();
  await page.locator('#questNarrativeBegin3341').click();
  const cinematic = page.locator('#questCinematics1059');
  if (await cinematic.isVisible()) {
    const skip = cinematic.getByRole('button', { name: /Continue to objectives|Skip cinematic/ });
    if (await skip.isVisible()) await skip.click();
    await cinematic.getByRole('button', { name: 'Begin Quest', exact: true }).click();
  }
  await expect.poll(() => page.evaluate(inspectStormBowCraft)).toMatchObject({
    quest: 'Q026', downtime: false, q025: 'Completed', weapon: 'EQ049', equippedMetadata: null, total: 1, stock: 0, gold: 95,
  });
  const order = await page.evaluate(() => {
    // Fix only the order of authored, already shuffled cards for this evidence.
    const ids = ['L094', 'L098'], route = ids.map(id => g.pool.find(tile => tile.id === id));
    const seam = g.encDeck.find(card => card.id === 'EN049');
    if (route.some(tile => !tile) || !seam) throw Error('The authored Q026 route or EN049 is missing.');
    g.pool = [...route, ...g.pool.filter(tile => !ids.includes(tile.id))];
    g.encDeck = [seam, ...g.encDeck.filter(card => card !== seam)];
    render();
    const first = legal(route[0], heroPos('Aldric')).find(place => place.dir === 'N' && place.r === 0);
    return { origin: g.tiles[key(g.hero.x, g.hero.y)].id, first, actions: g.actions };
  });
  expect(order).toMatchObject({ origin: 'L091', first: { x: 0, y: -1, r: 0 }, actions: 3 });
  const declineVisit = page.locator('#firstVisitDialog1061[open]')
    .getByRole('button', { name: /^(Decline this feature|No eligible option — continue)$/ });
  const exploreNorth = async id => {
    await expect(async () => {
      if (await declineVisit.isVisible()) await declineVisit.click({ timeout: 1500 });
      await page.locator('#explore').click({ timeout: 1800 });
    }).toPass({ timeout: 9000 });
    await page.waitForFunction(tile => pLoc?.id === tile, id);
    await page.locator('#placements').getByRole('button', { name: 'Place N · rotate 0°', exact: true }).click();
  };
  const priorRoll = await page.evaluate(() => {
    window.cr119OriginalRandom = Math.random;
    Math.random = () => 0.01;
    return typeof window.cr119OriginalRandom;
  });
  expect(priorRoll).toBe('function');
  try {
    await exploreNorth('L094');
    await page.waitForFunction(() => pEnc?.card?.id === 'EN049');
  } finally {
    await page.evaluate(() => { Math.random = window.cr119OriginalRandom; delete window.cr119OriginalRandom; });
  }
  const entry = await page.evaluate(() => ({ occupied: g.tiles[key(g.hero.x, g.hero.y)]?.id,
    key: key(g.hero.x, g.hero.y), actions: g.actions, encounter: pEnc?.card?.id, die: pEnc?.baseRoll }));
  expect(entry).toEqual({ occupied: 'L094', key: '0,-1', actions: 2, encounter: 'EN049', die: 1 });
  expect(dialogs.filter(message => message.startsWith('Clear Bearing:'))).toHaveLength(1);
  await page.locator('#resolveEnc').click();
  const oreReward = page.getByRole('dialog', { name: 'Rich Ore Seam', exact: true })
    .getByRole('button', { name: /^(25|40) Gold$/ });
  await expect.poll(async () => {
    if (!await page.evaluate(() => Boolean(pEnc))) return true;
    if (await oreReward.isVisible()) await oreReward.click();
    return false;
  }).toBe(true);
  const second = await page.evaluate(() => {
    const survey = g.pool.find(tile => tile.id === 'L098');
    return legal(survey, heroPos('Aldric')).find(place => place.dir === 'N' && place.r === 0);
  });
  expect(second).toMatchObject({ x: 0, y: -2, r: 0 });
  await exploreNorth('L098');
  await expect.poll(() => page.evaluate(() => g.tiles['0,-2']?.enemies?.map(enemy => enemy.enemyId) ?? [])).toEqual(['E051']);
  const enemyBefore = await page.evaluate(() => {
    const world = ascEnemyWorld1074;
    const reg = world.all(g).find(({ t, en }) => t.id === 'L098' && en.enemyId === 'E051');
    const resolve = world.damageEnemy, uid = world.arcLightningTargetId(g, reg.en);
    window.cr119BowHit = [];
    world.damageEnemy = function(game, enemy, amount, attack) {
      const result = resolve.apply(this, arguments);
      if (enemy === reg.en && attack?.attackerId === 'Aldric' && attack.isAttack) {
        window.cr119BowHit.push({ uid, copy: attack.stormBowBasic1061?.copyId ?? null,
          type: attack.equipmentCard1061, damage: result.damage, actions: game.actions, eventId: attack.eventId });
      }
      return result;
    };
    return { uid, hp: reg.en.hp, actions: g.actions, gold: g.gold, distance: graphDistance(g.hero.x, g.hero.y, 0, -2) };
  });
  expect(enemyBefore).toMatchObject({ actions: 1, distance: 1 });
  const priorDialogs = dialogs.length;
  await expect(page.locator('#attack')).toBeEnabled();
  await page.locator('#attack').click();
  await expect.poll(() => page.evaluate(() => window.cr119BowHit)).toEqual([{
    uid: enemyBefore.uid, copy: 'EQ049', type: 'BASIC', damage: expect.any(Number), actions: 0, eventId: expect.any(String),
  }]);
  const afterHit = await page.evaluate(() => {
    const target = Object.values(g.tiles).find(tile => tile.id === 'L098').enemies.find(enemy => enemy.enemyId === 'E051');
    return { hp: target?.hp ?? 0, actions: g.actions, gold: g.gold, weapon: g.equipped.Aldric.Weapon, hits: window.cr119BowHit };
  });
  expect(afterHit).toMatchObject({ weapon: 'EQ049', gold: enemyBefore.gold });
  expect(afterHit.hits[0].damage).toBeGreaterThan(0);
  expect(afterHit.hp).toBe(enemyBefore.hp - afterHit.hits[0].damage);
  expect(dialogs).toHaveLength(priorDialogs);
  await info.attach('cr119-craft-to-paid-attack', { contentType: 'application/json', body: JSON.stringify({ carried, order, entry, second, enemyBefore, afterHit }) });
});
