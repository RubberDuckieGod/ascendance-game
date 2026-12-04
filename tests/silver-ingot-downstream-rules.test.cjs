'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const crafting = require('../public/downtime-rules-33622.js');
const workbook = require('../audit/workbook-reference-v10.52.json');

// Native ordinary-crafting subset only. Does not certify sale, physical location
// discovery, multiplayer command authority, or the three special unlock routes.
const ids = ['CR021','CR050','CR058','CR059','CR082'];
const rows = workbook.sheets['Crafting Recipes'].filter(r => r['Required Materials'].includes('LT097'));
const loot = (id, qty=1) => ({key:'loot:'+id,kind:'loot',id,qty});
function fixture(recipe) {
 const highForge = recipe.tool === 'Master Forge';
 const g = {
  partyHeroes:['Aldric','Lyra'], hero:{x:0,y:0}, lyra:{x:0,y:0,actions:2}, actions:3, hp:10, gold:500,
  campaign:{
   downtime:true,currentQuest:'Q025',day:3,questStatus:{Q025:'Completed'},
   instanceId32537:'silver-ingot-downstream',masterworksDowntime1061:true,
   masterworksDowntimeAuthority1061:'silver-ingot-downstream',
   lastQuestOutcome:{quest:'Q025',day:2,outcome:'Completed'},
   professionMastery3280:{Blacksmithing:7,Enchanting:7},factionReputation3342:{}
  },
  tiles:{'0,0':{id:highForge?'L089':'L000',name:highForge?'High Forge':'Stonebrook',enemies:[],
   facilities:[recipe.tool]}},
  inventory:{Aldric:recipe.materials.map(m=>loot(m.id,m.qty)),Lyra:[loot('LT004')]},
  partyQuestItems:[],lootDeck:['LT004'],lootDiscard:['LT015']
 };
 assert.equal(crafting.act(g,'Aldric','Craft').error,undefined);
 return g;
}
test('LT097 pinned workbook lists one Silver Ingot copy and eight downstream recipes',()=>{
 const row=workbook.sheets['Loot Deck'].find(r=>r['Card ID']==='LT097');
 assert.equal(row.Copies,1);
 assert.equal(row.Value,45);
 assert.deepEqual(rows.map(r=>r['Recipe ID']),['CR021','CR050','CR058','CR059','CR082','CR117','CR151','CR157']);
 for(const printed of rows){
  const recipe=crafting.recipe(printed['Recipe ID']);
  assert.deepEqual({
   materials:recipe.materials.map(m=>m.id+' '+m.name+' x'+m.qty).join('; '),
   profession:recipe.profession,tier:recipe.tier,tool:recipe.tool,gold:recipe.gold,
   actions:recipe.actions,result:recipe.resultId,unlock:recipe.unlock
  },{
   materials:printed['Required Materials'],profession:printed.Profession,tier:printed.Tier,
   tool:printed['Required Tool'],gold:printed['Gold Cost'],actions:parseInt(printed['Craft Time'],10),
   result:printed['Result ID'],unlock:printed['Unlock Requirement']
  },recipe.id);
 }
});
for(const id of ids){
 test('LT097 '+id+' consumes the carried Silver Ingot once and grants the printed Equipment',()=>{
  const recipe=crafting.recipe(id),g=fixture(recipe);
  const gold=recipe.gold-(recipe.tool==='Master Forge'?5:0);
  const result=crafting.craft(g,'Aldric',id);
  assert.equal(result.error,undefined,id);
  assert.equal(result.goldSpent,gold);
  assert.equal(g.gold,500-gold);
  assert.equal(g.actions,3);
  assert.equal(g.lyra.actions,2);
  assert.deepEqual(g.inventory.Aldric,[{key:'equipment:'+recipe.resultId,kind:'equipment',id:recipe.resultId,qty:1}]);
  assert.deepEqual(g.inventory.Lyra,[loot('LT004')]);
  assert.deepEqual(g.lootDeck,['LT004']);
  assert.deepEqual(g.lootDiscard,['LT015',...recipe.materials.flatMap(m=>Array(m.qty).fill(m.id))]);
  assert.deepEqual(g.partyQuestItems,[]);
  const before=structuredClone(g);
  assert.ok(crafting.craft(g,'Aldric',id).error);
  assert.deepEqual(g,before);
 });
 test('LT097 '+id+' rejects absent owner material, disabled tool, low Gold and no Downtime without spending',()=>{
  const recipe=crafting.recipe(id);
  for(const [change,expected] of [
   [g=>{g.inventory.Aldric=g.inventory.Aldric.filter(m=>m.id!=='LT097');g.inventory.Lyra.push(loot('LT097'));},/Missing Silver Ingot/],
   [g=>{g.campaign.facilityChanges={[g.tiles['0,0'].id]:{disabled:[recipe.tool]}};},/Requires/],
   [g=>{g.gold=0;},/Gold/],
   [g=>{g.campaign.downtime=false;},/Downtime/]
  ]){
   const g=fixture(recipe);change(g);const before=structuredClone(g);
   assert.match(crafting.craft(g,'Aldric',id).error,expected);
   assert.deepEqual(g,before);
  }
 });
}
