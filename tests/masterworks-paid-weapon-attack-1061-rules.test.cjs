'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const paid = require('../server/masterworks-paid-weapon-attack-1061.js');
const dragonfire = require('../server/masterworks-dragonfire-1061.js');
const instances = require('../public/equipment-instances-1061.js');
const status = require('../public/status-rules-33627.js');
const world = require('../public/enemy-world-v1074.js');

const playtest = {playtest: true, random: () => 0};
const enemy = (id, hp = 8) => ({roomEnemyId3301: id, enemyId: 'E001', hp, max: 8, armor: 1, conditions: []});
const clone = value => JSON.parse(JSON.stringify(value));

function fixture() {
 const token = 'masterworks-attack:Q003:2:7:1:Aldric:1';
 const game = {partyHeroes: ['Aldric', 'Lyra'], round: 1, phase: 'Hero Phase', hp: 12, actions: 3, hero: {x: 0, y: 0},
  lyra: {x: 0, y: 0, hp: 8, actions: 0}, levels: {Aldric: 1}, partyQuestItems: [], questTransitionAuthority33626: {epoch: 7},
  campaign: {instanceId32537: 'masterworks-attack', day: 2, currentQuest: 'Q003', masterworksDowntime1061: true, masterworksDowntimeAuthority1061: 'masterworks-attack'},
  roomAuthority3300: {phase: 'Hero Phase', round: 1, started: {Aldric: true}, turnHero: 'Aldric', actions: {Aldric: 3}, activationSeq: 1},
  inventory: {Aldric: [], Lyra: []}, equipped: {Aldric: {Weapon: 'EQ003', Shield: 'EQ078', Armor: 'EQ086', Accessory: []}, Lyra: {Weapon: 'EQ037'}},
  tiles: {'0,0': {id: 'L000', revealed: true, enemies: [enemy('direct-enemy'), enemy('next-enemy')]},
   '1,0': {id: 'L001', revealed: true, enemies: [enemy('far-enemy')]}},
 };
 status.heroStart(game, 'Aldric', {token});
 const copy = {kind: 'equipment', id: 'EQ003', key: 'equipment:EQ003', qty: 1, instanceId: 'iron-sword:7', attachment: {id: 'XR019'}};
 instances.storeEquipped(game, 'Aldric', 'Weapon', 0, copy);
 return {game, copy, command: {commandId: 'attack-1', scope: world.scope(game), turnToken: token,
  enemyId: 'direct-enemy', weaponInstanceId: copy.instanceId}};
}

test('one authenticated Action atomically produces the real direct Attack fact and applies Dragonfire once', () => {
 const {game, command, copy} = fixture(), before = clone(game);
 const result = paid.execute(game, 'Aldric', {...command, hpAfter: 0, actions: 4, attacker: 'Lyra'}, playtest);
 assert.equal(result.error, undefined);
 assert.equal(game.roomAuthority3300.actions.Aldric, 2);
 assert.equal(game.actions, 2);
 const [target, other] = game.tiles['0,0'].enemies;
 assert.equal(target.hp, 6);
 assert.deepEqual(target.conditions, ['Burning']);
 assert.equal(other.hp, before.tiles['0,0'].enemies[1].hp);
 assert.deepEqual(other.conditions, []);
 assert.deepEqual(result.receipt.fact, {id: command.commandId, hero: 'Aldric', kind: 'weaponAttack', weaponSlot: 'Weapon',
  weaponInstanceId: copy.instanceId, scope: command.scope, turnToken: command.turnToken,
  payment: {id: command.commandId, kind: 'paid', hero: 'Aldric', actions: 1},
  hits: [{kind: 'direct', enemyId: 'direct-enemy', tileKey: '0,0', hpBefore: 8, hpAfter: 6, legal: true}]});
 assert.deepEqual(result.receipt.dragonfire, {triggered: true, applied: true, enemyId: 'direct-enemy'});
 assert.deepEqual(game.enemyRules1074.pieces, []);
 assert.equal(game[dragonfire.field].heroes.Aldric.attackId, command.commandId);
 assert.equal(instances.equippedAt(game, 'Aldric', 'Weapon').instanceId, copy.instanceId);
});

