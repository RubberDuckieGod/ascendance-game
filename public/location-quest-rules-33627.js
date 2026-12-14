// Shared first-Reveal receipts and the authored Q003 Vault Key / sealed armory.
(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const api=factory(
  ()=>node?require('./enemy-world-v1074.js'):root.ascEnemyWorld1074,
  ()=>node?require('./encounter-effects-v1070.js').LOOT:root.ascEncounterEffects1070?.LOOT,
  ()=>node?require('./masterworks-downtime-rules-1061.js'):root.ascMasterworksDowntime1061,
 );
 if(node)module.exports=api;else root.ascLocationQuestRules33627=api;
})(globalThis,(enemyWorld,lootDefinitions,lootStockRules)=>{
'use strict';
const keyId='LT118',questId='Q003',locationId='L017';
const crystalId='LT126',beaconOp='LIGHT_Q003_BEACON',beaconReceiptField='beaconReceipt1061',crystalReceiptField='q003BeaconCrystal1061';
const watchtowerRestorationField='q003WatchtowerRestoration1061';
const beaconTravelEffect='Q003: during WE002 reduce the first Travel Encounter by 1 Goblin Scout.';
const watchtowerEnemyStock={E004:5,E002:3,E001:2};
const statusRules=()=>typeof module==='object'&&module.exports?require('./status-rules-33627.js'):globalThis.ascStatusRules33627;
const copy=v=>v==null?v:JSON.parse(JSON.stringify(v));
const body=(g,h)=>h==='Aldric'?g:h==='Lyra'?g?.lyra:h==='Seraphine'?g?.seraphine:g?.heroRuntimeStates?.[h]||g?.extraHeroes?.[h];
const pos=(g,h)=>h==='Aldric'?g?.hero:body(g,h);
const party=g=>Array.isArray(g?.partyHeroes)?g.partyHeroes:[];
const raider=en=>!!en&&(en.type==='Raider'||en.enemyId==='E001'||en.id==='E001'||/\bGoblin Raider\b/i.test(String(en.name||'')));
const qstate=g=>g?.campaign?.q003;
function active(g){
 const c=g?.campaign;if(!c||c.currentQuest!==questId||c.downtime===true||c.campaignEnded)return false;
 const status=c.questStatus?.[questId]||'Available',victory=c.afterQuestExplore32920;
 return status==='Available'||status==='Completed'&&victory?.active===true&&victory.quest===questId;
}
function q054SaltCryptPassage(g,fromKey,toKey){
 const c=g?.campaign,q=c?.c56Quest;
 if(g?.phase!=='Hero Phase'||c?.currentQuest!=='Q054'||c.activeEvent!=='WE018'||c.downtime||c.campaignEnded||
    (c.questStatus?.Q054??'Available')!=='Available'||q?.id!=='Q054'||q.resolved)return false;
 const from=g.tiles?.[fromKey],to=g.tiles?.[toKey],bell=q.objectives?.['L184#0'];
 if(from?.id!=='L183'||to?.id!=='L184'||[from,to].some(tile=>tile.revealed===false||tile.unrevealed||tile.faceDown)||
    bell?.loc!=='L184'||bell.max!==2||![1,2].includes(bell.hp))return false;
 const living=(from.enemies||[]).filter(enemy=>Number(enemy.hp)>0),world=enemyWorld();
 return living.length===1&&!living[0].summoned1074&&world?.enemyId(living[0])==='E100'&&
  world.edges(g,fromKey).some(edge=>edge.key===toKey&&!edge.blocked&&!edge.fractured);
}
function append(g,message){g.adventureLog??=[];g.adventureLog.unshift(message);if(g.adventureLog.length>1000)g.adventureLog.length=1000}
function beaconActive(g){return active(g)&&(g.campaign.questStatus?.Q003??'Available')==='Available'&&!qstate(g)?.resolved}
function beaconTile(g){
 return Object.entries(g?.tiles||{}).find(([,tile])=>tile.id===locationId&&tile.revealed!==false&&!tile.unrevealed&&!tile.faceDown);
}
function beaconLit(g){return !!(qstate(g)?.beaconLit||beaconTile(g)?.[1].beaconLit)}
function paidBeaconReceipt(receipt){
 return typeof receipt?.commandId==='string'&&!!receipt.commandId&&typeof receipt.hero==='string'&&!!receipt.hero&&
  Number.isSafeInteger(receipt.round)&&receipt.round>0&&typeof receipt.tileKey==='string'&&/^-?\d+,-?\d+$/.test(receipt.tileKey)&&
  [1,2].includes(receipt.cost)&&['awarded','already accounted for','unavailable'].includes(receipt.crystal);
}
function watchtowerRestored(g){
 const c=g?.campaign,q=qstate(g);
 if(c?.[watchtowerRestorationField]===true||paidBeaconReceipt(q?.[beaconReceiptField]))return true;
 const crystal=c?.[crystalReceiptField];
 if(crystal?.item===crystalId&&crystal.crystal==='awarded'&&['deck','reserved'].includes(crystal.source)&&paidBeaconReceipt(crystal))return true;
 const tile=c?.currentQuest===questId&&q?.watchtowerRevealed===true&&beaconTile(g)?.[1];
 return !!(tile&&(q.beaconLit===true||tile.beaconLit===true));
}
function rememberWatchtowerRestoration(g,before=g){
 if(!g?.campaign||!watchtowerRestored(before))return false;
 g.campaign[watchtowerRestorationField]=true;
 return true;
}
function watchtowerLongbowUnlocked(g){
 return g?.campaign?.questStatus?.[questId]==='Completed'||watchtowerRestored(g);
}
function q003WatchtowerEnemyAvailable(g,id){
 const limit=watchtowerEnemyStock[id],world=enemyWorld();
 if(!limit||!world)return false;
 let living=0;
 for(const tile of Object.values(g?.tiles||{})){
  for(const enemy of tile?.enemies||[]){
   if(Number(enemy?.hp)>0&&world.enemyId(enemy)===id)living++;
   if(living>=limit)return false;
  }
 }
 return true;
}
function beaconCost(g){return Number(g.round)>0&&g.q003BeaconDiscountRound===Number(g.round)?1:2}
function grantBeaconInstructions(g){
 if(!beaconActive(g))return false;
 g.q003BeaconDiscountRound=Number(g.round||1);
 append(g,'Beacon Instructions: Fallen Watchtower Beacon costs 1 fewer Action this round.');
 return true;
}
function captiveRescueActive(g){
 const campaign=g?.campaign,quest=campaign?.currentQuest,current=campaign?.genericQuest;
 return ['Q006','Q009'].includes(quest)&&!campaign.downtime&&!campaign.campaignEnded&&
  (campaign.questStatus?.[quest]??'Available')==='Available'&&!(current?.id===quest&&current.resolved);
}
function hiddenPrisonRouteBonus(tile){
 return ['L023','L031'].includes(tile.id)||[tile.terrain,tile.type,...(tile.traits||[])].includes('Fortress');
}
function beaconEligibility(g,h){
 if(!beaconActive(g))return {reason:'The Watchtower Beacon can be lit during an active Q003 attempt.'};
 if(beaconLit(g))return {reason:'The Watchtower Beacon is already lit.'};
 const hero=body(g,h),position=pos(g,h),tower=beaconTile(g);
 if(!party(g).includes(h)||!hero||Number(hero.hp||0)<=0)return {reason:'A living participating Hero is required.'};
 if(g.phase!=='Hero Phase'||g.passedHeroes32521?.[h])return {reason:'Light the Beacon during your Hero turn.'};
 const statusError=statusRules()?.actionError(hero);if(statusError)return {reason:statusError};
 if(!tower||!qstate(g)?.watchtowerRevealed)return {reason:'Fallen Watchtower has not been revealed.'};
 if(!position||tower[0]!==`${position.x},${position.y}`)return {reason:'Move to Fallen Watchtower to light the Beacon.'};
 const cost=beaconCost(g);
 if(Number(hero.actions||0)-Number(hero.attackOnlyActions||0)<cost)return {reason:`Lighting the Beacon requires ${cost} general Action${cost===1?'':'s'}.`};
 return {cost,tileKey:tower[0]};
}
function isCrystal(item){return (typeof item==='string'?item:item?.id)===crystalId}
function crystalOutsideStock(g){
 const stash=(g.campaign.partyStash1061?.items||[]).map(row=>row?.item);
 return [g.partyQuestItems,g.lootDiscard,stash,...Object.values(g.inventory||{})]
  .some(rows=>Array.isArray(rows)&&rows.some(isCrystal));
}
function crystalStock(g){
 if(g.fixedLootDeck||g.sealedLootDeck||g.scriptedLootDeck)return null;
 const deck=Array.isArray(g.lootDeck)?g.lootDeck:[],indices=Object.keys(deck).filter(index=>isCrystal(deck[index]));
 // Standard Loot Decks omit Quest Items. This named source has one reserved copy.
 if(!indices.length)return {source:'reserved'};
 if(indices.length!==1)return null;
 const index=Number(indices[0]),row=deck[index];
 if(typeof row==='object'&&(row.sealed||row.scripted||row.fixed||Number(row.qty??1)!==1))return null;
 return {source:'deck',index};
}
function lightBeacon(g,h,commandId){
 const allowed=beaconEligibility(g,h);if(allowed.reason)return {error:allowed.reason};
 const {cost,tileKey}=allowed,q=qstate(g),round=Number(g.round||1),hero=body(g,h);
 const held=!!g.campaign[crystalReceiptField]||crystalOutsideStock(g),stock=held?null:crystalStock(g);
 const restored=watchtowerLongbowUnlocked(g);
 hero.actions=Number(hero.actions)-cost;
 q.beaconLit=true;g.tiles[tileKey].beaconLit=true;
 const receipt={commandId,hero:h,round,tileKey,cost,crystal:stock?'awarded':held?'already accounted for':'unavailable'};
 q[beaconReceiptField]=receipt;
 g.campaign[watchtowerRestorationField]=true;
 append(g,`Q003 OBJECTIVE: ${h} spends ${cost} Action${cost===1?'':'s'} and lights the Beacon. Goblin Scouts lose 1 Movement for the remainder of the Quest.`);
 if(!restored)append(g,'The Watchtower Longbow recipe is unlocked.');
 if(stock){
  if(stock.source==='deck')g.lootDeck.splice(stock.index,1);
  (g.partyQuestItems??=[]).push(crystalId);
  g.campaign[crystalReceiptField]={...receipt,item:crystalId,source:stock.source};
  append(g,'QUEST ITEM FOUND — LT126 Beacon Crystal.');
 }
 return {cost,beacon:copy(receipt),item:stock?crystalId:null,heroChanged:true,patchChanged:true,resourceChanged:!!stock};
}
function beaconLightReceipt(g){return qstate(g)?.[beaconReceiptField]||null}
function beaconVictory(g){
 const tower=beaconTile(g);
 return !!(beaconActive(g)&&qstate(g)?.watchtowerRevealed&&beaconLit(g)&&tower&&!(tower[1].enemies||[]).some(enemy=>Number(enemy.hp)>0));
}
function constrainBeaconCrystal(before,next){
 function retain(old,rows){
  const prior=Array.isArray(old)?old:[],proposed=Array.isArray(rows)?rows:[];
  if(!prior.some(isCrystal)&&!proposed.some(isCrystal))return rows;
  const kept=proposed.filter(item=>!isCrystal(item));
  for(const [index,item] of prior.entries())if(isCrystal(item))kept.splice(index,0,copy(item));
  return kept;
 }
 for(const field of ['partyQuestItems','lootDeck','lootDiscard']){
  const rows=retain(before[field],next[field]);if(rows!==undefined)next[field]=rows;
 }
 for(const h of new Set([...Object.keys(before.inventory||{}),...Object.keys(next.inventory||{})])){
  const rows=retain(before.inventory?.[h],next.inventory?.[h]);if(rows!==undefined)(next.inventory??={})[h]=rows;
 }
}
function preserveBeacon(before,next,{freshAttempt=false}={}){
 if(!next.campaign)return;
 const sameCampaign=!!before?.campaign&&String(before.campaign.instanceId32537||'')===String(next.campaign.instanceId32537||'');
 if(!sameCampaign||!rememberWatchtowerRestoration(next,before))delete next.campaign[watchtowerRestorationField];
 if(sameCampaign&&before.campaign[crystalReceiptField])next.campaign[crystalReceiptField]=copy(before.campaign[crystalReceiptField]);
 else delete next.campaign[crystalReceiptField];
 if(sameCampaign)constrainBeaconCrystal(before,next);
 const sameAttempt=sameCampaign&&!freshAttempt&&before.campaign.currentQuest===questId&&next.campaign.currentQuest===questId;
 if(sameAttempt&&before.q003BeaconDiscountRound===Number(next.round))next.q003BeaconDiscountRound=before.q003BeaconDiscountRound;
 else delete next.q003BeaconDiscountRound;
 if(next.campaign.currentQuest!==questId)return;
 const q=next.campaign.q003??={},lit=sameAttempt&&beaconLit(before),receipt=sameAttempt&&beaconLightReceipt(before);
 q.beaconLit=lit;
 if(receipt)q[beaconReceiptField]=copy(receipt);else delete q[beaconReceiptField];
 for(const tile of Object.values(next.tiles||{}))if(tile.id===locationId){if(lit)tile.beaconLit=true;else delete tile.beaconLit}
}
function awardRaiderKey(g,hero,en,context={}){
 if(!active(g)||!raider(en))return {awarded:false};
 if(context.beforeHp!=null&&!(Number(context.beforeHp)>0)||Number(en.hp)>0&&!context.removed)return {awarded:false};
 g.campaign.q003??={};const q=qstate(g);
 if(q.vaultKeyClaimed3304||q.armoryOpened3304)return {awarded:false};
 g.partyQuestItems=Array.isArray(g.partyQuestItems)?g.partyQuestItems:[];
 const already=g.partyQuestItems.includes(keyId);
 if(!already)g.partyQuestItems.push(keyId);
 g.lootDeck=Array.isArray(g.lootDeck)?g.lootDeck.filter(id=>id!==keyId):[];
 g.lootDiscard=Array.isArray(g.lootDiscard)?g.lootDiscard.filter(id=>id!==keyId):[];
 q.vaultKeyClaimed3304=true;
 q.vaultKeyReceipt33627={item:keyId,hero:party(g).includes(hero)?hero:null,enemy:String(en.roomEnemyId3301||en.uid||en.locationQuestEnemyId33627||en.id||en.type||'E001'),round:Number(g.round||1)};
 append(g,'QUEST ITEM FOUND — LT118 Watchtower Vault Key. At Fallen Watchtower, spend 1 Action to open the sealed armory and draw 1 Equipment Card.');
 return {awarded:!already,item:keyId,receipt:copy(q.vaultKeyReceipt33627)};
}
function captureRaiders(g){return Object.values(g?.tiles||{}).flatMap(t=>(t.enemies||[]).filter(en=>raider(en)&&Number(en.hp)>0).map(en=>{if(!en.roomEnemyId3301&&!en.uid&&!en.locationQuestEnemyId33627){g.locationQuestEnemySeq33627=Number(g.locationQuestEnemySeq33627||0)+1;en.locationQuestEnemyId33627='LQE33627-'+g.locationQuestEnemySeq33627}return copy(en)}))}
function reconcileDefeats(before,after,hero){
 if(!before||!after||before.campaign?.currentQuest!==after.campaign?.currentQuest||String(before.campaign?.instanceId32537||'')!==String(after.campaign?.instanceId32537||''))return {awarded:false};
 const identity=en=>String(en.roomEnemyId3301||en.uid||en.locationQuestEnemyId33627||en.snareEnemyId33622||'');
 const live=Object.values(after.tiles||{}).flatMap(t=>(t.enemies||[]).filter(en=>Number(en.hp)>0));
 for(const en of captureRaiders(before))if(identity(en)&&!live.some(next=>identity(next)===identity(en))){const result=awardRaiderKey(after,hero,{...en,hp:0},{beforeHp:en.hp,removed:true});if(result.awarded)return result}
 return {awarded:false};
}
function armoryEligibility(g,h){
 if(!active(g))return {ok:false,reason:'The sealed armory is available during Q003 and its Victory Exploration.'};
 if(!party(g).includes(h)||!body(g,h))return {ok:false,reason:'A participating Hero is required.'};
 const q=qstate(g)||{};
 if(q.armoryOpened3304)return {ok:false,reason:'The sealed armory is already open.',opened:true,reward:copy(q.armoryReward33627||null)};
 if(Number(body(g,h).hp||0)<=0)return {ok:false,reason:'A Downed Hero cannot open the sealed armory.'};
 if(g.phase!=='Hero Phase'||g.passedHeroes32521?.[h])return {ok:false,reason:'Open the sealed armory during your Hero turn.'};
 const p=pos(g,h),at=Object.entries(g.tiles||{}).find(([,t])=>t.id===locationId);
 if(!at||!p||at[0]!==`${Number(p.x)||0},${Number(p.y)||0}`)return {ok:false,reason:'Move to Fallen Watchtower to open the sealed armory.'};
 if(!(g.partyQuestItems||[]).includes(keyId))return {ok:false,reason:'Defeat a Goblin Raider to find LT118 Watchtower Vault Key.'};
 if(Number(body(g,h).actions||0)-Number(body(g,h).attackOnlyActions||0)<1)return {ok:false,reason:'Opening the sealed armory requires 1 general Action.'};
 const choices=Object.entries(g.equipmentDecks||{}).flatMap(([rarity,ids])=>Array.isArray(ids)?ids.map((id,index)=>({id,rarity,index})):[]).filter(x=>/^EQ\d{3}$/.test(String(x.id)));
 if(!choices.length)return {ok:false,reason:'No Equipment Card remains. The key and Action are preserved.'};
 return {ok:true,tileKey:at[0],choices};
}
function openArmory(g,h,context={}){
 const allowed=armoryEligibility(g,h);if(!allowed.ok)return {error:allowed.reason,opened:!!allowed.opened};
 const roll=Number((context.random||Math.random)()),choice=allowed.choices[Math.min(allowed.choices.length-1,Math.max(0,Math.floor((Number.isFinite(roll)?roll:0)*allowed.choices.length)))];
 const def=typeof context.equipmentById==='function'?context.equipmentById(choice.id):null;
 if(typeof context.equipmentById==='function'&&!def)return {error:'The selected Equipment Card is unavailable. The key and Action are preserved.'};
 const q=qstate(g),s=body(g,h);s.actions=Number(s.actions||0)-1;
 g.partyQuestItems=g.partyQuestItems.filter(id=>id!==keyId);
 g.lootDeck=Array.isArray(g.lootDeck)?g.lootDeck.filter(id=>id!==keyId):[];g.lootDeck.push(keyId);
 g.lootDiscard=Array.isArray(g.lootDiscard)?g.lootDiscard.filter(id=>id!==keyId):[];
 g.equipmentDecks[choice.rarity].splice(choice.index,1);
 g.inventory??={};g.inventory[h]??=[];g.inventory[h].push({key:'equipment:'+choice.id,kind:'equipment',id:choice.id,qty:1});
 q.vaultKeyClaimed3304=true;q.armoryOpened3304=true;
 q.armoryReward33627={hero:h,item:choice.id,name:def?.name||choice.id,rarity:choice.rarity,round:Number(g.round||1),cost:1};
 append(g,`SEALED ARMORY OPENED — ${h} spends 1 Action, returns LT118 Watchtower Vault Key to the Loot Deck, and gains ${choice.id} — ${q.armoryReward33627.name}. Open Inventory to equip it.`);
 return {opened:true,cost:1,item:choice.id,reward:copy(q.armoryReward33627),resourceChanged:true,heroChanged:true,patchChanged:true};
}
function activateWeatheredMapReveal(g,hero,fromKey,tileKey){
 const tile=g?.tiles?.[tileKey];
 if(!fromKey||fromKey===tileKey||!tile?.weatheredMapReveal1061||tile.revealResolved||tile.revealingHero33627||!party(g).includes(hero))return false;
 tile.revealingHero33627=hero;
 tile.revealedRound33627=Number(g.round||1);
 return true;
}
function markReveal(g,k,h){
 const t=g?.tiles?.[k];if(!t)return null;
 t.revealResolved=true;
 if(!t.firstReveal33627){
  t.firstReveal33627={location:String(t.id||''),hero:party(g).includes(h)?h:null,round:Number(g.round||1)};
  if(t.weatheredMapReveal1061)t.firstReveal33627.weatheredMap1061=true;
 }
 delete t.weatheredMapReveal1061;
 return copy(t.firstReveal33627);
}
function supplyRecoveryRevealTitle(locationId){
 if(locationId==='L057')return 'Washed Ashore';
 if(locationId==='L073')return 'Resupply';
 return null;
}
const preparedRefugeLocations=new Set(['L104','L128','L143','L164','L200','L224']);
const livingShelterLocations=new Set(['L126','L138','L150']);
function optionalRecoveryRevealTitle(locationId){
 if(preparedRefugeLocations.has(locationId))return 'Prepared Refuge';
 if(livingShelterLocations.has(locationId))return 'Living Shelter';
 return null;
}
function recoveryRevealTitle(locationId){return supplyRecoveryRevealTitle(locationId)||optionalRecoveryRevealTitle(locationId)}
function revealChoiceTitle(locationId){
 if(locationId==='L001')return 'Fresh Tracks';
 if(locationId==='L009')return 'Loose Stones';
 return recoveryRevealTitle(locationId);
}
function revealChoicePending(g,hero,tile){
 return !!hero&&!!revealChoiceTitle(tile?.id)&&tile.revealResolved===false&&!tile.firstReveal33627&&
  tile.revealingHero33627===hero&&Number(tile.revealedRound33627)===Number(g.round)&&g.phase==='Hero Phase';
}
function revealChoiceSite(g,hero){
 return Object.entries(g?.tiles||{}).find(([,tile])=>revealChoicePending(g,hero,tile));
}
function recoveryChoice(g,hero,tile,choice,label,alternate,choiceError){
 if(!label||!revealChoicePending(g,hero,tile)||tile.revealed===false||tile.unrevealed||tile.faceDown)
  return {error:'Only the revealing Hero may choose this Reveal reward in the current Round.'};
 if(choice!=='recover'&&choice!==alternate)return {error:choiceError};
 return {choice,label};
}
function supplyRecoveryChoice(g,tileKey,hero,choice){
 const tile=g.tiles?.[tileKey];
 return recoveryChoice(g,hero,tile,choice,supplyRecoveryRevealTitle(tile?.id),'supply','Choose 1 Supply or recover 1 Health for this Reveal.');
}
function optionalRecoveryChoice(g,tileKey,hero,choice){
 const tile=g.tiles?.[tileKey];
 return recoveryChoice(g,hero,tile,choice,optionalRecoveryRevealTitle(tile?.id),'skip','Choose whether to recover 1 Health for this Reveal.');
}
function freshTracksTargets(g,tileKey){
 const world=enemyWorld();
 return Object.entries(g.tiles||{}).filter(([destination])=>world.openRevealedConnection(g,tileKey,destination))
  .flatMap(([,tile])=>(tile.enemies||[]).filter(enemy=>Number(enemy.hp)>0).map(enemy=>({
   id:String(enemy.roomEnemyId3301||world.uid(g,enemy)),enemy,name:enemy.name,location:tile.name,
  })));
}
function phaseWeatheredEntrant(g,hero,tileKey,locationId){
 const tile=g.tiles?.[tileKey],position=pos(g,hero);
 return ['Enemy Phase','World Phase'].includes(g.phase)&&tile?.id===locationId&&tile.weatheredMapReveal1061===true&&
  !tile.revealResolved&&tile.revealingHero33627===hero&&tile.revealedRound33627===g.round&&
  Number(body(g,hero)?.hp)>0&&position&&`${position.x},${position.y}`===tileKey;
}
function phaseFreshTracksPending(g,hero,tileKey){return phaseWeatheredEntrant(g,hero,tileKey,'L001')}
function quietRespiteRecipients(g,tileKey){
 const recovery=typeof module==='object'&&module.exports?require('./search-recovery-1061.js'):globalThis.ascSearchRecovery1061;
 return recovery.rationsRecipients(g,tileKey);
}
function phaseQuietRespitePending(g,hero,tileKey){
 if(!phaseWeatheredEntrant(g,hero,tileKey,'L003'))return false;
 const recipients=quietRespiteRecipients(g,tileKey);
 return recipients.length===1&&recipients[0]===hero;
}
function applyPhaseQuietRespite(g,tileKey,hero,choice,log){
 if(!phaseQuietRespitePending(g,hero,tileKey)||!['recover','decline'].includes(choice))
  return {error:'Quiet Respite requires the current forced entry and its Hero’s recovery choice.'};
 const recovery=typeof module==='object'&&module.exports?require('./search-recovery-1061.js'):globalThis.ascSearchRecovery1061;
 const hpBefore=Number(body(g,hero).hp);
 const recovered=choice==='recover'?recovery.recover(g,hero,1):0;
 markReveal(g,tileKey,hero);
 const message=choice==='recover'?`Quiet Respite: ${hero} recovers ${recovered} Health.`:`Quiet Respite: ${hero} declines recovery.`;
 (log||((line)=>append(g,line)))(message);
 return {hpBefore,recovered};
}
function finishFreshTracks(g,tileKey,enemyId,log){
 const targets=freshTracksTargets(g,tileKey),target=targets.find(row=>row.id===enemyId);
 if(targets.length?!target:enemyId!=null)return {error:'Choose a living Enemy in a connected revealed Location for Fresh Tracks.'};
 if(target){
  target.enemy.locationMovePenaltyRound=g.round;
  target.enemy.locationMovePenalty=1;
 }
 const message=target?`Fresh Tracks: ${target.name} gets −1 Movement until end of Round ${g.round}.`:
  'Fresh Tracks: no Enemy in a connected revealed Location.';
 if(log)log(message);else append(g,message);
 return {enemyId:target?.id??null};
}
function applyFreshTracks(g,tileKey,hero,enemyId,log){
 const tile=g.tiles?.[tileKey];
 if(tile?.id!=='L001'||!revealChoicePending(g,hero,tile))return {error:'Only the revealing Hero may resolve Fresh Tracks this Round.'};
 return finishFreshTracks(g,tileKey,enemyId,log);
}
function applyPhaseFreshTracks(g,tileKey,hero,enemyId,log){
 if(!phaseFreshTracksPending(g,hero,tileKey))return {error:'Fresh Tracks requires the current Forced Movement into Forest Path.'};
 const outcome=finishFreshTracks(g,tileKey,enemyId,log);
 if(!outcome.error)markReveal(g,tileKey,hero);
 return outcome;
}
function applyLooseStones(g,tileKey,hero,choice,log=line=>append(g,line)){
 const tile=g.tiles?.[tileKey],unit=body(g,hero);
 if(tile?.id!=='L009'||!revealChoicePending(g,hero,tile)||!unit||Number(unit.hp)<=0)
  return {error:'Only the revealing Hero may resolve Loose Stones this turn.'};
 const world=enemyWorld();
 if(choice==='end-movement'){
  world.apply(g,{type:'endMovement',sourceId:'L009',ability:'Loose Stones',targetId:hero,
   duration:'endCurrentHeroActivation',round:Number(g.round||1)});
  log(`Loose Stones: ${hero}'s movement ends for this turn.`);
  return {choice,damage:0};
 }
 if(choice!=='damage')return {error:'Choose whether to suffer 1 Damage or end movement for Loose Stones.'};
 const before=Number(unit.hp);
 world.apply(g,{type:'damage',sourceId:'L009',ability:'Loose Stones',targetId:hero,amount:1,hazard:true},{log});
 const damage=before-Number(unit.hp);
 if(Number(unit.hp)<=0)statusRules().markHeroDefeated(g,hero);
 log(`Loose Stones: ${hero} suffers ${damage} Damage.`);
 return {choice,damage};
}
const revealArmorLabels={
 L021:'Seat of Power',L043:'Blanketing Fog',L088:'Tempered Resolve',L091:'Defensible Ground',L100:'Tempered Resolve',
 L109:'Tempered Resolve',L112:'Defensible Ground',
 L115:'Tempered Resolve',L118:'Tempered Resolve',L121:'Tempered Resolve',L124:'Tempered Resolve',L162:'Stormbreak',
 L163:'Defensible Ground',L186:'Stormbreak',L192:'Stormbreak',L195:'Stormbreak',L198:'Stormbreak',
 L199:'Relentless Sun',L202:'Defensible Ground',L205:'Defensible Ground',L214:'Relentless Sun'
};
function grantRevealArmor(g,h,id){
 if(!Object.hasOwn(revealArmorLabels,id)||!party(g).includes(h)||!body(g,h))return false;
 return enemyWorld()?.apply(g,{type:'buff',targetId:h,stat:'armor',amount:1,duration:'startNextHeroActivation',
  stackingKey:'locationReveal:'+id,ability:revealArmorLabels[id]})??false;
}
function weatheredFogPhaseReveal(before,next,k){
 const prior=before.tiles?.[k],tile=next.tiles?.[k],receipt=tile?.firstReveal33627;
 if(prior?.id!=='L043'||!prior.weatheredMapReveal1061||prior.revealResolved||tile?.id!==prior.id||
    !tile.revealResolved||tile.weatheredMapReveal1061||receipt?.weatheredMap1061!==true||receipt.location!==tile.id||
    receipt.hero!==tile.revealingHero33627||!party(before).includes(receipt.hero)||
    receipt.round!==Number(before.round)||tile.revealedRound33627!==receipt.round)return false;
 return enemyWorld()?.heroEffects(next,receipt.hero,'buff').some(effect=>
  effect.stackingKey==='locationReveal:L043'&&effect.stat==='armor'&&effect.amount===1&&
  effect.ability===revealArmorLabels.L043&&effect.duration==='startNextHeroActivation')===true;
}
const inspiredRevealIds=new Set(['L130','L145','L154','L166','L223','L229','L235']);
function clearLegacyInspiredMarkers(g,h){
 const markers=[g.rallyInspiredGranted,g.holdFastInspiredGranted,g.seraphine?.inspiredGranted].filter(grants=>grants?.[h]===true);
 for(const grants of markers)delete grants[h];
 return markers.length>0;
}
function grantRevealInspired(g,h,id){
 return inspiredRevealIds.has(id)&&grantNextTurnInspired(g,h,'locationReveal:'+id);
}
function grantNextTurnInspired(g,h,source,context={}){
 if(!party(g).includes(h))return false;
 const unit=body(g,h);
 if(!unit)return false;
 const status=typeof module==='object'&&module.exports?require('./status-rules-33627.js'):globalThis.ascStatusRules33627;
 const healing=typeof module==='object'&&module.exports?require('./healing-summons-rules-33627.js'):globalThis.ascHealingSummonsRules33627;
 const lighting=typeof module==='object'&&module.exports?require('./lighting-loot-rules-1061.js'):globalThis.ascLightingLoot1061;
 const hasCondition=status.has(unit,'Inspired');
 // Retire the old cleanup markers so they cannot clear independent timed sources.
 const legacyMarked=clearLegacyInspiredMarkers(g,h);
 const legacyGrant=hasCondition?legacyMarked:unit.inspired===true;
 const active=g.roomAuthority3300?g.roomAuthority3300.turnHero:g.activeHero;
 const token=active===h?lighting?.ownerActivationToken?.(g,h)||status.activationToken(g,h):unit.statusActivation33627?.start;
 const timing={round:g.round,token};
 if(legacyGrant){
  const tracked=(unit.statusDurations33628?.Inspired?.sources||[]).filter(source=>source.source);
  if(tracked.length)unit.statusDurations33628.Inspired={...tracked.at(-1),sources:tracked};
  if(!hasCondition)(unit.conditions??=[]).push('Inspired');
  status.recordTemporaryApplication(unit,'Inspired',{...timing,wasPresent:tracked.length>0,source:'legacyInspiredFlag',
   duration:'Until the end of the round.'});
 }else if(!hasCondition)healing.grant(g,h,'Inspired',{actor:h,...context},h);
 return status.recordTemporaryApplication(unit,'Inspired',{...timing,wasPresent:hasCondition||legacyGrant,source,
  duration:'Until the end of your next turn.'});
}
function metadata(g){
 if(g?.campaign?.currentQuest!==questId)return null;
 const q=qstate(g)||{},out={quest:questId};
 for(const flag of ['vaultKeyClaimed3304','armoryOpened3304'])out[flag]=!!q[flag];
 for(const receipt of ['vaultKeyReceipt33627','armoryReward33627'])if(q[receipt])out[receipt]=copy(q[receipt]);
 return out;
}
function constrainKeyResources(g,res){
 if(g?.campaign?.currentQuest!==questId||!res)return res;
 const q=qstate(g)||{},owned=(!!q.vaultKeyClaimed3304||(g.partyQuestItems||[]).includes(keyId))&&!q.armoryOpened3304;
 res.partyQuestItems=(Array.isArray(res.partyQuestItems)?res.partyQuestItems:[]).filter(id=>id!==keyId);if(owned)res.partyQuestItems.push(keyId);
 res.lootDeck=(Array.isArray(res.lootDeck)?res.lootDeck:[]).filter(id=>id!==keyId);if(q.armoryOpened3304)res.lootDeck.push(keyId);
 res.lootDiscard=(Array.isArray(res.lootDiscard)?res.lootDiscard:[]).filter(id=>id!==keyId);
 return res;
}
function preserve(before,next,context={}){
 if(next){preserveExplorationRelics(before,next,context);preserveBeacon(before,next,context)}
 if(!before||!next||before.campaign?.currentQuest!==next.campaign?.currentQuest||String(before.campaign?.instanceId32537||'')!==String(next.campaign?.instanceId32537||''))return next;
 // Only the server's validated failed-Quest reset may start a fresh attempt
 // with the same campaign and Quest IDs. Completion also advances the Day,
 // so a Day change alone must not discard canonical receipts.
 if(context.freshAttempt===true)return next;
 if(next.campaign?.currentQuest==='Q027')preserveQ027RelayApproach(before,next);
 if(context.phaseResult!==true)for(const h of party(before)){
  const sources=body(before,h)?.statusDurations33628?.Inspired?.sources;
  if(sources?.some(source=>source.source==='legacyInspiredFlag'))clearLegacyInspiredMarkers(next,h);
 }
 for(const [k,t]of Object.entries(next.tiles||{})){
  const old=before.tiles?.[k];if(!old||old.id!==t.id)continue;
  if(context.weatheredFogPhase===true&&weatheredFogPhaseReveal(before,next,k))continue;
  if(old.id==='L043'&&old.weatheredMapReveal1061&&!old.revealResolved)t.weatheredMapReveal1061=true;
  for(const field of ['revealingHero33627','revealedRound33627']){if(Object.prototype.hasOwnProperty.call(old,field))t[field]=copy(old[field]);else delete t[field]}
  if(old.revealResolved||old.firstReveal33627){t.revealResolved=true;if(old.firstReveal33627)t.firstReveal33627=copy(old.firstReveal33627);else delete t.firstReveal33627}
  else{delete t.firstReveal33627;if(Object.prototype.hasOwnProperty.call(old,'revealResolved'))t.revealResolved=!!old.revealResolved;else delete t.revealResolved}
 }
 if(before.campaign?.currentQuest===questId){
  const old=qstate(before)||{};next.campaign.q003??={};const q=qstate(next);for(const flag of ['vaultKeyClaimed3304','armoryOpened3304'])q[flag]=!!old[flag];for(const receipt of ['vaultKeyReceipt33627','armoryReward33627']){if(old[receipt])q[receipt]=copy(old[receipt]);else delete q[receipt]}
  if(context.phaseResult===true)reconcileDefeats(before,next,context.actor);
 }
 return next;
}

 // A Location Card is a single physical card per Quest. On-board, drawn,
 // temporarily skipped and explicitly discarded cards cannot re-enter the pool.
 const cardId=t=>String(typeof t==='string'?t:t?.id||'').trim().toUpperCase();
 const explorationRelicField='explorationRelics1061';
 function explorationRelicScope(g){
  const c=g?.campaign||{},quest=c.currentQuest||g?.scenario||'',scale=c.playerScaling32761?.current;
  return JSON.stringify([c.instanceId32537||'',quest,c.questAttempt??c.attempt??0,g?.questTransitionAuthority33626?.epoch??0,scale?.id===quest?scale.instance:null]);
 }
 const hasExplorationRelic=(g,h,id)=>party(g).includes(h)&&(g.inventory?.[h]||[]).some(row=>row.kind==='loot'&&row.id===id&&Number(row.qty)>0);
 const explorationRelicState=g=>g?.[explorationRelicField]?.scope===explorationRelicScope(g)?g[explorationRelicField]:null;
 const explorationOrder=g=>(g.pool||[]).map(cardId);
 function journalAlreadyRevealed(g,tileKey){
  const c=g.campaign||{},scale=c.playerScaling32761?.current,quest=c.currentQuest||g.scenario||'';
  const legacyKey=[c.activeEvent||'',quest,c.day||'',scale?.id===quest?scale.instance??'':''].join('|');
  return g.relicQuest3304?.cartographerAwarded?.[legacyKey]===true||Object.entries(g.tiles||{}).some(([key,tile])=>
   key!==tileKey&&key!=='0,0'&&(tile?.firstReveal33627||tile?.revealingHero33627));
 }
 function recordExplorationRelics(g,hero,tileKey,{ordinaryExplore=false}={}){
  const tile=g?.tiles?.[tileKey];if(!tile||!party(g).includes(hero))return {gold:0,tome:false};
  const state=explorationRelicState(g)||{scope:explorationRelicScope(g)};
  let gold=0,tome=false;
  if(!state.firstReveal){
   if(journalAlreadyRevealed(g,tileKey))state.firstReveal={legacy:true,gold:0};
   else{
    gold=party(g).some(h=>hasExplorationRelic(g,h,'LT138'))?10:0;
    state.firstReveal={tile:cardId(tile),hero,gold};
    if(gold){g.gold=Number(g.gold||0)+gold;append(g,"Cartographer’s Journal — first Location revealed this Scenario: the party gains 10 Gold.");}
   }
  }
  delete state.tome;
  const order=explorationOrder(g);
  if(ordinaryExplore&&order[0]&&hasExplorationRelic(g,hero,'LT145')){
   state.tome={hero,round:Number(g.round||1),id:JSON.stringify([state.scope,tileKey,cardId(tile),order[0]]),order};
   tome=true;
  }
  g[explorationRelicField]=state;
  return {gold,tome};
 }
 function explorationTomeOffer(g,hero){
  const pending=explorationRelicState(g)?.tome;
  if(pending?.hero!==hero||!hasExplorationRelic(g,hero,'LT145')||Number(g.round||1)!==pending.round||
     JSON.stringify(pending.order)!==JSON.stringify(explorationOrder(g)))return null;
  const top=g.pool[0];
  return {id:pending.id,top:{id:cardId(top),name:top.name||cardId(top)}};
 }
 function chooseExplorationTome(g,hero,{id,choice}={}){
  const offer=explorationTomeOffer(g,hero);
  if(!offer||offer.id!==id||!['skip','top','bottom'].includes(choice))return {error:'The Tome of Forgotten Lore offer is no longer available.'};
  if(choice==='bottom')g.pool.push(g.pool.shift());
  delete explorationRelicState(g).tome;
  if(choice!=='skip')append(g,`Tome of Forgotten Lore — ${offer.top.name} ${choice==='bottom'?'placed on the bottom':'left on top'} of the Exploration Deck.`);
  return {changed:true,choice};
 }
 function preserveExplorationRelics(before,next,{freshAttempt=false}={}){
  const state=explorationRelicState(before);
  if(state&&!freshAttempt&&state.scope===explorationRelicScope(next))next[explorationRelicField]=copy(state);
  else delete next[explorationRelicField];
 }
 const explorationRelics1061={field:explorationRelicField,owns:hasExplorationRelic,record:recordExplorationRelics,offer:explorationTomeOffer,choose:chooseExplorationTome,preserve:preserveExplorationRelics};
 function locationInPlay(g,t){const id=cardId(t);return !!id&&Object.values(g?.tiles||{}).some(x=>cardId(x)===id)}
 function reservedLocationIds(g,{localPending=null,skipped=[],pendingByHero={}}={}){
  const ids=new Set(Object.values(g?.tiles||{}).map(cardId).filter(Boolean));
  for(const t of [...(Array.isArray(g?.explorationDiscard3304)?g.explorationDiscard3304:[]),localPending,...(Array.isArray(skipped)?skipped:[])]){const id=cardId(t);if(id)ids.add(id)}
  for(const p of Object.values(pendingByHero||{})){if(p?.kind!=='explore')continue;for(const t of [p.tile,...(Array.isArray(p.skipped)?p.skipped:[])]){const id=cardId(t);if(id)ids.add(id)}}
  return ids
 }
 const q055Routes=['L180','L185','L186','L187'];
 const q055Requirements={L186:['L179','L185'],L187:['L186'],L189:['L186']};
 const explorationDirections={N:[0,-1,'S'],E:[1,0,'W'],S:[0,1,'N'],W:[-1,0,'E']};
 function q055Quest(g){const c=g?.campaign;return c?.currentQuest==='Q055'&&c.activeEvent==='WE019'&&c.c56Quest?.id==='Q055'?c.c56Quest:null;}
 function q055RouteIds(g){
  if(!q055Quest(g))return [];
  const revealed=new Set(Object.values(g.tiles||{}).filter(explorationRevealed).map(cardId));
  return q055Routes.filter(id=>revealed.has(id));
 }
 function explorationRevealed(tile){return !!tile&&tile.revealed!==false&&!tile.unrevealed&&!tile.faceDown;}
 function explorationOpen(edge){return edge===true||edge===1||(edge?.open===true&&!edge.blocked&&!edge.fractured);}
 function connectedExploreNeighbor(g,x,y,edges,matches){
  return Object.entries(explorationDirections).some(([dir,[dx,dy,opposite]])=>{
   const nx=x+dx,ny=y+dy,neighbor=g.tiles?.[`${nx},${ny}`];
   return explorationRevealed(neighbor)&&explorationOpen(edges?.[dir])&&explorationOpen(neighbor.edges?.[opposite])&&matches(neighbor,nx,ny);
  });
 }
 function requiredExploreConnection(g,required,x,y,edges){
  return connectedExploreNeighbor(g,x,y,edges,neighbor=>required.includes(cardId(neighbor)));
 }
 function connectedExploreOrigin(g,x,y,edges,origin){
  return connectedExploreNeighbor(g,x,y,edges,(_,nx,ny)=>nx===Number(origin.x)&&ny===Number(origin.y));
 }
 const q068Sunforge={"id":"L225","name":"Sunforge","terrain":"Forge","can":["Forge","Solar","Ruins"],"traits":["Sunscar","Sunforge"],"type":"Solar Forge","edges":{"N":1,"E":0,"S":1,"W":1},"required":"Palace of Noon or Observatory","special":"Q067 Solar Crucible rules override normal effects.","reveal":"Q067 setup.","ongoing":"Production pressure.","encounterLevel":5,"searchLimit":0,"enc":false,"region":"Sunscar Expanse","keywords":["Forge","Heat","Objective"],"searchCount":0,"visited":false,"enemies":[]};
 const q068RouteLocations=['L218','L221','L225','L226','L227'];
 function q068LocationAvailable(g,tile){
  if(g?.campaign?.currentQuest!=='Q068'||cardId(tile)!=='L227')return true;
  const sites=party(g).length===1?['L204','L221']:['L204','L221','L226'];
  const objectives=g.campaign.c56Quest?.objectives;
  return sites.every(id=>objectives?.[id+'#0']?.hp===0);
 }
 function q068RouteLink(g,origin,tile){
  if(g?.campaign?.currentQuest!=='Q068')return false;
  const from=cardId(origin),to=cardId(tile);
  return (origin.can||[]).includes('Solar')&&(from==='L204'&&to==='L221'&&(tile.keywords||[]).includes('Solar')||
   from==='L221'&&to==='L225'&&tile.type==='Solar Forge');
 }
 function q068RequiredConnection(g,tile,x,y,edges){
  if(g?.campaign?.currentQuest!=='Q068')return null;
  const id=cardId(tile),required={L225:['L221'],L226:['L225'],L227:['L226']}[id];
  return required?q068LocationAvailable(g,tile)&&requiredExploreConnection(g,required,x,y,edges):null;
 }
 function q006PrisonPensRoute(g,origin,tile){
  const campaign=g?.campaign;
  return campaign?.currentQuest==='Q006'&&!campaign.downtime&&!campaign.campaignEnded&&
   (campaign.questStatus?.Q006||'Available')==='Available'&&cardId(origin)==='L019'&&cardId(tile)==='L023';
 }
 function q006PrisonPensConnection(g,tile,x,y,edges,origin){
  const from=origin&&g.tiles?.[`${origin.x},${origin.y}`];
  return q006PrisonPensRoute(g,from,tile)?connectedExploreOrigin(g,x,y,edges,origin):null;
 }
 function q009RouteLink(g,origin,t){
  if(g?.campaign?.currentQuest!=='Q009')return false;
  const from=cardId(origin),to=cardId(t);
  return from==='L000'&&to==='L009'||from==='L031'&&to==='L023';
 }
 function q009RouteRequiredConnection(g,t,x,y,edges,origin){
  const from=origin&&g.tiles?.[`${origin.x},${origin.y}`];
  return q009RouteLink(g,from,t)?connectedExploreOrigin(g,x,y,edges,origin):null;
 }
 const q027RelaySites=['L098','L099'],q027RelayField='q027RelayApproach1061',q027RelayOp='Q027_RELAY_APPROACH_1061';
 function q027RelayVaultRequiredConnection(g,tile,x,y,edges,origin){
  if(g?.campaign?.currentQuest!=='Q027'||cardId(tile)!=='L100')return null;
  return connectedExploreNeighbor(g,x,y,edges,(neighbor,nx,ny)=>q027RelaySites.includes(cardId(neighbor))&&
   (!origin||nx===Number(origin.x)&&ny===Number(origin.y)));
 }
 function q027RelayApproach(g){
  const route=g?.[q027RelayField];
  if(g?.campaign?.currentQuest!=='Q027'||!route||!q027RelaySites.includes(cardId(g.tiles?.[route.approach]))||
     cardId(g.tiles?.[route.vault])!=='L100')return null;
  return route;
 }
 function writeQ027RelayEdges(g,route){
  const approach=g.tiles?.[route.approach],vault=g.tiles?.[route.vault];
  if(!q027RelaySites.includes(cardId(approach))||cardId(vault)!=='L100')return;
  (approach.edges??={})[route.edge]=route.cleared?copy(route.openApproach):0;
  (vault.edges??={})[route.reverse]=route.cleared?copy(route.openVault):0;
 }
 function preserveQ027RelayApproach(before,next){
  const route=q027RelayApproach(before);
  if(!route){delete next[q027RelayField];return;}
  next[q027RelayField]=copy(route);
  writeQ027RelayEdges(next,route);
 }
 function revealQ027RelayApproach(g,approach,vault){
  const from=g.tiles?.[approach],to=g.tiles?.[vault];
  if(g.campaign?.currentQuest!=='Q027'||q027RelayApproach(g)||!q027RelaySites.includes(cardId(from))||cardId(to)!=='L100')return false;
  const [x,y]=approach.split(',').map(Number),[vx,vy]=vault.split(',').map(Number);
  const direction=Object.entries(explorationDirections).find(([, [dx,dy]])=>x+dx===vx&&y+dy===vy);
  if(!direction)return false;
  const [edge,[,,reverse]]=direction,openApproach=from.edges?.[edge],openVault=to.edges?.[reverse];
  if(!explorationOpen(openApproach)||!explorationOpen(openVault))return false;
  const route={approach,vault,edge,reverse,openApproach:copy(openApproach),openVault:copy(openVault),bypassed:false,cleared:false};
  g[q027RelayField]=route;
  writeQ027RelayEdges(g,route);
  append(g,`Q027: The Relay Vault approach from ${from.name} is obstructed.`);
  return true;
 }
 function q027RelayConnectionBlocked(g,from,to){
  const route=q027RelayApproach(g);
  return !!route&&!route.cleared&&(from===route.approach&&to===route.vault||from===route.vault&&to===route.approach);
 }
 function q027RelayOptions(g,hero,turnHero=hero){
  const route=q027RelayApproach(g),unit=body(g,hero),position=pos(g,hero);
  const from=position&&`${position.x},${position.y}`;
  if(!route||route.cleared||![route.approach,route.vault].includes(from))return null;
  const to=from===route.approach?route.vault:route.approach;
  if(!explorationRevealed(g.tiles[from])||!explorationRevealed(g.tiles[to]))return null;
  const live=party(g).includes(hero)&&Number(unit?.hp)>0&&!statusRules()?.offBoard(unit);
  const ready=live&&turnHero===hero&&g.phase==='Hero Phase'&&!g.campaign?.downtime&&!g.passedHeroes32521?.[hero]&&
   Number(unit.actions??0)-Number(unit.attackOnlyActions??0)>=1&&!statusRules()?.actionError(unit);
  const pairs=[`${from}>${to}`,`${to}>${from}`,`${from}|${to}`,`${to}|${from}`];
  const map=enemyWorld()?.M.hasPartyQuestItem(g,'LT167');
  const bypass=map&&!route.bypassed&&!g.tiles?.[to]?.sealed&&!g.tiles?.[to]?.gateLocked&&
   !pairs.some(pair=>g.blockedConnections?.[pair]||g.campaign?.blockedConnections?.[pair]);
  return {from,to,ready,bypass};
 }
 function useQ027RelayApproach(g,hero,cmd={},{turnHero=hero,...context}={}){
  const options=q027RelayOptions(g,hero,turnHero);
  if(!options?.ready||options.from!==cmd.from||options.to!==cmd.to)return {error:'Choose the obstructed Relay Vault approach with your active Hero and one general Action.'};
  const route=q027RelayApproach(g);
  if(cmd.action==='clear'){
   body(g,hero).actions--;
   route.cleared=true;
   writeQ027RelayEdges(g,route);
   append(g,`Q027: ${hero} spends 1 Action to clear the Relay Vault obstruction.`);
   return {cost:1,cleared:true,patchChanged:true};
  }
  if(cmd.action!=='bypass'||!options.bypass)return {error:'The party’s Survey Map cannot bypass this obstruction now.'};
  const travel=typeof module==='object'&&module.exports?require('./encounter-effects-v1070.js'):globalThis.ascEncounterEffects1070;
  const result=travel.moveHazard(g,hero,{tileKey:options.to},{...context,q027RelayBypass:true});
  if(result.moved){route.bypassed=true;append(g,`Q027: ${hero} uses the Deepdelver Survey Map to bypass the Relay Vault obstruction.`);}
  return result;
 }
 function caveEntranceNeighbor(tile){
  const categories=['Cave','Mine','Underground'];
  return [tile.terrain,tile.type,...(tile.traits||[])].some(term=>categories.includes(term));
 }
 function caveEntranceRequiredConnection(g,t,x,y,edges,origin){
  if(cardId(t)!=='L012')return null;
  if(origin&&!connectedExploreOrigin(g,x,y,edges,origin))return false;
  return connectedExploreNeighbor(g,x,y,edges,caveEntranceNeighbor)||Object.entries(explorationDirections).some(([dir,[dx,dy]])=>
   explorationOpen(edges?.[dir])&&!g.tiles?.[`${x+dx},${y+dy}`]);
 }
 function caveEntranceReservedExit(g,x,y){
  if(g.tiles?.[`${x},${y}`])return null;
  return Object.entries(explorationDirections).find(([, [dx,dy,opposite]])=>{
   const cx=x+dx,cy=y+dy,cave=g.tiles?.[`${cx},${cy}`];
   return cardId(cave)==='L012'&&explorationRevealed(cave)&&explorationOpen(cave.edges?.[opposite])&&
    !connectedExploreNeighbor(g,cx,cy,cave.edges,caveEntranceNeighbor);
  })?.[0]||null;
 }
 function caveEntranceReservationNear(g,origin){
  return !!origin&&Object.values(explorationDirections).some(([dx,dy])=>
   caveEntranceReservedExit(g,Number(origin.x)+dx,Number(origin.y)+dy));
 }
 function caveEntranceReservedIssue(g,t,x,y,edges){
  const direction=caveEntranceReservedExit(g,x,y);
  if(!direction||caveEntranceNeighbor(t)&&explorationOpen(edges?.[direction]))return '';
  return 'The Cave Entrance exit is reserved for an open connection to a Cave, Mine, or Underground Location.';
 }
 function q055RequiredConnection(g,t,x,y,edges){
  const id=cardId(t),required=q055Quest(g)&&q055Requirements[id];
  if(!required)return null;
  if(id==='L189'&&q055RouteIds(g).length<3)return false;
  return requiredExploreConnection(g,required,x,y,edges);
 }
 function q051ShrineRouteLink(g,origin,tile){
  return g?.campaign?.currentQuest==='Q051'&&cardId(origin)==='L175'&&cardId(tile)==='L177';
 }
 function q051ShrineRequiredConnection(g,tile,x,y,edges){
  if(g?.campaign?.currentQuest!=='Q051'||cardId(tile)!=='L177')return null;
  return requiredExploreConnection(g,['L175'],x,y,edges);
 }
 function q055RouteLink(g,origin,t){return !!q055Quest(g)&&cardId(origin)==='L186'&&cardId(t)==='L189';}
 function q060RouteScope(g){return g?.campaign?.currentQuest==='Q060'&&g.campaign.activeEvent==='WE020';}
 function q060RouteLink(g,origin,t){return q060RouteScope(g)&&cardId(origin)==='L198'&&cardId(t)==='L197';}
 function q060RequiredConnection(g,t,x,y,edges){
  if(!q060RouteScope(g)||cardId(t)!=='L197')return null;
  return requiredExploreConnection(g,['L198'],x,y,edges);
 }
 function q060SuppressesEncounter(g,t){return q060RouteScope(g)&&['L196','L197','L198'].includes(cardId(t));}
 function suppressesFinaleEncounter(g,t){
  const event=g?.campaign?.activeEvent,id=cardId(t);
  return event==='WE012'&&['L122','L123','L124'].includes(id)||
   event==='WE016'&&['L159','L160','L161'].includes(id)||
   event==='WE020'&&['L194','L196','L197','L198'].includes(id)||
   event==='WE024'&&['L233','L234','L235'].includes(id);
 }
 function routePlacementIssue(g,hero,t,x,y,edges,required,quest,actor=pos(g,hero)){
  if(required==null)return '';
  if(!required)return `Connect this ${quest} Location to its required revealed route.`;
  const origin=actor&&g.tiles?.[`${actor.x},${actor.y}`];
  const directions=Object.keys(explorationDirections);
  const rotation=directions.some((_,offset)=>directions.every((dir,i)=>explorationOpen(edges?.[dir])===explorationOpen(t.edges?.[directions[(i-offset+4)%4]])));
  if(!rotation||!explorationRevealed(origin))return `Choose an authored open edge for this ${quest} placement.`;
  const path=Object.entries(explorationDirections).some(([dir,[dx,dy,opposite]])=>
   x===Number(actor.x)+dx&&y===Number(actor.y)+dy&&explorationOpen(origin.edges?.[dir])&&explorationOpen(edges?.[opposite]));
  const terrain=[t.terrain,t.type,...(t.traits||[])];
  return path&&(q055RouteLink(g,origin,t)||q060RouteLink(g,origin,t)||(origin.can||[]).some(term=>terrain.includes(term)))?'':`Explore this ${quest} Location through a legal connection from your Hero.`;
 }
 function q055RoutePlacementIssue(g,hero,t,x,y,edges){return routePlacementIssue(g,hero,t,x,y,edges,q055RequiredConnection(g,t,x,y,edges),'Q055');}
 function q060RoutePlacementIssue(g,hero,t,x,y,edges,actor){
  const check=q060RequiredConnection(g,t,x,y,edges)??(q060RouteScope(g)&&cardId(t)==='L196'?true:null);
  return routePlacementIssue(g,hero,t,x,y,edges,check,'Q060',actor);
 }
 function releaseQ055Chainworks(g,context={}){
  const q=q055Quest(g),flags=q?.flags,c=g?.campaign,routeIds=q055RouteIds(g),gated=flags?.gated?.L189;
  if(!q||q.resolved||c.downtime||c.campaignEnded||(c.questStatus?.Q055??'Available')!=='Available'||
     !Array.isArray(g.pool)||routeIds.length<3||gated?.id!=='L189'||gated.c56GateNeed!==3)return {changed:false,released:false,routeIds};
  // A saved reservation is the existing physical tile. Move it once, retaining the pool order.
  if(!reservedLocationIds(g,context).has('L189')&&!g.pool.some(t=>cardId(t)==='L189')){
   delete gated.c56GateNeed;
   g.pool.push(gated);
  }
  delete flags.gated.L189;
  flags.q055ChainworksReleased33627??={round:Number(g.round||1),routeIds};
  return {changed:true,released:true,routeIds};
 }
 function preserveQ055Route(before,next){
  const old=q055Quest(before),a=before?.campaign,b=next?.campaign;
  if(!old||b?.currentQuest!=='Q055'||b.activeEvent!=='WE019'||a.day!==b.day||a.instanceId32537!==b.instanceId32537)return;
  if(!q055Quest(next))b.c56Quest=copy(old);
  const flags=b.c56Quest.flags??={},prior=old.flags||{};
  if(prior.gated?.L189)(flags.gated??={}).L189=copy(prior.gated.L189);
  else if(flags.gated)delete flags.gated.L189;
  if(prior.q055ChainworksReleased33627)flags.q055ChainworksReleased33627=copy(prior.q055ChainworksReleased33627);
  else delete flags.q055ChainworksReleased33627;
 }
 function q056Quest(g){const c=g?.campaign;return c?.currentQuest==='Q056'&&c.activeEvent==='WE019'&&c.c56Quest?.id==='Q056'?c.c56Quest:null;}
 function q056LighthouseOpenBy(g){
  const lighthouse=Object.values(g.tiles||{}).find(t=>t?.id==='L187'&&explorationRevealed(t));
  if(!lighthouse)return null;
  if(Number(lighthouse.searchCount||0)>0)return 'search';
  return Array.isArray(lighthouse.enemies)&&lighthouse.enemies.every(en=>en?.hp!=null&&Number.isFinite(Number(en.hp))&&Number(en.hp)<=0)?'clear':null;
 }
 function q056BeaconVaultAvailable(g,t){
  const q=cardId(t)==='L188'&&q056Quest(g);
  return !q||!!q.flags?.q056BeaconVaultReleased33627||!!q056LighthouseOpenBy(g);
 }
 function releaseQ056BeaconVault(g,context={}){
  const q=q056Quest(g),c=g?.campaign,flags=q?.flags,vault=flags?.gated?.L188;
  const result={changed:false,released:false};
  if(!q||q.resolved||c.downtime||c.campaignEnded||(c.questStatus?.Q056??'Available')!=='Available'||!Array.isArray(g.pool))return result;
  for(const card of [vault,...g.pool,...Object.values(g.tiles||{})]){
   if(card?.id!=='L188'||card.enc!==true)continue;
   card.enc=false;result.changed=true;
  }
  if(vault?.id!=='L188'||vault.c56GateNeed!==1)return result;
  const openedBy=q056LighthouseOpenBy(g);
  if(!openedBy)return result;
  const played=locationInPlay(g,vault);
  const legacySkipped=Array.isArray(context.legacyPending?.skipLoc)?context.legacyPending.skipLoc:[];
  if(!played&&(reservedLocationIds(g,context).has('L188')||cardId(context.legacyPending?.pLoc)==='L188'||
     legacySkipped.some(t=>cardId(t)==='L188')))return result;
  if(!played&&!g.pool.some(t=>cardId(t)==='L188')){
   delete vault.c56GateNeed;
   g.pool.push(vault);
  }
  delete flags.gated.L188;
  flags.q056BeaconVaultReleased33627??={round:Number(g.round||1),openedBy};
  return {changed:true,released:true,openedBy};
 }
 function preserveQ056BeaconVault(before,next){
  const old=q056Quest(before),a=before?.campaign,b=next?.campaign;
  if(!old||b?.currentQuest!=='Q056'||b.activeEvent!=='WE019'||a.day!==b.day||a.instanceId32537!==b.instanceId32537)return;
  if(!q056Quest(next))b.c56Quest=copy(old);
  const flags=b.c56Quest.flags??={},prior=old.flags||{};
  if(prior.gated?.L188)(flags.gated??={}).L188=copy(prior.gated.L188);
  else if(flags.gated)delete flags.gated.L188;
  if(prior.q056BeaconVaultReleased33627)flags.q056BeaconVaultReleased33627=copy(prior.q056BeaconVaultReleased33627);
  else delete flags.q056BeaconVaultReleased33627;
 }
 const q059Routes=['L194','L195','L196'];
 const q059ReleaseFields={L197:'q059DeepheartReleased33627',L198:'q059LeviathanHeartReleased33627'};
 function q059Quest(g){const c=g?.campaign;return c?.currentQuest==='Q059'&&c.activeEvent==='WE020'&&c.c56Quest?.id==='Q059'?c.c56Quest:null;}
 function q059GateScope(g){
  const q=q059Quest(g),c=g?.campaign;
  return !!q&&!c.downtime&&!c.campaignEnded&&(!q.resolved&&(c.questStatus?.Q059??'Available')==='Available'||c.afterQuestExplore32920?.quest==='Q059'&&c.afterQuestExplore32920.active===true);
 }
 function q059RouteIds(g){
  if(!q059Quest(g))return [];
  const revealed=new Set(Object.values(g.tiles||{}).filter(explorationRevealed).map(cardId));
  return q059Routes.filter(id=>revealed.has(id));
 }
 function q059RouteNeed(g){
  const authored=q059Quest(g)?.flags?.q059RouteNeed;
  if(authored===2||authored===3)return authored;
  const sigil=(g?.partyQuestItems||[]).some(t=>cardId(t)==='LT183')||
   party(g).some(h=>(g.inventory?.[h]||[]).some(t=>t.kind==='loot'&&t.id==='LT183'&&Number(t.qty)>0));
  return sigil?2:3;
 }
 function q059LocationAvailable(g,t){
  const id=cardId(t),field=q059ReleaseFields[id],q=field&&q059Quest(g);
  if(!q)return true;
  if(q.flags?.[field])return true;
  return id==='L197'?q059RouteIds(g).length>=q059RouteNeed(g):!!enemyWorld()?.q059DeepheartClear?.(g);
 }
 function q059RequiredConnection(g,t,x,y,edges){
  const id=cardId(t);
  if(!q059Quest(g)||!Object.hasOwn(q059ReleaseFields,id))return null;
  return q059LocationAvailable(g,t)&&requiredExploreConnection(g,id==='L197'?q059Routes:['L197'],x,y,edges);
 }
 function q059RoutePlacementIssue(g,hero,t,x,y,edges){return routePlacementIssue(g,hero,t,x,y,edges,q059RequiredConnection(g,t,x,y,edges),'Q059');}
 function reservedRouteLocation(g,context,id){
  const legacy=context.legacyPending,skipped=Array.isArray(legacy?.skipLoc)?legacy.skipLoc:[];
  return reservedLocationIds(g,context).has(id)||cardId(legacy?.pLoc)===id||skipped.some(t=>cardId(t)===id);
 }
 function releaseQ059Held(g,id,context,receipt){
  const flags=q059Quest(g)?.flags,field=q059ReleaseFields[id];
  if(!flags||flags[field]||!q059GateScope(g)||!Array.isArray(g.pool))return false;
  const held=flags.gated?.[id],played=locationInPlay(g,id),inPool=g.pool.find(t=>cardId(t)===id);
  if(held?.id!==id&&!played&&!inPool)return false;
  if(!played&&reservedRouteLocation(g,context,id))return false;
  if(!played&&!inPool){
   delete held.c56GateNeed;
   g.pool.push(held);
  }
  if(flags.gated)delete flags.gated[id];
  flags[field]=receipt;
  return true;
 }
 function releaseQ059Deepheart(g,context={}){
  const routeIds=q059RouteIds(g),needed=q059RouteNeed(g);
  const changed=routeIds.length>=needed&&releaseQ059Held(g,'L197',context,{round:Number(g.round||1),routeIds,needed});
  return {changed,released:changed,routeIds,needed};
 }
 function releaseQ059LeviathanHeart(g,context={}){
  const proof=q059Quest(g)&&enemyWorld()?.q059DeepheartClear?.(g);
  const changed=!!proof&&releaseQ059Held(g,'L198',context,{round:Number(g.round||1),deepheartTileKey:proof.tileKey});
  return {changed,released:changed};
 }
 function reconcileQ059Gates(g,context={}){
  const q=q059Quest(g);
  if(!q059GateScope(g)||!q?.flags||!Array.isArray(g.pool))return {changed:false};
  let reserved=false;
  for(const id of Object.keys(q059ReleaseFields)){
   if(q059LocationAvailable(g,id)||reservedRouteLocation(g,context,id))continue;
   const index=g.pool.findIndex(t=>t?.id===id);
   if(index<0)continue;
   const [held]=g.pool.splice(index,1),gated=q.flags.gated??={};
   held.c56GateNeed=id==='L197'?q059RouteNeed(g):1;
   gated[id]??=held;
   reserved=true;
  }
  const deepheart=releaseQ059Deepheart(g,context),heart=releaseQ059LeviathanHeart(g,context);
  return {changed:reserved||deepheart.changed||heart.changed};
 }
 function preserveQ059Gates(before,next){
  const old=q059Quest(before),a=before?.campaign,b=next?.campaign;
  if(!old||b?.currentQuest!=='Q059'||b.activeEvent!=='WE020'||a.day!==b.day||a.instanceId32537!==b.instanceId32537)return;
  if(!q059Quest(next))b.c56Quest=copy(old);
  const flags=b.c56Quest.flags??={},prior=old.flags||{};
  for(const [id,field] of Object.entries(q059ReleaseFields)){
   if(prior.gated?.[id])(flags.gated??={})[id]=copy(prior.gated[id]);
   else if(flags.gated)delete flags.gated[id];
   if(prior[field])flags[field]=copy(prior[field]);
   else delete flags[field];
  }
  if(prior.q059RouteNeed===2||prior.q059RouteNeed===3)flags.q059RouteNeed=prior.q059RouteNeed;
  else delete flags.q059RouteNeed;
 }
 const q071Routes=['L228','L229','L230','L231','L232'];
 function q071Quest(g){
  const c=g?.campaign;
  return c?.currentQuest==='Q071'&&c.activeEvent==='WE024'&&c.c56Quest?.id==='Q071'?c.c56Quest:null;
 }
 function q071RouteNeed(g){
  const key=(g?.partyQuestItems||[]).some(item=>cardId(item)==='LT189'&&(typeof item==='string'||item.qty==null||Number(item.qty)>0))||
   party(g).some(hero=>(g.inventory?.[hero]||[]).some(item=>item.kind==='loot'&&item.id==='LT189'&&Number(item.qty)>0));
  return key?3:4;
 }
 function q071RouteIds(g){
  if(!q071Quest(g))return [];
  const revealed=new Set(Object.values(g.tiles||{}).filter(explorationRevealed).map(cardId));
  return q071Routes.filter(id=>revealed.has(id));
 }
 function q071LocationAvailable(g,tile){
  const q=q071Quest(g),c=g?.campaign;
  if(!q||cardId(tile)!=='L233')return true;
  return !q.resolved&&!c.downtime&&!c.campaignEnded&&(c.questStatus?.Q071??'Available')==='Available'&&Number(q.counters?.ascent||0)<8&&
   q071RouteIds(g).length>=q071RouteNeed(g);
 }
 function q071RequiredConnection(g,tile,x,y,edges){
  if(!q071Quest(g)||cardId(tile)!=='L233')return null;
  return q071LocationAvailable(g,tile)&&requiredExploreConnection(g,q071Routes,x,y,edges);
 }
 function q071RoutePlacementIssue(g,hero,tile,x,y,edges,origin){
  return routePlacementIssue(g,hero,tile,x,y,edges,q071RequiredConnection(g,tile,x,y,edges),'Q071',origin);
 }
 function releaseQ071CrownChamber(g,context={}){
  const q=q071Quest(g),held=q?.flags?.gated?.L233;
  if(cardId(held)!=='L233'||!Array.isArray(g.pool)||!q071LocationAvailable(g,held)||reservedRouteLocation(g,context,'L233'))return false;
  if(!locationInPlay(g,'L233')&&!g.pool.some(item=>cardId(item)==='L233')){
   delete held.c56GateNeed;
   g.pool.push(held);
  }
  delete q.flags.gated.L233;
  return true;
 }
 function preserveQ071Gate(before,next){
  const prior=q071Quest(before),current=q071Quest(next),a=before?.campaign,b=next?.campaign;
  if(!prior||!current||a.day!==b.day||a.instanceId32537!==b.instanceId32537)return;
  if(prior.flags?.gated?.L233)((current.flags??={}).gated??={}).L233=copy(prior.flags.gated.L233);
  else if(current.flags?.gated)delete current.flags.gated.L233;
 }
 function recoverQ054SaltCrypt(g,context){
  // Only the room knows whether every saved or live Explore reservation is clear.
  if(!Object.hasOwn(context,'pendingByHero')||Object.values(context.pendingByHero||{}).some(Boolean)||
     context.localPending||context.skipped?.length||context.legacyPending?.pLoc||context.legacyPending?.skipLoc?.length||
     g.pendingExploreHero3257||g.specialLocationReveal||g.caseAreaRevealPending)return false;
  const c=g.campaign,q=c?.c56Quest,origin=g.tiles?.['0,0'],bell=q?.objectives?.['L184#0'];
  if(g.phase!=='Hero Phase'||c?.currentQuest!=='Q054'||c.activeEvent!=='WE018'||c.downtime||c.campaignEnded||
     (c.questStatus?.Q054??'Available')!=='Available'||q?.id!=='Q054'||q.resolved||party(g).length<2||
     Object.keys(g.tiles||{}).length!==1||origin?.id!=='L183'||origin.revealed===false||origin.unrevealed||origin.faceDown||
     q.flags?.revealed?.L184||bell?.loc!=='L184'||bell.max!==2||![1,2].includes(bell.hp)||reservedLocationIds(g,context).has('L184'))return false;
  const crypts=g.pool.filter(card=>cardId(card)==='L184'),crypt=crypts[0];
  const open=edge=>edge===true||edge===1||(edge?.open===true&&!edge.blocked&&!edge.fractured);
  if(crypts.length!==1||crypt?.id!=='L184'||origin.terrain!=='Ruins'||crypt.terrain!=='Ruins'||crypt.visited||
     !Array.isArray(crypt.enemies)||crypt.enemies.length||!open(origin.edges?.N)||!open(crypt.edges?.S))return false;
  g.pool.splice(g.pool.indexOf(crypt),1);
  crypt.revealed=true;crypt.visited=false;delete crypt.unrevealed;delete crypt.faceDown;
  g.tiles['0,-1']=crypt;
  ((q.flags??={}).revealed??={}).L184=true;
  return true;
 }
 const q063Road={
  id:'L208',name:'Scorched Road',terrain:'Desert',can:['Desert','Road','Ruins'],
  traits:['Sunscar','Road'],type:'Road',edges:{N:1,E:1,S:1,W:0},required:null,
  special:'At Sunfall 3+, first Move through here each Round may cost +1 Action when a Heat Hazard is active.',
  reveal:'Q061 Road Ward site.',ongoing:'Heat route.',encounterLevel:3,searchLimit:1,enc:true,
  region:'Sunscar Expanse',keywords:['Heat','Objective'],searchCount:0,visited:false,enemies:[],
 };
 function q063Exploring(g){
  const c=g?.campaign;
  if(c?.currentQuest!=='Q063'||c.downtime||c.campaignEnded||g.phase!=='Hero Phase'||g.tiles?.['0,0']?.id!=='L214')return false;
  const status=c.questStatus?.Q063??'Available';
  return status==='Available'&&!c.c56Quest?.resolved||
   status==='Completed'&&c.afterQuestExplore32920?.active===true&&c.afterQuestExplore32920.quest==='Q063';
 }
 function q034PerchAvailable(g,tile){
  return g?.campaign?.currentQuest!=='Q034'||cardId(tile)!=='L050'||
    Object.values(g.tiles||{}).some(t=>cardId(t)==='L094'&&explorationRevealed(t));
 }
 function q034PerchPlacementIssue(g,tile,x,y,edges){
  if(g?.campaign?.currentQuest==='Q034'&&cardId(tile)==='L050'&&
     !requiredExploreConnection(g,['L094'],x,y,edges))return 'Dragon’s Perch requires an open connection to Stonegate Pass.';
  return '';
 }
 const q003AncientPortal={
  id:'L049',name:'Ancient Portal',terrain:'Ruins',can:['Ruins','Forest','Plains','Sacred','Arcane'],
  traits:['Outdoor','Ancient Structure'],type:'Ancient Structure',edges:{N:1,E:1,S:1,W:1},required:'Ancient Ruins',
  special:'Dormant Gateway — inactive until a Hero spends 1 Action to activate it. Arcane Conduit — once active, a Hero here may spend 1 Action to Teleport to any revealed Ancient Portal. This is Special Movement and does not require adjacency.',
  reveal:'Arcane Resonance — The revealing Hero may remove 1 negative Condition or recover 1 Health.',
  ongoing:'None.',encounterLevel:3,searchLimit:1,enc:true,region:'Stonebrook Valley',keywords:['Portal','Arcane'],
  searchCount:0,visited:false,enemies:[],
 };
 function q003PortalRequiredConnection(g,tile,x,y,edges,origin){
  if(g.campaign?.currentQuest!=='Q003'||cardId(tile)!=='L049')return null;
  const from=origin&&g.tiles?.[`${origin.x},${origin.y}`];
  return active(g)&&cardId(from)==='L005'&&connectedExploreOrigin(g,x,y,edges,origin);
 }
 const q035Route=['L116','L117','L118','L119','L120','L121'];
 const q035Qualifying=['L116','L117','L118','L120'];
 function q035HasMasterKey(g){
  return (g?.partyQuestItems||[]).some(item=>cardId(item)==='LT171'&&(typeof item==='string'||item.qty==null||Number(item.qty)>0));
 }
 function q035RevealNeed(g){return q035HasMasterKey(g)?3:4;}
 function q035RevealedRoute(g){
  const revealed=new Set(Object.values(g.tiles||{}).filter(explorationRevealed).map(cardId));
  return q035Qualifying.filter(location=>revealed.has(location));
 }
 function q035LocationAvailable(g,tile){
  if(g?.campaign?.currentQuest!=='Q035')return true;
  const id=cardId(tile);
  if(id==='L122')return q035RevealedRoute(g).length>=q035RevealNeed(g);
  if(id==='L123'){
   const record=g.campaign.c34Quest?.flags?.q035CoreReached;
   return Object.entries(g.tiles||{}).some(([key,location])=>location.id==='L122'&&explorationRevealed(location)&&
    (record===key||location.visited===true||party(g).some(hero=>Number(body(g,hero)?.hp)>0&&`${pos(g,hero)?.x},${pos(g,hero)?.y}`===key)));
  }
  return true;
 }
 function q035RequiredConnection(g,tile,x,y,edges){
  const id=cardId(tile);
  if(g?.campaign?.currentQuest!=='Q035'||!['L122','L123'].includes(id))return null;
  return q035LocationAvailable(g,tile)&&requiredExploreConnection(g,id==='L122'?q035Route:['L122'],x,y,edges);
 }
 const q038Wilderness=['L132','L133','L135','L136','L137'];
 function q038RouteLink(g,origin,tile){
  return g?.campaign?.currentQuest==='Q038'&&cardId(origin)==='L127'&&cardId(tile)==='L132';
 }
 function q038RevealedWilderness(g){
  const ids=new Set(Object.values(g.tiles||{}).filter(explorationRevealed).map(cardId));
  return q038Wilderness.filter(id=>ids.has(id));
 }
 function q038LocationAvailable(g,tile){
  return g?.campaign?.currentQuest!=='Q038'||cardId(tile)!=='L138'||q038RevealedWilderness(g).length>=3;
 }
 function q039RequiredConnection(g,tile,x,y,edges){
  if(g?.campaign?.currentQuest!=='Q039'||cardId(tile)!=='L139')return null;
  return requiredExploreConnection(g,['L137','L138'],x,y,edges);
 }
 // Locations!L157 and Quests!I48 use scenario conditions rather than literal tile names.
 function q045RequiredConnection(g,tile,x,y,edges){
  if(g?.campaign?.currentQuest!=='Q045'||cardId(tile)!=='L155')return null;
  return requiredExploreConnection(g,['L153','L154'],x,y,edges);
 }
 const q047Approach=['L156','L157','L158'];
 const q047RouteLocations=[...q047Approach,'L159','L160'];
 function q047RouteLink(g,origin,tile){
  return g?.campaign?.currentQuest==='Q047'&&['L156','L157'].includes(cardId(origin))&&cardId(tile)==='L158';
 }
 function q047Quest(g){
  const c=g?.campaign;
  return c?.currentQuest==='Q047'&&c.c34Quest?.id==='Q047'?c.c34Quest:null;
 }
 function q047AtBloomGate(g,hero,tileKey){
  const tile=g.tiles?.[tileKey],position=pos(g,hero);
  return cardId(tile)==='L159'&&explorationRevealed(tile)&&Number(body(g,hero)?.hp)>0&&
   position!=null&&tileKey===`${position.x},${position.y}`;
 }
 function q047RecordGateEntry(g,hero,tileKey){
  const quest=q047Quest(g);
  if(!quest||quest.resolved||g.campaign.downtime||!party(g).includes(hero)||!q047AtBloomGate(g,hero,tileKey))return false;
  const flags=quest.flags??={};
  if(flags.q047BloomGateReached===tileKey)return false;
  flags.q047BloomGateReached=tileKey;
  return true;
 }
 function q047LocationAvailable(g,tile){
  if(g?.campaign?.currentQuest!=='Q047')return true;
  const id=cardId(tile);
  if(id==='L159'){
   const revealed=new Set(Object.values(g.tiles||{}).filter(explorationRevealed).map(cardId));
   return q047Approach.every(location=>revealed.has(location));
  }
  if(id==='L160'){
   const booked=q047Quest(g)?.flags?.q047BloomGateReached;
   return Object.entries(g.tiles||{}).some(([key,location])=>cardId(location)==='L159'&&explorationRevealed(location)&&
    (booked===key||!g.roomAuthority3300&&location.visited===true||party(g).some(hero=>q047AtBloomGate(g,hero,key))));
  }
  return true;
 }
 function q047RequiredConnection(g,tile,x,y,edges){
  const id=cardId(tile);
  if(g?.campaign?.currentQuest!=='Q047'||!['L159','L160'].includes(id))return null;
  return q047LocationAvailable(g,tile)&&requiredExploreConnection(g,id==='L159'?q047Approach:['L159'],x,y,edges);
 }
 function preserveQ047Gate(before,next,{freshAttempt=false,phaseResult=false}={}){
  const quest=q047Quest(next);
  if(!quest)return;
  const flags=quest.flags??={},current=before?.campaign,candidate=next.campaign;
  const same=!freshAttempt&&q047Quest(before)&&current.instanceId32537===candidate.instanceId32537&&
   current.day===candidate.day&&current.questAttempt===candidate.questAttempt;
  const previous=same&&q047Quest(before).flags?.q047BloomGateReached;
  if(previous&&cardId(before.tiles?.[previous])==='L159'&&cardId(next.tiles?.[previous])==='L159'){
   flags.q047BloomGateReached=previous;
   return;
  }
  delete flags.q047BloomGateReached;
  if(!same||!phaseResult)return;
  for(const hero of party(next)){
   const position=pos(next,hero);
   if(position&&q047RecordGateEntry(next,hero,`${position.x},${position.y}`))return;
  }
 }
 function q063LocationAvailable(g,tile){
  return g?.campaign?.currentQuest!=='Q063'||cardId(tile)!=='L211'||
   Object.values(g.tiles||{}).some(t=>cardId(t)===q063Road.id&&explorationRevealed(t));
 }
 function q063RoutePlacementIssue(g,tile,x,y,edges){
  if(g?.campaign?.currentQuest==='Q063'&&cardId(tile)==='L211'&&
     !requiredExploreConnection(g,[q063Road.id],x,y,edges)){
   return 'Ember Wells requires an open connection to Scorched Road.';
  }
  return '';
 }
 function crownshardVaultRequiredConnection(g,tile,x,y,edges){
  if(!['Q063','Q064'].includes(g?.campaign?.currentQuest)||cardId(tile)!=='L216')return null;
  return requiredExploreConnection(g,['L215','L213'],x,y,edges);
 }
 function repairLocationPool(g,context={}){
  if(!g||!Array.isArray(g.pool))return {changed:false,removed:[]};
  const recovered=recoverQ054SaltCrypt(g,context);
  const used=reservedLocationIds(g,context),removed=[],keep=[];
  if(['Q003','Q063','Q068'].includes(g.campaign?.currentQuest)){
   const legacy=context.legacyPending;
   const legacySkipped=Array.isArray(legacy?.skipLoc)?legacy.skipLoc:[];
   for(const t of [legacy?.pLoc,legacy?.explorationPlacement1061?.tile,legacy?.scoutKitPlacement1061?.tile,...legacySkipped]){const id=cardId(t);if(id)used.add(id)}
  }
  for(const t of g.pool){const id=cardId(t);if(id&&used.has(id)){removed.push(id);continue}if(id)used.add(id);keep.push(t)}
  if(removed.length)g.pool=keep;
  // Old Q063 saves omitted the Road entirely. Add it behind the existing draw order.
  const restored=!context.roomClient&&q063Exploring(g)&&!used.has(q063Road.id)&&
   !g.campaign.c56Quest?.flags?.revealed?.[q063Road.id];
  if(restored)g.pool.push(copy(q063Road));
  const sunforgeRestored=!context.roomClient&&g.campaign?.currentQuest==='Q068'&&!g.campaign.downtime&&
   g.campaign.c56Quest?.id==='Q068'&&!g.campaign.c56Quest.resolved&&!used.has(q068Sunforge.id)&&
   !locationInPlay(g,'L226')&&!g.campaign.c56Quest.flags?.revealed?.[q068Sunforge.id];
  if(sunforgeRestored)g.pool.push(copy(q068Sunforge));
  const portalRestored=!context.roomClient&&active(g)&&!g.fixedExplorationDeck&&!g.sealedExplorationDeck&&!g.scriptedExplorationDeck&&
   (g.startingEquipmentInitialized===true||context.saveVersion==='3.14.3')&&!used.has(q003AncientPortal.id)&&!g.firstVisitCaches1061?.entries?.L049;
  if(portalRestored)g.pool.push(copy(q003AncientPortal));
  return {changed:recovered||restored||sunforgeRestored||portalRestored||removed.length>0,removed}
 }
 function placementIssue(g,t,key){
  if(!cardId(t))return 'A valid Location Card is required.';
  if(locationInPlay(g,t))return 'That Location is already in play and cannot be placed again.';
  if(Object.prototype.hasOwnProperty.call(g?.tiles||{},key))return 'That map position is already occupied.';
  return ''
 }

// Q001 World Phase is a party-wide effect, not one effect per Hero.
 function q001Active(g){const c=g?.campaign;return c?.currentQuest==='Q001'&&!c.downtime&&!c.campaignEnded&&(c.questStatus?.Q001||'Available')==='Available'&&!!c.q001&&!c.q001.resolved}
 function claimQ001WorldPhase(g){if(!q001Active(g))return false;const q=g.campaign.q001,round=Number(g.round||1);if(Number(q.lastWorldRound1064||0)>=round)return false;q.lastWorldRound1064=round;return true}
 // Q001 objective Actions are committed by the room server together with the Action cost.
 function q001ObjectiveEligibility(g,h,kind){
  if(!q001Active(g)||!['villager','fire'].includes(kind))return {ok:false,reason:'This Stonebrook objective is unavailable.'};
  const b=body(g,h),p=pos(g,h),q=g.campaign.q001;
  if(!party(g).includes(h)||!b||Number(b.hp)<=0||g.phase!=='Hero Phase'||g.passedHeroes32521?.[h])return {ok:false,reason:'Start your living Hero’s turn first.'};
  if(!p||Number(p.x)!==0||Number(p.y)!==0||g.tiles?.['0,0']?.id!=='L000')return {ok:false,reason:'Your Hero must be in Stonebrook.'};
  if(Number(b.actions||0)-Number(b.attackOnlyActions||0)<1)return {ok:false,reason:'This objective requires 1 general Action.'};
  if(kind==='villager'&&(!(Number(q.villagers)>0)||Number(q.rescued||0)>=4))return {ok:false,reason:'No unrescued Villagers remain.'};
  if(kind==='fire'&&!(Number(q.fires)>0))return {ok:false,reason:'No Fire Tokens remain.'};
  return {ok:true};
 }
 function spendQ001Objective(g,h,kind){
  const a=q001ObjectiveEligibility(g,h,kind);if(!a.ok)return {error:a.reason};
  const b=body(g,h),q=g.campaign.q001;b.actions=Number(b.actions)-1;
  if(kind==='villager'){q.villagers=Number(q.villagers)-1;q.rescued=Number(q.rescued||0)+1;append(g,'Q001 OBJECTIVE: '+h+' spends 1 Action to escort 1 Villager Token to safety. Rescued '+q.rescued+'/4.')}
  else{q.fires=Number(q.fires)-1;append(g,'Q001 OBJECTIVE: '+h+' spends 1 Action and removes 1 Fire Token. '+q.fires+' Fire Token(s) remain.')}
  return {kind,cost:1,rescued:Number(q.rescued||0),villagers:Number(q.villagers||0),lost:Number(q.lost||0),fires:Number(q.fires||0),patchChanged:true};
 }
 function preserveQ001Objectives(before,next){
  if(!q001Active(before)||next?.campaign?.currentQuest!=='Q001')return;
  const c=next.campaign,o=c.lastQuestOutcome;
  // Failed/retreated attempts intentionally reset; actual phase commits are validated separately.
  if(c.downtime===true&&o?.quest==='Q001'&&['Failed','Retreated'].includes(o.outcome)&&Number(c.day)>Number(before.campaign.day))return;
  const q=c.q001??={},old=before.campaign.q001;
  for(const f of ['rescued','villagers','lost','fires','lastWorldRound1064']){if(Object.prototype.hasOwnProperty.call(old,f))q[f]=copy(old[f]);else delete q[f]}
 }
 function enemyPortraitId(en,catalog={}){
  for(const v of [en?.workbookId,en?.cardId,en?.enemyId,en?.id,en?.type])if(/^E\d{3}$/i.test(String(v||'')))return String(v).toUpperCase();
  const aliases={Raider:'E001',Archer:'E002',Scout:'E004',Captain:'E006'};
  if(aliases[en?.type])return aliases[en.type];
  const name=String(en?.name||'').trim().toLowerCase();
  if(!name)return '';
  return Object.entries(catalog).find(([id,row])=>/^E\d{3}$/.test(id)&&String(row?.name||'').trim().toLowerCase()===name)?.[0]||'';
 }
 function validateQ001Round(before,next,round){if(!q001Active(before)||next?.campaign?.currentQuest!=='Q001')return null;const old=before.campaign.q001,q=next.campaign.q001;if(!q)return null;
  if(next.campaign.downtime&&Number(next.round||1)<Number(round||1))return null;
  if(Number(q.rescued||0)!==Number(old.rescued||0))return 'Q001 rescued Villagers may only change through a committed Hero objective action.';
  const losses=Number(q.lost||0)-Number(old.lost||0);if(!Number.isInteger(losses)||losses<0||losses>Number(old.villagers||0)||Number(q.villagers||0)!==Number(old.villagers||0)-losses)return 'Q001 Villager losses must preserve the party-wide token total.';
  const max=Number(old.fires||0)+(old.captainSpawned||Object.values(before.tiles||{}).some(t=>t?.id==='L006')||Number(old.lastWorldRound1064||0)>=Number(round)?0:1);
  if(Number(q.fires||0)>max)return 'Q001 allows only one party-wide pre-Captain Fire Token per round. Refresh before retrying.';return null
 }
 function preserveQ001WorldPhase(before,next){const old=before?.campaign?.q001,q=next?.campaign?.q001;if(!old||!q||before.campaign.currentQuest!=='Q001'||next.campaign.currentQuest!=='Q001')return;
  if(Number(old.lastWorldRound1064||0)>Number(q.lastWorldRound1064||0))q.lastWorldRound1064=old.lastWorldRound1064;
 }

 // Q002: exactly one general Action and one connected Wagon movement are a
 // single transaction. No Hero movement or client-authored Wagon relocation.
 function q002Active(g){const c=g?.campaign;return c?.currentQuest==='Q002'&&!c.downtime&&!c.campaignEnded&&(c.questStatus?.Q002||'Available')==='Available'&&!!c.q002&&!c.q002.resolved}
 const strongboxKey='LT119',manifestId='LT123';
 const lootStockId=item=>typeof item==='string'?item:item?.id;
 function q002ManifestAvailable(g,tile){
  return q002Active(g)&&tile?.id==='L047'&&tile.revealed!==false&&!tile.unrevealed&&!tile.faceDown&&
   !g.campaign.q002.manifestClaimed&&!(g.partyQuestItems||[]).some(item=>lootStockId(item)===manifestId);
 }
 function claimQ002Manifest(g,tile){
  if(!q002ManifestAvailable(g,tile))return false;
  g.campaign.q002.manifestClaimed=true;
  (g.partyQuestItems??=[]).push(manifestId);
  for(const field of ['lootDeck','lootDiscard'])if(Array.isArray(g[field]))g[field]=g[field].filter(item=>lootStockId(item)!==manifestId);
  return true;
 }
 function returnQ002Manifest(g,evidenceGame=g){
  const held=(evidenceGame.partyQuestItems||[]).some(item=>lootStockId(item)===manifestId);
  if(!held)return false;
  g.partyQuestItems=(g.partyQuestItems||[]).filter(item=>lootStockId(item)!==manifestId);
  if(Array.isArray(g.lootDiscard))g.lootDiscard=g.lootDiscard.filter(item=>lootStockId(item)!==manifestId);
  const deck=g.lootDeck??=[];
  if(!deck.some(item=>lootStockId(item)===manifestId))deck.push(manifestId);
  return true;
 }
 function constrainQ002ManifestResources(before,next){
  for(const field of ['partyQuestItems','lootDeck','lootDiscard']){
   const old=(before[field]||[]).filter(item=>lootStockId(item)===manifestId);
   if(!Array.isArray(next[field])&&!old.length)continue;
   next[field]=[...(next[field]||[]).filter(item=>lootStockId(item)!==manifestId),...copy(old)];
  }
 }
 function preserveQ002Manifest(before,next,{freshAttempt=false}={}){
  constrainQ002ManifestResources(before,next);
  if(before.campaign?.currentQuest!=='Q002'||next.campaign?.currentQuest!=='Q002')return;
  const q=next.campaign.q002??={};
  q.manifestClaimed=!freshAttempt&&!!before.campaign.q002?.manifestClaimed;
  if(freshAttempt)returnQ002Manifest(next,before);
 }
 function earnedUnopenedStrongbox(g){
  const q=g?.campaign?.q002;
  return q?.strongboxKeyClaimed===true&&q.strongboxOpened===false&&q.strongboxRepaired1061!==true;
 }
 function restoreQ002StrongboxKey(g){
  if(g?.campaign?.questStatus?.Q002!=='Completed'||!earnedUnopenedStrongbox(g))return false;
  const items=g.partyQuestItems??=[];
  if(items.includes(strongboxKey))return false;
  items.push(strongboxKey);
  if(Array.isArray(g.lootDeck))g.lootDeck=g.lootDeck.filter(item=>lootStockId(item)!==strongboxKey);
  return true;
 }
 function finishQ002StrongboxVictory(g,evidenceGame=g){
  returnQ002Manifest(g,evidenceGame);
  const items=(g.partyQuestItems||[]).filter(id=>id!==strongboxKey);
  if(earnedUnopenedStrongbox(evidenceGame)){
   items.push(strongboxKey);
   if(Array.isArray(g.lootDeck))g.lootDeck=g.lootDeck.filter(item=>lootStockId(item)!==strongboxKey);
  }
  g.partyQuestItems=items;
 }
 function strongboxLoot(g,tags){
  const definitions=lootDefinitions();
  return (g.lootDeck||[]).filter(id=>{
   const card=definitions?.[id];
   return card&&!card.quest&&card.tags.some(tag=>tags.has(tag.toLowerCase()));
  });
 }
 function finishStrongbox(g,hero,itemId){
  const deck=g.lootDeck??=[];
  if(itemId){
   const rows=(g.inventory??={})[hero]??=[];
   const limit=lootDefinitions()[itemId].stack;
   const row=rows.find(entry=>entry.kind==='loot'&&entry.id===itemId&&!entry.instanceId&&Number(entry.qty)<limit);
   if(row)row.qty=Number(row.qty)+1;else rows.push({key:'loot:'+itemId,kind:'loot',id:itemId,qty:1});
  }
  g.partyQuestItems=g.partyQuestItems.filter(id=>id!==strongboxKey);
  if(!deck.some(item=>lootStockId(item)===strongboxKey))deck.push(strongboxKey);
  g.campaign.q002.strongboxOpened=true;
 }
 function q002StrongboxOpenError(g,hero){
  if(!q002Active(g)||g.phase!=='Hero Phase')return 'Open the strongbox during the active Q002 Hero Phase.';
  const at=pos(g,hero),owner=body(g,hero);
  if(!party(g).includes(hero)||Number(owner?.hp||0)<=0)return 'Choose a living party Hero.';
  if(!at||g.tiles?.[`${at.x},${at.y}`]?.id!=='L047')return 'Be at Merchant Caravan to open the strongbox.';
  if(g.campaign.q002.strongboxOpened===true)return 'The Merchant Strongbox is already open.';
  if(!earnedUnopenedStrongbox(g)||!g.partyQuestItems?.includes(strongboxKey))return 'LT119 Merchant Strongbox Key is required.';
  if(Number(owner.actions||0)-Number(owner.attackOnlyActions||0)<1)return 'Opening the Merchant Strongbox requires 1 Action.';
  return null;
 }
 function openQ002Strongbox(g,hero,{random=Math.random}={}){
  const error=q002StrongboxOpenError(g,hero);if(error)return {error};
  const at=pos(g,hero),tile=g.tiles[`${at.x},${at.y}`];
  const tags=new Set(['Any','Exploration','Merchant','Caravan',tile.terrain,tile.type,tile.name,...(tile.traits||[])].filter(Boolean).map(tag=>tag.toLowerCase()));
  const eligible=strongboxLoot(g,tags),itemId=eligible[Math.floor(random()*eligible.length)]||null;
  if(itemId)g.lootDeck.splice(g.lootDeck.indexOf(itemId),1);
  finishStrongbox(g,hero,itemId);
  body(g,hero).actions--;
  append(g,`Q002: ${hero} spends 1 Action, returns LT119 to the Loot Deck, and opens the Merchant Strongbox.`);
  return {itemId,cost:1,strongboxOpened:true};
 }
 const strongboxRepairTags=new Set(['merchant','caravan']);
 function strongboxRepairStock(g){
  const rules=lootStockRules(),definitions=lootDefinitions();
  if(!rules||!definitions)return [];
  return rules.lootStock(g).flatMap(entry=>{
   const id=lootStockId(entry),card=definitions[id];
   if(!card||card.quest||!card.tags.some(tag=>strongboxRepairTags.has(tag.toLowerCase())))return [];
   const count=rules.lootCopyCount(entry,id);
   return count>0?[{id,count}]:[];
  });
 }
 function repairQ002StrongboxError(g){
  if(g?.campaign?.downtime!==true||g.campaign.questStatus?.Q002!=='Completed')return 'Complete Q002 before repairing the Merchant Strongbox during Downtime.';
  if(g.campaign.q002?.strongboxOpened===true||g.campaign.q002?.strongboxRepaired1061===true)return 'The Merchant Strongbox is already open.';
  if(!earnedUnopenedStrongbox(g)||!g.partyQuestItems?.includes(strongboxKey))return 'LT119 Merchant Strongbox Key is required.';
  if(!strongboxRepairStock(g).length)return 'No eligible Merchant or Caravan Loot remains.';
  return null;
 }
 function settleQ002StrongboxRepair(g,hero,{random=Math.random}={}){
  const error=repairQ002StrongboxError(g);if(error)return {error};
  const eligible=strongboxRepairStock(g);
  let roll=Math.floor(random()*eligible.reduce((sum,entry)=>sum+entry.count,0));
  const itemId=eligible.find(entry=>(roll-=entry.count)<0).id;
  g.lootDeck=lootStockRules().takeLootCopies(g.lootDeck,itemId,1);
  finishStrongbox(g,hero,itemId);
  g.campaign.q002.strongboxRepaired1061=true;
  return {itemId};
 }
 const wagonKey=w=>Number(w.x)+','+Number(w.y);
 const wagonEdges={N:[0,-1,'S'],E:[1,0,'W'],S:[0,1,'N'],W:[-1,0,'E']};
 const q002WagonRaidField='wagonRaids1102';
 const isGoblin=traits=>String(traits||'').split(/[;,]/).some(trait=>/^goblin$/i.test(trait.trim()));
 const activeWagonAt=(wagons,from)=>wagons.find(w=>!w.rescued&&!w.destroyed&&Number(w.supply)>0&&wagonKey(w)===from);
 const wagonAttended=(g,from)=>party(g).some(h=>Number(body(g,h)?.hp)>0&&!statusRules()?.offBoard(body(g,h))&&
  pos(g,h)&&wagonKey(pos(g,h))===from);
 function raidQ002WagonAtStart(g,from,traits,{enemyId}={}){
  if(!q002Active(g)||!isGoblin(traits)||wagonAttended(g,from))return null;
  const q=g.campaign.q002,wagon=activeWagonAt(q.wagons||[],from);
  if(!wagon)return null;
  const round=Number(g.round),prior=q[q002WagonRaidField],raids=prior?.round===round?prior.raids:[];
  if(enemyId&&raids.some(raid=>raid.enemyId===enemyId))return null;
  const supplyBefore=Number(wagon.supply);
  wagon.supply=supplyBefore-1;
  if(wagon.supply===0)wagon.destroyed=true;
  if(enemyId){
   raids.push({enemyId,from,wagonId:wagon.id,supplyBefore,supplyAfter:wagon.supply});
   q[q002WagonRaidField]={round,raids};
  }
  return wagon;
 }
 function validateQ002WagonRaids(before,next,{immediateEnemy}={}){
  if(!q002Active(before)||next?.campaign?.currentQuest!=='Q002')return null;
  const q=before.campaign.q002,resolved=next.campaign.q002,round=Number(before.round);
  const error='Each lost Wagon Supply needs one Goblin starting its activation at an unattended Wagon.';
  if(!Array.isArray(resolved?.wagons)||resolved.wagons.length!==(q.wagons||[]).length)return error;
  const claimed=resolved[q002WagonRaidField],prior=q[q002WagonRaidField];
  const isCurrent=claimed?.round===round,raids=isCurrent?claimed.raids:[];
  if(!Array.isArray(raids)||!isCurrent&&JSON.stringify(claimed)!==JSON.stringify(prior))return error;
  const world=enemyWorld(),wagons=copy(q.wagons||[]),seen=new Set();
  const goblins=new Map(Object.entries(before.tiles||{}).flatMap(([key,tile])=>(tile.enemies||[]).flatMap(en=>{
   if(Number(en.hp)<=0||!isGoblin(world.C.get(world.enemyId(en))?.traits||en.traits))return [];
   const origin={en,key};
   return [en.roomEnemyId3301,en.enemyUid1074].filter(Boolean).map(id=>[id,origin]);
  })));
  const enIdentity=en=>en.roomEnemyId3301||en.enemyUid1074;
  const sweep=before.enemyRules1074?.receipts?.wolfRiderSweep1070||{};
  const activatedBySweep=en=>[en.roomEnemyId3301,en.enemyUid1074].some(id=>id&&sweep[id]===round);
  const immediate=immediateEnemy?goblins.get(immediateEnemy):null;
  const immediateAlive=immediate&&statusRules().start(copy(immediate.en),{
   token:'q002-wagon-start-check',maxHp:immediate.en.max||immediate.en.maxHp,
  }).alive;
  const immediateDue=immediateAlive&&!wagonAttended(before,immediate.key)&&activeWagonAt(wagons,immediate.key);
  const earlier=prior?.round===round?prior.raids:[];
  for(const [index,raid] of raids.entries()){
   if(index<earlier.length){
    if(JSON.stringify(raid)!==JSON.stringify(earlier[index]))return error;
    seen.add(raid.enemyId);
    continue;
   }
   const source=raid?.enemyId&&goblins.get(raid.enemyId);
   if(!source||source.key!==raid.from||raid.enemyId!==enIdentity(source.en)||seen.has(raid.enemyId)||
      (immediateEnemy?immediate!==source||!immediateDue:
       activatedBySweep(source.en)||wagonAttended(before,raid.from)&&wagonAttended(next,raid.from)))return error;
   const wagon=activeWagonAt(wagons,raid.from);
   if(!wagon||raid.wagonId!==wagon.id||raid.supplyBefore!==Number(wagon.supply)||raid.supplyAfter!==Number(wagon.supply)-1)return error;
   seen.add(raid.enemyId);
   wagon.supply=raid.supplyAfter;
   if(wagon.supply===0)wagon.destroyed=true;
  }
  if(raids.length<earlier.length||wagons.some(w=>{
   const v=resolved.wagons.find(row=>row.id===w.id);
   return !v||Number(v.supply)!==Number(w.supply)||!!v.destroyed!==!!w.destroyed;
  }))return error;
  if(immediateEnemy)return immediateDue&&!seen.has(enIdentity(immediate.en))?error:null;
  // A surviving Goblin that stayed at a Wagon with no Hero at either boundary
  // cannot skip the mandatory start effect while there is Supply left to remove.
  for(const wagon of wagons){
   const from=wagonKey(wagon);
   if(!activeWagonAt(wagons,from)||wagonAttended(before,from)||wagonAttended(next,from))continue;
   const enemies=before.tiles?.[from]?.enemies||[];
   if(enemies.some(en=>{
    const id=enIdentity(en);
    return goblins.has(id)&&!seen.has(id)&&!activatedBySweep(en)&&next.tiles?.[from]?.enemies?.some(nextEnemy=>enIdentity(nextEnemy)===id&&Number(nextEnemy.hp)>0);
   }))return error;
  }
  return null;
 }
 function q002WagonEligibility(g,h,{turnHero=h}={}){
  const fail=reason=>({ok:false,reason});
  if(!q002Active(g))return fail('The Merchant Caravan objective is unavailable.');
  const b=body(g,h),p=pos(g,h);
  if(!party(g).includes(h)||!b||Number(b.hp)<=0||g.phase!=='Hero Phase'||g.passedHeroes32521?.[h]||turnHero!==h)return fail('Start your living Hero’s turn before escorting a Wagon.');
  if((b.conditions||[]).some(c=>['Stunned','Knocked Down'].includes(typeof c==='string'?c:c?.name)))return fail('Resolve your movement-limiting Condition first.');
  if(!Number.isFinite(Number(b.actions))||Number(b.actions)-Number(b.attackOnlyActions||0)<1)return fail('Moving a Wagon requires 1 general Action.');
  const from=p&&wagonKey(p),tile=g.tiles?.[from];
  if(!tile)return fail('Your Hero must be in a revealed Location.');
  const wagons=(g.campaign.q002.wagons||[]).filter(w=>!w.rescued&&!w.destroyed&&Number(w.supply)>0&&wagonKey(w)===from);
  if(!wagons.length)return fail('Your Hero must share a Location with an active Wagon.');
  const dests=[];
  for(const [d,[dx,dy,op]] of Object.entries(wagonEdges)){
   const key=(Number(p.x)+dx)+','+(Number(p.y)+dy),dest=g.tiles?.[key],a=tile.edges?.[d],z=dest?.edges?.[op];
   if(dest&&dest.revealed!==false&&a&&z&&!a.blocked&&!z.blocked&&!a.fractured&&!z.fractured)dests.push({key,name:dest.name||dest.id||key});
  }
  if(!dests.length)return fail('No connected revealed Location is available for the Wagon.');
  return {ok:true,from,wagons:copy(wagons),destinations:dests};
 }
 function q002WagonsDestroyed(g){
  const wagons=g?.campaign?.q002?.wagons;
  return q002Active(g)&&wagons?.length===2&&wagons.every(w=>!w.rescued&&w.destroyed===true&&Number(w.supply)===0);
 }
 function q002Victory(g){
  const wagons=g?.campaign?.q002?.wagons;
  return Array.isArray(wagons)&&wagons.length===2&&wagons.every(w=>w.rescued===true&&!w.destroyed&&wagonKey(w)==='0,0')&&g.tiles?.['0,0']?.id==='L000'&&wagons.reduce((n,w)=>n+Number(w.supply||0),0)>=4;
 }
 function moveQ002Wagon(g,h,cmd={},opts={}){
  const a=q002WagonEligibility(g,h,opts);if(!a.ok)return {error:a.reason};
  const chosen=a.wagons.find(w=>String(w.id)===String(cmd.wagonId)),destination=a.destinations.find(d=>d.key===cmd.to);
  if(cmd.from!==a.from||!chosen||!destination)return {error:'The Wagon or connection changed. Choose a Wagon in your Location and a connected destination.'};
  const wagon=g.campaign.q002.wagons.find(w=>String(w.id)===String(chosen.id)),[x,y]=destination.key.split(',').map(Number),b=body(g,h);
  b.actions=Number(b.actions)-1;wagon.x=x;wagon.y=y;
  if(destination.key==='0,0'&&g.tiles?.['0,0']?.id==='L000')wagon.rescued=true;
  append(g,'Q002 OBJECTIVE: '+h+' spends 1 Action to escort Wagon '+wagon.id+' to '+destination.name+(wagon.rescued?' — rescued with '+wagon.supply+' Supply.':'.'));
  return {cost:1,wagonId:wagon.id,from:a.from,to:destination.key,rescued:!!wagon.rescued,actions:b.actions,victory:q002Victory(g),patchChanged:true};
 }
 function preserveQ002Wagons(before,next){
  const a=before?.campaign,b=next?.campaign;
  if(a?.currentQuest!=='Q002'||b?.currentQuest!=='Q002'||String(a.instanceId32537||'')!==String(b.instanceId32537||''))return;
  const last=b.lastQuestOutcome;
  if(a.questStatus?.Q002!=='Completed'&&b.downtime===true&&last?.quest==='Q002'&&['Failed','Retreated'].includes(last.outcome)&&(b.history||[]).length===(a.history||[]).length+1&&Number(last.day)===Number(a.day))return;
  if(!Array.isArray(a.q002?.wagons))return;
  b.q002??={};b.q002.wagons=copy(a.q002.wagons);
  for(const field of ['reinforcementCount','lastReinforcementRound1083','captainSpawned','pendingCaptain',q002WagonRaidField]){
   if(Object.hasOwn(a.q002,field))b.q002[field]=a.q002[field];
   else delete b.q002[field];
  }
  if(a.questStatus?.Q002==='Completed'){
   const dismiss=b.downtime===true&&b.afterQuestExploreDismissed32920?.Q002===true;
   for(const field of ['q002','q002RewardClaimed','lastQuestOutcome','history','day','afterQuestExplore32920','afterQuestExploreDismissed32920','downtime'])if(Object.prototype.hasOwnProperty.call(a,field))b[field]=copy(a[field]);
   b.questStatus??={};b.questStatus.Q002='Completed';
   if(dismiss&&a.afterQuestExplore32920?.active){b.afterQuestExplore32920.active=false;b.afterQuestExploreDismissed32920.Q002=true;b.downtime=true}
  }
 }
 function validateQ002Round(before,next){
  if(!q002Active(before)||next?.campaign?.currentQuest!=='Q002')return null;
  const a=before.campaign.q002.wagons||[],b=next.campaign.q002?.wagons;
  if(!Array.isArray(b)||a.length!==b.length)return 'Q002 Wagon count may only change through authored setup.';
  for(const w of a){
   const v=b.find(x=>String(x.id)===String(w.id));
   if(!v||wagonKey(v)!==wagonKey(w)||!!v.rescued!==!!w.rescued||!Number.isInteger(Number(v.supply))||Number(v.supply)<0||Number(v.supply)>Number(w.supply)||w.destroyed&&!v.destroyed||v.destroyed&&Number(v.supply)!==0)return 'Q002 Wagon movement requires a paid Hero Action; phase results may only reduce Supply.';
  }
  const raidError=validateQ002WagonRaids(before,next);if(raidError)return raidError;
  const old=before.campaign.q002,q=next.campaign.q002,round=Number(before.round);
  const prior=Number(old.reinforcementCount??0),count=Number(q.reinforcementCount??0);
  const priorRound=Number(old.lastReinforcementRound1083??0),appliedRound=Number(q.lastReinforcementRound1083??0);
  const caravan=Object.values(next.tiles||{}).some(tile=>tile?.id==='L047'&&tile.revealed!==false);
  const activeWagon=b.some(w=>!w.rescued&&!w.destroyed&&Number(w.supply)>0);
  if(!Number.isSafeInteger(count)||count<prior||count>Math.max(prior,Math.min(3,prior+1))||
     appliedRound!==priorRound&&(appliedRound!==round||appliedRound<priorRound)||
     count>prior&&(!caravan||!activeWagon||appliedRound!==round||priorRound>=round||old.captainSpawned||party(before).length===1&&round%2===0)||
     old.captainSpawned===true&&q.captainSpawned!==true||q.pendingCaptain===true&&old.pendingCaptain!==true||
     old.pendingCaptain===true&&q.pendingCaptain!==true&&q.captainSpawned!==true){
   return 'Q002 reinforcements must follow the once-per-round Caravan waves.';
  }
  return null;
 }
return {activateWeatheredMapReveal,supplyRecoveryRevealTitle,supplyRecoveryChoice,optionalRecoveryRevealTitle,optionalRecoveryChoice,recoveryRevealTitle,revealChoiceTitle,revealChoicePending,revealChoiceSite,freshTracksTargets,applyFreshTracks,phaseFreshTracksPending,applyPhaseFreshTracks,quietRespiteRecipients,phaseQuietRespitePending,applyPhaseQuietRespite,applyLooseStones,weatheredFogPhaseReveal,q068RouteLocations,q068LocationAvailable,q068RouteLink,q068RequiredConnection,q054SaltCryptPassage,beaconOp,beaconTravelEffect,beaconLit,q003WatchtowerEnemyAvailable,beaconCost,grantBeaconInstructions,captiveRescueActive,hiddenPrisonRouteBonus,beaconEligibility,lightBeacon,beaconLightReceipt,beaconVictory,watchtowerLongbowUnlocked,rememberWatchtowerRestoration,constrainBeaconCrystal,q002Active,q002ManifestAvailable,claimQ002Manifest,returnQ002Manifest,constrainQ002ManifestResources,preserveQ002Manifest,restoreQ002StrongboxKey,finishQ002StrongboxVictory,q002StrongboxOpenError,openQ002Strongbox,repairQ002StrongboxError,settleQ002StrongboxRepair,raidQ002WagonAtStart,validateQ002WagonRaids,q002WagonRaidField,q002WagonEligibility,q002Victory,q002WagonsDestroyed,moveQ002Wagon,preserveQ002Wagons,validateQ002Round,q001Active,q001ObjectiveEligibility,spendQ001Objective,preserveQ001Objectives,enemyPortraitId,claimQ001WorldPhase,validateQ001Round,preserveQ001WorldPhase,cardId,locationInPlay,explorationRelics1061,q003PortalRequiredConnection,caveEntranceRequiredConnection,caveEntranceReservedExit,caveEntranceReservationNear,caveEntranceReservedIssue,q006PrisonPensRoute,q006PrisonPensConnection,q009RouteLink,q009RouteRequiredConnection,q051ShrineRouteLink,q051ShrineRequiredConnection,q055RouteIds,q055RequiredConnection,q055RouteLink,q055RoutePlacementIssue,releaseQ055Chainworks,preserveQ055Route,q056BeaconVaultAvailable,releaseQ056BeaconVault,preserveQ056BeaconVault,q059RouteIds,q059RouteNeed,q059LocationAvailable,q059RequiredConnection,q059RoutePlacementIssue,releaseQ059Deepheart,releaseQ059LeviathanHeart,reconcileQ059Gates,preserveQ059Gates,q071RouteNeed,q071RouteIds,q071LocationAvailable,q071RequiredConnection,q071RoutePlacementIssue,releaseQ071CrownChamber,preserveQ071Gate,q060RouteLink,q060RequiredConnection,q060RoutePlacementIssue,q060SuppressesEncounter,suppressesFinaleEncounter,reservedLocationIds,repairLocationPool,q034PerchAvailable,q034PerchPlacementIssue,q035HasMasterKey,q035Qualifying,q035RevealNeed,q035RevealedRoute,q035LocationAvailable,q035RequiredConnection,q038RouteLink,q038Wilderness,q038RevealedWilderness,q038LocationAvailable,q027RelayVaultRequiredConnection,q027RelayOp,q027RelayApproach,revealQ027RelayApproach,q027RelayConnectionBlocked,preserveQ027RelayApproach,q027RelayOptions,useQ027RelayApproach,q039RequiredConnection,q045RequiredConnection,q047Approach,q047RouteLocations,q047RouteLink,q047RecordGateEntry,q047LocationAvailable,q047RequiredConnection,preserveQ047Gate,q063LocationAvailable,q063RoutePlacementIssue,crownshardVaultRequiredConnection,placementIssue,keyId,questId,locationId,body,pos,active,raider,awardRaiderKey,captureRaiders,reconcileDefeats,armoryEligibility,openArmory,markReveal,grantRevealArmor,grantRevealInspired,grantNextTurnInspired,metadata,constrainKeyResources,preserve};
});
