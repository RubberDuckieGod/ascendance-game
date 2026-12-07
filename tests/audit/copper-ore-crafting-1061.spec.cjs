'use strict';
const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const net = require('node:net');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const masterForgeRecipes = require('../master-forge-equipment-proof-data.cjs');

const crossbow = masterForgeRecipes.find(recipe => recipe.id === 'CR031');
const compass = {
  id: 'CR051', name: "Scout's Compass", result: 'EQ100', kind: 'equipment', rarity: 'Uncommon', tool: 'Workbench', gold: 35, mastery: 2,
  materials: [['LT032', 'Copper Ore', 1], ['LT051', 'Fine Leather', 1], ['LT069', 'Runic Ink', 1]],
};
const charm = {
  id: 'CR049', name: "Traveler's Charm", result: 'EQ098', kind: 'equipment', rarity: 'Common', tool: 'Workbench', gold: 30, mastery: 2,
  materials: [['LT051', 'Fine Leather', 1], ['LT063', 'Runestone Fragment', 1], ['LT047', 'Flexible Reed', 1]],
};
const lockpick = {
  id: 'CR143', name: 'Lockpick Set', result: 'LT026', kind: 'loot', tool: 'Forge', gold: 12, mastery: 2,
  materials: [['LT032', 'Copper Ore', 1], ['LT038', 'Refined Iron', 1], ['LT051', 'Fine Leather', 1]],
};

const craftingTest = test.extend({ server: async ({}, use) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'asc-copper-ore-'));
  const listener = net.createServer().listen(0, '127.0.0.1');
  await once(listener, 'listening');
  const { port } = listener.address();
  await new Promise(resolve => listener.close(resolve));
  const url = `http://127.0.0.1:${port}/`;
  const child = spawn(process.execPath, ['server.js'], {
    cwd: path.resolve(__dirname, '../..'), env: { ...process.env, PORT: String(port), ASCENDANCE_DATA_DIR: dir },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  for (const stream of [child.stdout, child.stderr]) stream.on('data', data => { output = (output + data).slice(-15000); });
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
    fs.rmSync(dir, { force: true, recursive: true });
  }
} });

async function loadGame(page, server) {
  await page.goto(server.url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.ascDowntime33622 && window.ascMasterworksDowntimeCapability1061);
}

async function seed(page, recipe, siteId, hero = 'Aldric', { legacyMode = false } = {}) {
  return page.evaluate(({ recipe, siteId, hero, legacyMode }) => {
    const quest = siteId === 'L000' ? 'Q001' : 'Q027';
    const party = hero === 'Aldric' ? ['Aldric'] : ['Aldric', 'Lyra'];
    init(quest, party);
    g.campaign.instanceId32537 = `copper-ore-${recipe.id}-${siteId}`;
    if (legacyMode) {
      delete g.campaign.masterworksDowntime1061;
      delete g.campaign.masterworksDowntimeAuthority1061;
    } else if (!ascMasterworksDowntimeCapability1061.activateFresh(g)) {
      throw Error('The fixture did not activate Masterworks.');
    }
    const site = structuredClone(siteId === 'L000' ? g.tiles['0,0'] : LOCS.find(tile => tile.id === siteId));
    Object.assign(site, { revealed: true, visited: true, revealResolved: true, enemies: [] });
    g.tiles = { '0,0': site };
    g.hero = { x: 0, y: 0 };
    if (party.includes('Lyra')) Object.assign(g.lyra, { x: 0, y: 0 });
    const outcome = { quest, day: 1, outcome: 'Completed' };
    Object.assign(g.campaign, {
      name32537: `Copper Ore at ${site.name}`, day: 2, downtime: true, lastQuestOutcome: outcome,
      history: [outcome], afterQuestExplore32920: { active: false }, afterQuestExploreDismissed32920: { [quest]: true },
      serviceAccess: { [siteId]: true }, professionMastery3280: { Blacksmithing: recipe.mastery }, factionReputation3342: {},
    });
    g.campaign.questStatus[quest] = 'Completed';
    if (quest === 'Q001') g.campaign.q001.resolved = true;
    g.gold = 100;
    g.lootDiscard = [];
    for (const [id,, quantity] of recipe.materials) {
      for (let copy = 0; copy < quantity; copy++) {
        const index = g.lootDeck.indexOf(id);
        if (index < 0) throw Error(`The actual Loot deck has insufficient ${id}.`);
        g.lootDeck.splice(index, 1);
      }
      addInventoryItem(hero, id, 'loot', quantity);
    }
    g.activeHero = 'Aldric';
    lobbyClose();
    render();
    const state = serializableGameState();
    state.adventureStarted32723 = state.game.adventureStarted32723 = true;
    return state;
  }, { recipe, siteId, hero, legacyMode });
}

