'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const supplies = require('../public/q005-supply-rules-1061.js');
const mine = require('../public/q010-mine-charge-rules-1061.js');

const makeEnemy = id => ({enemyId: id, hp: 5});
const at = {tileKey: '1,0'};
function fixture(quest, id, item) {
 return {
  round: 4, phase: 'Hero Phase', activeHero: 'Aldric', partyHeroes: ['Aldric'],
  actions: 3, hp: 8, hero: {x: 1, y: 0},
  tiles: {'0,0': {id: 'L000', enemies: []}, '1,0': {id, enemies: [], revealed: true}},
  campaign: {currentQuest: quest, downtime: false, instanceId32537: 'goblin-quest',
   questStatus: {[quest]: 'Available'}, genericQuest: {id: quest, revealed: {}, counters: {}, flags: {}}},
  partyQuestItems: [item, 'LT121'],
 };
}

test('A revealed War Camp sets up four crates and the printed defenders once', () => {
 const g = fixture('Q005', 'L019', supplies.charge);
 assert.deepEqual(supplies.revealQ005Camp(g, '1,0', {makeEnemy}), {
  changed: true, spawned: ['E001', 'E001', 'E002'], cratesRemaining: 4,
 });
 const before = structuredClone(g);
 assert.deepEqual(supplies.revealQ005Camp(g, '1,0', {makeEnemy}), {changed: false});
 assert.deepEqual(g, before);
});

test('Ordinary and charged crate actions use one general Action and resolve each crossed wave', () => {
 const g = fixture('Q005', 'L019', supplies.charge);
 supplies.revealQ005Camp(g, '1,0', {makeEnemy});
 assert.equal(supplies.resolveQ005Crates(g, 'Aldric', at, {makeEnemy}).cratesRemaining, 3);
 assert.equal(g.actions, 2);
 assert.deepEqual(g.partyQuestItems, [supplies.charge, 'LT121']);
 const result = supplies.resolveQ005Crates(g, 'Aldric', {...at, useCharge: true}, {makeEnemy});
 assert.deepEqual(result, {cost: 1, cratesRemaining: 1, destroyed: 2, usedCharge: true,
  spawned: ['E002', 'E013', 'E010', 'E016', 'E001'], tileKey: '1,0', changed: true, victory: false});
 assert.equal(g.actions, 1);
 assert.deepEqual(g.partyQuestItems, ['LT121']);
 const before = structuredClone(g);
 assert.match(supplies.resolveQ005Crates(g, 'Aldric', {...at, useCharge: true}, {makeEnemy}).error, /no crafted/);
 assert.deepEqual(g, before);
 assert.deepEqual(supplies.resolveQ005Crates(g, 'Aldric', at, {makeEnemy}).spawned, ['E013', 'E002']);
 assert.equal(g.actions, 0);
 assert.equal(supplies.victory(g), false);
 const chief = g.tiles['1,0'].enemies.find(enemy => enemy.enemyId === 'E010');
 g.tiles['0,0'].enemies.push(chief);
 assert.equal(supplies.victory(g), false);
 chief.hp = 0;
 assert.equal(supplies.victory(g), true);
});

test('A charge with only one crate remaining still triggers the final defense', () => {
 const g = fixture('Q005', 'L019', supplies.charge);
 supplies.revealQ005Camp(g, '1,0', {makeEnemy});
 g.campaign.genericQuest.counters.crates = 1;
 const before = structuredClone(g);
 assert.match(supplies.resolveQ005Crates(g, 'Aldric', {...at, useCharge: true}, {makeEnemy: () => null}).error, /unavailable/);
 assert.deepEqual(g, before);
 const result = supplies.resolveQ005Crates(g, 'Aldric', {...at, useCharge: true}, {makeEnemy});
 assert.equal(result.destroyed, 1);
 assert.deepEqual(result.spawned, ['E013', 'E002']);
 assert.equal(g.actions, 2);
 assert.deepEqual(g.partyQuestItems, ['LT121']);
});

test('A Mine Collapse Charge waits for the next standing Gate spawn and blocks exactly one', () => {
 const g = fixture('Q010', 'L031', mine.charge);
 g.partyQuestItems.unshift(mine.charge);
 const result = mine.use(g, 'Aldric', at);
 assert.deepEqual(result, {cost: 1, tileKey: '1,0', armedRound: 4, changed: true, armed: true});
 assert.equal(g.actions, 2);
 assert.deepEqual(g.partyQuestItems, [mine.charge, 'LT121']);
 const armed = structuredClone(g);
 assert.match(mine.use(g, 'Aldric', at).error, /already blocked/);
 assert.equal(mine.skipReinforcement(g), false);
 assert.deepEqual(g, armed);
 g.tiles['2,0'] = {id: 'L020', revealed: true, enemies: [makeEnemy('E015')]};
 Object.assign(g.campaign.genericQuest.flags, {q010Setup: true, gateReinforced: true});
 Object.assign(g.campaign.genericQuest.counters, {gateHp: 6, ballistas: [0, 8]});
 g.round = 5;
 const before = structuredClone(g);
 assert.equal(mine.skipReinforcement(g), true);
 assert.equal(mine.phaseReceiptMatches(before, g), true);
 assert.deepEqual(g.tiles, before.tiles);
 assert.deepEqual(g.campaign.genericQuest, before.campaign.genericQuest);
 assert.equal(mine.armed(g), false);
 assert.equal(mine.skipReinforcement(g), false);
 g.round = 6;
 assert.equal(mine.skipReinforcement(g), false);
});

