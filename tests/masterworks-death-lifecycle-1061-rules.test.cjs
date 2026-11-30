'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const rules = require('../public/quest-transition-rules-33626.js');
const stash = require('../public/party-stash-rules-1061.js');
const receipts = game => Object.values(stash.snapshot(game).receipts);

const potion = (qty = 1) => ({id: 'LT002', kind: 'loot', key: 'loot:LT002', qty});
const armor = 'EQ082';
const dagger = 'EQ037';
const charm = 'EQ098';

function fixture() {
 const result = {quest: 'Q001', outcome: 'Failed', day: 1};
 return {
  partyHeroes: ['Lyra', 'Rowan', 'Garruk'],
  campaign: {
   instanceId32537: 'lifecycle-rules', masterworksDowntime1061: true, masterworksDowntimeAuthority1061: 'lifecycle-rules', activeEvent: 'WE001',
   currentQuest: 'Q001', day: 2, downtime: true, history: [{event: 'WE001', ...result}], lastQuestOutcome: result,
   heroFates: {
    Lyra: {status: 'Lost', quest: 'Q001', day: 1, cause: 'Fire', locationKey: '1,0'},
    Rowan: {status: 'Downed', quest: 'Q001', day: 1}, Garruk: {status: 'Lost', quest: 'Q001', day: 1},
   },
  },
  lyra: {hp: 0}, heroRuntimeStates: {Rowan: {hp: 0}, Garruk: {hp: 2}},
  inventory: {Lyra: [potion(2)], Rowan: [potion()], Garruk: [potion()]},
  equipped: {Lyra: {Weapon: dagger, Offhand: dagger, Armor: armor, Accessory: [charm]}, Rowan: {Weapon: 'EQ045'}},
  xp: {Lyra: 750, Rowan: 350, Garruk: 50}, levels: {Lyra: 4, Rowan: 2, Garruk: 1},
  lootDeck: ['LT002'], equipmentDecks: {Common: [armor, dagger], Uncommon: ['EQ015']},
 };
}

test('closure stages each actual copy once, retains Downed and revived Heroes, and validates finite re-entry', () => {
 const game = fixture();
 const before = structuredClone(game);
 const recovered = rules.settlePermanentDeaths(game);
 assert.equal(recovered.changed, true);
 assert.equal(recovered.receipts.length, 1);
 const memorial = receipts(game)[0];
 assert.deepEqual({hero: memorial.hero, heroInstance: memorial.heroInstance, level: memorial.level, xp: memorial.xp, day: memorial.day, cause: memorial.cause},
  {hero: 'Lyra', heroInstance: 1, level: 4, xp: 750, day: 1, cause: 'Fire'});
 assert.equal(memorial.recovered.filter(entry => entry.item.id === dagger).length, 2);
 assert.equal(game.equipped.Lyra.Weapon, null);
 assert.equal(game.equipped.Lyra.Offhand, null);
 assert.deepEqual(game.inventory.Rowan, before.inventory.Rowan);
 assert.deepEqual(game.inventory.Garruk, before.inventory.Garruk);
 assert.equal(game.campaign.heroFates.Garruk.status, 'Active');
 assert.equal(rules.settlePermanentDeaths(game).changed, false);

 const closed = structuredClone(game);
 const carry = rules.canonicalResources(game, 'Q002');
 assert.equal(carry.error, undefined);
 assert.deepEqual(game, closed);
 assert.deepEqual(carry.replacements, ['Lyra']);
 assert.equal(carry.partyStash.heroInstances.Lyra, 2);
 assert.equal(carry.partyStash.replacements[memorial.key], 2);
 assert.deepEqual(carry.partyStash.receipts, closed.campaign.partyStash1061.receipts);
 assert.deepEqual(carry.values.inventory.Lyra, []);
 assert.deepEqual(carry.values.equipped.Lyra, {Weapon: dagger, Armor: armor, Shield: null, Offhand: null, Accessory: []});
 assert.deepEqual(carry.values.equipmentDecks, {Common: [], Uncommon: ['EQ015']});
 assert.deepEqual(carry.values.lootDeck, before.lootDeck);
 assert.deepEqual(carry.values.levels, {Lyra: 1, Rowan: 2, Garruk: 1});
 assert.deepEqual(carry.values.xp, {Lyra: 0, Rowan: 350, Garruk: 50});
 assert.equal(carry.heroFates.Rowan.status, 'Survived');
 assert.equal(carry.heroFates.Garruk.status, 'Active');
});

