'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const rules=require('../public/downtime-rules-33622.js');
const resources=require('../public/downtime-resource-rules-33622.js');
const firstVisit=require('../public/first-visit-rules-v1061.js');
const stonebrookEquipment=require('./stonebrook-equipment-proof-data.cjs');

const rarities=['Common','Uncommon','Rare','Epic','Legendary'];
const stockRarity=row=>resources.equipmentDefinition(row.resultId)?.rarity;
const physical=rules.listRecipes().filter(row=>rarities.includes(stockRarity(row)));
const bearRecipes=new Set(['CR020','CR022','CR024','CR039']);
const equipment=(id,qty=1)=>({id,kind:'equipment',key:`equipment:${id}`,qty});
const loot=(id,qty=1)=>({id,kind:'loot',key:`loot:${id}`,qty});
const sites={
 'Master Forge':['L089','High Forge'],'Arcane Forge':['L089','High Forge'],'Legendary Forge':['L089','High Forge'],
 'Sacred Forge':['L107','Forge-Shrine'],'Master Workbench':['L088','Ironhaven'],
 "Enchanter's Loom":['L129','Spirit Court'],'Enchanting Table':['L129','Spirit Court'],'Sacred Bench':['L129','Spirit Court'],
};
function fixture(row){
 const [location,name]=sites[row.tool]||['L000','Stonebrook'];
 const inventory=row.materials.map(m=>/^EQ\d{3}$/.test(m.id)?equipment(m.id,m.qty):loot(m.id,m.qty));
 for(const id of String(row.unlock).match(/LT\d{3}/g)||[]){
  if(!inventory.some(item=>item.id===id))inventory.push(loot(id));
 }
 const history=[{quest:'Q025',event:'WE009',day:1,outcome:'Completed'},
  {quest:'Q036',event:'WE012',day:3,outcome:'Completed'}];
 const game={gold:10000,phase:'Hero Phase',round:1,partyHeroes:['Aldric'],hero:{x:0,y:0},hp:12,actions:3,
  inventory:{Aldric:inventory},equipped:{Aldric:{}},partyQuestItems:[],lootDeck:[],lootDiscard:[],
  equipmentDecks:Object.fromEntries(rarities.map(rarity=>[rarity,[]])),
  tiles:{'0,0':{id:location,name,revealed:true,enemies:[],facilities:[row.tool]}},
  campaign:{instanceId32537:'equipment-output-matrix',currentQuest:'Q036',activeEvent:'WE012',day:4,
   questStatus:{Q003:'Completed',Q025:'Completed',Q036:'Completed'},lastQuestOutcome:history[1],history,
   downtime:true,c3MountainHeartChoice:'Harmonize',factionReputation3342:{spiritCourt:1},
   defeatedEnemyNames:['Goblin Captain','Warg','Goblin War Chief','Cave Bear'],goblinDefeatCount:3,
   professionMastery3280:{Blacksmithing:10,Enchanting:10,Artificing:10,Alchemy:10}}};
 if(location==='L107')assert.equal(firstVisit.rememberSacredForge(game,'0,0'),true,row.id);
 assert.equal(rules.act(game,'Aldric','Craft').error,undefined,row.id);
 return game;
}

for(const [group,rows] of [['remaining rows',physical.filter(row=>!bearRecipes.has(row.id))],
 ['Bear rows',physical.filter(row=>bearRecipes.has(row.id))]]){
 test(`physical Equipment output stock checks and atomic transfers cover all ${group}`,()=>{
  assert.equal(physical.length,108);
  assert.equal(new Set(physical.map(row=>row.resultId)).size,108);
  assert.equal(rows.length,group==='Bear rows'?4:104);
  for(const row of rows){
   const {id,resultId}=row,rarity=stockRarity(row),g=fixture(row);
   const service=id==='CR061'?{firstVisit:{site:'L129',discount:10}}:undefined;
   const existing=structuredClone(g);
   assert.match(rules.equipmentResultStock(g,row).error,new RegExp(`${rarity} Equipment Deck`),id);
   assert.deepEqual(g,existing,id);
   const empty=rules.craft(g,'Aldric',id,service);
   assert.match(empty.error,new RegExp(`${rarity} Equipment Deck`),id);
   assert.deepEqual(g,existing,id);
   g.equipmentDecks[rarity].push(resultId);
   const stocked=structuredClone(g),stock=rules.equipmentResultStock(g,row);
   assert.equal(stock.deck[stock.index],resultId,id);
   assert.deepEqual(g,stocked,id);
   const quote=rules.craftState(g,'Aldric',id,service?.firstVisit);
   assert.equal(quote.error,undefined,`${id}: ${quote.error}`);
   assert.deepEqual(g,stocked,id);
   assert.equal(rules.craft(g,'Aldric',id,service).error,undefined,id);
   assert.deepEqual(g.equipmentDecks,existing.equipmentDecks,id);
   assert.deepEqual(g.inventory.Aldric.filter(item=>item.id===resultId),[equipment(resultId)],id);
   assert.equal(g.gold,stocked.gold-quote.goldSpent,id);
   assert.equal(g.actions,stocked.actions,id);
   const retry=structuredClone(g);
   assert.ok(rules.craft(g,'Aldric',id,service).error,id);
   assert.deepEqual(g,retry,id);
  }
 });
}

