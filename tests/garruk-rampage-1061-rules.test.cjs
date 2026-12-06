'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const R=require('../public/garruk-rampage-1061.js'),W=require('../public/enemy-world-v1074.js');
const A=require('../public/enemy-hero-attack-v1074.js'),C=require('../public/enemy-catalog-v1074.js');
const Momentum=require('../public/garruk-reckless-momentum-1061.js');
const card={id:'H012-007',uid:'actual-rampage',cost:2,speed:'Action',category:'Attack'};
const destination='1,0';
const options={turnHero:'Garruk',commandId:'rampage-current'};
function setup({lethal=true}={}){
 const enemy=(identity)=>({...C.get('E001'),id:'E001',enemyId:'E001',roomEnemyId3301:identity,hp:35,max:35,armor:0,conditions:[]});
 const primary=enemy('primary'),second=enemy('second'),outside=enemy('outside');
 const actor={x:0,y:0,hp:13,maxHp:13,actions:3,conditions:[],hand:[structuredClone(card)],discard:[]};
 const game={partyHeroes:['Garruk','Aldric'],round:3,activeHero:'Garruk',phase:'Hero Phase',hero:{x:0,y:0},hp:12,conditions:[],
  campaign:{currentQuest:'Q003',instanceId32537:'rampage-proof',questAttempt:1},heroRuntimeStates:{Garruk:actor},
  equipped:{Garruk:{Weapon:'EQ004'}},tiles:{'0,0':{id:'L003',name:'Origin',revealed:true,visited:true,edges:{E:true},enemies:[]},
   [destination]:{id:'L001',name:'Destination',revealed:true,visited:true,edges:{W:true},enemies:[primary,second]},
   '2,0':{id:'L004',name:'Outside',revealed:true,visited:true,edges:{},enemies:[outside]}}};
 const base=A.attackValue(game,'Garruk',{key:destination});
 if(lethal)primary.hp=base+2;
 return {game,actor,primary,second,outside,base};
}
const move=(game,tileKey=destination)=>R.move(game,'Garruk',{cardUid:card.uid,tileKey},options);
const strike=(game,enemyId,id=options.commandId)=>R.strike(game,'Garruk',{moveId:id,enemyId},options);

test('Rampage pays and discards once at the verified Move, makes one +2 Attack, and makes a distinct Basic only after defeat',()=>{
 const {game,actor,primary,second,outside,base}=setup();
 assert.equal(move(game).cost,2);
 assert.deepEqual([actor.x,actor.actions,actor.hand.length,actor.discard.map(row=>row.uid)],[1,1,0,[card.uid]]);
 assert.equal(R.receipt(game).stage,'primary');
 assert.match(strike(game,'outside').error,/destination/);
 assert.match(strike(game,null).error,/different visible Enemy/);
 assert.deepEqual([primary.hp,second.hp,outside.hp],[base+2,35,35]);
 const first=strike(game,'primary');
 assert.equal(first.rampage.stage,'bonus');
 assert.deepEqual(first.rampage.attacks[0],{enemyId:'primary',hpBefore:base+2,hpAfter:0,damage:base+2,
  defeated:true,basic:false,weaponId:'EQ004',weaponInstanceId:null});
 assert.match(strike(game,'primary').error,/different visible Enemy/);
 const replay=structuredClone(game);delete replay.garrukRampage1061;R.preserve(game,replay);
 assert.deepEqual(R.receipt(game),R.receipt(replay));
 assert.deepEqual(R.targets(replay,'Garruk').map(row=>row.uid),['second']);
 const additional=strike(game,'second');
 assert.equal(additional.rampage.stage,'finished');
 assert.equal(additional.rampage.attacks[1].damage,base);
 assert.equal(additional.rampage.attacks[1].basic,true);
 assert.equal(actor.actions,1);
 assert.equal(outside.hp,35);
 assert.match(strike(game,'second').error,/no current Rampage/);
 assert.match(move(game).error,/must hold/);
});

