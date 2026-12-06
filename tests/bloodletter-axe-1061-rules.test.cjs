'use strict';

const test=require('node:test'),assert=require('node:assert/strict');
const W=require('../public/enemy-world-v1074.js');
const S=require('../public/status-rules-33627.js');
const Attacks=require('../public/enemy-hero-attack-v1074.js');
const EquipmentReaction=require('../server/spiked-shield-1061.js');
const Bloodletter=require('../server/bloodletter-axe-1061.js');
const Barrier=require('../public/arcane-barrier-1061.js');
const BarrierRoom=require('../server/arcane-barrier-1061.js');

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

test('Bloodletter Axe attributes Shield Bash and Static Reprisal to the equipped defending Hero',()=>{
 for(const {shield,conditions,hp=4,rolls,otherOwner,applied,wardSpent=false} of [
  {shield:true,conditions:['Ward'],applied:false,wardSpent:true},
  {shield:true,conditions:[],otherOwner:true},
  {shield:false,conditions:['Sanctified'],rolls:{sanctified:4},applied:true},
  {shield:false,conditions:['Sanctified'],rolls:{sanctified:6},applied:false},
  {shield:false,conditions:[],hp:1},
 ]){
  const {game,enemy}=fixture({conditions,hp});
  game.roomAuthority3300={};
  enemy.roomEnemyId3301='bloodletter-attacker';
  if(shield)game.equipped.Aldric.Shield='EQ080';else game.equipped.Aldric.Armor='EQ090';
  if(otherOwner){delete game.equipped.Aldric.Weapon;game.equipped.Lyra.Weapon='EQ019';}
  const data={enemyId:enemy.roomEnemyId3301,activeEnemyId:enemy.roomEnemyId3301,
   turnId:`${W.phaseToken(game)}:${W.uid(game,enemy)}:1`,round:game.round,
   heroKey:'0,0',enemyKey:'0,0',heroHpBefore:12,heroHpAfter:shield?12:11,enemyHpBefore:hp,
   enemyHpAfter:hp-1,beforeState:{},heroConditions:[],enemyConditions:conditions,deepWoundsRolls1061:rolls};
  const verify=shield?EquipmentReaction.verify:EquipmentReaction.verifyReprisal;
  const approved=verify(game,'Aldric',data);
  assert.equal(approved.error,undefined,approved.error);
  assert.deepEqual(approved.deepWounds,applied===undefined?undefined:{enemyId:enemy.roomEnemyId3301,applied,wardSpent});
  assert.equal(approved.defeated,hp===1);
  assert.equal(enemy.hp,hp);
  assert.deepEqual(enemy.conditions,conditions);
 }
});

test('Shield Bash can spend Ward before Arcane Barrier applies Deep Wounds to the same attacker',()=>{
 const {game,enemy}=fixture({enemyId:'E001',conditions:['Ward'],hp:4});
 const hero='Vaelis',enemyId='same-azure-attacker';
 const card={id:Barrier.cardId,uid:'warded-attacker-barrier',name:'Arcane Barrier',cost:1,speed:'Reaction'};
 game.partyHeroes=['Aldric',hero];
 game.equipped[hero]={Weapon:'EQ019',Shield:'EQ080'};
 game.heroRuntimeStates={[hero]:{x:0,y:0,hp:4,maxHp:9,actions:1,conditions:[],hand:[card],discard:[]}};
 game.roomAuthority3300={};game.tiles['0,0'].arcaneUntilRound=game.round;enemy.roomEnemyId3301=enemyId;
 const turnId=`${W.phaseToken(game)}:${W.uid(game,enemy)}:1`,hitId=`${turnId}/1`;
 const approvedBarrier=BarrierRoom.offer(game,{cardUid:card.uid,defender:hero,enemyId,enemyKey:'0,0',hitId});
 assert.ok(approvedBarrier);
 const shield=EquipmentReaction.verify(game,hero,{enemyId,activeEnemyId:enemyId,turnId,heroKey:'0,0',enemyKey:'0,0',
  heroHpBefore:4,heroHpAfter:4,enemyHpBefore:4,enemyHpAfter:3,beforeState:{},heroConditions:[],enemyConditions:['Ward']});
 assert.deepEqual(shield.deepWounds,{enemyId,applied:false,wardSpent:true});
 const barrier=BarrierRoom.settle(game,approvedBarrier,{hitId,resolved:true,enemyHp:3,heroHp:4},{prior:[shield]});
 assert.deepEqual(barrier.receipt.retaliation.deepWounds,{applied:true,wardSpent:false,rolls:{}});

 const next=structuredClone(game),target=W.find(next,enemyId,false).en;
 next.phase='World Phase';
 assert.equal(W.damageEnemy(next,target,1,{...owner,attackerId:hero},{deepWounds:true}).deepWounds,false);
 assert.equal(Bloodletter.phaseError(game,next,[shield.deepWounds]),null);
 const retaliation=Barrier.retaliate(next,target,approvedBarrier,{deepWounds:true});
 assert.deepEqual(retaliation,barrier.receipt.retaliation);
 assert.equal(Bloodletter.phaseError(game,next,[shield.deepWounds,{enemyId,...retaliation.deepWounds}]),null);
 assert.deepEqual(target.conditions,['Bleeding']);
 assert.deepEqual(enemy.conditions,['Ward']);
});
