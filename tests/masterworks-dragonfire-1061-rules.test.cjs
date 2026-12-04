'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const dragonfire = require('../server/masterworks-dragonfire-1061.js');
const forge = require('../public/masterworks-forge-1061.js');
const instances = require('../public/equipment-instances-1061.js');
const status = require('../public/status-rules-33627.js');
const world = require('../public/enemy-world-v1074.js');
const {recipes} = require('../public/masterworks-catalog-1061.js');

const playtest = {playtest: true};
const recipe = recipes.find(row => row.id === 'XR019');
const item = (kind, id, qty = 1) => ({key: `${kind}:${id}`, kind, id, qty});
const enemy = (id, type = 'E001', conditions = []) => ({roomEnemyId3301: id, enemyId: type, hp: 9, max: 9, conditions});
const clone = value => JSON.parse(JSON.stringify(value));

function startTurn(game, hero, serial) {
 const token = `dragonfire-campaign:Q027:3:5:${game.round}:${hero}:${serial}`;
 game.roomAuthority3300 = {phase: 'Hero Phase', round: game.round, turnHero: hero,
  started: {[hero]: true}, activationSeq: serial};
 status.heroStart(game, hero, {token});
 return token;
}

function mount(game, target, index) {
 const choice = {recipeId: recipe.id};
 const preview = forge.previewCraft(game, 'Aldric', choice, playtest);
 assert.equal(preview.error, undefined);
 const crafted = forge.craft(game, 'Aldric', {...choice, commandId: `forge-${index}`, reference: preview.reference}, playtest);
 assert.ok(crafted.copy);
 const enhancementId = crafted.copy.instanceId;
 const option = forge.installationOptions(game, 'Aldric', enhancementId, playtest).targets.find(target);
 assert.ok(option);
 const installed = forge.install(game, 'Aldric', {enhancementId, reference: option.reference, commandId: `install-${index}`}, playtest);
 assert.ok(installed.receipt);
 return installed.receipt.targetId;
}

function fixture({conditions = [], type, spare = false} = {}) {
 const primary = enemy('enemy-a', type, conditions), other = enemy('enemy-b');
 const game = {
  partyHeroes: ['Aldric', 'Lyra'], hp: 14, actions: 3, hero: {x: 0, y: 0}, lyra: {hp: 8, x: 0, y: 0, actions: 3},
  phase: 'Hero Phase', round: 4, questTransitionAuthority33626: {epoch: 5}, gold: 600,
  campaign: {instanceId32537: 'dragonfire-campaign', currentQuest: 'Q027', day: 3, downtime: true, masterworksDowntime1061: true, masterworksDowntimeAuthority1061: 'dragonfire-campaign',
   knownBlueprints: [recipe.blueprint.id], professionMastery3280: {Artificing: 10}},
  tiles: {'0,0': {id: 'L088', facilities: [recipe.tool], enemies: []}},
  inventory: {Aldric: Array.from({length: spare ? 2 : 1}, () => recipe.materials.map(({id, quantity}) => item('loot', id, quantity))).flat(), Lyra: []},
  equipped: {Aldric: {Weapon: 'EQ003', Accessory: []}, Lyra: {Weapon: 'EQ037', Accessory: []}},
 };
 if (spare) game.inventory.Aldric.push(item('equipment', 'EQ004'));
 const weapon = mount(game, row => row.source === 'equipped' && row.slot === 'Weapon', 1);
 if (spare) mount(game, row => row.source === 'inventory' && row.itemId === 'EQ004', 2);
 game.campaign.downtime = false;
 game.tiles['0,0'].enemies.push(primary, other);
 startTurn(game, 'Aldric', 7);
 return {game, weapon, primary, other};
}

function attack(game, target, {hero = 'Aldric', id = 'attack-one', damage = 2} = {}) {
 const weapon = instances.equippedAt(game, hero, 'Weapon'), hpBefore = target.hp;
 world.damageEnemy(game, target, damage, {eventId: id, attackerId: hero, isAttack: true, melee: true, damageType: 'Slashing'});
 return {id, hero, kind: 'weaponAttack', weaponInstanceId: weapon.instanceId, weaponSlot: 'Weapon', scope: world.scope(game),
  turnToken: status.body(game, hero).statusActivation33627.start, payment: {id: `payment-${id}`, kind: 'paid', hero, actions: 1},
  hits: [{kind: 'direct', enemyId: target.roomEnemyId3301, tileKey: '0,0', legal: true, hpBefore, hpAfter: target.hp}]};
}

function activate(game, fact, options = {}) {
 const committedFacts = new Map([[fact.id, fact]]);
 return dragonfire.activate(game, fact.id, {...playtest, random: () => 0, readAttack: id => committedFacts.get(id), ...options});
}

