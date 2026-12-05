const { test, expect } = require('@playwright/test');
const { randomUUID } = require('node:crypto');

const shieldBash = { id: 'H001-001', name: 'Shield Bash' };
const longswordStrike = { id: 'H001-002', name: 'Longsword Strike' };

function prepare({ cardId, protectedHit = false, adjacentOnly = false, multiple = false, defeat = false,
  blockedOnly = false, hiddenTarget = false, openingHand = false }) {
  const origin = g.tiles['0,0'];
  Object.assign(origin, { special: 'None.', traits: [], ongoing: 'None.', enemies: [],
    edges: { N: { fractured: true }, S: true, E: true, W: { blocked: true } }, visited: true, enc: false });
  const newTile = (id, name, edges) => ({ ...structuredClone(origin), id, name, edges });
  g.tiles = { '0,0': origin, '-1,0': newTile('L007', 'Blocked Orchard', { E: true }),
    '0,-1': newTile('L008', 'Fractured Hills', { S: true }),
    '0,1': { ...newTile('L009', 'Unrevealed Valley', { N: true }), faceDown: true } };
  if (!blockedOnly) {
    g.tiles['1,0'] = newTile('L001', 'Connected Meadow', { W: true, E: false });
    g.tiles['2,0'] = newTile('L003', 'Unconnected Ridge', { W: false });
  }
  g.equipped.Aldric = { Weapon: 'EQ003', Armor: 'EQ086', Shield: 'EQ078', Offhand: null, Accessory: [] };
  const deck = ALDRIC_CARDS;
  const card = deck.find(candidate => candidate.id === cardId);
  const hand = [{ ...card, uid: 'aldric-tested-card' }];
  const draws = [];
  if (openingHand) {
    const others = deck.filter(candidate => candidate.id !== cardId).slice(0, 6);
    hand.push(...others.slice(0, 4).map((candidate, index) => ({ ...candidate, uid: `aldric-opening-${index}` })));
    draws.push(...others.slice(4).map((candidate, index) => ({ ...candidate, uid: `aldric-draw-${index}` })));
  }
  g.actions = 3;
  g.hero.x = 0;
  g.hero.y = 0;
  g.heroHand = hand;
  g.heroDeck = draws;
  g.heroDiscard = [];
  g.inspired = false;
  g.divineBlessing_Aldric = 0;
  g.kills = 0;
  if (multiple) {
    const first = encounterEnemy320('E001');
    origin.enemies.push({ ...first, name: 'Untouched Enemy', hp: 20, max: 20, armor: 0, conditions: [] });
  }
  const selected = encounterEnemy320('E001');
  Object.assign(selected, { name: 'Chosen Enemy', hp: defeat ? 1 : 20, max: defeat ? 1 : 20,
    armor: protectedHit ? aldricBaseAttackValue() - 1 : 1, conditions: protectedHit ? ['Protected'] : hiddenTarget ? ['Hidden'] : [] });
  g.tiles[adjacentOnly ? '1,0' : '0,0'].enemies.push(selected);
  render();
}

async function open(page, answers = {}) {
  const prompts = [];
  page.on('dialog', async dialog => {
    const message = dialog.message();
    prompts.push({ type: dialog.type(), message });
    if (dialog.type() === 'confirm' && answers.confirm !== false) return dialog.accept();
    if (dialog.type() === 'prompt') {
      const answer = message.includes('Untouched Enemy') ? answers.enemy : answers.destination;
      if (answer !== null) return dialog.accept(answer ?? '1');
    }
    return dialog.dismiss();
  });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.ascEnemyRuntime1074 && window.ascRoomTurn33618);
  return prompts;
}

async function solo(page, card, fixture = {}, answers = {}) {
  const prompts = await open(page, answers);
  await page.evaluate(({ fixture, source }) => {
    init('Q003', ['Aldric']);
    lobbyClose();
    g.round = 2;
    (0, eval)(`(${source})`)(fixture);
  }, { fixture: { ...fixture, cardId: card.id }, source: prepare.toString() });
  return prompts;
}

