'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const R=require('../public/garruk-rage-beyond-death-1061.js');
const A=require('../public/enemy-hero-attack-v1074.js');
const W=require('../public/enemy-world-v1074.js');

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

test('LT147 Rage Beyond Death applies Garruk’s separate Ember point without crossing the Earthshaker threshold',()=>{
 const g=game(),source=g.tiles['0,0'].enemies[0],target=g.tiles['2,0'].enemies[0];
 target.armor=8;
 g.inventory={Garruk:[{id:'LT147',kind:'loot',qty:1}]};
 const messages=[],receipt=R.resolve(g,{...loss,targetId:'target'},{log:message=>messages.push(message)});
 assert.equal(receipt.attack.damage,5);
 assert.equal(receipt.attack.earthshaker,undefined);
 assert.equal(receipt.attack.after,34);
 assert.equal(source.hp,40);
 assert.equal(target.hp,34);
 assert.equal(g.heroRuntimeStates.Garruk.hp,1);
 assert.equal(g.heroRuntimeStates.Garruk.actions,0);
 assert.equal(g.explosiveCrossbow1061[receipt.attack.copy],true);
 assert.deepEqual(receipt.attack.dragonfire,g[W.dragonfireField].Garruk);
 assert.equal(receipt.attack.dragonfire.eventId,loss.lossId);
 assert.equal(receipt.attack.dragonfire.enemyUid,W.find(g,target,false).uid);
 assert.equal(W.dragonfireAvailable(g,'Garruk'),false);
 assert.match(messages.join('\n'),/Dragonfire Ember: Garruk deals 1 additional damage to target/);
 assert.match(messages.join('\n'),/Basic Attack deals 5 damage to target/);
 assert.equal(R.resolve(g,{...loss,targetId:'target'}),null);
});

test('LT147 Rage Beyond Death leaves an ally’s Ember alone and does not spend Garruk’s held copy after a skipped or lethal shot',()=>{
 const item={id:'LT147',kind:'loot',qty:1};
 const ally=game();
 ally.partyHeroes.push('Lyra');
 ally.lyra={hp:9};
 ally.inventory={Lyra:[item]};
 assert.equal(R.resolve(ally,{...loss,targetId:'target'}).attack.dragonfire,undefined);
 assert.equal(W.dragonfireAvailable(ally,'Lyra'),true);
 for(const targetId of [null,'target']){
  const g=game(),target=g.tiles['2,0'].enemies[0];
  g.inventory={Garruk:[item]};
  target.hp=1;
  let kills=0;
  const receipt=R.resolve(g,{...loss,targetId},{credit:()=>kills++});
  assert.equal(receipt.attack?.dragonfire,undefined);
  assert.equal(W.dragonfireAvailable(g,'Garruk'),true);
  assert.equal(g[W.dragonfireField],undefined);
  assert.equal(g.heroRuntimeStates.Garruk.hp,1);
  assert.equal(kills,targetId?1:0);
 }
});
