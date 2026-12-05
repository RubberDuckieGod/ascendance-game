'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const patrol=require('../public/scout-patrol-1061.js');
const Encounter=require('../public/encounter-effects-v1070.js');
const W=require('../public/enemy-world-v1074.js');

const deck=[
 {id:'EN030',name:'Quiet Road'},
 {id:'EN020',name:'Forest Shrine'},
 {id:'EN017',name:'Forgotten Cache'},
];
function prepared(severity=3,id='EN003'){
 const state={round:1,gold:100,phase:'Hero Phase',campaign:{instanceId32537:'patrol',currentQuest:'Q003'},
  activeHero:'Aldric',partyHeroes:['Aldric','Lyra'],hero:{x:0,y:0},hp:12,actions:3,lyra:{x:0,y:0,hp:8,actions:3},
  encDeck:structuredClone(deck),tiles:{'0,0':{name:'Forest Path',terrain:'Forest',enemies:[]}}};
 const pending={kind:'encounter',hero:'Aldric',encounterSerial33621:1,severity,source:'Search Card',
  card:{id,name:{EN003:'Scout Patrol',EN022:'Watchtower Patrol',EN026:"Chieftain's Scouts"}[id],type:'Combat'},origin:{x:0,y:0,hero:'Aldric'}};
 const out=Encounter.resolve(state,pending,{}, {makeEnemy:id=>({...W.C.get(id),type:id,enemyId:id})});
 assert.equal(out.error,undefined,out.error);
 return out.game;
}
const defeat=(game,enemy)=>{
 patrol.recordDefeats(game,[{enemyId:enemy.roomEnemyId3301,hpBefore:enemy.hp,hpAfter:0}]);
 game.tiles['0,0'].enemies=game.tiles['0,0'].enemies.filter(unit=>unit!==enemy);
};

test('Watchtower Patrol uses all four printed rosters and scales single-identity ordinary bodies',()=>{
 const expected=[['E004'],['E002','E004'],['E006','E002'],['E006','E002','E002','E004']];
 for(const [index,band] of expected.entries()){
  assert.deepEqual(prepared(index*2+1,'EN022').tiles['0,0'].enemies.map(W.enemyId),band);
 }
 assert.deepEqual(patrol.roster(0,1,'EN022'),['E004']);
 assert.deepEqual(patrol.roster(0,3,'EN022'),['E004','E004']);
 assert.deepEqual(patrol.roster(0,4,'EN022'),['E004','E004','E004']);
 assert.deepEqual(patrol.roster(2,1,'EN022'),['E006']);
 assert.deepEqual(patrol.roster(2,3,'EN022'),['E006','E002','E002']);
 assert.deepEqual(patrol.roster(2,4,'EN022'),['E006','E002','E002','E002']);
 for(const size of [1,3,4])for(const band of [1,3])assert.deepEqual(patrol.roster(band,size,'EN022'),expected[band]);
});

test('Watchtower Patrol earns only the bound victory Gold and holds the exact two-card reorder once',()=>{
 const g=prepared(3,'EN022'),[first,last]=g.tiles['0,0'].enemies;
 defeat(g,first);
 assert.deepEqual(patrol.settle(g),[]);assert.equal(g.gold,100);
 defeat(g,last);
 assert.equal(patrol.settle(g)[0].gold,25);assert.equal(g.gold,125);
 assert.equal(patrol.watchtowerPending(g),true);assert.equal(Encounter.blocksSearchReward(g,1),true);
 const offer=patrol.offer(g,'Aldric'),request={choice:'swap',expected:offer.expected,receipt:offer.id};
 assert.deepEqual(offer.cards,['Quiet Road','Forest Shrine']);
 assert.deepEqual(g.encDiscard||[],[]);
 assert.ok(patrol.choose(g,'Lyra',request).error);
 assert.ok(patrol.choose(g,'Aldric',{...request,expected:'changed'}).error);
 assert.ok(patrol.choose(g,'Aldric',{...request,choice:'bottom'}).error);
 assert.equal(patrol.choose(g,'Aldric',request).changed,true);
 assert.deepEqual(g.encDeck.map(card=>card.id),['EN020','EN030','EN017']);
 assert.deepEqual(g.encDiscard.map(card=>card.id),['EN022']);
 assert.ok(patrol.choose(g,'Aldric',request).error);assert.deepEqual(patrol.settle(g),[]);
 assert.equal(patrol.watchtowerPending(g),false);assert.equal(g.gold,125);
});

