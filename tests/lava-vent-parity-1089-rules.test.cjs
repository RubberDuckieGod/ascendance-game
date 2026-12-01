'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const rules = require('../public/location-quest-rules-33627.js');
const statuses = require('../public/status-rules-33627.js');
const battlefield = require('../public/battlefield-support-v1071.js');

function fixture({hero = 'Garruk', level = 7, health = 6, conditions = [], elaraLevel, apart = false, furyUsed = false} = {}) {
 const unit = {hp: health, maxHp: 12, x: 0, y: 0, conditions: [...conditions], statusActivation33627: {start: `${hero}:turn`}};
 const game = {
  round: 3, phase: 'Hero Phase', partyHeroes: [hero], heroRuntimeStates: {[hero]: unit},
  levels: {[hero]: level}, campaign: {instanceId32537: 'VENT-TEST', currentQuest: 'Q003', day: 1},
  tiles: {'0,0': {id: 'L000', enemies: []}, '1,0': {id: 'L033', enemies: []}},
  heroAbilityRuntime3362: {round: furyUsed ? {'Garruk::Fury Sustained': 3} : {}, quest: {}, buffs: {}},
 };
 if (elaraLevel) {
  game.partyHeroes.push('Elara');
  game.heroRuntimeStates.Elara = {hp: 10, maxHp: 10, x: apart ? 1 : 0, y: 0, conditions: []};
  game.levels.Elara = elaraLevel;
 }
 return {game, unit};
}

const reveal = (game, hero = 'Garruk') => rules.lavaVentRevealDamage(game, hero, '1,0');

test('Bone Shield requires and sacrifices the chosen living Bone Servant in Mordren’s own Location', () => {
 const {game, unit} = fixture({hero: 'Mordren', health: 5, level: 2});
 const card = {id: 'H014-012', uid: 'bone-shield-copy'};
 unit.hand = [card];
 unit.actions = 1;
 const distant = structuredClone(game);
 assert.equal(battlefield.place(distant, '1,0'), true);
 assert.equal(reveal(distant, 'Mordren').choice, null);
 assert.equal(distant.heroRuntimeStates.Mordren.hp, 4);

 assert.equal(battlefield.place(game, '0,0'), true);
 assert.equal(battlefield.place(game, '0,0'), true);
 const [first, second] = battlefield.pieces(game);
 const unavailable = structuredClone(game);
 unavailable.heroRuntimeStates.Mordren.attackOnlyActions = 1;
 assert.equal(reveal(unavailable, 'Mordren').choice, null);
 assert.equal(battlefield.pieces(unavailable).length, 2);

 reveal(game, 'Mordren');
 const choice = rules.lavaVentChoice(game);
 assert.equal(choice.ability, 'Bone Shield');
 assert.deepEqual(choice.options.slice(1).map(option => option.boneId), [first.id, second.id]);
 const secondOption = `use:bone:${second.id}`;
 assert.equal(rules.resolveLavaVentChoice(game, 'Aldric', choice.id, secondOption, card.uid), null);
 assert.equal(rules.resolveLavaVentChoice(game, 'Mordren', choice.id, secondOption, 'wrong-copy'), null);
 const unavailableAfterOffer = structuredClone(game);
 battlefield.remove(unavailableAfterOffer, '0,0', second.id);
 assert.equal(rules.resolveLavaVentChoice(unavailableAfterOffer, 'Mordren', choice.id, secondOption, card.uid), null);
 assert.equal(unavailableAfterOffer.heroRuntimeStates.Mordren.actions, 1);

 const result = rules.resolveLavaVentChoice(game, 'Mordren', choice.id, secondOption, card.uid);
 assert.equal(result.damage, 0);
 assert.equal(result.boneSacrificed, second.id);
 assert.equal(unit.hp, 5);
 assert.equal(unit.actions, 0);
 assert.deepEqual(unit.hand, []);
 assert.deepEqual(unit.discard, [card]);
 assert.deepEqual(battlefield.pieces(game).map(piece => piece.id), [first.id]);
 assert.ok(game.boneRetired1071.includes(second.id));
 assert.equal(rules.resolveLavaVentChoice(game, 'Mordren', choice.id, secondOption, card.uid), null);
});

