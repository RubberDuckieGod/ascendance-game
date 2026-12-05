const { test, expect } = require('@playwright/test');
const { randomUUID } = require('node:crypto');

async function open(page, response = '1') {
  page.on('dialog', dialog => dialog.type() === 'prompt' && response !== null ? dialog.accept(response) : dialog.dismiss());
  await page.goto('/');
  await page.waitForFunction(() => window.ascHeroCardParity33611 && window.ascMechanics33621);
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

const play = page => page.evaluate(async () => playExtraCard(runtimeHeroState('Rowan').hand.find(card => card.uid === 'lore-card')));

for (const scenario of [{ name: 'canceled target', response: null }, { name: 'adjacent Enemy', response: '1', away: true }]) {
  test(`H005-011 Beast Lore refuses a ${scenario.name} without spending`, async ({ page }) => {
    await open(page, scenario.response);
    await page.evaluate(({ source, scenario }) => {
      init('Q003', ['Rowan', 'Vaelis']);lobbyClose();g.round = 2;
      (0, eval)(`(${source})`)(scenario);
    }, { source: setupBeastLore.toString(), scenario });
    const before = await page.evaluate(readLore);
    await play(page);
    expect(await page.evaluate(readLore)).toEqual(before);
  });
}

test('H005-011 Beast Lore grants the chosen target bonus for one Round without adding Marked', async ({ page }) => {
  await open(page);
  await page.evaluate(source => {
    init('Q003', ['Rowan', 'Vaelis']);lobbyClose();g.round = 2;
    (0, eval)(`(${source})`)();
  }, setupBeastLore.toString());
  await play(page);
  const afterPlay = await page.evaluate(readLore);
  expect(afterPlay).toEqual({ actions: 2, hand: [], discard: ['lore-card'],
    enemies: [{ hp: 30, conditions: [], round: 2 }, { hp: 30, conditions: [], round: null }] });
  const base = await page.evaluate(() => { g.activeHero = 'Vaelis';render();return activeAttackValue(); });
  await page.evaluate(async () => { await attack();g.round++;await attack(); });
  const afterAttack = await page.evaluate(readLore);
  expect(afterAttack.enemies).toEqual([{ hp: 30 - base * 2 - 1, conditions: [], round: 2 }, { hp: 30, conditions: [], round: null }]);
});

test('H005-011 Beast Lore commits one exact Enemy bonus which another room Hero can then use', async ({ browser }, info) => {
  test.setTimeout(120000);
  const contexts = await Promise.all([browser.newContext(), browser.newContext()]);
  const [rowan, vaelis] = await Promise.all(contexts.map(context => context.newPage()));
  const room = `BEASTLORE-${randomUUID()}`;
  try {
    await Promise.all([open(rowan), open(vaelis)]);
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
    await play(rowan);
    for (const page of [rowan, vaelis]) await expect.poll(() => page.evaluate(readLore)).toMatchObject({ actions: 2, discard: ['lore-card'],
      enemies: [{ hp: 30, conditions: [], round: 1 }, { hp: 30, conditions: [], round: null }] });
    await rowan.evaluate(() => ascRoomTurn33618.end());
    await vaelis.evaluate(() => ascRoomTurn33618.claim());
    await vaelis.waitForFunction(() => ascRoomTurn33618.state()?.turnHero === 'Vaelis');
    const base = await vaelis.evaluate(() => activeAttackValue());
    await vaelis.evaluate(() => attack());
    const expected = [{ hp: 30 - base - 1, conditions: [], round: 1 }, { hp: 30, conditions: [], round: null }];
    for (const page of [rowan, vaelis]) await expect.poll(async () => (await page.evaluate(readLore)).enemies).toEqual(expected);
    await info.attach('room-beast-lore', { body: JSON.stringify({ expected, base }), contentType: 'application/json' });
  } finally {
    await Promise.all(contexts.map(context => context.close()));
  }
});