function snapshotWeb({ recipe, hero }) {
  const rows = g.inventory[hero] || [];
  return {
    gold: g.gold, actions: hero === 'Aldric' ? g.actions : g.lyra.actions,
    materials: Object.fromEntries(recipe.materials.map(([id]) => [id, rows.filter(row => row.id === id).reduce((sum, row) => sum + Number(row.qty), 0)])),
    result: rows.filter(row => row.id === recipe.result).map(row => ({ id: row.id, qty: row.qty, kind: row.kind })),
    discard: [...g.lootDiscard], deck: [...g.lootDeck], equipped: g.equipped[hero],
    ...(recipe.rarity ? { outputDeck: [...g.equipmentDecks[recipe.rarity]] } : {}),
  };
}

const inspect = (page, recipe, hero = 'Aldric') => page.evaluate(snapshotWeb, { recipe, hero });

function afterCraft(before, recipe) {
  const materials = { ...before.materials };
  for (const [id,, quantity] of recipe.materials) materials[id] -= quantity;
  const deck = [...before.deck];
  if (recipe.kind === 'loot') {
    expect(deck).toContain(recipe.result);
    deck.splice(deck.indexOf(recipe.result), 1);
  }
  if (before.outputDeck) expect(before.outputDeck.filter(id=>id===recipe.result)).toHaveLength(1);
  return { ...before, gold: before.gold - recipe.gold, materials, deck,
    ...(before.outputDeck ? { outputDeck:before.outputDeck.filter(id=>id!==recipe.result) } : {}),
    result: [{ id: recipe.result, qty: 1, kind: recipe.kind }],
    discard: [...before.discard, ...recipe.materials.flatMap(([id,, quantity]) => Array(quantity).fill(id))],
  };
}

async function chooseRecipe(page, recipe, { hero = 'Aldric', declineWorkshop = false } = {}) {
  await page.getByRole('button', { name: 'Downtime: Shop / Sell / Trade / Craft / Equipment', exact: true }).click();
  await page.locator('#invTabDowntime').click();
  const activity = page.locator(`[data-downtime-hero33622="${hero}"]`);
  await activity.getByRole('button', { name: 'Craft', exact: true }).click();
  await expect(activity).toContainText('Chosen: Craft');
  if (declineWorkshop) {
    const workshop = page.getByRole('dialog').filter({ hasText: 'The Council Workshop' });
    await workshop.getByRole('button', { name: 'Decline this feature', exact: true }).click({ timeout: 10000 });
  }
  await page.locator('#invTabCrafting').click();
  await page.locator('#craftSearch').fill(recipe.id);
  const card = page.locator('#craftingList .craftRecipe').filter({ hasText: `${recipe.id} — ${recipe.name}` });
  await expect(card).toContainText(`Tool: ${recipe.tool}`);
  for (const [, name, count] of recipe.materials) await expect(card).toContainText(`${name} x${count}`);
  return { card, button: card.getByRole('button', { name: 'Craft', exact: true }) };
}

craftingTest('LT032 Repeating Crossbow consumes exact Copper Ore at the High Forge for 85 Gold', async ({ page, server }) => {
  await loadGame(page, server);
  await seed(page, crossbow, 'L089');
  const { button } = await chooseRecipe(page, crossbow);
  const before = await inspect(page, crossbow);
  await expect(button).toBeEnabled();
  await button.click();
  await expect.poll(() => inspect(page, crossbow)).toEqual(afterCraft(before, crossbow));
  await expect(button).toBeDisabled();
});

