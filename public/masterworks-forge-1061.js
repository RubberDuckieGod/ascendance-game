// Explicit playtest ledger for reserved XR designs. The live game has no forge or install command.
(function (root, factory) {
 const node = typeof module === 'object' && module.exports;
 const api = factory(
  () => node ? require('./masterworks-crafting-1061.js') : root.ascMasterworksCrafting1061,
  () => node ? require('./masterworks-catalog-1061.js') : root.ascMasterworksCatalog1061,
  () => node ? require('./masterworks-downtime-rules-1061.js') : root.ascMasterworksDowntime1061,
  () => node ? require('./party-stash-rules-1061.js') : root.ascPartyStash1061,
  () => node ? require('./equipment-instances-1061.js') : root.ascEquipmentInstances1061,
 );
 if (node) module.exports = api;
 else root.ascMasterworksForge1061 = api;
})(globalThis, function (crafting, catalog, downtime, stash, instances) {
 'use strict';

 const field = 'masterworksForge1061';
 const clone = value => JSON.parse(JSON.stringify(value));
 const record = value => !!value && typeof value === 'object' && !Array.isArray(value);
 const list = value => Array.isArray(value) ? value : [];
 const identifier = value => typeof value === 'string' && /^[A-Za-z0-9_.:-]{1,120}$/.test(value);
 const fail = error => ({error});
 const recipeFor = id => catalog()?.recipes.find(recipe => recipe.id === id);
 const slotFor = recipe => recipe?.slot.split(' / ')[0];
 const types = {Consumable: 'consumable', Enhancement: 'enhancement', Weapon: 'equipment', Armor: 'equipment',
  Shield: 'equipment', Accessory: 'equipment'};
 const typeFor = recipe => types[slotFor(recipe)];

 function authorize(game, hero, options) {
  if (options?.playtest !== true || game?.campaign?.masterworksDowntime1061 !== true) return 'The Masterworks forge is disabled.';
  if (typeof game.campaign.instanceId32537 !== 'string' || !game.campaign.instanceId32537) return 'A current campaign is required.';
  if (!crafting() || !catalog() || !downtime() || !stash() || !instances()) return 'The Masterworks rules are unavailable.';
  return crafting().accessError(game, hero);
 }

 function fitsMasterwork(base, enhancement) {
  return typeFor(base) === 'equipment' && /^1 party copy; 1 socket\b/.test(base?.copyAndSocketRules) &&
   typeFor(enhancement) === 'enhancement' && enhancement.slot.split(' / ')[1].split(' or ').includes(slotFor(base).toLowerCase());
 }

 function state(game) {
  const campaignId = game.campaign.instanceId32537, current = game.campaign[field];
  if (current === undefined) return {campaignId, copies: [], receipts: []};
  if (!record(current) || current.campaignId !== campaignId || !Array.isArray(current.copies) || !Array.isArray(current.receipts)) return null;
  const commands = new Set(), issued = new Map(), mounted = new Map(), consumed = new Set();
  for (const [index, receipt] of current.receipts.entries()) {
   if (!record(receipt) || receipt.sequence !== index + 1 || !identifier(receipt.commandId) || commands.has(receipt.commandId) ||
       typeof receipt.hero !== 'string' || !['forge', 'install'].includes(receipt.operation) || typeof receipt.reference !== 'string') return null;
   commands.add(receipt.commandId);
   const recipe = recipeFor(receipt.recipeId);
   if (!recipe) return null;
   if (receipt.operation === 'forge') {
    if (receipt.copyId !== `${recipe.id}:${receipt.sequence}` || typeof receipt.useCrystal !== 'boolean') return null;
    issued.set(receipt.copyId, receipt);
   } else {
    const enhancement = issued.get(receipt.enhancementId);
    if (typeFor(recipe) !== 'enhancement' || enhancement?.recipeId !== recipe.id || enhancement.hero !== receipt.hero ||
        consumed.has(receipt.enhancementId) || !identifier(receipt.targetId) || mounted.has(receipt.targetId)) return null;
    consumed.add(receipt.enhancementId);
    mounted.set(receipt.targetId, receipt);
   }
  }
  const ids = new Set(), limited = new Set();
  for (const copy of current.copies) {
   const recipe = recipeFor(copy?.id), receipt = issued.get(copy?.instanceId);
   if (!recipe || !receipt || receipt.recipeId !== copy.id || receipt.hero !== copy.owner ||
       copy.kind !== typeFor(recipe) || ids.has(copy.instanceId) || consumed.has(copy.instanceId)) return null;
   const mount = mounted.get(copy.instanceId);
   if (mount && (copy.attachment?.id !== mount.recipeId || mount.itemId !== copy.id ||
       !fitsMasterwork(recipe, recipeFor(mount.recipeId)))) return null;
   if (!mount && copy.attachment !== undefined) return null;
   if (crafting().copyLimit(recipe)) {
    if (limited.has(copy.id)) return null;
    limited.add(copy.id);
   }
   ids.add(copy.instanceId);
  }
  return clone(current);
 }

 function location(game, hero) {
  const body = hero === 'Aldric' ? game.hero : hero === 'Lyra' ? game.lyra : hero === 'Seraphine' ? game.seraphine :
   game.heroRuntimeStates?.[hero] || game.extraHeroes?.[hero];
  const key = body && `${body.x},${body.y}`;
  return [key ?? null, game.tiles?.[key]?.id ?? null];
 }

 function materialCopy(game, hero, ledger, copy) {
  return copy.source === 'inventory' ? game.inventory?.[hero]?.[copy.index] : ledger?.items.find(entry => entry.id === copy.entryId)?.item;
 }

 function craftPlan(game, hero, {recipeId, useCrystal = false} = {}, options, forge) {
  const error = authorize(game, hero, options);
  if (error) return fail(error);
  if (typeof useCrystal !== 'boolean') return fail('Choose whether to use the Crystal of Creation.');
  forge ??= state(game);
  if (!forge) return fail('Masterworks ownership is unavailable.');
  if ((game.inventory !== undefined && !record(game.inventory)) ||
      (game.inventory?.[hero] !== undefined && !Array.isArray(game.inventory[hero])) ||
      (game.lootDiscard !== undefined && !Array.isArray(game.lootDiscard)) ||
      (game.campaign.professionCraftedThisDowntime3280 !== undefined && !record(game.campaign.professionCraftedThisDowntime3280))) {
   return fail('The crafting Inventory or Campaign record is unavailable.');
  }
  const recipe = recipeFor(recipeId);
  if (!recipe || !typeFor(recipe)) return fail('Choose an authored Masterworks recipe.');
  if (crafting().copyLimit(recipe) && forge.copies.some(copy => copy.id === recipeId)) {
   return fail('The party already has the allowed copy of this result.');
  }
  const plan = crafting().quote(game, hero, recipeId, {useCrystal, canCraftAt: options.canCraftAt});
  if (plan.error) return plan;
  const ledger = stash().snapshot(game);
  const materials = plan.materials.map(material => material.copies.map(copy => [copy, materialCopy(game, hero, ledger, copy)]));
  const reference = JSON.stringify([downtime().token(game), forge.receipts.length, hero, recipeId, useCrystal,
   location(game, hero), plan.goldCost, plan.retained, plan.substitution, materials]);
  return {forge, ledger, plan, reference};
 }

 function previewCraft(game, hero, choice, options) {
  const {error, plan, reference} = craftPlan(game, hero, choice, options);
  return error ? fail(error) : {...plan, reference};
 }

 function repeat(forge, hero, operation, commandId, reference) {
  if (!identifier(commandId) || typeof reference !== 'string' || !reference) return fail('Choose a valid Masterworks confirmation.');
  const prior = forge.receipts.find(receipt => receipt.commandId === commandId);
  if (!prior) return null;
  if (prior.hero !== hero || prior.operation !== operation || prior.reference !== reference) return fail('This Masterworks command was already used.');
  return {duplicate: true, receipt: prior};
 }

 function prepareSources(game, hero, ledger, plan) {
  const inventory = list(game.inventory?.[hero]).slice(), remaining = new Map(), discarded = [];
  for (const material of plan.materials) {
   for (const copy of material.copies) {
    const row = materialCopy(game, hero, ledger, copy);
    if (row?.id !== material.id || row.qty < copy.quantity) return null;
    const quantity = row.qty - copy.quantity;
    if (copy.source === 'inventory') inventory[copy.index] = quantity ? {...row, qty: quantity} : null;
    else remaining.set(copy.entryId, quantity ? {...row, qty: quantity} : null);
    for (let amount = 0; amount < copy.quantity; amount++) discarded.push(row.id);
   }
  }
  if (remaining.size) ledger.items = ledger.items.flatMap(entry => {
   if (!remaining.has(entry.id)) return [entry];
   const item = remaining.get(entry.id);
   return item ? [{...entry, item}] : [];
  });
  return {inventory: inventory.filter(row => row !== null), discarded, stashChanged: remaining.size > 0};
 }

 function craft(game, hero, choice, options) {
  const error = authorize(game, hero, options);
  if (error) return fail(error);
  const {commandId, reference, recipeId, useCrystal = false} = choice || {}, forge = state(game);
  if (!forge) return fail('Masterworks ownership is unavailable.');
  const duplicate = repeat(forge, hero, 'forge', commandId, reference);
  if (duplicate) {
   if (duplicate.receipt && (duplicate.receipt.recipeId !== recipeId || duplicate.receipt.useCrystal !== useCrystal)) return fail('This Masterworks command was already used.');
   return duplicate;
  }
  const current = craftPlan(game, hero, choice, options, forge);
  if (current.error) return current;
  if (current.reference !== reference) return fail('This Masterworks quote changed. Confirm the current recipe.');
  const {plan, ledger} = current, source = prepareSources(game, hero, ledger, plan);
  if (!source) return fail('The selected crafting materials changed.');
  const sequence = forge.receipts.length + 1;
  const copy = {id: recipeId, instanceId: `${recipeId}:${sequence}`, kind: typeFor(recipeFor(recipeId)), owner: hero};
  const receipt = {sequence, commandId, reference, operation: 'forge', hero, recipeId, useCrystal, copyId: copy.instanceId,
   goldSpent: plan.goldCost, consumed: source.discarded, retained: plan.retained, substitution: plan.substitution};
  forge.receipts.push(receipt);
  forge.copies.push(copy);
  game.inventory = {...game.inventory, [hero]: source.inventory};
  game.lootDiscard = [...list(game.lootDiscard), ...source.discarded];
  game.gold = Number(game.gold) - plan.goldCost;
  if (source.stashChanged) game.campaign.partyStash1061 = ledger;
  game.campaign.professionCraftedThisDowntime3280 = {...game.campaign.professionCraftedThisDowntime3280, [plan.profession]: true};
  game.campaign[field] = forge;
  return {receipt: clone(receipt), copy: clone(copy)};
 }

 function attachmentTargets(game, hero, forge, enhancement) {
  const aims = [], used = instances().collect(game), ledger = stash().snapshot(game);
  if (!used || !ledger) return null;
  const instanceId = `masterworks-equipment:${forge.receipts.length + 1}`;
  if (used.has(instanceId) || ledger.items.some(entry => entry.item?.instanceId === instanceId)) return null;
  const addOrdinary = (row, target) => {
   if (!['key', 'kind', 'id', 'qty'].every(field => Object.hasOwn(row || {}, field)) || Object.keys(row).length !== 4 ||
       list(game.partyQuestItems).includes(row.id)) return;
   const mounted = {...row, instanceId, attachment: {id: enhancement.id}};
   if (!instances().validCopy(mounted)) return;
   if (target.source === 'equipped') {
    const preview = {...game};
    instances().apply(preview, game);
    instances().storeEquipped(preview, hero, target.slot, target.index, mounted);
    if (!instances().collect(preview)) return;
   }
   aims.push({...target, itemId: row.id, mounted});
  };
  const rows = list(game.inventory?.[hero]), equipped = game.equipped?.[hero];
  rows.forEach((row, index) => addOrdinary(row, {source: 'inventory', index}));
  for (const slot of ['Weapon', 'Offhand', 'Shield', 'Armor', 'Accessory']) {
   const ids = slot === 'Accessory' ? list(equipped?.[slot]) : [equipped?.[slot]];
   ids.forEach((id, index) => {
    if (!id || instances().equippedAt(game, hero, slot, index)) return;
    addOrdinary({key: `equipment:${id}`, kind: 'equipment', id, qty: 1}, {source: 'equipped', slot, index});
   });
  }
  for (const copy of forge.copies) {
   if (copy.owner === hero && copy.attachment === undefined && fitsMasterwork(recipeFor(copy.id), recipeFor(enhancement.id))) {
    aims.push({source: 'masterworks', itemId: copy.id, targetId: copy.instanceId});
   }
  }
  return aims;
 }

 function installPlan(game, hero, enhancementId, options, forge) {
  const error = authorize(game, hero, options);
  if (error) return fail(error);
  if (game.campaign.craftingPermitted === false) return fail('Enhancements cannot be installed here.');
  forge ??= state(game);
  if (!forge) return fail('Masterworks ownership is unavailable.');
  const enhancement = forge.copies.find(copy => copy.instanceId === enhancementId && copy.owner === hero && copy.kind === 'enhancement');
  if (!enhancement) return fail('Choose an unused enhancement owned by this Hero.');
  const targets = attachmentTargets(game, hero, forge, enhancement);
  if (!targets) return fail('The party cannot reconcile its current equipment instances.');
  const match = target => JSON.stringify([downtime().token(game), forge.receipts.length, hero, enhancementId,
   target.source, target.itemId, target.targetId, target.slot, target.index]);
  return {forge, enhancement, targets: targets.map(target => ({...target, reference: match(target)}))};
 }

 function installationOptions(game, hero, enhancementId, options) {
  const plan = installPlan(game, hero, enhancementId, options);
  if (plan.error) return plan;
  return {targets: plan.targets.map(({mounted, ...target}) => target)};
 }

 function install(game, hero, choice, options) {
  const error = authorize(game, hero, options);
  if (error) return fail(error);
  const {commandId, reference, enhancementId} = choice || {}, forge = state(game);
  if (!forge) return fail('Masterworks ownership is unavailable.');
  const duplicate = repeat(forge, hero, 'install', commandId, reference);
  if (duplicate) {
   if (duplicate.receipt && duplicate.receipt.enhancementId !== enhancementId) return fail('This Masterworks command was already used.');
   return duplicate;
  }
  const current = installPlan(game, hero, enhancementId, options, forge);
  if (current.error) return current;
  const target = current.targets.find(option => option.reference === reference);
  if (!target) return fail('This equipment choice changed or cannot take the enhancement.');

  const staged = {...game, inventory: {...game.inventory, [hero]: list(game.inventory?.[hero]).slice()}};
  instances().apply(staged, game);
  if (target.source === 'inventory') staged.inventory[hero][target.index] = target.mounted;
  else if (target.source === 'equipped') instances().storeEquipped(staged, hero, target.slot, target.index, target.mounted);
  else forge.copies.find(copy => copy.instanceId === target.targetId).attachment = {id: current.enhancement.id};
  if (!instances().collect(staged)) return fail('The selected equipment cannot use that socket.');

  const receipt = {sequence: forge.receipts.length + 1, commandId, reference, operation: 'install', hero,
   enhancementId, recipeId: current.enhancement.id, targetId: target.mounted?.instanceId ?? target.targetId, itemId: target.itemId};
  forge.copies = forge.copies.filter(copy => copy.instanceId !== enhancementId);
  forge.receipts.push(receipt);
  if (target.source === 'inventory') game.inventory = staged.inventory;
  if (target.source === 'equipped') instances().apply(game, staged);
  game.campaign[field] = forge;
  return {receipt: clone(receipt)};
 }

 return {field, previewCraft, craft, installationOptions, install};
});
