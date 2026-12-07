'use strict';

const Roll=require('../public/dodge-roll-1061.js');
const W=require('../public/enemy-world-v1074.js');
const Padding=require('../public/bear-hide-padding-1061.js');
const Protection=require('../public/battlefield-support-v1071.js');
const Bastion=require('../public/aldric-legendary-bastion-1061.js');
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

function order(game,{enemyId,ballistaIndex}){
 if(ballistaIndex!==undefined)return [0,1].includes(ballistaIndex)?W.all(game).length+ballistaIndex:undefined;
 const index=W.all(game).findIndex(({en})=>en.roomEnemyId3301===enemyId);
 return index<0?undefined:index;
}

// A live phase worker can report a completed casualty, but the room uses
// only a hit it can independently prove lethal from its own starting state.
function firstCasualty(game,request){
 const {hero,enemyId,enemyKey,hitId,ballistaIndex}=request;
 const S=W.S,unit=S.body(game,hero);
 if(hero!=='Aldric'||unit?.hp!==1||W.party(game).some(member=>member!==hero&&member!==Roll.hero)||
    Bastion.active(game,hero)||Bastion.lastCitadel.active(game,hero))return null;
 const index=order(game,request);
 if(index!==0||request.route!==undefined||request.command!==undefined||request.legacySpiderling===true)return null;
 let state,attacker;
 if(ballistaIndex!==undefined){
  const shot=W.q010BallistaShot(game,ballistaIndex);
  if(!shot||shot.victim!==hero||shot.sourceId!==enemyId||shot.hitId!==hitId||shot.sourceKey!==enemyKey)return null;
  state=structuredClone(game);
 }else{
  if(game.campaign?.currentQuest!=='Q003'||W.all(game).some(({en})=>W.enemyId(en)!=='E001'))return null;
  const attack=typeof hitId==='string'&&hitId.endsWith('/1')&&attackWitness(game,request,hero);
  if(!attack||attack.distance!==0||!attack.attacks.some(plan=>plan.ability==='E001.BasicAttack'))return null;
  const [x,y]=enemyKey.split(',').map(Number);
  if(Protection.target(game,x,y))return null;
  state=attack.trial;
  attacker=attack.enemy;
 }
 const melee=!!attacker;
 const bearHidePadding=attacker&&(amount=>Padding.reduce(state,hero,attacker,amount,{melee:true}));
 const lost=S.heroDamage(state,hero,1,{damageType:'Physical',isAttack:true,meleeAttack:melee,rangedAttack:!melee,bearHidePadding});
 return lost===1&&S.body(state,hero).hp===0?{hero,enemyId,hitId,index}:null;
}

function projectEarlierCasualties(game,request,certified){
 const index=order(game,request);
 const used=[...(certified?.values()||[])].filter(previous=>previous.index<index);
 if(!used.length)return {game,used};
 const next=structuredClone(game);
 for(const previous of used)W.S.body(next,previous.hero).hp=0;
 return {game:next,used};
}

module.exports={offer,attackWitness,firstCasualty,projectEarlierCasualties};
