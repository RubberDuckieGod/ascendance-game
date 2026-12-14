const test=require('node:test'),assert=require('node:assert/strict');
const R=require('../public/blight-encounter-rules-33624.js'),O=require('../server/blight-outcome-rules-33624.js');
function fixture(severity=4){
 const g={partyHeroes:['Rowan','Aldric'],activeHero:'Rowan',round:1,phase:'Hero Phase',hp:9,actions:3,conditions:[],hero:{x:1,y:0},heroDeck:[],heroHand:[],heroDiscard:[],heroRuntimeStates:{Rowan:{hp:7,maxHp:9,actions:3,x:0,y:0,conditions:[],hand:[{id:'H005-001',uid:'rowan-1',name:'Bow',cost:1}],discard:[],deck:[{id:'H005-002',uid:'rowan-2',name:'Step',cost:1}]}},campaign:{currentQuest:'Q037',day:1,c4Blight:2},tiles:{'0,0':{name:'Grove',terrain:'Forest',enemies:[],revealed:true},'1,0':{name:'Road',terrain:'Road',enemies:[],revealed:true}},inventory:{Rowan:[],Aldric:[]},equipped:{},gold:25,xp:{Rowan:0,Aldric:0},levels:{Rowan:1,Aldric:1}};
 g.lootDeck=['LT001','LT055','LT056'];
 const p={card:{id:'EN061'},hero:'Rowan',origin:{x:0,y:0},severity,encounterSerial33621:1},choice=severity===2?{discardUid:'rowan-1'}:{};
 return {g,p,choice};
}
function stage({g,p,choice},damage){const game=structuredClone(g);const result=R.apply(game,p,choice,{damage:damage?((...args)=>damage(game,...args)):((h,n)=>{const st=R.heroState(game,h),hp=st.hp;st.hp=Math.max(0,hp-n);return hp-st.hp})});assert.equal(result.ok,true);return {game};}
for(const severity of [2,4,6,7])test(`Blight outcome accepts the exact authored Severity ${severity} transition without mutating its input`,()=>{
 const f=fixture(severity),before=structuredClone(f.g),out=stage(f),result=O.validate(f.g,f.p,f.choice,out);assert.equal(result.error,undefined);assert.deepEqual(result.trial,out.game);assert.deepEqual(f.g,before);assert.notEqual(result.trial,out.game);
});
test('Blight outcome requires its one Moonleaf transfer from authoritative stock',()=>{
 const f=fixture(),out=stage(f);
 assert.deepEqual(out.game.lootDeck,['LT001','LT056']);
 assert.equal(O.validate(f.g,f.p,f.choice,out).result.herbId,'LT055');
 out.game.lootDeck=structuredClone(f.g.lootDeck);
 assert.match(O.validate(f.g,f.p,f.choice,out).error,/lootDeck/);
});
test('Blight treats an omitted and an empty Search discard projection as equivalent',()=>{
 for(const savedEmpty of [false,true]){
  const f=fixture(2);
  if(savedEmpty)f.g.partySearchDiscard1058=[];
  const out=stage(f);
  if(savedEmpty)delete out.game.partySearchDiscard1058;
  else out.game.partySearchDiscard1058=[];
  const accepted=O.validate(f.g,f.p,f.choice,out);
  assert.equal(accepted.error,undefined);
  assert.equal(Object.hasOwn(accepted.trial,'partySearchDiscard1058'),savedEmpty);
  if(savedEmpty)assert.deepEqual(accepted.trial.partySearchDiscard1058,[]);
 }
});
test('Blight preserves a nonempty canonical Search discard and rejects changes to its cards',()=>{
 const f=fixture(2);
 const original=[{id:'SD001',uid:'cache-1'},{id:'SD044',uid:'lucky-1'}];
 f.g.partySearchDiscard1058=structuredClone(original);
 const untouched=O.validate(f.g,f.p,f.choice,stage(f));
 assert.equal(untouched.error,undefined);
 assert.deepEqual(untouched.trial.partySearchDiscard1058,original);
 for(const changed of [undefined,[],original.slice(1),[...original,{id:'SD001',uid:'cache-2'}],[...original].reverse()]){
  const out=stage(f);
  if(changed===undefined)delete out.game.partySearchDiscard1058;
  else out.game.partySearchDiscard1058=changed;
  assert.match(O.validate(f.g,f.p,f.choice,out).error,/partySearchDiscard1058/);
 }
 assert.deepEqual(f.g.partySearchDiscard1058,original);
});
test('Blight outcome accepts a consumed equipment Hazard protection with conserved resources',()=>{
 const f=fixture();f.g.equipped.Rowan={Armor:'EQ085'};
 const out=stage(f),accepted=O.validate(f.g,f.p,f.choice,out);
 assert.equal(accepted.error,undefined);
 assert.equal(accepted.trial.heroRuntimeStates.Rowan.hp,7);
 assert.equal(accepted.trial.heroRuntimeStates.Rowan.equipmentLoot33612.eq085Enc,R.token(f.g,f.p));
 delete out.game.heroRuntimeStates.Rowan.equipmentLoot33612.eq085Enc;
 assert.match(O.validate(f.g,f.p,f.choice,out).error,/Trailwise/);
});
test('Blight outcome accepts a damage Reaction with its exact card and Action cost',()=>{
 const f=fixture();f.g.heroRuntimeStates.Rowan.hand=[{id:'H003-008',uid:'reaction-1',name:'Protective Light',cost:1}];
 const out=stage(f,(g,h)=>{const st=g.heroRuntimeStates[h];st.discard.push(st.hand.shift());st.actions--;return 0});
 assert.equal(O.validate(f.g,f.p,f.choice,out).error,undefined);
});
for(const [label,mutate]of [
 ['Gold',g=>g.gold++],['XP',g=>g.xp.Rowan++],['Hero level',g=>g.levels.Rowan++],
 ['foreign Hero damage',g=>g.hp--],['excess damage',g=>g.heroRuntimeStates.Rowan.hp-=2],
 ['unrelated healing',g=>g.heroRuntimeStates.Rowan.hp=9],
 ['unpaid Actions',g=>g.heroRuntimeStates.Rowan.actions=2],
 ['Enemy spawn',g=>g.tiles['0,0'].enemies.push({id:'E001',hp:4})],
 ['unearned Patch',g=>g.tiles['0,0'].blightPatches33624=5],
 ['invented Loot',g=>g.inventory.Rowan.push({key:'loot:LT001',kind:'loot',id:'LT001',qty:1})],
 ['duplicate UID',g=>g.heroRuntimeStates.Rowan.hand.push(structuredClone(g.heroRuntimeStates.Rowan.hand[0]))],
 ['rewritten card',g=>g.heroRuntimeStates.Rowan.hand[0].cost=0],
 ['untriggered draw',g=>g.heroRuntimeStates.Rowan.hand.push(g.heroRuntimeStates.Rowan.deck.shift())],
 ['deck reorder',g=>{g.heroRuntimeStates.Rowan.deck.push(g.heroRuntimeStates.Rowan.hand.shift())}],
 ['teleport',g=>g.heroRuntimeStates.Rowan.x=1],
 ['unrelated Status',g=>g.heroRuntimeStates.Rowan.conditions.push('Guarded')]
])test(`Blight outcome rejects ${label} outside the authored transition`,()=>{const f=fixture(),out=stage(f);mutate(out.game);assert.ok(O.validate(f.g,f.p,f.choice,out).error);});
test('Blight outcome cannot prevent unavoidable damage even with equipment tracking',()=>{
 const f=fixture(7),out=stage(f,()=>0);out.game.heroRuntimeStates.Rowan.equipmentLoot33612={eq085Enc:'claimed'};assert.match(O.validate(f.g,f.p,f.choice,out).error,/Unavoidable/);
});
test('Blight outcome requires the selected hand card to remain in the discard',()=>{
 const f=fixture(2),out=stage(f),st=out.game.heroRuntimeStates.Rowan;st.hand.push(st.discard.pop());assert.ok(O.validate(f.g,f.p,f.choice,out).error);
});
test('Blight outcome does not accept a replayed receipt as a fresh encounter',()=>{
 const f=fixture(),out=stage(f);assert.match(O.validate(out.game,f.p,f.choice,out).error,/already resolved/);
});
test('Blight outcome preserves canonical authority envelopes and logs rather than accepting worker copies',()=>{
 const f=fixture();f.g.roomAuthority3300={seq:2};f.g.adventureLog=['canonical'];const out=stage(f);out.game.roomAuthority3300={seq:999,turnHero:'Aldric'};out.game.adventureLog=['local Encounter draw'];const result=O.validate(f.g,f.p,f.choice,out);assert.equal(result.error,undefined);assert.deepEqual(result.trial.roomAuthority3300,f.g.roomAuthority3300);assert.deepEqual(result.trial.adventureLog,['canonical']);
});
test('Blight outcome permits one WE014 healing suppression when an existing Phoenix Heart saves a fatal target',()=>{
 const f=fixture();f.g.heroRuntimeStates.Rowan.hp=1;f.g.campaign.activeEvent='WE014';f.g.tiles['0,0'].blightPatches33624=1;f.g.inventory.Aldric=[{key:'loot:LT157',kind:'loot',id:'LT157',qty:1}];
 const out=stage(f,(g,h)=>{g.heroRuntimeStates[h].hp=8;g.campaign.phoenixHeartSpent33612=true;g.tiles['0,0'].blightHealingSuppressedRound33624=String(g.round);return 0});
 const result=O.validate(f.g,f.p,f.choice,out);assert.equal(result.error,undefined);assert.equal(result.trial.tiles['0,0'].blightHealingSuppressedRound33624,'1');assert.equal(result.trial.heroRuntimeStates.Rowan.hp,8);
});
test('Blight outcome rejects a healing suppression meter change without any healing window',()=>{
 const f=fixture();f.g.campaign.activeEvent='WE014';f.g.tiles['0,0'].blightPatches33624=1;const out=stage(f);out.game.tiles['0,0'].blightHealingSuppressedRound33624='1';assert.match(O.validate(f.g,f.p,f.choice,out).error,/healing suppression/);
});
test('Blight outcome accepts only the known empty Equipment automatic-hit initializer',()=>{
 const f=fixture(),out=stage(f);out.game.equipmentAutoHit33613={lastRound:1,encounterUsed:{},roundUsed:{},movedRound:{},lastEmber:{}};assert.equal(O.validate(f.g,f.p,f.choice,out).error,undefined);out.game.equipmentAutoHit33613.roundUsed.invented=1;assert.match(O.validate(f.g,f.p,f.choice,out).error,/Equipment/);
});
test('EQ119 Blight accepts Last Ember from actual damage and preserves the triggering turn',()=>{
 const Status=require('../public/status-rules-33627.js');
 const f=fixture();
 f.g.equipped.Rowan={Weapon:'EQ119'};
 f.g.activeEncounter320={token:'wardblade-blight'};
 f.g.heroRuntimeStates.Rowan.hp=5;
 f.g.heroRuntimeStates.Rowan.statusActivation33627={start:'wardblade-wearer-turn'};
 const out=stage(f,(game,hero,amount)=>Status.heroDamage(game,hero,amount));
 assert.equal(out.game.heroRuntimeStates.Rowan.hp,4);
 const state=out.game.equipmentAutoHit33613;
 const ember={encounter:'wardblade-blight',armedToken:'wardblade-wearer-turn'};
 assert.deepEqual(state.lastEmber.Rowan,ember);
 assert.equal(state.encounterUsed['Rowan:EQ119:LastEmber'],ember.encounter);
 const accepted=O.validate(f.g,f.p,f.choice,out);
 assert.equal(accepted.error,undefined);
 assert.deepEqual(accepted.trial.equipmentAutoHit33613,state);
});
test('Blight outcome treats authored zero and empty UI initializers as canonical defaults',()=>{
 const f=fixture(),out=stage(f);
 Object.assign(out.game.campaign,{professionMastery3280:{Blacksmithing:0,Alchemy:0,Enchanting:0,Artificing:0},professionCraftedThisDowntime3280:{},downtimeActivities3252:{},researchPrep3252:{},downtimeActivityToken3252:'Q037:1:NONE'});
 out.game.extraTurns33621={used:{},active:{}};out.game.heroProfessions={Rowan:Object.fromEntries(['Blacksmithing','Alchemy','Enchanting','Artificing'].map(key=>[key,{tier:'I',progress:0}]))};
 const result=O.validate(f.g,f.p,f.choice,out);assert.equal(result.error,undefined);assert.equal(result.trial.heroProfessions,undefined);assert.equal(result.trial.campaign.professionMastery3280,undefined);assert.equal(result.trial.extraTurns33621,undefined);
});
for(const [label,edit]of [
 ['nonzero mastery',g=>g.campaign.professionMastery3280={Blacksmithing:1}],
 ['a free craft',g=>g.campaign.professionCraftedThisDowntime3280={Blacksmithing:true}],
 ['profession progress',g=>g.heroProfessions={Rowan:{Blacksmithing:{tier:'I',progress:1}}}],
 ['a free extra turn',g=>g.extraTurns33621={used:{},active:{Rowan:'LT150'}}]
])test(`Blight outcome does not accept ${label} as a UI default`,()=>{const f=fixture(),out=stage(f);edit(out.game);assert.ok(O.validate(f.g,f.p,f.choice,out).error);});

