'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),vm=require('node:vm');
const L=require('../public/location-quest-rules-33627.js'),H=require('../public/healing-summons-rules-33627.js');

const campaign=fs.readFileSync(require.resolve('../public/campaign56-3350.js'),'utf8');
const line=campaign.split('\n').find(row=>row.startsWith('const C56_LOCATIONS='));
const authored=Object.fromEntries(JSON.parse(line.slice(line.indexOf('=')+1,-1)).map(t=>[t.id,t]));
const tile=id=>({...structuredClone(authored[id]),enemies:[]});
function fixture(tide=6){
 return {phase:'Hero Phase',round:1,hero:{x:0,y:0},hp:12,actions:3,activeHero:'Aldric',partyHeroes:['Aldric','Lyra'],
  lyra:{x:0,y:0,hp:8,actions:3},partyQuestItems:[],tiles:{'0,0':tile('L198')},pool:[tile('L196'),tile('L197')],
  campaign:{activeEvent:'WE020',currentQuest:'Q060',day:4,instanceId32537:'shattered-deep',questAttempt:1,c5Doomtide:tide}};
}
function browser(g){
 const html=fs.readFileSync(require.resolve('../public/index.html'),'utf8');
 const ctx={g,window:{ascLocationQuestRules33627:L},DIR:['N','E','S','W'],V:{N:[0,-1],E:[1,0],S:[0,1],W:[-1,0]},OP:{N:'S',E:'W',S:'N',W:'E'},
  key:(x,y)=>`${x},${y}`,activePos:()=>g.hero};
 vm.createContext(ctx);vm.runInContext(html.slice(html.indexOf('function rot(e,n)'),html.indexOf('function terms(t)')),ctx);
 return ctx;
}

test('Q060 can Explore the Gate from the Heart and then the Palace using real card rotations in both clients and rooms',()=>{
 const g=fixture(),{legal,displayedRequiredConnection}=browser(g),[palace,gate]=g.pool;
 assert.equal(gate.required,'Q059 gate condition');
 assert.equal(displayedRequiredConnection(gate),'Leviathan Heart');
 assert.equal(legal(palace).length,0);
 const first=legal(gate).find(choice=>choice.dir==='N');
 assert.ok(first);
 assert.equal(L.q060RoutePlacementIssue(g,'Aldric',gate,first.x,first.y,first.edges),'');
 assert.match(L.q060RoutePlacementIssue(g,'Aldric',gate,first.x,first.y,{N:1,E:1,S:1,W:1}),/authored open edge/);
 g.tiles['0,0'].edges.N={open:true,fractured:true};
 assert.ok(!legal(gate).some(choice=>choice.dir==='N'));
 assert.match(L.q060RoutePlacementIssue(g,'Aldric',gate,first.x,first.y,first.edges),/required revealed route/);
 g.tiles['0,0'].edges.N=1;
 g.tiles['0,-1']={...gate,edges:first.edges};g.hero.y=-1;
 const next=legal(palace)[0];
 assert.ok(next);
 assert.equal(L.q060RoutePlacementIssue(g,'Aldric',palace,next.x,next.y,next.edges),'');
 g.hero.y=0;
 assert.match(L.q060RoutePlacementIssue(g,'Aldric',palace,next.x,next.y,next.edges),/legal connection/);
 for(const id of ['L196','L197','L198']){
  assert.equal(tile(id).enc,false);
  assert.equal(L.q060SuppressesEncounter(g,tile(id)),true);
 }
 g.campaign.currentQuest='Q059';
 assert.equal(displayedRequiredConnection(gate),'Q059 gate condition');
 assert.equal(L.q060RequiredConnection(g,gate,0,-1,first.edges),null);
 assert.equal(L.q060SuppressesEncounter(g,gate),false);
});

