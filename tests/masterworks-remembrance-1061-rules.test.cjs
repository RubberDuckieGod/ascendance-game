'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const remembrance = require('../public/masterworks-remembrance-1061.js');
const stash = require('../public/party-stash-rules-1061.js');
const downtime = require('../public/masterworks-downtime-rules-1061.js');

function fixture() {
 return {
  partyHeroes: ['Aldric', 'Lyra', 'Seraphine'],
  hp: 12, actions: 2, hero: {x: 0, y: 0},
  lyra: {hp: 0, actions: 0, x: 1, y: 0},
  seraphine: {hp: 11, actions: 2, x: 0, y: 0},
  gold: 108, xp: {Aldric: 100, Lyra: 300}, levels: {Aldric: 1, Lyra: 3},
  inventory: {Lyra: [{key: 'loot:LT002', kind: 'loot', id: 'LT002', qty: 2}]},
  equipped: {Lyra: {Weapon: 'EQ037', Accessory: []}},
  campaign: {
   instanceId32537: 'hall-campaign', currentQuest: 'Q003', day: 5, downtime: true,
   history: [{quest: 'Q001', outcome: 'Completed', heroes32548: ['Aldric', 'Lyra']}],
   heroFates: {
    Lyra: {status: 'Lost', deathReceiptId: 'death:1', quest: 'Q003', day: 5},
   },
  },
 };
}

function recover(game, options = {}) {
 return stash.recover(game, 'Lyra', {deathReceiptId: game.campaign.heroFates.Lyra.deathReceiptId,
  defeatResolved: true, definition: () => ({}), ...options});
}

function edit(game, receiptKey, text, hero = 'Aldric', token = downtime.token(game)) {
 return remembrance.editEpitaph(game, hero, {receiptKey, token, text});
}

test('the Hall records only finalized permanent deaths, including one with no items', () => {
 const game = fixture();
 assert.deepEqual(remembrance.snapshot(game), []);
 game.campaign.heroFates.Lyra.status = 'Downed';
 assert.match(recover(game).error, /confirmed permanent death/);
 game.campaign.heroFates.Lyra.status = 'Lost';
 assert.match(recover(game, {defeatResolved: false}).error, /resolved Defeat triggers/);
 assert.deepEqual(remembrance.snapshot(game), []);
 game.inventory.Lyra = [];
 game.equipped.Lyra = {};
 const {receipt} = recover(game);
 assert.deepEqual(remembrance.snapshot(game), [{receiptKey: receipt.key, hero: 'Lyra', heroInstance: 1,
  deathReceiptId: 'death:1', recovered: [], level: 3, xp: 300, quest: 'Q003', day: 5}]);
 assert.equal(recover(game).duplicate, true);
 assert.equal(remembrance.snapshot(game).length, 1);
});

test('a memorial projects the recorded history and cannot change its source after item transfer or reload', () => {
 const game = fixture();
 Object.assign(game.campaign.heroFates.Lyra, {
  at: '2026-11-29T17:02:00Z', cause: 'Enemy Attack', locationKey: '1,0', completedQuests: ['Q001', 'Q002'],
 });
 const {receipt} = recover(game);
 const [initial] = remembrance.snapshot(game);
 assert.deepEqual(initial, {receiptKey: receipt.key, hero: 'Lyra', heroInstance: 1, deathReceiptId: 'death:1',
  recovered: receipt.recovered, level: 3, xp: 300, completedQuests: ['Q001', 'Q002'], quest: 'Q003', day: 5,
  at: '2026-11-29T17:02:00Z', cause: 'Enemy Attack', locationKey: '1,0'});
 const [editableView] = remembrance.snapshot(game);
 editableView.recovered[0].item.qty = 99;
 editableView.completedQuests.push('Q004');
 game.campaign.downtime = false;
 game.campaign.partyStash1061.items.length = 0;
 game.levels.Lyra = 1;
 game.xp.Lyra = 0;
 delete game.campaign.heroFates.Lyra;
 const restored = JSON.parse(JSON.stringify(game));
 assert.deepEqual(remembrance.snapshot(restored), [initial]);
 assert.deepEqual(stash.snapshot(restored).receipts[receipt.key], receipt);
});

