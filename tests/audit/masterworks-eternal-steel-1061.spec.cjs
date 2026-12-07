const {test, expect} = require('@playwright/test');
const {spawn} = require('node:child_process');
const {once} = require('node:events');
const fs = require('node:fs/promises');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const forge = require('../../public/masterworks-forge-1061.js');
const equipment = require('../../public/equipment-instances-1061.js');
const preparation = require('../../public/masterworks-downtime-rules-1061.js');

let server;
const hero = 'Rowan';
const armor = 'EQ082';
const recipeId = 'XR017';

async function isolatedServer() {
 const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'eternal-steel-1061-'));
 const listener = net.createServer();
 listener.listen(0, '127.0.0.1');
 await once(listener, 'listening');
 const {port} = listener.address();
 await new Promise((resolve, reject) => listener.close(error => error ? reject(error) : resolve()));
 const url = `http://127.0.0.1:${port}/`;
 const child = spawn(process.execPath, ['server.js'], {cwd: path.resolve(__dirname, '../..'),
  env: {...process.env, PORT: String(port), ASCENDANCE_DATA_DIR: dir}, stdio: ['ignore', 'pipe', 'pipe']});
 let output = '';
 for (const stream of [child.stdout, child.stderr]) stream.on('data', data => {output = (output + data).slice(-5000);});
 async function close() {
  if (child.exitCode === null && !child.signalCode) {
   const ended = once(child, 'exit');child.kill('SIGTERM');await ended;
  }
  await fs.rm(dir, {recursive: true, force: true});
 }
 try {
  await expect.poll(async () => {
   if (child.exitCode !== null) throw Error(output);
   try {return (await fetch(url + 'health')).ok;} catch (_) {return false;}
  }, {timeout: 15000}).toBe(true);
  return {url, dir, close};
 } catch (error) {await close();throw error;}
}

async function open(page) {
 page.removeAllListeners('dialog');
 page.on('dialog', dialog => dialog.dismiss());
 await page.goto(server.url, {waitUntil: 'domcontentloaded'});
 await page.waitForFunction(() => window.ascEquipmentLootParity33612 && window.ascEnemyRuntime1074?.ready() && window.ascStatus33627?.ready());
 await page.evaluate(() => {
  window.steelPackets = [];
  const before = mpHandleMessage;
  mpHandleMessage = function (message) {steelPackets.push(message);return before.apply(this, arguments);};
 });
}

async function seed(page) {
 return page.evaluate(() => {
  init('Q025', ['Rowan']);lobbyClose();
  const {campaign} = g;
  Object.assign(campaign, {instanceId32537:'eternal-steel-browser', masterworksDowntime1061:true,
   masterworksDowntimeAuthority1061:'eternal-steel-browser', downtime:true,
   day:2, knownBlueprints:['BP-XR017'], professionMastery3280:{Blacksmithing:7},
   lastQuestOutcome:{quest:'Q025',day:1,outcome:'Completed'}});
  campaign.afterQuestExplore32920 = {active: false};
  g.round = 4;g.gold = 155;g.activeHero = 'Rowan';
  g.tiles['0,0'] = {...structuredClone(LOCS.find(tile => tile.id === 'L089')), revealed:true, visited:true, enemies:[]};
  g.inventory.Rowan = [
   {key:'loot:LT100',kind:'loot',id:'LT100',qty:1}, {key:'loot:LT037',kind:'loot',id:'LT037',qty:1},
   {key:'loot:LT039',kind:'loot',id:'LT039',qty:2}, {key:'equipment:EQ082',kind:'equipment',id:'EQ082',qty:1},
  ];
  g.equipped.Rowan = {Weapon:'EQ045',Armor:'EQ082',Shield:null,Offhand:null,Accessory:[]};
  const rowan = runtimeHeroState('Rowan');
  rowan.hp = 9;rowan.conditions = [];
  const cards = [...rowan.hand,...rowan.deck,...rowan.discard];
  rowan.hand = [];rowan.deck = cards.filter(card => card.speed !== 'Reaction');rowan.discard = [];
  const state = serializableGameState();state.adventureStarted32723 = true;state.game.adventureStarted32723 = true;
  return state;
 });
}

function installChoice(game) {
 const quote = forge.playerQuote(game, hero, {recipeId});
 expect(quote.error).toBeUndefined();
 const target = quote.targets.find(item => item.source === 'equipped' && item.slot === 'Armor');
 expect(target.itemId).toBe(armor);
 return {recipeId, reference:quote.reference, targetReference:target.reference};
}

function craftAndInstall(state) {
 const game = state.game, mount = forge.playerCraftAndInstall(game, hero, {...installChoice(game),commandId:'craft-eternal-steel'});
 expect(mount.error).toBeUndefined();
 expect(mount.goldSpent).toBe(150);
 expect(game.gold).toBe(5);
 return mount.receipt.targetId;
}

