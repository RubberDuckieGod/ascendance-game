const {test, expect} = require('@playwright/test');
const fs = require('node:fs/promises');
const {tmpdir} = require('node:os');
const path = require('node:path');
const net = require('node:net');
const {spawn} = require('node:child_process');
const {once} = require('node:events');

test.describe.configure({timeout: 120000});

let server;
test.beforeAll(async () => {
 const dir = await fs.mkdtemp(path.join(tmpdir(), 'asc-lava-reveal-'));
 const listener = net.createServer();
 listener.listen(0, '127.0.0.1');
 await once(listener, 'listening');
 const {port} = listener.address();
 await new Promise((resolve, reject) => listener.close(error => error ? reject(error) : resolve()));
 const child = spawn(process.execPath, ['server.js'], {
  cwd: path.resolve(__dirname, '../..'), env: {...process.env, PORT: String(port), ASCENDANCE_DATA_DIR: dir},
  stdio: ['ignore', 'pipe', 'pipe'],
 });
 let log = '';
 for (const stream of [child.stdout, child.stderr]) stream.on('data', data => {log = (log + data).slice(-20000);});
 const url = `http://127.0.0.1:${port}/`;
 server = {url, dir, async close() {
  if (child.exitCode === null && !child.signalCode) {
   const stopped = once(child, 'exit');
   child.kill('SIGTERM');
   await stopped;
  }
  await fs.rm(dir, {recursive: true, force: true});
 }};
 await expect.poll(async () => {
  if (child.exitCode !== null) throw Error(log);
  try {return (await fetch(url + 'health')).ok;} catch (_) {return false;}
 }, {timeout: 15000}).toBe(true);
});
test.afterAll(async () => {await server?.close();});

async function load(page, accept = [], useChoice = 0) {
 const messages = [];
 page.on('dialog', async dialog => {
  const message = dialog.message();
  messages.push(message);
  const wantsAccept = accept.some(label => message.includes(label));
  if (dialog.type() === 'prompt' && wantsAccept) await dialog.accept([...message.matchAll(/^\s*(\d+)\.\s+Use /gm)][useChoice]?.[1] || '1');
  else if (dialog.type() === 'confirm' && wantsAccept) await dialog.accept();
  else await dialog.dismiss();
 });
 await page.goto(server.url, {waitUntil: 'domcontentloaded'});
 await page.waitForFunction(() => window.ascEnemyRuntime1074?.ready() && window.ascHeroRuntime3362 && window.ascQuestTransition33626);
 await page.evaluate(() => {
  window.lavaWire = {received: [], sent: []};
  const receive = mpHandleMessage;
  mpHandleMessage = function (message) {
   lavaWire.received.push(message);
   if (message.type === 'ENEMY_CHOICE_OFFER1074' && lavaWire.holdChoices) return;
   return receive.apply(this, arguments);
  };
  const send = WebSocket.prototype.send;
  WebSocket.prototype.send = function (data) {
   if (typeof data === 'string') lavaWire.sent.push(JSON.parse(data));
   return send.apply(this, arguments);
  };
 });
 return messages;
}

async function fixture(page, spec) {
 return page.evaluate(({hero, partner, levels, hp, furyUsed = false, conditions = [], equipment = {}, inventory = {}, reactions = {}, bones = [], partnerActions, partnerPosition}) => {
  const party = partner ? [hero, partner] : [hero];
  init('Q003', party);
  lobbySetMultiplayerControls('local', 'LAVA-AUDIT', hero);
  lobbyClose();
  g.activeHero = hero;
  for (const [name, level] of Object.entries(levels)) {
   g.xp[name] = HERO_LEVEL_XP[level - 1];
   g.levels[name] = heroLevel(name);
   if (g.levels[name] !== level) throw Error(`The fixture did not unlock ${name} Level ${level}.`);
  }
  const body = ascStatusRules33627.body(g, hero);
  body.hp = hp;
  body.conditions = conditions;
  body.x = 0;
  body.y = 0;
  if (partner && partner !== 'Aldric') Object.assign(ascStatusRules33627.body(g, partner), {x: 0, y: 0});
  const origin = g.tiles['0,0'];
  Object.assign(origin, {terrain: 'Cave', can: ['Cave'], enemies: [], edges: {N: true, E: true, S: true, W: true}});
  if (partnerPosition) {
   const {x, y} = partnerPosition;
   Object.assign(ascStatusRules33627.body(g, partner), {x, y});
   g.tiles[`${x},${y}`] ??= {...structuredClone(origin), id: 'L001', visited: true};
  }
  for (const [owner, slots] of Object.entries(equipment)) Object.assign(g.equipped[owner], slots);
  for (const [owner, ids] of Object.entries(inventory)) for (const id of ids) {
   g.inventory[owner].push({key: `loot:${id}`, kind: 'loot', id, qty: 1});
  }
  for (const [owner, id] of Object.entries(reactions)) {
   const unit = ascStatusRules33627.body(g, owner);
   const definition = [...unit.hand, ...unit.deck, ...unit.discard, ...(HERO_RUNTIME_CARDS[owner] || [])].find(card => card.id === id);
   if (!definition) throw Error(`Missing authored Reaction ${id}.`);
   for (const zone of [unit.hand, unit.deck, unit.discard]) {
    const index = zone.findIndex(card => card.id === id);
    if (index !== -1) zone.splice(index, 1);
   }
   unit.hand.push({...structuredClone(definition), uid: `lava-reaction-${id}`});
  }
  for (const key of bones) {
   if (!ascBattlefieldSupport1071.place(g, key)) throw Error(`Fixture could not place a Bone Servant at ${key}.`);
  }
  const tile = structuredClone(LOCS.find(item => item.id === 'L033'));
  Object.assign(tile, {enemies: [], visited: false, revealResolved: false});
  if (!legal(tile, {x: 0, y: 0}).length) throw Error('Lava Vent has no legal placement in the fixture.');
  g.pool = [tile];
  if (furyUsed) {
   g.heroAbilityRuntime3362 ??= {};
   (g.heroAbilityRuntime3362.round ??= {})['Garruk::Fury Sustained'] = g.round;
  }
  render();
  const save = serializableGameState();
  save.adventureStarted32723 = true;
  save.game.adventureStarted32723 = true;
  if (partnerActions !== undefined) {
   save.game.roomAuthority3300 = {
    version: '3.36.21', round: g.round, phase: 'Hero Phase', turnHero: hero,
    started: {[hero]: true, [partner]: true}, actions: {[hero]: 3, [partner]: partnerActions},
    startSeqByHero: {[hero]: 1, [partner]: 1}, activationSeq: 2, seq: 4,
   };
  }
  return save;
 }, spec);
}

