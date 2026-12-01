'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const stash = require('../public/party-stash-rules-1061.js');

const definitions = {
 'equipment:EQ037': {},
 'equipment:EQ098': {},
 'equipment:TEST-BOUND': {bound: true},
 'loot:LT002': {},
 'loot:LT055': {},
 'loot:LT118': {quest: true},
 'loot:TEST-PERSONAL': {personal: true},
 'loot:TEST-DESTROYED': {destroyOnDeath: true},
};
const item = (kind, id, qty = 1) => ({key: `${kind}:${id}`, kind, id, qty});
const loot = (id, qty) => item('loot', id, qty);
const equipment = id => item('equipment', id);
const options = (deathReceiptId = 'death:1', extra = {}) => ({
 deathReceiptId,
 defeatResolved: true,
 definition: (kind, id) => definitions[`${kind}:${id}`],
 ...extra,
});

function game() {
 return {
  partyHeroes: ['Aldric', 'Lyra'],
  hp: 8,
  hero: {x: 0, y: 0},
  lyra: {hp: 0, x: 1, y: 0},
  levels: {Lyra: 7},
  xp: {Lyra: 640},
  inventory: {Aldric: [loot('LT002')], Lyra: [loot('LT002', 2), loot('LT055'), loot('LT118')]},
  equipped: {Aldric: {}, Lyra: {Weapon: 'EQ037', Offhand: 'EQ037', Accessory: ['EQ098']}},
  partyQuestItems: ['LT118'],
  lootDeck: ['LT002', 'LT055'],
  equipmentDecks: {Common: ['EQ037']},
  campaign: {
   instanceId32537: 'party-1', currentQuest: 'Q003', day: 4,
   heroFates: {Lyra: {status: 'Lost', quest: 'Q003', day: 4, deathReceiptId: 'death:1', cause: 'Enemy Attack', locationKey: '1,0'}},
  },
 };
}

test('confirmed death moves actual bag stacks and each equipped copy into the Party Stash', () => {
 const g = game();
 const {receipt} = stash.recover(g, 'Lyra', options());
 assert.deepEqual(JSON.parse(receipt.key), ['party-1', 'Lyra', 1, 'death:1']);
 assert.deepEqual(receipt.recovered.map(row => row.item), [loot('LT002', 2), loot('LT055'), equipment('EQ037'), equipment('EQ037'), equipment('EQ098')]);
 assert.equal(new Set(receipt.recovered.map(row => row.id)).size, 5);
 assert.deepEqual(receipt.recovered.slice(2).map(row => row.origin.slot), ['Weapon', 'Offhand', 'Accessory']);
 assert.deepEqual(stash.snapshot(g).items, receipt.recovered);
 assert.deepEqual(g.inventory, {Aldric: [loot('LT002')], Lyra: [loot('LT118')]});
 assert.deepEqual(g.equipped.Lyra, {Weapon: null, Armor: null, Shield: null, Offhand: null, Accessory: []});
 assert.deepEqual(g.partyQuestItems, ['LT118']);
 assert.deepEqual(g.lootDeck, ['LT002', 'LT055']);
 assert.deepEqual(g.equipmentDecks, {Common: ['EQ037']});
 assert.deepEqual([receipt.level, receipt.xp, receipt.quest, receipt.day, receipt.cause, receipt.locationKey], [7, 640, 'Q003', 4, 'Enemy Attack', '1,0']);
 assert.deepEqual([g.levels.Lyra, g.xp.Lyra], [7, 640]);
});

test('legacy decimal Loot counts survive a settled death without losing copy metadata', () => {
 const g = game();
 g.inventory.Lyra[0] = {...loot('LT002', '2'), bound: true};
 g.inventory.Lyra[1].qty = '03';
 const {receipt} = stash.recover(g, 'Lyra', options());
 assert.deepEqual(receipt.recovered[0].item, loot('LT055', 3));
 assert.deepEqual(receipt.retained[0].item, {...loot('LT002', 2), bound: true});
 assert.deepEqual(g.inventory.Lyra, [{...loot('LT002', 2), bound: true}, loot('LT118')]);
 assert.equal(stash.recover(g, 'Lyra', options()).duplicate, true);
});