for(const spec of stonebrookEquipment)test(`${spec.id} matches the printed Stonebrook cost and returns the physical ${spec.name}`,()=>{
 const recipe=rules.recipe(spec.id),g=fixture(recipe);
 const materials=spec.materials.map(([id,,qty])=>[id,qty]);
 const paidDeck=materials.flatMap(([id,qty])=>Array(qty).fill(id));
 assert.deepEqual([recipe.name,recipe.resultId,recipe.tier,recipe.tool,recipe.actions,recipe.gold,stockRarity(recipe)],
  [spec.name,spec.result,spec.tier,spec.tool,spec.time,spec.gold,spec.rarity]);
 assert.deepEqual(recipe.materials.map(({id,qty})=>[id,qty]),materials);
 g.gold=spec.gold+13;
 g.tiles['0,0']={id:'L000',name:'Stonebrook',revealed:true,traits:['Settlement'],enemies:[]};
 g.partyHeroes.push('Lyra');
 g.inventory.Lyra=[];
 g.equipped={Aldric:{Weapon:'EQ003',Armor:'EQ086',Shield:'EQ078'},
  Lyra:{Weapon:'EQ037',Armor:'EQ082',Offhand:'EQ037',Accessory:['EQ098']}};
 g.campaign.professionMastery3280={[spec.profession]:spec.mastery};
 g.equipmentDecks[spec.rarity]=[spec.result];
 assert.equal(rules.tier(g,spec.profession),spec.tier);
 const negative=[
  [trial=>{trial.campaign.facilityChanges={L000:{disabled:[spec.tool]}}},new RegExp(`Requires ${spec.tool}`)],
  [trial=>{trial.inventory.Lyra.push(equipment(trial.equipmentDecks[spec.rarity].pop()))},
   spec.id==='CR007'?/party already has the only printed Wooden Buckler/:
    new RegExp(`available card in the ${spec.rarity} Equipment Deck`)],
  [trial=>{trial.gold=spec.gold-1},new RegExp(`Gold ${spec.gold-1}/${spec.gold}`)],
  [trial=>{trial.inventory.Aldric[0].qty--},/Missing/],
 ];
 if(spec.mastery>0)negative.push([
  trial=>{trial.campaign.professionMastery3280[spec.profession]--},new RegExp(`Tier ${spec.tier}`)]);
 if(spec.quest==='Q003')negative.push([
  trial=>{trial.campaign.questStatus.Q003='Available'},/^Unlock: Complete Q003 or light the Beacon at Fallen Watchtower \(L017\) during Q003\./]);
 for(const [mutate,reason] of negative){
  const trial=structuredClone(g);
  mutate(trial);
  const before=structuredClone(trial);
  assert.match(rules.craft(trial,'Aldric',spec.id).error,reason);
  assert.deepEqual(trial,before);
 }
 const before=structuredClone(g);
 const result=rules.craft(g,'Aldric',spec.id);
 assert.equal(result.error,undefined);
 assert.equal(result.goldSpent,spec.gold);
 assert.deepEqual(result.materials.map(({id,qty})=>[id,qty]),materials);
 assert.deepEqual(g.inventory.Aldric,[equipment(spec.result)]);
 assert.deepEqual(g.inventory.Lyra,[]);
 assert.deepEqual(g.equipped,before.equipped);
 assert.deepEqual(g.equipmentDecks[spec.rarity],[]);
 assert.deepEqual(g.lootDeck,before.lootDeck);
 assert.deepEqual(g.lootDiscard,paidDeck);
 assert.equal(g.gold,13);
 assert.equal(g.actions,before.actions);
});

