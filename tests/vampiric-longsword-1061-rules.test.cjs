'use strict';

const assert=require('node:assert/strict');
const {test}=require('node:test');
const W=require('../public/enemy-world-v1074.js');
const A=require('../public/enemy-hero-attack-v1074.js');
const Lighting=require('../public/lighting-loot-rules-1061.js');

function fixture(){
 const enemy=(uid,hp=16)=>({id:'E001',enemyUid1074:uid,roomEnemyId3301:uid,hp,max:hp,armor:0,conditions:[]});
 const first=enemy('first'),second=enemy('second'),weak=enemy('weak',1);
 const g={phase:'Hero Phase',round:2,activeHero:'Aldric',partyHeroes:['Aldric','Lyra'],campaign:{instanceId32537:'vampiric-test',currentQuest:'Q003'},
  hero:{x:0,y:0},hp:6,actions:3,conditions:[],lyra:{x:0,y:0,hp:7,actions:3,conditions:[]},levels:{Aldric:1,Lyra:1},
  equipped:{Aldric:{Weapon:'EQ007'},Lyra:{Weapon:'EQ037'}},roomAuthority3300:{turnHero:'Aldric',startSeqByHero:{Aldric:1,Lyra:1}},
  tiles:{'0,0':{id:'L001',revealed:true,edges:{},enemies:[first,second,weak]}}};
 return {g,first,second,weak};
}
const attack={attackerId:'Aldric',attackerKind:'hero',isAttack:true,weaponAttack:true,damageType:'Physical'};
const hit=(g,enemy,amount=1,choice=attack,options)=>W.damageEnemy(g,enemy,amount,choice,options);
const turn=(g,hero,seq)=>{g.activeHero=g.roomAuthority3300.turnHero=hero;g.roomAuthority3300.startSeqByHero[hero]=seq;};

test('Life Drain recovers one on the first actually damaging hit per Hero turn and persists across reload',()=>{
 const {g,first,second}=fixture();
 assert.equal(hit(g,first,0).damage,0);
 assert.equal(g.hp,6);
 assert.equal(hit(g,first,2).damage,2);
 assert.equal(g.hp,7);
 hit(g,second,3);assert.equal(g.hp,7);
 const reloaded=JSON.parse(JSON.stringify(g));
 const target=W.find(reloaded,'second').en;
 hit(reloaded,target);assert.equal(reloaded.hp,7);
 turn(reloaded,'Lyra',1);
 // A paid, granted hit from Aldric during Lyra’s turn uses that different turn.
 hit(reloaded,target);assert.equal(reloaded.hp,8);
 turn(reloaded,'Aldric',2);
 // An authored extra turn may have the same round number.
 hit(reloaded,target);assert.equal(reloaded.hp,9);
 hit(reloaded,target);assert.equal(reloaded.hp,9);
});

test('Life Drain consumes its first damage opportunity at full Health and honors the regular recovery rules',()=>{
 const {g,first,second}=fixture();
 g.hp=12;
 hit(g,first);assert.equal(g.hp,12);
 g.hp=5;
 hit(g,second);assert.equal(g.hp,5);
 turn(g,'Aldric',2);g.noHealUntilRound=2;
 hit(g,first);assert.equal(g.hp,5);
 delete g.noHealUntilRound;
 hit(g,second);assert.equal(g.hp,5);
});

test('Blood Hunger adds one Attack through the end of the owner’s next activation and does not stack',()=>{
 const {g,first,second,weak}=fixture(),baseline=A.preview(g,'Aldric',{key:'0,0'}).attackValue;
 hit(g,first);
 assert.equal(W.buffs(g,'Aldric','attack'),0);
 assert.equal(hit(g,weak).defeated,true);
 assert.equal(W.buffs(g,'Aldric','attack'),1);
 assert.equal(A.preview(g,'Aldric',{key:'0,0'}).attackValue,baseline+1);
 assert.deepEqual(g.conditions,[]);
 assert.equal(hit(g,second,16).defeated,true);
 assert.equal(W.buffs(g,'Aldric','attack'),1);
 W.heroEnd(g,'Aldric',{token:W.S.activationToken(g,'Aldric')});
 turn(g,'Lyra',1);W.heroEnd(g,'Lyra',{token:W.S.activationToken(g,'Lyra')});
 assert.equal(W.buffs(g,'Aldric','attack'),1);
 turn(g,'Aldric',2);W.heroStart(g,'Aldric',{token:W.S.activationToken(g,'Aldric')});
 assert.equal(A.preview(g,'Aldric',{key:'0,0'}).attackValue,baseline+1);
 W.heroEnd(g,'Aldric',{token:W.S.activationToken(g,'Aldric')});
 assert.equal(A.preview(g,'Aldric',{key:'0,0'}).attackValue,baseline);
});

test('Carried, disarmed, downed and unrelated Hero or environmental sources do not activate the sword',()=>{
 for(const prepare of [g=>{g.equipped.Aldric.Weapon='EQ003';g.inventory={Aldric:[{id:'EQ007',kind:'equipment',qty:1}]};},
  g=>{g.conditions=['Disarmed'];},g=>{g.hp=0;}]){
  const {g,weak}=fixture();prepare(g);
  const before=g.hp;
  assert.equal(hit(g,weak).defeated,true);
  assert.equal(g.hp,before);assert.equal(W.buffs(g,'Aldric','attack'),0);
 }
 for(const source of [{...attack,attackerId:'Lyra'},{...attack,attackerKind:'environment'},{...attack,attackerKind:'enemy'}]){
  const {g,weak}=fixture();hit(g,weak,1,source);
  assert.equal(g.hp,6);assert.equal(W.buffs(g,'Aldric','attack'),0);
 }
});

test('Blood Hunger respects the native solo and room end-turn tokens',()=>{
 for(const mode of ['solo','room']){
  const {g,weak}=fixture();
  if(mode==='room')Object.assign(g.roomAuthority3300,{version:'3.36.21',round:2,started:{Aldric:true}});
  else{delete g.roomAuthority3300;g.statusActivation33627={start:'native-solo:2:Aldric:1'};}
  const token=mode==='room'?Lighting.roomActivationToken(g,'Aldric',g.roomAuthority3300):g.statusActivation33627.start;
  W.damageEnemy(g,weak,1,attack);
  W.heroEnd(g,'Aldric',{token});
  assert.equal(W.buffs(g,'Aldric','attack'),1,mode);
  W.heroEnd(g,'Aldric',{token:'next-started-Aldric-turn'});
  assert.equal(W.buffs(g,'Aldric','attack'),0,mode);
 }
});
