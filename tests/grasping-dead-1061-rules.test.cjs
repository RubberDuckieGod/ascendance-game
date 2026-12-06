'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const mechanics=require('../public/mechanics-rules-33621.js');
const world=require('../public/enemy-world-v1074.js'),status=world.S;

function setup(){
 const hero='Mordren',first={id:'H014-017',uid:'grasp-first',name:'Grasping Dead',cost:1,speed:'Action'};
 const second={...first,uid:'grasp-second'};
 const unit={hp:7,x:0,y:0,actions:2,conditions:[],hand:[first,second],discard:[]};
 const figure=(id,conditions=[])=>({...world.C.get('E003'),roomEnemyId3301:id,hp:6,conditions});
 const visible=figure('grasp-visible'),hidden=figure('grasp-hidden',['Hidden']),distant=figure('grasp-far');
 const covered=figure('grasp-unrevealed'),local=figure('grasp-local'),defeated={...figure('grasp-down'),hp:0};
 const game={round:1,phase:'Hero Phase',activeHero:hero,partyHeroes:[hero],heroRuntimeStates:{[hero]:unit},
  campaign:{currentQuest:'Q003'},tiles:{
   '0,0':{edges:{E:true},enemies:[local]},'1,0':{edges:{W:true,E:true,S:true},enemies:[]},
   '2,0':{edges:{W:true,E:true},enemies:[visible,hidden,defeated]},'3,0':{edges:{W:true},enemies:[distant]},
   '1,1':{edges:{N:true},revealed:false,enemies:[covered]},
  }};
 const play=(args={})=>mechanics.action(game,args.hero||hero,'PLAY_GRASPING_DEAD_1061',{
  cardUid:second.uid,localEnemy:visible,random:()=>0,...args,
 });
 return {hero,unit,game,first,second,visible,hidden,distant,covered,local,defeated,play};
}

test('Grasping Dead spends its chosen physical copy and Roots only the legal visible target through its next activation',()=>{
 const {game,unit,first,second,visible,hidden,local,play}=setup();
 unit.conditions=['Hidden'];
 assert.deepEqual(mechanics.graspingDeadTargets(game).map(row=>[row.enemy.roomEnemyId3301,row.distance]),
  [['grasp-local',0],['grasp-visible',2]]);
 assert.deepEqual(play(),{cardId:second.id,cost:1,enemyId:visible.roomEnemyId3301,locationKey:'2,0',distance:2,
  status:'Rooted',applied:true,rolls:{},enemyChanged1074:true});
 assert.equal(unit.actions,1);assert.deepEqual(unit.hand,[first]);assert.deepEqual(unit.discard,[second]);
 assert.equal(visible.hp,6);assert.ok(status.has(unit,'Hidden'));assert.ok(!status.has(hidden,'Rooted'));assert.ok(!status.has(local,'Rooted'));
 assert.deepEqual(visible.statusDurations33628.Rooted.sources.map(({source,duration})=>({source,duration})),
  [{source:'H014-017',duration:'Until the end of its next activation.'}]);
 const reloaded=JSON.parse(JSON.stringify(game)),target=reloaded.tiles['2,0'].enemies[0],other=reloaded.tiles['0,0'].enemies[0];
 status.start(other,{token:'different-enemy'});status.end(other,{token:'different-enemy'});
 status.expireRound(reloaded,1);
 assert.ok(status.has(target,'Rooted'));assert.match(status.movementError(target),/Rooted/);
 status.start(target,{token:'target-next-start'});assert.ok(status.has(target,'Rooted'));
 status.end(target,{token:'target-next-start'});assert.ok(!status.has(target,'Rooted'));
 assert.equal(status.movementError(target),null);
});

test('Grasping Dead consumes ordinary Ward or Unstoppable and keeps an independent Rooted source',()=>{
 for(const protection of ['Ward','Unstoppable','Sanctified']){
  const {unit,second,visible,play}=setup();visible.conditions=[protection];
  const result=play({random:()=>0.999});
  assert.equal(result.applied,false);assert.ok(!status.has(visible,'Rooted'));
  if(protection==='Sanctified'){assert.equal(result.rolls.sanctified,6);assert.ok(status.has(visible,protection));}
  else{assert.equal(result.protectionConsumed,protection);assert.ok(!status.has(visible,protection));}
  assert.equal(unit.actions,1);assert.deepEqual(unit.discard,[second]);
 }
 const {visible,play}=setup();
 visible.conditions=['Rooted'];
 status.recordTemporaryApplication(visible,'Rooted',{source:'earlier-root',round:1,duration:'Until removed.'});
 assert.equal(play().applied,true);
 status.start(visible,{token:'target-next-start'});status.end(visible,{token:'target-next-start'});
 assert.ok(status.has(visible,'Rooted'));
 assert.deepEqual(visible.statusDurations33628.Rooted.sources.map(source=>source.source),['earlier-root']);
});

test('Grasping Dead rejects invalid copies, far or concealed targets, and blocked connections without mutation',()=>{
 for(const change of [
  ({call})=>call({cardUid:'missing'}),
  ({call,hidden})=>call({localEnemy:hidden}),
  ({call,distant})=>call({localEnemy:distant}),
  ({call,covered})=>call({localEnemy:covered}),
  ({call,defeated})=>call({localEnemy:defeated}),
  ({call})=>call({hero:'Aldric'}),
  ({call})=>call({turnHero:'Aldric'}),
  ({call})=>call({pending:true}),
  ({call})=>call({requireRoomId:true}),
  ({unit,call})=>{unit.attackOnlyActions=2;return call()},
  ({unit,second,call})=>{unit.hand.push({...second});return call()},
  ({game,call})=>{game.blockedConnections={'1,0>2,0':true};return call()},
  ({game,call})=>{game.tiles['1,0'].faceDown=true;return call()},
  ({game,call})=>{game.tiles['1,0'].edges.E={fractured:true};return call()},
 ]){
  const f=setup();
  const result=change({...f,call:args=>{
   const before=structuredClone(f.game),out=f.play(args);
   assert.deepEqual(f.game,before);
   return out;
  }});
  assert.ok(result.error);
 }
});
