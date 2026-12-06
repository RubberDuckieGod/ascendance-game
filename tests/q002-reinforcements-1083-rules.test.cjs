'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const R=require('../public/hotfix-rules-v1067.js');
const L=require('../public/location-quest-rules-33627.js');
const W=require('../public/enemy-world-v1074.js');

function fixture(partyHeroes=['Aldric','Lyra'],revealed=true){
 return {round:1,phase:'World Phase',partyHeroes,hp:10,hero:{x:0,y:0},lyra:{hp:8,x:1,y:0},
  seraphine:{hp:9,x:0,y:0},heroRuntimeStates:{Rowan:{hp:8,x:0,y:0}},
  campaign:{instanceId32537:'q002-reinforcement-test',currentQuest:'Q002',questStatus:{Q002:'Available'},
   q002:{reinforcementCount:0,wagons:[]}},
  tiles:{'0,0':{id:'L000',enemies:[]},...(revealed?{'1,0':{id:'L047',enemies:[]}}:{})}};
}
const phase=g=>R.q002EndEnemyPhase(g,hero=>Number(L.body(g,hero)?.hp)>0?L.pos(g,hero):null,(x,y,a,b)=>Math.abs(x-a)+Math.abs(y-b));
const types=spawns=>spawns.map(({tile,enemy})=>[tile.id,enemy.type]);
const revealed=(g)=>R.caravan(g,'1,0',g.partyHeroes.length);

test('authored Caravan opening is exact for one through four Heroes and applies once',()=>{
 for(const [n,expected]of [[1,['Raider','Scout']],[2,['Raider','Raider','Scout']],
  [3,['Raider','Raider','Raider','Scout']],[4,['Raider','Raider','Raider','Scout','Archer']]]){
  const g=fixture(['Aldric','Lyra','Seraphine','Rowan'].slice(0,n));
  assert.equal(revealed(g).spawned,expected.length);
  assert.deepEqual(g.tiles['1,0'].enemies.map(en=>en.type),expected);
  assert.deepEqual(g.campaign.q002.wagons.map(w=>w.supply),[3,3]);
  assert.deepEqual(revealed(g),{changed:false});
 }
});

test('each party-wide reinforcement wave spawns once and the third stops after the Captain enters',()=>{
 const g=fixture();
 revealed(g);
 assert.deepEqual(types(phase(g)),[['L000','Raider'],['L047','Archer']]);
 assert.deepEqual(phase(g),[]);
 const restored=JSON.parse(JSON.stringify(g));
 assert.deepEqual(phase(restored),[]);
 restored.round++;
 assert.deepEqual(types(phase(restored)),[['L000','Raider'],['L047','Scout']]);
 restored.round++;
 assert.deepEqual(types(phase(restored)),[['L000','Raider'],['L047','Captain'],['L047','Archer']]);
 restored.round++;
 restored.tiles['1,0'].enemies=restored.tiles['1,0'].enemies.filter(en=>en.type!=='Captain');
 assert.deepEqual(phase(restored),[]);
 assert.equal(restored.campaign.q002.reinforcementCount,3);
});

test('one-Hero recurring waves use odd rounds and four Heroes gain one extra Raider in wave three',()=>{
 const solo=fixture(['Aldric']);revealed(solo);
 assert.equal(phase(solo).length,2);
 solo.round=2;assert.equal(phase(solo).length,0);
 solo.round=3;assert.deepEqual(types(phase(solo)),[['L000','Raider'],['L047','Scout']]);
 solo.round=4;assert.equal(phase(solo).length,0);
 solo.round=5;assert.deepEqual(types(phase(solo)),[['L000','Raider'],['L047','Captain'],['L047','Archer']]);
 const party=fixture(['Aldric','Lyra','Seraphine','Rowan']);revealed(party);
 phase(party);party.round++;phase(party);
 // Returned components make both of the third-wave Raiders available.
 party.tiles['0,0'].enemies=[];
 party.tiles['1,0'].enemies=party.tiles['1,0'].enemies.filter(en=>en.type!=='Archer');
 party.round++;
 assert.deepEqual(types(phase(party)),[['L000','Raider'],['L000','Raider'],['L047','Captain'],['L047','Archer']]);
});

