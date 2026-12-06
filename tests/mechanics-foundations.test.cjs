const {test}=require('node:test'),assert=require('node:assert/strict');
const R=require('../public/mechanics-rules-33621.js');
const heroes=['Aldric','Lyra','Elara','Vaelis','Rowan','Seraphine','Thorne','Cassian','Kael','Mira','Malachar','Garruk','Veyra','Mordren','Lucien','Asha'];
function game(h){const g={phase:'Hero Phase',round:1,campaign:{currentQuest:'Q001',day:1},hero:{x:0,y:0},hp:1,actions:3,conditions:[],partyHeroes:[h],inventory:{[h]:[{id:'LT012',qty:1}]},equipped:{},tiles:{'0,0':{enemies:[],edges:{E:true}}},heroRuntimeStates:{},lyra:{hp:1,maxHp:8,actions:3,x:0,y:0,conditions:[]},seraphine:{hp:1,maxHp:11,actions:3,x:0,y:0,conditions:[]}};g.heroRuntimeStates[h]={hp:1,maxHp:9,actions:3,x:0,y:0,conditions:[]};return g}
for(const h of heroes){
 test(`${h}: Rest costs two Actions, restores three base Health plus one Rations bonus`,()=>{
  const g=game(h),r=R.action(g,h,'REST');
  assert.equal(r.heal,4);assert.equal(R.body(g,h).hp,5);assert.equal(R.body(g,h).actions,1);assert.equal(R.owns(g,h,'LT012'),false);
  assert.ok(R.action(g,h,'REST').error);assert.deepEqual(g.lootDiscard,['LT012']);
 });
 test(`${h}: Engaged Rest preserves health, Actions and item`,()=>{
  const g=game(h);g.tiles['0,0'].enemies=[{hp:1}];g.lootDiscard=['LT015'];
  assert.ok(R.action(g,h,'REST').error);assert.equal(R.body(g,h).hp,1);assert.equal(R.body(g,h).actions,3);
  assert.equal(R.owns(g,h,'LT012'),true);assert.deepEqual(g.lootDiscard,['LT015']);
 });
}