const PartyResources=require('../public/party-resources-v1058.js');
for(const severity of [2,4,6,7])test('Blight accepts only equivalent client/server view defaults at severity '+severity,()=>{
 const f=fixture(severity);f.g.partyResourceLimits1058={};f.g.partyResourceSources1058={scope:PartyResources.scope(f.g),battles:{},witness:null};
 Object.assign(f.g,{holdFast:false,holdFastHeroes:[],holdFastMoveProtected:{},holdFastInspiredGranted:{}});
 const out=stage(f);out.game.partyResourceLimits1058={lore:12,supply:9,setup:2};out.game.partyResourceSources1058.extra1058={};out.game.partyLore1058=0;
 delete out.game.holdFastHeroes;delete out.game.holdFastMoveProtected;delete out.game.holdFastInspiredGranted;
 const before=structuredClone(f.g),submitted=structuredClone(out.game),result=O.validate(f.g,f.p,f.choice,out);
 assert.equal(result.error,undefined);assert.deepEqual(result.trial.partyResourceLimits1058,{});assert.equal(result.trial.partyResourceSources1058.extra1058,undefined);assert.equal(result.trial.partyLore1058,undefined);assert.deepEqual(result.trial.holdFastHeroes,[]);assert.deepEqual(f.g,before);assert.deepEqual(out.game,submitted);
});
test('Blight accepts reverse default representation without rewriting canonical defaults',()=>{
 const f=fixture();Object.assign(f.g,{partyLore1058:0,partyEvidence1058:0,partySupplies33615:0,partyResourceLimits1058:{lore:12,supply:9,setup:2},partyResourceSources1058:{scope:PartyResources.scope(f.g),battles:{},witness:null,extra1058:{}}});
 const out=stage(f);for(const k of ['partyLore1058','partyEvidence1058','partySupplies33615','partyResourceLimits1058'])delete out.game[k];delete out.game.partyResourceSources1058.extra1058;
 Object.assign(out.game,{holdFastHeroes:[],holdFastMoveProtected:{},holdFastInspiredGranted:{}});
 const result=O.validate(f.g,f.p,f.choice,out);assert.equal(result.error,undefined);assert.deepEqual(result.trial.partyResourceLimits1058,f.g.partyResourceLimits1058);assert.equal(result.trial.partyLore1058,0);assert.deepEqual(result.trial.partyResourceSources1058.extra1058,{});assert.equal(result.trial.holdFastHeroes,undefined);
});
for(const [label,edit] of [
 ['minted Lore',g=>g.partyLore1058=1],
 ['minted Evidence',g=>g.partyEvidence1058=1],
 ['minted Supply',g=>g.partySupplies33615=1],
 ['raised cap',g=>g.partyResourceLimits1058={lore:13,supply:9,setup:2}],
 ['unknown limit',g=>g.partyResourceLimits1058={lore:12,supply:9,setup:2,bonus:1}],
 ['invented extras',g=>g.partyResourceSources1058.extra1058={searchRewards:{fake:{status:'available'}}}],
 ['fake Hold Fast target',g=>g.holdFastHeroes=['Rowan']],
 ['fake Hold Fast protection',g=>g.holdFastMoveProtected={Rowan:true}],
 ['fake Hold Fast inspiration',g=>g.holdFastInspiredGranted={Rowan:true}]
])test('Blight rejects '+label+' rather than normalizing it away',()=>{
 const f=fixture();f.g.partyResourceLimits1058={};f.g.partyResourceSources1058={scope:PartyResources.scope(f.g),battles:{},witness:null};
 const out=stage(f);edit(out.game);assert.ok(O.validate(f.g,f.p,f.choice,out).error);
});
test('Blight cannot remove a nonzero canonical resource or custom limit',()=>{
 const f=fixture();f.g.partyLore1058=4;f.g.partyResourceLimits1058={lore:10};
 const lost=stage(f);delete lost.game.partyLore1058;assert.ok(O.validate(f.g,f.p,f.choice,lost).error);
 const cap=stage(f);cap.game.partyResourceLimits1058={lore:12,supply:9,setup:2};assert.ok(O.validate(f.g,f.p,f.choice,cap).error);
});
test('Blight cannot clear active Hold Fast tracking',()=>{
 const f=fixture();Object.assign(f.g,{holdFast:true,holdFastHeroes:['Rowan'],holdFastMoveProtected:{Rowan:true},holdFastInspiredGranted:{Rowan:true}});
 const out=stage(f);delete out.game.holdFastMoveProtected;assert.ok(O.validate(f.g,f.p,f.choice,out).error);
});

