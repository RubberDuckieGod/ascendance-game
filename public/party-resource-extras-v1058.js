/* Ascendance v10.58: authored resource extensions. No client balance is authoritative. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./party-resources-v1058.js'):root.ascPartyResources1058,typeof module==='object'&&module.exports?require('./party-resource-sources-v1058.js'):root.ascPartyResourceSources1058);if(typeof module==='object'&&module.exports)module.exports=api;else root.ascPartyResourceExtras1058=api;})(globalThis,function(R,S){
'use strict';
const own=(x,k)=>Object.prototype.hasOwnProperty.call(x||{},k),copy=x=>JSON.parse(JSON.stringify(x)),fail=error=>({error});
const quest=g=>g?.campaign?.currentQuest, active=g=>!!quest(g)&&!R.terminal(g);
const ext=g=>{const s=S.store(g);return s.extra1058??={};};
const body=(g,h)=>h==='Aldric'?g:h==='Lyra'?g.lyra:h==='Seraphine'?g.seraphine:g.heroRuntimeStates?.[h]||g.extraHeroes?.[h];
const living=g=>(g.partyHeroes||[]).filter(h=>Number(body(g,h)?.hp)>0);
const holdsPartyQuestItem=(g,id)=>(g.partyQuestItems||[]).some(item=>(typeof item==='string'?item:item?.id)===id&&(typeof item==='string'||item.qty==null||Number(item.qty)>0));
const pos=(g,h)=>h==='Aldric'?g.hero:body(g,h);
const at=p=>p?Number(p.x)+','+Number(p.y):'';
const eid=e=>String(e?.workbookId||e?.enemyId||e?.type||'');
const q=g=>g.campaign?.genericQuest?.id===quest(g)?g.campaign.genericQuest:null;
const ecount=(g,t)=> (t?.enemies||[]).filter(e=>Number(e.hp)>0).length;
const receipt=(g,k,id)=>R.sourceReceipt(g,k,id);
const cardRules=()=>typeof module==='object'&&module.exports
 ?require('./healing-summons-rules-33627.js'):globalThis.ascHealingSummonsRules33627;
function unnaturalSilence(g,random=Math.random){
 const cards=cardRules();
 return Object.fromEntries(living(g).map(hero=>[hero,cards.draw(g,hero,1,{random})]));
}
function scatteredBones(g,card,context){
 if(!/\bBeast\b/i.test(String(card?.type||'')))return [];
 const rules=cardRules();
 return living(g).filter(hero=>rules.grant(g,hero,'Guarded',context));
}
function bottomQuietDiscovery(g,card,skipped,shuffle){
 const deck=g.searchDeck??=[];
 if(skipped.length)g.searchDeck=shuffle([...deck,...skipped]);
 g.searchDeck.push(card);
}
// These terrain-matched Search cards were originally printed as Exploration cards.
const searchInspectionCards={
 SD010:{count:2,elig:['Any Outdoor']},
 SD026:{count:1,elig:['Water','River','Cave','Waterfall']},
 SD037:{count:3,elig:['Outpost','Tower','Hills','Mountain']},
};
const handlesSearchInspection=id=>Object.hasOwn(searchInspectionCards,id);
function searchInspectionEligible(id,tile){
 if(id==='SD010')return !!tile?.traits?.includes('Outdoor');
 return handlesSearchInspection(id)&&eligible(searchInspectionCards[id],tile);
}
function inspectSearchCards(g,id){
 const cards=(g.searchDeck||[]).slice(0,searchInspectionCards[id].count);
 return {expected:cards.map(card=>card.uid||card.id),names:cards.map(card=>card.name||card.id)};
}
function applySearchInspection(g,id,choice){
 const current=inspectSearchCards(g,id),count=current.expected.length;
 if(!choice||!Array.isArray(choice.expected)||choice.expected.length!==count||
    !current.expected.every((key,index)=>key===choice.expected[index]))return false;
 const order=choice.order;
 if(order==='keep')return true;
 if(id==='SD026'){
  if(order!=='discard'||count!==1)return false;
  (g.partySearchDiscard1058??=[]).push(g.searchDeck.shift());
  return true;
 }
 const indices=id==='SD010'&&order==='swap'?[1,0]:order;
 if(!Array.isArray(indices)||indices.length!==count||new Set(indices).size!==count||
    indices.some(index=>!Number.isInteger(index)||index<0||index>=count))return false;
 const prefix=indices.map(index=>g.searchDeck[index]);
 if(count)g.searchDeck.splice(0,count,...prefix);
 return true;
}
function discardCompletedSearch(g,card,skipped,shuffle){
 (g.partySearchDiscard1058??=[]).push(card);
 if(skipped.length)g.searchDeck=shuffle([...(g.searchDeck||[]),...skipped]);
}
const oldRangerSignalEligible=tile=>eligible({elig:['Forest','Outpost','Hills']},tile);
const oldRangerSignalTarget=tile=>[tile?.terrain,tile?.type,...(tile?.traits||[])]
 .some(tag=>['Goblin Structure','Goblin Camp','Fortress'].includes(tag));
const vantagePointEligible=tile=>Array.isArray(tile?.traits)&&tile.traits.includes('Outdoor');
function vantagePointOptions(g,hasPlacement){
 const cards=[];
 for(const tile of g.pool||[]){
  if(!tile?.id||tile.fixed===true||tile.scripted===true||tile.sealed===true||cards.some(card=>card.id===tile.id)||!hasPlacement(tile))continue;
  const {id,name,terrain,type,reveal,firstVisit,ongoing,special}=tile;
  const open=Object.entries(tile.edges||{}).filter(([,edge])=>edge===true||edge===1||edge?.open===true&&!edge.blocked&&!edge.fractured).map(([direction])=>direction);
  cards.push({id,name,terrain,type,open,reveal,firstVisit,ongoing,special});
  if(cards.length===2)break;
 }
 return cards;
}
const searchConditionCards={
 SD046:{elig:['Forest','Road','Goblin Structure'],condition:'Rooted',duration:'Until the end of your turn.',actorOnly:true},
 SD052:{elig:['River','Cave','Marsh'],condition:'Slowed',duration:'Until the end of your next turn.'},
 SD053:{elig:['Cave','Forest','Beast Lair'],condition:'Rooted',duration:'Until removed.',actorOnly:true},
 SD055:{elig:['Goblin Camp','Fortress','Forge'],condition:'Burning',duration:'Until removed.',actorOnly:true},
 SD056:{elig:['Ruins','Crypt','Shrine'],condition:'Weakened',duration:'Until you Rest or an effect removes it.',actorOnly:true},
};
const caveInSearchEligible=tile=>eligible({elig:['Cave','Mine']},tile);
const shamanicMarkingsEligible=tile=>eligible({elig:['Ruins','Ritual Site','Goblin Camp']},tile);
const preparedPositionEligible=tile=>eligible({elig:['Fortress','Ruins','Outpost']},tile);
const handlesSearchCondition=id=>Object.hasOwn(searchConditionCards,id);
const searchConditionEligible=(id,tile)=>eligible(searchConditionCards[id],tile);
const searchConditionName=id=>searchConditionCards[id]?.condition;
const searchStatusRules=()=>typeof module==='object'&&module.exports
 ?require('./status-rules-33627.js'):globalThis.ascStatusRules33627;
function standFirmCard(g,hero,uid){
 if(hero!=='Seraphine'||!living(g).includes(hero))return null;
 const status=searchStatusRules(),unit=status.body(g,hero);
 if(status.actionError(unit,{duringTurn:false}))return null;
 return (g.seraphineHand||[]).find(card=>card.id==='H006-018'&&card.speed==='Reaction'&&card.cost===0&&typeof card.uid==='string'&&card.uid&&
  (uid===undefined||card.uid===uid))||null;
}
function searchRootedBlocked(g,hero){
 const status=searchStatusRules(),unit=status.body(g,hero);
 return status.has(unit,'Unstoppable')||status.has(unit,'Ward');
}
function searchRootedStandFirm(g,id,hero,uid){
 return searchConditionName(id)==='Rooted'&&!searchRootedBlocked(g,hero)?standFirmCard(g,hero,uid):null;
}
function canClearWebbedPassage(g,hero){
 const status=searchStatusRules(),unit=status.body(g,hero);
 return living(g).includes(hero)&&Number(unit.actions)>Number(unit.attackOnlyActions||0)&&
  !status.actionError(unit)&&!searchRootedBlocked(g,hero);
}
function clearWebbedPassage(g,hero){
 const status=searchStatusRules(),unit=status.body(g,hero);
 if(!unit?.statusDurations33628?.Rooted?.sources?.some(source=>source.source==='SD053'))return false;
 status.expire(unit,'source',{source:'SD053'});
 return true;
}
function payStandFirm(g,hero,uid){
 const card=standFirmCard(g,hero,uid);
 if(!card)return false;
 const [used]=g.seraphineHand.splice(g.seraphineHand.indexOf(card),1);
 (g.seraphineDiscard??=[]).push(used);
 return true;
}
const standFirmEnemyStatuses={
 'E021.SavagePounce':'Knocked Down',
 'E022.WebShot':'Rooted',
 'E031.NaturesWrath':'Rooted',
 'E077.GraspingCrown':'Rooted',
 'E081.RootSnare':'Rooted',
};
function standFirmEnemyRider(g,effect,world){
 if(effect.targetId!=='Seraphine')return false;
 const status=searchStatusRules(),unit=status.body(g,'Seraphine');
 if(effect.type==='status'&&standFirmEnemyStatuses[effect.ability]===effect.status)
  return !status.equipmentImmunity(g,'Seraphine',effect.status)&&!status.has(unit,'Unstoppable')&&!status.has(unit,'Ward');
 if(effect.ability!=='E024.BoarCharge'||effect.type!=='moveHero'||!effect.forced)return false;
 const tile=g.tiles?.[effect.toKey],shield=typeof module==='object'&&module.exports
  ?require('./tower-shield-1061.js'):globalThis.ascTowerShield1061;
 return !!tile&&tile.revealed!==false&&!tile.unrevealed&&!tile.faceDown&&
  world.edges(g,effect.fromKey).some(edge=>edge.key===effect.toKey&&!edge.blocked&&!edge.fractured)&&
  world.moveCost(g,'Seraphine',effect.toKey,{forced:true,forcedKind:effect.ability}).allowed&&
  !shield?.protectsPush(g,'Seraphine',effect.ability);
}
function applySearchCondition(g,id,tileKey,{actor,gain,random,log,turnToken,prevent}={}){
 const {condition,duration,actorOnly}=searchConditionCards[id];
 const status=searchStatusRules();
 const targets=living(g).filter(hero=>actorOnly?hero===actor:at(pos(g,hero))===tileKey);
 return targets.flatMap(hero=>{
  const unit=status.body(g,hero);
  if(!unit||Number(unit.hp)<=0||status.offBoard(unit))return [];
  const prior=status.has(unit,condition),metadata=unit.statusDurations33628?.[condition];
  if(gain){
   const applied=gain(hero,condition);
   if(prior&&status.has(unit,condition)&&unit.statusDurations33628){
    if(metadata)unit.statusDurations33628[condition]=metadata;
    else delete unit.statusDurations33628[condition];
   }
   if(applied===false||!status.has(unit,condition))return [];
  }else{
   if(!status.application(unit,condition,{game:g,hero,random,log}).allowed)return [];
   if(prevent?.(hero))return [];
   if(!prior)(unit.conditions??=[]).push(condition);
   if(!prior&&status.hollowPressure(g,hero,condition,{random,log})?.lost)return [];
  }
  status.recordTemporaryApplication(unit,condition,{source:id,duration,round:g.round,wasPresent:prior,
   token:turnToken?.(hero)??unit.statusActivation33627?.start??status.activationToken(g,hero)});
  return [hero];
 });
}
const travelReductionFields={SD081:'villageScout1061',SD042:'goblinPatrolSchedule1061',SD093:'supplyRoute1061'};
function travelReductionCount(g,id){
 const pending=g?.[travelReductionFields[id]];
 return pending?.scope===R.scope(g)&&pending.round===Number(g.round)&&Number.isSafeInteger(pending.count)
  ?Math.max(0,pending.count):0;
}
function grantTravelReduction(g,id){
 const receipt={scope:R.scope(g),round:Number(g.round),count:travelReductionCount(g,id)+1};
 g[travelReductionFields[id]]=receipt;
 return receipt;
}
function takeTravelReduction(g,id){
 const count=travelReductionCount(g,id);
 delete g[travelReductionFields[id]];
 return count;
}
function takeSupplyRoute(g,card,severityMode){
 if(!['rolled','fixed'].includes(severityMode)||!travelReductionCount(g,'SD093'))return 0;
 const encounters=typeof module==='object'&&module.exports?require('./encounter-deck-rules-33624.js'):globalThis.ascEncounterDeckRules33624;
 return encounters?.isGoblinTravelEncounter(card)?takeTravelReduction(g,'SD093'):0;
}
function preserveTravelReduction(before,next,id,freshAttempt){
 const field=travelReductionFields[id];
 if(!freshAttempt&&travelReductionCount(before,id)&&R.scope(before)===R.scope(next)&&Number(before.round)===Number(next.round))
  next[field]={...before[field]};
 else delete next[field];
}
const villageScoutCount=g=>travelReductionCount(g,'SD081');
const grantVillageScout=g=>grantTravelReduction(g,'SD081');
const takeVillageScout=g=>takeTravelReduction(g,'SD081');
const preserveVillageScout=(before,next,freshAttempt)=>preserveTravelReduction(before,next,'SD081',freshAttempt);
function preserveTravelReductions(before,next,freshAttempt){
 for(const id of Object.keys(travelReductionFields))preserveTravelReduction(before,next,id,freshAttempt);
}
const patrolScheduleEligible=tile=>eligible({elig:['Goblin Structure','Goblin Camp','Fortress']},tile);
const warPlansId='SD089',warPlansTerrain=['Goblin Camp','Fortress','Mine'],warPlansOp='GOBLIN_WAR_PLANS_DISCARD_1061';
function warPlans(g){
 const held=g?.campaign?.keptGoblinWarPlans1061;
 return held?.card?.id===warPlansId&&typeof held.hero==='string'?held:null;
}
function excludeKeptWarPlans(g){
 if(!warPlans(g))return;
 for(const field of ['searchDeck','partySearchDiscard1058']){
  if(g[field]?.some(card=>card.id===warPlansId))g[field]=g[field].filter(card=>card.id!==warPlansId);
 }
}
function keepWarPlans(g,hero,card){
 if(!g?.campaign||card?.id!==warPlansId||!g.partyHeroes?.includes(hero)||warPlans(g))return null;
 return g.campaign.keptGoblinWarPlans1061={hero,card:copy(card)};
}
function preserveWarPlans(before,next){
 if(!next?.campaign)return;
 const held=warPlans(before);
 if(held&&before.campaign.instanceId32537===next.campaign.instanceId32537)next.campaign.keptGoblinWarPlans1061=copy(held);
 else delete next.campaign.keptGoblinWarPlans1061;
 excludeKeptWarPlans(next);
}
function canDiscardWarPlans(g,hero,pending){
 return warPlans(g)?.hero===hero&&g.phase==='Hero Phase'&&g.partyHeroes?.includes(hero)&&pending?.card?.id&&
  ['rolled','fixed'].includes(pending.severityMode)&&Number.isSafeInteger(pending.severity)&&
  pending.severity>=1&&!pending.warPlansReduction1061&&pending.truePaths33621?.chosen!==null&&
  !pending.enemyScouts1061?.decision;
}
function discardWarPlans(g,hero,pending){
 if(!canDiscardWarPlans(g,hero,pending))return fail('Use your held Goblin War Plans before resolving your current Travel Encounter.');
 const {card}=warPlans(g);
 delete g.campaign.keptGoblinWarPlans1061;
 (g.partySearchDiscard1058??=[]).push(card);
 const severity=reduceVillageScoutSeverity(pending.severity,2);
 Object.assign(pending,{severity,roll:severity,text:severity<=2?pending.card.a:severity<=4?pending.card.b:severity<=6?pending.card.c:pending.card.d,
  warPlansReduction1061:2});
 return {cardId:card.id,severity,reduction:2};
}
const travelReductionTotal=pending=>Number(pending?.villageScoutReduction1061||0)+Number(pending?.goblinPatrolScheduleReduction1061||0)+Number(pending?.supplyRouteReduction1061||0)+Number(pending?.warPlansReduction1061||0);
function reduceVillageScoutSeverity(severity,count){
 return count?Math.max(1,severity-count):severity;
}
const enemyScoutsOp='ENEMY_SCOUTS_CHOOSE_1061';
function enemyScoutsOffer(g,p){
 if(p?.enemyScouts1061?.decision!==null)return null;
 const encounter=typeof module==='object'&&module.exports
  ?require('./encounter-effects-v1070.js'):globalThis.ascEncounterEffects1070;
 const count=encounter.scoutCount(g,p),heroes=living(g);
 return count&&heroes.length?{owner:p.enemyScouts1061.owner,heroes,count,severity:Number(p.severity??p.roll)}:null;
}
function chooseEnemyScouts(g,p,owner,recipient,commandId,random=Math.random){
 const stage=p?.enemyScouts1061;
 if(!stage||stage.owner!==owner)return {error:'Only the searching Hero may choose the Enemy Scouts reward.'};
 if(stage.decision){
  if(stage.decision.id===commandId&&stage.decision.recipient===recipient)return {duplicate:true,...stage.decision};
  return {error:'The Enemy Scouts choice is already saved.'};
 }
 const offer=enemyScoutsOffer(g,p);
 if(!offer||recipient!==null&&!offer.heroes.includes(recipient))return {error:'Choose a living party Hero or decline.'};
 const drawn=recipient===null?0:cardRules().draw(g,recipient,1,{random});
 stage.decision={id:commandId,recipient,drawn,severity:offer.severity,scouts:offer.count};
 return {...stage.decision};
}
const oldKingdomInscriptionTerrain=['Ruins','Crypt','Ancient'];
function oldKingdomInscription(g,hero,tile,random=Math.random){
 const unit=body(g,hero);
 if(!(Number(unit?.hp)>0))return {drawn:0,recovered:0};
 const drawn=cardRules().draw(g,hero,1,{random});
 const status=typeof module==='object'&&module.exports?require('./status-rules-33627.js'):globalThis.ascStatusRules33627;
 const capacity=status.maxHp(g,hero)-Number(unit.hp);
 const recovered=tile?.id==='L032'?0:status.withRecovery(unit,()=>
  status.recoveryAmount(unit,1,{capacity,round:g.round}));
 unit.hp=Number(unit.hp)+recovered;
 (g.adventureLog??=[]).unshift(`Old Kingdom Inscription: ${hero} recovers ${recovered} Health.`);
 if(g.adventureLog.length>1000)g.adventureLog.length=1000;
 return {drawn,recovered};
}
function setup(g){if(!active(g)||g.campaign.activeEvent!=='WE003'||g.partyResourceSetupOpen1058!==true)return {spent:0};const key=receipt(g,'we003','setup');g.partyResourceReceipts1058??={};if(own(g.partyResourceReceipts1058,key))return {spent:0,duplicate:true};const n=R.balances(g).supply>0?1:0;g.partySupplies33615=R.balances(g).supply-n;g.partyResourceReceipts1058[key]=true;return {spent:n};}
function evidenceObjective(g){return ['Q013','Q014','Q016'].includes(quest(g));}
const usesEvidence=S.usesEvidence;
function revealExtra(g,tile,choice){if(!active(g)||!tile)return {granted:0};if(tile.id==='L054'&&choice==='evidence'&&usesEvidence(g)){const a=R.award(g,'evidence',1,'reveal-evidence','L054');S.sync(g);return a;}if(tile.id==='L084'&&choice==='search'){const s=ext(g);if(s.lostHistory)return {granted:0,duplicate:true};s.lostHistory={status:'available',hero:tile.revealingHero33627||null,tileKey:Object.entries(g.tiles||{}).find(([,t])=>t===tile)?.[0]||null};return {granted:0,searchChoice:true};}return {granted:0};}
function eligible(card,tile){const t=[tile?.terrain,tile?.type,tile?.region,...(tile?.traits||[]),...(tile?.keywords||[]),...(tile?.poi||[]),...(tile?.resources||[]),...(tile?.pointsOfInterest||[]),...(tile?.resourceNodes||[])].flat().filter(Boolean).map(String);return Array.isArray(card?.elig)&&card.elig.some(e=>e==='Any'||e==='Any Outdoor'&&t.includes('Outdoor')||t.includes(e));}
// Reserve two eligible cards without Search Action or Search-limit expenditure.
function drawTwo(g,hero,tileKey,shuffle){const tile=g.tiles?.[tileKey],s=ext(g),claim=s.lostHistory;if(!active(g)||tile?.id!=='L084'||!claim||claim.status!=='available')return fail('Lost History Search reward is not available.');if(claim.hero&&claim.hero!==hero||tile.revealingHero33627&&tile.revealingHero33627!==hero)return fail('Only the revealing Hero may choose Lost History.');const deck=g.searchDeck??=[],discard=g.partySearchDiscard1058??=[],cards=[],skipped=[];if(!deck.length&&discard.length)deck.push(...shuffle(discard.splice(0)));while(deck.length&&cards.length<2){const c=deck.shift();(eligible(c,tile)?cards:skipped).push(c);}if(!cards.length){g.searchDeck=shuffle([...deck,...skipped]);claim.status='spent';return {changed:true,noEligible:true};}claim.status='offered';claim.hero=hero;claim.tileKey=tileKey;return {changed:true,pending:{kind:'search-choice1058',hero,round:Number(g.round||1),tileKey,cards,skipped,free:true,consumeSearch:false,source:'Lost History'}};}
function chooseSearch(g,p,hero,index){const claim=ext(g).lostHistory;if(!claim||claim.status!=='offered'||p?.kind!=='search-choice1058'||p.hero!==hero||claim.hero!==hero||claim.tileKey!==p.tileKey||p.round!==Number(g.round)||!Number.isInteger(index)||index<0||index>=p.cards.length)return fail('Choose one offered Lost History Search card.');claim.status='chosen';return {changed:true,pending:{kind:'search',hero,round:p.round,tileKey:p.tileKey,card:p.cards[index],skipped:[...(p.skipped||[]),...p.cards.filter((_,i)=>i!==index)],free:true,consumeSearch:false,source:'Lost History',lostHistory1058:true,offered:p.cards,originalSkipped:p.skipped||[]}};}
function settleSearch(g,p,cancel,shuffle){if(!p?.lostHistory1058)return null;const claim=ext(g).lostHistory;if(!claim||claim.status!=='chosen')return fail('Lost History Search reward was already resolved.');if(cancel){claim.status='offered';return {changed:true,cancelled:true,pending:{kind:'search-choice1058',hero:p.hero,round:p.round,tileKey:p.tileKey,cards:p.offered,skipped:p.originalSkipped,free:true,consumeSearch:false,source:p.source}};}claim.status='spent';g.searchDeck=shuffle([...(g.searchDeck||[]),...(p.skipped||[])]);if(!['SD027','SD089'].includes(p.card?.id)){if(p.card?.id==='SD045')g.searchDeck.push(p.card);else(g.partySearchDiscard1058??=[]).push(p.card);}return {changed:true,cancelled:false};}
// WE006's first objective receipt is distinct from EN035's printed additional Suspicion.
function suspicion(g,kind,source){if(!active(g)||g.campaign?.activeEvent!=='WE006')return {changed:false};const s=ext(g),key=kind==='first'?'first-objective':String(source);s.suspicionReceipts??={};if(own(s.suspicionReceipts,key))return {changed:false};const a=q(g);if(!a)return {changed:false};a.flags??={};a.counters??={};if(kind==='first'&&a.flags.we006Evidence1058){s.suspicionReceipts[key]=true;return {changed:false};}s.suspicionReceipts[key]=true;if(kind==='first')a.flags.we006Evidence1058=true;const marker=S.placeSuspicion(g);if(!marker.ignored&&marker.suspicion>=3&&!a.flags.suspicion3Spawned)s.suspicionReinforcement=true;return marker;}
function evidenceGain(g,before,source){if(R.balances(g).evidence<=before)return {changed:false};return suspicion(g,'first',source);}
function ledgerGain(g,before){if((g.partyQuestItems||[]).includes('LT163')&&!before?.includes('LT163'))return suspicion(g,'first','LT163');return {changed:false};}
function reinforcement(g,tiles,place=tile=>S.spawn(tile,'E036',1)){
 if(!active(g)||g.campaign?.activeEvent!=='WE006')return 0;
 const s=ext(g),a=q(g);
 if(!a||!s.suspicionReinforcement||a.flags?.suspicion3Spawned)return 0;
 const target=(tiles||[]).find(tile=>tile&&Object.values(g.tiles||{}).includes(tile));
 if(!target)return 0;
 const count=place(target);
 if(count){
  s.suspicionReinforcement=false;
  (a.flags??={}).suspicion3Spawned=true;
 }
 return count;
}
function crownGateSuspicionReinforcement(g,origin,makeEnemy){
 const progress=q(g),sources=g.partyResourceSources1058;
 if(quest(g)!=='Q016'||g.campaign.activeEvent!=='WE006'||sources?.scope!==R.scope(g)||
    !sources.extra1058?.suspicionReinforcement||Number(progress?.counters?.suspicion||0)<3||
    progress?.flags?.suspicion3Spawned)return null;
 const world=typeof module==='object'&&module.exports?require('./enemy-world-v1074.js'):globalThis.ascEnemyWorld1074;
 const neighbors=world.edges(g,origin).filter(edge=>!edge.blocked&&!edge.fractured);
 // A face-down neighbor can be an equally close entry. Keep the
 // reinforcement pending until its placement is determined.
 if(neighbors.some(({key})=>{
  const tile=g.tiles[key];
  return tile.revealed===false||tile.unrevealed||tile.faceDown;
 }))return null;
 const gates=neighbors.filter(({key})=>g.tiles[key].id==='L064'&&world.openRevealedConnection(g,origin,key));
 if(gates.length!==1)return null;
 const {key}=gates[0];
 const count=reinforcement(g,[g.tiles[key]],()=>{
  const enemy=makeEnemy('E036');
  if(!enemy)return 0;
  world.placeEnemy1061(g,key,enemy,{triggerCloseGuard:true});
  return 1;
 });
 return count?{tileKey:key,enemyId:'E036'}:null;
}
function ensureBattle(g,p,ids){const s=S.store(g),serial=p.encounterSerial33621;if(p.card.id==='EN088'&&ids.length&&!s.battles[serial]&&!own(g.partyResourceReceipts1058,receipt(g,'encounter',serial)))s.battles[serial]={type:'lore',remaining:[...new Set(ids)]};if(s.battles[serial])Object.assign(s.battles[serial],{cardId:p.card.id,severity:p.severity,actor:p.hero,origin:p.origin});}
function battleBefore(g){return Object.entries(S.store(g).battles||{}).map(([serial,b])=>({serial,card:b.cardId,type:b.type,actor:b.actor,origin:b.origin,severity:b.severity,remaining:[...(b.remaining||[])]}));}
function afterCombat(g,previous){
 const battles=S.store(g).battles||{};
 for(const prior of previous||[]){
  const award=g.partyResourceReceipts1058?.[receipt(g,'encounter',prior.serial)];
  if(own(battles,prior.serial)||!award)continue;
  if(prior.card==='EN035'&&prior.type==='evidence'&&award.evidenceGranted>0)
   suspicion(g,'encounter','EN035-'+prior.serial);
  if(prior.card==='EN053'&&!Object.values(g.tiles||{}).some(tile=>(tile.enemies||[])
   .some(enemy=>eid(enemy)==='E065'&&Number(enemy.hp)>0)))queueSearch(g,prior.actor,'Clan Memory',prior.serial);
 }
}
function quietCrownVictory(g,serial,legacyEncounter){
 const before=R.balances(g).evidence;
 const result=legacyEncounter?S.legacyQuietCrownEvidence(g,legacyEncounter):S.quietCrownVictory(g,serial);
 if(result.granted>0){
  evidenceGain(g,before,'encounter');
  suspicion(g,'encounter','EN035-'+serial);
 }
 return result;
}
function queueSearch(g,actor,source,id){if(!g.partyHeroes?.includes(actor))return false;const s=ext(g);s.searchRewards??={};const k=String(id);if(own(s.searchRewards,k))return false;s.searchRewards[k]={actor,source,status:'available'};return true;}
function directSearch(g,hero,id,shuffle){const r=ext(g).searchRewards?.[String(id)],tileKey=at(pos(g,hero)),tile=g.tiles?.[tileKey];if(!r||r.status!=='available'||r.actor!==hero||!tile||!active(g))return fail('No available printed Search reward.');const deck=g.searchDeck??=[],discard=g.partySearchDiscard1058??=[],skipped=[];if(!deck.length&&discard.length)deck.push(...shuffle(discard.splice(0)));let card;while(deck.length){const c=deck.shift();if(eligible(c,tile)){card=c;break;}skipped.push(c);}if(!card){g.searchDeck=shuffle([...deck,...skipped]);r.status='spent';return {changed:true,noEligible:true};}r.status='chosen';return {changed:true,pending:{kind:'search',hero,round:Number(g.round),tileKey,card,skipped,free:true,consumeSearch:false,source:r.source,directReward1058:String(id)}};}
function settleDirect(g,p,cancel,shuffle){if(!p?.directReward1058)return null;const r=ext(g).searchRewards?.[p.directReward1058];if(!r||r.status!=='chosen')return fail('Search reward already resolved.');if(cancel){return fail('This printed reward must resolve the offered Search card.');}r.status='spent';g.searchDeck=shuffle([...(g.searchDeck||[]),...(p.skipped||[])]);if(!['SD027','SD089'].includes(p.card?.id)){if(p.card?.id==='SD045')g.searchDeck.push(p.card);else(g.partySearchDiscard1058??=[]).push(p.card);}return {changed:true};}
function choiceNeeded(p){const n=Number(p?.severity),k=p?.card?.id;return k==='EN067'&&n>=3&&n<=4||k==='EN053'&&n>=5&&n<=6||k==='EN065'&&n>=3||k==='EN080'&&n>=3&&n<=4||k==='EN045'&&n>=3;}
function validateChoice(g,p,choice){if(!choiceNeeded(p))return {};const k=p.card.id;if(k==='EN067'){if(!['supply','inspect'].includes(choice?.kind))return fail('Choose Supply or inspect three Locations.');if(choice.kind==='inspect'){const n=Math.min(3,(g.pool||[]).length);if(choice.fingerprint!==JSON.stringify((g.pool||[]).slice(0,n)))return fail('Location stack changed. Inspect it again.');}}else if(k==='EN053'){if(!['fight','discard'].includes(choice?.kind))return fail('Choose fight or have every living Hero discard one card.');if(choice.kind==='discard'&&!living(g).every(h=>Number.isInteger(choice.cards?.[h])&&R.zones(g,h)?.hand?.[choice.cards[h]]))return fail('Every living Hero must choose a card to discard.');}else if(['EN065','EN080'].includes(k)){if(!['fight','pacify'].includes(choice?.kind)||k==='EN065'&&p.severity>=5&&p.severity<=6&&choice.kind==='pacify')return fail('Choose Fight or a currently permitted Pacify.');}else if(k==='EN045'&&!['escort','decline'].includes(choice?.kind))return fail('Choose whether to escort the Civilians.');return {};}
function applyChoice(g,p,choice,hero){const err=validateChoice(g,p,choice);if(err.error)return err;const k=p.card.id,serial=p.encounterSerial33621;const s0=ext(g);s0.encounterChoices??={};if(own(s0.encounterChoices,serial))return fail('Encounter choice already resolved.');let granted=0,skipSpawns=false;if(k==='EN067'&&choiceNeeded(p)){if(choice.kind==='supply')granted=R.award(g,'supply',1,'encounter',serial).granted||0;else{/* inspection is read-only; no printed reorder permission */}skipSpawns=true;}if(k==='EN053'&&choice?.kind==='discard'){for(const h of living(g)){const z=R.zones(g,h);z.discard.push(z.hand.splice(choice.cards[h],1)[0]);}granted=R.award(g,'lore',1,'encounter',serial).granted||0;skipSpawns=true;}if((k==='EN065'||k==='EN080')&&choice?.kind==='pacify'){if(Number(p.severity)<=4){granted=R.award(g,'lore',1,'encounter',serial).granted||0;skipSpawns=true;}if(k==='EN065')S.boundSpiritFavor(g);}
 if(k==='EN045'&&choiceNeeded(p)){skipSpawns=Number(p.severity)<=4;const s=ext(g);s.escorts??={};if(choice.kind==='escort'&&!s.escorts[serial])s.escorts[serial]={actor:hero,remaining:Number(p.severity)<=4?1:2,saved:0,active:true,origin:at(pos(g,hero)),enemies:[]};}
 s0.encounterChoices[serial]=choice.kind;if(k==='EN053'&&choice?.kind==='discard')queueSearch(g,hero,'Clan Memory',serial);return {granted,skipSpawns,searchReward:k==='EN053'&&choice?.kind==='discard'};}
