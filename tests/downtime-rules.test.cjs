const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const rules=require('../public/downtime-rules-33622.js');
const rewards=require('../public/quest-rewards-rules-33622.js');
const encounter=require('../public/encounter-effects-v1070.js');
const encounterDeck=require('../public/encounter-deck-rules-33624.js');
const firstVisitCaches=require('../server/first-visit-cache-1061.js');
const downtimeResources=require('../public/downtime-resource-rules-33622.js');
const directlySourcedLoot=['LT031','LT037','LT038','LT039','LT040','LT041','LT042','LT043','LT044','LT045','LT047','LT048','LT049','LT051','LT052','LT053','LT054','LT055','LT056','LT057','LT058','LT059','LT060','LT061','LT062','LT063','LT064','LT065','LT066','LT067','LT068','LT069','LT070','LT072','LT073','LT075','LT078','LT082','LT084','LT085','LT086','LT087','LT088','LT089','LT090','LT092','LT093','LT094','LT095','LT097','LT098','LT100','LT101','LT102','LT103','LT104','LT105','LT106','LT107','LT135','LT149','LT153','LT154','LT155','LT159','LT160','LT191'];

function game(){
 return {gold:10,phase:'End Phase',partyHeroes:['Rowan','Lyra'],inventory:{Rowan:[]},campaign:{downtime:true,currentQuest:'Q003',day:4,lastQuestOutcome:{quest:'Q003',day:4,outcome:'Failed'}}};
}
function unchangedAfterError(g,act){
 const before=structuredClone(g);assert.ok(act().error);assert.deepEqual(g,before);
}

function ironhavenWorkbench(materials=[['LT051',2],['LT089',3],['LT054',1]]){
 const g=game();
 Object.assign(g,{partyHeroes:['Aldric','Lyra'],inventory:{Aldric:materials.map(([id,qty])=>({id,qty,kind:'loot',key:`loot:${id}`})),Lyra:[]},
  hero:{x:0,y:0},hp:12,actions:2,gold:250,equipmentDecks:{Rare:['EQ104'],Epic:['EQ085']},lootDiscard:[],lootDeck:[],
  tiles:{'0,0':{id:'L088',name:'Ironhaven',enemies:[],revealed:true},
   '1,0':{id:'L089',name:'High Forge',enemies:[],facilities:['Master Workbench'],revealed:true}}});
 const rescue={quest:'Q025',event:'WE009',day:1,outcome:'Completed'};
 Object.assign(g.campaign,{currentQuest:'Q025',activeEvent:'WE009',day:2,instanceId32537:'workbench-test',questStatus:{Q025:'Completed'},
  history:[rescue],lastQuestOutcome:rescue,professionMastery3280:{Blacksmithing:7}});
 assert.equal(rules.act(g,'Aldric','Craft').error,undefined);
 return g;
}

test('Master Workbench uses actual Q025 evidence at functioning Ironhaven and retains the ordinary Workbench',()=>{
 const g=ironhavenWorkbench(),history=structuredClone(g.campaign.history),tool='Master Workbench';
 g.campaign.history=[];
 // A completion status or an authored facility override alone does not grant the upgrade.
 g.campaign.facilityChanges={L088:{added:[tool]}};
 assert.equal(rules.availableTool(g,'Aldric',tool),null);
 assert.equal(rules.availableTool(g,'Aldric','Workbench').id,'L088');
 g.campaign.history=history;
 assert.equal(rules.availableTool(g,'Aldric',tool).id,'L088');
 assert.equal(rules.availableTool(g,'Aldric',tool,'L088').id,'L088');
 g.roomAuthority3300={};
 assert.equal(rules.availableTool(g,'Aldric',tool),null);
 g.campaign.questRewardReceipts33622={wrong:{quest:'Q025',event:'WE009',day:1,instance:'other'}};
 assert.equal(rules.availableTool(g,'Aldric',tool),null);
 g.campaign.questRewardReceipts33622.proof={quest:'Q025',event:'WE009',day:1,instance:'workbench-test'};
 assert.equal(rules.availableTool(g,'Aldric',tool).id,'L088');
 delete g.campaign.questRewardReceipts33622;
 g.campaign.legacyArcaneForge1061=true;
 assert.equal(rules.availableTool(g,'Aldric',tool).id,'L088');
 g.hero.x=1;
 assert.equal(rules.availableTool(g,'Aldric',tool),null);
 g.hero.x=0;
 g.tiles['0,0'].enemies=[{hp:1}];
 assert.equal(rules.availableTool(g,'Aldric',tool),null);
 g.tiles['0,0'].enemies=[];
 g.campaign.facilityChanges.L088.disabled=[tool];
 assert.equal(rules.availableTool(g,'Aldric',tool),null);
 assert.equal(rules.availableTool(g,'Aldric','Workbench').id,'L088');
 g.campaign.facilityChanges.L088.disabled=['Workbench'];
 assert.equal(rules.availableTool(g,'Aldric',tool),null);
 g.campaign.facilityChanges.L088.disabled=[];
 g.tiles['0,0'].functional=false;
 assert.equal(rules.availableTool(g,'Aldric',tool),null);
});

test('Visiting the Ironhaven Master Workbench honors real and recorded closures and only opens ended Downtime after Q036 victory',()=>{
 const g=ironhavenWorkbench(),tool='Master Workbench',workshop=g.tiles['0,0'];
 const visit=()=>rules.availableTool(g,'Aldric',tool,'L088');
 g.tiles={'0,0':{id:'L124',name:'Heart Chamber',enemies:[],revealed:true}};
 assert.equal(visit().name,'Ironhaven');
 assert.equal(rules.availableTool(g,'Aldric',tool),null);
 g.campaign.campaignEnded=true;
 assert.equal(visit(),null);
 const finale={quest:'Q036',event:'WE012',day:4,outcome:'Completed'};
 Object.assign(g.campaign,{currentQuest:'Q036',activeEvent:'WE012',questStatus:{Q025:'Completed',Q036:'Completed'},
  c3CampaignVictory:true,lastQuestOutcome:finale});
 assert.equal(visit(),null);
 g.campaign.c3MountainHeartChoice='Harmonize';g.campaign.history.push(finale);
 g.roomAuthority3300={};
 g.campaign.legacyArcaneForge1061=true;
 assert.equal(visit(),null);
 g.campaign.questRewardReceipts33622={finale:{instance:'workbench-test',quest:'Q036',event:'WE012',source:'mountain-heart-choice',mountainHeartChoice:'Harmonize'}};
 const before=structuredClone(g);
 assert.equal(visit().id,'L088');
 assert.deepEqual(g,before);
 g.campaign.factionReputation3342={forgeCouncil:-3};
 assert.equal(visit(),null);
 g.campaign.factionReputation3342.forgeCouncil=0;
 g.campaign.serviceAccess={L088:false};
 assert.equal(visit(),null);
 g.campaign.serviceAccess.L088=true;
 g.campaign.facilityChanges={L088:{disabled:['Workbench']}};
 assert.equal(visit(),null);
 g.campaign.facilityChanges.L088.disabled=[];
 g.campaign.destroyedSites=['L088'];
 assert.equal(visit(),null);
 g.campaign.destroyedSites=[];
 g.tiles['1,0']={...workshop,enemies:[{hp:1}]};
 assert.equal(visit(),null);
 g.tiles['1,0'].enemies=[];g.tiles['1,0'].sealed=true;
 assert.equal(visit(),null);
 g.tiles['1,0'].sealed=false;
 assert.equal(visit(),g.tiles['1,0']);
 g.campaign.currentQuest='Q048';
 assert.equal(visit(),null);
});

test('CR060 spends the printed materials and 70 base Gold and transfers one available Rare Hunter’s Quiver',()=>{
 const g=ironhavenWorkbench();
 g.campaign.professionMastery3280.Blacksmithing=3;
 assert.match(rules.craftState(g,'Aldric','CR060').error,/Tier III/);
 g.campaign.professionMastery3280.Blacksmithing=4;
 for(const stock of [[],['EQ104','EQ104']]){
  g.equipmentDecks.Rare=stock;
  unchangedAfterError(g,()=>rules.craft(g,'Aldric','CR060'));
 }
 g.equipmentDecks.Rare=['EQ104'];
 const result=rules.craft(g,'Aldric','CR060');
 assert.equal(result.error,undefined);
 assert.equal(result.goldSpent,70);
 assert.deepEqual(g.inventory.Aldric.map(row=>[row.id,row.qty]),[['EQ104',1]]);
 assert.deepEqual(g.lootDiscard,['LT051','LT051','LT089','LT089','LT089','LT054']);
 assert.deepEqual(g.equipmentDecks.Rare,[]);
 assert.deepEqual([g.gold,g.actions],[180,2]);
});

test('CR102 needs two real Thick Beast Hides and uses the retained Crystal for one missing Rare Warg Hide',()=>{
 const g=ironhavenWorkbench([['LT082',2],['LT086',1],['LT068',1]]);
 assert.match(rules.craftState(g,'Aldric','CR102').error,/Warg Hide: 1\/2/);
 g.inventory.Aldric.push({id:'LT159',kind:'loot',key:'loot:LT159',qty:1});
 g.inventory.Aldric[0].qty=1;
 assert.match(rules.craftState(g,'Aldric','CR102').error,/Thick Beast Hide: 1\/2/);
 g.inventory.Aldric[0].qty=2;
 const result=rules.craft(g,'Aldric','CR102');
 assert.equal(result.error,undefined);
 assert.deepEqual(result.materialSubstitution,{id:'LT086',qty:1});
 assert.deepEqual(g.inventory.Aldric.map(row=>[row.id,row.qty]),[['LT159',1],['EQ085',1]]);
 assert.deepEqual(g.lootDiscard,['LT086','LT082','LT082','LT068']);
 assert.deepEqual(g.equipmentDecks.Epic,[]);
 assert.deepEqual([g.gold,g.actions],[115,2]);
});

test('CR102 spends both physical Warg Hides at the Master Workbench and keeps the Crystal',()=>{
 const g=ironhavenWorkbench([['LT086',2],['LT082',2],['LT068',1],['LT159',1]]);
 const result=rules.craft(g,'Aldric','CR102');
 assert.equal(result.error,undefined);
 assert.equal(result.materialSubstitution,null);
 assert.equal(result.consumeCrystal,false);
 assert.deepEqual(g.inventory.Aldric.map(row=>[row.id,row.qty]),[['LT159',1],['EQ085',1]]);
 assert.deepEqual(g.lootDiscard,['LT086','LT086','LT082','LT082','LT068']);
 assert.deepEqual(g.equipmentDecks.Epic,[]);
 assert.deepEqual([g.gold,g.actions],[115,2]);
});

test('Work grants exactly 25 shared Gold once per Hero and downtime token',()=>{
 const g=game();assert.equal(rules.act(g,'Rowan','Work').gold,25);assert.equal(g.gold,35);
 unchangedAfterError(g,()=>rules.act(g,'Rowan','Work'));
 assert.equal(rules.act(g,'Lyra','Work').error,undefined);assert.equal(g.gold,60);
 g.campaign.lastQuestOutcome.day=5;
 assert.equal(rules.act(g,'Rowan','Work').error,undefined);assert.equal(g.gold,85);
 assert.deepEqual(Object.keys(rules.state(g).activities),['Rowan']);
});

test('Gather grants exactly two authored materials in the existing inventory row format',()=>{
 const g=game(),result=rules.act(g,'Rowan','Gather','Blacksmithing',{random:()=>0});
 assert.deepEqual(result.materialIds,['LT034','LT034']);assert.deepEqual(result.gained,['Coal','Coal']);
 assert.deepEqual(g.inventory.Rowan,[{key:'loot:LT034',kind:'loot',id:'LT034',qty:2}]);
 assert.deepEqual(g.campaign.downtimeActivities3252.Rowan.gained,['Coal','Coal']);
 assert.equal(g.gold,10);
});

test('Gather respects the authored loot stack limit and existing per-call stack behavior',()=>{
 const g=game();g.inventory.Rowan=[{key:'loot:LT034',kind:'loot',id:'LT034',qty:9}];
 rules.act(g,'Rowan','Gather','Blacksmithing',{random:()=>0});
 assert.deepEqual(g.inventory.Rowan.map(row=>row.qty),[10,1]);
 assert.ok(g.inventory.Rowan.every(row=>row.qty<=10));
 const full=game();full.inventory.Rowan=[{key:'loot:LT034',kind:'loot',id:'LT034',qty:10}];
 rules.act(full,'Rowan','Gather','Blacksmithing',{random:()=>0});
 assert.deepEqual(full.inventory.Rowan.map(row=>row.qty),[10,1,1]);
});

test('Gather eligibility and weighting match final authored recipe order at every party Mastery tier',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../public/index.html'),'utf8');
 const recipes=JSON.parse(html.match(/const CR3280=(\[.*?\]);/)[1]);
 const disciplines={Blacksmithing:['Blacksmithing','Leatherworking','Tailoring','Woodworking'],Alchemy:['Alchemy'],Enchanting:['Enchanting','Sacred Crafting','Artifact Restoration','Legendary Crafting','Jewelry'],Artificing:['Campcraft','Tinkering','Settlement Crafting','Trophy Crafting']};
 const tiers=['I','II','III','IV','V'];
 for(const profession of rules.professions)for(const [mastery,tier]of [[0,'I'],[1,'I'],[2,'II'],[3,'II'],[4,'III'],[6,'III'],[7,'IV'],[9,'IV'],[10,'V']]){
  const g=game();g.campaign.professionMastery3280={[profession]:mastery};
  // Obsolete per-Hero tier state must not override the authored party Mastery rule.
  g.heroProfessions={Rowan:{[profession]:{tier:'V',progress:99}}};
  const expected=recipes.filter(recipe=>{
   const core=Object.entries(disciplines).find(([,values])=>values.includes(recipe.profession))?.[0]||'Artificing';
   return core===profession&&tiers.indexOf(recipe.tier)<=tiers.indexOf(tier);
  }).flatMap(recipe=>recipe.materials.map(material=>material.id))
   .filter(id=>!encounter.LOOT[id]?.quest&&!directlySourcedLoot.includes(id));
  assert.equal(rules.tier(g,profession),tier);assert.deepEqual(rules.gatherPool(g,profession),expected);
 }
});

test('legacy Gather cannot create source-bound materials outside their finite Loot stock',()=>{
 for(const profession of rules.professions){
  const g=game();g.campaign.professionMastery3280={[profession]:10};g.lootDeck=[...directlySourcedLoot];
  const pool=rules.gatherPool(g,profession);
  assert.ok(pool.length);assert.equal(directlySourcedLoot.some(id=>pool.includes(id)),false);
  const result=rules.act(g,'Rowan','Gather',profession,{random:()=>0.999});
  assert.equal(result.materialIds.length,2);assert.equal(result.materialIds.some(id=>directlySourcedLoot.includes(id)),false);
  assert.deepEqual(g.lootDeck,directlySourcedLoot);assert.equal(g.inventory.Rowan.some(row=>directlySourcedLoot.includes(row.id)),false);
 }
});

test('Blacksmithing and Alchemy Gather preserve a carried Raider War Paint and its ordinary Loot stock',()=>{
 const paint={key:'loot:LT075',kind:'loot',id:'LT075',qty:1};
 for(const profession of ['Blacksmithing','Alchemy']){
  const g=game();
  g.campaign.professionMastery3280={[profession]:4};
  g.inventory.Rowan=[structuredClone(paint)];
  g.lootDeck=['LT075'];
  assert.ok(!rules.gatherPool(g,profession).includes('LT075'));
  const gathered=rules.act(g,'Rowan','Gather',profession,{random:()=>0.999});
  assert.equal(gathered.materialIds.length,2);
  assert.ok(!gathered.materialIds.includes('LT075'));
  assert.deepEqual(g.inventory.Rowan.filter(row=>row.id==='LT075'),[paint]);
  assert.deepEqual(g.lootDeck,['LT075']);
 }
});

test('Gather preserves carried, stocked and discarded copies of finite Loot',()=>{
 const ids=['LT066','LT090','LT098','LT119','LT120','LT126','LT130','LT134','LT149','LT153','LT154','LT159'];
 const holdings=ids.map(id=>({key:'loot:'+id,kind:'loot',id,qty:1}));
 for(const profession of rules.professions){
  const g=game();
  g.campaign.professionMastery3280={[profession]:10};
  g.inventory.Rowan=structuredClone(holdings);
  g.lootDeck=[...ids];
  g.lootDiscard=[...ids];
  g.partyQuestItems=['LT118','LT121'];
  assert.ok(rules.gatherPool(g,profession).every(id=>!ids.includes(id)));
  const result=rules.act(g,'Rowan','Gather',profession,{random:()=>0.999});
  assert.equal(result.materialIds.length,2);
  assert.ok(result.materialIds.every(id=>!ids.includes(id)));
  assert.deepEqual(g.inventory.Rowan.filter(row=>ids.includes(row.id)),holdings);
  assert.deepEqual(g.lootDeck,ids);
  assert.deepEqual(g.lootDiscard,ids);
  assert.deepEqual(g.partyQuestItems,['LT118','LT121']);
 }
});

test('Every ordinary Void Crystal recipe takes one crystal for Epic or Legendary Equipment',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../public/index.html'),'utf8');
 const equipment=JSON.parse(html.match(/const EQ3280=(\[[^\n]+\]);/)[1]);
 const recipes=rules.listRecipes().filter(recipe=>recipe.materials.some(material=>material.id==='LT066'));
 assert.deepEqual(recipes.map(recipe=>recipe.id),['CR090','CR097','CR112','CR116','CR118','CR130']);
 for(const recipe of recipes){
  assert.deepEqual(recipe.materials.filter(material=>material.id==='LT066').map(({id,qty})=>({id,qty})),[{id:'LT066',qty:1}]);
  assert.match(equipment.find(card=>card.id===recipe.resultId)?.rarity||'',/^(Epic|Legendary)(?: Artifact)?$/,recipe.id);
 }
});

test('Gather preserves older held and spent gems and cannot mint any of their four stocked copies',()=>{
 const gems=['LT101','LT102','LT103','LT104'];
 const item=(id,qty)=>({key:'loot:'+id,kind:'loot',id,qty});
 for(const profession of rules.professions){
  const g=game();
  g.campaign.professionMastery3280={[profession]:10};
  const holdings=gems.map(id=>item(id,2));
  g.inventory.Rowan=structuredClone(holdings);
  g.lootDeck=[...gems];
  g.lootDiscard=[...gems];
  assert.ok(rules.gatherPool(g,profession).every(id=>!gems.includes(id)));
  const result=rules.act(g,'Rowan','Gather',profession,{random:()=>0.999});
  assert.ok(result.materialIds.every(id=>!gems.includes(id)));
  assert.deepEqual(g.inventory.Rowan.filter(row=>gems.includes(row.id)),holdings);
  assert.deepEqual(g.lootDeck,gems);
  assert.deepEqual(g.lootDiscard,gems);
 }
});

test('Gather preserves finite ingots and spices in stock, inventory and discard',()=>{
 const cards=['LT096','LT097','LT107'];
 const holdings=cards.map(id=>({key:'loot:'+id,kind:'loot',id,qty:1}));
 for(const profession of rules.professions){
  const g=game();
  g.campaign.professionMastery3280={[profession]:10};
  g.inventory.Rowan=structuredClone(holdings);
  g.lootDeck=[...cards];
  g.lootDiscard=[...cards];
  assert.ok(rules.gatherPool(g,profession).every(id=>!cards.includes(id)));
  const result=rules.act(g,'Rowan','Gather',profession,{random:()=>0});
  assert.equal(result.materialIds.length,2);
  assert.ok(result.materialIds.every(id=>!cards.includes(id)));
  assert.deepEqual(g.inventory.Rowan.filter(row=>cards.includes(row.id)),holdings);
  assert.deepEqual(g.lootDeck,cards);
  assert.deepEqual(g.lootDiscard,cards);
 }
});

test('The lawful shop sale for each carried ingot or spice credits its rounded merchant price',()=>{
 const g=game();
 Object.assign(g,{hero:{x:0,y:0},hp:12,partyHeroes:['Aldric'],reputation:0,tiles:{'0,0':{id:'L000',traits:['Settlement'],enemies:[]}}});
 for(const [id,price] of [['LT096',5],['LT097',20],['LT107',15]]){
  const key='loot:'+id;
  const before={inventory:{Aldric:[{key,kind:'loot',id,qty:1}]},equipped:{},gold:40};
  const after={...before,inventory:{Aldric:[]},gold:40+price};
  assert.deepEqual(downtimeResources.inspect(g,after,'Aldric',before),{kind:'sale',item:key,price});
  assert.ok(downtimeResources.inspect(g,{...after,gold:41+price},'Aldric',before).error);
  assert.ok(downtimeResources.inspect({...g,tiles:{'0,0':{id:'L005'}}},after,'Aldric',before).error);
  assert.ok(downtimeResources.inspect({...g,reputation:-6},after,'Aldric',before).error);
 }
});

test('Refined Iron expansion adds only the missing new cards and preserves prior stock, sales and spending',()=>{
 const g=game();
 g.lootDeck=['LT049'];
 g.lootDiscard=['LT038'];
 const held={key:'loot:LT038',kind:'loot',id:'LT038',qty:1};
 g.inventory.Rowan=[held];
 assert.equal(rules.migrateRefinedIronStock(g),true);
 assert.deepEqual(g.lootDeck,['LT049','LT038','LT038']);
 assert.deepEqual(g.lootDiscard,['LT038']);
 assert.deepEqual(g.inventory.Rowan,[held]);
 g.lootDeck.pop();
 const reloaded=structuredClone(g);
 assert.equal(rules.migrateRefinedIronStock(reloaded),false);
 assert.deepEqual(reloaded.lootDeck,['LT049','LT038']);

 const legacy=game();
 legacy.lootDeck=['LT049'];
 legacy.inventory.Rowan=[{...held,qty:2}];
 legacy.firstVisitCampaign1063={returns:{L075:{loot:['LT038']}}};
 assert.equal(rules.migrateRefinedIronStock(legacy),true);
 assert.deepEqual(legacy.lootDeck,['LT049','LT038']);
 assert.equal(legacy.inventory.Rowan[0].qty,2);
 assert.equal(legacy.campaign.refinedIronStock1061,4);
 const sealed={...game(),lootDeck:['LT038'],sealedLootDeck:true};
 assert.equal(rules.migrateRefinedIronStock(sealed),false);
 assert.deepEqual(sealed.lootDeck,['LT038']);
});