test('Downed, living, foreign, and unsettled Hero states cannot transfer any item', () => {
 for (const change of ['downed', 'living', 'unsettled', 'wrong receipt', 'foreign']) {
  const g = game();
  let hero = 'Lyra';
  let opts = options();
  if (change === 'downed') g.campaign.heroFates.Lyra.status = 'Downed';
  if (change === 'living') g.lyra.hp = 1;
  if (change === 'unsettled') opts = options('death:1', {defeatResolved: false});
  if (change === 'wrong receipt') opts = options('death:2');
  if (change === 'foreign') hero = 'Rowan';
  const before = structuredClone(g);
  assert.match(stash.recover(g, hero, opts).error, /Party Stash/, change);
  assert.deepEqual(g, before, change);
 }
});

test('Quest-controlled, bound, personal, destroyed and unresolved items honor their restrictions', () => {
 const g = game();
 g.inventory.Lyra.push(loot('TEST-PERSONAL'), loot('TEST-DESTROYED'), loot('LT999'));
 g.equipped.Lyra.Accessory.push('TEST-BOUND');
 const {receipt} = stash.recover(g, 'Lyra', options());
 assert.deepEqual(receipt.retained.map(row => [row.item.id, row.reason]), [
  ['LT118', 'Quest Item'], ['TEST-PERSONAL', 'bound or personal'],
  ['LT999', 'item definition unavailable'], ['TEST-BOUND', 'bound or personal'],
 ]);
 assert.deepEqual(receipt.destroyed.map(row => row.item.id), ['TEST-DESTROYED']);
 assert.deepEqual(g.inventory.Lyra.map(row => row.id), ['LT118', 'TEST-PERSONAL', 'LT999', 'TEST-BOUND']);
 assert.deepEqual(g.equipped.Lyra.Accessory, []);
 assert.ok(!stash.snapshot(g).items.some(row => ['LT118', 'TEST-PERSONAL', 'TEST-DESTROYED', 'LT999', 'TEST-BOUND'].includes(row.item.id)));
});

test('recovery receipt survives reload/retry and returned records cannot mutate the ledger', () => {
 const g = game();
 delete g.campaign.heroFates.Lyra.deathReceiptId;
 const {receipt} = stash.recover(g, 'Lyra', options());
 receipt.recovered[0].item.qty = 999;
 const view = stash.snapshot(g);
 view.items.length = 0;
 const restored = JSON.parse(JSON.stringify(g));
 restored.campaign.downtime = true;
 restored.campaign.lastQuestOutcome = {quest: 'Q003', outcome: 'Failed', day: 4};
 const before = structuredClone(restored);
 const replay = stash.recover(restored, 'Lyra', options());
 assert.equal(replay.duplicate, true);
 assert.equal(replay.receipt.recovered[0].item.qty, 2);
 assert.match(stash.recover(restored, 'Lyra', options('death:not-a-new-fate')).error, /confirmed permanent death/);
 assert.deepEqual(restored, before);
 assert.equal(stash.snapshot(restored).items.length, 5);
});

test('memorial history comes only from an explicit Hero-instance death record', () => {
 const g = game();
 g.campaign.history = [{quest: 'Q001', outcome: 'Completed', heroes32548: ['Lyra']}];
 const {receipt} = stash.recover(g, 'Lyra', options());
 assert.equal(Object.hasOwn(receipt, 'completedQuests'), false);
 assert.equal(Object.hasOwn(receipt, 'at'), false);

 const recorded = game();
 Object.assign(recorded.campaign.heroFates.Lyra, {at: '2026-11-30T13:00:00Z', completedQuests: ['Q002', 'Q002', 'Unknown']});
 const result = stash.recover(recorded, 'Lyra', options());
 assert.deepEqual(result.receipt.completedQuests, ['Q002']);
 assert.equal(result.receipt.at, '2026-11-30T13:00:00Z');
});

