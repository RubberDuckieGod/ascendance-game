'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const encounters = require('../public/encounter-effects-v1070.js');
const downtime = require('../public/downtime-rules-33622.js');
const transition = require('../public/quest-transition-rules-33626.js');

const hero = 'Aldric';
const item = id => ({ key: `loot:${id}`, kind: 'loot', id, qty: 1 });

function crypt() {
  return {
    phase: 'Hero Phase', round: 1, partyHeroes: [hero], activeHero: hero, hero: { x: 0, y: 0 }, hp: 14, actions: 2,
    campaign: { currentQuest: 'Q021', activeEvent: 'WE007', instanceId32537: 'first-king', day: 1 },
    tiles: { '0,0': { id: 'L083', name: 'Royal Catacombs', terrain: 'Crypt', type: 'Catacombs',
      traits: ['Underground', 'Crypt', 'Royal'], edges: {}, enemies: [], revealed: true, visited: true } },
    inventory: { [hero]: [] }, partyQuestItems: [], lootDeck: ['LT151', 'LT031'], lootDiscard: [],
    equipmentDecks: { Legendary: ['EQ043'] }, reputation: 1, gold: 9, encDeck: [], encDiscard: [],
  };
}

test('The Royal Catacombs moves one available physical LT151 and gives +2 party Reputation exactly once', () => {
  const game = crypt();
  const crown = encounters.takeFirstKingCrown(game, hero, game.tiles['0,0']);
  assert.deepEqual(crown, { hero, locationId: 'L083', quest: 'Q021', reputation: 2 });
  assert.deepEqual(game.inventory[hero], [item('LT151')]);
  assert.deepEqual(game.lootDeck, ['LT031']);
  assert.equal(game.gold, 9);
  assert.equal(game.actions, 2);
  assert.equal(game.reputation, 3);
  assert.deepEqual(game.firstKingCrown1061, crown);
  assert.equal(game.lootAcquired321.LT151, true);
  assert.deepEqual(transition.canonicalResources(game, 'Q023').values.firstKingCrown1061, crown);

  const saved = structuredClone(game);
  game.lootDeck.push('LT151');
  game.inventory[hero] = [];
  encounters.preserveFirstKingCrown(saved, game);
  const before = structuredClone(game);
  assert.equal(encounters.takeFirstKingCrown(game, hero, game.tiles['0,0']), null);
  assert.deepEqual(game, before);
});

test('LT151 leaves invalid, exhausted, multiply stocked, reserved and already held sources untouched', () => {
  const cases = [
    game => { game.tiles['0,0'].id = 'L079'; },
    game => { game.tiles['0,0'].terrain = 'Ruins'; },
    game => { game.tiles['0,0'].revealed = false; },
    game => { game.hp = 0; },
    game => { game.lootDeck = ['LT031']; },
    game => { game.lootDeck = [{ id: 'LT151', qty: 2 }]; },
    game => { game.lootDeck = [{ id: 'LT151', sealed: true }]; },
    game => { game.fixedLootDeck = true; },
    game => { game.inventory.Rowan = [item('LT151')]; },
    game => { game.lootAcquired321 = { LT151: true }; },
  ];
  for (const change of cases) {
    const game = crypt();
    change(game);
    const before = structuredClone(game);
    assert.equal(encounters.takeFirstKingCrown(game, hero, game.tiles['0,0']), null);
    assert.deepEqual(game, before);
  }
  const game = crypt();
  game.lootDeck = [{ id: 'LT151', qty: 1 }, 'LT031'];
  game.reputation = 5;
  assert.equal(encounters.takeFirstKingCrown(game, hero, game.tiles['0,0']).reputation, 1);
  assert.equal(game.reputation, 6);
});

function forge() {
  const game = crypt();
  encounters.takeFirstKingCrown(game, hero, game.tiles['0,0']);
  game.inventory[hero].push(item('LT097'), item('LT105'));
  game.partyHeroes.push('Rowan');
  game.inventory.Rowan = [item('LT155')];
  Object.assign(game.campaign, {
    currentQuest: 'Q036', activeEvent: 'WE012', downtime: true, questStatus: { Q036: 'Completed' },
    c3MountainHeartChoice: 'Harmonize', lastQuestOutcome: { quest: 'Q036', day: 1, outcome: 'Completed' },
    history: [{ quest: 'Q036', event: 'WE012', day: 1, outcome: 'Completed' }],
    professionMastery3280: { Enchanting: 10 }, downtimeActivities3252: { [hero]: { type: 'Craft', profession: 'Enchanting' } },
  });
  game.campaign.downtimeActivityToken3252 = downtime.token(game);
  return game;
}

test('CR117 reserves the stocked King’s Mercy at the Legendary Forge and consumes the Crown but retains the Ember', () => {
  const row = downtime.recipe('CR117');
  assert.deepEqual([row.tier, row.tool, row.actions, row.gold, row.resultId, row.unlock],
    ['V', 'Legendary Forge', 8, 0, 'EQ043', 'Own LT151 and LT155']);
  assert.deepEqual(row.materials.map(({ id, qty }) => [id, qty]), [['LT151', 1], ['LT097', 1], ['LT105', 1]]);
  const game = forge();
  const result = downtime.craft(game, hero, row.id, { craftSite: 'L089' });
  assert.equal(result.error, undefined);
  assert.equal(result.goldSpent, 0);
  assert.equal(game.gold, 9);
  assert.equal(game.actions, 2);
  assert.equal(game.reputation, 3);
  assert.equal(game.firstKingCrown1061.locationId, 'L083');
  assert.deepEqual(game.inventory[hero], [{ key: 'equipment:EQ043', kind: 'equipment', id: 'EQ043', qty: 1 }]);
  assert.deepEqual(game.inventory.Rowan, [item('LT155')]);
  assert.deepEqual(game.lootDiscard, ['LT151', 'LT097', 'LT105']);
  assert.deepEqual(game.equipmentDecks.Legendary, []);
});

test('CR117 cannot pay without the physical Crown, available EQ043, a functioning Forge or party-held Ember', () => {
  const checks = [
    [g => { g.equipmentDecks.Legendary = []; }, /available card in the Legendary Equipment Deck/],
    [g => { g.inventory[hero] = g.inventory[hero].filter(row => row.id !== 'LT151'); }, /Own LT151 and LT155/],
    [g => { g.inventory.Rowan = []; }, /Own LT151 and LT155/],
    [g => { g.campaign.questStatus.Q036 = 'Available'; }, /functioning High Forge/],
    [g => { g.campaign.facilityChanges = { L089: { disabled: ['Legendary Forge'] } }; }, /functioning High Forge/],
  ];
  for (const [adjust, error] of checks) {
    const game = forge();
    adjust(game);
    const before = structuredClone(game);
    assert.match(downtime.craft(game, hero, 'CR117', { craftSite: 'L089' }).error, error);
    assert.deepEqual(game, before);
  }
});
