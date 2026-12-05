'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const A = require('../public/enemy-hero-attack-v1074.js');
const W = require('../public/enemy-world-v1074.js');
const S = require('../public/status-rules-33627.js');
const R = require('../public/downtime-resource-rules-33622.js');

const target = {id:'totem',kind:'TribalTotem',key:'0,0',hp:5,armor:0,hostile:true,destructible:true};
const equipment = id => ({key:`equipment:${id}`,kind:'equipment',id,qty:1});
function fixture(weapon) {
 return {
  roomAuthority3300:{turnHero:'Aldric'},phase:'Hero Phase',round:2,partyHeroes:['Aldric'],
  campaign:{currentQuest:'Q003',day:1},equipped:{Aldric:{Weapon:weapon}},
  hero:{x:0,y:0},hp:12,maxHp:12,actions:3,conditions:[],
  tiles:{'0,0':{id:'L001',enemies:[]},'1,0':{id:'L002',enemies:[]}},
 };
}
const bonus = (g) => A.resolve(g,'Aldric',target).breakdown.weapon;

test('EQ046 Deadly Aim follows accepted voluntary movement in the current Hero activation',()=>{
 const game = fixture('EQ046');
 S.heroStart(game,'Aldric',{token:'bow-1'});
 assert.equal(bonus(game),1);
 game.hero.x = 1;
 assert.equal(W.heroMoved(game,'Aldric','0,0',{forced:true}),true);
 assert.equal(bonus(game),1);
 game.hero.x = 0;
 assert.equal(W.heroMoved(game,'Aldric','1,0'),true);
 assert.equal(bonus(game),0);
 const resumed = JSON.parse(JSON.stringify(game));
 assert.equal(bonus(resumed),0);
 S.heroEnd(resumed,'Aldric',{token:'bow-1'});
 S.heroStart(resumed,'Aldric',{token:'bow-2'});
 assert.equal(resumed.round,2);
 assert.equal(bonus(resumed),1);
 assert.equal(S.heroStart(resumed,'Aldric',{token:'bow-2'}).duplicate,true);
 resumed.equipped.Aldric = {Weapon:'EQ001',Offhand:'EQ046'};
 assert.equal(S.deadlyAim(resumed,'Aldric'),0);
 resumed.equipped.Aldric = {Weapon:'EQ046'};
 resumed.conditions.push('Disarmed');
 assert.equal(bonus(resumed),0);
});

test('EQ130 Desperate Swing tests current Health only on the first committed Attack of each activation',()=>{
 const game = fixture('EQ130');
 S.heroStart(game,'Aldric',{token:'axe-1'});
 game.hp = 7;
 assert.equal(bonus(game),0);
 game.hp = 6;
 assert.equal(bonus(game),0);
 S.heroEnd(game,'Aldric',{token:'axe-1'});
 S.heroStart(game,'Aldric',{token:'axe-2'});
 assert.equal(game.round,2);
 game.roomAuthority3300.turnHero = 'Lyra';
 assert.equal(bonus(game),0);
 game.roomAuthority3300.turnHero = 'Aldric';
 const before = structuredClone(game);
 assert.equal(A.preview(game,'Aldric',target).breakdown.weapon,1);
 assert.deepEqual(game,before);
 assert.equal(bonus(game),1);
 assert.equal(bonus(JSON.parse(JSON.stringify(game))),0);
});

for(const weapon of ['EQ130','EQ016'])test(weapon+' Heavy Weapon allows a Shield while carried and rejects it while equipped',()=>{
 const game = fixture(weapon);
 game.campaign.downtime = true;
 const equipped = {Weapon:weapon,Shield:null,Accessory:[]};
 const before = {inventory:{Aldric:[equipment('EQ078')]},equipped:{Aldric:equipped},gold:0};
 const attempted = structuredClone(before);
 attempted.inventory.Aldric = [];
 attempted.equipped.Aldric.Shield = 'EQ078';
 assert.match(R.validate(game,attempted,'Aldric',before),/Two-Handed Weapon/);
 attempted.inventory.Aldric.push(equipment(weapon));
 attempted.equipped.Aldric.Weapon = null;
 assert.equal(R.inspect(game,attempted,'Aldric',before).kind,'equipment');
});

test('EQ127 Steady Aim uses only the first Attack during each unmoved Hero activation',()=>{
 const game=fixture('EQ127');
 S.heroStart(game,'Aldric',{token:'longbow-1'});
 assert.equal(bonus(game),1);
 assert.equal(bonus(game),0);
 S.heroEnd(game,'Aldric',{token:'longbow-1'});
 S.heroStart(game,'Aldric',{token:'longbow-2'});
 game.hero.x=1;
 assert.equal(W.heroMoved(game,'Aldric','0,0'),true);
 assert.equal(bonus(game),0);
 assert.equal(bonus(game),0);
 S.heroEnd(game,'Aldric',{token:'longbow-2'});
 S.heroStart(game,'Aldric',{token:'longbow-3'});
 game.hero.x=0;
 assert.equal(W.heroMoved(game,'Aldric','1,0',{forced:true}),true);
 assert.equal(game.round,2);
 assert.equal(A.preview(game,'Aldric',target).breakdown.weapon,1);
 assert.equal(bonus(JSON.parse(JSON.stringify(game))),1);
 assert.equal(bonus(game),1);
 assert.equal(bonus(game),0);
});

