'use strict';

const assert=require('node:assert/strict');
const test=require('node:test');
const battlefield=require('../public/battlefield-support-v1071.js');
const mechanics=require('../public/mechanics-rules-33621.js');
const status=require('../public/status-rules-33627.js');

function fixture({conditions=[],hp=8}={}){
 const card={id:'H014-005',uid:'exact-servant-assault',name:'Servant Assault',cost:1,category:'Attack',speed:'Action'};
 const mordren={x:0,y:0,hp:8,actions:3,conditions:['Hidden'],hand:[card],discard:[]};
 const enemy={name:'Armored guard',hp,armor:20,conditions};
 const hidden={name:'Concealed guard',hp:8,armor:0,conditions:['Hidden']};
 const outside={name:'Neighbor guard',hp:8,armor:0,conditions:[]};
 const game={partyHeroes:['Mordren','Aldric'],activeHero:'Mordren',phase:'Hero Phase',round:2,hero:{x:1,y:0},
  heroRuntimeStates:{Mordren:mordren},levels:{Mordren:4},campaign:{currentQuest:'Q003'},tiles:{
   '0,0':{name:'Origin',edges:{E:true},revealed:true,enemies:[enemy,hidden]},
   '1,0':{name:'Road',edges:{W:true},revealed:true,enemies:[outside]},
  }};
 for(const key of ['0,0','0,0','1,0'])assert.equal(battlefield.place(game,key),true);
 const [healthy,wounded,distant]=battlefield.pieces(game);
 battlefield.damage(game,wounded.id,1);
 const play=(args={})=>mechanics.action(game,'Mordren','PLAY_SERVANT_ASSAULT_1071',
  {cardUid:card.uid,pieceId:wounded.id,localEnemy:enemy,...args});
 return {game,mordren,card,healthy,wounded,distant,enemy,hidden,outside,play};
}

test('Servant Assault pays one exact copy, deals two direct damage through Armor and retains both local Servants',()=>{
 const {game,mordren,card,wounded,enemy,hidden,outside,play}=fixture();
 const pieces=structuredClone(battlefield.pieces(game));
 const result=play();
 assert.equal(result.pieceId,wounded.id);
 assert.equal(result.damage,2);assert.equal(enemy.hp,6);
 assert.equal(hidden.hp,8);assert.equal(outside.hp,8);
 assert.deepEqual(battlefield.pieces(game),pieces);
 assert.equal(mordren.actions,2);assert.deepEqual(mordren.hand,[]);assert.deepEqual(mordren.discard,[card]);
 assert.ok(status.has(mordren,'Hidden'));
 assert.equal(game.mechanics33621?.heroes?.Mordren?.commandBone1059,undefined);
});

test('Servant Assault applies Protected, Barrier and Resolute through standard direct Damage',()=>{
 for(const [conditions,hp,damage]of [[['Protected'],8,1],[[{name:'Barrier',remaining:2}],8,0],[['Resolute'],1,0]]){
  const f=fixture({conditions,hp}),result=f.play();
  assert.equal(result.damage,damage);assert.equal(result.killed,false);
  assert.equal(f.enemy.hp,hp-damage);assert.deepEqual(f.enemy.conditions,[]);
  assert.equal(f.mordren.actions,2);assert.deepEqual(f.mordren.discard,[f.card]);
 }
});

test('Servant Assault selects a local living Servant and visible same-site Enemy before paying',()=>{
 const f=fixture(),before=structuredClone(f.game);
 for(const args of [{pieceId:f.distant.id},{localEnemy:f.outside},{localEnemy:f.hidden},{cardUid:'another-copy'}]){
  assert.ok(f.play(args).error);assert.deepEqual(f.game,before);
 }
});

test('Servant Assault uses the authored Army damage bonus and assigns defeat without spending the Standard Action use',()=>{
 const f=fixture({hp:3});
 f.game.levels.Mordren=6;
 f.game.heroAbilityRuntime3362={buffs:{'Mordren::Army of the Grave':2}};
 const result=f.play();assert.equal(result.damage,3);assert.equal(result.killed,true);
 assert.equal(f.game.heroKills3259.Mordren,1);assert.equal(f.enemy._killOwner32521,'Mordren');
 assert.equal(f.game.mechanics33621?.heroes?.Mordren?.commandBone1059,undefined);
 assert.equal(battlefield.pieces(f.game).find(piece=>piece.id===f.wounded.id).hp,1);
 assert.ok(status.has(f.mordren,'Hidden'));
 const expired=fixture(); expired.game.levels.Mordren=6;
 expired.game.heroAbilityRuntime3362={buffs:{'Mordren::Army of the Grave':1}};
 assert.equal(expired.play().damage,2);
});
