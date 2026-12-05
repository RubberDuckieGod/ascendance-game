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
  tiles:{'0,0':{id:'L068',revealed:true,traits:arcane?['Arcane']:[],edges:{E:true},enemies:[enemy,neighbor]},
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
  {prior:[{hero:'Vaelis',effects:initial.vampiric.effects}]}).receipt.retaliation;
 assert.equal(follow.heroHpAfter,5);assert.equal(follow.vampiric.effects.lifeDrain,null);
 assert.equal(follow.vampiric.effects.blood.amount,1);assert.equal(follow.credited,true);
});
