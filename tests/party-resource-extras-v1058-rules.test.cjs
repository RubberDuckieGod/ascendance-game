'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),R=require('../public/party-resources-v1058.js'),C=require('../public/party-resource-extras-v1058.js');
const fresh=(id='Q014')=>({round:1,phase:'Hero Phase',partyHeroes:['Aldric'],hp:12,maxHp:12,hero:{x:0,y:0},partyLore1058:5,partySupplies33615:3,partyEvidence1058:0,campaign:{currentQuest:id,instanceId32537:'new-test',activeEvent:'WE006',genericQuest:{id,flags:{},counters:{evidence:0,suspicion:0}}},tiles:{'0,0':{id:'L051',terrain:'Settlement',traits:['Urban','Hub'],edges:{E:1},enemies:[]},'1,0':{id:'L084',terrain:'Ruins',traits:['Ancient'],edges:{W:1,E:1},enemies:[]},'2,0':{id:'L025',terrain:'Ruins',edges:{W:1},enemies:[]}},searchDeck:[{id:'SD001',elig:['Any']},{id:'SD003',elig:['Forest']},{id:'SD013',elig:['Ruins']},{id:'SD002',elig:['Any']}],heroHand:[{id:'card'}],heroDiscard:[],heroDeck:[],pool:[]});
const eq=assert.deepEqual,ok=assert.ok;
test('WE003 penalty once per attempt, zero floor',()=>{const g=fresh('Q007');g.campaign.activeEvent='WE003';R.beginQuest(g,0);eq(C.setup(g).spent,1);eq(C.setup(g).spent,0);eq(g.partySupplies33615,2);R.beginQuest(g,1);eq(C.setup(g).spent,1);g.partySupplies33615=0;R.beginQuest(g,2);eq(C.setup(g).spent,0);});
test('L084 eligible draw, cancellation restores the same two offers',()=>{const g=fresh();C.revealExtra(g,g.tiles['1,0'],'search');let a=C.drawTwo(g,'Aldric','1,0',x=>x);eq(a.pending.cards.map(c=>c.id),['SD001','SD013']);let p=C.chooseSearch(g,a.pending,'Aldric',1).pending;eq(p.consumeSearch,false);const returned=C.settleSearch(g,p,true,x=>x);eq(returned.pending.cards.map(c=>c.id),['SD001','SD013']);ok(C.settleSearch(g,p,false,x=>x).error);p=C.chooseSearch(g,returned.pending,'Aldric',0).pending;eq(p.card.id,'SD001');});
test('L084 resolves one and discards exactly one without using Search limit',()=>{const g=fresh();C.revealExtra(g,g.tiles['1,0'],'search');const a=C.drawTwo(g,'Aldric','1,0',x=>x);const p=C.chooseSearch(g,a.pending,'Aldric',1).pending;C.settleSearch(g,p,false,x=>x);eq(g.partySearchDiscard1058.map(c=>c.id),['SD013']);eq(g.searchDeck.map(c=>c.id),['SD002','SD003','SD001']);eq(g.tiles['1,0'].searchCount,undefined);ok(C.drawTwo(g,'Aldric','1,0',x=>x).error);});
test('entry trap reroll before damage',()=>{const g=fresh();g.hero={x:2,y:0};C.entry(g,'Aldric',{x:1,y:0},g.hero,()=>1);const p=C.pending(g);eq(p.source,'L025_TRAP');eq(R.execute(g,{id:'reroll',use:'SECOND_INTERPRETATION'},{actor:'Aldric',pending:p,roll:()=>6}).spent,2);eq(C.finishRoll(g,'Aldric').roll,6);eq(g.hp,12);eq(C.entry(g,'Aldric',{x:1,y:0},g.hero,()=>1).length,0);});
test('spore hazard status and threshold',()=>{const g=fresh();g.tiles['2,0'].id='L028';g.hero={x:2,y:0};C.entry(g,'Aldric',{x:1,y:0},g.hero,()=>2);ok(C.finishRoll(g,'Aldric').heroChanged);eq(g.conditions,['Poisoned']);});
test('WE006 first objective plus separate EN035 and testimony',()=>{const g=fresh();g.partyQuestItems=['LT162'];R.award(g,'evidence',1,'search','L054');ok(C.evidenceGain(g,0,'search').ignored);eq(g.campaign.genericQuest.counters.suspicion,0);eq(C.evidenceGain(g,0,'another').changed,false);ok(C.suspicion(g,'encounter','EN035-1').changed);eq(g.campaign.genericQuest.counters.suspicion,1);eq(C.suspicion(g,'encounter','EN035-1').changed,false);});
test('EN067 Supply vs read-only inspect',()=>{const g=fresh(),p={card:{id:'EN067'},severity:3,encounterSerial33621:1};g.pool=[{id:'L001'},{id:'L002'},{id:'L003'}];const a=C.applyChoice(g,p,{kind:'inspect',fingerprint:JSON.stringify(g.pool)},'Aldric');eq(a.granted,0);eq(g.pool.map(x=>x.id),['L001','L002','L003']);const h=fresh();ok(C.applyChoice(h,p,{kind:'supply'},'Aldric').granted===1);});
test('EN053 all Heroes discard or no payment',()=>{const g=fresh(),p={card:{id:'EN053'},severity:5,encounterSerial33621:1};ok(C.applyChoice(g,p,{kind:'discard',cards:{}},'Aldric').error);eq(g.heroHand.length,1);const r=C.applyChoice(g,p,{kind:'discard',cards:{Aldric:0}},'Aldric');eq(r.granted,1);eq(g.heroHand.length,0);ok(C.ext(g).searchRewards['1']);});
test('EN045 escort gives Supply only at an Urban Hub',()=>{const g=fresh();g.hero={x:1,y:0};const p={card:{id:'EN045'},severity:3,encounterSerial33621:2};eq(C.applyChoice(g,p,{kind:'escort'},'Aldric').granted,0);eq(C.escortArrival(g,'Aldric').granted,0);g.hero={x:0,y:0};eq(C.escortArrival(g,'Aldric').granted,1);eq(C.escortArrival(g,'Aldric').granted,0);});

