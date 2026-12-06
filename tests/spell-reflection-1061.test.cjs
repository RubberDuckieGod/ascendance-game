'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const W=require('../public/enemy-world-v1074.js'),Rule=require('../public/spell-reflection-1061.js');

function fixture({hp=6,conditions=[],arcane=true}={}){
 const enemy={...W.C.get('E005'),enemyId:'E005',hp,conditions};
 const card={id:Rule.cardId,uid:'exact-reflection',speed:'Reaction',cost:1};
 const game={round:1,phase:'World Phase',partyHeroes:['Aldric','Vaelis'],hp:12,hero:{x:0,y:0},conditions:[],
  campaign:{currentQuest:'Q003'},heroRuntimeStates:{Vaelis:{hp:7,actions:1,x:1,y:0,hand:[card],discard:[]}},
  equipped:{Vaelis:{Weapon:'EQ019'}},tiles:{
   '0,0':{id:'L001',edges:{E:1},enemies:[enemy]},
   '1,0':{id:'L068',edges:{W:1},arcaneUntilRound:arcane?1:undefined,enemies:[]},
  }};
 return {game,enemy,card,vaelis:W.S.body(game,'Vaelis')};
}

test('Spell Reflection uses the actual single Hero-targeted Crude Hex and one saved Action',()=>{
 const {game,card,enemy,vaelis}=fixture();
 const context=W.context(game,enemy);
 const groups=Rule.groups(game,W.A.actionPlan(context,W.B.chooseTarget(context)));
 assert.deepEqual(groups,[{ability:'E005.CrudeHex',targets:['Aldric']}]);
 const single=Rule.offer(game,groups[0].targets);
 assert.deepEqual(single,{cardUid:card.uid,targets:['Aldric'],arcane:true});
 assert.equal(Rule.offer(game,['Aldric','Vaelis']).arcane,false);
 assert.equal(Rule.offer(fixture({arcane:false}).game,['Aldric']).arcane,false);
 game.blockedConnections={'1,0>0,0':true};
 assert.equal(Rule.offer(game,['Aldric']),null);
 delete game.blockedConnections;
 vaelis.attackOnlyActions=1;
 assert.equal(Rule.offer(game,['Aldric']),null);
 vaelis.attackOnlyActions=0;
 assert.equal(Rule.play(game,single),true);
 assert.equal(vaelis.actions,0);
 assert.deepEqual(vaelis.hand,[]);
 assert.deepEqual(vaelis.discard,[card]);
 assert.equal(Rule.play(game,single),false);
});

for(const [name,options,expected] of [
 ['survivor',{}, {after:4,damage:2,bleed:true,ward:false}],
 ['Ward',{conditions:['Ward']}, {after:4,damage:2,bleed:false,ward:true}],
 ['lethal',{hp:2}, {after:0,damage:2,bleed:null,ward:false}],
])test(`Untyped Spell Reflection credits its ${name} retaliation to Vaelis`,()=>{
 const {game,enemy}=fixture(options);
 const result=Rule.retaliate(game,enemy);
 assert.equal(result.damage,expected.damage);
 assert.equal(result.hpAfter,expected.after);
 assert.equal(result.deepWounds?.applied??null,expected.bleed);
 assert.equal(result.deepWounds?.wardSpent??false,expected.ward);
 assert.equal(enemy.statusDurations33628?.Bleeding?.duration,expected.bleed?'Until removed.':undefined);
 assert.equal(game.heroKills3259?.Vaelis,expected.after===0?1:undefined);
 assert.equal(!!W.find(game,enemy,false),expected.after>0);
});