test('EQ001 Worn Edge uses a saved, encounter-scoped first Attack receipt',()=>{
 const game=fixture('EQ001');
 game.activeEncounter320={token:'real-first'};
 assert.equal(A.preview(game,'Aldric',target).breakdown.weapon,1);
 assert.equal(bonus(game),1);
 const resumed=JSON.parse(JSON.stringify(game));
 assert.equal(bonus(resumed),0);
 resumed.round++;
 S.heroStart(resumed,'Aldric',{token:'different-turn'});
 assert.equal(bonus(resumed),0);
 resumed.activeEncounter320={token:'real-second'};
 assert.equal(bonus(resumed),1);
 assert.equal(bonus(resumed),0);
 const legacy=fixture('EQ001');
 legacy.activeEncounter320={token:'old-room-encounter'};
 legacy.equipmentLoot33612={eq001Enc:'old-room-encounter'};
 assert.equal(bonus(legacy),0);
 legacy.activeEncounter320={token:'new-room-encounter'};
 assert.equal(bonus(legacy),1);
});

test('EQ014 Cleaving Edge is armed by a real defeat and spent on the next distinct Attack this turn',()=>{
 const game=fixture('EQ014');
 const enemy=()=>({...structuredClone(W.C.get('E001')),enemyId:'E001',hp:1,conditions:[]});
 const defeated=enemy(),later=enemy();
 game.tiles['0,0'].enemies=[defeated,later];
 S.heroStart(game,'Aldric',{token:'first-activation'});
 assert.equal(bonus(game),0);
 assert.equal(W.damageEnemy(game,defeated,3,{attackerId:'Aldric',isAttack:true},{equipmentAttackId:'first-hit'}).defeated,true);
 assert.equal(S.takeCleavingEdge(game,'Aldric','first-hit'),0,'continuing the same Attack does not spend the next-Attack bonus');
 assert.equal(A.preview(game,'Aldric',target).breakdown.weapon,1);
 assert.equal(bonus(JSON.parse(JSON.stringify(game))),1);
 assert.equal(bonus(game),1);
 assert.equal(bonus(game),0);
 assert.equal(W.damageEnemy(game,later,3,{attackerId:'Aldric',isAttack:true},{equipmentAttackId:'later-hit'}).defeated,true);
 S.heroEnd(game,'Aldric',{token:'first-activation'});
 S.heroStart(game,'Aldric',{token:'same-round-extra'});
 assert.equal(game.round,2);
 assert.equal(bonus(game),0);
 assert.equal(W.damageEnemy(game,later,3,{attackerId:'Aldric',isAttack:true}).defeated,false);
 assert.equal(bonus(game),0);
});

test('EQ056 Deadeye uses only motion during the current Hero activation',()=>{
 const game=fixture('EQ056');
 S.heroStart(game,'Aldric',{token:'sniper-1'});
 assert.equal(A.preview(game,'Aldric',target).breakdown.weapon,2);
 assert.equal(bonus(game),2);
 assert.equal(bonus(JSON.parse(JSON.stringify(game))),2);
 game.hero.x=1;assert.equal(W.heroMoved(game,'Aldric','0,0',{forced:true}),true);
 assert.equal(bonus(game),2);
 game.hero.x=0;assert.equal(W.heroMoved(game,'Aldric','1,0'),true);
 assert.equal(bonus(game),0);
 S.heroEnd(game,'Aldric',{token:'sniper-1'});S.heroStart(game,'Aldric',{token:'sniper-2'});
 assert.equal(game.round,2);assert.equal(bonus(game),2);
});

test('EQ124 Rooted Stance counts the first melee Attack, including Reach, during each stationary activation',()=>{
 const game=fixture('EQ124');
 game.tiles['0,0'].edges={E:true};game.tiles['1,0'].edges={W:true};
 assert.equal(W.oakQuarterstaffTarget(game,'Aldric','1,0'),true);
 game.tiles['0,0'].edges.E={open:false};assert.equal(W.oakQuarterstaffTarget(game,'Aldric','1,0'),false);
 game.tiles['0,0'].edges.E={fractured:true};assert.equal(W.oakQuarterstaffTarget(game,'Aldric','1,0'),false);
 game.tiles['0,0'].edges.E=true;game.tiles['1,0'].revealed=false;assert.equal(W.oakQuarterstaffTarget(game,'Aldric','1,0'),false);
 game.tiles['1,0'].revealed=true;game.tiles['1,0'].sealed=true;assert.equal(W.oakQuarterstaffTarget(game,'Aldric','1,0'),false);
 game.tiles['1,0'].sealed=false;assert.equal(W.oakQuarterstaffTarget(game,'Aldric','1,0'),true);
 S.heroStart(game,'Aldric',{token:'oak-1'});
 const rangedHere=S.meleeAttackSource({traits:'Martial; Bow',range:'Your Location'});
 const meleeReach=S.meleeAttackSource({traits:'Martial; Reach',range:'Connected Location'},true);
 assert.equal(S.takeRootedStance(game,'Aldric',rangedHere),0);
 assert.equal(S.takeRootedStance(game,'Aldric',meleeReach),1);
 assert.equal(S.takeRootedStance(game,'Aldric',true),0);
 S.heroEnd(game,'Aldric',{token:'oak-1'});S.heroStart(game,'Aldric',{token:'oak-2'});
 game.hero.x=1;assert.equal(W.heroMoved(game,'Aldric','0,0'),true);
 assert.equal(S.takeRootedStance(game,'Aldric',true),0);
 S.heroEnd(game,'Aldric',{token:'oak-2'});S.heroStart(game,'Aldric',{token:'oak-3'});
 assert.equal(S.takeRootedStance(game,'Aldric',true),1);
});
