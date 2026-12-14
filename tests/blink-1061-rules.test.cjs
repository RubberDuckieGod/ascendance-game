'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const Blink=require('../public/blink-1061.js');
const Wand=require('../public/apprentice-wand-1061.js');
const Barrier=require('../public/arcane-barrier-1061.js');
const W=require('../public/enemy-world-v1074.js');

function setup(weapon='EQ061'){
 const token='blink-encounter',enemy={...structuredClone(W.C.get('E032')),hp:13,enemyId:'E032',encounterToken:token};
 const card={id:'H004-008',uid:'blink-1',name:'Blink',cost:1,speed:'Reaction',traits:'Arcane; Teleportation; Spell'};
 const second={...card,uid:'blink-2'},drawn={id:'H004-001',uid:'deck-arcane-bolt',speed:'Action',cost:1,traits:'Arcane; Spell'};
 const barrier={...card,id:Barrier.cardId,uid:'blink-then-barrier'};
 const body={x:0,y:0,hp:8,maxHp:8,actions:weapon==='EQ061'?0:2,hand:[card,second,barrier],deck:[drawn],discard:[]};
 const g={round:3,phase:'Hero Phase',campaign:{currentQuest:'Q012'},partyHeroes:['Vaelis'],activeEncounter320:{id:'EN001',token},
  equipped:{Vaelis:{Weapon:weapon}},heroRuntimeStates:{Vaelis:body},tiles:{
   '0,0':{id:'L001',name:'Road',revealed:true,edges:{E:1},enemies:[enemy]},
   '1,0':{id:'L068',name:"Scholar's Row",revealed:true,traits:['Urban','Academic','Arcane'],arcaneUntilRound:3,edges:{W:1},enemies:[]}}};
 const play=(card,tileKey)=>Blink.play(g,{cardUid:card.uid,tileKey},{move(move){
  [body.x,body.y]=move.tileKey.split(',').map(Number);body.actions-=move.moveCost;return true;
 },draw(){if(body.deck.length)body.hand.push(body.deck.shift());}});
 return {g,body,card,second,barrier,drawn,enemy,token,play};
}

test('Blink uses Arcane Focus once, draws the top card at Scholar’s Row, and resets on a new Encounter',()=>{
 const {g,body,card,second,barrier,drawn,enemy,token,play}=setup();
 const cast=play(card,'1,0');
 assert.deepEqual(cast,{cardUid:card.uid,from:'0,0',tileKey:'1,0',cost:0,moveCost:0,arcane:true,staffEncounter:token});
 assert.deepEqual(body.hand,[second,barrier,drawn]);
 assert.deepEqual(body.discard,[card]);assert.equal(body.actions,0);
 assert.equal(Blink.offer(g,second.uid),null);
 assert.equal(Barrier.offer(g,'Vaelis',barrier.uid),null);
 body.actions=1;
 assert.equal(Blink.offer(g,second.uid).cost,1);
 body.actions=0;g.activeEncounter320.token=enemy.encounterToken='blink-next-encounter';
 assert.equal(Blink.offer(g,second.uid).cost,0);
});

test('Blink preserves the first Spell receipt on the Apprentice’s Wand',()=>{
 const {g,body,card,second,play}=setup('EQ069');
 assert.equal(play(card,'1,0').cost,1);
 assert.equal(play(second,'0,0').cost,1);
 assert.deepEqual(g.enemyRules1074[Wand.field].Vaelis,{cardId:card.id,cardUid:card.uid,round:3});
 assert.equal(body.actions,0);
 assert.deepEqual(body.discard,[card,second]);
});

