'use strict';

const Roll=require('../public/dodge-roll-1061.js');
const W=require('../public/enemy-world-v1074.js');
const {hitFromActivation}=require('./dragonfire-counter-1061.js');
const {enemyEntryRoute}=require('./dragonfire-overwatch-1061.js');
const {commandedAttack}=require('./steel-longsword-riposte-1061.js');
const {legacySpiderlingAttack,legacySpiderlingDeclaredTarget}=require('../room-brace-reaction-1061.js');

function attackWitness(game,request,hero,immediateEnemy=null,redirection,contextOptions){
 const {enemyId,enemyKey,hitId,route,command}=request;
 if(typeof enemyId!=='string'||typeof hitId!=='string'||hitId.length>300)return null;
 const entry=W.find(game,enemyId,false),printed=entry&&W.C.get(W.enemyId(entry.en)),tile=game.tiles?.[enemyKey];
 if(!printed||entry.en.roomEnemyId3301!==enemyId||!tile||tile.revealed===false||tile.unrevealed||tile.faceDown||
    W.S.actionError(entry.en,{duringTurn:true}))return null;
 const source={enemy:entry.en,key:entry.key,printed},trial=structuredClone(game),heroKey=W.key(W.S.position(game,hero));
 const redirected=redirection?.hero===hero&&redirection.sourceId===enemyId&&redirection.hitId===hitId&&redirection.tile===heroKey;
 const declaredTarget=redirected?redirection.victim:hero;
 let ordered;
 if(command!==undefined){
  if(!command||typeof command!=='object'||route!==undefined)return null;
  ordered=commandedAttack(game,trial,source,declaredTarget,{...request,heroKey},immediateEnemy);
  if(!ordered)return null;
 }else if(immediateEnemy&&immediateEnemy!==enemyId||!hitFromActivation(game,source,hitId,!!immediateEnemy)||
    (route===undefined?entry.key!==enemyKey:enemyEntryRoute(game,enemyId,route)?.at(-1)!==enemyKey))return null;
 const row=W.find(trial,enemyId,false);
 if(row.key!==enemyKey){
  row.t.enemies=row.t.enemies.filter(enemy=>enemy!==row.en);
  (trial.tiles[enemyKey].enemies??=[]).push(row.en);
 }
 if(!immediateEnemy)trial.phase='World Phase';
 const context=W.context(trial,row.en,contextOptions),distance=W.B.distance(context,enemyKey,heroKey);
 const attacks=ordered?[ordered]:W.A.actionPlan(context,W.B.chooseTarget(context)).attacks.filter(attack=>attack.targetId===declaredTarget);
 if(!attacks.length)return null;
 const range=Math.max(Number(context.enemy.range)||0,...attacks.map(attack=>Number(attack.range)||0));
 if(distance>W.B.attackRange(context,context.enemy,enemyKey,heroKey,distance,range))return null;
 return {trial,enemy:row.en,context,distance,attacks};
}

function offer(game,request,immediateEnemy,redirection){
 const {enemyId,hitId,cardUid}=request;
 if(typeof cardUid!=='string'||!Roll.offer(game,cardUid))return null;
 if(request.legacySpiderling===true){
  if(immediateEnemy||request.command!==undefined||!declaredSpiderlingAttack(game,request,redirection))return null;
 }else if(!attackWitness(game,request,Roll.hero,immediateEnemy,redirection))return null;
 return {enemyId,hitId,cardUid};
}

function declaredSpiderlingAttack(game,{enemyId,hitId,enemyKey,route},redirection){
 const heroKey=W.key(W.S.position(game,Roll.hero));
 if(!legacySpiderlingAttack(game,enemyId,{hitId,heroKey,enemyKey,route},Roll.hero))return false;
 const redirected=redirection?.hero===Roll.hero&&redirection.sourceId===enemyId&&redirection.hitId===hitId&&redirection.tile===heroKey;
 const expected=redirected?redirection.victim:Roll.hero;
 return legacySpiderlingDeclaredTarget(game,enemyId)===expected;
}

module.exports={offer,attackWitness};
