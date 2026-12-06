'use strict';

const assert=require('node:assert/strict');
const test=require('node:test');
const battlefield=require('../public/battlefield-support-v1071.js');

function fixture(){
 const shield={id:'H014-012',uid:'bone-shield-first',name:'Bone Shield',speed:'Reaction',cost:1};
 const spare={...shield,uid:'bone-shield-second'};
 const interpose={id:'H014-013',uid:'dead-interpose-physical',name:'Dead Interpose',speed:'Reaction',cost:1};
 const mordren={x:1,y:0,hp:8,actions:3,conditions:[],hand:[shield,spare,interpose],discard:[]};
 const game={partyHeroes:['Aldric','Mordren','Lyra'],activeHero:'Aldric',phase:'Enemy Phase',round:3,
  passedHeroes32521:{Mordren:true},campaign:{currentQuest:'Q003'},hero:{x:1,y:0},hp:8,
  heroRuntimeStates:{Mordren:mordren},lyra:{x:0,y:0,hp:8},levels:{Mordren:4},tiles:{'0,0':{},'1,0':{}}};
 for(const key of ['1,0','1,0','0,0'])assert.ok(battlefield.place(game,key));
 const [wounded,healthy,remote]=battlefield.pieces(game);
 battlefield.damage(game,wounded.id,1);
 const use=(args={})=>battlefield.useBoneProtection(game,{victim:'Mordren',damage:6,cardUid:spare.uid,pieceId:healthy.id,...args});
 return {game,mordren,shield,spare,interpose,wounded,healthy,remote,use};
}

test('Bone Shield spends one saved Action, the chosen copy and only the chosen living Servant before Health loss',()=>{
 const {game,mordren,shield,spare,interpose,wounded,healthy,remote,use}=fixture();
 assert.deepEqual(use(),{hero:'Mordren',victim:'Mordren',cardId:spare.id,cardUid:spare.uid,pieceId:healthy.id,locationKey:'1,0',
  cost:1,prevented:4,damage:2});
 assert.equal(mordren.actions,2);assert.equal(mordren.hp,8);
 assert.deepEqual(mordren.hand,[shield,interpose]);assert.deepEqual(mordren.discard,[spare]);
 assert.deepEqual(battlefield.pieces(game),[wounded,remote]);assert.equal(wounded.hp,1);
 assert.deepEqual(game.boneRetired1071,[healthy.id]);
 const after=structuredClone(game);
 assert.ok(use().error);
 assert.ok(use({cardUid:shield.uid,pieceId:wounded.id,used:[shield.id]}).error);
 assert.deepEqual(game,after);
});

test('Dead Interpose reduces the co-located Hero’s remaining Damage by up to three',()=>{
 const {game,mordren,interpose,wounded,use}=fixture();
 assert.deepEqual(use({victim:'Aldric',damage:2,cardUid:interpose.uid,pieceId:wounded.id}),
  {hero:'Mordren',victim:'Aldric',cardId:interpose.id,cardUid:interpose.uid,pieceId:wounded.id,locationKey:'1,0',cost:1,prevented:2,damage:0});
 assert.equal(game.hp,8);assert.equal(mordren.actions,2);assert.deepEqual(mordren.discard,[interpose]);
 assert.equal(battlefield.pieces(game).length,2);
});

test('Bone protection rejects damage that is already zero, wrong owner/site, duplicate physical cards and unavailable costs',()=>{
 const f=fixture(),snapshot=structuredClone(f.game);
 for(const args of [{damage:0},{victim:'Aldric'},{pieceId:f.remote.id},{victim:'Lyra',cardUid:f.interpose.uid,pieceId:f.remote.id},
  {cardUid:'not-held'},{pieceId:'not-in-play'}]){
  assert.ok(f.use(args).error);
  assert.deepEqual(f.game,snapshot);
 }
 for(const apply of [body=>{body.attackOnlyActions=3},body=>{body.conditions=['Stunned']},
  body=>{body.hp=0},(body,card)=>body.hand.push({...card})]){
  const {mordren,game,spare,use}=fixture();apply(mordren,spare);
  const before=structuredClone(game);
  assert.ok(use().error);
  assert.deepEqual(game,before);
 }
});

