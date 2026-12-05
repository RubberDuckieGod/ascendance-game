'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const W=require('../public/enemy-world-v1074.js');
const H=require('../public/healing-summons-rules-33627.js');
const Q=require('../public/rowan-one-shot-1061.js');
const K=require('../public/enemy-hero-attack-v1074.js');

function setup(enemyId='E015',quest='Q003'){
 const rows=W.C.byId[enemyId];
 const enemy={id:enemyId,enemyUid1074:'quarry',roomEnemyId3301:'quarry',name:rows.name,hp:50,max:50,
  armor:99,attack:rows.attack,conditions:[],traits:rows.traits};
 const card={id:'H005-007',uid:'actual-predators-mark',name:'Predator’s Mark',speed:'Action',cost:1};
 const game={partyHeroes:['Rowan','Aldric'],phase:'Hero Phase',round:3,activeHero:'Rowan',
  campaign:{instanceId32537:'one-shot',currentQuest:quest,downtime:false},
  levels:{Rowan:16,Aldric:1},xp:{Rowan:13500,Aldric:0},
  heroRuntimeStates:{Rowan:{hp:12,x:0,y:0,actions:3,conditions:[],hand:[card],deck:[],discard:[]}},
  equipped:{Rowan:{Weapon:'EQ046',Accessory:[]}},inventory:{Rowan:[]},
  tiles:{'0,0':{id:'L001',revealed:true,edges:{E:true},enemies:[]},
   '1,0':{id:'L003',revealed:true,edges:{W:true},enemies:[enemy]}}};
 const marked=H.playCard(game,'Rowan',{cardId:card.id,cardUid:card.uid,enemyId:enemy.roomEnemyId3301},
  {turnHero:'Rowan',random:()=>0.99});
 assert.equal(marked.error,undefined);
 assert.equal(marked.marked,true);
 return {game,enemy,request:Q.options(game,'Rowan')};
}
test('One Shot, One Legend uses the actual Quarry and ignores Armor and numeric defense',()=>{
 const {game,enemy,request}=setup();
 assert.equal(request.enemyId,'quarry');
 assert.deepEqual(request.weapon,{id:'EQ046',instanceId:null});
 const base=K.preview(game,'Rowan',{key:'1,0'}).attackValue;
 const expected=base+7+H.rowanAttackQuote(game,'Rowan',enemy,{withoutBonus:base+7,minimum:1,armor:0}).adjustment;
 const result=Q.resolve(game,'Rowan',request,{commandId:'shot'});
 assert.equal(result.error,undefined);
 assert.equal(result.shot.attackValue,expected);
 assert.equal(result.shot.damage,expected);
 assert.equal(enemy.hp,50-expected);

 assert.equal(game.heroRuntimeStates.Rowan.actions,2);
 assert.match(Q.resolve(game,'Rowan',request).error,/already been used/);
 const stale={...game,rowanOneShot1061:null};
 Q.preserve(game,stale);
 assert.equal(Q.receipt(stale).commandId,'shot');
 const next={...game,campaign:{...game.campaign,currentQuest:'Q004'}};
 Q.preserve(game,next,{freshAttempt:true});
 assert.equal(Q.receipt(next),null);
});
test('One Shot, One Legend preserves explicit prevention and Quest health floors',()=>{
 const ethereal=setup('E031');
 const blocked=Q.resolve(ethereal.game,'Rowan',ethereal.request);
 assert.equal(blocked.shot.damage,0);
 assert.equal(ethereal.enemy.hp,50);
 const boss=setup('E049','Q024');
 boss.enemy.hp=15;
 const floor=Q.resolve(boss.game,'Rowan',boss.request);
 assert.equal(floor.shot.hpAfter,13);
 assert.equal(floor.shot.damage,2);
});
test('One Shot, One Legend rejects a stale Weapon, another Hero, and hidden or unreachable Quarry',()=>{
 const {game,enemy,request}=setup();
 assert.match(Q.resolve(game,'Aldric',request).error,/Level 16 Rowan/);
 assert.match(Q.resolve(game,'Rowan',{...request,weapon:{id:'EQ046',instanceId:'different'}}).error,/Weapon changed/);
 game.tiles['0,0'].edges={};
 assert.match(Q.options(game,'Rowan').error,/legal Attack range/);
 game.tiles['0,0'].edges={E:true};
 enemy.conditions.push('Hidden');
 assert.match(Q.options(game,'Rowan').error,/legal Attack range/);
 assert.equal(Q.receipt(game),null);
});