test('Q060 Tempest Pressure requires an actual revealed Coast or Sea entry at Doomtide 6–7',()=>{
 const g=fixture(),failRandom=()=>assert.fail('Ineligible entry should not roll');
 const [palace,gate]=g.pool;g.tiles['1,0']=palace;g.tiles['-1,0']=gate;
 for(const [x,id] of [[0,'L198'],[1,'L196'],[-1,'L197']]){
  g.hero.x=x;
  assert.equal(g.tiles[`${x},0`].id,id);
  assert.equal(H.q060TempestEntry(g,'Aldric',`${x},0`,{random:failRandom}),null);
 }
 g.tiles['2,0']=tile('L194');g.hero.x=2;
 assert.equal(H.q060TempestEntry(g,'Lyra','2,0',{random:failRandom}),null);
 for(const tide of [2,5,8]){
  g.campaign.c5Doomtide=tide;
  assert.equal(H.q060TempestEntry(g,'Aldric','2,0',{random:failRandom}),null);
 }
 g.campaign.c5Doomtide=7;
 g.tiles['2,0'].faceDown=true;
 assert.equal(H.q060TempestEntry(g,'Aldric','2,0',{random:failRandom}),null);
 g.tiles['2,0'].faceDown=false;
 assert.deepEqual(H.q060TempestEntry(g,'Aldric','2,0',{random:()=>1/6}),{round:1,die:2,damage:1});
 assert.equal(g.hp,11);
 assert.equal(H.q060TempestEntry(g,'Aldric','2,0',{random:failRandom}),null);
});

test('Q060 Beacon Lens spends one eligible roll for the party, retains that receipt on rejoin and refreshes next Round',()=>{
 const g=fixture(),failRandom=()=>assert.fail('Beacon Lens or existing receipt should skip the roll');
 g.partyQuestItems=[{id:'LT182'}];g.tiles['1,0']=tile('L194');g.hero.x=1;g.lyra.x=1;
 assert.deepEqual(H.q060TempestEntry(g,'Aldric','1,0',{random:failRandom}),{round:1,suppressed:true,damage:0});
 const stale=structuredClone(g);
 delete stale.campaign.parity3360;
 H.preserveCanonical(g,stale);
 assert.equal(H.q060TempestEntry(stale,'Aldric','1,0',{random:failRandom}),null);
 H.entryPassives(stale,['Lyra'],'1,0',{}, {random:()=>0},'Aldric');
 assert.equal(stale.lyra.hp,7);
 assert.equal(H.q060TempestEntry(stale,'Lyra','1,0',{random:failRandom}),null);
 stale.round=2;stale.lyra.conditions=['Guarded'];
 assert.deepEqual(H.q060TempestEntry(stale,'Aldric','1,0',{random:failRandom}),{round:2,suppressed:true,damage:0});
 assert.deepEqual(H.q060TempestEntry(stale,'Lyra','1,0',{random:()=>0}),{round:2,die:1,damage:0});
 assert.equal(stale.lyra.hp,7);
 stale.campaign.questAttempt=2;stale.round=1;
 assert.deepEqual(H.q060TempestEntry(stale,'Lyra','1,0',{random:failRandom}),{round:1,suppressed:true,damage:0});
});

test('Q060 protects canonical Tempest receipts from ordinary snapshots and adopts a phase worker entry',()=>{
 const g=fixture(),worker=structuredClone(g),die=()=>0;
 g.tiles['1,0']=tile('L194');g.hero.x=1;worker.tiles['1,0']=tile('L194');worker.hero.x=1;
 assert.ok(H.q060TempestEntry(worker,'Aldric','1,0',{random:die}));
 const ordinary=structuredClone(worker);
 H.preserveCanonical(g,ordinary);
 assert.ok(H.q060TempestEntry(ordinary,'Aldric','1,0',{random:die}));
 H.preserveCanonical(g,worker,{phaseResult:true});
 assert.equal(H.q060TempestEntry(worker,'Aldric','1,0',{random:die}),null);
});
