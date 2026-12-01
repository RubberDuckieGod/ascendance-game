const {test, expect} = require('@playwright/test');
const {room} = require('./room-helpers.cjs');

async function openGame(page, selectTarget = '2') {
 page.on('dialog', dialog => dialog.type() === 'prompt' ? dialog.accept(selectTarget) : dialog.dismiss());
 await page.goto('/', {waitUntil: 'domcontentloaded'});
 await page.waitForFunction(() => window.ascStatus33627?.ready() && window.ascEnemyRuntime1074?.ready());
}

for (const id of ['LT001', 'LT002', 'LT003']) {
 test(`${id} recovery caps at the chosen Hero's maximum and unavailable recovery preserves the potion`, async ({page}) => {
  await openGame(page);
  const actual = await page.evaluate(async id => {
   init('Q003', ['Rowan', 'Lyra', 'Elara']);
   lobbySetMultiplayerControls('local', 'FULL-POTION-RECOVERY', 'Rowan');
   lobbyClose();
   g.activeHero = 'Rowan';
   const rules = ascStatusRules33627;
   const actor = rules.body(g, 'Rowan'), nearby = rules.body(g, 'Lyra'), far = rules.body(g, 'Elara');
   actor.hp = heroMaxHp('Rowan');
   nearby.hp = heroMaxHp('Lyra') - 1;
   far.hp = 1;
   far.x = 1;
   actor.actions = 3;
   g.inventory.Rowan = [{key: `loot:${id}`, kind: 'loot', id, qty: 2}];
   g.lootDiscard = ['LT015'];
   render();
   const read = () => ({hp: nearby.hp, maximum: heroMaxHp('Lyra'), actorHp: actor.hp, farHp: far.hp,
    actions: actor.actions, quantity: g.inventory.Rowan[0].qty, discard: [...g.lootDiscard]});
   const before = read();
   const use = await useConsumable('Rowan', `loot:${id}`);
   const recovered = read();
   const retry = await useConsumable('Rowan', `loot:${id}`);
   return {before, recovered, after: read(), target: use?.targetHero, denied: !!retry?.error};
  }, id);
  expect(actual.target).toBe('Lyra');
  expect(actual.recovered).toEqual({...actual.before, hp: actual.before.maximum, actions: 2, quantity: 1,
   discard: [...actual.before.discard, id]});
  expect(actual.denied).toBe(true);
  expect(actual.after).toEqual(actual.recovered);
 });
}

for (const {id, connected, damage, burning = false} of [
 {id: 'LT016', connected: true, damage: 2, burning: true},
 {id: 'LT019', connected: true, damage: 2},
 {id: 'LT020', connected: false, damage: 3},
]) {
 test(`${id} affects exactly the selected legal Enemy and preserves the next use with no legal target`, async ({page}) => {
  await openGame(page);
  const actual = await page.evaluate(async ({id, connected}) => {
   init('Q003', ['Elara']);
   lobbySetMultiplayerControls('local', 'FULL-THROWABLE-REACH', 'Elara');
   lobbyClose();
   g.activeHero = 'Elara';
   const actor = ascStatusRules33627.body(g, 'Elara');
   actor.actions = 3;
   g.inventory.Elara = [{key: `loot:${id}`, kind: 'loot', id, qty: 2}];
   g.lootDiscard = ['LT015'];
   const enemy = name => ({id: 'E001', type: 'E001', name, hp: 10, max: 10, armor: 99, conditions: []});
   const current = enemy('Original tile'), adjacent = enemy('Connected tile'), distant = enemy('Disconnected tile');
   const origin = g.tiles['0,0'];
   Object.assign(origin, {edges: {E: true}, enemies: [current]});
   g.tiles['1,0'] = {...structuredClone(origin), id: 'L001', name: 'Connected', edges: {W: true}, enemies: [adjacent]};
   g.tiles['0,1'] = {...structuredClone(origin), id: 'L002', name: 'Disconnected', edges: {N: true}, enemies: [distant]};
   render();
   const read = () => ({enemies: [current, adjacent, distant].map(target => ({hp: target.hp,
    burning: ascStatusRules33627.has(target, 'Burning')})), actions: actor.actions, quantity: g.inventory.Elara[0].qty,
    discard: [...g.lootDiscard]});
   await useConsumable('Elara', `loot:${id}`);
   const afterHit = read();
   origin.enemies = [];
   if (connected) origin.edges.E = false;
   actor.freeConsumable32526 = true;
   await useConsumable('Elara', `loot:${id}`);
   return {afterHit, denied: read(), waiver: actor.freeConsumable32526};
  }, {id, connected});
  const neutral = {hp: 10, burning: false};
  const enemies = [neutral, neutral, neutral];
  enemies[connected ? 1 : 0] = {hp: 10 - damage, burning};
  expect(actual.afterHit).toEqual({enemies, actions: 2, quantity: 1, discard: ['LT015', id]});
  expect(actual.denied).toEqual(actual.afterHit);
  expect(actual.waiver).toBe(true);
 });
}