test('CR061 requires the friendly clear Spirit Court Reflection Offering for a stocked Consecrated Rosary',()=>{
 const g=fixture(rules.recipe('CR061')),tile=g.tiles['0,0'];
 delete tile.facilities;
 g.equipmentDecks.Rare=['EQ105'];
 assert.match(rules.craftState(g,'Aldric','CR061').error,/Reflection Offering/);
 g.hero.x=1;
 assert.equal(rules.firstVisitRecipes(g,'Aldric','L129').some(q=>q.recipeId==='CR061'),true);
 g.tiles={'1,0':tile};
 assert.equal(firstVisit.entry(g,'1,0','Aldric'),true);
 const rec=firstVisit.rows(g).L129;
 const service=()=>firstVisit.serviceChoices(g,rec,'Aldric').find(choice=>choice.key==='craft:CR061');
 assert.equal(service()?.label,'Craft Consecrated Rosary — 70 Gold');
 g.campaign.factionReputation3342.spiritCourt=0;
 assert.equal(service(),undefined);
 g.campaign.factionReputation3342.spiritCourt=1;
 tile.enemies=[{id:'E040',hp:4}];
 assert.equal(service(),undefined);
 tile.enemies=[];
 g.campaign.facilityChanges={L129:{disabled:['Sacred Bench']}};
 assert.equal(service(),undefined);
 delete g.campaign.facilityChanges;
 g.hero.x=0;
 assert.equal(service(),undefined);
 g.hero.x=1;
 g.equipmentDecks.Rare=[];
 assert.equal(service(),undefined);
 g.equipmentDecks.Rare=['EQ105'];
 const offered=firstVisit.execute(g,'Aldric',{feature:'L129',action:'choose',option:0,target:'Aldric'});
 assert.deepEqual(offered.pending?.choices,['craft:CR061']);
 const result=firstVisit.execute(g,'Aldric',{feature:'L129',action:'pick',indices:[0]});
 assert.equal(result.resolved,true,result.error);
 assert.equal(firstVisit.campaignUsed(g,'L129'),true);
 assert.deepEqual(g.inventory.Aldric,[equipment('EQ105')]);
 assert.deepEqual(g.equipmentDecks.Rare,[]);
 assert.deepEqual(g.lootDiscard,['LT070','LT068','LT059']);
 assert.equal(g.gold,9930);
 assert.equal(g.actions,3);
 assert.equal(service(),undefined);
});

test('physical stock protects legacy crafting without reclassifying established starter copies, sites, or named artifacts',()=>{
 const starter=rules.recipe('CR002'),g=fixture(starter);
 g.equipped.Aldric.Weapon=starter.resultId;
 delete g.equipmentDecks.Common;
 assert.match(rules.craft(g,'Aldric',starter.id).error,/Common Equipment Deck is unavailable/);
 g.equipmentDecks.Common=[starter.resultId,starter.resultId];
 assert.equal(rules.craft(g,'Aldric',starter.id).error,undefined);
 assert.deepEqual(g.equipmentDecks.Common,[starter.resultId]);
 assert.equal(g.equipped.Aldric.Weapon,starter.resultId);
 const old=rules.recipe('CR001'),legacy=fixture(old);
 delete legacy.equipmentDecks.Common;
 assert.deepEqual(rules.equipmentResultStock(legacy,old),{});
 const rare=rules.recipe('CR019'),stronghold=fixture(rare);
 // Adding an output guard must not require physical occupancy for a legacy supplied workshop.
 stronghold.hero.x=4;
 stronghold.equipmentDecks.Rare=[rare.resultId];
 assert.equal(rules.craft(stronghold,'Aldric',rare.id).error,undefined);
 const protectedOutput=rules.recipe('CR025'),reserved=fixture(protectedOutput);
 reserved.inventory.Aldric.push(equipment(protectedOutput.resultId));
 reserved.equipmentDecks.Rare=[protectedOutput.resultId];
 assert.match(rules.craft(reserved,'Aldric',protectedOutput.id).error,/already has the only printed/);
 const artifacts=rules.listRecipes().filter(row=>/Artifact$/.test(stockRarity(row)||''));
 assert.equal(artifacts.length,10);
 for(const row of artifacts){
  const quote=rules.equipmentResultStock({equipmentDecks:{}},row);
  assert.deepEqual(quote,['CR109','CR113','CR118','CR122'].includes(row.id)?{named:true}:{},row.id);
 }
});