// Lost Child (EN019) Severity 3–4 is a deferred, owner-specific opportunity,
 // not an immediate reward or an unexplained Action penalty.
 function lostChildRows(g){return g?.campaign?.lostChild1064||{}}
 function lostChildLog(g,message){(g.adventureLog??=[]).unshift(message);if(g.adventureLog.length>1000)g.adventureLog.length=1000}
 function queueLostChild(g,p,actor){
  const key=R.scope(g)+':'+String(p.encounterSerial33621),rows=g.campaign.lostChild1064??={};
  if(own(rows,key))return {duplicate:true};
  rows[key]={owner:actor,sourceScope:R.scope(g),sourceQuest:quest(g),state:'queued'};
  lostChildLog(g,'LOST CHILD — '+actor+' may spend 1 Action during the next Quest to search for the child (+1 Reputation, +10 Gold).');
  return {queued:true,owner:actor}
 }
 function preserveLostChild(before,next){if(!next?.campaign)return;const rows=before?.campaign?.lostChild1064;if(rows&&typeof rows==='object')next.campaign.lostChild1064=copy(rows);else delete next.campaign.lostChild1064}
 function setupLostChild(before,next){preserveLostChild(before,next);const scope=R.scope(next);for(const row of Object.values(lostChildRows(next))){if(row.state==='queued'&&row.sourceScope!==scope){row.state='active';row.activeScope=scope;row.activeQuest=quest(next)}else if(row.state==='active'&&row.activeScope!==scope)row.state='expired'}}
 function lostChildOffers(g,actor){return Object.entries(lostChildRows(g)).filter(([,row])=>row.owner===actor&&row.state==='active'&&row.activeScope===R.scope(g)&&active(g)).map(([id])=>id)}
 function lostChildSearch(g,actor,id){
  if(!lostChildOffers(g,actor).includes(id)||!living(g).includes(actor)||g.phase!=='Hero Phase'||g.passedHeroes32521?.[actor])return fail('Only the drawing Hero may search during the next active Quest.');
  const b=body(g,actor),status=typeof module==='object'&&module.exports?require('./status-rules-33627.js'):globalThis.ascStatusRules33627;
  if(status?.actionError?.(b)||status?.has(b,'Stunned')||status?.has(b,'Knocked Down')||Number(b.actions||0)-Number(b.attackOnlyActions||0)<1)return fail('Lost Child requires 1 general Action from the drawing Hero.');
  b.actions--;lostChildRows(g)[id].state='claimed';g.gold=Number(g.gold||0)+10;g.reputation=Number(g.reputation||0)+1;
  lostChildLog(g,'LOST CHILD — '+actor+' spends 1 Action and finds the child. Party gains 10 Gold and +1 Reputation.');
  return {resolved:true,cost:1,gold:10,reputation:1}
 }
 function special(p){return p?.card?.id==='EN019'&&Number(p.severity)>=1&&Number(p.severity)<=4||choiceNeeded(p)||p?.card?.id==='EN055'&&Number(p.severity)<=2||p?.card?.id==='EN045'&&Number(p.severity)<=2;}