test('Steel Ingot expands standard stock once and keeps legacy copies intact',()=>{
 const g=game(),held={key:'loot:LT039',kind:'loot',id:'LT039',qty:1};
 g.campaign.refinedIronStock1061=4;
 g.lootDeck=['LT049'];
 g.lootDiscard=['LT039'];
 g.inventory.Rowan=[held];
 assert.equal(rules.migrateSteelIngotStock(g),true);
 assert.deepEqual(g.lootDeck,['LT049',...Array(4).fill('LT039')]);
 assert.deepEqual(g.lootDiscard,['LT039']);
 assert.deepEqual(g.inventory.Rowan,[held]);
 assert.equal(g.campaign.steelIngotStock1061,6);
 assert.equal(g.campaign.refinedIronStock1061,4);
 const reloaded=structuredClone(g);
 assert.equal(rules.migrateSteelIngotStock(reloaded),false);
 assert.deepEqual(reloaded,g);

 const legacy=game();
 legacy.lootDeck=[];
 legacy.inventory.Rowan=[{...held,qty:7}];
 assert.equal(rules.migrateSteelIngotStock(legacy),true);
 assert.deepEqual(legacy.lootDeck,[]);
 assert.equal(legacy.inventory.Rowan[0].qty,7);
 const scripted={...game(),lootDeck:['LT039'],scriptedLootDeck:true};
 assert.equal(rules.migrateSteelIngotStock(scripted),false);
 assert.deepEqual(scripted.lootDeck,['LT039']);
 assert.equal(scripted.campaign.steelIngotStock1061,undefined);
});

test('Obsidian stock expands once and preserves spent and held Obsidian in an older save',()=>{
 const g=game(),obsidian={key:'loot:LT040',kind:'loot',id:'LT040',qty:1};
 g.lootDeck=['LT041'];
 g.lootDiscard=['LT040'];
 g.inventory.Rowan=[obsidian];
 assert.equal(rules.migrateObsidianStock(g),true);
 assert.deepEqual(g.lootDeck,['LT041','LT040']);
 assert.deepEqual(g.lootDiscard,['LT040']);
 assert.deepEqual(g.inventory.Rowan,[obsidian]);
 assert.equal(g.campaign.obsidianStock1061,3);
 const reloaded=structuredClone(g);
 assert.equal(rules.migrateObsidianStock(reloaded),false);
 assert.deepEqual(reloaded,g);
});

function highForgeCrafter(recipeId){
 const g=crafter(recipeId);
 g.actions=2;
 g.heroRuntimeStates={Rowan:{x:0,y:0,hp:10,actions:2}};
 g.tiles={'0,0':{id:'L089',name:'High Forge',revealed:true}};
 g.lootDeck=[];
 g.lootDiscard=[];
 Object.assign(g.campaign,{currentQuest:'Q027',serviceAccess:{L089:true},professionMastery3280:{Blacksmithing:7}});
 return g;
}

test('Cave Bear Paw pays the two printed Master Forge recipes for their one available Equipment copy',()=>{
 for(const [id,resultId,rarity,tier,actions,baseGold] of [
  ['CR024','EQ023','Rare','III',5,90],['CR039','EQ025','Epic','IV',6,150],
 ]){
  const recipe=rules.recipe(id);
  assert.deepEqual([recipe.tool,recipe.resultId,recipe.tier,recipe.actions,recipe.gold],['Master Forge',resultId,tier,actions,baseGold]);
  assert.deepEqual(recipe.materials.map(({id,qty})=>[id,qty]).sort(),[['LT039',4],['LT040',2],['LT088',1]]);
  const g=highForgeCrafter(id);
  g.equipmentDecks={[rarity]:[]};
  assert.match(rules.craftState(g,'Rowan',id).error,/requires its one available card/);
  unchangedAfterError(g,()=>rules.craft(g,'Rowan',id));
  g.equipmentDecks[rarity]=[resultId,resultId];
  unchangedAfterError(g,()=>rules.craft(g,'Rowan',id));
  g.equipmentDecks[rarity].pop();
  g.campaign.facilityChanges={L089:{disabled:['Master Forge']}};
  unchangedAfterError(g,()=>rules.craft(g,'Rowan',id));
  delete g.campaign.facilityChanges;
  const paw=g.inventory.Rowan.splice(g.inventory.Rowan.findIndex(row=>row.id==='LT088'),1)[0];
  g.inventory.Lyra=[paw];
  g.lootDeck=['LT088'];
  assert.match(rules.craftState(g,'Rowan',id).error,/Missing Cave Bear Paw: 0\/1/);
  unchangedAfterError(g,()=>rules.craft(g,'Rowan',id));
  g.inventory.Rowan.push(g.inventory.Lyra.pop());
  g.lootDeck=[];
  const result=rules.craft(g,'Rowan',id);
  assert.equal(result.goldSpent,baseGold-5);
  assert.equal(g.gold,1000-baseGold+5);
  assert.equal(g.heroRuntimeStates.Rowan.actions,2);
  assert.deepEqual(g.inventory.Rowan,[{key:'equipment:'+resultId,kind:'equipment',id:resultId,qty:1}]);
  assert.deepEqual(g.equipmentDecks[rarity],[]);
  assert.deepEqual(g.lootDiscard.sort(),['LT039','LT039','LT039','LT039','LT040','LT040','LT088']);
  unchangedAfterError(g,()=>rules.craft(g,'Rowan',id));
 }
});

test('Dwarven Steel transfers exactly one card from bounded physical High Forge stock',()=>{
 const bar={key:'loot:LT100',kind:'loot',id:'LT100',qty:1};
 for(const existing of ['deck','inventory','discard']){
  const g=highForgeCrafter('CR150');
  g.lootDeck=['LT100'];
  if(existing==='deck')g.lootDeck.push('LT100');
  if(existing==='inventory')g.inventory.Rowan.push(bar);
  if(existing==='discard')g.lootDiscard.push('LT100');
  const before=structuredClone(g);
  assert.equal(rules.craftState(g,'Rowan','CR150').goldSpent,85);
  assert.deepEqual(g,before);
  const result=rules.craft(g,'Rowan','CR150');
  assert.equal(result.error,undefined);
  assert.equal(g.gold,before.gold-85);
  assert.equal(g.heroRuntimeStates.Rowan.actions,2);
  assert.deepEqual(g.lootDeck,existing==='deck'?['LT100']:[]);
  assert.deepEqual(g.inventory.Rowan,[{...bar,qty:existing==='inventory'?2:1}]);
  assert.deepEqual(g.lootDiscard,[...before.lootDiscard,'LT039','LT039','LT037','LT064']);
 }
});

test('Stormwoven Mail needs the actual Arcane Forge, carried Scale Mail and one available Epic copy',()=>{
 const g=highForgeCrafter('CR092');
 g.campaign.questStatus={Q025:'Completed'};
 g.campaign.professionMastery3280={Enchanting:7};
 g.equipmentDecks={Epic:['EQ090']};
 const closed=structuredClone(g);closed.campaign.facilityChanges={L089:{disabled:['Arcane Forge']}};
 unchangedAfterError(closed,()=>rules.craft(closed,'Rowan','CR092'));
 const noStock=structuredClone(g);noStock.equipmentDecks.Epic=[];
 unchangedAfterError(noStock,()=>rules.craft(noStock,'Rowan','CR092'));
 const worn=structuredClone(g);worn.inventory.Rowan.shift();worn.equipped={Rowan:{Armor:'EQ087'}};
 unchangedAfterError(worn,()=>rules.craft(worn,'Rowan','CR092'));
 const previouslyCrafted=structuredClone(g);
 previouslyCrafted.inventory.Rowan.push({key:'equipment:EQ090',kind:'equipment',id:'EQ090',qty:1});
 unchangedAfterError(previouslyCrafted,()=>rules.craft(previouslyCrafted,'Rowan','CR092'));
 const result=rules.craft(g,'Rowan','CR092');
 assert.equal(result.error,undefined);assert.equal(g.gold,850);
 assert.deepEqual(g.inventory.Rowan,[{key:'equipment:EQ090',kind:'equipment',id:'EQ090',qty:1}]);
 assert.deepEqual(g.equipmentDecks.Epic,[]);
 assert.deepEqual(g.lootDiscard,['LT062','LT064','LT064','LT102']);
});

test('Wood and textile expansions add one new card each without returning held or spent stock',()=>{
 const g=game(),materials=['LT043','LT049','LT051','LT052'];
 g.campaign.arcaneResinStock1061=2;
 Object.assign(g.campaign,{ironOreStock1061:3,refinedIronStock1061:4,steelIngotStock1061:6,obsidianStock1061:3,dwarvenSteelStock1061:3,fineSilkStock1061:3,goblinToothStock1061:3,goblinBannerScrapStock1061:3,
  ancientBarkStock1061:2,aetherBloomStock1061:2,wargHideStock1061:2,manaCrystalStock1061:2,spiritEssenceStock1061:2,blessedSilverStock1061:3,thickBeastHideStock1061:2,venomSacStock1061:2,wargFangStock1061:2,owlbearFeatherStock1061:3,moonstoneStock1061:2,dragonScaleFragmentStock1061:2,mythrilOreStock1061:2});
 g.inventory.Rowan=[{key:'loot:LT043',kind:'loot',id:'LT043',qty:2}];
 g.lootDeck=['LT049','LT051','LT052'];
 g.lootDiscard=['LT049','LT051','LT052'];
 rules.migrateExpandedMaterialStock(g);
 assert.deepEqual(g.lootDeck,['LT049','LT051','LT052',...materials]);
 assert.deepEqual(g.lootDiscard,['LT049','LT051','LT052']);
 assert.equal(g.inventory.Rowan[0].qty,2);
 for(const marker of ['hardwoodStock1061','leatherHideStock1061','fineLeatherStock1061','linenClothStock1061']){
  assert.equal(g.campaign[marker],3);
 }
 const migrated=structuredClone(g);
 rules.migrateExpandedMaterialStock(g);
 assert.deepEqual(g,migrated);
});

test('Dwarven Steel refuses unavailable or excess physical output stock before spending Mythril',()=>{
 for(const [configure,error] of [
  [()=>{},/one available Dwarven Steel Bar in the Loot Deck/],
  [g=>{g.lootDeck=[{id:'LT100',qty:2,sealed:true}];},/one available Dwarven Steel Bar in the Loot Deck/],
  [g=>{g.lootDeck=['LT100','LT100','LT100','LT100'];},/stock is inconsistent/],
  [g=>{g.lootDeck=['LT100','LT100','LT100'];g.firstVisitCampaign1063={returns:{L035:{loot:['LT100']}}};},/stock is inconsistent/],
 ]){
  const g=highForgeCrafter('CR150');
  configure(g);
  unchangedAfterError(g,()=>{
   const result=rules.craft(g,'Rowan','CR150');
   assert.match(result.error,error);
   return result;
  });
 }
});

test('Dwarven Steel adds only the increase over each prior stock version and never replaces discarded or sold bars',()=>{
 for(const [version,added] of [[undefined,2],[2,1],[3,0]]){
  const g=game();
  if(version!==undefined)g.campaign.dwarvenSteelStock1061=version;
  const spent='LT100';
  g.lootDeck=['LT015'];
  g.lootDiscard=[spent];
  assert.equal(rules.migrateDwarvenSteelStock(g),added>0);
  assert.deepEqual(g.lootDeck,['LT015',...Array(added).fill('LT100')]);
  assert.deepEqual(g.lootDiscard,[spent]);
  assert.equal(g.campaign.dwarvenSteelStock1061,3);
  const resumed=JSON.parse(JSON.stringify(g));
  assert.equal(rules.migrateDwarvenSteelStock(resumed),false);
  assert.deepEqual(resumed,g);
 }
});

test('Mythril Ore migration adds just the second physical copy for CR106',()=>{
 const legacy=game();
 Object.assign(legacy.campaign,Object.fromEntries(rules.expandedStockMarkers.map(marker=>[marker,10])));
 delete legacy.campaign.mythrilOreStock1061;
 legacy.lootDeck=['LT015'];
 legacy.lootDiscard=['LT037'];
 const sealed={...structuredClone(legacy),sealedLootDeck:true};
 rules.migrateExpandedMaterialStock(sealed);
 assert.deepEqual(sealed.lootDeck,['LT015']);
 rules.migrateExpandedMaterialStock(legacy);
 assert.deepEqual(legacy.lootDeck,['LT015','LT037']);
 assert.deepEqual(legacy.lootDiscard,['LT037']);
 const reopened=JSON.parse(JSON.stringify(legacy));
 rules.migrateExpandedMaterialStock(reopened);
 assert.deepEqual(reopened,legacy);
});

test('Moonstone expands a normal older supply exactly once and counts held, spent, stashed and merchant stock',()=>{
 const item=qty=>({key:'loot:LT105',kind:'loot',id:'LT105',qty});
 const master=game();master.campaign.professionMastery3280={Enchanting:10};
 assert.equal(rules.gatherPool(master,'Enchanting').includes('LT105'),false);
 const oldSaves=[
  {deck:['LT105'],change:()=>{},added:1},
  {deck:[],change:g=>{g.lootDiscard=[item(1)]},added:1},
  {deck:[],change:g=>{g.inventory.Rowan=[item(1)]},added:1},
  {deck:[],change:g=>{g.campaign.partyStash1061={items:[{item:item(1)}]}},added:1},
  {deck:['LT105'],change:g=>{g.activeMerchant={stock:[item(1)]}},added:0},
  {deck:[],change:g=>{g.firstVisitCampaign1063={returns:{L035:{loot:[item(2)]}}}},added:0},
  {deck:[],change:()=>{},added:1},
  {deck:[],change:g=>{g.campaign.moonstoneStock1061=2},added:0},
 ];
 const prime=g=>{for(const marker of rules.expandedStockMarkers)if(marker!=='moonstoneStock1061')g.campaign[marker]=100};
 for(const {deck,change,added} of oldSaves){
  const g=game();prime(g);g.lootDeck=[...deck];change(g);
  const before=structuredClone(g);
  rules.migrateExpandedMaterialStock(g);
  assert.deepEqual(g,{...before,campaign:{...before.campaign,moonstoneStock1061:2},lootDeck:[...deck,...Array(added).fill('LT105')]});
  const restored=JSON.parse(JSON.stringify(g));rules.migrateExpandedMaterialStock(restored);
  assert.deepEqual(restored,g);
 }
 for(const mode of ['fixedLootDeck','sealedLootDeck','scriptedLootDeck']){
  const g=game();prime(g);g.lootDeck=['LT105'];g[mode]=true;
  const before=structuredClone(g);rules.migrateExpandedMaterialStock(g);assert.deepEqual(g,before);
 }
});

function legendaryCrafter(id){
 const g=highForgeCrafter(id);
 const instance='legendary-stock';
 Object.assign(g.campaign,{currentQuest:'Q036',instanceId32537:instance,questStatus:{Q036:'Completed'},
  lastQuestOutcome:{quest:'Q036',day:4,outcome:'Completed'},
  professionMastery3280:{Blacksmithing:10,Alchemy:10,Enchanting:10,Artificing:10},
  questRewardReceipts33622:{heart:{quest:'Q036',event:'WE012',instance,source:'mountain-heart-choice',mountainHeartChoice:'Seal'}}});
 assert.equal(rules.act(g,'Rowan','Craft').error,undefined);
 return g;
}

test('High Forge transfers the third Dwarven Steel Bar and Titan’s Maul needs all three physical bars',()=>{
 const refining=highForgeCrafter('CR150');
 refining.inventory.Rowan.push({key:'loot:LT100',kind:'loot',id:'LT100',qty:2});
 refining.lootDeck=['LT015','LT100'];
 assert.equal(rules.craft(refining,'Rowan','CR150').goldSpent,85);
 assert.deepEqual(refining.inventory.Rowan,[{key:'loot:LT100',kind:'loot',id:'LT100',qty:3}]);
 assert.deepEqual(refining.lootDeck,['LT015']);

 const g=legendaryCrafter('CR108'),bars=g.inventory.Rowan.find(item=>item.id==='LT100');
 g.equipmentDecks={Legendary:['EQ027']};
 bars.qty=2;
 const crystal={key:'loot:LT159',kind:'loot',id:'LT159',qty:1};
 g.inventory.Rowan.push(crystal);
 assert.equal(rules.craftState(g,'Rowan','CR108').error,'Missing Dwarven Steel Bar: 2/3.');
 unchangedAfterError(g,()=>rules.craft(g,'Rowan','CR108'));
 g.inventory.Rowan.splice(g.inventory.Rowan.indexOf(bars),1,...refining.inventory.Rowan);
 const result=rules.craft(g,'Rowan','CR108');
 assert.equal(result.resultName,"Titan's Maul");
 assert.equal(result.goldSpent,295);
 assert.equal(g.actions,2);
 assert.equal(g.heroRuntimeStates.Rowan.actions,2);
 assert.deepEqual(g.equipmentDecks.Legendary,[]);
 assert.deepEqual(g.lootDiscard,['LT100','LT100','LT100','LT088','LT155']);
 assert.deepEqual(g.inventory.Rowan,[crystal,{key:'equipment:EQ027',kind:'equipment',id:'EQ027',qty:1}]);
});

test('A Ruins Loot award transfers the stocked Moonstone, and a Crystal cannot replace CR193’s second Trade Good',()=>{
 const card=encounterDeck.catalog({}).find(row=>row.id==='EN009');
 const adventure={round:2,phase:'Hero Phase',actions:3,hp:12,hero:{x:0,y:0},partyHeroes:['Aldric'],inventory:{Aldric:[]},
  campaign:{currentQuest:'Q001',questStatus:{}},tiles:{'0,0':{id:'L005',name:'Roadside Ruins',terrain:'Ruins',enemies:[]}},lootDeck:['LT105','LT015']};
 const pending={card,hero:'Aldric',origin:{x:0,y:0},severity:3,encounterSerial33621:1};
 const earned=encounter.resolve(adventure,pending,{}, {random:()=>0.5});
 assert.equal(earned.error,undefined);
 const [moonstone]=earned.game.inventory.Aldric;
 assert.deepEqual(moonstone,{key:'loot:LT105',kind:'loot',id:'LT105',qty:1});
 assert.deepEqual(earned.game.lootDeck,['LT015']);
 assert.ok(encounter.resolve(earned.game,pending,{}, {random:()=>0.5}).error);

 const g=legendaryCrafter('CR193');
 const orb=g.inventory.Rowan.find(item=>item.id==='LT156');
 assert.ok(orb);
 g.inventory.Rowan.splice(g.inventory.Rowan.indexOf(orb),1);
 const ember={key:'loot:LT155',kind:'loot',id:'LT155',qty:1};
 g.inventory.Rowan.push(ember);
 assert.match(rules.craftState(g,'Rowan','CR193').error,/LT156|Orb of the Celestial Gate/);
 unchangedAfterError(g,()=>rules.craft(g,'Rowan','CR193'));
 g.inventory.Rowan.splice(0,0,orb);
 const moonstoneIndex=g.inventory.Rowan.findIndex(item=>item.id==='LT105');
 g.inventory.Rowan.splice(moonstoneIndex,1,moonstone);
 const extra=id=>({key:`loot:${id}`,kind:'loot',id,qty:1});
 g.inventory.Rowan.push(extra('LT159'));
 assert.equal(rules.craftState(g,'Rowan','CR193').error,'Missing Moonstone: 1/2.');
 unchangedAfterError(g,()=>rules.craft(g,'Rowan','CR193'));
 // A prepared second copy confirms that the recipe cost and result remain intact.
 moonstone.qty=2;
 const result=rules.craft(g,'Rowan','CR193');
 assert.equal(result.resultName,'Framed Orb of the Celestial Gate');
 assert.equal(result.goldSpent,0);
 assert.equal(g.actions,2);
 assert.deepEqual(g.lootDiscard,['LT156','LT037','LT105','LT105']);
 assert.deepEqual(g.inventory.Rowan,[extra('LT155'),extra('LT159')]);
 assert.deepEqual(g.craftedSpecials[0],{recipeId:'CR193',resultId:'Legendary Treasure',name:'Framed Orb of the Celestial Gate',owner:'Rowan',at:g.craftedSpecials[0].at});
 assert.ok(!g.partyQuestItems.some(id=>String(id).includes('Celestial Gate')));
 unchangedAfterError(g,()=>rules.craft(g,'Rowan','CR193'));
});

test('LT156 matches the defined Ancient Portal source but stays out of an ordinary Ruins draw',()=>{
 const card=encounterDeck.catalog({}).find(row=>row.id==='EN009');
 const portal=require('../public/first-visit-rules-v1061.js').catalog.L049;
 assert.deepEqual(encounter.LOOT.LT156.tags,['Ancient Portal','Celestial Quest']);
 for(const [location,eligible] of [[{id:'L005',name:'Ancient Ruins'},false],[{id:portal.id,name:portal.name},true]]){
  const g={round:2,phase:'Hero Phase',actions:3,hp:12,hero:{x:0,y:0},partyHeroes:['Aldric'],inventory:{Aldric:[]},
   campaign:{currentQuest:'Q003',questStatus:{}},tiles:{'0,0':{...location,terrain:'Ruins',enemies:[]}},lootDeck:['LT156']};
  const pending={card,hero:'Aldric',origin:{x:0,y:0},severity:3,encounterSerial33621:1};
  const result=encounter.resolve(g,pending,{}, {random:()=>0.5});
  assert.equal(result.error,undefined);
  assert.deepEqual(result.game.lootDeck,eligible?[]:['LT156']);
  assert.deepEqual(result.game.inventory.Aldric,eligible?[{key:'loot:LT156',kind:'loot',id:'LT156',qty:1}]:[]);
 }
});

test('Fortress Plate requires both physical Dwarven Steel Bars and reserves one Epic Equipment copy',()=>{
 const g=highForgeCrafter('CR093');
 const bars=g.inventory.Rowan.find(item=>item.id==='LT100');
 const crystal={kind:'loot',key:'loot:LT159',id:'LT159',qty:1};
 g.inventory.Rowan.push(crystal);
 g.equipmentDecks={Epic:['EQ093','EQ094']};
 bars.qty=1;
 assert.match(rules.craftState(g,'Rowan','CR093').error,/Missing Dwarven Steel Bar: 1\/2/);
 unchangedAfterError(g,()=>rules.craft(g,'Rowan','CR093'));
 bars.qty=2;
 g.tiles['0,0'].damaged=true;
 assert.match(rules.craftState(g,'Rowan','CR093').error,/Requires Master Forge/);
 unchangedAfterError(g,()=>rules.craft(g,'Rowan','CR093'));
 delete g.tiles['0,0'].damaged;
 g.equipmentDecks.Epic=['EQ094'];
 assert.match(rules.craftState(g,'Rowan','CR093').error,/one available card in the Epic Equipment Deck/);
 unchangedAfterError(g,()=>rules.craft(g,'Rowan','CR093'));
 g.equipmentDecks.Epic.unshift('EQ093');

 const result=rules.craft(g,'Rowan','CR093');
 assert.equal(result.goldSpent,175);
 assert.equal(result.materialSubstitution,null);
 assert.equal(g.gold,825);
 assert.equal(g.heroRuntimeStates.Rowan.actions,2);
 assert.deepEqual(g.inventory.Rowan,[crystal,{key:'equipment:EQ093',kind:'equipment',id:'EQ093',qty:1}]);
 assert.deepEqual(g.lootDiscard,[...Array(6).fill('LT039'),'LT100','LT100','LT050','LT050']);
 assert.deepEqual(g.equipmentDecks.Epic,['EQ094']);
});

