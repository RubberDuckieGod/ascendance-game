// H004-009 — Spell Reflection, Ascendance Hero Deck Cards row 72.
(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const api=factory(()=>node?require('./enemy-world-v1074.js'):root.ascEnemyWorld1074,
  node?require('./apprentice-staff-1061.js'):root.ascApprenticeStaff1061,
  node?require('./apprentice-wand-1061.js'):root.ascApprenticeWand1061);
 if(node)module.exports=api;else root.ascSpellReflection1061=api;
})(globalThis,(world,staff,wand)=>{
 'use strict';
 const hero='Vaelis',cardId='H004-009',cost=1,proofField='spellReflectionProof1061';
 const rendingClaws='E028.RendingClaws';
 const targetedTypes=new Set(['status','damage','buff','moveHero','removeStatus','discard','actionLoss','choice','movePenalty']);
 const visible=tile=>!!tile&&tile.revealed!==false&&!tile.unrevealed&&!tile.faceDown;
 function groups(game,plan,hit){
  if(!hit&&(!plan?.replaceBasic||plan.attacks?.length))return [];
  const byAbility=new Map();
  for(const effect of plan.effects||[]){
   if(!effect.ability||!targetedTypes.has(effect.type)||hit&&effect.ability!==rendingClaws)continue;
   if(!byAbility.has(effect.ability))byAbility.set(effect.ability,new Set());
   if(game.partyHeroes?.includes(effect.targetId))byAbility.get(effect.ability).add(effect.targetId);
  }
  return [...byAbility].filter(([,ids])=>ids.size).map(([ability,ids])=>({ability,targets:[...ids].sort()}));
 }
 function offer(game,targets,cardUid){
  const W=world(),S=W.S,caster=S.body(game,hero),origin=W.key(S.position(game,hero));
  if(!game.partyHeroes?.includes(hero)||game.campaign?.downtime||game.campaign?.campaignEnded||
     !(caster?.hp>0)||S.actionError(caster,{duringTurn:false})||!visible(game.tiles?.[origin]))return null;
  const reachable=targets.some(target=>{
   const key=W.key(S.position(game,target));
   return game.partyHeroes.includes(target)&&Number(S.body(game,target)?.hp)>0&&
    (key===origin||W.openRevealedConnection(game,origin,key));
  });
  if(!reachable)return null;
  const cards=(caster.hand||[]).filter(card=>card?.id===cardId&&card.cost===cost&&card.speed==='Reaction'&&
   typeof card.uid==='string'&&card.uid&&(cardUid===undefined||cardUid===card.uid));
  const card=cardUid===undefined?cards[0]:cards.length===1?cards[0]:null;
  if(!card)return null;
  const staffEncounter=staff.discount(game,hero),price=staffEncounter?0:cost;
  if(price&&!(Number(caster.actions)-Number(caster.attackOnlyActions||0)>=price))return null;
  return {cardUid:card.uid,targets,arcane:targets.length===1&&W.arcaneMissileOrigin(game,hero)===origin,
   ...(staffEncounter?{staffEncounter,cost:price}:{})};
 }
 function play(game,proof){
  const matched=offer(game,proof.targets,proof.cardUid);
  if(!matched||matched.arcane!==proof.arcane||matched.staffEncounter!==proof.staffEncounter||matched.cost!==proof.cost)return false;
  const caster=world().S.body(game,hero),index=caster.hand.findIndex(card=>card.uid===proof.cardUid);
  caster.actions-=proof.cost??cost;
  if(proof.staffEncounter)caster[staff.field]=proof.staffEncounter;
  const [card]=caster.hand.splice(index,1);
  (caster.discard??=[]).push(card);
  wand.record(game,hero,wand.firstCast(game,hero,card));
  return true;
 }
 function retaliate(game,enemy,context={}){
  const W=world(),S=W.S,entry=W.find(game,enemy,false);
  if(!entry)return null;
  const hpBefore=Number(enemy.hp),ward=S.has(enemy,'Ward'),rolls={};
  // Arcane describes the Location requirement. The card assigns no damage type.
  const attack={attackerId:hero,attackerKind:'hero',isAttack:false,weaponAttack:false,sourceId:cardId,
   eventId:enemy.enemyState1074?.activationToken};
  const result=W.damageEnemy(game,enemy,2,attack,{...context,deepWounds:true,vampiricLongsword:false,sunderingBlow:true,
   recordDeepWoundsRoll1061:(kind,face)=>{rolls[kind]=face}});
  const hpAfter=Number(enemy.hp),enemyId=enemy.roomEnemyId3301||entry.uid;
  const deepWounds=typeof result.deepWounds==='boolean'?{enemyId,applied:result.deepWounds,
   wardSpent:ward&&!S.has(enemy,'Ward'),rolls,...(rolls.zeal?{zeal:enemy.enemyState1074?.receipts?.Zeal}:{})}:null;
  const weapon=W.vampiricSwordCopy(game,hero);
  const effects=weapon&&W.vampiricLongswordFollowThrough(game,enemy,hero,result.damage,attack,context);
  const credited=hpAfter===0&&!enemy._killOwner32521&&!enemy.noXp1074&&!enemy.noLoot1074;
  if(credited){
   enemy._killOwner32521=enemy._heroKillCredited32519=hero;
   const kills=game.heroKills3259??={};kills[hero]=Number(kills[hero]||0)+1;
  }
  if(hpAfter===0)entry.t.enemies=entry.t.enemies.filter(unit=>unit!==enemy);
  context.log?.(`Spell Reflection: ${enemy.name} suffers ${result.damage} damage.`);
  return {enemyId,hpBefore,hpAfter,damage:result.damage,credited,
   ...(effects?{vampiric:{weapon,effects}}:{}),...(deepWounds?{deepWounds}:{}),
   ...(result.sunderingBlow?{sunderingBlow:result.sunderingBlow}:{})};
 }
 return {hero,cardId,cost,proofField,rendingClaws,groups,offer,play,retaliate};
});
