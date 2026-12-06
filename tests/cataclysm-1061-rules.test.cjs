'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const W=require('../public/enemy-world-v1074.js');
const S=require('../public/status-rules-33627.js');

const source=fs.readFileSync(require.resolve('../public/index.html'),'utf8');
const parity=fs.readFileSync(require.resolve('../public/hero-card-parity-33611.js'),'utf8');
const header='const EXTRA_CARDS=';
const sourceRow=source.split('\n').find(line=>line.trimStart().startsWith(header)).trim();
const deck=JSON.parse(sourceRow.slice(header.length,-1)).Malachar;
const cataclysm={...deck.find(card=>card.id==='H011-020'),uid:'physical-cataclysm'};
const take=(start,end)=>parity.slice(parity.indexOf(start),parity.indexOf(end,parity.indexOf(start)));
const dispatch=[
 take('function G()','function setPos('),
 take('function actions(','function hconds('),
 take('function dist(','function choose('),
 take('function finishManual(','function directDamage('),
 take('function attack(','function pieceMap('),
 take('function manualCard(','function install('),
 'manualCard(hero,card)',
].join('\n');
const hero='Malachar';
const enemy=(name,hp=20,conditions=[])=>({...W.C.get('E001'),enemyId:'E001',enemyUid1074:name,name,hp,max:hp,armor:1,conditions,enemyState1074:{}});

function fixture({allPrevented=false,actions=6}={}){
 const block=()=>[{name:'Barrier',remaining:2},'Protected'];
 const rows=allPrevented?[enemy('Blocked',20,block())]:
  [enemy('Blocked',20,block()),enemy('Nearest eligible',8),enemy('Connected'),enemy('At two connections')];
 // Test Armor makes the first otherwise ordinary Attack lose all Health damage
 // to the two printed prevention effects, independently of elemental typing.
 rows[0].armor=6;
 const distant=enemy('At three connections');
 const tiles={
  '0,0':{edges:{E:true},enemies:rows.slice(0,2)},
  '1,0':{edges:{W:true,E:true},enemies:allPrevented?[]:[rows[2]]},
  '2,0':{edges:{W:true,E:true},enemies:allPrevented?[]:[rows[3]]},
  '3,0':{edges:{W:true},enemies:[distant]},
 };
 const unit={x:0,y:0,hp:7,maxHp:7,actions,hand:[cataclysm],discard:[],overloadRound:3};
 return {round:3,phase:'Hero Phase',partyHeroes:[hero],activeHero:hero,tiles,
  heroRuntimeStates:{[hero]:unit},equipped:{[hero]:{Weapon:'EQ121'}},campaign:{currentQuest:'Q003'}};
}

function play(g,overload,{named=false}={}){
 const trace=[],body=S.body(g,hero);
 const result=vm.runInNewContext(dispatch,{
  hero,card:body.hand[0],__ascGetGame:()=>g,runtimeHeroState:()=>body,heroPos:()=>body,ascStatusRules33627:S,
  graphDistance:(x,y,tx,ty)=>W.B.distance(W.context(g,null),`${x},${y}`,`${tx},${ty}`),
  livingEnemies:t=>t.enemies.filter(en=>en.hp>0),
  logx(){},renderx(){},
  ascTakeHandCataclysmOverload:(who,card)=>named&&who===hero&&card===body.hand[0]?overload:undefined,
  confirm(message){trace.push({type:'choice',allowedAfterPrevious:message.includes('already used this Round')});return overload;},
  discardExtraCard(who,card){body.discard.push(body.hand.splice(body.hand.indexOf(card),1)[0]);},
  damageHeroBy(who,amount,label){trace.push({type:'self-damage',amount,label});S.damage(body,amount);},
  runtimeHeroAttackEnemy(who,card,{en,dist},bonus){
   const damageType=W.lightningHeroCard(card)?'Lightning':W.fireHeroCard(card)?'Fire':'Physical';
   const attack={attackerId:who,attackerKind:'hero',isAttack:true,damageType,
    equipmentCard1061:card.id,kindledFocus1061:{cardUid:card.uid,castId:'one-cataclysm'}};
   const incoming=Math.max(0,4+bonus-en.armor),resolved=W.damageEnemy(g,en,incoming,attack);
   trace.push({type:'attack',name:en.name,dist,bonus,incoming,damage:resolved.damage,ready:W.kindledFocusReady(g,hero)});
   return en.hp<=0;
  },
 });
 return {result,trace,body};
}

test('paid Cataclysm Overloads after a previous Overload and keeps one Ember Wand cast across the whole two-connection area',()=>{
 const game=fixture(),{trace,body}=play(game,true);
 assert.equal(body.actions,3);assert.equal(body.hp,6);assert.deepEqual(body.discard,[cataclysm]);
 assert.deepEqual(trace,[
  {type:'choice',allowedAfterPrevious:true},
  {type:'attack',name:'Blocked',dist:0,bonus:5,incoming:3,damage:0,ready:true},
  {type:'attack',name:'Nearest eligible',dist:0,bonus:5,incoming:8,damage:8,ready:false},
  {type:'attack',name:'Connected',dist:1,bonus:5,incoming:8,damage:9,ready:false},
  {type:'attack',name:'At two connections',dist:2,bonus:5,incoming:8,damage:9,ready:false},
  {type:'self-damage',amount:1,label:'Cataclysm — Arcane Overload'},
 ]);
 assert.equal(game.tiles['3,0'].enemies[0].hp,20);
 assert.equal(W.kindledFocusReceipt(game,hero).cardUid,cataclysm.uid);
 const restored=JSON.parse(JSON.stringify(game)),newHand=S.body(restored,hero);
 newHand.hand=[{...cataclysm,uid:'restored-copy'}];
 assert.deepEqual(play(restored,true).trace,[]);
 assert.equal(newHand.actions,3);assert.equal(newHand.hp,6);assert.equal(newHand.hand[0].uid,'restored-copy');
});

test('a paid all-prevented Cataclysm resolves once, preserves the Ember Wand bonus, and costs no Health when Overload is declined',()=>{
 const game=fixture({allPrevented:true}),{trace,body}=play(game,false);
 assert.equal(body.actions,3);assert.equal(body.hp,7);assert.deepEqual(body.discard,[cataclysm]);
 assert.deepEqual(trace,[
  {type:'choice',allowedAfterPrevious:true},
  {type:'attack',name:'Blocked',dist:0,bonus:3,incoming:1,damage:0,ready:true},
 ]);
 assert.equal(W.kindledFocusReady(game,hero),true);
 const target=game.tiles['3,0'].enemies[0];
 const next=W.damageEnemy(game,target,5,{attackerId:hero,attackerKind:'hero',isAttack:true,damageType:'Fire',
  equipmentCard1061:'H011-001',kindledFocus1061:{cardUid:'later-bolt',castId:'the-later-bolt'}});
 assert.equal(next.damage,6);assert.equal(W.kindledFocusReceipt(game,hero)?.cardUid,'later-bolt');
});

test('a named Cataclysm choice feeds either exact cast to the resolver without a native confirmation',()=>{
 for(const overload of [false,true]){
  const game=fixture(),{trace,body}=play(game,overload,{named:true});
  assert.equal(trace.some(event=>event.type==='choice'),false);
  assert.equal(body.actions,3);assert.equal(body.hp,overload?6:7);
  assert.deepEqual(body.discard,[cataclysm]);
  assert.deepEqual(trace.filter(event=>event.type==='attack').map(event=>event.bonus),Array(4).fill(overload?5:3));
 }
});
