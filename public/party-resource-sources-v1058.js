/* v10.58 printed resource producers. Browser and room use the same rules. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./party-resources-v1058.js'):root.ascPartyResources1058);if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.ascPartyResourceSources1058=api;})(globalThis,function(R){
'use strict';
const clone=x=>JSON.parse(JSON.stringify(x)), own=(x,k)=>Object.prototype.hasOwnProperty.call(x||{},k);
const quest=g=>g?.campaign?.currentQuest, objective=g=>['Q013','Q014','Q016'].includes(quest(g));
const usesEvidence=g=>quest(g)==='Q015'||objective(g);
const q=g=>g?.campaign?.genericQuest?.id===quest(g)?g.campaign.genericQuest:null;
const active=g=>!!quest(g)&&!R.terminal(g);
const pos=(g,h)=>h==='Aldric'?g.hero:h==='Lyra'?g.lyra:h==='Seraphine'?g.seraphine:g.heroRuntimeStates?.[h]||g.extraHeroes?.[h];
const living=g=> (g.partyHeroes||[]).filter(h=>Number(h==='Aldric'?g.hp:pos(g,h)?.hp)>0);
const key=p=>p?Number(p.x)+','+Number(p.y):'';
const tileAt=(g,h)=>g.tiles?.[key(pos(g,h))];
const id=e=>String(e?.workbookId||e?.enemyId||e?.type||'');
const caravanSealId='LT161',testimonyId='LT162';
const questItemId=item=>typeof item==='string'?item:item?.id;
const testimony=item=>questItemId(item)===testimonyId&&
 (typeof item==='string'||item.qty==null||Number(item.qty)>0);
const hasTestimony=g=>Array.isArray(g?.partyQuestItems)&&g.partyQuestItems.some(testimony);
const isRevealed=tile=>!!tile&&tile.revealed!==false&&!tile.unrevealed&&!tile.faceDown;
function preserveTestimony(before,next,{award=false}={}){
 const previous=Array.isArray(before?.partyQuestItems)?before.partyQuestItems:[];
 const proposed=Array.isArray(next?.partyQuestItems)?next.partyQuestItems:[];
 const retained=previous.find(testimony)??(award?testimonyId:null);
 if(!retained&&!proposed.some(item=>questItemId(item)===testimonyId))return;
 next.partyQuestItems=proposed.filter(item=>questItemId(item)!==testimonyId);
 if(retained){
  const index=previous.findIndex(testimony);
  next.partyQuestItems.splice(index<0?next.partyQuestItems.length:index,0,clone(retained));
 }
}
const ledgerId='LT163';
const cellarEntrances=['L076','L078'];
const forgottenKeyId='SD027',forgottenKeyTerrain=['Ruins','Fortress','Crypt'];
function forgottenKey(g) {
 const held=g?.campaign?.keptForgottenKey1061;
 return held?.card?.id===forgottenKeyId&&typeof held.hero==='string'?held:null;
}
function excludeKeptForgottenKey(g) {
 if(!forgottenKey(g))return;
 for(const field of ['searchDeck','partySearchDiscard1058'])
  if(g[field]?.some(card=>card.id===forgottenKeyId))
   g[field]=g[field].filter(card=>card.id!==forgottenKeyId);
}
function keepForgottenKey(g,hero,card) {
 if(!g?.campaign||!g.partyHeroes?.includes(hero)||card?.id!==forgottenKeyId||forgottenKey(g))return null;
 return g.campaign.keptForgottenKey1061={hero,card:clone(card)};
}
function preserveForgottenKey(before,next) {
 if(!next?.campaign)return;
 const held=forgottenKey(before);
 if(held&&before.campaign.instanceId32537===next.campaign.instanceId32537)
  next.campaign.keptForgottenKey1061=clone(held);
 else delete next.campaign.keptForgottenKey1061;
 excludeKeptForgottenKey(next);
}
const suppliesActive=g=>quest(g)==='Q017'&&g.campaign.activeEvent==='WE006'&&active(g)&&q(g)&&!q(g).resolved;
const hasQuietLedger=g=>(Array.isArray(g?.partyQuestItems)?g.partyQuestItems:[]).some(item=>questItemId(item)===ledgerId);
const underground=tile=>tile?.terrain==='Underground'||(tile?.traits||[]).includes('Underground');
const statusRules=()=>typeof module==='object'&&module.exports?require('./status-rules-33627.js'):globalThis.ascStatusRules33627;
const enemyRules=()=>typeof module==='object'&&module.exports?require('./enemy-world-v1074.js'):globalThis.ascEnemyWorld1074;
const openConnection=(g,from,to)=>enemyRules().openRevealedConnection(g,from,to);
const cacheGoal=g=>(g.partyHeroes||[]).length===1?2:3;
const supplyMarker='quietCrownSupplyNetworkDestroyed1061';
const supplyInstance=g=>String(g?.campaign?.instanceId32537||'legacy');
const logSupply=(g,line)=>{const log=g.adventureLog??=[];log.unshift(line);log.length=Math.min(log.length,250);};

const caravanActive=g=>quest(g)==='Q013'&&g.campaign.activeEvent==='WE005'&&active(g)&&q(g)&&!q(g).resolved;
function revealCaravanCoachHouse(g,tileKey,makeEnemy){
 const progress=q(g),tile=g?.tiles?.[tileKey];
 if(!caravanActive(g)||!isRevealed(tile)||tile.id!=='L055'||progress.flags?.coachSetup) return false;
 const size=(g.partyHeroes||[]).length;
 const roster=[...Array(Math.min(size,3)).fill('E033'),...Array(size>=4?2:1).fill('E034')];
 const defenders=roster.map(enemyId=>makeEnemy?.(enemyId));
 if(defenders.some((enemy,i)=>id(enemy)!==roster[i]||!(Number(enemy.hp)>0)))return false;
 (tile.enemies??=[]).push(...defenders);
 (progress.flags??={}).coachSetup=true;
 return true;
}

function rescueCaravanSurvivor(g,hero,{tileKey}={},options={}){
 const progress=q(g),tile=g?.tiles?.[tileKey],heroBody=statusRules().body(g,hero);
 if(!caravanActive(g)||g.phase!=='Hero Phase'||hero!==(options.turnHero??g.activeHero)||
    !living(g).includes(hero)||key(pos(g,hero))!==tileKey||!isRevealed(tile)||tile.id!=='L055'||!progress.flags?.coachSetup)
  return {error:'The living active Hero must be at the Abandoned Coach House.'};
 if(options.pending) return {error:'Finish the current effect before rescuing a Survivor.'};
 const blocked=statusRules().actionError(heroBody);
 if(blocked) return {error:blocked};
 if(!(Number(heroBody.actions||0)-Number(heroBody.attackOnlyActions||0)>=1))
  return {error:'Rescuing a Survivor requires 1 general Action.'};
 if(R.balances(g).evidence<2) return {error:'Collect 2 Evidence before freeing the Survivors.'};
 const count=Number(progress.counters?.survivorsFreed||0);
 if(!Number.isSafeInteger(count)||count<0||count>=2) return {error:'There are no remaining Survivors to free.'};
 const flags=progress.flags;
 let spawn=null;
 if(count===1){
  const arrival=Object.entries(g.tiles).find(([candidate,next])=>candidate!==tileKey&&isRevealed(next)&&openConnection(g,tileKey,candidate));
  if(!arrival) return {error:'The Veiled Agent needs a legal connected Location to arrive.'};
  const enemy=options.makeEnemy?.('E036');
  if(id(enemy)!=='E036'||!(Number(enemy.hp)>0)) return {error:'The Veiled Agent is unavailable.'};
  const source='Q013:'+R.scope(g);
  enemy.caravanAmbush1061=source;
  enemyRules().placeEnemy1061(g,arrival[0],enemy,{triggerCloseGuard:true});
  flags.caravanAmbush1061={source,origin:arrival[0],round:g.round,defeated:false};
  spawn=arrival[0];
 }
 heroBody.actions--;
 progress.counters.survivorsFreed=count+1;
 (flags.survivorCarriers??=[]).push(hero);
 logSupply(g,'Survivor freed '+(count+1)+'/2.');
 if(spawn)logSupply(g,'The Veiled Agent ambushes the Heroes at '+g.tiles[spawn].name+'.');
 return {changed:true,cost:1,rescued:count+1,enemyChanged1074:!!spawn,spawn};
}

function recoverLegacyCaravanAmbush(g){
 const progress=q(g);
 if(!caravanActive(g)||progress.counters?.survivorsFreed!==2||progress.flags?.caravanAmbush1061||
    progress.flags?.survivorCarriers?.length!==2||!progress.flags.coachSetup)return false;
 const agents=Object.entries(g.tiles||{}).flatMap(([tileKey,tile])=>isRevealed(tile)?
  (tile.enemies||[]).filter(enemy=>id(enemy)==='E036'&&Number(enemy.hp)>0).map(enemy=>({tileKey,enemy})):[]);
 if(agents.length!==1)return false;
 const [{tileKey,enemy}]=agents,source='Q013:'+R.scope(g);
 enemy.caravanAmbush1061=source;
 progress.flags.caravanAmbush1061={source,origin:tileKey,round:g.round,defeated:false};
 return true;
}

function caravanEndPhase(g,{log=true}={}){
 const progress=q(g);
 if(!caravanActive(g))return false;
 const flags=progress.flags,counters=progress.counters,lost=flags.survivorLost??={};
 for(const [i,hero] of (flags.survivorCarriers||[]).entries()){
  const tile=tileAt(g,hero),heroBody=statusRules().body(g,hero);
  if(lost[i]||!heroBody||Number(heroBody.hp)>0||!tile?.enemies?.some(enemy=>Number(enemy.hp)>0))continue;
  lost[i]=true;
  counters.survivorsLost=Number(counters.survivorsLost||0)+1;
  if(log)logSupply(g,'A rescued Survivor is lost ('+counters.survivorsLost+'/2).');
 }
 return Number(counters.survivorsLost||0)>=2;
}

function recordCaravanAmbushDefeat(g,enemy,hpBefore){
 const original=q(g)?.flags?.caravanAmbush1061;
 if(!caravanActive(g)||!original||original.defeated||id(enemy)!=='E036'||enemy.caravanAmbush1061!==original.source||
    !Number.isFinite(Number(hpBefore))||!(Number(hpBefore)>0)||Number(enemy.hp)!==0) return false;
 original.defeated=true;
 return true;
}

function caravanAmbushVictory(g){
 const progress=q(g);
 return !!(caravanActive(g)&&progress.counters?.survivorsFreed===2&&!progress.counters?.survivorsLost&&
  R.balances(g).evidence>=2&&progress.flags?.caravanAmbush1061?.defeated===true);
}

function preserveCaravanSeal(before,next){
 const previous=Array.isArray(before?.partyQuestItems)?before.partyQuestItems:[];
 const proposed=Array.isArray(next?.partyQuestItems)?next.partyQuestItems:[];
 const index=previous.findIndex(item=>questItemId(item)===caravanSealId);
 if(index<0&&!proposed.some(item=>questItemId(item)===caravanSealId))return;
 next.partyQuestItems=proposed.filter(item=>questItemId(item)!==caravanSealId);
 if(index>=0)next.partyQuestItems.splice(Math.min(index,next.partyQuestItems.length),0,clone(previous[index]));
}

function preserveCaravanProgress(before,next,{phaseResult=false}={}){
 const old=q(before),current=q(next);
 if(quest(before)!=='Q013'||quest(next)!=='Q013'||R.scope(before)!==R.scope(next)||!old||!current)return;
 const original=old.flags||{},flags=current.flags??={},counters=current.counters??={};
 for(const field of ['coachSetup','survivorCarriers','survivorLost','caravanAmbush1061']){
  if(own(original,field))flags[field]=clone(original[field]);
  else delete flags[field];
 }
 counters.survivorsFreed=Number(old.counters?.survivorsFreed||0);
 counters.survivorsLost=Number(old.counters?.survivorsLost||0);
 if(phaseResult)caravanEndPhase(next,{log:false});
}

function questLedgerSearch(g,hero,tileKey) {
 if(!suppliesActive(g)||!living(g).includes(hero)||key(pos(g,hero))!==tileKey) return false;
 const tile=g.tiles?.[tileKey],flags=q(g).flags??={};
 if(!isRevealed(tile)||tile.id!=='L075'||flags.cellarSearched) return false;
 flags.cellarSearched=true;
 logSupply(g,'Hidden Cellar found at Guildhall. Use Quest Interaction to open an Underground entrance.');
 return true;
}

function questLedgerLocationAvailable(g,tile) {
 if(!suppliesActive(g)||!underground(tile)) return true;
 const flags=q(g).flags||{};
 if(!flags.cellarUnlocked) return false;
 if(!flags.cellarEntrance1061||flags.cacheLocs?.length) return true;
 return tile.id===flags.cellarEntrance1061;
}

function questLedgerPlacementIssue(g,tile,x,y,edges) {
 if(!questLedgerLocationAvailable(g,tile)) return 'Open and reveal the chosen Guildhall cellar entrance first.';
 const flags=q(g)?.flags,tileKey=key({x,y});
 if(!suppliesActive(g)||!underground(tile)||!flags?.cellarEntrance1061||flags.cacheLocs?.length) return null;
 const guild=Object.entries(g.tiles||{}).find(([,t])=>t.id==='L075'&&isRevealed(t));
 if(guild&&openConnection({...g,tiles:{...g.tiles,[tileKey]:{...tile,edges,revealed:true,unrevealed:false,faceDown:false}}},guild[0],tileKey)) return null;
 return 'Place the chosen Underground entrance on an open connection from Guildhall.';
}

function questLedgerReveal(g,tileKey) {
 const tile=g?.tiles?.[tileKey];
 if(!suppliesActive(g)||!isRevealed(tile)||!underground(tile)||!questLedgerLocationAvailable(g,tile)) return false;
 const a=q(g), locations=(a.flags.cacheLocs??=[]);
 if(locations.includes(tile.id)||locations.length>=cacheGoal(g)) return false;
 locations.push(tile.id);
 tile.c2SupplyCache=true;
 logSupply(g,'Supply Cache revealed at '+tile.name+'.');
 return true;
}

function useQuestLedgerAction(g,hero,{tileKey,action,entranceId,useForgottenKey=false}={},options={}) {
 const a=q(g), tile=g?.tiles?.[tileKey], body=statusRules().body(g,hero);
 if(!suppliesActive(g)||g.phase!=='Hero Phase'||hero!==(options.turnHero??g.activeHero)||
    !living(g).includes(hero)||key(pos(g,hero))!==tileKey||!isRevealed(tile)) return {error:'Only the living active Hero at this Location can use the Q017 objective.'};
 if(options.pending) return {error:'Resolve the current effect before taking this Action.'};
 const blocked=statusRules().actionError(body);
 if(blocked) return {error:blocked};
 const held=useForgottenKey===true&&action==='cellar'&&forgottenKey(g);
 if(useForgottenKey&&held?.hero!==hero) return {error:'Only its owner can discard Forgotten Key to open the Guildhall cellar.'};
 const cost=held?0:1;
 if(cost&&!(Number(body.actions||0)-Number(body.attackOnlyActions||0)>=cost)) return {error:'This objective requires 1 general Action.'};
 const flags=a.flags??={},counters=a.counters??={};
 if(action==='cellar') {
  if(tile.id!=='L075'||!flags.cellarSearched||flags.cellarUnlocked) return {error:'Complete a Search at Guildhall to open the Hidden Cellar.'};
  if(!cellarEntrances.includes(entranceId)||(g.pool||[]).every(t=>t.id!==entranceId)) return {error:'Choose Sewer Junction or Smuggler Tunnel from the available Locations.'};
  flags.cellarUnlocked=true;
  flags.cellarEntrance1061=entranceId;
  body.actions-=cost;
  if(held){
   delete g.campaign.keptForgottenKey1061;
   (g.partySearchDiscard1058??=[]).push(held.card);
  }
  logSupply(g,'Guildhall cellar opened toward '+(g.pool||[]).find(t=>t.id===entranceId).name+
   (held?' using Forgotten Key.':'.'));
  return {changed:true,cost,entranceId,...(held?{forgottenKeyDiscarded1061:held.card.id}:{})};
 }
 const destroyed=Number(counters.caches||0)+1;
 if(action!=='cache'||!flags.cellarUnlocked||tile.c2SupplyCache!==true||
    !flags.cacheLocs?.includes(tile.id)||destroyed>cacheGoal(g)) return {error:'There is no remaining Supply Cache at this Location.'};
 const destination=Object.entries(g.tiles||{}).find(([k,t])=>isRevealed(t)&&openConnection(g,tileKey,k));
 if(!destination) return {error:'The Supply Cache needs a legal connected reinforcement Location.'};
 const spawned=[destroyed%2?'E035':'E039'], size=(g.partyHeroes||[]).length;
 if(size===3&&destroyed===2) spawned.push('E035');
 if(size>=4&&destroyed===3) spawned.push('E037');
 const enemies=spawned.map(enemyId=>options.makeEnemy?.(enemyId));
 if(enemies.some(enemy=>!enemy||!(enemy.hp>0))) return {error:'The Supply Cache defenders are unavailable.'};
 const loot=destroyed===cacheGoal(g)&&!hasQuietLedger(g);
 for(const enemy of enemies)enemyRules().placeEnemy1061(g,destination[0],enemy,{triggerCloseGuard:true});
 body.actions-=cost;
 tile.c2SupplyCache=false;
 counters.caches=destroyed;
 counters.roundsSinceCache=0;
 flags.lastCacheDestroyedRound1061=Number(g.round);
 if(loot) {
  (g.partyQuestItems??=[]).push(ledgerId);
  logSupply(g,'The last Supply Cache contains LT163 — Quiet Crown Ledger.');
 }
 logSupply(g,'Supply Cache destroyed '+destroyed+'/'+cacheGoal(g)+'.');
 return {changed:true,cost,destroyed,spawned,enemyChanged1074:true,ledger:loot?ledgerId:null};
}

function questLedgerEscape(g,hero,from,to) {
 if(!suppliesActive(g)||q(g).counters?.caches!==cacheGoal(g)||!hasQuietLedger(g)||!living(g).includes(hero)) return null;
 const fromKey=key(from),toKey=key(to),origin=g.tiles?.[fromKey],arrival=g.tiles?.[toKey];
 if(fromKey===toKey||key(pos(g,hero))!==toKey||!isRevealed(origin)||!underground(origin)||!isRevealed(arrival)||
    !(arrival.terrain==='Urban'||(arrival.traits||[]).includes('Urban'))||!openConnection(g,fromKey,toKey)) return null;
 const flags=q(g).flags??={};
 return flags.ledgerEscape1061??={hero,fromKey,toKey,round:Number(g.round)};
}

function questLedgerVictory(g) {
 const a=q(g),escape=a?.flags?.ledgerEscape1061,arrival=g?.tiles?.[escape?.toKey];
 return !!(suppliesActive(g)&&a.counters?.caches===cacheGoal(g)&&hasQuietLedger(g)&&escape&&
  living(g).includes(escape.hero)&&key(pos(g,escape.hero))===escape.toKey&&isRevealed(arrival));
}

function questLedgerEndPhase(g) {
 if(!suppliesActive(g)) return false;
 const a=q(g),flags=a.flags||{},counters=a.counters,round=Number(g.round);
 if(!flags.cacheLocs?.length||counters.caches>=cacheGoal(g)||flags.lastCacheRound1061===round||flags.lastCacheDestroyedRound1061===round) return false;
 flags.lastCacheRound1061=round;
 counters.roundsSinceCache=Number(counters.roundsSinceCache||0)+1;
 return counters.roundsSinceCache>=4;
}

function rememberQuietNetwork(g) {
 g.campaign[supplyMarker]={quest:'Q017',instance:supplyInstance(g)};
}

function migrateQuietNetwork(g) {
 if(g?.campaign?.[supplyMarker]||!hasQuietLedger(g)||g?.campaign?.questStatus?.Q017!=='Completed'||
    !(g.campaign.history||[]).some(row=>row?.quest==='Q017'&&row.event==='WE006'&&row.outcome==='Completed')) return false;
 rememberQuietNetwork(g);
 return true;
}

function quietNetworkDestroyed(g) {
 const c=g?.campaign, receipt=c?.[supplyMarker], instance=supplyInstance(g);
 const worldEvent=g?.worldEventAuthority33627?.settlements?.[instance+'|WE006'];
 const completionist=g?.roomAuthority3300?worldEvent?.all===true:c?.c2WE006All===true;
 return !!(completionist||receipt?.quest==='Q017'&&receipt.instance===instance&&c.questStatus?.Q017==='Completed');
}

function quietCathedralReveal(g,tileKey,makeEnemy) {
 const a=q(g),tile=g?.tiles?.[tileKey], size=(g?.partyHeroes||[]).length;
 if(!active(g)||quest(g)!=='Q021'||g.campaign.activeEvent!=='WE007'||!a||a.resolved||
    a.flags?.cathedralSetup||tile?.id!=='L086'||!isRevealed(tile)) return false;
 const acolytes=(size===1?1:2)-Number(quietNetworkDestroyed(g));
 const enemies=['E048',...Array(acolytes).fill('E035'),'E044'];
 if(size>=3) enemies.push('E040');
 if(size>=4) enemies.push('E041');
 const figures=enemies.map(makeEnemy);
 if(figures.some(enemy=>!enemy)) return false;
 (a.flags??={}).cathedralSetup=true;
 a.flags.quietCrownAcolyteSkipped1061=quietNetworkDestroyed(g);
 (tile.enemies??=[]).push(...figures);
 logSupply(g,'Black Cathedral revealed — Ysara and 3 Ritual Foci.'+
  (a.flags.quietCrownAcolyteSkipped1061?' The disrupted Quiet Crown network removes one Masked Acolyte.':''));
 return true;
}

function resetQuestLedger(g){
 const id=quest(g);
 if(!['Q017','Q021'].includes(id)) return;
 const campaign=g.campaign, progress=q(g)||{id,flags:{},counters:{},revealed:{},resolved:false};
 progress.flags??={};
 progress.counters??={};
 if(id==='Q017') {
  Object.assign(progress.flags,{cellarSearched:false,cellarUnlocked:false,cacheLocs:[]});
  for(const field of ['cellarEntrance1061','ledgerEscape1061','lastCacheRound1061','lastCacheDestroyedRound1061']) delete progress.flags[field];
  Object.assign(progress.counters,{caches:0,cacheTarget:cacheGoal(g),roundsSinceCache:0});
  for(const tile of Object.values(g.tiles||{})) if(tile) delete tile.c2SupplyCache;
 } else {
  Object.assign(progress.flags,{cathedralSetup:false,q017ReinforcementSkipped:false});
  delete progress.flags.quietCrownAcolyteSkipped1061;
  progress.counters.focus=3;
 }
 progress.resolved=false;
 campaign.genericQuest=progress;
}

function preserveQuestLedger(before,next,{freshAttempt=false,roundEnd=false}={}) {
 if(!next?.campaign&& !Array.isArray(next?.partyQuestItems)) return;
 const old=Array.isArray(before?.partyQuestItems)?before.partyQuestItems:[];
 const incoming=Array.isArray(next?.partyQuestItems)?next.partyQuestItems:[];
 const carried=old.find(item=>questItemId(item)===ledgerId);
 if(carried||hasQuietLedger(next)) {
  next.partyQuestItems=incoming.filter(item=>questItemId(item)!==ledgerId);
  if(carried) next.partyQuestItems.push(clone(carried));
 }
 if(!next.campaign) return;
 if(before?.campaign?.[supplyMarker]&&supplyInstance(before)===supplyInstance(next)) {
  next.campaign[supplyMarker]=clone(before.campaign[supplyMarker]);
 } else delete next.campaign[supplyMarker];
 if(freshAttempt||!before||R.scope(before)!==R.scope(next)) return;
 const prior=q(before),proposed=q(next);
 if(!prior||!proposed) return;
 if(quest(before)==='Q021') {
  for(const field of ['cathedralSetup','quietCrownAcolyteSkipped1061']){
   if(own(prior.flags,field)) (proposed.flags??={})[field]=prior.flags[field];
   else delete proposed.flags?.[field];
  }
 }
 if(quest(before)!=='Q017') return;
 const counters=proposed.counters??={}, flags=proposed.flags??={};
 for(const field of ['caches','cacheTarget','roundsSinceCache']) counters[field]=prior.counters?.[field];
 for(const field of ['cellarSearched','cellarUnlocked','cellarEntrance1061','cacheLocs','ledgerEscape1061','lastCacheRound1061','lastCacheDestroyedRound1061']){
  if(own(prior.flags,field)) flags[field]=clone(prior.flags[field]);
  else delete flags[field];
 }
 for(const [tileKey,tile] of Object.entries(next.tiles||{})){
  if(before.tiles?.[tileKey]?.id===tile.id&&own(before.tiles[tileKey],'c2SupplyCache')) tile.c2SupplyCache=before.tiles[tileKey].c2SupplyCache;
  else delete tile.c2SupplyCache;
 }
 if(roundEnd&&suppliesActive(before)){
  const clock=clone(before);
  questLedgerEndPhase(clock);
  counters.roundsSinceCache=q(clock).counters.roundsSinceCache;
  if(own(q(clock).flags,'lastCacheRound1061')) flags.lastCacheRound1061=q(clock).flags.lastCacheRound1061;
 }
}

function placeSuspicion(g){
 const progress=q(g);
 if(!active(g)||g.campaign.activeEvent!=='WE006'||!progress)return {changed:false};
 const flags=progress.flags??={},counters=progress.counters??={};
 const suspicion=Number(counters.suspicion||0);
 if(!flags.testimonyIgnored&&hasTestimony(g)){
  flags.testimonyIgnored=true;
  return {changed:true,ignored:true,suspicion};
 }
 counters.suspicion=suspicion+1;
 return {changed:true,suspicion:counters.suspicion};
}
function revealedWitnessDistricts(g){
 return new Set(Object.values(g?.tiles||{}).filter(tile=>isRevealed(tile)&&tile.terrain==='Urban'&&
  tile.id&&tile.id!=='L069'&&tile.id!=='L073').map(tile=>tile.id)).size;
}
function witnessVictory(g){
 const progress=q(g),carrier=progress?.flags?.witnessCarrier;
 if(!active(g)||quest(g)!=='Q015'||g.campaign.activeEvent!=='WE005'||!living(g).includes(carrier))return null;
 const tileKey=key(pos(g,carrier)),tile=g.tiles?.[tileKey],harm=Number(progress.counters?.harm||0);
 if(tile?.id!=='L073'||!isRevealed(tile)||revealedWitnessDistricts(g)<3||
    !Number.isSafeInteger(harm)||harm<0||harm>=((g.partyHeroes||[]).length===1?4:3))return null;
 const sources=g.partyResourceSources1058;
 if(sources?.scope===R.scope(g)&&sources.witness&&!sources.witness.resolved)return null;
 return {carrier,tileKey,harm};
}

function store(g){if(g.partyResourceSources1058?.scope!==R.scope(g))g.partyResourceSources1058={scope:R.scope(g),battles:{},witness:null};return g.partyResourceSources1058;}
function sync(g){const a=q(g);if(a&&['Q013','Q014','Q015','Q016'].includes(quest(g))){a.counters??={};a.counters.evidence=R.balances(g).evidence;}}
// Import a legacy Quest-only counter once, not from a client resource snapshot.
function migrate(g){if(!active(g)||g.partyResourceSources1058?.scope===R.scope(g))return false;store(g);const a=q(g);if(quest(g)==='Q015'&&a?.flags&&Number(a.flags.urbanEntered||0)>0)a.flags.firstHunters1058=true;const old=Number(a?.counters?.evidence||0);if(['Q013','Q014','Q015','Q016'].includes(quest(g))&&Number.isSafeInteger(old)&&old>R.balances(g).evidence&&old<=99)g.partyEvidence1058=old;if(a?.flags?.evidenceSearch){g.partyResourceReceipts1058??={};for(const [id,done] of Object.entries(a.flags.evidenceSearch))if(done)g.partyResourceReceipts1058[R.sourceReceipt(g,'search',id)]=true;}sync(g);return true;}
function award(g,type,kind,source){if(!active(g))return {granted:0};const result=R.award(g,type,1,kind,String(source));if(type==='evidence')sync(g);return result;}
function search(g,tile){const list={Q013:['L054','L055','L060'],Q014:['L069','L070','L071','L072']}[quest(g)];if(!list?.includes(tile?.id))return {granted:0};const legacy='search:'+quest(g)+':'+String(g.campaign?.instanceId32537||g.campaign?.questAttempt||'')+':'+tile.id;if(own(g.partyResourceReceipts1058,legacy))return {granted:0,duplicate:true};return award(g,'evidence','search',tile.id);}
const supplyChoice=new Set(['L057','L073','L097','L106','L131','L165','L167','L168','L171','L175','L190','L201']);
function reveal(g,tile,choice){if(!active(g)||!tile?.id)return {granted:0};const k=tile.id, types=[];if(['L058','L078'].includes(k))types.push('supply');if(supplyChoice.has(k)&&choice==='supply')types.push('supply');if(k==='L060'&&['Q013','Q014','Q015','Q016'].includes(quest(g))||k==='L062'&&['Q013','Q014','Q015','Q016'].includes(quest(g))||k==='L075')types.push('evidence');if(k==='L070')types.push(['Q013','Q017','Q050','Q062'].includes(quest(g))?'evidence':'supply');if(k==='L068'&&choice==='evidence'||k==='L069'&&choice==='evidence'&&!(tile.enemies||[]).some(e=>Number(e.hp)>0))types.push('evidence');if(k==='L083'&&(objective(g)||g.campaign?.loreObjective===true)||k==='L084'&&choice==='knowledge')types.push(objective(g)?'evidence':'lore');if(k==='L085'&&quest(g)!=='Q018'||k==='L092'&&/^Q0(?:2[5-9]|3[0-6])$/.test(quest(g))||k==='L106')types.push('lore');let granted=0;for(const t of new Set(types))granted+=award(g,t,'reveal-'+t,k).granted||0;return {granted};}
// Only printed immediate bands are paid here. A victory award is keyed to the
// actual server-assigned Enemy identities, never a client-supplied total.
function encounterSpec(g,p){const k=p?.card?.id,n=Number(p?.severity);if(!Number.isInteger(n)||n<1)return null;const b=n<=2?0:n<=4?1:n<=6?2:3;
 if(k==='EN035'&&usesEvidence(g)){
  const printedCount=b+1,partyAdjustment=Math.min(4,living(g).length)-2;
  return {type:'evidence',min:Math.max(1,printedCount+partyAdjustment),enemy:'E035'};
 }
 if(k==='EN101'){
  if(b===1)return null;
  if(b===3)return {type:'lore',min:1,enemy:'E110'};
  return {type:'lore',min:0};
 }
 const lore=['EN050','EN053','EN060','EN065','EN070','EN075','EN080','EN090','EN105'];if(k==='EN034'&&b===0)return {type:'supply',min:0};if(k==='EN055'&&b===0)return {type:'lore',min:0};if(k==='EN044')return {type:objective(g)?'evidence':'lore',min:b===3?1:0,enemy:'E046'};if(k==='EN069'&&b===1)return {type:'lore',min:1,enemy:'E078'};if(!lore.includes(k))return null;const counts={EN050:[0,0,1,1],EN053:[0,0,1,2],EN060:[0,0,0,1],EN065:[0,1,2,3],EN070:[0,0,0,1],EN075:[0,0,0,1],EN080:[0,1,2,3],EN090:[0,0,0,1],EN105:[0,0,0,1]};return {type:'lore',min:counts[k][b]};}
function encounter(g,p,spawned=[]){if(!active(g))return {granted:0};const spec=encounterSpec(g,p),serial=Number(p?.encounterSerial33621);if(!spec||!Number.isSafeInteger(serial)||serial<1)return {granted:0};const legacy='encounter:'+quest(g)+':'+String(g.campaign?.instanceId32537||'')+':'+serial;if(own(g.partyResourceReceipts1058,legacy))return {granted:0,duplicate:true};const s=store(g);if(spec.min===0)return award(g,spec.type,'encounter',serial);if(s.battles[serial]||own(g.partyResourceReceipts1058,R.sourceReceipt(g,'encounter',serial)))return {granted:0,duplicate:true};const ids=[...new Set(spawned.map(x=>x.roomEnemyId).filter(Boolean))];const mirageCity=p.card.id==='EN101',enemies=Object.values(g.tiles||{}).flatMap(t=>t.enemies||[])
 .filter(e=>ids.includes(e.roomEnemyId3301)&&Number(e.hp)>0&&(!mirageCity||id(e)==='E110'));
 if(enemies.length<spec.min||spec.enemy&&!enemies.some(e=>id(e)===spec.enemy))return {granted:0};
 s.battles[serial]={type:spec.type,cardId:p.card.id,severity:p.severity,actor:p.hero,origin:p.origin,
  remaining:enemies.map(e=>e.roomEnemyId3301),...(mirageCity?{card:clone(p.card)}:{})};return {granted:0,registered:true};}
function completeBattle(g,serial,battle){
 const result=award(g,battle.type,'encounter',serial);
 if(battle.cardId==='EN035'&&!result.duplicate&&!result.error){
  g.partyResourceReceipts1058[R.sourceReceipt(g,'encounter',serial)]={evidenceGranted:result.granted};
 }
 if(['EN065','EN101'].includes(battle.cardId)&&battle.card)(g.encDiscard??=[]).push(battle.card);
 delete store(g).battles[serial];
 return result;
}
function boundSpiritAllied(g){
 const sources=g.partyResourceSources1058;
 const extra=sources?.scope===R.scope(g)?sources.extra1058:null;
 const legacyUsed=/^Q0(?:3[7-9]|4[0-8])$/.test(quest(g))&&extra?.autoPacify1058===true;
 return g.campaign?.c4FreeSpiritsAllied===true&&!(extra?.boundSpiritAutoPacified1061||legacyUsed);
}
function useBoundSpiritAutomatic(g){(store(g).extra1058??={}).boundSpiritAutoPacified1061=true;}
function boundSpiritFavor(g,{automatic=false}={}){
 if(automatic)useBoundSpiritAutomatic(g);
 const reputation=g.campaign.factionReputation3342??={};
 reputation.spiritCourt=Math.min(6,Number(reputation.spiritCourt||0)+1);
}
function boundSpiritDefeatRoster(g,serial,battle){
 if(battle.pacifiable)return;
 // Earlier saves removed only defeated or pacified members from the bound roster.
 const prefix=`PR1058-${R.scope(g)}-${serial}-`;
 const dryads=[prefix+'0',...(battle.severity>=7&&!battle.pacified?[prefix+'1']:[])];
 battle.pacifiable=dryads;
 battle.defeatedPacifiable=dryads.filter(uid=>!battle.remaining.includes(uid));
 if(battle.severity>=5)battle.rotSpirit=boundSpiritRotId(g,serial,battle);
}
function boundSpiritRotId(g,serial,battle){
 return battle.rotSpirit||`PR1058-${R.scope(g)}-${serial}-${battle.severity>=7&&!battle.pacified?'2':'1'}`;
}
function boundSpiritDefeatConsequence(g,battle,defeated){
 for(const uid of defeated)if(battle.pacifiable.includes(uid)&&!battle.defeatedPacifiable.includes(uid))
  battle.defeatedPacifiable.push(uid);
 if(battle.pacified||battle.reputationSettled||!battle.pacifiable.length||
    !battle.pacifiable.every(uid=>battle.defeatedPacifiable.includes(uid)))return;
 battle.reputationSettled=true;
 const reputation=g.campaign?.factionReputation3342;
 if(!own(reputation,'spiritCourt')||!Number.isFinite(reputation.spiritCourt))return;
 const before=reputation.spiritCourt;
 reputation.spiritCourt=Math.max(-5,before-1);
 if(reputation.spiritCourt<before)(g.adventureLog??=[]).unshift('Bound Spirit: the party loses 1 Spirit Court Reputation.');
}
function boundSpiritRotAlive(g,battle){
 return Object.values(g.tiles||{}).some(tile=>(tile.enemies||[]).some(enemy=>
  Number(enemy.hp)>0&&id(enemy)==='E083'&&battle.remaining.includes(enemy.roomEnemyId3301)));
}
function boundSpiritOptions(g,hero){
 const source=g.partyResourceSources1058,tile=tileAt(g,hero);
 if(!active(g)||!living(g).includes(hero)||!isRevealed(tile)||source?.scope!==R.scope(g))return [];
 const allowed=Object.entries(source.battles||{}).filter(([serial,battle])=>battle.cardId==='EN065'&&battle.severity>=5&&
  !battle.pacified&&(battle.severity>=7||!battle.remaining.includes(boundSpiritRotId(g,serial,battle))));
 return (tile.enemies||[]).filter(enemy=>Number(enemy.hp)>0&&id(enemy)==='E081'&&
  allowed.some(([,battle])=>battle.remaining.includes(enemy.roomEnemyId3301)));
}
function pacifyBoundSpirit(g,serial,battle,tile,enemy,{automatic=false}={}){
 tile.enemies=tile.enemies.filter(candidate=>candidate!==enemy);
 battle.pacified=1;
 battle.remaining=battle.remaining.filter(uid=>uid!==enemy.roomEnemyId3301);
 boundSpiritFavor(g,{automatic});
 (g.adventureLog??=[]).unshift(automatic?'Free Spirits Allied: the Bound Dryad is automatically pacified.':'The Bound Dryad is pacified.');
 let granted=0;
 if(!battle.remaining.length){
  granted=completeBattle(g,serial,battle).granted||0;
  if(g.activeEncounter320?.token===enemy.encounterToken)g.activeEncounter320=null;
 }
 return {changed:true,combatChanged:true,granted,exploration:!battle.remaining.length};
}
function chooseBoundSpirit(g,hero,enemyId){
 const enemy=boundSpiritOptions(g,hero).find(unit=>unit.roomEnemyId3301===enemyId);
 if(!enemy)return {error:'Choose an eligible Bound Dryad at your Location after the encounter permits Pacify.'};
 const [serial,battle]=Object.entries(store(g).battles).find(([,row])=>
  row.cardId==='EN065'&&!row.pacified&&row.remaining.includes(enemyId));
 return pacifyBoundSpirit(g,serial,battle,tileAt(g,hero),enemy);
}
function boundSpiritPacifyCost(g,hero,enemyId){
 if(!boundSpiritOptions(g,hero).some(enemy=>enemy.roomEnemyId3301===enemyId))return null;
 const [serial,battle]=Object.entries(g.partyResourceSources1058.battles).find(([,row])=>
  row.cardId==='EN065'&&!row.pacified&&row.remaining.includes(enemyId));
 return Number(battle.remaining.includes(boundSpiritRotId(g,serial,battle)));
}
function boundSpiritFreePacify(g,hero){
 return boundSpiritOptions(g,hero).some(enemy=>boundSpiritPacifyCost(g,hero,enemy.roomEnemyId3301)===0);
}
function settleBoundSpiritDefeats(g,serial,battle,defeated){
 boundSpiritDefeatRoster(g,serial,battle);
 battle.remaining=battle.remaining.filter(uid=>!defeated.has(uid));
 boundSpiritDefeatConsequence(g,battle,defeated);
 if([5,6].includes(battle.severity)&&defeated.has(battle.rotSpirit)&&!battle.pacified&&boundSpiritAllied(g)&&!boundSpiritRotAlive(g,battle)){
  for(const tile of Object.values(g.tiles||{})){
   const dryad=(tile.enemies||[]).find(unit=>Number(unit.hp)>0&&id(unit)==='E081'&&battle.remaining.includes(unit.roomEnemyId3301));
   if(dryad)return pacifyBoundSpirit(g,serial,battle,tile,dryad,{automatic:true});
  }
 }
 if(!battle.remaining.length)return completeBattle(g,serial,battle);
}
function recordBoundSpiritDefeat(g,enemy,before){
 const source=g.partyResourceSources1058;
 if(!active(g)||Number(before)<=0||Number(enemy.hp)>0||source?.scope!==R.scope(g))return;
 const uid=enemy.roomEnemyId3301;
 const found=Object.entries(source.battles||{}).find(([,row])=>row.cardId==='EN065'&&row.remaining.includes(uid));
 if(found)return settleBoundSpiritDefeats(g,found[0],found[1],new Set([uid]));
}
function mirageCityEnemies(g){
 const data=g?.partyResourceSources1058;
 if(!active(g)||data?.scope!==R.scope(g))return [];
 return Object.values(data.battles||{}).filter(row=>row.cardId==='EN101').flatMap(row=>row.remaining);
}
function recordMirageCityDefeat(g,enemy,before){
 const uid=enemy.roomEnemyId3301;
 if(id(enemy)==='E110'&&Number(before)>0&&Number(enemy.hp)===0&&mirageCityEnemies(g).includes(uid)){
  return combat(g,[{enemyId:uid,hpBefore:before,hpAfter:0,removed:true}]);
 }
}
function combat(g,applied){
 if(!active(g))return {granted:0};
 const dead=new Set((applied||[]).filter(hit=>hit.removed===true&&Number(hit.hpBefore)>0&&Number(hit.hpAfter)===0)
  .map(hit=>hit.enemyId));
 let granted=0;
 for(const [serial,battle] of Object.entries(store(g).battles)){
  if(battle.cardId==='EN065'){
   const defeated=new Set(battle.remaining.filter(uid=>dead.has(uid)));
   if(defeated.size)granted+=settleBoundSpiritDefeats(g,serial,battle,defeated)?.granted||0;
   continue;
  }
  battle.remaining=battle.remaining.filter(uid=>!dead.has(uid));
  if(!battle.remaining.length)granted+=completeBattle(g,serial,battle).granted||0;
 }
 return {granted};
}
function quietCrownVictory(g,serial){
 if(!active(g))return {granted:0};
 const battle=store(g).battles[serial];
 if(battle?.cardId!=='EN035'||Object.values(g.tiles||{}).some(tile=>(tile.enemies||[])
  .some(enemy=>Number(enemy.hp)>0&&battle.remaining.includes(enemy.roomEnemyId3301))))return {granted:0};
 return completeBattle(g,serial,battle);
}
function legacyQuietCrownEvidence(g,encounter){
 if(!active(g)||!usesEvidence(g)||encounter!==g.activeEncounter320||encounter?.id!=='EN035'||!encounter.token)return {granted:0};
 if(Object.values(g.tiles||{}).some(tile=>(tile.enemies||[])
  .some(enemy=>Number(enemy.hp)>0&&enemy.encounterToken===encounter.token)))return {granted:0};
 return award(g,'evidence','quiet-crown-legacy',encounter.token);
}
const E={E034:['Crossbow Thug',7,3,0,2,1,'Ranged','Humanoid; Criminal','Take the Shot — If this enemy did not Move this activation, gain +1 Attack. Suppressing Bolt — A damaged Hero cannot benefit from a free Move until the end of that Hero\'s next turn.'],E033:['Street Cutthroat',8,3,1,0,2,'Aggressive','Humanoid; Criminal','Mob Tactics — While another Criminal or Cult enemy occupies this Location, gain +1 Attack. Cheap Shot — The first Attack this enemy makes against an isolated Hero each activation gains +1 Attack.'],E035:['Masked Acolyte',8,3,1,1,1,'Support','Humanoid; Cult; Spellcaster','Veiled Chant — At start of activation, choose another Cult enemy in this or a connected Location; it gains +1 Attack until end of Enemy Phase. Black Wax Hex — Instead of attacking, target a Hero within Range; that Hero becomes Weakened until end of next turn.'],E036:['Veiled Agent',10,4,1,0,2,'Ambusher','Humanoid; Cult; Elite','Hidden Blade — The first Attack made while no other Enemy is in the target Hero\'s Location gains +2 Attack. Vanish — Once per encounter after this enemy is attacked, it may Move 1 connected Location without spending Movement if not prevented by a Quest.'],E037:['Cult Enforcer',14,5,2,0,1,'Aggressive','Humanoid; Cult; Elite','Break the Line — If the target is Guarded, this Attack ignores 1 Armor. Brutal Advance — After defeating or Downing a Hero, Move 1 Location toward the nearest other Hero if legal.'],E047:['Faceless Killer',22,5,2,0,3,'Ambusher','Humanoid; Cult; Boss','Choose the Victim — At start of Enemy Phase Mark the Hero with the lowest current Health. The Killer gains +2 Attack against the Marked Hero. Smoke and Mirrors — Once per Round after suffering damage, Move 1 connected Location ignoring Engagement. Executioner\'s Opening — The first time each Round the Killer attacks a Hero with no ally in their Location, that Attack ignores 1 Armor.']};
function spawn(tile,k,n=1){if(!tile||!E[k])return 0;const [name,hp,attack,armor,range,move,behavior,traits,abilities]=E[k];tile.enemies??=[];for(let i=0;i<n;i++)tile.enemies.push({type:k,enemyId:k,workbookId:k,name,hp,max:hp,armor,attack,move,range,behavior,traits,abilities,conditions:[]});return n;}
function connected(g,k){const t=g.tiles?.[k];if(!t)return [];const [x,y]=k.split(',').map(Number);return [['N',0,-1,'S'],['E',1,0,'W'],['S',0,1,'N'],['W',-1,0,'E']].map(([d,dx,dy,o])=>{const p=(x+dx)+','+(y+dy),u=g.tiles?.[p];return t.edges?.[d]&&u?.edges?.[o]?u:null;}).filter(Boolean);}
function farthestUrban(g){const map=new Map(Object.entries(g.tiles||{}).map(([k,t])=>[t,k])),d=new Map(),queue=[];for(const h of living(g)){const k=key(pos(g,h));if(g.tiles?.[k]&&!d.has(k)){d.set(k,0);queue.push(k);}}for(let i=0;i<queue.length;i++){const k=queue[i];for(const t of connected(g,k)){const dest=map.get(t);if(!d.has(dest)){d.set(dest,d.get(k)+1);queue.push(dest);}}}return Object.entries(g.tiles||{}).filter(([k,t])=>t.terrain==='Urban'&&d.has(k)).sort(([a],[b])=>d.get(b)-d.get(a))[0]?.[1];}
function exposeKiller(g){const a=q(g);if(!active(g)||quest(g)!=='Q014'||!a||R.balances(g).evidence<3||a.flags?.bossSpawned)return 0;const t=farthestUrban(g);if(!t)return 0;a.flags??={};a.flags.bossSpawned=true;return spawn(t,'E047')+((g.partyHeroes||[]).length>=3?spawn(t,'E035'):0)+((g.partyHeroes||[]).length>=4?spawn(t,'E034'):0);}

function witnessStart(g,actor,from,to,roll){const a=q(g);if(!active(g)||quest(g)!=='Q015'||!a||a.flags?.witnessCarrier!==actor||!living(g).includes(actor)||key(from)===key(to)||!g.tiles?.[key(to)]||!connected(g,key(from)).includes(g.tiles[key(to)]))return null;const s=store(g);if(s.witness?.round===Number(g.round)||s.witness&&!s.witness.resolved)return null;const result=roll(6);if(!Number.isInteger(result)||result<1||result>6)return null;s.witness={kind:'quest-roll',source:'Q015_HUNTERS',actor,round:Number(g.round),tileKey:key(to),sides:6,result,resolved:false,scope:R.scope(g)};return s.witness;}
function witnessResolve(g,actor){
 const saved=store(g),p=saved.witness;
 if(!active(g)||quest(g)!=='Q015'||!p||p.resolved||p.actor!==actor||p.round!==Number(g.round)||p.scope!==R.scope(g))
  return {error:'No unresolved Witness roll for this Hero.'};
 let spawned=0,granted=0;
 if(p.result<=2){
  const a=q(g);a.flags??={};
  const count=Number(a.flags.hunterSpawns1058||0),n=(g.partyHeroes||[]).length;
  const extra=(n===3&&count===0||n>=4&&count<2)?1:0;
  const target=connected(g,p.tileKey).find(isRevealed);
  if(!target)return {error:'No connected revealed Location for Hunters.'};
  const first=target.enemies?.length||0;
  spawned=spawn(target,'E033',1+extra);
  if(spawned&&target.id==='L069'&&!saved.backAlleysHidden1061){
   target.enemies[first].conditions.push({name:'Hidden',sourceId:'L069'});
   saved.backAlleysHidden1061=true;
  }
  a.flags.hunterSpawns1058=count+1;
 }else if(p.result>=5)granted=award(g,'evidence','witness',p.round).granted||0;
 p.resolved=true;
 return {result:p.result,spawned,granted};
}
function suspectCount(g){return Object.values(q(g)?.flags?.suspects||{}).filter(s=>s?.type==='Cult'&&s.revealed).length;}
function q016ReinforcementPending(g,flags){
 if(g.campaign.activeEvent!=='WE006'||flags.we005FirstScriptedCombat1058||
  !(g.campaign.effects||[]).some(effect=>String(effect).startsWith('WE005 penalty:')))return false;
 // Older saves can have already resolved the first combat without this receipt.
 return !flags.suspicion3Spawned&&!Object.values(flags.suspects||{}).some(suspect=>
  suspect?.type==='Cult'&&suspect.revealed&&!suspect.spawnPending1058);
}
function spawnQ016Combat(tile,id,flags,reinforcementPending){
 const spawned=spawn(tile,id);
 if(!spawned||!reinforcementPending||flags.we005FirstScriptedCombat1058)return spawned;
 const extra=spawn(tile,'E035');
 if(extra)flags.we005FirstScriptedCombat1058=true;
 return spawned+extra;
}
function spawnQ016Cult(g,tile,flags,reinforcementPending){
 let spawned=spawnQ016Combat(tile,'E035',flags,reinforcementPending);
 if((g.partyHeroes||[]).length>=4&&suspectCount(g)===3&&!flags.enforcer1058){
  flags.enforcer1058=true;
  spawned+=spawn(tile,'E037');
 }
 return spawned;
}
function question(g,actor){
 const a=q(g),tile=tileAt(g,actor),suspect=a?.flags?.suspects?.[tile?.id];
 if(!active(g)||quest(g)!=='Q016'||!living(g).includes(actor)||!suspect||suspect.revealed||!['Cult','Innocent'].includes(suspect.type))
  return {error:'No unrevealed Suspect at your Location.'};
 const c=a.counters,f=a.flags;
 const reinforcementPending=q016ReinforcementPending(g,f);
 let spawned=0,granted=0;
 const expose=(loc,s)=>{
  s.revealed=true;
  granted+=award(g,'evidence','suspect',loc).granted||0;
  const target=Object.values(g.tiles||{}).find(t=>t.id===loc);
  if(target)spawned+=spawnQ016Cult(g,target,f,reinforcementPending);
  else s.spawnPending1058=true;
 };
 if(suspect.type==='Cult')expose(tile.id,suspect);
 else{suspect.revealed=true;placeSuspicion(g);}
 if(granted&&g.campaign.activeEvent==='WE006'&&!f.we006Evidence1058){
  f.we006Evidence1058=true;
  placeSuspicion(g);
 }
 if(c.suspicion>=3&&!f.suspicion3Spawned){
  const target=farthestUrban(g);
  if(target){
   spawned+=spawnQ016Combat(target,'E036',f,reinforcementPending);
   f.suspicion3Spawned=true;
  }
 }
 if(c.suspicion>=5&&!f.suspicion5Resolved){
  f.suspicion5Resolved=true;
  for(const [loc,s] of Object.entries(f.suspects))if(s.type==='Cult'&&!s.revealed)expose(loc,s);
 }
 sync(g);
 return {spawned,granted,exposed:suspectCount(g),suspicion:c.suspicion};
}
const barracks={id:'L073',name:'Watch Barracks',terrain:'Urban',can:['Urban','Road'],traits:['Urban','Military'],type:'Military',edges:{N:1,E:0,S:1,W:1},required:null,special:'Secure Courtyard — If the Crown Watch is allied and the Quest permits it, Heroes here gain +1 Armor against the first Enemy Attack each Round.',reveal:'Resupply — Gain 1 Supply or recover 1 Health.',ongoing:'Secure Courtyard.',encounterLevel:2,searchLimit:1,enc:true,region:'Valewatch',keywords:['Guarded','Safe Room'],searchCount:0,visited:false,enemies:[]};
function onRevealQuest(g,tile){if(!active(g))return 0;const a=q(g);if(!a)return 0;if(quest(g)==='Q015'&&tile.terrain==='Urban'&&tile.id!=='L069'){a.flags??={};const f=a.flags;f.urbanEntered=revealedWitnessDistricts(g);if(f.urbanEntered>=3&&!Object.values(g.tiles||{}).some(t=>t.id==='L073')&&!(g.pool||[]).some(t=>t.id==='L073'))(g.pool??=[]).unshift(clone(barracks));if(!f.firstHunters1058){f.firstHunters1058=true;return spawn(tile,'E033',2);}}if(quest(g)==='Q016'){
 const flags=a.flags,s=flags?.suspects?.[tile.id];
 if(s?.spawnPending1058){
  const reinforcementPending=q016ReinforcementPending(g,flags);
  delete s.spawnPending1058;
  return spawnQ016Cult(g,tile,flags,reinforcementPending);
 }
}return 0;}
function preserve(prior,next){if(!prior||!next||R.scope(prior)!==R.scope(next))return; if(prior.partyResourceSources1058)next.partyResourceSources1058=clone(prior.partyResourceSources1058);else delete next.partyResourceSources1058;
 const heldMirages=new Set(Object.values(next.partyResourceSources1058?.battles||{})
  .filter(row=>row.cardId==='EN101'&&row.card?.uid).map(row=>row.card.uid));
 if(heldMirages.size){
  for(const zone of ['encDeck','encDiscard'])if(Array.isArray(next[zone]))
   next[zone]=next[zone].filter(card=>!heldMirages.has(card.uid));
 }
 const p=q(prior),n=q(next);if(p&&n&&quest(prior)==='Q014'&&p.flags?.bossSpawned){n.flags??={};n.flags.bossSpawned=true;}if(p&&n&&quest(prior)==='Q016'){n.flags??={};n.counters??={};for(const k of ['suspects','testimonyIgnored','we006Evidence1058','suspicion3Spawned','suspicion5Resolved','enforcer1058','we005FirstScriptedCombat1058'])if(own(p.flags,k))n.flags[k]=clone(p.flags[k]);else delete n.flags[k];n.counters.suspicion=p.counters.suspicion;}if(p&&n&&['Q017','Q018'].includes(quest(prior))){n.flags??={};n.counters??={};for(const k of ['testimonyIgnored','we006Evidence1058','suspicion3Spawned'])if(own(p.flags,k))n.flags[k]=clone(p.flags[k]);if(own(p.counters,'suspicion'))n.counters.suspicion=p.counters.suspicion;}if(p&&n&&quest(prior)==='Q015'){n.flags??={};for(const k of ['hunterSpawns1058','urbanEntered','witnessCarrier','firstHunters1058'])if(own(p.flags,k))n.flags[k]=clone(p.flags[k]);}sync(next);}
return {forgottenKeyId,forgottenKeyTerrain,forgottenKey,keepForgottenKey,excludeKeptForgottenKey,preserveForgottenKey,revealCaravanCoachHouse,rescueCaravanSurvivor,recordCaravanAmbushDefeat,recoverLegacyCaravanAmbush,caravanEndPhase,caravanAmbushVictory,preserveCaravanProgress,preserveCaravanSeal,resetQuestLedger,questLedgerSearch,questLedgerLocationAvailable,questLedgerPlacementIssue,questLedgerReveal,useQuestLedgerAction,questLedgerEscape,questLedgerVictory,questLedgerEndPhase,rememberQuietNetwork,migrateQuietNetwork,quietNetworkDestroyed,quietCathedralReveal,preserveQuestLedger,store,migrate,sync,objective,usesEvidence,search,reveal,encounterSpec,encounter,combat,boundSpiritAllied,useBoundSpiritAutomatic,boundSpiritFavor,boundSpiritOptions,boundSpiritPacifyCost,boundSpiritFreePacify,chooseBoundSpirit,recordBoundSpiritDefeat,mirageCityEnemies,recordMirageCityDefeat,quietCrownVictory,legacyQuietCrownEvidence,witnessStart,witnessResolve,witnessVictory,hasTestimony,preserveTestimony,placeSuspicion,question,suspectCount,onRevealQuest,preserve,spawn,farthestUrban,exposeKiller,tileAt,connected};
});