test('room LT016, LT019 and LT020 commit physical discards with damage and the final Action', async ({browser}) => {
 test.setTimeout(90000);
 const game = await room(browser, () => {
  init('Q003', ['Aldric', 'Lyra']);
  const enemy = encounterEnemy320('E001');
  enemy.hp = enemy.max = 10;
  g.tiles['0,0'].enemies = [enemy];
  g.lootDiscard = ['LT015'];
  for (const id of ['LT016', 'LT019', 'LT020']) addInventoryItem('Aldric', id, 'loot', 1);
  return {game: g};
 });
 try {
  const [owner, peer] = game.pages;
  const read = async () => {
   const state = await game.game(), enemy = state.tiles['0,0'].enemies[0];
   return {turn: state.roomAuthority3300.turnHero, actions: state.actions, hp: enemy.hp,
    enemyId: enemy.roomEnemyId3301, discard: state.lootDiscard,
    stock: state.inventory.Aldric.map(row => row.id)};
  };
  const start = await read();
  const use = (page, id) => game.rpc(page, 'MECHANICS_COMMAND', 'DAMAGE_CONSUMABLE_1089',
   {itemKey: `loot:${id}`, enemyId: start.enemyId});
  expect((await use(peer, 'LT016')).type).toBe('MECHANICS_COMMAND_REJECTED');
  expect(await read()).toEqual(start);
  let state = start;
  for (const [id, damage] of [['LT016', 2], ['LT019', 2], ['LT020', 3]]) {
   const reply = await use(owner, id);
   expect(reply.data.result).toMatchObject({itemId: id, cost: 1, damage, killed: false});
   state = {...state, turn: id === 'LT020' ? null : 'Aldric', actions: state.actions - 1,
    hp: state.hp - damage, discard: [...state.discard, id], stock: state.stock.filter(card => card !== id)};
   expect(await read()).toEqual(state);
  }
  expect((await use(owner, 'LT020')).type).toBe('MECHANICS_COMMAND_REJECTED');
  expect(await read()).toEqual(state);
 } finally {
  await game.close();
 }
});

test('LT012 is spent only by a resolved Rest and recovery cannot exceed maximum Health', async ({page}) => {
 await openGame(page);
 const actual = await page.evaluate(async () => {
  init('Q003', ['Elara']);
  lobbySetMultiplayerControls('local', 'FULL-RATIONS-TIMING', 'Elara');
  lobbyClose();
  g.activeHero = 'Elara';
  const actor = ascStatusRules33627.body(g, 'Elara');
  actor.hp = heroMaxHp('Elara') - 1;
  actor.actions = 5;
  const origin = g.tiles['0,0'];
  origin.enemies = [{id: 'E001', type: 'E001', name: 'Nearby Raider', hp: 6, max: 6, conditions: []}];
  g.inventory.Elara = [{key: 'loot:LT012', kind: 'loot', id: 'LT012', qty: 2}];
  render();
  const read = () => ({hp: actor.hp, maximum: heroMaxHp('Elara'), actions: actor.actions, quantity: g.inventory.Elara[0].qty,
   discard: [...g.lootDiscard]});
  const before = read();
  const shortcut = await useConsumable('Elara', 'loot:LT012');
  const direct = read();
  origin.enemies = [];
  const rest = await restHero33621('Elara');
  const afterRest = read();
  const repeat = await restHero33621('Elara');
  return {before, shortcut, direct, rest, afterRest, repeat, afterRepeat: read()};
 });
 expect(actual.shortcut.error).toMatch(/Engaged/);
 expect(actual.direct).toEqual(actual.before);
 expect(actual.rest).toMatchObject({heal: 1, cost: 2, rations: true});
 expect(actual.afterRest).toEqual({...actual.before, hp: actual.before.maximum, actions: 3, quantity: 1, discard: ['LT012']});
 expect(actual.repeat.error).toBeTruthy();
 expect(actual.afterRepeat).toEqual(actual.afterRest);
});
