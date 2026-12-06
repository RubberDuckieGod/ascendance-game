'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const W=require('../public/enemy-world-v1074.js');

test('Grave Burst chooses a revealed Location within two open connections, including clear Locations',()=>{
 const hero='Mordren';
 const game={heroRuntimeStates:{[hero]:{x:0,y:0,hp:6}},tiles:{
  '0,0':{edges:{E:true,N:true,S:true}},'1,0':{edges:{W:true,E:true}},
  '2,0':{edges:{W:true,E:true},enemies:[]},'3,0':{edges:{W:true}},
  '0,-1':{edges:{S:true},faceDown:true},'0,1':{edges:{N:true}},
 },blockedConnections:{'0,0>0,1':true}};
 const before=structuredClone(game);
 assert.deepEqual([...W.graveBurstSites1061(game,hero)],[['0,0',0],['1,0',1],['2,0',2]]);
 assert.deepEqual(game,before);
 game.tiles['1,0'].edges.E={fractured:true};
 assert.deepEqual([...W.graveBurstSites1061(game,hero)],[['0,0',0],['1,0',1]]);
 game.tiles['1,0'].edges.E=true;game.tiles['2,0'].sealed=true;
 assert.deepEqual([...W.graveBurstSites1061(game,hero)],[['0,0',0],['1,0',1]]);
 game.tiles['0,0'].unrevealed=true;
 assert.equal(W.graveBurstSites1061(game,hero).size,0);
});
