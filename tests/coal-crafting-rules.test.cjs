'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const crafting = require('../public/downtime-rules-33622.js');
const workbook = require('../audit/workbook-reference-v10.52.json');

const recipes = workbook.sheets['Crafting Recipes'].filter(row => row['Required Materials'].includes('LT034'));
const highForgeTools = new Set(['Master Forge', 'Arcane Forge']);
const ingots = {CR148: 'LT097', CR149: 'LT098'};
const stockedConsumables = new Set(['CR075', 'CR076', 'CR141']);
const stockedEpics = new Set(['CR035', 'CR123']);
const stockedGear = {CR001: 'Common', CR002: 'Common', CR035: 'Epic', CR123: 'Epic'};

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
  lootDeck: ['LT004', ...(ingots[recipe.id] || stockedConsumables.has(recipe.id) ? [recipe.resultId] : [])],
 };
 const rarity=stockedGear[recipe.id];
 if (rarity) g.equipmentDecks = {[rarity]: [recipe.resultId]};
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
  if (stockedGear[recipe.id]) assert.deepEqual(g.equipmentDecks[stockedGear[recipe.id]], [], recipe.id);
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

test('CR035 and CR123 preserve all materials and Gold when their Epic stock is empty',()=>{
 for(const id of stockedEpics){
  const recipe=crafting.recipe(id),g=fixture(recipe);
  g.equipmentDecks.Epic=[];
  const before=structuredClone(g);
  assert.match(crafting.craftState(g,'Aldric',id).error,/available card in the Epic Equipment Deck/);
  assert.match(crafting.craft(g,'Aldric',id).error,/available card in the Epic Equipment Deck/);
  assert.deepEqual(g,before);
 }
});

for (const [recipeId, resultId] of Object.entries(ingots)) {
 const recipe = crafting.recipe(recipeId);
 const ingot = {key: `loot:${resultId}`, kind: 'loot', id: resultId, qty: 1};
 test(`${recipe.name} refuses inaccessible or conflicting ingot stock without spending`, () => {
  const unavailableIngot = new RegExp(`available ${recipe.result}`);
  const alreadyHeld = new RegExp(`only printed ${recipe.result}`);
  for (const [alter, error] of [
   [g => {g.lootDeck = ['LT004'];}, unavailableIngot],
   [g => {g.lootDeck.push(resultId);}, unavailableIngot],
   [g => {g.lootDeck[1] = {id: resultId, qty: 1, sealed: true};}, unavailableIngot],
   [g => {g.sealedLootDeck = true;}, unavailableIngot],
   [g => {g.lootDiscard.push(resultId);}, /Loot discard/],
   [g => {g.inventory.Lyra = [ingot];}, alreadyHeld],
   [g => {g.campaign.partyStash1061 = {items: [{item: ingot}]};}, alreadyHeld],
   [g => {g.hero.x = 1;}, new RegExp(`Requires ${recipe.tool}`)],
  ]) {
   const g = fixture(recipe);
   alter(g);
   const before = structuredClone(g);
   assert.match(crafting.craftState(g, 'Aldric', recipe.id).error, error);
   assert.match(crafting.craft(g, 'Aldric', recipe.id).error, error);
   assert.deepEqual(g, before);
  }
 });

 test(`${recipe.name} accepts one ordinary stock copy from a previously saved row`, () => {
  const g = fixture(recipe);
  g.lootDeck[1] = {id: resultId, qty: '1'};
  assert.equal(crafting.craft(g, 'Aldric', recipeId).goldSpent, recipeId === 'CR149' ? 13 : 12);
  assert.deepEqual(g.lootDeck, ['LT004']);
  assert.deepEqual(g.inventory.Aldric, [ingot]);
 });
}

test('Refined Gold requires Blacksmithing III and an operating local Master Forge in legacy Downtime', () => {
 const recipe = crafting.recipe('CR149');
 const unavailable = [
  [g => {g.campaign.professionMastery3280.Blacksmithing = 3;}, /Blacksmithing Tier III/],
  [g => {g.tiles['0,0'] = {...g.tiles['0,0'], id: 'L000', name: 'Stonebrook'};}, /Requires Master Forge/],
  [g => {g.campaign.facilityChanges = {L089: {disabled: ['Master Forge']}};}, /Requires Master Forge/],
 ];
 for (const [alter, error] of unavailable) {
  const g = fixture(recipe);
  delete g.campaign.masterworksDowntime1061;
  delete g.campaign.masterworksDowntimeAuthority1061;
  alter(g);
  const before = structuredClone(g);
  assert.match(crafting.craft(g, 'Aldric', recipe.id).error, error);
  assert.deepEqual(g, before);
 }
 const g = fixture(recipe);
 g.tiles['0,0'] = {...g.tiles['0,0'], id: 'L088', name: 'Ironhaven', facilities: ['Master Forge']};
 const result = crafting.craft(g, 'Aldric', recipe.id);
 assert.equal(result.goldSpent, 18);
 assert.equal(result.forgeDiscount, undefined);
});

test('The crafting catalogue returns independent copies of authoritative recipe rows', () => {
 const rows = crafting.listRecipes();
 assert.equal(rows.length, 201);
 assert.equal(rows.length, new Set(rows.map(row => row.id)).size);
 assert.ok(rows.some(row => row.id === 'CR201'));
 const upgrade = rows.find(row => row.id === 'CR123');
 assert.equal(upgrade.materials[0].id, 'EQ054');
 upgrade.materials[0].qty = 42;
 assert.equal(crafting.recipe('CR123').materials[0].qty, 1);
});

test('Spiked Shield uses and consumes the printed Iron Shield input', () => {
 const recipe = crafting.listRecipes().find(row => row.id === 'CR101');
 const printed = workbook.sheets['Crafting Recipes'].find(row => row['Recipe ID'] === recipe.id);
 assert.equal(recipe.materials.map(({id, name, qty}) => `${id} ${name} x${qty}`).join('; '), printed['Required Materials']);
 const g = fixture(recipe), [shield, ...materials] = g.inventory.Aldric;
 g.equipmentDecks = {Rare: ['EQ080']};
 g.inventory.Aldric = materials;
 g.equipped = {Aldric: {Shield: 'EQ078'}};
 assert.match(crafting.craft(g, 'Aldric', recipe.id).error, /Missing Iron Shield: 0\/1/);
 g.inventory.Aldric.unshift(shield);
 assert.equal(crafting.craft(g, 'Aldric', recipe.id).resultName, 'Spiked Shield');
 assert.deepEqual(g.inventory.Aldric, [{key: 'equipment:EQ080', kind: 'equipment', id: 'EQ080', qty: 1}]);
 assert.deepEqual(g.equipmentDecks.Rare, []);
 assert.equal(g.equipped.Aldric.Shield, 'EQ078');
});
