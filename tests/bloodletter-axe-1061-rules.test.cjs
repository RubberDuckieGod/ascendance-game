'use strict';

const test=require('node:test'),assert=require('node:assert/strict');
const W=require('../public/enemy-world-v1074.js');
const S=require('../public/status-rules-33627.js');
const Attacks=require('../public/enemy-hero-attack-v1074.js');

function fixture({enemyId='E040',conditions=[],hp=12}={}){
 const enemy={enemyId,name:'Target',enemyUid1074:'bloodletter-target',hp,max:hp,armor:2,conditions};
 const game={phase:'Hero Phase',round:2,activeHero:'Aldric',partyHeroes:['Aldric','Lyra'],
  hero:{x:0,y:0},hp:12,conditions:[],lyra:{x:0,y:0,hp:8,conditions:[]},
  campaign:{instanceId32537:'bloodletter-case',currentQuest:'Q013',day:1},
  equipped:{Aldric:{Weapon:'EQ019'},Lyra:{}},tiles:{'0,0':{id:'L012',enemies:[enemy]}}};
 return {game,enemy};
}
const owner={attackerId:'Aldric',attackerKind:'hero',isAttack:false,weaponAttack:false};

test('Deep Wounds adds one Bleeding Condition from owned direct damage and only activation start ticks it',()=>{
 const {game,enemy}=fixture({conditions:['Guarded']});
 assert.equal(W.damageEnemy(game,enemy,2,owner).deepWounds,true);
 assert.deepEqual(enemy.conditions,['Guarded','Bleeding']);
 assert.equal(enemy.hp,10);
 assert.equal(W.damageEnemy(game,enemy,2,{...owner,isAttack:true,weaponAttack:true}).deepWounds,undefined);
 assert.equal(enemy.hp,8);
 assert.equal(W.damageEnemy(game,enemy,1,{attackerKind:'enemy'}).deepWounds,undefined);
 assert.equal(enemy.hp,7);
 assert.deepEqual(enemy.conditions,['Guarded','Bleeding']);
 S.start(enemy,{token:'activation-one',round:2});
 S.start(enemy,{token:'activation-one',round:2});
 assert.equal(enemy.hp,6);
 const saved=structuredClone(game).tiles['0,0'].enemies[0];
 S.start(saved,{token:'activation-two',round:3});
 assert.equal(saved.hp,5);
 assert.deepEqual(saved.conditions,['Guarded','Bleeding']);
});

test('Deep Wounds respects Ward, Zeal, Sanctified, Disarmed, zero damage, and lethal hits',()=>{
 const guarded=fixture({conditions:['Ward','Sanctified']});
 assert.equal(W.damageEnemy(guarded.game,guarded.enemy,1,owner).deepWounds,false);
 assert.deepEqual(guarded.enemy.conditions,['Sanctified']);
 assert.equal(W.damageEnemy(guarded.game,guarded.enemy,1,owner,{deepWoundsRolls1061:{sanctified:6}}).deepWounds,false);
 assert.deepEqual(guarded.enemy.conditions,['Sanctified']);
 const zeal=fixture({enemyId:'E109'});
 assert.equal(W.damageEnemy(zeal.game,zeal.enemy,1,owner,{deepWoundsRolls1061:{zeal:5}}).deepWounds,false);
 assert.equal(W.damageEnemy(zeal.game,zeal.enemy,1,owner).deepWounds,true);
 const other=fixture();
 for(const event of [{attackerKind:'environment'},{...owner,attackerId:'Lyra'},{...owner,attackerKind:'enemy'}])
  assert.equal(W.damageEnemy(other.game,other.enemy,1,event).deepWounds,undefined);
 other.game.conditions.push('Disarmed');
 assert.equal(W.damageEnemy(other.game,other.enemy,1,owner).deepWounds,undefined);
 other.game.conditions=[];
 assert.equal(W.damageEnemy(other.game,other.enemy,0,owner).deepWounds,undefined);
 assert.equal(W.damageEnemy(other.game,other.enemy,99,owner).deepWounds,undefined);
 assert.deepEqual(other.enemy.conditions,[]);
});

test('Blood Frenzy raises an Attack against the actual Bleeding Enemy by one and leaves other Attack values alone',()=>{
 const {game,enemy}=fixture({conditions:['Bleeding']});
 const quote=(target,setup=()=>{})=>{
  const copy=structuredClone(game);
  setup(copy);
  return Attacks.resolve(copy,'Aldric',{key:'0,0'},{enemy:target});
 };
 const normal=quote({...enemy,conditions:[]});
 const bleeding=quote(enemy);
 assert.equal(bleeding.attackValue,normal.attackValue+1);
 assert.equal(bleeding.breakdown.weapon,normal.breakdown.weapon+1);
 assert.equal(quote(undefined).attackValue,normal.attackValue);
 assert.equal(W.bloodFrenzy(game,'Lyra',enemy),0);
 assert.equal(W.bloodFrenzy(game,'Aldric',{...enemy,hp:0}),0);
 game.equipped.Aldric={Offhand:'EQ019'};
 assert.equal(W.bloodFrenzy(game,'Aldric',enemy),1);
 game.conditions=['Disarmed'];
 assert.equal(W.bloodFrenzy(game,'Aldric',enemy),0);
});
