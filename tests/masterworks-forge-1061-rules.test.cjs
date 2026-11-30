'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {recipes} = require('../public/masterworks-catalog-1061.js');
const F = require('../public/masterworks-forge-1061.js');
const I = require('../public/equipment-instances-1061.js');

const playtest = {playtest: true};
const item = (kind, id, qty = 1) => ({key: `${kind}:${id}`, kind, id, qty});
const loot = (id, qty) => item('loot', id, qty);
const gear = id => item('equipment', id);
const clone = game => JSON.parse(JSON.stringify(game));
const recipeById = id => recipes.find(recipe => recipe.id === id);

function fixture(...ids) {
 const selected = ids.map(recipeById);
 const game = {partyHeroes: ['Aldric', 'Lyra'], hero: {x: 0, y: 0}, hp: 12, actions: 0,
  lyra: {x: 0, y: 0, hp: 8, actions: 0}, gold: 3000, partyLore1058: 3,
  tiles: {'0,0': {id: 'L088', facilities: [...new Set(selected.map(recipe => recipe.tool))], enemies: []}},
  inventory: {Aldric: selected.flatMap(recipe => recipe.materials.map(material => loot(material.id, material.quantity))),
   Lyra: [...new Set(selected.flatMap(recipe => recipe.retained))].map(id => loot(id))},
  equipped: {Aldric: {Weapon: 'EQ003', Shield: 'EQ078', Armor: 'EQ086', Accessory: []}, Lyra: {Weapon: 'EQ037', Accessory: []}},
  equipmentDecks: {Common: ['EQ098']}, lootDeck: ['LT039'], lootDiscard: ['LT001'], partyQuestItems: [],
  campaign: {instanceId32537: 'forge-test', masterworksDowntime1061: true, currentQuest: 'Q027', downtime: true, day: 2,
   history: [{quest: 'Q026', day: 1, outcome: 'Completed'}],
   knownBlueprints: selected.flatMap(recipe => recipe.blueprint ? [recipe.blueprint.id] : []),
   professionMastery3280: Object.fromEntries(selected.map(recipe => [recipe.profession, 10])),
  },
 };
 return game;
}

function confirmCraft(game, recipeId, commandId = recipeId, useCrystal = false) {
 const preview = F.previewCraft(game, 'Aldric', {recipeId, useCrystal}, playtest);
 assert.equal(preview.error, undefined, `${recipeId}: ${preview.error}`);
 return F.craft(game, 'Aldric', {recipeId, useCrystal, commandId, reference: preview.reference}, playtest);
}

function confirmInstall(game, enhancementId, target, commandId) {
 assert.ok(target, 'Choose a listed installation target.');
 return F.install(game, 'Aldric', {enhancementId, reference: target.reference, commandId}, playtest);
}

test('all 19 recipes create one dormant copy and atomically spend their exact materials and Gold', () => {
 for (const recipe of recipes) {
  const game = fixture(recipe.id), before = clone(game);
  const output = confirmCraft(game, recipe.id);
  const ordinal = Number(recipe.id.slice(2));
  const kind = ordinal >= 13 ? 'enhancement' : ordinal >= 4 && ordinal <= 6 ? 'consumable' : 'equipment';
  assert.deepEqual(output.copy, {id: recipe.id, instanceId: `${recipe.id}:1`, kind, owner: 'Aldric'});
  const discarded = recipe.materials.flatMap(material => Array(material.quantity).fill(material.id));
  assert.deepEqual(output.receipt.consumed, discarded);
  assert.deepEqual(game.lootDiscard, [...before.lootDiscard, ...discarded]);
  assert.deepEqual(game.inventory.Aldric, []);
  assert.deepEqual(game.inventory.Lyra, before.inventory.Lyra);
  assert.deepEqual(game.equipmentDecks, before.equipmentDecks);
  assert.deepEqual(game.lootDeck, before.lootDeck);
  assert.deepEqual(game.equipped, before.equipped);
  assert.equal(game.gold, before.gold - recipe.gold);
  assert.equal(game.actions, before.actions);
  assert.equal(game.partyLore1058, before.partyLore1058);
  assert.equal(game.campaign.day, before.campaign.day);
  assert.deepEqual(game.campaign.professionMastery3280, before.campaign.professionMastery3280);
  assert.deepEqual(game.campaign.professionCraftedThisDowntime3280, {[recipe.profession]: true});
  assert.deepEqual(game.campaign[F.field].copies, [output.copy]);
 }
});

