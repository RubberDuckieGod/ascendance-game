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
      await use({ url, dir });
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

async function seedHideCraft(page,server,hero,hides){
  await page.goto(server.url,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.ascDowntime33622&&window.ascMasterworksDowntimeCapability1061);
  return page.evaluate(({hero,hides})=>{
    const quest='Q027';
    init(quest,hero==='Aldric'?['Aldric']:['Aldric','Lyra']);
    g.campaign.instanceId32537='fortress-hide-'+hero;
    if(!ascMasterworksDowntimeCapability1061.activateFresh(g))throw Error('Expected fresh Downtime capability.');
    const forge=structuredClone(LOCS.find(tile=>tile.id==='L089'));
    Object.assign(forge,{revealed:true,visited:true,revealResolved:true,enemies:[]});
    g.tiles={'0,0':forge};
    g.hero={x:0,y:0};
    if(hero==='Lyra')Object.assign(g.lyra,{x:0,y:0});
    const outcome={quest,day:1,outcome:'Completed'};
    Object.assign(g.campaign,{day:2,downtime:true,lastQuestOutcome:outcome,history:[outcome],
      afterQuestExplore32920:{active:false},afterQuestExploreDismissed32920:{[quest]:true},
      serviceAccess:{L089:true},professionMastery3280:{Blacksmithing:7},factionReputation3342:{}});
    g.campaign.questStatus[quest]='Completed';
    g.gold=200;
    g.lootDiscard=[];
    for(const [id,qty] of [['LT039',6],['LT100',2],...hides]){
      for(let copy=0;copy<qty;copy++){
        const index=g.lootDeck.indexOf(id);
        if(index<0)throw Error('Actual Loot stock is missing '+id);
        g.lootDeck.splice(index,1);
      }
      addInventoryItem(hero,id,'loot',qty);
    }
    if(!g.equipmentDecks.Epic.includes('EQ093'))throw Error('Actual Epic stock is missing Fortress Plate');
    g.activeHero='Aldric';
    lobbyClose();
    render();
    const state=serializableGameState();
    state.adventureStarted32723=state.game.adventureStarted32723=true;
    return state;
  },{hero,hides});
}

async function fortressCraftCard(page,hero){
  await page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}).click();
  await page.locator('#invTabDowntime').click();
  const activity=page.locator(`[data-downtime-hero33622="${hero}"]`);
  await activity.getByRole('button',{name:'Craft',exact:true}).click();
  await expect(activity).toContainText('Chosen: Craft');
  await page.locator('#invTabCrafting').click();
  await page.locator('#craftSearch').fill('CR093');
  const card=page.locator('#craftingList .craftRecipe').filter({hasText:'CR093 — Fortress Plate'});
  await expect(card).toContainText('Tool: Master Forge');
  await expect(card).toContainText('180 Gold');
  await expect(card).toContainText('Thick Hide x2');
  return card;
}

const fortressRun=(page,hero)=>page.evaluate(hero=>{
  const ids=['LT039','LT100','LT050','LT082','EQ093'];
  const quant=id=>(g.inventory[hero]||[]).filter(row=>row.id===id).reduce((total,row)=>total+Number(row.qty),0);
  return {gold:g.gold,actions:hero==='Aldric'?g.actions:g.lyra.actions,
    counts:Object.fromEntries(ids.map(id=>[id,quant(id)])),discard:[...g.lootDiscard],
    physicalStock:[...g.equipmentDecks.Epic],lootDeck:[...g.lootDeck]};
},hero);

function expectedFortress(before,hideDiscard){
  return {...before,gold:before.gold-175,counts:{LT039:0,LT100:0,LT050:0,LT082:0,EQ093:1},
    discard:[...Array(6).fill('LT039'),'LT100','LT100',...hideDiscard],
    physicalStock:before.physicalStock.filter(id=>id!=='EQ093')};
}