async function enemy(page) {
 return page.evaluate(() => encounterEnemy320('E051'));
}

function activeEncounter(state, attacker) {
 state.game.campaign.downtime = false;
 delete state.game.campaign.lastQuestOutcome;
 state.game.tiles['0,0'].enemies = [attacker];
 return state;
}

function expectAttack(game, baselineArmor, beforeHP) {
 const text = game.adventureLog.map(row => typeof row === 'string' ? row : row.message || row.text)
  .find(row => row?.includes('ENEMY ATTACK — Shale Crawler'));
 const [die, attack, armorUsed, shownDamage] = (text?.match(/d6 (\d+) · Enemy Attack (\d+) · Effective Armor (\d+) · Pre-Reaction Damage (\d+)/) || []).slice(1).map(Number);
 expect(armorUsed).toBe(baselineArmor + 2);
 expect(shownDamage).toBe(Math.max(1, die + attack - armorUsed));
 expect(beforeHP - game.heroRuntimeStates.Rowan.hp).toBe(shownDamage);
 expect(Math.max(1, die + attack - baselineArmor) - shownDamage).toBe(2);
}

test.beforeAll(async () => {server = await isolatedServer();});
test.afterAll(async () => {await server?.close();});

test('Eternal Steel changes solo Armor display and damage only while the exact crafted copy is equipped', async ({page}) => {
 await open(page);
 const state = await seed(page), baseline = await page.evaluate(() => heroArmorValue('Rowan'));
 const instanceId = craftAndInstall(state);
 await page.evaluate(state => {applySerializedGameState(state);render();}, state);
 await expect(page.locator('#partyPanel')).toContainText(`Armor ${baseline + 2}`);
 const proof = await page.evaluate(instanceId => {
  unequipItem('Rowan', 'Armor');
  const carried = g.inventory.Rowan.find(item => item.instanceId === instanceId);
  equipInventoryItem('Rowan', 'equipment:EQ082');
  const regular = heroArmorValue('Rowan');
  equipInventoryItem('Rowan', 'equipment:EQ082', instanceId);
  return {carriedId: carried.instanceId, regular, enhanced: heroArmorValue('Rowan')};
 }, instanceId);
 expect(proof).toEqual({carriedId:instanceId, regular:baseline, enhanced:baseline + 2});
 const attack = activeEncounter(state, await enemy(page));
 const settled = await page.evaluate(async state => {applySerializedGameState(state);await endTurn();return g;}, attack);
 expectAttack(settled, baseline, 9);
 expect(equipment.equippedAt(settled, hero, 'Armor').instanceId).toBe(instanceId);
});