test('older campaign rosters do not supply missing memorial facts', () => {
 const game = fixture();
 delete game.levels.Lyra;
 delete game.xp.Lyra;
 delete game.campaign.heroFates.Lyra.day;
 recover(game);
 const [memorial] = remembrance.snapshot(game);
 for (const field of ['level', 'xp', 'day', 'at', 'date', 'cause', 'locationKey', 'completedQuests']) {
  assert.equal(Object.hasOwn(memorial, field), false, field);
 }
});

test('an epitaph is a free authorized party edit and can be cleared without changing the memorial', () => {
 const game = fixture();
 const {receipt} = recover(game);
 const original = structuredClone(game);
 const chosen = 'Her arrows always found the way.\nWe will remember.';
 assert.equal(edit(game, receipt.key, chosen).changed, true);
 assert.deepEqual(remembrance.snapshot(game)[0].epitaph, {text: chosen, hero: 'Aldric', heroInstance: 1});
 assert.equal(edit(game, receipt.key, chosen).changed, false);
 assert.equal(edit(game, receipt.key, 'We carry her with us.', 'Seraphine').changed, true);
 const restored = JSON.parse(JSON.stringify(game));
 assert.equal(remembrance.snapshot(restored)[0].epitaph.hero, 'Seraphine');
 assert.equal(edit(restored, receipt.key, '').changed, true);
 assert.equal(Object.hasOwn(remembrance.snapshot(restored)[0], 'epitaph'), false);
 delete restored.campaign.masterworksRemembrance1061;
 assert.deepEqual(restored, original);
});

test('invalid and stale epitaph requests leave the game untouched', () => {
 const game = fixture();
 const {receipt} = recover(game);
 const commands = [
  [() => { game.campaign.downtime = false; }, receipt.key, 'text', 'Aldric'],
  [() => { game.campaign.downtime = true; game.campaign.campaignEnded = true; }, receipt.key, 'text', 'Aldric'],
  [() => { game.campaign.campaignEnded = false; }, receipt.key, 'text', 'Lyra'],
  [() => { game.campaign.heroFates.Seraphine = {status: 'Downed'}; }, receipt.key, 'text', 'Seraphine'],
  [() => {}, 'invented receipt', 'text', 'Aldric'],
  [() => {}, receipt.key, 'text', 'Aldric', 'old attempt'],
  [() => {}, receipt.key, {text: 'not a string'}, 'Aldric'],
 ];
 for (const [prepare, key, text, hero, token] of commands) {
  prepare();
  const before = structuredClone(game);
  assert.ok(edit(game, key, text, hero, token).error);
  assert.deepEqual(game, before);
 }
});

test('a replacement has a separate memorial and stale campaign data cannot forge or erase an epitaph', () => {
 const game = fixture();
 const first = recover(game).receipt;
 edit(game, first.key, 'First Lyra');
 game.campaign.heroFates.Lyra = {status: 'Replacement'};
 assert.equal(stash.registerReplacement(game, 'Lyra', {priorReceiptKey: first.key}).heroInstance, 2);
 game.campaign.heroFates.Lyra = {status: 'Lost', deathReceiptId: 'death:2'};
 const second = recover(game).receipt;
 edit(game, second.key, 'Second Lyra');
 const incoming = structuredClone(game);
 incoming.campaign.masterworksRemembrance1061.epitaphs = {};
 remembrance.preserve(game, incoming);
 assert.deepEqual(remembrance.snapshot(incoming).map(({heroInstance, epitaph}) => [heroInstance, epitaph.text]),
  [[1, 'First Lyra'], [2, 'Second Lyra']]);
 incoming.campaign.instanceId32537 = 'new-campaign';
 remembrance.preserve(game, incoming);
 assert.equal(incoming.campaign.masterworksRemembrance1061, undefined);
 assert.deepEqual(remembrance.snapshot(incoming), []);
});
