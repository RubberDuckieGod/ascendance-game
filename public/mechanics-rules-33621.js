// Shared state transitions for the mechanics added after the 3.36.21 audit.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ascMechanicsRules33621=api})(globalThis,()=>{
'use strict';
const k=(x,y)=>`${x},${y}`;
const roundMetadata33623=new Set(['actionTypes','firstSpellName','firstSpellRound','effectHits','bastionRetaliation']);
const unsafeRoundKeys33623=new Set(['__proto__','constructor','prototype']);
const authoredRoundHeroes33623=new Set(['Aldric','Lyra','Elara','Vaelis','Rowan','Seraphine','Thorne','Cassian','Kael','Mira','Malachar','Garruk','Veyra','Mordren','Lucien','Asha']);
const state=g=>(g.mechanics33621??={heroes:{}});
const hero=(g,h)=>((state(g).heroes??={})[h]??={});
const body=(g,h)=>h==='Aldric'?g:h==='Lyra'?g.lyra:h==='Seraphine'?g.seraphine:g.heroRuntimeStates?.[h]||g.extraHeroes?.[h];
const pos=(g,h)=>h==='Aldric'?g.hero:body(g,h);
const tile=(g,h)=>{const p=pos(g,h);return p&&g.tiles?.[k(p.x,p.y)]};
const weaponIds33628=new Set(["EQ001","EQ002","EQ003","EQ004","EQ005","EQ006","EQ007","EQ008","EQ009","EQ010","EQ011","EQ012","EQ013","EQ014","EQ015","EQ016","EQ017","EQ018","EQ019","EQ020","EQ021","EQ022","EQ023","EQ024","EQ025","EQ026","EQ027","EQ028","EQ029","EQ030","EQ031","EQ032","EQ033","EQ034","EQ035","EQ036","EQ037","EQ038","EQ039","EQ040","EQ041","EQ042","EQ043","EQ044","EQ045","EQ046","EQ047","EQ048","EQ049","EQ050","EQ051","EQ052","EQ053","EQ054","EQ055","EQ056","EQ057","EQ058","EQ059","EQ060","EQ061","EQ062","EQ063","EQ064","EQ065","EQ066","EQ067","EQ068","EQ069","EQ070","EQ071","EQ072","EQ073","EQ074","EQ075","EQ076","EQ111","EQ112","EQ113","EQ114","EQ115","EQ116","EQ117","EQ118","EQ119","EQ120","EQ121","EQ122","EQ123","EQ124","EQ125","EQ126","EQ127","EQ128","EQ129","EQ130","EQ131","EQ132","EQ133","EQ134"]);
const equipped=(g,h,id)=>Object.values(g.equipped?.[h]||{}).flat().includes(id)&&!(weaponIds33628.has(id)&&(body(g,h)?.conditions||[]).some(c=>['Disarmed','SE019'].includes(typeof c==='string'?c:c?.name||c?.id)));
const owns=(g,h,id)=>(g.inventory?.[h]||[]).some(r=>r.id===id&&r.qty>0)||(g.partyQuestItems||[]).includes(id);
const consume=(g,h,id)=>{const rows=g.inventory?.[h]||[],i=rows.findIndex(r=>r.id===id&&r.qty>0);if(i<0){const q=(g.partyQuestItems||[]).indexOf(id);if(q<0)return false;g.partyQuestItems.splice(q,1);return true}if(--rows[i].qty===0)rows.splice(i,1);return true};
function consumableIndex(inventory,id){
 return inventory.findIndex(row=>{
  const qty=typeof row.qty==='string'?Number(row.qty):row.qty;
  return row.id===id&&(row.kind===undefined||row.kind==='loot')&&Number.isSafeInteger(qty)&&qty>0;
 });
}
function discardUsedLoot(g,inventory,index){
 const row=inventory[index];
 if(--row.qty===0)inventory.splice(index,1);
 (g.lootDiscard??=[]).push(row.id);
}
const healingRules33627=()=>typeof module==='object'&&module.exports?require('./healing-summons-rules-33627.js'):globalThis.ascHealingSummonsRules33627;
const ropeWorld1061=()=>typeof module==='object'&&module.exports?require('./enemy-world-v1074.js'):globalThis.ascEnemyWorld1074;
function ropeMoves1061(g,h,itemKey){
 const b=body(g,h),origin=pos(g,h),from=tile(g,h),H=healingRules33627(),W=ropeWorld1061();
 if(!H.alive(g,h)||g.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded||g.passedHeroes32521?.[h]||!from)return {error:'Use Rope & Grapnel during your own living Hero turn.'};
 if(H.hasPending(g,h))return {error:'Resolve the current movement or passive choice first.'};
 const movement=H.moveError(g,h)||(b.partyMoveBlocked1058?.round===g.round?'Your movement has ended for this turn.':null);
 if(movement)return {error:movement};
 const inventory=g.inventory?.[h]||[],index=inventory.findIndex(row=>row.id==='LT025'&&row.kind==='loot'&&row.key===itemKey&&Number.isSafeInteger(Number(row.qty))&&Number(row.qty)>0);
 if(index<0)return {error:'That Rope & Grapnel is no longer in your Inventory.'};
 const free=b.freeConsumable32526===true,available=Number(b.actions||0)-Number(b.attackOnlyActions||0),baseCost=free?0:1;
 if(available<baseCost)return {error:'Using Rope & Grapnel requires 1 general Action.'};
 const fromKey=k(origin.x,origin.y),moves=[];
 for(const edge of W.edges(g,fromKey)){
  const dest=g.tiles[edge.key];
  const [x,y]=edge.key.split(',').map(Number),dir=x>origin.x?'E':x<origin.x?'W':y>origin.y?'S':'N';
  const opposite={N:'S',E:'W',S:'N',W:'E'}[dir];
  if(edge.blocked||edge.fractured||from.edges?.[dir]?.open===false||dest.edges?.[opposite]?.open===false||
     dest.revealed===false||dest.unrevealed||dest.faceDown||dest.sealed||dest.gateLocked)continue;
  const blockedKeys=[`${fromKey}>${edge.key}`,`${edge.key}>${fromKey}`,`${fromKey}|${edge.key}`,`${edge.key}|${fromKey}`];
  if(blockedKeys.some(key=>g.blockedConnections?.[key]||g.campaign?.blockedConnections?.[key]))continue;
  const cost=W.moveCost(g,h,edge.key,{free:true});
  if(!cost.allowed)continue;
  const total=baseCost+Number(cost.penalties||0)+Number(cost.barricade||0)+Number(cost.arrows?.cost||0);
  if(total<=available)moves.push({tileKey:edge.key,name:dest.name||edge.key,cost:total,...(cost.arrows?{arrows:cost.arrows}:{})});
 }
 if(!moves.length)return {error:'No legal connected revealed Location for Rope & Grapnel.'};
 return {moves,fromKey,free,index};
}
function useRope1061(g,h,args){
 const check=ropeMoves1061(g,h,args.itemKey);if(check.error)return check;
 const chosen=check.moves.find(move=>move.tileKey===args.tileKey);
 if(!chosen)return {error:'Choose a legal connected revealed Location for Rope & Grapnel.'};
 const H=healingRules33627(),W=ropeWorld1061(),{fromKey,free,index}=check,b=body(g,h),to=chosen.tileKey,[x,y]=to.split(',').map(Number);
 b.actions-=chosen.cost;if(free)b.freeConsumable32526=false;
 discardUsedLoot(g,g.inventory[h],index);Object.assign(pos(g,h),{x,y});
 W.heroMoved(g,h,fromKey,{arrowsMove:chosen.arrows});
 H.entryPassives(g,[h],to,{}, {actor:h},h);
 const entryReceipt=H.makeEntryReceipt(g,h,to,{});
 const message=`${h} uses Rope & Grapnel to enter ${chosen.name} and discards it.`;
 (g.adventureLog??=[]).unshift(message);
 return {cost:chosen.cost,itemId:'LT025',message,entryReceipt,enemyEntries1074:[{hero:h,fromKey,toKey:to}]};
}
const encounter=g=>String((g.mechanics33621?.encounterSerial?`${g.campaign?.currentQuest}:${g.campaign?.day}:${g.mechanics33621.encounterSerial}`:null)||g.activeEncounter320?.token||`${g.campaign?.instanceId32537||''}:${g.campaign?.currentQuest}:${g.campaign?.day}:${g.campaign?.questAttempt||0}`);
const turn=(g,h)=>`${g.round}:${g.roomAuthority3300?.startSeqByHero?.[h]||g.heroAbilityRuntime3362?.counters?.['turn:'+h]||1}`;
function ownsAttackTurn(g,h){
 const actor=g.roomAuthority3300?.turnHero??g.activeHero;
 return g.phase==='Hero Phase'&&(!actor||actor===h);
}
function markAttack(g,h){
 if(ownsAttackTurn(g,h))hero(g,h).lastAttackTurn=turn(g,h);
}
function freeMoveAllowed(g,h){
 return !equipped(g,h,'EQ025')||(ownsAttackTurn(g,h)&&g.mechanics33621?.heroes?.[h]?.lastAttackTurn===turn(g,h));
}
function stunningBlow(g,h,target,damage,{random=Math.random,apply}={}){
 if(!(damage>0&&target?.hp>0)||!equipped(g,h,'EQ025'))return null;
 const ledger=hero(g,h),current=turn(g,h);
 if(ledger.staggerTurn===current)return null;
 ledger.staggerTurn=current;
 const roll=1+Math.floor(random()*6);
 if(roll<4)apply?.(target);
 return {roll,passed:roll>=4};
}
function scenarioUseKey(g,itemId){
 const campaign=g.campaign||{},epoch=g.partyResourceEpoch1058??g.questTransitionAuthority33626?.epoch??0;
 return itemId+':'+JSON.stringify([campaign.instanceId32537||'',campaign.currentQuest||'',epoch,campaign.questAttempt??'']);
}
const saintIconId='LT144',saintIconField='saintIconUse1061';
const saintIconScope=g=>scenarioUseKey(g,saintIconId);
function saintIconReceipt(g){return g&&g[saintIconField]?.scope===saintIconScope(g)?g[saintIconField]:null}
function saintIconUsed(g){
 if(!g?.campaign)return false;
 if(saintIconReceipt(g))return true;
 const c=g.campaign,quest=c.currentQuest,scale=c.playerScaling32761?.current;
 const instance=scale?.id===quest?(scale.instance??''):'';
 const days=c.afterQuestExplore32920?.active&&c.afterQuestExplore32920.quest===quest?[c.day,Number(c.day)-1]:[c.day];
 return days.some(day=>g.relicQuest3304?.saintUsed?.[`${c.activeEvent||''}|${quest||g.scenario||''}|${day||''}|${instance}`]===true)||
  g.relicUses321?.[`${quest||'Q'}:${saintIconId}`]===true;
}
function preserveSaintIcon(before,after,{freshAttempt=false}={}){
 if(!after)return;
 const quest=before?.campaign?.currentQuest;
 if(!freshAttempt&&quest&&quest===after.campaign?.currentQuest&&saintIconUsed(before)){
  after[saintIconField]={...JSON.parse(JSON.stringify(saintIconReceipt(before)||{})),scope:saintIconScope(after)};
 }else delete after[saintIconField];
 if(after.relicQuest3304)delete after.relicQuest3304.saintUsed;
 for(const key of Object.keys(after.relicUses321||{}))if(key.endsWith(':LT144'))delete after.relicUses321[key];
}
const relicStatus=()=>typeof module==='object'&&module.exports?require('./status-rules-33627.js'):globalThis.ascStatusRules33627;
function saintIconOptions(g,h,itemKey,{turnHero}={}){
 const H=healingRules33627(),S=relicStatus(),owner=turnHero??(g?.roomAuthority3300?g.roomAuthority3300.turnHero:g?.activeHero);
 const site=g&&tile(g,h),origin=g&&pos(g,h);
 if(!g||!H.alive(g,h)||owner!==h||g.phase!=='Hero Phase'||!g.campaign?.currentQuest||g.campaign.downtime||g.campaign.campaignEnded||
    g.passedHeroes32521?.[h]||!site||site.revealed===false||site.unrevealed||site.faceDown)return {error:'Use Saint’s Icon during your own living Hero turn.'};
 const blocked=S.actionError(body(g,h));if(blocked)return {error:blocked};
 if(H.hasPending(g,h))return {error:'Resolve the current effect before using Saint’s Icon.'};
 if(itemKey!==`loot:${saintIconId}`||!(g.inventory?.[h]||[]).some(row=>row.key===itemKey&&row.kind==='loot'&&row.id===saintIconId&&
    Number.isSafeInteger(Number(row.qty))&&Number(row.qty)>0))return {error:'Saint’s Icon must be in your Inventory.'};
 if(saintIconUsed(g))return {error:'Saint’s Icon has already been used this Scenario.',used:true};
 const targets=g.partyHeroes.flatMap(hero=>{
  if(!H.alive(g,hero))return [];
  const position=pos(g,hero);
  if(position?.x!==origin.x||position?.y!==origin.y)return [];
  const conditions=[...new Set(S.conditions(body(g,hero)).map(S.name).filter(S.isHarmful))];
  return conditions.length?[{hero,conditions}]:[];
 });
 return targets.length?{targets}:{error:'No living Hero here has a negative Condition.'};
}
function useSaintIcon(g,h,{itemKey,targetHero,turnHero,commandId}={}){
 const quote=saintIconOptions(g,h,itemKey,{turnHero});if(quote.error)return quote;
 const target=quote.targets.find(row=>row.hero===targetHero);
 if(!target)return {error:'Choose one living Hero here with a negative Condition.'};
 for(const condition of target.conditions)relicStatus().remove(body(g,target.hero),condition);
 const result={itemId:saintIconId,hero:target.hero,removed:target.conditions,cost:0,patchChanged:true,
  message:`Saint’s Icon removes ${target.conditions.join(', ')} from ${target.hero}.`};
 g[saintIconField]={scope:saintIconScope(g),actor:h,target:target.hero,commandId:commandId??null,result};
 const log=g.adventureLog??=[];log.unshift(result.message);log.length=Math.min(log.length,250);
 return result;
}
const worldTreeHeartId='LT152',worldTreeHeartField='worldTreeHeartUse1061';
const worldTreeHeartScope=g=>scenarioUseKey(g,worldTreeHeartId);
function worldTreeHeartReceipt(g){
 return g&&g[worldTreeHeartField]?.scope===worldTreeHeartScope(g)?g[worldTreeHeartField]:null;
}
function worldTreeHeartUsed(g){
 const quest=g?.campaign?.currentQuest;
 return !!quest&&(!!worldTreeHeartReceipt(g)||g.relicUses321?.[`${quest}:LT152`]===true);
}
function preserveWorldTreeHeart(before,after,{freshAttempt=false}={}){
 if(!after)return;
 const quest=before?.campaign?.currentQuest;
 if(!freshAttempt&&quest&&quest===after.campaign?.currentQuest&&worldTreeHeartUsed(before)){
  after[worldTreeHeartField]={...JSON.parse(JSON.stringify(worldTreeHeartReceipt(before)||{})),scope:worldTreeHeartScope(after)};
 }else delete after[worldTreeHeartField];
 for(const key of Object.keys(after.relicUses321||{}))if(key.endsWith(':LT152'))delete after.relicUses321[key];
}
function worldTreeHeartOptions(g,h,itemKey,{turnHero}={}){
 const H=healingRules33627(),S=relicStatus(),owner=turnHero??(g?.roomAuthority3300?g.roomAuthority3300.turnHero:g?.activeHero);
 if(!g||!H.alive(g,h)||owner!==h||g.phase!=='Hero Phase'||!g.campaign?.currentQuest||g.campaign.downtime||
    g.campaign.campaignEnded||g.passedHeroes32521?.[h]||!tile(g,h))
  return {error:'Use the Heart of the World Tree during your own living Hero turn.'};
 const blocked=S.actionError(body(g,h));if(blocked)return {error:blocked};
 if(H.hasPending(g,h))return {error:'Resolve the current effect before using the Heart of the World Tree.'};
 if(itemKey!==`loot:${worldTreeHeartId}`||!(g.inventory?.[h]||[]).some(row=>row.id===worldTreeHeartId&&row.kind==='loot'&&
    row.key===itemKey&&Number.isSafeInteger(Number(row.qty))&&Number(row.qty)>0))
  return {error:'The Heart of the World Tree must be in your Inventory.'};
 if(worldTreeHeartUsed(g))return {error:'The Heart of the World Tree has already been used this Scenario.',used:true};
 const targets=g.partyHeroes.flatMap(hero=>{
  const target=body(g,hero),location=tile(g,hero),fate=g.campaign.heroFates?.[hero]?.status;
  if(!target||!location||location.revealed===false||location.unrevealed||location.faceDown||target.lost||target.removed||
     !H.alive(g,hero)&&!(fate==='Downed'&&Number(target.hp)===0))return [];
  return [{hero,conditions:H.cleansingSmokeConditions(g,hero)}];
 });
 return targets.some(target=>target.hero===h)?{targets}:{error:'Use the Heart from a revealed Location.'};
}
function useWorldTreeHeart(g,h,{itemKey,cleanses,turnHero,commandId}={}){
 const quote=worldTreeHeartOptions(g,h,itemKey,{turnHero});if(quote.error)return quote;
 const required=quote.targets.filter(row=>row.conditions.length>0);
 if(!cleanses||typeof cleanses!=='object'||Array.isArray(cleanses)||Object.keys(cleanses).length!==required.length||
    required.some(row=>!Object.hasOwn(cleanses,row.hero)||!row.conditions.includes(cleanses[row.hero])))
  return {error:'Choose one currently removable harmful Condition for each eligible Hero.'};
 const H=healingRules33627(),S=relicStatus(),removed={};
 const healed=Object.fromEntries(quote.targets.map(({hero})=>[hero,H.heal(g,hero,3,{actor:h},h)]));
 for(const {hero} of required){
  const condition=cleanses[hero],recipient=body(g,hero);
  if(!S.has(recipient,condition)||S.remove(recipient,condition))removed[hero]=condition;
 }
 const details=quote.targets.flatMap(({hero})=>{
  const outcomes=[healed[hero]>0?`recovers ${healed[hero]} Health`:'',removed[hero]?`removes ${removed[hero]}`:''].filter(Boolean);
  return outcomes.length?[`${hero} ${outcomes.join(' and ')}`]:[];
 });
 const result={itemId:worldTreeHeartId,healed,removed,cost:0,patchChanged:true,
  message:`Heart of the World Tree — ${details.length?details.join('. '):'no Health or Conditions changed'}.`};
 g[worldTreeHeartField]={scope:worldTreeHeartScope(g),actor:h,commandId:commandId??null,cleanses:{...cleanses},result};
 const log=g.adventureLog??=[];
 log.unshift(result.message);
 log.length=Math.min(log.length,250);
 return result;
}
function orbScenarioKey(g){return scenarioUseKey(g,'LT150')}
const worldrootId='LT148';
const worldrootField='worldrootSeedUse1061';
const legacyWorldrootKey=g=>`${g.campaign?.currentQuest||'Q'}:${worldrootId}`;
function worldrootUsed(g){
 return g[worldrootField]===scenarioUseKey(g,worldrootId)||g.relicUses321?.[legacyWorldrootKey(g)]===true;
}
function preserveWorldrootSeed(before,after,{freshAttempt=false}={}){
 const same=!freshAttempt&&scenarioUseKey(before,worldrootId)===scenarioUseKey(after,worldrootId);
 if(same&&worldrootUsed(before))after[worldrootField]=scenarioUseKey(after,worldrootId);
 else delete after[worldrootField];
 if(after.relicUses321&&Object.hasOwn(after.relicUses321,legacyWorldrootKey(after)))delete after.relicUses321[legacyWorldrootKey(after)];
}
function useWorldrootSeed(g,h,{itemKey,turnHero}={}){
 const H=healingRules33627(),S=typeof module==='object'&&module.exports?require('./status-rules-33627.js'):globalThis.ascStatusRules33627;
 const owner=turnHero??(g.roomAuthority3300?g.roomAuthority3300.turnHero:g.activeHero);
 const site=tile(g,h),origin=pos(g,h);
 if(!H.alive(g,h)||owner!==h||g.phase!=='Hero Phase'||!g.campaign?.currentQuest||g.campaign.downtime||g.campaign.campaignEnded||
    g.passedHeroes32521?.[h]||!site||site.revealed===false||site.unrevealed||site.faceDown){
  return {error:'Use Worldroot Seed during your own living Hero turn.'};
 }
 const blocked=S.actionError(body(g,h));if(blocked)return {error:blocked};
 if(H.hasPending(g,h))return {error:'Resolve the current effect before using Worldroot Seed.'};
 if(!(g.inventory?.[h]||[]).some(row=>row.kind==='loot'&&row.id===worldrootId&&row.key===itemKey&&Number.isSafeInteger(Number(row.qty))&&Number(row.qty)>0))
  return {error:'Worldroot Seed must be in your Inventory.'};
 if(worldrootUsed(g))return {error:'Worldroot Seed has already been used this Scenario.'};
 const targets=(g.partyHeroes||[]).filter(ally=>{
  const target=body(g,ally),position=pos(g,ally),fate=g.campaign?.heroFates?.[ally]?.status;
  return target&&position?.x===origin.x&&position.y===origin.y&&!target.lost&&!target.removed&&
   !['Dead','Lost','Removed'].includes(fate)&&(H.alive(g,ally)||Number(target.hp)===0&&fate==='Downed');
 });
 const healed=Object.fromEntries(targets.map(target=>[target,H.heal(g,target,2,{actor:h},h)]));
 g[worldrootField]=scenarioUseKey(g,worldrootId);
 const detail=Object.entries(healed).filter(([,amount])=>amount>0).map(([target,amount])=>`${target} +${amount} Health`);
 const message=`Worldroot Seed: ${detail.length?detail.join(', '):'no Health recovered'}.`;
 (g.adventureLog??=[]).unshift(message);
 return {itemId:worldrootId,healed,cost:0,patchChanged:true,message};
}
function orbAvailable(g,h){
 const campaign=g.campaign||{},turns=g.extraTurns33621,used=turns?.used||{};
 if(!campaign.currentQuest||campaign.downtime||campaign.campaignEnded||g.passedHeroes32521?.[h]||
    turns?.active?.[h]||used[orbScenarioKey(g)]||!(g.inventory?.[h]||[]).some(row=>row.id==='LT150'&&row.qty>0))return false;
 // Older saves keyed the use by Hero and Campaign Day. Victory Exploration can
 // advance the Day before the party leaves the same Scenario.
 const victory=campaign.afterQuestExplore32920;
 const days=victory?.active&&victory.quest===campaign.currentQuest?[campaign.day,Number(campaign.day)-1]:[campaign.day];
 const legacy=days.map(day=>`:LT150:${campaign.instanceId32537||''}:${campaign.currentQuest}:${day}`);
 return !Object.keys(used).some(key=>used[key]&&legacy.some(suffix=>key.endsWith(suffix)));
}
function carryExtraTurnUses(g){
 return Object.fromEntries(Object.entries(g.extraTurns33621?.used||{}).filter(([key])=>!key.includes(':LT150:')));
}
function neighbors(g,p){return Object.entries(g.tiles||{}).filter(([key,t])=>{const [x,y]=key.split(',').map(Number),dx=x-p.x,dy=y-p.y;if(Math.abs(dx)+Math.abs(dy)!==1)return false;const d=dx===1?'E':dx===-1?'W':dy===1?'S':'N',op={N:'S',S:'N',E:'W',W:'E'};return g.tiles[k(p.x,p.y)]?.edges?.[d]&&t.edges?.[op[d]]}).map(([key,t])=>({key,t}))}
function nearFeature(g,t){const entry=Object.entries(g.tiles||{}).find(([,v])=>v===t);if(!entry)return false;const [x,y]=entry[0].split(',').map(Number);return [t,...neighbors(g,{x,y}).map(q=>q.t)].some(z=>(z.structures||[]).length||(z.terrainFeatures||[]).length||/structure|obstacle|forest|woods|ruins?|fortress|mountain|rock/i.test([z.type,z.terrain,...(z.traits||[])].join(' ')))}
function restriction(t){if(!t||t.lockpickBypassed33621)return null;const r=(t.restrictions||[]).find(x=>/^(locked|simple trap)$/i.test(x.type));if(r)return r;if(t.locked||t.simpleTrap||/\blocked\b|\bsimple trap\b/i.test([t.special,t.ongoing].join(' ')))return {type:t.locked?'Locked':'Simple Trap',action:t.interaction?'interact':'search',cost:1};return null}
function cooldowns(g,h){const out=[];for(const [name,until]of Object.entries(hero(g,h).cooldowns||{}))if(until>g.round)out.push({key:name,kind:'generic',name});for(const [name,round]of Object.entries(g.heroAbilityRuntime3362?.round||{}))if(name.startsWith(h+'::')&&round===g.round)out.push({key:name,kind:'round',name:name.slice(h.length+2)});for(const [name,round]of Object.entries(g.campaign?.levelRuntime3360?.hero?.[h]?.round||{}))if(!roundMetadata33623.has(name)&&Number.isInteger(round)&&round===g.round)out.push({key:name,kind:'level',name});return out}

