'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const catalog = require('../public/masterworks-catalog-1061.js');
const preparation = require('../public/masterworks-downtime-rules-1061.js');
const salvage = require('../public/masterworks-salvage-1061.js');
const stash = require('../public/party-stash-rules-1061.js');
const merchant = require('../public/merchant-terrain-rules-33627.js');
const downtimeResources = require('../public/downtime-resource-rules-33622.js');
const forge = require('../public/masterworks-forge-1061.js');
const instances = require('../public/equipment-instances-1061.js');

const equipment = (id, extra) => ({key: `equipment:${id}`, kind: 'equipment', id, qty: 1, ...extra});
const loot = (id, qty) => ({key: `loot:${id}`, kind: 'loot', id, qty});

function fixture() {
 return {
  partyHeroes: ['Aldric', 'Lyra', 'Seraphine'], hp: 12, actions: 2, hero: {x: 0, y: 0},
  lyra: {hp: 0}, seraphine: {hp: 11}, gold: 105, xp: {Aldric: 200}, levels: {Aldric: 2},
  inventory: {Aldric: [equipment('EQ001'), loot('LT031', 1)], Lyra: [], Seraphine: [equipment('EQ004')]},
  equipped: {Aldric: {Weapon: 'EQ001', Accessory: []}, Lyra: {}, Seraphine: {}},
  lootDeck: ['LT039', 'LT031', {id: 'LT031', qty: 3, sealed: true}, 'LT031'],
  equipmentDecks: {Common: ['EQ003'], Uncommon: ['EQ015']}, resourceAuthority3310: {seq: 5},
  campaign: {instanceId32537: 'salvage-campaign', currentQuest: 'Q003', day: 3, downtime: true,
   lastQuestOutcome: {quest: 'Q003', day: 2, outcome: 'Completed'},
   heroFates: {Lyra: {status: 'Lost', deathReceiptId: 'death:1'}}},
 };
}

function choose(game, hero = 'Aldric', pick = 0) {
 const option = salvage.options(game, hero)[pick];
 assert.ok(option, 'a real available item must be listed');
 return {token: preparation.token(game), itemRef: option.itemRef};
}

test('all seventeen authored mappings exchange one real equipment copy for exactly the listed material', () => {
 const original = catalog.salvage.filter(row => row.notes === 'Original v10.61 exact mapping.');
 assert.equal(original.length, 17);
 for (const {inputId, materialId, quantity} of original) {
  const game = fixture();
  game.inventory.Aldric = [equipment(inputId)];
  game.lootDeck = [materialId];
  const rarity = merchant.definition(inputId, 'equipment').rarity;
  const stock = [...game.equipmentDecks[rarity]];
  const choice = choose(game);
  const receipt = salvage.salvage(game, 'Aldric', choice).receipt;
  assert.deepEqual(receipt, {hero: 'Aldric', activity: 'DT09', details: {source: 'inventory', itemId: inputId, materialId, quantity}});
  assert.deepEqual(game.inventory.Aldric, [loot(materialId, 1)]);
  assert.deepEqual(game.equipmentDecks[rarity], [...stock, inputId]);
  assert.deepEqual(game.lootDeck, []);
 }
});

test('the selected unequipped copy, and no coexisting equipped copy, supplies the conversion', () => {
 const game = fixture();
 game.inventory.Aldric.unshift(equipment('EQ001'));
 const before = structuredClone(game);
 const options = salvage.options(game, 'Aldric');
 assert.equal(options.length, 2);
 assert.notEqual(options[0].itemRef, options[1].itemRef);
 assert.deepEqual(game, before, 'preview is read only');
 const result = salvage.salvage(game, 'Aldric', choose(game, 'Aldric', 1));
 assert.equal(result.quantity, 1);
 assert.deepEqual(game.inventory.Aldric, [equipment('EQ001'), loot('LT031', 2)]);
 assert.deepEqual(game.equipped, before.equipped);
 assert.deepEqual(game.inventory.Seraphine, before.inventory.Seraphine);
 assert.deepEqual(game.lootDeck, ['LT039', {id: 'LT031', qty: 3, sealed: true}, 'LT031']);
 assert.equal(game.gold, before.gold);
 assert.deepEqual(game.xp, before.xp);
 assert.equal(game.actions, before.actions);
 assert.equal(game.campaign.day, before.campaign.day);
});