const {handle}=require('../server/party-resource-room-v1058.js');
const rollGame=()=>({round:1,phase:'Hero Phase',campaign:{currentQuest:'Q013',instanceId32537:'t'},partyHeroes:['Aldric'],hero:{x:0,y:0},hp:10,partyLore1058:4,partySupplies33615:3,tiles:{'0,0':{id:'L025',enemies:[]}}});
test('Dormant Sentinel is not spawned as a hostile figure; one Lore only',()=>{const g=rollGame(),p={hero:'Aldric',severity:1,card:{id:'EN055'},encounterSerial33621:1,origin:{x:0,y:0}};assert.equal(C.resolveSpecial(g,p,{kind:'immediate'},'Aldric').granted,1);assert.equal(g.tiles['0,0'].enemies.length,0);assert.ok(C.resolveSpecial(g,p,{kind:'immediate'},'Aldric').error);});
test('Authoritative hazard keep checks actor and replays without damage or Lore duplication',()=>{const g=rollGame();C.enqueue(g,'Aldric','L025_TRAP','0,0','t',()=>2);const r={latestState:{game:g},adventureStarted:true,explorePending3305:{}};const env={actor:'Aldric',turn:{phase:'Hero Phase',turnHero:'Aldric',actions:{Aldric:2},passed:{}},downed:()=>false,roll:()=>6};const cmd={id:'haz-1',hero:'Aldric',scope:R.scope(g),round:1,op:'COMMIT',use:'HAZARD_KEEP'};assert.ok(handle(r,{...cmd,hero:'Lyra'},env).error);assert.equal(handle(r,cmd,env).changed,true);assert.equal(r.latestState.game.hp,8);assert.equal(r.latestState.game.partyLore1058,4);assert.equal(handle(r,cmd,env).duplicate,true);assert.equal(r.latestState.game.hp,8);});
test('Authoritative Second Interpretation rerolls before damage and spends two Lore only',()=>{const g=rollGame();C.enqueue(g,'Aldric','L025_TRAP','0,0','t',()=>2);const r={latestState:{game:g},adventureStarted:true,explorePending3305:{}};const env={actor:'Aldric',turn:{phase:'Hero Phase',turnHero:'Aldric',actions:{Aldric:2},passed:{}},downed:()=>false,roll:()=>6};const cmd={id:'haz-2',hero:'Aldric',scope:R.scope(g),round:1,op:'COMMIT',use:'SECOND_INTERPRETATION'};assert.equal(handle(r,cmd,env).changed,true);assert.equal(r.latestState.game.hp,10);assert.equal(r.latestState.game.partyLore1058,2);assert.equal(handle(r,cmd,env).duplicate,true);});
test('Resource snapshots preserve unresolved hazard on reconnect',()=>{const g=rollGame();C.enqueue(g,'Aldric','L025_TRAP','0,0','t',()=>2);const next=rollGame();R.applySnapshot(next,R.snapshot(g));assert.equal(C.pending(next).result,2);assert.equal(C.pending(next).actor,'Aldric');});

