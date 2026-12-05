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
function prepared(severity=3){
 const state={round:1,gold:100,phase:'Hero Phase',campaign:{instanceId32537:'patrol',currentQuest:'Q003'},
  activeHero:'Aldric',partyHeroes:['Aldric','Lyra'],hero:{x:0,y:0},hp:12,actions:3,lyra:{x:0,y:0,hp:8,actions:3},
  encDeck:structuredClone(deck),tiles:{'0,0':{name:'Forest Path',terrain:'Forest',enemies:[]}}};
 const pending={kind:'encounter',hero:'Aldric',encounterSerial33621:1,severity,source:'Search Card',
  card:{id:'EN003',name:'Scout Patrol',type:'Combat'},origin:{x:0,y:0,hero:'Aldric'}};
 const out=Encounter.resolve(state,pending,{}, {makeEnemy:id=>({...W.C.get(id),type:id,enemyId:id})});
 assert.equal(out.error,undefined,out.error);
 return out.game;
}
const defeat=(game,enemy)=>{
 patrol.recordDefeats(game,[{enemyId:enemy.roomEnemyId3301,hpBefore:enemy.hp,hpAfter:0}]);
 game.tiles['0,0'].enemies=game.tiles['0,0'].enemies.filter(unit=>unit!==enemy);
};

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
