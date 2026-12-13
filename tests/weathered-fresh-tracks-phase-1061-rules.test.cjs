'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const W=require('../public/enemy-world-v1074.js');
const R=require('../public/location-quest-rules-33627.js');
const B=require('../server/weathered-fresh-tracks-phase-1061.js');
const chiefId='fresh-tracks-chief';
const raiderId='fresh-tracks-raider';

function fixture(){
 const enemy=(id,roomEnemyId3301)=>({...W.C.get(id),enemyId:id,hp:20,max:20,conditions:[],roomEnemyId3301});
 return {round:3,phase:'Hero Phase',partyHeroes:['Aldric','Lyra'],activeHero:'Aldric',hero:{x:-2,y:0},hp:20,actions:0,
  lyra:{x:0,y:0,hp:20,actions:0,conditions:[]},campaign:{currentQuest:'Q005',activeEvent:'WE002',instanceId32537:'fresh-tracks-proof',
   questStatus:{Q005:'Available'}},tiles:{
   '-2,0':{id:'L000',name:'Stonebrook',revealed:true,edges:{},enemies:[]},
   '0,0':{id:'L003',name:'Woodland Clearing',revealed:true,edges:{E:true},enemies:[enemy('E010',chiefId)]},
   '1,0':{id:'L001',name:'Forest Path',terrain:'Forest',revealed:true,edges:{E:true,W:true},enemies:[],
    weatheredMapReveal1061:true,revealResolved:false,visited:false},
   '2,0':{id:'L006',name:'Goblin Lookout',revealed:true,edges:{W:true},enemies:[enemy('E001',raiderId)]},
  }};
}
function push(game){
 game.phase='World Phase';
 const chief=W.find(game,chiefId,false).en;
 W.activationStart(game,chief);
 const hitId=chief.enemyState1074.activationToken+'/1';
 W.S.body(game,'Lyra').hp--;
 W.run(game,chief,'afterDamage',[W.normalHero(game,'Lyra'),1],{attack:{melee:true,range:0}});
 assert.equal(W.key(W.S.position(game,'Lyra')),'1,0');
 const targets=[{id:chiefId,tileKey:'0,0'},{id:raiderId,tileKey:'2,0'}];
 return {hitId,hpBefore:20,hpAfter:19,from:'0,0',to:'1,0',targets};
}

test('SD005 Q005 Crushing Blow asks only the actual entrant and slows the chosen next Enemy in the originating round',()=>{
 const before=fixture(),phase=structuredClone(before),request=push(phase);
 const choice=B.witness(before,chiefId,'Lyra',request);
 assert.ok(choice);
 assert.deepEqual(choice.options.map(option=>option.id),[chiefId,raiderId]);
 assert.equal(B.witness(before,chiefId,'Aldric',request),null);
 assert.equal(B.witness(before,chiefId,'Lyra',{...request,hpAfter:20}),null);
 assert.equal(B.witness(before,chiefId,'Lyra',{...request,to:'2,0'}),null);
 assert.equal(B.witness(before,chiefId,'Lyra',{...request,hitId:request.hitId.replace(/\/1$/,'/5')}),null);
 assert.equal(B.witness(before,chiefId,'Lyra',{...request,targets:request.targets.slice(0,1)}),null);
 assert.equal(B.witness(before,chiefId,'Lyra',{...request,targets:[...request.targets,{id:'invented',tileKey:'2,0'}]}),null);
 assert.match(R.applyPhaseFreshTracks(phase,'1,0','Aldric',raiderId).error,/current Forced Movement/);
 assert.match(R.applyPhaseFreshTracks(phase,'1,0','Lyra',null).error,/Choose a living Enemy/);
 const raider=W.find(phase,raiderId,false).en,chief=W.find(phase,chiefId,false).en;
 const movement=W.context(phase,raider).enemy.move;
 assert.ok(movement>0);
 assert.equal(R.applyPhaseFreshTracks(phase,'1,0','Lyra',raiderId).enemyId,raiderId);
 assert.equal(R.phaseFreshTracksPending(phase,'Lyra','1,0'),false);
 assert.equal(W.context(phase,raider).enemy.move,movement-1);
 assert.equal(chief.locationMovePenalty,undefined);
 assert.equal(phase.tiles['1,0'].visited,false);
 W.activationStart(phase,raider);
 assert.equal(W.context(phase,raider).enemy.move,movement-1);
 W.activationEnd(phase,raider);W.activationEnd(phase,chief);
 phase.round=4;phase.phase='Hero Phase';
 assert.equal(W.context(phase,raider).enemy.move,movement);
 const receipt={...choice.evidence,enemyId:raiderId};
 const records=new Map([['1,0',{receipt}]]);
 assert.match(B.validate(before,structuredClone(phase),records),/keep the approved Fresh Tracks choices/);
 phase[B.field]={'1,0':receipt};
 const stripped=structuredClone(phase);
 delete W.find(stripped,raiderId,false).en.locationMovePenalty;
 assert.match(B.validate(before,stripped,records),/retain the approved same-Round Fresh Tracks/);
 assert.equal(B.validate(before,phase,records),null);
 R.preserve(before,phase,{phaseResult:true});
 B.commit(phase,records);
 assert.equal(phase[B.field],undefined);
 assert.deepEqual(phase.tiles['1,0'].firstReveal33627,{location:'L001',hero:'Lyra',round:3,weatheredMap1061:true});
 assert.equal(phase.tiles['1,0'].visited,false);
 assert.equal(W.context(phase,W.find(phase,raiderId,false).en).enemy.move,movement);
});

test('SD005 Forest Path with no legal connected Enemy resolves without a target or Movement penalty',()=>{
 const before=fixture(),phase=structuredClone(before);
 push(phase);
 phase.tiles['0,0'].enemies=[];phase.tiles['2,0'].enemies=[];
 assert.deepEqual(R.freshTracksTargets(phase,'1,0'),[]);
 assert.deepEqual(R.applyPhaseFreshTracks(phase,'1,0','Lyra',null),{enemyId:null});
 assert.equal(phase.tiles['1,0'].revealResolved,true);
 assert.equal(phase.tiles['1,0'].visited,false);
});