function spiritCourtCrafter(id){
 const g=crafter(id);
 g.actions=2;
 g.heroRuntimeStates={Rowan:{x:1,y:0,hp:10,actions:2}};
 g.tiles={'0,0':{id:'L125',name:'Eldergrove',revealed:true},
  '1,0':{id:'L129',name:'Spirit Court',revealed:true,visited:true,enemies:[]}};
 Object.assign(g.campaign,{currentQuest:'Q046',day:9,lastQuestOutcome:{quest:'Q046',day:8,outcome:'Completed'},
  professionMastery3280:{Blacksmithing:7},factionReputation3342:{spiritCourt:1},c4SavedSites:['L127','L128','L129']});
 assert.equal(rules.act(g,'Rowan','Craft').error,undefined);
 return g;
}

test('A friendly Spirit Court is an actual Enchanter’s Loom and both Tailoring recipes preserve costs and transfer printed Equipment',()=>{
 const tool="Enchanter's Loom";
 for(const [id,resultId,rarity,tier,price,printedActions,inputs] of [
  ['CR057','EQ096','Rare',4,85,5,['LT106','LT106','LT106','LT069','LT069','LT061']],
  ['CR095','EQ108','Epic',7,160,6,['LT106','LT106','LT106','LT054','LT054','LT104','LT067']],
 ]){
  const g=spiritCourtCrafter(id);
  assert.equal(rules.recipe(id).actions,printedActions);
  assert.equal(rules.availableTool(g,'Rowan',tool).id,'L129');
  assert.equal(rules.firstVisitRecipes(g,'Rowan','L129').some(recipe=>recipe.recipeId===id),false);
  g.campaign.professionMastery3280.Blacksmithing=tier-1;
  assert.match(rules.craftState(g,'Rowan',id).error,/Blacksmithing Tier/);
  g.campaign.professionMastery3280.Blacksmithing=tier;
  const silk=g.inventory.Rowan.find(item=>item.id==='LT106');
  silk.qty=1;
  const crystal={key:'loot:LT159',kind:'loot',id:'LT159',qty:1};
  g.inventory.Rowan.push(crystal);
  assert.equal(rules.craftState(g,'Rowan',id).error,'Missing Fine Silk: 1/3.');
  unchangedAfterError(g,()=>rules.craft(g,'Rowan',id));
  silk.qty=3;
  assert.match(rules.craftState(g,'Rowan',id).error,/one available card/);
  unchangedAfterError(g,()=>rules.craft(g,'Rowan',id));
  g.equipmentDecks={[rarity]:[resultId]};
  const result=rules.craft(g,'Rowan',id);
  assert.equal(result.goldSpent,price);
  assert.deepEqual(g.inventory.Rowan,[crystal,{key:`equipment:${resultId}`,kind:'equipment',id:resultId,qty:1}]);
  assert.deepEqual(g.equipmentDecks[rarity],[]);
  assert.deepEqual(g.lootDiscard,inputs);
  assert.equal(g.actions,2);
  assert.equal(g.heroRuntimeStates.Rowan.actions,2);
 }
});

test('Fine Silk migration adds two cards once, preserves an old spent card and never opens a sealed deck',()=>{
 const g=spiritCourtCrafter('CR057');
 g.campaign.arcaneResinStock1061=2;
 Object.assign(g.campaign,{ironOreStock1061:3,refinedIronStock1061:4,steelIngotStock1061:6,obsidianStock1061:3,
  hardwoodStock1061:3,leatherHideStock1061:3,fineLeatherStock1061:3,linenClothStock1061:3,dwarvenSteelStock1061:3,goblinToothStock1061:3,goblinBannerScrapStock1061:3,
  ancientBarkStock1061:2,aetherBloomStock1061:2,wargHideStock1061:2,manaCrystalStock1061:2,spiritEssenceStock1061:2,blessedSilverStock1061:3,thickBeastHideStock1061:2,venomSacStock1061:2,wargFangStock1061:2,owlbearFeatherStock1061:3,moonstoneStock1061:2,dragonScaleFragmentStock1061:2,mythrilOreStock1061:2});
 g.inventory.Rowan=[];
 g.lootDeck=['LT015'];
 g.lootDiscard=['LT106'];
 const sealed=structuredClone(g);
 sealed.sealedLootDeck=true;
 rules.migrateExpandedMaterialStock(sealed);
 assert.deepEqual(sealed.lootDeck,['LT015']);
 assert.equal(sealed.campaign.fineSilkStock1061,undefined);
 rules.migrateExpandedMaterialStock(g);
 assert.equal(g.campaign.fineSilkStock1061,3);
 assert.deepEqual(g.lootDeck,['LT015','LT106','LT106']);
 assert.deepEqual(g.lootDiscard,['LT106']);
 const reloaded=JSON.parse(JSON.stringify(g));
 rules.migrateExpandedMaterialStock(reloaded);
 assert.deepEqual(reloaded,g);
});

test('The Merchant Caravan can supply all three Fine Silk cards across eligible Campaign I encounters',()=>{
 const actor='Aldric',card=encounterDeck.catalog({}).find(row=>row.id==='EN009');
 const tile={id:'L047',name:'Merchant Caravan',terrain:'Road',traits:['Outdoor','Caravan'],enemies:[]};
 let g={round:2,phase:'Hero Phase',actions:3,hp:12,hero:{x:0,y:0},partyHeroes:[actor],inventory:{[actor]:[]},
  campaign:{questStatus:{}},tiles:{'0,0':tile},lootDeck:['LT106','LT106','LT106','LT100']};
 for(const [index,quest] of ['Q001','Q002','Q010'].entries()){
  g.campaign.currentQuest=quest;
  const pending={card,hero:actor,origin:{x:0,y:0},severity:3,encounterSerial33621:index+1};
  const result=encounter.resolve(g,pending,{}, {random:()=>0.5});
  assert.equal(result.error,undefined);
  g=JSON.parse(JSON.stringify(result.game));
  assert.equal(g.inventory[actor].find(item=>item.id==='LT106').qty,index+1);
  assert.equal(g.lootDeck.filter(id=>id==='LT106').length,2-index);
 }
 assert.deepEqual(g.lootDeck,['LT100']);
});

test('Cleared Q002 and Q004 Goblin Encampments can fund the exact Stonebrook Victory Banner record',()=>{
 const g=game(),hero='Rowan',scrap='LT073';
 const loot=(id,qty)=>({key:`loot:${id}`,kind:'loot',id,qty});
 g.actions=2;
 g.heroRuntimeStates={Rowan:{x:1,y:0,hp:10,actions:2}};
 g.tiles={'0,0':{id:'L000',name:'Stonebrook',revealed:true,enemies:[]},
  '1,0':{id:'L010',name:'Goblin Encampment',terrain:'Forest',traits:['Goblin Camp'],revealed:true,enemies:[]}};
 Object.assign(g.campaign,{questStatus:{Q001:'Completed'},professionMastery3280:{Blacksmithing:4}});
 g.lootDeck=[scrap,scrap,scrap,'LT100'];
 g.inventory.Rowan=[loot('LT106',1),loot('LT069',1)];

 const camp=(quest,serial)=>{
  g.campaign.currentQuest=quest;
  g.campaign.downtime=false;
  g.phase='Hero Phase';
  g.heroRuntimeStates.Rowan.x=1;
  firstVisitCaches.preserve(null,g,true);
  const pending={kind:'encounter',source:'First Visit',firstVisitTileKey:'1,0',hero,encounterSerial33621:serial,card:{id:'EN017'}};
  const choice=firstVisitCaches.bind(g,pending,[],{lootRandom:()=>0});
  assert.equal(choice.stage,'resolved');
  assert.equal(firstVisitCaches.bind(g,pending,[],{lootRandom:()=>0}),null);
  return choice.reward.itemIds;
 };
 const downtime=(quest,day)=>{
  g.campaign.downtime=true;
  g.campaign.lastQuestOutcome={quest,day,outcome:'Completed'};
  g.heroRuntimeStates.Rowan.x=0;
  assert.equal(rules.act(g,hero,'Craft').error,undefined);
 };

 assert.deepEqual(camp('Q002',1),[scrap,scrap]);
 downtime('Q002',3);
 const crystal=loot('LT159',1);
 g.inventory.Rowan.push(crystal);
 assert.equal(rules.craftState(g,hero,'CR175').error,'Missing Goblin Banner Scrap: 2/3.');
 unchangedAfterError(g,()=>rules.craft(g,hero,'CR175'));
 assert.deepEqual(camp('Q004',2),[scrap]);
 assert.deepEqual(g.lootDeck,['LT100']);
 downtime('Q004',4);
 g.heroRuntimeStates.Rowan.x=1;
 assert.match(rules.craftState(g,hero,'CR175').error,/Travel to Stonebrook/);
 g.heroRuntimeStates.Rowan.x=0;
 g.campaign.questStatus.Q001='Available';
 assert.match(rules.craftState(g,hero,'CR175').error,/Complete Q001/);
 g.campaign.questStatus.Q001='Completed';
 const before=structuredClone(g);
 const at='2026-12-05T00:00:00.000Z';
 assert.equal(rules.craft(g,hero,'CR175',{now:at}).goldSpent,35);
 assert.equal(g.gold,before.gold-35);
 assert.equal(g.actions,2);
 assert.deepEqual(g.inventory.Rowan,[crystal]);
 assert.deepEqual(g.lootDiscard,[scrap,scrap,scrap,'LT106','LT069']);
 assert.deepEqual(g.craftedSpecials,[{recipeId:'CR175',resultId:'Campaign',name:'Stonebrook Victory Banner',owner:hero,at}]);
 assert.deepEqual(g.heroRuntimeStates,before.heroRuntimeStates);
});

test('Enchanter’s Loom closes with neutral standing, an inaccessible Court, combat, or a Hero elsewhere',()=>{
 for(const close of [
  g=>{g.campaign.factionReputation3342.spiritCourt=0;},
  g=>{g.campaign.c4SavedSites=['L127','L128','L130'];},
  g=>{g.campaign.facilityChanges={L129:{disabled:["Enchanter's Loom"]}};},
  g=>{g.tiles['1,0'].enemies.push({hp:1});},
  g=>{g.tiles['1,0'].revealed=false;},
  g=>{g.heroRuntimeStates.Rowan.x=0;},
 ]){
  const g=spiritCourtCrafter('CR057');
  close(g);
  assert.match(rules.craftState(g,'Rowan','CR057').error,/friendly Spirit Court/);
  unchangedAfterError(g,()=>rules.craft(g,'Rowan','CR057'));
 }
});

test('Research grants one profession credit and preserves it across downtime changes',()=>{
 const g=game(),result=rules.act(g,'Rowan','Research','Alchemy');
 assert.equal(result.researchCredits,1);assert.equal(result.discount,25);
 assert.equal(g.campaign.researchPrep3252.Rowan.Alchemy,1);assert.equal(g.gold,10);
 g.campaign.lastQuestOutcome.day=5;
 rules.act(g,'Rowan','Research','Alchemy');assert.equal(g.campaign.researchPrep3252.Rowan.Alchemy,2);
 g.campaign.lastQuestOutcome.day=6;
 rules.act(g,'Rowan','Work');assert.equal(g.campaign.researchPrep3252.Rowan.Alchemy,2);
});

test('Craft records the activity without awarding resources or profession progress',()=>{
 const g=game(),beforeInventory=structuredClone(g.inventory);
 assert.equal(rules.act(g,'Rowan','Craft').error,undefined);
 assert.equal(g.campaign.downtimeActivities3252.Rowan.type,'Craft');
 assert.equal(g.gold,10);assert.deepEqual(g.inventory,beforeInventory);
 assert.equal(g.campaign.professionMastery3280,undefined);
 unchangedAfterError(g,()=>rules.act(g,'Rowan','Work'));
});

test('Invalid type, profession, and Hero reject without initializing or consuming choices',()=>{
 for(const [hero,type,profession]of [['Other','Work',''],['Aldric','Work',''],['Rowan','Invalid',''],['Rowan','Gather','Invalid'],['Rowan','Research','Invalid'],['Rowan','Work','Alchemy'],['Rowan','Craft','Alchemy']]){
  const g=game();unchangedAfterError(g,()=>rules.act(g,hero,type,profession));
 }
});

test('Activities reject outside downtime and cannot be earned by a truthy nonboolean flag',()=>{
 for(const flag of [false,undefined,'true',1]){
  const g=game();g.campaign.downtime=flag;unchangedAfterError(g,()=>rules.act(g,'Rowan','Work'));
 }
});

test('Failed or invalid RNG leaves inventory and the once-per-downtime choice unchanged',()=>{
 for(const random of [()=>1,()=>-0.1,()=>NaN,()=>{throw new Error('entropy unavailable')},(()=>{let count=0;return()=>count++?1:0})()]){
  const g=game();unchangedAfterError(g,()=>rules.act(g,'Rowan','Gather','Alchemy',{random}));
 }
});

test('Legacy downtime saves retain the established token fallback without requiring an outcome',()=>{
 const g=game();delete g.campaign.lastQuestOutcome;
 assert.equal(rules.token(g),'Q003:4:NONE');assert.equal(rules.act(g,'Rowan','Work').error,undefined);
});

test('Downtime eligibility preserves authored party membership and does not invent combat HP restrictions',()=>{
 for(const status of ['Downed','Dead']){
  const g=game();g.campaign.heroFates={Rowan:{status}};
  assert.equal(rules.act(g,'Rowan','Work').error,undefined);assert.equal(g.gold,35);
 }
});

test('Node and browser share the canonical public module without a root duplicate',()=>{
 assert.equal(fs.existsSync(require('node:path').join(__dirname,'../downtime-rules-33622.js')),false,'No duplicate root module');
});

function crafter(recipeId='CR001'){
 const g=game(),row=rules.recipe(recipeId);g.gold=1000;
 rules.act(g,'Rowan','Craft');
 g.inventory.Rowan=row.materials.map(material=>{
  const kind=material.id.startsWith('EQ')?'equipment':'loot';
  return {key:kind+':'+material.id,kind,id:material.id,qty:material.qty};
 });
 return g;
}

test('Actual Craft spends materials and Gold atomically and creates the authored Equipment',()=>{
 const g=crafter(),choice=structuredClone(g.campaign.downtimeActivities3252.Rowan),preview=rules.craftState(g,'Rowan','CR001');
 assert.equal(preview.error,undefined);assert.equal(preview.goldSpent,10);
 const result=rules.craft(g,'Rowan','CR001');
 assert.equal(result.type,'CraftRecipe');assert.equal(result.resultName,'Iron Shortsword');assert.equal(g.gold,990);
 assert.deepEqual(g.inventory.Rowan,[{key:'equipment:EQ002',kind:'equipment',id:'EQ002',qty:1}]);
 assert.equal(g.campaign.professionCraftedThisDowntime3280.Blacksmithing,true);
 assert.deepEqual(g.campaign.downtimeActivities3252.Rowan,choice);
 assert.equal(g.campaign.professionMastery3280,undefined);
 unchangedAfterError(g,()=>rules.craft(g,'Rowan','CR001'));
});

test('Arcane Resin adds the second printed copy once and leaves reserved Loot alone',()=>{
 const g=game(),resin={key:'loot:LT065',kind:'loot',id:'LT065',qty:1};
 g.inventory.Rowan=[resin];
 g.lootDeck=['LT034'];
 rules.migrateExpandedMaterialStock(g);
 assert.equal(g.campaign.arcaneResinStock1061,2);
 assert.equal(g.lootDeck.filter(id=>id==='LT065').length,1);
 const once=structuredClone(g);
 rules.migrateExpandedMaterialStock(g);
 assert.deepEqual(g,once);
 const spent=game();
 spent.lootDeck=['LT065'];
 spent.lootDiscard=['LT065'];
 rules.migrateExpandedMaterialStock(spent);
 assert.equal(spent.lootDeck.filter(id=>id==='LT065').length,1);
 assert.deepEqual(spent.lootDiscard,['LT065']);
 const sealed={...game(),lootDeck:['LT065'],sealedLootDeck:true},initial=structuredClone(sealed);
 rules.migrateExpandedMaterialStock(sealed);
 assert.deepEqual(sealed,initial);
});

test('CR154 transfers either available Arcane Resin copy and refuses an exhausted supply',()=>{
 const g=crafter('CR154'),ingredients=structuredClone(g.inventory.Rowan);
 g.campaign.professionMastery3280={Alchemy:4};
 g.lootDeck=['LT065','LT065','LT034'];
 for(const remaining of [1,0]){
  assert.equal(rules.craft(g,'Rowan','CR154').goldSpent,25);
  assert.equal(g.lootDeck.filter(id=>id==='LT065').length,remaining);
  assert.equal(g.inventory.Rowan.find(row=>row.id==='LT065').qty,2-remaining);
  g.inventory.Rowan.push(...structuredClone(ingredients));
 }
 assert.match(rules.craftState(g,'Rowan','CR154').error,/one available Arcane Resin/);
 unchangedAfterError(g,()=>rules.craft(g,'Rowan','CR154'));
});

test('LT069 CR152 and CR153 require the working Enchanting Table and exchange exact stocked results',()=>{
 const g=crafter('CR152');
 const loot=id=>({key:'loot:'+id,kind:'loot',id,qty:1});
 g.campaign.professionMastery3280={Enchanting:2};
 g.campaign.factionReputation3342={spiritCourt:1};
 g.campaign.c4SavedSites=['L129'];
 g.campaign.serviceAccess={L129:true};
 g.inventory.Rowan.push(loot('LT061'));
 g.inventory.Lyra=[loot('LT069')];
 g.lootDeck=['LT069','LT034','LT064'];
 g.lootDiscard=[];
 g.tiles={'0,0':{id:'L129',name:'Spirit Court',revealed:true,enemies:[]}};
 g.heroRuntimeStates={Rowan:{x:0,y:0,hp:9,actions:2}};
 g.actions=2;
 const checkRequirements=(game,id)=>{
  const recipe=rules.recipe(id);
  assert.deepEqual([recipe.tool,recipe.tier,recipe.actions],['Enchanting Table','II',2]);
  const denied=[
   [trial=>{trial.tiles['0,0']={id:'L174',name:'Tidecave Mouth',revealed:true,enemies:[]};},/Requires Enchanting Table/],
   [trial=>{trial.tiles['0,0']={id:'L089',name:'High Forge',revealed:true,facilities:['Forge'],enemies:[]};},/Requires Enchanting Table/],
   [trial=>{trial.campaign.facilityChanges={L129:{disabled:['Enchanting Table']}};},/Requires Enchanting Table/],
   [trial=>{trial.campaign.factionReputation3342.spiritCourt=0;},/Requires Enchanting Table/],
   [trial=>{trial.campaign.professionMastery3280.Enchanting=1;},/Enchanting Tier II/],
   [trial=>{trial.gold=recipe.gold-1;trial.campaign.researchPrep3252={Rowan:{Blacksmithing:25}};},
    new RegExp(`Gold ${recipe.gold-1}/${recipe.gold}`)],
  ];
  for(const {id:material} of recipe.materials){
   denied.push([trial=>{trial.inventory.Rowan=trial.inventory.Rowan.filter(item=>item.id!==material);},/Missing .*0\/1/]);
  }
  for(const [mutate,reason] of denied){
   const trial=structuredClone(game);mutate(trial);
   assert.match(rules.craftState(trial,'Rowan',id).error,reason);
   unchangedAfterError(trial,()=>rules.craft(trial,'Rowan',id));
  }
 };
 checkRequirements(g,'CR152');
 const beforeGold=g.gold;
 const ink=rules.craft(g,'Rowan','CR152');
 assert.equal(ink.goldSpent,15);
 assert.deepEqual(ink.materials.map(({id,qty})=>[id,qty]),[['LT057',1],['LT064',1],['LT052',1]]);
 assert.deepEqual(g.inventory.Rowan,[loot('LT061'),loot('LT069')]);
 assert.deepEqual(g.lootDeck,['LT034','LT064']);
 assert.deepEqual(g.lootDiscard,['LT057','LT064','LT052']);
 checkRequirements(g,'CR153');

 const depleted=structuredClone(g);
 depleted.lootDiscard.push(depleted.lootDeck.pop());
 assert.match(rules.craftState(depleted,'Rowan','CR153').error,/requires one available Enchanted Dust/);
 unchangedAfterError(depleted,()=>rules.craft(depleted,'Rowan','CR153'));
 const dust=rules.craft(g,'Rowan','CR153');
 assert.equal(dust.goldSpent,12);
 assert.deepEqual(dust.materials.map(({id,qty})=>[id,qty]),[['LT061',1],['LT069',1]]);
 assert.deepEqual(g.inventory,{Rowan:[loot('LT064')],Lyra:[loot('LT069')]});
 assert.deepEqual(g.lootDiscard,['LT057','LT064','LT052','LT061','LT069']);
 assert.deepEqual(g.lootDeck,['LT034']);
 assert.equal(g.gold,beforeGold-27);
 assert.equal(g.actions,2);
});