async function join(page, code, hero) {
 await page.evaluate(({code, hero}) => {
  lobbySetMultiplayerControls('remote', code, hero);
  mpFreshNewGame32529 = false;
  mpConnect();
 }, {code, hero});
 await page.waitForFunction(() => mpJoinReady && mpSocket?.readyState === WebSocket.OPEN && document.body.dataset.ascAdventureActive === '1');
}

async function setupRoom(a, b, spec) {
 const room = `LAVA${Date.now()}${Math.floor(Math.random() * 10000)}`;
 const save = await fixture(a, spec);
 await fs.writeFile(path.join(server.dir, room + '.json'), JSON.stringify({room, state: save}));
 await join(a, room, spec.hero);
 await join(b, room, spec.partner);
 await a.evaluate(() => ascRoomTurn33618.claim());
 await a.waitForFunction(hero => ascRoomTurn33618.state()?.turnHero === hero, spec.hero);
 return room;
}

async function place(page) {
 await page.locator('#explore').click();
 await page.waitForFunction(() => pLoc?.id === 'L033');
 await page.locator('#placements button').first().click();
 await page.waitForFunction(() => Object.values(g.tiles).some(tile => tile.id === 'L033'));
}

async function resolved(page) {
 await page.waitForFunction(() => !pLoc && Object.values(g.tiles).some(tile => tile.id === 'L033' && tile.revealResolved));
}

async function canonical(page) {
 const index = await page.evaluate(() => {
  const at = lavaWire.received.length;
  mpSend('REQUEST_STATE', {});
  return at;
 });
 await page.waitForFunction(at => lavaWire.received.slice(at).some(message => message.type === 'ROOM_STATE'), index);
 return page.evaluate(at => lavaWire.received.slice(at).find(message => message.type === 'ROOM_STATE').data.game, index);
}

async function waitForPacket(page, type, match) {
 await page.waitForFunction(({type, match}) => lavaWire.received.some(message => message.type === type &&
  Object.entries(match).every(([key, value]) => message.data?.[key] === value)), {type, match});
 return page.evaluate(({type, match}) => lavaWire.received.find(message => message.type === type &&
  Object.entries(match).every(([key, value]) => message.data?.[key] === value)).data, {type, match});
}

const garrukState = page => page.evaluate(() => ({
 hp: heroCurrentHp('Garruk'), fury: g.heroAbilityRuntime3362?.round?.['Garruk::Fury Sustained'],
 bloodrage: g.heroAbilityRuntime3362?.buffs?.['Garruk::Bloodrage'],
}));
// Garruk starts with Hardened Hide. Unequip it when testing his own reactions
// or the armor's first hazard reduction resolves the Reveal before they run.
const garrukWithoutArmor = {Garruk: {Armor: null}};

test('Lava Vent solo uses Garruk’s first low-Health reduction without granting Bloodrage for prevented damage', async ({page}) => {
 await load(page);
 await fixture(page, {hero: 'Garruk', levels: {Garruk: 7}, hp: 6, equipment: garrukWithoutArmor});
 await place(page);
 await resolved(page);
 expect(await garrukState(page)).toEqual({hp: 6, fury: 1, bloodrage: undefined});
});

test('Lava Vent Greater Bloodrage adds three to one real Garruk Attack, then clears', async ({page}) => {
 await load(page);
 await fixture(page, {hero: 'Garruk', levels: {Garruk: 4}, hp: 10, equipment: garrukWithoutArmor});
 await place(page);
 await resolved(page);
 expect(await garrukState(page)).toMatchObject({hp: 9, bloodrage: 3});
 await page.evaluate(() => {
  g.equipped.Garruk = {Weapon: null, Armor: null, Shield: null, Offhand: null, Accessory: []};
  // The vent is already resolved. Put an isolated target within reach for
  // both real Attacks, with one extra Action to avoid ending the round.
  runtimeHeroState('Garruk').actions = 3;
  const target = encounterEnemy320('E001');
  Object.assign(target, {hp: 40, armor: 0});
  g.tiles['0,0'].enemies.push(target);
  render();
 });
 const enemyHealth = () => page.evaluate(() => g.tiles['0,0'].enemies[0].hp);
 const initial = await enemyHealth();
 await page.locator('#attack').click();
 const first = await enemyHealth();
 await page.locator('#attack').click();
 const second = await enemyHealth();
 expect(first).toBeLessThan(initial);
 expect(second).toBeLessThan(first);
 expect(initial - first).toBe(first - second + 3);
 expect((await garrukState(page)).bloodrage).toBeUndefined();
});

