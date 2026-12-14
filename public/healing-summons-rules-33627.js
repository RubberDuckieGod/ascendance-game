// Focused, shared transitions for Shepherd the Faithful and Spirit Wolf.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ascHealingSummonsRules33627=api})(globalThis,()=>{
'use strict';
const MIRA_ATTACKS={
 'H010-001':{name:'Precision Bolt',cost:1,range:3,bonus:0,ranged:true},'H010-002':{name:'Repeating Shot',cost:1,range:3,bonus:0,ranged:true},'H010-003':{name:'Shock Cartridge',cost:1,range:2,bonus:0},'H010-004':{name:'Scatter Shot',cost:2,range:0,bonus:0,area:true},
 'H010-005':{name:'Explosive Charge',cost:2,range:2,bonus:2},'H010-006':{name:'Armor Breaker',cost:2,range:3,bonus:1,ignore:2},'H010-007':{name:'Arc Cannon',cost:2,range:3,bonus:2},'H010-008':{name:'Overloaded Reactor',cost:3,range:0,bonus:3,area:true}
};
const dashingAssaultCard1061='H015-009',dashingAssaultAttack1061='dashingAssaultAttack1061',dashingAssaultReturn1061='dashingAssaultReturn1061';
const MOVE_CARDS={
 [dashingAssaultCard1061]:{hero:'Lucien',name:'Dashing Assault',cost:2,ordinaryMove:true,attackOnEntry:true,entryMarker:'dashingAssaultCardUid1061'},
 'H001-015':{hero:'Aldric',name:'Tactical Advance',cost:1,benefit:'armor'},
 'H002-015':{hero:'Lyra',name:'Shadowstep',cost:1,benefit:'stealth'},
 'H002-017':{hero:'Lyra',name:'Wall Runner',cost:2,ordinaryMove:true,ignoreDifficulty:true,secondStep:'wallRunnerSecond1061',
  entryMarker:'wallRunnerCardUid1061',stealthOnEmptyEnd:true},
 'H011-013':{hero:'Malachar',name:'Blink',cost:1,ordinaryMove:true,ignoreEngagement:true,arcane:true},
 'H013-013':{hero:'Veyra',name:'Shadow Step',cost:1,ordinaryMove:true,ignoreEngagement:true,arcane:true},
 'H015-011':{hero:'Lucien',name:'Fancy Footwork',cost:1,ordinaryMove:true,ignoreEngagement:true},
 'H015-012':{hero:'Lucien',name:'Vault',cost:1,ordinaryMove:true,secondStep:'vaultSecond1061',endElsewhere:true,entryMarker:'vaultCardUid1061'},
 'H008-016':{hero:'Cassian',name:'Dancing Footwork',cost:1,ignoreEngagement:true,secondStep:'dancingFootworkSecond1061',
  entryMarker:'dancingFootworkCardUid1061'},
 'H012-015':{hero:'Garruk',name:'Warpath',cost:1,ordinaryMove:true,warpath:true,entryMarker:'warpathCardUid1061'},
 'H014-010':{hero:'Mordren',name:'Grave March',cost:1,servant:true},
 'H016-013':{hero:'Asha',name:'Spirit Walk',cost:1,ordinaryMove:true,drawAtTotem:true},
 'H009-015':{hero:'Kael',name:'Wind Step',cost:1,ignoreEngagement:true,secondStep:'windStepSecond1061'},
 'H009-016':{hero:'Kael',name:'Wall Run',cost:1,ignoreDifficulty:true,wallRunAttack:true},
};
const isMoveCard=id=>typeof id==='string'&&Object.hasOwn(MOVE_CARDS,id);
const secondMoveCardIds1061=Object.fromEntries(Object.entries(MOVE_CARDS)
 .flatMap(([id,spec])=>spec.secondStep?[[spec.secondStep,id]]:[]));
const isSecondMoveCardChoice1061=choice=>Object.hasOwn(secondMoveCardIds1061,choice?.type);
const caveInMovementCard=id=>id==='H003-015'||id==='H003-017'||id==='H010-015'||id==='H010-016';
const SERAPHINE_SUPPORT_CARDS={
 'H006-009':{hero:'Seraphine',name:'Lay on Hands',cost:1},
 'H006-011':{hero:'Seraphine',name:"Oathkeeper's Resolve",cost:1},
 'H006-012':{hero:'Seraphine',name:'Aura of Courage',cost:1},
};
const isSeraphineSupport1061=id=>Object.hasOwn(SERAPHINE_SUPPORT_CARDS,id);
const CARDS={
 ...SERAPHINE_SUPPORT_CARDS,
 ...MOVE_CARDS,
 ...Object.fromEntries(Object.entries(MIRA_ATTACKS).map(([id,d])=>[id,{hero:'Mira',name:d.name,cost:d.cost}])),
 'H010-010':{hero:'Mira',name:'Mechanical Trap',cost:1},
 'H010-015':{hero:'Mira',name:'Grapple Launcher',cost:1},
 'H010-020':{hero:'Mira',name:'Grand Invention',cost:3},'H010-016':{hero:'Mira',name:'Rocket Boots',cost:1},'H010-019':{hero:'Mira',name:'Master Engineer',cost:2},'H010-009':{hero:'Mira',name:'Deploy Turret',cost:2},'H010-011':{hero:'Mira',name:'Emergency Repair',cost:1},
 'H003-012':{hero:'Elara',name:'Bless',cost:1},'H003-013':{hero:'Elara',name:'Prayer of Restoration',cost:1},'H003-014':{hero:'Elara',name:'Divine Communion',cost:2},
 'H003-021':{hero:'Elara',name:'Light of Ascendance',cost:2},
 'H006-020':{hero:'Seraphine',name:'Beacon of Hope',cost:3},
 'H003-018':{hero:'Elara',name:'Holy Insight',cost:1},'H003-019':{hero:'Elara',name:'Rite of Purification',cost:1},
 'H012-011':{hero:'Garruk',name:'Battle Roar',cost:1},
 'H012-016':{hero:'Garruk',name:'Break Free',cost:1},
 'H008-009':{hero:'Cassian',name:'Inspiring Ballad',cost:1},'H008-010':{hero:'Cassian',name:'Distracting Tune',cost:1},'H008-012':{hero:'Cassian',name:'Song of Rest',cost:1},
 'H003-015':{hero:'Elara',name:'Guided Path',cost:1},'H003-016':{hero:'Elara',name:'Shepherd the Faithful',cost:1},
 'H003-017':{hero:'Elara',name:'Wings of Mercy',cost:2},'H007-006':{hero:'Thorne',name:'Spirit Wolf',cost:2},
 'H007-010':{hero:'Thorne',name:'Wild Growth',cost:1},'H007-012':{hero:'Thorne',name:"Nature's Blessing",cost:1},
 'H016-011':{hero:'Asha',name:'Ancestor’s Blessing',cost:1},
 'H016-012':{hero:'Asha',name:'Cleansing Smoke',cost:1},
 'H016-017':{hero:'Asha',name:'Totemic Pulse',cost:1},
 'H016-018':{hero:'Asha',name:'Spirit Snare',cost:1},
 'H013-009':{hero:'Veyra',name:'Curse of Frailty',cost:1},
 'H001-012':{hero:'Aldric',name:'Rally',cost:1},
 'H001-014':{hero:'Aldric',name:'Hold Fast',cost:2},
 'H001-016':{hero:'Aldric',name:'Shield Escort',cost:1},
 'H001-018':{hero:'Aldric',name:'Veteran’s Resolve',cost:1},
 'H002-013':{hero:'Lyra',name:'Create Opening',cost:1},
 'H015-015':{hero:'Lucien',name:'Taunting Salute',cost:1},
 'H005-007':{hero:'Rowan',name:'Predator’s Mark',cost:1},
 'H005-010':{hero:'Rowan',name:'Camouflage',cost:1},
 'H009-009':{hero:'Kael',name:'Centered Mind',cost:1},
 'H009-010':{hero:'Kael',name:'Crane Stance',cost:1},
 'H009-011':{hero:'Kael',name:'Tiger Stance',cost:1},
 'H009-012':{hero:'Kael',name:'Meditate',cost:1},
 'H009-013':{hero:'Kael',name:'Inner Focus',cost:1},
 'H009-014':{hero:'Kael',name:'Perfect Rhythm',cost:1},
 'H009-020':{hero:'Kael',name:'Perfect Form',cost:3},
 'H015-020':{hero:'Lucien',name:'Perfect Finale',cost:3}
};
const isKaelSupport1061=id=>['H009-009','H009-010','H009-011','H009-012','H009-013','H009-014'].includes(id);
const record=value=>!!value&&typeof value==='object'&&!Array.isArray(value)&&(Object.getPrototypeOf(value)===Object.prototype||Object.getPrototypeOf(value)===null);
const body=(g,h)=>h==='Aldric'?g:h==='Lyra'?g.lyra:h==='Seraphine'?g.seraphine:g?.heroRuntimeStates?.[h]||g?.extraHeroes?.[h];
const position=(g,h)=>h==='Aldric'?g?.hero:body(g,h);
const key=p=>p&&`${p.x},${p.y}`;
const lighting=()=>typeof module==='object'&&module.exports?require('./lighting-loot-rules-1061.js'):globalThis.ascLightingLoot1061;
const heroAttackRules=()=>typeof module==='object'&&module.exports?require('./enemy-hero-attack-v1074.js'):globalThis.ascEnemyHeroAttack1074;
const conditions=(g,h)=>(h==='Aldric'?g.conditions:body(g,h)?.conditions)||[];
const conditionName=c=>{const raw=typeof c==='string'?c:c?.name;const defs=typeof module==='object'&&module.exports?require('./status-reference-33628.js'):globalThis.ascStatusDefinitions33628;return defs.byId[raw]?.Name||raw};
const named=(list,name)=>list.some(c=>conditionName(c)===name);
const equipped=(g,h,id)=>Object.values(g.equipped?.[h]||{}).flat().includes(id);
function alive(g,h){const b=body(g,h),fate=g.campaign?.heroFates?.[h]?.status;return (g.partyHeroes||[]).includes(h)&&!!b&&Number(b.hp)>0&&!b.lost&&!b.removed&&!['Dead','Removed','Lost'].includes(fate)}
function neighbors(g,h){const p=position(g,h),from=g.tiles?.[key(p)];if(!p||!from)return [];
 return Object.entries(g.tiles||{}).filter(([k,t])=>{const [x,y]=k.split(',').map(Number),dx=x-p.x,dy=y-p.y;if(Math.abs(dx)+Math.abs(dy)!==1||t.revealed===false||t.unrevealed)return false;const d=dx===1?'E':dx===-1?'W':dy===1?'S':'N';return !!from.edges?.[d]&&!!t.edges?.[{N:'S',S:'N',E:'W',W:'E'}[d]]}).map(([key,t])=>({key,t}));
}
const HARMFUL=(typeof module==='object'&&module.exports?require('./status-reference-33628.js'):globalThis.ascStatusDefinitions33628).rows.filter(row=>row.Type==='Harmful').map(row=>row.Name).concat('Poison');
const here=(g,k)=>(g.partyHeroes||[]).filter(w=>alive(g,w)&&key(position(g,w))===k);
function chaliceRestBonus(g,hero){
 const location=key(position(g,hero));
 if(!g.tiles?.[location])return 0;
 return Number(here(g,location).some(bearer=>(g.inventory?.[bearer]||[]).some(item=>
  item.id==='LT141'&&(item.kind===undefined||item.kind==='loot')&&Number(item.qty)>0)));
}
const harmful=(g,h)=>conditions(g,h).map(conditionName).filter(n=>HARMFUL.includes(n));
const removable=(g,h)=>conditions(g,h).map(conditionName).filter(n=>typeof n==='string'&&n);
const specificCures=new Set(['Crippled','Frozen','Cursed','Diseased','Infected']);
function veteransResolveConditions(g){
 const S=enemyRules1074().S;
 const choices=new Set([...S.conditions(g).map(S.name),...S.beneficialStatuses(g)]);
 const cursed=S.has(g,'Cursed');
 return [...choices].filter(status=>
  (Object.hasOwn(S.definitions.byName,status)||status==='Poison')&&!specificCures.has(status)&&
  (!cursed||!S.isHarmful(status)&&status!=='Poison'));
}
function veteransResolvePlan(g,h,args){
 const S=enemyRules1074().S,turn=g?.roomAuthority3300;
 if(h!=='Aldric'||!alive(g,h)||g.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded||
    (turn?turn.resolving||turn.turnHero!==h||turn.passed?.[h]:g.activeHero!==h)||g.passedHeroes32521?.[h])
  return {error:'Play Veteran’s Resolve during Aldric’s own Hero turn.'};
 const blocked=S.actionError(g);
 if(blocked)return {error:blocked};
 const cost=CARDS['H001-018'].cost;
 if(Number(g.actions||0)-Number(g.attackOnlyActions||0)<cost)return {error:'Veteran’s Resolve requires 1 general Action.'};
 if(typeof args.cardUid!=='string'||!args.cardUid||args.cardUid.length>200||
    !g.heroHand?.some(card=>card.uid===args.cardUid&&card.id==='H001-018'))return {error:'Choose the exact Veteran’s Resolve card in Aldric’s hand.'};
 const index=g.heroHand.findIndex(card=>card.uid===args.cardUid);
 if(args.recoverUid!=null&&args.condition==null){
  const discardIndex=typeof args.recoverUid==='string'&&args.recoverUid.length<=200?
   (g.heroDiscard||[]).findIndex(card=>card.uid===args.recoverUid):-1;
  if(discardIndex<0)return {error:'Choose one current card from Aldric’s discard pile.'};
  return {index,cost,discardIndex};
 }
 if(args.condition!=null&&args.recoverUid==null){
  const condition=typeof args.condition==='string'?S.name(args.condition):null;
  if(!veteransResolveConditions(g).includes(condition))return {error:'Choose one current Condition that Veteran’s Resolve can remove from Aldric.'};
  return {index,cost,condition};
 }
 return {error:'Choose one discarded card or one Condition for Veteran’s Resolve.'};
}
function playVeteransResolve(g,h,args,context){
 const plan=veteransResolvePlan(g,h,args);
 if(plan.error)return plan;
 let effect;
 if(plan.condition){
  const removed=enemyRules1074().removeHeroStatus(g,h,plan.condition);
  if(!removed.removed)return {error:'That Condition is no longer affecting Aldric.'};
  log(g,`Veteran’s Resolve: removed ${plan.condition} from Aldric.`,context);
  effect={removed:plan.condition,...(removed.enemyChanged?{enemyChanged1074:true}:{})};
 }else{
  const [card]=g.heroDiscard.splice(plan.discardIndex,1);
  g.heroHand.push(card);
  log(g,`Veteran’s Resolve: recovered ${card.name} to Aldric’s hand.`,context);
  effect={recoveredUid:card.uid};
 }
 g.actions-=plan.cost;
 g.difficultPrepared=false;
 g.nextCardDiscount=0;
 g.leylineDiscount32517=false;
 (g.heroDiscard??=[]).push(g.heroHand.splice(plan.index,1)[0]);
 return {cardId:args.cardId,cost:plan.cost,...effect};
}
function removableHarmfulStatuses(g,h){
 const current=harmful(g,h);
 if(current.includes('Cursed'))return [];
 return [...new Set(current.filter(status=>!specificCures.has(status)))];
}
const cleansingSmokeConditions=removableHarmfulStatuses;
function breakFreeConditions(g){
 const S=enemyRules1074().S,b=body(g,'Garruk');
 return ['Stunned','Rooted','Weakened'].filter(status=>S.has(b,status));
}
function breakFreeStartCards(g,h){
 if(h!=='Garruk'||!alive(g,h)||!g.partyHeroes?.includes(h)||g.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded)return [];
 const S=enemyRules1074().S,b=body(g,h);
 if(!S.has(b,'Stunned')||S.has(b,'Knocked Down')||S.offBoard(b))return [];
 return (b.hand||[]).filter(card=>card.id==='H012-016'&&card.speed==='Action'&&Number(card.cost)===1&&
  typeof card.uid==='string'&&card.uid.length>0&&card.uid.length<=200&&b.hand.filter(held=>held.uid===card.uid).length===1);
}
function settleBreakFreeStart(g,h,uid){
 const card=breakFreeStartCards(g,h).find(held=>held.uid===uid);
 if(!card)return null;
 const b=body(g,h),{enemyChanged}=enemyRules1074().removeHeroStatus(g,h,'Stunned');
 b.hand.splice(b.hand.indexOf(card),1);
 (b.discard??=[]).push(card);
 return {cardUid:card.uid,cost:1,removed:'Stunned',enemyChanged};
}
function cleansingSmokeTargets(g,h){
 const origin=key(position(g,h)),tile=g.tiles?.[origin];
 if(!alive(g,h)||!tile||tile.revealed===false||tile.unrevealed||tile.faceDown)return [];
 return g.partyHeroes.filter(target=>{
  const recipient=body(g,target),fate=g.campaign?.heroFates?.[target]?.status;
  const downed=recipient&&Number(recipient.hp)===0&&fate==='Downed'&&!recipient.lost&&!recipient.removed;
  return (alive(g,target)||downed)&&key(position(g,target))===origin&&cleansingSmokeConditions(g,target).length>0;
 });
}
function ancestorBlessingTargets(g,h){
 const origin=key(position(g,h)),tile=g.tiles?.[origin];
 if(!tile||tile.revealed===false||tile.unrevealed||tile.faceDown)return [];
 return here(g,origin).filter(target=>!enemyRules1074().S.offBoard(body(g,target)));
}
function consecrated(g,k){const t=g.tiles?.[k];return !!t&&(t.consecratedAuthority33627?.active===true||/consecrated/i.test([t.name,...(t.traits||[])].join(' '))||!!t.consecrated32526||Number(t.consecratedUntilRound||0)>=Number(g.round||1))}
const consecratingAttackCards=new Set(['H003-004','H003-006']);
const isConsecratingAttack=id=>consecratingAttackCards.has(id);
const prayerOfShelterScope=g=>JSON.stringify([g?.campaign?.instanceId32537||'',g?.campaign?.currentQuest||'',
 g?.campaign?.questAttempt??g?.campaign?.attempt??0,g?.questTransitionAuthority33626?.epoch??g?.partyResourceEpoch1058??0]);
