'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const Attack=require('../public/enemy-hero-attack-v1074.js');
const Riposte=require('../public/perfect-riposte-1061.js');

function arena(){
 const enemy={id:'E018',roomEnemyId3301:'original-attacker',name:'Goblin Bodyguard',hp:30,armor:3,conditions:[]};
 const game={phase:'World Phase',round:3,partyHeroes:['Lucien'],xp:{Lucien:10400},levels:{Lucien:14},
  campaign:{instanceId32537:'riposte-fixture',currentQuest:'Q004'},
  heroRuntimeStates:{Lucien:{hp:7,maxHp:9,x:0,y:0,actions:0,conditions:[],deck:[],hand:[],discard:[]}},
  equipped:{Lucien:{Weapon:'EQ054',Accessory:[]}},
  tiles:{'0,0':{id:'L001',revealed:true,edges:{E:true},enemies:[]},
   '1,0':{id:'L007',revealed:true,edges:{W:true},enemies:[enemy]}}};
 return {game,enemy};
}
const hit=(heroHpBefore=9,heroHpAfter=7)=>({heroHpBefore,heroHpAfter});

test('Perfect Riposte uses the loaded Heavy Crossbow on the original legal attacker',()=>{
 const {game,enemy}=arena();
 const result=Riposte.resolve(game,'original-attacker',hit(),{eventId:'riposte-once'});
 assert.equal(result.weaponId,'EQ054');
 assert.equal(result.armor,1);
 assert.equal(result.beforeHp,30);
 assert.equal(enemy.hp,result.afterHp);
 assert.ok(result.damage>0);
 assert.equal(Attack.crossbowUnloaded(game,'Lucien'),true);
 assert.equal(game.heroRuntimeStates.Lucien.actions,0);
 assert.equal(Riposte.used(structuredClone(game)),true);
 assert.equal(Riposte.resolve(game,'original-attacker',hit(),{eventId:'repeat'}),null);
});

test('Perfect Riposte rejects excess incoming damage, a stale use, blocked range and unloaded Heavy Crossbow',()=>{
 const {game,enemy}=arena();
 assert.equal(Riposte.plan(game,'original-attacker',hit(9,6)),null);
 assert.equal(Riposte.plan(game,'original-attacker',hit(2,0)),null);
 assert.equal(Riposte.plan(game,'unrelated-attacker',hit(7,7)),null);
 game.tiles['0,0'].edges.E=false;
 assert.equal(Riposte.plan(game,'original-attacker',hit(7,7)),null);
 game.tiles['0,0'].edges.E=true;
 game[Attack.explosiveCrossbowField]={EQ054:true};
 assert.equal(Riposte.resolve(game,'original-attacker',hit(7,7),{eventId:'unloaded'}),null);
 assert.equal(enemy.hp,30);
 assert.equal(Riposte.used(game),false);
});
