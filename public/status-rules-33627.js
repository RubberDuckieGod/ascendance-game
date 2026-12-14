// Shared activation rules. Bleeding's timing is the user's explicit 3.36.27 rule;
// Poisoned, Burning and Regenerating follow the authored Status Effects sheet.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ascStatusRules33627=api})(globalThis,()=>{
'use strict';
const TEXT={
 Bleeding:'Suffer 1 damage at the start of your activation. Bleeding remains until removed.',
 Poisoned:'Suffer 1 damage at the start of your activation. Poisoned remains until removed.',
 Burning:'Suffer 1 damage at the end of your activation. Burning remains until removed.',
 Regenerating:'Recover 1 Health at the start of your activation, up to maximum Health. Regenerating remains until removed.',
 Slowed:'Lose 1 Action during your activation, minimum 1 Action. Enemies have 1 less Movement.'
};
const definitions=typeof module==='object'&&module.exports?require('./status-reference-33628.js'):globalThis.ascStatusDefinitions33628;
for(const row of definitions.rows)if(!['Bleeding','Slowed'].includes(row.Name))TEXT[row.Name]=row.Effect;
const name=c=>{const raw=typeof c==='string'?c:c?.name||definitions.byId[c?.id]?.Name,n=definitions.byId[raw]?.Name||raw;return n==='Stealthed'?'Stealth':n};
const conditions=unit=>Array.isArray(unit?.conditions)?unit.conditions:[];
const has=(unit,status)=>conditions(unit).some(c=>name(c)===name(status));
// Preserve absent legacy flags during no-op cleanup; existing flags remain
// explicit false so multiplayer Hero diffs can publish concealment removal.
function remove(unit,status){if(!unit)return false;status=name(status);const before=conditions(unit),next=before.filter(c=>name(c)!==status),legacyFlag=status==='Stealth'&&!!unit.stealth||status==='Inspired'&&!!unit.inspired;unit.conditions=next;if(status==='Inspired')unit.inspired=false;if(status==='Stealth'&&Object.prototype.hasOwnProperty.call(unit,'stealth'))unit.stealth=false;if(status==='Regenerating')delete unit.wildGrowthRegenerating33627;if(unit.statusDurations33628)for(const key of Object.keys(unit.statusDurations33628))if(name(key)===status)delete unit.statusDurations33628[key];return next.length!==before.length||legacyFlag}
const body=(g,h)=>h==='Aldric'?g:h==='Lyra'?g?.lyra:h==='Seraphine'?g?.seraphine:g?.heroRuntimeStates?.[h]||g?.extraHeroes?.[h];
const position=(g,h)=>h==='Aldric'?g?.hero:body(g,h);
// v10.71: concealment is shared across every Hero storage layout and old saves.
// Vanish's separate printed protection still ends at the next activation.
const isConcealed=unit=>!!unit&&(!!unit.stealth||has(unit,'Stealth')||has(unit,'Hidden'));
const ignoresEngagement=isConcealed;
const offBoard=unit=>!!unit?.temporalStasis33611;
const canEnemyTarget=(g,h)=>{const unit=body(g,h);return !!unit&&Number(unit.hp)>0&&!offBoard(unit)&&!isConcealed(unit)&&!unit.vanishUntargetable};
function breakConcealment(unit){if(!unit)return false;const hidden=remove(unit,'Hidden'),stealth=remove(unit,'Stealth');return hidden||stealth}

// WE003's Wound is a Quest marker, never a Condition or damage event.
function woundActive(g,h){const c=g?.campaign,m=c?.wound1062;return c?.currentQuest==='Q010'&&!c.downtime&&!c.campaignEnded&&!['Completed','Failed','Retreated','Abandoned'].includes(c.questStatus?.Q010)&&m?.state==='active'&&Array.isArray(m.heroes)&&m.heroes.includes(h)}
function woundPending(g){const c=g?.campaign;if(!c||c.wound1062||c.activeEvent!=='WE003')return false;const n=['Q007','Q008','Q009'].filter(k=>c.questStatus?.[k]==='Completed').length;if(n>=2)return false;c.wound1062={state:'pending',heroes:[]};return true}
function woundSetup(before,g,quest){const c=g.campaign;if(!c)return false;const m=before?.campaign?.wound1062;
 if(m)c.wound1062=JSON.parse(JSON.stringify(m));else delete c.wound1062;
 if(quest!=='Q010'||m?.state!=='pending'){if(c.wound1062?.state==='active')c.wound1062={state:'consumed',heroes:[]};return false}
 c.wound1062={state:'active',heroes:[...(g.partyHeroes||[])]};woundReconcile(g);return true}
function woundReconcile(g){const c=g?.campaign,m=c?.wound1062;if(m?.state!=='active')return false;
 if(c.currentQuest!=='Q010'||c.downtime||c.campaignEnded||['Completed','Failed','Retreated','Abandoned'].includes(c.questStatus?.Q010)){c.wound1062={state:'consumed',heroes:[]};return true}
 let changed=false;for(const h of m.heroes||[]){const b=body(g,h);if(b&&Number(b.hp)>maxHp(g,h)){b.hp=maxHp(g,h);changed=true}}return changed}
function woundPreserve(before,next){if(!next?.campaign)return;const m=before?.campaign?.wound1062;if(m)next.campaign.wound1062=JSON.parse(JSON.stringify(m));else delete next.campaign.wound1062;
 // The existing phase worker can advance WE003 without the separate World Event command.
 if(!m&&before?.campaign?.activeEvent==='WE003'&&next.campaign.activeEvent==='WE004'){const c=JSON.parse(JSON.stringify(before.campaign));c.questStatus={...c.questStatus,...next.campaign.questStatus};const prior={campaign:c};if(woundPending(prior))next.campaign.wound1062=prior.campaign.wound1062}
 woundReconcile(next)}
