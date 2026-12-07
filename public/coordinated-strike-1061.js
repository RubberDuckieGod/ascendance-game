(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const api=factory(()=>node?require('./enemy-world-v1074.js'):root.ascEnemyWorld1074,
  ()=>node?require('./enemy-hero-attack-v1074.js'):root.ascEnemyHeroAttack1074);
 if(node)module.exports=api;else root.ascCoordinatedStrike1061=api;
})(globalThis,(world,gear)=>{
 'use strict';
 const hero='Aldric',cardId='H001-013',op='COORDINATED_STRIKE_1061',field='coordinatedStrike1061';
 const attackAbility='H001-013.BasicAttack',moveAbility='H001-013.MoveEnemy';
 const visible=tile=>!!tile&&tile.revealed!==false&&!tile.unrevealed&&!tile.faceDown;
 const cost=game=>game.leylineDiscount32517||Number(game.nextCardDiscount)>0?1:2;
 function current(game){
  const record=game?.enemyRules1074?.[field];
  return record?.scope===world().scope(game)&&record.round===game.round?record:null;
 }
 function eligibleAllies(game){
  const W=world(),weapons=gear(),origin=W.key(W.S.position(game,hero)),context=W.context(game,null);
  return W.party(game).filter(ally=>{
   const unit=W.S.body(game,ally),key=W.key(W.S.position(game,ally));
   return ally!==hero&&Number(unit?.hp)>0&&visible(game.tiles?.[key])&&!W.S.actionError(unit,{duringTurn:false})&&
    W.B.distance(context,origin,key)<=2&&!W.wargHunterAttackBlocked(game,ally)&&
    !weapons?.crossbowUnloaded(game,ally)&&!weapons?.arcaneBallistaExhausted(game,ally);
  });
 }
 function targets(game,ally){
  const W=world(),at=W.key(W.S.position(game,ally));
  return W.all(game).filter(row=>row.key===at&&!W.S.isConcealed(row.en));
 }
 function destinations(game,row){
  if(!row||!(Number(row.en.hp)>0)||world().S.isConcealed(row.en))return [];
  const W=world();
  return W.edges(game,row.key).filter(edge=>W.openRevealedConnection(game,row.key,edge.key));
 }
 const isChoice=e=>e?.type==='choice'&&e.sourceId===cardId&&[attackAbility,moveAbility].includes(e.ability);
 function queue(game,record,type,options){
  const W=world(),attack=type==='ally',targetId=attack?record.ally:hero;
  W.state(game).pending.push({type:'choice',id:`${record.id}:${type}`,sourceId:cardId,sourceUid:record.id,targetId,
   ability:attack?attackAbility:moveAbility,round:game.round,phaseToken:W.phaseToken(game),
   prompt:attack?'Coordinated Strike — choose an Enemy in your Location for the free Basic Attack, or decline.':
    'Coordinated Strike — move the damaged Enemy to a connected Location, or decline.',
   options:[...options.map(option=>({...option,effects:[]})),{id:'decline',label:'Decline',effects:[]}]});
 }
 function start(game,actor,{id,cardUid,ally}={},{turnHero,connected=true}={}){
  const W=world(),S=W.S,price=cost(game);
  if(actor!==hero||turnHero!==hero||game.phase!=='Hero Phase'||game.campaign?.downtime||game.campaign?.campaignEnded||
     !(Number(game.hp)>0)||S.actionError(game)||current(game)||Number(game.actions)-Number(game.attackOnlyActions||0)<price)
   return {error:'Play Coordinated Strike during Aldric’s own turn with its general Actions available.'};
  const card=game.heroHand?.find(held=>held.id===cardId&&held.uid===cardUid);
  if(!id||typeof cardUid!=='string'||!card||!eligibleAllies(game).includes(ally))
   return {error:'Choose the held Coordinated Strike card and one eligible allied Hero within two connections.'};
  const will=S.ascendantWillPrepare1061(game,actor,card);
  game.actions-=price;game.nextCardDiscount=0;game.leylineDiscount32517=false;
  (game.heroDiscard??=[]).push(game.heroHand.splice(game.heroHand.indexOf(card),1)[0]);
  const ascendantWill=S.ascendantWillSettle1061(game,will,price);
  if(ascendantWill?.gained)(game.adventureLog??=[]).unshift('Relic of Ascendance — Ascendant Will: recover 1 Action.');
  const available=connected?targets(game,ally):[];
  if(available.length){
   const store=W.state(game),cycle=Number(store.grantPlayCycles?.[JSON.stringify(cardUid)]||0);
   const record=store[field]={id,scope:W.scope(game),round:game.round,stage:'ally',cardUid,cycle,ally,cost:price};
   queue(game,record,'ally',available.map(row=>({id:row.uid,label:`Attack ${row.en.name}`})));
  }
  return {cost:price,ally,offered:available.length>0,...(ascendantWill?{ascendantWill}:{})};
 }
 function answer(game,choice,optionId){
  const W=world(),record=current(game),store=W.state(game);
  if(!record||choice.sourceUid!==record.id||!isChoice(choice)||!choice.options.some(option=>option.id===optionId))return false;
  const attack=choice.ability===attackAbility;
  if(record.stage!==(attack?'ally':'move'))return false;
  if(optionId==='decline')delete store[field];
  else if(attack){
   const row=targets(game,record.ally).find(target=>target.uid===optionId);
   if(!row||!eligibleAllies(game).includes(record.ally))return false;
   Object.assign(record,{stage:'attack',enemyId:row.uid});
  }else{
   const row=W.find(game,record.enemyId,false);
   if(!destinations(game,row).some(destination=>destination.key===optionId))return false;
   Object.assign(record,{stage:'push',destination:optionId});
  }
  store.pending=store.pending.filter(effect=>effect!==choice);
  return true;
 }
 function finishAttack(game,enemy,damage){
  const W=world(),record=current(game),store=W.state(game);
  const row=damage>0&&W.find(game,enemy,false),moves=destinations(game,row);
  if(!moves.length)delete store[field];
  else{
   Object.assign(record,{stage:'move',enemyId:row.uid});
   queue(game,record,'move',moves.map(edge=>({id:edge.key,label:`Move ${row.en.name} to ${game.tiles[edge.key].name}`})));
  }
 }
 return {hero,cardId,op,field,attackAbility,moveAbility,cost,current,eligibleAllies,targets,destinations,isChoice,start,answer,finishAttack};
});
