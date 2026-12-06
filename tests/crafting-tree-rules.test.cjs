'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const crafting = require('../public/downtime-rules-33622.js');
const tree = require('../public/crafting-tree-rules-1061.js');
const masterworks = require('../public/masterworks-catalog-1061.js');
const forge = require('../public/masterworks-forge-1061.js');
const workbook = require('../audit/workbook-reference-v10.52.json');

const details = new Map(workbook.sheets['Loot Deck'].map(row => [row['Card ID'], {
 name: row.Name, sources: row['Drop Tags'].split(';').map(s => s.trim()),
}]));
const view = tree.build({
 recipes: crafting.listRecipes(),
 masterworks: masterworks.recipes.filter(row => forge.playerRecipes.includes(row.id)),
 lookup: id => details.get(id),
});

test('Every authored standard recipe is indexed under its result and every required material', () => {
 const recipes = crafting.listRecipes();
 assert.equal(recipes.length, 201);
 for (const row of recipes) {
  const recipe = view.recipe(row.id);
  assert.ok(view.item(tree.resultKey(row)).recipes.some(node => node.id === row.id), row.id);
  assert.equal(recipe.gold, row.gold, row.id);
  assert.equal(recipe.tool, row.tool, row.id);
  assert.deepEqual(recipe.materials.map(({id, qty}) => ({id, qty})),
   row.materials.map(({id, qty}) => ({id, qty})), row.id);
  for (const material of row.materials) {
   const use = view.item(material.id).uses.find(node => node.recipe.id === row.id);
   assert.equal(use?.qty, material.qty, `${row.id} / ${material.id}`);
  }
 }
});

test('Caltrops alternatives keep separate requirements, and Tin Ore links only to its Bronze recipe', () => {
 const caltrops = view.item('LT021');
 assert.deepEqual(caltrops.recipes.map(({id}) => id), ['CR138', 'CR201']);
 assert.deepEqual(caltrops.recipes.map(recipe => recipe.materials.map(({id}) => id)),
  [['LT032', 'LT031'], ['LT032', 'LT033']]);
 const tin = view.item('LT033');
 assert.equal(tin.name, 'Tin Ore');
 assert.deepEqual(tin.recipes, []);
 assert.deepEqual(tin.uses.map(({recipe, qty}) => [recipe.id, recipe.outputKey, qty]), [['CR201', 'LT021', 1]]);
});

test('Silver Ore and heavy equipment link in both directions with the printed quantities', () => {
 const lantern = view.item('EQ103');
 const silver = lantern.recipes[0].materials.find(m => m.id === 'LT097');
 assert.equal(silver.qty, 1);
 assert.deepEqual(view.item(silver.id).recipes[0].materials.map(({id, qty}) => [id, qty]),
  [['LT035', 2], ['LT034', 1]]);
 assert.deepEqual(view.item('LT035').sources, ['Mine', 'Cave', 'Ruins']);
 assert.deepEqual(view.item('LT035').uses.map(({recipe, qty}) => [recipe.id, qty]), [['CR148', 2]]);
 const crossbow = view.item('EQ054');
 assert.deepEqual(crossbow.recipes.map(({id}) => id), ['CR015']);
 assert.deepEqual(crossbow.uses.map(({recipe, qty}) => [recipe.id, qty]), [['CR123', 1], ['CR124', 1]]);
 assert.ok(view.item('EQ078').uses.some(({recipe, qty}) => recipe.id === 'CR101' && qty === 1));
});

test('Same-item and reciprocal recipes remain explicit links with no implicit raw materials', () => {
 assert.equal(view.item('LT106').recipes[0].materials.find(m => m.id === 'LT106').sameItem, true);
 assert.ok(view.item('LT064').recipes.some(row => row.materials.some(m => m.id === 'LT069')));
 assert.ok(view.item('LT069').recipes.some(row => row.materials.some(m => m.id === 'LT064')));
 assert.equal(view.item('LT064').id, 'LT064');
});