for(const epoch of [0,3])for(const severity of [2,4,6,7])test('Blight accepts the canonical resource view projection at epoch '+epoch+' severity '+severity,()=>{
 const f=fixture(severity);if(epoch)f.g.questTransitionAuthority33626={epoch};
 f.g.partyResourceLimits1058={};f.g.partyResourceSources1058={scope:PartyResources.scope(f.g),battles:{},witness:null};
 const out=stage(f);PartyResources.applySnapshot(out.game,PartyResources.snapshot(f.g));
 const prior=structuredClone(f.g),submitted=structuredClone(out.game);
 const result=O.validate(f.g,f.p,f.choice,out);
 assert.equal(result.error,undefined);assert.equal(result.trial.partyResourceSpent1058,undefined);assert.equal(result.trial.partySupplySetupSpent1058,undefined);assert.equal(result.trial.partyResourceEpoch1058,undefined);assert.equal(result.trial.partyResourceSetupOpen1058,undefined);assert.deepEqual(f.g,prior);assert.deepEqual(out.game,submitted);
});
for(const [label,edit] of [
 ['invented spent receipt',g=>g.partyResourceSpent1058={READ_AHEAD:'fake'}],
 ['invented setup expenditure',g=>g.partySupplySetupSpent1058=1],
 ['reopened setup',g=>g.partyResourceSetupOpen1058=true],
 ['forged epoch',g=>g.partyResourceEpoch1058=4]
])test('Blight rejects '+label+' rather than treating it as a view default',()=>{
 const f=fixture();f.g.questTransitionAuthority33626={epoch:3};const out=stage(f);edit(out.game);assert.ok(O.validate(f.g,f.p,f.choice,out).error);
});
for(const [field,value] of [['partyResourceSpent1058',{READ_AHEAD:'receipt'}],['partySupplySetupSpent1058',1],['partyResourceSetupOpen1058',true],['partyResourceEpoch1058',4]])test('Blight cannot erase canonical '+field,()=>{
 const f=fixture();f.g.questTransitionAuthority33626={epoch:3};f.g[field]=value;
 const out=stage(f);delete out.game[field];assert.ok(O.validate(f.g,f.p,f.choice,out).error);
});


