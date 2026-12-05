'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const Sword=require('../public/knights-longsword-1061.js');
const W=require('../public/enemy-world-v1074.js');

function fixture(){
 const raider=(id,encounterToken)=>({...W.C.get('E001'),enemyId:'E001',enemyUid1074:id,conditions:[],encounterToken});
 return {hp:12,hero:{x:0,y:0},actions:2,conditions:[],baseArmor:2,
  lyra:{hp:8,x:0,y:0,actions:1,conditions:[],baseArmor:1},
  partyHeroes:['Aldric','Lyra'],round:2,phase:'Enemy Phase',equipped:{Aldric:{Weapon:'EQ005'},Lyra:{}},
  campaign:{currentQuest:'Q003',instanceId32537:'knight-test',day:1},
  tiles:{'0,0':{id:'L001',edges:{E:true},enemies:[raider('raider','travel-1'),raider('ally','travel-1'),raider('next','travel-2')]},
   '1,0':{id:'L003',edges:{W:true},enemies:[]}}};
}
const hit={hitId:'raider-hit',victim:'Lyra',sourceId:'raider',damage:3};

test('EQ005 Defender of the Realm adds one Armor with a living allied Hero only',()=>{
 const g=fixture();
 assert.equal(Sword.armor(g,'Aldric'),1);
 assert.equal(W.normalHero(g,'Aldric').armor,3);
 assert.equal(W.normalHero(g,'Aldric',{heroStats:()=>({armor:3})}).armor,3);
 g.lyra.x=1;
 assert.equal(Sword.armor(g,'Aldric'),0);
 g.lyra.x=0;g.lyra.hp=0;
 assert.equal(Sword.armor(g,'Aldric'),0);
 g.lyra.hp=8;g.conditions=['Disarmed'];
 assert.equal(Sword.armor(g,'Aldric'),0);
});

test('EQ005 Hold the Line pays one general Action and remains spent through rejoin and the same Encounter',()=>{
 const g=fixture(),offer=Sword.offer(g,'Aldric',hit);
 assert.ok(offer);
 assert.equal(g.actions,2);
 assert.deepEqual(Sword.uses(g),[]);
 assert.deepEqual(Sword.accept(g,'Aldric',hit),offer);
 assert.equal(g.actions,1);
 assert.equal(Sword.accept(g,'Aldric',{...hit,hitId:'another-hit',sourceId:'ally'}),null);
 const restored={...g,round:3};delete restored[Sword.field];Sword.preserve(g,restored);
 assert.deepEqual(Sword.uses(restored),[offer]);
 assert.equal(Sword.accept(restored,'Aldric',{...hit,hitId:'next-round'}),null);
 assert.ok(Sword.accept(restored,'Aldric',{...hit,hitId:'next-encounter',sourceId:'next'}));
 assert.equal(restored.actions,0);
 assert.equal(Sword.uses(restored).length,2);
});

test('EQ005 Hold the Line does not apply to non-damaging, out-of-reach or otherwise illegal targets',()=>{
 for(const status of ['Hidden','Stealth','Stunned','Disarmed','Invisible','Downed']){
  const g=fixture();g.conditions=[status];
  assert.equal(Sword.offer(g,'Aldric',hit),null,status);
  assert.equal(g.actions,2);
 }
 const g=fixture();
 assert.equal(Sword.offer(g,'Aldric',{...hit,victim:'Aldric'}),null);
 assert.equal(Sword.offer(g,'Aldric',{...hit,damage:0}),null);
 g.attackOnlyActions=2;
 assert.equal(Sword.offer(g,'Aldric',hit),null);
 g.attackOnlyActions=0;g.lyra.x=1;
 assert.equal(Sword.offer(g,'Aldric',hit),null);
 g.hero.x=g.lyra.x;
 assert.equal(Sword.offer(g,'Aldric',hit),null);
 assert.deepEqual(Sword.uses(g),[]);
});