test('a malformed second death leaves the first Hero’s ownership and the entire attempt untouched', () => {
 const game = fixture();
 game.campaign.heroFates.Rowan.status = 'Lost';
 game.inventory.Rowan[0].qty = 0;
 const before = structuredClone(game);
 assert.match(rules.settlePermanentDeaths(game).error, /cannot reconcile/);
 assert.deepEqual(game, before);
});

test('open aftermath, superseded history, and an unrelated loss cannot authorize recovery or replacement', () => {
 for (const alter of [
  game => { game.campaign.downtime = false; },
  game => { game.campaign.afterQuestExplore32920 = {active: true, quest: 'Q001'}; },
  game => { game.campaign.history.push({event: 'WE001', quest: 'Q002', outcome: 'Failed', day: 2}); },
  game => { game.campaign.heroFates.Lyra.day = 0; },
 ]) {
  const game = fixture();
  game.campaign.heroFates.Garruk.status = 'Active';
  alter(game);
  const before = structuredClone(game);
  assert.equal(rules.settlePermanentDeaths(game).changed, false);
  assert.match(rules.canonicalResources(game, 'Q002').error, /confirm the permanent-death receipt/);
  assert.deepEqual(game, before);
 }
});

test('failed-attempt staging preserves authoritative ownership and restores HP without authoring recovery', () => {
 const game = fixture();
 const rebuilt = structuredClone(game);
 rebuilt.round = 1;
 rebuilt.inventory.Lyra = [potion()];
 rebuilt.equipped.Lyra = {Weapon: 'EQ999'};
 rebuilt.lyra.hp = 8;
 rebuilt.heroRuntimeStates.Rowan.hp = 9;
 rebuilt.xp.Lyra = 0;
 rebuilt.campaign.heroFates.Lyra = {status: 'Replacement', quest: 'Q001', day: 2};

 assert.equal(rules.stageFailedAttemptReset(game, rebuilt), true);
 assert.deepEqual(rebuilt.inventory, game.inventory);
 assert.deepEqual(rebuilt.equipped, game.equipped);
 assert.deepEqual(rebuilt.campaign.heroFates, game.campaign.heroFates);
 assert.equal(rebuilt.lyra.hp, 0);
 assert.equal(rebuilt.heroRuntimeStates.Rowan.hp, 0);
 assert.equal(rebuilt.xp.Lyra, 750);
 assert.deepEqual(stash.snapshot(rebuilt).receipts, {});
 assert.equal(rules.settlePermanentDeaths(rebuilt).changed, true);
 assert.deepEqual(receipts(rebuilt), receipts(structuredClone(rebuilt)));
});

test('later permanent death in a replacement cycle has a new receipt and keeps the first immutable', () => {
 const game = fixture();
 assert.equal(rules.settlePermanentDeaths(game).changed, true);
 const first = receipts(game)[0];
 const carry = rules.canonicalResources(game, 'Q002');
 Object.assign(game, carry.values);
 assert.equal(rules.applySetupFates(game, game, 'Q002', carry).error, undefined);

 const c = game.campaign;
 c.currentQuest = 'Q002'; c.day = 3;
 c.lastQuestOutcome = {quest: 'Q002', outcome: 'Retreated', day: 2};
 c.history.push({event: 'WE001', ...c.lastQuestOutcome});
 c.heroFates.Lyra = {status: 'Lost', quest: 'Q002', day: 2};
 assert.equal(rules.settlePermanentDeaths(game).changed, true);
 assert.equal(rules.settlePermanentDeaths(game).changed, false);
 const [sameFirst, second] = receipts(game);
 assert.deepEqual(sameFirst, first);
 assert.equal(second.heroInstance, 2);
 assert.notEqual(second.key, first.key);
 assert.equal(second.xp, 0);
 assert.equal(second.recovered.filter(entry => entry.item.id === dagger).length, 1);
});
