'use strict';

const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { once } = require('node:events');

const refineTest = test.extend({
  server: async ({}, use) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'asc-silver-refining-'));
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

async function seed(page, server, { stock = 'in-deck', downtime = true } = {}) {
  await page.goto(server.url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.ascDowntime33622 && window.ascMasterworksDowntimeCapability1061);
  await page.evaluate(({ stock, downtime }) => {
    init('Q001', ['Aldric']);
    g.campaign.instanceId32537 = 'silver-refining-audit';
    if (!ascMasterworksDowntimeCapability1061.activateFresh(g)) throw Error('The fixture did not activate Masterworks.');
    if (g.tiles['0,0'].id !== 'L000') throw Error('Expected the authored Stonebrook starting tile.');
    g.tiles['0,0'].enemies = [];
    Object.assign(g.campaign, { professionMastery3280: { Blacksmithing: 2 }, factionReputation3342: {} });
    if (downtime) {
      const outcome = { event: 'WE001', quest: 'Q001', day: 1, outcome: 'Completed' };
      Object.assign(g.campaign, {
        day: 2, downtime: true, lastQuestOutcome: outcome, history: [outcome],
        afterQuestExplore32920: { active: false }, afterQuestExploreDismissed32920: { Q001: true },
      });
      g.campaign.questStatus.Q001 = 'Completed';
      g.campaign.q001.resolved = true;
    }
    g.gold = 30;
    g.actions = 3;
    g.lootDiscard = [];
    if (g.lootDeck.filter(card => card === 'LT097').length !== 1) throw Error('Expected the sole authored Silver Ingot.');
    if (stock === 'absent') g.lootDeck = g.lootDeck.filter(card => card !== 'LT097');
    if (stock === 'old-held-copy') addInventoryItem('Aldric', 'LT097', 'loot', 1);
    for (const [id, amount] of [['LT035', 2], ['LT034', 1]]) {
      for (let n = 0; n < amount; n++) {
        const index = g.lootDeck.indexOf(id);
        if (index < 0) throw Error('Not enough actual Loot Deck copies of ' + id);
        g.lootDeck.splice(index, 1);
      }
      addInventoryItem('Aldric', id, 'loot', amount);
    }
    lobbySetMultiplayerControls('local', 'LOCAL-SILVER-REFINING', 'Aldric');
    lobbyClose();
    render();
  }, { stock, downtime });
}

const inspect = page => page.evaluate(() => {
  const inventory = g.inventory.Aldric;
  const count = id => inventory.filter(row => row.id === id && row.kind === 'loot').reduce((total, row) => total + row.qty, 0);
  return {
    gold: g.gold, actions: g.actions, deck: [...g.lootDeck], discard: [...g.lootDiscard],
    ore: count('LT035'), coal: count('LT034'), ingot: count('LT097'),
  };
});

async function recipeCard(page, { downtime = true } = {}) {
  if (downtime) {
    await page.getByRole('button', { name: 'Downtime: Shop / Sell / Trade / Craft / Equipment', exact: true }).click();
    await page.locator('#invTabDowntime').click();
    const activity = page.locator('[data-downtime-hero33622="Aldric"]');
    await activity.getByRole('button', { name: 'Craft', exact: true }).click();
    await expect(activity).toContainText('Chosen: Craft');
  } else {
    await page.locator('#inventoryBtn').click();
  }
  await page.locator('#invTabCrafting').click();
  await page.locator('#craftSearch').fill('CR148');
  const card = page.locator('#craftingList .craftRecipe').filter({ hasText: 'CR148 — Refined Silver' });
  await expect(card.locator('.craftMeta')).toContainText('Tier II · Downtime');
  await expect(card).toContainText('12 Gold · Tool: Forge');
  await expect(card).toContainText('Silver Ore x2');
  await expect(card).toContainText('Coal x1');
  await expect(card).toContainText('Result: Silver Ingot');
  return { card, button: card.getByRole('button', { name: 'Craft', exact: true }) };
}