function read() {
  const enemies = Object.entries(g.tiles).flatMap(([tile, data]) => (data.enemies || [])
    .map(enemy => ({ name: enemy.name, id: enemy.roomEnemyId3301 || null, tile, hp: enemy.hp,
      protected: enemy.conditions?.includes('Protected') ?? false })));
  return { actions: g.actions, hero: [g.hero.x, g.hero.y], attack: aldricBaseAttackValue(), unarmed: HERO_BUILD.Aldric.baseAttack,
    weapon: g.equipped.Aldric.Weapon, shield: g.equipped.Aldric.Shield, kills: g.kills,
    hand: g.heroHand.filter(card => card.uid === 'aldric-tested-card').length,
    discard: g.heroDiscard.filter(card => card.uid === 'aldric-tested-card').length,
    enemies, credited: g.heroKills3259?.Aldric || 0 };
}

const inspect = page => page.evaluate(read);
const play = (page, card) => page.locator('#hand').getByRole('button', { name: new RegExp(card.name) }).click();

function expectSpent(actual, actions) {
  expect(actual).toMatchObject({ actions, hand: 0, discard: 1, weapon: 'EQ003', shield: 'EQ078' });
  expect(actual.attack).toBe(actual.unarmed + 2);
}

test('H001-001 Shield Bash damages the selected local Enemy and offers only connected legal destinations', async ({ page }) => {
  const prompts = await solo(page, shieldBash, { multiple: true }, { enemy: '2' });
  const before = await inspect(page);
  await play(page, shieldBash);
  const actual = await inspect(page);
  expectSpent(actual, 2);
  expect(actual.enemies).toEqual([
    before.enemies[0], { ...before.enemies[1], tile: '1,0', hp: 20 - (actual.attack - 1) },
  ]);
  expect(prompts).toEqual([
    { type: 'prompt', message: expect.stringContaining('Chosen Enemy') },
    { type: 'confirm', message: expect.stringContaining('Chosen Enemy') },
    { type: 'prompt', message: expect.stringContaining('Connected Meadow') },
  ]);
  expect(prompts[2].message).not.toMatch(/Blocked Orchard|Fractured Hills|Unrevealed Valley|Unconnected Ridge/);
});

test('H001-001 Shield Bash spends once but cannot offer a push after Protected prevents all damage', async ({ page }) => {
  const prompts = await solo(page, shieldBash, { protectedHit: true });
  await play(page, shieldBash);
  const actual = await inspect(page);
  expectSpent(actual, 2);
  expect(actual.enemies).toEqual([
    { name: 'Chosen Enemy', id: null, tile: '0,0', hp: 20, protected: false },
  ]);
  expect(prompts).toEqual([]);
});

test('H001-001 Shield Bash spends once and credits a defeat without offering to move the defeated Enemy', async ({ page }) => {
  const prompts = await solo(page, shieldBash, { defeat: true });
  await play(page, shieldBash);
  const actual = await inspect(page);
  expectSpent(actual, 2);
  expect(actual).toMatchObject({ kills: 1, credited: 1, hero: [0, 0], enemies: [] });
  expect(prompts).toEqual([]);
});

test('H001-001 Shield Bash spends once but cannot offer a push with no legal connected destination', async ({ page }) => {
  const prompts = await solo(page, shieldBash, { blockedOnly: true });
  await play(page, shieldBash);
  const actual = await inspect(page);
  expectSpent(actual, 2);
  expect(actual.enemies[0]).toMatchObject({ tile: '0,0', hp: 20 - (actual.attack - 1) });
  expect(prompts).toEqual([]);
});

for (const card of [shieldBash, longswordStrike]) {
  for (const { label, fixture, answers } of [
    { label: 'a target-choice cancellation', fixture: { multiple: true }, answers: { enemy: null } },
    { label: 'an Enemy in an adjacent Location', fixture: { adjacentOnly: true } },
    { label: 'a Hidden Enemy', fixture: { hiddenTarget: true } },
  ]) {
    test(`${card.id} ${card.name} preserves its Action and exact card after ${label}`, async ({ page }) => {
      await solo(page, card, fixture, answers);
      const before = await inspect(page);
      await play(page, card);
      expect(await inspect(page)).toEqual(before);
      expect(before).toMatchObject({ actions: 3, hand: 1, discard: 0 });
    });
  }
}