test('Blight accepts an empty Scout Kit discard projection without changing the canonical room',()=>{
 const f=fixture(),out=stage(f);out.game.explorationDiscard3304=[];
 const before=structuredClone(f.g),submitted=structuredClone(out.game),result=O.validate(f.g,f.p,f.choice,out);
 assert.equal(result.error,undefined);assert.equal(result.trial.explorationDiscard3304,undefined);
 assert.deepEqual(f.g,before);assert.deepEqual(out.game,submitted);
});
test('Blight preserves a canonical empty Location discard when the worker omits it',()=>{
 const f=fixture();f.g.explorationDiscard3304=[];const out=stage(f);delete out.game.explorationDiscard3304;
 const result=O.validate(f.g,f.p,f.choice,out);assert.equal(result.error,undefined);assert.deepEqual(result.trial.explorationDiscard3304,[]);
});
test('Blight cannot add, remove, replace or reorder Location discards',()=>{
 const f=fixture(),a={id:'L001'},b={id:'L002'};
 const invented=stage(f);invented.game.explorationDiscard3304=[a];assert.match(O.validate(f.g,f.p,f.choice,invented).error,/explorationDiscard3304/);
 f.g.explorationDiscard3304=[a,b];
 const exact=stage(f),result=O.validate(f.g,f.p,f.choice,exact);assert.equal(result.error,undefined);assert.deepEqual(result.trial.explorationDiscard3304,[a,b]);
 for(const value of [undefined,[],[a],[b,a],[a,{id:'L003'}],[a,b,{id:'L003'}]]){
  const out=stage(f);if(value===undefined)delete out.game.explorationDiscard3304;else out.game.explorationDiscard3304=value;
  assert.match(O.validate(f.g,f.p,f.choice,out).error,/explorationDiscard3304/);
 }
});