test('a tradeable Stash balance is spent exactly once alongside carried materials and retained treasures', () => {
 const game = fixture('XR001');
 game.inventory.Aldric = game.inventory.Aldric.filter(row => !['LT037', 'LT040'].includes(row.id));
 game.inventory.Aldric.push(loot('LT159'), loot('LT040'), {...loot('LT040'), bound: true});
 game.inventory.Lyra.push(loot('LT040'));
 const entry = {id: 'recovered-obsidian', item: loot('LT040', 2)};
 game.campaign.partyStash1061 = {campaignId: 'forge-test', items: [entry], receipts: {lost: {recovered: [clone(entry)]}},
  heroInstances: {}, replacements: {}};
 const before = clone(game), output = confirmCraft(game, 'XR001', 'forge-worldbreaker', true);
 assert.deepEqual(output.receipt.substitution, {id: 'LT037', quantity: 1, crystalId: 'LT159'});
 assert.deepEqual(output.receipt.retained, ['LT155']);
 assert.deepEqual(game.inventory.Aldric, [loot('LT159'), {...loot('LT040'), bound: true}]);
 assert.deepEqual(game.inventory.Lyra, before.inventory.Lyra);
 assert.deepEqual(game.campaign.partyStash1061.items, [{...entry, item: loot('LT040')}]);
 assert.deepEqual(game.campaign.partyStash1061.receipts, before.campaign.partyStash1061.receipts);
 assert.equal(game.lootDiscard.includes('LT159'), false);
 assert.equal(game.lootDiscard.includes('LT037'), false);
});

test('disabled, stale, conflicting and replayed commands spend nothing and limited designs cannot be forged twice', () => {
 const game = fixture('XR001');
 const plan = F.previewCraft(game, 'Aldric', {recipeId: 'XR001'}, playtest);
 const choice = {recipeId: 'XR001', commandId: 'forge-first', reference: plan.reference};
 const before = clone(game);
 assert.match(F.craft(game, 'Aldric', {...choice, playtest: true}).error, /disabled/);
 game.campaign.masterworksDowntime1061 = false;
 assert.match(F.craft(game, 'Aldric', choice, playtest).error, /disabled/);
 game.campaign.masterworksDowntime1061 = true;
 assert.deepEqual(game, before);

 game.inventory.Aldric.unshift(gear('EQ001'));
 let rejected = clone(game);
 assert.match(F.craft(game, 'Aldric', choice, playtest).error, /quote changed/);
 assert.deepEqual(game, rejected);
 game.inventory.Aldric.shift();
 game.tiles['0,0'].functional = false;
 rejected = clone(game);
 assert.match(F.craft(game, 'Aldric', choice, playtest).error, /Legendary Forge/);
 assert.deepEqual(game, rejected);
 delete game.tiles['0,0'].functional;

 const first = F.craft(game, 'Aldric', choice, playtest);
 assert.ok(first.copy);
 const restored = clone(game), completed = clone(restored);
 assert.deepEqual(F.craft(restored, 'Aldric', choice, playtest), {duplicate: true, receipt: first.receipt});
 assert.match(F.craft(restored, 'Aldric', {...choice, useCrystal: true}, playtest).error, /already used/);
 assert.match(F.craft(restored, 'Lyra', choice, playtest).error, /already used/);
 assert.deepEqual(restored, completed);
 assert.match(F.previewCraft(restored, 'Aldric', {recipeId: 'XR001'}, playtest).error, /allowed copy/);
});

test('installation changes only the selected physical ordinary copy and consumes its enhancement identity', () => {
 const game = fixture('XR013');
 const row = gear('EQ037'), spare = gear('EQ003');
 game.inventory.Aldric.push(row, {...row}, spare);
 const forged = confirmCraft(game, 'XR013');
 const enhancementId = forged.copy.instanceId;
 const options = F.installationOptions(game, 'Aldric', enhancementId, playtest).targets;
 assert.deepEqual(options.map(({source, itemId, index}) => [source, itemId, index]), [
  ['inventory', 'EQ037', 0], ['inventory', 'EQ037', 1], ['inventory', 'EQ003', 2], ['equipped', 'EQ003', 0],
 ]);
 assert.match(F.installationOptions(game, 'Lyra', enhancementId, playtest).error, /owned by this Hero/);
 const selected = options[1];
 const inactive = clone(game);
 assert.match(F.install(game, 'Aldric', {enhancementId, reference: selected.reference, commandId: 'attach-one'}).error, /disabled/);
 assert.deepEqual(game, inactive);

 [game.inventory.Aldric[1], game.inventory.Aldric[2]] = [game.inventory.Aldric[2], game.inventory.Aldric[1]];
 const moved = clone(game);
 assert.match(confirmInstall(game, enhancementId, selected, 'attach-one').error, /choice changed/);
 assert.deepEqual(game, moved);
 [game.inventory.Aldric[1], game.inventory.Aldric[2]] = [game.inventory.Aldric[2], game.inventory.Aldric[1]];
 const installed = confirmInstall(game, enhancementId, selected, 'attach-one');
 assert.deepEqual(game.inventory.Aldric, [row, {...row, instanceId: installed.receipt.targetId, attachment: {id: 'XR013'}}, spare]);
 assert.deepEqual(game.equipped, inactive.equipped);
 assert.deepEqual(game.campaign[F.field].copies, []);
 assert.equal(game.gold, inactive.gold);
 const restored = clone(game);
 assert.deepEqual(confirmInstall(restored, enhancementId, selected, 'attach-one'), {duplicate: true, receipt: installed.receipt});
 assert.match(confirmInstall(restored, enhancementId, selected, 'attach-twice').error, /unused enhancement/);
 restored.campaign[F.field].copies.push(forged.copy);
 assert.match(F.installationOptions(restored, 'Aldric', enhancementId, playtest).error, /ownership is unavailable/);
});