test('Lava Vent room damage after Garruk’s spent reduction grants exactly one Greater Bloodrage and survives reconnect', async ({browser}) => {
 const [context, allyContext] = await Promise.all([browser.newContext(), browser.newContext()]);
 try {
  const [a, b] = await Promise.all([context.newPage(), allyContext.newPage()]);
  await Promise.all([load(a), load(b)]);
  const room = await setupRoom(a, b, {hero: 'Garruk', partner: 'Aldric', levels: {Garruk: 7}, hp: 6, furyUsed: true, equipment: garrukWithoutArmor});
  expect(await garrukState(a)).toEqual({hp: 6, fury: 1, bloodrage: undefined});
  await place(a);
  await resolved(a);
  const after = {hp: 5, fury: 1, bloodrage: 3};
  for (const page of [a, b]) await expect.poll(() => garrukState(page)).toEqual(after);
  const committed = await canonical(a);
  expect(committed.heroRuntimeStates.Garruk.hp).toBe(5);
  expect(committed.heroAbilityRuntime3362.buffs['Garruk::Bloodrage']).toBe(3);

  const placement = await a.evaluate(() => lavaWire.sent.find(message => message.type === 'EXPLORATION_COMMAND' && message.data?.op === 'EXPLORE_PLACE').data);
  await a.close();
  const fresh = await context.newPage();
  await load(fresh);
  await join(fresh, room, 'Garruk');
  await expect.poll(() => garrukState(fresh)).toEqual(after);
  await fresh.evaluate(command => mpSend('EXPLORATION_COMMAND', command), placement);
  await fresh.waitForFunction(id => lavaWire.received.some(message => message.data?.id === id && /_(ACK|REJECTED)$/.test(message.type)), placement.id);
  expect(await garrukState(fresh)).toEqual(after);
  const saved = await canonical(fresh);
  expect(saved.heroRuntimeStates.Garruk.hp).toBe(5);
  expect(saved.heroAbilityRuntime3362.buffs['Garruk::Bloodrage']).toBe(3);
 } finally {await Promise.all([context.close(), allyContext.close()]);}
});

test('Lava Vent solo offers Garruk Level 12 Unbreakable Rage before a lethal hit', async ({page}) => {
 const prompts = await load(page, ['Unbreakable Rage']);
 await fixture(page, {hero: 'Garruk', levels: {Garruk: 12}, hp: 1, furyUsed: true, equipment: garrukWithoutArmor});
 await place(page);
 await resolved(page);
 expect(await garrukState(page)).toEqual({hp: 1, fury: 1, bloodrage: undefined});
 expect(prompts.filter(prompt => prompt.includes('Unbreakable Rage'))).toHaveLength(1);
 const saved = await page.evaluate(() => ({
  used: g.heroAbilityRuntime3362.quest['Garruk::Unbreakable Rage'], fate: g.campaign.heroFates.Garruk?.status,
 }));
 expect(saved.used).toBeTruthy();
 expect(['Downed', 'Lost']).not.toContain(saved.fate);

 const activation = () => runtimeHeroState('Garruk').statusActivation33627;
 const rage = () => g.heroAbilityRuntime3362.buffs['Garruk::Unbreakable Rage'];
 const current = (await page.evaluate(activation)).start;
 expect(current).toBeTruthy();
 expect(await page.evaluate(rage)).toBeTruthy();
 const orb = await page.evaluate(() => {
  g.inventory.Garruk.push({key: 'loot:LT150', kind: 'loot', id: 'LT150', qty: 1});
  return extraTurn33621('Garruk');
 });
 expect(orb).toMatchObject({extraTurn: 'LT150'});
 const extra = await page.evaluate(activation);
 expect(extra.end).toBe(current);
 expect(extra.start).not.toBe(current);
 expect(await page.evaluate(rage)).toBeTruthy();
 await page.evaluate(() => ascStatus33627.heroEnd('Garruk'));
 expect((await page.evaluate(activation)).end).toBe(extra.start);
 expect(await page.evaluate(rage)).toBeUndefined();
 expect(await page.evaluate(() => g.round)).toBe(1);
});

