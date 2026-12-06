(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const api=factory(()=>node?require('./enemy-world-v1074.js'):root.ascEnemyWorld1074);
 if(node)module.exports=api;else root.ascApprenticeWand1061=api;
})(globalThis,world=>{
 'use strict';
 const field='apprenticeWandCasts1061';
 const used=(game,hero,round=game.round)=>game.enemyRules1074?.[field]?.[hero]?.round===round;
 function firstCast(game,hero,card){
  if(!card?.uid||!card.id||!/\bSpell\b/i.test(card.traits||'')||
     !world().S.wearWeapon(game,hero,'EQ069')||used(game,hero))return null;
  return {cardId:card.id,cardUid:card.uid,round:game.round};
 }
 function record(game,hero,receipt){
  if(!receipt||used(game,hero,receipt.round))return false;
  (world().state(game)[field]??={})[hero]=receipt;
  return true;
 }
 return {field,used,firstCast,record};
});