for (const recipe of masterForgeRecipes) craftingTest(`${recipe.id} ${recipe.name} pays the printed Tier III Master Forge craft and persists in solo`, async ({page,server},info)=>{
  await loadGame(page,server);
  await seed(page,recipe,'L089');
  const {card,button} = await chooseRecipe(page,recipe);
  await expect(card).toContainText(`Tier III · ${recipe.time} Actions · ${recipe.baseGold} Gold · Tool: Master Forge`);
  const before=await inspect(page,recipe);
  await page.evaluate(()=>{
    g.campaign.professionMastery3280.Blacksmithing=3;
    renderInventory();
  });
  await expect(card).toContainText('Tier III required');
  await expect(button).toBeDisabled();
  expect(await inspect(page,recipe)).toEqual(before);
  await page.evaluate(()=>{
    g.campaign.professionMastery3280.Blacksmithing=4;
    g.campaign.facilityChanges={L089:{disabled:['Master Forge']}};
    renderInventory();
  });
  await expect(card).toContainText('Requires Master Forge');
  await expect(button).toBeDisabled();
  expect(await inspect(page,recipe)).toEqual(before);
  await page.evaluate(({rarity,result})=>{
    delete g.campaign.facilityChanges.L089;
    const deck=g.equipmentDecks[rarity],index=deck.indexOf(result);
    if(index<0)throw Error('No physical Equipment copy to move into Inventory.');
    addInventoryItem('Aldric',deck.splice(index,1)[0],'equipment',1);
    renderInventory();
  },recipe);
  const alreadyHeld=await inspect(page,recipe);
  expect(alreadyHeld).toMatchObject({gold:before.gold,actions:before.actions,materials:before.materials,
    result:[{id:recipe.result,qty:1,kind:'equipment'}],discard:before.discard});
  await expect(button).toBeDisabled();
  await expect(card).toContainText(/already has the only printed|available card in the Rare Equipment Deck/);
  expect(await inspect(page,recipe)).toEqual(alreadyHeld);
  await page.evaluate(({rarity,result,stockPosition})=>{
    const inventory=g.inventory.Aldric,index=inventory.findIndex(row=>row.kind==='equipment'&&row.id===result);
    if(index<0)throw Error('No physical Equipment copy in Inventory to return.');
    g.equipmentDecks[rarity].splice(stockPosition,0,inventory.splice(index,1)[0].id);
    renderInventory();
  },{rarity:recipe.rarity,result:recipe.result,stockPosition:before.outputDeck.indexOf(recipe.result)});
  const ready=await inspect(page,recipe);
  expect(ready).toEqual(before);
  const expected=afterCraft(ready,recipe);
  await expect(button).toBeEnabled();
  await button.click();
  await expect.poll(()=>inspect(page,recipe)).toEqual(expected);
  await expect(button).toBeDisabled();
  const saved=await page.evaluate(()=>buildSaveFile('Early Master Forge recipe'));
  await loadGame(page,server);
  await page.evaluate(payload=>{lobbyClose();applyLoadedSave(payload)},saved);
  expect(await inspect(page,recipe)).toEqual(expected);
  await info.attach('master-forge-exact-payment',{contentType:'application/json',body:JSON.stringify({recipe,before,alreadyHeld,expected})});
});

craftingTest('LT032 Scout’s Compass requires an available Workbench', async ({ page, server }) => {
  await loadGame(page, server);
  await seed(page, compass, 'L094');
  const closed = await chooseRecipe(page, compass);
  const blockedInventory = await inspect(page, compass);
  await expect(closed.card).toContainText(/Requires (?:an available )?Workbench/i);
  await expect(closed.button).toBeDisabled();
  const refused = await page.evaluate(id => craftRecipe(id), compass.id);
  expect(refused.error).toMatch(/Requires (?:an available )?Workbench/i);
  expect(await inspect(page, compass)).toEqual(blockedInventory);

  await loadGame(page, server);
  await seed(page, compass, 'L088');
  const open = await chooseRecipe(page, compass, { declineWorkshop: true });
  const before = await inspect(page, compass);
  await expect(open.button).toBeEnabled();
  await open.button.click();
  await expect.poll(() => inspect(page, compass)).toEqual(afterCraft(before, compass));
  await expect(open.button).toBeDisabled();
});