test('Lava Vent final Action preserves the recipient activation while only the rejoining Elara owner can answer Miracle', async ({browser}, info) => {
 const [context, elaraContext] = await Promise.all([browser.newContext(), browser.newContext()]);
 try {
  const [rowan, elara] = await Promise.all([context.newPage(), elaraContext.newPage()]);
  await Promise.all([load(rowan, ['Miracle']), load(elara)]);
  await elara.evaluate(() => {lavaWire.holdChoices = true;});
  const room = await setupRoom(rowan, elara, {hero: 'Rowan', partner: 'Elara', levels: {Rowan: 1, Elara: 6}, hp: 1});
  const initial = await canonical(rowan);
  const token = initial.heroRuntimeStates.Rowan.statusActivation33627.start;
  expect(initial.heroRuntimeStates.Elara).toMatchObject({x: 0, y: 0});
  expect(token).toBeTruthy();
  await rowan.evaluate(() => ascRoomTurn33618.adjust(-2));
  await expect.poll(() => rowan.evaluate(() => heroActionCount('Rowan'))).toBe(1);
  await place(rowan);
  const offer = await waitForPacket(elara, 'ENEMY_CHOICE_OFFER1074', {hero: 'Elara', fallback: false});
  expect(offer).toMatchObject({canonical: true, responderRole: 'Elara'});
  expect(offer.ability).toMatch(/Miracle/i);
  expect(offer.options.length).toBeGreaterThanOrEqual(2);
  expect(await rowan.evaluate(() => lavaWire.received.some(message => message.type === 'ENEMY_CHOICE_OFFER1074'))).toBe(false);
  const pending = await canonical(rowan);
  expect(pending.roomAuthority3300.actions.Rowan).toBe(0);
  expect(pending.heroRuntimeStates.Rowan.statusActivation33627.start).toBe(token);
  expect(pending.heroRuntimeStates.Rowan.statusActivation33627.end).not.toBe(token);

  const accept = offer.options.find(option => !/decline|skip/i.test(`${option.id} ${option.label}`));
  expect(accept).toBeTruthy();
  const response = {id: offer.id, optionId: accept.id};
  await rowan.evaluate(response => mpSend('ENEMY_CHOICE_RESPONSE1074', response), response);
  await waitForPacket(rowan, 'ENEMY_CHOICE_REJECTED1074', {id: offer.id});
  expect((await canonical(rowan)).heroRuntimeStates.Rowan.hp).not.toBe(3);

  await elara.close();
  const fresh = await elaraContext.newPage();
  const prompts = await load(fresh, ['Miracle']);
  await join(fresh, room, 'Elara');
  const renewed = await waitForPacket(fresh, 'ENEMY_CHOICE_OFFER1074', {hero: 'Elara', fallback: false});
  expect(renewed.id).toBe(offer.id);
  await waitForPacket(fresh, 'ENEMY_CHOICE_RESPONSE_ACK1074', {id: renewed.id});
  for (const page of [rowan, fresh]) {
   try {
    await expect.poll(() => page.evaluate(() => heroCurrentHp('Rowan')), {timeout: 15000}).toBe(3);
   } catch (error) {
    const timeline = await page.evaluate(() => lavaWire.received.slice(-30).map(message => ({
     type: message.type, revision: message.revision, reason: message.data?.reason,
     rowanHp: message.data?.heroes?.Rowan?.hp ?? message.data?.game?.heroRuntimeStates?.Rowan?.hp,
    })));
    await info.attach('miracle-peer-state', {body: JSON.stringify(timeline), contentType: 'application/json'});
    throw error;
   }
  }
  await resolved(rowan);
  expect(prompts.filter(prompt => prompt.includes('Miracle'))).toHaveLength(1);

  await expect.poll(async () => (await canonical(rowan)).heroRuntimeStates.Rowan.statusActivation33627.end).toBe(token);
  const settled = await canonical(rowan);
  expect(settled.heroRuntimeStates.Rowan.statusActivation33627).toMatchObject({start: token, end: token});
  expect(settled.heroRuntimeStates.Rowan.hp).toBe(3);
  expect(settled.heroAbilityRuntime3362.quest['Elara::Miracle']).toBeTruthy();
  expect(['Downed', 'Lost']).not.toContain(settled.campaign.heroFates.Rowan?.status);
  const replay = await fresh.evaluate(id => lavaWire.sent.find(message => message.type === 'ENEMY_CHOICE_RESPONSE1074' && message.data.id === id).data, offer.id);
  await fresh.evaluate(replay => mpSend('ENEMY_CHOICE_RESPONSE1074', replay), replay);
  await waitForPacket(fresh, 'ENEMY_CHOICE_RESPONSE_ACK1074', {id: offer.id, duplicate: true});
  expect((await canonical(rowan)).heroRuntimeStates.Rowan.hp).toBe(3);
 } finally {await Promise.all([context.close(), elaraContext.close()]);}
});

