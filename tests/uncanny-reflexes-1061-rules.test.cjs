'use strict';

const assert=require('node:assert/strict');
const {test}=require('node:test');
const Rules=require('../server/uncanny-reflexes-1061.js');

function fixture(){
 const attacker={id:'E001',roomEnemyId3301:'attacker',hp:8,max:8,conditions:[]};
 const other={...attacker,roomEnemyId3301:'other'};
 const game={round:3,phase:'Enemy Phase',campaign:{currentQuest:'Q003'},partyHeroes:['Lyra'],
  lyra:{x:0,y:0,hp:8,actions:2,conditions:[]},equipped:{Lyra:{}},
  lyraHand:[{id:'H002-010',uid:'uncanny',cost:1,speed:'Reaction'}],tiles:{
   '0,0':{id:'L003',edges:{E:true},enemies:[attacker,other]},
   '1,0':{id:'L001',edges:{W:true},enemies:[]}}};
 const play={id:'choice',enemyId:'attacker',actionsBefore:2,receipt:{optionId:'counter',cardUid:'uncanny'}};
 const strike={sourceEnemyId:'attacker',sourceKey:'0,0',sourceConditions:[],enemyId:'attacker',enemyKey:'0,0',
  enemyHpBefore:8,enemyHpAfter:6,enemyConditions:[],heroKey:'0,0',heroHp:6,heroConditions:[],
  incoming:2,afterDamage:2,beforeState:{},payment:{cardUid:'uncanny',before:2,after:1,attackOnly:0,discarded:true},
  attack:{attackerId:'Lyra',eventId:'strike',isAttack:true,weaponAttack:false,ranged:false,damageType:'Physical'}};
 return {game,play,strike};
}

test('H002-010 validates the paid Basic Attack without mutating the phase baseline',()=>{
 const {game,play,strike}=fixture(),prior=structuredClone(game);
 assert.deepEqual(Rules.settle(game,play,strike),{strike:{hero:'Lyra',cardUid:'uncanny',eventId:'strike',
  sourceEnemyId:'attacker',targetId:'attacker',beforeHp:8,afterHp:6,damage:2}});
 assert.deepEqual(game,prior);
});

for(const [label,alter,reason] of [
 ['declined choice',({play})=>play.receipt.optionId='decline',/accepted counterattack/],
 ['unchosen response',({play})=>play.receipt.optionId='stealth',/accepted counterattack/],
 ['different declaring Enemy',({strike})=>strike.sourceEnemyId='other',/declaring Enemy/],
 ['another Enemy in the same Location',({strike})=>strike.enemyId='other',/legal defender/],
 ['different physical card',({strike})=>strike.payment.cardUid='other-card',/exact Reaction card/],
 ['card already discarded',({game})=>game.lyraHand=[],/exact Reaction card/],
 ['free Attack Action as Reaction payment',({strike})=>strike.payment.attackOnly=2,/saved general Action/],
 ['an undiscarded card',({strike})=>strike.payment.discarded=false,/exact Reaction card/],
 ['an unspent Reaction Action',({strike})=>strike.payment.after=2,/saved general Action/],
 ['too many claimed Actions',({strike})=>Object.assign(strike.payment,{before:4,after:3}),/saved general Action/],
 ['defeated Lyra',({strike})=>strike.heroHp=0,/revealed Locations/],
 ['Stunned Lyra',({strike})=>strike.heroConditions=['Stunned'],/legal Basic Attack target/],
 ['Hidden attacker',({strike})=>{strike.sourceConditions=['Hidden'];strike.enemyConditions=['Hidden']},/legal Basic Attack target/],
 ['non-Attack damage',({strike})=>strike.attack.isAttack=false,/reported Attack/],
 ['unowned Weapon rider',({strike})=>strike.attack.weaponAttack=true,/current weapon/],
 ['invented damage after defenses',({strike})=>{strike.enemyHpAfter=4;strike.afterDamage=4},/Enemy’s defenses/],
 ['prevention ignored',({strike})=>strike.enemyConditions=['Protected'],/Enemy’s defenses/],
]) test(`H002-010 refuses ${label}`,()=>{
 const data=fixture();alter(data);
 assert.match(Rules.settle(data.game,data.play,data.strike).error,reason);
});

test('H002-010 allows a true no-damage strike and does not misreport prevention as a hit',()=>{
 const {game,play,strike}=fixture();
 Object.assign(strike,{sourceConditions:['Protected'],enemyConditions:['Protected'],incoming:1,enemyHpAfter:8,afterDamage:0});
 assert.equal(Rules.settle(game,play,strike).strike?.damage,0);
});

test('H002-010 resolves only inside the current weapon range across a revealed connection',()=>{
 const {game,play,strike}=fixture();
 strike.attack.ranged=true;
 Object.assign(strike,{sourceKey:'1,0',enemyKey:'1,0'});
 assert.match(Rules.settle(game,play,strike).error,/legal Basic Attack target/);
 for(const weapon of ['EQ029','EQ069']){
  game.equipped.Lyra.Weapon=weapon;
  assert.equal(Rules.settle(game,play,strike).strike?.targetId,'attacker');
 }
 strike.heroConditions=['Disarmed'];
 assert.match(Rules.settle(game,play,strike).error,/legal Basic Attack target/);
 strike.heroConditions=[];
 game.tiles['1,0'].edges.W=false;
 assert.match(Rules.settle(game,play,strike).error,/legal Basic Attack target/);
});


