'use strict';

const { test, expect } = require('@playwright/test');
const { spawn } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const { once } = require('node:events');
const { mkdtempSync, readFileSync, rmSync, writeFileSync } = require('node:fs');
const net = require('node:net');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');

let server;
test.beforeAll(async () => {
  const listener = net.createServer().listen(0, '127.0.0.1');
  await once(listener, 'listening');
  const { port } = listener.address();
  await new Promise(done => listener.close(done));
  const directory = mkdtempSync(join(tmpdir(), 'asc-consecrated-rosary-'));
  const url = `http://127.0.0.1:${port}/`;
  const child = spawn(process.execPath, ['server.js'], {
    cwd: resolve(__dirname, '../..'), env: { ...process.env, PORT: String(port), ASCENDANCE_DATA_DIR: directory },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let logs = '';
  for (const stream of [child.stdout, child.stderr]) stream.on('data', output => { logs = (logs + output).slice(-6000); });
  server = { child, directory, url };
  await expect.poll(async () => {
    if (child.exitCode !== null) throw Error(logs);
    try { return (await fetch(url + 'health')).ok; } catch { return false; }
  }, { timeout: 15000 }).toBe(true);
});

test.afterAll(async () => {
  if (!server) return;
  if (server.child.exitCode === null) {
    const exited = once(server.child, 'exit');
    server.child.kill('SIGTERM');
    await exited;
  }
  rmSync(server.directory, { recursive: true, force: true });
});

async function open(page) {
  await page.goto(server.url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.ascHealingSummons33627 && ascStatus33627?.ready() && ascEnemyRuntime1074?.ready());
}

function prepare({ room = false, carried = false, existing = false, full = false, attackCard = null } = {}) {
  init('Q003', room ? ['Elara', 'Aldric'] : ['Elara']);
  g.activeHero = 'Elara';
  const [origin, destination] = ['L001', 'L003'].map(id => LOCS.find(tile => tile.id === id));
  const checkpoint = (tile, edges) => ({ ...tile, edges, revealed: true, visited: true, revealResolved: true, enemies: [] });
  g.tiles = { '0,0': checkpoint(origin, { E: true }), '1,0': checkpoint(destination, { W: true }) };
  g.pool = g.pool.filter(tile => ![origin.id, destination.id].includes(tile.id));
  if (existing) g.tiles['1,0'].consecrated32526 = true;
  if (attackCard === 'H003-004') {
    const sidestep = LOCS.find(tile => tile.id === 'L007');
    g.tiles['0,0'].edges.S = true;
    g.tiles['0,1'] = checkpoint(sidestep, { N: true });
    g.tiles['1,0'].enemies = [encounterEnemy320('E001')];
  }
  if (attackCard === 'H003-006') g.tiles['0,0'].enemies = [encounterEnemy320('E001')];
  const elara = ascStatusRules33627.body(g, 'Elara');
  const chosenCard = [...elara.hand, ...elara.deck].find(card => card.id === (attackCard || 'H003-017'));
  if (!chosenCard?.uid || !g.equipped.Elara.Accessory.includes('EQ105')) throw Error('Expected Elara’s physical starting Rosary and the authored Hero card');
  elara.deck = [...elara.hand, ...elara.deck].filter(card => card.uid !== chosenCard.uid);
  Object.assign(elara, { x: 0, y: 0, hp: full ? ascStatusRules33627.maxHp(g, 'Elara') : 4,
    actions: existing ? 4 : 3, conditions: [], hand: [chosenCard], discard: [] });
  if (carried) {
    g.equipped.Elara.Accessory = g.equipped.Elara.Accessory.filter(card => card !== 'EQ105');
    addInventoryItem('Elara', 'EQ105', 'equipment', 1);
  }
  if (room) {
    Object.assign(g, { hp: 8, conditions: ['Weakened'] });
    g.hero = { x: 1, y: 0 };
  }
  lobbySetMultiplayerControls('local', 'ROSARY-PROOF', 'Elara');
  lobbyClose();
  render();
  const save = serializableGameState();
  if (room) save.adventureStarted32723 = save.game.adventureStarted32723 = true;
  return save;
}

function status(game = g) {
  const elara = game.heroRuntimeStates.Elara;
  return {
    round: game.round, hp: elara.hp, actions: elara.actions, x: elara.x, y: elara.y,
    worn: game.equipped.Elara.Accessory.includes('EQ105'),
    carried: (game.inventory.Elara || []).filter(card => card.id === 'EQ105').reduce((n, card) => n + card.qty, 0),
    holy: game.tiles['1,0'].consecratedAuthority33627?.active === true || game.tiles['1,0'].consecrated32526 === true,
    holyCard: game.tiles['1,0'].consecratedAuthority33627?.cardId || null,
    prayerRound: elara.prayerOfShelter1061?.round ?? null,
    wings: elara.hand.filter(card => card.id === 'H003-017').length,
    discarded: elara.discard.filter(card => card.id === 'H003-017').length,
    aldricHp: game.partyHeroes.includes('Aldric') ? game.hp : null,
    aldricConditions: game.partyHeroes.includes('Aldric') ? game.conditions : [],
  };
}

function chooseWingsCleanse(page) {
  page.on('dialog', dialog => {
    if (dialog.type() !== 'prompt') return dialog.dismiss();
    const message = dialog.message();
    return dialog.accept(message.includes('effect after moving') ? '2' : '1');
  });
}

const playWings = page => page.locator('#runtimeHeroHand').getByRole('button', { name: 'Wings of Mercy · 2', exact: true }).click();
const move = (page, key) => page.locator(`.tile[data-key="${key}"] .tname`).click();

for (const carried of [false, true]) {
  test(`EQ105 Wings of Mercy creation ${carried ? 'leaves Health unchanged when carried' : 'recovers 1 Health when worn'}`, async ({ page }) => {
    await open(page);
    await page.evaluate(prepare, { carried });
    chooseWingsCleanse(page);
    const before = await page.evaluate(status);
    expect(before).toMatchObject({ hp: 4, actions: 3, holy: false, worn: !carried, carried: Number(carried), wings: 1, discarded: 0 });
    await playWings(page);
    await expect.poll(() => page.evaluate(status)).toEqual({ ...before, hp: carried ? 4 : 5, actions: 1, x: 1,
      holy: true, holyCard: 'H003-017', prayerRound: carried ? null : before.round, wings: 0, discarded: 1 });
  });
}

test('EQ105 ordinary entry to Consecrated ground recovers once per Round, while an ordinary tile does not', async ({ page }) => {
  await open(page);
  await page.evaluate(prepare, { existing: true });
  await move(page, '1,0');
  await expect.poll(() => page.evaluate(status)).toMatchObject({ round: 1, x: 1, hp: 5, actions: 3, prayerRound: 1 });
  await move(page, '0,0');
  await expect.poll(() => page.evaluate(status)).toMatchObject({ round: 1, x: 0, hp: 5, actions: 2 });
  await move(page, '1,0');
  await expect.poll(() => page.evaluate(status)).toMatchObject({ round: 1, x: 1, hp: 5, actions: 1 });
  await page.locator('#pass32521').click();
  await expect.poll(() => page.evaluate(() => ({ round: g.round, phase: g.phase }))).toEqual({ round: 2, phase: 'Hero Phase' });
  await move(page, '0,0');
  await expect.poll(() => page.evaluate(status)).toMatchObject({ round: 2, x: 0, hp: 5 });
  await move(page, '1,0');
  await expect.poll(() => page.evaluate(status)).toMatchObject({ round: 2, x: 1, hp: 6, prayerRound: 2 });
});

test('EQ105 ordinary Consecrated entry cannot recover above current maximum Health', async ({ page }) => {
  await open(page);
  await page.evaluate(prepare, { existing: true, full: true });
  const before = await page.evaluate(status);
  expect(before.hp).toBe(await page.evaluate(() => ascStatusRules33627.maxHp(g, 'Elara')));
  await move(page, '1,0');
  await expect.poll(() => page.evaluate(status)).toMatchObject({ hp: before.hp, actions: before.actions - 1, x: 1 });
});

async function connect(page, room, hero) {
  await page.evaluate(({ room, hero }) => {
    lobbySetMultiplayerControls('remote', room, hero);
    mpFreshNewGame32529 = false;
    mpConnect();
  }, { room, hero });
  await page.waitForFunction(() => mpConnected() && mpJoinReady && document.body.dataset.ascAdventureActive === '1');
}

async function roomFixture(owner, peer, options) {
  await Promise.all([open(owner), open(peer)]);
  const room = `ROSARY${randomUUID()}`.toUpperCase();
  const file = join(server.directory, `${room}.json`);
  writeFileSync(file, JSON.stringify({ room, state: await owner.evaluate(prepare, { ...options, room: true }) }));
  await connect(owner, room, 'Elara');
  await connect(peer, room, 'Aldric');
  await owner.evaluate(() => ascRoomTurn33618.claim());
  await owner.waitForFunction(() => ascRoomTurn33618.state()?.turnHero === 'Elara');
  return { room, file };
}

test('EQ105 room Wings of Mercy creation recovers the owner once and survives peer sync and rejoin', async ({ browser }) => {
  const [owner, peer] = await Promise.all([browser.newPage(), browser.newPage()]);
  try {
    const { room, file } = await roomFixture(owner, peer);
    const before = await owner.evaluate(status);
    expect(before).toMatchObject({ hp: 4, actions: 3, holy: false, worn: true, carried: 0, aldricHp: 8, aldricConditions: ['Weakened'] });
    chooseWingsCleanse(owner);
    await playWings(owner);
    const after = { ...before, hp: 5, actions: 1, x: 1, holy: true, holyCard: 'H003-017', prayerRound: before.round,
      wings: 0, discarded: 1, aldricConditions: [] };
    for (const page of [owner, peer]) await expect.poll(() => page.evaluate(status)).toEqual(after);
    expect(status(JSON.parse(readFileSync(file, 'utf8')).state.game)).toEqual(after);
    await open(owner);
    await connect(owner, room, 'Elara');
    await expect.poll(() => owner.evaluate(status)).toEqual(after);
  } finally {
    await Promise.all([owner.close(), peer.close()]);
  }
});

test('EQ105 room ordinary entry books one recovery and a second entry in the same Round conserves Health', async ({ browser }) => {
  const [owner, peer] = await Promise.all([browser.newPage(), browser.newPage()]);
  try {
    const { room, file } = await roomFixture(owner, peer, { existing: true });
    const before = await owner.evaluate(status);
    expect(before).toMatchObject({ x: 0, hp: 4, holy: true, prayerRound: null, actions: 3 });
    let after;
    for (const [x, cost] of [[1, 1], [0, 2], [1, 3]]) {
      await move(owner, `${x},0`);
      after = { ...before, x, hp: 5, prayerRound: before.round, actions: 3 - cost };
      for (const page of [owner, peer]) await expect.poll(() => page.evaluate(status)).toEqual(after);
    }
    expect(status(JSON.parse(readFileSync(file, 'utf8')).state.game)).toEqual(after);
    await open(owner);
    await connect(owner, room, 'Elara');
    await expect.poll(() => owner.evaluate(status)).toEqual(after);
  } finally {
    await Promise.all([owner.close(), peer.close()]);
  }
});

function blowStatus(game = g) {
  const elara = game.heroRuntimeStates.Elara;
  return {
    x: elara.x, y: elara.y, actions: elara.actions, hp: elara.hp,
    enemyHp: game.tiles['1,0'].enemies[0]?.hp ?? 0,
    holyCard: game.tiles['0,0'].consecratedAuthority33627?.cardId || null,
    used: elara.prayerOfShelter1061?.round ?? null,
    discarded: elara.discard.filter(card => card.id === 'H003-004').length,
  };
}

test('EQ105 room Consecrated Blow on the final Action creates sacred ground and applies its printed extra recovery', async ({ browser }) => {
  const [owner, peer] = await Promise.all([browser.newPage(), browser.newPage()]);
  try {
    const { room, file } = await roomFixture(owner, peer, { attackCard: 'H003-004' });
    await move(owner, '0,1');
    await expect.poll(() => peer.evaluate(blowStatus)).toMatchObject({ x: 0, y: 1, actions: 2, hp: 4 });
    await move(owner, '0,0');
    await expect.poll(() => peer.evaluate(blowStatus)).toMatchObject({ x: 0, y: 0, actions: 1, hp: 4 });
    const before = await owner.evaluate(blowStatus);
    expect(before).toMatchObject({ x: 0, y: 0, actions: 1, hp: 4, holyCard: null, used: null, discarded: 0 });
    const cardUid = await owner.evaluate(() => g.heroRuntimeStates.Elara.hand.find(card => card.id === 'H003-004').uid);
    owner.on('dialog', dialog => dialog.type() === 'prompt' ? dialog.accept('1') : dialog.dismiss());
    await owner.locator('#runtimeHeroHand').getByRole('button', { name: 'Consecrated Blow · 1', exact: true }).first().click();
    const expected = { x: 0, y: 0, actions: 0, hp: 6, holyCard: 'H003-004', used: 1, discarded: 1 };
    for (const page of [owner, peer]) await expect.poll(() => page.evaluate(blowStatus)).toMatchObject(expected);
    const savedGame = JSON.parse(readFileSync(file, 'utf8')).state.game;
    const saved = blowStatus(savedGame);
    expect(saved).toMatchObject(expected);
    expect(saved.enemyHp).toBeLessThan(before.enemyHp);
    expect(savedGame.heroRuntimeStates.Elara.discard.filter(card => card.uid === cardUid)).toHaveLength(1);
    expect(savedGame.heroRuntimeStates.Elara.hand.some(card => card.uid === cardUid)).toBe(false);
    await open(owner);
    await connect(owner, room, 'Elara');
    await expect.poll(() => owner.evaluate(blowStatus)).toEqual(saved);
  } finally {
    await Promise.all([owner.close(), peer.close()]);
  }
});

test('EQ105 room Beacon of Hope creates sacred ground and recovers exactly 1 Health through the Rosary', async ({ browser }) => {
  const [owner, peer] = await Promise.all([browser.newPage(), browser.newPage()]);
  const inspect = (game = g) => {
    const elara = game.heroRuntimeStates.Elara;
    return {
      hp: elara.hp, actions: elara.actions, alliedHp: game.hp,
      enemyHp: game.tiles['0,0'].enemies[0]?.hp ?? 0,
      source: game.tiles['0,0'].consecratedAuthority33627?.cardId ?? null, used: elara.prayerOfShelter1061?.round ?? null,
      discarded: elara.discard.filter(card => card.id === 'H003-006').length,
    };
  };
  try {
    const { file } = await roomFixture(owner, peer, { attackCard: 'H003-006' });
    const before = await owner.evaluate(inspect);
    expect(before).toMatchObject({ hp: 4, alliedHp: 8, actions: 3, source: null, used: null, discarded: 0 });
    owner.on('dialog', dialog => dialog.type() === 'prompt' ? dialog.accept('1') : dialog.dismiss());
    await owner.locator('#runtimeHeroHand').getByRole('button', { name: 'Beacon of Hope · 2', exact: true }).click();
    const expected = { hp: 5, actions: 1, alliedHp: 8, source: 'H003-006', used: 1, discarded: 1 };
    for (const page of [owner, peer]) await expect.poll(() => page.evaluate(inspect)).toMatchObject(expected);
    const saved = inspect(JSON.parse(readFileSync(file, 'utf8')).state.game);
    expect(saved).toMatchObject(expected);
    expect(saved.enemyHp).toBeLessThan(before.enemyHp);
  } finally {
    await Promise.all([owner.close(), peer.close()]);
  }
});

function prepareSanctuary({ room, allies, enemyId }) {
  init('Q003', allies === 2 ? ['Aldric', 'Elara', 'Lyra'] : ['Aldric', 'Elara']);
  const location = LOCS.find(tile => tile.id === 'L003');
  const enemy = encounterEnemy320(enemyId);
  g.tiles = { '0,0': { ...location, edges: {}, revealed: true, visited: true, revealResolved: true, enemies: [enemy] } };
  g.pool = g.pool.filter(tile => tile.id !== location.id);
  Object.assign(g, { activeHero: 'Aldric', hero: { x: 0, y: 0 }, hp: 12, actions: 3, heroHand: [], heroDeck: [], heroDiscard: [] });
  Object.assign(g.lyra, { x: 0, y: 0, hp: 10, actions: 3, conditions: [] });
  Object.assign(g, { lyraHand: [], lyraDeck: [], lyraDiscard: [] });
  const actor = ascStatusRules33627.body(g, 'Elara');
  const cards = [...actor.hand, ...actor.deck], card = cards.find(row => row.id === 'H003-009');
  if (!card?.uid) throw Error('Expected a physical Sanctuary in the printed Elara deck.');
  Object.assign(actor, { x: 0, y: 0, hp: 9, actions: 1, conditions: [], hand: [card],
    deck: cards.filter(row => row.category === 'Attack').slice(0, 8), discard: [] });
  lobbySetMultiplayerControls('local', 'SANCTUARY-PROOF', 'Aldric');
  lobbyClose();
  render();
  const state = serializableGameState();
  if (room) state.adventureStarted32723 = state.game.adventureStarted32723 = true;
  return state;
}

function sanctuaryState(game = g) {
  const actor = game.heroRuntimeStates.Elara;
  return { round: game.round, hp: actor.hp, otherHp: [game.hp, game.lyra.hp],
    held: actor.hand.filter(card => card.id === 'H003-009').map(card => card.uid),
    discard: actor.discard.filter(card => card.id === 'H003-009').map(card => card.uid),
    prayer: actor.prayerOfShelter1061?.round ?? null,
    consecration: game.tiles['0,0'].consecratedAuthority33627 || null,
    proof: game.sanctuaryProof1061 || null };
}

for (const allies of [1, 2]) {
  test(`H003-009 solo Sanctuary ${allies === 2 ? 'answers real Nature’s Wrath and creates Consecration' : 'is unavailable against two hits on one Hero'}`, async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', error => pageErrors.push(error.stack));
    await open(page);
    await page.evaluate(prepareSanctuary, { room: false, allies, enemyId: allies === 2 ? 'E031' : 'E030' });
    page.on('dialog', dialog => dialog.dismiss());
    const before = await page.evaluate(sanctuaryState);
    for (const hero of (allies === 2 ? ['Aldric', 'Lyra', 'Elara'] : ['Aldric', 'Elara'])) {
      await page.evaluate(hero => {
        if (controlledHero() !== hero) switchHero(hero);
        passHero32521();
      }, hero);
    }
    if (allies === 2) {
      const offer = page.locator('#reactionOverlay').getByRole('button', { name: 'Play Sanctuary (1 Action)' });
      try { await expect(offer).toBeVisible(); } catch (error) {
        throw Error(`${error.message}\nBrowser errors: ${pageErrors.join('\n')}`);
      }
      await offer.click();
    }
    await expect.poll(() => page.evaluate(() => g.round), { timeout: 12000 }).toBe(before.round + 1);
    const after = await page.evaluate(sanctuaryState);
    if (allies === 2) {
      expect(after).toMatchObject({ hp: before.hp - 2, otherHp: before.otherHp.map(hp => hp - 3), prayer: before.round,
        held: [], consecration: { cardId: 'H003-009', active: true } });
      expect(after.discard).toEqual(before.held);
    } else {
      expect(after).toMatchObject({ prayer: null, consecration: null, discard: [], held: before.held });
    }
  });
}

test('H003-009 room Sanctuary is an owner-only Reaction against real Sweeping Heads and survives rejoin', async ({ browser }) => {
  const [host, owner, ally] = await Promise.all([browser.newPage(), browser.newPage(), browser.newPage()]);
  const clients = [[host, 'Aldric'], [owner, 'Elara'], [ally, 'Lyra']];
  const room = `SANC${randomUUID()}`.toUpperCase(), file = join(server.directory, `${room}.json`);
  const offers = [], packets = [], pageErrors = [];
  try {
    for (const [page, role] of clients) {
      page.on('dialog', dialog => dialog.dismiss());
      page.on('pageerror', error => pageErrors.push(`${role}: ${error.stack}`));
      page.on('websocket', socket => {
        for (const direction of ['framesent', 'framereceived']) socket.on(direction, ({ payload }) => {
          const message = JSON.parse(String(payload));
          if (message.type === 'ENEMY_CHOICE_OFFER1074' && message.data.ability === 'H003-009.Sanctuary') offers.push({ role, ...message.data });
          if (/^(ROUND_RESOLVE|ENEMY_CHOICE)/.test(message.type)) {
            const { id, reason, error, optionId } = message.data || {};
            packets.push({ role, direction, type: message.type, id, reason, error, optionId });
          }
        });
      });
      await open(page);
    }
    const state = await host.evaluate(prepareSanctuary, { room: true, allies: 2, enemyId: 'E030' });
    writeFileSync(file, JSON.stringify({ room, state }));
    for (const [page, role] of clients) await connect(page, room, role);
    const before = sanctuaryState(JSON.parse(readFileSync(file, 'utf8')).state.game);
    const armor = await host.evaluate(() => Object.fromEntries(partyHeroes().map(hero => [hero, heroArmorValue(hero)])));
    for (const [page, role] of clients) {
      await page.evaluate(() => ascRoomTurn33618.claim());
      await page.waitForFunction(role => ascRoomTurn33618.state()?.turnHero === role, role);
      await page.evaluate(() => ascRoomTurn33618.end());
    }
    const accept = owner.locator('#reactionOverlay').getByRole('button', { name: 'Play Sanctuary (1 Action)' });
    await expect(accept).toBeVisible();
    expect(offers).toHaveLength(1);
    expect(offers[0]).toMatchObject({ hero: 'Elara', role: 'Elara', responderRole: 'Elara' });
    const [other, otherRole] = clients.find(([page, role]) => page !== owner && role !== offers[0].resolverRole);
    await other.evaluate(id => mpSend('ENEMY_CHOICE_RESPONSE1074', { id, optionId: 'shelter' }), offers[0].id);
    await expect.poll(() => packets.some(packet => packet.role === otherRole && packet.type === 'ENEMY_CHOICE_REJECTED1074')).toBe(true);
    await accept.click();
    const defending = clients.find(([, role]) => role === offers[0].resolverRole)[0];
    await expect(defending.locator('#reactionText')).toContainText('is attacking Aldric');
    await defending.locator('#declineReaction').click();
    try {
      await expect.poll(() => packets.filter(packet => ['ROUND_RESOLVE_ACK', 'ROUND_RESOLVE_REJECTED'].includes(packet.type)).at(-1)?.type).toBe('ROUND_RESOLVE_ACK');
    } catch (error) {
      const states = await Promise.all(clients.map(([page]) => page.evaluate(() => ({ round: g.round, phase: g.phase,
        log: g.adventureLog?.slice(0, 6), reaction: document.querySelector('#reactionText').textContent }))));
      throw Error(`${error.message}\n${JSON.stringify(packets)}\n${JSON.stringify(states)}\n${pageErrors.join('\n')}`);
    }
    const saved = JSON.parse(readFileSync(file, 'utf8')).state.game;
    expect(sanctuaryState(saved)).toMatchObject({ round: before.round + 1, prayer: before.round, discard: before.held,
      held: [], consecration: { cardId: 'H003-009', active: true }, proof: null });
    for (const hero of ['Aldric', 'Lyra', 'Elara']) {
      const attack = saved.adventureLog.find(line => line.includes('ENEMY ATTACK — Forest Hydra') && line.includes(hero));
      expect(Number(attack?.match(/Effective Armor (\d+)/)?.[1])).toBe(armor[hero] + Number(hero !== 'Elara'));
    }
    await owner.reload({ waitUntil: 'domcontentloaded' });
    await connect(owner, room, 'Elara');
    expect(await owner.evaluate(sanctuaryState)).toEqual(sanctuaryState(saved));
  } finally {
    await Promise.all(clients.map(([page]) => page.close()));
  }
});

function prepareAegis({ room, enemyId }) {
  const party = room ? ['Aldric', 'Elara', 'Lyra'] : ['Aldric', 'Elara', 'Lyra', 'Rowan'];
  init('Q003', party);
  const tile = (id, edges, enemies = []) => ({ ...LOCS.find(row => row.id === id), edges,
    revealed: true, visited: true, revealResolved: true, enemies });
  g.tiles = {
    '0,0': tile('L003', { E: true }, [encounterEnemy320(enemyId)]),
    '1,0': tile('L001', { W: true }),
  };
  g.pool = g.pool.filter(row => !['L001', 'L003'].includes(row.id));
  Object.assign(g, { activeHero: 'Aldric', hero: { x: 0, y: 0 }, hp: 1, actions: 3, conditions: [] });
  Object.assign(g.lyra, { x: 0, y: 0, hp: 2, actions: 3, conditions: [] });
  g.equipped.Aldric = { ...g.equipped.Aldric, Armor: null, Shield: null, Accessory: [] };
  g.equipped.Elara.Accessory = g.equipped.Elara.Accessory.filter(id => id !== 'EQ105');
  addInventoryItem('Elara', 'EQ105', 'equipment', 1);
  if (!room) Object.assign(g.heroRuntimeStates.Rowan, { x: 1, y: 0, hp: 5, actions: 3, conditions: [] });
  const elara = g.heroRuntimeStates.Elara, cards = [...elara.hand, ...elara.deck];
  const card = cards.find(row => row.id === 'H003-011');
  if (!card?.uid) throw Error('Expected the physical Aegis of the Dawn from Elara’s deck.');
  Object.assign(elara, { x: 0, y: 0, hp: 8, actions: 2, conditions: [], hand: [card],
    deck: cards.filter(row => !['H003-009', 'H003-011'].includes(row.id)), discard: [] });
  lobbySetMultiplayerControls('local', 'AEGIS-PROOF', 'Aldric');
  lobbyClose();
  render();
  const state = serializableGameState();
  if (room) state.adventureStarted32723 = state.game.adventureStarted32723 = true;
  return state;
}

function aegisState(game = g) {
  const elara = game.heroRuntimeStates.Elara;
  const uids = rows => rows.filter(card => card.id === 'H003-011').map(card => card.uid);
  return { round: game.round, actions: elara.actions,
    hp: { Aldric: game.hp, Elara: elara.hp, Lyra: game.lyra.hp,
      Rowan: game.partyHeroes.includes('Rowan') ? game.heroRuntimeStates.Rowan.hp : null },
    held: uids(elara.hand), discarded: uids(elara.discard), prayer: elara.prayerOfShelter1061?.round ?? null,
    consecration: game.tiles['0,0'].consecratedAuthority33627 || null,
    adjacentConsecration: game.tiles['1,0'].consecratedAuthority33627 || null,
    proof: game.aegisOfDawnProof1061 || null };
}

const aegisOffer = page => page.locator('#reactionOverlay').getByRole('button', { name: 'Play Aegis of the Dawn (2 Actions)', exact: true });

test('H003-011 solo Aegis floors real direct Nature damage, then recovers local allies only', async ({ page }) => {
  await open(page);
  await page.evaluate(prepareAegis, { room: false, enemyId: 'E031' });
  page.on('dialog', dialog => dialog.dismiss());
  const before = await page.evaluate(aegisState);
  expect(before).toMatchObject({ actions: 2, hp: { Aldric: 1, Elara: 8, Lyra: 2, Rowan: 5 }, consecration: null });
  for (const hero of ['Aldric', 'Lyra', 'Rowan', 'Elara']) {
    await page.evaluate(hero => {
      if (controlledHero() !== hero) switchHero(hero);
      passHero32521();
    }, hero);
  }
  await aegisOffer(page).click();
  await expect.poll(() => page.evaluate(aegisState)).toMatchObject({
    round: before.round + 1, hp: { Aldric: 2, Elara: 5, Lyra: 2, Rowan: 5 }, held: [], discarded: before.held,
    prayer: null, consecration: { cardId: 'H003-011', active: true }, adjacentConsecration: null,
  });
});

test('H003-011 room Aegis saves the sole Attack target, also recovers the colocated bystander, and survives rejoin', async ({ browser }) => {
  test.setTimeout(90000);
  const [host, owner, bystander] = await Promise.all([browser.newPage(), browser.newPage(), browser.newPage()]);
  const clients = [[host, 'Aldric'], [owner, 'Elara'], [bystander, 'Lyra']];
  const room = `AEGIS${randomUUID()}`.toUpperCase(), file = join(server.directory, `${room}.json`);
  const offers = [], outcomes = [];
  try {
    for (const [page, role] of clients) {
      page.on('dialog', dialog => dialog.dismiss());
      page.on('websocket', socket => socket.on('framereceived', ({ payload }) => {
        const message = JSON.parse(String(payload));
        if (message.type === 'ENEMY_CHOICE_OFFER1074' && message.data.ability === 'H003-011.Aegis') offers.push({ role, ...message.data });
        if (/^ROUND_RESOLVE_(ACK|REJECTED)$/.test(message.type)) outcomes.push({ type: message.type, reason: message.data?.reason });
      }));
      await open(page);
    }
    const state = await host.evaluate(prepareAegis, { room: true, enemyId: 'E001' });
    writeFileSync(file, JSON.stringify({ room, state }));
    for (const [page, role] of clients) await connect(page, room, role);
    const before = aegisState(JSON.parse(readFileSync(file, 'utf8')).state.game);
    expect(before).toMatchObject({ actions: 0, hp: { Aldric: 1, Elara: 8, Lyra: 2, Rowan: null } });
    let heldActions;
    for (const [page, role] of clients) {
      await page.evaluate(() => ascRoomTurn33618.claim());
      await page.waitForFunction(role => ascRoomTurn33618.state()?.turnHero === role, role);
      if (role === 'Elara') heldActions = await page.evaluate(() => g.heroRuntimeStates.Elara.actions);
      await page.evaluate(() => ascRoomTurn33618.end());
    }

    const accept = aegisOffer(owner);
    await expect(accept).toBeVisible();
    expect(offers).toHaveLength(1);
    expect(offers[0]).toMatchObject({ role: 'Elara', hero: 'Elara', responderRole: 'Elara' });
    await expect(aegisOffer(bystander)).toHaveCount(0);
    await accept.click();
    const [resolver] = clients.find(([, role]) => role === offers[0].resolverRole);
    await expect(resolver.locator('#reactionText')).toContainText('is attacking Aldric');
    expect(await resolver.evaluate(() => g.heroRuntimeStates.Elara.actions)).toBe(heldActions - 2);
    await resolver.locator('#declineReaction').click();
    await expect.poll(() => outcomes.at(-1)).toMatchObject({ type: 'ROUND_RESOLVE_ACK' });

    const expected = { round: before.round + 1, hp: { Aldric: 2, Elara: 8, Lyra: 3, Rowan: null },
      held: [], discarded: before.held, prayer: null, consecration: { cardId: 'H003-011', active: true }, proof: null };
    for (const [page] of clients) await expect.poll(() => page.evaluate(aegisState)).toMatchObject(expected);
    const saved = JSON.parse(readFileSync(file, 'utf8')).state.game;
    expect(aegisState(saved)).toMatchObject(expected);
    expect(saved.adventureLog.filter(line => line.includes('ENEMY ATTACK — Goblin Raider'))).toHaveLength(1);
    expect(saved.adventureLog.some(line => line.includes('ENEMY ATTACK — Goblin Raider') && line.includes('Aldric'))).toBe(true);
    await owner.reload({ waitUntil: 'domcontentloaded' });
    await connect(owner, room, 'Elara');
    expect(await owner.evaluate(aegisState)).toEqual(aegisState(saved));
    await owner.evaluate(() => ascRoomTurn33618.claim());
    await owner.waitForFunction(() => ascRoomTurn33618.state()?.turnHero === 'Elara');
    for (const [page] of clients) await expect.poll(() => page.evaluate(() => !ascHealingSummonsRules33627.consecrated(g, '0,0'))).toBe(true);
  } finally {
    await Promise.all(clients.map(([page]) => page.close()));
  }
});