test('each eligible enhancement uses its printed socket rules on equipped or dormant gear', () => {
 const ordinary = [
  ['XR013', 'EQ003'], ['XR014', 'EQ061'], ['XR015', 'EQ086'], ['XR016', 'EQ003'],
  ['XR017', 'EQ078'], ['XR018', 'EQ098'], ['XR019', 'EQ003'],
 ];
 for (const [recipeId, id] of ordinary) {
  const game = fixture(recipeId);
  game.inventory.Aldric.push(gear(id), {...gear(id), personal: true}, gear('EQ076'));
  const enhancement = confirmCraft(game, recipeId).copy;
  const targets = F.installationOptions(game, 'Aldric', enhancement.instanceId, playtest).targets;
  assert.deepEqual(targets.filter(target => target.source === 'inventory').map(target => [target.itemId, target.index]), [[id, 0]]);
 }

 const game = fixture('XR007', 'XR010', 'XR018', 'XR018', 'XR017');
 const socket = confirmCraft(game, 'XR007').copy;
 const controller = confirmCraft(game, 'XR010').copy;
 const first = confirmCraft(game, 'XR018', 'make-core-1').copy;
 const second = confirmCraft(game, 'XR018', 'make-core-2').copy;
 const armor = confirmCraft(game, 'XR017').copy;
 const targets = F.installationOptions(game, 'Aldric', first.instanceId, playtest).targets;
 assert.equal(targets.some(target => target.targetId === controller.instanceId), false);
 const installed = confirmInstall(game, first.instanceId, targets.find(target => target.targetId === socket.instanceId), 'install-core');
 assert.equal(installed.receipt.targetId, socket.instanceId);
 assert.equal(F.installationOptions(game, 'Aldric', second.instanceId, playtest).targets.length, 0);
 const armorTargets = F.installationOptions(game, 'Aldric', armor.instanceId, playtest).targets;
 const target = armorTargets.find(row => row.source === 'equipped' && row.slot === 'Armor');
 const equipped = confirmInstall(game, armor.instanceId, target, 'attach-armor');
 assert.deepEqual(game.equipped.Aldric.Armor, 'EQ086');
 assert.deepEqual(I.equippedAt(clone(game), 'Aldric', 'Armor'), {...gear('EQ086'),
  instanceId: equipped.receipt.targetId, attachment: {id: 'XR017'}});
 assert.deepEqual(game.campaign[F.field].copies.find(copy => copy.instanceId === socket.instanceId).attachment, {id: 'XR018'});
 assert.equal(game.campaign[F.field].copies.find(copy => copy.instanceId === controller.instanceId).attachment, undefined);
});

