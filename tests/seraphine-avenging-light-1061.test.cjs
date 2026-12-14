'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const W = require('../public/enemy-world-v1074.js');
const S = require('../public/status-rules-33627.js');
const html = fs.readFileSync(path.join(__dirname, '../public/index.html'), 'utf8');
function source(name, next) {
 const start = html.indexOf(`function ${name}(`);
 const end = html.indexOf(`function ${next}(`, start + 1);
 assert.ok(start >= 0 && end > start, `Missing Seraphine runtime section: ${name}`);
 return html.slice(start, end);
}

function fixture() {
 const enemy = { name: 'Enemy', hp: 15, armor: 3, conditions: [] };
 const game = {
  round: 3, phase: 'Hero Phase', partyHeroes: ['Seraphine', 'Lyra', 'Aldric'],
  seraphine: { hp: 7, maxHp: 10, x: 0, y: 0, actions: 3 },
  lyra: { hp: 8, x: 1, y: 0 }, hero: { x: 2, y: 0 }, hp: 12,
 };
 const browser = {
  g: game, window: { ascEnemyWorld1074: W }, ascStatusRules33627: S,
  legacyHandAttacks1061: { Seraphine: new Set(['Avenging Light', 'Smite Evil']) },
  controlledHero: () => 'Seraphine', heroDefeated: () => false, busy: () => false,
  heroPos: hero => S.position(game, hero), isPartyHero: hero => game.partyHeroes.includes(hero),
  seraphineBaseAttackValue: () => 2, legacyEquipmentAttackBonus: () => 0,
  effArmor: target => target.armor, heroHasCondition: () => false,
  clearHiddenOnAttack() {}, log() {}, render() {}, mpScheduleState() {},
  findE: () => null, q001AfterEnemyDefeat() {},
  discardSeraphineCard: card => { game.seraphineDiscard = [card.uid]; },
  healHeroBy: (hero, amount) => { game.seraphine.hp += amount; },
 };
 vm.createContext(browser);
 vm.runInContext([
  source('seraphineAttackEnemy', 'seraphineOathbound'),
  source('enemyDamagedHeroThisRound', 'chooseHarmfulHeroAtSeraphine'),
  source('finishSeraphineCard1061', 'renderSeraphineHand'),
  html.match(/^function markEnemyHeroDamage\([^\n]+/m)[0],
 ].join('\n'), browser);
 const noteHit = (hero, damage, target = enemy) => browser.markEnemyHeroDamage(target, hero, damage);
 const play = (name = 'Avenging Light', target = enemy) => {
  const smite = name === 'Smite Evil';
  browser.playSeraphineCard({ id: smite ? 'H006-003' : 'H006-019', uid: 'held-copy', name, speed: 'Action', cost: smite ? 1 : 2 },
   { targets: [target] });
 };
 return { enemy, game, noteHit, play };
}

for (const { title, hits, enabled, rollover } of [
 { title: 'another Hero first and Seraphine last', hits: [['Lyra', 1], ['Seraphine', 1]], enabled: true },
 { title: 'Seraphine alone', hits: [['Seraphine', 1]], enabled: false },
 { title: 'a prevented hit on an ally', hits: [['Lyra', 0]], enabled: false },
 { title: 'damage from a previous Round', hits: [['Lyra', 1]], enabled: false, rollover: true },
]) test(`H006-019 Avenging Light Armor and recovery after ${title}`, () => {
 const { enemy, game, noteHit, play } = fixture();
 for (const [hero, damage] of hits) noteHit(hero, damage);
 if (rollover) game.round++;
 play();
 assert.deepEqual([15 - enemy.hp, game.seraphine.hp], enabled ? [5, 8] : [2, 7]);
 assert.equal(game.seraphine.actions, 1);
 assert.deepEqual(game.seraphineDiscard, ['held-copy']);
});

test('H006-019 Avenging Light uses only the target’s recorded damage and its saved recipients', () => {
 const { enemy, game, noteHit, play } = fixture();
 const other = structuredClone(enemy);
 noteHit('Lyra', 1, other);
 noteHit('Aldric', 1, other);
 noteHit('Seraphine', 1, other);
 const restored = JSON.parse(JSON.stringify(other));
 assert.deepEqual(new Set(restored.heroDamageRecipients1061.heroes), new Set(game.partyHeroes));
 assert.equal(W.avengingLightQualified1061(game, restored), true);
 play('Avenging Light', enemy);
 assert.deepEqual([enemy.hp, game.seraphine.hp], [13, 7]);
});

test('H006-019 Avenging Light older records prove only their recorded recipient', () => {
 const { enemy, game, noteHit } = fixture();
 enemy.damagedHeroRound = game.round;
 assert.equal(W.avengingLightQualified1061(game, enemy), false);
 enemy.lastDamagedHero = 'Seraphine';
 assert.equal(W.avengingLightQualified1061(game, enemy), false);
 enemy.lastDamagedHero = 'Lyra';
 assert.equal(W.avengingLightQualified1061(game, enemy), true);
 noteHit('Seraphine', 1);
 assert.equal(W.avengingLightQualified1061(game, enemy), true);
});

test('H006-003 Smite Evil keeps its any-Hero trigger after a self-only hit', () => {
 const { enemy, game, noteHit, play } = fixture();
 enemy.armor = 1;
 noteHit('Seraphine', 2);
 play('Smite Evil');
 assert.deepEqual([enemy.hp, game.seraphine.hp, game.seraphine.actions], [13, 7, 2]);
});