const wearsRosary=(g,h)=>Array.isArray(g.equipped?.[h]?.Accessory)&&g.equipped[h].Accessory.includes('EQ105');
function prayerOfShelter(g,h,tileKey,context={}){
 const tile=g.tiles?.[tileKey],round=Number(g.round),unit=body(g,h);
 if(!Number.isSafeInteger(round)||round<1||!alive(g,h)||!wearsRosary(g,h)||g.campaign?.downtime||
    !tile||tile.revealed===false||tile.unrevealed||tile.faceDown||key(position(g,h))!==tileKey||!consecrated(g,tileKey))return 0;
 const scope=prayerOfShelterScope(g),prior=unit.prayerOfShelter1061;
 if(prior?.scope===scope&&prior.round===round||!prior&&unit.equipmentLoot33612?.['eq105:round']===round)return 0;
 unit.prayerOfShelter1061={scope,round};
 const actual=heal(g,h,1,{...context,explicitConsecratedRecovery:true},h);
 if(actual)log(g,`Consecrated Rosary — Prayer of Shelter: ${h} recovers ${actual} Health.`,context);
 return actual;
}
function preservePrayerOfShelter(before,after,{phaseResult=false}={}){
 const scope=prayerOfShelterScope(after),same=scope===prayerOfShelterScope(before),round=Number(before?.round);
 for(const h of after.partyHeroes||[]){
  const old=body(before,h),next=body(after,h);
  if(!next)continue;
  const oldMark=old?.prayerOfShelter1061,legacy=old?.equipmentLoot33612?.['eq105:round'];
  const canonical=same&&oldMark?.scope===scope?oldMark:same&&Number.isSafeInteger(legacy)?{scope,round:legacy}:null;
  const proposed=next.prayerOfShelter1061;
  const destination=key(position(after,h));
  const accepted=same&&phaseResult&&proposed?.scope===scope&&proposed.round===round&&wearsRosary(before,h)&&
   key(position(before,h))!==destination&&consecrated(before,destination)?proposed:canonical;
  if(accepted)next.prayerOfShelter1061={...accepted};
  else delete next.prayerOfShelter1061;
  if(next.equipmentLoot33612)delete next.equipmentLoot33612['eq105:round'];
 }
}
function createConsecratedGround(g,h,tileKey,cardId,context={}){
 const tile=g.tiles?.[tileKey],unit=body(g,h);
 if(!tile||tile.revealed===false||tile.unrevealed||tile.faceDown||!alive(g,h)||h!=='Elara'||key(position(g,h))!==tileKey||
    !['H003-009','H003-011','H003-017'].includes(cardId)&&!isConsecratingAttack(cardId))return false;
 const already=consecrated(g,tileKey);
 tile.consecratedUntilRound=g.round+1;tile.consecratedBy=h;
 g.healingConsecrationSequence33627=Number(g.healingConsecrationSequence33627||0)+1;
 tile.consecratedAuthority33627={id:context.commandId||`CONSECRATE-${g.healingConsecrationSequence33627}`,owner:h,
  cardId,active:true,createdToken:unit.statusActivation33627?.start||null};
 if(!already)prayerOfShelter(g,h,tileKey,context);
 return true;
}
const elaraDefenses={
 'H003-009':{name:'Sanctuary',option:'shelter',cost:1,targets:2},
 'H003-011':{name:'Aegis of the Dawn',option:'aegis',cost:2,targets:1},
};
const divineShield1061=Object.freeze({hero:'Elara',cardId:'H003-007',cost:1,armor:2});
function divineShieldOffer1061(g,defender,cardUid){
 const rule=divineShield1061,unit=body(g,rule.hero),S=enemyRules1074().S;
 const tileKey=key(position(g,rule.hero));
 if(!alive(g,rule.hero)||!alive(g,defender)||!g.tiles?.[tileKey]||key(position(g,defender))!==tileKey||
    !S.canEnemyTarget(g,defender)||S.actionError(unit,{duringTurn:false})||
    Number(unit.actions||0)-Number(unit.attackOnlyActions||0)<rule.cost)return null;
 const card=unit.hand?.find(card=>card.id===rule.cardId&&card.speed==='Reaction'&&card.cost===rule.cost&&
  typeof card.uid==='string'&&card.uid&&(!cardUid||card.uid===cardUid));
 return card?{card,defender,tileKey,armor:rule.armor,owner:rule.hero,label:card.name}:null;
}
function elaraDefenseCard(g,id){
 const h='Elara',unit=body(g,h),S=enemyRules1074().S;
 const rule=elaraDefenses[id];
 if(!rule||!alive(g,h)||S.actionError(unit,{duringTurn:false})||
    Number(unit.actions||0)-Number(unit.attackOnlyActions||0)<rule.cost)return null;
 return unit.hand?.find(card=>card.id===id&&typeof card.uid==='string'&&card.uid);
}
function elaraDefenseGroups(g,plan,id){
 const rule=elaraDefenses[id];
 const tileKey=key(position(g,'Elara'));
 if(!rule||!tileKey||!g.tiles?.[tileKey]||!alive(g,'Elara'))return [];
 const allies=here(g,tileKey).filter(h=>h!=='Elara'),groups=new Map();
 for(const effect of [...(plan.effects||[]),...(plan.attacks||[])]){
  if(!effect.ability||!allies.includes(effect.targetId))continue;
  const targets=groups.get(effect.ability)||new Set();
  targets.add(effect.targetId);groups.set(effect.ability,targets);
 }
 return [...groups].filter(([,targets])=>targets.size>=rule.targets).map(([ability,targets])=>({ability,tileKey,
  targets:[...targets].sort(),...(id==='H003-011'?{allies:[...allies].sort()}:{})}));
}
function elaraDefensePlay(g,id,{tileKey,cardUid},context={}){
 const actor=body(g,'Elara'),card=elaraDefenseCard(g,id),rule=elaraDefenses[id];
 const existing=g.tiles?.[tileKey]?.consecratedAuthority33627;
 const preserveBlow=existing?.active===true&&existing.cardId==='H003-004'&&key(position(g,'Elara'))===tileKey;
 if(!card||card.uid!==cardUid||!preserveBlow&&!createConsecratedGround(g,'Elara',tileKey,id,context))return false;
 actor.actions-=rule.cost;
 (actor.discard??=[]).push(actor.hand.splice(actor.hand.indexOf(card),1)[0]);
 const protection=id==='H003-011'?'cannot fall below 1 Health':'gain +1 Armor';
 log(g,`${rule.name}: allied Heroes here ${protection} until the Enemy effect ends.`,context);
 return true;
}
const sanctuaryCard=g=>elaraDefenseCard(g,'H003-009');
const sanctuaryGroups=(g,plan)=>elaraDefenseGroups(g,plan,'H003-009');
const sanctuaryPlay=(g,proof,context)=>elaraDefensePlay(g,'H003-009',proof,context);
function sanctuaryArmor(g,h,protection){
 return Number(!!protection&&h!=='Elara'&&alive(g,h)&&key(position(g,h))===protection.tileKey);
}
function aegisFloor(g,h,protection){return protection?.allies.includes(h)?sanctuaryArmor(g,h,protection):0}
function finishAegis(g,protection,context={}){
 const recovered={};
 for(const h of protection.allies||[]){
  if(!alive(g,h))continue;
  const amount=heal(g,h,1,{...context,explicitConsecratedRecovery:true},'Elara');
  recovered[h]=amount;
  if(amount)log(g,`Aegis of the Dawn: ${h} recovers ${amount} Health.`,context);
 }
 return recovered;
}
function constructs(g){return [...(g.heroCreatedPieces3294||[]).filter(p=>['turret','construct'].includes(p.type)),...(g.campaign?.levelRuntime3360?.constructs||[])]}
const fixedRestoration1061={
 'H003-021':{includeCaster:false,harmfulOnly:false,inspiredDuration:'Until removed.'},
 'H006-020':{includeCaster:true,harmfulOnly:true,inspiredDuration:'Until the start of Seraphine’s next turn.'}
};
const isFixedRestoration1061=cardId=>Object.hasOwn(fixedRestoration1061,cardId);
function fixedRestorationTargets1061(g,cardId){
 const {includeCaster}=fixedRestoration1061[cardId],caster=CARDS[cardId].hero;
 const keyHere=key(position(g,caster)),tile=g.tiles?.[keyHere],S=enemyRules1074().S;
 if(!tile||tile.revealed===false||tile.unrevealed||tile.faceDown)return [];
 return (g.partyHeroes||[]).filter(hero=>{
  const unit=body(g,hero),fate=g.campaign?.heroFates?.[hero]?.status;
  if((!includeCaster&&hero===caster)||key(position(g,hero))!==keyHere||g.awayHeroes32534?.[hero]?.away||
     !unit||unit.lost||unit.removed||S.offBoard(unit)||['Dead','Death','Lost','Removed'].includes(fate))return false;
  return fate==='Downed'?Number(unit.hp)===0:alive(g,hero);
 });
}
function fixedRestorationConditions1061(g,hero,cardId){
 const all=fixedRestoration1061[cardId].harmfulOnly?harmful(g,hero):removable(g,hero);
 return [...new Set(all.filter(condition=>condition!=='Downed'))];
}
function fixedRestorationPlan1061(g,h,args){
 const payment=supportCardPayment(g,h,args);if(payment.error)return payment;
 const {b,z,index}=payment,hand=z.owner[z.hand],card=hand[index],name=CARDS[card.id].name;
 if(enemyRules1074().S.offBoard(b))return {error:`Play ${name} while its owner is on the battlefield.`};
 const recipients=fixedRestorationTargets1061(g,card.id),selections=args.selections;
 if(card.speed!=='Action'||Number(card.cost)!==CARDS[card.id].cost||hand.filter(row=>row.uid===args.cardUid).length!==1)
  return {error:`Choose the exact held ${name} card.`};
 if(!recipients.length||!Array.isArray(selections)||selections.length!==recipients.length||
    selections.some(selection=>!record(selection))||
    !recipients.every(hero=>selections.filter(selection=>selection.hero===hero).length===1))
  return {error:card.id==='H003-021'?'Light of Ascendance applies to every allied Hero in Elara’s Location.':
   'Beacon of Hope applies to every Hero in Seraphine’s Location.'};
 if(selections.some(({hero,condition})=>{
  const eligible=fixedRestorationConditions1061(g,hero,card.id);
  return eligible.length?!eligible.includes(condition):condition!=null;
 }))return {error:card.id==='H003-021'?'Each allied Hero removes one actual Condition if they have one.':
  'Each Hero with a harmful Status removes one actual harmful Status.'};
 return {...payment,card,selections:recipients.map(hero=>selections.find(selection=>selection.hero===hero))};
}
function choices(g,h,cardId){
 const p=position(g,h),t=g.tiles?.[key(p)],local=here(g,key(p));
 const heroes=cardId==='H016-011'||cardId==='H007-010'?ancestorBlessingTargets(g,h):cardId==='H003-012'?
  local.filter(target=>!enemyRules1074().S.offBoard(body(g,target))):local;
 const adjacent=neighbors(g,h),world=caveInMovementCard(cardId)?enemyRules1074():null;
 const locations=world?adjacent.filter(destination=>world.openRevealedConnection(g,key(p),destination.key)):adjacent;
 return {heroes,allies:(cardId==='H003-012'?heroes:local).filter(target=>target!==h),locations,
  enemies:(t?.enemies||[]).map((en,index)=>({en,index})).filter(q=>Number(q.en?.hp)>0),cardId};
}
function moveError(g,h,ignoreEngaged=false){const b=body(g,h),c=conditions(g,h),t=g.tiles?.[key(position(g,h))];
 const S=typeof module==='object'&&module.exports?require('./status-rules-33627.js'):globalThis.ascStatusRules33627;
 if(named(c,'Stunned'))return `${h} cannot Move while Stunned.`;
 if(named(c,'Frozen')||named(c,'Restrained'))return `${h} cannot Move while Frozen or Restrained.`;
 if(named(c,'Rooted')||named(c,'Knocked Down'))return `${h} cannot Move while Rooted or Knocked Down.`;
 if(b.locationMovementEndedRound===g.round||(h==='Aldric'&&g.locationMovementEndedRound===g.round)||
    enemyRules1074()?.movementEnded(g,h))return `${h}'s movement has ended this turn.`;
 if(!ignoreEngaged&&!S.ignoresEngagement(b)&&!S.smokeAllowsMove?.(g,t)&&(t?.enemies||[]).some(e=>Number(e.hp)>0))return `${h} cannot leave while Engaged.`;
 return null;
}
function miraTargets(g,h,id){
 const spec=MIRA_ATTACKS[id],origin=key(position(g,h));if(!spec||!g.tiles?.[origin])return [];
 const attack=heroAttackRules(),card=attack?.arcaneBallistaMiraCard(id)&&attack.arcaneBallistaCopy(g,h)&&body(g,h)?.hand?.find(row=>row.id===id);
 const W=id==='H010-002'?enemyRules1074():null;
 const visited=new Map([[origin,0]]),queue=[origin];
 for(const k of queue){const d=visited.get(k);if(d>=spec.range)continue;const [x,y]=k.split(',').map(Number),t=g.tiles[k];
  if(W){
   for(const edge of W.edges(g,k)){
    const tile=g.tiles[edge.key];
    if(!tile||tile.revealed===false||tile.unrevealed||tile.faceDown||edge.blocked||edge.fractured||visited.has(edge.key))continue;
    visited.set(edge.key,d+1);queue.push(edge.key);
   }
   continue;
  }
  for(const [dx,dy,edge,opp]of [[1,0,'E','W'],[-1,0,'W','E'],[0,1,'S','N'],[0,-1,'N','S']]){const next=(x+dx)+','+(y+dy),n=g.tiles[next];if(n&&n.revealed!==false&&!n.unrevealed&&t.edges?.[edge]&&n.edges?.[opp]&&!visited.has(next)){visited.set(next,d+1);queue.push(next)}}}
 return [...visited].flatMap(([tileKey,d])=>{
  const tile=g.tiles[tileKey];
  if(card&&!attack.arcaneBallistaPlan(g,h,{card,tileKey})||spec.ranged&&d>lighting().attackRange(g,h,spec.range,g.tiles[origin],tile))return [];
  return (tile.enemies||[]).flatMap((en,index)=>Number(en.hp)>0&&(!(card||id==='H010-008'||id==='H010-002')||!enemyRules1074().S.isConcealed(en))?[{tileKey,index,id:String(en.roomEnemyId3301||en.uid||en.id||en.type||''),name:en.name||en.id||en.type,d}]:[]);
 });
}
function miraTarget(g,ref){
 const t=g.tiles?.[ref?.tileKey];if(!t)return null;
 const identity=en=>String(en.roomEnemyId3301||en.uid||en.id||en.type||'');let en=t.enemies?.[ref.index];
 if(!en||identity(en)!==ref.id||Number(en.hp)<=0){en=t.enemies?.find(x=>x.roomEnemyId3301&&identity(x)===ref.id&&Number(x.hp)>0)}
 if(!en||Number(en.hp)<=0)return null;const [x,y]=ref.tileKey.split(',').map(Number);return {en,t,x,y,d:ref.d,dist:ref.d}
}
function mechanicalTrapSites1061(g,h){
 const W=enemyRules1074(),p=position(g,h),from=key(p),origin=g.tiles?.[from];
 const turnHero=g.roomAuthority3300?g.roomAuthority3300.turnHero:g.activeHero;
 if(h!=='Mira'||!alive(g,h)||W.S.offBoard(p)||g.phase!=='Hero Phase'||turnHero!==h||
    g.passedHeroes32521?.[h]||g.campaign?.downtime||g.campaign?.campaignEnded||
    !origin||origin.revealed===false||origin.unrevealed||origin.faceDown)return [];
 return W.edges(g,from).filter(edge=>W.openRevealedConnection(g,from,edge.key))
  .map(edge=>({key:edge.key,t:g.tiles[edge.key]}));
}
function previewBase(g,h,args={}){
 if(!record(args)||typeof args.cardId!=='string')return {error:'Provide one card and its structured choices.'};
 if(args.cardUid!=null&&typeof args.cardUid!=='string')return {error:'Choose an actual card UID.'};
 const authored=CARDS[args.cardId],b=body(g,h);
 if(!authored||authored.hero!==h||!alive(g,h)||g.phase!=='Hero Phase'||g.campaign?.downtime)return {error:'Play this card during its living owner’s Hero turn.'};
 if(named(conditions(g,h),'Knocked Down'))return {error:'Stand before playing another card.'};
 if(named(conditions(g,h),'Stunned'))return {error:'Stunned Heroes cannot play cards.'};
 if(hasPending(g,h))return {error:'Resolve the current card entry or passive choice before playing another card.'};
 if(['H003-012','H005-007','H016-012','H015-020','H009-020'].includes(args.cardId)&&(!args.cardUid||args.cardUid.length>200))return {error:'Choose the exact '+authored.name+' card in your hand.'};
 const hand=Array.isArray(b.hand)?b.hand:[],index=hand.findIndex(c=>c?.id===args.cardId&&(!args.cardUid||String(c.uid||'')===String(args.cardUid)));
 if(index<0)return {error:'The card must be in the acting Hero’s hand.'};
 const cost=enemyRules1074().S.innerFocusActionCost1061(g,h,authored.cost-Math.max(0,Number(b.nextCardDiscount)||0));
 if(Number(b.actions||0)-(args.cardId==='H010-020'||MIRA_ATTACKS[args.cardId]?0:Number(b.attackOnlyActions||0))<cost)return {error:`${authored.name} requires ${cost} general Action${cost===1?'':'s'}.`};
 if(args.cardId==='H005-007'){
  const turnHero=g.roomAuthority3300?g.roomAuthority3300.turnHero:g.activeHero;
  if(turnHero!==h||g.passedHeroes32521?.[h]||g.campaign?.campaignEnded)return {error:'Play Predator’s Mark during Rowan’s own turn.'};
  const target=rowanMarkTargets(g).find(row=>row.uid===args.enemyId);
  if(!target)return {error:'Choose a visible Enemy within three legal connections.'};
  return {card:hand[index],index,cost,target};
 }
 if(args.cardId==='H009-020'){
  const S=typeof module==='object'&&module.exports?require('./status-rules-33627.js'):globalThis.ascStatusRules33627;
  if(!S.canArmPerfectForm(g,h)||g.campaign?.campaignEnded)return {error:'Start Kael’s turn before using Perfect Form.'};
  return {card:hand[index],index,cost};
 }
 if(args.cardId==='H015-020'){
  if(g.campaign?.campaignEnded)return {error:'Perfect Finale needs an active Quest.'};
  const turnHero=g.roomAuthority3300?g.roomAuthority3300.turnHero:g.activeHero;
  if(turnHero!==h||g.passedHeroes32521?.[h])return {error:'Play Perfect Finale during Lucien’s turn.'};
  if(perfectFinaleUsed(g))return {error:'Perfect Finale has already been used this Quest.'};
  const move=perfectFinaleMoves(g,h,cost,{caveInMove:true}).find(row=>row.key===args.tileKey);
  if(!move)return {error:'Choose a legal connected revealed Location and have enough Actions for its entry cost.'};
  return {card:hand[index],index,cost,move};
 }
 if(args.cardId==='H016-012'){
  const turnHero=g.roomAuthority3300?g.roomAuthority3300.turnHero:g.activeHero;
  if((turnHero&&turnHero!==h)||g.passedHeroes32521?.[h])return {error:'Play Cleansing Smoke during Asha’s turn.'};
  if(!cleansingSmokeTargets(g,h).includes(args.targetHero))return {error:'Choose a Hero in Asha’s Location with a harmful Status Cleansing Smoke can remove.'};
  const condition=typeof args.condition==='string'?conditionName(args.condition):null;
  if(!cleansingSmokeConditions(g,args.targetHero).includes(condition))return {error:'Choose one current harmful Status that Cleansing Smoke can remove.'};
  return {card:hand[index],index,cost,targetHero:args.targetHero,condition};
 }
 const options=choices(g,h,args.cardId),originKey=key(position(g,h));
 if(['H008-009','H008-010','H008-012'].includes(args.cardId)){
  const card=hand[index],tile=g.tiles?.[originKey],turnHero=g.roomAuthority3300?g.roomAuthority3300.turnHero:g.activeHero;
  if(turnHero!==h||g.passedHeroes32521?.[h]||g.campaign?.campaignEnded||!tile||tile.revealed===false||tile.unrevealed||tile.faceDown)
   return {error:`Play ${authored.name} during Cassian’s own turn in his Location.`};
  if(!args.cardUid||args.cardUid.length>200||hand.filter(held=>held.uid===args.cardUid).length!==1||(card.speed??'Action')!=='Action'||Number(card.cost??authored.cost)!==authored.cost)
   return {error:`Choose the exact ${authored.name} card in your hand.`};
  const plan={card,index,cost,verseHero:args.verseHero??null};
  if(args.cardId==='H008-010'){
   const targets=distractingTuneTargets1061(g).filter(row=>row.uid===args.enemyId);
   if(targets.length!==1)return {error:'Choose one visible Enemy in Cassian’s Location.'};
   plan.target=targets[0];
  }else plan.recipients=options.heroes.filter(who=>!enemyRules1074().S.offBoard(body(g,who)));
  const verseTargets=rousingVerseTargets1061(g);
  if(verseTargets.length?!verseTargets.includes(args.verseHero):args.verseHero!=null)
   return {error:'Choose another living Hero in Cassian’s Location for Rousing Verse.'};
  return plan;
 }
 if(args.cardId==='H003-012'){
  const card=hand[index],tile=g.tiles?.[originKey],turnHero=g.roomAuthority3300?g.roomAuthority3300.turnHero:g.activeHero;
  if((turnHero&&turnHero!==h)||g.passedHeroes32521?.[h]||g.campaign?.campaignEnded||!options.heroes.includes(h)||
     !tile||tile.revealed===false||tile.unrevealed||tile.faceDown)
   return {error:'Play Bless during Elara’s own turn in her Location.'};
  if(hand.filter(held=>held.uid===args.cardUid).length!==1||(card.speed??'Action')!=='Action'||Number(card.cost??1)!==1)
   return {error:'Choose the exact Bless card in your hand.'};
  const targets=args.targets;
  if(!Array.isArray(targets)||targets.length>2||new Set(targets).size!==targets.length||![...targets].every(target=>options.allies.includes(target)))
   return {error:'Choose up to two different allied Heroes in Elara’s Location.'};
  if(b.supportInnateRound!==g.round&&!options.heroes.includes(args.graceHero))
   return {error:'Choose the Divine Grace recipient in Elara’s Location.'};
  return {card,index,cost,targets,graceHero:args.graceHero,drawOnConsecrated:consecrated(g,originKey)};
 }
 if(MIRA_ATTACKS[args.cardId]){
  const attack=heroAttackRules(),usesBallista=attack?.arcaneBallistaMiraCard(args.cardId)&&attack.arcaneBallistaCopy(g,h);
  if(usesBallista&&attack.arcaneBallistaExhausted(g,h))return {error:attack.arcaneBallistaError};
  const spec=MIRA_ATTACKS[args.cardId],pool=miraTargets(g,h,args.cardId),matches=(a,b)=>a&&b&&a.tileKey===b.tileKey&&a.index===b.index&&a.id===b.id;
  const primary=spec.area?null:pool.find(q=>matches(q,args.target));const targets=spec.area?pool:primary?[primary]:[];
  if(!targets.length)return {error:'Choose an eligible living Enemy within the printed connected range.'};
  let secondary=null;if(args.cardId==='H010-007'){const others=pool.filter(q=>q.tileKey===primary.tileKey&&!matches(q,primary));if(others.length){secondary=others.find(q=>matches(q,args.secondary));if(!secondary)return {error:'Choose a different Enemy in the primary target’s Location.'}}}
  if(args.cardId==='H010-002'){
   if(!args.cardUid||hand.filter(card=>card.uid===args.cardUid).length!==1)return {error:'Choose the exact Repeating Shot card from Mira’s hand.'};
   if(args.discardUid!=null)return {error:'Choose the Repeating Shot discard only after its Attack resolves.'};
  }
  const ballista=usesBallista&&attack.arcaneBallistaPlan(g,h,{card:hand[index],tileKey:primary?.tileKey});
  if(usesBallista&&(!ballista||args.cardUid!==ballista.cardUid))return {error:'Choose the exact held Attack card and an Enemy within its connected range.'};
  return {card:hand[index],index,cost,originKey,targets,secondary,ballista};
 }
 if(args.cardId==='H010-010'){
  const card=hand[index];
  if(!args.cardUid||args.cardUid.length>200||hand.filter(held=>held.uid===args.cardUid).length!==1||
     (card.speed??'Action')!=='Action'||Number(card.cost??authored.cost)!==authored.cost)
   return {error:'Choose the exact Mechanical Trap card in your hand.'};
  const site=mechanicalTrapSites1061(g,h).find(row=>row.key===args.tileKey);
  if(!site)return {error:'Choose a legal connected revealed Location during Mira’s own turn.'};
  return {card,index,cost,tileKey:site.key};
 }
 if(args.cardId==='H010-015'){const tileKey=args.tileKey;if(!options.locations.some(q=>q.key===tileKey))return {error:'Choose a connected revealed Location.'};const error=moveError(g,h,true);if(error)return {error};return {card:hand[index],index,cost,originKey,tileKey};}
 if(args.cardId==='H010-016'){
  const tileKey=args.tileKey??null;if(tileKey!==null&&typeof tileKey!=='string')return {error:'Choose a connected revealed Location.'};
  if(tileKey!==null){if(!options.locations.some(q=>q.key===tileKey))return {error:'Choose a connected revealed Location.'};const error=moveError(g,h);if(error)return {error};}
  if(args.continueMove&&!tileKey)return {error:'Choose the first Location before continuing.'};
  return {card:hand[index],index,cost,originKey,tileKey,continueMove:args.continueMove===true};
 }
 if(args.cardId==='H010-020'||args.cardId==='H010-019')return {card:hand[index],index,cost,originKey};
 if(args.cardId==='H010-009'){
  if((g.heroCreatedPieces3294||[]).some(p=>p.type==='turret'&&Number(p.hp)>0)||body(g,'Mira')?.turret)return {error:'Only one Turret may be in play.'};
  return {card:hand[index],index,cost,originKey};
 }
 if(args.cardId==='H010-011'){
  if(args.targetHero&&options.heroes.includes(args.targetHero)&&!args.pieceId)return {card:hand[index],index,cost,originKey,targetHero:args.targetHero};
  const piece=constructs(g).find(p=>p.id===args.pieceId&&(p.locationKey||p.k)===originKey&&Number(p.hp)>0);
  if(!piece||args.targetHero)return {error:'Choose one living Hero or Construct in Mira’s Location.'};
  return {card:hand[index],index,cost,originKey,piece};
 }
 if(args.cardId==='H007-012'){
  if(!options.heroes.includes(args.targetHero))return {error:"Choose one living Hero in Thorne's Location."};
  const eligible=conditions(g,args.targetHero).map(c=>typeof c==='string'?c:c?.name).filter(n=>['Bleeding','Burning'].includes(n));
  if(eligible.length&&!eligible.includes(args.condition)||!eligible.length&&args.condition!=null)return {error:'Choose exactly one current Bleeding or Burning Condition to remove.'};
  return {card:hand[index],index,cost,originKey,targetHero:args.targetHero,condition:args.condition||null};
 }
 if(['H003-013','H003-014'].includes(args.cardId)){
  const selected=Array.isArray(args.selections)?args.selections:[],isPrayer=args.cardId==='H003-013',holy=consecrated(g,originKey),pool=options.heroes;
  if(!selected.length||selected.length>(isPrayer?2:pool.length))return {error:'Choose the printed number of Heroes for this prayer.'};
  if(selected.some(s=>!record(s)||typeof s.hero!=='string'||!Array.isArray(s.options)||s.options.some(option=>typeof option!=='string')||s.condition!=null&&typeof s.condition!=='string'))return {error:'Provide one structured set of options for each chosen Hero.'};
  if(new Set(selected.map(s=>s.hero)).size!==selected.length||selected.some(s=>!pool.includes(s.hero)))return {error:'Choose different living Heroes in Elara’s Location.'};
  if(!isPrayer&&(selected.length!==pool.length||pool.some(w=>!selected.some(s=>s.hero===w))))return {error:'Divine Communion resolves for every allied Hero here.'};
  let double=0;for(const s of selected){const opts=Array.isArray(s.options)?s.options:[];if(!opts.length||opts.length>(holy?2:1)||new Set(opts).size!==opts.length||opts.some(x=>!(isPrayer?['heal','cleanse']:['heal','cleanse','inspired']).includes(x)))return {error:'Choose the printed different restoration options.'};if(opts.length===2)double++;if(opts.includes('cleanse')&&s.condition&&!removable(g,s.hero).includes(s.condition))return {error:'Choose a Condition actually affecting the selected Hero.'}}
  if(isPrayer&&double>1)return {error:'Only one Prayer of Restoration target may choose both options.'};
  if(b.supportInnateRound!==g.round&&!pool.includes(args.graceHero))return {error:'Choose the Divine Grace recipient in Elara’s Location.'};
  return {card:hand[index],index,cost,originKey,selections:selected,graceHero:args.graceHero};
 }
 if(['H003-015','H003-017'].includes(args.cardId)){
  const destination=options.locations.find(q=>q.key===args.tileKey);if(!destination)return {error:'Choose a connected revealed Location before resolving movement.'};
  const error=moveError(g,h,args.cardId==='H003-017');if(error)return {error};
  if(!['heal','cleanse'].includes(args.mode))return {error:'Choose recovery or Condition removal.'};
  if(args.cardId==='H003-015'&&args.mode==='cleanse'&&args.condition&&!removable(g,h).includes(args.condition))return {error:'Choose one of your current Conditions.'};
  const allies=here(g,destination.key).filter(w=>w!==h);
  if(args.cardId==='H003-017'&&args.mode==='heal'&&!allies.includes(args.healHero))return {error:'Choose an allied Hero in the destination to recover Health.'};
  if(args.cardId==='H003-017'&&args.mode==='cleanse'){
   const chosen=args.cleanse??{},eligible=allies.filter(who=>removable(g,who).length);
   if(!record(chosen)||Object.keys(chosen).length!==eligible.length||eligible.some(who=>!removable(g,who).includes(chosen[who])))
    return {error:'Choose one actual Condition for each allied Hero in the destination.'};
  }
  return {card:hand[index],index,cost,originKey,tileKey:destination.key,allies};
 }
 if(args.cardId==='H003-016'){
  if(typeof args.allyHero!=='string'||typeof args.healHero!=='string')return {error:'Choose the allied Hero and recovery recipient by name.'};
  const ally=String(args.allyHero||''),recipient=String(args.healHero||''),destination=options.locations.find(q=>q.key===args.tileKey);
  if(!options.allies.includes(ally))return {error:'Choose another living allied Hero in Elara’s Location.'};
  if(!destination)return {error:'Choose one connected revealed Location for both Heroes.'};
  if(![h,ally].includes(recipient))return {error:'The acting Hero must choose one of the two moving Heroes to recover Health.'};
  const error=moveError(g,h)||moveError(g,ally);if(error)return {error};
  return {card:hand[index],index,cost,originKey,allyHero:ally,healHero:recipient,tileKey:destination.key};
 }
 if(!Number.isSafeInteger(args.enemyIndex)||args.enemyIndex<0||args.enemyId!=null&&typeof args.enemyId!=='string')return {error:'Choose a living Enemy in Thorne’s Location.'};
 const q=options.enemies.find(q=>q.index===Number(args.enemyIndex)&&(!args.enemyId||String(q.en.roomEnemyId3301||q.en.uid||q.en.id||'')===String(args.enemyId)));
 if(!q)return {error:'Choose a living Enemy in Thorne’s Location.'};
 return {card:hand[index],index,cost,originKey,enemy:q.en};
}
// Card-granted Moves remain voluntary: Enemy penalties apply to each moving Hero.
const enemyRules1074=()=>typeof module==='object'&&module.exports?require('./enemy-world-v1074.js'):globalThis.ascEnemyWorld1074;
function preview(g,h,args={}){
 if(isFixedRestoration1061(args?.cardId))return fixedRestorationPlan1061(g,h,args);
 if(isSeraphineSupport1061(args?.cardId))return seraphineSupportPlan1061(g,h,args);
 if(args?.cardId==='H001-016')return shieldEscortPlan1061(g,h,args);
 if(args?.cardId==='H001-018')return veteransResolvePlan(g,h,args);
 if(args?.cardId==='H003-018')return holyInsightPlan1061(g,h,args);
 if(args?.cardId==='H003-019')return purificationPlan1061(g,h,args);
 if(args?.cardId==='H012-016'){
  const payment=supportCardPayment(g,h,args);if(payment.error)return payment;
  const {b,cost,index}=payment,card=b.hand[index];
  if(b.hand.filter(held=>held.uid===card.uid).length!==1||card.speed!=='Action'||Number(card.cost)!==1)
   return {error:'Choose the exact Break Free card in Garruk’s hand.'};
  if(args.targetHero!=null&&args.targetHero!==h)return {error:'Break Free only affects Garruk.'};
  const condition=typeof args.condition==='string'?conditionName(args.condition):null;
  if(!breakFreeConditions(g).includes(condition))return {error:'Choose one current Status that Break Free can remove.'};
  return {card,index,cost,condition};
 }
 if(isKaelSupport1061(args?.cardId)&&args.cardId!=='H009-012'){
  const payment=supportCardPayment(g,h,args);if(payment.error)return payment;
  const {b,index,cost}=payment,card=b.hand[index],{name}=CARDS[args.cardId];
  if(b.hand.filter(held=>held.uid===card.uid).length!==1||card.speed!=='Action'||Number(card.cost)!==1)
   return {error:`Choose the exact ${name} card in Kael’s hand.`};
  if(args.targetHero!=null&&args.targetHero!==h)return {error:`${name} only affects Kael.`};
  const S=enemyRules1074().S;
  if(args.cardId==='H009-013'&&!S.canArmInnerFocus1061(g,h))return {error:'Begin Kael’s current turn before playing Inner Focus.'};
  return {card,index,cost};
 }
 if(args?.cardId==='H009-012'){
  const payment=supportCardPayment(g,h,args);if(payment.error)return payment;
  const {b,cost,index}=payment,card=b.hand[index];
  if(b.hand.filter(held=>held.uid===card.uid).length!==1||card.speed!=='Action'||Number(card.cost)!==1)
   return {error:'Choose the exact Meditate card in Kael’s hand.'};
  if(args.targetHero!=null&&args.targetHero!==h)return {error:'Meditate only affects Kael.'};
  const eligible=removableHarmfulStatuses(g,h);
  const condition=typeof args.condition==='string'?conditionName(args.condition):null;
  if(eligible.length?!eligible.includes(condition):args.condition!=null)
   return {error:'Choose one current harmful Status that Meditate can remove.'};
  return {card,index,cost,condition};
 }
 if(args?.cardId==='H007-010'){
  const payment=supportCardPayment(g,h,args);if(payment.error)return payment;
  const {b,cost,index}=payment,card=b.hand[index];
  if(b.hand.filter(held=>held.uid===card.uid).length!==1||card.speed!=='Action'||Number(card.cost)!==1)
   return {error:'Choose the exact Wild Growth card in your hand.'};
  if(!ancestorBlessingTargets(g,h).includes(args.targetHero))return {error:'Choose one living Hero in Thorne’s Location.'};
  return {card,index,cost,targetHero:args.targetHero};
 }
 if(args?.cardId==='H012-011'||args?.cardId==='H005-010'){
  const payment=supportCardPayment(g,h,args);if(payment.error)return payment;
  const {b,cost,index}=payment,card=b.hand[index],authored=CARDS[args.cardId];
  if(!card.uid||b.hand.filter(held=>held.uid===card.uid).length!==1||
     (card.speed??'Action')!=='Action'||Number(card.cost??authored.cost)!==authored.cost)
   return {error:`Choose the exact ${authored.name} card in your hand.`};
  return {card,cost,index};
 }
 if(args?.cardId==='H013-009'){
  if(!curseOfFrailtyTyped1061(g))return {error:'Use Veyra’s unlocked status follow-ups before continuing Curse of Frailty.'};
  const payment=supportCardPayment(g,h,args);
  if(payment.error)return payment;
  const {b,cost,index}=payment,card=b.hand[index],targets=spiritSnareTargets(g,h).filter(target=>target.id===args.enemyId);
  if((card.speed??'Action')!=='Action'||Number(card.cost??1)!==1||b.hand.filter(held=>held.uid===card.uid).length!==1)
   return {error:'Choose the exact Curse of Frailty card in your hand.'};
  return targets.length===1?{card,cost,index,target:targets[0]}:{error:'Choose one visible Enemy within two legal connections.'};
 }
 if(['H016-011','H016-017','H016-018'].includes(args?.cardId)){
  const payment=supportCardPayment(g,h,args);
  if(payment.error)return payment;
  const {b,cost,index}=payment,plan={card:b.hand[index],cost,index};
  if(args.cardId==='H016-011'){
   if(!ancestorBlessingTargets(g,h).includes(args.targetHero))return {error:'Choose one living Hero in Asha’s Location.'};
   return {...plan,targetHero:args.targetHero};
  }
  if(args.cardId==='H016-018'){
   const targets=spiritSnareTargets(g,h).filter(target=>target.id===args.enemyId);
   return targets.length===1?{...plan,target:targets[0]}:{error:'Choose one visible Enemy within two legal connections.'};
  }
  const S=enemyRules1074().S;
  const recipients=g.partyHeroes.filter(target=>alive(g,target)&&!S.offBoard(body(g,target))&&
   (target===h||Number(g.asc329?.totem?.[key(position(g,target))]||0)>0));
  return {...plan,recipients};
 }
 const plan=previewBase(g,h,args);if(plan.error||!plan.tileKey||!['H003-015','H003-016','H003-017','H010-015','H010-016'].includes(args.cardId))return plan;
 const W=enemyRules1074();if(!W)return plan;const moved=args.cardId==='H003-016'?[h,plan.allyHero]:[h];
 const caveInMove=caveInMovementCard(args.cardId);
 for(const [index,who] of moved.entries()){const cost=W.moveCost(g,who,plan.tileKey,{free:true,arrowsMove:index===0,caveInMove});if(!cost.allowed)return {error:cost.error};const b=body(g,who),available=Number(b.actions||0)-Number(b.attackOnlyActions||0)-(who===h?plan.cost:0);if(available<cost.cost)return {error:who+' needs '+cost.cost+' additional Action for this card-granted Move.'}}
 return plan;
}
function moveHero1074(g,h,tileKey,context,{caveInMove=false}={}){
 const W=enemyRules1074(),fromKey=key(position(g,h)),[x,y]=tileKey.split(',').map(Number);
 const cost=W?.moveCost(g,h,tileKey,{free:true,caveInMove}),unit=body(g,h);
 if(cost){
  unit.actions=Math.max(0,Number(unit.actions||0)-cost.cost);
  if(cost.caveInDeparture?.waiver==='prepared')unit.difficultPrepared=false;
 }
 Object.assign(position(g,h),{x,y});
 if(W){
  W.heroMoved(g,h,fromKey,{arrowsMove:cost.arrows,caveInDeparture:cost.caveInDeparture});
  (context.enemyEntries1074??=[]).push({hero:h,fromKey,toKey:tileKey});
 }
}
function log(g,text,context){if(context.log)context.log(text);else(g.adventureLog??=[]).push(text)}
function runtime(g){if(!record(g.heroAbilityRuntime3362))g.heroAbilityRuntime3362={};const r=g.heroAbilityRuntime3362;for(const k of ['round','quest','turn','buffs','counters','flags'])if(!record(r[k]))r[k]={};return r}
const level=(g,h)=>Number(g.levels?.[h]||1);
const rowanQuarryField='rowanQuarry1061';
const rowanScope=g=>JSON.stringify([g.campaign?.instanceId32537||'',g.campaign?.currentQuest||'',g.questTransitionAuthority33626?.epoch??0,g.campaign?.questAttempt??'']);
const rowanQuarry=g=>g?.[rowanQuarryField]&&g[rowanQuarryField].scope===rowanScope(g)?g[rowanQuarryField]:null;
function rowanMarkTargets(g){
 const W=enemyRules1074(),S=typeof module==='object'&&module.exports?require('./status-rules-33627.js'):globalThis.ascStatusRules33627;
 const origin=key(position(g,'Rowan'));
 if(!W||!g.tiles?.[origin])return [];
 const seen=new Map([[origin,0]]),queue=[origin];
 for(const tileKey of queue){
  const distance=seen.get(tileKey);if(distance>=3)continue;
  for(const edge of W.edges(g,tileKey)){
   const target=g.tiles[edge.key];
   if(seen.has(edge.key)||edge.blocked||edge.fractured||target.revealed===false||target.unrevealed||target.faceDown)continue;
   seen.set(edge.key,distance+1);queue.push(edge.key);
  }
 }
 return W.all(g).filter(row=>seen.has(row.key)&&!S.isConcealed(row.en));
}
function createOpeningTargets(g){
 const W=enemyRules1074(),origin=key(position(g,'Lyra'));
 return origin?W.all(g).filter(row=>row.key===origin&&Number(row.en.hp)>0&&!W.S.isConcealed(row.en)):[];
}
function tauntingSaluteTargets1061(g){
 const W=enemyRules1074(),origin=key(position(g,'Lucien')),tile=g.tiles?.[origin];
 if(!tile||tile.revealed===false||tile.unrevealed||tile.faceDown)return [];
 return W.all(g).filter(row=>row.key===origin&&!W.S.isConcealed(row.en)&&!W.S.offBoard(row.en));
}
function distractingTuneTargets1061(g){
 const world=enemyRules1074(),tile=g.tiles?.[key(position(g,'Cassian'))];
 if(!tile||tile.revealed===false||tile.unrevealed||tile.faceDown)return [];
 return (tile.enemies||[]).filter(enemy=>Number(enemy.hp)>0&&!world.S.isConcealed(enemy)&&!world.S.offBoard(enemy))
  .map(en=>({en,uid:world.uid(g,en)}));
}
function supportCardPayment(g,h,args){
 const spec=CARDS[args.cardId],turn=g.roomAuthority3300,b=body(g,h),z=zones(g,h);
 if(spec.hero!==h||!alive(g,h)||g.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded||
    (turn?turn.resolving||turn.turnHero!==h||turn.passed?.[h]:g.activeHero!==h)||g.passedHeroes32521?.[h]||hasPending(g,h))
  return {error:`Play ${spec.name} during its owner’s turn without an unresolved action.`};
 const S=enemyRules1074().S,blocked=S.actionError(b);if(blocked)return {error:blocked};
 const cost=S.innerFocusActionCost1061(g,h,spec.cost-Math.max(0,Number(b.nextCardDiscount)||0));
 if(Number(b.actions||0)-Number(b.attackOnlyActions||0)<cost)return {error:`${spec.name} needs ${cost} general Action.`};
 const index=typeof args.cardUid==='string'&&args.cardUid.length<=200?
  (z.owner[z.hand]||[]).findIndex(card=>card.id===args.cardId&&card.uid===args.cardUid):-1;
 return index>=0?{b,z,cost,index}:{error:`Choose the actual ${spec.name} card in your hand.`};
}
function seraphineSupportRecipients1061(g,cardId){
 const origin=key(position(g,'Seraphine')),tile=g.tiles?.[origin],S=enemyRules1074().S;
 if(!tile||tile.revealed===false||tile.unrevealed||tile.faceDown)return [];
 return (g.partyHeroes||[]).filter(hero=>{
  const unit=body(g,hero);
  if(key(position(g,hero))!==origin||S.offBoard(unit))return false;
  const downed=(cardId==='H006-009'||cardId==='H006-012')&&Number(unit?.hp)===0&&!unit.lost&&!unit.removed&&
   g.campaign?.heroFates?.[hero]?.status==='Downed';
  return alive(g,hero)||downed;
 });
}
function seraphineSupportPlan1061(g,h,args){
 const payment=supportCardPayment(g,h,args);if(payment.error)return payment;
 const {z,index}=payment,hand=z.owner[z.hand],card=hand[index],spec=SERAPHINE_SUPPORT_CARDS[args.cardId];
 if(hand.filter(held=>held.uid===args.cardUid).length!==1||card.speed!=='Action'||Number(card.cost)!==spec.cost)
  return {error:`Choose the exact ${spec.name} card in your hand.`};
 const recipients=seraphineSupportRecipients1061(g,args.cardId);
 if(!recipients.includes(h))return {error:`Play ${spec.name} while Seraphine is in a revealed Location.`};
 if(args.cardId==='H006-009'?!recipients.includes(args.targetHero):args.targetHero!=null)
  return {error:args.cardId==='H006-009'?'Choose one eligible Hero in Seraphine’s Location.':`${spec.name} needs no separate target.`};
 return {...payment,card,recipients};
}
function playSeraphineSupport1061(g,h,args,context){
 const plan=seraphineSupportPlan1061(g,h,args);if(plan.error)return plan;
 const {b,z,cost,index,card}=plan,S=enemyRules1074().S;
 const result={cardId:card.id,cardUid:card.uid,cost};
 b.actions-=cost;b.nextCardDiscount=0;z.owner[z.hand].splice(index,1);
 if(card.id==='H006-009'){
  const targetHero=args.targetHero;
  const wasDowned=g.campaign?.heroFates?.[targetHero]?.status==='Downed';
  result.targetHero=targetHero;
  result.healed=heal(g,targetHero,2,{...context,actor:h,layOnHands1061:true},h);
  if(wasDowned&&g.campaign?.heroFates?.[targetHero]?.status==='Active')result.revived=true;
  const heroLevel=level(g,h),knowsSacredDuty=[2,3].includes(heroLevel)||heroLevel>=5;
  if(result.healed>0&&targetHero!==h&&knowsSacredDuty&&b.sacredDutyRound1061!==g.round){
   b.sacredDutyRound1061=g.round;
   grant(g,targetHero,'Guarded',context,h);
  }
 }else if(card.id==='H006-011'){
  grant(g,h,'Guarded',context,h);
  result.guarded=S.has(b,'Guarded');
  result.drawn=draw(g,h,1,context);
 }else{
  result.inspired=plan.recipients.filter(hero=>{
   const unit=body(g,hero),wasPresent=S.has(unit,'Inspired');
   grant(g,hero,'Inspired',context,h);
   return S.recordTemporaryApplication(unit,'Inspired',{wasPresent,source:card.id,
    round:g.round,duration:'Until the start of Seraphine’s next turn.'});
  });
 }
 (z.owner[z.discard]??=[]).push(card);
 return {...result,pendingChoices:passiveChoices(g,h).length>0};
}
const holyInsightKey1061='holyInsight1061';
const objectiveInsightKey1061='objectiveInsight1061';
const battleRoarField1061='battleRoar1061';
function battleRoarScope1061(g){
 return JSON.stringify([g.campaign?.questAttempt,g.questTransitionAuthority33626?.epoch,
  enemyRules1074().S.activationToken(g,'Garruk')]);
}
function activeGarrukBattleRoarTurn1061(g,h){
 const t=g?.roomAuthority3300;
 return h==='Garruk'&&g?.phase==='Hero Phase'&&(t?t.turnHero===h&&!t.resolving&&!t.passed?.[h]:g.activeHero===h)&&
  !g.campaign?.downtime&&!g.passedHeroes32521?.[h]&&alive(g,h);
}
function battleRoarReceipt1061(g,h){
 const saved=g?.[battleRoarField1061];
 return saved&&activeGarrukBattleRoarTurn1061(g,h)&&saved.scope===battleRoarScope1061(g)?saved:null;
}
function battleRoarBonus1061(g,h){
 if(battleRoarReceipt1061(g,h))return 1;
 if(!g?.roomAuthority3300&&activeGarrukBattleRoarTurn1061(g,h)){
  const actor=body(g,h);
  return Number(Number(actor.turnAttackBonus)===1&&!!actor.discard?.some(card=>card.id==='H012-011'));
 }
 return 0;
}
const warpathField1061='warpath1061';
function warpathReceipt1061(g,h){
 const saved=g?.[warpathField1061];
 return saved&&activeGarrukBattleRoarTurn1061(g,h)&&saved.scope===battleRoarScope1061(g)?saved:null;
}
function takeWarpath1061(g,h){
 const saved=warpathReceipt1061(g,h);
 if(!saved)return 0;
 delete g[warpathField1061];
 return saved.cardUids.length;
}
function expireWarpath1061(g,h){if(h==='Garruk')delete g[warpathField1061]}
function preserveWarpath1061(current,incoming){
 const saved=current?.[warpathField1061];
 if(saved?.scope===battleRoarScope1061(incoming))incoming[warpathField1061]=structuredClone(saved);
 else delete incoming[warpathField1061];
}
function expireBattleRoar1061(g,h){
 if(h!=='Garruk')return;
 delete g[battleRoarField1061];
 const actor=body(g,h);
 if(Number(actor?.turnAttackBonus)===1)delete actor.turnAttackBonus;
}
function preserveBattleRoar1061(current,incoming){
 const saved=current?.[battleRoarField1061];
 if(saved?.scope===battleRoarScope1061(incoming))incoming[battleRoarField1061]=structuredClone(saved);
 else delete incoming[battleRoarField1061];
 const actor=body(incoming,'Garruk');
 if(Number(actor?.turnAttackBonus)===1)delete actor.turnAttackBonus;
}
const holyInsightTokenFields1061=['tokens','searchTokens','faceDownTokens'];
const insightResources1061=()=>typeof module==='object'&&module.exports?require('./party-resources-v1058.js'):globalThis.ascPartyResources1058;
function holyInsightContext1061(g,h){
 const tileKey=key(position(g,h)),tile=g.tiles?.[tileKey];
 if(h!=='Elara'||!tile||tile.revealed===false||tile.unrevealed||tile.faceDown)return null;
 return {tileKey,insightScope:insightResources1061().scope(g),objective:!!g.campaign?.currentQuest};
}
function holyInsightPlan1061(g,h,args){
 const payment=supportCardPayment(g,h,args);if(payment.error)return payment;
 const {b,cost,index}=payment,card=b.hand[index],site=holyInsightContext1061(g,h);
 if(!site||args.tileKey!==site.tileKey||args.insightScope!==site.insightScope)
  return {error:'Resolve Holy Insight at Elara’s current revealed Location and Quest.'};
 if(!(args.insightChoice==='reveal'||args.insightChoice==='insight'&&site.objective))
  return {error:'Choose one Holy Insight benefit.'};
 if(!card.uid||b.hand.filter(held=>held.uid===card.uid).length!==1||(card.speed??'Action')!=='Action'||Number(card.cost??1)!==1)
  return {error:'Choose the exact Holy Insight card in your hand.'};
 return {card,cost,index,...site,choice:args.insightChoice,drawOnConsecrated:consecrated(g,site.tileKey)};
}
const insightAmount1061=amount=>Number.isSafeInteger(Number(amount))&&Number(amount)>0?Number(amount):0;
function objectiveInsightBalance1061(g,scope){
 const receipt=g?.[objectiveInsightKey1061];
 if(receipt)return receipt.scope===scope?insightAmount1061(receipt.balance):0;
 const holy=g?.[holyInsightKey1061];
 if(holy&&holy.scope!==scope)return 0;
 return Math.max(insightAmount1061(g?.objectiveInsight),insightAmount1061(holy?.insight));
}
function gainObjectiveInsight1061(g,scope,source,context){
 const balance=objectiveInsightBalance1061(g,scope)+2;
 g[objectiveInsightKey1061]={scope,balance};g.objectiveInsight=balance;
 log(g,`${source}: +2 Insight toward the current Objective (total ${balance}).`,context);
 return {insight:2,total:balance};
}
function applyHolyInsight1061(g,plan,context){
 const {choice,tileKey,insightScope}=plan,tile=g.tiles[tileKey],previous=g[holyInsightKey1061];
 const receipt=previous?.scope===insightScope?previous:{scope:insightScope,insight:0,revealed:{}};
 if(choice==='insight'){
  const gain=gainObjectiveInsight1061(g,insightScope,'Holy Insight',context);
  receipt.insight+=2;
  g[holyInsightKey1061]=receipt;
  return {choice,...gain};
 }
 if(previous&&receipt!==previous&&g[objectiveInsightKey1061]?.scope!==insightScope)delete g.objectiveInsight;
 g[holyInsightKey1061]=receipt;
 const rows=receipt.revealed[tileKey]??={};let revealed=0;
 for(const field of holyInsightTokenFields1061){
  if(!Array.isArray(tile[field]))continue;
  for(const [index,token] of tile[field].entries())if(record(token)&&token.faceDown===true){
   token.faceDown=false;const indices=rows[field]??=[];if(!indices.includes(index))indices.push(index);revealed++;
  }
 }
 const quest=g.campaign?.genericQuest;
 const suspect=g.campaign?.currentQuest==='Q016'&&quest?.id==='Q016'&&quest.flags?.suspects?.[tile.id];
 const resources=typeof module==='object'&&module.exports?require('./party-resource-sources-v1058.js'):globalThis.ascPartyResourceSources1058;
 const outcome=suspect&&!suspect.revealed&&resources.question(g,'Elara');
 const questEffect=outcome&&!outcome.error?outcome:null;
 if(questEffect)revealed++;
 log(g,`Holy Insight: ${revealed} face-down token${revealed===1?'':'s'} revealed in ${tile.name}.`,context);
 return {choice,revealed,...(questEffect?{suspect:questEffect}:{})};
}
function preserveHolyInsight1061(current,incoming){
 const saved=current?.[holyInsightKey1061],resources=insightResources1061();
 const scope=resources.scope(incoming);
 const same=current&&resources.scope(current)===scope;
 const balance=same?objectiveInsightBalance1061(current,scope):0;
 if(balance){incoming[objectiveInsightKey1061]={scope,balance};incoming.objectiveInsight=balance}
 else {delete incoming[objectiveInsightKey1061];delete incoming.objectiveInsight}
 if(!same||!saved||saved.scope!==scope){
  delete incoming[holyInsightKey1061];
  return;
 }
 incoming[holyInsightKey1061]=structuredClone(saved);
 for(const [key,fields] of Object.entries(saved.revealed)){
  const old=current.tiles?.[key],tile=incoming.tiles?.[key];
  if(!old||!tile||old.id!==tile.id)continue;
  for(const [field,indices] of Object.entries(fields))for(const index of indices){
   const before=old[field]?.[index],after=tile[field]?.[index];
   if(record(before)&&record(after)&&JSON.stringify(before)===JSON.stringify({...after,faceDown:false}))after.faceDown=false;
  }
 }
}
const purificationEncounter1061=()=>typeof module==='object'&&module.exports?require('./encounter-effects-v1070.js'):globalThis.ascEncounterEffects1070;
const purificationBlight1061=()=>typeof module==='object'&&module.exports?require('./blight-encounter-rules-33624.js'):globalThis.ascBlightEncounterRules33624;
const purificationSnare1061=()=>typeof module==='object'&&module.exports?require('./snare-rules-33622.js'):globalThis.ascSnareRules33622;
const purificationRoute1061={Flood:['c56Flood','Flood Marker'],Gale:['c56Gale','Gale Marker'],Mirage:['c56Mirage','Mirage Marker']};
const purificationHazard1061={'cave-in':'Cave-In',fracture:'Fracture','cart-fire':'Burning Cart','flood-exit':'Flooded Passage'};
const purificationEnemyHazard1061={E012:['Snare','Goblin Snare'],E014:['Fire','Fire Token']};
function visiblePurificationEffect1061(effect){
 return !!effect&&effect.active!==false&&effect.hidden!==true&&effect.private!==true&&effect.faceDown!==true&&
  effect.revealed!==false&&!effect.unrevealed&&!effect.ownerOnly&&(effect.visibility==null||effect.visibility==='public');
}
function purificationOptions1061(g,h){
 const site=holyInsightContext1061(g,h);
 if(!site)return null;
 const tile=g.tiles[site.tileKey],options=[];
 const add=(id,category,name,target={})=>options.push({id,category,label:category==='insight'?name:`Remove ${name}`,...target});
 for(const field of ['negativeEffect','locationEffect']){
  const effect=tile[field];
  if(visiblePurificationEffect1061(effect)&&(field==='negativeEffect'||effect.negative===true))
   add(field,'effect',typeof effect==='string'?effect:effect.name||'negative Location Effect',{field});
 }
 if(g.campaign?.activeEvent==='WE014'&&Number(tile.blightPatches33624)>0)add('blight','effect','Blight Patch');
 const world=enemyRules1074(),store=g.enemyRules1074;
 for(const [kind,[field,name]] of Object.entries(purificationRoute1061)){
  if(visiblePurificationEffect1061(tile[field])&&(!tile[`enemy${kind}1074`]||tile.enemyMarkerNative1074?.[kind]))
   add(`native:${kind}`,'effect',name,{routeField:field});
 }
 const currentEnemyScope=store?.scope===world.scope(g);
 if(!store?.scope||currentEnemyScope)for(const piece of store?.pieces||[]){
  if(!piece.id||piece.key!==site.tileKey||!visiblePurificationEffect1061(piece)||piece.hp!=null&&!(piece.hp>0))continue;
  const route=purificationRoute1061[world.M.kind(piece)];
  const hazard=purificationEnemyHazard1061[piece.sourceId];
  if(route)add(`enemy:${piece.id}`,'effect',route[1],{pieceId:piece.id});
  else if(currentEnemyScope&&hazard&&hazard[0]===piece.kind)add(`enemy:${piece.id}`,'hazard',hazard[1],{pieceId:piece.id});
 }
 if(visiblePurificationEffect1061(tile.snare32526))add(`snare:${tile.snare32526.id||'current'}`,'hazard','Snare',{field:'snare32526'});
 for(const [field,name] of [['traps','Hunting Trap'],['miraTrap','Mechanical Trap']]){
  const trap=tile[field],quantity=Number(trap?.quantity??trap);
  if(visiblePurificationEffect1061(trap)&&Number.isSafeInteger(quantity)&&quantity>0)add(field,'hazard',name,{trapCounter:field});
 }
 const encounter=purificationEncounter1061();
 for(const token of encounter.hazardsAt(g,site.tileKey)){
  const name=purificationHazard1061[token.kind];
  if(name&&token.id&&visiblePurificationEffect1061(token))add(`encounter:${token.id}`,'hazard',name,{
   tokenId:token.id,rewards:encounter.hazardClearRewardOptions1070(g,token),
  });
 }
 const labels=new Map();
 for(const option of options){const label=option.label;const rows=labels.get(label)||[];rows.push(option);labels.set(label,rows)}
 for(const rows of labels.values())if(rows.length>1)rows.forEach((option,i)=>{option.label+=` ${i+1}`});
 if(site.objective)add('insight','insight','Gain 2 Insight toward the Objective');
 return {...site,options,consecrated:consecrated(g,site.tileKey)};
}
function purificationPlan1061(g,h,args){
 const payment=supportCardPayment(g,h,args);if(payment.error)return payment;
 const {b,cost,index}=payment,card=b.hand[index],site=purificationOptions1061(g,h);
 if(!site||args.tileKey!==site.tileKey||args.insightScope!==site.insightScope)
  return {error:'Resolve Rite of Purification at Elara’s current revealed Location and Quest.'};
 if(!card.uid||b.hand.filter(held=>held.uid===card.uid).length!==1||(card.speed??'Action')!=='Action'||Number(card.cost??1)!==1)
  return {error:'Choose the exact Rite of Purification card in your hand.'};
 if(!Array.isArray(args.purificationChoices)||args.purificationChoices.length<1||args.purificationChoices.length>(site.consecrated?2:1))
  return {error:'Choose one purification effect, or up to two different effects at a Consecrated Location.'};
 const picks=args.purificationChoices.map(entry=>{
  const option=site.options.find(row=>row.id===entry?.id);
  if(!option||option.rewards?.length&&!option.rewards.some(reward=>reward.id===entry.reward)||
     !option.rewards?.length&&entry.reward!==undefined)return null;
  return {...option,reward:entry.reward};
 });
 if(picks.some(row=>!row)||new Set(picks.map(row=>row.category)).size!==picks.length)
  return {error:'Select a current local effect and choose each purification benefit at most once.'};
 return {card,cost,index,tileKey:site.tileKey,insightScope:site.insightScope,picks};
}
function applyPurification1061(g,hero,plan,context){
 const tile=g.tiles[plan.tileKey],world=enemyRules1074();
 return plan.picks.map(option=>{
  const result={id:option.id,category:option.category};
  if(option.category==='insight')return {...result,...gainObjectiveInsight1061(g,plan.insightScope,'Rite of Purification',context)};
  if(option.tokenId){
   const cleared=purificationEncounter1061().clearHazard(g,hero,{tokenId:option.tokenId,reward:option.reward},{purification:true});
   if(cleared.error)throw Error(cleared.error);
   result.reward=cleared.reward;
  }else if(option.id==='blight')purificationBlight1061().removePatch(tile);
  else if(option.pieceId)world.apply(g,{type:'removePiece',pieceId:option.pieceId});
  else if(option.routeField){
   delete tile[option.routeField];
   const store=world.state(g);store.pieces=world.M.reconcile(g,store.pieces);
  }else if(option.trapCounter){
   const field=option.trapCounter,trap=tile[field],remaining=Number(trap?.quantity??trap)-1;
   if(record(trap))trap.quantity=remaining;else tile[field]=remaining;
  }else{
   delete tile[option.field];
   if(option.field==='snare32526')purificationSnare1061().reconcilePieces(g);
  }
  log(g,`Rite of Purification: ${option.label.replace(/^Remove /,'')} removed at ${tile.name}.`,context);
  return result;
 });
}
function rallyTargets(g){
 const origin=key(position(g,'Aldric')),S=enemyRules1074().S;
 return origin?here(g,origin).filter(hero=>!S.offBoard(body(g,hero))):[];
}
const curseOfFrailtyTyped1061=g=>Number(g.levels?.Veyra||1)<7;
function spiritSnareTargets(g,h){
 const mechanics=typeof module==='object'&&module.exports?require('./mechanics-rules-33621.js'):globalThis.ascMechanicsRules33621;
 return mechanics.visibleEnemiesWithinTwoConnections(g,h).map(target=>({...target,id:finaleEnemyId(g,target.enemy)}));
}
function playRally(g,h,args,context){
 const payment=supportCardPayment(g,h,args);if(payment.error)return payment;
 const targets=args.targets,allowed=rallyTargets(g);
 if(!Array.isArray(targets)||targets.length<1||targets.length>2||new Set(targets).size!==targets.length||
    targets.some(target=>!allowed.includes(target)))return {error:'Choose one or two different Heroes in Aldric’s Location.'};
 const {b,z,cost,index}=payment,[card]=z.owner[z.hand].splice(index,1),S=enemyRules1074().S;
 b.actions-=cost;b.nextCardDiscount=0;
 const effects=targets.map(target=>{
  const unit=body(g,target);
  if(S.has(unit,'Stunned')){
   S.remove(unit,'Stunned');log(g,`Rally: ${target} loses Stunned.`,context);
   return {hero:target,removed:'Stunned'};
  }
  const wasPresent=S.has(unit,'Inspired')||unit.inspired===true;
  if(!wasPresent)grant(g,target,'Inspired',{...context,actor:h},h);
  else if(!S.has(unit,'Inspired'))(unit.conditions??=[]).push('Inspired');
  const inspired=S.has(unit,'Inspired');
  if(inspired){
   S.recordTemporaryApplication(unit,'Inspired',{source:card.id,duration:'Until the start of Aldric’s next turn.',round:g.round,wasPresent});
   log(g,`Rally: ${target} gains Inspired until the start of Aldric’s next turn.`,context);
  }
  return {hero:target,inspired};
 });
 (z.owner[z.discard]??=[]).push(card);
 return {cardId:card.id,cardUid:card.uid,cost,effects,pendingChoices:passiveChoices(g,h).length>0};
}
function playHoldFast1061(g,h,args,context){
 const payment=supportCardPayment(g,h,args);if(payment.error)return payment;
 const {b,z,cost,index}=payment,hand=z.owner[z.hand],card=hand[index],W=enemyRules1074(),S=W.S;
 if(card.speed!=='Action'||Number(card.cost)!==CARDS[card.id].cost||
    hand.filter(held=>held.uid===card.uid).length!==1)
  return {error:'Choose the exact Hold Fast card in your hand.'};
 const origin=key(position(g,h)),tile=g.tiles?.[origin];
 const recipients=tile&&tile.revealed!==false&&!tile.unrevealed&&!tile.faceDown?
  [...new Set(g.partyHeroes)].filter(hero=>{
   if(hero===h||!alive(g,hero)||S.offBoard(body(g,hero))||g.awayHeroes32534?.[hero]?.away)return false;
   const site=key(position(g,hero));
   return !!site&&(site===origin||W.openRevealedConnection(g,origin,site));
  }):[];
 if(!recipients.length)return {error:'Hold Fast needs an allied Hero in Aldric’s Location or a connected Location.'};
 b.actions-=cost;b.nextCardDiscount=0;
 (z.owner[z.discard]??=[]).push(...hand.splice(index,1));
 S.startHoldFast1061(g,card.uid,recipients);
 const effects=recipients.map(hero=>{
  const unit=body(g,hero),wasPresent=S.has(unit,'Inspired')||unit.inspired===true;
  if(!wasPresent)grant(g,hero,'Inspired',{...context,actor:h},h);
  else if(!S.has(unit,'Inspired'))(unit.conditions??=[]).push('Inspired');
  const inspired=S.has(unit,'Inspired');
  if(inspired)S.recordTemporaryApplication(unit,'Inspired',{
   source:card.id,duration:'Until the start of Aldric’s next turn.',round:g.round,wasPresent
  });
  return {hero,inspired,armor:1,moveProtected:true};
 });
 log(g,`Hold Fast protects ${recipients.join(', ')} until Aldric’s next turn.`,context);
 return {cardId:card.id,cardUid:card.uid,cost,effects,pendingChoices:passiveChoices(g,h).length>0};
}
const tauntingSaluteField1061='tauntingSalute1061';
function tauntingSaluteTurn1061(g){
 const turn=g?.roomAuthority3300,h='Lucien';
 if(g?.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded||g.passedHeroes32521?.[h]||!alive(g,h)||
    (turn?turn.turnHero!==h||turn.resolving||turn.passed?.[h]:g.activeHero!==h))return null;
 return enemyRules1074().S.activationToken(g,h);
}
function tauntingSaluteReceipt1061(g,enemyId){
 const receipt=g?.[tauntingSaluteField1061],turn=tauntingSaluteTurn1061(g);
 return turn&&receipt?.turn===turn&&Object.hasOwn(receipt.targets,enemyId)?receipt.targets[enemyId]:null;
}
function spendTauntingSalute1061(g,enemyId){
 if(!tauntingSaluteReceipt1061(g,enemyId))return false;
 const saved=g[tauntingSaluteField1061];delete saved.targets[enemyId];
 if(!Object.keys(saved.targets).length)delete g[tauntingSaluteField1061];
 return true;
}
function expireTauntingSalute1061(g,h){if(h==='Lucien')delete g[tauntingSaluteField1061]}
function preserveTauntingSalute1061(before,after){
 const saved=before?.[tauntingSaluteField1061],turn=tauntingSaluteTurn1061(after);
 if(turn&&saved?.turn===turn)after[tauntingSaluteField1061]=structuredClone(saved);
 else delete after[tauntingSaluteField1061];
}
function playTauntingSalute1061(g,h,args,context){
 const payment=supportCardPayment(g,h,args);if(payment.error)return payment;
 const {b,z,cost,index}=payment,hand=z.owner[z.hand],card=hand[index];
 if(hand.filter(held=>held.uid===args.cardUid).length!==1||card.speed!=='Action'||Number(card.cost)!==1)
  return {error:'Choose the exact Taunting Salute card in Lucien’s hand.'};
 const target=tauntingSaluteTargets1061(g).find(row=>row.uid===args.enemyId);
 if(!target)return {error:'Choose one visible Enemy in Lucien’s Location.'};
 const W=enemyRules1074(),turn=tauntingSaluteTurn1061(g);
 b.actions-=cost;b.nextCardDiscount=0;
 (z.owner[z.discard]??=[]).push(hand.splice(index,1)[0]);
 const marked=W.applyTimedEnemyStatus1061(g,target.en,'Marked',card.id,{...context,
  nextActivation:true,sourceHero:h});
 const previous=tauntingSaluteReceipt1061(g,target.uid),saved=g[tauntingSaluteField1061];
 const targets=saved?.turn===turn?saved.targets:{};
 g[tauntingSaluteField1061]={turn,targets:{...targets,[target.uid]:[...(previous||[]),card.uid]}};
 log(g,`Taunting Salute: Lucien’s next Attack against ${target.en.name} this turn gains +1 Attack.`,context);
 return {cardId:card.id,cardUid:card.uid,cost,enemyId:target.uid,marked:marked.applied,enemyChanged1074:true};
}
function playCreateOpening(g,h,args,context){
 const payment=supportCardPayment(g,h,args);if(payment.error)return payment;
 const target=createOpeningTargets(g).find(row=>row.uid===args.enemyId);
 if(!target)return {error:'Choose a visible enemy in Lyra’s Location.'};
 const {b,z,cost,index}=payment,{en,uid}=target,W=enemyRules1074(),S=W.S;
 b.actions-=cost;b.nextCardDiscount=0;
 const [card]=z.owner[z.hand].splice(index,1),random=context.random||Math.random;
 const enemyContext=W.context(g,en,{statusHarmful:S.isHarmful('Exposed'),randomRoll:1+Math.floor(random()*6)});
 const protection=W.A.statusApplication(enemyContext,enemyContext.enemy,'Exposed');
 W.applyPlan(g,en,protection,context);
 const exposed=protection.allowed&&S.application(en,'Exposed',{random}).allowed;
 if(exposed){
  const wasPresent=S.has(en,'Exposed');if(!wasPresent)(en.conditions??=[]).push('Exposed');
  S.recordTemporaryApplication(en,'Exposed',{source:card.id,duration:'Until triggered or removed.',round:g.round,wasPresent});
  delete en.exposedExpiresRound;log(g,`Create Opening: ${en.name} gains Exposed.`,context);
 }
 const drawn=b.stealth||S.has(b,'Stealth')?draw(g,h,1,context):0;
 (z.owner[z.discard]??=[]).push(card);
 return {cardId:card.id,cardUid:card.uid,cost,enemyId:uid,exposed,drawn,enemyChanged1074:true};
}
function applyDistractingTune1061(g,target,context){
 const {en,uid}=target,W=enemyRules1074(),S=W.S,status='Weakened',random=context.random||Math.random;
 const enemyContext=W.context(g,en,{statusHarmful:S.isHarmful(status),randomRoll:1+Math.floor(random()*6)});
 const protection=W.A.statusApplication(enemyContext,enemyContext.enemy,status);
 W.applyPlan(g,en,protection,context);
 const weakened=protection.allowed&&S.application(en,status,{random}).allowed;
 if(weakened){
  const wasPresent=S.has(en,status);
  if(!wasPresent)(en.conditions??=[]).push(status);
  S.recordTemporaryApplication(en,status,{source:'H008-010',round:g.round,wasPresent,duration:'Until the end of its next activation.'});
  log(g,`Distracting Tune: ${en.name} gains Weakened until the end of its next activation.`,context);
 }
 return {enemyId:uid,weakened,enemyChanged1074:true};
}
function applyPredatorsMark(g,plan,context){
 const W=enemyRules1074(),S=typeof module==='object'&&module.exports?require('./status-rules-33627.js'):globalThis.ascStatusRules33627;
 const {en,uid}=plan.target,present=S.has(en,'Marked');
 if(!W.lingeringWandCurse(g,en,context.actor,'Marked')){
  const enemyContext=W.context(g,en,{statusHarmful:S.isHarmful('Marked'),randomRoll:1+Math.floor((context.random||Math.random)()*6)});
  const protection=W.A.statusApplication(enemyContext,enemyContext.enemy,'Marked');
  W.applyPlan(g,en,protection,context);
  if(!protection.allowed||!S.application(en,'Marked').allowed)return {marked:false,enemyChanged1074:true};
 }
 if(!present)(en.conditions??=[]).push('Marked');
 S.recordTemporaryApplication(en,'Marked',{source:'H005-007',duration:'Until the end of the round.',round:g.round,wasPresent:present});
 en.markedUntilRound=Number(g.round);
 if(level(g,'Rowan')>=6&&!rowanQuarry(g)){
  g[rowanQuarryField]={scope:rowanScope(g),enemyId:uid,markCardUid:plan.card.uid,legendary:level(g,'Rowan')>=10};
  log(g,`Perfect Quarry: ${en.name} is Rowan’s Quarry.`,context);
 }
 log(g,`Predator’s Mark: ${en.name} is Marked until the end of the Round.`,context);
 return {marked:true,enemyChanged1074:true,enemyId:uid};
}
function preserveRowanQuarry(before,next,{freshAttempt=false}={}){
 const current=!freshAttempt&&rowanQuarry(before);
 if(current&&current.scope===rowanScope(next))next[rowanQuarryField]=JSON.parse(JSON.stringify(current));
 else delete next[rowanQuarryField];
}
function rowanAttackQuote(g,h,enemy,math){
 const quarry=rowanQuarry(g),W=enemyRules1074();
 if(h!=='Rowan'||!quarry||!alive(g,h)||!enemy||W.uid(g,enemy)!==quarry.enemyId||g.campaign?.downtime||g.campaign?.campaignEnded)return null;
 const {withoutBonus,minimum,armor}=math||{},rank=level(g,h);
 if(!Number.isSafeInteger(withoutBonus)||![0,1].includes(minimum)||!Number.isSafeInteger(armor)||armor<0)return null;
 const apex=rank>=9&&quarry.apexRound!==g.round,lastArrow=rank>=12&&!quarry.lastArrow&&g.phase==='Hero Phase';
 const bonus=Number(rank>=7)+2*Number(apex)+2*Number(quarry.legendary)+5*Number(lastArrow);
 const ignored=lastArrow?armor:Math.min(armor,quarry.legendary||rank>=11?2:1);
 return {enemyId:quarry.enemyId,withoutBonus,minimum,armor,apex,lastArrow,adjustment:bonus+ignored};
}
function settleRowanAttack(g,quote,{eventId,defeated=false}={},context={}){
 const state=rowanQuarry(g);
 if(!state||!quote||quote.enemyId!==state.enemyId)return null;
 if(quote.apex)state.apexRound=g.round;
 if(!quote.lastArrow||state.lastArrow)return {changed:quote.apex};
 state.lastArrow={eventId:eventId??null,round:g.round,defeated};
 log(g,'The Last Arrow: Rowan’s Attack against his Quarry gains +5 Attack and ignores all Armor.',context);
 const drawn=defeated?draw(g,'Rowan',3,context):0;
 if(defeated&&body(g,'Rowan')?.hand?.length)queueChoice(g,'Rowan',{type:'discard',owner:'Rowan',hero:'Rowan',key:'Rowan::Last Arrow discard',label:'The Last Arrow'});
 return {changed:true,lastArrow:true,drawn,pendingChoices:passiveChoices(g,'Rowan').length>0};
}
function zones(g,h){if(h==='Aldric')return {owner:g,deck:'heroDeck',hand:'heroHand',discard:'heroDiscard'};if(h==='Lyra')return {owner:g,deck:'lyraDeck',hand:'lyraHand',discard:'lyraDiscard'};if(h==='Seraphine')return {owner:g,deck:'seraphineDeck',hand:'seraphineHand',discard:'seraphineDiscard'};return {owner:body(g,h),deck:'deck',hand:'hand',discard:'discard'}}
const kaelAttackCardCosts1061=Object.freeze({
 'H009-001':1,'H009-002':1,'H009-003':1,'H009-004':2,
 'H009-005':2,'H009-006':2,'H009-007':2,'H009-008':3,'H009-019':2
});
function isKaelAttackCard1061(h,card){
 return h==='Kael'&&card?.speed==='Action'&&Object.hasOwn(kaelAttackCardCosts1061,card.id);
}
function kaelAttackCardCost1061(g,h,card){
 const S=enemyRules1074().S,form=card.id!=='H009-019'&&S.perfectForm(g,h);
 const ordinary=Math.max(Number(form),kaelAttackCardCosts1061[card.id]-Number(form)-Math.max(0,Number(body(g,h)?.nextCardDiscount)||0));
 return S.innerFocusActionCost1061(g,h,ordinary);
}
function innerFocusKeepsTurn1061(g,h){
 const S=enemyRules1074().S,b=body(g,h);
 if(!S.innerFocus1061(g,h)||!alive(g,h)||g.campaign?.downtime||g.campaign?.campaignEnded||S.actionError(b))return false;
 return (b.hand||[]).some(card=>{
  if(isKaelAttackCard1061(h,card))return kaelAttackCardCost1061(g,h,card)===0;
  const spec=CARDS[card.id];
  if(spec?.hero===h&&card.speed==='Action')return S.innerFocusActionCost1061(g,h,spec.cost-Math.max(0,Number(b.nextCardDiscount)||0))===0;
  return card.speed==='Reaction'&&['H009-017','H009-018'].includes(card.id);
 });
}
function perfectFormAttackPlan(g,h,claim,events){
 const W=enemyRules1074(),S=W.S,innerFocus=S.innerFocus1061(g,h);
 const form=claim?.cardId!=='H009-019'&&S.perfectForm(g,h);
 if(h!=='Kael'||!form&&!innerFocus||!alive(g,h)||g.campaign?.downtime||g.campaign?.campaignEnded)
  return {error:'This discounted Attack requires Kael’s current Hero turn.'};
 const b=body(g,h),blocked=S.actionError(b);
 if(blocked)return {error:blocked};
 if(claim?.turn!==b.statusActivation33627?.start||!Object.hasOwn(kaelAttackCardCosts1061,claim?.cardId)||
    typeof claim.cardUid!=='string'||!claim.cardUid||claim.cardUid.length>200)
  return {error:'The discount requires the current activation and an exact Attack-card UID.'};
 if((claim.innerFocusUid??null)!==(innerFocus?.cardUid??null))return {error:'Kael’s Inner Focus receipt changed. Choose the card again.'};
 const copies=b.hand?.filter(card=>card.uid===claim.cardUid)||[],card=copies.length===1&&copies[0];
 const printedCategory=claim.cardId==='H009-019'?'Signature':'Attack';
 if(card?.id!==claim.cardId||card.category!==printedCategory||!isKaelAttackCard1061(h,card))
  return {error:'The paid Attack card must still be physically in Kael’s hand.'};
 const cost=kaelAttackCardCost1061(g,h,card);
 if(Number(b.actions||0)<cost)return {error:'Kael cannot afford the discounted Attack card.'};
 const origin=key(position(g,h)),area=['H009-007','H009-019'].includes(card.id),twin=card.id==='H009-004';
 const reachable=new Set([origin]);
 if(b.connectedAttackThisTurn&&!area&&g.tiles[origin])
  for(const edge of W.edges(g,origin))if(!edge.blocked&&!edge.fractured)reachable.add(edge.key);
 const targets=new Map();
 for(const tileKey of reachable){
  const tile=g.tiles?.[tileKey];
  if(!tile||tile.revealed===false||tile.unrevealed||tile.faceDown)continue;
  for(const en of tile.enemies||[])if(Number(en.hp)>0&&!S.isConcealed(en)&&!S.offBoard(en)&&en.roomEnemyId3301)
   targets.set(en.roomEnemyId3301,{tileKey,en});
 }
 const primary=(Array.isArray(events)?events:[]).filter(row=>row?.attack?.perfectFormCard1061);
 if(!primary.length||primary.some(({enemyId,attack})=>!targets.has(enemyId)||attack.isAttack!==true||attack.attackerId!==h||
    attack.grant||attack.perfectFormCard1061.cardId!==card.id||attack.perfectFormCard1061.cardUid!==card.uid))
  return {error:'Perfect Form needs a real legal Attack from that physical card.'};
 const ids=primary.map(row=>row.enemyId),first=primary[0];
 if(area?(ids.length!==targets.size||new Set(ids).size!==ids.length):twin?
    ids.length!==(Number(first.afterDamage)>=Number(targets.get(first.enemyId).en.hp)?1:2)||new Set(ids).size!==1:
    ids.length!==1)
  return {error:'The Attack receipts do not match the printed card’s targets.'};
 return {cardId:card.id,cardUid:card.uid,cost,turn:claim.turn,form,innerFocusUid:innerFocus?.cardUid??null};
}
function settlePerfectFormAttack(g,h,plan,context={}){
 const b=body(g,h),S=enemyRules1074().S,credit=S.innerFocus1061(g,h);
 const index=b.hand.findIndex(card=>card.uid===plan.cardUid&&card.id===plan.cardId);
 if(index<0||Number(b.actions||0)<plan.cost||b.statusActivation33627?.start!==plan.turn||
    (credit?.cardUid??null)!==plan.innerFocusUid)return null;
 b.actions-=plan.cost;
 b.nextCardDiscount=0;
 b.nextAttackBonus=0;
 b.connectedAttackThisTurn=false;
 S.takeInnerFocus1061(g,h);
 S.recordKaelCard1061(g,h,plan.cardId!=='H009-019');
 (b.discard??=[]).push(b.hand.splice(index,1)[0]);
 return {cardId:plan.cardId,cardUid:plan.cardUid,turn:plan.turn,cost:plan.cost,drawn:plan.form?draw(g,h,1,context):0,
  ...(credit?{innerFocusUid:credit.cardUid}:{})};
}
function draw(g,h,n=1,context={}){
 const z=zones(g,h),o=z.owner;if(!o)return 0;o[z.deck]??=[];o[z.hand]??=[];o[z.discard]??=[];let drawn=0;
 while(drawn<n){if(!o[z.deck].length&&o[z.discard].length){o[z.deck]=o[z.discard].splice(0);for(let i=o[z.deck].length-1;i>0;i--){const j=Math.floor((context.random||Math.random)()*(i+1));[o[z.deck][i],o[z.deck][j]]=[o[z.deck][j],o[z.deck][i]]}}if(!o[z.deck].length)break;o[z.hand].push(o[z.deck].shift());drawn++}
 if(drawn)log(g,`${h} draws ${drawn} card${drawn===1?'':'s'}.`,context);return drawn;
}
const eagleEyeStart1061='EAGLE_EYE_START_1061',eagleEyeOrder1061='EAGLE_EYE_ORDER_1061';
const eagleEyeMaestroOp1061='EAGLE_EYE_MAESTRO_1061';
const eagleEyePrivateKey1061='eagleEyePrivate1061';
const eagleEyeField1061='eagleEyeOffer1061',eagleEyeReceipts1061='eagleEyeReceipts1061';
const eagleEyeMaestroUsed1061='eagleEyeMaestroUsed1061',eagleEyeEncoreUsed1061='eagleEyeEncoreUsed1061';
function explorationCardScope1061(g,hero){
 const c=g.campaign,t=g.roomAuthority3300;
 return JSON.stringify([c?.instanceId32537,c?.currentQuest,c?.day,c?.questAttempt,g.round,
  t?.startSeqByHero?.[hero]??body(g,hero)?.statusActivation33627?.start]);
}
function currentEagleEye1061(g){
 const offer=g?.[eagleEyeField1061],turn=g?.roomAuthority3300;
 return offer&&g.phase==='Hero Phase'&&(!turn||turn.turnHero==='Rowan')&&offer.scope===explorationCardScope1061(g,'Rowan')?offer:null;
}
function preserveEagleEye1061(current,incoming){
 const same=current&&explorationCardScope1061(current,'Rowan')===explorationCardScope1061(incoming,'Rowan');
 for(const field of [eagleEyeField1061,eagleEyeReceipts1061]){
  if(same&&current[field])incoming[field]=structuredClone(current[field]);
  else delete incoming[field];
 }
 const sameRound=!!current&&current.round===incoming.round&&
  current.campaign?.instanceId32537===incoming.campaign?.instanceId32537&&
  current.campaign?.currentQuest===incoming.campaign?.currentQuest&&current.campaign?.questAttempt===incoming.campaign?.questAttempt;
 for(const [field,ability] of [[eagleEyeMaestroUsed1061,'Maestro Draw'],[eagleEyeEncoreUsed1061,'Encore']]){
  if(sameRound&&current[field]===incoming.round){
   incoming[field]=incoming.round;
   ((incoming.heroAbilityRuntime3362??={}).round??={})['Cassian::'+ability]=incoming.round;
  }else delete incoming[field];
 }
}
function eagleEyeCassianLevel1061(g,hero='Rowan'){
 return alive(g,hero)&&named(conditions(g,hero),'Inspired')&&here(g,key(position(g,hero))).includes('Cassian')?
  Number(g.levels?.Cassian||1):0;
}
function eagleEyeEncoreTargets1061(g){
 if(eagleEyeCassianLevel1061(g)<7||g[eagleEyeEncoreUsed1061]===g.round)return [];
 return here(g,key(position(g,'Rowan'))).filter(hero=>hero!=='Rowan'&&!enemyRules1074().S.offBoard(body(g,hero)));
}
function eagleEyeBenefits1061(g){
 const offer=currentEagleEye1061(g)?.maestro;
 if(!offer)return [];
 const benefits=[];
 if(offer.draw!==false&&eagleEyeCassianLevel1061(g)>=5&&g[eagleEyeMaestroUsed1061]!==g.round&&
    g.heroAbilityRuntime3362?.round?.['Cassian::Maestro Draw']!==g.round)benefits.push({id:'maestro'});
 const recipients=offer.encore?eagleEyeEncoreTargets1061(g):[];
 if(recipients.length)benefits.push({id:'encore',recipients});
 return benefits;
}
function queueEagleEyeMaestro1061(g,token){
 const level=eagleEyeCassianLevel1061(g),round=g.round;
 const draw=level>=5&&g[eagleEyeMaestroUsed1061]!==round&&g.heroAbilityRuntime3362?.round?.['Cassian::Maestro Draw']!==round;
 const encore=eagleEyeEncoreTargets1061(g).length>0;
 if(!draw&&!encore)return false;
 g[eagleEyeField1061]={scope:explorationCardScope1061(g,'Rowan'),maestro:{token,draw,encore}};
 return true;
}
function answerEagleEyeMaestro1061(g,hero,{token,accept,benefit='maestro',recipient},context={}){
 const offer=currentEagleEye1061(g)?.maestro,selected=eagleEyeBenefits1061(g).find(choice=>choice.id===benefit);
 if(hero!=='Cassian'||!offer||offer.token!==token||typeof accept!=='boolean')
  return {error:'Only Cassian can answer the current Eagle Eye follow-up.'};
 if(!selected||(!accept||benefit==='maestro')&&recipient!=null||
    accept&&benefit==='encore'&&!selected.recipients.includes(recipient))
  return {error:'Choose an available Eagle Eye follow-up and an eligible Hero for Encore.'};
 let result;
 if(benefit==='maestro'){
  offer.draw=false;
  result=resolveExplorationCardMaestro1061(g,hero,accept,context);
 }else{
  offer.encore=false;
  if(!accept)result={declined:true};
  else{
   g[eagleEyeEncoreUsed1061]=g.round;
   ((g.heroAbilityRuntime3362??={}).round??={})['Cassian::Encore']=g.round;
   const S=enemyRules1074().S,unit=body(g,recipient),wasPresent=S.has(unit,'Inspired');
   grant(g,recipient,'Inspired',{...context,actor:'Rowan'},hero);
   const inspired=S.recordTemporaryApplication(unit,'Inspired',{wasPresent,source:'Cassian::Encore',
    round:g.round,duration:'Until the end of your next turn.'});
   if(inspired)log(g,`Encore: ${recipient} gains Inspired until the end of their next turn.`,context);
   result={recipient,inspired};
  }
 }
 if(eagleEyeBenefits1061(g).length)return {...result,awaitingMaestro:true};
 delete g[eagleEyeField1061];
 return result;
}
function resolveExplorationCardMaestro1061(g,hero,accept,context){
 if(!accept)return {declined:true};
 const round=g.round;
 g[eagleEyeMaestroUsed1061]=round;
 ((g.heroAbilityRuntime3362??={}).round??={})['Cassian::Maestro Draw']=round;
 return {cardsDrawn:draw(g,hero,1,context)};
}
function eagleEyeTop1061(g){
 return (g.pool||[]).slice(0,3).map(({id,name},index)=>({id,name,index}));
}
function startEagleEye1061(g,hero,cardUid,{token=cardUid,claim}={}){
 const card=body(g,hero)?.hand?.find(row=>row.id==='H005-012'&&row.uid===cardUid&&row.speed==='Action');
 if(hero!=='Rowan'||!alive(g,hero)||g.phase!=='Hero Phase'||currentEagleEye1061(g)||!card||typeof cardUid!=='string'||!cardUid)
  return {error:'Play your exact held Eagle Eye card on Rowan’s turn.'};
 const options=eagleEyeTop1061(g);
 if(options.length){
  g[eagleEyeField1061]={scope:explorationCardScope1061(g,'Rowan'),[eagleEyePrivateKey1061]:{token,hero,claim,options}};
 }else if(queueEagleEyeMaestro1061(g,token))return {awaitingOrder:false,awaitingMaestro:true};
 return {awaitingOrder:options.length>0};
}
function orderEagleEye1061(g,hero,{token,order},context={}){
 const pending=currentEagleEye1061(g)?.[eagleEyePrivateKey1061],top=eagleEyeTop1061(g);
 if(hero!=='Rowan'||!pending||token!==pending.token||JSON.stringify(pending.options)!==JSON.stringify(top))
  return {error:'That Eagle Eye choice or the top Exploration cards changed.'};
 if(!Array.isArray(order)||order.length!==top.length||new Set(order).size!==top.length||
    order.some(index=>!Number.isInteger(index)||index<0||index>=top.length))
  return {error:'Choose a complete new order for the inspected Exploration cards.'};
 const cards=g.pool.slice(0,top.length);
 g.pool.splice(0,cards.length,...order.map(index=>cards[index]));
 delete g[eagleEyeField1061];
 log(g,'Eagle Eye: Rowan returns the inspected cards to the Exploration Deck.',context);
 return queueEagleEyeMaestro1061(g,token)?{ordered:true,awaitingMaestro:true}:{ordered:true};
}
const animalSpeechStart1061='ANIMAL_SPEECH_START_1061',animalSpeechReply1061='ANIMAL_SPEECH_REPLY_1061';
const animalSpeechMaestro1061='ANIMAL_SPEECH_MAESTRO_1061',animalSpeechPrivate1061='animalSpeechPrivate1061';
const animalSpeechField1061='animalSpeechOffer1061',animalSpeechReceipts1061='animalSpeechReceipts1061';
function currentAnimalSpeech1061(g){
 const offer=g?.[animalSpeechField1061],turn=g?.roomAuthority3300;
 return offer&&g.phase==='Hero Phase'&&(!turn||turn.turnHero==='Thorne')&&offer.scope===explorationCardScope1061(g,'Thorne')?offer:null;
}
function preserveAnimalSpeech1061(current,incoming){
 const same=current&&explorationCardScope1061(current,'Thorne')===explorationCardScope1061(incoming,'Thorne');
 for(const field of [animalSpeechField1061,animalSpeechReceipts1061]){
  if(same&&current[field])incoming[field]=structuredClone(current[field]);
  else delete incoming[field];
 }
}
function animalSpeechTop1061(g){
 if(g.fixedExplorationDeck||g.sealedExplorationDeck||g.scriptedExplorationDeck)return [];
 return (g.pool||[]).slice(0,2).map(({id,name},index)=>({id,name,index}));
}
function queueAnimalSpeechMaestro1061(g,token){
 if(eagleEyeCassianLevel1061(g,'Thorne')<5||g[eagleEyeMaestroUsed1061]===g.round||
    g.heroAbilityRuntime3362?.round?.['Cassian::Maestro Draw']===g.round)return false;
 g[animalSpeechField1061]={scope:explorationCardScope1061(g,'Thorne'),maestro:{token}};
 return true;
}
function startAnimalSpeech1061(g,hero,cardUid,{token=cardUid,claim}={}){
 const card=body(g,hero)?.hand?.find(row=>row.id==='H007-011'&&row.uid===cardUid&&row.speed==='Action');
 if(hero!=='Thorne'||!alive(g,hero)||g.phase!=='Hero Phase'||currentAnimalSpeech1061(g)||!card||typeof cardUid!=='string'||!cardUid)
  return {error:'Play your exact held Animal Speech card on Thorne’s turn.'};
 if(g.fixedExplorationDeck||g.sealedExplorationDeck||g.scriptedExplorationDeck)
  return {error:'Animal Speech requires an unsealed, unscripted Exploration Deck.'};
 const options=animalSpeechTop1061(g);
 if(options.length){
  g[animalSpeechField1061]={scope:explorationCardScope1061(g,'Thorne'),[animalSpeechPrivate1061]:{token,hero,claim,options,card}};
 }else if(queueAnimalSpeechMaestro1061(g,token))return {awaitingChoice:false,awaitingMaestro:true};
 return {awaitingChoice:options.length>0};
}
function answerAnimalSpeech1061(g,hero,{token,discardIndex},context={}){
 const pending=currentAnimalSpeech1061(g)?.[animalSpeechPrivate1061],top=animalSpeechTop1061(g);
 if(hero!=='Thorne'||!pending||token!==pending.token||JSON.stringify(pending.options)!==JSON.stringify(top))
  return {error:'The current Animal Speech choice or the top Exploration cards changed.'};
 if(discardIndex!==null&&(!Number.isInteger(discardIndex)||discardIndex<0||discardIndex>=top.length))
  return {error:'Keep the inspected Exploration cards or discard one of them.'};
 const unit=body(g,hero);
 if(!pending.card||unit.hand?.some(card=>card.uid===pending.card.uid)||unit.discard?.some(card=>card.uid===pending.card.uid))
  return {error:'Resolve the paid Animal Speech card once.'};
 if(discardIndex!==null){
  (g.explorationDiscard3304??=[]).push(g.pool.splice(discardIndex,1)[0]);
 }
 (unit.discard??=[]).push(pending.card);
 delete g[animalSpeechField1061];
 log(g,discardIndex===null?'Animal Speech: Thorne keeps the Exploration cards in order.':
  'Animal Speech: Thorne discards one inspected Exploration card.',context);
 const result={discarded:discardIndex!==null};
 return queueAnimalSpeechMaestro1061(g,token)?{...result,awaitingMaestro:true}:result;
}
function answerAnimalSpeechMaestro1061(g,hero,{token,accept},context={}){
 const offer=currentAnimalSpeech1061(g)?.maestro;
 if(hero!=='Cassian'||!offer||offer.token!==token||typeof accept!=='boolean')
  return {error:'Only Cassian can answer the current Maestro draw.'};
 delete g[animalSpeechField1061];
 return resolveExplorationCardMaestro1061(g,hero,accept,context);
}
function arcaneIntellectTargets1061(g){
 const h='Vaelis',tileKey=key(position(g,h)),tile=g.tiles?.[tileKey],S=enemyRules1074().S;
 if(!alive(g,h)||!tile||tile.revealed===false||tile.unrevealed||tile.faceDown)return [];
 return here(g,tileKey).filter(hero=>!S.offBoard(body(g,hero)));
}
const arcaneIntellectCastOp1061='ARCANE_INTELLECT_CAST_1061';
const arcaneIntellectDiscardOp1061='ARCANE_INTELLECT_DISCARD_1061';
const arcaneIntellectMaestroOp1061='ARCANE_INTELLECT_MAESTRO_1061';
const arcaneIntellectReceipts1061='arcaneIntellectReceipts1061';
function physicalArcaneIntellect1061(card){
 return card?.id==='H004-012'&&card.speed==='Action'&&Number(card.cost)===1&&
  typeof card.uid==='string'&&!!card.uid&&!card._free3360&&!/^RUNICECHO-/.test(card.uid);
}
function timeStopArcaneIntellect1061(g,card){
 const offer=g?.runicTimeStopOffer1061;
 if(!physicalArcaneIntellect1061(card)||!offer||offer.round!==g.round||typeof offer.id!=='string')return null;
 const activation=[enemyRules1074().scope(g),g.round,'Vaelis',g.roomAuthority3300?.startSeqByHero?.Vaelis||0].join(':');
 return offer.activation===activation?offer.id:null;
}
function archmageEcho1061(){
 return typeof module==='object'&&module.exports?require('./archmage-spell-echo-1061.js'):globalThis.ascArchmageSpellEcho1061;
}
function ordinaryHostedArcaneIntellect1061(g,card){
 const h='Vaelis',unit=body(g,h),weapon=g?.equipped?.[h]?.Weapon;
 const cassianLevel=eagleEyeCassianLevel1061(g,h);
 const otherMaestroEffects=cassianLevel>=7||weapon==='EQ072'&&arcaneIntellectMaestroReady1061(g);
 const staffEcho=weapon==='EQ067'&&!!g.activeEncounter320?.token&&!archmageEcho1061()?.vaelisIntellect(g,card);
 return physicalArcaneIntellect1061(card)&&
  !!unit&&!otherMaestroEffects&&!staffEcho&&!g.runicTimeStopOffer1061&&
  unit.arcaneConduitFreeCard32612!==card.uid&&weapon!=='EQ076';
}
function scopedArcaneIntellectStaffEcho1061(g,card){
 return ordinaryHostedArcaneIntellect1061(g,card)&&archmageEcho1061()?.vaelisIntellect(g,card);
}
function arcaneIntellectScope1061(g){
 const c=g?.campaign;
 return JSON.stringify([c?.instanceId32537,c?.currentQuest,c?.day,c?.questAttempt,g?.round,
  g?.roomAuthority3300?.startSeqByHero?.Vaelis??enemyRules1074().S.body(g,'Vaelis')?.statusActivation33627?.start]);
}
function currentArcaneIntellect1061(g){
 const offer=g?.arcaneIntellectDiscard1061;
 const turn=g?.roomAuthority3300;
 return offer&&g.phase==='Hero Phase'&&(!turn||turn.turnHero==='Vaelis')&&offer.scope===arcaneIntellectScope1061(g)?offer:null;
}
function arcaneIntellectMaestroReady1061(g){
 const level=eagleEyeCassianLevel1061(g,'Vaelis');
 return level>=5&&level<7&&g[eagleEyeMaestroUsed1061]!==g.round&&
  g.heroAbilityRuntime3362?.round?.['Cassian::Maestro Draw']!==g.round;
}
function currentArcaneIntellectMaestro1061(g){
 const offer=g?.arcaneIntellectMaestro1061,turn=g?.roomAuthority3300;
 return offer&&g.phase==='Hero Phase'&&(!turn||turn.turnHero==='Vaelis')&&offer.scope===arcaneIntellectScope1061(g)?offer:null;
}
function armArcaneIntellectMaestro1061(g,id){
 if(!arcaneIntellectMaestroReady1061(g)||currentArcaneIntellect1061(g)||currentArcaneIntellectMaestro1061(g))return false;
 g.arcaneIntellectMaestro1061={scope:arcaneIntellectScope1061(g),id};
 return true;
}
function answerArcaneIntellectMaestro1061(g,hero,{offerId,accept},context={}){
 if(hero!=='Cassian'||currentArcaneIntellectMaestro1061(g)?.id!==offerId||typeof accept!=='boolean')
  return {error:'Only Cassian can answer the current Arcane Intellect Maestro draw.'};
 delete g.arcaneIntellectMaestro1061;
 if(accept&&!arcaneIntellectMaestroReady1061(g))return {skipped:true};
 return resolveExplorationCardMaestro1061(g,hero,accept,context);
}
function advanceArcaneIntellect1061(g,result,{maestroSource,staffSource}={}){
 if(result.error)return result;
 const discard=currentArcaneIntellect1061(g);
 if(discard){
  if(maestroSource)discard.maestro=true;
  if(staffSource)discard.staffSource=staffSource;
  return result;
 }
 if(maestroSource&&armArcaneIntellectMaestro1061(g,maestroSource)){
  if(staffSource)currentArcaneIntellectMaestro1061(g).staffSource=staffSource;
  return {...result,awaitingMaestro:true};
 }
 if(staffSource){
  const source=body(g,'Vaelis')?.discard?.find(card=>card.uid===staffSource.cardUid);
  if(archmageEcho1061()?.arm(g,'Vaelis',source,staffSource.id))return {...result,awaitingSpellEcho:true};
 }
 return result;
}
function arcaneIntellectChoices1061(g,offer){
 if(!offer)return [];
 const z=zones(g,offer.recipient),hand=z.owner?.[z.hand]||[];
 return hand.filter(card=>typeof card.uid==='string'&&card.uid&&
  (offer.recipient!=='Vaelis'||offer.cardUid!==card.uid)&&hand.filter(copy=>copy.uid===card.uid).length===1);
}
function drawArcaneIntellect1061(g,recipient,cardUid,context={}){
 const actor='Vaelis',tileKey=key(position(g,actor));
 if(g.phase!=='Hero Phase'||currentArcaneIntellect1061(g)||!arcaneIntellectTargets1061(g).includes(recipient)||
    !body(g,actor).hand?.some(card=>card.id==='H004-012'&&card.uid===cardUid))
  return {error:'Choose a living Hero in Vaelis’s Location and the current Arcane Intellect card.'};
 const cardsDrawn=draw(g,recipient,2,context);
 const waived=enemyRules1074().arcaneLocation(g,tileKey);
 if(waived){
  log(g,'Arcane Intellect: Vaelis is in an Arcane Location, so the chosen Hero does not discard.',context);
  return {cardsDrawn,waived};
 }
 const scope=arcaneIntellectScope1061(g),offer={scope,id:context.commandId||cardUid,recipient,cardUid};
 if(arcaneIntellectChoices1061(g,offer).length)g.arcaneIntellectDiscard1061=offer;
 return {cardsDrawn,awaitingDiscard:!!currentArcaneIntellect1061(g)};
}
function discardArcaneIntellect1061(g,recipient,{offerId,discardUid},context={}){
 const offer=currentArcaneIntellect1061(g);
 if(!offer||offer.id!==offerId||offer.recipient!==recipient)
  return {error:'Only the chosen Hero can answer the current Arcane Intellect choice.'};
 const card=arcaneIntellectChoices1061(g,offer).find(held=>held.uid===discardUid);
 if(!card)return {error:'Choose one exact card still in the recipient’s hand.'};
 const z=zones(g,recipient),hand=z.owner[z.hand];
 (z.owner[z.discard]??=[]).push(hand.splice(hand.indexOf(card),1)[0]);
 delete g.arcaneIntellectDiscard1061;
 log(g,`Arcane Intellect: ${recipient} discards ${card.name}.`,context);
 return {discarded:card.uid};
}
const rousingVerseField1061='rousingVerseChoice1061';
const rousingVerseReceipts1061='rousingVerseReceipts1061';
const rousingVerseReplyOp1061='ROUSING_VERSE_REPLY_1061';
function rousingVerseScope1061(g){
 const c=g?.campaign,t=g?.roomAuthority3300;
 return JSON.stringify([c?.instanceId32537,c?.currentQuest,c?.day,c?.questAttempt,g?.round,t?.startSeqByHero?.Cassian]);
}
function rousingVerseTargets1061(g){
 const hero='Cassian',unit=body(g,hero);
 if(!alive(g,hero)||unit.supportInnateRound===g.round)return [];
 return here(g,key(position(g,hero))).filter(who=>who!==hero&&!enemyRules1074().S.offBoard(body(g,who)));
}
function currentRousingVerse1061(g){
 const offer=g?.[rousingVerseField1061],active=g?.roomAuthority3300?g.roomAuthority3300.turnHero:g?.activeHero;
 return g?.phase==='Hero Phase'&&active==='Cassian'&&offer?.scope===rousingVerseScope1061(g)?offer:null;
}
function preserveRousingVerse1061(current,incoming){
 const same=current&&rousingVerseScope1061(current)===rousingVerseScope1061(incoming);
 for(const field of [rousingVerseField1061,rousingVerseReceipts1061]){
  if(same&&current[field])incoming[field]=structuredClone(current[field]);
  else delete incoming[field];
 }
}
function applyRousingVerse1061(g,hero,card,context,gainedFromCard=false){
 if(!hero)return null;
 const actor='Cassian',recipient=body(g,hero),S=enemyRules1074().S,wasPresent=S.has(recipient,'Inspired'),rank=level(g,actor);
 body(g,actor).supportInnateRound=g.round;
 grant(g,hero,'Inspired',context,actor);
 const inspired=S.recordTemporaryApplication(recipient,'Inspired',{wasPresent,source:`Rousing Verse:${card.uid}`,
  round:g.round,duration:'Until the end of your next turn.'});
 if(!inspired)return null;
 log(g,`Rousing Verse: ${hero} gains Inspired until the end of their next turn.`,context);
 if(rank===1||rank===2&&wasPresent&&!gainedFromCard)return null;
 const count=rank===2?1:2,name=rank===2?'Inspiring Presence':'Improved Rousing Verse';
 g[rousingVerseField1061]={id:context.commandId||`${actor}:${g.round}:${card.uid}`,scope:rousingVerseScope1061(g),recipient:hero,stage:'offer',count,name};
 return hero;
}
function replyRousingVerse1061(g,hero,args={},context={}){
 const offer=currentRousingVerse1061(g);
 if(!offer||args.offerId!==offer.id||offer.recipient!==hero||!alive(g,hero))return {error:'Only the affected Hero can answer the current Rousing Verse choice.'};
 const finish=result=>{delete g[rousingVerseField1061];return result};
 if(offer.stage==='offer'){
  if(typeof args.accept!=='boolean'||args.discardUid!=null)return {error:'Choose whether your Hero will draw and discard.'};
  if(!args.accept)return finish({declined:true});
  const amount=draw(g,hero,offer.count,context);
  const z=zones(g,hero);
  if(!z.owner[z.hand].length)return finish({cardsDrawn:0});
  offer.stage='discard';
  return {cardsDrawn:amount,awaitingDiscard:hero};
 }
 const z=zones(g,hero),hand=z.owner[z.hand];
 if(args.accept!=null||typeof args.discardUid!=='string'||!args.discardUid||hand.filter(c=>c.uid===args.discardUid).length!==1)
  return {error:'Choose the exact physical card in your Hero’s hand to discard.'};
 const index=hand.findIndex(c=>c.uid===args.discardUid),card=hand.splice(index,1)[0];
 (z.owner[z.discard]??=[]).push(card);
 log(g,`${offer.name}: ${hero} discards ${card.name}.`,context);
 return finish({discarded:card.uid});
}
const restorationField1061='restorationChoice1061';
const restorationReceipts1061='restorationChoiceReceipts1061';
function isRestorationCard1061(cardId){return cardId==='H003-013'||cardId==='H003-014'||isFixedRestoration1061(cardId)}
const restorationActor1061=cardId=>isRestorationCard1061(cardId)?CARDS[cardId].hero:null;
function restorationScope1061(g,actor='Elara'){
 const c=g?.campaign,t=g?.roomAuthority3300;
 return JSON.stringify([c?.instanceId32537,c?.currentQuest,c?.day,c?.questAttempt,g?.round,t?.startSeqByHero?.[actor]]);
}
function currentRestoration1061(g){
 const draft=g?.[restorationField1061],actor=restorationActor1061(draft?.cardId);
 return actor&&draft.scope===restorationScope1061(g,actor)&&g.phase==='Hero Phase'&&g.roomAuthority3300?.turnHero===actor?draft:null;
}
function restorationOffer1061(g,hero){
 const draft=currentRestoration1061(g);
 if(!draft||draft.recipients[draft.selections.length]!==hero)return null;
 if(isFixedRestoration1061(draft.cardId)){
  if(!fixedRestorationTargets1061(g,draft.cardId).includes(hero))return null;
  return {id:draft.id,cardId:draft.cardId,removeCondition:true,conditions:fixedRestorationConditions1061(g,hero,draft.cardId)};
 }
 if(!alive(g,hero))return null;
 const prayer=draft.cardId==='H003-013';
 return {id:draft.id,cardId:draft.cardId,options:prayer?['heal','cleanse']:['heal','cleanse','inspired'],
  maximum:consecrated(g,draft.tileKey)&&(!prayer||!draft.selections.some(choice=>choice.options.length===2))?2:1};
}
function beginRestoration1061(g,hero,args={},context={}){
 const {cardId,cardUid}=args;
 if(hero!==restorationActor1061(cardId)||g.roomAuthority3300?.turnHero!==hero||
    currentRestoration1061(g)||!context.commandId||typeof cardUid!=='string'||!cardUid.trim()||cardUid.length>200)
  return {error:'Choose the current caster’s turn and an exact held Restoration card.'};
 if(isFixedRestoration1061(cardId)){
  const eligible=who=>fixedRestorationConditions1061(g,who,cardId);
  const all=fixedRestorationTargets1061(g,cardId),selections=all.map(who=>({hero:who,condition:eligible(who)[0]}));
  const plan=fixedRestorationPlan1061(g,hero,{cardId,cardUid,selections});
  if(plan.error)return plan;
  const recipients=all.filter(who=>eligible(who).length>1);
  if(!recipients.length)return playCard(g,hero,{cardId,cardUid,selections},context);
  g[restorationField1061]={id:context.commandId,scope:restorationScope1061(g,hero),cardId,cardUid,
   recipients,selections:[],fixedSelections:selections.filter(selection=>!recipients.includes(selection.hero))};
  return {cardId:args.cardId,awaiting:recipients[0]};
 }
 const prayer=args.cardId==='H003-013',pool=choices(g,hero,args.cardId).heroes;
 const recipients=prayer?args.recipients:pool;
 if(!Array.isArray(recipients)||recipients.some(who=>typeof who!=='string')||!pool.includes(hero))
  return {error:'Choose living Heroes in Elara’s Location.'};
 const plan=preview(g,hero,{cardId:args.cardId,cardUid:args.cardUid,graceHero:args.graceHero,
  selections:recipients.map(who=>({hero:who,options:['heal']}))});
 if(plan.error)return plan;
 g[restorationField1061]={id:context.commandId,scope:restorationScope1061(g),cardId:args.cardId,cardUid:plan.card.uid,
  tileKey:plan.originKey,recipients:[...recipients],selections:[],...(args.graceHero?{graceHero:args.graceHero}:{})};
 return {cardId:args.cardId,awaiting:recipients[0]};
}
function replyRestoration1061(g,hero,args={},context={}){
 const draft=currentRestoration1061(g);
 if(!draft||args.draftId!==draft.id)return {error:'That Restoration choice is no longer current.'};
 const actor=restorationActor1061(draft.cardId);
 if(args.op==='CANCEL_RESTORATION_1061'){
  if(hero!==actor&&draft.recipients[draft.selections.length]!==hero)
   return {error:'Only the caster or current recipient may cancel the unpaid Restoration.'};
  delete g[restorationField1061];
  return {cardId:draft.cardId,cancelled:true};
 }
 const offer=restorationOffer1061(g,hero),opts=args.options;
 if(!offer)return {error:'Only the current recipient may answer this Restoration choice.'};
 if(offer.removeCondition&&opts!=null)return {error:'Choose the Condition to remove. All printed benefits apply.'};
 if(!offer.removeCondition&&(!Array.isArray(opts)||!opts.length||opts.length>offer.maximum||new Set(opts).size!==opts.length||
    opts.some(option=>!offer.options.includes(option))))return {error:'Choose the printed number of different Restoration options.'};
 const conditions=offer.removeCondition?offer.conditions:opts.includes('cleanse')?removable(g,hero):[];
 if((conditions.length&&!conditions.includes(args.condition))||(!conditions.length&&args.condition!=null))
  return {error:'Choose one actual Condition on your Hero to remove.'};
 const selections=[...draft.selections,{hero,...(opts?{options:[...opts]}:{}),...(args.condition==null?{}:{condition:args.condition})}];
 if(selections.length<draft.recipients.length){
  draft.selections=selections;
  return {cardId:draft.cardId,awaiting:draft.recipients[selections.length]};
 }
 delete g[restorationField1061];
 const result=playCard(g,actor,{cardId:draft.cardId,cardUid:draft.cardUid,graceHero:draft.graceHero,selections:[...(draft.fixedSelections||[]),...selections]},
  {...context,actor,commandId:draft.id});
 if(result.error)g[restorationField1061]=draft;
 return result;
}
const masterEngineerChoiceOp1061='ANSWER_MASTER_ENGINEER_1061';
const masterEngineerField1061='masterEngineerConsumables1061';
const masterEngineerReceipts1061='masterEngineerConsumableReceipts1061';
function masterEngineerScope1061(g){
 const c=g?.campaign;
 return JSON.stringify([c?.instanceId32537,c?.currentQuest,c?.day,c?.questAttempt,g?.questTransitionAuthority33626?.epoch]);
}
const masterEngineerMechanics1061=()=>typeof module==='object'&&module.exports?
 require('./mechanics-rules-33621.js'):globalThis.ascMechanicsRules33621;