test('Eternal Steel affects the real seeded room round and survives its atomic save and rejoin', async ({page}) => {
 await open(page);
 const state = await seed(page), baseline = await page.evaluate(() => heroArmorValue('Rowan'));
 const instanceId = craftAndInstall(state), room = `ETERNAL${Date.now()}`;
 const pathToSave = path.join(server.dir, room + '.json');
 await fs.writeFile(pathToSave, JSON.stringify({state: activeEncounter(state, await enemy(page))}));
 const join = async () => {
  await page.evaluate(room => {lobbySetMultiplayerControls('remote',room,'Rowan');mpFreshNewGame32529=false;mpConnect();}, room);
  await page.waitForFunction(() => mpJoinReady && document.body.dataset.ascAdventureActive === '1' && g.campaign.instanceId32537 === 'eternal-steel-browser');
 };
 await join();
 await expect(page.locator('#partyPanel')).toContainText(`Armor ${baseline + 2}`);
 await page.evaluate(() => ascRoomTurn33618.claim());
 await page.waitForFunction(() => ascRoomTurn33618.state()?.turnHero === 'Rowan');
 await page.evaluate(() => ascRoomTurn33618.end());
 await page.waitForFunction(() => steelPackets.some(message => ['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(message.type)));
 const reply = await page.evaluate(() => steelPackets.find(message => ['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(message.type)));
 expect(reply.type, reply.data.reason || 'Room phase committed').toBe('ROUND_RESOLVE_ACK');
 const saved = JSON.parse(await fs.readFile(pathToSave, 'utf8')).state.game;
 expectAttack(saved, baseline, 9);
 expect(equipment.equippedAt(saved, hero, 'Armor').instanceId).toBe(instanceId);
 expect(saved.campaign[forge.field]).toEqual(state.game.campaign[forge.field]);
 await open(page);await join();
 await expect(page.locator('#partyPanel')).toContainText(`Armor ${baseline + 2}`);
 expect(await page.evaluate(() => heroCurrentHp('Rowan'))).toBe(saved.heroRuntimeStates.Rowan.hp);
});

test('Production Eternal Steel changes the exact equipped copy through the typed room ledger', async ({page}) => {
 await open(page);
 const state = await seed(page), room = `ETERNALINSTALL${Date.now()}`;
 const saveFile = path.join(server.dir, room + '.json');
 await fs.writeFile(saveFile, JSON.stringify({state}));
 const join = async () => {
  await page.evaluate(room => {lobbySetMultiplayerControls('remote',room,'Rowan');mpFreshNewGame32529=false;mpConnect();}, room);
  await page.waitForFunction(() => mpJoinReady && document.body.dataset.ascAdventureActive === '1' && g.campaign.instanceId32537 === 'eternal-steel-browser');
 };
 const request = async cmd => {
  const from = await page.evaluate(cmd => {const from=steelPackets.length;mpSend('DOWNTIME_COMMAND',cmd);return from;},cmd);
  const response = await page.waitForFunction(({from,id}) => steelPackets.slice(from).find(packet =>
   packet.type.startsWith('DOWNTIME_COMMAND_') && packet.data.id === id),{from,id:cmd.id});
  return response.jsonValue();
 };
 const read = async () => JSON.parse(await fs.readFile(saveFile,'utf8')).state.game;
 await join();
 const before = await read(), baseline = await page.evaluate(() => heroArmorValue('Rowan'));
 const command = {id:'typed-eternal-steel',hero,op:'MASTERWORKS_INSTALL',type:'MasterworksInstall',
  token:preparation.token(before),...installChoice(before)};
 // Only the typed Masterworks install and the ordinary rune route may carry a target.
 for (const invalid of [
  {...command,id:'typed-ordinary-steel',op:'ACTIVITY',type:'Craft'},
  {...command,id:'typed-wrong-steel-type',type:'CraftRecipe'},
  {...command,id:'typed-missing-steel-target',targetReference:undefined},
  {...command,id:'typed-empty-steel-target',targetReference:''},
  {...command,id:'typed-oversized-steel-target',targetReference:'x'.repeat(2501)},
 ]) {
  const rejected = await request(invalid);
  expect(rejected.type).toBe('DOWNTIME_COMMAND_REJECTED');
  expect(rejected.data.reason).toMatch(/Choose the exact Equipment to enhance/);
  const unchanged = await read();
  expect(unchanged.gold).toBe(before.gold);
  expect(unchanged.inventory).toEqual(before.inventory);
  expect(unchanged.lootDiscard).toEqual(before.lootDiscard);
 }
 const stale = await request({...command,id:'typed-stale-steel',targetReference:'stale'});
 expect(stale.type).toBe('DOWNTIME_COMMAND_REJECTED');
 expect((await read()).gold).toBe(before.gold);
 const installed = await request(command);
 expect(installed.type,installed.data.reason).toBe('DOWNTIME_COMMAND_ACK');
 const receipt = installed.data.result.receipt;
 expect(receipt).toMatchObject({operation:'install',recipeId,itemId:armor,hero});
 await expect(page.locator('#partyPanel')).toContainText(`Armor ${baseline + 2}`);
 expect(installed.data.result.goldSpent).toBe(150);
 expect((await read()).gold).toBe(5);
 expect((await request(command)).data.duplicate).toBe(true);

 await page.evaluate(() => openInventoryScreen('inventory'));
 await page.locator('#equippedList .invCard').filter({hasText:/Attached enhancement · Eternal Steel|Equipment instance/}).getByRole('button',{name:'Unequip'}).click();
 await expect.poll(async () => (await read()).inventory.Rowan.some(row => row.instanceId === receipt.targetId)).toBe(true);
 expect(await page.evaluate(() => ascEquipmentInstances1061.eternalSteelArmor(g,'Rowan'))).toBe(0);
 await page.locator('#inventoryList .invCard').filter({hasText:/Attached enhancement · Eternal Steel|Equipment instance/}).getByRole('button',{name:'Equip',exact:true}).click();
 await expect.poll(async () => equipment.equippedAt(await read(),hero,'Armor')?.instanceId).toBe(receipt.targetId);
 await open(page);await join();
 await expect(page.locator('#partyPanel')).toContainText(`Armor ${baseline + 2}`);
 const stripped = await request({id:'typed-strip-steel',hero,op:'MASTERWORKS_STRIP',type:'MasterworksStrip',
  token:command.token,targetId:receipt.targetId});
 expect(stripped.type,stripped.data.reason).toBe('DOWNTIME_COMMAND_ACK');
 const final = await read();
 expect(final.equipped.Rowan.Armor).toBe(armor);
 expect(equipment.equippedAt(final,hero,'Armor')).toBeUndefined();
 expect(final.campaign[forge.field].receipts.map(row => row.operation)).toEqual(['forge','install','strip']);
 await expect(page.locator('#partyPanel')).toContainText(`Armor ${baseline}`);
});