test('the durable receipt prevents duplicate spending and different paid hits cannot repeat Dragonfire that turn', () => {
 const {game, command} = fixture();
 const first = paid.execute(game, 'Aldric', command, playtest), restored = clone(game);
 assert.deepEqual(paid.execute(restored, 'Aldric', command, playtest), {duplicate: true, receipt: first.receipt});
 assert.match(paid.execute(restored, 'Lyra', command, playtest).error, /already used/);
 assert.match(paid.execute(restored, 'Aldric', {...command, enemyId: 'next-enemy'}, playtest).error, /already used/);
 assert.deepEqual(restored, game);
 const next = paid.execute(restored, 'Aldric', {...command, commandId: 'attack-2', enemyId: 'next-enemy'}, playtest);
 assert.deepEqual(next.receipt.dragonfire, {triggered: false, reason: 'already used this turn'});
 assert.equal(restored.actions, 1);
 assert.equal(restored.tiles['0,0'].enemies[1].hp, 6);
 assert.deepEqual(restored.tiles['0,0'].enemies[1].conditions, []);
});

test('disabled, stale, foreign, hidden, out-of-range and unsupported candidates leave room state untouched', () => {
 const {game, command} = fixture();
 const original = clone(game);
 assert.match(paid.execute(game, 'Aldric', command).error, /disabled/);
 const unauthorized = clone(game);
 delete unauthorized.campaign.masterworksDowntimeAuthority1061;
 const unauthorizedBefore = clone(unauthorized);
 assert.match(paid.execute(unauthorized, 'Aldric', command, playtest).error, /disabled/);
 assert.deepEqual(unauthorized, unauthorizedBefore);
 assert.match(paid.execute(game, 'Lyra', command, playtest).error, /acting Hero/);
 assert.match(paid.execute(game, 'Aldric', {...command, scope: 'other'}, playtest).error, /previous Quest/);
 assert.match(paid.execute(game, 'Aldric', {...command, turnToken: 'other'}, playtest).error, /acting Hero/);
 assert.match(paid.execute(game, 'Aldric', {...command, enemyId: 'far-enemy'}, playtest).error, /ordinary combat resolver/);
 assert.match(paid.execute(game, 'Aldric', {...command, weaponInstanceId: 'other'}, playtest).error, /equipped Iron Longsword/);
 assert.deepEqual(game, original);

 const variants = [
  g => {g.tiles['0,0'].enemies[0].conditions = ['Hidden'];},
  g => {g.tiles['0,0'].enemies[0].hp = 1;},
  g => {g.tiles['0,0'].enemies[0].enemyId = 'E006';},
  g => {g.tiles['1,0'].enemies.push(enemy('direct-enemy'));},
  g => {g.roomAuthority3300.actions.Aldric = 2;},
  g => {g.attackOnlyActions = 1;},
  g => {g.roomAuthority3300.pendingByHero = {Aldric: true};},
  g => {g.campaign.downtime = true;},
  g => {g.revealRuntime33615 = {heroes: {Aldric: {nextAttackRound: 1, nextAttackBonus: 2}}};},
 ];
 for (const modify of variants) {
  const changed = clone(game);
  modify(changed);
  const before = clone(changed);
  assert.ok(paid.execute(changed, 'Aldric', command, playtest).error);
  assert.deepEqual(changed, before);
 }
});

test('normal Enemy defenses can prevent damage without granting a Dragonfire trigger or refunding the paid Attack', () => {
 const {game, command} = fixture(), primary = game.tiles['0,0'].enemies[0];
 primary.conditions = ['Barrier'];
 const blocked = paid.execute(game, 'Aldric', command, playtest);
 assert.deepEqual(blocked.receipt.dragonfire, {triggered: false, reason: 'no damage'});
 assert.equal(game.actions, 2);
 assert.equal(game.tiles['0,0'].enemies[0].hp, 8);
 assert.deepEqual(game.tiles['0,0'].enemies[0].conditions, []);
 assert.equal(game[dragonfire.field], undefined);
 const hit = paid.execute(game, 'Aldric', {...command, commandId: 'after-barrier'}, playtest);
 assert.equal(hit.receipt.dragonfire.applied, true);
});