test('Lava Vent lets only the actual Phoenix Heart holder save another Hero at their equipped maximum Health', async ({browser}) => {
 const [rowanContext, aldricContext] = await Promise.all([browser.newContext(), browser.newContext()]);
 try {
  const [rowan, aldric] = await Promise.all([rowanContext.newPage(), aldricContext.newPage()]);
  const [, prompts] = await Promise.all([load(rowan), load(aldric, ['Phoenix Heart'])]);
  await aldric.evaluate(() => {lavaWire.holdChoices = true;});
  await setupRoom(rowan, aldric, {
   hero: 'Rowan', partner: 'Aldric', levels: {Rowan: 1}, hp: 1,
   inventory: {Aldric: ['LT157']}, equipment: {Rowan: {Accessory: ['EQ097']}},
  });
  const maximum = await rowan.evaluate(() => ascStatusRules33627.maxHp(g, 'Rowan'));
  expect(maximum).toBeGreaterThan(await rowan.evaluate(() => runtimeHeroState('Rowan').maxHp));
  await place(rowan);
  const offer = await waitForPacket(aldric, 'ENEMY_CHOICE_OFFER1074', {ability: 'Phoenix Heart', hero: 'Aldric', fallback: false});
  expect(offer.responderRole).toBe('Aldric');
  expect(await rowan.evaluate(() => lavaWire.received.some(message => message.type === 'ENEMY_CHOICE_OFFER1074'))).toBe(false);
  const decision = {id: offer.id, optionId: 'use'};
  await rowan.evaluate(data => mpSend('ENEMY_CHOICE_RESPONSE1074', data), decision);
  await waitForPacket(rowan, 'ENEMY_CHOICE_REJECTED1074', {id: offer.id});
  expect((await canonical(rowan)).heroRuntimeStates.Rowan.hp).toBe(1);
  await aldric.evaluate(id => {
   lavaWire.holdChoices = false;
   mpHandleMessage(lavaWire.received.find(message => message.type === 'ENEMY_CHOICE_OFFER1074' && message.data.id === id));
  }, offer.id);
  await waitForPacket(aldric, 'ENEMY_CHOICE_RESPONSE_ACK1074', {id: offer.id});
  await resolved(rowan);
  const saved = await canonical(rowan);
  expect(saved.heroRuntimeStates.Rowan.hp).toBe(maximum);
  expect(saved.campaign.phoenixHeartSpent33612).toBe(true);
  expect(saved.inventory.Aldric).toContainEqual(expect.objectContaining({kind: 'loot', id: 'LT157', qty: 1}));
  await expect.poll(() => aldric.evaluate(() => heroCurrentHp('Rowan'))).toBe(maximum);
  expect(prompts.filter(prompt => prompt.includes('Phoenix Heart'))).toHaveLength(1);
  await aldric.evaluate(data => mpSend('ENEMY_CHOICE_RESPONSE1074', data), decision);
  await waitForPacket(aldric, 'ENEMY_CHOICE_RESPONSE_ACK1074', {id: offer.id, duplicate: true});
  expect((await canonical(rowan)).heroRuntimeStates.Rowan.hp).toBe(maximum);
 } finally {await Promise.all([rowanContext.close(), aldricContext.close()]);}
});

test('Lava Vent Divine Intervention spends the offered Elara copy and two Actions and moves her to the ally', async ({browser}) => {
 const [rowanContext, elaraContext] = await Promise.all([browser.newContext(), browser.newContext()]);
 try {
  const [rowan, elara] = await Promise.all([rowanContext.newPage(), elaraContext.newPage()]);
  const [, prompts] = await Promise.all([load(rowan), load(elara, ['Divine Intervention'])]);
  await setupRoom(rowan, elara, {
   hero: 'Rowan', partner: 'Elara', levels: {Rowan: 1, Elara: 1}, hp: 1,
   conditions: ['Marked', 'Inspired'], partnerPosition: {x: -1, y: 0}, partnerActions: 3,
   reactions: {Elara: 'H003-020'},
  });
  const initial = await canonical(rowan);
  const uid = 'lava-reaction-H003-020';
  expect(initial.roomAuthority3300.actions.Elara).toBe(3);
  expect(initial.heroRuntimeStates.Elara).toMatchObject({x: -1, y: 0});
  expect(initial.heroRuntimeStates.Elara.hand).toContainEqual(expect.objectContaining({uid, id: 'H003-020'}));
  await place(rowan);
  const offer = await waitForPacket(elara, 'ENEMY_CHOICE_OFFER1074', {ability: 'Divine Intervention', hero: 'Elara', fallback: false});
  expect(offer).toMatchObject({cardId: 'H003-020', cardUid: uid, hand: [expect.objectContaining({uid, id: 'H003-020'})]});
  await waitForPacket(elara, 'ENEMY_CHOICE_RESPONSE_ACK1074', {id: offer.id});
  await resolved(rowan);
  const settled = await canonical(rowan);
  expect(settled.heroRuntimeStates.Rowan).toMatchObject({hp: 1, conditions: []});
  expect(settled.heroRuntimeStates.Elara).toMatchObject({x: 0, y: 0, actions: 1});
  expect(settled.roomAuthority3300.actions.Elara).toBe(1);
  expect(settled.heroRuntimeStates.Elara.hand.map(card => card.uid)).not.toContain(uid);
  expect(settled.heroRuntimeStates.Elara.discard.filter(card => card.uid === uid)).toHaveLength(1);
  await expect.poll(() => elara.evaluate(() => ({point: heroPos('Elara'), actions: heroActionCount('Elara')}))).toEqual({point: {x: 0, y: 0}, actions: 1});
  expect(prompts.filter(prompt => prompt.includes('Divine Intervention'))).toHaveLength(1);
 } finally {await Promise.all([rowanContext.close(), elaraContext.close()]);}
});

test('Lava Vent solo consumes equipped Hardened Hide on the environmental hit without granting Bloodrage', async ({page}) => {
 const prompts = await load(page);
 await fixture(page, {hero: 'Garruk', levels: {Garruk: 4}, hp: 6, equipment: {Garruk: {Armor: 'EQ137'}}});
 await place(page);
 await resolved(page);
 expect(await garrukState(page)).toEqual({hp: 6, fury: undefined, bloodrage: undefined});
 const after = await page.evaluate(() => ({
  round: g.round, equipped: g.equipped.Garruk.Armor,
  spent: runtimeHeroState('Garruk').equipmentLoot33612?.['eq137:round'],
  receipt: g.lavaVentReveal33627,
 }));
 expect(after.equipped).toBe('EQ137');
 expect(after.spent).toBe(after.round);
 expect(after.receipt).toMatchObject({damage: 0, equipmentMitigation: [
  {owner: 'Garruk', id: 'EQ137', key: 'eq137:round', scope: 'round', stamp: after.round},
 ]});
 expect(prompts.filter(prompt => prompt.includes('Lava Vent'))).toHaveLength(0);
});

