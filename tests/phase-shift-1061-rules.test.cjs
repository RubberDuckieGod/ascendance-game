'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const Shift=require('../public/phase-shift-1061.js');
const W=require('../public/enemy-world-v1074.js');
const Wand=require('../public/apprentice-wand-1061.js');

const card={id:Shift.cardId,uid:'vaelis-one-copy-phase-shift',name:'Phase Shift',cost:1,speed:'Reaction',
 category:'Protection',traits:'Arcane; Transmutation; Spell'};
function game({actions=1,conditions=[],traits=[],weapon='EQ069',hp=4}={}){
 return {phase:'World Phase',round:5,partyHeroes:['Vaelis'],equipped:{Vaelis:{Weapon:weapon}},
  heroRuntimeStates:{Vaelis:{hp,maxHp:7,x:0,y:0,actions,conditions,hand:[{...card}],discard:[]}},
  campaign:{currentQuest:'Q003',instanceId32537:'phase-shift-rule-test'},tiles:{
   '0,0':{traits,edges:{E:1,S:1,W:{open:false}},enemies:[]},
   '1,0':{arcaneUntilRound:5,edges:{W:1},enemies:[]},
   '0,1':{traits:[],edges:{N:1},enemies:[]},
   '-1,0':{arcaneUntilRound:5,edges:{E:1},enemies:[]},
  }};
}

test('Phase Shift recovers on Arcane arrival before applying the reduced damage',()=>{
 const state=game({hp:7}),unit=W.S.body(state,'Vaelis');
 const offer=Shift.offer(state,5,card.uid);
 const play=Shift.play(state,offer,'1,0');
 assert.equal(play.arcane,true);
 assert.equal(play.recovered,0,'Recovery at full Health occurs before the resumed damage.');
 assert.equal(play.reduced,3);
 assert.equal(W.S.heroDamage(state,'Vaelis',play.reduced,{isAttack:true}),3);
 assert.equal(unit.hp,4);
 assert.equal(unit.actions,0);
 assert.deepEqual(unit.hand,[]);
 assert.deepEqual(unit.discard,[card]);
 assert.deepEqual(W.state(state)[Wand.field].Vaelis,{cardId:card.id,cardUid:card.uid,round:5});
 assert.equal(Shift.offer(state,5),null);
});

test('Phase Shift can stay, obeys recovery restrictions and remains available when only movement is blocked',()=>{
 const rooted=game({conditions:['Rooted']});
 const offer=Shift.offer(rooted,1);
 assert.deepEqual(offer.moves,[]);
 assert.equal(Shift.play(rooted,offer,'1,0'),null);
 assert.deepEqual(W.S.body(rooted,'Vaelis').hand,[card]);
 const stayed=Shift.play(rooted,offer,null);
 assert.equal(stayed.reduced,0);
 assert.equal(stayed.arcane,false);
 assert.equal(W.key(W.S.position(rooted,'Vaelis')),'0,0');
 const recoverBlocked=game();
 W.S.body(recoverBlocked,'Vaelis').noHealUntilTurnEnd=true;
 assert.equal(Shift.play(recoverBlocked,Shift.offer(recoverBlocked,3),'1,0').recovered,0);
 const stunned=game({conditions:['Stunned']});
 assert.equal(Shift.offer(stunned,3),null);
 const protectedGame=game({conditions:['Barrier']});
 const preview=()=>W.S.heroDamage(structuredClone(protectedGame),'Vaelis',2,{isAttack:true});
 assert.equal(Shift.offer(protectedGame,2,undefined,{preview}),null);
 assert.deepEqual(W.S.body(protectedGame,'Vaelis').conditions,['Barrier']);
});

test('Phase Shift obeys Engagement, sealed connections, and the full Difficult Terrain move cost',()=>{
 const state=game({actions:2,traits:['Difficult Terrain']});
 const unit=W.S.body(state,'Vaelis');
 state.tiles['0,1'].sealed=true;
 state.tiles['0,0'].enemies.push({enemyId:'E001',hp:6});
 assert.deepEqual(Shift.offer(state,3).moves,[]);
 unit.conditions=['Hidden'];
 unit.attackOnlyActions=1;
 assert.deepEqual(Shift.offer(state,3).moves,[]);
 unit.attackOnlyActions=0;
 const offer=Shift.offer(state,3);
 assert.deepEqual(offer.moves,[{tileKey:'1,0',moveCost:1,terrainCost:1,useSureFooting:false}]);
 const play=Shift.play(state,offer,'1,0');
 assert.equal(play.cost+play.moveCost,2);
 assert.equal(unit.actions,0);
 assert.equal(unit.hp,5);
 const surefooted=game({conditions:['Surefooted'],traits:['Difficult Terrain']});
 assert.equal(Shift.offer(surefooted,2).moves.find(option=>option.tileKey==='1,0').moveCost,0);
});