test('The room projects the approved Blink destination and charges a second Enemy Attack the normal cost',()=>{
 const Room=require('../server/blink-1061.js');
 const {g,body,card,second,enemy,token}=setup();
 Object.assign(enemy,{enemyUid1074:'blink-king',roomEnemyId3301:'blink-king',enemyState1074:{}});
 const thugs={...structuredClone(W.C.get('E034')),hp:8,enemyId:'E034',encounterToken:token,
  enemyUid1074:'blink-thug',roomEnemyId3301:'blink-thug',enemyState1074:{}};
 g.tiles['1,0'].enemies.push(thugs);
 const first=Room.offer(g,{cardUid:card.uid,from:'0,0',enemyKey:'0,0',enemyId:enemy.roomEnemyId3301,
  hitId:`${W.phaseToken(g)}:${enemy.enemyUid1074}:1/1`});
 assert.equal(first.cost,0);
 const {options:[destination],...focus}=first;
 const prior=[{...focus,...destination}],request={cardUid:second.uid,from:'1,0',enemyKey:'1,0',enemyId:thugs.roomEnemyId3301,
  hitId:`${W.phaseToken(g)}:${thugs.enemyUid1074}:1/1`};
 assert.equal(Room.offer(g,request,{prior}),null);
 body.actions=1;
 assert.equal(Room.offer(g,{...request,from:'0,0'},{prior}),null);
 assert.equal(Room.offer(g,request,{prior}).cost,1);
 assert.equal(body.x,0);
 assert.deepEqual(body.discard,[]);
});

test('Blink keeps the physical card on a blocked connection, prohibited Move or declined destination',()=>{
 const {g,body,card,token}=setup();
 for(const patch of [{revealed:false},{sealed:true},{gateLocked:true},{edges:{W:{open:false}}}]){
  const lane='1,0',original=g.tiles[lane];g.tiles[lane]={...original,...patch};
  assert.equal(Blink.offer(g,card.uid),null);
  g.tiles[lane]=original;
 }
 for(const condition of ['Rooted','Frozen','Restrained','Stunned','Knocked Down']){
  body.conditions=[condition];assert.equal(Blink.offer(g,card.uid),null);
 }
 body.conditions=[];g.blockedConnections={'1,0>0,0':true};
 assert.equal(Blink.offer(g,card.uid),null);
 delete g.blockedConnections;
 const snapshot=structuredClone(body);
 assert.equal(Blink.play(g,{cardUid:card.uid,tileKey:'1,0'},{move:()=>false}),null);
 assert.deepEqual(body,snapshot);
 assert.equal(Blink.offer(g,card.uid).staffEncounter,token);
});

test('H004-008 direct Blink spends the exact card but leaves a ranged Attack valid at a non-Arcane destination',()=>{
 const Room=require('../server/blink-1061.js');
 const {g,body,card,second,barrier,drawn,play}=setup('EQ069');
 const enemy={...structuredClone(W.C.get('E034')),enemyId:'E034',
  enemyUid1074:'real-thug',roomEnemyId3301:'real-thug',enemyState1074:{}};
 Object.assign(g.campaign,{currentQuest:'Q013'});
 g.tiles['0,0'].enemies=[enemy];
 g.tiles['1,0']={id:'L053',name:'Waystone Crossing',revealed:true,edges:{W:1,E:1},enemies:[]};
 g.tiles['2,0']={id:'L052',name:"King's Road",revealed:true,edges:{W:1,E:1,N:1},enemies:[]};
 body.x=1;
 const quote=Room.offer(g,{cardUid:card.uid,from:'1,0',enemyKey:'0,0',enemyId:enemy.roomEnemyId3301,
  hitId:`${W.phaseToken(g)}:${enemy.enemyUid1074}:1/1`});
 assert.equal(quote.cost,1);
 const destination=quote.options.find(row=>row.tileKey==='2,0');
 assert.deepEqual(destination,{tileKey:'2,0',moveCost:0,arcane:false,endsAttack:false});
 assert.deepEqual(play(card,'2,0'),{cardUid:card.uid,from:'1,0',tileKey:'2,0',cost:1,moveCost:0,arcane:false});
 assert.deepEqual([body.x,body.actions,body.hand,body.deck,body.discard],[2,1,[second,barrier],[drawn],[card]]);
});