test('Bone Shield can use a retained Action on Mordren’s own Burning end tick without replaying it',()=>{
 const Status=require('../public/status-rules-33627.js');
 const {game,mordren,shield,spare,wounded,healthy,remote}=fixture();
 game.phase='Hero Phase';mordren.actions=1;mordren.conditions=['Burning'];
 const observed=[];
 const reaction=battlefield.boneStatusReaction(game,'Mordren',({status,choices})=>{
  observed.push(status);
  return choices.find(choice=>choice.cardUid===spare.uid&&choice.pieceId===healthy.id)?.id;
 });
 const outcome=Status.heroEnd(game,'Mordren',{token:'real-end-turn',beforeStatusDamage:reaction.beforeStatusDamage});
 assert.deepEqual(observed,['Burning']);
 assert.deepEqual(outcome.events[0],{status:'Burning',kind:'damage',amount:0});
 assert.equal(mordren.actions,0);assert.equal(reaction.spent(),1);assert.equal(mordren.hp,8);
 assert.deepEqual(mordren.discard,[spare]);assert.ok(mordren.hand.includes(shield));
 assert.deepEqual(battlefield.pieces(game),[wounded,remote]);
 const saved=structuredClone(game);
 const duplicate=Status.heroEnd(game,'Mordren',{token:'real-end-turn',beforeStatusDamage:reaction.beforeStatusDamage});
 assert.equal(duplicate.duplicate,true);assert.deepEqual(game,saved);
});

test('Dead Interpose can use Mordren’s retained Action during Aldric’s real Burning end tick',()=>{
 const Status=require('../public/status-rules-33627.js');
 const {game,mordren,interpose,wounded,healthy,remote}=fixture();
 game.phase='Hero Phase';game.conditions=['Burning'];
 const accepted=battlefield.boneStatusReaction(game,'Aldric',({status,choices})=>{
  assert.equal(status,'Burning');
  assert.ok(choices.every(choice=>choice.cardUid===interpose.uid));
  return choices.find(choice=>choice.pieceId===healthy.id).id;
 });
 const result=Status.heroEnd(game,'Aldric',{token:'real-turn-end',beforeStatusDamage:accepted.beforeStatusDamage});
 assert.deepEqual(result.events[0],{status:'Burning',kind:'damage',amount:0});
 assert.equal(game.hp,8);assert.equal(mordren.actions,2);assert.deepEqual(mordren.discard,[interpose]);
 assert.deepEqual(battlefield.pieces(game),[wounded,remote]);
 const decline=battlefield.boneStatusReaction(game,'Aldric',()=>undefined);
 const after=Status.heroEnd(game,'Aldric',{token:'different-turn-end',beforeStatusDamage:decline.beforeStatusDamage});
 assert.deepEqual(after.events[0],{status:'Burning',kind:'damage',amount:1});
 assert.equal(game.hp,7);assert.equal(mordren.actions,2);assert.deepEqual(battlefield.pieces(game),[wounded,remote]);
});

test('Dead Interpose can use retained Actions on a different Hero’s second start-of-turn damage tick',()=>{
 const Status=require('../public/status-rules-33627.js');
 const {game,mordren,interpose,wounded,healthy,remote}=fixture();
 game.phase='Hero Phase';game.conditions=['Bleeding','Poisoned'];game.actions=0;
 const offered=[];
 const reaction=battlefield.boneStatusReaction(game,'Aldric',({status,choices})=>{
  offered.push(status);
  if(status==='Poisoned')return choices.find(choice=>choice.pieceId===healthy.id).id;
 });
 const result=Status.heroStart(game,'Aldric',{token:'aldric-real-start',baseActions:3,beforeStatusDamage:reaction.beforeStatusDamage});
 assert.deepEqual(offered,['Bleeding','Poisoned']);
 assert.deepEqual(result.events.filter(event=>event.kind==='damage'),[
  {status:'Bleeding',kind:'damage',amount:1},{status:'Poisoned',kind:'damage',amount:0},
 ]);
 assert.equal(game.hp,7);assert.equal(result.actions,3);
 assert.equal(mordren.actions,2);assert.deepEqual(mordren.discard,[interpose]);
 assert.deepEqual(battlefield.pieces(game),[wounded,remote]);
});