test('Dead Interpose protects a co-located Hero by sacrificing the exact local Bone Servant', () => {
 const {game, unit} = fixture({hero: 'Rowan', health: 5, level: 1});
 const card = {id: 'H014-013', uid: 'dead-interpose-copy'};
 const mordren = {hp: 12, maxHp: 12, x: 0, y: 0, actions: 1, conditions: [], hand: [card]};
 game.partyHeroes.push('Mordren');
 game.heroRuntimeStates.Mordren = mordren;
 game.levels.Mordren = 1;
 assert.equal(battlefield.place(game, '0,0'), true);
 const [bone] = battlefield.pieces(game);
 const distant = structuredClone(game);
 distant.heroRuntimeStates.Mordren.x = 1;
 const unprotected = reveal(distant, 'Rowan');
 assert.equal(unprotected.choice, null);
 assert.equal(distant.heroRuntimeStates.Rowan.hp, 4);
 assert.equal(battlefield.pieces(distant).length, 1);

 reveal(game, 'Rowan');
 const choice = rules.lavaVentChoice(game);
 assert.equal(choice.ability, 'Dead Interpose');
 assert.equal(choice.hero, 'Mordren');
 assert.equal(rules.resolveLavaVentChoice(game, 'Rowan', choice.id, `use:bone:${bone.id}`, card.uid), null);
 const result = rules.resolveLavaVentChoice(game, 'Mordren', choice.id, `use:bone:${bone.id}`, card.uid);
 assert.equal(result.savedBy, 'Dead Interpose');
 assert.equal(unit.hp, 5);
 assert.equal(mordren.actions, 0);
 assert.deepEqual(mordren.discard, [card]);
 assert.deepEqual(battlefield.pieces(game), []);
 assert.ok(game.boneRetired1071.includes(bone.id));
});

const damageEquipment = [
 ['EQ083', 'eq083:round', 3, 2],
 ['EQ085', 'eq085Enc', 'vent-encounter', 'old-encounter'],
 ['EQ096', 'eq096:round', 3, 2],
 ['EQ135', 'eq135:round', 3, 2],
 ['EQ137', 'eq137:round', 3, 2],
];

test('Lava Vent uses the printed equipped Fire, Hazard and one-damage protections on their existing scope', () => {
 for (const [id, key, current, expired] of damageEquipment) {
  const equipped = ({conditions = [], stamp = expired} = {}) => {
   const state = fixture({hero: 'Rowan', health: 1, level: 1, conditions});
   state.game.equipped = {Rowan: {Armor: id}};
   state.game.activeEncounter320 = {token: 'vent-encounter'};
   state.unit.equipmentLoot33612 = {[key]: stamp};
   return state;
  };

  const protectedHero = equipped();
  const receipt = reveal(protectedHero.game, 'Rowan');
  assert.equal(receipt.damage, 0, id);
  assert.equal(protectedHero.unit.hp, 1, id);
  assert.equal(protectedHero.unit.equipmentLoot33612[key], current, id);
  const stale = structuredClone(protectedHero.game);
  stale.heroRuntimeStates.Rowan.equipmentLoot33612[key] = expired;
  delete stale.lavaVentReveal33627;
  rules.preserve(protectedHero.game, stale);
  assert.equal(stale.heroRuntimeStates.Rowan.equipmentLoot33612[key], current, id);

  const spent = equipped({stamp: current});
  assert.equal(reveal(spent.game, 'Rowan').defeated, true, id);
  assert.equal(spent.unit.hp, 0, id);

  const alreadyProtected = equipped({conditions: ['Fireproof']});
  assert.equal(reveal(alreadyProtected.game, 'Rowan').damage, 0, id);
  assert.equal(alreadyProtected.unit.equipmentLoot33612[key], expired, id);
 }
});

