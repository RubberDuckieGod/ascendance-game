const { test, expect } = require('@playwright/test');

function seedTargets() {
  const board = g.tiles['0,0'];
  const enemy = name => {
    const result = encounterEnemy320('E001');
    return Object.assign(result, { name, hp: 100, max: 100, armor: 0 });
  };
  g.equipped.Aldric = { Weapon: 'EQ001', Armor: null, Offhand: null, Accessory: [] };
  board.enemies = [enemy('First Goblin'), enemy('Second Goblin')];
  g.tiles['2,0'] = { ...board, name: 'Distant clearing', enemies: [enemy('Distant Goblin')] };
}

async function open(page, nativeDialogs) {
  page.on('dialog', dialog => { nativeDialogs.push(dialog.message()); return dialog.dismiss(); });
  await page.goto('/');
  await page.waitForFunction(() => window.ascGameChoice && window.ascEnemyRuntime1074);
}

const state = page => page.evaluate(() => ({
  actions: heroActionCount('Aldric'),
  health: g.tiles['0,0'].enemies.map(enemy => enemy.hp),
}));

async function selectSecond(page, attack) {
  await attack.click();
  const picker = page.getByRole('dialog', { name: 'Choose attack target' });
  await expect(picker.getByRole('button', { name: /^First Goblin/ })).toBeVisible();
  await expect(picker.getByRole('button', { name: /^Second Goblin/ })).toContainText('100 Health');
  await expect(picker.getByRole('button', { name: /Distant Goblin/ })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(picker).toBeHidden();
  expect(await state(page)).toEqual({ actions: 3, health: [100, 100] });
  await attack.click();
  await picker.getByRole('button', { name: /^Second Goblin/ }).click();
  await expect(picker).toBeHidden();
}

for (const phone of [false, true]) {
  test(`Clickable Basic Attack targets in ${phone ? 'phone layout' : 'solo desktop'}`, async ({ browser }) => {
    const nativeDialogs = [];
    const context = await browser.newContext(phone ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : {});
    try {
      const page = await context.newPage();
      await open(page, nativeDialogs);
      await page.evaluate(source => {
        init('Q003', ['Aldric']);
        (0, eval)(`(${source})`)();
        lobbySetMultiplayerControls('local', 'LOCAL-CLICKABLE', 'Aldric');
        lobbyClose();
        render();
      }, seedTargets.toString());
      const attack = page.locator(phone ? '#phoneCommands1074 [data-phone-command="attack"]' : '#attack');
      await selectSecond(page, attack);
      await expect.poll(() => state(page)).toMatchObject({ actions: 2, health: [100, expect.any(Number)] });
      expect((await state(page)).health[1]).toBeLessThan(100);
      expect(nativeDialogs).toEqual([]);
    } finally { await context.close(); }
  });
}

test('Clickable Basic Attack synchronizes only the selected target and rejects a stale choice', async ({ browser }) => {
  const nativeDialogs = [], room = `CLICKABLE-ATTACK-${Date.now()}`;
  const contexts = await Promise.all([browser.newContext(), browser.newContext()]);
  const [owner, peer] = await Promise.all(contexts.map(context => context.newPage()));
  try {
    await Promise.all([open(owner, nativeDialogs), open(peer, nativeDialogs)]);
    await owner.evaluate(({ room, source }) => {
      const start = init;
      init = function () {
        const value = start.apply(this, arguments);
        (0, eval)(`(${source})`)();
        return value;
      };
      init('Q003', ['Aldric']);
      lobbySetMultiplayerControls('remote', room, 'Aldric');
      mpFreshNewGame32529 = true;
      mpConnect();
    }, { room, source: seedTargets.toString() });
    await owner.waitForFunction(() => mpJoinReady && ascendancePartyLobby32759().players.some(player => player.hero === 'Aldric'));
    await peer.evaluate(room => { lobbySetMultiplayerControls('remote', room, 'Lyra'); mpConnect(); }, room);
    await peer.waitForFunction(() => mpJoinReady && ascendancePartyLobby32759().players.some(player => player.hero === 'Lyra'));
    for (const page of [owner, peer]) await page.evaluate(() => mpSend('LOBBY_READY', { ready: true }));
    await expect.poll(() => owner.evaluate(() => ascendancePartyLobby32759().players.filter(player => player.ready).length)).toBe(2);
    await owner.evaluate(() => partyStart32716());
    await owner.waitForFunction(() => document.body.dataset.ascAdventureActive === '1' && ascRoomTurn33618.state()?.phase === 'Hero Phase');
    await owner.evaluate(() => ascRoomTurn33618.claim());
    await owner.waitForFunction(() => ascRoomTurn33618.state()?.turnHero === 'Aldric');
    const attack = owner.locator('#attack');
    await selectSecond(owner, attack);
    await expect.poll(async () => (await state(peer)).health[1]).toBeLessThan(100);
    const after = await state(peer);
    expect(after.actions).toBe(2);
    expect(after.health[0]).toBe(100);
    await attack.click();
    const picker = owner.getByRole('dialog', { name: 'Choose attack target' });
    await expect(picker).toBeVisible();
    await owner.evaluate(() => ascRoomTurn33618.end());
    await owner.waitForFunction(() => ascRoomTurn33618.state()?.turnHero !== 'Aldric');
    await expect(picker).toBeHidden();
    expect(await state(peer)).toEqual(after);
    expect(nativeDialogs).toEqual([]);
  } finally { await Promise.allSettled(contexts.map(context => context.close())); }
});