test('Lava Vent Intercession spends Elara’s held card and one Action from a connected Location without moving her', async ({browser}) => {
 const [rowanContext, elaraContext] = await Promise.all([browser.newContext(), browser.newContext()]);
 try {
  const [rowan, elara] = await Promise.all([rowanContext.newPage(), elaraContext.newPage()]);
  const [, prompts] = await Promise.all([load(rowan), load(elara, ['Intercession'])]);
  await setupRoom(rowan, elara, {
   hero: 'Rowan', partner: 'Elara', levels: {Rowan: 1, Elara: 1}, hp: 1,
   conditions: ['Marked', 'Inspired'], partnerPosition: {x: -1, y: 0}, partnerActions: 2,
   reactions: {Elara: 'H003-010'},
  });
  const uid = 'lava-reaction-H003-010';
  const initial = await canonical(rowan);
  expect(initial.heroRuntimeStates.Elara).toMatchObject({x: -1, y: 0, actions: 2});
  expect(initial.heroRuntimeStates.Elara.hand).toContainEqual(expect.objectContaining({uid, id: 'H003-010'}));
  await place(rowan);
  const offer = await waitForPacket(elara, 'ENEMY_CHOICE_OFFER1074', {ability: 'Intercession', hero: 'Elara', fallback: false});
  expect(offer).toMatchObject({cardId: 'H003-010', cardUid: uid, responderRole: 'Elara'});
  await waitForPacket(elara, 'ENEMY_CHOICE_RESPONSE_ACK1074', {id: offer.id});
  await resolved(rowan);
  const saved = await canonical(rowan);
  expect(saved.heroRuntimeStates.Rowan).toMatchObject({hp: 1, conditions: []});
  expect(saved.heroRuntimeStates.Elara).toMatchObject({x: -1, y: 0, actions: 1});
  expect(saved.roomAuthority3300.actions.Elara).toBe(1);
  expect(saved.heroRuntimeStates.Elara.hand.map(card => card.uid)).not.toContain(uid);
  expect(saved.heroRuntimeStates.Elara.discard.filter(card => card.uid === uid)).toHaveLength(1);
  expect(saved.lavaVentReveal33627.cardSpent).toEqual({hero: 'Elara', id: 'H003-010', uid, cost: 1});
  await expect.poll(() => elara.evaluate(() => ({
   actions: heroActionCount('Elara'), conditions: runtimeHeroState('Rowan').conditions,
  })), {timeout: 15000}).toEqual({actions: 1, conditions: []});
  expect(prompts.filter(prompt => prompt.includes('Intercession'))).toHaveLength(1);
 } finally {await Promise.all([rowanContext.close(), elaraContext.close()]);}
});

test('Lava Vent equipped Wand of the Phoenix discards once and restores its owner to half Health', async ({browser}) => {
 const [rowanContext, aldricContext] = await Promise.all([browser.newContext(), browser.newContext()]);
 try {
  const [rowan, aldric] = await Promise.all([rowanContext.newPage(), aldricContext.newPage()]);
  const [prompts] = await Promise.all([load(rowan, ['Wand of the Phoenix']), load(aldric)]);
  await setupRoom(rowan, aldric, {
   hero: 'Rowan', partner: 'Aldric', levels: {Rowan: 1}, hp: 1,
   conditions: ['Marked', 'Inspired'], equipment: {Rowan: {Weapon: 'EQ075', Accessory: ['EQ097']}},
  });
  const maximum = await rowan.evaluate(() => ascStatusRules33627.maxHp(g, 'Rowan'));
  expect((await canonical(rowan)).equipped.Rowan.Weapon).toBe('EQ075');
  await place(rowan);
  const offer = await waitForPacket(rowan, 'ENEMY_CHOICE_OFFER1074', {ability: 'Wand of the Phoenix', hero: 'Rowan', fallback: false});
  expect(offer).toMatchObject({equipmentId: 'EQ075', slot: 'Weapon', responderRole: 'Rowan'});
  await waitForPacket(rowan, 'ENEMY_CHOICE_RESPONSE_ACK1074', {id: offer.id});
  await resolved(rowan);
  const saved = await canonical(rowan);
  const revivedHealth = Math.ceil(maximum / 2);
  expect(saved.heroRuntimeStates.Rowan).toMatchObject({hp: revivedHealth, conditions: ['Inspired']});
  expect(saved.equipped.Rowan.Weapon).toBeNull();
  expect(saved.campaign.phoenixWandSpent33627).toBe(true);
  expect(['Downed', 'Lost']).not.toContain(saved.campaign.heroFates.Rowan?.status);
  expect(saved.lavaVentReveal33627.equipmentDiscarded).toEqual({hero: 'Rowan', id: 'EQ075', slot: 'Weapon'});
  expect(await aldric.evaluate(() => lavaWire.received.some(message => message.type === 'ENEMY_CHOICE_OFFER1074'))).toBe(false);
  await expect.poll(() => aldric.evaluate(() => ({hp: heroCurrentHp('Rowan'), weapon: g.equipped.Rowan.Weapon})), {timeout: 15000}).toEqual({hp: revivedHealth, weapon: null});
  expect(prompts.filter(prompt => prompt.includes('Wand of the Phoenix'))).toHaveLength(1);
  await rowan.evaluate(id => mpSend('ENEMY_CHOICE_RESPONSE1074', {id, optionId: 'use'}), offer.id);
  await waitForPacket(rowan, 'ENEMY_CHOICE_RESPONSE_ACK1074', {id: offer.id, duplicate: true});
  expect((await canonical(rowan)).heroRuntimeStates.Rowan.hp).toBe(revivedHealth);
 } finally {await Promise.all([rowanContext.close(), aldricContext.close()]);}
});

