'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const B=require('../public/world-tree-bow-1061.js');
const S=require('../public/status-rules-33627.js');
const H=require('../public/healing-summons-rules-33627.js');
const W=require('../public/enemy-world-v1074.js');
const A=require('../public/enemy-hero-attack-v1074.js');

function game(){
 return {partyHeroes:['Aldric','Lyra','Seraphine'],activeHero:'Aldric',phase:'Hero Phase',round:2,
  campaign:{currentQuest:'Q003',instanceId32537:'bow-rules'},hero:{x:0,y:0},hp:9,actions:3,conditions:[],
  lyra:{x:1,y:0,hp:1,conditions:[]},seraphine:{x:1,y:0,hp:1,conditions:[]},
  equipped:{Aldric:{Weapon:'EQ052'}},tiles:{
   '0,0':{id:'L001',edges:{E:true},enemies:[]},'1,0':{id:'L002',edges:{E:true,W:true},enemies:[]},
   '2,0':{id:'L003',edges:{E:true,W:true},enemies:[]},'3,0':{id:'L004',edges:{E:true,W:true},enemies:[]},
   '4,0':{id:'L005',edges:{W:true},enemies:[]}
  }};
}
const shot={id:'H005-001',uid:'held',category:'Attack',speed:'Action',traits:'Martial; Bow; Ranger',range:'Within 3 Connections'};
function start(g,token){
 S.heroStart(g,'Aldric',{token});
 return B.current(g,'Aldric');
}
test('Living Arrow binds each start to one physical equipped Bow and a trusted activation',()=>{
 const g=game();
 assert.equal(B.current(g,'Aldric'),null);
 g.equippedInstances1061={Aldric:{Weapon:{id:'EQ052',instanceId:'first'}}};
 assert.deepEqual(start(g,'turn-1'),{token:'turn-1',round:2,instanceId:'first',mode:null});
 assert.equal(B.choose(g,'Aldric',{mode:'vine',token:'old'}).error.length>0,true);
 assert.deepEqual(B.choose(g,'Aldric',{mode:'thorn',token:'turn-1'}),{mode:'thorn',token:'turn-1'});
 assert.equal(B.choose(g,'Aldric',{mode:'vine',token:'turn-1'}).error.length>0,true);
 const stale=structuredClone(g);stale.statusActivation33627.livingArrow1061.mode='vine';
 B.preserve(g,stale);assert.equal(B.current(stale,'Aldric').mode,'thorn');
 g.equippedInstances1061.Aldric.Weapon.instanceId='second';
 assert.equal(B.current(g,'Aldric'),null);
 S.heroEnd(g,'Aldric',{token:'turn-1'});
 assert.deepEqual(start(g,'same-round-extra'),{token:'same-round-extra',round:2,instanceId:'second',mode:null});
 assert.equal(g.actions,3);
});
test('Ancient Wisdom adds one equipped Attack and Range, and Living Arrow distinguishes Bow Attacks from spells',()=>{
 const g=game();start(g,'turn');B.choose(g,'Aldric',{mode:'thorn',token:'turn'});
 const plan=B.attack(g,'Aldric',{tileKey:'3,0',basic:true});
 assert.deepEqual(plan,{mode:'thorn',token:'turn',weaponId:'EQ052'});
 assert.equal(B.attack(g,'Aldric',{tileKey:'4,0',basic:true}),null);
 assert.equal(B.attack(g,'Aldric',{tileKey:'1,0',card:{...shot,traits:'Arcane; Spell'}}),null);
 assert.deepEqual(B.attack(g,'Aldric',{tileKey:'3,0',card:shot}),{...plan,cardId:'H005-001',cardUid:'held'});
 assert.deepEqual(B.attack(g,'Aldric',{tileKey:'0,0',card:{...shot,id:'H005-004',range:'Your Location'}}),
  {...plan,cardId:'H005-004',cardUid:'held'});
 assert.equal(B.damage(3,plan),5);
 assert.equal(A.preview(g,'Aldric',{key:'0,0',id:'hostile-palisade'}).breakdown.equipment,6);
 g.conditions=['Disarmed'];
 assert.equal(B.attack(g,'Aldric',{tileKey:'1,0',basic:true}),null);
 assert.equal(B.wisdom(g,'Aldric'),0);
});
test('Living Arrow Bloom targets one living allied Hero at the attacked Location and respects recovery caps',()=>{
 const g=game();
 start(g,'turn');B.choose(g,'Aldric',{mode:'bloom',token:'turn'});
 g.lyra.hp=S.maxHp(g,'Lyra')-1;
 const plan=B.attack(g,'Aldric',{tileKey:'1,0',basic:true});
 assert.deepEqual(B.settle(g,'Aldric',plan,{tileKey:'1,0',eventId:'shot'}),{pending:true});
 const choiceId=H.passiveChoices(g,'Aldric')[0].id;
 assert.ok(H.resolveChoice(g,'Aldric',{choiceId,targetHero:'Aldric'}).error);
 assert.ok(H.resolveChoice(g,'Aldric',{choiceId,accept:false}).error);
 assert.deepEqual(H.resolveChoice(g,'Aldric',{choiceId,targetHero:'Lyra'}),
  {hero:'Lyra',heal:1,pendingChoices:false,entryPending:false});
 assert.equal(g.lyra.hp,S.maxHp(g,'Lyra'));assert.equal(g.seraphine.hp,1);
 g.lyra.hp=1;g.seraphine.hp=0;
 assert.deepEqual(B.settle(g,'Aldric',plan,{tileKey:'1,0',eventId:'later-shot'}),{hero:'Lyra',heal:2});
 assert.equal(g.lyra.hp,3);assert.equal(g.seraphine.hp,0);
});
test('Living Arrow Thorn is added after Armor on a paid hostile object Attack',()=>{
 const g=game();start(g,'turn');
 const target={id:'hostile-test',key:'0,0',kind:'Barricade',destructible:true,hostile:true,hp:10,armor:30};
 W.state(g).pieces=[target];
 const args={kind:'attackPiece',id:target.id},options={attackValue:()=>9};
 assert.ok(W.interact(g,'Aldric',args,options).error);
 assert.equal(g.actions,3);assert.equal(target.hp,10);
 B.choose(g,'Aldric',{mode:'thorn',token:'turn'});
 assert.deepEqual(W.interact(g,'Aldric',args,options),{cost:1,damage:2,defeated:false,pieceId:target.id,livingArrow:'thorn'});
 assert.equal(g.actions,2);assert.equal(target.hp,8);
});
