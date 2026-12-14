(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const api=factory(()=>node?require('./enemy-world-v1074.js'):root.ascEnemyWorld1074,
  node?require('./apprentice-staff-1061.js'):root.ascApprenticeStaff1061,
  node?require('./apprentice-wand-1061.js'):root.ascApprenticeWand1061);
 if(node)module.exports=api;else root.ascTemporalStasis1061=api;
})(globalThis,(world,staff,wand)=>{
 'use strict';
 const hero='Vaelis',cardId='H004-011',cost=2,ability='H004-011.TemporalStasis';
 const rotCloud='E069.RotCloud';
 const field='temporalStasis33611',proofField='temporalStasisProof1061',offBoardCoordinate=9999;
 const visible=tile=>!!tile&&tile.revealed!==false&&!tile.unrevealed&&!tile.faceDown;
 function option(game,target,cardUid,triggerEncounter){
  const W=world(),S=W.S,caster=S.body(game,hero),victim=S.body(game,target);
  const from=W.key(S.position(game,target)),origin=W.key(S.position(game,hero));
  if(!game.partyHeroes?.includes(hero)||!game.partyHeroes.includes(target)||game.campaign?.downtime||game.campaign?.campaignEnded||
     !(caster?.hp>0)||!(victim?.hp>0)||S.actionError(caster,{duringTurn:false})||victim[field]||
     !visible(game.tiles?.[origin])||!visible(game.tiles?.[from])||origin!==from&&!W.openRevealedConnection(game,origin,from))return null;
  const cards=(caster.hand||[]).filter(card=>card.id===cardId&&card.speed==='Reaction'&&card.cost===cost&&
   typeof card.uid==='string'&&card.uid&&(cardUid===undefined||card.uid===cardUid));
  const card=cardUid===undefined?cards[0]:cards.length===1?cards[0]:null;
  if(!card)return null;
  const staffEncounter=staff.discount(game,hero,{triggerEncounter}),price=cost-Number(!!staffEncounter);
  if(!(Number(caster.actions)-Number(caster.attackOnlyActions||0)>=price))return null;
  return {target,cardUid:card.uid,origin,from,cost:price,draw:W.arcaneMissileOrigin(game,hero)===origin,
   ...(staffEncounter?{staffEncounter}:{})};
 }
 function record(game,plan){
  const W=world();
  return {scope:W.scope(game),from:plan.from,draw:plan.draw,cardUid:plan.cardUid,
   casterTurn:W.S.body(game,hero)?.statusActivation33627?.start??null};
 }
 function play(game,target,cardUid,loss,triggerEncounter){
  const W=world(),S=W.S,plan=option(game,target,cardUid,triggerEncounter);
  const victim=S.body(game,target),caster=S.body(game,hero);
  if(!plan||loss?.unit!==victim||loss.before!==Number(victim.hp)||!(loss.damage>=loss.before))return null;
  const card=caster.hand.find(card=>card.uid===cardUid),use=record(game,plan);
  caster.actions-=plan.cost;
  if(plan.staffEncounter)caster[staff.field]=plan.staffEncounter;
  (caster.discard??=[]).push(caster.hand.splice(caster.hand.indexOf(card),1)[0]);
  wand.record(game,hero,wand.firstCast(game,hero,card));
  victim[field]=use;
  victim.actions=0;
  Object.assign(S.position(game,target),{x:offBoardCoordinate,y:offBoardCoordinate});
  return {...plan,stasis:use};
 }
 function detachedFireTrigger(game,target,effect){
  const W=world(),S=W.S,store=game?.enemyRules1074;
  const ability='E014.FireBomb',scope=W.scope(game),round=Number(game?.round);
  if(game?.phase!=='Hero Phase'||store?.scope!==scope||effect?.type!=='damage'||effect.ability!==ability||
     effect.sourceId!=='E014'||typeof effect.sourceUid!=='string'||!effect.sourceUid||effect.targetId!==target||
     effect.round!==round||effect.phaseToken!==W.phaseToken(game)||effect.amount!==2||effect.damageType!=='Fire'||
     effect.unavoidable||effect.hazard||W.find(game,effect.sourceUid))return null;
  const key=W.key(S.position(game,target));
  const fires=store.pieces?.filter(piece=>piece.active!==false&&piece.kind==='Fire'&&piece.key===key&&
   piece.sourceId==='E014'&&piece.sourceUid===effect.sourceUid&&piece.ability===ability&&piece.duration==='encounter');
  const marker=fires?.length===1&&fires[0];
  if(typeof marker?.id!=='string'||!marker.id)return null;
  const activation=S.body(game,target)?.statusActivation33627?.start??S.activationToken(game,target);
  return JSON.stringify([scope,round,target,activation,key,marker.id,marker.sourceUid]);
 }
 function rotCloudEncounter(game,enemy){
  const W=world(),active=game.activeEncounter320?.token,quest=game.campaign?.currentQuest||game.scenario;
  if(W.enemyId(enemy)!=='E069')return null;
  if(active)return (enemy.encounterToken===active||W.all(game).some(row=>row.en.encounterToken===active))?active:null;
  return quest?'QUEST:'+quest:null;
 }
 function due(game,token){
  const W=world();
  return W.party(game).flatMap(target=>{
   const state=W.S.body(game,target)?.[field];
   if(!state)return [];
   if(!Object.hasOwn(state,'scope')){
    const from=W.key(state);
    return state.returnRound<=game.round&&game.tiles?.[from]?[{target,from,draw:!!state.draw}]:[];
   }
   return state.scope===W.scope(game)&&state.casterTurn!==token&&game.tiles?.[state.from]?
    [{target,from:state.from,draw:state.draw===true}]:[];
  });
 }
 function returnAtStart(game,actor,token,{draw,log}={}){
  if(actor!==hero||!token)return [];
  const S=world().S,returned=due(game,token);
  for(const entry of returned){
   const unit=S.body(game,entry.target),[x,y]=entry.from.split(',').map(Number);
   delete unit[field];
   Object.assign(S.position(game,entry.target),{x,y});
   unit.hp=1;
   if(entry.draw)draw?.(entry.target);
   log?.(`Temporal Stasis: ${entry.target} returns with 1 Health${entry.draw?' and draws 1 card':''}.`);
  }
  return returned;
 }
 function preserve(before,next,{freshAttempt=false}={}){
  const W=world(),sameScope=!freshAttempt&&W.scope(before)===W.scope(next);
  for(const target of W.party(next)){
   const original=W.S.body(before,target)?.[field],unit=W.S.body(next,target);
   if(sameScope&&original){
    unit[field]={...original};
    Object.assign(W.S.position(next,target),{x:offBoardCoordinate,y:offBoardCoordinate});
   }else delete unit[field];
  }
 }
 function soloTurnDone(game,actor){
  const S=world()?.S;
  if(!S?.offBoard(S.body(game,actor)))return null;
  return actor!==hero||game.statusHeroes33627?.started?.[actor]===true;
 }
 return {hero,cardId,cost,ability,field,proofField,offBoardCoordinate,option,record,play,due,returnAtStart,preserve,
  soloTurnDone,rotCloud,rotCloudEncounter,detachedFireTrigger};
});
