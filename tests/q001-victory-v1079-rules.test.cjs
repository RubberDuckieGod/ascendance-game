'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),Q=require('../server/q001-victory-v1079.js'),D=require('../server/room-diagnostics-v1079.js');
function game({rescued=2,captainAlive=false,spawned=true,day=1,fires=0}={}){
 return {round:3,phase:'Hero Phase',partyHeroes:['Aldric','Lyra'],hp:12,lyra:{hp:8,actions:2},gold:10,reputation:0,xp:{Aldric:0,Lyra:0},levels:{Aldric:1,Lyra:1},inventory:{Aldric:[],Lyra:[]},equipmentDecks:{Common:['EQ002','EQ003']},tiles:{'0,0':{id:'L000',enemies:[]},'1,0':{id:'L006',enemies:captainAlive?[{name:'Goblin Captain',type:'E006',hp:3}]:[]}},campaign:{currentQuest:'Q001',activeEvent:'WE001',instanceId32537:'TEST',day,downtime:false,questStatus:{Q001:'Available'},history:[],q001:{captainSpawned:spawned,captainDefeated:false,rescued,villagers:4-rescued,lost:0,fires,resolved:false}}};
}
test('canonical Captain defeat and two rescued villagers award victory exactly once and preserve free exploration',()=>{
 const g=game(),r=Q.settle(g,{actor:'Lyra'});assert.equal(r.completed,true);assert.equal(g.gold,85);assert.equal(g.xp.Aldric,100);assert.equal(g.xp.Lyra,100);assert.equal(g.reputation,1);assert.equal(g.campaign.q001.resolved,true);assert.equal(g.campaign.questStatus.Q001,'Completed');assert.equal(g.campaign.day,2);assert.equal(g.campaign.downtime,false);assert.equal(g.campaign.afterQuestExplore32920.active,true);assert.equal(g.inventory.Aldric[0].id,'EQ002');assert.equal(Object.keys(g.campaign.questRewardReceipts33622).length,1);
 const first=structuredClone(g);assert.equal(Q.settle(g).changed,false);assert.deepEqual(g,first);assert.equal(Q.proceed(g).changed,true);assert.equal(Q.proceed(g).duplicate,true);assert.equal(g.campaign.downtime,true);assert.equal(g.gold,85);
 const stale=game();Q.preserve(g,stale);assert.equal(stale.campaign.downtime,true);assert.equal(stale.campaign.afterQuestExplore32920.active,false);assert.equal(stale.campaign.questStatus.Q001,'Completed');assert.equal(stale.campaign.history.length,1);
});
test('Captain-first victory waits for the second Villager; never pays rewards for incomplete or failed objectives',()=>{
 const g=game({rescued:1});const first=Q.settle(g);assert.equal(first.completed,undefined);assert.equal(g.campaign.q001.captainDefeated,true);assert.equal(g.gold,10);assert.equal(g.campaign.questStatus.Q001,'Available');g.campaign.q001.rescued++;g.campaign.q001.villagers--;assert.equal(Q.settle(g).completed,true);
 for(const options of [{captainAlive:true},{spawned:false},{fires:5}]){const trial=game(options);assert.equal(Q.settle(trial).completed,undefined);assert.equal(trial.gold,10)}
 const noLookout=game();delete noLookout.tiles['1,0'];assert.equal(Q.settle(noLookout).completed,undefined);
 const dead=game();dead.hp=0;dead.lyra.hp=0;assert.equal(Q.settle(dead).completed,undefined);
});
test('last-day Q001 victory is settled before authored World Event advancement; does not invent Day 6',()=>{const g=game({rescued:4,day:5}),r=Q.settle(g);assert.equal(r.completed,true);assert.equal(g.gold,100);assert.equal(g.campaign.day,5);assert.equal(g.campaign.downtime,true);assert.equal(g.campaign.afterQuestExplore32920.active,false);assert.equal(g.campaign.lastQuestOutcome.day,5);assert.equal(Q.proceed(g).duplicate,true);});
test('bounded structured diagnostics expose objective blockers and stale command reasons, not raw payloads or chat',()=>{const g=game({rescued:1}),r={latestState:{game:g},revision:7,turnAuthority3300:{turnHero:'Lyra',seq:3},combatSeq3301:9};const ws={role:'Lyra'};
 D.rejected(r,ws,{type:'COMBAT_COMMAND_REJECTED',from:'SERVER',data:{id:'combat-1',reason:'Room changed; token=PRIVATE_SECRET',text:'private chat',state:{password:'secret'}}});
 const a=D.report(r);assert.equal(a.state.q001.rescued,1);assert.equal(a.state.q001.captainDefeated,true);assert.equal(a.state.q001.ready,false);assert.equal(a.events[0].command,'COMBAT_COMMAND_REJECTED');assert.equal(a.events[0].reason,'Room changed; [redacted]');assert.ok(!JSON.stringify(a).includes('PRIVATE_SECRET'));assert.ok(!JSON.stringify(a).includes('private chat'));assert.ok(!JSON.stringify(a).includes('password'));
 for(let i=0;i<120;i++)D.record(r,'command-rejected',{command:'TURN_COMMAND_REJECTED',reason:'reason '+i},10000+i*3000);assert.equal(D.report(r).events.length,D.MAX);
});