test('WE006 Encounter, paid suspect, and next Quest share a single testimony waiver per Quest', () => {
 const S=require('../public/party-resource-sources-v1058.js');
 const g=fresh('Q016');
 g.partyQuestItems=[{id:'LT162',qty:1}];
 g.campaign.genericQuest.flags.suspects={L051:{type:'Innocent'}};
 assert.deepEqual(C.suspicion(g,'encounter','EN035-7'),{changed:true,ignored:true,suspicion:0});
 assert.equal(S.question(g,'Aldric').suspicion,1);
 assert.equal(C.suspicion(g,'encounter','EN035-7').changed,false);
 const next=fresh('Q017');
 next.partyQuestItems=structuredClone(g.partyQuestItems);
 assert.deepEqual(C.suspicion(next,'first','LT163'),{changed:true,ignored:true,suspicion:0});
 assert.deepEqual(next.partyQuestItems,g.partyQuestItems);
 next.campaign.activeEvent='WE007';
 assert.equal(C.suspicion(next,'encounter','out-of-scope').changed,false);
});

test('Unnatural Silence draws only from the eligible owner’s deck or discard',()=>{
 const g=fresh();
 g.partyHeroes=['Aldric','Lyra','Rowan','Seraphine'];
 g.heroHand=[{id:'H001-001',uid:'aldric-held'}];
 g.heroDeck=[{id:'H001-002',uid:'aldric-draw'}];
 g.lyra={hp:0};g.lyraDeck=[{id:'H002-001',uid:'lyra-downed'}];g.lyraHand=[];
 g.heroRuntimeStates={Rowan:{hp:8,deck:[],hand:[],discard:[{id:'H005-001',uid:'rowan-reshuffled'}]}};
 g.seraphine={hp:11};g.seraphineDeck=[];g.seraphineDiscard=[];g.seraphineHand=[];
 eq(C.unnaturalSilence(g,()=>0.5),{Aldric:1,Rowan:1,Seraphine:0});
 eq(g.heroHand.map(card=>card.uid),['aldric-held','aldric-draw']);
 eq(g.heroDeck,[]);
 eq(g.lyraDeck.map(card=>card.uid),['lyra-downed']);
 eq(g.lyraHand,[]);
 eq(g.heroRuntimeStates.Rowan.hand.map(card=>card.uid),['rowan-reshuffled']);
 eq(g.heroRuntimeStates.Rowan.discard,[]);
 eq(g.seraphineHand,[]);
});

test('Old Kingdom Inscription draws from the searching Hero’s discard and honors recovery restrictions',()=>{
 const g=fresh('Q003');
 g.hp=10;
 g.conditions=['Diseased'];
 g.heroDiscard=[{id:'H001-002',uid:'inscription-recycled'}];
 eq(C.oldKingdomInscription(g,'Aldric',{id:'L005'},()=>0.5),{drawn:1,recovered:0});
 eq(g.heroHand.at(-1).uid,'inscription-recycled');
 eq(g.heroDiscard,[]);
 g.conditions=[];
 g.noHealUntilTurnEnd=true;
 eq(C.oldKingdomInscription(g,'Aldric',{id:'L005'}),{drawn:0,recovered:0});
 g.noHealUntilTurnEnd=false;
 eq(C.oldKingdomInscription(g,'Aldric',{id:'L005'}),{drawn:0,recovered:1});
 eq(g.hp,11);
 eq(g.heroHand.length,2);
});