test('Eternal Steel uses the cleared High Forge and installs on the chosen exact equipment in one transaction', () => {
 const game = fixture('XR017');
 game.tiles['0,0'] = {id: 'L089', revealed: true, visited: true, enemies: []};
 game.inventory.Aldric.find(row=>row.id==='LT039').qty = '2';
 game.inventory.Aldric.push(gear('EQ086'), gear('EQ078'));
 const badSite = clone(game);
 badSite.campaign.c3SavedFacilities = {L089: false};
 assert.match(F.playerQuote(badSite, 'Aldric', {recipeId: 'XR017'}).error, /Master Forge/);
 const before = clone(game), quote = F.playerQuote(game, 'Aldric', {recipeId: 'XR017'});
 assert.deepEqual(game, before);
 assert.equal(quote.goldCost, 150);
 assert.deepEqual(quote.targets.map(row => [row.source, row.itemId]), [
  ['inventory', 'EQ086'], ['inventory', 'EQ078'], ['equipped', 'EQ078'], ['equipped', 'EQ086'],
 ]);
 const target = quote.targets[1];
 const choice = {recipeId: 'XR017', commandId: 'install-steel', reference: quote.reference, targetReference: target.reference};
 assert.match(F.playerCraftAndInstall(game, 'Aldric', {...choice, targetReference: 'bad'}).error, /changed/);
 assert.deepEqual(game, before);
 const result = F.playerCraftAndInstall(game, 'Aldric', choice);
 assert.equal(result.error, undefined);
 assert.equal(result.goldSpent, 150);
 assert.equal(game.gold, before.gold - 150);
 assert.deepEqual(game.inventory.Aldric, [gear('EQ086'), {...gear('EQ078'),
  instanceId: result.receipt.targetId, attachment: {id: 'XR017'}}]);
 assert.deepEqual(game.lootDiscard, [...before.lootDiscard, 'LT100', 'LT037', 'LT039', 'LT039']);
 assert.deepEqual(game.campaign[F.field].copies, []);
 assert.equal(game.campaign[F.field].receipts.length, 2);
 const restored = clone(game);
 assert.deepEqual(F.playerCraftAndInstall(restored, 'Aldric', choice), {duplicate: true, recipeId: 'XR017', receipt: result.receipt});
 assert.deepEqual(restored, game);
 assert.match(F.playerQuote(game, 'Aldric', {recipeId: 'XR019'}).error, /available Masterwork/);
 assert.deepEqual(F.playerStripChoices(game, 'Lyra'), []);
 const strip = {commandId: 'strip-steel', targetId: result.receipt.targetId};
 assert.match(F.playerStrip(game, 'Lyra', strip).error, /owned/);
 const stripped = F.playerStrip(game, 'Aldric', strip);
 assert.deepEqual(game.inventory.Aldric, [gear('EQ086'), gear('EQ078')]);
 assert.equal(game.gold, restored.gold);
 assert.deepEqual(game.lootDiscard, restored.lootDiscard);
 assert.deepEqual(F.playerStrip(game, 'Aldric', strip), {duplicate: true, receipt: stripped.receipt});
});

test('Ironhaven supports Tier V Chrono Core and stripping preserves the other equipped accessory', () => {
 const game = fixture('XR018', 'XR018');
 game.tiles['0,0'] = {id: 'L088', revealed: true, enemies: []};
 game.equipped.Aldric.Accessory = ['EQ098', 'EQ100'];
 const recipeId = 'XR018';
 for (const disabled of ['Workbench', 'Master Workbench']) {
  const closed = clone(game);
  closed.campaign.facilityChanges = {L088: {disabled: [disabled]}};
  assert.match(F.playerQuote(closed, 'Aldric', {recipeId}).error, /Master Workbench/);
 }
 const offsite = clone(game);
 offsite.hero.x = 1;
 assert.match(F.playerQuote(offsite, 'Aldric', {recipeId}).error, /Master Workbench/);
 const underTier = clone(game);
 underTier.campaign.professionMastery3280.Artificing = 9;
 assert.match(F.playerQuote(underTier, 'Aldric', {recipeId}).error, /Artificing Tier V/);
 const before = clone(game);
 function installOn(itemId) {
  const quote = F.playerQuote(game, 'Aldric', {recipeId});
  assert.equal(quote.goldCost, 240);
  const target = quote.targets.find(row => row.source === 'equipped' && row.itemId === itemId);
  const result = F.playerCraftAndInstall(game, 'Aldric', {
   recipeId, commandId: `craft-${itemId}`, reference: quote.reference, targetReference: target.reference,
  });
  assert.equal(result.error, undefined);
  return result.receipt.targetId;
 }
 const first = installOn('EQ098');
 const second = installOn('EQ100');
 assert.equal(game.gold, before.gold - 480);
 assert.deepEqual(game.lootDiscard, [...before.lootDiscard, 'LT066', 'LT062', 'LT100', 'LT066', 'LT062', 'LT100']);
 const strip = F.playerStrip(game, 'Aldric', {commandId: 'strip-first-core', targetId: first});
 assert.equal(strip.error, undefined);
 assert.deepEqual(game.equipped.Aldric.Accessory, before.equipped.Aldric.Accessory);
 assert.equal(I.equippedAt(game, 'Aldric', 'Accessory', 0), undefined);
 assert.equal(I.equippedAt(game, 'Aldric', 'Accessory', 1).instanceId, second);
 assert.deepEqual([...I.collect(game).keys()], [second]);
});
