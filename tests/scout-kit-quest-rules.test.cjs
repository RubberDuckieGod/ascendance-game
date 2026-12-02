'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {protectedLocation}=require('../public/scout-kit-rules-1061.js');

test('LT027 protects authored objective sites while they are required by the current Quest',()=>{
 const game={campaign:{currentQuest:'Q002',questStatus:{Q002:'Available'}}};
 assert.equal(protectedLocation(game,{id:'L047'}),true);
 assert.equal(protectedLocation(game,{id:'L010'}),true);
 assert.equal(protectedLocation(game,{id:'L003'}),false);
 game.campaign.questStatus.Q002='Completed';
 game.campaign.afterQuestExplore32920={active:true,quest:'Q002'};
 assert.equal(protectedLocation(game,{id:'L047'}),false);
 game.campaign.currentQuest='Q003';
 assert.equal(protectedLocation(game,{id:'L017'}),true);
 assert.equal(protectedLocation(game,{id:'L047'}),false);
});

test('LT027 preserves the Locations needed for a live objective or a route threshold',()=>{
 const game={
  campaign:{currentQuest:'Q055',activeEvent:'WE019',c56Quest:{id:'Q055',flags:{},objectives:{}}},
  tiles:{'0,0':{id:'L179'}},
  pool:['L180','L185','L186','L187','L189'].map(id=>({id}))
 };
 assert.equal(protectedLocation(game,'L186'),true);
 assert.equal(protectedLocation(game,'L189'),true);
 assert.equal(protectedLocation(game,'L180'),false);
 game.pool.shift();
 assert.equal(protectedLocation(game,'L185'),true);
 game.campaign={currentQuest:'Q030',c34Quest:{id:'Q030',objectives:{'L109#0':{loc:'L109',hp:2}}}};
 assert.equal(protectedLocation(game,'L109'),true);
 game.campaign.c34Quest.objectives['L109#0'].hp=0;
 assert.equal(protectedLocation(game,'L109'),false);
});
