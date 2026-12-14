// H012-L2 grants one optional free Move after Garruk's first defeat each Round.
(function(root){
 'use strict';
 const node=typeof module==='object'&&module.exports;
 const load=(path,key)=>node?require(path):root[key];
 const world=()=>load('./enemy-world-v1074.js','ascEnemyWorld1074');
 const status=()=>load('./status-rules-33627.js','ascStatusRules33627');
 const healing=()=>load('./healing-summons-rules-33627.js','ascHealingSummonsRules33627');
 const firstVisit=()=>load('./first-visit-rules-v1061.js','ascFirstVisit1061');
 const mechanics=()=>load('./mechanics-rules-33621.js','ascMechanicsRules33621');
 const shield=()=>load('./tower-shield-1061.js','ascTowerShield1061');
 const movement=()=>load('./quick-strike-rules-1061.js','ascQuickStrike1061');
 const extras=()=>load('./party-resource-extras-v1058.js','ascPartyResourceExtras1058');
 const rampage=()=>load('./garruk-rampage-1061.js','ascGarrukRampage1061');
 const hero='Garruk',field='garrukRecklessMomentum1061',op='GARRUK_RECKLESS_MOMENTUM_1061';
 const scope=g=>world().scope(g)+':'+g?.round;
 const receipt=g=>g?.[field]?.scope===scope(g)?g[field]:null;
 const owner=g=>g?.roomAuthority3300?g.roomAuthority3300.turnHero:g?.activeHero;
 const pos=g=>world().key(status().position(g,hero));
 function active(g,h){
  return h===hero&&g?.phase==='Hero Phase'&&owner(g)===hero&&g.partyHeroes?.includes(hero)&&
   !g.campaign?.downtime&&!g.campaign?.campaignEnded&&!g.passedHeroes32521?.[hero]&&
   Number(status().body(g,hero)?.hp)>0;
 }
 function eligible(g,h){
  return active(g,h)&&Number(g.xp?.[hero]||0)>=200&&!receipt(g)&&
   g.heroAbilityRuntime3362?.round?.['Garruk::Reckless Momentum']!==g.round;
 }
 function noteDefeat(g,h,enemyId,{isAttack=false}={}){
  if(!enemyId||!eligible(g,h))return null;
  const fromKey=pos(g),activation=status().activationToken(g,hero);
  const heavySwing=isAttack&&status().wearWeapon(g,h,'EQ011');
  return g[field]={scope:scope(g),id:`${fromKey}:${enemyId}`,enemyId,fromKey,activation,declined:false,used:false,
   ...(heavySwing?{heavySwing}:{})};
 }
 function pending(g,h=hero){
  const row=receipt(g);
  return active(g,h)&&row&&!row.used&&!row.declined&&!row.heavySwing&&row.activation===status().activationToken(g,hero)?row:null;
 }
 // Rampage's follow-up stays at its paid destination until the card resolves.
 function blockedByRampage(g,h){return !!rampage()?.current(g,h);}
 function moves(g,h=hero){
  const row=pending(g,h),W=world(),S=status(),H=healing(),unit=S.body(g,h);
  if(!row||blockedByRampage(g,h)||row.fromKey!==pos(g)||H.moveError(g,h,true)||H.hasPending(g,h)||S.heavyMoveError(g,h,1)||
     !mechanics().freeMoveAllowed(g,h)||firstVisit().blocking(g,h)||extras().pending(g)||extras().moveBlocked(g,h))return [];
  const available=Number(unit.actions||0)-Number(unit.attackOnlyActions||0);
  return W.edges(g,row.fromKey).flatMap(edge=>{
   const tile=g.tiles[edge.key];
   if(!W.openRevealedConnection(g,row.fromKey,edge.key)||tile?.sealed||tile?.gateLocked)return [];
   const quote=W.moveCost(g,h,edge.key,{free:true,moveAction:true});
   return quote.allowed&&quote.cost<=available?[{tileKey:edge.key,name:tile.name,cost:quote.cost,arrows:quote.arrows}]:[];
  });
 }
 function decide(g,h,{offerId,tileKey,choices={}}={},context={}){
  const defeat=receipt(g);
  if(active(g,h)&&defeat?.id===offerId&&defeat.heavySwing&&defeat.activation===status().activationToken(g,hero))
   return {error:'Greatsword of the Vanguard — Heavy Swing prevents the free Move after attacking.'};
  const row=pending(g,h);
  if(!row||offerId!==row.id)return {error:'Reckless Momentum needs the current offer from Garruk’s actual defeat.'};
  if(blockedByRampage(g,h))return {error:'Resolve the current Rampage Attack before Reckless Momentum.'};
  if(!choices||typeof choices!=='object'||Array.isArray(choices))return {error:'Choose valid Reckless Momentum entry options.'};
  function settled(result){
   if(context.commandId)row.command={id:context.commandId,tileKey,choices:structuredClone(choices),result:structuredClone(result)};
   return result;
  }
  if(tileKey===null){row.declined=true;return settled({declined:true,cost:0});}
  const chosen=moves(g,h).find(move=>move.tileKey===tileKey);
  if(!chosen)return {error:'Choose a connected revealed Location Garruk can enter.'};
  const entry=movement().entryOptions(g,h,tileKey);
  if(entry.fog&&!['Hidden','Armor'].includes(choices.fog))return {error:'Choose a Foggy Meadow entry benefit.'};
  const unit=status().body(g,h),[x,y]=tileKey.split(',').map(Number);
  row.used=true;row.toKey=tileKey;
  unit.actions-=chosen.cost;
  shield().record(g,h);
  status().recordMoveActions(g,h);
  Object.assign(status().position(g,h),{x,y});
  world().heroMoved(g,h,row.fromKey,{...context,arrowsMove:chosen.arrows});
  const entryChoices={[h]:{fog:entry.fog?choices.fog:undefined,wildGrowth:entry.wildGrowth&&choices.wildGrowth===true}};
  const H=healing();
  H.entryPassives(g,[h],tileKey,{entryChoices},{...context,actor:h},h);
  const entryReceipt=H.makeEntryReceipt(g,h,tileKey,context);
  context.log?.(`Reckless Momentum: Garruk moves to ${chosen.name}.`);
  return settled({cost:chosen.cost,moved:[h],entryReceipt,enemyEntries1074:[{hero:h,fromKey:row.fromKey,toKey:tileKey}]});
 }
 function preserve(before,after,{freshAttempt=false}={}){
  const prior=receipt(before);
  if(!freshAttempt&&prior?.scope===scope(after))after[field]=structuredClone(prior);
  else delete after[field];
 }
 const api={hero,field,op,active,eligible,receipt,noteDefeat,pending,blockedByRampage,moves,decide,preserve};
 if(node)module.exports=api;else root.ascGarrukRecklessMomentum1061=api;
})(globalThis);
