'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const M=require('../public/mechanics-rules-33621.js');
const band={id:'EQ099',kind:'equipment',key:'equipment:EQ099',qty:1};
function game(equipped,hp=5){
 return {round:2,phase:'Hero Phase',partyHeroes:['Aldric'],activeHero:'Aldric',hero:{x:0,y:0},hp,maxHp:12,
  actions:3,conditions:[],campaign:{currentQuest:'Q003'},tiles:{'0,0':{id:'L000',enemies:[]}},
  equipped:{Aldric:{Accessory:equipped?['EQ099']:[]}},inventory:{Aldric:equipped?[]:[{...band}]}};
}
test('Band of Recovery adds one to a legal equipped Rest only, capped at maximum Health',()=>{
 const worn=game(true),carried=game(false),capped=game(true,10);
 assert.deepEqual([worn,carried,capped].map(g=>M.action(g,'Aldric','REST').heal),[4,3,2]);
 assert.deepEqual([worn,carried,capped].map(g=>[g.hp,g.actions]),[[9,1],[8,1],[12,1]]);
 assert.deepEqual(carried.inventory.Aldric,[band]);
 const blocked=game(true);blocked.tiles['0,0'].enemies.push({hp:1});
 assert.match(M.action(blocked,'Aldric','REST').error,/Engaged/);
 assert.equal(blocked.hp,5);assert.equal(blocked.actions,3);
});
