'use strict';

const assert=require('node:assert/strict');
const {test}=require('node:test');
const Rules=require('../server/uncanny-reflexes-1061.js');
const World=require('../public/enemy-world-v1074.js');
const Attack=require('../public/enemy-hero-attack-v1074.js');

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

for(const immediate of [false,true])test(`EQ015 Uncanny Reflexes protects first actual damage and Basic range in ${immediate?'an immediate activation':'the World Phase'}`,()=>{
 const {game,play,strike}=fixture(),[source,other]=game.tiles['0,0'].enemies;
 game.equipped.Lyra.Weapon='EQ015';
 game.roomAuthority3300={};
 source.id='E010';other.id='E018';
 Object.assign(source,{encounterToken:'steel-uncanny'});Object.assign(other,{encounterToken:'steel-uncanny'});
 strike.enemyId='other';
 const before=structuredClone(game),first=Rules.settle(game,play,strike,{immediate});
 assert.deepEqual(first.sunderingBlow,{hero:'Lyra',enemyId:'other',eventId:'strike',applied:true,
  encounter:require('../public/healing-summons-rules-33627.js').divineResolveEncounter(game,other)});
 assert.deepEqual(game,before);
 assert.match(Rules.settle(game,play,{...strike,enemyId:'attacker'},{immediate}).error,/original attacker or its legal defender/);
 const prevented={...strike,enemyConditions:['Protected'],incoming:1,afterDamage:0,enemyHpAfter:8};
 assert.equal(Rules.settle(game,play,prevented,{immediate}).strike.damage,0);
 assert.equal(Rules.settle(game,play,prevented,{immediate}).sunderingBlow,undefined);
 const subsequent=Rules.settle(game,play,strike,{immediate,priorSteelDamage:[first]});
 assert.equal(subsequent.strike.damage,2);
 assert.equal(subsequent.sunderingBlow,undefined);
 const lethal={...strike,incoming:8,afterDamage:8,enemyHpAfter:0};
 assert.deepEqual(Rules.settle(game,play,lethal,{immediate}).sunderingBlow,{...first.sunderingBlow,applied:false});
 const adjacent={...strike,enemyId:'attacker',enemyKey:'1,0',sourceKey:'1,0',attack:{...strike.attack,ranged:true}};
 assert.match(Rules.settle(game,play,adjacent,{immediate}).error,/original attacking Enemy must still be a legal Basic/);
 assert.equal(Rules.settle(game,play,{...strike,heroConditions:['Disarmed']},{immediate}).sunderingBlow,undefined);
});

