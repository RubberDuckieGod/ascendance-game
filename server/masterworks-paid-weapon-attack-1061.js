'use strict';

// Isolated paid Basic Attack proof for the XR019 playtest. No live command calls it.
const dragonfire = require('./masterworks-dragonfire-1061.js');
const instances = require('../public/equipment-instances-1061.js');
const capability = require('../public/masterworks-downtime-capability-1061.js');
const attackRules = require('../public/enemy-hero-attack-v1074.js');
const status = require('../public/status-rules-33627.js');
const world = require('../public/enemy-world-v1074.js');

const field = 'masterworksPaidWeaponAttack1061';
const error = message => ({error: message});
const id = value => typeof value === 'string' && /^[A-Za-z0-9_.:-]{1,150}$/.test(value);

function weapon(game, hero) {
 const loadout = game.equipped?.[hero];
 if (hero !== 'Aldric' || loadout?.Weapon !== 'EQ003' || loadout.Offhand || loadout.Accessory?.length ||
     (loadout.Shield && loadout.Shield !== 'EQ078') || (loadout.Armor && loadout.Armor !== 'EQ086')) return null;
 const equipped = instances.equippedAt(game, hero, 'Weapon');
 const copy = instances.collect(game)?.get(equipped?.instanceId);
 return copy?.hero === hero && copy.placement === 'Weapon' && copy.row === equipped && equipped.attachment.id === 'XR019' ? equipped : null;
}

function hasUnsupportedModifiers(game, enemy) {
 // The piece-attack resolver has no legacy mark, terrain reward or attack-card hooks.
 const reveal = game.revealRuntime33615?.heroes?.Aldric;
 return Boolean(game.shadowSignal || game.pendingWeaponAttack33621 ||
  (reveal?.roundAttackRound === game.round && reveal.roundAttackBonus) || (reveal?.nextAttackRound === game.round && reveal.nextAttackBonus) ||
  status.has(enemy, 'Marked') || status.has(enemy, 'Exposed') || Number(enemy.beastLoreUntilRound ?? -1) >= game.round ||
  (game.inventory?.Aldric || []).some(item => item?.id === 'LT147' && item.qty > 0) ||
  Object.values(game.equipped || {}).some(slots => Object.values(slots || {}).flat().includes('EQ036')));
}

function execute(game, actor, command = {}, {playtest = false, random = Math.random} = {}) {
 if (playtest !== true || !capability.enabled(game)) return error('Authoritative Dragonfire Attack playtest is disabled.');
 const {commandId, scope, turnToken, enemyId, weaponInstanceId} = command;
 if (!id(commandId) || !id(enemyId) || !id(weaponInstanceId) || typeof scope !== 'string' || typeof turnToken !== 'string') {
  return error('Choose an exact paid Attack confirmation.');
 }
 if (game.campaign.downtime || game.campaign.campaignEnded || scope !== world.scope(game)) return error('This Attack belongs to a previous Quest attempt.');
 const ledger = game[field];
 if (ledger?.scope === scope && !Array.isArray(ledger.receipts)) return error('Paid Attack receipts are unavailable.');
 const receipts = ledger?.scope === scope ? ledger.receipts : [];
 const signature = JSON.stringify([actor, turnToken, enemyId, weaponInstanceId]);
 const prior = receipts.find(row => row.commandId === commandId);
 if (prior) return prior.signature === signature ? {duplicate: true, receipt: structuredClone(prior)} : error('This Attack command was already used.');

 const current = dragonfire.currentTurn(game, actor), turn = game.roomAuthority3300;
 if (!current || current.token !== turnToken) return error('This Attack does not match the acting Hero turn.');
 const acting = status.body(game, actor), actions = turn.actions?.[actor];
 if (!Number.isSafeInteger(actions) || actions < 1 || acting?.actions !== actions || acting.attackOnlyActions || status.actionError(acting) ||
     status.has(acting, 'Disarmed') || turn.pendingByHero?.[actor] || game.healingEntries33627?.[actor]) return error('A ready Hero with one general Action is required.');
 const equipped = weapon(game, actor);
 if (!equipped || equipped.instanceId !== weaponInstanceId) return error('Choose the equipped Iron Longsword with Dragonfire Core.');
 const tileKey = world.key(status.position(game, actor));
 const target = dragonfire.physicalTarget(game, {enemyId, tileKey})?.enemy;
 if (!target || world.enemyId(target) !== 'E001' || !Number.isSafeInteger(target.hp) || target.hp <= 0 || status.isConcealed(target) ||
     hasUnsupportedModifiers(game, target)) return error('This Attack needs the ordinary combat resolver. Choose a supported playtest target.');

 const trial = structuredClone(game), targetTrial = dragonfire.physicalTarget(trial, {enemyId, tileKey}).enemy;
 const attack = {attackerId: actor, attackerKind: 'hero', isAttack: true, melee: true, ranged: false,
  damageType: 'Slashing', eventId: commandId};
 const {attackValue} = attackRules.resolve(trial, actor, {key: tileKey});
 const baseArmor = Number(targetTrial.__c34BaseArmor ?? targetTrial.__c56BaseArmor ?? targetTrial.armor ?? world.C.byId.E001.armor);
 if (!Number.isSafeInteger(attackValue) || !Number.isSafeInteger(baseArmor)) return error('The shared Attack or Enemy Armor could not be resolved.');
 const armor = status.armorValue(targetTrial, baseArmor + Number(status.has(targetTrial, 'Guarded')), {printedArmor: baseArmor}) +
  world.enemyArmor(trial, targetTrial, attack);
 const hpBefore = targetTrial.hp;
 const result = world.damageEnemy(trial, targetTrial, Math.max(1, attackValue - armor), attack);
 // Enemy defeat and Quest settlement belong to the ordinary combat transaction.
 if (result.defeated) return error('This finishing Attack needs the ordinary combat resolver.');
 const actorTrial = status.body(trial, actor);
 actorTrial.actions = actions - 1;
 actorTrial.difficultPrepared = false;
 trial.roomAuthority3300.actions[actor] = actions - 1;
 const hpAfter = targetTrial.hp;
 const fact = {id: commandId, hero: actor, kind: 'weaponAttack', weaponSlot: 'Weapon', weaponInstanceId,
  scope, turnToken, payment: {id: commandId, kind: 'paid', hero: actor, actions: 1},
  hits: [{kind: 'direct', enemyId, tileKey, hpBefore, hpAfter, legal: true}]};
 const core = result.damage > 0 ? dragonfire.activate(trial, commandId, {playtest, random, readAttack: key => key === commandId ? fact : undefined}) :
  {triggered: false, reason: 'no damage'};
 if (core.error) return core;
 const receipt = {commandId, signature, fact, dragonfire: core};
 trial[field] = {scope, receipts: [...receipts, receipt]};
 Object.assign(game, trial);
 return {receipt: structuredClone(receipt)};
}

module.exports = {execute, field};
