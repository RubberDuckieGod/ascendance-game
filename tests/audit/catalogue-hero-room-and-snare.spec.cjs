const { test, expect } = require('@playwright/test');
const { randomUUID } = require('node:crypto');

async function open(page) {
  page.on('dialog', dialog => dialog.type() === 'prompt' ? dialog.accept('1') : dialog.dismiss());
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.ascHeroCardParity33611 && window.ascSnare33622);
}

function setupAttack({ hero, cardId, originTraits, enemyTraits, distance }) {
  const origin = g.tiles['0,0'];
  Object.assign(origin, { traits: originTraits, special: 'None.', ongoing: 'None.', enemies: [],
    edges: { N: false, S: false, E: true, W: true }, visited: true, enc: false });
  delete origin.arcaneUntilRound;
  delete origin.arcaneSources32521;
  g.arcaneWard3259 = null;
  if (distance) g.tiles['1,0'] = { ...structuredClone(origin), id: 'L001', name: 'Connected Oracle Location', traits: [] };
  const target = encounterEnemy320('E001');
  Object.assign(target, { name: 'Catalogue attack target', hp: 20, max: 20, armor: 0, conditions: [], traits: enemyTraits });
  g.tiles[`${distance},0`].enemies.push(target);
  const cards = HERO_RUNTIME_CARDS[hero];
  const played = cards.find(card => card.id === cardId);
  const otherCards = cards.filter(card => card.id !== cardId).slice(0, 6);
  const body = runtimeHeroState(hero);
  Object.assign(body, { x: 0, y: 0, conditions: [], discard: [],
    hand: [{ ...played, uid: 'tested-attack' }, ...otherCards.slice(0, 4).map((card, index) => ({ ...card, uid: `hand-${index}` }))],
    deck: otherCards.slice(4).map((card, index) => ({ ...card, uid: `turn-${index}` })),
  });
  g.xp[hero] = 0;
  g.levels[hero] = 1;
  g.equipped[hero] = { Weapon: null, Armor: null, Shield: null, Offhand: null, Accessory: [] };
  render();
}

function readAttack({ hero, distance }) {
  const body = runtimeHeroState(hero);
  const target = g.tiles[`${distance},0`]?.enemies.find(enemy => enemy.name === 'Catalogue attack target');
  return { damage: target ? 20 - target.hp : null, actions: body.actions,
    hand: body.hand.map(card => card.uid), discard: body.discard.map(card => card.uid), base: extraAttack(hero) };
}

async function joinRoom(browser, setup, run) {
  const contexts = await Promise.all([browser.newContext(), browser.newContext()]);
  const [actor, peer] = await Promise.all(contexts.map(context => context.newPage()));
  const room = `CATALOGUE-ATTACK-${randomUUID()}`;
  try {
    await Promise.all([open(actor), open(peer)]);
    await actor.evaluate(({ room, setup, source }) => {
      const prior = init;
      init = function () {
        const result = prior.apply(this, arguments);
        (0, eval)(`(${source})`)(setup);
        return result;
      };
      init('Q003', [setup.hero]);
      lobbySetMultiplayerControls('remote', room, setup.hero);
      mpFreshNewGame32529 = true;
      mpConnect();
    }, { room, setup, source: setupAttack.toString() });
    await actor.waitForFunction(() => mpJoinReady && mpSocket?.readyState === WebSocket.OPEN);
    await peer.evaluate(room => {
      lobbySetMultiplayerControls('remote', room, 'Aldric');
      mpConnect();
    }, room);
    await peer.waitForFunction(() => mpJoinReady && mpSocket?.readyState === WebSocket.OPEN);
    for (const page of [actor, peer]) await page.evaluate(() => mpSend('LOBBY_READY', { ready: true }));
    await expect.poll(() => actor.evaluate(() => ascendancePartyLobby32759().players.filter(player => player.ready).length)).toBe(2);
    await actor.evaluate(() => partyStart32716());
    await actor.waitForFunction(() => document.body.dataset.ascAdventureActive === '1');
    await actor.evaluate(() => ascRoomTurn33618.claim());
    await actor.waitForFunction(() => ascRoomTurn33618.state()?.turnHero === controlledHero());
    await run(actor, peer);
  } finally {
    await Promise.all(contexts.map(context => context.close()));
  }
}

const roomCases = [
  { name: 'Radiant Strike', hero: 'Elara', cardId: 'H003-001', distance: 0, originTraits: [], enemyTraits: ['Undead', 'Cursed'] },
  { name: 'Arcane Bolt', hero: 'Vaelis', cardId: 'H004-001', distance: 1, originTraits: ['Arcane'], enemyTraits: [] },
];
for (const setup of roomCases) {
  test(`${setup.cardId} ${setup.name} synchronizes one exact conditional bonus across the room`, async ({ browser }, info) => {
    test.setTimeout(120000);
    await joinRoom(browser, setup, async (actor, peer) => {
      const opening = ['hand-0', 'hand-1', 'hand-2', 'hand-3', 'turn-0', 'turn-1'];
      const before = await actor.evaluate(readAttack, setup);
      expect(before.base).toBeGreaterThan(0);
      expect(before).toEqual({ base: before.base, damage: 0, actions: 3, hand: ['tested-attack', ...opening], discard: [] });
      await actor.evaluate(async hero => await playExtraCard(runtimeHeroState(hero).hand.find(card => card.uid === 'tested-attack')), setup.hero);
      const expected = { base: before.base, damage: before.base + 1, actions: 2, hand: opening, discard: ['tested-attack'] };
      for (const page of [actor, peer]) await expect.poll(() => page.evaluate(readAttack, setup), { timeout: 15000 }).toEqual(expected);
      await info.attach('measured-room-effect', { body: JSON.stringify({ setup, before, expected }), contentType: 'application/json' });
    });
  });
}

test('H005-009 Set Snare refuses a connected unrevealed Location without spending', async ({ page }, info) => {
  await open(page);
  const measured = await page.evaluate(async () => {
    init('Q003', ['Rowan']);
    lobbyClose();
    g.round = 2;
    const origin = g.tiles['0,0'];
    origin.edges = { N: false, S: false, E: true, W: false };
    origin.enemies = [];
    const hidden = { ...structuredClone(origin), id: 'L001', name: 'Unrevealed Location',
      edges: { N: false, S: false, E: false, W: true }, revealed: false, enemies: [] };
    g.tiles['1,0'] = hidden;
    const rowan = runtimeHeroState('Rowan');
    const card = HERO_RUNTIME_CARDS.Rowan.find(card => card.id === 'H005-009');
    Object.assign(rowan, { actions: 3, x: 0, y: 0, discard: [], hand: [{ ...card, uid: 'tested-snare' }] });
    render();
    const result = await playExtraCard(rowan.hand[0]);
    return { result, actions: rowan.actions, hand: rowan.hand.map(card => card.uid),
      discard: rowan.discard.map(card => card.uid), trap: Boolean(hidden.snare32526) };
  });
  expect(measured).toEqual({ result: { error: 'No legal Snare target.' }, actions: 3, hand: ['tested-snare'], discard: [], trap: false });
  await info.attach('measured-snare-negative', { body: JSON.stringify(measured), contentType: 'application/json' });
});