test('Salvaging one exact Stash entry leaves the immutable death recovery history intact', () => {
 const game = fixture();
 game.inventory.Aldric = [];
 game.inventory.Lyra = [equipment('EQ004', {qty: 2})];
 game.equipped.Lyra = {Armor: 'EQ086'};
 const {receipt} = stash.recover(game, 'Lyra', {deathReceiptId: 'death:1', defeatResolved: true, definition: () => ({})});
 const view = salvage.options(game, 'Aldric').find(option => option.itemId === 'EQ004');
 assert.equal(view.source, 'stash');
 const output = salvage.salvage(game, 'Aldric', {token: preparation.token(game), itemRef: view.itemRef});
 assert.equal(output.receipt.details.stashEntryId, receipt.recovered[0].id);
 assert.equal(stash.snapshot(game).items[0].item.qty, 1);
 assert.deepEqual(stash.snapshot(game).items[1], receipt.recovered[1]);
 assert.deepEqual(stash.snapshot(game).receipts[receipt.key], receipt);
 assert.deepEqual(game.inventory.Aldric, [loot('LT039', 1)]);
 assert.deepEqual(game.equipmentDecks.Uncommon, ['EQ015', 'EQ004']);
});

test('protected, misidentified, equipped-only, and unmapped input never affects stock', () => {
 const game = fixture();
 const stale = choose(game);
 for (const replacement of [
  [equipment('EQ001', {enhancement: {id: 'XR013'}})], [equipment('EQ001', {bound: true})],
  [equipment('EQ001', {protected: true})], [equipment('EQ001', {attached: true})],
  [equipment('EQ001', {questControlled: true})], [equipment('EQ001', {sealed: true})],
  [equipment('EQ001', {key: 'equipment:forged'})], [equipment('EQ145')], [equipment('XR019')], [],
 ]) {
  game.inventory.Aldric = replacement;
  const before = structuredClone(game);
  assert.deepEqual(salvage.options(game, 'Aldric'), []);
  assert.match(salvage.salvage(game, 'Aldric', stale).error, /unavailable/);
  assert.deepEqual(game, before);
 }
});

test('a weapon and a consumable show exact material shortage while equipped gear requires unequipping', () => {
 const game = fixture();
 game.inventory.Aldric = [equipment('EQ001'), loot('LT002', 1)];
 game.lootDeck = ['LT034'];
 const before = structuredClone(game);
 const {options, unavailable} = salvage.availability(game, 'Aldric');
 assert.deepEqual(options, []);
 assert.deepEqual(unavailable.map(({source, itemName, materialName, quantity}) => [source, itemName, materialName, quantity]), [
  ['inventory', 'Rusted Shortsword', 'Iron Ore', 1], ['inventory', 'Healing Potion', 'Kingsroot', 1],
  ['equipped', 'Rusted Shortsword', 'Iron Ore', 1],
 ]);
 assert.match(unavailable[0].reason, /material is unavailable/);
 assert.match(unavailable[1].reason, /material is unavailable/);
 assert.match(unavailable[2].reason, /Unequip/);
 assert.deepEqual(game, before);
});

test('every Equipment and ordinary Loot mapping conserves one copy and recovers the exact available material', () => {
 for (const row of catalog.salvage) {
  const {inputId, inputKind, inputCategory, materialId, materialName, quantity} = row;
  const definition = merchant.definition(materialId, 'loot');
  assert.equal(definition?.name, materialName, inputId);
  assert.equal(definition?.quest || definition?.consumable, false, inputId);
  assert.equal(quantity, 1, inputId);
  assert.notEqual(inputId, materialId);
  if (inputKind === 'masterworks' || inputCategory === 'Quest Item') continue;
  const game = fixture(), source = inputKind === 'equipment' ? equipment(inputId) : loot(inputId, '2');
  game.inventory.Aldric = [source];
  game.lootDeck = [materialId];
  if (inputKind === 'equipment') {
   const rarity = merchant.definition(inputId, inputKind).rarity;
   game.equipmentDecks[rarity] = [];
   assert.equal(salvage.salvage(game, 'Aldric', choose(game)).receipt.details.itemId, inputId);
   assert.deepEqual(game.equipmentDecks[rarity], [inputId]);
   assert.deepEqual(game.lootDeck, []);
   assert.deepEqual(game.inventory.Aldric, [loot(materialId, 1)]);
  } else {
   assert.equal(salvage.salvage(game, 'Aldric', choose(game)).receipt.details.itemId, inputId);
   assert.deepEqual(game.lootDeck, [inputId]);
   assert.deepEqual(game.inventory.Aldric, [loot(inputId, 1), loot(materialId, 1)]);
  }
 }
});