test('Knight’s Plate reduces another co-located Hero’s Lava Vent damage only for its living wearer and applies only once this Round', () => {
 const protectedHero = fixture({hero: 'Rowan', health: 1, level: 1, elaraLevel: 1});
 protectedHero.game.equipped = {Elara: {Armor: 'EQ092'}};
 assert.equal(reveal(protectedHero.game, 'Rowan').damage, 0);
 assert.equal(protectedHero.unit.hp, 1);
 assert.equal(protectedHero.game.heroRuntimeStates.Elara.equipmentLoot33612['eq092:round'], 3);
 assert.equal(protectedHero.unit.equipmentLoot33612, undefined);

 for (const unavailable of ['apart', 'defeated', 'used']) {
  const state = fixture({hero: 'Rowan', health: 1, level: 1, elaraLevel: 1, apart: unavailable === 'apart'});
  state.game.equipped = {Elara: {Armor: 'EQ092'}};
  const ally = state.game.heroRuntimeStates.Elara;
  if (unavailable === 'defeated') ally.hp = 0;
  if (unavailable === 'used') ally.equipmentLoot33612 = {'eq092:round': 3};
  assert.equal(reveal(state.game, 'Rowan').defeated, true, unavailable);
 }
});

test('Lava Vent honors an already active Garruk floor or Unchained Rage mitigation', () => {
 const floor = fixture({health: 1, level: 1});
 floor.unit.avatarCardUntilRound33611 = floor.game.round;
 assert.equal(reveal(floor.game).damage, 0);
 assert.equal(floor.unit.hp, 1);

 const expired = fixture({health: 1, level: 1});
 expired.unit.avatarCardUntilRound33611 = expired.game.round - 1;
 assert.equal(reveal(expired.game).defeated, true);

 const rage = fixture({health: 1, level: 8, furyUsed: true});
 const key = 'Garruk::Unchained Rage Damage';
 rage.game.heroAbilityRuntime3362.buffs['Garruk::Unchained Rage'] = rage.game.round;
 assert.equal(reveal(rage.game).damage, 0);
 assert.equal(rage.unit.hp, 1);
 assert.equal(rage.game.heroAbilityRuntime3362.round[key], rage.game.round);
 const spent = fixture({health: 1, level: 8, furyUsed: true});
 spent.game.heroAbilityRuntime3362.buffs['Garruk::Unchained Rage'] = spent.game.round;
 spent.game.heroAbilityRuntime3362.round[key] = spent.game.round;
 assert.equal(reveal(spent.game).defeated, true);
});

test('Intercession uses the held exact card from one connected Location and cleanses the Hero for one Action', () => {
 const state = fixture({hero: 'Rowan', health: 1, level: 1, conditions: ['Poisoned', 'Inspired'], elaraLevel: 1, apart: true});
 const {game, unit} = state, elara = game.heroRuntimeStates.Elara;
 game.tiles['0,0'].edges = {E: true};
 game.tiles['1,0'].edges = {W: true};
 const card = {id: 'H003-010', uid: 'held-intercession'};
 elara.actions = 1;
 elara.hand = [card];
 const blocked = structuredClone(game);
 blocked.tiles['1,0'].edges = {};
 assert.equal(reveal(blocked, 'Rowan').defeated, true);

 reveal(game, 'Rowan');
 const choice = rules.lavaVentChoice(game);
 assert.equal(choice.ability, 'Intercession');
 assert.equal(choice.hero, 'Elara');
 assert.equal(rules.resolveLavaVentChoice(game, 'Elara', choice.id, 'use', 'other-card'), null);
 assert.equal(rules.resolveLavaVentChoice(game, 'Elara', choice.id, 'use', card.uid).savedBy, 'Intercession');
 assert.equal(unit.hp, 1);
 assert.deepEqual(unit.conditions, []);
 assert.equal(elara.actions, 0);
 assert.equal(elara.x, 1);
 assert.deepEqual(elara.discard, [card]);
});

