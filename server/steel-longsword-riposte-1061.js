'use strict';

const World=require('../public/enemy-world-v1074.js');
const Status=require('../public/status-rules-33627.js');
const {hitFromActivation}=require('./dragonfire-counter-1061.js');
const {enemyEntryRoute}=require('./dragonfire-overwatch-1061.js');

const record=value=>!!value&&typeof value==='object'&&!Array.isArray(value);
const points=value=>Number.isSafeInteger(value)&&value>=0;

function verify(game,hero,hit,{withRules=(_,apply)=>apply(),immediateEnemyId=null}={}){
 const immediate=immediateEnemyId!==null;
 const {enemyId,enemyKey,enemyHpBefore,hitId,heroHpBefore,heroHpAfter,route,beforeState,heroConditions,enemyConditions}=hit||{};
 const source=typeof enemyId==='string'&&enemyId.length<=200&&World.find(game,enemyId,false);
 const printed=source&&World.C.byId[World.enemyId(source.en)];
 if(!printed||source.en.roomEnemyId3301!==enemyId||immediate&&immediateEnemyId!==enemyId||typeof hitId!=='string'||!hitId||hitId.length>300||
    !hitFromActivation(game,{enemy:source.en,printed},hitId,immediate)||World.B.attackKind(printed,0)==='ranged'){
  return {error:'Riposte needs the original attacker’s current melee turn.'};
 }
 const unit=Status.body(game,hero),max=unit&&Math.max(Number(unit.hp),Status.maxHp(game,hero));
 if(!World.party(game).includes(hero)||!points(heroHpBefore)||heroHpBefore===0||heroHpBefore>max||
    heroHpBefore!==heroHpAfter||hit.melee!==true||enemyKey!==World.key(Status.position(game,hero))){
  return {error:'Riposte requires a resolved melee Attack that dealt no damage in the Hero’s Location.'};
 }
 const path=route===undefined?null:enemyEntryRoute(game,enemyId,route);
 if((route!==undefined||source.key!==enemyKey)&&path?.at(-1)!==enemyKey){
  return {error:'Riposte requires the original Enemy’s valid entry into the Hero’s Location.'};
 }
 const maxEnemy=Math.max(Number(source.en.hp),Number(source.en.max||0),Number(source.en.maxHp||0),Number(printed.hp||0));
 const activation=Number(hitId.split('/')[0].split(':').at(-1));
 if(!points(enemyHpBefore)||enemyHpBefore===0||enemyHpBefore>maxEnemy||!record(beforeState)||
    beforeState.activationSerial!==activation||beforeState.activationToken!==hitId.split('/')[0]||
    !Array.isArray(heroConditions)||!Array.isArray(enemyConditions)){
  return {error:'Riposte needs the existing Enemy Health and activation checkpoint.'};
 }
 const trial=structuredClone(game),target=World.find(trial,enemyId,false),enemy=target.en,actor=Status.body(trial,hero);
 if(!immediate)trial.phase='World Phase';
 Object.assign(actor,{hp:heroHpAfter,conditions:structuredClone(heroConditions)});
 Object.assign(enemy,{hp:enemyHpBefore,conditions:structuredClone(enemyConditions),enemyState1074:structuredClone(beforeState)});
 if(target.key!==enemyKey){
  target.t.enemies=target.t.enemies.filter(row=>row!==enemy);
  (trial.tiles[enemyKey].enemies??=[]).push(enemy);
 }
 const result=withRules(trial,()=>World.steelLongswordRiposte(trial,hero,enemy,hit,{immediate}));
 if(!result)return {error:'Riposte requires an eligible Hero wearing Steel Longsword with an unused Riposte this round.'};
 return {...result,credited:result.defeated&&!source.en.noXp1074&&!source.en.noLoot1074&&!source.en._killOwner32521};
}

module.exports={verify};
