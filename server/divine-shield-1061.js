'use strict';

const H=require('../public/healing-summons-rules-33627.js');
const W=require('../public/enemy-world-v1074.js');
const {hitFromActivation}=require('./dragonfire-counter-1061.js');
const {enemyEntryRoute}=require('./dragonfire-overwatch-1061.js');
const {commandedAttack}=require('./steel-longsword-riposte-1061.js');
const {hero,cost}=H.divineShield1061;
const proofField='divineShieldProof1061';

function offer(game,witness,{immediateEnemy,spent=[]}={}){
 const {defender,enemyId,enemyKey,hitId,route,command,cardUid}=witness;
 if(typeof enemyId!=='string'||typeof hitId!=='string'||hitId.length>300||typeof cardUid!=='string')return null;
 const entry=W.find(game,enemyId),tile=game.tiles?.[enemyKey],printed=entry&&W.C.get(W.enemyId(entry.en));
 if(!printed||entry.en.roomEnemyId3301!==enemyId||!tile||tile.revealed===false||tile.unrevealed||tile.faceDown)return null;
 const source={enemy:entry.en,key:entry.key,printed},trial=structuredClone(game);
 const defenderKey=W.key(W.S.position(game,defender));
 let order;
 if(command!==undefined){
  if(route!==undefined||!command||typeof command!=='object')return null;
  order=commandedAttack(game,trial,source,defender,{...witness,heroKey:defenderKey},immediateEnemy);
  if(!order)return null;
 }else if(immediateEnemy&&enemyId!==immediateEnemy||!hitFromActivation(game,source,hitId,!!immediateEnemy)||
     (route===undefined?enemyKey!==entry.key:enemyEntryRoute(game,enemyId,route)?.at(-1)!==enemyKey))return null;
 const body=W.S.body(trial,hero);
 if(!body||W.heroEffects(trial,defender,'suppressDefense').length)return null;
 for(const payment of spent){
  const index=body.hand.findIndex(card=>card.uid===payment.cardUid);
  if(index<0)return null;
  body.hand.splice(index,1);
  body.actions-=payment.cost;
 }
 const held=H.divineShieldOffer1061(trial,defender,cardUid);
 if(!held||held.tileKey!==defenderKey)return null;
 const context=W.context(trial,entry.en),distance=W.B.distance(context,enemyKey,defenderKey);
 if(distance>W.B.attackRange(context,context.enemy,enemyKey,defenderKey,distance,
     Math.max(Number(context.enemy.range)||0,Number(order?.range)||0)))return null;
 return {cardUid,defender,enemyId,enemyKey,hitId,cost};
}
function settle(game,proof,witness){
 const {resolved,damage,hpBeforeRecovery,hpAfterRecovery}=witness;
 if(witness.hitId!==proof.hitId||typeof resolved!=='boolean')return null;
 if(!resolved)return {resolved:false};
 const unit=W.S.body(game,proof.defender),limit=Math.max(Number(unit?.hp)||0,W.S.maxHp(game,proof.defender));
 if(![damage,hpBeforeRecovery,hpAfterRecovery].every(value=>Number.isSafeInteger(value)&&value>=0)||
    hpBeforeRecovery>limit||hpAfterRecovery>limit||hpAfterRecovery<hpBeforeRecovery||
    hpAfterRecovery-hpBeforeRecovery>(damage===0&&hpBeforeRecovery>0?1:0))return null;
 return {resolved:true,damage,hpBeforeRecovery,hpAfterRecovery};
}
module.exports={offer,settle,proofField};
