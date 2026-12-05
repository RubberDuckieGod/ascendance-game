'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const W=require('../public/enemy-world-v1074.js');
const R=require('../public/trident-of-the-tides-1061.js');

function setup(){
 const enemy={enemyId:'E001',roomEnemyId3301:'raider',name:'Goblin Raider',hp:6,conditions:[]};
 const g={round:1,phase:'Hero Phase',activeHero:'Aldric',partyHeroes:['Aldric','Mira'],hero:{x:0,y:0},hp:12,
  equipped:{Aldric:{Weapon:R.id}},heroRuntimeStates:{Mira:{x:2,y:0,hp:8}},
  campaign:{instanceId32537:'tidal-pull',currentQuest:'Q003'},
  tiles:{'0,0':{id:'L000',name:'Stonebrook',edges:{E:1},enemies:[]},
   '1,0':{id:'L001',name:'Forest Path',edges:{W:1,E:1},enemies:[enemy]},
   '2,0':{id:'L003',name:'Woodland Clearing',edges:{W:1,E:1},enemies:[]},
   '3,0':{id:'L007',name:'Abandoned Campsite',edges:{W:1},enemies:[],revealed:false}}};
 return {g,enemy};
}
function damage(g,enemy,eventId,amount=1,enemyTurn){
 const hpBefore=enemy.hp;
 W.damageEnemy(g,enemy,amount,{attackerId:'Aldric',attackerKind:'hero',isAttack:true});
 return R.record(g,'Aldric',enemy,{eventId,hpBefore,enemyTurn});
}
test('Tidal Pull validates two legal directions and spends only a successful move in the current actual Hero turn',()=>{
 const {g,enemy}=setup();
 assert.equal(damage(g,enemy,'no-damage',0),null);
 const offer=damage(g,enemy,'first');
 assert.deepEqual(offer.moves.map(({tileKey,direction})=>[tileKey,direction]),[['2,0','Push'],['0,0','Pull']]);
 assert.ok(R.decide(g,'Mira',{offerId:'first',destination:'2,0'}).error);
 assert.ok(R.decide(g,'Aldric',{offerId:'first',destination:'3,0'}).error);
 assert.deepEqual(R.decide(g,'Aldric',{offerId:'first',destination:R.decline}),{declined:true});
 assert.ok(damage(g,enemy,'second'));
 assert.equal(R.decide(g,'Aldric',{offerId:'second',destination:'2,0'}).direction,'Push');
 assert.equal(W.find(g,enemy).key,'2,0');
 assert.equal(damage(g,enemy,'third'),null);
 g.activeHero='Mira';
 assert.ok(damage(g,enemy,'fourth'));
 assert.equal(R.decide(g,'Aldric',{offerId:'fourth',destination:'1,0'}).direction,'Pull');
 assert.equal(g.round,1);
});
test('Defeated, protected and blocked Enemies create no offer. A stale path or changed weapon cannot spend it',()=>{
 for(const invalidate of [enemy=>{enemy.conditions=['Immovable']},(enemy,g)=>{g.tiles['0,0'].edges.E={blocked:true};g.tiles['2,0'].faceDown=true}]){
  const {g,enemy}=setup();invalidate(enemy,g);
  assert.equal(damage(g,enemy,'blocked'),null);
  assert.equal(g[R.field],undefined);
 }
 const {g,enemy}=setup();
 assert.ok(damage(g,enemy,'valid'));
 g.tiles['2,0'].gateLocked=true;
 assert.ok(R.decide(g,'Aldric',{offerId:'valid',destination:'2,0'}).error);
 g.equipped.Aldric.Weapon='EQ007';
 assert.ok(R.decide(g,'Aldric',{offerId:'valid',destination:'0,0'}).error);
 assert.equal(g[R.field].used.Aldric,undefined);
 assert.equal(damage(g,enemy,'defeat',10),null);
});
test('Tidal Pull keys successive Enemy turns to their activation tokens within one round',()=>{
 const {g,enemy}=setup();g.phase='World Phase';
 const firstTurn=`${W.phaseToken(g)}:original:1`,secondTurn=`${W.phaseToken(g)}:other:1`;
 assert.equal(damage(g,enemy,'uncertain'),null);
 assert.ok(damage(g,enemy,'first',1,firstTurn));
 assert.equal(R.decide(g,'Aldric',{offerId:'first',destination:'2,0'},{enemyTurn:firstTurn}).moved,true);
 assert.equal(damage(g,enemy,'same',1,firstTurn),null);
 assert.ok(damage(g,enemy,'next',1,secondTurn));
 assert.equal(R.decide(g,'Aldric',{offerId:'next',destination:'1,0'},{enemyTurn:secondTurn}).moved,true);
 assert.equal(g.round,1);
});

test('Flowing Armor adds one Armor after the empty Location turn ends, and expires at the wielder’s next start',()=>{
 const {g,enemy}=setup();g.baseArmor=2;
 W.heroStart(g,'Aldric',{token:'aldric-first'});
 assert.equal(W.normalHero(g,'Aldric').armor,2);
 W.heroEnd(g,'Aldric',{token:'aldric-first'});
 assert.equal(W.normalHero(g,'Aldric').armor,3);
 assert.equal(W.heroEnd(g,'Aldric',{token:'aldric-first'}),false);
 W.heroStart(g,'Mira',{token:'mira-first'});
 assert.equal(W.normalHero(g,'Aldric').armor,3);
 const saved=structuredClone(g);
 assert.equal(W.normalHero(saved,'Aldric').armor,3);
 W.heroStart(saved,'Aldric',{token:'aldric-extra'});
 assert.equal(saved.round,1);
 assert.equal(W.normalHero(saved,'Aldric').armor,2);
 g.round++;
 assert.equal(W.normalHero(g,'Aldric').armor,3);
 W.heroStart(g,'Aldric',{token:'aldric-next-round'});
 assert.equal(W.normalHero(g,'Aldric').armor,2);
 assert.ok(enemy.hp>0);
});

test('Flowing Armor excludes occupied Locations, unstarted turns and an unequipped Trident',()=>{
 const {g,enemy}=setup();
 W.heroEnd(g,'Aldric',{token:'unstarted'});
 assert.equal(W.buffs(g,'Aldric','armor'),0);
 g.hero.x=1;enemy.conditions=['Hidden'];
 W.heroStart(g,'Aldric',{token:'occupied'});W.heroEnd(g,'Aldric',{token:'occupied'});
 assert.equal(W.buffs(g,'Aldric','armor'),0);
 g.hero.x=0;g.equipped.Aldric.Weapon='EQ001';
 W.heroStart(g,'Aldric',{token:'without-trident'});W.heroEnd(g,'Aldric',{token:'without-trident'});
 assert.equal(W.buffs(g,'Aldric','armor'),0);
});
