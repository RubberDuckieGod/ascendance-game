const {test, expect} = require('@playwright/test');
const {spawn} = require('node:child_process');
const {once} = require('node:events');
const fs = require('node:fs/promises');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const forge = require('../../public/masterworks-forge-1061.js');
const equipment = require('../../public/equipment-instances-1061.js');

let server;
const hero = 'Rowan';
const armor = 'EQ082';
const recipeId = 'XR017';
const playtest = {playtest: true};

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
  Object.assign(campaign, {instanceId32537:'eternal-steel-browser', masterworksDowntime1061:true, downtime:true,
   day:2, knownBlueprints:['BP-XR017'], professionMastery3280:{Blacksmithing:7}});
  campaign.afterQuestExplore32920 = {active: false};
  g.round = 4;g.gold = 155;g.activeHero = 'Rowan';
  g.tiles['0,0'].facilities = ['Master Forge'];g.tiles['0,0'].enemies = [];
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

function craftAndInstall(state) {
 const game = state.game, quote = forge.previewCraft(game, hero, {recipeId}, playtest);
 expect(quote.error).toBeUndefined();
 const result = forge.craft(game, hero, {recipeId, commandId:'craft-eternal-steel', reference:quote.reference}, playtest);
 expect(result.error).toBeUndefined();
 const enhancementId = result.copy.instanceId;
 const target = forge.installationOptions(game, hero, enhancementId, playtest).targets.find(item => item.source === 'equipped' && item.slot === 'Armor');
 expect(target.itemId).toBe(armor);
 const mount = forge.install(game, hero, {enhancementId, commandId:'install-eternal-steel', reference:target.reference}, playtest);
 expect(mount.error).toBeUndefined();
 expect(game.gold).toBe(0);
 return mount.receipt.targetId;
}

async function enemy(page) {
 return page.evaluate(() => encounterEnemy320('E051'));
}