/* v10.59 / System 028 — one card-independent command per Round. */
function boneCommandScope(g){return JSON.stringify([String(g.campaign?.instanceId32537||''),String(g.campaign?.currentQuest||''),Number(g.partyResourceEpoch1058??g.questTransitionAuthority33626?.epoch??0),String(g.campaign?.questAttempt??'')])}
function boneCommandStamp(g){return g?.mechanics33621?.heroes?.Mordren?.commandBone1059}
function preserveBoneCommand(before,next,freshAttempt=false){
 if(!next)return;
 const mark=boneCommandStamp(before);
 if(!freshAttempt&&before&&boneCommandScope(before)===boneCommandScope(next)&&mark?.scope===boneCommandScope(before)){
  next.mechanics33621??={};next.mechanics33621.heroes??={};(next.mechanics33621.heroes.Mordren??={}).commandBone1059=JSON.parse(JSON.stringify(mark));
 }else if(next.mechanics33621?.heroes?.Mordren)delete next.mechanics33621.heroes.Mordren.commandBone1059;
}
const battlefield1071=()=>typeof module==='object'&&module.exports?require('./battlefield-support-v1071.js'):globalThis.ascBattlefieldSupport1071;
const boneStatuses1059=()=>typeof module==='object'&&module.exports?require('./status-rules-33627.js'):globalThis.ascStatusRules33627;
function boneCommandError(g,h,opts={}){
 if(!g||h!=='Mordren'||!g.partyHeroes?.includes(h))return 'Only Mordren may command a Bone Servant.';
 const b=body(g,h),status=boneStatuses1059();
 if(!b||!(Number(b.hp)>0))return 'A living Mordren is required.';
 if(!status)return 'Status rules are unavailable.';
 if(g.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded||(opts.turnHero??g.activeHero)!==h||g.passedHeroes32521?.[h]||g.autoRoundResolving3259)return 'Use this during Mordren’s own active Hero turn.';
 const error=status.actionError(b);if(error)return error;
 const pending=typeof module==='object'&&module.exports?require('./healing-summons-rules-33627.js'):globalThis.ascHealingSummonsRules33627;
 if(pending?.hasPending(g,h)||opts.pending||g.mechanics33621?.heroes?.[h]?.rapidPendingId)return 'Resolve the pending effect before commanding a Servant.';
 if(!Number.isSafeInteger(Number(g.round))||Number(g.round)<1)return 'The current Round is unavailable.';
 const mark=boneCommandStamp(g);
 if(mark?.scope===boneCommandScope(g)&&mark.round===Number(g.round))return 'Command Bone Servant has already been used this Round.';
 if(Number(b.actions||0)-Number(b.attackOnlyActions||0)<1)return 'Command Bone Servant requires 1 general Action.';
 return null;
}
function boneRange1059(g,h,open=()=>true){
 const p=pos(g,h),origin=p&&k(p.x,p.y),seen=new Map();if(!origin||!g.tiles?.[origin])return seen;
 seen.set(origin,0);const queue=[origin];
 for(let i=0;i<queue.length;i++){const from=queue[i],depth=seen.get(from);if(depth>=2)continue;
  const [x,y]=from.split(',').map(Number);
  for(const n of neighbors(g,{x,y}))if(!seen.has(n.key)&&open(from,n.key)){seen.set(n.key,depth+1);queue.push(n.key)}
 }return seen;
}
function graveRecallOptions(g){
 const world=typeof module==='object'&&module.exports?require('./enemy-world-v1074.js'):globalThis.ascEnemyWorld1074;
 const options=boneRange1059(g,'Mordren',(from,to)=>world.openRevealedConnection(g,from,to));
 return battlefield1071().pieces(g).filter(piece=>Number(piece.hp)>0&&Number(options.get(piece.locationKey))>0&&
  Number(g.asc329?.bone?.[piece.locationKey])>0);
}
function boneCardPayment(g,h,args,id,name){
 const unit=body(g,h),position=pos(g,h);
 if(h!=='Mordren'||!g?.partyHeroes?.includes(h)||!unit||Number(unit.hp)<=0||!position||g.phase!=='Hero Phase'||
    g.campaign?.downtime||g.campaign?.campaignEnded||(args.turnHero??g.activeHero)!==h||g.passedHeroes32521?.[h]||args.pending)
  return {error:`Play ${name} during Mordren’s active turn without another unresolved effect.`};
 const blocked=boneStatuses1059().actionError(unit);if(blocked)return {error:blocked};
 const matches=(unit.hand||[]).filter(card=>card.uid===args.cardUid);
 const card=matches.length===1&&matches[0];
 if(!args.cardUid||!card||card.id!==id||card.speed!=='Action'||Number(card.cost)!==1)
  return {error:`Choose the ${name} card in Mordren’s hand.`};
 if(Number(unit.actions||0)-Number(unit.attackOnlyActions||0)<1)return {error:`${name} needs 1 general Action.`};
 return {unit,card,locationKey:k(position.x,position.y)};
}
function finishBoneCard({unit,card},resolve){
 unit.actions--;unit.difficultPrepared=false;
 unit.hand.splice(unit.hand.indexOf(card),1);
 const result=resolve?.();
 (unit.discard??=[]).push(card);
 return result;
}
function playRaiseBoneServant(g,h,args={}){
 const payment=boneCardPayment(g,h,args,'H014-009','Raise Bone Servant');
 if(payment.error)return payment;
 const {locationKey}=payment,location=g.tiles?.[locationKey],battlefield=battlefield1071();
 if(!location||location.faceDown||location.unrevealed||location.revealed===false)
  return {error:'Mordren must be in a revealed Location to place a Bone Servant.'};
 const maximum=battlefield.maxBones(g),count=Object.hasOwn(g.asc329||{},'bone')?battlefield.total(g):
  battlefield.pieces(g).filter(piece=>g.tiles[piece.locationKey]&&(piece.hp==null||Number(piece.hp)>0)).length;
 if(count>=maximum)return {error:`Mordren is already at his Bone Servant maximum (${maximum}).`};
 battlefield.reconcile(g);
 const existingIds=new Set(battlefield.pieces(g).map(piece=>piece.id));
 if(!battlefield.place(g,locationKey,maximum))return {error:'A Bone Servant could not be placed in Mordren’s Location.'};
 const placed=battlefield.pieces(g).find(piece=>!existingIds.has(piece.id));
 finishBoneCard(payment);
 (g.adventureLog??=[]).unshift(`Raise Bone Servant: Mordren places one Bone Servant at ${location.name||locationKey}.`);
 return {cardId:payment.card.id,cost:1,pieceId:placed.id,locationKey};
}
const deathPatienceField='deathsPatience1061';
function deathPatienceActivation(g,turnHero){
 if(!g)return null;
 const unit=body(g,'Mordren');
 if((turnHero===undefined?g.activeHero:turnHero)!=='Mordren'||!unit||!(Number(unit.hp)>0)||
    g.phase!=='Hero Phase'||g.passedHeroes32521?.Mordren||g.campaign?.downtime||g.campaign?.campaignEnded)return null;
 const status=unit.statusActivation33627;
 const token=status?.start||boneStatuses1059().activationToken(g,'Mordren');
 return status?.end===token?null:token;
}
function deathPatienceReceipt(g,turnHero){
 const receipt=g?.[deathPatienceField],legacy=body(g||{},'Mordren');
 if(!receipt&&legacy?.deathPatience!==true)return null;
 const token=deathPatienceActivation(g,turnHero);
 if(!token)return null;
 const scope=boneCommandScope(g);
 if(receipt)return receipt.token===token&&receipt.scope===scope?receipt:null;
 const card=legacy.discard?.find(copy=>copy.id==='H014-016'&&copy.uid);
 return card&&legacy.statusActivation33627?.start?{token,scope,cardUid:card.uid}:null;
}
const activeDeathPatience=(g,turnHero)=>!!deathPatienceReceipt(g,turnHero);
function playDeathPatience(g,h,args={}){
 const payment=boneCardPayment(g,h,args,'H014-016','Death’s Patience');
 if(payment.error)return payment;
 const token=deathPatienceActivation(g,args.turnHero);
 if(!token||activeDeathPatience(g,args.turnHero))return {error:'Death’s Patience can be prepared once during Mordren’s active turn.'};
 finishBoneCard(payment);
 g[deathPatienceField]={token,scope:boneCommandScope(g),cardUid:payment.card.uid};
 delete payment.unit.deathPatience;
 (g.adventureLog??=[]).unshift('Death’s Patience: Raise a Bone Servant where the first Enemy is defeated within 2 connections this turn, up to Mordren’s maximum.');
 return {cardId:payment.card.id,cost:1};
}
function expireDeathPatience(g,hero){
 if(hero!=='Mordren')return;
 delete g[deathPatienceField];
 const unit=body(g,hero);if(unit)delete unit.deathPatience;
}
function preserveDeathPatience(prior,next,{freshAttempt=false,turnHero}={}){
 const receipt=!freshAttempt&&deathPatienceReceipt(prior,turnHero);
 expireDeathPatience(next,'Mordren');
 if(receipt&&deathPatienceActivation(next,turnHero)===receipt.token&&boneCommandScope(next)===receipt.scope)
  next[deathPatienceField]={...receipt};
}
function resolveDeathPatience(g,locationKey,turnHero){
 if(!activeDeathPatience(g,turnHero))return null;
 const world=typeof module==='object'&&module.exports?require('./enemy-world-v1074.js'):globalThis.ascEnemyWorld1074;
 const within=boneRange1059(g,'Mordren',(from,to)=>world.openRevealedConnection(g,from,to));
 if(!within.has(locationKey))return null;
 expireDeathPatience(g,'Mordren');
 const placed=battlefield1071().place(g,locationKey);
 if(placed)(g.adventureLog??=[]).unshift(`Death’s Patience: Bone Servant placed at ${g.tiles[locationKey].name||locationKey}.`);
 return {locationKey,placed};
}
function resolveDeathPatienceDefeats(g,hits,turnHero){
 for(const hit of hits){
  if(!(hit.hpBefore>0&&hit.hpAfter===0))continue;
  const summoned=resolveDeathPatience(g,hit.tileAfter,turnHero);
  if(summoned)return summoned;
 }
 return null;
}
function playGraveRecall(g,h,args={}){
 const payment=boneCardPayment(g,h,args,'H014-014','Grave Recall');
 if(payment.error)return payment;
 const servant=graveRecallOptions(g).find(piece=>piece.id===args.pieceId);
 if(!servant)return {error:'Choose a Bone Servant within 2 legal connections to recall.'};
 const from=servant.locationKey,to=payment.locationKey;
 if(!battlefield1071().move(g,from,to,servant.id))return {error:'That Bone Servant is no longer available.'};
 finishBoneCard(payment);
 (g.adventureLog??=[]).unshift(`Grave Recall: Mordren recalls one Bone Servant to ${g.tiles[to].name||to}.`);
 return {cardId:payment.card.id,cost:1,pieceId:servant.id,from,to};
}
function harvestEssenceOptions(g){
 return battlefield1071().pieces(g).filter(piece=>{
  const location=g.tiles?.[piece.locationKey];
  return Number(piece.hp)>0&&Number(g.asc329?.bone?.[piece.locationKey])>0&&!g.boneRetired1071?.includes(piece.id)&&location&&
   location.revealed!==false&&!location.unrevealed&&!location.faceDown;
 });
}
const sacrificialPowerField='sacrificialPower1061';
function sacrificialPowerReceipt(g,turnHero){
 const stored=g?.[sacrificialPowerField],token=deathPatienceActivation(g,turnHero);
 return token&&stored?.token===token&&stored.scope===boneCommandScope(g)?stored:null;
}
function sacrificialPower(g,h){
 return h==='Mordren'?sacrificialPowerReceipt(g,g?.roomAuthority3300?.turnHero):null;
}
function expireSacrificialPower(g,h){if(g&&h==='Mordren')delete g[sacrificialPowerField]}
function consumeSacrificialPower(g,h,cardUid){
 const prepared=sacrificialPower(g,h);
 if(!prepared||cardUid!==prepared.cardUid)return false;
 expireSacrificialPower(g,h);
 return true;
}
function sacrificialAttackDamage(g,actor,attack,amount,quote){
 const prepared=sacrificialPower(g,actor),withoutBonus=quote?.withoutBonus,minimum=quote?.minimum;
 if(!prepared||attack?.attackerId!==actor||attack.attackerKind!=='hero'||attack.isAttack!==true||
    attack.equipmentRider1061||!Number.isSafeInteger(withoutBonus)||![0,1].includes(minimum)||
    amount!==Math.max(minimum,withoutBonus))return null;
 const value=withoutBonus+4;
 return {cardUid:prepared.cardUid,withoutBonus,minimum,damage:Math.max(1,value)};
}
function preserveSacrificialPower(prior,next,{freshAttempt=false}={}){
 const prepared=!freshAttempt&&sacrificialPowerReceipt(prior,'Mordren');
 expireSacrificialPower(next,'Mordren');
 if(prepared&&prepared.scope===boneCommandScope(next)&&
    deathPatienceActivation(next,'Mordren')===prepared.token)
  next[sacrificialPowerField]={...prepared};
}
function playSacrificialPower(g,h,args={}){
 const payment=boneCardPayment(g,h,args,'H014-011','Sacrificial Power');
 if(payment.error)return payment;
 const token=deathPatienceActivation(g,args.turnHero);
 if(!token)return {error:'Sacrificial Power requires Mordren’s current turn.'};
 const servants=harvestEssenceOptions(g).filter(piece=>piece.id===args.pieceId);
 const chosen=servants.length===1&&servants[0];
 if(!chosen||!battlefield1071().remove(g,chosen.locationKey,chosen.id))return {error:'Choose a living Bone Servant to remove for Sacrificial Power.'};
 finishBoneCard(payment);
 // Multiple copies of one named effect do not stack. A fresh paid copy
 // prepares the same printed bonus on the next Attack.
 g[sacrificialPowerField]={token,scope:boneCommandScope(g),cardUid:payment.card.uid};
 (g.adventureLog??=[]).unshift('Sacrificial Power: Mordren’s next Attack this turn gains +4 Attack.');
 return {cardId:payment.card.id,cost:1,pieceId:chosen.id,locationKey:chosen.locationKey,attackBonus:4};
}
function playHarvestEssence(g,h,args={}){
 const payment=boneCardPayment(g,h,args,'H014-015','Harvest Essence');
 if(payment.error)return payment;
 const servant=harvestEssenceOptions(g).find(piece=>piece.id===args.pieceId);
 if(!servant)return {error:'Choose a living Bone Servant to remove for Harvest Essence.'};
 const healing=typeof module==='object'&&module.exports?require('./healing-summons-rules-33627.js'):globalThis.ascHealingSummonsRules33627;
 const {locationKey,id}=servant;
 if(!battlefield1071().remove(g,locationKey,id))return {error:'That Bone Servant is no longer available.'};
 const context={actor:h,random:args.random};
 const effect=finishBoneCard(payment,()=>({drawn:healing.draw(g,h,2,context),healed:healing.heal(g,h,1,context,h)}));
 (g.adventureLog??=[]).unshift(`Harvest Essence — Mordren removes a Bone Servant at ${g.tiles[locationKey].name||locationKey}, draws ${effect.drawn} and recovers ${effect.healed} Health.`);
 return {cardId:payment.card.id,cost:1,pieceId:id,locationKey,...effect};
}
function visibleEnemiesWithinTwoConnections(g,h){
 const world=typeof module==='object'&&module.exports?require('./enemy-world-v1074.js'):globalThis.ascEnemyWorld1074;
 const unit=pos(g,h),origin=unit&&g.tiles?.[k(unit.x,unit.y)];
 if(!origin||origin.revealed===false||origin.unrevealed||origin.faceDown)return [];
 const range=boneRange1059(g,h,(from,to)=>world.openRevealedConnection(g,from,to));
 return [...range].flatMap(([locationKey,distance])=>(g.tiles[locationKey].enemies||[])
  .filter(enemy=>Number(enemy.hp)>0&&!world.S.isConcealed(enemy))
  .map(enemy=>({enemy,locationKey,distance})));
}
function graspingDeadTargets(g){return visibleEnemiesWithinTwoConnections(g,'Mordren')}
const mordrenSingleSpells1061=Object.freeze({
 'H014-003':Object.freeze({name:'Deathly Touch',cost:1,range:0,attackBonus:3}),
 'H014-008':Object.freeze({name:'Life Drain',cost:2,range:2,attackBonus:2})
});
function mordrenSpell1061(id){return Object.hasOwn(mordrenSingleSpells1061,id)?mordrenSingleSpells1061[id]:null}
function mordrenSpellTargets1061(g,id){
 const rule=mordrenSpell1061(id);
 return rule?graspingDeadTargets(g).filter(({distance})=>distance<=rule.range):[];
}
function playGraspingDead(g,h,args={}){
 const payment=boneCardPayment(g,h,args,'H014-017','Grasping Dead');
 if(payment.error)return payment;
 if(args.requireRoomId&&(typeof args.enemyId!=='string'||!args.enemyId))
  return {error:'Choose a visible Enemy within 2 legal connections.'};
 const targets=graspingDeadTargets(g).filter(({enemy})=>args.requireRoomId?
  enemy.roomEnemyId3301===args.enemyId:enemy===args.localEnemy);
 if(targets.length!==1)return {error:'Choose a visible Enemy within 2 legal connections.'};
 const world=typeof module==='object'&&module.exports?require('./enemy-world-v1074.js'):globalThis.ascEnemyWorld1074;
 const {enemy,locationKey,distance}=targets[0];
 const applied=finishBoneCard(payment,()=>world.applyRooted1061(g,enemy,payment.card.id,{
  nextActivation:true,random:args.random,
 }));
 (g.adventureLog??=[]).unshift(applied.applied?
  `Grasping Dead — ${enemy.name||'Enemy'} gains Rooted until the end of its next activation.`:
  `Grasping Dead — ${enemy.name||'Enemy'} is protected from Rooted.`);
 return {cardId:payment.card.id,cost:1,enemyId:enemy.roomEnemyId3301||null,locationKey,distance,
  ...applied,enemyChanged1074:true};
}
function servantAssaultOptions(g){
 const position=pos(g,'Mordren'),locationKey=position&&k(position.x,position.y);
 const location=g.tiles?.[locationKey],statuses=boneStatuses1059();
 if(!location||location.faceDown||location.unrevealed||location.revealed===false)return {servants:[],enemies:[]};
 const servants=battlefield1071().pieces(g).filter(piece=>piece.locationKey===locationKey&&Number(piece.hp)>0&&
  Number(g.asc329?.bone?.[locationKey])>0);
 const enemies=(location.enemies||[]).filter(enemy=>Number(enemy.hp)>0&&!statuses.isConcealed(enemy));
 return {servants,enemies};
}
function activeBoneDamage1059(g,base){
 const army=Number(g.heroAbilityRuntime3362?.buffs?.['Mordren::Army of the Grave']||0);
 return base+Number(army>0&&army>=Number(g.round)&&Number(g.levels?.Mordren||1)>=6);
}
function playServantAssault(g,h,args={}){
 const payment=boneCardPayment(g,h,args,'H014-005','Servant Assault');
 if(payment.error)return payment;
 const {servants,enemies}=servantAssaultOptions(g);
 const chosen=servants.find(piece=>piece.id===args.pieceId);
 if(!chosen)return {error:'Choose a living Bone Servant in Mordren’s Location.'};
 if(args.requireRoomId&&(typeof args.enemyId!=='string'||!args.enemyId))
  return {error:'Choose a visible Enemy in the selected Bone Servant’s Location.'};
 const enemy=enemies.find(target=>args.requireRoomId?target.roomEnemyId3301===args.enemyId:
  args.localEnemy===target||target.roomEnemyId3301&&target.roomEnemyId3301===args.enemyId);
 if(!enemy)return {error:'Choose a visible Enemy in the selected Bone Servant’s Location.'};
 const location=g.tiles[payment.locationKey],hpBefore=Number(enemy.hp),statuses=boneStatuses1059();
 const damage=statuses.damage(enemy,activeBoneDamage1059(g,2),
  {attackerKind:'summon',isAttack:false,weaponAttack:false,damageType:'Physical',eventId:args.commandId});
 const killed=Number(enemy.hp)===0;
 if(killed){
  const raised=boneDefeat1059(g,enemy,payment.locationKey,args.turnHero??h);
  location.enemies=location.enemies.filter(row=>row!==enemy);
  if(raised)battlefield1071().reconcile(g);
 }
 finishBoneCard(payment);
 (g.adventureLog??=[]).unshift(`Servant Assault: ${enemy.name||'Enemy'} suffers ${damage} damage.`);
 return {cardId:payment.card.id,cost:1,pieceId:chosen.id,from:payment.locationKey,enemyId:enemy.roomEnemyId3301||null,
  hpBefore,hpAfter:Number(enemy.hp),damage,killed,enemyChanged1074:true};
}
function boneCommandOptions(g,h,opts={}){
 const error=boneCommandError(g,h,opts);if(error)return {error,locations:[]};
 const range=boneRange1059(g,h),locations=[];
 for(const [from,n]of Object.entries(g.asc329?.bone||{})){
  if(!Number.isSafeInteger(Number(n))||Number(n)<1||!range.has(from)||!g.tiles[from])continue;
  const t=g.tiles[from],[x,y]=from.split(',').map(Number);
  const moves=neighbors(g,{x,y}).map(q=>({key:q.key,name:q.t.name||q.key}));
  const targets=(t.enemies||[]).flatMap((en,i)=>Number(en.hp)>0&&(!opts.requireRoomId||en.roomEnemyId3301)?[{id:String(en.roomEnemyId3301||('local:'+from+':'+i)),name:en.name||'Enemy',hp:Number(en.hp),index:i}]:[]);
  if(moves.length||targets.length)locations.push({key:from,name:t.name||from,count:Number(n),distance:range.get(from),moves,targets});
 }return locations.length?{locations}:{error:'No Bone Servant within 2 connections has a legal Move or target.',locations:[]};
}
function boneMax1059(g){const L=Number(g.levels?.Mordren||1);return L>=11?6:L>=9?5:L>=7?4:L>=4?3:L>=2?2:1}
function boneDefeat1059(g,en,from,turnHero){
 if(!en._killOwner32521){en._killOwner32521='Mordren';en._heroKillCredited32519='Mordren';g.heroKills3259??={};g.heroKills3259.Mordren=Number(g.heroKills3259.Mordren||0)+1;}
 const b=body(g,'Mordren'),round=Number(g.round),origin=k(b.x,b.y),map=g.asc329.bone;
 const root=g.heroAbilityRuntime3362??={round:{},quest:{},turn:{},buffs:{},counters:{},flags:{}};root.round??={};
 const place=()=>{if(Object.values(map).reduce((a,n)=>a+Number(n||0),0)>=boneMax1059(g))return false;map[from]=Number(map[from]||0)+1;return true};
 let raised=0;if(!en._mordrenDefeat3292){
  en._mordrenDefeat3292=true;
  if(from===origin&&Number(b.raiseRound)!==round&&root.round['Mordren::Raise Servant']!==round){b.raiseRound=round;root.round['Mordren::Raise Servant']=round;raised+=Number(place())}
  raised+=Number(resolveDeathPatience(g,from,turnHero)?.placed||false);
 }return raised;
}
function commandBoneServant(g,h,args={}){
 const q=boneCommandOptions(g,h,args);if(q.error)return {error:q.error};
 const source=q.locations.find(x=>x.key===args.from);if(!source)return {error:'Choose an available Bone Servant within 2 connections.'};
 const moving=args.mode==='move',damaging=args.mode==='damage';if(!moving&&!damaging)return {error:'Choose Move or Damage.'};
 const dest=moving&&source.moves.find(x=>x.key===args.to),target=damaging&&source.targets.find(x=>x.id===args.enemyId);
 if(moving&&!dest||damaging&&!target)return {error:'The chosen destination or enemy is no longer eligible.'};
 const b=body(g,h),map=g.asc329.bone;g.mechanics33621??={};g.mechanics33621.heroes??={};b.actions--;hero(g,h).commandBone1059={scope:boneCommandScope(g),round:Number(g.round)};
 if(moving){
  battlefield1071().move(g,source.key,dest.key);
  return {cost:1,mode:'move',from:source.key,to:dest.key,fromName:source.name,toName:dest.name};
 }
 const t=g.tiles[source.key],en=t.enemies[target.index],before=Number(en.hp),status=boneStatuses1059();
 const amount=activeBoneDamage1059(g,1);
 const damage=status.damage(en,amount),killed=Number(en.hp)===0;
 let raised=0;if(killed){raised=boneDefeat1059(g,en,source.key,args.turnHero??h);t.enemies=t.enemies.filter(x=>x!==en);if(raised)battlefield1071().reconcile(g)}
 return {cost:1,mode:'damage',from:source.key,enemyId:target.id,enemyName:target.name,hpBefore:before,hpAfter:Number(en.hp),damage,killed,raised};
}