test('H002-010 replays Thick Hide in the ordinary World Phase job',()=>{
 const {game,play,strike}=fixture();
 game.phase='Hero Phase';
 game.tiles['0,0'].enemies[0].id='E024';
 Object.assign(strike,{enemyHpAfter:7,afterDamage:1});
 assert.equal(Rules.settle(game,play,strike).strike?.damage,1);
 assert.match(Rules.settle(game,play,strike,{immediate:true}).error,/Enemy’s defenses/);
 Object.assign(strike,{enemyHpAfter:6,afterDamage:2});
 assert.equal(Rules.settle(game,play,strike,{immediate:true}).strike?.damage,2);
});

test('H002-010 permits an Enemy whose legacy Stealth broke when it declared the Attack',()=>{
 const {game,play,strike}=fixture();
 game.tiles['0,0'].enemies[0].stealth=true;
 assert.equal(Rules.settle(game,play,strike).strike?.damage,2);
});

test('H002-010 can counter with the loaded crossbow but cannot fire its unloaded copy',()=>{
 const {game,play,strike}=fixture();
 game.equipped.Lyra.Weapon='EQ057';
 assert.equal(Rules.settle(game,play,strike).strike?.damage,2);
 game.explosiveCrossbow1061={EQ057:true};
 assert.match(Rules.settle(game,play,strike).error,/legal Basic Attack target/);
});

test('H002-010 admits EQ073 Hex only on the exact verified positive counterattack',()=>{
 const {game,play,strike}=fixture();
 game.equipped.Lyra.Weapon='EQ073';
 strike.enemyStatusSerial=1;
 const settled=Rules.settle(game,play,strike);
 assert.deepEqual(settled.wandCurseProof1061,{hero:'Lyra',round:3,targetId:'attacker',targetUid:'attacker',
  eventId:'strike',endActivation:2,afterHp:6});
 assert.equal(game.tiles['0,0'].enemies[0].hp,8);
 assert.equal(game.enemyRules1074,undefined);
 for(const enemyStatusSerial of [undefined,-1,2,10]){
  assert.match(Rules.settle(game,play,{...strike,enemyStatusSerial}).error,/Enemy activation/);
 }
 const prevented={...strike,sourceConditions:['Protected'],enemyConditions:['Protected'],incoming:1,enemyHpAfter:8,afterDamage:0};
 assert.equal(Rules.settle(game,play,prevented).wandCurseProof1061,undefined);
 const lethal={...strike,incoming:8,enemyHpAfter:0,afterDamage:8};
 assert.equal(Rules.settle(game,play,lethal).wandCurseProof1061?.afterHp,0);
 game.equipped.Lyra.Weapon='EQ045';
 assert.equal(Rules.settle(game,play,strike).wandCurseProof1061,undefined);
});

test('H002-010 offers Earthbreaker from the original paid counter when Lyra actually wields the Maul',()=>{
 const {game,play,strike}=fixture();
 game.equipped.Lyra.Weapon='EQ023';
 game.equippedInstances1061={Lyra:{Weapon:{id:'EQ023',instanceId:'physical-maul'}}};
 strike.attack.weaponAttack=true;
 strike.maulWeapon1061='physical-maul';
 const result=Rules.settle(game,play,strike);
 assert.equal(result.strike.damage,2);
 assert.equal(result.maulBefore.enemyId,'attacker');
 assert.equal(result.maulOffer.hero,'Lyra');
 assert.equal(result.maulOffer.target,'attacker');
 assert.equal(result.maulOffer.weapon,'physical-maul');
 assert.deepEqual(result.maulOffer.moves.map(row=>row.tileKey),['1,0']);
 assert.match(Rules.settle(game,play,{...strike,maulWeapon1061:'another-copy'}).error,/actual equipped Maul/);
 const prevented={...strike,sourceConditions:['Protected'],enemyConditions:['Protected'],incoming:1,enemyHpAfter:8,afterDamage:0};
 assert.equal(Rules.settle(game,play,prevented).maulOffer,undefined);
 assert.equal(game.tiles['0,0'].enemies[0].hp,8);
});

test('H002-010 applies one Heavy Impact on a genuine immovable attacker and never offers a Push',()=>{
 const {game,play,strike}=fixture();
 game.equipped.Lyra.Weapon='EQ023';
 strike.attack.weaponAttack=true;
 Object.assign(strike,{maulWeapon1061:'EQ023',sourceConditions:['Immovable'],enemyConditions:['Immovable'],enemyHpAfter:5,afterDamage:3});
 const result=Rules.settle(game,play,strike);
 assert.equal(result.strike.damage,3);
 assert.equal(result.maulOffer,undefined);
 assert.match(Rules.settle(game,play,{...strike,enemyHpAfter:6,afterDamage:2}).error,/Enemy’s defenses/);
});
