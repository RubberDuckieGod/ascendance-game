'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const W=require('../public/enemy-world-v1074.js');

function fixture({solo=false,core=false,pursuit=0,lastRevealed=true}={}){
 return {phase:'Hero Phase',round:1,activeHero:'Aldric',partyHeroes:solo?['Aldric']:['Aldric','Lyra'],
  hp:12,actions:3,conditions:[],hero:{x:3,y:0},lyra:{hp:7,actions:3,conditions:[],x:3,y:0},
  campaign:{instanceId32537:'briar-pursuit',day:1,activeEvent:'WE016',currentQuest:'Q047',questStatus:{Q047:'Available'},
   c34Quest:{id:'Q047',resolved:false,counters:{pursuit},flags:{},objectives:{}}},
  partyQuestItems:core?['LT177']:[],
  tiles:Object.fromEntries(['L156','L157','L158','L159',...(lastRevealed?['L160']:[])].map((id,x)=>
   [x+',0',{id,name:id,revealed:true,visited:true,edges:{W:x>0,E:true},enemies:[]}]))};
}
function phase(game,round){
 game.round=round;game.phase='Enemy Phase';
 assert.equal(W.phaseEnd(game),true);assert.equal(W.phaseEnd(game),false);
 game.phase='Hero Phase';return W.q047PursuitReceipt(game);
}
function move(game,hero,x,{forced=false}={}){
 const from=W.key(W.pos(game,hero)),to=x+',0',cost=W.moveCost(game,hero,to,{forced});
 if(!cost.allowed)return cost;
 Object.assign(W.pos(game,hero),{x});
 W.heroMoved(game,hero,from,{forced});
 return cost;
}
const tiles=game=>Object.values(game.tiles).filter(tile=>tile.c34Choked&&tile.enemyChoked1074).map(tile=>tile.id);
const waived=game=>game.enemyRules1074.markerReceipts?.heartseedCoreRoute;

test('Q047 runs once at Enemy Phase end, alternates for solo and applies only the 2, 4 and 6 milestones',()=>{
 const game=fixture({solo:true});
 assert.equal(W.phaseEnd(game),true);
 assert.equal(W.q047PursuitReceipt(game),null);
 delete game.enemyRules1074.receipts.phaseEnd;
 for(let round=1;round<=13;round++){
  const result=phase(game,round),pursuit=Math.ceil(round/2);
  assert.equal(result.pursuit,pursuit);
  assert.equal(result.advanced,round%2===1);
  assert.deepEqual(tiles(game),['L156','L157','L158'].slice(0,Math.min(3,Math.floor(pursuit/2))));
 }
});

test('Q047 selects the farthest route behind the leader and waits for the last Hero to leave',()=>{
 const game=fixture({pursuit:1});
 game.lyra.x=0;
 game.tiles['3,1']={id:'L158',name:'Side branch',revealed:true,edges:{N:true},enemies:[]};
 game.tiles['3,0'].edges.S=true;
 const before=structuredClone(game);
 const result=phase(game,1);
 assert.equal(result.tileKey,'0,0');
 assert.deepEqual(tiles(game),[]);
 assert.deepEqual(game.enemyRules1074.q047Pursuit.waiting,{2:{key:'0,0',loc:'L156'}});
 assert.equal(W.q047ValidatePhase(before,game),null);
 assert.equal(move(game,'Lyra',1).cost,0);
 assert.deepEqual(tiles(game),['L156']);
 assert.equal(W.moveCost(game,'Lyra','0,0').cost,1);
});

test('A physically held Heartseed Core waives only the first endpoint charge on a successful voluntary move',()=>{
 const game=fixture({core:true,pursuit:1});
 phase(game,1);phase(game,2);phase(game,3);
 assert.deepEqual(tiles(game),['L156','L157']);
 game.lyra.x=1;
 const preview=W.moveCost(game,'Lyra','0,0');
 assert.equal(preview.cost,1);
 assert.deepEqual(preview.markers.reasons.map(row=>[row.key,row.direction]),[['0,0','enter']]);
 assert.equal(preview.markers.waiver.direction,'leave');
 assert.equal(waived(game),undefined);
 assert.equal(move(game,'Lyra',0,{forced:true}).cost,0);
 assert.equal(waived(game),undefined);
 assert.equal(move(game,'Lyra',1).cost,1);
 const first=waived(game);
 assert.deepEqual(first,{item:'LT177',round:3,hero:'Lyra',from:'0,0',to:'1,0',markerId:'Q047-Pursuit-Choked-2',direction:'leave'});
 assert.deepEqual(game.partyQuestItems,['LT177']);
 const saved=JSON.parse(JSON.stringify(game));
 assert.equal(move(saved,'Lyra',0).cost,2);
 assert.deepEqual(waived(saved),first);
 assert.deepEqual(tiles(saved),['L156','L157']);
});

test('Q047 validates actual phase markers, preserves them over a compatibility snapshot, and ignores old unowned flags',()=>{
 const game=fixture({pursuit:1});
 const prior=structuredClone(game);
 phase(game,1);
 assert.equal(W.q047ValidatePhase(prior,game),null);
 const forged=structuredClone(game);
 forged.enemyRules1074.pieces[0].key='1,0';
 assert.match(W.q047ValidatePhase(prior,forged),/Choked Locations/);
 forged.campaign.c34Quest.counters.pursuit=5;
 forged.tiles['0,0'].c34Choked=false;
 forged.tiles['1,0'].c34Choked=true;
 W.preserve(game,forged);
 assert.deepEqual(tiles(forged),['L156']);
 assert.equal(forged.tiles['1,0'].c34Choked,undefined);
 assert.equal(forged.campaign.c34Quest.counters.pursuit,2);
 const legacy=fixture({pursuit:4,core:true});
 legacy.tiles['2,0'].c34Choked=true;
 assert.equal(W.moveCost(legacy,'Aldric','2,0').cost,0);
 assert.equal(waived(legacy),undefined);
 assert.equal(phase(legacy,1).pursuit,5);
});

test('Pursuit 8 fails only before L160 is actually revealed, even if its revealed guard survives',()=>{
 const closed=fixture({pursuit:7,lastRevealed:false});
 const before=structuredClone(closed),receipt=phase(closed,1);
 assert.equal(receipt.failure,true);
 assert.match(W.q047ValidatePhase(before,closed),/must fail/);
 closed.campaign.history=[{day:1,quest:'Q047',outcome:'Failed',q047Pursuit:receipt}];
 assert.equal(W.q047ValidatePhase(before,closed),null);
 const open=fixture({pursuit:7});
 open.tiles['4,0'].enemies=[{enemyId:'E085',hp:1}];
 const start=structuredClone(open);
 assert.equal(phase(open,1).failure,false);
 assert.equal(W.q047ValidatePhase(start,open),null);
 assert.equal(phase(open,2).pursuit,8);
});
