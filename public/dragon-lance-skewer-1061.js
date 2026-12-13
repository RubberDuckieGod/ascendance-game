(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const api=factory(()=>node?require('./enemy-world-v1074.js'):root.ascEnemyWorld1074,
  ()=>node?require('./healing-summons-rules-33627.js'):root.ascHealingSummonsRules33627,
  ()=>node?require('./merchant-terrain-rules-33627.js'):root.ascMerchantTerrainRules33627,
  ()=>node?require('./encounter-effects-v1070.js'):root.ascEncounterEffects1070,
  ()=>node?require('./tower-shield-1061.js'):root.ascTowerShield1061,
  ()=>node?require('./first-visit-rules-v1061.js'):root.ascFirstVisit1061,
  ()=>node?require('./location-quest-rules-33627.js'):root.ascLocationQuestRules33627,
  ()=>node?require('./party-resource-extras-v1058.js'):root.ascPartyResourceExtras1058);
 if(node)module.exports=api;else root.ascDragonLanceSkewer1061=api;
})(globalThis,(world,healing,terrain,encounters,tower,firstVisit,locations,search)=>{
 'use strict';
 const field='dragonLanceSkewer1061',enemyField='dragonLanceEnemySkewer1061',op='DRAGON_LANCE_SKEWER_1061',weaponId='EQ033';
 const copy=value=>JSON.parse(JSON.stringify(value));
 const id=value=>typeof value==='string'&&value.length>0&&value.length<=160;
 const revealed=tile=>!!tile&&tile.revealed!==false&&!tile.unrevealed&&!tile.faceDown;
 function heroTurn(game,owner,{dormant=false}={}){
  if(game?.phase!=='Hero Phase'||game.campaign?.downtime||game.campaign?.campaignEnded)return null;
  const W=world(),S=W.S,authority=game.roomAuthority3300,unit=S.body(game,owner);
  if(!W.party(game).includes(owner)||game.passedHeroes32521?.[owner]||authority?.passed?.[owner]||authority?.resolving)return null;
  const activation=unit?.statusActivation33627;
  if(activation?.start&&activation.start===activation.end)return null;
  if(dormant&&(authority?.turnHero!==null||authority.round!==game.round||!authority.started?.[owner]||
     !(authority.startSeqByHero?.[owner]>0)||!activation?.start||!(Number(unit.hp)>0)||S.offBoard(unit)))return null;
  return {owner,key:JSON.stringify([W.scope(game),S.activationToken(game,owner),activation?.start||null])};
 }
 function currentTurn(game){
  return heroTurn(game,game?.roomAuthority3300?game.roomAuthority3300.turnHero:game?.activeHero);
 }
 // Enemy callers must first bind this token to an accepted Attack from the live Enemy activation.
 function enemyTurn(game,activationToken){
  if(!['Hero Phase','Enemy Phase','World Phase'].includes(game?.phase)||game.campaign?.downtime||game.campaign?.campaignEnded||
     typeof activationToken!=='string'||activationToken.length>512)return null;
  const prefix=`${world().scope(game)}:round:${Number(game.round)}:Enemy:`;
  if(!activationToken.startsWith(prefix)||!/^[^/]+:[1-9]\d*$/.test(activationToken.slice(prefix.length)))return null;
  return {owner:null,key:activationToken,enemy:true};
 }
 function enemyLedger(game){
  const row=game?.[enemyField];
  return row?.scope===world().scope(game)&&row.round===Number(game.round)?row:null;
 }
 function receipt(game,hero,turn=currentTurn(game)){
  const row=turn?.enemy?enemyLedger(game)?.activations?.[turn.key]?.[hero]:game?.[field]?.[hero];
  return turn&&row?.turn===turn.key?row:null;
 }
 function writeReceipt(game,hero,turn,row){
  if(!turn.enemy){(game[field]??={})[hero]=row;return;}
  const ledger=enemyLedger(game)??(game[enemyField]={scope:world().scope(game),round:Number(game.round),activations:{}});
  (ledger.activations[turn.key]??={})[hero]=row;
 }
 function movePlan(game,hero,to,turn=currentTurn(game)){
  if(!turn)return null;
  const W=world(),S=W.S,H=healing(),M=terrain(),E=encounters(),unit=S.body(game,hero);
  const from=W.key(S.position(game,hero)),origin=game.tiles?.[from];
  if(!W.party(game).includes(hero)||!(Number(unit?.hp)>0)||!S.wearWeapon(game,hero,weaponId)||
     S.movementError(unit)||S.has(unit,'Suppressed')||!revealed(origin)||!W.openRevealedConnection(game,from,to)||
     H.moveError(game,hero)||search().pending(game)||search().moveBlocked(game,hero)||
     locations().q027RelayConnectionBlocked(game,from,to)||origin.id==='L029'&&firstVisit().gateNeeded(origin))return null;
  const movement=W.moveCost(game,hero,to,{free:true,caveInMove:true});
  if(!movement.allowed)return null;
  const difficult=M.separateDifficultDeparture(origin)&&!unit.difficultPrepared;
  const sureFooting=difficult&&M.terrainFree(game,hero,origin,false),preparation=Number(difficult&&!sureFooting);
  const moveActions=1+preparation+Number(movement.caveInDeparture?.cost||0);
  if(!turn.enemy&&S.heavyMoveError(game,hero,moveActions,turn.owner))return null;
  const hazard=E.tax(game,from,to),shieldCost=turn.enemy?0:tower().cost(game,hero,turn.owner);
  const cost=movement.cost+hazard.cost+preparation+shieldCost;
  if(cost>Math.max(0,Number(unit.actions||0)-Number(unit.attackOnlyActions||0)))return null;
  return {from,to,movement,sureFooting,moveActions,hazards:hazard.tokens,cost};
 }
 function destinations(game,hero,turn=currentTurn(game)){
  if(!turn)return [];
  const W=world(),from=W.key(W.S.position(game,hero));
  if(!game.tiles?.[from])return [];
  return W.edges(game,from).flatMap(edge=>{
   const plan=movePlan(game,hero,edge.key,turn);
   return plan?[{tileKey:plan.to,name:game.tiles[plan.to].name,cost:plan.cost}]:[];
  });
 }
 function atOfferOrigin(game,hero,offer){
  const W=world(),S=W.S,unit=S.body(game,hero);
  return !!offer&&Number(unit?.hp)>0&&!S.offBoard(unit)&&W.key(S.position(game,hero))===offer.from;
 }
 function pending(game,hero,turn=currentTurn(game)){
  const offer=receipt(game,hero,turn)?.pending;
  return atOfferOrigin(game,hero,offer)?{...offer,destinations:destinations(game,hero,turn)}:null;
 }
 function closeOffer(row){
  row.declined.push(row.pending.attackId);
  delete row.pending;
 }
 // Call only with the settled Attack and defeat from the canonical combat resolver.
 // A grouped Attack may supply one attackId across its separate target events.
 function offer(game,attack,result,{attackId=attack?.eventId,enemyId,hpBefore,activationToken}={}){
  const hero=attack?.attackerId,turn=activationToken===undefined?currentTurn(game):enemyTurn(game,activationToken),W=world();
  if(!turn||!W.party(game).includes(hero)||!id(attackId)||!id(enemyId)||
     attack.attackerKind!=='hero'||attack.isAttack!==true||attack.weaponAttack!==true||attack.weaponId!==weaponId||
     attack.equipmentRider1061||result?.defeated!==true||!(Number(hpBefore)>0)||!(Number(result.actual)>=Number(hpBefore)))return null;
  const before=receipt(game,hero,turn);
  if(before?.pending){
   if(atOfferOrigin(game,hero,before.pending))return before.pending.attackId===attackId?pending(game,hero,turn):null;
   closeOffer(before);
  }
  if(before?.used||before?.declined.includes(attackId)||!destinations(game,hero,turn).length)return null;
  const row=before??{owner:turn.owner,turn:turn.key,declined:[]};
  row.pending={id:attackId,attackId,enemyId,hero,from:W.key(W.S.position(game,hero))};
  writeReceipt(game,hero,turn,row);
  return pending(game,hero,turn);
 }
 function answer(game,hero,args={},context={}){
  const turn=context.activationToken===undefined?currentTurn(game):enemyTurn(game,context.activationToken);
  const row=receipt(game,hero,turn),offer=pending(game,hero,turn);
  if(!offer||args?.offerId!==offer.id)return {error:'There is no current Skewer choice for this Hero.'};
  if(args.tileKey===null){
   closeOffer(row);
   return {declined:true,offerId:offer.id,cost:0,moved:[]};
  }
  const plan=id(args.tileKey)&&movePlan(game,hero,args.tileKey,turn);
  if(!plan)return {error:'Choose a legal connected Move and pay its additional costs.'};
  const W=world(),S=W.S,H=healing(),unit=S.body(game,hero),tile=game.tiles[plan.to];
  if(tile.id==='L043'&&tile.hiddenMovementByHero33627?.[hero]!==game.round&&
     tile.lastHiddenMovementStamp!==`${game.round}:${hero}`&&!['Hidden','Armor'].includes(args.entryChoices?.[hero]?.fog))return {error:'Choose the Foggy Meadow entry effect before moving.'};
  delete row.pending;
  row.used={attackId:offer.attackId,enemyId:offer.enemyId,from:plan.from,to:plan.to,cost:plan.cost};
  if(plan.sureFooting)terrain().terrainFree(game,hero,game.tiles[plan.from],true);
  unit.actions-=plan.cost;unit.difficultPrepared=false;
  if(!turn.enemy){
   tower().record(game,hero,turn.owner);
   S.recordMoveActions(game,hero,plan.moveActions,turn.owner);
  }
  const [x,y]=plan.to.split(',').map(Number);
  Object.assign(S.position(game,hero),{x,y});
  encounters().settleMoveTax(game,plan.hazards);
  W.heroMoved(game,hero,plan.from,{log:context.log,arrowsMove:plan.movement.arrows,caveInDeparture:plan.movement.caveInDeparture,
   enemyActivationMove1061:turn.enemy});
  context.log?.(`Dragon Lance — Skewer: ${hero} moves to ${tile.name}.`);
  const entryArgs={entryChoices:args.entryChoices},entryContext={...context,actor:hero};
  let entryReceipt=null;
  if(context.entry)entryReceipt=context.entry(hero,plan.from,plan.to,entryArgs,entryContext)??null;
  else if(Number(unit.hp)>0&&W.key(S.position(game,hero))===plan.to){
   H.entryPassives(game,[hero],plan.to,entryArgs,entryContext,hero);
   entryReceipt=H.makeEntryReceipt(game,hero,plan.to,{commandId:context.commandId&&`${context.commandId}-entry`});
   if(entryReceipt){entryReceipt.firstVisit1063=true;game.healingEntries33627[hero].firstVisit1063=true;}
  }
  return {offerId:offer.id,cost:plan.cost,moved:[hero],tileKey:plan.to,entryReceipt,
   enemyEntries1074:[{hero,fromKey:plan.from,toKey:plan.to}]};
 }
 function preserveEnemy(before,after){
  const ledger=before?.[enemyField],W=world(),round=Number(after.round);
  // A phase result can advance the round before submitting its final receipt.
  if(!ledger||ledger.scope!==W.scope(after)||![round,round-1].includes(ledger.round)){
   delete after[enemyField];return;
  }
  const activations={};
  for(const [token,entries] of Object.entries(ledger.activations||{})){
   const retained=Object.entries(entries).filter(([hero])=>W.party(after).includes(hero));
   if(!retained.length)continue;
   activations[token]=Object.fromEntries(retained.map(([hero,value])=>{
    const row=copy(value);
    if(row.pending&&(ledger.round!==round||!atOfferOrigin(after,hero,row.pending)))closeOffer(row);
    return [hero,row];
   }));
  }
  if(Object.keys(activations).length)after[enemyField]={scope:ledger.scope,round:ledger.round,activations};
  else delete after[enemyField];
 }
 function preserve(before,after){
  preserveEnemy(before,after);
  const turn=currentTurn(after);
  const retained=Object.entries(before?.[field]||{}).filter(([hero,row])=>{
   const active=turn||heroTurn(after,row?.owner,{dormant:true});
   return active&&after.partyHeroes?.includes(hero)&&row?.turn===active.key;
  });
  if(!retained.length){delete after[field];return;}
  after[field]=Object.fromEntries(retained.map(([hero,value])=>{
   const row=copy(value);
   if(row.pending&&!atOfferOrigin(after,hero,row.pending))closeOffer(row);
   return [hero,row];
  }));
 }
 function expire(game){preserve(game,game)}
 return {field,enemyField,op,weaponId,currentTurn,enemyTurn,receipt,movePlan,destinations,pending,offer,answer,preserve,expire};
});
