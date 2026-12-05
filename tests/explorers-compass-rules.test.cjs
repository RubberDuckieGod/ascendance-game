'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {replacement}=require('../server/scout-kit-explore-1061.js');

function fixture(){
 const tile=(id,terrain='Forest')=>({id,terrain,can:['Forest'],edges:{N:1,E:1,S:1,W:1},revealed:true});
 const drawn=tile('L001'),blocked=tile('L012','Cave'),next=tile('L003'),later=tile('L004');
 const game={hero:{x:0,y:0},hp:8,phase:'Hero Phase',round:3,campaign:{currentQuest:'Q003'},
  tiles:{'0,0':tile('L000','Village')},pool:[blocked,next,later],inventory:{Aldric:[{id:'LT136',kind:'loot',qty:1}]}};
 const pending={kind:'explore',hero:'Aldric',round:3,origin:{x:0,y:0},tile:drawn,skipped:[]};
 return {game,pending,next,blocked,later};
}

test('LT136 replaces a valid draw with the first legal candidate and shares the Scout’s Kit Round limit',()=>{
 const {game,pending,next,blocked}=fixture(),command={tileId:next.id,discardOld:true};
 assert.deepEqual(replacement(game,'Aldric',pending,command),{tile:next,skipped:[blocked],discard:true});
 assert.deepEqual(replacement(game,'Aldric',{...pending,scoutKit1061:true,direction:'N'},command),{tile:next,skipped:[blocked],discard:true});
 game.relicQuest3304={compassUsed:{Aldric:game.round}};
 assert.ok(replacement(game,'Aldric',pending,command).error);
 game.round++;pending.round++;
 assert.deepEqual(replacement(game,'Aldric',pending,command),{tile:next,skipped:[blocked],discard:true});
});

test('LT136 invalid replacements preserve the pending draw, pool, stock and Round use',()=>{
 const rejected=[
  ({game})=>{game.inventory.Aldric=[]},
  ({game})=>{game.hero.x=1},
  ({pending})=>{pending.round-=1},
  ({pending})=>{pending.replaced=true},
  ({pending})=>{pending.tile.terrain='Cave'},
  ({pending})=>{pending.tile.id='L017'},
  ({later},command)=>{command.tileId=later.id},
  (_,command)=>{command.discardOld=false},
 ];
 for(const prepare of rejected){
  const attempt=fixture(),command={tileId:attempt.next.id,discardOld:true};prepare(attempt,command);
  const before=structuredClone(attempt);
  assert.ok(replacement(attempt.game,'Aldric',attempt.pending,command).error);
  assert.deepEqual(attempt,before);
 }
});
