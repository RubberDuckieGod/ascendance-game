// The crafted Mine Collapse Charge suppresses one regular Q010 Gate reinforcement.
(function(root, factory) {
 const node = typeof module === 'object' && module.exports;
 const api = factory(() => node ? require('./status-rules-33627.js') : root.ascStatusRules33627);
 if (node) module.exports = api;
 else root.ascQ010MineCharge1061 = api;
})(globalThis, getStatus => {
 'use strict';

 const charge = 'CRAFT:CR169:Mine Collapse Charge';
 const marker = 'q010MineCharge1061';
 const revealed = (tile, id) => tile?.id === id && tile.revealed !== false && !tile.unrevealed && !tile.faceDown;

 function active(g) {
  const c = g?.campaign;
  return c?.currentQuest === 'Q010' && !c.downtime && !c.campaignEnded &&
   (c.questStatus?.Q010 ?? 'Available') === 'Available' &&
   c.genericQuest?.id === 'Q010' && !c.genericQuest.resolved;
 }

 function armed(g) {
  const stamp = g?.campaign?.[marker];
  return active(g) && Number.isSafeInteger(stamp?.armedRound) && stamp.armedRound > 0 &&
   typeof stamp.hero === 'string' && stamp.skippedRound == null;
 }

 function plan(g, hero, {tileKey} = {}, {turnHero = g?.activeHero, pending = false} = {}) {
  if (!active(g) || g.phase !== 'Hero Phase') return {error: 'Use the Mine Collapse Charge during Q010.'};
  const status = getStatus();
  const body = status?.body(g, hero);
  const pos = status?.position(g, hero);
  if (!g.partyHeroes?.includes(hero) || hero !== turnHero || !(body?.hp > 0) || g.passedHeroes32521?.[hero]) {
   return {error: 'Only the living Hero taking their turn can use a Mine Collapse Charge.'};
  }
  if (pending) return {error: 'Resolve the current effect before using a Mine Collapse Charge.'};
  const blocked = status.actionError(body);
  if (blocked) return {error: blocked};
  if (!pos || tileKey !== `${pos.x},${pos.y}` || !revealed(g.tiles?.[tileKey], 'L031')) {
   return {error: 'Go to the revealed Goblin Mines to use the Mine Collapse Charge.'};
  }
  const q = g.campaign.genericQuest;
  if (q.flags?.q010Setup && q.counters?.gateHp === 0) return {error: 'The Fortress Gate has already been destroyed.'};
  if (armed(g)) return {error: 'The next Gate reinforcement is already blocked.'};
  if (!(Number(body.actions || 0) - Number(body.attackOnlyActions || 0) >= 1)) {
   return {error: 'Using a Mine Collapse Charge requires 1 general Action.'};
  }
  const chargeIndex = Array.isArray(g.partyQuestItems) ? g.partyQuestItems.indexOf(charge) : -1;
  if (chargeIndex < 0) return {error: 'The party has no crafted Mine Collapse Charge.'};
  const armedRound = Number(g.round);
  if (!Number.isSafeInteger(armedRound) || armedRound < 1) return {error: 'The current Round is unavailable.'};
  return {cost: 1, chargeIndex, tileKey, armedRound};
 }

 function use(g, hero, args, options) {
  const {chargeIndex, ...result} = plan(g, hero, args, options);
  if (result.error) return result;
  getStatus().body(g, hero).actions -= result.cost;
  g.partyQuestItems.splice(chargeIndex, 1);
  g.campaign[marker] = {hero, armedRound: result.armedRound};
  return {...result, changed: true, armed: true};
 }

 function eligibleReinforcement(g) {
  const q = g?.campaign?.genericQuest;
  return active(g) && !!q.flags?.q010Setup && q.counters?.gateHp > 0 &&
   Object.values(g.tiles || {}).some(tile => revealed(tile, 'L020'));
 }

 function skipReinforcement(g) {
  if (!armed(g) || !eligibleReinforcement(g)) return false;
  g.campaign[marker].skippedRound = Number(g.round);
  return true;
 }

 function phaseReceiptMatches(before, after) {
  const original = before?.campaign?.[marker];
  const receipt = after?.campaign?.[marker];
  return armed(before) && eligibleReinforcement(before) && receipt?.hero === original.hero &&
   receipt.armedRound === original.armedRound && receipt.skippedRound === Number(before.round);
 }

 function preserve(before, next, {roundEnd = false, freshAttempt = false} = {}) {
  const c = next?.campaign;
  if (!c) return;
  const current = before?.campaign;
  if (freshAttempt || current?.currentQuest !== 'Q010' || c.currentQuest !== 'Q010' ||
      current.instanceId32537 !== c.instanceId32537 || !current[marker]) {
   delete c[marker];
   return;
  }
  const skip = roundEnd && phaseReceiptMatches(before, next);
  c[marker] = {...current[marker], ...(skip ? {skippedRound: Number(before.round)} : {})};
 }

 return {charge, marker, armed, plan, use, eligibleReinforcement, skipReinforcement, phaseReceiptMatches, preserve};
});