test('Ordinary consumable recipes transfer one stocked result and leave paid costs unchanged',()=>{
 const ordinary=rules.listRecipes().filter(row=>/^LT\d{3}$/.test(row.resultId)&&Number(row.resultId.slice(2))<=30);
 assert.equal(ordinary.length,29);
 for(const row of ordinary){
  const g=crafter(row.id),id=row.resultId;
  g.campaign.professionMastery3280={Alchemy:10,Blacksmithing:10,Artificing:10};
  const site=row.id==='CR080'?{id:'L125',name:'Eldergrove'}:{id:'L000',name:'Stonebrook',facilities:[row.tool]};
  g.tiles={'0,0':{...site,revealed:true,enemies:[]}};
  g.heroRuntimeStates={Rowan:{hp:8,x:0,y:0,actions:2}};
  g.lootDeck=[{id,scripted:true},'LT105',{id,qty:2}];
  const initial=structuredClone(g);
  assert.equal(rules.craftState(g,'Rowan',row.id).error,undefined,row.id);
  assert.deepEqual(g,initial,row.id);
  assert.equal(rules.craft(g,'Rowan',row.id).goldSpent,row.gold,row.id);
  assert.deepEqual(g.lootDeck,[{id,scripted:true},'LT105',{id,qty:1}],row.id);
  assert.deepEqual(g.inventory.Rowan,[{key:'loot:'+id,kind:'loot',id,qty:1}],row.id);
  assert.deepEqual(g.lootDiscard,row.materials.flatMap(item=>Array(item.qty).fill(item.id)),row.id);
  assert.equal(g.gold,initial.gold-row.gold,row.id);
  assert.equal(g.heroRuntimeStates.Rowan.actions,2,row.id);
  g.inventory.Rowan.push(...initial.inventory.Rowan);
  g.lootDeck=[{id,scripted:true},'LT105'];
  assert.match(rules.craftState(g,'Rowan',row.id).error,/one available card in the Loot Deck/,row.id);
  unchangedAfterError(g,()=>rules.craft(g,'Rowan',row.id));
  for(const field of ['fixedLootDeck','sealedLootDeck','scriptedLootDeck']){
   g.lootDeck=[id];
   g[field]=true;
   unchangedAfterError(g,()=>rules.craft(g,'Rowan',row.id));
   delete g[field];
  }
 }
});

const stockedForgeRecipes=[
 ['CR001','EQ002','Common','I',10,2,[['LT031',2],['LT034',1]]],
 ['CR003','EQ014','Common','I',12,2,[['LT031',2],['LT041',1]]],
 ['CR004','EQ021','Common','I',12,2,[['LT031',2],['LT041',1]]],
 ['CR005','EQ029','Common','I',10,2,[['LT031',1],['LT041',2]]],
 ['CR010','EQ004','Uncommon','II',30,3,[['LT039',2],['LT049',1]]],
 ['CR012','EQ022','Uncommon','II',35,3,[['LT039',2],['LT043',1]]],
 ['CR014','EQ038','Uncommon','II',35,2,[['LT039',1],['LT051',1]]],
 ['CR047','EQ087','Uncommon','II',40,4,[['LT038',4],['LT049',2]]],
 ['CR048','EQ091','Uncommon','II',55,5,[['LT039',4],['LT050',2]]],
];
const stockedWorkbenchRecipes=[
 ['CR043','EQ082','Common','I',15,3,[['LT049',3],['LT052',1]]],
 ['CR046','EQ083','Uncommon','II',32,4,[['LT051',3],['LT038',1]]],
 ['CR049','EQ098','Common','II',30,3,[['LT051',1],['LT063',1],['LT047',1]]],
 ['CR051','EQ100','Uncommon','II',35,3,[['LT032',1],['LT051',1],['LT069',1]]],
 ['CR127','EQ061','Common','I',10,2,[['LT041',2],['LT057',1]]],
];
const ordinaryStockRecipes=[
 ...stockedForgeRecipes.map(row=>['Forge',...row]),...stockedWorkbenchRecipes.map(row=>['Workbench',...row]),
];

for(const [tool,id,resultId,rarity,rank,gold,actions,inputs] of ordinaryStockRecipes)test(id+' transfers one ordinary '+tool+' result from the correct finite Equipment Deck',()=>{
 const recipe=rules.recipe(id),card={id:resultId,key:'equipment:'+resultId,kind:'equipment',qty:1};
 assert.deepEqual([recipe.resultId,recipe.tool,recipe.tier,recipe.gold,recipe.actions],[resultId,tool,rank,gold,actions]);
 assert.deepEqual(recipe.materials.map(({id,qty})=>[id,qty]),inputs);
 const sentinel=rarity==='Common'?'EQ001':'EQ089';
 const ready=stock=>{
  const g=crafter(id);
  g.campaign.professionMastery3280={Blacksmithing:2,Artificing:2,Enchanting:2};
  g.equipmentDecks={[rarity]:stock,Rare:['EQ103']};
  g.heroRuntimeStates={Rowan:{x:0,y:0,hp:10,actions:3}};
  g.tiles={'0,0':tool==='Forge'?{id:'L000',name:'Stonebrook',revealed:true,enemies:[]}:
   {id:'L088',name:'Ironhaven',revealed:true,enemies:[]}};
  g.lootDiscard=['LT015'];
  return g;
 };
 const g=ready([sentinel,resultId]),untouched=structuredClone(g);
 assert.equal(rules.craftState(g,'Rowan',id).error,undefined);
 assert.deepEqual(g,untouched);
 assert.equal(rules.craft(g,'Rowan',id).goldSpent,gold);
 assert.deepEqual(g.equipmentDecks,{[rarity]:[sentinel],Rare:['EQ103']});
 assert.deepEqual(g.inventory.Rowan,[card]);
 assert.deepEqual(g.lootDiscard,['LT015',...inputs.flatMap(([material,qty])=>Array(qty).fill(material))]);
 assert.equal(g.heroRuntimeStates.Rowan.actions,3);

 // An older campaign can already own the same card. Other physical copies
 // may be returned to available stock through ordinary salvage.
 const repeated=ready([resultId,sentinel,resultId]);
 repeated.inventory.Rowan.push(card);
 assert.equal(rules.craft(repeated,'Rowan',id).goldSpent,gold);
 assert.deepEqual(repeated.equipmentDecks[rarity],[sentinel,resultId]);
 assert.deepEqual(repeated.inventory.Rowan,[card,card]);
 const reloaded=JSON.parse(JSON.stringify(repeated));
 reloaded.inventory.Rowan.push(...untouched.inventory.Rowan);
 assert.equal(rules.craft(reloaded,'Rowan',id).goldSpent,gold);
 assert.deepEqual(reloaded.equipmentDecks[rarity],[sentinel]);
 assert.deepEqual(reloaded.inventory.Rowan,[card,card,card]);

 const empty=ready([]);
 empty.equipmentDecks.Rare.push(resultId);
 assert.match(rules.craftState(empty,'Rowan',id).error,/requires an available card/);
 unchangedAfterError(empty,()=>rules.craft(empty,'Rowan',id));
});

test('Ordinary Forge stock keeps legacy saves without a rarity deck and rejects an invalid explicit deck',()=>{
 const legacy=crafter(),broken=crafter();
 legacy.equipmentDecks={Rare:['EQ103']};
 assert.equal(rules.craft(legacy,'Rowan','CR001').resultName,'Iron Shortsword');
 assert.deepEqual(legacy.equipmentDecks,{Rare:['EQ103']});
 broken.equipmentDecks={Common:null};
 assert.equal(rules.craftState(broken,'Rowan','CR001').error,'The Common Equipment Deck is unavailable.');
 unchangedAfterError(broken,()=>rules.craft(broken,'Rowan','CR001'));
});

test('CR003 uses High Forge’s Blacksmithing discount at its operating Forge',()=>{
 const g=crafter('CR003');
 g.heroRuntimeStates={Rowan:{x:0,y:0,hp:10,actions:1}};
 g.tiles={'0,0':{id:'L089',name:'High Forge',revealed:true,enemies:[]}};
 g.equipmentDecks={Common:['EQ014']};
 const result=rules.craft(g,'Rowan','CR003');
 assert.equal(result.forgeDiscount,5);
 assert.equal(result.goldSpent,7);
 assert.equal(g.heroRuntimeStates.Rowan.actions,1);
 assert.deepEqual(g.equipmentDecks.Common,[]);
 assert.deepEqual(g.inventory.Rowan,[{id:'EQ014',key:'equipment:EQ014',kind:'equipment',qty:1}]);
});

test('Ordinary Workbench crafts enforce their required piles and preserve the authored starter loadout',()=>{
 for(const [id] of stockedWorkbenchRecipes){
  const g=crafter(id);
  g.heroRuntimeStates={Rowan:{x:0,y:0,hp:10,actions:0}};
  g.tiles={'0,0':{id:'L088',name:'Ironhaven',revealed:true,enemies:[]}};
  g.campaign.professionMastery3280={Blacksmithing:2,Artificing:2,Enchanting:2};
  if(['CR043','CR046','CR049','CR127'].includes(id))unchangedAfterError(g,()=>rules.craft(g,'Rowan',id));
  else assert.equal(rules.craft(g,'Rowan',id).error,undefined);
 }
 const salvage=require('../public/masterworks-salvage-1061.js');
 const prep=require('../public/masterworks-downtime-rules-1061.js');
 const g=crafter('CR043');
 g.heroRuntimeStates={Rowan:{hp:10,actions:3,x:0,y:0}};
 g.lootDeck=['LT049'];g.inventory.Rowan.find(item=>item.id==='LT049').qty=2;
 g.inventory.Rowan.push({id:'EQ082',key:'equipment:EQ082',kind:'equipment',qty:1});
 g.equipmentDecks={Common:['EQ082','EQ001']};g.equipped={Rowan:{Armor:'EQ082'}};
 const [available]=salvage.options(g,'Rowan');
 assert.equal(available.itemId,'EQ082');
 assert.equal(salvage.salvage(g,'Rowan',{itemRef:available.itemRef,token:prep.token(g)}).error,undefined);
 assert.deepEqual(g.equipmentDecks.Common,['EQ082','EQ001','EQ082']);
 assert.equal(rules.craft(g,'Rowan','CR043').error,undefined);
 assert.deepEqual(g.equipped,{Rowan:{Armor:'EQ082'}});
 assert.deepEqual(g.equipmentDecks.Common,['EQ001','EQ082']);
});

function woodenBucklerCrafter(){
 const g=crafter('CR007');
 g.actions=2;
 g.heroRuntimeStates={Rowan:{x:0,y:0,hp:10,actions:2}};
 g.tiles={'0,0':{id:'L000',name:'Stonebrook',revealed:true}};
 g.equipmentDecks={Common:['EQ001','EQ077','EQ078']};
 return g;
}

test('Wooden Buckler spends the printed ingredients and Gold and transfers one Common Equipment copy',()=>{
 const g=woodenBucklerCrafter();
 assert.deepEqual(g.inventory.Rowan.map(({id,qty})=>[id,qty]),[['LT041',2],['LT049',1]]);
 g.inventory.Rowan.find(item=>item.id==='LT049').qty=2;
 const before=structuredClone(g),preview=rules.craftState(g,'Rowan','CR007');
 assert.equal(preview.goldSpent,8);
 assert.deepEqual(g,before);

 const result=rules.craft(g,'Rowan','CR007');
 assert.equal(result.resultName,'Wooden Buckler');
 assert.equal(g.gold,before.gold-8);
 assert.equal(g.actions,2);
 assert.equal(g.heroRuntimeStates.Rowan.actions,2);
 assert.deepEqual(g.inventory.Rowan,[
  {key:'loot:LT049',kind:'loot',id:'LT049',qty:1},
  {key:'equipment:EQ077',kind:'equipment',id:'EQ077',qty:1},
 ]);
 assert.deepEqual(g.equipmentDecks.Common,['EQ001','EQ078']);
 assert.deepEqual(g.lootDiscard,['LT041','LT041','LT049']);
});

test('Wooden Buckler requires an actual Forge and available Equipment stock without spending on rejection',()=>{
 const buckler={key:'equipment:EQ077',kind:'equipment',id:'EQ077',qty:1};
 for(const [configure,error] of [
  [g=>{g.tiles['0,0']={id:'L002',name:'Dense Woods',revealed:true};},/Requires Forge/],
  [g=>{g.equipmentDecks.Common.splice(1,1);},/one available card in the Common Equipment Deck/],
  [g=>{g.inventory.Lyra=[buckler];},/already has the only printed Wooden Buckler/],
  [g=>{g.equipped={Lyra:{Shield:'EQ077'}};},/already has the only printed Wooden Buckler/],
  [g=>{g.campaign.partyStash1061={items:[{item:buckler}]};},/already has the only printed Wooden Buckler/],
 ]){
  const g=woodenBucklerCrafter();
  configure(g);
  assert.match(rules.craftState(g,'Rowan','CR007').error,error);
  unchangedAfterError(g,()=>{
   const result=rules.craft(g,'Rowan','CR007');
   assert.match(result.error,error);
   return result;
  });
 }
});

test('Militia Spear transfers the stocked Common card after spending one Iron Ore and two Pine Lumber',()=>{
 const g=crafter('CR009');
 g.heroRuntimeStates={Rowan:{x:0,y:0,hp:10,actions:2}};
 g.tiles={'0,0':{id:'L000',name:'Stonebrook',revealed:true}};
 g.equipmentDecks={Common:['EQ001']};
 unchangedAfterError(g,()=>rules.craft(g,'Rowan','CR009'));
 g.equipmentDecks.Common.push('EQ111');

 const gold=g.gold,result=rules.craft(g,'Rowan','CR009');
 assert.equal(result.resultName,'Militia Spear');
 assert.equal(g.gold,gold-8);
 assert.equal(g.heroRuntimeStates.Rowan.actions,2);
 assert.deepEqual(g.lootDiscard,['LT031','LT042','LT042']);
 assert.deepEqual(g.equipmentDecks.Common,['EQ001']);
 assert.deepEqual(g.inventory.Rowan,[{key:'equipment:EQ111',kind:'equipment',id:'EQ111',qty:1}]);
});

test('Craft failure for materials, Gold, unknown recipe, no Craft choice, or changed downtime never spends',()=>{
 for(const configure of [g=>{g.inventory.Rowan=[]},g=>{g.gold=9},g=>{delete g.campaign.downtimeActivities3252.Rowan},g=>{g.campaign.downtime=false},g=>{g.campaign.lastQuestOutcome.day++}]){
  const g=crafter();configure(g);unchangedAfterError(g,()=>rules.craft(g,'Rowan','CR001'));
 }
 const g=crafter();unchangedAfterError(g,()=>rules.craft(g,'Rowan','CR-UNKNOWN'));
 unchangedAfterError(g,()=>rules.craft(g,'Other','CR001'));
});

test('Craft preview is pure and profession mastery is the final authored tier unlock rule',()=>{
 const g=crafter('CR010');unchangedAfterError(g,()=>rules.craft(g,'Rowan','CR010'));
 g.campaign.professionMastery3280={Blacksmithing:2};
 assert.equal(g.campaign.craftingTiers,undefined);
 const before=structuredClone(g),preview=rules.craftState(g,'Rowan','CR010');assert.equal(preview.error,undefined);assert.deepEqual(g,before);
 assert.equal(rules.craft(g,'Rowan','CR010').error,undefined);
 assert.equal(g.inventory.Rowan.some(row=>row.id==='EQ004'),true);
});

test('Research reduces the next matching craft by up to 25 and consumes exactly one credit on success',()=>{
 const g=crafter('CR010');g.campaign.professionMastery3280={Blacksmithing:2};g.campaign.researchPrep3252.Rowan={Blacksmithing:1,Alchemy:1};
 g.gold=4;unchangedAfterError(g,()=>rules.craft(g,'Rowan','CR010'));
 assert.equal(g.campaign.researchPrep3252.Rowan.Blacksmithing,1);
 g.gold=5;const result=rules.craft(g,'Rowan','CR010');assert.equal(result.researchDiscount,25);assert.equal(result.goldSpent,5);assert.equal(g.gold,0);
 assert.equal(g.campaign.researchPrep3252.Rowan.Blacksmithing,0);assert.equal(g.campaign.researchPrep3252.Rowan.Alchemy,1);
 g.inventory.Rowan.push(...rules.recipe('CR010').materials.map(material=>({key:'loot:'+material.id,kind:'loot',id:material.id,qty:material.qty})));
 g.gold=29;unchangedAfterError(g,()=>rules.craft(g,'Rowan','CR010'));
 g.gold=30;assert.equal(rules.craft(g,'Rowan','CR010').goldSpent,30);assert.equal(g.gold,0);
});

test('Research can cover a low-cost craft without charging or consuming an unrelated profession credit',()=>{
 const g=crafter();g.gold=0;g.campaign.researchPrep3252.Rowan={Blacksmithing:1,Alchemy:1};
 const result=rules.craft(g,'Rowan','CR001');assert.equal(result.researchDiscount,10);assert.equal(result.goldSpent,0);
 assert.equal(g.campaign.researchPrep3252.Rowan.Blacksmithing,0);assert.equal(g.campaign.researchPrep3252.Rowan.Alchemy,1);
});

test('Crystal of Creation substitutes one missing Rare material and remains reusable under current recipe text',()=>{
 const g=crafter('CR069');g.campaign.professionMastery3280={Alchemy:2};g.inventory.Rowan=g.inventory.Rowan.filter(row=>row.id!=='LT067');
 g.lootDeck=['LT009'];
 unchangedAfterError(g,()=>rules.craft(g,'Rowan','CR069'));
 g.inventory.Rowan.push({key:'loot:LT159',kind:'loot',id:'LT159',qty:1});
 const result=rules.craft(g,'Rowan','CR069');assert.deepEqual(result.materialSubstitution,{id:'LT067',qty:1});assert.equal(result.consumeCrystal,false);
 assert.equal(g.inventory.Rowan.find(row=>row.id==='LT159').qty,1);assert.equal(g.inventory.Rowan.some(row=>row.id===rules.recipe('CR069').resultId),true);
});

test('Crystal cannot replace two missing units or a missing Common material',()=>{
 const g=crafter('CR071');g.campaign.professionMastery3280={Alchemy:4};g.inventory.Rowan=g.inventory.Rowan.filter(row=>row.id!=='LT067');
 g.inventory.Rowan.push({key:'loot:LT159',kind:'loot',id:'LT159',qty:1});unchangedAfterError(g,()=>rules.craft(g,'Rowan','CR071'));
 const common=crafter();common.inventory.Rowan=common.inventory.Rowan.filter(row=>row.id!=='LT031');common.inventory.Rowan.push({key:'loot:LT159',kind:'loot',id:'LT159',qty:1});unchangedAfterError(common,()=>rules.craft(common,'Rowan','CR001'));
});

test('Arcane Forge requires High Forge while standard legacy Downtime services remain available',()=>{
 const g=crafter('CR124');g.campaign.professionMastery3280={Enchanting:7};
 assert.match(rules.craftState(g,'Rowan','CR124').error,/Requires Arcane Forge/);
 g.heroRuntimeStates={Rowan:{x:0,y:0,hp:8}};
 g.tiles={'0,0':{id:'L000',name:'Stonebrook',revealed:true,enemies:[]}};
 g.campaign.facilityChanges={L000:{added:['Arcane Forge']}};g.campaign.questStatus={Q025:'Completed'};
 assert.match(rules.craftState(g,'Rowan','CR124').error,/Requires Arcane Forge/);
 const standard=crafter();standard.tiles={'0,0':{id:'L999',name:'Remote Outpost'}};assert.equal(rules.craft(standard,'Rowan','CR001').error,undefined);
});

test('L089 Arcane Forge opens during Downtime after Q025 and requires the Hero at the working site',()=>{
 const g=crafter('CR123');g.campaign.professionMastery3280={Blacksmithing:7};
 g.equipmentDecks={Epic:['EQ057']};
 const site={id:'L089',name:'High Forge',revealed:true,enemies:[]};
 g.tiles={'0,0':{id:'L088',name:'Ironhaven',revealed:true,enemies:[]},'1,0':site};
 const rowan={x:1,y:0,hp:8};g.heroRuntimeStates={Rowan:rowan};
 assert.match(rules.craftState(g,'Rowan','CR123').error,/Requires Arcane Forge/);
 g.campaign.questStatus={Q025:'Completed'};
 assert.equal(rules.craftState(g,'Rowan','CR123').goldSpent,205);
 rowan.x=0;assert.match(rules.craftState(g,'Rowan','CR123').error,/Requires Arcane Forge/);
 rowan.x=1;site.enemies.push({hp:1});assert.match(rules.craftState(g,'Rowan','CR123').error,/Requires Arcane Forge/);
 site.enemies=[];site.damaged=true;assert.match(rules.craftState(g,'Rowan','CR123').error,/Requires Arcane Forge/);
 delete site.damaged;g.campaign.facilityChanges={L089:{disabled:['Arcane Forge']}};
 assert.match(rules.craftState(g,'Rowan','CR123').error,/Requires Arcane Forge/);
});

function mountainHeartCrafter(recipeId='CR104',{earnEmber=false}={}){
 const g=crafter(recipeId);
 g.phase='Hero Phase';g.actions=3;g.heroRuntimeStates={Rowan:{x:0,y:0,hp:8}};
 g.tiles={'0,0':{id:'L124',name:'Mountain Heart Chamber',enemies:[]}};
 if(earnEmber){
  g.inventory.Rowan=g.inventory.Rowan.filter(item=>item.id!=='LT155');
  g.lootDeck=['LT155'];
 }
 if(recipeId==='CR104')g.equipmentDecks={Legendary:['EQ008','EQ027','EQ109','EQ119']};
 g.campaign={currentQuest:'Q036',activeEvent:'WE012',instanceId32537:'mountain-heart-forge',day:4,
  questStatus:{Q036:'Available'},history:[],professionMastery3280:{Enchanting:10,Blacksmithing:10},
  c3SavedFacilities:{L089:true},c34Quest:{id:'Q036',flags:{transformed:true,heartforgedDefeated:true},
   objectives:Object.fromEntries([0,1,2].map(index=>[`L124#${index}`,{loc:'L124',hp:0,max:2}]))}};
 assert.equal(rules.legendaryForgeUnlocked(g),false);
 const result=rewards.finishMountainHeart(g,'Harmonize',{id:'forge-unlock',actor:'Rowan'});
 assert.equal(result.error,undefined);
 assert.equal(result.receipt.source,'mountain-heart-choice');
 assert.equal(result.game.campaign.campaignEnded,true);
 assert.equal(rules.act(result.game,'Rowan','Craft').error,undefined);
 return result.game;
}