test('Watchtower Patrol leaves the remaining top card unchanged and has no Scout escape modifier',()=>{
 const g=prepared(1,'EN022');g.encDeck.length=1;
 defeat(g,g.tiles['0,0'].enemies[0]);patrol.settle(g);
 const offer=patrol.offer(g,'Aldric'),request={expected:offer.expected,receipt:offer.id};
 assert.deepEqual(offer.cards,['Quiet Road']);
 assert.ok(patrol.choose(g,'Aldric',{...request,choice:'swap'}).error);
 assert.equal(patrol.choose(g,'Aldric',{...request,choice:'keep'}).changed,true);
 assert.deepEqual(g.encDeck.map(card=>card.id),['EN030']);
 const escaped=prepared(1,'EN022');escaped.tiles['0,0'].enemies=[];
 assert.deepEqual(patrol.settle(escaped),[]);assert.equal(patrol.rollBonus(escaped),0);assert.equal(escaped.gold,100);
});

test('Scout Patrol uses all four printed bands and adjusts only an ordinary Scout for party size',()=>{
 assert.deepEqual([0,1,2,3].map(band=>patrol.roster(band,2)),[
  ['E004'],['E004','E004'],['E004','E004','E001'],['E011','E004','E004'],
 ]);
 assert.deepEqual([0,1,2,3].map(band=>patrol.roster(band,1)),[
  ['E004'],['E004'],['E004','E001'],['E011','E004'],
 ]);
 assert.deepEqual(patrol.roster(1,3),['E004','E004','E004']);
 assert.deepEqual(patrol.roster(1,4),['E004','E004','E004','E004']);
});

for(const choice of ['keep','bottom'])test('Scout Patrol authenticates the owner’s '+choice+' choice after all Scouts are defeated',()=>{
 const g=prepared(),[first,last]=g.tiles['0,0'].enemies;
 defeat(g,first);
 assert.deepEqual(patrol.settle(g),[]);assert.equal(g.gold,100);
 defeat(g,last);
 assert.equal(patrol.settle(g)[0].gold,10);assert.equal(g.gold,110);
 assert.equal(Encounter.blocksSearchReward(g,1),true);
 const offered=patrol.offer(g,'Aldric');
 assert.equal(offered.top,'Quiet Road');assert.equal(patrol.offer(g,'Lyra'),null);
 const data={choice,expected:offered.expected,receipt:offered.id};
 assert.match(patrol.choose(g,'Lyra',data).error,/current Scout Patrol/);
 assert.match(patrol.choose(g,'Aldric',{...data,expected:'unexpected'}).error,/current Scout Patrol/);
 assert.equal(patrol.choose(g,'Aldric',data).changed,true);
 assert.equal(Encounter.blocksSearchReward(g,1),false);
 assert.deepEqual(g.encDeck.map(card=>card.id),choice==='keep'?['EN030','EN020','EN017']:['EN020','EN017','EN030']);
 assert.match(patrol.choose(g,'Aldric',data).error,/current Scout Patrol/);assert.equal(g.gold,110);
});

test('LT076 moves the one stocked Map after all bound Scouts fall and leaves the victory Gold tied to encounter completion',()=>{
 const g=prepared(5),[first,last,raider]=g.tiles['0,0'].enemies;
 g.lootDeck=['LT066','LT076'];
 const claimed=g=>g.inventory?.Aldric?.filter(item=>item.id==='LT076')||[];
 defeat(g,first);
 assert.deepEqual(patrol.settle(g),[]);
 assert.deepEqual(g.lootDeck,['LT066','LT076']);
 defeat(g,last);
 assert.deepEqual(patrol.settle(g),[{cardId:'EN003',name:'Scout Patrol',hero:'Aldric',gold:0,lootIds:['LT076']}]);
 assert.deepEqual(g.lootDeck,['LT066']);
 assert.deepEqual(claimed(g),[{id:'LT076',key:'loot:LT076',kind:'loot',qty:1}]);
 assert.equal(g.gold,100);
 const saved=structuredClone(g);
 assert.deepEqual(patrol.settle(saved),[]);
 defeat(g,raider);
 assert.equal(patrol.settle(g)[0].gold,10);
 assert.equal(g.gold,110);
 assert.equal(patrol.offer(g,'Aldric').top,'Quiet Road');
 assert.deepEqual(claimed(g),claimed(saved));
});

