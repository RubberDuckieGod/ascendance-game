'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const rules=require('../public/healing-summons-rules-33627.js');

const cardId='H016-012';
const cardUid='cleanse-played';
const play=(g,overrides={})=>rules.playCard(g,'Asha',{cardId,cardUid,targetHero:'Aldric',condition:'Bleeding',...overrides});

function fixture(){
 const card=(uid)=>({id:cardId,uid,name:'Cleansing Smoke',cost:1});
 return {
  phase:'Hero Phase',round:3,activeHero:'Asha',partyHeroes:['Asha','Aldric'],campaign:{currentQuest:'Q003'},
  hero:{x:0,y:0},hp:5,actions:2,conditions:[{name:'SE003',source:'Raider'},'Poisoned','Inspired'],
  statusDurations33628:{SE003:{round:3},Poisoned:{round:2}},
  heroRuntimeStates:{Asha:{x:0,y:0,hp:8,actions:3,conditions:[],hand:[card('cleanse-spare'),card(cardUid)],discard:[]}},
  tiles:{'0,0':{name:'Here',edges:{E:true},enemies:[]},'1,0':{name:'Nearby',edges:{W:true},enemies:[]}}
 };
}

test('H016-012 removes the selected saved Status and its duration while charging the exact card once',()=>{
 const g=fixture(),asha=g.heroRuntimeStates.Asha;
 const result=play(g);
 assert.equal(result.error,undefined);
 assert.equal(result.cost,1);
 assert.deepEqual(g.conditions,['Poisoned','Inspired']);
 assert.deepEqual(g.statusDurations33628,{Poisoned:{round:2}});
 assert.equal(g.hp,5);
 assert.equal(g.actions,2);
 assert.equal(asha.actions,2);
 assert.deepEqual(asha.hand.map(card=>card.uid),['cleanse-spare']);
 assert.deepEqual(asha.discard.map(card=>card.uid),[cardUid]);

 const before=structuredClone(g);
 assert.ok(play(g,{condition:'Poisoned'}).error);
 assert.deepEqual(g,before);
});

test('H016-012 honors specific cure requirements and Cursed’s block on other removal',()=>{
 for(const condition of ['Crippled','Frozen','Cursed','Diseased','Infected']){
  const g=fixture();
  g.conditions=[condition,'Poisoned','Inspired'];
  const before=structuredClone(g);
  assert.ok(play(g,{condition}).error,`${condition} has a specific cure`);
  assert.deepEqual(g,before);
  if(condition==='Cursed'){
   assert.ok(play(g,{condition:'Poisoned'}).error);
   assert.deepEqual(g,before);
  }else{
   assert.equal(play(g,{condition:'Poisoned'}).error,undefined);
   assert.deepEqual(g.conditions,[condition,'Inspired']);
  }
 }
});

test('H016-012 can target a Downed Hero here and leaves the Hero Downed at zero Health',()=>{
 const g=fixture();
 g.hp=0;
 g.campaign.heroFates={Aldric:{status:'Downed'}};
 const result=play(g);
 assert.equal(result.error,undefined);
 assert.equal(g.hp,0);
 assert.equal(g.campaign.heroFates.Aldric.status,'Downed');
 assert.deepEqual(g.conditions,['Poisoned','Inspired']);
});

test('H016-012 preserves the hand and Actions when the target, Status or payment is ineligible',()=>{
 for(const invalid of ['adjacent','beneficial','missing','attack-only Actions','removed']){
  const g=fixture(),args={};
  if(invalid==='adjacent')g.hero.x=1;
  if(invalid==='beneficial')args.condition='Inspired';
  if(invalid==='missing')args.condition=undefined;
  if(invalid==='attack-only Actions')g.heroRuntimeStates.Asha.attackOnlyActions=3;
  if(invalid==='removed')g.campaign.heroFates={Aldric:{status:'Lost'}};
  const before=structuredClone(g);
  assert.ok(play(g,args).error,invalid);
  assert.deepEqual(g,before);
 }
});