function encounterGroups(g,p,choice){const k=p.card.id,n=Number(p.severity);let list=[];if(k==='EN053'&&choice.kind==='fight')list=[['E065',1]];if(k==='EN065'){if(n<=4&&choice.kind==='fight')list=[['E081',1]];if(n>=5&&n<=6)list=[['E081',1],['E083',1]];if(n>=7)list=[['E081',choice.kind==='pacify'?1:2],['E083',1]];}if(k==='EN080'&&choice.kind==='fight')list=[['E094',1]];if(k==='EN045'&&n>=5)list=n<=6?[['E040',1],['E045',1]]:[['E046',1],['E045',2]];return list;}
function resolveSpecial(g,p,choice,actor,env={}){if(!active(g)||!special(p)||p.hero!==actor||!Number.isSafeInteger(Number(p.encounterSerial33621)))return fail('No eligible resource Encounter is pending.');const serial=p.encounterSerial33621,k=p.card.id,origin=p.origin||pos(g,actor),tile=g.tiles?.[at(origin)];if(!tile)return fail('Encounter origin is missing.');
 if(k==='EN065'){
  const terrain=typeof module==='object'&&module.exports?
   require('./merchant-terrain-rules-33627.js'):globalThis.ascMerchantTerrainRules33627;
  if(at(pos(g,actor))!==at(origin)||tile.revealed===false||tile.unrevealed||tile.faceDown||
     terrain?.eligibleEncounterIndex([p.card],tile)!==0)
   return fail('Resolve Bound Spirit at the Hero’s revealed Spirit, Grove, or Ancient Forest Location.');
 }
 let out;if(choiceNeeded(p)){
  const e=ext(g),severity=Number(p.severity);
  if(k==='EN065'&&S.boundSpiritAllied(g)&&(severity<=4||severity>=7)){
   choice={kind:'pacify'};S.useBoundSpiritAutomatic(g);
  }
  if(k==='EN080'&&severity<=4&&!e.autoPacify1058&&
     (g.campaign?.c5GhostFleetReleased===true||g.campaign?.ghostFleetReleased===true)){
   choice={kind:'pacify'};e.autoPacify1058=true;
  }
  out=applyChoice(g,p,choice,actor);if(out.error)return out;}else{const mark=ext(g);mark.encounterChoices??={};if(own(mark.encounterChoices,serial))return fail('Encounter already resolved.');mark.encounterChoices[serial]='immediate';out={granted:0,skipSpawns:true};if(k==='EN055')out.granted=R.award(g,'lore',1,'encounter',serial).granted||0;else if(k==='EN045')g.reputation=Number(g.reputation||0)+1;else if(k==='EN019'){if(Number(p.severity)<=2){g.reputation=Number(g.reputation||0)+1;lostChildLog(g,'LOST CHILD — '+actor+' returns the child safely. Party gains +1 Reputation.')}else Object.assign(out,queueLostChild(g,p,actor));}}
 const groups=out.skipSpawns?[]:encounterGroups(g,p,choice),created=[];for(const [id,count] of groups){if(typeof env.makeEnemy!=='function')return fail('Missing authorized Enemy factory.');for(let i=0;i<count;i++){const e=env.makeEnemy(id);if(!e)return fail('Unknown authored Enemy '+id);e.encounterToken='PR1058-'+R.scope(g)+'-'+serial;e.roomEnemyId3301='PR1058-'+R.scope(g)+'-'+serial+'-'+created.length;created.push(e);}}
 // Scale only ordinary non-Elite/non-Boss figures, as printed by the travel rules.
 const ordinary=created.filter(e=>!/\b(?:Elite|Boss|Legendary)\b/i.test([e.difficulty,e.traits].flat().join(' ')));const size=(g.partyHeroes||[]).length;if(size===1&&created.length>=2&&ordinary.length)created.splice(created.indexOf(ordinary[ordinary.length-1]),1);if(size>=3&&ordinary.length){for(let i=0;i<(size>=4?2:1);i++){const e=env.makeEnemy(eid(ordinary[0]));e.encounterToken='PR1058-'+R.scope(g)+'-'+serial;e.roomEnemyId3301='PR1058-'+R.scope(g)+'-'+serial+'-extra'+i;created.push(e);}}
 if(k==='EN065'){
  const world=typeof module==='object'&&module.exports?
   require('./enemy-world-v1074.js'):globalThis.ascEnemyWorld1074;
  for(const enemy of created)world.placeEnemy1061(g,at(origin),enemy,{triggerCloseGuard:true});
 }else (tile.enemies??=[]).push(...created);
 const ids=created.map(e=>e.roomEnemyId3301);if(ids.length&&['EN053','EN065','EN080'].includes(k)){S.store(g).battles[serial]={type:'lore',cardId:k,severity:p.severity,actor,origin:p.origin,remaining:ids,pacified:choice?.kind==='pacify'?1:0,...(k==='EN065'?{card:copy(p.card),
  pacifiable:created.filter(enemy=>eid(enemy)==='E081').map(enemy=>enemy.roomEnemyId3301),defeatedPacifiable:[],
  rotSpirit:created.find(enemy=>eid(enemy)==='E083')?.roomEnemyId3301??null}:{})};g.activeEncounter320={token:created[0].encounterToken,id:k,name:p.card.name,severity:p.severity,origin:p.origin,reward:'',failure:p.card.failure};}if(k==='EN045')attachEscortEnemies(g,p,ids);if(k!=='EN065'||!ids.length)(g.encDiscard??=[]).push(copy(p.card));if(p.firstVisitTileKey&&g.tiles?.[p.firstVisitTileKey])g.tiles[p.firstVisitTileKey].visited=true;return {...out,changed:true,combatChanged:created.length>0,resourceChanged:true,fullStateChanged:true,spawned:created.map(e=>({roomEnemyId:e.roomEnemyId3301,tileKey:at(origin)}))};}
