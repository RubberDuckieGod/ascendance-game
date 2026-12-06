'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),vm=require('node:vm');
const L=require('../public/location-quest-rules-33627.js'),W=require('../public/enemy-world-v1074.js');

const campaign=fs.readFileSync(require.resolve('../public/campaign56-3350.js'),'utf8');
const line=campaign.split('\n').find(row=>row.startsWith('const C56_LOCATIONS='));
const authored=Object.fromEntries(JSON.parse(line.slice(line.indexOf('=')+1,-1)).map(tile=>[tile.id,tile]));
const tile=id=>({...structuredClone(authored[id]),enemies:[]});
function fixture(sigil=false){
 const flags={revealed:{L194:true},q059RouteNeed:sigil?2:3,gated:{L197:{...tile('L197'),c56GateNeed:sigil?2:3},L198:{...tile('L198'),c56GateNeed:1}}};
 const g={phase:'Hero Phase',round:2,hero:{x:0,y:0},hp:12,actions:3,activeHero:'Aldric',partyHeroes:['Aldric','Lyra'],partyQuestItems:sigil?['LT183']:[],
  lyra:{x:0,y:0,hp:8,actions:3},tiles:{'0,0':tile('L194')},pool:[tile('L195'),tile('L196')],
  campaign:{activeEvent:'WE020',currentQuest:'Q059',day:2,instanceId32537:'shattered-deep',questStatus:{Q059:'Available'},c56Quest:{id:'Q059',resolved:false,counters:{descent:2},flags}}};
 return {g,flags};
}
function place(g,id,x,y){
 const index=g.pool.findIndex(candidate=>candidate.id===id);
 const location=index===-1?tile(id):g.pool.splice(index,1)[0];
 g.tiles[`${x},${y}`]=location;
 return location;
}
function browserLegal(g){
 const html=fs.readFileSync(require.resolve('../public/index.html'),'utf8');
 const ctx={g,window:{ascLocationQuestRules33627:L},DIR:['N','E','S','W'],V:{N:[0,-1],E:[1,0],S:[0,1],W:[-1,0]},OP:{N:'S',E:'W',S:'N',W:'E'},
  key:(x,y)=>`${x},${y}`,activePos:()=>g.hero};
 vm.createContext(ctx);vm.runInContext(html.slice(html.indexOf('function rot(e,n)'),html.indexOf('function terms(t)')),ctx);
 return ctx.legal;
}

test('Q059 counts distinct face-up route cards including the start and releases the exact L197 once',()=>{
 const {g,flags}=fixture(),held=flags.gated.L197;
 place(g,'L195',0,-1);place(g,'L195',0,1);
 assert.deepEqual(L.releaseQ059Deepheart(g),{changed:false,released:false,routeIds:['L194','L195'],needed:3});
 delete g.tiles['0,1'];
 const palace=place(g,'L196',1,0);palace.faceDown=true;
 assert.equal(L.releaseQ059Deepheart(g).changed,false);
 palace.faceDown=false;
 assert.deepEqual(L.releaseQ059Deepheart(g),{changed:true,released:true,routeIds:['L194','L195','L196'],needed:3});
 assert.equal(g.pool[0],held);assert.equal(g.pool[0].c56GateNeed,undefined);assert.equal(flags.gated.L197,undefined);
 assert.equal(L.releaseQ059Deepheart(g).changed,false);assert.deepEqual(g.pool.map(t=>t.id),['L197']);
 assert.equal(flags.gated.L198.id,'L198');
 g.pool=[];flags.gated.L197={...tile('L197'),c56GateNeed:3};
 assert.equal(L.releaseQ059Deepheart(g).changed,false);assert.deepEqual(g.pool,[]);
});

for(const hasPennant of [true,false])test(`Q059 resolves the actual Deepheart placement ${hasPennant?'with':'without'} the Ghost Fleet Pennant`,()=>{
 const {g,flags}=fixture();
 g.partyQuestItems=hasPennant?['LT181']:[];
 g.campaign.c5GhostFleetReleased=true;
 W.apply(g,{type:'spawn',sourceId:'WE019',sourceUid:'WE019:Chainwarden',enemyId:'E103',key:'0,0'});
 assert.deepEqual(g.tiles['0,0'].enemies.map(W.enemyId),['E103']);
 g.campaign.c56Quest.counters.descent=1;
 g.phase='Enemy Phase';W.phaseEnd(g);
 assert.equal(W.q059EndEnemyPhase(g).descent,2);
 g.phase='Hero Phase';
 assert.equal(flags.ghostCancelUsed,undefined);
 place(g,'L195',0,-1);
 assert.equal(L.releaseQ059Deepheart(g).released,false);
 place(g,'L196',1,0);
 assert.equal(L.releaseQ059Deepheart(g).released,true);
 assert.equal(flags.ghostCancelUsed,undefined);
 const gate=g.pool.find(location=>location.id==='L197');
 const choice=browserLegal(g)(gate).find(row=>row.dir==='S');
 assert.ok(choice);
 assert.equal(L.q059RoutePlacementIssue(g,'Aldric',gate,choice.x,choice.y,choice.edges),'');
 gate.edges=choice.edges;place(g,'L197',choice.x,choice.y);
 const tileKey=`${choice.x},${choice.y}`,expected=hasPennant?['E103']:['E104','E103'];
 const outcome=W.q059RevealDeepheart(g,tileKey);
 assert.deepEqual(outcome.enemyIds,expected);
 assert.equal(outcome.ghostFleetCancelled,hasPennant);
 assert.equal(flags.ghostCancelUsed===true,hasPennant);
 assert.deepEqual(g.tiles['0,0'].enemies.map(W.enemyId),['E103']);
 const saved=JSON.parse(JSON.stringify(g));
 assert.deepEqual(saved.partyQuestItems,hasPennant?['LT181']:[]);
 assert.equal(W.q059RevealDeepheart(saved,tileKey).changed,false);
 assert.deepEqual(saved.tiles[tileKey].enemies.map(W.enemyId),expected);
});

