'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const W=require('../public/enemy-world-v1074.js');
const R=require('../public/location-quest-rules-33627.js');
const B=require('../server/weathered-quiet-respite-phase-1061.js');
const chiefId='quiet-respite-war-chief';

function fixture(conditions=[]){
 return {round:3,phase:'Hero Phase',partyHeroes:['Aldric','Lyra'],activeHero:'Aldric',
  hero:{x:0,y:1},hp:8,maxHp:12,actions:1,lyra:{x:0,y:0,hp:7,maxHp:8,actions:2,conditions},
  campaign:{currentQuest:'Q005',activeEvent:'WE002',questStatus:{Q005:'Available'}},tiles:{
   '0,1':{id:'L006',name:'Goblin Lookout',terrain:'Forest',edges:{N:true},enemies:[]},
   '0,0':{id:'L001',name:'Forest Path',terrain:'Forest',edges:{E:true,W:true,S:true},
    enemies:[{...W.C.get('E010'),enemyId:'E010',roomEnemyId3301:chiefId,conditions:[]}]},
   '-1,0':{id:'L003',name:'Woodland Clearing',terrain:'Forest',edges:{E:true},enc:true,encounterLevel:1,visited:false,
    weatheredMapReveal1061:true,revealResolved:false,enemies:[]},
  }};
}
function force(game){
 game.phase='World Phase';
 const enemy=W.find(game,chiefId,false).en,unit=game.lyra;
 W.activationStart(game,enemy);
 const hitId=enemy.enemyState1074.activationToken+'/1',hpBefore=unit.hp;
 unit.hp--;
 W.run(game,enemy,'afterDamage',[W.normalHero(game,'Lyra'),1],{attack:{melee:true,range:0}});
 assert.equal(W.key(W.S.position(game,'Lyra')),'-1,0');
 return {hitId,hpBefore,hpAfter:unit.hp,from:'0,0',to:'-1,0'};
}
for(const {choice,conditions=[],recover} of [
 {choice:'recover',recover:1},{choice:'decline',recover:0},{choice:'recover',conditions:['Diseased'],recover:0},
])test(`SD005 Q005 Quiet Respite authenticates the lone actual entrant’s ${choice} with ${conditions[0]||'normal recovery'}`,()=>{
 const before=fixture(conditions),game=structuredClone(before),request=force(game);
 const offer=B.witness(before,chiefId,'Lyra',request);
 assert.deepEqual(offer.options.map(option=>option.id),['recover','decline']);
 assert.equal(B.witness(before,chiefId,'Aldric',request),null);
 assert.equal(B.witness(before,chiefId,'Lyra',{...request,hitId:request.hitId.replace(/\/1$/,'/5')}),null);
 assert.equal(B.witness(before,chiefId,'Lyra',{...request,to:'0,1'}),null);
 const allyAlreadyThere=structuredClone(before);allyAlreadyThere.hero={x:-1,y:0};
 assert.equal(B.witness(allyAlreadyThere,chiefId,'Lyra',request),null);
 assert.match(R.applyPhaseQuietRespite(game,'-1,0','Aldric','recover').error,/current forced entry/);
 const outcome=R.applyPhaseQuietRespite(game,'-1,0','Lyra',choice);
 assert.deepEqual(outcome,{hpBefore:6,recovered:recover});
 assert.deepEqual([game.hp,game.lyra.hp,game.lyra.actions],[8,6+recover,2]);
 assert.match(R.applyPhaseQuietRespite(game,'-1,0','Lyra',choice).error,/current forced entry/);
 const receipt={...offer.evidence,choice},plays=new Map([['-1,0',{receipt}]]);
 game[B.field]={'-1,0':{...receipt,...outcome}};
 game.round=4;game.phase='Hero Phase';
 const extra=structuredClone(game);extra[B.field]['-1,0'].recovered=2;
 assert.match(B.validate(before,extra,plays),/approved Quiet Respite recovery/);
 assert.equal(B.validate(before,game,plays),null);
 R.preserve(before,game,{phaseResult:true});B.commit(game,plays);
 assert.deepEqual(game.tiles['-1,0'].firstReveal33627,{location:'L003',hero:'Lyra',round:3,weatheredMap1061:true});
 assert.equal(game.tiles['-1,0'].visited,false);
 assert.equal(game.lyra.hp,6+recover);
 assert.equal(game[B.field],undefined);
});