test('a released Quest copy from real campaign ownership returns only to nonrandom supply', () => {
 const game = fixture();
 game.inventory.Aldric = [];
 game.partyQuestItems = ['LT167', 'LT168', 'LT166'];
 game.lootDeck = ['LT052'];
 game.campaign.questStatus = {Q027: 'Completed'};
 assert.deepEqual(salvage.options(game, 'Aldric'), [], 'status without a completed attempt does not prove release');
 game.campaign.history = [{quest: 'Q027', outcome: 'Completed', day: 2}];
 game.campaign.afterQuestExplore32920 = {active: true};
 assert.deepEqual(salvage.options(game, 'Aldric'), [], 'the board objective is still active');
 game.campaign.afterQuestExplore32920.active = false;
 const view = salvage.options(game, 'Aldric').find(row => row.source === 'quest');
 assert.equal(view.itemId, 'LT167');
 assert.match(salvage.availability(game, 'Aldric').unavailable.find(row => row.itemId === 'LT168').reason, /has not released/);
 const reserved = salvage.availability(game, 'Aldric').unavailable.find(row => row.itemId === 'LT166');
 assert.equal(reserved.itemCategory, 'Relic');
 assert.match(reserved.reason, /remains reserved for its story use/);
 const result = salvage.salvage(game, 'Aldric', {token: preparation.token(game), itemRef: view.itemRef});
 assert.deepEqual(result.receipt.details, {source: 'quest', itemId: 'LT167', materialId: 'LT052', quantity: 1});
 assert.deepEqual(game.partyQuestItems, ['LT168', 'LT166']);
 assert.deepEqual(game.lootDeck, [{id: 'LT167', qty: 1, quest: true, sealed: true}]);
 assert.deepEqual(game.inventory.Aldric, [loot('LT052', 1)]);
});

function forgedGame() {
 const game = fixture();
 game.campaign.masterworksDowntime1061 = true;
 game.campaign.masterworksDowntimeAuthority1061 = game.campaign.instanceId32537;
 game.inventory.Aldric = [];
 game.equipped.Aldric = {Armor: 'EQ086', Accessory: []};
 game.lootDeck = ['LT039'];
 const copy = {id: 'XR017', instanceId: 'XR017:1', kind: 'enhancement', owner: 'Aldric'};
 game.campaign[forge.field] = {campaignId: game.campaign.instanceId32537, copies: [copy], receipts: [
  {sequence: 1, commandId: 'forge-1', reference: 'quoted', operation: 'forge', hero: 'Aldric', recipeId: 'XR017', copyId: copy.instanceId, useCrystal: false},
 ]};
 return game;
}

test('unmounted Masterworks copies retire in the Forge ledger, including after save serialization', () => {
 const game = forgedGame();
 assert.equal(salvage.options(game, 'Seraphine').some(row => row.itemId === 'XR017'), false);
 const result = salvage.salvage(game, 'Aldric', choose(game));
 assert.deepEqual(result.receipt.details, {source: 'masterworks', itemId: 'XR017', materialId: 'LT039', quantity: 1, copyId: 'XR017:1'});
 const restored = JSON.parse(JSON.stringify(game));
 assert.deepEqual(restored.campaign[forge.field].copies, []);
 assert.deepEqual(forge.salvageCopies(restored, 'Aldric'), []);
 assert.equal(restored.campaign[forge.field].receipts.at(-1).operation, 'salvage');
 assert.deepEqual(restored.lootDeck, []);
 assert.deepEqual(restored.inventory.Aldric, [loot('LT039', 1)]);
});

function mount(game, placement) {
 const target = equipment('EQ086', {instanceId: 'masterworks-equipment:2', attachment: {id: 'XR017'}});
 const ledger = game.campaign[forge.field];
 ledger.copies = [];
 ledger.receipts.push({sequence: 2, commandId: 'install-2', reference: 'target', operation: 'install', hero: 'Aldric',
  recipeId: 'XR017', enhancementId: 'XR017:1', targetId: target.instanceId, itemId: target.id});
 if (placement === 'equipped') instances.storeEquipped(game, 'Aldric', 'Armor', 0, target);
 if (placement === 'inventory') game.inventory.Aldric.push(target);
 if (placement === 'stash') game.campaign.partyStash1061 = {campaignId: game.campaign.instanceId32537,
  items: [{id: 'recovered-armor', item: target}], receipts: {}, heroInstances: {}, replacements: {}};
 return target;
}