function activeEncounter(state, attacker) {
 state.game.campaign.downtime = false;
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

function mountChronoCore(state) {
 const {game} = state, recipeId = 'XR018';
 const loot = id => ({key:`loot:${id}`,kind:'loot',id,qty:1});
 Object.assign(game.campaign,{instanceId32537:'chrono-core-browser',knownBlueprints:['BP-XR018'],professionMastery3280:{Artificing:10}});
 // The fixture supplies the required tool to exercise the actual saved Forge
 // receipt and gameplay. Campaign tool access comes from authored locations.
 game.tiles['0,0'].facilities = ['Master Workbench'];
 game.gold = 240;
 game.inventory.Rowan = ['LT066','LT062','LT100','LT150'].map(loot);
 game.equipped.Rowan.Accessory = ['EQ098'];
 const quote = forge.previewCraft(game,hero,{recipeId},playtest);
 expect(quote.error).toBeUndefined();
 const forged = forge.craft(game,hero,{recipeId,commandId:'test-forge-chrono',reference:quote.reference},playtest);
 expect(forged.error).toBeUndefined();
 const enhancementId = forged.copy.instanceId;
 const target = forge.installationOptions(game,hero,enhancementId,playtest).targets.find(item => item.source === 'equipped' && item.slot === 'Accessory');
 expect(target.itemId).toBe('EQ098');
 const mounted = forge.install(game,hero,{enhancementId,commandId:'test-install-chrono',reference:target.reference},playtest);
 expect(mounted.error).toBeUndefined();
 return mounted.receipt.targetId;
}

test('Chrono Core grants one Action at solo turn start and holds its usage through an Orb extra turn', async ({page}) => {
 await open(page);
 const state = await seed(page), instanceId = mountChronoCore(state);
 await page.evaluate(state => {applySerializedGameState(state);render();},state);
 expect(await page.evaluate(() => g.campaign.masterworksChronoCore1061)).toBeUndefined();
 const turn = await page.evaluate(() => {
  g.campaign.downtime = false;
  render();
  return {actions:heroActionCount('Rowan'),grant:g.campaign.masterworksChronoCore1061.grants.Rowan};
 });
 expect(turn).toMatchObject({actions:4,grant:{instanceId,actions:1}});
 const further = await page.evaluate(async instanceId => {
  unequipItem('Rowan','Accessory',0);
  const carried = g.inventory.Rowan.find(row => row.instanceId === instanceId)?.instanceId;
  equipInventoryItem('Rowan','equipment:EQ098',instanceId);
  const reequipped = heroActionCount('Rowan'), extra = await extraTurn33621('Rowan');
  return {carried,reequipped,extra,actions:heroActionCount('Rowan'),grant:g.campaign.masterworksChronoCore1061.grants.Rowan};
 },instanceId);
 expect(further).toEqual({carried:instanceId,reequipped:4,extra:{extraTurn:'LT150'},actions:3,grant:turn.grant});
 await page.evaluate(() => endTurn());
 await page.waitForFunction(() => g.round === 5 && heroActionCount('Rowan') === 4);
 expect(await page.evaluate(() => g.campaign.masterworksChronoCore1061.grants.Rowan.token)).not.toBe(turn.grant.token);
});

test('Chrono Core persists authoritative Actions and its usage across room reconnect and Orb extra turn', async ({page}) => {
 test.setTimeout(120000);
 await open(page);
 const state = await seed(page), instanceId = mountChronoCore(state), room = `CHRONO${Date.now()}`;
 const pathToSave = path.join(server.dir, room + '.json');
 await fs.writeFile(pathToSave,JSON.stringify({state:activeEncounter(state,await enemy(page))}));
 const join = async () => {
  await page.evaluate(room => {lobbySetMultiplayerControls('remote',room,'Rowan');mpFreshNewGame32529=false;mpConnect();},room);
  await page.waitForFunction(() => mpJoinReady && document.body.dataset.ascAdventureActive === '1' && g.campaign.instanceId32537 === 'chrono-core-browser');
 };
 const roomSave = async () => JSON.parse(await fs.readFile(pathToSave,'utf8')).state.game;
 await join();
 await page.evaluate(() => ascRoomTurn33618.claim());
 await page.waitForFunction(() => ascRoomTurn33618.state()?.actions?.Rowan === 4);
 await expect.poll(async () => (await roomSave()).campaign[equipment.chronoCoreField]?.grants?.Rowan?.instanceId).toBe(instanceId);
 const grant = (await roomSave()).campaign[equipment.chronoCoreField];
 expect(grant.grants.Rowan).toMatchObject({instanceId,actions:1});
 await open(page);await join();
 await page.waitForFunction(() => ascRoomTurn33618.state()?.actions?.Rowan === 4 && g.campaign.masterworksChronoCore1061?.grants?.Rowan);
 await page.evaluate(() => ascRoomTurn33618.claim());
 await page.waitForFunction(() => ascRoomTurn33618.state()?.turnHero === 'Rowan' && controlledHero() === 'Rowan');
 const orb = await page.evaluate(() => extraTurn33621('Rowan'));
 expect(orb).toMatchObject({extraTurn:'LT150'});
 await page.waitForFunction(() => ascRoomTurn33618.state()?.actions?.Rowan === 3);
 expect((await roomSave()).campaign[equipment.chronoCoreField]).toEqual(grant);
 expect(await page.evaluate(() => g.campaign.masterworksChronoCore1061)).toEqual(grant);
 expect(await page.evaluate(() => ascRoomTurn33618.end())).toBe(true);
 await expect.poll(async () => (await roomSave()).round,{timeout:20000}).toBe(5);
 await page.waitForFunction(() => ascRoomTurn33618.state()?.round === 5);
 await page.evaluate(() => ascRoomTurn33618.claim());
 await page.waitForFunction(() => ascRoomTurn33618.state()?.actions?.Rowan === 4);
 expect((await roomSave()).campaign[equipment.chronoCoreField].grants.Rowan.token).not.toBe(grant.grants.Rowan.token);
});
