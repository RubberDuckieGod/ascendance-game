'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const R=require('../public/garruk-rage-beyond-death-1061.js');
const A=require('../public/enemy-hero-attack-v1074.js');

function game(){
 const goblin=(id,key)=>({id,roomEnemyId3301:key,name:key,hp:40,max:40,armor:3,conditions:[]});
 const tile=(edges,enemies)=>({id:'L001',edges,enemies});
 return {partyHeroes:['Garruk'],phase:'Enemy Phase',round:4,xp:{Garruk:11900},levels:{Garruk:15},
  heroRuntimeStates:{Garruk:{x:0,y:0,hp:5,actions:0,conditions:[]}},
  equipped:{Garruk:{Weapon:'EQ054'}},equippedInstances1061:{Garruk:{Weapon:{id:'EQ054',instanceId:'physical-crossbow'}}},
  campaign:{instanceId32537:'rage-proof',currentQuest:'Q003',day:1},tiles:{
   '0,0':tile({E:true},[goblin('E001','source'),goblin('E006','elite')]),
   '1,0':tile({W:true,E:true},[]),
   '2,0':tile({W:true,E:true},[goblin('E001','target')]),
   '3,0':tile({W:true},[goblin('E001','beyond-range')]),
  }};
}
const loss={sourceId:'source',lossId:'current-lethal-hit',before:5,damage:6};

test('Rage Beyond Death keeps its free Heavy Crossbow shot within Long Range, then unloads the exact copy',()=>{
 const g=game();
 assert.deepEqual(R.targets(g).map(row=>row.id),['source','elite','target']);
 assert.equal(R.resolve(g,{...loss,targetId:'beyond-range'}),null);
 assert.equal(R.resolve(g,{...loss,damage:4,targetId:'target'}),null);
 assert.equal(R.used(g),false);
 const priorAttack=A.preview(g,'Garruk',{key:'2,0'}).attackValue;
 const receipt=R.resolve(g,{...loss,targetId:'target'});
 assert.equal(receipt.attack.damage,priorAttack+4-1);
 assert.equal(receipt.attack.copy,'EQ054:copy:physical-crossbow');
 assert.equal(g.explosiveCrossbow1061[receipt.attack.copy],true);
 assert.equal(g.heroRuntimeStates.Garruk.hp,1);
 assert.equal(g.heroRuntimeStates.Garruk.actions,0);
 assert.equal(g.tiles['0,0'].enemies[0].hp,39);
 assert.equal(g.tiles['0,0'].enemies[1].hp,40);
 assert.equal(R.resolve(g,{...loss,before:1,targetId:'source'}),null);
 const next=structuredClone(g);delete next[R.field];R.preserve(g,next);
 assert.deepEqual(next[R.field],receipt);
 next.campaign.day++;R.preserve(g,next);
 assert.equal(R.used(next),false);
});

test('An unloaded Heavy Crossbow prevents the shot without preventing Garruk’s survival',()=>{
 const g=game(),copy=A.reloadableCrossbow(g,'Garruk','EQ054').copy;
 g.explosiveCrossbow1061={[copy]:true};
 assert.equal(R.targets(g).length,0);
 assert.equal(R.resolve(g,{...loss,targetId:'source'}),null);
 const receipt=R.resolve(g,loss);
 assert.equal(receipt.attack,undefined);
 assert.equal(g.heroRuntimeStates.Garruk.hp,1);
 assert.equal(g.tiles['0,0'].enemies[0].hp,40);
 assert.equal(g.explosiveCrossbow1061[copy],true);
 assert.equal(R.used(g),true);
});