const TooAngry=require('../public/too-angry-to-fall-1061.js');
const Status=require('../public/status-rules-33627.js');
const physical='garruk-too-angry';
function garrukBlight(severity=4){
 const f=fixture(severity),{g,p}=f;
 g.partyHeroes[0]='Garruk';g.activeHero='Garruk';p.hero='Garruk';g.levels.Garruk=1;
 const actor=g.heroRuntimeStates.Garruk=g.heroRuntimeStates.Rowan;delete g.heroRuntimeStates.Rowan;
 actor.hp=1;actor.hand=[{id:'H012-014',uid:physical,name:'Too Angry to Fall',cost:1,speed:'Reaction'}];actor.deck=[];
 g.inventory.Garruk=g.inventory.Rowan;delete g.inventory.Rowan;
 return f;
}
function chooseTooAngry(f){
 const lossId=R.preview(f.g,f.p,f.choice).plan.token;
 return stage(f,(g,h,n,unavoidable)=>Status.heroDamage(g,h,n,{unavoidable,beforeDefeat:TooAngry.decideAtLethalDamage(g,{sourceId:'EN061',lossId,choose:()=>physical})}));
}
test('The Q039 Formula skips damage and leaves lethal Reactions and Hazard Equipment unspent',()=>{
 const f=garrukBlight(6),{g,p,choice}=f;
 p.hero='Aldric';g.activeHero='Aldric';g.hero={x:0,y:0};
 g.campaign.currentQuest='Q039';g.campaign.c34Quest={id:'Q039',flags:{}};
 g.partyQuestItems=['LT173'];g.equipped.Garruk={Armor:'EQ085'};
 const {plan}=R.preview(g,p,choice);
 assert.equal(plan.cureIgnored,true);
 assert.equal(O.canonicalTooAngry(g,plan).receipt,undefined);
 const out=stage(f,()=>assert.fail('the ignored Hazard reached the damage pipeline'));
 const settled=O.validate(g,p,choice,out);
 assert.equal(settled.error,undefined);
 assert.deepEqual(settled.trial.heroRuntimeStates.Garruk,g.heroRuntimeStates.Garruk);
 assert.equal(settled.trial[TooAngry.field],undefined);
 assert.equal(settled.trial.tiles['0,0'].blightPatches33624,undefined);
 assert.equal(R.bloomwardAvailable(settled.trial),false);
 assert.deepEqual(settled.trial.partyQuestItems,['LT173']);
 out.game.heroRuntimeStates.Garruk.equipmentLoot33612={eq085Enc:'Q039:1:0'};
 assert.ok(O.validate(g,p,choice,out).error);
});
test('Blight commits Garruk’s exact post-mitigation Too Angry to Fall receipt',()=>{
 for(const severity of [4,6]){
  const f=garrukBlight(severity),before=structuredClone(f.g),out=chooseTooAngry(f),result=O.validate(f.g,f.p,f.choice,out);
  assert.equal(result.error,undefined);assert.equal(result.trial.heroRuntimeStates.Garruk.hp,1);
  assert.equal(result.trial.heroRuntimeStates.Garruk.actions,2);
  assert.deepEqual(result.trial.heroRuntimeStates.Garruk.discard.map(card=>card.uid),[physical]);
  assert.equal(result.trial[TooAngry.field].sourceId,'EN061');assert.deepEqual(f.g,before);
 }
});
test('Blight cannot replay or forge a Too Angry to Fall payment',()=>{
 for(const mode of ['missing','wrong encounter','spent','prevented','unavoidable','bystander']){
  const valid=garrukBlight(),out=chooseTooAngry(valid);
  if(mode==='missing')delete out.game[TooAngry.field];
  if(mode==='wrong encounter')out.game[TooAngry.field].lossId='another encounter';
  if(mode==='spent')valid.g.asc329={used:{'Q037:H012-014':true}};
  if(mode==='prevented')valid.g.equipped={Garruk:{Armor:'EQ083'}};
  if(mode==='unavoidable')valid.p.severity=7;
  if(mode==='bystander'){
   valid.p.hero='Aldric';valid.p.severity=6;valid.g.hero={x:0,y:0};
  }
  assert.match(O.validate(valid.g,valid.p,valid.choice,out).error,/Too Angry to Fall/,mode);
 }
 const valid=garrukBlight(),declined=stage(valid);
 declined.game[TooAngry.field]=chooseTooAngry(valid).game[TooAngry.field];
 assert.match(O.validate(valid.g,valid.p,valid.choice,declined).error,/without its exact Reaction/);
 const unoffered=garrukBlight(7),direct=stage(unoffered);
 assert.equal(O.validate(unoffered.g,unoffered.p,unoffered.choice,direct).trial.heroRuntimeStates.Garruk.hp,0);
});