function pacify(g,actor,enemyId){return S.chooseBoundSpirit(g,actor,enemyId);}
function frightenedRefugeeEscorts(g){
 const source=g.partyResourceSources1058;
 return source?.scope===R.scope(g)?source.extra1058?.frightenedRefugeeEscorts||[]:[];
}
function startFrightenedRefugeeEscort(g,hero){
 if(!active(g)||!living(g).includes(hero))return false;
 (ext(g).frightenedRefugeeEscorts??=[]).push(hero);
 return true;
}
function finishFrightenedRefugeeEscorts(g,hero,tileKey){
 const tile=g.tiles[tileKey],escorts=frightenedRefugeeEscorts(g);
 if(tile?.id!=='L000'||tile.revealed===false||tile.faceDown||tile.unrevealed||
    at(pos(g,hero))!==tileKey||!living(g).includes(hero)||!escorts.includes(hero))return 0;
 const remaining=escorts.filter(owner=>owner!==hero),gold=10*(escorts.length-remaining.length);
 ext(g).frightenedRefugeeEscorts=remaining;
 g.gold=Number(g.gold||0)+gold;
 (g.adventureLog??=[]).unshift(`Frightened Refugee: ${hero} completes the escort to Stonebrook. Gain ${gold} Gold.`);
 return gold;
}
function attachEscortEnemies(g,p,ids){const e=ext(g).escorts?.[p.encounterSerial33621];if(e)e.enemies=[...new Set(ids)];}
function escortArrival(g,hero){if(!active(g)||!living(g).includes(hero))return {granted:0};const t=S.tileAt(g,hero);if(!t||!(t.id==='L051'||/\bUrban\b/i.test([t.terrain,...(t.traits||[])].join(' '))&&/\bHub\b/i.test([t.type,...(t.traits||[]),...(t.keywords||[])].join(' '))))return {granted:0};const liveIds=new Set(Object.values(g.tiles||{}).flatMap(t=>(t.enemies||[]).filter(e=>Number(e.hp)>0).map(e=>e.roomEnemyId3301)));let granted=0;for(const [serial,e] of Object.entries(ext(g).escorts||{})){if(!e.active||e.actor!==hero||e.origin===at(pos(g,hero))||e.enemies.some(id=>liveIds.has(id)))continue;const n=e.remaining;e.remaining=0;e.saved+=n;e.active=false;granted+=R.award(g,'supply',n,'civilian-escort',serial).granted||0;g.reputation=Math.min(10000,Number(g.reputation||0)+1);}return {granted};}
function abandonEscorts(g){if(!R.terminal(g))return false;let changed=false;for(const e of Object.values(g.partyResourceSources1058?.extra1058?.escorts||{})){if(e.active){e.active=false;if(!e.saved){g.reputation=Number(g.reputation||0)-1;changed=true;}}}return changed;}
// A shared explicit, persisted roll window. Producers call enqueue only after
// a legal authored action/entry; no generic client-supplied roll producer.
function pending(g){return (g?.partyResourceSources1058?.scope===R.scope(g)?g.partyResourceSources1058.extra1058?.rolls:[])?.find(p=>!p.resolved)||null;}
function enqueue(g,actor,source,tileKey,stamp,roll,extra={}){if(!active(g)||!g.partyHeroes?.includes(actor)||!g.tiles?.[tileKey])return null;const s=ext(g);s.rollStamps??={};s.rolls??=[];const k=source+':'+stamp;if(own(s.rollStamps,k))return null;const result=roll(6);if(!Number.isInteger(result)||result<1||result>6)return null;s.rollStamps[k]=true;const p={kind:source.startsWith('Q')?'quest-roll':'hazard',source,tileKey,actor,sides:6,result,scope:R.scope(g),round:Number(g.round),resolved:false,...extra};s.rolls.push(p);return p;}
function pursuitEntry(g,actor,k,roll){
 const id=quest(g),tile=g.tiles?.[k];
 if(!active(g)||!tile||!['Q023','Q035','Q047'].includes(id)||k==='0,0'||
    id==='Q023'&&!/Underground|Buried/i.test([tile.terrain,tile.type,...(tile.traits||[])].join(' ')))return null;
 const state=ext(g);state.entered??={};
 if(own(state.entered,k))return null;
 state.entered[k]=true;
 return ecount(g,tile)?null:enqueue(g,actor,id+'_PURSUIT',k,k,roll);
}
function entry(g,actor,from,to,roll,opts={}){
 const k=at(to),tile=g.tiles?.[k];
 if(!active(g)||at(from)===k||!tile||!S.connected(g,at(from)).includes(tile))return [];
 const out=[];
 const add=(source,stamp,extra)=>{
  const p=enqueue(g,actor,source,k,stamp,roll,extra);
  if(p)out.push(p);
 };
 if(tile.id==='L025')add('L025_TRAP',tile.id);
 if(tile.id==='L028')add('L028_SPORES',tile.id);
 if(tile.id==='L029'&&opts.forced===true)add('L029_DEBRIS',opts.commandId||g.round,{victim:actor});
 const pursuit=pursuitEntry(g,actor,k,roll);
 if(pursuit)out.push(pursuit);
 const gold=finishFrightenedRefugeeEscorts(g,actor,k);
 if(gold)out.push({source:'SD078',actor,gold});
 return out;
}
function volcanicVent(g,actor){
 const tileKey=at(pos(g,actor)),tile=g.tiles?.[tileKey];
 return tile?.id==='L033'&&tile.revealed!==false&&!tile.unrevealed&&!tile.faceDown?tileKey:null;
}
function volcanicAttack(g,actor,attackId,roll){
 const tileKey=volcanicVent(g,actor);
 return tileKey&&attackId?enqueue(g,actor,'L033_BURST',tileKey,actor+':'+attackId,roll):null;
}
function attack(g,actor,commandId,roll,heavy){const k=at(pos(g,actor)),t=g.tiles?.[k];if(!active(g)||!t)return null;let source,stamp;if(t.id==='L017'&&heavy){source='L017_STRUCTURE';stamp=g.round;}if(t.id==='L018'&&heavy){source='L018_RUBBLE';stamp=g.round;}if(t.id==='L031'&&heavy){source='L031_CHARGES';stamp=g.activeEncounter320?.token||g.mechanics33621?.encounterSerial||'scripted';}if(t.id==='L033')return volcanicAttack(g,actor,commandId,roll);return source?enqueue(g,actor,source,k,t.id+':'+stamp,roll):null;}
function attune(g,actor,roll){const t=S.tileAt(g,actor),s=g.campaign?.c34Quest;const targets=Object.entries(s?.objectives||{}).filter(([,o])=>o.loc==='L113'&&Number(o.hp)>0);if(quest(g)!=='Q032'||t?.id!=='L113'||ecount(g,t)||!targets.length||pending(g))return fail('Attune requires an unresolved Tone and a clear Resonance Chamber.');return enqueue(g,actor,'Q032_TONE',at(pos(g,actor)),targets[0][0],roll,{tone:targets[0][0]})||fail('This Tone has already been rolled.');}
function finishRoll(g,actor,env={}){const p=pending(g);if(!p||p.actor!==actor||p.round!==Number(g.round)||p.scope!==R.scope(g))return fail('No pending authored roll for this Hero.');const t=g.tiles?.[p.tileKey];if(!t)return fail('The hazard Location changed.');const n=p.result,st=body(g,p.victim||actor);let spawned=0,heroChanged=false,combatChanged=false,exploration=false;
 const damage=(h,n,source)=>{
  const node=typeof module==='object'&&module.exports;
  const statuses=node?require('./status-rules-33627.js'):globalThis.ascStatusRules33627;
  const world=node?require('./enemy-world-v1074.js'):globalThis.ascEnemyWorld1074;
  if(source==='L033_BURST'){
   const target=body(g,h);
   const amount=statuses.has(target,'Fireproof')?0:statuses.trailwiseDamage(g,h,n,{encounter:world.encounter(g),log:env.log});
   if(amount&&env.damage)env.damage(g,h,amount,source,{damageType:'Fire'});
   else if(amount)statuses.heroDamage(g,h,amount,{damageType:'Fire',log:env.log});
   if(amount&&Number(target?.hp)<=0)statuses.markHeroDefeated(g,h);
   heroChanged=true;
   return;
  }
  const amount=p.kind==='hazard'?statuses?.trailwiseDamage(g,h,n,{encounter:world?.encounter(g),log:env.log})??n:n;
  if(amount&&env.damage)env.damage(g,h,amount,source);
  else if(amount){
   const b=body(g,h),pending=statuses?.directHeroDamage1061(g,h,amount,{log:env.log})??amount;
   if(b)b.hp=Math.max(0,Number(b.hp||0)-pending);
  }
  heroChanged=true;
 };
 const heal=(h,n)=>{if(env.heal)env.heal(g,h,n);else{const b=body(g,h);if(b&&b.hp>0)b.hp=Math.min(Number(b.maxHp||b.hp),b.hp+n);}heroChanged=true;};
 const spawn=(tile,id,count=1)=>{if(typeof env.spawn!=='function')throw Error('Missing authorized Enemy factory');const x=env.spawn(tile,id,count);spawned+=x;combatChanged||=x>0;};
 const allDamage=()=>{for(const h of living(g))if(at(pos(g,h))===p.tileKey)damage(h,1,p.source);for(const e of t.enemies||[])if(Number(e.hp)>0){e.hp=Math.max(0,e.hp-1);combatChanged=true;}};
 if(p.source==='L025_TRAP'&&n<=3){damage(actor,2,p.source);st.locationMovementEndedRound=g.round;st.partyMoveBlocked1058={round:g.round,activation:g.roomAuthority3300?.activationSeq??null};}
 if(p.source==='L028_SPORES'&&n<=3){
  const status=searchStatusRules();
  if(status.application(st,'Poisoned',{game:g,hero:actor,log:env.log}).allowed&&!status.has(st,'Poisoned')){
   (st.conditions??=[]).push('Poisoned');status.recordApplication(st,'Poisoned',{round:g.round});
  }
  heroChanged=true;
 }
 if(p.source==='L029_DEBRIS'&&n>=3)damage(p.victim||actor,1,p.source);
 if(p.source==='L017_STRUCTURE'&&n===6||p.source==='L031_CHARGES'&&n>=4)allDamage();
 if(p.source==='L018_RUBBLE'&&n>=5&&!t.rubbleSearch&&!t.rubble1058){
  t.rubbleIntroducedDifficultTerrain1058=!(t.traits||[]).includes('Difficult Terrain');
  t.rubble1058=true;
  if(t.rubbleIntroducedDifficultTerrain1058)(t.traits??=[]).push('Difficult Terrain');
  exploration=true;
 }
 if(p.source==='L033_BURST'&&n===1||p.source==='L035_FORGE'&&n===1)damage(actor,1,p.source);
 if(p.source==='Q032_TONE'){const s=g.campaign.c34Quest,o=s.objectives[p.tone];if(!o||o.hp<=0)return fail('Tone already resolved.');let die=n;if(die<=2&&(g.campaign.c3EddaSupport||g.campaign.c3EddaRescued)&&!s.flags?.eddaTone1058){(s.flags??={}).eddaTone1058=true;die=3;}if(die<=2)damage(actor,1,p.source);else if(die>=5)heal(actor,1);o.hp=0;const done=Object.values(s.objectives).filter(x=>x.loc==='L113'&&x.hp<=0).length,total=Object.values(s.objectives).filter(x=>x.loc==='L113').length;if(done>=total){g.partyQuestItems??=[];if(!holdsPartyQuestItem(g,'LT170'))g.partyQuestItems.push('LT170');g.campaign.c3Instability=Math.max(0,Number(g.campaign.c3Instability??2)-1);}if((g.partyHeroes||[]).length>=3&&done<=((g.partyHeroes||[]).length>=4?2:1))spawn(t,'E061');}
 if(/_PURSUIT$/.test(p.source)){const defs={Q023:['E040','E041','E045'],Q035:['E058','E061','E064'],Q047:['E078','E079','E085']},ids=defs[quest(g)],id=n<=2?ids[0]:n===5?ids[1]:n===6?ids[2]:null;if(id){const s=ext(g),count=Number(s.pursuitSpawns||0);s.pursuitSpawns=count+1;const ignore=quest(g)==='Q035'&&holdsPartyQuestItem(g,'LT169')||quest(g)==='Q047'&&(g.campaign.c4HollowPathMapped||g.campaign.hollowPathMapped);if(!(ignore&&count===0)){const size=(g.partyHeroes||[]).length,bonus=defs[quest(g)][0];if(quest(g)==='Q023'&&size===3&&count===0)spawn(t,bonus,1);else{spawn(t,id,1);if(size>=3&&count<(size>=4?2:1))spawn(t,bonus,1);}}}}
 p.resolved=true;return {changed:true,roll:n,source:p.source,spawned,combatChanged,heroChanged,exploration};}