test('Lava Vent damage reaction holds a nonlethal last-Action hit until its owning Mira uses the offered copy', async ({browser}) => {
 const [rowanContext, miraContext] = await Promise.all([browser.newContext(), browser.newContext()]);
 try {
  const [rowan, mira] = await Promise.all([rowanContext.newPage(), miraContext.newPage()]);
  await Promise.all([load(rowan), load(mira)]);
  await mira.evaluate(() => {lavaWire.holdChoices = true;});
  await setupRoom(rowan, mira, {
   hero: 'Rowan', partner: 'Mira', levels: {Rowan: 1, Mira: 1}, hp: 5, partnerActions: 2,
   reactions: {Mira: 'H010-017'},
  });
  await rowan.evaluate(() => ascRoomTurn33618.adjust(-2));
  await expect.poll(() => rowan.evaluate(() => heroActionCount('Rowan'))).toBe(1);
  await place(rowan);
  const offer = await waitForPacket(mira, 'ENEMY_CHOICE_OFFER1074', {ability: 'Energy Shield', hero: 'Mira', fallback: false});
  const uid = 'lava-reaction-H010-017';
  expect(offer).toMatchObject({cardId: 'H010-017', cardUid: uid, responderRole: 'Mira'});
  const pending = await canonical(rowan);
  expect(pending.roomAuthority3300.turnHero).toBe('Rowan');
  expect(pending.heroRuntimeStates.Rowan.hp).toBe(5);
  await rowan.evaluate(payload => mpSend('ENEMY_CHOICE_RESPONSE1074', payload), {id: offer.id, optionId: 'use', cardUid: uid});
  await waitForPacket(rowan, 'ENEMY_CHOICE_REJECTED1074', {id: offer.id});
  await mira.evaluate(payload => mpSend('ENEMY_CHOICE_RESPONSE1074', payload), {id: offer.id, optionId: 'use', cardUid: uid});
  await waitForPacket(mira, 'ENEMY_CHOICE_RESPONSE_ACK1074', {id: offer.id});
  await resolved(rowan);
  const saved = await canonical(rowan);
  expect(saved.heroRuntimeStates.Rowan.hp).toBe(5);
  expect(saved.roomAuthority3300.actions.Mira).toBe(1);
  expect(saved.heroRuntimeStates.Mira.discard.filter(card => card.uid === uid)).toHaveLength(1);
  expect(saved.lavaVentReveal33627).toMatchObject({damage: 0, savedBy: 'Energy Shield'});
  await expect.poll(() => mira.evaluate(() => ({hp: heroCurrentHp('Rowan'), ap: heroActionCount('Mira')})), {timeout: 15000}).toEqual({hp: 5, ap: 1});
 } finally {await Promise.all([rowanContext.close(), miraContext.close()]);}
});

test('Lava Vent Bone Shield sacrifices only the chosen real Bone Servant and pays for Mordren’s exact Reaction once', async ({browser}) => {
 const [mordrenContext, rowanContext] = await Promise.all([browser.newContext(), browser.newContext()]);
 try {
  const [mordren, rowan] = await Promise.all([mordrenContext.newPage(), rowanContext.newPage()]);
  const [prompts] = await Promise.all([load(mordren, ['Bone Shield'], 1), load(rowan)]);
  await mordren.evaluate(() => {lavaWire.holdChoices = true;});
  await setupRoom(mordren, rowan, {
   hero: 'Mordren', partner: 'Rowan', levels: {Mordren: 2}, hp: 5,
   equipment: {Mordren: {Armor: null}}, reactions: {Mordren: 'H014-012'}, bones: ['0,0', '0,0'],
  });
  const uid = 'lava-reaction-H014-012';
  const getServants = game => game.heroCreatedPieces3294.filter(piece => piece.type === 'bone').map(piece => piece.id);
  const servants = getServants(await canonical(mordren));
  expect(servants).toHaveLength(2);
  await place(mordren);
  const offer = await waitForPacket(mordren, 'ENEMY_CHOICE_OFFER1074', {ability: 'Bone Shield', hero: 'Mordren', fallback: false});
  expect(offer).toMatchObject({cardId: 'H014-012', cardUid: uid, responderRole: 'Mordren'});
  const boneOptions = offer.options.filter(option => option.requiresCard);
  expect(boneOptions.map(option => option.boneId).sort()).toEqual([...servants].sort());
  const [kept, selected] = boneOptions.map(option => option.boneId);
  expect(boneOptions[1].id).toBe(`use:bone:${selected}`);
  const pending = await canonical(mordren);
  expect(pending.heroRuntimeStates.Mordren.hp).toBe(5);
  expect(pending.roomAuthority3300.actions.Mordren).toBe(2);
  await mordren.evaluate(payload => mpSend('ENEMY_CHOICE_RESPONSE1074', payload), {id: offer.id, optionId: 'use:bone:missing', cardUid: uid});
  await waitForPacket(mordren, 'ENEMY_CHOICE_REJECTED1074', {id: offer.id});
  expect(getServants(await canonical(mordren))).toEqual(servants);

  await mordren.evaluate(id => {
   lavaWire.holdChoices = false;
   mpHandleMessage(lavaWire.received.find(message => message.type === 'ENEMY_CHOICE_OFFER1074' && message.data.id === id));
  }, offer.id);
  await waitForPacket(mordren, 'ENEMY_CHOICE_RESPONSE_ACK1074', {id: offer.id});
  await resolved(mordren);
  const committed = await canonical(mordren);
  expect(committed.heroRuntimeStates.Mordren.hp).toBe(5);
  expect(committed.roomAuthority3300.actions.Mordren).toBe(1);
  expect(committed.heroRuntimeStates.Mordren.discard.filter(card => card.uid === uid)).toHaveLength(1);
  expect(getServants(committed)).toEqual([kept]);
  expect(committed.lavaVentReveal33627).toMatchObject({damage: 0, savedBy: 'Bone Shield', boneSacrificed: selected});
  expect(committed.boneRetired1071).toContain(selected);
  expect(prompts.filter(prompt => prompt.includes('Bone Shield'))).toHaveLength(1);
  const answer = await mordren.evaluate(id => lavaWire.sent.find(message => message.type === 'ENEMY_CHOICE_RESPONSE1074' && message.data.id === id && message.data.optionId !== 'use:bone:missing').data, offer.id);
  expect(answer).toMatchObject({optionId: `use:bone:${selected}`, cardUid: uid});
  await mordren.evaluate(answer => mpSend('ENEMY_CHOICE_RESPONSE1074', answer), answer);
  await waitForPacket(mordren, 'ENEMY_CHOICE_RESPONSE_ACK1074', {id: offer.id, duplicate: true});
  expect(getServants(await canonical(rowan))).toEqual([kept]);
 } finally {await Promise.all([mordrenContext.close(), rowanContext.close()]);}
});

