'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const rules=require('../public/mechanics-rules-33621.js');
const battlefield=require('../public/battlefield-support-v1071.js');
const status=require('../public/status-rules-33627.js');

function setup(){
 const hero='Mordren',card={id:'H014-015',uid:'harvest-physical-copy',name:'Harvest Essence',cost:1,speed:'Action'};
 const top={id:'H014-001',uid:'harvest-top'},discarded={id:'H014-002',uid:'harvest-earlier-discard'};
 const unit={hp:4,maxHp:8,x:0,y:0,actions:2,hand:[card],discard:[discarded],deck:[top],conditions:[]};
 const game={round:1,phase:'Hero Phase',activeHero:hero,partyHeroes:[hero],levels:{[hero]:4},
  heroRuntimeStates:{[hero]:unit},campaign:{currentQuest:'Q003'},tiles:{
   '0,0':{name:'Mordren’s Location',edges:{E:true}},'1,0':{edges:{W:true,E:true}},
   '2,0':{edges:{W:true,E:true}},'3,0':{name:'Far road',edges:{W:true}},
  }};
 for(const key of ['0,0','3,0','3,0'])assert.ok(battlefield.place(game,key));
 const [local,wounded,selected]=battlefield.pieces(game);
 battlefield.damage(game,wounded.id,1);
 const use=(changes={})=>rules.action(game,changes.hero||hero,'PLAY_HARVEST_ESSENCE_1071',
  {cardUid:card.uid,pieceId:selected.id,random:()=>0,...changes});
 return {hero,game,unit,card,top,discarded,local,wounded,selected,use};
}

test('Harvest Essence sacrifices the chosen distant piece, resolves both draws and recovers before its own discard',()=>{
 const {game,unit,card,top,discarded,local,wounded,selected,use}=setup();
 assert.deepEqual(rules.harvestEssenceOptions(game),[local,wounded,selected]);
 assert.deepEqual(use(),{cardId:card.id,cost:1,pieceId:selected.id,locationKey:'3,0',drawn:2,healed:1});
 assert.equal(unit.hp,5);assert.equal(unit.actions,1);
 assert.deepEqual(unit.hand,[top,discarded]);assert.deepEqual(unit.discard,[card]);assert.deepEqual(unit.deck,[]);
 assert.deepEqual(battlefield.pieces(game),[local,wounded]);assert.equal(wounded.hp,1);
 assert.deepEqual(game.boneRetired1071,[selected.id]);
 const previous=structuredClone(game);
 assert.ok(use().error);assert.deepEqual(game,previous);
});

test('Harvest Essence resolves its available effects with depleted cards, blocked recovery or full Health',()=>{
 for(const recovery of ['blocked','full','normal']){
  const {hero,game,unit,card,use}=setup();
  unit.deck=[];unit.discard=[];
  if(recovery==='blocked')unit.noHealUntilTurnEnd=true;
  if(recovery==='full')unit.hp=status.maxHp(game,hero);
  const before=unit.hp,result=use();
  assert.equal(result.drawn,0);assert.deepEqual(unit.hand,[]);assert.deepEqual(unit.discard,[card]);
  assert.equal(result.healed,recovery==='normal'?1:0);
  assert.equal(unit.hp,before+result.healed);assert.equal(unit.actions,1);
 }
});

test('Harvest Essence leaves all zones and pieces intact for blocked turns, costs and ineligible Servants',()=>{
 for(const change of [
  ({call})=>call({cardUid:'not-held'}),
  ({call})=>call({pieceId:'absent'}),
  ({call})=>call({turnHero:'Aldric'}),
  ({call})=>call({hero:'Aldric'}),
  ({call})=>call({pending:true}),
  ({game,call})=>{game.tiles['3,0'].faceDown=true;return call()},
  ({unit,call})=>{unit.conditions=['Stunned'];return call()},
  ({unit,call})=>{unit.attackOnlyActions=2;return call()},
  ({unit,card,call})=>{unit.hand.push({...card});return call()},
 ]){
  const state=setup();
  const result=change({...state,call:args=>{
   const before=structuredClone(state.game),out=state.use(args);
   assert.deepEqual(state.game,before);
   return out;
  }});
  assert.ok(result.error);
 }
});
