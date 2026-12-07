// Shared Q005 Supply Crate progression for local games and authoritative rooms.
(function(root, factory) {
 const node = typeof module === 'object' && module.exports;
 const api = factory(() => node ? require('./status-rules-33627.js') : root.ascStatusRules33627,
  () => node ? require('./enemy-world-v1074.js') : root.ascEnemyWorld1074);
 if (node) module.exports = api;
 else root.ascQ005Supply1061 = api;
})(globalThis, (getStatus, getEnemyWorld) => {
 'use strict';

 const questId = 'Q005';
 const campId = 'L019';
 const signet = 'LT093';
 const defeatField = 'q005WarChiefDefeat1061';
 const charge = 'CRAFT:CR168:Sabotage Charges';
 const disguise = 'CRAFT:CR165:Goblin Disguise Kit';
 const disguiseMoveOp = 'Q005_DISGUISE_MOVE_1061';
 const dependency = (path, global) => typeof module === 'object' && module.exports ? require(path) : globalThis[global];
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
  const chief = ids.indexOf('E010');
  if (chief >= 0) enemies[chief].q005WarChief1061 = true;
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

 const campaignId = g => String(g?.campaign?.instanceId32537 || g?.campaign?.playerScaling32761?.current?.instance || 'legacy');
 const enemyUid = enemy => String(enemy?.roomEnemyId3301 || enemy?.enemyUid1074 || '');

 function recordWarChiefDefeat(g, enemy, uid) {
  const c = g?.campaign, day = Number(c?.day), round = Number(g?.round);
  if (!active(g) || c.activeEvent !== 'WE002' || !state(g)?.flags?.camp || !enemy?.q005WarChief1061 ||
      enemy.summoned1074 || enemy.encounterToken || enemy.hp !== 0 || !uid || g[defeatField] ||
      !Number.isSafeInteger(day) || !Number.isSafeInteger(round)) return false;
  g[defeatField] = {uid: String(uid), instance: campaignId(g), day, round};
  return true;
 }

 function signetVictory(g) {
  const c = g?.campaign, q = c?.genericQuest, proof = g?.[defeatField];
  return !!(active(g) && c.activeEvent === 'WE002' && q?.id === questId && q.flags?.camp && q.counters?.crates === 0 &&
   proof?.uid && proof.instance === campaignId(g) && proof.day === Number(c.day) && Object.values(g.tiles || {}).some(revealedCamp) &&
   !Object.values(g.tiles || {}).some(tile => (tile?.enemies || []).some(enemy => enemy.q005WarChief1061 && enemy.hp > 0)));
 }

 function preserveWarChiefDefeat(before, next, {freshAttempt = false, phaseResult = false} = {}) {
  const sameAttempt = !freshAttempt && before?.campaign?.currentQuest === questId && next?.campaign?.currentQuest === questId &&
   campaignId(before) === campaignId(next) && Number(before.campaign.day) === Number(next.campaign.day);
  let proof = sameAttempt ? before[defeatField] : null;
  const chiefIds = new Set(sameAttempt ? Object.values(before.tiles || {}).flatMap(tile => tile?.enemies || [])
   .filter(enemy => enemy.q005WarChief1061).map(enemyUid).filter(Boolean) : []);
  if (sameAttempt && !proof && phaseResult) {
   const claimed = next[defeatField];
   const matches = enemy => enemyUid(enemy) === claimed?.uid && Number(enemy.hp) > 0;
   const living = g => Object.values(g.tiles || {}).some(tile => (tile?.enemies || []).some(matches));
   if (claimed?.instance === campaignId(before) && claimed.day === Number(before.campaign.day) &&
       claimed.round === Number(before.round) && chiefIds.has(claimed.uid) && living(before) && !living(next)) proof = claimed;
  }
  for(const tile of Object.values(next.tiles || {}))for(const enemy of tile?.enemies || []){
   if(chiefIds.has(enemyUid(enemy)))enemy.q005WarChief1061=true;
   else delete enemy.q005WarChief1061;
  }
  if (proof) next[defeatField] = {...proof};
  else delete next[defeatField];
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
  for (const enemy of enemies) getEnemyWorld().placeEnemy1061(g, result.tileKey, enemy, {triggerCloseGuard:true});
  return {...result, changed: true, victory: victory(g)};
 }

 function disguiseMovePlan(g, hero, toKey, {turnHero = g?.activeHero, pending = false} = {}) {
  if (!active(g) || g.phase !== 'Hero Phase' || !state(g)) return {error: 'Use the Goblin Disguise Kit during Q005.'};
  const S = getStatus(), W = getEnemyWorld(), H = dependency('./healing-summons-rules-33627.js', 'ascHealingSummonsRules33627');
  const b = S.body(g, hero), fromKey = W.key(S.position(g, hero)), origin = g.tiles?.[fromKey], destination = g.tiles?.[toKey];
  if (hero !== turnHero || !H.alive(g, hero) || g.passedHeroes32521?.[hero]) {
   return {error: 'Only the living Hero taking their turn can use the Goblin Disguise Kit.'};
  }
  const extras = dependency('./party-resource-extras-v1058.js', 'ascPartyResourceExtras1058');
  if (pending || H.hasPending(g, hero) || extras.pending(g) || extras.moveBlocked(g, hero)) {
   return {error: 'Resolve the current effect before moving with the Goblin Disguise Kit.'};
  }
  const movementError = S.movementError(b) || H.moveError(g, hero, true);
  if (movementError) return {error: movementError};
  if (!origin?.enemies?.some(enemy => Number(enemy.hp) > 0)) {
   return {error: 'You must be Engaged at departure to use the Goblin Disguise Kit.'};
  }
  if (!revealedCamp(destination) || !W.openRevealedConnection(g, fromKey, toKey)) {
   return {error: 'Choose an open connected edge into the revealed Goblin War Camp.'};
  }
  const FV = dependency('./first-visit-rules-v1061.js', 'ascFirstVisit1061');
  if (origin.id === 'L029' && FV.gateNeeded(origin)) return {error: 'Clear Blocked Passage before leaving.'};
  const kitIndex = (g.partyQuestItems || []).indexOf(disguise);
  if (kitIndex < 0) return {error: 'The party has no crafted Goblin Disguise Kit.'};
  const terrain = dependency('./merchant-terrain-rules-33627.js', 'ascMerchantTerrainRules33627');
  const encounters = dependency('./encounter-effects-v1070.js', 'ascEncounterEffects1070');
  const movement = W.moveCost(g, hero, toKey, {moveAction: true, caveInMove: true});
  if (!movement.allowed) return {error: movement.error};
  const hazard = encounters.tax(g, fromKey, toKey);
  const difficult = terrain.separateDifficultDeparture(origin) && !b.difficultPrepared;
  const sureFooting = difficult && terrain.terrainFree(g, hero, origin, false);
  const terrainCost = Number(difficult && !sureFooting);
  const moveActions = 1 + terrainCost + Number(movement.caveInDeparture?.cost || 0);
  const heavyError = S.heavyMoveError(g, hero, moveActions);
  if (heavyError) return {error: heavyError};
  const cost = 1 + terrainCost + movement.cost + hazard.cost;
  if (Number(b.actions || 0) - Number(b.attackOnlyActions || 0) < cost) {
   return {error: `The Move requires ${cost} general Action${cost === 1 ? '' : 's'}.`};
  }
  return {fromKey, toKey, cost, movement, hazard, sureFooting, moveActions, kitIndex};
 }

 function useDisguiseMove(g, hero, args, context = {}) {
  const plan = disguiseMovePlan(g, hero, args.toKey, context);
  if (plan.error) return plan;
  const {fromKey, toKey, cost, movement, hazard, sureFooting, moveActions, kitIndex} = plan;
  if (args.fromKey !== fromKey || args.quotedCost !== cost) return {error: 'That Goblin Disguise Kit Move changed. Choose it again.'};
  const S = getStatus(), W = getEnemyWorld(), H = dependency('./healing-summons-rules-33627.js', 'ascHealingSummonsRules33627');
  const b = S.body(g, hero), [x, y] = toKey.split(',').map(Number);
  const terrain = dependency('./merchant-terrain-rules-33627.js', 'ascMerchantTerrainRules33627');
  if (sureFooting) terrain.terrainFree(g, hero, g.tiles[fromKey], true);
  b.actions -= cost;
  b.difficultPrepared = false;
  S.recordMoveActions(g, hero, moveActions);
  dependency('./tower-shield-1061.js', 'ascTowerShield1061').record(g, hero);
  g.partyQuestItems.splice(kitIndex, 1);
  Object.assign(S.position(g, hero), {x, y});
  dependency('./encounter-effects-v1070.js', 'ascEncounterEffects1070').settleMoveTax(g, hazard.tokens);
  W.heroMoved(g, hero, fromKey, {arrowsMove: movement.arrows, caveInDeparture: movement.caveInDeparture, vanguardMove: true});
  if (H.alive(g, hero)) H.entryPassives(g, [hero], toKey, args, context, hero);
  const entryReceipt = H.makeEntryReceipt(g, hero, toKey, context);
  (g.adventureLog ??= []).unshift(`Goblin Disguise Kit: ${hero} enters Goblin War Camp for ${cost} Action${cost === 1 ? '' : 's'}.`);
  return {cost, from: fromKey, to: toKey, moved: [hero], entryReceipt, enemyChanged1074: true, patchChanged: true,
   enemyEntries1074: [{hero, fromKey, toKey}]};
 }

 return {charge, disguise, disguiseMoveOp, disguiseMovePlan, useDisguiseMove, signet, planCrates, resolveQ005Crates, revealQ005Camp, victory,
  recordWarChiefDefeat, signetVictory, preserveWarChiefDefeat};
});
