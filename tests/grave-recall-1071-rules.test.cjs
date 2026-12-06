'use strict';

const assert=require('node:assert/strict');
const test=require('node:test');
const battlefield=require('../public/battlefield-support-v1071.js');
const mechanics=require('../public/mechanics-rules-33621.js');

function fixture(){
 const card={id:'H014-014',uid:'exact-grave-recall',name:'Grave Recall',cost:1,category:'Utility',speed:'Action'};
 const mordren={x:0,y:0,hp:8,actions:3,conditions:[],hand:[card],discard:[]};
 const tile=edges=>({name:'Road',edges,revealed:true,enemies:[]});
 const game={partyHeroes:['Mordren','Aldric'],activeHero:'Mordren',phase:'Hero Phase',round:1,hero:{x:1,y:0},
  heroRuntimeStates:{Mordren:mordren},levels:{Mordren:4},campaign:{currentQuest:'Q003'},tiles:{
   '0,0':tile({E:true,S:true}),'1,0':tile({W:true,E:true}),'2,0':tile({W:true,E:true}),'3,0':tile({W:true}),
   '0,1':tile({N:{blocked:true}}),
  }};
 for(const key of ['2,0','2,0','3,0'])assert.equal(battlefield.place(game,key),true);
 const [healthy,wounded,distant]=battlefield.pieces(game);
 battlefield.damage(game,wounded.id,1);
 const play=(args={},hero='Mordren')=>mechanics.action(game,hero,'PLAY_GRAVE_RECALL_1071',
  {cardUid:card.uid,pieceId:wounded.id,...args});
 return {game,mordren,card,healthy,wounded,distant,play};
}

test('Grave Recall selects exactly one physical Servant among those sharing the two-connection site',()=>{
 const {game,mordren,card,healthy,wounded,distant,play}=fixture();
 assert.deepEqual(mechanics.graveRecallOptions(game).map(piece=>piece.id),[healthy.id,wounded.id]);
 assert.deepEqual(play({pieceId:healthy.id}),{cardId:card.id,cost:1,pieceId:healthy.id,from:'2,0',to:'0,0'});
 assert.deepEqual(battlefield.pieces(game).map(({id,locationKey,hp})=>[id,locationKey,hp]),[
  [healthy.id,'0,0',2],[wounded.id,'2,0',1],[distant.id,'3,0',2],
 ]);
 assert.equal(mordren.actions,2);assert.deepEqual(mordren.hand,[]);assert.deepEqual(mordren.discard,[card]);
 assert.deepEqual(game.hero,{x:1,y:0});
 assert.deepEqual(game.asc329.bone,{'0,0':1,'2,0':1,'3,0':1});
});

test('Grave Recall preserves the chosen wounded Servant across serialization and rejects replay',()=>{
 const {game,card,wounded,play}=fixture();
 assert.equal(play().pieceId,wounded.id);
 const saved=JSON.parse(JSON.stringify(game));
 battlefield.reconcile(saved);
 assert.equal(battlefield.pieces(saved).find(piece=>piece.id===wounded.id).hp,1);
 assert.equal(battlefield.pieces(saved).find(piece=>piece.id===wounded.id).locationKey,'0,0');
 const before=structuredClone(saved);
 assert.match(mechanics.action(saved,'Mordren','PLAY_GRAVE_RECALL_1071',{cardUid:card.uid,pieceId:wounded.id}).error,/in Mordren’s hand/);
 assert.deepEqual(saved,before);
});

test('Grave Recall rejects blocked, face-down and distant routes without spending the exact card',()=>{
 for(const block of [tile=>{tile.faceDown=true},tile=>{tile.edges.E={blocked:true}},tile=>{tile.edges.E={fractured:true}}]){
  const {game,wounded,play}=fixture();
  block(game.tiles['1,0']);
  const before=structuredClone(game);
  assert.match(play({pieceId:wounded.id}).error,/within 2 legal connections/);
  assert.deepEqual(game,before);
 }
 const {game,distant,play}=fixture(),before=structuredClone(game);
 assert.match(play({pieceId:distant.id}).error,/within 2 legal connections/);
 assert.deepEqual(game,before);
});

test('Grave Recall needs the exact held card, one general Action and Mordren’s own living turn',()=>{
 for(const edit of [({mordren})=>{mordren.attackOnlyActions=3},({mordren})=>{mordren.conditions=['Stunned']},
  ({mordren})=>{mordren.hp=0},({game})=>{game.activeHero='Aldric'},({game})=>{game.campaign.downtime=true}]){
  const f=fixture();edit(f);const before=structuredClone(f.game);
  assert.ok(f.play().error);assert.deepEqual(f.game,before);
 }
 const {game,play}=fixture(),before=structuredClone(game);
 assert.match(play({cardUid:'different-copy'}).error,/in Mordren’s hand/);
 assert.deepEqual(game,before);
});
