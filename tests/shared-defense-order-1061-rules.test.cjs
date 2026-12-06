'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const {heroes,options,recordVote}=require('../server/shared-defense-order-1061.js');

test('each agreeing pair, conflict, and decline resolves independently of reply order',()=>{
 const cases=[
  {aldric:'Aldric',vaelis:'Aldric',order:['Aldric','Vaelis']},
  {aldric:'Vaelis',vaelis:'Vaelis',order:['Vaelis','Aldric']},
  {aldric:'Aldric',vaelis:'Vaelis'},
  {aldric:'Vaelis',vaelis:'Aldric'},
  {aldric:'decline',vaelis:'Aldric',order:['Vaelis']},
  {aldric:'decline',vaelis:'Vaelis',order:['Vaelis']},
  {aldric:'Aldric',vaelis:'decline',order:['Aldric']},
  {aldric:'Vaelis',vaelis:'decline',order:['Aldric']},
  {aldric:'decline',vaelis:'decline',order:[]},
 ];
 assert.equal(cases.length,options.length**heroes.length);
 for(const {aldric,vaelis,order} of cases){
  for(const replyOrder of [heroes,[...heroes].reverse()]){
   const ballots={Aldric:aldric,Vaelis:vaelis};
   const [first,second]=replyOrder;
   const initial=recordVote({},first,ballots[first]);
   assert.deepEqual(initial,{status:'pending',ballots:{[first]:ballots[first]}});
   const expected=order?{status:'agreed',ballots,order}:{status:'conflict',ballots};
   assert.deepEqual(recordVote(initial.ballots,second,ballots[second]),expected);
   assert.deepEqual(initial.ballots,{[first]:ballots[first]});
  }
 }
});

test('a repeat is idempotent and the same ballot rejects a changed reply',()=>{
 const pending=recordVote(Object.freeze({}),'Aldric','Vaelis');
 assert.deepEqual(recordVote(Object.freeze(pending.ballots),'Aldric','Vaelis'),pending);
 assert.deepEqual(recordVote(pending.ballots,'Aldric','Aldric'),{status:'invalid'});

 const conflict=recordVote(pending.ballots,'Vaelis','Aldric');
 assert.deepEqual(recordVote(conflict.ballots,'Vaelis','Aldric'),conflict);
 assert.deepEqual(recordVote(conflict.ballots,'Vaelis','decline'),{status:'invalid'});

 const proposal=recordVote({},'Vaelis','Vaelis');
 const agreement=recordVote(proposal.ballots,'Aldric','Vaelis');
 assert.deepEqual(recordVote(agreement.ballots,'Aldric','Vaelis'),agreement);
 assert.deepEqual(agreement.order,['Vaelis','Aldric']);
});

test('a ballot accepts only the two participants and three exact replies',()=>{
 for(const ballots of [null,[],new Date(),{Lyra:'Aldric'},{Aldric:'pass'},{[Symbol('extra')]:'Vaelis'},
  Object.create({Aldric:'Vaelis'})]){
  assert.deepEqual(recordVote(ballots,'Vaelis','Vaelis'),{status:'invalid'});
 }
 assert.deepEqual(recordVote({},'Lyra','Vaelis'),{status:'invalid'});
 assert.deepEqual(recordVote({},'Vaelis','pass'),{status:'invalid'});
 assert.deepEqual(recordVote(Object.create(null),'Vaelis','decline'),{status:'pending',ballots:{Vaelis:'decline'}});
});
