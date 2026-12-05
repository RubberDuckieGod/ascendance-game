'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const World=require('../public/enemy-world-v1074.js');

const hammer={attackerId:'Aldric',attackerKind:'hero',isAttack:true,weaponAttack:true,damageType:'Physical',eventId:'actual-hit'};
const enemy=(id='E001',hp=20,token='first-encounter')=>({enemyId:id,name:World.C.byId[id].name,hp,max:hp,encounterToken:token,conditions:[]});
function game(...enemies){
 return {partyHeroes:['Aldric','Lyra'],phase:'Hero Phase',round:2,activeHero:'Aldric',
  campaign:{instanceId32537:'warhammer',currentQuest:'Q003',questAttempt:1,day:2},hero:{x:0,y:0},hp:12,actions:3,
  lyra:{hp:8,x:0,y:0,conditions:[]},equipped:{Aldric:{Weapon:'EQ022'},Lyra:{}},
  tiles:{'0,0':{id:'L003',revealed:true,enemies}}};
}
const hit=(g,target,n=2,options={})=>World.damageEnemy(g,target,n,hammer,options);
const receipt=g=>g[World.steelWarhammerField];
const has=(target,status)=>World.S.has(target,status);

test('Concussive Strike spends the first positive Hero damage, waits after prevention, and follows the actual Enemy Encounter',()=>{
 const first=enemy(),other=enemy(),newEncounter=enemy('E001',20,'later-encounter'),g=game(first,other,newEncounter);
 g.activeEncounter320={token:'unrelated-active-record'};
 first.conditions=[{name:'Barrier',remaining:1}];
 assert.equal(hit(g,first,1).damage,0);
 assert.equal(receipt(g),undefined);
 assert.equal(World.damageEnemy(g,other,1,{...hammer,attackerKind:'environment'}).concussiveStrike,undefined);
 assert.equal(receipt(g),undefined);
 const applied=hit(g,first).concussiveStrike;
 assert.equal(applied.applied,true);
 assert.equal(has(first,'Staggered'),true);
 assert.equal(JSON.parse(applied.encounter).at(-1),'first-encounter');
 assert.equal(hit(g,other).concussiveStrike,undefined);
 assert.equal(has(other,'Staggered'),false);
 assert.equal(hit(g,newEncounter).concussiveStrike.applied,true);
});

test('The physical Hammer stays spent after transfer or reload, including a lethal first damage',()=>{
 const first=enemy('E001',1),other=enemy(),g=game(first,other);
 assert.equal(hit(g,first,2).concussiveStrike.applied,false);
 assert.equal(first.hp,0);
 assert.equal(has(first,'Staggered'),false);
 const restored=structuredClone(g);delete restored[World.steelWarhammerField];
 World.preserveSteelWarhammer(g,restored);
 restored.equipped.Aldric.Weapon=null;
 restored.equipped.Lyra.Offhand='EQ022';
 restored.campaign.day++;
 const later=World.damageEnemy(restored,restored.tiles['0,0'].enemies[1],2,{...hammer,attackerId:'Lyra'});
 assert.equal(later.concussiveStrike,undefined);
 World.preserveSteelWarhammer(restored,restored,{freshAttempt:true});
 assert.equal(receipt(restored),undefined);
});

test('Ward, Sanctified and Zeal retain their ordinary protection and spend the one Hammer opportunity',()=>{
 const warded=enemy(),wardPeer=enemy(),sanctified=enemy('E001',20,'second'),zealous=enemy('E109',20,'third');
 const g=game(warded,wardPeer,sanctified,zealous);
 warded.conditions=['Ward'];sanctified.conditions=['Sanctified'];zealous.conditions=['Sanctified'];
 assert.equal(hit(g,warded).concussiveStrike.applied,false);
 assert.deepEqual(warded.conditions,[]);
 assert.equal(hit(g,wardPeer).concussiveStrike,undefined);
 const rolls={};
 const settled=options=>({...options,recordConcussiveRoll1061:(kind,face)=>{rolls[kind]=face}});
 assert.equal(hit(g,sanctified,2,settled({concussiveRolls1061:{sanctified:6}})).concussiveStrike.applied,false);
 assert.deepEqual(rolls,{sanctified:6});
 assert.equal(hit(g,zealous,2,settled({concussiveRolls1061:{zeal:3,sanctified:2}})).concussiveStrike.applied,true);
 assert.deepEqual(rolls,{zeal:3,sanctified:2});
 assert.ok(has(zealous,'Staggered'));
});

test('Hero-attributed direct damage works from Offhand after Disarm ends, and legacy Quest uses stay spent',()=>{
 const first=enemy('E001',20,''),later=enemy('E001',20,'travel'),g=game(first,later);
 g.equipped.Aldric={Weapon:'EQ004',Offhand:'EQ022'};
 g.conditions=['Disarmed'];
 const direct={...hammer,isAttack:false,weaponAttack:false};
 assert.equal(World.damageEnemy(g,first,2,direct).concussiveStrike,undefined);
 g.conditions=[];
 g.equipmentLoot33612={eq022Enc:'Q003:2:1'};
 assert.equal(World.damageEnemy(g,first,2,direct).concussiveStrike,undefined);
 assert.equal(World.damageEnemy(g,later,2,direct).concussiveStrike.applied,true);
});
