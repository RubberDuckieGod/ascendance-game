// Move a recovered copy to the acting Hero's bag during authorized Downtime.
(function (root, factory) {
 const node = typeof module === 'object' && module.exports;
 const api = factory(
  () => node ? require('./party-stash-rules-1061.js') : root.ascPartyStash1061,
  () => node ? require('./merchant-terrain-rules-33627.js') : root.ascMerchantTerrainRules33627,
  () => node ? require('./masterworks-downtime-rules-1061.js') : root.ascMasterworksDowntime1061,
  () => node ? require('./equipment-instances-1061.js') : root.ascEquipmentInstances1061,
 );
 if (node) module.exports = api;
 else root.ascPartyStashAllocation1061 = api;
})(globalThis, function (stash, merchant, downtime, instances) {
 'use strict';

 const inventoryFields = new Set(['key', 'kind', 'id', 'qty']);
 const maxStackQuantity = 99;
 const protectedFlags = ['bound', 'personal', 'quest', 'questControlled', 'protected', 'equipped',
  'sealed', 'scripted', 'fixed', 'retained', 'destroyed', 'destroyOnDeath'];
 const attachments = ['attached', 'enhanced', 'enhancement', 'enhancementId', 'attachment', 'attachments', 'enhancements', 'sockets'];
 const list = value => Array.isArray(value) ? value : [];
 const record = value => !!value && typeof value === 'object' && !Array.isArray(value);
 const invalidCopy = 'That Party Stash copy or quantity changed. Refresh the Stash.';

 function accessError(game, hero) {
  const campaign = game?.campaign;
  if (campaign?.downtime !== true || campaign.campaignEnded) return 'Allocate Party Stash items during Campaign Downtime.';
  if (!list(game.partyHeroes).includes(hero) || !(Number(merchant()?.body(game, hero)?.hp) > 0) ||
      ['Downed', 'Lost', 'Dead'].includes(campaign.heroFates?.[hero]?.status)) return 'Choose an eligible surviving Hero.';
  if ((game.inventory != null && !record(game.inventory)) || (game.inventory?.[hero] != null && !Array.isArray(game.inventory[hero]))) {
   return 'The Hero’s Inventory is unavailable.';
  }
  return null;
 }

 function attachmentPresent(copy) {
  return attachments.some(field => Array.isArray(copy?.[field]) ? copy[field].some(Boolean) : Boolean(copy?.[field]));
 }

 function protectedCopy(copy) {
  return protectedFlags.some(flag => Boolean(copy?.[flag])) || copy?.transferable === false;
 }

 function plain(row) {
  return record(row) && Object.keys(row).every(key => inventoryFields.has(key));
 }

 function validItem(item) {
  return record(item) && ['loot', 'equipment'].includes(item.kind) && typeof item.id === 'string' && item.id.length > 0 &&
   item.key === `${item.kind}:${item.id}` && Number.isSafeInteger(item.qty) && item.qty > 0;
 }

 function limitFor(item, definition) {
  return item.kind === 'equipment' ? 1 : Number(definition?.stack);
 }

 function holdsOtherUniqueCopy(game, ledger, selected, item) {
  const same = copy => copy?.kind === item.kind && copy.id === item.id && Number(copy.qty) > 0;
  return ledger.items.some(entry => entry !== selected && same(entry?.item)) ||
   Object.values(game.inventory || {}).some(rows => list(rows).some(same)) ||
   (item.kind === 'equipment' && Object.values(game.equipped || {}).some(slots =>
    Object.values(slots || {}).flat().some(value => value === item.id || value?.id === item.id)));
 }

 function restriction(game, ledger, entry, definition, limit, attached) {
  const item = entry.item;
  if (!definition || definition.id !== item.id || !Number.isSafeInteger(limit) || limit < 1 || limit > maxStackQuantity ||
      (item.qty > limit && (item.kind !== 'loot' || !plain(item)))) {
   return 'The authored item or stack is unavailable.';
  }
  if (protectedCopy(entry) || protectedCopy(item) || protectedCopy(definition) || list(game.partyQuestItems).includes(item.id)) {
   return 'This item is reserved or cannot transfer.';
  }
  if (attached || !plain(item)) {
   if (attachmentPresent(entry) || !instances()?.validCopy(item, definition)) return 'Keep this copy in the Party Stash to preserve its item details.';
   const owned = instances().collect(game);
   if (!owned || owned.has(item.instanceId) || ledger.items.some(other => other !== entry && other.item?.instanceId === item.instanceId)) {
    return 'The party cannot reconcile this equipment instance.';
   }
  }
  const unique = entry.unique === true || item.unique === true || definition.unique === true ||
   /\bunique\b/i.test(`${definition.rarity} ${definition.value}`);
  if (unique && (item.qty !== 1 || holdsOtherUniqueCopy(game, ledger, entry, item))) {
   return 'The party already holds another copy of this Unique item.';
  }
  return null;
 }

 function candidates(game, hero) {
  const ledger = stash()?.snapshot(game);
  if (!ledger) return {ledger: null, rows: []};
  const counts = new Map();
  for (const entry of ledger.items) counts.set(entry?.id, (counts.get(entry?.id) || 0) + 1);
  const unavailable = accessError(game, hero);
  const rows = ledger.items.flatMap((entry, index) => {
   if (!validItem(entry?.item) || typeof entry.id !== 'string' || !entry.id || counts.get(entry.id) !== 1) return [];
   const item = entry.item;
   const definition = merchant()?.definition(item.id, item.kind);
   const limit = limitFor(item, definition);
   const attached = attachmentPresent(item) || attachmentPresent(entry);
   const reason = restriction(game, ledger, entry, definition, limit, attached) || unavailable;
   // The entry ID is permanent. The reference also binds this choice to the
   // observed balance so a second client cannot replay a stale partial claim.
   const stashId = JSON.stringify([entry.id, item.kind, item.id, item.qty]);
   // Legacy aggregate Loot can be split into printed-size stacks. Bound the
   // amount claimed per transaction by the room's inventory quantity ceiling.
   return [{index, limit, view: {stashId, entryId: entry.id, kind: item.kind, itemId: item.id,
    itemName: definition?.name || item.id, quantity: item.qty, maxQuantity: reason ? 0 : Math.min(item.qty, maxStackQuantity), attached,
    ...(reason ? {reason} : {})}}];
  });
  return {ledger, rows};
 }

 function options(game, hero) {
  return candidates(game, hero).rows.map(row => row.view);
 }

 function inventoryAfterClaim(rows, item, quantity, limit) {
  const next = rows.slice();
  let left = quantity;
  for (const [index, row] of rows.entries()) {
   if (!left) break;
   if (!plain(row) || !validItem(row) || row.key !== item.key || row.qty >= limit) continue;
   const taken = Math.min(left, limit - row.qty);
   next[index] = {...row, qty: row.qty + taken};
   left -= taken;
  }
  while (left > 0) {
   const taken = Math.min(left, limit);
   next.push({...item, qty: taken});
   left -= taken;
  }
  return next;
 }

 // The room records and replays command receipts. A successful allocation also
 // invalidates its balance-bound reference in standalone and restored games.
 function allocate(game, hero, command) {
  const unavailable = accessError(game, hero);
  if (unavailable) return {error: unavailable};
  const {token, stashId, quantity} = command || {};
  if (typeof token !== 'string' || token !== downtime()?.token(game)) {
   return {error: 'This Downtime has changed. Refresh the Party Stash.'};
  }
  if (typeof stashId !== 'string' || !Number.isSafeInteger(quantity) || quantity < 1) return {error: invalidCopy};
  const {ledger, rows} = candidates(game, hero);
  const selected = rows.find(row => row.view.stashId === stashId);
  if (!selected || quantity > selected.view.maxQuantity) return {error: selected?.view.reason || invalidCopy};

  const {index, limit, view} = selected;
  const entry = ledger.items[index];
  const inventory = inventoryAfterClaim(game.inventory?.[hero] || [], entry.item, quantity, limit);
  const remaining = entry.item.qty - quantity;
  if (remaining === 0) ledger.items.splice(index, 1);
  else entry.item.qty = remaining;
  game.inventory = {...game.inventory, [hero]: inventory};
  game.campaign.partyStash1061 = ledger;
  return {stashId, entryId: view.entryId, itemId: view.itemId, kind: view.kind, quantity, remaining};
 }

 return {options, allocate};
});