function maxHp(g,h){const b=body(g,h),base=Number(b?.maxHp||({Aldric:12,Lyra:8,Seraphine:11}[h])||b?.hp||0),equipped=Object.values(g?.equipped?.[h]||{}).flat();const total=base+(equipped.includes('EQ097')?2:0);return woundActive(g,h)?Math.max(1,total-1):total}
function activationToken(g,h){return `${g?.campaign?.instanceId32537||''}:${g?.campaign?.currentQuest||''}:${Number(g?.round||1)}:${h}:${Number(g?.roomAuthority3300?.startSeqByHero?.[h]||g?.heroAbilityRuntime3362?.counters?.['turn:'+h]||1)}`}
function questRoundScope(g){
 const c=g?.campaign;
 return JSON.stringify([c?.instanceId32537,c?.currentQuest,c?.day,c?.questAttempt??c?.attempt,g?.questTransitionAuthority33626?.epoch??0,g?.round]);
}
function smokeTurn(g,pausedOwner=null){
 if(g?.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded)return null;
 const room=g.roomAuthority3300,h=room?(room.turnHero||pausedOwner):g.activeHero;
 if(!h||!(g.partyHeroes||[]).includes(h)||g.passedHeroes32521?.[h]||room&&(room.resolving||room.round!==g.round||!room.started?.[h]))return null;
 const unit=body(g,h),activation=unit?.statusActivation33627;
 return Number(unit?.hp)>0&&activation?.start&&activation.start!==activation.end?{hero:h,token:activation.start,round:g.round,scope:questRoundScope(g)}:null;
}
function matchesSmoke(smoke,turn){
 return !!turn&&smoke.hero===turn.hero&&smoke.token===turn.token&&smoke.scope===turn.scope;
}
function smokeAllowsMove(g,tile){
 const smoke=tile?.smokeBombTurn1061;
 return !!smoke&&matchesSmoke(smoke,smokeTurn(g));
}
function placeSmoke(g,tile){
 const turn=smokeTurn(g);if(!turn||!tile)return false;
 delete tile.smokeBombRound;tile.smokeBombTurn1061=turn;return true;
}
function expireSmoke(g,hero,token){
 for(const tile of Object.values(g?.tiles||{})){
  const smoke=tile.smokeBombTurn1061;
  if(smoke?.hero===hero&&(token===undefined||smoke.token===token))delete tile.smokeBombTurn1061;
 }
}
function preserveSmoke(before,next){
 const same=!!before&&!!next&&questRoundScope(before)===questRoundScope(next);
 for(const [key,tile]of Object.entries(next?.tiles||{})){
  const prior=before?.tiles?.[key],smoke=prior?.smokeBombTurn1061;delete tile.smokeBombRound;
  // Rejoining can pause a turn. Preserve its receipt without granting movement while paused.
  if(same&&prior?.id===tile.id&&smoke&&matchesSmoke(smoke,smokeTurn(before,smoke.hero)))tile.smokeBombTurn1061={...smoke};
  else delete tile.smokeBombTurn1061;
 }
}
const shamanicMarkingsField='shamanicMarkings1061';
const shamanicMarkingsStatuses=new Set(['Burning','Poisoned','Weakened']);
function shamanicMarkingsReceipt(g){
 if(!g?.campaign?.currentQuest||g.campaign.downtime||g.campaign.campaignEnded)return null;
 const round=Number(g.round),scope=questRoundScope(g),receipt=g[shamanicMarkingsField];
 if(receipt)return receipt.round===round&&receipt.scope===scope?receipt:null;
 if(Number(g.searchConditionWardRound)===round&&g.partySearchDiscard1058?.some(card=>card?.id==='SD092'))return {round,scope};
 return null;
}
function grantShamanicMarkings(g){
 g[shamanicMarkingsField]={round:Number(g.round),scope:questRoundScope(g)};
 delete g.searchConditionWardRound;
}
function preserveShamanicMarkings(before,next){
 const receipt=shamanicMarkingsReceipt(before);
 if(receipt?.scope===questRoundScope(next)&&!next.campaign?.downtime&&!next.campaign?.campaignEnded)
  next[shamanicMarkingsField]={...receipt};
 else delete next[shamanicMarkingsField];
 delete next.searchConditionWardRound;
}
function takeShamanicMarkings(g,hero,status){
 const unit=body(g,hero);
 if(!shamanicMarkingsStatuses.has(status)||!g?.partyHeroes?.includes(hero)||Number(unit?.hp)<=0||offBoard(unit)||!shamanicMarkingsReceipt(g))return false;
 delete g[shamanicMarkingsField];
 delete g.searchConditionWardRound;
 return true;
}
const preparedPositionField='preparedPosition1061';
function preparedPositionReceipt(g,tileKey){
 const tile=g?.tiles?.[tileKey],receipt=tile?.[preparedPositionField];
 return g?.campaign?.currentQuest&&!g.campaign.downtime&&!g.campaign.campaignEnded&&tile&&tile.revealed!==false&&
  !tile.unrevealed&&!tile.faceDown&&receipt?.scope===questRoundScope(g)&&receipt.round===g.round&&
  Array.isArray(receipt.used)?receipt:null;
}
function grantPreparedPosition(g,tileKey){
 const tile=g?.tiles?.[tileKey];
 if(!tile)return false;
 tile[preparedPositionField]=preparedPositionReceipt(g,tileKey)||{scope:questRoundScope(g),round:g.round,used:[]};
 delete tile.searchArmorBuffRound;
 return true;
}
function preparedPositionKey(g,hero){
 const at=position(g,hero);
 return at?`${at.x},${at.y}`:null;
}
function preparedPositionArmor(g,hero,{armorSuppressed=false}={}){
 const unit=body(g,hero),location=preparedPositionKey(g,hero),receipt=preparedPositionReceipt(g,location);
 return !armorSuppressed&&Number(unit?.hp)>0&&!offBoard(unit)&&g.partyHeroes?.includes(hero)&&receipt&&!receipt.used.includes(hero)?1:0;
}
function takePreparedPosition(g,hero,tileKey,damage){
 const receipt=preparedPositionReceipt(g,tileKey);
 if(!receipt||!g.partyHeroes?.includes(hero)||preparedPositionKey(g,hero)!==tileKey||!(damage>0)||receipt.used.includes(hero))return false;
 receipt.used.push(hero);
 return true;
}
function preservePreparedPosition(before,next,{phaseResult=false,freshAttempt=false}={}){
 for(const [key,tile] of Object.entries(next?.tiles||{})){
  const prior=freshAttempt?null:preparedPositionReceipt(before,key),projected=preparedPositionReceipt(next,key);
  delete tile.searchArmorBuffRound;
  if(!prior||prior.scope!==questRoundScope(next)||before.tiles[key].id!==tile.id){
   delete tile[preparedPositionField];
   continue;
  }
  const used=(before.partyHeroes||[]).filter(hero=>prior.used.includes(hero)||phaseResult&&projected?.used.includes(hero)&&
   preparedPositionKey(before,hero)===key&&preparedPositionKey(next,hero)===key&&Number(body(before,hero)?.hp)>Number(body(next,hero)?.hp));
  tile[preparedPositionField]={...prior,used};
 }
}
function receipt(unit,stage,token){
 if(!unit||token==null||token==='')throw Error('A unit and activation token are required for status resolution.');
 const ledger=unit.statusActivation33627??={};if(ledger[stage]===String(token))return false;
 ledger[stage]=String(token);return true;
}
function recordApplication(unit,status,options={}){
 const n=name(status),definition=definitions.byName[n];if(!unit||!definition)return false;
 const value={appliedToken:options.token??unit.statusActivation33627?.start??null,round:Number(options.round??0),duration:String(options.duration||definition.Duration||'')};
 if(options.source)value.source=options.source;
 if(options.sourceHero)value.sourceHero=options.sourceHero;if(options.sourceToken!=null)value.sourceToken=options.sourceToken;
 const all=unit.statusDurations33628??={},changed=JSON.stringify(all[n])!==JSON.stringify(value);all[n]=value;return changed;
}
// A non-stacking Condition can outlive several independent grants. Keep each
// source's expiry rather than replacing a permanent or longer-lived grant.
function recordTemporaryApplication(unit,status,options={}){
 const n=name(status),definition=definitions.byName[n];if(!unit||!definition||!has(unit,n))return false;
 const source=String(options.source||'');if(!source)throw Error('A temporary status grant needs a source.');
 const all=unit.statusDurations33628??={},prior=options.wasPresent?all[n]:null;
 const base=prior?Object.fromEntries(Object.entries(prior).filter(([key])=>key!=='sources')):options.wasPresent?{appliedToken:unit.statusActivation33627?.start??null,round:Number(options.round||0),duration:String(definition.Duration||'Until removed.')} :null;
 const entries=options.wasPresent?(Array.isArray(prior?.sources)?prior.sources.map(entry=>({...entry})):base?[base]:[]):[];
 const next={source,appliedToken:options.token??unit.statusActivation33627?.start??null,round:Number(options.round||0),duration:String(options.duration||'')};
 if(options.sourceHero)next.sourceHero=options.sourceHero;
 if(!next.duration)throw Error('A temporary status grant needs its printed duration.');
 const sources=entries.filter(entry=>entry.source!==source).concat(next);
 all[n]={...(base||next),sources};return true;
}
function markedAttackBonus1061(g,hero,enemy){
 if(!has(enemy,'Marked'))return 0;
 if(Number(enemy.markedUntilRound||0)>=Number(g.round))return 1;
 const status=enemy.statusDurations33628?.Marked,sources=status?.sources||[status];
 return Number(hero==='Rowan'&&sources.some(entry=>entry?.source==='H005-020'&&Number(entry.round)===Number(g.round)));
}
function inspiredSource1061(unit,sourceIds){
 const inspired=unit?.statusDurations33628?.Inspired;
 const sources=Array.isArray(inspired?.sources)?inspired.sources:[inspired];
 return has(unit,'Inspired')&&sources.some(source=>sourceIds.includes(source?.source));
}
const rallyInspiration=unit=>inspiredSource1061(unit,['H001-012']);
const rolloverInspiration1061=unit=>inspiredSource1061(unit,['H001-012','H006-020']);
const printedAttackStatuses=Object.freeze({
 'H004-006':'Burning','H005-003':'Rooted','H007-002':'Rooted','H008-001':'Shaken','H008-003':'Weakened',
 'H009-002':'Stunned','H010-003':'Shocked','H013-002':'Weakened','H016-003':'Rooted'
});
function printedAttackStatus(cardId){return Object.hasOwn(printedAttackStatuses,cardId)?printedAttackStatuses[cardId]:null}
function recordPrintedAttackStatus(unit,cardId,{round,wasPresent}){
 const status=printedAttackStatus(cardId);
 if(cardId==='H004-006'&&has(unit,status))
  return recordApplication(unit,status,{source:cardId,round,duration:'At the start of its next activation, it suffers 1 damage, then remove Burning.'});
 return status&&recordTemporaryApplication(unit,status,{source:cardId,round,wasPresent,
  duration:['H007-002','H010-003'].includes(cardId)?definitions.byName[status].Duration:'Until the end of its next activation.'});
}
function ensureDurations(unit,options={}){
 for(const c of conditions(unit)){const n=name(c);if(!unit.statusDurations33628?.[n])recordApplication(unit,n,options)}
}
function durationEnded(meta,stage,options){
 const duration=String(meta.duration||'').toLowerCase().replace(/\s+/g,' ');
 if(stage==='rest')return /^until you rest\b/.test(duration);
 if(stage==='end'&&/^until (?:the )?end of (?:its |your )?(?:current )?activation\.?$/.test(duration))return !meta.appliedToken||String(meta.appliedToken)===String(options.token??'');
 if(stage==='start'&&/until (?:the )?start of (?:your )?next (?:turn|activation)/.test(duration))return String(meta.appliedToken??'')!==String(options.token??'');
 if(stage==='end'&&/until (?:the )?end of (?:your |its )?next (?:turn|activation)/.test(duration))return String(meta.appliedToken??'')!==String(options.token??'');
 if(stage==='end'&&/(?:until|or) (?:the )?end of (?:your )?(?:current )?turn/.test(duration)&&!duration.includes('next'))return true;
 return stage==='round'&&/(?:until|or) (?:the )?end of (?:the )?round/.test(duration)&&meta.round<=Number(options.round);
}
function expire(unit,stage,options={}){
 const removed=[];for(const c of [...conditions(unit)]){
  const n=name(c),meta=unit.statusDurations33628?.[n];if(!meta)continue;
  const expires=entry=>stage==='source'?!!options.source&&entry.source===options.source:
   (!options.source||entry.source===options.source)&&durationEnded(entry,stage,options);
  if(Array.isArray(meta.sources)){
   const active=meta.sources.filter(entry=>!expires(entry));
   if(active.length){if(active.length!==meta.sources.length)unit.statusDurations33628[n]={...active[active.length-1],sources:active};continue}
  }else if(!expires(meta))continue;
  remove(unit,n);removed.push({status:n,kind:'remove'});
 }return removed;
}
function expireRound(g,round){
 if(Number(g[shamanicMarkingsField]?.round)<=round)delete g[shamanicMarkingsField];
 if(Number(g.searchConditionWardRound)<=round)delete g.searchConditionWardRound;
 for(const tile of Object.values(g.tiles||{}))if(Number(tile[preparedPositionField]?.round)<=round)delete tile[preparedPositionField];
 const events=[];for(const h of g.partyHeroes||[])events.push(...expire(body(g,h),'round',{round}));
 for(const t of Object.values(g.tiles||{}))for(const en of t.enemies||[])events.push(...expire(en,'round',{round}));return events;
}
const recoveryScopes=new WeakMap();
function withRecovery(unit,callback){
 const previous=recoveryScopes.get(unit),scope={remaining:has(unit,'Withered')?1:Infinity};recoveryScopes.set(unit,scope);
 try{return callback()}finally{if(previous)recoveryScopes.set(unit,previous);else recoveryScopes.delete(unit)}
}
// The synchronous legacy healing wrappers can nest on the same Hero.
const healingOwners=new WeakMap();
function withHealingOwner(game,hero,owner,heal){
 const unit=body(game,hero);
 if(!unit)return heal();
 const previous=healingOwners.get(unit);
 healingOwners.set(unit,owner);
 try{return heal()}finally{
  if(previous===undefined)healingOwners.delete(unit);
  else healingOwners.set(unit,previous);
 }
}
function currentHealingOwner(game,hero){
 return healingOwners.get(body(game,hero));
}
let recoveryInterceptor1074=null;
function setRecoveryInterceptor1074(fn){recoveryInterceptor1074=typeof fn==='function'?fn:null}
const eclipseRecoveryField='eclipseRecovery1061';
function eclipseRecoveryScope(game){
 const c=game?.campaign,quest=c?.currentQuest;
 const event=quest==='Q072'?'WE024':['Q067','Q068','Q069'].includes(quest)?'WE023':null;
 if(!event||c.activeEvent!==event||c.downtime||c.campaignEnded)return null;
 return JSON.stringify([c.instanceId32537||'',event,quest,c.questAttempt??0,c.day??0,game.questTransitionAuthority33626?.epoch??0]);
}
function eclipseRecoveryReceipt(game){
 const saved=game?.campaign?.[eclipseRecoveryField],scope=eclipseRecoveryScope(game);
 return scope&&saved?.scope===scope&&saved.round===game.round?saved:null;
}
function eclipseRecovery(game,hero,amount,log){
 const scope=eclipseRecoveryScope(game),c=game?.campaign,track=Number(c?.c6Sunfall??2);
 if(!amount||!scope||![6,7].includes(track)||!game.partyHeroes?.includes(hero))return amount;
 const p=position(game,hero),t=p&&game.tiles?.[`${p.x},${p.y}`];
 if(!t||t.revealed===false||t.unrevealed||t.faceDown||!/\b(?:Desert|Solar)\b/i.test([t.name,t.terrain,t.type,t.traits,t.keywords].flat().join(' ')))return amount;
 let receipt=eclipseRecoveryReceipt(game);
 if(!receipt){
  const legacy=!c[eclipseRecoveryField]&&c.activeEvent==='WE023'?c.parity3360?.round:null;
  receipt=c[eclipseRecoveryField]={scope,round:game.round,
   heroes:game.partyHeroes.filter(id=>legacy?.[`sunHeal:${game.round}:${id}`]===true),prism:legacy?.[`prism:${game.round}`]===true};
 }
 if(receipt.heroes.includes(hero))return amount;
 receipt.heroes.push(hero);
 const prism=(game.partyQuestItems||[]).some(item=>item==='LT188'||item?.id==='LT188'&&(item.qty==null||Number(item.qty)>0));
 if(prism&&!receipt.prism){
  receipt.prism=true;
  log?.('First Dawn Prism cancels the Eclipse Pressure recovery reduction.');
  return amount;
 }
 log?.('Eclipse Pressure reduces the first Desert or Solar recovery by 1.');
 return amount-1;
}
function preserveEclipseRecovery(before,next){
 const previous=eclipseRecoveryReceipt(before),incoming=eclipseRecoveryReceipt(next);
 if(!previous||previous.scope!==eclipseRecoveryScope(next)||previous.round!==next.round)return;
 next.campaign[eclipseRecoveryField]={scope:previous.scope,round:previous.round,
  heroes:[...new Set([...previous.heroes,...(incoming?.heroes||[])])],prism:previous.prism||incoming?.prism===true};
}
function wolfPackRecoveryBlocked(g,h){
 if(!h||!g?.wolfPackDefeatLosses1061||Number(body(g,h)?.hp)!==0)return false;
 const rule=typeof module==='object'&&module.exports?require('./encounter-effects-v1070.js'):globalThis.ascEncounterEffects1070;
 return !!rule?.pendingWolfPackLoss(g,h)&&rule.wolfPackConsumables(g,h).length>0;
}
function recoveryAmount(unit,amount,options={}){
 if(offBoard(unit)||wolfPackRecoveryBlocked(options.game,options.hero))return 0;
 let value=Math.max(0,Number(amount)||0),capacity=Math.max(0,Number(options.capacity??Infinity));
 const turnRestriction=options.outsideQuest!==true&&(unit?.noHealUntilTurnEnd||options.round!=null&&unit?.noHealUntilRound===options.round);
 if(!value||!capacity||turnRestriction)return 0;
 if(has(unit,'Diseased'))value=Math.max(0,value-1);
 if(has(unit,'Scorched')){value=Math.max(0,value-1);remove(unit,'Scorched')}
 const scope=recoveryScopes.get(unit);if(has(unit,'Withered'))value=Math.min(value,scope?.remaining??1);
 value=Math.min(value,capacity);if(value&&recoveryInterceptor1074)value=Math.max(0,Math.min(value,Number(recoveryInterceptor1074(unit,value,options))||0));
 if(!options.outsideQuest){
  const {game,hero}=options;
  if(value&&hero&&game?.beastEncounterRewards1061){
   const encounters=typeof module==='object'&&module.exports?require('./encounter-effects-v1070.js'):globalThis.ascEncounterEffects1070;
   value=encounters?.fungalBloomRecovery?.(game,hero,value)??value;
  }
  value=eclipseRecovery(game,hero,value,options.log);
 }
 if(scope&&has(unit,'Withered'))scope.remaining-=value;return value;
}
function additionalActions(unit,amount){
 const n=Math.max(0,Number(amount)||0);if(!n||has(unit,'Exhausted'))return 0;if(has(unit,'Shocked')){remove(unit,'Shocked');return 0}return n;
}
const ascendantWillField1061='ascendantWill1061';
const ascendantWillLegacy1061='eq110:round';
function ascendantWillZones1061(g,hero){
 const prefix={Aldric:'hero',Lyra:'lyra',Seraphine:'seraphine'}[hero];
 return prefix?{hand:g?.[prefix+'Hand'],discard:g?.[prefix+'Discard']}:body(g,hero)||{};
}
function ascendantWillTurn1061(g,hero){
 const unit=body(g,hero),turn=g?.roomAuthority3300;
 return g?.phase==='Hero Phase'&&!g.campaign?.downtime&&!g.campaign?.campaignEnded&&
  (g.partyHeroes||[]).includes(hero)&&Number(unit?.hp)>0&&!offBoard(unit)&&!g.passedHeroes32521?.[hero]&&
  (turn?turn.turnHero===hero&&!turn.resolving&&!turn.passed?.[hero]:g.activeHero===hero)&&
  Array.isArray(g.equipped?.[hero]?.Accessory)&&g.equipped[hero].Accessory.includes('EQ110');
}
function ascendantWillCurrent1061(g){
 const receipt=g?.[ascendantWillField1061];
 return receipt?.scope===questRoundScope(g)&&receipt.used?receipt:null;
}
function ascendantWillPrepare1061(g,hero,card){
 if(!card?.uid||card.cost!==2||card.speed!=='Action'||!ascendantWillTurn1061(g,hero)||
    ascendantWillCurrent1061(g)?.used[hero]||body(g,hero)?.equipmentLoot33612?.[ascendantWillLegacy1061]===Number(g.round))return null;
 const {hand}=ascendantWillZones1061(g,hero);
 const held=(hand||[]).filter(row=>row.uid===card.uid);
 if(held.length!==1||held[0].id!==card.id||held[0].cost!==2||held[0].speed!=='Action')return null;
 return {hero,cardId:card.id,cardUid:card.uid,scope:questRoundScope(g),turn:activationToken(g,hero)};
}
function ascendantWillSettle1061(g,claim,paid){
 if(!claim||paid!==2)return null;
 const {hero,cardId,cardUid,scope,turn}=claim,unit=body(g,hero),existing=ascendantWillCurrent1061(g);
 const actions=Number(unit?.actions);
 if(!ascendantWillTurn1061(g,hero)||scope!==questRoundScope(g)||turn!==activationToken(g,hero)||
    existing?.used[hero]||unit.equipmentLoot33612?.[ascendantWillLegacy1061]===Number(g.round)||
    !Number.isSafeInteger(actions)||actions<0||actions>=3)return null;
 const {hand,discard}=ascendantWillZones1061(g,hero);
 if((hand||[]).some(row=>row.uid===cardUid)||(discard||[]).filter(row=>row.uid===cardUid&&row.id===cardId).length!==1)return null;
 const store=existing||(g[ascendantWillField1061]={scope,used:{}});
 const gained=additionalActions(unit,1);
 store.used[hero]={cardUid,gained};
 unit.actions=actions+gained;
 return store.used[hero];
}
function preserveAscendantWill1061(before,next,{freshAttempt=false}={}){
 const sameRound=!freshAttempt&&questRoundScope(before)===questRoundScope(next);
 const used=sameRound?{...ascendantWillCurrent1061(before)?.used}:{};
 for(const hero of next.partyHeroes||[]){
  const legacy=body(next,hero)?.equipmentLoot33612;
  if(sameRound&&body(before,hero)?.equipmentLoot33612?.[ascendantWillLegacy1061]===Number(before.round))
   used[hero]??={legacy:true};
  if(legacy)delete legacy[ascendantWillLegacy1061];
 }
 if(Object.keys(used).length)next[ascendantWillField1061]={scope:questRoundScope(next),used};
 else delete next[ascendantWillField1061];
}
function result(unit,options,events=[],duplicate=false){const hp=Math.max(0,Number(unit?.hp)||0),stunned=has(unit,'Stunned');return {duplicate,events,hp,alive:hp>0,stunned,actions:hp<=0||stunned?0:Math.max(1,Number(options.baseActions??3)-Number(has(unit,'Slowed'))+Number(options.startActionDelta||0))}}
function stampCondition(unit,status,patch){
 unit.conditions=conditions(unit).map(c=>name(c)===status?{...(typeof c==='object'?c:{}),name:status,...patch}:c);
}
function attackEffects(unit,options={}){
 const mods={bonus:0,post:0},round=Number(options.round||0),token=String(options.token||'round:'+round),get=n=>conditions(unit).find(c=>name(c)===n);
 const shaken=get('Shaken'),blessed=get('Blessed'),rallied=get('Rallied');
 if(shaken&&(typeof shaken!=='object'||shaken.usedRound!==round)){mods.bonus--;stampCondition(unit,'Shaken',{usedRound:round})}
 if(blessed&&(typeof blessed!=='object'||blessed.usedRound!==round)){mods.bonus++;stampCondition(unit,'Blessed',{usedRound:round})}
 if(rallied&&options.alliedHere&&(typeof rallied!=='object'||rallied.usedToken!==token)){mods.bonus++;stampCondition(unit,'Rallied',{usedToken:token})}
 if(has(unit,'Empowered')){mods.bonus+=2;remove(unit,'Empowered')}
 if(has(unit,'Focused')&&(has(unit,'Weakened')||has(unit,'Restrained')||has(unit,'Staggered')||shaken&&(typeof shaken!=='object'||shaken.usedRound!==round))){mods.bonus++;remove(unit,'Focused')}
 const frenzy=get('Frenzied');if(frenzy&&typeof frenzy==='object'&&frenzy.ready){mods.bonus++;remove(unit,'Frenzied')}
 if(!options.preserveConcealment)breakConcealment(unit);
 remove(unit,'Camouflaged');return mods;
}
function killEffects(unit,options={}){
 if(has(unit,'Frenzied'))stampCondition(unit,'Frenzied',{ready:true});
 const blood=conditions(unit).find(c=>name(c)==='Bloodthirsty'),token=String(options.token||'round:'+Number(options.round||0));
 if(blood&&(typeof blood!=='object'||blood.usedToken!==token)){stampCondition(unit,'Bloodthirsty',{usedToken:token});return {heal:1}}return {heal:0};
}
function trailwiseReady(g,hero,{encounter,unavoidable=false}={}){
 const unit=body(g,hero);
 return !unavoidable&&!!encounter&&g.partyHeroes?.includes(hero)&&unit?.hp>0&&
  g.equipped?.[hero]?.Armor==='EQ085'&&unit.equipmentLoot33612?.eq085Enc!==encounter&&
  unit.equipmentLoot33612?.eq085CombatEnc!==encounter;
}
function trailwiseDamage(g,hero,amount,{encounter,unavoidable,log}={}){
 if(!(amount>0)||!trailwiseReady(g,hero,{encounter,unavoidable}))return amount;
 const spent=body(g,hero).equipmentLoot33612??={},combat=g.activeEncounter320?.token;
 // A separately resolved Hazard can arrive while a combat encounter stays open.
 if(combat&&spent.eq085Enc===combat)spent.eq085CombatEnc=combat;
 else if(!combat||spent.eq085CombatEnc!==combat)delete spent.eq085CombatEnc;
 spent.eq085Enc=encounter;
 log?.("Warden's Hide — Trailwise: first Hazard damage ignored.");
 return 0;
}
const damageDefense1061={
 EQ077:{slot:'Shield',legacy:'eq077:round'},
 EQ081:{slot:'Armor'},
 EQ083:{slot:'Armor',legacy:'eq083:round'},
 EQ087:{slot:'Armor',legacy:'eq087:round'},
 EQ092:{slot:'Armor',legacy:'eq092:round'},
 EQ096:{slot:'Armor'},
 EQ135:{slot:'Armor'},
 EQ137:{slot:'Armor',legacy:'eq137:round'},
};
const damageDefenseEquipped1061=(game,hero,id)=>game.equipped?.[hero]?.[damageDefense1061[id]?.slot]===id;
function armorDefenseScope1061(g){
 const c=g?.campaign||{};
 return JSON.stringify([c.instanceId32537??'',c.currentQuest??'',c.questAttempt??c.attempt??'',g?.questTransitionAuthority33626?.epoch??g?.partyResourceEpoch1058??0]);
}
const holdFastField1061='holdFast1061',holdFastSource1061='H001-014';
function holdFast1061(g){
 const receipt=g?.[holdFastField1061];
 return receipt?.scope===armorDefenseScope1061(g)?receipt:null;
}
function startHoldFast1061(g,cardUid,heroes){
 g[holdFastField1061]={scope:armorDefenseScope1061(g),cardUid,
  recipients:Object.fromEntries(heroes.map(hero=>[hero,null]))};
}
function holdFastArmor1061(g,h){
 return Number(h!=='Aldric'&&g.partyHeroes?.includes(h)&&Object.hasOwn(holdFast1061(g)?.recipients||{},h));
}
function expireHoldFast1061(g){
 const affected=new Set([...(g.partyHeroes||[]),...Object.keys(holdFast1061(g)?.recipients||{})]);
 for(const hero of affected)expire(body(g,hero),'source',{source:holdFastSource1061});
 delete g[holdFastField1061];
}
function preserveHoldFast1061(before,next,{blocks=[]}={}){
 const receipt=holdFast1061(before);
 if(!receipt||receipt.scope!==armorDefenseScope1061(next)){delete next[holdFastField1061];return}
 const recipients={...receipt.recipients};
 for(const block of blocks)if(recipients[block.hero]===null)recipients[block.hero]=block;
 next[holdFastField1061]={...receipt,recipients};
}
function armorDefenseReady1061(g,h,id){
 const unit=body(g,h),rule=damageDefense1061[id],round=Number(g?.round);
 if(!rule||!Number.isSafeInteger(round)||!g.partyHeroes?.includes(h)||!(Number(unit?.hp)>0)||!damageDefenseEquipped1061(g,h,id))return false;
 const saved=unit.armorDefense1061,legacy=rule.legacy?unit.equipmentLoot33612?.[rule.legacy]:undefined;
 if(!saved)return legacy!==round;
 if(saved.scope!==armorDefenseScope1061(g))return true;
 return (saved.rounds?.[id]??(id==='EQ077'||id==='EQ137'?legacy:undefined))!==round;
}
const reinforcedDamageCards1061={Malachar:{'H011-012':1,'H011-019':1},Garruk:{'H012-002':1,'H012-012':1,'H012-019':2},Veyra:{'H013-012':1}};
function overchargedCastingDraw1061(before,after){
 if(!Array.isArray(before.deck)||!Array.isArray(after.deck)||before.deck.length<3||after.deck.length!==before.deck.length-3)return false;
 const kept=[...after.hand,...after.discard];
 return before.deck.slice(0,3).every(card=>kept.some(row=>row.uid===card.uid&&row.id===card.id))&&
  after.deck.every((card,index)=>card.uid===before.deck[index+3].uid&&card.id===before.deck[index+3].id);
}
function matchDiscardedAction1061(before,after,eligible){
 if(!Array.isArray(before?.hand)||!Array.isArray(after?.hand)||!Array.isArray(after?.discard))return null;
 return before.hand.find(card=>typeof card.uid==='string'&&card.speed==='Action'&&eligible(card)&&
  !before.discard?.some(row=>row.uid===card.uid)&&
  ![...after.hand,...(after.deck||[])].some(row=>row.uid===card.uid)&&
  after.discard.filter(row=>row.uid===card.uid).length===1&&
  after.discard.some(row=>row.uid===card.uid&&row.id===card.id&&row.speed===card.speed&&Number(row.cost)===Number(card.cost)))||null;
}
function reinforcedDamageCard1061(hero,before,after){
 return matchDiscardedAction1061(before,after,card=>reinforcedDamageCards1061[hero]?.[card.id]===Number(card.cost)&&
  (card.id!=='H011-019'||overchargedCastingDraw1061(before,after)));
}
function shortDeckOverchargedCard1061(before,after){
 if(!Array.isArray(before?.deck)||before.deck.length>=3)return null;
 return matchDiscardedAction1061(before,after,card=>card.id==='H011-019'&&Number(card.cost)===1);
}
function volatileMagicCard1061(before,after){
 return matchDiscardedAction1061(before,after,card=>card.id==='H011-015'&&Number(card.cost)===1);
}
function volatileMagicBonus1061(unit){
 if(unit?.volatileAfter!==true)return 0;
 const bonus=unit.volatileMagic1061?.bonus??3;
 return Number.isSafeInteger(bonus)&&bonus>0&&Number(unit.nextAttackBonus)>=bonus?bonus:0;
}
function normalizeVolatileMagic1061(unit){
 const bonus=volatileMagicBonus1061(unit);
 if(bonus<=3)return bonus;
 // Older saves can contain both copies’ bonuses in the generic accumulator.
 unit.nextAttackBonus-=bonus-3;
 unit.volatileMagic1061={...unit.volatileMagic1061,bonus:3};
 return 3;
}
function forgetVolatileMagic1061(unit){
 if(!unit)return;
 delete unit.volatileAfter;
 delete unit.volatileMagic1061;
}
function expireVolatileMagic1061(g,h){
 if(h!=='Malachar')return;
 const unit=body(g,h),bonus=volatileMagicBonus1061(unit);
 if(bonus)unit.nextAttackBonus-=bonus;
 forgetVolatileMagic1061(unit);
}
function liveVolatileMagic1061(g,h,unit){
 const owner=g.roomAuthority3300?g.roomAuthority3300.turnHero:g.activeHero;
 const turn=unit?.statusActivation33627;
 return g.phase==='Hero Phase'&&owner===h&&!g.passedHeroes32521?.[h]&&
  (!turn?.start||turn.start!==turn.end)&&
  (!unit?.volatileMagic1061||unit.volatileMagic1061.turn===activationToken(g,h));
}
function armVolatileMagic1061(g,h){
 const unit=h==='Malachar'&&body(g,h);
 if(!unit)return false;
 if(!liveVolatileMagic1061(g,h,unit))expireVolatileMagic1061(g,h);
 if(normalizeVolatileMagic1061(unit))return true;
 unit.volatileMagic1061={turn:activationToken(g,h),bonus:3};
 unit.volatileAfter=true;
 unit.nextAttackBonus=Number(unit.nextAttackBonus||0)+3;
 return true;
}
function takeVolatileMagic1061(g,h){
 if(h!=='Malachar')return false;
 const unit=body(g,h);
 if(!volatileMagicBonus1061(unit)||!liveVolatileMagic1061(g,h,unit)){
  expireVolatileMagic1061(g,h);
  return false;
 }
 // The Attack still reads the pending bonus from nextAttackBonus.
 normalizeVolatileMagic1061(unit);
 forgetVolatileMagic1061(unit);
 return true;
}
function preserveVolatileMagic1061(current,incoming){
 const unit=body(current,'Malachar'),next=body(incoming,'Malachar');
 if(!next||unit===next)return;
 const bonus=Math.min(3,volatileMagicBonus1061(unit));
 expireVolatileMagic1061(incoming,'Malachar');
 if(!bonus||!liveVolatileMagic1061(current,'Malachar',unit)||
    activationToken(current,'Malachar')!==activationToken(incoming,'Malachar'))return;
 next.volatileAfter=true;
 next.volatileMagic1061={turn:activationToken(incoming,'Malachar'),bonus};
 next.nextAttackBonus=Number(next.nextAttackBonus||0)+bonus;
}
const arcaneOverloadCosts1061={
 'H011-002':2,'H011-003':2,'H011-004':2,'H011-005':3,'H011-006':3,'H011-007':2,
 'H011-008':2,'H011-009':2,'H011-010':2,'H011-017':3,'H011-020':3,
};
function arcaneOverloadEligible1061(card){
 return !!card&&card.speed==='Action'&&arcaneOverloadCosts1061[card.id]===Number(card.cost);
}
function arcaneOverloadCard1061(before,after){
 return matchDiscardedAction1061(before,after,arcaneOverloadEligible1061);
}
function reinforcedUsed1061(g,h){
 const saved=body(g,h)?.armorDefense1061;
 return !!saved&&saved.scope===armorDefenseScope1061(g)&&saved.rounds?.EQ083===Number(g.round);
}
function recordArmorDefense1061(g,h,id,log){
 const unit=body(g,h),scope=armorDefenseScope1061(g),round=Number(g.round);
 const saved=unit.armorDefense1061;
 const rounds=saved?.scope===scope?{...saved.rounds}:{};
 if(!saved)for(const [armor,{legacy}] of Object.entries(damageDefense1061)){
  if(legacy&&unit.equipmentLoot33612?.[legacy]===round)rounds[armor]=round;
 }
 unit.armorDefense1061={scope,rounds:{...rounds,[id]:round}};
 if(id==='EQ077')log?.('Wooden Buckler — Quick Block: damage reduced by 1.');
 else if(id==='EQ081')log?.('Padded Gambeson — Layered Padding: reduced Physical damage by 1.');
 else if(id==='EQ003')log?.('Iron Longsword — Parry: reduced melee Attack damage by 1.');
 else if(id==='EQ083')log?.('Studded Leather — Reinforced: prevented 1 damage.');
 else if(id==='EQ092')log?.("Knight's Plate — Protector: reduced damage to an allied Hero by 1.");
 else if(id==='EQ096')log?.('Runed Battlerobes — Runic Ward: damage reduced by 2.');
 else if(id==='EQ135')log?.("Initiate's Robes — Spellguard: damage reduced by 1.");
 else if(id==='EQ137')log?.('Hardened Hide — Weathered: damage reduced by 1.');
 else log?.('Scale Mail — Overlapping Plates: reduced ranged Attack damage by 1.');
}
function weatheredDamage1061(g,hero,value,{weatheredSource1061=false,unavoidable=false,preventDamage,log}={}){
 if(!(value>0)||!weatheredSource1061||unavoidable||preventDamage===false||!armorDefenseReady1061(g,hero,'EQ137'))return value;
 recordArmorDefense1061(g,hero,'EQ137',log);
 return Math.max(0,value-1);
}
function heatSinkReduction1061(g,hero,value,sourceHero){
 const unit=body(g,hero),round=Number(g?.round);
 if(!(value>0)||!hero||hero!==sourceHero||!unit||!Number.isSafeInteger(round)||
    !g.equipped?.[hero]?.Accessory?.includes('EQ140'))return value;
 const key='eq140:round';
 if(unit.equipmentLoot33612?.[key]===round)return value;
 (unit.equipmentLoot33612??={})[key]=round;
 return Math.max(0,value-1);
}
function steadfastPrayerDamage1061(g,hero,value,{armorSuppressed=false,unavoidable=false,preventDamage,log}={}){
 const gear=body(g,hero)?.equipmentLoot33612,round=Number(g?.round);
 if(!(value>0)||armorSuppressed||unavoidable||preventDamage===false||!Number.isSafeInteger(round)||
    gear?.steadfastPrayerRound!==round)return value;
 delete gear.steadfastPrayerRound;
 log?.("Pilgrim's Holy Symbol — Steadfast Prayer: reduced damage by 1.");
 return Math.max(0,value-1);
}
const magicalDamageTypes1061=new Set(['magic','magical','elemental','arcane','fire','cold','frost','lightning','radiant','shadow']);
const magicalArmorReduction1061={EQ096:2,EQ135:1};
function magicalArmorUsed1061(g,hero,armor){
 const saved=body(g,hero)?.armorDefense1061;
 return !!saved&&saved.scope===armorDefenseScope1061(g)&&saved.rounds?.[armor]===Number(g.round);
}
function magicalArmorDamage1061(g,hero,value,options){
 const armor=g.equipped?.[hero]?.Armor,reduction=magicalArmorReduction1061[armor];
 if(!(value>0)||!reduction||options.unavoidable||!armorDefenseReady1061(g,hero,armor)||
    body(g,hero).equipmentLoot33612?.[`${armor.toLowerCase()}:round`]===Number(g.round))return value;
 const type=String(options.damageType||'').trim().toLowerCase(),source=options.enemyEffect1061;
 const natureWrath=type==='nature'&&source?.sourceId==='E031'&&source.ability==='E031.NaturesWrath';
 if(!magicalDamageTypes1061.has(type)&&!natureWrath)return value;
 recordArmorDefense1061(g,hero,armor,options.log);
 return Math.max(0,value-reduction);
}
function damageArmor1061(g,h,value,{unavoidable=false,log}={}){
 if(unavoidable||value!==1||!armorDefenseReady1061(g,h,'EQ083'))return value;
 recordArmorDefense1061(g,h,'EQ083',log);
 return 0;
}
function reduceScaleMail1061(g,h,value,{rangedAttack=false,armorSuppressed=false,unavoidable=false,log}={}){
 if(value<=0||!rangedAttack||armorSuppressed||unavoidable||!armorDefenseReady1061(g,h,'EQ087'))return value;
 recordArmorDefense1061(g,h,'EQ087',log);
 return Math.max(0,value-1);
}

