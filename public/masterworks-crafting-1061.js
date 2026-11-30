// Systems 027 and 027A. A quote never creates, activates or consumes a copy.
(function (root, factory) {
 const node = typeof module === 'object' && module.exports;
 const rules = factory(
  () => node ? require('./masterworks-catalog-1061.js') : root.ascMasterworksCatalog1061,
  () => node ? require('./masterworks-research-1061.js') : root.ascMasterworksResearch1061,
  () => node ? require('./downtime-rules-33622.js') : root.ascDowntimeRules33622,
  () => node ? require('./merchant-terrain-rules-33627.js') : root.ascMerchantTerrainRules33627,
  () => node ? require('./first-visit-rules-v1061.js') : root.ascFirstVisit1061,
  () => node ? require('./party-stash-rules-1061.js') : root.ascPartyStash1061,
 );
 if (node) module.exports = rules;
 else root.ascMasterworksCrafting1061 = rules;
})(globalThis, function (catalog, research, downtime, merchant, firstVisit, stash) {
 'use strict';

 const tiers = ['I', 'II', 'III', 'IV', 'V'];
 // Loot Deck v10.61 marks these XR inputs as both Rare/Epic and Crafting Material.
 const crystalMaterials = new Set(['LT030', 'LT037', 'LT062', 'LT065', 'LT066', 'LT067', 'LT068', 'LT070', 'LT085', 'LT093']);
 const crystalId = 'LT159';
 const protectedFlags = ['bound', 'personal', 'quest', 'questControlled', 'protected', 'artifact', 'craftExclusive',
  'equipped', 'attached', 'enhanced', 'enhancement', 'enhancementId', 'attachment', 'sealed', 'scripted', 'fixed', 'retained', 'destroyed'];
 const failure = error => ({error});
 const list = value => Array.isArray(value) ? value : [];
 const copyLimit = recipe => /^1 (?:party|available) copy\b/.test(recipe?.copyAndSocketRules) ? 1 : null;

 function facilityAvailable(game, hero, {tool}) {
  const position = merchant()?.position(game, hero);
  if (!position) return false;
  const key = `${position.x},${position.y}`;
  const tile = game.tiles?.[key];
  if (!tile?.id || tile.revealed === false || tile.craftingPermitted === false ||
      firstVisit()?.serviceAvailable(game, {id: tile.id, key, hero}) !== true) return false;
  const changes = game.campaign.facilityChanges?.[tile.id];
  const disabled = list(changes?.disabled);
  if (disabled.includes(tool)) return false;
  const councilWorkshop = tile.id === 'L088' && tool === 'Master Workbench' && !disabled.includes('Workbench');
  return councilWorkshop || tile.id === 'L089' && tool === 'Master Forge' ||
   [...list(tile.facilities), ...list(changes?.added)].includes(tool);
 }

 function restricted(copy) {
  return protectedFlags.some(flag => Boolean(copy?.[flag])) || copy?.transferable === false ||
   ['attachments', 'enhancements', 'sockets'].some(flag => list(copy?.[flag]).some(Boolean));
 }

 function validLoot(copy, definition) {
  const quantity = typeof copy?.qty === 'string' && /^\d+$/.test(copy.qty) ? Number(copy.qty) : copy?.qty;
  return copy?.kind === 'loot' && copy.id === definition.id && copy.key === `loot:${definition.id}` &&
   Number.isSafeInteger(quantity) && quantity > 0 && quantity <= definition.stack;
 }

 function availableCopies(game, hero, ledger, definition) {
  if (definition.quest || restricted(definition) || list(game.partyQuestItems).includes(definition.id)) return [];
  const copies = [];
  list(game.inventory?.[hero]).forEach((item, index) => {
   if (validLoot(item, definition) && !restricted(item)) copies.push({source: 'inventory', index, quantity: item.qty});
  });
  for (const entry of list(ledger?.items)) {
   if (validLoot(entry.item, definition) && !restricted(entry) && !restricted(entry.item)) {
    copies.push({source: 'stash', entryId: entry.id, quantity: entry.item.qty});
   }
  }
  return copies;
 }

 function partyHasResult(game, ledger, id) {
  const hasCopy = item => item?.id === id && Number.isSafeInteger(item.qty) && item.qty > 0 && !item.destroyed;
  return Object.values(game.inventory || {}).some(rows => list(rows).some(hasCopy)) ||
   Object.values(game.equipped || {}).some(slots => Object.values(slots || {}).flat().some(item => item === id || item?.id === id)) ||
   list(ledger?.items).some(entry => hasCopy(entry?.item));
 }

 function accessError(game, hero) {
  if (game?.campaign?.downtime !== true || game.campaign.campaignEnded) return 'Craft during Campaign Downtime.';
  const actor = merchant()?.body(game, hero);
  if (!list(game.partyHeroes).includes(hero) || !(Number(actor?.hp) > 0) ||
      ['Downed', 'Lost', 'Dead'].includes(game.campaign.heroFates?.[hero]?.status)) return 'Choose an eligible surviving Hero.';
  return null;
 }

 function quote(game, hero, recipeId, {canCraftAt = facilityAvailable, useCrystal = false} = {}) {
  const unavailable = accessError(game, hero);
  if (unavailable) return failure(unavailable);
  const campaign = game.campaign;
  const recipe = catalog()?.recipes.find(row => row.id === recipeId);
  if (!recipe) return failure('Choose an authored Masterworks recipe.');
  if (tiers.indexOf(downtime()?.tier(game, recipe.profession)) < tiers.indexOf(recipe.tier)) {
   return failure(`${recipe.profession} Tier ${recipe.tier} required.`);
  }
  if (research()?.knowsRecipe(game, recipeId) !== true) return failure('The party has not learned this blueprint.');
  const facility = {recipeId, profession: recipe.profession, tool: recipe.tool};
  if (campaign.craftingPermitted === false || typeof canCraftAt !== 'function' ||
      canCraftAt(game, hero, facility) !== true) return failure(`Requires access to ${recipe.tool}.`);

  const ledger = stash()?.snapshot(game);
  const stashIds = list(ledger?.items).map(entry => entry?.id);
  if (campaign.partyStash1061 && (!ledger || stashIds.some(id => typeof id !== 'string' || !id) ||
      new Set(stashIds).size !== stashIds.length)) return failure('Party Stash ownership is unavailable.');
  const limitedCopy = copyLimit(recipe);
  if (limitedCopy && partyHasResult(game, ledger, recipeId)) return failure('The party already has the allowed copy of this result.');
  const partyItems = list(game.partyQuestItems);
  const retained = recipe.retained.map(id => ({id, definition: merchant()?.definition(id, 'loot')}));
  for (const {id, definition} of retained) {
   const possessed = copy => definition && validLoot(copy, definition) && !copy.destroyed;
   const owned = Object.values(game.inventory || {}).some(rows => list(rows).some(possessed));
   const stashed = list(ledger?.items).some(entry => possessed(entry.item));
   if (!partyItems.includes(id) && !owned && !stashed) return failure(`The party must possess ${id}${definition ? ` ${definition.name}` : ''}.`);
  }

  const crystal = merchant()?.definition(crystalId, 'loot');
  let crystalAvailable = useCrystal === true && (partyItems.includes(crystalId) ||
   Boolean(crystal && availableCopies(game, hero, ledger, crystal).length));
  let substitution = null;
  const materials = [];
  for (const material of recipe.materials) {
   const {id, quantity} = material;
   const definition = merchant()?.definition(id, 'loot');
   if (!definition || partyItems.includes(id) || definition.quest || restricted(definition)) {
    return failure(`The required input ${id} is unavailable or protected.`);
   }
   let remaining = quantity;
   const copies = [];
   for (const copy of availableCopies(game, hero, ledger, definition)) {
    const take = Math.min(remaining, copy.quantity);
    if (take > 0) copies.push({...copy, quantity: take});
    remaining -= take;
   }
   if (remaining === 1 && crystalAvailable && crystalMaterials.has(id) && ['Rare', 'Epic'].includes(definition.rarity)) {
    substitution = {id, quantity: 1, crystalId};
    crystalAvailable = false;
    remaining--;
   }
   if (remaining > 0) return failure(`Missing ${definition.name}: ${quantity - remaining}/${quantity}.`);
   materials.push({id, required: quantity, quantity: copies.reduce((total, copy) => total + copy.quantity, 0), copies});
  }
  const position = merchant()?.position(game, hero), tile = game.tiles?.[`${position?.x},${position?.y}`];
  const highForge = recipe.profession === 'Blacksmithing' && tile?.id === 'L089' && facilityAvailable(game, hero, {tool: 'Master Forge'});
  const goldCost = Math.max(0, recipe.gold - (highForge ? 5 : 0)), gold = Number(game.gold);
  if (!Number.isSafeInteger(gold) || gold < goldCost) return failure(`Requires ${goldCost} Gold.`);

  return {recipeId, resultId: recipeId, resultName: recipe.name, resultQuantity: 1, profession: recipe.profession,
   tier: recipe.tier, tool: recipe.tool, goldCost, craftTime: recipe.craftActions, actionCost: 0,
   materials, retained: retained.map(({id}) => id), substitution, copyLimit: limitedCopy};
 }

 return {quote, accessError, copyLimit};
});
