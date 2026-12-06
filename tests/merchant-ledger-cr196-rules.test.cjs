'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const downtime = require('../public/downtime-rules-33622.js');
const encounters = require('../public/encounter-effects-v1070.js');

const hero = 'Aldric';
const now = '2026-12-05T00:00:00.000Z';
const item = (id, qty = 1) => ({ id, kind: 'loot', key: `loot:${id}`, qty });

function fixture() {
  const g = {
    partyHeroes: [hero], hero: { x: 0, y: 0 }, phase: 'Hero Phase', hp: 14, actions: 2, gold: 20,
    tiles: { '0,0': { id: 'L000', name: 'Stonebrook', enemies: [] } },
    inventory: { [hero]: [item('LT153'), item('LT069', 2)] },
    lootDeck: ['LT114', 'LT099'], lootDiscard: ['LT031'], partyQuestItems: [],
    campaign: {
      currentQuest: 'Q034', activeEvent: 'WE011', day: 2, downtime: true,
      questStatus: { Q034: 'Completed' }, professionMastery3280: { Artificing: 7 },
      lastQuestOutcome: { quest: 'Q034', day: 1, outcome: 'Completed' },
      downtimeActivities3252: { [hero]: { type: 'Craft', profession: 'Artificing' } },
    },
  };
  g.campaign.downtimeActivityToken3252 = downtime.token(g);
  const acquisition = encounters.settleDragonHoard(g, hero);
  assert.deepEqual(acquisition.tradeGoods, ['LT114', 'LT099']);
  return g;
}

test('CR196 at Stonebrook consumes one physical Hoard, Merchant Ledger and Runic Ink with no Gold or Hero Actions', () => {
  const recipe = downtime.recipe('CR196');
  assert.deepEqual([recipe.profession, recipe.tier, recipe.tool, recipe.actions, recipe.gold, recipe.unlock],
    ['Campcraft', 'IV', 'Stonebrook', 5, 0, 'Own LT153']);
  assert.deepEqual(recipe.materials.map(({ id, qty }) => [id, qty]), [['LT153', 1], ['LT114', 1], ['LT069', 1]]);
  const game = fixture();
  const before = structuredClone(game);
  const result = downtime.craft(game, hero, recipe.id, { now });
  assert.equal(result.error, undefined);
  assert.equal(game.actions, before.actions);
  assert.equal(game.gold, before.gold);
  assert.deepEqual(game.lootDeck, []);
  assert.deepEqual(game.lootDiscard, ['LT031', 'LT153', 'LT114', 'LT069']);
  assert.deepEqual(game.inventory[hero], [item('LT069'), item('LT099')]);
  assert.deepEqual(game.craftedSpecials, [{ recipeId: 'CR196', resultId: 'Campaign', name: 'Cataloged Dragonlord Hoard', owner: hero, at: now }]);
  const saved = structuredClone(game);
  assert.match(downtime.craft(game, hero, recipe.id).error, /Own LT153/);
  assert.deepEqual(game, saved);
});

test('CR196 rejects an absent Ledger, an insufficient profession tier or a non-Stonebrook site without spending anything', () => {
  const choices = [
    [g => { g.inventory[hero] = g.inventory[hero].filter(row => row.id !== 'LT114'); }, /Missing Merchant Ledger/],
    [g => { g.campaign.professionMastery3280.Artificing = 6; }, /Tier IV/],
    [g => { g.tiles['0,0'] = { id: 'L088', name: 'Ironhaven Council Hall', enemies: [] }; }, /Travel to Stonebrook/],
  ];
  for (const [change, message] of choices) {
    const game = fixture();
    change(game);
    const before = structuredClone(game);
    assert.match(downtime.craft(game, hero, 'CR196').error, message);
    assert.deepEqual(game, before);
  }
});