for (const placement of ['equipped', 'inventory', 'stash']) test(`Salvaging the exact mounted enhancement preserves its base in ${placement}`, () => {
 const game = forgedGame(), target = mount(game, placement);
 const expectedArmor = placement === 'equipped' ? 2 : 0;
 assert.equal(instances.eternalSteelArmor(game, 'Aldric'), expectedArmor);
 const before = structuredClone(game);
 const [{itemRef, requiresConfirmation}] = salvage.options(game, 'Aldric');
 assert.equal(requiresConfirmation, true);
 assert.deepEqual(game, before);
 const result = salvage.salvage(game, 'Aldric', {token: preparation.token(game), itemRef});
 assert.deepEqual(result.receipt.details, {source: 'mounted', itemId: 'XR017', materialId: 'LT039', quantity: 1,
  ...(placement === 'stash' ? {stashEntryId: 'recovered-armor'} : {}), copyId: 'XR017:1', targetId: target.instanceId, baseItemId: 'EQ086'});
 assert.equal(instances.activeMountReceipt(game.campaign[forge.field], target), null);
 assert.deepEqual(instances.collect(game), new Map());
 assert.equal(instances.eternalSteelArmor(game, 'Aldric'), 0);
 assert.deepEqual(game.equipped, before.equipped);
 if (placement === 'inventory') assert.deepEqual(game.inventory.Aldric, [equipment('EQ086'), loot('LT039', 1)]);
 if (placement === 'stash') assert.deepEqual(stash.snapshot(game).items, [{id: 'recovered-armor', item: equipment('EQ086')}]);
 assert.deepEqual(game.lootDeck, []);
 assert.deepEqual(game.equipmentDecks, before.equipmentDecks);
});

test('an absent or protected material, full stack, or missing equipment supply causes no partial spend', () => {
 for (const mutate of [
  game => { game.lootDeck = []; },
  game => { game.lootDeck = [{id: 'LT031', qty: 10, sealed: true}]; game.lootDiscard = ['LT031']; },
  game => { game.fixedLootDeck = true; },
  game => { game.inventory.Aldric[1].qty = 10; },
  game => { delete game.equipmentDecks.Common; },
 ]) {
  const game = fixture();
  const stale = choose(game);
  mutate(game);
  const before = structuredClone(game);
  assert.match(salvage.salvage(game, 'Aldric', stale).error, /unavailable/);
  assert.deepEqual(game, before);
 }
});

test('an overlapping sale cannot consume a second copy or duplicate either reward', () => {
 const soldFirst = fixture();
 soldFirst.inventory.Aldric.unshift(equipment('EQ001'));
 const stale = choose(soldFirst);
 soldFirst.inventory.Aldric.shift();
 soldFirst.resourceAuthority3310.seq++;
 const soldSnapshot = structuredClone(soldFirst);
 assert.match(salvage.salvage(soldFirst, 'Aldric', stale).error, /unavailable/);
 assert.deepEqual(soldFirst, soldSnapshot);

 const salvagedFirst = fixture();
 const saleSnapshot = {inventory: {Aldric: [loot('LT031', 1)], Lyra: [], Seraphine: [equipment('EQ004')]},
  equipped: salvagedFirst.equipped, gold: salvagedFirst.gold + 7};
 const saleBefore = {inventory: salvagedFirst.inventory, equipped: salvagedFirst.equipped, gold: salvagedFirst.gold};
 assert.equal(downtimeResources.validate(salvagedFirst, saleSnapshot, 'Aldric', saleBefore), null);
 const result = salvage.salvage(salvagedFirst, 'Aldric', choose(salvagedFirst));
 assert.equal(result.receipt.activity, 'DT09');
 const saleAfter = {inventory: salvagedFirst.inventory, equipped: salvagedFirst.equipped, gold: salvagedFirst.gold};
 assert.ok(downtimeResources.validate(salvagedFirst, saleSnapshot, 'Aldric', saleAfter));
});

test('a live resource-ledger sequence guards both preview and authoritative commit', () => {
 const game = fixture();
 const token = preparation.token(game);
 const [{itemRef}] = salvage.options(game, 'Aldric', {resourceSequence: 6});
 const before = structuredClone(game);
 assert.match(salvage.salvage(game, 'Aldric', {token, itemRef}, {resourceSequence: 7}).error, /unavailable/);
 assert.deepEqual(game, before);
 assert.equal(salvage.salvage(game, 'Aldric', {token, itemRef}, {resourceSequence: 6}).receipt.activity, 'DT09');
});

test('shared preparation limits and attempt receipts survive a save without charging failed requests', () => {
 const game = fixture();
 const stale = choose(game, 'Seraphine');
 assert.equal(salvage.salvage(game, 'Aldric', choose(game)).receipt.activity, 'DT09');
 const restored = JSON.parse(JSON.stringify(game));
 assert.match(salvage.salvage(restored, 'Seraphine', stale).error, /party already/);
 assert.match(preparation.recordPreparation(restored, 'Aldric', 'DT05', preparation.token(restored)).error, /Hero already/);
 restored.campaign.day++;
 restored.campaign.lastQuestOutcome = {quest: 'Q004', day: 3, outcome: 'Failed'};
 assert.match(salvage.salvage(restored, 'Seraphine', stale).error, /has changed/);
 assert.equal(salvage.salvage(restored, 'Seraphine', choose(restored, 'Seraphine')).receipt.activity, 'DT09');
});
