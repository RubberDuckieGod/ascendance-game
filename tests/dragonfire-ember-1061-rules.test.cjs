'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const world=require('../public/enemy-world-v1074.js'),visit=require('../public/first-visit-rules-v1061.js');

function state(){
 const tile={id:'L050',name:"Dragon's Perch",terrain:'Mountain',type:'Mountain Peak',
  traits:['Outdoor','Mountain Peak'],visited:true,revealed:true,enemies:[]};
 return {hero:{x:0,y:0},hp:10,actions:3,phase:'Hero Phase',round:2,activeHero:'Aldric',partyHeroes:['Aldric'],
  inventory:{Aldric:[]},lootDeck:['LT147','LT023'],equipped:{Aldric:{}},
  campaign:{currentQuest:'Q034',instanceId32537:'dragonfire',questAttempt:1},tiles:{'0,0':tile}};
}
const enemy=id=>({id:'E001',workbookId:'E001',name:'Goblin Raider',roomEnemyId3301:id,hp:10,max:10,conditions:[]});
const give=g=>g.inventory.Aldric.push({id:'LT147',key:'loot:LT147',kind:'loot',qty:1});
const attack={attackerId:'Aldric',attackerKind:'hero',isAttack:true,damageType:'Physical'};

test('The Dragon’s Perch Ancient Dragon Hoard draws the finite Ember only as an eligible Loot card',()=>{
 const g=state(),tile=g.tiles['0,0'],hoard=visit.afterEncounterReward('L050');
 assert.equal(hoard.options(g,tile,'Aldric').find(row=>row.id==='loot').available,true);
 assert.deepEqual(hoard.award(g,tile,'Aldric','loot',{random:()=>0}).itemIds,['LT147','LT023']);
 assert.deepEqual(g.lootDeck,[]);
 assert.equal(g.inventory.Aldric.find(row=>row.id==='LT147').qty,1);
 assert.match(hoard.award(g,tile,'Aldric','loot',{random:()=>0}).error,/Two source-matched/);
 const other=state();other.campaign.currentQuest='Q033';
 assert.equal(hoard.options(other,other.tiles['0,0'],'Aldric').length,0);
 const noEmber=state();noEmber.lootDeck=['LT023','LT001'];
 assert.deepEqual(hoard.award(noEmber,noEmber.tiles['0,0'],'Aldric','loot',{random:()=>0}).itemIds,['LT023','LT001']);
 const sealed=state(),sealedEmber={id:'LT147',qty:1,sealed:true};
 sealed.lootDeck=[sealedEmber,'LT023','LT001'];
 assert.deepEqual(hoard.award(sealed,sealed.tiles['0,0'],'Aldric','loot',{random:()=>0}).itemIds,['LT023','LT001']);
 assert.deepEqual(sealed.lootDeck,[sealedEmber]);
 assert.equal(world.dragonfireAvailable(sealed,'Aldric'),false);
});

test('Dragonfire needs positive actual Attack damage to the same living target and adds one direct point once',()=>{
 const g=state(),raider=enemy('raider');
 g.tiles['0,0'].enemies=[raider];give(g);
 assert.equal(world.damageEnemy(g,raider,0,attack).damage,0);
 assert.equal(world.damageEnemy(g,raider,1,{...attack,isAttack:false}).damage,1);
 assert.equal(raider.hp,9);assert.equal(world.dragonfireAvailable(g,'Aldric'),true);
 const first=world.damageEnemy(g,raider,2,{...attack,eventId:'first'});
 assert.equal(first.damage,3);assert.deepEqual(first.dragonfire,{damage:1});
 assert.equal(raider.hp,6);
 assert.equal(world.damageEnemy(g,raider,2,attack).damage,2);
 assert.equal(raider.hp,4);assert.equal(g.inventory.Aldric[0].qty,1);
 const next=structuredClone(g);next.round=3;
 assert.equal(world.dragonfireAvailable(next,'Aldric'),true);
 assert.equal(world.damageEnemy(next,next.tiles['0,0'].enemies[0],1,attack).damage,2);
 assert.equal(next.tiles['0,0'].enemies[0].hp,2);
});

test('The extra point can finish the same target but a lethal base hit keeps the unused Ember',()=>{
 const g=state(),a=enemy('a'),b=enemy('b');a.hp=1;b.hp=2;
 g.tiles['0,0'].enemies=[a,b];give(g);
 assert.equal(world.damageEnemy(g,a,2,attack).damage,1);
 assert.equal(world.dragonfireAvailable(g,'Aldric'),true);
 const result=world.damageEnemy(g,b,1,attack);
 assert.equal(result.damage,2);
 assert.equal(result.defeated,true);
 assert.equal(world.dragonfireAvailable(g,'Aldric'),false);
});

test('Environmental and equipment rider damage cannot spend the Ember and stale state cannot restore it',()=>{
 const g=state(),a=enemy('a');
 give(g);g.tiles['0,0'].enemies=[a];
 assert.equal(world.damageEnemy(g,a,1,{...attack,attackerKind:'environment'}).damage,1);
 assert.equal(world.damageEnemy(g,a,1,{...attack,equipmentRider1061:true}).damage,1);
 assert.equal(world.damageEnemy(g,a,1,attack,{dragonfireAttack:false}).damage,1);
 assert.equal(world.dragonfireAvailable(g,'Aldric'),true);
 world.damageEnemy(g,a,1,attack);
 const next=structuredClone(g);delete next.dragonfireEmber1061;
 world.preserveDragonfire(g,next);
 assert.deepEqual(next.dragonfireEmber1061,g.dragonfireEmber1061);
 assert.equal(world.dragonfireAvailable(next,'Aldric'),false);
 g.lt147r=2;delete g.dragonfireEmber1061;
 world.preserveDragonfire(g,next);
 assert.equal(world.dragonfireAvailable(next,'Aldric'),false);
 assert.equal(next.lt147r,undefined);
});

