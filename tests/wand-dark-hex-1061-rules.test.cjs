'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const W=require('../public/enemy-world-v1074.js');

function fixture(){
 const game={
  campaign:{instanceId32537:'dark-hex-rules',currentQuest:'Q009',day:1,questAttempt:1},
  phase:'Hero Phase',round:2,partyHeroes:['Vaelis','Malachar'],activeHero:'Vaelis',
  heroRuntimeStates:{Vaelis:{hp:8,x:0,y:0,conditions:[]},Malachar:{hp:8,x:0,y:0,conditions:[]}},
  equipped:{Vaelis:{Weapon:'EQ072'},Malachar:{Weapon:'EQ062'}},
  tiles:{'0,0':{id:'L026',enemies:[]}},
 };
 const makeEnemy=(enemyUid1074,hp)=>({...W.C.byId.E001,enemyUid1074,hp,armor:3,conditions:[]});
 const first=makeEnemy('first',8),second=makeEnemy('second',8),fallen=makeEnemy('fallen',1);
 game.tiles['0,0'].enemies=[first,second,fallen];
 return {game,first,second,fallen};
}

function damage(game,enemy,amount,attackerId='Vaelis',options={}){
 return W.damageEnemy(game,enemy,amount,{attackerId,isAttack:true,...options});
}

const armor=(game,enemy)=>enemy.armor+W.enemyArmor(game,enemy);

test('Dark Hex needs the equipped Wand and actual damage by its wearer',()=>{
 const {game,first,second}=fixture();
 assert.equal(armor(game,first),3);
 assert.equal(damage(game,first,2,'Malachar').damage,2);
 assert.equal(damage(game,first,0).damage,0);
 first.conditions=['Protected'];
 assert.equal(damage(game,first,1).damage,0);
 assert.equal(damage(game,first,1,'Vaelis',{attackerKind:'environment'}).damage,1);
 assert.equal(armor(game,first),3);
 assert.equal(game.enemyRules1074.receipts.darkHex1061,undefined);

 game.equipped.Vaelis.Weapon='EQ061';
 game.inventory={Vaelis:[{kind:'equipment',id:'EQ072',qty:1}]};
 assert.equal(damage(game,first,1).damage,1);
 assert.equal(armor(game,first),3);
 game.equipped.Vaelis.Weapon='EQ072';
 game.heroRuntimeStates.Vaelis.conditions=['Disarmed'];
 assert.equal(damage(game,first,1).damage,1);
 assert.equal(armor(game,first),3);
 game.heroRuntimeStates.Vaelis.conditions=[];

 assert.equal(damage(game,first,1).damage,1);
 assert.equal(armor(game,first),2);
 assert.equal(damage(game,second,1).damage,1);
 assert.equal(armor(game,second),3);
 assert.equal(game.enemyRules1074.receipts.darkHex1061.Vaelis,2);
});

test('Dark Hex remains after round close and expires at the wearer’s next genuine activation',()=>{
 const {game,first,second}=fixture();
 assert.equal(W.heroStart(game,'Vaelis',{token:'owner-turn-1'}),true);
 assert.equal(damage(game,first,1).damage,1);
 assert.equal(armor(game,first),2);
 assert.equal(W.heroStart(game,'Vaelis',{token:'owner-turn-1'}),false);
 game.phase='World Phase';
 assert.equal(W.phaseEnd(game),true);
 game.phase='Hero Phase';
 game.round=3;
 assert.equal(W.heroStart(game,'Malachar',{token:'other-turn-2'}),true);
 assert.equal(armor(game,first),2);

 const restored=structuredClone(game),[restoredFirst,restoredSecond]=restored.tiles['0,0'].enemies;
 assert.equal(armor(restored,restoredFirst),2);
 delete restored.enemyRules1074.receipts.darkHex1061;
 restored.enemyRules1074.effects=[];
 W.preserve(game,restored);
 assert.equal(armor(restored,restoredFirst),2);
 assert.equal(W.heroStart(restored,'Vaelis',{token:'owner-turn-2'}),true);
 assert.equal(armor(restored,restoredFirst),3);
 assert.equal(damage(restored,restoredSecond,1).damage,1);
 assert.equal(armor(restored,restoredSecond),2);
});

test('A lethal first hit spends Dark Hex, and an extra turn does not refresh it in the same round',()=>{
 const {game,first,second,fallen}=fixture();
 assert.equal(damage(game,fallen,1).defeated,true);
 assert.equal(game.enemyRules1074.receipts.darkHex1061.Vaelis,2);
 assert.equal(armor(game,fallen),3);
 assert.equal(damage(game,first,1).damage,1);
 assert.equal(armor(game,first),3);

 game.round=3;
 W.heroStart(game,'Vaelis',{token:'owner-next-round'});
 assert.equal(damage(game,first,1).damage,1);
 assert.equal(armor(game,first),2);
 W.heroStart(game,'Vaelis',{token:'owner-earned-extra-turn'});
 assert.equal(armor(game,first),3);
 assert.equal(damage(game,second,1).damage,1);
 assert.equal(armor(game,second),3);
});
