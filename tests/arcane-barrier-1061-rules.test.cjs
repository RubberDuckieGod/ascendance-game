'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const W=require('../public/enemy-world-v1074.js');
const Barrier=require('../public/arcane-barrier-1061.js');
const Room=require('../server/arcane-barrier-1061.js');

function setup({arcane=true,hp=1}={}){
 const card={id:Barrier.cardId,uid:'actual-barrier-card',name:'Arcane Barrier',cost:1,speed:'Reaction'};
 const printed=structuredClone(W.C.get('E002'));
 const enemy={...printed,enemyId:'E002',enemyUid1074:'attacker',roomEnemyId3301:'attacker',hp,max:printed.hp,conditions:[]};
 const neighbor={...structuredClone(enemy),enemyUid1074:'neighbor',roomEnemyId3301:'neighbor'};
 const g={phase:'World Phase',round:2,activeHero:'Aldric',partyHeroes:['Aldric','Vaelis'],hero:{x:0,y:0},hp:9,
  campaign:{instanceId32537:'barrier',currentQuest:'Q003'},equipped:{Vaelis:{Weapon:'EQ007'},Aldric:{}},
  heroRuntimeStates:{Vaelis:{hp:4,maxHp:10,x:0,y:0,actions:2,conditions:[],hand:[card],discard:[]}},
  tiles:{'0,0':{id:'L068',revealed:true,arcaneUntilRound:arcane?2:undefined,edges:{E:true},enemies:[enemy,neighbor]},
   '1,0':{id:'L052',revealed:true,traits:[],edges:{W:true},enemies:[]}}};
 const cast={cardUid:card.uid,defender:'Aldric',enemyId:'attacker',enemyKey:'0,0',hitId:W.phaseToken(g)+':attacker:1/1'};
 return {g,card,cast,enemy,neighbor,caster:g.heroRuntimeStates.Vaelis};
}
test('Arcane Barrier pays one exact saved general Action to protect either Hero at Vaelis’s Location',()=>{
 const {g,card,cast,caster}=setup();
 assert.equal(Barrier.armor,2);
 assert.equal(Barrier.offer(g,'Vaelis').cardUid,card.uid);
 g.hero.x=1;assert.equal(Barrier.offer(g,'Aldric'),null);g.hero.x=0;
 caster.attackOnlyActions=2;assert.equal(Barrier.offer(g,'Aldric'),null);caster.attackOnlyActions=1;
 assert.equal(Barrier.play(g,'Aldric','wrong-uid'),null);
 assert.deepEqual(Barrier.play(g,'Aldric',cast.cardUid),{cardUid:cast.cardUid,defender:'Aldric',origin:'0,0',arcane:true});
 assert.equal(caster.actions,1);assert.deepEqual(caster.discard,[card]);assert.deepEqual(caster.hand,[]);
 assert.equal(Barrier.play(g,'Aldric',cast.cardUid),null);
});
test('An unetched Apprentice’s Staff makes only the first Arcane Barrier free in each Encounter',()=>{
 const {g,card,cast,enemy,caster}=setup({arcane:false});
 g.equipped.Vaelis.Weapon='EQ061';
 g.activeEncounter320={id:'EN001',token:'staff-barrier-1'};
 enemy.encounterToken='staff-barrier-1';
 caster.actions=0;
 const second={...card,uid:'another-arcane-barrier'};
 caster.hand.push(second);
 const first=Room.offer(g,cast);
 assert.equal(first.cost,0);
 assert.equal(first.staffEncounter,'staff-barrier-1');
 const next={...cast,enemyId:'neighbor',cardUid:second.uid,hitId:cast.hitId.replace('attacker','neighbor')};
 assert.equal(Room.offer(g,next,{plays:[first]}),null);
 const played=Barrier.play(g,cast.defender,cast.cardUid);
 assert.equal(played.cost,0);
 assert.equal(caster.actions,0);
 assert.equal(caster.apprenticeStaffUsedEncounter32611,'staff-barrier-1');
 assert.equal(Barrier.offer(g,cast.defender),null);
 g.activeEncounter320.token='staff-barrier-2';
 enemy.encounterToken='staff-barrier-2';
 assert.equal(Barrier.offer(g,cast.defender).staffEncounter,'staff-barrier-2');
});
test('Arcane Barrier and Spell Reflection share a single Arcane Focus until the next Encounter',()=>{
 const Reflection=require('../public/spell-reflection-1061.js');
 const {g,card,cast,enemy,caster}=setup({arcane:false});
 const reflection={...card,id:Reflection.cardId,uid:'staff-reflection-control',name:'Spell Reflection'};
 g.equipped.Vaelis.Weapon='EQ061';
 g.activeEncounter320={id:'EN001',token:'staff-arcane-1'};
 enemy.encounterToken='staff-arcane-1';
 caster.actions=0;
 caster.hand.push(reflection);
 assert.equal(Barrier.play(g,cast.defender,cast.cardUid).cost,0);
 assert.equal(Reflection.offer(g,[cast.defender],reflection.uid),null);
 caster.actions=1;
 assert.equal(Reflection.offer(g,[cast.defender],reflection.uid).cost,undefined);
 g.activeEncounter320.token=enemy.encounterToken='staff-arcane-2';
 caster.actions=0;
 const proof=Reflection.offer(g,[cast.defender],reflection.uid);
 assert.equal(proof.cost,0);
 assert.equal(proof.staffEncounter,'staff-arcane-2');
 assert.equal(Reflection.play(g,proof),true);
 assert.equal(caster.actions,0);
 assert.deepEqual(caster.discard,[card,reflection]);
});
test('Wand of Time Accelerate makes only the first Arcane Barrier free in the live Encounter',()=>{
 const {g,card,cast,enemy,caster}=setup({arcane:false});
 const token='wand-barrier-first',second={...card,uid:'wand-second-barrier'};
 g.equipped.Vaelis.Weapon='EQ074';g.activeEncounter320={id:'EN001',token};
 caster.actions=0;caster.hand.push(second);
 assert.equal(Barrier.offer(g,'Aldric'),null);
 enemy.encounterToken=token;
 const first=Room.offer(g,cast);
 assert.equal(first.cost,0);assert.equal(first.wandEncounter,token);
 const next={...cast,cardUid:second.uid,hitId:cast.hitId.replace('/1','/2')};
 assert.equal(Room.offer(g,next,{plays:[first]}),null);
 caster.actions=1;
 assert.equal(Room.offer(g,next,{plays:[first]}).cost,undefined);
 const played=Barrier.play(g,cast.defender,cast.cardUid);
 assert.equal(played.cost,0);assert.equal(caster.actions,1);
 assert.equal(caster[Barrier.wandUseField],token);assert.deepEqual(caster.discard,[card]);
 g.round++;
 assert.equal(Barrier.offer(g,'Aldric',second.uid).cost,undefined);
 g.activeEncounter320.token=enemy.encounterToken='wand-barrier-second';
 assert.equal(Barrier.offer(g,'Aldric',second.uid).wandEncounter,'wand-barrier-second');
});
test('Arcane Barrier and Spell Reflection keep the first accepted Apprentice’s Wand Spell',()=>{
 const Reflection=require('../public/spell-reflection-1061.js'),Wand=require('../public/apprentice-wand-1061.js');
 for(const order of ['barrier','reflection']){
  const {g,card,cast,caster}=setup({arcane:false});
  g.equipped.Vaelis.Weapon='EQ069';card.traits='Arcane; Abjuration; Spell';
  const reflection={...card,id:Reflection.cardId,uid:'wand-reflection-control',name:'Spell Reflection'};
  caster.hand.push(reflection);
  const barrier=()=>assert.equal(Barrier.play(g,cast.defender,card.uid).cardUid,card.uid);
  const reflect=()=>assert.equal(Reflection.play(g,Reflection.offer(g,[cast.defender],reflection.uid)),true);
  if(order==='barrier'){barrier();reflect();}else{reflect();barrier();}
  const first=order==='barrier'?card:reflection;
  assert.deepEqual(g.enemyRules1074[Wand.field].Vaelis,{cardId:first.id,cardUid:first.uid,round:g.round});
  assert.equal(caster.actions,0);
  assert.equal(Wand.used(g,'Vaelis'),true);
  g.round++;
  assert.equal(Wand.used(g,'Vaelis'),false);
 }
});
test('The Arcane Barrier’s direct damage can recover Vaelis and credit its original attacker exactly once',()=>{
 const {g,card,cast,enemy,neighbor,caster}=setup();
 const proof={...Barrier.play(g,'Aldric',card.uid),enemyId:cast.enemyId};
 assert.equal(Barrier.retaliate(g,neighbor,proof),null);
 const turn=cast.hitId.split('/')[0],result=Barrier.retaliate(g,enemy,proof,{vampiricTurn:turn});
 assert.equal(result.damage,1);assert.equal(caster.hp,5);assert.equal(result.credited,true);
 assert.equal(g.heroKills3259.Vaelis,1);assert.equal(enemy._killOwner32521,'Vaelis');assert.equal(g.hp,9);
 assert.deepEqual(result.vampiric.effects.lifeDrain,{turn,healed:1});assert.equal(W.buffs(g,'Vaelis','attack'),1);
 assert.equal(Barrier.retaliate(g,enemy,proof),null);assert.deepEqual(g.tiles['0,0'].enemies,[neighbor]);
});
test('A non-Arcane location and prevented direct damage cannot trigger Life Drain or Blood Hunger',()=>{
 for(const arcane of [false,true]){
  const {g,card,cast,enemy,caster}=setup({arcane});
  if(arcane)enemy.conditions=['Barrier'];
  const proof={...Barrier.play(g,'Aldric',card.uid),enemyId:cast.enemyId};
  const result=Barrier.retaliate(g,enemy,proof);
  assert.equal(result?.damage??null,arcane?0:null);assert.equal(enemy.hp,1);assert.equal(caster.hp,4);
  assert.equal(W.buffs(g,'Vaelis','attack'),0);assert.equal(W.state(g).receipts.lifeDrain1061,undefined);
 }
});
test('The room checks the attacker, current activation, lawful saved Action and cancellation before making a receipt',()=>{
 const {g,cast,enemy}=setup();
 assert.equal(Room.offer(g,{...cast,hitId:'stale'}),null);
 assert.equal(Room.offer(g,{...cast,enemyId:'neighbor'}),null);
 assert.equal(Room.offer(g,cast,{immediateEnemy:'neighbor'}),null);
 assert.equal(Room.offer(g,cast,{plays:[cast]}),null);
 const approved=Room.offer(g,cast);
 assert.equal(approved.enemyId,'attacker');
 const cancelled=Room.settle(g,approved,{hitId:cast.hitId,resolved:false,enemyHp:null,heroHp:4});
 assert.equal(cancelled.receipt.retaliation,null);
 assert.equal(Room.settle(g,approved,{hitId:cast.hitId,resolved:false,enemyHp:1,heroHp:4}),null);
 const legal=Room.settle(g,approved,{hitId:cast.hitId,resolved:true,enemyHp:1,heroHp:4});
 assert.equal(legal.receipt.retaliation.credited,true);assert.equal(legal.receipt.retaliation.heroHpAfter,5);
 assert.equal(enemy.hp,1);assert.equal(g.heroRuntimeStates.Vaelis.hp,4);
});
test('The room uses one Life Drain per Enemy activation across two paid Barrier retaliations',()=>{
 const {g,cast,card,caster}=setup({hp:2});
 caster.hand.push({...card,uid:'second-barrier-card'});
 const first=Room.offer(g,cast),next={...cast,cardUid:'second-barrier-card',hitId:cast.hitId.replace('/1','/2')};
 const second=Room.offer(g,next,{plays:[first]});
 assert.equal(second.cardUid,next.cardUid);
 const initial=Room.settle(g,first,{hitId:first.hitId,resolved:true,enemyHp:2,heroHp:4}).receipt.retaliation;
 assert.equal(initial.heroHpAfter,5);assert.equal(initial.vampiric.effects.lifeDrain.healed,1);
 const follow=Room.settle(g,second,{hitId:second.hitId,resolved:true,enemyHp:1,heroHp:5},
  {prior:[initial]}).receipt.retaliation;
 assert.equal(follow.heroHpAfter,5);assert.equal(follow.vampiric.effects.lifeDrain,null);
 assert.equal(follow.vampiric.effects.blood.amount,1);assert.equal(follow.credited,true);
});