function moveBlocked(g,h){const b=body(g,h)?.partyMoveBlocked1058;return b?.round===Number(g.round)&&(b.activation==null||b.activation===g.roomAuthority3300?.activationSeq);}
return {ext,setup,unnaturalSilence,scatteredBones,bottomQuietDiscovery,handlesSearchInspection,searchInspectionEligible,inspectSearchCards,applySearchInspection,discardCompletedSearch,oldRangerSignalEligible,oldRangerSignalTarget,vantagePointEligible,vantagePointOptions,caveInSearchEligible,shamanicMarkingsEligible,preparedPositionEligible,handlesSearchCondition,searchConditionEligible,searchConditionName,standFirmCard,searchRootedStandFirm,canClearWebbedPassage,clearWebbedPassage,payStandFirm,standFirmEnemyRider,applySearchCondition,villageScoutCount,grantVillageScout,takeVillageScout,preserveVillageScout,reduceVillageScoutSeverity,travelReductionCount,grantTravelReduction,takeTravelReduction,takeSupplyRoute,preserveTravelReductions,patrolScheduleEligible,warPlansId,warPlansTerrain,warPlansOp,warPlans,excludeKeptWarPlans,keepWarPlans,preserveWarPlans,canDiscardWarPlans,discardWarPlans,travelReductionTotal,enemyScoutsOp,enemyScoutsOffer,chooseEnemyScouts,oldKingdomInscriptionTerrain,oldKingdomInscription,special,resolveSpecial,preserveLostChild,setupLostChild,lostChildOffers,lostChildSearch,pacify,queueSearch,directSearch,settleDirect,usesEvidence,evidenceObjective,revealExtra,eligible,drawTwo,chooseSearch,settleSearch,suspicion,evidenceGain,ledgerGain,reinforcement,crownGateSuspicionReinforcement,ensureBattle,battleBefore,afterCombat,quietCrownVictory,choiceNeeded,validateChoice,applyChoice,attachEscortEnemies,escortArrival,abandonEscorts,frightenedRefugeeEscorts,startFrightenedRefugeeEscort,pending,enqueue,entry,pursuitEntry,attack,volcanicVent,volcanicAttack,attune,finishRoll,moveBlocked};
});
