'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const W=require('../public/enemy-world-v1074.js');
const segment=loc=>({loc,hp:1,max:1,kind:'Lens Segment',label:'Lens Segment'});
function game({solo=false,vault=true}={}){
 const objectives={'L187#0':segment('L187'),...(!solo?{'L187#1':segment('L187')}:{}),'L188#0':segment('L188')};
 const g={round:3,phase:'Hero Phase',activeHero:'Aldric',partyHeroes:solo?['Aldric']:['Aldric','Lyra'],
  hero:{x:0,y:0},hp:7,maxHp:12,actions:3,conditions:[],lyra:{x:0,y:0,hp:2,maxHp:8,actions:3,conditions:[]},
  campaign:{instanceId32537:'q056-lens-audit',activeEvent:'WE019',currentQuest:'Q056',day:2,questStatus:{Q056:'Available'},
   c56Quest:{id:'Q056',resolved:false,counters:{segmentsRestored:0},flags:{revealed:{L187:true}},objectives}},
  tiles:{'0,0':{id:'L187',name:'Broken Lighthouse',revealed:true,edges:{N:true},enemies:[]}}};
 if(vault)g.tiles['0,-1']={id:'L188',name:'Beacon Vault',revealed:true,edges:{S:true},enemies:[]};
 return g;
}
const restore=(g,segmentId,tileKey='0,0',actor='Aldric')=>W.resolveQ056Segment(g,actor,{tileKey,segmentId},{turnHero:actor});

test('Q056 restoration requires the active living Hero, a revealed clear tile and 1 general Action',()=>{
 const g=game();
 assert.match(W.resolveQ056Segment(g,'Aldric',{tileKey:'0,0',segmentId:'L187#0'},{turnHero:'Lyra'}).error,/active living/);
 assert.match(restore(g,'L188#0').error,/current Location/);
 g.tiles['0,0'].enemies=[{enemyId:'E093',hp:1}];
 assert.match(restore(g,'L187#0').error,/Clear this Location/);
 g.tiles['0,0'].enemies[0].hp=0;
 g.attackOnlyActions=3;
 assert.match(restore(g,'L187#0').error,/general Action/);
 assert.equal(g.actions,3);assert.equal(g.campaign.c56Quest.counters.segmentsRestored,0);
 g.attackOnlyActions=2;
 assert.equal(restore(g,'L187#0').cost,1);assert.equal(g.actions,2);
 assert.match(restore(g,'L187#0').error,/already been restored/);assert.equal(g.actions,2);
});

test('Q056 paid Steps remove one marker, heal the restoring Hero and unlock exact victory proof',()=>{
 const g=game();
 g.tiles['0,0'].c56Flood=true;
 W.apply(g,{type:'piece',kind:'Gale',id:'before-lens',key:'0,-1'});
 assert.deepEqual(restore(g,'L187#1'),{cost:1,segmentId:'L187#1',ordinal:1,removedMarker:{kind:'Gale',tileKey:'0,-1'},
  recovered:0,completed:false,patchChanged:true,enemyChanged1074:true});
 assert.equal(g.tiles['0,-1'].c56Gale,undefined);assert.equal(g.tiles['0,0'].c56Flood,true);
 assert.equal(restore(g,'L187#0','0,0','Lyra').recovered,2);
 assert.equal(g.lyra.hp,4);assert.equal(g.hp,7);assert.equal(g.lyra.actions,2);
 g.hero.y=-1;g.actions=1;
 const last=restore(g,'L188#0','0,-1');assert.equal(last.ordinal,3);assert.equal(last.completed,true);assert.equal(g.actions,0);
 assert.deepEqual(W.q056VictoryEvidence(g),{vaultKey:'0,-1',segments:['L187#0','L187#1','L188#0']});
 assert.equal(g.partyQuestItems,undefined);
});

test('Q056 removes one underlying terrain layer and protects the result from stale room snapshots',()=>{
 const g=game();
 g.tiles['0,0'].c56Gale=true;
 W.apply(g,{type:'piece',kind:'Gale',id:'second-gale',key:'0,0'});
 const stale=structuredClone(g);
 restore(g,'L187#0');
 assert.equal(g.tiles['0,0'].c56Gale,true);assert.equal(g.tiles['0,0'].enemyMarkerNative1074.Gale,false);
 assert.equal(W.state(g).pieces.some(piece=>piece.id==='second-gale'),true);
 assert.match(W.q056ValidatePhase(stale,g),/paid Hero Action/);
 W.preserve(g,stale);
 assert.equal(stale.tiles['0,0'].enemyMarkerNative1074.Gale,false);
 assert.equal(stale.campaign.c56Quest.objectives['L187#0'].hp,0);
 assert.equal(W.q056ValidatePhase(g,stale),null);
});

test('Q056 Vault spawns one authored E103 once and preserves the existing legacy guard',()=>{
 const g=game({vault:false});
 assert.deepEqual(W.q056RevealBeaconVault(g,'0,-1'),{changed:false});
 const stale=structuredClone(g);stale.campaign.c56Quest.flags.revealed.L188=true;
 W.preserve(g,stale);assert.equal(stale.campaign.c56Quest.flags.revealed.L188,undefined);
 g.tiles['0,-1']={id:'L188',revealed:true,enemies:[]};
 assert.deepEqual(W.q056RevealBeaconVault(g,'0,-1'),{changed:true,enemyIds:['E103']});
 assert.deepEqual(W.q056RevealBeaconVault(g,'0,-1'),{changed:false});
 assert.deepEqual(g.tiles['0,-1'].enemies.map(W.enemyId),['E103']);
 const old=game();old.campaign.c56Quest.flags.revealed.L188=true;
 old.tiles['0,-1'].enemies=[{enemyId:'E103',hp:4}];
 assert.deepEqual(W.q056RevealBeaconVault(old,'0,-1'),{changed:false});
 assert.equal(old.tiles['0,-1'].enemies[0].hp,4);
});

test('old solo Q056 saves move the second preserved objective to the physical Vault without replaying effects',()=>{
 const g=game({solo:true,vault:false}),quest=g.campaign.c56Quest;
 quest.objectives['L187#0'].hp=0;quest.objectives['L187#1']={loc:'L187',hp:0,max:1,label:'Objective'};
 delete quest.objectives['L188#0'];delete quest.counters.segmentsRestored;
 assert.equal(W.q056NormalizeSegments(g),true);assert.equal(W.q056NormalizeSegments(g),false);
 assert.equal(quest.objectives['L187#1'],undefined);assert.deepEqual(quest.objectives['L188#0'],{...segment('L188'),hp:0});
 assert.equal(quest.counters.segmentsRestored,2);assert.equal(g.hp,7);assert.equal(g.actions,3);
 assert.equal(W.q056VictoryEvidence(g),null);
 g.tiles['0,-1']={id:'L188',revealed:true,enemies:[{enemyId:'E103',hp:1}]};
 assert.equal(W.q056VictoryEvidence(g),null);
 g.tiles['0,-1'].enemies=[];
 assert.deepEqual(W.q056VictoryEvidence(g),{vaultKey:'0,-1',segments:['L187#0','L188#0']});
});