test('The 12 ordinary Legendary Forge Equipment recipes transfer their stocked Legendary card',()=>{
 const sheets=require('../audit/workbook-reference-v10.52.json').sheets;
 const legendaryIds=new Set(sheets.Equipment.filter(item=>item.Rarity==='Legendary').map(item=>item['Card ID']));
 const recipes=sheets['Crafting Recipes'].filter(row=>row['Required Tool']==='Legendary Forge'&&legendaryIds.has(row['Result ID']));
 assert.equal(recipes.length,12);
 const site={craftSite:'L089'};
 for(const row of recipes){
  const id=row['Recipe ID'],recipe=rules.recipe(id),resultId=row['Result ID'];
  const game=mountainHeartCrafter(id,{earnEmber:true});
  assert.equal(recipe.resultId,resultId,id);
  game.equipmentDecks={Legendary:[]};
  assert.match(rules.craftState(game,'Rowan',id,null,site.craftSite).error,/available card in the Legendary Equipment Deck/,id);
  unchangedAfterError(game,()=>rules.craft(game,'Rowan',id,site));
  const another=resultId==='EQ008'?'EQ120':'EQ008';
  game.equipmentDecks.Legendary=[another,resultId];
  const before=structuredClone(game);
  const payment=Math.max(0,row['Gold Cost']-(row.Profession==='Blacksmithing'?5:0));
  const result=rules.craft(game,'Rowan',id,site);
  assert.equal(result.error,undefined,id);
  assert.equal(result.goldSpent,payment,id);
  assert.equal(game.gold,before.gold-payment,id);
  assert.deepEqual(game.equipmentDecks.Legendary,[another],id);
  const ingredientIds=new Set(recipe.materials.map(item=>item.id));
  assert.deepEqual(game.inventory.Rowan,[...before.inventory.Rowan.filter(item=>!ingredientIds.has(item.id)),
   {key:`equipment:${resultId}`,kind:'equipment',id:resultId,qty:1}],id);
  assert.equal(game.actions,before.actions,id);
 }
});

function recordGoblinKingVictory(g){
 g.campaign.questStatus.Q012='Completed';
 g.campaign.q012Trophies1061={quest:'Q012',event:'WE004',instance:g.campaign.instanceId32537,day:2,source:'Q012-victory',
  items:{LT094:{status:'awarded',hero:'Rowan'},LT160:{status:'awarded',hero:'Rowan'}}};
}

test('Q036 victory unlocks a High Forge visit for all four Gold Ingot recipes at the exact printed cost',()=>{
 for(const [id,cost] of [['CR104',220],['CR187',120],['CR190',0],['CR195',0]]){
  const g=mountainHeartCrafter(id),recipe=rules.recipe(id);
  recordGoblinKingVictory(g);
  assert.equal(rules.legendaryForgeUnlocked(g),true);
  assert.equal(rules.availableTool(g,'Rowan','Legendary Forge'),null);
  assert.equal(rules.availableTool(g,'Rowan','Legendary Forge','L089')?.id,'L089');
  assert.equal(rules.availableTool(g,'Aldric','Legendary Forge','L089'),null);
  assert.match(rules.craftState(g,'Rowan',id).error,/Requires Legendary Forge/);
  const before=structuredClone(g);
  assert.equal(rules.craftState(g,'Rowan',id,null,'L089').goldSpent,cost);
  assert.deepEqual(g,before);
  const at='2026-12-04T00:00:00.000Z',result=rules.craft(g,'Rowan',id,{craftSite:'L089',now:at});
  assert.equal(result.goldSpent,cost);assert.equal(result.forgeDiscount,undefined);
  assert.equal(g.gold,before.gold-cost);assert.equal(g.actions,before.actions);
  assert.deepEqual(g.lootDiscard,recipe.materials.flatMap(({id,qty})=>Array(qty).fill(id)));
  assert.deepEqual(g.tiles,before.tiles);assert.deepEqual(g.heroRuntimeStates,before.heroRuntimeStates);
  if(id==='CR104'){
   assert.deepEqual(g.inventory.Rowan,[...before.inventory.Rowan.filter(item=>item.kind==='equipment'),
    {key:'equipment:EQ109',kind:'equipment',id:'EQ109',qty:1}]);
   assert.ok(before.equipmentDecks.Legendary.includes('EQ109'));
   assert.deepEqual(g.equipmentDecks.Legendary,before.equipmentDecks.Legendary.filter(id=>id!=='EQ109'));
  }
  else assert.deepEqual(g.craftedSpecials,[{recipeId:id,resultId:recipe.resultId,name:recipe.result,owner:'Rowan',at}]);
 }
});

test('CR109 spends the printed Ember, Dwarven Steel and Essence for one unique Relic of the First Forge',()=>{
 const g=mountainHeartCrafter('CR109',{earnEmber:true}),site={craftSite:'L089'},recipe=rules.recipe('CR109');
 g.equipmentDecks={Legendary:['EQ043']};
 const inputs=[['LT155',1],['LT100',2],['LT068',2]];
 assert.deepEqual([recipe.profession,recipe.tier,recipe.tool,recipe.actions,recipe.gold,recipe.resultId,recipe.result],
  ['Blacksmithing','V','Legendary Forge',10,0,'EQ028','Relic of the First Forge']);
 for(const [alter,reason] of [
  [game=>delete game.campaign.questRewardReceipts33622,/after completing Q036/],
  [game=>game.campaign.c3SavedFacilities.L089=false,/functioning High Forge/],
  [game=>game.campaign.professionMastery3280.Blacksmithing=9,/Blacksmithing Tier V/],
  [game=>game.inventory.Rowan=game.inventory.Rowan.filter(item=>item.id!=='LT155'),/Own LT155/],
  [game=>game.equipmentDecks['Legendary Artifact']=[],/one available card/],
  [game=>game.equipmentDecks['Legendary Artifact']=['EQ028','EQ028'],/stock is inconsistent/],
  [game=>game.inventory.Aldric=[{id:'EQ028',key:'equipment:EQ028',kind:'equipment',qty:1}],/only printed/],
 ]){
  const rejected=structuredClone(g);
  rejected.roomAuthority3300={};
  alter(rejected);
  assert.match(rules.craftState(rejected,'Rowan','CR109',null,'L089').error,reason);
  unchangedAfterError(rejected,()=>rules.craft(rejected,'Rowan','CR109',site));
 }
 assert.match(rules.craftState(g,'Rowan','CR109').error,/functioning High Forge/);
 const before=structuredClone(g);
 const result=rules.craft(g,'Rowan','CR109',{...site,now:'first-forge-receipt'});
 assert.deepEqual(result.materials.map(({id,qty})=>[id,qty]),inputs);
 assert.equal(result.goldSpent,0);
 assert.equal(g.gold,before.gold);assert.equal(g.actions,before.actions);
 assert.deepEqual(g.inventory.Rowan,[{id:'EQ028',key:'equipment:EQ028',kind:'equipment',qty:1}]);
 assert.deepEqual(g.lootDiscard,['LT155','LT100','LT100','LT068','LT068']);
 assert.deepEqual(g.equipmentDecks,before.equipmentDecks);
 assert.deepEqual(g.craftedSpecials,[{recipeId:'CR109',resultId:'EQ028',name:recipe.result,owner:'Rowan',at:'first-forge-receipt'}]);
 const reopened=JSON.parse(JSON.stringify(g));
 reopened.inventory.Rowan=before.inventory.Rowan;
 assert.match(rules.craftState(reopened,'Rowan','CR109',null,'L089').error,/already been crafted/);
 unchangedAfterError(reopened,()=>rules.craft(reopened,'Rowan','CR109',site));
});

test('CR118 uses the earned Legendary Forge and transfers one unique Night’s Whisper',()=>{
 const makeGame=()=>{
  const g=mountainHeartCrafter('CR118',{earnEmber:true});
  g.campaign.factionReputation3342={};
  g.equipmentDecks={Legendary:['EQ119']};
  g.gold=400;
  return g;
 };
 const site={craftSite:'L089'};
 const deckless=makeGame();
 const carried=makeGame();
 carried.equipped={Rowan:{Weapon:'EQ044'}};
 assert.match(rules.craftState(carried,'Rowan','CR118',null,site.craftSite).error,/only printed Night/);
 unchangedAfterError(carried,()=>rules.craft(carried,'Rowan','CR118',site));
 const recipe=rules.recipe('CR118');
 assert.deepEqual(recipe.materials.map(({id,qty})=>[id,qty]),[['LT066',1],['LT104',1],['LT155',1]]);
 for(const stocked of [false,true]){
  const g=stocked?makeGame():deckless;
  if(stocked)g.equipmentDecks['Legendary Artifact']=['EQ044','EQ052'];
  const noVisit=rules.craftState(g,'Rowan','CR118');
  assert.match(noVisit.error,/Requires Legendary Forge/);
  const result=rules.craft(g,'Rowan','CR118',{...site,now:'night-whisper-forge'});
  assert.equal(result.error,undefined);
  assert.deepEqual(g.inventory.Rowan,[{key:'equipment:EQ044',kind:'equipment',id:'EQ044',qty:1}]);
  assert.deepEqual(g.equipmentDecks,{Legendary:['EQ119'],...(stocked?{'Legendary Artifact':['EQ052']}:{})});
  assert.deepEqual([g.gold,g.actions],[130,3]);
  assert.deepEqual(g.lootDiscard,['LT066','LT104','LT155']);
  assert.deepEqual(g.craftedSpecials,[{recipeId:'CR118',resultId:'EQ044',name:recipe.result,owner:'Rowan',at:'night-whisper-forge'}]);
  assert.match(rules.equipmentResultStock(g,recipe).error,/already been crafted/);
 }
});

test('Worldsplitter at the earned Legendary Forge spends three Obsidian and the other printed ingredients',()=>{
 const g=mountainHeartCrafter('CR107');
 g.roomAuthority3300={};
 g.heroRuntimeStates.Rowan.actions=2;
 const forge={craftSite:'L089'};

 const noVictoryReceipt=structuredClone(g);
 delete noVictoryReceipt.campaign.questRewardReceipts33622;
 assert.match(rules.craftState(noVictoryReceipt,'Rowan','CR107',null,forge.craftSite).error,/after completing Q036/);
 unchangedAfterError(noVictoryReceipt,()=>rules.craft(noVictoryReceipt,'Rowan','CR107',forge));

 const twoObsidian=structuredClone(g);
 twoObsidian.inventory.Rowan.find(item=>item.id==='LT040').qty=2;
 assert.match(rules.craftState(twoObsidian,'Rowan','CR107',null,forge.craftSite).error,/Missing Obsidian Chunk: 2\/3/);
 unchangedAfterError(twoObsidian,()=>rules.craft(twoObsidian,'Rowan','CR107',forge));

 const before=structuredClone(g);
 const result=rules.craft(g,'Rowan','CR107',forge);
 assert.equal(result.error,undefined);
 assert.equal(result.resultName,'Worldsplitter');
 assert.equal(result.forgeDiscount,5);
 assert.equal(result.goldSpent,295);
 assert.equal(result.materialSubstitution,null);
 assert.equal(g.gold,before.gold-295);
 assert.deepEqual(g.lootDiscard,['LT100','LT100','LT040','LT040','LT040','LT155']);
 assert.deepEqual(g.inventory.Rowan,[{key:'equipment:EQ020',kind:'equipment',id:'EQ020',qty:1}]);
 assert.deepEqual(g.heroRuntimeStates,before.heroRuntimeStates);
 assert.deepEqual(g.tiles,before.tiles);
 unchangedAfterError(g,()=>rules.craft(g,'Rowan','CR107',forge));
});

test('CR104 refuses unavailable, duplicate or already-owned crowns without changing older saves',()=>{
 const copy={key:'equipment:EQ109',kind:'equipment',id:'EQ109',qty:1};
 for(const [change,error] of [
  [g=>delete g.equipmentDecks,/one available card/],
  [g=>g.equipmentDecks.Legendary=['EQ119'],/one available card/],
  [g=>g.equipmentDecks.Legendary.push('EQ109'),/stock is inconsistent/],
  [g=>g.equipmentDecks.Epic=['EQ109'],/stock is inconsistent/],
  [g=>g.equipmentDecks.Legendary=[copy],/stock is inconsistent/],
  [g=>g.inventory.Lyra=[copy],/party already has/],
  [g=>g.equipped={Lyra:{Accessory:['EQ109']}},/party already has/],
  [g=>g.campaign.partyStash1061={items:[{item:copy}]},/party already has/],
 ]){
  const g=mountainHeartCrafter();change(g);
  assert.match(rules.craftState(g,'Rowan','CR104',null,'L089').error,error);
  unchangedAfterError(g,()=>rules.craft(g,'Rowan','CR104',{craftSite:'L089'}));
 }
});

test('Legendary Forge uses canonical Q036 room proof and honors site restrictions or physical presence',()=>{
 const g=mountainHeartCrafter(),receipt=Object.values(g.campaign.questRewardReceipts33622)[0];
 const authoritative=structuredClone(g);authoritative.roomAuthority3300={};
 assert.equal(rules.legendaryForgeUnlocked(authoritative),true);
 for(const change of [
  game=>delete game.campaign.questRewardReceipts33622,
  game=>game.campaign.instanceId32537='different-campaign',
  game=>game.campaign.questRewardReceipts33622[receipt.key].event='WE011',
  game=>game.campaign.questRewardReceipts33622[receipt.key].source='compatibility-transition',
  game=>game.campaign.questRewardReceipts33622[receipt.key].mountainHeartChoice='unresolved',
 ]){
  const candidate=structuredClone(authoritative);change(candidate);
  assert.equal(rules.legendaryForgeUnlocked(candidate),false);
  unchangedAfterError(candidate,()=>rules.craft(candidate,'Rowan','CR104',{craftSite:'L089'}));
 }
 delete authoritative.campaign.questRewardReceipts33622;
 authoritative.campaign.legacyLegendaryForge1061=true;
 assert.equal(rules.legendaryForgeUnlocked(authoritative),true);
 delete g.campaign.questRewardReceipts33622;
 assert.equal(rules.legendaryForgeUnlocked(g),true);
 for(const [condition,possible] of [
  [game=>game.campaign.history=[],false],
  [game=>game.campaign.c3SavedFacilities.L089=false,false],
  [game=>game.campaign.serviceAccess={L089:false},false],
  [game=>game.campaign.facilityChanges={L089:{disabled:['Legendary Forge']}},false],
  [game=>game.campaign.downtime=false,false],
  [game=>game.tiles['1,0']={id:'L089',revealed:false,enemies:[]},false],
  [game=>game.tiles['1,0']={id:'L089',revealed:true,damaged:true,enemies:[]},false],
  [game=>game.tiles['1,0']={id:'L089',revealed:true,enemies:[{hp:1}]},false],
  [game=>game.tiles['1,0']={id:'L089',revealed:true,enemies:[]},true],
 ]){
  const candidate=structuredClone(g);condition(candidate);
  assert.equal(!!rules.availableTool(candidate,'Rowan','Legendary Forge','L089'),possible);
  if(!possible)unchangedAfterError(candidate,()=>rules.craft(candidate,'Rowan','CR104',{craftSite:'L089'}));
 }
 g.tiles['1,0']={id:'L089',revealed:true,enemies:[]};g.heroRuntimeStates.Rowan.x=1;
 assert.equal(rules.craftState(g,'Rowan','CR104').goldSpent,220);
 unchangedAfterError(g,()=>rules.craft(g,'Rowan','CR001',{craftSite:'L089'}));
 unchangedAfterError(g,()=>rules.craft(g,'Rowan','CR104',{craftSite:'L088'}));
});

test('High Forge honors other Legendary Forge recipes and keeps their existing custom providers',()=>{
 const g=mountainHeartCrafter('CR106');
 g.equipmentDecks={Legendary:['EQ008']};
 assert.equal(rules.craftState(g,'Rowan','CR106',null,'L089').goldSpent,295);
 const custom=crafter('CR106');custom.campaign.professionMastery3280={Blacksmithing:10};
 custom.equipmentDecks={Legendary:['EQ008']};
 custom.heroRuntimeStates={Rowan:{x:0,y:0,hp:8}};
 custom.tiles={'0,0':{id:'L000',name:'Stonebrook',facilities:['Legendary Forge']}};
 assert.equal(rules.craftState(custom,'Rowan','CR106').goldSpent,300);
 custom.tiles['0,0'].id='L089';
 assert.match(rules.craftState(custom,'Rowan','CR106').error,/after completing Q036/);
 const crown=mountainHeartCrafter('CR187');
 assert.match(rules.craftState(crown,'Rowan','CR187',null,'L089').error,/Complete Q012 by defeating E032/);
});

test('CR187 and CR190 require confirmed E032 victory and consume only their named trophy after reload',()=>{
 for(const [recipeId,trophy,otherTrophy,cost] of [['CR187','LT094','LT160',120],['CR190','LT160','LT094',0]]){
  const g=mountainHeartCrafter(recipeId),recipe=rules.recipe(recipeId);
  assert.match(recipe.unlock,/Complete Q012 by defeating E032 The Goblin King/);
  g.campaign.questStatus.Q012='Completed';
  g.campaign.defeatedEnemyNames=["Goblin Chieftain's Bodyguard"];
  const missingVictory=rules.craftState(g,'Rowan',recipeId,null,'L089');
  assert.match(missingVictory.error,/Complete Q012 by defeating E032/);
  unchangedAfterError(g,()=>rules.craft(g,'Rowan',recipeId,{craftSite:'L089'}));
  recordGoblinKingVictory(g);
  const otherCampaign=structuredClone(g);
  otherCampaign.campaign.q012Trophies1061.instance='unrelated-room';
  unchangedAfterError(otherCampaign,()=>rules.craft(otherCampaign,'Rowan',recipeId,{craftSite:'L089'}));
  g.inventory.Rowan.push({key:'loot:'+otherTrophy,kind:'loot',id:otherTrophy,qty:1});
  g.lootDeck=['LT032'];
  const before=JSON.parse(JSON.stringify(g));
  const result=rules.craft(g,'Rowan',recipeId,{craftSite:'L089'});
  assert.equal(result.goldSpent,cost);assert.equal(g.gold,before.gold-cost);assert.equal(g.actions,before.actions);
  assert.deepEqual(g.lootDeck,before.lootDeck);
  assert.deepEqual(g.inventory.Rowan,[{key:'loot:'+otherTrophy,kind:'loot',id:otherTrophy,qty:1}]);
  assert.deepEqual(g.lootDiscard,recipe.materials.map(({id})=>id));
  assert.equal(g.lootDiscard.filter(id=>id===trophy).length,1);
  assert.deepEqual(g.campaign.q012Trophies1061,before.campaign.q012Trophies1061);
  const reloaded=JSON.parse(JSON.stringify(g));
  assert.equal(reloaded.craftedSpecials.length,1);
  assert.equal(reloaded.craftedSpecials[0].name,recipe.result);
  unchangedAfterError(reloaded,()=>rules.craft(reloaded,'Rowan',recipeId,{craftSite:'L089'}));
 }
});

