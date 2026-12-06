// Read-only index of the recipes that make or require each item.
(function(root, factory) {
 const rules = factory();
 if (typeof module === 'object' && module.exports) module.exports = rules;
 else root.ascCraftingTreeRules1061 = rules;
})(globalThis, () => {
 'use strict';

 const physicalItem = /^(?:LT|EQ|XR)\d+$/;
 const authoredId = /^(?:LT|EQ|XR|CR)\d+$/i;
 const fragmentCost = "Spends the only Chieftain's Crown Fragment in the campaign.";
 const recipeNotes = {
  CR025: ['Transfers the available Blessed Morningstar from the Rare Equipment Deck.'],
  CR148: ['Transfers the single available Silver Ingot from the Loot Deck.'],
  CR149: ['Transfers the single available Gold Ingot from the Loot Deck.'],
  CR150: ['Transfers the single available Dwarven Steel Bar from the Loot Deck.'],
  CR151: ['Transfers the single available Blessed Silver from the Loot Deck. Salvage draws from the same supply.'],
  CR173: ['Draws one eligible Merchant or Caravan Loot card.'],
  CR187: [fragmentCost, 'CR200 also requires that copy.'],
  CR191: ['Records the Phoenix Heart Reliquary in Campaign Trophies.'],
  CR192: ['Records the Protected Codex of Eternity in Campaign Trophies.'],
  CR194: ['Records the World Tree Reliquary in Campaign Trophies.'],
  CR196: ['Records the Cataloged Dragonlord Hoard in Campaign Trophies.'],
  CR197: ['Records the Focused Crystal of Creation in Campaign Trophies.'],
  CR198: ['Records the Eternal Forge Crucible in Campaign Trophies.'],
  CR195: ['Records the Restored Crown of the First King in Campaign Trophies.'],
  CR199: ['Records the Stonebrook Hero Monument in Campaign Trophies.', 'Ancient Banner can be spent from Party Quest Items.'],
  CR200: [fragmentCost, 'CR187 also requires that copy.', "Hero's Writ can be spent from Party Quest Items.", 'Complete all nine Goblin Uprising main quests through Q012.',
   'Records the Goblin Uprising Commemorative Relic in Campaign Trophies.'],
 };

 function itemKey(value) {
  if (typeof value !== 'string') return '';
  const key = value.trim();
  const crafted = key.match(/^CRAFT:(CR\d+):/i);
  if (crafted) return crafted[1].toUpperCase();
  return authoredId.test(key) ? key.toUpperCase() : key;
 }

 function resultKey(recipe) {
  const id = itemKey(recipe?.resultId);
  return physicalItem.test(id) ? id : itemKey(recipe?.id);
 }

 function build({recipes = [], masterworks = [], lookup = () => null} = {}) {
  const recipesById = new Map();
  const producers = new Map();
  const consumers = new Map();
  const names = new Map();

  function remember(key, name) {
   if (key && name && !names.has(key)) names.set(key, name);
  }

  function addTo(index, key, value) {
   if (!index.has(key)) index.set(key, []);
   index.get(key).push(value);
  }

  function itemName(key, fallback) {
   return lookup(key)?.name || fallback || names.get(key) || key;
  }

  function record(row, masterwork) {
   const id = itemKey(row?.id);
   if (!id || recipesById.has(id)) return;
   const outputKey = resultKey(row);
   const result = row.result || row.name || outputKey;
   remember(outputKey, result);
   const materialsById = new Map();
   for (const raw of row.materials || []) {
    const materialId = itemKey(raw.id), qty = Number(raw.qty ?? raw.quantity);
    if (!materialId || !Number.isSafeInteger(qty) || qty < 1) continue;
    remember(materialId, raw.name);
    const previous = materialsById.get(materialId);
    if (previous) previous.qty += qty;
    else materialsById.set(materialId, {id: materialId, name: itemName(materialId, raw.name), qty,
     sameItem: materialId === outputKey});
   }
   const materials = [...materialsById.values()];
   function substitution(alternate) {
    const replaced = materialsById.get(itemKey(alternate?.replaces));
    const alternateId = itemKey(alternate?.id), qty = Number(alternate?.qty);
    if (!replaced || !alternateId || !Number.isSafeInteger(qty) || qty < 1 || qty > replaced.qty) return null;
    const name = itemName(alternateId, alternate.name);
    remember(alternateId, name);
    return {id: alternateId, name, qty, replaces: replaced.id, replacesName: replaced.name,
     ...(alternate.asNeeded && {asNeeded: true})};
   }
   const ironwood = substitution(row.ironwoodAlternative);
   const alternatives = [ironwood, ...(row.materialAlternatives || []).map(substitution)].filter(Boolean);
   const retained = [...new Set((row.retained || []).map(itemKey).filter(Boolean))]
    .map(key => ({id: key, name: itemName(key)}));
   const blueprint = row.blueprint;
   const unlock = id === 'CR173' ? 'Complete Q002 with the earned Merchant Strongbox Key and unopened Strongbox.' :
    blueprint?.id ? `Learn ${blueprint.id}${blueprint.hubName ? ' at ' + blueprint.hubName : ''}.` : row.unlock || '';
   const notes = [...(recipeNotes[id] || [])];
   if (row.tool === 'Arcane Forge') notes.push('High Forge unlocks this tool after Q025.');
   if (row.tool === 'Legendary Forge') notes.push('After Q036, visit the Legendary Forge at High Forge from Downtime Crafting.');
   if (row.tool === 'Sacred Forge') notes.push('Discover Forge-Shrine, then visit the Sacred Forge from Downtime Crafting.');
   if (masterwork && row.slot) notes.push(`Installation requires eligible equipment for ${row.slot}.`);
   const recipe = {
    id, name: row.name || id, resultId: row.resultId || outputKey, result, outputKey,
    profession: row.profession || '', tier: row.tier || '', tool: row.tool || '',
    gold: Number(row.gold) || 0, actions: Number(row.actions ?? row.craftActions) || 0,
    unlock, materials, retained, masterwork, notes, alternatives, ...(ironwood && {ironwood}),
   };
   recipesById.set(id, recipe);
   addTo(producers, outputKey, recipe);
   for (const material of materials) addTo(consumers, material.id, {recipe, qty: material.qty, retained: false});
   for (const {id, qty, replaces, replacesName, asNeeded} of alternatives)
    addTo(consumers, id, {recipe, qty, replaces, replacesName, ...(asNeeded && {asNeeded})});
   for (const material of retained) addTo(consumers, material.id, {recipe, qty: 1, retained: true});
  }

  for (const row of recipes) record(row, false);
  for (const row of masterworks) record(row, true);

  function item(key) {
   const id = itemKey(key);
   const details = lookup(id);
   return {
    id, name: details?.name || names.get(id) || id,
    sources: Array.isArray(details?.sources) ? [...new Set(details.sources.filter(Boolean))] : [],
    recipes: producers.get(id) || [], uses: consumers.get(id) || [],
   };
  }

  return {item, recipe: id => recipesById.get(itemKey(id)) || null};
 }

 return {build, itemKey, resultKey};
});
