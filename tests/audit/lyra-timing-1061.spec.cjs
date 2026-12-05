const { test, expect } = require('@playwright/test');
const { randomUUID } = require('node:crypto');

async function open(page, choose = () => null) {
  const prompts = [];
  page.on('dialog', dialog => {
    prompts.push(dialog.message());
    const answer = dialog.type() === 'prompt' ? choose(dialog.message()) : null;
    return answer == null ? dialog.dismiss() : dialog.accept(answer);
  });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.ascEnemyRuntime1074?.ready());
  return prompts;
}

function seedLyra({ cardId, prevented, distant = false, openingHand = false, thickHide = false }) {
  const origin = g.tiles['0,0'];
  Object.assign(origin, { special: 'None.', ongoing: 'None.', traits: [], enemies: [],
    edges: { N: false, S: false, E: true, W: false }, visited: true, enc: false });
  const enemy = encounterEnemy320(thickHide ? 'E024' : 'E001');
  Object.assign(enemy, { name: 'Lyra timing attacker', attack: 0, range: distant ? 1 : 0, move: 0,
    hp: 20, max: 20, armor: 0, conditions: [] });
  if (distant) g.tiles['1,0'] = { ...structuredClone(origin), id: 'L001', name: 'Connected target',
    enemies: [enemy], edges: { N: false, S: false, E: false, W: true } };
  else origin.enemies.push(enemy);
  const card = LYRA_CARDS.find(card => card.id === cardId);
  const source = LYRA_CARDS.filter(card => !['H002-009', 'H002-010'].includes(card.id));
  Object.assign(g.lyra, { x: 0, y: 0, hp: 8, actions: 3, conditions: prevented ? ['Protected'] : [], stealth: false });
  g.lyraHand = [{ ...card, uid: 'reaction-card' }, { ...source[0], uid: 'original-hand' }];
  g.lyraDeck = [{ ...source[1], uid: 'draw-a' }, { ...source[2], uid: 'draw-b' }, { ...source[3], uid: 'left-in-deck' }];
  g.lyraDiscard = [];
  if (openingHand) {
    g.lyraHand.push(...source.slice(4, 7).map((card, index) => ({ ...card, uid: `opening-${index}` })));
    g.lyraDeck.unshift(...source.slice(7, 9).map((card, index) => ({ ...card, uid: `turn-draw-${index}` })));
  }
  g.equipped.Lyra = { Weapon: null, Armor: null, Shield: null, Offhand: null, Accessory: [] };
  if (g.partyHeroes.includes('Aldric')) {
    g.tiles['1,0'] ??= { ...structuredClone(origin), id: 'L001', name: 'Aldric’s Location', enemies: [],
      edges: { N: false, S: false, E: false, W: true } };
    g.hero.x = 1;
    g.hero.y = 0;
  }
  if (openingHand && prevented) {
    Object.assign(g.equipped.Lyra, { Armor: 'EQ086', Shield: 'EQ078' });
    g.lyra.conditions.push('Guarded', 'Barrier');
  }
  render();
}

function lyraState() {
  const target = Object.values(g.tiles).flatMap(tile => tile.enemies || []).find(enemy => enemy.name === 'Lyra timing attacker');
  return { hp: g.lyra.hp, actions: g.lyra.actions, stealth: g.lyra.stealth, conditions: g.lyra.conditions,
    hand: g.lyraHand.map(card => card.uid), deck: g.lyraDeck.map(card => card.uid), discard: g.lyraDiscard.map(card => card.uid),
    enemyHp: target?.hp, enemyConditions: target?.conditions, damageAtCounter: window.damageAtLyraCounter };
}

async function soloAttack(page, fixture) {
  await page.evaluate(async ({ fixture, source }) => {
    init('Q003', ['Lyra']);
    lobbyClose();
    g.round = 2;
    g.phase = 'Enemy Phase';
    (0, eval)(`(${source})`)(fixture);
    const enemy = g.tiles[fixture.distant ? '1,0' : '0,0'].enemies[0];
    const random = Math.random;
    const attack = window.lyraAttackEnemy;
    window.lyraAttackEnemy = function (enemy, label, ...args) {
      if (label === 'Uncanny Reflexes counterattack') window.damageAtLyraCounter = 8 - g.lyra.hp;
      return attack.call(this, enemy, label, ...args);
    };
    Math.random = () => 0;
    try { await ascEnemyRuntime1074.resolveAttack(enemy, { id: 'Lyra', name: 'Lyra', x: 0, y: 0 }, { attackBonus: -10 }); }
    finally { Math.random = random; window.lyraAttackEnemy = attack; }
  }, { fixture, source: seedLyra.toString() });
  return page.evaluate(lyraState);
}