function currentMasterEngineer1061(g){
 const draft=g?.[masterEngineerField1061],turn=g?.roomAuthority3300;
 return draft&&draft.scope===masterEngineerScope1061(g)&&draft.round===g.round&&g.phase==='Hero Phase'&&
  draft.activation===enemyRules1074().S.activationToken(g,'Mira')&&
  (turn?turn.turnHero==='Mira':g.activeHero==='Mira')&&!g.campaign?.downtime&&!g.campaign?.campaignEnded?draft:null;
}
function masterEngineerItems1061(g,hero,tileKey){
 if(!alive(g,hero)||key(position(g,hero))!==tileKey)return [];
 const M=masterEngineerMechanics1061(),option={masterEngineer:true};
 return (g.inventory?.[hero]||[]).flatMap(row=>{
  const potion=M.healingPotionOptions1082(g,hero,row.key,option);
  const quote=potion.error?M.recoveryLootOptions(g,hero,row.key,option):potion;
  return quote.error||quote.itemId!==row.id?[]:quote.targets.map(targetHero=>({
   itemKey:row.key,targetHero,name:quote.name,recovery:!!potion.error,
  }));
 });
}
function masterEngineerOffer1061(g,hero){
 const draft=currentMasterEngineer1061(g);
 if(!draft?.remaining.includes(hero))return null;
 return {id:draft.id,options:masterEngineerItems1061(g,hero,draft.origin)};
}
function answerMasterEngineer1061(g,hero,args={},context={}){
 const draft=currentMasterEngineer1061(g),offer=masterEngineerOffer1061(g,hero);
 if(!offer||args.offerId!==offer.id)return {error:'Choose your current Master Engineer consumable option.'};
 let consumption=null;
 if(args.decline!==true){
  const item=offer.options.find(row=>row.itemKey===args.itemKey&&row.targetHero===args.targetHero);
  if(!item)return {error:'Choose one eligible owned Consumable and its legal target, or decline.'};
  const M=masterEngineerMechanics1061(),use=item.recovery?M.useRecoveryLoot:M.useHealingPotion1082;
  consumption=use(g,hero,{itemKey:item.itemKey,targetHero:item.targetHero,random:context.random},{masterEngineer:true});
  if(consumption.error)return consumption;
 }
 draft.remaining=draft.remaining.filter(recipient=>recipient!==hero);
 const result={cardId:'H010-019',recipient:hero,declined:!consumption,consumption,pending:draft.remaining.length>0};
 if(result.pending)return result;
 delete g[masterEngineerField1061];
 const mira=body(g,'Mira');
 (mira.discard??=[]).push(draft.card);
 const ascendantWill=enemyRules1074().S.ascendantWillSettle1061(g,draft.will,draft.cost);
 if(ascendantWill?.gained)log(g,'Relic of Ascendance — Ascendant Will: recover 1 Action.',context);
 return {...result,completed:true,...(ascendantWill?{ascendantWill}:{})};
}
function passiveChoices(g,h){return g?.healingPassiveChoices33627?.[h]||[]}
function hasPending(g,h,{includeUndertow=true}={}){
 return h==='Rowan'&&!!currentEagleEye1061(g)||h==='Thorne'&&!!currentAnimalSpeech1061(g)||
  h==='Vaelis'&&!!(currentArcaneIntellect1061(g)||currentArcaneIntellectMaestro1061(g))||
  !!h&&h===restorationActor1061(currentRestoration1061(g)?.cardId)||h==='Mira'&&!!currentMasterEngineer1061(g)||
  h==='Cassian'&&!!currentRousingVerse1061(g)||includeUndertow&&g.undertow1070?.round===g.round&&g.undertow1070.actor===h||
  !!g.healingEntries33627?.[h]||passiveChoices(g,h).length>0||!!(alive(g,h)&&(body(g,h)?.rocketBootsMove1068||
   body(g,h)?.grandInvention1068||body(g,h)?.miraAttack1069||perfectFinaleReceipt(g,h)));
}
function queueChoice(g,actor,spec){
 const r=runtime(g);if(r.round[spec.key]===g.round)return null;
 const queue=(g.healingPassiveChoices33627??={})[actor]??=[];
 if(queue.some(q=>q.key===spec.key&&q.hero===spec.hero&&q.tileKey===spec.tileKey))return null;
 g.healingPassiveSequence33627=Number(g.healingPassiveSequence33627||0)+1;
 const offer={id:`HEAL-CHOICE-${g.healingPassiveSequence33627}`,actor,round:g.round,...spec};queue.push(offer);return offer;
}
function livingArrowAllies(g,actor,tileKey){return here(g,tileKey).filter(h=>h!==actor)}
function healBloomAlly(g,actor,hero,context){
 const recovered=heal(g,hero,2,{...context,actor},actor);
 log(g,`Living Arrow — Bloom: ${hero} recovers ${recovered} Health.`,context);
 return {hero,heal:recovered};
}
function livingArrowBloom(g,actor,tileKey,eventId,context={}){
 const allies=livingArrowAllies(g,actor,tileKey);
 if(!allies.length)return null;
 if(allies.length===1)return healBloomAlly(g,actor,allies[0],context);
 const choice=queueChoice(g,actor,{type:'livingArrowBloom',owner:actor,tileKey,key:'EQ052:Bloom:'+eventId,label:'Living Arrow — Bloom'});
 return choice?{pending:true}:null;
}
const judgmentCardId1061='H003-005',judgmentChoiceType1061='judgmentInspired1061';
function judgmentDrawTarget1061(enemy){
 const world=enemyRules1074();
 const traits=world.C.get(world.enemyId(enemy))?.traits??enemy?.traits??'';
 return String(traits).split(';').some(trait=>trait.trim().toLowerCase()==='undead')||world.S.has(enemy,'Cursed');
}
function judgmentAllies1061(g,tileKey){return here(g,tileKey).filter(hero=>hero!=='Elara')}
function judgmentDraw1061(g,{cardUid,drawEligible},context){
 if(!drawEligible)return 0;
 const unit=body(g,'Elara'),discard=unit.discard;
 // The Attack is still resolving. Its own card is unavailable even if the deck reshuffles.
 const index=discard.findIndex(card=>card.uid===cardUid&&card.id===judgmentCardId1061);
 const card=index<0?null:discard.splice(index,1)[0];
 try{return draw(g,'Elara',1,context)}finally{if(card)unit.discard.splice(index,0,card)}
}
function settleJudgment1061(g,{eventId,cardUid,drawEligible,damage},context={}){
 const hero='Elara',tileKey=key(position(g,hero));
 if(damage>0&&judgmentAllies1061(g,tileKey).length)return queueChoice(g,hero,{
  type:judgmentChoiceType1061,key:judgmentCardId1061+':'+eventId,owner:hero,label:'Judgment of the Faithful',
  cardUid,tileKey,drawEligible,turn:enemyRules1074().S.activationToken(g,hero)
 });
 return judgmentDraw1061(g,{cardUid,drawEligible},context);
}
function resolveChoice(g,actor,args={},context={}){
 const queue=passiveChoices(g,actor),q=queue[0];if(!q||q.id!==args.choiceId||q.actor!==actor||q.round!==g.round)return {error:'Choose the current healing passive owned by this acting Hero.'};
 const done=result=>{queue.shift();return {...result,pendingChoices:queue.length>0,entryPending:!!g.healingEntries33627?.[actor]}};
 if(isDashingAssaultChoice1061(q))return resolveDashingAssault1061(g,actor,q,args,context,done);
 if(q.type===judgmentChoiceType1061){
  const world=enemyRules1074();
  if(actor!=='Elara'||!alive(g,actor)||g.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded||
     (g.roomAuthority3300?.turnHero??g.activeHero)!==actor||q.turn!==world.S.activationToken(g,actor)||
     q.tileKey!==key(position(g,actor))||!body(g,actor)?.discard?.some(card=>card.uid===q.cardUid&&card.id===judgmentCardId1061))
   return {error:'Resolve Judgment of the Faithful after its paid Attack during Elara’s turn.'};
  const allies=judgmentAllies1061(g,q.tileKey);
  if(!allies.length)return done({skipped:true,drawn:judgmentDraw1061(g,q,context)});
  if(!allies.includes(args.targetHero))return {error:'Choose one living allied Hero in Elara’s Location.'};
  const inspired=grant(g,args.targetHero,'Inspired',{...context,actor},actor);
  if(inspired)log(g,`Judgment of the Faithful: ${args.targetHero} gains Inspired.`,context);
  return done({inspired,hero:args.targetHero,drawn:judgmentDraw1061(g,q,context)});
 }
 if(q.type==='repeatingShot1061'){
  if(actor!=='Mira'||!alive(g,actor)||g.phase!=='Hero Phase'||(g.roomAuthority3300?.turnHero??g.activeHero)!==actor)
   return {error:'Finish Repeating Shot during its owner’s turn.'};
  if(args.discardUid===null)return done({declined:true});
  const hand=body(g,actor).hand;
  const candidates=typeof args.discardUid==='string'&&args.discardUid?hand.filter(card=>card.uid===args.discardUid):[];
  if(candidates.length!==1)return {error:'Choose one physical card from Mira’s current hand, or keep your hand.'};
  (body(g,actor).discard??=[]).push(hand.splice(hand.indexOf(candidates[0]),1)[0]);
  draw(g,actor,1);
  return done({discarded:true,cardUid:args.discardUid});
 }
 if(q.type==='moveCardBenefit')return resolveMoveCardBenefit(g,actor,q,args,context,done);
 if(isSecondMoveCardChoice1061(q))return resolveSecondMoveCard1061(g,actor,q,args,context,done);
 if(q.type==='attackMoveCard1061'){
  const world=enemyRules1074(),card=attackMoveCard1061(q.cardId);
  if(card?.hero!==actor||!alive(g,actor)||g.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded||
     q.turn!==world.S.activationToken(g,actor)||q.tileKey!==key(position(g,actor))||
     !body(g,actor)?.discard?.some(row=>row.uid===q.cardUid&&row.id===q.cardId))
   return {error:'Resolve this Move after its paid Attack during the acting Hero’s turn.'};
  if(g.healingEntries33627?.[actor])return {error:'Resolve the current entry before moving.'};
  if(args.tileKey===null)return done({declined:true,cost:0});
  const move=attackMoveCardDestinations1061(g,actor,q.cardId).find(row=>row.key===args.tileKey);
  if(!move)return {error:`${card.name} needs a legal connected Move.`};
  const result=advanceAbilityMove(g,actor,args.tileKey,args,context,card.name,move);
  if(!result.error&&actor==='Lucien')body(g,actor).movedRound=g.round;
  return result.error?result:done(result);
 }
 if(isLyraStrikeMove1061(q)){
  const name=lyraStrikeFollowUp1061(q.cardId||'H002-016')?.name;
  if(!name)return {error:'The paid Lyra strike no longer has an eligible movement choice.'};
  if(actor!=='Lyra'||!alive(g,actor)||g.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded)
   return {error:`Resolve ${name} during Lyra’s active turn.`};
  if(g.healingEntries33627?.[actor])return {error:'Resolve the current entry before moving.'};
  if(args.tileKey===null)return done({declined:true,cost:0});
  const move=lyraStrikeMoves1061(g).find(row=>row.key===args.tileKey);
  if(!move)return {error:`${name} needs a legal connected Move.`};
  const result=advanceAbilityMove(g,actor,args.tileKey,args,context,name,move);
  return result.error?result:done(result);
 }
 const r=runtime(g);if(q.type!=='discard'&&r.round[q.key]===g.round)return done({skipped:true});
 if(q.type==='discard'){
  const z=zones(g,q.hero),o=z.owner,hand=o[z.hand]||[],index=hand.findIndex(c=>String(c.uid||c.id||'')===String(args.discardUid||''));
  if(index<0)return {error:'Choose a card currently in the affected Hero’s hand.'};(o[z.discard]??=[]).push(hand.splice(index,1)[0]);return done({discarded:true,hero:q.hero});
 }
 if(q.type==='livingArrowBloom'){
  const target=String(args.targetHero||''),allies=livingArrowAllies(g,actor,q.tileKey);
  if(!allies.length)return done({skipped:true});
  if(!allies.includes(target))return {error:'Choose a living allied Hero in the attacked Location.'};
  return done(healBloomAlly(g,actor,target,context));
 }
 if(args.accept===false)return done({declined:true});
 if(q.type==='draw'){
  r.round[q.key]=g.round;return done({draw:draw(g,q.hero,1,context),hero:q.hero});
 }
 if(q.type==='cleanseHero'){
  const candidates=harmful(g,q.hero);if(!candidates.length)return done({skipped:true});if(!candidates.includes(args.condition))return {error:'Choose a harmful Condition currently affecting the healed Hero.'};
  r.round[q.key]=g.round;removeCondition(g,q.hero,args.condition,{...context,actor},q.owner);return done({removed:args.condition,hero:q.hero});
 }
 if(q.type==='drawDiscard'){
  r.round[q.key]=g.round;const count=draw(g,q.hero,1,context);if(!count)return done({draw:0});q.type='discard';return {draw:count,hero:q.hero,pendingChoices:true,entryPending:!!g.healingEntries33627?.[actor]};
 }
 const target=String(args.targetHero||'');if(!here(g,q.tileKey).includes(target)||q.owner==='Seraphine'&&target==='Seraphine')return {error:'Choose another living Hero in the passive’s Location.'};
 if(q.type==='guardedHero'){r.round[q.key]=g.round;grant(g,target,'Guarded',{...context,actor},q.owner);return done({guarded:true,hero:target})}
 if(q.type==='totemAid'){
  if(!['heal','draw'].includes(args.mode))return {error:'Ancestor’s Circle grants either 1 Health or 1 card.'};
  r.round[q.key]=g.round;if(args.mode==='heal')return done({hero:target,heal:heal(g,target,1,{...context,actor},q.owner)});return done({hero:target,draw:draw(g,target,1,context)});
 }
 return {error:'Unknown healing passive choice.'};
}
function removeCondition(g,h,name,context={},actor='Elara'){
 if(!name)return;const b=body(g,h),wasHarmful=harmful(g,h).includes(name);b.conditions=conditions(g,h).filter(c=>conditionName(c)!==name);if(name==='Inspired')b.inspired=false;if(name==='Regenerating')delete b.wildGrowthRegenerating33627;
 const r=runtime(g);if(wasHarmful&&actor==='Elara'&&level(g,'Elara')>=7&&r.round['Elara::Beacon of Dawn']!==g.round){r.round['Elara::Beacon of Dawn']=g.round;heal(g,h,1,context,'Elara');queueChoice(g,context.actor||actor,{type:'drawDiscard',owner:'Elara',hero:h,tileKey:key(position(g,h)),key:'Elara::Beacon of Dawn Draw',label:'Beacon of Dawn'})}
}
function grant(g,h,status,context={},actor=h){
 const b=body(g,h);if(status==='Inspired')b.inspired=true;b.conditions??=[];if(named(b.conditions,status))return false;b.conditions.push(status);const S=typeof module==='object'&&module.exports?require('./status-rules-33627.js'):globalThis.ascStatusRules33627;if(S&&!S.eclipseCheck(g,h,status,context.random||Math.random))return false;
 const r=runtime(g),kk=key(position(g,h)),ben=['Guarded','Inspired','Regenerating','Stealth','Hidden'].includes(status),stamp=n=>`Asha::${n}`;
 if(ben&&alive(g,'Asha')&&key(position(g,'Asha'))===kk&&level(g,'Asha')>=3&&r.round[stamp('Ancestral Aid')]!==g.round){r.round[stamp('Ancestral Aid')]=g.round;heal(g,h,1,context,'Asha')}
 if(ben&&alive(g,'Asha')&&Number(g.asc329?.totem?.[kk]||0)>0&&level(g,'Asha')>=7&&r.round[`${stamp('Spirit Chorus')}:${h}`]!==g.round){r.round[`${stamp('Spirit Chorus')}:${h}`]=g.round;r.round[stamp('Spirit Chorus')]=g.round;heal(g,h,1,context,'Asha')}
 if(ben&&alive(g,'Asha')&&Number(g.asc329?.totem?.[kk]||0)>0&&level(g,'Asha')>=9)queueChoice(g,context.actor||actor,{type:'drawDiscard',owner:'Asha',hero:h,tileKey:kk,key:stamp('Spirit Conclave'),label:'Spirit Conclave'});
 if(h==='Seraphine'&&status==='Guarded'&&level(g,h)>=11&&here(g,kk).some(w=>w!==h))queueChoice(g,context.actor||actor,{type:'guardedHero',owner:h,tileKey:kk,key:'Seraphine::Sanctified Vanguard',label:'Sanctified Vanguard'});
 S?.hollowPressure(g,h,status,{random:context.random,log:context.log});
 return true;
}
function heal(g,h,n,context,actor){const status=typeof module==='object'&&module.exports?require('./status-rules-33627.js'):globalThis.ascStatusRules33627;return status.withRecovery(body(g,h),()=>healCore(g,h,n,context,actor))}
const rallyingPresenceField='rallyingPresence1061';
function combatEncounterKey(g,travel){
 const campaign=g?.campaign;
 if(!campaign?.currentQuest)return null;
 const identity=campaign.instanceId32537||campaign.playerScaling32761?.current?.instance||'legacy';
 const attempt=g.roomAuthority3300?['room',g.questTransitionAuthority33626?.epoch??0]:
  [campaign.activeEvent,campaign.currentQuest,campaign.questAttempt??0];
 return JSON.stringify([identity,...attempt,...(travel?['travel',travel]:['quest'])]);
}
function rallyingEncounter(g){
 if(!g?.campaign?.currentQuest)return null;
 const enemies=Object.values(g.tiles||{}).filter(tile=>tile&&tile.revealed!==false&&!tile.unrevealed&&!tile.faceDown)
  .flatMap(tile=>tile.enemies||[]).filter(enemy=>Number(enemy?.hp)>0);
 if(!enemies.length)return null;
 const tokens=[...new Set(enemies.map(enemy=>enemy.encounterToken).filter(token=>typeof token==='string'&&token))];
 const active=g.activeEncounter320?.token;
 const travel=tokens.includes(active)?active:tokens.sort()[0];
 return combatEncounterKey(g,travel);
}
const rallyingPresenceUses=g=>Array.isArray(g?.[rallyingPresenceField]?.uses)?g[rallyingPresenceField].uses:[];
function rallyingPresenceState(g,hero,{turnHero}={}){
 if(!g)return {error:'No Hero is available.'};
 const tileKey=key(position(g,hero)),site=g?.tiles?.[tileKey],unit=body(g,hero);
 const actor=turnHero??(g?.roomAuthority3300?g.roomAuthority3300.turnHero:g?.activeHero);
 const encounter=rallyingEncounter(g);
 if(!alive(g,hero)||g.phase!=='Hero Phase'||actor!==hero||g.passedHeroes32521?.[hero]||
    g.campaign?.downtime||g.campaign?.campaignEnded||!site||site.revealed===false||site.unrevealed||site.faceDown){
  return {error:'Use Rallying Presence during your own living Hero turn.'};
 }
 if(![g.equipped?.[hero]?.Accessory].flat().includes('EQ109'))return {error:'Equip the Crown of Resolve first.'};
 const status=typeof module==='object'&&module.exports?require('./status-rules-33627.js'):globalThis.ascStatusRules33627;
 const actionError=status.actionError(unit);if(actionError)return {error:actionError};
 if(hasPending(g,hero))return {error:'Resolve the current effect before using Rallying Presence.'};
 if(!encounter)return {error:'Rallying Presence needs an active combat Encounter.'};
 if(rallyingPresenceUses(g).some(use=>use.encounter===encounter))return {error:'Rallying Presence was already used this Encounter.',used:true};
 const targets=(g.partyHeroes||[]).filter(ally=>{
  const target=body(g,ally),fate=g.campaign?.heroFates?.[ally]?.status;
  return target&&key(position(g,ally))===tileKey&&Number(target.hp)>=0&&
   !target.lost&&!target.removed&&!['Dead','Lost','Removed'].includes(fate);
 });
 if(!targets.some(ally=>{
  const target=body(g,ally);
  return Number(target.hp)<status.maxHp(g,ally)&&!target.noHealUntilTurnEnd&&target.noHealUntilRound!==g.round;
 }))return {error:'No Hero here can recover Health.'};
 return {encounter,tileKey,targets};
}
function rallyingPresence(g,hero,context={}){
 const plan=rallyingPresenceState(g,hero,context);if(plan.error)return plan;
 const healed=Object.fromEntries(plan.targets.map(target=>[target,heal(g,target,2,context,hero)]));
 const result={...plan,healed,cost:0,patchChanged:true};
 const uses=rallyingPresenceUses(g);
 g[rallyingPresenceField]={uses:[...uses,{encounter:plan.encounter,hero,commandId:context.commandId??null,result}]};
 const details=Object.entries(healed).filter(([,amount])=>amount>0).map(([target,amount])=>`${target} +${amount} Health`);
 const message=`Crown of Resolve — ${hero} uses Rallying Presence${details.length?': '+details.join(', '):' (no Health recovered)'}.`;
 if(context.log)context.log(message);
 else{(g.adventureLog??=[]).unshift(message);if(g.adventureLog.length>250)g.adventureLog.length=250}
 return result;
}
function preserveRallyingPresence(before,after,{freshAttempt=false}={}){
 if(!after)return;
 if(!freshAttempt&&before?.[rallyingPresenceField])after[rallyingPresenceField]=JSON.parse(JSON.stringify(before[rallyingPresenceField]));
 else delete after[rallyingPresenceField];
}
function morningstarTarget(enemy){
 if(!enemy)return false;
 const catalogue=typeof module==='object'&&module.exports?require('./enemy-catalog-v1074.js'):globalThis.ascEnemyCatalog1074;
 const printed=catalogue?.get(enemy.workbookId||enemy.enemyId||enemy.id)||enemy;
 return [printed.type,printed.enemyType,printed.traits].flat(Infinity).some(value=>typeof value==='string'&&
  value.split(/[;,|]/).some(tag=>/^(undead|demons?)$/i.test(tag.trim())));
}
const divineResolveField='divineResolve1061';
const divineResolveUses=g=>Array.isArray(g?.[divineResolveField])?g[divineResolveField]:[];
function divineResolveEncounter(g,enemy){
 // The defeated target determines the group, including the last Enemy in an Encounter.
 const token=enemy?.encounterToken;
 return combatEncounterKey(g,typeof token==='string'&&token);
}
function divineResolve(g,hero,enemy,context={}){
 const c=g?.campaign;
 if(!c?.currentQuest||c.downtime||c.campaignEnded||!enemy||!Number.isFinite(Number(enemy.hp))||Number(enemy.hp)>0||
    !alive(g,hero)||!morningstarTarget(enemy))return 0;
 const hands=g.equipped?.[hero],unit=body(g,hero);
 const status=typeof module==='object'&&module.exports?require('./status-rules-33627.js'):globalThis.ascStatusRules33627;
 if(hands?.Weapon!=='EQ024'&&hands?.Offhand!=='EQ024'||status.has(unit,'Disarmed'))return 0;
 const encounter=context.encounter??divineResolveEncounter(g,enemy),uses=divineResolveUses(g);
 if(!encounter||uses.includes(encounter))return 0;
 const oldKey=enemy.encounterToken||`${c.currentQuest}:${c.day??0}:${c.questAttempt??c.attempt??0}`;
 if(g.partyHeroes.some(h=>body(g,h)?.equipmentLoot33612?.eq024Enc===oldKey))return 0;
 g[divineResolveField]=[...uses,encounter];
 const healed=heal(g,hero,2,context,hero);
 const message=`Blessed Morningstar — Divine Resolve: ${hero} recovered ${healed} Health.`;
 if(context.log)context.log(message);
 else{(g.adventureLog??=[]).unshift(message);if(g.adventureLog.length>250)g.adventureLog.length=250}
 return healed;
}
function preserveDivineResolve(before,after,{freshAttempt=false}={}){
 if(!after)return;
 const uses=divineResolveUses(before);
 if(!freshAttempt&&uses.length)after[divineResolveField]=[...uses];
 else delete after[divineResolveField];
}
function grantSteadfastPrayer1061(g,hero,healer){
 if(healer===hero||!equipped(g,healer,'EQ142'))return false;
 const source=body(g,healer),target=body(g,hero),round=Number(g.round);
 if(!source||!target||!Number.isSafeInteger(round))return false;
 const gear=source.equipmentLoot33612??={};
 if(gear['eq142:round']===round)return false;
 gear['eq142:round']=round;
 (target.equipmentLoot33612??={}).steadfastPrayerRound=round;
 return true;
}
function healCore(g,h,n,context,actor){
 const S=typeof module==='object'&&module.exports?require('./status-rules-33627.js'):globalThis.ascStatusRules33627;
 const b=body(g,h);if(b.noHealUntilTurnEnd||b.noHealUntilRound===g.round||S.wolfPackRecoveryBlocked(g,h))return 0;
 g.campaign??={};
 const mechanics=typeof module==='object'&&module.exports?require('./mechanics-rules-33621.js'):globalThis.ascMechanicsRules33621;
 const stance=g.mechanics33621?.heroes?.[actor];if(equipped(g,actor,'EQ068')&&stance?.stance==='Life'&&stance.stanceEncounter===mechanics?.encounter(g))n+=2;
 const blight=typeof module==='object'&&module.exports?require('./blight-encounter-rules-33624.js'):globalThis.ascBlightEncounterRules33624;
 const max=S.maxHp(g,h),before=Number(b.hp);
 const applyAmount=amount=>{
  const qid=String(g.campaign?.currentQuest||''),questNo=Number(qid.slice(1)),t=g.tiles?.[key(position(g,h))],tags=[t?.name,t?.terrain,t?.type,...(t?.traits||[]),...(t?.keywords||[])].join(' ');
  const rep=g.campaign?.factionReputation3342||{};
  if(questNo>=37&&questNo<=48&&Number(rep.eldergroveCircle||0)>=1){
   const root=(g.campaign.repPerks3360??={quest:{},event:{},downtime:{}});root.quest??={};const q=root.quest[qid]??={};
   if(!q.elderFirstHeal){q.elderFirstHeal=true;amount++}
  }
  if(questNo>=61&&questNo<=72&&Number(rep.firstDawn||0)>=1&&/Solar|Desert/i.test(tags)){
   const root=(g.campaign.repPerks3360??={quest:{},event:{},downtime:{}});root.quest??={};const q=root.quest[qid]??={};
   if(!q.dawnFirstHeal){q.dawnFirstHeal=true;amount++}
  }
  const consecratedRecovery=!context.explicitConsecratedRecovery||t?.consecratedAuthority33627?.active===true&&t.consecratedAuthority33627.cardId==='H003-004';
  if(amount>0&&Number(b.hp)<max&&consecratedRecovery&&consecrated(g,key(position(g,h)))){t.consecratedHealing33627??={};if(t.consecratedHealing33627[h]!==g.round){t.consecratedHealing33627[h]=g.round;amount++}}
  if(amount>0&&Number(b.hp)<max&&alive(g,'Elara')&&level(g,'Elara')>=5&&key(position(g,'Elara'))===key(position(g,h))&&consecrated(g,key(position(g,h))))amount++;
  if(g.activeEncounter320?.healPenalty){
   const s=(g.campaign.parity3360??={quest:{},round:{},miragePaid:{},tempest:{},encounter:{}});s.round??={};
   if(!s.round[`encHeal:${g.activeEncounter320.token}`]){s.round[`encHeal:${g.activeEncounter320.token}`]=true;amount=Math.max(0,amount-1)}
  }
  const status=typeof module==='object'&&module.exports?require('./status-rules-33627.js'):globalThis.ascStatusRules33627;
  const actual=status.recoveryAmount(b,amount,{capacity:max-Number(b.hp),round:g.round,game:g,hero:h,log:context.log}),allowed=blight?blight.reduceHealing(g,h,actual):actual;b.hp=Number(b.hp)+allowed;return allowed;
 };
 const initial=applyAmount(n);
 if(initial>0&&actor!==h&&equipped(g,actor,'EQ065'))applyAmount(2);
 if(initial>0)grantSteadfastPrayer1061(g,h,actor);
 if(Number(b.hp)>before&&h!=='Seraphine'&&alive(g,'Seraphine')&&key(position(g,h))===key(position(g,'Seraphine'))){
  const seraphine=body(g,'Seraphine');
  if(seraphine.oathboundRound!==g.round){
   seraphine.oathboundRound=g.round;
   if(!named(conditions(g,'Seraphine'),'Guarded'))grant(g,'Seraphine','Guarded',context,actor);
   else if(!context.layOnHands1061||level(g,'Seraphine')>=3)heal(g,'Seraphine',1,context,'Seraphine');
  }
 }
 if(Number(b.hp)>before&&actor==='Elara'&&alive(g,'Elara')&&key(position(g,h))===key(position(g,'Elara'))){
  const r=runtime(g),dawn="Elara::Dawn's Embrace";
  if(actor==='Elara'&&h!=='Elara'&&level(g,'Elara')>=2&&r.round['Elara::Blessed Presence']!==g.round){r.round['Elara::Blessed Presence']=g.round;grant(g,h,'Inspired',context,actor)}
  if(h!=='Elara'&&level(g,'Elara')>=4&&(level(g,'Elara')<6||consecrated(g,key(position(g,h))))&&harmful(g,h).length)queueChoice(g,context.actor||actor,{type:'cleanseHero',owner:'Elara',hero:h,tileKey:key(position(g,h)),key:'Elara::Purifying Light',label:'Purifying Light'});
  if(h!=='Elara'&&level(g,'Elara')>=9&&Number(b.hp)>=max&&r.round[dawn]!==g.round){r.round[dawn]=g.round;r.round[`${dawn}:${h}`]=g.round;grant(g,h,'Guarded',context,actor);queueChoice(g,context.actor||actor,{type:'draw',owner:'Elara',hero:h,tileKey:key(position(g,h)),key:`${dawn}:Draw`,label:'Dawn’s Embrace'})}
  if(level(g,'Elara')>=13&&Number(b.hp)<=Math.ceil(max/2)&&r.round['Elara::Mercy Unbound']!==g.round){r.round['Elara::Mercy Unbound']=g.round;draw(g,h,1,context)}
 }
 if(Number(b.hp)>before&&alive(g,'Thorne')&&level(g,'Thorne')>=7&&g.tiles?.[key(position(g,h))]?.vineTerrain32526)queueChoice(g,context.actor||actor,{type:'drawDiscard',owner:'Thorne',hero:h,tileKey:key(position(g,h)),key:'Thorne::Verdant Reach',label:'Verdant Reach'});
 if(before<=0&&Number(b.hp)>0&&['Downed','Lost'].includes(g.campaign?.heroFates?.[h]?.status))g.campaign.heroFates[h]={status:'Active',quest:g.campaign.currentQuest,day:g.campaign.day};
 return Math.max(0,Number(b.hp)-before);
}
function tempestPressureDamage(g,h,context){
 const status=typeof module==='object'&&module.exports?require('./status-rules-33627.js'):globalThis.ascStatusRules33627;
 const damage=status?.directHeroDamage1061?.(g,h,1,{log:message=>log(g,message,context)})??1;
 const unit=body(g,h);unit.hp=Math.max(0,Number(unit.hp)-damage);
 if(unit.hp===0)status?.markHeroDefeated(g,h);
 return damage;
}
function stormgateTempestEntry(g,h,tileKey,context={}){
 const c=g.campaign,t=g.tiles?.[tileKey];
 if(!['Q055','Q056','Q057'].includes(c?.currentQuest)||Number(c.c5Doomtide??2)<6||
    !t||!/Coast|Sea/i.test([t.name,t.terrain,...(t.traits||[])].join(' ')))return;
 const parity=c.parity3360??={quest:{},round:{},miragePaid:{},tempest:{},encounter:{}};
 const tempest=parity.tempest??={},stamp=`tempest:${g.round}:${h}`,lens=`lens:${g.round}`;
 if(tempest[stamp])return;
 tempest[stamp]=true;
 if(!tempest[lens]&&(g.partyQuestItems||[]).some(v=>(typeof v==='string'?v:v?.id)==='LT182')){
  tempest[lens]=true;
  return;
 }
 const die=1+Math.floor((context.random||Math.random)()*6);
 log(g,`Tempest Pressure: ${h} rolls ${die}.`,context);
 if(die<=2&&!named(conditions(g,h),'Guarded'))tempestPressureDamage(g,h,context);
}
function q060TempestEntry(g,h,tileKey,context={}){
 const c=g?.campaign,t=g?.tiles?.[tileKey],round=Number(g?.round),track=Number(c?.c5Doomtide);
 if(c?.currentQuest!=='Q060'||c.activeEvent!=='WE020'||c.downtime||c.campaignEnded||
    ![6,7].includes(track)||!Number.isInteger(round)||round<1||!alive(g,h)||key(position(g,h))!==tileKey||
    !t||t.revealed===false||t.unrevealed||t.faceDown||!['Coast','Sea'].includes(t.terrain))return null;
 const scope=JSON.stringify([c.instanceId32537,c.day,c.questAttempt]);
 const stamp=`q060:${scope}:${round}:`,heroStamp=stamp+'hero:'+h,lensStamp=stamp+'lens';
 const parity=c.parity3360??={quest:{},round:{},miragePaid:{},tempest:{},encounter:{}};
 const tempest=parity.tempest??={};
 if(tempest[heroStamp])return null;
 tempest[heroStamp]=true;
 if(!tempest[lensStamp]&&(g.partyQuestItems||[]).some(v=>(typeof v==='string'?v:v?.id)==='LT182')){
  tempest[lensStamp]=true;
  log(g,'Beacon Lens suppresses the Tempest Pressure roll.',context);
  return {round,suppressed:true,damage:0};
 }
 const die=1+Math.floor((context.random||Math.random)()*6);
 log(g,`Tempest Pressure: ${h} rolls ${die}.`,context);
 const damage=die<=2&&!named(conditions(g,h),'Guarded')?tempestPressureDamage(g,h,context):0;
 if(damage)log(g,`Tempest Pressure: ${h} suffers ${damage} Damage.`,context);
 return {round,die,damage};
}
const worldrootAwakeningOp='PLACE_WORLDROOT_AWAKENING_1061';
const worldrootAwakeningUsed='Thorne::Worldroot Awakening';
function worldrootScope(g){
 const c=g?.campaign;
 return JSON.stringify([c?.instanceId32537,c?.currentQuest,c?.day,c?.questAttempt,g?.questTransitionAuthority33626?.epoch]);
}
function worldrootAwakeningReceipt(g){
 const receipt=g?.worldrootAwakening1061;
 return receipt&&receipt.scope===worldrootScope(g)?receipt:null;
}
function usedLegacyWorldrootAwakening(g){
 return g?.heroAbilityRuntime3362?.quest?.[worldrootAwakeningUsed]===true||
  Object.values(g?.tiles||{}).some(tile=>tile?.worldroot3362===true);
}
function placeWorldrootAwakening(g,hero,{tileKey,commandId,turnHero,passed,pending}={}){
 const status=enemyRules1074().S,unit=body(g,hero);
 if(hero!=='Thorne'||turnHero!==hero||passed||g?.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded||
    !alive(g,hero)||status.offBoard(unit))return {error:'Use Worldroot Awakening during Thorne’s own living Hero turn.'};
 if(level(g,hero)<12)return {error:'Thorne needs Level 12 to use Worldroot Awakening.'};
 if(pending)return {error:'Resolve the current effect before using Worldroot Awakening.'};
 const blocked=status.actionError(unit);if(blocked)return {error:blocked};
 if(worldrootAwakeningReceipt(g)||usedLegacyWorldrootAwakening(g))
  return {error:'Worldroot Awakening was already used this Quest.'};
 const standingAt=key(position(g,hero)),tile=g.tiles?.[standingAt];
 if(tileKey!==standingAt||!tile?.id||tile.revealed===false||tile.unrevealed||tile.faceDown)
  return {error:'Worldroot Awakening must be placed in Thorne’s current revealed Location.'};
 if(!Number.isFinite(unit.actions)||unit.actions-Number(unit.attackOnlyActions||0)<1)
  return {error:'Worldroot Awakening requires 1 general Action.'};
 unit.actions--;
 runtime(g).quest[worldrootAwakeningUsed]=true;
 tile.worldroot3362=true;
 tile.vineTerrain32526=true;
 const worldroot={hero,tileKey,tileId:tile.id,round:g.round,scope:worldrootScope(g),commandId};
 g.worldrootAwakening1061=worldroot;
 log(g,`Worldroot Awakening: ${tile.name||tile.id} becomes a Worldroot for this Quest.`,{});
 return {cost:1,worldroot,patchChanged:true};
}
function preserveWorldrootAwakening(before,next,{freshAttempt=false}={}){
 const sameQuest=!freshAttempt&&worldrootScope(before)===worldrootScope(next);
 const receipt=sameQuest&&worldrootAwakeningReceipt(before);
 const legacyUsed=sameQuest&&!receipt&&usedLegacyWorldrootAwakening(before);
 if(receipt)next.worldrootAwakening1061={...receipt};
 else delete next.worldrootAwakening1061;
 if(receipt||legacyUsed)runtime(next).quest[worldrootAwakeningUsed]=true;
 else if(next.heroAbilityRuntime3362?.quest)delete next.heroAbilityRuntime3362.quest[worldrootAwakeningUsed];
 for(const [tileKey,tile] of Object.entries(next.tiles||{})){
  if(!tile)continue;
  const old=legacyUsed&&before.tiles?.[tileKey];
  const marked=receipt?receipt.tileKey===tileKey&&receipt.tileId===tile.id:
   old?.worldroot3362===true&&old.id===tile.id;
  if(marked){tile.worldroot3362=true;tile.vineTerrain32526=true}
  else delete tile.worldroot3362;
 }
}
function cardMoveFogChoice1061(g,h,tile){
 return tile?.id==='L043'&&tile.hiddenMovementByHero33627?.[h]!==g.round&&
  tile.lastHiddenMovementStamp!==`${g.round}:${h}`;
}
function entryPassives(g,moved,tileKey,args={},context={},actor=moved[0]){
 const t=g.tiles[tileKey],r=runtime(g),result=[];
 for(const h of moved){
  const b=body(g,h),opts=args.entryChoices?.[h]||{};b.difficultPrepared=false;b.movedTurn=true;
  const e=b.equipmentLoot33612??={};if(e.moveRound!==g.round){e.moveRound=g.round;e.moveCount=0}e.moveCount=Number(e.moveCount||0)+1;
  const auto=g.equipmentAutoHit33613??={lastRound:g.round,encounterUsed:{},roundUsed:{},movedRound:{},lastEmber:{}};(auto.movedRound??={})[h]=g.round;
  prayerOfShelter(g,h,tileKey,context);
  if(cardMoveFogChoice1061(g,h,t)){
   (t.hiddenMovementByHero33627??={})[h]=g.round;t.lastHiddenMovementStamp=`${g.round}:${h}`;
   if(opts.fog==='Hidden')grant(g,h,'Hidden',context,actor);else{b.locationArmorBuff=Number(b.locationArmorBuff||0)+1;b.locationArmorBuffExpiresRound=g.round+1}
  }
  if(h==='Kael'||h==='Lucien'){
   r.counters[`${h}::movesTurn`]=Number(r.counters[`${h}::movesTurn`]||0)+1;
   if(h==='Lucien'){const max=level(g,h)>=4?2:1,count=Number(r.counters['Lucien::Tempo']||0);if(count<max){r.counters['Lucien::Tempo']=count+1;b.nextAttackBonus=Number(b.nextAttackBonus||0)+1}}
  }
  if(alive(g,'Thorne')&&key(position(g,'Thorne'))===tileKey&&opts.wildGrowth===true&&r.round['Thorne::Wild Growth']!==g.round){r.round['Thorne::Wild Growth']=g.round;const refresh=!!b.wildGrowthRegenerating33627,added=grant(g,h,'Regenerating',context,'Thorne');if(added||refresh)b.wildGrowthRegenerating33627={appliedToken:b.statusActivation33627?.start||null,owner:'Thorne'}}
  if(h==='Thorne'&&actor==='Thorne'&&alive(g,'Thorne')&&(t.vineTerrain32526||t.worldroot3362)&&level(g,'Thorne')>=6){const stamp=`${g.round}:${h}:${Number(r.counters['turn:'+h]||0)}`;if(r.turn[`${h}::Living Wilds Draw`]!==stamp){r.turn[`${h}::Living Wilds Draw`]=stamp;draw(g,h,1,context)}}
  if(alive(g,'Thorne')&&t.worldroot3362&&!r.quest[`${h}::Worldroot Entry`]){
   r.quest[`${h}::Worldroot Entry`]=true;
   heal(g,h,2,context,'Thorne');
  }
  if(alive(g,'Asha')&&Number(g.asc329?.totem?.[tileKey]||0)>0&&level(g,'Asha')>=5&&r.round[`Asha::Spirit Passage:${h}`]!==g.round){r.round[`Asha::Spirit Passage:${h}`]=g.round;draw(g,h,1,context)}
  if(alive(g,'Asha')&&Number(g.asc329?.totem?.[tileKey]||0)>0&&level(g,'Asha')>=11)queueChoice(g,actor,{type:'totemAid',owner:'Asha',tileKey,key:"Asha::Ancestor's Circle",label:'Ancestor’s Circle'});
  if(level(g,h)>=13&&['Rowan','Thorne'].includes(h)){
   g.campaign??={};const lr=g.campaign.levelRuntime3360??={quest:g.campaign.currentQuest,hero:{},groupDamage:{},round:0,roundStart:{}};lr.hero??={};const hs=lr.hero[h]??={used:{},round:{},buff:{},turnStart:null};hs.round??={};hs.buff??={};
   if(h==='Rowan'&&hs.round.trailblazer!==g.round&&Object.values(t.edges||{}).some(Boolean)&&neighbors(g,h).length<4){hs.round.trailblazer=g.round;hs.buff.trailblazer=1}
   if(h==='Thorne'&&lr.nature?.[tileKey]){lr.natureHealed??={};if(!lr.natureHealed[`${h}:${tileKey}`]){lr.natureHealed[`${h}:${tileKey}`]=true;heal(g,h,1,context,actor)}}
  }
  stormgateTempestEntry(g,h,tileKey,context);
  q060TempestEntry(g,h,tileKey,context);
  result.push(h);
 }
 return result;
}
function makeEntryReceipt(g,h,tileKey,context={}){
 const t=g.tiles[tileKey];if(!alive(g,h)){if(g.healingPassiveChoices33627)delete g.healingPassiveChoices33627[h];return null}if(t.visited||(t.enemies||[]).some(e=>e.hp>0))return null;
 g.healingEntrySequence33627=Number(g.healingEntrySequence33627||0)+1;
 const receipt={id:context.commandId||`ENTRY-${g.healingEntrySequence33627}`,actor:h,tileKey,round:g.round};(g.healingEntries33627??={})[h]=receipt;return {...receipt};
}
function completeEntry(g,h,args={},context={}){
 const receipt=g.healingEntries33627?.[h];if(!receipt)return {completed:false};
 if(receipt.actor!==h||receipt.round!==g.round||receipt.tileKey!==args.tileKey||args.entryId&&args.entryId!==receipt.id||key(position(g,h))!==receipt.tileKey)return {error:'The entry receipt does not match this Hero and Location.'};
 const t=g.tiles[receipt.tileKey],blocked=(t.enemies||[]).some(e=>e.hp>0),emptyDeck=!(g.encDeck||[]).length&&!(g.encDiscard||[]).length;
 if(!context.authoritativeFirstVisit&&!t.visited&&!blocked&&t.enc&&!emptyDeck)return {error:'Resolve this Location’s First Visit before completing the card entry.'};
 if(!t.enc&&!blocked)t.visited=true;delete g.healingEntries33627[h];return {completed:true,entryId:receipt.id};
}
function expireOnHeroStart(g,h,options={}){
 const b=body(g,h),token=String(options.token||'');if(!b||!token||b.statusActivation33627?.start===token)return {expired:0,duplicate:true};
 delete b.freeConsumable32526;
 let count=0;if(h==='Mira'){for(const p of constructs(g)){const buff=p.engineerBonus33628;if(buff&&String(buff.token||'')!==token){p.maxHp=Math.max(1,Number(p.maxHp)-buff.amount);p.hp=Math.min(Number(p.hp),p.maxHp);p.damageBonus33628=Math.max(0,Number(p.damageBonus33628||0)-buff.amount);delete p.engineerBonus33628;count++}}reconcile(g)}
 for(const t of Object.values(g.tiles||{}))if(t.consecratedBy===h&&t.consecratedAuthority33627?.createdToken!==token){
  delete t.consecratedUntilRound;delete t.consecratedBy;if(t.consecratedAuthority33627)t.consecratedAuthority33627={...t.consecratedAuthority33627,active:false,expiredToken:token};count++;
 }
 return {expired:count};
}
function rocketToken(g,h){return String(body(g,h)?.statusActivation33627?.start||'round:'+g.round)}
function takeRocketBootsBonus(g,h){const b=body(g,h);if(h!=='Mira'||!b?.rocketBootsBonus1068)return 0;const bonus=b.rocketBootsBonus1068;delete b.rocketBootsBonus1068;return bonus.token===rocketToken(g,h)?1:0}
function miraMovementHop(g,h,tileKey,args,context,cardId='H010-016'){
 moveHero1074(g,h,tileKey,context,{caveInMove:caveInMovementCard(cardId)});
 log(g,`${CARDS[cardId].name}: Mira moves to ${g.tiles[tileKey].name}.`,context);
 entryPassives(g,[h],tileKey,args,context,h);
 return makeEntryReceipt(g,h,tileKey,context);
}
function continueRocketBoots(g,h,args={},context={}){
 const b=body(g,h),move=b?.rocketBootsMove1068;if(h!=='Mira'||!alive(g,h)||g.phase!=='Hero Phase'||g.campaign?.downtime||!move||args.moveId!==move.id||move.token!==rocketToken(g,h))return {error:'No current Rocket Boots movement is available.'};
 if(g.healingEntries33627?.[h]||passiveChoices(g,h).length)return {error:'Resolve the first Location before choosing the second.'};
 const tileKey=args.tileKey??null;
 if(tileKey!==null){
  if(typeof tileKey!=='string'||!choices(g,h,'H010-016').locations.some(location=>location.key===tileKey))
   return {error:'Choose a connected revealed Location.'};
  const error=moveError(g,h);if(error)return {error};
  const cost=enemyRules1074()?.moveCost(g,h,tileKey,{free:true,caveInMove:true});
  if(cost&&!cost.allowed)return {error:cost.error};
  if(cost&&Number(b.actions||0)-Number(b.attackOnlyActions||0)<cost.cost)
   return {error:'Rocket Boots needs '+cost.cost+' additional Action for this Move.'};
 }
 context={...context,actor:h,enemyEntries1074:[]};delete b.rocketBootsMove1068;const entryReceipt=tileKey!==null?miraMovementHop(g,h,tileKey,args,context):null;
 return {cardId:'H010-016',cost:0,stopped:tileKey===null,moved:tileKey===null?[]:[h],tileKey,entryReceipt,enemyEntries1074:context.enemyEntries1074,pendingChoices:passiveChoices(g,h).length>0};
}
const perfectFinaleKey=g=>String(g.campaign?.currentQuest||'quest')+':H015-020';
const perfectFinaleScope=g=>JSON.stringify([g.campaign?.instanceId32537??null,g.campaign?.currentQuest??null,g.campaign?.questAttempt??null]);
function perfectFinaleUsed(g){return g.asc329?.used?.[perfectFinaleKey(g)]===true}
function perfectFinaleReceipt(g,h){
 const receipt=h==='Lucien'&&g?body(g,h)?.perfectFinale1061:null;
 return receipt&&receipt.scope===perfectFinaleScope(g)&&receipt.round===g.round&&receipt.token===rocketToken(g,h)?receipt:null;
}
function perfectFinaleMoves(g,h,cardCost=0,{damagedEnemyId,freeAbilityMove=false,ordinaryMove=false,arrowsMove=true,
 caveInMove=false,partnerClearsRubble=false,ignoreEngagement=false,ignoreDifficulty=false,allowSureFooting=true}={}){
 const footwork=typeof damagedEnemyId==='string';
 if(!alive(g,h)||moveError(g,h,footwork||ignoreEngagement))return [];
 const W=enemyRules1074(),b=body(g,h),from=key(position(g,h)),origin=g.tiles?.[from];
 const mechanics=typeof module==='object'&&module.exports?require('./mechanics-rules-33621.js'):globalThis.ascMechanicsRules33621;
 if(!origin||b.partyMoveBlocked1058?.round===g.round||freeAbilityMove&&mechanics.freeMoveAllowed(g,h)===false||
    ordinaryMove&&W.S.movementError(b))return [];
 if(footwork&&(origin.enemies||[]).some(en=>Number(en.hp)>0&&finaleEnemyId(g,en)!==damagedEnemyId))return [];
 const FV=typeof module==='object'&&module.exports?require('./first-visit-rules-v1061.js'):globalThis.ascFirstVisit1061;
 if(origin.id==='L029'&&FV?.gateNeeded?.(origin))return [];
 const M=typeof module==='object'&&module.exports?require('./merchant-terrain-rules-33627.js'):globalThis.ascMerchantTerrainRules33627;
 const E=typeof module==='object'&&module.exports?require('./encounter-effects-v1070.js'):globalThis.ascEncounterEffects1070;
 const edges=new Set(W.edges(g,from).filter(edge=>!edge.blocked&&!edge.fractured).map(edge=>edge.key));
 const difficult=!ignoreDifficulty&&(caveInMove||partnerClearsRubble?M.separateDifficultDeparture(origin):
  origin.id==='L038'||(origin.traits||[]).includes('Difficult Terrain'))&&!b.difficultPrepared;
 const sureFooting=difficult&&allowSureFooting&&M.terrainFree(g,h,origin,false);
 const available=Number(b.actions||0)-Number(b.attackOnlyActions||0)-cardCost;
 const moveAction=freeAbilityMove||ordinaryMove;
 return neighbors(g,h).flatMap(row=>{
  if(!edges.has(row.key)||row.t.faceDown||ordinaryMove&&!W.openRevealedConnection(g,from,row.key))return [];
  const enemy=W.moveCost(g,h,row.key,{free:footwork||freeAbilityMove,moveAction,arrowsMove,caveInMove}),hazards=E.tax(g,from,row.key);
  const terrainCost=Number(difficult&&!sureFooting),cost=enemy.cost+hazards.cost+terrainCost;
  const moveActions=1+terrainCost+Number(enemy.caveInDeparture?.cost||0);
  if(moveAction&&W.S.heavyMoveError(g,h,moveActions))return [];
  return enemy.allowed&&available>=cost?[{...row,cost,sureFooting,hazards:hazards.tokens,...(enemy.arrows?{arrows:enemy.arrows}:{}),
   ...(enemy.caveInDeparture?{caveInDeparture:enemy.caveInDeparture}:{}),...(moveAction?{moveActions}:{})}]:[];
 });
}
function ordinaryFreeMoves1061(g,h,{caveInMove=false}={}){
 return perfectFinaleMoves(g,h,0,{freeAbilityMove:true,ordinaryMove:true,caveInMove});
}
function shieldEscortOptions1061(g,h,args){
 const payment=supportCardPayment(g,h,args);
 if(payment.error)return payment;
 const {z,index,cost}=payment,hand=z.owner[z.hand],card=hand[index],W=enemyRules1074();
 const from=key(position(g,h)),tile=g.tiles?.[from];
 if(card.speed!=='Action'||Number(card.cost)!==1||!card.uid||hand.filter(held=>held.uid===card.uid).length!==1)
  return {error:'Choose the exact Shield Escort card in Aldric’s hand.'};
 if(!tile||tile.revealed===false||tile.unrevealed||tile.faceDown||W.S.offBoard(body(g,h)))
  return {error:'Shield Escort requires Aldric on a revealed Location.'};
 const moving={freeAbilityMove:true,ordinaryMove:true};
 const locations=typeof module==='object'&&module.exports?require('./location-quest-rules-33627.js'):globalThis.ascLocationQuestRules33627;
 const ownMoves=perfectFinaleMoves(g,h,cost,{...moving,caveInMove:true}).filter(move=>!locations.q027RelayConnectionBlocked(g,from,move.key));
 const allies=here(g,from).filter(ally=>ally!==h&&!W.S.offBoard(body(g,ally)));
 const options=allies.flatMap(ally=>{
  const otherMoves=perfectFinaleMoves(g,ally,0,{...moving,arrowsMove:false,partnerClearsRubble:true});
  const destinations=ownMoves.flatMap(move=>{
   const other=otherMoves.find(row=>row.key===move.key);
   return other?[{key:move.key,t:move.t,moves:[move,other]}]:[];
  });
  return destinations.length?[{ally,destinations}]:[];
 });
 return {card,z,index,cost,from,options};
}
function shieldEscortPlan1061(g,h,args){
 const plan=shieldEscortOptions1061(g,h,args);
 if(plan.error)return plan;
 const tile=plan.options.find(row=>row.ally===args.allyHero)?.destinations.find(row=>row.key===args.tileKey);
 if(!tile)return {error:'Choose one living allied Hero in Aldric’s Location and a legal connected destination for both Heroes.'};
 const moved=[h,args.allyHero];
 if(tile.t.id==='L043'&&moved.some(ally=>tile.t.hiddenMovementByHero33627?.[ally]!==g.round&&
    !['Hidden','Armor'].includes(args.entryChoices?.[ally]?.fog)))return {error:'Choose the Foggy Meadow entry effect for both moving Heroes.'};
 return {...plan,tile,moved};
}
function playShieldEscort1061(g,h,args,context){
 const plan=shieldEscortPlan1061(g,h,args);
 if(plan.error)return plan;
 const {card,z,index,cost,from,tile,moved}=plan,W=enemyRules1074();
 const [x,y]=tile.key.split(',').map(Number),unit=body(g,h);
 unit.actions-=cost;unit.nextCardDiscount=0;
 z.owner[z.hand].splice(index,1);(z.owner[z.discard]??=[]).push(card);
 moved.forEach((who,step)=>payGrantedMove1061(g,who,from,tile.moves[step]));
 for(const who of moved)Object.assign(position(g,who),{x,y});
 W.recordShieldEscortTempo1061(g,args.allyHero,card.uid,from,tile.key);
 g.shieldEscort=true;g.shieldEscortHero=args.allyHero;
 moved.forEach((who,step)=>{
  const move=tile.moves[step];
  W.heroMoved(g,who,from,{arrowsMove:move.arrows,caveInDeparture:move.caveInDeparture});
 });
 entryPassives(g,moved,tile.key,args,context,h);
 log(g,`Shield Escort: Aldric and ${args.allyHero} move together to ${tile.t.name}.`,context);
 const entryReceipt=makeEntryReceipt(g,h,tile.key,context);
 if(entryReceipt){entryReceipt.firstVisit1063=true;g.healingEntries33627[h].firstVisit1063=true;}
 return {cardId:card.id,cardUid:card.uid,cost:cost+tile.moves[0].cost,moved,tileKey:tile.key,entryReceipt,
  enemyEntries1074:moved.map(hero=>({hero,fromKey:from,toKey:tile.key})),pendingChoices:passiveChoices(g,h).length>0};
}
const battlefieldSupport1071=()=>typeof module==='object'&&module.exports?require('./battlefield-support-v1071.js'):globalThis.ascBattlefieldSupport1071;
function graveMarchServants(g){
 const origin=key(position(g,'Mordren'));
 if(!Number(g.asc329?.bone?.[origin]))return [];
 return battlefieldSupport1071().pieces(g).filter(piece=>piece.locationKey===origin&&Number(piece.hp)>0);
}
function moveCardPayment1061(g,h,spec,cardUid){
 const unit=body(g,h),base=enemyRules1074().S.innerFocusActionCost1061(g,h,spec.cost-Math.max(0,Number(unit?.nextCardDiscount)||0));
 if(!spec.arcane)return {cost:base};
 const W=enemyRules1074(),weapon=g.equipped?.[h]?.Weapon;
 const apprentice=typeof module==='object'&&module.exports?require('./apprentice-staff-1061.js'):globalThis.ascApprenticeStaff1061;
 const staff=apprentice?.discount(g,h);
 const archmage=W.S.wearWeapon(g,h,'EQ067')&&unit?.archmageStaffRound32612!==g.round;
 const token=g.activeEncounter320?.token;
 const wand=weapon==='EQ074'&&W.S.wearWeapon(g,h,weapon)&&token&&unit?.wandTimeEncounter32612!==token&&
  g.enemyRules1074?.runicWandCasts1061?.[h]?.encounter!==token&&W.all(g).some(({en})=>en.encounterToken===token)?token:null;
 const conduit=cardUid!=null&&unit?.arcaneConduitFreeCard32612===cardUid;
 return {cost:wand||conduit?0:Math.max(0,base-Number(!!staff||archmage)),staff,archmage,wand,conduit};
}
function lungingStrikeRubblePlan1061(g,h,{cardUid,tileKey,enemyId}={}){
 const name='Lunging Strike',unit=body(g,h),turn=g.roomAuthority3300,W=enemyRules1074();
 if(h!=='Lucien'||!alive(g,h)||g.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded||
    (turn?turn.resolving||turn.turnHero!==h||turn.passed?.[h]:g.activeHero!==h)||g.passedHeroes32521?.[h]||hasPending(g,h))
  return {error:`Play ${name} during Lucien’s Hero turn without an unresolved action.`};
 const hand=unit.hand||[],copies=typeof cardUid==='string'&&cardUid?hand.filter(card=>card.uid===cardUid):[];
 const card=copies.length===1&&copies[0];
 if(card?.id!=='H015-002'||card.cost!==1||card.speed!=='Action'||card.category!=='Attack')
  return {error:`Choose the actual ${name} card in your hand.`};
 const vanguardError=W.S.vanguardFreeMoveError1061(g,h,card.id);
 if(vanguardError)return {error:vanguardError};
 if(W.wargHunterAttackBlocked(g,h))return {error:W.wargHunterSlowReload};
 const from=key(position(g,h)),origin=g.tiles?.[from],moveError1061=moveError(g,h);
 if(moveError1061||unit.partyMoveBlocked1058?.round===g.round)return {error:moveError1061||'Your movement has ended for this turn.'};
 const locations=typeof module==='object'&&module.exports?require('./location-quest-rules-33627.js'):globalThis.ascLocationQuestRules33627;
 if(origin?.rubbleSearch!==true||typeof tileKey!=='string'||!W.openRevealedConnection(g,from,tileKey))
  return {error:`${name} needs an open connected revealed Location out of the Cave-In.`};
 if(locations?.q027RelayConnectionBlocked(g,from,tileKey))return {error:'Clear the Relay Vault obstruction or use the Deepdelver Survey Map.'};
 const enemies=g.tiles[tileKey].enemies||[],targets=typeof enemyId==='string'&&enemyId?enemies.filter(en=>
  Number(en.hp)>0&&!W.S.isConcealed(en)&&(turn?en.roomEnemyId3301:en.enemyUid1074||en.roomEnemyId3301)===enemyId):[];
 if(targets.length!==1)return {error:`Choose one visible Enemy in ${name}’s destination.`};
 const move=W.moveCost(g,h,tileKey,{free:true,moveAction:true,caveInMove:true});
 if(!move.allowed||!move.caveInDeparture)return {error:move.error||'This Cave-In departure has changed.'};
 const terrain=typeof module==='object'&&module.exports?require('./merchant-terrain-rules-33627.js'):globalThis.ascMerchantTerrainRules33627;
 const difficult=terrain.separateDifficultDeparture(origin)&&!unit.difficultPrepared;
 const terrainWaiver=difficult&&terrain.terrainFree(g,h,origin,false);
 const terrainCost=Number(difficult&&!terrainWaiver),totalCost=card.cost+move.cost+terrainCost;
 const moveActions=1+terrainCost+move.caveInDeparture.cost;
 const heavy=W.S.heavyMoveError(g,h,moveActions);
 if(heavy)return {error:heavy};
 if(Number(unit.actions||0)-Number(unit.attackOnlyActions||0)<totalCost)
  return {error:`${name} needs ${totalCost} general Actions including this Cave-In departure.`};
 return {card,tileKey,enemyId,from,move,terrainCost,terrainWaiver,totalCost,moveActions};
}
function enterLungingStrikeRubble1061(g,h,plan,{fog,log:write,commandId}={}){
 const {from,tileKey,move}=plan,W=enemyRules1074(),unit=body(g,h),dest=g.tiles[tileKey];
 const fogEntry=dest.id==='L043'&&dest.hiddenMovementByHero33627?.[h]!==g.round&&
  dest.lastHiddenMovementStamp!==`${g.round}:${h}`;
 if(fogEntry?!['Hidden','Armor'].includes(fog):fog!==undefined)
  return {error:'Choose the current Foggy Meadow entry benefit.'};
 const terrain=typeof module==='object'&&module.exports?require('./merchant-terrain-rules-33627.js'):globalThis.ascMerchantTerrainRules33627;
 const tower=typeof module==='object'&&module.exports?require('./tower-shield-1061.js'):globalThis.ascTowerShield1061;
 if(plan.terrainWaiver)terrain.terrainFree(g,h,g.tiles[from]);
 unit.actions-=plan.totalCost;
 unit.difficultPrepared=false;
 tower?.record(g,h);
 W.S.recordMoveActions(g,h,plan.moveActions);
 const [x,y]=tileKey.split(',').map(Number);
 Object.assign(position(g,h),{x,y});
 W.heroMoved(g,h,from,{arrowsMove:move.arrows,caveInDeparture:move.caveInDeparture,vanguardMove:true,log:write});
 if(fogEntry&&alive(g,h)){
  (dest.hiddenMovementByHero33627??={})[h]=g.round;
  dest.lastHiddenMovementStamp=`${g.round}:${h}`;
  if(fog==='Hidden')grant(g,h,'Hidden',{log:write},h);
  else{
   unit.locationArmorBuff=Number(unit.locationArmorBuff||0)+1;
   unit.locationArmorBuffExpiresRound=g.round+1;
  }
 }
 unit.movedRound=g.round;
 unit.movedTurn=true;
 if(unit.tempoRound!==g.round){unit.tempoRound=g.round;unit.nextAttackBonus=Number(unit.nextAttackBonus||0)+1;}
 log(g,`Lunging Strike: ${h} enters ${dest.name}.`,{log:write});
 const target=W.find(g,plan.enemyId,false);
 const legal=alive(g,h)&&target?.key===tileKey&&!W.S.isConcealed(target.en)?target:null;
 const entryReceipt=makeEntryReceipt(g,h,tileKey,{commandId});
 return {from,tileKey,target:legal,entryReceipt};
}
function moveCardDestinations(g,h,id,cardUid){
 const spec=isMoveCard(id)&&MOVE_CARDS[id];
 if(!spec||spec.hero!==h)return [];
 const moves=moveCardRoute1061(g,h,spec,moveCardPayment1061(g,h,spec,cardUid).cost);
 return spec.attackOnEntry?moves.filter(row=>dashingAssaultAttackTargets1061(g,h,row.key).length):moves;
}
function moveCardRoute1061(g,h,spec,cost){
 const ordinaryMove=!!(spec.servant||spec.ordinaryMove),ignoreEngagement=spec.ignoreEngagement===true;
 const from=key(position(g,h)),unit=body(g,h);
 const marshTurn=spec.stealthOnEmptyEnd&&g.tiles?.[from]?.id==='L038'?
  String(unit?.statusActivation33627?.start||enemyRules1074().S.activationToken(g,h)):null;
 const ignoreDifficulty=spec.ignoreDifficulty===true&&(!marshTurn||unit?.firstVisitTerrainIgnore1063!==marshTurn);
 const options={freeAbilityMove:!ordinaryMove,ordinaryMove,ignoreEngagement,caveInMove:true,ignoreDifficulty};
 const moves=perfectFinaleMoves(g,h,cost,options);
 if(!ignoreEngagement&&h!=='Kael'&&!spec.endElsewhere&&!spec.warpath&&!spec.attackOnEntry&&!spec.stealthOnEmptyEnd)return moves;
 const locations=typeof module==='object'&&module.exports?require('./location-quest-rules-33627.js'):globalThis.ascLocationQuestRules33627;
 const legal=moves.filter(move=>!locations.q027RelayConnectionBlocked(g,from,move.key));
 if(!marshTurn||!ignoreDifficulty||unit.difficultPrepared)return legal;
 const paid=perfectFinaleMoves(g,h,cost,{...options,ignoreDifficulty:false,allowSureFooting:false})
  .filter(move=>legal.some(option=>option.key===move.key));
 return [
  ...legal.map(move=>({...move,wallRunnerTerrain1061:'ignore',marshTerrainIgnore1063:marshTurn})),
  ...paid.map(move=>({...move,wallRunnerTerrain1061:'pay'})),
 ];
}
function selectedMoveCardDestination1061(moves,args){
 return moves.find(move=>move.key===args.tileKey&&
  (args.wallRunnerTerrain1061===undefined||move.wallRunnerTerrain1061===args.wallRunnerTerrain1061));
}
function moveCardBenefitPlan(g,h,args){
 const spec=MOVE_CARDS[args.cardId],turn=g.roomAuthority3300,z=zones(g,h);
 if(spec.hero!==h||!alive(g,h)||g.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded||
    (turn?turn.resolving||turn.turnHero!==h||turn.passed?.[h]:g.activeHero!==h)||g.passedHeroes32521?.[h]||hasPending(g,h))
  return {error:`Play ${spec.name} during its owner’s turn without an unresolved action.`};
 const hand=z.owner[z.hand]||[],owned=typeof args.cardUid==='string'&&args.cardUid.length<=200?
  hand.filter(card=>card.uid===args.cardUid):[];
 const card=owned.length===1&&owned[0];
 const index=card?.id===args.cardId?hand.indexOf(card):-1;
 if(index<0||(spec.servant||spec.ordinaryMove||spec.secondStep||h==='Kael')&&(card.speed!=='Action'||Number(card.cost)!==spec.cost)||
    spec.attackOnEntry&&card.category!=='Attack')
  return {error:`Choose the actual ${spec.name} card in your hand.`};
 const payment=moveCardPayment1061(g,h,spec,card.uid);
 const move=selectedMoveCardDestination1061(moveCardDestinations(g,h,args.cardId,card.uid),args);
 if(!move)return {error:'Choose a legal connected revealed Location and pay its full movement costs.'};
 if(spec.ignoreEngagement||spec.secondStep||spec.warpath||spec.attackOnEntry||h==='Kael'){
  const fog=args.entryChoices?.[h]?.fog;
  if(cardMoveFogChoice1061(g,h,move.t)?!['Hidden','Armor'].includes(fog):fog!==undefined)
   return {error:'Choose the current Foggy Meadow entry benefit before moving.'};
 }
 const chosen=spec.servant&&args.pieceId!=null;
 const followers=chosen?graveMarchServants(g).filter(piece=>piece.id===args.pieceId):[];
 if(chosen&&followers.length!==1)return {error:'Choose one living Bone Servant from Mordren’s current Location.'};
 return {spec,index,z,payment,move,follower:followers[0]};
}
function playMoveCardBenefit(g,h,args,context){
 const plan=moveCardBenefitPlan(g,h,args);if(plan.error)return plan;
 const {spec,index,z,payment,move,follower}=plan,b=body(g,h),card=z.owner[z.hand][index];
 const {cost:cardCost,staff,archmage,wand,conduit}=payment;
 const from=follower?.locationKey,start=spec.endElsewhere||spec.attackOnEntry?key(position(g,h)):undefined;
 const movedServant=follower&&battlefieldSupport1071().move(g,from,move.key,follower.id);
 if(follower&&!movedServant)return {error:'The chosen Bone Servant is no longer in Mordren’s Location.'};
 b.actions-=cardCost;b.nextCardDiscount=0;z.owner[z.hand].splice(index,1);
 const S=enemyRules1074().S;
 S.takeInnerFocus1061(g,h);S.recordKaelCard1061(g,h);
 if(staff)b.apprenticeStaffUsedEncounter32611=staff;
 if(archmage)b.archmageStaffRound32612=g.round;
 if(wand)b.wandTimeEncounter32612=wand;
 if(conduit)delete b.arcaneConduitFreeCard32612;
 if(!spec.benefit&&!spec.drawAtTotem)(z.owner[z.discard]??=[]).push(card);
 const moved=perfectFinaleHop(g,h,null,move,args,{...context,actor:h},{ability:spec.name});
 if(spec.ignoreEngagement||spec.secondStep||spec.warpath)b.movedRound=g.round;
 if(spec.warpath&&alive(g,h)&&(g.tiles[move.key].enemies||[]).some(enemy=>Number(enemy.hp)>0)){
  const prior=warpathReceipt1061(g,h);
  g[warpathField1061]={scope:battleRoarScope1061(g),cardUids:[...new Set([...(prior?.cardUids||[]),card.uid])]};
 }
 if(spec.wallRunAttack&&alive(g,h))S.armWallRunAttack1061(g,h,card.uid);
 if(spec.attackOnEntry&&alive(g,h))queueChoice(g,h,{type:dashingAssaultAttack1061,owner:h,label:spec.name,key:`${card.id}:${card.uid}`,
  cardUid:card.uid,tileKey:move.key,start,turn:S.activationToken(g,h)});
 if(spec.secondStep&&alive(g,h)&&(spec.stealthOnEmptyEnd||secondMoveCardRoute1061(g,h,spec,start).length))
  queueChoice(g,h,{type:spec.secondStep,owner:h,label:spec.name,key:`${card.id}:${card.uid}`,
   cardUid:card.uid,tileKey:move.key,turn:S.activationToken(g,h),...(start?{start}:{})});
 if((spec.servant||spec.drawAtTotem||spec.ignoreEngagement||spec.secondStep||spec.entryMarker||h==='Kael')&&moved.entryReceipt){
  // Keep the paid entry across a reconnect at zero Actions.
  g.healingEntries33627[h].firstVisit1063=true;
  moved.entryReceipt.firstVisit1063=true;
  markCardMoveEntry1061(g,h,spec,moved.entryReceipt,card.uid);
 }
 let drawn=0;
 const totemDraw=spec.drawAtTotem&&alive(g,h)&&Number(g.asc329?.totem?.[move.key]||0)>0;
 if(alive(g,h)&&(spec.benefit||totemDraw&&moved.entryReceipt)){
  queueChoice(g,h,{type:'moveCardBenefit',owner:h,tileKey:move.key,key:`${card.id}:${card.uid}`,label:spec.name,card});
 }else if(spec.benefit||spec.drawAtTotem){
  if(totemDraw)drawn=draw(g,h,1,context);
  (z.owner[z.discard]??=[]).push(card);
 }
 if(movedServant)log(g,`Grave March: a Bone Servant accompanies Mordren with ${movedServant.hp} Health.`,context);
 return {...moved,cardId:card.id,cardUid:card.uid,cost:cardCost+move.cost,pendingChoices:passiveChoices(g,h).length>0,
  ...(spec.drawAtTotem?{drawn}:{}),
  ...(movedServant?{servant:{id:movedServant.id,from,to:move.key,hp:movedServant.hp}}:{})};
}
function markCardMoveEntry1061(g,h,spec,receipt,uid){
 if(!spec.entryMarker)return;
 receipt[spec.entryMarker]=uid;
 g.healingEntries33627[h][spec.entryMarker]=uid;
}
function moveCardSettlementPending1061(g,h){
 if(g?.phase!=='Hero Phase'||!alive(g,h))return false;
 const current=key(position(g,h)),entry=g.healingEntries33627?.[h],q=passiveChoices(g,h)[0];
 const currentEntry=entry?.actor===h&&entry.round===g.round&&entry.tileKey===current;
 const currentChoice=q?.actor===h&&q.round===g.round&&q.tileKey===current&&q.turn===enemyRules1074().S.activationToken(g,h);
 const z=zones(g,h);
 return (z.owner[z.discard]||[]).some(card=>{
  const spec=MOVE_CARDS[card?.id];
  if(spec?.hero!==h||!spec.entryMarker)return false;
  return currentEntry&&entry[spec.entryMarker]===card.uid||currentChoice&&q.cardUid===card.uid&&
   (q.type===spec.secondStep||spec.attackOnEntry&&isDashingAssaultChoice1061(q));
 });
}
function isDashingAssaultChoice1061(q){return q?.type===dashingAssaultAttack1061||q?.type===dashingAssaultReturn1061}
function dashingAssaultAttackTargets1061(g,h,tileKey){
 const W=enemyRules1074(),A=heroAttackRules(),unit=body(g,h);
 if(!unit||W.S.actionError(unit)||W.wargHunterAttackBlocked(g,h)||A.crossbowUnloaded(g,h)||A.arcaneBallistaExhausted(g,h))return [];
 return W.all(g).filter(({en,key})=>key===tileKey&&Number(en.hp)>0&&!W.S.isConcealed(en));
}
function dashingAssaultReturnMoves1061(g,h,q){
 const W=enemyRules1074(),from=key(position(g,h));
 const locations=typeof module==='object'&&module.exports?require('./location-quest-rules-33627.js'):globalThis.ascLocationQuestRules33627;
 return ordinaryFreeMoves1061(g,h,{caveInMove:true}).filter(row=>row.key===q.start&&
  W.openRevealedConnection(g,from,row.key)&&!locations.q027RelayConnectionBlocked(g,from,row.key));
}
function resolveDashingAssault1061(g,h,q,args,context,done){
 const W=enemyRules1074(),S=W.S,A=heroAttackRules(),unit=body(g,h),turn=g.roomAuthority3300;
 const card=(unit?.discard||[]).find(held=>held.id===dashingAssaultCard1061&&held.uid===q.cardUid);
 if(h!=='Lucien'||!alive(g,h)||g.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded||
    (turn?turn.resolving||turn.turnHero!==h||turn.passed?.[h]:g.activeHero!==h)||g.passedHeroes32521?.[h]||
    q.turn!==S.activationToken(g,h)||q.tileKey!==key(position(g,h))||!g.tiles?.[q.start]||!card||g.healingEntries33627?.[h])
  return {error:'Finish Dashing Assault at Lucien’s entered Location during his Hero turn.'};
 if(q.type===dashingAssaultReturn1061){
  if(args.tileKey===null)return done({declined:true,cost:0});
  const move=dashingAssaultReturnMoves1061(g,h,q).find(row=>row.key===args.tileKey);
  if(!move)return {error:'Dashing Assault may only return to its original Location by a legal Move.'};
  const result=advanceAbilityMove(g,h,move.key,args,context,'Dashing Assault',move);
  if(result.error)return result;
  if(result.entryReceipt){
   result.entryReceipt.firstVisit1063=true;g.healingEntries33627[h].firstVisit1063=true;
   markCardMoveEntry1061(g,h,MOVE_CARDS[dashingAssaultCard1061],result.entryReceipt,card.uid);
  }
  return done(result);
 }
 const targets=dashingAssaultAttackTargets1061(g,h,q.tileKey);
 if(args.targetId===null&&!targets.length)return done({skipped:true});
 const identity=en=>String(en.roomEnemyId3301||W.uid(g,en));
 const selected=targets.find(row=>identity(row.en)===args.targetId);
 if(!selected)return {error:'Choose one legal visible Enemy in the Location Lucien entered.'};
 const equipped=g.equipped?.[h]?.Weapon,weaponId=equipped&&S.wearWeapon(g,h,equipped)&&!S.has(unit,'Disarmed')?equipped:null;
 const ballista=weaponId&&A.arcaneBallistaCopy(g,h),ranged=!ballista&&/ranged|long range/i.test(A.equipment[weaponId]?.range||'');
 const eventId=context.commandId||q.id;
 const attack={attackerId:h,attackerKind:'hero',isAttack:true,weaponAttack:!!weaponId,ranged,melee:!ranged,
  equipmentCard1061:card.id,equipmentCardUid1061:card.uid,weaponId,eventId,
  damageType:ballista?'Force':A.basicDamageType(g,h),...(ballista?{arcaneBallista1061:{copy:ballista}}:{})};
 const redirect=W.A.redirectTarget(W.context(g,selected.en,{attack,preview:true}),attack).redirectUid;
 const guard=redirect&&W.find(g,redirect,false),actual=guard&&guard.key===q.tileKey&&!S.isConcealed(guard.en)?guard:selected;
 const enemy=actual.en,enemyId=identity(enemy),hpBefore=Number(enemy.hp);
 const exposed=S.has(enemy,'Exposed'),shadow=exposed&&g.shadowSignal;
 const value=A.resolve(g,h,{key:q.tileKey},{enemy}).attackValue+3;
 const marked=Number(S.has(enemy,'Marked')&&Number(enemy.markedUntilRound||0)>=g.round);
 const etching=weaponId&&A.etchedWeaponAttack?.(g,h,{tileKey:q.tileKey,card});
 if(etching)attack.etchedWeapon1061=etching;
 const damage=value-W.enemyAttackPenalty(g,enemy,attack)-W.effectiveEnemyArmor(g,enemy,attack)+Number(exposed)+Number(!!shadow)+marked;
 const result=W.damageEnemyFromAttack(g,enemy,damage,1,attack,context);
 if(result.error)return {error:result.error};
 const mechanics=typeof module==='object'&&module.exports?require('./mechanics-rules-33621.js'):globalThis.ascMechanicsRules33621;
 mechanics.markAttack(g,h);
 if(exposed){S.remove(enemy,'Exposed');delete enemy.exposedExpiresRound}
 if(unit.openingDraw){if(unit.movedTurn)draw(g,h,1,context);unit.openingDraw=false}
 if(result.defeated){
  if(context.credit)context.credit(enemy);
  else if(context.kill)context.kill(h,enemy,'Dashing Assault');
  else if(!enemy._killOwner32521&&!enemy.noXp1074&&!enemy.noLoot1074){
   enemy._killOwner32521=enemy._heroKillCredited32519=h;
   (g.heroKills3259??={})[h]=Number(g.heroKills3259?.[h]||0)+1;
  }
  const current=W.find(g,enemy);if(current)current.t.enemies=current.t.enemies.filter(en=>en!==enemy);
  if(shadow&&!g.shadowSignalDefeatDrawUsed){g.shadowSignalDefeatDrawUsed=true;draw(g,h,1,context)}
 }
 const hit={enemyId,hpBefore,hpAfter:Number(enemy.hp),tileBefore:q.tileKey,tileAfter:W.find(g,enemy)?.key||q.tileKey,removed:!!result.defeated};
 const outcome={dashingAssaultAttack:true,enemyChanged1074:true,enemyDamage:[hit],damage:result.damage};
 log(g,`Dashing Assault: ${h} deals ${result.damage} damage to ${enemy.name}.`,context);
 if(!alive(g,h)||!dashingAssaultReturnMoves1061(g,h,q).length)return done(outcome);
 q.type=dashingAssaultReturn1061;
 return {...outcome,pendingChoices:true};
}
function secondMoveCardRoute1061(g,h,spec,start){
 return moveCardRoute1061(g,h,spec,0).filter(move=>move.key!==start);
}
function activeSecondMoveCard1061(g,h,q){
 const id=secondMoveCardIds1061[q?.type],spec=MOVE_CARDS[id],S=enemyRules1074().S;
 const z=zones(g,h);
 if(spec?.hero!==h||g.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded||
    (g.roomAuthority3300?.turnHero??g.activeHero)!==h||g.healingEntries33627?.[h]||
    q.turn!==S.activationToken(g,h)||q.tileKey!==key(position(g,h))||
    spec.endElsewhere&&!g.tiles?.[q.start]||
    !z.owner?.[z.discard]?.some(card=>card.uid===q.cardUid&&card.id===id))return null;
 return spec;
}
function secondMoveCardDestinations1061(g,h,q){
 const spec=activeSecondMoveCard1061(g,h,q);
 return spec&&!q.completeAfterEntry?secondMoveCardRoute1061(g,h,spec,q.start):[];
}
function resolveSecondMoveCard1061(g,h,q,args,context,done){
 const spec=MOVE_CARDS[secondMoveCardIds1061[q.type]];
 if(g.healingEntries33627?.[h])return {error:`Resolve the current Location before continuing ${spec.name}.`};
 if(args.tileKey===null){
  if(!spec.stealthOnEmptyEnd)return done({declined:true,cost:0});
  if(!activeSecondMoveCard1061(g,h,q)||!alive(g,h)||g.passedHeroes32521?.[h])
   return {error:'Finish Wall Runner during Lyra’s active turn at her current Location.'};
  const tile=g.tiles[q.tileKey];
  const stealth=!!tile&&!(tile.enemies||[]).some(enemy=>Number(enemy.hp)>0)&&grant(g,h,'Stealth',context);
  return done({declined:!q.completeAfterEntry,cost:0,stealth});
 }
 const move=selectedMoveCardDestination1061(secondMoveCardDestinations1061(g,h,q),args);
 if(!move)return {error:`Choose a legal connected revealed Location for ${spec.name}.`};
 const result=advanceAbilityMove(g,h,move.key,args,context,spec.name,move);
 if(result.error)return result;
 if(result.entryReceipt){
  result.entryReceipt.firstVisit1063=true;
  g.healingEntries33627[h].firstVisit1063=true;
  markCardMoveEntry1061(g,h,spec,result.entryReceipt,q.cardUid);
 }
 body(g,h).movedRound=g.round;
 if(spec.stealthOnEmptyEnd&&alive(g,h)){
  // Finish only after the second entry and its First Visit effects are settled.
  q.tileKey=move.key;q.completeAfterEntry=true;
  return {...result,pendingChoices:true};
 }
 return done(result);
}
function resolveMoveCardBenefit(g,h,q,args,context,done){
 const spec=MOVE_CARDS[q.card?.id],turn=g.roomAuthority3300;
 if(!(spec?.benefit||spec?.drawAtTotem)||spec.hero!==h||!alive(g,h)||g.phase!=='Hero Phase'||g.campaign?.downtime||
    (turn?turn.resolving||turn.turnHero!==h||turn.passed?.[h]:g.activeHero!==h)||g.passedHeroes32521?.[h]||
    g.healingEntries33627?.[h])return {error:'Finish moving before choosing this card’s benefit.'};
 if(args.accept===false||args.mode!=='draw'&&(!spec.benefit||args.mode!==spec.benefit))return {error:`Choose one ${spec.name} benefit.`};
 const result={cardId:q.card.id,cardUid:q.card.uid,benefit:args.mode};
 if(args.mode==='draw')result.drawn=!spec.drawAtTotem||Number(g.asc329?.totem?.[q.tileKey]||0)>0?draw(g,h,1,context):0;
 if(args.mode==='armor')enemyRules1074().S.recordTacticalAdvance1061(g,q.card.uid,q.id);
 if(args.mode==='stealth')result.stealth=grant(g,h,'Stealth',context);
 const z=zones(g,h);(z.owner[z.discard]??=[]).push(q.card);
 return done(result);
}
function finaleEnemyId(g,en){return String(en.roomEnemyId3301||enemyRules1074().uid(g,en))}
const perfectFinaleAttackFrame=id=>'perfect-finale:'+id;
function perfectFinaleTargets(g,h){
 const receipt=perfectFinaleReceipt(g,h),tileKey=key(position(g,h)),t=g.tiles?.[tileKey];
 if(!t||!alive(g,h)||!receipt||receipt.attacked.length>=3||receipt.entered!==tileKey||
    enemyRules1074().wargHunterAttackBlocked(g,h,perfectFinaleAttackFrame(receipt.id)))return [];
 const S=typeof module==='object'&&module.exports?require('./status-rules-33627.js'):globalThis.ascStatusRules33627;
 const identity=en=>finaleEnemyId(g,en);
 return (t.enemies||[]).flatMap(en=>Number(en.hp)>0&&!S.isConcealed(en)&&!receipt.attacked.includes(identity(en))&&!receipt.redirected?.includes(identity(en))?[{en,t,tileKey,id:identity(en)}]:[]);
}
function payGrantedMove1061(g,h,fromKey,move){
 const W=enemyRules1074(),b=body(g,h);
 const M=typeof module==='object'&&module.exports?require('./merchant-terrain-rules-33627.js'):globalThis.ascMerchantTerrainRules33627;
 if(move.sureFooting)M.terrainFree(g,h,g.tiles[fromKey]);
 if(move.marshTerrainIgnore1063)b.firstVisitTerrainIgnore1063=move.marshTerrainIgnore1063;
 if(move.moveActions){
  const tower=typeof module==='object'&&module.exports?require('./tower-shield-1061.js'):globalThis.ascTowerShield1061;
  tower.record(g,h);
  W.S.recordMoveActions(g,h,move.moveActions);
  b.difficultPrepared=false;
 }
 b.actions-=move.cost;
 for(const token of move.hazards.filter(piece=>piece.kind==='flood-exit')){
  const hazard=g.encounterHazards1070[token.receipt];
  hazard.tokens=hazard.tokens.filter(piece=>piece.id!==token.id);
  if(!hazard.tokens.length)hazard.cleared=true;
 }
}
function perfectFinaleHop(g,h,receipt,move,args,context,{footwork=false,ability}={}){
 const W=enemyRules1074(),fromKey=key(position(g,h)),tileKey=move.key,[x,y]=tileKey.split(',').map(Number);
 payGrantedMove1061(g,h,fromKey,move);
 Object.assign(position(g,h),{x,y});
 W.heroMoved(g,h,fromKey,{arrowsMove:move.arrows,caveInDeparture:move.caveInDeparture});
 if(!footwork&&receipt){receipt.steps++;receipt.entered=tileKey}
 log(g,(ability||(footwork?'Fancy Footwork':'Perfect Finale'))+': '+h+' moves to '+g.tiles[tileKey].name+'.',context);
 entryPassives(g,[h],tileKey,args,context,h);
 return {moved:[h],tileKey,entryReceipt:makeEntryReceipt(g,h,tileKey,context),
  enemyEntries1074:[{hero:h,fromKey,toKey:tileKey}],pendingChoices:passiveChoices(g,h).length>0};
}
function abilityMoves(g,h){return perfectFinaleMoves(g,h,0,{freeAbilityMove:true})}
const LYRA_STRIKE_FOLLOW_UP={
 'H002-005':{name:'Shadow Ambush',requiresStealth:true,moveAfterDefeat:true},
 'H002-016':{name:'Hit and Run',regainStealth:true},
 'H002-020':{name:'Death from the Shadows',requiresStealth:true,moveAfterDefeat:true,regainStealth:true},
};
const ATTACK_MOVE_CARDS_1061={
 'H015-006':{hero:'Lucien',name:'Passing Strike',bonus:1},
 'H008-002':{hero:'Cassian',name:'Rapier Flourish',bonus:0,unengaged:true},
};
function attackMoveCard1061(cardId){return Object.hasOwn(ATTACK_MOVE_CARDS_1061,cardId)?ATTACK_MOVE_CARDS_1061[cardId]:null}
function attackMoveCardDestinations1061(g,hero,cardId){
 const card=attackMoveCard1061(cardId),world=enemyRules1074();
 if(!card||card.hero!==hero||world.S.vanguardFreeMoveError1061(g,hero,cardId))return [];
 const origin=g.tiles?.[key(position(g,hero))];
 if(card.unengaged&&origin?.enemies?.some(enemy=>Number(enemy.hp)>0))return [];
 return ordinaryFreeMoves1061(g,hero,{caveInMove:true});
}
function offerAttackMoveCard1061(g,hero,cardId,cardUid,eventId){
 const card=attackMoveCard1061(cardId),turn=enemyRules1074().S.activationToken(g,hero);
 if(card?.hero!==hero||!cardUid||!eventId||g.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded||
    !body(g,hero)?.discard?.some(row=>row.uid===cardUid&&row.id===cardId)||!attackMoveCardDestinations1061(g,hero,cardId).length)return null;
 return queueChoice(g,hero,{type:'attackMoveCard1061',owner:hero,key:cardId+':'+eventId,cardUid,turn,
  tileKey:key(position(g,hero)),label:card.name,cardId});
}
function lyraStrikeFollowUp1061(cardId){return Object.hasOwn(LYRA_STRIKE_FOLLOW_UP,cardId)?LYRA_STRIKE_FOLLOW_UP[cardId]:null}
function isLyraStrikeMove1061(choice){return choice?.type==='hitAndRunMove'||choice?.type==='lyraStrikeMove'}
function lyraStrikeMoves1061(g){
 const hero='Lyra',world=enemyRules1074(),origin=key(position(g,hero));
 return perfectFinaleMoves(g,hero,0,{freeAbilityMove:true,caveInMove:true})
  .filter(move=>world.openRevealedConnection(g,origin,move.key));
}
function offerLyraStrikeMove1061(g,cardId,eventId,defeated,context={}){
 const hero='Lyra',unit=body(g,hero),followUp=lyraStrikeFollowUp1061(cardId);
 if(!followUp||!alive(g,hero)||followUp.moveAfterDefeat&&!defeated)return null;
 if(defeated&&followUp.regainStealth){
  grant(g,hero,'Stealth',context);
  unit.stealth=enemyRules1074().S.has(unit,'Stealth');
 }
 if(!lyraStrikeMoves1061(g).length)return null;
 return queueChoice(g,hero,{type:cardId==='H002-016'?'hitAndRunMove':'lyraStrikeMove',owner:hero,
  key:cardId+':'+eventId,label:followUp.name,cardId});
}
function advanceAbilityMove(g,h,tileKey,args,context,ability,move=abilityMoves(g,h).find(row=>
 row.key===tileKey&&row.t.revealed!==false&&!row.t.unrevealed&&!row.t.faceDown)){
 if(!move)return {error:ability+' needs a legal connected Move.'};
 if(move.t.id==='L043'&&move.t.hiddenMovementByHero33627?.[h]!==g.round&&!['Hidden','Armor'].includes(args.entryChoices?.[h]?.fog))
  return {error:'Choose the Foggy Meadow entry effect before moving.'};
 return {...perfectFinaleHop(g,h,null,move,args,context,{ability}),cost:move.cost};
}
function stormBladesMoves(g,h){return perfectFinaleMoves(g,h,0,{freeAbilityMove:true,caveInMove:true})}
function stormBladesAdvance(g,h,tileKey,context={}){
 const move=stormBladesMoves(g,h).find(row=>row.key===tileKey);
 if(!move)return {error:'Storm of Blades needs a legal connected Move.'};
 return {...perfectFinaleHop(g,h,null,move,{},context,{ability:'Storm of Blades'}),cost:move.cost};
}
const fancyFootworkKey='Lucien::Fancy Footwork';
function perfectFinaleFootworkMoves(g,h,offer=perfectFinaleReceipt(g,h)?.footwork){
 if(!offer||key(position(g,h))!==offer.tileKey||g.heroAbilityRuntime3362?.round?.[fancyFootworkKey]===g.round)return [];
 if(enemyRules1074().S.wearWeapon(g,h,'EQ011'))return [];
 return perfectFinaleMoves(g,h,0,{damagedEnemyId:offer.enemyId,caveInMove:true});
}
function continuePerfectFinale(g,h,args={},context={}){
 const b=body(g,h),receipt=perfectFinaleReceipt(g,h);
 if(!receipt||args.finaleId!==receipt.id||!alive(g,h)||g.phase!=='Hero Phase'||g.campaign?.downtime)return {error:'No current Perfect Finale action is available.'};
 if(g.healingEntries33627?.[h]||passiveChoices(g,h).length)return {error:'Resolve the current Location before continuing Perfect Finale.'};
 if(receipt.footwork||Object.hasOwn(args,'footworkId')){
  if(!receipt.footwork||args.footworkId!==receipt.footwork.id)return {error:'Resolve the current Fancy Footwork choice before continuing Perfect Finale.'};
  if(args.tileKey===null){delete receipt.footwork;return {footworkDeclined:true}}
  const move=perfectFinaleFootworkMoves(g,h).find(row=>row.key===args.tileKey);
  if(!move)return {error:'Fancy Footwork requires a legal connected revealed Location without another Enemy engaging Lucien.'};
  delete receipt.footwork;
  runtime(g).round[fancyFootworkKey]=g.round;
  return perfectFinaleHop(g,h,receipt,move,args,context,{footwork:true});
 }
 if(args.tileKey===null){delete b.perfectFinale1061;return {finished:true}}
 const move=receipt.steps<2&&perfectFinaleMoves(g,h,0,{caveInMove:true}).find(row=>row.key===args.tileKey);
 if(!move)return {error:'Choose an affordable connected revealed Location for the second Move.'};
 return perfectFinaleHop(g,h,receipt,move,args,context);
}
function perfectFinaleAttack(g,h,{finaleId,enemyId}={}){
 const receipt=perfectFinaleReceipt(g,h);
 const S=typeof module==='object'&&module.exports?require('./status-rules-33627.js'):globalThis.ascStatusRules33627;
 if(!receipt||receipt.id!==finaleId||receipt.footwork||g.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded||
    S.actionError(body(g,h))||g.healingEntries33627?.[h]||passiveChoices(g,h).length)return null;
 const chosen=perfectFinaleTargets(g,h).find(q=>q.id===enemyId);
 if(!chosen)return null;
 const W=enemyRules1074(),context=W.context(g,chosen.en);
 const redirect=W.A.redirectTarget(context,{attackerId:h,isAttack:true,ranged:false,melee:true}).redirectUid;
 const target=redirect?W.find(g,redirect,false):null;
 if(!target)return {chosen,actual:chosen};
 const actual=perfectFinaleTargets(g,h).find(q=>q.en===target.en);
 return actual?{chosen,actual}:null;
}
function recordPerfectFinaleAttack(g,h,id,enemyIds,{damage=0}={}){
 const receipt=perfectFinaleReceipt(g,h);
 if(!receipt||receipt.id!==id||receipt.attacked.length>=3)return false;
 body(g,h).nextAttackBonus=0;
 receipt.attacked.push(enemyIds[0]);
 if(enemyIds[1]!==enemyIds[0])(receipt.redirected??=[]).push(enemyIds[1]);
 const offer={id:id+':footwork:'+receipt.attacked.length,tileKey:receipt.entered,enemyId:enemyIds[1]};
 if(damage>0&&level(g,h)>=2&&perfectFinaleFootworkMoves(g,h,offer).length)receipt.footwork=offer;
 return true;
}
function perfectFinaleSweepAvailable(g,h){
 const b=body(g,h),es=b?.equipmentLoot33612;
 return g.equipped?.[h]?.Weapon==='EQ032'&&!named(conditions(g,h),'Disarmed')&&!perfectFinaleReceipt(g,h)?.sweepUsed&&
  es?.perfectFinaleSweepTurn1061!==rocketToken(g,h)&&es?.['eq032:round']!==g.round;
}
function markPerfectFinaleSweep(g,h){
 const es=body(g,h).equipmentLoot33612??={};
 es.perfectFinaleSweepTurn1061=rocketToken(g,h);
 es['eq032:round']=g.round;
 const receipt=perfectFinaleReceipt(g,h);
 if(receipt)receipt.sweepUsed=true;
}
function permitPerfectFinaleSweep(g,h,target,event){
 const S=typeof module==='object'&&module.exports?require('./status-rules-33627.js'):globalThis.ascStatusRules33627;
 if(!perfectFinaleSweepAvailable(g,h)||event?.attack?.finaleEquipment1061!=='EQ032'||
    event.attack.isAttack!==false||event.attack.attackerId!==h||event.attack.grant||event.incoming!==1||
    event.enemyId===target.id||String(event.attack.damageType).toLowerCase()!=='physical'||
    event.kind!==undefined&&event.kind!=='damage')return false;
 return target.t.enemies.some(en=>Number(en.hp)>0&&finaleEnemyId(g,en)===event.enemyId&&!S.isConcealed(en));
}
function preservePerfectFinale(current,incoming,{freshAttempt=false}={}){
 const same=!freshAttempt&&perfectFinaleScope(current)===perfectFinaleScope(incoming);
 const old=body(current,'Lucien'),next=body(incoming,'Lucien');
 if(next){
  const previousSweep=old?.equipmentLoot33612?.perfectFinaleSweepTurn1061;
  if(same&&previousSweep===rocketToken(current,'Lucien')){
   const equipment=next.equipmentLoot33612??={};
   equipment.perfectFinaleSweepTurn1061=previousSweep;
   equipment['eq032:round']=old.equipmentLoot33612['eq032:round'];
  }
  if(same&&old?.perfectFinale1061)next.perfectFinale1061=JSON.parse(JSON.stringify(old.perfectFinale1061));
  else delete next.perfectFinale1061;
 }
 const active=current.heroAbilityRuntime3362?.round?.[fancyFootworkKey];
 if(same&&active===current.round&&current.round===incoming.round)runtime(incoming).round[fancyFootworkKey]=active;
 const marker=perfectFinaleKey(incoming);
 if(same&&perfectFinaleUsed(current))((incoming.asc329??={}).used??={})[marker]=true;
 else if(incoming.asc329?.used)delete incoming.asc329.used[marker];
}
function placeTurret(g,h,originKey,cardId,context={}){
 g.heroCreatedPieces3294??=[];g.healingSummonSequence33627=Number(g.healingSummonSequence33627||0)+1;
 const id=context.commandId?'HCP-'+context.commandId:'HCP-TURRET-'+g.healingSummonSequence33627;
 const p={id,type:'turret',name:'Turret',owner:h,locationKey:originKey,hp:4,maxHp:4,armor:1,data:{cardId}};
 g.heroCreatedPieces3294.push(p);const [x,y]=originKey.split(',').map(Number);body(g,h).turret={x,y,hp:4,maxHp:4,armor:1,damage:2,pieceId33628:id};return id;
}
function creditSummonDefeat(g,h,enemy,label,context){
 if(enemy._killOwner32521)return;
 if(context.kill)context.kill(h,enemy,label);
 else{
  enemy._killOwner32521=h;
  enemy._heroKillCredited32519=h;
  g.heroKills3259??={};
  g.heroKills3259[h]=Number(g.heroKills3259[h]||0)+1;
 }
 if(enemy._killOwner32521===h&&enemyRules1074().shadowleatherFade(g,h,enemy,context))
  log(g,`Shadowleather Coat — Fade Away: ${h} gains Hidden.`,context);
}
function grandReceipt(g,h){return h==='Mira'?(body(g,h)?.grandInvention1068||body(g,h)?.miraAttack1069):null}
function completeGrand(g,h,id){
 const receipt=grandReceipt(g,h);if(!receipt||receipt.id!==id)return false;const b=body(g,h);
 if(Object.hasOwn(receipt,'discardUid')){
  const index=receipt.discardUid?b.hand.findIndex(c=>String(c.uid||'')===receipt.discardUid):-1;
  if(index>=0){(b.discard??=[]).push(b.hand.splice(index,1)[0]);draw(g,h,1)}
 }else if(receipt.card?.id==='H010-002'&&b.hand.some(card=>card.uid))
  queueChoice(g,h,{type:'repeatingShot1061',key:'H010-002:'+id,label:'Repeating Shot'});
 delete b.grandInvention1068;delete b.miraAttack1069;return true;
}
function miraAttackPlan(g,h,receipt,ref){
 const spec=MIRA_ATTACKS[receipt.card.id],q=miraTarget(g,ref);if(!spec||!q)return null;
 const id=receipt.card.id,S=typeof module==='object'&&module.exports?require('./status-rules-33627.js'):globalThis.ascStatusRules33627;
 const terrain=spec.ranged?lighting().denseWoodsPenalty(g,h,g.tiles[key(position(g,h))],q.t):0;
 return {q,bonus:spec.bonus+terrain+Number(id==='H010-001'&&S.conditions(q.en).length>0),ignore:spec.ignore||0,onHit:id==='H010-005'?'Burning':null};
}
function playCard(g,h,args={},context={}){
 if(isSeraphineSupport1061(args?.cardId))return playSeraphineSupport1061(g,h,args,context);
 if(args?.cardId==='H001-012')return playRally(g,h,args,context);
 if(args?.cardId==='H001-014')return playHoldFast1061(g,h,args,context);
 if(args?.cardId==='H001-016')return playShieldEscort1061(g,h,args,context);
 if(args?.cardId==='H001-018')return playVeteransResolve(g,h,args,context);
 if(args?.cardId==='H002-013')return playCreateOpening(g,h,args,context);
 if(args?.cardId==='H015-015')return playTauntingSalute1061(g,h,args,context);
 if(isMoveCard(args?.cardId))
  return playMoveCardBenefit(g,h,args,context);
 const plan=preview(g,h,args);if(plan.error)return plan;
 context={...context,actor:h,enemyEntries1074:[]};
 const b=body(g,h),card=plan.card,statuses=enemyRules1074().S,z=zones(g,h);
 const will=CARDS[card.id]?.cost===2&&statuses.ascendantWillPrepare1061(g,h,card);
 b.actions-=plan.cost;b.nextCardDiscount=0;z.owner[z.hand].splice(plan.index,1);
 statuses.takeInnerFocus1061(g,h);
 const earlierKaelCards=statuses.kaelCardsPlayed1061(g,h);
 statuses.recordKaelCard1061(g,h);
 const finish=result=>{
  (z.owner[z.discard]??=[]).push(card);
  const ascendantWill=statuses.ascendantWillSettle1061(g,will,plan.cost);
  if(ascendantWill?.gained)log(g,'Relic of Ascendance — Ascendant Will: recover 1 Action.',context);
  return {...result,enemyEntries1074:context.enemyEntries1074,...(ascendantWill?{ascendantWill}:{})};
 };
 if(args.cardId==='H003-018'){
  const holyInsight=applyHolyInsight1061(g,plan,context),drawn=plan.drawOnConsecrated?draw(g,h,1,context):0;
  return finish({cardId:card.id,cardUid:card.uid,cost:plan.cost,holyInsight,drawn,enemyChanged1074:!!holyInsight.suspect?.spawned});
 }
 if(args.cardId==='H003-019'){
  const purification=applyPurification1061(g,h,plan,context);
  return finish({cardId:card.id,cardUid:card.uid,cost:plan.cost,purification,
   enemyChanged1074:plan.picks.some(option=>!!option.pieceId)});
 }
 if(args.cardId==='H012-011'){
  const receipt={scope:battleRoarScope1061(g),cardUid:card.uid};
  g[battleRoarField1061]=receipt;
  log(g,'Battle Roar: Garruk’s Attacks gain +1 Attack until the end of his turn.',context);
  return finish({cardId:card.id,cardUid:card.uid,cost:plan.cost,battleRoar:receipt});
 }
 if(args.cardId==='H005-007')return finish({cardId:args.cardId,cost:plan.cost,...applyPredatorsMark(g,plan,context)});
 if(args.cardId==='H005-010'){
  const S=enemyRules1074().S,wasPresent=S.has(b,'Hidden');
  if(!wasPresent)grant(g,h,'Hidden',context);
  const hidden=S.has(b,'Hidden');
  if(hidden){
   S.recordTemporaryApplication(b,'Hidden',{source:card.id,token:S.activationToken(g,h),round:g.round,
    duration:'Until the start of your next turn.',wasPresent});
   log(g,'Camouflage: Rowan gains Hidden until his next turn starts or he attacks.',context);
  }
  return finish({cardId:card.id,cardUid:card.uid,cost:plan.cost,hidden,pendingChoices:passiveChoices(g,h).length>0});
 }
 if(args.cardId==='H009-009'){
  const drawn=draw(g,h,2,context);
  if(b.hand.length)queueChoice(g,h,{type:'discard',owner:h,hero:h,key:'H009-009:'+card.uid,label:card.name});
  return finish({cardId:card.id,cardUid:card.uid,cost:plan.cost,drawn,pendingChoices:passiveChoices(g,h).length>0});
 }
 if(args.cardId==='H009-011'){
  b.nextAttackBonus=(Number(b.nextAttackBonus)||0)+2;
  log(g,'Tiger Stance: Kael’s next Attack this turn gains +2 Attack.',context);
  return finish({cardId:card.id,cardUid:card.uid,cost:plan.cost});
 }
 if(args.cardId==='H009-014'){
  const drawn=earlierKaelCards>=2?draw(g,h,2,context):0;
  if(earlierKaelCards<2)log(g,'Perfect Rhythm: Kael has not played two earlier cards this turn.',context);
  return finish({cardId:card.id,cardUid:card.uid,cost:plan.cost,drawn});
 }
 if(args.cardId==='H009-010'){
  grant(g,h,'Guarded',context);
  b.connectedAttackThisTurn=true;
  log(g,'Crane Stance: Kael’s next Attack this turn can target an Enemy in a connected Location.',context);
  return finish({cardId:card.id,cardUid:card.uid,cost:plan.cost,pendingChoices:passiveChoices(g,h).length>0});
 }
 if(args.cardId==='H009-013'){
  const innerFocus1061=statuses.armInnerFocus1061(g,h,card.uid);
  log(g,'Inner Focus: Kael’s next Hero Deck card this turn costs 1 fewer Action, minimum 0.',context);
  return finish({cardId:card.id,cardUid:card.uid,cost:plan.cost,innerFocus1061});
 }
 if(args.cardId==='H009-012'){
  const healed=heal(g,h,2,context,h);
  const removal=plan.condition?enemyRules1074().removeHeroStatus(g,h,plan.condition):null;
  const removed=removal?.removed?plan.condition:null;
  if(healed)log(g,`Meditate: Kael recovers ${healed} Health.`,context);
  if(removed)log(g,`Meditate: Kael removes ${removed}.`,context);
  return finish({cardId:card.id,cardUid:card.uid,cost:plan.cost,healed,removed,
   ...(removal?.enemyChanged?{enemyChanged1074:true}:{})});
 }
 if(args.cardId==='H009-020'){
  const S=typeof module==='object'&&module.exports?require('./status-rules-33627.js'):globalThis.ascStatusRules33627;
  S.armPerfectForm(g,h);
  log(g,'Perfect Form: Kael’s Attack cards cost 1 fewer Action, gain +1 Attack, and draw a card this turn.',context);
  return finish({cardId:args.cardId,cost:plan.cost});
 }
 if(args.cardId==='H015-020'){
  ((g.asc329??={}).used??={})[perfectFinaleKey(g)]=true;
  const receipt=b.perfectFinale1061={id:context.commandId||'FINALE-'+g.round+'-'+card.uid,scope:perfectFinaleScope(g),
   token:rocketToken(g,h),round:g.round,card:{...card},steps:0,attacked:[]};
  const moved=perfectFinaleHop(g,h,receipt,plan.move,args,context);
  context.enemyEntries1074=moved.enemyEntries1074;
  return finish({...moved,cardId:args.cardId,cost:plan.cost+plan.move.cost});
 }
 if(args.cardId==='H012-016'){
  const {enemyChanged}=enemyRules1074().removeHeroStatus(g,h,plan.condition);
  log(g,`Break Free: Garruk removes ${plan.condition}.`,context);
  return finish({cardId:card.id,cardUid:card.uid,cost:plan.cost,removed:plan.condition,...(enemyChanged?{enemyChanged1074:true}:{})});
 }
 if(args.cardId==='H016-012'){
  const {enemyChanged}=enemyRules1074().removeHeroStatus(g,plan.targetHero,plan.condition);
  log(g,`Cleansing Smoke: ${plan.targetHero} removes ${plan.condition}.`,context);
  return finish({cardId:args.cardId,cost:plan.cost,targetHero:plan.targetHero,removed:plan.condition,...(enemyChanged?{enemyChanged1074:true}:{})});
 }
 if(args.cardId==='H007-010'){
  const S=enemyRules1074().S,recipient=body(g,plan.targetHero),wasPresent=S.has(recipient,'Regenerating');
  const duration='Until the end of your next turn.';
  const innate=recipient.wildGrowthRegenerating33627;
  if(innate&&wasPresent){
   // Use separate timed sources when a card overlaps an older movement grant.
   S.recordTemporaryApplication(recipient,'Regenerating',{source:'Thorne::Wild Growth',
    token:innate.appliedToken,round:g.round,duration,wasPresent:false});
   delete recipient.wildGrowthRegenerating33627;
  }
  grant(g,plan.targetHero,'Regenerating',context,h);
  const regenerating=S.recordTemporaryApplication(recipient,'Regenerating',{wasPresent,source:`H007-010:${card.uid}`,round:g.round,duration});
  if(regenerating)log(g,`Wild Growth: ${plan.targetHero} gains Regenerating until the end of their next turn.`,context);
  return finish({cardId:card.id,cardUid:card.uid,cost:plan.cost,targetHero:plan.targetHero,regenerating});
 }
 if(args.cardId==='H016-011'){
  const S=enemyRules1074().S,recipient=body(g,plan.targetHero),wasPresent=S.has(recipient,'Inspired');
  grant(g,plan.targetHero,'Inspired',context,h);
  const inspired=S.recordTemporaryApplication(recipient,'Inspired',{wasPresent,source:`H016-011:${card.uid}`,
   round:g.round,duration:'Until the end of your next turn.'});
  if(inspired)log(g,`Ancestor’s Blessing: ${plan.targetHero} gains Inspired until the end of their next turn.`,context);
  return finish({cardId:args.cardId,cardUid:card.uid,cost:plan.cost,targetHero:plan.targetHero,inspired});
 }
 if(args.cardId==='H016-017'){
  const healed=plan.recipients.map(hero=>({hero,amount:heal(g,hero,1,context,h)}));
  for(const {hero,amount} of healed)if(amount)log(g,`Totemic Pulse: ${hero} recovers ${amount} Health.`,context);
  return finish({cardId:args.cardId,cardUid:card.uid,cost:plan.cost,healed});
 }
 if(args.cardId==='H013-009'){
  const {enemy,id,locationKey,distance}=plan.target,W=enemyRules1074();
  const weakened=W.applyTimedEnemyStatus1061(g,enemy,'Weakened',card.id,{...context,nextActivation:true});
  if(weakened.applied){
   W.recordSpiritMark(g,h,enemy);
   W.recordMaleficHex(g,enemy);
  }
  log(g,weakened.applied?`Curse of Frailty: ${enemy.name} gains Weakened until the end of its next activation.`:
   `Curse of Frailty: ${enemy.name} is protected from Weakened.`,context);
  return finish({cardId:card.id,cardUid:card.uid,cost:plan.cost,enemyId:id,locationKey,distance,...weakened,enemyChanged1074:true});
 }
 if(args.cardId==='H016-018'){
  const {enemy,id,locationKey,distance}=plan.target;
  const enemyRules=enemyRules1074();
  const rooted=enemyRules.applyRooted1061(g,enemy,card.id,{...context,nextActivation:true});
  if(rooted.applied&&enemyRules.recordSpiritMark(g,h,enemy))
   log(g,`Carved Totem — Spirit Mark: the next Attack against ${enemy.name} this Round gains +1 Attack.`,context);
  log(g,rooted.applied?`Spirit Snare: ${enemy.name} gains Rooted until the end of its next activation.`:
   `Spirit Snare: ${enemy.name} is protected from Rooted.`,context);
  return finish({cardId:card.id,cardUid:card.uid,cost:plan.cost,enemyId:id,locationKey,distance,...rooted,enemyChanged1074:true});
 }
 if(MIRA_ATTACKS[args.cardId]){
  b.attackOnlyActions=Math.max(0,Number(b.attackOnlyActions||0)-plan.cost);
  b.miraAttack1069={id:context.commandId||'MIRA-'+g.round+'-'+String(card.uid||card.id),card:{...card},tileKey:plan.originKey,targets:plan.targets,secondary:plan.secondary,round:g.round,attack1069:true,
   ...(plan.ballista?{ballista:plan.ballista}:{})};
  return finish({cardId:args.cardId,cost:plan.cost,grandAttack:true});
 }
 if(args.cardId==='H010-010'){
  const tile=g.tiles[plan.tileKey],count=enemyRules1074().mechanicalTrapCount1061(tile)+1;
  tile.miraTrap=count;
  log(g,`Mechanical Trap: Mira places a Trap at ${tile.name}.`,context);
  return finish({cardId:card.id,cardUid:card.uid,cost:plan.cost,mechanicalTrap:{tileKey:plan.tileKey,count},patchChanged:true});
 }
 if(args.cardId==='H010-015'){
  const entryReceipt=miraMovementHop(g,h,plan.tileKey,args,context,args.cardId);return finish({cardId:args.cardId,cost:plan.cost,moved:[h],tileKey:plan.tileKey,entryReceipt,pendingChoices:passiveChoices(g,h).length>0});
 }
 if(args.cardId==='H010-020'){
  b.attackOnlyActions=Math.max(0,Number(b.attackOnlyActions||0)-plan.cost);
  reconcile(g);let pieceId=(g.heroCreatedPieces3294||[]).find(p=>p.type==='turret'&&p.owner===h&&Number(p.hp)>0)?.id;
  if(!pieceId){g.heroCreatedPieces3294=(g.heroCreatedPieces3294||[]).filter(p=>!(p.type==='turret'&&p.owner===h));delete b.turret;pieceId=placeTurret(g,h,plan.originKey,args.cardId,context)}
  const targets=(g.tiles[plan.originKey]?.enemies||[]).filter(e=>Number(e.hp)>0);
  if(targets.length)b.grandInvention1068={id:context.commandId||'GRAND-'+g.round+'-'+String(card.uid||card.id),tileKey:plan.originKey,card:{...card,name:'Grand Invention'},round:g.round};
  return finish({cardId:args.cardId,cost:plan.cost,pieceId,grandAttack:!!b.grandInvention1068});
 }
 if(args.cardId==='H010-016'){
  b.rocketBootsBonus1068={token:rocketToken(g,h)};const entryReceipt=plan.tileKey!==null?miraMovementHop(g,h,plan.tileKey,args,context):null;
  if(plan.continueMove&&alive(g,h))b.rocketBootsMove1068={id:context.commandId||'ROCKET-'+g.round+'-'+String(card.uid||card.id),token:rocketToken(g,h)};
  return finish({cardId:args.cardId,cost:plan.cost,moved:plan.tileKey!==null?[h]:[],tileKey:plan.tileKey,entryReceipt,continueMove:!!b.rocketBootsMove1068,pendingChoices:passiveChoices(g,h).length>0});
 }
 if(args.cardId==='H010-019'){
  const token=b.statusActivation33627?.start||null;let boosted=0;
  for(const p of constructs(g).filter(p=>p.hp>0)){if(!p.engineerBonus33628){p.maxHp=Number(p.maxHp||p.hp)+2;p.hp=Number(p.hp)+2;p.damageBonus33628=Number(p.damageBonus33628||0)+2;boosted++}p.engineerBonus33628={token,amount:2}}
  reconcile(g);
  const remaining=here(g,plan.originKey).filter(hero=>masterEngineerItems1061(g,hero,plan.originKey).length>0);
  if(!remaining.length)return finish({cardId:args.cardId,cost:plan.cost,boosted});
  const id=context.commandId||`MASTER-ENGINEER:${card.uid}`;
  g[masterEngineerField1061]={id,origin:plan.originKey,scope:masterEngineerScope1061(g),round:g.round,
   activation:statuses.activationToken(g,h),card,cost:plan.cost,will,remaining};
  return {cardId:args.cardId,cost:plan.cost,boosted,pending:true};
 }

 if(args.cardId==='H010-009'){
  const id=placeTurret(g,h,plan.originKey,args.cardId,context);
  return finish({cardId:args.cardId,cost:plan.cost,pieceId:id});
 }
 if(args.cardId==='H010-011'){
  let recovered;if(plan.targetHero)recovered=heal(g,plan.targetHero,2,context,h);else{const p=plan.piece,before=Number(p.hp);p.hp=Math.min(Number(p.maxHp||4),before+2);recovered=p.hp-before;const legacy=body(g,p.owner)?.turret;if(legacy?.pieceId33628===p.id)legacy.hp=p.hp}
  return finish({cardId:args.cardId,cost:plan.cost,heal:recovered,targetHero:plan.targetHero||null,pieceId:plan.piece?.id||null});
 }
 if(args.cardId==='H007-012'){
  const recovered=heal(g,plan.targetHero,1,context,h);if(plan.condition)removeCondition(g,plan.targetHero,plan.condition,context,h);
  return finish({cardId:args.cardId,cost:plan.cost,healHero:plan.targetHero,heal:recovered,removed:plan.condition,pendingChoices:passiveChoices(g,h).length>0});
 }
 if(args.cardId==='H008-009'){
  const S=enemyRules1074().S,inspired=[];
  let gainedByVerseTarget=false;
  for(const hero of plan.recipients){
   const recipient=body(g,hero),wasPresent=S.has(recipient,'Inspired');
   const gained=grant(g,hero,'Inspired',context,h);
   if(!S.recordTemporaryApplication(recipient,'Inspired',{wasPresent,source:'H008-009',
    round:g.round,duration:'Until the start of Cassian’s next turn.'}))continue;
   inspired.push(hero);
   if(hero===plan.verseHero)gainedByVerseTarget=gained;
  }
  if(inspired.length)log(g,`Inspiring Ballad: ${inspired.join(', ')} gain Inspired until the start of Cassian’s next turn.`,context);
  const awaitingVerse=applyRousingVerse1061(g,plan.verseHero,card,context,gainedByVerseTarget);
  return finish({cardId:card.id,cardUid:card.uid,cost:plan.cost,inspired,awaitingVerse,pendingChoices:passiveChoices(g,h).length>0});
 }
 if(args.cardId==='H008-012'){
  const healed=plan.recipients.map(hero=>({hero,amount:heal(g,hero,1,context,h)}));
  const awaitingVerse=applyRousingVerse1061(g,plan.verseHero,card,context);
  return finish({cardId:args.cardId,cardUid:card.uid,cost:plan.cost,healed,awaitingVerse,pendingChoices:passiveChoices(g,h).length>0});
 }
 if(args.cardId==='H008-010'){
  const effect=applyDistractingTune1061(g,plan.target,context);
  const awaitingVerse=applyRousingVerse1061(g,plan.verseHero,card,context);
  return finish({cardId:card.id,cardUid:card.uid,cost:plan.cost,...effect,awaitingVerse,pendingChoices:passiveChoices(g,h).length>0});
 }
 if(args.cardId==='H003-012'){
  for(const target of plan.targets)if(grant(g,target,'Inspired',context,h))log(g,`Bless: ${target} gains Inspired.`,context);
  const drawn=plan.drawOnConsecrated?draw(g,h,1,context):0;
  let graceHero=null,graceHeal=0;
  if(b.supportInnateRound!==g.round){
   b.supportInnateRound=g.round;graceHero=plan.graceHero;
   graceHeal=heal(g,graceHero,level(g,h)>=3?2:1,context,h);
   if(graceHeal)log(g,`Divine Grace: ${graceHero} recovers ${graceHeal} Health.`,context);
  }
  return finish({cardId:args.cardId,cardUid:card.uid,cost:plan.cost,targets:plan.targets,drawn,graceHero,graceHeal,
   pendingChoices:passiveChoices(g,h).length>0});
 }
 if(isFixedRestoration1061(args.cardId)){
  const effects=plan.selections.map(({hero,condition})=>{
   const recovered=heal(g,hero,2,context,h);
   const unit=body(g,hero);
   if(condition){
    removeCondition(g,hero,condition,context,h);
    if(unit.statusDurations33628)delete unit.statusDurations33628[condition];
   }
   const wasPresent=statuses.has(unit,'Inspired')||unit.inspired===true;
   grant(g,hero,'Inspired',context,h);
   const inspired=statuses.recordTemporaryApplication(unit,'Inspired',{
    wasPresent,source:card.id,duration:fixedRestoration1061[card.id].inspiredDuration,round:g.round,
   });
   return {hero,heal:recovered,removed:condition||null,inspired};
  });
  return finish({cardId:card.id,cardUid:card.uid,cost:plan.cost,effects,pendingChoices:passiveChoices(g,h).length>0});
 }
 if(['H003-013','H003-014'].includes(args.cardId)){
  const effects=[];for(const selection of plan.selections){const who=selection.hero,record={hero:who,heal:0,removed:null,inspired:false};
   if(selection.options.includes('heal'))record.heal=heal(g,who,args.cardId==='H003-013'?1:2,context,h);
   if(selection.options.includes('cleanse')){removeCondition(g,who,selection.condition,context,h);record.removed=selection.condition||null}
   if(selection.options.includes('inspired'))record.inspired=grant(g,who,'Inspired',context,h);effects.push(record);
  }
  if(b.supportInnateRound!==g.round){b.supportInnateRound=g.round;heal(g,plan.graceHero,level(g,h)>=3?2:1,context,h)}
  return finish({cardId:args.cardId,cost:plan.cost,effects,graceHero:plan.graceHero||null,pendingChoices:passiveChoices(g,h).length>0});
 }
 if(['H003-015','H003-016','H003-017'].includes(args.cardId)){
  const moved=args.cardId==='H003-016'?[h,plan.allyHero]:[h];
  for(const who of moved){
   moveHero1074(g,who,plan.tileKey,context,{caveInMove:caveInMovementCard(args.cardId)});
   log(g,`${card.name}: ${who} moves to ${g.tiles[plan.tileKey].name||plan.tileKey}.`,context);
  }
  entryPassives(g,moved,plan.tileKey,args,context,h);
  let recovered=0,recipient=null;
  if(args.cardId==='H003-016'){recipient=plan.healHero;recovered=heal(g,recipient,1,context,h);log(g,`${card.name}: ${h} chooses ${recipient} to recover ${recovered} Health.`,context)}
  if(args.cardId==='H003-015'){if(args.mode==='heal'){recipient=h;recovered=heal(g,h,1,context,h)}else removeCondition(g,h,args.condition,context,h);if(consecrated(g,plan.tileKey))draw(g,h,1,context)}
  if(args.cardId==='H003-017'){
   if(args.mode==='heal'){recipient=args.healHero;recovered=heal(g,recipient,2,context,h);log(g,`${card.name}: ${recipient} recovers ${recovered} Health (${body(g,recipient).hp} current Health).`,context)}else for(const [who,name]of Object.entries(args.cleanse||{}))removeCondition(g,who,name,context,h);
   createConsecratedGround(g,h,plan.tileKey,args.cardId,context);
  }
  return finish({cardId:args.cardId,cost:plan.cost,moved,tileKey:plan.tileKey,healHero:recipient,heal:recovered,healHealth:recipient?Number(body(g,recipient).hp):null,entryReceipt:makeEntryReceipt(g,h,plan.tileKey,context),pendingChoices:passiveChoices(g,h).length>0});
 }
 const prior=body(g,h).spiritWolf32526,oldId=prior?.pieceId33627;
 g.heroCreatedPieces3294=(g.heroCreatedPieces3294||[]).filter(p=>p.id!==oldId&&!(p.type==='wolf'&&p.owner===h));
 g.healingSummonSequence33627=Number(g.healingSummonSequence33627||0)+1;
 const id=context.commandId?`HCP-${context.commandId}`:`HCP-WOLF-${g.healingSummonSequence33627}`;
 const p={id,type:'wolf',name:'Spirit Wolf',label:'Spirit Wolf',owner:h,locationKey:plan.originKey,hp:3,maxHp:3,armor:0,createdRound:Number(g.round||0),data:{cardId:args.cardId,encounterToken:g.activeEncounter320?.token||null}};
 g.heroCreatedPieces3294.push(p);const [x,y]=plan.originKey.split(',').map(Number);b.spiritWolf32526={x,y,hp:3,damage:2,pieceId33627:id};
 const en=plan.enemy,before=Number(en.hp),status=typeof module==='object'&&module.exports?require('./status-rules-33627.js'):globalThis.ascStatusRules33627;const damage=status.damage(en,2),killed=en.hp===0;
 if(killed){g.tiles[plan.originKey].enemies=g.tiles[plan.originKey].enemies.filter(e=>e!==en);creditSummonDefeat(g,h,en,card.name,context)}
 log(g,`Spirit Wolf placed at ${g.tiles[plan.originKey].name||plan.originKey}; ${en.name||'Enemy'} suffers ${damage} damage.`,context);
 return finish({cardId:args.cardId,cost:plan.cost,pieceId:id,tileKey:plan.originKey,damage,killed,enemyId:String(en.roomEnemyId3301||en.uid||en.id||''),...(killed?{defeatedEnemy:JSON.parse(JSON.stringify(en)),beforeHp:before}:{})});
}
function fireTurret(g,h,args={},context={}){
 reconcile(g);const b=body(g,h),p=(g.heroCreatedPieces3294||[]).find(p=>p.id===args.pieceId&&p.type==='turret'&&p.owner===h&&Number(p.hp)>0);
 if(h!=='Mira'||!alive(g,h)||g.phase!=='Hero Phase'||g.campaign?.downtime||!p||named(conditions(g,h),'Stunned'))return {error:'Use Mira’s living Turret during Mira’s turn.'};
 const token=String(b.statusActivation33627?.start||'round:'+g.round);if(p.data?.firedToken===token)return {error:'This Turret already fired during Mira’s current turn.'};
 const t=g.tiles?.[p.locationKey],en=(t?.enemies||[]).find(e=>Number(e.hp)>0&&String(e.roomEnemyId3301||e.uid||e.id||'')===args.enemyId);
 if(!en)return {error:'Choose a living Enemy in the Turret’s Location.'};
 const before=Number(en.hp),status=typeof module==='object'&&module.exports?require('./status-rules-33627.js'):globalThis.ascStatusRules33627,damage=status.damage(en,2+Number(p.damageBonus33628||0));(p.data??={}).firedToken=token;
 const killed=en.hp===0;if(killed){t.enemies=t.enemies.filter(e=>e!==en);creditSummonDefeat(g,h,en,'Turret',context)}
 return {damage,killed,pieceId:p.id,enemyId:args.enemyId,...(killed?{defeatedEnemy:JSON.parse(JSON.stringify(en)),beforeHp:before}:{})};
}
function reconcile(g){
 if(!g)return;
 const mira=body(g,'Mira'),turret=mira?.turret;g.heroCreatedPieces3294??=[];
 let canonical=g.heroCreatedPieces3294.find(p=>p.type==='turret'&&p.owner==='Mira');
 if(turret&&!canonical&&Number(turret.hp??4)>0){g.healingSummonSequence33627=Number(g.healingSummonSequence33627||0)+1;canonical={id:turret.pieceId33628||'HCP-TURRET-'+g.healingSummonSequence33627,type:'turret',name:'Turret',owner:'Mira',locationKey:key(turret),hp:Number(turret.hp??4),maxHp:4,armor:1,data:{}};g.heroCreatedPieces3294.push(canonical)}
 if(canonical&&Number(canonical.hp)<=0){
  g.heroCreatedPieces3294=g.heroCreatedPieces3294.filter(piece=>piece!==canonical);
  if(mira)delete mira.turret;
 }else if(canonical){
  canonical.maxHp??=4;canonical.armor??=1;
  if(turret){turret.damage=2+Number(canonical.damageBonus33628||0);turret.pieceId33628=canonical.id;turret.hp=canonical.hp;turret.maxHp=canonical.maxHp;turret.armor=canonical.armor}
 }else if(turret&&Number(turret.hp)<=0){delete mira.turret}
 // Under System 028, Spirit Wolf is encounter-bound. The Turret remains in
 // the adventure, including in saves written with a legacy encounter token.
 for(const p of g.heroCreatedPieces3294)if(p.type==='wolf'&&!p.data?.encounterToken&&g.activeEncounter320?.token)(p.data??={}).encounterToken=g.activeEncounter320.token;
 const expired=new Set(g.heroCreatedPieces3294.filter(p=>p.type==='wolf'&&(Number(p.hp)<=0||
  p.data?.encounterToken&&g.activeEncounter320?.token!==p.data.encounterToken)).map(p=>p.id));
 if(expired.size){
  g.heroCreatedPieces3294=g.heroCreatedPieces3294.filter(p=>!expired.has(p.id));
  const thorne=body(g,'Thorne');
  if(thorne&&!g.heroCreatedPieces3294.some(p=>p.type==='wolf'&&p.owner==='Thorne'))delete thorne.spiritWolf32526;
 }
 const b=body(g,'Thorne'),legacy=b?.spiritWolf32526;if(!legacy)return;
 g.heroCreatedPieces3294??=[];
 let p=g.heroCreatedPieces3294.find(p=>p.type==='wolf'&&p.owner==='Thorne');
 if(!p&&Number(legacy.hp??3)>0){g.healingSummonSequence33627=Number(g.healingSummonSequence33627||0)+1;p={id:legacy.pieceId33627||`HCP-WOLF-${g.healingSummonSequence33627}`,type:'wolf',name:'Spirit Wolf',label:'Spirit Wolf',owner:'Thorne',locationKey:key(legacy),hp:Number(legacy.hp??3),maxHp:3,armor:0,createdRound:Number(g.round||0),data:{cardId:'H007-006'}};g.heroCreatedPieces3294.push(p)}
 if(p){legacy.pieceId33627=p.id;legacy.hp=p.hp;const [x,y]=p.locationKey.split(',').map(Number);legacy.x=x;legacy.y=y;if(Number(p.hp)<=0){g.heroCreatedPieces3294=g.heroCreatedPieces3294.filter(q=>q.id!==p.id);delete b.spiritWolf32526}}
}
function defeat(g,h,args={}){
 const piece=(g.heroCreatedPieces3294||[]).find(p=>p.id===args.pieceId&&p.owner===h&&p.type==='wolf');
 if(!piece||!alive(g,h)||g.phase!=='Hero Phase')return {error:'Choose your own Spirit Wolf during your Hero turn.'};
 g.heroCreatedPieces3294=g.heroCreatedPieces3294.filter(p=>p.id!==piece.id);delete body(g,h).spiritWolf32526;log(g,'Spirit Wolf is Defeated and removed.',{});return {removed:true,pieceId:piece.id};
}
// Once a Wolf is created by an atomic room command, ordinary compatibility
// snapshots cannot delete it, restore a defeated one, or alter its owner/location.
function preserveCanonical(current,incoming,{phaseResult=false,spiritWolf=null}={}){
 if(!incoming)return incoming;
 preserveRousingVerse1061(current,incoming);
 preserveHolyInsight1061(current,incoming);
 preserveBattleRoar1061(current,incoming);
 preserveWarpath1061(current,incoming);
 preserveTauntingSalute1061(current,incoming);
 preserveAnimalSpeech1061(current,incoming);
 preserveEagleEye1061(current,incoming);
 for(const field of ['arcaneIntellectDiscard1061','arcaneIntellectMaestro1061',arcaneIntellectReceipts1061]){
  if(current?.[field]&&arcaneIntellectScope1061(current)===arcaneIntellectScope1061(incoming))incoming[field]=structuredClone(current[field]);
  else delete incoming[field];
 }
 const restoring=restorationActor1061(current?.[restorationField1061]?.cardId)||'Elara';
 for(const field of [restorationField1061,restorationReceipts1061]){
  if(current?.[field]&&restorationScope1061(current,restoring)===restorationScope1061(incoming,restoring))incoming[field]=structuredClone(current[field]);
  else delete incoming[field];
 }
 for(const field of [masterEngineerField1061,masterEngineerReceipts1061]){
  if(current?.[field]&&masterEngineerScope1061(current)===masterEngineerScope1061(incoming))incoming[field]=structuredClone(current[field]);
  else delete incoming[field];
 }
 for(const hero of incoming.partyHeroes||[]){const unit=body(incoming,hero);if(unit)delete unit.freeConsumable32526;}
 if(!current)return incoming;
 delete incoming.sanctuaryProof1061;
 delete incoming.aegisOfDawnProof1061;
 preservePrayerOfShelter(current,incoming,{phaseResult});
 const scope=g=>[g.campaign?.instanceId32537,g.campaign?.currentQuest,g.campaign?.day,g.campaign?.questAttempt].join(':');
 if(scope(current)!==scope(incoming))return incoming;
 reconcile(current);
 const canonical=JSON.parse(JSON.stringify((current.heroCreatedPieces3294||[]).filter(p=>['wolf','turret'].includes(p.type))));
 const attackedWolf=phaseResult&&spiritWolf&&canonical.find(piece=>piece.type==='wolf'&&piece.id===spiritWolf.id&&
  Number(piece.hp)===spiritWolf.before);
 if(attackedWolf)attackedWolf.hp=spiritWolf.after;
 const scorching=incoming.enemyRules1074?.receipts?.lavaVent1061;
 const damagedWolf=phaseResult&&scorching?.round===Number(current.round)&&scorching.wolf;
 const wolf=damagedWolf&&canonical.find(piece=>piece.type==='wolf'&&piece.id===damagedWolf.id&&
  piece.locationKey===damagedWolf.locationKey&&Number(piece.hp)===damagedWolf.before);
 if(wolf)wolf.hp=damagedWolf.after;
 incoming.heroCreatedPieces3294=[...(incoming.heroCreatedPieces3294||[]).filter(p=>!['wolf','turret'].includes(p.type)),...canonical];
 const oldMira=body(current,'Mira'),nextMira=body(incoming,'Mira');if(nextMira){if(oldMira?.turret)nextMira.turret=JSON.parse(JSON.stringify(oldMira.turret));else delete nextMira.turret}
 if(nextMira)for(const field of ['rocketBootsMove1068','rocketBootsBonus1068','grandInvention1068','miraAttack1069']){if(oldMira?.[field])nextMira[field]=JSON.parse(JSON.stringify(oldMira[field]));else delete nextMira[field]}
 const old=body(current,'Thorne'),next=body(incoming,'Thorne');
 if(next){if(old?.spiritWolf32526)next.spiritWolf32526=JSON.parse(JSON.stringify(old.spiritWolf32526));else delete next.spiritWolf32526}
 if(wolf||attackedWolf)reconcile(incoming);
 if(current.healingSummonSequence33627!==undefined)incoming.healingSummonSequence33627=current.healingSummonSequence33627;
 if(current.healingEntries33627)incoming.healingEntries33627=JSON.parse(JSON.stringify(current.healingEntries33627));else delete incoming.healingEntries33627;
 if(current.healingEntrySequence33627!==undefined)incoming.healingEntrySequence33627=current.healingEntrySequence33627;
 if(current.healingPassiveChoices33627)incoming.healingPassiveChoices33627=JSON.parse(JSON.stringify(current.healingPassiveChoices33627));else delete incoming.healingPassiveChoices33627;
 if(current.healingPassiveSequence33627!==undefined)incoming.healingPassiveSequence33627=current.healingPassiveSequence33627;
 if(current.healingConsecrationSequence33627!==undefined)incoming.healingConsecrationSequence33627=current.healingConsecrationSequence33627;
 for(const [k,next]of Object.entries(incoming.tiles||{})){
  if(!next)continue;
  const old=current.tiles?.[k],sameTile=old&&old.id===next.id;
  for(const field of ['consecratedAuthority33627','consecratedUntilRound','consecratedBy','consecrated32526']){
   if(sameTile&&old[field]!==undefined)next[field]=JSON.parse(JSON.stringify(old[field]));
   else delete next[field];
  }
 }
 preserveConsumed(current,incoming,{phaseResult});
 return incoming;
}
function preserveConsumed(current,incoming,{phaseResult=false}={}){
 const maxStamps=(old,next,filter=()=>true)=>{if(!old||!next)return;for(const [k,v]of Object.entries(old))if(filter(k)&&Number.isSafeInteger(v)&&v>=0&&(!Number.isSafeInteger(next[k])||next[k]<v))next[k]=v};
 const trueFlags=(old,next,filter=()=>true)=>{if(!old||!next)return;for(const [k,v]of Object.entries(old))if(filter(k)&&v===true)next[k]=true};
 for(const h of current.partyHeroes||[]){const old=body(current,h),next=body(incoming,h);if(!old||!next)continue;
  for(const k of ['supportInnateRound','oathboundRound','sacredDutyRound1061','natureRenewalRound33627'])if(Number.isSafeInteger(old[k])&&(!Number.isSafeInteger(next[k])||next[k]<old[k]))next[k]=old[k];
  if(old.equipmentLoot33612){if(!record(next.equipmentLoot33612))next.equipmentLoot33612={};maxStamps(old.equipmentLoot33612,next.equipmentLoot33612,k=>k==='eq142:round')}
 }
 const oldRuntime=current.heroAbilityRuntime3362;
 if(oldRuntime){const next=runtime(incoming);maxStamps(oldRuntime.round,next.round,k=>/^(?:Asha::(?:Ancestral Aid|Spirit Chorus|Spirit Passage:|Spirit Conclave|Ancestor's Circle)|Elara::(?:Blessed Presence|Dawn's Embrace|Mercy Unbound|Purifying Light|Beacon of Dawn)|Thorne::(?:Wild Growth|Verdant Reach|Nature Renewal:)|Seraphine::Sanctified Vanguard)/.test(k));trueFlags(oldRuntime.quest,next.quest,k=>/::Worldroot Entry$/.test(k));for(const [k,v]of Object.entries(oldRuntime.turn||{}))if(/::Living Wilds Draw$/.test(k)&&typeof v==='string')next.turn[k]=v}
 for(const [k,t]of Object.entries(current.tiles||{})){const next=incoming.tiles?.[k];if(!next)continue;
  for(const field of ['consecratedHealing33627','hiddenMovementByHero33627'])if(t[field]){if(!record(next[field]))next[field]={};maxStamps(t[field],next[field])}
 }
 const oldCampaign=current.campaign;if(!oldCampaign)return;if(!record(incoming.campaign))incoming.campaign={};
 const status=typeof module==='object'&&module.exports?require('./status-rules-33627.js'):globalThis.ascStatusRules33627;
 status.preserveEclipseRecovery(current,incoming);
 if(oldCampaign.repPerks3360?.quest){if(!record(incoming.campaign.repPerks3360))incoming.campaign.repPerks3360={quest:{},event:{},downtime:{}};const perks=incoming.campaign.repPerks3360;if(!record(perks.quest))perks.quest={};for(const [quest,flags]of Object.entries(oldCampaign.repPerks3360.quest)){if(!record(perks.quest[quest]))perks.quest[quest]={};trueFlags(flags,perks.quest[quest],k=>['elderFirstHeal','dawnFirstHeal'].includes(k))}}
 if(oldCampaign.parity3360){if(!record(incoming.campaign.parity3360))incoming.campaign.parity3360={quest:{},round:{},tempest:{},miragePaid:{},encounter:{}};const p=incoming.campaign.parity3360;if(!record(p.round))p.round={};if(!record(p.tempest))p.tempest={};trueFlags(oldCampaign.parity3360.round,p.round,k=>/^(sunHeal:|encHeal:|prism:)/.test(k));trueFlags(oldCampaign.parity3360.tempest,p.tempest,k=>/^(tempest:|lens:)/.test(k))}
 if(oldCampaign.currentQuest==='Q060'&&oldCampaign.activeEvent==='WE020'){
  const canonical=oldCampaign.parity3360?.tempest;
  if(!record(incoming.campaign.parity3360))incoming.campaign.parity3360={quest:{},round:{},miragePaid:{},tempest:{},encounter:{}};
  const p=incoming.campaign.parity3360;
  if(!record(p.tempest))p.tempest={};
  const offered=p.tempest;
  if(!phaseResult)for(const key of Object.keys(offered))if(key.startsWith('q060:'))delete offered[key];
  trueFlags(canonical,offered,key=>key.startsWith('q060:'));
 }
 if(oldCampaign.levelRuntime3360?.natureHealed){if(!record(incoming.campaign.levelRuntime3360))incoming.campaign.levelRuntime3360={quest:incoming.campaign.currentQuest,hero:{},groupDamage:{},round:0,roundStart:{}};const level=incoming.campaign.levelRuntime3360;if(!record(level.natureHealed))level.natureHealed={};trueFlags(oldCampaign.levelRuntime3360.natureHealed,level.natureHealed)}
}
return {isFixedRestoration1061,fixedRestorationTargets1061,fixedRestorationConditions1061,restorationActor1061,shieldEscortOptions1061,masterEngineerChoiceOp1061,masterEngineerReceipts1061,currentMasterEngineer1061,masterEngineerOffer1061,answerMasterEngineer1061,arcaneIntellectMaestroOp1061,currentArcaneIntellectMaestro1061,arcaneIntellectMaestroReady1061,armArcaneIntellectMaestro1061,answerArcaneIntellectMaestro1061,
 advanceArcaneIntellect1061,scopedArcaneIntellectStaffEcho1061,
 animalSpeechStart1061,animalSpeechReply1061,animalSpeechMaestro1061,animalSpeechPrivate1061,animalSpeechReceipts1061,currentAnimalSpeech1061,preserveAnimalSpeech1061,startAnimalSpeech1061,answerAnimalSpeech1061,answerAnimalSpeechMaestro1061,lungingStrikeRubblePlan1061,enterLungingStrikeRubble1061,ordinaryFreeMoves1061,cardMoveFogChoice1061,eagleEyeMaestroOp1061,answerEagleEyeMaestro1061,preserveEagleEye1061,eagleEyeStart1061,eagleEyeOrder1061,eagleEyePrivateKey1061,eagleEyeReceipts1061,eagleEyeBenefits1061,currentEagleEye1061,startEagleEye1061,orderEagleEye1061,arcaneIntellectCastOp1061,arcaneIntellectDiscardOp1061,arcaneIntellectReceipts1061,ordinaryHostedArcaneIntellect1061,timeStopArcaneIntellect1061,arcaneIntellectTargets1061,currentArcaneIntellect1061,arcaneIntellectChoices1061,drawArcaneIntellect1061,discardArcaneIntellect1061,placeWorldrootAwakening,preserveWorldrootAwakening,worldrootAwakeningOp,worldrootAwakeningReceipt,rowanQuarryField,rowanQuarry,rowanMarkTargets,preserveRowanQuarry,rowanAttackQuote,settleRowanAttack,createOpeningTargets,distractingTuneTargets1061,rallyTargets,spiritSnareTargets,curseOfFrailtyTyped1061,CARDS,isKaelSupport1061,isSeraphineSupport1061,seraphineSupportRecipients1061,isMoveCard,caveInMovementCard,moveCardDestinations,isSecondMoveCardChoice1061,secondMoveCardDestinations1061,moveCardSettlementPending1061,isDashingAssaultChoice1061,dashingAssaultAttack1061,dashingAssaultReturn1061,dashingAssaultAttackTargets1061,dashingAssaultReturnMoves1061,graveMarchServants,HARMFUL,body,position,alive,chaliceRestBonus,neighbors,constructs,choices,mechanicalTrapSites1061,harmful,removable,removableHarmfulStatuses,veteransResolveConditions,cleansingSmokeConditions,cleansingSmokeTargets,breakFreeConditions,breakFreeStartCards,settleBreakFreeStart,consecrated,isConsecratingAttack,prayerOfShelter,preservePrayerOfShelter,createConsecratedGround,sanctuaryCard,sanctuaryGroups,sanctuaryPlay,sanctuaryArmor,divineShield1061,divineShieldOffer1061,elaraDefenses,elaraDefenseCard,elaraDefenseGroups,elaraDefensePlay,aegisFloor,finishAegis,preview,playCard,moveError,continueRocketBoots,takeRocketBootsBonus,perfectFinaleUsed,perfectFinaleMoves,stormBladesMoves,stormBladesAdvance,abilityMoves,attackMoveCard1061,attackMoveCardDestinations1061,offerAttackMoveCard1061,judgmentCardId1061,judgmentChoiceType1061,judgmentDrawTarget1061,judgmentAllies1061,settleJudgment1061,lyraStrikeMoves1061,lyraStrikeFollowUp1061,isLyraStrikeMove1061,offerLyraStrikeMove1061,advanceAbilityMove,perfectFinaleTargets,perfectFinaleFootworkMoves,perfectFinaleReceipt,perfectFinaleAttackFrame,perfectFinaleAttack,recordPerfectFinaleAttack,continuePerfectFinale,perfectFinaleSweepAvailable,permitPerfectFinaleSweep,markPerfectFinaleSweep,preservePerfectFinale,grandReceipt,completeGrand,MIRA_ATTACKS,miraTargets,miraTarget,miraAttackPlan,stormgateTempestEntry,q060TempestEntry,entryPassives,makeEntryReceipt,completeEntry,expireOnHeroStart,passiveChoices,livingArrowAllies,livingArrowBloom,hasPending,holyInsightContext1061,preserveHolyInsight1061,purificationOptions1061,battleRoarReceipt1061,battleRoarBonus1061,expireBattleRoar1061,preserveBattleRoar1061,tauntingSaluteTargets1061,tauntingSaluteReceipt1061,spendTauntingSalute1061,expireTauntingSalute1061,preserveTauntingSalute1061,warpathReceipt1061,takeWarpath1061,expireWarpath1061,preserveWarpath1061,rousingVerseTargets1061,currentRousingVerse1061,replyRousingVerse1061,preserveRousingVerse1061,rousingVerseReceipts1061,rousingVerseReplyOp1061,restorationField1061,restorationReceipts1061,isRestorationCard1061,currentRestoration1061,restorationOffer1061,beginRestoration1061,replyRestoration1061,resolveChoice,heal,grantSteadfastPrayer1061,draw,isKaelAttackCard1061,kaelAttackCardCost1061,innerFocusKeepsTurn1061,perfectFormAttackPlan,settlePerfectFormAttack,grant,removeCondition,reconcile,fireTurret,defeat,preserveCanonical,preserveConsumed,rallyingPresenceUses,rallyingEncounter,rallyingPresenceState,rallyingPresence,preserveRallyingPresence,morningstarTarget,divineResolve,divineResolveEncounter,preserveDivineResolve};
});