function knightPlateProtectorReady1061(g,hero,{unavoidable=false}={}){
 const group=g?.partyHeroes||[],target=position(g,hero);
 if(unavoidable||!group.includes(hero)||!target)return;
 return group.find(other=>{
  if(other===hero||!armorDefenseReady1061(g,other,'EQ092'))return false;
  const unit=body(g,other),source=position(g,other);
  return !unit.removed&&!unit.lost&&!['Downed','Lost','Death','Dead'].includes(g.campaign?.heroFates?.[other]?.status)&&
   source?.x===target.x&&source.y===target.y;
 });
}
function knightPlateProtector1061(g,hero,value,options={}){
 if(!(value>0))return value;
 const protector=knightPlateProtectorReady1061(g,hero,options);
 if(!protector)return value;
 recordArmorDefense1061(g,protector,'EQ092',options.log);
 return value-1;
}
function directHeroDamage1061(g,hero,value,options={}){
 value=steadfastPrayerDamage1061(g,hero,value,options);
 return knightPlateProtector1061(g,hero,damageArmor1061(g,hero,value,options),options);
}

function ironLongswordParry1061(g,h,value,{meleeAttack=false,armorSuppressed=false,unavoidable=false,log}={}){
 const unit=body(g,h),round=Number(g?.round);
 if(!(value>0)||!meleeAttack||armorSuppressed||unavoidable||!Number.isSafeInteger(round)||
    !g.partyHeroes?.includes(h)||!(Number(unit?.hp)>0)||!wearWeapon(g,h,'EQ003'))return value;
 const saved=unit.armorDefense1061;
 if(Number(g['parryUsed_'+h])===round||saved?.scope===armorDefenseScope1061(g)&&saved.rounds?.EQ003===round)return value;
 recordArmorDefense1061(g,h,'EQ003',log);
 return Math.max(0,value-1);
}
function woodenBuckler1061(g,h,value,{isAttack=false,armorSuppressed=false,unavoidable=false,log}={}){
 if(!(value>0)||isAttack!==true||armorSuppressed||unavoidable||!armorDefenseReady1061(g,h,'EQ077'))return value;
 recordArmorDefense1061(g,h,'EQ077',log);
 return Math.max(0,value-1);
}
function paddedGambeson1061(g,hero,value,type,{armorSuppressed=false,unavoidable=false,log}={}){
 if(!(value>0)||type!=='physical'||unavoidable||armorSuppressed||!armorDefenseReady1061(g,hero,'EQ081'))return value;
 recordArmorDefense1061(g,hero,'EQ081',log);
 return Math.max(0,value-1);
}
function newEquipmentDefenseUse1061(before,next,id){
 const scope=armorDefenseScope1061(before);
 return scope===armorDefenseScope1061(next)&&(before.partyHeroes||[]).some(hero=>{
  const saved=body(next,hero)?.armorDefense1061;
  return saved?.scope===scope&&saved.rounds?.[id]===Number(before.round)&&armorDefenseReady1061(before,hero,id);
 });
}
function shieldWallArmor1061(g,h,{rangedAttack=false,armorSuppressed=false}={}){
 const group=g?.partyHeroes||[],target=position(g,h);
 if(!rangedAttack||armorSuppressed||!group.includes(h)||!target)return 0;
 return Number(group.some(other=>{
  if(other===h||g.equipped?.[other]?.Shield!=='EQ078')return false;
  const unit=body(g,other),source=position(g,other);
  return Number(unit?.hp)>0&&!unit.removed&&!unit.lost&&
   !['Downed','Lost','Death','Dead'].includes(g.campaign?.heroFates?.[other]?.status)&&
   source?.x===target.x&&source.y===target.y;
 }));
}