test('the equipped Wand of the Phoenix can be discarded once per campaign to revive and cleanse its owner', () => {
 const state = fixture({hero: 'Rowan', health: 1, level: 1, conditions: ['Knocked Down', 'Poisoned', 'Inspired'], elaraLevel: 1});
 const {game, unit} = state;
 unit.maxHp = 11;
 game.equipped = {Rowan: {Weapon: 'EQ075', Armor: 'EQ086'}};
 game.inventory = {Rowan: [{id: 'EQ075', kind: 'equipment', qty: 1}]};
 const unequipped = structuredClone(game);
 unequipped.equipped.Rowan.Weapon = null;
 assert.equal(reveal(unequipped, 'Rowan').defeated, true);

 reveal(game, 'Rowan');
 const choice = rules.lavaVentChoice(game);
 assert.equal(choice.ability, 'Wand of the Phoenix');
 assert.equal(choice.hero, 'Rowan');
 assert.equal(rules.resolveLavaVentChoice(game, 'Elara', choice.id, 'use'), null);
 const receipt = rules.resolveLavaVentChoice(game, 'Rowan', choice.id, 'use');
 assert.deepEqual(receipt.equipmentDiscarded, {hero: 'Rowan', id: 'EQ075', slot: 'Weapon'});
 assert.equal(unit.hp, 6);
 assert.deepEqual(unit.conditions, ['Inspired']);
 assert.equal(game.equipped.Rowan.Weapon, null);
 assert.equal(game.inventory.Rowan[0].qty, 1);
 assert.equal(game.campaign.phoenixWandSpent33627, true);
 assert.equal(game.campaign.heroFates.Rowan, undefined);

 const next = structuredClone(game);
 next.campaign.currentQuest = 'Q004';
 delete next.campaign.phoenixWandSpent33627;
 next.heroRuntimeStates.Rowan.hp = 1;
 delete next.heroRuntimeStates.Rowan.equipmentLoot33612;
 next.equipped.Rowan.Weapon = 'EQ075';
 rules.preserve(game, next, {freshAttempt: true});
 assert.equal(next.campaign.phoenixWandSpent33627, true);
 assert.equal(reveal(next, 'Rowan').defeated, true);
});

const paidDamageCards = [
 ['Elara', 'H003-008', 'Rowan', "Guardian's Blessing"],
 ['Seraphine', 'H006-017', 'Rowan', 'Divine Intercession'],
 ['Mira', 'H010-017', 'Rowan', 'Energy Shield'],
 ['Garruk', 'H012-013', 'Garruk', 'Ignore the Pain'],
 ['Veyra', 'H013-015', 'Veyra', 'Soul Shield'],
 ['Asha', 'H016-015', 'Rowan', 'Protective Ancestor'],
];

function paidDamageFixture(owner, cardId, target, health = 5) {
 const state = fixture({hero: target, health, level: 1});
 const {game, unit} = state;
 const card = {id: cardId, uid: `held-${cardId}`};
 let payer = unit;
 if (owner !== target) {
  game.partyHeroes.push(owner);
  payer = {hp: 9, maxHp: 9, x: 0, y: 0, conditions: []};
  if (owner === 'Seraphine') game.seraphine = payer;
  else game.heroRuntimeStates[owner] = payer;
 }
 payer.actions = 1;
 if (owner === 'Seraphine') game.seraphineHand = [card];
 else payer.hand = [card];
 return {...state, payer, card};
}

test('the six printed damage Reactions can prevent a nonlethal hit only after their exact owner pays and discards', () => {
 for (const [owner, cardId, target, ability] of paidDamageCards) {
  const {game, unit, payer, card} = paidDamageFixture(owner, cardId, target);
  const receipt = reveal(game, target);
  assert.equal(unit.hp, 5, ability);
  const choice = rules.lavaVentChoice(game);
  assert.equal(choice.ability, ability);
  assert.equal(choice.hero, owner);
  assert.equal(rules.resolveLavaVentChoice(game, 'Aldric', choice.id, 'use', card.uid), null);
  assert.equal(rules.resolveLavaVentChoice(game, owner, choice.id, 'use', card.uid + '-wrong'), null);
  assert.equal(payer.actions, 1);
  assert.equal(rules.resolveLavaVentChoice(game, owner, choice.id, 'use', card.uid).savedBy, ability);
  assert.equal(payer.actions, 0);
  assert.equal(unit.hp, 5);
  assert.equal(receipt.damage, 0);
  assert.deepEqual(owner === 'Seraphine' ? game.seraphineDiscard : payer.discard, [card]);
  assert.equal(statuses.has(unit, 'Inspired'), cardId === 'H003-008');
 }
});