test('A positively damaged attackable piece uses the same once-per-Round Ember receipt',()=>{
 const g=state(),a=enemy('normal');
 give(g);g.tiles['0,0'].enemies=[a];
 world.state(g).pieces.push({id:'p1',key:'0,0',name:'Hostile Totem',kind:'Totem',active:true,
  hostile:true,destructible:true,hp:8,armor:2});
 const action={kind:'attackPiece',id:'p1'};
 assert.equal(world.interact(g,'Aldric',action,{attackValue:()=>1}).damage,0);
 assert.equal(world.dragonfireAvailable(g,'Aldric'),true);
 assert.equal(world.interact(g,'Aldric',action,{attackValue:()=>4}).damage,3);
 assert.equal(world.state(g).pieces[0].hp,5);
 assert.equal(world.damageEnemy(g,a,2,attack).damage,2);
});

test('The accepted Brace counterattack produces a separately verified post-hit Ember receipt',()=>{
 const brace=require('../room-brace-reaction-1061.js'),g=state(),attacker=enemy('brace-raider');
 g.tiles['0,0'].enemies=[attacker];give(g);
 g.equipped.Aldric.Weapon='EQ003';
 g.heroHand=[{id:'H001-010',uid:'actual-held-brace'}];
 const paid=brace.play(g,'brace-raider','actual-held-brace');
 assert.equal(paid.enemyName,'Goblin Raider');
 const chosen=brace.counter(g,paid,{heroHpBefore:10,heroHpAfter:7,heroKey:'0,0',enemyKey:'0,0'});
 assert.equal(chosen.qualifies,false,'the Ember does not need a Blessed Morningstar');
 const strike={enemyId:'brace-raider',enemyHpBefore:10,enemyHpAfter:8,incoming:2,afterDamage:2,beforeState:{},heroConditions:[],
  attack:{attackerId:'Aldric',isAttack:true,weaponAttack:false,ranged:false,damageType:'Physical',eventId:'authorized-brace'}};
 assert.match(brace.settle(g,chosen,{...strike,enemyHpAfter:7}).error,/Health and damage/);
 const result=brace.settle(g,chosen,strike);
 assert.deepEqual(result.dragonfire,{hero:'Aldric',receipt:{scope:'["dragonfire","Q034",1,0]',round:2,
  enemyUid:'brace-raider',eventId:'authorized-brace'},targetId:'brace-raider',baseHp:8,afterHp:7,damage:1});
 assert.equal(result.used,false);
 assert.equal(attacker.hp,10);
 assert.equal(world.dragonfireAvailable(g,'Aldric'),true);
 assert.equal(brace.settle(g,chosen,strike,[],{allowDragonfire:false}).dragonfire,undefined);
});

test('EQ116 Channel verifies Aldric’s exact Brace and applies at the attacking Location',()=>{
 const brace=require('../room-brace-reaction-1061.js'),g=state(),hero='Aldric',target=enemy('staff-brace');
 g.tiles['1,0']={id:'L003',terrain:'Road',revealed:true,edges:{W:1},enemies:[target]};
 Object.assign(g.tiles['0,0'],{id:'L068',traits:['Urban','Academic','Arcane'],arcaneUntilRound:g.round,edges:{E:1}});
 g.equipped[hero].Weapon='EQ116';
 const card={id:'H001-010',uid:'held-channel-brace'};g.heroHand=[card];
 const played=brace.play(g,'staff-brace',card.uid);
 const chosen=brace.counter(g,played,{heroHpBefore:10,heroHpAfter:7,heroKey:'0,0',enemyKey:'1,0'});
 assert.equal(chosen.channelBrace1061,true);
 const receipt={round:2,cardUid:card.uid,eventId:'authorized-staff-brace'};
 const strike={enemyId:'staff-brace',enemyHpBefore:10,enemyHpAfter:6,incoming:2,afterDamage:4,beforeState:{},
  heroConditions:[],enemyConditions:[],attack:{attackerId:hero,isAttack:true,weaponAttack:false,ranged:true,
   damageType:'Physical',eventId:receipt.eventId,channelAttack1061:{round:2,cardUid:card.uid,minimum:1,withoutBonus:2}}};
 const result=brace.settle(g,chosen,strike);
 assert.equal(result.channelBraceAfterHp,6);
 assert.deepEqual(result.channelAttack1061,{hero,scope:world.scope(g),receipt});
 assert.match(brace.settle(g,chosen,{...strike,heroConditions:['Disarmed']}).error,/still be able to use/);
 g.tiles['0,0'].edges.E=0;
 assert.match(brace.settle(g,chosen,strike).error,/Weapon range/);
});

test('Trading the one Dragonfire Ember does not refresh the copy during the same Round',()=>{
 const g=state(),target=enemy('trade-test');
 g.partyHeroes.push('Lyra');
 g.lyra={x:0,y:0,hp:8,actions:3};
 g.tiles['0,0'].enemies=[target];give(g);
 world.damageEnemy(g,target,1,attack);
 g.inventory.Lyra=g.inventory.Aldric.splice(0,1);
 assert.equal(world.dragonfireAvailable(g,'Lyra'),false);
 const restored=structuredClone(g);restored.partyHeroes=['Lyra'];delete restored[world.dragonfireField];
 world.preserveDragonfire(g,restored);
 assert.equal(world.dragonfireAvailable(restored,'Lyra'),false);
 restored.round++;
 assert.equal(world.dragonfireAvailable(restored,'Lyra'),true);
});
