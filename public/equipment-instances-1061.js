// Equipment metadata travels with the physical copy. Base EQ slots remain the combat authority.
(function (root, factory) {
 const node = typeof module === 'object' && module.exports;
 const api = factory(id => {
  if (!node) return root.equipmentById?.(id) || root.ascMerchantTerrainRules33627?.definition(id);
  const merchant = require('./merchant-terrain-rules-33627.js').definition(id);
  const downtime = require('./downtime-resource-rules-33622.js').equipmentDefinition(id);
  return merchant && {...merchant, ...downtime};
 });
 if (node) module.exports = api;
 else root.ascEquipmentInstances1061 = api;
})(globalThis, function (definitionFor) {
 'use strict';

 const field = 'equippedInstances1061';
 const chronoCoreField = 'masterworksChronoCore1061';
 const slots = ['Weapon', 'Offhand', 'Shield', 'Armor', 'Accessory:0', 'Accessory:1'];
 const attachmentIds = {
  XR013: ['Weapon'], XR014: ['Accessory', 'Staff'], XR015: ['Armor', 'Accessory'],
  XR016: ['Weapon'], XR017: ['Armor', 'Shield'], XR018: ['Accessory'], XR019: ['Weapon'],
 };
 const copyFields = new Set(['key', 'kind', 'id', 'qty', 'instanceId', 'attachment']);
 const instanceFields = ['instanceId', 'attached', 'enhanced', 'enhancement', 'enhancementId', 'attachment', 'attachments', 'enhancements', 'sockets'];
 const record = value => !!value && typeof value === 'object' && !Array.isArray(value);
 const array = value => Array.isArray(value) ? value : [];
 const own = (object, key) => Object.hasOwn(object || {}, key);
 const clone = value => JSON.parse(JSON.stringify(value));
 const slotKey = (slot, index) => slot === 'Accessory' ? `${slot}:${index}` : slot;
 const isMarked = row => record(row) && instanceFields.some(key => own(row, key));
 const token = value => typeof value === 'string' && /^[A-Za-z0-9_.:-]{1,180}$/.test(value);
 const protectedItem = copy => ['bound', 'personal', 'quest', 'questControlled', 'protected', 'sealed', 'scripted',
  'fixed', 'retained', 'destroyed', 'destroyOnDeath'].some(flag => Boolean(copy?.[flag])) || copy?.transferable === false;

 function validAttachment(attachment) {
  if (!record(attachment) || !own(attachmentIds, attachment.id) || Object.keys(attachment).some(key => !['id', 'receipts'].includes(key))) return false;
  if (!own(attachment, 'receipts')) return true;
  const receipts = attachment.receipts;
  return record(receipts) && Object.keys(receipts).length <= 128 && Object.entries(receipts).every(([key, value]) =>
   token(key) && (token(value) || value === true || (Number.isSafeInteger(value) && value >= 0)));
 }

 function validCopy(row, definition = definitionFor(row?.id)) {
  if (!isMarked(row) || Object.keys(row).some(key => !copyFields.has(key)) || row.kind !== 'equipment' ||
      row.qty !== 1 || row.key !== `equipment:${row.id}` || !token(row.instanceId) || !validAttachment(row.attachment) ||
      !definition || protectedItem(definition) || /\bartifact\b/i.test(`${definition.rarity} ${definition.value}`)) return false;
  return attachmentIds[row.attachment.id].some(slot => slot === definition.slot || (slot === 'Staff' && definition.family === 'Staff'));
 }

 function validSlot(game, hero, key, row) {
  if (!slots.includes(key)) return false;
  const definition = definitionFor(row?.id);
  if (!validCopy(row, definition) || array(game.partyQuestItems).includes(row.id)) return false;
  const equipped = game.equipped?.[hero];
  const twoHanded = /two-handed/i.test(definitionFor(equipped?.Weapon)?.hands);
  if (twoHanded && (equipped?.Shield || equipped?.Offhand)) return false;
  if (key.startsWith('Accessory:')) {
   return definition.slot === 'Accessory' && Array.isArray(equipped?.Accessory) && equipped.Accessory.length <= 2 &&
    equipped.Accessory[Number(key.at(-1))] === row.id;
  }
  return equipped?.[key] === row.id && (key === 'Offhand'
   ? hero === 'Lyra' && definition.slot === 'Weapon' && /light/i.test(definition.hands)
   : definition.slot === key);
 }

 function collect(game) {
  const copies = new Map();
  const add = (row, hero, placement) => {
   if (copies.has(row.instanceId)) return false;
   copies.set(row.instanceId, {row, hero, placement});
   return true;
  };
  for (const [hero, rows] of Object.entries(game?.inventory || {})) {
   for (const row of array(rows)) {
    if (isMarked(row) && (!validCopy(row) || array(game.partyQuestItems).includes(row.id) || !add(row, hero, 'Inventory'))) return null;
   }
  }
  const equipped = game?.[field];
  if (equipped !== undefined && !record(equipped)) return null;
  for (const [hero, entries] of Object.entries(equipped || {})) {
   if (!record(entries) || !Object.keys(entries).length) return null;
   for (const [key, row] of Object.entries(entries)) {
    if (!validSlot(game, hero, key, row) || !add(row, hero, key)) return null;
   }
  }
  return copies;
 }

 function sameAttachment(a, b) {
  const ar = a.receipts || {}, br = b.receipts || {};
  return a.id === b.id && own(a, 'receipts') === own(b, 'receipts') &&
   Object.keys(ar).length === Object.keys(br).length && Object.entries(ar).every(([key, value]) => own(br, key) && br[key] === value);
 }

 function equipmentCount(game, hero, id) {
  const carried = array(game.inventory?.[hero]).filter(row => row?.kind === 'equipment' && row.id === id);
  const equipped = Object.values(game.equipped?.[hero] || {}).flat().filter(value => value === id);
  return carried.reduce((sum, row) => sum + Number(row.qty), equipped.length);
 }

 function accessoryShift(before, after, previous, next) {
  const oldSlots = before.equipped?.[previous.hero]?.Accessory;
  const newSlots = after.equipped?.[previous.hero]?.Accessory;
  return previous.placement === 'Accessory:1' && next.placement === 'Accessory:0' &&
   oldSlots?.length === 2 && newSlots?.length === 1 && oldSlots[1] === newSlots[0];
 }

 function validateTransition(before, after, actor) {
  const oldCopies = collect(before), newCopies = collect(after);
  if (!oldCopies || !newCopies) return 'Invalid equipment instance or attachment details.';
  if (oldCopies.size !== newCopies.size) return 'Equipment instance changes require an authorized transaction.';
  for (const [id, previous] of oldCopies) {
   const next = newCopies.get(id);
   if (!next || previous.hero !== next.hero || previous.row.id !== next.row.id || !sameAttachment(previous.row.attachment, next.row.attachment)) {
    return 'Equipment instance ownership and attachment details are room-owned.';
   }
   if (previous.placement !== next.placement && (actor !== previous.hero ||
       (!accessoryShift(before, after, previous, next) && equipmentCount(before, previous.hero, previous.row.id) !== equipmentCount(after, next.hero, next.row.id)))) {
    return 'Only the owning Hero may move an equipment instance between their Inventory and equipped slots.';
   }
  }
  return null;
 }

 function snapshot(game) {
  return game?.[field] === undefined ? undefined : clone(game[field]);
 }

 function apply(game, source) {
  if (source?.[field] === undefined) delete game[field];
  else game[field] = snapshot(source);
 }

 function equippedAt(game, hero, slot, index = 0) {
  return game?.[field]?.[hero]?.[slotKey(slot, index)];
 }

 function activeMountReceipt(forge, row) {
  const receipts = array(forge?.receipts);
  const mount = receipts.filter(receipt => receipt?.targetId === row?.instanceId &&
   ['install', 'strip'].includes(receipt?.operation)).at(-1);
  if (mount?.operation !== 'install' || mount.recipeId !== row.attachment?.id || mount.itemId !== row.id) return null;
  const uses = receipts.filter(receipt => receipt?.operation === 'install' && receipt.enhancementId === mount.enhancementId);
  if (uses.length !== 1) return null;
  const source = receipts.find(receipt => receipt?.operation === 'forge' && receipt.recipeId === mount.recipeId &&
   receipt.copyId === mount.enhancementId && receipt.hero === mount.hero && receipt.sequence < mount.sequence);
  return source ? mount : null;
 }

 function forgedEquipment(game, hero, recipeId, permits) {
  const campaign = game?.campaign, forge = campaign?.masterworksForge1061;
  if (campaign?.masterworksDowntime1061 !== true || !array(game.partyHeroes).includes(hero) ||
      !campaign.instanceId32537 || forge?.campaignId !== campaign.instanceId32537 || !Array.isArray(forge.receipts)) return [];
  const equipped = Object.entries(game[field]?.[hero] || {}).filter(([slot, item]) => permits.includes(slot) && item?.attachment?.id === recipeId);
  if (!equipped.length) return [];
  const copies = collect(game);
  if (!copies) return [];
  return equipped.filter(([slot, item]) => {
   const copy = copies.get(item.instanceId);
   // Forge ownership follows the physical item through transfer and Stash
   // recovery. The original installer need not be its current owner.
   return copy?.hero === hero && copy.placement === slot && !!activeMountReceipt(forge, item);
  }).map(([, item]) => item);
 }

 function eternalSteelArmor(game, hero) {
  return forgedEquipment(game, hero, 'XR017', ['Armor', 'Shield']).length ? 2 : 0;
 }

 function chronoScope(game, room) {
  const campaign = game?.campaign;
  if (campaign?.masterworksDowntime1061 !== true || !campaign.instanceId32537 || !campaign.currentQuest ||
      !Number.isSafeInteger(game.round) || game.round < 1) return null;
  const attempt = room ? game.questTransitionAuthority33626?.epoch ?? 0
   : [campaign.day, campaign.questAttempt ?? campaign.attempt];
  return JSON.stringify([campaign.instanceId32537, campaign.currentQuest, attempt, game.round]);
 }

 function startChronoCore(game, hero, token, additionalActions, room) {
  const scope = chronoScope(game, room), campaign = game?.campaign;
  if (!scope || game.phase !== 'Hero Phase' || campaign.downtime || campaign.campaignEnded ||
      ['Downed', 'Lost', 'Dead'].includes(campaign.heroFates?.[hero]?.status)) return null;
  const current = campaign[chronoCoreField], grants = current?.scope === scope ? current.grants : {};
  if (!record(grants) || own(grants, hero)) return null;
  const usedCopies = new Set(Object.values(grants).map(receipt => receipt?.instanceId));
  const item = forgedEquipment(game, hero, 'XR018', ['Accessory:0', 'Accessory:1']).find(item => !usedCopies.has(item.instanceId));
  if (!item) return null;
  const receipt = {instanceId: item.instanceId, token, actions: additionalActions()};
  campaign[chronoCoreField] = {scope, grants: {...grants, [hero]: receipt}};
  return receipt;
 }

 function preserveChronoCore(before, next) {
  if (!next?.campaign) return;
  const scope = chronoScope(next, true), current = before?.campaign?.[chronoCoreField];
  if (scope && current?.scope === scope && chronoScope(before, true) === scope && record(current.grants)) {
   next.campaign[chronoCoreField] = clone(current);
  } else delete next.campaign[chronoCoreField];
 }

 function storeEquipped(game, hero, slot, index, row) {
  if (!isMarked(row)) return;
  const heroes = game[field] ??= {};
  const entries = heroes[hero] ??= {};
  entries[slotKey(slot, index)] = clone(row);
 }

 function clearHero(game, hero) {
  if (!game?.[field]) return;
  delete game[field][hero];
  if (!Object.keys(game[field]).length) delete game[field];
 }

 function removeEquipped(game, hero, slot, index = 0) {
  const items = game?.[field]?.[hero];
  if (!items) return undefined;
  const key = slotKey(slot, index), row = items[key];
  delete items[key];
  if (key === 'Accessory:0' && items['Accessory:1']) {
   items['Accessory:0'] = items['Accessory:1'];
   delete items['Accessory:1'];
  }
  if (!Object.keys(items).length) clearHero(game, hero);
  return row;
 }

 return {field, chronoCoreField, isMarked, validCopy, collect, validateTransition, snapshot, apply, equippedAt, activeMountReceipt, eternalSteelArmor,
  startChronoCore, preserveChronoCore, storeEquipped, removeEquipped, clearHero};
});