test('declining a damage Reaction commits the hit once, and a lethal hit then checks defeat prevention', () => {
 const {game, unit, payer, card} = paidDamageFixture('Elara', 'H003-008', 'Rowan');
 reveal(game, 'Rowan');
 const choice = rules.lavaVentChoice(game);
 assert.equal(rules.resolveLavaVentChoice(game, 'Elara', choice.id, 'decline', card.uid), null);
 assert.equal(rules.resolveLavaVentChoice(game, 'Elara', choice.id, 'decline').damage, 1);
 assert.equal(unit.hp, 4);
 assert.equal(payer.actions, 1);
 assert.deepEqual(payer.hand, [card]);
 assert.equal(reveal(game, 'Rowan').damage, 1);
 assert.equal(unit.hp, 4);

 const lethal = paidDamageFixture('Elara', 'H003-008', 'Rowan', 1);
 lethal.game.equipped = {Rowan: {Weapon: 'EQ012'}};
 reveal(lethal.game, 'Rowan');
 const deferred = rules.lavaVentChoice(lethal.game);
 assert.equal(lethal.unit.equipmentLoot33612, undefined);
 const saved = rules.resolveLavaVentChoice(lethal.game, 'Elara', deferred.id, 'decline');
 assert.equal(saved.savedBy, "Hero's Resolve");
 assert.equal(lethal.unit.hp, 1);
 assert.equal(lethal.unit.equipmentLoot33612['EQ012death:enc'], 'Q003:1:0');
});

test('Lava Vent Fire protection precedes first damage reduction, and only actual damage grants Greater Bloodrage', () => {
 for (const sample of [
  {conditions: ['Fireproof'], hp: 6, damage: 0, fury: undefined, bloodrage: undefined},
  {conditions: ['Barrier'], hp: 6, damage: 0, fury: undefined, bloodrage: undefined},
  {conditions: [], hp: 6, damage: 0, fury: 3, bloodrage: undefined},
  {conditions: [], furyUsed: true, hp: 5, damage: 1, fury: 3, bloodrage: 3},
 ]) {
  const {game, unit} = fixture(sample);
  const receipt = reveal(game);
  assert.equal(receipt.damage, sample.damage);
  assert.equal(unit.hp, sample.hp);
  assert.equal(game.heroAbilityRuntime3362.round['Garruk::Fury Sustained'], sample.fury);
  assert.equal(game.heroAbilityRuntime3362.buffs['Garruk::Bloodrage'], sample.bloodrage);
  const after = structuredClone(game);
  assert.deepEqual(reveal(game), receipt);
  assert.deepEqual(game, after);
 }
});

test('lethal Lava Vent is deferred for Garruk’s own Unbreakable Rage, with no damage or Bloodrage on acceptance', () => {
 const {game, unit} = fixture({health: 1, level: 12, furyUsed: true});
 const receipt = reveal(game), choice = rules.lavaVentChoice(game);
 assert.equal(unit.hp, 1);
 assert.equal(choice.hero, 'Garruk');
 assert.equal(choice.ability, 'Unbreakable Rage');
 assert.equal(rules.resolveLavaVentChoice(game, 'Elara', choice.id, 'use'), null);
 assert.equal(rules.resolveLavaVentChoice(game, 'Garruk', choice.id, 'unoffered'), null);
 const accepted = rules.resolveLavaVentChoice(game, 'Garruk', choice.id, 'use');
 assert.equal(accepted.id, receipt.id);
 assert.equal(accepted.savedBy, 'Unbreakable Rage');
 assert.equal(accepted.damage, 0);
 assert.equal(unit.hp, 1);
 assert.equal(unit.statusActivation33627.start, 'Garruk:turn');
 assert.equal(game.heroAbilityRuntime3362.quest['Garruk::Unbreakable Rage'], true);
 assert.equal(game.heroAbilityRuntime3362.buffs['Garruk::Bloodrage'], undefined);
 assert.equal(rules.resolveLavaVentChoice(game, 'Garruk', choice.id, 'use'), null);
});