test('Room synchronization adopts only the valid round-end receipt and fresh attempts clear it', () => {
 const g = fixture('Q010', 'L031', mine.charge);
 g.tiles['2,0'] = {id: 'L020', revealed: true, enemies: []};
 g.campaign.genericQuest.flags.q010Setup = true;
 g.campaign.genericQuest.counters.gateHp = 12;
 const forged = structuredClone(g);
 forged.campaign[mine.marker] = {hero: 'Aldric', armedRound: 4};
 mine.preserve(g, forged, {roundEnd: true});
 assert.equal(mine.armed(forged), false);
 assert.equal(forged.campaign[mine.marker], undefined);
 mine.use(g, 'Aldric', at);
 const resolved = structuredClone(g);
 mine.skipReinforcement(resolved);
 mine.preserve(g, resolved);
 assert.equal(mine.armed(resolved), true);
 mine.skipReinforcement(resolved);
 mine.preserve(g, resolved, {roundEnd: true});
 assert.equal(mine.armed(resolved), false);
 assert.equal(resolved.campaign[mine.marker].skippedRound, 4);
 const retry = structuredClone(resolved);
 mine.preserve(resolved, retry, {freshAttempt: true});
 assert.equal(retry.campaign[mine.marker], undefined);
});

test('Both charges reject the wrong location, turn, status, and attack-only Actions without changes', () => {
 for (const [g, action] of [
  [fixture('Q005', 'L019', supplies.charge), (g, args, options) =>
   supplies.resolveQ005Crates(g, 'Aldric', {...args, useCharge: true}, {...options, makeEnemy})],
  [fixture('Q010', 'L031', mine.charge), (g, args, options) => mine.use(g, 'Aldric', args, options)],
 ]) {
  if (g.campaign.currentQuest === 'Q005') supplies.revealQ005Camp(g, '1,0', {makeEnemy});
  const check = (expected, args, options) => {
   const before = structuredClone(g);
   assert.match(action(g, args, options).error, expected);
   assert.deepEqual(g, before);
  };
  check(/revealed Goblin/, {tileKey: '0,0'});
  check(/living Hero taking their turn/, at, {turnHero: 'Lyra'});
  check(/Resolve the current effect/, at, {pending: true});
  g.conditions = ['Stunned'];
  check(/Stunned/, at);
  g.conditions = [];
  g.attackOnlyActions = 3;
  check(/general Action/, at);
 }
});

test('Prepared Downtime parties craft exact charges after the reveal and carry the result to the next Quest', () => {
 const crafting = require('../public/downtime-rules-33622.js');
 const transition = require('../public/quest-transition-rules-33626.js');
 for (const entry of [
  {previous: 'Q006', next: 'Q005', id: 'L019', name: 'Goblin War Camp', recipe: 'CR168', output: supplies.charge},
  {previous: 'Q009', next: 'Q010', id: 'L031', name: 'Goblin Mines', recipe: 'CR169', output: mine.charge},
 ]) {
  const g = fixture(entry.previous, entry.id, 'LT121');
  g.partyQuestItems = ['LT121'];
  const recipe = crafting.recipe(entry.recipe);
  Object.assign(g.campaign, {day: 3, downtime: true, professionMastery3280: {Alchemy: 3}});
  Object.assign(g.tiles['1,0'], {name: entry.name, faceDown: true});
  g.gold = 100;
  g.lootDiscard = [];
  g.inventory = {Aldric: recipe.materials.map(({id, qty}) => ({id, qty, key: 'loot:' + id, kind: 'loot'}))};
  assert.equal(crafting.act(g, 'Aldric', 'Craft').error, undefined);
  assert.match(crafting.craftState(g, 'Aldric', entry.recipe).error, /Tier III/);
  g.campaign.professionMastery3280.Alchemy = 4;
  assert.match(crafting.craftState(g, 'Aldric', entry.recipe).error, /revealed/);
  delete g.tiles['1,0'].faceDown;
  assert.equal(crafting.craft(g, 'Aldric', entry.recipe).goldSpent, recipe.gold);
  assert.equal(g.actions, 3);
  assert.equal(g.gold, 100 - recipe.gold);
  assert.deepEqual(g.inventory.Aldric, []);
  assert.deepEqual(g.lootDiscard, recipe.materials.flatMap(({id, qty}) => Array(qty).fill(id)));
  assert.deepEqual(transition.canonicalResources(g, entry.next).values.partyQuestItems, ['LT121', entry.output]);
 }
});