for (const scenario of [
  { name: 'nonzero damage never offers Feint', prevented: false, select: () => '2', hand: ['reaction-card', 'original-hand'], discard: [], action: 3, hp: 7 },
  { name: 'zero damage may Expose the attacker', prevented: true, select: () => '2', hand: ['original-hand'], discard: ['reaction-card'], action: 2, hp: 8 },
  { name: 'draws both exact cards then discards the chosen new card', prevented: true, select: prompt => prompt.startsWith('Feint: choose a card to discard') ? '3' : '1', hand: ['original-hand', 'draw-a'], discard: ['draw-b', 'reaction-card'], action: 2, hp: 8 },
  { name: 'canceling the discard preserves all card zones and the Action', prevented: true, select: prompt => prompt.startsWith('Feint: choose a card to discard') ? null : '1', hand: ['reaction-card', 'original-hand'], discard: [], action: 3, hp: 8 },
]) test(`H002-009 Feint ${scenario.name}`, async ({ page }) => {
  const prompts = await open(page, scenario.select);
  const actual = await soloAttack(page, { cardId: 'H002-009', prevented: scenario.prevented });
  expect(actual).toMatchObject({ hp: scenario.hp, actions: scenario.action, hand: scenario.hand, discard: scenario.discard, conditions: [] });
  expect(actual.deck).toEqual(scenario.discard.includes('draw-b') ? ['left-in-deck'] : ['draw-a', 'draw-b', 'left-in-deck']);
  expect(actual.enemyConditions).toEqual(scenario.discard.length === 1 ? ['Exposed'] : []);
  expect(prompts.some(prompt => prompt.includes('Feint'))).toBe(scenario.prevented);
});

for (const scenario of [
  { name: 'declares Stealth before damage', answer: '1', stealth: true, counter: false },
  { name: 'makes the legal basic counterAttack after damage', answer: '2', stealth: false, counter: true },
  { name: 'does not hit an illegal counterAttack target', answer: '2', stealth: false, counter: false, distant: true },
  { name: 'canceling the declaration preserves the Action and card', answer: null, stealth: false, counter: false },
]) test(`H002-010 Uncanny Reflexes ${scenario.name}`, async ({ page }) => {
  const prompts = await open(page, () => scenario.answer);
  const actual = await soloAttack(page, { cardId: 'H002-010', distant: scenario.distant });
  expect(prompts.join('\n')).toMatch(/declares an Attack against Lyra[\s\S]*Uncanny Reflexes/);
  expect(actual).toMatchObject({ hp: 7, stealth: scenario.stealth, actions: scenario.answer ? 2 : 3,
    discard: scenario.answer ? ['reaction-card'] : [] });
  if (scenario.counter) {
    expect(actual.enemyHp).toBeLessThan(20);
    expect(actual.damageAtCounter).toBe(1);
  } else expect(actual.enemyHp).toBe(20);
});