test('EQ116 Channel verifies Lyra’s physical Uncanny Reflexes with the current Round limit',()=>{
 const {game,play,strike}=fixture(),hero='Lyra';
 game.equipped[hero].Weapon='EQ116';
 Object.assign(game.tiles['0,0'],{id:'L068',traits:['Urban','Academic','Arcane'],arcaneUntilRound:game.round});
 const receipt={round:game.round,cardUid:play.receipt.cardUid,eventId:strike.attack.eventId};
 const boosted=structuredClone(strike);
 Object.assign(boosted,{enemyHpAfter:4,afterDamage:4});
 boosted.attack.channelAttack1061={round:game.round,cardUid:receipt.cardUid,minimum:1,withoutBonus:2};
 const result=Rules.settle(game,play,boosted);
 assert.deepEqual(result.channelAttack1061,{hero,scope:World.scope(game),receipt});
 assert.equal(result.strike.damage,4);
 assert.match(Rules.settle(game,play,strike).error,/Channel requires/);
 World.takeChannelAttack(game,hero,receipt,receipt.eventId);
 assert.match(Rules.settle(game,play,boosted).error,/Channel requires/);
 assert.equal(Rules.settle(game,play,strike).strike.damage,2);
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

test('Heavy Crossbow Uncanny Reflexes verifies the ranged shot and unloads on prevented damage',()=>{
 for(const immediate of [false,true]){
  const {game,play,strike}=fixture();
  game.equipped.Lyra.Weapon='EQ054';
  game.equippedInstances1061={Lyra:{Weapon:{id:'EQ054',instanceId:'heavy-uncanny'}}};
  const copy=Attack.reloadableCrossbow(game,'Lyra','EQ054').copy;
  const before=structuredClone(game),attack={...strike.attack,weaponId:'EQ054',ranged:true};
  const claim={...strike,attack,sourceKey:'1,0',enemyKey:'1,0'};
  const resolved=Rules.settle(game,play,claim,{immediate});
  assert.equal(resolved.heavyCrossbowCopy,copy);
  assert.equal(resolved.strike.damage,2);
  const prevented=Rules.settle(game,play,{...claim,sourceConditions:['Barrier'],enemyConditions:['Barrier'],enemyHpAfter:8,afterDamage:0},{immediate});
  assert.equal(prevented.strike.damage,0);
  assert.equal(prevented.heavyCrossbowCopy,copy);
  assert.match(Rules.settle(game,play,{...claim,attack:{...attack,weaponId:undefined}},{immediate}).error,/actual equipped Heavy Crossbow/);
  assert.deepEqual(game,before);
  game.tiles['1,0'].edges.W=false;
  assert.match(Rules.settle(game,play,claim,{immediate}).error,/legal Basic Attack target/);
  game.tiles['1,0'].edges.W=true;
  game[Attack.explosiveCrossbowField]={[copy]:true};
  assert.match(Rules.settle(game,play,claim,{immediate}).error,/Reload the Heavy Crossbow/);
 }
});

test('EQ058 Uncanny Reflexes validates the exact ready Arcane Ballista and its Force shot',()=>{
 const {game,play,strike}=fixture();
 game.equipped.Lyra.Weapon='EQ058';
 game.equippedInstances1061={Lyra:{Weapon:{id:'EQ058',instanceId:'lyra-uncanny-ballista'}}};
 const copy=Attack.arcaneBallistaCopy(game,'Lyra'),barrier={name:'Barrier',remaining:2};
 Object.assign(game.tiles['0,0'].enemies[0],{hp:20,max:20,armor:15,conditions:[barrier]});
 const prior=structuredClone(game);
 Object.assign(strike,{sourceKey:'1,0',enemyKey:'1,0',sourceConditions:[barrier],enemyConditions:[barrier],
  enemyHpBefore:20,enemyHpAfter:10,incoming:10,afterDamage:10});
 Object.assign(strike.attack,{weaponId:'EQ058',weaponAttack:true,ranged:true,damageType:'Force',
  arcaneBallista1061:{copy,cardUid:play.receipt.cardUid}});
 for(const immediate of [false,true]){
  const resolved=Rules.settle(game,play,strike,{immediate});
  assert.equal(resolved.error,undefined);
  assert.equal(resolved.arcaneBallistaCopy,copy);
  assert.equal(resolved.strike.damage,10);
  const stopped={...strike,sourceConditions:[barrier,'Protected'],enemyConditions:[barrier,'Protected'],
   incoming:1,enemyHpAfter:20,afterDamage:0};
  assert.equal(Rules.settle(game,play,stopped,{immediate}).arcaneBallistaCopy,copy);
 }
 assert.deepEqual(game,prior);
 assert.match(Rules.settle(game,play,{...strike,attack:{...strike.attack,damageType:'Physical'}}).error,/reported Attack/);
 const wrongCopy={...strike,attack:{...strike.attack,arcaneBallista1061:{copy:'EQ058:copy:other',cardUid:play.receipt.cardUid}}};
 assert.match(Rules.settle(game,play,wrongCopy).error,/exact equipped Arcane Ballista/);
 const ordinary={...strike,attack:{...strike.attack,weaponId:undefined,arcaneBallista1061:undefined,damageType:'Physical',weaponAttack:false},
  incoming:1,enemyHpAfter:20,afterDamage:0};
 assert.match(Rules.settle(game,play,ordinary).error,/exact equipped Arcane Ballista/);
 game[Attack.arcaneBallistaField]={[copy]:true};
 assert.match(Rules.settle(game,play,strike).error,/Exhausted/);
 delete game[Attack.arcaneBallistaField];
 game.tiles['1,0'].edges.W=false;
 assert.match(Rules.settle(game,play,strike).error,/legal Basic Attack target/);
});

test('Uncanny Reflexes can counter unarmed when disarmed and does not unload an unusable Heavy Crossbow',()=>{
 const {game,play,strike}=fixture();
 game.equipped.Lyra.Weapon='EQ054';
 strike.heroConditions=['Disarmed'];
 const result=Rules.settle(game,play,strike);
 assert.equal(result.strike.damage,2);
 assert.equal(result.heavyCrossbowCopy,undefined);
 assert.match(Rules.settle(game,play,{...strike,attack:{...strike.attack,weaponId:'EQ054'}}).error,/actual equipped Heavy Crossbow/);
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

function vampiricFixture(){
 const {game,play,strike}=fixture();
 game.equipped.Lyra.Weapon='EQ007';
 game.equippedInstances1061={Lyra:{Weapon:{id:'EQ007',instanceId:'lyra-finite-sword'}}};
 const turn=World.phaseToken(game)+':attacker:1';
 play.vampiricTurn=turn;
 strike.vampiricTurn1061=turn;
 strike.vampiricWeapon1061='lyra-finite-sword';
 strike.beforeState={activationToken:turn};
 strike.attack.weaponAttack=true;
 return {game,play,strike,turn};
}

test('Lyra’s exact physical Vampiric Longsword needs its original declared Enemy activation',()=>{
 const {game,play,strike,turn}=vampiricFixture();
 assert.equal(Rules.activeVampiricTurn(game,game.tiles['0,0'].enemies[0],turn,false),true);
 const before=structuredClone(game);
 assert.deepEqual(Rules.settle(game,play,strike).vampiricUncanny,{
  hero:'Lyra',enemyId:'attacker',sourceEnemyId:'attacker',weapon:'lyra-finite-sword',eventId:'strike',turn,
  enemyHpBefore:8,enemyHpAfter:6,heroHpBefore:6,heroHpAfter:7,effects:{lifeDrain:{turn,healed:1},blood:null},
 });
 assert.deepEqual(game,before);
 assert.match(Rules.settle(game,play,{...strike,vampiricWeapon1061:'other-copy'}).error,/actual equipped Vampiric/);
 assert.match(Rules.settle(game,play,{...strike,vampiricTurn1061:turn.replace('attacker','other')}).error,/original declaring Enemy/);
 assert.match(Rules.settle(game,play,{...strike,beforeState:{}}).error,/original declaring Enemy/);
 assert.match(Rules.settle(game,{...play,vampiricTurn:turn.replace(/:1$/,':2')},strike).error,/original declaring Enemy/);
 assert.match(Rules.settle(game,play,{...strike,enemyId:'other'}).error,/legal defender/);
});

test('Immediate Uncanny Reflexes drains once per original Enemy activation and earns Blood Hunger only on defeat',()=>{
 const {game,play,strike,turn}=vampiricFixture();
 game.phase='Hero Phase';
 const first=Rules.settle(game,play,strike,{immediate:true}).vampiricUncanny;
 assert.deepEqual(first.effects,{lifeDrain:{turn,healed:1},blood:null});
 assert.match(Rules.settle(game,play,strike,{immediate:true,vampiricUses:[first]}).error,/distinct counterattack/);
 const lethal={...strike,enemyHpBefore:6,enemyHpAfter:0,incoming:6,afterDamage:6,heroHp:7,
  attack:{...strike.attack,eventId:'next-strike'}};
 const next=Rules.settle(game,play,lethal,{immediate:true,vampiricUses:[first]}).vampiricUncanny;
 assert.equal(next.heroHpAfter,7);
 assert.equal(next.effects.lifeDrain,null);
 assert.deepEqual([next.effects.blood.ability,next.effects.blood.amount,next.effects.blood.duration],['Blood Hunger',1,'endNextHeroActivation']);
 const prevented={...strike,sourceConditions:['Protected'],enemyConditions:['Protected'],incoming:1,enemyHpAfter:8,afterDamage:0};
 const stopped=Rules.settle(game,play,prevented,{immediate:true}).vampiricUncanny;
 assert.equal(stopped.effects,null);
 assert.equal(stopped.heroHpAfter,6);
});

test('A legal Bodyguard redirect retains the declaring Enemy turn for Vampiric Longsword',()=>{
 const {game,play,strike,turn}=vampiricFixture();
 game.tiles['0,0'].enemies[0].id='E010';
 game.tiles['0,0'].enemies[1].id='E018';
 Object.assign(strike,{enemyId:'other',beforeState:{activationToken:'a separate Enemy activation'}});
 const {vampiricUncanny}=Rules.settle(game,play,strike);
 assert.equal(vampiricUncanny.sourceEnemyId,'attacker');
 assert.equal(vampiricUncanny.enemyId,'other');
 assert.equal(vampiricUncanny.turn,turn);
 assert.equal(vampiricUncanny.heroHpAfter,7);
});

test('Lyra’s paid Uncanny Reflexes applies Deep Wounds only from her Axe on the verified counterattack target',()=>{
 const {game,play,strike}=fixture();
 game.equipped.Lyra.Weapon='EQ019';game.roomAuthority3300={};
 const first=Rules.settle(game,play,strike);
 assert.deepEqual(first.deepWounds,{enemyId:'attacker',applied:true,wardSpent:false});
 assert.equal(first.strike.damage,2);
 assert.equal(Rules.settle(game,play,{...strike,enemyConditions:['Bleeding']}).deepWounds,undefined);
 assert.equal(Rules.settle(game,play,{...strike,heroConditions:['Disarmed']}).deepWounds,undefined);
});

for(const weapon of ['EQ133','EQ134'])test(`${weapon} authenticates the bonus on Lyra’s paid original-attacker Basic`,()=>{
 const {game,play,strike}=fixture(),hero='Lyra';
 game.equipped[hero].Weapon=weapon;
 const [target,other]=game.tiles['0,0'].enemies;
 if(weapon==='EQ133')game.tiles['0,0'].enemies=[target];
 const make=(bonus,quote={weapon,round:game.round,cardUid:play.receipt.cardUid,minimum:1,withoutBonus:2})=>({
  ...strike,enemyHpAfter:6-Number(bonus),afterDamage:2+Number(bonus),
  attack:{...strike.attack,weaponAttack:true,...(bonus?{starterRiposte1061:quote}:{})},
 });
 const boosted=make(true),proof={hero,scope:World.scope(game),weapon,receipt:{round:3,eventId:'strike'}};
 assert.deepEqual(Rules.settle(game,play,boosted).starterRiposte1061,proof);
 assert.equal(Rules.settle(game,play,boosted).strike.damage,3);
 assert.match(Rules.settle(game,play,make(false)).error,/exact starter weapon/);
 assert.match(Rules.settle(game,play,make(true,{...boosted.attack.starterRiposte1061,cardUid:'another'})).error,/exact starter weapon/);
 const blocked=structuredClone(game);
 if(weapon==='EQ133')blocked.tiles['0,0'].enemies.push(other);
 else{
  blocked.partyHeroes.push('Aldric');
  Object.assign(blocked,{hero:{x:0,y:0},hp:12,conditions:[]});
 }
 assert.match(Rules.settle(blocked,play,boosted).error,/exact starter weapon/);
 assert.equal(Rules.settle(blocked,play,make(false)).strike.damage,2);
 World.recordStarterAttackBonuses(game,hero,[weapon],'previous');
 assert.match(Rules.settle(game,play,boosted).error,/unused Round/);
 assert.equal(Rules.settle(game,play,make(false)).starterRiposte1061,undefined);
});