function useSmokeBomb1061(g,h,args){
 const statuses=boneStatuses1059(),b=body(g,h),location=tile(g,h);
 if(!location||statuses?.smokeTurn?.(g)?.hero!==h)return {error:'Use this Smoke Bomb during your own Hero turn.'};
 const blocked=statuses.actionError(b);if(blocked)return {error:blocked};
 const inventory=g.inventory?.[h]||[],index=inventory.findIndex(row=>{
  const qty=Number(row?.qty);
  return Number.isSafeInteger(qty)&&qty>0&&row.key===args.itemKey&&row.id==='LT015'&&row.kind==='loot';
 });
 if(index<0)return {error:'That Smoke Bomb is no longer in your Inventory.'};
 const free=b.freeConsumable32526===true,cost=free?0:1;
 if(!free&&Number(b.actions||0)-Number(b.attackOnlyActions||0)<1)return {error:'Using a Smoke Bomb requires 1 general Action.'};
 if(!statuses.placeSmoke(g,location))return {error:'This Hero turn has ended.'};
 if(free)b.freeConsumable32526=false;else b.actions-=cost;
 if(--inventory[index].qty===0)inventory.splice(index,1);
 (g.lootDiscard??=[]).push('LT015');
 const message=`ITEM: ${h} uses Smoke Bomb — Heroes at ${location.name} may voluntarily Move while Engaged until end of turn. Smoke Bomb discarded.`;
 (g.adventureLog??=[]).unshift(message);
 return {cost,free,itemId:'LT015',message};
}
// Potion use must be a single canonical transaction: validate recipient and
// inventory before spending, then debit AP and consume exactly one potion.
const healingPotions1082={LT001:{name:'Minor Healing Potion',amount:2},LT002:{name:'Healing Potion',amount:4},LT003:{name:'Greater Healing Potion',amount:6}};
const recoveryLoot={LT007:'Restorative Tonic',LT010:'Guarding Draught',LT029:'Emergency Supplies'};
function recoveryLootOptions(g,h,itemKey,{masterEngineer=false}={}){
 const b=body(g,h),statuses=boneStatuses1059(),fates=g?.campaign?.heroFates||{};
 const available=hero=>{const unit=body(g,hero);return !!unit&&!unit.lost&&!unit.removed&&!['Dead','Lost','Removed'].includes(fates[hero]?.status)};
 if(!g?.partyHeroes?.includes(h)||!available(h)||Number(b.hp)<=0)return {error:'A living Hero must use this consumable.'};
 if(g.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded||!masterEngineer&&g.passedHeroes32521?.[h])return {error:'Use this consumable during your Hero turn.'};
 const blocked=statuses.actionError(b);if(blocked)return {error:blocked};
 const inventory=g.inventory?.[h]||[],index=inventory.findIndex(row=>row.key===itemKey&&row.kind==='loot'&&
  Object.hasOwn(recoveryLoot,row.id)&&Number.isSafeInteger(Number(row.qty))&&Number(row.qty)>0);
 if(index<0)return {error:'That consumable is no longer in your Inventory.'};
 const free=masterEngineer||b.freeConsumable32526===true,cost=free?0:1;
 if(!free&&Number(b.actions||0)-Number(b.attackOnlyActions||0)<1)return {error:'Using this consumable requires 1 general Action.'};
 const itemId=inventory[index].id,origin=pos(g,h);
 const targets=itemId==='LT007'?g.partyHeroes.filter(hero=>{
  if(!available(hero))return false;
  const unit=body(g,hero),where=pos(g,hero);
  return origin&&where&&where.x===origin.x&&where.y===origin.y&&(statuses.has(unit,'Weakened')||
   Number(unit.hp)<statuses.maxHp(g,hero)&&!statuses.wolfPackRecoveryBlocked(g,hero)&&!unit.noHealUntilTurnEnd&&unit.noHealUntilRound!==g.round);
 }):[h];
 if(!targets.length)return {error:'No Hero at this Location can recover Health or remove Weakened.'};
 return {index,itemId,name:recoveryLoot[itemId],cost,free,targets};
}
function useRecoveryLoot(g,h,args={},options){
 const quote=recoveryLootOptions(g,h,args.itemKey,options);if(quote.error)return quote;
 const target=args.targetHero||h;
 if(!quote.targets.includes(target))return {error:'Choose an eligible Hero at your Location.'};
 const statuses=boneStatuses1059(),healing=typeof module==='object'&&module.exports?require('./healing-summons-rules-33627.js'):globalThis.ascHealingSummonsRules33627;
 if(!healing)return {error:'Recovery rules are unavailable.'};
 const b=body(g,h),recipient=body(g,target),context={actor:h,random:args.random,log:message=>(g.adventureLog??=[]).unshift(message)};
 if(quote.free)b.freeConsumable32526=false;else b.actions-=quote.cost;
 discardUsedLoot(g,g.inventory[h],quote.index);
 let healed=0,removedCondition=null,guarded=false,cardsDrawn=0;
 if(quote.itemId==='LT007'){
  if(statuses.has(recipient,'Weakened')){
   healing.removeCondition(g,target,'Weakened',context,h);statuses.remove(recipient,'Weakened');removedCondition='Weakened';
  }
  if(Number(recipient.hp)<statuses.maxHp(g,target))healed=healing.heal(g,target,1,context,h);
 }else if(quote.itemId==='LT010'){
  const existing=statuses.has(b,'Guarded');
  if(!existing)healing.grant(g,h,'Guarded',context,h);
  guarded=statuses.has(b,'Guarded');
  if(guarded)statuses.recordTemporaryApplication(b,'Guarded',{wasPresent:existing,source:'LT010',round:g.round,duration:'Until removed.'});
 }else{
  if(Number(b.hp)<statuses.maxHp(g,h))healed=healing.heal(g,h,2,context,h);
  cardsDrawn=healing.draw(g,h,1,context);
 }
 const effect=quote.itemId==='LT010'?(guarded?' gains Guarded':' does not gain Guarded'):
  (removedCondition?' removes Weakened and':'')+' recovers '+healed+' Health'+(quote.itemId==='LT029'?' and draws '+cardsDrawn+' Hero card'+(cardsDrawn===1?'':'s'):'');
 const message='ITEM: '+h+' uses '+quote.name+'. '+target+effect+'. '+quote.name+' discarded.';
 (g.adventureLog??=[]).unshift(message);
 return {cost:quote.cost,free:quote.free,itemId:quote.itemId,targetHero:target,heal:healed,removedCondition,guarded,cardsDrawn,patchChanged:true,message};
}
function healingPotionOptions1082(g,h,itemKey,{masterEngineer=false}={}){
 const statuses=boneStatuses1059(),b=body(g,h),p=pos(g,h),fates=g?.campaign?.heroFates||{};
 if(!g?.partyHeroes?.includes(h)||!b||Number(b.hp)<=0||b.lost||b.removed||['Dead','Lost','Removed'].includes(fates[h]?.status))return {error:'A living Hero must use the potion.'};
 if(g.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded||!masterEngineer&&g.passedHeroes32521?.[h])return {error:'Use a Healing Potion during your Hero turn.'};
 const statusError=statuses.actionError(b);if(statusError)return {error:statusError};
 const row=(g.inventory?.[h]||[]).find(item=>{
  const quantity=Number(item?.qty);
  return Number.isSafeInteger(quantity)&&quantity>0&&item.key===itemKey&&item.kind==='loot'&&Object.hasOwn(healingPotions1082,item.id);
 });
 if(!row)return {error:'That Healing Potion is no longer in your Inventory.'};
 const free=masterEngineer||b.freeConsumable32526===true,cost=free?0:1;
 if(!free&&Number(b.actions||0)-Number(b.attackOnlyActions||0)<1)return {error:'Using a Healing Potion requires 1 general Action.'};
 const targets=(g.partyHeroes||[]).filter(target=>{
  const t=body(g,target),q=pos(g,target);
  return t&&q&&p&&q.x===p.x&&q.y===p.y&&!t.lost&&!t.removed&&!['Dead','Lost','Removed'].includes(fates[target]?.status)&&Number(t.hp)>=0&&Number(t.hp)<statuses.maxHp(g,target)&&!statuses.wolfPackRecoveryBlocked(g,target)&&!t.noHealUntilTurnEnd&&t.noHealUntilRound!==g.round;
 });
 if(!targets.length)return {error:'No injured or Downed Hero at this Location can recover Health.'};
 return {cost,free,targets,itemId:row.id,...healingPotions1082[row.id]};
}
function useHealingPotion1082(g,h,args={},options){
 const quote=healingPotionOptions1082(g,h,args.itemKey,options);if(quote.error)return quote;
 const target=String(args.targetHero||'');if(!quote.targets.includes(target))return {error:'Choose an eligible injured or Downed Hero at your Location.'};
 const b=body(g,h),inventory=g.inventory[h],i=inventory.findIndex(r=>r.key===args.itemKey&&r.id===quote.itemId&&r.kind==='loot'&&r.qty>0);
 if(i<0)return {error:'Potion inventory changed.'};
 const healing=typeof module==='object'&&module.exports?require('./healing-summons-rules-33627.js'):globalThis.ascHealingSummonsRules33627;
 if(!healing)return {error:'Healing rules are unavailable.'};
 // Consume the Master Engineer waiver as part of this same use.
 if(quote.free)b.freeConsumable32526=false;else b.actions-=quote.cost;
 if(--inventory[i].qty===0)inventory.splice(i,1);
 (g.lootDiscard??=[]).push(quote.itemId);
 let amount=quote.amount;
 const qid=g.campaign?.currentQuest,questNo=Number(String(qid||'').slice(1)),rep=g.campaign?.factionReputation3342||{};
 if(questNo>=37&&questNo<=48&&Number(rep.lanternApothecary||0)>=5){
  const root=(g.campaign.repPerks3360??={quest:{},event:{},downtime:{}});root.quest??={};const q=root.quest[qid]??={};
  if(!q.lanternExaltedPotion){q.lanternExaltedPotion=true;amount+=2}
 }
 const heal=healing.heal(g,target,amount,{actor:h,random:args.random},h);
 const message='ITEM: '+h+' uses '+quote.name+' on '+target+' — '+(quote.free?'0 Actions (Master Engineer free consumable consumed)':'1 Action spent')+'; '+heal+' Health recovered. Potion discarded.';
 (g.adventureLog??=[]).unshift(message);
 return {cost:quote.cost,free:quote.free,itemId:quote.itemId,targetHero:target,heal,health:body(g,target).hp,patchChanged:true,message};
}
const damageConsumables1089={
 LT016:{name:'Fire Flask',amount:2,connected:true,burning:true},
 LT017:{name:'Frost Flask',connected:true,slowed:true},
 LT018:{name:'Thunderstone',connected:false,stunned:true},
 LT019:{name:'Throwing Knife',amount:2,connected:true},
 LT020:{name:'Heavy Throwing Axe',amount:3,connected:false}
};
function useDamageConsumable1089(g,h,args={}){
 if(!g?.partyHeroes?.includes(h))return {error:'A living Hero must use the consumable.'};
 const b=body(g,h),p=pos(g,h),statuses=boneStatuses1059();
 if(!b||!p||!(Number(b.hp)>0)||b.lost||b.removed||['Dead','Lost','Removed'].includes(g.campaign?.heroFates?.[h]?.status))return {error:'A living Hero must use the consumable.'};
 if(g.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded||g.passedHeroes32521?.[h]||(args.turnHero??g.activeHero)!==h)return {error:'Use this consumable during your Hero turn.'};
 const statusError=statuses.actionError(b);if(statusError)return {error:statusError};
 const inventory=g.inventory?.[h]||[];
 const index=inventory.findIndex(row=>{
  const qty=Number(row?.qty);
  return Number.isSafeInteger(qty)&&qty>0&&row.key===args.itemKey&&row.kind==='loot'&&Object.hasOwn(damageConsumables1089,row.id);
 });
 if(index<0)return {error:'That damage consumable is no longer in your Inventory.'};
 const itemId=inventory[index].id,item=damageConsumables1089[itemId],free=b.freeConsumable32526===true,cost=free?0:1;
 if(!free&&Number(b.actions||0)-Number(b.attackOnlyActions||0)<1)return {error:'Using this consumable requires 1 general Action.'};
 const world=typeof module==='object'&&module.exports?require('./enemy-world-v1074.js'):globalThis.ascEnemyWorld1074;
 if(!world)return {error:'Enemy rules are unavailable.'};
 const origin=world.key(p),statusOnly=item.slowed||item.stunned;
 if(!origin||!g.tiles?.[origin]||!args.enemyId&&!args.localEnemy)return {error:'Choose a living Enemy within this consumable’s range.'};
 const locations=[origin];
 if(item.connected)locations.push(...world.edges(g,origin).filter(edge=>!edge.blocked&&!edge.fractured).map(edge=>edge.key));
 let targetKey,en;
 for(const location of locations){
  en=g.tiles?.[location]?.enemies?.find(enemy=>Number(enemy.hp)>0&&(args.localEnemy?enemy===args.localEnemy:enemy.roomEnemyId3301===args.enemyId));
  if(en){targetKey=location;break}
 }
 if(!en)return {error:'Choose a living Enemy within this consumable’s range.'};
 const hpBefore=Number(en.hp);
 if(free)b.freeConsumable32526=false;else b.actions-=cost;
 if(--inventory[index].qty===0)inventory.splice(index,1);
 (g.lootDiscard??=[]).push(itemId);
 const attack={attackerId:h,attackerKind:'hero',isAttack:false,ranged:targetKey!==origin,melee:targetKey===origin,damageType:item.burning?'Fire':'Physical',eventId:args.commandId};
 const {damage,defeated:killed}=statusOnly?{damage:0,defeated:false}:world.damageEnemy(g,en,item.amount,attack,{log:args.log});
 const currentTarget=world.find(g,en);
 const condition=item.slowed?'Slowed':item.stunned?'Stunned':item.burning?'Burning':null;
 let applied=false;
 if(killed){
  args.creditDefeat?.(en);
  if(!en._killOwner32521){
   en._killOwner32521=h;en._heroKillCredited32519=h;g.heroKills3259??={};
   g.heroKills3259[h]=Number(g.heroKills3259[h]||0)+1;
  }
  if(currentTarget)currentTarget.t.enemies=currentTarget.t.enemies.filter(enemy=>enemy!==en);
  args.afterDefeat?.();
 }else if(condition&&currentTarget){
  const random=args.random||Math.random,context=world.context(g,en,{randomRoll:1+Math.floor(random()*6),statusHarmful:true});
  const rule=world.A.statusApplication(context,context.enemy,condition);
  world.applyPlan(g,en,rule);
  if(rule.allowed===true&&statuses.application(en,condition,{random}).allowed){
   const wasPresent=statuses.has(en,condition);
   if(!wasPresent)(en.conditions??=[]).push(condition);
   if(item.slowed){
    const legacy=en.slowedUntilActivation&&!en.statusDurations33628?.Slowed?.sources;
    statuses.recordTemporaryApplication(en,condition,{wasPresent:wasPresent&&!legacy,source:itemId,round:g.round,duration:'Until the end of its next activation.'});
    delete en.slowedUntilActivation;
   }else{
    statuses.recordApplication(en,condition,{round:g.round});
   }
   applied=true;
  }
 }
 const burning=item.burning===true&&applied,enemyName=en.name||'Enemy';
 const resultText=statusOnly?`${applied?'gains':'prevents'} ${condition}`:`suffers ${damage} damage${burning?' and gains Burning':''}`;
 const message=`ITEM: ${h} uses ${item.name} — ${free?'0 Actions (Master Engineer free consumable consumed)':'1 Action spent'}. ${enemyName} ${resultText}. ${item.name} discarded.`;
 (g.adventureLog??=[]).unshift(message);
 return {cost,free,itemId,enemyId:args.enemyId,enemyName,from:targetKey,hpBefore,hpAfter:Number(en.hp),damage,killed,burning,
  ...(item.slowed?{slowed:applied}:{}),...(item.stunned?{stunned:applied}:{}),enemyChanged1074:true,message};
}
const boardLoot1061={
 LT021:{name:'Caltrops',counter:'caltrops',token:'Caltrops'},
 LT022:{name:'Hunting Trap',counter:'traps',token:'Trap'}
};
function placeBoardLoot1061(g,h,itemId,itemKey,{turnHero,firstVisit=false}={}){
 const item=boardLoot1061[itemId];
 const b=body(g,h),location=tile(g,h);
 if(!Object.hasOwn(boardLoot1061,itemId)||!location||location.revealed===false||location.unrevealed||location.faceDown||
    !g.partyHeroes?.includes(h)||!(Number(b?.hp)>0)||b.lost||b.removed||
    ['Dead','Lost','Removed'].includes(g.campaign?.heroFates?.[h]?.status))return {error:'A living Hero at a revealed Location must use this consumable.'};
 const active=turnHero??(g.roomAuthority3300?g.roomAuthority3300.turnHero:g.activeHero);
 if(g.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded||
    !firstVisit&&(g.passedHeroes32521?.[h]||active!==h))return {error:`Use ${item.name} during your Hero turn.`};
 if(!firstVisit){const blocked=boneStatuses1059().actionError(b);if(blocked)return {error:blocked}}
 const inventory=g.inventory?.[h]||[];
 const index=inventory.findIndex(row=>row?.kind==='loot'&&row.id===itemId&&
  (firstVisit?!row.quest&&!row.bound:typeof itemKey==='string'&&row.key===itemKey)&&
  Number.isSafeInteger(Number(row.qty))&&Number(row.qty)>0);
 if(index<0)return {error:`${item.name} is no longer in your Inventory.`};
 const waiver=!firstVisit&&b.freeConsumable32526===true,free=firstVisit||waiver,cost=free?0:1;
 if(cost&&Number(b.actions||0)-Number(b.attackOnlyActions||0)<cost)return {error:`Using ${item.name} requires 1 general Action.`};
 const existing=Number(location[item.counter]||0);
 if(existing===Number.MAX_SAFE_INTEGER)return {error:'This Location cannot hold another token.'};
 if(waiver)b.freeConsumable32526=false;else if(cost)b.actions-=cost;
 discardUsedLoot(g,inventory,index);
 location[item.counter]=(Number.isSafeInteger(existing)&&existing>0?existing:0)+1;
 const message=`ITEM: ${h} places a ${item.token} token at ${location.name}. ${item.name} discarded.`;
 (g.adventureLog??=[]).unshift(message);
 return {cost,free,itemId,patchChanged:true,message};
}
function restPlan(g,h,maximum,free){
 const b=body(g,h),t=tile(g,h),status=typeof module==='object'&&module.exports?
  require('./status-rules-33627.js'):globalThis.ascStatusRules33627;
 if(free){
  if(!g.partyHeroes?.includes(h)||!t||!b||b.hp<=0||g.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded)
   return {error:'A living Hero in the adventure may Rest.'};
  const blocked=status.actionError(b);
  if(blocked)return {error:blocked};
  if(healingRules33627().hasPending(g,h))return {error:'Resolve the current card entry or passive choice before Rest.'};
 }
 if((t?.enemies||[]).some(e=>e.hp>0))return {error:'Cannot Rest while Engaged.'};
 const saved=g.mechanics33621?.heroes?.[h],cond=status.conditions(b),cost=free||status.has(b,'Prepared')?0:2;
 if(b.actions<cost)return {error:'Rest needs 2 Actions.'};
 const activation=turn(g,h);
 if(saved?.restTurn===activation)return {error:'Already Rested this turn.'};
 const max=Number(status.woundActive(g,h)?status.maxHp(g,h):(maximum||status.maxHp(g,h)));
 const extra=status.blessedLinksRestOptions1061(g,h);
 if(b.hp>=max&&!extra.length&&!status.hasRestExpiry(b)&&!cond.some(c=>['Bleeding','Shaken','Mana Burn'].includes(status.name(c))))
  return {error:'No recovery is needed.'};
 return {b,status,activation,cost,max,extra};
}
function settleRest(g,h,plan,selected){
 if(plan.error)return plan;
 const {b,status,activation,cost,max,extra}=plan;
 const condition=selected??(extra.length===1?extra[0]:undefined);
 if(condition!==undefined&&!extra.includes(condition)||extra.length>1&&condition===undefined)
  return {error:'Choose one eligible harmful Condition for Blessed Links.'};
 const inventory=g.inventory?.[h]||[],item=consumableIndex(inventory,'LT012'),rations=item>=0;
 const regrouped=status.has(b,'Regrouped'),state=hero(g,h);
 const lifeStance=equipped(g,h,'EQ068')&&state.stance==='Life'&&state.stanceEncounter===encounter(g);
 const amount=3+Number(rations)+Number(regrouped)+Number(equipped(g,h,'EQ099'))+2*Number(lifeStance)+healingRules33627().chaliceRestBonus(g,h);
 const heal=status.withRecovery(b,()=>status.recoveryAmount(b,amount,{capacity:max-b.hp,round:g.round,game:g,hero:h}));
 b.hp+=heal;b.actions-=cost;state.restTurn=activation;
 b.conditions=status.conditions(b).filter(c=>!['Bleeding','Shaken','Mana Burn','Prepared','Regrouped'].includes(status.name(c)));
 status.expire(b,'rest');
 if(condition)status.remove(b,condition);
 if(rations)discardUsedLoot(g,inventory,item);
 return {heal,draw:Number(regrouped),cost,rations,...(condition?{blessedLinksCondition1061:condition}:{})};
}
const freeRestOptions=(g,h)=>restPlan(g,h,undefined,true);
const freeRest=(g,h,condition)=>settleRest(g,h,freeRestOptions(g,h),condition);
function action(g,h,op,args={}){
 if(op==='CHOOSE_LIVING_ARROW_1061'){
  const bow=typeof module==='object'&&module.exports?require('./world-tree-bow-1061.js'):globalThis.ascWorldTreeBow1061;
  return bow.choose(g,h,args);
 }
 if(op==='HEALING_POTION_1082')return useHealingPotion1082(g,h,args);
 if(op==='USE_WORLDROOT_SEED_1061')return useWorldrootSeed(g,h,args);
 if(op==='USE_SAINT_ICON_1061')return useSaintIcon(g,h,args);
 if(op==='USE_WORLD_TREE_HEART_1061')return useWorldTreeHeart(g,h,args);
 if(op==='RALLYING_PRESENCE')return healingRules33627().rallyingPresence(g,h,{...args,actor:h});
 if(op==='RECOVERY_CONSUMABLE')return useRecoveryLoot(g,h,args);
 if(op==='REST'&&g?.campaign?.downtime){
  const capability=typeof module==='object'&&module.exports?require('./masterworks-downtime-capability-1061.js'):globalThis.ascMasterworksDowntimeCapability1061;
  if(capability?.enabled(g))return {error:'Rest is an adventure Action. Use available Downtime services instead.'};
 }
 if(op==='SMOKE_BOMB_1061')return useSmokeBomb1061(g,h,args);
 if(op==='PLACE_CALTROPS_1061')return placeBoardLoot1061(g,h,'LT021',args.itemKey,{turnHero:args.turnHero});
 if(op==='PLACE_HUNTING_TRAP_1061')return placeBoardLoot1061(g,h,'LT022',args.itemKey,{turnHero:args.turnHero});
 if(op==='USE_LIGHTING_LOOT_1061'){
  const lighting=typeof module==='object'&&module.exports?require('./lighting-loot-rules-1061.js'):globalThis.ascLightingLoot1061;
  return lighting.use(g,h,args,{turnHero:args.turnHero});
 }
 if(op==='USE_GOBLINBANE_OIL_1061'){
  const oil=typeof module==='object'&&module.exports?require('./goblinbane-oil-1061.js'):globalThis.ascGoblinbaneOil1061;
  return oil.prepare(g,h,args,{turnHero:args.turnHero,commandId:args.id});
 }
 if(op==='USE_WARG_HUNTER_SALVE_1061'){
  const salve=typeof module==='object'&&module.exports?require('./warg-hunter-salve-1061.js'):globalThis.ascWargHunterSalve1061;
  return salve.use(g,h,args,{turnHero:args.turnHero,commandId:args.id});
 }
 if(op==='USE_OWLBEAR_FLETCHING_1061'){
  const fletching=typeof module==='object'&&module.exports?require('./owlbear-fletching-1061.js'):globalThis.ascOwlbearFletching1061;
  return fletching.prepare(g,h,args,{turnHero:args.turnHero,commandId:args.id});
 }
 if(op==='USE_WHETSTONE_1061'){
  const whetstone=typeof module==='object'&&module.exports?require('./whetstone-rules-1061.js'):globalThis.ascWhetstone1061;
  return whetstone.use(g,h,args,{turnHero:args.turnHero});
 }
 if(op==='ROPE_GRAPNEL_1061')return useRope1061(g,h,args);
 if(op==='QUICK_STRIKE_1061'){
  const quickStrike=typeof module==='object'&&module.exports?require('./quick-strike-rules-1061.js'):globalThis.ascQuickStrike1061;
  return quickStrike.decide(g,h,args);
 }
 if(op==='DAMAGE_CONSUMABLE_1089')return useDamageConsumable1089(g,h,args);
 if(op==='PLAY_UNYIELDING_STAND_1071')return battlefield1071().playStand(g,h,{...args,turnHero:h});
 if(op==='PLAY_ALDRIC_HOLD_LINE_1061')return battlefield1071().playHoldLine(g,h,{...args,turnHero:h});
 if(op==='ANSWER_ALDRIC_HOLD_LINE_1061'){
  const enemies=typeof module==='object'&&module.exports?require('./enemy-world-v1074.js'):globalThis.ascEnemyWorld1074;
  return enemies.answerHoldLineDeparture(g,h,args,{log:message=>(g.adventureLog??=[]).unshift(message)});
 }
 if(op==='PLAY_TOTEM_1071')return battlefield1071().playTotem(g,h,{...args,turnHero:h},{actor:h});
 if(op==='PLAY_RAISE_BONE_SERVANT_1071')return playRaiseBoneServant(g,h,args);
 if(op==='PLAY_DEATHS_PATIENCE_1061')return playDeathPatience(g,h,args);
 if(op==='PLAY_GRAVE_RECALL_1071')return playGraveRecall(g,h,args);
 if(op==='PLAY_HARVEST_ESSENCE_1071')return playHarvestEssence(g,h,args);
 if(op==='PLAY_SACRIFICIAL_POWER_1061')return playSacrificialPower(g,h,args);
 if(op==='PLAY_GRASPING_DEAD_1061')return playGraspingDead(g,h,args);
 if(op==='PLAY_SERVANT_ASSAULT_1071')return playServantAssault(g,h,args);
 if(op==='COMMAND_BONE_SERVANT')return commandBoneServant(g,h,args);
 const b=body(g,h),t=tile(g,h);if(!b||b.hp<=0)return {error:'A living Hero is required.'};if(g.phase!=='Hero Phase')return {error:'Use this action during Hero Phase.'};
 const pendingRules=typeof module==='object'&&module.exports?require('./healing-summons-rules-33627.js'):globalThis.ascHealingSummonsRules33627;
 if(pendingRules?.hasPending(g,h))return {error:'Resolve the current card entry or passive choice before another Action.'};
 if(op==='BEAST_LORE_1061'){
  const statuses=typeof module==='object'&&module.exports?require('./status-rules-33627.js'):globalThis.ascStatusRules33627;
  if(h!=='Rowan'||!g.partyHeroes?.includes(h)||g.campaign?.downtime||g.campaign?.campaignEnded||g.passedHeroes32521?.[h])return {error:'Play Beast Lore during Rowan’s Hero turn.'};
  const blocked=statuses.actionError(b);if(blocked)return {error:blocked};
  if(Number(b.actions||0)-Number(b.attackOnlyActions||0)<1)return {error:'Beast Lore requires one general Action.'};
  const index=b.hand?.findIndex(card=>card.id==='H005-011'&&card.uid===args.cardUid&&card.cost===1)??-1;
  if(index<0)return {error:'Beast Lore must be in Rowan’s hand.'};
  const enemy=(t?.enemies||[]).find(target=>Number(target.hp)>0&&!statuses.isConcealed(target)&&
   (args.enemyId?target.roomEnemyId3301===args.enemyId:target===args.localEnemy));
  if(!enemy)return {error:'Choose an Enemy in Rowan’s Location.'};
  b.actions--;(b.discard??=[]).push(b.hand.splice(index,1)[0]);
  enemy.beastLoreUntilRound=g.round;
  const message=`Beast Lore: allied Heroes gain +1 Attack against ${enemy.name} until the end of the round.`;
  (g.adventureLog??=[]).unshift(message);
  return {cost:1,enemyChanged1074:true,message};
 }
 if(op==='PLACE_SNARE'){
  const traps=typeof module==='object'&&module.exports?require('./snare-rules-33622.js'):globalThis.ascSnareRules33622;
  if(!traps)return {error:'Snare rules are unavailable.'};
  return traps.placeCard(g,h,args,{body:b,neighbors:neighbors(g,pos(g,h))});
 }
 const down=(b.conditions||[]).some(c=>['Knocked Down','SE016'].includes(typeof c==='string'?c:c?.name||c?.id));
 if(op==='STAND'){
  if((b.conditions||[]).some(c=>['Stunned','SE004'].includes(typeof c==='string'?c:c?.name||c?.id)))return {error:'Stunned Heroes cannot Stand.'};
  if(!down)return {error:'This Hero is not Knocked Down.'};if(Number(b.actions||0)-Number(b.attackOnlyActions||0)<1)return {error:'Stand requires 1 general Action.'};
  b.actions--;b.conditions=(b.conditions||[]).filter(c=>!['Knocked Down','SE016'].includes(typeof c==='string'?c:c?.name||c?.id));if(b.statusDurations33628)delete b.statusDurations33628['Knocked Down'];return {cost:1,stood:true};
 }
 if(down)return {error:'Stand before taking another Action.'};
 if(op==='STAMINA_DRAUGHT'){
  const statuses=typeof module==='object'&&module.exports?require('./status-rules-33627.js'):globalThis.ascStatusRules33627;
  if(!statuses)return {error:'Status rules are unavailable.'};
  if(g.campaign?.downtime||g.campaign?.campaignEnded||g.passedHeroes32521?.[h])return {error:'Use a Stamina Draught during your Hero turn.'};
  const error=statuses.actionError(b);if(error)return {error};
  const inventory=g.inventory?.[h]||[],index=args.itemKey==null?consumableIndex(inventory,'LT011'):
   inventory.findIndex(row=>row.key===args.itemKey&&row.id==='LT011'&&row.kind==='loot'&&Number.isSafeInteger(Number(row.qty))&&Number(row.qty)>0);
  if(index<0)return {error:'A Stamina Draught is required.'};
  const free=b.freeConsumable32526===true,cost=free?0:1;
  if(!free&&Number(b.actions||0)-Number(b.attackOnlyActions||0)<1)return {error:'Stamina Draught needs 1 general Action.'};
  const granted=statuses.additionalActions(b,1);b.actions=Number(b.actions||0)-cost+granted;
  if(free)b.freeConsumable32526=false;
  discardUsedLoot(g,inventory,index);
  return {cost,granted};
 }
 const s=hero(g,h);
 if(op==='FOCUS_TONIC'){
  const statuses=typeof module==='object'&&module.exports?require('./status-rules-33627.js'):globalThis.ascStatusRules33627;
  if(!statuses)return {error:'Status rules are unavailable.'};
  const error=statuses.actionError(b);if(error)return {error};
  if(!owns(g,h,'LT009'))return {error:'A Focus Tonic is required.'};
  if(Number(b.actions||0)-Number(b.attackOnlyActions||0)<1)return {error:'Focus Tonic needs 1 general Action.'};
  const existing=statuses.has(b,'Inspired');
  b.actions--;consume(g,h,'LT009');
  if(!existing){const healing=typeof module==='object'&&module.exports?require('./healing-summons-rules-33627.js'):globalThis.ascHealingSummonsRules33627;healing.grant(g,h,'Inspired',{},h);}
  statuses.recordTemporaryApplication(b,'Inspired',{wasPresent:existing,source:'LT009',round:g.round,token:b.statusActivation33627?.start||statuses.activationToken(g,h),duration:'Until the end of your next turn.'});
  return {cost:1,inspired:statuses.has(b,'Inspired'),preservedExisting:existing};
 }
 if(op==='REST')return settleRest(g,h,restPlan(g,h,args.maxHp,false),args.blessedLinksCondition1061);
 if(op==='RELOAD_EXPLOSIVE_CROSSBOW_1061'||op==='RELOAD_HEAVY_CROSSBOW_1061'){
  const attack=typeof module==='object'&&module.exports?require('./enemy-hero-attack-v1074.js'):globalThis.ascEnemyHeroAttack1074;
  return attack.reloadCrossbow(g,h,{turnHero:args.turnHero,weaponId:op==='RELOAD_HEAVY_CROSSBOW_1061'?'EQ054':'EQ057'});
 }
 if(op==='RELOAD'){
  if(!equipped(g,h,'EQ055'))return {error:'Equip Repeating Crossbow first.'};if(b.actions<1)return {error:'Reload needs 1 Action.'};if((s.rapidUses||0)===0)return {error:'Magazine is already full.'};b.actions--;s.rapidUses=0;return {cost:1};
 }
 if(op==='STANCE'){
  if(!equipped(g,h,'EQ068'))return {error:'Equip Worldheart Staff first.'};
  if(!['Flame','Frost','Storm','Life'].includes(args.stance))return {error:'Choose a Worldheart stance.'};
  const currentEncounter=encounter(g);
  if(args.stanceEncounter!==undefined&&args.stanceEncounter!==currentEncounter)
   return {error:'That Worldheart stance belongs to a different Encounter.'};
  if(s.stanceEncounter===currentEncounter)return {error:'Stance was already chosen for this encounter.'};
  s.stance=args.stance;s.stanceEncounter=currentEncounter;
  return {stance:s.stance};
 }
 if(op==='REFRESH'){
  if(!equipped(g,h,'EQ068'))return {error:'Equip Worldheart Staff first.'};if(s.giftEncounter===encounter(g))return {error:'Worldheart’s Gift was already used this encounter.'};const q=cooldowns(g,h).find(x=>x.key===args.key&&x.kind===args.kind);if(!q)return {error:'Choose an Ability currently on cooldown.'};
  if(q.kind==='generic')delete s.cooldowns[q.key];else if(q.kind==='round')delete g.heroAbilityRuntime3362.round[q.key];else delete g.campaign.levelRuntime3360.hero[h].round[q.key];s.giftEncounter=encounter(g);return {refreshed:q.name};
 }
 if(op==='UNLOCK'){
  if(!restriction(t))return {error:'No Locked or simple Trap restriction here.'};if((t.enemies||[]).some(e=>e.hp>0))return {error:'Cannot unlock while Engaged.'};if(b.actions<1)return {error:'Unlock needs 1 Action.'};b.actions--;t.lockpickBypassed33621=true;t.locked=false;t.simpleTrap=false;return {cost:1,unlocked:true};
 }
 if(op==='INTERACT'){
  if(!t?.interaction||t.interactionResolved33621||restriction(t))return {error:'No unlocked interaction is available.'};if((t.enemies||[]).some(e=>e.hp>0)||b.actions<1)return {error:'Interact needs 1 Action and no Engagement.'};b.actions--;t.interactionResolved33621=true;const gold=Math.max(0,Math.min(1000,Number(t.interaction.gold||0)));g.gold=Number(g.gold||0)+gold;return {cost:1,gold};
 }
 if(op==='LOCKPICK'){
  if(!g.partyHeroes?.includes(h)||g.passedHeroes32521?.[h]||g.campaign?.downtime||g.campaign?.campaignEnded)return {error:'Use a Lockpick Set during your active Hero turn.'};
  const status=typeof module==='object'&&module.exports?require('./status-rules-33627.js'):globalThis.ascStatusRules33627;
  const error=status?.actionError(b);if(error)return {error};
  const inventory=g.inventory?.[h]||[],r=restriction(t);
  const item=consumableIndex(inventory,'LT026');
  if(item<0)return {error:'A Lockpick Set is required.'};if(!r)return {error:'No Locked or simple Trap restriction here.'};if((t.enemies||[]).some(e=>e.hp>0))return {error:'Cannot unlock while Engaged.'};
  if(r.action==='interact'&&(!t.interaction||t.interactionResolved33621))return {error:'No associated Interact is available.'};
  t.lockpickBypassed33621=true;t.locked=false;t.simpleTrap=false;discardUsedLoot(g,inventory,item);if(r.action==='interact'){t.interactionResolved33621=true;const gold=Math.max(0,Math.min(1000,Number(t.interaction?.gold||0)));g.gold=Number(g.gold||0)+gold;return {interacted:true,gold}}return {search:true};
 }
 return {error:'Unknown mechanics action.'};
}
// Level runtime round state includes both cooldown stamps and authored tracking data.
// Validate those shapes independently rather than treating every value as a stamp.
function roundRecord33623(value,max){
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 const proto=Object.getPrototypeOf(value);
 return (proto===Object.prototype||proto===null)&&Object.getOwnPropertySymbols(value).length===0&&Object.keys(value).length<=max;
}
function roundText33623(value,max){return typeof value==='string'&&value.length>0&&value.length<=max&&value.trim().length>0&&!/[\u0000-\u001f\u007f]/.test(value)}
function roundKey33623(value){return roundText33623(value,180)&&!unsafeRoundKeys33623.has(value)}
function copyRound33623(value){return JSON.parse(JSON.stringify(value))}
function validateCooldownSnapshot(g,data){
 if(data===undefined||data===null)return null; // Older clients may omit the optional section.
 if(!roundRecord33623(data,2)||Object.keys(data).some(key=>!['round','levelRound'].includes(key)))return 'Invalid Ability cooldown state.';
 const currentRound=Number(g?.round??0),party=new Set(Array.isArray(g?.partyHeroes)?g.partyHeroes:[]);
 if(!Number.isSafeInteger(currentRound)||currentRound<0)return 'Invalid Ability cooldown Round.';
 const stamp=value=>Number.isSafeInteger(value)&&value>=0&&value<=currentRound;
 if(data.round!==undefined){
  if(!roundRecord33623(data.round,1024))return 'Invalid Ability round cooldown.';
  // Keep the legacy namespaced map compatible with saved inactive-Hero entries.
  // applyCooldowns still writes only the authenticated actor's namespace.
  for(const [key,value]of Object.entries(data.round))if(!roundKey33623(key)||!key.includes('::')||!stamp(value))return 'Invalid Ability round cooldown.';
 }
 if(data.levelRound!==undefined){
  if(!roundRecord33623(data.levelRound,16))return 'Invalid Ability owner.';
  for(const [h,values]of Object.entries(data.levelRound)){
   if(unsafeRoundKeys33623.has(h)||!party.has(h)||!roundRecord33623(values,128))return 'Invalid Ability owner.';
   for(const [key,value]of Object.entries(values)){
    if(!roundKey33623(key))return 'Invalid level Ability cooldown.';
    if(key==='actionTypes'){
     if(!Array.isArray(value)||value.length>32||value.some(type=>!roundText33623(type,80))||new Set(value).size!==value.length)return 'Invalid level Ability action tracking.';
    }else if(key==='firstSpellName'){
     if(!roundText33623(value,180))return 'Invalid level Ability spell name.';
    }else if(key==='effectHits'){
     if(!roundRecord33623(value,128)||Object.entries(value).some(([effect,count])=>!roundKey33623(effect)||!Number.isSafeInteger(count)||count<1||count>1000000))return 'Invalid level Ability hit counters.';
    }else if(key==='bastionRetaliation'){
     // This is per-round history: a previously affected Hero may have left the party.
     if(!roundRecord33623(value,16)||Object.entries(value).some(([target,used])=>unsafeRoundKeys33623.has(target)||!authoredRoundHeroes33623.has(target)||used!==true))return 'Invalid level Ability retaliation flags.';
    }else if(!stamp(value))return 'Invalid level Ability cooldown.';
   }
  }
 }
 return null;
}
function cooldownSnapshot(g){return {round:copyRound33623(g.heroAbilityRuntime3362?.round||{}),levelRound:Object.fromEntries(Object.entries(g.campaign?.levelRuntime3360?.hero||{}).filter(([h])=>(g.partyHeroes||[]).includes(h)).map(([h,s])=>[h,copyRound33623(s.round||{})]))}}
function applyCooldowns(g,data,actor){
 if(!g||!data||(actor&&!(g.partyHeroes||[]).includes(actor)))return;
 const root=g.heroAbilityRuntime3362??={round:{},quest:{},turn:{},buffs:{},counters:{},flags:{}};root.round??={};
 for(const key of Object.keys(root.round))if(!actor||key.startsWith(actor+'::'))delete root.round[key];
 for(const [key,value]of Object.entries(data.round||{}))if(key.includes('::')&&(!actor||key.startsWith(actor+'::')))root.round[key]=value;
 g.campaign??={};const level=g.campaign.levelRuntime3360??={quest:g.campaign.currentQuest,hero:{},groupDamage:{},round:0,roundStart:{}};level.hero??={};
 for(const [h,values]of Object.entries(data.levelRound||{})){if(actor&&h!==actor)continue;if(!g.partyHeroes?.includes(h))continue;level.hero[h]??={used:{},round:{},buff:{},turnStart:null};level.hero[h].round=copyRound33623(values)}
}
function craftPlan(recipe,inventory,lookup,crystal){
 const materials=(recipe.materials||[]).map(m=>({...m}));let substitution=null;
 if(crystal&&!materials.some(({id})=>id==='LT159'))for(const material of materials){
  const loot=lookup(material.id);
  if(loot?.crafting===false||loot?.quest||loot?.category==='Trade Good'||
     ['LT098','LT100','LT105'].includes(material.id)||!/^(Rare|Epic)$/i.test(loot?.rarity||''))continue;
  const held=inventory.filter(item=>item.id===material.id).reduce((total,item)=>total+Number(item.qty||0),0);
  if(held<material.qty){
   material.qty--;
   substitution={id:material.id,qty:1};
   break;
  }
 }
 return {materials:materials.filter(m=>m.qty>0),substitution,consumeCrystal:!!substitution&&(recipe.consumeCrystal33621===true||(recipe.consumeCrystal33621!==false&&!/\b(?:not|never)\s+(?:consume|discard)\b/i.test(recipe.rules||recipe.special||'')&&/\b(?:consume|discard)\s+(?:the\s+)?Crystal of Creation\b/i.test(recipe.rules||recipe.special||'')))};
}
return {state,hero,body,pos,tile,freeRestOptions,freeRest,graveRecallOptions,harvestEssenceOptions,sacrificialPower,sacrificialAttackDamage,consumeSacrificialPower,expireSacrificialPower,preserveSacrificialPower,visibleEnemiesWithinTwoConnections,graspingDeadTargets,mordrenSpell1061,mordrenSpellTargets1061,servantAssaultOptions,activeBoneDamage1059,boneDefeat1059,activeDeathPatience,expireDeathPatience,preserveDeathPatience,resolveDeathPatience,resolveDeathPatienceDefeats,equipped,owns,consume,encounter,turn,markAttack,freeMoveAllowed,stunningBlow,orbScenarioKey,orbAvailable,carryExtraTurnUses,worldrootUsed,preserveWorldrootSeed,saintIconUsed,saintIconReceipt,saintIconOptions,preserveSaintIcon,worldTreeHeartUsed,worldTreeHeartReceipt,worldTreeHeartOptions,preserveWorldTreeHeart,neighbors,nearFeature,restriction,cooldowns,cooldownSnapshot,validateCooldownSnapshot,applyCooldowns,action,ropeMoves1061,recoveryLootOptions,useRecoveryLoot,healingPotionOptions1082,useHealingPotion1082,placeBoardLoot1061,craftPlan,boneCommandScope,boneCommandOptions,commandBoneServant,preserveBoneCommand};
});