test('replacement identity changes only after a confirmed replacement and never grants new gear', () => {
 const g = game();
 const {receipt} = stash.recover(g, 'Lyra', options());
 assert.match(stash.registerReplacement(g, 'Lyra', {priorReceiptKey: receipt.key}).error, /confirmed/);
 g.campaign.heroFates.Lyra = {status: 'Replacement', quest: 'Q003', day: 4};
 g.inventory.Lyra = [loot('LT002')];
 g.equipped.Lyra.Weapon = 'EQ037';
 assert.deepEqual(stash.registerReplacement(g, 'Lyra', {priorReceiptKey: receipt.key}), {heroInstance: 2});
 assert.deepEqual(stash.registerReplacement(g, 'Lyra', {priorReceiptKey: receipt.key}), {duplicate: true, heroInstance: 2});
 assert.deepEqual(g.inventory.Lyra, [loot('LT002')]);
 assert.equal(g.equipped.Lyra.Weapon, 'EQ037');
 assert.equal(stash.recover(g, 'Lyra', options()).duplicate, true);

 g.campaign.heroFates.Lyra = {status: 'Lost', quest: 'Q004', day: 5, deathReceiptId: 'death:2'};
 const later = stash.recover(g, 'Lyra', options('death:2'));
 assert.deepEqual(JSON.parse(later.receipt.key), ['party-1', 'Lyra', 2, 'death:2']);
 assert.equal(stash.snapshot(g).items.length, 7);
});

test('memorials use newly earned Quest rewards from the same campaign and Hero instance', () => {
 const rewards = require('../public/quest-rewards-rules-33622.js');
 const g = game(), c = g.campaign;
 c.activeEvent = 'WE001';
 c.questStatus = {Q001: 'Completed', Q003: 'Available'};
 c.history = [{event:'WE001', quest:'Q001', outcome:'Completed', day:1, heroes32548:['Lyra']}];
 c.questRewardReceipts33622 = {
  older: {instance:'party-1', quest:'Q001', xpByHero:{Lyra:100}},
  elsewhere: {instance:'another-campaign', quest:'Q002', heroInstances1061:{Lyra:1}},
 };
 g.lyra.hp = 5;
 const completed = structuredClone(g);
 completed.campaign.lastQuestOutcome = {quest:'Q003', outcome:'Completed', day:4};
 completed.campaign.questStatus.Q003 = 'Completed';
 completed.campaign.history.push({event:'WE001', quest:'Q003', outcome:'Completed', day:4});
 assert.ok(rewards.awardTransition(g, completed, {actor:'Lyra', turnHero:'Lyra'}).changed);
 g.lyra.hp = 0;
 const {receipt} = stash.recover(g, 'Lyra', options());
 assert.deepEqual(receipt.completedQuests, ['Q003']);

 c.heroFates.Lyra = {status:'Replacement', quest:'Q004', day:5};
 assert.deepEqual(stash.registerReplacement(g,'Lyra',{priorReceiptKey:receipt.key}),{heroInstance:2});
 g.lyra.hp = 5;
 const next = {quest:'Q004', event:'WE002', day:5};
 stash.recordSoloCompletion(g,next,stash.participatingInstances(g,['Lyra']));
 g.lyra.hp = 0;
 c.heroFates.Lyra = {status:'Lost', quest:'Q005', day:6, deathReceiptId:'death:2'};
 const later = stash.recover(g, 'Lyra', options('death:2'));
 assert.deepEqual(later.receipt.completedQuests, ['Q004']);
 assert.deepEqual(stash.snapshot(g).receipts[receipt.key].completedQuests, ['Q003']);
});

test('malformed legacy ownership is rejected atomically', () => {
 for (const invalid of [-1, '2.5', '0', true, '9007199254740992']) {
  const g = game();
  g.inventory.Lyra.push(loot('LT055', invalid));
  const before = structuredClone(g);
  assert.match(stash.recover(g, 'Lyra', options()).error, /owned items/);
  assert.deepEqual(g, before);
 }
});
