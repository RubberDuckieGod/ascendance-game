'use strict';

const scout = require('./scout-kit-explore-1061.js');
const firstVisit = require('../public/first-visit-rules-v1061.js');
const key = 'locationPoolView1061';

function enabled(game) {
 if (scout.enabled(game)) return true;
 const campaign = game?.campaign;
 if (campaign?.masterworksDowntime1061 !== true || campaign.downtime !== true) return false;
 // Advancing a World Event updates its Quest label before installing the next board.
 const epoch = game.questTransitionAuthority33626?.epoch;
 return Number.isSafeInteger(epoch) && Object.values(game.worldEventAuthority33627?.commands || {}).some(receipt =>
  receipt?.epoch === epoch && scout.enabled({campaign: {...campaign, currentQuest: receipt.fromQuest}}));
}

function availability(game, pending = {}) {
 const pool = Array.isArray(game.pool) ? game.pool : [];
 const held = Object.values(pending || {}).reduce((count, prompt) => count +
  (prompt?.kind === 'explore' && Array.isArray(prompt.skipped) ? prompt.skipped.length : 0), 0);
 const canExploreFrom = {};
 if (scout.enabled(game)) for (const [key, tile] of Object.entries(game.tiles || {})) {
  if (tile.revealed === false) continue;
  const [x, y] = key.split(',').map(Number);
  canExploreFrom[key] = pool.some(card => scout.legalPlacements(game, card, {x, y}).length > 0);
 }
 return {remaining: pool.length + held, canExploreFrom, inspectAvailable: firstVisit.canInspect(game, 'P')};
}

function firstVisitForOwner(store, hero) {
 if (!store) return store;
 const entries = Object.fromEntries(Object.entries(store.entries || {}).map(([id, record]) => {
  if (record?.owner === hero || !['P', 'T', 'deferredPool'].includes(record?.pending?.kind)) return [id, record];
  return [id, {...record, pending: undefined}];
 }));
 return {...store, entries, explorationDiscard: undefined};
}

module.exports = {key, enabled, availability, firstVisitForOwner};