for (const defeated of [true, false]) {
  test(`H001-002 Longsword Strike ${defeated ? 'allows a free connected Move after defeating the Enemy' : 'does not move Aldric after a nonlethal hit'}`, async ({ page }) => {
    const prompts = await solo(page, longswordStrike, { defeat: defeated });
    await play(page, longswordStrike);
    const actual = await inspect(page);
    expectSpent(actual, 2);
    expect(actual).toMatchObject({ kills: defeated ? 1 : 0, credited: defeated ? 1 : 0, hero: defeated ? [1, 0] : [0, 0] });
    if (defeated) {
      expect(actual.enemies).toEqual([]);
      expect(prompts).toEqual([
        { type: 'confirm', message: expect.stringContaining('Move Aldric') },
        { type: 'prompt', message: expect.stringContaining('Connected Meadow') },
      ]);
      expect(prompts[1].message).not.toMatch(/Blocked Orchard|Fractured Hills|Unrevealed Valley|Unconnected Ridge/);
    } else {
      expect(actual.enemies[0]).toMatchObject({ tile: '0,0', hp: 20 - (actual.attack - 1) });
      expect(prompts).toEqual([]);
    }
  });
}

for (const card of [shieldBash, longswordStrike]) {
  test(`${card.id} ${card.name} keeps the completed Attack when the optional movement is canceled`, async ({ page }) => {
    const defeat = card === longswordStrike;
    await solo(page, card, { defeat }, { destination: null });
    await play(page, card);
    const actual = await inspect(page);
    expectSpent(actual, 2);
    expect(actual).toMatchObject({ hero: [0, 0], kills: Number(defeat) });
    if (defeat) expect(actual.enemies).toEqual([]);
    else expect(actual.enemies[0]).toMatchObject({ tile: '0,0', hp: 20 - (actual.attack - 1) });
  });
}

