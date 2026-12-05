// Exact tradeable equipment and Masterworks recipe receipts for Campaign Downtime.
(function (root, factory) {
 const node = typeof module === 'object' && module.exports;
 const api = factory(
  () => node ? require('./masterworks-crafting-1061.js') : root.ascMasterworksCrafting1061,
  () => node ? require('./masterworks-catalog-1061.js') : root.ascMasterworksCatalog1061,
  () => node ? require('./masterworks-downtime-rules-1061.js') : root.ascMasterworksDowntime1061,
  () => node ? require('./party-stash-rules-1061.js') : root.ascPartyStash1061,
  () => node ? require('./equipment-instances-1061.js') : root.ascEquipmentInstances1061,
  () => node ? require('./masterworks-downtime-capability-1061.js') : root.ascMasterworksDowntimeCapability1061,
 );
 if (node) module.exports = api;
 else root.ascMasterworksForge1061 = api;
})(globalThis, function (crafting, catalog, downtime, stash, instances, capability) {
 'use strict';

 const field = 'masterworksForge1061';
 const playerRecipes = Object.freeze(['XR017']);
 const craftedAttachments = Object.freeze({
  CR181: Object.freeze({id:'CR181', name:'Bear-Hide Armor Padding', slot:'Enhancement / armor',
   effect:'The first damaging melee Enemy Attack each Round against its wearer deals 1 less damage.'}),
  CR183: Object.freeze({id:'CR183', name:'Runic Weapon Etching', slot:'Enhancement / weapon',
   effect:'+1 damage to every Weapon Attack made with this Weapon.'}),
  CR184: Object.freeze({id:'CR184', name:'Protective Armor Rune', slot:'Enhancement / armor',
   effect:'+1 Armor against Enemy Attacks while this Armor is worn.'}),
 });
 const craftedAttachment = id => Object.hasOwn(craftedAttachments,id) ? craftedAttachments[id] : null;
 const clone = value => JSON.parse(JSON.stringify(value));
 const record = value => !!value && typeof value === 'object' && !Array.isArray(value);
 const list = value => Array.isArray(value) ? value : [];
 const identifier = value => typeof value === 'string' && /^[A-Za-z0-9_.:-]{1,120}$/.test(value);
 const fail = error => ({error});
 const recipeFor = id => craftedAttachment(id) || catalog()?.recipes.find(recipe => recipe.id === id);
 const slotFor = recipe => recipe?.slot.split(' / ')[0];
 const types = {Consumable: 'consumable', Enhancement: 'enhancement', Weapon: 'equipment', Armor: 'equipment',
  Shield: 'equipment', Accessory: 'equipment'};
 const typeFor = recipe => types[slotFor(recipe)];

 function authorize(game, hero, options) {
  if (options?.playtest !== true || !capability()?.enabled(game)) return 'The Masterworks forge is disabled.';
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
       typeof receipt.hero !== 'string' || !['forge', 'install', 'strip', 'salvage'].includes(receipt.operation) || typeof receipt.reference !== 'string') return null;
   commands.add(receipt.commandId);
   const recipe = recipeFor(receipt.recipeId);
   if (!recipe) return null;
   if (receipt.operation === 'forge') {
    if (receipt.copyId !== `${recipe.id}:${receipt.sequence}` || typeof receipt.useCrystal !== 'boolean') return null;
    issued.set(receipt.copyId, receipt);
   } else if(receipt.operation === 'install') {
    const enhancement = issued.get(receipt.enhancementId);
    if (typeFor(recipe) !== 'enhancement' || enhancement?.recipeId !== recipe.id || enhancement.hero !== receipt.hero ||
        consumed.has(receipt.enhancementId) || !identifier(receipt.targetId) || mounted.has(receipt.targetId)) return null;
    consumed.add(receipt.enhancementId);
    mounted.set(receipt.targetId, receipt);
   } else if (receipt.operation === 'salvage' && !receipt.targetId) {
    const source = issued.get(receipt.copyId);
    if (source?.recipeId !== recipe.id || source.hero !== receipt.hero || consumed.has(receipt.copyId) || mounted.has(receipt.copyId)) return null;
    consumed.add(receipt.copyId);
   } else {
    const installation = mounted.get(receipt.targetId);
    if (installation?.recipeId !== receipt.recipeId || installation.itemId !== receipt.itemId) return null;
    if (receipt.operation === 'salvage' && installation.enhancementId !== receipt.copyId) return null;
    mounted.delete(receipt.targetId);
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
   const split = !!craftedAttachment(enhancement.id) && target.source === 'inventory';
   const quantity = split ? Number(row.qty) : row.qty;
   if (!Number.isSafeInteger(quantity) || quantity < 1 || !split && quantity !== 1) return;
   const mounted = {...row, qty: 1, instanceId, attachment: {id: enhancement.id}};
   if (!instances().validCopy(mounted)) return;
   if (target.source === 'equipped') {
    const preview = {...game};
    instances().apply(preview, game);
    instances().storeEquipped(preview, hero, target.slot, target.index, mounted);
    if (!instances().collect(preview)) return;
   }
   aims.push({...target, itemId: row.id, mounted, quantity});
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
  return {forge, enhancement, targets: targets.map(target => ({...target,
   reference: installReference(game, hero, forge, enhancementId, target)}))};
 }

 function installReference(game, hero, forge, enhancementId, target) {
  return JSON.stringify([downtime().token(game), forge.receipts.length, hero, enhancementId,
   target.source, target.itemId, target.targetId, target.slot, target.index]);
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

 // The ordinary-equipment path settles the craft and its socket as one command.
 // Materials never leave the party until both halves have been validated.
 function playerQuote(game, hero, {recipeId, useCrystal = false} = {}) {
  if (!playerRecipes.includes(recipeId)) return fail('Choose an available Masterwork enhancement.');
  const {error, forge, ledger, plan, reference} = craftPlan(game, hero, {recipeId, useCrystal}, {playtest: true});
  if (error) return fail(error);
  const source = prepareSources(game, hero, ledger, plan);
  if (!source) return fail('The selected crafting materials changed.');
  const staged = {...game, inventory: {...game.inventory, [hero]: source.inventory}};
  if (source.stashChanged) staged.campaign = {...game.campaign, partyStash1061: ledger};
  const afterCraft = {...forge, receipts: [...forge.receipts, null]};
  const enhancementId = `${recipeId}:${afterCraft.receipts.length}`;
  const targets = attachmentTargets(staged, hero, afterCraft, {id: recipeId});
  if (!targets) return fail('The party cannot reconcile its current equipment instances.');
  return {...plan, reference, targets: targets.filter(target => target.source !== 'masterworks').map(target => ({
   itemId: target.itemId, source: target.source, slot: target.slot,
   reference: installReference(game, hero, afterCraft, enhancementId, target),
  }))};
 }

 function playerCraftAndInstall(game, hero, choice = {}) {
  const {recipeId, useCrystal = false, commandId, reference, targetReference} = choice;
  const error = authorize(game, hero, {playtest: true});
  if (error) return fail(error);
  if (!playerRecipes.includes(recipeId)) return fail('Choose an available Masterwork enhancement.');
  if (!identifier(commandId) || commandId.length > 112) return fail('Choose a valid Masterworks confirmation.');
  const current = state(game);
  if (!current) return fail('Masterworks ownership is unavailable.');
  const prior = repeat(current, hero, 'forge', `${commandId}:forge`, reference);
  if (prior) {
   const mount = current.receipts.find(row => row.commandId === `${commandId}:install`);
   if (prior.error || prior.receipt.recipeId !== recipeId || prior.receipt.useCrystal !== useCrystal || !mount ||
       mount.reference !== targetReference || mount.enhancementId !== prior.receipt.copyId) return fail('This Masterworks command was already used.');
   return {duplicate: true, recipeId, receipt: mount};
  }
  const quote = playerQuote(game, hero, choice);
  if (quote.error) return quote;
  if (quote.reference !== reference || !quote.targets.some(target => target.reference === targetReference)) {
   return fail('This Masterworks choice changed. Confirm the current equipment and cost.');
  }

  const trial = clone(game), options = {playtest: true};
  const forged = craft(trial, hero, {recipeId, useCrystal, commandId: `${commandId}:forge`, reference}, options);
  if (forged.error) return forged;
  const mounted = install(trial, hero, {enhancementId: forged.copy.instanceId, commandId: `${commandId}:install`,
   reference: targetReference}, options);
  if (mounted.error) return mounted;

  game.gold = trial.gold;
  game.inventory = trial.inventory;
  game.lootDiscard = trial.lootDiscard;
  instances().apply(game, trial);
  for (const key of [field, 'partyStash1061', 'professionCraftedThisDowntime3280']) {
   if (Object.hasOwn(trial.campaign, key)) game.campaign[key] = trial.campaign[key];
  }
  return {recipeId, receipt: mounted.receipt, goldSpent: forged.receipt.goldSpent};
 }

 function craftedAccess(game, hero) {
  if (!game?.campaign?.instanceId32537) return 'A current campaign is required.';
  return crafting().accessError(game, hero);
 }

 function craftedTargets(game, hero, recipeId) {
  const upgrade = craftedAttachment(recipeId), error = craftedAccess(game, hero);
  if (!upgrade || error) return fail(error || 'Choose an Equipment enhancement recipe.');
  const forge = state(game);
  if (!forge) return fail('Equipment attachment ownership is unavailable.');
  const issuing = {...forge, receipts: [...forge.receipts, null]};
  const enhancementId = `${recipeId}:${issuing.receipts.length}`;
  const targets = attachmentTargets(game, hero, issuing, upgrade)?.filter(target => target.source !== 'masterworks');
  if (!targets?.length) return fail('Choose matching unenhanced Equipment carried or worn by this Hero.');
  return {forge, enhancementId, upgrade, targets: targets.map(target => ({...target,
   reference: installReference(game, hero, issuing, enhancementId, target)}))};
 }

 function craftedQuote(game, hero, recipeId) {
  const plan = craftedTargets(game, hero, recipeId);
  if (plan.error) return plan;
  return {upgrade: plan.upgrade, targets: plan.targets.map(({mounted, ...target}) => target)};
 }

 // The standard Craft reducer calls this on its detached trial before spending materials.
 function mountCrafted(game, hero, {recipeId, targetReference, commandId}) {
  if (!identifier(commandId) || commandId.length > 112) return fail('Choose a valid Equipment upgrade confirmation.');
  const plan = craftedTargets(game, hero, recipeId);
  if (plan.error) return plan;
  const {forge, enhancementId} = plan, target = plan.targets.find(option => option.reference === targetReference);
  if (!target) return fail('The selected Equipment changed. Choose the current copy again.');
  if (forge.receipts.some(row => [`${commandId}:forge`, `${commandId}:install`].includes(row.commandId))) return fail('This confirmation was already used.');
  const issued = {sequence: forge.receipts.length + 1, commandId: `${commandId}:forge`, reference: targetReference,
   operation:'forge', hero, recipeId, useCrystal:false, copyId: enhancementId};
  const mount = {sequence:issued.sequence+1, commandId:`${commandId}:install`, reference:targetReference,
   operation:'install', hero, recipeId, enhancementId, targetId:target.mounted.instanceId, itemId:target.itemId};
  if (target.source === 'equipped') instances().storeEquipped(game, hero, target.slot, target.index, target.mounted);
  else {
   const rows = game.inventory[hero], row = rows[target.index];
   if (target.quantity === 1) rows[target.index] = target.mounted;
   else rows.splice(target.index, 1, {...row, qty:target.quantity-1}, target.mounted);
  }
  forge.receipts.push(issued, mount);
  game.campaign[field] = forge;
  return {receipt: clone(mount)};
 }

 function preserve(current, next) {
  if (!next?.campaign) return;
  const before = current?.campaign, ledger = before?.[field];
  const standardUpgrade = list(ledger?.receipts).some(receipt => craftedAttachment(receipt.recipeId));
  if (ledger && (capability()?.enabled(current) || standardUpgrade) &&
      before.instanceId32537 === next.campaign.instanceId32537) next.campaign[field] = clone(ledger);
  else delete next.campaign[field];
 }

 function playerStripChoices(game, hero) {
  if (authorize(game, hero, {playtest: true})) return [];
  const forge = state(game), equipped = instances().collect(game);
  if (!forge || !equipped) return [];
  return [...equipped.values()].filter(({row, hero: owner}) => owner === hero && playerRecipes.includes(row.attachment.id) &&
   instances().activeMountReceipt(forge, row)).map(({row, placement}) => ({
   targetId: row.instanceId, itemId: row.id, recipeId: row.attachment.id, placement,
  }));
 }

 function playerStrip(game, hero, {commandId, targetId} = {}) {
  const error = authorize(game, hero, {playtest: true});
  if (error) return fail(error);
  if (!identifier(targetId)) return fail('Choose an enhanced item owned by this Hero.');
  const forge = state(game);
  if (!forge) return fail('Masterworks ownership is unavailable.');
  const prior = repeat(forge, hero, 'strip', commandId, targetId);
  if (prior) return prior;
  const target = playerStripChoices(game, hero).find(row => row.targetId === targetId);
  if (!target) return fail('Choose an enhanced item owned by this Hero.');
  return stripMounted(game, hero, forge, target, commandId);
 }

 function craftedStripChoices(game, hero) {
  if (craftedAccess(game, hero)) return [];
  const forge = state(game), copies = instances().collect(game);
  if (!forge || !copies) return [];
  return [...copies.values()].flatMap(({row, hero: owner, placement}) =>
   owner === hero && craftedAttachment(row.attachment.id) && instances().activeMountReceipt(forge,row)
    ? [{targetId:row.instanceId,itemId:row.id,recipeId:row.attachment.id,placement}] : []);
 }

 function stripCrafted(game, hero, {commandId, targetId} = {}) {
  const error = craftedAccess(game, hero);
  if (error) return fail(error);
  if (!identifier(targetId)) return fail('Choose a runic item owned by this Hero.');
  const forge = state(game);
  if (!forge) return fail('Equipment attachment ownership is unavailable.');
  const prior = repeat(forge, hero, 'strip', commandId, targetId);
  if (prior) return prior;
  const target = craftedStripChoices(game, hero).find(row => row.targetId === targetId);
  if (!target) return fail('Choose a runic item owned by this Hero.');
  return stripMounted(game, hero, forge, target, commandId);
 }

 function stripMounted(game, hero, forge, target, commandId) {
  const targetId = target.targetId;
  if (target.placement === 'Inventory') {
   game.inventory[hero] = game.inventory[hero].map(row => row.instanceId === targetId ?
    {key: row.key, kind: 'equipment', id: row.id, qty: 1} : row);
  } else {
   // Stripping an attachment leaves the base Equipment in its original slot.
   const entries = game[instances().field][hero];
   delete entries[target.placement];
   if (!Object.keys(entries).length) instances().clearHero(game, hero);
  }
  const receipt = {sequence: forge.receipts.length + 1, commandId, reference: targetId, operation: 'strip', hero,
   targetId, itemId: target.itemId, recipeId: target.recipeId};
  forge.receipts.push(receipt);
  game.campaign[field] = forge;
  return {receipt: clone(receipt)};
 }

 return {field, playerRecipes, previewCraft, craft, installationOptions, install, playerQuote, playerCraftAndInstall,
  playerStripChoices, playerStrip, craftedAttachment, craftedQuote, mountCrafted, craftedStripChoices, stripCrafted, preserve};
});
