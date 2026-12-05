'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const Status=require('../public/status-rules-33627.js');
const TooAngry=require('../public/too-angry-to-fall-1061.js');
const Room=require('../server/garruk-room-status-reaction-1061.js');

const game=(conditions,actions=3)=>({
 round:3,phase:'Hero Phase',campaign:{currentQuest:'Q003',day:1},
 partyHeroes:['Garruk'],
 heroRuntimeStates:{Garruk:{hp:1,actions,conditions,hand:[{id:'H012-014',uid:'physical',cost:1,speed:'Reaction'}],discard:[]}},
});

test('Room status selection binds the exact first lethal tick and only one paid Action',()=>{
 const state=game(['Bleeding','Poisoned']),target=state.heroRuntimeStates.Garruk,prompts=[];
 const attach=Room.resolution(state,'start','this activation',hit=>{prompts.push(hit);return hit.cardUid});
 const result=Status.heroStart(state,'Garruk',{token:'this activation',beforeStatusDefeat:attach.beforeStatusDefeat});
 assert.deepEqual(prompts.map(hit=>hit.sourceId),['Bleeding']);
 assert.equal(result.hp,0);
 assert.equal(attach.spent(),1);
 assert.equal(target.discard[0].uid,'physical');
 assert.deepEqual(TooAngry.priorUse(state),{scope:TooAngry.scope(state),hero:'Garruk',cardId:'H012-014',cardUid:'physical',sourceId:'Bleeding',
  lossId:'this activation:start:Bleeding',before:1,damage:1,health:1,cost:1});
});

test('Room Burning sees the real saved pool and post-mitigation Health',()=>{
 for(const [conditions,actions,hp] of [
  [['Burning','Protected'],2,1],
  [['Burning'],0,0],
  [['Burning','Fireproof'],2,1],
 ]){
  const state=game(conditions,actions);
  const attach=Room.resolution(state,'end','this activation',()=>assert.fail('Damage did not have a legal Reaction'));
  const result=Status.heroEnd(state,'Garruk',{token:'this activation',beforeStatusDefeat:attach.beforeStatusDefeat});
  assert.equal(result.hp,hp);
  assert.equal(attach.spent(),0);
  assert.equal(TooAngry.priorUse(state),null);
 }
});

test('A client snapshot cannot mint, alter, or carry a pending room status selection into another attempt',()=>{
 const before=game(['Burning']),forged=structuredClone(before);
 forged[Room.field]={requestId:'forgery'};
 Room.preserve(before,forged);
 assert.equal(forged[Room.field],undefined);
 before[Room.field]={requestId:'server'};
 Room.preserve(before,forged);
 assert.equal(forged[Room.field].requestId,'server');
 forged.campaign.day++;
 Room.preserve(before,forged);
 assert.equal(forged[Room.field],undefined);
});