test('a fact for the exact forged and equipped copy applies normal persistent Burning to only the actual Enemy', () => {
 const {game, weapon, primary, other} = fixture();
 const fact = attack(game, primary), before = clone(game);
 assert.match(dragonfire.activate(game, fact.id).error, /disabled/);
 const unauthorized = clone(game);
 delete unauthorized.campaign.masterworksDowntimeAuthority1061;
 const unauthorizedBefore = clone(unauthorized);
 assert.match(activate(unauthorized, fact).error, /disabled/);
 assert.deepEqual(unauthorized, unauthorizedBefore);
 assert.match(dragonfire.activate(game, fact, playtest).error, /authoritative/);
 assert.match(activate(game, fact, {readAttack: () => null}).error, /paid weapon Attack/);
 assert.deepEqual(game, before);
 assert.deepEqual(activate(game, fact), {triggered: true, applied: true, enemyId: 'enemy-a'});
 assert.deepEqual(primary.conditions, ['Burning']);
 assert.equal(primary.statusDurations33628.Burning.sourceToken, fact.id);
 assert.equal(primary.statusDurations33628.Burning.sourceHero, 'Aldric');
 assert.deepEqual(other, before.tiles['0,0'].enemies[1]);
 assert.deepEqual(game.enemyRules1074.pieces, before.enemyRules1074.pieces);
 assert.equal(game.tiles['0,0'].fireTokens, undefined);
 assert.equal(game.actions, before.actions);
 const restored = clone(game);
 const copy = instances.equippedAt(restored, 'Aldric', 'Weapon');
 assert.equal(copy.instanceId, weapon);
 assert.match(copy.attachment.receipts['XR019:lastActivation'], /^[0-9a-f]{64}$/);
 assert.deepEqual(activate(restored, fact), {triggered: false, reason: 'already used this turn'});
 const burning = restored.tiles['0,0'].enemies[0], hp = burning.hp;
 status.end(burning, {token: 'enemy-activation', round: restored.round});
 assert.equal(burning.hp, hp - 1);
 assert.equal(status.has(burning, 'Burning'), true);
 status.remove(burning, 'Burning');
 status.end(burning, {token: 'enemy-activation-2', round: restored.round + 1});
 assert.equal(burning.hp, hp - 1);
 assert.deepEqual(activate(restored, attack(restored, burning, {id: 'after-removal'})), {triggered: false, reason: 'already used this turn'});
});

test('free, copied, indirect, multiple, blocked, stale, wrong-slot and unrelated facts cannot spend the trigger', () => {
 const {game, primary} = fixture();
 const fact = attack(game, primary), before = clone(game);
 const invalid = [
  next => {next.payment.kind = 'free'}, next => {next.payment.actions = 0}, next => {next.payment.hero = 'Lyra'},
  next => {next.payment.id = ''}, next => {next.kind = 'copiedDamage'}, next => {next.hits[0].kind = 'splash'},
  next => {next.hits.push({...next.hits[0], enemyId: 'enemy-b'})}, next => {next.hits[0].legal = false},
  next => {next.hits[0].hpBefore = next.hits[0].hpAfter}, next => {next.hits[0].hpAfter = 0},
  next => {next.hits[0].hpAfter -= 1}, next => {next.hits[0].enemyId = 'missing'}, next => {next.hits[0].tileKey = '1,0'},
  next => {next.turnToken += ':old'}, next => {next.scope += ':old'}, next => {next.weaponSlot = 'Offhand'},
  next => {next.weaponInstanceId = 'a-different-copy'}, next => {next.hero = 'Lyra';next.payment.hero = 'Lyra'},
 ];
 for (const mutate of invalid) {
  const candidate = clone(fact);
  mutate(candidate);
  assert.ok(activate(game, candidate).error);
  assert.deepEqual(game, before);
 }
 const ambiguous = clone(game);
 ambiguous.tiles['0,0'].enemies.push(enemy('enemy-a'));
 const baseline = clone(ambiguous);
 assert.match(activate(ambiguous, fact).error, /same living target/);
 assert.deepEqual(ambiguous, baseline);
 assert.equal(activate(game, fact).applied, true);
});