test('Enemy Scouts uses the selected band and the actual living-party Scout roster',()=>{
 const effects=require('../public/encounter-effects-v1070.js');
 const g=fresh('Q003');
 g.partyHeroes=['Aldric','Lyra','Seraphine','Rowan'];
 g.lyra={hp:8};g.seraphine={hp:11};g.heroRuntimeStates={Rowan:{hp:9}};
 const bands=[1,3,5,7];
 const counts=(id,expressions=[])=>{
  const [a,b,c,d]=expressions;
  return bands.map(severity=>effects.scoutCount(g,{card:{id,a,b,c,d},severity}));
 };
 eq(counts('EN002',['1 E002','2 E002','2 E002 + 1 E004','1 E006 + 2 E002']),[0,0,1,0]);
 eq(counts('EN006',['Lose an Action','1 E001','1 E012','Place 2 Snares; 1 E012 + 1 E004']),[0,0,0,1]);
 eq(counts('EN008',['Draw Loot','Give Gold','Escort them through 1 E001 + 1 E004 to gain +1 Reputation','1 E006 + 2 E001']),[0,0,1,0]);
 eq(counts('EN010'),[0,0,0,1]);
 eq(counts('EN011'),[0,0,1,0]);
 eq(counts('EN022'),[3,1,0,1]);
 eq(counts('EN023'),[0,0,3,3]);
 eq(counts('EN030'),[0,0,0,0]);
 g.lyra.hp=0;g.seraphine.hp=0;g.heroRuntimeStates.Rowan.hp=0;
 eq(counts('EN003'),[1,1,1,1]);
 eq(counts('EN023'),[0,0,0,0]);
 eq(counts('EN026'),[1,1,0,1]);
});

test('Enemy Scouts applies the optional reward once and reshuffles only the chosen Hero’s discard',()=>{
 const g=fresh('Q003');
 g.partyHeroes=['Aldric','Lyra','Rowan'];
 g.lyra={hp:0};g.lyraHand=[];g.lyraDeck=[{id:'H002-001',uid:'unavailable'}];
 g.heroDiscard=[{id:'H001-002',uid:'aldric-unrelated'}];
 g.heroRuntimeStates={Rowan:{hp:8,deck:[],hand:[],discard:[{id:'H005-001',uid:'rowan-scautom'}]}};
 const pending={card:{id:'EN003'},severity:1,enemyScouts1061:{owner:'Aldric',decision:null}};
 eq(C.enemyScoutsOffer(g,pending),{owner:'Aldric',heroes:['Aldric','Rowan'],count:1,severity:1});
 ok(C.chooseEnemyScouts(g,pending,'Rowan','Rowan','wrong-owner').error);
 ok(C.chooseEnemyScouts(g,pending,'Aldric','Lyra','wrong-recipient').error);
 const chosen=C.chooseEnemyScouts(g,pending,'Aldric','Rowan','choose',()=>0.5);
 eq(chosen,{id:'choose',recipient:'Rowan',drawn:1,severity:1,scouts:1});
 eq(g.heroRuntimeStates.Rowan.hand.map(card=>card.uid),['rowan-scautom']);
 eq(g.heroRuntimeStates.Rowan.discard,[]);
 eq(g.heroDiscard.map(card=>card.uid),['aldric-unrelated']);
 eq(g.lyraHand,[]);
 eq(C.chooseEnemyScouts(g,pending,'Aldric','Rowan','choose'),{duplicate:true,...chosen});
 eq(C.enemyScoutsOffer(g,pending),null);
});

test('SD081 uses one saved same-Round receipt and leaves legacy Search modifiers alone',()=>{
 const before=fresh(),after=structuredClone(before);
 before.searchNextEncounterMod=after.searchNextEncounterMod=-1;
 assert.equal(C.grantVillageScout(before).round,1);
 assert.equal(C.villageScoutCount(before),1);
 C.preserveVillageScout(before,after);
 assert.equal(C.villageScoutCount(after),1);
 const nextRound={...structuredClone(before),round:2};
 const nextQuest={...structuredClone(before),campaign:{...before.campaign,currentQuest:'Q015'}};
 for(const changed of [nextRound,nextQuest]){
  assert.equal(C.villageScoutCount(changed),0);
  C.preserveVillageScout(before,changed);
  assert.equal(changed.villageScout1061,undefined);
 }
 const freshAttempt=structuredClone(before);
 C.preserveVillageScout(before,freshAttempt,true);
 assert.equal(freshAttempt.villageScout1061,undefined);
 assert.equal(C.reduceVillageScoutSeverity(1,C.villageScoutCount(after)),1);
 assert.equal(C.reduceVillageScoutSeverity(4,C.takeVillageScout(after)),3);
 assert.equal(C.takeVillageScout(after),0);
 assert.equal(after.searchNextEncounterMod,-1);
});

