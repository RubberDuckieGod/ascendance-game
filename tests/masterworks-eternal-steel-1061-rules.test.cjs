'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const forge = require('../public/masterworks-forge-1061.js');
const equipment = require('../public/equipment-instances-1061.js');
const stash = require('../public/party-stash-rules-1061.js');
const allocation = require('../public/party-stash-allocation-1061.js');
const preparation = require('../public/masterworks-downtime-rules-1061.js');
const merchant = require('../public/merchant-terrain-rules-33627.js');

const options = {playtest: true};
const loot = (id, qty) => ({key: `loot:${id}`, kind: 'loot', id, qty});

function fixture() {
 return {
  partyHeroes: ['Aldric', 'Lyra'], hp: 14, hero: {x: 0, y: 0}, lyra: {hp: 8, x: 0, y: 0},
  gold: 310, tiles: {'0,0': {id: 'L089', revealed: true, visited: true, enemies: []}},
  inventory: {Aldric: [loot('LT100', 1), loot('LT100', 1), loot('LT037', 2), loot('LT039', 4)], Lyra: []},
  equipped: {Aldric: {Weapon: 'EQ003', Armor: 'EQ082', Shield: 'EQ078', Accessory: []}, Lyra: {Weapon: 'EQ037'}},
  campaign: {instanceId32537: 'eternal-steel-rules', masterworksDowntimeAuthority1061: 'eternal-steel-rules', masterworksDowntime1061: true, downtime: true,
   currentQuest: 'Q025', activeEvent: 'WE009', day: 2, knownBlueprints: ['BP-XR017'],
   professionMastery3280: {Blacksmithing: 7}, lastQuestOutcome: {quest: 'Q025', day: 1, outcome: 'Retreated'}},
 };
}

function mount(game, slot, commandSuffix = slot) {
 const actor = 'Aldric', recipeId = 'XR017';
 const quote = forge.previewCraft(game, actor, {recipeId}, options);
 assert.equal(quote.error, undefined);
 const crafted = forge.craft(game, actor, {recipeId, commandId: `forge-${commandSuffix}`, reference: quote.reference}, options);
 assert.equal(crafted.error, undefined);
 const enhancementId = crafted.copy.instanceId;
 const targets = forge.installationOptions(game, actor, enhancementId, options).targets;
 const target = targets.find(candidate => candidate.source === 'equipped' && candidate.slot === slot);
 const mounted = forge.install(game, actor, {enhancementId, commandId: `install-${commandSuffix}`, reference: target.reference}, options);
 assert.equal(mounted.error, undefined);
 return mounted.receipt.targetId;
}

test('XR017 adds exactly two from valid Armor or Shield and requires provenance in the opted-in campaign', () => {
 const game = fixture();
 assert.equal(equipment.eternalSteelArmor(game, 'Aldric'), 0);
 const armor = mount(game, 'Armor');
 assert.equal(equipment.eternalSteelArmor(game, 'Aldric'), 2);
 mount(game, 'Shield');
 assert.equal(equipment.eternalSteelArmor(game, 'Aldric'), 2, 'two installations do not stack');
 assert.equal(equipment.eternalSteelArmor(game, 'Lyra'), 0);
 const serialized = structuredClone(game);
 assert.equal(equipment.eternalSteelArmor(serialized, 'Aldric'), 2);
 delete serialized.campaign.masterworksDowntimeAuthority1061;
 assert.equal(equipment.eternalSteelArmor(serialized, 'Aldric'), 0);
 serialized.campaign.masterworksDowntimeAuthority1061 = serialized.campaign.instanceId32537;
 serialized.campaign.masterworksDowntime1061 = false;
 assert.equal(equipment.eternalSteelArmor(serialized, 'Aldric'), 0);
 serialized.campaign.masterworksDowntime1061 = true;
 serialized.campaign[forge.field].receipts = serialized.campaign[forge.field].receipts.filter(receipt => receipt.operation === 'forge');
 assert.equal(equipment.eternalSteelArmor(serialized, 'Aldric'), 0);
 const copy = equipment.removeEquipped(game, 'Aldric', 'Armor');
 assert.equal(copy.instanceId, armor);
 game.inventory.Aldric.push(copy);
 game.equipped.Aldric.Armor = 'EQ082';
 assert.equal(equipment.eternalSteelArmor(game, 'Aldric'), 2, 'the separately equipped Shield still qualifies');
 const shield = equipment.removeEquipped(game, 'Aldric', 'Shield');
 game.inventory.Aldric.push(shield);
 assert.equal(equipment.eternalSteelArmor(game, 'Aldric'), 0, 'carried copies and a matching unenhanced card give no bonus');
});

