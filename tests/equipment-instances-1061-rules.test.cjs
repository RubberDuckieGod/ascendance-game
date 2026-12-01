'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const I = require('../public/equipment-instances-1061.js');
const A = require('../public/party-stash-allocation-1061.js');
const S = require('../public/party-stash-rules-1061.js');
const D = require('../public/masterworks-downtime-rules-1061.js');
const R = require('../public/downtime-resource-rules-33622.js');
const M = require('../public/merchant-terrain-rules-33627.js');

const plain = id => ({key: `equipment:${id}`, kind: 'equipment', id, qty: 1});
const enhanced = (id, rune, instance = 'keepsake:1') => ({...plain(id), instanceId: instance,
 attachment: {id: rune, receipts: {'quest:Q027:attempt:1': 'round:2'}}});
const clone = value => JSON.parse(JSON.stringify(value));
const definition = (kind, id) => M.definition(id, kind);
const loose = enhanced('EQ098', 'XR015');
const resources = game => Object.fromEntries(['gold', 'inventory', 'equipped', 'equipmentDecks', 'partyQuestItems', I.field]
 .filter(field => Object.hasOwn(game, field)).map(field => [field, game[field]]));

function fixture() {
 return {partyHeroes: ['Aldric', 'Lyra'], hp: 14, lyra: {hp: 8}, gold: 200,
  inventory: {Aldric: [plain('EQ098'), clone(loose)], Lyra: []},
  equipped: {Aldric: {Weapon: 'EQ003', Accessory: []}, Lyra: {Weapon: 'EQ037', Accessory: []}},
  equipmentDecks: {Common: ['EQ098']}, partyQuestItems: [],
  campaign: {instanceId32537: 'KEEPSAKE', downtime: true, currentQuest: 'Q027', day: 4, heroFates: {}},
 };
}

function equipCopy(game, row = loose, hero = 'Aldric', slot = 'Accessory', index = 0) {
 const rows = game.inventory[hero];
 const removed = rows.findIndex(copy => copy.instanceId === row.instanceId);
 if (removed >= 0) rows.splice(removed, 1);
 if (slot === 'Accessory') game.equipped[hero].Accessory[index] = row.id;
 else game.equipped[hero][slot] = row.id;
 I.storeEquipped(game, hero, slot, index, row);
}

test('the exact enhanced slot copy follows confirmed death, Stash allocation, equipment, and restore', () => {
 const game = fixture();
 equipCopy(game);
 game.hp = 0;
 game.campaign.heroFates.Aldric = {status: 'Lost', deathReceiptId: 'lost-aldric'};
 const recovered = S.recover(game, 'Aldric', {deathReceiptId: 'lost-aldric', defeatResolved: true, definition});
 const exact = recovered.receipt.recovered.find(entry => entry.item.instanceId === loose.instanceId);
 assert.deepEqual(exact, {id: exact.id, item: loose, origin: {area: 'equipment', slot: 'Accessory', index: 0}});
 assert.equal(game[I.field], undefined);
 assert.deepEqual(game.equipped.Aldric.Accessory, []);
 const restored = clone(game), token = D.token(restored);
 const offer = A.options(restored, 'Lyra').find(option => option.entryId === exact.id);
 assert.deepEqual([offer.maxQuantity, offer.attached], [1, true]);
 assert.equal(A.allocate(restored, 'Lyra', {token, stashId: offer.stashId, quantity: 1}).remaining, 0);
 assert.deepEqual(restored.inventory.Lyra, [loose]);
 const after = clone(restored);
 equipCopy(after, loose, 'Lyra');
 assert.equal(I.validateTransition(restored, after, 'Lyra'), null);
 assert.deepEqual(after.equipped.Lyra.Accessory, ['EQ098']);
 assert.deepEqual(I.equippedAt(clone(after), 'Lyra', 'Accessory'), loose);
 assert.deepEqual(after.equipmentDecks, game.equipmentDecks);
 assert.equal(after.gold, game.gold);
 assert.deepEqual(after.campaign.partyStash1061.receipts, game.campaign.partyStash1061.receipts);
 assert.match(A.allocate(after, 'Lyra', {token, stashId: offer.stashId, quantity: 1}).error, /changed/i);
});

