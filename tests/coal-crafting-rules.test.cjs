'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const crafting = require('../public/downtime-rules-33622.js');
const workbook = require('../audit/workbook-reference-v10.52.json');

const recipes = workbook.sheets['Crafting Recipes'].filter(row => row['Required Materials'].includes('LT034'));
const highForgeTools = new Set(['Master Forge', 'Arcane Forge']);

function fixture(recipe) {
 const highForge = highForgeTools.has(recipe.tool);
 const inventory = recipe.materials.map(({id, qty}) => {
  const kind = id.startsWith('EQ') ? 'equipment' : 'loot';
  return {key: `${kind}:${id}`, kind, id, qty};
 });
 const g = {
  partyHeroes: ['Aldric'], hero: {x: 0, y: 0}, hp: 10, actions: 3, gold: 500,
  campaign: {
   downtime: true, currentQuest: 'Q025', day: 3, questStatus: {Q025: 'Completed'},
   instanceId32537: 'coal-recipes', masterworksDowntime1061: true, masterworksDowntimeAuthority1061: 'coal-recipes',
   lastQuestOutcome: {quest: 'Q025', day: 2, outcome: 'Completed'},
   professionMastery3280: {Alchemy: 7, Blacksmithing: 7},
  },
  tiles: {
   '0,0': {id: highForge ? 'L089' : 'L000', name: highForge ? 'High Forge' : 'Stonebrook', enemies: []},
   '1,0': {id: 'L019', name: 'Goblin War Camp', enemies: []},
   '0,1': {id: 'L031', name: 'Goblin Mines', enemies: []},
  },
  inventory: {Aldric: inventory}, partyQuestItems: [], lootDiscard: ['LT015'],
  lootDeck: recipe.id === 'CR148' ? ['LT004', 'LT097'] : ['LT004'],
 };
 assert.equal(crafting.act(g, 'Aldric', 'Craft').error, undefined);
 return g;
}

test('All eleven Coal recipes use the workbook ingredients, tools, prices, and results', () => {
 assert.deepEqual(recipes.map(row => row['Recipe ID']), [
  'CR001', 'CR002', 'CR035', 'CR075', 'CR076', 'CR123', 'CR141', 'CR148', 'CR149', 'CR168', 'CR169',
 ]);
 for (const row of recipes) {
  const recipe = crafting.recipe(row['Recipe ID']);
  assert.deepEqual({
   materials: recipe.materials.map(({id, name, qty}) => `${id} ${name} x${qty}`).join('; '),
   profession: recipe.profession, tier: recipe.tier, tool: recipe.tool, gold: recipe.gold,
   actions: recipe.actions, result: recipe.resultId, unlock: recipe.unlock,
  }, {
   materials: row['Required Materials'], profession: row.Profession, tier: row.Tier,
   tool: row['Required Tool'], gold: row['Gold Cost'], actions: parseInt(row['Craft Time'], 10),
   result: row['Result ID'], unlock: row['Unlock Requirement'],
  }, recipe.id);
 }
});

test('All eleven Coal recipes consume the exact inventory, leave Hero Actions alone, and grant the printed result', () => {
 for (const row of recipes) {
  const recipe = crafting.recipe(row['Recipe ID']);
  const g = fixture(recipe);
  const gold = recipe.gold - (highForgeTools.has(recipe.tool) ? 5 : 0);
  const result = crafting.craft(g, 'Aldric', recipe.id);
  assert.equal(result.error, undefined, recipe.id);
  assert.equal(g.gold, 500 - gold, recipe.id);
  assert.equal(g.actions, 3, recipe.id);
  assert.deepEqual(g.lootDeck, ['LT004'], recipe.id);
  assert.deepEqual(g.lootDiscard, ['LT015', ...recipe.materials.filter(({id}) => id.startsWith('LT'))
   .flatMap(({id, qty}) => Array(qty).fill(id))], recipe.id);
  if (recipe.resultId === 'Quest Item') {
   assert.deepEqual(g.inventory.Aldric, [], recipe.id);
   assert.deepEqual(g.partyQuestItems, [`CRAFT:${recipe.id}:${recipe.result}`], recipe.id);
  } else {
   const kind = recipe.resultId.startsWith('EQ') ? 'equipment' : 'loot';
   assert.deepEqual(g.inventory.Aldric, [{key: `${kind}:${recipe.resultId}`, kind, id: recipe.resultId, qty: 1}], recipe.id);
   assert.deepEqual(g.partyQuestItems, [], recipe.id);
  }
 }
});

test('Refined Silver refuses inaccessible or conflicting ingot stock without spending', () => {
 const recipe = crafting.recipe('CR148');
 const ingot = {key: 'loot:LT097', kind: 'loot', id: 'LT097', qty: 1};
 for (const [alter, error] of [
  [g => {g.lootDeck = ['LT004'];}, /available Silver Ingot/],
  [g => {g.lootDeck.push('LT097');}, /available Silver Ingot/],
  [g => {g.lootDeck[1] = {id: 'LT097', qty: 1, sealed: true};}, /available Silver Ingot/],
  [g => {g.sealedLootDeck = true;}, /available Silver Ingot/],
  [g => {g.lootDiscard.push('LT097');}, /Loot discard/],
  [g => {g.inventory.Lyra = [ingot];}, /only printed Silver Ingot/],
  [g => {g.campaign.partyStash1061 = {items: [{item: ingot}]};}, /only printed Silver Ingot/],
  [g => {g.hero.x = 1;}, /Requires Forge/],
 ]) {
  const g = fixture(recipe);
  alter(g);
  const before = structuredClone(g);
  assert.match(crafting.craftState(g, 'Aldric', recipe.id).error, error);
  assert.match(crafting.craft(g, 'Aldric', recipe.id).error, error);
  assert.deepEqual(g, before);
 }
});

test('Refined Silver accepts one ordinary stock copy from a previously saved row', () => {
 const g = fixture(crafting.recipe('CR148'));
 g.lootDeck[1] = {id: 'LT097', qty: '1'};
 assert.equal(crafting.craft(g, 'Aldric', 'CR148').goldSpent, 12);
 assert.deepEqual(g.lootDeck, ['LT004']);
 assert.deepEqual(g.inventory.Aldric, [{key: 'loot:LT097', kind: 'loot', id: 'LT097', qty: 1}]);
});