test('Rest without Rations heals exactly 3 Health for 2 Actions',()=>{const g=game('Aldric');g.inventory.Aldric=[];const r=R.action(g,'Aldric','REST');assert.equal(r.heal,3);assert.equal(g.hp,4);assert.equal(g.actions,1)});
test('Prepared and Regrouped modify an actual Rest and clear after use',()=>{const g=game('Elara');g.heroRuntimeStates.Elara.conditions=['Prepared','Regrouped','Bleeding'];const r=R.action(g,'Elara','REST');assert.equal(r.heal,5);assert.equal(r.cost,0);assert.equal(r.draw,1);assert.deepEqual(R.body(g,'Elara').conditions,[])});
test('Crystal substitutes only one Rare or Epic material unit',()=>{const recipe={materials:[{id:'rare',qty:2},{id:'common',qty:1}]},inv=[{id:'rare',qty:1},{id:'common',qty:1}],lookup=id=>({rarity:id==='rare'?'Rare':'Common'});const plan=R.craftPlan(recipe,inv,lookup,true);assert.deepEqual(plan.materials,[{id:'rare',qty:1},{id:'common',qty:1}]);assert.deepEqual(plan.substitution,{id:'rare',qty:1});assert.equal(plan.consumeCrystal,false);assert.equal(recipe.materials[0].qty,2);assert.equal(R.craftPlan(recipe,inv,lookup,false).substitution,null)});
test('Crystal cannot substitute a Common material',()=>{assert.equal(R.craftPlan({materials:[{id:'a',qty:1}]},[],()=>({rarity:'Common'}),true).substitution,null)});
test('Crystal skips Rare or Epic cards the workbook excludes from Crafting Materials',()=>{
 const materials=['LT104','LT113','LT068'].map(id=>({id,qty:1}));
 const definitions={LT104:{rarity:'Epic',crafting:false},LT113:{rarity:'Epic',category:'Trade Good'},LT068:{rarity:'Rare',crafting:true}};
 assert.deepEqual(R.craftPlan({materials},[],id=>definitions[id],true).substitution,{id:'LT068',qty:1});
});
test('Crystal keeps the required Gold Ingot and can replace a later eligible material',()=>{
 const recipe={materials:[{id:'LT098',qty:1},{id:'LT045',qty:1}]};
 const result=R.craftPlan(recipe,[],()=>({rarity:'Rare'}),true);
 assert.deepEqual(result.materials,[{id:'LT098',qty:1}]);
 assert.deepEqual(result.substitution,{id:'LT045',qty:1});
});
test('Crystal is consumed only when the recipe explicitly requires it',()=>{assert.equal(R.craftPlan({consumeCrystal33621:true,materials:[{id:'a',qty:1}]},[],()=>({rarity:'Epic'}),true).consumeCrystal,true)});
test('feature adjacency requires a connected revealed tile',()=>{const g=game('Elara'),t=g.tiles['0,0'];g.tiles['1,0']={terrain:'Forest',edges:{W:true}};assert.equal(R.nearFeature(g,t),true);g.tiles['1,0'].edges.W=false;assert.equal(R.nearFeature(g,t),false)});
test('EQ068 stance binds a free named selection to one Encounter and rejects stale choices',()=>{
 const h='Elara',g=game(h);
 g.equipped[h]={Weapon:'EQ068'};R.state(g).encounterSerial=10;
 const stanceEncounter=R.encounter(g),body=R.body(g,h),actions=body.actions;
 assert.match(R.action(g,h,'STANCE',{stance:'1',stanceEncounter}).error,/Choose a Worldheart stance/);
 assert.match(R.action(g,h,'STANCE',{stance:'Frost',stanceEncounter:'older-encounter'}).error,/different Encounter/);
 assert.equal(R.hero(g,h).stance,undefined);
 assert.deepEqual(R.action(g,h,'STANCE',{stance:'Frost',stanceEncounter}),{stance:'Frost'});
 assert.equal(body.actions,actions);
 g.round++;
 assert.equal(R.encounter(g),stanceEncounter);
 assert.match(R.action(g,h,'STANCE',{stance:'Life',stanceEncounter}).error,/already chosen/);
 assert.equal(R.hero(g,h).stance,'Frost');
 R.state(g).encounterSerial++;
 assert.match(R.action(g,h,'STANCE',{stance:'Storm',stanceEncounter}).error,/different Encounter/);
 assert.deepEqual(R.action(g,h,'STANCE',{stance:'Storm',stanceEncounter:R.encounter(g)}),{stance:'Storm'});
 assert.equal(body.actions,actions);
});
test('Worldheart refresh clears one round cooldown, preserving Quest limits',()=>{const g=game('Garruk');g.equipped.Garruk={Weapon:'EQ068'};g.heroAbilityRuntime3362={round:{'Garruk::Bloodrage':1},quest:{'Garruk::Never Die':true}};const r=R.action(g,'Garruk','REFRESH',{key:'Garruk::Bloodrage',kind:'round'});assert.equal(r.refreshed,'Bloodrage');assert.equal(g.heroAbilityRuntime3362.round['Garruk::Bloodrage'],undefined);assert.equal(g.heroAbilityRuntime3362.quest['Garruk::Never Die'],true);assert.ok(R.action(g,'Garruk','REFRESH',{key:'Garruk::Bloodrage',kind:'round'}).error)});
test('cooldown synchronization replaces only the acting Hero’s round flags',()=>{const g=game('Aldric');g.partyHeroes=['Aldric','Lyra'];g.heroAbilityRuntime3362={round:{'Aldric::Old':1,'Lyra::Existing':1},quest:{'Aldric::Signature':true}};R.applyCooldowns(g,{round:{'Aldric::New':1,'Lyra::Forged':1},levelRound:{}},'Aldric');assert.deepEqual(g.heroAbilityRuntime3362.round,{'Lyra::Existing':1,'Aldric::New':1});assert.equal(g.heroAbilityRuntime3362.quest['Aldric::Signature'],true)});
test('paid Unlock and Interact cost Actions; Lockpick resolves the same interaction free',()=>{const g=game('Elara');g.tiles['0,0'].locked=true;g.tiles['0,0'].interaction={gold:7};g.gold=0;assert.ok(R.action(g,'Elara','INTERACT').error);assert.equal(R.action(g,'Elara','UNLOCK').cost,1);assert.equal(R.action(g,'Elara','INTERACT').gold,7);assert.equal(R.body(g,'Elara').actions,1);assert.equal(g.gold,7);const free=game('Elara');free.tiles['0,0'].locked=true;free.tiles['0,0'].interaction={gold:7};free.inventory.Elara=[{id:'LT026',qty:1}];assert.equal(R.action(free,'Elara','LOCKPICK').gold,7);assert.equal(R.body(free,'Elara').actions,3);assert.equal(R.owns(free,'Elara','LT026'),false)});
test('canonical public scripts exist and compile without duplicate root files',()=>{const fs=require('node:fs'),vm=require('node:vm');for(const name of ['index.html','hero-card-parity-33611.js','equipment-loot-parity-33612.js','hero-runtime-parity-3362.js','level-progression-3360.js','mechanics-rules-33621.js','mechanics-runtime-33621.js','stability-33621.js','sw-3365.js','sw-3361.js','status-rules-33627.js','status-runtime-33627.js','merchant-terrain-rules-33627.js','merchant-terrain-runtime-33627.js','location-quest-rules-33627.js','location-quest-runtime-33627.js','world-event-chain-rules-33627.js','world-event-chain-runtime-33627.js','healing-summons-rules-33627.js','healing-summons-runtime-33627.js']){assert.equal(fs.existsSync(name),false,name+' must have one canonical home');assert.ok(fs.existsSync('public/'+name),name)};for(const file of fs.readdirSync('public').filter(x=>x.endsWith('.js')))new vm.Script(fs.readFileSync('public/'+file,'utf8'),{filename:file});const html=fs.readFileSync('public/index.html','utf8');for(const [i,m]of [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].entries())if(m[1].trim())new vm.Script(m[1],{filename:'index.html inline '+i})});
test('explicit non-consumption text never consumes the Crystal',()=>{const recipe={rules:'Do not consume the Crystal of Creation.',materials:[{id:'rare',qty:1}]};assert.equal(R.craftPlan(recipe,[],()=>({rarity:'Rare'}),true).consumeCrystal,false);recipe.rules='Consume the Crystal of Creation.';assert.equal(R.craftPlan(recipe,[],()=>({rarity:'Rare'}),true).consumeCrystal,true)});
test('an explicitly consumed party-held Crystal is removed exactly once',()=>{const g=game('Aldric');g.partyQuestItems=['LT159'];assert.equal(R.consume(g,'Aldric','LT159'),true);assert.equal(R.owns(g,'Aldric','LT159'),false);assert.equal(R.consume(g,'Aldric','LT159'),false)});

