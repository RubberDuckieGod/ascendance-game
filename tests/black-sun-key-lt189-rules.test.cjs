'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const W=require('../public/enemy-world-v1074.js');
const L=require('../public/location-quest-rules-33627.js');
const Q=require('../public/quest-transition-rules-33626.js');
const rewards=require('../public/quest-rewards-rules-33622.js');
const scout=require('../server/scout-kit-explore-1061.js');
const locations=JSON.parse(fs.readFileSync(require.resolve('../public/campaign56-3350.js'),'utf8').match(/^const C56_LOCATIONS=(.*);$/m)[1]);
const tile=(id,edges)=>({...locations.find(location=>location.id===id),...(edges?{edges}:{}),revealed:true,enemies:[]});
const held=(id)=>({id,qty:1});
function party(){
 return {phase:'Hero Phase',round:4,activeHero:'Aldric',hp:12,actions:4,conditions:[],hero:{x:0,y:0},
  lyra:{hp:8,actions:4,x:0,y:0},partyHeroes:['Aldric','Lyra'],partyQuestItems:[]};
}
function earnKey(){
 const g={...party(),roomAuthority3300:{turnHero:'Aldric'},xp:{Aldric:9000,Lyra:9000},levels:{Aldric:13,Lyra:13},
  equipmentDecks:{Epic:['EQ057']},inventory:{Aldric:[],Lyra:[]},gold:10,
  campaign:{currentQuest:'Q069',activeEvent:'WE023',instanceId32537:'black-sun-key',day:3,questStatus:{Q069:'Available'},history:[]}};
 const gate=g.campaign.c56Quest=Q.eclipseGateSetup(g).quest;
 const boss={enemyId:'E123',roomEnemyId3301:'bound-zenith-colossus',hp:1,max:44,armor:4};
 g.tiles={'0,0':{...tile('L227'),enemies:[boss]},'0,1':tile('L229')};
 for(const [id,anchor] of Object.entries(gate.objectives))anchor.hp=id==='L227#0'?1:0;
 const outcome=structuredClone(g);
 const c=outcome.campaign;
 c.questStatus.Q069='Completed';
 c.lastQuestOutcome={quest:'Q069',outcome:'Completed',day:3};
 c.history=[{event:'WE023',...c.lastQuestOutcome}];
 assert.match(rewards.awardTransition(g,outcome,{actor:'Aldric'}).error,/defeat the Zenith Colossus/);
 assert.equal(W.damageEnemy(g,boss,1,{isAttack:true,attackerId:'Aldric',eventId:'real-colossus-damage'}).defeated,true);
 assert.equal(W.q069Victory(g),false);
 assert.equal(W.resolveCovenantObjective(g,'Aldric',{tileKey:'0,0',objectiveId:'L227#0'}).afterHp,0);
 assert.equal(W.q069Victory(g),true);
 const reward=rewards.awardTransition(g,outcome,{actor:'Aldric'});
 assert.equal(reward.error,undefined);
 assert.deepEqual(g.partyQuestItems,['LT189']);
 assert.deepEqual(reward.receipt.questItems,['LT189']);
 assert.equal(rewards.awardTransition(g,outcome,{actor:'Aldric'}).duplicate,true);
 return g.partyQuestItems;
}
function route(items){
 const g={...party(),partyQuestItems:items,campaign:{currentQuest:'Q071',activeEvent:'WE024',questStatus:{Q071:'Available'},
  c56Quest:{id:'Q071',resolved:false,counters:{ascent:1},flags:{gated:{L233:{...tile('L233'),c56GateNeed:3}},revealed:{L228:true,L229:true,L230:true,L231:true}}}}};
 g.tiles={'0,0':tile('L228'),'0,-1':tile('L229')};
 g.hero.y=-1;
 g.pool=[tile('L231'),tile('L232'),tile('L230')];
 return g;
}
function placeBridge(g){
 const bridge=g.pool.shift(),options=scout.legalPlacements(g,'Aldric',bridge);
 assert.ok(options.length);
 const {x,y,edges}=options[0];
 g.tiles[`${x},${y}`]={...bridge,edges};
 Object.assign(g.hero,{x,y});
}
test('LT189 paid Q069 reward unlocks the actual Q071 Chamber after three revealed routes',()=>{
 const g=route(earnKey()),chamber=g.campaign.c56Quest.flags.gated.L233;
 assert.deepEqual(L.q071RouteIds(g),['L228','L229']);
 assert.equal(L.q071RouteNeed(g),3);
 assert.equal(L.releaseQ071CrownChamber(g),false);
 assert.deepEqual(scout.legalPlacements(g,'Aldric',chamber),[]);
 placeBridge(g);
 assert.deepEqual(L.q071RouteIds(g),['L228','L229','L231']);
 assert.equal(L.releaseQ071CrownChamber(g),true);
 assert.equal(L.releaseQ071CrownChamber(g),false);
 assert.deepEqual(g.pool.map(row=>row.id),['L232','L230','L233']);
 const options=scout.legalPlacements(g,'Aldric',chamber);
 assert.ok(options.length);
 assert.equal(L.q071RoutePlacementIssue(g,'Aldric',chamber,99,99,chamber.edges).includes('required revealed route'),true);
 assert.ok(scout.findPlacement(g,'Aldric',chamber,options[0]));
 assert.deepEqual(g.partyQuestItems,['LT189']);
 assert.equal(L.q071RouteNeed(structuredClone(g)),3);
});
test('Q071 gating ignores zero stock, unrelated map flags and unrevealed tiles',()=>{
 const g=route([{id:'LT189',qty:0}]);
 const q=g.campaign.c56Quest;
 assert.equal(L.q071RouteNeed(g),4);
 placeBridge(g);
 g.tiles['-1,0']={...tile('L232'),revealed:false};
 assert.equal(L.q071RouteIds(g).length,3);
 assert.equal(L.releaseQ071CrownChamber(g),false);
 g.tiles['-1,0'].revealed=true;
 assert.equal(L.q071LocationAvailable(g,'L233'),true);
 q.counters.ascent=8;
 assert.equal(L.q071LocationAvailable(g,'L233'),false);
 assert.equal(L.releaseQ071CrownChamber(g),false);
 g.partyQuestItems=[held('LT189')];
 assert.equal(L.q071RouteNeed(g),3);
});