test('LT076 stays finite through escape, a different patrol, exhausted stock and sealed stock',()=>{
 for(const [id,scenario] of [['EN003','escape'],['EN026','other patrol'],['EN003','exhausted'],['EN003','sealed']]){
  const g=prepared(3,id),[first,last]=g.tiles['0,0'].enemies;
  g.lootDeck=scenario==='exhausted'?['LT066']:['LT076'];
  if(scenario==='sealed')g.sealedLootDeck=true;
  if(scenario==='escape')g.tiles['0,0'].enemies=[last];
  else defeat(g,first);
  patrol.settle(g);
  defeat(g,last);
  const awards=patrol.settle(g);
  assert.equal(awards.some(award=>award.lootIds?.includes('LT076')),false,scenario);
  assert.deepEqual(g.inventory?.Aldric||[],[],scenario);
  assert.deepEqual(g.lootDeck,scenario==='exhausted'?['LT066']:['LT076'],scenario);
 }
});

test('Scout Patrol adds one Severity modifier for its own non-defeat removal and consumes it once',()=>{
 const game=prepared(),[removed,kept]=game.tiles['0,0'].enemies;
 game.tiles['0,0'].enemies=[kept];
 game.tiles['1,0']={enemies:[removed]};
 patrol.settle(game);assert.equal(patrol.rollBonus(game),0);
 game.tiles['1,0'].enemies=[];
 patrol.settle(game);assert.equal(patrol.rollBonus(game),1);
 patrol.settle(game);assert.equal(patrol.rollBonus(game),1);
 defeat(game,kept);
 patrol.settle(game);assert.equal(game.gold,100);assert.equal(patrol.offer(game,'Aldric'),null);
 assert.equal(patrol.takeRollBonus(game),1);
 assert.equal(patrol.takeRollBonus(game),0);
 const reset=structuredClone(game);
 reset.campaign.questAttempt=1;
 patrol.preserve(game,reset,true);
 assert.equal(patrol.rollBonus(reset),0);
});

test('EN026 uses its distinct four printed bands and adjusts only ordinary Scouts',()=>{
 assert.deepEqual([0,1,2,3].map(band=>patrol.roster(band,2,'EN026')),[
  ['E004'],['E004','E004'],['E011','E004'],['E018','E004','E004'],
 ]);
 assert.deepEqual([0,1,2,3].map(band=>patrol.roster(band,1,'EN026')),[
  ['E004'],['E004'],['E011'],['E018','E004'],
 ]);
 assert.deepEqual(patrol.roster(2,3,'EN026'),['E011','E004','E004']);
 assert.deepEqual(patrol.roster(3,4,'EN026'),['E018','E004','E004','E004','E004']);
});

test('EN026 clears the outstanding Scout and Quiet Road +1 effects only after the exact fight',()=>{
 const g=prepared(5,'EN026'),[saboteur,scout]=g.tiles['0,0'].enemies;
 assert.deepEqual(g.tiles['0,0'].enemies.map(en=>W.enemyId(en)),['E011','E004']);
 g.searchNextEncounterMod=2;
 g.searchNextGoblinEncounterMod=-1;
 g.scoutPatrol1061.rollBonus=1;
 defeat(g,saboteur);
 assert.deepEqual(patrol.settle(g),[]);
 assert.equal(g.gold,100);assert.equal(g.searchNextEncounterMod,2);assert.equal(patrol.rollBonus(g),1);
 defeat(g,scout);
 assert.deepEqual(patrol.settle(g),[{cardId:'EN026',name:"Chieftain's Scouts",hero:'Aldric',gold:20}]);
 assert.deepEqual(g.encDiscard.map(card=>card.id),['EN026']);
 assert.equal(g.gold,120);assert.equal(g.searchNextEncounterMod,0);assert.equal(patrol.rollBonus(g),0);
 assert.equal(g.searchNextGoblinEncounterMod,-1);
 assert.equal(patrol.offer(g,'Aldric'),null);
 assert.deepEqual(patrol.settle(g),[]);
 assert.equal(g.gold,120);
});