test('co-located Elara can return another defeated Hero only once, using the restored choice', () => {
 const {game} = fixture({hero: 'Rowan', level: 1, health: 1, elaraLevel: 6});
 reveal(game, 'Rowan');
 const restored = JSON.parse(JSON.stringify(game));
 const choice = rules.lavaVentChoice(restored);
 assert.equal(choice.hero, 'Elara');
 assert.equal(choice.ability, 'Miracle');
 assert.equal(rules.resolveLavaVentChoice(restored, 'Rowan', choice.id, 'use'), null);
 assert.equal(rules.resolveLavaVentChoice(restored, 'Elara', choice.id + '-stale', 'use'), null);
 const resolved = rules.resolveLavaVentChoice(restored, 'Elara', choice.id, 'use');
 assert.equal(resolved.savedBy, 'Miracle');
 assert.equal(restored.heroRuntimeStates.Rowan.hp, 3);
 assert.equal(restored.heroRuntimeStates.Rowan.statusActivation33627.start, 'Rowan:turn');
 assert.equal(restored.heroAbilityRuntime3362.quest['Elara::Miracle'], true);
 assert.equal(rules.resolveLavaVentChoice(restored, 'Elara', choice.id, 'use'), null);

 const apart = fixture({hero: 'Rowan', level: 1, health: 1, elaraLevel: 6, apart: true});
 assert.equal(reveal(apart.game, 'Rowan').defeated, true);
 assert.equal(rules.lavaVentChoice(apart.game), null);
 assert.equal(apart.unit.hp, 0);
});

test('Miracle Weaver can prevent the defeat and clear only the offered harmful Condition', () => {
 const {game, unit} = fixture({hero: 'Rowan', level: 1, health: 1, elaraLevel: 15, conditions: ['Marked', 'Weakened', 'Inspired']});
 reveal(game, 'Rowan');
 const choice = rules.lavaVentChoice(game);
 assert.equal(choice.ability, 'Miracle Weaver');
 assert.deepEqual(choice.options.map(option => option.id), ['decline', 'use:Marked', 'use:Weakened']);
 const result = rules.resolveLavaVentChoice(game, 'Elara', choice.id, 'use:Marked');
 assert.equal(result.savedBy, 'Miracle Weaver');
 assert.equal(unit.hp, 2);
 assert.equal(statuses.has(unit, 'Marked'), false);
 assert.equal(statuses.has(unit, 'Weakened'), true);
 assert.equal(statuses.has(unit, 'Inspired'), true);
 assert.equal(game.campaign.levelRuntime3360.hero.Elara.used.miracleWeaver, true);
 assert.equal(game.heroAbilityRuntime3362.quest['Elara::Miracle'], undefined);
});

test('the equipped Blade of Ascendance and Phoenix Bow honor their existing encounter use records', () => {
 for (const id of ['EQ012', 'EQ050']) {
  for (const spent of [false, true]) {
   const {game, unit} = fixture({hero: 'Rowan', level: 1, health: 1});
   game.equipped = {Rowan: {Weapon: id}};
   game.activeEncounter320 = {token: 'EXISTING-ENCOUNTER'};
   const key = `${id}death:enc`;
   if (spent) unit.equipmentLoot33612 = {[key]: game.activeEncounter320.token};
   const result = reveal(game, 'Rowan');
   assert.equal(result.defeated, spent, id);
   assert.equal(unit.hp, spent ? 0 : 1, id);
   assert.equal(unit.equipmentLoot33612[key], game.activeEncounter320.token, id);
   assert.equal(rules.lavaVentChoice(game), null, id);
   const settled = structuredClone(game);
   assert.deepEqual(reveal(game, 'Rowan'), result, id);
   assert.deepEqual(game, settled, id);
  }
 }
});