refineTest('LT035 Refined Silver transfers the only Silver Ingot from the Loot Deck at Stonebrook', async ({ page, server }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await seed(page, server);
  const before = await inspect(page);
  const { button } = await recipeCard(page);
  await expect(page.locator('#craftLocation')).toContainText(/Stonebrook.*Forge/);
  expect(before).toMatchObject({ gold: 30, actions: 3, ore: 2, coal: 1, ingot: 0, discard: [] });
  expect(before.deck.filter(card => card === 'LT097')).toEqual(['LT097']);
  await expect(button).toBeEnabled();
  await button.click();
  await expect.poll(() => inspect(page)).toEqual({
    ...before, gold: 18, ore: 0, coal: 0, ingot: 1, deck: before.deck.filter(card => card !== 'LT097'),
    discard: ['LT035', 'LT035', 'LT034'],
  });
  await expect(button).toBeDisabled();
  expect(errors).toEqual([]);
});

refineTest('LT035 Refined Silver cannot be crafted with missing stock, a previously held ingot, or outside Downtime', async ({ page, server }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const cases = [
    { stock: 'absent', error: 'Refined Silver requires one available Silver Ingot in the Loot Deck.' },
    { stock: 'old-held-copy', error: 'The party already has the only printed Silver Ingot.' },
    { downtime: false, error: 'Craft during Campaign Downtime.' },
  ];
  for (const scenario of cases) {
    await test.step(scenario.error, async () => {
      await seed(page, server, scenario);
      const { card, button } = await recipeCard(page, scenario);
      const before = await inspect(page);
      expect(before).toMatchObject({ gold: 30, actions: 3, ore: 2, coal: 1, discard: [] });
      await expect(card).toContainText(scenario.error);
      await expect(button).toBeDisabled();
      expect((await page.evaluate(() => craftRecipe('CR148'))).error).toBe(scenario.error);
      expect(await inspect(page)).toEqual(before);
    });
  }
  expect(errors).toEqual([]);
});

const stockedRecipes = [
  ...require('../stonebrook-consumable-proof-data.cjs'),
  {id:'CR074', name:'Purifying Herbs', output:'LT014', copies:2, gold:10,
    tool:'Alchemy Kit', profession:'Alchemy', tier:'II', mastery:2, craftTime:2,
    materials:[['LT056','Kingsroot',1],['LT059','Sun Blossom',1]]},
  {id:'CR075', name:'Smoke Bomb', output:'LT015', copies:2, gold:12,
    tool:'Alchemy Kit', profession:'Alchemy', tier:'II', mastery:2, craftTime:2,
    materials:[['LT034','Coal',1],['LT048','Resin Clump',1],['LT052','Linen Cloth',1]]},
  {id:'CR077', name:'Frost Flask', output:'LT017', copies:2, gold:15,
    tool:'Alchemy Kit', profession:'Alchemy', tier:'II', mastery:2, craftTime:2,
    materials:[['LT057','Glow Moss',1],['LT061','Crystal Shard',1],['LT067','Aether Bloom',1]]},
  {id:'CR076', name:'Fire Flask', output:'LT016', copies:2, gold:15,
    tool:'Alchemy Kit', profession:'Alchemy', tier:'II', mastery:2, craftTime:2,
    materials:[['LT034','Coal',1],['LT048','Resin Clump',1],['LT065','Arcane Resin',1]]},
  {id:'CR078', name:'Thunderstone', output:'LT018', copies:1, gold:30,
    tool:'Alchemy Kit', profession:'Alchemy', tier:'III', mastery:4, craftTime:3,
    materials:[['LT061','Crystal Shard',1],['LT062','Mana Crystal',1],['LT069','Runic Ink',1]]},
  {id:'CR144', name:"Scout's Kit", output:'LT027', copies:2, gold:15,
    tool:'Camp Kit', profession:'Artificing', tier:'II', mastery:2, craftTime:2,
    materials:[['LT052','Linen Cloth',1],['LT069','Runic Ink',1],['LT047','Flexible Reed',1]]},
  {id:'CR139', name:'Hunting Trap', output:'LT022', copies:2, gold:12,
    tool:'Forge', profession:'Blacksmithing', tier:'II', mastery:2, craftTime:2,
    materials:[['LT039','Steel Ingot',1],['LT049','Leather Hide',1],['LT047','Flexible Reed',1]]},
  {id:'CR140', name:'Torch Bundle', outputName:'Torch', output:'LT023', copies:3, gold:2,
    tool:'Camp Kit', profession:'Artificing', tier:'I', mastery:0, craftTime:1,
    materials:[['LT042','Pine Lumber',1],['LT048','Resin Clump',1],['LT052','Linen Cloth',1]]},
  {id:'CR145', name:'Whetstone', output:'LT028', copies:2, gold:3,
    tool:'Forge', profession:'Blacksmithing', tier:'I', mastery:0, craftTime:1,
    materials:[['LT040','Obsidian Chunk',1]]},
  {id:'CR050', name:'Amulet of Vigor', output:'EQ097', rarity:'Common', copies:1, gold:35,
    tool:"Jeweler's Bench", profession:'Enchanting', tier:'II', mastery:2, craftTime:3,
    materials:[['LT101','Rough Emerald',1],['LT097','Silver Ingot',1],['LT055','Moonleaf',1]]},
  {id:'CR058', name:'Band of Recovery', output:'EQ099', rarity:'Uncommon', copies:1, gold:40,
    tool:"Jeweler's Bench", profession:'Enchanting', tier:'II', mastery:2, craftTime:3,
    materials:[['LT097','Silver Ingot',1],['LT055','Moonleaf',2],['LT101','Rough Emerald',1]]},
];

