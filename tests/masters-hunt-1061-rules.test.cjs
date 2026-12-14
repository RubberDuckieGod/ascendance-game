'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const W=require('../public/enemy-world-v1074.js'),Hunt=require('../public/masters-hunt-rules-1061.js');
const hunt={id:'H005-019',uid:'hunt',category:'Signature',speed:'Action',range:'Within 3 Connections'};
const shot={id:'H005-001',uid:'shot',category:'Attack',speed:'Action',range:'Within 3 Connections'};
const support={id:'H005-012',uid:'support',category:'Support',speed:'Action'};
function fixture({hp=1,marked=true,blocked=false}={}){
 const quarry={...W.C.get('E001'),hp,max:hp,armor:99,roomEnemyId3301:'quarry',conditions:marked?['Marked']:[],markedUntilRound:1};
 const other={...W.C.get('E001'),hp:40,max:40,roomEnemyId3301:'other',conditions:['Marked'],markedUntilRound:1};
 const tile=edges=>({id:'L001',name:'Hunt arena',revealed:true,enemies:[],edges});
 const g={phase:'Hero Phase',round:1,activeHero:'Rowan',roomAuthority3300:{turnHero:'Rowan'},partyHeroes:['Rowan','Aldric'],
  hp:12,hero:{x:0,y:0},heroRuntimeStates:{Rowan:{x:0,y:0,hp:9,actions:3,conditions:[],hand:[{...hunt},{...shot},{...support}],deck:[],discard:[]}},
  campaign:{currentQuest:'Q003',instanceId32537:'hunt-proof'},levels:{Rowan:1},xp:{Rowan:0},equipped:{Rowan:{Weapon:'EQ045',Accessory:[]}},
  tiles:{'0,0':tile({E:true}),'1,0':tile({W:true,E:true}),'2,0':tile({W:true,E:blocked?{blocked:true}:true}),'3,0':tile({W:true})}};
 g.tiles['3,0'].enemies.push(quarry);g.tiles['1,0'].enemies.push(other);
 const claim={originalUid:'hunt',selectedEnemyId:'quarry',followUid:'shot'};
 const event=(card,enemyId)=>({enemyId,attack:{attackerId:'Rowan',isAttack:true,equipmentCard1061:card.id,mastersHunt1061:card.uid}});
 return {g,quarry,other,claim,events:[event(hunt,'quarry'),event(shot,'other')]};
}
test('Master’s Hunt proves the selected Marked Enemy and exact cards before any Action or damage is committed',()=>{
 for(const change of [
  ({claim})=>{claim.originalUid='wrong';},
  ({claim})=>{claim.followUid='support';},
  ({claim})=>{claim.selectedEnemyId='different';},
  ({events})=>{events[0].attack.mastersHunt1061='forged';},
  ({events})=>{events[0].kind='statusApplication';},
  ({events})=>{events[1].attack.grant={cardId:'wrong'};},
  ({events})=>{events.push({enemyId:'other',attack:{isAttack:true,attackerId:'Rowan'}});},
  ({g})=>{g.heroRuntimeStates.Rowan.actions=1;},
  ({g})=>{g.heroRuntimeStates.Rowan.attackOnlyActions=2;},
 ]){
  const lane=fixture();change(lane);
  const {g,claim,events}=lane, before=structuredClone(g.heroRuntimeStates.Rowan);
  assert.ok(Hunt.begin(g,'Rowan',claim,events).error);
  assert.deepEqual(g.heroRuntimeStates.Rowan,before);
 }
 for(const config of [{marked:false},{blocked:true}]){
  const {g,claim,events}=fixture(config);
  assert.ok(Hunt.begin(g,'Rowan',claim,events).error);
 }
});
test('Master’s Hunt validates its Armor-ignoring +3 Attack and waits for the actual selected defeat before waiving one card',()=>{
 const {g,claim,events,quarry,other}=fixture();
 const plan=Hunt.begin(g,'Rowan',claim,events);
 assert.equal(plan.paid,2);
 assert.ok(Hunt.begin(g,'Aldric',claim,events).error);
 const q={enemy:quarry,tileKey:'3,0'},follow={enemy:other,tileKey:'1,0'};
 const value=Hunt.damage(g,quarry);
 assert.ok(value>3&&value<99);
 assert.ok(Hunt.hit(g,plan,1,follow,events[1].attack,2).error);
 assert.ok(Hunt.hit(structuredClone(g),plan,0,{enemy:quarry,tileKey:'3,0'},events[0].attack,999).error);
 assert.deepEqual(Hunt.hit(g,plan,0,q,events[0].attack,value),{});
 const primary=W.damageEnemy(g,quarry,value,events[0].attack);
 Hunt.witness(plan,0,q,primary);
 assert.equal(plan.defeated,true);
 assert.deepEqual(Hunt.hit(g,plan,1,follow,events[1].attack,2),{});
 Hunt.witness(plan,1,follow,W.damageEnemy(g,other,2,events[1].attack));
 const draws=[];
 assert.deepEqual(Hunt.settle(g,plan,(game,hero,count)=>draws.push({hero,count})),{
  originalUid:'hunt',followUid:'shot',defeated:true,paid:2,
 });
 assert.equal(g.heroRuntimeStates.Rowan.actions,1);
 assert.deepEqual(g.heroRuntimeStates.Rowan.discard.map(card=>card.uid),['hunt','shot']);
 assert.deepEqual(draws,[{hero:'Rowan',count:1}]);
 assert.ok(Hunt.begin(g,'Rowan',claim,events).error);
});

test('Master’s Hunt gives a waived H005-002 Quick Shot only its open, visible targets',()=>{
 const {g,claim,events,quarry,other}=fixture();
 const quick=g.heroRuntimeStates.Rowan.hand[1];
 quick.id='H005-002';
 events[1].attack.equipmentCard1061=quick.id;
 const hidden={...other,roomEnemyId3301:'hidden',conditions:['Stealth']};
 const closed={...other,roomEnemyId3301:'closed',conditions:[]};
 g.tiles['1,0'].enemies.push(hidden);
 g.tiles['1,0'].edges.N={open:false};
 g.tiles['1,-1']={id:'L001',revealed:true,edges:{S:1},enemies:[closed]};
 assert.deepEqual(Hunt.followTargets(g,quick,quarry).map(({en})=>en),[other]);
 const plan=Hunt.begin(g,'Rowan',claim,events),primary={enemy:quarry,tileKey:'3,0'};
 assert.deepEqual(Hunt.hit(g,plan,0,primary,events[0].attack,Hunt.damage(g,quarry)),{});
 Hunt.witness(plan,0,primary,W.damageEnemy(g,quarry,Hunt.damage(g,quarry),events[0].attack));
 assert.equal(plan.defeated,true);
 for(const target of [{enemy:hidden,tileKey:'1,0'},{enemy:closed,tileKey:'1,-1'}]){
  assert.match(Hunt.hit(g,plan,1,target,events[1].attack,4).error,/printed targets/);
  assert.deepEqual(plan.targets,[]);
 }
 const visible={enemy:other,tileKey:'1,0'};
 assert.deepEqual(Hunt.hit(g,plan,1,visible,events[1].attack,4),{});
 Hunt.witness(plan,1,visible,W.damageEnemy(g,other,4,events[1].attack));
 assert.equal(Hunt.settle(g,plan)?.followUid,quick.uid);
 assert.equal(g.heroRuntimeStates.Rowan.actions,1);
 assert.deepEqual(g.heroRuntimeStates.Rowan.discard.map(card=>card.uid),['hunt','shot']);
});
