'use strict';
const { test, expect } = require('@playwright/test');
const { randomUUID } = require('node:crypto');

function prepareDagger(mode) {
  const h = 'Lyra';
  const slot = mode === 'offhand' ? 'Offhand' : mode === 'carried' ? null : 'Weapon';
  const stock = g.equipmentDecks.Uncommon;
  const copy = stock.indexOf('EQ038');
  if (copy < 0) throw Error('Steel Dagger missing from the actual Uncommon Deck.');
  stock.splice(copy, 1);
  g.equipped[h] = { Weapon: slot === 'Weapon' ? 'EQ038' : 'EQ037', Armor: null, Shield: null,
    Offhand: slot === 'Offhand' ? 'EQ038' : null, Accessory: [] };
  if (!slot) addInventoryItem(h, 'EQ038', 'equipment', 1);
  const quickStrike = [...g.lyraHand, ...g.lyraDeck, ...g.lyraDiscard].find(card => card.id === 'H002-001');
  if (!quickStrike?.uid) throw Error('Quick Strike missing from Lyra’s Hero Deck.');
  if (!g.lyraHand.includes(quickStrike)) {
    g.lyraDeck = g.lyraDeck.filter(card => card !== quickStrike);
    g.lyraDeck.unshift(g.lyraHand.pop());
    g.lyraHand.unshift(quickStrike);
  }
  const tiles = g.tiles, start = tiles['0,0'];
  Object.assign(start, { enemies: [], traits: [], visited: true, enc: false,
    edges: { E: true }, special: 'None.', ongoing: 'None.' });
  tiles['1,0'] = { ...structuredClone(start), id: 'L003', name: 'Dagger-side clearing', edges: { W: true } };
  Object.assign(g.hero, { x: mode === 'distant' ? 1 : 0, y: 0 });
  if (mode === 'downed') g.hp = 0;
  Object.assign(g.lyra, { x: 0, y: 0, quickDrawUsed: true });
  start.enemies.push(Object.assign(encounterEnemy320('E001'), { name: 'Backstab target', hp: 40, max: 40, armor: 0 }));
  g.round = 2;
  g.activeHero = h;
  render();
}

function outcome(game = g) {
  const turn = typeof ascRoomTurn33618 !== 'undefined' && ascRoomTurn33618.state();
  const slots = game.equipped.Lyra;
  return {
    main: slots.Weapon, offhand: slots.Offhand, carried: game.inventory.Lyra.filter(row => row.id === 'EQ038').reduce((total, row) => total + row.qty, 0),
    hp: game.tiles['0,0'].enemies[0]?.hp, actions: turn?.turnHero === 'Lyra' ? turn.actions.Lyra : game.lyra.actions,
    allyX: game.hero.x, allyHP: game.hp,
    discard: game.lyraDiscard.filter(card => card.id === 'H002-001').map(card => card.uid),
  };
}

async function join(page, code, hero) {
  await page.evaluate(({ code, hero }) => { lobbySetMultiplayerControls('remote', code, hero); mpConnect(); }, { code, hero });
  await page.waitForFunction(() => mpJoinReady && mpConnected() && ascendancePartyLobby32759().players.some(player => player.hero === mpRole));
}