const ancientScalesField1061='ancientScales1061',legacyAncientScales1061='EQ094death:enc';
function equipmentEncounter1061(g){
 if(!g)return;
 const rules=typeof module==='object'&&module.exports?require('./mechanics-rules-33621.js'):globalThis.ascMechanicsRules33621;
 return rules?.encounter(g);
}
const lastEmberKey1061=hero=>`${hero}:EQ119:LastEmber`;
function wieldsWardblade1061(g,hero){
 const slots=g?.equipped?.[hero];
 return (slots?.Weapon==='EQ119'||slots?.Offhand==='EQ119')&&!has(body(g,hero),'Disarmed');
}
function recordLastEmber1061(g,hero,before,after,log){
 if(!g?.partyHeroes?.includes(hero)||!wieldsWardblade1061(g,hero)||!Number.isFinite(before)||
    !(after>0&&after<before&&after<=maxHp(g,hero)/2))return false;
 const encounter=equipmentEncounter1061(g);
 if(!encounter)return false;
 const key=lastEmberKey1061(hero),state=g.equipmentAutoHit33613;
 if(state?.encounterUsed?.[key]===encounter||state?.encounterUsed?.[key]===true)return false;
 const round=Number(g.round||1);
 const ledger=g.equipmentAutoHit33613??={lastRound:round,encounterUsed:{},roundUsed:{},movedRound:{},lastEmber:{}};
 ledger.lastRound=round;
 (ledger.encounterUsed??={})[key]=encounter;
 (ledger.lastEmber??={})[hero]={encounter,armedToken:body(g,hero)?.statusActivation33627?.start??null};
 log?.(`Ashen Wardblade — Last Ember: ${hero}’s next Attack before the end of their next turn gains +3 Attack.`);
 return true;
}
function migrateLastEmber1061(g,hero){
 const ledger=g.equipmentAutoHit33613?.encounterUsed,key=lastEmberKey1061(hero);
 if(ledger?.[key]!==true)return;
 // Older saves cannot identify which Encounter spent the Boolean flag.
 // Associate it with the loaded Encounter before a later one can rearm.
 const encounter=equipmentEncounter1061(g);
 if(encounter)ledger[key]=encounter;
}
function expireLastEmber1061(g,hero,token){
 const pending=g.equipmentAutoHit33613?.lastEmber,ember=pending?.[hero];
 if(!ember)return;
 if(Object.hasOwn(ember,'armedToken')?ember.armedToken!==String(token):Number(g.round||1)>=Number(ember.expiresRound||0))
  delete pending[hero];
}
function takeLastEmber1061(g,hero){
 if(!wieldsWardblade1061(g,hero))return 0;
 const pending=g.equipmentAutoHit33613?.lastEmber,ember=pending?.[hero];
 if(!ember)return 0;
 delete pending[hero];
 if(Object.hasOwn(ember,'armedToken'))return ember.encounter?3:0;
 // Preserve an earned old-format charge up to its original fallback bound.
 return Number(g.round||1)<=Number(ember.expiresRound||0)?3:0;
}
function preserveSpentLastEmber1061(previous,next){
 const prior=previous?.equipmentAutoHit33613;
 if(!prior||equipmentEncounter1061(previous)!==equipmentEncounter1061(next))return;
 for(const hero of next.partyHeroes||[]){
  const key=lastEmberKey1061(hero),used=prior.encounterUsed?.[key];
  if(typeof used!=='string'||prior.lastEmber?.[hero])continue;
  const state=next.equipmentAutoHit33613??={lastRound:next.round,encounterUsed:{},roundUsed:{},movedRound:{},lastEmber:{}};
  (state.encounterUsed??={})[key]=used;
  if(state.lastEmber?.[hero]?.encounter===used)delete state.lastEmber[hero];
 }
}
function ancientScalesReceipt1061(g,hero){
 const unit=body(g,hero),scope=armorDefenseScope1061(g),stored=unit?.[ancientScalesField1061];
 if(stored?.scope===scope)return stored;
 const c=g?.campaign,legacy=g?.activeEncounter320?.token||`${c?.currentQuest||'QUEST'}:${c?.day??0}:${c?.questAttempt??c?.attempt??0}`;
 if(unit?.equipmentLoot33612?.[legacyAncientScales1061]===legacy)return {scope,encounter:equipmentEncounter1061(g)};
}
function migrateAncientScales1061(g){
 for(const hero of g?.partyHeroes||[]){
  const unit=body(g,hero);
  if(!unit?.equipmentLoot33612||!Object.hasOwn(unit.equipmentLoot33612,legacyAncientScales1061))continue;
  const receipt=ancientScalesReceipt1061(g,hero);
  if(receipt)unit[ancientScalesField1061]=receipt;
  delete unit.equipmentLoot33612[legacyAncientScales1061];
 }
}
function ancientScalesReady1061(g,hero,{unavoidable=false,preventDamage}={}){
 const unit=body(g,hero),encounter=equipmentEncounter1061(g);
 return !!encounter&&!unavoidable&&preventDamage!==false&&Number(unit?.hp)>0&&
  g.partyHeroes?.includes(hero)&&g.equipped?.[hero]?.Armor==='EQ094'&&ancientScalesReceipt1061(g,hero)?.encounter!==encounter;
}
function preserveAncientScales1061(before,next,{phaseResult,freshAttempt}){
 const sameAttempt=!freshAttempt&&armorDefenseScope1061(before)===armorDefenseScope1061(next);
 for(const hero of next.partyHeroes||[]){
  const unit=body(next,hero);if(!unit)continue;
  const canonical=sameAttempt?ancientScalesReceipt1061(before,hero):null,received=unit[ancientScalesField1061];
  if(sameAttempt&&phaseResult&&received?.scope===armorDefenseScope1061(before)&&
     received.encounter===equipmentEncounter1061(before)&&ancientScalesReady1061(before,hero)){
   unit[ancientScalesField1061]={scope:received.scope,encounter:received.encounter};
  }else if(canonical)unit[ancientScalesField1061]={...canonical};
  else delete unit[ancientScalesField1061];
  if(unit.equipmentLoot33612)delete unit.equipmentLoot33612[legacyAncientScales1061];
 }
}
const bladeResolveField1061='bladeResolve1061',legacyBladeResolve1061='EQ012death:enc';
function bladeResolveReceipt1061(g){
 const scope=armorDefenseScope1061(g),current=g?.[bladeResolveField1061];
 if(current?.scope===scope)return current;
 const c=g?.campaign,legacy=g?.activeEncounter320?.token||`${c?.currentQuest||'QUEST'}:${c?.day??0}:${c?.questAttempt??c?.attempt??0}`;
 const hero=g?.partyHeroes?.find(h=>body(g,h)?.equipmentLoot33612?.[legacyBladeResolve1061]===legacy);
 if(hero)return {scope,encounter:equipmentEncounter1061(g),hero};
}
function migrateBladeResolve1061(g){
 const receipt=bladeResolveReceipt1061(g);
 if(receipt)g[bladeResolveField1061]=receipt;
 for(const hero of g?.partyHeroes||[]){
  const legacy=body(g,hero)?.equipmentLoot33612;
  if(legacy)delete legacy[legacyBladeResolve1061];
 }
}
function bladeResolveReady1061(g,hero,{unavoidable=false,preventDamage}={}){
 const unit=body(g,hero),encounter=equipmentEncounter1061(g);
 return !!g?.campaign?.currentQuest&&!g.campaign.downtime&&!g.campaign.campaignEnded&&!!encounter&&
  !unavoidable&&preventDamage!==false&&g.partyHeroes?.includes(hero)&&Number(unit?.hp)>0&&
  (wearWeapon(g,hero,'EQ012')||g.equipped?.[hero]?.Offhand==='EQ012'&&!has(unit,'Disarmed'))&&
  bladeResolveReceipt1061(g)?.encounter!==encounter;
}
function bladeResolveHealth1061(g,hero,after,{log,...options}={}){
 if(after!==0||!bladeResolveReady1061(g,hero,options))return after;
 migrateBladeResolve1061(g);
 g[bladeResolveField1061]={scope:armorDefenseScope1061(g),encounter:equipmentEncounter1061(g),hero};
 log?.(`Blade of Ascendance — Hero’s Resolve: ${hero} remains at 1 Health.`);
 return 1;
}
function preserveBladeResolve1061(before,next,{phaseResult,freshAttempt}){
 const scope=armorDefenseScope1061(before),sameAttempt=!freshAttempt&&scope===armorDefenseScope1061(next);
 const previous=sameAttempt?bladeResolveReceipt1061(before):null,received=next[bladeResolveField1061];
 if(sameAttempt&&phaseResult&&received?.scope===scope&&received.encounter===equipmentEncounter1061(before)&&
    bladeResolveReady1061(before,received.hero)&&Number(body(next,received.hero)?.hp)<=1){
  next[bladeResolveField1061]={scope,encounter:received.encounter,hero:received.hero};
 }else if(previous)next[bladeResolveField1061]={...previous};
 else delete next[bladeResolveField1061];
 for(const hero of next.partyHeroes||[]){
  const legacy=body(next,hero)?.equipmentLoot33612;
  if(legacy)delete legacy[legacyBladeResolve1061];
 }
}
function preserveArmorDefense1061(before,next,{phaseResult=false,freshAttempt=false}={}){
 preserveAncientScales1061(before,next,{phaseResult,freshAttempt});
 preserveBladeResolve1061(before,next,{phaseResult,freshAttempt});
 const scope=armorDefenseScope1061(next),sameAttempt=!freshAttempt&&scope===armorDefenseScope1061(before);
 const round=Number(before?.round);
 for(const h of next.partyHeroes||[]){
  const old=body(before,h),unit=body(next,h);
  if(!unit)continue;
  const canonical=old?.armorDefense1061;
  const received=unit.armorDefense1061;
  const rounds=sameAttempt&&canonical?.scope===scope?{...canonical.rounds}:{};
  const legacyParry='parryUsed_'+h;
  if(sameAttempt&&Number.isSafeInteger(round)){
   if(Number(before[legacyParry])===round)rounds.EQ003??=round;
   if(phaseResult&&received?.scope===scope&&received.rounds?.EQ003===round&&before.equipped?.[h]?.Weapon==='EQ003')
    rounds.EQ003=round;
  }
  delete next[legacyParry];
  for(const [id,{legacy:key}] of Object.entries(damageDefense1061)){
   if(sameAttempt&&phaseResult&&received?.scope===scope&&received.rounds?.[id]===round&&damageDefenseEquipped1061(before,h,id))rounds[id]=round;
   if(!key)continue;
   const legacy=old?.equipmentLoot33612?.[key];
   if(sameAttempt&&Number.isSafeInteger(legacy)){
    (unit.equipmentLoot33612??={})[key]=legacy;
    if((!canonical||id==='EQ077'||id==='EQ137')&&rounds[id]===undefined)rounds[id]=legacy;
   }else if(unit.equipmentLoot33612)delete unit.equipmentLoot33612[key];
  }
  if(Object.keys(rounds).length)unit.armorDefense1061={scope,rounds};else delete unit.armorDefense1061;
 }
}
const malacharOwnEffectDefenseField1061='malacharOwnEffectDefense1061';
function malacharOwnEffectDefense1061(g,value,options){
 const xp=g.xp?.Malachar,level=Number(g.levels?.Malachar||1);
 const controlledBurn=xp===undefined?level>=2:Number(xp)>=200;
 const reservoir=xp===undefined?level>=5:Number(xp)>=1400;
 const scope=armorDefenseScope1061(g),round=Number(g.round);
 if(!controlledBurn||!Number.isSafeInteger(round)||round<1||!g.partyHeroes?.includes('Malachar'))return value;
 const receipt=g[malacharOwnEffectDefenseField1061];
 const used=receipt?.scope===scope&&receipt.round===round&&Number.isSafeInteger(receipt.used)&&receipt.used>=0?receipt.used:0;
 if(used>=(reservoir?2:1))return value;
 g[malacharOwnEffectDefenseField1061]={scope,round,used:used+1};
 options.log?.(`${reservoir?'Elemental Reservoir':'Controlled Burn'}: Malachar reduces his own effect damage by 1.`);
 return Math.max(0,value-1);
}
function preserveMalacharOwnEffectDefense1061(before,next,{freshAttempt=false}={}){
 const receipt=before[malacharOwnEffectDefenseField1061],round=Number(next.round),scope=armorDefenseScope1061(next);
 if(!freshAttempt&&receipt?.scope===scope&&receipt.round===round&&next.partyHeroes?.includes('Malachar'))
  next[malacharOwnEffectDefenseField1061]={...receipt};
 else delete next[malacharOwnEffectDefenseField1061];
 const mark=body(before,'Malachar')?.equipmentLoot33612?.['eq140:round'],unit=body(next,'Malachar');
 if(unit&&!freshAttempt&&armorDefenseScope1061(before)===scope&&mark===round)
  (unit.equipmentLoot33612??={})['eq140:round']=mark;
}
let damageInterceptor1074=null,heroDamageContext=null;
function setDamageInterceptor1074(fn){damageInterceptor1074=typeof fn==='function'?fn:null}
function heroDamage(g,hero,amount,options={},apply){
 const unit=body(g,hero);
 if(!unit||offBoard(unit)||Number(unit.hp)<=0)return 0;
 let pending=Math.max(0,Number(amount)||0);
 if(pending&&options.ownEffectHero1061===hero&&!options.unavoidable&&options.preventDamage!==false){
  // System 010 resolves the Hero effect first. An exhausted amount no longer triggers Equipment.
  if(hero==='Malachar')pending=malacharOwnEffectDefense1061(g,pending,options);
  // The existing browser damage callback applies Heat Sink through its equipment hooks.
  if(!apply){
   const reduced=heatSinkReduction1061(g,hero,pending,hero);
   if(reduced<pending)options.log?.('Ember Charm — Heat Sink: self-damage reduced by 1.');
   pending=reduced;
  }
 }
 if(pending&&g.equipped?.[hero]?.Armor==='EQ090'&&String(options.damageType||'').toLowerCase()==='lightning'){
  const blocked=Math.min(pending,2);
  pending-=blocked;
  options.log?.(`Stormwoven Mail — Grounded: prevented ${blocked} Lightning damage.`);
 }
 pending=ironLongswordParry1061(g,hero,pending,options);
 pending=reduceScaleMail1061(g,hero,pending,options);
 pending=woodenBuckler1061(g,hero,pending,options);
 pending=weatheredDamage1061(g,hero,pending,options);
 const context={...options,game:g,hero};
 if(!apply)return damage(unit,pending,context);
 const previous=heroDamageContext;
 heroDamageContext={unit,options:context,used:false};
 try{return apply(pending)}finally{heroDamageContext=previous}
}
function stingingSwarm1061(g,hero,options={}){
 const unit=body(g,hero);
 const damage=heroDamage(g,hero,1,{...options,damageSource1061:'Stinging Swarm'});
 const locked=Number(unit?.hp)>0;
 if(locked)unit.noHealUntilTurnEnd=true;
 else if(unit){delete unit.noHealUntilTurnEnd;markHeroDefeated(g,hero);}
 return {hero,damage,locked};
}
function currentHeroDamageOptions(unit){
 return heroDamageContext?.unit===unit?heroDamageContext.options:null;
}
// A simultaneous effect records the affected Heroes before any of their fates are decided.
function deferredHeroFate(unit){
 return currentHeroDamageOptions(unit)?.deferHeroFate===true;
}
function afterHeroDamage(unit,callback){
 if(heroDamageContext?.unit===unit&&heroDamageContext.deferred){
  heroDamageContext.deferred.push(callback);
 }else callback();
}
function lastCitadelHealthLoss1061(g,hero,before,after,source){
 if(!g?.aldricLastCitadel1061?.active||after>=before)return;
 const common=typeof module==='object'&&module.exports;
 if(!common&&typeof mpMode!=='undefined'&&mpMode==='remote'&&typeof mpRoom!=='undefined'&&mpRoom)return;
 const rules=common?require('./aldric-legendary-bastion-1061.js'):globalThis.ascAldricLegendaryBastion1061;
 rules?.lastCitadel?.damage(g,hero,before,after,source||'Effect damage');
}
function deferLethalDamage(context,offer,loss){
 const callbacks=[];
 let settled=false;
 const settle=(decide)=>{
  if(settled)return undefined;
  if(Number(loss.unit.hp)!==loss.before)throw Error('Cannot settle damage after the pending Hero’s Health changed.');
  settled=true;
  loss.unit.hp=decide?.(loss)===true?1:0;
  for(const after of callbacks)after();
  return loss.before-Number(loss.unit.hp);
 };
 if(offer(loss,settle)!==true)return false;
 context.deferred=callbacks;
 return true;
}
function forgeRiteDamage1061(g,hero,value,type,options){
 if(!(value>0)||options.unavoidable||!['fire','heat'].includes(type)||!g.partyHeroes?.includes(hero))return value;
 const at=position(g,hero),tileKey=at&&`${at.x},${at.y}`,tile=g.tiles?.[tileKey],round=Number(g.round);
 if(tile?.id!=='L107'||tile.revealed===false||tile.unrevealed||tile.faceDown||!Number.isSafeInteger(round))return value;
 const world=typeof module==='object'&&module.exports?require('./enemy-world-v1074.js'):globalThis.ascEnemyWorld1074;
 const receipts=world.state(g).receipts;
 const current=receipts.ancestralForgeRite1061?.round===round?receipts.ancestralForgeRite1061:
  (receipts.ancestralForgeRite1061={round,byHero:{}});
 if(current.byHero[hero])return value;
 const prevented=Math.min(1,value);
 current.byHero[hero]={tileKey,type,prevented};
 options.log?.(`Ancestral Forge-Rite: prevented ${prevented} ${type==='fire'?'Fire':'Heat'} damage to ${hero}.`);
 return value-prevented;
}
function lastEmberDamage1061(unit,options,before,after){
 if(body(options.game,options.hero)===unit)
  recordLastEmber1061(options.game,options.hero,before,after,options.log);
}
function damage(unit,amount,options={}){
 if(offBoard(unit))return 0;
 if(heroDamageContext?.unit===unit&&!heroDamageContext.used){
  heroDamageContext.used=true;
  options={...heroDamageContext.options,...options,damageType:options.damageType??heroDamageContext.options.damageType};
 }
 if(!options.enemyRules1074&&damageInterceptor1074){
  const before=Number(unit?.hp),handled=damageInterceptor1074(unit,amount,options);
  if(handled!=null){
   afterHeroDamage(unit,()=>lastEmberDamage1061(unit,options,before,Number(unit?.hp)));
   return handled;
  }
 }
 if(!unit||Number(unit.hp)<=0)return 0;let value=Math.max(0,Number(amount)||0);if(!value)return 0;
 if(options.preventDamage===false){
  const before=Number(unit.hp),after=Math.max(0,before-value);
  unit.hp=after;
  lastEmberDamage1061(unit,options,before,after);
  if(!options.isAttack)lastCitadelHealthLoss1061(options.game,options.hero,before,after,options.damageSource1061);
  return before-after;
 }
 if(options.game&&body(options.game,options.hero)===unit){
  value=steadfastPrayerDamage1061(options.game,options.hero,value,options);
  value=damageArmor1061(options.game,options.hero,value,options);
 }
 if(!value)return 0;
 const type=String(options.damageType||'').trim().toLowerCase();
 const dragonhide=options.game&&body(options.game,options.hero)===unit&&options.game.equipped?.[options.hero]?.Armor==='EQ094';
 if(dragonhide&&type==='fire'&&!options.unavoidable){
  const prevented=Math.min(value,2);
  value-=prevented;
  options.log?.(`Dragonhide Cuirass — Dragonhide: reduced Fire damage by ${prevented}.`);
 }
 let witness=options.deferDefeat?{amount:value,type,conditions:conditions(unit).map(condition=>
  typeof condition==='object'&&condition!==null?{...condition}:condition)}:null;
 if(type==='lightning'&&has(unit,'Electrified')){value++;remove(unit,'Electrified')}
 if(type==='fire'&&has(unit,'Fireproof'))value=Math.max(0,value-1);
 if(value&&['arcane','fire','cold','lightning'].includes(type)&&has(unit,'Arcane Shield')){value=Math.max(0,value-2);remove(unit,'Arcane Shield')}
 if(value&&has(unit,'Protected')){value=Math.max(0,value-1);remove(unit,'Protected')}
 if(value&&!options.ignoreMagicalBarriers1061&&has(unit,'Barrier')){
  const condition=conditions(unit).find(c=>name(c)==='Barrier'),remaining=Math.max(0,Math.min(2,Number(typeof condition==='object'?condition.remaining??2:2))),blocked=Math.min(value,remaining),left=remaining-blocked;value-=blocked;
  if(left===0)remove(unit,'Barrier');else unit.conditions=conditions(unit).map(c=>name(c)==='Barrier'?{name:'Barrier',remaining:left}:c);
 }
 if(options.game&&body(options.game,options.hero)===unit){
  const guarded=magicalArmorDamage1061(options.game,options.hero,value,options);
  const reduced=forgeRiteDamage1061(options.game,options.hero,guarded,type,options);
  if(witness&&reduced<value)witness={amount:reduced,type:'',conditions:[]};
  value=reduced;
 }
 if(value&&options.wargSalve&&Number(unit.hp)>(options.minimumHealth===1?1:0)){
  const receipt=options.wargSalve(value);
  if(receipt){
   value-=receipt.prevented;
   if(witness)witness={amount:value,type:'',conditions:[]};
  }
 }
 if(value&&options.bearHidePadding&&Number(unit.hp)>(options.minimumHealth===1?1:0)){
  const receipt=options.bearHidePadding(value);
  if(receipt){
   value-=receipt.prevented;
   if(witness)witness={amount:value,type:'',conditions:[]};
  }
 }
 if(options.game&&body(options.game,options.hero)===unit){
  const padded=paddedGambeson1061(options.game,options.hero,value,type,options);
  if(witness&&padded<value)witness={amount:padded,type:'',conditions:[]};
  value=padded;
  const reduced=knightPlateProtector1061(options.game,options.hero,value,options);
  if(witness&&reduced<value)witness={amount:reduced,type:'',conditions:[]};
  value=reduced;
 }
 const before=Number(unit.hp);let after=Math.max(options.minimumHealth===1?1:0,before-value);
 if(after===0&&has(unit,'Resolute')){after=1;remove(unit,'Resolute')}
 if(after===0&&dragonhide&&ancientScalesReady1061(options.game,options.hero,options)){
  unit[ancientScalesField1061]={scope:armorDefenseScope1061(options.game),encounter:equipmentEncounter1061(options.game)};
  after=1;
  options.log?.(`Dragonhide Cuirass — Ancient Scales: ${options.hero} remains at 1 Health.`);
 }
 if(after===0&&options.game&&body(options.game,options.hero)===unit)
  after=bladeResolveHealth1061(options.game,options.hero,after,options);
 const beforeDefeat=options.beforeDefeat??options.fallbackBeforeDefeat;
 if(after===0&&options.unavoidable!==true){
  const loss={unit,before,damage:value};
  if(beforeDefeat?.(loss)===true)after=1;
  else if(heroDamageContext?.unit===unit&&options.deferDefeat&&deferLethalDamage(heroDamageContext,options.deferDefeat,{...loss,witness})){
   afterHeroDamage(unit,()=>lastEmberDamage1061(unit,options,before,Number(unit.hp)));
   if(!options.isAttack)afterHeroDamage(unit,()=>lastCitadelHealthLoss1061(options.game,options.hero,before,Number(unit.hp),options.damageSource1061));
   return 0;
  }
 }
 unit.hp=after;
 lastEmberDamage1061(unit,options,before,after);
 if(!options.isAttack)lastCitadelHealthLoss1061(options.game,options.hero,before,after,options.damageSource1061);
 return before-after;
}
const periodicDamageTypes1061=new Set(['Physical','Poison','Fire']);
const meteorBurning=unit=>unit.statusDurations33628?.Burning?.source==='H004-006';
function tickDamage(unit,status,options,events){
 if(!has(unit,status)||Number(unit.hp)<=0)return;
 const keywords=definitions.byName[status]?.Keywords?.split(';').map(word=>word.trim())||[];
 const damageType=keywords.find(word=>periodicDamageTypes1061.has(word));
 const incoming=options.beforeStatusDamage?.(status,1,result(unit,options,[]).actions)??1,before=Number(unit.hp);
 const amount=damage(unit,incoming,{game:options.game,hero:options.hero,log:options.log,damageType,damageSource1061:status,
  beforeDefeat:options.beforeStatusDefeat?(loss)=>options.beforeStatusDefeat(status,loss,result(unit,options,[]).actions):undefined});
 events.push({status,kind:'damage',amount});
 if(amount>0&&unit.hp>0&&unit.hp<before)options.afterStatusDamage?.(status,before,unit.hp);
 if(unit.hp===0)options.onDefeat?.(unit,status);
}
function start(unit,options={}){
 if(unit?.statusActivation33627?.start===String(options.token))return result(unit,{...options,startActionDelta:unit.statusActivation33627.startActionDelta||0},[],true);
 ensureDurations(unit,{token:unit?.statusActivation33627?.start||null,round:options.round});
 const events=expire(unit,'start',options);
 if(!receipt(unit,'start',options.token))return result(unit,options,[],true);
 options={...options,startActionDelta:0};
 const penalty=Math.max(0,Number(unit.encounterNextActionPenalty1070||0));if(penalty){options.startActionDelta-=penalty;delete unit.encounterNextActionPenalty1070;events.push({kind:'actionPenalty',amount:penalty,status:'Encounter'})}
 if(Number(unit.hp)<=0){unit.statusActivation33627.startActionDelta=0;return result(unit,options,events)}
 if(has(unit,'Hasted'))options.startActionDelta+=additionalActions(unit,1);
 if(has(unit,'Confused')){const roll=1+Math.floor((options.random||Math.random)()*6);if(roll<=2)options.startActionDelta--;events.push({status:'Confused',kind:'roll',roll})}
 unit.statusActivation33627.startActionDelta=options.startActionDelta;
 // Damage precedes recovery. Recovery never brings a figure back from 0 Health.
 tickDamage(unit,'Bleeding',options,events);tickDamage(unit,'Poisoned',options,events);
 if(meteorBurning(unit)&&String(unit.statusDurations33628.Burning.appliedToken??'')!==String(options.token)){
  tickDamage(unit,'Burning',options,events);
  if(remove(unit,'Burning'))events.push({status:'Burning',kind:'remove'});
 }
 if(has(unit,'Regenerating')&&Number(unit.hp)>0&&!options.noHeal){
  const cap=Math.max(0,Number(options.maxHp??unit.maxHp??unit.max??unit.hp)||0),before=Number(unit.hp);
  let amount=recoveryAmount(unit,Number(options.regeneratingAmount||1),{capacity:cap-before,round:options.round,
   game:options.game,hero:options.hero,log:options.log});if(options.reduceHealing)amount=Math.max(0,Math.min(amount,Number(options.reduceHealing(amount))||0));
  unit.hp=before+amount;events.push({status:'Regenerating',kind:'heal',amount});
 }
 return result(unit,options,events);
}
function end(unit,options={}){
 if(!receipt(unit,'end',options.token))return result(unit,options,[],true);
 ensureDurations(unit,{token:unit?.statusActivation33627?.start||null,round:options.round});const events=[];
 if(!meteorBurning(unit))tickDamage(unit,'Burning',options,events);
 if(has(unit,'Stunned')){if(options.removeStatus)options.removeStatus('Stunned');else remove(unit,'Stunned');events.push({status:'Stunned',kind:'remove'})}
 if(unit.rootedUntilActivation33627){
  delete unit.rootedUntilActivation33627;
  const rooted=unit.statusDurations33628?.Rooted;
  if(!rooted?.source&&!rooted?.sources?.length&&remove(unit,'Rooted'))events.push({status:'Rooted',kind:'remove'});
 }
 events.push(...expire(unit,'end',options));
 delete unit.noHealUntilTurnEnd;
 if(unit?.encounterFirstAttack1070)delete unit.encounterFirstAttack1070;
 return result(unit,options,events);
}
function markHeroDefeated(g,h,{hasLivingAlly}={}){
 const b=body(g,h);if(!b||Number(b.hp)>0||!(g.partyHeroes||[]).includes(h))return null;
 g.campaign??={};g.campaign.heroFates??={};const old=g.campaign.heroFates[h];if(['Downed','Lost'].includes(old?.status))return old;
 const p=position(g,h),companion=hasLivingAlly??(g.partyHeroes||[]).some(w=>{const q=position(g,w);return w!==h&&Number(body(g,w)?.hp)>0&&p&&q&&p.x===q.x&&p.y===q.y});
 return g.campaign.heroFates[h]={status:companion?'Downed':'Lost',quest:g.campaign.currentQuest,day:g.campaign.day};
}
function heroOptions(g,h,options){const b=body(g,h);return {round:g.round,token:options.token??activationToken(g,h),maxHp:options.maxHp??maxHp(g,h),...options,game:g,hero:h,noHeal:!!(options.noHeal||b?.noHealUntilTurnEnd||b?.noHealUntilRound===g.round||b?.noHealEnemyTurn33611&&g.phase==='World Phase'),onDefeat:()=>{markHeroDefeated(g,h);options.onDefeat?.(h)}}}
function nightglassEquipped(g,h){return g.equipped?.[h]?.Weapon==='EQ118'&&!has(body(g,h),'Disarmed')}
function takeOpeningCut(g,h){
 const b=body(g,h),activation=b?.statusActivation33627;
 const owner=g.roomAuthority3300?g.roomAuthority3300.turnHero:g.activeHero;
 if(g.phase!=='Hero Phase'||owner!==h||g.passedHeroes32521?.[h]||
    !activation?.openingCutReady1061||activation.start===activation.end)return 0;
 delete activation.openingCutReady1061;
 return nightglassEquipped(g,h)?3:0;
}
function activeHeroActivation(g,h){
 const activation=body(g,h)?.statusActivation33627;
 const owner=g.roomAuthority3300?g.roomAuthority3300.turnHero:g.activeHero;
 return g.phase==='Hero Phase'&&owner===h&&!g.passedHeroes32521?.[h]&&activation?.start&&activation.start!==activation.end?activation:null;
}
function canArmInnerFocus1061(g,h){
 return h==='Kael'&&!!activeHeroActivation(g,h);
}
function wallRunAttack1061(g,h){
 if(h!=='Kael'||g?.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded||
    (g.roomAuthority3300?g.roomAuthority3300.turnHero:g.activeHero)!==h||
    g.roomAuthority3300?.passed?.[h]||g.passedHeroes32521?.[h])return null;
 const unit=body(g,h),activation=unit?.statusActivation33627,earned=unit?.wallRunAttack1061;
 return unit?.hp>0&&(!activation?.start||activation.start!==activation.end)&&
  earned?.turn===activationToken(g,h)?earned:null;
}
function armWallRunAttack1061(g,h,cardUid){
 const unit=body(g,h),prior=wallRunAttack1061(g,h);
 unit.wallRunAttack1061={turn:activationToken(g,h),cardUids:[...(prior?.cardUids||[]),cardUid]};
}
function wallRunAttackBonus1061(g,h){return wallRunAttack1061(g,h)?.cardUids.length||0}
function takeWallRunAttack1061(g,h){
 const bonus=wallRunAttackBonus1061(g,h);
 if(bonus)delete body(g,h).wallRunAttack1061;
 return bonus;
}
function preserveWallRunAttack1061(current,incoming){
 const unit=body(incoming,'Kael');
 if(!unit)return;
 const earned=wallRunAttack1061(current,'Kael');
 if(earned?.turn===activationToken(incoming,'Kael'))
  unit.wallRunAttack1061={turn:earned.turn,cardUids:[...earned.cardUids]};
 else delete unit.wallRunAttack1061;
}

