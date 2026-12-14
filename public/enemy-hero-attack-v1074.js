/* Shared Hero Basic Attack value for hostile, destructible Enemy objects.
 * Sources: hero-reference-33628; final EQ3280 equipment rows in index.html;
 * status-rules-33627 attackEffects; actual Basic Attack modifiers in
 * hero-card-parity-33611, hero-runtime-parity-3362, level-progression-3360,
 * equipment-loot-parity-33612, mechanics-runtime-33621, relicQuest3304.
 *
 * attackValue(g,h,piece) / preview(g,h,piece) do not mutate the game.
 * resolve(g,h,piece) is called AFTER validation, once per committed Attack:
 * it snapshots applicable bonuses, consumes next-Attack/once-use receipts,
 * and uses the shared status consumer to reveal the attacker.
 * Returns {attackValue,breakdown,ranged}. It does not spend Actions, damage
 * the piece, award Enemy kill credit, trigger Enemy-only target abilities,
 * or activate optional weapon abilities requiring a separate player choice.
 * The caller owns those operations. Unknown Heroes return a nonfinite value.
 */
(function(root,factory){
 const common=typeof module==='object'&&module.exports;
 const api=factory(common?require('./hero-reference-33628.js'):root.ascHeroStats33628,
  common?require('./status-rules-33627.js'):root.ascStatusRules33627,
  common?require('./mechanics-rules-33621.js'):root.ascMechanicsRules33621,
  common?require('./healing-summons-rules-33627.js'):root.ascHealingSummonsRules33627,
  common?require('./lighting-loot-rules-1061.js'):root.ascLightingLoot1061,
  common?require('./whetstone-rules-1061.js'):root.ascWhetstone1061);
 if(common)module.exports=api;else root.ascEnemyHeroAttack1074=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(H,S,M,Healing,Lighting,Whetstone){
 'use strict';
 const equipment={"EQ001":{"attack":1,"weapon":true,"range":""},"EQ002":{"attack":2,"weapon":true,"range":""},"EQ003":{"attack":2,"weapon":true,"range":""},"EQ004":{"attack":3,"weapon":true,"range":""},"EQ005":{"attack":4,"weapon":true,"range":""},"EQ006":{"attack":4,"weapon":true,"range":""},"EQ007":{"attack":4,"weapon":true,"range":""},"EQ008":{"attack":6,"weapon":true,"range":""},"EQ009":{"attack":4,"weapon":true,"range":""},"EQ010":{"attack":3,"weapon":true,"range":""},"EQ011":{"attack":5,"weapon":true,"range":""},"EQ012":{"attack":5,"weapon":true,"range":""},"EQ013":{"attack":2,"weapon":true,"range":""},"EQ014":{"attack":2,"weapon":true,"range":""},"EQ015":{"attack":3,"weapon":true,"range":""},"EQ016":{"attack":5,"weapon":true,"range":""},"EQ017":{"attack":4,"weapon":true,"range":""},"EQ018":{"attack":5,"weapon":true,"range":""},"EQ019":{"attack":4,"weapon":true,"range":""},"EQ020":{"attack":6,"weapon":true,"range":""},"EQ021":{"attack":2,"weapon":true,"range":""},"EQ022":{"attack":3,"weapon":true,"range":""},"EQ023":{"attack":5,"weapon":true,"range":""},"EQ024":{"attack":3,"weapon":true,"range":""},"EQ025":{"attack":5,"weapon":true,"range":""},"EQ026":{"attack":4,"weapon":true,"range":""},"EQ027":{"attack":6,"weapon":true,"range":""},"EQ028":{"attack":5,"weapon":true,"range":""},"EQ029":{"attack":2,"weapon":true,"range":"Reach"},"EQ030":{"attack":3,"weapon":true,"range":"Reach"},"EQ031":{"attack":4,"weapon":true,"range":"Long Reach"},"EQ032":{"attack":5,"weapon":true,"range":"Reach"},"EQ033":{"attack":5,"weapon":true,"range":"Reach"},"EQ034":{"attack":4,"weapon":true,"range":"Reach"},"EQ035":{"attack":6,"weapon":true,"range":"Long Reach"},"EQ036":{"attack":5,"weapon":true,"range":"Reach"},"EQ037":{"attack":1,"weapon":true,"range":""},"EQ038":{"attack":2,"weapon":true,"range":""},"EQ039":{"attack":3,"weapon":true,"range":""},"EQ040":{"attack":3,"weapon":true,"range":""},"EQ041":{"attack":4,"weapon":true,"range":""},"EQ042":{"attack":4,"weapon":true,"range":""},"EQ043":{"attack":5,"weapon":true,"range":""},"EQ044":{"attack":5,"weapon":true,"range":""},"EQ045":{"attack":2,"weapon":true,"range":"Long Range"},"EQ046":{"attack":3,"weapon":true,"range":"Long Range"},"EQ047":{"attack":4,"weapon":true,"range":"Long Range"},"EQ048":{"attack":4,"weapon":true,"range":"Long Range"},"EQ049":{"attack":5,"weapon":true,"range":"Long Range"},"EQ050":{"attack":5,"weapon":true,"range":"Long Range"},"EQ051":{"attack":6,"weapon":true,"range":"Long Range"},"EQ052":{"attack":5,"weapon":true,"range":"Long Range"},"EQ053":{"attack":2,"weapon":true,"range":"Long Range"},"EQ054":{"attack":5,"weapon":true,"range":"Long Range"},"EQ055":{"attack":4,"weapon":true,"range":"Long Range"},"EQ056":{"attack":5,"weapon":true,"range":"Long Range"},"EQ057":{"attack":5,"weapon":true,"range":"Long Range"},"EQ058":{"attack":6,"weapon":true,"range":"Long Range"},"EQ059":{"attack":6,"weapon":true,"range":"Long Range"},"EQ060":{"attack":6,"weapon":true,"range":"Long Range"},"EQ061":{"attack":1,"weapon":true,"range":""},"EQ062":{"attack":2,"weapon":true,"range":""},"EQ063":{"attack":3,"weapon":true,"range":""},"EQ064":{"attack":3,"weapon":true,"range":""},"EQ065":{"attack":3,"weapon":true,"range":""},"EQ066":{"attack":4,"weapon":true,"range":""},"EQ067":{"attack":5,"weapon":true,"range":""},"EQ068":{"attack":5,"weapon":true,"range":""},"EQ069":{"attack":1,"weapon":true,"range":"Ranged"},"EQ070":{"attack":2,"weapon":true,"range":"Ranged"},"EQ071":{"attack":3,"weapon":true,"range":"Ranged"},"EQ072":{"attack":3,"weapon":true,"range":"Ranged"},"EQ073":{"attack":4,"weapon":true,"range":"Ranged"},"EQ074":{"attack":4,"weapon":true,"range":"Ranged"},"EQ075":{"attack":5,"weapon":true,"range":"Ranged"},"EQ076":{"attack":6,"weapon":true,"range":"Ranged"},"EQ077":{"attack":0,"weapon":false,"range":""},"EQ078":{"attack":0,"weapon":false,"range":""},"EQ079":{"attack":0,"weapon":false,"range":""},"EQ080":{"attack":0,"weapon":false,"range":""},"EQ081":{"attack":0,"weapon":false,"range":""},"EQ082":{"attack":0,"weapon":false,"range":""},"EQ083":{"attack":0,"weapon":false,"range":""},"EQ084":{"attack":0,"weapon":false,"range":""},"EQ085":{"attack":0,"weapon":false,"range":""},"EQ086":{"attack":0,"weapon":false,"range":""},"EQ087":{"attack":0,"weapon":false,"range":""},"EQ088":{"attack":0,"weapon":false,"range":""},"EQ089":{"attack":0,"weapon":false,"range":""},"EQ090":{"attack":0,"weapon":false,"range":""},"EQ091":{"attack":0,"weapon":false,"range":""},"EQ092":{"attack":0,"weapon":false,"range":""},"EQ093":{"attack":0,"weapon":false,"range":""},"EQ094":{"attack":0,"weapon":false,"range":""},"EQ095":{"attack":0,"weapon":false,"range":""},"EQ096":{"attack":0,"weapon":false,"range":""},"EQ097":{"attack":0,"weapon":false,"range":""},"EQ098":{"attack":0,"weapon":false,"range":""},"EQ099":{"attack":0,"weapon":false,"range":""},"EQ100":{"attack":0,"weapon":false,"range":""},"EQ101":{"attack":0,"weapon":false,"range":""},"EQ102":{"attack":0,"weapon":false,"range":""},"EQ103":{"attack":0,"weapon":false,"range":""},"EQ104":{"attack":0,"weapon":false,"range":""},"EQ105":{"attack":0,"weapon":false,"range":""},"EQ106":{"attack":0,"weapon":false,"range":""},"EQ107":{"attack":0,"weapon":false,"range":""},"EQ108":{"attack":0,"weapon":false,"range":""},"EQ109":{"attack":0,"weapon":false,"range":""},"EQ110":{"attack":0,"weapon":false,"range":""},"EQ111":{"attack":2,"weapon":true,"range":"Melee / Reach"},"EQ112":{"attack":3,"weapon":true,"range":"Melee"},"EQ113":{"attack":3,"weapon":true,"range":"Ranged / Long Range"},"EQ114":{"attack":4,"weapon":true,"range":"Ranged"},"EQ115":{"attack":4,"weapon":true,"range":"Melee"},"EQ116":{"attack":4,"weapon":true,"range":"Ranged"},"EQ117":{"attack":5,"weapon":true,"range":"Melee"},"EQ118":{"attack":4,"weapon":true,"range":"Melee"},"EQ119":{"attack":6,"weapon":true,"range":"Melee"},"EQ120":{"attack":6,"weapon":true,"range":"Ranged / Long Range"},"EQ121":{"attack":2,"weapon":true,"range":"Ranged"},"EQ122":{"attack":2,"weapon":true,"range":"Ranged"},"EQ123":{"attack":2,"weapon":true,"range":"Ranged"},"EQ124":{"attack":2,"weapon":true,"range":"Melee / Reach"},"EQ125":{"attack":2,"weapon":true,"range":"Ranged"},"EQ126":{"attack":2,"weapon":true,"range":"Ranged"},"EQ127":{"attack":2,"weapon":true,"range":"Ranged / Long Range"},"EQ128":{"attack":2,"weapon":true,"range":"Ranged"},"EQ129":{"attack":3,"weapon":true,"range":"Melee"},"EQ130":{"attack":3,"weapon":true,"range":"Melee"},"EQ131":{"attack":2,"weapon":true,"range":"Melee"},"EQ132":{"attack":2,"weapon":true,"range":"Melee / Reach"},"EQ133":{"attack":2,"weapon":true,"range":"Melee"},"EQ134":{"attack":2,"weapon":true,"range":"Melee"},"EQ135":{"attack":0,"weapon":false,"range":""},"EQ136":{"attack":0,"weapon":false,"range":""},"EQ137":{"attack":0,"weapon":false,"range":""},"EQ138":{"attack":0,"weapon":false,"range":""},"EQ139":{"attack":0,"weapon":false,"range":""},"EQ140":{"attack":0,"weapon":false,"range":""},"EQ141":{"attack":0,"weapon":false,"range":""},"EQ142":{"attack":0,"weapon":false,"range":""},"EQ143":{"attack":0,"weapon":false,"range":""},"EQ144":{"attack":0,"weapon":false,"range":""}};
 const num=(x,d=0)=>Number.isFinite(Number(x))?Number(x):d;
 const copy=x=>JSON.parse(JSON.stringify(x));
 const body=(g,h)=>S.body(g,h);
 const pos=(g,h)=>S.position(g,h);
 const key=p=>p?String(p.x)+','+String(p.y):'';
 const highGroundTraits=new Set(['watchtower','ridge','cliff','tower']);
 // The live Location cards use names or compound traits for these four sites.
 const highGroundLocations=new Set(['L017','L037','L074','L176']);
 function watchtowerLongbowBonus(g,h){
  if(!S.wearWeapon(g,h,'EQ113'))return 0;
  const here=g.tiles?.[key(pos(g,h))];
  return Number(highGroundLocations.has(here?.id)||
   (here?.traits||[]).some(trait=>highGroundTraits.has(String(trait).trim().toLowerCase())));
 }
 const level=(g,h)=>Math.max(1,Math.min(16,num(g.levels?.[h],1)));
 const live=(g,h)=>num(body(g,h)?.hp)>0;
 const shadowBasicWeapons=new Set(['EQ042','EQ123']);
 const basicDamageType=(g,h)=>{
  const weapon=g.equipped?.[h]?.Weapon;
  return shadowBasicWeapons.has(weapon)&&S.wearWeapon(g,h,weapon)?'Shadow':'Physical';
 };
 const party=g=>(g.partyHeroes||[]).filter(h=>body(g,h));
 const same=(g,a,b)=>key(pos(g,a))===key(pos(g,b));
 const inspired=(g,h)=>S.has(body(g,h),'Inspired')||!!body(g,h)?.inspired;
 const equippedIds=(g,h)=>{const slots=g.equipped?.[h]||{},ids=[slots.Weapon,slots.Offhand,slots.Shield,slots.Armor,...(slots.Accessory||[])].filter(Boolean);return ids.filter(id=>equipment[id]&&!(equipment[id].weapon&&S.has(body(g,h),'Disarmed')))};
 function runtime(g){const r=g.heroAbilityRuntime3362??={};for(const k of ['round','quest','turn','buffs','counters','flags'])r[k]??={};return r}
 const explosiveCrossbowField='explosiveCrossbow1061',explosiveCrossbowId='EQ057';
 const heavyCrossbowId='EQ054';
 const arcaneBallistaId='EQ058',arcaneBallistaField='arcaneBallistaExhausted1061';
 const ballistaMiraCards=new Set(['H010-001','H010-002','H010-007']);
 const arcaneBallistaMiraCard=id=>ballistaMiraCards.has(id);
 const ballistaCardShots=new Set(['H005-001','H005-002','H005-003','H005-005','H005-006',...ballistaMiraCards]);
 const paidRecurveBowCards1061=Object.freeze({
  'H005-001':Object.freeze({hero:'Rowan',name:"Hunter's Shot",claim:'huntersShotCard1061',recurveBow:true}),
  'H005-002':Object.freeze({hero:'Rowan',name:'Quick Shot',claim:'quickShotCard1061',recurveBow:true,minimum:1}),
  'H005-003':Object.freeze({hero:'Rowan',name:'Pinning Arrow',claim:'pinningArrowCard1061',recurveBow:true}),
 });
 const paidRecurveBowCard1061=id=>Object.hasOwn(paidRecurveBowCards1061,id)?paidRecurveBowCards1061[id]:null;
 const ballistaKey=instance=>instance?.id===arcaneBallistaId&&typeof instance.instanceId==='string'?
  arcaneBallistaId+':copy:'+instance.instanceId:arcaneBallistaId;
 function arcaneBallistaCopy(g,h){
  return g?.equipped?.[h]?.Weapon===arcaneBallistaId&&S.wearWeapon(g,h,arcaneBallistaId)?ballistaKey(g.equippedInstances1061?.[h]?.Weapon):null;
 }
 function arcaneBallistaPlan(g,h,source){
  const copy=arcaneBallistaCopy(g,h);
  if(!copy)return null;
  const oil=typeof module==='object'&&module.exports?require('./goblinbane-oil-1061.js'):globalThis.ascGoblinbaneOil1061;
  const hunt=h==='Rowan'&&source?.card?.id==='H005-019'&&source.card.category==='Signature';
  const attack=oil?.equippedWeaponAttack(g,h,source,{...(hunt?{cardRange:'Within 3 Connections'}:{}),
   isWeaponCard:card=>card?.speed==='Action'&&typeof card.uid==='string'&&!!card.uid&&
    (hunt||ballistaCardShots.has(card.id)&&card.category==='Attack')});
  return attack?.weaponId===arcaneBallistaId?{copy,...(attack.cardUid?{cardUid:attack.cardUid}:{})}:null;
 }
 function arcaneBallistaOverwatch(g,h,{tileKey,card}={}){
  const copy=arcaneBallistaCopy(g,h);
  if(!copy||h!=='Rowan'||!party(g).includes(h)||!live(g,h)||card?.id!=='H005-017'||card.speed!=='Reaction'||
     card.cost!==1||typeof card.uid!=='string'||!card.uid)return null;
  const from=key(pos(g,h)),origin=g.tiles?.[from],target=g.tiles?.[tileKey];
  if([origin,target].some(tile=>!tile||tile.revealed===false||tile.unrevealed||tile.faceDown))return null;
  const oil=typeof module==='object'&&module.exports?require('./goblinbane-oil-1061.js'):globalThis.ascGoblinbaneOil1061;
  return oil?.reachable(g,from,tileKey,Lighting.attackRange(g,h,3,origin,target))?{copy,cardUid:card.uid}:null;
 }
 function usesArcaneBallista(g,h,attack){
  const copy=arcaneBallistaCopy(g,h);
  return !!copy&&attack?.weaponId===arcaneBallistaId&&attack.isAttack===true&&attack.attackerKind!=='enemy'&&
   attack.attackerKind!=='environment'&&!attack.equipmentRider1061&&party(g).includes(h)&&live(g,h);
 }
 function arcaneBallistaExhausted(g,h){
  return g?.[arcaneBallistaField]?.[arcaneBallistaCopy(g,h)]===true;
 }
 const arcaneBallistaError='The Arcane Ballista is Exhausted until the start of its owner’s next turn.';
 function exhaustArcaneBallista(g,h){
  (g[arcaneBallistaField]??={})[arcaneBallistaCopy(g,h)]=true;
 }
 function readyArcaneBallista(g,h){
  const exhausted=g[arcaneBallistaField];
  if(!exhausted)return;
  if(g.equipped?.[h]?.Weapon===arcaneBallistaId)delete exhausted[ballistaKey(g.equippedInstances1061?.[h]?.Weapon)];
  for(const row of g.inventory?.[h]||[])if(row?.kind==='equipment'&&row.id===arcaneBallistaId)delete exhausted[ballistaKey(row)];
  if(!Object.keys(exhausted).length)delete g[arcaneBallistaField];
 }
 function preserveArcaneBallista(before,after){
  const saved=before?.campaign?.instanceId32537===after.campaign?.instanceId32537?before?.[arcaneBallistaField]:null;
  if(saved)after[arcaneBallistaField]={...saved};
  else delete after[arcaneBallistaField];
 }
 const crossbowNames={EQ054:'Heavy Crossbow',EQ057:'Explosive Crossbow'};
 const crossbowError='Reload the Explosive Crossbow before firing it again.';
 function reloadableCrossbow(g,h,id=g?.equipped?.[h]?.Weapon){
  const name=crossbowNames[id];
  if(!g||!Object.hasOwn(crossbowNames,id)||!S.wearWeapon(g,h,id))return null;
  const instance=g.equippedInstances1061?.[h]?.Weapon;
  const prefix=id===explosiveCrossbowId?'copy:':id+':copy:';
  const copy=instance?.id===id&&typeof instance.instanceId==='string'?prefix+instance.instanceId:id;
  return {id,copy,name};
 }
 function crossbowCopy(g,h){return reloadableCrossbow(g,h,explosiveCrossbowId)?.copy||null}
 function reloadError(g,h){
  const {name}=reloadableCrossbow(g,h)||{};
  return name?`Reload the ${name} before firing it again.`:crossbowError;
 }
 function crossbowUnloaded(g,h){
  const bow=reloadableCrossbow(g,h);
  return !!bow&&g[explosiveCrossbowField]?.[bow.copy]===true;
 }
 function twinBladesWeaponError(g,h){
  if(crossbowUnloaded(g,h))return reloadError(g,h);
  if(arcaneBallistaExhausted(g,h))return arcaneBallistaError;
  return null;
 }
 function usesHeavyCrossbow(g,h,attack){
  return attack?.isAttack===true&&!attack.equipmentRider1061&&(attack.attackerKind==null||attack.attackerKind==='hero')&&
   (attack.weaponId===heavyCrossbowId||attack.weaponId==null&&attack.weaponAttack===true)&&
   !!reloadableCrossbow(g,h,heavyCrossbowId)&&party(g).includes(h)&&live(g,h);
 }
 function fireHeavyCrossbow(g,h,attack){
  if(!usesHeavyCrossbow(g,h,attack))return true;
  const {copy}=reloadableCrossbow(g,h,heavyCrossbowId);
  if(g[explosiveCrossbowField]?.[copy]===true)return false;
  (g[explosiveCrossbowField]??={})[copy]=true;
  return true;
 }
 function crossbowReady(g,h,turnHero=g.roomAuthority3300?.turnHero??g.activeHero){
  return g.phase==='Hero Phase'&&!g.campaign?.downtime&&!g.campaign?.campaignEnded&&
   g.partyHeroes?.includes(h)&&h===turnHero&&!g.passedHeroes32521?.[h]&&live(g,h)&&!S.actionError(body(g,h));
 }
 function reloadCrossbow(g,h,context={}){
  const id=context.weaponId||explosiveCrossbowId,bow=reloadableCrossbow(g,h,id);
  if(!bow||!crossbowReady(g,h,context.turnHero))return {error:`Equip the ${crossbowNames[id]} and start your Hero turn to reload it.`};
  if(!crossbowUnloaded(g,h))return {error:`The ${bow.name} is already loaded.`};
  const unit=body(g,h),general=num(unit.actions)-num(unit.attackOnlyActions);
  if(general<1)return {error:'Reload requires 1 general Action.'};
  unit.actions--;
  delete g[explosiveCrossbowField][bow.copy];
  if(!Object.keys(g[explosiveCrossbowField]).length)delete g[explosiveCrossbowField];
  return {cost:1,...(id===heavyCrossbowId?{heavyCrossbowReloaded:true}:{explosiveCrossbowReloaded:true}),patchChanged:true,message:`Reloaded the ${bow.name}.`};
 }
 function explosiveBoltPlan(g,h,{tileKey,enemy,basic=true,card}={}){
  const copy=crossbowCopy(g,h),tile=g.tiles?.[tileKey];
  if(!copy||!tile?.enemies?.includes(enemy)||num(enemy.hp)<=0||S.isConcealed(enemy)||
     !quiverRange()?.rangedAttack(g,h,{tileKey,basic,card,allowLocalBow:true,allowOverwatch:card?.id==='H005-017'}))return null;
  return {copy,tileKey};
 }
 function crossbowCard(g,h,card){
  if(!card||!reloadableCrossbow(g,h))return false;
  return Object.keys(g.tiles||{}).some(tileKey=>quiverRange()?.rangedAttack(g,h,{tileKey,card,allowLocalBow:true,allowOverwatch:card.id==='H005-017'}));
 }
 function resolveExplosiveBolt(g,h,plan,primary,resolveDamage){
  const tile=g.tiles?.[plan.tileKey];
  if(!tile||plan.copy!==crossbowCopy(g,h)||crossbowUnloaded(g,h))return null;
  (g[explosiveCrossbowField]??={})[plan.copy]=true;
  if(!resolveDamage)return [];
  return (tile.enemies||[]).filter(enemy=>enemy!==primary&&num(enemy.hp)>0)
   .map(enemy=>resolveDamage(enemy,2,{attackerId:h,attackerKind:'hero',isAttack:false,weaponAttack:false,damageType:'Fire',equipmentRider1061:true},tile));
 }
 function preserveExplosiveCrossbow(before,after){
  const saved=before?.campaign?.instanceId32537===after.campaign?.instanceId32537?before?.[explosiveCrossbowField]:null;
  if(saved)after[explosiveCrossbowField]={...saved};
  else delete after[explosiveCrossbowField];
 }
 const deepQuiverField='deepQuiver1061';
 const quiverRange=()=>typeof module==='object'&&module.exports?require('./owlbear-fletching-1061.js'):globalThis.ascOwlbearFletching1061;
 function quiverScope(g){
  return JSON.stringify([g.campaign?.currentQuest||g.scenario||'',g.questTransitionAuthority33626?.epoch??0,Number(g.round)]);
 }
 function deepQuiverUsed(g,h){
  const prior=g[deepQuiverField]?.[h];
  return prior?.scope===quiverScope(g)||body(g,h)?.equipmentLoot33612?.['eq104:round']===Number(g.round);
 }
 function overwatchCard(g,h,uid,zone='discard'){
  if(h!=='Rowan'||typeof uid!=='string'||!uid)return null;
  const cards=body(g,h)?.[zone];
  return Array.isArray(cards)?cards.find(card=>card?.id==='H005-017'&&card.uid===uid&&card.speed==='Reaction')??null:null;
 }
 function deepQuiverPlan(g,h,source){
  if(!g.equipped?.[h]?.Accessory?.includes('EQ104')||deepQuiverUsed(g,h)||!live(g,h))return null;
  const quiver=quiverRange();
  if(source?.overwatchUid!==undefined){
   const card=overwatchCard(g,h,source.overwatchUid);
   return card?quiver?.rangedAttack(g,h,{tileKey:source.tileKey,card,allowOverwatch:true})||null:null;
  }
  return quiver?.rangedAttack(g,h,{...source,allowLocalBow:true})||null;
 }
 function printedWeaponAttack(card){
  if(card?.speed!=='Action'||typeof card.uid!=='string'||!card.uid)return null;
  const instructions=String(card.rules||'').split(/[.!?]+/);
  for(const clause of instructions){
   const attack=clause.match(/\b(?:make|makes|suffers?) (?:an? |one |two |\d+ )?(?:basic|weapon) attacks?\b/i);
   if(!attack)continue;
   const lead=clause.slice(0,attack.index);
   // These clauses grant a later, distinct Attack. Its own resolution proves the trigger.
   if(/\b(?:after|if|when)\b[^:]*\b(?:damage|defeat|attack|leaves|enters)\b/i.test(lead))continue;
   const attackText=clause.slice(attack.index);
   if(/\bin (?:your|that) Location\b/i.test(attackText)||/\bthen(?: immediately)?\s*$/i.test(lead)&&/\bmove\b/i.test(lead))
    return {range:'Your Location'};
   if(/\b(?:an?|one) (?:connected|adjacent) Location\b/i.test(attackText))
    return {range:'Connected Location',connectedOnly:!/\byour Location\b/i.test(attackText)};
   return {range:card.range};
  }
  return null;
 }
 function ordinaryWeaponCard(card){
  if(card?.speed!=='Action'||typeof card.uid!=='string'||!card.uid)return false;
  // Master's Hunt uses the typed ordinary Weapon Attack value and its own printed target range.
  if(card.id==='H005-019')return true;
  if(card.category!=='Attack')return false;
  const traits=String([card.traits,card.keywords].flat().join(';')).toLowerCase().split(/[;,]/).map(v=>v.trim());
  return !traits.some(value=>['spell','magic','arcane','unarmed','shield','monk'].includes(value))&&
   traits.some(value=>['martial','bow','weapon'].includes(value));
 }
 function etchedWeaponAttack(g,h,source){
  const oil=typeof module==='object'&&module.exports?require('./goblinbane-oil-1061.js'):globalThis.ascGoblinbaneOil1061;
  const instances=typeof module==='object'&&module.exports?require('./equipment-instances-1061.js'):globalThis.ascEquipmentInstances1061;
  const printed=printedWeaponAttack(source?.card);
  const attack=oil?.equippedWeaponAttack(g,h,source,printed?{
   isWeaponCard:()=>true,cardRange:printed.range,connectedOnly:printed.connectedOnly,explicitBasic:true}:{isWeaponCard:ordinaryWeaponCard});
  if(!attack||!instances?.weaponEtchingDamage(g,h,attack.weaponId))return null;
  return {...attack,slot:'Weapon'};
 }
 function etchedCardContinuation(g,h,card,{tileKey,originalTile}={}){
  const isRicochet=h==='Rowan'&&card?.id==='H005-006';
  const isEcho=h==='Cassian'&&card?.id==='H008-006';
  if(!isRicochet&&!isEcho||!card.uid||card.category!=='Attack'||card.speed!=='Action')return null;
  const oil=typeof module==='object'&&module.exports?require('./goblinbane-oil-1061.js'):globalThis.ascGoblinbaneOil1061;
  const instances=typeof module==='object'&&module.exports?require('./equipment-instances-1061.js'):globalThis.ascEquipmentInstances1061;
  const lighting=typeof module==='object'&&module.exports?require('./lighting-loot-rules-1061.js'):globalThis.ascLightingLoot1061;
  const held=oil?.weapon(g,h),heroTile=key(pos(g,h));
  if(!held||!instances?.weaponEtchingDamage(g,h,held.weaponId)||!live(g,h)||
     isRicochet&&!/range/i.test(equipment[held.weaponId]?.range||''))return null;
  const original=g.tiles?.[originalTile],destination=g.tiles?.[tileKey],origin=g.tiles?.[heroTile];
  if([original,destination,origin].some(t=>!t||t.revealed===false||t.unrevealed||t.faceDown))return null;
  const firstRange=isRicochet?lighting?.attackRange(g,h,3,origin,original)??3:2;
  const secondRange=isRicochet?lighting?.attackRange(g,h,1,original,destination)??1:2;
  if(!oil.reachable(g,heroTile,originalTile,firstRange)||!oil.reachable(g,isRicochet?originalTile:heroTile,tileKey,secondRange))return null;
  return {...held,slot:'Weapon',cardId:card.id,cardUid:card.uid};
 }
 const etchedEquipmentAttacks=Object.freeze({
  Cleave:{weaponId:'EQ011',prior:'defeat'},
  'Twin Strike':{weaponId:'EQ041',prior:'same'},
  'Rapid Shot':{weaponId:'EQ048',prior:'different'},
  'Rapid Fire':{weaponId:'EQ055',rapid:true},
  'Steel Spear — Brace':{weaponId:'EQ030',enemyTurn:true},
  'Steel Longsword — Riposte':{weaponId:'EQ004',enemyTurn:true},
 });
 function etchedEquipmentAttack(label){
  return Object.hasOwn(etchedEquipmentAttacks,label)?etchedEquipmentAttacks[label]:null;
 }
 function unetchedRecurveBow1061(g,h,tileKey){
  const oil=typeof module==='object'&&module.exports?require('./goblinbane-oil-1061.js'):globalThis.ascGoblinbaneOil1061;
  const instances=typeof module==='object'&&module.exports?require('./equipment-instances-1061.js'):globalThis.ascEquipmentInstances1061;
  if(g.equipped?.[h]?.Weapon!=='EQ048'||instances?.weaponEtchingDamage(g,h,'EQ048'))return null;
  return oil?.equippedWeaponAttack(g,h,{basic:true,tileKey})??null;
 }
 function emberEquipmentFollowUp1061(g,h,label,prior,target,tileKey){
  const spec=etchedEquipmentAttack(label);
  if(!['Cleave','Rapid Shot'].includes(label)||!['Aldric','Lyra','Seraphine'].includes(h)||
     prior?.hero!==h||typeof prior.eventId!=='string'||!prior.eventId||!target||Number(target.hp)<=0||S.isConcealed(target))return null;
  const world=typeof module==='object'&&module.exports?require('./enemy-world-v1074.js'):globalThis.ascEnemyWorld1074;
  const oil=typeof module==='object'&&module.exports?require('./goblinbane-oil-1061.js'):globalThis.ascGoblinbaneOil1061;
  const instances=typeof module==='object'&&module.exports?require('./equipment-instances-1061.js'):globalThis.ascEquipmentInstances1061;
  if(!world?.dragonfireAvailable(g,h))return null;
  const plan=oil?.equippedWeaponAttack(g,h,{basic:true,tileKey});
  if(!plan||plan.weaponId!==spec.weaponId||prior.weaponId!==plan.weaponId||prior.instanceId!==plan.instanceId||
     instances?.weaponEtchingDamage(g,h,plan.weaponId)||!oil.equippedWeaponAttack(g,h,{basic:true,tileKey:prior.tileKey})||
     prior.enemyId===String(target.roomEnemyId3301||world.uid(g,target)))return null;
  if(label==='Cleave'&&(!prior.defeated||prior.tileKey!==tileKey||tileKey!==key(pos(g,h))))return null;
  return {label,priorEventId:prior.eventId,...plan};
 }
 function deepQuiverDamage(baseDamage,minimum,withoutBonus){
  if(!Number.isSafeInteger(withoutBonus)||(minimum!==0&&minimum!==1)||Math.max(minimum,withoutBonus)!==baseDamage)return null;
  return Math.max(minimum,withoutBonus+1);
 }
 function recordDeepQuiverAttack(g,h,{eventId=null,weaponId=null,overwatchUid}={}){
  if(!h||!live(g,h)||deepQuiverUsed(g,h))return false;
  const ledger=g[deepQuiverField]??={};
  ledger[h]={scope:quiverScope(g),eventId,weaponId};
  if(overwatchCard(g,h,overwatchUid))ledger[h].overwatchUid=overwatchUid;
  return true;
 }
 function preserveDeepQuiver(before,after,{freshAttempt=false,phaseResult=false}={}){
  const scope=quiverScope(after),saved={};
  for(const h of after.partyHeroes||[]){
   const old=before?.[deepQuiverField]?.[h];
   if(!freshAttempt&&old?.scope===scope)saved[h]={...old};
   else if(!freshAttempt&&before&&quiverScope(before)===scope){
    if(deepQuiverUsed(before,h))saved[h]={scope,eventId:null,weaponId:null};
    else if(phaseResult){
     // A same-Round Enemy job may pay a held Overwatch before the Hero Phase resumes.
     const reaction=after[deepQuiverField]?.[h],uid=reaction?.overwatchUid;
     if(reaction?.scope===scope&&typeof reaction.eventId==='string'&&reaction.eventId&&overwatchCard(before,h,uid,'hand')&&
        overwatchCard(after,h,uid)&&!overwatchCard(after,h,uid,'hand')){
      saved[h]={scope,eventId:reaction.eventId,weaponId:reaction.weaponId===before.equipped?.[h]?.Weapon?reaction.weaponId:null,overwatchUid:uid};
     }
    }
   }
   const legacy=body(after,h)?.equipmentLoot33612;
   if(legacy)delete legacy['eq104:round'];
  }
  if(Object.keys(saved).length)after[deepQuiverField]=saved;
  else delete after[deepQuiverField];
 }
 function breakdown(g,h,piece,{primaryWeaponOnly=false,enemy,starterEventId}={}){
  const b=body(g,h),printed=H.get(h,level(g,h));if(!b||!printed)return {attackValue:NaN,breakdown:{},error:'Unknown Hero state.'};
  const R=num(g.round),L=level(g,h),ids=equippedIds(g,h),slots=g.equipped?.[h]||{},p=pos(g,h),here=g.tiles?.[key(p)]||{},to=g.tiles?.[piece?.key]||here;
  if(primaryWeaponOnly&&equipment[slots.Offhand]?.weapon){
   const index=ids.lastIndexOf(slots.Offhand);
   if(index!==-1)ids.splice(index,1);
  }
  const eq=id=>ids.includes(id);
  const ranged=ids.some(id=>id===g.equipped?.[h]?.Weapon&&/ranged|long range/i.test(equipment[id].range||''));
  const values={base:num(printed.attack),equipment:ids.reduce((sum,id)=>sum+num(equipment[id].attack),0),conditions:0,pending:0,progression:0,weapon:0,location:0,enemyEffects:0,relic:0};
  const bow=typeof module==='object'&&module.exports?require('./world-tree-bow-1061.js'):globalThis.ascWorldTreeBow1061;
  values.equipment+=bow?.wisdom(g,h)||0;
  const firstForge=typeof module==='object'&&module.exports?require('./first-forge-master-craft-1061.js'):globalThis.ascFirstForgeMasterCraft1061;
  values.equipment+=firstForge?.modifier(g,h,'attack')||0;
  // Snapshot passive status values before attackEffects consumes conditions.
  values.conditions=Number(inspired(g,h))-Number(S.has(b,'Weakened'))+num(S.attackModifier(b));
  const wasStaggered=S.has(b,'Staggered');
  const allyHere=party(g).some(x=>x!==h&&live(g,x)&&same(g,x,h));
  const token=b.statusActivation33627?.start||M.turn(g,h);
  const status=S.attackEffects(b,{round:R,token,alliedHere:allyHere,targetTraits:''});
  values.conditions+=num(status.bonus)-Number(wasStaggered);if(wasStaggered)S.remove(b,'Staggered');
  // Generic next-Attack bonuses are consumed exactly once, before a later stat read.
  if(h==='Malachar')S.normalizeVolatileMagic1061(b);
  values.pending+=num(b.nextAttackBonus)+S.takeWallRunAttack1061(g,h);b.nextAttackBonus=0;
  const sacrifice=M.sacrificialPower?.(g,h);
  if(sacrifice&&M.consumeSacrificialPower(g,h,sacrifice.cardUid))values.pending+=4;
  if(num(b.cassianAttackBuffUntilRound,-1)>=R)values.pending++;
  if(h==='Garruk'){
   values.pending+=Healing.takeWarpath1061(g,h)+Healing.battleRoarBonus1061(g,h)+(Number(b.turnAttackBonus)===1?0:num(b.turnAttackBonus));
   if(num(b.avatarCardUntilRound33611,-1)>=R)values.pending+=3;
  }
  if(h==='Aldric'){values.pending+=num(g.divineBlessing_Aldric);g.divineBlessing_Aldric=0}
  if(h==='Lyra'){values.pending+=num(g.divineBlessing_Lyra);g.divineBlessing_Lyra=0}
  if(h==='Seraphine'){values.pending+=num(b.blessedAttack);b.blessedAttack=0}
  if(h==='Mira')values.pending+=num(Healing?.takeRocketBootsBonus(g,h));
  const es=b.equipmentLoot33612??={};
  const weaponId=g.equipped?.[h]?.Weapon;
  values.pending+=num(b.whetstoneBonus);b.whetstoneBonus=0;
  if(ids.includes(weaponId))values.weapon+=Whetstone.bonus(g,h,{weaponId,consume:true});
  values.weapon+=watchtowerLongbowBonus(g,h);
  // These printed weapon triggers apply to an Attack, without requiring an Enemy.
  values.weapon+=S.takeWornEdge(g,h)+S.takeCleavingEdge(g,h);
  values.weapon+=S.takeIronDaggerQuickDraw(g,h);
  values.weapon+=S.deadlyAim(g,h);
  values.weapon+=S.deadeye(g,h);
  if(eq('EQ064')&&es.chargedFocusRound===R){values.weapon++;delete es.chargedFocusRound}
  const quiver=deepQuiverPlan(g,h,{tileKey:piece?.key,basic:true});
  if(quiver)values.weapon++;
  recordDeepQuiverAttack(g,h,{weaponId:quiver?.weaponId??null});
  const world=typeof module==='object'&&module.exports?require('./enemy-world-v1074.js'):globalThis.ascEnemyWorld1074;
  values.weapon+=world.takeVanguard(g,h);
  values.weapon+=S.takeOpeningCut(g,h);
  values.weapon+=S.takeRootedStance(g,h,!ranged);
  values.weapon+=S.takeFirstAttackWeaponBonus(g,h);
  if(eq('EQ119'))values.weapon+=S.takeLastEmber1061(g,h);
  if(eq('EQ044')){const m=M.hero(g,h),encounter=M.encounter(g);if(m.nightFirstEncounter!==encounter){values.weapon+=2;m.nightFirstEncounter=encounter}}
  const rt=runtime(g),k=name=>h+'::'+name,turn=String(R)+':'+h+':'+num(rt.counters['turn:'+h]);
  values.progression+=num(rt.buffs[k('tempAttack')]);
  if(h==='Garruk'){
   values.progression+=num(rt.buffs[k('Bloodrage')]);delete rt.buffs[k('Bloodrage')];
   if(L>=3&&num(b.hp)<=S.maxHp(g,h)/2&&rt.turn[k('Pain into Power')]!==turn){values.progression++;rt.turn[k('Pain into Power')]=turn}
   if(rt.buffs[k('Avatar of Fury')])values.progression+=2;
   if(rt.buffs[k('Unchained Rage')])values.progression+=3;
   if(rt.buffs[k("Titan's Rage")]===R)values.progression+=4;
   if(rt.buffs[k('Unbreakable Rage')]===R)values.progression+=5;
   if(rt.buffs[k('Warpath Attack')]){values.progression++;delete rt.buffs[k('Warpath Attack')]}
  }
  if(h==='Kael'){
   if(L>=9&&b.movedTurn)values.progression++;
   if(L>=11&&num(rt.counters[k('movesTurn')])>=2)values.progression+=2;
  }
  if(h==='Malachar'&&rt.buffs[k('Elemental Apotheosis')])values.progression+=2;
  if(h==='Lucien'&&rt.buffs[k('Uncatchable Legend')]===R&&num(rt.counters[k('Uncatchable attacks')])<3){values.progression++;rt.counters[k('Uncatchable attacks')]=num(rt.counters[k('Uncatchable attacks')])+1}
  if(party(g).includes('Asha')&&level(g,'Asha')>=2&&num(g.asc329?.totem?.[key(p)])>0&&rt.round[k('Totemic Presence Attack')]!==R){values.progression++;rt.round[k('Totemic Presence Attack')]=R}
  const progression=g.campaign?.levelRuntime3360;
  const levelState=!progression?.quest||progression.quest===g.campaign?.currentQuest?progression?.hero?.[h]:null;
  const lb=levelState?.buff||{};
  if(h==='Thorne'&&L>=15&&num(lb.avatarUntilRound,-1)>=R)values.progression+=3;
  if(h==='Garruk'){
   const titan=typeof module==='object'&&module.exports?require('./garruk-titan-unbound-1061.js'):globalThis.ascGarrukTitan1061;
   if(titan?.receipt(g)?titan.active(g):L>=16&&num(lb.titanUntilRound,-1)>=R)values.progression+=5;
  }
  for(const [who,name] of [['Garruk','bloodMomentum'],['Kael','flowingStorm'],['Rowan','trailblazer']])if(h===who&&L>=13&&num(lb[name])){values.progression+=num(lb[name]);lb[name]=0}
  if(level(g,'Cassian')>=14&&party(g).filter(x=>inspired(g,x)).length>=3&&inspired(g,h))values.progression++;
  const named=new Map();for(const e of g.enemyRules1074?.effects||[]){if(e.type!=='buff'||e.targetId!==h||e.stat!=='attack'||e.versusHeroId)continue;if(['round','phase'].includes(e.duration)&&num(e.round)!==R)continue;named.set(e.stackingKey||e.ability,num(e.amount))}values.enemyEffects=[...named.values()].reduce((sum,x)=>sum+x,0);
  if(ranged){values.location+=Lighting.denseWoodsPenalty(g,h,here,to,{weaponAttack:true});if(here.id==='L003'||to.id==='L003')values.location++}
  const starterBonuses=world.starterAttackBonuses(g,h,enemy,{isAttack:true,melee:!ranged});
  world.recordStarterAttackBonuses(g,h,starterBonuses,starterEventId);
  values.weapon+=starterBonuses.length;
  values.weapon+=world.takeSkirmishShot(g,h,{isAttack:true});
  values.weapon+=world.takeHexFocus(g,h,enemy,{isAttack:true});
  // Typed Hero Attacks pass an actual Enemy. Destructible terrain does not receive Blood Frenzy.
  values.weapon+=world.bloodFrenzy(g,h,enemy);
  values.weapon+=world.takeMilitiaSpearBrace(g,h,enemy);
  values.relic+=world.bannerAttackBonus(g,h);
  world.recordBannerAttack(g,h);
  return {attackValue:Math.max(0,Object.values(values).reduce((sum,x)=>sum+x,0)),breakdown:values,ranged};
 }
 function resolve(g,h,piece,options){return breakdown(g,h,piece,options)}
 function wardbladeBasic(g,h){
  const instances=typeof module==='object'&&module.exports?require('./equipment-instances-1061.js'):globalThis.ascEquipmentInstances1061;
  return S.wearWeapon(g,h,'EQ119')&&instances.equipmentCount(g,h,'EQ119')===1;
 }
 function resolveWardbladeBasic(g,h,target,attack){
  const W=typeof module==='object'&&module.exports?require('./enemy-world-v1074.js'):globalThis.ascEnemyWorld1074;
  const lastEmber=S.takeLastEmber1061(g,h),armor=W.effectiveEnemyArmor(g,target.enemy,attack);
  const remainingArmor=Math.max(0,armor-1);
  const {attackValue}=resolve(g,h,{key:target.tileKey},{enemy:target.enemy,starterEventId:attack.eventId});
  const exposed=Number(S.has(target.enemy,'Exposed'))*(1+Number(!!g.shadowSignal));
  const total=attackValue+lastEmber+exposed-W.enemyAttackPenalty(g,target.enemy,attack);
  return {lastEmber,armor,remainingArmor,incoming:Math.max(1,total-remainingArmor)};
 }
 function arcaneBallistaCounterValue(g,h,tileKey,enemy,attack,minimum=0){
  const W=typeof module==='object'&&module.exports?require('./enemy-world-v1074.js'):globalThis.ascEnemyWorld1074;
  return Math.max(minimum,resolve(g,h,{key:tileKey},{primaryWeaponOnly:true,enemy}).attackValue-W.enemyAttackPenalty(g,enemy,attack));
 }
 function preview(g,h,piece){return breakdown(copy(g),h,piece?copy(piece):piece)}
 function attackValue(g,h,piece){return preview(g,h,piece).attackValue}
 return Object.freeze({version:'10.74',arcaneBallistaId,arcaneBallistaMiraCard,arcaneBallistaField,arcaneBallistaCopy,arcaneBallistaPlan,arcaneBallistaOverwatch,arcaneBallistaCounterValue,usesArcaneBallista,arcaneBallistaExhausted,arcaneBallistaError,exhaustArcaneBallista,readyArcaneBallista,preserveArcaneBallista,basicDamageType,wardbladeBasic,resolveWardbladeBasic,equipment:Object.freeze(equipment),etchedWeaponAttack,etchedEquipmentAttack,unetchedRecurveBow1061,paidRecurveBowCards1061,paidRecurveBowCard1061,emberEquipmentFollowUp1061,etchedCardContinuation,watchtowerLongbowBonus,attackValue,preview,resolve,deepQuiverField,deepQuiverUsed,deepQuiverPlan,deepQuiverDamage,recordDeepQuiverAttack,preserveDeepQuiver,explosiveCrossbowField,crossbowError,crossbowCopy,crossbowUnloaded,twinBladesWeaponError,reloadError,reloadCrossbow,reloadableCrossbow,usesHeavyCrossbow,fireHeavyCrossbow,explosiveBoltPlan,crossbowCard,resolveExplosiveBolt,preserveExplosiveCrossbow});
});
