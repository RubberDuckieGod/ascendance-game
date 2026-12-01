'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const forge = require('../public/masterworks-forge-1061.js');
const equipment = require('../public/equipment-instances-1061.js');
const status = require('../public/status-rules-33627.js');

const options = {playtest: true};
const loot = (id, qty) => ({key: `loot:${id}`, kind: 'loot', id, qty});
const recipeId = 'XR018';
const claimField = equipment.chronoCoreField;

function fixture() {
 return {phase: 'Hero Phase', round: 4, partyHeroes: ['Aldric', 'Lyra'], hp: 14, hero: {x:0, y:0},
  lyra: {hp:8,x:0,y:0,conditions:[]}, conditions: [], gold: 480,
  tiles: {'0,0': {id:'L088',facilities:['Master Workbench'],enemies:[]}},
  inventory: {Aldric: ['LT066','LT062','LT100','LT066','LT062','LT100'].map(id => loot(id, 1)), Lyra: []},
  equipped: {Aldric: {Weapon:'EQ003',Accessory:['EQ098','EQ100']}, Lyra: {Weapon:'EQ037',Accessory:[]}},
  campaign: {instanceId32537:'chrono-core-rules', masterworksDowntime1061:true, downtime:true, day:2,
   currentQuest:'Q025', activeEvent:'WE009', knownBlueprints:['BP-XR018'],professionMastery3280:{Artificing:10}},
 };
}

function mount(game, index = 0) {
 const actor = 'Aldric', quote = forge.previewCraft(game, actor, {recipeId}, options);
 assert.equal(quote.error, undefined);
 const result = forge.craft(game, actor, {recipeId, commandId:`forge-chrono-${index}`,reference:quote.reference}, options);
 assert.equal(result.error, undefined);
 const enhancementId = result.copy.instanceId;
 const target = forge.installationOptions(game, actor, enhancementId, options).targets.find(item => item.source === 'equipped' && item.index === index);
 const installed = forge.install(game, actor, {enhancementId, commandId:`mount-chrono-${index}`,reference:target.reference}, options);
 assert.equal(installed.error, undefined);
 return installed.receipt.targetId;
}

test('XR018 acts only once per Hero Round on the authenticated physical accessory', () => {
 const game = fixture();
 const first = mount(game);
 mount(game, 1);
 assert.equal(status.heroStart(game, 'Aldric', {token:'downtime'}).actions, 3);
 assert.equal(game.campaign[claimField], undefined);
 game.campaign.downtime = false;

 const starting = status.heroStart(game, 'Aldric', {token:'first'});
 assert.equal(starting.actions, 4);
 assert.deepEqual(starting.events.at(-1), {status:'Chrono Core',kind:'additionalActions',amount:1});
 const receipt = game.campaign[claimField].grants.Aldric;
 assert.deepEqual(receipt, {instanceId:first,token:'first',actions:1});
 assert.equal(status.heroStart(game, 'Aldric', {token:'first'}).duplicate, true);

 const restored = JSON.parse(JSON.stringify(game));
 status.heroEnd(restored, 'Aldric', {token:'first'});
 assert.equal(status.heroStart(restored, 'Aldric', {token:'extra'}).actions, 3);
 assert.deepEqual(restored.campaign[claimField], game.campaign[claimField]);
 restored.round++;
 assert.equal(status.heroStart(restored, 'Aldric', {token:'next-round'}).actions, 4);
 assert.equal(restored.campaign[claimField].grants.Aldric.token, 'next-round');
});

test('XR018 does not act while carried or unproven, and a used physical copy cannot refresh on transfer', () => {
 const game = fixture();
 mount(game);
 game.campaign.downtime = false;
 const missingProof = structuredClone(game);
 delete missingProof.campaign[forge.field];
 assert.equal(status.heroStart(missingProof, 'Aldric', {token:'unproven'}).actions, 3);
 assert.equal(missingProof.campaign[claimField], undefined);
 const carried = structuredClone(game);
 carried.inventory.Aldric.push(equipment.removeEquipped(carried, 'Aldric', 'Accessory', 0));
 carried.equipped.Aldric.Accessory.shift();
 assert.equal(status.heroStart(carried, 'Aldric', {token:'carried'}).actions, 3);

 assert.equal(status.heroStart(game, 'Aldric', {token:'equipped'}).actions, 4);
 const copy = equipment.removeEquipped(game, 'Aldric', 'Accessory', 0);
 game.equipped.Aldric.Accessory.shift();
 game.equipped.Lyra.Accessory.push(copy.id);
 equipment.storeEquipped(game, 'Lyra', 'Accessory', 0, copy);
 assert.equal(status.heroStart(game, 'Lyra', {token:'another-hero'}).actions, 3);
 game.round++;
 assert.equal(status.heroStart(game, 'Lyra', {token:'another-round'}).actions, 4);
});

test('Status restrictions govern the Chrono grant and receipts remain canonical', () => {
 for (const condition of ['Shocked','Exhausted','Stunned','Bleeding']) {
  const game = fixture();mount(game);game.campaign.downtime = false;
  game.conditions.push(condition);
  if (condition === 'Bleeding') game.hp = 1;
  const out = status.heroStart(game, 'Aldric', {token:'blocked',room:true});
  if (['Stunned','Bleeding'].includes(condition)) {
   assert.equal(out.actions, 0);
   assert.equal(game.campaign[claimField], undefined);
  } else {
   assert.equal(out.actions, 3);
   assert.equal(game.campaign[claimField].grants.Aldric.actions, 0);
   assert.equal(status.has(game,condition), condition === 'Exhausted');
   status.remove(game, condition);
   assert.equal(status.heroStart(game, 'Aldric', {token:'same-round',room:true}).actions, 3);
   const next = structuredClone(game);
   delete next.campaign[claimField];
   next.campaign.day++;
   equipment.preserveChronoCore(game, next);
   assert.deepEqual(next.campaign[claimField], game.campaign[claimField]);
   next.round++;
   equipment.preserveChronoCore(game, next);
   assert.equal(next.campaign[claimField], undefined);
  }
 }
});