treeTest('LT082 links all four optional uses and crafts real Fortress Plate with two Beast Hides at High Forge',async({page,server})=>{
  await seedHideCraft(page,server,'Aldric',[['LT082',2]]);
  const card=await fortressCraftCard(page,'Aldric');
  const before=await fortressRun(page,'Aldric');
  const dialog=page.locator('#craftingTreeDialog1061');
  await item(card.locator('.craftingResult1061'),'EQ093').click();
  const armor=branch(dialog,'CR093');
  await expect(armor).toContainText('180 Gold listed');
  await ingredient(armor,'LT050','Thick Hide',2);
  const alternative=armor.locator('[data-crafting-tree-substitute="LT082"]');
  await expect(alternative).toContainText('If needed, use up to 2');
  await item(alternative,'LT082').click();
  await expect(currentHeading(dialog,'Thick Beast Hide')).toBeFocused();
  await expect(dialog).toContainText('Warg · Cave Bear');
  await expect(dialog).not.toContainText('Large Beast');
  for(const [id,qty] of [['CR020',1],['CR022',1],['CR048',2],['CR093',2]]){
    const use=dialog.locator(`[data-crafting-tree-use="${id}"]`);
    await expect(use).toHaveAttribute('data-quantity',String(qty));
    await expect(use).toContainText('Thick Hide if needed');
  }
  for(const [id,qty] of [['CR102',2],['CR181',1]]){
    const direct=dialog.locator(`[data-crafting-tree-use="${id}"]`);
    await expect(direct).toHaveAttribute('data-quantity',String(qty));
    await expect(direct).toContainText(`Uses ${qty} × Thick Beast Hide`);
  }
  await item(dialog.locator('[data-crafting-tree-use="CR093"]'),'EQ093').click();
  await expect(currentHeading(dialog,'Fortress Plate')).toBeFocused();
  await expect(branch(dialog,'CR093')).toHaveAttribute('data-crafting-tree-preferred','true');
  await dialog.getByRole('button',{name:'Close',exact:true}).click();
  expect(await fortressRun(page,'Aldric')).toEqual(before);
  await card.getByRole('button',{name:'Craft',exact:true}).click();
  await expect.poll(()=>fortressRun(page,'Aldric')).toEqual(expectedFortress(before,['LT082','LT082']));
});

async function joinHideRoom(page,room,hero){
  await page.evaluate(({room,hero})=>{
    lobbySetMultiplayerControls('remote',room,hero);
    mpFreshNewGame32529=false;
    mpConnect();
  },{room,hero});
  await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1'&&g.campaign.downtime);
}

treeTest('LT082 mixed Fortress Plate pays one ordinary hide and one Beast Hide in the authoritative room and survives replay',async({browser,server})=>{
  test.setTimeout(65000);
  const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
  const [host,actor]=await Promise.all(contexts.map(context=>context.newPage()));
  const room='FORTRESS-HIDE-'+Date.now(),commands=[];
  const acks=[];
  try{
    actor.on('websocket',socket=>{
      socket.on('framesent',frame=>{
        const packet=JSON.parse(String(frame.payload));
        if(packet.type==='DOWNTIME_COMMAND'&&packet.data?.op==='CRAFT_RECIPE')commands.push(packet.data);
      });
      socket.on('framereceived',frame=>{
        const packet=JSON.parse(String(frame.payload));
        if(packet.type==='DOWNTIME_COMMAND_ACK')acks.push(packet.data);
      });
    });
    const state=await seedHideCraft(host,server,'Lyra',[['LT050',1],['LT082',1]]);
    const file=path.join(server.dir,room+'.json');
    fs.writeFileSync(file,JSON.stringify({room,state}));
    await actor.goto(server.url,{waitUntil:'domcontentloaded'});
    await actor.waitForFunction(()=>window.ascDowntime33622);
    await joinHideRoom(host,room,'Aldric');
    await joinHideRoom(actor,room,'Lyra');
    const card=await fortressCraftCard(actor,'Lyra');
    const before=await fortressRun(actor,'Lyra');
    const after=expectedFortress(before,['LT050','LT082']);
    await card.getByRole('button',{name:'Craft',exact:true}).click();
    for(const page of [host,actor])await expect.poll(()=>fortressRun(page,'Lyra')).toEqual(after);
    expect(commands).toHaveLength(1);
    const command=commands[0];
    const persisted=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
    expect(persisted().downtimeAuthority33622.commands[command.id].result).toMatchObject({
      recipeId:'CR093',goldSpent:175,materialSubstitution:null,consumeCrystal:false,
      materials:[{id:'LT039',qty:6},{id:'LT100',qty:2},{id:'LT050',qty:1},{id:'LT082',qty:1}],
    });
    await actor.evaluate(()=>mpSocket.close());
    await actor.waitForFunction(()=>!mpConnected());
    await actor.goto(server.url,{waitUntil:'domcontentloaded'});
    await actor.waitForFunction(()=>window.ascDowntime33622);
    await joinHideRoom(actor,room,'Lyra');
    await expect.poll(()=>fortressRun(actor,'Lyra')).toEqual(after);
    await actor.evaluate(data=>mpSend('DOWNTIME_COMMAND',data),command);
    await expect.poll(()=>acks.find(ack=>ack.id===command.id&&ack.duplicate)?.duplicate).toBe(true);
    expect(persisted().gold).toBe(after.gold);
    expect(persisted().lootDiscard).toEqual(after.discard);
    await expect.poll(()=>fortressRun(actor,'Lyra')).toEqual(after);
  }finally{
    await Promise.allSettled(contexts.map(context=>context.close()));
  }
});
