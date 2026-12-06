'use strict';

const assert=require('node:assert/strict');
const test=require('node:test');
const battlefield=require('../public/battlefield-support-v1071.js');
const mechanics=require('../public/mechanics-rules-33621.js');

const op='PLAY_RAISE_BONE_SERVANT_1071';
function fixture(level=2){
 const cards=['first','second'].map(uid=>({id:'H014-009',uid,name:'Raise Bone Servant',cost:1,speed:'Action'}));
 const mordren={x:1,y:0,hp:8,actions:3,hand:[...cards],discard:[]};
 const game={partyHeroes:['Aldric','Mordren'],activeHero:'Mordren',phase:'Hero Phase',round:3,hero:{x:0,y:0},
  heroRuntimeStates:{Mordren:mordren},levels:{Mordren:level},campaign:{currentQuest:'Q003'},tiles:{
   '0,0':{name:'Aldric’s site',revealed:true},'1,0':{name:'Mordren’s site',revealed:true},
  }};
 const play=(args={})=>mechanics.action(game,'Mordren',op,{cardUid:cards[0].uid,...args});
 return {game,mordren,cards,play};
}

test('Raise Bone Servant places exactly one fresh piece at Mordren’s site and pays the chosen physical card',()=>{
 const {game,mordren,cards,play}=fixture();
 assert.equal(battlefield.place(game,'0,0'),true);
 const previous=battlefield.pieces(game)[0];
 battlefield.damage(game,previous.id,1);
 const result=play({cardUid:cards[1].uid,locationKey:'0,0'});
 const [existing,created]=battlefield.pieces(game);
 assert.deepEqual(result,{cardId:cards[1].id,cost:1,pieceId:created.id,locationKey:'1,0'});
 assert.deepEqual(game.asc329.bone,{'0,0':1,'1,0':1});
 assert.strictEqual(existing,previous);
 assert.equal(existing.hp,1);
 assert.notEqual(created.id,existing.id);
 assert.deepEqual([created.locationKey,created.hp,created.maxHp,created.armor],['1,0',2,2,0]);
 assert.equal(mordren.actions,2);
 assert.deepEqual(mordren.hand,[cards[0]]);
 assert.deepEqual(mordren.discard,[cards[1]]);
 const after=structuredClone(game);
 assert.match(play().error,/maximum \(2\)/);
 assert.deepEqual(game,after);
});

test('Raise Bone Servant uses the current level limit and leaves an ineligible state byte-for-byte intact',()=>{
 for(const [level,maximum] of [[1,1],[4,3],[7,4],[9,5],[11,6]]){
  const {game,play}=fixture(level);
  for(let i=0;i<maximum;i++)assert.equal(battlefield.place(game,'0,0'),true);
  const before=structuredClone(game);
  assert.match(play().error,new RegExp('maximum \\('+maximum+'\\)'));
  assert.deepEqual(game,before);
 }
 const {game,mordren,play}=fixture(1);
 assert.equal(battlefield.place(game,'0,0'),true);
 delete game.asc329;
 const before=structuredClone(game);
 assert.match(play().error,/maximum \(1\)/);
 assert.deepEqual(game,before);
 game.levels.Mordren=2;
 assert.equal(play().cost,1);
 assert.equal(mordren.actions,2);
 assert.deepEqual(game.asc329.bone,{'0,0':1,'1,0':1});
});

test('Raise Bone Servant rejects wrong authority, cards, Action type, site and timing before mutating',()=>{
 const cases=[
  {args:{cardUid:'not-in-hand'}},
  {patch:({mordren,cards})=>mordren.hand.push({...cards[0]})},
  {patch:({mordren})=>{mordren.attackOnlyActions=3}},
  {patch:({mordren})=>{mordren.conditions=['Stunned']}},
  {patch:({mordren})=>{mordren.hp=0}},
  {patch:({mordren})=>{mordren.x=8}},
  {patch:({game})=>{game.tiles['1,0'].faceDown=true}},
  {patch:({game})=>{game.activeHero='Aldric'}},
  {patch:({game})=>{game.campaign.downtime=true}},
  {args:{pending:true}},
 ];
 for(const {patch,args} of cases){
  const f=fixture();patch?.(f);
  const before=structuredClone(f.game);
  assert.ok(f.play(args).error);
  assert.deepEqual(f.game,before);
 }
 const {game,cards}=fixture(),before=structuredClone(game);
 assert.ok(mechanics.action(game,'Aldric',op,{cardUid:cards[0].uid}).error);
 assert.deepEqual(game,before);
});