function innerFocus1061(g,h){
 const activation=h==='Kael'&&activeHeroActivation(g,h),credit=activation?.innerFocus1061;
 return credit&&credit.token===activation.start?credit:null;
}
function armInnerFocus1061(g,h,cardUid){
 const activation=h==='Kael'&&activeHeroActivation(g,h);
 if(!activation)return null;
 return activation.innerFocus1061={token:activation.start,cardUid};
}
function takeInnerFocus1061(g,h){
 const credit=innerFocus1061(g,h);
 if(credit)delete body(g,h).statusActivation33627.innerFocus1061;
 return credit;
}
function innerFocusActionCost1061(g,h,cost){
 return Math.max(0,cost-Number(!!innerFocus1061(g,h)));
}
function recordKaelCard1061(g,h,attack=false){
 const activation=h==='Kael'&&activeHeroActivation(g,h);
 if(!activation)return;
 const unit=body(g,h);
 if(unit.cardsPlayedTurnActivation1061!==activation.start){
  unit.cardsPlayedTurnActivation1061=activation.start;
  unit.cardsPlayedTurnRound=g.round;
  unit.cardsPlayedTurn=0;
  unit.attackCardsPlayedTurn=0;
 }
 unit.cardsPlayedTurn++;
 if(attack)unit.attackCardsPlayedTurn++;
}
function kaelCardsPlayed1061(g,h,attack=false){
 const activation=h==='Kael'&&activeHeroActivation(g,h),unit=body(g,h);
 return activation&&unit.cardsPlayedTurnActivation1061===activation.start?
  Number(attack?unit.attackCardsPlayedTurn:unit.cardsPlayedTurn)||0:0;
}
function preserveInnerFocus1061(current,incoming){
 const from=body(current,'Kael')?.statusActivation33627,to=body(incoming,'Kael')?.statusActivation33627;
 if(!to)return;
 delete to.innerFocus1061;
 if(from?.start&&from.start===to.start&&to.start!==to.end&&from.innerFocus1061?.token===to.start)
  to.innerFocus1061={...from.innerFocus1061};
}
function canArmPerfectForm(g,h){
 return h==='Kael'&&!!activeHeroActivation(g,h);
}
function armPerfectForm(g,h){
 const tactic=activeHeroActivation(g,h);
 if(h!=='Kael'||!tactic)return false;
 tactic.perfectForm1061=tactic.start;
 return true;
}
function perfectForm(g,h){
 if(h!=='Kael')return false;
 const tactic=activeHeroActivation(g,h);
 return !!tactic&&(tactic.perfectForm1061===tactic.start||body(g,h).perfectFormRound33611===g.round);
}
function preservePerfectForm(current,incoming){
 const from=body(current,'Kael'),to=body(incoming,'Kael');
 if(!to)return;
 const before=from?.statusActivation33627,after=to.statusActivation33627;
 if(after){
  delete after.perfectForm1061;
  if(before?.start&&before.start===after.start&&before.perfectForm1061===before.start&&after.end!==after.start)
   after.perfectForm1061=before.perfectForm1061;
 }
 delete to.perfectFormRound33611;
 if(from?.perfectFormRound33611===current.round&&before?.start&&before.start===after?.start&&after.start!==after.end&&
    current.round===incoming.round)to.perfectFormRound33611=from.perfectFormRound33611;
}
function moveActionsUsed(g,h,turnHero=h){
 const activation=activeHeroActivation(g,turnHero);
 if(!activation)return 0;
 if(turnHero!==h)return Number(activation.grantedMoveActions1061?.[h]||0);
 if(Number.isSafeInteger(activation.moveActions1061))return Math.max(0,activation.moveActions1061);
 const legacy=body(g,h)?.equipmentLoot33612;
 const oldCount=legacy?.heavyMoveRound===g.round&&!g.extraTurns33621?.active?.[h]?Number(legacy.heavyMoveActions||0):0;
 return Math.max(Number(activation.voluntaryMove1061===true),oldCount);
}
function recordMoveActions(g,h,count=1,turnHero=h){
 const activation=activeHeroActivation(g,turnHero);
 if(!activation||!g.partyHeroes?.includes(h)||!Number.isSafeInteger(count)||count<1)return false;
 const used=moveActionsUsed(g,h,turnHero)+count;
 if(turnHero===h)activation.moveActions1061=used;
 else (activation.grantedMoveActions1061??={})[h]=used;
 return true;
}
function heavyMoveError(g,h,count=1,turnHero=h){
 const armor=g.equipped?.[h]?.Armor;
 return (armor==='EQ091'||armor==='EQ092')&&moveActionsUsed(g,h,turnHero)+count>2?'Heavy Armor allows at most two Move Actions each turn.':null;
}
function recordEquipmentMove(g,h,connected=false){
 const owner=g.roomAuthority3300?g.roomAuthority3300.turnHero:g.activeHero;
 const activation=activeHeroActivation(g,owner);
 if(!activation||!g.partyHeroes?.includes(h))return false;
 const before=equipmentLocationsMoved1061(g,h);
 if(owner===h){
  activation.voluntaryMove1061=true;
  activation.equipmentLocationsMoved1061=connected?Math.min(2,before+1):before;
 }else if(connected)(activation.alliedLocationsMoved1061??={})[h]=Math.min(2,before+1);
 return connected&&before<2;
}
function equipmentLocationsMoved1061(g,h){
 const owner=g.roomAuthority3300?g.roomAuthority3300.turnHero:g.activeHero;
 const activation=activeHeroActivation(g,owner);
 if(!activation)return 0;
 if(owner!==h)return activation.alliedLocationsMoved1061?.[h]??0;
 return activation.equipmentLocationsMoved1061??Number(activation.voluntaryMove1061===true);
}
function movedThisActivation(g,h){
 return activeHeroActivation(g,h)?.voluntaryMove1061??(body(g,h)?.equipmentLoot33612?.moveRound===g.round);
}
function deadlyAim(g,h){
 return g.equipped?.[h]?.Weapon==='EQ046'&&!has(body(g,h),'Disarmed')&&!movedThisActivation(g,h)?1:0;
}
function takeFirstAttackWeaponBonus(g,h){
 const activation=activeHeroActivation(g,h),unit=body(g,h);
 if(!activation?.firstAttack1061)return 0;
 delete activation.firstAttack1061;
 if(has(unit,'Disarmed'))return 0;
 const weapon=g.equipped?.[h]?.Weapon;
 if(weapon==='EQ127')return movedThisActivation(g,h)?0:1;
 return weapon==='EQ130'&&Number(unit.hp)<=maxHp(g,h)/2?1:0;
}
function wearWeapon(g,h,id){return g.equipped?.[h]?.Weapon===id&&!has(body(g,h),'Disarmed')}
function vanguardFreeMoveError1061(g,h,source){
 if(['H001-002','H015-002','H015-006','H008-002'].includes(source)&&wearWeapon(g,h,'EQ011'))
  return 'Greatsword of the Vanguard — Heavy Swing prevents this free Move linked to the Attack.';
 return null;
}
function deadeye(g,h){return wearWeapon(g,h,'EQ056')&&!movedThisActivation(g,h)?2:0}
function heartseekerActivation1061(g,h){
 const activation=activeHeroActivation(g,h);
 return wearWeapon(g,h,'EQ056')&&activation&&!activation.voluntaryMove1061&&!activation.heartseekerUsed1061?activation.start:null;
}
function takeHeartseeker1061(g,h){
 if(!heartseekerActivation1061(g,h))return 0;
 body(g,h).statusActivation33627.heartseekerUsed1061=true;
 return 2;
}
function preserveHeartseeker1061(before,next){
 for(const hero of next.partyHeroes||[]){
  const prior=body(before,hero)?.statusActivation33627,after=body(next,hero)?.statusActivation33627;
  if(!after)continue;
  if(prior?.start===after.start&&prior.heartseekerUsed1061===true)after.heartseekerUsed1061=true;
  else delete after.heartseekerUsed1061;
 }
}

