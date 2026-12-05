'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const S=require('../public/status-rules-33627.js');
const W=require('../public/enemy-world-v1074.js');
const Enc=require('../public/encounter-effects-v1070.js');
const C=require('../public/encounter-deck-rules-33624.js');

function game(enemyId='E029'){
 const printed=W.C.byId[enemyId];
 const enemy={id:enemyId,workbookId:enemyId,name:printed.name,hp:printed.hp,max:printed.hp,armor:printed.armor,conditions:[]};
 return {campaign:{instanceId32537:'wardens-hide',currentQuest:'Q003',day:1},hp:12,hero:{x:0,y:0},actions:3,
  round:2,phase:'Hero Phase',activeHero:'Aldric',partyHeroes:['Aldric','Lyra'],lyra:{hp:7,x:0,y:0,actions:3,conditions:[]},
  equipped:{Aldric:{Armor:'EQ085'}},inventory:{Aldric:[],Lyra:[]},lootDeck:[],
  tiles:{'0,0':{id:'L000',name:'Stonebrook',type:'Cavern',edges:{E:true},revealed:true,enemies:[enemy]}}};
}

test('EQ085 Trailwise prevents one complete avoidable Hazard per encounter only while wearing the Armor',()=>{
 const g=game(),normal={encounter:'first'};
 assert.equal(S.trailwiseDamage(g,'Aldric',3,{...normal,unavoidable:true}),3);
 assert.equal(S.trailwiseDamage(g,'Aldric',0,normal),0);
 assert.equal(S.trailwiseDamage(g,'Lyra',3,normal),3);
 assert.equal(g.equipmentLoot33612,undefined);
 assert.equal(S.trailwiseDamage(g,'Aldric',3,normal),0);
 assert.equal(g.equipmentLoot33612.eq085Enc,'first');
 const saved=structuredClone(g);
 assert.equal(S.trailwiseDamage(saved,'Aldric',2,normal),2);
 assert.equal(S.trailwiseDamage(saved,'Aldric',2,{encounter:'second'}),0);
 assert.equal(saved.round,g.round);
 saved.equipped.Aldric.Armor=null;
 saved.inventory.Aldric=[{id:'EQ085',kind:'equipment',qty:1}];
 assert.equal(S.trailwiseDamage(saved,'Aldric',4,{encounter:'third'}),4);
 assert.equal(saved.equipmentLoot33612.eq085Enc,'second');
});

test('EQ085 protects from authored shared Hazard transitions and preserves the receipt across stale room state',()=>{
 const g=game();
 const card=C.catalog({}).find(row=>row.id==='EN046');
 const resolve=(state,serial)=>Enc.resolve(state,{card,hero:'Aldric',origin:{x:0,y:0},severity:7,encounterSerial33621:serial},{},
  {makeEnemy:id=>({workbookId:id,name:W.C.byId[id].name,conditions:[],hp:10})});
 const first=resolve(g,1);
 assert.equal(first.error,undefined);
 assert.equal(first.game.hp,12);
 assert.ok(first.game.equipmentLoot33612.eq085Enc);
 const second=resolve(first.game,2);
 assert.equal(second.error,undefined);
 assert.equal(second.game.hp,12);
 assert.notEqual(first.game.equipmentLoot33612.eq085Enc,second.game.equipmentLoot33612.eq085Enc);
 const compat=structuredClone(second.game);delete compat.equipmentLoot33612;
 W.preserveTrailwise(second.game,compat);
 assert.equal(compat.equipmentLoot33612.eq085Enc,second.game.equipmentLoot33612.eq085Enc);
 const after=structuredClone(g);
 assert.equal(W.apply(after,{type:'damage',targetId:'Aldric',amount:3,hazard:true,ability:'Structural Hazard'}),false);
 assert.equal(after.hp,12);
 W.apply(after,{type:'damage',targetId:'Aldric',amount:3,hazard:true,ability:'Structural Hazard'});
 assert.equal(after.hp,9);
});

test('EQ085 Beast-Touched adds one to credited damage against canonical Beasts and their hybrids',()=>{
 for(const [id,eligible] of [['E029',true],['E070',true],['E013',true],['E007',false],['E001',false]]){
  const g=game(id),enemy=g.tiles['0,0'].enemies[0];
  const attack={attackerId:'Aldric',isAttack:true};
  assert.equal(W.damageEnemy(g,enemy,2,attack).incoming,2+Number(eligible),id);
  assert.equal(W.damageEnemy(g,enemy,1,{...attack,equipmentRider1061:true}).incoming,1);
  assert.equal(W.damageEnemy(g,enemy,0,attack).incoming,0);
  g.equipped.Aldric.Armor=null;
  assert.equal(W.damageEnemy(g,enemy,1,attack).incoming,1);
 }
 const g=game(),enemy=g.tiles['0,0'].enemies[0];
 for(const kind of ['enemy','environment']){
  assert.equal(W.damageEnemy(g,enemy,2,{attackerId:'Aldric',attackerKind:kind}).incoming,2);
 }
 assert.equal(W.damageEnemy(g,enemy,2,{attackerId:'Lyra',isAttack:true}).incoming,2);
});

test('EQ085 does not refresh an ongoing combat encounter when a different Hazard resolves between its hits',()=>{
 const g=game();g.activeEncounter320={token:'combat-a'};
 assert.equal(S.trailwiseDamage(g,'Aldric',3,{encounter:'combat-a'}),0);
 assert.equal(S.trailwiseDamage(g,'Aldric',2,{encounter:'different-hazard'}),0);
 assert.equal(S.trailwiseDamage(g,'Aldric',3,{encounter:'combat-a'}),3);
 const snapshot=structuredClone(g);delete snapshot.equipmentLoot33612;
 W.preserveTrailwise(g,snapshot);
 assert.equal(S.trailwiseDamage(snapshot,'Aldric',3,{encounter:'combat-a'}),3);
 assert.equal(S.trailwiseDamage(snapshot,'Aldric',3,{encounter:'different-hazard'}),3);
});

test('EQ085 protects the first completed authored Location Hazard roll and publishes the consumed receipt',()=>{
 const R=require('../public/party-resource-extras-v1058.js');
 const g=game();g.tiles['0,0'].id='L033';g.activeEncounter320={token:'lava-battle'};
 assert.equal(R.attack(g,'Aldric','first-attack',()=>1,false).source,'L033_BURST');
 const damaged=[];
 const env={damage:(state,hero,amount)=>{
  damaged.push([hero,amount]);
  state.hp-=amount;
 }};
 const first=R.finishRoll(g,'Aldric',env);
 assert.equal(first.heroChanged,true);
 assert.equal(g.hp,12);
 assert.deepEqual(damaged,[]);
 assert.equal(g.equipmentLoot33612.eq085Enc,'lava-battle');
 assert.equal(R.attack(g,'Aldric','second-attack',()=>1,false).source,'L033_BURST');
 assert.equal(R.finishRoll(g,'Aldric',env).heroChanged,true);
 assert.equal(g.hp,11);
 assert.deepEqual(damaged,[['Aldric',1]]);
});
