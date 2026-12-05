'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const maul=require('../public/maul-of-the-mountain-1061.js');

function setup({enemyId='E025',conditions=[],options={}}={}){
 const target={workbookId:enemyId,roomEnemyId3301:'target-1',name:'Target',hp:6,conditions,enemyState1074:{}};
 const g={round:2,phase:'Hero Phase',activeHero:'Aldric',partyHeroes:['Aldric','Lyra'],hp:10,actions:2,
  hero:{x:0,y:0},lyra:{x:0,y:0,hp:8,actions:1},equipped:{Aldric:{Weapon:'EQ023'}},
  campaign:{instanceId32537:'earthbreaker-test',currentQuest:'Q003',day:2},tiles:{
   '0,0':{name:'Origin',revealed:true,edges:{E:true,W:true,N:true},enemies:[target]},
   '1,0':{name:'East',revealed:true,edges:{W:true},enemies:[],...options},
   '-1,0':{name:'Locked',gateLocked:true,revealed:true,edges:{E:true},enemies:[]},
   '0,-1':{name:'Fractured',revealed:true,edges:{S:{fractured:true}},enemies:[]},
  }};
 const attack={weaponId:'EQ023',damage:4,attackId:'attack-1'};
 return {g,target,attack};
}

test('Earthbreaker offers only legal connected tiles and moves the same enemy without spending an Action',()=>{
 const {g,target,attack}=setup({conditions:['Rooted']});
 const first=maul.assess(g,'Aldric',target,attack);
 assert.deepEqual(first.moves,[{tileKey:'1,0',name:'East'}]);
 assert.equal(maul.record(g,first),true);
 const restored=JSON.parse(JSON.stringify(g));
 const before=structuredClone(restored);
 assert.match(maul.decide(restored,'Lyra',first.id,'1,0').error,/expired/);
 assert.match(maul.decide(restored,'Aldric',first.id,'-1,0').error,/legal/);
 assert.deepEqual(restored,before);
 assert.deepEqual(maul.decide(restored,'Aldric',first.id,'1,0'),{moved:true,target:'target-1',tileKey:'1,0'});
 assert.equal(restored.actions,2);
 assert.equal(restored.tiles['0,0'].enemies.length,0);
 assert.equal(restored.tiles['1,0'].enemies[0].hp,6);
 assert.deepEqual(maul.pending(restored,'Aldric'),[]);
 assert.equal(maul.record(restored,first),false);
 assert.match(maul.decide(restored,'Aldric',first.id,'1,0').error,/expired/);
});

test('Declining a legal Earthbreaker push changes no position, Health, or Actions',()=>{
 const {g,target,attack}=setup();
 const offer=maul.assess(g,'Aldric',target,attack);
 assert.equal(offer.bonus,undefined);
 maul.record(g,offer);
 assert.deepEqual(maul.decide(g,'Aldric',offer.id,maul.decline),{declined:true});
 assert.equal(target.hp,6);
 assert.equal(g.tiles['0,0'].enemies[0],target);
 assert.equal(g.actions,2);
 assert.deepEqual(maul.pending(g,'Aldric'),[]);
});

test('Heavy Impact plans exactly one damage when every route is illegal or the enemy cannot move',()=>{
 for(const config of [{options:{revealed:false}},{options:{edges:{W:{open:false}}}},{conditions:['Immovable']},{enemyId:'E095'}]){
  const {g,target,attack}=setup(config);
  assert.deepEqual(maul.assess(g,'Aldric',target,attack),{bonus:1});
  assert.equal(target.hp,6);
  assert.deepEqual(maul.pending(g,'Aldric'),[]);
 }
 const {g,target,attack}=setup();
 g.campaign.blockedConnections={'0,0|1,0':true};
 assert.deepEqual(maul.assess(g,'Aldric',target,attack),{bonus:1});
});

test('Earthbreaker and Heavy Impact require the equipped Maul, a surviving enemy, and actual Maul damage',()=>{
 for(const effect of [{weaponId:'EQ021'},{damage:0},{rider:true},{attackId:null}]){
  const {g,target,attack}=setup({options:{revealed:false}});
  assert.equal(maul.assess(g,'Aldric',target,{...attack,...effect}),null);
 }
 const {g,target,attack}=setup();
 g.equipped.Aldric.Offhand='EQ023';g.equipped.Aldric.Weapon='EQ021';
 assert.equal(maul.assess(g,'Aldric',target,attack),null);
 g.equipped.Aldric.Weapon='EQ023';g.conditions=['Disarmed'];
 assert.equal(maul.assess(g,'Aldric',target,attack),null);
 g.conditions=[];target.hp=0;
 assert.equal(maul.assess(g,'Aldric',target,attack),null);
});

test('Earthbreaker rechecks the same physical Maul and the same current phase before moving',()=>{
 const {g,target,attack}=setup();
 g.equippedInstances1061={Aldric:{Weapon:{id:'EQ023',instanceId:'maul-copy'}}};
 const offer=maul.assess(g,'Aldric',target,attack);
 maul.record(g,offer);
 g.equippedInstances1061.Aldric.Weapon.instanceId='different-copy';
 assert.match(maul.decide(g,'Aldric',offer.id,'1,0').error,/legal/);
 g.phase='Enemy Phase';
 assert.deepEqual(maul.pending(g,'Aldric'),[]);
});

test('The shared Enemy damage path resolves Heavy Impact as part of one damaging Attack',()=>{
 const W=require('../public/enemy-world-v1074.js');
 const attack={attackerId:'Aldric',isAttack:true,weaponAttack:true,eventId:'impact',damageType:'Physical'};
 const blocked=setup({conditions:['Protected'],options:{sealed:true}});
 assert.equal(W.damageEnemy(blocked.g,blocked.target,4,attack,{maulAttack:true}).damage,4);
 assert.equal(blocked.target.hp,2);
 assert.equal(blocked.target.conditions.includes('Protected'),false);
 assert.deepEqual(maul.pending(blocked.g,'Aldric'),[]);

 const prevented=setup({conditions:['Protected'],options:{sealed:true}});
 assert.equal(W.damageEnemy(prevented.g,prevented.target,1,attack,{maulAttack:true}).damage,0);
 assert.equal(prevented.target.hp,6);

 const floor=setup({conditions:['Resolute'],options:{sealed:true}});
 assert.equal(W.damageEnemy(floor.g,floor.target,6,attack,{maulAttack:true}).damage,5);
 assert.equal(floor.target.hp,1);

 const legal=setup();
 assert.equal(W.damageEnemy(legal.g,legal.target,4,attack,{maulAttack:true}).damage,4);
 assert.deepEqual(maul.pending(legal.g,'Aldric').map(row=>row.moves),[[{tileKey:'1,0',name:'East'}]]);
});

test('A lethal Dragonfire Ember rider closes the target before Earthbreaker can offer a Push',()=>{
 const W=require('../public/enemy-world-v1074.js'),{g,target}=setup();
 g.inventory={Aldric:[{kind:'loot',id:'LT147',qty:1}]};
 target.hp=2;
 const attack={attackerId:'Aldric',isAttack:true,weaponAttack:true,eventId:'ember-lethal',damageType:'Physical'};
 const hit=W.damageEnemy(g,target,1,attack,{maulAttack:true});
 assert.equal(hit.damage,2);
 assert.equal(hit.defeated,true);
 assert.deepEqual(hit.dragonfire,{damage:1});
 assert.deepEqual(maul.pending(g,'Aldric'),[]);
});
