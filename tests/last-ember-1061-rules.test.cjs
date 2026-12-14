'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const read = name => fs.readFileSync(path.join(__dirname, '..', 'public', name), 'utf8');

function setup({ hp = 8, maximum = 12 } = {}) {
  const game = {
    round: 3,
    phase: 'Hero Phase',
    hp,
    maxHp: maximum,
    actions: 3,
    conditions: [],
    hero: { x: 0, y: 0 },
    lyra: { hp: 8, maxHp: 8, actions: 3, conditions: [], x: 0, y: 0 },
    partyHeroes: ['Aldric', 'Lyra'],
    equipped: { Aldric: { Weapon: 'EQ119' }, Lyra: {} },
    campaign: { currentQuest: 'Q003', activeEvent: 'WE001', instanceId32537: 'eq119-witness' },
    activeEncounter320: { token: 'first-physical-encounter' },
  };
  const world = vm.createContext({
    g: game,
    console: { warn() {}, info() {} },
    document: { readyState: 'complete', documentElement: { dataset: {} }, querySelector() {} },
    setTimeout() {},
    log() {},
    heroDisplayName: hero => hero,
    heroCurrentHp: () => game.hp,
    heroMaxHp: () => game.maxHp,
    heroHasEquipped: (hero, id) => game.equipped[hero]?.Weapon === id,
  });
  world.window = world;
  vm.runInContext(read('status-reference-33628.js'), world, { filename: 'status-reference-33628.js' });
  vm.runInContext(read('mechanics-rules-33621.js'), world, { filename: 'mechanics-rules-33621.js' });
  vm.runInContext(read('status-rules-33627.js'), world, { filename: 'status-rules-33627.js' });
  const status = world.ascStatusRules33627;
  world.damageHeroBy = (_, amount) => status.damage(game, amount, { game, hero: 'Aldric' });
  world.damageHero = (_, amount) => { game.hp = Math.max(0, game.hp - amount); };
  world.runtimeHeroAttackEnemy = (_, _card, _target, bonus, ignore) => ({ bonus, ignore });
  vm.runInContext(read('equipment-autohit-33613.js'), world, { filename: 'equipment-autohit-33613.js' });
  const start = (hero, token) => status.heroStart(game, hero, { token });
  const end = (hero, token) => status.heroEnd(game, hero, { token });
  const attack = () => world.runtimeHeroAttackEnemy('Aldric', { id: 'H001-001' }, { en: { hp: 30 } });
  const trigger = (amount = 2) => world.damageHeroBy('Aldric', amount, 'fixture damage');
  return { game, world, status, start, end, attack, trigger, legacy: amount => world.damageHero({ id: 'Aldric' }, amount) };
}

test('EQ119 arms from real nonlethal loss to half and applies +3 once', () => {
  const { game, start, attack, trigger, legacy } = setup();
  start('Aldric', 'wearer-R3-first');
  trigger();
  assert.equal(game.hp, 6);
  assert.deepEqual(attack(), { bonus: 3, ignore: 1 });
  legacy(1);
  assert.equal(game.hp, 5);
  assert.deepEqual(attack(), { bonus: 0, ignore: 1 });
});

test('EQ119 requires actual loss and a surviving wielder', () => {
  const { game, attack, trigger } = setup({ hp: 6 });
  game.conditions.push('Protected');
  trigger(1);
  assert.equal(game.hp, 6);
  assert.deepEqual(attack(), { bonus: 0, ignore: 1 });
  trigger(6);
  assert.equal(game.hp, 0);
  assert.equal(game.equipmentAutoHit33613?.lastEmber?.Aldric, undefined);
});

test('EQ119 remains armed through another Hero’s End and the wearer’s triggering turn End', () => {
  const { start, end, attack, trigger } = setup();
  start('Aldric', 'wearer-R3-first');
  trigger();
  end('Aldric', 'wearer-R3-first');
  start('Lyra', 'ally-R3');
  end('Lyra', 'ally-R3');
  assert.deepEqual(attack(), { bonus: 3, ignore: 1 });
});

test('EQ119 expires at the wearer’s next actual turn End before a later same-Round Reaction Attack', () => {
  const { game, start, end, attack, trigger } = setup();
  start('Aldric', 'wearer-R3');
  end('Aldric', 'wearer-R3');
  game.phase = 'World Phase';
  trigger();
  game.round = 4;
  game.phase = 'Hero Phase';
  start('Aldric', 'wearer-R4');
  end('Aldric', 'wearer-R4');
  game.phase = 'World Phase';
  assert.deepEqual(attack(), { bonus: 0, ignore: 1 });
});