const cases = {
  together: 'adds two damage with a living ally at the target',
  distant: 'adds no damage with a distant ally',
  carried: 'adds no damage while carried',
  offhand: 'adds two damage from Lyra’s Offhand',
  downed: 'adds no damage with a Downed Hero at the target',
};
for (const online of [false, true]) for (const [mode, effect] of Object.entries(cases)) {
  test(`EQ038 Steel Dagger ${effect} on Basic Attack and Quick Strike in ${online ? 'two clients' : 'solo'}`, async ({ browser }, info) => {
    test.setTimeout(75000);
    const contexts = await Promise.all(Array.from({ length: online ? 2 : 1 }, () => browser.newContext()));
    const [actor, peer] = await Promise.all(contexts.map(context => context.newPage()));
    const pages = [actor, peer].filter(Boolean), frames = [], errors = [];
    try {
      actor.on('dialog', dialog => dialog.type() === 'prompt' ? dialog.accept('1') : dialog.dismiss());
      actor.on('websocket', socket => {
        for (const [event, direction] of [['framesent','sent'], ['framereceived','received']]) {
          socket.on(event, ({ payload }) => {
            const message = JSON.parse(String(payload));
            if (/^(COMBAT|TURN|HERO)_/.test(message.type)) frames.push({ direction, ...message });
          });
        }
      });
      for (const page of pages) {
        page.on('pageerror', error => errors.push(error.message));
        await page.goto('/', { waitUntil: 'domcontentloaded' });
        await page.waitForFunction(() => window.ascEnemyRuntime1074?.ready() && window.ascRoomTurn33618);
      }
      if (peer) {
        const code = `STEELDAGGER${randomUUID()}`;
        await actor.evaluate(({ code, source, mode }) => {
          const before = init;
          init = function () { const result = before.apply(this, arguments); (0, eval)(`(${source})`)(mode); return result; };
          init('Q003', ['Lyra', 'Aldric']);
          lobbySetMultiplayerControls('remote', code, 'Lyra');
          mpFreshNewGame32529 = true;
          mpConnect();
        }, { code, source: prepareDagger.toString(), mode });
        await actor.waitForFunction(() => mpJoinReady && mpConnected());
        await join(peer, code, 'Aldric');
        for (const page of pages) await page.evaluate(() => mpSend('LOBBY_READY', { ready: true }));
        await expect.poll(() => actor.evaluate(() => ascendancePartyLobby32759().players.filter(player => player.ready).length)).toBe(2);
        await actor.evaluate(() => partyStart32716());
        for (const page of pages) await page.waitForFunction(() => document.body.dataset.ascAdventureActive === '1' && ascRoomTurn33618.state()?.phase === 'Hero Phase');
        await actor.evaluate(() => ascRoomTurn33618.claim());
        await actor.waitForFunction(() => ascRoomTurn33618.state()?.turnHero === 'Lyra');
      } else {
        await actor.evaluate(({ mode, source }) => {
          init('Q003', ['Lyra', 'Aldric']);
          lobbySetMultiplayerControls('local', 'STEELDAGGER', 'Lyra');
          lobbyClose();
          (0, eval)(`(${source})`)(mode);
        }, { mode, source: prepareDagger.toString() });
      }
      const match = async expected => {
        for (const page of pages) await expect.poll(() => page.evaluate(outcome), { timeout: 8000 }).toMatchObject(expected);
      };
      const ally = { allyX: mode === 'distant' ? 1 : 0, ...(mode === 'downed' ? { allyHP: 0 } : {}) };
      const gear = { main: ['carried','offhand'].includes(mode) ? 'EQ037' : 'EQ038',
        offhand: mode === 'offhand' ? 'EQ038' : null, carried: mode === 'carried' ? 1 : 0 };
      const base = await actor.evaluate(() => heroAttackValueFor('Lyra'));
      const cardUid = await actor.evaluate(() => g.lyraHand.find(card => card.id === 'H002-001').uid);
      const extra = ['together', 'offhand'].includes(mode) ? 2 : 0;
      await match({ ...ally, ...gear, hp: 40, actions: 3, discard: [] });
      if (mode !== 'downed') expect((await actor.evaluate(outcome)).allyHP).toBeGreaterThan(0);
      await actor.locator('#attack').click();
      await match({ ...ally, ...gear, hp: 40 - base - extra, actions: 2, discard: [] });
      await actor.locator('#lyraHand').getByRole('button', { name: /^Quick Strike/ }).first().click();
      const final = { ...ally, ...gear, hp: 40 - 2 * (base + extra), actions: 1, discard: [cardUid] };
      await match(final);
      if (peer) {
        const committed = () => frames.filter(frame => frame.type === 'COMBAT_COMMAND' && frame.direction === 'sent' &&
          frames.some(reply => reply.type === 'COMBAT_COMMAND_ACK' && reply.data.id === frame.data.id && reply.data.applied?.length));
        await expect.poll(() => committed().length).toBe(2);
        const command = committed()[1].data;
        await actor.evaluate(command => mpSend('COMBAT_COMMAND', command), command);
        await expect.poll(() => frames.some(reply => reply.type === 'COMBAT_COMMAND_ACK' &&
          reply.data.id === command.id && reply.data.duplicate)).toBe(true);
        await match(final);
      }
      expect(errors).toEqual([]);
    } finally {
      await info.attach('steel-dagger-attack-evidence', {
        body: JSON.stringify({ frames, errors, state: await Promise.all(pages.map(page => page.evaluate(outcome).catch(error => String(error)))) }),
        contentType: 'application/json',
      });
      await Promise.all(contexts.map(context => context.close()));
    }
  });
}