function stockedRecipeState({rarity,output}) {
  const stock=rarity?g.equipmentDecks[rarity]:g.lootDeck;
  return {gold:g.gold, actions:g.actions, inventory:structuredClone(g.inventory.Aldric),
    stock:stock.filter(id=>id===output).length,
    equipmentDeck:rarity?[...stock]:null, materialsDeck:[...g.lootDeck],
    discard:[...g.lootDiscard], chosen:g.campaign.downtimeActivities3252?.Aldric?.type};
}

for (const spec of stockedRecipes) refineTest(`${spec.id} pays the ${spec.tool.replace("'",'’')} for one physical ${spec.name}`, async ({page,server},info)=>{
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(server.url,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.ascDowntime33622&&window.ascMasterworksDowntimeCapability1061);
  await page.evaluate(spec=>{
    init('Q001',['Aldric']);
    const town=g.tiles['0,0'];
    if(town.id!=='L000')throw Error('Expected the authored Stonebrook starting tile.');
    town.enemies=[];
    g.campaign.instanceId32537='stocked-recipe-audit';
    if(!ascMasterworksDowntimeCapability1061.activateFresh(g))throw Error('Expected Masterworks in this save.');
    const completed={event:'WE001',quest:'Q001',day:1,outcome:'Completed'};
    Object.assign(g.campaign,{day:2,downtime:true,lastQuestOutcome:completed,
      history:[completed],professionMastery3280:{[spec.profession]:Math.max(0,spec.mastery-1)},facilityChanges:{},
      afterQuestExplore32920:{active:false},afterQuestExploreDismissed32920:{Q001:true}});
    g.campaign.questStatus.Q001='Completed';
    g.campaign.q001.resolved=true;
    g.gold=spec.gold+13;
    g.lootDiscard=[];
    for(const [id,,qty] of spec.materials){
      for(let i=0;i<qty;i++){
        const index=g.lootDeck.indexOf(id);
        if(index<0)throw Error('Missing an authored copy of '+id);
        g.lootDeck.splice(index,1);
      }
      addInventoryItem('Aldric',id,'loot',qty);
    }
    const stock=spec.rarity?g.equipmentDecks[spec.rarity]:g.lootDeck;
    if(stock.filter(id=>id===spec.output).length!==spec.copies)
      throw Error('Expected the printed stock of '+spec.output);
    for(let i=1;i<spec.copies;i++)g.lootDiscard.push(stock.splice(stock.indexOf(spec.output),1)[0]);
    lobbySetMultiplayerControls('local','STOCKED-RECIPE-AUDIT','Aldric');
    lobbyClose();
    render();
  },spec);
  await page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}).click();
  await page.locator('#invTabDowntime').click();
  const activity=page.locator('[data-downtime-hero33622="Aldric"]');
  await activity.getByRole('button',{name:'Craft',exact:true}).click();
  await expect(activity).toContainText('Chosen: Craft');
  await page.locator('#invTabCrafting').click();
  await page.locator('#craftSearch').fill(spec.id);
  const recipe=page.locator('#craftingList .craftRecipe').filter({hasText:`${spec.id} — ${spec.name}`});
  const craft=recipe.getByRole('button',{name:'Craft',exact:true});
  await expect(page.locator('#craftLocation')).toContainText('Stonebrook');
  const craftTime=spec.craftTime===1?'1 Action':`${spec.craftTime} Actions`;
  await expect(recipe.locator('.craftMeta')).toContainText(`Tier ${spec.tier} · ${craftTime} · ${spec.gold} Gold · Tool: ${spec.tool}`);
  for(const [,name,qty] of spec.materials)await expect(recipe).toContainText(`${name} x${qty}`);
  await expect(recipe).toContainText(`Result: ${spec.outputName||spec.name}`);
  const before=await page.evaluate(stockedRecipeState,spec);
  expect(before).toMatchObject({gold:spec.gold+13,stock:1,chosen:'Craft',discard:Array(spec.copies-1).fill(spec.output)});
  if(spec.mastery>0){
    await expect(recipe).toContainText(`${spec.profession} Tier ${spec.tier} required.`);
    await expect(craft).toBeDisabled();
  }else await expect(craft).toBeEnabled();
  await page.evaluate(({profession,mastery,tool})=>{
    g.campaign.professionMastery3280[profession]=mastery;
    g.campaign.facilityChanges.L000={disabled:[tool]};
    renderInventory();
  },spec);
  await expect(recipe).toContainText(`Requires ${spec.tool}`);
  await expect(craft).toBeDisabled();
  expect(await page.evaluate(stockedRecipeState,spec)).toEqual(before);

  await page.evaluate(({rarity,output})=>{
    delete g.campaign.facilityChanges.L000;
    if(rarity)g.equipmentDecks[rarity]=g.equipmentDecks[rarity].filter(id=>id!==output);
    else g.lootDiscard.push(g.lootDeck.splice(g.lootDeck.indexOf(output),1)[0]);
    renderInventory();
  },spec);
  await expect(recipe).toContainText(spec.rarity?`requires an available card in the ${spec.rarity} Equipment Deck`:
    'requires one available card in the Loot Deck');
  await expect(craft).toBeDisabled();
  expect(await page.evaluate(stockedRecipeState,spec)).toMatchObject({gold:before.gold,actions:before.actions,
    inventory:before.inventory,stock:0,chosen:'Craft'});
  await page.evaluate(({rarity,equipmentDeck,materialsDeck,discard})=>{
    if(rarity)g.equipmentDecks[rarity]=equipmentDeck;
    g.lootDeck=materialsDeck;
    g.lootDiscard=discard;
    renderInventory();
  },{rarity:spec.rarity,...before});
  expect(await page.evaluate(stockedRecipeState,spec)).toEqual(before);
  await expect(craft).toBeEnabled();
  await craft.click();
  const ingredientIDs=new Set(spec.materials.map(([id])=>id)),kind=spec.rarity?'equipment':'loot';
  const inventory=before.inventory.filter(item=>!ingredientIDs.has(item.id));
  const carried=inventory.findIndex(item=>item.id===spec.output&&item.kind===kind);
  if(carried===-1)inventory.push({key:`${kind}:${spec.output}`,id:spec.output,kind,qty:1});
  else inventory[carried]={...inventory[carried],qty:inventory[carried].qty+1};
  const after={...before,gold:13,stock:0,
    equipmentDeck:before.equipmentDeck?.filter(id=>id!==spec.output)??null,
    materialsDeck:spec.rarity?before.materialsDeck:before.materialsDeck.filter(id=>id!==spec.output),
    inventory,
    discard:[...before.discard,...spec.materials.flatMap(([id,,qty])=>Array(qty).fill(id))]};
  await expect.poll(()=>page.evaluate(stockedRecipeState,spec)).toEqual(after);
  await expect(craft).toBeDisabled();
  await page.evaluate(()=>applyLoadedSave(buildSaveFile('Stonebrook after crafting')));
  expect(await page.evaluate(stockedRecipeState,spec)).toEqual(after);
  expect(errors).toEqual([]);
  await info.attach(spec.rarity?'jeweler-recipe-proof':'consumable-recipe-proof',
    {contentType:'application/json',body:JSON.stringify({spec,before,after})});
});
