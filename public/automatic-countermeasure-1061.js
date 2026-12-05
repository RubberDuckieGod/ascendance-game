// H010-018 — Automatic Countermeasure, Ascendance Hero Deck Cards row 202.
(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const api=factory(()=>node?require('./enemy-world-v1074.js'):root.ascEnemyWorld1074);
 if(node)module.exports=api;else root.ascAutomaticCountermeasure1061=api;
})(globalThis,world=>{
 'use strict';
 const hero='Mira',cardId='H010-018',proofField='automaticCountermeasureProof1061';
 function offer(game,enemy,route,turn,cardUid){
  const W=world(),S=W.S,actor=S.body(game,hero),entry=W.find(game,enemy,false);
  const to=route?.at(-1),from=route?.at(-2);
  if(!game?.partyHeroes?.includes(hero)||game.campaign?.downtime||game.campaign?.campaignEnded||!(actor?.hp>0)||
     S.actionError(actor,{duringTurn:false})||!entry||typeof turn!=='string'||!from||from===to||entry.key!==to||
     to!==W.key(S.position(game,hero))||!W.openRevealedConnection(game,from,to))return null;
  const enemyId=entry.en.roomEnemyId3301||entry.uid,key=JSON.stringify([turn,enemyId,route]);
  if(W.state(game).receipts.miraCounterEntries1061?.[enemyId]===key)return null;
  const cards=(actor.hand||[]).filter(card=>card?.id===cardId&&card.cost===0&&card.speed==='Reaction'&&
   typeof card.uid==='string'&&card.uid&&(cardUid===undefined||card.uid===cardUid));
  const card=cardUid===undefined?cards[0]:cards.length===1?cards[0]:null;
  return card?{cardUid:card.uid,enemyId,from,to,turn,key}:null;
 }
 function play(game,enemy,route,turn,cardUid,context={}){
  const receipt=offer(game,enemy,route,turn,cardUid);
  if(!receipt)return null;
  const W=world(),actor=W.S.body(game,hero),entry=W.find(game,enemy,false),index=actor.hand.findIndex(card=>card.uid===cardUid);
  (actor.discard??=[]).push(actor.hand.splice(index,1)[0]);
  (W.state(game).receipts.miraCounterEntries1061??={})[receipt.enemyId]=receipt.key;
  const hpBefore=Number(enemy.hp),heroHpBefore=Number(actor.hp);
  const frame={attackerId:hero,attackerKind:'hero',isAttack:false,weaponAttack:false,sourceId:cardId};
  const result=W.damageEnemy(game,enemy,2,frame,{...context,vampiricLongsword:false});
  const weapon=W.vampiricSwordCopy(game,hero);
  const effects=weapon&&W.vampiricLongswordFollowThrough(game,enemy,hero,result.damage,frame,{...context,vampiricTurn:turn});
  const hpAfter=Number(enemy.hp),credited=hpAfter===0&&!enemy._killOwner32521&&!enemy.noXp1074&&!enemy.noLoot1074;
  if(credited){
   enemy._killOwner32521=enemy._heroKillCredited32519=hero;
   const kills=game.heroKills3259??={};kills[hero]=Number(kills[hero]||0)+1;
  }
  if(hpAfter===0)entry.t.enemies=entry.t.enemies.filter(unit=>unit!==enemy);
  context.log?.(`Automatic Countermeasure: ${enemy.name} suffers ${result.damage} damage before continuing.`);
  return {...receipt,hpBefore,hpAfter,damage:result.damage,credited,heroHpBefore,heroHpAfter:Number(actor.hp),
   ...(effects?{vampiric:{weapon,effects}}:{})};
 }
 return {hero,cardId,proofField,offer,play};
});