test('LT141 paid Rest adds one Health for a living co-located carrier, including the resting Hero',()=>{
 const chalice={key:'loot:LT141',kind:'loot',id:'LT141',qty:1};
 for(const [carrier,placement,expected] of [
  ['Aldric',{},4],
  ['Lyra',{},4],
  ['Lyra',{x:1},3],
  ['Lyra',{hp:0},3],
  ['Lyra',{lost:true},3],
 ]){
  const g=game('Aldric');g.partyHeroes=['Aldric','Lyra'];g.hp=4;
  g.inventory={Aldric:[],Lyra:[],[carrier]:[{...chalice}]};
  Object.assign(g.lyra,placement);
  const result=R.action(g,'Aldric','REST',{maxHp:12});
  assert.deepEqual(result,{heal:expected,draw:0,cost:2,rations:false});
  assert.equal(g.hp,4+expected);assert.equal(g.actions,1);assert.deepEqual(g.inventory[carrier],[chalice]);
 }
});

test('LT141 uses the existing Rest cap, Health restrictions and activation receipt without stacking',()=>{
 const chalice={key:'loot:LT141',kind:'loot',id:'LT141',qty:1};
 const initial=game('Aldric');initial.partyHeroes=['Aldric','Lyra'];initial.actions=4;
 initial.inventory={Aldric:[{...chalice}],Lyra:[{...chalice}]};
 const g=structuredClone(initial),first=R.action(g,'Aldric','REST',{maxHp:12});
 assert.equal(first.heal,4);assert.equal(g.hp,5);assert.equal(g.actions,2);
 const settled=structuredClone(g);
 assert.equal(R.action(g,'Aldric','REST',{maxHp:12}).error,'Already Rested this turn.');
 assert.deepEqual(g,settled);
 g.round++;assert.equal(R.action(g,'Aldric','REST',{maxHp:12}).heal,4);
 const cap=structuredClone(initial);cap.hp=10;
 assert.equal(R.action(cap,'Aldric','REST',{maxHp:12}).heal,2);assert.equal(cap.hp,12);
 const blocked=structuredClone(initial);blocked.noHealUntilTurnEnd=true;
 assert.equal(R.action(blocked,'Aldric','REST',{maxHp:12}).heal,0);assert.equal(blocked.hp,initial.hp);
 const withered=structuredClone(initial);withered.conditions=['Withered'];
 assert.equal(R.action(withered,'Aldric','REST',{maxHp:12}).heal,1);
 const rations=structuredClone(initial);rations.conditions=['Regrouped'];rations.inventory.Aldric.push({id:'LT012',qty:1});
 const combined=R.action(rations,'Aldric','REST',{maxHp:12});
 assert.deepEqual(combined,{heal:6,draw:1,cost:2,rations:true});assert.deepEqual(rations.lootDiscard,['LT012']);
 assert.deepEqual(rations.inventory.Aldric,[chalice]);
});
