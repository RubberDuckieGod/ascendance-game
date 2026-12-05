'use strict';
const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const net = require('node:net');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const stonebrookEquipment = require('../stonebrook-equipment-proof-data.cjs');

const sword = { id: 'CR001', name: 'Iron Shortsword', result: 'EQ002', gold: 10,
  materials: [['LT031', 'Iron Ore', 2], ['LT034', 'Coal', 1]] };
const mace = { id: 'CR004', name: 'Iron Mace', result: 'EQ021', gold: 12,
  materials: [['LT031', 'Iron Ore', 2], ['LT041', 'Oak Timber', 1]] };
const spear = { id: 'CR005', name: 'Iron Spear', result: 'EQ029', gold: 10,
  materials: [['LT031', 'Iron Ore', 1], ['LT041', 'Oak Timber', 2]] };
const dagger = { id: 'CR014', name: 'Steel Dagger', result: 'EQ038', gold: 35, rarity: 'Uncommon', mastery: 2,
  materials: [['LT039', 'Steel Ingot', 1], ['LT051', 'Fine Leather', 1]] };
const caltrops = { id: 'CR138', name: 'Caltrops', result: 'LT021', gold: 5,
  materials: [['LT032', 'Copper Ore', 1], ['LT031', 'Iron Ore', 1]] };

async function startRoomServer() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'asc-iron-ore-'));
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
  async function close() {
    if (child.exitCode === null && child.signalCode === null) {
      const ended = once(child, 'exit');
      child.kill('SIGTERM');
      await ended;
    }
    fs.rmSync(dir, { force: true, recursive: true });
  }
  try {
    await expect.poll(async () => {
      if (child.exitCode !== null) throw Error(output);
      try { return (await fetch(`${url}health`)).ok; } catch { return false; }
    }, { timeout: 15000 }).toBe(true);
    return { dir, url, close };
  } catch (error) {
    await close();
    throw error;
  }
}

test.use({ acceptDownloads: true });
const roomTest = test.extend({ server: async ({}, use) => {
  const server = await startRoomServer();
  try { await use(server); } finally { await server.close(); }
} });

async function ready(page) {
  await page.waitForFunction(() => window.ascDowntime33622 && window.ascMasterworksDowntimeCapability1061);
}

