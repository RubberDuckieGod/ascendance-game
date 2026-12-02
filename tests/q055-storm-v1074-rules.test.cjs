'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const W=require('../public/enemy-world-v1074.js');

const tile=(id,terrain,edges)=>({id,name:id,terrain,edges,revealed:true,enemies:[]});
function fixture({round=1,storm=0,solo=true,revealed=false}={}){
 const g={round,phase:'World Phase',activeHero:'Aldric',partyHeroes:solo?['Aldric']:['Aldric','Lyra'],
  hero:{x:0,y:0},hp:14,actions:3,conditions:[],lyra:{x:0,y:0,hp:10,actions:0,conditions:[]},
  campaign:{instanceId32537:'q055-storm-audit',activeEvent:'WE019',currentQuest:'Q055',day:2,questStatus:{Q055:'Available'},
   c56Quest:{id:'Q055',resolved:false,counters:{storm},flags:{},objectives:{}}},
  tiles:{
   '0,0':tile('L179','Coast',{W:true,S:true}),'-1,0':tile('L185','Ruins',{E:true,W:true}),
   '-2,0':tile('L181','Ruins',{E:true,W:true}),'-3,0':tile('L180','Sea',{E:true,W:{blocked:true}}),
   '-4,0':tile('L188','Sea',{E:true}),
   '0,1':tile('L187','Ruins',{N:true,S:true}),'0,2':tile('L182','Ruins',{N:true,E:true}),
   '1,2':tile('L183','Ruins',{W:true,N:true,E:true}),'1,1':tile('L184','Sea',{S:true}),
   '2,2':tile('L186','Storm',{W:true,E:true}),'3,2':{...tile('L190','Sea',{W:true}),faceDown:true},
  }};
 if(revealed)g.tiles['-4,0']=tile('L189','Ruins',{E:true});
 return g;
}
function complete(g){W.phaseEnd(g);return W.q055EndEnemyPhase(g);}
function ordinaryPhase(g,round){g.round=round;g.phase='World Phase';return complete(g);}

test('solo Q055 advances on rounds 1, 3 and 5, ignores duplicate and non-Enemy callbacks, and resumes old Storm 1',()=>{
 const game=fixture();assert.deepEqual(W.q055EndEnemyPhase(game),{applied:false});
 assert.equal(complete(game).storm,1);assert.deepEqual(complete(game),{applied:false});
 assert.deepEqual(ordinaryPhase(game,2),{applied:true,round:2,beforeStorm:1,storm:1,advanced:false,markedKey:null,chainworksRevealed:false,failure:false});
 assert.equal(ordinaryPhase(game,3).storm,2);assert.equal(ordinaryPhase(game,4).storm,2);assert.equal(ordinaryPhase(game,5).storm,3);
 const legacy=fixture({round:4,storm:1});assert.equal(complete(legacy).storm,1);assert.equal(ordinaryPhase(legacy,5).storm,2);
 legacy.phase='Hero Phase';legacy.round=7;assert.deepEqual(W.q055EndEnemyPhase(legacy),{applied:false});
});

test('party Storm thresholds select the farthest exposed reachable terrain with a stable tie and charge only when leaving',()=>{
 const game=fixture({round:2,storm:1,solo:false});
 const result=complete(game);assert.equal(result.markedKey,'1,1');assert.equal(game.tiles['1,1'].c56Gale,true);
 assert.equal(game.tiles['1,1'].enemyGale1074,true);assert.equal(game.tiles['-4,0'].c56Gale,undefined);assert.equal(game.tiles['3,2'].c56Gale,undefined);
 assert.equal(ordinaryPhase(game,3).markedKey,null);assert.equal(ordinaryPhase(game,4).markedKey,'1,1');
 assert.equal(ordinaryPhase(game,5).markedKey,null);assert.equal(ordinaryPhase(game,6).markedKey,'1,1');
 assert.equal(W.state(game).pieces.filter(piece=>piece.kind==='Gale').length,3);
 game.hero={x:1,y:1};assert.equal(W.moveCost(game,'Aldric','1,2').cost,1);assert.equal(W.moveCost(game,'Aldric','1,2',{forced:true}).cost,0);
 game.hero={x:1,y:2};assert.equal(W.moveCost(game,'Aldric','1,1').cost,0);
});

test('Q055 Storm 8 fails before actual L189 revelation and stops at 8 while already revealed',()=>{
 const closed=fixture({round:8,storm:7,solo:false});closed.campaign.c56Quest.flags.revealed={L189:true};
 assert.equal(complete(closed).failure,true);
 const open=fixture({round:8,storm:7,solo:false,revealed:true});
 assert.deepEqual(complete(open),{applied:true,round:8,beforeStorm:7,storm:8,advanced:true,markedKey:null,chainworksRevealed:true,failure:false});
 const later=ordinaryPhase(open,9);assert.equal(later.storm,8);assert.equal(later.failure,false);assert.equal(later.advanced,false);
});

test('server-phase verification and ordinary save preservation reject altered Storm and Gale state',()=>{
 const before=fixture({round:2,storm:1,solo:false});before.phase='Hero Phase';
 const after=structuredClone(before);ordinaryPhase(after,2);after.round=3;after.phase='Hero Phase';
 assert.equal(W.q055ValidateStormPhase(before,after),null);
 const receipt=W.q055StormReceipt(after);assert.equal(receipt.markedKey,'1,1');
 const fabricated=structuredClone(after);fabricated.enemyRules1074.pieces[0].key='-3,0';
 assert.match(W.q055ValidateStormPhase(before,fabricated),/Gale/);
 fabricated.campaign.c56Quest.counters.storm=7;assert.match(W.q055ValidateStormPhase(before,fabricated),/Storm/);
 delete fabricated.campaign.c56Quest.flags.q055StormPhase;delete fabricated.tiles['1,1'].c56Gale;delete fabricated.tiles['1,1'].enemyGale1074;
 W.preserve(after,fabricated);assert.deepEqual(W.q055StormReceipt(fabricated),receipt);assert.equal(fabricated.campaign.c56Quest.counters.storm,2);
 fabricated.hero={x:1,y:1};assert.equal(W.moveCost(fabricated,'Aldric','1,2').cost,1);
});

test('Q055 failure evidence lives beyond a terminal reset and must match the real Storm threshold',()=>{
 const before=fixture({round:8,storm:7,solo:false});before.phase='Hero Phase';
 const worker=structuredClone(before);ordinaryPhase(worker,8);
 const terminal=fixture({round:1,solo:false});terminal.phase='Hero Phase';terminal.campaign.downtime=true;
 terminal.campaign.history=[{quest:'Q055',day:2,outcome:'Failed',q055Storm:W.q055StormReceipt(worker)}];
 assert.equal(W.q055ValidateStormPhase(before,terminal),null);
 terminal.campaign.history[0].q055Storm.storm=7;assert.match(W.q055ValidateStormPhase(before,terminal),/evidence/);
 delete terminal.campaign.history[0].q055Storm;assert.match(W.q055ValidateStormPhase(before,terminal),/must fail/);
 terminal.hp=0;assert.match(W.q055ValidateStormPhase(before,terminal),/must fail/);
 terminal.lyra.hp=0;assert.equal(W.q055ValidateStormPhase(before,terminal),null);
});
