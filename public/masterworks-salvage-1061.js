// System 039 Salvaging. The source copy, finite material and preparation receipt commit together.
(function (root, factory) {
 const node = typeof module === 'object' && module.exports;
 const api = factory(
  () => node ? require('./masterworks-catalog-1061.js') : root.ascMasterworksCatalog1061,
  () => node ? require('./masterworks-downtime-rules-1061.js') : root.ascMasterworksDowntime1061,
  () => node ? require('./merchant-terrain-rules-33627.js') : root.ascMerchantTerrainRules33627,
  () => node ? require('./party-stash-rules-1061.js') : root.ascPartyStash1061,
  () => node ? require('./masterworks-forge-1061.js') : root.ascMasterworksForge1061,
  () => node ? require('./equipment-instances-1061.js') : root.ascEquipmentInstances1061,
 );
 if (node) module.exports = api;
 else root.ascMasterworksSalvage1061 = api;
})(globalThis, function (catalog, preparation, merchant, stash, forge, instances) {
 'use strict';

 const activity = 'DT09';
 const list = value => Array.isArray(value) ? value : [];
 const slots = ['Weapon', 'Offhand', 'Shield', 'Armor', 'Accessory'];
 const questId = entry => typeof entry === 'string' ? entry : entry?.id;
 const quantityOf = item => typeof item?.qty === 'string' && /^\d+$/.test(item.qty.trim()) ? Number(item.qty) : item?.qty;
 const depleted = 'The required salvage material is unavailable in the current Loot supply or this Hero’s Inventory is full.';
 const questBlocked = 'The Campaign has not released this Quest Item from its story requirements.';

 // Only uses with a specific, bounded end in the workbook can release a still-held
 // card. Keys returned by an objective are already absent from party ownership.
 const completedUses = {
  LT116: ['Q001'], LT117: ['Q001', 'Q003'], LT118: ['Q003'], LT119: ['Q002'], LT121: ['Q004'],
  LT123: ['Q002'], LT126: ['Q003'], LT163: ['Q021'], LT167: ['Q027'], LT177: ['Q048'],
  LT181: ['Q054', 'Q059'], LT182: ['Q057', 'Q060'], LT183: ['Q059', 'Q060'],
  LT187: ['Q066', 'Q069', 'Q071'], LT188: ['Q069', 'Q072'], LT189: ['Q071', 'Q072'],
 };
 const closedScopes = {
  LT162: 'WE006', LT168: 'WE012', LT169: 'WE012', LT171: 'WE012', LT173: 'WE016',
  LT174: 'WE014', LT175: 'WE016', LT176: 'WE016', LT179: 'WE020', LT180: 'WE020', LT185: 'WE024',
 };

 function questReleased(game, id) {
  const campaign = game.campaign;
  if (campaign.afterQuestExplore32920?.active) return false;
  const uses = completedUses[id];
  if (uses) return uses.every(quest => campaign.questStatus?.[quest] === 'Completed' &&
   list(campaign.history).some(row => row.quest === quest && row.outcome === 'Completed'));
  const scope = closedScopes[id];
  if (!scope || !/^WE\d{3}$/.test(campaign.activeEvent || '') || campaign.activeEvent <= scope) return false;
  const settlement = game.worldEventAuthority33627?.settlements?.[`${campaign.instanceId32537}|${scope}`];
  // Solo and legacy Event transitions lack typed settlements, but keep the
  // completed Quest history from the closed three-Quest Event.
  const firstQuest = (Number(scope.slice(2)) - 1) * 3 + 1;
  const questIds = Array.from({length: 3}, (_, index) => `Q${String(firstQuest + index).padStart(3, '0')}`);
  return settlement?.event === scope || list(campaign.history).some(row => questIds.includes(row.quest) && row.outcome === 'Completed');
 }

 function protectedCopy(copy) {
  return ['bound', 'personal', 'questControlled', 'protected', 'sealed', 'scripted', 'fixed', 'retained', 'destroyed', 'destroyOnDeath']
   .some(flag => Boolean(copy?.[flag])) || copy?.transferable === false;
 }

 function hasAttachment(copy) {
  return ['attached', 'enhanced', 'enhancement', 'enhancementId', 'attachment'].some(flag => Boolean(copy?.[flag])) ||
   ['attachments', 'enhancements', 'sockets'].some(flag => list(copy?.[flag]).some(Boolean));
 }

 function isAvailableCopy(game, item, definition) {
  const rarity = definition?.rarity;
  if (!rarity) return false;
  const deck = game.equipmentDecks?.[rarity];
  if (Array.isArray(deck)) return !/\b(?:artifact|unique)\b/i.test(`${rarity} ${definition.value}`) || !deck.includes(item.id);
  // These named Artifact rarities are deliberately outside the five ordinary
  // Equipment draws. Keep their returned copies in their own rarity supply.
  return deck === undefined && / Artifact$/.test(rarity);
 }

 function candidates(game, hero, resourceSequence) {
  const rows = game.inventory?.[hero] ?? [];
  const sourceTable = catalog()?.salvage;
  if (!Array.isArray(rows) || !Array.isArray(sourceTable)) return {options: [], unavailable: [], ledger: null};
  const recipes = new Map(sourceTable.map(row => [row.inputId, row]));
  const ledger = stash()?.snapshot(game);
  const physical = instances()?.collect(game);
  const sequence = resourceSequence ?? game.resourceAuthority3310?.seq ?? null;
  const plans = new Map();
  const options = [], unavailable = [];
  const questItems = list(game.partyQuestItems);
  const forgeLedger = game.campaign[forge()?.field];
  const physicalQuestCopies = id => Object.values(game.inventory || {}).flatMap(list).concat(list(ledger?.items).map(entry => entry?.item))
   .filter(row => row?.kind === 'loot' && row.id === id).reduce((total, row) => total + quantityOf(row), 0);

  function add(item, source, sourceId, {entry, target, slot, index = sourceId, reason} = {}) {
   const recipe = recipes.get(item?.id), inputQuantity = quantityOf(item);
   if (!recipe || recipe.inputKind !== item.kind || !Number.isSafeInteger(inputQuantity) || inputQuantity < 1 ||
       item.key !== `${item.kind}:${item.id}`) return;
   const definition = merchant()?.definition(item.id, item.kind);
   const isQuest = recipe.inputCategory === 'Quest Item' || definition?.quest === true;
   const sourceIdKey = [source, sourceId, item.key, item.instanceId ?? null];
   const ownedCount = source === 'inventory' ? rows.filter(row => row?.key === item.key).reduce((total, row) => total + Number(row.qty), 0) : null;
   const view = {source, itemRef: JSON.stringify([...sourceIdKey, inputQuantity, ownedCount, sequence]),
    selectionKey: JSON.stringify(sourceIdKey), itemId: item.id, itemKind: item.kind, itemCategory: recipe.inputCategory,
    itemName: recipe.inputName, rarity: definition?.rarity, inputQuantity,
    materialId: recipe.materialId, materialName: recipe.materialName, quantity: recipe.quantity,
    ...(target ? {requiresConfirmation: true, baseItemName: recipes.get(target.id)?.inputName} : {})};
   if (protectedCopy(item) || protectedCopy(entry) || protectedCopy(definition)) reason = 'This copy is still bound, fixed, sealed, or protected by its source.';
   const inQuestLedger = questItems.some(row => questId(row) === item.id);
   if (!reason && (isQuest || item.quest || entry?.quest || inQuestLedger)) {
    if (!isQuest || !questReleased(game, item.id)) reason = questBlocked;
    else if (physicalQuestCopies(item.id) + questItems.filter(row => questId(row) === item.id).length !== 1) {
     reason = 'The exact Quest Item copy cannot be reconciled.';
    }
    else if (list(game.lootDeck).some(row => questId(row) === item.id)) reason = 'The reserved Quest Item supply already holds a copy.';
   }
   if (!reason && hasAttachment(item)) reason = 'Salvage the mounted enhancement separately before Salvaging this item.';
   if (!reason && source === 'equipped') reason = 'Unequip this item before Salvaging.';
   if (!reason && item.kind === 'equipment' && !isAvailableCopy(game, item, definition)) reason = 'This item’s Equipment supply is unavailable.';
   if (!reason) {
    const key = `${recipe.materialId}:${recipe.quantity}`;
    if (!plans.has(key)) plans.set(key, preparation().planMaterial(game, hero, recipe.materialId, recipe.quantity));
    const plan = plans.get(key);
    if (plan.error) reason = depleted;
    else options.push({view, item, sourceId, slot, index, plan, definition, isQuest, target});
   }
   if (reason) unavailable.push({...view, reason});
  }

  function mounted(row, source, sourceId, location) {
   if (!row?.attachment) return;
   const receipt = instances()?.activeMountReceipt(forgeLedger, row);
   const id = row.attachment.id;
   const target = {id: row.id, instanceId: row.instanceId, attachment: row.attachment};
   const item = {id, key: `masterworks:${id}`, kind: 'masterworks', qty: 1, instanceId: receipt?.enhancementId};
   const stashCopies = list(ledger?.items).filter(entry => entry?.item?.instanceId === row.instanceId);
   const equippedOrCarried = physical?.get(row.instanceId);
   const exact = physical && (source === 'masterworks' ? !equippedOrCarried && !stashCopies.length :
    source === 'stash' ? instances()?.validCopy(row) && !equippedOrCarried && stashCopies.length === 1 :
    equippedOrCarried?.hero === hero && equippedOrCarried.row === row && !stashCopies.length);
   const reason = !exact || !receipt ? 'The enhancement’s original Forge receipt and exact base copy are unavailable.' :
    protectedCopy(row) || protectedCopy(location?.entry) ? 'The enhancement is mounted on a protected copy.' : undefined;
   add(item, 'mounted', [source, sourceId], {...location, reason, target});
  }

  rows.forEach((item, index) => {
   add(item, 'inventory', index);
   mounted(item, 'inventory', index, {index});
  });
  const equipped = game.equipped?.[hero];
  for (const slot of slots) {
   const ids = slot === 'Accessory' ? list(equipped?.[slot]) : [equipped?.[slot]];
   ids.forEach((id, index) => {
    if (!id) return;
    const instance = instances()?.equippedAt(game, hero, slot, index);
    const item = instance ?? {key: `equipment:${id}`, kind: 'equipment', id, qty: 1};
    add(item, 'equipped', [slot, index]);
    mounted(instance, 'equipped', [slot, index], {slot, index});
   });
  }
  ledger?.items.forEach((entry, index) => {
   if (typeof entry?.id !== 'string' || ledger.items.filter(item => item?.id === entry.id).length !== 1) return;
   add(entry.item, 'stash', entry.id, {entry, index});
   mounted(entry.item, 'stash', entry.id, {entry, index});
  });
  questItems.forEach((entry, index) => {
   const id = questId(entry), recipe = recipes.get(id);
   if (recipe?.inputKind !== 'loot') return;
   const item = {...(typeof entry === 'object' ? entry : {}), key: `loot:${id}`, id, kind: 'loot', qty: entry?.qty ?? 1};
   let reason;
   if (recipe.inputCategory !== 'Quest Item') reason = 'This party-held Campaign relic remains reserved for its story use.';
   else if (item.qty !== 1 || questItems.filter(row => questId(row) === id).length !== 1) reason = 'The exact Quest Item copy cannot be reconciled.';
   add(item, 'quest', index, {reason});
  });
  for (const row of forge()?.salvageCopies(game, hero) || []) {
   const item = {...row, kind: 'masterworks', key: `masterworks:${row.id}`, qty: 1};
   add(item, 'masterworks', row.instanceId);
   mounted(row, 'masterworks', row.instanceId);
  }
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

 function removeCopy(rows, index, item) {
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

  const {view, item, sourceId, index, slot, plan, definition, isQuest, target} = selected;
  const {source, itemId, materialId, quantity} = view;
  const next = {...game, campaign: {...game.campaign}, lootDeck: plan.lootDeck, inventory: {...game.inventory, [hero]: plan.inventory}};
  let stashEntryId;
  if (source === 'inventory') removeCopy(plan.inventory, index, plan.inventory[index]);
  if (source === 'stash') {
   stashEntryId = sourceId;
   removeCopy(ledger.items, index, ledger.items[index].item);
   next.campaign.partyStash1061 = ledger;
  }
  if (source === 'quest') next.partyQuestItems = game.partyQuestItems.filter((_, entry) => entry !== index);
  if (view.itemKind === 'equipment') {
   const rarity = definition.rarity;
   next.equipmentDecks = {...game.equipmentDecks, [rarity]: [...list(game.equipmentDecks?.[rarity]), itemId]};
  } else if (view.itemKind === 'loot') {
   // Released objective cards remain in nonrandom supply; normal Loot, even a
   // Consumable, returns to the same shared finite draw supply as before.
   next.lootDeck = [...plan.lootDeck, isQuest ? {id: itemId, qty: 1, quest: true, sealed: true} : itemId];
  } else {
   const retired = forge()?.planSalvage(game, hero, {recipeId: itemId, copyId: item.instanceId, target, reference: itemRef});
   if (!retired) return {error: 'The exact Masterworks ownership or mount receipt is unavailable.'};
   next.campaign[forge().field] = retired;
   if (target) {
    const [baseSource, baseId] = sourceId;
    const base = row => ({key: row.key, kind: row.kind, id: row.id, qty: row.qty});
    if (baseSource === 'inventory') plan.inventory[index] = base(plan.inventory[index]);
    if (baseSource === 'stash') {
     stashEntryId = baseId;
     ledger.items[index].item = base(ledger.items[index].item);
     next.campaign.partyStash1061 = ledger;
    }
    if (baseSource === 'equipped') {
     // Removing this metadata must not reorder the actual Accessory slots.
     instances().apply(next, game);
     const heroEntries = next[instances().field][hero];
     delete heroEntries[slot === 'Accessory' ? `${slot}:${index}` : slot];
     if (!Object.keys(heroEntries).length) instances().clearHero(next, hero);
    }
   }
  }

  const result = rules.recordPreparation(next, hero, activity, token, {source, itemId, materialId, quantity,
   ...(stashEntryId ? {stashEntryId} : {}), ...(view.itemKind === 'masterworks' ? {copyId: item.instanceId} : {}),
   ...(target ? {targetId: target.instanceId, baseItemId: target.id} : {})});
  if (result.error) return result;
  Object.assign(game, next);
  if (!Object.hasOwn(next, instances().field)) delete game[instances().field];
  return {...result, ...view};
 }

 return {availability, options, salvage};
});
