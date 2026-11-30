'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const rules = require('../public/location-quest-rules-33627.js');
const statuses = require('../public/status-rules-33627.js');

function fixture({hero = 'Garruk', level = 7, health = 6, conditions = [], elaraLevel, apart = false, furyUsed = false} = {}) {
 const unit = {hp: health, maxHp: 12, x: 0, y: 0, conditions: [...conditions], statusActivation33627: {start: `${hero}:turn`}};
 const game = {
  round: 3, phase: 'Hero Phase', partyHeroes: [hero], heroRuntimeStates: {[hero]: unit},
  levels: {[hero]: level}, campaign: {instanceId32537: 'VENT-TEST', currentQuest: 'Q003', day: 1},
  tiles: {'0,0': {id: 'L000', enemies: []}, '1,0': {id: 'L033', enemies: []}},
  heroAbilityRuntime3362: {round: furyUsed ? {'Garruk::Fury Sustained': 3} : {}, quest: {}, buffs: {}},
 };
 if (elaraLevel) {
  game.partyHeroes.push('Elara');
  game.heroRuntimeStates.Elara = {hp: 10, maxHp: 10, x: apart ? 1 : 0, y: 0, conditions: []};
  game.levels.Elara = elaraLevel;
 }
 return {game, unit};
}

const reveal = (game, hero = 'Garruk') => rules.lavaVentRevealDamage(game, hero, '1,0');

test('Lava Vent Fire protection precedes first damage reduction, and only actual damage grants Greater Bloodrage', () => {
 for (const sample of [
  {conditions: ['Fireproof'], hp: 6, damage: 0, fury: undefined, bloodrage: undefined},
  {conditions: ['Barrier'], hp: 6, damage: 0, fury: undefined, bloodrage: undefined},
  {conditions: [], hp: 6, damage: 0, fury: 3, bloodrage: undefined},
  {conditions: [], furyUsed: true, hp: 5, damage: 1, fury: 3, bloodrage: 3},
 ]) {
  const {game, unit} = fixture(sample);
  const receipt = reveal(game);
  assert.equal(receipt.damage, sample.damage);
  assert.equal(unit.hp, sample.hp);
  assert.equal(game.heroAbilityRuntime3362.round['Garruk::Fury Sustained'], sample.fury);
  assert.equal(game.heroAbilityRuntime3362.buffs['Garruk::Bloodrage'], sample.bloodrage);
  const after = structuredClone(game);
  assert.deepEqual(reveal(game), receipt);
  assert.deepEqual(game, after);
 }
});

test('lethal Lava Vent is deferred for Garruk’s own Unbreakable Rage, with no damage or Bloodrage on acceptance', () => {
 const {game, unit} = fixture({health: 1, level: 12, furyUsed: true});
 const receipt = reveal(game), choice = rules.lavaVentChoice(game);
 assert.equal(unit.hp, 1);
 assert.equal(choice.hero, 'Garruk');
 assert.equal(choice.ability, 'Unbreakable Rage');
 assert.equal(rules.resolveLavaVentChoice(game, 'Elara', choice.id, 'use'), null);
 assert.equal(rules.resolveLavaVentChoice(game, 'Garruk', choice.id, 'unoffered'), null);
 const accepted = rules.resolveLavaVentChoice(game, 'Garruk', choice.id, 'use');
 assert.equal(accepted.id, receipt.id);
 assert.equal(accepted.savedBy, 'Unbreakable Rage');
 assert.equal(accepted.damage, 0);
 assert.equal(unit.hp, 1);
 assert.equal(unit.statusActivation33627.start, 'Garruk:turn');
 assert.equal(game.heroAbilityRuntime3362.quest['Garruk::Unbreakable Rage'], true);
 assert.equal(game.heroAbilityRuntime3362.buffs['Garruk::Bloodrage'], undefined);
 assert.equal(rules.resolveLavaVentChoice(game, 'Garruk', choice.id, 'use'), null);
});

test('co-located Elara can return another defeated Hero only once, using the restored choice', () => {
 const {game} = fixture({hero: 'Rowan', level: 1, health: 1, elaraLevel: 6});
 reveal(game, 'Rowan');
 const restored = JSON.parse(JSON.stringify(game));
 const choice = rules.lavaVentChoice(restored);
 assert.equal(choice.hero, 'Elara');
 assert.equal(choice.ability, 'Miracle');
 assert.equal(rules.resolveLavaVentChoice(restored, 'Rowan', choice.id, 'use'), null);
 assert.equal(rules.resolveLavaVentChoice(restored, 'Elara', choice.id + '-stale', 'use'), null);
 const resolved = rules.resolveLavaVentChoice(restored, 'Elara', choice.id, 'use');
 assert.equal(resolved.savedBy, 'Miracle');
 assert.equal(restored.heroRuntimeStates.Rowan.hp, 3);
 assert.equal(restored.heroRuntimeStates.Rowan.statusActivation33627.start, 'Rowan:turn');
 assert.equal(restored.heroAbilityRuntime3362.quest['Elara::Miracle'], true);
 assert.equal(rules.resolveLavaVentChoice(restored, 'Elara', choice.id, 'use'), null);

 const apart = fixture({hero: 'Rowan', level: 1, health: 1, elaraLevel: 6, apart: true});
 assert.equal(reveal(apart.game, 'Rowan').defeated, true);
 assert.equal(rules.lavaVentChoice(apart.game), null);
 assert.equal(apart.unit.hp, 0);
});

test('Miracle Weaver can prevent the defeat and clear only the offered harmful Condition', () => {
 const {game, unit} = fixture({hero: 'Rowan', level: 1, health: 1, elaraLevel: 15, conditions: ['Marked', 'Weakened', 'Inspired']});
 reveal(game, 'Rowan');
 const choice = rules.lavaVentChoice(game);
 assert.equal(choice.ability, 'Miracle Weaver');
 assert.deepEqual(choice.options.map(option => option.id), ['decline', 'use:Marked', 'use:Weakened']);
 const result = rules.resolveLavaVentChoice(game, 'Elara', choice.id, 'use:Marked');
 assert.equal(result.savedBy, 'Miracle Weaver');
 assert.equal(unit.hp, 2);
 assert.equal(statuses.has(unit, 'Marked'), false);
 assert.equal(statuses.has(unit, 'Weakened'), true);
 assert.equal(statuses.has(unit, 'Inspired'), true);
 assert.equal(game.campaign.levelRuntime3360.hero.Elara.used.miracleWeaver, true);
 assert.equal(game.heroAbilityRuntime3362.quest['Elara::Miracle'], undefined);
});