function meleeAttackSource(card,connected=false){
 const descriptors=String([card?.Traits??card?.traits,card?.Keywords??card?.keywords].filter(Boolean).join(';')).toLowerCase().split(/[;,]/).map(value=>value.trim());
 if(descriptors.includes('ranged')||descriptors.includes('bow'))return false;
 if(descriptors.includes('melee')||descriptors.includes('reach'))return true;
 const range=String(card?.['Target Range']??card?.range??'');
 if(/\breach\b/i.test(range))return true;
 return !connected&&!/ranged|connected|connection|\d/i.test(range);
}
function takeRootedStance(g,h,melee){
 const activation=activeHeroActivation(g,h);
 if(!melee||!activation?.rootedStanceReady1061)return 0;
 delete activation.rootedStanceReady1061;
 return wearWeapon(g,h,'EQ124')&&!movedThisActivation(g,h)?1:0;
}
function takeIronDaggerQuickDraw(g,h){
 const unit=body(g,h);
 if(!unit||Number(g.round)!==1)return 0;
 const campaign=g.campaign||{},quest=campaign.currentQuest||'QUEST';
 const legacyQuest=`${quest}:${campaign.day??0}:${campaign.questAttempt??campaign.attempt??0}`;
 const scope=JSON.stringify([campaign.instanceId32537??'',legacyQuest]);
 const activation=unit.statusActivation33627??={};
 if(activation.ironDaggerQuickDraw1061===scope)return 0;
 activation.ironDaggerQuickDraw1061=scope;
 if(h==='Lyra'&&unit.quickDrawUsed){delete unit.quickDrawUsed;return 0}
 const oldEncounter=unit.equipmentLoot33612?.['eq037:enc'];
 if(oldEncounter&&(oldEncounter===legacyQuest||oldEncounter===g.activeEncounter320?.token))return 0;
 return wearWeapon(g,h,'EQ037')?2:0;
}
function takeWornEdge(g,h){
 const unit=body(g,h);
 if(!unit||!wearWeapon(g,h,'EQ001'))return 0;
 const campaign=g.campaign||{};
 const legacyEncounter=g.activeEncounter320?.token||`${campaign.currentQuest||'QUEST'}:${campaign.day??0}:${campaign.questAttempt??campaign.attempt??0}`;
 const encounter=JSON.stringify([campaign.instanceId32537??'',legacyEncounter]);
 const activation=unit.statusActivation33627??={};
 if(activation.wornEdgeEncounter1061===encounter||unit.equipmentLoot33612?.eq001Enc===legacyEncounter)return 0;
 activation.wornEdgeEncounter1061=encounter;
 return 1;
}
function armCleavingEdge(g,h,sourceAttackId=null){
 const activation=activeHeroActivation(g,h);
 if(!activation||!wearWeapon(g,h,'EQ014'))return false;
 activation.cleavingEdge1061={sourceAttackId};
 return true;
}
function takeCleavingEdge(g,h,attackId=null){
 const activation=activeHeroActivation(g,h),receipt=activation?.cleavingEdge1061;
 if(!receipt||attackId&&receipt.sourceAttackId===attackId)return 0;
 delete activation.cleavingEdge1061;
 return wearWeapon(g,h,'EQ014')?1:0;
}
const defensiveSlashField1061='defensiveSlash1061';
const defensiveSlashScope1061=g=>JSON.stringify([g?.campaign?.instanceId32537,g?.campaign?.currentQuest,g?.campaign?.questAttempt,g?.questTransitionAuthority33626?.epoch]);
const defensiveSlashReceipt1061=g=>g?.[defensiveSlashField1061]?.scope===defensiveSlashScope1061(g)?g[defensiveSlashField1061]:null;
function defensiveSlashArmor1061(g,h){
 if(h!=='Aldric')return 0;
 return defensiveSlashReceipt1061(g)?.attacks?.length||0;
}
function tacticalAdvanceArmor1061(g,h){
 return h==='Aldric'?defensiveSlashReceipt1061(g)?.advances?.length||0:0;
}
function shieldEscortArmor1061(g,h){
 const escort=g?.shieldEscortHero??'Lyra',aldric=position(g,'Aldric'),ally=position(g,h);
 return Number(!!(g?.shieldEscort&&escort===h&&h!=='Aldric'&&g.partyHeroes?.includes(h)&&
  Number(g.hp)>0&&Number(body(g,h)?.hp)>0&&!offBoard(body(g,h))&&aldric&&ally&&aldric.x===ally.x&&aldric.y===ally.y));
}
function preserveShieldEscort1061(before,next){
 if(before?.shieldEscort===true){
  next.shieldEscort=true;
  if(before.shieldEscortHero)next.shieldEscortHero=before.shieldEscortHero;
  else delete next.shieldEscortHero;
 }else if(before?.shieldEscort===false||Object.hasOwn(next,'shieldEscort')){
  next.shieldEscort=false;delete next.shieldEscortHero;
 }else delete next.shieldEscortHero;
}
function recordTacticalAdvance1061(g,cardUid,choiceId){
 const current=defensiveSlashReceipt1061(g);
 g[defensiveSlashField1061]={...current,scope:defensiveSlashScope1061(g),advances:[...(current?.advances||[]),{cardUid,choiceId}]};
}
function recordDefensiveSlash1061(g,cardUid,eventId){
 if(!g||typeof cardUid!=='string'||!cardUid||typeof eventId!=='string'||!eventId)return false;
 const current=defensiveSlashReceipt1061(g);
 if(current?.attacks?.some(attack=>attack.eventId===eventId))return false;
 g[defensiveSlashField1061]={...current,scope:defensiveSlashScope1061(g),attacks:[...(current?.attacks||[]),{cardUid,eventId}]};
 return true;
}
function preserveDefensiveSlash1061(before,next){
 const current=defensiveSlashReceipt1061(before);
 if(current&&current.scope===defensiveSlashScope1061(next))next[defensiveSlashField1061]=JSON.parse(JSON.stringify(current));
 else delete next[defensiveSlashField1061];
}
function heroStart(g,h,options={}){
 const b=body(g,h),opts=heroOptions(g,h,options),p=position(g,h),thorn=position(g,'Thorne'),stamp=`Thorne::Nature Renewal:${h}`;
 if(offBoard(b))return {...result(b,opts,[],true),actions:0};
 const beganHidden=has(b,'Hidden');
 const renewal=(g.partyHeroes||[]).includes('Thorne')&&Number(body(g,'Thorne')?.hp)>0&&Number(g.levels?.Thorne||1)>=2&&p&&thorn&&p.x===thorn.x&&p.y===thorn.y&&b?.natureRenewalRound33627!==g.round&&g.heroAbilityRuntime3362?.round?.[stamp]!==g.round;
 if(renewal){opts.regeneratingAmount=2;if(!opts.reduceHealing){const blight=typeof module==='object'&&module.exports?require('./blight-encounter-rules-33624.js'):globalThis.ascBlightEncounterRules33624;if(blight)opts.reduceHealing=n=>blight.reduceHealing(g,h,n)}}
 const out=start(b,opts);
 if(h==='Garruk'&&out.alive&&out.stunned&&!out.duplicate&&typeof opts.breakFreeCardUid==='string'){
  const healing=typeof module==='object'&&module.exports?require('./healing-summons-rules-33627.js'):globalThis.ascHealingSummonsRules33627;
  const payment=healing?.settleBreakFreeStart(g,h,opts.breakFreeCardUid);
  if(payment){
   out.stunned=false;
   out.actions=result(b,{...opts,startActionDelta:b.statusActivation33627.startActionDelta}).actions-payment.cost;
   out.breakFreeStart=payment;
   const text='Break Free: Garruk spends 1 Action and removes Stunned.';
   if(opts.log)opts.log(text);else (g.adventureLog??=[]).unshift(text);
  }
 }
 if(!out.duplicate&&b){
  if(h==='Lyra'&&b.vanishUntargetable)b.vanishUntargetable=false;
  migrateLastEmber1061(g,h);
  if(h==='Aldric'){
   for(const who of g.partyHeroes||[])expire(body(g,who),'source',{source:'H001-020'});
   const rallyRecipients=new Set([...(g.partyHeroes||[]),...Object.keys(g.awayHeroes32534||{}).filter(who=>g.awayHeroes32534[who]?.away===true)]);
   for(const who of rallyRecipients)expire(body(g,who),'source',{source:'H001-012'});
   expireHoldFast1061(g);
   delete g[defensiveSlashField1061];
   const bastion=typeof module==='object'&&module.exports?require('./aldric-legendary-bastion-1061.js'):globalThis.ascAldricLegendaryBastion1061;
   bastion?.heroStart(g,h,opts.token);
  }
  if(h==='Cassian'||h==='Seraphine'){
   const recipients=new Set([...(g.partyHeroes||[]),...Object.keys(g.awayHeroes32534||{}).filter(who=>g.awayHeroes32534[who]?.away===true)]);
   const sources=h==='Cassian'?['H008-009']:['H006-012','H006-020'];
   for(const who of recipients)for(const source of sources)expire(body(g,who),'source',{source});
  }
  expireVolatileMagic1061(g,h);
  if(h==='Kael'){delete b.statusActivation33627.innerFocus1061;delete b.statusActivation33627.perfectForm1061;delete b.perfectFormRound33611}
  b.statusActivation33627.voluntaryMove1061=false;
  delete b.statusActivation33627.heartseekerUsed1061;
  b.statusActivation33627.equipmentLocationsMoved1061=0;
  delete b.statusActivation33627.alliedLocationsMoved1061;
  b.statusActivation33627.moveActions1061=0;
  delete b.statusActivation33627.grantedMoveActions1061;
  b.statusActivation33627.firstAttack1061=true;
  b.statusActivation33627.rootedStanceReady1061=true;
  const bow=typeof module==='object'&&module.exports?require('./world-tree-bow-1061.js'):globalThis.ascWorldTreeBow1061;
  bow?.begin(g,h,opts.token);
  delete b.statusActivation33627.cleavingEdge1061;
  if(beganHidden)b.statusActivation33627.openingCutReady1061=true;
  else delete b.statusActivation33627.openingCutReady1061;
 }
 if(!out.duplicate&&b?.rocketBootsBonus1068?.token!==String(opts.token)){if(b){delete b.rocketBootsBonus1068;delete b.rocketBootsMove1068}}
 if(renewal&&!out.duplicate&&out.events.some(e=>e.status==='Regenerating'&&e.kind==='heal'&&e.amount>0)){
  b.natureRenewalRound33627=g.round;if(!g.heroAbilityRuntime3362||Array.isArray(g.heroAbilityRuntime3362))g.heroAbilityRuntime3362={};if(!g.heroAbilityRuntime3362.round||Array.isArray(g.heroAbilityRuntime3362.round))g.heroAbilityRuntime3362.round={};g.heroAbilityRuntime3362.round[stamp]=g.round;
 }
 return out;
}
function heroEnd(g,h,options={}){
 const b=body(g,h),opts=heroOptions(g,h,options);
 if(offBoard(b))return {...result(b,opts,[],true),actions:0};
 const out=end(b,opts),temp=b?.wildGrowthRegenerating33627;if(b&&!out.duplicate){delete b.firstVisitWhetstone1063;delete b.rocketBootsBonus1068;delete b.rocketBootsMove1068;if(h==='Kael'){delete b.statusActivation33627.innerFocus1061;delete b.statusActivation33627.perfectForm1061;delete b.perfectFormRound33611}}
 if(!out.duplicate){
  expireLastEmber1061(g,h,opts.token);
  expireVolatileMagic1061(g,h);
  if(h==='Kael'){
   delete b.connectedAttackThisTurn;
   delete b.wallRunAttack1061;
  }
 }
 expireSmoke(g,h,opts.token);
 if(!out.duplicate&&temp&&String(temp.appliedToken??'')!==String(opts.token)){remove(b,'Regenerating');out.events.push({status:'Regenerating',kind:'remove',source:'Wild Growth'})}
 if(!out.duplicate&&h==='Lyra')for(const tile of Object.values(g.tiles||{}))for(const enemy of tile.enemies||[]){
  const sources=enemy.statusDurations33628?.Exposed?.sources;
  const source=Array.isArray(sources)&&sources.find(entry=>entry?.source==='H002-003');
  if(source&&String(source.appliedToken)!==String(opts.token))expire(enemy,'source',{source:'H002-003'});
 }
 return out;
}
const HARMFUL=new Set(definitions.rows.filter(row=>row.Type==='Harmful').map(row=>row.Name));
const isHarmful=status=>HARMFUL.has(name(status));
const specificTreatmentStatuses=new Set(['Crippled','Cursed','Diseased','Infected']);
function removableNegativeConditions(unit){
 if(has(unit,'Cursed'))return [];
 return [...new Set(conditions(unit).map(name))].filter(status=>isHarmful(status)&&!specificTreatmentStatuses.has(status));
}
const naturalRestRemoval=new Set(['Bleeding','Shaken','Mana Burn']);
function restSources(unit,condition){
 const metadata=unit?.statusDurations33628?.[condition];
 return Array.isArray(metadata?.sources)?metadata.sources:metadata?[metadata]:[];
}
function hasRestExpiry(unit){
 return conditions(unit).some(condition=>restSources(unit,name(condition)).some(entry=>durationEnded(entry,'rest',{})));
}
function blessedLinksRestOptions1061(g,hero){
 if(g.equipped?.[hero]?.Armor!=='EQ089')return [];
 const unit=body(g,hero);
 return removableNegativeConditions(unit).filter(condition=>{
  const sources=restSources(unit,condition);
  return !naturalRestRemoval.has(condition)&&(!sources.length||sources.some(entry=>!durationEnded(entry,'rest',{})));
 });
}
const hollowPressureField='hollowPressure1061';
function hollowPressureScope(g,round=g?.round){
 const c=g?.campaign;
 return JSON.stringify([c?.instanceId32537,c?.currentQuest,c?.day,c?.questAttempt??c?.attempt,
  g?.questTransitionAuthority33626?.epoch??0,round]);
}
function hollowPressureAvailable(g){
 const c=g?.campaign;
 return c?.activeEvent==='WE015'&&['Q043','Q044','Q045'].includes(c.currentQuest)&&
  [6,7].includes(Number(c.c4Blight))&&!c.downtime&&!c.campaignEnded&&
  (c.questStatus?.[c.currentQuest]||'Available')==='Available'&&
  g[hollowPressureField]?.scope!==hollowPressureScope(g);
}
function pendingHollowPressure(g,h,status){
 if(!hollowPressureAvailable(g)||definitions.byName[name(status)]?.Type!=='Beneficial'||
    !(g.partyHeroes||[]).includes(h)||!(Number(body(g,h)?.hp)>0))return false;
 const p=position(g,h),tile=p&&g.tiles?.[p.x+','+p.y];
 return !!tile&&tile.revealed!==false&&!tile.unrevealed&&!tile.faceDown&&
  (tile.id==='L153'||[tile.terrain,...(Array.isArray(tile.traits)?tile.traits:[tile.traits])].some(value=>/^(Ancient Forest|Spirit|Hollow)$/i.test(value)));
}
function beneficialStatuses(unit){
 const names=new Set(conditions(unit).map(name).filter(value=>definitions.byName[value]?.Type==='Beneficial'));
 if(unit?.inspired)names.add('Inspired');
 if(unit?.stealth)names.add('Stealth');
 return [...names];
}
function hollowPressure(g,h,status,{random=Math.random,log=line=>(g.adventureLog??=[]).unshift(line)}={}){
 const n=name(status);
 if(!pendingHollowPressure(g,h,n)||!beneficialStatuses(body(g,h)).includes(n))return null;
 const roll=1+Math.floor(random()*6);
 const ward=roll<=2&&(g.partyQuestItems||[]).some(item=>typeof item==='string'?item==='LT176':
  item?.id==='LT176'&&(item.qty==null||Number(item.qty)>0));
 const lost=roll<=2&&!ward;
 if(lost)remove(body(g,h),n);
 const receipt={scope:hollowPressureScope(g),round:g.round,hero:h,status:n,roll,lost,ward};
 g[hollowPressureField]=receipt;
 log?.(`Hollow Pressure — ${h} rolls ${roll} for ${n}.`+
  (ward?' The Heartseed Ward prevents its loss.':lost?` ${n} is removed.`:''));
 return receipt;
}
function settleHollowPressure(before,next){
 if(!hollowPressureAvailable(before)||hollowPressureScope(before)!==hollowPressureScope(next))return null;
 const already=next[hollowPressureField];
 if(already?.scope===hollowPressureScope(next))return already;
 for(const h of next.partyHeroes||[]){
  const prior=beneficialStatuses(body(before,h));
  for(const status of beneficialStatuses(body(next,h))){
   if(prior.includes(status))continue;
   const applied=hollowPressure(next,h,status);
   if(applied)return applied;
  }
 }
 return null;
}
function preserveHollowPressure(before,next,{freshAttempt=false,phaseResult=false}={}){
 const saved=before?.[hollowPressureField],incoming=next?.[hollowPressureField];
 if(!freshAttempt&&saved&&saved.scope===hollowPressureScope(next,saved.round)&&
    (!phaseResult||!incoming||incoming.round<=saved.round))next[hollowPressureField]={...saved};
 else if(freshAttempt||!phaseResult||!incoming||incoming.scope!==hollowPressureScope(next,incoming.round))
  delete next[hollowPressureField];
}
function pendingEclipseTile(g,h,n){
 const p=position(g,h),t=p&&g.tiles?.[p.x+','+p.y];
 return t?.id==='L226'&&Number(g.campaign?.c6Sunfall||0)>=6&&definitions.byName[name(n)]?.Type==='Beneficial'&&t.eclipseStatusRound1063!==g.round?t:null;
}
function eclipseCheck(g,h,n,random=Math.random){
 const t=pendingEclipseTile(g,h,n);if(!t)return true;
 t.eclipseStatusRound1063=g.round;
 if(t.firstDawnAid===true||g.campaign?.firstDawnEclipseAid===true)return true;
 const die=1+Math.floor(random()*6);
 if(die<=2){remove(body(g,h),name(n));return false}
 return true;
}
function equipmentImmunity(g,hero,status){
 const equipped=g?.equipped?.[hero],accessories=equipped?.Accessory;
 if(name(status)==='Knocked Down'){
  if(equipped?.Shield==='EQ079')return 'Tower Shield — Fortress';
  if(equipped&&wearWeapon(g,hero,'EQ027'))return 'Titan’s Maul — Unstoppable';
 }
 return name(status)==='Weakened'&&Array.isArray(accessories)&&accessories.includes('EQ109')?'Crown of Resolve — Unbroken':null;
}
function application(unit,status,options={}){
 const n=name(status),blocked=by=>({allowed:false,blockedBy:by});
 const immunity=equipmentImmunity(options.game,options.hero,n);if(immunity)return blocked(immunity);
 if(n==='Burning'&&(has(unit,'Wet')||has(unit,'Fireproof')))return blocked(has(unit,'Wet')?'Wet':'Fireproof');
 for(const [immune,names]of [['Coldproof',['Chilled','Frozen']],['Shockproof',['Shocked','Electrified']],['Venomproof',['Poisoned']],['Consecrated',['Cursed','Hexed']],['Steadfast',['Frightened','Panicked','Shaken']]])if(names.includes(n)&&has(unit,immune))return blocked(immune);
 for(const [immune,eligible]of [['Unstoppable',['Rooted','Knocked Down','Grappled','Restrained'].includes(n)],['Ward',HARMFUL.has(n)]])if(eligible&&has(unit,immune)){remove(unit,immune);return {...blocked(immune),consumed:immune}}
 const face=HARMFUL.has(n)&&has(unit,'Sanctified')&&options.rollSanctified!==false?1+Math.floor((options.random||Math.random)()*6):0;
 if(face===6)return {...blocked('Sanctified'),roll:face};
 if(options.deferShamanicMarkings!==true&&takeShamanicMarkings(options.game,options.hero,n)){
  options.log?.(`Shamanic Markings: ${options.hero} ignores ${n}.`);
  return {...blocked('Shamanic Markings'),consumed:'Shamanic Markings',...(face?{roll:face}:{})};
 }
 return face?{allowed:true,roll:face}:{allowed:true};
}
function attackModifier(unit){return (has(unit,'Berserk')?2:0)+Number(has(unit,'Enraged'))-(has(unit,'Restrained')?1:0)}
const heartOfTheMountain='LT146';
function carriedRelicArmor(game,hero){
 const inventory=game?.inventory?.[hero];
 return Number(Array.isArray(inventory)&&inventory.some(item=>item?.kind==='loot'&&
  item.id===heartOfTheMountain&&Number(item.qty)>0));
}
function canGainArmorRelic(game,hero,id){
 return id!==heartOfTheMountain||carriedRelicArmor(game,hero)===0;
}
function armorValue(unit,base,options={}){let value=Number(base||0)-Number(has(unit,'Vulnerable'))-Number(has(unit,'Cracked Armor'))-Number(has(unit,'Berserk'));if(has(unit,'Corroded'))value=Math.min(value-1,Number(options.printedArmor??unit?.armor??base));return Math.max(0,value)}
function movementError(unit){if(offBoard(unit))return 'This Hero is off the battlefield in Temporal Stasis.';if(has(unit,'Frozen')||has(unit,'Restrained'))return 'Frozen or Restrained figures cannot Move.';if(has(unit,'Stunned'))return 'Stunned figures cannot Move.';if(has(unit,'Rooted')||has(unit,'Knocked Down'))return 'Rooted or Knocked Down figures cannot voluntarily Move.';return null}
function actionError(unit,options={}){if(offBoard(unit))return 'This Hero is off the battlefield in Temporal Stasis.';if(has(unit,'Stunned'))return 'Stunned figures cannot perform Actions or Reactions.';if(options.duringTurn!==false&&has(unit,'Knocked Down'))return 'Your first Action must be Stand while Knocked Down.';return null}
return {TEXT,definitions,recordLastEmber1061,takeLastEmber1061,preserveSpentLastEmber1061,holdFastField1061,holdFast1061,startHoldFast1061,holdFastArmor1061,preserveHoldFast1061,markedAttackBonus1061,ascendantWillPrepare1061,ascendantWillSettle1061,preserveAscendantWill1061,ancientScalesReady1061,migrateAncientScales1061,migrateBladeResolve1061,bladeResolveReady1061,bladeResolveHealth1061,blessedLinksRestOptions1061,hasRestExpiry,heatSinkReduction1061,weatheredDamage1061,steadfastPrayerDamage1061,magicalArmorUsed1061,woundActive,woundPending,woundSetup,woundReconcile,woundPreserve,hollowPressureField,hollowPressureAvailable,pendingHollowPressure,beneficialStatuses,hollowPressure,settleHollowPressure,preserveHollowPressure,pendingEclipseTile,eclipseCheck,name,conditions,has,remove,body,position,isConcealed,ignoresEngagement,offBoard,canEnemyTarget,breakConcealment,maxHp,activationToken,smokeTurn,smokeAllowsMove,placeSmoke,expireSmoke,preserveSmoke,shamanicMarkingsReceipt,grantShamanicMarkings,preserveShamanicMarkings,preparedPositionReceipt,grantPreparedPosition,preparedPositionArmor,takePreparedPosition,preservePreparedPosition,isHarmful,removableNegativeConditions,equipmentImmunity,application,recordApplication,recordTemporaryApplication,rallyInspiration,rolloverInspiration1061,printedAttackStatus,recordPrintedAttackStatus,expire,expireRound,withRecovery,withHealingOwner,currentHealingOwner,recoveryAmount,preserveEclipseRecovery,setRecoveryInterceptor1074,additionalActions,attackModifier,armorValue,carriedRelicArmor,canGainArmorRelic,defensiveSlashField1061,defensiveSlashArmor1061,tacticalAdvanceArmor1061,shieldEscortArmor1061,preserveShieldEscort1061,recordTacticalAdvance1061,recordDefensiveSlash1061,preserveDefensiveSlash1061,attackEffects,killEffects,damage,heroDamage,stingingSwarm1061,currentHeroDamageOptions,deferredHeroFate,afterHeroDamage,wolfPackRecoveryBlocked,lastCitadelHealthLoss1061,armorDefenseReady1061,damageArmor1061,directHeroDamage1061,knightPlateProtectorReady1061,reinforcedDamageCard1061,reinforcedUsed1061,shortDeckOverchargedCard1061,volatileMagicCard1061,armVolatileMagic1061,normalizeVolatileMagic1061,takeVolatileMagic1061,expireVolatileMagic1061,preserveVolatileMagic1061,arcaneOverloadEligible1061,arcaneOverloadCard1061,ironLongswordParry1061,woodenBuckler1061,newEquipmentDefenseUse1061,shieldWallArmor1061,preserveArmorDefense1061,preserveMalacharOwnEffectDefense1061,preserveScaleMail1061:preserveArmorDefense1061,trailwiseReady,trailwiseDamage,setDamageInterceptor1074,start,end,heroStart,heroEnd,nightglassEquipped,takeOpeningCut,moveActionsUsed,recordMoveActions,heavyMoveError,recordEquipmentMove,equipmentLocationsMoved1061,deadlyAim,takeFirstAttackWeaponBonus,wearWeapon,heartseekerActivation1061,takeHeartseeker1061,preserveHeartseeker1061,vanguardFreeMoveError1061,deadeye,meleeAttackSource,takeRootedStance,takeIronDaggerQuickDraw,takeWornEdge,armCleavingEdge,takeCleavingEdge,markHeroDefeated,movementError,actionError,canArmInnerFocus1061,innerFocus1061,armInnerFocus1061,takeInnerFocus1061,armWallRunAttack1061,wallRunAttackBonus1061,takeWallRunAttack1061,preserveWallRunAttack1061,innerFocusActionCost1061,recordKaelCard1061,kaelCardsPlayed1061,preserveInnerFocus1061,canArmPerfectForm,armPerfectForm,perfectForm,preservePerfectForm};
});