test('EQ119 expires at the wearer’s next actual extra turn End in the same Round', () => {
  const { start, end, attack, trigger } = setup();
  start('Aldric', 'wearer-R3-first');
  trigger();
  end('Aldric', 'wearer-R3-first');
  start('Aldric', 'wearer-R3-extra');
  end('Aldric', 'wearer-R3-extra');
  assert.deepEqual(attack(), { bonus: 0, ignore: 1 });
});

test('EQ119 can arm independently in two different Encounters without a Round reset', () => {
  const { game, attack, trigger } = setup();
  trigger();
  assert.equal(attack().bonus, 3);
  game.activeEncounter320.token = 'second-physical-encounter';
  game.round = 4;
  trigger(1);
  assert.equal(attack().bonus, 3);
});

test('EQ119 arms from shared canonical Hero damage even without a browser damage wrapper', () => {
  const { game, status, attack } = setup();
  assert.equal(status.heroDamage(game, 'Aldric', 2), 2);
  assert.equal(game.hp, 6);
  assert.equal(attack().bonus, 3);
});

test('EQ119 preserves the legacy direct Health-loss fallback', () => {
  const { game, legacy, attack } = setup();
  legacy(2);
  assert.equal(game.hp, 6);
  assert.equal(attack().bonus, 3);
});

test('EQ119 waits for a lethal damage choice and arms only after actual survival loss', () => {
  const { game, status, attack } = setup({ hp: 2 });
  let decision;
  const deferDefeat = (_, resolve) => { decision = resolve; return true; };
  status.heroDamage(game, 'Aldric', 2, { deferDefeat }, damage => status.damage(game, damage));
  assert.equal(game.hp, 2);
  assert.equal(attack().bonus, 0);
  assert.equal(decision(() => true), 1);
  assert.equal(game.hp, 1);
  assert.equal(attack().bonus, 3);
});

test('EQ119 can arm from a genuine Burning tick on the triggering turn End', () => {
  const { game, start, end, attack } = setup({ hp: 7 });
  start('Aldric', 'wearer-R3-first');
  game.conditions.push('Burning');
  end('Aldric', 'wearer-R3-first');
  assert.equal(game.hp, 6);
  assert.equal(attack().bonus, 3);
});

test('EQ119 preserves an unexpired old-save charge and retires the old encounter Boolean', () => {
  const { game, start, end, trigger, attack } = setup({ hp: 6 });
  game.equipmentAutoHit33613 = { lastRound: 3, encounterUsed: { 'Aldric:EQ119:LastEmber': true }, roundUsed: {},
    movedRound: {}, lastEmber: { Aldric: { expiresRound: 4 } } };
  game.round = 4;
  start('Aldric', 'wearer-R4');
  assert.equal(attack().bonus, 3);
  trigger(1);
  assert.equal(attack().bonus, 0);
  end('Aldric', 'wearer-R4');
  game.activeEncounter320.token = 'second-physical-encounter';
  trigger(1);
  assert.equal(attack().bonus, 3);
});

test('EQ119 shared committed Basic uses the same charge while a preview leaves it pending', () => {
  const { game, world, status } = setup();
  const noop = () => 0;
  world.ascHeroStats33628 = { get: () => ({ attack: 3 }) };
  world.ascWhetstone1061 = { bonus: noop };
  world.ascEnemyWorld1074 = {
    takeVanguard: noop,
    starterAttackBonuses: () => [],
    recordStarterAttackBonuses() {},
    takeSkirmishShot: noop,
    takeHexFocus: noop,
    bloodFrenzy: noop,
    takeMilitiaSpearBrace: noop,
    bannerAttackBonus: noop,
    recordBannerAttack() {},
  };
  vm.runInContext(read('enemy-hero-attack-v1074.js'), world, { filename: 'enemy-hero-attack-v1074.js' });
  const attacks = world.ascEnemyHeroAttack1074;
  const target = { key: '0,0' };
  status.heroDamage(game, 'Aldric', 2);
  assert.equal(attacks.preview(game, 'Aldric', target).breakdown.weapon, 3);
  assert.equal(attacks.resolve(game, 'Aldric', target).breakdown.weapon, 3);
  assert.equal(attacks.resolve(game, 'Aldric', target).breakdown.weapon, 0);
});