for (const scenario of [
  { cardId: 'H002-009', name: 'Feint', prevented: true, stage: 'feint', finalStage: 'feint-discard' },
  { cardId: 'H002-009', name: 'Feint cancellation', prevented: true, stage: 'feint', finalStage: 'feint-discard', cancelDiscard: true },
  { cardId: 'H002-010', name: 'Uncanny Reflexes', prevented: false, stage: 'declare' },
  { cardId: 'H002-010', name: 'Uncanny Reflexes replays Thick Hide', prevented: false, stage: 'declare', thickHide: true },
]) test(`${scenario.cardId} ${scenario.name} is chosen by Lyra while Aldric resolves the room Attack`, async ({ browser }, info) => {
  test.setTimeout(120000);
  const contexts = await Promise.all([browser.newContext(), browser.newContext()]);
  const [worker, owner] = await Promise.all(contexts.map(context => context.newPage()));
  const offers = [], strikes = [], submissions = [];
  const room = `LYRA-${randomUUID()}`;
  try {
    for (const [page, recipient] of [[worker, 'Aldric'], [owner, 'Lyra']]) {
      page.on('websocket', socket => {
        socket.on('framereceived', ({ payload }) => {
          const message = JSON.parse(String(payload));
          if (message.type === 'ENEMY_CHOICE_OFFER1074' && message.data.lyraStage) offers.push({ recipient, ...message.data });
          if (message.type === 'ENEMY_CHOICE_RESULT1074' && message.data.strike) strikes.push({ recipient, ...message.data.strike });
        });
        if(scenario.thickHide)socket.on('framesent', ({ payload }) => {
          const message=JSON.parse(String(payload));
          if(message.type==='ENEMY_CHOICE_REQUEST1074'&&message.data.lyraStage==='settle-counter')submissions.push(message.data.strike);
        });
      });
    }
    await Promise.all([open(worker), open(owner, prompt => {
      if (prompt.startsWith('Feint: choose a card to discard')) return scenario.cancelDiscard ? null : '8';
      return scenario.prevented ? '1' : '2';
    })]);
    await worker.evaluate(({ room, scenario, source }) => {
      const previous = init;
      init = function () {
        const result = previous.apply(this, arguments);
        (0, eval)(`(${source})`)({ ...scenario, openingHand: true });
        return result;
      };
      init('Q003', ['Aldric', 'Lyra']);
      lobbySetMultiplayerControls('remote', room, 'Aldric');
      mpFreshNewGame32529 = true;
      mpConnect();
    }, { room, scenario, source: seedLyra.toString() });
    await worker.waitForFunction(() => mpJoinReady && mpSocket?.readyState === WebSocket.OPEN);
    await owner.evaluate(room => {
      lobbySetMultiplayerControls('remote', room, 'Lyra');
      mpConnect();
    }, room);
    await owner.waitForFunction(() => mpJoinReady && mpSocket?.readyState === WebSocket.OPEN);
    for (const page of [worker, owner]) await page.evaluate(() => mpSend('LOBBY_READY', { ready: true }));
    await expect.poll(() => worker.evaluate(() => ascendancePartyLobby32759().players.filter(player => player.ready).length)).toBe(2);
    await worker.evaluate(() => partyStart32716());
    for (const page of [worker, owner]) await page.waitForFunction(() => document.body.dataset.ascAdventureActive === '1');
    await owner.evaluate(() => ascRoomTurn33618.claim());
    await owner.waitForFunction(() => ascRoomTurn33618.state()?.turnHero === 'Lyra');
    await owner.evaluate(() => ascRoomTurn33618.end());
    await worker.evaluate(() => ascRoomTurn33618.claim());
    await worker.waitForFunction(() => ascRoomTurn33618.state()?.turnHero === 'Aldric');
    await worker.evaluate(() => ascRoomTurn33618.end());
    await expect.poll(() => offers.map(offer => offer.lyraStage), { timeout: 25000 }).toEqual(scenario.finalStage ? [scenario.stage, scenario.finalStage] : [scenario.stage]);
    for (const offer of offers) expect(offer).toMatchObject({ hero: 'Lyra', recipient: 'Lyra', responderRole: 'Lyra', resolverRole: 'Aldric' });
    for (const page of [worker, owner]) await page.waitForFunction(() => g.round === 2 && g.phase === 'Hero Phase');
    const committed = await worker.evaluate(lyraState);
    expect(await owner.evaluate(lyraState)).toEqual(committed);
    if (scenario.cancelDiscard) {
      expect(committed).toMatchObject({ hp: 8, enemyHp: 20, deck: ['draw-a', 'draw-b', 'left-in-deck'], discard: [] });
      expect(committed.hand).toContain('reaction-card');
    } else {
      expect(committed.discard).toContain('reaction-card');
      expect(committed.hand).not.toContain('reaction-card');
    }
    if (scenario.prevented && !scenario.cancelDiscard) {
      expect(committed).toMatchObject({ hp: 8, enemyHp: 20, deck: ['left-in-deck'], discard: ['draw-b', 'reaction-card'] });
      expect(committed.hand).toContain('draw-a');
    } else if (!scenario.prevented) {
      expect(committed.enemyHp).toBeLessThan(20);
      expect(strikes).toEqual([expect.objectContaining({recipient:'Aldric',hero:'Lyra',cardUid:'reaction-card',
        beforeHp:20,afterHp:committed.enemyHp,damage:20-committed.enemyHp})]);
      expect(strikes[0].sourceEnemyId).toBe(strikes[0].targetId);
      if(scenario.thickHide){
        expect(submissions).toHaveLength(1);
        expect(strikes[0].damage).toBe(submissions[0].incoming-1);
      }
    } else expect(strikes).toEqual([]);
    await info.attach('room-reaction', { body: JSON.stringify({ offers, strikes, submissions, committed }), contentType: 'application/json' });
  } finally {
    await Promise.all(contexts.map(context => context.close()));
  }
});