test('Arcane Barrier’s authorized Deep Wounds uses only Vaelis’s actual damage to its surviving attacker',()=>{
 for(const {hp,conditions,wearer,expectedHealth,expected} of [
  {hp:3,conditions:[],wearer:'Vaelis',expectedHealth:2,expected:{applied:true,wardSpent:false,rolls:{}}},
  {hp:3,conditions:['Ward'],wearer:'Vaelis',expectedHealth:2,expected:{applied:false,wardSpent:true,rolls:{}}},
  {hp:3,conditions:['Sanctified'],wearer:'Vaelis',expectedHealth:2,expected:{applied:false,wardSpent:false,rolls:{sanctified:6}}},
  {hp:3,conditions:['Barrier'],wearer:'Vaelis',expectedHealth:3},
  {hp:3,conditions:['Bleeding'],wearer:'Vaelis',expectedHealth:2},
  {hp:3,conditions:[],wearer:'Aldric',expectedHealth:2},
  {hp:1,conditions:[],wearer:'Vaelis',expectedHealth:0},
 ]){
  const {g,cast,enemy,neighbor}=setup({hp});
  g.equipped.Vaelis={};g.equipped[wearer].Weapon='EQ019';
  enemy.conditions=conditions;g.roomAuthority3300={};
  const play=Room.offer(g,cast),witness={hitId:play.hitId,resolved:true,enemyHp:hp,heroHp:4};
  const {receipt:{retaliation}}=Room.settle(g,play,witness,{random:()=>0.99});
  assert.deepEqual(retaliation.deepWounds,expected);
  assert.equal(retaliation.hpAfter,expectedHealth);
  assert.equal(retaliation.credited,expectedHealth===0);
  assert.equal(enemy.hp,hp);
  assert.equal(W.S.has(neighbor,'Bleeding'),false);
  const live=Barrier.retaliate(g,enemy,play,{deepWounds:true,deepWoundsRolls1061:retaliation.deepWounds?.rolls});
  assert.deepEqual(live,retaliation);
 }
});