test('Party quest results and live Masterworks get distinct recipe nodes, with retained inputs marked', () => {
 const sabotage = view.item('CRAFT:CR168:Sabotage Charges');
 assert.equal(sabotage.id, 'CR168');
 assert.equal(sabotage.name, 'Sabotage Charges');
 assert.deepEqual(sabotage.recipes.map(({id}) => id), ['CR168']);
 assert.equal(view.item('CR169').name, 'Mine Collapse Charge');
 assert.equal(view.item('Q002').recipes.length, 0);
 assert.match(view.item('CR173').recipes[0].notes[0], /eligible Merchant or Caravan Loot/);
 const armor = view.item('XR017').recipes[0];
 assert.equal(armor.masterwork, true);
 assert.match(armor.unlock, /BP-XR017/);
 assert.equal(view.item('XR001').recipes.length, 0);

 const custom = tree.build({masterworks: [{id: 'XR999', name: 'Test install', retained: ['LT155'], materials: []}]});
 assert.deepEqual(custom.item('LT155').uses.map(({recipe, qty, retained}) => [recipe.id, qty, retained]),
  [['XR999', 1, true]]);
});

test('Legendary restoration trophies expose their recipe and the Reliquary’s retained Ember', () => {
 const reliquary = view.recipe('CR191');
 assert.deepEqual(reliquary.retained, [{id: 'LT155', name: 'Eternal Forge Ember'}]);
 assert.deepEqual(reliquary.materials.map(row => row.id), ['LT157', 'LT070', 'LT103']);
 assert.ok(view.item('LT155').uses.some(({recipe, qty, retained}) => recipe.id === 'CR191' && qty === 1 && retained));
 assert.ok(reliquary.notes.includes('Records the Phoenix Heart Reliquary in Campaign Trophies.'));
 assert.ok(view.recipe('CR192').notes.includes('Records the Protected Codex of Eternity in Campaign Trophies.'));
});

test('Mapped Gathering shows authored sites and does not invent a site for Gold Ore', () => {
 const gathering = require('../public/masterworks-downtime-rules-1061.js');
 assert.deepEqual(gathering.mappedGatherSources('LT035').map(({locationId, name}) => [locationId, name]),
  [['L094', 'Stonegate Pass'], ['L211', 'Ember Wells']]);
 assert.deepEqual(gathering.mappedGatherSources('LT036'), []);
});

test('Ironwood is an optional single Hardwood replacement in two ordered Forge recipes',()=>{
 const ironwood=view.item('LT046');
 assert.deepEqual(ironwood.sources,['Deep Forest','Ancient Oak']);
 assert.deepEqual(ironwood.recipes,[]);
 assert.deepEqual(ironwood.uses.map(({recipe,qty,replaces})=>[recipe.id,recipe.outputKey,qty,replaces]),
  [['CR013','EQ030',1,'LT043'],['CR016','EQ079',1,'LT043']]);
 for(const {recipe} of ironwood.uses){
  assert.equal(recipe.materials.find(row=>row.id==='LT043').qty,2);
  assert.equal(recipe.materials.some(row=>row.id==='LT046'),false);
  assert.deepEqual(recipe.ironwood,{id:'LT046',name:'Ironwood Log',qty:1,replaces:'LT043',replacesName:'Hardwood Plank'});
 }
});

test('LT082 crafting tree links the four Thick Hide alternatives and both exact Beast Hide requirements',()=>{
 const item=view.item('LT082');
 assert.equal(item.name,'Thick Beast Hide');
 assert.deepEqual(item.sources,['Bear','Warg','Large Beast']);
 assert.deepEqual(item.recipes,[]);
 assert.deepEqual(item.uses.map(({recipe,qty,replaces,asNeeded})=>[recipe.id,qty,replaces,asNeeded]),[
  ['CR020',1,'LT050',true],['CR022',1,'LT050',true],['CR048',2,'LT050',true],['CR093',2,'LT050',true],
  ['CR102',2,undefined,undefined],['CR181',1,undefined,undefined],
 ]);
 for(const {recipe,qty,asNeeded} of item.uses){
  if(!asNeeded){assert.deepEqual(recipe.alternatives,[]);continue}
  assert.deepEqual(recipe.alternatives,[{id:'LT082',name:'Thick Beast Hide',qty,replaces:'LT050',replacesName:'Thick Hide',asNeeded:true}]);
  assert.equal(recipe.materials.find(row=>row.id==='LT050').qty,qty);
  assert.equal(recipe.materials.some(row=>row.id==='LT082'),false);
  assert.ok(view.item('LT050').uses.some(use=>use.recipe.id===recipe.id&&use.qty===qty&&use.replaces===undefined));
 }
});