test('existing Burning, ordinary immunities and Enemy Zeal resolve without extra stacks or Fire pieces', () => {
 const cases = [
  {conditions: ['Wet'], blockedBy: 'Wet'}, {conditions: ['Fireproof'], blockedBy: 'Fireproof'},
  {conditions: ['Ward'], blockedBy: 'Ward', consumed: 'Ward'}, {conditions: ['Sanctified'], blockedBy: 'Sanctified'},
  {type: 'E109', blockedBy: 'Enemy protection'}, {conditions: ['Burning'], blockedBy: 'Already Burning'},
 ];
 for (const options of cases) {
  const {game, primary, other} = fixture(options);
  if (options.blockedBy === 'Already Burning') status.recordApplication(primary, 'Burning', {round: 2, sourceToken: 'existing-burn'});
  const fact = attack(game, primary);
  const result = activate(game, fact, {random: () => .99});
  assert.deepEqual(result, {triggered: true, applied: false, enemyId: 'enemy-a', blockedBy: options.blockedBy});
  assert.equal(primary.conditions.filter(name => name === 'Burning').length, Number(options.blockedBy === 'Already Burning'));
  if (options.consumed) assert.equal(status.has(primary, options.consumed), false);
  if (options.blockedBy === 'Already Burning') assert.equal(primary.statusDurations33628.Burning.sourceToken, 'existing-burn');
  assert.deepEqual(game.enemyRules1074.pieces, []);
  assert.deepEqual(activate(game, attack(game, other, {id: 'other-attack'})), {triggered: false, reason: 'already used this turn'});
 }
});

test('changing weapon copies or reconnecting does not reset the Hero cap, while a distinct started turn can use the exact transferred copy', () => {
 const {game, primary, other} = fixture({spare: true});
 const fact = attack(game, primary);
 assert.equal(activate(game, fact).applied, true);
 const used = instances.removeEquipped(game, 'Aldric', 'Weapon');
 const spare = game.inventory.Aldric.pop();
 game.equipped.Aldric.Weapon = spare.id;
 instances.storeEquipped(game, 'Aldric', 'Weapon', 0, spare);
 const second = attack(game, other, {id: 'second-weapon'});
 assert.deepEqual(activate(game, second), {triggered: false, reason: 'already used this turn'});

 game.equipped.Lyra.Weapon = used.id;
 instances.storeEquipped(game, 'Lyra', 'Weapon', 0, used);
 const transferred = clone(game), transferredEnemy = transferred.tiles['0,0'].enemies[1];
 assert.match(activate(transferred, fact).error, /equipped Dragonfire Core weapon copy/);
 const receiptBefore = clone(instances.equippedAt(transferred, 'Lyra', 'Weapon').attachment.receipts);
 assert.deepEqual(receiptBefore, used.attachment.receipts);
 startTurn(transferred, 'Lyra', 7);
 const sameActivation = attack(transferred, transferredEnemy, {hero: 'Lyra', id: 'same-activation'});
 assert.deepEqual(activate(transferred, sameActivation), {triggered: false, reason: 'already used this turn'});
 startTurn(transferred, 'Lyra', 8);
 const fresh = attack(transferred, transferredEnemy, {hero: 'Lyra', id: 'next-hero-turn'});
 assert.equal(activate(transferred, fresh).applied, true);
 assert.notDeepEqual(instances.equippedAt(transferred, 'Lyra', 'Weapon').attachment.receipts, receiptBefore);
});

test('another authenticated activation in the same round admits a fresh paid Attack and rejects the old fact', () => {
 const {game, primary, other} = fixture();
 const first = attack(game, primary);
 assert.equal(activate(game, first).applied, true);
 status.heroEnd(game, 'Aldric', {token: first.turnToken});
 startTurn(game, 'Aldric', 8);
 assert.match(activate(game, first).error, /another Hero turn or Quest attempt/);
 assert.equal(activate(game, attack(game, other, {id: 'extra-turn-attack'})).applied, true);
});


test('a fresh activation cannot recycle an earlier Attack or payment identity after restore', () => {
 const {game, primary} = fixture({conditions: ['Wet']});
 const first = attack(game, primary);
 assert.deepEqual(activate(game, first), {triggered: true, applied: false, enemyId: 'enemy-a', blockedBy: 'Wet'});
 const restored = clone(game);
 status.heroEnd(restored, 'Aldric', {token: first.turnToken});
 startTurn(restored, 'Aldric', 8);
 const target = restored.tiles['0,0'].enemies[1];
 const fresh = attack(restored, target, {id: 'fresh-attack'});
 const before = clone(restored);
 for (const reused of [{...fresh, payment: {...fresh.payment, id: first.payment.id}}, {...fresh, id: first.id}]) {
  assert.match(activate(restored, reused).error, /already used/);
  assert.deepEqual(restored, before);
 }
 const missing = clone(restored);
 delete missing[dragonfire.field].paymentReceipts;
 const missingBefore = clone(missing);
 assert.match(activate(missing, fresh).error, /payment receipts are unavailable/);
 assert.deepEqual(missing, missingBefore);
 assert.equal(activate(restored, fresh).applied, true);
 assert.deepEqual(restored[dragonfire.field].paymentReceipts, [
  {attackId: first.id, paymentId: first.payment.id},
  {attackId: fresh.id, paymentId: fresh.payment.id}
 ]);
});