function prepareArmoredTarget() {
  const stock = g.equipmentDecks.Uncommon;
  const index = stock.indexOf('EQ038');
  if (index < 0) throw Error('Steel Dagger missing from the actual Uncommon Deck.');
  stock.splice(index, 1);
  g.equipped.Elara = { Weapon: 'EQ038', Armor: null, Shield: null, Offhand: null, Accessory: [] };
  const elara = runtimeHeroState('Elara');
  const card = [...elara.hand, ...elara.deck].find(card => card.id === 'H003-001');
  if (!card?.uid) throw Error('Radiant Strike missing from Elara’s Hero Deck.');
  if (!elara.hand.includes(card)) {
    elara.deck = elara.deck.filter(entry => entry !== card);
    elara.deck.unshift(elara.hand.pop());
    elara.hand.unshift(card);
  }
  Object.assign(g.hero, { x: 0, y: 0 });
  Object.assign(elara, { x: 0, y: 0 });
  Object.assign(g.tiles['0,0'], { traits: [], visited: true, enc: false, special: 'None.', ongoing: 'None.',
    enemies: [Object.assign(encounterEnemy320('E001'), { name: 'Armored Backstab target', hp: 40, max: 40, armor: 9 })] });
  g.activeHero = 'Elara';
  render();
}

for (const online of [false, true]) test(`EQ038 Steel Dagger supplies two Damage when Armor absorbs Radiant Strike’s base damage in ${online ? 'two clients' : 'solo'}`, async ({ browser }, info) => {
  test.setTimeout(75000);
  const contexts = await Promise.all(Array.from({ length: online ? 2 : 1 }, () => browser.newContext()));
  const [actor, peer] = await Promise.all(contexts.map(context => context.newPage()));
  const pages = [actor, peer].filter(Boolean), hits = [];
  try {
    actor.on('dialog', dialog => dialog.type() === 'prompt' ? dialog.accept('1') : dialog.dismiss());
    actor.on('websocket', socket => socket.on('framesent', ({ payload }) => {
      const message = JSON.parse(String(payload));
      if (message.type === 'COMBAT_COMMAND') hits.push(...(message.data.enemyEvents1074 || []));
    }));
    for (const page of pages) {
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => window.ascEnemyRuntime1074?.ready() && window.ascRoomTurn33618);
    }
    if (peer) {
      const code = `DAGGERARMOR${randomUUID()}`;
      await actor.evaluate(({ code, source }) => {
        const before = init;
        init = function () { const result = before.apply(this, arguments); (0, eval)(`(${source})`)(); return result; };
        init('Q003', ['Elara', 'Aldric']);
        lobbySetMultiplayerControls('remote', code, 'Elara');
        mpFreshNewGame32529 = true;
        mpConnect();
      }, { code, source: prepareArmoredTarget.toString() });
      await actor.waitForFunction(() => mpJoinReady && mpConnected());
      await join(peer, code, 'Aldric');
      for (const page of pages) await page.evaluate(() => mpSend('LOBBY_READY', { ready: true }));
      await expect.poll(() => actor.evaluate(() => ascendancePartyLobby32759().players.filter(player => player.ready).length)).toBe(2);
      await actor.evaluate(() => partyStart32716());
      for (const page of pages) await page.waitForFunction(() => document.body.dataset.ascAdventureActive === '1' && ascRoomTurn33618.state()?.phase === 'Hero Phase');
      await actor.evaluate(() => ascRoomTurn33618.claim());
      await actor.waitForFunction(() => ascRoomTurn33618.state()?.turnHero === 'Elara');
    } else {
      await actor.evaluate(source => {
        init('Q003', ['Elara', 'Aldric']);
        lobbySetMultiplayerControls('local', 'DAGGERARMOR', 'Elara');
        lobbyClose();
        (0, eval)(`(${source})`)();
      }, prepareArmoredTarget.toString());
    }
    await expect.poll(() => actor.evaluate(() => effArmor(g.tiles['0,0'].enemies[0]) - heroAttackValueFor('Elara'))).toBeGreaterThan(0);
    const card = await actor.evaluate(() => runtimeHeroState('Elara').hand.find(card => card.id === 'H003-001').uid);
    await actor.locator('#runtimeHeroHand').getByRole('button', { name: /^Radiant Strike/ }).first().click();
    for (const page of pages) await expect.poll(() => page.evaluate(() => ({
      hp: g.tiles['0,0'].enemies[0]?.hp,
      actions: runtimeHeroState('Elara').actions,
      played: runtimeHeroState('Elara').discard.map(card => card.uid),
    }))).toEqual({ hp: 38, actions: 2, played: [card] });
    if (peer) expect(hits.filter(event => event.attack?.equipmentCard1061 === 'H003-001')).toEqual([
      expect.objectContaining({ incoming: 0, afterDamage: 2 }),
    ]);
  } finally {
    await info.attach('steel-dagger-zero-base-evidence', { body: JSON.stringify(hits), contentType: 'application/json' });
    await Promise.all(contexts.map(context => context.close()));
  }
});