test('A second Arcane Barrier cannot redo a first Deep Wounds and can apply after the first consumed Ward',()=>{
 for(const guarded of [false,true]){
  const {g,cast,enemy}=setup({hp:4});
  g.equipped.Vaelis.Weapon='EQ019';
  if(guarded)enemy.conditions=['Ward'];
  const first=Room.offer(g,cast),second={...first,hitId:first.hitId.replace('/1','/2')};
  const initial=Room.settle(g,first,{hitId:first.hitId,resolved:true,enemyHp:4,heroHp:4}).receipt.retaliation;
  assert.equal(initial.deepWounds.applied,!guarded);
  const follow=Room.settle(g,second,{hitId:second.hitId,resolved:true,enemyHp:3,heroHp:4},{prior:[initial]}).receipt.retaliation;
  assert.equal(follow.hpAfter,2);
  assert.deepEqual(follow.deepWounds,guarded?{applied:true,wardSpent:false,rolls:{}}:undefined);
 }
});


test('Brace Ignite’s preceding Ward and Zeal consumption is projected into the same Enemy’s Arcane Barrier retaliation',()=>{
 const Brace=require('../room-brace-reaction-1061.js');
 const {g,cast,enemy}=setup({hp:9});
 Object.assign(enemy,structuredClone(W.C.get('E109')),{enemyId:'E109',hp:9,conditions:['Ward']});
 g.equipped.Vaelis.Weapon='EQ019';g.equipped.Aldric.Weapon='EQ006';
 g.actions=2;g.heroHand=[{id:'H001-010',uid:'physical-brace',cost:2,speed:'Reaction'}];
 const castPlay=Room.offer(g,cast),brace=Brace.play(g,cast.enemyId,'physical-brace');
 const counter=Brace.counter(g,brace,{heroHpBefore:9,heroHpAfter:6,heroKey:'0,0',enemyKey:'0,0'});
 const attack={attackerId:'Aldric',attackerKind:'hero',isAttack:true,weaponAttack:true,damageType:'Physical'};
 const strike={enemyId:cast.enemyId,enemyHpBefore:9,enemyHpAfter:5,incoming:4,afterDamage:4,beforeState:{},
  heroConditions:[],enemyConditions:['Ward'],attack,flamingLongswordRolls1061:{zeal:2}};
 const ignitions=[];
 const result=Brace.settle(g,counter,strike,[],{onIgniteProtection:proof=>ignitions.push(proof)});
 assert.equal(result.flamingLongsword.ignite,false);
 assert.deepEqual(ignitions,[{enemyId:cast.enemyId,wardSpent:true,zeal:W.scope(g)}]);
 const witness={hitId:cast.hitId,resolved:true,enemyHp:5,heroHp:4};
 const approved=Room.settle(g,castPlay,witness,{ignitions,random:()=>assert.fail('Zeal was spent by Ignite')}).receipt.retaliation;
 assert.deepEqual(approved.deepWounds,{applied:true,wardSpent:false,rolls:{}});
 assert.equal(W.damageEnemy(g,enemy,4,attack,{flamingLongswordRolls:{zeal:2}}).damage,4);
 assert.deepEqual(Barrier.retaliate(g,enemy,castPlay,{deepWounds:true}),approved);
 assert.deepEqual(enemy.conditions,['Bleeding']);
});

