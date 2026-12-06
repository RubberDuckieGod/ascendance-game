const { test, expect } = require('@playwright/test');
const { randomUUID } = require('node:crypto');

async function open(page) {
  const prompts = [];
  page.on('dialog', dialog => { prompts.push(dialog.message());return dialog.dismiss(); });
  await page.goto('/');
  await page.waitForFunction(() => window.ascHeroCardParity33611 && window.ascMechanics33621 && window.ascPlayTargetedHandAttack);
  return prompts;
}

function setupBeastLore({ away = false, opening = false } = {}) {
  const origin = g.tiles['0,0'];
  Object.assign(origin, { special: 'None.', ongoing: 'None.', traits: [], enemies: [],
    edges: { N: false, S: false, E: true, W: false }, visited: true, enc: false });
  const cards = HERO_RUNTIME_CARDS.Rowan;
  const beastLore = cards.find(card => card.id === 'H005-011');
  const others = cards.filter(card => card.id !== beastLore.id).slice(0, 6);
  const rowan = runtimeHeroState('Rowan');
  Object.assign(rowan, { x: 0, y: 0, actions: 3, conditions: [], hand: [{ ...beastLore, uid: 'lore-card' }], discard: [] });
  if (opening) {
    rowan.hand.push(...others.slice(0, 4).map((card, index) => ({ ...card, uid: `opening-${index}` })));
    rowan.deck = others.slice(4).map((card, index) => ({ ...card, uid: `turn-${index}` }));
  }
  for (const hero of ['Rowan', 'Vaelis']) g.equipped[hero] = { Weapon: null, Shield: null, Armor: null, Offhand: null, Accessory: [] };
  const vaelis = runtimeHeroState('Vaelis');
  Object.assign(vaelis, { x: 0, y: 0, actions: 3, conditions: [], ...(opening ? {} : { hand: [], discard: [] }) });
  const enemies = ['Chosen', 'Other'].map(name => {
    const enemy = encounterEnemy320('E001');
    return Object.assign(enemy, { name, hp: 30, max: 30, armor: 0, traits: [], conditions: [] });
  });
  if (away) g.tiles['1,0'] = { ...structuredClone(origin), id: 'L001', name: 'Adjacent', enemies,
    edges: { N: false, S: false, E: false, W: true } };
  else origin.enemies = enemies;
  render();
}

function readLore() {
  const enemies = Object.values(g.tiles).flatMap(tile => tile.enemies || []);
  const rowan = runtimeHeroState('Rowan');
  return { actions: rowan.actions, hand: rowan.hand.map(card => card.uid), discard: rowan.discard.map(card => card.uid),
    enemies: ['Chosen', 'Other'].map(name => {
      const enemy = enemies.find(enemy => enemy.name === name);
      return { hp: enemy.hp, conditions: enemy.conditions, round: enemy.beastLoreUntilRound ?? null };
    }) };
}

const picker = page => page.getByRole('dialog', { name: 'Beast Lore: choose an Enemy', exact: true });
const play = page => page.locator('#runtimeHeroHand').getByRole('button', { name: 'Beast Lore · 1', exact: true }).click();
const pick = (page, name) => picker(page).getByRole('button', { name, exact: true }).click();
async function basicAttack(page, name) {
  await page.locator('#attack').click();
  await page.getByRole('dialog', { name: 'Choose attack target', exact: true })
    .getByRole('button', { name, exact: true }).click();
}

for (const scenario of [{ name: 'canceled target' }, { name: 'adjacent Enemy', away: true }]) {
  test(`H005-011 Beast Lore refuses a ${scenario.name} without spending`, async ({ page }) => {
    const prompts = await open(page);
    await page.evaluate(({ source, scenario }) => {
      init('Q003', ['Rowan', 'Vaelis']);lobbyClose();g.round = 2;
      (0, eval)(`(${source})`)(scenario);
    }, { source: setupBeastLore.toString(), scenario });
    const before = await page.evaluate(readLore);
    await play(page);
    if (!scenario.away) {
      await expect(picker(page).getByRole('button', { name: 'Chosen', exact: true })).toBeVisible();
      expect(await page.evaluate(readLore)).toEqual(before);
      await pick(page, 'Cancel');
    }
    await expect(picker(page)).toHaveCount(0);
    expect(await page.evaluate(readLore)).toEqual(before);
    expect(prompts).toEqual([]);
  });
}

test('H005-011 Beast Lore grants the chosen target bonus for one Round without adding Marked', async ({ page }) => {
  const prompts = await open(page);
  await page.evaluate(source => {
    init('Q003', ['Rowan', 'Vaelis']);lobbyClose();g.round = 2;
    (0, eval)(`(${source})`)();
  }, setupBeastLore.toString());
  await play(page);
  await pick(page, 'Chosen');
  await expect.poll(() => page.evaluate(readLore)).toEqual({ actions: 2, hand: [], discard: ['lore-card'],
    enemies: [{ hp: 30, conditions: [], round: 2 }, { hp: 30, conditions: [], round: null }] });
  const base = await page.evaluate(() => { g.activeHero = 'Vaelis';render();return activeAttackValue(); });
  await basicAttack(page, 'Chosen');
  await expect.poll(async () => (await page.evaluate(readLore)).enemies[0].hp).toBe(30 - base - 1);
  await page.evaluate(() => { g.round++;render(); });
  await basicAttack(page, 'Chosen');
  await expect.poll(async () => (await page.evaluate(readLore)).enemies)
    .toEqual([{ hp: 30 - base * 2 - 1, conditions: [], round: 2 }, { hp: 30, conditions: [], round: null }]);
  expect(prompts).toEqual([]);
});