test('Blight only spends Too Angry to Fall after any applicable Rage Beyond Death has been used',()=>{
 const f=garrukBlight();
 (f.g.xp??={}).Garruk=11900;
 f.g.levels.Garruk=15;
 f.g.heroAbilityRuntime3362={round:{'Garruk::Fury Sustained':f.g.round}};
 const progress={quest:'Q012',hero:{Garruk:{used:{rageBeyondDeath:true}}}};
 for(const runtime of [undefined,progress,{quest:f.g.campaign.currentQuest,hero:{Garruk:{used:{}}}}]){
  f.g.campaign.levelRuntime3360=runtime;
  const output=chooseTooAngry(f);
  assert.match(O.validate(f.g,f.p,f.choice,output).error,/automatically prevented Blight hit/);
  assert.equal(f.g.heroRuntimeStates.Garruk.hand[0].uid,physical);
  assert.equal(f.g.heroRuntimeStates.Garruk.actions,3);
 }
 progress.quest=f.g.campaign.currentQuest;
 f.g.campaign.levelRuntime3360=progress;
 const allowed=O.validate(f.g,f.p,f.choice,chooseTooAngry(f));
 assert.equal(allowed.error,undefined);
 assert.equal(allowed.trial.heroRuntimeStates.Garruk.discard[0].uid,physical);
});

