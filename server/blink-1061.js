'use strict';

const Blink=require('../public/blink-1061.js');
const W=require('../public/enemy-world-v1074.js');
const {hitFromActivation}=require('./dragonfire-counter-1061.js');
const {enemyEntryRoute}=require('./dragonfire-overwatch-1061.js');
const {commandedAttack}=require('./steel-longsword-riposte-1061.js');
const {applyPriorArcaneReactions}=require('./arcane-barrier-1061.js');

function offer(game,request,{immediateEnemy,prior=[],priorPosition}={}){
 const {enemyId,enemyKey,hitId,from,cardUid,route,command}=request;
 if(typeof hitId!=='string'||hitId.length>300||typeof cardUid!=='string'||
    typeof enemyId!=='string'||!game.tiles?.[enemyKey])return null;
 const entry=W.find(game,enemyId,false),printed=entry&&W.C.get(W.enemyId(entry.en));
 if(!printed||entry.en.roomEnemyId3301!==enemyId)return null;
 const trial=structuredClone(game),source={enemy:entry.en,key:entry.key,printed};
 if(!applyPriorArcaneReactions(trial,prior,priorPosition))return null;
 if(from!==W.key(W.S.position(trial,Blink.hero)))return null;
 let ordered;
 if(command!==undefined){
  if(route!==undefined||!command||typeof command!=='object')return null;
  ordered=commandedAttack(game,trial,source,Blink.hero,{...request,heroKey:from},immediateEnemy);
  if(!ordered)return null;
 }else if(immediateEnemy&&immediateEnemy!==enemyId||!hitFromActivation(game,source,hitId,!!immediateEnemy)||
    (route===undefined?entry.key!==enemyKey:enemyEntryRoute(game,enemyId,route)?.at(-1)!==enemyKey))return null;
 const row=W.find(trial,enemyId,false);
 if(row.key!==enemyKey){
  row.t.enemies=row.t.enemies.filter(enemy=>enemy!==row.en);
  (trial.tiles[enemyKey].enemies??=[]).push(row.en);
 }
 const context=W.context(trial,row.en),range=Math.max(Number(context.enemy.range)||0,Number(ordered?.range)||0);
 if(!ordered&&!W.A.actionPlan(context,W.B.chooseTarget(context)).attacks.length)return null;
 const distance=W.B.distance(context,enemyKey,from);
 if(distance>range||distance>W.B.attackRange(context,context.enemy,enemyKey,from,distance,range))return null;
 const plan=Blink.offer(trial,cardUid);
 const deckTop=W.S.body(trial,Blink.hero)?.deck?.[0]?.uid;
 return plan&&{...plan,hitId,enemyId,options:plan.options.map(option=>{
  const to=W.B.distance(context,enemyKey,option.tileKey);
  const endsAttack=to>range||to>W.B.attackRange(context,context.enemy,enemyKey,option.tileKey,to,range);
  return {...option,endsAttack,...(option.arcane&&deckTop?{drawUid:deckTop}:{})};
 })};
}

module.exports={offer};
