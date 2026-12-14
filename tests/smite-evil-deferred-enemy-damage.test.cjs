'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const W = require('../public/enemy-world-v1074.js');
const S = require('../public/status-rules-33627.js');
const T = require('../public/temporal-stasis-1061.js');

function source(file, startName, endName) {
 const script = fs.readFileSync(path.join(__dirname, '../public', file),'utf8');
 const start = script.indexOf(startName);
 const end = script.indexOf(endName, start + 1);
 assert.ok(start >= 0 && end > start, startName);
 return script.slice(start,end);
}

function fireBombCheckpoint(hp) {
 const caster = {hp:10,actions:2,x:0,y:0,conditions:[],hand:[
  {id:'H004-011',uid:'physical-temporal-stasis',name:'Temporal Stasis',speed:'Reaction',cost:2},
 ],discard:[]};
 const game = {round:2,phase:'Enemy Phase',activeHero:'Lyra',partyHeroes:['Lyra','Vaelis','Seraphine'],
  lyra:{hp,x:1,y:0,actions:3,conditions:[]},seraphine:{hp:10,x:0,y:0,actions:3,conditions:[]},
  heroRuntimeStates:{Vaelis:caster},equipped:{},campaign:{instanceId32537:'q007-firestarter',day:1,currentQuest:'Q007',activeEvent:'WE003'},
  tiles:{'0,0':{id:'L047',name:'Merchant Caravan',terrain:'Road',revealed:true,edges:{E:true},enemies:[]},
   '1,0':{id:'L001',name:'Forest Path',terrain:'Forest',revealed:true,edges:{W:true},enemies:[]}}};
 W.apply(game,{type:'spawn',enemyId:'E014',key:'0,0',count:1,sourceId:'EN007',sourceUid:'burning-cart',ability:'EN007.Setup'});
 const [firestarter]=game.tiles['0,0'].enemies;
 const target={id:'Lyra',hp,key:'1,0'};
 const plan=W.A.actionPlan(W.context(game,firestarter),target);
 assert.ok(plan.replaceBasic);
 assert.ok(plan.effects.some(effect=>effect.sourceUid===W.uid(game,firestarter)&&effect.ability==='E014.FireBomb'&&effect.key==='1,0'));
 W.applyPlan(game,firestarter,plan);
 game.phase='Hero Phase';game.round=3;
 return {game,firestarter,caster};
}

for(const {title,hp,accept,loss} of [
 {title:'partial Health loss on accepted Stasis',hp:2,accept:true,loss:1},
 {title:'full prevention on accepted Stasis',hp:1,accept:true,loss:0},
 {title:'actual damage and normal Hero fate after declining Stasis',hp:2,accept:false,loss:2},
]) test(`H006-003 authored Fire Bomb keeps its exact Enemy receipt after ${title}`, async () => {
 const {game,firestarter,caster}=fireBombCheckpoint(hp),reprisals=[],fates=[];
 const pending=[];
 const browser={W,S,G:()=>game,pending,log(){},window:{ascTemporalStasis1061:T,
  damageHeroBy:(hero,amount)=>S.damage(S.body(game,hero),amount)},heroCurrentHp:hero=>S.body(game,hero).hp,
  temporalStasisWindow1061:(_game,en,target)=>{
   const plan=T.option(game,target);
   return plan?{game,en,target,plan}:null;
  },
  approveTemporalStasis1061:async (current,hit)=>accept?()=>!!T.play(game,current.target,current.plan.cardUid,hit):null,
  queueStormwoven:(...args)=>reprisals.push(args),options:()=>({}),sourceEffects:(enemy,hook)=>fates.push([enemy,hook]),g:game};
 vm.createContext(browser);
 vm.runInContext(source('enemy-runtime-v1074.js','function abilityHeroDamage1061(', 'async function boneProtectionToll1071('),browser);
 vm.runInContext(source('index.html','function enemyDamagedHeroThisRound(', 'function chooseHarmfulHeroAtSeraphine('),browser);
 W.heroStart(game,'Lyra',{token:'lyra-q007-round3',damageHero:browser.abilityHeroDamage1061});
 const [queued]=pending;
 assert.equal(pending.length,1);
 assert.equal(game.lyra.hp,hp);
 assert.equal(firestarter.heroDamageRecipients1061,undefined);
 assert.deepEqual([queued.effect.sourceId,queued.effect.sourceUid,queued.effect.targetId,queued.effect.round],
  ['E014',W.uid(game,firestarter),'Lyra',3]);
 await browser.settleAbilityStasis1061(queued);
 assert.equal(game.lyra.hp,hp-loss);
 assert.equal(caster.actions,accept?0:2);
 assert.deepEqual(caster.discard.map(card=>card.uid),accept?['physical-temporal-stasis']:[]);
 assert.deepEqual(fates,accept?[]:[[firestarter,'heroDefeat']]);
 assert.equal(reprisals.length,Number(loss>0));
 assert.equal(W.key(S.position(game,'Seraphine')),'0,0');
 assert.equal(W.find(game,firestarter,false)?.key,'0,0');
 assert.equal(game.seraphine.actions,3);
 assert.equal(game.round,3);
 assert.deepEqual(firestarter.heroDamageRecipients1061,loss?{round:3,heroes:['Lyra']}:undefined);
 assert.equal(browser.enemyDamagedHeroThisRound(firestarter),loss>0);
});