test('Blight accepts only equivalent empty Explorer’s Compass projection',()=>{
 const f=fixture(),out=stage(f);out.game.relicQuest3304={compassUsed:{}};
 assert.equal(O.validate(f.g,f.p,f.choice,out).error,undefined);
 out.game.relicQuest3304.compassUsed.Rowan=f.g.round;
 assert.match(O.validate(f.g,f.p,f.choice,out).error,/relicQuest3304/);
 f.g.relicQuest3304={compassUsed:{Rowan:f.g.round}};
 const loss=stage(f);delete loss.game.relicQuest3304;
 assert.match(O.validate(f.g,f.p,f.choice,loss).error,/relicQuest3304/);
});

test('Bystander Too Angry to Fall requires the separately authenticated matching Blight receipt',()=>{
 const f=garrukBlight(6);
 f.p.hero='Aldric';f.g.hero={x:0,y:0};
 const out=chooseTooAngry(f),candidate=O.canonicalTooAngry(f.g,R.preview(f.g,f.p,f.choice).plan).receipt;
 assert.equal(candidate.cardUid,physical);
 assert.match(O.validate(f.g,f.p,f.choice,out).error,/Garruk’s owner/);
 assert.match(O.validate(f.g,f.p,f.choice,out,{authorizedBystander:{...candidate,lossId:'different encounter'}}).error,/Garruk’s owner/);
 const accepted=O.validate(f.g,f.p,f.choice,out,{authorizedBystander:candidate});
 assert.equal(accepted.error,undefined);
 assert.equal(accepted.trial.heroRuntimeStates.Garruk.hp,1);
 assert.equal(accepted.trial.heroRuntimeStates.Garruk.actions,2);
 assert.deepEqual(accepted.trial[TooAngry.field],candidate);
 assert.deepEqual(accepted.trial.heroRuntimeStates.Garruk.discard.map(card=>card.uid),[physical]);
});

