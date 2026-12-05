'use strict';const {test}=require('node:test'),assert=require('node:assert/strict'),C=require('../public/party-resource-extras-v1058.js');
function game(){return {round:1,phase:'Hero Phase',partyHeroes:['Aldric','Lyra'],hp:7,actions:3,hero:{x:0,y:0},lyra:{hp:5,actions:1,x:0,y:0},gold:20,reputation:0,tiles:{'0,0':{id:'L001',enemies:[]}},encDiscard:[],partyResourceEpoch1058:1,campaign:{currentQuest:'Q001',instanceId32537:'c',questStatus:{Q001:'Available',Q002:'Available'}}}}
const pending=(severity=3)=>({hero:'Lyra',card:{id:'EN019',name:'Lost Child'},severity,encounterSerial33621:1,origin:{x:0,y:0}});
test('second player draws Lost Child; severity 3–4 defers reward and Action to that Hero next Quest',()=>{const g=game();assert.equal(C.resolveSpecial(g,pending(),{kind:'immediate'},'Lyra').queued,true);assert.equal(g.gold,20);assert.equal(g.reputation,0);assert.equal(g.lyra.actions,1);assert.equal(C.lostChildOffers(g,'Lyra').length,0);assert.ok(C.resolveSpecial(g,pending(),{kind:'immediate'},'Lyra').error);const next=structuredClone(g);next.campaign.currentQuest='Q002';next.partyResourceEpoch1058=2;C.setupLostChild(g,next);assert.equal(C.lostChildOffers(next,'Aldric').length,0);const [id]=C.lostChildOffers(next,'Lyra');assert.ok(id);assert.ok(C.lostChildSearch(next,'Aldric',id).error);assert.equal(C.lostChildSearch(next,'Lyra',id).resolved,true);assert.equal(next.lyra.actions,0);assert.equal(next.actions,3);assert.equal(next.gold,30);assert.equal(next.reputation,1);assert.ok(C.lostChildSearch(next,'Lyra',id).error)});
test('severity 1–2 gives Reputation immediately to party, without Action cost',()=>{const g=game();assert.equal(C.resolveSpecial(g,pending(2),{kind:'immediate'},'Lyra').changed,true);assert.equal(g.reputation,1);assert.equal(g.gold,20);assert.equal(g.lyra.actions,1)});
test('unclaimed next-Quest search expires and no Action leaves it unchanged',()=>{const g=game();C.resolveSpecial(g,pending(),{kind:'immediate'},'Lyra');const next=structuredClone(g);next.campaign.currentQuest='Q002';next.partyResourceEpoch1058=2;C.setupLostChild(g,next);const [id]=C.lostChildOffers(next,'Lyra');next.lyra.actions=0;assert.ok(C.lostChildSearch(next,'Lyra',id).error);assert.equal(next.gold,20);const third=structuredClone(next);third.campaign.currentQuest='Q003';third.partyResourceEpoch1058=3;C.setupLostChild(next,third);assert.equal(C.lostChildOffers(third,'Lyra').length,0)});

const Effects=require('../public/encounter-effects-v1070.js');
const Patrol=require('../public/scout-patrol-1061.js');
const Terrain=require('../public/merchant-terrain-rules-33627.js');
function rescue(severity){
 const g=game();
 Object.assign(g.tiles['0,0'],{terrain:'Forest',name:'Forest Path',revealed:true});
 const out=Effects.resolve(g,pending(severity),{}, {makeEnemy:id=>({workbookId:id,name:id==='E020'?'Wolf':'Dire Wolf',hp:id==='E020'?7:14})});
 assert.ok(out.game,out.error);
 return out.game;
}

test('Lost Child is drawn on Forest, Road and Settlement and skips other Terrain without disturbing the deck',()=>{
 const cards=[{id:'EN019'},{id:'EN030'}];
 for(const terrain of ['Forest','Road','Settlement'])assert.equal(Terrain.eligibleEncounterIndex(cards,{terrain}),0);
 assert.equal(Terrain.eligibleEncounterIndex(cards,{terrain:'Village',traits:['Settlement']}),0);
 assert.equal(Terrain.eligibleEncounterIndex(cards,{terrain:'Hills',traits:['Outdoor']}),1);
 assert.deepEqual(cards.map(card=>card.id),['EN019','EN030']);
});