test('ordinary campaigns and non-production recipes do not receive a player Forge choice', () => {
 const game = fixture();
 assert.deepEqual(forge.playerRecipes, ['XR017']);
 assert.match(forge.playerQuote(game, 'Aldric', {recipeId:'XR018'}).error, /available/);
 delete game.campaign.masterworksDowntimeAuthority1061;
 assert.match(forge.playerQuote(game, 'Aldric', {recipeId:'XR017'}).error, /disabled/);
});

test('strip closes the old equipped copy even if its stale metadata reappears', () => {
 const game = fixture(), instanceId = mount(game, 'Armor');
 const old = structuredClone(equipment.equippedAt(game, 'Aldric', 'Armor'));
 const stripped = forge.playerStrip(game, 'Aldric', {commandId:'strip-armor',targetId:instanceId});
 assert.equal(stripped.error, undefined);
 assert.equal(game.equipped.Aldric.Armor, old.id);
 assert.equal(equipment.eternalSteelArmor(game, 'Aldric'), 0);
 equipment.storeEquipped(game, 'Aldric', 'Armor', 0, old);
 assert.equal(equipment.eternalSteelArmor(game, 'Aldric'), 0);
 assert.deepEqual(forge.playerStripChoices(game, 'Aldric'), []);

 equipment.removeEquipped(game, 'Aldric', 'Armor');
 const next = mount(game, 'Armor', 'new-armor');
 assert.notEqual(next, instanceId);
 assert.equal(equipment.eternalSteelArmor(game, 'Aldric'), 2);
 assert.deepEqual(forge.playerStripChoices(game, 'Aldric').map(choice => choice.targetId), [next]);
});

test('a saved mounted salvage receipt stays valid after restricting DT09 to its original recipes', () => {
 const game = fixture(), targetId = mount(game, 'Armor');
 const staleCopy = structuredClone(equipment.equippedAt(game, 'Aldric', 'Armor'));
 const ledger = game.campaign[forge.field], installation = ledger.receipts.at(-1);
 ledger.receipts.push({sequence: 3, commandId: 'downtime-salvage:3', reference: 'saved-dt09-copy',
  operation: 'salvage', hero: 'Aldric', recipeId: 'XR017', copyId: installation.enhancementId,
  targetId, itemId: staleCopy.id});
 equipment.removeEquipped(game, 'Aldric', 'Armor');
 const restored = structuredClone(game);
 assert.equal(restored.equipped.Aldric.Armor, staleCopy.id);
 assert.equal(forge.playerQuote(restored, 'Aldric', {recipeId: 'XR017'}).error, undefined);
 equipment.storeEquipped(restored, 'Aldric', 'Armor', 0, staleCopy);
 assert.equal(equipment.eternalSteelArmor(restored, 'Aldric'), 0);
 assert.deepEqual(forge.playerStripChoices(restored, 'Aldric'), []);
});

test('reusing one enhancement receipt across exact equipment copies grants neither benefit', () => {
 const game = fixture();
 mount(game, 'Armor');
 mount(game, 'Shield');
 const installs = game.campaign[forge.field].receipts.filter(receipt => receipt.operation === 'install');
 installs[1].enhancementId = installs[0].enhancementId;
 assert.equal(equipment.eternalSteelArmor(game, 'Aldric'), 0);
});

test('the installed instance can pass through Party Stash without changing its immutable Forge provenance', () => {
 const game = fixture();
 const instance = mount(game, 'Armor');
 game.hp = 0;
 game.campaign.heroFates = {Aldric: {status: 'Lost', quest: 'Q025', day: 2}};
 const legacy = structuredClone(game.campaign[forge.field]);
 assert.equal(stash.recover(game, 'Aldric', {deathReceiptId: 'steel-recovery', defeatResolved: true,
  definition: (kind, id) => merchant.definition(id, kind)}).error, undefined);
 const item = allocation.options(game, 'Lyra').find(option => option.itemId === 'EQ082');
 assert.equal(allocation.allocate(game, 'Lyra', {token: preparation.token(game), stashId: item.stashId, quantity: 1}).error, undefined);
 assert.equal(equipment.eternalSteelArmor(game, 'Lyra'), 0);
 const [copy] = game.inventory.Lyra.splice(0, 1);
 assert.equal(copy.instanceId, instance);
 game.equipped.Lyra.Armor = copy.id;
 equipment.storeEquipped(game, 'Lyra', 'Armor', 0, copy);
 assert.equal(equipment.eternalSteelArmor(game, 'Lyra'), 2);
 assert.deepEqual(game.campaign[forge.field], legacy);
});