for (const sameLocation of [true, false]) test(`Lava Vent Dead Interpose ${sameLocation ? 'protects an ally sharing Mordren’s Location' : 'cannot use a remote Servant beside the ally'}`, async ({browser}) => {
 const [rowanContext, mordrenContext] = await Promise.all([browser.newContext(), browser.newContext()]);
 try {
  const [rowan, mordren] = await Promise.all([rowanContext.newPage(), mordrenContext.newPage()]);
  const [, prompts] = await Promise.all([load(rowan), load(mordren, ['Dead Interpose'])]);
  await setupRoom(rowan, mordren, {
   hero: 'Rowan', partner: 'Mordren', levels: {Rowan: 1, Mordren: 1}, hp: 5, partnerActions: 2,
   partnerPosition: {x: sameLocation ? 0 : -1, y: 0}, equipment: {Rowan: {Armor: null}},
   reactions: {Mordren: 'H014-013'}, bones: ['0,0'],
  });
  const uid = 'lava-reaction-H014-013';
  const before = await canonical(rowan), [bone] = before.heroCreatedPieces3294.filter(piece => piece.type === 'bone');
  expect(bone).toMatchObject({locationKey: '0,0', hp: 2});
  expect(before.heroRuntimeStates.Mordren).toMatchObject({x: sameLocation ? 0 : -1, y: 0, actions: 2});
  expect(before.heroRuntimeStates.Mordren.hand).toContainEqual(expect.objectContaining({uid, id: 'H014-013'}));
  await place(rowan);
  if (sameLocation) {
   const offer = await waitForPacket(mordren, 'ENEMY_CHOICE_OFFER1074', {ability: 'Dead Interpose', hero: 'Mordren', fallback: false});
   expect(offer).toMatchObject({cardId: 'H014-013', cardUid: uid, responderRole: 'Mordren'});
   expect(offer.options.filter(option => option.requiresCard)).toEqual([
    expect.objectContaining({id: `use:bone:${bone.id}`, boneId: bone.id}),
   ]);
   await waitForPacket(mordren, 'ENEMY_CHOICE_RESPONSE_ACK1074', {id: offer.id});
  }
  await resolved(rowan);
  const saved = await canonical(rowan), expectedHp = sameLocation ? 5 : 4;
  expect(saved.heroRuntimeStates.Rowan.hp).toBe(expectedHp);
  expect(saved.roomAuthority3300.actions.Mordren).toBe(sameLocation ? 1 : 2);
  expect(saved.heroRuntimeStates.Mordren.discard.filter(card => card.uid === uid)).toHaveLength(sameLocation ? 1 : 0);
  const surviving = saved.heroCreatedPieces3294.filter(piece => piece.type === 'bone').map(piece => piece.id);
  expect(surviving).toEqual(sameLocation ? [] : [bone.id]);
  if (sameLocation) expect(saved.lavaVentReveal33627).toMatchObject({damage: 0, savedBy: 'Dead Interpose', boneSacrificed: bone.id});
  else expect(await mordren.evaluate(() => lavaWire.received.some(message => message.type === 'ENEMY_CHOICE_OFFER1074'))).toBe(false);
  expect(prompts.filter(prompt => prompt.includes('Dead Interpose'))).toHaveLength(sameLocation ? 1 : 0);
  await expect.poll(() => mordren.evaluate(() => heroCurrentHp('Rowan')), {timeout: 15000}).toBe(expectedHp);
 } finally {await Promise.all([rowanContext.close(), mordrenContext.close()]);}
});
