'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const W = require('../public/enemy-world-v1074.js');
const S = require('../public/status-rules-33627.js');
const {E001} = require('../server/encounter-core-enemies-v1070.js');

function fixture(){
 const enemy=(id,encounterToken='route-one')=>({...structuredClone(E001),roomEnemyId3301:id,encounterToken});
 const first=enemy('RAIDER-1'),second=enemy('RAIDER-2'),other=enemy('RAIDER-3','route-two');
 const g={round:1,phase:'Enemy Phase',partyHeroes:['Aldric','Lyra'],hero:{x:0,y:0},hp:12,conditions:[],
  lyra:{x:2,y:0,hp:10,conditions:[]},equipped:{Aldric:{Armor:'EQ138'}},
  campaign:{currentQuest:'Q003',activeEvent:'WE001',day:1,instanceId32537:'BRIGANDINE-TEST'},
  tiles:{'0,0':{id:'L005',name:'Ancient Ruins',edges:{E:1},enemies:[]},
   '1,0':{id:'L003',name:'Woodland Clearing',edges:{E:1,W:1},enemies:[first,second,other]},
   '2,0':{id:'L009',name:'Rocky Pass',edges:{W:1},enemies:[]}}};
 return {g,first,second,other};
}

function move(g,enemy,toKey,options={}){
 const targetUid=W.uid(g,enemy);
 return W.moveUnit(g,{type:'moveEnemy',targetUid,toKey,...options});
}

test('EQ138 Close Guard uses a saved first entering Enemy only for its actual same-Round Attack',()=>{
 const {g,first,second,other}=fixture();
 W.activationStart(g,first);
 assert.equal(move(g,first,'0,0'),true);
 assert.equal(W.closeGuardArmor(g,'Aldric',first),1);
 assert.equal(W.closeGuardArmor(g,'Aldric',second),0);
 assert.equal(W.closeGuardArmor(g,'Lyra',first),0);
 assert.equal(W.closeGuardArmor(g,'Aldric',first,{armorSuppressed:true}),0);
 assert.equal(move(g,second,'0,0'),true);
 assert.equal(W.closeGuardArmor(g,'Aldric',second),0);
 const saved=JSON.parse(JSON.stringify(g)),attacker=W.find(saved,first.roomEnemyId3301).en;
 const armor=3+2,die=5,hit=Math.max(1,die+attacker.attack-armor-W.closeGuardArmor(saved,'Aldric',attacker));
 assert.equal(hit,1);
 assert.equal(W.spendCloseGuard(saved,'Aldric',attacker),true);
 assert.equal(S.heroDamage(saved,'Aldric',hit,{isAttack:true}),1);
 assert.equal(saved.hp,11);
 assert.equal(W.spendCloseGuard(saved,'Aldric',attacker),false);
 assert.equal(W.closeGuardArmor(saved,'Aldric',attacker),0);
 assert.equal(W.closeGuardArmor(saved,'Aldric',W.find(saved,second.roomEnemyId3301).en),0);
 const nextEncounter=W.find(saved,other.roomEnemyId3301).en;
 assert.equal(move(saved,nextEncounter,'0,0',{forced:true}),true);
 assert.equal(W.closeGuardArmor(saved,'Aldric',nextEncounter),1);
});

test('EQ138 Close Guard expires its Armor next Round without rearming in that Encounter',()=>{
 const {g,first,second}=fixture();
 assert.equal(move(g,first,'0,0'),true);
 assert.equal(W.closeGuardArmor(g,'Aldric',first),1);
 g.round++;
 assert.equal(W.closeGuardArmor(g,'Aldric',first),0);
 assert.equal(W.spendCloseGuard(g,'Aldric',first),false);
 assert.equal(move(g,second,'0,0'),true);
 assert.equal(W.closeGuardArmor(g,'Aldric',second),0);
 const fresh=structuredClone(g);fresh.campaign.questAttempt=2;
 W.preserveCloseGuard(g,fresh,{freshAttempt:true});
 assert.equal(fresh[W.closeGuardField],undefined);
});

test('EQ138 Close Guard notices a Goblin Wolf Rider moving in with Hit and Run',()=>{
 const {g}=fixture();
 g.lyra.x=1;
 g.tiles['1,0'].edges={W:1};
 g.tiles['1,0'].enemies=[];
 assert.equal(W.apply(g,{type:'spawn',enemyId:'E013',key:'1,0'}),true);
 const [rider]=g.tiles['1,0'].enemies;
 const context=W.context(g,rider);
 const target=context.heroes.find(hero=>hero.id==='Lyra');
 const hitAndRun=W.A.afterAttack({...context,attack:{damage:1,melee:true}},target);
 assert.ok(hitAndRun.effects.some(effect=>effect.type==='moveEnemy'&&effect.toKey==='0,0'&&effect.noReactions));

 W.applyPlan(g,rider,hitAndRun);

 assert.equal(W.find(g,rider).key,'0,0');
 assert.equal(W.closeGuardArmor(g,'Aldric',rider),1);
 assert.equal(W.closeGuardArmor(g,'Lyra',rider),0);
});

test('EQ138 Close Guard arms from the first in-place spawn that permits entry effects',()=>{
 const {g}=fixture();
 g.activeEncounter320={token:'spawned-encounter'};
 assert.equal(W.apply(g,{type:'spawn',enemyId:'E001',key:'0,0',noReactions:true}),true);
 assert.equal(g[W.closeGuardField],undefined);
 assert.equal(W.apply(g,{type:'spawn',enemyId:'E001',key:'0,0',count:2}),true);
 const [suppressed,first,second]=g.tiles['0,0'].enemies;
 assert.equal(W.closeGuardArmor(g,'Aldric',suppressed),0);
 assert.equal(W.closeGuardArmor(g,'Aldric',first),1);
 assert.equal(W.closeGuardArmor(g,'Aldric',second),0);
});

test('EQ138 provides no Armor while unequipped and cannot retain a resolved Attack through re-equipping',()=>{
 const {g,first}=fixture();
 assert.equal(move(g,first,'0,0'),true);
 assert.equal(W.closeGuardArmor(g,'Aldric',first),1);
 g.equipped.Aldric.Armor=null;
 assert.equal(W.closeGuardArmor(g,'Aldric',first),0);
 assert.equal(W.spendCloseGuard(g,'Aldric',first),true);
 g.equipped.Aldric.Armor='EQ138';
 assert.equal(W.closeGuardArmor(g,'Aldric',first),0);
});

test('EQ138 Close Guard restores an identifiable old target and cannot be reopened by a stale room snapshot',()=>{
 const {g,first}=fixture();
 g.equipmentLoot33612={'eq138:enc':'Q003:1:0',closeGuardEnemy:structuredClone(first),closeGuardRound:1};
 const hydrated=structuredClone(g);
 W.preserveCloseGuard(hydrated,hydrated);
 const attacker=W.find(hydrated,first.roomEnemyId3301).en;
 assert.equal(W.closeGuardArmor(hydrated,'Aldric',attacker),1);
 assert.deepEqual(hydrated.equipmentLoot33612,{});
 const outdated=structuredClone(hydrated);
 assert.equal(W.spendCloseGuard(hydrated,'Aldric',attacker),true);
 W.preserveCloseGuard(hydrated,outdated);
 assert.equal(W.closeGuardArmor(outdated,'Aldric',W.find(outdated,first.roomEnemyId3301).en),0);
});