test('Rampage cannot move through sealed or hidden edges, leave Engagement, spend another Hero’s turn or consume while short on Actions',()=>{
 const invalid=[
  ['sealed route',game=>{game.tiles[destination].edges.W=false}],
  ['face-down route',game=>{game.tiles[destination].faceDown=true}],
  ['unrevealed route',game=>{game.tiles[destination].unrevealed=true}],
  ['Engagement',game=>{game.tiles['0,0'].enemies.push(game.tiles[destination].enemies[0])}],
  ['insufficient Actions',game=>{game.heroRuntimeStates.Garruk.actions=1}],
  ['no visible Enemy',game=>{game.tiles[destination].enemies.forEach(enemy=>enemy.conditions.push('Hidden'))}],
 ];
 for(const [label,alter] of invalid){
  const {game,actor}=setup();alter(game);
  const before={actions:actor.actions,hand:structuredClone(actor.hand)};
  assert.match(move(game).error,/requires 2 Actions/,label);
  assert.deepEqual({actions:actor.actions,hand:actor.hand},before);
  assert.equal(actor.x,0);
  assert.equal(R.receipt(game),null);
 }
 const {game}=setup();
 assert.match(R.move(game,'Garruk',{cardUid:card.uid,tileKey:destination},{...options,turnHero:'Aldric'}).error,/current Hero turn/);
 assert.match(move(game,'2,0').error,/connected revealed Location/);
});

test('Rampage a surviving first Enemy grants no extra attack and mismatched attempt receipts cannot be reused',()=>{
 const {game,actor,primary,base}=setup({lethal:false});
 assert.equal(move(game).error,undefined);
 assert.match(strike(game,'primary','stale-move').error,/no current Rampage/);
 const first=strike(game,'primary');
 assert.equal(primary.hp,35-base-2);
 assert.equal(first.rampage.stage,'finished');
 assert.equal(actor.actions,1);
 assert.match(strike(game,'second').error,/no current Rampage/);
 const next=structuredClone(game);next.campaign.questAttempt++;
 R.preserve(game,next,{freshAttempt:true});
 assert.equal(R.receipt(next),null);
 assert.equal(next.garrukRampage1061,undefined);
});

test('EQ114 Rampage refuses a capped start and a lethal second Attack finishes without the bonus',()=>{
 const {game,actor,primary,second}=setup();
 game.equipped.Garruk.Weapon='EQ114';
 W.damageEnemy(game,primary,0,{attackerId:'Garruk',isAttack:true,eventId:'previous'});
 const capped=structuredClone(game);
 W.damageEnemy(capped,W.find(capped,'primary').en,0,{attackerId:'Garruk',isAttack:true,eventId:'second'});
 const before=structuredClone(capped);
 assert.deepEqual(R.moves(capped,'Garruk',card.uid,options),[]);
 assert.match(move(capped).error,/Slow Reload/);
 assert.deepEqual(capped,before);
 assert.equal(move(game).cost,2);
 primary.hp=1;
 const last=strike(game,'primary');
 assert.equal(last.rampage.attacks[0].defeated,true);
 assert.equal(last.rampage.stage,'finished');
 assert.equal(R.current(game),null);
 assert.deepEqual(R.targets(game,'Garruk'),[]);
 assert.equal(second.hp,35);
 assert.equal(actor.actions,1);
});


test('Rampage completes its Basic Attack at the paid Location before the optional Momentum Move',()=>{
 const {game,actor,second,outside,base}=setup();
 game.xp={Garruk:200};game.levels={Garruk:2};actor.actions=2;
 game.tiles[destination].edges.E=true;game.tiles['2,0'].edges.W=true;
 assert.equal(move(game).cost,2);
 assert.equal(strike(game,'primary').rampage.stage,'bonus');
 const offer=Momentum.pending(game);
 assert.equal(offer.enemyId,'primary');
 assert.equal(offer.fromKey,destination);
 assert.deepEqual(Momentum.moves(game),[]);
 const request={offerId:offer.id,tileKey:'2,0'};
 const held=structuredClone(game);
 assert.match(Momentum.decide(game,'Garruk',request).error,/Rampage Attack before Reckless Momentum/);
 assert.match(Momentum.decide(game,'Garruk',{...request,tileKey:null}).error,/Rampage Attack before Reckless Momentum/);
 assert.match(strike(game,'outside').error,/destination/);
 assert.deepEqual(game,held);
 assert.deepEqual(R.targets(game,'Garruk').map(row=>row.uid),['second']);
 const result=strike(game,'second').rampage;
 assert.equal(result.stage,'finished');
 assert.deepEqual(result.attacks.map(hit=>hit.enemyId),['primary','second']);
 assert.equal(second.hp,35-base);
 assert.equal(outside.hp,35);
 assert.ok(Momentum.moves(game).some(row=>row.tileKey==='2,0'&&row.cost===0));
 assert.equal(Momentum.decide(game,'Garruk',request).cost,0);
 assert.equal(actor.x,2);assert.equal(actor.actions,0);
 assert.equal(outside.hp,35);
 assert.equal(R.receipt(game).tileKey,destination);
 assert.match(strike(game,'outside').error,/no current Rampage attack/);
});