test('a full pool spends no wave and returns an available defeated copy for a later round',()=>{
 const g=fixture();revealed(g);
 const coat={name:'Hidden',sourceId:'EQ084'};
 g.equipped={Aldric:{Armor:'EQ084'},Lyra:{Armor:'EQ138'}};
 g.conditions=[coat,'Hidden'];
 g.lyra.x=0;
 g.tiles['0,0'].enemies=Array.from({length:3},()=>({enemyId:'E001',hp:6}));
 assert.deepEqual(phase(g),[]);
 assert.equal(g.campaign.q002.reinforcementCount,0);
 assert.deepEqual(g.conditions,[coat,'Hidden']);
 assert.equal(g[W.closeGuardField],undefined);
 g.tiles['0,0'].enemies[0].hp=0;
 assert.deepEqual(phase(g),[]);
 g.round++;
 const spawned=phase(g);
 assert.deepEqual(types(spawned),[['L000','Raider'],['L047','Archer']]);
 assert.deepEqual(g.conditions,[coat,'Hidden']);
 assert.equal(W.closeGuardArmor(g,'Lyra',spawned[0].enemy),1);
 assert.equal(W.closeGuardArmor(g,'Lyra',spawned[1].enemy),0);
});

test('EQ084 Q002 solo reinforcement ends only the Coat’s Hidden on a newly Engaged Location',()=>{
 const g=fixture(['Aldric']);
 revealed(g);
 g.equipped={Aldric:{Armor:'EQ084'}};
 g.conditions=[{name:'Hidden',sourceId:'EQ084'},'Hidden'];
 g.round=2;
 assert.deepEqual(phase(g),[]);
 assert.equal(g.conditions.length,2);
 assert.equal(g.campaign.q002.reinforcementCount,0);
 g.round=3;
 const spawned=phase(g);
 assert.deepEqual(types(spawned),[['L000','Raider'],['L047','Archer']]);
 assert.deepEqual(g.conditions,['Hidden']);
 assert.equal(spawned[0].enemy.hp,6);
 assert.equal(g.hp,10);
});

test('no revealed Caravan or active Wagon means no new wave, including restored pre-Caravan saves',()=>{
 const g=fixture(undefined,false);
 for(let round=1;round<=5;round++){g.round=round;assert.deepEqual(phase(g),[])}
 assert.equal(g.campaign.q002.reinforcementCount,0);
 const legacy=JSON.parse(JSON.stringify(g));
 Object.assign(legacy.campaign.q002,{reinforcementCount:5,pendingCaptain:true});
 assert.deepEqual(phase(legacy),[]);
 legacy.tiles['1,0']={id:'L047',enemies:[]};
 assert.equal(revealed(legacy).spawned,5);
 assert.deepEqual(phase(legacy),[]);
 assert.equal(legacy.campaign.q002.reinforcementCount,5);
 assert.equal(legacy.campaign.q002.captainSpawned,true);
 assert.equal(legacy.campaign.q002.pendingCaptain,false);
 g.tiles['1,0']={id:'L047',enemies:[]};
 assert.deepEqual(phase(g),[]);
});

test('a restored missing stamp resumes a known unfinished count and a missing third-wave proof cannot duplicate the Captain',()=>{
 const g=fixture();revealed(g);
 const q=g.campaign.q002;
 q.reinforcementCount=2;g.round=6;
 assert.deepEqual(types(phase(g)),[['L000','Raider'],['L047','Captain'],['L047','Archer']]);
 const late=fixture();revealed(late);late.campaign.q002.reinforcementCount=3;late.round=7;
 assert.deepEqual(phase(late),[]);
 late.campaign.q002.pendingCaptain=true;
 assert.deepEqual(types(phase(late)),[['L047','Captain'],['L047','Archer']]);
 assert.deepEqual(phase(late),[]);
});

test('authoritative phase validation caps waves and stale compatibility patches preserve the exact receipt',()=>{
 const g=fixture();revealed(g);
 const next=structuredClone(g);phase(next);next.round++;
 assert.equal(L.validateQ002Round(g,next),null);
 const stale=structuredClone(g);
 const forged=structuredClone(next);forged.campaign.q002.reinforcementCount++;
 assert.match(L.validateQ002Round(g,forged),/once-per-round/);
 delete forged.campaign.q002.lastReinforcementRound1083;
 assert.match(L.validateQ002Round(g,forged),/once-per-round/);
 L.preserveQ002Wagons(next,stale);
 assert.deepEqual(stale.campaign.q002,next.campaign.q002);
 const replay=structuredClone(next);
 replay.campaign.q002.reinforcementCount++;
 replay.campaign.q002.lastReinforcementRound1083=1;
 assert.match(L.validateQ002Round(next,replay),/once-per-round/);
});