for (const { card, defeat, title } of [
  { card: shieldBash, defeat: false, title: 'commits the exact selected target and legal movement' },
  { card: longswordStrike, defeat: true, title: 'commits the exact selected target and legal movement' },
  { card: shieldBash, defeat: true, title: 'credits the exact same-Location defeat once' },
]) {
  test(`${card.id} ${card.name} ${title} on the last Action in two native room clients`, async ({ browser }) => {
    test.setTimeout(120000);
    const contexts = await Promise.all([browser.newContext(), browser.newContext()]);
    const [actor, peer] = await Promise.all(contexts.map(context => context.newPage()));
    const room = `ALDRIC${randomUUID()}`;
    const sentCombat = [];
    const combatAcks = [];
    const recent = [];
    actor.on('websocket', socket => {
      socket.on('framesent', ({ payload }) => {
        const packet = JSON.parse(payload.toString());
        if (packet.type === 'COMBAT_COMMAND') sentCombat.push(packet.data);
        if (['COMBAT_COMMAND', 'TURN_COMMAND', 'RESOURCE_COMMAND', 'GAME_PATCH_3322'].includes(packet.type)) {
          recent.push({ direction: 'send', type: packet.type, op: packet.data?.op, id: packet.data?.id,
            reason: packet.data?.reason, delta: packet.data?.delta, events: packet.data?.enemyEvents1074?.map(event => ({ kind: event.kind, attack: Boolean(event.attack) })) });
        }
      });
      socket.on('framereceived', ({ payload }) => {
        const packet = JSON.parse(payload.toString());
        if (packet.type === 'COMBAT_COMMAND_ACK') combatAcks.push(packet.data);
        if (packet.type.endsWith('REJECTED') || packet.type === 'COMBAT_COMMAND_ACK') {
          recent.push({ direction: 'receive', type: packet.type, id: packet.data?.id, reason: packet.data?.reason });
        }
      });
    });
    try {
      const [prompts, peerPrompts] = await Promise.all([open(actor, { enemy: '2' }), open(peer)]);
      await actor.evaluate(({ fixture, room, source }) => {
        const prior = init;
        init = function () {
          const result = prior.apply(this, arguments);
          (0, eval)(`(${source})`)(fixture);
          return result;
        };
        init('Q003', ['Aldric']);
        lobbySetMultiplayerControls('remote', room, 'Aldric');
        mpFreshNewGame32529 = true;
        mpConnect();
      }, { fixture: { cardId: card.id, multiple: true, defeat, openingHand: true }, room, source: prepare.toString() });
      await actor.waitForFunction(() => mpJoinReady && mpSocket?.readyState === WebSocket.OPEN);
      await peer.evaluate(room => {
        lobbySetMultiplayerControls('remote', room, 'Lyra');
        mpConnect();
      }, room);
      await peer.waitForFunction(() => mpJoinReady && mpSocket?.readyState === WebSocket.OPEN);
      for (const page of [actor, peer]) await page.evaluate(() => mpSend('LOBBY_READY', { ready: true }));
      await expect.poll(() => actor.evaluate(() => ascendancePartyLobby32759().players.filter(player => player.ready).length), { timeout: 15000 }).toBe(2);
      await actor.evaluate(() => partyStart32716());
      await actor.waitForFunction(() => document.body.dataset.ascAdventureActive === '1');
      await actor.evaluate(() => ascRoomTurn33618.claim());
      await actor.waitForFunction(() => ascRoomTurn33618.state()?.turnHero === 'Aldric');
      for (const page of [actor, peer]) await expect.poll(() => page.evaluate(() => ascRoomTurn33618.state()?.actions?.Aldric), { timeout: 15000 }).toBe(3);
      await actor.evaluate(() => ascRoomTurn33618.adjust(-2, { reason: 'entry-final-action-test' }));
      for (const page of [actor, peer]) await expect.poll(async () => (await inspect(page)).actions, { timeout: 15000 }).toBe(1);
      const before = await inspect(actor);
      expect(before.enemies.map(enemy => enemy.id)).toEqual([expect.any(String), expect.any(String)]);
      expect(before.enemies[0].id).not.toBe(before.enemies[1].id);
      await play(actor, card);
      for (const page of [actor, peer]) {
        await expect.poll(() => inspect(page), { timeout: 15000 }).toMatchObject({
          actions: 0, hand: 0, discard: 1, hero: defeat && card === longswordStrike ? [1, 0] : [0, 0],
          credited: before.credited + Number(defeat),
          enemies: defeat ? [before.enemies[0]] : [
            before.enemies[0], { ...before.enemies[1], tile: '1,0', hp: 20 - (before.attack - 1) },
          ],
        });
      }
      const target = before.enemies[1];
      const command = sentCombat.find(packet => packet.enemyEvents1074.some(event => event.enemyId === target.id && event.attack?.isAttack));
      const event = command?.enemyEvents1074.find(event => event.enemyId === target.id && event.attack?.isAttack);
      expect(event?.attack.attackerId).toBe('Aldric');
      if (defeat) {
        expect(event.attack.aldricDefeat1061).toMatchObject({ cardId: card.id, cardUid: 'aldric-tested-card' });
        const reason = 'aldric-defeat-payment:' + event.attack.aldricDefeat1061.resolutionId;
        const payment = recent.find(packet => packet.type === 'TURN_COMMAND' && packet.reason === reason);
        expect(payment).toMatchObject({ op: 'ADJUST_ACTIONS', delta: -1 });
      } else {
        expect(event.attack.aldricDefeat1061).toBeUndefined();
        expect(recent.some(packet => packet.reason?.startsWith('aldric-defeat-payment:'))).toBe(false);
      }
      expect(combatAcks.find(ack => ack.id === command.id)?.applied).toEqual(expect.arrayContaining([
        expect.objectContaining({ enemyId: target.id, hpBefore: target.hp,
          hpAfter: defeat ? 0 : target.hp - (before.attack - 1), removed: defeat }),
      ]));
      await actor.evaluate(command => mpSend('COMBAT_COMMAND', command), command);
      await expect.poll(() => combatAcks.find(ack => ack.id === command.id && ack.duplicate)?.combat.heroKills3259.Aldric)
        .toBe(before.credited + Number(defeat));
      for (const page of [actor, peer]) {
        expect(await inspect(page)).toMatchObject({ credited: before.credited + Number(defeat), actions: 0, hand: 0, discard: 1 });
      }
      expect(prompts[0]?.message).toContain('Chosen Enemy');
      expect(peerPrompts).toEqual([]);
    } catch (error) {
      console.log(JSON.stringify({ recent, prompts: await actor.evaluate(() => g.log?.slice(0, 8)) }));
      throw error;
    } finally {
      await Promise.all(contexts.map(context => context.close()));
    }
  });
}