test('Garruk’s held Too Angry to Fall pays one Action and requires the exact offered copy', () => {
 const reaction = {id: 'H012-014', uid: 'rage-reaction-copy', name: 'Too Angry to Fall', cost: 1, speed: 'Reaction'};
 const other = {id: 'H012-013', uid: 'other-reaction-copy', name: 'Another Reaction', cost: 1, speed: 'Reaction'};
 const short = fixture({health: 1, level: 1});
 Object.assign(short.unit, {actions: 0, hand: [reaction], discard: []});
 assert.equal(reveal(short.game).defeated, true);
 assert.equal(rules.lavaVentChoice(short.game), null);
 assert.deepEqual(short.unit.hand, [reaction]);

 const {game, unit} = fixture({health: 1, level: 1});
 Object.assign(unit, {actions: 1, hand: [reaction], discard: []});
 reveal(game);
 const choice = rules.lavaVentChoice(game);
 assert.equal(choice.ability, reaction.name);
 assert.equal(choice.cardId, reaction.id);
 assert.equal(choice.cardUid, reaction.uid);
 unit.hand.push(other);
 assert.equal(rules.resolveLavaVentChoice(game, 'Garruk', choice.id, 'use', other.uid), null);
 assert.equal(unit.actions, 1);
 assert.deepEqual(unit.hand, [reaction, other]);
 assert.equal(rules.resolveLavaVentChoice(game, 'Garruk', choice.id, 'use', reaction.uid).savedBy, reaction.name);
 assert.equal(unit.hp, 1);
 assert.equal(unit.actions, 0);
 assert.deepEqual(unit.hand, [other]);
 assert.deepEqual(unit.discard, [reaction]);
 assert.equal(rules.resolveLavaVentChoice(game, 'Garruk', choice.id, 'use', reaction.uid), null);
});

test('Elara cannot offer Divine Intervention without two ordinary Actions', () => {
 for (const [actions, attackOnlyActions] of [[1, 0], [2, 1]]) {
  const {game, unit} = fixture({hero: 'Rowan', level: 1, health: 1, elaraLevel: 1, apart: true});
  const card = {id: 'H003-020', uid: 'intervention-copy', name: 'Divine Intervention', speed: 'Reaction', cost: 2};
  const elara = game.heroRuntimeStates.Elara;
  Object.assign(elara, {actions, attackOnlyActions, hand: [card], discard: []});
  assert.equal(reveal(game, 'Rowan').defeated, true);
  assert.equal(unit.hp, 0);
  assert.equal(rules.lavaVentChoice(game), null);
  assert.equal(elara.actions, actions);
  assert.deepEqual(elara.hand, [card]);
 }
});

test('a spent Phoenix Heart stays spent for the Campaign across Quest changes', () => {
 const {game, unit} = fixture({hero: 'Rowan', level: 1, health: 1, elaraLevel: 1});
 const heart = {key: 'loot:LT157', id: 'LT157', kind: 'loot', qty: 1};
 game.inventory = {Elara: [heart]};
 reveal(game, 'Rowan');
 const offer = rules.lavaVentChoice(game);
 assert.equal(offer.hero, 'Elara');
 assert.equal(offer.itemId, 'LT157');
 assert.equal(rules.resolveLavaVentChoice(game, 'Rowan', offer.id, 'use'), null);
 assert.equal(rules.resolveLavaVentChoice(game, 'Elara', offer.id, 'use').savedBy, 'Phoenix Heart');
 assert.equal(unit.hp, 12);
 assert.equal(game.campaign.phoenixHeartSpent33612, true);
 assert.deepEqual(game.inventory.Elara, [heart]);

 game.campaign.currentQuest = 'Q009';
 unit.hp = 1;
 assert.equal(reveal(game, 'Rowan').defeated, true);
 assert.equal(rules.lavaVentChoice(game), null);
 assert.equal(unit.hp, 0);
 assert.deepEqual(game.inventory.Elara, [heart]);
});
