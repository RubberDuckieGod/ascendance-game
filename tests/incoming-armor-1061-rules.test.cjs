'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const S=require('../public/status-rules-33627.js');

function fixture(id){
 return {round:3,partyHeroes:['Aldric','Lyra'],hero:{x:0,y:0},hp:9,conditions:[],
  lyra:{hp:8,x:0,y:0,conditions:[]},campaign:{instanceId32537:'armor',currentQuest:'Q003'},
  equipped:{Aldric:{Armor:id},Lyra:{Armor:null}}};
}

test('Studded Leather prevents exactly one incoming damage per round, before conditions',()=>{
 const g=fixture('EQ083');
 g.conditions=['Protected'];
 assert.equal(S.heroDamage(g,'Aldric',2),1);
 assert.equal(S.armorDefenseReady1061(g,'Aldric','EQ083'),true);
 assert.equal(S.has(g,'Protected'),false);
 g.conditions=['Protected'];
 assert.equal(S.heroDamage(g,'Aldric',1),0);
 assert.equal(S.has(g,'Protected'),true);
 assert.equal(S.armorDefenseReady1061(g,'Aldric','EQ083'),false);
 assert.equal(S.heroDamage(g,'Aldric',1),0);
 assert.equal(S.has(g,'Protected'),false);
 assert.equal(S.heroDamage(g,'Aldric',1),1);
 assert.equal(S.heroDamage(g,'Lyra',1),1);
 g.round++;
 assert.equal(S.heroDamage(g,'Aldric',1),0);
 assert.equal(g.hp,7);
});

test('Reinforced applies to real status ticks and keeps a spent legacy marker',()=>{
 const g=fixture('EQ083');
 g.conditions=['Bleeding','Burning'];
 const start=S.heroStart(g,'Aldric',{token:'activation',baseActions:3});
 assert.equal(start.events.find(event=>event.status==='Bleeding')?.amount,0);
 const restored=structuredClone(g);
 const end=S.heroEnd(restored,'Aldric',{token:'activation'});
 assert.equal(end.events.find(event=>event.status==='Burning')?.amount,1);
 assert.equal(restored.hp,8);
 const legacy=fixture('EQ083');legacy.equipmentLoot33612={'eq083:round':3,other:true};
 assert.equal(S.heroDamage(legacy,'Aldric',1),1);
 const intoNewQuest=structuredClone(legacy);
 intoNewQuest.campaign.currentQuest='Q004';
 S.preserveArmorDefense1061(legacy,intoNewQuest,{freshAttempt:true});
 assert.equal(S.heroDamage(intoNewQuest,'Aldric',1),0);
 assert.equal(intoNewQuest.equipmentLoot33612.other,true);
});

test('EQ083 accepts only a physical held mandatory self-damage card and its exact discard transition',()=>{
 for(const [hero,id,cost] of [['Malachar','H011-012',1],['Garruk','H012-002',1],['Garruk','H012-012',1],['Garruk','H012-019',2],['Veyra','H013-012',1]]){
  const card={id,uid:id+':physical:1',speed:'Action',cost},other={...card,uid:id+':physical:2'};
  const before={hand:[card,other],discard:[]},after={hand:[other],discard:[card]};
  assert.equal(S.reinforcedDamageCard1061(hero,before,after),card);
  assert.equal(S.reinforcedDamageCard1061('Aldric',before,after),null);
  assert.equal(S.reinforcedDamageCard1061(hero,before,{...after,hand:[card,other]}),null);
  assert.equal(S.reinforcedDamageCard1061(hero,before,{...after,deck:[card]}),null);
  assert.equal(S.reinforcedDamageCard1061(hero,before,{...after,discard:[card,card]}),null);
  assert.equal(S.reinforcedDamageCard1061(hero,before,{...after,discard:[{...card,id:'H011-015'}]}),null);
 }
});

test('EQ083 prevents the canonical Tempest Pressure hit and persists through its duplicate entry',()=>{
 const H=require('../public/healing-summons-rules-33627.js');
 const g=fixture('EQ083');
 Object.assign(g.campaign,{currentQuest:'Q060',activeEvent:'WE020',c5Doomtide:6});
 g.tiles={'0,0':{id:'L198',terrain:'Coast',revealed:true,enemies:[]}};
 assert.deepEqual(H.q060TempestEntry(g,'Aldric','0,0',{random:()=>0}),{round:3,die:1,damage:0});
 assert.equal(g.hp,9);
 assert.equal(g.armorDefense1061.rounds.EQ083,3);
 assert.equal(H.q060TempestEntry(g,'Aldric','0,0',{random:()=>0}),null);
 assert.equal(S.heroDamage(g,'Aldric',1),1);
 assert.equal(g.hp,8);
});