test('Crystal of Creation cannot stand in for the Unique Crown Fragment in CR187 or CR200',()=>{
 for(const id of ['CR187','CR200']){
  const g=mountainHeartCrafter(id);
  recordGoblinKingVictory(g);
  for(const quest of ['Q001','Q002','Q004','Q005','Q007','Q008','Q010','Q011','Q012'])g.campaign.questStatus[quest]='Completed';
  const fragment=g.inventory.Rowan.find(item=>item.id==='LT094');
  g.inventory.Rowan=g.inventory.Rowan.filter(item=>item!==fragment);
  g.inventory.Rowan.push({key:'loot:LT159',kind:'loot',id:'LT159',qty:1});
  assert.match(rules.craftState(g,'Rowan',id,null,'L089').error,/Missing Chieftain's Crown Fragment/);
  unchangedAfterError(g,()=>rules.craft(g,'Rowan',id,{craftSite:'L089'}));
  g.inventory.Rowan.push(fragment);
  const result=rules.craft(g,'Rowan',id,{craftSite:'L089'});
  assert.equal(result.materialSubstitution,null);
  assert.deepEqual(g.inventory.Rowan,[{key:'loot:LT159',kind:'loot',id:'LT159',qty:1}]);
 }
});

test('CR200 spends the Party Writ and shared Crown Fragment after all main quests',()=>{
 const g=mountainHeartCrafter('CR200');
 recordGoblinKingVictory(g);
 for(const quest of ['Q001','Q002','Q004','Q005','Q007','Q008','Q010','Q011','Q012'])g.campaign.questStatus[quest]='Completed';
 const carried=(id)=>({key:'loot:'+id,kind:'loot',id,qty:1});
 g.inventory.Rowan=g.inventory.Rowan.filter(item=>item.id!=='LT135');
 g.inventory.Rowan.push(carried('LT098'),carried('LT159'));
 g.partyQuestItems=['LT134','LT135'];
 const preview=game=>rules.craftState(game,'Rowan','CR200',null,'L089');
 const craft=(game,recipe='CR200')=>rules.craft(game,'Rowan',recipe,{craftSite:'L089'});

 const missingQuest=structuredClone(g);delete missingQuest.campaign.questStatus.Q011;
 assert.match(preview(missingQuest).error,/Complete all Main Quests/);
 for(const [id,name] of [['LT135',"Hero's Writ"],['LT093',"War Chief's Signet"]]){
  const missing=structuredClone(g);
  missing.partyQuestItems=missing.partyQuestItems.filter(item=>item!==id);
  missing.inventory.Rowan=missing.inventory.Rowan.filter(item=>item.id!==id);
  assert.ok(preview(missing).error.includes(`Missing ${name}`));
  unchangedAfterError(missing,()=>craft(missing));
 }

 const crown=structuredClone(g);
 assert.equal(craft(crown,'CR187').resultName,'Restored Chieftain Crown');
 assert.match(preview(crown).error,/Missing Chieftain's Crown Fragment/);
 assert.deepEqual(crown.partyQuestItems,g.partyQuestItems);

 const result=craft(g);
 assert.equal(result.resultName,'Goblin Uprising Commemorative Relic');
 assert.equal(result.goldSpent,0);assert.equal(result.materialSubstitution,null);
 assert.deepEqual(g.partyQuestItems,['LT134']);
 assert.deepEqual(g.inventory.Rowan,[carried('LT098'),carried('LT159')]);
 assert.deepEqual(g.lootDiscard,['LT093','LT094','LT070']);
 assert.match(rules.craftState(g,'Rowan','CR187',null,'L089').error,/Missing Chieftain's Crown Fragment/);
});

test('Arcane Forge upgrades preserve all six printed Equipment ingredients',()=>{
 const expected={CR092:'EQ087',CR114:'EQ038',CR116:'EQ040',CR119:'EQ047',CR123:'EQ054',CR124:'EQ054'};
 for(const [id,input] of Object.entries(expected)){
  const recipe=rules.recipe(id);
  assert.equal(recipe.tool,'Arcane Forge',id);
  assert.deepEqual(recipe.materials.filter(material=>material.id.startsWith('EQ')).map(material=>[material.id,material.qty]),[[input,1]],id);
 }
});

test('All 18 Arcane Forge recipes transfer exactly one stocked Epic card',()=>{
 const sheets=require('../audit/workbook-reference-v10.52.json').sheets;
 const printed=sheets['Crafting Recipes'].filter(row=>row['Required Tool']==='Arcane Forge');
 const recipes=rules.listRecipes().filter(row=>row.tool==='Arcane Forge');
 assert.equal(printed.length,18);
 assert.deepEqual(recipes.map(row=>row.id),printed.map(row=>row['Recipe ID']));
 for(const [index,recipe] of recipes.entries()){
  const row=printed[index],resultId=recipe.resultId;
  assert.equal(resultId,row['Result ID'],recipe.id);
  assert.equal(sheets.Equipment.find(item=>item['Card ID']===resultId)?.Rarity,'Epic',recipe.id);
  const g=highForgeCrafter(recipe.id);
  g.campaign.questStatus={Q025:'Completed'};
  g.campaign.professionMastery3280.Enchanting=7;
  g.equipmentDecks={Epic:[]};
  assert.match(rules.craftState(g,'Rowan',recipe.id).error,/available card in the Epic Equipment Deck/,recipe.id);
  unchangedAfterError(g,()=>rules.craft(g,'Rowan',recipe.id));
  g.equipmentDecks.Epic=[resultId,resultId];
  assert.match(rules.craftState(g,'Rowan',recipe.id).error,/stock is inconsistent/,recipe.id);
  unchangedAfterError(g,()=>rules.craft(g,'Rowan',recipe.id));
  g.equipmentDecks.Epic=[resultId];
  const expectedGold=row['Gold Cost']-(row.Profession==='Blacksmithing'?5:0);
  const result=rules.craft(g,'Rowan',recipe.id);
  assert.equal(result.error,undefined,recipe.id);
  assert.equal(result.goldSpent,expectedGold,recipe.id);
  assert.equal(g.gold,1000-expectedGold,recipe.id);
  assert.deepEqual(g.inventory.Rowan,[{key:`equipment:${resultId}`,kind:'equipment',id:resultId,qty:1}],recipe.id);
  assert.deepEqual(g.equipmentDecks.Epic,[],recipe.id);
  assert.deepEqual(g.lootDiscard,recipe.materials.filter(item=>item.id.startsWith('LT')).flatMap(({id,qty})=>Array(qty).fill(id)),recipe.id);
  assert.equal(g.heroRuntimeStates.Rowan.actions,2,recipe.id);
 }
});

test('Mana Crystal adds one physical copy to old ordinary stock and does not refill spent or sealed decks',()=>{
 const marker='manaCrystalStock1061';
 function saved(){
  const g=game();g.lootDeck=['LT067'];g.lootDiscard=['LT062'];
  for(const stock of rules.expandedStockMarkers)if(stock!==marker)g.campaign[stock]=99;
  return g;
 }
 const g=saved();rules.migrateExpandedMaterialStock(g);
 assert.deepEqual(g.lootDeck,['LT067','LT062']);assert.deepEqual(g.lootDiscard,['LT062']);
 assert.equal(g.campaign[marker],2);
 const reloaded=JSON.parse(JSON.stringify(g));
 reloaded.lootDeck.pop();reloaded.lootDiscard.push('LT062');
 const spent=structuredClone(reloaded);rules.migrateExpandedMaterialStock(reloaded);assert.deepEqual(reloaded,spent);
 const sealed=saved();sealed.sealedLootDeck=true;
 const before=structuredClone(sealed);rules.migrateExpandedMaterialStock(sealed);assert.deepEqual(sealed,before);
 const alreadyTwo=saved();alreadyTwo.inventory.Rowan=[{kind:'loot',id:'LT062',qty:1}];
 rules.migrateExpandedMaterialStock(alreadyTwo);assert.deepEqual(alreadyTwo.lootDeck,['LT067']);
});

test('Ironspine Rich Ore Seam at Severity 7 can award the one available Aether Bloom',()=>{
 const pending={card:encounterDeck.catalog({}).find(card=>card.id==='EN049'),hero:'Rowan',
  origin:{x:0,y:0},severity:7,encounterSerial33621:1};
 const g={...game(),partyHeroes:['Rowan'],round:2,phase:'Hero Phase',activeHero:'Rowan',
  heroRuntimeStates:{Rowan:{x:0,y:0,hp:10,actions:1}},lootDeck:['LT067','LT062','LT062'],
  tiles:{'0,0':{id:'L095',name:'Outer Mine',terrain:'Mine',type:'Mine',revealed:true,enemies:[]}}};
 Object.assign(g.campaign,{currentQuest:'Q025',activeEvent:'WE009',downtime:false});
 const reward=encounter.resolve(g,pending,{'ore-reward':'material'});
 assert.deepEqual(reward.game.inventory.Rowan,[{key:'loot:LT067',kind:'loot',id:'LT067',qty:1}]);
 assert.deepEqual(reward.game.lootDeck,['LT062','LT062']);
 assert.equal(reward.game.gold,g.gold);
 assert.match(encounter.resolve(reward.game,pending,{'ore-reward':'material'}).error,/already resolved/);
});

test('Wand of Time retains the Crystal used for Bloom and transfers the sole Epic result',()=>{
 const g=mountainHeartCrafter('CR091');
 g.roomAuthority3300={};g.campaign.questStatus.Q025='Completed';
 const instance=g.campaign.instanceId32537,key=`${instance}|WE009|Q025|1|Completed`;
 g.campaign.questRewardReceipts33622[key]={key,quest:'Q025',event:'WE009',instance,day:1};
 g.inventory.Rowan.find(item=>item.id==='LT067').qty=1;
 g.inventory.Rowan.push({key:'loot:LT159',kind:'loot',id:'LT159',qty:1});
 g.equipmentDecks={Epic:['EQ074','EQ066']};
 const site={craftSite:'L089'},before=structuredClone(g),result=rules.craft(g,'Rowan','CR091',site);
 assert.equal(result.goldSpent,165);
 assert.deepEqual(result.materialSubstitution,{id:'LT067',qty:1});assert.equal(result.consumeCrystal,false);
 assert.deepEqual(g.lootDiscard,['LT067','LT062','LT062','LT069','LT069']);
 assert.deepEqual(g.inventory.Rowan,[{key:'loot:LT159',kind:'loot',id:'LT159',qty:1},{key:'equipment:EQ074',kind:'equipment',id:'EQ074',qty:1}]);
 assert.deepEqual(g.equipmentDecks.Epic,['EQ066']);
 assert.equal(g.gold,before.gold-165);
 assert.deepEqual(g.heroRuntimeStates,before.heroRuntimeStates);
});

test('Starfall Staff requires two real Mana Crystals because it spends the Crystal of Creation',()=>{
 const g=mountainHeartCrafter('CR099');
 g.equipmentDecks={Legendary:['EQ120','EQ119']};
 g.inventory.Rowan.push({key:'loot:LT155',kind:'loot',id:'LT155',qty:1});
 const mana=g.inventory.Rowan.find(item=>item.id==='LT062'),site={craftSite:'L089'};
 const quote=()=>rules.craftState(g,'Rowan','CR099',null,'L089');
 const craft=()=>rules.craft(g,'Rowan','CR099',site);
 mana.qty=1;
 assert.match(quote().error,/Missing Mana Crystal: 1\/2/);unchangedAfterError(g,craft);
 mana.qty=2;
 assert.equal(quote().materialSubstitution,null);
 const before=structuredClone(g),result=craft();
 assert.equal(result.goldSpent,275);assert.equal(result.materialSubstitution,null);
 assert.deepEqual(g.lootDiscard,['LT062','LT062','LT103','LT105','LT159']);
 assert.deepEqual(g.inventory.Rowan,[{key:'loot:LT155',kind:'loot',id:'LT155',qty:1},{key:'equipment:EQ120',kind:'equipment',id:'EQ120',qty:1}]);
 assert.deepEqual(g.equipmentDecks.Legendary,['EQ119']);
 assert.equal(g.gold,before.gold-275);
 assert.deepEqual(g.heroRuntimeStates,before.heroRuntimeStates);
 const focus=mountainHeartCrafter('CR197');
 focus.inventory.Rowan.push({key:'loot:LT155',kind:'loot',id:'LT155',qty:1});
 focus.inventory.Rowan.find(item=>item.id==='LT062').qty=1;
 assert.match(rules.craftState(focus,'Rowan','CR197',null,'L089').error,/Missing Mana Crystal: 1\/2/);
});

test('CR129 visits only a functioning, unlocked Arcane Forge and transfers its sole stocked Staff',()=>{
 const g=mountainHeartCrafter('CR129'),site={craftSite:'L089'};
 g.roomAuthority3300={};g.equipmentDecks={Epic:['EQ066','EQ033']};
 g.inventory.Rowan.find(item=>item.id==='LT045').qty=1;
 g.inventory.Rowan.push({key:'loot:LT159',kind:'loot',id:'LT159',qty:1});
 const craft=game=>rules.craft(game,'Rowan','CR129',site);
 const quote=(game,location='L089')=>rules.craftState(game,'Rowan','CR129',null,location);
 assert.equal(rules.availableTool(g,'Rowan','Legendary Forge','L089')?.id,'L089');
 unchangedAfterError(g,()=>craft(g));
 g.campaign.questStatus.Q025='Completed';
 unchangedAfterError(g,()=>craft(g));
 const instance=g.campaign.instanceId32537,key=`${instance}|WE009|Q025|1|Completed`;
 g.campaign.questRewardReceipts33622[key]={key,quest:'Q025',event:'WE009',instance,day:1};
 const ordinaryDowntime=structuredClone(g);
 ordinaryDowntime.campaign.campaignEnded=false;ordinaryDowntime.campaign.questStatus.Q036='Available';
 assert.equal(rules.availableTool(ordinaryDowntime,'Rowan','Arcane Forge','L089')?.id,'L089');
 assert.equal(rules.availableTool(ordinaryDowntime,'Rowan','Legendary Forge','L089'),null);
 assert.match(quote(g,null).error,/Requires Arcane Forge/);
 assert.match(quote(g,'L107').error,/Choose a valid crafting site/);
 const conditions=[
  [game=>game.campaign.c3CampaignVictory=false,/Requires Arcane Forge/],
  [game=>game.campaign.c3SavedFacilities.L089=false,/Requires Arcane Forge/],
  [game=>game.campaign.facilityChanges={L089:{disabled:['Arcane Forge']}},/Requires Arcane Forge/],
  [game=>game.tiles['1,0']={id:'L089',revealed:true,enemies:[{hp:1}]},/Requires Arcane Forge/],
  [game=>game.campaign.downtime=false,/Craft during Campaign Downtime/],
  [game=>game.inventory.Rowan=game.inventory.Rowan.filter(item=>item.id!=='LT159'),/Missing Ancient Bark: 1\/2/],
  [game=>game.inventory.Rowan=game.inventory.Rowan.filter(item=>item.id!=='LT067'),/Missing Aether Bloom: 0\/1/],
  [game=>game.equipmentDecks.Epic=['EQ033'],/one available card/],
  [game=>game.equipmentDecks.Epic.push('EQ066'),/stock is inconsistent/],
  [game=>game.inventory.Lyra=[{id:'EQ066',kind:'equipment',qty:1}],/party already has/],
 ];
 for(const [change,error] of conditions){
  const trial=structuredClone(g);change(trial);
  assert.match(quote(trial).error,error);unchangedAfterError(trial,()=>craft(trial));
 }
 const fullyStocked=structuredClone(g);
 fullyStocked.inventory.Rowan.find(item=>item.id==='LT045').qty=2;
 const direct=craft(fullyStocked);
 assert.equal(direct.materialSubstitution,null);
 assert.equal(direct.goldSpent,155);
 assert.deepEqual(fullyStocked.lootDiscard,['LT045','LT045','LT101','LT067']);
 assert.deepEqual(fullyStocked.inventory.Rowan.map(item=>item.id),['LT159','EQ066']);
 const before=structuredClone(g),result=craft(g);
 assert.equal(result.goldSpent,155);assert.equal(result.consumeCrystal,false);
 assert.deepEqual(result.materialSubstitution,{id:'LT045',qty:1});
 assert.deepEqual(g.lootDiscard,['LT045','LT101','LT067']);
 assert.deepEqual(g.equipmentDecks.Epic,['EQ033']);
 assert.equal(rules.ingredientQuantity(g,'Rowan','LT159','CR129'),1);
 assert.equal(g.inventory.Rowan.filter(item=>item.id==='EQ066').length,1);
 assert.deepEqual(g.tiles,before.tiles);assert.deepEqual(g.heroRuntimeStates,before.heroRuntimeStates);
 const reload=JSON.parse(JSON.stringify(g));
 unchangedAfterError(reload,()=>craft(reload));
});

test('Spirit Essence and Blessed Silver each preserve the original copy while adding their authorized stock increase',()=>{
 const item=(id,qty=1)=>({key:`loot:${id}`,kind:'loot',id,qty});
 function saved(){
  const g=game();
  g.lootDeck=['LT004'];g.inventory.Rowan=[item('LT068')];g.lootDiscard=['LT070'];
  return g;
 }
 const g=saved();rules.migrateExpandedMaterialStock(g);
 assert.equal(g.campaign.spiritEssenceStock1061,2);
 assert.equal(g.campaign.blessedSilverStock1061,3);
 assert.deepEqual(g.lootDeck.filter(id=>['LT068','LT070'].includes(id)),['LT068','LT070','LT070']);
 assert.deepEqual(g.inventory.Rowan,[item('LT068')]);assert.deepEqual(g.lootDiscard,['LT070']);
 const savedAgain=JSON.parse(JSON.stringify(g));
 savedAgain.lootDeck=savedAgain.lootDeck.filter(id=>!['LT068','LT070'].includes(id));
 savedAgain.lootDiscard.push('LT068','LT070','LT070');
 const spent=structuredClone(savedAgain);rules.migrateExpandedMaterialStock(savedAgain);assert.deepEqual(savedAgain,spent);
 const overstock=saved();overstock.inventory.Rowan=[item('LT068',5)];
 overstock.campaign.partyStash1061={items:[{item:item('LT070',4)}]};
 rules.migrateExpandedMaterialStock(overstock);
 assert.deepEqual(overstock.lootDeck.filter(id=>['LT068','LT070'].includes(id)),[]);
 assert.deepEqual(overstock.inventory.Rowan,[item('LT068',5)]);
 assert.deepEqual(overstock.campaign.partyStash1061.items,[{item:item('LT070',4)}]);
 const fixed=saved();fixed.fixedLootDeck=true;
 const before=structuredClone(fixed);rules.migrateExpandedMaterialStock(fixed);assert.deepEqual(fixed,before);
});

test('The four direct recipe supplies migrate only their authorized increase and never refill fresh or exhausted stock',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../public/index.html'),'utf8');
 const printed=JSON.parse(html.match(/^const LOOT_CARDS=(\[.*?\]);$/m)[1]);
 const materials=[
  ['LT045','ancientBarkStock1061',1,2],['LT067','aetherBloomStock1061',1,2],
  ['LT070','blessedSilverStock1061',2,3],['LT086','wargHideStock1061',1,2],
 ];
 const count=(state,id)=>state.lootDeck.filter(row=>row===id).length;
 for(const [id,marker,previous,copies] of materials){
  assert.equal(printed.find(row=>row.id===id).copies,copies);
  assert.ok(rules.expandedStockMarkers.includes(marker));
  const previousSave=()=>({
   ...game(),lootDeck:['LT004'],
   inventory:{Rowan:[],Lyra:[{key:'loot:'+id,id,kind:'loot',qty:1}]},
   lootDiscard:Array(previous-1).fill(id),
  });
  for(const marked of [false,true]){
   const g=previousSave();
   if(marked)g.campaign[marker]=previous;
   const carried=structuredClone(g.inventory),discard=structuredClone(g.lootDiscard);
   rules.migrateExpandedMaterialStock(g);
   assert.equal(count(g,id),1,id);
   assert.equal(g.campaign[marker],copies,id);
   assert.deepEqual(g.inventory,carried);
   assert.deepEqual(g.lootDiscard,discard);
   const restored=JSON.parse(JSON.stringify(g));
   restored.lootDeck=restored.lootDeck.filter(row=>row!==id);
   restored.lootDiscard.push(id);
   const spent=structuredClone(restored);
   rules.migrateExpandedMaterialStock(restored);
   assert.deepEqual(restored,spent);
  }
  const fresh={...game(),lootDeck:Array(copies).fill(id)};
  fresh.campaign[marker]=copies;
  rules.migrateExpandedMaterialStock(fresh);
  assert.equal(count(fresh,id),copies,id);
  for(const mode of ['fixedLootDeck','sealedLootDeck','scriptedLootDeck']){
   const protectedSave={...previousSave(),[mode]:true};
   const before=structuredClone(protectedSave);
   rules.migrateExpandedMaterialStock(protectedSave);
   assert.deepEqual(protectedSave,before);
  }
 }
});

test('Stamina Draught requires both physical Aether Blooms when the party has no Crystal',()=>{
 const g=crafter('CR071');
 g.campaign.professionMastery3280={Alchemy:4};
 g.lootDeck=['LT011'];
 const bloom=g.inventory.Rowan.find(item=>item.id==='LT067');
 bloom.qty=1;
 assert.match(rules.craftState(g,'Rowan','CR071').error,/Missing Aether Bloom: 1\/2/);
 unchangedAfterError(g,()=>rules.craft(g,'Rowan','CR071'));
 bloom.qty=2;
 assert.equal(rules.craftState(g,'Rowan','CR071').materialSubstitution,null);
 const result=rules.craft(g,'Rowan','CR071');
 assert.equal(result.goldSpent,35);
 assert.deepEqual(g.lootDiscard,['LT067','LT067','LT058','LT062']);
 assert.deepEqual(g.lootDeck,[]);
 assert.deepEqual(g.inventory.Rowan,[{key:'loot:LT011',kind:'loot',id:'LT011',qty:1}]);
});

test('Ashen Wardblade takes the one Legendary card, both Rare pairs and the exact price',()=>{
 const g=mountainHeartCrafter('CR098'),site={craftSite:'L089'};
 const ember={key:'loot:LT155',kind:'loot',id:'LT155',qty:1};
 const crystal={key:'loot:LT159',kind:'loot',id:'LT159',qty:1};
 const expected=[['LT070',2],['LT095',1],['LT068',2],['LT100',1]];
 assert.deepEqual(rules.recipe('CR098').materials.map(({id,qty})=>[id,qty]),expected);
 g.equipmentDecks={Legendary:['EQ119','EQ109']};
 const craft=game=>rules.craft(game,'Rowan','CR098',site);
 assert.match(rules.craftState(g,'Rowan','CR098',null,'L089').error,/Own LT155/);
 unchangedAfterError(g,()=>craft(g));
 g.inventory.Rowan.push(ember,crystal);
 const empty=structuredClone(g);empty.equipmentDecks.Legendary=['EQ109'];
 assert.match(rules.craftState(empty,'Rowan','CR098',null,'L089').error,/one available card/);
 unchangedAfterError(empty,()=>craft(empty));
 const before=structuredClone(g),result=craft(g);
 assert.equal(result.goldSpent,250);assert.equal(result.materialSubstitution,null);
 assert.deepEqual(result.materials.map(({id,qty})=>[id,qty]),expected);
 assert.deepEqual(g.lootDiscard,expected.flatMap(([id,qty])=>Array(qty).fill(id)));
 assert.deepEqual(g.equipmentDecks.Legendary,['EQ109']);
 assert.deepEqual(g.inventory.Rowan,[ember,crystal,{key:'equipment:EQ119',kind:'equipment',id:'EQ119',qty:1}]);
 assert.deepEqual(g.heroRuntimeStates,before.heroRuntimeStates);
 assert.deepEqual(g.tiles,before.tiles);assert.equal(g.gold,before.gold-250);
 const reloaded=JSON.parse(JSON.stringify(g));unchangedAfterError(reloaded,()=>craft(reloaded));
});

test('Heaven’s Judgment needs all four physical Rare inputs beside one legal substitution',()=>{
 const g=mountainHeartCrafter('CR126');
 const recipe=rules.recipe('CR126');
 const quote=()=>rules.craftState(g,'Rowan','CR126',null,'L089');
 assert.deepEqual(recipe.materials.map(({id,qty})=>[id,qty]),[['LT070',3],['LT068',2],['LT155',1]]);
 const silver=g.inventory.Rowan.find(item=>item.id==='LT070'),spirit=g.inventory.Rowan.find(item=>item.id==='LT068');
 silver.qty=2;
 assert.match(quote().error,/Missing Blessed Silver: 2\/3/);
 g.inventory.Rowan.push({key:'loot:LT159',kind:'loot',id:'LT159',qty:1});
 assert.deepEqual(quote().materialSubstitution,{id:'LT070',qty:1});
 assert.equal(quote().goldSpent,280);
 silver.qty=1;assert.match(quote().error,/Missing Blessed Silver: 1\/2/);
 silver.qty=2;spirit.qty=1;assert.match(quote().error,/Missing Spirit Essence: 1\/2/);
 silver.qty=3;spirit.qty=2;
 assert.equal(quote().materialSubstitution,null);
 assert.equal(quote().consumeCrystal,false);
 const paid=rules.craft(g,'Rowan','CR126',{craftSite:'L089'});
 assert.equal(paid.goldSpent,280);
 assert.equal(g.lootDiscard.filter(id=>id==='LT070').length,3);
 assert.equal(g.inventory.Rowan.some(row=>row.id==='LT159'),true);
});

test('Downtime respects a closed crafting service until the campaign restores it',()=>{
 const g=crafter();
 g.tiles={'0,0':{id:'L000',name:'Stonebrook'}};
 g.campaign.facilityChanges={L000:{disabled:['Forge']}};
 assert.equal(rules.craftState(g,'Rowan','CR001').error,'Requires Forge');
 unchangedAfterError(g,()=>rules.craft(g,'Rowan','CR001'));

 g.campaign.facilityChanges.L000.disabled=[];
 g.campaign.serviceAccess={L000:false};
 unchangedAfterError(g,()=>rules.craft(g,'Rowan','CR001'));
 g.campaign.serviceAccess.L000=true;
 g.tiles['0,0'].craftingPermitted=false;
 unchangedAfterError(g,()=>rules.craft(g,'Rowan','CR001'));
 g.tiles['0,0'].craftingPermitted=true;
 assert.equal(rules.craft(g,'Rowan','CR001').resultName,'Iron Shortsword');
});

test('Revealed-location unlocks create explicit party Quest Item results',()=>{
 const quest=crafter('CR168');quest.campaign.professionMastery3280={Alchemy:4};quest.tiles={'1,0':{id:'L019',name:'Goblin War Camp',revealed:true}};
 assert.equal(rules.craft(quest,'Rowan','CR168').error,undefined);assert.deepEqual(quest.partyQuestItems,['CRAFT:CR168:Sabotage Charges']);
});

for(const {recipeId,questItemId,siteId,siteName,cost} of [
 {recipeId:'CR157',questItemId:'LT126',siteId:'L017',siteName:'Fallen Watchtower',cost:40},
 {recipeId:'CR172',questItemId:'LT120',siteId:'L032',siteName:'Ancient Crypt',cost:50},
]){
 test(`${recipeId} restores one physical ${questItemId} in canonical or legacy custody`,()=>{
  const g=crafter(recipeId),recipe=rules.recipe(recipeId);
  const site={id:siteId,name:siteName,revealed:true};
  g.tiles={'0,0':{id:'L000',name:'Stonebrook',revealed:true},'1,0':site};
  g.heroRuntimeStates={Rowan:{x:1,y:0,hp:10,actions:3}};
  g.campaign.professionMastery3280={Enchanting:4};
  g.campaign.questStatus={Q003:'Completed'};
  g.partyQuestItems=['LT118','LT119'];
  g.lootDeck=['LT031'];
  g.lootDiscard=['LT034'];
  const crystal={key:'loot:LT159',kind:'loot',id:'LT159',qty:1};
  const originalIndex=g.inventory.Rowan.findIndex(row=>row.id===questItemId);
  const [original]=g.inventory.Rowan.splice(originalIndex,1);
  g.inventory.Rowan.push(crystal);

  assert.match(rules.craftState(g,'Rowan',recipeId).error,/^Missing .+: 0\/1\.$/);
  unchangedAfterError(g,()=>rules.craft(g,'Rowan',recipeId));

  const legacy=structuredClone(g);
  legacy.inventory.Rowan.push(original);
  g.partyQuestItems.splice(1,0,questItemId);
  g.heroRuntimeStates.Rowan.x=0;
  unchangedAfterError(g,()=>rules.craft(g,'Rowan',recipeId));
  g.heroRuntimeStates.Rowan.x=1;
  if(recipeId==='CR157'){
   g.campaign.questStatus.Q003='Failed';
   assert.match(rules.craftState(g,'Rowan',recipeId).error,/Q003 active or completed/);
   unchangedAfterError(g,()=>rules.craft(g,'Rowan',recipeId));
   g.campaign.questStatus.Q003='Completed';
  }else{
   site.revealed=false;
   assert.match(rules.craftState(g,'Rowan',recipeId).error,/Travel to Ancient Crypt/);
   unchangedAfterError(g,()=>rules.craft(g,'Rowan',recipeId));
   site.revealed=true;
  }

  const otherMaterials=recipe.materials.filter(material=>material.id!==questItemId);
  const spent=otherMaterials.flatMap(({id,qty})=>Array(qty).fill(id));
  for(const [game,partyItems] of [[g,['LT118',questItemId,'LT119']],[legacy,['LT118','LT119',questItemId]]]){
   const before=structuredClone(game),preview=rules.craftState(game,'Rowan',recipeId);
   assert.equal(preview.goldSpent,cost);
   assert.equal(preview.materialSubstitution,null);
   assert.deepEqual(game,before);
   const result=rules.craft(game,'Rowan',recipeId);
   assert.equal(result.resultName,recipe.result);
   assert.equal(result.goldSpent,cost);
   assert.equal(game.gold,before.gold-cost);
   assert.deepEqual(game.partyQuestItems,partyItems);
   assert.deepEqual(game.inventory.Rowan,[crystal]);
   assert.deepEqual(game.lootDiscard,['LT034',...spent]);
   assert.deepEqual(game.lootDeck,before.lootDeck);
   const reloaded=JSON.parse(JSON.stringify(game));
   unchangedAfterError(reloaded,()=>rules.craft(reloaded,'Rowan',recipeId));
  }
 });
}

test('CR174 at Stonebrook consumes the exact party documents and records the Dossier',()=>{
 const g=crafter('CR174');
 g.campaign.professionMastery3280={Artificing:4};
 g.tiles={'0,0':{id:'L000',name:'Stonebrook',revealed:true,enemies:[]}};
 g.heroRuntimeStates={Rowan:{x:0,y:0,hp:10,actions:3}};
 g.partyQuestItems=['LT121','LT122','LT118'];
 const crystal={key:'loot:LT159',kind:'loot',id:'LT159',qty:1};
 const ledger=g.inventory.Rowan.find(item=>item.id==='LT114');
 g.inventory.Rowan=[crystal];
 assert.match(rules.craftState(g,'Rowan','CR174').error,/Missing Merchant Ledger/);
 unchangedAfterError(g,()=>rules.craft(g,'Rowan','CR174'));
 g.inventory.Rowan.push(ledger);
 g.tiles['0,0'].id='L001';
 assert.equal(rules.craftState(g,'Rowan','CR174').error,'Travel to Stonebrook.');
 g.tiles['0,0'].id='L000';
 g.gold=20;g.actions=3;
 const result=rules.craft(g,'Rowan','CR174',{now:'2026-12-05T00:00:00.000Z'});
 assert.equal(result.resultName,'Goblin Intelligence Dossier');
 assert.equal(result.goldSpent,20);
 assert.equal(result.materialSubstitution,null);
 assert.equal(g.gold,0);
 assert.equal(g.actions,3);
 assert.deepEqual(g.partyQuestItems,['LT118']);
 assert.deepEqual(g.inventory.Rowan,[crystal]);
 assert.deepEqual(g.lootDiscard,['LT114']);
 assert.deepEqual(g.craftedSpecials,[{recipeId:'CR174',resultId:'Campaign',name:result.resultName,owner:'Rowan',at:'2026-12-05T00:00:00.000Z'}]);
 unchangedAfterError(g,()=>rules.craft(g,'Rowan','CR174'));
});

test('CR199 consumes the party Ancient Banner while supporting older carried copies',()=>{
 const g=crafter('CR199');
 g.campaign.professionMastery3280={Artificing:10};g.campaign.questStatus={Q012:'Completed'};
 g.tiles={'0,0':{id:'L000',name:'Stonebrook'}};
 const legacy=structuredClone(g);
 g.inventory.Rowan=g.inventory.Rowan.filter(({id})=>id!=='LT134');
 g.inventory.Rowan.push({key:'loot:LT159',kind:'loot',id:'LT159',qty:1});
 assert.match(rules.craftState(g,'Rowan','CR199').error,/Missing Ancient Banner: 0\/1/);
 g.partyQuestItems=['LT134','LT119'];
 assert.equal(rules.ingredientQuantity(g,'Rowan','LT134','CR199'),1);
 assert.equal(rules.ingredientQuantity(g,'Rowan','LT134'),0);
 assert.equal(rules.ingredientQuantity(g,'Rowan','LT134','CR187'),0);
 assert.equal(rules.ingredientQuantity(g,'Rowan','LT119','CR199'),0);
 g.gold=199;
 unchangedAfterError(g,()=>rules.craft(g,'Rowan','CR199'));
 g.gold=200;g.actions=3;
 const result=rules.craft(g,'Rowan','CR199',{now:'2026-12-04T00:00:00.000Z'});
 assert.equal(result.goldSpent,200);assert.equal(result.materialSubstitution,null);
 assert.equal(g.gold,0);assert.equal(g.actions,3);
 assert.deepEqual(g.partyQuestItems,['LT119']);
 assert.deepEqual(g.inventory.Rowan,[{key:'loot:LT159',kind:'loot',id:'LT159',qty:1}]);
 assert.deepEqual(g.lootDiscard,['LT098','LT100','LT100']);
 assert.deepEqual(g.craftedSpecials,[{recipeId:'CR199',resultId:'Campaign',name:'Stonebrook Hero Monument',owner:'Rowan',at:'2026-12-04T00:00:00.000Z'}]);
 assert.equal(rules.craft(legacy,'Rowan','CR199').resultName,'Stonebrook Hero Monument');
 assert.deepEqual(legacy.inventory.Rowan,[]);
});

test('Untracked authored campaign unlocks remain locked even with all materials and a matching facility',()=>{
 const g=crafter('CR131');g.campaign.professionMastery3280={Enchanting:10};g.campaign.facilityChanges={L000:{added:['Legendary Forge']}};
 assert.match(rules.craftState(g,'Rowan','CR131').error,/not tracked/);unchangedAfterError(g,()=>rules.craft(g,'Rowan','CR131'));
});

test('Regional craft discounts apply once on success and retain canonical reputation perk markers',()=>{
 const g=crafter('CR010');g.campaign.currentQuest='Q025';g.campaign.professionMastery3280={Blacksmithing:2};g.campaign.factionReputation3342={forgeCouncil:3};
 const result=rules.craft(g,'Rowan','CR010');assert.equal(result.regionalDiscount,15);assert.equal(result.goldSpent,15);
 const marks=g.campaign.repPerks3360.downtime[result.discountKey];assert.equal(marks.forgeFriendly,true);assert.equal(marks.forgeTrusted,true);
 g.inventory.Rowan.push(...rules.recipe('CR010').materials.map(material=>({key:'loot:'+material.id,kind:'loot',id:material.id,qty:material.qty})));
 assert.equal(rules.craft(g,'Rowan','CR010').goldSpent,30);
 assert.deepEqual(rules.state(g).repPerks,g.campaign.repPerks3360);
});

function ironwoodCrafter(id, resultId, useIronwood) {
 const g=crafter(id);
 g.tiles={'0,0':{id:'L000',name:'Stonebrook',revealed:true,enemies:[]}};
 g.heroRuntimeStates={Rowan:{hp:10,actions:2,x:0,y:0}};
 g.equipmentDecks={Uncommon:['EQ021',resultId]};
 g.campaign.professionMastery3280={Blacksmithing:2};
 const planks=g.inventory.Rowan.find(row=>row.id==='LT043');
 planks.qty=useIronwood?1:2;
 if(useIronwood)g.inventory.Rowan.push({key:'loot:LT046',kind:'loot',id:'LT046',qty:1});
 return g;
}

test('Steel Spear and Tower Shield transfer one Uncommon result for their original ingredients or one physical Ironwood alternative',()=>{
 for(const [id,resultId,steel,gold] of [['CR013','EQ030',1,28],['CR016','EQ079',3,45]]){
  for(const useIronwood of [false,true]){
   const g=ironwoodCrafter(id,resultId,useIronwood),before=structuredClone(g);
   const preview=rules.craftState(g,'Rowan',id,null,null,{useIronwood});
   assert.equal(preview.goldSpent,gold);assert.equal(!!preview.ironwood,useIronwood);
   assert.deepEqual(preview.materials.map(({id,qty})=>[id,qty]),[
    ['LT039',steel],['LT043',useIronwood?1:2],...(useIronwood?[['LT046',1]]:[]),
   ]);
   assert.deepEqual(g,before);
   const result=rules.craft(g,'Rowan',id,{useIronwood});
   assert.equal(result.error,undefined);
   assert.equal(g.gold,before.gold-gold);
   assert.equal(g.heroRuntimeStates.Rowan.actions,2);
   assert.deepEqual(g.inventory.Rowan,[{key:`equipment:${resultId}`,kind:'equipment',id:resultId,qty:1}]);
   assert.deepEqual(g.lootDiscard,[...Array(steel).fill('LT039'),'LT043',useIronwood?'LT046':'LT043']);
   assert.deepEqual(g.equipmentDecks.Uncommon,['EQ021']);
  }
 }
});

test('Ironwood cannot stand in for any other material or bypass the real stock, Forge, or Tier',()=>{
 const id='CR016',result='EQ079',options={useIronwood:true};
 for(const [configure,error] of [
  [g=>{g.inventory.Rowan=g.inventory.Rowan.filter(row=>row.id!=='LT043')},/Missing Hardwood Plank/],
  [g=>{g.inventory.Rowan=g.inventory.Rowan.filter(row=>row.id!=='LT039')},/Missing Steel Ingot/],
  [g=>{g.inventory.Rowan=g.inventory.Rowan.filter(row=>row.id!=='LT046');g.inventory.Rowan.push({key:'loot:LT159',kind:'loot',id:'LT159',qty:1})},/Missing Ironwood Log/],
  [g=>{g.lootDeck=['LT046']},/Ironwood Log stock is inconsistent/],
  [g=>{g.equipmentDecks.Uncommon=['EQ021']},/one available card in the Uncommon Equipment Deck/],
  [g=>{g.equipped={Lyra:{Shield:result}}},/already has the only printed Tower Shield/],
  [g=>{g.tiles['0,0'].damaged=true},/Requires Forge/],
  [g=>{g.campaign.professionMastery3280.Blacksmithing=1},/Tier II required/],
  [g=>{g.campaign.downtime=false},/during Campaign Downtime/],
 ]){
  const g=ironwoodCrafter(id,result,true);configure(g);
  unchangedAfterError(g,()=>{const failed=rules.craft(g,'Rowan',id,options);assert.match(failed.error,error);return failed;});
 }
 const g=ironwoodCrafter(id,result,true);
 assert.match(rules.craft(g,'Rowan','CR011',options).error,/only replace one Hardwood/);
 assert.match(rules.craft(g,'Rowan',id,{useIronwood:'true'}).error,/only replace one Hardwood/);
 assert.match(rules.craft(g,'Rowan',id).error,/Missing Hardwood Plank: 1\/2/);
 assert.ok(!rules.gatherPool(g,'Blacksmithing').includes('LT046'));
});

test('Goblin Tooth matches the existing Encampment only and preserves the prior Loot eligibility and physical supply',()=>{
 const R=require('../public/first-visit-rules-v1061.js');
 const camp={id:'L010',name:'Goblin Encampment',type:'Goblin Camp',terrain:'Forest',traits:['Outdoor','Goblin Camp'],enemies:[]};
 const g=game();
 g.lootDeck=['LT072','LT072','LT072','LT073','LT071','LT094'];
 g.lootDiscard=[];
 g.inventory.Rowan=[];
 const options={lootRandom:()=>0};
 assert.deepEqual(R.cacheReward(g,camp,'Rowan',options).itemIds,['LT072','LT072']);
 assert.deepEqual(g.lootDeck,['LT072','LT073','LT071','LT094']);
 assert.deepEqual(R.cacheReward(g,camp,'Rowan',options).itemIds,['LT072','LT073']);
 assert.deepEqual(g.inventory.Rowan.map(({id,qty})=>[id,qty]),[['LT072',3],['LT073',1]]);
 assert.deepEqual(g.lootDeck,['LT071','LT094']);
 const alteredName={...camp,name:'Different Goblin Camp'};
 g.lootDeck=['LT072','LT049','LT073'];
 assert.deepEqual(R.cacheReward(g,alteredName,'Lyra',options).itemIds,['LT049','LT073']);
 assert.deepEqual(g.lootDeck,['LT072']);
 assert.ok(!rules.gatherPool({campaign:{professionMastery3280:{Blacksmithing:8}}},'Blacksmithing').includes('LT072'));
});

test('Goblin Tooth migration honors existing physical supply and seals the bounded update once',()=>{
 const g=game();
 g.campaign.arcaneResinStock1061=2;
 Object.assign(g.campaign,{ironOreStock1061:3,refinedIronStock1061:4,steelIngotStock1061:6,obsidianStock1061:3,
  hardwoodStock1061:3,leatherHideStock1061:3,fineLeatherStock1061:3,linenClothStock1061:3,dwarvenSteelStock1061:3,
  goblinBannerScrapStock1061:3,fineSilkStock1061:3,ancientBarkStock1061:2,aetherBloomStock1061:2,wargHideStock1061:2,manaCrystalStock1061:2,spiritEssenceStock1061:2,blessedSilverStock1061:3,thickBeastHideStock1061:2,venomSacStock1061:2,wargFangStock1061:2,owlbearFeatherStock1061:3,moonstoneStock1061:2,dragonScaleFragmentStock1061:2,mythrilOreStock1061:2});
 g.lootDeck=['LT015'];
 g.lootDiscard=['LT072'];
 g.inventory.Rowan=[{key:'loot:LT072',kind:'loot',id:'LT072',qty:1}];
 const sealed=structuredClone(g);
 sealed.sealedLootDeck=true;
 rules.migrateExpandedMaterialStock(sealed);
 assert.equal(sealed.campaign.goblinToothStock1061,undefined);
 assert.deepEqual(sealed.lootDeck,['LT015']);

 rules.migrateExpandedMaterialStock(g);
 assert.equal(g.campaign.goblinToothStock1061,3);
 assert.deepEqual(g.lootDeck,['LT015','LT072']);
 assert.deepEqual(g.lootDiscard,['LT072']);
 assert.equal(g.inventory.Rowan[0].qty,1);
 const restored=JSON.parse(JSON.stringify(g));
 rules.migrateExpandedMaterialStock(restored);
 assert.deepEqual(restored,g);
});

test('Heavy Crossbow spends physical Spider Silk and transfers available Uncommon Equipment at an actual Forge',()=>{
 const g=crafter('CR015');
 g.campaign.professionMastery3280={Blacksmithing:2};
 g.heroRuntimeStates={Rowan:{x:0,y:0,hp:10,actions:2}};
 g.tiles={'0,0':{id:'L000',name:'Stonebrook',revealed:true,enemies:[]}};
 g.equipmentDecks={Uncommon:[]};
 g.lootDeck=['LT054'];
 assert.match(rules.craftState(g,'Rowan','CR015').error,/one available card in the Uncommon Equipment Deck/);
 unchangedAfterError(g,()=>rules.craft(g,'Rowan','CR015'));
 g.equipmentDecks.Uncommon.push('EQ054','EQ079');
 const result=rules.craft(g,'Rowan','CR015');
 assert.equal(result.goldSpent,40);
 assert.deepEqual(g.lootDiscard,['LT039','LT039','LT043','LT043','LT054']);
 assert.deepEqual(g.lootDeck,['LT054']);
 assert.deepEqual(g.equipmentDecks.Uncommon,['EQ079']);
 assert.deepEqual(g.inventory.Rowan,[{key:'equipment:EQ054',kind:'equipment',id:'EQ054',qty:1}]);
 assert.equal(g.heroRuntimeStates.Rowan.actions,2);
});

const dragonRecipes=[
 ['CR103','EQ094','Legendary',250,8,'Legendary Forge',[['LT191',2],['LT037',1],['LT070',1]]],
 ['CR106','EQ008','Legendary',300,9,'Legendary Forge',[['LT037',2],['LT191',2],['LT155',1]]],
 ['CR110','EQ033','Epic',205,6,'Arcane Forge',[['LT039',3],['LT191',1],['LT044',1]]],
 ['CR125','EQ059','Legendary',300,9,'Legendary Forge',[['LT100',2],['LT191',2],['LT155',1]]],
];
const dragonLoot=(id,qty)=>({key:'loot:'+id,kind:'loot',id,qty});
function dragonCrafter(id,resultId,rarity){
 const g=crafter(id),c=g.campaign;
 Object.assign(c,{currentQuest:'Q036',activeEvent:'WE012',instanceId32537:'dragon-forge',day:7,
  lastQuestOutcome:{quest:'Q036',event:'WE012',day:6,outcome:'Completed'},questStatus:{Q025:'Completed',Q036:'Completed'},
  professionMastery3280:{Blacksmithing:10},questRewardReceipts33622:{
   reachedArcane:{quest:'Q025',event:'WE009',instance:'dragon-forge'},
   reachedLegendary:{quest:'Q036',event:'WE012',instance:'dragon-forge',source:'mountain-heart-choice',mountainHeartChoice:'Seal'},
  },serviceAccess:{L089:true}});
 g.roomAuthority3300={};
 c.downtimeActivityToken3252=rules.token(g);
 g.heroRuntimeStates={Rowan:{x:0,y:0,hp:12,actions:2}};
 g.tiles={'0,0':{id:'L089',name:'High Forge',revealed:true,enemies:[]}};
 g.lootDeck=[];g.lootDiscard=[];
 g.equipmentDecks={[rarity]:[resultId]};
 if(id==='CR103')g.inventory.Rowan.push(dragonLoot('LT155',1));
 return g;
}

test('All four Dragon Scale recipes use LT191, preserve printed requirements, and reserve the exact Forge result',()=>{
 for(const [id,resultId,rarity,baseGold,actions,tool,materials] of dragonRecipes){
  const g=dragonCrafter(id,resultId,rarity),recipe=rules.recipe(id);
  assert.deepEqual(recipe.materials.map(x=>[x.id,x.qty]),materials);
  assert.equal(recipe.tool,tool);assert.equal(recipe.gold,baseGold);assert.equal(recipe.actions,actions);

  const unavailable=structuredClone(g);unavailable.equipmentDecks[rarity]=[];
  assert.match(rules.craftState(unavailable,'Rowan',id).error,new RegExp(rarity+' Equipment Deck'));
  unchangedAfterError(unavailable,()=>rules.craft(unavailable,'Rowan',id));
  const wrongMaterial=structuredClone(g);
  wrongMaterial.inventory.Rowan.find(row=>row.id==='LT191').id='LT060';
  assert.match(rules.craftState(wrongMaterial,'Rowan',id).error,/Missing Dragon Scale Fragment/);
  unchangedAfterError(wrongMaterial,()=>rules.craft(wrongMaterial,'Rowan',id));

  const locked=structuredClone(g);
  if(tool==='Legendary Forge')delete locked.campaign.questRewardReceipts33622.reachedLegendary;
  else delete locked.campaign.questRewardReceipts33622.reachedArcane;
  assert.match(rules.craftState(locked,'Rowan',id).error,new RegExp(tool));
  const result=rules.craft(g,'Rowan',id);
  assert.equal(result.error,undefined,id);
  assert.equal(result.goldSpent,baseGold-(id==='CR103'?0:5));
  assert.equal(g.heroRuntimeStates.Rowan.actions,2);
  assert.deepEqual(g.lootDiscard,materials.flatMap(([ingredient,quantity])=>Array(quantity).fill(ingredient)));
  assert.deepEqual(g.equipmentDecks[rarity],[]);
  assert.equal(g.inventory.Rowan.some(row=>row.id===resultId&&row.kind==='equipment'),true);
  assert.equal(g.inventory.Rowan.some(row=>row.id==='LT155'),id==='CR103');
 }
});

test('Dragon Scale and Mythril keep the existing Crystal of Creation Rare/Epic material rules',()=>{
 const [id,resultId,rarity]=dragonRecipes[1],g=dragonCrafter(id,resultId,rarity);
 g.inventory.Rowan.find(row=>row.id==='LT037').qty=1;
 assert.match(rules.craftState(g,'Rowan',id).error,/Missing Mythril Ore: 1\/2/);
 g.inventory.Rowan.push(dragonLoot('LT159',1));
 assert.deepEqual(rules.craftState(g,'Rowan',id).materialSubstitution,{id:'LT037',qty:1});
 assert.equal(rules.craft(g,'Rowan',id).error,undefined);
 assert.deepEqual(g.lootDiscard,['LT037','LT191','LT191','LT155']);

 const lance=dragonCrafter('CR110','EQ033','Epic');
 lance.inventory.Rowan=lance.inventory.Rowan.filter(row=>row.id!=='LT191');
 lance.inventory.Rowan.push(dragonLoot('LT159',1));
 assert.deepEqual(rules.craftState(lance,'Rowan','CR110').materialSubstitution,{id:'LT191',qty:1});
});

test('Existing standard Loot gains exactly two scoped Dragon Scale cards once without opening sealed supplies',()=>{
 const g=game();
 g.campaign.arcaneResinStock1061=2;
 Object.assign(g.campaign,{ironOreStock1061:3,mythrilOreStock1061:2,refinedIronStock1061:4,steelIngotStock1061:6,obsidianStock1061:3,hardwoodStock1061:3,
  leatherHideStock1061:3,fineLeatherStock1061:3,linenClothStock1061:3,dwarvenSteelStock1061:3,goblinBannerScrapStock1061:3,goblinToothStock1061:3,fineSilkStock1061:3,
  ancientBarkStock1061:2,aetherBloomStock1061:2,wargHideStock1061:2,manaCrystalStock1061:2,spiritEssenceStock1061:2,blessedSilverStock1061:3,thickBeastHideStock1061:2,venomSacStock1061:2,wargFangStock1061:2,owlbearFeatherStock1061:3,moonstoneStock1061:2});
 g.lootDeck=['LT060'];g.lootDiscard=[];
 const sealed=structuredClone(g);
 sealed.sealedLootDeck=true;
 rules.migrateExpandedMaterialStock(sealed);
 assert.deepEqual(sealed.lootDeck,['LT060']);
 assert.equal(sealed.campaign.dragonScaleFragmentStock1061,undefined);
 rules.migrateExpandedMaterialStock(g);
 assert.deepEqual(g.lootDeck,['LT060','LT191','LT191']);
 assert.equal(g.campaign.dragonScaleFragmentStock1061,2);
 const reloaded=JSON.parse(JSON.stringify(g));
 rules.migrateExpandedMaterialStock(reloaded);
 assert.deepEqual(reloaded,g);
});

const thickHideCosts=[
 ['CR020','EQ009',1,75,5,'Master Forge','III'],
 ['CR022','EQ016',1,85,5,'Master Forge','III'],
 ['CR048','EQ091',2,55,5,'Forge','II'],
 ['CR093','EQ093',2,180,7,'Master Forge','IV'],
];
const hideCard=(id,qty)=>({key:'loot:'+id,kind:'loot',id,qty});
function hideCrafter(id,holds){
 const g=highForgeCrafter(id);
 Object.assign(g.campaign,{instanceId32537:'thick-hide-proof',masterworksDowntime1061:true,
  masterworksDowntimeAuthority1061:'thick-hide-proof'});
 g.inventory.Rowan=g.inventory.Rowan.filter(row=>row.id!=='LT050').concat(holds);
 g.equipmentDecks={Rare:['EQ009','EQ016'],Uncommon:['EQ091'],Epic:['EQ093','EQ094']};
 return g;
}

test('LT082 substitutes one for one in the four printed Thick Hide recipes, preserving listed inputs, costs and physical results',()=>{
 const rows=rules.listRecipes().filter(row=>row.materialAlternatives);
 assert.deepEqual(rows.map(row=>row.id),thickHideCosts.map(([id])=>id));
 for(const [id,output,qty,gold,actions,tool,tier] of thickHideCosts){
  const row=rules.recipe(id);
  assert.deepEqual([row.resultId,row.gold,row.actions,row.tool,row.tier],[output,gold,actions,tool,tier]);
  assert.deepEqual(row.materials.find(m=>m.id==='LT050'),{id:'LT050',name:'Thick Hide',qty});
  assert.equal(row.materials.some(m=>m.id==='LT082'),false);
  const g=hideCrafter(id,[hideCard('LT082',qty)]),before=structuredClone(g);
  const quote=rules.craftState(g,'Rowan',id);
  assert.deepEqual(g,before);
  assert.equal(quote.error,undefined,id);
  assert.equal(quote.goldSpent,gold-5,id);
  assert.deepEqual(quote.materials.find(m=>m.id==='LT082'),{id:'LT082',name:'Thick Beast Hide',qty});
  assert.equal(quote.materialSubstitution,null);
  const result=rules.craft(g,'Rowan',id);
  assert.equal(result.goldSpent,gold-5);
  assert.deepEqual(g.inventory.Rowan,[{key:'equipment:'+output,kind:'equipment',id:output,qty:1}]);
  assert.deepEqual(g.lootDiscard,quote.materials.flatMap(m=>Array(m.qty).fill(m.id)));
  assert.equal(g.heroRuntimeStates.Rowan.actions,2);
  assert.deepEqual(g.lootDeck,before.lootDeck);
  const deck=Object.keys(before.equipmentDecks).find(rarity=>before.equipmentDecks[rarity].includes(output));
  assert.deepEqual(g.equipmentDecks,{...before.equipmentDecks,[deck]:before.equipmentDecks[deck].filter(id=>id!==output)});
 }
});

test('LT082 only fills a shortfall after carried Thick Hide, retaining extra trophies and the Crystal',()=>{
 for(const [ordinary,used] of [[2,0],[1,1],[0,2]]){
  const crystal=hideCard('LT159',1),hides=hideCard('LT082',2);
  const g=hideCrafter('CR093',[crystal,hides,...(ordinary?[hideCard('LT050',ordinary)]:[])]);
  const result=rules.craft(g,'Rowan','CR093');
  assert.equal(result.error,undefined);
  assert.equal(result.materialSubstitution,null);
  assert.equal(result.consumeCrystal,false);
  assert.deepEqual(g.lootDiscard,[...Array(6).fill('LT039'),'LT100','LT100',...Array(ordinary).fill('LT050'),...Array(used).fill('LT082')]);
  assert.deepEqual(g.inventory.Rowan.map(({id,qty})=>[id,qty]),
   [['LT159',1],...(used<2?[['LT082',2-used]]:[]),['EQ093',1]]);
 }
});

test('LT082 needs enough actual held copies and cannot use the Crystal, another Hero, the deck or an absent output',()=>{
 const g=hideCrafter('CR093',[hideCard('LT082',1),hideCard('LT159',1),{id:'LT082',kind:'equipment',qty:2}]);
 g.inventory.Lyra=[hideCard('LT082',1)];
 g.lootDeck=['LT082'];
 g.partyQuestItems=['LT082'];
 assert.match(rules.craftState(g,'Rowan','CR093').error,/Missing Thick Hide: 1\/2 including Thick Beast Hide/);
 unchangedAfterError(g,()=>rules.craft(g,'Rowan','CR093'));
 g.inventory.Rowan=g.inventory.Rowan.filter(row=>row.kind==='loot');
 g.inventory.Rowan.push(hideCard('LT050',1));
 g.equipmentDecks.Epic=['EQ094'];
 assert.match(rules.craftState(g,'Rowan','CR093').error,/requires its one available card in the Epic Equipment Deck/);
 unchangedAfterError(g,()=>rules.craft(g,'Rowan','CR093'));
});

test('CR102 and CR181 still require their printed real Thick Beast Hides',()=>{
 const warden=ironhavenWorkbench([['LT082',1],['LT050',2],['LT086',2],['LT068',1],['LT159',1]]);
 assert.match(rules.craftState(warden,'Aldric','CR102').error,/Missing Thick Beast Hide: 1\/2/);
 unchangedAfterError(warden,()=>rules.craft(warden,'Aldric','CR102'));
 const padding=crafter('CR181');
 padding.tiles={'0,0':{id:'L000',name:'Stonebrook',revealed:true,facilities:['Workbench'],enemies:[]}};
 padding.heroRuntimeStates={Rowan:{x:0,y:0,hp:10,actions:3}};
 padding.campaign.professionMastery3280={Blacksmithing:4};
 padding.campaign.defeatedEnemyNames=['Ancient Cave Bear'];
 const row=padding.inventory.Rowan.find(m=>m.id==='LT082');
 Object.assign(row,hideCard('LT050',1));
 assert.match(rules.craftState(padding,'Rowan','CR181').error,/Missing Thick Beast Hide: 0\/1/);
 unchangedAfterError(padding,()=>rules.craft(padding,'Rowan','CR181'));
 assert.equal(rules.recipe('CR102').materials.find(m=>m.id==='LT082').qty,2);
 assert.equal(rules.recipe('CR181').materials.find(m=>m.id==='LT082').qty,1);
});

test('CR122 visits a functioning Legendary Forge and grants its one named Artifact without making a random card',()=>{
 const fresh=()=> {
  const game=legendaryCrafter('CR122');
  game.inventory.Rowan.find(row=>row.id==='LT045').qty=1;
  for(const id of ['LT155','LT159'])game.inventory.Rowan.push({key:'loot:'+id,kind:'loot',id,qty:1});
  game.tiles['0,0']={id:'L147',name:'Hollow Grove Edge',enemies:[],revealed:true,visited:true};
  game.equipmentDecks={Legendary:['EQ120']};
  game.gold=0;
  game.roomAuthority3300={};
  return game;
 };
 const site={craftSite:'L089'};
 const craft=(game,options=site)=>rules.craft(game,'Rowan','CR122',options);
 const g=fresh();
 const recipe=rules.recipe('CR122');
 assert.deepEqual(recipe.materials.map(({id,qty})=>[id,qty]),[['LT152',1],['LT045',2],['LT054',2]]);
 assert.deepEqual([recipe.tier,recipe.actions,recipe.gold,recipe.resultId],['V',10,0,'EQ052']);
 unchangedAfterError(g,()=>craft(g,{}));
 for(const [mutate,reason] of [
  [game=>delete game.campaign.questStatus.Q036,/Q036/],
  [game=>game.campaign.serviceAccess={L089:false},/functioning High Forge/],
  [game=>game.campaign.professionMastery3280.Enchanting=9,/Tier V/],
  [game=>game.inventory.Rowan=game.inventory.Rowan.filter(row=>row.id!=='LT155'),/Own LT152 and LT155/],
  [game=>game.inventory.Rowan.find(row=>row.id==='LT054').qty=1,/Spider Silk: 1\/2/],
  [game=>game.inventory.Rowan=game.inventory.Rowan.filter(row=>row.id!=='LT159'),/Ancient Bark: 1\/2/],
  [game=>game.equipmentDecks.Legendary.push('EQ052'),/stock is inconsistent/],
  [game=>game.equipmentDecks['Legendary Artifact']=[],/available card/],
  [game=>game.craftedSpecials=[{recipeId:'CR122',resultId:'EQ052'}],/already been crafted/],
  [game=>game.equipped={Rowan:{Weapon:'EQ052'}},/already has/],
 ]){
  const state=fresh();
  mutate(state);
  assert.match(rules.craftState(state,'Rowan','CR122',null,'L089').error,reason);
  unchangedAfterError(state,()=>craft(state));
 }
 const result=craft(g);
 assert.equal(result.goldSpent,0);
 assert.deepEqual(result.materialSubstitution,{id:'LT045',qty:1});
 assert.equal(result.consumeCrystal,false);
 assert.deepEqual(g.inventory.Rowan.map(row=>row.id),['LT155','LT159','EQ052']);
 assert.deepEqual(g.lootDiscard,['LT152','LT045','LT054','LT054']);
 assert.deepEqual(g.equipmentDecks,{Legendary:['EQ120']});
 assert.deepEqual(g.craftedSpecials.map(({recipeId,resultId})=>({recipeId,resultId})),[{recipeId:'CR122',resultId:'EQ052'}]);
 assert.equal(g.heroRuntimeStates.Rowan.actions,2);
 assert.equal(g.gold,0);
 unchangedAfterError(g,()=>craft(g));

 const fullyStocked=fresh();
 fullyStocked.inventory.Rowan.find(item=>item.id==='LT045').qty=2;
 assert.equal(craft(fullyStocked).materialSubstitution,null);
 assert.deepEqual(fullyStocked.lootDiscard,['LT152','LT045','LT045','LT054','LT054']);
 assert.deepEqual(fullyStocked.inventory.Rowan.map(item=>item.id),['LT155','LT159','EQ052']);

 const explicit=fresh();
 explicit.equipmentDecks['Legendary Artifact']=['EQ052','EQ012'];
 assert.equal(craft(explicit).error,undefined);
 assert.deepEqual(explicit.equipmentDecks['Legendary Artifact'],['EQ012']);
});

test('CR194 demands the unlocked Legendary Forge and pays exactly for the saved Reliquary record',()=>{
 const g=legendaryCrafter('CR194'),site={craftSite:'L089'};
 g.tiles['0,0']={id:'L147',name:'Hollow Grove Edge',revealed:true,enemies:[],facilities:['Legendary Forge']};
 g.equipmentDecks={Legendary:['EQ120']};
 g.partyQuestItems=[];
 const crystal={key:'loot:LT159',kind:'loot',id:'LT159',qty:1};
 const inputs=[['LT152',1],['LT045',2],['LT070',1]];
 const recipe=rules.recipe('CR194');
 assert.deepEqual(recipe.materials.map(({id,qty})=>[id,qty]),inputs);
 assert.deepEqual([recipe.tool,recipe.tier,recipe.actions,recipe.gold,recipe.resultId,recipe.unlock],
  ['Legendary Forge','V',8,0,'Legendary Treasure','Own LT152']);
 assert.match(rules.craftState(g,'Rowan','CR194').error,/functioning High Forge after completing Q036/);
 unchangedAfterError(g,()=>rules.craft(g,'Rowan','CR194'));
 for(const [mutate,reason] of [
  [game=>delete game.campaign.questStatus.Q036,/functioning High Forge/],
  [game=>game.campaign.serviceAccess.L089=false,/functioning High Forge/],
  [game=>game.campaign.professionMastery3280.Enchanting=9,/Tier V/],
  [game=>game.inventory.Rowan.shift(),/Own LT152/],
  [game=>game.inventory.Rowan.find(item=>item.id==='LT045').qty=1,/Ancient Bark: 1\/2/],
  [game=>game.inventory.Rowan.pop(),/Blessed Silver: 0\/1/],
 ]){
  const trial=structuredClone(g);
  mutate(trial);
  assert.match(rules.craftState(trial,'Rowan','CR194',null,'L089').error,reason);
  unchangedAfterError(trial,()=>rules.craft(trial,'Rowan','CR194',site));
 }
 g.inventory.Rowan.push(crystal);
 const before=structuredClone(g);
 const at='2026-12-05T16:00:00.000Z';
 const result=rules.craft(g,'Rowan','CR194',{...site,now:at});
 assert.equal(result.error,undefined);
 assert.equal(result.goldSpent,0);
 assert.equal(result.materialSubstitution,null);
 assert.equal(result.consumeCrystal,false);
 assert.deepEqual(result.materials.map(({id,qty})=>[id,qty]),inputs);
 assert.deepEqual(g.inventory.Rowan,[crystal]);
 assert.deepEqual(g.lootDiscard,['LT152','LT045','LT045','LT070']);
 assert.deepEqual(g.craftedSpecials,[{recipeId:'CR194',resultId:'Legendary Treasure',name:'World Tree Reliquary',owner:'Rowan',at}]);
 for(const field of ['actions','heroRuntimeStates','gold','tiles','equipmentDecks','partyQuestItems','lootDeck']){
  assert.deepEqual(g[field],before[field],field);
 }
 const reloaded=JSON.parse(JSON.stringify(g));
 unchangedAfterError(reloaded,()=>rules.craft(reloaded,'Rowan','CR194',site));
});


for(const {id,product,materials,craftTime,unlock,needsEmber,shortfall} of [
 {id:'CR191',product:'Phoenix Heart Reliquary',materials:[['LT157',1],['LT070',2],['LT103',1]],
  craftTime:8,unlock:'Own LT157 and LT155',needsEmber:true,shortfall:/Blessed Silver: 1\/2/},
 {id:'CR192',product:'Protected Codex of Eternity',materials:[['LT158',1],['LT106',2],['LT070',1]],
  craftTime:7,unlock:'Own LT158',needsEmber:false,shortfall:/Fine Silk: 1\/2/},
])test(`${id} crafts the carried Legendary Treasure only at the earned Legendary Forge`,()=>{
 const g=legendaryCrafter(id),site={craftSite:'L089'},recipe=rules.recipe(id);
 const requirements=needsEmber?[{key:'loot:LT155',kind:'loot',id:'LT155',qty:1}]:[];
 g.inventory.Rowan.push(...requirements);
 assert.deepEqual(recipe.materials.map(({id,qty})=>[id,qty]),materials);
 assert.deepEqual([recipe.profession,recipe.tier,recipe.tool,recipe.actions,recipe.gold,recipe.unlock,recipe.resultId,recipe.result],
  ['Artifact Restoration','V','Legendary Forge',craftTime,0,unlock,'Legendary Treasure',product]);
 g.tiles['0,0']={id:'L147',name:'Hollow Grove Edge',revealed:true,enemies:[],facilities:['Legendary Forge']};
 g.lootDeck=['LT015'];g.lootDiscard=[];g.partyQuestItems=[];
 assert.match(rules.craftState(g,'Rowan',id).error,/functioning High Forge after completing Q036/);
 unchangedAfterError(g,()=>rules.craft(g,'Rowan',id));
 for(const [mutate,reason] of [
  [game=>game.campaign.downtime=false,/Craft during Campaign Downtime/],
  [game=>delete game.campaign.questStatus.Q036,/functioning High Forge/],
  [game=>game.campaign.serviceAccess.L089=false,/functioning High Forge/],
  [game=>game.campaign.professionMastery3280.Enchanting=9,/Tier V/],
  [game=>game.inventory.Rowan.shift(),new RegExp(unlock)],
  [game=>game.inventory.Rowan[1].qty=1,shortfall],
  ...(needsEmber?[[game=>game.inventory.Rowan.pop(),new RegExp(unlock)]]:[]),
 ]){
  const trial=structuredClone(g);
  mutate(trial);
  assert.match(rules.craftState(trial,'Rowan',id,null,'L089').error,reason);
  unchangedAfterError(trial,()=>rules.craft(trial,'Rowan',id,site));
 }
 const before=structuredClone(g),at='2026-12-06T08:30:00.000Z';
 const result=rules.craft(g,'Rowan',id,{...site,now:at});
 assert.equal(result.error,undefined,result.error);
 assert.equal(result.goldSpent,0);
 assert.deepEqual(result.materials.map(({id,qty})=>[id,qty]),materials);
 assert.deepEqual(g.inventory.Rowan,requirements);
 assert.deepEqual(g.lootDiscard,materials.flatMap(([id,qty])=>Array(qty).fill(id)));
 assert.deepEqual(g.craftedSpecials,[{recipeId:id,resultId:'Legendary Treasure',name:product,owner:'Rowan',at}]);
 for(const field of ['actions','heroRuntimeStates','gold','tiles','equipmentDecks','partyQuestItems','lootDeck'])
  assert.deepEqual(g[field],before[field],field);
 const restored=JSON.parse(JSON.stringify(g));
 unchangedAfterError(restored,()=>rules.craft(restored,'Rowan',id,site));
});

test('Beast Heart remains a one-copy sourced material and CR177 requires a Warg defeat before paid crafting',()=>{
 const row=rules.recipe('CR177');
 assert.deepEqual([row.profession,row.tier,row.tool,row.actions,row.gold,row.unlock,row.resultId],
  ['Alchemy','III','Alchemy Kit',3,30,'Defeat a Warg','LT194']);
 assert.deepEqual(row.materials.map(({id,qty})=>[id,qty]),[['LT087',1],['LT055',1],['LT085',1]]);
 const g=game();
 g.campaign.professionMastery3280={Alchemy:10,Blacksmithing:10};
 for(const profession of ['Blacksmithing','Alchemy'])assert.equal(rules.gatherPool(g,profession).includes('LT085'),false);
 const hero=g.partyHeroes[0];
 g.inventory[hero]=row.materials.map(m=>({id:m.id,kind:'loot',key:'loot:'+m.id,qty:m.qty}));
 g.gold=60;g.lootDeck=[];g.lootDiscard=[];
 assert.equal(rules.act(g,hero,'Craft').error,undefined);
 g.campaign.defeatedEnemyNames=['Wolf'];
 const before=structuredClone(g);
 assert.match(rules.craft(g,hero,row.id).error,/Defeat a Warg/);
 assert.deepEqual(g,before);
 g.campaign.defeatedEnemyNames.push('Warg');
 const missing=structuredClone(g);
 missing.inventory[hero]=missing.inventory[hero].filter(row=>row.id!=='LT085');
 missing.inventory[hero].push({id:'LT159',kind:'loot',key:'loot:LT159',qty:1});
 const unspent=structuredClone(missing);
 assert.match(rules.craft(missing,hero,row.id).error,/Beast Heart/);
 assert.deepEqual(missing,unspent);
 const result=rules.craft(g,hero,row.id);
 assert.equal(result.error,undefined,result.error);
 assert.equal(result.goldSpent,30);
 assert.equal(g.gold,30);
 assert.deepEqual(g.lootDiscard,['LT087','LT055','LT085']);
 assert.deepEqual(g.inventory[hero],[{id:'LT194',kind:'loot',key:'loot:LT194',qty:1}]);
 assert.deepEqual(g.craftedSpecials.map(({recipeId,resultId,name,owner})=>({recipeId,resultId,name,owner})),
  [{recipeId:'CR177',resultId:'LT194',name:'Warg-Hunter Salve',owner:hero}]);
 const spent=structuredClone(g);
 assert.match(rules.craft(g,hero,row.id).error,/Missing Warg Fang/);
 assert.deepEqual(g,spent);
});

test('CR177 direct keeps a legacy record when its spent Beast Heart cannot pay for another Salve',()=>{
 const g=game(),hero=g.partyHeroes[0];
 g.campaign.professionMastery3280={Alchemy:10};
 g.campaign.defeatedEnemyNames=['Warg'];
 g.gold=60;
 g.lootDeck=[];
 g.lootDiscard=['LT087','LT055','LT085'];
 g.inventory[hero]=['LT087','LT055'].map(id=>({id,kind:'loot',key:'loot:'+id,qty:1}));
 g.craftedSpecials=[{recipeId:'CR177',resultId:'Consumable',name:'Warg-Hunter Salve',owner:hero,at:'2026-01-01T00:00:00.000Z'}];
 assert.equal(rules.act(g,hero,'Craft').error,undefined);
 const restored=JSON.parse(JSON.stringify(g));
 assert.match(rules.craft(restored,hero,'CR177').error,/Missing Beast Heart/);
 assert.deepEqual(restored,g);
});
