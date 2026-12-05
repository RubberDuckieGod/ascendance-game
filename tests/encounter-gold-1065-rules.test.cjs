'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),G=require('../server/encounter-gold-1065.js');
function game(){return {round:1,gold:20,campaign:{currentQuest:'Q001',instanceId32537:'a'},tiles:{'0,0':{enemies:[{roomEnemyId3301:'x',workbookId:'E001',hp:2,encounterToken:'a'},{roomEnemyId3301:'y',workbookId:'E006',hp:4,encounterToken:'a'}]}}}}
function pending(id='EN001',serial=1,extra={}){return {hero:'Mira',card:{id,name:'Encounter',reward:'15 Gold'},encounterSerial33621:serial,severity:5,...extra}}
test('party combat Gold waits for every registered enemy and includes the Elite bonus exactly once',()=>{const g=game(),p=pending();assert.equal(G.register(g,p,[{roomEnemyId:'x'},{roomEnemyId:'y'}]).amount,20);assert.equal(g.gold,20);g.tiles['0,0'].enemies[0].hp=0;assert.equal(G.settle(g).granted,0);g.tiles['0,0'].enemies[1].hp=0;assert.equal(G.settle(g).granted,20);assert.equal(g.gold,40);assert.equal(G.settle(g).granted,0);const stale=game();G.preserve(g,stale);assert.equal(stale.encounterGold1065.entries['1'].awarded,true)});
test('plain direct Gold is committed once and conditional or choice effects are not auto-awarded',()=>{const g=game(),p=pending('EN059',2,{text:'Gain 15 Gold'});assert.equal(G.register(g,p,[]).granted,15);assert.equal(G.register(g,p,[]).duplicate,true);assert.equal(g.gold,35);assert.equal(G.amount(pending('EN006'),[{workbookId:'E001'}]),0);assert.equal(G.amount(pending('EN015'),[{workbookId:'E001'}]),15);assert.equal(G.amount(pending('EN005'),[{workbookId:'E001'}]),0)});

test('EN009: only the printed severity 1–2 branch awards exactly 10 Gold, never a second time',()=>{
 for(const severity of [1,2,3,4,5,6,7,8]){
  const g=game(),p=pending('EN009',3,{severity,text:severity<=2?'Gain 10 Gold':severity<=4?'Draw 1 Loot card':severity<=6?'Draw 1 Loot and 1 Item':'Draw 1 Loot and 1 Equipment; then spawn 1 E011'});
  const expected=severity<=2?10:0;
  assert.equal(G.amount(p,[]),expected);
  assert.equal(G.register(g,p,[]).granted||0,expected);assert.equal(g.gold,20+expected);
  G.register(g,p,[]);assert.equal(G.settle(g).granted,0);assert.equal(g.gold,20+expected);
 }
});

test('An older saved Chieftain’s Scouts fight clears only its pending increases on victory',()=>{
 const Patrol=require('../public/scout-patrol-1061.js');
 const g=game(),p=pending('EN026');
 g.searchNextEncounterMod=-1;
 Patrol.addQuietRoadIncrease(g);
 assert.equal(g.searchNextEncounterMod,0);
 assert.equal(G.register(g,p,[{roomEnemyId:'x'},{roomEnemyId:'y'}]).registered,true);
 const saved=structuredClone(g);
 saved.tiles['0,0'].enemies[0].hp=0;
 assert.equal(G.settle(saved).granted,0);
 assert.equal(saved.searchNextEncounterMod,0);
 saved.tiles['0,0'].enemies[1].hp=0;
 assert.equal(G.settle(saved).granted,20);
 assert.equal(saved.searchNextEncounterMod,-1);
 assert.equal(G.settle(saved).granted,0);
});
