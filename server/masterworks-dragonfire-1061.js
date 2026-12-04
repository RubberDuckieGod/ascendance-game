'use strict';

// Dormant XR019 reducer. The resolver supplies a private source of committed Attack
// facts. Generic Action adjustments and COMBAT_COMMAND client hints are not that source.
const {createHash} = require('node:crypto');
const instances = require('../public/equipment-instances-1061.js');
const capability = require('../public/masterworks-downtime-capability-1061.js');
const status = require('../public/status-rules-33627.js');
const world = require('../public/enemy-world-v1074.js');

const field = 'masterworksDragonfire1061';
const instanceUse = 'XR019:lastActivation';
const deny = error => ({error});
const record = value => !!value && typeof value === 'object' && !Array.isArray(value);
const identifier = value => typeof value === 'string' && value.length > 0 && value.length <= 200;

function currentTurn(game, hero) {
 const turn = game.roomAuthority3300, body = status.body(game, hero);
 const token = body?.statusActivation33627?.start;
 if (!Array.isArray(game.partyHeroes) || !game.partyHeroes.includes(hero) || !(Number(body?.hp) > 0) ||
     ['Downed', 'Lost', 'Dead'].includes(game.campaign.heroFates?.[hero]?.status) ||
     game.phase !== 'Hero Phase' || turn?.phase !== 'Hero Phase' || turn.round !== game.round || turn.resolving ||
     turn.turnHero !== hero || turn.started?.[hero] !== true || game.passedHeroes32521?.[hero] ||
     !identifier(token) || body.statusActivation33627.end === token || !Number.isSafeInteger(turn.activationSeq) || turn.activationSeq < 1) return null;
 const scope = world.scope(game);
 const stamp = createHash('sha256').update(JSON.stringify([scope, game.round, turn.activationSeq])).digest('hex');
 return {scope, token, stamp};
}

function physicalTarget(game, {enemyId, tileKey}) {
 const targets = [];
 for (const [key, tile] of Object.entries(game.tiles || {})) {
  for (const enemy of Array.isArray(tile?.enemies) ? tile.enemies : []) {
   if (enemy?.roomEnemyId3301 === enemyId || enemy?.enemyUid1074 === enemyId) targets.push({key, tile, enemy});
  }
 }
 const [target] = targets;
 return targets.length === 1 && target.key === tileKey && target.tile.revealed !== false && world.enemyId(target.enemy) ? target : null;
}

function prepareBurn(game, hit, hero, attackId, random) {
 const trial = structuredClone(game), target = physicalTarget(trial, hit).enemy;
 const roll = () => {
  const value = random();
  if (!Number.isFinite(value) || value < 0 || value >= 1) throw Error('Invalid status roll.');
  return value;
 };
 try {
  const context = world.context(trial, target, {randomRoll: 1 + Math.floor(roll() * 6), statusHarmful: true});
  const rule = world.A.statusApplication(context, context.enemy, 'Burning');
  if (rule.effects?.length || typeof rule.allowed !== 'boolean') return deny('This Enemy status response requires separate resolution.');
  world.applyPlan(trial, target, rule);
  if (!rule.allowed) return {target, applied: false, blockedBy: 'Enemy protection'};
  const outcome = status.application(target, 'Burning', {random: roll});
  if (!outcome.allowed) return {target, applied: false, blockedBy: outcome.blockedBy};
  target.conditions = [...status.conditions(target), 'Burning'];
  status.recordApplication(target, 'Burning', {round: game.round, sourceHero: hero, sourceToken: attackId});
  return {target, applied: true};
 } catch (_) {
  return deny('The Enemy status response could not be resolved.');
 }
}