async function commitTurnCommand(page, op, trace) {
  const cursor = trace.requests.length;
  expect(await page.evaluate(op => op === 'PASS' ? ascRoomTurn33618.end() : ascRoomTurn33618.claim(), op)).toBe(true);
  const request = () => trace.requests.slice(cursor).find(packet => packet.op === op);
  await expect.poll(request).toBeDefined();
  const { id } = request();
  const response = () => trace.replies.find(packet => packet.data.id === id);
  await expect.poll(response).toBeDefined();
  const reply = response();
  expect(reply.type, reply.data.reason || op).toBe('TURN_COMMAND_ACK');
  return reply.data.turn;
}

test('H005-011 Beast Lore commits one exact Enemy bonus which another room Hero can then use', async ({ browser }, info) => {
  test.setTimeout(120000);
  const contexts = await Promise.all([browser.newContext(), browser.newContext()]);
  const [rowan, vaelis] = await Promise.all(contexts.map(context => context.newPage()));
  const room = `BEASTLORE-${randomUUID()}`, commands = [];
  const turnTrace = { Rowan: { requests: [], replies: [] }, Vaelis: { requests: [], replies: [] } };
  for (const [hero, page] of [['Rowan', rowan], ['Vaelis', vaelis]]) {
    const trace = turnTrace[hero];
    page.on('websocket', socket => {
      socket.on('framesent', ({ payload }) => {
        if (typeof payload !== 'string') return;
        const message = JSON.parse(payload);
        if (hero === 'Rowan' && message.type === 'MECHANICS_COMMAND' && message.data.op === 'BEAST_LORE_1061') commands.push(message.data);
        if (message.type === 'TURN_COMMAND') trace.requests.push(message.data);
      });
      socket.on('framereceived', ({ payload }) => {
        if (typeof payload !== 'string') return;
        const message = JSON.parse(payload);
        if (['TURN_COMMAND_ACK', 'TURN_COMMAND_REJECTED'].includes(message.type)) trace.replies.push(message);
      });
    });
  }
  try {
    const prompts = await Promise.all([open(rowan), open(vaelis)]);
    await rowan.evaluate(({ room, source }) => {
      const previous = init;
      init = function () {
        const result = previous.apply(this, arguments);
        (0, eval)(`(${source})`)({ opening: true });
        return result;
      };
      init('Q003', ['Rowan', 'Vaelis']);
      lobbySetMultiplayerControls('remote', room, 'Rowan');
      mpFreshNewGame32529 = true;
      mpConnect();
    }, { room, source: setupBeastLore.toString() });
    await rowan.waitForFunction(() => mpJoinReady && mpSocket?.readyState === WebSocket.OPEN);
    await vaelis.evaluate(room => { lobbySetMultiplayerControls('remote', room, 'Vaelis');mpConnect(); }, room);
    await vaelis.waitForFunction(() => mpJoinReady && mpSocket?.readyState === WebSocket.OPEN);
    for (const page of [rowan, vaelis]) await page.evaluate(() => mpSend('LOBBY_READY', { ready: true }));
    await expect.poll(() => rowan.evaluate(() => ascendancePartyLobby32759().players.filter(player => player.ready).length)).toBe(2);
    await rowan.evaluate(() => partyStart32716());
    await rowan.waitForFunction(() => document.body.dataset.ascAdventureActive === '1');
    await rowan.evaluate(() => ascRoomTurn33618.claim());
    await rowan.waitForFunction(() => ascRoomTurn33618.state()?.turnHero === 'Rowan');
    const enemyId = await rowan.evaluate(() => g.tiles['0,0'].enemies.find(enemy => enemy.name === 'Other').roomEnemyId3301);
    await play(rowan);
    await expect(picker(rowan).getByRole('button', { name: 'Chosen', exact: true })).toBeVisible();
    expect(commands).toEqual([]);
    await pick(rowan, 'Other');
    for (const page of [rowan, vaelis]) await expect.poll(() => page.evaluate(readLore)).toMatchObject({ actions: 2, discard: ['lore-card'],
      enemies: [{ hp: 30, conditions: [], round: null }, { hp: 30, conditions: [], round: 1 }] });
    expect(commands).toEqual([expect.objectContaining({ hero: 'Rowan', cardUid: 'lore-card', enemyId })]);
    const passed = await commitTurnCommand(rowan, 'PASS', turnTrace.Rowan);
    expect(passed).toMatchObject({ turnHero: null, passed: { Rowan: true } });
    await vaelis.waitForFunction(({ round, seq }) => {
      const turn = ascRoomTurn33618.state();
      return turn?.round === round && turn.seq >= seq && turn.phase === 'Hero Phase' &&
        !turn.resolving && !turn.turnHero && turn.passed?.Rowan && !turn.passed?.Vaelis;
    }, { round: passed.round, seq: passed.seq });
    expect(await commitTurnCommand(vaelis, 'CLAIM_TURN', turnTrace.Vaelis))
      .toMatchObject({ round: passed.round, turnHero: 'Vaelis' });
    await vaelis.waitForFunction(() => ascRoomTurn33618.state()?.turnHero === 'Vaelis');
    const base = await vaelis.evaluate(() => activeAttackValue());
    await basicAttack(vaelis, 'Other');
    const expected = [{ hp: 30, conditions: [], round: null }, { hp: 30 - base - 1, conditions: [], round: 1 }];
    for (const page of [rowan, vaelis]) await expect.poll(async () => (await page.evaluate(readLore)).enemies).toEqual(expected);
    expect(prompts).toEqual([[], []]);
    await info.attach('room-beast-lore', { body: JSON.stringify({ expected, base, commands }), contentType: 'application/json' });
  } finally {
    await info.attach('room-beast-lore-turn-handoff', { body: JSON.stringify(turnTrace), contentType: 'application/json' });
    await Promise.all(contexts.map(context => context.close()));
  }
});