test('validation rejects forged, stripped, duplicated, changed, foreign and illegal copies', () => {
 const before = fixture(), original = clone(before);
 const mutations = [
  game => {game.inventory.Aldric[1].attachment.id = 'XR018';},
  game => {game.inventory.Aldric[1].attachment.receipts['quest:Q027:attempt:1'] = 'round:3';},
  game => {game.inventory.Aldric[1] = plain('EQ098');},
  game => {game.inventory.Aldric.push(clone(loose));},
  game => {game.inventory.Aldric.push({...clone(loose), instanceId: 'forged'});},
  game => {game.inventory.Lyra.push(game.inventory.Aldric.pop());},
  game => {game.inventory.Aldric[1].attachment.secondSocket = 'XR018';},
  game => {equipCopy(game, loose, 'Aldric', 'Armor');},
  game => {equipCopy(game);game.equipped.Aldric.Accessory = [];},
  game => {equipCopy(game);game.inventory.Aldric = [];},
 ];
 for (const mutate of mutations) {
  const game = clone(before);
  mutate(game);
  assert.match(I.validateTransition(before, game, 'Aldric'), /equipment instance|attachment/i);
 }
 const equipped = clone(before);
 equipCopy(equipped);
 assert.match(I.validateTransition(before, equipped, 'Lyra'), /owning Hero/i);
 assert.match(I.validateTransition(before, equipped), /owning Hero/i);
 assert.deepEqual(before, original);
});

test('ordinary sale, supply and slot behavior survive accessory compaction around an enhanced duplicate', () => {
 const before = fixture();
 before.equipped.Aldric.Accessory.push('EQ098');
 before.inventory.Aldric.shift();
 equipCopy(before, loose, 'Aldric', 'Accessory', 1);
 const after = clone(before);
 after.equipped.Aldric.Accessory.splice(0, 1);
 assert.equal(I.removeEquipped(after, 'Aldric', 'Accessory', 0), undefined);
 assert.deepEqual(I.equippedAt(after, 'Aldric', 'Accessory', 0), loose);
 assert.equal(I.equippedAt(after, 'Aldric', 'Accessory', 1), undefined);
 assert.equal(I.validateTransition(before, after, 'Aldric'), null);
 after.gold += R.salePrice(before, M.definition('EQ098'));
 assert.equal(R.inspect(before, resources(after), 'Aldric', resources(before)).kind, 'sale');
 const stripped = clone(after);
 delete stripped[I.field];
 assert.match(R.validate(before, resources(stripped), 'Aldric', resources(before)), /authorized transaction/i);
 const bought = clone(after);
 bought.inventory.Aldric.push(plain('EQ098'));
 bought.gold -= Number(M.definition('EQ098').value.split(' ')[0]);
 assert.equal(I.validateTransition(after, bought, 'Aldric'), null);
 assert.equal(R.inspect(after, resources(bought), 'Aldric', resources(after)).kind, 'purchase');
 assert.deepEqual(bought.equipmentDecks, before.equipmentDecks);
});

test('incompatible slots, protected bases and unapproved reserved IDs cannot become equipment instances', () => {
 for (const [id, attachment] of [['EQ098', 'XR013'], ['EQ117', 'XR020'], ['EQ076', 'XR016'], ['EQ002', 'XR014'], ['XR001', 'XR013']]) {
  assert.equal(I.validCopy(enhanced(id, attachment)), false, `${id} ${attachment}`);
 }
 const game = fixture();
 game.inventory.Lyra.push(enhanced('EQ037', 'XR013', 'dagger:1'));
 equipCopy(game, game.inventory.Lyra[0], 'Lyra', 'Offhand');
 assert.ok(I.collect(game));
 game.equipped.Lyra.Weapon = 'EQ046';
 assert.equal(I.collect(game), null);
});