function activate(game, attackId, {playtest = false, readAttack, random = Math.random} = {}) {
 if (playtest !== true || !capability.enabled(game)) return deny('Dragonfire Core is disabled.');
 if (game.campaign.downtime || game.campaign.campaignEnded || !identifier(game.campaign.instanceId32537) ||
     !identifier(attackId) || typeof readAttack !== 'function') {
  return deny('A current authoritative paid Attack is required.');
 }
 const fact = readAttack(attackId), hit = Array.isArray(fact?.hits) && fact.hits.length === 1 ? fact.hits[0] : null;
 if (fact?.id !== attackId || fact.kind !== 'weaponAttack' || fact.payment?.kind !== 'paid' ||
     fact.payment.hero !== fact.hero || !identifier(fact.payment.id) || !Number.isSafeInteger(fact.payment.actions) || fact.payment.actions < 1 ||
     !hit || hit.kind !== 'direct' || hit.legal !== true || !identifier(hit.enemyId) ||
     !Number.isSafeInteger(hit.hpBefore) || !Number.isSafeInteger(hit.hpAfter) || hit.hpAfter <= 0 || hit.hpBefore <= hit.hpAfter) {
  return deny('Dragonfire Core requires one legal Enemy damaged directly by a paid weapon Attack.');
 }
 const turn = currentTurn(game, fact.hero);
 if (!turn || fact.scope !== turn.scope || fact.turnToken !== turn.token) return deny('This Attack belongs to another Hero turn or Quest attempt.');

 const owned = instances.collect(game)?.get(fact.weaponInstanceId);
 if (!owned || owned.hero !== fact.hero || !['Weapon', 'Offhand'].includes(owned.placement) || owned.placement !== fact.weaponSlot ||
     owned.row.attachment.id !== 'XR019') return deny('This Attack did not use the equipped Dragonfire Core weapon copy.');
 const target = physicalTarget(game, hit)?.enemy;
 if (!target || target.hp !== hit.hpAfter) return deny('The damaged Enemy is no longer the same living target.');

 const ledger = game[field];
 if (ledger?.scope === turn.scope && !record(ledger.heroes)) return deny('The Dragonfire Core turn receipt is unavailable.');
 const heroes = ledger?.scope === turn.scope ? ledger.heroes : {};
 // A private committed fact is necessary, but it must not recycle a payment or
 // Attack identity from an earlier activation in the same Quest attempt.
 const paymentReceipts = ledger?.scope === turn.scope ? ledger.paymentReceipts : [];
 if (!Array.isArray(paymentReceipts) || paymentReceipts.some(row => !record(row) || !identifier(row.attackId) || !identifier(row.paymentId))) {
  return deny('The Dragonfire Core payment receipts are unavailable.');
 }
 if (heroes[fact.hero]?.turnToken === turn.token || owned.row.attachment.receipts?.[instanceUse] === turn.stamp) {
  return {triggered: false, reason: 'already used this turn'};
 }
 if (paymentReceipts.some(row => row.attackId === attackId || row.paymentId === fact.payment.id)) {
  return deny('This paid Attack identity was already used.');
 }
 const application = status.has(target, 'Burning') ? {applied: false, blockedBy: 'Already Burning'} : prepareBurn(game, hit, fact.hero, attackId, random);
 if (application.error) return application;
 const receipts = {...owned.row.attachment.receipts, [instanceUse]: turn.stamp};
 const weapon = {...owned.row, attachment: {...owned.row.attachment, receipts}};
 if (!instances.validCopy(weapon)) return deny('The Dragonfire Core copy cannot record this activation.');
 if (application.target) Object.assign(target, application.target);
 instances.storeEquipped(game, fact.hero, owned.placement, 0, weapon);
 game[field] = {scope: turn.scope, heroes: {...heroes, [fact.hero]: {turnToken: turn.token, attackId, enemyId: hit.enemyId}},
  paymentReceipts: [...paymentReceipts, {attackId, paymentId: fact.payment.id}]};
 return {triggered: true, applied: application.applied, enemyId: hit.enemyId,
  ...(application.blockedBy ? {blockedBy: application.blockedBy} : {})};
}

module.exports = {activate, currentTurn, field, physicalTarget};
