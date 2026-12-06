'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const W=require('../public/enemy-world-v1074.js');
const H=require('../public/healing-summons-rules-33627.js');
const Q=require('../public/rowan-one-shot-1061.js');
const K=require('../public/enemy-hero-attack-v1074.js');
const M=require('../public/maul-of-the-mountain-1061.js');

function setup(enemyId='E015',quest='Q003',{maul=false}={}){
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
 if(maul){
  game.equipped.Rowan.Weapon='EQ023';
  game.equippedInstances1061={Rowan:{Weapon:{id:'EQ023',instanceId:'rowan-maul-copy'}}};
  game.tiles['0,0'].enemies=game.tiles['1,0'].enemies.splice(0);
 }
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

test('One Shot, One Legend with the exact Maul offers only a legal Earthbreaker choice after the paid Mark',()=>{
 const {game,enemy,request}=setup('E015','Q003',{maul:true});
 assert.deepEqual(request.weapon,{id:'EQ023',instanceId:'rowan-maul-copy'});
 const distant=structuredClone(game);
 distant.tiles['1,0'].enemies=distant.tiles['0,0'].enemies.splice(0);
 assert.match(Q.options(distant,'Rowan').error,/legal Attack range/);
 const replaced=structuredClone(game);
 replaced.equippedInstances1061.Rowan.Weapon.instanceId='different-copy';
 assert.match(Q.resolve(replaced,'Rowan',request).error,/Weapon changed/);
 assert.equal(Q.receipt(replaced),null);

 const solo=structuredClone(game);
 Q.resolve(solo,'Rowan',request);
 assert.equal(JSON.parse(M.pending(solo,'Rowan')[0].id)[0],`One Shot, One Legend:${Q.scope(solo)}`);

 const {shot}=Q.resolve(game,'Rowan',request,{commandId:'rowan-maul-shot'});
 assert.equal(shot.damage,shot.attackValue);
 assert.equal(enemy.hp,50-shot.damage);
 assert.equal(game.heroRuntimeStates.Rowan.actions,2);
 const restored=JSON.parse(JSON.stringify(game));
 const [offer]=M.pending(restored,'Rowan');
 assert.deepEqual(JSON.parse(offer.id),['rowan-maul-shot','quarry']);
 assert.equal(offer.weapon,'rowan-maul-copy');
 assert.deepEqual(offer.moves.map(move=>move.tileKey),['1,0']);
 assert.match(M.decide(restored,'Aldric',offer.id,'1,0').error,/expired/);
 assert.deepEqual(M.decide(restored,'Rowan',offer.id,M.decline),{declined:true});
 assert.equal(restored.tiles['0,0'].enemies[0].hp,shot.hpAfter);
 assert.equal(restored.heroRuntimeStates.Rowan.actions,2);
 assert.deepEqual(M.pending(restored),[]);
 assert.match(Q.resolve(restored,'Rowan',request).error,/already been used/);
});

test('One Shot, One Legend applies Heavy Impact only to actual Maul damage without a legal Push',()=>{
 const blocked=setup('E015','Q003',{maul:true});
 blocked.enemy.conditions.push('Immovable');
 blocked.game.inventory.Rowan.push({kind:'loot',key:'loot:LT147',id:'LT147',qty:1});
 const id='rowan-maul-ember';
 const {shot}=Q.resolve(blocked.game,'Rowan',blocked.request,{commandId:id});
 assert.equal(shot.damage,shot.attackValue+2);
 assert.equal(blocked.enemy.hp,50-shot.damage);
 assert.equal(blocked.game.dragonfireEmber1061.Rowan.eventId,id);
 assert.equal(blocked.game.inventory.Rowan[0].qty,1);
 assert.deepEqual(M.pending(blocked.game),[]);

 const immune=setup('E031','Q003',{maul:true});
 assert.equal(Q.resolve(immune.game,'Rowan',immune.request).shot.damage,0);
 assert.deepEqual(M.pending(immune.game),[]);
 const floor=setup('E049','Q024',{maul:true});
 floor.enemy.hp=15;
 floor.enemy.conditions.push('Immovable');
 assert.equal(Q.resolve(floor.game,'Rowan',floor.request).shot.hpAfter,13);
 assert.deepEqual(M.pending(floor.game),[]);
});

test('One Shot, One Legend applies Heavy Impact to the Bodyguard that actually took the Attack',()=>{
 const {game,enemy,request}=setup('E010','Q003',{maul:true});
 const def=W.C.byId.E018;
 const guard={id:'E018',name:def.name,hp:50,max:50,armor:99,enemyUid1074:'guard',roomEnemyId3301:'room-guard',conditions:[],traits:def.traits};
 game.tiles['0,0'].enemies.push(guard);
 const {shot}=Q.resolve(game,'Rowan',request);
 assert.equal(shot.quarryId,'quarry');
 assert.equal(shot.enemyId,'room-guard');
 assert.equal(enemy.hp,50);
 assert.equal(shot.damage,shot.attackValue+1);
 assert.equal(guard.hp,50-shot.damage);
 assert.deepEqual(M.pending(game),[]);
});

test('One Shot, One Legend retains Hunting Bow’s damage against a Beast Quarry',()=>{
 const {game,enemy}=setup('E020');
 game.equipped.Rowan.Weapon='EQ045';
 const shot=Q.resolve(game,'Rowan',Q.options(game,'Rowan'),{commandId:'hunting-bow-one-shot'}).shot;
 assert.ok(shot);
 assert.equal(shot.damage,shot.attackValue+1);
 assert.equal(enemy.hp,50-shot.damage);
});

test('EQ114 One Shot, One Legend leaves the Quarry and once-per-Quest use intact at the cap',()=>{
 const {game,enemy}=setup();
 game.equipped.Rowan.Weapon='EQ114';
 W.damageEnemy(game,enemy,0,{attackerId:'Rowan',isAttack:true,eventId:'first'});
 const open=Q.options(game,'Rowan');
 assert.equal(open.enemyId,'quarry');
 const allowed=structuredClone(game);
 const shot=Q.resolve(allowed,'Rowan',open,{commandId:'last-allowed'});
 assert.ok(shot.shot.damage>0);
 assert.equal(W.wargHunterAttackBlocked(allowed,'Rowan'),true);
 W.damageEnemy(game,enemy,0,{attackerId:'Rowan',isAttack:true,eventId:'second'});
 const before=structuredClone(game);
 assert.match(Q.options(game,'Rowan').error,/Slow Reload/);
 assert.match(Q.resolve(game,'Rowan',open).error,/Slow Reload/);
 assert.deepEqual(game,before);
 assert.equal(Q.used(game),false);
});
