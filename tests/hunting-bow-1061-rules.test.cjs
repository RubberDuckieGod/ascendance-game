'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const W=require('../public/enemy-world-v1074.js');

const basic={attackerId:'Rowan',attackerKind:'hero',isAttack:true,weaponAttack:true,ranged:true,damageType:'Physical'};
function fixture(id='E020',enemyOptions={}){
 const enemy={...W.C.get(id),enemyId:id,hp:12,conditions:[],...enemyOptions};
 const game={round:2,phase:'Hero Phase',partyHeroes:['Rowan','Aldric'],hero:{x:0,y:0},hp:12,
  heroRuntimeStates:{Rowan:{hp:9,x:0,y:0,conditions:[]}},equipped:{Rowan:{Weapon:'EQ045',Offhand:null}},
  campaign:{currentQuest:'Q003',instanceId32537:'hunters-eye'},
  tiles:{'0,0':{id:'L001',edges:{E:true},enemies:[]},'1,0':{id:'L003',edges:{W:true},enemies:[enemy]}}};
 return {game,enemy};
}

test('Hunting Bow adds one Damage per Attack against an indexed Beast',()=>{
 const {game,enemy}=fixture();
 const logs=[],options={log:message=>logs.push(message)};
 assert.equal(W.damageEnemy(game,enemy,2,basic,options).damage,3);
 const cardAttack={...basic,equipmentCard1061:'H005-001',weaponAttack:false};
 assert.equal(W.damageEnemy(game,enemy,3,cardAttack,options).damage,4);
 assert.equal(enemy.hp,5);
 assert.equal(logs.filter(message=>message.includes('Hunter’s Eye')).length,2);
});

test('Hunter’s Eye follows print identity and the living equipped attacker',()=>{
 const {game,enemy}=fixture('E007',{name:'Warg Beast'});
 assert.equal(W.damageEnemy(game,enemy,2,basic).damage,2);
 const wolf=fixture('E020',{name:'Goblin escort'});
 assert.equal(W.damageEnemy(wolf.game,wolf.enemy,2,{...basic,isAttack:false}).damage,2);
 assert.equal(W.damageEnemy(wolf.game,wolf.enemy,2,{...basic,equipmentRider1061:true}).damage,2);
 assert.equal(W.damageEnemy(wolf.game,wolf.enemy,2,{...basic,attackerId:'Aldric'}).damage,2);
 wolf.game.equipped.Rowan={Weapon:null,Offhand:'EQ045'};
 assert.equal(W.damageEnemy(wolf.game,wolf.enemy,2,basic).damage,2);
 wolf.game.equipped.Rowan.Weapon='EQ045';
 wolf.game.heroRuntimeStates.Rowan.conditions=['Disarmed'];
 assert.equal(W.damageEnemy(wolf.game,wolf.enemy,2,basic).damage,2);
});

test('Hunter’s Eye is part of the same hit and respects the Enemy’s full prevention',()=>{
 const {game,enemy}=fixture('E020',{conditions:[{name:'Barrier',remaining:2}]});
 assert.equal(W.damageEnemy(game,enemy,1,basic).damage,0);
 assert.equal(enemy.hp,12);
 assert.equal(W.S.has(enemy,'Barrier'),false);
 assert.equal(W.damageEnemy(game,enemy,1,basic).damage,2);
});