test('Q059 earned and legacy LT183 open Deepheart after two route tiles without changing ordinary terrain',()=>{
 const {g,flags}=fixture(true),legal=browserLegal(g),gate=tile('L197');
 assert.equal(legal(gate).length,0);
 place(g,'L195',0,-1);
 assert.equal(L.releaseQ059Deepheart(g).needed,2);
 assert.ok(legal(gate).some(p=>p.dir==='E'));
 assert.equal(legal(gate,{x:0,y:-1}).length,0);
 const connected=legal(gate).find(p=>p.dir==='E');
 assert.equal(L.q059RoutePlacementIssue(g,'Aldric',gate,connected.x,connected.y,connected.edges),'');
 g.tiles['0,0'].edges.E={open:true,fractured:true};
 assert.match(L.q059RoutePlacementIssue(g,'Aldric',gate,connected.x,connected.y,connected.edges),/required revealed route/);
 delete flags.q059RouteNeed;
 assert.equal(L.q059RouteNeed(g),2);
});

test('Q059 legacy open-pile L198 is re-reserved once, preserving every other card and respecting an existing draw',()=>{
 const {g,flags}=fixture(),heart=flags.gated.L198;
 delete flags.gated.L198;delete heart.c56GateNeed;
 g.pool.splice(1,0,heart);
 assert.equal(L.reconcileQ059Gates(g,{legacyPending:{pLoc:heart}}).changed,false);
 assert.equal(L.q059LocationAvailable(g,heart),false);
 assert.deepEqual(L.reconcileQ059Gates(g),{changed:true});
 assert.deepEqual(g.pool.map(t=>t.id),['L195','L196']);assert.equal(flags.gated.L198,heart);
 assert.equal(heart.c56GateNeed,1);
 assert.equal(L.reconcileQ059Gates(g).changed,false);
});

test('Q059 keeps Heart reserved until all authored Deepheart guards actually fall, including a guard moved off site',()=>{
 const {g,flags}=fixture(),heart=flags.gated.L198;
 place(g,'L195',0,-1);place(g,'L196',1,0);L.releaseQ059Deepheart(g);
 const gate=place(g,'L197',0,1);
 const roster=W.q059RevealDeepheart(g,'0,1');assert.deepEqual(roster.enemyIds,['E104','E103']);
 const [near,moved]=gate.enemies;gate.enemies.pop();g.tiles['1,0'].enemies.push(moved);
 W.damageEnemy(g,near,near.hp,{isAttack:true,attackerId:'Aldric'});gate.enemies=[];
 assert.equal(L.releaseQ059LeviathanHeart(g).changed,false);
 W.damageEnemy(g,moved,moved.hp,{isAttack:true,attackerId:'Lyra'});
 assert.equal(W.q059DeepheartClear(g).tileKey,'0,1');
 assert.deepEqual(L.releaseQ059LeviathanHeart(g),{changed:true,released:true});
 assert.equal(g.pool[0],heart);assert.deepEqual(flags.q059LeviathanHeartReleased33627,{round:2,deepheartTileKey:'0,1'});
 g.hero.y=1;
 const options=browserLegal(g)(heart);
 assert.ok(options.length);assert.equal(L.q059RoutePlacementIssue(g,'Aldric',heart,options[0].x,options[0].y,options[0].edges),'');
 assert.equal(L.releaseQ059LeviathanHeart(g).changed,false);
});

test('Q059 preserves exact gate ownership and Sigil threshold across stale room snapshots',()=>{
 const {g,flags}=fixture(true),stale=structuredClone(g),old=stale.campaign.c56Quest.flags;
 delete old.gated.L197;old.q059RouteNeed=3;old.q059LeviathanHeartReleased33627={round:1,deepheartTileKey:'0,1'};
 L.preserveQ059Gates(g,stale);
 assert.equal(old.q059RouteNeed,2);assert.deepEqual(old.gated,flags.gated);assert.equal(old.q059LeviathanHeartReleased33627,undefined);
 place(g,'L195',0,-1);L.releaseQ059Deepheart(g);L.preserveQ059Gates(g,stale);
 assert.equal(old.gated.L197,undefined);assert.deepEqual(old.q059DeepheartReleased33627,flags.q059DeepheartReleased33627);
});
