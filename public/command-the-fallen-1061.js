// H014-018 — Command the Fallen, Ascendance Hero Deck Cards row 282.
(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const api=factory(()=>node?require('./enemy-world-v1074.js'):root.ascEnemyWorld1074,
  ()=>node?require('./battlefield-support-v1071.js'):root.ascBattlefieldSupport1071,
  ()=>node?require('./mechanics-rules-33621.js'):root.ascMechanicsRules33621);
 if(node)module.exports=api;else root.ascCommandTheFallen1061=api;
})(globalThis,(world,battlefield,mechanics)=>{
 'use strict';
 const hero='Mordren',cardId='H014-018',name='Command the Fallen',cost=1;
 const proofField='commandTheFallenProof1061',receiptField='commandTheFallenEntries1061';
 function offer(game,enemy,route,turn,cardUid,entryId){
  const W=world(),S=W.S,unit=S.body(game,hero);
  if(!game?.partyHeroes?.includes(hero)||game.campaign?.downtime||game.campaign?.campaignEnded||
     !(unit?.hp>0)||S.actionError(unit,{duringTurn:false})||S.offBoard(unit)||
     Number(unit.actions||0)-Number(unit.attackOnlyActions||0)<cost||
     typeof turn!=='string'||!turn||!Array.isArray(route)||route.length<2)return null;
  const to=route.at(-1),from=route.at(-2),entry=W.find(game,enemy,false);
  if(!entry||entry.key!==to||!W.openRevealedConnection(game,from,to)||!W.graveBurstSites1061(game,hero).has(to))return null;
  const enemyId=entry.en.roomEnemyId3301||entry.uid,key=JSON.stringify([turn,enemyId,route,entryId??null]);
  if(game.enemyRules1074?.scope===W.scope(game)&&game.enemyRules1074.receipts?.[receiptField]?.[enemyId]===key)return null;
  const hand=unit.hand||[],cards=hand.filter(card=>card?.id===cardId&&Number(card.cost)===cost&&
   card.category==='Attack'&&card.speed==='Reaction'&&
   typeof card.uid==='string'&&card.uid&&(cardUid===undefined||card.uid===cardUid));
  if(cards.length!==1||hand.filter(card=>card.uid===cards[0].uid).length!==1||
     !(Number(game.asc329?.bone?.[to])>0))return null;
  const servants=battlefield().pieces(game).filter(piece=>piece.locationKey===to&&Number(piece.hp)>0);
  const options=servants.map((piece,index)=>({id:piece.id,
   label:`Use ${name} with Bone Servant ${index+1} (${piece.hp}/${piece.maxHp} Health) · 1 Action`}));
  return options.length?{cardUid:cards[0].uid,enemyId,from,to,turn,key,options}:null;
 }
 function play(game,enemy,route,turn,cardUid,pieceId,context={}){
  const offered=offer(game,enemy,route,turn,cardUid,context.entryId);
  if(!offered?.options.some(option=>option.id===pieceId))return null;
  const {options,...entry}=offered,W=world(),unit=W.S.body(game,hero);
  const target=W.find(game,enemy,false),hpBefore=Number(enemy.hp);
  unit.actions-=cost;
  const index=unit.hand.findIndex(card=>card.uid===cardUid);
  (unit.discard??=[]).push(unit.hand.splice(index,1)[0]);
  (W.state(game).receipts[receiptField]??={})[entry.enemyId]=entry.key;
  const amount=mechanics().activeBoneDamage1059(game,2);
  const result=W.damageEnemy(game,enemy,amount,{attackerKind:'summon',isAttack:false,weaponAttack:false,
   damageType:'Physical',sourceId:cardId,sourcePieceId:pieceId},{...context,recordQuickStrike:false});
  const hpAfter=Number(enemy.hp);
  let credited=false;
  if(hpAfter===0){
   credited=!enemy._killOwner32521&&!enemy.noXp1074&&!enemy.noLoot1074;
   if(credited&&mechanics().boneDefeat1059(game,enemy,entry.to,context.turnHero))battlefield().reconcile(game);
   target.t.enemies=target.t.enemies.filter(unit=>unit!==enemy);
  }
  const message=`${name}: the Bone Servant deals ${result.damage} damage to ${enemy.name}.`;
  if(context.log)context.log(message);else (game.adventureLog??=[]).unshift(message);
  return {...entry,pieceId,cost,hpBefore,hpAfter,damage:result.damage,credited};
 }
 return {hero,cardId,name,cost,proofField,receiptField,offer,play};
});
