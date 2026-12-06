'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const W=require('../public/enemy-world-v1074.js');

const attack={attackerId:'Aldric',attackerKind:'hero',isAttack:true,weaponAttack:true,eventId:'steel-axe-hit'};
const enemy=(uid,token='crypt',hp=12)=>({enemyId:'E040',name:'Gravebound Soldier',
 enemyUid1074:uid,encounterToken:token,hp,max:hp,armor:2,conditions:[]});
function game(...enemies){
 return {partyHeroes:['Aldric','Lyra'],phase:'Hero Phase',round:2,activeHero:'Aldric',
  campaign:{instanceId32537:'test-campaign',currentQuest:'Q013',questAttempt:1,day:2},
  hero:{x:0,y:0},hp:12,conditions:[],lyra:{x:0,y:0,hp:8,conditions:[]},
  equipped:{Aldric:{Weapon:'EQ015'},Lyra:{}},tiles:{'0,0':{id:'L012',enemies},'1,0':{id:'L013',enemies:[]}}};
}
const hit=(g,en,n=2,context={},options={})=>W.damageEnemy(g,en,n,{...attack,...context},options);
const loss=(g,en)=>W.enemyArmor(g,en);
const receipt=g=>g[W.steelBattleAxeField];

test('Sundering Blow reduces the first surviving damaged Enemy’s effective Armor only, and does not change base Armor',()=>{
 const first=enemy('first'),other=enemy('other'),g=game(first,other);
 first.conditions=[{name:'Barrier',remaining:1}];
 assert.equal(hit(g,first,1).damage,0);
 assert.equal(hit(g,other,1,{attackerKind:'enemy'}).sunderingBlow,undefined);
 assert.equal(receipt(g),undefined);
 const initial=loss(g,first);
 assert.equal(hit(g,first).sunderingBlow.applied,true);
 assert.equal(first.armor,2);
 assert.equal(loss(g,first),initial-1);
 assert.equal(hit(g,other).sunderingBlow,undefined);
 assert.equal(loss(g,other),0);
 assert.equal(hit(g,first).sunderingBlow,undefined);
 assert.equal(loss(g,first),initial-1);

 g.tiles['0,0'].enemies.shift();
 g.tiles['1,0'].enemies.push(first);
 g.round++;g.campaign.day++;
 g.equipped.Lyra.Offhand='EQ015';g.equipped.Aldric.Weapon=null;
 const saved=structuredClone(g),restored=structuredClone(g);delete restored[W.steelBattleAxeField];
 W.preserveSteelBattleAxe(saved,restored);
 assert.equal(loss(restored,restored.tiles['1,0'].enemies[0]),initial-1);
 assert.equal(hit(restored,restored.tiles['0,0'].enemies[0],1,{attackerId:'Lyra'}).sunderingBlow,undefined);
 restored.campaign.questAttempt++;
 W.preserveSteelBattleAxe(saved,restored,{freshAttempt:true});
 assert.equal(loss(restored,restored.tiles['1,0'].enemies[0]),initial);
});

test('Sundering Blow spends a lethal first hit and uses the actual struck Enemy’s Encounter',()=>{
 const fatal=enemy('fatal','crypt',1),other=enemy('other'),later=enemy('later','next-crypt'),g=game(fatal,other,later);
 g.activeEncounter320={token:'some-other-encounter'};
 assert.deepEqual(hit(g,fatal).sunderingBlow,{hero:'Aldric',enemyId:'fatal',eventId:'steel-axe-hit',
  applied:false,encounter:'["test-campaign",null,"Q013",1,"travel","crypt"]'});
 assert.equal(loss(g,fatal),0);
 g.tiles['0,0'].enemies.shift();
 assert.equal(hit(g,other).sunderingBlow,undefined);
 assert.equal(loss(g,later),0);
 assert.equal(hit(g,later).sunderingBlow.applied,true);
 assert.equal(later.armor,2);
 assert.equal(loss(g,later),-1);
});

test('Direct Hero damage and Offhand count, while Disarmed and unverified connected Enemy-phase predictions do not',()=>{
 const first=enemy('first'),next=enemy('second','next'),g=game(first,next);
 const direct={isAttack:false,weaponAttack:false},withReceipt={sunderingBlow:true};
 g.equipped.Aldric={Weapon:null,Offhand:'EQ015'};
 g.conditions=['Disarmed'];
 assert.equal(hit(g,first,1,direct).sunderingBlow,undefined);
 g.conditions=[];
 assert.equal(hit(g,first,1,direct).sunderingBlow.applied,true);
 g.roomAuthority3300={};g.phase='Enemy Phase';
 assert.equal(hit(g,next,1,direct).sunderingBlow,undefined);
 assert.equal(hit(g,next,1,direct,withReceipt).sunderingBlow.applied,true);
});

test('Legacy saves retain already recorded Sundering Armor without a second reduction or client-supplied use',()=>{
 const older=enemy('legacy'),other=enemy('other'),g=game(older,other);
 older.eq015Sundered=true;older.armor=1;
 const restored=structuredClone(g),[oldTarget,newTarget]=restored.tiles['0,0'].enemies;
 delete oldTarget.eq015Sundered;newTarget.eq015Sundered=true;
 W.preserveSteelBattleAxe(g,restored);
 assert.equal(oldTarget.eq015Sundered,true);
 assert.equal(newTarget.eq015Sundered,undefined);
 assert.equal(oldTarget.armor,1);
 assert.equal(loss(restored,oldTarget),0);
 assert.equal(hit(restored,newTarget).sunderingBlow,undefined);
 assert.equal(newTarget.armor,2);
});

test('Verified Shield Bash Sundering distinguishes prevented, surviving and lethal damage in the same Encounter',()=>{
 const Shield=require('../server/spiked-shield-1061.js');
 function option(hp,conditions=[],priorSteelDamage=[]){
  const target=enemy('shield-attacker','crypt',hp);target.roomEnemyId3301='shield-attacker';target.conditions=conditions;
  const g=game(target);g.roomAuthority3300={};g.equipped.Aldric.Shield='EQ080';
  const turnId=`${W.phaseToken(g)}:${W.uid(g,target)}:1`;
  const result=Shield.verify(g,'Aldric',{enemyId:target.roomEnemyId3301,activeEnemyId:target.roomEnemyId3301,turnId,
   heroHpBefore:12,heroHpAfter:12,heroKey:'0,0',enemyKey:'0,0',enemyHpBefore:hp,enemyHpAfter:hp-Number(!conditions.length),
   beforeState:{activationToken:turnId,activationSerial:1},heroConditions:[],enemyConditions:conditions},
  {sunderingBlow:true,priorSteelDamage});
  assert.equal(result.error,undefined);
  assert.equal(target.hp,hp);
  assert.equal(receipt(g),undefined);
  return {g,target,result};
 }
 const blocked=option(4,[{name:'Barrier',remaining:1}]);
 assert.equal(blocked.result.sunderingBlow,undefined);
 const surviving=option(4,[],[blocked.result]);
 assert.equal(surviving.result.sunderingBlow.applied,true);
 W.rememberSteelDamage(surviving.g,surviving.result);
 assert.equal(surviving.target.armor,2);
 assert.equal(loss(surviving.g,surviving.target),-1);
 assert.equal(option(4,[],[surviving.result]).result.sunderingBlow,undefined);
 const lethal=option(1);
 assert.equal(lethal.result.defeated,true);
 assert.equal(lethal.result.sunderingBlow.applied,false);
 assert.equal(option(4,[],[lethal.result]).result.sunderingBlow,undefined);
});
