// Ascendance System 037. Only authoritative, resolved deaths enter this reducer.
(function (root, factory) {
 const node = typeof module === 'object' && module.exports;
 const api = factory(() => node ? require('./equipment-instances-1061.js') : root.ascEquipmentInstances1061);
 if (node) module.exports = api;
 else root.ascPartyStash1061 = api;
})(globalThis, function (instances) {
 'use strict';

 const equipmentSlots = ['Weapon', 'Armor', 'Shield', 'Offhand', 'Accessory'];
 const clone = value => JSON.parse(JSON.stringify(value));
 const error = message => ({error: message});
 const isRecord = value => !!value && typeof value === 'object' && !Array.isArray(value);

 function heroBody(game, hero) {
  if (hero === 'Aldric') return game;
  if (hero === 'Lyra') return game.lyra;
  if (hero === 'Seraphine') return game.seraphine;
  return game.heroRuntimeStates?.[hero] ?? game.extraHeroes?.[hero];
 }

 function stashState(game) {
  const campaignId = game?.campaign?.instanceId32537;
  if (typeof campaignId !== 'string' || !campaignId) return null;
  const existing = game.campaign.partyStash1061;
  if (existing == null) return {campaignId, items: [], receipts: {}, heroInstances: {}, replacements: {}};
  if (existing.campaignId !== campaignId || !Array.isArray(existing.items) || !isRecord(existing.receipts) ||
      !isRecord(existing.heroInstances) || !isRecord(existing.replacements)) return null;
  return existing;
 }

 function snapshot(game) {
  const state = stashState(game);
  return state ? clone(state) : null;
 }

 function currentInstance(state, hero) {
  const serial = state.heroInstances[hero] ?? 1;
  return Number.isSafeInteger(serial) && serial >= 1 ? serial : null;
 }

 function participatingInstances(game, eligibleHeroes) {
  const state = stashState(game);
  if (!state) return {};
  return Object.fromEntries(eligibleHeroes.map(hero => [hero, currentInstance(state, hero)]).filter(([, serial]) => serial !== null));
 }

 function recordSoloCompletion(game, entry, heroInstances) {
  const campaign = game.campaign;
  const instance = campaign.instanceId32537;
  if (typeof instance !== 'string' || !instance || !Object.keys(heroInstances).length) return;
  const {quest, event, day, at} = entry;
  const key = [instance, event, quest, day, 'Completed'].join('|');
  const receipts = campaign.questRewardReceipts33622 ??= {};
  receipts[key] ??= {quest, instance, event, day, key, source:'solo-quest-reward', at, heroInstances1061:heroInstances};
 }

 function ownedCopies(game, hero) {
  const inventory = game.inventory?.[hero] ?? [];
  const equipped = game.equipped?.[hero] ?? {};
  if (!Array.isArray(inventory) || !isRecord(equipped) || Object.keys(equipped).some(slot => !equipmentSlots.includes(slot))) return null;

  const copies = [];
  let equippedInstanceCount = 0;
  for (const row of inventory) {
   if (!row || !['loot', 'equipment'].includes(row.kind) || typeof row.id !== 'string' || !row.id ||
       row.key !== `${row.kind}:${row.id}`) return null;
   // Older saves can store consumable counts as decimal strings. Preserve
   // the owned quantity while writing the current numeric receipt format.
   const qty = row.kind === 'loot' && typeof row.qty === 'string' && /^\d+$/.test(row.qty.trim()) ? Number(row.qty) : row.qty;
   if (!Number.isSafeInteger(qty) || qty < 1) return null;
   copies.push({item: qty === row.qty ? row : {...row, qty}, origin: {area: 'inventory'}});
  }
  for (const slot of equipmentSlots) {
   const value = equipped[slot];
   if (value == null) continue;
   const ids = slot === 'Accessory' ? value : [value];
   if (!Array.isArray(ids)) return null;
   for (const [index, id] of ids.entries()) {
    if (typeof id !== 'string' || !id) return null;
    const instance = instances()?.equippedAt(game, hero, slot, index);
    if (instance !== undefined) {
     if (instance?.id !== id || !instances()?.validCopy(instance)) return null;
     equippedInstanceCount++;
    }
    const item = instance ?? {key: `equipment:${id}`, kind: 'equipment', id, qty: 1};
    copies.push({item, origin: {area: 'equipment', slot, index}});
   }
  }
  if (equippedInstanceCount !== Object.keys(game[instances()?.field]?.[hero] || {}).length) return null;
  return copies;
 }

 function restriction(game, item, definition) {
  const authored = definition(item.kind, item.id);
  if (authored?.destroyOnDeath === true || item.destroyOnDeath === true || item.destroyed === true) return 'destroyed by source rule';
  if (authored?.quest === true || item.quest === true || item.questControlled === true || (Array.isArray(game.partyQuestItems) && game.partyQuestItems.includes(item.id))) return 'Quest Item';
  if (authored?.bound === true || authored?.personal === true || authored?.transferable === false || item.bound === true ||
      item.personal === true || item.transferable === false || item.protected === true || item.sealed === true ||
      item.scripted === true || item.fixed === true || item.retained === true) return 'bound or personal';
  if (!authored) return 'item definition unavailable';
  return null;
 }

 function recover(game, hero, {deathReceiptId, defeatResolved, definition} = {}) {
  const state = stashState(game);
  if (!state || !(game.partyHeroes || []).includes(hero)) return error('Party Stash requires the current campaign and Hero.');
  if (typeof deathReceiptId !== 'string' || !deathReceiptId || typeof definition !== 'function') {
   return error('Party Stash requires a death receipt and authored item definitions.');
  }
  const previous = Object.values(state.receipts).find(receipt => receipt.hero === hero && receipt.deathReceiptId === deathReceiptId);
  if (previous) return {duplicate: true, receipt: clone(previous)};

  const fate = game.campaign.heroFates?.[hero];
  if (fate?.status !== 'Lost' || heroBody(game, hero)?.hp !== 0 || defeatResolved !== true ||
      (fate.deathReceiptId != null && fate.deathReceiptId !== deathReceiptId)) {
   return error('Party Stash recovery requires a confirmed permanent death and resolved Defeat triggers.');
  }
  const heroInstance = currentInstance(state, hero);
  const owned = ownedCopies(game, hero);
  if (!heroInstance || !owned) return error('Party Stash cannot reconcile the Hero’s owned items.');

  const key = JSON.stringify([state.campaignId, hero, heroInstance, deathReceiptId]);
  const receipt = {key, hero, heroInstance, deathReceiptId, recovered: [], retained: [], destroyed: []};
  for (const field of ['quest', 'day', 'at', 'date', 'cause', 'locationKey']) {
   if (fate[field] != null) receipt[field] = clone(fate[field]);
  }
  const earned = Object.values(game.campaign.questRewardReceipts33622 ?? {})
   .filter(row => row?.instance === state.campaignId && row.heroInstances1061?.[hero] === heroInstance)
   .map(row => row.quest);
  const recorded = Array.isArray(fate.completedQuests) ? fate.completedQuests : [];
  if (earned.length || Array.isArray(fate.completedQuests)) {
   receipt.completedQuests = [...new Set([...recorded, ...earned].filter(quest => typeof quest === 'string' && /^Q\d{3}$/.test(quest)))];
  }
  if (Number.isFinite(game.levels?.[hero])) receipt.level = game.levels[hero];
  if (Number.isFinite(game.xp?.[hero])) receipt.xp = game.xp[hero];

  const next = clone(state);
  const remaining = [];
  for (const {item, origin} of owned) {
   const reason = restriction(game, item, definition);
   if (reason === 'destroyed by source rule') receipt.destroyed.push({item: clone(item), origin, reason});
   else if (reason) {
    remaining.push(clone(item));
    receipt.retained.push({item: clone(item), origin, reason});
   } else {
    const entry = {id: `${key}:${receipt.recovered.length + 1}`, item: clone(item), origin};
    receipt.recovered.push(entry);
    next.items.push(clone(entry));
   }
  }

  next.heroInstances[hero] = heroInstance;
  next.receipts[key] = receipt;
  (game.inventory ??= {})[hero] = remaining;
  (game.equipped ??= {})[hero] = {Weapon: null, Armor: null, Shield: null, Offhand: null, Accessory: []};
  instances()?.clearHero(game, hero);
  game.campaign.heroFates[hero] = {...fate, deathReceiptId};
  game.campaign.partyStash1061 = next;
  return {receipt: clone(receipt)};
 }

 // This records the identity of a replacement already made by the campaign.
 // Equipment setup, levels and party composition remain owned by that transition.
 function registerReplacement(game, hero, {priorReceiptKey} = {}) {
  const state = stashState(game);
  const prior = state?.receipts[priorReceiptKey];
  if (!prior || prior.hero !== hero) return error('A replacement requires its Hero’s prior permanent-death receipt.');
  if (Object.hasOwn(state.replacements, priorReceiptKey)) {
   return {duplicate: true, heroInstance: state.replacements[priorReceiptKey]};
  }
  const heroInstance = currentInstance(state, hero);
  if (game.campaign.heroFates?.[hero]?.status !== 'Replacement' || prior.heroInstance !== heroInstance ||
      !Number.isSafeInteger(heroInstance + 1)) return error('The campaign has not confirmed this Hero replacement.');

  const next = clone(state);
  next.heroInstances[hero] = heroInstance + 1;
  next.replacements[priorReceiptKey] = heroInstance + 1;
  game.campaign.partyStash1061 = next;
  return {heroInstance: heroInstance + 1};
 }

 return {snapshot, recover, registerReplacement, participatingInstances, recordSoloCompletion};
});
