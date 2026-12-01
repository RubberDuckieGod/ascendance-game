// System 039 Salvaging. The source copy, finite material and preparation receipt commit together.
(function (root, factory) {
 const node = typeof module === 'object' && module.exports;
 const api = factory(
  () => node ? require('./masterworks-catalog-1061.js') : root.ascMasterworksCatalog1061,
  () => node ? require('./masterworks-downtime-rules-1061.js') : root.ascMasterworksDowntime1061,
  () => node ? require('./merchant-terrain-rules-33627.js') : root.ascMerchantTerrainRules33627,
  () => node ? require('./party-stash-rules-1061.js') : root.ascPartyStash1061,
 );
 if (node) module.exports = api;
 else root.ascMasterworksSalvage1061 = api;
})(globalThis, function (catalog, preparation, merchant, stash) {
 'use strict';

 const activity = 'DT09';

 function protectedCopy(copy) {
  if (!copy) return false;
  return ['equipped', 'bound', 'personal', 'quest', 'questControlled', 'protected', 'artifact', 'unique', 'craftExclusive',
   'attached', 'enhanced', 'enhancement', 'enhancementId', 'attachment', 'sealed', 'scripted', 'fixed', 'retained', 'destroyed']
   .some(flag => Boolean(copy[flag])) || copy.transferable === false ||
   ['attachments', 'enhancements', 'sockets'].some(flag => Array.isArray(copy[flag]) && copy[flag].some(Boolean));
 }

 function exactRule(game, item) {
  if (item?.kind !== 'equipment' || item.key !== `equipment:${item.id}` ||
      !Number.isSafeInteger(item.qty) || item.qty < 1 || protectedCopy(item) || game.partyQuestItems?.includes(item.id)) return null;
  const recipe = catalog()?.salvage?.find(row => row.inputId === item.id);
  if (!recipe) return null;
  const definition = merchant()?.definition(item.id, 'equipment');
  if (!definition || protectedCopy(definition) || /\b(?:artifact|unique)\b/i.test(`${definition.rarity} ${definition.value}`) ||
      !Array.isArray(game.equipmentDecks?.[definition.rarity])) return null;
  return {recipe, definition};
 }

 function candidates(game, hero, resourceSequence) {
  const rows = game.inventory?.[hero] ?? [];
  const planMaterial = preparation()?.planMaterial;
  if (!Array.isArray(rows) || !planMaterial) return {options: [], unavailable: [], ledger: null};
  const ledger = stash()?.snapshot(game);
  const sequence = resourceSequence ?? game.resourceAuthority3310?.seq ?? null;
  const plans = new Map();
  const options = [];
  const unavailable = new Map();

  function add(item, source, index, entry) {
   const match = exactRule(game, item);
   if (!match || protectedCopy(entry)) return;
   const {recipe, definition} = match;
   const {materialId, quantity} = recipe;
   const materialName = merchant().definition(materialId, 'loot').name;
   if (!plans.has(materialId)) plans.set(materialId, planMaterial(game, hero, materialId, quantity));
   const plan = plans.get(materialId);
   if (plan.error) {
    unavailable.set(item.id, {itemName: definition.name, materialName, quantity});
    return;
   }
   const count = source === 'inventory' ? rows.filter(row => row?.key === item.key).reduce((total, row) => total + Number(row.qty), 0) : null;
   const id = source === 'inventory' ? index : entry.id;
   const itemRef = JSON.stringify([source, id, item.key, item.qty, item.instanceId ?? null, count, sequence]);
   options.push({view: {source, itemRef, itemId: item.id, itemName: definition.name, materialId,
    materialName, quantity}, definition, index, plan,
    ...(entry ? {stashEntryId: entry.id} : {})});
  }

  rows.forEach((item, index) => add(item, 'inventory', index));
  ledger?.items.forEach((entry, index) => {
   if (typeof entry?.id === 'string' && ledger.items.filter(item => item?.id === entry.id).length === 1) {
    add(entry.item, 'stash', index, entry);
   }
  });
  return {options, unavailable: [...unavailable.values()], ledger};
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
  if (item.qty === 1) rows.splice(index, 1);
  else item.qty--;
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