test('EN026 preserves a pending relief modifier and stamps exactly one +1 for its escaping Scout',()=>{
 const g=prepared(3,'EN026'),[lost,stayed]=g.tiles['0,0'].enemies;
 g.searchNextEncounterMod=-1;
 g.tiles['0,0'].enemies=[stayed];
 g.tiles['1,0']={enemies:[lost]};
 patrol.settle(g);assert.equal(patrol.rollBonus(g),0);
 g.tiles['1,0'].enemies=[];
 patrol.settle(g);assert.equal(patrol.rollBonus(g),1);
 defeat(g,stayed);
 patrol.settle(g);assert.equal(patrol.rollBonus(g),1);
 assert.equal(g.gold,100);assert.equal(g.searchNextEncounterMod,-1);
 assert.deepEqual(g.encDiscard.map(card=>card.id),['EN026']);
 const won=prepared(1,'EN026');
 won.searchNextEncounterMod=-1;
 patrol.addQuietRoadIncrease(won);
 assert.equal(won.searchNextEncounterMod,0);
 defeat(won,won.tiles['0,0'].enemies[0]);
 assert.equal(patrol.settle(won)[0].gold,20);
 assert.equal(won.searchNextEncounterMod,-1);
});

test('Goblin Toll Collectors uses printed pay or fight branches and never earns an unquoted toll',()=>{
 const card={id:'EN015',name:'Goblin Toll Collectors',type:'Choice / Combat'};
 const initial={round:1,gold:37,phase:'Hero Phase',campaign:{instanceId32537:'toll-test',currentQuest:'Q002'},
  activeHero:'Aldric',partyHeroes:['Aldric','Lyra'],hero:{x:0,y:0},hp:12,actions:3,lyra:{x:0,y:0,hp:8,actions:3},
  encDeck:structuredClone(deck),tiles:{'0,0':{name:"King's Road",terrain:'Road',enemies:[]}}};
 const run=(severity,choice,game=initial)=>Encounter.resolve(game,{kind:'encounter',hero:'Aldric',encounterSerial33621:1,severity,source:'Travel',card,
  origin:{x:0,y:0,hero:'Aldric'}},choice?{'pay-toll':choice}:{},{makeEnemy:id=>({...W.C.get(id),type:id,enemyId:id})});
 for(const [severity,price,roster] of [[1,5,['E001']],[3,10,['E001','E001']],[5,15,['E006','E001']],[7,0,['E006','E003','E003']]]){
  if(price){
   const offered=run(severity);
   assert.deepEqual(offered.choice.options.map(option=>option.value),['pay','fight']);
   const paid=run(severity,'pay');
   assert.equal(paid.result.tollPaid,price);assert.equal(paid.game.gold,37-price);
   assert.deepEqual(paid.game.tiles['0,0'].enemies,[]);assert.deepEqual(paid.game.encDiscard.map(row=>row.id),['EN015']);
   assert.deepEqual(patrol.settle(paid.game),[]);
  }else assert.match(run(severity,'pay').error,/accept no payment/);
  const {game}=run(severity,'fight'),enemies=game.tiles['0,0'].enemies.slice();
  assert.deepEqual(enemies.map(W.enemyId),roster);assert.equal(game.gold,37);
  assert.deepEqual(game.encDiscard||[],[]);
  for(const enemy of enemies.slice(1)){defeat(game,enemy);assert.deepEqual(patrol.settle(game),[]);assert.equal(game.gold,37);}
  defeat(game,enemies[0]);assert.equal(patrol.settle(game)[0].gold,price);
  assert.equal(game.gold,37+price);assert.deepEqual(game.encDiscard.map(row=>row.id),['EN015']);
  assert.equal(patrol.rollBonus(game),0);assert.deepEqual(patrol.settle(game),[]);
 }
 const poor={...initial,gold:4};
 assert.match(run(2,'pay',poor).error,/cannot afford/);
 assert.deepEqual(run(2,null,poor).game.tiles['0,0'].enemies.map(W.enemyId),['E001']);
 assert.equal(initial.gold,37);assert.deepEqual(initial.tiles['0,0'].enemies,[]);
});

test('Goblin Toll Collectors scales its single ordinary identity without changing the Elite Captain',()=>{
 assert.deepEqual(patrol.roster(1,1,'EN015'),['E001']);
 assert.deepEqual(patrol.roster(2,1,'EN015'),['E006']);
 assert.deepEqual(patrol.roster(2,3,'EN015'),['E006','E001','E001']);
 assert.deepEqual(patrol.roster(3,1,'EN015'),['E006','E003']);
 assert.deepEqual(patrol.roster(3,4,'EN015'),['E006','E003','E003','E003','E003']);
});
