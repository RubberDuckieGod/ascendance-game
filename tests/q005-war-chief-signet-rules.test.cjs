'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const Supply=require('../public/q005-supply-rules-1061.js');
const World=require('../public/enemy-world-v1074.js');
const Rewards=require('../public/quest-rewards-rules-33622.js');
const item={key:'loot:LT093',kind:'loot',id:'LT093',qty:1};
const at='2026-12-04T00:00:00Z';
function makeEnemy(id){return {enemyId:id,roomEnemyId3301:`camp-${id}`,name:World.C.get(id).name,hp:World.C.get(id).hp}}

function warCamp(stock=['LT098','LT093','LT070']){
 const game={gold:100,round:1,phase:'Hero Phase',activeHero:'Aldric',partyHeroes:['Aldric','Lyra'],hp:12,actions:3,hero:{x:0,y:0},
  lyra:{x:0,y:0,hp:8},inventory:{Aldric:[],Lyra:[]},lootDeck:stock,lootDiscard:[],equipmentDecks:{Rare:[]},
  campaign:{currentQuest:'Q005',activeEvent:'WE002',instanceId32537:'war-camp-audit',day:3,history:[],questStatus:{Q005:'Available'}},
  tiles:{'0,0':{id:'L019',revealed:true,enemies:[]}}};
 assert.equal(Supply.revealQ005Camp(game,'0,0',{makeEnemy}).changed,true);
 for(let i=0;i<3;i++)assert.equal(destroy(game).error,undefined);
 return game;
}
function destroy(game){return Supply.resolveQ005Crates(game,'Aldric',{tileKey:'0,0'},{makeEnemy})}
function chief(game){return game.tiles['0,0'].enemies.find(enemy=>enemy.enemyId==='E010')}
function kill(game,enemy=chief(game)){
 assert.equal(World.damageEnemy(game,enemy,30,{attackerId:'Aldric',isAttack:true}).defeated,true);
}
function proposedVictory(game){
 const next=structuredClone(game),c=next.campaign,q=c.currentQuest;
 c.lastQuestOutcome={quest:q,outcome:'Completed',day:c.day};
 c.history.push({...c.lastQuestOutcome,event:c.activeEvent});c.questStatus[q]='Completed';
 if(c.genericQuest)c.genericQuest.resolved=true;
 return next;
}

test('the paid Q005 crate wave and the actual Chief defeat earn one exact Signet at victory',()=>{
 const game=warCamp();
 assert.equal(chief(game).q005WarChief1061,true);
 assert.equal(game.campaign.genericQuest.counters.crates,1);
 kill(game);
 assert.equal(Supply.signetVictory(game),false);
 assert.deepEqual(game.lootDeck,['LT098','LT093','LT070']);
 game.round++;game.actions=3;
 assert.equal(destroy(game).victory,true);
 assert.equal(Supply.signetVictory(game),true);
 const next=proposedVictory(game),result=Rewards.awardTransition(game,next,{actor:'Aldric',now:at});
 assert.equal(result.changed,true);
 assert.deepEqual(result.receipt.q005WarChiefSignet1061,{quest:'Q005',event:'WE002',instance:'war-camp-audit',day:3,status:'awarded',hero:'Aldric'});
 assert.deepEqual(game.inventory.Aldric,[item]);
 assert.deepEqual(game.lootDeck,['LT098','LT070']);
 assert.equal(game.gold,250);
 const restored=JSON.parse(JSON.stringify(game)),beforeReplay=structuredClone(restored);
 assert.equal(Rewards.awardTransition(restored,next).duplicate,true);
 assert.deepEqual(restored,beforeReplay);
});

test('an absent Chief, an unrelated E010, or bare Q005 history cannot issue the Signet',()=>{
 for(const change of [
  game=>{game.tiles['0,0'].enemies=[]},
  game=>{const en=chief(game);delete en.q005WarChief1061;kill(game,en)},
  game=>{const en=chief(game);en.encounterToken='unrelated';kill(game,en)},
 ]){
  const game=warCamp();change(game);game.actions=3;assert.equal(destroy(game).error,undefined);
  assert.equal(Supply.signetVictory(game),false);
  const result=Rewards.awardTransition(game,proposedVictory(game),{actor:'Aldric',now:at});
  assert.equal(result.receipt.q005WarChiefSignet1061,undefined);
  assert.deepEqual(game.lootDeck,['LT098','LT093','LT070']);
 }
 const unrelated=warCamp();unrelated.campaign.currentQuest='Q004';kill(unrelated);
 assert.equal(unrelated.q005WarChiefDefeat1061,undefined);
 assert.equal(Rewards.awardTransition(unrelated,proposedVictory(unrelated),{actor:'Aldric',now:at}).receipt?.q005WarChiefSignet1061,undefined);
});

test('Q005 does not duplicate, open sealed stock, or stop its ordinary rewards when LT093 is unavailable',()=>{
 for(const stock of [[],['LT093','LT093'],[{id:'LT093',qty:1,sealed:true}]]){
  const game=warCamp(stock);kill(game);game.actions=3;destroy(game);
  const result=Rewards.awardTransition(game,proposedVictory(game),{actor:'Aldric',now:at});
  assert.equal(result.receipt.q005WarChiefSignet1061.status,'unavailable');
  assert.equal(game.gold,250);
  assert.deepEqual(game.lootDeck,stock);
  assert.deepEqual(game.inventory.Aldric,[]);
 }
});

test('phase proof preserves the paid-wave identity and refuses a still-living Chief',()=>{
 const game=warCamp(),dead=structuredClone(game);
 kill(dead);const proof=structuredClone(dead.q005WarChiefDefeat1061);
 Supply.preserveWarChiefDefeat(game,dead,{phaseResult:true});
 assert.deepEqual(dead.q005WarChiefDefeat1061,proof);
 const stillAlive=structuredClone(game);
 stillAlive.q005WarChiefDefeat1061=proof;
 delete chief(stillAlive).q005WarChief1061;
 Supply.preserveWarChiefDefeat(game,stillAlive,{phaseResult:true});
 assert.equal(stillAlive.q005WarChiefDefeat1061,undefined);
 assert.equal(chief(stillAlive).q005WarChief1061,true);
 const stale=structuredClone(dead);
 Supply.preserveWarChiefDefeat(game,stale);
 assert.equal(stale.q005WarChiefDefeat1061,undefined);
});
