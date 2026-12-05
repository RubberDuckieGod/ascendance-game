// H004-007 — Arcane Barrier, Ascendance Hero Deck Cards row 70.
(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const api=factory(()=>node?require('./enemy-world-v1074.js'):root.ascEnemyWorld1074);
 if(node)module.exports=api;else root.ascArcaneBarrier1061=api;
})(globalThis,world=>{
 'use strict';
 const hero='Vaelis',cardId='H004-007',cost=1,armor=2,proofField='arcaneBarrierProof1061';
 function staffDiscount(game,caster){
  const W=world();
  if(!W.S.wearWeapon(game,hero,'EQ061'))return null;
  const enemies=W.all(game),encounter=game.activeEncounter320?.token;
  const quest=game.campaign?.currentQuest||game.scenario;
  const token=encounter?enemies.some(({en})=>en.encounterToken===encounter)&&encounter:
   quest&&enemies.length&&'QUEST:'+quest;
  if(!token||caster.apprenticeStaffUsedEncounter32611===token||
     game.enemyRules1074?.runicApprenticeCasts1061?.[hero]?.encounter===token)return null;
  return token;
 }
 function offer(game,defender,cardUid){
  const W=world(),S=W.S,caster=S.body(game,hero),origin=W.key(S.position(game,hero));
  const tile=game?.tiles?.[origin];
  if(!game?.partyHeroes?.includes(hero)||!game.partyHeroes.includes(defender)||game.campaign?.downtime||game.campaign?.campaignEnded||
     !(caster?.hp>0)||!(S.body(game,defender)?.hp>0)||S.actionError(caster,{duringTurn:false})||
     !origin||origin!==W.key(S.position(game,defender))||!tile||tile.revealed===false||tile.unrevealed||tile.faceDown||
     W.heroEffects(game,defender,'suppressDefense').length)return null;
  const cards=(caster.hand||[]).filter(card=>card?.id===cardId&&card.speed==='Reaction'&&card.cost===cost&&
   typeof card.uid==='string'&&card.uid&&(cardUid===undefined||card.uid===cardUid));
  const card=cardUid===undefined?cards[0]:cards.length===1?cards[0]:null;
  if(!card)return null;
  const staffEncounter=staffDiscount(game,caster),price=staffEncounter?0:cost;
  if(price&&Number(caster.actions)-Number(caster.attackOnlyActions||0)<price)return null;
  return {cardUid:card.uid,defender,origin,arcane:W.arcaneMissileOrigin(game,hero)===origin,
   ...(staffEncounter?{staffEncounter,cost:price}:{})};
 }
 function play(game,defender,cardUid,{log}={}){
  const proof=offer(game,defender,cardUid);
  if(!proof)return null;
  const caster=world().S.body(game,hero),index=caster.hand.findIndex(card=>card.uid===cardUid);
  const price=proof.cost??cost;
  caster.actions-=price;
  if(proof.staffEncounter)caster.apprenticeStaffUsedEncounter32611=proof.staffEncounter;
  (caster.discard??=[]).push(caster.hand.splice(index,1)[0]);
  log?.(proof.staffEncounter?
   `Arcane Barrier: Arcane Focus costs 0 Actions. ${defender} gains +2 Armor against this Attack.`:
   `Arcane Barrier: Vaelis spends 1 saved Action. ${defender} gains +2 Armor against this Attack.`);
  return proof;
 }
 function retaliate(game,enemy,proof,context={}){
  const W=world(),S=W.S,caster=S.body(game,hero),entry=W.find(game,enemy,false);
  const enemyId=entry&&(entry.en.roomEnemyId3301||entry.uid);
  if(!proof?.arcane||!entry||enemyId!==proof.enemyId)return null;
  const hpBefore=Number(enemy.hp),heroHpBefore=Number(caster.hp);
  const attack={attackerId:hero,attackerKind:'hero',isAttack:false,weaponAttack:false,sourceId:cardId};
  const ward=S.has(enemy,'Ward'),rolls={};
  const result=W.damageEnemy(game,enemy,1,attack,{...context,vampiricLongsword:false,
   recordDeepWoundsRoll1061:(kind,face)=>{rolls[kind]=face}});
  const deepWounds=typeof result.deepWounds==='boolean'?{applied:result.deepWounds,wardSpent:ward&&!S.has(enemy,'Ward'),rolls,
   ...(rolls.zeal?{zeal:enemy.enemyState1074?.receipts?.Zeal}:{})}:null;
  const weapon=W.vampiricSwordCopy(game,hero);
  const effects=weapon&&W.vampiricLongswordFollowThrough(game,enemy,hero,result.damage,attack,context);
  const hpAfter=Number(enemy.hp),credited=hpAfter===0&&!enemy._killOwner32521&&!enemy.noXp1074&&!enemy.noLoot1074;
  if(credited){
   enemy._killOwner32521=enemy._heroKillCredited32519=hero;
   const kills=game.heroKills3259??={};kills[hero]=Number(kills[hero]||0)+1;
  }
  if(hpAfter===0)entry.t.enemies=entry.t.enemies.filter(unit=>unit!==enemy);
  context.log?.(`Arcane Barrier: ${enemy.name} suffers ${result.damage} damage after its Attack.`);
  return {enemyId,hpBefore,hpAfter,damage:result.damage,credited,heroHpBefore,heroHpAfter:Number(caster.hp),
   ...(effects?{vampiric:{weapon,effects}}:{}),...(deepWounds?{deepWounds}:{})};
 }
 return {hero,cardId,cost,armor,proofField,offer,play,retaliate};
});
