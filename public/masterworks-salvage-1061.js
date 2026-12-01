// System 039 Salvaging. The source copy, finite material and preparation receipt commit together.
(function (root, factory) {
 const node = typeof module === 'object' && module.exports;
 const api = factory(
  () => node ? require('./masterworks-catalog-1061.js') : root.ascMasterworksCatalog1061,
  () => node ? require('./masterworks-downtime-rules-1061.js') : root.ascMasterworksDowntime1061,
  () => node ? require('./merchant-terrain-rules-33627.js') : root.ascMerchantTerrainRules33627,
  () => node ? require('./party-stash-rules-1061.js') : root.ascPartyStash1061,
  () => node ? require('./equipment-instances-1061.js') : root.ascEquipmentInstances1061,
 );
 if (node) module.exports = api;
 else root.ascMasterworksSalvage1061 = api;
})(globalThis, function (catalog, preparation, merchant, stash, instances) {
 'use strict';

 const activity = 'DT09';
 const slots = ['Weapon', 'Offhand', 'Shield', 'Armor', 'Accessory'];
 const quantityOf = item => typeof item?.qty === 'string' && /^\d+$/.test(item.qty.trim()) ? Number(item.qty) : item?.qty;

 function protectedCopy(copy) {
  if (!copy) return false;
  return ['equipped', 'bound', 'personal', 'quest', 'questControlled', 'protected', 'artifact', 'unique', 'craftExclusive',
   'attached', 'enhanced', 'enhancement', 'enhancementId', 'attachment', 'sealed', 'scripted', 'fixed', 'retained', 'destroyed', 'destroyOnDeath']
   .some(flag => Boolean(copy[flag])) || copy.transferable === false ||
   ['attachments', 'enhancements', 'sockets'].some(flag => Array.isArray(copy[flag]) && copy[flag].some(Boolean));
 }

 function candidates(game, hero, resourceSequence) {
  const rows = game.inventory?.[hero] ?? [];
  const planMaterial = preparation()?.planMaterial;
  if (!Array.isArray(rows) || !planMaterial) return {options: [], unavailable: [], ledger: null};
  const ledger = stash()?.snapshot(game);
  const recipes = new Map(catalog().salvage.map(row => [row.inputId, row]));
  const sequence = resourceSequence ?? game.resourceAuthority3310?.seq ?? null;
  const plans = new Map();
  const options = [], unavailable = [];

  function add(item, source, index, entry) {
   const recipe = recipes.get(item?.id), quantity = quantityOf(item);
   if (!recipe || item.key !== `equipment:${item.id}` || item.kind !== 'equipment' ||
       !Number.isSafeInteger(quantity) || quantity < 1) return;
   const definition = merchant()?.definition(item.id, 'equipment');
   if (!definition) return;
   const {materialId, quantity: materialQuantity} = recipe;
   const materialName = merchant().definition(materialId, 'loot').name;
   const count = source === 'inventory' ? rows.filter(row => row?.key === item.key).reduce((total, row) => total + Number(row.qty), 0) : null;
   const locator = [source, entry?.id ?? index, item.key, item.instanceId ?? null];
   const view = {source, itemRef: JSON.stringify([...locator, quantity, count, sequence]), selectionKey: JSON.stringify(locator),
    itemId: item.id, itemName: definition.name, itemKind: 'equipment', itemCategory: definition.type, rarity: definition.rarity,
    materialId, materialName, quantity: materialQuantity};
   let reason;
   if (protectedCopy(item) || protectedCopy(entry) || protectedCopy(definition) ||
       game.partyQuestItems?.some(questItem => (questItem?.id ?? questItem) === item.id) ||
       /\b(?:artifact|unique)\b/i.test(`${definition.rarity} ${definition.value}`)) {
    reason = 'Attached, bound, unique or otherwise protected Equipment cannot be salvaged.';
   } else if (source === 'equipped') {
    reason = 'Unequip this item before Salvaging.';
   } else if (!Array.isArray(game.equipmentDecks?.[definition.rarity])) {
    reason = 'This item’s Equipment supply is unavailable.';
   } else {
    if (!plans.has(materialId)) plans.set(materialId, planMaterial(game, hero, materialId, materialQuantity));
    const plan = plans.get(materialId);
    if (plan.error) reason = 'The material requires available Loot supply and room in Inventory.';
    else options.push({view, definition, index, plan, ...(entry ? {stashEntryId: entry.id} : {})});
   }
   if (reason) unavailable.push({...view, reason});
  }

  rows.forEach((item, index) => add(item, 'inventory', index));
  const equipped = game.equipped?.[hero];
  for (const slot of slots) {
   const ids = slot === 'Accessory' ? equipped?.[slot] || [] : [equipped?.[slot]];
   if (Array.isArray(ids)) ids.forEach((id, index) => {
    if (!id) return;
    const item = instances()?.equippedAt(game, hero, slot, index) ?? {id, key: `equipment:${id}`, kind: 'equipment', qty: 1};
    add(item, 'equipped', [slot, index]);
   });
  }
  ledger?.items.forEach((entry, index) => {
   if (typeof entry?.id === 'string' && ledger.items.filter(item => item?.id === entry.id).length === 1) {
    add(entry.item, 'stash', index, entry);
   }
  });
  return {options, unavailable, ledger};
 }

 function availability(game, hero, {resourceSequence} = {}) {
  const error = preparation().validatePreparation(game, hero, activity);
  if (error) return {error, options: [], unavailable: []};
  const {options, unavailable} = candidates(game, hero, resourceSequence);
  return {options: options.map(option => option.view), unavailable};
 }

 function options(game, hero, context) {
  return availability(game, hero, context).options;
 }

 function removeCopy(rows, index, stashCopy = false) {
  const item = stashCopy ? rows[index].item : rows[index];
  const remaining = quantityOf(item) - 1;
  if (remaining === 0) rows.splice(index, 1);
  else item.qty = remaining;
 }

 function salvage(game, hero, choice, {resourceSequence} = {}) {
  const {token, itemRef} = choice || {};
  const rules = preparation();
  if (!rules || typeof token !== 'string') return {error: 'Choose this activity from the current Downtime.'};
  const invalid = rules.validatePreparation(game, hero, activity, token);
  if (invalid) return {error: invalid};
  const {options, ledger} = candidates(game, hero, resourceSequence);
  const selected = typeof itemRef === 'string' && options.find(option => option.view.itemRef === itemRef);
  if (!selected) return {error: 'That salvage copy or its material is unavailable. Refresh the choices.'};

  const {view, definition, index, plan, stashEntryId} = selected;
  const lootDeck = plan.lootDeck;
  const inventory = plan.inventory;
  if (view.source === 'inventory') removeCopy(inventory, index);
  else removeCopy(ledger.items, index, true);
  const returned = [...game.equipmentDecks[definition.rarity], view.itemId];

  const result = rules.recordPreparation(game, hero, activity, token, {
   source: view.source, itemId: view.itemId, materialId: view.materialId, quantity: view.quantity,
   ...(stashEntryId ? {stashEntryId} : {}),
  });
  if (result.error) return result;
  game.lootDeck = lootDeck;
  game.inventory = {...game.inventory, [hero]: inventory};
  game.equipmentDecks = {...game.equipmentDecks, [definition.rarity]: returned};
  if (view.source === 'stash') game.campaign.partyStash1061 = ledger;
  return {...result, ...view};
 }

 return {availability, options, salvage};
});
