// Shared first-Reveal receipts and the authored Q003 Vault Key / sealed armory.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ascLocationQuestRules33627=api})(globalThis,()=>{
'use strict';
const keyId='LT118',questId='Q003',locationId='L017';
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
function append(g,message){g.adventureLog??=[];g.adventureLog.unshift(message);if(g.adventureLog.length>1000)g.adventureLog.length=1000}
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
function markReveal(g,k,h){
 const t=g?.tiles?.[k];if(!t)return null;
 t.revealResolved=true;
 if(!t.firstReveal33627)t.firstReveal33627={location:String(t.id||''),hero:party(g).includes(h)?h:null,round:Number(g.round||1)};
 return copy(t.firstReveal33627);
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
 if(!before||!next||before.campaign?.currentQuest!==next.campaign?.currentQuest||String(before.campaign?.instanceId32537||'')!==String(next.campaign?.instanceId32537||''))return next;
 // Only the server's validated failed-Quest reset may start a fresh attempt
 // with the same campaign and Quest IDs. Completion also advances the Day,
 // so a Day change alone must not discard canonical receipts.
 if(context.freshAttempt===true)return next;
 for(const [k,t]of Object.entries(next.tiles||{})){
  const old=before.tiles?.[k];if(!old||old.id!==t.id)continue;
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
 function locationInPlay(g,t){const id=cardId(t);return !!id&&Object.values(g?.tiles||{}).some(x=>cardId(x)===id)}
 function reservedLocationIds(g,{localPending=null,skipped=[],pendingByHero={}}={}){
  const ids=new Set(Object.values(g?.tiles||{}).map(cardId).filter(Boolean));
  for(const t of [...(Array.isArray(g?.explorationDiscard3304)?g.explorationDiscard3304:[]),localPending,...(Array.isArray(skipped)?skipped:[])]){const id=cardId(t);if(id)ids.add(id)}
  for(const p of Object.values(pendingByHero||{})){if(p?.kind!=='explore')continue;for(const t of [p.tile,...(Array.isArray(p.skipped)?p.skipped:[])]){const id=cardId(t);if(id)ids.add(id)}}
  return ids
 }
 function repairLocationPool(g,context={}){
  if(!g||!Array.isArray(g.pool))return {changed:false,removed:[]};
  const used=reservedLocationIds(g,context),removed=[],keep=[];
  for(const t of g.pool){const id=cardId(t);if(id&&used.has(id)){removed.push(id);continue}if(id)used.add(id);keep.push(t)}
  if(removed.length)g.pool=keep;
  return {changed:removed.length>0,removed}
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
// Q002 escorting is a paid objective, not a Move by the Hero. Both the
 // browser and the room use this reducer, and the room owns the wagon state.
 function q002Active(g){const c=g?.campaign;return c?.currentQuest==='Q002'&&!c.downtime&&!c.campaignEnded&&(c.questStatus?.Q002||'Available')==='Available'&&!!c.q002&&!c.q002.resolved}
 function q002WagonOptions(g,h){
  if(!q002Active(g))return {ok:false,reason:'The caravan objective is unavailable.'};
  const b=body(g,h),p=pos(g,h),q=g.campaign.q002;
  if(!party(g).includes(h)||!b||!(Number(b.hp)>0)||g.phase!=='Hero Phase'||g.passedHeroes32521?.[h])return {ok:false,reason:'Start your living Hero’s turn first.'};
  if((b.conditions||[]).some(v=>['stunned','knocked down'].includes(String(typeof v==='string'?v:v?.name||v?.status||'').toLowerCase())))return {ok:false,reason:'Resolve the current status before escorting a Wagon.'};
  if(Number(b.actions||0)-Number(b.attackOnlyActions||0)<1)return {ok:false,reason:'Escort Wagon requires 1 general Action.'};
  const x=Number(p?.x),y=Number(p?.y),here=g.tiles?.[x+','+y];
  if(!Number.isInteger(x)||!Number.isInteger(y)||!here)return {ok:false,reason:'Your Hero must occupy a revealed Location.'};
  const wagons=(q.wagons||[]).filter(w=>!w.rescued&&!w.destroyed&&Number(w.supply)>0&&w.x===x&&w.y===y);
  if(!wagons.length)return {ok:false,reason:'Your Hero must share a Location with an active Wagon.'};
  const destinations=[];
  for(const [d,dx,dy,op] of [['N',0,-1,'S'],['E',1,0,'W'],['S',0,1,'N'],['W',-1,0,'E']]){
   const k=(x+dx)+','+(y+dy),tile=g.tiles[k],a=here.edges?.[d],z=tile?.edges?.[op];
   if(tile&&a&&z&&!a.blocked&&!z.blocked&&!a.fractured&&!z.fractured)destinations.push({key:k,x:x+dx,y:y+dy,name:tile.name||tile.id||k});
  }
  if(!destinations.length)return {ok:false,reason:'No connected revealed Location is available for the Wagon.'};
  return {ok:true,wagons,destinations};
 }
 function q002Victory(g){
  const wagons=g?.campaign?.q002?.wagons||[];
  return wagons.length===2&&new Set(wagons.map(w=>w.id)).size===2&&wagons.every(w=>w.rescued===true&&!w.destroyed&&w.x===0&&w.y===0&&Number(w.supply)>0)&&g.tiles?.['0,0']?.id==='L000'&&wagons.reduce((n,w)=>n+Number(w.supply),0)>=4;
 }
 function spendQ002Wagon(g,h,cmd={}){
  const a=q002WagonOptions(g,h);if(!a.ok)return {error:a.reason};
  const wagon=a.wagons.find(w=>String(w.id)===String(cmd.wagonId)),dest=a.destinations.find(d=>d.key===cmd.destination);
  if(!wagon||!dest)return {error:'Choose an active Wagon at your Location and a connected revealed destination.'};
  const b=body(g,h),from=wagon.x+','+wagon.y;b.actions=Number(b.actions)-1;
  wagon.x=dest.x;wagon.y=dest.y;
  if(dest.x===0&&dest.y===0&&g.tiles[dest.key].id==='L000')wagon.rescued=true;
  append(g,'Q002 OBJECTIVE: '+h+' spends 1 Action to escort Wagon '+wagon.id+' to '+dest.name+(wagon.rescued?' with '+wagon.supply+' Supply. Wagon rescued.':'.'));
  return {cost:1,wagonId:wagon.id,from,destination:dest.key,rescued:!!wagon.rescued,supply:wagon.supply,victory:q002Victory(g),patchChanged:true};
 }
 function preserveQ002Wagons(before,next){
  const a=before?.campaign,b=next?.campaign;
  if(a?.currentQuest!=='Q002'||b?.currentQuest!=='Q002'||String(a.instanceId32537||'')!==String(b.instanceId32537||'')||!Array.isArray(a.q002?.wagons))return;
  const reset=b.downtime===true&&b.lastQuestOutcome?.quest==='Q002'&&['Failed','Retreated'].includes(b.lastQuestOutcome?.outcome)&&Number(b.lastQuestOutcome?.day)===Number(a.day)&&((b.history||[]).length===(a.history||[]).length+1);
  if(reset&&a.questStatus?.Q002!=='Completed')return;
  b.q002??={};b.q002.wagons=copy(a.q002.wagons);
  // Keep a server-committed victory across old-browser compatibility patches.
  if(a.questStatus?.Q002==='Completed'&&Object.values(a.questRewardReceipts33622||{}).some(r=>r.quest==='Q002')){
   const dismiss=b.downtime===true&&b.afterQuestExploreDismissed32920?.Q002===true;
   b.questStatus??={};b.questStatus.Q002='Completed';
   for(const f of ['q002','q002RewardClaimed','history','lastQuestOutcome','day','downtime','afterQuestExplore32920','afterQuestExploreDismissed32920'])if(Object.prototype.hasOwnProperty.call(a,f))b[f]=copy(a[f]);
   if(dismiss&&a.afterQuestExplore32920?.active){b.afterQuestExplore32920.active=false;b.afterQuestExploreDismissed32920??={};b.afterQuestExploreDismissed32920.Q002=true;b.downtime=true;}
  }
 }
return {q002Active,q002WagonOptions,spendQ002Wagon,q002Victory,preserveQ002Wagons,q001ObjectiveEligibility,spendQ001Objective,preserveQ001Objectives,enemyPortraitId,claimQ001WorldPhase,validateQ001Round,preserveQ001WorldPhase,cardId,locationInPlay,reservedLocationIds,repairLocationPool,placementIssue,keyId,questId,locationId,body,pos,active,raider,awardRaiderKey,captureRaiders,reconcileDefeats,armoryEligibility,openArmory,markReveal,metadata,constrainKeyResources,preserve};
});
