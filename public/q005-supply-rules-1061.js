// Shared Q005 Supply Crate progression for local games and authoritative rooms.
(function(root, factory) {
 const node = typeof module === 'object' && module.exports;
 const api = factory(() => node ? require('./status-rules-33627.js') : root.ascStatusRules33627);
 if (node) module.exports = api;
 else root.ascQ005Supply1061 = api;
})(globalThis, getStatus => {
 'use strict';

 const questId = 'Q005';
 const campId = 'L019';
 const charge = 'CRAFT:CR168:Sabotage Charges';
 const opening = ['E001', 'E001', 'E002'];
 const waves = {
  2: ['E002', 'E013'],
  1: ['E010', 'E016', 'E001'],
  0: ['E013', 'E002'],
 };

 function active(g) {
  const c = g?.campaign;
  return c?.currentQuest === questId && !c.downtime && !c.campaignEnded &&
   (c.questStatus?.[questId] ?? 'Available') === 'Available';
 }

 function state(g) {
  const q = g?.campaign?.genericQuest;
  return q?.id === questId && !q.resolved ? q : null;
 }

 function revealedCamp(tile) {
  return tile?.id === campId && tile.revealed !== false && !tile.unrevealed && !tile.faceDown;
 }

 function buildWave(tile, ids, makeEnemy) {
  if (tile.enemies != null && !Array.isArray(tile.enemies)) return null;
  if (!ids.length) return [];
  if (typeof makeEnemy !== 'function') return null;
  const enemies = ids.map(id => makeEnemy(id));
  if (enemies.some(enemy => !enemy || typeof enemy !== 'object' || !Number.isFinite(enemy.hp) || enemy.hp <= 0)) return null;
  return enemies;
 }

 function revealQ005Camp(g, tileKey, {makeEnemy} = {}) {
  const tile = g?.tiles?.[tileKey];
  const old = g?.campaign?.genericQuest;
  if (!active(g) || !revealedCamp(tile) || old?.id === questId && (old.flags?.camp || old.resolved)) return {changed: false};
  const enemies = buildWave(tile, opening, makeEnemy);
  if (!enemies) return {error: 'The War Camp defenders are unavailable.'};
  const q = state(g) || {id: questId, resolved: false, revealed: {}, counters: {}, flags: {}};
  (q.flags ??= {}).camp = true;
  (q.counters ??= {}).crates = 4;
  (q.revealed ??= {})[campId] = true;
  g.campaign.genericQuest = q;
  (tile.enemies ??= []).push(...enemies);
  return {changed: true, spawned: [...opening], cratesRemaining: 4};
 }

 function victory(g) {
  const q = state(g);
  return !!(active(g) && q?.flags?.camp && q.counters?.crates === 0 &&
   Object.values(g.tiles || {}).some(revealedCamp) && !Object.values(g.tiles || {}).some(tile =>
    (tile?.enemies || []).some(enemy => Number(enemy.hp) > 0 &&
     (enemy.enemyId === 'E010' || enemy.id === 'E010' || /\bWar Chief\b/i.test(enemy.name || '')))));
 }

 function planCrates(g, hero, {tileKey, useCharge = false} = {}, {turnHero = g?.activeHero, pending = false} = {}) {
  const q = state(g);
  if (!active(g) || !q || g.phase !== 'Hero Phase') return {error: 'Use Supply Crate actions during Q005.'};
  const status = getStatus();
  const body = status?.body(g, hero);
  const pos = status?.position(g, hero);
  if (!g.partyHeroes?.includes(hero) || hero !== turnHero || !(body?.hp > 0) || g.passedHeroes32521?.[hero]) {
   return {error: 'Only the living Hero taking their turn can destroy Supply Crates.'};
  }
  if (pending) return {error: 'Resolve the current effect before destroying Supply Crates.'};
  const blocked = status.actionError(body);
  if (blocked) return {error: blocked};
  if (!pos || tileKey !== `${pos.x},${pos.y}` || !revealedCamp(g.tiles?.[tileKey]) || !q.flags?.camp) {
   return {error: 'Go to the revealed Goblin War Camp to destroy Supply Crates.'};
  }
  const crates = q.counters?.crates;
  if (!Number.isInteger(crates) || crates < 1 || crates > 4) return {error: 'There are no remaining Supply Crates.'};
  if (!(Number(body.actions || 0) - Number(body.attackOnlyActions || 0) >= 1)) {
   return {error: 'Destroying Supply Crates requires 1 general Action.'};
  }
  if (typeof useCharge !== 'boolean') return {error: 'Choose Destroy Supply Crate or Use Sabotage Charges.'};
  const chargeIndex = useCharge && Array.isArray(g.partyQuestItems) ? g.partyQuestItems.indexOf(charge) : -1;
  if (useCharge && chargeIndex < 0) return {error: 'The party has no crafted Sabotage Charges.'};
  const destroyed = Math.min(crates, useCharge ? 2 : 1);
  const cratesRemaining = crates - destroyed;
  const spawned = [];
  for (let left = crates - 1; left >= cratesRemaining; left--) spawned.push(...(waves[left] || []));
  return {cost: 1, cratesRemaining, destroyed, usedCharge: useCharge, chargeIndex, spawned, tileKey};
 }

 function resolveQ005Crates(g, hero, args, options = {}) {
  const {chargeIndex, ...result} = planCrates(g, hero, args, options);
  if (result.error) return result;
  const tile = g.tiles[result.tileKey];
  const enemies = buildWave(tile, result.spawned, options.makeEnemy);
  if (!enemies) return {error: 'The War Camp defenders are unavailable.'};
  state(g).counters.crates = result.cratesRemaining;
  getStatus().body(g, hero).actions -= result.cost;
  if (result.usedCharge) g.partyQuestItems.splice(chargeIndex, 1);
  (tile.enemies ??= []).push(...enemies);
  return {...result, changed: true, victory: victory(g)};
 }

 return {charge, planCrates, resolveQ005Crates, revealQ005Camp, victory};
});
