/* v10.74: shared state adapter for the v10.59 Enemy rules.
 * All durable state is JSON: source receipts on each Enemy, and sourced effects,
 * pieces and event receipts in game.enemyRules1074. The browser and room server
 * use the same mutations; animation and player choices stay in the UI adapter.
 */
(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const api=factory(node?require('./enemy-catalog-v1074.js'):root.ascEnemyCatalog1074,node?require('./enemy-abilities-v1074.js'):root.ascEnemyAbilities1074,node?require('./enemy-behavior-v1074.js'):root.ascEnemyBehavior1074,node?require('./status-rules-33627.js'):root.ascStatusRules33627,node?require('./battlefield-support-v1071.js'):root.ascBattlefieldSupport1071,node?require('./enemy-markers-v1074.js'):root.ascEnemyMarkers1074);
 if(node)module.exports=api;else root.ascEnemyWorld1074=api;
})(globalThis,function(C,A,B,S,Support,M){
'use strict';
const clone=x=>x==null?x:JSON.parse(JSON.stringify(x)),num=(x,d=0)=>Number.isFinite(Number(x))?Number(x):d;
const originalDamage=S.damage,body=S.body,pos=S.position;
const owlbearHunt=()=>typeof module==='object'&&module.exports?require('./q004-owlbear-hunt-1061.js'):globalThis.ascQ004OwlbearHunt1061;
const legendaryBastion=()=>typeof module==='object'&&module.exports?require('./aldric-legendary-bastion-1061.js'):globalThis.ascAldricLegendaryBastion1061;
const titanUnbound=()=>typeof module==='object'&&module.exports?require('./garruk-titan-unbound-1061.js'):globalThis.ascGarrukTitan1061;
const towerShield=()=>typeof module==='object'&&module.exports?require('./tower-shield-1061.js'):globalThis.ascTowerShield1061;
const q005Rules=()=>typeof module==='object'&&module.exports?require('./q005-supply-rules-1061.js'):globalThis.ascQ005Supply1061;
const q004Journal=()=>typeof module==='object'&&module.exports?require('./q004-scout-journal-1061.js'):globalThis.ascQ004ScoutJournal1061;
const healingRules=()=>typeof module==='object'&&module.exports?require('./healing-summons-rules-33627.js'):globalThis.ascHealingSummonsRules33627;
const firstVisitRules=()=>typeof module==='object'&&module.exports?require('./first-visit-rules-v1061.js'):globalThis.ascFirstVisit1061;
const movementRules=()=>typeof module==='object'&&module.exports?require('./search-shortcut-rules-1061.js'):globalThis.ascSearchShortcut1061;
const terrainRules=()=>typeof module==='object'&&module.exports?require('./merchant-terrain-rules-33627.js'):globalThis.ascMerchantTerrainRules33627;
const momentumRules=()=>typeof module==='object'&&module.exports?require('./garruk-reckless-momentum-1061.js'):globalThis.ascGarrukRecklessMomentum1061;
const twinfangFlurry=()=>typeof module==='object'&&module.exports?require('./twinfang-flurry-1061.js'):globalThis.ascTwinfangFlurry1061;
const shadowfangFadeAway=()=>typeof module==='object'&&module.exports?require('./shadowfang-fade-away-1061.js'):globalThis.ascShadowfangFadeAway1061;
const quickStrikeRules=()=>typeof module==='object'&&module.exports?require('./quick-strike-rules-1061.js'):globalThis.ascQuickStrike1061;
const heroAttacks=()=>typeof module==='object'&&module.exports?require('./enemy-hero-attack-v1074.js'):globalThis.ascEnemyHeroAttack1074;
const firstForgeMasterCraft1061=()=>typeof module==='object'&&module.exports?require('./first-forge-master-craft-1061.js'):globalThis.ascFirstForgeMasterCraft1061;
const wandShadows=()=>typeof module==='object'&&module.exports?require('./wand-shadows-1061.js'):globalThis.ascWandShadows1061;
const directions={N:[0,-1,'S'],E:[1,0,'W'],S:[0,1,'N'],W:[-1,0,'E']};
const key=p=>p&&Number.isFinite(Number(p.x))&&Number.isFinite(Number(p.y))?Number(p.x)+','+Number(p.y):null;
const scope=g=>JSON.stringify([g?.campaign?.instanceId32537||'',g?.campaign?.currentQuest||'',g?.campaign?.day||0,g?.campaign?.questAttempt||'',g?.questTransitionAuthority33626?.epoch??g?.partyResourceEpoch1058??0]);
const phaseToken=g=>scope(g)+':round:'+num(g.round,1)+':Enemy';
const activeEnemyActivations=new WeakSet();
const militiaSpearField='militiaSpearBrace1061';
const militiaEnemyId=en=>en?.enemyUid1074||en?.roomEnemyId3301;
const militiaReceipt=g=>g?.[militiaSpearField]?.scope===scope(g)?g[militiaSpearField]:null;
function legacyMilitiaTarget(g,h){
 const state=body(g,h)?.equipmentLoot33612;
 const round=state?.braceRound;
 return Number.isSafeInteger(round)&&round>=1&&round<=Number(g.round)?militiaEnemyId(state.braceEnemy):null;
}
function clearLegacyMilitiaBrace(g,h){
 const state=body(g,h)?.equipmentLoot33612;
 if(state){delete state.braceEnemy;delete state.braceRound;}
}
function militiaSpearEntry(g,en,tileKey){
 if(!activeEnemyActivations.has(en)||num(en.hp)<=0)return;
 const enemy=uid(g,en);
 for(const hero of party(g)){
  if(num(body(g,hero)?.hp)<=0||!S.wearWeapon(g,hero,'EQ111')||key(pos(g,hero))!==tileKey)continue;
  const receipt=militiaReceipt(g)||(g[militiaSpearField]={scope:scope(g),targetsByHero:{}});
  const targets=receipt.targetsByHero[hero]??=[];
  if(!targets.includes(enemy))targets.push(enemy);
 }
}
function takeMilitiaSpearBrace(g,h,en){
 const enemy=militiaEnemyId(en);
 if(!enemy||!S.wearWeapon(g,h,'EQ111'))return 0;
 const receipt=militiaReceipt(g),targets=receipt?.targetsByHero?.[h];
 const ready=Array.isArray(targets)&&targets.includes(enemy),legacy=legacyMilitiaTarget(g,h)===enemy;
 if(!ready&&!legacy)return 0;
 if(legacy)clearLegacyMilitiaBrace(g,h);
 if(ready){
  const left=targets.filter(id=>id!==enemy);
  if(left.length)receipt.targetsByHero[h]=left;
  else delete receipt.targetsByHero[h];
  if(!Object.keys(receipt.targetsByHero).length)delete g[militiaSpearField];
 }
 return 1;
}
function preserveMilitiaSpearBrace(before,next,{phaseResult=false,freshAttempt=false}={}){
 const currentScope=scope(next),keep=!freshAttempt&&scope(before)===currentScope;
 const source=phaseResult?next:before,saved=keep?militiaReceipt(source):null;
 const targetsByHero={};
 let enemies;
 delete next[militiaSpearField];
 for(const hero of party(next)){
  const targets=saved?.targetsByHero?.[hero],legacy=keep?legacyMilitiaTarget(source,hero):null;
  clearLegacyMilitiaBrace(next,hero);
  if(!legacy&&(!Array.isArray(targets)||!targets.length))continue;
  enemies??=new Set(all(next).map(entry=>militiaEnemyId(entry.en)));
  const living=[...new Set([...(Array.isArray(targets)?targets:[]),legacy].filter(id=>id&&enemies.has(id)))];
  if(living.length)targetsByHero[hero]=living;
 }
 if(Object.keys(targetsByHero).length)next[militiaSpearField]={scope:currentScope,targetsByHero};
}

const closeGuardField='brigandineCloseGuard1061';
const closeGuardArmorId='EQ138';
const closeGuardEncounter=(g,en)=>JSON.stringify([en&&damageEncounterToken(en)||g.activeEncounter320?.token||scope(g)]);
const closeGuardLedger=g=>g?.[closeGuardField]?.scope===scope(g)?g[closeGuardField].byHero:null;
function legacyCloseGuard(g,hero){
 const gear=body(g,hero)?.equipmentLoot33612,c=g.campaign;
 const legacyEncounter=g.activeEncounter320?.token||`${c?.currentQuest||'QUEST'}:${c?.day??0}:${c?.questAttempt??c?.attempt??0}`;
 if(gear?.['eq138:enc']!==legacyEncounter)return null;
 const enemyId=militiaEnemyId(gear.closeGuardEnemy),round=gear.closeGuardRound;
 const pending=enemyId&&Number.isSafeInteger(round)&&round>0&&round<=Number(g.round);
 return pending?{enemy:String(enemyId),round,spent:false}:{enemy:null,round:Number(g.round),spent:true};
}
function saveLegacyCloseGuard(g,byEncounter,legacy){
 if(!legacy)return;
 const enemy=legacy.enemy&&find(g,legacy.enemy)?.en;
 byEncounter[closeGuardEncounter(g,enemy)]??=legacy;
}
function clearLegacyCloseGuard(g,hero){
 const gear=body(g,hero)?.equipmentLoot33612;
 if(!gear)return;
 delete gear['eq138:enc'];delete gear.closeGuardEnemy;delete gear.closeGuardRound;
}
function closeGuardEntry(g,en,tileKey){
 if(num(en?.hp)<=0)return;
 const round=Number(g.round);
 if(!Number.isSafeInteger(round)||round<1)return;
 for(const hero of party(g)){
  const unit=body(g,hero);
  if(g.equipped?.[hero]?.Armor!==closeGuardArmorId||num(unit?.hp)<=0||S.offBoard(unit)||key(pos(g,hero))!==tileKey)continue;
  const byHero=closeGuardLedger(g)||(g[closeGuardField]={scope:scope(g),byHero:{}}).byHero;
  const byEncounter=byHero[hero]??={};
  saveLegacyCloseGuard(g,byEncounter,legacyCloseGuard(g,hero));
  clearLegacyCloseGuard(g,hero);
  byEncounter[closeGuardEncounter(g,en)]??={enemy:uid(g,en),round,spent:false};
 }
}
function pendingCloseGuard(g,h,en){
 const enemy=militiaEnemyId(en);
 if(!enemy)return null;
 const saved=closeGuardLedger(g)?.[h]?.[closeGuardEncounter(g,en)]||legacyCloseGuard(g,h);
 return saved&&!saved.spent&&saved.enemy===String(enemy)&&saved.round===Number(g.round)?saved:null;
}
function closeGuardArmor(g,h,en,{armorSuppressed=false}={}){
 return Number(!armorSuppressed&&g.equipped?.[h]?.Armor===closeGuardArmorId&&num(body(g,h)?.hp)>0&&
  !!pendingCloseGuard(g,h,en));
}
function spendCloseGuard(g,h,en){
 const saved=pendingCloseGuard(g,h,en);if(!saved)return false;
 const byHero=closeGuardLedger(g)||(g[closeGuardField]={scope:scope(g),byHero:{}}).byHero;
 const byEncounter=byHero[h]??={};
 byEncounter[closeGuardEncounter(g,en)]={...saved,spent:true};
 clearLegacyCloseGuard(g,h);
 return true;
}
function preserveCloseGuard(before,next,{phaseResult=false,freshAttempt=false}={}){
 const keep=before&&!freshAttempt&&scope(before)===scope(next);
 const source=phaseResult?next:before,saved=keep?closeGuardLedger(source):null,byHero={};
 for(const hero of party(next)){
  const byEncounter=saved?.[hero]?clone(saved[hero]):{};
  saveLegacyCloseGuard(next,byEncounter,keep?legacyCloseGuard(source,hero):null);
  clearLegacyCloseGuard(next,hero);
  if(Object.keys(byEncounter).length)byHero[hero]=byEncounter;
 }
 if(Object.keys(byHero).length)next[closeGuardField]={scope:scope(next),byHero};else delete next[closeGuardField];
}

const stormwovenScope=g=>JSON.stringify([g.campaign?.instanceId32537||'',g.campaign?.currentQuest||'',g.campaign?.questAttempt||'',g.questTransitionAuthority33626?.epoch??g.partyResourceEpoch1058??0]);
const dragonfireField='dragonfireEmber1061';
function carriesDragonfire(g,hero){
 return party(g).includes(hero)&&(g.inventory?.[hero]||[]).some(row=>row?.kind==='loot'&&row.id==='LT147'&&Number(row.qty)>0);
}
function dragonfireAvailable(g,hero){
 const round=Number(g.round),scope=stormwovenScope(g);
 return carriesDragonfire(g,hero)&&Number(body(g,hero)?.hp)>0&&Number.isSafeInteger(round)&&round>0&&
  !Object.values(g[dragonfireField]||{}).some(prior=>prior?.scope===scope&&prior.round===round)&&
  !party(g).some(h=>Number(body(g,h)?.lt147r)===round);
}
function spendDragonfire(g,hero,enemyUid,eventId){
 if(!dragonfireAvailable(g,hero))return false;
 (g[dragonfireField]??={})[hero]={scope:stormwovenScope(g),round:Number(g.round),enemyUid,eventId:eventId||null};
 return true;
}
function resolveDragonfire(g,en,hero,attackDamage,eventId,options={}){
 const target=attackDamage>0&&num(en.hp)>0&&find(g,en,false);
 if(!target||!spendDragonfire(g,hero,target.uid,eventId))return null;
 const result=damageEnemy(g,en,1,{attackerId:hero,attackerKind:'hero',isAttack:false,equipmentRider1061:true},{...options,deepWounds:false});
 log(options,`Dragonfire Ember: ${hero} deals ${result.damage} additional damage to ${en.name}.`);
 return result;
}
function preserveDragonfire(before,after,{freshAttempt=false}={}){
 const saved={},scope=stormwovenScope(after);
 if(!freshAttempt&&before&&scope===stormwovenScope(before)){
  for(const [h,receipt] of Object.entries(before[dragonfireField]||{}))if(receipt?.scope===scope)saved[h]=clone(receipt);
  for(const h of party(before)){
   const legacy=Number(body(before,h)?.lt147r);
   if(!saved[h]&&Number.isSafeInteger(legacy)&&legacy>0)saved[h]={scope,round:legacy};
  }
 }
 if(Object.keys(saved).length)after[dragonfireField]=saved;else delete after[dragonfireField];
 for(const hero of party(after)){const unit=body(after,hero);if(unit)delete unit.lt147r;}
}
function stormwovenUsed(g,hero){
 const mark=g.stormwovenReprisal1061,round=Number(g.round);
 return mark?.scope===stormwovenScope(g)&&mark.round===round&&Array.isArray(mark.heroes)&&mark.heroes.includes(hero)||
  body(g,hero)?.equipmentLoot33612?.['eq090reprisal:round']===round;
}
function markStormwoven(g,hero,round=Number(g.round)){
 const current=g.stormwovenReprisal1061,scope=stormwovenScope(g);
 const heroes=current?.scope===scope&&current.round===round&&Array.isArray(current.heroes)?current.heroes:[];
 g.stormwovenReprisal1061={scope,round,heroes:[...new Set([...heroes,hero])]};
}
function preserveStormwoven(before,next,{freshAttempt=false}={}){
 const previous=before?.stormwovenReprisal1061;
 const scope=stormwovenScope(next);
 if(!freshAttempt&&previous?.scope===scope)next.stormwovenReprisal1061=clone(previous);
 else delete next.stormwovenReprisal1061;
 if(freshAttempt||before&&scope!==stormwovenScope(before))for(const hero of party(next)){
  const effects=body(next,hero)?.equipmentLoot33612;
  if(effects)delete effects['eq090reprisal:round'];
 }
}
const encounter=g=>String(g?.activeEncounter320?.token||scope(g));
function preserveTrailwise(before,next,{phaseResult=false,freshAttempt=false}={}){
 const sameAttempt=!freshAttempt&&scope(next)===scope(before);
 for(const hero of party(next)){
  const previous=body(before,hero)?.equipmentLoot33612,unit=body(next,hero);
  const appliedByWorker=phaseResult&&before.equipped?.[hero]?.Armor==='EQ085'&&
   unit.equipmentLoot33612?.eq085Enc===encounter(before);
  if(sameAttempt&&appliedByWorker)continue;
  for(const field of ['eq085Enc','eq085CombatEnc']){
   if(sameAttempt&&previous?.[field])(unit.equipmentLoot33612??={})[field]=previous[field];
   else if(unit.equipmentLoot33612)delete unit.equipmentLoot33612[field];
  }
 }
}
const aliases={Raider:'E001',Archer:'E002',Scout:'E004',Spearman:'E003',Assassin:'E004',Shaman:'E005',Captain:'E006',Wolf:'E020',DireWolf:'E021',Spider:'E022'};
function enemyId(en){for(const v of [en?.enemyId,en?.workbookId,en?.id,en?.cardId,en?.type])if(C.byId[v])return v;const name=String(en?.name||'').toLowerCase();return C.rows.find(r=>r.name.toLowerCase()===name)?.id||aliases[en?.type]||''}
const q011CoreField='q011ShamanCore1061';
function q011HighShaman(g,en){
 const campaign=g?.campaign;
 return campaign?.currentQuest==='Q011'&&campaign.activeEvent==='WE004'&&!campaign.downtime&&
  !campaign.campaignEnded&&g.phase!=='Defeat'&&enemyId(en)==='E019'&&
  !en.summoned1074&&!en.encounterToken&&!en.noXp1074&&!en.noLoot1074;
}
function awardQ011ShamanCore(g,en,hero,{beforeHp,source=g,log:writeLog}={}){
 if(!q011HighShaman(source,en)||!(Number(beforeHp)>0)||Number(en.hp)!==0||g[q011CoreField])return null;
 const node=typeof module==='object'&&module.exports;
 const stock=node?require('./masterworks-downtime-rules-1061.js'):globalThis.ascMasterworksDowntime1061;
 const recipes=node?require('./downtime-rules-33622.js'):globalThis.ascDowntimeRules33622;
 const itemId='LT095';
 if(!stock||recipes?.materialSupplyCount(g,itemId)!==1||firstVisitRules()?.purifiedTotemCore(g))return null;
 const eligible=party(g).filter(who=>num(body(g,who)?.hp)>0);
 const recipient=eligible.includes(hero)?hero:eligible[0];
 if(!recipient)return null;
 const transfer=stock.planMaterial(g,recipient,itemId,1);
 if(transfer.error)return null;
 g.lootDeck=transfer.lootDeck;
 (g.inventory??={})[recipient]=transfer.inventory;
 const receipt={itemId,hero:recipient,enemyId:String(en.roomEnemyId3301||en.enemyUid1074||'E019')};
 g[q011CoreField]=receipt;
 writeLog?.('Q011: Goblin High Shaman drops the Corrupted Totem Core.');
 return receipt;
}
function recordCraftingDefeat(g,en){
 const campaign=g?.campaign,source=C.byId[enemyId(en)];
 if(!campaign||!source||Number(en.hp)!==0||en.craftingDefeat1061||en.summoned1074||en.noXp1074||en.noLoot1074)return false;
 en.craftingDefeat1061=true;
 if(source.id==='E006'&&g.goblinSignalLocalBattles1061){
  const search=typeof module==='object'&&module.exports?require('./search-pack-cache-1061.js'):globalThis.ascSearchPackCache1061;
  search?.recordLocalSignalCaptainDefeat(g,en);
 }
 const names=Array.isArray(campaign.defeatedEnemyNames)?campaign.defeatedEnemyNames:(campaign.defeatedEnemyNames=[]);
 if(!names.includes(source.name))names.push(source.name);
 if(source.type==='Goblin'){
  const prior=Number(campaign.goblinDefeatCount)||0;
  campaign.goblinDefeatCount=Math.min(Number.MAX_SAFE_INTEGER,Math.max(0,Math.trunc(prior))+1);
 }
 return true;
}
function state(g){
 if(!g)return null;
 const current=scope(g),s=g.enemyRules1074;
 if(!s||s.scope!==current){
  const sovereignty=arcaneSovereigntyReceipt(g);
  g.enemyRules1074={version:'10.74',scope:current,sourceHash:C.source.sha256,sequence:0,pieces:[],effects:[],receipts:{},heroTokens:{},pending:[],
   ...(sovereignty?{arcaneSovereignty1061:sovereignty}:{})};
 }
 const out=g.enemyRules1074;out.pieces??=[];out.effects??=[];out.receipts??={};out.heroTokens??={};out.pending??=[];if(M)out.pieces=M.reconcile(g,out.pieces);
 if(s?.scope===current&&!out.receipts.stormcleaverChain1061&&party(g).some(hero=>
  body(g,hero)?.equipmentLoot33612?.['eq018chain:round']===Number(g.round))){
  const turn=activeHeroTurn(g);
  if(turn)out.receipts.stormcleaverChain1061=turn;
 }
 return out;
}
function uid(g,en){if(en.enemyUid1074)return String(en.enemyUid1074);if(en.roomEnemyId3301)return String(en.roomEnemyId3301);if(!en.enemyUid1074)en.enemyUid1074='EN1074-'+(++state(g).sequence);return String(en.enemyUid1074)}
// v10.61 Locations: the first Enemy revealed at Cave Entrance keeps the
// bonus through the Round even if it leaves the Location.
function caveEnemyRevealed(g,tile,en){
 if(tile?.id!=='L012'||tile.revealed===false||num(en?.hp)<=0||state(g).caveEcho1061)return false;
 state(g).caveEcho1061={uid:uid(g,en),round:num(g.round,1)};
 return true;
}
function all(g,includeDead=false){const out=[];for(const [k,t] of Object.entries(g?.tiles||{}))for(const en of t?.enemies||[])if(includeDead||num(en.hp)>0)out.push({en,key:k,t,uid:uid(g,en)});return out}
function find(g,value,includeDead=true){return all(g,includeDead).find(q=>q.en===value||q.uid===String(value)||q.en.enemyUid1074===String(value)||q.en.roomEnemyId3301===String(value))||null}
function activeArcaneWardAt(g,origin){
 const ward=typeof module==='object'&&module.exports?require('./arcane-ward-1061.js'):globalThis.ascArcaneWard1061;
 return ward?.active(g)?.locationKey===origin;
}
function arcaneLocation(g,origin){
 const tile=g.tiles?.[origin];
 if(!tile||tile.revealed===false||tile.unrevealed||tile.faceDown)return false;
 const round=Number(g.round||1);
 return Number(tile.arcaneUntilRound||0)>=round||Number(tile.tempArcane33612UntilRound||0)>=round||
  activeArcaneWardAt(g,origin);
}
const starfallStaff1061=(()=>{
 const op='STARFALL_STAFF_1061',field='starfallStaff1061',marker='tempArcane33612UntilRound';
 const currentEncounter=g=>g.activeEncounter320?.token||
  `${g.campaign?.currentQuest||'QUEST'}:${g.campaign?.day??0}:${g.campaign?.questAttempt??g.campaign?.attempt??0}`;
 const ready=(g,hero)=>{
  const unit=body(g,hero),store=g?.[field];
  if(g?.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded||!party(g).includes(hero)||
     !(Number(unit?.hp)>0)||S.offBoard(unit)||S.has(unit,'Stunned')||!S.wearWeapon(g,hero,'EQ120'))return null;
  const encounter=currentEncounter(g);
  const gear=typeof module==='object'&&module.exports?require('./equipment-instances-1061.js'):globalThis.ascEquipmentInstances1061;
  const copy=gear.equippedAt(g,hero,'Weapon')?.instanceId??'EQ120';
  if(party(g).some(member=>body(g,member)?.equipmentLoot33612?.eq120Enc===encounter)||
     store?.scope===scope(g)&&store.uses?.[copy]?.includes(encounter))return null;
  return {encounter,copy,origin:key(pos(g,hero))};
 };
 function choices(g,hero){
  const available=ready(g,hero);
  if(!available)return [];
  const origin=g.tiles?.[available.origin];
  if(!origin||origin.revealed===false||origin.unrevealed||origin.faceDown)return [];
  return [...combustionDistances1061(g,hero,2).keys()].map(tileKey=>{
   const tile=g.tiles[tileKey],count=(tile.enemies||[]).filter(enemy=>Number(enemy.hp)>0).length;
   return {tileKey,label:tile.name,count};
  });
 }
 function cast(g,hero,claim,{roll,commandId,log:write=()=>{}}={}){
  const available=ready(g,hero);
  if(!available||available.copy!==claim.copy||available.encounter!==claim.encounter||available.origin!==claim.origin||
     !choices(g,hero).some(row=>row.tileKey===claim.tileKey))return {error:'Choose an in-range Location with the current Starfall Staff.'};
  if(!Number.isInteger(roll)||roll<1||roll>6)return {error:'Starfall requires one six-sided die result.'};
  const tile=g.tiles[claim.tileKey],bonus=6+Number(firstForgeMasterCraft1061()?.modifier(g,hero,'attack')||0);
  const targets=all(g).filter(row=>row.key===claim.tileKey).map(row=>({...row,armor:effectiveEnemyArmor(g,row.en)}));
  if(g[field]?.scope!==scope(g))g[field]={scope:scope(g),uses:{}};
  (g[field].uses[available.copy]??=[]).push(available.encounter);
  write(`Starfall Staff — Starfall: d6 ${roll} + Weapon Bonus ${bonus}.`);
  const enemyDamage=targets.map(({en,uid,armor})=>{
   const hpBefore=Number(en.hp),amount=Math.max(0,roll+bonus-armor);
   const hit=damageEnemy(g,en,amount,{attackerId:hero,isAttack:false,eventId:`${commandId}:${uid}`},{log:write});
   if(hit.damage)write(`Starfall Staff — Starfall: ${en.name} suffers ${hit.damage} damage.`);
   return {enemyId:uid,tileBefore:claim.tileKey,tileAfter:find(g,en)?.key??claim.tileKey,
    hpBefore,hpAfter:Number(en.hp),removed:hit.defeated};
  });
  tile[marker]=Math.max(Number(tile[marker]||0),Number(g.round)+1);
  write(`${tile.name} becomes an Arcane Location through the end of the next round.`);
  return {cost:0,starfall:{roll,bonus,tileKey:claim.tileKey,throughRound:tile[marker]},enemyDamage,enemyChanged1074:true};
 }
 function preserve(before,next,{freshAttempt=false}={}){
  const old=before?.[field];
  if(!freshAttempt&&old?.scope===scope(next))next[field]=clone(old);else delete next[field];
  for(const [tileKey,tile] of Object.entries(next.tiles||{})){
   const throughRound=before?.tiles?.[tileKey]?.[marker];
   if(!freshAttempt&&scope(before)===scope(next)&&before?.tiles?.[tileKey]?.id===tile.id&&Number(throughRound)>=Number(next.round))
    tile[marker]=throughRound;
   else delete tile[marker];
  }
 }
 return {op,ready,choices,cast,preserve};
})();
function physicalAreaEquipment1061({op,id,weapon,ability,field,reach,amount,receipt,legacyUse}){
 const label=weapon+' — '+ability;
 function ready(g,hero){
  const unit=body(g,hero),store=g?.[field];
  if(g?.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded||!party(g).includes(hero)||
     !(Number(unit?.hp)>0)||S.offBoard(unit)||S.has(unit,'Stunned')||!S.wearWeapon(g,hero,id))return null;
  const origin=key(pos(g,hero)),tile=g.tiles?.[origin];
  if(!tile||tile.revealed===false||tile.unrevealed||tile.faceDown)return null;
  const locations=reach?combustionDistances1061(g,hero,reach).keys():[origin];
  const enemies=[...locations].flatMap(location=>g.tiles[location].enemies||[])
   .filter(enemy=>Number(enemy.hp)>0);
  if(!enemies.length)return null;
  const encounter=healingRules()?.rallyingEncounter(g);
  const oldUse=g.activeEncounter320?.token||
   `${g.campaign?.currentQuest||'QUEST'}:${g.campaign?.day??0}:${g.campaign?.questAttempt??g.campaign?.attempt??0}`;
  if(!encounter||store?.scope===scope(g)&&store.uses?.includes(encounter)||
     legacyUse&&party(g).some(member=>body(g,member)?.equipmentLoot33612?.[legacyUse]===oldUse))return null;
  const gear=typeof module==='object'&&module.exports?require('./equipment-instances-1061.js'):globalThis.ascEquipmentInstances1061;
  const copy=gear.equippedAt(g,hero,'Weapon')?.instanceId??id;
  return {copy,encounter,origin,targets:enemies.map(enemy=>String(enemy.roomEnemyId3301||uid(g,enemy)))};
 }
 function cast(g,hero,claim,{commandId,d6=()=>1+Math.floor(Math.random()*6),log:write=()=>{}}={}){
  const available=ready(g,hero);
  if(!available||available.copy!==claim.copy||available.encounter!==claim.encounter||available.origin!==claim.origin||
     JSON.stringify(available.targets)!==JSON.stringify(claim.targets)){
   return {error:`Choose ${ability} with the current ${weapon} and ${reach?'in-range':'local'} Enemies.`};
  }
  const store=g[field]?.scope===scope(g)?g[field]:(g[field]={scope:scope(g),uses:[]});
  store.uses.push(available.encounter);
  const targets=available.targets.map(enemyId=>({enemyId,...find(g,enemyId)}));
  const enemyDamage=targets.map(({enemyId,en,key:location})=>{
   const hpBefore=Number(en.hp),options={log:write};
   const hit=damageEnemy(g,en,amount,{attackerId:hero,attackerKind:'hero',isAttack:false,equipmentRider1061:true,
    damageType:'Physical',eventId:`${commandId}:${enemyId}`},options);
   if(hit.damage)write(`${label}: ${en.name} suffers ${hit.damage} Physical Damage.`);
   if(Number(en.hp)>0&&!S.has(en,'Knocked Down')&&damageCondition(g,en,'Knocked Down',options,d6))
    write(`${label}: ${en.name} becomes Knocked Down.`);
   return {enemyId,tileBefore:location,tileAfter:find(g,en)?.key??location,
    hpBefore,hpAfter:Number(en.hp),removed:hit.defeated};
  });
  return {cost:0,[receipt]:{tileKey:available.origin},enemyDamage,enemyChanged1074:true};
 }
 function preserve(before,next,{freshAttempt=false}={}){
  const old=before?.[field];
  if(!freshAttempt&&old?.scope===scope(next))next[field]=clone(old);
  else delete next[field];
 }
 return {op,ready,cast,preserve};
}
const earthshatter1061=physicalAreaEquipment1061({
 op:'WORLDSPLITTER_EARTHSHATTER_1061',id:'EQ020',weapon:'Worldsplitter',ability:'Earthshatter',
 field:'earthshatter1061',amount:4,receipt:'earthshatter',legacyUse:'eq020Enc'
});
const earthquake1061=physicalAreaEquipment1061({
 op:'TITANS_MAUL_EARTHQUAKE_1061',id:'EQ027',weapon:'Titan’s Maul',ability:'Earthquake',
 field:'earthquake1061',amount:3,reach:1,receipt:'earthquake'
});
const fallingStarLongbow1061=(()=>{
 const op='FALLING_STAR_LONGBOW_1061',field='fallingStarLongbow1061';
 function ready(g,hero){
  const unit=body(g,hero),store=g?.[field];
  if(g?.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded||!party(g).includes(hero)||
     !(Number(unit?.hp)>0)||S.offBoard(unit)||S.has(unit,'Stunned')||!S.wearWeapon(g,hero,'EQ051'))return null;
  const origin=key(pos(g,hero)),tile=g.tiles?.[origin];
  if(!tile||tile.revealed===false||tile.unrevealed||tile.faceDown)return null;
  const encounter=healingRules()?.rallyingEncounter(g);
  const oldUse=g.activeEncounter320?.token||
   `${g.campaign?.currentQuest||'QUEST'}:${g.campaign?.day??0}:${g.campaign?.questAttempt??g.campaign?.attempt??0}`;
  if(!encounter||store?.scope===scope(g)&&store.uses?.includes(encounter)||
     party(g).some(member=>body(g,member)?.equipmentLoot33612?.eq051Enc===oldUse))return null;
  const gear=typeof module==='object'&&module.exports?require('./equipment-instances-1061.js'):globalThis.ascEquipmentInstances1061;
  return {copy:gear.equippedAt(g,hero,'Weapon')?.instanceId??'EQ051',encounter,origin};
 }
 function choices(g,hero){
  if(!ready(g,hero))return [];
  return [...combustionDistances1061(g,hero,2).keys()].map(tileKey=>{
   const tile=g.tiles[tileKey];
   const targets=(tile.enemies||[]).filter(enemy=>Number(enemy.hp)>0).map(enemy=>String(enemy.roomEnemyId3301||uid(g,enemy)));
   return {tileKey,label:tile.name,targets};
  });
 }
 function cast(g,hero,claim,{commandId,log:write=()=>{}}={}){
  const available=ready(g,hero);
  const selected=choices(g,hero).find(row=>row.tileKey===claim.tileKey);
  if(!available||available.copy!==claim.copy||available.encounter!==claim.encounter||available.origin!==claim.origin||
     !selected||JSON.stringify(selected.targets)!==JSON.stringify(claim.targets)){
   return {error:'Choose an in-range Location with the current Starfall Longbow.'};
  }
  const store=g[field]?.scope===scope(g)?g[field]:(g[field]={scope:scope(g),uses:[]});
  store.uses.push(available.encounter);
  const targets=selected.targets.map(enemyId=>({enemyId,en:find(g,enemyId).en}));
  const enemyDamage=targets.map(({enemyId,en})=>{
   const hpBefore=Number(en.hp);
   const hit=damageEnemy(g,en,4,{attackerId:hero,attackerKind:'hero',isAttack:false,equipmentRider1061:true,
    damageType:'Radiant',eventId:`${commandId}:${enemyId}`},{log:write});
   if(hit.damage)write(`Starfall Longbow — Falling Star: ${en.name} suffers ${hit.damage} Radiant Damage.`);
   return {enemyId,tileBefore:selected.tileKey,tileAfter:find(g,en)?.key??selected.tileKey,
    hpBefore,hpAfter:Number(en.hp),removed:hit.defeated};
  });
  return {cost:0,fallingStar:{tileKey:selected.tileKey},enemyDamage,enemyChanged1074:true};
 }
 function preserve(before,next,{freshAttempt=false}={}){
  const old=before?.[field];
  if(!freshAttempt&&old?.scope===scope(next))next[field]=clone(old);
  else delete next[field];
 }
 return {op,ready,choices,cast,preserve};
})();
const arcaneFocusCards1061=Object.freeze({'H004-001':'Vaelis','H004-002':'Vaelis','H004-003':'Vaelis','H002-006':'Lyra'});
function wearsArcaneLens1061(g,hero){
 return Array.isArray(g.equipped?.[hero]?.Accessory)&&g.equipped[hero].Accessory.includes('EQ106');
}
function arcaneFocusDamage1061(g,attack,source){
 const hero=attack.attackerId,owner=arcaneFocusCards1061[source?.id];
 if(owner!==hero||typeof source?.uid!=='string'||!source.uid||!wearsArcaneLens1061(g,hero)||
    attack.attackerKind!=='hero'||attack.grant||attack.equipmentRider1061||
    !(source.missileFollowUp?source.id==='H004-002'&&attack.isAttack===false:attack.isAttack===true)||
    g.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded||!party(g).includes(hero)||
    num(body(g,hero)?.hp)<=0||S.offBoard(body(g,hero)))return 0;
 return Number(arcaneLocation(g,key(pos(g,hero))));
}
function arcaneMissileOrigin(g,hero,origin=key(pos(g,hero))){
 return hero==='Vaelis'&&arcaneLocation(g,origin)?origin:null;
}
function arcaneSovereigntyReceipt(g){
 const receipt=g?.enemyRules1074?.arcaneSovereignty1061;
 return receipt&&receipt.scope===stormwovenScope(g)?receipt:null;
}
function arcaneSovereigntyUsed(g){
 return arcaneSovereigntyReceipt(g)?.round===Number(g?.round);
}
function preserveArcaneSovereignty(before,next,{freshAttempt=false}={}){
 const receipt=arcaneSovereigntyReceipt(before);
 if(!freshAttempt&&receipt?.scope===stormwovenScope(next))state(next).arcaneSovereignty1061=clone(receipt);
 else if(next.enemyRules1074)delete next.enemyRules1074.arcaneSovereignty1061;
}
function arcaneMissileSovereignty(g,hero,card){
 if(hero!=='Vaelis'||g?.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded||
    Number(g.levels?.[hero]||1)<13||arcaneSovereigntyUsed(g)||card?.id!=='H004-002'||
    card._free3360||Number(card.cost)!==1||typeof card.uid!=='string'||!card.uid||/^RUNICECHO-/.test(card.uid))return null;
 const origin=key(pos(g,hero)),tile=g.tiles?.[origin];
 return tile&&tile.revealed!==false&&!tile.unrevealed&&!tile.faceDown&&!arcaneLocation(g,origin)?origin:null;
}
function useArcaneMissileSovereignty(g,hero,card){
 if(!arcaneMissileSovereignty(g,hero,card))return false;
 state(g).arcaneSovereignty1061={scope:stormwovenScope(g),round:Number(g.round),cardId:card.id,cardUid:card.uid};
 return true;
}
function arcaneMissileTarget(g,origin,enemy){
 const target=find(g,enemy,false);
 return !!target&&target.t.revealed!==false&&!target.t.unrevealed&&!target.t.faceDown&&!S.isConcealed(target.en)&&
  (target.key===origin||openRevealedConnection(g,origin,target.key));
}
function party(g){return (g.partyHeroes||['Aldric','Lyra','Seraphine']).filter(h=>body(g,h))}
function enemyHeroDamageRecipients1061(g,enemy){
 const round=Number(g.round),history=enemy?.heroDamageRecipients1061;
 const recipients=new Set(history?.round===round&&Array.isArray(history.heroes)?history.heroes:[]);
 // An older save records one actual recipient. Any earlier recipients are unknown.
 if(enemy?.damagedHeroRound===round)recipients.add(enemy.lastDamagedHero);
 return party(g).filter(hero=>recipients.has(hero));
}
function rememberEnemyHeroDamage1061(g,enemy,hero,dealt){
 if(!enemy||!(dealt>0)||!party(g).includes(hero))return;
 const heroes=enemyHeroDamageRecipients1061(g,enemy);
 if(!heroes.includes(hero))heroes.push(hero);
 enemy.heroDamageRecipients1061={round:Number(g.round),heroes};
}
function divineSmiteIgnoresArmor1061(enemy){
 const printed=C.get(enemyId(enemy));
 const type=printed?.type??enemy?.enemyType??enemy?.type;
 const traits=printed?.traits??enemy?.traits;
 return /\b(?:Undead|Demon|Corrupted)\b/i.test([type,traits].flat().join(' '));
}
function rememberSourcedEnemyHeroDamage1061(g,source,effect,dealt){
 if(source&&effect.hazard!==true&&effect.sourceId===enemyId(source)&&
    typeof effect.ability==='string'&&effect.ability.startsWith(`${effect.sourceId}.`)){
  rememberEnemyHeroDamage1061(g,source,effect.targetId,dealt);
 }
}
function avengingLightQualified1061(g,enemy){
 return enemyHeroDamageRecipients1061(g,enemy).some(hero=>hero!=='Seraphine');
}
function buffs(g,target,stat,versusHeroId){const byName=new Map();for(const e of state(g).effects){if(e.type!=='buff'||e.stat!==stat||e.targetId!==target&&e.targetUid!==target||e.versusHeroId&&e.versusHeroId!==versusHeroId)continue;byName.set(e.stackingKey||e.ability,num(e.amount))}return [...byName.values()].reduce((a,b)=>a+b,stat==='armor'?legendaryBastion()?.armor(g,target)||0:0)}
function activeHeroEffect(g,h,e){
 return e.targetId===h&&(e.duration!=='endCurrentHeroActivation'||e.round===Number(g.round||1)&&
  e.appliedHeroToken===(body(g,h)?.statusActivation33627?.start??S.activationToken(g,h)));
}
function heroEffects(g,h,type){return state(g).effects.filter(e=>(!type||e.type===type)&&activeHeroEffect(g,h,e))}
function movementEnded(g,h){
 const store=g?.enemyRules1074;
 return body(g,h)?.movementEndedRound===Number(g?.round||1)||!!(store?.scope===scope(g)&&Array.isArray(store.effects)&&
  store.effects.some(e=>e.type==='endMovement'&&activeHeroEffect(g,h,e)));
}
function edges(g,k){const t=g.tiles[k],[x,y]=k.split(',').map(Number),out=[];for(const [d,[dx,dy,op]] of Object.entries(directions)){const to=(x+dx)+','+(y+dy),dest=g.tiles[to];if(!dest)continue;const left=t.edges?.[d],right=dest.edges?.[op];const blocked=!left||!right||left?.blocked||right?.blocked;out.push({key:to,blocked:!!blocked,fractured:!!(left?.fractured||right?.fractured),flooded:!!(dest.c56Flood||left?.flooded),mirage:!!(dest.c56Mirage||left?.mirage)});}return out}
function steelDaggerEquipped(g,hero){
 const slots=g?.equipped?.[hero];
 return (slots?.Weapon==='EQ038'||slots?.Offhand==='EQ038')&&!S.has(body(g,hero),'Disarmed');
}
function equipmentMeleeReachRange(g,h){
 const id=g.equipped?.[h]?.Weapon;
 if(!id||!S.wearWeapon(g,h,id))return 0;
 if(id==='EQ031'||id==='EQ035')return 2;
 return ['EQ029','EQ030','EQ033','EQ111','EQ124','EQ132'].includes(id)?1:0;
}
function equipmentMeleeReachWeapon(g,h){
 return equipmentMeleeReachRange(g,h)?g.equipped[h].Weapon:null;
}
function openRevealedConnection(g,from,to){
 const origin=g.tiles?.[from],destination=g.tiles?.[to];
 if(!origin||!destination||destination.revealed===false||destination.unrevealed||destination.faceDown||
    destination.sealed||destination.gateLocked||!edges(g,from).some(edge=>edge.key===to&&!edge.blocked&&!edge.fractured))return false;
 const [x,y]=from.split(',').map(Number);
 const [direction,[,,opposite]]=Object.entries(directions).find(([, [dx,dy]])=>key({x:x+dx,y:y+dy})===to);
 const pair=[`${from}>${to}`,`${to}>${from}`,`${from}|${to}`,`${to}|${from}`];
 return origin.edges?.[direction]?.open!==false&&destination.edges?.[opposite]?.open!==false&&
  !pair.some(edge=>g.blockedConnections?.[edge]||g.campaign?.blockedConnections?.[edge]);
}
function infernoTargets1061(g,hero){
 const origin=key(pos(g,hero));
 return all(g).filter(({key:site})=>site===origin||openRevealedConnection(g,origin,site));
}
function flameWaveTargets1061(g){
 const origin=key(pos(g,'Malachar'));
 return all(g).filter(row=>row.key===origin);
}
function throwingKnifeTargets1061(g){
 const hero='Lyra',origin=key(pos(g,hero)),tile=g.tiles?.[origin];
 if(!tile)return [];
 const light=typeof module==='object'&&module.exports?require('./lighting-loot-rules-1061.js'):globalThis.ascLightingLoot1061;
 return all(g,false).filter(row=>openRevealedConnection(g,origin,row.key)&&!S.isConcealed(row.en)&&
  light.attackRange(g,hero,1,tile,row.t)>=1);
}
function corpseExplosionSite1061(g,hero,site){
 const selected=g.tiles?.[site],origin=key(pos(g,hero));
 if(hero!=='Mordren'||!g.tiles?.[origin]||!selected||selected.revealed===false||selected.unrevealed||selected.faceDown)return false;
 return site===origin||openRevealedConnection(g,origin,site)||edges(g,origin).some(({key:through})=>
  openRevealedConnection(g,origin,through)&&openRevealedConnection(g,through,site));
}
function openRevealedDistances1061(g,origin,maxDistance){
 if(!g.tiles?.[origin])return new Map();
 const distances=new Map([[origin,0]]);
 for(const [location,distance] of distances){
  if(distance>=maxDistance)continue;
  for(const edge of edges(g,location)){
   if(!distances.has(edge.key)&&openRevealedConnection(g,location,edge.key))distances.set(edge.key,distance+1);
  }
 }
 return distances;
}
function quickShotTargets1061(g,hero){
 const origin=key(pos(g,hero)),from=g.tiles?.[origin];
 if(hero!=='Rowan'||!from||from.revealed===false||from.unrevealed||from.faceDown)return [];
 const light=typeof module==='object'&&module.exports?require('./lighting-loot-rules-1061.js'):globalThis.ascLightingLoot1061;
 const range=3,targets=[];
 for(const [location,dist] of openRevealedDistances1061(g,origin,range)){
  const t=g.tiles[location];
  if(dist>light.attackRange(g,hero,range,from,t))continue;
  for(const en of t.enemies||[]){
   if(num(en.hp)>0&&!S.isConcealed(en))targets.push({en,t,key:location,dist});
  }
 }
 return targets;
}
function rowanRangedAreaSites1061(g,hero){
 const origin=key(pos(g,hero)),from=g.tiles?.[origin];
 if(hero!=='Rowan'||!from||from.revealed===false||from.unrevealed||from.faceDown)return [];
 const light=typeof module==='object'&&module.exports?require('./lighting-loot-rules-1061.js'):globalThis.ascLightingLoot1061;
 const range=3,sites=[];
 for(const [k,dist] of openRevealedDistances1061(g,origin,range)){
  const t=g.tiles[k];
  if(dist<=light.attackRange(g,hero,range,from,t))sites.push({k,t,dist});
 }
 return sites;
}
function combustionDistances1061(g,hero,maxDistance=3){
 return openRevealedDistances1061(g,key(pos(g,hero)),maxDistance);
}
function lightningLanceTargets1061(g){
 const reachable=combustionDistances1061(g,'Malachar',3);
 return all(g).filter(({en,key})=>reachable.has(key)&&!S.isConcealed(en))
  .map(row=>({...row,dist:reachable.get(row.key)}));
}
function graveBurstSites1061(g,hero){
 const origin=key(pos(g,hero)),site=g.tiles?.[origin];
 return hero==='Mordren'&&site&&site.revealed!==false&&!site.unrevealed&&!site.faceDown?
  combustionDistances1061(g,hero,2):new Map();
}
function equipmentMeleeReachTarget(g,h,to){
 const from=key(pos(g,h)),destination=g.tiles?.[to],range=equipmentMeleeReachRange(g,h);
 if(!range||!destination||destination.revealed===false||destination.unrevealed||destination.faceDown)return false;
 if(range===1)return from===to||openRevealedConnection(g,from,to);
 const origin=g.tiles?.[from];
 if(!origin||origin.revealed===false||origin.unrevealed||origin.faceDown)return false;
 return openRevealedDistances1061(g,from,range).has(to);
}
function oakQuarterstaffTarget(g,h,to){
 return equipmentMeleeReachWeapon(g,h)==='EQ124'&&equipmentMeleeReachTarget(g,h,to);
}
const objectiveKinds={Q012:'Ritual',Q015:'Ritual',Q018:'Ritual',Q021:'Ritual',Q024:'Crown Ward',Q025:'Relay',Q027:'Relay Anchor',Q030:'Chain Lock',Q031:'Assembly Line',Q033:'Forge Node',Q036:'Mountain Ward',Q039:'Root Vein',Q042:'Thorn Ward',Q045:'Feeding Root',Q048:'Bloom Root',Q051:'Bell Lock',Q054:'Choir Bell',Q057:'Chain Anchor',Q060:'Deep Chain',Q063:'Solar Seal',Q066:'Mirror Ward',Q069:'Eclipse Anchor',Q072:'Solar Crown Ward'};
function questState(g){const c=g.campaign||{},id=c.currentQuest;return [c.c56Quest,c.c34Quest,c.c2Quest,c.genericQuest,c.questRuntime,c.questState,g.questRuntime,g.questState].find(x=>x&&(!x.id||x.id===id))||{}}
function q010BallistaShot(g,index){
 const q=g?.campaign?.genericQuest,hp=Number(q?.counters?.ballistas?.[index]);
 if(g?.campaign?.currentQuest!=='Q010'||g.campaign.downtime||q?.resolved||!q?.flags?.q010Setup||
    ![0,1].includes(index)||!Number.isFinite(hp)||hp<=0)return null;
 const revealed=Object.entries(g.tiles||{}).filter(([,tile])=>tile&&tile.revealed!==false&&!tile.unrevealed&&!tile.faceDown);
 const sourceKey=revealed.find(([,tile])=>tile.id==='L020')?.[0];
 if(!sourceKey)return null;
 const tiles=Object.fromEntries(revealed.map(([tileKey])=>[tileKey,{edges:edges(g,tileKey)}]));
 const heroes=party(g).map(hero=>normalHero(g,hero));
 const targets=B.legalHeroes({tiles,heroes}).map(({id:victim})=>{
  const victimKey=key(pos(g,victim));
  return {victim,victimKey,distance:B.distance({tiles},sourceKey,victimKey)};
 }).sort((a,b)=>a.distance-b.distance);
 const target=targets[0];
 if(!target||target.distance>3)return null;
 const sourceId=`Q010.FortressGate.Ballista.${index+1}`;
 return {...target,index,sourceId,sourceKey,hitId:`${phaseToken(g)}:${sourceId}`};
}
const q010FortressAttackOp='Q010_ATTACK_FORTRESS_1061';
function q010FortressTargets(g){
 const c=g?.campaign,q=c?.genericQuest;
 if(c?.currentQuest!=='Q010'||c.downtime||c.campaignEnded||(c.questStatus?.Q010??'Available')!=='Available'||
    q?.id!=='Q010'||q.resolved||!q.flags?.q010Setup)return [];
 const {ballistas,gateHp,gateDefense}=q.counters||{};
 if(!Array.isArray(ballistas)||ballistas.length!==2||
    ballistas.some(hp=>!Number.isSafeInteger(hp)||hp<0||hp>8)||
    !Number.isSafeInteger(gateHp)||gateHp<0||gateHp>12)return [];
 const targets=ballistas.map((hp,index)=>({id:'ballista-'+(index+1),name:'Ballista '+(index+1),hp,armor:2,index}));
 targets.push({id:'gate',name:'Fortress Gate',hp:gateHp,armor:ballistas.every(hp=>!hp)||gateDefense===2?2:4});
 return targets.filter(target=>target.hp>0);
}
function settleObjectVolatileMagic1061(g,hero,unit,options){
 delete g.reinforcedVolatile1061;
 const damageOptions={ownEffectHero1061:hero,damageSource1061:'Volatile Magic',log:options.log};
 if(options.damageHero)options.damageHero(hero,1,'Volatile Magic',damageOptions);
 else{
  const recoil=S.heroDamage(g,hero,1,damageOptions);
  if(recoil)log(options,`Volatile Magic: ${hero} suffers ${recoil} damage.`);
 }
 if(num(unit.hp)<=0){
  unit.actions=0;
  S.markHeroDefeated(g,hero);
 }
}
function q010AttackFortress(g,hero,{tileKey,targetId}={},options={}){
 const {turnHero=g?.activeHero,pending=false,commandId}=options,unit=body(g,hero);
 if(g?.phase!=='Hero Phase'||hero!==turnHero||!party(g).includes(hero)||num(unit?.hp)<=0||g.passedHeroes32521?.[hero])
  return {error:'Attack the Fortress defenses during your active Hero turn.'};
 if(pending)return {error:'Resolve the current effect before attacking the Fortress defenses.'};
 const blocked=S.actionError(unit);
 if(blocked)return {error:blocked};
 const site=revealedLocationKey(g,'L020');
 if(!site||tileKey!==site||key(pos(g,hero))!==site)return {error:'Go to the revealed Goblin Fortress Gate to attack its defenses.'};
 const target=q010FortressTargets(g).find(target=>target.id===targetId);
 if(!target)return {error:'Choose a standing Fortress Gate or Ballista.'};
 if(num(unit.actions)-num(unit.attackOnlyActions)<1)return {error:'Attacking the Fortress defenses requires 1 general Action.'};

 const gear=heroAttacks(),weaponId=g.equipped?.[hero]?.Weapon;
 const attack={attackerId:hero,attackerKind:'hero',isAttack:true,weaponAttack:true,weaponId};
 if(gear.crossbowUnloaded(g,hero))return {error:gear.reloadError(g,hero)};
 const arcaneBallista=gear.usesArcaneBallista(g,hero,attack);
 if(arcaneBallista&&gear.arcaneBallistaExhausted(g,hero))return {error:gear.arcaneBallistaError};
 const bow=typeof module==='object'&&module.exports?require('./world-tree-bow-1061.js'):globalThis.ascWorldTreeBow1061;
 if(bow?.pending(g,hero))return {error:'Choose a Living Arrow mode before taking an Action.'};
 if(!recordWargHunterAttack(g,attack,commandId))return {error:wargHunterSlowReload};
 const volatileMagic=S.takeVolatileMagic1061(g,hero);
 const wasConcealed=S.isConcealed(unit);
 const {attackValue,breakdown}=gear.resolve(g,hero,{key:site});
 if(!Number.isFinite(attackValue))return {error:'The current Hero Attack value is unavailable.'};
 gear.fireHeavyCrossbow(g,hero,attack);
 if(arcaneBallista)gear.exhaustArcaneBallista(g,hero);
 if(wasConcealed)log(options,`CONCEALMENT: ${hero} attacks and loses Hidden and Stealth.`);
 const totem=encounterEffects()?.markShamanicTotemAttack?.(g);
 if(totem)log(options,'Shamanic Totem: the party’s first Hero Attack this Round suffers −1 Attack.');
 const attackAfterTotem=attackValue-Number(!!totem);
 const armor=arcaneBallista?0:target.armor;
 const etching=gear.etchedWeaponAttack(g,hero,{tileKey:site,basic:true});
 const damage=Math.min(target.hp,Math.max(1,attackAfterTotem-armor)+Number(!!etching)),afterHp=target.hp-damage;
 const q=g.campaign.genericQuest,c=q.counters;
 unit.actions--;
 q.flags.q010AttackScope1061=scope(g);
 if(target.index==null)c.gateHp=afterHp;
 else c.ballistas[target.index]=afterHp;
 log(options,`Q010: ${hero} attacks ${target.name}: ${attackAfterTotem} Attack against ${armor} Armor${arcaneBallista?' (Arcane Bolt)':''} deals ${damage} damage (${afterHp} Health remains).`);
 let enemyChanged1074=false;
 const spawn=(enemyId,count)=>{
  if(apply(g,{type:'spawn',enemyId,count,key:site,sourceId:'Q010'},options))enemyChanged1074=true;
 };
 if(target.index!=null&&afterHp===0){
  spawn('E002',1);
  if(!c.ballistaRepairUsed&&all(g).some(row=>enemyId(row.en)==='E016')){
   c.ballistaRepairUsed=true;
   c.ballistaRepairPending=target.index;
   log(options,'Q010 FIELD REPAIRS: the Siege Engineer may restore the first destroyed Ballista after the next Enemy Phase.');
  }
  if(c.ballistas.every(hp=>!hp)){
   c.gateDefense=2;
   log(options,'Q010: both Ballistas are destroyed. Fortress Gate Armor drops to 2.');
  }
 }else if(target.id==='gate'){
  if(afterHp<=6&&!q.flags.gateReinforced){
   q.flags.gateReinforced=true;
   spawn('E015',1);
   spawn('E018',2);
   log(options,'Q010 FORTRESS REINFORCEMENTS: the Goblin Champion and two Bodyguards spawn.');
  }
  if(afterHp===0)log(options,'Q010: the Fortress Gate is destroyed. Gate Reinforcements stop.');
 }
 if(volatileMagic)settleObjectVolatileMagic1061(g,hero,unit,options);
 return {cost:1,targetId,tileKey,attack:attackAfterTotem,armor,bannerBonus:breakdown.relic,
  beforeHp:target.hp,afterHp,damage,enemyChanged1074,...(etching?{etchedWeapon1061:etching}:{})};
}
function preserveQ010Fortress(before,next,{freshAttempt=false,phaseResult=false}={}){
 if(next?.campaign?.currentQuest!=='Q010')return;
 const prior=before?.campaign?.genericQuest,proposed=next.campaign.genericQuest;
 if(freshAttempt||scope(before)!==scope(next)||prior?.flags?.q010AttackScope1061!==scope(before)){
  if(proposed?.flags)delete proposed.flags.q010AttackScope1061;
  return;
 }
 const after=proposed?.id==='Q010'?proposed:next.campaign.genericQuest=clone(prior);
 const flags=after.flags??={};
 flags.q010Setup=true;
 flags.q010AttackScope1061=prior.flags.q010AttackScope1061;
 flags.gateReinforced=prior.flags.gateReinforced;
 const c=after.counters??={},saved=prior.counters,repair=saved.ballistaRepairPending;
 const repairDue=phaseResult&&next.round>before.round&&[0,1].includes(repair);
 const restores=repairDue&&all(next).some(row=>enemyId(row.en)==='E016');
 c.gateHp=saved.gateHp;
 c.ballistaRepairUsed=saved.ballistaRepairUsed;
 c.ballistas=[...saved.ballistas];
 c.gateDefense=saved.gateDefense;
 c.ballistaRepairPending=repairDue?-1:repair;
 if(restores){c.ballistas[repair]=8;c.gateDefense=4;}
}
function objectives(g){
 const c=g.campaign||{},id=c.currentQuest,rows=[],seen=new Set(),byLoc={};for(const [k,t] of Object.entries(g.tiles||{}))byLoc[t.id]=k;
 const add=(o,k,rawId)=>{if(!o||typeof o!=='object')return;const ident=String(rawId||o.id||o.loc||k);if(seen.has(ident))return;seen.add(ident);rows.push({...o,id:ident,key:k||byLoc[o.loc||o.locationId]||o.key||o.loc,kind:o.kind||o.name||objectiveKinds[id]||'Quest objective',active:o.active!==false&&!o.completed&&!o.destroyed&&(o.hp==null||num(o.hp)>0),remaining:o.hp==null?num(o.remaining,1):num(o.hp)})};
 for(const [k,t] of Object.entries(g.tiles||{}))for(const [i,o] of Object.entries(t.objectives||{}))add(o,k,o.id||k+':'+i);
 for(const q of [c.c56Quest,c.c34Quest,c.c2Quest,c.genericQuest,c.questRuntime,c.questState,g.questRuntime,g.questState])if(q&&(!q.id||q.id===id))for(const [i,o] of Object.entries(q.objectives||{}))add(o,byLoc[o.loc||o.locationId]||o.key,i);
 return rows;
}
function knightsLongswordArmor(g,h){
 const rules=typeof module==='object'&&module.exports?require('./knights-longsword-1061.js'):globalThis.ascKnightsLongsword1061;
 return rules?.armor(g,h)||0;
}
function protectorsOathArmor1061(g,hero){
 const position=pos(g,hero);
 if(!position||!party(g).includes(hero)||S.offBoard(body(g,hero)))return 0;
 return party(g).filter(ally=>{
  const unit=body(g,ally);
  return ally!==hero&&S.wearWeapon(g,ally,'EQ026')&&num(unit?.hp)>0&&!S.offBoard(unit)&&
   !S.has(unit,'Exhausted')&&!unit.equipmentLoot33612?.exhausted&&key(pos(g,ally))===key(position);
 }).length;
}
const wearsFortressPlate=(g,hero)=>g.equipped?.[hero]?.Armor==='EQ093';
function ascendantWardArmor1061(g,hero){
 const accessories=g.equipped?.[hero]?.Accessory;
 return Number(Array.isArray(accessories)&&accessories.includes('EQ110'));
}
function pikePhalanxArmor1061(g,hero){
 const location=key(pos(g,hero)),heroes=party(g);
 const canWield=member=>{
  const figure=body(g,member);
  return num(figure?.hp)>0&&!S.offBoard(figure)&&!S.has(figure,'Disarmed');
 };
 if(!location||!heroes.includes(hero)||!canWield(hero))return 0;
 const catalogue=terrainRules();
 const wieldsSpearOrPolearm=member=>{
  const hands=g.equipped?.[member];
  return [hands?.Weapon,hands?.Offhand].some(id=>{
   const family=id&&catalogue?.definition(id)?.family;
   return family==='Spear'||family==='Polearm';
  });
 };
 const pike=S.wearWeapon(g,hero,'EQ031');
 if(!pike&&!wieldsSpearOrPolearm(hero))return 0;
 return Number(heroes.some(other=>other!==hero&&canWield(other)&&key(pos(g,other))===location&&
  (pike?wieldsSpearOrPolearm(other):S.wearWeapon(g,other,'EQ031'))));
}
function captainsWarbladeArmor1061(g,hero){
 const unit=body(g,hero),location=pos(g,hero),heroes=party(g);
 if(!location||!heroes.includes(hero)||num(unit?.hp)<=0||S.offBoard(unit)||!S.wearWeapon(g,hero,'EQ117'))return 0;
 return Number(heroes.some(ally=>{
  if(ally===hero)return false;
  const companion=body(g,ally),fate=g.campaign?.heroFates?.[ally]?.status;
  return !S.offBoard(companion)&&!companion.removed&&!companion.lost&&
   !['Lost','Death','Dead'].includes(fate)&&(num(companion.hp)>0||fate==='Downed')&&key(pos(g,ally))===key(location);
 }));
}
function fortressPlateArmor(g,hero){
 if(!wearsFortressPlate(g,hero)||num(body(g,hero)?.hp)<=0||g.campaign?.downtime)return 0;
 const enemies=g.tiles?.[key(pos(g,hero))]?.enemies||[];
 return Number(enemies.filter(enemy=>num(enemy.hp)>0).length>=2);
}
function runedBattlerobesArmor(g,hero){
 if(g.equipped?.[hero]?.Armor!=='EQ096'||g.campaign?.downtime||S.offBoard(body(g,hero)))return 0;
 return Number(arcaneLocation(g,key(pos(g,hero))));
}
function forcedMoveImmunity(g,hero,kind){
 const pushOrPull=/\b(?:push(?:ed)?|pull(?:ed)?|shove(?:d)?|knock(?:ed)?\s*back)\b|(?:^|\.)(?:Boar\s*Charge|Crushing\s*Blow|Crushing\s*Command|Reel\s*In|Chain\s*Lash)$/i;
 if(!pushOrPull.test(String(kind||'')))return null;
 if(wearsFortressPlate(g,hero))return 'Fortress Plate — Immovable prevents the Push or Pull.';
 if(S.wearWeapon(g,hero,'EQ027'))return 'Titan’s Maul — Unstoppable prevents the Push or Pull.';
 return null;
}
const wearsGoblinbreakerMail=(g,hero)=>g.equipped?.[hero]?.Armor==='EQ088';
const printedGoblin=enemy=>C.byId[enemyId(enemy)]?.type==='Goblin';
function goblinbreakerPreventsPush(g,e){
 if(e.type!=='moveHero'||!e.forced||!wearsGoblinbreakerMail(g,e.targetId)||
    !/\b(?:push(?:ed)?|shove(?:d)?|knock(?:ed)?\s*back)\b/i.test(String(e.ability||'')))return false;
 const source=e.sourceUid&&find(g,e.sourceUid,true)?.en;
 return !!source&&printedGoblin(source)&&C.byId[enemyId(source)].difficulty==='Common'&&
  source.variant1074!=='Elite';
}
const goblinbreakerPushBlocked='Goblinbreaker Mail — Stand Firm prevents the Common Goblin’s Push.';
function normalHero(g,h,options={}){const b=body(g,h),p=pos(g,h),stats=options.heroStats?.(h)||{};return {id:h,name:h,key:key(p),x:num(p?.x),y:num(p?.y),hp:num(b?.hp),maxHp:num(stats.maxHp,S.maxHp(g,h)),attack:num(stats.attack,num(b?.baseAttack??b?.attack)+(firstForgeMasterCraft1061()?.modifier(g,h,'attack')||0))+buffs(g,h,'attack'),armor:num(stats.armor,num(b?.baseArmor??b?.armor??options.missingHeroArmor?.(h))+S.carriedRelicArmor(g,h)+ascendantWardArmor1061(g,h)+S.defensiveSlashArmor1061(g,h)+S.tacticalAdvanceArmor1061(g,h)+S.shieldEscortArmor1061(g,h)+S.holdFastArmor1061(g,h)+Support.holdLineArmor(g,h)+knightsLongswordArmor(g,h)+fortressPlateArmor(g,h)+runedBattlerobesArmor(g,h)+protectorsOathArmor1061(g,h)+captainsWarbladeArmor1061(g,h)+pikePhalanxArmor1061(g,h)+(firstForgeMasterCraft1061()?.modifier(g,h,'armor')||0))+buffs(g,h,'armor'),range:num(stats.range,b?.range??0),actions:num(b?.actions),threat:num(b?.threat),role:stats.role||b?.class||h,class:stats.class||b?.class||h,conditions:(b?.conditions||[]).map(c=>typeof c==='object'?{...clone(c),name:S.name(c)}:S.name(c)),stealth:!!b?.stealth,vanishUntargetable:!!b?.vanishUntargetable,targetable:S.canEnemyTarget(g,h),evidence:clone(b?.evidence||g.campaign?.evidenceByHero?.[h]||[]),questItems:clone(b?.questItems||[]),immunities:clone(b?.immunities||[]),immuneToEnemyAuras:!!b?.immuneToEnemyAuras,immuneToBlackSunAura:!!b?.immuneToBlackSunAura,discardedRound:b?.enemyDiscardedRound1074,objectiveInteraction:clone(state(g).objectiveInteractions?.[h]||null)}}
function beastmasterMovement(g,en,printed){
 if(printed.type!=='Beast'||!en.roomEnemyId3301)return 0;
 const pack=Object.values(g.beastEncounterRewards1061||{}).find(row=>row.cardId==='EN025'&&row.stage==='combat'&&
  row.round===g.round&&Array.isArray(row.enemyIds)&&row.enemyIds.includes(en.roomEnemyId3301));
 return Number(!!pack);
}
function normalEnemy(g,q){const en=q.en,r=C.byId[enemyId(en)]||{},s=en.enemyState1074??={};if(r.id==='E049'&&g.campaign?.currentQuest==='Q024'){const quest=questState(g);s.crownStrain=Math.max(num(s.crownStrain),num(quest.counters?.haleStrain));if(quest.flags?.haleStrainRound===g.round)(s.receipts??={}).UnwillingVessel=String(g.round)}return {id:r.id||enemyId(en),uid:q.uid,key:q.key,hp:num(en.hp),maxHp:num(en.max||en.maxHp,r.hp),attack:num(en.attack,num(String(r.attack).split('/')[0])),attackText:String(r.attack||en.attack),armor:num(r.id==='E123'&&g.campaign?.currentQuest==='Q069'?(en.__c56BaseArmor??en.armor):en.armor,r.armor),range:num(en.range,r.range),move:cripplingShotActive(g,en)?0:Math.max(0,num(en.move,r.move)+beastmasterMovement(g,en,r)-(en.locationMovePenaltyRound===g.round?num(en.locationMovePenalty):0)),rangeText:r.rangeText||en.rangeText,type:r.type||en.enemyType||en.type,role:r.role,difficulty:r.difficulty,traits:r.traits||en.traits,keywords:r.keywords||en.keywords,conditions:(en.conditions||[]).map(c=>typeof c==='object'?{...clone(c),name:S.name(c)}:S.name(c)),state:clone(s),movedThisActivation:num(s.movedThisActivation,en.movedThisActivation322),summoned:!!en.summoned1074,noXp:!!en.noXp1074,noLoot:!!en.noLoot1074,duration:en.summonDuration1074,sourceUid:en.summonSource1074}}
function context(g,source,options={}){
 const store=state(g),list=all(g,true),q=find(g,source)||{en:source||{hp:1,enemyState1074:{}},key:source?.key||Object.keys(g.tiles||{})[0],uid:source?.uid||'PIECES'},ens=list.map(x=>normalEnemy(g,x)),e=ens.find(x=>x.uid===q.uid)||normalEnemy(g,q),obs=objectives(g),tiles={};
 for(const [k,t] of Object.entries(g.tiles||{})){const traits=Array.isArray(t.traits)?t.traits:[t.traits].filter(Boolean);tiles[k]={id:t.id,name:t.name,terrain:t.terrain||t.type||traits.join(' '),traits:[...traits,...(t.c56Flood?['Flooded']:[]),...(t.c56Gale?['Storm']:[]),...(t.c56Mirage?['Mirage']:[])],revealed:t.revealed!==false,edges:edges(g,k),objectives:obs.filter(o=>o.key===k),pieces:store.pieces.filter(p=>p.key===k&&p.active!==false),difficult:traits.includes('Difficult Terrain'),blightPatches33624:num(t.blightPatches33624),c34Choked:!!t.c34Choked,c56Flood:!!t.c56Flood,c56Gale:!!t.c56Gale,c56Mirage:!!t.c56Mirage,c56Crushed:!!t.c56Crushed,directions:clone(t.edges||{})}}
 const quest=questState(g),text=String(options.questText||quest.rules||'');const allowedPieces=['Cave-In','Fracture','Gale','Flood','Mirage','Shard'].filter(k=>g.campaign?.currentQuest==='Q051'&&k==='Flood'||
  text.toLowerCase().includes(k.toLowerCase())||Object.values(g.tiles||{}).some(t=>t['c56'+k]||t['c34'+k]));
 const heroes=party(g).filter(h=>!S.offBoard(body(g,h)));
 const glaiveZoneOfControlLocations=heroes.filter(h=>num(body(g,h)?.hp)>0&&S.wearWeapon(g,h,'EQ035')).map(h=>key(pos(g,h)));
 return {enemy:e,enemies:ens,heroes:heroes.map(h=>normalHero(g,h,options)),glaiveZoneOfControlLocations,spiritWolf:Support.spiritWolfTarget(g),tiles,attackRange:(enemy,from,to,distance)=>B.attackRange({tiles},enemy,from,to,distance),blockers:Support.pieces(g).filter(p=>num(p.hp)>0).map(p=>({key:p.locationKey,hp:p.hp,blocksMovement:true})),scope:store.scope,encounter:encounter(g),round:num(g.round,1),phase:g.phase,phaseToken:phaseToken(g),activationToken:e.state.activationToken||e.state.activationSerial||0,quest:{id:g.campaign?.currentQuest||'',objectives:obs,allowedPieces,...options.quest},questState:clone(quest),questFlags:clone(quest.flags||{}),...options};
}
function remember(g,en,result){if(en&&result?.state)en.enemyState1074=clone(result.state)}
function effectKey(e){return [e.type,e.targetId||e.targetUid||e.key||'',e.stackingKey||e.ability,e.stat||e.status||''].join('|')}
function removePieces(g,predicate){const store=state(g),removed=store.pieces.filter(predicate);store.pieces=store.pieces.filter(p=>!predicate(p));for(const p of removed)M?.removed(g,p,store.pieces);return removed.length}
function grant(g,e){const s=state(g),next={...clone(e),appliedHeroToken:e.targetId?body(g,e.targetId)?.statusActivation33627?.start??
 (e.duration==='endCurrentHeroActivation'?S.activationToken(g,e.targetId):null):null};s.effects=s.effects.filter(old=>effectKey(old)!==effectKey(next));s.effects.push(next);return next}
function retire(g,e){
 state(g).effects=state(g).effects.filter(x=>x!==e);
 if(e.type==='status'){const unit=e.targetId?body(g,e.targetId):find(g,e.targetUid)?.en,n=S.name(e.status),meta=unit?.statusDurations33628?.[n],source='enemy1074:'+effectKey(e);if(meta?.sources){const active=meta.sources.filter(x=>x.source!==source);if(active.length){unit.statusDurations33628[n]={...active[active.length-1],sources:active}}else S.remove(unit,n)}else if(meta?.source===source)S.remove(unit,n)}
}
function expire(g,event,{hero,sourceUid,token}={}){
 const s=state(g);for(const e of [...s.effects]){const h=e.targetId===hero,source=e.sourceUid===sourceUid;const ended=event==='encounterEnd'&&e.duration==='encounter'||event==='phaseEnd'&&e.duration==='phase'||event==='roundEnd'&&e.duration==='round'||event==='heroStart'&&h&&e.duration==='startNextHeroActivation'&&String(e.appliedHeroToken??'')!==String(token??'')||event==='heroEnd'&&h&&(e.duration==='endCurrentHeroActivation'||
 e.duration==='endNextHeroActivation'&&String(e.appliedHeroToken??'')!==String(token??''))||event==='activationStart'&&source&&e.duration==='startNextSourceActivation'&&String(e.activationToken)!==String(token)||event==='activationEnd'&&source&&e.duration==='endSourceActivation';if(ended)retire(g,e)}
}
function log(options,text){options.log?.(text)}
function queue(g,e,options){if(options.defer)options.defer(e);else state(g).pending.push(clone(e))}
function apply(g,e,options={}){
 if(!e||e.targetId&&S.offBoard(body(g,e.targetId)))return false;
 if(e.type==='damage'&&options.holdTheLineDamage){
  const interrupt=options.holdTheLineDamage(e,{minimumHealth:options.healthFloor?.(e),rotCloudDefeat:options.rotCloudDefeat});
  if(interrupt?.pending)return true;
  if(interrupt?.effect)e=interrupt.effect;
 }
 const store=state(g),q=e.targetUid?find(g,e.targetUid):null,unit=e.targetId?body(g,e.targetId):q?.en,source=find(g,e.sourceUid)?.en;
 switch(e.type){
 case 'expire':for(const old of [...store.effects])if((!e.duration||old.duration===e.duration)&&(!e.targetUid||old.targetUid===e.targetUid)&&(!e.stackingKey||/Expiry$/.test(e.ability||'')||old.stackingKey===e.stackingKey)&&(!['startNextSourceActivation','endSourceActivation'].includes(e.duration)||old.sourceUid===e.sourceUid))retire(g,old);return true;
 case 'status':{
  if(!unit||num(unit.hp)<=0)return false;const wasPresent=S.has(unit,e.status),n=S.name(e.status);
  if(e.targetId){for(const a of all(g)){const r=A.statusApplication?.(context(g,a.en,options),normalHero(g,e.targetId,options),n);if(r?.prevented||r?.allowed===false||r?.effects?.some(x=>x.type==='preventStatus')){remember(g,a.en,r);return false}}}
  const lingering=!e.targetId&&q&&lingeringWandCurse(g,q.en,e.sourceHero,n);
  if(q&&!lingering){const ctx=context(g,q.en,{...options,statusHarmful:S.isHarmful(n)}),rule=A.statusApplication(ctx,ctx.enemy,n);applyPlan(g,q.en,rule,options);if(rule.allowed!==true)return false;}
  if(!lingering&&!S.application(unit,n,{game:g,hero:e.targetId,log:options.log}).allowed)return false;
  if(!S.has(unit,n))(unit.conditions??=[]).push(n);
  const granted=grant(g,{...e,status:n});S.recordTemporaryApplication(unit,n,{wasPresent,source:'enemy1074:'+effectKey(granted),round:g.round,token:unit.statusActivation33627?.start??null,duration:e.duration==='endNextHeroActivation'?'Until the end of your next activation.':e.duration==='startNextHeroActivation'?'Until the start of your next activation.':'Until removed.'});
  if(source&&A.afterApply)run(g,source,'afterApply',[e,true],options);log(options,(e.targetId||q?.en.name)+' gains '+n+' ('+e.ability+').');
  if(e.targetId&&!wasPresent&&S.hollowPressure(g,e.targetId,n,{random:options.random,log:options.log})?.lost)retire(g,granted);
  return true;
 }
 case 'removeStatus':{
  if(!unit)return false;let names=e.statuses||[];if(e.beneficial)names=(unit.conditions||[]).filter(c=>/Beneficial/i.test(S.definitions.byName[S.name(c)]?.Type||S.definitions.byName[S.name(c)]?.Category||'')).slice(0,e.count||99).map(S.name);for(const n of names)S.remove(unit,n);return true;
 }
 case 'mark':case 'buff':case 'movePenalty':case 'suppressDefense':case 'suppressFreeMove':case 'endMovement':grant(g,e);return true;
 case 'actionLoss':if(e.timing==='now'){if(!unit||num(unit.actions)<num(e.amount))return false;unit.actions=Math.max(0,num(unit.actions)-num(e.amount));return true}grant(g,e);return true;
 case 'removeEnemy':if(q){q.t.enemies=q.t.enemies.filter(x=>x!==q.en);return true}return false;
 case 'heal':{
  const beforeHp=num(q?.en.hp);
  if(!q||beforeHp<=0)return false;
  const afterHp=Math.min(num(q.en.max||q.en.maxHp,beforeHp),beforeHp+num(e.amount));
  q.en.hp=afterHp;
  if(afterHp>beforeHp)options.afterEnemyHeal?.({effect:e,source,target:q.en,tileKey:q.key,beforeHp,afterHp});
  log(options,q.en.name+' recovers '+e.amount+' Health ('+e.ability+').');return true;
 }
 case 'damage':{
  if(!unit||num(unit.hp)<=0)return false;
  const before=num(unit.hp),amount=num(e.amount),damageOptions={damageType:e.damageType,unavoidable:!!e.unavoidable,
   minimumHealth:options.healthFloor?.(e),enemyEffect1061:e,weatheredSource1061:e.hazard===true||printedBeast(source)};
  if(e.sourceId==='E048'&&e.ability==='E048.RitualPulse'&&e.unavoidable===true)damageOptions.preventDamage=false;
  if(e.deferHeroFate)damageOptions.deferHeroFate=true;
  if(e.targetId){
   const pending=e.hazard===true?S.trailwiseDamage(g,e.targetId,amount,{encounter:encounter(g),...damageOptions,log:options.log}):amount;
   if(pending||e.hazard!==true){
    if(options.damageHero)options.damageHero(e.targetId,pending,e.ability,damageOptions);
    else S.heroDamage(g,e.targetId,pending,{...damageOptions,log:options.log});
   }
   const after=num(unit.hp);
   if(source&&after<before){
    rememberSourcedEnemyHeroDamage1061(g,source,e,before-after);
    options.afterHeroDamage?.(g,source,e.targetId,before,after,e);
   }
   if(after<=0&&!e.deferHeroFate)for(const en of all(g))run(g,en.en,'heroDefeat',[normalHero(g,e.targetId,options)],options);
  }else originalDamage(unit,amount,damageOptions);
  return before>num(unit.hp);
 }
 case 'discard':{const hand=e.targetId==='Aldric'?g.heroHand:e.targetId==='Lyra'?g.lyraHand:e.targetId==='Seraphine'?g.seraphineHand:body(g,e.targetId)?.hand,discard=e.targetId==='Aldric'?g.heroDiscard:e.targetId==='Lyra'?g.lyraDiscard:e.targetId==='Seraphine'?g.seraphineDiscard:body(g,e.targetId)?.discard;if(!hand?.length)return false;const index=Number.isInteger(options.discardIndex)?options.discardIndex:0;for(let n=0;n<num(e.count,1)&&hand.length;n++){const removed=hand.splice(Math.min(index,hand.length-1),1)[0];if(discard)discard.push(removed)}body(g,e.targetId).enemyDiscardedRound1074=g.round;return true}
 case 'choice':case 'immediateAttack':case 'immediateActivation':case 'pendingStatusRoll':queue(g,e,options);return true;
 case 'moveHero':case 'moveEnemy':{
  const immunity=e.type==='moveHero'&&e.forced&&forcedMoveImmunity(g,e.targetId,e.ability);
  if(immunity){log(options,immunity);return false}
  if(goblinbreakerPreventsPush(g,e)){log(options,goblinbreakerPushBlocked);return false}
  if(options.move){queue(g,e,options);return true}return moveUnit(g,e,options);
 }
 case 'setState':if(q){Object.assign(q.en.enemyState1074??={},clone(e.values||{}));return true}return false;
 case 'piece':{
  if(!g.tiles?.[e.key]||M?.cancelRouteAidMarker(g,e,options.log))return false;
  const id=e.id||'EP1074-'+(++store.sequence),piece={...clone(e),id,active:true,createdRound:num(g.round),createdPhase:phaseToken(g)};
  if(e.maxPerSource||e.replaceExisting)removePieces(g,p=>p.sourceUid===e.sourceUid&&p.kind===e.kind);
  if(!store.pieces.some(p=>p.id===id)){store.pieces.push(piece);M?.placed(g,piece)}return true;
 }
 case 'removePiece':return removePieces(g,p=>e.pieceId?p.id===e.pieceId:(!e.key||p.key===e.key)&&(!e.kind||p.kind===e.kind)&&(!e.sourceUid||p.sourceUid===e.sourceUid))>0;
 case 'spawn':{
  if(!g.tiles?.[e.key])return false;
  const row=C.byId[e.enemyId],d=e.definition||row;if(!d)return false;
  for(let n=0;n<Math.min(10,num(e.count,1));n++){
   const en=options.spawn?.(e.enemyId,e.key,e)||{...clone(d),enemyId:e.enemyId||d.id,name:d.name||e.enemyId,hp:num(d.hp??d.health,2),max:num(d.maxHp??d.hp??d.health,2),attack:num(d.attack,1),armor:num(d.armor),range:num(d.range),move:num(d.move??d.movement,1),conditions:[]};
   if(!en)continue;
   if(e.variant)en.variant1074=e.variant;
   if(e.printedName)en.name=e.printedName;
   en.summoned1074=!!e.summoned;en.noXp1074=!!e.noXp;en.noLoot1074=!!e.noLoot;
   en.summonSource1074=e.sourceUid;en.summonEncounter1074=encounter(g);en.summonDuration1074=e.duration;
   uid(g,en);
   placeEnemy1061(g,e.key,en,{triggerCloseGuard:!e.noReactions});
  }
  return true;
 }
 case 'tether':{
  const snake=find(g,e.targetUid||e.sourceUid)?.en;if(!snake||!e.targetId||!S.has(body(g,e.targetId),e.status||'Restrained'))return false;
  for(const old of [...store.effects])if(old.type==='tether'&&old.targetUid===(e.targetUid||e.sourceUid)&&old.targetId!==e.targetId){store.effects=store.effects.filter(x=>x!==old);releaseTether(g,old)}
  grant(g,{...e,targetUid:e.targetUid||e.sourceUid});(snake.enemyState1074??={}).constrictTargetId=e.targetId;return true;
 }
 case 'releaseTether':for(const old of [...store.effects])if(old.type==='tether'&&(!e.targetId||old.targetId===e.targetId)&&(!e.targetUid||old.targetUid===e.targetUid)){store.effects=store.effects.filter(x=>x!==old);releaseTether(g,old)}return true;
 case 'quest':if(e.sourceId==='Q030'&&/^q030/.test(e.event||''))return q030Consequence(g,e,options);if(e.event==='crownStrain'&&g.campaign?.currentQuest==='Q024'){const q=questState(g);q.counters??={};q.flags??={};q.counters.haleStrain=Math.max(num(q.counters.haleStrain),num(e.total));q.flags.haleStrainRound=g.round;}store.questEvents??=[];if(!store.questEvents.some(x=>x.ability===e.ability&&x.round===e.round&&x.event===e.event))store.questEvents.push(clone(e));options.questEffect?.(e);return true;
 case 'preventStatus':return false;
 default:throw Error('Unimplemented Enemy effect type: '+e.type);
 }
}
function releaseTether(g,e){const snake=find(g,e.targetUid)?.en;if(snake?.enemyState1074?.constrictTargetId===e.targetId)delete snake.enemyState1074.constrictTargetId;for(const s of [...state(g).effects])if(s.type==='status'&&s.targetId===e.targetId&&s.sourceUid===e.sourceUid&&S.name(s.status)==='Restrained')retire(g,s)}
function removeHeroStatus(g,h,status){
 const name=S.name(status);
 if(!S.remove(body(g,h),name))return {removed:false,enemyChanged:false};
 const store=g.enemyRules1074;
 const effects=store?.scope===scope(g)&&Array.isArray(store.effects)?store.effects:[];
 const receipts=effects.filter(e=>e.targetId===h&&(e.type==='status'&&S.name(e.status)===name||e.type==='tether'&&S.name(e.status||'Restrained')===name));
 for(const receipt of receipts){
  if(receipt.type==='tether'){
   store.effects=store.effects.filter(e=>e!==receipt);
   releaseTether(g,receipt);
  }else retire(g,receipt);
 }
 return {removed:true,enemyChanged:receipts.length>0};
}
function applyPlan(g,en,result,options={}){if(!result)return result;remember(g,en,result);for(const effect of (options.filterEffects?options.filterEffects(en,result.effects||[]):result.effects||[]))apply(g,effect,options);return result}
function run(g,en,hook,args=[],options={}){if(typeof A[hook]!=='function')return {effects:[],state:clone(en?.enemyState1074||{})};return applyPlan(g,en,A[hook](context(g,en,options),...args),options)}
function pieceEvent(g,event,hero,options={}){if(typeof A.pieceEvent!=='function')return;const ctx=context(g,null,options),h=typeof hero==='string'?normalHero(g,hero,options):hero;const r=A.pieceEvent(ctx,event,h);for(const e of r?.effects||[])apply(g,e,options)}
function phaseStart(g,options={}){const s=state(g),token=phaseToken(g);if(s.receipts.phaseStart===token)return false;s.receipts.phaseStart=token;for(const e of [...s.effects])if(e.duration==='phase'&&e.phaseToken!==token)retire(g,e);pieceEvent(g,'phaseStart',null,options);for(const q of all(g))run(g,q.en,'phaseStart',[],options);return true}
function phaseEnd(g,options={}){const s=state(g),token=phaseToken(g);if(s.receipts.phaseEnd===token)return false;s.receipts.phaseEnd=token;pieceEvent(g,'phaseEnd',null,options);pieceEvent(g,'roundEnd',null,options);for(const q of all(g))run(g,q.en,'phaseEnd',[],options);expire(g,'phaseEnd');expire(g,'roundEnd');q057EndEnemyPhase(g);q047EndEnemyPhase(g,options);const blight=typeof module==='object'&&module.exports?require('./blight-encounter-rules-33624.js'):globalThis.ascBlightEncounterRules33624;blight?.finishRites(g,Number(g.round),options.log);return true}
function lavaVent(tile){
 return tile?.id==='L033'&&tile.revealed!==false&&!tile.unrevealed&&!tile.faceDown;
}
function lavaVentFire(g,hero,ability,options,{deferHeroFate=false}={}){
 const unit=body(g,hero),before=num(unit.hp);
 apply(g,{type:'damage',targetId:hero,amount:1,damageType:'Fire',
  hazard:!S.has(unit,'Fireproof'),ability,deferHeroFate},options);
 return before-num(unit.hp);
}
function lavaVentReveal(g,tileKey,hero,options={}){
 const tile=g.tiles?.[tileKey],unit=body(g,hero);
 if(!lavaVent(tile)||tile.revealResolved||tile.firstReveal33627||!party(g).includes(hero)||num(unit?.hp)<=0)return null;
 const locationRules=typeof module==='object'&&module.exports?
  require('./location-quest-rules-33627.js'):globalThis.ascLocationQuestRules33627;
 locationRules.markReveal(g,tileKey,hero);
 const damage=lavaVentFire(g,hero,'Blast of Heat',options);
 tile.firstReveal33627.damage=damage;
 if(num(unit.hp)<=0&&!options.damageHero)S.markHeroDefeated(g,hero);
 return {hero,damage};
}
function lavaVentHeroReactionBurst(g,hero,options={}){
 if(!lavaVent(g.tiles?.[key(pos(g,hero))])||num(body(g,hero)?.hp)<=0)return null;
 const roll=1+Math.floor((options.random||Math.random)()*6);
 const damage=roll===1?lavaVentFire(g,hero,'Volcanic Burst',options):0;
 log(options,`Volcanic Burst — ${hero}: separate hazard d6 ${roll}${roll===1?`, suffers ${damage} Fire damage`:''}.`);
 return {roll,damage};
}
function lavaVentEnemyBurst(g,en,options={}){
 const attacker=find(g,en,false);
 if(!attacker||!lavaVent(attacker.t))return null;
 const roll=1+Math.floor((options.random||Math.random)()*6),before=num(en.hp);
 const result=roll===1?damageEnemy(g,en,1,{attackerKind:'environment',isAttack:false,damageType:'Fire'},
  {...options,recordQuickStrike:false}):{damage:0,defeated:false};
 const receipt={enemyId:attacker.uid,tileKey:attacker.key,roll,damage:result.damage,before,after:num(en.hp)};
 const receipts=state(g).receipts,round=num(g.round,1);
 if(receipts.lavaEnemyBursts1061?.round!==round)receipts.lavaEnemyBursts1061={round,attacks:[]};
 receipts.lavaEnemyBursts1061.attacks.push(receipt);
 log(options,`Volcanic Burst — ${en.name}: separate hazard d6 ${roll}${roll===1?`, suffers ${result.damage} Fire damage`:''}.`);
 if(result.defeated)attacker.t.enemies=attacker.t.enemies.filter(enemy=>enemy!==en);
 return {...receipt,defeated:result.defeated};
}
function lavaVentRoland(g,tiles){
 const campaign=g.campaign,q=campaign?.genericQuest;
 return campaign?.currentQuest==='Q009'&&q?.id==='Q009'&&!q.resolved&&q.flags?.rolandFreed===true&&
  party(g).includes(q.flags.rolandHero)&&tiles.includes(key(pos(g,q.flags.rolandHero)))&&num(q.counters?.rolandHp)>0?q:null;
}
function lavaVentRoundApplied(before,next){
 return scope(before)===scope(next)&&next.enemyRules1074?.receipts?.lavaVent1061?.round===Number(before.round);
}
function lavaVentRoundEnd(g,options={}){
 if(!['World Phase','Enemy Phase'].includes(g.phase))return null;
 const tiles=Object.keys(g.tiles||{}).filter(k=>lavaVent(g.tiles[k]));
 if(!tiles.length)return null;
 const receipts=state(g).receipts,token=phaseToken(g);
 if(receipts.phaseEnd!==token||receipts.lavaVent1061?.round===num(g.round,1))return null;
 const round=num(g.round,1),heroes=party(g).filter(h=>num(body(g,h)?.hp)>0&&tiles.includes(key(pos(g,h))));
 const enemies=all(g).filter(q=>tiles.includes(q.key));
 const heroTiles=new Map(heroes.map(hero=>[hero,key(pos(g,hero))]));
 const companions=healingRules();
 companions?.reconcile(g);
 const wolf=(g.heroCreatedPieces3294||[]).find(piece=>piece.type==='wolf'&&
  tiles.includes(piece.locationKey)&&num(piece.hp)>0);
 const roland=lavaVentRoland(g,tiles);
 const receipt=receipts.lavaVent1061={round,tiles,heroes,enemies:enemies.map(q=>q.uid)};
 for(const hero of heroes)lavaVentFire(g,hero,'Scorching Heat',options,{deferHeroFate:true});
 for(const {en,t} of enemies){
  const result=damageEnemy(g,en,1,{attackerKind:'environment',isAttack:false,damageType:'Fire'},
   {...options,recordQuickStrike:false});
  log(options,`Scorching Heat: ${en.name} suffers ${result.damage} Fire damage.`);
  if(result.defeated)t.enemies=t.enemies.filter(enemy=>enemy!==en);
 }
 if(wolf){
  const before=Number(wolf.hp),damage=originalDamage(wolf,1,{damageType:'Fire'});
  receipt.wolf={id:wolf.id,locationKey:wolf.locationKey,before,after:before-damage};
  companions?.reconcile(g);
  log(options,`Scorching Heat: Spirit Wolf suffers ${damage} Fire damage.`);
 }
 if(roland){
  const before=Number(roland.counters.rolandHp);
  roland.counters.rolandHp=before-1;
  log(options,'Scorching Heat: Captain Roland suffers 1 Fire damage.');
 }
 for(const [hero,tile] of heroTiles)if(num(body(g,hero)?.hp)<=0){
  const protection={hasLivingAlly:[...heroTiles].some(([other,where])=>other!==hero&&where===tile)};
  if(options.heroDefeat)options.heroDefeat(hero,protection);
  else S.markHeroDefeated(g,hero,protection);
  for(const {en} of all(g))run(g,en,'heroDefeat',[normalHero(g,hero,options)],options);
 }
 return receipt;
}
function lavaVentRoundError(before,next,{roundEnd=true,spiritWolf=null}={}){
 if(scope(before)!==scope(next))return null;
 const prior=before.enemyRules1074?.receipts?.lavaVent1061;
 const received=next.enemyRules1074?.receipts?.lavaVent1061;
 const tiles=Object.keys(before.tiles||{}).filter(k=>lavaVent(before.tiles[k]));
 if(!roundEnd||!tiles.length){
  return JSON.stringify(prior)===JSON.stringify(received)?null:'Scorching Heat can only resolve at the end of a round with a revealed Lava Vent.';
 }
 if(received?.round!==Number(before.round)||next.enemyRules1074?.receipts?.phaseEnd!==phaseToken(before)||
    !Array.isArray(received.tiles)||received.tiles.length!==tiles.length||
    !tiles.every(k=>received.tiles.includes(k)))return 'Reload the latest rules to resolve Scorching Heat at Lava Vent.';
 const heroes=received.heroes,enemies=received.enemies;
 if(!Array.isArray(heroes)||new Set(heroes).size!==heroes.length||
    heroes.some(h=>!party(before).includes(h)||!tiles.includes(key(pos(next,h))))||
    party(next).some(h=>num(body(next,h)?.hp)>0&&tiles.includes(key(pos(next,h)))&&!heroes.includes(h))||
    !Array.isArray(enemies)||new Set(enemies).size!==enemies.length||
    enemies.some(id=>typeof id!=='string'||!id))return 'Scorching Heat must affect the figures at Lava Vent.';
 if(received.wolf){
  const {id,locationKey,before:hp,after}=received.wolf;
  const legacy=body(before,'Thorne')?.spiritWolf32526;
  let figures=before;
  if(legacy&&!(before.heroCreatedPieces3294||[]).some(piece=>piece.type==='wolf')){
   figures=clone(before);
   healingRules()?.reconcile(figures);
  }
  const wolf=(figures.heroCreatedPieces3294||[]).find(piece=>piece.type==='wolf'&&piece.id===id);
  const expectedHp=spiritWolf?.id===id?spiritWolf.after:Number(wolf?.hp);
  if(!wolf||!tiles.includes(wolf.locationKey)||locationKey!==wolf.locationKey||hp!==expectedHp||
     hp<=0||![hp,hp-1].includes(after))return 'Scorching Heat cannot alter an unrelated Spirit Wolf.';
 }
 return null;
}
function beginGoblinRaidsMovement(g,en){
 if(g.campaign?.activeEvent!=='WE001')return;
 const printed=C.byId[enemyId(en)];
 const traits=printed?.traits??en.traits;
 const tags=Array.isArray(traits)?traits:String(traits||'').split(';');
 if(!tags.some(trait=>String(trait).trim()==='Goblin'))return;
 const state=en.enemyState1074??={},scope=phaseToken(g);
 const previous=state.we001GoblinMovement1074;
 // Existing saves recorded the activation token before this bonus had its own receipt.
 const alreadyStarted=previous?.scope===scope||String(state.activationToken||'').startsWith(scope+':');
 state.we001GoblinMovement1074={scope,first:!alreadyStarted};
}
function goblinRaidsMovement(g,en){
 const receipt=en.enemyState1074?.we001GoblinMovement1074;
 return Number(g.campaign?.activeEvent==='WE001'&&!g.timeStop32525&&receipt?.first===true&&receipt.scope===phaseToken(g));
}
function activationStart(g,en,options={}){activeEnemyActivations.add(en);beginGoblinRaidsMovement(g,en);const s=en.enemyState1074??={};s.activationToken=phaseToken(g)+':'+uid(g,en)+':'+(num(s.activationSerial)+1);s.movedThisActivation=0;en.movedThisActivation322=0;expire(g,'activationStart',{sourceUid:uid(g,en),token:s.activationToken});const plan=A.activationStart(context(g,en,options));return options.activationPlan?options.activationPlan(plan):applyPlan(g,en,plan,options)}
function activationEnd(g,en,options={}){
 try{
  const r=run(g,en,'activationEnd',[],options);
  expire(g,'activationEnd',{sourceUid:uid(g,en),token:en.enemyState1074?.activationToken});
  expireNextEnemyActivationEffects(g,en);
  S.expire(en,'end',{source:'LT022',token:en.statusActivation33627?.start});
  S.expire(en,'end',{source:worldrootRootSource,token:en.statusActivation33627?.start});
  return r;
 }finally{activeEnemyActivations.delete(en)}
}
function heroStart(g,h,options={}){const b=body(g,h);if(!b)return false;const s=state(g),token=options.token??b.statusActivation33627?.start??S.activationToken(g,h);if(s.heroTokens[h]?.start===token)return false;advanceStormBowStaticTurn1061(s,h,token);s.heroTokens[h]={start:token};heroAttacks()?.readyArcaneBallista(g,h);titanUnbound()?.heroStart(g,h,token);wandShadows()?.forfeit(g,h);for(const e of [...heroEffects(g,h,'actionLoss')]){b.actions=Math.max(0,num(b.actions)-num(e.amount));retire(g,e)}expire(g,'heroStart',{hero:h,token});for(const effect of [...s.effects])if(effect.duration==='nextDarkHexHeroStart'&&effect.sourceHero===h)retire(g,effect);pieceEvent(g,'heroActivationStart',h,options);for(const q of all(g))run(g,q.en,'heroActivationStart',[normalHero(g,h,options)],options);reconcileTethers(g);return true}
function heroEnd(g,h,options={}){
 const s=state(g),unit=body(g,h),token=options.token??unit?.statusActivation33627?.start??S.activationToken(g,h);
 if(s.heroTokens[h]?.end===token)return false;
 const startingToken=s.heroTokens[h]?.start??unit?.statusActivation33627?.start;
 (s.heroTokens[h]??={}).end=token;
 healingRules()?.expireBattleRoar1061?.(g,h);
 healingRules()?.expireWarpath1061?.(g,h);
 healingRules()?.expireTauntingSalute1061?.(g,h);
 titanUnbound()?.heroEnd(g,h,token);expire(g,'heroEnd',{hero:h,token});
 if(unit?.movementEndedRound===Number(g.round||1))delete unit.movementEndedRound;
 const location=g.tiles?.[key(pos(g,h))];
 if(g.phase==='Hero Phase'&&startingToken===token&&num(unit?.hp)>0&&location&&S.wearWeapon(g,h,'EQ034')&&
    !(location.enemies||[]).some(enemy=>num(enemy.hp)>0)){
  const effect=grant(g,{type:'buff',sourceId:'EQ034',ability:'Flowing Armor',targetId:h,
   stat:'armor',amount:1,duration:'startNextHeroActivation'});
  effect.appliedHeroToken=token;
  log(options,`Trident of the Tides — Flowing Armor: ${h} gains +1 Armor until their next turn.`);
 }
 return true;
}
function preserveFlowingArmor(before,next){
 if(!next||scope(before)!==scope(next))return;
 const isFlowingArmor=effect=>effect.sourceId==='EQ034'&&effect.ability==='Flowing Armor'&&effect.stat==='armor';
 const prior=before.enemyRules1074?.scope===scope(before)?before.enemyRules1074.effects||[]:[];
 const current=state(next);
 current.effects=[...current.effects.filter(effect=>!isFlowingArmor(effect)),...prior.filter(isFlowingArmor).map(clone)];
}
function reconcileTethers(g){for(const e of [...state(g).effects])if(e.type==='tether'){const q=find(g,e.targetUid),b=body(g,e.targetId);if(!q||num(q.en.hp)<=0||num(b?.hp)<=0||q.key!==key(pos(g,e.targetId))||!S.has(b,'Restrained')){state(g).effects=state(g).effects.filter(x=>x!==e);releaseTether(g,e)}}}
function wearsVanguard(g,hero){return g.equipped?.[hero]?.Accessory?.includes('EQ107')===true}
function vanguardLocation(g,hero){
 const store=g.enemyRules1074,tileKey=key(pos(g,hero));
 return wearsVanguard(g,hero)&&num(body(g,hero)?.hp)>0&&store?.scope===scope(g)&&store.receipts?.vanguard1061?.[hero]===tileKey?tileKey:null;
}
function vanguardMove(g,hero,from,to,qualifies){
 const current=g.enemyRules1074?.receipts?.vanguard1061;
 if(current)delete current[hero];
 if(qualifies&&wearsVanguard(g,hero)&&num(body(g,hero)?.hp)>0&&openRevealedConnection(g,from,to)&&
    (g.tiles[to]?.enemies||[]).some(enemy=>num(enemy.hp)>0)){
  (state(g).receipts.vanguard1061??={})[hero]=to;
 }
}
function takeVanguard(g,hero){
 if(!vanguardLocation(g,hero))return 0;
 delete g.enemyRules1074.receipts.vanguard1061[hero];
 return 2;
}
const encounterEffects=()=>typeof module==='object'&&module.exports?require('./encounter-effects-v1070.js'):globalThis.ascEncounterEffects1070;
const scoutCompass=()=>typeof module==='object'&&module.exports?require('./scout-compass-1061.js'):globalThis.ascScoutCompass1061;
function forgeHeatEntry1061(g,hero,fromKey,to,options){
 const campaign=g.campaign,tile=g.tiles?.[to],unit=body(g,hero),round=Number(g.round);
 if(!fromKey||fromKey===to||campaign?.activeEvent!=='WE011'||campaign.downtime||!Number.isSafeInteger(round)||
    !tile||tile.revealed===false||tile.unrevealed||tile.faceDown||!['Forge','Magma'].includes(tile.terrain)||
    !unit||S.offBoard(unit)||num(unit.hp)<=0)return;
 const pressure=Number(campaign.c3Instability??0);
 if(!Number.isSafeInteger(pressure)||pressure<3||pressure>7&&!(tile.id==='L111'&&pressure===8))return;
 const receipts=state(g).receipts;
 if(receipts.forgeHeat1061?.round===round)return;
 const unavoidable=pressure>=6,guarded=!unavoidable&&S.has(unit,'Guarded');
 const before=Number(unit.hp);
 const receipt=receipts.forgeHeat1061={round,hero,fromKey,to,pressure,unavoidable,damage:0};
 if(guarded){
  log(options,'Forge Heat: '+hero+' is Guarded.');
  return receipt;
 }
 const damageOptions={unavoidable,...(unavoidable?{preventDamage:false}:{}),damageType:'Heat',damageSource1061:'WE011 Forge Heat'};
 const completedQ032=campaign.questStatus?.Q032==='Completed'||campaign.history?.some(row=>row.quest==='Q032'&&row.outcome==='Completed');
 if(completedQ032&&partyHoldsQuestItem(g,'LT170')&&receipts.forgeHeatRegulator1061?.round!==round){
  receipts.forgeHeatRegulator1061={round,hero,to,item:'LT170',prevented:1};
  log(options,'Heartstone Regulator prevents the first Forge Heat damage this Round.');
  return receipt;
 }
 S.heroDamage(g,hero,1,{...damageOptions,log:options.log});
 receipt.damage=before-Number(unit.hp);
 S.markHeroDefeated(g,hero);
 log(options,'Forge Heat: '+hero+' suffers '+receipt.damage+(unavoidable?' unavoidable':'')+' damage.');
 return receipt;
}
function caveInDeparture(g,h,from,to){
 const tile=g.tiles?.[from],unit=body(g,h);
 if(tile?.rubbleSearch!==true||!unit||!openRevealedConnection(g,from,to))return null;
 const terrain=terrainRules(),shared=terrain.sharedWeakSupportsRubble(tile),surefooted=S.has(unit,'Surefooted');
 let waiver;
 if(shared){
  const separateDifficulty=terrain.separateDifficultDeparture(tile);
  if(!separateDifficulty&&unit.difficultPrepared)waiver='prepared';
  else if(surefooted)waiver='surefooted-difficulty';
  else if((!separateDifficulty||unit.difficultPrepared)&&terrain.charmAvailable(g,h))waiver='travelers-charm';
 }else if(surefooted&&unit.statusActivation33627?.surefootedTerrainMove1061!==S.activationToken(g,h)){
  waiver='surefooted-extra';
 }
 return {from,to,location:tile.id,cost:waiver?0:1,...(shared?{shared:true}:{}),...(waiver?{waiver}:{})};
}
function heroMoved(g,h,fromKey,{forced=false,...options}={}){const to=key(pos(g,h));if(!to||to===fromKey)return false;
 const rubble=options.caveInDeparture,origin=g.tiles?.[fromKey];
 if(!forced&&origin?.rubbleSearch===true&&rubble?.from===fromKey&&rubble.to===to&&rubble.location===origin.id){
  const terrain=terrainRules();
  if(rubble.waiver==='surefooted-extra')(body(g,h).statusActivation33627??={}).surefootedTerrainMove1061=S.activationToken(g,h);
  if(rubble.waiver==='travelers-charm')terrain.useCharm(g,h);
  if(terrain.sharedWeakSupportsRubble(origin)){
   if(terrain.weakSupportsOwnsDifficulty(origin))origin.traits=origin.traits.filter(trait=>trait!=='Difficult Terrain');
   delete origin.rubble1058;
   delete origin.rubbleIntroducedDifficultTerrain1058;
  }
  delete origin.rubbleSearch;
  log(options,`Cave-In: ${h} clears the Rubble on departure.`);
 }
 forgeHeatEntry1061(g,h,fromKey,to,options);
 if(!options.quickStrike1061)quickStrikeRules()?.forfeit(g,h);
 if(!options.shadowfangFadeAway1061)shadowfangFadeAway()?.forfeit(g,h);
 twinfangFlurry()?.forfeit(g,h);
 wandShadows()?.forfeit(g,h);
 vanguardMove(g,h,fromKey,to,!forced&&options.vanguardMove===true);
 const entered=g.tiles?.[to];
 if(entered?.weatheredMapReveal1061){
  const locations=typeof module==='object'&&module.exports?require('./location-quest-rules-33627.js'):globalThis.ascLocationQuestRules33627;
  const started=locations?.activateWeatheredMapReveal(g,h,fromKey,to);
  if(started&&forced&&['Enemy Phase','World Phase'].includes(g.phase)&&entered.id==='L043'&&locations.grantRevealArmor(g,h,entered.id)){
   locations.markReveal(g,to,h);
   log(options,`Blanketing Fog: ${h} gains +1 Armor until the start of their next turn.`);
  }
 }
 // Both grants cover the same next Move Action.
 if(!forced&&(options.moveGrant1061==='SD033'||options.moveGrant1061==='LT140'))movementRules()?.consume(g,h);
 if(!forced&&options.arrowsMove)encounterEffects()?.settleArrowsMove(g,h,fromKey,to,options.arrowsMove);
 if(g.campaign?.currentQuest==='Q035'&&g.campaign.c34Quest?.id==='Q035'&&g.tiles?.[to]?.id==='L122'){
  (g.campaign.c34Quest.flags??={}).q035CoreReached=to;
 }
 if(g.tiles?.[to]?.id==='L045')firstVisitRules()?.oakEntry(g,h,fromKey,{forced});
 if(!forced){
  if(!options.enemyActivationMove1061){
   S.recordEquipmentMove(g,h,!options.teleport1061&&openRevealedConnection(g,fromKey,to));
   recordDuelistTempo(g,h);
  }
  movementRules()?.recordVoluntaryMove(g,h);
  for(const effect of [...heroEffects(g,h,'movePenalty')])if(effect.nextMoveOnly)retire(g,effect);
 }
 pieceEvent(g,'heroEntry',h,options);
 for(const effect of M?.entry(g,h,fromKey,to,state(g).pieces,{forced,log:options.log})||[])apply(g,effect,options);
 q047ReleasePendingChokes(g,options);
 if(g.tiles?.[to]?.id==='L159'){
  const locations=typeof module==='object'&&module.exports?require('./location-quest-rules-33627.js'):globalThis.ascLocationQuestRules33627;
  locations?.q047RecordGateEntry?.(g,h,to);
 }
 if((g.tiles[to]?.enemies||[]).some(enemy=>num(enemy.hp)>0))removeShadowleatherHidden(g,h);
 for(const q of all(g)){const hero=normalHero(g,h,options);run(g,q.en,'unitMoved',[hero,fromKey],options);if(q.key===to)run(g,q.en,'heroEntry',[hero],options)}
 healingRules()?.prayerOfShelter(g,h,to,options);
 if(options.scoutCompass!==false&&openRevealedConnection(g,fromKey,to))scoutCompass()?.record(g,h,fromKey,to);
 reconcileTethers(g);return true}
function moveCost(g,h,toKey,{forced=false,forcedKind,free=false,moveAction=false,caveInMove=false,arrowsMove=true,fromKey=key(pos(g,h))}={}){const b=body(g,h);if(!b||!g.tiles?.[toKey])return {allowed:false,cost:0,error:'Choose a revealed connected Location.'};if(forced){const error=forcedMoveImmunity(g,h,forcedKind);return error?{allowed:false,cost:0,error}:{allowed:true,cost:0}}if(movementEnded(g,h))return {allowed:false,cost:0,error:'Movement has ended for this Hero this turn.'};if(free&&heroEffects(g,h,'suppressFreeMove').length)return {allowed:false,cost:0,error:'Suppressing Bolt prevents a free Move until the end of the next turn.'};const penalties=heroEffects(g,h,'movePenalty').reduce((n,e)=>n+num(e.amount),0),barricade=state(g).pieces.some(p=>p.kind==='Barricade'&&p.key===toKey&&p.active!==false)?1:0;const markers=M?.movementCost(g,h,fromKey,toKey,state(g).pieces)||{cost:0,reasons:[]};const tower=moveAction?towerShield()?.cost(g,h)||0:0;
 const arrows=arrowsMove&&encounterEffects()?.arrowsMove(g,fromKey,toKey);
 const rubble=caveInMove?caveInDeparture(g,h,fromKey,toKey):null;
 return {allowed:true,cost:penalties+barricade+markers.cost+tower+(arrows?.cost||0)+(rubble?.cost||0),penalties,barricade,markers,tower,
  ...(arrows?{arrows}:{}),...(rubble?{caveInDeparture:rubble}:{})}}
function holdLineAllowsEnemyMove(g,enemy,ctx,move){
 if(!Support.holdLineArmor(g,'Aldric')||move.forced)return true;
 const cardAllowsDeparture=A.movement(ctx).ignoreEngagement||
  move.ignoreEngagement&&(!!move.ability||B.strategyFor(ctx.enemy).repositionEngaged||enemyId(enemy)==='E045'&&move.specialStep);
 return Support.holdLineAllowsDeparture(g,enemy,ctx.enemy.key,{cardAllowsDeparture});
}
const holdLineChoiceOp='ANSWER_ALDRIC_HOLD_LINE_1061';
function holdLineHeroTurn(g){
 return g.phase==='Hero Phase'&&(g.roomAuthority3300?g.roomAuthority3300.turnHero:g.activeHero)==='Aldric'&&
  !g.passedHeroes32521?.Aldric&&Support.holdLineArmor(g,'Aldric')>0;
}
function pendingHoldLineDeparture(g,h='Aldric'){
 return h==='Aldric'&&g?.phase==='Hero Phase'&&Support.holdLineArmor(g,h)>0?
  Support.holdLineReceipt(g)?.pending?.[0]??null:null;
}
function shieldChargePushDestinations1061(g,fromKey){
 if(!g?.tiles?.[fromKey])return [];
 return edges(g,fromKey).filter(edge=>!edge.blocked&&!edge.fractured&&openRevealedConnection(g,fromKey,edge.key))
  .map(edge=>edge.key);
}
function pendingShieldChargePush1061(g,h='Aldric'){
 const offer=g?.shieldChargePush1061;
 if(h!=='Aldric'||g?.phase!=='Hero Phase'||num(body(g,h)?.hp)<=0||!offer||offer.scope!==scope(g)||offer.round!==g.round||
    key(pos(g,h))!==offer.fromKey)return null;
 const target=find(g,offer.enemyId,false),destinations=shieldChargePushDestinations1061(g,offer.fromKey);
 return target?.key===offer.fromKey&&num(target.en.hp)>0&&destinations.length?{...offer,destinations}:null;
}
function consumeShieldChargeMasonry1061(g,fromKey){
 const tile=g?.tiles?.[fromKey];
 if(tile?.id!=='L005'||tile.unstableMasonryUsedRound===g.round)return false;
 tile.unstableMasonryUsedRound=g.round;
 return true;
}
function deferHoldLineDeparture(g,en,move,options={}){
 const stance=Support.holdLineReceipt(g);
 if(!stance||stance.round!==g.round||!holdLineHeroTurn(g)||options.preview)return false;
 const source=find(g,en,false);
 if(!source||source.key!==key(pos(g,'Aldric'))||!openRevealedConnection(g,source.key,move.toKey))return false;
 const enemyId=String(en.roomEnemyId3301||source.uid),departures=stance.departures??={};
 const waiting=stance.pending?.find(offer=>offer.enemyId===enemyId);
 if(waiting){options.onHoldLineDeparture?.(waiting);return true}
 if(Object.hasOwn(departures,enemyId))return false;
 const id=`H001-008:${stance.cardUid}:${enemyId}`;
 departures[enemyId]=id;
 if(move.noReactions||num(g.actions)-num(g.attackOnlyActions)<1||!legendaryBastion()?.basicAttackPlan(g,'Aldric',enemyId))return false;
 const pending={id,cardUid:stance.cardUid,enemyId,fromKey:source.key,toKey:move.toKey,move:clone(move),
  ...(options.trapRolls?{trapRolls:clone(options.trapRolls)}:{}),
  ...(options.mechanicalTrapRolls?{mechanicalTrapRolls:clone(options.mechanicalTrapRolls)}:{}),
  ...(options.worldrootRolls?{worldrootRolls:clone(options.worldrootRolls)}:{})};
 (stance.pending??=[]).push(pending);
 options.onHoldLineDeparture?.(pending);
 return true;
}
function answerHoldLineDeparture(g,h,{offerId,accept}={},options={}){
 const pending=pendingHoldLineDeparture(g,h),stance=Support.holdLineReceipt(g);
 if(!pending||!holdLineHeroTurn(g)||pending.id!==offerId||typeof accept!=='boolean')return {error:'That Hold the Line departure is no longer pending.'};
 const source=find(g,pending.enemyId,false);
 const waiting=source?.key===pending.fromKey&&openRevealedConnection(g,pending.fromKey,pending.toKey);
 const ready=accept&&waiting&&legendaryBastion()?.basicAttackPlan(g,h,pending.enemyId);
 if(accept&&waiting&&(!ready||num(g.actions)-num(g.attackOnlyActions)<1))return {error:'The departure strike needs one saved Action and a legal Basic Attack.'};
 stance.pending.shift();
 const enemyDamage=[];
 let moved=false;
 if(ready){
  g.actions--;
  const card={id:'H001-008',uid:pending.cardUid,speed:'Action'};
  const channel=channelAttack(g,h,card,ready.attack,{holdLineDeparture:true});
  if(channel){takeChannelAttack(g,h,channel,pending.id);log(options,`Arcane Channeling Staff — Channel: +${channel.bonus} Attack.`)}
  const hit=legendaryBastion().settleBasicAttack(g,h,ready,pending.id,'Hold the Line',{
   ...options,extraAttack:channel?.bonus||0,
  });
  enemyDamage.push({enemyId:hit.enemyId,hpBefore:hit.before,hpAfter:hit.after,tileBefore:ready.target.key,
   tileAfter:ready.target.key,removed:!!hit.defeated});
 }else if(waiting)log(options,'Aldric declines the Hold the Line strike.');
 const afterStrike=find(g,pending.enemyId,false);
 if(waiting&&afterStrike?.key===pending.fromKey){
  const hpBefore=num(afterStrike.en.hp);
  moved=moveUnit(g,{...pending.move,targetUid:pending.enemyId},
   {...options,trapRolls:pending.trapRolls,mechanicalTrapRolls:pending.mechanicalTrapRolls,
    worldrootRolls:pending.worldrootRolls,forcedMove:{byHero:!!pending.move.forced,attackerId:h}});
  if(moved){
   log(options,`${afterStrike.en.name} moves to ${g.tiles[pending.toKey].name}.`);
   enemyDamage.push({enemyId:pending.enemyId,hpBefore,hpAfter:num(afterStrike.en.hp),tileBefore:pending.fromKey,
    tileAfter:pending.toKey,removed:num(afterStrike.en.hp)<=0});
  }
 }
 const result={cost:Number(!!ready),holdLineDeparture:{id:pending.id,accepted:!!ready,moved},enemyDamage,enemyChanged1074:true,
  ...(moved&&pending.move.forced?{forcedEnemyEntry:{enemyId:pending.enemyId,from:pending.fromKey,to:pending.toKey}}:{})};
 if(options.commandId)(stance.answers??=[]).push({commandId:options.commandId,offerId,accept,result:clone(result)});
 return result;
}
function removeBackAlleysHidden1061(en,from){
 if(from?.id!=='L069'||!S.conditions(en).some(condition=>condition?.sourceId==='L069'&&S.name(condition)==='Hidden'))return;
 en.conditions=en.conditions.filter(condition=>condition?.sourceId!=='L069'||S.name(condition)!=='Hidden');
}
const holdFastEnemyMoves1061=Object.freeze({
 E010:'CrushingBlow',E024:'BoarCharge',E032:'CrushingCommand',E050:'SovereignsDecree',
 E060:'ReelIn',E068:'HeartsDecree',E087:'Rootmind',E098:'Undertow',E103:'ChainLash',
 E106:'DeepPulse',E125:'SolarGravity'
});
function holdFastEnemyMove1061(source,sourceId,ability){
 return !!source&&enemyId(source.en)===sourceId&&Object.hasOwn(holdFastEnemyMoves1061,sourceId)&&
  ability===sourceId+'.'+holdFastEnemyMoves1061[sourceId];
}
function holdFastPreventsMove1061(g,e,options={}){
 const hero=e?.targetId,receipt=S.holdFast1061(g),unit=body(g,hero);
 if(!receipt||receipt.recipients[hero]!==null||e.type!=='moveHero'||e.forced!==true||
    !S.holdFastArmor1061(g,hero)||!(Number(unit?.hp)>0)||S.offBoard(unit)||
    key(pos(g,hero))!==e.fromKey||e.fromKey===e.toKey||!openRevealedConnection(g,e.fromKey,e.toKey)||
    Number(e.round)!==Number(g.round)||e.phaseToken!==phaseToken(g))return false;
 const source=e.sourceUid&&find(g,e.sourceUid,true);
 if(!holdFastEnemyMove1061(source,e.sourceId,e.ability))return false;
 receipt.recipients[hero]={hero,sourceUid:source.uid,sourceId:e.sourceId,ability:e.ability,
  fromKey:e.fromKey,toKey:e.toKey,round:Number(g.round),activationToken:String(e.activationToken)};
 log(options,`Hold Fast: ${hero} ignores movement from ${e.ability.split('.')[1].replace(/([a-z])([A-Z])/g,'$1 $2')}.`);
 return true;
}
function holdFastPhase1061(before,after,{immediateEnemy}={}){
 const prior=S.holdFast1061(before),next=S.holdFast1061(after),blocks=[];
 if(!prior||scope(before)!==scope(after))return {blocks};
 const error={error:'Keep Hold Fast and its exact Enemy movement receipts while resolving the phase.'};
 if(!next||next.scope!==prior.scope||next.cardUid!==prior.cardUid||
    Object.keys(prior.recipients).length!==Object.keys(next.recipients||{}).length)return error;
 for(const [hero,old] of Object.entries(prior.recipients)){
  const block=next.recipients[hero];
  if(old||block===null){
   if(JSON.stringify(old)!==JSON.stringify(block))return error;
   continue;
  }
  if(!block||hero!==block.hero||block.round!==Number(before.round)||typeof block.sourceUid!=='string'||
     typeof block.activationToken!=='string'||!block.activationToken.startsWith(phaseToken(before)+':'+block.sourceUid+':')||
     !/^\d+$/.test(block.activationToken.split(':').at(-1))||
     block.fromKey===block.toKey||!openRevealedConnection(before,block.fromKey,block.toKey))return error;
  const origin=find(before,block.sourceUid,true),returned=find(after,block.sourceUid,true),source=origin||returned;
  if(!holdFastEnemyMove1061(source,block.sourceId,block.ability)||
     (immediateEnemy&&source.uid!==immediateEnemy&&source.en.roomEnemyId3301!==immediateEnemy)||
     (returned?.en.enemyState1074?.activationToken&&!returned.en.enemyState1074.activationToken.startsWith(phaseToken(before)+':')))return error;
  blocks.push({hero,sourceUid:block.sourceUid,sourceId:block.sourceId,ability:block.ability,
   fromKey:block.fromKey,toKey:block.toKey,round:block.round,activationToken:block.activationToken});
 }
 return {blocks};
}
function moveUnit(g,e,options={}){
 const from=e.type==='moveHero'?key(pos(g,e.targetId)):find(g,e.targetUid)?.key,to=String(e.toKey||'');if(!from||!g.tiles?.[to]||from===to||!edges(g,from).some(x=>x.key===to&&!x.blocked&&!x.fractured))return false;
 if(e.type==='moveHero'&&e.forced&&e.fromKey!=null&&from!==e.fromKey)return false;
 const immunity=e.type==='moveHero'&&e.forced&&forcedMoveImmunity(g,e.targetId,e.ability);
 if(immunity){log(options,immunity);return false}
 if(goblinbreakerPreventsPush(g,e)){log(options,goblinbreakerPushBlocked);return false}
 if(e.type==='moveHero'&&e.forced&&e.sourceUid&&find(g,e.sourceUid,true)&&legendaryBastion()?.lastCitadel?.active(g,e.targetId))return false;
 if(e.type==='moveHero'){const b=body(g,e.targetId);if(!b||num(b.hp)<=0||!e.forced&&movementEnded(g,e.targetId)||e.forced&&(towerShield()?.protectsPush(g,e.targetId,e.ability)||e.targetId==='Garruk'&&titanUnbound()?.active(g)||legendaryBastion()?.active(g,e.targetId)))return false;if(holdFastPreventsMove1061(g,e,options))return false;const p=pos(g,e.targetId),[x,y]=to.split(',').map(Number);p.x=x;p.y=y;heroMoved(g,e.targetId,from,{...options,forced:!!e.forced});return true}
 const q=find(g,e.targetUid);if(!q||num(q.en.hp)<=0)return false;
 const ctx=context(g,q.en,options),breakwater=e.breakwaterSection&&ctx.quest.id==='Q052';
 const engaged=breakwater?B.engagedAt(ctx,from):ctx.heroes.some(h=>h.hp>0&&h.key===from)||ctx.blockers.some(b=>b.key===from);
 if(!holdLineAllowsEnemyMove(g,q.en,ctx,e)){log(options,'Hold the Line prevents '+q.en.name+' from voluntarily leaving Aldric’s Location.');return false}
 if(e.forced){const permitted=A.forcedMoveAllowed(ctx);applyPlan(g,q.en,permitted,options);if(!permitted.allowed)return false}
 else if(!e.ignoreEngagement&&engaged)return false;
 if(!e.forced&&(S.movementError(q.en)||cripplingShotActive(g,q.en)))return false;
 if(deferHoldLineDeparture(g,q.en,e,options))return false;
 const hadEnemy=(g.tiles[to].enemies||[]).some(enemy=>num(enemy.hp)>0);
 q.t.enemies=q.t.enemies.filter(x=>x!==q.en);(g.tiles[to].enemies??=[]).push(q.en);(q.en.enemyState1074??={}).movedThisActivation=num(q.en.enemyState1074.movedThisActivation)+1;q.en.movedThisActivation322=q.en.enemyState1074.movedThisActivation;
 removeBackAlleysHidden1061(q.en,q.t);
 militiaSpearEntry(g,q.en,to);
 // Passive Armor still records Enemy entry when the Move skips Reaction windows.
 closeGuardEntry(g,q.en,to);
 const entry=entryLoot1061(g,q.en,options);
 if(entry){options.entryLoot?.(entry,q.en);if(entry.defeated)g.tiles[to].enemies=g.tiles[to].enemies.filter(en=>en!==q.en)}
 if(q.en.hp>0&&!hadEnemy)shadowleatherEngagement(g,to);
 if(q.en.hp>0&&(!entry||g.tiles[to].enemies.includes(q.en)))run(g,q.en,'unitMoved',[context(g,q.en,options).enemy,from,e],options);
 reconcileTethers(g);return true;
}
function partyHoldsQuestItem(g,id){
 return (g.partyQuestItems||[]).some(item=>(typeof item==='string'?item:item?.id)===id&&(typeof item==='string'||item.qty==null||num(item.qty)>0));
}
const wargHunterSlowReload='Warg-Hunter Crossbow — Slow Reload prevents a third Attack this turn.';
function printedBeast(enemy){
 const printed=C.byId[enemyId(enemy)];
 return printed?.type==='Beast'||String(printed?.traits||'').split(';').some(trait=>trait.trim()==='Beast');
}
function wargHunterAttack(g,attack){
 const hero=attack?.attackerId;
 return attack?.isAttack===true&&!attack.equipmentRider1061&&(attack.attackerKind==null||attack.attackerKind==='hero')&&
  party(g).includes(hero)&&S.wearWeapon(g,hero,'EQ114');
}
function activeHeroTurn(g){
 const owner=g.roomAuthority3300?g.roomAuthority3300.turnHero:g.activeHero;
 if(g.phase!=='Hero Phase'||!party(g).includes(owner)||
    g.campaign?.downtime||g.campaign?.campaignEnded)return null;
 return heroTurnToken(g,owner);
}
function wargHunterShots(g,hero,turn=activeHeroTurn(g)){
 const entry=g.enemyRules1074?.scope===scope(g)&&g.enemyRules1074.receipts?.wargHunter1061?.[hero];
 return turn&&entry?.turn===turn?entry.attacks:[];
}
function wargHunterAttacksRemaining(g,hero){
 return S.wearWeapon(g,hero,'EQ114')?Math.max(0,2-wargHunterShots(g,hero).length):Infinity;
}
function wargHunterAttackBlocked(g,hero,frameId){
 if(!S.wearWeapon(g,hero,'EQ114'))return false;
 const attacks=wargHunterShots(g,hero);
 return attacks.length>=2&&(!frameId||!attacks.includes(frameId));
}
function recordWargHunterAttack(g,attack,frameId){
 if(!wargHunterAttack(g,attack))return true;
 const hero=attack.attackerId,turn=activeHeroTurn(g);
 if(!turn)return true;
 const id=frameId??attack.eventId??null,prior=wargHunterShots(g,hero,turn);
 if(id&&prior.includes(id))return true;
 if(prior.length>=2)return false;
 (state(g).receipts.wargHunter1061??={})[hero]={turn,attacks:[...prior,id]};
 return true;
}
function lightningHeroCard(card){
 return [card?.traits,card?.keywords,card?.Traits,card?.Keywords].flat()
  .some(value=>String(value||'').split(/[;,]/).some(tag=>tag.trim().toLowerCase()==='lightning'));
}
const malacharAttackCards1061=new Set([
 'H011-001','H011-002','H011-003','H011-004','H011-005','H011-006',
 'H011-007','H011-008','H011-009','H011-010','H011-017','H011-020',
]);
function malacharAttackMinimum1061(cardId){
 return Number(malacharAttackCards1061.has(cardId));
}
function arcaneOverloadBudget1061(g){
 const xp=g.xp?.Malachar,level=num(g.levels?.Malachar,1),round=Number(g.round);
 const rank=xp===undefined?Math.max(1,level):num(xp)>=2000?6:num(xp)>=900?4:1;
 const limit=rank>=6?2:1,bonus=rank>=4?3:2;
 const receipts=g.enemyRules1074?.scope===scope(g)?g.enemyRules1074.receipts:null;
 const receipt=receipts?.arcaneOverloadUses1061,inferno=receipts?.infernoOverload1061;
 const prior=inferno?.round===round?[{...inferno,cardId:'H011-006'}]:
  S.body(g,'Malachar')?.overloadRound===round?[{cardId:null}]:[];
 const uses=receipt?.round===round&&Array.isArray(receipt.uses)?receipt.uses:prior;
 return {limit,bonus,remaining:Math.max(0,limit-uses.length),uses};
}
function recordArcaneOverload1061(g,cast){
 const budget=arcaneOverloadBudget1061(g),body=S.body(g,'Malachar');
 if(!body||!budget.remaining||budget.uses.some(use=>use.commandId&&use.commandId===cast.commandId))return false;
 state(g).receipts.arcaneOverloadUses1061={round:Number(g.round),uses:[...budget.uses,cast]};
 body.overloadRound=Number(g.round);
 return true;
}
function fireHeroCard(card){
 return [card?.traits,card?.keywords,card?.Traits,card?.Keywords].flat()
  .some(value=>String(value||'').split(/[;,]/).some(tag=>tag.trim().toLowerCase()==='fire'));
}
function kindledFocusReceipt(g,hero){
 const store=g.enemyRules1074,receipt=store?.receipts?.kindledFocus1061?.[hero];
 return store?.scope===scope(g)&&receipt?.round===Number(g.round)?receipt:null;
}
function kindledFocusReady(g,hero){
 return S.wearWeapon(g,hero,'EQ121')&&!kindledFocusReceipt(g,hero)&&
  body(g,hero)?.equipmentLoot33612?.['eq121:round']!==Number(g.round);
}
function kindledFocusCast(g,attack){
 const hero=attack.attackerId,claim=attack.kindledFocus1061;
 if(!claim||attack.isAttack!==true||attack.equipmentRider1061||['enemy','environment'].includes(attack.attackerKind)||
    !party(g).includes(hero)||num(body(g,hero)?.hp)<=0||!S.wearWeapon(g,hero,'EQ121'))return null;
 const used=kindledFocusReceipt(g,hero);
 if(used)return used.cardUid===claim.cardUid&&used.castId===claim.castId?used:null;
 return kindledFocusReady(g,hero)?claim:null;
}
function staticFocusUsed(g,hero){
 const round=Number(g.round),store=g.enemyRules1074,used=store?.receipts?.staticFocus1061;
 return store?.scope===scope(g)&&used?.round===round&&Array.isArray(used.heroes)&&used.heroes.includes(hero)||
  body(g,hero)?.equipmentLoot33612?.['eq122:round']===round;
}
function markStaticFocus(g,hero,round=Number(g.round)){
 const receipts=state(g).receipts,used=receipts.staticFocus1061;
 const heroes=used?.round===round&&Array.isArray(used.heroes)?used.heroes:[];
 receipts.staticFocus1061={round,heroes:[...new Set([...heroes,hero])]};
}
function secondaryLightningWeapon(g,hero){
 const weapon=g.equipped?.[hero]?.Weapon;
 return ['EQ018','EQ070','EQ122'].includes(weapon)&&S.wearWeapon(g,hero,weapon)?weapon:null;
}
function stormBowBasicCopy1061(g,hero){
 const copy=g.equippedInstances1061?.[hero]?.Weapon;
 const owner=g.roomAuthority3300?g.roomAuthority3300.turnHero:g.activeHero;
 if(owner!==hero||!activeHeroTurn(g)||num(body(g,hero)?.hp)<=0||!S.wearWeapon(g,hero,'EQ049'))return null;
 // The one ordinary Epic card comes from stock without attachment metadata.
 if(!copy)return 'EQ049';
 return copy.id==='EQ049'&&typeof copy.instanceId==='string'&&copy.instanceId?copy.instanceId:null;
}
function stormBowLegacyChainSpent1061(g,hero){
 const round=num(g.round),receipt=state(g).receipts.stormBowChain1061?.[hero];
 return receipt?.round!==round&&body(g,hero)?.equipmentLoot33612?.['eq049chain:round']===round;
}
function stormBowBasicReady1061(g,attack){
 const hero=attack?.attackerId,proof=attack?.stormBowBasic1061;
 return !!(proof?.copyId&&proof.copyId===stormBowBasicCopy1061(g,hero)&&
  attack.attackerKind==='hero'&&attack.isAttack===true&&attack.weaponAttack===true&&
  attack.weaponId==='EQ049'&&attack.equipmentCard1061==='BASIC'&&!attack.grant&&!attack.equipmentRider1061);
}
function stormBowPaidCard1061(cardId){
 return cardId==='H005-001'||cardId==='H005-002';
}
function stormBowCardProof1061(attack){
 return attack?.stormBowCard1061===undefined?attack?.stormBowHunterShot1061:attack.stormBowCard1061;
}
function stormBowCardReady1061(g,attack){
 const proof=stormBowCardProof1061(attack),hero=attack?.attackerId,cardId=attack?.equipmentCard1061;
 if(attack?.stormBowHunterShot1061!==undefined&&(attack.stormBowCard1061!==undefined||cardId!=='H005-001'))return false;
 return !!(hero==='Rowan'&&proof?.copyId&&proof.copyId===stormBowBasicCopy1061(g,hero)&&
  typeof proof.cardUid==='string'&&proof.cardUid&&attack.equipmentCardUid1061===proof.cardUid&&
  stormBowPaidCard1061(cardId)&&attack.weaponId==='EQ049'&&attack.weaponAttack===true&&
  attack.attackerKind==='hero'&&attack.isAttack===true&&!attack.grant&&!attack.equipmentRider1061);
}
function stormBowAttackCopy1061(g,attack){
 if(stormBowBasicReady1061(g,attack))return attack.stormBowBasic1061.copyId;
 return stormBowCardReady1061(g,attack)?stormBowCardProof1061(attack).copyId:null;
}
function advanceStormBowStaticTurn1061(store,hero,turn){
 const history=store.receipts.stormBowStatic1061?.[hero];
 if(history&&history.turn!==turn){
  history.previous=history.hits;
  history.hits=[];
  history.turn=turn;
 }
}
function stormBowStaticCharge1061(g,enemy,attack,options){
 const copyId=stormBowAttackCopy1061(g,attack);
 if(!copyId||num(enemy.hp)<=0||!find(g,enemy,false))return null;
 const hero=attack.attackerId,turn=heroTurnToken(g,hero);
 const copies=state(g).receipts.stormBowStatic1061??={};
 // Only a genuine Hero start advances the earlier-hit record. Reclaiming the same turn keeps it.
 const history=copies[hero]?.turn===turn?copies[hero]:(copies[hero]={turn,hits:[],previous:[]});
 const hit={copyId,enemyId:arcLightningTargetId(g,enemy)};
 const match=row=>row.copyId===hit.copyId&&row.enemyId===hit.enemyId;
 if(!history.hits.some(match))history.hits.push(hit);
 if(!history.previous.some(match))return null;
 if(S.has(enemy,'Staggered'))return {applied:true};
 const roll=kind=>{
  const supplied=options.stormBowStaticRolls1061?.[kind];
  const value=Number.isInteger(supplied)&&supplied>=1&&supplied<=6?supplied:1+Math.floor((options.random||Math.random)()*6);
  options.recordStormBowStaticRoll1061?.(kind,value);
  return value;
 };
 const applied=damageCondition(g,enemy,'Staggered',options,roll);
 log(options,applied?`Storm Bow — Static Charge: ${enemy.name} becomes Staggered.`:
  `Storm Bow — Static Charge: ${enemy.name} resists Staggered.`);
 return {applied};
}
function secondaryLightningItem(ability){
 if(ability==='Chain Shot')return 'Storm Bow';
 if(ability==='Chain Lightning')return 'Stormcleaver';
 return ability==='Static Focus'?'Storm Wand':'Wand of Sparks';
}
function secondaryLightningAbility(g,attack){
 const hero=attack?.attackerId,weapon=secondaryLightningWeapon(g,hero);
 if(stormBowAttackCopy1061(g,attack)&&!stormBowLegacyChainSpent1061(g,hero)&&
    state(g).receipts.stormBowChain1061?.[hero]?.turn!==activeHeroTurn(g))return 'Chain Shot';
 if(weapon==='EQ018'){
  const turn=activeHeroTurn(g);
  if(turn&&state(g).receipts.stormcleaverChain1061!==turn)
   return 'Chain Lightning';
 }
 if(weapon==='EQ070')return 'Arc Lightning';
 if(weapon==='EQ122'&&attack?.arcLightningCardUid1061&&!staticFocusUsed(g,hero))return 'Static Focus';
 return null;
}
function arcLightningTargets(g,tileKey,primary,attack,damage){
 const hero=attack?.attackerId,ability=secondaryLightningAbility(g,attack);
 const chain=ability==='Chain Lightning'||ability==='Chain Shot';
 if(!(Number(damage)>0)||!ability||!chain&&String(attack?.damageType||'').toLowerCase()!=='lightning'||
    ['enemy','environment'].includes(attack.attackerKind)||attack.arcLightningRider1061||
    !party(g).includes(hero)||num(body(g,hero)?.hp)<=0)return [];
 return (g.tiles?.[tileKey]?.enemies||[]).filter(enemy=>
  enemy!==primary&&num(enemy.hp)>0&&(!chain||!S.isConcealed(enemy)));
}
function arcLightningTargetId(g,enemy){return enemy.roomEnemyId3301||uid(g,enemy);}
function resolveArcLightning(g,tileKey,primary,attack,damage,chosen,options={}){
 const targets=arcLightningTargets(g,tileKey,primary,attack,damage);
 if(!targets.length&&chosen===undefined)return null;
 const ability=secondaryLightningAbility(g,attack);
 const target=chosen===undefined?(ability!=='Chain Shot'&&targets.length===1?targets[0]:null):
  targets.find(enemy=>arcLightningTargetId(g,enemy)===chosen);
 if(!target)return {error:`${ability||'The Lightning effect'} needs one different living Enemy in the damaged Enemy’s Location.`};
 if(ability==='Static Focus')markStaticFocus(g,attack.attackerId);
 if(ability==='Chain Lightning')state(g).receipts.stormcleaverChain1061=activeHeroTurn(g);
 if(ability==='Chain Shot'){
  const hero=attack.attackerId,round=num(g.round);
  (state(g).receipts.stormBowChain1061??={})[hero]={turn:activeHeroTurn(g),round};
  (body(g,hero).equipmentLoot33612??={})['eq049chain:round']=round;
 }
 return arcLightningDamage(g,tileKey,target,attack.attackerId,attack.eventId,options,ability);
}
function arcLightningDamage(g,tileKey,target,hero,eventId,options,ability='Arc Lightning'){
 const enemyId=arcLightningTargetId(g,target),hpBefore=num(target.hp);
 const arc=damageEnemy(g,target,1,{attackerId:hero,attackerKind:'hero',isAttack:false,weaponAttack:false,
  damageType:'Lightning',arcLightningRider1061:true,eventId:eventId&&eventId+':arc-lightning'},options);
 const hpAfter=num(target.hp);
 if(arc.damage){
  log(options,`${secondaryLightningItem(ability)} — ${ability}: ${target.name} suffers ${arc.damage} Lightning Damage.`);
 }
 return {enemyId,tileKey,hpBefore,hpAfter,damage:arc.damage,defeated:arc.defeated,
  ...(arc.thunderCrash?{thunderCrash:arc.thunderCrash}:{})};
}
const glaiveSweepingArcError1061='Sweeping Arc requires the equipped Glaive’s current Basic Attack and one different visible Enemy in its target’s Location.';
function glaiveSweepingArcCard1061(hero,id){
 return hero==='Lyra'&&['H002-001','H002-002','H002-003','H002-005','H002-016','H002-020'].includes(id);
}
function glaiveSweepingArcWeaponCopy1061(g,hero){
 if(!S.wearWeapon(g,hero,'EQ035'))return null;
 const gear=typeof module==='object'&&module.exports?require('./equipment-instances-1061.js'):globalThis.ascEquipmentInstances1061;
 const weapon=gear?.equippedAt(g,hero,'Weapon');
 return weapon&&weapon.id!=='EQ035'?null:weapon?.instanceId??'EQ035';
}
function glaiveSweepingArcCopy1061(g,tileKey,attack,card){
 const hero=attack?.attackerId,unit=body(g,hero);
 if(g.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded||!party(g).includes(hero)||
    num(unit?.hp)<=0||S.actionError(unit)||!S.wearWeapon(g,hero,'EQ035')||
    attack.attackerKind!=='hero'||attack.isAttack!==true||attack.weaponAttack!==true||attack.melee!==true||attack.ranged!==false||
    attack.weaponId!=='EQ035'||attack.grant||attack.equipmentRider1061)return null;
 if(card){
  if(attack.equipmentBasic1061!==undefined||!glaiveSweepingArcCard1061(hero,card.cardId)||
     attack.equipmentCard1061!==card.cardId||attack.equipmentCardUid1061!==card.cardUid||
     typeof card.cardUid!=='string'||!card.cardUid||key(pos(g,hero))!==tileKey)return null;
 }else if(attack.equipmentBasic1061!=='EQ035'||attack.equipmentCard1061!=='BASIC'||!equipmentMeleeReachTarget(g,hero,tileKey))return null;
 return glaiveSweepingArcWeaponCopy1061(g,hero);
}
function glaiveSweepingArcTargets1061(g,tileKey,primary){
 return (g.tiles?.[tileKey]?.enemies||[]).filter(enemy=>enemy!==primary&&num(enemy.hp)>0&&!S.isConcealed(enemy));
}
function resolveGlaiveSweepingArc1061(g,tileKey,primary,attack,selection,options={}){
 const copyId=glaiveSweepingArcCopy1061(g,tileKey,attack,options.glaiveCard);
 if(!copyId||selection?.copyId!==copyId||Object.keys(selection).length!==2||!Object.hasOwn(selection,'targetId'))
  return {error:glaiveSweepingArcError1061};
 if(selection.targetId===null)return null;
 const target=glaiveSweepingArcTargets1061(g,tileKey,primary).find(enemy=>arcLightningTargetId(g,enemy)===selection.targetId);
 if(!target)return {error:glaiveSweepingArcError1061};
 return glaiveSweepingArcDamage1061(g,tileKey,target,attack,options);
}
function glaiveSweepingArcDamage1061(g,tileKey,target,attack,options){
 const hpBefore=num(target.hp),enemyId=arcLightningTargetId(g,target);
 const arc=damageEnemy(g,target,2,{attackerId:attack.attackerId,attackerKind:'hero',isAttack:false,weaponAttack:false,
  equipmentRider1061:true,eventId:attack.eventId+':sweeping-arc'},options);
 if(arc.error)return arc;
 log(options,`Glaive of the Eclipse — Sweeping Arc: ${target.name} suffers ${arc.damage} Damage.`);
 return {enemyId,tileKey,hpBefore,hpAfter:num(target.hp),damage:arc.damage,defeated:arc.defeated};
}
function glaiveRiposteCopy1061(g,hero,tileKey){
 const unit=body(g,hero),tile=g.tiles?.[tileKey];
 return hero==='Lucien'&&party(g).includes(hero)&&num(unit?.hp)>0&&!S.actionError(unit,{duringTurn:false})&&
  !g.campaign?.downtime&&!g.campaign?.campaignEnded&&tile&&tile.revealed!==false&&!tile.unrevealed&&!tile.faceDown&&key(pos(g,hero))===tileKey?
  glaiveSweepingArcWeaponCopy1061(g,hero):null;
}
function glaiveRiposteArcTargets1061(g,proof){
 if(!proof)return [];
 const {hero,fromKey,activationToken,copyId,attack,enemyId}=proof;
 if(!copyId||copyId!==glaiveRiposteCopy1061(g,hero,fromKey)||typeof activationToken!=='string'||
    !activationToken.startsWith(phaseToken(g)+':')||attack?.weaponId!=='EQ035'||attack.attackerId!==hero||
    attack.isAttack!==true||attack.weaponAttack!==true||attack.ranged!==false||attack.equipmentCard1061!=='BASIC'||
    typeof attack.eventId!=='string'||!attack.eventId||!enemyId)return [];
 return glaiveSweepingArcTargets1061(g,fromKey,find(g,enemyId)?.en).filter(enemy=>arcLightningTargetId(g,enemy)!==enemyId);
}
function resolveGlaiveRiposteArc1061(g,proof,targetId,options={}){
 const target=glaiveRiposteArcTargets1061(g,proof).find(enemy=>arcLightningTargetId(g,enemy)===targetId);
 return target?glaiveSweepingArcDamage1061(g,proof.fromKey,target,proof.attack,options):{error:glaiveSweepingArcError1061};
}
const arcLightningChoiceField='stormwovenArcLightning1061';
const arcLightningChoiceOp='ARC_LIGHTNING_CHOOSE_1061';
const arcLightningPhaseField='arcLightningPhaseReceipts1061';
function pendingArcLightning(g,hero){
 const saved=g?.[arcLightningChoiceField];
 if(!Array.isArray(saved))return [];
 const current=scope(g);
 return saved.filter(offer=>offer?.scope===current&&Array.isArray(offer.candidates)&&(!hero||offer.hero===hero)&&
  num(body(g,offer.hero)?.hp)>0&&(g.tiles?.[offer.tileKey]?.enemies||[]).some(enemy=>
   num(enemy.hp)>0&&offer.candidates.includes(arcLightningTargetId(g,enemy))));
}
function stormwovenArcLightning(g,tileKey,primary,hero,damage,eventId,options={}){
 const attack={attackerId:hero,attackerKind:'hero',isAttack:false,weaponAttack:false,damageType:'Lightning',eventId};
 const targets=arcLightningTargets(g,tileKey,primary,attack,damage);
 if(targets.length<2)return resolveArcLightning(g,tileKey,primary,attack,damage,undefined,options);
 const id=eventId+':choose-arc';
 const offer={id,scope:scope(g),hero,tileKey,eventId,candidates:targets.map(enemy=>arcLightningTargetId(g,enemy))};
 g[arcLightningChoiceField]=[...pendingArcLightning(g),offer];
 return {offer};
}
function chooseArcLightning(g,hero,{offerId,targetId}={},options={}){
 const offer=pendingArcLightning(g,hero).find(choice=>choice.id===offerId);
 if(!offer||typeof targetId!=='string'||!offer.candidates.includes(targetId))
  return {error:'Choose one of the current Arc Lightning targets for your Hero.'};
 const target=(g.tiles[offer.tileKey]?.enemies||[]).find(enemy=>num(enemy.hp)>0&&arcLightningTargetId(g,enemy)===targetId);
 if(!target)return {error:'The Arc Lightning target is no longer available.'};
 const result=arcLightningDamage(g,offer.tileKey,target,hero,offer.eventId,options);
 const remaining=pendingArcLightning(g).filter(choice=>choice.id!==offer.id);
 if(remaining.length)g[arcLightningChoiceField]=remaining;
 else delete g[arcLightningChoiceField];
 return result;
}
function preserveArcLightningChoices(before,next,{freshAttempt=false}={}){
 const pending=!freshAttempt&&scope(before)===scope(next)?pendingArcLightning(before):[];
 if(pending.length)next[arcLightningChoiceField]=clone(pending);
 else delete next[arcLightningChoiceField];
}
function crossbowArmorPiercer(g,attack){
 const hero=attack.attackerId;
 const weapon=g.equipped?.[hero]?.Weapon,armorBypass=weapon==='EQ053'?1:weapon==='EQ054'?2:0;
 return armorBypass&&attack.isAttack===true&&!attack.equipmentRider1061&&(attack.attackerKind==null||attack.attackerKind==='hero')&&
  (attack.weaponId===weapon||attack.weaponId==null&&attack.weaponAttack===true)&&
  S.wearWeapon(g,hero,weapon)&&party(g).includes(hero)&&num(body(g,hero)?.hp)>0?armorBypass:0;
}
function enemyArmor(g,en,attack={},options={}){
 const ctx=context(g,en,{...options,attack});
 const namesOfEmberdeep=ctx.enemy.id==='E065'&&ctx.tiles[ctx.enemy.key]?.id==='L108'&&!partyHoldsQuestItem(g,'LT169')?-1:0;
 const beastBolt=Number(wargHunterAttack(g,attack)&&printedBeast(en));
 return num(A.armor?.(ctx,attack))+buffs(g,uid(g,en),'armor')+namesOfEmberdeep-sunderingArmorLoss(g,en)-crossbowArmorPiercer(g,attack)-beastBolt;
}
function judgmentArmor1061(g,attack,armor,fullArmor=armor){
 const hero=attack.attackerId,unit=body(g,hero);
 return fullArmor>=3&&attack.isAttack===true&&!attack.equipmentRider1061&&(!attack.attackerKind||attack.attackerKind==='hero')&&
  party(g).includes(hero)&&num(unit?.hp)>0&&!S.offBoard(unit)&&S.wearWeapon(g,hero,'EQ026')?0:armor;
}
function effectiveEnemyArmor(g,en,attack={},options={}){
 if(heroAttacks()?.usesArcaneBallista(g,attack.attackerId,attack))return 0;
 const printed=C.byId[enemyId(en)];
 const base=num(en.__c34BaseArmor??en.__c56BaseArmor??en.armor,printed?.armor);
 const armor=Math.max(0,S.armorValue(en,base+Number(S.has(en,'Guarded')))+enemyArmor(g,en,attack,options));
 return judgmentArmor1061(g,attack,armor);
}
function enemyAttackPenalty(g,en,attack={},options={}){return num(A.attackPenalty?.(context(g,en,{...options,attack}),attack))}
const elementalEnemyKeywords1061=new Set(['Arcane','Cold','Fire','Lightning','Nature','Poison','Radiant','Shadow']);
function enemyAttackDamageType1061(source,attack={}){
 if(attack.damageType!=null)return attack.damageType;
 const id=enemyId(source),keywords=String(C.byId[id]?.keywords||'').split(/[;,]/).map(value=>value.trim());
 if(keywords.includes('Lightning'))return 'Lightning';
 if(attack.ability===id+'.BasicAttack'&&!keywords.some(keyword=>elementalEnemyKeywords1061.has(keyword)))return 'Physical';
 return undefined;
}
function attackMods(g,en,target,attack={},options={}){
 const ctx=context(g,en,{...options,attack,preview:!!attack.preview}),h=typeof target==='string'?ctx.heroes.find(x=>x.id===target):target;
 const r=A.attackMods(ctx,h);
 if(!attack.preview)applyPlan(g,en,r,options);
 const echo=state(g).caveEcho1061,enemyUid=uid(g,en);
 let attackBonus=num(r.attackBonus)+buffs(g,enemyUid,'attack',h?.id);
 if(wearsGoblinbreakerMail(g,h?.id)&&printedGoblin(en))attackBonus--;
 if(echo?.uid===enemyUid&&echo.round===num(g.round,1))attackBonus++;
 if(ctx.tiles[ctx.enemy.key]?.id==='L011'){
  const classifications=[ctx.enemy.type,ctx.enemy.traits].flat().flatMap(value=>String(value??'').split(';'));
  if(classifications.some(value=>/^(Undead|Demonic)$/i.test(value.trim())))attackBonus--;
 }
 return {...r,attackBonus};
}
const spiritWolfHitsField='spiritWolfHits1061';
const dieIsLegal=die=>Number.isSafeInteger(die)&&die>=1&&die<=6;
function resolveSpiritWolfAttack(g,en,wolfId,die,options={}){
 const ctx=context(g,en,options),wolf=ctx.spiritWolf,source=find(g,en,false),activation=en.enemyState1074?.activationToken;
 if(!source||en.hp<=0||!activation?.startsWith(`${phaseToken(g)}:${source.uid}:`)||num(en.enemyState1074.attackCount)||
    !wolf||wolf.id!==wolfId||!dieIsLegal(die)||Support.target(g,...source.key.split(',').map(Number))||
    !A.actionPlan(ctx,B.chooseTarget(ctx)).attacks.some(attack=>attack.targetKind==='spiritWolf'&&attack.targetId===wolfId))return null;
 const distance=B.distance(ctx,source.key,wolf.key);
 if(distance>B.attackRange(ctx,ctx.enemy,source.key,wolf.key,distance))return null;
 const ranged=B.attackKind(ctx.enemy,distance)==='ranged';
 const base=Math.max(0,ctx.enemy.attack-Number(S.has(en,'Staggered'))-Number(S.has(en,'Weakened'))+
  Number(S.has(en,'Inspired'))+S.attackModifier(en)+num(en.encounterFirstAttack1070));
 const mods=attackMods(g,en,wolf,{isAttack:true,ranged,melee:!ranged},options);
 const attack=Math.max(0,base+mods.attackBonus),beforeArmor=die+attack;
 S.breakConcealment(en);
 S.remove(en,'Staggered');
 const hit=Support.damageSpiritWolf(g,wolfId,Math.max(1,beforeArmor-wolf.armor));
 const proof={enemyId:source.uid,enemyKey:source.key,activation,wolfId,wolfKey:wolf.key,before:hit.before,after:hit.after,die,attack};
 if(options.recordSpiritWolfHit!==false){
  if(g[spiritWolfHitsField]?.round!==g.round)g[spiritWolfHitsField]={round:g.round,hits:[]};
  g[spiritWolfHitsField].hits.push(proof);
 }
 log(options,`${en.name} attacks Spirit Wolf: ${hit.damage} damage${hit.after===0?' — defeated.':'.'}`);
 run(g,en,'afterAttack',[wolf],{...options,attack:{isAttack:true,ranged,melee:!ranged,damage:hit.damage,beforeArmor}});
 return proof;
}
function spiritWolfPhase(before,next,{immediateEnemy}={}){
 const proof=next[spiritWolfHitsField];
 if(!proof)return null;
 const error={error:'Spirit Wolf damage requires a legal Enemy Attack in the current phase.'};
 const wolf=Support.spiritWolfTarget(before);
 if(!wolf||proof.round!==before.round||scope(before)!==scope(next)||!Array.isArray(proof.hits)||
    !proof.hits.length||proof.hits.length>wolf.hp)return error;
 let hp=wolf.hp;
 const activations=new Set();
 for(const hit of proof.hits){
  const source=find(before,hit?.enemyId,false),resolved=find(next,hit?.enemyId);
  if(!source||source.en.hp<=0||immediateEnemy&&source.en!==find(before,immediateEnemy,false)?.en||
     typeof hit.activation!=='string'||typeof hit.enemyKey!=='string'||activations.has(hit.activation)||
     hit.wolfId!==wolf.id||hit.wolfKey!==wolf.key||!hp||hit.before!==hp||!dieIsLegal(hit.die)||
     !Number.isSafeInteger(hit.attack)||hit.attack<0||hit.after!==Math.max(0,hp-hit.die-hit.attack))return error;
  const prefix=`${phaseToken(before)}:${source.uid}:`,serial=Number(hit.activation?.slice(prefix.length));
  const ctx=context(before,source.en),priorSerial=num(source.en.enemyState1074?.activationSerial);
  const resolvedSerial=num(resolved?.en?.enemyState1074?.activationSerial);
  if(!hit.activation.startsWith(prefix)||!Number.isSafeInteger(serial)||serial<=priorSerial||
     serial>priorSerial+A.extraActivations(ctx)||
     resolved&&(serial>resolvedSerial||serial===resolvedSerial&&num(resolved.en.enemyState1074?.attackCount)<1))return error;
  const distance=B.distance(ctx,hit.enemyKey,wolf.key);
  const heroStillInRange=ctx.heroes.some(hero=>{
   if(!hero.targetable||hero.conditions.some(status=>S.name(status)==='Invisible')||!S.canEnemyTarget(next,hero.id)||
      key(pos(next,hero.id))!==hero.key||S.has(body(next,hero.id),'Invisible'))return false;
   const steps=B.distance(ctx,hit.enemyKey,hero.key);
   return steps<=B.attackRange(ctx,ctx.enemy,hit.enemyKey,hero.key,steps);
  });
  if(distance>B.attackRange(ctx,ctx.enemy,hit.enemyKey,wolf.key,distance)||heroStillInRange||
     !Number.isFinite(B.distance(ctx,source.key,hit.enemyKey,A.movement(ctx)))||
     Support.target(before,...hit.enemyKey.split(',').map(Number)))return error;
  activations.add(hit.activation);
  hp=hit.after;
 }
 return {id:wolf.id,before:wolf.hp,after:hp};
}
const finalePhases={
 Q036:{opening:'E067',openingThreshold:14,final:'E068',surgeThreshold:18,reinforcement:'E063',stage:'HeartforgedStage',surge:'HeartforgedSurge',surgeFlag:'heartforgedSurge',defeatedFlag:'heartforgedDefeated',message:'Kharvek transforms into the Heartforged King.'},
 Q048:{opening:'E086',openingThreshold:15,final:'E087',surgeThreshold:20,reinforcement:'E080',stage:'HollowBloomStage',surge:'HollowBloomSurge',surgeFlag:'hollowBloomSurge',defeatedFlag:'hollowBloomDefeated',replaceDuplicateOpening:true,message:'Maelor transforms into the Hollow Bloom.'},
};
function finaleAfterDamage(g,enemy,entry,phase,options){
 const id=enemyId(enemy),questId=g.campaign.currentQuest,quest=g.campaign.c34Quest;
 if(quest?.id!==questId||id!==phase.opening&&id!==phase.final)return;
 quest.flags??={};
 const health=num(enemy.hp);
 const source={sourceId:questId,sourceUid:entry.uid};
 if(id===phase.opening&&health>0&&health<=phase.openingThreshold&&!quest.flags.transformed){
  quest.flags.transformed=true;
  if(phase.replaceDuplicateOpening){
   // Legacy Q048 setup could make extra copies of its single opening boss.
   for(const tile of Object.values(g.tiles))if(tile.enemies)tile.enemies=tile.enemies.filter(unit=>enemyId(unit)!==phase.opening);
  }else entry.t.enemies=entry.t.enemies.filter(unit=>unit!==enemy);
  const effect={...source,type:'spawn',key:entry.key,count:1,ability:questId+'.'+phase.stage};
  apply(g,{...effect,enemyId:phase.final},options);
  if(party(g).length>=4)apply(g,{...effect,enemyId:phase.reinforcement},options);
  log(options,questId+': '+phase.message);
 }
 if(id===phase.final){
  if(health===0&&quest.flags.transformed===true)quest.flags[phase.defeatedFlag]=true;
  if(health>0&&health<=phase.surgeThreshold&&!quest.flags[phase.surgeFlag]){
   quest.flags[phase.surgeFlag]=true;
   apply(g,{...source,type:'immediateActivation',targetUid:entry.uid,ability:questId+'.'+phase.surge,round:g.round},options);
  }
 }
}
function q012GoblinKing(g,en){
 const c=g.campaign,q=c?.genericQuest,authority=g.q012BannerAuthority1061;
 if(enemyId(en)!=='E032'||en.summoned1074||en.encounterToken||c?.currentQuest!=='Q012'||c.activeEvent!=='WE004'||c.downtime||
    (!authority&&!(q?.id==='Q012'&&q.flags?.q012Setup===true)))return null;
 const throne=Object.entries(g.tiles||{}).find(([key,tile])=>(!authority||key===authority.tileKey)&&tile.id==='L021'&&
  tile.revealed!==false&&!tile.unrevealed&&!tile.faceDown);
 const remaining=authority?.remaining??q?.counters?.banners;
 if(!throne||!Number.isInteger(remaining)||remaining<0||remaining>4)return null;
 const kings=all(g,true).filter(({en})=>enemyId(en)==='E032'&&!en.summoned1074&&!en.encounterToken&&Number(en.hp)>0);
 return kings.length===1&&kings[0].en===en?{tileKey:throne[0],remaining}:null;
}
const isQ012FinalBannerActivation=effect=>effect?.sourceId==='Q012'&&
 effect.type==='immediateActivation'&&effect.ability==='Q012.FinalBanner';
function q012QueueFinalBanner(g){
 if(g?.phase!=='Hero Phase'||g.campaign?.currentQuest!=='Q012')return null;
 const boss=all(g).find(({en})=>enemyId(en)==='E032'&&!en.summoned1074&&!en.encounterToken);
 const banner=boss&&q012GoblinKing(g,boss.en);
 if(!banner||banner.remaining!==0)return null;
 const {pending}=state(g);
 if(pending.some(isQ012FinalBannerActivation))return null;
 const targetUid=boss.en.roomEnemyId3301||boss.uid;
 const effect={id:'Q012.FinalBanner',sourceId:'Q012',type:'immediateActivation',ability:'Q012.FinalBanner',
  sourceUid:targetUid,targetUid,round:g.round,key:banner.tileKey};
 pending.push(effect);
 return effect;
}
function nightglassFade(g,hero,tile,target,{isAttack=false,random,deferNightglassEclipse}={}){
 const wearer=body(g,hero);
 if(!tile||!target||num(target.hp)!==0||!party(g).includes(hero)||!(num(wearer?.hp)>0)||
    !S.nightglassEquipped(g,hero)||(tile.enemies||[]).some(enemy=>enemy!==target&&num(enemy.hp)>0))return false;
 if(S.pendingEclipseTile(g,hero,'Hidden')||S.pendingHollowPressure(g,hero,'Hidden')){
  if(deferNightglassEclipse){deferNightglassEclipse(wearer);return false}
  // Room Attacks still have their previous concealment until the Hero ledger arrives.
  if(isAttack)S.remove(wearer,'Hidden');
 }
 if(S.has(wearer,'Hidden')||!S.application(wearer,'Hidden',{game:g,hero}).allowed)return false;
 (wearer.conditions??=[]).push('Hidden');
 if(!S.eclipseCheck(g,hero,'Hidden',random)||S.hollowPressure(g,hero,'Hidden',{random})?.lost)return false;
 S.recordApplication(wearer,'Hidden',{round:g.round});
 return true;
}
const shadowleatherHidden=condition=>S.name(condition)==='Hidden'&&condition?.sourceId==='EQ084';
function removeShadowleatherHidden(g,hero){
 const unit=body(g,hero);
 const conditions=S.conditions(unit),remaining=conditions.filter(condition=>!shadowleatherHidden(condition));
 if(conditions.length===remaining.length)return false;
 if(remaining.some(condition=>S.name(condition)==='Hidden'))unit.conditions=remaining;
 else S.remove(unit,'Hidden');
 return true;
}
function shadowleatherEngagement(g,tileKey){
 let changed=false;
 for(const hero of party(g))if(key(pos(g,hero))===tileKey&&removeShadowleatherHidden(g,hero))changed=true;
 return changed;
}
function placeEnemy1061(g,tileKey,enemy,{triggerCloseGuard=false}={}){
 const tile=g.tiles?.[tileKey];
 if(!tile||!enemy)return false;
 const board=tile.enemies??=[];
 if(board.includes(enemy))return false;
 const engaged=board.some(existing=>num(existing.hp)>0);
 board.push(enemy);
 const engagementChanged=!engaged&&num(enemy.hp)>0&&shadowleatherEngagement(g,tileKey);
 if(triggerCloseGuard)closeGuardEntry(g,enemy,tileKey);
 return engagementChanged;
}
function shadowleatherFade(g,hero,target,{random,deferNightglassEclipse}={}){
 const unit=body(g,hero);
 if(g.equipped?.[hero]?.Armor!=='EQ084'||!target||num(target.hp)!==0||!party(g).includes(hero)||!(num(unit?.hp)>0)||
    S.has(unit,'Hidden')||!S.application(unit,'Hidden',{game:g,hero}).allowed)return false;
 if(deferNightglassEclipse&&(S.pendingEclipseTile(g,hero,'Hidden')||S.pendingHollowPressure(g,hero,'Hidden')))return false;
 (unit.conditions??=[]).push({name:'Hidden',sourceId:'EQ084'});
 if(!S.eclipseCheck(g,hero,'Hidden',random)||S.hollowPressure(g,hero,'Hidden',{random})?.lost)return false;
 S.recordApplication(unit,'Hidden',{round:g.round});
 return true;
}
function priestReliquaryDamage(g,hero,target,attack){
 if(attack.isAttack!==true||attack.attackerKind==='enemy'||!target||!party(g).includes(hero)||num(body(g,hero)?.hp)<=0)return 0;
 if(!(g.inventory?.[hero]||[]).some(item=>item.kind==='loot'&&item.id==='LT143'&&num(item.qty)>0))return 0;
 return /\b(?:Undead|Corrupted)\b/i.test([target.type,target.traits].join(';'))?1:0;
}
function darkHex(g,hero,target,damage,attack,options){
 if(damage<=0||attack.attackerKind==='enemy'||attack.attackerKind==='environment'||
    !party(g).includes(hero)||!S.wearWeapon(g,hero,'EQ072'))return false;
 const rounds=state(g).receipts.darkHex1061??={},round=num(g.round,1);
 if(rounds[hero]===round)return false;
 rounds[hero]=round;
 if(num(target.en.hp)>0){
  grant(g,{type:'buff',targetUid:target.uid,sourceId:'EQ072',sourceHero:hero,
   ability:'Wand of Shadows — Dark Hex',stackingKey:'darkHex1061:'+hero,
   stat:'armor',amount:-1,duration:'nextDarkHexHeroStart'});
  log(options,`Wand of Shadows — Dark Hex: ${target.en.name} suffers −1 Armor until the start of ${hero}’s next turn.`);
 }
 return true;
}
const dragonkillerId='EQ059';
function dragonkillerBasicAttack(g,enemy,attack){
 const hero=attack.attackerId;
 return attack.attackerKind==='hero'&&attack.isAttack===true&&attack.weaponAttack===true&&
  attack.ranged===true&&attack.weaponId===dragonkillerId&&!attack.equipmentRider1061&&
  !attack.grant&&attack.equipmentCard1061==='BASIC'&&party(g).includes(hero)&&
  num(body(g,hero)?.hp)>0&&S.wearWeapon(g,hero,dragonkillerId)&&num(enemy?.hp)>0;
}
function cripplingShotActive(g,en){
 const store=g.enemyRules1074,id=en?.enemyUid1074||en?.roomEnemyId3301;
 return !!id&&store?.scope===scope(g)&&!!store.effects?.some(effect=>
  effect.type==='movementOverride'&&effect.sourceId===dragonkillerId&&effect.targetUid===id);
}
function recordCripplingShot(g,hero,enemy,damage,options){
 if(damage<=0)return;
 const attempt=encounter(g),unit=body(g,hero),receipts=state(g).receipts.cripplingShot1061??={};
 const priorAttempt=g.activeEncounter320?.token||`${g.campaign?.currentQuest||'QUEST'}:${g.campaign?.day??0}:${g.campaign?.questAttempt??g.campaign?.attempt??0}`;
 if(receipts[hero]===attempt||unit.equipmentLoot33612?.eq059Enc===priorAttempt)return;
 receipts[hero]=attempt;
 if(!enemy.hp)return;
 grant(g,{type:'movementOverride',sourceId:dragonkillerId,sourceHero:hero,targetUid:uid(g,enemy),
  ability:'Crippling Shot',duration:'endNextEnemyActivation',endActivation:enemyActivationSerial(enemy)+1});
 log(options,`Dragonkiller Crossbow — Crippling Shot: ${enemy.name}'s Movement is 0 until the end of its next activation.`);
}
const wandCurseStats=Object.freeze(['attack','armor','movement']);
const enemyActivationSerial=en=>Math.max(num(en.enemyState1074?.activationSerial),num(en.statusEnemySerial33627));
function expireNextEnemyActivationEffects(g,en){
 const targetUid=uid(g,en),serial=enemyActivationSerial(en);
 for(const e of [...state(g).effects]){
  if(e.duration==='endNextEnemyActivation'&&e.targetUid===targetUid&&e.endActivation<=serial)retire(g,e);
 }
}
function wandCurseReady(g,hero){
 const round=num(g.round,1),unit=body(g,hero);
 return party(g).includes(hero)&&num(unit?.hp)>0&&S.wearWeapon(g,hero,'EQ073')&&
  state(g).receipts.wandCurseHex1061?.[hero]!==round&&unit.equipmentLoot33612?.eq073Round!==round;
}
function wandCurseEffect(receipt){
 const {hero,targetUid,stat,endActivation}=receipt;
 return {type:'buff',targetUid,sourceId:'EQ073',sourceHero:hero,ability:'Wand of Curses — Hex',
  stackingKey:'wandCurseHex1061:'+hero,stat,amount:-2,duration:'endNextEnemyActivation',endActivation};
}
function settleWandCurseHex(g,receipt,options={}){
 const {hero,round,targetUid,stat}=receipt,store=state(g);
 (store.receipts.wandCurseHex1061??={})[hero]=round;
 const target=stat&&find(g,targetUid,false);
 if(target&&enemyActivationSerial(target.en)<receipt.endActivation){
  grant(g,wandCurseEffect(receipt));
  log(options,`Wand of Curses — Hex: ${target.en.name} suffers −2 ${stat} until the end of its next activation.`);
 }
}
function wandCurseCounterProof(g,trial,enemy,hero,{eventId,damage,enemyStatusSerial}){
 if(damage<=0||!wandCurseReady(trial,hero))return null;
 const source=find(g,enemy.roomEnemyId3301,false),afterHp=num(enemy.hp);
 const activation=enemyActivationSerial(enemy);
 const prior=source&&enemyActivationSerial(source.en),limit=enemyId(enemy)==='E032'?2:1;
 if(!source||!Number.isSafeInteger(enemyStatusSerial)||enemyStatusSerial<0||
    activation<prior||activation>prior+limit||typeof eventId!=='string'||!eventId||eventId.length>200){
  return {error:'Wand of Curses needs the current counterattack and Enemy activation.'};
 }
 return {hero,round:num(g.round,1),targetId:enemy.roomEnemyId3301,targetUid:uid(trial,enemy),eventId,
  endActivation:activation+1,afterHp};
}
function wandCurseHex(g,target,damage,attack,options){
 const hero=attack.attackerId,round=num(g.round,1);
 if(damage<=0||attack.attackerKind!=='hero'||attack.equipmentRider1061||
    !options.chooseWandCurseHex||!wandCurseReady(g,hero))return null;
 const survivor=num(target.en.hp)>0,targetId=target.en.roomEnemyId3301||target.uid;
 const receipt={hero,round,targetUid:target.uid,endActivation:enemyActivationSerial(target.en)+1};
 if(survivor&&options.deferWandCurseHex?.(target.en,{...receipt,targetId}))return null;
 const stat=survivor?options.chooseWandCurseHex(target.en,hero):null;
 if(survivor&&!wandCurseStats.includes(stat))return {error:'Choose the Wand of Curses Hex for the first Enemy damaged this round.'};
 settleWandCurseHex(g,{...receipt,stat},options);
 return {hero,round,targetId,stat};
}
function lingeringWandCurse(g,en,hero,status){
 const difficulty=C.byId[enemyId(en)]?.difficulty;
 return (difficulty==='Boss'||difficulty==='Elite')&&S.isHarmful(status)&&party(g).includes(hero)&&
  num(body(g,hero)?.hp)>0&&S.wearWeapon(g,hero,'EQ073');
}
function flamingLongswordCopy(g,hero){
 if(!S.wearWeapon(g,hero,'EQ006'))return null;
 const instance=g.equippedInstances1061?.[hero]?.Weapon;
 return instance?.id==='EQ006'&&typeof instance.instanceId==='string'?'copy:'+instance.instanceId:'EQ006';
}
function flamingLongswordTurn(g){
 const hero=g.roomAuthority3300?g.roomAuthority3300.turnHero:g.activeHero;
 if(g.phase!=='Hero Phase'||!hero||!party(g).includes(hero)||g.passedHeroes32521?.[hero])return null;
 return S.activationToken(g,hero);
}
const preciseStrikeField='duelistRapier1061';
const preciseStrikeMessage="Duelist's Rapier — Precise Strike: +1 Attack.";
function preciseStrikeTurn(g,en,attack){
 const hero=attack.attackerId;
 const active=g.roomAuthority3300?g.roomAuthority3300.turnHero:g.activeHero;
 if(hero!==active||attack.isAttack!==true||attack.weaponAttack!==true||attack.ranged||
    attack.grant||attack.equipmentRider1061||num(body(g,hero)?.hp)<=0||!S.wearWeapon(g,hero,'EQ010'))return null;
 const turn=flamingLongswordTurn(g),q=find(g,en,false);
 if(!turn||!q||q.key!==key(pos(g,hero))||
    g[preciseStrikeField]?.[hero]===turn||(q.t.enemies||[]).some(other=>other!==en&&num(other.hp)>0))return null;
 return turn;
}
function preciseStrikeDamage(base,minimum,withoutBonus){
 if(!Number.isSafeInteger(withoutBonus)||(minimum!==0&&minimum!==1)||base!==Math.max(minimum,withoutBonus))return null;
 return Math.max(minimum,withoutBonus+1);
}
const spiritMarkMessage='Carved Totem — Spirit Mark: +1 Attack.';
function spiritMarkUses(g){
 const store=g?.enemyRules1074;
 return store?.scope===scope(g)?store.receipts?.spiritMark1061:null;
}
function spiritMarkWorn(g,hero){
 return party(g).includes(hero)&&num(body(g,hero)?.hp)>0&&g.equipped?.[hero]?.Accessory?.includes('EQ141')===true;
}
function spiritMarkSpent(g,hero){
 return spiritMarkUses(g)?.[hero]?.round===Number(g.round);
}
function recordSpiritMark(g,hero,en){
 const round=Number(g.round),target=find(g,en,false);
 if(!target||!Number.isSafeInteger(round)||!spiritMarkWorn(g,hero)||spiritMarkSpent(g,hero)||
    body(g,hero).equipmentLoot33612?.['eq141:round']===round)return false;
 const uses=state(g).receipts.spiritMark1061??={};
 uses[hero]={round,enemyId:en.roomEnemyId3301||target.uid,used:false};
 return true;
}
function spiritMarkTarget(g,en,attack){
 if(!en)return null;
 const hero=attack.attackerId,mark=spiritMarkUses(g)?.[hero];
 if(!mark||mark.used||mark.round!==Number(g.round)||g.phase!=='Hero Phase'||
    attack.isAttack!==true||attack.attackerKind!=='hero'||attack.equipmentRider1061||!spiritMarkWorn(g,hero)||
    mark.enemyId!==(en.roomEnemyId3301||en.enemyUid1074))return null;
 return mark;
}
function maleficHexUses(g){
 const store=g?.enemyRules1074;
 return store?.scope===scope(g)?store.receipts?.maleficHex1061:null;
}
function maleficHexSpent(g){return maleficHexUses(g)?.round===Number(g.round)}
function recordMaleficHex(g,en){
 const round=Number(g.round),target=find(g,en,false),veyra=body(g,'Veyra');
 if(!target||!Number.isSafeInteger(round)||!party(g).includes('Veyra')||num(veyra?.hp)<=0||maleficHexSpent(g)||
    veyra.hexRound===round||g.heroAbilityRuntime3362?.round?.['Veyra::Malefic Hex']===round)return false;
 const bonus=num(g.levels?.Veyra,1)>=4?3:2;
 state(g).receipts.maleficHex1061={round,enemyId:en.roomEnemyId3301||target.uid,bonus,used:false};
 return true;
}
function maleficHexTarget(g,en,attack){
 const mark=maleficHexUses(g);
 if(!en||!mark||mark.used||mark.round!==Number(g.round)||g.phase!=='Hero Phase'||attack.attackerId!=='Veyra'||
    attack.isAttack!==true||attack.attackerKind!=='hero'||attack.equipmentRider1061||num(body(g,'Veyra')?.hp)<=0||
    mark.enemyId!==(en.roomEnemyId3301||en.enemyUid1074))return null;
 return mark;
}
function veyraHexwoodBasic1061(g,en,attack){
 return !!en&&attack.attackerId==='Veyra'&&attack.isAttack===true&&attack.attackerKind==='hero'&&
  attack.weaponAttack===true&&attack.weaponId==='EQ123'&&attack.equipmentCard1061==='BASIC'&&
  attack.melee===true&&attack.ranged!==true&&attack.damageType==='Shadow'&&!attack.equipmentCardUid1061&&
  !attack.grant&&!attack.equipmentRider1061&&!S.isConcealed(en)&&S.wearWeapon(g,'Veyra','EQ123')&&
  find(g,en,false)?.key===key(pos(g,'Veyra'));
}
function spiritMarkBasic(g,en,attack){
 if(veyraHexwoodBasic1061(g,en,attack)){
  const spirit=spiritMarkTarget(g,en,attack),hex=maleficHexTarget(g,en,attack),mark=spirit||hex;
  return mark?{round:mark.round,enemyId:mark.enemyId,totemBonus:Number(!!spirit),maleficBonus:hex?.bonus||0}:null;
 }

 if(attack.equipmentBasic1061!=='EQ124'||attack.melee!==true||attack.ranged===true||
    attack.grant||attack.equipmentCardUid1061||attack.equipmentCard1061&&!['BASIC','BASIC-EQ'].includes(attack.equipmentCard1061)||
    S.isConcealed(en)||!oakQuarterstaffTarget(g,attack.attackerId,find(g,en,false)?.key))return null;
 return spiritMarkTarget(g,en,attack);
}
function spiritMarkQuote(g,en,attack,amount,basis){
 const mark=spiritMarkBasic(g,en,attack);
 if(!mark||!basis||roundAttackBonusDamage(amount,basis)===null)return null;
 return {round:mark.round,enemyId:mark.enemyId,...(mark.totemBonus!==undefined?{totemBonus:mark.totemBonus,maleficBonus:mark.maleficBonus}:{}),
  math:{minimum:basis.minimum,withoutBonus:basis.withoutBonus}};
}
function spiritMarkAttackBonus(quote){return (quote.totemBonus??1)+(quote.maleficBonus||0)}
function preserveSpiritMark(before,next,{freshAttempt=false}={}){
 const same=!freshAttempt&&scope(before)===scope(next);
 for(const [field,receipt] of [['spiritMark1061',same&&spiritMarkUses(before)],['maleficHex1061',same&&maleficHexUses(before)]]){
  if(receipt)state(next).receipts[field]=clone(receipt);
  else if(next?.enemyRules1074?.receipts)delete next.enemyRules1074.receipts[field];
 }
}
const guidingLightMessage='Initiate’s Scepter — Guiding Light: +1 Attack.';
function guidingLightOwner(g,hero){
 return party(g).includes(hero)&&num(body(g,hero)?.hp)>0&&S.wearWeapon(g,hero,'EQ125');
}
function guidingLightUses(g){
 const store=g?.enemyRules1074;
 return store?.scope===scope(g)?store.receipts?.guidingLight1061:null;
}
function guidingLightTarget(g,hero,en,attack){
 if(attack.isAttack!==true||attack.equipmentRider1061||attack.attackerKind&&attack.attackerKind!=='hero'||
    !party(g).includes(hero)||num(body(g,hero)?.hp)<=0||num(en?.hp)<=0)return null;
 const round=Number(g.round),enemyId=en.roomEnemyId3301||en.enemyUid1074;
 for(const [owner,mark] of Object.entries(guidingLightUses(g)||{})){
  if(owner!==hero&&party(g).includes(owner)&&mark.round===round&&mark.enemyId===enemyId&&!mark.usedBy)
   return {owner,round,enemyId};
 }
 const old=en.eq125Guide33612;
 return old?.round===round&&old.owner!==hero&&party(g).includes(old.owner)&&
  guidingLightUses(g)?.[old.owner]?.round!==round?{owner:old.owner,round,enemyId}:null;
}
function takeGuidingLight(g,hero,en,attack){
 const mark=guidingLightTarget(g,hero,en,attack);
 if(!mark)return 0;
 const uses=state(g).receipts.guidingLight1061??={};
 uses[mark.owner]={round:mark.round,enemyId:mark.enemyId,usedBy:hero};
 delete en.eq125Guide33612;
 return 1;
}
function recordGuidingLight(g,hero,en,damage,attack={}){
 const round=Number(g.round),row=damage>0&&guidingLightOwner(g,hero)&&find(g,en,true);
 if(!row||['enemy','environment'].includes(attack.attackerKind)||!Number.isSafeInteger(round)||
    guidingLightUses(g)?.[hero]?.round===round||body(g,hero).equipmentLoot33612?.['eq125:round']===round)return false;
 const uses=state(g).receipts.guidingLight1061??={};
 uses[hero]={round,enemyId:en.roomEnemyId3301||row.uid};
 return true;
}
function preserveGuidingLight(before,next,{phaseResult=false,freshAttempt=false}={}){
 if(!freshAttempt&&phaseResult&&scope(before)===scope(next))return;
 const held=!freshAttempt&&scope(before)===scope(next)&&guidingLightUses(before);
 if(held)state(next).receipts.guidingLight1061=clone(held);
 else if(next?.enemyRules1074?.receipts)delete next.enemyRules1074.receipts.guidingLight1061;
}
function guidingLightQuote(g,en,attack,amount,basis){
 if(!basis||roundAttackBonusDamage(amount,basis)===null)return null;
 const mark=guidingLightTarget(g,attack.attackerId,en,attack);
 return mark&&{...mark,math:{minimum:basis.minimum,withoutBonus:basis.withoutBonus}};
}
function guidingLightDamage(amount,quote){return roundAttackBonusDamage(amount,quote.math)}
function tauntingSaluteBoost1061(g,en,attack){
 const hero=attack.attackerId;
 if(hero!=='Lucien'||attack.isAttack!==true||attack.attackerKind&&attack.attackerKind!=='hero'||
    attack.equipmentRider1061||num(en?.hp)<=0||!party(g).includes(hero)||num(body(g,hero)?.hp)<=0||S.offBoard(body(g,hero)))return null;
 const enemyId=uid(g,en),status=en.statusDurations33628?.Marked,marks=status?.sources||[status];
 const ownMark=S.has(en,'Marked')&&marks.some(mark=>mark?.source==='H015-015'&&mark.sourceHero===hero);
 // An independent Mark can still grant its own permitted target bonus, but Marked does not stack.
 const marked=Number(ownMark&&!S.markedAttackBonus1061(g,hero,en));
 const cardUids=healingRules()?.tauntingSaluteReceipt1061(g,enemyId)||[];
 return marked||cardUids.length?{enemyId,marked,cardUids}:null;
}
function tauntingSaluteQuote1061(g,en,attack,amount,basis){
 const boost=tauntingSaluteBoost1061(g,en,attack);
 if(!boost||!basis||roundAttackBonusDamage(amount,basis)===null)return null;
 const {minimum,withoutBonus}=basis;
 return {...boost,minimum,withoutBonus};
}
function spendTauntingSaluteAttack1061(g,quote){
 if(quote?.cardUids.length)healingRules()?.spendTauntingSalute1061(g,quote.enemyId);
}
function damageEnemyFromAttack(g,en,withoutBonus,minimum,attack,options={}){
 const salute=tauntingSaluteBoost1061(g,en,attack);
 if(salute)withoutBonus+=salute.marked+salute.cardUids.length;
 const amount=Math.max(minimum,withoutBonus);
 const guide=guidingLightQuote(g,en,attack,amount,{minimum,withoutBonus});
 const damageBonus=guide?guidingLightDamage(amount,guide):0;
 const hit=damageEnemy(g,en,amount+damageBonus,attack,guide?{...options,guidingLightApplied1061:true}:options);
 if(!hit.error)spendTauntingSaluteAttack1061(g,salute);
 const usedBy=guide&&guidingLightUses(g)?.[guide.owner]?.usedBy;
 return guide&&usedBy===attack.attackerId?{...hit,guidingLight1061:{...guide,usedBy,damageBonus}}:hit;
}
const skirmishShotMessage='Hunter’s Shortbow — Skirmish Shot: +1 Attack.';
const hexFocusMessage='Hexwood Wand — Hex Focus: +1 Attack.';
function roundWeaponAttack(g,hero,attack,weapon,receipt,legacy){
 const unit=body(g,hero),round=Number(g.round),store=g.enemyRules1074;
 if(!Number.isSafeInteger(round)||round<1||attack.isAttack!==true||attack.equipmentRider1061||attack.attackerKind&&attack.attackerKind!=='hero'||
    !party(g).includes(hero)||num(unit?.hp)<=0||!S.wearWeapon(g,hero,weapon)||unit.equipmentLoot33612?.[legacy]===round||
    store?.scope===scope(g)&&store.receipts?.[receipt]?.[hero]?.round===round)return null;
 return round;
}
function skirmishShotRound(g,hero,attack){
 return movementRules()?.movedVoluntarilyThisRound(g,hero)?roundWeaponAttack(g,hero,attack,'EQ126','skirmishShot1061','eq126:round'):null;
}
function hexFocusRound(g,hero,enemy,attack){
 return num(enemy?.hp)>0&&enemy.conditions?.some(S.isHarmful)?roundWeaponAttack(g,hero,attack,'EQ123','hexFocus1061','eq123:round'):null;
}
function roundAttackBonusDamage(base,{minimum,withoutBonus},priorBonus=0,bonus=1){
 if(preciseStrikeDamage(base,minimum,withoutBonus)===null)return null;
 return Math.max(minimum,withoutBonus+priorBonus+bonus)-Math.max(minimum,withoutBonus+priorBonus);
}
function takeRoundWeaponAttack(g,hero,attack,receipt,round){
 if(round===null)return 0;
 (state(g).receipts[receipt]??={})[hero]={round,eventId:attack.eventId??null};
 return 1;
}
function takeSkirmishShot(g,hero,attack){
 return takeRoundWeaponAttack(g,hero,attack,'skirmishShot1061',skirmishShotRound(g,hero,attack));
}
function takeHexFocus(g,hero,enemy,attack){
 return takeRoundWeaponAttack(g,hero,attack,'hexFocus1061',hexFocusRound(g,hero,enemy,attack));
}
const starterAttackMessages=Object.freeze({
 EQ133:"Duelist's Foil — Single Combat: +1 Attack.",
 EQ134:'Balanced Daggers — Opening Cut: +1 Attack.',
 EQ136:"Channeler's Robes — Open Channel: +1 Attack.",
 EQ139:'Apprentice Focus — Focused Casting: +1 Attack.',
 EQ143:"Duelist's Token — Tempo: +1 Attack.",
});
function duelistTempoTurn(g,hero){
 const owner=g.roomAuthority3300?g.roomAuthority3300.turnHero:g.activeHero;
 if(g.phase!=='Hero Phase'||owner!==hero||g.passedHeroes32521?.[hero])return null;
 return S.activationToken(g,hero);
}
function recordDuelistTempo(g,hero){
 const turn=duelistTempoTurn(g,hero);
 if(turn&&g.equipped?.[hero]?.Accessory?.includes('EQ143')){
  (state(g).receipts.duelistTempoMoves1061??={})[hero]=turn;
 }
}
function recordShieldEscortTempo1061(g,ally,cardUid,from,to){
 const activation=duelistTempoTurn(g,'Aldric');
 if(!activation||ally==='Aldric'||!g.equipped?.[ally]?.Accessory?.includes('EQ143')||
    !g.heroDiscard?.some(card=>card.id==='H001-016'&&card.uid===cardUid)||
    key(pos(g,ally))!==to||!openRevealedConnection(g,from,to))return;
 (state(g).receipts.duelistTempoEscorts1061??={})[ally]={activation,cardUid,from,to};
}
function starterAttackBonusUsed(g,hero,id){
 const round=Number(g.round),store=g.enemyRules1074;
 return store?.scope===scope(g)&&store.receipts?.starterAttackBonuses1061?.[hero]?.[id]?.round===round||
  body(g,hero)?.equipmentLoot33612?.[`${id.toLowerCase()}:round`]===round;
}
const localAttacksAfterMove=new Set(['H012-007','H012-009','H015-002','H015-009','H015-020']);
function starterMeleeCard(card,local){
 return local&&localAttacksAfterMove.has(card?.id)||S.meleeAttackSource(card,!local);
}
function guardianChargeTempoMelee1061(g,hero,card,tileKey){
 if(hero!=='Seraphine'||card?.id!=='H006-016'||card.speed!=='Action'||card.cost!==2||
    key(pos(g,hero))!==tileKey)return false;
 const weapon=g.equipped?.[hero]?.Weapon;
 const range=weapon&&S.wearWeapon(g,hero,weapon)?heroAttacks()?.equipment[weapon]?.range:null;
 return !/ranged|long range/i.test(range||'');
}
const duelistTempoGroupedCards=Object.freeze({Garruk:'H012-004',Lucien:'H015-004'});
function duelistTempoGroupedCard(hero,card){
 return typeof card?.uid==='string'&&!!card.uid&&duelistTempoGroupedCards[hero]===card.id&&
  card.cost===2&&card.speed==='Action';
}
function grantedLocalBasicTarget1061(g,enemyId,hero,attack){
 const selected=enemyId&&find(g,enemyId,false);
 if(!selected||selected.key!==key(pos(g,hero))||S.isConcealed(selected.en))return null;
 const redirect=A.redirectTarget(context(g,selected.en),attack).redirectUid;
 const target=redirect?find(g,redirect,false):selected;
 return target?.key===selected.key?target:null;
}
function heroicChargeTarget1061(g,charge,hero,attack){
 const target=grantedLocalBasicTarget1061(g,charge?.enemyId,hero,attack);
 return target&&target.key===charge.destination?target:null;
}
function heroicChargeTempoAttack1061(g,hero,enemy,attack){
 const turnHero=g.roomAuthority3300?g.roomAuthority3300.turnHero:g.activeHero;
 const charge=g.enemyRules1074?.heroicCharge1061;
 if(g.phase!=='Hero Phase'||turnHero!=='Aldric'||hero===turnHero||charge?.scope!==scope(g)||
    charge.round!==Number(g.round)||charge.stage!=='attack'||charge.attacker!==hero||
    !charge.movers?.includes(hero)||!S.equipmentLocationsMoved1061(g,hero))return false;
 if(!enemy||heroicChargeTarget1061(g,charge,hero,attack)?.en!==enemy)return false;
 const grant=attack.grant;
 return !grant||grant.cardId==='H001-020'&&grant.byHero===turnHero&&
  grant.resolutionId===charge.id&&grant.cardUid===charge.cardUid;
}
function shieldEscortCoordinatedTempo1061(g,hero,enemy,attack){
 const activation=duelistTempoTurn(g,'Aldric'),store=g.enemyRules1074;
 const escort=store?.receipts?.duelistTempoEscorts1061?.[hero],strike=store?.coordinatedStrike1061;
 if(!activation||!enemy||hero==='Aldric'||escort?.activation!==activation||strike?.scope!==scope(g)||
    strike.round!==Number(g.round)||strike.stage!=='attack'||strike.ally!==hero||
    !g.heroDiscard?.some(card=>card.id==='H001-013'&&card.uid===strike.cardUid)||
    grantedLocalBasicTarget1061(g,strike.enemyId,hero,attack)?.en!==enemy)return false;
 const grant=attack.grant;
 if(grant&&(grant.cardId!=='H001-013'||grant.byHero!=='Aldric'||
    grant.resolutionId!==strike.id||grant.cardUid!==strike.cardUid))return false;
 const weapon=g.equipped?.[hero]?.Weapon;
 const range=weapon&&S.wearWeapon(g,hero,weapon)?heroAttacks()?.equipment[weapon]?.range:null;
 return !/ranged|long range/i.test(range||'');
}
const ordinaryLocalTempoCards1061=Object.freeze({
 Aldric:['H001-001','H001-002','H001-003','H001-004'],
 Lyra:['H002-001','H002-002','H002-003','H002-005','H002-016','H002-020'],
 Seraphine:['H006-001','H006-002','H006-003','H006-004','H006-005','H006-006','H006-007','H006-019'],
});
function ordinaryLocalTempoCard1061(hero,id){
 return Object.hasOwn(ordinaryLocalTempoCards1061,hero)&&ordinaryLocalTempoCards1061[hero].includes(id);
}
function starterAttackBonuses(g,hero,enemy,attack){
 const unit=body(g,hero),round=Number(g.round),store=g.enemyRules1074;
 const slots=g.equipped?.[hero],foil=slots?.Weapon==='EQ133',daggers=slots?.Weapon==='EQ134';
 const token=slots?.Accessory?.includes('EQ143');
 if(!foil&&!daggers&&!token)return [];
 if(!Number.isSafeInteger(round)||round<1||attack?.isAttack!==true||attack.equipmentRider1061||
    attack.attackerKind&&attack.attackerKind!=='hero'||!party(g).includes(hero)||num(unit?.hp)<=0||S.offBoard(unit))return [];
 const used=id=>starterAttackBonusUsed(g,hero,id);
 const target=enemy&&(foil||daggers)&&find(g,enemy,false),origin=key(pos(g,hero)),bonus=[];
 if(foil&&target&&S.wearWeapon(g,hero,'EQ133')&&!used('EQ133')&&target.key===origin&&
    !(target.t.enemies||[]).some(other=>other!==enemy&&num(other.hp)>0))bonus.push('EQ133');
 if(daggers&&target&&S.wearWeapon(g,hero,'EQ134')&&!used('EQ134')&&!party(g).some(other=>
    other!==hero&&num(body(g,other)?.hp)>0&&!S.offBoard(body(g,other))&&key(pos(g,other))===target.key))bonus.push('EQ134');
 const turn=token&&attack.melee&&duelistTempoTurn(g,hero);
 const ownTurnMove=turn&&(store?.scope===scope(g)&&store.receipts?.duelistTempoMoves1061?.[hero]===turn||
  unit.equipmentLoot33612?.tempoRound===round&&S.movedThisActivation(g,hero));
 const useWeaponRange=ordinaryLocalTempoCard1061(hero,attack.equipmentCard1061)||
  hero==='Lyra'&&attack.equipmentCard1061==='H002-004';
 const weapon=useWeaponRange&&slots?.Weapon;
 const range=weapon&&S.wearWeapon(g,hero,weapon)?heroAttacks()?.equipment[weapon]?.range:null;
 if(token&&attack.melee&&!/ranged|long range/i.test(range||'')&&!used('EQ143')&&
    (ownTurnMove||heroicChargeTempoAttack1061(g,hero,enemy,attack)||
     shieldEscortCoordinatedTempo1061(g,hero,enemy,attack)))bonus.push('EQ143');
 return bonus;
}
function starterSpellBonuses(g,hero,card){
 const unit=body(g,hero),slots=g.equipped?.[hero];
 if(!slots||!/^H\d{3}-\d{3}$/.test(card?.id||'')||num(unit?.hp)<=0||S.offBoard(unit))return [];
 const rule=String(card.rules||'');
 if(card.category!=='Attack'&&!/\b(?:make|makes)\b[^.]*\battacks?\b|\b(?:deal|deals)\b[^.]*\bdamage\b/i.test(rule))return [];
 const bonus=[];
 if(slots?.Armor==='EQ136'&&!starterAttackBonusUsed(g,hero,'EQ136')&&
    /\b(?:ranged|connected|connections?|[1-9]\d*)\b/i.test(card.range||''))bonus.push('EQ136');
 if(slots?.Accessory?.includes('EQ139')&&!starterAttackBonusUsed(g,hero,'EQ139')&&
    String(card.traits||'').split(/[;,]/).some(value=>value.trim().toLowerCase()==='arcane'))bonus.push('EQ139');
 return bonus;
}
function starterCounterWeapon(g,hero){
 const weapon=g.equipped?.[hero]?.Weapon;
 const eligible=['Lucien','Kael','Garruk','Aldric','Lyra','Rowan'].includes(hero)&&['EQ133','EQ134'].includes(weapon);
 return eligible&&S.wearWeapon(g,hero,weapon)?weapon:null;
}
function starterCounterBonus(g,hero,enemy,attack){
 const weapon=starterCounterWeapon(g,hero);
 return weapon&&starterAttackBonuses(g,hero,enemy,{...attack,melee:false}).includes(weapon)?weapon:null;
}
function openChannelOverwatch(g,hero,card){
 const unit=body(g,hero);
 return hero==='Rowan'&&card?.id==='H005-017'&&card.speed==='Reaction'&&card.cost===1&&!!card.uid&&
  num(unit?.hp)>0&&!S.offBoard(unit)&&g.equipped?.[hero]?.Armor==='EQ136'&&!starterAttackBonusUsed(g,hero,'EQ136');
}
function recordStarterAttackBonuses(g,hero,ids,eventId,round=Number(g.round)){
 if(!ids.length)return;
 const uses=state(g).receipts.starterAttackBonuses1061??={};
 const unit=uses[hero]??={};
 for(const id of ids)unit[id]={round,eventId:eventId??null};
}
function duelistTempoFinale(g,hero,finale){
 const card=finale?.card;
 if(hero!=='Lucien'||card?.id!=='H015-020'||card.cost!==3||card.speed!=='Action'||!card.uid||
    !finale.id||!g.equipped?.[hero]?.Accessory?.includes('EQ143')||!duelistTempoTurn(g,hero))return null;
 const round=Number(g.round),store=g.enemyRules1074,used=store?.receipts?.starterAttackBonuses1061?.[hero]?.EQ143;
 const continuation=store?.scope===scope(g)&&used?.round===round&&used.finaleId===finale.id&&used.cardUid===card.uid;
 if(!continuation&&!starterAttackBonuses(g,hero,null,{isAttack:true,melee:true}).includes('EQ143'))return null;
 return {finaleId:finale.id,cardUid:card.uid,continuation};
}
function recordDuelistTempoFinale(g,hero,plan,eventId){
 if(plan.continuation)return false;
 recordStarterAttackBonuses(g,hero,['EQ143'],eventId);
 Object.assign(state(g).receipts.starterAttackBonuses1061[hero].EQ143,{finaleId:plan.finaleId,cardUid:plan.cardUid});
 return true;
}
const channelSingleAttacks=Object.freeze({
 'H011-007':Object.freeze({targets:3,range:3}),
 'H012-004':Object.freeze({targets:2,range:0}),
 'H013-006':Object.freeze({targets:2,range:2}),
 'H015-004':Object.freeze({targets:2,range:0}),
});
function channelSingleAttack(cardId){return Object.hasOwn(channelSingleAttacks,cardId)?channelSingleAttacks[cardId]:null}
function channelAttack(g,hero,card,attack,{ownCharge=false,holdLineDeparture=false,finaleId,groupId}={}){
 if(g.phase!=='Hero Phase'||card?.speed!=='Action'||typeof card.uid!=='string'||!card.uid||
    !/^H\d{3}-\d{3}$/.test(card.id)||attack.attackerId!==hero)return null;
 if(ownCharge||holdLineDeparture){
  if(hero!=='Aldric'||card.id!==(ownCharge?'H001-020':'H001-008'))return null;
 }else if(card.id!==attack.equipmentCard1061||attack.grant||
    card.category!=='Attack'&&!['H001-005','H001-006','H005-019','H015-020'].includes(card.id)&&
    !/\b(?:make|makes|suffers?) (?:a |an |one |up to |two |three )?(?:basic |weapon )?attacks?\b/i.test(card.rules||''))return null;
 const round=Number(g.round),used=g.enemyRules1074?.receipts?.channelAttack1061?.[hero];
 const sameFrame=finaleId&&card.id==='H015-020'&&used?.finaleId===finaleId||
  groupId&&channelSingleAttack(card.id)&&used?.groupId===groupId;
 const continuation=!!sameFrame&&used.round===round&&used.cardUid===card.uid&&
  g.enemyRules1074.scope===scope(g)&&S.wearWeapon(g,hero,'EQ116')&&attack.isAttack===true&&!attack.equipmentRider1061;
 const bonus=continuation?used.bonus:channelBonus(g,hero,attack);
 return bonus?{round,cardUid:card.uid,bonus,...(continuation?{continuation}:{}),
  ...(finaleId?{finaleId}:{}),...(groupId?{groupId}:{})}:null;
}
function channelBonus(g,hero,attack){
 const round=roundWeaponAttack(g,hero,attack,'EQ116','channelAttack1061','eq116:round');
 if(round===null||g.equipmentAutoHit33613?.roundUsed?.[hero+':EQ116:Channel']===round)return 0;
 return arcaneLocation(g,key(pos(g,hero)))?2:1;
}
const channelReactionCards=new Set(['H001-010','H002-010','H005-017','H009-018','H012-018','H015-005']);
function channelReactionAttack(g,hero,card,attack){
 const speed=card?.speed??(card?.id==='H001-010'?'Reaction':null);
 if(speed!=='Reaction'||typeof card.uid!=='string'||!card.uid||
    !channelReactionCards.has(card.id)||attack.attackerId!==hero||attack.grant)return null;
 const bonus=channelBonus(g,hero,attack);
 return bonus?{round:Number(g.round),cardUid:card.uid,bonus}:null;
}
function takeChannelAttack(g,hero,quote,eventId){
 if(quote.continuation)return;
 const used=state(g).receipts.channelAttack1061??={};
 used[hero]={round:quote.round,eventId,cardUid:quote.cardUid,
  ...(quote.finaleId?{finaleId:quote.finaleId,bonus:quote.bonus}:{}),
  ...(quote.groupId?{groupId:quote.groupId,bonus:quote.bonus}:{})};
}
function recordPreciseStrike(g,hero,turn){
 (g[preciseStrikeField]??={})[hero]=turn;
}
function preservePreciseStrike(before,next,{freshAttempt=false}={}){
 if(!freshAttempt&&before?.[preciseStrikeField]&&scope(before)===scope(next))next[preciseStrikeField]=clone(before[preciseStrikeField]);
 else delete next[preciseStrikeField];
}
function vampiricLongsword(g,hero){
 return party(g).includes(hero)&&num(body(g,hero)?.hp)>0&&S.wearWeapon(g,hero,'EQ007');
}
const vampiricBraceField='vampiricBraceReceipts1061';
function vampiricSwordCopy(g,hero){
 if(!vampiricLongsword(g,hero))return null;
 const copy=g.equippedInstances1061?.[hero]?.Weapon;
 return copy?.id==='EQ007'&&typeof copy.instanceId==='string'?copy.instanceId:'EQ007';
}
function heroTurnToken(g,hero){
 const room=g.roomAuthority3300;
 if(room?.version==='3.36.21'&&room.started?.[hero]){
  const lighting=typeof module==='object'&&module.exports?require('./lighting-loot-rules-1061.js'):globalThis.ascLightingLoot1061;
  return lighting.roomActivationToken(g,hero,room);
 }
 return body(g,hero)?.statusActivation33627?.start||S.activationToken(g,hero);
}
function grantVampiricBloodHunger(g,hero,options){
 const blood=grant(g,{type:'buff',sourceId:'EQ007',ability:'Blood Hunger',targetId:hero,
  stat:'attack',amount:1,duration:'endNextHeroActivation'});
 blood.appliedHeroToken=heroTurnToken(g,hero);
 log(options,`Vampiric Longsword — Blood Hunger: ${hero} gains +1 Attack until the end of their next turn.`);
 return blood;
}
function vampiricLongswordDefeatCredit(g,hero,options={}){
 const weapon=vampiricSwordCopy(g,hero);
 if(!weapon||options.vampiricLongsword===false||g.campaign?.downtime||g.campaign?.campaignEnded)return null;
 return {weapon,blood:grantVampiricBloodHunger(g,hero,options)};
}
function vampiricLongswordFollowThrough(g,en,hero,damage,attack,options){
 if(options.vampiricLongsword===false||damage<=0||attack.attackerKind==='enemy'||attack.attackerKind==='environment'||
    !vampiricLongsword(g,hero)||g.campaign?.downtime||g.campaign?.campaignEnded)return null;
 const actingHero=g.roomAuthority3300?g.roomAuthority3300.turnHero:g.activeHero;
 const enemyTurn=en.enemyState1074?.activationToken;
 const turn=options.vampiricTurn??(flamingLongswordTurn(g)?heroTurnToken(g,actingHero):
  ['World Phase','Enemy Phase'].includes(g.phase)&&typeof enemyTurn==='string'&&enemyTurn.startsWith(phaseToken(g)+':')?enemyTurn:null);
 let lifeDrain=null,blood=null;
 if(turn){
  const receipts=state(g).receipts;
  const uses=receipts.lifeDrain1061??={};
  if(uses[hero]!==turn){
   const legacyUsed=!uses[hero]&&body(g,hero)?.['eq007r'+g.round]===g.round;
   uses[hero]=turn;
   const healed=legacyUsed||options.vampiricRecovery===false?0:healingRules()?.heal(g,hero,1,options,hero)||0;
   if(healed)log(options,`Vampiric Longsword — Life Drain: ${hero} recovers ${healed} Health.`);
   lifeDrain={turn,healed};
  }
 }
 if(num(en.hp)<=0)blood=grantVampiricBloodHunger(g,hero,options);
 return lifeDrain||blood?{lifeDrain,blood}:null;
}
function rememberVampiricBrace(g,proof){
 const effects=proof?.effects;
 if(effects?.lifeDrain)(state(g).receipts.lifeDrain1061??={})[proof.hero]=effects.lifeDrain.turn;
}
function damageEncounterToken(en){
 return Object.hasOwn(en,'roomDivineResolveEncounter1061')?en.roomDivineResolveEncounter1061:en.encounterToken;
}
function damageEncounter(g,en){return healingRules()?.divineResolveEncounter(g,{encounterToken:damageEncounterToken(en)})}
const encounterPiercingWeapons={
 EQ012:{name:'Ascendant Strike',minimumArmor:0},
 EQ128:{name:'Prepared Bolt',minimumArmor:0,legacy:'eq128Enc'},
 EQ131:{name:'Crushing Weight',minimumArmor:2,legacy:'eq131Enc'},
};
function ascendantStrikeWeapon(g,hero){
 return party(g).includes(hero)&&S.wearWeapon(g,hero,'EQ012')&&num(body(g,hero)?.hp)>0;
}
function ascendantStrikePlan(g,hero,enemy){
 if(!ascendantStrikeWeapon(g,hero)||g.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded||
    !enemy||num(enemy.hp)<=0||S.isConcealed(enemy))return null;
 const target=find(g,enemy,false),encounter=damageEncounter(g,enemy);
 if(!encounter||!target||target.key!==key(pos(g,hero))||
    g.enemyRules1074?.scope===scope(g)&&g.enemyRules1074.receipts?.encounterPiercing1061?.artifact?.EQ012?.[encounter])return null;
 const instances=typeof module==='object'&&module.exports?
  require('./equipment-instances-1061.js'):globalThis.ascEquipmentInstances1061;
 return {encounter,enemyId:enemy.roomEnemyId3301||target.uid,copyId:instances?.equippedAt(g,hero,'Weapon')?.instanceId??null};
}
function encounterPiercingPlan(g,hero,target,attack,{object=false}={}){
 const weapon=g.equipped?.[hero]?.Weapon,rule=encounterPiercingWeapons[weapon],unit=body(g,hero);
 if(weapon==='EQ056'&&!object&&target&&attack.isAttack===true&&attack.weaponAttack===true&&attack.weaponId===weapon&&
    attack.owlbearBasic1061===true&&attack.attackerKind==='hero'&&!attack.grant&&!attack.equipmentRider1061){
  const activation=S.heartseekerActivation1061(g,hero);
  return activation?{weapon,activation,armor:effectiveEnemyArmor(g,target,attack)}:null;
 }
 if(!rule||!target||object&&weapon!=='EQ128'||!party(g).includes(hero)||!(num(unit?.hp)>0)||
    !S.wearWeapon(g,hero,weapon)||attack.isAttack!==true||attack.equipmentRider1061||
    attack.attackerKind&&attack.attackerKind!=='hero')return null;
 if(weapon==='EQ012'){
  const chosen=attack.ascendantStrike1061,plan=chosen&&ascendantStrikePlan(g,hero,target);
  if(!plan||attack.weaponId!=='EQ012'||attack.weaponAttack!==true||attack.equipmentCard1061!=='BASIC'||attack.grant||
     chosen.encounter!==plan.encounter||chosen.enemyId!==plan.enemyId||chosen.copyId!==plan.copyId)return null;
  return {weapon,encounter:plan.encounter,armor:effectiveEnemyArmor(g,target,attack)};
 }
 const encounter=object?healingRules()?.divineResolveEncounter(g,{encounterToken:target.encounterToken||g.activeEncounter320?.token}):damageEncounter(g,target);
 const legacy=g.activeEncounter320?.token||`${g.campaign?.currentQuest||'QUEST'}:${g.campaign?.day??0}:${g.campaign?.questAttempt??g.campaign?.attempt??0}`;
 if(!encounter||unit.equipmentLoot33612?.[rule.legacy]===legacy||
    g.enemyRules1074?.scope===scope(g)&&g.enemyRules1074.receipts?.encounterPiercing1061?.[hero]?.[weapon]?.[encounter])return null;
 const armor=object?num(target.armor):effectiveEnemyArmor(g,target,attack);
 return armor>=rule.minimumArmor?{weapon,encounter,armor}:null;
}
function encounterPiercingMath(plan,incoming,math){
 if(!plan)return null;
 const {armor:remainingArmor,withoutBonus,minimum}=math||{};
 if(!Number.isSafeInteger(remainingArmor)||remainingArmor<0||remainingArmor>plan.armor||
    !Number.isSafeInteger(withoutBonus)||![0,1].includes(minimum)||Math.max(minimum,withoutBonus)!==incoming)return null;
 const ignored=plan.weapon==='EQ012'?remainingArmor:plan.weapon==='EQ056'?Math.min(2,remainingArmor):Number(remainingArmor===plan.armor&&remainingArmor>0);
 return {...plan,remainingArmor,withoutBonus,minimum,ignored};
}
// Trusted attacks that calculate their own Armor use this before their damage floor.
function encounterPiercingArmor(g,en,attack,armor,previousIgnore=0){
 armor=judgmentArmor1061(g,attack,armor,armor+previousIgnore);
 const plan=encounterPiercingPlan(g,attack.attackerId,en,attack);
 if(!plan)return armor;
 const ignored=plan.weapon==='EQ012'?armor:Number(armor>0&&previousIgnore<1);
 attack.encounterPiercing1061={...plan,scope:scope(g),ignored};
 return armor-ignored;
}
function rememberEncounterPiercing(g,hero,plan,eventId){
 if(!plan||plan.scope&&plan.scope!==scope(g))return false;
 const receipts=state(g).receipts.encounterPiercing1061??={};
 const uses=(receipts[plan.weapon==='EQ012'?'artifact':hero]??={})[plan.weapon]??={};
 uses[plan.encounter]={eventId:eventId??null};
 return true;
}
function recordEncounterPiercing(g,hero,plan,eventId,ignored,options){
 if(plan?.weapon==='EQ056'){
  if(S.takeHeartseeker1061(g,hero))log(options,`Heartseeker: ${hero} ignores ${ignored||0} Armor on this Attack.`);
  return;
 }
 if(!rememberEncounterPiercing(g,hero,plan,eventId))return;
 const name=encounterPiercingWeapons[plan.weapon].name;
 log(options,plan.weapon==='EQ012'?'Blade of Ascendance — Ascendant Strike: this Attack ignores all Armor and Resistance.':ignored?`${name}: ${hero} ignores 1 Armor on this Attack.`:`${name}: ${hero} spends the first qualifying Attack this Encounter.`);
}
const trophyHunterField='trophyHunter1061';
function goblinFangTalisman(g,hero){
 const accessories=g.equipped?.[hero]?.Accessory;
 return party(g).includes(hero)&&Array.isArray(accessories)&&accessories.includes('EQ101');
}
function trophyHunter(g,hero,en,options={}){
 if(options.trophyHunter===false||(g.roomAuthority3300&&options.trophyHunter!==true)||
    !goblinFangTalisman(g,hero)||g.campaign?.downtime||g.campaign?.campaignEnded||
    en?.hp!==0||C.byId[enemyId(en)]?.type!=='Goblin')return false;
 const encounter=damageEncounter(g,en),current=stormwovenScope(g),saved=g[trophyHunterField];
 if(!encounter||saved?.scope===current&&Object.hasOwn(saved.defeats||{},encounter))return false;
 const ledger=saved?.scope===current?saved:(g[trophyHunterField]={scope:current,defeats:{}});
 ledger.defeats[encounter]={hero,enemyId:en.roomEnemyId3301||en.enemyUid1074||enemyId(en)};
 g.gold=num(g.gold)+5;
 log(options,'Goblin Fang Talisman — Trophy Hunter: +5 Gold.');
 return true;
}
function preserveTrophyHunter(before,next,{freshAttempt=false}={}){
 const ledger=before?.[trophyHunterField];
 if(!freshAttempt&&ledger?.scope===stormwovenScope(next))next[trophyHunterField]=clone(ledger);
 else delete next[trophyHunterField];
}
function defenderSwordGrip(g,hero){
 const hands=g?.equipped?.[hero];
 if(hands?.Weapon!=='EQ009'||!S.wearWeapon(g,hero,'EQ009'))return null;
 if(hands.Shield)return 'shield';
 return hands.Offhand?null:'two-handed';
}
const dragonsteelField='dragonsteelLongsword1061';
function dragonsteelLongsword(g,hero){
 return g?.equipped?.[hero]?.Weapon==='EQ008'&&party(g).includes(hero)&&
  num(body(g,hero)?.hp)>0&&!S.has(body(g,hero),'Disarmed');
}
function dragonsteelEncounter(g,hero,en,{migrateLegacy=true}={}){
 if(!dragonsteelLongsword(g,hero)||!en||num(en.hp)<=0)return null;
 const current=damageEncounter(g,en);
 if(!current)return null;
 const used=g[dragonsteelField];
 if(used?.scope===scope(g)&&used.uses?.includes(current))return null;
 const legacy=body(g,hero)?.equipmentLoot33612?.eq008Enc;
 const active=damageEncounterToken(en)||g.activeEncounter320?.token||
  `${g.campaign?.currentQuest||'QUEST'}:${g.campaign?.day??0}:${g.campaign?.questAttempt??g.campaign?.attempt??0}`;
 if(legacy===active)return null;
 const oldKey=hero+':EQ008:DragonStrike',oldUses=g.equipmentAutoHit33613?.encounterUsed;
 if(!legacy&&oldUses?.[oldKey]){
  if(migrateLegacy){
   recordDragonStrike(g,current);
   delete oldUses[oldKey];
  }
  return null;
 }
 return current;
}
function recordDragonStrike(g,current){
 const existing=g[dragonsteelField],currentScope=scope(g);
 const ledger=existing?.scope===currentScope?existing:(g[dragonsteelField]={scope:currentScope,uses:[]});
 if(!ledger.uses.includes(current))ledger.uses.push(current);
}
function preserveDragonsteel(before,next,{freshAttempt=false}={}){
 const prior=before?.[dragonsteelField];
 if(!freshAttempt&&prior?.scope===scope(next))next[dragonsteelField]=clone(prior);
 else delete next[dragonsteelField];
}
function flamingLongswordReceipt(g){
 const receipts=state(g).receipts;
 return receipts.flamingLongsword1061??={turn:null,blazing:[],ignite:{}};
}
function rememberFlamingLongsword(g,record){
 const receipt=flamingLongswordReceipt(g);
 const {blazingReceipt:blazing,igniteReceipt:ignite}=record;
 if(blazing){
  if(receipt.turn!==blazing.turn){receipt.turn=blazing.turn;receipt.blazing=[]}
  if(!receipt.blazing.includes(blazing.sword))receipt.blazing.push(blazing.sword);
 }
 if(ignite){
  const spent=receipt.ignite[ignite.sword]??=[];
  if(!spent.includes(ignite.encounter))spent.push(ignite.encounter);
 }
}
function flamingLongswordBurning(g,en,options){
 const roll=kind=>{
  const supplied=options.flamingLongswordRolls?.[kind];
  const face=Number.isInteger(supplied)&&supplied>=1&&supplied<=6?supplied:1+Math.floor((options.random||Math.random)()*6);
  options.recordFlamingLongswordRolls?.(kind,face);
  return face;
 };
 return damageCondition(g,en,'Burning',options,roll);
}
function damageCondition(g,en,status,options,roll,duration){
 let ctx=context(g,en,{...options,statusHarmful:true,randomRoll:null});
 let permit=A.statusApplication(ctx,ctx.enemy,status);
 if(permit.needsRoll){
  ctx=context(g,en,{...options,statusHarmful:true,randomRoll:roll('zeal')});
  permit=A.statusApplication(ctx,ctx.enemy,status);
 }
 applyPlan(g,en,permit,options);
 if(permit.allowed===false||!S.application(en,status,{random:()=> (roll('sanctified')-1)/6}).allowed)return false;
 if(!S.has(en,status))(en.conditions??=[]).push(status);
 S.recordApplication(en,status,{round:g.round,duration});
 return true;
}
function thunderCrash(g,q,hero,attack,options){
 const phaseCounter=options.stormcleaverCounter1061===true&&attack.isAttack===true&&attack.weaponAttack===true&&
  ['World Phase','Enemy Phase'].includes(g.phase);
 if((!phaseCounter&&g.phase!=='Hero Phase')||g.campaign?.downtime||g.campaign?.campaignEnded||
    ['enemy','environment'].includes(attack.attackerKind)||!party(g).includes(hero)||
    num(body(g,hero)?.hp)<=0||!S.wearWeapon(g,hero,'EQ018'))return null;
 const active=damageEncounter(g,q.en);
 if(!active)return null;
 const used=state(g).receipts.stormcleaverCrash1061??=[];
 const legacy=g.activeEncounter320?.token||`${g.campaign?.currentQuest||'QUEST'}:${g.campaign?.day??0}:${g.campaign?.questAttempt??g.campaign?.attempt??0}`;
 if(used.includes(active)||body(g,hero)?.equipmentLoot33612?.eq018CrashEnc===legacy)return null;
 used.push(active);
 const targets=[],wardSpent=[];
 for(const unit of q.t.enemies||[]){
  if(unit===q.en||num(unit.hp)<=0)continue;
  const enemyId=arcLightningTargetId(g,unit);
  const roll=kind=>{
   const supplied=options.stormcleaverRolls1061?.[enemyId]?.[kind];
   const face=Number.isInteger(supplied)&&supplied>=1&&supplied<=6?supplied:1+Math.floor((options.random||Math.random)()*6);
   options.recordStormcleaverRoll1061?.(enemyId,kind,face);
   return face;
  };
  const ward=options.stormcleaverCounter1061===true&&S.has(unit,'Ward');
  const applied=S.has(unit,'Staggered')||damageCondition(g,unit,'Staggered',options,roll);
  if(ward&&!S.has(unit,'Ward'))wardSpent.push(enemyId);
  targets.push({enemyId,applied});
  log(options,applied?`Stormcleaver — Thunder Crash: ${unit.name} is Staggered.`:
   `Stormcleaver — Thunder Crash: ${unit.name} resists Staggered.`);
 }
 return {encounter:active,targets,...(wardSpent.length?{wardSpent}:{})};
}
function bloodletterAxe(g,hero){
 const hands=g?.equipped?.[hero],wearer=body(g,hero);
 return (hands?.Weapon==='EQ019'||hands?.Offhand==='EQ019')&&party(g).includes(hero)&&
  num(wearer?.hp)>0&&!S.has(wearer,'Disarmed');
}
function bloodFrenzy(g,hero,enemy){
 return Number(num(enemy?.hp)>0&&bloodletterAxe(g,hero)&&S.has(enemy,'Bleeding'));
}
function deepWounds(g,enemy,damage,attack,options){
 // The printed Bleed Token represents SE003, which neither stacks nor refreshes.
 if(damage<=0||options.deepWounds===false||num(enemy.hp)<=0||S.has(enemy,'Bleeding')||
    g.roomAuthority3300&&g.phase!=='Hero Phase'&&options.deepWounds!==true||
    attack.attackerKind!=null&&attack.attackerKind!=='hero'||g.campaign?.downtime||g.campaign?.campaignEnded||
    !bloodletterAxe(g,attack.attackerId)||!find(g,enemy,false))return undefined;
 const roll=kind=>{
  const supplied=options.deepWoundsRolls1061?.[kind];
  const face=Number.isInteger(supplied)&&supplied>=1&&supplied<=6?supplied:1+Math.floor((options.random||Math.random)()*6);
  options.recordDeepWoundsRoll1061?.(kind,face);
  return face;
 };
 const applied=damageCondition(g,enemy,'Bleeding',options,roll);
 log(options,applied?`Bloodletter Axe — Deep Wounds: ${enemy.name} gains Bleeding.`:
  `Bloodletter Axe — Deep Wounds: ${enemy.name} resists Bleeding.`);
 return applied;
}
function pommelStrike1061(g,en,damage,options={}){
 const target=damage>0&&Number(en?.hp)>0?find(g,en,false):null;
 if(!target||target.key!==key(pos(g,'Aldric')))return false;
 const roll=()=>1+Math.floor((options.random||Math.random)()*6);
 const applied=damageCondition(g,en,'Stunned',options,roll,'Until the end of its next activation.');
 log(options,applied?`Pommel Strike: ${en.name} gains Stunned.`:`Pommel Strike: ${en.name} resists Stunned.`);
 return applied;
}
function exposeWeakness1061(g,en,damage,options={}){
 if(!(damage>0)||!(en?.hp>0))return false;
 const random=options.random||Math.random,wasPresent=S.has(en,'Exposed');
 const ctx=context(g,en,{...options,statusHarmful:S.isHarmful('Exposed'),randomRoll:1+Math.floor(random()*6)});
 const permit=A.statusApplication(ctx,ctx.enemy,'Exposed');
 applyPlan(g,en,permit,options);
 if(permit.allowed===false||!S.application(en,'Exposed',{random}).allowed)return false;
 if(!wasPresent)(en.conditions??=[]).push('Exposed');
 const light=typeof module==='object'&&module.exports?require('./lighting-loot-rules-1061.js'):globalThis.ascLightingLoot1061;
 const room=g.roomAuthority3300,token=room?.turnHero==='Lyra'?light.roomActivationToken(g,'Lyra',room):
  body(g,'Lyra')?.statusActivation33627?.start||S.activationToken(g,'Lyra');
 S.recordTemporaryApplication(en,'Exposed',{source:'H002-003',duration:'Until the end of Lyra’s next turn.',token,round:g.round,wasPresent});
 log(options,`Expose Weakness: ${en.name} gains Exposed until the end of Lyra’s next turn.`);
 return true;
}
function useFlamingLongswordBlazing(g,hero,sword,options){
 const turn=options.flamingLongswordTurn??flamingLongswordTurn(g);
 if(!turn)return null;
 const ledger=flamingLongswordReceipt(g);
 if(ledger.turn!==turn){ledger.turn=turn;ledger.blazing=[]}
 const oldUses=g.equipmentAutoHit33613?.roundUsed,oldTurn=hero+':EQ006:Blazing';
 if(oldUses?.[oldTurn]===Number(g.round)){
  const legacy=ledger.legacyBlazing??={};
  if(legacy[hero]!==Number(g.round)&&!ledger.blazing.includes(sword))ledger.blazing.push(sword);
  legacy[hero]=Number(g.round);
  delete oldUses[oldTurn];
 }
 if(ledger.blazing.includes(sword))return null;
 const blazingReceipt={turn,sword};
 rememberFlamingLongsword(g,{blazingReceipt});
 return blazingReceipt;
}
function flamingLongswordFollowThrough(g,q,hero,primary,attack,options){
 if(primary<=0||attack.flamingLongswordRider1061||attack.attackerKind==='enemy'||attack.attackerKind==='environment'||
    !party(g).includes(hero)||num(body(g,hero)?.hp)<=0||g.campaign?.downtime||g.campaign?.campaignEnded)return {};
 const sword=flamingLongswordCopy(g,hero);
 if(!sword)return {};
 const result={},en=q.en,blazingReceipt=useFlamingLongswordBlazing(g,hero,sword,options);
 if(blazingReceipt){
  result.blazingReceipt=blazingReceipt;
  if(num(en.hp)>0&&find(g,en,false)){
   const fire=damageEnemy(g,en,1,{attackerId:hero,attackerKind:'hero',isAttack:false,weaponAttack:false,
    damageType:'Fire',equipmentRider1061:true,flamingLongswordRider1061:true},options);
   result.blazingDamage=fire.damage;
   log(options,`Flaming Longsword — Blazing Strike: ${en.name} suffers ${fire.damage} Fire Damage.`);
  }
 }
 if(primary>=4&&attack.isAttack===true&&attack.weaponAttack===true&&!attack.equipmentRider1061&&num(en.hp)>0&&find(g,en,false)){
  const encounter=damageEncounter(g,en),spent=flamingLongswordReceipt(g).ignite[sword]??=[];
  const oldEncounter=body(g,hero)?.equipmentLoot33612?.eq006IgniteEnc,quest=g.campaign||{};
  const legacy=en.encounterToken||`${quest.currentQuest||'QUEST'}:${quest.day??0}:${quest.questAttempt??quest.attempt??0}`;
  if(encounter&&oldEncounter===legacy&&!spent.includes(encounter))spent.push(encounter);
  if(encounter&&!spent.includes(encounter)){
   result.igniteReceipt={sword,encounter};
   rememberFlamingLongsword(g,result);
   result.ignite=flamingLongswordBurning(g,en,options);
   log(options,result.ignite?`Flaming Longsword — Ignite: ${en.name} gains Burning.`:
    `Flaming Longsword — Ignite: ${en.name} resists Burning.`);
  }
 }
 return result;
}
const steelWarhammerField='steelWarhammer1061';
function steelWarhammer(g,hero){
 const slots=g.equipped?.[hero],wearer=body(g,hero);
 return (slots?.Weapon==='EQ022'||slots?.Offhand==='EQ022')&&party(g).includes(hero)&&
  num(wearer?.hp)>0&&!S.has(wearer,'Disarmed');
}
function preserveSteelWarhammer(before,next,{freshAttempt=false}={}){
 const receipt=before?.[steelWarhammerField];
 if(!freshAttempt&&receipt?.scope===stormwovenScope(next))next[steelWarhammerField]=clone(receipt);
 else delete next[steelWarhammerField];
}
function concussiveStrike(g,q,damage,attack,options){
 const hero=attack.attackerId,enemy=q.en;
 if(damage<=0||options.concussiveStrike===false||
    g.roomAuthority3300&&g.phase!=='Hero Phase'&&options.concussiveStrike!==true||
    attack.attackerKind!=null&&attack.attackerKind!=='hero'||g.campaign?.downtime||g.campaign?.campaignEnded||
    !steelWarhammer(g,hero))return null;
 const encounter=damageEncounter(g,enemy),current=stormwovenScope(g);
 if(!encounter)return null;
 const campaign=g.campaign,legacy=damageEncounterToken(enemy)||
  `${campaign.currentQuest}:${campaign.day??0}:${campaign.questAttempt??campaign.attempt??0}`;
 const saved=g[steelWarhammerField];
 if(saved?.scope===current&&Object.hasOwn(saved.uses||{},encounter)||
    party(g).some(h=>body(g,h)?.equipmentLoot33612?.eq022Enc===legacy))return null;
 const receipt={hero,enemyId:enemy.roomEnemyId3301||q.uid,eventId:attack.eventId??null,applied:false};
 const ledger=saved?.scope===current?saved:(g[steelWarhammerField]={scope:current,uses:{}});
 (ledger.uses??={})[encounter]=receipt;
 if(num(enemy.hp)>0&&find(g,enemy,false)){
  const roll=kind=>{
   const supplied=options.concussiveRolls1061?.[kind];
   const face=Number.isInteger(supplied)&&supplied>=1&&supplied<=6?supplied:1+Math.floor((options.random||Math.random)()*6);
   options.recordConcussiveRoll1061?.(kind,face);
   return face;
  };
  receipt.applied=damageCondition(g,enemy,'Staggered',options,roll);
  log(options,receipt.applied?`Steel Warhammer — Concussive Strike: ${enemy.name} becomes Staggered.`:
   `Steel Warhammer — Concussive Strike: ${enemy.name} resists Staggered.`);
 }
 return {...receipt,encounter};
}
const steelBattleAxeField='steelBattleAxe1061';
const sunderingTargetId=en=>en.roomEnemyId3301||en.enemyUid1074;
function rememberSteelDamage(g,{concussiveStrike,sunderingBlow}){
 const scope=stormwovenScope(g);
 for(const [field,use] of [[steelWarhammerField,concussiveStrike],[steelBattleAxeField,sunderingBlow]]){
  if(!use)continue;
  const {encounter,...receipt}=use,current=g[field];
  const ledger=current?.scope===scope?current:(g[field]={scope,uses:{}});
  (ledger.uses??={})[encounter]??=receipt;
 }
}
function steelBattleAxe(g,hero){
 const hands=g.equipped?.[hero],wearer=body(g,hero);
 return (hands?.Weapon==='EQ015'||hands?.Offhand==='EQ015')&&party(g).includes(hero)&&
  num(wearer?.hp)>0&&!S.has(wearer,'Disarmed');
}
function preserveSteelBattleAxe(before,next,{freshAttempt=false}={}){
 const same=!freshAttempt&&before&&stormwovenScope(before)===stormwovenScope(next);
 const prior=before?.[steelBattleAxeField];
 if(same&&prior?.scope===stormwovenScope(next))next[steelBattleAxeField]=clone(prior);
 else delete next[steelBattleAxeField];
 // Old trusted saves can already have lowered the raw Armor value. Keep
 // that prior use without lowering Armor again or trusting a new marker.
 const legacy=new Set(same?Object.values(before.tiles||{}).flatMap(tile=>(tile.enemies||[])
  .filter(en=>en.eq015Sundered===true).map(sunderingTargetId)).filter(Boolean):[]);
 for(const tile of Object.values(next.tiles||{}))for(const en of tile.enemies||[]){
  if(legacy.has(sunderingTargetId(en)))en.eq015Sundered=true;
  else if(en.eq015Sundered!==undefined)delete en.eq015Sundered;
 }
}
function sunderingArmorLoss(g,en){
 const store=g[steelBattleAxeField];
 if(!store||store.scope!==stormwovenScope(g))return 0;
 const receipt=store.uses?.[damageEncounter(g,en)];
 return Number(receipt?.applied===true&&receipt.enemyId===sunderingTargetId(en));
}
function sunderingBlow(g,q,damage,attack,options){
 const hero=attack.attackerId,enemy=q.en;
 if(damage<=0||options.sunderingBlow===false||
    g.roomAuthority3300&&g.phase!=='Hero Phase'&&options.sunderingBlow!==true||
    attack.attackerKind!=null&&attack.attackerKind!=='hero'||g.campaign?.downtime||g.campaign?.campaignEnded||
    !steelBattleAxe(g,hero))return null;
 const encounter=damageEncounter(g,enemy),current=stormwovenScope(g);
 if(!encounter)return null;
 const saved=g[steelBattleAxeField];
 if(saved?.scope===current&&Object.hasOwn(saved.uses||{},encounter)||
    Object.values(g.tiles||{}).some(tile=>(tile.enemies||[]).some(en=>
     en.eq015Sundered===true&&damageEncounter(g,en)===encounter)))return null;
 const receipt={hero,enemyId:sunderingTargetId(enemy)||q.uid,eventId:attack.eventId??null,
  applied:num(enemy.hp)>0&&!!find(g,enemy,false)};
 const ledger=saved?.scope===current?saved:(g[steelBattleAxeField]={scope:current,uses:{}});
 (ledger.uses??={})[encounter]=receipt;
 if(receipt.applied)log(options,`Steel Battle Axe — Sundering Blow: ${enemy.name} suffers −1 Armor for the rest of this encounter.`);
 return {...receipt,encounter};
}
function legacyBraceSundering1061(g,target,healthBefore,eventId,log){
 const damage=Number(healthBefore)-Number(target?.en?.hp);
 if(!(damage>0))return null;
 return sunderingBlow(g,target,damage,{attackerId:'Aldric',attackerKind:'hero',eventId},
  {sunderingBlow:true,log});
}
const steelLongswordRiposteField='steelLongswordRiposte1061';
function steelLongswordRiposteWeapon(g,hero){
 const unit=body(g,hero);
 if(!party(g).includes(hero)||num(unit?.hp)<=0||!S.wearWeapon(g,hero,'EQ004')||S.actionError(unit,{duringTurn:false}))return null;
 const slot='Weapon';
 const gear=typeof module==='object'&&module.exports?require('./equipment-instances-1061.js'):globalThis.ascEquipmentInstances1061;
 const item=gear?.equippedAt(g,hero,slot);
 return {id:'EQ004',slot,instanceId:item?.id==='EQ004'?item.instanceId:null};
}
function steelLongswordRiposteReady(g,hero,en,{immediate=false}={}){
 const weapon=steelLongswordRiposteWeapon(g,hero),target=find(g,en,false),round=Number(g.round);
 const scope=stormwovenScope(g),prior=g[steelLongswordRiposteField];
 const enemyPhase=g.phase==='World Phase'||g.phase==='Enemy Phase'||immediate&&g.phase==='Hero Phase';
 if(!weapon||!target||!enemyPhase||S.isConcealed(en)||
    target.key!==key(pos(g,hero))||target.t.revealed===false||
    target.t.unrevealed||target.t.faceDown||g.campaign?.downtime||g.campaign?.campaignEnded||
    prior?.scope===scope&&prior.round===round||party(g).some(h=>body(g,h)?.equipmentLoot33612?.['eq004:round']===round))return null;
 return {weapon,target,scope,round};
}
function preserveSteelLongswordRiposte(before,next,{freshAttempt=false}={}){
 const prior=before?.[steelLongswordRiposteField];
 if(!freshAttempt&&prior?.scope===stormwovenScope(next))next[steelLongswordRiposteField]=clone(prior);
 else delete next[steelLongswordRiposteField];
 for(const hero of party(next)){
  const priorRound=!freshAttempt&&before&&stormwovenScope(before)===stormwovenScope(next)&&body(before,hero)?.equipmentLoot33612?.['eq004:round'];
  const unit=body(next,hero);
  if(Number.isSafeInteger(priorRound))(unit.equipmentLoot33612??={})['eq004:round']=priorRound;
  else if(unit.equipmentLoot33612)delete unit.equipmentLoot33612['eq004:round'];
 }
}
function meleeRiposteBasic(g,hero,en,weapon,target,eventId,options){
 const basic=typeof module==='object'&&module.exports?require('./enemy-hero-attack-v1074.js'):globalThis.ascEnemyHeroAttack1074;
 const gear=typeof module==='object'&&module.exports?require('./equipment-instances-1061.js'):globalThis.ascEquipmentInstances1061;
 const frame={attackerId:hero,attackerKind:'hero',isAttack:true,weaponAttack:true,weaponId:weapon.id,
  ranged:false,melee:true,equipmentCard1061:'BASIC',damageType:'Physical',eventId};
 if(weapon.instanceId&&gear?.weaponEtchingDamage(g,hero,weapon.id,weapon.slot))frame.etchedWeapon1061={
  weaponId:weapon.id,slot:weapon.slot,instanceId:weapon.instanceId};
 const value=basic.resolve(g,hero,{key:target.key},{primaryWeaponOnly:true,starterEventId:eventId});
 const used=g.enemyRules1074?.receipts?.starterAttackBonuses1061?.[hero]?.EQ143;
 const tempo=eventId&&used?.eventId===eventId&&used.round===Number(g.round)?{scope:scope(g),receipt:{...used}}:null;
 const exposed=S.has(en,'Exposed'),armor=Math.max(0,S.armorValue(en,num(en.armor)+Number(S.has(en,'Guarded')))+enemyArmor(g,en,frame,options));
 const attackValue=Math.max(0,value.attackValue+Number(exposed)+Number(exposed&&!!g.shadowSignal)-enemyAttackPenalty(g,en,frame,options));
 const hpBefore=num(en.hp);
 if(weapon.id==='EQ030')S.breakConcealment(body(g,hero));
 const result=damageEnemyFromAttack(g,en,attackValue-armor,1,frame,options);
 if(exposed){S.remove(en,'Exposed');delete en.exposedExpiresRound}
 const dragonfire=result.dragonfire?clone(g[dragonfireField][hero]):null;
 return {hpBefore,damage:result.damage-(result.dragonfire?.damage||0),defeated:result.defeated,
  etched:!!frame.etchedWeapon1061,tempo,dragonfire,guidingLight1061:result.guidingLight1061};
}
function steelSpearBraceEntry1061(g,hero,en,route){
 const target=find(g,en,false),unit=body(g,hero);
 const from=Array.isArray(route)?route.at(-2):null,destination=Array.isArray(route)?route.at(-1):null;
 if(!party(g).includes(hero)||!(Number(unit?.hp)>0)||S.actionError(unit,{duringTurn:false})||
    !S.wearWeapon(g,hero,'EQ030')||g.campaign?.downtime||g.campaign?.campaignEnded||
    !target||!from||!destination||target.key!==destination||target.key!==key(pos(g,hero))||
    !openRevealedConnection(g,from,destination)||!openRevealedConnection(g,destination,from)||S.isConcealed(en))return null;
 const gear=typeof module==='object'&&module.exports?require('./equipment-instances-1061.js'):globalThis.ascEquipmentInstances1061;
 const item=gear?.equippedAt(g,hero,'Weapon');
 if(item&&item.id!=='EQ030')return null;
 const instanceId=item?.instanceId;
 return {target,weapon:{id:'EQ030',slot:'Weapon',instanceId},copy:instanceId??'EQ030'};
}
function steelSpearBraceAttack1061(g,hero,en,route,eventId,options={}){
 const plan=steelSpearBraceEntry1061(g,hero,en,route);
 if(!plan||typeof eventId!=='string'||!eventId)return null;
 const {target,weapon,copy}=plan;
 const volatile=paidQ039MatronActivation(g,en,options.matronVeinEffect)&&S.takeVolatileMagic1061(g,hero);
 const result=meleeRiposteBasic(g,hero,en,weapon,target,eventId,options);
 return {hero,enemyId:en.roomEnemyId3301||target.uid,copy,eventId,hpBefore:result.hpBefore,hpAfter:Number(en.hp),
  damage:result.damage,defeated:result.defeated,etched:result.etched,
  ...(volatile?{volatileRecoil1061:riposteVolatileRecoil1061(g,hero,body(g,hero),{log:options.log})}:{}),
  ...(result.dragonfire?{dragonfire:result.dragonfire}:{}),...(result.tempo?{tempo:result.tempo}:{})};
}
const steelSpearForcedField1061='steelSpearForcedEntry1061';
const steelSpearForcedOp1061='STEEL_SPEAR_BRACE_ENTRY_1061';
function steelSpearForcedPending1061(g){
 const entry=g?.[steelSpearForcedField1061];
 if(!entry||g.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded||
    entry.scope!==scope(g)||entry.round!==Number(g.round)||entry.activation!==S.activationToken(g,entry.active))return null;
 const enemy=find(g,entry.enemyId,false)?.en;
 if(!enemy)return null;
 const wearer=entry.wearers.find(({hero,copy})=>steelSpearBraceEntry1061(g,hero,enemy,[entry.from,entry.to])?.copy===copy);
 return wearer?{...entry,wearer}:null;
}
function stageSteelSpearForced1061(g,enemy,{entryId,sourceHero,from,to},{connected=()=>true}={}){
 const active=g.roomAuthority3300?g.roomAuthority3300.turnHero:g.activeHero;
 if(g.phase!=='Hero Phase'||!party(g).includes(active)||!party(g).includes(sourceHero)||!entryId||
    steelSpearForcedPending1061(g))return null;
 const wearers=party(g).filter(connected).flatMap(hero=>{
  const eligible=steelSpearBraceEntry1061(g,hero,enemy,[from,to]);
  return eligible?[{hero,copy:eligible.copy}]:[];
 });
 if(!wearers.length)return null;
 const target=find(g,enemy,false),enemyId=enemy.roomEnemyId3301||target.uid;
 return g[steelSpearForcedField1061]={entryId,sourceHero,from,to,active,enemyId,wearers,scope:scope(g),
  activation:S.activationToken(g,active),round:Number(g.round)};
}
function preserveSteelSpearForced1061(before,next){
 const source=steelSpearForcedPending1061(before);
 if(source&&next.phase==='Hero Phase'&&source.scope===scope(next)&&source.round===Number(next.round)){
  const {wearer,...entry}=source;
  next[steelSpearForcedField1061]=clone(entry);
 }else delete next[steelSpearForcedField1061];
}
function resolveSteelSpearForced1061(g,hero,{entryId,accept},options={}){
 const entry=steelSpearForcedPending1061(g);
 if(!entry||entry.wearer.hero!==hero||entry.entryId!==entryId||typeof accept!=='boolean')
  return {error:'Only the equipped Steel Spear wearer may answer the current Enemy entry.'};
 const enemy=find(g,entry.enemyId,false)?.en;
 const brace=accept&&steelSpearBraceAttack1061(g,hero,enemy,[entry.from,entry.to],options.commandId||entryId,options);
 if(accept&&!brace)return {error:'That Enemy or equipped Steel Spear is unavailable.'};
 const rest=entry.wearers.slice(entry.wearers.indexOf(entry.wearer)+1);
 if(brace?.defeated){
  const target=find(g,enemy,true);
  if(!enemy._killOwner32521&&!enemy.noXp1074&&!enemy.noLoot1074){
   enemy._killOwner32521=enemy._heroKillCredited32519=hero;
   const defeats=g.heroKills3259??={};
   defeats[hero]=num(defeats[hero])+1;
  }
  if(target)target.t.enemies=target.t.enemies.filter(unit=>unit!==enemy);
 }
 if(rest.length&&!brace?.defeated)g[steelSpearForcedField1061].wearers=rest;
 else delete g[steelSpearForcedField1061];
 if(brace)log(options,`Steel Spear — Brace: ${enemy.name} suffers ${brace.damage} Damage.`);
 return {sourceHero:entry.sourceHero,to:entry.to,declined:!accept,...(brace?{steelSpearBrace1061:brace}:{})};
}
function riposteVolatileRecoil1061(g,hero,unit,options){
 const before=num(unit.hp);
 settleObjectVolatileMagic1061(g,hero,unit,options);
 return {before,after:num(unit.hp)};
}
function steelLongswordRiposte(g,hero,en,hit,options={}){
 const plan=hit?.melee===true&&hit.heroHpBefore>0&&hit.heroHpBefore===hit.heroHpAfter&&
  hit.heroHpAfter===num(body(g,hero)?.hp)&&steelLongswordRiposteReady(g,hero,en,options);
 if(!plan)return null;
 const {weapon,target,scope,round}=plan,enemyId=en.roomEnemyId3301||target.uid,eventId=hit.hitId;
 const paidQuestAttack=options.immediate&&(paidQ051FinalBellAttack(g,en,options.finalBellEffect)||
  soloQ051FinalBellAttack(g,en,options.soloBellLockId)||paidQ039MatronActivation(g,en,options.matronVeinEffect));
 const volatile=paidQuestAttack&&S.takeVolatileMagic1061(g,hero);
 const {hpBefore,damage,defeated,etched,tempo,dragonfire,guidingLight1061}=meleeRiposteBasic(g,hero,en,weapon,target,eventId,options);
 const receipt={scope,round,hero,enemyId,weapon,hitId:eventId,hpBefore,hpAfter:num(en.hp),damage,etched,
  ...(volatile?{volatileRecoil1061:riposteVolatileRecoil1061(g,hero,body(g,hero),{log:options.log})}:{}),
  ...(guidingLight1061?{guidingLight1061}:{}),
  ...(dragonfire?{dragonfire}:{}),
  ...(hit.command?{command:{sourceId:hit.command.sourceId,ability:hit.command.ability}}:{})};
 g[steelLongswordRiposteField]=receipt;
 log(options,`Steel Longsword — Riposte: ${hero} makes a free melee Attack against ${en.name} for ${damage} damage.`);
 return {receipt,defeated,...(tempo?{tempo}:{})};
}
const duelistRapierRiposteField='duelistRapierRiposte1061';
function duelistRapierRiposteReady(g,hero,en,{immediate=false}={}){
 const unit=body(g,hero),target=find(g,en,false),round=Number(g.round),scope=stormwovenScope(g);
 const phase=g.phase==='World Phase'||g.phase==='Enemy Phase'||immediate&&g.phase==='Hero Phase';
 const prior=g[duelistRapierRiposteField]?.[hero];
 const actions=Number(unit?.actions||0),attackOnly=Number(unit?.attackOnlyActions||0);
 if(!phase||!party(g).includes(hero)||num(unit?.hp)<=0||!S.wearWeapon(g,hero,'EQ010')||
    S.actionError(unit,{duringTurn:false})||!target||S.isConcealed(en)||target.key!==key(pos(g,hero))||
    target.t.revealed===false||target.t.unrevealed||target.t.faceDown||g.campaign?.downtime||
    g.campaign?.campaignEnded||!Number.isSafeInteger(actions)||!Number.isSafeInteger(attackOnly)||attackOnly<0||
    actions-attackOnly<1||prior?.scope===scope&&prior.round===round||
    g.equipmentAutoHit33613?.roundUsed?.[hero+':EQ010:Riposte']===round)return null;
 const gear=typeof module==='object'&&module.exports?require('./equipment-instances-1061.js'):globalThis.ascEquipmentInstances1061;
 const item=gear?.equippedAt(g,hero,'Weapon');
 return {weapon:{id:'EQ010',slot:'Weapon',instanceId:item?.id==='EQ010'?item.instanceId:null},target,unit,scope,round};
}
function duelistRapierRiposte(g,hero,en,hit,options={}){
 const plan=hit?.melee===true&&hit.attackResolved===true&&hit.heroHpAfter>0&&hit.heroHpBefore>=hit.heroHpAfter&&
  hit.heroHpAfter===num(body(g,hero)?.hp)&&hit.heroActionsBefore===Number(body(g,hero)?.actions)&&
  hit.attackOnlyActions===Number(body(g,hero)?.attackOnlyActions||0)&&duelistRapierRiposteReady(g,hero,en,options);
 if(!plan)return null;
 const {weapon,target,unit,scope,round}=plan,enemyId=en.roomEnemyId3301||target.uid;
 const {heroActionsBefore,attackOnlyActions,hitId}=hit;
 const volatile=options.immediate&&paidQ039MatronActivation(g,en,options.matronVeinEffect)&&S.takeVolatileMagic1061(g,hero);
 unit.actions--;
 const {hpBefore,damage,defeated,etched,tempo,dragonfire}=meleeRiposteBasic(g,hero,en,weapon,target,hitId,options);
 const volatileRecoil1061=volatile?riposteVolatileRecoil1061(g,hero,unit,{log:options.log}):null;
 const receipt={scope,round,hero,enemyId,weapon,hitId,heroActionsBefore,heroActionsAfter:unit.actions,attackOnlyActions,
  hpBefore,hpAfter:num(en.hp),damage,etched,
  ...(volatileRecoil1061?{volatileRecoil1061}:{}),
  ...(dragonfire?{dragonfire}:{}),
  ...(hit.command?{command:{sourceId:hit.command.sourceId,ability:hit.command.ability}}:{})};
 (g[duelistRapierRiposteField]??={})[hero]=receipt;
 log(options,`Duelist's Rapier — Riposte Master: ${hero} spends 1 Action for a Basic Attack against ${en.name}, dealing ${damage} damage.`);
 return {receipt,defeated,...(tempo?{tempo}:{})};
}
function preserveDuelistRapierRiposte(before,next,{freshAttempt=false}={}){
 if(!freshAttempt&&before?.[duelistRapierRiposteField]&&stormwovenScope(before)===stormwovenScope(next))
  next[duelistRapierRiposteField]=clone(before[duelistRapierRiposteField]);
 else delete next[duelistRapierRiposteField];
}
function bannerAttackBonus(g,hero){
 const round=Number(g?.round),location=key(pos(g,hero)),store=g?.enemyRules1074;
 if(!Number.isSafeInteger(round)||round<1||!location||!party(g).includes(hero)||!(Number(body(g,hero)?.hp)>0))return 0;
 if((!store?.scope||store.scope===scope(g))&&store?.receipts?.bannerAttacks1061?.[hero]===round||
    Number(g.relicQuest3304?.bannerUsed?.[hero])===round)return 0;
 return Number(party(g).some(bearer=>Number(body(g,bearer)?.hp)>0&&key(pos(g,bearer))===location&&
  (g.inventory?.[bearer]||[]).some(item=>item.kind==='loot'&&item.id==='LT142'&&Number(item.qty)>0)));
}
function recordBannerAttack(g,hero){
 const round=Number(g?.round);
 if(!Number.isSafeInteger(round)||round<1||!party(g).includes(hero)||!(Number(body(g,hero)?.hp)>0))return;
 const store=g.enemyRules1074&&!g.enemyRules1074.scope?g.enemyRules1074:state(g);
 ((store.receipts??={}).bannerAttacks1061??={})[hero]=round;
}
function preserveBannerAttacks(before,next){
 if(scope(before)!==scope(next))return;
 const previous=before.enemyRules1074?.receipts?.bannerAttacks1061,received=next.enemyRules1074?.receipts?.bannerAttacks1061;
 if(!previous&&!received)return;
 const round=Number(before.round),marks={};
 for(const hero of party(next)){
  if(received?.[hero]===round)marks[hero]=round;
  else if(Number.isSafeInteger(previous?.[hero])&&previous[hero]<=round)marks[hero]=previous[hero];
 }
 state(next).receipts.bannerAttacks1061=marks;
}
function recklessAssaultOwnGrant(hero,grant){
 return hero==='Aldric'&&grant?.cardId==='H001-020'&&grant.byHero===hero;
}
function recklessAssaultReady(g,hero){
 const unit=body(g,hero);
 return party(g).includes(hero)&&num(unit?.hp)>1&&!g.campaign?.downtime&&
  !g.campaign?.campaignEnded&&S.wearWeapon(g,hero,'EQ016')&&!S.actionError(unit,{duringTurn:false});
}
function recklessAssaultDamage(g,hero,options){
 if(!recklessAssaultReady(g,hero))return 0;
 if(S.heatSinkReduction1061(g,hero,1,hero)===0){
  log(options,'Ember Charm — Heat Sink prevents the Reckless Assault damage.');
  return 0;
 }
 if(S.steadfastPrayerDamage1061(g,hero,1,{log:options.log})===0)return 0;
 const paid=S.heroDamage(g,hero,1,{log:options.log});
 if(paid!==1)return 0;
 log(options,`Reckless Assault — ${hero} suffers 1 damage and adds 2 Damage to the Attack.`);
 return 2;
}
function sunhammerWielder(g,attack){
 const hero=attack?.attackerId;
 return (attack?.attackerKind==null||attack.attackerKind==='hero')&&party(g).includes(hero)&&
  num(body(g,hero)?.hp)>0&&S.wearWeapon(g,hero,'EQ115');
}
function takeRadiantImpact(g,hero,enemy,attack,options){
 const round=Number(g.round);
 if(!Number.isSafeInteger(round)||round<1||body(g,hero)?.equipmentLoot33612?.['eq115:round']===round)return;
 const uses=state(g).receipts.radiantImpact1061??={};
 if(uses[hero]?.round===round)return;
 uses[hero]={round,eventId:attack.eventId??null};
 if(S.remove(enemy,'Guarded'))log(options,'Sunhammer — Radiant Impact removes Guarded from '+enemy.name+'.');
}
function executionerAxe(g,hero){
 return g?.phase==='Hero Phase'&&!g.campaign?.downtime&&num(body(g,hero)?.hp)>0&&
  !S.offBoard(body(g,hero))&&S.wearWeapon(g,hero,'EQ017');
}
function executionerHealthBonus(enemy){
 const health=Number(enemy?.hp),maximum=Number(enemy?.max??enemy?.maxHp??C.byId[enemyId(enemy)]?.hp);
 return health>0&&maximum>0&&Number.isFinite(health)&&Number.isFinite(maximum)&&4*health<=maximum?3:0;
}
function executionerBasicAttack(g,enemy,attack){
 const hero=attack.attackerId;
 return attack.attackerKind==='hero'&&attack.isAttack===true&&attack.weaponAttack===true&&
  !attack.equipmentRider1061&&!attack.grant&&attack.ranged!==true&&attack.equipmentCard1061==='BASIC'&&
  executionerAxe(g,hero)&&find(g,enemy,false)?.key===key(pos(g,hero));
}
function dragonLanceWeaponAttack(g,enemy,attack){
 const hero=attack.attackerId;
 return attack.attackerKind==='hero'&&attack.isAttack===true&&attack.weaponAttack===true&&
  attack.weaponId==='EQ033'&&!attack.equipmentRider1061&&attack.ranged!==true&&party(g).includes(hero)&&
  num(body(g,hero)?.hp)>0&&S.wearWeapon(g,hero,'EQ033')&&equipmentMeleeReachTarget(g,hero,find(g,enemy,false)?.key);
}
function dragonLanceBasicAttack(g,enemy,attack){
 return attack.equipmentCard1061==='BASIC'&&!attack.equipmentCardUid1061&&!attack.grant&&dragonLanceWeaponAttack(g,enemy,attack);
}
function takeCraneStanceAttack1061(g,hero){
 const active=g.roomAuthority3300?g.roomAuthority3300.turnHero:g.activeHero;
 if(hero==='Kael'&&g.phase==='Hero Phase'&&active===hero){
  const unit=body(g,hero);
  if(unit)delete unit.connectedAttackThisTurn;
 }
}
function damageEnemy(g,en,amount,attack={},options={}){
 const q=find(g,en);if(!q||num(en.hp)<=0)return {damage:0,defeated:false};
 const arcaneBallista=heroAttacks()?.usesArcaneBallista(g,attack.attackerId,attack);
 if(arcaneBallista&&heroAttacks().arcaneBallistaExhausted(g,attack.attackerId))
  return {damage:0,defeated:false,error:heroAttacks().arcaneBallistaError};
 if(arcaneBallista){
  heroAttacks().exhaustArcaneBallista(g,attack.attackerId);
  attack={...attack,damageType:'Force'};
 }
 if(!recordWargHunterAttack(g,attack,options.wargHunterAttackId??options.equipmentAttackId))
  return {damage:0,defeated:false,error:wargHunterSlowReload};
 if(attack.isAttack===true&&!attack.equipmentRider1061&&(attack.attackerKind==null||attack.attackerKind==='hero')){
  takeMilitiaSpearBrace(g,attack.attackerId,en);
  takeCraneStanceAttack1061(g,attack.attackerId);
 }
 const hero=attack.attackerId,target=C.byId[enemyId(en)];
 if(attack.isAttack===true&&!attack.equipmentRider1061&&attack.attackerKind==='hero'){
  if(g.equipped?.[hero]?.Armor==='EQ084')S.breakConcealment(body(g,hero));
  else removeShadowleatherHidden(g,hero);
 }
 const reactorAttack=hero==='Mira'&&attack.attackerKind==='hero'&&attack.isAttack===true&&!attack.equipmentRider1061&&
  attack.equipmentCard1061==='H010-008';
 const rowanCard=hero==='Rowan'&&attack.attackerKind==='hero'&&attack.isAttack===true&&!attack.equipmentRider1061?
  heroAttacks()?.paidRecurveBowCard1061(attack.equipmentCard1061):null;
 const hit=Math.max(reactorAttack?1:rowanCard?.minimum??0,num(amount)),reactorBonus=reactorAttack&&S.has(en,'Burning')?1:0;
 if(reactorBonus)log(options,`Overloaded Reactor: +1 damage after Armor against ${en.name}.`);
 const sunhammer=sunhammerWielder(g,attack);
 const consecratedBlow=sunhammer&&(attack.isAttack===true||hit>0)&&healingRules()?.consecrated(g,key(pos(g,hero)))?1:0;
 if(heroAttacks()?.fireHeavyCrossbow(g,hero,attack)===false)
  return {damage:0,defeated:false,error:heroAttacks().reloadError(g,hero)};
 if(options.guidingLightApplied1061&&takeGuidingLight(g,hero,en,attack))log(options,guidingLightMessage);
 const spiritMark=spiritMarkTarget(g,en,attack);
 if(spiritMark){
  spiritMark.used=true;
  if(options.spiritMarkApplied1061)log(options,spiritMarkMessage);
 }
 const malefic=maleficHexTarget(g,en,attack);
 if(malefic){
  malefic.used=true;
  if(options.spiritMarkApplied1061)log(options,`${malefic.bonus===3?'Greater Malefic Hex':'Malefic Hex'}: +${malefic.bonus} Attack.`);
 }
 recordEncounterPiercing(g,hero,encounterPiercingPlan(g,hero,en,attack),attack.eventId,attack.encounterPiercing1061?.ignored,options);
 const reckless=attack.recklessAssault1061===true&&attack.isAttack===true&&attack.attackerKind==='hero'&&
  !attack.equipmentRider1061?recklessAssaultDamage(g,hero,options):0;
 const q024Proof=enemyId(en)==='E050'&&q024BindSovereign(g,q);
 if(attack.isAttack===true&&!attack.equipmentRider1061&&!['enemy','environment'].includes(attack.attackerKind)){
  recordBannerAttack(g,hero);
  if(party(g).includes(hero)){
   S.takeIronDaggerQuickDraw(g,hero);
   if(encounterEffects()?.markShamanicTotemAttack?.(g))
    log(options,'Shamanic Totem: the party’s first Hero Attack this Round suffers −1 Attack.');
  }
 }
 const holyStrike=hit>0&&attack.isAttack===true&&attack.weaponAttack===true&&g.equipped?.[hero]?.Weapon==='EQ024'&&
  party(g).includes(hero)&&num(body(g,hero).hp)>0&&!S.has(body(g,hero),'Disarmed')&&
  healingRules()?.morningstarTarget(target||en);
 const twoHandedGrip=attack.isAttack===true&&attack.weaponAttack===true&&attack.ranged!==true&&
  !attack.equipmentRider1061&&defenderSwordGrip(g,hero)==='two-handed'&&q.key===key(pos(g,hero));
 if(twoHandedGrip)log(options,"Defender's Bastard Sword — Versatile Grip: +1 melee damage.");
 const reliquary=priestReliquaryDamage(g,hero,target,attack);
 if(reliquary)log(options,`PRIEST'S RELIQUARY: +1 damage after Armor against ${en.name}.`);
 const beast=printedBeast(en);
 const huntersEye=hit>0&&beast&&attack.isAttack===true&&!attack.equipmentRider1061&&
  (attack.attackerKind==null||attack.attackerKind==='hero')&&party(g).includes(hero)&&
  num(body(g,hero).hp)>0&&S.wearWeapon(g,hero,'EQ045');
 if(huntersEye)log(options,`Hunting Bow — Hunter’s Eye: adds 1 damage against ${en.name}.`);
 const beastTouched=hit>0&&beast&&!attack.equipmentRider1061&&attack.attackerKind!=='enemy'&&attack.attackerKind!=='environment'&&
  party(g).includes(hero)&&num(body(g,hero).hp)>0&&g.equipped?.[hero]?.Armor==='EQ085';
 const backstab=attack.isAttack===true&&attack.weaponAttack===true&&!attack.equipmentRider1061&&
  party(g).includes(hero)&&num(body(g,hero).hp)>0&&steelDaggerEquipped(g,hero)&&
  party(g).some(ally=>ally!==hero&&num(body(g,ally).hp)>0&&key(pos(g,ally))===q.key);
 if(backstab)log(options,`Steel Dagger — Backstab: +2 damage against ${en.name}.`);
 const etched=attack.etchedWeapon1061,gear=typeof module==='object'&&module.exports?
  require('./equipment-instances-1061.js'):globalThis.ascEquipmentInstances1061;
 const runicDamage=attack.isAttack===true&&!attack.equipmentRider1061&&etched&&
  gear?.equippedAt(g,hero,etched.slot)?.instanceId===etched.instanceId&&
  !S.has(body(g,hero),'Disarmed')?gear.weaponEtchingDamage(g,hero,etched.weaponId,etched.slot):0;
 const focusDamage=arcaneFocusDamage1061(g,attack,options.arcaneLensCard1061);
 if(focusDamage)log(options,'Arcane Lens — Arcane Focus: +1 Damage.');
 const shadowfangDamage=shadowfangFadeAway()?.strikeFromDarkness(g,en,attack)||0;
 if(shadowfangDamage)log(options,'Shadowfang — Strike from Darkness: +2 Damage.');
 const executioner=attack.executionerBasic1061&&executionerBasicAttack(g,en,attack)?executionerHealthBonus(en):0;
 if(executioner)log(options,"Executioner's Axe: +3 Damage against an Enemy at 25% Health or less.");
 const dragonLance=dragonLanceWeaponAttack(g,en,attack);
 const charge=dragonLance&&!options.skewerActivationToken&&S.equipmentLocationsMoved1061(g,hero)>=2?2:0;
 if(charge)log(options,'Dragon Lance — Charge: +2 Damage after moving through two Locations.');
 const dragonkiller=dragonkillerBasicAttack(g,en,attack);
 const slayer=dragonkiller&&(['Boss','Elite'].includes(target?.difficulty)||en.variant1074==='Elite')?3:0;
 if(slayer)log(options,'Dragonkiller Crossbow — Slayer Bolt: +3 Damage.');
 const incoming=hit+reactorBonus+reckless+(holyStrike?2:0)+Number(twoHandedGrip)+reliquary+Number(huntersEye)+(beastTouched?1:0)+(backstab?2:0)+runicDamage+consecratedBlow+shadowfangDamage+focusDamage+executioner+charge+slayer,ctx=context(g,en,{...options,attack:{...attack,amount:incoming}}),r=A.defense(ctx,{...attack,amount:incoming});applyPlan(g,en,r,options);
 if(g.campaign?.currentQuest==='Q024'){const id=enemyId(en),quest=questState(g);if(id==='E049')r.minimumHp=Math.max(num(r.minimumHp),13);if(id==='E050'&&num(quest.counters?.wardHp)>0)r.minimumHp=Math.max(num(r.minimumHp),15)}
 const finale=finalePhases[g.campaign?.currentQuest];
 const transformedLegacyDuplicate=finale?.replaceDuplicateOpening&&g.campaign.c34Quest?.flags?.transformed===true;
 if(finale?.opening===enemyId(en)&&!transformedLegacyDuplicate)r.minimumHp=Math.max(num(r.minimumHp),Math.min(num(en.hp),finale.openingThreshold));
 const q060Stage=q060BossStage(g,en);
 if(q060Stage)r.minimumHp=Math.max(num(r.minimumHp),q060BossHealthFloor(g,en));
 const q072Stage=q072Boss(g,en);
 if(q072Stage?.stage==='E124')r.minimumHp=Math.max(num(r.minimumHp),Math.min(num(en.hp),18));
 if(q072Stage?.stage==='E125'&&q072WardHealth(g).some(hp=>hp>0))r.minimumHp=Math.max(num(r.minimumHp),Math.min(num(en.hp),24));
 const goblinKing=q012GoblinKing(g,en);
 if(goblinKing?.remaining>=2)r.minimumHp=num(en.hp);
 const reduction=options.ignoreDamageReduction===true?0:num(r.damageReduction);
 const adjusted=r.damageOverride!=null?num(r.damageOverride):Math.max(0,incoming-reduction),before=num(en.hp);
 const ceiling=Math.max(0,before-num(r.minimumHp)),ordinary=Math.min(adjusted,ceiling),
  damageOptions={...attack,enemyRules1074:true,ignoreMagicalBarriers1061:arcaneBallista===true};
 const Maul=options.maulAttack&&attack.isAttack===true&&attack.weaponAttack===true&&
  (typeof module==='object'&&module.exports?require('./maul-of-the-mountain-1061.js'):globalThis.ascMaulOfTheMountain1061);
 const cleaver=attack.isAttack===true&&attack.attackerKind==='hero'&&!attack.equipmentRider1061&&
  target?.type==='Goblin'&&party(g).includes(hero)&&num(body(g,hero)?.hp)>0&&S.wearWeapon(g,hero,'EQ112');
 const kindled=kindledFocusCast(g,attack);
 const preview=(Maul||cleaver||kindled)&&ordinary>0?clone(en):null;
 const baseDamage=preview?originalDamage(preview,ordinary,{enemyRules1074:true,damageType:attack.damageType}):0;
 const maul=Maul&&preview?.hp>0?Maul.assess(g,hero,en,{weaponId:Maul.id,damage:baseDamage,attackId:attack.eventId,rider:attack.equipmentRider1061}):null;
 const cleaverBonus=cleaver&&baseDamage>0?1:0;
 const kindledBonus=kindled&&baseDamage>0?1:0;
 if(kindledBonus&&!kindledFocusReceipt(g,hero))
  (state(g).receipts.kindledFocus1061??={})[hero]={...kindled,round:Number(g.round)};
 const actual=originalDamage(en,Math.min(ceiling,ordinary+(maul?.bonus||0)+cleaverBonus+kindledBonus),damageOptions);
 let forgefire=0;
 if(attack.isAttack===true&&!attack.equipmentRider1061&&(attack.attackerKind==null||attack.attackerKind==='hero')&&
    party(g).includes(hero)&&num(body(g,hero)?.hp)>0&&S.wearWeapon(g,hero,'EQ028')&&
    num(en.hp)>num(r.minimumHp)&&r.damageOverride!==0){
  const fire={...attack,isAttack:false,equipmentRider1061:true,damageType:'Fire',amount:1};
  const protection=A.defense(context(g,en,{...options,attack:fire}),fire);
  if(protection.damageOverride!==0){
   forgefire=originalDamage(en,1,{...damageOptions,isAttack:false,equipmentRider1061:true,damageType:'Fire'});
   if(forgefire)log(options,`Relic of the First Forge — Forgefire: ${en.name} suffers ${forgefire} Fire damage.`);
  }
 }
 if(kindledBonus&&actual>baseDamage)log(options,`Ember Wand — Kindled Focus: ${en.name} suffers 1 additional damage.`);
 if(maul?.bonus&&actual>baseDamage)log(options,`Maul of the Mountain — Heavy Impact: ${en.name} suffers 1 additional damage.`);
 if(cleaverBonus&&actual>baseDamage)log(options,`Goblin Cleaver: ${en.name} suffers 1 additional damage.`);
 const damage=Math.max(0,before-num(en.hp));
 if(dragonkiller)recordCripplingShot(g,hero,en,damage,options);
 recordGuidingLight(g,hero,en,damage,attack);
 if(sunhammer&&damage>0)takeRadiantImpact(g,hero,en,attack,options);
 const concussive=concussiveStrike(g,q,damage,attack,options),sundering=sunderingBlow(g,q,damage,attack,options);
 const bleeding=deepWounds(g,en,damage,attack,options);
 run(g,en,'receivedDamage',[{...attack,amount:incoming,afterDamage:damage}],options);
 darkHex(g,hero,q,damage,attack,options);
 const curseHex=wandCurseHex(g,q,damage,attack,options);
 if(attack.isAttack&&party(g).includes(attack.attackerId))(en.enemyState1074??={}).lastAttackerId=attack.attackerId;
 if(forgefire||actual>0&&/fire/i.test(String(attack.damageType||'')))(en.enemyState1074??={}).fireSinceActivation=true;
 if(finale)finaleAfterDamage(g,en,q,finale,options);
 if(q060Stage)q060BossAfterDamage(g,q,q060Stage,before,options);
 if(q072Stage)q072BossAfterDamage(g,q,q072Stage,before,options);
 if(goblinKing&&before>0&&en.hp===0&&!g.q012GoblinKingDefeat1061){
  g.q012GoblinKingDefeat1061={uid:String(en.roomEnemyId3301||q.uid),tileKey:goblinKing.tileKey,round:Number(g.round||1)};
 }
 if(before>0&&en.hp===0&&enemyId(en)==='E036'&&g.campaign?.currentQuest==='Q013'){
  const source=typeof module==='object'&&module.exports?
   require('./party-resource-sources-v1058.js'):globalThis.ascPartyResourceSources1058;
  source?.recordCaravanAmbushDefeat(g,en,before);
 }
 if(before>0&&en.hp===0&&['E081','E083'].includes(enemyId(en))){
  const source=typeof module==='object'&&module.exports?
   require('./party-resource-sources-v1058.js'):globalThis.ascPartyResourceSources1058;
  source?.recordBoundSpiritDefeat(g,en,before);
 }
 if(before>0&&en.hp===0&&enemyId(en)==='E110'){
  const source=typeof module==='object'&&module.exports?
   require('./party-resource-sources-v1058.js'):globalThis.ascPartyResourceSources1058;
  source?.recordMirageCityDefeat?.(g,en,before);
 }
 if(before>0&&en.hp===0&&q024Proof)q024RecordSovereign(g,q024Proof);
 if(before>0&&en.hp===0&&enemyId(en)==='E010'){
  q004Journal()?.recordChiefDefeat(g,en,{hpBefore:before});
  q005Rules()?.recordWarChiefDefeat(g,en,en.roomEnemyId3301||q.uid);
 }
 if(before>0&&en.hp===0&&options.suppressQ004Journal!==true)q004Journal()?.award(g,en,en.roomEnemyId3301||q.uid,hero,
  {beforeHp:before,log:message=>log(options,message)});
 if(before>0&&en.hp===0&&enemyId(en)==='E100'&&!en.summoned1074)q054RecordBossDefeat(g,q);
 if(before>0&&en.hp===0&&q039IsMatron(g,en))q039Quest(g).flags.q039MatronDefeat={uid:q.uid,round:g.round};
 if(before>0&&en.hp===0&&q045Treant(g,en))state(g).q045TreantDefeat={uid:q.uid,round:g.round};
 if(before>0&&en.hp===0){
  const award=bossRewardSpec(g);
  if(isRewardBoss(award,en))state(g)[award.defeat]={uid:q.uid,round:g.round};
 }
 if(before>0&&en.hp===0&&enemyId(en)==='E006'){
  const orders=typeof module==='object'&&module.exports?require('./captains-orders-1061.js'):globalThis.ascCaptainsOrders1061;
  orders?.recordDefeat(g,en,{hpBefore:before,actor:hero,eventId:attack.eventId});
 }
 if(before>0&&en.hp===0){
  recordCraftingDefeat(g,en);q055RecordGuardDefeat(g,en);q059RecordDefeat(g,en);owlbearHunt()?.recordDefeat(g,en,hero);
  if(!g.roomAuthority3300||typeof module==='object'&&module.exports)
   awardQ011ShamanCore(g,en,hero,{beforeHp:before,log:options.log});
  if(attack.attackerKind==='hero'||attack.attackerKind==null)trophyHunter(g,hero,en,options);
  const hit={enemyId:en.roomEnemyId3301||q.uid,hpBefore:before,hpAfter:0};
  if(g.preparedAmbush1061){
   const ambush=typeof module==='object'&&module.exports?require('./search-prepared-ambush-1061.js'):globalThis.ascSearchPreparedAmbush1061;
   ambush?.recordDefeats(g,[hit]);
  }
  if(g.searchTravelGold1061){
   const searchGold=typeof module==='object'&&module.exports?require('./search-travel-gold-1061.js'):globalThis.ascSearchTravelGold1061;
   searchGold?.recordDefeats(g,[hit]);
  }
  if(g.beastEncounterRewards1061||g.printedHazardCombat1070)encounterEffects()?.recordEncounterDefeats(g,[hit],{confirmedRoadblock:true});
  if(g.scoutPatrol1061){
   const scout=typeof module==='object'&&module.exports?require('./scout-patrol-1061.js'):globalThis.ascScoutPatrol1061;
   scout?.recordDefeats(g,[hit]);
  }
  if(g.pendingMerchant320?.sourceCard==='EN011'){
   const merchant=typeof module==='object'&&module.exports?require('./merchant-terrain-rules-33627.js'):globalThis.ascMerchantTerrainRules33627;
   merchant?.recordGuardDefeats(g,[hit]);
  }
 }
 if(before>0&&en.hp===0&&q057IsBoss(g,en))q057RecordBossDefeat(g,q);
 if(g.campaign?.currentQuest==='Q024'&&num(en.hp)>0){const id=enemyId(en),quest=questState(g);quest.flags??={};if(id==='E049'&&(num(en.hp)<=13||num(quest.counters?.haleStrain)>=3)){const followsHale=!en.summoned1074&&!en.encounterToken;q.t.enemies=q.t.enemies.filter(e=>e!==en);apply(g,{type:'spawn',enemyId:'E050',key:q.key,count:1,sourceId:'Q024',sourceUid:q.uid,ability:'Q024.SovereignStage'},options);if(party(g).length>=4)apply(g,{type:'spawn',enemyId:'E045',key:q.key,count:1,sourceId:'Q024',sourceUid:q.uid,ability:'Q024.SovereignStage'},options);q024BindSovereign(g,null,{followsHale});log(options,'Q024: Hale transforms into the Veiled Sovereign after the current damage effect.')}if(id==='E050'&&num(en.hp)<=15&&!quest.flags.sovereignSurge){quest.flags.sovereignSurge=true;apply(g,{type:'immediateActivation',sourceId:'Q024',sourceUid:q.uid,targetUid:q.uid,ability:'Q024.SovereignSurge',round:g.round},options)}}
 let shadowleather=false;
 if(num(en.hp)<=0&&!en.enemyState1074?.defeatProcessed){
  (en.enemyState1074??={}).defeatProcessed=true;
  if(attack.attackerKind!=='enemy')S.armCleavingEdge(g,hero,options.equipmentAttackId);
  if(attack.attackerKind!=='enemy'&&nightglassFade(g,hero,q.t,en,{...options,isAttack:attack.isAttack===true}))log(options,"Nightglass Daggers — Fade: gains Hidden.");
  shadowleather=before>0&&attack.attackerKind==='hero'&&shadowleatherFade(g,hero,en,options);
  if(shadowleather)log(options,`Shadowleather Coat — Fade Away: ${hero} gains Hidden.`);
  const rotCloudDefeat=before>0&&enemyId(en)==='E069'&&attack.isAttack===true&&attack.attackerKind==='hero'&&party(g).includes(hero)&&attack.eventId?
   {en,key:q.key,attacker:hero,eventId:attack.eventId}:null;
  run(g,en,'enemyDefeat',[hero?normalHero(g,hero,options):null],rotCloudDefeat?{...options,rotCloudDefeat}:options);
  reconcileTethers(g);
  if(before>0&&options.recordQuickStrike!==false&&attack.attackerKind!=='enemy')quickStrikeRules()?.arm(g,hero,en.roomEnemyId3301||q.uid);
  if(before>0&&hero==='Garruk'&&options.recordRecklessMomentum!==false&&attack.attackerKind==='hero')
   momentumRules()?.noteDefeat(g,hero,en.roomEnemyId3301||q.uid,{isAttack:attack.isAttack===true});
 }
 const consecrated=damage>0&&attack.isAttack&&hero==='Elara'&&options.consecrationCard33627&&
  healingRules()?.createConsecratedGround(g,hero,key(pos(g,hero)),options.consecrationCard33627,options);
 const flamingLongsword=flamingLongswordFollowThrough(g,q,hero,damage,attack,options);
 vampiricLongswordFollowThrough(g,en,hero,damage,attack,options);
 if(options.mordrenLifeDrain1061===true&&hero==='Mordren'&&attack.equipmentCard1061==='H014-008'&&
    attack.isAttack===true&&attack.attackerKind==='hero'&&!attack.equipmentRider1061&&actual>0){
  const healed=healingRules()?.heal(g,hero,1,options,hero)||0;
  if(healed)log(options,`Life Drain: Mordren recovers ${healed} Health.`);
 }
 const ember=attack.isAttack===true&&!attack.equipmentRider1061&&!['enemy','environment'].includes(attack.attackerKind)&&
  options.dragonfireAttack!==false?resolveDragonfire(g,en,hero,damage,attack.eventId,options):null;
 if(dragonLance&&options.recordSkewer1061!==false&&before>0&&num(en.hp)<=0){
  const skewer=typeof module==='object'&&module.exports?require('./dragon-lance-skewer-1061.js'):globalThis.ascDragonLanceSkewer1061;
  skewer?.offer(g,attack,{actual,defeated:true},{attackId:options.equipmentAttackId||attack.eventId,
   enemyId:en.roomEnemyId3301||q.uid,hpBefore:before,activationToken:options.skewerActivationToken});
 }
 const crash=before>0&&num(en.hp)<=0?thunderCrash(g,q,hero,attack,options):null;
 if(options.recordFadeAway1061!==false&&attack.isAttack===true&&attack.attackerKind==='hero'&&!attack.equipmentRider1061)
  shadowfangFadeAway()?.arm(g,hero,{eventId:attack.eventId,damage});
 if(maul?.id&&num(en.hp)>0&&actual>0&&options.recordMaul!==false&&find(g,en,false))Maul.record(g,maul);
 // System 004 resolves a legal Attack as a hit even when damage is completely prevented.
 const stormBowStatic=stormBowStaticCharge1061(g,en,options.stormBowStaticAttack1061??attack,options);
 return {damage:damage+num(flamingLongsword.blazingDamage)+(ember?.damage||0),defeated:num(en.hp)<=0,incoming,adjusted,actual,state:clone(en.enemyState1074),
  ...(shadowleather?{shadowleatherFade:true}:{}),
  ...(curseHex?{curseHex}:{}),...(ember?{dragonfire:{damage:ember.damage}}:{}),
  ...(bleeding===undefined?{}:{deepWounds:bleeding}),
  ...(consecrated?{consecrated:true}:{}),...(concussive?{concussiveStrike:concussive}:{}),...(sundering?{sunderingBlow:sundering}:{}),
  ...(crash?{thunderCrash:crash}:{}),...(stormBowStatic?{stormBowStaticCharge1061:stormBowStatic}:{}),
  ...(Object.keys(flamingLongsword).length?{primaryDamage:damage,flamingLongsword}:{})};
}
const entryTokenCount1061=(location,field)=>{
 const count=Number(location?.[field]||0);
 return Number.isSafeInteger(count)&&count>0?count:0;
};
function mechanicalTrapCount1061(location){
 const count=Number(location?.miraTrap?.quantity??location?.miraTrap??0);
 return Number.isSafeInteger(count)&&count>0?count:0;
}
function caltropsDamage1061(g,en,location,count,options){
 location.caltrops=count-1;
 const hpBefore=Number(en.hp);
 const result=damageEnemy(g,en,1,{isAttack:false,attackerKind:'environment',damageType:'Physical'},options);
 log(options,`CALTROPS: ${en.name} suffers ${result.damage} damage and ends movement entering ${location.name}.`);
 return {...result,hpBefore,hpAfter:Number(en.hp)};
}
function caltropsEntry(g,en,options={}){
 const location=find(g,en,false)?.t,count=entryTokenCount1061(location,'caltrops');
 return count?caltropsDamage1061(g,en,location,count,options):null;
}
function applyRooted1061(g,en,source,options={}){return applyTimedEnemyStatus1061(g,en,'Rooted',source,options)}
function applyTimedEnemyStatus1061(g,en,status,source,options={}){
 const rolls={};
 const roll=kind=>{
  const supplied=options.trapRolls?.[kind];
  return rolls[kind]=Number.isSafeInteger(supplied)&&supplied>=1&&supplied<=6?supplied:1+Math.floor((options.random||Math.random)()*6);
 };
 let ctx=context(g,en,{...options,randomRoll:null,statusHarmful:true});
 let permit=A.statusApplication(ctx,ctx.enemy,status);
 if(permit.needsRoll){ctx=context(g,en,{...options,randomRoll:roll('zeal'),statusHarmful:true});permit=A.statusApplication(ctx,ctx.enemy,status)}
 applyPlan(g,en,permit,options);
 if(!permit.allowed)return {status,applied:false,rolls};
 const protection=S.application(en,status,{random:()=> (roll('sanctified')-1)/6});
 if(!protection.allowed)return {status,applied:false,rolls,...(protection.consumed?{protectionConsumed:protection.consumed}:{})};
 const existing=S.has(en,status),prior=en.statusDurations33628?.[status];
 const legacy=status==='Rooted'&&en.rootedUntilActivation33627;
 const wasPresent=existing&&(!legacy||prior?.source||prior?.sources?.length);
 if(!existing)(en.conditions??=[]).push(status);
 if(legacy)delete en.rootedUntilActivation33627;
 const activation=en.statusActivation33627,token=activation?.start!==activation?.end?activation?.start||'':'';
 const duration=options.duration||(options.nextActivation?'Until the end of its next activation.':'Until the end of its activation.');
 S.recordTemporaryApplication(en,status,{source,sourceHero:options.sourceHero,wasPresent,round:g.round,token,duration});
 return {status,applied:true,rolls};
}
function arrowStormMark1061(g,en,options={}){
 if(!(Number(en?.hp)>0))return false;
 const wasMarked=S.has(en,'Marked');
 const result=applyTimedEnemyStatus1061(g,en,'Marked','H005-020',{...options,duration:'Until the end of the round.'});
 if(!result.applied)return false;
 if(!wasMarked)delete en.markedUntilRound;
 log(options,`Arrow Storm: ${en.name} becomes Marked until the end of the round.`);
 return true;
}
function mechanicalTrapEntry1061(g,en,location,count,options){
 const triggers=[];
 while(count>0&&Number(en.hp)>0&&find(g,en,false)){
  location.miraTrap=--count;
  const hpBefore=Number(en.hp);
  const hit=damageEnemy(g,en,2,{isAttack:false,attackerKind:'environment',source:'H010-010'},options);
  const rooted=Number(en.hp)>0&&find(g,en,false)?applyRooted1061(g,en,'H010-010',{
   ...options,trapRolls:options.mechanicalTrapRolls?.[triggers.length],duration:'Until removed.',
  }):null;
  triggers.push({hpBefore,hpAfter:Number(en.hp),damage:hit.damage,rooted});
  log(options,`Mechanical Trap: ${en.name} suffers ${hit.damage} damage entering ${location.name}.`);
  if(rooted?.applied)log(options,`Mechanical Trap: ${en.name} gains Rooted.`);
 }
 return triggers;
}
const worldrootRootSource='Worldroot Awakening';
function entryLoot1061(g,en,options={}){
 const location=find(g,en,false)?.t,caltropsCount=entryTokenCount1061(location,'caltrops'),trapCount=entryTokenCount1061(location,'traps');
 const miraTrapCount=mechanicalTrapCount1061(location);
 const worldrootActive=location?.worldroot3362===true&&!g.campaign?.downtime&&!g.campaign?.campaignEnded;
 if(!caltropsCount&&!trapCount&&!worldrootActive&&!miraTrapCount)return null;
 const mechanicalTrap=mechanicalTrapEntry1061(g,en,location,miraTrapCount,options);
 if(trapCount)location.traps=trapCount-1;
 const caltrops=caltropsCount&&Number(en.hp)>0?caltropsDamage1061(g,en,location,caltropsCount,options):null;
 const defeated=Number(en.hp)<=0;
 let trap=null;
 if(trapCount){
  trap=defeated||!find(g,en,false)?{status:'Rooted',applied:false,rolls:{}}:applyRooted1061(g,en,'LT022',options);
  log(options,trap.applied?`HUNTING TRAP: ${en.name} gains Rooted until the end of its activation entering ${location.name}.`:`HUNTING TRAP: the token at ${location.name} is spent.`);
 }
 const worldroot=worldrootActive&&!defeated&&find(g,en,false)?
  applyRooted1061(g,en,worldrootRootSource,{...options,trapRolls:options.worldrootRolls,nextActivation:false}):null;
 if(worldroot?.applied)log(options,`Worldroot Awakening: ${en.name} gains Rooted until the end of its activation entering ${location.name||location.id}.`);
 return {caltrops,trap,...(worldroot?{worldroot}:{}),...(mechanicalTrap.length?{mechanicalTrap}:{}),defeated,
  stopMovement:!!(caltrops||trap?.applied||worldroot?.applied||mechanicalTrap.some(entry=>entry.rooted?.applied))};
}
function recover(g,h,amount,options={}){let n=Math.max(0,num(amount)+buffs(g,h,'recovery'));for(const q of all(g)){const ctx=context(g,q.en,options),r=A.heroRecovery(ctx,normalHero(g,h,options),n);applyPlan(g,q.en,r,options);n=num(r.amount,n)}return Math.max(0,n)}
function objectiveArmor(g,obj,options={}){let n=0;for(const q of all(g)){const r=A.objectiveDamage(context(g,q.en,{...options,preview:true}),{...obj,amount:0});n=Math.max(n,num(r.armorBonus))}return n}
function objectiveAfterDamage(g,obj,amount,attackerId,options={}){if(num(amount)<=0)return;for(const q of all(g))run(g,q.en,'objectiveAfterDamage',[{...obj,amount,attackerId}],{...options,attackerKind:options.attackerKind||'hero',attack:{attackerId}})}
function objectiveDamage(g,obj,amount,attackerId,options={}){let n=Math.max(0,num(amount)-(options.attack?.isAttack?objectiveArmor(g,obj,options):0));for(const q of all(g).filter(q=>options.attackerKind!=='enemy'||q.uid===options.attackerUid||q.uid===attackerId)){const ctx=context(g,q.en,{...options,attackerKind:options.attackerKind||'hero',attack:{attackerId}}),r=A.objectiveDamage(ctx,{...obj,amount:n,attackerId});applyPlan(g,q.en,r,options);n=num(r.amount,n)}if(attackerId){state(g).objectiveInteractions??={};state(g).objectiveInteractions[attackerId]={round:g.round,key:obj.key,id:obj.id,kind:obj.kind,damage:n}}return Math.max(0,n)}

const q052Sites={'L169#0':'L169','L169#1':'L169','L179#0':'L179'};
function q052Quest(g){const c=g?.campaign;return c?.currentQuest==='Q052'&&c.c56Quest?.id==='Q052'?c.c56Quest:null}
function q052Active(g){
 const q=q052Quest(g),c=g?.campaign;
 return !!q&&!q.resolved&&!c.downtime&&!c.campaignEnded&&(c.questStatus?.Q052||'Available')==='Available';
}
function revealedLocationKey(g,id){
 return Object.entries(g.tiles||{}).find(([,tile])=>tile.id===id&&tile.revealed!==false&&!tile.unrevealed&&!tile.faceDown)?.[0];
}
function q052Sections(g){
 const quest=q052Quest(g);
 if(!quest)return [];
 return Object.entries(q052Sites).flatMap(([id,loc])=>{
  const section=quest.objectives?.[id],key=revealedLocationKey(g,loc);
  if(!key||section?.loc!==loc||section.max!==3||!Number.isInteger(section.hp)||section.hp<0||section.hp>3)return [];
  return [{id,key,loc,kind:'Breakwater Section',hp:section.hp,max:section.max}];
 });
}
function q052RevealSection(g){
 const quest=q052Quest(g);
 if(!q052Active(g)||party(g).length<2||!revealedLocationKey(g,'L179')||quest.objectives?.['L179#0'])return false;
 (quest.objectives??={})['L179#0']={loc:'L179',hp:3,max:3,kind:'Breakwater Section',label:'Breakwater Section'};
 return true;
}
function q052RepairEligibility(g,hero,args={},options={}){
 const fail=reason=>({ok:false,reason}),unit=body(g,hero);
 if(!q052Active(g)||g.phase!=='Hero Phase'||!party(g).includes(hero)||num(unit?.hp)<=0||
    (options.turnHero??g.activeHero)!==hero||g.passedHeroes32521?.[hero])return fail('Repair a Breakwater Section during your active living Hero turn in Q052.');
 const actionError=S.actionError(unit);if(actionError)return fail(actionError);
 const here=key(pos(g,hero));
 if(!here||args.tileKey!==here)return fail('Your Hero must be at the Section to repair it.');
 const section=q052Sections(g).find(row=>row.id===args.sectionId&&row.key===here);
 if(!section)return fail('Choose a revealed Breakwater Section in your Location.');
 if(section.hp>=section.max)return fail('That Breakwater Section is already at full Health.');
 if(num(unit.actions)-num(unit.attackOnlyActions)<1)return fail('Repairing a Breakwater Section needs 1 general Action.');
 return {ok:true,sectionId:section.id,tileKey:section.key,beforeHp:section.hp,afterHp:section.hp+1};
}
function resolveQ052Repair(g,hero,args={},options={}){
 const eligibility=q052RepairEligibility(g,hero,args,options);
 if(!eligibility.ok)return {error:eligibility.reason};
 const {sectionId,beforeHp,afterHp}=eligibility;
 body(g,hero).actions--;
 q052Quest(g).objectives[sectionId].hp=afterHp;
 log(options,hero+' spends 1 Action to repair Breakwater Section '+sectionId+' to '+afterHp+'/3 Health.');
 return {cost:1,sectionId,beforeHp,afterHp,patchChanged:true};
}
const q052EnemyPhase=g=>g?.phase==='Enemy Phase'||g?.phase==='World Phase';
function q052SectionTarget(g,en,options={}){
 if(!q052Active(g)||!q052EnemyPhase(g)||!find(g,en,false))return null;
 Support.reconcile(g);
 return B.q052SectionTarget(context(g,en,options),q052Sections(g));
}
function q052AttackSection(g,en,options={}){
 if(S.actionError(en))return null;
 const target=q052SectionTarget(g,en,options);
 if(!target)return null;
 const ctx=context(g,en,options),from=ctx.enemy.key,distance=B.distance(ctx,from,target.key);
 if(ctx.blockers.some(blocker=>blocker.key===from)||distance>B.attackRange(ctx,ctx.enemy,from,target.key,distance))return null;
 const progress=(state(g).q052??={}),phase=phaseToken(g),sourceUid=uid(g,en);
 if(progress.attacks?.phase!==phase)progress.attacks={phase,byEnemy:{}};
 const stamp=en.enemyState1074?.activationToken||phase;
 if(progress.attacks.byEnemy[sourceUid]===stamp)return {duplicate:true,sectionId:target.id};
 progress.attacks.byEnemy[sourceUid]=stamp;

 let damage=1;
 for(const guard of all(g).filter(unit=>unit.key===target.key&&enemyId(unit.en)==='E095')){
  const result=A.objectiveDamage(context(g,guard.en,{...options,attackerKind:'enemy'}),{...target,amount:damage});
  applyPlan(g,guard.en,result,options);
  damage=result.amount;
 }
 const section=q052Quest(g).objectives[target.id],beforeHp=section.hp;
 section.hp=Math.max(0,beforeHp-damage);
 S.breakConcealment(en);
 log(options,en.name+' attacks Breakwater Section '+target.id+' for '+(beforeHp-section.hp)+' damage ('+section.hp+'/3 Health).');
 return {sectionId:target.id,beforeHp,afterHp:section.hp,damage:beforeHp-section.hp};
}
function q052PhaseOutcome(g){
 return g?.enemyRules1074?.scope===scope(g)?clone(g.enemyRules1074.q052?.phase)||null:null;
}
function q052EndEnemyPhase(g,options={}){
 if(!q052Active(g)||!q052EnemyPhase(g))return {advanced:false};
 const store=state(g),round=Number(g.round);
 if(store.receipts.phaseEnd!==phaseToken(g)||!Number.isInteger(round)||round<1)return {advanced:false};
 const progress=(store.q052??={});
 if(progress.phase?.round>=round)return {advanced:false,outcome:progress.phase.outcome,receipt:clone(progress.phase)};
 q052RevealSection(g);
 const sections=q052Sections(g),zero=sections.filter(section=>section.hp===0),alive=sections.length-zero.length;
 const campaign=g.campaign,quest=q052Quest(g),counters=(quest.counters??={});
 if(!progress.floodedSections){
  progress.floodedSections={};
  for(const [oldId,recorded] of Object.entries(quest.flags?.destroyedSections||{})){
   const id=oldId==='L179#2'?'L179#0':oldId;
   if(recorded===true&&Object.hasOwn(q052Sites,id))progress.floodedSections[id]=true;
  }
 }
 for(const ruined of zero){
  if(progress.floodedSections[ruined.id])continue;
  progress.floodedSections[ruined.id]=true;
  const delta=options.modifyTrackDelta?.(1)??1;
  campaign.c5Doomtide=Math.max(0,Math.min(8,num(campaign.c5Doomtide,2)+delta));
  const connected=edges(g,ruined.key).find(edge=>!edge.blocked&&!edge.fractured&&g.tiles[edge.key]?.revealed!==false&&!g.tiles[edge.key]?.unrevealed&&!g.tiles[edge.key]?.faceDown);
  const key=connected?.key||ruined.key,sourceUid='Q052:'+ruined.id;
  apply(g,{id:'q052-flood-'+round+'-'+ruined.id,type:'piece',kind:'Flood',key,sourceId:'Q052',sourceUid,ability:'Q052.BreakwaterFlood'},options);
  log(options,'Breakwater Section '+ruined.id+' is at 0 Health. Doomtide is '+campaign.c5Doomtide+'/8 and '+(g.tiles[key].name||g.tiles[key].id)+' floods.');
 }
 const outcome=zero.length>=2||party(g).every(hero=>num(body(g,hero)?.hp)<=0)||round>=6&&alive<2?'Failed':round>=6?'Completed':null;
 if(!outcome&&round===2&&num(counters.hold)<3&&!progress.round3Wave){
  const key=revealedLocationKey(g,'L169'),count=party(g).length;
  const spawned=key&&count>=3?(count>=4?['E090','E093']:['E090']):[];
  progress.round3Wave={round:3,spawned};
  for(const enemyId of spawned)apply(g,{type:'spawn',enemyId,key,count:1,sourceId:'Q052',sourceUid:'Q052:Round3',ability:'Q052.Round3Wave'},options);
  if(spawned.length)log(options,'Q052: Round 3 reinforcements arrive at the Breakwater.');
 }
 counters.hold=round;
 const sectionHealth=Object.fromEntries(sections.map(section=>[section.id,section.hp]));
 const receipt=progress.phase={round,hold:round,alive,destroyed:zero.length,outcome,sectionHealth};
 return {advanced:true,outcome,hold:round,sectionCount:sections.length,alive,destroyed:zero.length,receipt:clone(receipt)};
}

const q053Sites={'L181#0':'L181','L181#1':'L181','L182#0':'L182'};
function q053Quest(g){
 const c=g?.campaign;
 return c?.currentQuest==='Q053'&&c.activeEvent==='WE018'&&c.c56Quest?.id==='Q053'?c.c56Quest:null;
}
function q053Active(g,{settled=false}={}){
 const q=q053Quest(g),c=g?.campaign;
 return !!q&&(!q.resolved||settled)&&!c.downtime&&!c.campaignEnded&&(c.questStatus?.Q053??'Available')==='Available';
}
function q053Anchors(g){
 const objectives=q053Quest(g)?.objectives||{};
 const ids=party(g).length===1?['L181#0',Object.hasOwn(objectives,'L181#1')?'L181#1':'L182#0']:Object.keys(q053Sites);
 return ids.every(id=>{
  const anchor=objectives[id];
  return anchor?.loc===q053Sites[id]&&anchor.max===1&&(anchor.hp===0||anchor.hp===1);
 })?ids:null;
}
function q053Victory(g,options){
 if(!q053Active(g,options)||!party(g).some(hero=>num(body(g,hero)?.hp)>0))return false;
 const anchors=q053Anchors(g),objectives=q053Quest(g).objectives;
 return !!anchors&&anchors.every(id=>objectives[id].hp===0&&revealedLocationKey(g,objectives[id].loc)!=null);
}
function q053AnchorEligibility(g,hero,{tileKey,anchorId}={},options={}){
 const fail=reason=>({ok:false,reason}),unit=body(g,hero);
 if(!q053Active(g)||g.phase!=='Hero Phase'||!party(g).includes(hero)||num(unit?.hp)<=0||
    (options.turnHero??g.activeHero)!==hero||g.passedHeroes32521?.[hero])return fail('Resolve a Memory Anchor during your active living Hero turn in Q053.');
 const error=S.actionError(unit);if(error)return fail(error);
 const anchor=q053Quest(g).objectives?.[anchorId],here=key(pos(g,hero));
 if(!here||tileKey!==here||!q053Anchors(g)?.includes(anchorId)||revealedLocationKey(g,anchor.loc)!==here)
  return fail('Choose a revealed Memory Anchor in your current Location.');
 if(anchor.hp===0)return fail('That Memory Anchor has already been resolved.');
 if((g.tiles[here].enemies||[]).some(enemy=>num(enemy.hp)>0))return fail('Clear this Location of Enemies before resolving its Memory Anchor.');
 if(num(unit.actions)-num(unit.attackOnlyActions)<1)return fail('Resolving a Memory Anchor needs 1 general Action.');
 return {ok:true,tileKey:here,anchorId};
}
function resolveQ053Anchor(g,hero,args={},options={}){
 const eligible=q053AnchorEligibility(g,hero,args,options);if(!eligible.ok)return {error:eligible.reason};
 const quest=q053Quest(g),unit=body(g,hero),anchorId=eligible.anchorId;
 unit.actions--;quest.objectives[anchorId].hp=0;
 const ordinal=q053Anchors(g).filter(id=>quest.objectives[id].hp===0).length;
 let drawn=0,pacified=null;
 log(options,hero+' spends 1 Action to resolve a Memory Anchor.');
 if(ordinal===1)drawn=healingRules()?.draw(g,hero,1,options)||0;
 if(ordinal===2){
  const ghost=all(g).find(({en})=>enemyId(en)==='E094');
  if(ghost){
   ghost.t.enemies=ghost.t.enemies.filter(enemy=>enemy!==ghost.en);
   pacified=ghost.en.roomEnemyId3301||ghost.uid;
   log(options,'Q053: one Ghost Sailor is pacified.');
  }
  log(options,'Q053: the Ghost Fleet Pennant appears. Resolve every placed Memory Anchor to recover it.');
 }
 return {cost:1,anchorId,ordinal,drawn,pacified,completed:q053Victory(g),patchChanged:true,enemyChanged1074:!!pacified};
}
function q053ValidatePhase(before,after){
 if(!q053Active(before)||scope(before)!==scope(after))return null;
 const prior=q053Quest(before),next=q053Quest(after);
 return next&&JSON.stringify(prior.objectives)===JSON.stringify(next.objectives)?
  null:'Q053 Memory Anchors must be resolved by the paid Hero Action.';
}

const covenantObjectives={
 Q065:{event:'WE022',label:'Echo Shrine',size:1,solo:2,sites:['L220#0','L220#1','L220#2'],clear:true},
 Q068:{event:'WE023',label:'Dawn Prism',size:1,solo:2,sites:['L204#0','L221#0','L226#0'],clear:true},
 Q069:{event:'WE023',label:'Eclipse Anchor',size:2,solo:3,sites:['L227#0','L227#1','L229#0','L229#1']},
};
function covenantQuest(g){
 const c=g?.campaign,definition=covenantObjectives[c?.currentQuest];
 return definition&&c.activeEvent===definition.event&&c.c56Quest?.id===c.currentQuest?c.c56Quest:null;
}
function covenantActive(g,{settled=false}={}){
 const q=covenantQuest(g),c=g?.campaign;
 return !!q&&(!q.resolved||settled)&&!c.downtime&&!c.campaignEnded&&(c.questStatus?.[q.id]??'Available')==='Available';
}
function covenantHealth(g){
 const q=covenantQuest(g),definition=covenantObjectives[q?.id];
 if(!definition)return null;
 const ids=party(g).length===1?definition.sites.slice(0,definition.solo):definition.sites;
 if(Object.keys(q.objectives||{}).length!==ids.length||!ids.every(id=>{
  const objective=q.objectives[id];
  return objective?.loc===id.split('#')[0]&&objective.max===definition.size&&
   Number.isInteger(objective.hp)&&objective.hp>=0&&objective.hp<=objective.max;
 }))return null;
 return Object.fromEntries(ids.map(id=>[id,q.objectives[id].hp]));
}
function q065Victory(g,options){
 const q=covenantQuest(g),health=covenantHealth(g);
 return q?.id==='Q065'&&covenantActive(g,options)&&!!health&&revealedLocationKey(g,'L220')!=null&&
  Object.values(health).every(hp=>hp===0)&&party(g).some(hero=>num(body(g,hero)?.hp)>0);
}
function q068Victory(g,options){
 const q=covenantQuest(g),health=covenantHealth(g);
 return q?.id==='Q068'&&covenantActive(g,options)&&!!health&&
  Object.entries(health).every(([id,hp])=>hp===0&&revealedLocationKey(g,q.objectives[id].loc)!=null)&&
  party(g).some(hero=>num(body(g,hero)?.hp)>0);
}
function covenantObjectiveEligibility(g,hero,{tileKey,objectiveId}={},options={}){
 const q=covenantQuest(g),definition=covenantObjectives[q?.id],unit=body(g,hero);
 if(!covenantActive(g)||g.phase!=='Hero Phase'||!party(g).includes(hero)||num(unit?.hp)<=0||
    (options.turnHero??g.activeHero)!==hero||g.passedHeroes32521?.[hero])return {ok:false,reason:'Use this objective during your active living Hero turn.'};
 const blocked=S.actionError(unit);if(blocked)return {ok:false,reason:blocked};
 const here=key(pos(g,hero)),health=covenantHealth(g);
 if(!here||tileKey!==here||!(health?.[objectiveId]>0)||revealedLocationKey(g,q.objectives[objectiveId].loc)!==here)
  return {ok:false,reason:'Choose a living '+definition.label+' at your current revealed Location.'};
 if(definition.clear&&(g.tiles[here].enemies||[]).some(enemy=>num(enemy.hp)>0))
  return {ok:false,reason:`Clear this Location of Enemies before using its ${definition.label}.`};
 if(num(unit.actions)-num(unit.attackOnlyActions)<1)return {ok:false,reason:'This objective needs 1 general Action.'};
 return {ok:true,tileKey:here,objectiveId,beforeHp:health[objectiveId]};
}
function resolveEchoShrine(g,hero,ordinal,options,result){
 if(ordinal===1){
  const condition=S.conditions(body(g,hero)).find(S.isHarmful);
  if(condition){
   result.removedStatus=S.name(condition);
   result.enemyChanged1074=removeHeroStatus(g,hero,result.removedStatus).enemyChanged;
   log(options,'Q065: the first Echo Shrine removes '+result.removedStatus+' from '+hero+'.');
  }
 }else if(ordinal===2){
  const spirit=all(g).find(({en})=>C.byId[enemyId(en)]?.type==='Spirit');
  if(spirit){
   spirit.t.enemies=spirit.t.enemies.filter(enemy=>enemy!==spirit.en);
   result.pacified=spirit.en.roomEnemyId3301||spirit.uid;
   result.enemyChanged1074=true;
   log(options,'Q065: one Spirit is pacified.');
  }
 }
 result.completed=q065Victory(g);
}
function resolveEclipseAnchor(g,quest,tileKey,objectiveId,ordinal,options,result){
 const source={sourceId:'Q069',sourceUid:'Q069:EclipseAnchor:'+objectiveId,key:tileKey,round:g.round};
 if(ordinal===1&&hasQuestItem(g,'LT187')){
  (quest.flags??={}).oasisCancelUsed=true;
  result.oasisCancelled=true;
  log(options,'Q069: the Oasis Covenant Seal cancels the first Eclipse Anchor reinforcement.');
 }else if(ordinal===1||ordinal===3){
  if(apply(g,{...source,type:'spawn',enemyId:'E119',count:1,ability:'Q069.AnchorReinforcement'},options)){
   result.spawnedEnemyId='E119';result.enemyChanged1074=true;
  }
 }else if(ordinal===2){
  const affected=party(g).filter(hero=>num(body(g,hero)?.hp)>0&&key(pos(g,hero))===tileKey);
  for(const hero of affected)if(removeHeroStatus(g,hero,'Inspired').enemyChanged)result.enemyChanged1074=true;
  log(options,'Q069: the second Eclipse Anchor removes Inspired from Heroes here.');
 }else if(ordinal===4){
  const boss=all(g).find(({en})=>enemyId(en)==='E123'&&!en.summoned1074);
  if(boss){
   const activation={...source,id:source.sourceUid+':activation',type:'immediateActivation',targetUid:boss.uid,ability:'Q069.AnchorBreak'};
   queue(g,activation,options);
   result.activationUid=boss.uid;
  }
 }
}
function restoreDawnPrism(g,quest,tileKey,ordinal,options,result){
 if(ordinal===1){
  for(const hero of party(g))if(key(pos(g,hero))===tileKey){
   const granted=apply(g,{type:'status',sourceId:'Q068',sourceUid:'Q068:DawnPrism',targetId:hero,
    status:'Inspired',ability:'Q068.DawnPrism',round:g.round},options);
   if(granted)result.enemyChanged1074=true;
  }
 }else if(ordinal===2){
  const marker=state(g).pieces.find(piece=>piece.active!==false&&M.kind(piece)==='Mirage');
  if(marker){
   removePieces(g,piece=>piece===marker);
   result.enemyChanged1074=true;
   log(options,'Q068: A Mirage Marker is removed.');
  }else{
   const tile=Object.values(g.tiles).find(tile=>tile.c56Mirage);
   if(tile){delete tile.c56Mirage;log(options,'Q068: A Mirage Marker is removed.');}
  }
 }
 result.completed=q068Victory(g);
 if(result.completed&&!quest.flags?.dawnTrackApplied){
  (quest.flags??={}).dawnTrackApplied=true;
  g.campaign.c6DawnBeaconRestored=true;
  g.campaign.c6Sunfall=Math.max(0,Math.min(8,num(g.campaign.c6Sunfall,2))-1);
  log(options,'Q068: The Dawn Beacon is restored. Sunfall decreases by 1.');
 }
}
function resolveCovenantObjective(g,hero,args={},options={}){
 const eligible=covenantObjectiveEligibility(g,hero,args,options);
 if(!eligible.ok)return {error:eligible.reason};
 const {tileKey,objectiveId,beforeHp}=eligible,quest=covenantQuest(g),afterHp=beforeHp-1;
 body(g,hero).actions--;quest.objectives[objectiveId].hp=afterHp;
 const result={cost:1,objectiveId,beforeHp,afterHp,patchChanged:true};
 log(options,hero+' spends 1 Action on '+covenantObjectives[quest.id].label+' '+objectiveId+'.');
 if(afterHp>0)return result;
 const ordinal=Object.values(covenantHealth(g)).filter(hp=>hp===0).length;
 result.ordinal=ordinal;
 if(quest.id==='Q065')resolveEchoShrine(g,hero,ordinal,options,result);
 else if(quest.id==='Q068')restoreDawnPrism(g,quest,tileKey,ordinal,options,result);
 else resolveEclipseAnchor(g,quest,tileKey,objectiveId,ordinal,options,result);
 return result;
}
function covenantValidatePhase(before,after){
 if(!covenantActive(before)||scope(before)!==scope(after))return null;
 const prior=covenantQuest(before),next=covenantQuest(after);
 if(prior.id==='Q068'&&(!next||JSON.stringify(prior.objectives)!==JSON.stringify(next.objectives)||
    prior.flags?.dawnTrackApplied!==next.flags?.dawnTrackApplied))return 'Dawn Prisms require their paid Hero Actions.';
 return next&&JSON.stringify(prior.objectives)===JSON.stringify(next.objectives)&&
  prior.flags?.oasisCancelUsed===next.flags?.oasisCancelUsed?null:'Echo Shrines and Eclipse Anchors require their paid Hero Actions.';
}
function q066WardAid(g){
 const c=g?.campaign,q=c?.c56Quest,ward=q?.objectives?.['L223#0'];
 if(c?.currentQuest!=='Q066'||c.activeEvent!=='WE022'||q?.id!=='Q066'||q.resolved||ward?.loc!=='L223'||
    ward.max!==2||ward.hp!==2||!hasQuestItem(g,'LT187'))return false;
 ward.hp=0;ward.removedByLT187=true;return true;
}
function q066WardRemoved(g){
 const ward=g?.campaign?.c56Quest?.objectives?.['L223#0'];
 return g?.campaign?.currentQuest==='Q066'&&ward?.loc==='L223'&&ward.hp===0&&
  (ward.removedByLT187===true||hasQuestItem(g,'LT187'));
}

const q054Sites={'L183#0':'L183','L183#1':'L183','L184#0':'L184'};
function q054Quest(g){const c=g?.campaign;return c?.currentQuest==='Q054'&&c.c56Quest?.id==='Q054'?c.c56Quest:null}
function q054Active(g){
 const q=q054Quest(g),c=g?.campaign;
 return !!q&&!q.resolved&&!c.downtime&&!c.campaignEnded&&(c.questStatus?.Q054||'Available')==='Available';
}
function q054Bells(g){
 const entries=q054Quest(g)?.objectives||{};
 return Object.entries(q054Sites).flatMap(([id,loc])=>{
  const row=entries[id];
  return row?.loc===loc&&row.max===2&&Number.isInteger(row.hp)&&row.hp>=0&&row.hp<=2?[{id,loc,row}]:[];
 });
}
function q054BellHealth(g){
 const bells=q054Bells(g),health=Object.fromEntries(bells.map(({id,row})=>[id,row.hp]));
 if(health['L183#0']==null||health['L183#1']==null||party(g).length>1&&health['L184#0']==null)return null;
 return health;
}
function hasQuestItem(g,id){
 return M.hasPartyQuestItem(g,id)||
  party(g).some(hero=>(g.inventory?.[hero]||[]).some(item=>item.id===id&&item.kind==='loot'&&num(item.qty)>0));
}
function q054RemovedBellId(g,bells=q054Bells(g)){
 const first=bells.find(bell=>bell.id==='L183#0'&&bell.row.hp===0)?.row;
 if(!first)return null;
 const legacy=q054Quest(g)?.counters?.bellsDestroyed==null;
 return first.removedByLT180===true||legacy&&hasQuestItem(g,'LT180')?'L183#0':null;
}
function q054Pending(g){
 const store=g?.enemyRules1074;
 return store?.scope===scope(g)?(store.pending||[]).filter(e=>e.sourceId==='Q054'):[];
}
function q054BellEligibility(g,hero,args={},options={}){
 const fail=reason=>({ok:false,reason}),unit=body(g,hero),here=key(pos(g,hero));
 if(!q054Active(g)||g.phase!=='Hero Phase'||!party(g).includes(hero)||num(unit?.hp)<=0||
    (options.turnHero??g.activeHero)!==hero||g.passedHeroes32521?.[hero])return fail('Damage a Choir Bell during your active living Hero turn in Q054.');
 const actionError=S.actionError(unit);if(actionError)return fail(actionError);
 if(q054Pending(g).length)return fail('Resolve Choir Bell backlash before damaging another Bell.');
 const bell=q054Bells(g).find(candidate=>candidate.id===args.bellId),tileKey=bell&&revealedLocationKey(g,bell.loc);
 if(!here||args.tileKey!==here||tileKey!==here||!bell)return fail('Choose a revealed Choir Bell in your Location.');
 if(bell.row.hp===0)return fail('That Choir Bell is already destroyed.');
 if(num(unit.actions)-num(unit.attackOnlyActions)<1)return fail('Damaging a Choir Bell needs 1 general Action.');
 return {ok:true,tileKey:here,bellId:bell.id,beforeHp:bell.row.hp,afterHp:bell.row.hp-1};
}
function q054Hand(g,hero){
 if(hero==='Aldric')return g.heroHand||[];
 if(hero==='Lyra')return g.lyraHand||[];
 if(hero==='Seraphine')return g.seraphineHand||[];
 return body(g,hero)?.hand||[];
}
function q054BacklashDamage(g,e,options){
 const unit=body(g,e.targetId),before=num(unit?.hp);
 apply(g,e,options);
 if(before>0&&num(unit?.hp)<=0)S.markHeroDefeated(g,e.targetId);
 return Math.max(0,before-num(unit?.hp));
}
function q054BellSource(g,bellId){return 'Q054:ChoirBell:'+g.campaign.day+':'+(g.questTransitionAuthority33626?.epoch??g.partyResourceEpoch1058??0)+':'+bellId;}
function q054Backlash(g,actor,bellId,ordinal,options){
 const cathedral=revealedLocationKey(g,'L183');if(cathedral==null)return [];
 const store=state(g),progress=store.q054??={};progress.choiceResolver=actor;
 const sourceUid=q054BellSource(g,bellId),ability='Q054.ChoirBell.Backlash';
 const base={sourceId:'Q054',sourceUid,ability,round:g.round,ordinal},affected=[];
 for(const hero of party(g).filter(h=>key(pos(g,h))===cathedral&&num(body(g,h)?.hp)>0)){
  const damage={...base,type:'damage',targetId:hero,amount:1};
  affected.push(hero);
  if(!q054Hand(g,hero).length){q054BacklashDamage(g,damage,options);continue}
  const e={...base,id:sourceUid+':backlash:'+hero,type:'choice',targetId:hero,
   prompt:'An even Choir Bell is destroyed. Discard 1 Hero card or suffer 1 damage.',options:[
    {id:'discard',label:'Discard 1 Hero card',effects:[{...base,type:'discard',targetId:hero,count:1}]},
    {id:'damage',label:'Suffer 1 damage',effects:[damage]},
   ]};
  store.pending.push(e);options.defer?.(clone(e));
 }
 return affected;
}
function resolveQ054Bell(g,hero,args={},options={}){
 const eligibility=q054BellEligibility(g,hero,args,options);
 if(!eligibility.ok)return {error:eligibility.reason};
 const {tileKey,bellId,beforeHp,afterHp}=eligibility,quest=q054Quest(g),bells=q054Bells(g),removedBellId=q054RemovedBellId(g,bells);
 if(removedBellId)quest.objectives[removedBellId].removedByLT180=true;
 const counters=quest.counters??={},flags=quest.flags??={};
 const previouslyDestroyed=bells.filter(({id,row})=>id!==removedBellId&&row.hp===0).length;
 body(g,hero).actions--;quest.objectives[bellId].hp=afterHp;
 const destroyed=afterHp===0,ordinal=destroyed?previouslyDestroyed+1:0;
 counters.bellsDestroyed=previouslyDestroyed+Number(destroyed);
 const result={cost:1,tileKey,bellId,beforeHp,afterHp,damage:1,destroyed,ordinal,enemyChanged1074:true,patchChanged:true};
 log(options,hero+' spends 1 Action: Choir Bell '+bellId+' has '+afterHp+'/2 Health.');
 if(!destroyed)return result;
 if(ordinal%2===0){result.affectedHeroes=q054Backlash(g,hero,bellId,ordinal,options);return result}
 const ghost=flags.ghostFleetReleased??(g.campaign.c5GhostFleetReleased===true||hasQuestItem(g,'LT181'));
 if(ghost&&!flags.ghostCancelUsed){
  flags.ghostCancelUsed=true;result.ghostFleetCancelled=true;
  log(options,'Ghost Fleet Released cancels the first Choir Bell reinforcement.');
 }else{
  apply(g,{type:'spawn',sourceId:'Q054',sourceUid:q054BellSource(g,bellId),ability:'Q054.ChoirBell.Reinforcement',enemyId:'E096',key:tileKey,count:1},options);
  result.spawnedEnemyId='E096';
  log(options,'The Choir Bell calls one Bell Thrall into this Location.');
 }
 return result;
}
function q054ResolveChoice(g,e,optionId,options={}){
 const live=q054Pending(g).find(effect=>effect.id===e?.id&&effect.targetId===e.targetId);
 const selected=live?.options?.find(option=>option.id===optionId),effect=selected?.effects?.[0];
 if(!effect)return {error:'That Choir Bell backlash choice is no longer available.'};
 let damage=0,cardUid=null;
 if(optionId==='discard'){
  const hand=q054Hand(g,live.targetId),index=options.cardUid?hand.findIndex(card=>card.uid===options.cardUid):options.discardIndex;
  if(!Number.isInteger(index)||!hand[index])return {error:'Discard one card currently held by this Hero.'};
  cardUid=hand[index].uid??null;
  apply(g,effect,{...options,discardIndex:index});
 }else damage=q054BacklashDamage(g,effect,options);
 const store=state(g);
 store.pending=store.pending.filter(entry=>entry!==live);
 if(!q054Pending(g).length&&store.q054)delete store.q054.choiceResolver;
 return {resolved:true,hero:live.targetId,optionId,cardUid,damage};
}
function q054ReadRound4(g){
 const receipt=q054Quest(g)?.flags?.q054Round4;
 if(receipt?.round!==4||!receipt.bellHealth||!Number.isInteger(receipt.remaining))return null;
 const health=q054BellHealth(g),keys=Object.keys(receipt.bellHealth),values=Object.values(receipt.bellHealth);
 const removed=q054RemovedBellId(g);
 if(!health||keys.length!==Object.keys(health).length||keys.some(id=>health[id]==null||!Number.isInteger(receipt.bellHealth[id])||receipt.bellHealth[id]<health[id]||receipt.bellHealth[id]>2)||removed&&receipt.bellHealth[removed]!==0||
    receipt.remaining!==values.filter(hp=>hp>0).length)return null;
 return receipt;
}
function q054EndEnemyPhase(g){
 if(!q054Active(g)||g.round!==4||!['Enemy Phase','World Phase'].includes(g.phase)||q054Pending(g).length)return null;
 const existing=q054ReadRound4(g);if(existing)return clone(existing);
 const bellHealth=q054BellHealth(g);if(!bellHealth)return null;
 const receipt={round:4,remaining:Object.values(bellHealth).filter(hp=>hp>0).length,bellHealth};
 (q054Quest(g).flags??={}).q054Round4=receipt;
 return clone(receipt);
}
function q054Bosses(g){
 return Object.entries(g.tiles||{}).flatMap(([tileKey,tile])=>(tile.enemies||[])
  .filter(en=>enemyId(en)==='E100'&&!en.summoned1074)
  .map(en=>({en,tileKey,locationId:tile.id,uid:en.roomEnemyId3301||en.enemyUid1074||en.uid})))
}
function q054RecordBossDefeat(g,entry){
 const quest=q054Quest(g),health=q054BellHealth(g);
 if(!quest||!q054Active(g)||!health||Object.values(health).some(hp=>hp>0))return;
 const {en,t,key:tileKey}=entry,uid=en.roomEnemyId3301||entry.uid;
 (quest.flags??={}).q054BossDefeated??={uid,tileKey,locationId:t.id,round:g.round,hp:0};
}
function q054DefeatProof(g){
 const bosses=q054Bosses(g);if(bosses.some(({en})=>num(en.hp)>0))return null;
 const receipt=q054Quest(g)?.flags?.q054BossDefeated;
 if(receipt?.hp===0&&typeof receipt.uid==='string'&&receipt.uid&&Number.isInteger(receipt.round)&&receipt.round>=1&&receipt.round<=g.round&&g.tiles?.[receipt.tileKey]?.id===receipt.locationId)return receipt;
 // A compatible snapshot may still hold the actual defeated Enemy before its row is removed.
 const dead=bosses.find(({en,uid})=>en.hp===0&&typeof uid==='string'&&uid);
 return dead?{uid:dead.uid,tileKey:dead.tileKey,locationId:dead.locationId,round:g.round,hp:0}:null;
}
function q054VictoryEvidence(g){
 const bellHealth=q054BellHealth(g);
 if(!bellHealth||Object.values(bellHealth).some(hp=>hp>0)||q054Pending(g).length||q054Bells(g).some(bell=>revealedLocationKey(g,bell.loc)==null))return null;
 const defeatedBoss=q054DefeatProof(g);if(!defeatedBoss)return null;
 const round4=q054ReadRound4(g),removedBellId=q054RemovedBellId(g);
 return {bellHealth,removedBellId,defeatedBoss:clone(defeatedBoss),round4:clone(round4),reductionEligible:defeatedBoss.round<=4||!!round4&&round4.remaining<=1};
}
function q054SameHealth(a,b){
 return !!a&&!!b&&Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(id=>a[id]===b[id]);
}
function q054VerifyPhaseVictory(before,after,proof){
 const bellHealth=q054BellHealth(before),defeat=proof?.defeatedBoss;
 if(!bellHealth||Object.values(bellHealth).some(hp=>hp>0)||q054Pending(before).length||
    q054Bells(before).some(bell=>revealedLocationKey(before,bell.loc)==null)||
    !q054SameHealth(bellHealth,proof?.bellHealth)||proof.removedBellId!==q054RemovedBellId(before)||
    defeat?.hp!==0||typeof defeat.tileKey!=='string'||typeof defeat.locationId!=='string'||before.tiles?.[defeat.tileKey]?.id!==defeat.locationId)return false;
 const prior=q054DefeatProof(before);
 if(prior){if(prior.uid!==defeat.uid||prior.round!==defeat.round||prior.tileKey!==defeat.tileKey)return false}
 else if(defeat.round!==before.round||!q054Bosses(before).some(({en,uid})=>uid===defeat.uid&&num(en.hp)>0))return false;
 if(q054Quest(after)){
  const afterDeath=q054DefeatProof(after);
  if(!afterDeath||afterDeath.uid!==defeat.uid||afterDeath.tileKey!==defeat.tileKey||afterDeath.round!==defeat.round||!q054SameHealth(bellHealth,q054BellHealth(after)))return false;
 }else if(q054Bosses(after).some(({en,uid})=>num(en.hp)>0&&uid===defeat.uid))return false;
 const round4=q054ReadRound4(before)||(before.round===4&&proof.round4?{round:4,remaining:0,bellHealth}:null);
 if(round4?proof.round4?.round!==4||proof.round4.remaining!==round4.remaining||!q054SameHealth(round4.bellHealth,proof.round4.bellHealth):proof.round4!==null)return false;
 return proof.reductionEligible===(defeat.round<=4||!!round4&&round4.remaining<=1);
}
function q054ValidatePhase(before,after){
 const q=q054Quest(before),next=q054Quest(after);
 if(!q054Active(before)||!next||!q||scope(before)!==scope(after))return null;
 const completed=after.campaign.lastQuestOutcome;
 if(completed?.quest==='Q054'&&completed.outcome==='Completed'&&completed.day===before.campaign.day&&q054VerifyPhaseVictory(before,after,completed.q054Cathedral))return null;
 const health=q054BellHealth(before);
 const protectedState=x=>[x.resolved,x.objectives,x.counters?.bellsDestroyed,x.flags?.ghostFleetReleased,x.flags?.ghostCancelUsed,x.flags?.q054BossDefeated];
 if(!q054SameHealth(health,q054BellHealth(after))||JSON.stringify(protectedState(q))!==JSON.stringify(protectedState(next))||q054Pending(after).length)return 'Only the paid Choir Bell and confirmed E100 defeat can change the Cathedral objectives.';
 const supplied=next.flags?.q054Round4,prior=q.flags?.q054Round4;
 if(prior||before.round!==4)return JSON.stringify(supplied)===JSON.stringify(prior)?null:'Choir Bell Round 4 evidence cannot change after it is recorded.';
 const receipt=q054ReadRound4(after);
 if(!receipt||!q054SameHealth(health,receipt.bellHealth))return 'Round 4 must record the actual surviving Choir Bells.';
 return null;
}

function q055StormQuest(g){
 const c=g?.campaign;
 return c?.currentQuest==='Q055'&&c.activeEvent==='WE019'&&c.c56Quest?.id==='Q055'?c.c56Quest:null;
}
function q055StormActive(g){
 const quest=q055StormQuest(g),c=g?.campaign;
 return !!quest&&!quest.resolved&&!c.downtime&&!c.campaignEnded&&(c.questStatus?.Q055||'Available')==='Available';
}
function q055GaleSite(g){
 const start=revealedLocationKey(g,'L179');if(start==null)return null;
 const revealed=tile=>tile&&tile.revealed!==false&&!tile.unrevealed&&!tile.faceDown;
 const distance=new Map([[start,0]]),queue=[start];
 for(let i=0;i<queue.length;i++){
  const from=queue[i];
  for(const edge of edges(g,from)){
   if(edge.blocked||edge.fractured||distance.has(edge.key)||!revealed(g.tiles[edge.key]))continue;
   distance.set(edge.key,distance.get(from)+1);queue.push(edge.key);
  }
 }
 return queue.filter(k=>/^(Coast|Sea|Storm)$/i.test(g.tiles[k].terrain||g.tiles[k].type||''))
  .sort((a,b)=>distance.get(b)-distance.get(a)||String(g.tiles[a].id||'').localeCompare(String(g.tiles[b].id||''))||a.localeCompare(b))[0]??null;
}
function q055StormPlan(g,round){
 const beforeStorm=Math.max(0,Math.min(8,Math.trunc(num(q055StormQuest(g)?.counters?.storm))));
 const advanced=beforeStorm<8&&(party(g).length!==1||round%2===1),storm=beforeStorm+Number(advanced);
 const chainworksRevealed=revealedLocationKey(g,'L189')!=null;
 return {round,beforeStorm,storm,advanced,markedKey:advanced&&[2,4,6].includes(storm)?q055GaleSite(g):null,chainworksRevealed,failure:storm===8&&!chainworksRevealed};
}
function q055StormReceipt(g){return clone(q055StormQuest(g)?.flags?.q055StormPhase)||null;}
function q055GaleId(storm){return 'Q055-Storm-Gale-'+storm;}
function q055EndEnemyPhase(g,options={}){
 const round=Number(g?.round);
 if(!q055StormActive(g)||!['World Phase','Enemy Phase'].includes(g.phase)||!Number.isSafeInteger(round)||round<1||Number(options.round??round)!==round)return {applied:false};
 if(state(g).receipts.phaseEnd!==phaseToken(g)||q055StormReceipt(g)?.round>=round)return {applied:false};
 const quest=q055StormQuest(g),receipt=q055StormPlan(g,round);
 (quest.counters??={}).storm=receipt.storm;
 (quest.flags??={}).q055StormPhase=receipt;
 if(receipt.advanced)log(options,'Q055 Storm rises to '+receipt.storm+'/8.');
 if(receipt.markedKey!=null){
  const id=q055GaleId(receipt.storm),key=receipt.markedKey;
  apply(g,{type:'piece',kind:'Gale',id,key,sourceId:'Q055',sourceUid:id,ability:'Q055.StormGale'},options);
  log(options,'Q055: Gale placed at '+(g.tiles[key].name||g.tiles[key].id)+'. Leaving costs 1 additional Action.');
 }
 return {applied:true,...receipt};
}
function q055StormPieces(g){
 const store=g?.enemyRules1074;
 return (store?.scope===scope(g)?store.pieces||[]:[]).filter(p=>p.sourceId==='Q055'&&p.ability==='Q055.StormGale');
}
function q055SameStorm(a,b){
 return !!a&&!!b&&['round','beforeStorm','storm','advanced','markedKey','chainworksRevealed','failure'].every(field=>a[field]===b[field]);
}
function q055ValidateStormPhase(before,after){
 if(!q055StormActive(before))return null;
 const expected=q055StormPlan(before,Number(before.round));
 const terminal=(after?.campaign?.history||[]).findLast(row=>row.quest==='Q055'&&row.day===before.campaign.day&&['Completed','Failed'].includes(row.outcome));
 const suppliedOutcome=terminal?.q055Storm;
 if(suppliedOutcome&&!q055SameStorm(suppliedOutcome,expected))return 'Q055 terminal Storm evidence does not match the actual Enemy Phase.';
 const heroes=party(before);
 if(terminal?.outcome==='Failed'&&!suppliedOutcome&&heroes.length&&heroes.every(hero=>body(after,hero)?.hp===0))return null;
 if(expected.failure)return terminal?.outcome==='Failed'&&q055SameStorm(suppliedOutcome||q055StormReceipt(after),expected)?null:'Q055 must fail when Storm reaches 8 before the Chainworks are revealed.';
 if(terminal){
  if(suppliedOutcome?.failure)return 'Storm cannot end Q055 while the Chainworks are revealed or before it reaches 8.';
  return null;
 }
 const quest=q055StormQuest(after),receipt=q055StormReceipt(after);
 if(!quest||scope(before)!==scope(after)||quest.counters?.storm!==expected.storm||!q055SameStorm(receipt,expected))return 'Q055 Storm progression must match the completed Enemy Phase.';
 const expectedPieces=q055StormPieces(before).map(piece=>[piece.id,piece.key]);
 if(expected.markedKey!=null)expectedPieces.push([q055GaleId(expected.storm),expected.markedKey]);
 const pieces=q055StormPieces(after);
 if(pieces.length!==expectedPieces.length||expectedPieces.some(([id,key])=>!pieces.some(piece=>piece.id===id&&piece.key===key&&piece.kind==='Gale'&&piece.active!==false&&after.tiles?.[key]?.c56Gale&&after.tiles[key].enemyGale1074)))return 'Q055 Gale markers must match authored Storm thresholds and exposed route distance.';
 return null;
}
function q055PreserveStorm(before,next){
 const prior=q055StormQuest(before);if(!prior)return;
 if(!q055StormQuest(next))next.campaign.c56Quest=clone(prior);
 const current=next.campaign.c56Quest;
 (current.counters??={}).storm=num(prior.counters?.storm);
 current.flags??={};
 if(prior.flags?.q055StormPhase)current.flags.q055StormPhase=clone(prior.flags.q055StormPhase);
 else delete current.flags.q055StormPhase;
 for(const piece of q055StormPieces(before)){
  const tile=next.tiles?.[piece.key],priorTile=before.tiles?.[piece.key];
  if(tile?.id!==priorTile?.id||!tile)continue;
  tile.c56Gale=true;tile.enemyGale1074=true;
  (tile.enemyMarkerNative1074??={}).Gale=!!priorTile.enemyMarkerNative1074?.Gale;
 }
}

function q055GuardFlags(g){
 const c=g?.campaign;
 return c?.currentQuest==='Q055'&&c.activeEvent==='WE019'&&c.c56Quest?.id==='Q055'?c.c56Quest.flags:null;
}
function q055IsGuard(g,en){
 const flags=q055GuardFlags(g),id=en?.enemyUid1074||en?.roomEnemyId3301;
 return !!id&&Array.isArray(flags?.q055Guards)&&flags.q055Guards.includes(id);
}
function q055RecordGuardDefeat(g,en){
 if(en?.hp!==0||!q055IsGuard(g,en))return;
 const flags=q055GuardFlags(g),defeats=flags.q055DefeatedGuards??=[],id=uid(g,en);
 if(!defeats.includes(id))defeats.push(id);
}
function q055SetGuards(g,flags,guards,storm){
 flags.q055RevealStorm=storm;
 flags.q055Guards=guards.map(enemy=>uid(g,enemy));
 flags.q055DefeatedGuards=guards.filter(enemy=>enemy.hp===0).map(enemy=>uid(g,enemy));
}
function q055RevealChainworks(g,tileKey,options={}){
 const flags=q055GuardFlags(g),campaign=g?.campaign,q=campaign?.c56Quest;
 if(!flags||q.resolved||campaign.downtime||campaign.campaignEnded||
    (campaign.questStatus?.Q055??'Available')!=='Available'||revealedLocationKey(g,'L189')!==tileKey||
    flags.q055Guards)return {changed:false};
 const storm=Number(q.counters?.storm??0);
 if(!Number.isInteger(storm)||storm<0||storm>=8)return {changed:false};
 const guards=[],size=party(g).length,enemyIds=['E104',...(size>=3?['E101']:[]),'E102',...(size>=4?['E101']:[])];
 const tile=g.tiles[tileKey];
 for(const enemyId of enemyIds){
  const first=(tile.enemies||[]).length;
  apply(g,{type:'spawn',sourceId:'Q055',sourceUid:'Q055:Chainworks',ability:'Q055.ChainworksGuard',key:tileKey,enemyId,count:1},options);
  guards.push(...(tile.enemies||[]).slice(first));
 }
 q055SetGuards(g,flags,guards,storm);
 log(options,'Q055: the Leviathan Chainworks guards are revealed.');
 return {changed:true,guardIds:[...flags.q055Guards],enemyIds};
}
function q055RecoverChainworksGuards(g){
 const flags=q055GuardFlags(g),key=revealedLocationKey(g,'L189'),q=g.campaign?.c56Quest;
 if(!key||!flags?.revealed?.L189||flags.q055Guards||g.campaign.downtime||g.campaign.campaignEnded||q.resolved)return false;
 const storm=Number(q.counters?.storm??0),size=party(g).length;
 if(!Number.isInteger(storm)||storm<0||storm>=8)return false;
 // Older saves retain the pre-scaling scripted roster. Recover only from its actual Enemy rows.
 const expected=['E104','E102',...(size>=3?['E104']:[]),...(size>=4?['E102']:[])].sort();
 const guards=(g.tiles[key].enemies||[]).filter(enemy=>expected.includes(enemyId(enemy))&&!enemy.summoned1074);
 if(JSON.stringify(guards.map(enemyId).sort())!==JSON.stringify(expected))return false;
 q055SetGuards(g,flags,guards,storm);
 return true;
}
function q055ValidateGuardPhase(before,after){
 const prior=q055GuardFlags(before),next=q055GuardFlags(after);
 if(!prior||!next||scope(before)!==scope(after))return null;
 const error='Q055 Chainworks guard evidence must match the room roster and actual defeats.';
 if(prior.q055RevealStorm!==next.q055RevealStorm||JSON.stringify(prior.q055Guards)!==JSON.stringify(next.q055Guards))return error;
 if(!Array.isArray(prior.q055Guards))return next.q055DefeatedGuards===undefined?null:error;
 const defeated=next.q055DefeatedGuards;
 if(!Array.isArray(defeated)||new Set(defeated).size!==defeated.length||defeated.some(id=>!prior.q055Guards.includes(id))||
    (prior.q055DefeatedGuards||[]).some(id=>!defeated.includes(id)))return error;
 const living=new Set(Object.values(after.tiles||{}).flatMap(tile=>tile.enemies||[])
  .filter(enemy=>num(enemy.hp)>0).map(enemy=>enemy.enemyUid1074||enemy.roomEnemyId3301));
 return prior.q055Guards.every(id=>living.has(id)!==defeated.includes(id))?null:error;
}
const q057Sites={'L189#0':'L189','L189#1':'L189','L190#0':'L190','L190#1':'L190'};
const q057Flags=['ghostCancelUsed','q057AnchorCount','q057Trench','q057BossUid','q057BossDefeated','q057Round6'];
function q057Quest(g){
 const c=g?.campaign;
 return c?.currentQuest==='Q057'&&c.activeEvent==='WE019'&&c.c56Quest?.id==='Q057'?c.c56Quest:null;
}
function q057Active(g){
 const quest=q057Quest(g),c=g?.campaign;
 return !!quest&&!quest.resolved&&!c.downtime&&!c.campaignEnded&&(c.questStatus?.Q057??'Available')==='Available';
}
function q057AnchorHealth(g){
 const quest=q057Quest(g),rows=quest?.objectives,count=quest?.flags?.q057AnchorCount??(party(g).length===1?3:4);
 if(!rows||![3,4].includes(count)||Object.keys(rows).length!==count)return null;
 const ids=Object.keys(q057Sites).slice(0,count);
 if(ids.some(id=>rows[id]?.loc!==q057Sites[id]||rows[id].max!==2||!Number.isInteger(rows[id].hp)||rows[id].hp<0||rows[id].hp>2))return null;
 return Object.fromEntries(ids.map(id=>[id,rows[id].hp]));
}
function q057NormalizeAnchors(g){
 if(!q057Active(g))return false;
 const quest=q057Quest(g),health=q057AnchorHealth(g);
 if(!health)return false;
 let changed=false;
 const flags=quest.flags??={};
 if(flags.q057AnchorCount===undefined){flags.q057AnchorCount=Object.keys(health).length;changed=true}
 for(const id of Object.keys(health)){
  const anchor=quest.objectives[id];
  if(!anchor.kind){anchor.kind='Chain Anchor';changed=true}
  if(!anchor.label||anchor.label==='Objective'){anchor.label='Chain Anchor';changed=true}
 }
 const destroyed=Object.values(health).filter(hp=>hp===0).length;
 if(quest.counters?.anchorsDestroyed!==destroyed){(quest.counters??={}).anchorsDestroyed=destroyed;changed=true}
 return changed;
}
function q057IsBoss(g,en){
 const bossUid=q057Quest(g)?.flags?.q057BossUid;
 return !!bossUid&&enemyId(en)==='E105'&&!en.summoned1074&&(en.enemyUid1074===bossUid||en.roomEnemyId3301===bossUid);
}
function q057Boss(g){return all(g).find(({en})=>q057IsBoss(g,en))||null}
function q057BossArmor(g){return Number(C.byId.E105.armor)+Math.floor(Object.values(q057AnchorHealth(g)||{}).filter(hp=>hp>0).length/2)}
function q057SetArmor(g){const boss=q057Boss(g);if(boss)boss.en.armor=q057BossArmor(g)}
function q057RevealTrench(g,tileKey,options={}){
 const quest=q057Quest(g),flags=quest?.flags;
 if(!q057Active(g)||!flags||!q057AnchorHealth(g)||flags.q057Trench||revealedLocationKey(g,'L190')!==tileKey)return {changed:false};
 if(all(g,true).some(({en})=>enemyId(en)==='E105'&&!en.summoned1074))return {changed:false};
 const size=party(g).length,enemyIds=['E105','E103','E104',...(size>=3?['E102']:[]),...(size>=4?['E104']:[])];
 const tile=g.tiles[tileKey],index=(tile.enemies||[]).length;
 const source={type:'spawn',sourceId:'Q057',sourceUid:'Q057:KrakenTrench',ability:'Q057.TrenchRoster',key:tileKey,count:1};
 for(const id of enemyIds)apply(g,{...source,enemyId:id},options);
 flags.q057Trench={tileKey,round:g.round};
 flags.q057BossUid=uid(g,tile.enemies[index]);
 (flags.revealed??={}).L190=true;
 q057SetArmor(g);
 log(options,'Q057: Admiral Serik Vane and the Kraken Trench guards are revealed.');
 return {changed:true,enemyIds,bossUid:flags.q057BossUid};
}
function q057RecoverTrench(g){
 const changed=q057NormalizeAnchors(g),flags=q057Quest(g)?.flags,tileKey=revealedLocationKey(g,'L190');
 if(!q057Active(g)||!flags?.revealed?.L190||!tileKey||flags.q057Trench||!q057AnchorHealth(g))return changed;
 const found=all(g,true).filter(({en})=>enemyId(en)==='E105'&&!en.summoned1074);
 if(found.length!==1||!Number.isFinite(found[0].en.hp)||found[0].en.hp<0)return changed;
 const [admiral]=found;
 flags.q057Trench={tileKey};flags.q057BossUid=admiral.uid;
 if(admiral.en.hp===0)q057RecordBossDefeat(g,admiral);
 else q057SetArmor(g);
 return true;
}
function q057AnchorEligibility(g,hero,args={},options={}){
 const unit=body(g,hero);
 if(!q057Active(g)||g.phase!=='Hero Phase'||(options.turnHero??g.activeHero)!==hero||!party(g).includes(hero)||
    !unit||num(unit.hp)<=0||g.passedHeroes32521?.[hero])return {ok:false,reason:'Damage a Chain Anchor during your active living Hero turn.'};
 const blocked=S.actionError(unit);
 if(blocked)return {ok:false,reason:blocked};
 const here=key(pos(g,hero)),id=args.anchorId,health=q057AnchorHealth(g);
 if(!here||args.tileKey!==here||!Object.hasOwn(q057Sites,id)||revealedLocationKey(g,q057Sites[id])!==here||!(health?.[id]>0))
  return {ok:false,reason:'Choose a living Chain Anchor at your current revealed Location.'};
 if(num(unit.actions)-num(unit.attackOnlyActions)<1)return {ok:false,reason:'Damaging a Chain Anchor needs 1 general Action.'};
 if(g.enemyRules1074?.pending?.some(e=>e.sourceId==='Q057'&&e.type==='immediateActivation'))return {ok:false,reason:'Resolve Admiral Serik’s immediate activation first.'};
 return {ok:true,tileKey:here,anchorId:id,beforeHp:health[id],afterHp:health[id]-1};
}
function resolveQ057Anchor(g,hero,args={},options={}){
 const eligible=q057AnchorEligibility(g,hero,args,options);
 if(!eligible.ok)return {error:eligible.reason};
 const {tileKey,anchorId,beforeHp,afterHp}=eligible,quest=q057Quest(g),flags=quest.flags??={};
 const destroyed=afterHp===0;
 body(g,hero).actions--;quest.objectives[anchorId].hp=afterHp;
 const count=Object.values(q057AnchorHealth(g)).filter(hp=>hp===0).length;
 (quest.counters??={}).anchorsDestroyed=count;
 const result={cost:1,tileKey,anchorId,beforeHp,afterHp,destroyed,ordinal:destroyed?count:0,enemyChanged1074:true,patchChanged:true};
 log(options,hero+' spends 1 Action: Chain Anchor '+anchorId+' has '+afterHp+'/2 Health.');
 if(!destroyed)return result;
 q057SetArmor(g);
 const source={sourceId:'Q057',sourceUid:'Q057:ChainAnchor:'+anchorId,key:tileKey,round:g.round};
 if(count===1||count===3){
  if(!flags.ghostCancelUsed&&hasQuestItem(g,'LT181')){
   flags.ghostCancelUsed=true;result.ghostFleetCancelled=true;
   log(options,'The Ghost Fleet Pennant cancels the first Chain Anchor reinforcement.');
  }else{
   apply(g,{...source,type:'spawn',enemyId:'E102',count:1,ability:'Q057.AnchorReinforcement'},options);
   result.spawnedEnemyId='E102';
  }
 }else if(count===2){
  result.affectedHeroes=party(g).filter(h=>num(body(g,h)?.hp)>0&&key(pos(g,h))===tileKey);
  for(const targetId of result.affectedHeroes){
   apply(g,{...source,type:'damage',targetId,amount:1,ability:'Q057.AnchorBacklash'},options);
   if(num(body(g,targetId)?.hp)<=0)S.markHeroDefeated(g,targetId);
  }
 }else if(count===4){
  const boss=q057Boss(g);
  if(boss){
   const activation={...source,id:source.sourceUid+':activation',type:'immediateActivation',targetUid:boss.uid,ability:'Q057.AnchorBreak'};
   state(g).pending.push(activation);options.defer?.(clone(activation));
   result.activationUid=boss.uid;
  }
 }
 return result;
}
function q057RecordBossDefeat(g,entry){
 if(!q057Active(g)||!q057IsBoss(g,entry.en))return;
 const flags=q057Quest(g).flags;
 flags.q057BossDefeated??={uid:flags.q057BossUid,tileKey:entry.key,locationId:entry.t.id,round:g.round,hp:0};
}
function q057DefeatProof(g,maxRound=g?.round){
 const flags=q057Quest(g)?.flags,receipt=flags?.q057BossDefeated;
 if(!flags?.q057Trench||revealedLocationKey(g,'L190')!==flags.q057Trench.tileKey||!receipt||receipt.uid!==flags.q057BossUid||
    receipt.hp!==0||!Number.isInteger(receipt.round)||receipt.round<1||receipt.round>maxRound||
    g.tiles?.[receipt.tileKey]?.id!==receipt.locationId||q057Boss(g))return null;
 return receipt;
}
function q057ReadRound6(g){
 const health=q057AnchorHealth(g),receipt=q057Quest(g)?.flags?.q057Round6;
 if(!health||receipt?.round!==6||!receipt.anchorHealth||Object.keys(health).length!==Object.keys(receipt.anchorHealth).length||
    Object.keys(health).some(id=>!Number.isInteger(receipt.anchorHealth[id])||receipt.anchorHealth[id]<health[id]||receipt.anchorHealth[id]>2))return null;
 return receipt;
}
function q057EndEnemyPhase(g){
 if(!q057Active(g)||g.round!==6||!['Enemy Phase','World Phase'].includes(g.phase)||g.enemyRules1074?.receipts?.phaseEnd!==phaseToken(g))return null;
 const existing=q057ReadRound6(g);if(existing)return clone(existing);
 const anchorHealth=q057AnchorHealth(g);if(!anchorHealth)return null;
 const receipt={round:6,anchorHealth};q057Quest(g).flags.q057Round6=receipt;
 return clone(receipt);
}
function q057SameProof(a,b){return !!a&&!!b&&a.uid===b.uid&&a.tileKey===b.tileKey&&a.locationId===b.locationId&&a.round===b.round&&a.hp===b.hp}
function q057Reduction(round,receipt){return round<=6||!!receipt&&Object.values(receipt.anchorHealth).every(hp=>hp===0)}
function q057VictoryEvidence(g){
 if(!q057Active(g))return null;
 const anchorHealth=q057AnchorHealth(g),defeatedBoss=q057DefeatProof(g);
 if(!anchorHealth||Object.values(anchorHealth).some(hp=>hp>0)||!defeatedBoss||!party(g).some(h=>num(body(g,h)?.hp)>0)||
    g.enemyRules1074?.pending?.some(e=>e.sourceId==='Q057'&&e.type==='immediateActivation'))return null;
 const round6=q057ReadRound6(g);
 return {anchorHealth,defeatedBoss:clone(defeatedBoss),round6:clone(round6),reductionEligible:q057Reduction(g.round,round6)};
}
function q057VerifyPhaseVictory(before,after,proof){
 const anchorHealth=q057AnchorHealth(before),defeat=proof?.defeatedBoss;
 if(!anchorHealth||Object.values(anchorHealth).some(hp=>hp>0)||!q054SameHealth(anchorHealth,proof?.anchorHealth)||
    !defeat||defeat.hp!==0||before.tiles?.[defeat.tileKey]?.id!==defeat.locationId)return false;
 const prior=q057DefeatProof(before),boss=q057Boss(before);
 if(prior?!q057SameProof(prior,defeat):!boss||defeat.round!==before.round)return false;
 if(q057Quest(before).flags.q057BossUid!==defeat.uid||!party(after).some(h=>num(body(after,h)?.hp)>0)||
    after.enemyRules1074?.pending?.some(e=>e.sourceId==='Q057'&&e.type==='immediateActivation'))return false;
 if(q057Quest(after)){
  if(!q054SameHealth(anchorHealth,q057AnchorHealth(after))||!q057SameProof(q057DefeatProof(after,before.round),defeat))return false;
 }else{
  if(all(after).some(({en})=>q057IsBoss(before,en))||after.tiles?.[defeat.tileKey]?.id!==defeat.locationId)return false;
 }
 const round6=q057ReadRound6(before)||(before.round===6&&proof.round6?{round:6,anchorHealth}:null);
 if(round6?proof.round6?.round!==6||!q054SameHealth(round6.anchorHealth,proof.round6.anchorHealth):proof.round6!==null)return false;
 return proof.reductionEligible===q057Reduction(before.round,round6);
}
function q057ValidatePhase(before,after,{roundEnd=true}={}){
 const prior=q057Quest(before),next=q057Quest(after);
 if(!q057Active(before)||!next)return null;
 const completed=after.campaign.lastQuestOutcome;
 if(completed?.quest==='Q057'&&completed.outcome==='Completed'&&completed.day===before.campaign.day)
  return q057VerifyPhaseVictory(before,after,completed.q057LeviathanChains)?null:'Q057 victory requires paid Chain Anchors and the confirmed Admiral defeat.';
 if(scope(before)!==scope(after))return null;
 const protectedFields=q=>[q.objectives,q.counters?.anchorsDestroyed,q.flags?.ghostCancelUsed,q.flags?.q057AnchorCount,q.flags?.q057Trench,q.flags?.q057BossUid];
 if(JSON.stringify(protectedFields(prior))!==JSON.stringify(protectedFields(next)))return 'Only a paid Chain Anchor action or the Kraken Trench reveal may change Q057 objectives.';
 const oldDeath=q057DefeatProof(before),newDeath=q057DefeatProof(after,before.round),boss=q057Boss(before);
 if(oldDeath&&!q057SameProof(oldDeath,newDeath)||!oldDeath&&next.flags?.q057BossDefeated&&!newDeath||
    newDeath&&!oldDeath&&(!boss||newDeath.round!==before.round)||boss&&!q057Boss(after)&&!newDeath)return 'Q057 must preserve the bound Admiral or record its actual defeat.';
 const oldRound6=prior.flags?.q057Round6,newRound6=next.flags?.q057Round6;
 if(oldRound6||before.round!==6||!roundEnd)return JSON.stringify(oldRound6)===JSON.stringify(newRound6)?null:'Q057 Round 6 evidence cannot be rewritten.';
 const receipt=q057ReadRound6(after);
 return receipt&&q054SameHealth(q057AnchorHealth(before),receipt.anchorHealth)?null:'Round 6 must record the actual Chain Anchor Health.';
}
function q057Preserve(before,next){
 const quest=q057Quest(before);if(!quest)return;
 if(!q057Quest(next))next.campaign.c56Quest=clone(quest);
 const current=q057Quest(next);current.objectives=clone(quest.objectives);
 if((next.campaign.questStatus?.Q057??'Available')==='Available')current.resolved=quest.resolved;
 const flags=current.flags??={};(current.counters??={}).anchorsDestroyed=quest.counters?.anchorsDestroyed??0;
 for(const flag of q057Flags){if(Object.hasOwn(quest.flags||{},flag))flags[flag]=clone(quest.flags[flag]);else delete flags[flag]}
 if(quest.flags?.revealed?.L190)(flags.revealed??={}).L190=true;
 else if(flags.revealed)delete flags.revealed.L190;
 q057SetArmor(next);
}
function q056Quest(g){
 const c=g?.campaign;
 return c?.currentQuest==='Q056'&&c.activeEvent==='WE019'&&c.c56Quest?.id==='Q056'?c.c56Quest:null;
}
function q056Active(g){
 const quest=q056Quest(g),c=g?.campaign;
 return !!quest&&!quest.resolved&&!c.downtime&&!c.campaignEnded&&(c.questStatus?.Q056??'Available')==='Available';
}
function q056SegmentIds(g){return party(g).length===1?['L187#0','L188#0']:['L187#0','L187#1','L188#0'];}
function q056NormalizeSegments(g){
 if(!q056Active(g))return false;
 const quest=q056Quest(g),objectives=quest.objectives||{},ids=q056SegmentIds(g);
 const legacySolo=ids.length===2&&objectives['L187#1']?.loc==='L187';
 if(legacySolo){
  objectives['L188#0']??={...objectives['L187#1'],loc:'L188'};
  delete objectives['L187#1'];
 }
 let changed=!!legacySolo;
 for(const id of ids){
  const section=objectives[id];
  if(!section||section.kind==='Lens Segment'&&section.label==='Lens Segment')continue;
  section.kind=section.label='Lens Segment';changed=true;
 }
 const counters=(quest.counters??={});
 if(legacySolo||!Object.hasOwn(counters,'segmentsRestored')){
  counters.segmentsRestored=ids.filter(id=>objectives[id]?.hp===0).length;changed=true;
 }
 return changed;
}
function q056RestoreEligibility(g,hero,args={},options={}){
 const fail=reason=>({ok:false,reason}),unit=body(g,hero);
 if(!q056Active(g)||g.phase!=='Hero Phase'||!party(g).includes(hero)||num(unit?.hp)<=0||
    (options.turnHero??g.activeHero)!==hero||g.passedHeroes32521?.[hero])return fail('Restore a Lens Segment during your active living Hero turn in Q056.');
 const actionError=S.actionError(unit);if(actionError)return fail(actionError);
 const here=key(pos(g,hero)),segmentId=args.segmentId,segment=q056Quest(g).objectives?.[segmentId];
 if(!here||args.tileKey!==here||!q056SegmentIds(g).includes(segmentId)||segment?.loc!==segmentId.split('#')[0]||
    revealedLocationKey(g,segment.loc)!==here||segment.max!==1)return fail('Choose a revealed Lens Segment in your current Location.');
 if(segment.hp!==1)return fail('That Lens Segment has already been restored.');
 if((g.tiles[here].enemies||[]).some(enemy=>num(enemy.hp)>0))return fail('Clear this Location of Enemies before restoring its Lens Segment.');
 if(num(unit.actions)-num(unit.attackOnlyActions)<1)return fail('Restoring a Lens Segment needs 1 general Action.');
 return {ok:true,segmentId,tileKey:here};
}
function q056RemoveLensMarker(g){
 state(g);
 for(const kind of ['Gale','Flood']){
  const flag='c56'+kind;
  const tileKey=Object.keys(g.tiles||{}).sort().find(k=>g.tiles[k]?.[flag]);
  if(tileKey==null)continue;
  delete g.tiles[tileKey][flag];
  state(g); // Reconcile removes one owned marker or the native layer, not both.
  return {kind,tileKey};
 }
 return null;
}
function q056VictoryEvidence(g){
 if(!q056Active(g)||!party(g).some(hero=>num(body(g,hero)?.hp)>0))return null;
 const quest=q056Quest(g),segments=q056SegmentIds(g),vaultKey=revealedLocationKey(g,'L188');
 if(!vaultKey||!revealedLocationKey(g,'L187')||(g.tiles[vaultKey].enemies||[]).some(enemy=>num(enemy.hp)>0)||
    quest.counters?.segmentsRestored!==segments.length)return null;
 if(segments.some(id=>{const row=quest.objectives?.[id];return row?.loc!==id.split('#')[0]||row.max!==1||row.hp!==0}))return null;
 return {vaultKey,segments};
}
function resolveQ056Segment(g,hero,args={},options={}){
 q056NormalizeSegments(g);
 const eligible=q056RestoreEligibility(g,hero,args,options);if(!eligible.ok)return {error:eligible.reason};
 const quest=q056Quest(g),unit=body(g,hero),{segmentId}=eligible;
 const ordinal=++quest.counters.segmentsRestored;
 unit.actions--;quest.objectives[segmentId].hp=0;
 log(options,hero+' spends 1 Action to restore a Lens Segment.');
 let removedMarker=null,recovered=0;
 if(ordinal===1){
  removedMarker=q056RemoveLensMarker(g);
  if(removedMarker){
   (quest.flags??={}).q056LensMarkerRemoval=removedMarker;
   log(options,'Q056: the restored Lens removes one '+removedMarker.kind+' marker.');
  }
 }else if(ordinal===2){
  recovered=S.recoveryAmount(unit,2,{capacity:S.maxHp(g,hero)-num(unit.hp),round:g.round});
  unit.hp=num(unit.hp)+recovered;
  log(options,hero+' recovers '+recovered+' Health from the restored Lens.');
 }
 return {cost:1,segmentId,ordinal,removedMarker,recovered,completed:!!q056VictoryEvidence(g),patchChanged:true,enemyChanged1074:!!removedMarker};
}
function q056RevealBeaconVault(g,tileKey,options={}){
 if(!q056Active(g)||!tileKey||revealedLocationKey(g,'L188')!==tileKey)return {changed:false};
 const flags=(q056Quest(g).flags??={}),revealed=(flags.revealed??={});
 if(flags.q056VaultRevealed||revealed.L188)return {changed:false};
 const enemyIds=['E103'];
 for(const enemyId of enemyIds)apply(g,{type:'spawn',sourceId:'Q056',sourceUid:'Q056:BeaconVault',ability:'Q056.BeaconVaultGuard',key:tileKey,enemyId,count:1},options);
 revealed.L188=true;flags.q056VaultRevealed=true;
 log(options,'Q056: a Chainwarden Golem guards the Beacon Vault.');
 return {changed:true,enemyIds};
}
function q056ValidatePhase(before,after){
 if(!q056Active(before)||scope(before)!==scope(after))return null;
 const previous=q056Quest(before),next=q056Quest(after);
 if(!next||previous.counters?.segmentsRestored!==next.counters?.segmentsRestored||q056SegmentIds(before).some(id=>{
  const a=previous.objectives?.[id],b=next.objectives?.[id];
  return a?.hp!==b?.hp||a?.max!==b?.max||a?.loc!==b?.loc;
 }))return 'Lens Segments must be restored by the paid Hero Action.';
 return null;
}
function q056Preserve(before,next){
 const quest=q056Quest(before);if(!quest)return;
 if(!q056Quest(next))next.campaign.c56Quest=clone(quest);
 const current=q056Quest(next),flags=(current.flags??={});
 current.objectives=clone(quest.objectives);
 (current.counters??={}).segmentsRestored=quest.counters?.segmentsRestored;
 for(const name of ['q056VaultRevealed','q056LensMarkerRemoval']){
  if(Object.hasOwn(quest.flags||{},name))flags[name]=clone(quest.flags[name]);else delete flags[name];
 }
 if(quest.flags?.revealed?.L188&&revealedLocationKey(before,'L188'))(flags.revealed??={}).L188=true;
 else if(flags.revealed)delete flags.revealed.L188;
 const removal=flags.q056LensMarkerRemoval;
 if(!removal)return;
 const oldTile=before.tiles?.[removal.tileKey],newTile=next.tiles?.[removal.tileKey];
 if(!oldTile||!newTile||oldTile.id!==newTile.id)return;
 for(const name of ['c56'+removal.kind,'enemy'+removal.kind+'1074']){
  if(Object.hasOwn(oldTile,name))newTile[name]=oldTile[name];else delete newTile[name];
 }
 const prior=oldTile.enemyMarkerNative1074?.[removal.kind];
 if(prior!=null)(newTile.enemyMarkerNative1074??={})[removal.kind]=prior;
 else if(newTile.enemyMarkerNative1074)delete newTile.enemyMarkerNative1074[removal.kind];
}
const q058Sites=['L163','L164','L165','L166'];
function q058Quest(g){
 const c=g?.campaign;
 return c?.currentQuest==='Q058'&&c.activeEvent==='WE020'&&c.c56Quest?.id==='Q058'?c.c56Quest:null;
}
function q058Active(g){
 const quest=q058Quest(g),c=g?.campaign;
 return !!quest&&!quest.resolved&&!c.downtime&&!c.campaignEnded&&(c.questStatus?.Q058??'Available')==='Available';
}
function q058Site(quest,loc){
 const site=quest.objectives?.[loc+'#0'];
 return site?.loc===loc&&site.max===1&&(site.hp===0||site.hp===1)?site:null;
}
function q058Selected(g,quest=q058Quest(g)){
 const ids=quest?.flags?.q058ChosenSites,need=party(g).length===1?3:4;
 if(!Array.isArray(ids)||ids.length!==need||new Set(ids).size!==need||ids.some(id=>!q058Sites.includes(id)))return null;
 return q058Sites.filter(loc=>ids.includes(loc));
}
function q058SiteStatus(g){
 const quest=q058Quest(g);if(!quest)return null;
 const chosenSites=q058Selected(g,quest),needed=party(g).length===1?2:3;
 const savedSites=(chosenSites||q058Sites).filter(loc=>q058Site(quest,loc)?.hp===0&&revealedLocationKey(g,loc)!=null);
 return {needsChoice:q058NeedsChoice(g),required:needed,chosenSites,savedSites,crisis:num(quest.counters?.crisis)};
}
function q058NeedsChoice(g){return q058Active(g)&&party(g).length===1&&!q058Selected(g);}
function q058NormalizeSites(g){
 if(!q058Active(g))return false;
 const quest=q058Quest(g),flags=(quest.flags??={}),counters=(quest.counters??={}),objectives=(quest.objectives??={});
 const original=q058Sites.filter(loc=>q058Site(quest,loc));
 const legacy=!Object.hasOwn(flags,'q058ChosenSites');let changed=legacy;
 if(legacy)flags.q058ChosenSites=party(g).length!==1?[...q058Sites]:original.length===3?original:null;
 for(const loc of q058Sites){
  const id=loc+'#0',site=q058Site(quest,loc);
  if(!site){objectives[id]={loc,hp:1,max:1,kind:'Site',label:'Site'};changed=true;continue;}
  if(site.kind!=='Site'||site.label!=='Site'){site.kind=site.label='Site';changed=true;}
 }
 if(legacy||!Object.hasOwn(counters,'savedSites')){
  const candidates=q058Selected(g)||q058Sites;
  counters.savedSites=candidates.filter(loc=>q058Site(quest,loc)?.hp===0&&revealedLocationKey(g,loc)!=null).length;changed=true;
 }
 return changed;
}
function q058InteractionError(g,hero,options){
 const unit=body(g,hero);
 if(!q058Active(g)||g.phase!=='Hero Phase'||!party(g).includes(hero)||num(unit?.hp)<=0||
    (options.turnHero??g.activeHero)!==hero||g.passedHeroes32521?.[hero])return 'Defend Ashenport during your active living Hero turn in Q058.';
 return null;
}
function q058ChooseSites(g,hero,omittedId,options={}){
 q058NormalizeSites(g);
 const problem=q058InteractionError(g,hero,options);if(problem)return {error:problem};
 if(!q058NeedsChoice(g))return {error:'The Sites to defend are already set for this Quest.'};
 const quest=q058Quest(g),omitted=q058Site(quest,omittedId);
 if(!q058Sites.includes(omittedId)||!omitted||omitted.hp!==1)return {error:'Choose one unsaved Site to leave out of the city defense.'};
 const chosenSites=q058Sites.filter(loc=>loc!==omittedId);quest.flags.q058ChosenSites=chosenSites;
 log(options,'Q058: defend '+chosenSites.map(loc=>({L163:'Admiralty Hall',L164:'Tidewarden Bastion',L165:'Freewake Exchange',L166:'Beacon Chapel'}[loc])).join(', ')+'.');
 return {cost:0,chosenSites:[...chosenSites],patchChanged:true};
}
function q058SaveSiteEligibility(g,hero,args={},options={}){
 const fail=reason=>({ok:false,reason}),problem=q058InteractionError(g,hero,options);
 if(problem)return fail(problem);
 const status=q058SiteStatus(g);
 if(!status.chosenSites)return fail('Choose the three Sites you will defend first.');
 if(status.crisis>=7||status.savedSites.length>=status.required)return fail('The city defense is already decided.');
 const unit=body(g,hero),actionError=S.actionError(unit);if(actionError)return fail(actionError);
 const here=key(pos(g,hero)),loc=g.tiles?.[here]?.id,site=q058Site(q058Quest(g),loc);
 if(!here||args.tileKey!==here||args.siteId!==loc+'#0'||!status.chosenSites.includes(loc)||
    revealedLocationKey(g,loc)!==here||!site)return fail('Choose a revealed city Site in your current Location.');
 if(site.hp===0)return fail('That Site has already been saved.');
 if((g.tiles[here].enemies||[]).some(enemy=>num(enemy.hp)>0))return fail('Clear this Location of Enemies before saving its Site.');
 if(num(unit.actions)-num(unit.attackOnlyActions)<1)return fail('Saving a Site needs 1 general Action.');
 return {ok:true,siteId:args.siteId,tileKey:here,loc};
}
function q058VictoryEvidence(g){
 if(!q058Active(g)||!party(g).some(hero=>num(body(g,hero)?.hp)>0))return null;
 const {chosenSites,savedSites,required,crisis}=q058SiteStatus(g);
 if(!chosenSites||savedSites.length!==required||q058Quest(g).counters?.savedSites!==required||crisis<0||crisis>=7)return null;
 return {chosenSites,savedSites,crisis};
}
function resolveQ058Site(g,hero,args={},options={}){
 q058NormalizeSites(g);
 const eligible=q058SaveSiteEligibility(g,hero,args,options);if(!eligible.ok)return {error:eligible.reason};
 const {siteId,loc,tileKey}=eligible,quest=q058Quest(g);
 body(g,hero).actions--;quest.objectives[siteId].hp=0;quest.counters.savedSites++;
 log(options,hero+' spends 1 Action to save '+(g.tiles[tileKey].name||loc)+'.');
 return {cost:1,siteId,loc,savedSites:q058SiteStatus(g).savedSites,completed:!!q058VictoryEvidence(g),patchChanged:true};
}
const q058WaveId=crisis=>'Q058:Crisis:'+crisis;
function q058CrisisPlan(g,round){
 const status=q058SiteStatus(g),beforeCrisis=Math.max(0,Math.min(7,Math.trunc(status.crisis))),crisis=Math.min(7,beforeCrisis+1);
 const baseEnemy={2:'E090',4:'E096',6:'E104'}[crisis],quest=q058Quest(g),size=party(g).length;
 let wave=null;
 if(baseEnemy){
  const loc=status.chosenSites?.find(id=>q058Site(quest,id)?.hp===1&&revealedLocationKey(g,id)!=null);
  if(loc){
   const enemyIds=[baseEnemy];
   if(crisis===2&&size>=3||crisis===4&&size>=4)enemyIds.push(baseEnemy);
   wave={loc,tileKey:revealedLocationKey(g,loc),enemyIds};
  }
 }
 return {round,beforeCrisis,crisis,wave,failure:crisis===7&&status.savedSites.length<status.required};
}
function q058CrisisReceipt(g){return clone(q058Quest(g)?.flags?.q058CrisisPhase)||null;}
function q058EndEnemyPhase(g,options={}){
 const round=Number(g?.round);
 if(!q058Active(g)||q058NeedsChoice(g)||q058VictoryEvidence(g)||!['Enemy Phase','World Phase'].includes(g.phase)||
    !Number.isSafeInteger(round)||round<1||Number(options.round??round)!==round||
    state(g).receipts.phaseEnd!==phaseToken(g)||q058CrisisReceipt(g)?.round>=round)return {applied:false};
 const receipt=q058CrisisPlan(g,round),quest=q058Quest(g),wave=receipt.wave;
 (quest.counters??={}).crisis=receipt.crisis;(quest.flags??={}).q058CrisisPhase=receipt;
 log(options,'Q058 Crisis rises to '+receipt.crisis+'/7.');
 if(wave){
  for(const enemyId of wave.enemyIds)apply(g,{type:'spawn',sourceId:'Q058',sourceUid:q058WaveId(receipt.crisis),
   ability:'Q058.CrisisWave',key:wave.tileKey,enemyId,count:1},options);
  log(options,'Q058: a Crisis wave reaches '+(g.tiles[wave.tileKey].name||wave.loc)+'.');
 }
 return {applied:true,...receipt};
}
function q058SameReceipt(a,b){
 return !!a&&!!b&&['round','beforeCrisis','crisis','failure'].every(key=>a[key]===b[key])&&
  (a.wave===null&&b.wave===null||!!a.wave&&!!b.wave&&a.wave.loc===b.wave.loc&&a.wave.tileKey===b.wave.tileKey&&
   JSON.stringify(a.wave.enemyIds)===JSON.stringify(b.wave.enemyIds));
}
function q058ValidatePhase(before,after){
 if(!q058Active(before))return null;
 const previous=q058Quest(before),next=q058Quest(after),expected=q058CrisisPlan(before,Number(before.round));
 const terminal=(after?.campaign?.history||[]).findLast(row=>row.quest==='Q058'&&row.day===before.campaign.day&&['Completed','Failed'].includes(row.outcome));
 const proof=terminal?.q058Crisis;
 if(proof&&!q058SameReceipt(proof,expected))return 'Q058 terminal Crisis evidence does not match the completed Enemy Phase.';
 const heroes=party(before);
 if(terminal?.outcome==='Failed'&&!proof&&heroes.length&&heroes.every(hero=>body(after,hero)?.hp===0))return null;
 if(expected.failure)return terminal?.outcome==='Failed'&&q058SameReceipt(proof||q058CrisisReceipt(after),expected)?null:'Q058 must end when Crisis reaches 7 before enough Sites are saved.';
 if(terminal)return terminal.outcome==='Completed'&&q058VictoryEvidence(before)?null:'Q058 can finish only at the saved Site quota or an authored defeat.';
 if(!next||scope(before)!==scope(after)||q058NeedsChoice(before)||next.counters?.crisis!==expected.crisis||
    !q058SameReceipt(q058CrisisReceipt(after),expected))return 'Q058 Crisis must match the completed Enemy Phase.';
 if(previous.counters?.savedSites!==next.counters?.savedSites||JSON.stringify(q058Selected(before))!==JSON.stringify(q058Selected(after))||
    q058Sites.some(loc=>q058Site(previous,loc)?.hp!==q058Site(next,loc)?.hp))return 'Q058 Sites must be saved by their paid Hero Action.';
 const wave=[];
 for(const [tileKey,tile] of Object.entries(after.tiles||{}))for(const enemy of tile.enemies||[]){
  if(enemy.summonSource1074===q058WaveId(expected.crisis))wave.push([tileKey,enemyId(enemy)]);
 }
 const expectedWave=(expected.wave?.enemyIds||[]).map(id=>[expected.wave.tileKey,id]);
 if(JSON.stringify(wave)!==JSON.stringify(expectedWave))return 'Q058 Crisis reinforcements must spawn on the eligible revealed Site.';
 return null;
}
function q058Preserve(before,next){
 const quest=q058Quest(before);if(!quest)return;
 if(!q058Quest(next))next.campaign.c56Quest=clone(quest);
 const current=q058Quest(next),flags=(current.flags??={});current.objectives=clone(quest.objectives);
 const counters=(current.counters??={});
 for(const name of ['crisis','savedSites'])if(Object.hasOwn(quest.counters||{},name))counters[name]=quest.counters[name];else delete counters[name];
 for(const name of ['q058ChosenSites','q058CrisisPhase'])if(Object.hasOwn(quest.flags||{},name))flags[name]=clone(quest.flags[name]);else delete flags[name];
}
const q059Routes=['L194','L195','L196'];
const q059Flags=['q059DescentPhase','q059Deepheart','q059DefeatedGuards','q059GateClear','ghostCancelUsed'];
function q059Quest(g){
 const c=g?.campaign;
 return c?.currentQuest==='Q059'&&c.activeEvent==='WE020'&&c.c56Quest?.id==='Q059'?c.c56Quest:null;
}
function q059Active(g){
 const q=q059Quest(g),c=g?.campaign;
 return !!q&&!q.resolved&&!c.downtime&&!c.campaignEnded&&(c.questStatus?.Q059??'Available')==='Available';
}
function q059Descent(g){
 const n=q059Quest(g)?.counters?.descent;
 return Number.isInteger(n)&&n>=0&&n<=8?n:null;
}
function q059Roster(size,cancelled=false,legacy=false){
 return [...(cancelled?[]:['E104']),'E103',...(size>=3?[legacy?'E104':'E102']:[]),...(size>=4?['E103']:[])];
}
function q059Deepheart(g){
 const gate=q059Quest(g)?.flags?.q059Deepheart;
 if(!gate||revealedLocationKey(g,'L197')!==gate.tileKey||!Number.isInteger(gate.descent)||gate.descent<0||gate.descent>=8||
    !Number.isInteger(gate.round)||gate.round<1||![1,2,3,4].includes(gate.partySize)||!Array.isArray(gate.guardIds)||
    gate.guardIds.some(id=>typeof id!=='string'||!id)||new Set(gate.guardIds).size!==gate.guardIds.length)return null;
 const roster=q059Roster(gate.partySize,gate.ghostFleetCancelled===true,gate.legacy===true);
 if(gate.guardIds.length!==roster.length||JSON.stringify(gate.enemyIds)!==JSON.stringify(roster))return null;
 return gate;
}
function q059GuardUid(g,en){
 const ids=q059Quest(g)?.flags?.q059Deepheart?.guardIds;
 if(!Array.isArray(ids)||!en||en.summoned1074)return null;
 return ids.find(id=>en.enemyUid1074===id||en.roomEnemyId3301===id)||null;
}
function q059IsGuard(g,en){return !!q059GuardUid(g,en)}
function q059GateOccupied(g,tileKey){return (g.tiles?.[tileKey]?.enemies||[]).some(en=>num(en.hp)>0)}
function q059GateHeroPresent(g,tileKey){return party(g).some(h=>num(body(g,h)?.hp)>0&&key(pos(g,h))===tileKey)}
function q059GuardAlive(g,id){
 return Object.values(g?.tiles||{}).some(tile=>(tile.enemies||[]).some(en=>num(en.hp)>0&&(en.enemyUid1074===id||en.roomEnemyId3301===id)));
}
function q059ClearedRoster(g,gate){
 const defeats=q059Quest(g)?.flags?.q059DefeatedGuards;
 return Array.isArray(defeats)&&defeats.length===gate.guardIds.length&&new Set(defeats).size===defeats.length&&
  gate.guardIds.every(id=>defeats.includes(id)&&!q059GuardAlive(g,id));
}
function q059RecordClear(g){
 const gate=q059Deepheart(g),descent=q059Descent(g),flags=q059Quest(g)?.flags;
 if(!q059Active(g)||!gate||descent===null||flags.q059GateClear||!q059ClearedRoster(g,gate)||q059GateOccupied(g,gate.tileKey))return false;
 flags.q059GateClear={tileKey:gate.tileKey,descent,round:g.round,guardIds:[...gate.guardIds],swiftDescent:descent<=5};
 return true;
}
function q059RecordDefeat(g,en){
 if(!q059Active(g)||en?.hp!==0)return;
 const id=q059GuardUid(g,en);
 if(id){const defeats=(q059Quest(g).flags.q059DefeatedGuards??=[]);if(!defeats.includes(id))defeats.push(id)}
 q059RecordClear(g);
}
function q059DeepheartClear(g){
 const gate=q059Deepheart(g),proof=q059Quest(g)?.flags?.q059GateClear;
 if(!gate||!proof||proof.tileKey!==gate.tileKey||!q059ClearedRoster(g,gate)||!Number.isInteger(proof.descent)||
    proof.descent<gate.descent||proof.descent>8||proof.swiftDescent!==(proof.descent<=5)||!Number.isInteger(proof.round)||
    proof.round<gate.round||JSON.stringify(proof.guardIds)!==JSON.stringify(gate.guardIds))return null;
 return clone(proof);
}
function q059VictoryEvidence(g){
 if(!q059Active(g))return null;
 const clear=q059DeepheartClear(g);
 return clear&&q059GateHeroPresent(g,clear.tileKey)&&!q059GateOccupied(g,clear.tileKey)?clear:null;
}
function q059RevealDeepheart(g,tileKey,options={}){
 const flags=q059Quest(g)?.flags,descent=q059Descent(g),size=party(g).length;
 if(!q059Active(g)||!flags||!tileKey||revealedLocationKey(g,'L197')!==tileKey||flags.q059Deepheart||descent===null||descent>=8||size<1||size>4)return {changed:false};
 const tile=g.tiles[tileKey];
 if((tile.enemies||[]).some(en=>!en.summoned1074&&['E102','E103','E104'].includes(enemyId(en))))return {changed:false};
 const cancelled=!flags.ghostCancelUsed&&hasQuestItem(g,'LT181'),enemyIds=q059Roster(size,cancelled),first=(tile.enemies||[]).length;
 const base={type:'spawn',sourceId:'Q059',sourceUid:'Q059:Deepheart',key:tileKey,count:1,ability:'Q059.DeepheartGuard'};
 for(const id of enemyIds)apply(g,{...base,enemyId:id},options);
 const guardIds=tile.enemies.slice(first).map(en=>uid(g,en));
 flags.q059Deepheart={tileKey,descent,round:g.round,partySize:size,guardIds,enemyIds,ghostFleetCancelled:cancelled};
 flags.q059DefeatedGuards=[];
 (flags.revealed??={}).L197=true;
 if(cancelled){flags.ghostCancelUsed=true;log(options,'The Ghost Fleet Pennant cancels the first Deepheart reinforcement.')}
 log(options,'Q059: the Deepheart Gate defenders are revealed.');
 return {changed:true,guardIds:[...guardIds],enemyIds:[...enemyIds],ghostFleetCancelled:cancelled};
}
function q059RecoverDeepheart(g){
 const flags=q059Quest(g)?.flags,tileKey=revealedLocationKey(g,'L197'),descent=q059Descent(g),size=party(g).length;
 if(!q059Active(g)||!flags?.revealed?.L197||!tileKey||flags.q059Deepheart||descent===null||descent>=8||size<1||size>4)return false;
 const roster=q059Roster(size,false,true),available=(g.tiles[tileKey].enemies||[]).filter(en=>
  !en.summoned1074&&roster.includes(enemyId(en))&&Number.isFinite(en.hp)&&en.hp>=0);
 if(available.length!==roster.length)return false;
 const guards=[];
 for(const id of roster){const en=available.find(enemy=>enemyId(enemy)===id&&!guards.includes(enemy));if(!en)return false;guards.push(en)}
 const guardIds=guards.map(en=>uid(g,en));
 if(new Set(guardIds).size!==guardIds.length)return false;
 flags.q059Deepheart={tileKey,descent,round:g.round,partySize:size,guardIds,enemyIds:roster,ghostFleetCancelled:false,legacy:true};
 flags.q059DefeatedGuards=guards.filter(en=>en.hp===0).map(en=>uid(g,en));
 q059RecordClear(g);
 return true;
}
function q059CrushedPieces(g){
 const store=g?.enemyRules1074;
 return (store?.scope===scope(g)?store.pieces||[]:[]).filter(piece=>piece.sourceId==='Q059'&&piece.kind==='Crushed'&&piece.active!==false);
}
function q059PlaceCrushed(g,key,id){
 return apply(g,{type:'piece',kind:'Crushed',id,key,sourceId:'Q059',sourceUid:id,ability:'Q059.CrushedRoute'});
}
function q059RecoverCrushed(g){
 if(!q059Active(g))return false;
 let changed=false;
 for(const [tileKey,tile] of Object.entries(g.tiles||{})){
  if(!tile.c56Crushed||tile.enemyCrushed1074||!q059Routes.includes(tile.id)||revealedLocationKey(g,tile.id)!==tileKey)continue;
  delete tile.c56Crushed;
  q059PlaceCrushed(g,tileKey,'Q059-Crushed-legacy:'+tileKey);changed=true;
 }
 return changed;
}
function revealedDistances(g,start){
 const distance=new Map(),queue=[];
 if(g.tiles?.[start]){distance.set(start,0);queue.push(start)}
 for(let i=0;i<queue.length;i++)for(const edge of edges(g,queue[i])){
  const tile=g.tiles[edge.key];
  if(edge.blocked||edge.fractured||distance.has(edge.key)||tile.revealed===false||tile.unrevealed||tile.faceDown)continue;
  distance.set(edge.key,distance.get(queue[i])+1);queue.push(edge.key);
 }
 return distance;
}
const q047RouteIds=['L156','L157','L158','L159'];
function q045Treant(g,en){
 const c=g.campaign;
 return c?.currentQuest==='Q045'&&c.activeEvent==='WE015'&&c.c34Quest?.flags?.revealed?.L155===true&&
  enemyId(en)==='E084'&&!en.summoned1074;
}
function q045Victory(g,{settled=false}={}){
 const c=g?.campaign,q=c?.c34Quest;
 if(c?.currentQuest!=='Q045'||c.activeEvent!=='WE015'||q?.id!=='Q045'||!q.flags?.revealed?.L155||!revealedLocationKey(g,'L155')||
    !settled&&(c.downtime||c.campaignEnded||(c.questStatus?.Q045??'Available')!=='Available')||
    !party(g).some(h=>num(body(g,h)?.hp)>0))return false;
 const roots=Object.values(q.objectives||{}),enemies=Object.values(g.tiles).flatMap(tile=>tile.enemies||[]).filter(en=>q045Treant(g,en));
 const defeat=g.enemyRules1074?.scope===scope(g)&&g.enemyRules1074.q045TreantDefeat;
 const recordedDefeat=defeat||enemies.some(en=>en.hp===0)||c.defeatedEnemyNames?.includes('Cathedral Treant');
 return roots.length===(party(g).length===1?3:4)&&roots.every(root=>root.loc==='L155'&&root.hp===0)&&
  !!recordedDefeat&&!enemies.some(en=>num(en.hp)>0);
}
function q024Quest(g){
 const c=g?.campaign,q=c?.genericQuest;
 return c?.currentQuest==='Q024'&&c.activeEvent==='WE008'&&q?.id==='Q024'?q:null;
}
function q024Active(g){
 const q=q024Quest(g),c=g?.campaign;
 return !!q&&!q.resolved&&!c.downtime&&!c.campaignEnded&&(c.questStatus?.Q024??'Available')==='Available';
}
function q024WardHealth(g){
 const q=q024Quest(g),counters=q?.counters;
 if(!counters||!Number.isSafeInteger(counters.wardHp)||counters.wardHp<0||counters.wardHp>8)return null;
 if(Array.isArray(counters.wardHealth)){
  const wards=counters.wardHealth;
  if(wards.length>4||wards.some(hp=>!Number.isSafeInteger(hp)||hp<0||hp>2)||
     wards.reduce((total,hp)=>total+hp,0)!==counters.wardHp||
     wards.filter(hp=>hp>0).length!==counters.wards)return null;
  return wards;
 }
 // Early Campaign II saves recorded only total Health. Reconstruct the first
 // damaged Ward and the remaining full Wards from the same printed maximum.
 const max=g.campaign.c2SavedDistricts?.["Scholar's Row"]===true?1:2;
 const total=counters.wardHp, count=Math.ceil(total/max);
 if(count>4||counters.wards!=null&&counters.wards!==count)return null;
 return Array.from({length:count},(_,i)=>i===0&&total%max?total%max:max);
}
function q024DamageWard(g,hero,{tileKey,turnHero=g?.activeHero,pending=false,commandId,...options}={}){
 const q=q024Quest(g),wards=q024WardHealth(g),unit=body(g,hero),site=revealedLocationKey(g,'L087');
 if(!q024Active(g)||g.phase!=='Hero Phase'||hero!==turnHero||!party(g).includes(hero)||!(num(unit?.hp)>0))
  return {error:'Only the living active Hero can damage a Crown Ward.'};
 if(pending)return {error:'Resolve the current effect before damaging a Crown Ward.'};
 const blocked=S.actionError(unit);
 if(blocked)return {error:blocked};
 if(!site||tileKey!==site||key(pos(g,hero))!==site)return {error:'Go to the revealed Veiled Sanctum to damage a Crown Ward.'};
 const index=wards?.findIndex(hp=>hp>0);
 if(index==null||index<0)return {error:'There is no remaining Crown Ward at this Location.'};
 if(Number(unit.actions||0)-Number(unit.attackOnlyActions||0)<1)return {error:'Damaging a Crown Ward requires 1 general Action.'};
 const health=[...wards];health[index]--;
 const wardHp=health.reduce((total,hp)=>total+hp,0);
 Object.assign(q.counters,{wardHp,wardHealth:health,wards:health.filter(hp=>hp>0).length});
 unit.actions--;
 const applied=[];
 if(!wardHp){
  for(const row of all(g).filter(row=>enemyId(row.en)==='E045')){
   const enemy=row.en,before=enemy.hp;
   const hit=damageEnemy(g,enemy,3,{attackerId:hero,attackerKind:'hero',eventId:commandId?commandId+':'+row.uid:null,
    isAttack:false,damageType:'True',equipmentRider1061:true},{...options,deepWounds:false});
   applied.push({enemyId:enemy.roomEnemyId3301||row.uid,hpBefore:before,hpAfter:enemy.hp,damage:hit.damage,removed:hit.defeated});
   if(hit.defeated&&g.roomAuthority3300)row.t.enemies=row.t.enemies.filter(figure=>figure!==enemy);
  }
  log(options,'Last Crown Ward destroyed: all Veilspawn suffer 3 damage.');
 }else log(options,'Crown Ward damaged; '+wardHp+' total Health remains.');
 return {changed:true,cost:1,wardHp,wards:q.counters.wards,enemyDamage:applied,enemyChanged1074:applied.length>0};
}
function q024SovereignFigures(g){
 return Object.entries(g.tiles||{}).flatMap(([key,t])=>(t.enemies||[]).filter(en=>enemyId(en)==='E050'&&
  !en.summoned1074&&!en.encounterToken).map(en=>({key,t,en,uid:uid(g,en)})));
}
function q024SovereignTarget(g,enemy,{followsHale=false}={}){
 const q=q024Quest(g),site=revealedLocationKey(g,'L087');
 if(!q024Active(g)||!site)return null;
 const figures=q024SovereignFigures(g).filter(row=>num(row.en.hp)>0);
 if(figures.length!==1||enemy&&figures[0].en!==enemy)return null;
 const found=figures[0],proof=q.flags?.q024Sovereign1061;
 if(proof)return proof.uid===found.uid&&proof.site===site?proof:null;
 if(!followsHale&&found.key!==site||all(g).some(figure=>enemyId(figure.en)==='E049'&&!figure.en.summoned1074))return null;
 return {uid:found.uid,site};
}
function q024BindSovereign(g,row,options){
 const proof=q024SovereignTarget(g,row?.en,options);
 if(!proof)return null;
 return (q024Quest(g).flags??={}).q024Sovereign1061=proof;
}
function q024RecordSovereign(g,proof){
 if(!proof||!q024WardHealth(g)?.every(hp=>hp===0))return;
 const q=q024Quest(g);
 if(q&&q.counters.wardHp===0&&!q.flags.q024SovereignDefeat1061){
  q.flags.q024SovereignDefeat1061={...proof,round:Number(g.round||1)};
 }
}
function q024SovereignVictory(g,{settled=false}={}){
 const q=q024Quest(g),proof=q?.flags?.q024SovereignDefeat1061,site=revealedLocationKey(g,'L087');
 return !!(q&&(settled||q024Active(g))&&site&&proof?.site===site&&Number.isSafeInteger(proof.round)&&proof.round>0&&
  proof.uid===q.flags.q024Sovereign1061?.uid&&q024WardHealth(g)?.every(hp=>hp===0)&&
  !q024SovereignFigures(g).some(row=>num(row.en.hp)>0)&&
  !all(g).some(row=>enemyId(row.en)==='E049'&&!row.en.summoned1074)&&party(g).some(h=>num(body(g,h)?.hp)>0));
}
function q024LegacySovereign(g){
 const q=q024Quest(g),site=revealedLocationKey(g,'L087');
 if(!q024Active(g)||!site||q.flags?.q024SovereignDefeat1061)return false;
 const figures=q024SovereignFigures(g);
 if(figures.length===1&&figures[0].key===site&&figures[0].en.hp===0&&q.flags?.sovereignSurge===true&&
    q024WardHealth(g)?.every(hp=>hp===0)){
  q.flags.q024Sovereign1061={uid:figures[0].uid,site};
  q024RecordSovereign(g,q.flags.q024Sovereign1061);
  return true;
 }
 return !!q024BindSovereign(g);
}
function q024ClearSeed(g){
 const flags=q024Quest(g)?.flags;
 if(flags){delete flags.q024Sovereign1061;delete flags.q024SovereignDefeat1061;}
}
function q024Preserve(before,after,{freshAttempt=false,phaseResult=false}={}){
 const prior=q024Quest(before);
 if(freshAttempt||!prior||after?.campaign?.currentQuest!=='Q024'||after.campaign.activeEvent!=='WE008'||
    stormwovenScope(before)!==stormwovenScope(after))return;
 if(!q024Quest(after))after.campaign.genericQuest=clone(prior);
 const next=q024Quest(after);
 next.counters??={}; next.flags??={};
 for(const field of ['wardHp','wardHealth','wards']){
  if(Object.hasOwn(prior.counters||{},field))next.counters[field]=clone(prior.counters[field]);
  else delete next.counters[field];
 }
 for(const field of ['q024Sovereign1061','q024SovereignDefeat1061']){
  const from=prior.flags?.[field];
  if(from)next.flags[field]=clone(from);
  else if(!phaseResult)delete next.flags[field];
 }
}
function q024ValidatePhase(before,after,confirmedDefeat){
 const prior=q024Quest(before),next=q024Quest(after);
 if(!q024Active(before))return null;
 if(!next)return 'Keep the active Veiled Sanctum objectives through this phase.';
 if(!q024WardHealth(after)||JSON.stringify(q024WardHealth(before))!==JSON.stringify(q024WardHealth(after)))
  return 'Only the paid Crown Ward action may change Crown Ward Health.';
 const priorProof=prior.flags?.q024SovereignDefeat1061,proof=next.flags?.q024SovereignDefeat1061;
 if(priorProof)return JSON.stringify(priorProof)===JSON.stringify(proof)?null:'Retain the confirmed Veiled Sovereign defeat.';
 if(!proof){
  const active=q024SovereignFigures(before).find(row=>num(row.en.hp)>0);
  if(active&&!q024SovereignFigures(after).some(row=>row.uid===active.uid&&num(row.en.hp)>0))
   return 'The phase must retain the living Veiled Sovereign or record its verified defeat.';
  return null;
 }
 const known=q024SovereignFigures(before).find(row=>row.uid===proof.uid&&num(row.en.hp)>0);
 if(!known||confirmedDefeat?.uid!==known.uid||confirmedDefeat.hpBefore!==Number(known.en.hp)||
    proof.site!==revealedLocationKey(before,'L087')||proof.round!==Number(before.round)||
    (prior.flags?.q024Sovereign1061?.uid??(known.key===proof.site?known.uid:null))!==proof.uid||
    !q024SovereignVictory(after,{settled:true}))return 'The phase did not establish the actual Veiled Sovereign defeat.';
 return null;
}

const bossRewardSpecs={
 Q051:{event:'WE017',location:'L176',boss:'E097',defeat:'q051BellKeeperDefeat'},
 Q063:{event:'WE021',location:'L215',boss:'E115',defeat:'q063SeerDefeat'},
 Q069:{event:'WE023',location:'L227',boss:'E123',defeat:'q069ColossusDefeat'}
};
function bossRewardSpec(g){
 const c=g?.campaign,quest=c?.currentQuest,q=c?.c56Quest,spec=bossRewardSpecs[quest];
 return spec&&c.activeEvent===spec.event&&q?.id===quest&&q.flags?.revealed?.[spec.location]===true?spec:null;
}
function isRewardBoss(spec,en){return !!spec&&enemyId(en)===spec.boss&&!en.summoned1074}
function bossRewardVictory(g,quest,{settled=false}={}){
 const c=g?.campaign,q=c?.c56Quest,spec=bossRewardSpec(g);
 if(c?.currentQuest!==quest||!spec||!revealedLocationKey(g,spec.location)||
    !settled&&(c.downtime||c.campaignEnded||(c.questStatus?.[quest]??'Available')!=='Available')||
    !party(g).some(h=>num(body(g,h)?.hp)>0))return false;
 const objectives=Object.values(q.objectives||{});
 const enemies=Object.values(g.tiles).flatMap(tile=>tile.enemies||[]).filter(en=>isRewardBoss(spec,en));
 const proof=g.enemyRules1074?.scope===scope(g)&&g.enemyRules1074[spec.defeat];
 const defeated=proof||enemies.some(en=>en.hp===0)||c.defeatedEnemyNames?.includes(C.byId[spec.boss].name);
 if(!defeated||enemies.some(en=>num(en.hp)>0))return false;
 if(quest==='Q069'){
  const health=covenantHealth(g);
  return !!health&&Object.entries(health).every(([id,hp])=>hp===0&&revealedLocationKey(g,id.split('#')[0])!=null);
 }
 return objectives.length===(party(g).length===1?2:3)&&objectives.every(objective=>objective.loc===spec.location&&objective.hp===0);
}
const q051Victory=(g,options)=>bossRewardVictory(g,'Q051',options);
const q063Victory=(g,options)=>bossRewardVictory(g,'Q063',options);
const q069Victory=(g,options)=>bossRewardVictory(g,'Q069',options);
const finalObjectiveAttackSpecs={
 Q051:{...bossRewardSpecs.Q051,op:'Q051_FINAL_BELL_LOCK_1074',ability:'Q051.FinalBellLock',field:'q051FinalBell1061',
  objectiveField:'lockId',label:'Bell Lock',site:'Bell Vault',attacker:'Bell-Keeper'},
 Q063:{...bossRewardSpecs.Q063,op:'Q063_FINAL_SOLAR_SEAL_1074',ability:'Q063.FinalSolarSeal',field:'q063FinalSeal1061',
  objectiveField:'sealId',label:'Solar Seal',site:'Tomb of Kings',attacker:'Cinder Seer'},
 Q066:{event:'WE022',location:'L223',boss:'E120',op:'Q066_FINAL_MIRROR_WARD_1074',ability:'Q066.FinalMirrorWard',field:'q066FinalWard1061',
  objectiveField:'wardId',label:'Mirror Ward',site:'Palace of Noon or Hall of Mirrors',attacker:'Vizier',
  objectives:{'L223#0':'L223','L223#1':'L223','L224#0':'L224'}},
};
function finalObjectiveAttackSpec(g){return finalObjectiveAttackSpecs[g?.campaign?.currentQuest]||null}
function isFinalObjectiveAttack(effect){
 const spec=finalObjectiveAttackSpecs[effect?.sourceId];
 return !!spec&&effect.type==='immediateActivation'&&effect.ability===spec.ability;
}
function scaledQ051BellLocks(g,spec){
 return spec===finalObjectiveAttackSpecs.Q051&&party(g).length===1&&
  Object.keys(g.campaign?.c56Quest?.objectives||{}).length===2;
}
function finalObjectiveAttackObjectives(g,spec){
 const count=scaledQ051BellLocks(g,spec)?2:3;
 return spec.objectives||Object.fromEntries(Array.from({length:count},(_,index)=>[spec.location+'#'+index,spec.location]));
}
function finalObjectiveAttackTarget(g,{tileKey,objectiveId}={}){
 const campaign=g?.campaign,quest=campaign?.c56Quest,spec=finalObjectiveAttackSpec(g),id=campaign?.currentQuest;
 if(!spec||campaign.activeEvent!==spec.event||quest?.id!==id||quest.resolved||
    campaign.downtime||campaign.campaignEnded||(campaign.questStatus?.[id]??'Available')!=='Available')return null;
 const objectives=quest.objectives,authored=finalObjectiveAttackObjectives(g,spec);
 const bossKey=revealedLocationKey(g,spec.location),objectiveLocation=authored[objectiveId];
 if(!Object.hasOwn(authored,objectiveId)||!quest.flags?.revealed?.[spec.location]||!bossKey||
    !quest.flags?.revealed?.[objectiveLocation]||!tileKey||tileKey!==revealedLocationKey(g,objectiveLocation)||
    Object.keys(objectives||{}).length!==Object.keys(authored).length||!Object.entries(authored).every(([key,location])=>
     objectives[key]?.loc===location&&objectives[key].max===2&&objectives[key].hp===(key===objectiveId?1:0)))return null;
 // The legacy ordinal counts paid Wards. Project removal for an older save with the aid still on a standing first Ward.
 if(id==='Q066'&&(q066WardRemoved(g)||objectiveId==='L223#0'&&
    (objectives[objectiveId].removedByLT187===true||hasQuestItem(g,'LT187'))))return null;
 const live=all(g),bosses=live.filter(row=>row.key===bossKey&&isRewardBoss(spec,row.en));
 return bosses.length===1&&live.every(row=>row.key!==tileKey||row===bosses[0])?bosses[0]:null;
}
function finalObjectiveAttackReceipt(g){
 const spec=finalObjectiveAttackSpec(g),store=g?.enemyRules1074;
 return spec&&store?.scope===scope(g)?store[spec.field]:null;
}
function payFinalObjectiveAttack(g,hero,args={},{commandId,op,turnHero=g.activeHero,log:logger}={}){
 const spec=finalObjectiveAttackSpec(g),bodyHero=body(g,hero);
 if(spec?.op!==op||!spec)return {error:'Choose the final objective for the current Quest.'};
 const {tileKey}=args,objectiveId=args[spec.objectiveField];
 const target=finalObjectiveAttackTarget(g,{tileKey,objectiveId});
 if(g.phase!=='Hero Phase'||hero!==turnHero||!party(g).includes(hero)||num(bodyHero?.hp)<=0||g.passedHeroes32521?.[hero])
  return {error:`Use the active living Hero’s turn to damage the final ${spec.label}.`};
 const blocked=S.actionError(bodyHero);
 if(blocked)return {error:blocked};
 if(!target?.en.roomEnemyId3301||key(pos(g,hero))!==tileKey||!commandId||finalObjectiveAttackReceipt(g))
  return {error:`Choose the final ${spec.label} at the revealed ${spec.site} with the living ${spec.attacker}.`};
 if(num(bodyHero.actions)-num(bodyHero.attackOnlyActions)<1)return {error:`Damaging the final ${spec.label} needs 1 general Action.`};
 const store=state(g),enemyId=target.en.roomEnemyId3301;
 const result={cost:1,tileKey,[spec.objectiveField]:objectiveId,beforeHp:1,afterHp:0,enemyId,patchChanged:true,
  ...(target.key!==tileKey?{attackTileKey:target.key}:{})};
 bodyHero.actions--;
 g.campaign.c56Quest.objectives[objectiveId].hp=0;
 store[spec.field]={commandId,hero,round:g.round,result:clone(result)};
 if(scaledQ051BellLocks(g,spec)){
  logger?.(`${hero} spends 1 Action to destroy the final ${spec.label}.`);
  const label='Q051 second Bell Lock surge';
  const damage=S.heroDamage(g,hero,1,{damageSource1061:label,log:logger});
  logger?.(`${label}: ${hero} suffers ${damage} Damage.`);
  if(num(bodyHero.hp)<=0){
   S.markHeroDefeated(g,hero);
   bodyHero.actions=0;
   return result;
  }
  logger?.(`${target.en.name} attacks immediately.`);
 }else logger?.(`${hero} spends 1 Action to destroy the final ${spec.label}. ${target.en.name} attacks immediately.`);
 store.pending.push({id:spec.ability+':'+enemyId,type:'immediateActivation',sourceId:g.campaign.currentQuest,ability:spec.ability,
  sourceUid:enemyId,targetUid:enemyId,key:target.key,round:g.round,actor:hero});
 return result;
}
function finalObjectiveAttackPhaseError(before,next,effect){
 if(!isFinalObjectiveAttack(effect))return null;
 const spec=finalObjectiveAttackSpecs[effect.sourceId],stored=finalObjectiveAttackReceipt(before),after=finalObjectiveAttackReceipt(next);
 if(!stored||JSON.stringify(stored)!==JSON.stringify(after)||
    JSON.stringify(before.campaign.c56Quest?.objectives)!==JSON.stringify(next.campaign.c56Quest?.objectives))
  return `Keep the exact paid final ${spec.label} and its receipt through the Attack.`;
 const boss=find(next,effect.targetUid,false);
 if(boss&&boss.key!==effect.key)return `The ${spec.attacker} does not move during the final ${spec.label} Attack.`;
 return null;
}
const isQ051FinalBellAttack=effect=>effect?.sourceId==='Q051'&&isFinalObjectiveAttack(effect);
function paidQ051FinalBellAttack(g,en,effect){
 if(!isQ051FinalBellAttack(effect)||g.campaign?.currentQuest!=='Q051')return false;
 const receipt=finalObjectiveAttackReceipt(g),row=find(g,en,false),id=en.roomEnemyId3301;
 return !!id&&!!receipt&&receipt.round===effect.round&&receipt.hero===effect.actor&&
  receipt.result.enemyId===id&&effect.targetUid===id&&row?.key===effect.key&&
  effect.key===(receipt.result.attackTileKey||receipt.result.tileKey);
}
function soloQ051FinalBellAttack(g,en,lockId){
 const {campaign}=g,quest=campaign?.c56Quest,spec=finalObjectiveAttackSpecs.Q051;
 if(typeof lockId!=='string'||campaign?.currentQuest!=='Q051'||campaign.activeEvent!==spec.event||quest?.id!=='Q051'||
    !quest.flags?.revealed?.[spec.location]||!isRewardBoss(spec,en))return false;
 const location=revealedLocationKey(g,spec.location),locks=quest.objectives,authored=finalObjectiveAttackObjectives(g,spec);
 return !!location&&find(g,en,false)?.key===location&&Object.keys(locks||{}).length===Object.keys(authored).length&&
  Object.hasOwn(authored,lockId)&&Object.entries(authored).every(([id,loc])=>locks[id]?.loc===loc&&locks[id].max===2&&locks[id].hp===0);
}
const q051FinalBellTarget=(g,{tileKey,lockId}={})=>g?.campaign?.currentQuest==='Q051'?finalObjectiveAttackTarget(g,{tileKey,objectiveId:lockId}):null;
const q051FinalBellReceipt=g=>g?.campaign?.currentQuest==='Q051'?finalObjectiveAttackReceipt(g):null;
const q051PayFinalBell=(g,hero,args,options)=>payFinalObjectiveAttack(g,hero,args,{...options,op:finalObjectiveAttackSpecs.Q051.op});
const q051FinalBellPhaseError=(before,next,effect)=>isQ051FinalBellAttack(effect)?finalObjectiveAttackPhaseError(before,next,effect):null;
function q047Quest(g){
 const c=g?.campaign;
 return c?.currentQuest==='Q047'&&c.activeEvent==='WE016'&&c.c34Quest?.id==='Q047'?c.c34Quest:null;
}
function q047Active(g){
 const q=q047Quest(g),c=g?.campaign;
 return !!q&&!q.resolved&&!c.downtime&&!c.campaignEnded&&(c.questStatus?.Q047??'Available')==='Available';
}
function q047Store(g){
 const store=g?.enemyRules1074;
 return store?.scope===scope(g)?store:null;
}
function q047PursuitReceipt(g){return clone(q047Store(g)?.q047Pursuit?.phase)||null}
function q047Chokes(g){
 return (q047Store(g)?.pieces||[]).filter(p=>p.sourceId==='Q047'&&p.kind==='Choked'&&p.active!==false);
}
function q047Occupied(g,tileKey){return party(g).some(h=>num(body(g,h)?.hp)>0&&key(pos(g,h))===tileKey)}
function q047TrailingSite(g,used){
 const depth=revealedDistances(g,revealedLocationKey(g,'L156'));
 const lead=party(g).filter(h=>num(body(g,h)?.hp)>0).map(h=>key(pos(g,h)))
  .filter(k=>depth.has(k)).sort((a,b)=>depth.get(b)-depth.get(a)||a.localeCompare(b))[0];
 if(!lead)return null;
 const backwards=revealedDistances(g,lead),leadingDepth=depth.get(lead);
 return [...depth].filter(([k,d])=>q047RouteIds.includes(g.tiles[k].id)&&!used.has(k)&&d<leadingDepth&&
  d+backwards.get(k)===leadingDepth).sort((a,b)=>a[1]-b[1]||a[0].localeCompare(b[0]))[0]?.[0]??null;
}
function q047Waiting(g){return clone(q047Store(g)?.q047Pursuit?.waiting)||{}}
function q047Plan(before,board,roundEnd){
 const round=Number(before.round),prior=Math.max(0,Math.min(8,Math.trunc(num(q047Quest(before).counters?.pursuit))));
 const advanced=roundEnd&&prior<8&&(party(before).length!==1||round%2===1),pursuit=prior+Number(advanced);
 const waiting=q047Waiting(before),chokes=q047Chokes(before);
 const used=new Set([...chokes.map(p=>p.key),...Object.values(waiting).map(p=>p.key)]);
 const tileKey=advanced&&[2,4,6].includes(pursuit)?q047TrailingSite(board,used):null;
 if(tileKey!==null)waiting[pursuit]={key:tileKey,loc:board.tiles[tileKey].id};
 const ready=Object.entries(waiting).flatMap(([threshold,route])=>{
  if(revealedLocationKey(board,route.loc)!==route.key||q047Occupied(board,route.key))return [];
  delete waiting[threshold];return [{...route,id:'Q047-Pursuit-Choked-'+threshold}];
 });
 return {waiting,ready,phase:roundEnd?{round,prior,pursuit,advanced,tileKey,
  failure:pursuit===8&&!revealedLocationKey(board,'L160')}:q047PursuitReceipt(before)};
}
function q047CommitPlan(g,plan,options){
 const store=state(g);
 store.q047Pursuit={waiting:plan.waiting,phase:plan.phase};
 for(const route of plan.ready){
  apply(g,{type:'piece',kind:'Choked',...route,sourceId:'Q047',sourceUid:route.id,ability:'Q047.BriarPursuit'});
  log(options,'Q047: '+g.tiles[route.key].name+' becomes Choked. Entering or leaving costs 1 additional Action.');
 }
}
function q047ReleasePendingChokes(g,options){
 if(!q047Active(g)||!Object.keys(q047Store(g)?.q047Pursuit?.waiting||{}).length)return;
 const plan=q047Plan(g,g,false);
 if(plan.ready.length)q047CommitPlan(g,plan,options);
}
function q047EndEnemyPhase(g,options={}){
 const round=g?.round;
 if(!q047Active(g)||!['Enemy Phase','World Phase'].includes(g.phase)||!Number.isSafeInteger(round)||round<1||
    q047Store(g)?.receipts.phaseEnd!==phaseToken(g)||q047PursuitReceipt(g)?.round>=round)return null;
 const plan=q047Plan(g,g,true);
 (q047Quest(g).counters??={}).pursuit=plan.phase.pursuit;
 if(plan.phase.advanced)log(options,'Q047 Pursuit rises to '+plan.phase.pursuit+'/8.');
 q047CommitPlan(g,plan,options);
 return plan.phase;
}
function q047ValidatePhase(before,after,{roundEnd=true}={}){
 if(!q047Active(before))return null;
 const end=(after?.campaign?.history||[]).findLast(row=>row.quest==='Q047'&&row.day===before.campaign.day);
 if(end?.outcome==='Failed'&&!party(after).some(h=>num(body(after,h)?.hp)>0)&&!end.q047Pursuit)return null;
 const plan=q047Plan(before,after,roundEnd),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 if(roundEnd&&end?.outcome==='Failed'&&end.q047Pursuit){
  const expected=q047Plan(before,before,true).phase;
  return expected.failure&&same(end.q047Pursuit,expected)?null:'Q047 failure requires reaching Pursuit 8 before revealing the Hollow Rootheart.';
 }
 if(roundEnd&&plan.phase.failure)return 'Q047 must fail at Pursuit 8 before the Hollow Rootheart is revealed.';
 if(end?.outcome==='Completed'&&revealedLocationKey(after,'L160')&&q047Occupied(after,revealedLocationKey(after,'L160'))&&
    !(after.tiles[revealedLocationKey(after,'L160')].enemies||[]).some(en=>num(en.hp)>0))return null;
 if(end||!q047Active(after)||scope(before)!==scope(after)||!same(q047PursuitReceipt(after),plan.phase)||
    q047Quest(after).counters?.pursuit!==(roundEnd?plan.phase.pursuit:q047Quest(before).counters?.pursuit))
  return 'Q047 Pursuit must match the completed Enemy Phase.';
 const expected=[...q047Chokes(before),...plan.ready].map(({id,key,loc})=>[id,key,loc]);
 const actual=q047Chokes(after).map(({id,key,loc})=>[id,key,loc]);
 if(!same(q047Waiting(after),plan.waiting)||!same(expected,actual)||expected.some(([,key,loc])=>
  after.tiles?.[key]?.id!==loc||after.tiles[key].c34Choked!==true||after.tiles[key].enemyChoked1074!==true))
  return 'Q047 Choked Locations must match the Pursuit milestones and the trailing route.';
 const waivedBefore=q047Store(before)?.markerReceipts?.heartseedCoreRoute;
 const waivedAfter=q047Store(after)?.markerReceipts?.heartseedCoreRoute;
 if(!same(waivedBefore,waivedAfter)){
  const {hero,from,to}=waivedAfter||{};
  const waiver=M.movementCost(before,hero,from,to,q047Chokes(before)).waiver;
  if(!waiver||!same(waiver,waivedAfter)||key(pos(before,hero))!==from||key(pos(after,hero))!==to||
     !openRevealedConnection(before,from,to))return 'The Heartseed Core can waive only the first Choked route penalty on an actual voluntary Move.';
 }
 return null;
}
function q047Preserve(before,next){
 const prior=q047Quest(before);
 if(!prior)return;
 if(!q047Quest(next))next.campaign.c34Quest=clone(prior);
 const quest=q047Quest(next);
 (quest.counters??={}).pursuit=prior.counters?.pursuit??0;
 const byKey=new Map(q047Chokes(before).map(p=>[p.key,p.loc]));
 for(const [tileKey,tile] of Object.entries(next.tiles||{})){
  if(byKey.get(tileKey)===tile.id){tile.c34Choked=true;tile.enemyChoked1074=true;}
  else{delete tile.c34Choked;delete tile.enemyChoked1074;}
 }
}
function q059CrushedSite(g,prior=g){
 const fromStart=revealedDistances(g,revealedLocationKey(g,'L194'));
 const heroes=party(g).filter(h=>num(body(g,h)?.hp)>0).map(h=>key(pos(g,h)));
 if(!heroes.length||heroes.some(k=>!fromStart.has(k)))return null;
 const paths=heroes.map(hero=>({depth:fromStart.get(hero),distance:revealedDistances(g,hero)}));
 const marked=new Set(q059CrushedPieces(prior).map(p=>p.key));
 return [...fromStart].flatMap(([key,depth])=>{
  if(!q059Routes.includes(g.tiles[key].id)||marked.has(key)||q059GateOccupied(g,key)||
     !paths.every(path=>depth<path.depth&&depth+path.distance.get(key)===path.depth))return [];
  return [{key,distance:Math.min(...paths.map(path=>path.distance.get(key)))}];
 }).sort((a,b)=>b.distance-a.distance||g.tiles[a.key].id.localeCompare(g.tiles[b.key].id)||a.key.localeCompare(b.key))[0]?.key??null;
}
function q059DescentPlan(before,board,round){
 const beforeDescent=q059Descent(before);
 if(beforeDescent===null||!Number.isInteger(round)||round<1)return null;
 const advanced=beforeDescent<8&&(party(before).length!==1||round%2===1),descent=beforeDescent+Number(advanced);
 const deepheartRevealed=revealedLocationKey(before,'L197')!=null;
 return {round,beforeDescent,descent,advanced,markedKey:advanced&&[2,4,6].includes(descent)?q059CrushedSite(board,before):null,
  deepheartRevealed,failure:descent===8&&!deepheartRevealed};
}
function q059DescentReceipt(g){return clone(q059Quest(g)?.flags?.q059DescentPhase)||null}
function q059CrushedId(descent){return 'Q059-Descent-Crushed-'+descent}
function q059EndEnemyPhase(g,options={}){
 const round=g?.round;
 if(!q059Active(g)||!['Enemy Phase','World Phase'].includes(g.phase)||g.enemyRules1074?.receipts?.phaseEnd!==phaseToken(g)||
    Number(options.round??round)!==round||q059DescentReceipt(g)?.round>=round)return {applied:false};
 q059RecordClear(g);
 const receipt=q059DescentPlan(g,g,round);
 if(!receipt)return {applied:false};
 const quest=q059Quest(g);quest.counters.descent=receipt.descent;(quest.flags??={}).q059DescentPhase=receipt;
 if(receipt.advanced)log(options,'Q059 Descent rises to '+receipt.descent+'/8.');
 if(receipt.markedKey!==null){
  q059PlaceCrushed(g,receipt.markedKey,q059CrushedId(receipt.descent));
  log(options,'Q059: Crushed Route at '+g.tiles[receipt.markedKey].name+'. Entering or leaving costs 1 additional Action.');
 }
 return {applied:true,...receipt};
}
function q059SameProof(a,b){
 return !!a&&!!b&&['tileKey','descent','round','swiftDescent'].every(field=>a[field]===b[field])&&JSON.stringify(a.guardIds)===JSON.stringify(b.guardIds);
}
function q059SameDescent(a,b){
 return !!a&&!!b&&['round','beforeDescent','descent','advanced','markedKey','deepheartRevealed','failure'].every(field=>a[field]===b[field]);
}
function q059VerifyPhaseVictory(before,after,proof){
 const gate=q059Deepheart(before),afterGate=q059Deepheart(after);
 if(!gate||!afterGate||JSON.stringify(gate)!==JSON.stringify(afterGate)||!q059SameProof(proof,q059DeepheartClear(after))||
    !q059GateHeroPresent(after,gate.tileKey)||q059GateOccupied(after,gate.tileKey))return false;
 const prior=q059DeepheartClear(before);
 if(prior)return q059SameProof(prior,proof);
 const priorDefeats=q059Quest(before).flags.q059DefeatedGuards||[];
 return proof.round===before.round&&proof.descent===q059Descent(before)&&
  gate.guardIds.every(id=>q059GuardAlive(before,id)||priorDefeats.includes(id));
}
function q059ValidatePhase(before,after,{roundEnd=true}={}){
 if(!q059Active(before))return null;
 const terminal=(after?.campaign?.history||[]).findLast(row=>row.quest==='Q059'&&row.day===before.campaign.day&&['Completed','Failed'].includes(row.outcome));
 if(terminal?.outcome==='Completed')return q059VerifyPhaseVictory(before,after,terminal.q059ShatteredDeep)?null:'Q059 victory requires reaching Deepheart Gate after defeating its actual guards.';
 if(terminal?.outcome==='Failed'&&!terminal.q059Descent&&party(before).every(hero=>body(after,hero)?.hp===0))return null;
 const expected=roundEnd?q059DescentPlan(before,after,before.round):null;
 if(expected?.failure)return terminal?.outcome==='Failed'&&q059SameDescent(terminal.q059Descent,expected)?null:'Q059 must fail at Descent 8 before Deepheart Gate is revealed.';
 if(terminal)return 'Q059 cannot fail from Descent after the timely Gate reveal or before Descent 8.';
 const prior=q059Quest(before).flags,next=q059Quest(after)?.flags;
 if(!next||scope(before)!==scope(after)||JSON.stringify(prior.q059Deepheart)!==JSON.stringify(next.q059Deepheart)||
    prior.ghostCancelUsed!==next.ghostCancelUsed)return 'Q059 Deepheart defenders must match the actual Gate reveal.';
 const gate=q059Deepheart(before),defeats=next.q059DefeatedGuards||[];
 if(gate){
  const priorDefeats=prior.q059DefeatedGuards||[];
  if(!Array.isArray(defeats)||new Set(defeats).size!==defeats.length||defeats.some(id=>!gate.guardIds.includes(id))||
     priorDefeats.some(id=>!defeats.includes(id))||gate.guardIds.some(id=>
      q059GuardAlive(after,id)===defeats.includes(id)||!priorDefeats.includes(id)&&!q059GuardAlive(before,id)))
   return 'Q059 guard defeat evidence must match the actual surviving Deepheart roster.';
 }else if(defeats.length)return 'Q059 cannot record defeats before the Deepheart Gate reveal.';
 const proof=q059DeepheartClear(after),old=q059DeepheartClear(before);
 if(old&&!q059SameProof(old,proof)||next.q059GateClear&&!proof||!old&&proof&&(proof.round!==before.round||proof.descent!==q059Descent(before)))
  return 'Q059 clearance must record the actual round and Descent of the Deepheart defeat.';
 if(roundEnd?(!expected||q059Descent(after)!==expected.descent||!q059SameDescent(q059DescentReceipt(after),expected)):
    (q059Descent(after)!==q059Descent(before)||JSON.stringify(q059DescentReceipt(after))!==JSON.stringify(q059DescentReceipt(before))))
  return 'Q059 Descent must match the completed Enemy Phase.';
 const marks=q059CrushedPieces(before).map(piece=>[piece.id,piece.key]);
 if(expected?.markedKey!=null)marks.push([q059CrushedId(expected.descent),expected.markedKey]);
 const pieces=q059CrushedPieces(after);
 if(pieces.length!==marks.length||marks.some(([id,key])=>!pieces.some(piece=>piece.id===id&&piece.key===key&&after.tiles?.[key]?.c56Crushed&&after.tiles[key].enemyCrushed1074)))
  return 'Q059 Crushed Routes must match the actual Descent milestones and cleared route.';
 return null;
}
function q059Preserve(before,next){
 const prior=q059Quest(before);if(!prior)return;
 if(!q059Quest(next))next.campaign.c56Quest=clone(prior);
 const current=q059Quest(next),flags=current.flags??={};
 (current.counters??={}).descent=prior.counters?.descent??0;
 if((next.campaign.questStatus?.Q059??'Available')==='Available')current.resolved=prior.resolved;
 for(const field of q059Flags){if(Object.hasOwn(prior.flags||{},field))flags[field]=clone(prior.flags[field]);else delete flags[field]}
 const byKey=new Set(q059CrushedPieces(before).map(piece=>piece.key));
 for(const [key,tile] of Object.entries(next.tiles||{})){
  if(byKey.has(key)&&before.tiles?.[key]?.id===tile.id){
   tile.c56Crushed=true;tile.enemyCrushed1074=true;
   (tile.enemyMarkerNative1074??={}).Crushed=before.tiles[key].enemyMarkerNative1074?.Crushed===true;
  }else if(tile.enemyCrushed1074||tile.c56Crushed&&!before.tiles?.[key]?.c56Crushed){
   delete tile.c56Crushed;delete tile.enemyCrushed1074;
   if(tile.enemyMarkerNative1074){delete tile.enemyMarkerNative1074.Crushed;if(!Object.keys(tile.enemyMarkerNative1074).length)delete tile.enemyMarkerNative1074}
  }
 }
}
const q060ChainIds=['L198#0','L198#1','L198#2'];
const q060OpeningFloor=16,q060HeartFloor=22;
const q060Flags=['q060ChainCount','q060PartySize','q060Boss','q060Transformation','q060Surge','q060LegacySurgeUsed',
 'q060BossDefeated','q060LastChain','transformed','phase2Immediate','effectiveFinalTrack','q060Aids','finalSetupApplied'];
function q072Quest(g){
 const c=g?.campaign;
 return c?.currentQuest==='Q072'&&c.activeEvent==='WE024'&&c.c56Quest?.id==='Q072'?c.c56Quest:null;
}
function q072Active(g){
 const q=q072Quest(g),c=g?.campaign;
 return !!q&&!q.resolved&&!c.downtime&&!c.campaignEnded&&(c.questStatus?.Q072??'Available')==='Available';
}
function q072WardHealth(g){
 const q=q072Quest(g),size=q?.flags?.q072PartySize,count=size===1?2:3;
 const actual=Object.keys(q?.objectives||{}).length;
 // A pre-receipt save may already have spent Actions on its original layout.
 if(!q||(size?actual!==count:![2,3].includes(actual)))return null;
 const rows=Array.from({length:actual},(_,i)=>q.objectives['L235#'+i]);
 return rows.every(o=>o?.loc==='L235'&&o.max===2&&[0,1,2].includes(o.hp))?rows.map(o=>o.hp):null;
}
function q072Stages(g){
 return all(g,true).filter(({en})=>['E124','E125'].includes(enemyId(en))&&!en.summoned1074&&!en.encounterToken);
}
function q072RecoverOpening(g){
 const q=q072Quest(g),site=revealedLocationKey(g,'L235'),wards=q072WardHealth(g);
 if(!q072Active(g)||!site||!wards||!q.flags?.revealed?.L235||q.flags.q072Boss)return false;
 const stages=q072Stages(g).filter(({en})=>num(en.hp)>0);
 if(stages.length!==1)return false;
 const [active]=stages;
 if(q.flags.transformed===true&&enemyId(active.en)==='E125'){
  q.flags.q072Boss={site,openingId:null,activeId:active.uid,stage:'E125',legacy:true};
  return true;
 }
 if(!q.flags.transformed&&enemyId(active.en)==='E124'){
  q.flags.q072Boss={site,openingId:active.uid,activeId:active.uid,stage:'E124'};
  return true;
 }
 return false;
}
function q072Boss(g,en){
 const q=q072Quest(g),stamp=q?.flags?.q072Boss;
 if(!q072Active(g)||!q072WardHealth(g)||stamp?.site!==revealedLocationKey(g,'L235')||
    !stamp?.activeId||en?.summoned1074||en?.encounterToken||stamp.stage!==enemyId(en))return null;
 return uid(g,en)===stamp.activeId?stamp:null;
}
function q072BossAfterDamage(g,entry,stamp,before,options){
 const {en,t,key:tileKey}=entry,flags=q072Quest(g).flags,health=num(en.hp);
 if(stamp.stage==='E124'&&health>0&&health<=18&&!flags.transformed&&t.enemies.includes(en)){
  t.enemies=t.enemies.filter(other=>other!==en);
  const index=t.enemies.length,source={type:'spawn',sourceId:'Q072',sourceUid:stamp.openingId,
   key:tileKey,count:1,ability:'Q072.FallenSunStage'};
  apply(g,{...source,enemyId:'E125'},options);
  const replacement=t.enemies[index];
  if(!replacement)return;
  replacement.enemyUid1074='Q072:FallenSun:'+stamp.openingId;
  replacement.hp=Number(C.byId.E125.hp);replacement.max=replacement.hp;
  if((flags.q072PartySize??party(g).length)===4){
   apply(g,{...source,enemyId:'E121'},options);
   t.enemies[index+1].enemyUid1074='Q072:FallenSunReinforcement:'+stamp.openingId;
  }
  flags.q072Boss={...stamp,stage:'E125',activeId:replacement.enemyUid1074};
  flags.transformed=true;
  reconcileTethers(g);
  log(options,'Q072: Aurelian gives way to the Fallen Sun at full Health.');
  return;
 }
 if(stamp.stage!=='E125')return;
 if(health===0&&q072WardHealth(g)?.every(hp=>hp===0)){
  flags.q072Defeat??={uid:stamp.activeId,tileKey,locationId:t.id,round:g.round,hp:0};
  state(g).pending=state(g).pending.filter(e=>!(e.sourceId==='Q072'&&e.targetUid===stamp.activeId&&e.type==='immediateActivation'));
 }else if(before>24&&health>0&&health<=24&&!flags.phase2Immediate){
  flags.phase2Immediate=true;
  const activation={id:'Q072:FallenSunSurge:'+stamp.activeId,type:'immediateActivation',sourceId:'Q072',
   sourceUid:stamp.activeId,targetUid:stamp.activeId,ability:'Q072.FallenSunSurge',key:tileKey,round:g.round};
  state(g).pending.push(activation);options.defer?.(clone(activation));
  log(options,'Q072: The Fallen Sun immediately activates.');
 }
}
function q072Pending(g){
 return !!g.enemyRules1074?.pending?.some(e=>e.sourceId==='Q072'&&e.type==='immediateActivation');
}
function q072WardEligibility(g,hero,{tileKey,wardId}={},{turnHero=g.activeHero}={}){
 const unit=body(g,hero);
 if(!q072Active(g)||g.phase!=='Hero Phase'||hero!==turnHero||!party(g).includes(hero)||
    num(unit?.hp)<=0||g.passedHeroes32521?.[hero])return {ok:false,reason:'Use the active living Hero’s turn.'};
 const blocked=S.actionError(unit);
 if(blocked)return {ok:false,reason:blocked};
 if(q072Pending(g))return {ok:false,reason:'Resolve the Fallen Sun’s immediate activation first.'};
 if(!tileKey||tileKey!==revealedLocationKey(g,'L235')||tileKey!==key(pos(g,hero))||!q072WardHealth(g)||
    !(q072Quest(g).objectives[wardId]?.hp>0))return {ok:false,reason:'Choose a standing Solar Crown Ward at the revealed Zenith Throne.'};
 if(num(unit.actions)-num(unit.attackOnlyActions)<1)return {ok:false,reason:'Damaging a Solar Crown Ward needs 1 general Action.'};
 return {ok:true};
}
function q072DamageWard(g,hero,args={},options={}){
 const vote=q072WardEligibility(g,hero,args,options);
 if(!vote.ok)return {error:vote.reason};
 const q=q072Quest(g),row=q.objectives[args.wardId],unit=body(g,hero),beforeHp=row.hp;
 const heroes=party(g).filter(h=>num(body(g,h)?.hp)>0),beforeHeroes=Object.fromEntries(heroes.map(h=>[h,body(g,h).hp]));
 const objective={...row,id:args.wardId,key:args.tileKey,kind:'Solar Crown Ward'};
 unit.actions--;
 row.hp=Math.max(0,beforeHp-Math.min(objectiveDamage(g,objective,1,hero,options),1));
 const damage=beforeHp-row.hp,lastWard=row.hp===0&&q072WardHealth(g).every(hp=>hp===0),enemyDamage=[];
 objectiveAfterDamage(g,objective,damage,hero,options);
 if(lastWard){
  for(const {en,key:tileKey,t,uid:sourceUid} of all(g)){
   const card=C.byId[enemyId(en)];
   const tags=[card?.role,card?.difficulty,card?.type,card?.traits].flat().join(' ');
   if(/\bboss\b/i.test(tags)||['E124','E125'].includes(enemyId(en))||!/\b(?:solar|construct)\b/i.test(tags))continue;
   const hpBefore=en.hp,hit=damageEnemy(g,en,3,{isAttack:false,attackerKind:'quest',source:'Q072.SolarCrownWard'},options);
   if(hit.defeated)t.enemies=t.enemies.filter(other=>other!==en);
   if(hit.damage)enemyDamage.push({enemyId:en.roomEnemyId3301||sourceUid,enemyCardId:enemyId(en),tileKey,
    hpBefore,hpAfter:en.hp,tileBefore:tileKey,tileAfter:tileKey,damage:hit.damage,removed:hit.defeated});
  }
  log(options,'Q072: The last Solar Crown Ward breaks. Every non-Boss Solar or Construct Enemy suffers 3 damage.');
 }
 const affectedHeroes=heroes.filter(h=>num(body(g,h)?.hp)<beforeHeroes[h]);
 for(const h of affectedHeroes)if(num(body(g,h)?.hp)<=0)S.markHeroDefeated(g,h);
 log(options,hero+' spends 1 Action: Solar Crown Ward has '+row.hp+'/2 Health.');
 return {cost:1,wardId:args.wardId,tileKey:args.tileKey,beforeHp,afterHp:row.hp,damage,lastWard,enemyDamage,
  affectedHeroes,enemyChanged1074:true,patchChanged:true};
}
function q072VictoryEvidence(g){
 const q=q072Quest(g),stamp=q?.flags?.q072Boss,defeat=q?.flags?.q072Defeat,health=q072WardHealth(g);
 if(!q072Active(g)||!health?.every(hp=>hp===0)||q072Pending(g)||q.flags.transformed!==true||
    stamp?.stage!=='E125'||stamp.site!==revealedLocationKey(g,'L235')||!defeat||defeat.uid!==stamp.activeId||
    defeat.hp!==0||!Number.isSafeInteger(defeat.round)||defeat.round<1||defeat.round>g.round||g.tiles?.[defeat.tileKey]?.id!==defeat.locationId||
    q072Stages(g).some(({en})=>num(en.hp)>0)||!party(g).some(h=>num(body(g,h)?.hp)>0))return null;
 return {wards:health,fallenSun:clone(defeat)};
}
function q072Preserve(before,after,{phaseResult=false,freshAttempt=false}={}){
 const prior=q072Quest(before),campaign=after?.campaign;
 if(freshAttempt||!prior||campaign?.currentQuest!=='Q072'||campaign.activeEvent!=='WE024'||scope(before)!==scope(after))return;
 if(!q072Quest(after))campaign.c56Quest=clone(prior);
 const next=campaign.c56Quest;
 next.objectives=clone(prior.objectives);
 for(const field of ['q072PartySize','effectiveFinalTrack','finalSetupApplied']){
  if(Object.hasOwn(prior.flags||{},field))(next.flags??={})[field]=clone(prior.flags[field]);
  else delete next.flags?.[field];
 }
 if(phaseResult){
  if(prior.flags?.phase2Immediate===true)(next.flags??={}).phase2Immediate=true;
  return;
 }
 for(const field of ['q072Boss','q072Defeat','transformed','phase2Immediate']){
  if(Object.hasOwn(prior.flags||{},field))(next.flags??={})[field]=clone(prior.flags[field]);
  else delete next.flags?.[field];
 }
}
function q072ValidatePhase(before,after,confirmedDefeat){
 if(!q072Active(before))return null;
 const terminal=after?.campaign?.lastQuestOutcome;
 if(terminal?.quest==='Q072'&&terminal.day===before.campaign.day&&['Completed','Failed'].includes(terminal.outcome)){
  if(terminal.outcome==='Failed'&&terminal.q072Defeat===true&&party(before).every(h=>body(after,h)?.hp===0))return null;
  return 'Q072 requires its exact finale choice or a genuine defeat of every Hero.';
 }
 const prior=q072Quest(before),next=q072Quest(after),boss=prior.flags?.q072Boss,stage=next?.flags?.q072Boss;
 if(!next||scope(before)!==scope(after)||JSON.stringify(prior.objectives)!==JSON.stringify(next.objectives)||
    ['q072PartySize','effectiveFinalTrack','finalSetupApplied'].some(field=>prior.flags?.[field]!==next.flags?.[field]))
  return 'The phase must retain the paid Solar Crown Ward state.';
 const defeat=next.flags?.q072Defeat,existing=prior.flags?.q072Defeat;
 if(existing)return JSON.stringify(existing)===JSON.stringify(defeat)?null:'Keep the confirmed Fallen Sun defeat.';
 if(defeat){
  return boss?.stage==='E125'&&q072VictoryEvidence(after)&&confirmedDefeat?.uid===boss.activeId&&
   defeat.uid===boss.activeId&&defeat.round===before.round?null:'The phase did not verify the actual Fallen Sun defeat.';
 }
 if(boss?.stage==='E125'&&(JSON.stringify(stage)!==JSON.stringify(boss)||
    !q072Stages(after).some(({en,uid})=>uid===boss.activeId&&enemyId(en)==='E125'&&num(en.hp)>0)))return 'Keep the living Fallen Sun in play.';
 if(boss?.stage==='E124'){
  const same=JSON.stringify(stage)===JSON.stringify(boss)&&!next.flags.transformed;
  const replaced=stage?.stage==='E125'&&stage.site===boss.site&&next.flags.transformed===true&&stage.openingId===boss.openingId&&
   stage.activeId==='Q072:FallenSun:'+boss.openingId&&!q072Stages(after).some(({en,uid})=>uid===boss.activeId&&num(en.hp)>0);
  if((!same&&!replaced)||!q072Stages(after).some(({en,uid})=>uid===stage.activeId&&enemyId(en)===stage.stage&&num(en.hp)>0))
   return 'Keep Aurelian or his confirmed Fallen Sun replacement in play.';
 }
 return null;
}

function q060Quest(g){
 const c=g?.campaign;
 return c?.currentQuest==='Q060'&&c.activeEvent==='WE020'&&c.c56Quest?.id==='Q060'?c.c56Quest:null;
}
function q060Active(g){
 const q=q060Quest(g),c=g?.campaign;
 return !!q&&!q.resolved&&!c.downtime&&!c.campaignEnded&&(c.questStatus?.Q060??'Available')==='Available';
}
function q060PartySize(g){return q060Quest(g)?.flags?.q060PartySize??party(g).length}
function q060ChainHealth(g){
 const q=q060Quest(g);if(!q)return null;
 const rows=q.objectives,count=q.flags?.q060ChainCount??(q060PartySize(g)===1?2:3),ids=q060ChainIds.slice(0,count);
 if(!rows||![2,3].includes(count)||count!==(q060PartySize(g)===1?2:3)||Object.keys(rows).length!==count||
    ids.some(id=>rows[id]?.loc!=='L198'||rows[id]?.max!==2||![0,1,2].includes(rows[id]?.hp)))return null;
 return Object.fromEntries(ids.map(id=>[id,rows[id].hp]));
}
function q060RemainingChains(g){const health=q060ChainHealth(g);return health?Object.values(health).filter(hp=>hp>0).length:null}
function q060Rows(g,id){
 return Object.entries(g?.tiles||{}).flatMap(([key,t])=>(t.enemies||[]).filter(en=>
  enemyId(en)===id&&!en.summoned1074&&Number.isFinite(en.hp)&&en.hp>=0).map(en=>({en,key,t})));
}
function q060Matches(en,id){return !!id&&(en?.enemyUid1074===id||en?.roomEnemyId3301===id)}
function q060Opening(g){
 const receipt=q060Quest(g)?.flags?.q060Boss;
 if(!receipt||!receipt.tileKey||revealedLocationKey(g,'L198')!==receipt.tileKey||!Number.isInteger(receipt.round)||receipt.round<1||
    (receipt.legacy===true?receipt.uid!==null&&typeof receipt.uid!=='string':typeof receipt.uid!=='string'||!receipt.uid))return null;
 return receipt;
}
function q060Transformation(g){
 const receipt=q060Quest(g)?.flags?.q060Transformation,opening=q060Opening(g);
 if(!opening||!receipt||receipt.fromUid!==opening.uid||typeof receipt.toUid!=='string'||!receipt.toUid||receipt.toUid===receipt.fromUid||
    !receipt.tileKey||!g.tiles?.[receipt.tileKey]||!Number.isInteger(receipt.round)||receipt.round<opening.round||
    (receipt.legacy===true?opening.legacy!==true:receipt.hp!==q060OpeningFloor)||
    (receipt.legacy!==true&&((q060PartySize(g)===4)!==!!receipt.reinforcementUid)))return null;
 return receipt;
}
function q060BossStage(g,en){
 if(!q060Active(g)||en?.summoned1074)return null;
 const phase=q060Transformation(g),id=enemyId(en);
 if(id==='E106'&&phase&&q060Matches(en,phase.toUid))return 'heart';
 if(id==='E105'&&!phase&&q060Matches(en,q060Opening(g)?.uid))return 'serik';
 return null;
}
function q060IsBoss(g,en){return q060BossStage(g,en)!==null}
function q060BindOpening(g,tileKey){
 const q=q060Quest(g),flags=q?.flags;
 if(!q060Active(g)||!flags||!tileKey||revealedLocationKey(g,'L198')!==tileKey||!q060ChainHealth(g)||flags.q060Boss||flags.transformed)return false;
 const serik=q060Rows(g,'E105');
 if(serik.length!==1||serik[0].key!==tileKey||serik[0].en.hp<=0||q060Rows(g,'E106').length)return false;
 flags.q060Boss={uid:uid(g,serik[0].en),tileKey,round:g.round};
 return true;
}
function q060RecoverOpening(g){
 const q=q060Quest(g),flags=q?.flags,tileKey=revealedLocationKey(g,'L198');
 if(!q060Active(g)||!flags||!flags.revealed?.L198||!tileKey||flags.q060Boss||!q060ChainHealth(g))return false;
 if(q060BindOpening(g,tileKey))return true;
 const serik=q060Rows(g,'E105'),hearts=q060Rows(g,'E106');
 if(!flags.transformed&&serik.length===1&&serik[0].en.hp>0&&!hearts.length){
  flags.q060Boss={uid:uid(g,serik[0].en),tileKey,round:g.round,legacy:true};
  return true;
 }
 // Older saves record the transformation flag without retaining the departed
 // Admiral's identity. Adopt only the exact surviving Heart already on board.
 if(flags.transformed!==true||serik.some(row=>row.en.hp>0)||hearts.length!==1||hearts[0].en.hp<=0)return false;
 const [heart]=hearts;
 flags.q060Boss={uid:null,tileKey,round:g.round,legacy:true};
 flags.q060Transformation={fromUid:null,toUid:uid(g,heart.en),tileKey:heart.key,round:g.round,legacy:true};
 if(flags.phase2Immediate===true)flags.q060LegacySurgeUsed=true;
 return true;
}
function q060BossHealthFloor(g,en){
 const stage=q060BossStage(g,en);
 if(stage==='serik')return Math.min(num(en.hp),q060OpeningFloor);
 if(stage==='heart'&&q060RemainingChains(g)>0)return Math.min(num(en.hp),q060HeartFloor);
 return 0;
}
function q060BossAfterDamage(g,entry,stage,before,options){
 if(!stage)return;
 const {en,t,key:tileKey}=entry,flags=q060Quest(g).flags,health=num(en.hp);
 if(stage==='serik'&&health>0&&health<=q060OpeningFloor&&!flags.q060Transformation&&t.enemies.includes(en)){
  const opening=q060Opening(g),base={type:'spawn',sourceId:'Q060',sourceUid:opening.uid,key:tileKey,count:1,ability:'Q060.HeartTransformation'};
  t.enemies=t.enemies.filter(other=>other!==en);
  const first=t.enemies.length;
  apply(g,{...base,enemyId:'E106'},options);
  const heart=t.enemies[first];
  // This replacement identity must agree across the acting client and room
  // even if their general Enemy counters were restored from different saves.
  heart.enemyUid1074='Q060:Heart:'+opening.uid;
  heart.hp=Number(C.byId.E106.hp);heart.max=heart.hp;
  const receipt={fromUid:opening.uid,toUid:uid(g,heart),tileKey,round:g.round,hp:q060OpeningFloor};
  if(q060PartySize(g)===4){
   apply(g,{...base,enemyId:'E102'},options);
   t.enemies[first+1].enemyUid1074='Q060:HeartReinforcement:'+opening.uid;
   receipt.reinforcementUid=uid(g,t.enemies[first+1]);
  }
  flags.q060Transformation=receipt;flags.transformed=true;
  reconcileTethers(g);
  log(options,'Q060: Admiral Serik gives way to the Leviathan Heart at full Health.');
 }
 if(stage!=='heart')return;
 const transformed=q060Transformation(g);
 if(health===0&&q060RemainingChains(g)===0){
  flags.q060BossDefeated??={uid:transformed.toUid,tileKey,locationId:t.id,round:g.round,hp:0};
  const store=state(g);
  store.pending=store.pending.filter(e=>!(e.sourceId==='Q060'&&e.type==='immediateActivation'&&e.targetUid===transformed.toUid));
 }else if(before>q060HeartFloor&&health>0&&health<=q060HeartFloor&&!flags.q060Surge&&!flags.q060LegacySurgeUsed){
  const id='Q060:HeartSurge:'+transformed.toUid;
  flags.q060Surge={uid:transformed.toUid,tileKey,round:g.round,hp:health,id};flags.phase2Immediate=true;
  const activation={id,type:'immediateActivation',sourceId:'Q060',sourceUid:transformed.toUid,targetUid:transformed.toUid,
   ability:'Q060.HeartSurge',key:tileKey,round:g.round};
  state(g).pending.push(activation);options.defer?.(clone(activation));
  log(options,'Q060: the Leviathan Heart surges and immediately activates.');
 }
}
function q060PendingSurge(g){return !!g?.enemyRules1074?.pending?.some(e=>e.sourceId==='Q060'&&e.type==='immediateActivation')}
function q060DeepChainEligibility(g,hero,args={},options={}){
 const unit=body(g,hero),here=key(pos(g,hero));
 if(!q060Active(g)||g.phase!=='Hero Phase'||(options.turnHero??g.activeHero)!==hero||!party(g).includes(hero)||num(unit?.hp)<=0||
    g.passedHeroes32521?.[hero])return {ok:false,reason:'Damage a Deep Chain during your active living Hero turn.'};
 const blocked=S.actionError(unit);if(blocked)return {ok:false,reason:blocked};
 if(q060PendingSurge(g))return {ok:false,reason:'Resolve the Leviathan Heart’s immediate activation first.'};
 const health=q060ChainHealth(g),chainId=args.chainId;
 if(!here||args.tileKey!==here||revealedLocationKey(g,'L198')!==here||!Object.hasOwn(health||{},chainId)||!(health[chainId]>0))
  return {ok:false,reason:'Choose a standing Deep Chain at the revealed Leviathan Heart.'};
 if(num(unit.actions)-num(unit.attackOnlyActions)<1)return {ok:false,reason:'Damaging a Deep Chain needs 1 general Action.'};
 return {ok:true,tileKey:here,chainId,beforeHp:health[chainId],afterHp:health[chainId]-1};
}
function q060ChainBurst(g,options){
 const enemyDamage=[];
 for(const {en,key:tileKey,t,uid:sourceUid} of all(g)){
  const enemyCardId=enemyId(en),def=C.byId[enemyCardId];
  const tags=[def?.type||en.enemyType||en.type,def?.traits||en.traits].flat().join(' ');
  if(/\bboss\b/i.test([def?.role,def?.difficulty,tags].join(' '))||!/\b(?:drowned|sea)\b/i.test(tags))continue;
  const hpBefore=en.hp,result=damageEnemy(g,en,3,{isAttack:false,attackerKind:'quest',source:'Q060.DeepChains'},options);
  if(result.defeated)t.enemies=t.enemies.filter(other=>other!==en);
  if(result.damage>0)enemyDamage.push({enemyId:en.roomEnemyId3301||sourceUid,enemyCardId,tileKey,hpBefore,hpAfter:en.hp,
   tileBefore:tileKey,tileAfter:tileKey,damage:result.damage,removed:result.defeated});
 }
 log(options,'Q060: The last Deep Chain breaks. Each non-Boss Drowned or Sea Enemy suffers 3 damage.');
 return enemyDamage;
}
function resolveQ060DeepChain(g,hero,args={},options={}){
 const eligible=q060DeepChainEligibility(g,hero,args,options);
 if(!eligible.ok)return {error:eligible.reason};
 const {tileKey,chainId,beforeHp}=eligible,quest=q060Quest(g),row=quest.objectives[chainId],unit=body(g,hero);
 const heroes=party(g).filter(h=>num(body(g,h)?.hp)>0),beforeHeroes=Object.fromEntries(heroes.map(h=>[h,body(g,h).hp]));
 const objective={...row,id:chainId,key:tileKey,kind:'Deep Chain'},requestedDamage=objectiveDamage(g,objective,1,hero,options);
 unit.actions--;
 row.hp=Math.max(0,beforeHp-Math.min(requestedDamage,1));
 const damage=beforeHp-row.hp,destroyed=row.hp===0,lastChain=destroyed&&q060RemainingChains(g)===0;
 objectiveAfterDamage(g,objective,damage,hero,options);
 let enemyDamage=[];
 if(lastChain&&!quest.flags.q060LastChain){
  quest.flags.q060LastChain={tileKey,chainId,round:g.round};
  enemyDamage=q060ChainBurst(g,options);
 }
 const affectedHeroes=heroes.filter(h=>num(body(g,h)?.hp)<beforeHeroes[h]);
 for(const h of affectedHeroes)if(num(body(g,h)?.hp)<=0)S.markHeroDefeated(g,h);
 log(options,hero+' spends 1 Action: Deep Chain '+chainId+' has '+row.hp+'/2 Health.');
 return {cost:1,tileKey,chainId,beforeHp,afterHp:row.hp,damage,destroyed,lastChain,enemyDamage,affectedHeroes,enemyChanged1074:true,patchChanged:true};
}
function q060ReadSurge(g){
 const receipt=q060Quest(g)?.flags?.q060Surge,transformed=q060Transformation(g);
 if(!receipt||!transformed||receipt.uid!==transformed.toUid||receipt.id!=='Q060:HeartSurge:'+transformed.toUid||
    !g.tiles?.[receipt.tileKey]||!Number.isInteger(receipt.round)||receipt.round<transformed.round||!Number.isFinite(receipt.hp)||
    receipt.hp<=0||receipt.hp>q060HeartFloor)return null;
 return receipt;
}
function q060DefeatProof(g){
 const receipt=q060Quest(g)?.flags?.q060BossDefeated,transformed=q060Transformation(g);
 if(!receipt||!transformed||receipt.uid!==transformed.toUid||receipt.hp!==0||q060RemainingChains(g)!==0||
    !Number.isInteger(receipt.round)||receipt.round<transformed.round||typeof receipt.tileKey!=='string'||
    typeof receipt.locationId!=='string'||g.tiles?.[receipt.tileKey]?.id!==receipt.locationId||
    q060Rows(g,'E106').some(({en})=>en.hp>0)||q060Rows(g,'E105').some(({en})=>en.hp>0))return null;
 return receipt;
}
function q060VictoryEvidence(g){
 if(!q060Active(g)||q060PendingSurge(g)||!party(g).some(h=>num(body(g,h)?.hp)>0))return null;
 const chainHealth=q060ChainHealth(g),opening=q060Opening(g),transformation=q060Transformation(g),defeatedBoss=q060DefeatProof(g);
 if(!chainHealth||!opening||!transformation||!defeatedBoss||defeatedBoss.round>g.round)return null;
 return clone({chainHealth,opening,transformation,surge:q060ReadSurge(g),defeatedBoss});
}
function q060Same(a,b){return JSON.stringify(a)===JSON.stringify(b)}
function q060VerifyPhaseVictory(before,after,proof){
 if(!q060Active(before)||!proof?.opening||!proof.transformation||!proof.defeatedBoss||
    !q054SameHealth(proof.chainHealth,q060ChainHealth(before))||!q054SameHealth(proof.chainHealth,q060ChainHealth(after))||
    !q060Same(proof.opening,q060Opening(before))||!q060Same(proof.opening,q060Opening(after))||
    !q060Same(proof.transformation,q060Transformation(after))||!q060Same(proof.surge,q060ReadSurge(after))||
    !q060Same(proof.defeatedBoss,q060DefeatProof(after))||!party(after).some(h=>num(body(after,h)?.hp)>0)||q060PendingSurge(after))return false;
 const prior=q060DefeatProof(before);
 if(prior)return q060Same(prior,proof.defeatedBoss);
 const transformed=q060Transformation(before);
 if(transformed)return q060Same(transformed,proof.transformation)&&proof.defeatedBoss.round===before.round&&
  q060Rows(before,'E106').some(({en})=>en.hp>0&&q060Matches(en,transformed.toUid));
 return proof.transformation.round===before.round&&proof.defeatedBoss.round===before.round&&
  q060Rows(before,'E105').some(({en})=>en.hp>0&&q060Matches(en,proof.opening.uid));
}
function q060ValidatePhase(before,after){
 if(!q060Active(before))return null;
 const terminal=(after?.campaign?.history||[]).findLast(row=>row.quest==='Q060'&&row.day===before.campaign.day&&['Completed','Failed'].includes(row.outcome));
 if(terminal?.outcome==='Failed'&&terminal.q060Defeat===true&&party(before).length&&party(before).every(hero=>body(after,hero)?.hp===0))return null;
 if(terminal)return 'Q060 requires its exact finale choice or a genuine defeat of every Hero.';
 const old=q060Quest(before),next=q060Quest(after);
 if(!next||scope(before)!==scope(after)||!q060Same(old.objectives,next.objectives)||
    !q060Same(old.flags?.q060LastChain,next.flags?.q060LastChain)||!q060Same(q060Opening(before),q060Opening(after))||
    q060PartySize(before)!==q060PartySize(after)||['q060ChainCount','effectiveFinalTrack','q060Aids','finalSetupApplied'].some(field=>
     !q060Same(old.flags?.[field],next.flags?.[field])))return 'Only paid Deep Chain and canonical Q060 combat may change the finale.';
 const prior=q060Transformation(before),changed=q060Transformation(after),original=q060Opening(before);
 if(prior&&!q060Same(prior,changed)||next.flags?.q060Transformation&&!changed||
    !prior&&changed&&(changed.round!==before.round||!q060Rows(before,'E105').some(({en})=>en.hp>0&&q060Matches(en,original?.uid))))
  return 'Q060 cannot replace the Admiral without its confirmed phase transition.';
 const priorSurge=q060ReadSurge(before),surge=q060ReadSurge(after),oldDeath=q060DefeatProof(before),death=q060DefeatProof(after);
 if(priorSurge&&!q060Same(priorSurge,surge)||!priorSurge&&surge&&(surge.round!==before.round||prior&&!q060Rows(before,'E106').some(({en})=>en.hp>q060HeartFloor&&q060Matches(en,prior.toUid)))||
    next.flags?.q060Surge&&!surge||oldDeath&&!q060Same(oldDeath,death)||next.flags?.q060BossDefeated&&!death||!oldDeath&&death&&death.round!==before.round)
  return 'Q060 must preserve its actual Heart surge and defeat receipts.';
 if(!changed){
  if(original&&!q060Rows(after,'E105').some(({en})=>en.hp>0&&q060Matches(en,original.uid)))return 'Q060 cannot remove the living Admiral except by its Heart transformation.';
 }else if(!death&&!q060Rows(after,'E106').some(({en})=>en.hp>0&&q060Matches(en,changed.toUid))||
    q060Rows(after,'E105').some(({en})=>en.hp>0&&q060Matches(en,changed.fromUid)))return 'Q060 must preserve the bound Leviathan Heart or record its actual defeat.';
 if(!oldDeath&&death&&prior&&!q060Rows(before,'E106').some(({en})=>en.hp>0&&q060Matches(en,prior.toUid)))return 'Q060 requires the actual living Heart before its defeat.';
 return null;
}
function q060Preserve(before,next){
 const q=q060Quest(before);if(!q)return;
 if(!q060Quest(next))next.campaign.c56Quest=clone(q);
 const current=q060Quest(next),flags=current.flags??={};current.objectives=clone(q.objectives);
 if((next.campaign.questStatus?.Q060??'Available')==='Available')current.resolved=q.resolved;
 for(const field of q060Flags){if(Object.hasOwn(q.flags||{},field))flags[field]=clone(q.flags[field]);else delete flags[field]}
}
function q048Quest(g){const c=g?.campaign;return c?.currentQuest==='Q048'&&c.c34Quest?.id==='Q048'?c.c34Quest:null}
function q048Roots(quest){return Object.entries(quest.objectives||{}).filter(([,objective])=>objective.loc==='L161')}
function q048LivingHero(g,hero){
 const quest=q048Quest(g),campaign=g?.campaign;
 return quest&&!quest.resolved&&!campaign.downtime&&!campaign.campaignEnded&&
  (campaign.questStatus?.Q048||'Available')==='Available'&&g.phase==='Hero Phase'&&
  party(g).includes(hero)&&num(body(g,hero)?.hp)>0;
}
function q048RootBurst(g,options){
 const enemyDamage=[];
 for(const {en,key:tileKey,t,uid:sourceUid} of all(g)){
  const enemyCardId=enemyId(en),def=C.byId[enemyCardId];
  const tags=[def?.type||en.enemyType||en.type,def?.traits||en.traits].flat().join(' ');
  if(!/\b(?:blighted|plant)\b/i.test(tags))continue;
  const result=damageEnemy(g,en,3,{isAttack:false,attackerKind:'quest',source:'Q048.BloomRoots'},options);
  if(result.defeated)t.enemies=t.enemies.filter(other=>other!==en);
  if(result.damage>0)enemyDamage.push({enemyId:en.roomEnemyId3301||sourceUid,enemyCardId,tileKey,damage:result.damage,removed:result.defeated});
 }
 log(options,'Q048: The last Bloom Root is destroyed. Each Blighted or Plant Enemy suffers 3 damage.');
 return enemyDamage;
}
function resolveQ048Root(g,hero,args={},options={}){
 const quest=q048Quest(g),unit=body(g,hero);
 if(!q048LivingHero(g,hero)||(options.turnHero??g.activeHero)!==hero||g.passedHeroes32521?.[hero])return {error:'Damage a Bloom Root during your active living Hero turn in Q048.'};
 const actionError=S.actionError(unit);if(actionError)return {error:actionError};
 const here=key(pos(g,hero));
 if(args.tileKey!==here||g.tiles?.[here]?.id!=='L161'||g.tiles[here].revealed===false)return {error:'A Hero must be at the Hollow Bloom Core to damage a Bloom Root.'};
 if(num(unit.actions)-num(unit.attackOnlyActions)<1)return {error:'Damaging a Bloom Root needs 1 general Action.'};
 const roots=q048Roots(quest),root=roots.find(([id,objective])=>id===args.rootId&&num(objective.hp)>0)?.[1];
 if(!root)return {error:'Choose an existing Bloom Root with Health remaining.'};
 const beforeHp=num(root.hp),objective={...root,id:args.rootId,key:here,kind:'Bloom Root'};
 const damage=objectiveDamage(g,objective,1,hero,options);
 unit.actions--;
 root.hp=Math.max(0,beforeHp-damage);
 objectiveAfterDamage(g,objective,beforeHp-root.hp,hero,options);
 const destroyed=root.hp===0,lastRoot=destroyed&&roots.every(([,entry])=>num(entry.hp)===0);
 quest.flags??={};
 let enemyDamage=[];
 if(lastRoot&&!quest.flags.bloomRootsSevered){quest.flags.bloomRootsSevered=true;enemyDamage=q048RootBurst(g,options)}
 log(options,hero+' spends 1 Action: Bloom Root '+args.rootId+' has '+root.hp+'/'+num(root.max,2)+' Health.');
 return {cost:1,rootId:args.rootId,beforeHp,afterHp:root.hp,damage:beforeHp-root.hp,destroyed,lastRoot,enemyDamage,enemyChanged1074:true,patchChanged:true};
}
function q048RecoveryEligibility(g,hero){
 const quest=q048Quest(g),unit=body(g,hero);
 const blocked=reason=>({ok:false,reason});
 if(!q048LivingHero(g,hero))return blocked('A surviving Hero may use the Heartseed Core during Q048.');
 const roots=q048Roots(quest);
 if(!roots.length||roots.some(([,root])=>num(root.hp)>0))return blocked('Destroy every Bloom Root before using the Heartseed Core.');
 if(quest.flags?.heartseedCoreRecovery)return blocked('The party already used the Heartseed Core recovery.');
 const heartseed=item=>(typeof item==='string'?item:item?.id)==='LT177'&&(typeof item==='string'||item.qty==null||num(item.qty)>0);
 if(!(g.partyQuestItems||[]).some(heartseed)&&!party(g).some(h=>(g.inventory?.[h]||[]).some(heartseed)||(body(g,h)?.questItems||[]).some(heartseed)))return blocked('The party does not hold the Heartseed Core.');
 const capacity=S.maxHp(g,hero)-num(unit.hp);
 if(capacity<=0||unit.noHealUntilTurnEnd||unit.noHealUntilRound===g.round)return blocked('Choose a wounded Hero who can recover Health.');
 return {ok:true,capacity};
}
function recoverQ048Trinket(g,hero,options={}){
 const eligibility=q048RecoveryEligibility(g,hero);
 if(!eligibility.ok)return {error:eligibility.reason};
 const quest=q048Quest(g),unit=body(g,hero),before=num(unit.hp),{capacity}=eligibility;
 const recovered=S.recoveryAmount(unit,2,{capacity,round:g.round});
 unit.hp=before+recovered;
 (quest.flags??={}).heartseedCoreRecovery={hero,recovered};
 log(options,hero+' recovers '+recovered+' Health from the Heartseed Core.');
 return {cost:0,hero,recovered,patchChanged:true};
}

// v10.59 Quests!J31: one Action damages a Chain Lock for one; destroyed
// Locks trigger movement, one E059, then an E060 activation, in that order.
// J31 leaves the E059 spawn Location implicit; use the relay's L109 Location.
// Loot Deck!L169 does not consume LT168. Only its once-per-Quest use is spent.
function q033Quest(g){return g?.campaign?.currentQuest==='Q033'&&g.campaign.c34Quest?.id==='Q033'?g.campaign.c34Quest:null}
function q033Nodes(quest){return Object.entries(quest?.objectives||{}).filter(([,node])=>node.loc==='L115');}
function resolveQ033Node(g,hero,options={}){
 const quest=q033Quest(g),unit=body(g,hero),location=key(pos(g,hero));
 const tile=g.tiles?.[location];
 if(!quest||quest.resolved||!unit||num(unit.hp)<=0||g.phase!=='Hero Phase'||g.campaign.downtime||
  (options.turnHero??g.activeHero)!==hero||g.passedHeroes32521?.[hero]||tile?.id!=='L115'||tile.revealed===false||tile.faceDown||tile.unrevealed){
  return {error:'Destroy a Forge Node during your active Hero turn in L115.'};
 }
 const blocked=S.actionError(unit);
 if(blocked)return {error:blocked};
 if(num(unit.actions)-num(unit.attackOnlyActions)<1)return {error:'Destroying a Forge Node requires 1 general Action.'};
 const nodes=q033Nodes(quest),index=nodes.findIndex(([,node])=>node.hp>0);
 if(index<0)return {error:'No live Forge Node is available here.'};
 const [id,node]=nodes[index],ordinal=index+1;
 unit.actions--;node.hp=0;
 const flags=quest.flags??={},ability='Forge Surge';
 let prevented=false,spawned=null;
 if(ordinal%2){
  prevented=partyHoldsQuestItem(g,'LT170')&&flags.regulatorSurgeRound!==g.round;
  if(prevented){flags.regulatorSurgeRound=g.round;log(options,'Heartstone Regulator prevents the first Forge Surge damage this Round.');}
  else for(const target of party(g))if(key(pos(g,target))===location&&num(body(g,target)?.hp)>0){
   apply(g,{type:'damage',targetId:target,amount:1,sourceId:'Q033',ability},options);
  }
 }else{
  const connectedForge=edges(g,location).find(edge=>{
   const destination=g.tiles[edge.key];
   return !edge.blocked&&!edge.fractured&&destination.revealed!==false&&!destination.faceDown&&!destination.unrevealed&&
    [destination.terrain,destination.type,destination.traits].flat().some(tag=>/\bforge\b/i.test(tag));
  });
  if(connectedForge&&apply(g,{type:'spawn',enemyId:'E061',key:connectedForge.key,count:1,sourceId:'Q033',ability},options))spawned=connectedForge.key;
 }
 log(options,hero+' destroys Forge Node '+ordinal+' (1 Action).');
 return {cost:1,objectiveId:id,ordinal,prevented,spawned,patchChanged:true,enemyChanged1074:true};
}

const q035LiftSites=new Set(['L116','L120','L121','L122','L123']);
function q035LiftOptions(g,hero,{turnHero=g?.activeHero}={}){
 const campaign=g?.campaign,quest=campaign?.c34Quest,actor=body(g,hero),fromKey=key(pos(g,hero));
 const from=g?.tiles?.[fromKey],revealed=tile=>tile&&tile.revealed!==false&&!tile.faceDown&&!tile.unrevealed;
 if(campaign?.currentQuest!=='Q035'||quest?.id!=='Q035'||quest.resolved||campaign.downtime||
    g.phase!=='Hero Phase'||turnHero!==hero||g.passedHeroes32521?.[hero]||!actor||num(actor.hp)<=0||from?.id!=='L118'||!revealed(from)){
  return {error:'Use the Core Lift from Ancient Lift during your active Hero turn in Q035.'};
 }
 if(!partyHoldsQuestItem(g,'LT171'))return {error:'The party needs the Worldforge Master Key.'};
 const used=g.enemyRules1074?.scope===scope(g)&&g.enemyRules1074.q035CoreLift;
 if(used)return {error:'The Core Lift was already used in this Quest.'};
 const blocked=S.actionError(actor);
 if(blocked)return {error:blocked};
 if(num(actor.actions)-num(actor.attackOnlyActions)<1)return {error:'The Core Lift requires 1 general Action.'};
 const allies=party(g).filter(ally=>ally!==hero&&num(body(g,ally)?.hp)>0&&key(pos(g,ally))===fromKey);
 if(!allies.length)return {error:'A living ally must be with you at Ancient Lift.'};
 const open=k=>edges(g,k).filter(edge=>!edge.blocked&&!edge.fractured&&revealed(g.tiles[edge.key])).map(edge=>edge.key);
 const adjacent=open(fromKey),reachable=[...new Set([...adjacent,...adjacent.flatMap(open)])].filter(k=>k!==fromKey);
 const destinations=reachable.filter(k=>q035LiftSites.has(g.tiles[k].id)).map(k=>({key:k,name:g.tiles[k].name||g.tiles[k].id}));
 if(!destinations.length)return {error:'Reveal a connected Heartshaft or Core Location within two connections.'};
 return {actor,fromKey,allies,destinations};
}
function moveQ035Lift(g,hero,{ally,toKey},options={}){
 const choices=q035LiftOptions(g,hero,options);
 if(choices.error)return choices;
 if(!choices.allies.includes(ally)||!choices.destinations.some(location=>location.key===toKey)){
  return {error:'Choose a co-located ally and a revealed Heartshaft or Core destination within two connections.'};
 }
 const {actor,fromKey}=choices,[x,y]=toKey.split(',').map(Number),movers=[hero,ally];
 actor.actions--;
 state(g).q035CoreLift={hero,ally,fromKey,toKey,round:g.round};
 for(const h of movers)Object.assign(pos(g,h),{x,y});
 for(const h of movers)heroMoved(g,h,fromKey,options);
 const destination=g.tiles[toKey];
 if(!destination.visited){
  firstVisitRules()?.entry(g,toKey,hero,{roomEntry:true});
  destination.visited=true;
 }
 log(options,hero+' and '+ally+' use the Core Lift to reach '+destination.name+' (1 Action).');
 return {cost:1,fromKey,toKey,ally,patchChanged:true,enemyChanged1074:true,
  enemyEntries1074:movers.map(h=>({hero:h,fromKey,toKey}))};
}

const q037GroveRosters=[
 ['E069','E070'],['E069','E069','E070'],['E069','E069','E070','E069'],['E069','E069','E070','E071'],
];
function q037Quest(g){
 const c=g?.campaign;
 return c?.currentQuest==='Q037'&&c.activeEvent==='WE013'&&c.c34Quest?.id==='Q037'?c.c34Quest:null;
}
function q037RevealGrove(g,tileKey,options={}){
 const quest=q037Quest(g),c=g?.campaign;
 if(!quest||quest.resolved||c.downtime||revealedLocationKey(g,'L134')!==tileKey||quest.flags?.revealed?.L134)
  return {changed:false};
 const flags=quest.flags??={},high=Number(c.c4Blight)>=6&&!flags.highGroupApplied;
 const roster=q037GroveRosters[Math.max(1,Math.min(4,party(g).length))-1],tile=g.tiles[tileKey];
 const previous=(tile.enemies??=[]).length;
 const source={type:'spawn',sourceId:'Q037',sourceUid:'Q037:SickenedGrove',ability:'Q037.GroveRoster',key:tileKey,count:1};
 for(const id of roster)apply(g,{...source,enemyId:id},options);
 if(high){
  for(const enemy of tile.enemies.slice(previous).filter(unit=>enemyId(unit)==='E069')){
   enemy.max++;
   enemy.hp++;
  }
  flags.highGroupApplied=true;
 }
 (flags.revealed??={}).L134=true;
 log(options,'Q037: The Sickened Grove group appears.');
 return {changed:true};
}
function q038Quest(g){return g?.campaign?.currentQuest==='Q038'&&g.campaign.c34Quest?.id==='Q038'?g.campaign.c34Quest:null;}
function q038Ingredients(q){return Object.values(q?.objectives||{}).filter(token=>['L137','L138'].includes(token.loc)&&token.max===1);}
function q038Ready(g){
 const quest=q038Quest(g),ingredients=q038Ingredients(quest);
 return !!quest&&ingredients.some(token=>token.loc==='L138')&&ingredients.every(token=>token.hp===0)&&
  (ingredients.length===2||ingredients.length===1&&party(g).length===1);
}
function q038Choices(g,hero,{turnHero=g?.activeHero}={}){
 const quest=q038Quest(g),unit=body(g,hero),tile=g?.tiles?.[key(pos(g,hero))];
 if(!quest||quest.resolved||g.campaign.downtime||g.phase!=='Hero Phase'||turnHero!==hero||g.passedHeroes32521?.[hero]||
    !unit||num(unit.hp)<=0||!tile||tile.revealed===false||tile.faceDown||tile.unrevealed||(tile.enemies||[]).some(enemy=>num(enemy.hp)>0)||
    S.actionError(unit)||num(unit.actions)-num(unit.attackOnlyActions)<1)return [];
 const choices=[];
 if(q038Ingredients(quest).some(token=>token.loc===tile.id&&token.hp>0))choices.push('ingredient');
 if(tile.id==='L138'&&quest.flags?.optional?.nemi!==true)choices.push('rescue');
 return choices;
}
function resolveQ038Action(g,hero,choice,options={}){
 if(!q038Choices(g,hero,options).includes(choice))return {error:'Choose a current Q038 objective at a cleared Location and spend 1 general Action.'};
 const quest=q038Quest(g),tile=g.tiles[key(pos(g,hero))];
 body(g,hero).actions--;
 if(choice==='ingredient'){
  q038Ingredients(quest).find(token=>token.loc===tile.id&&token.hp>0).hp=0;
  log(options,hero+' collects a Cure Ingredient at '+tile.name+' (1 Action).');
 }else{
  ((quest.flags??={}).optional??={}).nemi=true;
  g.campaign.c4Blight=Math.max(0,num(g.campaign.c4Blight,2)-1);
  log(options,hero+' rescues Master Herbalist Nemi Vale (1 Action).');
 }
 return {cost:1,choice,ready:q038Ready(g),patchChanged:true};
}

function q039Quest(g){
 const c=g?.campaign;
 return c?.currentQuest==='Q039'&&c.activeEvent==='WE013'&&c.c34Quest?.id==='Q039'?c.c34Quest:null;
}
function q039Veins(g){
 return Object.entries(q039Quest(g)?.objectives||{}).filter(([id,root])=>/^L139#[0-2]$/.test(id)&&root.loc==='L139'&&root.max===2);
}
function q039IsMatron(g,en){
 return enemyId(en)==='E074'&&!en.summoned1074&&!!q039Quest(g)?.flags?.q039MatronUid&&
  q039Quest(g).flags.q039MatronUid===(en.enemyUid1074||en.roomEnemyId3301);
}
function paidQ039MatronActivation(g,en,effect){
 if(effect?.sourceId!=='Q039'||effect.type!=='immediateActivation'||effect.ability!=='Q039.SporeBurst'||
    effect.sourceUid!=='Q039:RootVein:3'||effect.round!==g.round||!q039IsMatron(g,en))return false;
 const quest=q039Quest(g),roots=q039Veins(g),row=find(g,en,false);
 return !quest.resolved&&roots.length===3&&roots.every(([,root])=>root.hp===0)&&
  effect.targetUid===row?.uid&&effect.key===quest.flags.q039Den&&row?.key===effect.key;
}
function q039RevealDen(g,tileKey,options={}){
 const quest=q039Quest(g),c=g?.campaign;
 if(!quest||quest.resolved||c.downtime||revealedLocationKey(g,'L139')!==tileKey||quest.flags?.q039MatronUid)return {changed:false};
 const size=party(g).length,firstCure=c.c4FirstCureDistilled===true,tile=g.tiles[tileKey];
 const count=size===1?2:3;
 quest.objectives=Object.fromEntries(Array.from({length:count},(_,index)=>[
  'L139#'+index,{loc:'L139',hp:firstCure&&index===0?1:2,max:2}
 ]));
 const enemies=['E074','E072',...Array(Math.max(0,(size>=2?1:0)+(size>=3?1:0)-Number(firstCure))).fill('E069'),...(size===4?['E070']:[])];
 const source={type:'spawn',sourceId:'Q039',sourceUid:'Q039:BlightheartDen',ability:'Q039.DenRoster',key:tileKey,count:1};
 const index=tile.enemies.length;
 for(const enemyId of enemies)apply(g,{...source,enemyId},options);
 const flags=quest.flags??={};
 flags.q039MatronUid=uid(g,tile.enemies[index]);
 flags.q039Den=tileKey;
 (flags.revealed??={}).L139=true;
 tile.enc=false;
 log(options,'Q039: The Blightheart Matron and Root Veins are revealed.');
 return {changed:true,enemies,firstCure};
}
function q039RecoverDen(g){
 const quest=q039Quest(g),flags=quest?.flags,den=revealedLocationKey(g,'L139');
 if(!den||!flags?.revealed?.L139||flags.q039Den||quest.resolved||g.campaign.downtime||
    ![2,3].includes(q039Veins(g).length))return false;
 const found=all(g).filter(({en})=>enemyId(en)==='E074'&&!en.summoned1074&&!en.encounterToken);
 if(found.length!==1)return false;
 flags.q039Den=den;flags.q039MatronUid=found[0].uid;flags.q039LegacyDen=party(g).length===1&&q039Veins(g).length===3;
 return true;
}
function q039Victory(g){
 const quest=q039Quest(g),roots=q039Veins(g),flags=quest?.flags,defeat=flags?.q039MatronDefeat;
 return !!defeat&&defeat.uid===flags.q039MatronUid&&Number.isSafeInteger(defeat.round)&&defeat.round>0&&defeat.round<=g.round&&
  flags.q039Den===revealedLocationKey(g,'L139')&&roots.length===(party(g).length===1&&!flags.q039LegacyDen?2:3)&&
  roots.every(([,root])=>root.hp===0)&&!all(g).some(({en})=>q039IsMatron(g,en))&&
  party(g).some(hero=>num(body(g,hero)?.hp)>0)&&
  !g.enemyRules1074?.pending?.some(effect=>effect.sourceId==='Q039');
}
function q039ValidatePhase(before,after){
 const prior=q039Quest(before),next=q039Quest(after);
 if(!prior||!next||scope(before)!==scope(after))return null;
 const sourceFields=q=>[q.objectives,q.flags?.q039Den,q.flags?.q039MatronUid,q.flags?.q039LegacyDen];
 if(JSON.stringify(sourceFields(prior))!==JSON.stringify(sourceFields(next)))
  return 'Only paid Hero Actions may damage the Q039 Root Veins.';
 const priorDefeat=prior.flags?.q039MatronDefeat,defeat=next.flags?.q039MatronDefeat;
 if(priorDefeat)return JSON.stringify(priorDefeat)===JSON.stringify(defeat)?null:'The Blightheart Matron defeat cannot be rewritten.';
 const wasAlive=all(before).some(({en})=>q039IsMatron(before,en));
 const alive=all(after).some(({en})=>q039IsMatron(after,en));
 if(defeat&&(!wasAlive||alive||defeat.uid!==prior.flags.q039MatronUid||defeat.round!==before.round)||
    wasAlive&&!alive&&!defeat)return 'The phase must preserve the Blightheart Matron or record its actual defeat.';
 return null;
}
function q039CureAid(g){
 return g.campaign.questStatus?.Q038==='Completed'&&
  (g.partyQuestItems||[]).some(item=>(item?.id||item)==='LT173'&&(item?.qty==null||num(item.qty)>0));
}
function q039Queue(g,e,options){
 state(g).pending.push(clone(e));
 options.defer?.(clone(e));
}
function q039SporeBurst(g,here,ordinal,actor,options){
 const base={sourceId:'Q039',sourceUid:'Q039:RootVein:'+ordinal,ability:'Q039.SporeBurst',round:g.round,key:here};
 if(ordinal===1){
  if(party(g).length===4)apply(g,{...base,type:'spawn',enemyId:'E069',count:1},options);
  if(q039CureAid(g)){log(options,'Q038 cure aid prevents the first Root Vein Spore Burst.');return;}
  (state(g).q039??={}).choiceResolver=actor;
  for(const targetId of party(g).filter(h=>key(pos(g,h))===here&&num(body(g,h)?.hp)>0)){
   q039Queue(g,{...base,id:base.sourceUid+':'+targetId,type:'choice',targetId,prompt:'Root Vein Spore Burst: discard 1 card or suffer 1 damage.',options:[
    {id:'discard',label:'Discard 1 card',effects:[{...base,type:'discard',targetId,count:1}]},
    {id:'damage',label:'Suffer 1 damage',effects:[{...base,type:'damage',targetId,amount:1,hazard:true}]}
   ]},options);
  }
 }else if(ordinal===2)apply(g,{...base,type:'spawn',enemyId:'E070',count:1},options);
 else if(ordinal===3){
  const boss=all(g).find(({en})=>q039IsMatron(g,en));
  if(boss)q039Queue(g,{...base,id:base.sourceUid,type:'immediateActivation',targetUid:boss.uid},options);
 }
}
function q039RootChoices(g,hero,{turnHero=g?.activeHero}={}){
 const q=q039Quest(g),unit=body(g,hero),here=key(pos(g,hero));
 if(!q||q.resolved||g.campaign.downtime||g.phase!=='Hero Phase'||turnHero!==hero||g.passedHeroes32521?.[hero]||
    !party(g).includes(hero)||num(unit?.hp)<=0||S.actionError(unit)||num(unit.actions)-num(unit.attackOnlyActions)<1||
    !q.flags?.q039Den||q.flags.q039Den!==here||revealedLocationKey(g,'L139')!==here||
    g.enemyRules1074?.pending?.some(e=>e.sourceId==='Q039'))return [];
 return q039Veins(g).filter(([,root])=>root.hp>0);
}
function q039DamageVein(g,hero,id,options={}){
 const found=q039RootChoices(g,hero,options).find(([key])=>key===id);
 if(!found)return {error:'Choose a remaining Root Vein at Blightheart Den and spend 1 general Action on your turn.'};
 const root=found[1],here=key(pos(g,hero)),before=root.hp,objective={...root,id,key:here,kind:'Root Vein'};
 body(g,hero).actions--;
 root.hp=Math.max(0,before-objectiveDamage(g,objective,1,hero,options));
 objectiveAfterDamage(g,objective,before-root.hp,hero,options);
 if(root.hp===0)q039SporeBurst(g,here,q039Veins(g).filter(([,vein])=>vein.hp===0).length,hero,options);
 log(options,hero+' spends 1 Action: Root Vein '+id+' has '+root.hp+' Health.');
 return {cost:1,rootId:id,damage:before-root.hp,afterHp:root.hp,patchChanged:true,enemyChanged1074:true};
}
function q039ResolveChoice(g,e,optionId,options={}){
 const store=state(g),live=store.pending.find(effect=>effect.sourceId==='Q039'&&effect.type==='choice'&&effect.id===e.id);
 const selected=live?.options.find(option=>option.id===optionId);
 if(!selected)return {error:'That Root Vein choice is no longer available.'};
 const hero=live.targetId;
 const hand=hero==='Aldric'?g.heroHand:hero==='Lyra'?g.lyraHand:hero==='Seraphine'?g.seraphineHand:body(g,hero)?.hand;
 const index=options.cardUid==null?options.discardIndex:(hand||[]).findIndex(card=>card.uid===options.cardUid);
 if(optionId==='discard'&&(!Number.isInteger(index)||!hand?.[index]))return {error:'Choose an actual card to discard.'};
 store.pending=store.pending.filter(effect=>effect!==live);
 for(const effect of selected.effects)apply(g,effect,{...options,discardIndex:index});
 return {resolved:true};
}

function q030Quest(g){return g?.campaign?.currentQuest==='Q030'&&g.campaign.c34Quest?.id==='Q030'?g.campaign.c34Quest:null}
function q030Setup(g,{fresh=false,finalize=false}={}){
 const q=q030Quest(g);if(!fresh||!q||q.resolved||q.flags?.revealed?.L109)return {applied:false};const current=g.enemyRules1074?.scope===scope(g)?g.enemyRules1074:null,prior=current?.q030;if(prior?.setup?.finalized||prior?.destroyed?.length||Object.keys(prior?.swings||{}).length||(current?.pending||[]).some(e=>e.sourceId==='Q030')||Object.values(q.objectives||{}).some(o=>o.loc==='L109'&&num(o.hp)!==num(o.max,2)))return {applied:false};const store=state(g);
 const count=Math.max(1,Math.min(4,party(g).length)),baseCount=count===1?2:3,item=x=>(typeof x==='string'?x:x?.id)==='LT169'&&(typeof x==='string'||x.qty==null||num(x.qty)>0),clanKey=(g.partyQuestItems||[]).some(item)||party(g).some(h=>(g.inventory?.[h]||[]).some(item)||(body(g,h)?.questItems||[]).some(item)),total=baseCount-(clanKey?1:0),included=Array.from({length:total},(_,i)=>'L109#'+i),omittedForPartySize=Array.from({length:3-baseCount},(_,i)=>'L109#'+(baseCount+i)),removedByClanKey=clanKey?['L109#'+(baseCount-1)]:[];
 q.objectives=Object.fromEntries([...Object.entries(q.objectives||{}).filter(([,o])=>o.loc!=='L109'),...included.map(id=>[id,{loc:'L109',hp:2,max:2}])]);store.q030={destroyed:[],swings:{},coreUsed:false,historyOrigin:'tracked-destruction',migratedCompleted:[],setup:{partySize:count,clanKey,baseCount,included,omittedForPartySize,removedByClanKey,finalized:!!finalize,sourceCells:['Quests!I31','Quests!R31']}};return {applied:true,locks:total,setup:clone(store.q030.setup)};
}
function q030RevealEnemies(partySize){const n=Math.max(1,Math.min(4,num(partySize,1)));return [['E060',1],['E055',n>=4?2:1],...(n===1?[]:[['E059',n>=3?2:1]])]}
function q030Progress(g){const s=state(g),q=q030Quest(g);if(!q)return null;if(!s.q030){const completed=Object.entries(q.objectives||{}).filter(([,o])=>o.loc==='L109'&&num(o.hp)<=0&&!o.setupRemoved1074&&!o.removedBeforePlay).map(([id])=>id);s.q030={destroyed:completed,swings:{},coreUsed:false,historyOrigin:completed.length?'migrated-unverified-zero-hp':'tracked-destruction',migratedCompleted:clone(completed)}}s.q030.destroyed??=[];s.q030.swings??={};return s.q030}
function q030CoreHolder(g,actor){const item=x=>(typeof x==='string'?x:x?.id)==='LT168'&&(typeof x==='string'||x.qty==null||num(x.qty)>0);if((g.partyQuestItems||[]).some(item))return actor;return party(g).find(h=>(g.inventory?.[h]||[]).some(item)||(body(g,h)?.questItems||[]).some(item))||null}
function q030Queue(g,e,options={}){const list=state(g).pending;if(!list.some(x=>x.id===e.id)){list.push(clone(e));options.defer?.(clone(e))}return e}
function q030Pending(g){return (state(g).pending||[]).filter(e=>e.sourceId==='Q030')}
function q030Consequence(g,e,options={}){
 const p=q030Progress(g),swing=p?.swings?.[String(e.ordinal)];if(!swing||swing.status!=='pending'||swing.sourceUid!==e.sourceUid)return false;
 if(e.event==='q030CancelSwing'){if(p.coreUsed||!q030CoreHolder(g,swing.actor))return false;p.coreUsed=true;swing.status='cancelled';swing.cancelledBy=e.targetId;log(options,'Ember Relay Core cancels relay swing '+e.ordinal+'; its once-per-Quest use is spent.');return true}
 if(e.event!=='q030ResolveSwing')return false;swing.status='resolved';const base={sourceId:'Q030',sourceUid:swing.sourceUid,ability:'Q030.ChainLocks.Swing'+e.ordinal,round:swing.round,ordinal:e.ordinal};
 if(e.ordinal===1){for(const h of party(g).filter(h=>key(pos(g,h))===swing.key&&num(body(g,h)?.hp)>0)){const destinations=edges(g,swing.key).filter(x=>!x.blocked&&!x.fractured&&g.tiles[x.key]?.revealed!==false);if(!destinations.length){log(options,h+' remains at the Chain Relay: no legal connected Location is available.');continue}q030Queue(g,{...base,id:base.sourceUid+':move:'+h,type:'choice',targetId:h,prompt:'The first Chain Lock is destroyed. Choose a legal connected Location for your forced Move.',options:destinations.map(x=>({id:x.key,label:(g.tiles[x.key].name||x.key)+' ('+x.key+')',effects:[{...base,type:'moveHero',targetId:h,fromKey:swing.key,toKey:x.key,forced:true}]}))},options)}}
 else if(e.ordinal===2){apply(g,{...base,type:'spawn',enemyId:'E059',key:swing.key,count:1},options);log(options,'The second destroyed Chain Lock spawns one Ashen Compact Shieldbearer at the relay.')}
 else if(e.ordinal===3){const boss=all(g).find(q=>enemyId(q.en)==='E060');if(boss)q030Queue(g,{...base,id:base.sourceUid+':activation',type:'immediateActivation',targetUid:boss.uid},options)}
 return true;
}
function q030DamageLock(g,h,args={},options={}){
 const q=q030Quest(g),b=body(g,h),here=key(pos(g,h));if(!q||q.resolved||!b||num(b.hp)<=0||g.phase!=='Hero Phase'||g.campaign?.downtime||g.passedHeroes32521?.[h]||(options.turnHero??g.activeHero)!==h)return {error:'Use the Chain Lock interaction during your active living Hero turn in Q030.'};const error=S.actionError(b);if(error)return {error};if(g.tiles?.[here]?.id!=='L109')return {error:'A Hero must be at L109, the Chain Relay, to damage a Lock.'};if(q030Pending(g).length)return {error:'Resolve the pending relay swing before damaging another Lock.'};if(num(b.actions)-num(b.attackOnlyActions)<1)return {error:'Damaging a Chain Lock needs 1 general Action.'};
 const row=Object.entries(q.objectives||{}).find(([id,o])=>o.loc==='L109'&&num(o.hp)>0&&(!args.lockId||id===args.lockId));if(!row)return {error:'No live Chain Lock is available here.'};const [id,o]=row,p=q030Progress(g),before=num(o.hp),obj={...o,id,key:here,kind:'Chain Lock'},damage=objectiveDamage(g,obj,1,h,options);b.actions--;o.hp=Math.max(0,before-damage);objectiveAfterDamage(g,obj,before-o.hp,h,options);const destroyed=before>0&&num(o.hp)===0;
 log(options,h+' spends 1 Action: Chain Lock '+id+' has '+o.hp+'/'+num(o.max,2)+' Health.');let ordinal=0;if(destroyed&&!p.destroyed.includes(id)){p.destroyed.push(id);p.choiceResolver=h;ordinal=p.destroyed.length;const sourceUid='Q030:Lock:'+id,swing=p.swings[String(ordinal)]={ordinal,lockId:id,key:here,actor:h,round:g.round,sourceUid,status:'pending'},base={sourceId:'Q030',sourceUid,ability:'Q030.ChainLocks.Swing'+ordinal,round:g.round,ordinal},holder=!p.coreUsed&&q030CoreHolder(g,h),effect={...base,type:'quest',event:'q030ResolveSwing'};
  if(holder&&ordinal<=3)q030Queue(g,{...base,id:sourceUid+':core',type:'choice',targetId:holder,prompt:'Relay swing '+ordinal+': '+({1:'move every Hero at L109 to a chosen legal connected Location',2:'spawn one Ashen Compact Shieldbearer at L109',3:'Dorga Chainforged immediately activates'}[ordinal])+'. Use Ember Relay Core to cancel this consequence?',options:[{id:'resolve',label:'Resolve this consequence; save Ember Relay Core',effects:[effect]},{id:'cancel',label:'Cancel this consequence with Ember Relay Core (once per Quest)',effects:[{...base,type:'quest',event:'q030CancelSwing',targetId:holder}]}]},options);else q030Consequence(g,effect,options);
 }
 return {cost:1,objectiveId:id,beforeHp:before,afterHp:num(o.hp),damage:before-num(o.hp),destroyed,relaySwingOrdinal:ordinal,enemyChanged1074:true,patchChanged:true};
}
function q030ResolveChoice(g,e,optionId,options={}){const store=state(g),live=store.pending.find(x=>x.sourceId==='Q030'&&x.type==='choice'&&x.id===e.id),selected=live?.options?.find(x=>x.id===optionId);if(!selected)return {error:'That Chain Relay choice is no longer available.'};for(const effect of selected.effects||[]){if(effect.type==='moveHero'&&(key(pos(g,effect.targetId))!==effect.fromKey||!edges(g,effect.fromKey).some(x=>x.key===effect.toKey&&!x.blocked&&!x.fractured)))return {error:'Choose a legal connected destination for the relay movement.'};if(effect.event==='q030CancelSwing'&&(q030Progress(g)?.coreUsed||!q030CoreHolder(g,live.targetId)))return {error:'Ember Relay Core is no longer available for this Quest.'}}
 const moves=[];store.pending=store.pending.filter(x=>x!==live);for(const effect of selected.effects||[]){if(!apply(g,effect,options))return {error:'The Chain Relay consequence is no longer available.'};if(effect.type==='moveHero')moves.push({hero:effect.targetId,fromKey:effect.fromKey,toKey:effect.toKey})}return {resolved:true,enemyEntries1074:moves,forced:true};
}
function interactionOptions(g,h){const here=key(pos(g,h)),out=(M?.removalOptions(g,h,state(g).pieces)||[]).map(p=>({...p,id:p.pieceId,kind:'removeTerrain'}));for(const p of state(g).pieces.filter(p=>p.key===here&&p.active!==false)){if(p.destructible&&p.hostile&&num(p.hp)>0)out.push({id:p.id,kind:'attackPiece',label:'Attack '+(p.name||p.kind)+' ('+p.hp+' Health, '+num(p.armor)+' Armor)'});if(['Barricade','Web Zone','WebZone','Web'].includes(p.kind))out.push({id:p.id,kind:'removePiece',label:'Remove '+p.kind+' — 1 Action'})}for(const e of state(g).effects){if(e.type==='status'&&e.targetId===h&&num(e.removalActionCost)>0)out.push({id:effectKey(e),kind:'removeStatus',label:'Remove '+e.status+' — '+e.removalActionCost+' Action'});if(e.type==='tether'&&key(pos(g,e.targetId))===here)out.push({id:effectKey(e),kind:'releaseTether',label:'Free '+e.targetId+' from Constrict — 1 Action'})}return out}
function interact(g,h,args={},options={}){
 const b=body(g,h);if(!b||num(b.hp)<=0||g.phase!=='Hero Phase'||g.campaign?.downtime||g.passedHeroes32521?.[h]||(options.turnHero??g.activeHero)!==h)return {error:'Use this interaction during your active Hero turn.'};const error=S.actionError(b);if(error)return {error};const choice=interactionOptions(g,h).find(o=>o.id===args.id&&o.kind===args.kind);if(!choice)return {error:'That Enemy interaction is no longer available here.'};if(choice.allowed===false)return {error:choice.reason||'This marker cannot be removed while an Enemy is present.'};const e=state(g).effects.find(x=>effectKey(x)===args.id),cost=num(choice.cost??e?.removalActionCost,1);if(num(b.actions)-num(b.attackOnlyActions)<cost)return {error:'This interaction needs '+cost+' general Action.'};
 if(args.kind==='attackPiece'){
  const gear=heroAttacks();
  if(gear?.crossbowUnloaded(g,h))return {error:gear.reloadError(g,h)};
  const attack={attackerId:h,attackerKind:'hero',isAttack:true,weaponAttack:true,weaponId:g.equipped?.[h]?.Weapon};
  const arcaneBallista=gear?.usesArcaneBallista(g,h,attack);
  if(arcaneBallista&&gear.arcaneBallistaExhausted(g,h))return {error:gear.arcaneBallistaError};
  const bow=typeof module==='object'&&module.exports?require('./world-tree-bow-1061.js'):globalThis.ascWorldTreeBow1061;
  if(bow?.pending(g,h))return {error:'Choose a Living Arrow mode before taking an Action.'};
  const p=state(g).pieces.find(p=>p.id===args.id);
  const armed=h==='Malachar'&&b.volatileAfter===true?{
   volatileAfter:true,nextAttackBonus:b.nextAttackBonus,
   ...(b.volatileMagic1061?{volatileMagic1061:b.volatileMagic1061}:{}),
  }:null;
  const volatileMagic=S.takeVolatileMagic1061(g,h),value=options.attackValue?.(h,p);
  const rejected=!Number.isFinite(value)?'The current Hero Attack value is unavailable.':
   !recordWargHunterAttack(g,attack,options.commandId)?wargHunterSlowReload:null;
  if(rejected){
   if(armed)Object.assign(b,armed);
   return {error:rejected};
  }
  takeCraneStanceAttack1061(g,h);
  gear?.fireHeavyCrossbow(g,h,attack);
  if(arcaneBallista)gear.exhaustArcaneBallista(g,h);
  const arrow=bow?.attack(g,h,{tileKey:p.key,basic:true});
  const etched=gear?.etchedWeaponAttack(g,h,{tileKey:p.key,basic:true});
  const totem=encounterEffects()?.markShamanicTotemAttack?.(g);
  if(totem)log(options,'Shamanic Totem: the party’s first Hero Attack this Round suffers −1 Attack.');
  const pierce=encounterPiercingPlan(g,h,p,attack,{object:true});
  const armor=arcaneBallista?0:Math.max(0,num(p.armor)-crossbowArmorPiercer(g,attack)-Number(!!pierce));
  const base=Math.max(0,value-Number(!!totem)-armor),before=num(p.hp);
  let damage=(arrow?bow.damage(base,arrow):base)+Number(!!etched);
  b.actions-=cost;S.breakConcealment(b);p.hp=Math.max(0,before-damage);
  recordEncounterPiercing(g,h,pierce,options.commandId,pierce?.armor>0,options);
  const sword=before>p.hp&&flamingLongswordCopy(g,h);
  if(sword&&useFlamingLongswordBlazing(g,h,sword,options)&&p.hp>0){
   const fire=Math.min(1,p.hp);
   p.hp-=fire;damage+=fire;
   log(options,`Flaming Longsword — Blazing Strike: ${p.name||p.kind} suffers ${fire} Fire Damage.`);
  }
  if(damage>0&&p.hp>0&&spendDragonfire(g,h,p.id,options.commandId)){
   p.hp--;damage++;
   log(options,`Dragonfire Ember: ${h} deals 1 additional damage to ${p.name||p.kind}.`);
  }
  if(!p.hp)state(g).pieces=state(g).pieces.filter(x=>x!==p);
  if(arrow)bow.settle(g,h,arrow,{tileKey:p.key,eventId:options.commandId||globalThis.crypto?.randomUUID?.(),log:options.log});
  if(volatileMagic)settleObjectVolatileMagic1061(g,h,b,options);
  return {cost,damage,defeated:!p.hp,pieceId:p.id,...(arrow?{livingArrow:arrow.mode}:{})};
 }
 b.actions-=cost;if(args.kind==='removePiece'||args.kind==='removeTerrain')removePieces(g,p=>p.id===args.id);else if(args.kind==='removeStatus')retire(g,e);else if(args.kind==='releaseTether'){state(g).effects=state(g).effects.filter(x=>x!==e);releaseTether(g,e)}return {cost,removed:args.id};
}
function encounterEnd(g,options={}){pieceEvent(g,'encounterEnd',null,options);for(const q of all(g,true))run(g,q.en,'encounterEnd',[],options);expire(g,'encounterEnd');removePieces(g,p=>p.duration==='encounter');for(const t of Object.values(g.tiles||{}))t.enemies=(t.enemies||[]).filter(e=>!(e.summoned1074&&e.summonDuration1074==='encounter'));reconcileTethers(g)}
function preserve(before,next){
 if(!before||!next||scope(before)!==scope(next))return;
 if(before.enemyRules1074)next.enemyRules1074=clone(before.enemyRules1074);
 const priorObjectiveQuest=before.campaign?.currentQuest;
 if(finalObjectiveAttackReceipt(before)&&before.campaign?.c56Quest?.id===priorObjectiveQuest){
  if(next.campaign?.c56Quest?.id!==priorObjectiveQuest)next.campaign.c56Quest=clone(before.campaign.c56Quest);
  next.campaign.c56Quest.objectives=clone(before.campaign.c56Quest.objectives);
 }
 if(q030Quest(before)&&before.enemyRules1074?.q030){next.campaign.c34Quest??={id:'Q030'};next.campaign.c34Quest.objectives=clone(before.campaign.c34Quest.objectives)}
 const q053=q053Quest(before);
 if(q053Active(before)&&q053Quest(next)){
  next.campaign.c56Quest.objectives=clone(q053.objectives);
  if((next.campaign.questStatus?.Q053??'Available')==='Available')next.campaign.c56Quest.resolved=q053.resolved;
 }
 const covenant=covenantQuest(before);
 if(covenantActive(before)&&covenantQuest(next)){
  const current=covenantQuest(next);
  current.objectives=clone(covenant.objectives);
  if((next.campaign.questStatus?.[covenant.id]??'Available')==='Available')current.resolved=covenant.resolved;
  const flags=current.flags??={};
  if(covenant.id==='Q068'){
   if(covenant.flags?.dawnTrackApplied===true){
    flags.dawnTrackApplied=true;
    next.campaign.c6DawnBeaconRestored=true;
   }else{
    delete flags.dawnTrackApplied;
    if(before.campaign.c6DawnBeaconRestored!==true)delete next.campaign.c6DawnBeaconRestored;
   }
  }
  if(Object.hasOwn(covenant.flags||{},'oasisCancelUsed'))flags.oasisCancelUsed=covenant.flags.oasisCancelUsed;
  else delete flags.oasisCancelUsed;
 }
 const q033=q033Quest(before);
 if(q033){
  if(!q033Quest(next))next.campaign.c34Quest=clone(q033);
  next.campaign.c34Quest.objectives=clone(q033.objectives);
  const flags=next.campaign.c34Quest.flags??={};
  if(Object.hasOwn(q033.flags||{},'regulatorSurgeRound'))flags.regulatorSurgeRound=q033.flags.regulatorSurgeRound;
  else delete flags.regulatorSurgeRound;
 }
 if(before.campaign?.currentQuest==='Q035'&&before.campaign.c34Quest?.id==='Q035'&&next.campaign?.c34Quest?.id==='Q035'){
  const flags=next.campaign.c34Quest.flags??={},reached=before.campaign.c34Quest.flags?.q035CoreReached;
  if(reached)flags.q035CoreReached=reached;else delete flags.q035CoreReached;
 }
 const q037=q037Quest(before);
 if(q037?.flags?.revealed?.L134===true){
  if(!q037Quest(next))next.campaign.c34Quest=clone(q037);
  const flags=next.campaign.c34Quest.flags??={};
  (flags.revealed??={}).L134=true;
 }
 const q038=q038Quest(before);
 if(q038){
  if(!q038Quest(next))next.campaign.c34Quest=clone(q038);
  const current=next.campaign.c34Quest;
  current.objectives=clone(q038.objectives);
  const optional=(current.flags??={}).optional??={};
  if(q038.flags?.optional?.nemi===true)optional.nemi=true;else delete optional.nemi;
  next.campaign.c4Blight=before.campaign.c4Blight;
 }
 const q039=q039Quest(before);
 if(q039){
  if(!q039Quest(next))next.campaign.c34Quest=clone(q039);
  const current=q039Quest(next),flags=current.flags??={};
  current.objectives=clone(q039.objectives);
  for(const flag of ['q039MatronUid','q039Den','q039LegacyDen','q039MatronDefeat']){
   if(Object.hasOwn(q039.flags||{},flag))flags[flag]=clone(q039.flags[flag]);
   else delete flags[flag];
  }
  if(q039.flags?.q039Den)(flags.revealed??={}).L139=true;
 }
 const q052=q052Quest(before);
 if(q052){
  if(!q052Quest(next))next.campaign.c56Quest=clone(q052);
  const current=next.campaign.c56Quest;
  current.objectives=clone(q052.objectives||{});
  (current.counters??={}).hold=num(q052.counters?.hold);
  if(revealedLocationKey(before,'L179'))q052RevealSection(next);
 }
 const q054=q054Quest(before);
 if(q054){
  if(!q054Quest(next))next.campaign.c56Quest=clone(q054);
  const current=next.campaign.c56Quest;
  current.resolved=q054.resolved;
  current.objectives=clone(q054.objectives||{});
  current.counters??={};current.flags??={};
  if(Object.hasOwn(q054.counters||{},'bellsDestroyed'))current.counters.bellsDestroyed=q054.counters.bellsDestroyed;
  else delete current.counters.bellsDestroyed;
  for(const flag of ['ghostFleetReleased','ghostCancelUsed','q054BossDefeated','q054Round4']){
   if(Object.hasOwn(q054.flags||{},flag))current.flags[flag]=clone(q054.flags[flag]);
   else delete current.flags[flag];
  }
 }
 const guardFlags=q055GuardFlags(before);
 if(guardFlags){
  if(!q055GuardFlags(next))next.campaign.c56Quest=clone(before.campaign.c56Quest);
  const flags=(next.campaign.c56Quest.flags??={});
  for(const field of ['q055RevealStorm','q055Guards','q055DefeatedGuards']){
   if(Object.hasOwn(guardFlags,field))flags[field]=clone(guardFlags[field]);
   else delete flags[field];
  }
 }
 q047Preserve(before,next);
 q055PreserveStorm(before,next);
 q057Preserve(before,next);
 q059Preserve(before,next);
 q060Preserve(before,next);
 q056Preserve(before,next);
 q058Preserve(before,next);
 const q048=q048Quest(before);
 if(q048){
  if(!q048Quest(next))next.campaign.c34Quest=clone(q048);
  const current=next.campaign.c34Quest;
  current.objectives=clone(q048.objectives);
  current.flags??={};
  for(const flag of ['transformed','hollowBloomSurge','hollowBloomDefeated','bloomRootsSevered','heartseedCoreRecovery']){
   if(Object.hasOwn(q048.flags||{},flag))current.flags[flag]=clone(q048.flags[flag]);
   else delete current.flags[flag];
  }
 }
}
return {version:'10.74',C,A,B,S,M,q011CoreField,q011HighShaman,awardQ011ShamanCore,paidQ039MatronActivation,q012QueueFinalBanner,isQ012FinalBannerActivation,holdFastPreventsMove1061,holdFastPhase1061,starfallStaff1061,earthshatter1061,earthquake1061,divineSmiteIgnoresArmor1061,fallingStarLongbow1061,judgmentArmor1061,protectorsOathArmor1061,ascendantWardArmor1061,captainsWarbladeArmor1061,pikePhalanxArmor1061,scope,phaseToken,shieldChargePushDestinations1061,pendingShieldChargePush1061,consumeShieldChargeMasonry1061,stormBowBasicCopy1061,stormBowBasicReady1061,stormBowPaidCard1061,stormBowCardProof1061,stormBowCardReady1061,stormBowLegacyChainSpent1061,secondaryLightningWeapon,secondaryLightningItem,markStaticFocus,secondaryLightningAbility,staticFocusUsed,lightningHeroCard,malacharAttackMinimum1061,arcaneOverloadBudget1061,recordArcaneOverload1061,fireHeroCard,kindledFocusReady,kindledFocusReceipt,settleVolatileMagicRecoil1061:settleObjectVolatileMagic1061,arcLightningTargets,arcLightningTargetId,resolveArcLightning,glaiveSweepingArcError1061,glaiveSweepingArcCard1061,glaiveSweepingArcCopy1061,glaiveSweepingArcTargets1061,resolveGlaiveSweepingArc1061,glaiveRiposteCopy1061,glaiveRiposteArcTargets1061,resolveGlaiveRiposteArc1061,stormwovenArcLightning,chooseArcLightning,pendingArcLightning,preserveArcLightningChoices,arcLightningChoiceOp,arcLightningPhaseField,ascendantStrikeWeapon,ascendantStrikePlan,encounterPiercingPlan,encounterPiercingMath,effectiveEnemyArmor,encounterPiercingArmor,rememberEncounterPiercing,cripplingShotActive,wargHunterSlowReload,wargHunterAttacksRemaining,wargHunterAttackBlocked,militiaSpearField,militiaSpearEntry,takeMilitiaSpearBrace,preserveMilitiaSpearBrace,closeGuardField,closeGuardEntry,closeGuardArmor,spendCloseGuard,preserveCloseGuard,fortressPlateArmor,runedBattlerobesArmor,stormwovenUsed,markStormwoven,preserveStormwoven,preserveTrailwise,trophyHunterField,goblinFangTalisman,trophyHunter,preserveTrophyHunter,dragonfireField,carriesDragonfire,dragonfireAvailable,resolveDragonfire,spiritWolfHitsField,resolveSpiritWolfAttack,spiritWolfPhase,preserveDragonfire,encounter,enemyId,printedBeast,recordCraftingDefeat,rememberEnemyHeroDamage1061,rememberSourcedEnemyHeroDamage1061,avengingLightQualified1061,state,uid,caveEnemyRevealed,all,find,body,pos,key,party,edges,q010BallistaShot,q010FortressAttackOp,q010FortressTargets,q010AttackFortress,preserveQ010Fortress,openRevealedConnection,infernoTargets1061,lightningLanceTargets1061,quickShotTargets1061,rowanRangedAreaSites1061,flameWaveTargets1061,throwingKnifeTargets1061,corpseExplosionSite1061,graveBurstSites1061,arcaneLocation,wearsArcaneLens1061,combustionDistances1061,pommelStrike1061,exposeWeakness1061,steelDaggerEquipped,equipmentMeleeReachWeapon,equipmentMeleeReachRange,equipmentMeleeReachTarget,oakQuarterstaffTarget,objectives,context,normalHero,normalEnemy,heroEffects,movementEnded,buffs,apply,applyPlan,run,pieceEvent,phaseStart,phaseEnd,lavaVentReveal,lavaVentHeroReactionBurst,lavaVentEnemyBurst,lavaVentRoundEnd,lavaVentRoundError,lavaVentRoundApplied,activationStart,activationEnd,beginGoblinRaidsMovement,goblinRaidsMovement,heroStart,heroEnd,preserveFlowingArmor,heroMoved,forgeHeatEntry1061,wearsVanguard,vanguardLocation,takeVanguard,removeHeroStatus,moveCost,holdLineAllowsEnemyMove,deferHoldLineDeparture,pendingHoldLineDeparture,answerHoldLineDeparture,holdLineChoiceOp,moveUnit,removeBackAlleysHidden1061,executionerAxe,executionerHealthBonus,executionerBasicAttack,dragonLanceBasicAttack,dragonLanceWeaponAttack,enemyArmor,enemyAttackPenalty,enemyAttackDamageType1061,attackMods,recklessAssaultReady,recklessAssaultOwnGrant,damageEnemy,sunhammerWielder,steelWarhammerField,steelWarhammer,preserveSteelWarhammer,steelBattleAxeField,steelBattleAxe,preserveSteelBattleAxe,legacyBraceSundering1061,rememberSteelDamage,steelLongswordRiposteField,steelLongswordRiposteReady,steelLongswordRiposte,preserveSteelLongswordRiposte,steelSpearBraceEntry1061,steelSpearBraceAttack1061,steelSpearForcedField1061,steelSpearForcedOp1061,steelSpearForcedPending1061,stageSteelSpearForced1061,preserveSteelSpearForced1061,resolveSteelSpearForced1061,bannerAttackBonus,recordBannerAttack,preserveBannerAttacks,flamingLongswordCopy,flamingLongswordTurn,rememberFlamingLongsword,bloodletterAxe,bloodFrenzy,vampiricLongsword,defenderSwordGrip,duelistRapierRiposteField,duelistRapierRiposteReady,duelistRapierRiposte,preserveDuelistRapierRiposte,preciseStrikeField,preciseStrikeTurn,preciseStrikeDamage,recordSpiritMark,spiritMarkSpent,spiritMarkTarget,spiritMarkBasic,spiritMarkQuote,spiritMarkAttackBonus,preserveSpiritMark,recordMaleficHex,maleficHexSpent,maleficHexTarget,veyraHexwoodBasic1061,guidingLightOwner,guidingLightTarget,takeGuidingLight,recordGuidingLight,guidingLightQuote,guidingLightDamage,guidingLightMessage,preserveGuidingLight,damageEnemyFromAttack,recordPreciseStrike,preciseStrikeMessage,starterAttackMessages,starterMeleeCard,guardianChargeTempoMelee1061,duelistTempoGroupedCard,duelistTempoFinale,recordDuelistTempoFinale,recordShieldEscortTempo1061,heroicChargeTarget1061,ordinaryLocalTempoCard1061,starterAttackBonuses,starterSpellBonuses,starterCounterWeapon,starterCounterBonus,openChannelOverwatch,recordStarterAttackBonuses,skirmishShotRound,takeSkirmishShot,skirmishShotMessage,hexFocusRound,takeHexFocus,hexFocusMessage,roundAttackBonusDamage,tauntingSaluteBoost1061,tauntingSaluteQuote1061,spendTauntingSaluteAttack1061,channelSingleAttack,channelAttack,channelReactionAttack,takeChannelAttack,preservePreciseStrike,arcaneMissileOrigin,arcaneSovereigntyUsed,preserveArcaneSovereignty,arcaneMissileSovereignty,useArcaneMissileSovereignty,arcaneMissileTarget,dragonsteelField,dragonsteelLongsword,dragonsteelEncounter,recordDragonStrike,preserveDragonsteel,vampiricSwordCopy,vampiricLongswordFollowThrough,vampiricLongswordDefeatCredit,vampiricBraceField,rememberVampiricBrace,wandCurseStats,enemyActivationSerial,expireNextEnemyActivationEffects,settleWandCurseHex,wandCurseReady,wandCurseCounterProof,lingeringWandCurse,nightglassFade,shadowleatherFade,placeEnemy1061,caltropsEntry,entryLoot1061,mechanicalTrapCount1061,applyRooted1061,applyTimedEnemyStatus1061,arrowStormMark1061,recover,objectiveArmor,objectiveDamage,objectiveAfterDamage,q052RevealSection,q052RepairEligibility,resolveQ052Repair,q052SectionTarget,q052AttackSection,q052PhaseOutcome,q052EndEnemyPhase,q053AnchorEligibility,resolveQ053Anchor,q053Victory,q053ValidatePhase,q065Victory,q068Victory,covenantObjectiveEligibility,resolveCovenantObjective,covenantValidatePhase,q066WardAid,q066WardRemoved,q054BellHealth,q054BellEligibility,resolveQ054Bell,q054Pending,q054ResolveChoice,q054EndEnemyPhase,q054VictoryEvidence,q054VerifyPhaseVictory,q054ValidatePhase,q055EndEnemyPhase,q055StormReceipt,q055ValidateStormPhase,q055RevealChainworks,q055IsGuard,q055RecordGuardDefeat,q055RecoverChainworksGuards,q055ValidateGuardPhase,q057AnchorHealth,q057RecoverTrench,q057RevealTrench,q057AnchorEligibility,resolveQ057Anchor,q057IsBoss,q057EndEnemyPhase,q057VictoryEvidence,q057VerifyPhaseVictory,q057ValidatePhase,q059IsGuard,q059RevealDeepheart,q059RecoverDeepheart,q059RecoverCrushed,q059DeepheartClear,q059VictoryEvidence,q059VerifyPhaseVictory,q059EndEnemyPhase,q059DescentReceipt,q059ValidatePhase,q060ChainHealth,q060BindOpening,q060RecoverOpening,q060IsBoss,q060DeepChainEligibility,resolveQ060DeepChain,q060VictoryEvidence,q060VerifyPhaseVictory,q060ValidatePhase,q056SegmentIds,q056NormalizeSegments,q056RestoreEligibility,resolveQ056Segment,q056RevealBeaconVault,q056VictoryEvidence,q056ValidatePhase,q058SiteStatus,q058NeedsChoice,q058NormalizeSites,q058ChooseSites,q058SaveSiteEligibility,resolveQ058Site,q058VictoryEvidence,q058CrisisReceipt,q058EndEnemyPhase,q058ValidatePhase,resolveQ048Root,q048RecoveryEligibility,recoverQ048Trinket,q045Victory,q051Victory,q063Victory,q051FinalBellTarget,q051FinalBellReceipt,q051PayFinalBell,isQ051FinalBellAttack,paidQ051FinalBellAttack,soloQ051FinalBellAttack,q051FinalBellPhaseError,finalObjectiveAttackSpec,isFinalObjectiveAttack,finalObjectiveAttackTarget,finalObjectiveAttackReceipt,payFinalObjectiveAttack,finalObjectiveAttackPhaseError,q072Boss,q072RecoverOpening,q072WardHealth,q072WardEligibility,q072DamageWard,q072VictoryEvidence,q072Preserve,q072ValidatePhase,q069Victory,q047PursuitReceipt,q047ValidatePhase,resolveQ033Node,q035LiftOptions,moveQ035Lift,q037RevealGrove,q038Ready,q038Choices,resolveQ038Action,q024DamageWard,q024SovereignTarget,q024BindSovereign,q024LegacySovereign,q024SovereignVictory,q024ClearSeed,q024Preserve,q024ValidatePhase,q039RevealDen,q039RecoverDen,q039IsMatron,q039Victory,q039ValidatePhase,q039RootChoices,q039DamageVein,q039ResolveChoice,q030Setup,q030RevealEnemies,q030DamageLock,q030ResolveChoice,q030Pending,interactionOptions,interact,encounterEnd,reconcileTethers,preserve,expire,effectKey};
});
