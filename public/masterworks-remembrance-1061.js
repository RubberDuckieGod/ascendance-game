// System 039 Hall of Remembrance. Death and recovery history comes from the Party Stash ledger.
(function (root, factory) {
 const node = typeof module === 'object' && module.exports;
 const api = factory(
  () => node ? require('./party-stash-rules-1061.js') : root.ascPartyStash1061,
  () => node ? require('./masterworks-downtime-rules-1061.js') : root.ascMasterworksDowntime1061,
  () => node ? require('./healing-summons-rules-33627.js') : root.ascHealingSummonsRules33627,
 );
 if (node) module.exports = api;
 else root.ascMasterworksRemembrance1061 = api;
})(globalThis, function (stash, downtime, healing) {
 'use strict';

 const stateKey = 'masterworksRemembrance1061';
 const recordedFields = ['level', 'xp', 'completedQuests', 'quest', 'day', 'at', 'date', 'cause', 'locationKey'];
 const clone = value => structuredClone(value);

 function epitaphs(game, campaignId) {
  const state = game?.campaign?.[stateKey];
  return state?.campaignId === campaignId && state.epitaphs ? state.epitaphs : {};
 }

 function snapshot(game) {
  const ledger = stash()?.snapshot(game);
  if (!ledger) return [];
  const captions = epitaphs(game, ledger.campaignId);
  return Object.values(ledger.receipts).map(receipt => {
   const {key, hero, heroInstance, deathReceiptId, recovered} = receipt;
   const memorial = {receiptKey: key, hero, heroInstance, deathReceiptId, recovered};
   for (const field of recordedFields) {
    if (Object.hasOwn(receipt, field)) memorial[field] = receipt[field];
   }
   if (Object.hasOwn(captions, key)) memorial.epitaph = clone(captions[key]);
   return memorial;
  });
 }

 function editEpitaph(game, hero, command) {
  const {receiptKey, token, text} = command || {};
  if (game?.campaign?.downtime !== true || game.campaign.campaignEnded) {
   return {error: 'Edit the epitaph during Campaign Downtime.'};
  }
  if (!healing()?.alive(game, hero) || game.campaign.heroFates?.[hero]?.status === 'Downed') {
   return {error: 'Choose an eligible surviving Hero to edit the epitaph.'};
  }
  if (typeof token !== 'string' || token !== downtime()?.token(game)) {
   return {error: 'This Downtime has changed. Refresh the Hall of Remembrance.'};
  }
  if (typeof text !== 'string') return {error: 'Enter an epitaph as text.'};

  const ledger = stash()?.snapshot(game);
  if (typeof receiptKey !== 'string' || !ledger || !Object.hasOwn(ledger.receipts, receiptKey)) {
   return {error: 'Choose a memorial with a confirmed permanent-death receipt.'};
  }

  const current = epitaphs(game, ledger.campaignId);
  const prior = Object.hasOwn(current, receiptKey) ? current[receiptKey] : null;
  const value = text.trim() ? {text, hero, heroInstance: ledger.heroInstances[hero] ?? 1} : null;
  if (value?.text === prior?.text) return {receiptKey, epitaph: clone(prior), changed: false};

  const next = {...current};
  if (value) next[receiptKey] = value;
  else delete next[receiptKey];
  game.campaign[stateKey] = {campaignId: ledger.campaignId, epitaphs: next};
  return {receiptKey, epitaph: clone(value), changed: true};
 }

 function preserve(before, after) {
  if (!after?.campaign) return;
  const campaignId = after.campaign.instanceId32537;
  const prior = before?.campaign?.[stateKey];
  if (campaignId && before?.campaign?.instanceId32537 === campaignId && prior?.campaignId === campaignId) {
   after.campaign[stateKey] = clone(prior);
  } else {
   delete after.campaign[stateKey];
  }
 }

 return {snapshot, editEpitaph, preserve};
});