test('Aldric’s paid Brace counter settles actual Deep Wounds and Ward on the original attacker',()=>{
 const Brace=require('../room-brace-reaction-1061.js');
 const {g,cast,enemy}=setup({hp:8});
 g.equipped.Aldric.Weapon='EQ019';g.roomAuthority3300={};g.actions=2;
 g.heroHand=[{id:'H001-010',uid:'physical-brace',cost:2,speed:'Reaction'}];
 const brace=Brace.play(g,cast.enemyId,'physical-brace');
 const counter=Brace.counter(g,brace,{heroHpBefore:9,heroHpAfter:6,heroKey:'0,0',enemyKey:'0,0'});
 const attack={attackerId:'Aldric',attackerKind:'hero',isAttack:true,weaponAttack:false,damageType:'Physical'};
 const strike={enemyId:cast.enemyId,enemyHpBefore:8,enemyHpAfter:4,incoming:4,afterDamage:4,beforeState:{},
  heroConditions:[],enemyConditions:[],attack};
 assert.deepEqual(Brace.settle(g,counter,strike).deepWounds,{enemyId:cast.enemyId,applied:true,wardSpent:false});
 enemy.conditions=['Ward'];
 const protectedStrike={...strike,enemyConditions:['Ward']};
 assert.deepEqual(Brace.settle(g,counter,protectedStrike).deepWounds,{enemyId:cast.enemyId,applied:false,wardSpent:true});
 assert.equal(enemy.hp,8);
});