for (const recipe of [charm, compass]) craftingTest(`${recipe.id} legacy Downtime cannot craft on Stonegate Pass without a Workbench`, async ({ page, server }, info) => {
  await loadGame(page, server);
  await seed(page, recipe, 'L094', 'Aldric', { legacyMode: true });
  expect(await page.evaluate(() => ascMasterworksDowntimeCapability1061.enabled(g))).toBe(false);
  const closed = await chooseRecipe(page, recipe);
  const before = await inspect(page, recipe);
  await expect(closed.card).toContainText(/Requires (?:an available )?Workbench/i);
  await expect(closed.button).toBeDisabled();
  const refused = await page.evaluate(id => craftRecipe(id), recipe.id);
  expect(refused.error).toMatch(/Requires (?:an available )?Workbench/i);
  expect(await inspect(page, recipe)).toEqual(before);
  await info.attach('legacy-workbench-rejection', { contentType: 'application/json', body: JSON.stringify({ recipe: recipe.id, before, refused }) });
});

async function join(page, code, hero) {
  await page.evaluate(({ code, hero }) => {
    lobbySetMultiplayerControls('remote', code, hero);
    mpFreshNewGame32529 = false;
    mpConnect();
  }, { code, hero });
  await page.waitForFunction(() => mpJoinReady && mpConnected() && document.body.dataset.ascAdventureActive === '1' &&
    g.campaign.downtime && ascMasterworksDowntimeCapability1061.enabled(g));
}

function replay(page, data) {
  return page.evaluate(data => new Promise(resolve => {
    const receive = mpHandleMessage;
    mpHandleMessage = function (message) {
      if (message.data?.id === data.id && /^DOWNTIME_COMMAND_(ACK|REJECTED)$/.test(message.type)) {
        mpHandleMessage = receive;
        resolve(message);
      }
      return receive.apply(this, arguments);
    };
    mpSend('DOWNTIME_COMMAND', data);
  }), data);
}

craftingTest('LT032 room Lockpick Set crafting commits printed costs once across rejoin', async ({ browser, server }) => {
  test.setTimeout(60000);
  const contexts = await Promise.all([browser.newContext(), browser.newContext()]);
  try {
    const [peer, actor] = await Promise.all(contexts.map(context => context.newPage()));
    const commands = [];
    actor.on('websocket', socket => socket.on('framesent', frame => {
      const message = JSON.parse(String(frame.payload));
      if (message.type === 'DOWNTIME_COMMAND' && message.data.op === 'CRAFT_RECIPE') commands.push(message.data);
    }));
    await Promise.all([loadGame(peer, server), loadGame(actor, server)]);
    const saved = await seed(peer, lockpick, 'L000', 'Lyra');
    const code = `COPPERORE${Date.now()}`;
    const file = path.join(server.dir, `${code}.json`);
    fs.writeFileSync(file, JSON.stringify({ room: code, state: saved }));
    await join(peer, code, 'Aldric');
    await join(actor, code, 'Lyra');
    const { button } = await chooseRecipe(actor, lockpick, { hero: 'Lyra' });
    const before = await inspect(actor, lockpick, 'Lyra');
    const expected = afterCraft(before, lockpick);
    await expect(button).toBeEnabled();
    await button.click();
    for (const page of [actor, peer]) await expect.poll(() => inspect(page, lockpick, 'Lyra')).toEqual(expected);

    expect(commands).toHaveLength(1);
    const [command] = commands;
    expect(command).toMatchObject({ hero: 'Lyra', type: 'CraftRecipe', recipeId: 'CR143' });
    const persisted = () => JSON.parse(fs.readFileSync(file, 'utf8')).state.game;
    expect(persisted().downtimeAuthority33622.commands[command.id].result).toMatchObject({
      recipeId: 'CR143', goldSpent: 12, materials: [{ id: 'LT032', qty: 1 }, { id: 'LT038', qty: 1 }, { id: 'LT051', qty: 1 }],
    });

    await actor.evaluate(() => mpSocket.close());
    await actor.waitForFunction(() => !mpConnected());
    await loadGame(actor, server);
    await join(actor, code, 'Lyra');
    await expect.poll(() => inspect(actor, lockpick, 'Lyra')).toEqual(expected);
    expect((await replay(actor, command)).data.duplicate).toBe(true);
    expect(persisted().gold).toBe(expected.gold);
    expect(persisted().lootDiscard).toEqual(expected.discard);
    await expect.poll(() => inspect(actor, lockpick, 'Lyra')).toEqual(expected);
  } finally {
    await Promise.allSettled(contexts.map(context => context.close()));
  }
});