test('SD093 qualifies authored Goblin Travel cards by printed title or exclusively Goblin bands',()=>{
 const D=require('../public/encounter-deck-rules-33624.js');
 assert.deepEqual([...new Set(D.catalog().filter(D.isGoblinTravelEncounter).map(card=>card.id))],
  ['EN001','EN002','EN003','EN009','EN015','EN022','EN023','EN024','EN026']);
 for(const id of ['EN004','EN005','EN008','EN025','EN999']){
  assert.equal(D.isGoblinTravelEncounter({id,name:'Goblin',a:'1 E001',b:'1 E001',c:'1 E001',d:'1 E001'}),false);
 }
});

test('SD093 retains stock across non-Goblin draws and preserves one same-Round reduction',()=>{
 const game=fresh('Q003');
 assert.equal(C.grantTravelReduction(game,'SD093').round,1);
 assert.equal(C.takeSupplyRoute(game,{id:'EN005'},'rolled'),0);
 assert.equal(C.takeSupplyRoute(game,{id:'EN004'},'fixed'),0);
 assert.equal(C.takeSupplyRoute(game,{id:'EN001'},undefined),0);
 assert.equal(C.travelReductionCount(game,'SD093'),1);
 const next=structuredClone(game);
 for(const changed of [{...next,round:2},{...next,campaign:{...next.campaign,currentQuest:'Q004'}}]){
  assert.equal(C.takeSupplyRoute(changed,{id:'EN001'},'rolled'),0);
  C.preserveTravelReductions(game,changed);
  assert.equal(changed.supplyRoute1061,undefined);
 }
 C.preserveTravelReductions(game,next);
 const receipt=C.takeSupplyRoute(next,{id:'EN001'},'fixed');
 assert.equal(receipt,1);
 assert.equal(C.reduceVillageScoutSeverity(1,receipt),1);
 assert.equal(C.reduceVillageScoutSeverity(4,receipt),3);
 assert.equal(C.takeSupplyRoute(next,{id:'EN001'},'rolled'),0);
 assert.equal(C.travelReductionTotal({villageScoutReduction1061:1,goblinPatrolScheduleReduction1061:1,supplyRouteReduction1061:receipt}),3);
});

test('SD089 holds one exact physical Search card for its Hero through a new Round, then discards it on either Severity mode',()=>{
 for(const mode of ['rolled','fixed']){
  const before=fresh('Q003'),card={id:'SD089',uid:'physical-war-plans'};
  assert.deepEqual(C.keepWarPlans(before,'Aldric',card),{hero:'Aldric',card});
  assert.equal(C.keepWarPlans(before,'Aldric',card),null);
  const current=fresh('Q004');
  current.round=2;current.searchDeck=[card,{id:'SD001'}];
  C.preserveWarPlans(before,current);
  assert.deepEqual(current.searchDeck.map(row=>row.id),['SD001']);
  assert.deepEqual(C.warPlans(current),{hero:'Aldric',card});
  const pending={severityMode:mode,severity:3,card:{id:'EN001',a:'Low',b:'Mid'}};
  assert.equal(C.canDiscardWarPlans(current,'Lyra',pending),false);
  assert.ok(C.discardWarPlans(current,'Aldric',{...pending,severityMode:'scripted'}).error);
  assert.deepEqual(C.discardWarPlans(current,'Aldric',pending),{cardId:'SD089',severity:1,reduction:2});
  assert.deepEqual([pending.severity,pending.text,pending.warPlansReduction1061],[1,'Low',2]);
  assert.deepEqual(current.partySearchDiscard1058,[card]);
  assert.equal(C.travelReductionTotal(pending),2);
  assert.equal(C.warPlans(current),null);
  assert.ok(C.discardWarPlans(current,'Aldric',pending).error);
  C.preserveWarPlans(current,before);
  assert.equal(C.warPlans(before),null);
 }
});
