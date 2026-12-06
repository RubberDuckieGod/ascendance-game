'use strict';

const assert=require('node:assert/strict');
const test=require('node:test');
const battlefield=require('../public/battlefield-support-v1071.js');
const mechanics=require('../public/mechanics-rules-33621.js');

const hero='Mordren',op='PLAY_DEATHS_PATIENCE_1061';
function fixture(){
 const card={id:'H014-016',uid:'death-patience-physical',name:'Death’s Patience',cost:1,speed:'Action'};
 const mordren={x:0,y:0,hp:8,actions:3,hand:[card],discard:[],statusActivation33627:{start:'Mordren-turn-1'}};
 const game={partyHeroes:[hero,'Aldric'],activeHero:hero,phase:'Hero Phase',round:3,hero:{x:1,y:0},
  heroRuntimeStates:{[hero]:mordren},levels:{[hero]:2},campaign:{currentQuest:'Q003'},tiles:{
   '0,0':{name:'Origin',edges:{E:true}},'1,0':{name:'Road',edges:{W:true,E:true}},
   '2,0':{name:'Two connections away',edges:{W:true,E:true}},'3,0':{name:'Three connections away',edges:{W:true}},
  }};
 const play=(extra={})=>mechanics.action(game,hero,op,{cardUid:card.uid,...extra});
 const defeat=(key,extra={})=>mechanics.resolveDeathPatienceDefeats(game,[{tileAfter:key,hpBefore:1,hpAfter:0,...extra}],game.activeHero);
 return {game,mordren,card,play,defeat};
}

test('Death’s Patience pays one card and places a Servant only at the first qualifying lethal Location',()=>{
 const {game,mordren,card,play,defeat}=fixture();
 assert.deepEqual(play(),{cardId:card.id,cost:1});
 assert.equal(mordren.actions,2);assert.deepEqual(mordren.hand,[]);assert.deepEqual(mordren.discard,[card]);
 const armed=structuredClone(game);
 assert.equal(defeat('3,0'),null);
 assert.equal(defeat('1,0',{hpAfter:1}),null);
 assert.equal(defeat('1,0',{hpBefore:0}),null);
 assert.deepEqual(game,armed);
 assert.deepEqual(defeat('2,0'),{locationKey:'2,0',placed:true});
 assert.equal(defeat('1,0'),null);
 assert.equal(mechanics.activeDeathPatience(game),false);
 assert.deepEqual(battlefield.pieces(game).map(({locationKey,hp,armor})=>[locationKey,hp,armor]),[['2,0',2,0]]);
});

test('Death’s Patience checks revealed open connections and the placement maximum on the qualifying event',()=>{
 const f=fixture();f.play();
 f.game.tiles['1,0'].faceDown=true;
 assert.equal(f.defeat('2,0'),null);
 f.game.tiles['1,0'].faceDown=false;
 f.game.blockedConnections={'1,0>2,0':true};
 assert.equal(f.defeat('2,0'),null);
 delete f.game.blockedConnections;
 assert.ok(battlefield.place(f.game,'0,0'));
 assert.ok(battlefield.place(f.game,'0,0'));
 assert.deepEqual(f.defeat('2,0'),{locationKey:'2,0',placed:false});
 const [first]=battlefield.pieces(f.game);
 battlefield.damage(f.game,first.id,2);
 assert.equal(f.defeat('1,0'),null);
 assert.equal(battlefield.total(f.game),1);
});

test('Death’s Patience preserves the armed payment across reload and closes with Mordren’s activation',()=>{
 const f=fixture();
 const original=structuredClone(f.game);
 assert.ok(f.play({cardUid:'other-card'}).error);
 assert.ok(f.play({turnHero:'Aldric'}).error);
 assert.deepEqual(f.game,original);
 f.play();
 const restored=JSON.parse(JSON.stringify(f.game));
 assert.equal(mechanics.activeDeathPatience(restored),true);
 restored.heroRuntimeStates.Mordren.statusActivation33627.end='Mordren-turn-1';
 assert.equal(mechanics.resolveDeathPatience(restored,'1,0'),null);
 restored.heroRuntimeStates.Mordren.statusActivation33627.start='Mordren-turn-2';
 assert.equal(mechanics.resolveDeathPatience(restored,'1,0'),null);
 f.game.activeHero='Aldric';
 assert.equal(f.defeat('1,0'),null);
 mechanics.expireDeathPatience(f.game,hero);
 assert.equal(mechanics.activeDeathPatience(f.game,hero),false);
});

test('A paid Command Bone Servant defeat can trigger Death’s Patience independently',()=>{
 const {game,mordren,play}=fixture();
 const enemy={name:'Goblin Raider',roomEnemyId3301:'distant-servant-target',hp:1,armor:8,conditions:[]};
 game.tiles['2,0'].enemies=[enemy];
 assert.equal(battlefield.place(game,'2,0'),true);
 const original=battlefield.pieces(game)[0];
 battlefield.damage(game,original.id,1);
 assert.equal(play().cost,1);
 const result=mechanics.action(game,hero,'COMMAND_BONE_SERVANT',{mode:'damage',from:'2,0',enemyId:enemy.roomEnemyId3301});
 assert.equal(result.killed,true);
 assert.equal(result.raised,1);
 assert.equal(mordren.actions,1);
 assert.equal(mechanics.activeDeathPatience(game),false);
 assert.deepEqual(battlefield.pieces(game).map(({id,locationKey,hp})=>[id,locationKey,hp]),[
  [original.id,'2,0',1],['HCP-BONE-1071-2','2,0',2],
 ]);
});