test('Blight uses the canonical mitigation order for consumed Protected and partially spent Barrier metadata',()=>{
 for(const status of ['Protected','Barrier']){
  const f=garrukBlight(6);
  f.p.hero='Aldric';f.g.hero={x:0,y:0};
  const actor=f.g.heroRuntimeStates.Garruk;
  actor.conditions=[status==='Barrier'?{name:'Barrier',remaining:2}:status];
  actor.statusDurations33628={[status]:{source:'fixture-protection',round:f.g.round},Other:{source:'untouched'}};
  const out=stage(f,(g,h,n)=>Status.heroDamage(g,h,n,{}));
  const accepted=O.validate(f.g,f.p,f.choice,out);
  assert.equal(accepted.error,undefined);
  const saved=accepted.trial.heroRuntimeStates.Garruk;
  assert.equal(saved.hp,1);
  assert.deepEqual(saved.conditions,status==='Barrier'?[{name:'Barrier',remaining:1}]:[]);
  assert.equal(Object.hasOwn(saved.statusDurations33628,status),status==='Barrier');
  delete out.game.heroRuntimeStates.Garruk.statusDurations33628.Other;
  assert.match(O.validate(f.g,f.p,f.choice,out).error,/unrelated Status duration/);
 }
});

test('A detached Blight result after reconnect keeps the server’s roster projections',()=>{
 const f=fixture(4);
 f.g.campaign.roster=['Rowan','Aldric'];f.g.campaignRoster32534=['Rowan','Aldric'];
 const out=stage(f);
 out.game.campaign.roster.push('Seraphine');out.game.campaignRoster32534.push('Seraphine');
 const accepted=O.validate(f.g,f.p,f.choice,out);
 assert.equal(accepted.error,undefined);
 assert.deepEqual(accepted.trial.campaign.roster,['Rowan','Aldric']);
 assert.deepEqual(accepted.trial.campaignRoster32534,['Rowan','Aldric']);
 assert.deepEqual(accepted.trial.partyHeroes,f.g.partyHeroes);
});

test('Trailwise stops a lethal EN061 callback before Too Angry to Fall can spend its physical Reaction',()=>{
 const f=garrukBlight(4),{g,p,choice}=f;
 g.equipped.Garruk={Armor:'EQ085'};
 const plan=R.preview(g,p,choice).plan;
 assert.match(O.canonicalTooAngry(g,plan).error,/automatically prevented/);
 let callbacks=0;
 const out=stage(f,()=>{callbacks++;throw Error('No damage callback is legal after Trailwise')});
 assert.equal(callbacks,0);
 assert.equal(out.game.heroRuntimeStates.Garruk.hp,1);
 assert.equal(out.game.heroRuntimeStates.Garruk.equipmentLoot33612.eq085Enc,plan.token);
 assert.deepEqual(out.game.heroRuntimeStates.Garruk.hand,g.heroRuntimeStates.Garruk.hand);
 assert.equal(O.validate(g,p,choice,out).error,undefined);
 g.heroRuntimeStates.Garruk.equipmentLoot33612={eq085Enc:plan.token};
 const eligible=O.canonicalTooAngry(g,plan);
 assert.equal(eligible.error,undefined);
 assert.equal(eligible.receipt.cardUid,physical);
});