function fixture(page, recipe, hero, party, siteId) {
  return page.evaluate(({ recipe, hero, party, siteId }) => {
    const quest = recipe.quest || (siteId === 'L000' ? 'Q001' : 'Q027');
    init(quest, party);
    g.campaign.instanceId32537 = `iron-ore-${recipe.id}`;
    if (!ascMasterworksDowntimeCapability1061.activateFresh(g)) throw Error('The fixture did not activate Masterworks.');
    const site = structuredClone(siteId === 'L000' ? g.tiles['0,0'] : LOCS.find(tile => tile.id === siteId));
    Object.assign(site, { revealed: true, visited: true, revealResolved: true, enemies: [] });
    g.tiles = { '0,0': site };
    g.hero = { x: 0, y: 0 };
    if (party.includes('Lyra')) Object.assign(g.lyra, { x: 0, y: 0 });
    const outcome = { quest, day: 1, outcome: 'Completed' };
    Object.assign(g.campaign, {
      name32537: `Iron Ore at ${site.name}`, day: 2, downtime: true, lastQuestOutcome: outcome,
      history: [outcome], afterQuestExplore32920: { active: false }, afterQuestExploreDismissed32920: { [quest]: true },
      serviceAccess: { [siteId]: true },
    });
    if (recipe.mastery) g.campaign.professionMastery3280 = { [recipe.profession || 'Blacksmithing']: recipe.mastery };
    g.campaign.questStatus[quest] = 'Completed';
    if (quest === 'Q001') g.campaign.q001.resolved = true;
    if (quest === 'Q003') g.campaign.q003.resolved = true;
    g.campaign.factionReputation3342 = {};
    g.gold = 100;
    g.lootDiscard = [];
    for (const [id, quantity] of [...recipe.materials.map(([id,, count]) => [id, count]), ['LT049', 1]]) {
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
  }, { recipe, hero, party, siteId });
}

function inspect(target, game = g) {
  const { hero, rarity = 'Common', recipe } = typeof target === 'string' ? { hero: target } : target;
  const tracked = ['LT031', 'LT034', 'LT032', 'LT041', 'LT049', 'EQ002', 'EQ021', 'EQ029', 'LT021', 'LT039', 'LT051', 'EQ038'];
  if (recipe) tracked.push(recipe.result, ...recipe.materials.map(([id])=>id));
  const quantities = rows => Object.fromEntries([...new Set(tracked)].map(id => [id,
    (rows || []).filter(row => row.id === id).reduce((total, row) => total + Number(row.qty), 0),
  ]));
  return {
    gold: game.gold, materials: quantities(game.inventory[hero]), discard: [...game.lootDiscard],
    equipmentStock: [...game.equipmentDecks[rarity]],
    partyDeck: [...game.lootDeck], otherInventory: Object.fromEntries(game.partyHeroes.filter(h => h !== hero).map(h => [h, game.inventory[h]])),
    actions: hero === 'Aldric' ? game.actions : game.lyra.actions,
    day: game.campaign.day, workshop: game.tiles['0,0'].id,
    activity: game.campaign.downtimeActivities3252?.[hero]?.type ?? null,
    crafted: game.campaign.professionCraftedThisDowntime3280?.[recipe?.profession || 'Blacksmithing'] === true,
    ...(recipe ? { equipped: game.equipped, resultOwners: Object.fromEntries(game.partyHeroes.map(h =>
      [h, game.inventory[h].filter(row=>row.kind==='equipment'&&row.id===recipe.result)])) } : {}),
  };
}

function resultOf(before, recipe) {
  const materials = { ...before.materials };
  for (const [id,, quantity] of recipe.materials) materials[id] -= quantity;
  materials[recipe.result]++;
  const equipmentStock = [...before.equipmentStock];
  const partyDeck = [...before.partyDeck];
  if (recipe.result.startsWith('EQ')) {
    expect(equipmentStock.filter(id => id === recipe.result)).toHaveLength(1);
    equipmentStock.splice(equipmentStock.indexOf(recipe.result), 1);
  } else {
    expect(partyDeck).toContain(recipe.result);
    partyDeck.splice(partyDeck.indexOf(recipe.result), 1);
  }
  const resultOwners = before.resultOwners && Object.fromEntries(Object.entries(before.resultOwners).map(([hero,rows]) =>
    [hero, hero === recipe.crafter ? [...rows,{key:'equipment:'+recipe.result,kind:'equipment',id:recipe.result,qty:1}] : rows]));
  return { ...before, gold: before.gold - recipe.gold, materials, equipmentStock, partyDeck, crafted: true,
    ...(resultOwners ? { resultOwners } : {}),
    discard: [...before.discard, ...recipe.materials.flatMap(([id,, quantity]) => Array(quantity).fill(id))] };
}

async function openDowntime(page) {
  await page.getByRole('button', { name: 'Downtime: Shop / Sell / Trade / Craft / Equipment', exact: true }).click();
  await page.locator('#invTabDowntime').click();
}

async function chooseCraft(page, hero, declineWorkshop = false) {
  await page.locator('#invTabDowntime').click();
  const card = page.locator(`[data-downtime-hero33622="${hero}"]`);
  await card.getByRole('button', { name: 'Craft', exact: true }).click();
  await expect(card).toContainText('Chosen: Craft');
  if (declineWorkshop) {
    const workshop = page.getByRole('dialog').filter({ hasText: 'The Council Workshop' });
    await workshop.getByRole('button', { name: 'Decline this feature', exact: true }).click({ timeout: 10000 });
    await expect(workshop).toHaveCount(0);
  }
}

async function recipeCard(page, recipe) {
  await page.locator('#invTabCrafting').click();
  await page.locator('#craftSearch').fill(recipe.id);
  const card = page.locator('#craftingList .craftRecipe').filter({ hasText: `${recipe.id} — ${recipe.name}` });
  await expect(card).toContainText(`${recipe.gold} Gold · Tool: ${recipe.tool || 'Forge'}`);
  for (const [, name, count] of recipe.materials) await expect(card).toContainText(`${name} x${count}`);
  return card;
}

async function exportSave(page) {
  page.once('dialog', dialog => dialog.accept('Iron Ore at Ironhaven'));
  const download = page.waitForEvent('download');
  await page.evaluate(() => saveGameFile());
  const saved = await download;
  return JSON.parse(fs.readFileSync(await saved.path(), 'utf8'));
}

roomTest('EQ029 Iron Spear uses physical CR005 Forge stock and survives a solo file reload', async ({page,server})=>{
  await page.goto(server.url,{waitUntil:'domcontentloaded'});
  await ready(page);
  await fixture(page,spear,'Aldric',['Aldric'],'L088');
  await openDowntime(page);
  await chooseCraft(page,'Aldric',true);
  const before=await page.evaluate(inspect,'Aldric');
  const card=await recipeCard(page,spear);
  await card.getByRole('button',{name:'Craft',exact:true}).click();
  const after=resultOf(before,spear);
  await expect.poll(()=>page.evaluate(inspect,'Aldric')).toEqual(after);
  const saved=await exportSave(page);
  await page.reload({waitUntil:'domcontentloaded'});await ready(page);
  await page.evaluate(file=>{lobbyClose();applyLoadedSave(file)},saved);
  await expect.poll(()=>page.evaluate(inspect,'Aldric')).toEqual(after);
});

roomTest('LT031 Iron Ore is consumed by the printed Iron Shortsword and Caltrops recipes in solo Downtime', async ({ page, server }) => {
  test.setTimeout(60000);
  await page.goto(server.url, { waitUntil: 'domcontentloaded' });
  await ready(page);
  for (const recipe of [sword, caltrops]) await test.step(recipe.name, async () => {
    await fixture(page, recipe, 'Aldric', ['Aldric'], 'L088');
    await openDowntime(page);
    const card = await recipeCard(page, recipe);
    const button = card.getByRole('button', { name: 'Craft', exact: true });
    await expect(card).toContainText("Choose Craft as this Hero's Downtime Activity.");
    await expect(button).toBeDisabled();

    await chooseCraft(page, 'Aldric', true);
    await recipeCard(page, recipe);
    const before = await page.evaluate(inspect, 'Aldric');
    const expected = resultOf(before, recipe);
    await expect(button).toBeEnabled();
    await button.click();
    await expect.poll(() => page.evaluate(inspect, 'Aldric')).toEqual(expected);
    await expect(button).toBeDisabled();
    await expect(card).toContainText(/Missing (Iron Ore|Copper Ore): 0\//);

    const exported = await exportSave(page);
    expect(inspect('Aldric', exported.state.game)).toEqual(expected);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await ready(page);
    await page.evaluate(saved => { applyLoadedSave(saved); lobbyClose(); }, exported);
    expect(await page.evaluate(inspect, 'Aldric')).toEqual(expected);
  });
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

function request(page, data) {
  return page.evaluate(data => new Promise(resolve => {
    const receive = mpHandleMessage;
    mpHandleMessage = function(message) {
      if (message.data?.id === data.id && /^DOWNTIME_COMMAND_(ACK|REJECTED)$/.test(message.type)) {
        mpHandleMessage = receive;
        resolve(message);
      }
      return receive.apply(this, arguments);
    };
    mpSend('DOWNTIME_COMMAND', data);
  }), data);
}

for (const recipe of [mace, dagger]) roomTest(recipe === mace ?
  'CR004 Iron Mace solo Forge spends the printed inputs and transfers one physical Common card' :
  'CR014 Steel Dagger solo Tier II Forge transfers one real Uncommon copy', async ({ page, server }) => {
  await page.goto(server.url, { waitUntil: 'domcontentloaded' });
  await ready(page);
  await fixture(page, recipe, 'Aldric', ['Aldric'], 'L000');
  await openDowntime(page);
  await chooseCraft(page, 'Aldric');
  const card = await recipeCard(page, recipe);
  const source = { hero: 'Aldric', rarity: recipe.rarity };
  const before = await page.evaluate(inspect, source);
  const expected = resultOf(before, recipe);
  await card.getByRole('button', { name: 'Craft', exact: true }).click();
  await expect.poll(() => page.evaluate(inspect, source)).toEqual(expected);
  expect(inspect(source, (await exportSave(page)).state.game)).toEqual(expected);
});

const roomForgeProofs = [
  [sword, 'LT031 Iron Ore crafting settles once and persists across room rejoin'],
  [mace, 'CR004 Iron Mace two-client Forge transfers one Common card and preserves its receipt on replay and rejoin'],
  [dagger, 'CR014 Steel Dagger two-client Tier II Forge transfers one Uncommon copy and persists through replay and rejoin'],
  ...stonebrookEquipment.map(recipe=>[recipe,`${recipe.id} ${recipe.name} settles the printed Stonebrook Equipment craft and persists on rejoin`]),
];
for (const [recipe, title] of roomForgeProofs) roomTest(title, async ({ browser, server }) => {
  test.setTimeout(60000);
  const contexts = await Promise.all([browser.newContext(), browser.newContext()]);
  try {
    const [peer, actor] = await Promise.all(contexts.map(context => context.newPage()));
    const frames = [];
    actor.on('websocket', socket => socket.on('framesent', frame => {
      const message = JSON.parse(String(frame.payload));
      if (message.type === 'DOWNTIME_COMMAND' && message.data.op === 'CRAFT_RECIPE') frames.push(message.data);
    }));
    await Promise.all([peer, actor].map(async page => { await page.goto(server.url, { waitUntil: 'domcontentloaded' }); await ready(page); }));
    const saved = await fixture(peer, recipe, 'Lyra', ['Aldric', 'Lyra'], 'L000');
    const code = `IRONORE${Date.now()}`, file = path.join(server.dir, `${code}.json`);
    fs.writeFileSync(file, JSON.stringify({ room: code, state: saved }));
    await join(peer, code, 'Aldric');
    await join(actor, code, 'Lyra');
    await openDowntime(actor);
    await chooseCraft(actor, 'Lyra');
    const card = await recipeCard(actor, recipe);
    const auditedRecipe = recipe.time != null ? {...recipe,crafter:'Lyra'} : null;
    const source = { hero: 'Lyra', rarity: recipe.rarity, ...(auditedRecipe ? { recipe:auditedRecipe } : {}) };
    const before = await actor.evaluate(inspect, source);
    const expected = resultOf(before, auditedRecipe || recipe);
    await expect(card.getByRole('button', { name: 'Craft', exact: true })).toBeEnabled();
    const persisted = () => JSON.parse(fs.readFileSync(file, 'utf8')).state.game;
    if (auditedRecipe) {
      const token = await actor.evaluate(() => ascDowntimeRules33622.token(g));
      const failedSaveId = `rollback-${recipe.id}`;
      fs.mkdirSync(file + '.tmp');
      try {
        const refused = await request(actor, { id:failedSaveId, token, hero:'Lyra', type:'CraftRecipe',
          op:'CRAFT_RECIPE', recipeId:recipe.id });
        expect(refused.type).toBe('DOWNTIME_COMMAND_REJECTED');
        expect(refused.data.reason).toMatch(/could not be saved/);
        for (const page of [actor, peer]) expect(await page.evaluate(inspect, source)).toEqual(before);
        expect(inspect(source, persisted())).toEqual(before);
      } finally { fs.rmdirSync(file + '.tmp'); }
    }
    await card.getByRole('button', { name: 'Craft', exact: true }).click();
    for (const page of [actor, peer]) await expect.poll(() => page.evaluate(inspect, source)).toEqual(expected);

    const command = frames.at(-1);
    expect(command).toMatchObject({ hero: 'Lyra', type: 'CraftRecipe', recipeId: recipe.id });
    expect(inspect(source, persisted())).toEqual(expected);
    expect(persisted().downtimeAuthority33622.commands[command.id].result).toMatchObject({
      recipeId: recipe.id, goldSpent: recipe.gold, materials: recipe.materials.map(([id,,qty])=>({id,qty})),
    });
    expect((await request(peer, { ...command, id: `${command.id}-peer` })).type).toBe('DOWNTIME_COMMAND_REJECTED');
    expect((await request(actor, command)).data.duplicate).toBe(true);
    const missing = await request(actor, { ...command, id: `${command.id}-missing` });
    expect(missing.type).toBe('DOWNTIME_COMMAND_REJECTED');
    const [, missingMaterial, quantity] = recipe.materials[0];
    expect(missing.data.reason).toBe(`Missing ${missingMaterial}: 0/${quantity}.`);
    expect(inspect(source, persisted())).toEqual(expected);

    await actor.evaluate(() => mpSocket.close());
    await actor.waitForFunction(() => !mpConnected());
    await actor.reload({ waitUntil: 'domcontentloaded' });
    await ready(actor);
    await join(actor, code, 'Lyra');
    await expect.poll(() => actor.evaluate(inspect, source)).toEqual(expected);
    expect((await request(actor, command)).data.duplicate).toBe(true);
    expect(inspect(source, persisted())).toEqual(expected);
  } finally {
    await Promise.allSettled(contexts.map(context => context.close()));
  }
});