test('Lost Child scales the Common Wolf and preserves the Elite Dire Wolf in all party sizes',()=>{
 for(const size of [1,2,3,4]){
  assert.deepEqual(Patrol.roster(2,size,'EN019'),Array(Math.max(1,size-1)).fill('E020'));
  assert.deepEqual(Patrol.roster(3,size,'EN019'),['E021',...Array(size-1).fill('E020')]);
 }
 assert.equal(Effects.supports(pending(2)),false);
 assert.equal(Effects.supports(pending(4)),false);
});

for(const severity of [5,7])test(`Lost Child Severity ${severity} awards Reputation only after every bound Beast has been defeated`,()=>{
 const g=rescue(severity),enemies=[...g.tiles['0,0'].enemies];
 assert.deepEqual(enemies.map(enemy=>enemy.workbookId),severity===5?['E020']:['E021','E020']);
 assert.equal(g.reputation,0);
 assert.equal(g.gold,20);
 assert.deepEqual(g.encDiscard,[]);
 assert.deepEqual(Patrol.settle(g),[]);
 for(const [i,enemy] of enemies.entries()){
  const hpBefore=enemy.hp;enemy.hp=0;
  g.tiles['0,0'].enemies=g.tiles['0,0'].enemies.filter(candidate=>candidate!==enemy);
  Patrol.recordDefeats(g,[{enemyId:enemy.roomEnemyId3301,hpBefore,hpAfter:0}]);
  const awards=Patrol.settle(g);
  assert.equal(awards.length,i===enemies.length-1?1:0);
 }
 assert.equal(g.reputation,severity===5?1:2);
 assert.equal(g.gold,20);
 assert.equal(g.activeEncounter320,null);
 assert.deepEqual(g.encDiscard.map(card=>card.id),['EN019']);
 assert.deepEqual(Patrol.settle(g),[]);
});

test('A Departed Lost Child foe prevents a partial victory and applies one failure penalty',()=>{
 const g=rescue(7),[direWolf,wolf]=g.tiles['0,0'].enemies;
 g.tiles['0,0'].enemies=[direWolf];
 assert.deepEqual(Patrol.settle(g),[]);
 assert.equal(g.reputation,0);
 Patrol.recordDefeats(g,[{enemyId:direWolf.roomEnemyId3301,hpBefore:direWolf.hp,hpAfter:0}]);
 g.tiles['0,0'].enemies=[];
 const [failure]=Patrol.settle(g);
 assert.equal(failure.reputation,-1);
 assert.equal(g.reputation,-1);
 assert.equal(g.activeEncounter320,null);
 assert.deepEqual(g.encDiscard.map(card=>card.id),['EN019']);
 assert.deepEqual(Patrol.settle(g),[]);
 assert.deepEqual(Patrol.failLostChildRescues(g),[]);
 assert.equal(wolf.hp,7);
 assert.equal(g.reputation,-1);
});

test('Ending an unresolved Lost Child fight applies one penalty and leaves the deferred search untouched',()=>{
 const g=rescue(7);
 g.campaign.lostChild1064={prior:{state:'active',owner:'Lyra'}};
 assert.equal(Patrol.failLostChildRescues(g).length,1);
 assert.equal(g.reputation,-1);
 assert.deepEqual(g.encDiscard.map(card=>card.id),['EN019']);
 assert.equal(Patrol.failLostChildRescues(g).length,0);
 assert.equal(g.campaign.lostChild1064.prior.state,'active');
 const earlier=rescue(5),reset=game();
 reset.campaign.questAttempt=2;reset.encDeck=[pending(5).card];
 Patrol.failLostChildRescues(reset,earlier);
 assert.equal(reset.reputation,-1);
 assert.deepEqual(reset.encDeck.map(card=>card.id),['EN019']);
 assert.deepEqual(reset.encDiscard,[]);
 assert.equal(earlier.reputation,0);
});
